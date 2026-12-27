const LOBBY_TV_K = BREAK_SCALE / 1.6;
const LOBBY_TV = { x: BREAK.xBack + 0.33, y: BREAK.tvY, z: BREAK.doorZ, w: 6.4 * LOBBY_TV_K, h: 3.6 * LOBBY_TV_K };
const LOBBY_TV_RT_W = 640,
    LOBBY_TV_RT_H = 360;
const LOBBY_TV_WATCH_DIST = 45;
const LOBBY_TV_FPS = 20;
const LIVE_DUEL_HEARTBEAT_MS = 15000;
const LIVE_DUEL_STALE_MS = 45000;
const LOBBY_TV_ENDED_RETRY_MS = 20000; // 終わった試合(matchEnd/vote)の部屋は、この間は映さずに候補から外す。リマッチで動き出したら映せるよう、あとで見直す
const LOBBY_TV_TEAM_COLORS = { A: 0x3d8bff, B: 0xff4d4d, C: 0xa9b1bd };
const lobbyTv = {
    built: false,
    group: null,
    screenMat: null,
    overlayCanvas: null,
    overlayCtx: null,
    overlayTex: null,
    rt: null,
    cam: null,
    proxyGroup: null,
    proxies: {},
    listRef: null,
    list: {},
    seen: {},
    feedId: null,
    feedRefs: [],
    players: {},
    names: {},
    round: null,
    roundReady: false,
    ended: {},
    renderAcc: 0,
    noiseAcc: 0,
    overlayKey: '',
    camTarget: null,
    camInit: false,
    live: false,
};
function lobbyBuildDuelTv() {
    const T = LOBBY_TV;
    const g = new THREE.Group();
    g.position.set(T.x, T.y, T.z);
    g.rotation.y = Math.PI / 2;

    const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(T.w + 0.36, T.h + 0.36, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.4, metalness: 0.6 })
    );
    bezel.position.z = -0.08;
    g.add(bezel);

    const bracket = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.9, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x2a2e36, roughness: 0.6, metalness: 0.7 })
    );
    bracket.position.z = -0.24;
    g.add(bracket);

    lobbyTv.rt = new THREE.WebGLRenderTarget(LOBBY_TV_RT_W, LOBBY_TV_RT_H, {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
    });
    lobbyTv.screenMat = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(T.w, T.h), lobbyTv.screenMat);
    screen.position.z = 0.035;
    g.add(screen);

    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 576;
    lobbyTv.overlayCanvas = c;
    lobbyTv.overlayCtx = c.getContext('2d');
    lobbyTv.overlayTex = new THREE.CanvasTexture(c);
    lobbyTv.overlayMat = new THREE.MeshBasicMaterial({
        map: lobbyTv.overlayTex,
        transparent: true,
        toneMapped: false,
        depthWrite: false,
    });
    const overlay = new THREE.Mesh(new THREE.PlaneGeometry(T.w, T.h), lobbyTv.overlayMat);
    overlay.position.z = 0.045;
    g.add(overlay);
    lobbyGroup.add(g);
    lobbyTv.group = g;

    lobbyTv.cam = new THREE.PerspectiveCamera(50, LOBBY_TV_RT_W / LOBBY_TV_RT_H, 0.3, 250);
    lobbyTv.camTarget = new THREE.Vector3();
    lobbyTv.proxyGroup = new THREE.Group();
    lobbyTv.proxyGroup.visible = false;
    scene.add(lobbyTv.proxyGroup);
    lobbyTv.built = true;
    drawLobbyTvOverlay(true);
}

