let onlineEnabled = false;

let fullSyncActive = false;
let currentRoomId = null;
let fbDb = null;
let myRoomRef = null;
let myPresenceRef = null;
let presenceRef = null;
let presenceCount = 0;
let eventsRef = null;

let stalePlayerCleanupTimer = null;
const STALE_PLAYER_CHECK_INTERVAL_MS = 10000;
const STALE_PLAYER_TIMEOUT_MS = 15000;
const remotePlayers = {};

const remoteMeta = {};

const remoteHitMeshes = [];

function createRemoteWeaponModel(weaponKey) {
    const wcfg = WEAPON_REGISTRY[weaponKey];
    if (!wcfg) return null;
    const model = wcfg.buildModel();
    model.userData.weaponKey = weaponKey;
    model.userData.isRifle = wcfg.isRifle;

    model.userData.isAR = !!model.userData.isAR;
    model.visible = true;
    return model;
}

function switchMainRoom(newRoomId) {
    if (!onlineEnabled && !currentRoomId) return;
    if (currentRoomId === newRoomId) return;
    leaveCurrentRoom();
    despawnAllRemotePlayers();
    connectToRoom(newRoomId);
}

function connectToRoom(roomId) {
    if (!roomId) return;
    const botRoom = isBotRoomId(roomId);
    if (!botRoom && fbDb && fbDb.isBotLocalDb) fbDb = null;
    if (fullyOffline && !botRoom) return;
    if (!botRoom && typeof isAdminKicked === 'function' && isAdminKicked()) return;
    if (!botRoom && !fbAuthUid) {
        // auth待ち
        fbAuthPendingRoom = roomId;
        ensureFirebaseAuth()
            .then(() => {
                const r = fbAuthPendingRoom;
                fbAuthPendingRoom = null;
                if (r && !currentRoomId) connectToRoom(r);
            })
            .catch((err) => {
                onlineEnabled = false;
                const why = (err && (err.code || err.message)) || '不明';
                try {
                    const el = document.getElementById('settings-uid-value');
                    if (el) el.textContent = 'ログインできていません(' + why + ')';
                } catch (e) {}
                try {
                    appendChatLine('', 'オンラインに入れませんでした(匿名ログイン失敗: ' + why + ')', 'system');
                } catch (e) {}
            });
        return;
    }
    if (!botRoom && roomId === MAIN_LOBBY_ID && fsv.picked && fsv.cur !== fsv.home) {
        if (fsv.moving) return;
        fsv.quiet = false;
        currentRoomId = null; // 出てきた試合の部屋を忘れる(残っていると戻れない)
        fsvSwitch(fsv.home)
            .catch(() => {
                fsv.home = fsv.cur;
                return ensureFirebaseAuth();
            })
            .then(() => {
                if (!currentRoomId && !duel.active) connectToRoom(MAIN_LOBBY_ID);
            })
            .catch(() => {});
        return;
    }
    if (!botRoom && !isP2pDuelRoomId(roomId)) p2pStop();
    try {
        if (botRoom) {
            if (!botMatch.db) return;
            fbDb = botMatch.db;
        } else {
            fbEnsureApp();
            fbDb = isP2pDuelRoomId(roomId) ? p2pStart(roomId) : fbDatabase();
        }
        currentRoomId = roomId;

        myPresenceRef = fbDb.ref('rooms/' + roomId + '/presence/' + localPlayerId);

        publishPresenceMeta();
        myPresenceRef.onDisconnect().remove();
        if (!botRoom) startPresenceKeeper(roomId);

        presenceRef = fbDb.ref('rooms/' + roomId + '/presence');
        presenceRef.on('value', (snap) => {
            const val = snap.val() || {};
            presenceCount = Object.keys(val).length;
            qmLobbyIds = new Set(Object.keys(val));
            applyPresenceMeta(val);
            if (presenceCount >= 2 && !fullSyncActive) {
                activateFullSync(roomId);
            } else if (presenceCount < 2 && fullSyncActive && !duel.active) {
                deactivateFullSync();
            }
        });

        onlineEnabled = true;
        console.log('ルーム「' + roomId + '」に接続しました(在室監視のみ)');
    } catch (err) {
        console.error('Firebase接続エラー:', err);
        onlineEnabled = false;
    }
}

