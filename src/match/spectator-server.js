const SRV = { countdownMs: 6000, roundEndMs: 4500, matchEndMs: 9000 };
const srv = {
    on: false,
    db: null,
    roomId: null,
    effort: 'medium',
    mapChoice: 'random',
    map: 'classic',
    meshes: null,
    duel: null,
    saved: null,
    depth: 0,
    phase: 'none',
    startAt: 0,
    nextAt: 0,
    scores: { A: 0, B: 0 },
    pendingWinner: null,
    matchNo: 0,
    roundNo: 0,
    viewer: null,
    mapDirty: false,
    wins: { A: 0, B: 0 },
    lastWinText: '',
    hostSubs: [],
};

function srvBgNow() {
    return srv.on && !srv.viewer && !adminGhost.active;
}

function duelCollidersFor(name) {
    return name === 'forest'
        ? forestColliders
        : name === 'construction'
          ? constructionColliders
          : name === 'dock'
            ? dockColliders
            : name === 'station'
              ? stationColliders
              : name === 'ground'
                ? groundMapColliders
                : name === 'bridge'
                  ? bridgeColliders
                  : name === 'rooms'
                    ? roomsColliders
                    : name === 'splash'
                      ? splashColliders
                      : classicDuelColliders;
}

function srvEnter() {
    if (srv.depth++ > 0) return;
    srv.saved = {
        duel: Object.assign({}, duel),
        freeze: duelFreezeMovement,
        cd: duelCountdownActive,
        gm: gameMode,
        map: activeDuelMap,
        meshes: collidableMeshes,
    };
    for (const k in srv.duel) duel[k] = srv.duel[k];
    duelFreezeMovement = false;
    duelCountdownActive = false;
    gameMode = 'duelArena';
    activeDuelMap = srv.map;
    if (srv.meshes) collidableMeshes = srv.meshes;
}

function srvLeave() {
    if (--srv.depth > 0) return;
    srv.duel = Object.assign({}, duel);
    const sv = srv.saved;
    srv.saved = null;
    for (const k in sv.duel) duel[k] = sv.duel[k];
    duelFreezeMovement = sv.freeze;
    duelCountdownActive = sv.cd;
    gameMode = sv.gm;
    activeDuelMap = sv.map;
    collidableMeshes = sv.meshes;

    if ((srv.viewer || adminGhost.active) && (srv.mapDirty || activeDuelMap !== srv.map)) {
        srv.mapDirty = false;
        setActiveDuelMap(srv.map);
    }
}

function srvRun(fn) {
    srvEnter();
    try {
        return fn();
    } finally {
        srvLeave();
    }
}

function srvSetMap(name) {
    if (DUEL_MAPS.indexOf(name) < 0) name = 'classic';
    srv.map = name;
    duelColliders.length = 0;
    for (const c of duelCollidersFor(name)) duelColliders.push(c);
    const g = duelMapGroupOf(name);
    srv.meshes = g.children.filter((o) => o.isMesh);
    if (srv.depth > 0) {
        activeDuelMap = name;
        collidableMeshes = srv.meshes;
    }
    srv.mapDirty = true;
}

function srvPickMap() {
    const maps = duelMapsForMode('1v1');
    const c = srv.mapChoice;
    return c && c !== 'random' && maps.indexOf(c) >= 0 ? c : maps[Math.floor(Math.random() * maps.length)];
}