const lobbyTvRp = {};
function tvRemotesRun(fn) {
    const saved = {};
    for (const k in remotePlayers) {
        saved[k] = remotePlayers[k];
        delete remotePlayers[k];
    }
    for (const k in lobbyTvRp) remotePlayers[k] = lobbyTvRp[k];
    try {
        fn();
    } finally {
        for (const k in lobbyTvRp) delete lobbyTvRp[k];
        for (const k in remotePlayers) {
            lobbyTvRp[k] = remotePlayers[k];
            delete remotePlayers[k];
        }
        for (const k in saved) remotePlayers[k] = saved[k];
    }
}
function lobbyTvSpawn(id, d, team) {
    try {
        let mesh = null;
        tvRemotesRun(() => {
            spawnRemotePlayer(id, d);
            const e = remotePlayers[id];
            if (!e) return;
            e.remoteGameMode = 'lobby';
            e.tvData = d;
            e.name = lobbyTv.names[id] || e.name;
            for (const m of e.hitMeshes) {
                const i = remoteHitMeshes.indexOf(m);
                if (i >= 0) remoteHitMeshes.splice(i, 1);
            }
            lobbyTv.proxyGroup.add(e.mesh);
            if (e.glintSprite) lobbyTv.proxyGroup.add(e.glintSprite);
            mesh = e.mesh;
        });
        if (mesh) return mesh;
    } catch (err) {
        console.warn('テレビの選手を作れませんでした(簡易の姿にします)', err);
    }
    return makeLobbyTvProxy(team);
}
function lobbyTvDespawn(id) {
    const px = lobbyTv.proxies[id];
    if (lobbyTvRp[id]) {
        const e = lobbyTvRp[id];
        try {
            tvRemotesRun(() => despawnRemotePlayer(id));
        } catch (err) {}
        if (e.mesh && e.mesh.parent) e.mesh.parent.remove(e.mesh);
        if (e.glintSprite && e.glintSprite.parent) e.glintSprite.parent.remove(e.glintSprite);
    } else if (px) lobbyTv.proxyGroup.remove(px);
}
function makeLobbyTvProxy(team) {
    const color = LOBBY_TV_TEAM_COLORS[team] || 0xdddddd;
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.5, emissive: color, emissiveIntensity: 0.25 });
    const p = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.15, 0.42), mat);
    body.position.y = 0.95;
    p.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), mat);
    head.position.y = 1.78;
    p.add(head);
    const nose = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.12, 0.3),
        new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    nose.position.set(0, 1.78, 0.3);
    p.add(nose);
    const legs = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.4, 0.34),
        new THREE.MeshStandardMaterial({ color: 0x22252c })
    );
    legs.position.y = 0.2;
    p.add(legs);
    return p;
}

