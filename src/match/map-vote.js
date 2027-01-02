const DUEL_VOTE_DURATION_MS = 10000;
const DUEL_VOTE_UNANIMOUS_DELAY_MS = 2000;
const DUEL_VOTE_MINORITY_CHANCE = 0.2;
const DUEL_VOTE_RESULT_SHOW_MS = 2200;

function duelVoteOptions() {
    return ['random'].concat(duelMapsForMode(duel.mode));
}
const DUEL_VOTE_LABEL = Object.assign({ random: 'ランダム' }, DUEL_MAP_LABEL);
const duelVote = {
    votes: {},
    ref: null,
    hostTimer: null,
    uiTimer: null,
    startAt: 0,
    endsAt: 0,
    unanimousSince: 0,
    decided: false,
    shownKey: null,
    thumbs: {},
    resultHideTimer: null,
};

function startDuelMapVote(graceMs) {
    if (!fbDb || !duel.roomId) return;
    const now = Date.now();
    duelVote.startAt = now + (graceMs || 0);
    duelVote.endsAt = duelVote.startAt + DUEL_VOTE_DURATION_MS;
    duelVote.unanimousSince = 0;
    duelVote.decided = false;

    duel.sideA = Math.random() < 0.5 ? 'cyan' : 'orange';
    duel.matchId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    fbDb.ref('rooms/' + duel.roomId + '/votes').remove();
    duelRoundRef.set(
        buildDuelRoundData({
            scoreA: 0,
            scoreB: 0,
            phase: 'vote',
            voteStartAt: duelVote.startAt,
            voteEndsAt: duelVote.endsAt,
        })
    );
    if (duelVote.hostTimer) clearInterval(duelVote.hostTimer);
    duelVote.hostTimer = setInterval(checkDuelVoteAsHost, 150);
}

function checkDuelVoteAsHost() {
    if (duelVote.decided || !duel.isHost) {
        clearInterval(duelVote.hostTimer);
        duelVote.hostTimer = null;
        return;
    }
    const now = Date.now();
    const everyone = Object.keys(duel.teams || {});
    const cast = everyone.map((id) => duelVote.votes[id]).filter((v) => duelVoteOptions().indexOf(v) >= 0);
    const unanimous = everyone.length > 0 && cast.length === everyone.length && cast.every((v) => v === cast[0]);
    if (unanimous) {
        if (!duelVote.unanimousSince) duelVote.unanimousSince = now;
        if (now - duelVote.unanimousSince >= DUEL_VOTE_UNANIMOUS_DELAY_MS) {
            finalizeDuelMapVote();
            return;
        }
    } else {
        duelVote.unanimousSince = 0;
    }
    if (now >= duelVote.endsAt) finalizeDuelMapVote();
}

function resolveDuelMapVote(votes, participants) {
    const maps = duelMapsForMode(duel.mode);
    const randomMap = () => maps[Math.floor(Math.random() * maps.length)];
    const pickOf = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const counts = {};
    for (const id of participants) {
        const v = votes[id];
        if (duelVoteOptions().indexOf(v) >= 0) counts[v] = (counts[v] || 0) + 1;
    }
    const options = Object.keys(counts);
    let pick,
        twist = false;
    if (options.length === 0) {
        pick = 'random';
    } else if (options.length === 1) {
        pick = options[0];
    } else {
        const max = Math.max(...options.map((o) => counts[o]));
        const top = options.filter((o) => counts[o] === max);
        if (top.length > 1) {
            pick = pickOf(top);
        } else if (Math.random() < DUEL_VOTE_MINORITY_CHANCE) {
            const min = Math.min(...options.map((o) => counts[o]));
            pick = pickOf(options.filter((o) => counts[o] === min));
            twist = true;
        } else {
            pick = top[0];
        }
    }
    return { pick, map: pick === 'random' ? randomMap() : pick, twist };
}

function finalizeDuelMapVote() {
    if (duelVote.decided) return;
    duelVote.decided = true;
    if (duelVote.hostTimer) {
        clearInterval(duelVote.hostTimer);
        duelVote.hostTimer = null;
    }
    const result = resolveDuelMapVote(duelVote.votes, Object.keys(duel.teams || {}));
    duel.map = result.map;
    setActiveDuelMap(duel.map);
    duelRoundRef.set(
        buildDuelRoundData({
            scoreA: 0,
            scoreB: 0,
            phase: 'countdown',
            startAt: Date.now() + DUEL_VOTE_RESULT_SHOW_MS + DUEL_ROUND_COUNTDOWN_MS,
            voteResult: { pick: result.pick, map: result.map, twist: result.twist, at: Date.now() },
        })
    );
}