function srvStart(effortKey, mapChoice, effortKeyB) {
    if (srv.on || botMatch.bots.length || duel.active || adminGhost.active) return false;
    const db = new BotLocalDb();
    const roomId = BOT_ROOM_PREFIX + 'srv_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
    srv.on = true;
    srv.db = db;
    srv.roomId = roomId;
    srv.effort = effortKey || 'medium';
    srv.mapChoice = mapChoice || 'random';
    srv.matchNo = 0;
    srv.roundNo = 0;
    srv.phase = 'none';
    srv.wins = { A: 0, B: 0 };
    srv.viewer = null;
    srv.hostSubs = [];
    db.wrap = srvRun;
    const ids = [
        BOT_ID_PREFIX + Math.random().toString(36).slice(2, 10),
        BOT_ID_PREFIX + Math.random().toString(36).slice(2, 10),
    ];
    const bots = ids.map((id, i) => createDuelBot(id, (i === 1 && effortKeyB) || srv.effort, db, roomId));
    while (bots[1].name === bots[0].name) bots[1].name = botRandomName();
    bots[0].foe = botBotFoe(bots[1]);
    bots[1].foe = botBotFoe(bots[0]);
    for (const b of bots) {
        b.mem = botFreshMemory();
        b.noSave = true;
    }
    botMatch.bots = bots;
    botMatch.bot = bots[0];
    botMatch.active = true;
    botMatch.spectate = true;
    botMatch.server = true;
    botMatch.db = db;
    botMatch.roomId = roomId;
    botMatch.effort = srv.effort;
    botMatch.mapChoice = srv.mapChoice;
    srv.duel = Object.assign({}, duel, {
        active: true,
        spectator: true,
        roomId,
        mode: '1v1',
        teams: { [ids[0]]: 'A', [ids[1]]: 'B' },
        myTeam: 'A',
        downed: {},
        hostId: ids[0],
        opponentId: ids[1],
        opponentName: bots[1].name,
        myScore: 0,
        opponentScore: 0,
        scores: { A: 0, B: 0, C: 0 },
        phase: 'none',
        battleStartMs: 0,
        timeUp: false,
        timeoutFired: false,
        roundDecided: false,
        currentRoundStartAt: 0,
        isHost: true,
        mySpawn: null,
        opponentSpawn: null,
    });
    srvRun(() => {
        srvSetMap(srvPickMap());

        const r = db.ref('rooms/' + roomId + '/deathReport');
        const cb = (snap) => {
            const d = snap.val();
            snap.ref.remove();
            if (d) srvOnDeath(d);
        };
        r.on('child_added', cb);
        srv.hostSubs.push(() => r.off('child_added', cb));
        for (const b of bots) botConnect(b);
        srvNewMatch();
    });
    return true;
}

function srvStop() {
    if (!srv.on) return;
    if (adminGhost.active && adminGhost.srv) stopAdminGhost();
    if (srv.viewer) srvDetachViewer(true);
    for (const b of botMatch.bots) botDisconnect(b);
    for (const u of srv.hostSubs) {
        try {
            u();
        } catch (e) {}
    }
    srv.hostSubs = [];
    if (srv.db) srv.db.wrap = null;
    botMatch.bots = [];
    botMatch.bot = null;
    botMatch.active = false;
    botMatch.spectate = false;
    botMatch.server = false;
    botMatch.db = null;
    botMatch.roomId = null;
    srv.on = false;
    srv.db = null;
    srv.roomId = null;
    srv.duel = null;
    srv.phase = 'none';
    lobbyTvUnsubscribeFeed();
    if (typeof updateBotPodPanelState === 'function') updateBotPodPanelState();
}

function srvNewMatch() {
    srv.matchNo++;
    srv.roundNo = 0;
    duel.matchId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    duel.sideA = Math.random() < 0.5 ? 'cyan' : 'orange';
    srvSetMap(srvPickMap());
    duel.map = srv.map;
    srv.scores = { A: 0, B: 0 };
    duel.scores = { A: 0, B: 0, C: 0 };
    duel.myScore = 0;
    duel.opponentScore = 0;
    for (const b of botMatch.bots) {
        b.matchId = duel.matchId;
        b.savedMatch = null;
    }
    srvBeginRound();
}

function srvBeginRound() {
    srv.roundNo++;
    const startAt = Date.now() + SRV.countdownMs;
    srv.startAt = startAt;
    srv.phase = 'countdown';
    srv.pendingWinner = null;
    duel.currentRoundStartAt = startAt;
    duel.phase = 'countdown-' + startAt;
    duel.downed = {};
    duel.battleStartMs = 0;
    duel.timeUp = false;
    duel.timeoutFired = false;
    duel.roundDecided = false;
    srv.db
        .ref('rooms/' + srv.roomId + '/round')
        .set(buildDuelRoundData({ scoreA: srv.scores.A, scoreB: srv.scores.B, phase: 'countdown', startAt }));
    if (srv.viewer) {
        updateDuelScoreboard();
        srvShowCountdown(true);
    }
}

function srvOnDeath(d) {
    if (srv.phase !== 'fighting' || duel.roundDecided) return;
    if (d.roundStartAt && d.roundStartAt !== srv.startAt) return;
    const team = duel.teams[d.victim];
    if (!team) return;
    srvEndRound(team === 'A' ? 'B' : 'A', false);
}