// 在室情報の見張り。通信が一瞬切れるとサーバーが onDisconnect で在室情報(と位置)を消すが、
// Firebaseは裏でつなぎ直すだけなので、そのままだと「チャットは届くのに誰からも見えない」人になる。
// つなぎ直した時と、つながっているのに自分の在室情報が消された時(管理者の掃除など)に書き直す
let presenceKeep = null;
function startPresenceKeeper(roomId) {
    stopPresenceKeeper();
    if (typeof firebase === 'undefined' || typeof firebase.database !== 'function') return;
    let db;
    try {
        db = fbDatabase();
    } catch (e) {
        return;
    }
    const k = { roomId, connected: null, lastAt: 0, retryTimer: null, tries: 0 };
    k.connRef = db.ref('.info/connected');
    k.onConn = (snap) => {
        const on = snap.val() === true;
        if (on && k.connected === false) {
            k.tries = 0;
            presenceReassert(k);
        }
        k.connected = on;
    };
    k.connRef.on('value', k.onConn);
    k.selfRef = db.ref('rooms/' + roomId + '/presence/' + localPlayerId);
    k.onSelf = (snap) => {
        if (snap.exists()) {
            k.tries = 0;
            return;
        }
        if (k.connected) presenceReassert(k);
    };
    k.selfRef.on('value', k.onSelf);
    presenceKeep = k;
}
function stopPresenceKeeper() {
    const k = presenceKeep;
    if (!k) return;
    presenceKeep = null;
    try {
        k.connRef.off('value', k.onConn);
        k.selfRef.off('value', k.onSelf);
    } catch (e) {}
    if (k.retryTimer) clearTimeout(k.retryTimer);
}
function presenceReassert(k) {
    if (!k || presenceKeep !== k || currentRoomId !== k.roomId || !myPresenceRef) return;
    const now = Date.now();
    // 書けない時(BANなど)に連打しないよう、3秒に1回まで
    if (now - k.lastAt < 3000) {
        if (!k.retryTimer)
            k.retryTimer = setTimeout(
                () => {
                    k.retryTimer = null;
                    presenceReassert(k);
                },
                3000 - (now - k.lastAt)
            );
        return;
    }
    // BANなどでずっと書けない時は5回で諦める(次につなぎ直した時にまた試す)
    if (++k.tries > 5) return;
    k.lastAt = now;
    publishPresenceMeta();
    myPresenceRef.onDisconnect().remove();
    perfHud.pingRef = null;
    if (fullSyncActive && myRoomRef) {
        myRoomRef.onDisconnect().remove();
        lastSentPacket = null;
        lastNetSentAt = 0; // 次のフレームで位置を送り直す
    }
    if (eventsRef) eventsRef.child(localPlayerId).onDisconnect().remove();
    if (fbAuthUid && localPlayerName) nameClaim(localPlayerName);
    console.log('在室情報を書き直しました(' + k.roomId + ')');
}

// ページを閉じる・リロードする時は、サーバーの onDisconnect を待たずに自分の在室・位置・イベントを先に消す
// (特にスマホは接続が生きたまま残って、分身が動かないまま居座ることがある)。
// 戻るボタンなどで同じページが復活した時(pageshow persisted)は書き直す
let pageHiddenCleaned = false;
window.addEventListener('pagehide', () => {
    try {
        if (onlineMarkRefs && onlineMarkRefs.mark) onlineMarkRefs.mark.remove().catch(() => {});
        if (onlineMarkRefs && onlineMarkRefs.act) {
            onlineMarkRefs.actOn = false;
            onlineMarkRefs.act.remove().catch(() => {});
        }
    } catch (e) {}
    try {
        if (!fbDb || fbDb.isBotLocalDb || fbDb.isP2pDb || !currentRoomId || !myPresenceRef) return;
        pageHiddenCleaned = true;
        stopPresenceKeeper();
        const base = 'rooms/' + currentRoomId;
        fbDb.ref(base + '/presence/' + localPlayerId).remove();
        fbDb.ref(posPath(currentRoomId) + '/' + localPlayerId).remove();
        fbDb.ref(base + '/events/' + localPlayerId).remove();
    } catch (e) {}
});
window.addEventListener('pageshow', (e) => {
    if (e.persisted) onlineBeat();
    if (!e.persisted || !pageHiddenCleaned) return;
    pageHiddenCleaned = false;
    try {
        if (!fbDb || fbDb.isBotLocalDb || fbDb.isP2pDb || !currentRoomId || !myPresenceRef) return;
        startPresenceKeeper(currentRoomId);
        if (presenceKeep) presenceReassert(presenceKeep);
    } catch (err) {}
});
