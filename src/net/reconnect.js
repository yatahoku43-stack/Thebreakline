// ===== 打ち切られた読み取りをつなぎ直す(接頭辞 heal*) =====
//   Firebase の on は、合い言葉が一瞬切れただけでもサーバーに打ち切られて、二度と届かない(人が急に全員消えて戻らなかった)。
//   部屋の読み取りは全部 healOn でつなぎ、断られたら合い言葉を新しくして、読めるのを確かめてから、まとめてつなぎ直す
const heal = { gen: 0, sync: 0, list: [], t: 0, n: 0, busy: false, alone: 0, okT: 0, hid: 0 };
// live: まだ要るか(部屋を出た後につなぎ直さない)。once: つなぎ直した時に同じ物がもう一度届いても、1回しか渡さない
function healOn(ref, type, cb, live, once) {
    const seen = once ? new Set() : null;
    let last = null,
        again = false;
    const f = (s) => {
        if (seen) {
            if (seen.has(s.key)) return;
            seen.add(s.key);
        }
        if (type === 'value') {
            const same = again && last && JSON.stringify(last.val()) === JSON.stringify(s.val());
            again = false;
            last = s;
            if (same) return;
        }
        cb(s);
    };
    const on = () => {
        again = !!last;
        ref.on(type, f, () => healCut(on, live));
    };
    on();
    return f;
}
function healCut(run, live) {
    heal.list.push({ run, live });
    clearTimeout(heal.okT);
    heal.okT = 0;
    healPlan();
}
function healPlan() {
    if (!heal.t && !heal.busy) heal.t = setTimeout(healRun, Math.min(30000, 300 * Math.pow(2, heal.n)));
}
function healRun() {
    heal.t = 0;
    heal.list = heal.list.filter((x) => x.live());
    if (!heal.list.length) {
        heal.n = 0;
        return;
    }
    heal.busy = true;
    heal.n = Math.min(7, heal.n + 1);
    const srv = fsv.cur,
        rid = currentRoomId;
    console.warn('読み取りが打ち切られました。つなぎ直します(' + heal.list.length + '件・' + heal.n + '回目)');
    rlFresh(rlUser(srv))
        .then(() => rlWait(200))
        .then(() =>
            withTimeout(
                fsvDb(srv)
                    .ref('rooms/' + rid + '/presence/' + localPlayerId)
                    .once('value'),
                10000
            )
        )
        .then(
            () => {
                heal.busy = false;
                const L = heal.list;
                heal.list = [];
                for (const x of L)
                    if (x.live()) {
                        try {
                            x.run();
                        } catch (e) {
                            console.warn('つなぎ直しに失敗', e);
                            healCut(x.run, x.live);
                        }
                    }
                healKeepAll();
                if (presenceKeep) {
                    presenceKeep.tries = 0;
                    presenceReassert(presenceKeep);
                }
                if (!heal.t)
                    heal.okT = setTimeout(() => {
                        heal.n = 0;
                    }, 20000);
            },
            () => {
                heal.busy = false;
                if (heal.n >= 3 && srv === fsv.cur && !rlUser(srv) && healLogin()) return;
                healPlan();
            }
        );
}
// ログインそのものが消えていた時: ロビーなら、ログインからやり直す
function healLogin() {
    if (gameMode !== 'lobby' || duel.active || fsv.moving || fullyOffline || ban.on) return false;
    const st = fsv.st[fsv.cur];
    try {
        leaveCurrentRoom();
    } catch (e) {}
    despawnAllRemotePlayers();
    stopOnlineMark();
    fsvDetachUser();
    currentRoomId = null;
    heal.list = [];
    heal.n = 0;
    st.uid = null;
    st.authP = null;
    fbAuthUid = null;
    fbAuthPromise = null;
    connectToRoom(MAIN_LOBBY_ID);
    return true;
}
function healDown() {
    return (
        heal.list.length > 0 ||
        heal.busy ||
        !!(presenceKeep && presenceKeep.connected === false && fbDb && !fbDb.isP2pDb && !fbDb.isBotLocalDb)
    );
}
function healKeepAll() {
    const now = Date.now();
    for (const id in remotePlayers) remotePlayers[id].lastTsReceivedAt = now;
} // こちらの通信が切れていた分は、相手が黙っていた時間に数えない
// スマホで裏から戻った時: つながっているように見えて、実は切れていることがある。サーバーに聞いて、返事が無ければつなぎ直す
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        heal.hid = Date.now();
        return;
    }
    const away = Date.now() - heal.hid;
    healKeepAll();
    if (
        !heal.hid ||
        away < 15000 ||
        !currentRoomId ||
        !fbAuthUid ||
        !fbDb ||
        fbDb.isBotLocalDb ||
        fbDb.isP2pDb ||
        duel.active ||
        fsv.moving
    )
        return;
    const srv = fsv.cur,
        db = fsvDb(srv),
        q = db.ref('rooms/' + currentRoomId + '/presence/' + localPlayerId);
    if (!q.get) return;
    withTimeout(q.get(), 6000).catch((e) => {
        if (e && e.message === 'timeout' && srv === fsv.cur && !document.hidden && !duel.active) {
            try {
                db.goOffline();
                db.goOnline();
            } catch (x) {}
        }
    });
});
