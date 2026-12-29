// ---- P2P (duel only) ----
// ロビーと招待はFirebaseのまま。部屋の中だけホスト中心のDataChannelで回す
// signalingは rtc/<room>/ 、つながらない時はFirebase経由
const P2P_ROOM_PREFIX = 'duel_';
const P2P_ROOM_KEYS = {
    players: 1,
    hits: 1,
    events: 1,
    deathReport: 1,
    kills: 1,
    round: 1,
    roundResult: 1,
    votes: 1,
    rematch: 1,
    loadoutReady: 1,
};
const P2P_MAX_PLAYERS = 6;
const P2P_ICE_SERVERS = [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    { urls: 'stun:stun.cloudflare.com:3478' },
];
const P2P_ICE_WAIT_MS = 350; // 残りの候補はあとから送る
const P2P_RELAY_AFTER_MS = 3500; // これ過ぎたら中継で始める(裏で直接の道も試し続けて、つながったら乗り換える)
const P2P_STALE_MS = 2600; // 直接の道がこれだけ黙ったら中継へ
const P2P_BUF_MAX = 48 * 1024;
const P2P_RETRY_MS = [4000, 9000, 16000, 30000]; // 直接の道をつなぎ直す間隔
const P2P_HEARTBEAT_MS = 1000;
const P2P_DEAD_MS = 7000; // ホストがいなくなった判定(中継でも声が届かない時)
const P2P_DEAD_CLIENT_MS = 12000; // 参加者を外すまで。スマホの一瞬の切り替えや電波切れで負けにしない
const P2P_TV_MS = 200; // TV用
const P2P_RELAY_FLUSH_MS = 100;
const P2P_MELEE_KINDS = {
    knife: 1,
    sickle: 1,
    candycane: 1,
    katana: 1,
    fist: 1,
    dagger: 1,
    gunblade: 1,
    chainsaw: 1,
    trowel: 1,
    lance: 1,
    shield: 1,
    banhammer: 1,
    ipbanhammer: 1,
    kickhammer: 1,
    glitchblade: 1,
    lt_banhammer: 1,
    lt_glitchblade: 1,
};
const P2P_MELEE_RANGE = 12;
const P2P_RANGED_RANGE = 700;
const P2P_DMG_RATE = 800,
    P2P_DMG_BURST = 1200; // per sec
const P2P_HIT_RATE = 40,
    P2P_HIT_BURST = 60;
// 1回の当たりで出せるダメージの最大。表の値より大きくまとめて送る武器は、ここに必ず書く(抜けるとホストが黙って削る)
function maxHitOf(kind) {
    if (CHT[kind]) return CHT[kind].cap;
    if (kind === 'shotgun') return Math.ceil(WEAPON_DAMAGE.shotgun.head * SHOTGUN_PELLET_COUNT);
    if (kind === 'knife') return KNIFE_CONFIG.damageBack;
    if (kind === 'cooler') return COOLER.splashDamage;
    if (kind === 'epistol') return 12; // 0.12秒ごとにまとめて送る(ふつうは3〜4発で7前後)
    const t = WEAPON_DAMAGE[kind];
    return t ? Math.max(t.body || 0, t.head || 0) : 200;
}
const P2P_FORCE_MULT = 3;
var p2pSession = null;

function isP2pDuelRoomId(id) {
    return typeof id === 'string' && id.indexOf(P2P_ROOM_PREFIX) === 0;
}

// P2Pのキーだけミラーに流す
const p2pRouteDb = {
    isBotLocalDb: false,
    isP2pDb: true,
    ref(path) {
        const parts = botDbSplit(path);
        const s = p2pSession;
        if (
            s &&
            !s.closed &&
            parts[0] === 'rooms' &&
            parts[1] === s.roomId &&
            parts.length >= 3 &&
            P2P_ROOM_KEYS[parts[2]]
        )
            return s.mirror.ref(path);
        return fbDatabase().ref(path);
    },
};

class P2pMirrorDb extends BotLocalDb {
    constructor(session) {
        super();
        this.isBotLocalDb = false;
        this.isP2pDb = true;
        this.session = session;
        this._depth = 0;
        this._q = [];
    }
    pushKey() {
        return super.pushKey() + this.session.tag;
    }
    write(parts, val) {
        this.session.localWrite(parts, val);
    }
    apply(parts, val) {
        if (this._depth) {
            this._q.push([parts, val]);
            return;
        }
        this._depth++;
        try {
            BotLocalDb.prototype.write.call(this, parts, val);
        } finally {
            this._depth--;
        }
        while (!this._depth && this._q.length) {
            const it = this._q.shift();
            this.apply(it[0], it[1]);
        }
    }
    call(cb, snap) {
        try {
            cb(snap);
        } catch (e) {
            console.error('[P2P] listener error', e);
        }
    }
}

// onDisconnectはホストに任せる
{
    const baseOnDisc = BotLocalRef.prototype.onDisconnect;
    BotLocalRef.prototype.onDisconnect = function () {
        const db = this.db;
        if (!db || !db.isP2pDb) return baseOnDisc.call(this);
        const parts = this.parts,
            s = db.session;
        return {
            remove: () => {
                s.regOnDisc(parts, null);
                return Promise.resolve();
            },
            set: (v) => {
                s.regOnDisc(parts, v);
                return Promise.resolve();
            },
            update: (o) => {
                if (o) for (const k in o) s.regOnDisc(parts.concat(botDbSplit(k)), o[k]);
                return Promise.resolve();
            },
            cancel: () => {
                s.cancelOnDisc(parts);
                return Promise.resolve();
            },
        };
    };
}

function p2pWaitIce(pc, ms) {
    return new Promise((res) => {
        if (pc.iceGatheringState === 'complete') {
            res();
            return;
        }
        const t = setTimeout(res, ms);
        pc.addEventListener('icegatheringstatechange', () => {
            if (pc.iceGatheringState === 'complete') {
                clearTimeout(t);
                res();
            }
        });
    });
}

class P2pSession {
    constructor(roomId) {
        this.roomId = roomId;
        this.closed = false;
        this.me = localPlayerId;
        this.tag = Math.random().toString(36).slice(2, 5);
        this.mirror = new P2pMirrorDb(this);
        this.isHost = !!duel.isHost;
        this.hostId = this.isHost ? this.me : null;
        this.ep = 0;
        this.peers = {};
        this.fbOffs = [];
        this.timers = [];
        this.seqOut = 0;
        this.seqIn = {};
        this.goneAt = {};
        this.linked = false; // client
        this.pending = [];
        this.myOnDisc = {};
        this.hostOnDisc = {}; // host
        this.relSeen = {};
        this.tally = {};
        this.riBase = {};
        this.lastHitBy = {};
        this.forced = {};
        this.bucket = {};
        this.tvLast = 0;
        this.tvPending = null;
        this.tvTimer = null;
        this.tvArmed = false;
        this.lostAt = 0;
        this.skipIds = {};
        this.oldHostId = null;
    }

