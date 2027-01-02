const LOBBY_TV_K = BREAK_SCALE / 1.6;
const LOBBY_TV = { x: BREAK.xBack + 0.33, y: BREAK.tvY, z: BREAK.doorZ, w: 6.4 * LOBBY_TV_K, h: 3.6 * LOBBY_TV_K };
const LOBBY_TV_MINI = { x: 29.06, z: 3.1, w: 0.92, h: (0.92 * 9) / 16, desk: 0.74 }; // 屋上の東の端の机(たき火の椅子から見える)。映る物は休憩室と同じ
const LOBBY_TV_RT_W = 640,
    LOBBY_TV_RT_H = 360;
const LOBBY_TV_WATCH_DIST = 45;
const LOBBY_TV_FPS = 20; // スマホ。PCは30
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
    hp: {},
    meta: {},
    round: null,
    roundReady: false,
    ended: {},
    renderAcc: 0,
    seen2: false,
    mini: null,
    bands: [],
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
    const bc = document.createElement('canvas');
    bc.width = 4096;
    bc.height = 64; // 天気の帯
    nws.tick = new THREE.CanvasTexture(bc);
    nws.tick.wrapS = THREE.RepeatWrapping;
    nws.tick.repeat.set(0.25, 1);
    lobbyTv.bandMat = new THREE.MeshBasicMaterial({
        map: nws.tick,
        transparent: true,
        opacity: 0.86,
        toneMapped: false,
        depthWrite: false,
    });
    nwsBand(true);
    lobbyTvFace(g, T.w, T.h, 0.035);
    lobbyGroup.add(g);
    lobbyTv.group = g;

    lobbyTv.camTarget = new THREE.Vector3();
    lobbyTv.proxyGroup = new THREE.Group();
    lobbyTv.proxyGroup.visible = false;
    scene.add(lobbyTv.proxyGroup);
    lobbyTv.built = true;
}

// 画面の3枚(映像・絵・天気の帯)。材質は共用なので、テレビが増えても描く手間は増えない
function lobbyTvFace(g, w, h, z) {
    const add = (pw, ph, m, y, dz, o) => {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), m);
        q.position.set(0, y, z + dz);
        q.renderOrder = o;
        q.userData.noMerge = true;
        q.raycast = () => {};
        g.add(q);
        return q;
    };
    add(w, h, lobbyTv.screenMat, 0, 0, 0);
    add(w, h, lobbyTv.overlayMat, 0, h * 0.006, 1);
    const bh = (h * NWS.band) / NWS.h;
    lobbyTv.bands.push(add(w, bh, lobbyTv.bandMat, -h / 2 + bh * 0.92, h * 0.012, 2));
}

// 屋上のミニテレビ(机は hgrBuildRoof が作る)
function lobbyTvMini() {
    const M = LOBBY_TV_MINI,
        g = (lobbyTv.mini = new THREE.Group()),
        box = (w, h, d, c, x, y, z) => hqAdd(g, new THREE.BoxGeometry(w, h, d), hqMat({ color: c }), x, y, z);
    g.position.set(M.x + 0.02, ELV.y[2] + M.desk + 0.09 + M.h / 2, M.z);
    g.rotation.y = -Math.PI / 2;
    box(M.w + 0.07, M.h + 0.07, 0.07, 0x23262f, 0, 0, -0.04);
    box(M.w * 0.7, M.h * 0.7, 0.1, 0x191b22, 0, 0, -0.11);
    box(0.12, 0.1, 0.05, 0x191b22, 0, -M.h / 2 - 0.05, -0.05);
    box(0.46, 0.022, 0.24, 0x23262f, 0, -M.h / 2 - 0.079, -0.03);
    box(0.03, 0.008, 0.004, 0x35e06a, M.w / 2 - 0.05, -M.h / 2 - 0.018, -0.003);
    for (const s of [-1, 1]) {
        const a = box(0.008, 0.36, 0.008, 0xb9c0cc, s * 0.1, M.h / 2 + 0.19, -0.08);
        a.rotation.z = -s * 0.5;
    } // アンテナ
    lobbyTvFace(g, M.w, M.h, 0);
    elv.roof.add(g);
}

// 今のカメラにテレビが映るか。映らない間は、中継もニュースも描かない
const _tvF = new THREE.Frustum(),
    _tvM = new THREE.Matrix4(),
    _tvS = new THREE.Sphere(),
    _tvP = new THREE.Vector3();
