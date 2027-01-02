// ロビーの位置のデータ(短い形)
// 無料枠のダウンロードのほとんどは「ロビーの全員の位置」なので、送る回数はそのままで1回分を小さくする。
// ・中身は1つの文字列: x3 y3 z3(1cm) 向き2 武器1 番号1 s の下18ビット3。変わった物があれば s の上2 と a を後ろに足す(ふつうは16文字)
const NET64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
    NET64_I = {};
for (let i = 0; i < 64; i++) NET64_I[NET64[i]] = i;
function net64(v, n) {
    let r = '';
    for (let i = 0; i < n; i++) {
        r = NET64[v & 63] + r;
        v >>>= 6;
    }
    return r;
}

function net64d(t, i, n) {
    let v = 0;
    for (; n > 0; n--) v = (v << 6) | (NET64_I[t[i++]] | 0);
    return v;
}

function netPos64(v) {
    return net64(Math.max(0, Math.min(262143, Math.round(v * 100) + 131072)), 3);
}

function netPack(p) {
    const T = Math.PI * 2,
        yaw = Math.round(((((p.yaw % T) + T) % T) / T) * 4096) & 4095,
        hi = p.s >>> 18,
        big = p.w > 63 ? p.w - 63 : 0;
    if (big) p = Object.assign({}, p, { w: 0, b: ((p.b | 0) & 0xffffff) + big * 0x1000000 }); // 64番からの武器は、b の空いた上の6ビットへ(前の版の人には、何も持っていないように見える)
    return (
        netPos64(p.x) +
        netPos64(p.y) +
        netPos64(p.z) +
        net64(yaw, 2) +
        net64(p.w, 1) +
        net64(p.n, 1) +
        net64(p.s & 262143, 3) +
        (hi || p.a || p.b ? net64(hi, 2) : '') +
        (p.a || p.b ? net64(p.a | 0, 5) : '') +
        (p.b ? net64(p.b, 5) : '')
    );
}

function netUnpack(t) {
    if (typeof t !== 'string') return t || {};
    const c = (i) => (net64d(t, i, 3) - 131072) / 100;
    const o = {
        x: c(0),
        y: c(3),
        z: c(6),
        yaw: (net64d(t, 9, 2) / 4096) * Math.PI * 2,
        w: net64d(t, 11, 1),
        n: net64d(t, 12, 1),
        s: net64d(t, 13, 3),
    };
    if (t.length >= 18) o.s |= net64d(t, 16, 2) << 18;
    if (t.length >= 23) o.a = net64d(t, 18, 5);
    if (t.length >= 28) {
        o.b = net64d(t, 23, 5);
        if (o.b >>> 24) {
            o.w = 63 + (o.b >>> 24);
            o.b &= 0xffffff;
        }
    } // 両手の物(dnCode)と、64番からの武器
    return o;
}
const POS_SHORT = 'l',
    posOld = {}; // posOld[サーバー] = ルールが古いので前の場所を使う
function posShort(roomId) {
    return roomId === MAIN_LOBBY_ID && !!fbDb && !fbDb.isBotLocalDb && !fbDb.isP2pDb && !posOld[fsv.cur];
}

function posPath(roomId) {
    return posShort(roomId) ? POS_SHORT : 'rooms/' + roomId + '/players';
}

function posOff(roomId) {
    fbDb.ref('rooms/' + roomId + '/players').off();
    if (posShort(roomId)) fbDb.ref(POS_SHORT).off();
    posWatch = null;
}

function posRemove(roomId, id) {
    fbDb.ref('rooms/' + roomId + '/players/' + id)
        .remove()
        .catch(() => {});
    if (posShort(roomId))
        fbDb.ref(POS_SHORT + '/' + id)
            .remove()
            .catch(() => {});
}

// 画面を裏に回して10秒たったら、見えないので位置を受け取るのを止める。戻ったらすぐ受け取り直す
var posWatch = null,
    posHideT = null;
document.addEventListener('visibilitychange', () => {
    clearTimeout(posHideT);
    if (document.hidden)
        posHideT = setTimeout(() => {
            if (document.hidden && posWatch) posWatch.pause();
        }, 10000);
    else if (posWatch) posWatch.resume();
});

