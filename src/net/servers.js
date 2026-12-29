// ===== サーバー(Firebase)を2つ使う =====
//   入る時に両方の人数を数えて、30人未満のうち「人が多い方」へ入る。片方が使えない(設定がまだ・落ちている)時は、もう片方だけで動く
//   マッチングは両方のサーバーの人を共通の置き場の mm/ でまとめて組み、試合の部屋があるサーバーへ全員が飛ぶ。終わったら元のロビーへ戻る
//   FB_SERVERS[0] は「共通の置き場」(Q&A・アカウント・ランク・マッチング・禁止ワード)で、ここでは遊ばない。使う時だけつなぐ。
//   ロビーと試合の通信で無料枠を使い切っても、アカウントは使えるように分けてある。遊ぶサーバーの番号は FSV_PLAY(表示の順)
//   番号は前の版ともマッチングで共通なので、変えない(1=サーバー2、2=サーバー1)。FIREBASE_CONFIG_1 が無い時は、共通の置き場がサーバー1を兼ねる
const FB_SERVERS = [{ name: 'サーバー1', cfg: FIREBASE_CONFIG }];
if (typeof FIREBASE_CONFIG_2 !== 'undefined' && FIREBASE_CONFIG_2 && FIREBASE_CONFIG_2.apiKey)
    FB_SERVERS.push({ name: 'サーバー2', cfg: FIREBASE_CONFIG_2 });
const FSV_PLAY = FB_SERVERS.map((s, i) => i);
if (typeof FIREBASE_CONFIG_1 !== 'undefined' && FIREBASE_CONFIG_1 && FIREBASE_CONFIG_1.apiKey) {
    FB_SERVERS[0].name = '共通の置き場';
    FSV_PLAY[0] = FB_SERVERS.push({ name: 'サーバー1', cfg: FIREBASE_CONFIG_1 }) - 1;
}
const SERVER_MAX_PEOPLE = 30;
const SERVER_PICK_TIMEOUT_MS = 4500; // 人数を聞く時に待つ上限。返事が無いサーバーは「使えない」扱い
const SERVER_FULL_RETRY_MS = 10000;
var fbAuthUid = null; // 今いるサーバーでのUID(サーバーごとに別)
var fbAuthPromise = null;
var fbAuthPendingRoom = null;
var fsv = {
    cur: FSV_PLAY[0],
    home: FSV_PLAY[0],
    picked: false,
    pickP: null,
    quiet: false,
    moving: null,
    hubPin: 0,
    hubT: null,
    full: false,
    st: FB_SERVERS.map(() => ({ app: null, uid: null, authP: null, ok: null, count: null })),
};

function fsvApp(i) {
    const st = fsv.st[i];
    if (!st.app)
        st.app =
            i === 0
                ? (firebase.apps && firebase.apps.find((a) => a.name === '[DEFAULT]')) ||
                  firebase.initializeApp(FB_SERVERS[0].cfg)
                : firebase.initializeApp(FB_SERVERS[i].cfg, 'server' + (i + 1));
    return st.app;
}
function fbEnsureApp() {
    fsvApp(fsv.cur);
}
function fsvDb(i) {
    return fsvApp(i).database();
}
function fbDatabase() {
    return fsvDb(fsv.cur);
} // 今いるサーバーのデータベース
// 共通の置き場。最後に使ってから2分で接続を切る(同時接続の枠を食わないように)
function hubDb() {
    hubTouch();
    return fsvDb(0);
}
function hubUid() {
    return fsv.st[0].uid;
}
function hubTouch() {
    if (fsv.cur === 0) return;
    try {
        fsvDb(0).goOnline();
    } catch (e) {}
    clearTimeout(fsv.hubT);
    fsv.hubT = setTimeout(hubIdle, 120000);
}
function hubIdle() {
    if (fsv.cur !== 0 && fsv.hubPin <= 0 && !localIsAdmin) {
        try {
            fsvDb(0).goOffline();
        } catch (e) {}
    }
}
function hubPin(n) {
    fsv.hubPin = Math.max(0, fsv.hubPin + n);
    if (fsv.cur !== 0) hubTouch();
}