function drawLobbyTvOverlay(noSignal, matchText) {
    const ctx = lobbyTv.overlayCtx,
        c = lobbyTv.overlayCanvas;
    if (!ctx) return;
    const W = c.width,
        H = c.height;
    if (noSignal) {
        if (!lobbyTv.noiseTexs) {
            lobbyTv.noiseTexs = [];
            const cell = 8,
                cw = Math.ceil(W / cell),
                ch = Math.ceil(H / cell);
            for (let f = 0; f < 4; f++) {
                const small = document.createElement('canvas');
                small.width = cw;
                small.height = ch;
                const sctx = small.getContext('2d'),
                    img = sctx.createImageData(cw, ch),
                    d = img.data;
                for (let i = 0; i < cw * ch; i++) {
                    const v = (Math.random() * 200) | 0;
                    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
                    d[i * 4 + 3] = 255;
                }
                sctx.putImageData(img, 0, 0);
                const big = document.createElement('canvas');
                big.width = W;
                big.height = H;
                const g = big.getContext('2d');
                g.imageSmoothingEnabled = false;
                g.drawImage(small, 0, 0, cw * cell, ch * cell);
                g.fillStyle = 'rgba(0,0,0,0.55)';
                g.fillRect(W * 0.2, H * 0.38, W * 0.6, H * 0.24);
                g.fillStyle = '#ffffff';
                g.font = 'bold 84px "Segoe UI", sans-serif';
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.fillText('NO SIGNAL', W / 2, H / 2);
                {
                    const bits = img;
                    lobbyTv.noiseTexs.push(
                        leanCanvasTexture(big, (g2) => {
                            const sm = document.createElement('canvas');
                            sm.width = cw;
                            sm.height = ch;
                            sm.getContext('2d').putImageData(bits, 0, 0);
                            g2.imageSmoothingEnabled = false;
                            g2.drawImage(sm, 0, 0, cw * cell, ch * cell);
                            g2.fillStyle = 'rgba(0,0,0,0.55)';
                            g2.fillRect(W * 0.2, H * 0.38, W * 0.6, H * 0.24);
                            g2.fillStyle = '#ffffff';
                            g2.font = 'bold 84px "Segoe UI", sans-serif';
                            g2.textAlign = 'center';
                            g2.textBaseline = 'middle';
                            g2.fillText('NO SIGNAL', W / 2, H / 2);
                        })
                    );
                }
            }
            lobbyTv.noiseIdx = 0;
        }

        lobbyTv.noiseIdx = (lobbyTv.noiseIdx + 1 + ((Math.random() * 3) | 0)) % lobbyTv.noiseTexs.length;
        lobbyTv.overlayMat.map = lobbyTv.noiseTexs[lobbyTv.noiseIdx];
        return;
    }
    lobbyTv.overlayMat.map = lobbyTv.overlayTex;
    ctx.clearRect(0, 0, W, H);
    {
        const bx = 28,
            by = 26,
            bw = 170,
            bh = 64;
        ctx.fillStyle = '#e0162b';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 10);
        else ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(bx + 34, by + bh / 2, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 44px "Segoe UI", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('LIVE', bx + 56, by + bh / 2 + 2);

        if (matchText) {
            ctx.font = 'bold 46px "Segoe UI", sans-serif';
            let size = 46;
            while (ctx.measureText(matchText).width > W * 0.86 && size > 20) {
                size -= 2;
                ctx.font = 'bold ' + size + 'px "Segoe UI", sans-serif';
            }
            const tw = ctx.measureText(matchText).width;
            ctx.fillStyle = 'rgba(0,0,0,0.62)';
            ctx.fillRect(W / 2 - tw / 2 - 26, H - 104, tw + 52, 72);
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.fillText(matchText, W / 2, H - 66);
        }
    }
    lobbyTv.overlayTex.needsUpdate = true;
}

function lobbyTvUnsubscribeFeed() {
    for (const r of lobbyTv.feedRefs) {
        try {
            r[0].off(r[1], r[2]);
        } catch (e) {}
    }
    lobbyTv.feedRefs = [];
    lobbyTv.feedId = null;
    lobbyTv.players = {};
    lobbyTv.names = {};
    lobbyTv.round = null;
    lobbyTv.roundReady = false;
    for (const id in lobbyTv.proxies) lobbyTvDespawn(id);
    lobbyTv.proxies = {};
    lobbyTv.camInit = false;
    clearTvCorpses();
}
function lobbyTvSubscribeFeed(roomId) {
    lobbyTvUnsubscribeFeed();
    lobbyTv.feedId = roomId;
    const db = srv.on && roomId === srv.roomId ? srv.db : fbDb;
    const base = 'rooms/' + roomId + '/';
    const playersRef = db.ref(base + 'players');
    const onPlayers = playersRef.on('value', (snap) => {
        if (lobbyTv.feedId === roomId) lobbyTv.players = snap.val() || {};
    });
    const presenceRef2 = db.ref(base + 'presence');
    const onPresence = presenceRef2.on('value', (snap) => {
        if (lobbyTv.feedId !== roomId) return;
        const v = snap.val() || {},
            names = {};
        for (const id in v) if (v[id] && typeof v[id] === 'object' && v[id].nm) names[id] = v[id].nm;
        lobbyTv.names = names;
    });
    const roundRef = db.ref(base + 'round');
    const onRound = roundRef.on('value', (snap) => {
        if (lobbyTv.feedId !== roomId) return;
        lobbyTv.round = snap.val();
        lobbyTv.roundReady = true;
        // 試合が終わった部屋(結果画面・リマッチ投票中)は、プレイヤーの最後の位置が残っているだけの静止画になる。映さない
        if (lobbyTvRoundEnded()) lobbyTv.ended[roomId] = Date.now();
        else delete lobbyTv.ended[roomId];
    });
    lobbyTv.feedRefs = [
        [playersRef, 'value', onPlayers],
        [presenceRef2, 'value', onPresence],
        [roundRef, 'value', onRound],
    ];
}
function lobbyTvUnsubscribeList() {
    if (lobbyTv.listRef) {
        try {
            lobbyTv.listRef.off();
        } catch (e) {}
    }
    lobbyTv.listRef = null;
    lobbyTv.list = {};
    lobbyTv.seen = {};
}