function subscribeDuelVotes(duelRoomId) {
    if (duelVote.ref) duelVote.ref.off();
    duelVote.votes = {};
    duelVote.ref = fbDb.ref('rooms/' + duelRoomId + '/votes');
    const vR = duelVote.ref;
    healOn(
        vR,
        'value',
        (snap) => {
            duelVote.votes = snap.val() || {};
            renderDuelVoteCards();
        },
        () => duelVote.ref === vR
    );
}

function unsubscribeDuelVotes() {
    if (duelVote.ref) {
        duelVote.ref.off();
        duelVote.ref = null;
    }
    if (duelVote.hostTimer) {
        clearInterval(duelVote.hostTimer);
        duelVote.hostTimer = null;
    }
    hideDuelVoteOverlay();
}

function castDuelVote(option) {
    if (!duel.roomId || !fbDb || duelVote.decided || Date.now() >= duelVote.endsAt) return;
    fbDb.ref('rooms/' + duel.roomId + '/votes/' + localPlayerId).set(option);
    gunAudio.playMechanicalSnap(true);
}

function getDuelMapThumbnail(map) {
    if (duelVote.thumbs[map] !== undefined) return duelVote.thumbs[map];
    if (blStaticMap[map]) {
        duelVote.thumbs[map] = blStaticMap[map];
        return blStaticMap[map];
    } // 撮影済みの画像があれば撮らない
    {
        const hit = blPhotoCacheGet('m:' + map);
        if (hit) {
            duelVote.thumbs[map] = hit;
            return hit;
        }
    } // 前回の写真があれば撮らない
    let url = null;
    try {
        const W = 480,
            H = 300;
        const rt = new THREE.WebGLRenderTarget(W, H);
        const cam = new THREE.PerspectiveCamera(48, W / H, 8, 400);
        if (map === 'forest') {
            cam.position.set(-6, 26, 40);
            cam.lookAt(0, 0, 0);
        } else if (map === 'construction') {
            cam.position.set(-26, 42, 52);
            cam.lookAt(0, -2, 0);
        } else if (map === 'dock') {
            cam.position.set(-62, 62, 92);
            cam.lookAt(4, 0, 0);
        } else if (map === 'station') {
            cam.position.set(18, 34, 44);
            cam.lookAt(-2, 0, -4);
        } else if (map === 'ground') {
            cam.position.set(-46, 70, 0);
            cam.lookAt(4, 0, 0);
        } else if (map === 'bridge') {
            cam.position.set(26, 30, -44);
            cam.lookAt(0, 0, -2);
        } else if (map === 'rooms') {
            cam.near = 0.1;
            cam.fov = 72;
            cam.updateProjectionMatrix();
            cam.position.set(-17.6, 1.75, 1.2);
            cam.lookAt(-6, 1.45, -9);
        } else if (map === 'splash') {
            cam.near = 1;
            cam.updateProjectionMatrix();
            cam.position.set(-19, 13, -27);
            cam.lookAt(1, 0.4, -1);
        } else {
            cam.position.set(-22, 30, 30);
            cam.lookAt(0, 0, 0);
        }
        const restore = [];
        const setVis = (o, v) => {
            if (o && o.visible !== v) {
                restore.push([o, o.visible]);
                o.visible = v;
            }
        };
        setVis(duelArenaGroup, duelMapGroupOf(map) === duelArenaGroup);
        setVis(duelForestGroup, map === 'forest');
        setVis(duelConstructionGroup, map === 'construction');
        setVis(duelDockGroup, map === 'dock');
        setVis(duelStationGroup, map === 'station');
        setVis(duelGroundMapGroup, map === 'ground');
        setVis(duelBridgeGroup, map === 'bridge');
        setVis(duelRoomsGroup, map === 'rooms');
        setVis(duelSplashGroup, map === 'splash');
        setVis(lobbyGroup, false);
        if (typeof arenaGroup !== 'undefined') setVis(arenaGroup, false);
        setVis(player, false);
        for (const id in remotePlayers) setVis(remotePlayers[id].mesh, false);
        for (const d of devStaff.list) setVis(d.mesh, false);

        const fogNear = scene.fog.near,
            fogFar = scene.fog.far;
        if (map === 'construction') {
            scene.fog.near = CONSTRUCTION_FOG_NEAR;
            scene.fog.far = CONSTRUCTION_FOG_FAR;
        }
        if (map === 'dock') {
            scene.fog.near = DOCK_FOG_NEAR;
            scene.fog.far = DOCK_FOG_FAR;
        }
        if (map === 'ground') {
            scene.fog.near = GROUND_FOG_NEAR;
            scene.fog.far = GROUND_FOG_FAR;
        }

        const fogColor = scene.fog.color.getHex(),
            bgColor = scene.background.getHex(),
            lightNow = mapLightingNow;

        if (map === 'forest' || map === 'construction' || map === 'dock' || map === 'ground') {
            scene.fog.color.setHex(SKY_COLOR);
            scene.background.setHex(SKY_COLOR);
        }
        if (map === 'station') {
            scene.fog.near = STATION_FOG_NEAR;
            scene.fog.far = STATION_FOG_FAR;
            scene.fog.color.setHex(STATION_SKY_COLOR);
            scene.background.setHex(STATION_SKY_COLOR);
            applyMapLighting(true);
        } else applyMapLighting(map);
        if (map === 'bridge') {
            scene.fog.near = BRIDGE_FOG_NEAR;
            scene.fog.far = BRIDGE_FOG_FAR;
            scene.fog.color.setHex(BRIDGE_SKY_COLOR);
            scene.background.setHex(BRIDGE_SKY_COLOR);
        }
        if (map === 'classic') {
            scene.fog.near = RANGE_FOG_NEAR;
            scene.fog.far = RANGE_FOG_FAR;
            scene.fog.color.setHex(RANGE_SKY_COLOR);
            scene.background.setHex(RANGE_SKY_COLOR);
        }

        mapSkyFog(map);
        const px = new Uint8Array(W * H * 4);
        let blank = true;
        for (let attempt = 0; attempt < 3 && blank; attempt++) {
            renderer.setRenderTarget(rt);
            if (attempt === 0) {
                try {
                    renderer.compile(scene, cam);
                } catch (e) {}
                renderer.render(scene, cam);
            }
            renderer.render(scene, cam);
            renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
            blank = duelThumbIsBlank(px);
        }
        scene.fog.near = fogNear;
        scene.fog.far = fogFar;
        scene.fog.color.setHex(fogColor);
        scene.background.setHex(bgColor);
        applyMapLighting(lightNow);
        renderer.setRenderTarget(null);
        duelThumbBlank = blank;
        for (let i = restore.length - 1; i >= 0; i--) restore[i][0].visible = restore[i][1];
        rt.dispose();
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        const ctx = c.getContext('2d');
        const img = ctx.createImageData(W, H);
        for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
        ctx.putImageData(img, 0, 0);
        url = duelThumbBlank ? null : c.toDataURL('image/jpeg', 0.85);
    } catch (e) {
        url = null;
        duelThumbBlank = true;
    }
    if (duelThumbBlank) {
        duelVote.thumbTries = duelVote.thumbTries || {};
        duelVote.thumbTries[map] = (duelVote.thumbTries[map] | 0) + 1;
        if (duelVote.thumbTries[map] < 4) return null;
        url = null;
    }
    duelVote.thumbs[map] = url;
    if (url) blPhotoCachePut('m:' + map, url);
    return url;
}
let duelThumbBlank = false;