// 匿名ログインだけする(データベースにはまだつながない)
function fsvAuth(i) {
    const st = fsv.st[i];
    if (st.uid) return Promise.resolve(st.uid);
    if (st.authP) return st.authP;
    st.authP = new Promise((resolve, reject) => {
        const cfg = FB_SERVERS[i].cfg;
        if (!cfg.apiKey) {
            reject(new Error('FIREBASE_CONFIG.apiKey が空です(ファイル内の「ここに貼る」を見て)'));
            return;
        }
        if (typeof firebase === 'undefined' || typeof firebase.auth !== 'function') {
            reject(new Error('firebase-auth-compat.js を読み込めませんでした'));
            return;
        }
        const auth = fsvApp(i).auth();
        let first = true;
        const unsub = auth.onAuthStateChanged(
            (user) => {
                // 毎回作るとUID変わるので、前のログインが残っていない初回だけ作る
                if (user) {
                    unsub();
                    st.uid = user.uid;
                    resolve(user.uid);
                } else if (first)
                    auth.signInAnonymously().catch((err) => {
                        unsub();
                        reject(err);
                    });
                first = false;
            },
            (err) => {
                unsub();
                reject(err);
            }
        );
    }).catch((err) => {
        st.authP = null;
        throw err;
    });
    return st.authP;
}
function fsvToken(i) {
    const u = fsvApp(i).auth().currentUser;
    return u ? u.getIdToken() : Promise.reject(new Error('no user'));
}
// データベースにつながずに読む(同時接続の枠を使わない)
function fsvRest(i, path, query) {
    return rlAuth(
        rlUser(i),
        (tk) =>
            fetch(FB_SERVERS[i].cfg.databaseURL + '/' + path + '.json?' + (query ? query + '&' : '') + 'auth=' + tk, {
                cache: 'no-store',
            }).then((r) => {
                if (!r.ok) {
                    const e = new Error('http ' + r.status);
                    e.status = r.status;
                    throw e;
                }
                return r.json();
            }),
        true
    );
}
function withTimeout(p, ms) {
    return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('timeout')), ms);
        p.then(
            (v) => {
                clearTimeout(t);
                res(v);
            },
            (e) => {
                clearTimeout(t);
                rej(e);
            }
        );
    });
}
// 今のサーバー時刻(つなぐ前は、前回つないだ時に測ったずれを使う)
function fsvNow() {
    let o = nameServerOffset;
    if (!o) {
        try {
            o = +localStorage.getItem('breakline_srv_offset_v1') || 0;
        } catch (e) {}
    }
    return Date.now() + o;
}
// online の中身から、最近(ONLINE_ACTIVE_MS)心拍があった人だけを残す
//   数えるのは ACT_KEY で始まる印だけ(画面が見えていて、5分以内に触った人だけが置く)。それ以外の印は「つながっているだけ」
const ACT_KEY = 'act',
    ACT_IDLE_MS = 300000;