function srvEndRound(winnerTeam, timeUp) {
    duel.roundDecided = true;
    srv.phase = 'roundEnd';
    srv.pendingWinner = winnerTeam;
    srv.nextAt = Date.now() + SRV.roundEndMs;
    if (timeUp) duel.timeUp = true;
    const w = botMatch.bots.find((b) => duel.teams[b.id] === winnerTeam);
    srv.lastWinText = (w ? w.name : winnerTeam) + (timeUp ? '(体力判定)' : '') + ' が取った';
    if (srv.viewer) srvShowBanner(srv.lastWinText);
}

function srvTimeoutWinner() {
    const [A, B] = botMatch.bots;
    const ha = A.down ? 0 : A.hp,
        hb = B.down ? 0 : B.hp;
    if (Math.abs(ha - hb) < 0.5) return Math.random() < 0.5 ? 'A' : 'B';
    return ha > hb ? 'A' : 'B';
}

function srvHostStep() {
    const now = Date.now();
    if (srv.phase === 'countdown') {
        if (now >= srv.startAt) {
            srv.phase = 'fighting';
            duel.battleStartMs = now;
            if (srv.viewer) srvShowCountdown(false);
        } else if (srv.viewer) srvShowCountdown(true, Math.ceil((srv.startAt - now) / 1000));
    } else if (srv.phase === 'fighting') {
        if (!duel.roundDecided && duelTimeLeftMs() <= 0) srvEndRound(srvTimeoutWinner(), true);
    } else if (srv.phase === 'roundEnd') {
        if (now >= srv.nextAt) {
            const w = srv.pendingWinner;
            if (w) {
                srv.scores[w] = (srv.scores[w] || 0) + 1;
                duel.scores[w] = srv.scores[w];
                duel.myScore = srv.scores.A;
                duel.opponentScore = srv.scores.B;
            }
            if (w && srv.scores[w] >= DUEL_WIN_SCORE) {
                srv.wins[w]++;
                srv.phase = 'matchEnd';
                duel.phase = 'matchEnd';
                srv.nextAt = now + SRV.matchEndMs;
                srv.db.ref('rooms/' + srv.roomId + '/round').set(
                    buildDuelRoundData({
                        scoreA: srv.scores.A,
                        scoreB: srv.scores.B,
                        phase: 'matchEnd',
                        winnerTeam: w,
                    })
                );
                const wb = botMatch.bots.find((b) => duel.teams[b.id] === w);
                srv.lastWinText = (wb ? wb.name : w) + ' の勝ち! (' + srv.scores.A + '-' + srv.scores.B + ')';
                if (srv.viewer) {
                    updateDuelScoreboard();
                    srvShowBanner(srv.lastWinText, true);
                }
            } else {
                srvBeginRound();
            }
        }
    } else if (srv.phase === 'matchEnd') {
        if (now >= srv.nextAt) srvNewMatch();
    }
}

function srvUpdate(delta) {
    if (!srv.on) return;
    srvRun(() => {
        srvHostStep();
        updateBotMatch(delta);
    });
}

setInterval(() => {
    if (!srv.on || !document.hidden) return;
    for (let i = 0; i < 4; i++) srvUpdate(0.05);
}, 250);

function srvSubscribeView(db, roomId, refs) {
    const base = 'rooms/' + roomId;
    const sub = (ref, ev, cb) => {
        ref.on(ev, cb);
        refs.push([ref, ev, cb]);
    };
    sub(db.ref(base + '/presence'), 'value', (snap) => applyPresenceMeta(snap.val() || {}));
    const players = db.ref(base + '/players');
    sub(players, 'child_added', (snap) => {
        if (snap.key !== localPlayerId) spawnRemotePlayer(snap.key, snap.val());
    });
    sub(players, 'child_changed', (snap) => {
        if (snap.key !== localPlayerId) updateRemotePlayerTarget(snap.key, snap.val());
    });
    sub(players, 'child_removed', (snap) => despawnRemotePlayer(snap.key));
    const events = db.ref(base + '/events');
    const joinT = Date.now();
    const lastSeq = {};
    const onEv = (snap) => {
        const raw = snap.val();
        if (!raw || snap.key === localPlayerId) return;
        const data = expandRemoteEvent(raw, snap.key);
        if (data.ts && data.ts < joinT - 500) return;
        const seq = data.seq || 0;
        if (seq && lastSeq[snap.key] === seq) return;
        lastSeq[snap.key] = seq;
        handleRemoteEvent(data);
    };
    sub(events, 'child_added', onEv);
    sub(events, 'child_changed', onEv);
    sub(db.ref(base + '/round'), 'value', (snap) => {
        const d = snap.val();
        if (d && d.map && d.map !== activeDuelMap) srv.mapDirty = true;
    });
}