function activateFullSync(roomId) {
    if (fullSyncActive) return;
    fullSyncActive = true;
    const hs = ++heal.sync,
        syncLive = () => fullSyncActive && heal.sync === hs && currentRoomId === roomId;

    lastSentPacket = null;
    lastNetSentAt = 0;
    lastNetSendTime = 0;

    myRoomRef = fbDb.ref(posPath(roomId) + '/' + localPlayerId);

    myRoomRef.onDisconnect().remove();

    const posRefs = [fbDb.ref('rooms/' + roomId + '/players')];
    if (posShort(roomId)) posRefs.push(fbDb.ref(POS_SHORT));

    // 入った時にもう居た人は、すぐには出さない。生きている人は4秒ごとに必ず位置(n)を送ってくるので、
    // 1回でも更新が来てから出す。持ち主が消えたのにサーバーに残ったままの位置(スマホをバックグラウンドに
    // 置きっぱなしなど)は更新が来ないので、出ない(今までは毎回出てきて、動かないまま数十秒後に消えていた)
    const pendingPlayers = {};

    // (ボット戦・P2Pの擬似DBは対象外。本物のFirebaseの時だけ)
    let playersInitialLoaded = !!(fbDb.isBotLocalDb || fbDb.isP2pDb);
    const onPosAdded = (snap) => {
        if (snap.key === localPlayerId) return;
        const v = netUnpack(snap.val());
        if (remotePlayers[snap.key]) {
            updateRemotePlayerTarget(snap.key, v);
            return;
        } // 裏から戻って受け取り直した時
        if (!playersInitialLoaded) {
            pendingPlayers[snap.key] = v.n === undefined ? -1 : v.n;
            return;
        }
        spawnRemotePlayer(snap.key, v);
    };
    const onPosChanged = (snap) => {
        if (snap.key === localPlayerId) return;
        const v = netUnpack(snap.val());
        if (snap.key in pendingPlayers) {
            if (v.n === pendingPlayers[snap.key]) return;
            delete pendingPlayers[snap.key];
            spawnRemotePlayer(snap.key, v);
            return;
        }
        // 通信が止まって消した人が戻ってきたら出し直す(child_addedはもう来ない)
        if (!remotePlayers[snap.key]) {
            spawnRemotePlayer(snap.key, v);
            return;
        }
        updateRemotePlayerTarget(snap.key, v);
    };

    // 管理者の画面では、入ってから12秒たっても一度も更新が来ない人(持ち主が消えて残っただけの位置)を
    // サーバーからも消す。生きている人が間違って消されても、次の送信で自分で書き直す
    setTimeout(() => {
        if (
            !fullSyncActive ||
            currentRoomId !== roomId ||
            !adminReal() ||
            isP2pDuelRoomId(roomId) ||
            !fbDb ||
            fbDb.isBotLocalDb
        )
            return;
        for (const id in pendingPlayers) {
            console.log('残りっぱなしの位置を消します: ' + id);
            posRemove(roomId, id);
            fbDb.ref('rooms/' + roomId + '/presence/' + id)
                .remove()
                .catch(() => {});
            delete pendingPlayers[id];
        }
    }, 12000);
    const onPosRemoved = (snap) => {
        if (snap.key === localPlayerId) return;
        delete pendingPlayers[snap.key];
        despawnRemotePlayer(snap.key);
    };

    // 断られた時: 合い言葉が切れただけのことが多いので、つなぎ直す。ほかは読めるのに短い形だけ断られる時は、
    // ルールがまだ古いサーバーなので、短い形をやめて前の場所へ書き直す
    let posCut = false;
    const onPosDenied = () => {
        if (posCut || !syncLive()) return;
        posCut = true;
        healCut(posHeal, syncLive);
    };
    const posHeal = () => {
        const sh = posRefs[1];
        (sh
            ? withTimeout(sh.child(localPlayerId).once('value'), 10000).then(
                  () => true,
                  (e) => !/permission/i.test(String(e && (e.code || e.message)))
              )
            : Promise.resolve(true)
        ).then((ok) => {
            if (!syncLive()) return;
            posCut = false;
            for (const ref of posRefs) ref.off();
            if (!ok) {
                posOld[fsv.cur] = true;
                posRefs.length = 1;
                myRoomRef = fbDb.ref(posPath(roomId) + '/' + localPlayerId);
                myRoomRef.onDisconnect().remove();
                lastSentPacket = null;
                lastNetSentAt = 0;
            }
            if (!(watch && watch.off)) posAgain();
        });
    };
    const posOn = () => {
        for (const ref of posRefs.slice()) {
            ref.on('child_added', onPosAdded, onPosDenied);
            ref.on('child_changed', onPosChanged, onPosDenied);
            ref.on('child_removed', onPosRemoved, onPosDenied);
        }
    };

    // 受け取り直す。その間にいなくなった人だけを消す(いる人は画面に残したまま)
    const posAgain = () => {
        healKeepAll();
        playersInitialLoaded = false;
        for (const id in pendingPlayers) delete pendingPlayers[id];
        posInitial((here) => {
            if (!syncLive() || posCut) return;
            for (const id in remotePlayers) if (!here.has(id) && !isDuelBotId(id)) despawnRemotePlayer(id);
        });
        posOn();
    };

    // 入った時にいた人を全部受け取ったか。gone には、サーバーにもういない人を渡す
    const posInitial = (gone) =>
        Promise.all(
            posRefs.map((ref) =>
                ref.once('value').then(
                    (s) => Object.keys(s.val() || {}),
                    () => null
                )
            )
        ).then((l) => {
            playersInitialLoaded = true;
            if (gone && !l.includes(null)) gone(new Set([].concat(...l)));
        });
    if (!playersInitialLoaded) posInitial();
    posOn();
    const watch = (posWatch = !posShort(roomId)
        ? null
        : {
              off: false,
              pause() {
                  if (this.off) return;
                  this.off = true;
                  for (const ref of posRefs) ref.off();
              },
              resume() {
                  if (!this.off) return;
                  this.off = false;
                  if (!posCut) posAgain();
              },
          });

    const myHitsRef = fbDb.ref('rooms/' + roomId + '/hits/' + localPlayerId);

    myHitsRef.remove();
    const seenHitKeys = new Set();
    healOn(
        myHitsRef,
        'child_added',
        (snap) => {
            const data = snap.val();
            snap.ref.remove();
            if (!data) return;
            // 再接続などで同じ当たりが2回届いても、1回しか受けない
            if (snap.key) {
                if (seenHitKeys.has(snap.key)) return;
                seenHitKeys.add(snap.key);
                if (seenHitKeys.size > 400) seenHitKeys.delete(seenHitKeys.values().next().value);
            }

            if ((gameMode === 'lobby' && !lbaFrom(data.from)) || duelPrepNow()) return;
            if (data.weaponKind === 'grappler') {
                startGrappledByEnemy(data);
                return;
            }
            applyIncomingHit(data.amount, data.part === 'head', data.from, data.weaponKind);
            if (data.weaponKind === 'cooler' && +data.fz > 0 && !isDuelSpawnProtected() && !adminState.god)
                startFrozenSelf(Math.min(5, +data.fz));
            if (
                data.weaponKind === 'nailgun' &&
                data.sl === 1 &&
                chtMayUse(data.from, 'nailgun') &&
                !isDuelSpawnProtected() &&
                !adminState.god
            )
                vtSlowed();
        },
        syncLive
    );
    subscribeAdminCommands(roomId);
    subscribeAdminBanners();

    subscribeRoomChat(roomId);
    eventsRef = fbDb.ref('rooms/' + roomId + '/events');
    const eventsJoinTime = Date.now();
    const lastEventSeqByPlayer = {};
    const onRemoteEventSnap = (snap) => {
        const raw = snap.val();
        if (!raw) return;
        if (snap.key === localPlayerId) return;

        const data = expandRemoteEvent(raw, snap.key);
        if (data.ts && data.ts < eventsJoinTime - 500) return;
        const seq = data.seq || 0;
        if (seq && lastEventSeqByPlayer[snap.key] === seq) return;
        lastEventSeqByPlayer[snap.key] = seq;
        handleRemoteEvent(data);
    };
    healOn(eventsRef, 'child_added', onRemoteEventSnap, syncLive);
    healOn(eventsRef, 'child_changed', onRemoteEventSnap, syncLive);

    eventsRef.child(localPlayerId).onDisconnect().remove();

    const myInviteRef = fbDb.ref('rooms/' + roomId + '/duelInvites/' + localPlayerId);
    healOn(
        myInviteRef,
        'value',
        (snap) => {
            const data = snap.val();
            if (!data || !data.duelRoomId) return;
            myInviteRef.remove();
            joinDuelRoom(data.duelRoomId, data.from, false, { mode: data.mode || '1v1', teams: data.teams || null });
        },
        syncLive
    );

    console.log('ルーム「' + roomId + '」で本格同期を開始しました(2人以上を検知)');

    if (stalePlayerCleanupTimer) clearInterval(stalePlayerCleanupTimer);
    stalePlayerCleanupTimer = setInterval(() => {
        cleanupStalePlayers(roomId);
    }, STALE_PLAYER_CHECK_INTERVAL_MS);
}