function fsvAlive(v) {
    const now = fsvNow(),
        out = {};
    for (const uid in v || {}) {
        const m = v[uid];
        if (
            m &&
            typeof m === 'object' &&
            Object.keys(m).some((k) => k.indexOf(ACT_KEY) === 0 && now - m[k] < ONLINE_ACTIVE_MS)
        )
            out[uid] = true;
    }
    return out;
}
// online の一覧が読めない古いルールの時: ロビーの在室情報のうち、名前の心拍が最近あった人だけを数える
function fsvAliveByName(i) {
    return fsvRest(i, 'rooms/' + MAIN_LOBBY_ID + '/presence').then((v) => {
        const keys = [
                ...new Set(
                    Object.values(v || {})
                        .map((m) => nameKeyOf(m && m.nm))
                        .filter(Boolean)
                ),
            ].slice(0, 80),
            now = fsvNow(),
            out = {};
        return Promise.all(
            keys.map((k) =>
                fsvRest(i, 'names/' + encodeURIComponent(k)).then(
                    (x) => {
                        if (x && x.u && now - x.ts < ONLINE_ACTIVE_MS) out[x.u] = true;
                    },
                    () => {}
                )
            )
        ).then(() => out);
    });
}
// そのサーバーにいる人数(試合中の人も入る)
function fsvCount(i) {
    const banP = fsvAuth(i)
        .then(() => fsvRest(i, 'bans/' + fsv.st[i].uid))
        .catch(() => 0); // 人数と同時に聞く
    return withTimeout(
        fsvAuth(i)
            .then(() =>
                fsvRest(i, 'online').then(
                    (o) => {
                        const a = fsvAlive(o);
                        fsv.st[i].idle = Object.keys(o || {}).length - Object.keys(a).length;
                        fsv.st[i].by = '';
                        return a;
                    },
                    () => {
                        fsv.st[i].idle = 0;
                        fsv.st[i].by = '名前';
                        return fsvAliveByName(i);
                    }
                )
            )
            .then((v) =>
                banP.then((ban) => {
                    fsv.st[i].ban = +ban > Date.now();
                    return v;
                })
            )
            .then((v) => {
                const n = v && typeof v === 'object' ? Object.keys(v).length : 0;
                fsv.st[i].ok = true;
                fsv.st[i].count = n;
                fsv.st[i].who = Object.keys(v || {});
                return n;
            }),
        SERVER_PICK_TIMEOUT_MS
    ).catch((e) => {
        fsv.st[i].ok = false;
        fsv.st[i].count = null;
        fsv.st[i].err = (e && (e.code || e.message)) || '不明';
        return null;
    });
}
// 人数の配列(null=使えない)から入るサーバーを決める。全部満員なら -1
function fsvChoose(counts) {
    let best = -1,
        any = false;
    FSV_PLAY.forEach((i) => {
        const n = counts[i];
        if (n === null) return;
        any = true;
        if (n < SERVER_MAX_PEOPLE && (best < 0 || n > counts[best])) best = i;
    });
    return best >= 0 ? best : any ? -1 : FSV_PLAY[0];
}
function fsvPick() {
    if (fsv.picked) return Promise.resolve(fsv.home);
    if (fsv.pickP) return fsv.pickP;
    if (FB_SERVERS.length < 2) {
        fsv.picked = true;
        return Promise.resolve(0);
    }
    const hub = FSV_PLAY[0] ? withTimeout(fsvAuth(0), SERVER_PICK_TIMEOUT_MS).catch(() => {}) : null; // 共通の置き場は、ログインだけしておく(落ちていても遊べる)
    const step = () =>
        Promise.all([...FB_SERVERS.map((s, i) => (FSV_PLAY.includes(i) ? fsvCount(i) : null)), hub]).then((counts) => {
            let k = fsvChoose(counts);
            const want = fsvWanted();
            if (want >= 0 && counts[want] !== null && counts[want] < SERVER_MAX_PEOPLE) k = want;
            const kb = fsv.st.findIndex((x) => x.ban);
            if (kb >= 0) k = kb; // キックの時間中は、もう一方へ逃げられない
            if (k >= 0) {
                fsv.picked = true;
                fsv.full = false;
                fsv.home = k;
                console.log(
                    'サーバーを選びました: ' +
                        FB_SERVERS[k].name +
                        ' (人数 ' +
                        FSV_PLAY.map((i) => (counts[i] === null ? '×' : counts[i])).join(' / ') +
                        ')'
                );
                return k;
            }
            if (!fsv.full) {
                fsv.full = true;
                try {
                    appendChatLine(
                        '',
                        'どのサーバーも満員(' + SERVER_MAX_PEOPLE + '人)です。空いたら自動で入ります',
                        'system'
                    );
                    lobbyDrinkToast('サーバーが満員です。空いたら自動で入ります');
                } catch (e) {}
            }
            return new Promise((r) => setTimeout(r, SERVER_FULL_RETRY_MS)).then(step);
        });
    return (fsv.pickP = step());
}
function fsvWanted() {
    try {
        const m = /[?&]server=([12])\b/.exec(location.search);
        return m ? FB_SERVERS.findIndex((s) => s.name === 'サーバー' + m[1]) : -1;
    } catch (e) {
        return -1;
    }
}