function srvAttachViewer() {
    if (!srv.on || srv.viewer || adminGhost.active || duel.active) return false;
    currentRoomId = null;
    despawnAllRemotePlayers();
    const refs = [];
    srv.viewer = { refs };
    state.thirdPerson = false;
    setGameMode('duelArena');
    setActiveDuelMap(srv.map);
    srvSubscribeView(srv.db, srv.roomId, refs);
    duel.active = true;
    duel.spectator = true;
    duel.roomId = srv.roomId;
    duel.mode = '1v1';
    duel.teams = Object.assign({}, srv.duel.teams);
    duel.myTeam = 'A';
    duel.map = srv.map;
    duel.hostId = srv.duel.hostId;
    duel.opponentId = srv.duel.opponentId;
    duel.opponentName = srv.duel.opponentName;
    duel.sideA = srv.duel.sideA;
    duel.myScore = srv.scores.A;
    duel.opponentScore = srv.scores.B;
    duel.scores = { A: srv.scores.A, B: srv.scores.B, C: 0 };
    duelFreezeMovement = true;
    player.visible = false;
    setSpectatorUi(true);
    updateDuelScoreboard();
    return true;
}

function srvDetachViewer(stopping) {
    const v = srv.viewer;
    if (!v) return;
    srv.viewer = null;
    for (const r of v.refs) {
        try {
            r[0].off(r[1], r[2]);
        } catch (e) {}
    }
    despawnAllRemotePlayers();
    for (const mid in remoteMeta) delete remoteMeta[mid];
    srvShowCountdown(false);
    srvShowBanner('');
    setSpectatorUi(false);
    duel.active = false;
    duel.spectator = false;
    duel.roomId = null;
    duel.opponentId = null;
    duel.opponentName = '';
    duel.myScore = 0;
    duel.opponentScore = 0;
    duel.scores = { A: 0, B: 0, C: 0 };
    duel.phase = 'none';
    duel.mode = '1v1';
    duel.myTeam = 'A';
    duel.teams = {};
    duel.downed = {};
    duel.hostId = null;
    duel.matchId = null;
    duel.currentRoundStartAt = 0;
    duelFreezeMovement = false;
    duelCountdownActive = false;
    clearDuelTimeUp();
    specRestoreHidden();
    updateDuelScoreboard();
    player.visible = true;
    setGameMode('lobby');
    if (!isMobileDevice() && !stopping) blRequestLock();
}

function srvEnsureOverlay() {
    let el = document.getElementById('srv-overlay');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'srv-overlay';
    el.style.cssText =
        'position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;pointer-events:none;text-align:center;color:#fff;font:900 64px/1 "Segoe UI",sans-serif;text-shadow:0 0 14px #000,0 0 3px #000;display:none';
    el.innerHTML =
        '<div class="srv-cd"></div><div class="srv-bn" style="font-size:26px;margin-top:10px;font-weight:800"></div>';
    document.body.appendChild(el);
    return el;
}

function srvShowCountdown(on, n) {
    const el = srvEnsureOverlay();
    const cd = el.querySelector('.srv-cd');
    if (!on) {
        cd.textContent = '';
        el.style.display = el.querySelector('.srv-bn').textContent ? 'block' : 'none';
        return;
    }
    if (n !== undefined) cd.textContent = String(n);
    el.style.display = 'block';
    el.querySelector('.srv-bn').textContent = '';
}

function srvShowBanner(text) {
    const el = srvEnsureOverlay();
    el.querySelector('.srv-bn').textContent = text || '';
    if (!text && !el.querySelector('.srv-cd').textContent) el.style.display = 'none';
    else if (text) el.style.display = 'block';
}
