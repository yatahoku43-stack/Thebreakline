// ===== サーバーをまたぐマッチング =====
//   待っている人は、どちらのサーバーにいても共通の置き場の mm/q/<ID> に自分の札を置く。全員が同じ一覧を見て同じ組を計算し、
//   組の先頭の人が「全員分の招待を置く・全員の札を消す」を1回の書き込みでやる(札が1枚でも消えていたらルールが丸ごと断るので、二重に組まれない)。
//   招待を受けた人は、試合の部屋があるサーバーへ移ってから入る。mm が使えない時(ルールがまだ・共通の置き場が落ちている)は、
//   今まで通り、同じサーバーの中だけで組む
const MM_BEAT_MS = 5000,
    MM_STALE_MS = 16000;
var mm = {
    mode: null,
    on: false,
    list: [],
    refs: null,
    beat: null,
    firing: false,
    seq: 0,
    offset: 0,
    extra: null,
    going: false,
};
function mmEnter(mode, extra) {
    mmLeave();
    if (fullyOffline || !fbAuthUid) return;
    const seq = ++mm.seq;
    mm.mode = mode;
    mm.extra = extra || null;
    mm.list = [];
    hubPin(1);
    mm.pinned = true;
    const alive = () => mm.seq === seq && mm.mode === mode;
    withTimeout(fsvAuth(0), 6000)
        .then((uid) => {
            if (!alive()) return;
            const db = hubDb(),
                T = firebase.database.ServerValue.TIMESTAMP;
            const me = db.ref('mm/q/' + localPlayerId),
                q = db.ref('mm/q'),
                inv = db.ref('mm/inv/' + localPlayerId),
                off = db.ref('.info/serverTimeOffset');
            mm.refs = { me, q, inv, off };
            off.on('value', (s) => {
                mm.offset = +s.val() || 0;
            });
            // どのサーバーへ行けるか(bit の番号は FB_SERVERS の番号)
            let av = 0;
            FSV_PLAY.forEach((i) => {
                if (i === fsv.cur || fsv.st[i].ok !== false) av |= 1 << i;
            });
            // 「切れたら消す」の予約は、自分の札が置かれた後でないとルールに断られる
            const put = () =>
                alive() && !mm.firing
                    ? me
                          .set(
                              Object.assign(
                                  {
                                      u: uid,
                                      m: mode,
                                      t: T,
                                      h: T,
                                      s: fsv.cur,
                                      a: av,
                                      n: String(localPlayerName || '').slice(0, PLAYER_NAME_MAX_LENGTH),
                                  },
                                  mm.extra || {}
                              )
                          )
                          .then(() => {
                              me.onDisconnect()
                                  .remove()
                                  .catch(() => {});
                          })
                    : Promise.resolve();
            return inv
                .remove()
                .catch(() => {})
                .then(put)
                .then(() => {
                    if (!alive()) {
                        me.remove().catch(() => {});
                        return;
                    }
                    mm.on = true;
                    let was = null;
                    const con = (mm.refs.con = db.ref('.info/connected'));
                    con.on('value', (s) => {
                        const up = s.val() === true;
                        // 切れている間に組まれていたら招待が届いているので、招待が無い時だけ置き直す
                        if (up && was === false && alive() && !mm.firing)
                            inv.once('value')
                                .then((v) => {
                                    if (alive() && !mm.firing && !v.exists()) return put();
                                })
                                .catch(() => {});
                        was = up;
                    });
                    q.on(
                        'value',
                        (snap) => {
                            const v = snap.val() || {},
                                now = Date.now() + mm.offset,
                                out = [];
                            for (const id in v) {
                                const e = v[id];
                                if (
                                    e &&
                                    e.m === mode &&
                                    typeof e.t === 'number' &&
                                    (id === localPlayerId || now - (+e.h || 0) < MM_STALE_MS)
                                )
                                    out.push(Object.assign({ id }, e));
                            }
                            out.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
                            mm.list = out;
                        },
                        () => {
                            mm.on = false;
                        }
                    );
                    inv.on(
                        'value',
                        (snap) => {
                            const d = snap.val();
                            if (d && d.r && !mm.firing && d.f !== localPlayerId) mmGo(d);
                        },
                        () => {}
                    );
                    mm.beat = setInterval(() => {
                        me.once('value')
                            .then((s) => {
                                if (!alive() || mm.firing) return;
                                if (s.exists())
                                    me.child('h')
                                        .set(T)
                                        .catch(() => {});
                            })
                            .catch(() => {});
                    }, MM_BEAT_MS);
                });
        })
        .catch((e) => {
            if (alive()) {
                mm.on = false;
                console.log(
                    'サーバーをまたぐマッチングは使えないので、このサーバーの中だけで組みます',
                    (e && (e.code || e.message)) || ''
                );
                if (mm.extra && mm.extra.rk) rankQueueFail(e);
            }
        });
}
function mmLeave() {
    const R = mm.refs;
    mm.refs = null;
    mm.mode = null;
    mm.on = false;
    mm.list = [];
    mm.firing = false;
    mm.seq++;
    if (mm.beat) {
        clearInterval(mm.beat);
        mm.beat = null;
    }
    if (R) {
        try {
            R.q.off();
            R.inv.off();
            R.off.off();
            if (R.con) R.con.off();
            R.me.remove().catch(() => {});
            R.inv.remove().catch(() => {});
        } catch (e) {}
    }
    if (mm.pinned) {
        mm.pinned = false;
        hubPin(-1);
    }
}
// 全員が行けるサーバーのうち、いちばん多くの人がいる所
function mmServerFor(entries) {
    let best = FSV_PLAY[0],
        bn = -1;
    for (const i of FSV_PLAY) {
        if (!entries.every((e) => (e.a >> i) & 1)) continue;
        const n = entries.filter((e) => (e.s | 0) === i).length;
        if (n > bn) {
            bn = n;
            best = i;
        }
    }
    return best;
}
function mmLaunch(roster) {
    if (mm.firing || !mm.refs) return;
    const entries = roster.participants.map((id) => mm.list.find((e) => e.id === id));
    if (entries.some((e) => !e)) return;
    mm.firing = true;
    const room = 'duel_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36),
        sv = mmServerFor(entries),
        T = firebase.database.ServerValue.TIMESTAMP;
    const inv = (e) => ({ r: room, f: localPlayerId, m: qm.mode, tm: roster.teams, s: sv, u: e.u, ts: T });
    const upd = {};
    for (const e of entries) {
        upd['mm/inv/' + e.id] = inv(e);
        upd['mm/q/' + e.id] = null;
    }
    if (qm.mode === RANK_MODE) rankMatchRecord(upd, room, entries, sv);
    const mine = inv(entries.find((e) => e.id === localPlayerId)),
        seq = mm.seq;
    hubDb()
        .ref()
        .update(upd)
        .then(
            () => {
                if (mm.seq === seq) mmGo(mine);
            },
            () => {
                if (mm.seq === seq) {
                    mm.firing = false;
                    qm.firedKey = null;
                    qm.rosterKey = null;
                }
            }
        );
}
// 招待された部屋へ行く。部屋が別のサーバーにあれば、先にそっちへ移る
function mmGo(d) {
    if (duel.active || mm.going) return;
    mm.going = true;
    const host = d.f === localPlayerId,
        sv = Math.min(FB_SERVERS.length - 1, Math.max(0, d.s | 0)),
        mode = d.m === RANK_MODE ? '1v1' : d.m;
    const other = Object.keys(d.tm || {}).find((id) => id !== localPlayerId) || d.f;
    qmCancel();
    closePlayMenu();
    cancelDuelMatchCountdown();
    const join = () => {
        mm.going = false;
        if (duel.active) return;
        fbDb = fbDatabase();
        if (host) registerLiveDuel(d.r, d.m === RANK_MODE ? 'ランク戦' : mode);
        joinDuelRoom(d.r, host ? (mode === '1v1' ? other : null) : d.f, host, { mode, teams: d.tm, hostId: d.f });
        if (d.m === RANK_MODE) rankMatchBegin(d);
    };
    if (sv === fsv.cur) {
        join();
        return;
    }
    showDuelLoadingOverlay(true);
    lobbyDrinkToast(FB_SERVERS[sv].name + 'の試合へ移ります');
    leaveCurrentRoom();
    despawnAllRemotePlayers();
    currentRoomId = null;
    fsv.quiet = true;
    fsvSwitch(sv)
        .then(join)
        .catch(() => {
            mm.going = false;
            showDuelLoadingOverlay(false);
            lobbyDrinkToast('試合のサーバーにつながりませんでした');
            connectToRoom(MAIN_LOBBY_ID);
        });
}