    fb(sub) {
        return fbDatabase().ref('rtc/' + this.roomId + (sub ? '/' + sub : ''));
    }
    fbOn(ref, type, cb) {
        ref.on(type, cb, () => {});
        this.fbOffs.push(() => ref.off(type, cb));
    }
    every(ms, fn) {
        const t = setInterval(() => {
            if (!this.closed) fn();
        }, ms);
        this.timers.push(t);
        return t;
    }
    isLinked() {
        return this.isHost || (this.linked && !!this.hostPeer() && this.hostPeer().usable());
    }
    hostPeer() {
        return this.hostId ? this.peers[this.hostId] : null;
    }

    begin() {
        if (this.closed) return;
        this.fbOn(this.fb('host'), 'value', (snap) => this.onHostRecord(snap.val()));
        this.fbOn(this.fb('sig/' + this.me), 'child_added', (snap) => this.onSignal(snap.key, snap.val()));
        this.fbOn(this.fb('sig/' + this.me), 'child_changed', (snap) => this.onSignal(snap.key, snap.val()));
        const relayRef = this.fb('relay/' + this.me);
        const onRel = (snap) => {
            const from = snap.key,
                obj = snap.val() || {};
            for (const k of Object.keys(obj).sort()) {
                if (this.relSeen[k]) continue;
                this.relSeen[k] = 1;
                relayRef
                    .child(from + '/' + k)
                    .remove()
                    .catch(() => {});
                let d = null;
                try {
                    d = JSON.parse(obj[k] && obj[k].d);
                } catch (e) {
                    d = null;
                }
                if (d) this.onRelay(from, d);
            }
        };
        this.fbOn(relayRef, 'child_added', onRel);
        this.fbOn(relayRef, 'child_changed', onRel);
        if (this.isHost) this.claimHost(1);
        this.every(P2P_HEARTBEAT_MS, () => this.tick());
        // スマホで画面を戻した時は、次の拍を待たずに確かめる
        this.onVis = () => {
            if (document.visibilityState === 'visible' && !this.closed) {
                const n = Date.now();
                for (const id in this.peers) this.peers[id].lastSeen = Math.max(this.peers[id].lastSeen, n - 3000);
                this.tick();
            }
        };
        document.addEventListener('visibilitychange', this.onVis);
    }

    // host election
    claimHost(ep) {
        const me = this.me,
            uid = fbAuthUid;
        this.fb('host')
            .transaction((cur) => {
                if (cur && cur.id !== me && (+cur.ep || 0) >= ep) return;
                return { id: me, u: uid, ep };
            })
            .then((r) => {
                if (this.closed) return;
                if (r && r.committed) this.becomeHost(ep);
            })
            .catch(() => {
                this.claimTry = (this.claimTry | 0) + 1;
                if (!this.closed && this.claimTry < 12)
                    setTimeout(() => {
                        if (!this.closed && this.ep < ep) this.claimHost(ep);
                    }, 500);
            }); // 在室情報が届く前だと断られるので、やり直す
    }
    becomeHost(ep) {
        const wasHost = this.isHost && this.ep > 0;
        const oldHost = !this.isHost && this.hostId && this.hostId !== this.me ? this.hostId : null;
        this.isHost = true;
        this.ep = ep;
        this.hostId = this.me;
        this.linked = true;
        this.lostAt = 0;
        if (oldHost) {
            this.dropPeer(oldHost, true);
        }
        this.myOnDisc = {};
        for (const it of this.pending.splice(0)) if (it.p) this.hostApply(this.me, it.p, it.v);
        if (!wasHost && oldHost !== null) p2pGameTakeover(oldHost);
        else if (!wasHost && this.oldHostId) p2pGameTakeover(this.oldHostId);
        this.mirrorRoundToFb();
    }
    onHostRecord(rec) {
        if (this.closed || !rec || !rec.id) return;
        if (rec.id !== this.me && duel.teams && !duel.teams[rec.id]) return; // 参加者以外は無視
        if (rec.id === this.me) {
            if (!this.isHost && (+rec.ep || 0) > this.ep) this.becomeHost(+rec.ep || 1);
            return;
        }
        const ep = +rec.ep || 0;
        if (this.isHost) {
            if (ep <= this.ep) return;
            // 向こうの方が新しい
            this.isHost = false;
            for (const id in this.peers) this.dropPeer(id, false);
            p2pGameDemote(rec.id);
        }
        if (this.hostId === rec.id && this.ep === ep && this.hostPeer()) return;
        if (this.hostId && this.hostId !== rec.id) {
            this.oldHostId = this.hostId;
            this.dropPeer(this.hostId, false);
        }
        this.hostId = rec.id;
        this.ep = ep;
        this.linked = false;
        this.lostAt = 0;
        duel.hostId = rec.id;
        this.connectToHost();
    }