function duelThumbIsBlank(px) {
    let lit = 0,
        n = 0;
    for (let i = 0; i < px.length; i += 4 * 17) {
        n++;
        if (px[i] > 12 || px[i + 1] > 12 || px[i + 2] > 12) lit++;
    }
    return lit < n * 0.02;
}

function duelVoteCardBackground(option) {
    if (option === 'random') {
        return 'radial-gradient(circle at 50% 42%, rgba(255,255,255,0.18) 0 18%, transparent 19%), linear-gradient(135deg, #5b2bd6, #1b8fd6 55%, #19c08a)';
    }
    const url = getDuelMapThumbnail(option);
    if (url) return 'url(' + url + ')';
    if (option === 'construction') return 'linear-gradient(160deg, #9fd8f2, #4f8fc4)';
    if (option === 'dock') return 'linear-gradient(160deg, #6fb7e6, #2f6fa8)';
    if (option === 'station') return 'linear-gradient(160deg, #f0a878, #8a5a7a)';
    if (option === 'ground') return 'linear-gradient(160deg, #7ccf52, #8d5fd6)';
    if (option === 'rooms') return 'linear-gradient(160deg, #c79f45, #2b2210)';
    if (option === 'splash') return 'linear-gradient(160deg, #7fd3f2, #f8cf30)';
    if (option === 'bridge') return 'linear-gradient(160deg, #8fbfe0, #f2c21b)';
    return option === 'forest'
        ? 'linear-gradient(160deg, #2c6b3a, #173d22)'
        : 'linear-gradient(160deg, #7c8793, #3f4650)';
}