function cleanupStalePlayers(roomId) {
    if (!fullSyncActive || !fbDb || currentRoomId !== roomId) return;

    if (document.hidden) return;
    if (healDown()) {
        healKeepAll();
        return;
    } // こちらの通信が切れている間は、誰も消さない
    const now = Date.now();
    for (const id in remotePlayers) {
        if (typeof isDuelBotId === 'function' && isDuelBotId(id)) {
            remotePlayers[id].lastTsReceivedAt = now;
            continue;
        }
        const entry = remotePlayers[id];
        const elapsedSinceLastUpdate = now - entry.lastTsReceivedAt;
        if (elapsedSinceLastUpdate > STALE_PLAYER_TIMEOUT_MS) {
            console.log(
                '無活動(通信途絶)プレイヤーを検知して削除します: ' +
                    id +
                    '(' +
                    Math.round(elapsedSinceLastUpdate / 1000) +
                    '秒応答なし)'
            );

            // 他人のは消せないので管理者だけ
            if (adminReal() && !isP2pDuelRoomId(roomId)) {
                posRemove(roomId, id);
                fbDb.ref('rooms/' + roomId + '/presence/' + id)
                    .remove()
                    .catch(() => {});
            }

            despawnRemotePlayer(id);
        }
    }
}

function deactivateFullSync() {
    if (!fullSyncActive || !fbDb || !currentRoomId) return;
    fullSyncActive = false;
    heal.sync++;

    lastSentPacket = null;
    lastNetSentAt = 0;

    if (myRoomRef) {
        myRoomRef.remove();
        myRoomRef = null;
    }
    posOff(currentRoomId);
    fbDb.ref('rooms/' + currentRoomId + '/hits/' + localPlayerId).off();
    unsubscribeAdminCommands();
    unsubscribeAdminBanners();

    unsubscribeRoomChat();
    if (eventsRef) {
        eventsRef.child(localPlayerId).remove();
        eventsRef.off();
        eventsRef = null;
    }
    fbDb.ref('rooms/' + currentRoomId + '/duelInvites/' + localPlayerId).off();

    if (stalePlayerCleanupTimer) {
        clearInterval(stalePlayerCleanupTimer);
        stalePlayerCleanupTimer = null;
    }

    despawnAllRemotePlayers();

    console.log('ルーム「' + currentRoomId + '」で本格同期を停止しました(1人に戻った)');
}