    // connect
    //   道は2本: 直接(DataChannel)と、Firebase経由の中継。両方を同じ peer の中に持って、
    //   直接が2.6秒だまったらすぐ中継へ、戻ったら直接へ切り替える。確実に届けたいもの(rn 付き)は番号を振って、
    //   相手が受け取った番号(hb の a)まで手元に残し、切り替えた時に送り直す。受け側は番号順にそろえて1回だけ処理する
    newPeer(id) {
        const peer = {
            id,
            pc: null,
            r: null,
            u: null,
            relay: false,
            lastSeen: Date.now(),
            since: Date.now(),
            relayP: {},
            relayTimer: null,
            pid: null,
            sid: null,
            p2pSeen: 0,
            wasDirect: false,
            outN: 0,
            unacked: [],
            inN: 0,
            inBuf: {},
            gapAt: 0,
            iceIn: [],
            iceOut: [],
            iceT: null,
            tries: 0,
            retryAt: 0,
            rtt: 0,
            hbC: 0,
            hbAt: 0,
            cv: 1,
            hears: true, // hears=相手にもこっちの声が直接届いているか
            heard() {
                return !!(this.r && this.r.readyState === 'open' && Date.now() - this.p2pSeen < P2P_STALE_MS);
            },
            direct() {
                return this.hears && this.heard();
            },
            usable() {
                return this.relay || this.direct();
            },
        };
        this.peers[id] = peer;
        return peer;
    }
    attachChannel(peer, ch, pc) {
        if (peer.pc !== pc) return;
        if (ch.label === 'u') {
            peer.u = ch;
        } else {
            peer.r = ch;
        }
        ch.onmessage = (e) => {
            let m = null;
            try {
                m = JSON.parse(e.data);
            } catch (err) {
                m = null;
            }
            if (!m || this.peers[peer.id] !== peer) return;
            if (peer.pc === pc) peer.p2pSeen = Date.now();
            this.onMsg(peer.id, m);
        };
        if (ch.label !== 'u') {
            const open = () => {
                if (peer.pc !== pc) return;
                peer.p2pSeen = peer.lastSeen = Date.now();
                peer.tries = 0;
                peer.hears = true;
                this.pathCheck(peer);
            };
            ch.onopen = open;
            if (ch.readyState === 'open') open();
            ch.onclose = () => {
                if (!this.closed && this.peers[peer.id] === peer && peer.pc === pc) {
                    peer.p2pSeen = 0;
                    this.pathCheck(peer);
                }
            };
        }
    }
    // 道が変わったら、届いたか分からないものを新しい道で送り直す
    pathCheck(peer) {
        if (this.closed || this.peers[peer.id] !== peer) return;
        const d = peer.direct();
        if (!d && !peer.relay && peer.wasDirect) peer.relay = true;
        if (d === peer.wasDirect) return;
        peer.wasDirect = d;
        if (!d) peer.retryAt = Date.now() + 1500;
        if (!this.isHost && peer.id === this.hostId) this.hello(peer);
        this.resend(peer);
    }
    hello(peer) {
        peer.hiAt = Date.now();
        this.rawSend(peer, { t: 'hi', ep: this.ep, pid: peer.pid, cv: 2, relay: peer.direct() ? 0 : 1 });
    }
    resend(peer) {
        const now = Date.now();
        for (const it of peer.unacked) {
            it.at = now;
            this.rawSend(peer, it.m);
        }
    }
    // 候補(ICE)は、見つかった順に中継の道で送る。全部そろうのを待たないので、つながるまでが早い
    makePc(peer) {
        let pc = null;
        try {
            pc = new RTCPeerConnection({
                iceServers: P2P_ICE_SERVERS.concat(
                    typeof P2P_EXTRA_ICE !== 'undefined' && Array.isArray(P2P_EXTRA_ICE) ? P2P_EXTRA_ICE : []
                ),
            });
        } catch (e) {
            return null;
        }
        const old = peer.pc;
        peer.pc = pc;
        peer.r = peer.u = null;
        peer.p2pSeen = 0;
        peer.iceIn = [];
        peer.iceOut = [];
        peer.sdpSent = false;
        peer.pcAt = Date.now();
        if (old)
            try {
                old.close();
            } catch (e) {}
        pc.onicecandidate = (e) => {
            if (peer.pc !== pc || !e.candidate) return;
            if (peer.sdpSent) {
                peer.iceOut.push(e.candidate.toJSON ? e.candidate.toJSON() : e.candidate);
                this.flushIce(peer);
            }
        };
        pc.oniceconnectionstatechange = () => {
            if (peer.pc === pc && /failed|closed/.test(pc.iceConnectionState)) {
                peer.p2pSeen = 0;
                this.pathCheck(peer);
            }
        };
        return pc;
    }
    flushIce(peer) {
        if (peer.iceT) return;
        peer.iceT = setTimeout(() => {
            peer.iceT = null;
            const c = peer.iceOut.splice(0);
            if (c.length && !this.closed && this.peers[peer.id] === peer)
                this.relayPush(peer.id, { t: 'ic', s: peer.sid, c });
        }, 120);
    }
    addIce(peer, d) {
        if (d.s !== peer.sid || !peer.pc || !Array.isArray(d.c)) return;
        for (const c of d.c.slice(0, 40)) {
            if (peer.pc.remoteDescription) peer.pc.addIceCandidate(c).catch(() => {});
            else if (peer.iceIn.length < 80) peer.iceIn.push(c);
        }
    }
    drainIce(peer) {
        for (const c of peer.iceIn.splice(0)) peer.pc.addIceCandidate(c).catch(() => {});
    }
    // 書き込みが断られたら(在室情報がまだ届いていない時など)少し待ってやり直す
    putSignal(to, body, peer, pc, n) {
        if (this.closed || this.peers[to] !== peer || peer.pc !== pc) return;
        this.fb('sig/' + to + '/' + this.me)
            .set(body)
            .catch(() => {
                if ((n | 0) < 6) setTimeout(() => this.putSignal(to, body, peer, pc, (n | 0) + 1), 400 + 300 * (n | 0));
            });
    }
    connectToHost() {
        const hostId = this.hostId;
        if (!hostId || this.closed) return;
        const peer = this.newPeer(hostId);
        peer.pid = Math.random().toString(36).slice(2, 10);
        peer.relayTimer = setTimeout(
            () => {
                if (this.closed || this.peers[hostId] !== peer || peer.usable()) return;
                peer.relay = true;
                peer.lastSeen = Date.now();
                this.hello(peer);
                this.resend(peer);
            },
            typeof RTCPeerConnection === 'function' ? P2P_RELAY_AFTER_MS : 0
        );
        this.offer(peer);
    }
    offer(peer) {
        if (typeof RTCPeerConnection !== 'function') return;
        const pc = this.makePc(peer);
        if (!pc) return;
        peer.sid = Math.random().toString(36).slice(2, 10);
        peer.tries++;
        this.attachChannel(peer, pc.createDataChannel('r', { ordered: true }), pc);
        this.attachChannel(peer, pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 }), pc);
        pc.createOffer()
            .then((o) => pc.setLocalDescription(o))
            .then(() => p2pWaitIce(pc, P2P_ICE_WAIT_MS))
            .then(() => {
                if (this.closed || peer.pc !== pc) return;
                peer.sdpSent = true;
                this.putSignal(
                    peer.id,
                    {
                        k: 'o',
                        sdp: pc.localDescription.sdp,
                        ep: this.ep,
                        u: fbAuthUid,
                        s: peer.sid,
                        pid: peer.pid,
                        ts: Date.now(),
                    },
                    peer,
                    pc,
                    0
                );
            })
            .catch(() => {});
    }
    onSignal(from, data) {
        if (this.closed || !data || typeof data.sdp !== 'string') return;
        const sigRef = this.fb('sig/' + this.me + '/' + from);
        if (data.k === 'a') {
            const peer = this.peers[from];
            sigRef.remove().catch(() => {});
            if (
                !peer ||
                !peer.pc ||
                from !== this.hostId ||
                peer.pc.signalingState !== 'have-local-offer' ||
                (data.s && data.s !== peer.sid)
            )
                return;
            peer.pc
                .setRemoteDescription({ type: 'answer', sdp: data.sdp })
                .then(() => this.drainIce(peer))
                .catch(() => {});
            return;
        }
        if (data.k !== 'o' || !this.isHost) return;
        sigRef.remove().catch(() => {});
        if ((+data.ep || 0) !== this.ep) return;
        if (!this.isParticipant(from)) return;
        if (!this.peers[from] && Object.keys(this.peers).length >= P2P_MAX_PLAYERS - 1) return;
        const pid = typeof data.pid === 'string' ? data.pid : null;
        let peer = this.peers[from];
        // 同じ人のつなぎ直し(pid が同じ)なら、番号と試合の状態はそのまま、線だけ張り替える
        if (peer && !(pid && peer.pid === pid)) {
            this.dropPeer(from, false, true);
            peer = null;
        }
        if (typeof RTCPeerConnection !== 'function') return;
        if (!peer) {
            peer = this.newPeer(from);
            peer.pid = pid;
        }
        const pc = this.makePc(peer);
        if (!pc) return;
        peer.sid = data.s || null;
        const early = (this.iceEarly && this.iceEarly[from]) || [];
        if (this.iceEarly) delete this.iceEarly[from];
        pc.ondatachannel = (e) => this.attachChannel(peer, e.channel, pc);
        pc.setRemoteDescription({ type: 'offer', sdp: data.sdp })
            .then(() => {
                for (const d of early) this.addIce(peer, d);
                this.drainIce(peer);
                return pc.createAnswer();
            })
            .then((a) => pc.setLocalDescription(a))
            .then(() => p2pWaitIce(pc, peer.sid ? P2P_ICE_WAIT_MS : 2500))
            .then(() => {
                if (this.closed || peer.pc !== pc) return;
                peer.sdpSent = !!peer.sid;
                this.putSignal(
                    from,
                    { k: 'a', sdp: pc.localDescription.sdp, ep: this.ep, u: fbAuthUid, s: peer.sid, ts: Date.now() },
                    peer,
                    pc,
                    0
                );
            })
            .catch(() => {});
    }
    isParticipant(id) {
        return !!(duel.teams && duel.teams[id]) && id !== this.me;
    }
    dropPeer(id, silent, keepGameState) {
        const peer = this.peers[id];
        if (!peer) return;
        delete this.peers[id];
        if (peer.relayTimer) clearTimeout(peer.relayTimer);
        if (peer.relayFlush) clearTimeout(peer.relayFlush);
        if (peer.iceT) clearTimeout(peer.iceT);
        try {
            if (peer.pc) peer.pc.close();
        } catch (e) {}
        if (this.isHost && !keepGameState) this.hostPeerGone(id);
    }

    send(peer, msg, unreliable) {
        if (!peer || this.closed) return;
        if (unreliable || msg.t === 'hb' || msg.t === 'hi') {
            this.rawSend(peer, msg, unreliable);
            return;
        }
        const m = Object.assign({}, msg, { rn: ++peer.outN }); // 同じ msg を何人にも送るので、番号は写しに付ける
        peer.unacked.push({ m, at: Date.now() });
        if (peer.unacked.length > 500) peer.unacked.shift();
        this.rawSend(peer, m);
    }
    rawSend(peer, msg, unreliable) {
        if (peer.direct()) {
            const uo = unreliable && peer.u && peer.u.readyState === 'open',
                ch = uo ? peer.u : peer.r;
            if (unreliable && ch.bufferedAmount > P2P_BUF_MAX) return; // 詰まっている時は古い位置を積まずに捨てる(遅れの雪だるまを防ぐ)
            try {
                ch.send(JSON.stringify(msg));
            } catch (e) {}
            return;
        }
        if (!peer.relay) return;
        if (unreliable) {
            if (msg.t === 'pb') {
                for (const a of msg.a) peer.relayP[a[0]] = { t: 'p', id: a[0], q: a[1], v: a[2] };
            } else peer.relayP[msg.id || this.me] = msg;
            if (!peer.relayFlush)
                peer.relayFlush = setTimeout(() => {
                    peer.relayFlush = null;
                    const arr = Object.values(peer.relayP);
                    peer.relayP = {};
                    if (arr.length) this.relayPush(peer.id, arr, true);
                }, P2P_RELAY_FLUSH_MS);
            return;
        }
        this.relayPush(peer.id, msg);
    }
    relayPush(to, d, loose, n) {
        const s = typeof d === 'string' ? d : JSON.stringify(d);
        if (s.length > 19000) return;
        this.fb('relay/' + to + '/' + this.me)
            .push({ f: this.me, d: s })
            .catch(() => {
                if (!loose && !this.closed && (n | 0) < 4)
                    setTimeout(() => this.relayPush(to, s, false, (n | 0) + 1), 400 + 300 * (n | 0));
            });
    }
    onRelay(from, d) {
        if (Array.isArray(d)) {
            for (const m of d) if (m) this.onRelay(from, m);
            return;
        }
        let peer = this.peers[from];
        if (d.t === 'ic') {
            if (peer && peer.sid === d.s) this.addIce(peer, d);
            else if (this.isHost && this.isParticipant(from)) {
                const E = this.iceEarly || (this.iceEarly = {});
                const L = E[from] || (E[from] = []);
                if (L.length < 10) L.push(d);
            } // offer より先に届いた候補
            return;
        }
        if (!peer) {
            if (!this.isHost || !this.isParticipant(from) || d.t !== 'hi') return;
            if (Object.keys(this.peers).length >= P2P_MAX_PLAYERS - 1) return;
            peer = this.newPeer(from);
            peer.pid = d.pid || null;
        } else if (this.isHost && d.t === 'hi' && d.pid && peer.pid && d.pid !== peer.pid) {
            // 相手が最初からつなぎ直している
            this.dropPeer(from, false, true);
            peer = this.newPeer(from);
            peer.pid = d.pid;
        }
        if (!peer.relay) {
            peer.relay = true;
            this.pathCheck(peer);
        }
        this.onMsg(from, d);
    }
    sendHost(msg, unreliable) {
        const hp = this.hostPeer();
        if (this.linked && hp && hp.usable()) {
            this.send(hp, msg, unreliable);
            return;
        }
        if (unreliable) return;
        if (this.pending.length < 300) this.pending.push(msg.t === 'w' ? { p: msg.p, v: msg.v } : { raw: msg });
    }
    broadcast(msg, except, unreliable) {
        for (const id in this.peers) if (id !== except) this.send(this.peers[id], msg, unreliable);
    }

    onMsg(from, m) {
        if (this.closed || !m || typeof m.t !== 'string') return;
        const peer = this.peers[from];
        if (peer) peer.lastSeen = Date.now();
        if (peer && m.t === 'hb') {
            this.onBeat(peer, m);
            return;
        }
        if (peer && m.t === 'nk') {
            this.resend(peer);
            return;
        }
        if (peer && m.rn) {
            // 番号順にそろえてから処理する。1回だけ
            if (m.rn <= peer.inN) return;
            if (m.rn > peer.inN + 1) {
                if (!peer.inBuf[m.rn]) {
                    peer.inBuf[m.rn] = m;
                    if (!peer.gapAt) {
                        peer.gapAt = Date.now();
                        this.rawSend(peer, { t: 'nk' });
                    }
                }
                return;
            }
            peer.inN = m.rn;
            this.onBody(from, m);
            this.drainIn(peer);
            return;
        }
        this.onBody(from, m);
    }
    drainIn(peer) {
        while (peer.inBuf[peer.inN + 1]) {
            const m = peer.inBuf[++peer.inN];
            delete peer.inBuf[peer.inN];
            this.onBody(peer.id, m);
            if (this.peers[peer.id] !== peer) return;
        }
        if (!Object.keys(peer.inBuf).length) peer.gapAt = 0;
    }
    onBeat(peer, m) {
        const now = Date.now();
        peer.hbC = +m.c || 0;
        peer.hbAt = now;
        if (m.e) {
            const v = now - m.e - (+m.h || 0);
            if (v >= 0 && v < 5000) peer.rtt = peer.rtt ? peer.rtt * 0.7 + v * 0.3 : v;
        }
        if (typeof m.a === 'number') while (peer.unacked.length && peer.unacked[0].m.rn <= m.a) peer.unacked.shift();
        if (m.dr !== undefined && peer.hears !== !!m.dr) {
            peer.hears = !!m.dr;
            if (!peer.hears) peer.relay = true;
            this.pathCheck(peer);
        } // 片方だけ届かない時も、両方で中継にそろえる
        if (Array.isArray(m.o) && peer.id === this.hostId) this.order = m.o.map(String);
    }
    beat(peer) {
        const now = Date.now(),
            m = {
                t: 'hb',
                c: now,
                e: peer.hbC || 0,
                h: peer.hbAt ? now - peer.hbAt : 0,
                a: peer.inN,
                dr: peer.heard() ? 1 : 0,
            };
        // ホストは「次のホストの順番」を配っておく(直接つながっていて遅れの少ない人から)。ホストが落ちた時、全員が同じ人を選べる
        if (this.isHost)
            m.o = Object.values(this.peers)
                .sort((a, b) => b.direct() - a.direct() || (a.rtt || 999) - (b.rtt || 999) || (a.id < b.id ? -1 : 1))
                .map((x) => x.id);
        if (peer.r && peer.r.readyState === 'open') {
            try {
                peer.r.send(JSON.stringify(m));
            } catch (e) {}
        } // 直接の道は黙っていても叩き続ける(戻ったら分かるように)
        if (peer.relay && !peer.direct()) this.relayPush(peer.id, m, true);
    }
    onBody(from, m) {
        const peer = this.peers[from];
        if (this.isHost) {
            if (!peer) return;
            if (m.t === 'hi') {
                peer.cv = +m.cv || 1;
                if (m.relay && !peer.direct()) peer.relay = true;
                this.send(peer, { t: 'snap', d: this.snapshot(from), ep: this.ep });
                return;
            }
            if (m.t === 'p') {
                this.hostPacket(from, +m.q || 0, m.v);
                return;
            }
            if (m.t === 'w' && Array.isArray(m.p)) {
                this.hostApply(from, m.p.map(String), m.v === undefined ? null : m.v);
                return;
            }
            if (m.t === 'od' && Array.isArray(m.p)) {
                this.hostRegOnDisc(from, m.p.map(String), m.v === undefined ? null : m.v);
                return;
            }
            if (m.t === 'odc' && Array.isArray(m.p)) {
                const k = m.p.join('/');
                if (this.hostOnDisc[from]) delete this.hostOnDisc[from][k];
                return;
            }
            if (m.t === 'bye') {
                this.dropPeer(from, false);
                return;
            }
            return;
        }
        if (from !== this.hostId) return;
        if (m.t === 'snap') {
            this.applySnap(m.d || {});
            return;
        }
        if (m.t === 'p') {
            this.clientPacket(String(m.id || ''), +m.q || 0, m.v);
            return;
        }
        if (m.t === 'pb' && Array.isArray(m.a)) {
            for (const x of m.a) if (Array.isArray(x)) this.clientPacket(String(x[0] || ''), +x[1] || 0, x[2]);
            return;
        }
        if (m.t === 's' && Array.isArray(m.p) && P2P_ROOM_KEYS[m.p[0]]) {
            const p = m.p.map(String),
                v = m.v === undefined ? null : m.v;
            if ((p[0] === 'players' || p[0] === 'events') && p[1] === this.me) return;
            if (p[0] === 'players' && p.length === 2 && v === null) this.goneAt[p[1]] = Date.now();
            this.mirror.apply(['rooms', this.roomId].concat(p), v);
            return;
        }
        if (m.t === 'fd') {
            p2pForcedDeath(m.k || null, m.wk || null);
            return;
        }
        if (m.t === 'bye') {
            this.hostLost(true);
            return;
        }
    }

    applySnap(d) {
        const base = ['rooms', this.roomId];
        for (const key in P2P_ROOM_KEYS) {
            if (key === 'hits') continue;
            let v = d[key] && typeof d[key] === 'object' ? botDbClone(d[key]) : d[key] === undefined ? null : d[key];
            if (key === 'players' || key === 'events') {
                const mine = this.mirror.get(base.concat([key, this.me]));
                if (mine !== null) {
                    if (!v || typeof v !== 'object') v = {};
                    v[this.me] = mine;
                } else if (v && typeof v === 'object') delete v[this.me];
            }
            this.mirror.apply(base.concat([key]), v);
        }
        this.linked = true;
        const hp = this.hostPeer();
        if (hp && hp.relayTimer) {
            clearTimeout(hp.relayTimer);
            hp.relayTimer = null;
        }
        const mineP = this.mirror.get(base.concat(['players', this.me]));
        if (mineP !== null) this.sendHost({ t: 'p', q: ++this.seqOut, v: mineP }, true);
        const mineE = this.mirror.get(base.concat(['events', this.me]));
        if (mineE !== null) this.sendHost({ t: 'w', p: ['events', this.me], v: mineE });
        for (const k in this.myOnDisc) this.sendHost({ t: 'od', p: this.myOnDisc[k].p, v: this.myOnDisc[k].v });
        for (const it of this.pending.splice(0)) this.sendHost(it.raw ? it.raw : { t: 'w', p: it.p, v: it.v });
    }
    clientPacket(id, q, v) {
        if (!id || id === this.me || !v || typeof v !== 'object') return;
        if (q && this.seqIn[id] && q <= this.seqIn[id]) return;
        if (this.goneAt[id] && Date.now() - this.goneAt[id] < 3000) return;
        if (q) this.seqIn[id] = q;
        delete this.goneAt[id];
        this.mirror.apply(['rooms', this.roomId, 'players', id], v);
    }

    localWrite(parts, val) {
        if (this.closed) return;
        const p = parts.slice(2),
            key = p[0];
        if (parts[0] !== 'rooms' || parts[1] !== this.roomId || !P2P_ROOM_KEYS[key]) return;
        if (key === 'players' && p[1] === this.me) this.tvMirror(p, val);
        if (this.isHost) {
            if (key === 'players' && p.length === 2 && val !== null && p[1] === this.me)
                this.hostPacket(this.me, ++this.seqOut, val);
            else this.hostApply(this.me, p, val);
            return;
        }
        if (key === 'players' || key === 'events') {
            if (p[1] !== this.me) return;
            this.mirror.apply(parts, val);
            if (key === 'players' && p.length === 2 && val !== null) {
                this.sendHost({ t: 'p', q: ++this.seqOut, v: val }, true);
                return;
            }
            this.sendHost({ t: 'w', p, v: val });
            return;
        }
        if (key === 'hits' && val === null) {
            this.mirror.apply(parts, null);
            return;
        }
        this.sendHost({ t: 'w', p, v: val });
    }
    regOnDisc(parts, v) {
        const p = parts.slice(2);
        if (this.isHost || this.closed) return;
        const k = p.join('/');
        this.myOnDisc[k] = { p, v };
        if (this.linked) this.sendHost({ t: 'od', p, v });
    }
    cancelOnDisc(parts) {
        const p = parts.slice(2),
            k = p.join('/');
        if (this.isHost || this.closed) return;
        delete this.myOnDisc[k];
        if (this.linked) this.sendHost({ t: 'odc', p });
    }

    // ここから判定(ホストのみ)
    snapshot(forId) {
        const out = {};
        for (const key in P2P_ROOM_KEYS) {
            if (key === 'hits') continue;
            const v = this.mirror.get(['rooms', this.roomId, key]);
            if (v !== null) out[key] = botDbClone(v);
        }
        if (out.players) delete out.players[forId];
        if (out.events) delete out.events[forId];
        return out;
    }
    okId(id) {
        return typeof id === 'string' && duel.teams && duel.teams[id] ? id : null;
    }
    posOf(id) {
        if (id === this.me) return player.position;
        const pk = this.mirror.get(['rooms', this.roomId, 'players', id]);
        return pk && typeof pk.x === 'number' ? pk : null;
    }
    flagsOf(id) {
        if (id === this.me) return 0;
        const pk = this.mirror.get(['rooms', this.roomId, 'players', id]);
        return pk ? pk.s | 0 : 0;
    }
    hostPacket(from, q, v) {
        if (!v || typeof v !== 'object' || typeof v.x !== 'number') return;
        if (from !== this.me) {
            if (q && this.seqIn[from] && q <= this.seqIn[from]) return;
            if (q) this.seqIn[from] = q;
            if (!this.isParticipant(from)) return;
        }
        const pk = {
            x: +v.x || 0,
            y: +v.y || 0,
            z: +v.z || 0,
            yaw: +v.yaw || 0,
            s: v.s | 0,
            w: v.w === undefined ? null : v.w,
            n: v.n | 0,
        };
        this.mirror.apply(['rooms', this.roomId, 'players', from], pk);
        const n = Object.keys(this.peers).length;
        if (n <= 2) {
            this.broadcast({ t: 'p', id: from, q, v: pk }, from, true);
            return;
        }
        const B = this.batch || (this.batch = {});
        B[from] = [from, q, pk];
        if (!this.batchT)
            this.batchT = setTimeout(() => {
                this.batchT = null;
                const all = Object.values(this.batch || {});
                this.batch = {};
                if (this.closed || !this.isHost) return;
                for (const id in this.peers) {
                    const peer = this.peers[id],
                        a = all.filter((x) => x[0] !== id);
                    if (!a.length) continue;
                    if (peer.cv >= 2) this.send(peer, { t: 'pb', a }, true);
                    else for (const x of a) this.send(peer, { t: 'p', id: x[0], q: x[1], v: x[2] }, true);
                }
            }, 15);
    }
    hostApply(from, p, v) {
        const key = p[0],
            self = from === this.me;
        if (!P2P_ROOM_KEYS[key]) return;
        const full = ['rooms', this.roomId].concat(p);
        if (key === 'hits') {
            if (v === null) {
                if (self && p[1] === this.me) this.mirror.apply(full, null);
                return;
            }
            if (p.length !== 3) return;
            const hv = this.checkHit(from, p[1], v);
            if (!hv) return;
            if (p[1] === this.me) this.mirror.apply(full, hv);
            else if (this.peers[p[1]]) this.send(this.peers[p[1]], { t: 's', p, v: hv });
            return;
        }
        if (key === 'players' || key === 'events') {
            if (p.length < 2 || p[1] !== from) return;
            if (!self && v !== null && JSON.stringify(v).length > 4000) return;
            this.mirror.apply(full, v);
            this.broadcast({ t: 's', p, v }, from);
            return;
        }
        if (!self) {
            if (key === 'round' || key === 'roundResult') return;
            if (key === 'deathReport') {
                if (p.length !== 2 || !v || v.victim !== from) return;
                v = {
                    victim: from,
                    roundStartAt: +v.roundStartAt || 0,
                    ts: +v.ts || Date.now(),
                    killer: this.okId(v.killer),
                    wk: typeof v.wk === 'string' ? v.wk.slice(0, 24) : null,
                    credit: this.okId(v.credit),
                };
            } else if (key === 'kills') {
                if (p.length !== 2 || !v || v.victim !== from) return;
                v = {
                    killer: this.okId(v.killer) || from,
                    victim: from,
                    victimName: String(v.victimName || '').slice(0, 24),
                    weaponKind: typeof v.weaponKind === 'string' ? v.weaponKind.slice(0, 24) : null,
                    assisters: Array.isArray(v.assisters)
                        ? v.assisters.filter((id) => this.okId(id)).slice(0, P2P_MAX_PLAYERS)
                        : [],
                    match: typeof v.match === 'string' ? v.match.slice(0, 40) : null,
                    ts: +v.ts || Date.now(),
                };
            } else if (key === 'votes') {
                if (p.length !== 2 || p[1] !== from || (v !== null && typeof v !== 'string')) return;
                if (v !== null) v = v.slice(0, 24);
            } else if (key === 'rematch') {
                if (p.length !== 2 || p[1] !== from || (v !== null && v !== 'yes')) return;
            } else if (key === 'loadoutReady') {
                if (p.length !== 3 || p[2] !== from || (v !== null && v !== true)) return;
            } else return;
        }
        if (key === 'deathReport' && v && v.victim) {
            this.tally[v.victim] = 0;
            delete this.riBase[v.victim];
            if (!v.forced) delete this.forced[v.victim];
        }
        if (key === 'round') {
            this.tally = {};
            this.riBase = {};
            this.forced = {};
        }
        this.mirror.apply(full, v);
        this.broadcast({ t: 's', p, v }, null);
        if (key === 'round') this.mirrorRoundToFb();
    }
    checkHit(from, victim, v) {
        if (!v || typeof v !== 'object' || v.from !== from) return null;
        if (duelPrepNow() || JSON.stringify(v).length > 2000) return null;
        const teams = duel.teams || {};
        if (!teams[victim] || !teams[from]) return null;
        if (victim !== from && teams[victim] === teams[from]) return null;
        if (this.forced[victim]) return null;
        const wk = typeof v.weaponKind === 'string' ? v.weaponKind.slice(0, 24) : '';
        if (isCheatWeapon(wk) && !chtMayUse(from, wk)) return null; // チート武器は、使ってよい人の分だけ
        let amt = Number(v.amount);
        if (!isFinite(amt) || amt < 0) amt = 0;
        const adminShooter = from === this.me ? adminReal() : !!(remoteMeta[from] && remoteMeta[from].ad);
        if (!adminShooter) {
            const cap = maxHitOf(wk) + 1;
            if (amt > cap) amt = cap;
            const a = this.posOf(from),
                b = this.posOf(victim);
            if (a && b && victim !== from) {
                const d = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
                if (d > (P2P_MELEE_KINDS[wk] ? P2P_MELEE_RANGE : P2P_RANGED_RANGE)) return null;
            }
            const now = performance.now();
            const bk = this.bucket[from] || (this.bucket[from] = { t: now, dmg: P2P_DMG_BURST, n: P2P_HIT_BURST });
            const dt = Math.min(5, Math.max(0, (now - bk.t) / 1000));
            bk.t = now;
            bk.dmg = Math.min(P2P_DMG_BURST, bk.dmg + dt * P2P_DMG_RATE);
            bk.n = Math.min(P2P_HIT_BURST, bk.n + dt * P2P_HIT_RATE);
            if (bk.n < 1 || bk.dmg < amt) return null;
            bk.n -= 1;
            bk.dmg -= amt;
        }
        const out = Object.assign({}, v, { from, weaponKind: wk, amount: amt });
        if (out.fz !== undefined) out.fz = Math.max(0, Math.min(5, +out.fz || 0));
        if (victim !== from && victim !== this.me && amt > 0) this.noteDamage(victim, from, wk, amt);
        return out;
    }
    noteDamage(victim, from, wk, amt) {
        const s = this.flagsOf(victim);
        if (s & (NET_FLAG_DOWN | NET_FLAG_SPAWN_PROT | NET_FLAG_PARRY)) return;
        if (remoteMeta[victim] && remoteMeta[victim].ad) return;
        this.tally[victim] = (this.tally[victim] || 0) + amt;
        this.lastHitBy[victim] = { from, wk };
        // 強制死亡は「本人がまだ受け取っていない分」だけで判定する。
        // 盾で吸収した・回復した・受け流した分は、本人は受け取った(ri)ので数に入れない
        // (これを入れていたせいで、本人は生きているのに合計ダメージ約450で死んでいた)
        let pending = this.tally[victim];
        const ri = remoteMeta[victim] ? remoteMeta[victim].ri : null;
        if (typeof ri === 'number') {
            if (this.riBase[victim] === undefined) this.riBase[victim] = ri;
            let got = ri - this.riBase[victim];
            if (got > this.tally[victim]) {
                this.riBase[victim] = ri - this.tally[victim];
                got = this.tally[victim];
            } // 本人の方が多い(ホストが数えなかった分)なら合わせる
            pending = this.tally[victim] - got;
        }
        if (pending >= hpMaxOf(victim) * P2P_FORCE_MULT && !this.forced[victim]) this.forceDeath(victim);
    }
    forceDeath(victim) {
        this.forced[victim] = Date.now();
        const lh = this.lastHitBy[victim] || {};
        if (this.peers[victim]) this.send(this.peers[victim], { t: 'fd', k: lh.from || null, wk: lh.wk || null });
        setTimeout(() => {
            if (this.closed || !this.isHost || !this.forced[victim]) return;
            if (!(this.tally[victim] > 0)) {
                delete this.forced[victim];
                return;
            }
            this.tally[victim] = 0;
            delete this.riBase[victim];
            const ts = Date.now();
            this.hostApply(this.me, ['kills', this.mirror.pushKey()], {
                killer: lh.from || victim,
                victim,
                victimName: (remoteMeta[victim] && remoteMeta[victim].name) || '',
                weaponKind: lh.wk || null,
                assisters: [],
                match: duel.matchId || null,
                ts,
            });
            this.hostApply(this.me, ['deathReport', this.mirror.pushKey()], {
                victim,
                roundStartAt: duel.currentRoundStartAt || 0,
                ts,
                killer: lh.from || null,
                wk: lh.wk || null,
                credit: lh.from || null,
                forced: 1,
            });
            setTimeout(() => {
                if (!this.closed) delete this.forced[victim];
            }, 3000);
        }, 1500);
    }
    hostRegOnDisc(from, p, v) {
        if ((p[0] !== 'players' && p[0] !== 'events') || p[1] !== from) return;
        (this.hostOnDisc[from] || (this.hostOnDisc[from] = {}))[p.join('/')] = { p, v };
    }
    hostPeerGone(id) {
        const ods = this.hostOnDisc[id] || {};
        delete this.hostOnDisc[id];
        for (const k in ods) this.hostApply(id, ods[k].p, ods[k].v);
        if (this.mirror.get(['rooms', this.roomId, 'players', id]) !== null) this.hostApply(id, ['players', id], null);
        if (this.mirror.get(['rooms', this.roomId, 'events', id]) !== null) this.hostApply(id, ['events', id], null);
        delete this.seqIn[id];
        delete this.tally[id];
        delete this.forced[id];
        delete this.bucket[id];
    }

    // watchdog
    tick() {
        const now = Date.now();
        for (const id in this.peers) {
            const peer = this.peers[id];
            this.pathCheck(peer);
            this.beat(peer);
            if (peer.gapAt && now - peer.gapAt > 3000) {
                // 抜けた番号がいつまでも来ない時は飛ばす
                const ks = Object.keys(peer.inBuf)
                    .map(Number)
                    .sort((a, b) => a - b);
                if (ks.length) {
                    peer.inN = ks[0] - 1;
                    this.drainIn(peer);
                }
                peer.gapAt = Object.keys(peer.inBuf).length ? now : 0;
            }
            if (!this.isHost && id === this.hostId) {
                if (!this.linked && peer.usable() && now - (peer.hiAt || 0) > 1800) this.hello(peer); // 最初の全体の写しが来るまで聞き直す
                if (
                    !peer.direct() &&
                    now - (peer.pcAt || 0) >
                        P2P_RETRY_MS[Math.min(P2P_RETRY_MS.length - 1, Math.max(0, peer.tries - 1))] &&
                    now > (peer.retryAt || 0)
                )
                    this.offer(peer);
            }
            if (
                !this.isHost &&
                id === this.hostId &&
                this.linked &&
                !peer.direct() &&
                !remoteMeta[id] &&
                now - peer.lastSeen > 2200
            ) {
                this.hostLost(false);
                return;
            }
            if (
                now - peer.lastSeen > (this.isHost ? P2P_DEAD_CLIENT_MS : P2P_DEAD_MS) &&
                now - peer.since > P2P_RELAY_AFTER_MS + 4000
            ) {
                if (this.isHost) this.dropPeer(id, false);
                else if (id === this.hostId) {
                    this.hostLost(false);
                    return;
                }
            }
        }
        if (!this.isHost && this.hostId && !this.peers[this.hostId] && !this.lostAt) this.connectToHost();
        if (this.lostAt && !this.isHost && now - this.lostAt > 5000) {
            // 次の人が来なかったら飛ばす
            if (this.expectId) this.skipIds[this.expectId] = 1;
            this.lostAt = now;
            this.pickNewHost();
        }
    }
    hostLost(graceful) {
        if (this.isHost || this.closed) return;
        const old = this.hostId;
        this.oldHostId = old;
        this.skipIds[old] = 1;
        if (old) this.dropPeer(old, true);
        this.linked = false;
        this.lostAt = Date.now();
        this.pickNewHost();
    }
    pickNewHost() {
        const rank = (id) => {
            const i = (this.order || []).indexOf(id);
            return i < 0 ? 99 : i;
        };
        const ids = Object.keys(duel.teams || {})
            .filter((id) => !this.skipIds[id] && (id === this.me || remotePlayers[id] || remoteMeta[id]))
            .sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1));
        this.expectId = ids[0] || null;
        if (this.expectId === this.me) this.claimHost(this.ep + 1);
    }

    tvMirror(p, val) {
        if (p.length !== 2) return;
        const ref = fbDatabase().ref('rooms/' + this.roomId + '/players/' + this.me);
        if (val === null) {
            this.tvPending = null;
            ref.remove().catch(() => {});
            return;
        }
        this.tvPending = val;
        if (!this.tvArmed) {
            this.tvArmed = true;
            ref.onDisconnect()
                .remove()
                .catch(() => {});
        }
        if (this.tvTimer) return;
        const wait = Math.max(0, P2P_TV_MS - (Date.now() - this.tvLast));
        this.tvTimer = setTimeout(() => {
            this.tvTimer = null;
            if (this.closed || !this.tvPending) return;
            this.tvLast = Date.now();
            const v = this.tvPending;
            this.tvPending = null;
            ref.set({
                x: v.x,
                y: v.y,
                z: v.z,
                yaw: v.yaw,
                s: v.s | 0,
                w: v.w === undefined ? null : v.w,
                n: v.n | 0,
            }).catch(() => {});
        }, wait);
    }
    mirrorRoundToFb() {
        if (!this.isHost || this.closed) return;
        const rd = this.mirror.get(['rooms', this.roomId, 'round']);
        if (rd === null) return;
        fbDatabase()
            .ref('rooms/' + this.roomId + '/round')
            .set(rd)
            .catch(() => {});
    }

    stop() {
        if (this.closed) return;
        const wasLinked = Object.values(this.peers).some((p) => p.usable());
        for (const id in this.peers) this.send(this.peers[id], { t: 'bye' });
        this.closed = true;
        for (const t of this.timers) clearInterval(t);
        if (this.onVis) document.removeEventListener('visibilitychange', this.onVis);
        if (this.batchT) clearTimeout(this.batchT);
        if (this.tvTimer) clearTimeout(this.tvTimer);
        for (const off of this.fbOffs) {
            try {
                off();
            } catch (e) {}
        }
        for (const id in this.peers) {
            const peer = this.peers[id];
            if (peer.relayTimer) clearTimeout(peer.relayTimer);
            if (peer.relayFlush) clearTimeout(peer.relayFlush);
            try {
                if (peer.pc) peer.pc.close();
            } catch (e) {}
        }
        this.peers = {};
        this.mirror.ls = [];
        const pref = fbDatabase().ref('rooms/' + this.roomId + '/players/' + this.me);
        pref.remove().catch(() => {});
        // 最後の1人が抜ける時は、試合の進行の記録も消す
        if (this.isHost && !wasLinked)
            fbDatabase()
                .ref('rooms/' + this.roomId + '/round')
                .remove()
                .catch(() => {});
        this.fb('relay/' + this.me)
            .remove()
            .catch(() => {});
        this.fb('sig/' + this.me)
            .remove()
            .catch(() => {});
    }
}