function buildDuelVoteCards() {
    const grid = document.getElementById('duel-vote-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (const opt of duelVoteOptions()) {
        const card = document.createElement('div');
        card.className = 'vote-card';
        card.dataset.option = opt;
        card.style.background = duelVoteCardBackground(opt);
        card.style.backgroundSize = 'cover';
        card.style.backgroundPosition = 'center';
        if (opt === 'random') {
            const q = document.createElement('div');
            q.textContent = '?';
            q.style.cssText =
                'position:absolute;inset:0 0 38px 0;display:flex;align-items:center;justify-content:center;font-size:64px;font-weight:900;text-shadow:0 4px 10px rgba(0,0,0,0.5);';
            card.appendChild(q);
        }
        const count = document.createElement('div');
        count.className = 'vote-count';
        card.appendChild(count);
        const label = document.createElement('div');
        label.className = 'vote-label';
        label.textContent = DUEL_VOTE_LABEL[opt] || opt;
        card.appendChild(label);
        const onPick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            castDuelVote(opt);
        };
        card.addEventListener('click', onPick);
        card.addEventListener('touchend', onPick, { passive: false });
        grid.appendChild(card);
    }
}

function renderDuelVoteCards() {
    const grid = document.getElementById('duel-vote-grid');
    if (!grid) return;
    const nameOf = (id) =>
        id === localPlayerId
            ? 'あなた'
            : (remoteMeta[id] && remoteMeta[id].name) || (remotePlayers[id] && remotePlayers[id].name) || 'Player';
    for (const card of grid.children) {
        const opt = card.dataset.option;
        const voters = Object.keys(duelVote.votes).filter(
            (id) => duelVote.votes[id] === opt && duel.teams && duel.teams[id]
        );
        card.classList.toggle('mine', duelVote.votes[localPlayerId] === opt);
        card.classList.toggle('has-votes', voters.length > 0);
        const count = card.querySelector('.vote-count');
        count.innerHTML = '';
        for (const id of voters) {
            const pip = document.createElement('div');
            pip.className = 'vote-pip team-' + (duel.teams[id] || 'A');
            pip.textContent = nameOf(id);
            count.appendChild(pip);
        }
    }
}

function showDuelVoteOverlay(data) {
    const key = 'vote-' + data.voteStartAt;
    duelVote.startAt = data.voteStartAt || Date.now();
    duelVote.endsAt = data.voteEndsAt || duelVote.startAt + DUEL_VOTE_DURATION_MS;
    if (duelVote.shownKey === key) return;
    duelVote.shownKey = key;
    if (!duel.isHost) duelVote.decided = false;
    if (duelVote.resultHideTimer) {
        clearTimeout(duelVote.resultHideTimer);
        duelVote.resultHideTimer = null;
    }
    const el = document.getElementById('duel-vote-overlay');
    if (!el) return;
    buildDuelVoteCards();
    renderDuelVoteCards();
    document.getElementById('duel-vote-twist').style.display = 'none';
    const timerEl = document.getElementById('duel-vote-timer');
    timerEl.classList.remove('decided');
    document.getElementById('duel-vote-sub').textContent = '遊びたいマップを選んでください';
    el.style.display = 'flex';
    duelFreezeMovement = true;
    blExitLock();
    if (duelVote.uiTimer) clearInterval(duelVote.uiTimer);
    duelVote.uiTimer = setInterval(updateDuelVoteTimerUI, 100);
    updateDuelVoteTimerUI();
}

function updateDuelVoteTimerUI() {
    const timerEl = document.getElementById('duel-vote-timer');
    const sub = document.getElementById('duel-vote-sub');
    if (!timerEl) return;
    const now = Date.now();
    if (now < duelVote.startAt) {
        timerEl.textContent = (DUEL_VOTE_DURATION_MS / 1000).toFixed(1);
        sub.textContent = '他のプレイヤーの読み込みを待っています…';
        return;
    }
    const left = Math.max(0, duelVote.endsAt - now) / 1000;
    timerEl.textContent = left.toFixed(1);

    const everyone = Object.keys(duel.teams || {});
    const cast = everyone.map((id) => duelVote.votes[id]).filter(Boolean);
    const unanimous = everyone.length > 0 && cast.length === everyone.length && cast.every((v) => v === cast[0]);
    sub.textContent = unanimous
        ? '全員一致! まもなく「' + (DUEL_VOTE_LABEL[cast[0]] || cast[0]) + '」に決定'
        : '遊びたいマップを選んでください';
}