function ensureFirebaseAuth() {
    if (fbAuthUid) return Promise.resolve(fbAuthUid);
    if (fbAuthPromise) return fbAuthPromise;
    const boot = Promise.resolve()
        .then(() => accBoot())
        .catch(() => {}); // アカウントは共通の置き場だけで読めるので、サーバー選びと同時に始める
    fbAuthPromise = Promise.resolve()
        .then(fsvPick)
        .then((k) => {
            if (!fsv.moving) fsv.cur = k;
            const st = fsv.st[fsv.cur];
            return withTimeout(fsvAuth(fsv.cur), 15000).catch((e) => {
                if (e && e.message === 'timeout') st.authP = null;
                throw e;
            }); // 返事が来ないまま固まらない
        })
        .then((uid) => {
            fbAuthUid = uid;
            try {
                fbDatabase().goOnline();
            } catch (e) {}
            if (!ban.on) startOnlineMark();
            try {
                onFirebaseSignedIn(uid);
            } catch (e) {
                console.warn(e);
            }
            // 名前の取り合いを先に片付けてから、部屋に入れるようにする
            return boot.then(() => {
                const p = withTimeout(Promise.resolve(nameClaimInitial()), 10000).catch(() => {});
                return acc.aid && !fsv.quiet ? uid : p.then(() => uid);
            }); // ログインしている人の名前は決まっているので、確保は裏でやって待たない
        })
        .catch((err) => {
            fbAuthPromise = null;
            console.error('匿名ログインに失敗しました:', (err && (err.code || err.message)) || err);
            throw err;
        });
    return fbAuthPromise;
}
// 別のサーバーへ移る。部屋からは先に出ておくこと(leaveCurrentRoom)
function fsvSwitch(i) {
    if (i === fsv.cur && fbAuthUid) return Promise.resolve();
    const old = fsv.cur,
        db = fsvDb(old);
    fsv.moving = true;
    try {
        if (nameClaimedKey) nameRelease(nameClaimedKey);
    } catch (e) {}
    nameClaimedKey = null;
    stopOnlineMark();
    fsvDetachUser();
    // ロビーの設備・お知らせ・テレビは、前のサーバーのものを見ているので外す(新しいサーバーで自動でつなぎ直る)
    try {
        if (sec.ref) {
            sec.ref.pa.off();
            sec.ref.ctl.off();
            sec.ref = null;
            sec.refT = 0;
            secApplyCtl(null, true);
        }
    } catch (e) {}
    try {
        unsubscribeAdminBanners(true);
        lobbyTvUnsubscribeList();
        lobbyTvUnsubscribeFeed();
    } catch (e) {}
    fbAuthUid = null;
    fbAuthPromise = null;
    fsv.cur = i;
    // 消す命令が届くまで少し待ってから切る(切れれば onDisconnect でも消える)
    return new Promise((r) => setTimeout(r, 350))
        .then(() => {
            if (!(old === 0 && (fsv.hubPin > 0 || localIsAdmin))) {
                try {
                    db.goOffline();
                } catch (e) {}
            } else hubTouch();
            return withTimeout(ensureFirebaseAuth(), 9000);
        })
        .then(
            () => {
                fsv.moving = null;
            },
            (e) => {
                fsv.moving = null;
                throw e;
            }
        );
}
// 設定画面の「もう一方へ移る」
function fsvMoveLobby(i) {
    if (i === fsv.cur || duel.active || fullyOffline || fsv.moving || !FSV_PLAY.includes(i))
        return Promise.resolve(false);
    const back = fsv.cur;
    return fsvCount(i).then((n) => {
        if (n === null) {
            lobbyDrinkToast(FB_SERVERS[i].name + 'には今つながりません');
            return false;
        }
        if (fsv.st.some((x) => x.ban)) {
            lobbyDrinkToast('今は移れません');
            return false;
        }
        if (n >= SERVER_MAX_PEOPLE) {
            lobbyDrinkToast(FB_SERVERS[i].name + 'は満員です');
            return false;
        }
        qmCancel();
        cancelDuelMatchCountdown();
        leaveCurrentRoom();
        despawnAllRemotePlayers();
        currentRoomId = null;
        return fsvSwitch(i).then(
            () => {
                fsv.home = i;
                if (gameMode === 'lobby') connectToRoom(MAIN_LOBBY_ID);
                lobbyDrinkToast(FB_SERVERS[i].name + 'に移りました');
                return true;
            },
            () => {
                lobbyDrinkToast('移れませんでした');
                return fsvSwitch(back)
                    .catch(() => {})
                    .then(() => {
                        connectToRoom(MAIN_LOBBY_ID);
                        return false;
                    });
            }
        );
    });
}
function syncServerSettingUi() {
    const el = document.getElementById('settings-server-value'),
        b = document.getElementById('settings-server-btn');
    if (!el || !b) return;
    const show = () => {
        el.textContent =
            fullyOffline || !fbAuthUid
                ? 'つながっていません'
                : FSV_PLAY.map(
                      (i) =>
                          (i === fsv.cur ? '▶ ' : '') +
                          FB_SERVERS[i].name +
                          ' ' +
                          (fsv.st[i].count === null ? '--' : fsv.st[i].count) +
                          '/' +
                          SERVER_MAX_PEOPLE +
                          '人'
                  ).join('　');
        b.style.display = FSV_PLAY.length > 1 && fbAuthUid && !fullyOffline && !duel.active ? '' : 'none';
    };
    show();
    if (!fullyOffline && fbAuthUid) Promise.all(FSV_PLAY.map((i) => fsvCount(i))).then(show);
}
// admins/<uid> 見て決める
// ミニ管理者: miniadmins/<uid> = true。バッジと名前の表示は管理者と同じ。
//   使えるのは 飛行・バッジの表示/非表示・告知のバー・Q&A とコントロールルームだけで、パネルにもそれだけを出す。
//   サーバーのルールも同じ線で断る(ここを書き換えられても、ほかの人には何もできない)
let localMini = false;
function adminReal() {
    return localIsAdmin && !localMini;
}
// 管理者かどうかは「アカウント(acc.admin / acc.mini)」か「遊ぶサーバーの印(adminBy.a / m)」のどちらかで決める。
//   アカウントで分かっていれば、サーバーを移っても、印が遅れても変わらない。
//   adminBy.srv = 今のサーバーで印が付いているか('a' / 'm' / '')。ほかの人へ知らせる ad は、これが付いてから(先に書くとルールが在室の情報ごと断る)
const adminBy = { a: false, m: false, o: false, srv: '' }; // o = モデレーターの印(localIsAdmin には関係しない)
function adminBySet(k, v) {
    adminBy[k] = v;
    const srv = adminBy.a ? 'a' : adminBy.m ? 'm' : adminBy.o ? 'o' : '',
        chg = srv !== adminBy.srv;
    adminBy.srv = srv;
    if (chg && !srv && acc.admOk && (acc.admin || acc.mini || acc.mod)) accAdmCheck().catch(() => {}); // 付いていた印が消えた: 本当に外されたのかを確かめる
    adminSync();
    if (chg && (localIsAdmin || localMod) && typeof publishPresenceMeta === 'function') publishPresenceMeta();
}
function adminSync() {
    const a = adminBy.a || !!acc.admin,
        m = adminBy.m || !!acc.mini,
        mini = !a && m;
    if (localMini !== mini) {
        localMini = mini;
        if (localIsAdmin && typeof publishPresenceMeta === 'function') publishPresenceMeta();
        if (!mini && !a) adminState.fly = false;
    }
    if (a || m) {
        setLocalMod(false);
        setLocalAdmin(true);
    } else {
        setLocalAdmin(false);
        setLocalMod(!!acc.mod);
    }
    alsSync();
    if (isStaff() && adminState.open && !isAdminPanelTyping()) renderAdminPanel();
}
function setLocalAdmin(on) {
    on = !!on;
    if (localIsAdmin === on) return;
    localIsAdmin = on;
    setModelAdminBadge(player, localBadgeOn());
    if (typeof publishPresenceMeta === 'function') publishPresenceMeta();
    if (typeof syncAdminPanelVisibility === 'function') syncAdminPanelVisibility();
    if (on) showAdminReveal(true);
    qaSyncAdmin();
}
let fbBanRef = null,
    fbAdminRef = null,
    fbMiniRef = null;
