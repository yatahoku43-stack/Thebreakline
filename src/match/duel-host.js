function startDuelMatchAsHost(opponentId) {
    if (duel.active) return;
    const newRoomId = 'duel_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

    const teams = {};
    teams[localPlayerId] = 'A';
    teams[opponentId] = 'B';

    fbDb.ref('rooms/' + currentRoomId + '/duelInvites/' + opponentId).set({
        duelRoomId: newRoomId,
        from: localPlayerId,
        ts: Date.now(),
        mode: '1v1',
        teams,
    });
    registerLiveDuel(newRoomId, '1v1');
    joinDuelRoom(newRoomId, opponentId, true, { mode: '1v1', teams });
}

function startDuelMatchAsHost2v2(roster, mode) {
    if (duel.active) return;
    mode = mode || '2v2';
    const newRoomId = 'duel_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    const teams = roster.teams;
    for (const pid of roster.participants) {
        if (pid === localPlayerId) continue;
        fbDb.ref('rooms/' + currentRoomId + '/duelInvites/' + pid).set({
            duelRoomId: newRoomId,
            from: localPlayerId,
            ts: Date.now(),
            mode,
            teams,
        });
    }
    registerLiveDuel(newRoomId, mode);
    joinDuelRoom(newRoomId, null, true, { mode, teams });
}

function joinDuelRoom(duelRoomId, opponentId, isHost, matchInfo) {
    if (duel.active) return;
    showDuelLoadingOverlay(true);

    leaveCurrentRoom();

    const info = matchInfo || {};
    const teams =
        info.teams ||
        (function () {
            const t = {};
            t[localPlayerId] = isHost ? 'A' : 'B';
            if (opponentId) t[opponentId] = isHost ? 'B' : 'A';
            return t;
        })();
    duel.mode = info.mode || '1v1';
    duel.teams = teams;
    duel.myTeam = teams[localPlayerId] || (isHost ? 'A' : 'B');
    duel.downed = {};
    resetDuelStats();

    const enemyTeam = duelEnemyTeamId();
    const enemyIds = Object.keys(teams)
        .filter((id) => teams[id] === enemyTeam)
        .sort();
    duel.hostId = isHost ? localPlayerId : info.hostId || opponentId;

    duel.active = true;

    state.thirdPerson = false;

    resetDuelReserve();
    if (typeof updateAmmoUI === 'function') updateAmmoUI();
    duel.roomId = duelRoomId;
    duel.opponentId = enemyIds.length ? enemyIds[0] : opponentId;
    duel.opponentName = '';
    duel.myScore = 0;
    duel.scores = { A: 0, B: 0, C: 0 };
    duel.opponentScore = 0;
    duel.isHost = isHost;
    duel.phase = 'none';
    updateDuelScoreboard();

    despawnAllRemotePlayers();

    connectToRoom(duelRoomId);

    setupDuelRoomListeners(duelRoomId);

    setGameMode('duelArena');
    pvp.isDown = false;
    pvp.hp = pvp.maxHp;
    updateHpUI();
    const overlay = document.getElementById('down-overlay');
    if (overlay) overlay.style.display = 'none';
    player.visible = true;

    if (isHost) {
        duel.map = 'classic';
        setActiveDuelMap(duel.map);
        startDuelMapVote(DUEL_FIRST_ROUND_JOIN_GRACE_MS);
        watchDuelDeathReportsAsHost(duelRoomId);
    }

    setTimeout(() => {
        showDuelLoadingOverlay(false);
    }, 900);
}

function leaveCurrentRoom() {
    if (!fbDb || !currentRoomId) return;
    heal.gen++;
    heal.sync++;
    clearTimeout(heal.alone);
    heal.alone = 0;
    stopPresenceKeeper();
    if (perfHud.pingRef) {
        perfHud.pingRef = null;
        try {
            fbDb.ref('rooms/' + currentRoomId + '/ping/' + localPlayerId).remove();
        } catch (e) {}
    }

    if (myPresenceRef) {
        const mp = myPresenceRef;
        myPresenceRef = null;
        mp.remove();
    }
    if (presenceRef) {
        presenceRef.off();
        presenceRef = null;
    }
    presenceCount = 0;

    for (const mid in remoteMeta) delete remoteMeta[mid];

    lastSentPacket = null;
    lastNetSentAt = 0;

    if (fullSyncActive) {
        if (myRoomRef) {
            myRoomRef.remove();
        }
        posOff(currentRoomId);
        fbDb.ref('rooms/' + currentRoomId + '/hits/' + localPlayerId).off();
        unsubscribeRoomChat();
        if (eventsRef) {
            eventsRef.child(localPlayerId).remove();
            eventsRef.off();
            eventsRef = null;
        }
        fbDb.ref('rooms/' + currentRoomId + '/duelInvites/' + localPlayerId).off();
        unsubscribeAdminCommands();
        unsubscribeAdminBanners();
        fullSyncActive = false;
    }

    if (stalePlayerCleanupTimer) {
        clearInterval(stalePlayerCleanupTimer);
        stalePlayerCleanupTimer = null;
    }
    if (duelRoundRef) {
        duelRoundRef.off();
        duelRoundRef = null;
    }
    if (duelKillsRef) {
        duelKillsRef.off();
        duelKillsRef = null;
    }
    if (duelRematchRef) {
        duelRematchRef.off();
        duelRematchRef = null;
    }
    if (duelRoundResultRef) {
        duelRoundResultRef.off();
        duelRoundResultRef = null;
    }
    if (duelDeathReportRef) {
        duelDeathReportRef.off();
        duelDeathReportRef = null;
    }
    unsubscribeDuelVotes();
    onlineEnabled = false;
    if (isBotRoomId(currentRoomId)) {
        stopBotMatch();
        currentRoomId = null;
    }
    if (isP2pDuelRoomId(currentRoomId)) p2pStop();
}