function showDuelVoteResult(result) {
    const el = document.getElementById('duel-vote-overlay');
    if (!el || el.style.display === 'none') return;
    if (duelVote.uiTimer) {
        clearInterval(duelVote.uiTimer);
        duelVote.uiTimer = null;
    }
    duelVote.decided = true;
    const grid = document.getElementById('duel-vote-grid');
    for (const card of grid.children) {
        const win = card.dataset.option === result.pick;
        card.classList.toggle('winner', win);
        card.classList.toggle('loser', !win);
    }
    const timerEl = document.getElementById('duel-vote-timer');
    timerEl.classList.add('decided');
    timerEl.textContent = '決定';
    const mapName = DUEL_MAP_LABEL[result.map] || result.map;
    document.getElementById('duel-vote-sub').textContent =
        (result.pick === 'random' ? 'ランダム → ' : '') + mapName + ' で対戦!';
    document.getElementById('duel-vote-twist').style.display = result.twist ? 'block' : 'none';
    if (duelVote.resultHideTimer) clearTimeout(duelVote.resultHideTimer);
    duelVote.resultHideTimer = setTimeout(hideDuelVoteOverlay, DUEL_VOTE_RESULT_SHOW_MS - 200);
}

function hideDuelVoteOverlay() {
    const el = document.getElementById('duel-vote-overlay');
    if (el) el.style.display = 'none';
    if (duelVote.uiTimer) {
        clearInterval(duelVote.uiTimer);
        duelVote.uiTimer = null;
    }
    if (duelVote.resultHideTimer) {
        clearTimeout(duelVote.resultHideTimer);
        duelVote.resultHideTimer = null;
    }
}

let _duelCdEl = null;
function exitDuelToLobby() {
    if (srv.viewer) {
        srvDetachViewer();
        return;
    }
    accOnExitDuel();
    rankHideOut();
    accMatchT0 = 0;

    const cdEl = document.getElementById('duel-round-countdown');
    if (cdEl) cdEl.style.display = 'none';
    duelCountdownActive = false;
    hideDuelRespawnScreen();
    clearDuelRespawnGrace();
    stopDuelLoadoutWatch();
    hideDuelRoundResult();
    clearAllCorpses();
    const overlay = document.getElementById('duel-victory-overlay');
    if (overlay) overlay.style.display = 'none';
    endDuelResultShow();
    const deathOverlay = document.getElementById('duel-death-overlay');
    if (deathOverlay) deathOverlay.style.display = 'none';
    const btnRematch = document.getElementById('duel-btn-rematch');
    if (btnRematch) {
        btnRematch.textContent = 'リマッチ';
        btnRematch.disabled = false;
    }

    unregisterLiveDuel();
    leaveCurrentRoom();
    despawnAllRemotePlayers();

    duel.active = false;
    clearDuelTimeUp();

    if (typeof updateAmmoUI === 'function') updateAmmoUI();
    duel.roomId = null;
    duel.opponentId = null;
    duel.myScore = 0;
    duel.scores = { A: 0, B: 0, C: 0 };
    duel.opponentScore = 0;
    duel.phase = 'none';
    duel.mode = '1v1';
    duel.myTeam = 'A';
    duel.teams = {};
    duel.downed = {};
    duel.hostId = null;
    duel.matchId = null;
    duel.currentRoundStartAt = 0;
    if (duelSpectateTimer) {
        clearInterval(duelSpectateTimer);
        duelSpectateTimer = null;
    }
    duelSpectateTarget = null;
    duelFreezeMovement = false;
    duelCountdownActive = false;
    if (typeof loadoutScreenOpen !== 'undefined' && loadoutScreenOpen) {
        loadoutScreenOpen = false;
        document.getElementById('loadout-overlay').classList.remove('active');
    }
    updateDuelScoreboard();

    pvp.isDown = false;
    pvp.hp = pvp.maxHp;
    updateHpUI();
    player.visible = true;

    connectToRoom(MAIN_LOBBY_ID);
    setGameMode('lobby');
    if (!isMobileDevice()) blRequestLock();
}