// 他人の動きの補間(表示を少し遅らせてゆらぎを吸収する)
const NET_DELAY_MIN = 0.07,
    NET_DELAY_MAX = 0.2; // 秒
const NET_EXTRAP_MAX = 0.03; // 最新の点より先を見せる最大の秒数
const NET_WARP_DIST = 8; // これ以上の飛びは補間せず移す(m)
const NET_SEND_INTERVAL_ACTIVE = 1 / 30;
const NET_SEND_INTERVAL_DUEL = 1 / 40;
const NET_SEND_INTERVAL_DUEL_P2P = 1 / 60; // 60Hz
const NET_SEND_INTERVAL_LOBBY = 1 / 15;

const NET_HEARTBEAT_MS = 4000;

const NET_FLAG_ON_GROUND = 1 << 0;
const NET_FLAG_SLIDING = 1 << 1;
const NET_FLAG_RUNNING = 1 << 2;
const NET_FLAG_CROUCHING = 1 << 3;
const NET_FLAG_ADS = 1 << 4;
const NET_FLAG_DOWN = 1 << 5;

const NET_MOVE_SHIFT_F = 6;
const NET_MOVE_SHIFT_R = 10;

const NET_FLAG_PARRY = 1 << 14;

const NET_FLAG_SHIELD_BACK = 1 << 15;

const NET_FLAG_EPISTOL_FIRING = 1 << 16;

const NET_FLAG_CHAINSAW_REV = 1 << 17;