// サーバーを移る時に、前のサーバーで見ていたもの(管理者・BAN)を外す
function fsvDetachUser() {
    if (fbAdminRef) {
        fbAdminRef.off();
        fbAdminRef = null;
    }
    if (fbMiniRef) {
        fbMiniRef.off();
        fbMiniRef = null;
    }
    if (fbBanRef) {
        fbBanRef.off();
        fbBanRef = null;
    }
    modUnwatch();
    adminBy.srv = '';
    if (acc.admin || acc.mini) adminBy.a = adminBy.m = false; // アカウントで決まっている間は、前のサーバーの印は要らない
}
function onFirebaseSignedIn(uid) {
    alsStart();
    const el = document.getElementById('settings-uid-value');
    if (el) el.textContent = uid;
    const db = fbDatabase();
    fsvDetachUser();
    const watch = (path, k, keep) => {
        // 切られた時は少し待ってつなぎ直す
        const ref = db.ref(path + uid);
        keep(ref);
        ref.on(
            'value',
            (snap) => adminBySet(k, snap.val() === true),
            () => {
                setTimeout(() => {
                    if (fbAuthUid === uid && !fsv.moving && (k === 'a' ? fbAdminRef : fbMiniRef) === ref)
                        watch(path, k, keep);
                }, 5000);
            }
        );
    };
    watch('admins/', 'a', (r) => {
        fbAdminRef = r;
    });
    watch('miniadmins/', 'm', (r) => {
        fbMiniRef = r;
    });
    modWatch();
    if (hubUid()) qaSubscribeMine(hubUid());
    fbBanRef = db.ref('bans/' + uid);
    let live = false; // 2回目から = つながっている間に書かれた。切るだけのキックは短いので、届くのが遅れて期限が過ぎていても効かせる
    const bR = fbBanRef;
    healOn(
        bR,
        'value',
        (snap) => {
            const until = Number(snap.val()) || 0,
                i = fsv.cur,
                late = live && until > fsvNow() - 60000;
            live = true;
            if (until > fsvNow() || late)
                banInfoOf(i).then((info) => {
                    if (!kickCut(info)) {
                        banHit(until, info || { k: 'kick' });
                        return;
                    }
                    let seen = 0;
                    try {
                        seen = +sessionStorage.getItem('breakline_kick_seen') || 0;
                    } catch (e) {}
                    if (seen === until) {
                        setTimeout(
                            () => {
                                if (!ban.on) {
                                    publishPresenceMeta();
                                    nameKeep();
                                }
                            },
                            Math.max(0, until - fsvNow()) + 300
                        );
                        return;
                    } // もう切られた後の再読み込み
                    try {
                        sessionStorage.setItem('breakline_kick_seen', String(until));
                    } catch (e) {}
                    banHit(until, info);
                });
        },
        () => fbBanRef === bR
    );
    banTick();
}
document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('#settings-uid-copy-btn') : null;
    if (!b || !fbAuthUid) return;
    const done = () => {
        b.textContent = 'コピーした';
        setTimeout(() => {
            b.textContent = 'コピー';
        }, 1500);
    };
    try {
        navigator.clipboard.writeText(fbAuthUid).then(done, () => {});
    } catch (err) {}
});