const DUEL_LOADING_MIN_MS = 3000;
let duelLoadingShownAt = 0;
let duelLoadingRafId = null;
function setDuelLoadingProgress(pct) {
    const fill = document.getElementById('duel-loading-bar-fill');
    if (fill) fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
}

function showDuelLoadingOverlay(show) {
    const overlay = document.getElementById('duel-loading-overlay');
    const barWrap = document.getElementById('duel-loading-bar-wrap');
    if (show) {
        duelLoadingShownAt = performance.now();
        if (overlay) overlay.style.display = 'flex';
        if (barWrap) barWrap.style.display = '';
        setDuelLoadingProgress(0);
        if (duelLoadingRafId !== null) cancelAnimationFrame(duelLoadingRafId);
        const step = () => {
            const elapsed = performance.now() - duelLoadingShownAt;

            setDuelLoadingProgress(Math.min(95, (elapsed / DUEL_LOADING_MIN_MS) * 100));
            if (overlay && overlay.style.display !== 'none') duelLoadingRafId = requestAnimationFrame(step);
        };
        duelLoadingRafId = requestAnimationFrame(step);
    } else {
        const elapsed = performance.now() - duelLoadingShownAt;
        const remaining = Math.max(0, DUEL_LOADING_MIN_MS - elapsed);
        setTimeout(() => {
            if (duelLoadingRafId !== null) {
                cancelAnimationFrame(duelLoadingRafId);
                duelLoadingRafId = null;
            }
            setDuelLoadingProgress(100);
            if (overlay) overlay.style.display = 'none';
            if (barWrap) barWrap.style.display = 'none';
        }, remaining);
    }
}

let duelRoundRef = null;
let duelKillsRef = null;
let duelRematchRef = null;
let duelRoundResultRef = null;
let duelRoundResultHideTimer = null;
function setupDuelRoomListeners(duelRoomId) {
    subscribeDuelVotes(duelRoomId);
    duelRoundRef = fbDb.ref('rooms/' + duelRoomId + '/round');
    const dR = duelRoundRef;
    healOn(
        dR,
        'value',
        (snap) => {
            const data = snap.val();
            if (!data) return;
            applyDuelRoundState(data);
        },
        () => duelRoundRef === dR
    );

    duelKillsRef = fbDb.ref('rooms/' + duelRoomId + '/kills');
    const killsJoinTime = Date.now();
    const dK = duelKillsRef;
    healOn(
        dK,
        'child_added',
        (snap) => {
            const data = snap.val();
            if (!data) return;

            if (data.match ? data.match === duel.matchId : !(data.ts && data.ts < killsJoinTime - 1000))
                applyDuelKillToStats(data);
            if (data.ts && data.ts < killsJoinTime - 1000) return;
            if (data.killer === localPlayerId && data.victim !== localPlayerId) {
                showKillfeedEntry(data.victimName || '相手');
                killSndPlay();
            } else if (data.killer && data.killer !== localPlayerId) killSndDuel(data);
        },
        () => duelKillsRef === dK,
        true
    );

    duelRoundResultRef = fbDb.ref('rooms/' + duelRoomId + '/roundResult');
    const resultJoinTime = Date.now();
    const dS = duelRoundResultRef;
    healOn(
        dS,
        'value',
        (snap) => {
            const data = snap.val();
            if (!data || !data.ts || data.ts < resultJoinTime - 1000) return;
            showDuelRoundResult(data);
        },
        () => duelRoundResultRef === dS
    );

    duelRematchRef = fbDb.ref('rooms/' + duelRoomId + '/rematch');
    const dM = duelRematchRef;
    healOn(
        dM,
        'value',
        (snap) => {
            const data = snap.val();
            if (!data) return;

            const everyone = Object.keys(duel.teams).filter(
                (id) => !isDuelFfa() || id === localPlayerId || remotePlayers[id]
            );
            const allYes = everyone.length > (isDuelFfa() ? 1 : 0) && everyone.every((id) => data[id] === 'yes');
            if (duel.isHost && allYes) {
                startNextDuelMatch();
            }
        },
        () => duelRematchRef === dM
    );
}