const NET_FLAG_ADMIN_INVIS = 1 << 18;
const NET_FLAG_LANCE_SPIN = 1 << 21;
const NET_REACT_SHIFT = 24;
const NET_FINISHER_HI_SHIFT = 26;
function encodeFinisherBits(code) {
    code = code | 0;
    return ((code & 3) << NET_FINISHER_SHIFT) | (((code >> 2) & 3) << NET_FINISHER_HI_SHIFT);
}

function decodeFinisherBits(s) {
    return ((s >> NET_FINISHER_SHIFT) & 3) | (((s >> NET_FINISHER_HI_SHIFT) & 3) << 2);
}
const NET_FINISHER_SHIFT = 22;
const NET_FLAG_FROZEN = 1 << 20;
const NET_FLAG_SPAWN_PROT = 1 << 19;
const NET_FLAG_SITTING = 1 << 28;
const NET_FLAG_GB_GUN = 1 << 29; // ガンブレード: 次に撃てる(銃の構え)
function encodeMoveAxis(v) {
    const clamped = Math.max(-1, Math.min(1, v || 0));
    return (Math.round(clamped * 7) + 7) & 0x0f;
}

function decodeMoveAxis(q) {
    return ((q & 0x0f) - 7) / 7;
}

// 後から足した武器は末尾に回す。番号は並び順で付くので、途中に入れると既存の武器の番号がずれて、更新前のクライアントと食い違う
const WEAPON_NET_CODES_TAIL = ['dmr'].concat(
    CHT_LIST.filter((w) => !CHT_HAM.includes(w) && !CHT_ADM.includes(w)),
    ['candycane'],
    CHT_HAM,
    ['kar98k', 'hmg', 'nailgun', 'boomerang'],
    CHT_ADM
); // 新しい武器はいつも最後に足す(番号がずれないように)
const WEAPON_NET_CODES = (() => {
    const list = [];
    for (const cat of LOADOUT_CATEGORIES) {
        for (const w of cat.weapons) {
            if (list.indexOf(w) < 0) list.push(w);
        }
    }
    for (const w of WEAPON_NET_CODES_TAIL) {
        const i = list.indexOf(w);
        if (i >= 0) {
            list.splice(i, 1);
            list.push(w);
        }
    }
    return list;
})();

function encodeWeaponKey(key) {
    if (!key) return 0;
    const i = WEAPON_NET_CODES.indexOf(key);
    return i < 0 ? 0 : i + 1;
}

function decodeWeaponKey(code) {
    const i = (code | 0) - 1;
    return i >= 0 && i < WEAPON_NET_CODES.length ? WEAPON_NET_CODES[i] : null;
}

let lastNetSendTime = 0;
let netSeq = 0;
let lastSentPacket = null;
let lastNetSentAt = 0;
// ロビーの送る間隔: 8人までは今まで通り1秒15回。それより多いと人数に合わせて減らす(30人で1秒4回)。近くに誰もいなければさらに減らす
function lobbySendInterval() {
    let n = 1,
        near = 1e9;
    for (const id in remotePlayers) {
        n++;
        const p = remotePlayers[id].mesh.position,
            d = (p.x - player.position.x) ** 2 + (p.z - player.position.z) ** 2;
        if (d < near) near = d;
    }
    if (n === 1) return 1; // 誰か来たら、その人の位置が届いた時点で元の速さに戻る
    return Math.min(0.33, NET_SEND_INTERVAL_LOBBY * Math.max(1, n / 8) * (n > 1 && near > 28 * 28 ? 1.6 : 1));
}
var crowdFrame = 0;
const _crowdF = new THREE.Vector3();
// 何フレームに1回、体の動きを計算するか(ロビーに8人より多くいる時だけ)
function crowdStride(mesh, many) {
    if (!many) return 1;
    const dx = mesh.position.x - camera.position.x,
        dz = mesh.position.z - camera.position.z,
        d2 = dx * dx + dz * dz;
    if (d2 > 9 && dx * _crowdF.x + dz * _crowdF.z < -0.15 * Math.sqrt(d2)) return 6; // 後ろ
    return d2 > 45 * 45 ? 5 : d2 > 24 * 24 ? 3 : d2 > 13 * 13 ? 2 : 1;
}