function p2pStart(roomId) {
    if (p2pSession && p2pSession.roomId === roomId && !p2pSession.closed) return p2pRouteDb;
    p2pStop();
    const s = new P2pSession(roomId);
    p2pSession = s;
    setTimeout(() => {
        if (p2pSession === s) s.begin();
    }, 0);
    return p2pRouteDb;
}
function p2pStop() {
    if (!p2pSession) return;
    const s = p2pSession;
    p2pSession = null;
    s.stop();
}
function p2pLinked() {
    return !!(p2pSession && !p2pSession.closed && p2pSession.isLinked());
}

// ホスト判定で死亡
function p2pForcedDeath(killerId, weaponKind) {
    if (!duel.active || pvp.isDown || adminState.god) return;
    pvp.hp = 0;
    updateHpUI();
    handleLocalDeath(killerId, weaponKind);
}

function p2pGameTakeover(oldHostId) {
    if (!duel.active || !p2pSession) return;
    const s = p2pSession,
        base = ['rooms', duel.roomId];
    duel.isHost = true;
    duel.hostId = localPlayerId;
    console.log('[P2P] ホストを引き継ぎました(前のホスト: ' + oldHostId + ')');
    if (duelDeathReportRef) {
        duelDeathReportRef.off();
        duelDeathReportRef = null;
    }
    watchDuelDeathReportsAsHost(duel.roomId, true);
    if (oldHostId && oldHostId !== localPlayerId) {
        if (s.mirror.get(base.concat(['players', oldHostId])) !== null)
            s.hostApply(oldHostId, ['players', oldHostId], null);
        if (s.mirror.get(base.concat(['events', oldHostId])) !== null)
            s.hostApply(oldHostId, ['events', oldHostId], null);
    }
    const rd = s.mirror.get(base.concat(['round'])) || {};
    if (rd.phase === 'vote' && !duelVote.decided) {
        duelVote.startAt = rd.voteStartAt || Date.now();
        duelVote.endsAt = rd.voteEndsAt || Date.now() + 3000;
        duelVote.unanimousSince = 0;
        if (duelVote.hostTimer) clearInterval(duelVote.hostTimer);
        duelVote.hostTimer = setInterval(checkDuelVoteAsHost, 150);
    } else if (rd.phase === 'matchEnd') {
        const rm = s.mirror.get(base.concat(['rematch'])) || {};
        const everyone = Object.keys(duel.teams || {}).filter(
            (id) => !isDuelFfa() || id === localPlayerId || remotePlayers[id]
        );
        if (everyone.length > (isDuelFfa() ? 1 : 0) && everyone.every((id) => rm[id] === 'yes')) startNextDuelMatch();
    }
    s.mirrorRoundToFb();
}
function p2pGameDemote(newHostId) {
    duel.isHost = false;
    duel.hostId = newHostId;
    if (duelDeathReportRef) {
        duelDeathReportRef.off();
        duelDeathReportRef = null;
    }
    if (duelVote.hostTimer) {
        clearInterval(duelVote.hostTimer);
        duelVote.hostTimer = null;
    }
}
