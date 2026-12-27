const adminHitboxOverlays = new Map();
function updateAdminHitboxDebug() {
    const list = adminState.hitbox ? remoteHitMeshes.concat(dummyHitMeshes) : [];
    const want = new Set(list);
    for (const [m, o] of adminHitboxOverlays) {
        if (!want.has(m)) {
            scene.remove(o);
            o.material.dispose();
            adminHitboxOverlays.delete(m);
        }
    }
    for (const m of list) {
        let o = adminHitboxOverlays.get(m);
        if (!o) {
            const dummy = m.userData.dummyRoot;
            const isHead = m.userData.hitPart === 'head' || (dummy && dummy.userData.headHit === m);
            o = new THREE.Mesh(
                m.userData.hitGeo || m.geometry,
                new THREE.MeshBasicMaterial({
                    color: isHead ? 0xff3355 : 0xffd400,
                    wireframe: true,
                    depthTest: false,
                    transparent: true,
                    opacity: 0.85,
                })
            );
            o.matrixAutoUpdate = false;
            o.renderOrder = 999;
            o.raycast = () => {};
            scene.add(o);
            adminHitboxOverlays.set(m, o);
        }

        let vis = true;
        for (let p = m.parent; p; p = p.parent) {
            if (!p.visible) {
                vis = false;
                break;
            }
        }
        o.visible = vis;
        if (vis) {
            m.updateWorldMatrix(true, false);
            o.matrix.copy(m.matrixWorld);
        }
    }
}

const adminEspEls = new Map();
const _espTop = new THREE.Vector3(),
    _espFoot = new THREE.Vector3();
function updateAdminEsp() {
    let layer = document.getElementById('admin-esp');
    const on = (adminState.esp && localIsAdmin) || chtWallOn(),
        espT = chtEspTargets();
    if (layer) {
        layer.classList.toggle('cht', chtWallOn());
        layer.classList.toggle('lite', isLiteCheat(cht.wallKey));
    }
    if (!on) {
        if (layer) layer.style.display = 'none';
        return;
    }
    if (!layer) {
        layer = document.createElement('div');
        layer.id = 'admin-esp';
        document.body.appendChild(layer);
    }
    layer.style.display = '';
    const W = window.innerWidth,
        H = window.innerHeight;
    const seen = new Set();
    camera.updateMatrixWorld(true);
    for (const id in espT) {
        const e = espT[id];
        if (!e.mesh || e.isDown || e.remoteGameMode !== gameMode) continue;
        _espTop.copy(e.mesh.position);
        _espTop.y += 2.05;
        _espFoot.copy(e.mesh.position);
        const dist = player.position.distanceTo(e.mesh.position);
        _espTop.project(camera);
        _espFoot.project(camera);
        if (_espTop.z > 1 || _espFoot.z > 1) continue;
        seen.add(id);
        let el = adminEspEls.get(id);
        if (!el) {
            el = document.createElement('div');
            el.className = 'esp';
            el.innerHTML = '<div class="nm"></div><div class="box"></div><div class="hpbar"><i></i></div>';
            layer.appendChild(el);
            adminEspEls.set(id, el);
        }
        const x = (_espTop.x * 0.5 + 0.5) * W,
            yTop = (-_espTop.y * 0.5 + 0.5) * H,
            yFoot = (-_espFoot.y * 0.5 + 0.5) * H;
        const h = Math.max(8, yFoot - yTop),
            w = h * 0.45;
        const m = remoteMeta[id] || {};
        const hp = typeof m.hp === 'number' ? m.hp : null;
        el.classList.toggle('ally', duel.active && isTeammate(id));
        el.style.left = x + 'px';
        el.style.top = yTop + 'px';
        el.firstChild.textContent = (e.name || id) + (hp !== null ? '  HP ' + hp : '') + '  ' + dist.toFixed(0) + 'm';
        const box = el.children[1];
        box.style.width = w + 'px';
        box.style.height = h + 'px';
        const bar = el.children[2];
        bar.style.width = w + 'px';
        bar.firstChild.style.width = (hp === null ? 100 : Math.max(0, Math.min(100, (hp / hpMaxOf(id)) * 100))) + '%';

        el.style.transform = 'translate(-50%, -14px)';
    }
    for (const [id, el] of adminEspEls)
        if (!seen.has(id)) {
            el.remove();
            adminEspEls.delete(id);
        }
}