function lobbyTvRoundEnded() {
    const ph = lobbyTv.round && lobbyTv.round.phase;
    return ph === 'matchEnd' || ph === 'vote';
}
function lobbyTvPickLiveDuel() {
    const now = Date.now();
    let best = null,
        bestTs = -1;
    for (const id in lobbyTv.ended) if (!(id in lobbyTv.list)) delete lobbyTv.ended[id];
    for (const id in lobbyTv.list) {
        const e = lobbyTv.list[id];
        if (!e) continue;
        if (lobbyTv.ended[id] && now - lobbyTv.ended[id] < LOBBY_TV_ENDED_RETRY_MS) continue;
        const seen = lobbyTv.seen[id];
        if (!seen || now - seen.at > LIVE_DUEL_STALE_MS) continue;
        if ((e.ts || 0) > bestTs) {
            bestTs = e.ts || 0;
            best = id;
        }
    }
    return best;
}

function lobbyTvMatchText() {
    const r = lobbyTv.round;
    const teams = (r && r.teams) || {};
    const ids = Object.keys(teams).length ? Object.keys(teams) : Object.keys(lobbyTv.players);
    const nameOf = (id) => lobbyTv.names[id] || 'Player';
    const a = ids
        .filter((id) => teams[id] === 'A')
        .sort()
        .map(nameOf);
    const b = ids
        .filter((id) => teams[id] === 'B')
        .sort()
        .map(nameOf);
    const c = ids
        .filter((id) => teams[id] === 'C')
        .sort()
        .map(nameOf);
    if (r && r.mode === 'ffa') return 'FFA  ' + ids.slice().sort().map(nameOf).join(' / ');
    if (!a.length && !b.length) return '';
    return (a.join(' & ') || '?') + '  vs  ' + (b.join(' & ') || '?') + (c.length ? '  vs  ' + c.join(' & ') : '');
}