function sendLocalStateIfDue(delta) {
    if (!onlineEnabled || !fullSyncActive || !myRoomRef) return;
    lastNetSendTime += delta;
    const interval =
        gameMode === 'lobby'
            ? lobbySendInterval()
            : gameMode === 'duelArena'
              ? p2pLinked()
                  ? NET_SEND_INTERVAL_DUEL_P2P
                  : NET_SEND_INTERVAL_DUEL
              : NET_SEND_INTERVAL_ACTIVE;
    if (lastNetSendTime < interval) return;

    lastNetSendTime = Math.min(lastNetSendTime - interval, interval);

    const x = Math.round(player.position.x * 100) / 100;
    const y = Math.round(player.position.y * 100) / 100;
    const z = Math.round(player.position.z * 100) / 100;
    const yaw = Math.round(state.yaw * 100) / 100;

    let s = 0;
    if (state.onGround) s |= NET_FLAG_ON_GROUND;
    if (state.sliding) s |= NET_FLAG_SLIDING;
    if (state.isRunning) s |= NET_FLAG_RUNNING;
    if (state.crouching) s |= NET_FLAG_CROUCHING;
    if (lobbySeat.active) s |= NET_FLAG_SITTING;
    if (state.adsActive) s |= NET_FLAG_ADS;
    if (pvp.isDown) s |= NET_FLAG_DOWN | encodeFinisherBits(localDeathFinisher);
    if (katanaParry.active) s |= NET_FLAG_PARRY;

    if (hasShieldEquipped() && !isShieldHeldNow()) s |= NET_FLAG_SHIELD_BACK;
    if (isEpistolFiringNow()) s |= NET_FLAG_EPISTOL_FIRING;
    if (isChainsawRevving()) s |= NET_FLAG_CHAINSAW_REV;
    if (isGunbladeHeldNow() && gbGunMode()) s |= NET_FLAG_GB_GUN;
    if (localIsAdmin && adminState.invis) s |= NET_FLAG_ADMIN_INVIS;
    if (isDuelSpawnProtected() || Date.now() < warpIframeUntil) s |= NET_FLAG_SPAWN_PROT;
    if (isFrozenSelf()) s |= NET_FLAG_FROZEN;
    if (lanceState.spinning && isLanceHeldNow()) s |= NET_FLAG_LANCE_SPIN;
    s |= (localReactKind() & 3) << NET_REACT_SHIFT;
    s |= encodeMoveAxis(state.moveForward) << NET_MOVE_SHIFT_F;
    s |= encodeMoveAxis(state.moveRight) << NET_MOVE_SHIFT_R;

    const w = encodeWeaponKey(currentHotbarSlot >= 0 ? HOTBAR_ITEMS[currentHotbarSlot] : null);
    const a = localActCode(),
        b = dnCode();

    const now = Date.now();
    const p = gameMode === 'lobby' ? 0 : Math.round(state.pitch * 50) / 50; // 上下の向き。倒した相手に、一人称で見せる
    const unchanged =
        lastSentPacket &&
        lastSentPacket.p === p &&
        lastSentPacket.x === x &&
        lastSentPacket.y === y &&
        lastSentPacket.z === z &&
        lastSentPacket.yaw === yaw &&
        lastSentPacket.s === s &&
        lastSentPacket.w === w &&
        lastSentPacket.a === a &&
        lastSentPacket.b === b;
    if (unchanged && now - lastNetSentAt < NET_HEARTBEAT_MS) return;

    lastNetSentAt = now;
    netSeq = (netSeq + 1) & 0xfff;
    lastSentPacket = { x, y, z, yaw, s, w, a, b, p };

    const pkt = { x, y, z, yaw, s, w, n: netSeq };
    if (a) pkt.a = a;
    if (b) pkt.b = b;
    if (p) pkt.p = p;
    myRoomRef.set(posShort(currentRoomId) ? netPack(pkt) : pkt);
}