function lobbyTvInView() {
    if (arkTvSeen()) return true;
    if (hq.inDeep) return false;
    if (holoTvSeen()) return true; // ホロプロジェクタで映している
    const T = LOBBY_TV,
        c = camera.getWorldPosition(_tvP);
    _tvF.setFromProjectionMatrix(
        _tvM.multiplyMatrices(camera.projectionMatrix, _tvM.copy(camera.matrixWorld).invert())
    );
    if (lobbyTv.mini && elv.roof.visible) {
        const M = LOBBY_TV_MINI;
        _tvS.center.set(M.x, ELV.y[2] + 1.1, M.z);
        _tvS.radius = 0.7;
        if (c.x < M.x && c.distanceTo(_tvS.center) < 14 && _tvF.intersectsSphere(_tvS)) return true;
    }
    _tvS.center.set(T.x, T.y, T.z);
    _tvS.radius = T.w * 0.6;
    if (c.x < T.x || c.distanceTo(_tvS.center) > LOBBY_TV_WATCH_DIST || !_tvF.intersectsSphere(_tvS)) return false;
    if (c.x < BREAK.wallX) return c.y < BREAK.height + 0.5;
    const k = (BREAK.wallX - c.x) / (T.x - c.x),
        z = (o) => c.z + (T.z + o - c.z) * k,
        a = z(-T.w / 2),
        b = z(T.w / 2); // 広間からは、戸口を通して見える時だけ
    return (
        Math.max(a, b) > BREAK.doorZ - BREAK.doorW / 2 &&
        Math.min(a, b) < BREAK.doorZ + BREAK.doorW / 2 &&
        c.y + (T.y - T.h / 2 - c.y) * k < BREAK.doorH
    );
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
    lobbyTv.hp = {};
    lobbyTv.meta = {};
    tvdReset();
    tvd.open = -1;
    lobbyTv.round = null;
    lobbyTv.roundReady = false;
    for (const id in lobbyTv.proxies) lobbyTvDespawn(id);
    lobbyTv.proxies = {};
    lobbyTv.camInit = false;
    lobbyTv.endAt = 0;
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
        for (const id in v)
            if (v[id] && typeof v[id] === 'object' && v[id].nm) {
                names[id] = ngMask(v[id].nm);
                lobbyTv.hp[id] = +v[id].hp || 0;
            }
        lobbyTv.names = names;
        lobbyTv.meta = v;
    });
    const roundRef = db.ref(base + 'round');
    const onRound = roundRef.on('value', (snap) => {
        if (lobbyTv.feedId !== roomId) return;
        lobbyTv.round = snap.val();
        lobbyTv.roundReady = true;
        // 試合が終わった部屋(結果画面・リマッチ投票中)は、プレイヤーの最後の位置が残っているだけの静止画になる。映さない
        if (lobbyTvRoundEnded()) {
            if (lobbyTv.live && !lobbyTv.endAt) {
                lobbyTv.endAt = Date.now();
                nwsMatch(lobbyTv.round, lobbyTv.names);
                if (nws.ev.match && Date.now() - nws.ev.match.at < 500)
                    tvdSay('WINNER  ' + nws.ev.match.win.replace(/さん/g, '').replace('と', ' & '));
            } // 最後の場面を少しだけ見せる
            lobbyTv.ended[roomId] = Date.now();
        } else {
            delete lobbyTv.ended[roomId];
            lobbyTv.endAt = 0;
        }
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
const LOBBY_TV_LINGER_MS = 3200;
function lobbyTvLinger() {
    return !!lobbyTv.endAt && Date.now() - lobbyTv.endAt < LOBBY_TV_LINGER_MS;
}

function lobbyTvPickLiveDuel() {
    const now = Date.now(),
        cur = lobbyTv.feedId;
    // 映している試合は、終わるまで替えない(同時に2試合あると、行ったり来たりしていた)
    if (
        cur &&
        lobbyTv.list[cur] &&
        lobbyTv.seen[cur] &&
        now - lobbyTv.seen[cur].at <= LIVE_DUEL_STALE_MS &&
        (!lobbyTv.ended[cur] || lobbyTvLinger())
    )
        return cur;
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

// 試合を抜けてもうロビーにいる人(自分も)。試合の部屋に最後の位置だけ残っていることがあるので、中継には出さない
function lobbyTvGhost(id) {
    return (
        !(srv.on && lobbyTv.feedId === srv.roomId) &&
        (id === localPlayerId || !!(remotePlayers[id] && remotePlayers[id].remoteGameMode === 'lobby'))
    );
}

function updateLobbyTv(delta) {
    if (!lobbyTv.built) return;
    if (!lobbyTv.mini && elv.roof) lobbyTvMini();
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
        lobbyTv.live = lobbyTv.seen2 = false;
        if (gameMode === 'lobby') {
            lobbyTv.seen2 = lobbyTvInView();
            lobbyTvNews(delta);
        } else if (holoTvSeen()) {
            lobbyTv.seen2 = true;
            lobbyTvNews(delta);
        }
        return;
    }

    const T = LOBBY_TV;
    lobbyTv.seen2 = lobbyTvInView();
    const near =
        player.position.y > -6 &&
        (Math.hypot(player.position.x - T.x, player.position.z - T.z) < LOBBY_TV_WATCH_DIST ||
            (!!elv.roof && elv.roof.visible));
    const pick = near ? (srvTv ? srv.roomId : lobbyTvPickLiveDuel()) : null;
    if (pick !== lobbyTv.feedId) {
        const was = lobbyTv.live;
        if (pick) lobbyTvSubscribeFeed(pick);
        else lobbyTvUnsubscribeFeed();
        if (was && pick) tvdNextStart();
        else if (was) lobbyTv.lastEnd = Date.now();
    }
    if (!near) {
        lobbyTv.live = false;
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
            if (lobbyTv.meta[id]) applySkinToModel(e.mesh, (lobbyTv.meta[id].sk | 0) & 0x1ffff);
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
    const was = lobbyTv.live;
    lobbyTv.live =
        !!lobbyTv.feedId &&
        lobbyTv.roundReady &&
        (!lobbyTvRoundEnded() || lobbyTvLinger()) &&
        Object.keys(lobbyTv.proxies).length > 0;

    if (count > 0) {
        const tx = cx / count,
            tz = cz / count,
            k = lobbyTv.camInit ? Math.min(1, delta * 2.5) : 1;
        lobbyTv.camInit = true;
        lobbyTv.camTarget.x += (tx - lobbyTv.camTarget.x) * k;
        lobbyTv.camTarget.z += (tz - lobbyTv.camTarget.z) * k;
    }
    if (!lobbyTv.live && tvd.next && Date.now() - tvd.nextAt < 7000) {
        if (lobbyTv.seen2) lobbyTvCut(delta);
        return;
    } // 別の試合へ移っている間は「NEXT BATTLE」のまま待つ(ニュースは挟まない)
    if (!lobbyTv.live) {
        if (tvd.next) {
            tvd.next = false;
            lobbyTv.ended[lobbyTv.feedId] = Date.now();
            tvd.open = -1;
        }
        if (was) {
            tvdReset();
            tvd.open = -1;
            lobbyTv.lastEnd = Date.now();
        }
        lobbyTvNews(delta);
        return;
    }
    if (!was) {
        if (tvd.next) tvdOpenFaces();
        else {
            tvdReset();
            tvdOpenStart(Date.now() - (lobbyTv.lastEnd || 0) < 60000);
        }
        tvd.next = false;
    } // 試合が始まった: カットインから
    for (const b of lobbyTv.bands) b.visible = false;
    if (lobbyTv.screenMat.map !== lobbyTv.rt.texture) {
        lobbyTv.screenMat.map = lobbyTv.rt.texture;
        lobbyTv.screenMat.color.setHex(0xffffff);
        lobbyTv.screenMat.needsUpdate = true;
    }
    if (!lobbyTv.seen2) return; // 見ていない間は、カットインも待つ
    lobbyTvCut(delta);
    tvdUpdate(tvd.open >= 0 && tvd.open < 2.5 ? 0 : delta); // カットインで隠れている間は、カメラを進めない
}

function lobbyTvCut(delta) {
    if (tvd.open < 0) return;
    lobbyTv.openAcc = (lobbyTv.openAcc || 0) + delta;
    if (lobbyTv.openAcc > (isMobileDevice() ? 0.05 : 0.033)) {
        tvdOpen(Math.min(0.1, lobbyTv.openAcc));
        lobbyTv.openAcc = 0;
    }
}

function lobbyTvNews(delta) {
    // 戦いが1つも無い間
    if (lobbyTv.screenMat.map) {
        lobbyTv.screenMat.map = null;
        lobbyTv.screenMat.color.setHex(0x000000);
        lobbyTv.screenMat.needsUpdate = true;
    }
    for (const b of lobbyTv.bands) b.visible = true;
    if (lobbyTv.seen2) nwsUpdate(delta);
}

function nwsMatch(r, names) {
    // 終わった試合をニュースの材料にする
    if (!r || r.phase !== 'matchEnd' || !r.teams) return;
    const w = r.winnerTeam,
        W = Object.keys(r.teams).filter((id) => (r.mode === 'ffa' ? id === w : r.teams[id] === w)),
        n = W.map((id) => names[id]).filter(Boolean);
    if (!n.length) return;
    nws.ev.match = {
        at: Date.now(),
        win: n.join('さんと') + 'さん',
        score:
            r.mode === 'ffa'
                ? 'FFA'
                : [r.scoreA || 0, r.scoreB || 0].concat(r.mode === '2v2v2' ? [r.scoreC || 0] : []).join('-'),
        map: DUEL_MAP_LABEL[r.map] || 'アリーナ',
        bg: Math.max(0, DUEL_MAPS.indexOf(r.map)),
    };
}