function listLiveDuelsOnce(cb) {
    if (srv.on) {
        cb([{ id: srv.roomId, mode: 'ローカルサーバー(AI対AI)', ts: Date.now() }]);
        return;
    }
    if (!fbDb) {
        cb([]);
        return;
    }
    fbDb.ref('rooms/' + MAIN_LOBBY_ID + '/liveDuels').once('value', (snap) => {
        const v = snap.val() || {};
        const now = Date.now();
        const out = [];
        for (const id in v) {
            const ts = (v[id] && v[id].ts) || 0;
            if (typeof ts === 'number' && now - ts > LIVE_DUEL_STALE_MS) continue;
            out.push({ id, mode: (v[id] && v[id].mode) || '1v1', ts });
        }
        out.sort((a, b) => b.ts - a.ts);
        cb(out);
    });
}
function startAdminGhost(duelRoomId) {
    if (srv.on && duelRoomId === srv.roomId) {
        if (duel.active || adminGhost.active || srv.viewer) return;
        adminGhost.prevDb = fbDb;
        adminGhost.srv = true;
        fbDb = srv.db;
    }
    if (duel.active || adminGhost.active || !fbDb) {
        if (adminGhost.srv && !adminGhost.active) {
            fbDb = adminGhost.prevDb;
            adminGhost.srv = false;
        }
        return;
    }
    cancelDuelMatchCountdown();
    leaveCurrentRoom();
    despawnAllRemotePlayers();
    currentRoomId = null;
    adminGhost.active = true;
    adminGhost.roomId = duelRoomId;
    const base = 'rooms/' + duelRoomId;

    adminGhost.refs = [];
    const sub = (ref, ev, cb) => {
        ref.on(ev, cb);
        adminGhost.refs.push([ref, ev, cb]);
    };
    const presence = fbDb.ref(base + '/presence');
    sub(presence, 'value', (snap) => applyPresenceMeta(snap.val() || {}));
    const players = fbDb.ref(base + '/players');
    sub(players, 'child_added', (snap) => {
        if (snap.key !== localPlayerId) spawnRemotePlayer(snap.key, snap.val());
    });
    sub(players, 'child_changed', (snap) => {
        if (snap.key !== localPlayerId) updateRemotePlayerTarget(snap.key, snap.val());
    });
    sub(players, 'child_removed', (snap) => despawnRemotePlayer(snap.key));
    const events = fbDb.ref(base + '/events');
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
    const round = fbDb.ref(base + '/round');
    sub(round, 'value', (snap) => {
        const d = snap.val();
        const map = d && DUEL_MAPS.indexOf(d.map) >= 0 ? d.map : null;
        if (map && map !== activeDuelMap) {
            if (srv.depth > 0) srv.mapDirty = true;
            else setActiveDuelMap(map);
        }
    });

    adminGhost.ref = fbDb.ref(base + '/ghosts/' + localPlayerId);
    adminGhost.ref.onDisconnect().remove();
    adminGhost.visible = false;
    adminGhost.lastPub = '';
    adminGhost.pubT = 0;
    adminGhost.ref.set({ nm: localPlayerName, ad: 1, v: 0, ts: Date.now() });
    subscribeAdminBanners();

    adminState.god = true;
    adminState.fly = true;
    player.visible = false;
    setGameMode('duelArena');
    if (adminGhost.srv) setActiveDuelMap(srv.map);
    player.position.set(0, 10, 0);
    state.velocityY = 0;
    showAdminToast(
        'ゴーストとして試合に入りました(相手からは見えません。管理者パネルで操作・姿を見せることもできます)'
    );
    renderAdminPanel();
}
function stopAdminGhost() {
    if (!adminGhost.active) return;
    for (const r of adminGhost.refs) r[0].off(r[1], r[2]);
    adminGhost.refs = [];
    if (adminGhost.ref) {
        adminGhost.ref.remove();
        adminGhost.ref = null;
    }
    adminGhost.visible = false;
    unsubscribeAdminBanners();
    adminGhost.active = false;
    adminGhost.roomId = null;
    if (adminGhost.srv) {
        fbDb = adminGhost.prevDb || null;
        adminGhost.prevDb = null;
        adminGhost.srv = false;
    }
    despawnAllRemotePlayers();
    for (const mid in remoteMeta) delete remoteMeta[mid];
    player.visible = true;
    adminState.fly = false;
    setGameMode('lobby');
    player.position.set(0, 0, 3);
    state.velocityY = 0;
    connectToRoom(MAIN_LOBBY_ID);
    renderAdminPanel();
}