// 試合を抜けてもうロビーにいる人(自分も)。試合の部屋に最後の位置だけ残っていることがあるので、中継には出さない
function lobbyTvGhost(id) {
    return (
        !(srv.on && lobbyTv.feedId === srv.roomId) &&
        (id === localPlayerId || !!(remotePlayers[id] && remotePlayers[id].remoteGameMode === 'lobby'))
    );
}
function updateLobbyTv(delta) {
    if (!lobbyTv.built) return;
    const srvTv = srv.on && !!srv.db;
    const inLobby = gameMode === 'lobby' && (srvTv || (!!fbDb && currentRoomId === MAIN_LOBBY_ID));

    if (inLobby && !srvTv && !lobbyTv.listRef) {
        lobbyTv.listRef = fbDb.ref('rooms/' + MAIN_LOBBY_ID + '/liveDuels');
        lobbyTv.listRef.on('value', (snap) => {
            const v = snap.val() || {};
            const now = Date.now();
            for (const id in v) {
                const prev = lobbyTv.seen[id];
                const ts = v[id] && v[id].ts;
                if (!prev || prev.ts !== ts) lobbyTv.seen[id] = { ts, at: now };
            }
            for (const id in lobbyTv.seen) if (!(id in v)) delete lobbyTv.seen[id];
            lobbyTv.list = v;
        });
    } else if (!inLobby && lobbyTv.listRef) {
        lobbyTvUnsubscribeList();
        lobbyTvUnsubscribeFeed();
    }
    if (!inLobby) {
        lobbyTv.live = false;
        lobbyTvShowNoSignal(delta);
        return;
    }

    const T = LOBBY_TV;
    const near = Math.hypot(player.position.x - T.x, player.position.z - T.z) < LOBBY_TV_WATCH_DIST;
    const pick = near ? (srvTv ? srv.roomId : lobbyTvPickLiveDuel()) : null;
    if (pick !== lobbyTv.feedId) {
        if (pick) lobbyTvSubscribeFeed(pick);
        else lobbyTvUnsubscribeFeed();
    }
    if (!near) {
        lobbyTv.live = false;
        lobbyTvShowNoSignal(delta);
        return;
    }

    const teams = (lobbyTv.round && lobbyTv.round.teams) || {};
    let count = 0,
        cx = 0,
        cz = 0;
    for (const id in lobbyTv.players) {
        const d = lobbyTv.players[id];
        if (!d || typeof d.x !== 'number' || lobbyTvGhost(id)) continue;
        let px = lobbyTv.proxies[id];
        if (!px) {
            px = lobbyTvSpawn(id, d, teams[id] || 'A');
            if (!lobbyTvRp[id]) {
                px.position.set(d.x, d.y || 0, d.z);
                lobbyTv.proxyGroup.add(px);
            }
            lobbyTv.proxies[id] = px;
        }
        const e = lobbyTvRp[id];
        if (e) {
            if (e.tvData !== d) {
                e.tvData = d;
                tvRemotesRun(() => updateRemotePlayerTarget(id, d));
            }
            if (lobbyTv.names[id]) e.name = lobbyTv.names[id];
            if (!e.isDown) {
                cx += px.position.x;
                cz += px.position.z;
                count++;
            }
        } else {
            px.position.set(d.x, d.y || 0, d.z);
            px.rotation.y = d.yaw || 0;
            if (!((d.s | 0) & NET_FLAG_DOWN)) {
                cx += px.position.x;
                cz += px.position.z;
                count++;
            }
        }
    }
    for (const id in lobbyTv.proxies) {
        if (!(id in lobbyTv.players) || lobbyTvGhost(id)) {
            lobbyTvDespawn(id);
            delete lobbyTv.proxies[id];
        }
    }
    if (Object.keys(lobbyTvRp).length) tvRemotesRun(() => updateRemotePlayers(delta));
    // round が届くまで・試合が終わっている間は映さない(最後の位置が残っているだけで、ずっと同じ絵になる)
    lobbyTv.live =
        !!lobbyTv.feedId && lobbyTv.roundReady && !lobbyTvRoundEnded() && Object.keys(lobbyTv.proxies).length > 0;

    if (lobbyTv.live) {
        const text = lobbyTvMatchText();
        const key = 'live:' + text;
        if (key !== lobbyTv.overlayKey) {
            lobbyTv.overlayKey = key;
            drawLobbyTvOverlay(false, text);
        }
        lobbyTv.screenMat.map = lobbyTv.rt.texture;
        lobbyTv.screenMat.color.setHex(0xffffff);
        lobbyTv.screenMat.needsUpdate = true;
    } else {
        lobbyTvShowNoSignal(delta);
    }

    if (count > 0) {
        const tx = cx / count,
            tz = cz / count;
        if (!lobbyTv.camInit) {
            lobbyTv.camTarget.set(tx, 0, tz);
            lobbyTv.camInit = true;
        }
        const k = Math.min(1, delta * 2.5);
        lobbyTv.camTarget.x += (tx - lobbyTv.camTarget.x) * k;
        lobbyTv.camTarget.z += (tz - lobbyTv.camTarget.z) * k;
    }
    const ct = lobbyTv.camTarget;
    lobbyTv.cam.position.set(ct.x, 14, ct.z + 12);
    lobbyTv.cam.lookAt(ct.x, 0.8, ct.z);
}