function publishPresenceMeta() {
    if (!myPresenceRef) return;
    const intel = localIntelMeta();
    lastIntelSent = intel.lo + '|' + intel.am + '|' + intel.hp + '|' + intel.ri;
    myPresenceRef.set({
        u: fbAuthUid || null,
        nm: String(shownName() || '').slice(0, PLAYER_NAME_MAX_LENGTH),
        g: gameMode,
        aa: aasPow() ? 1 : 0,
        lo: intel.lo,
        am: intel.am,
        hp: intel.hp,
        ri: intel.ri,
        ad: localIsAdmin && adminBy.srv ? 1 : 0,
        mi: localMini ? 1 : null,
        mo: localMod && adminBy.srv === 'o' ? 1 : null,
        hb: localIsAdmin && adminBadgeHide ? 1 : null,
        os: adminBy.srv === 'a' && adminState.oneshot ? 1 : 0,
        fn: localFinisherCode() | (killSndNo() << 4),
        sk: localSkinPack(),
        ws: wskSend().length > 3 ? wskSend() : null,
        ch: chmSend().length > 2 ? chmSend() : null,
        qm: typeof qm !== 'undefined' && qm.mode ? qm.mode : null,
        qt: typeof qm !== 'undefined' && qm.mode ? qm.since : null,
        pt: ffaPod.at || null,
        pg: ffaPod.go || null,
    });
}

function localIntelMeta() {
    const lo = LOADOUT_CATEGORIES.map((c) => encodeWeaponKey(currentLoadout[c.id] || null)).join('.');
    const el = document.getElementById('ammo-counter');
    const am = el && el.style.display !== 'none' ? el.textContent.slice(0, 24) : '';
    return { lo, am, hp: Math.max(0, Math.round(pvp.hp)), ri: Math.round(netRawIn) };
}
let lastIntelSent = '';
let intelPublishT = 0;
function updateIntelPublish(delta) {
    if (!onlineEnabled || !myPresenceRef) return;
    intelPublishT += delta;
    if (intelPublishT < 0.5) return;
    intelPublishT = 0;
    const i = localIntelMeta();
    if (i.lo + '|' + i.am + '|' + i.hp + '|' + i.ri !== lastIntelSent) publishPresenceMeta();
}

function applyPresenceMeta(presenceVal) {
    for (const id in presenceVal) {
        const v = presenceVal[id];
        if (!v || typeof v !== 'object') continue;
        const meta = remoteMeta[id] || (remoteMeta[id] = {});
        if (v.nm) meta.raw = v.nm;
        if (v.nm) meta.name = ngMask(v.nm); // 前の版や、登録ずみの名前で来た人は、見る側で隠す
        meta.gameMode = v.g || 'lobby';
        meta.aimAssistOn = !!v.aa;
        meta.qm = typeof v.qm === 'string' ? v.qm : null;
        meta.qt = typeof v.qt === 'number' ? v.qt : 0;
        meta.pt = typeof v.pt === 'number' ? v.pt : 0;
        meta.pg = typeof v.pg === 'number' ? v.pg : 0; // FFAのポッドに乗った時刻と、開始を押した時刻

        meta.lo = typeof v.lo === 'string' ? v.lo : '';
        meta.am = typeof v.am === 'string' ? v.am : '';
        meta.hp = typeof v.hp === 'number' ? v.hp : null;
        meta.ri = typeof v.ri === 'number' ? v.ri : null;
        meta.ad = v.ad === 1;
        meta.mi = v.mi === 1;
        meta.mo = v.mo === 1;
        meta.hb = v.hb === 1; // バッジを隠している
        meta.u = typeof v.u === 'string' ? v.u : null;
        meta.fn = (v.fn | 0) & 15;
        {
            const k = (v.fn >> 4) & 15;
            meta.ks = k;
            if (k && sfxAsked && KILL_SNDS[k]) sfxLoad(KILL_SNDS[k].sfx);
        } // 下の4ビット=フィニッシャー / 上=キルサウンド
        meta.sk = (v.sk | 0) & 0x1ffff;
        meta.ch = chmHear(v.ch);
        {
            const a = wskHear(v.ws);
            if (!meta.ws || meta.ws.join('.') !== a.join('.')) {
                meta.ws = a;
                for (const q of a) {
                    const it = boxItem(q);
                    if (it && (it.k === 's' || it.k === 'w')) wskLoad(q);
                }
            }
        } // 武器のスキン
        meta.os = v.os === 1;

        const entry = remotePlayers[id];
        if (entry) {
            setModelAdminBadge(entry.mesh, metaBadge(meta));
            if (meta.name) entry.name = meta.name;
            entry.remoteGameMode = meta.gameMode;
            entry.aimAssistOn = meta.aimAssistOn;
            if (entry.mesh) applySkinToModel(entry.mesh, meta.sk | 0);
        }
    }

    for (const id in remoteMeta) {
        if (!(id in presenceVal)) delete remoteMeta[id];
    }
    nwsPresence(presenceVal);
}
