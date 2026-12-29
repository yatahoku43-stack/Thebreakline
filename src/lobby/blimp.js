// ===== 窓の外の空の飛行船・気球: 今やっている試合の名前と点数を大きな画面に出して、街の上を横切る(mbl*) =====
// 試合がある時だけ、MBL.cycle 秒ごとに MBL.stay 秒かけて通る。時刻から位置を決めるので、全員の画面でほぼ同じ所に見える。
// 広間の窓の前(MBL.x)ではゆっくり、端では速い。奥のコンクリの塔(z=-29.6 から)の手前を通す
// 読むのは、飛んでいる間だけ、選んだ1試合の round と presence(名前)だけ。位置の通信は読まないので軽い
const MBL = { cycle: 200, stay: 120, x: -3, far: 130, y: 11.2, z: -24.6, w: 10.2, h: 4.38, joinSec: 8, waitMs: 6000 };
const mbl = {
    root: null,
    kinds: [],
    props: [],
    lamp: null,
    ctx: null,
    tex: null,
    id: null,
    refs: [],
    round: null,
    got: false,
    names: {},
    at: 0,
    cyc: -1,
    inAt: 0,
    skip: {},
    key: '',
};
// 形を1つのメッシュにまとめる。色は面の向きで焼き込む(上が明るく、下が暗い)
function mblMesh(parts) {
    const P = [],
        C = [],
        n = new THREE.Vector3(),
        c = new THREE.Color();
    for (const [geo, col, m] of parts) {
        const g = geo.index ? geo.toNonIndexed() : geo;
        if (m) g.applyMatrix4(m);
        const p = g.attributes.position,
            q = g.attributes.normal;
        for (let i = 0; i < p.count; i++) {
            n.fromBufferAttribute(q, i);
            P.push(p.getX(i), p.getY(i), p.getZ(i));
            c.setHex(typeof col === 'function' ? col(Math.floor(i / 3), p, i) : col);
            const b = 0.8 + 0.2 * n.y + 0.05 * n.x;
            C.push(Math.min(1, c.r * b), Math.min(1, c.g * b), Math.min(1, c.b * b * 1.03));
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.raycast = () => {};
    m.userData.noMerge = true;
    return m;
}
function mblAt(x, y, z, rx, ry, rz) {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
    return m.setPosition(x, y, z);
}
function mblRope(a, b) {
    const d = new THREE.Vector3().subVectors(b, a),
        g = new THREE.CylinderGeometry(0.05, 0.05, d.length(), 5),
        m = new THREE.Matrix4().makeRotationFromQuaternion(
            new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
        );
    d.addVectors(a, b).multiplyScalar(0.5);
    return [g, HC.steelD, m.setPosition(d.x, d.y, d.z)];
}
function mblBuild() {
    const M = MBL,
        V = (x, y, z) => new THREE.Vector3(x, y, z),
        root = (mbl.root = new THREE.Group());
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 440;
    mbl.ctx = cv.getContext('2d');
    mbl.tex = new THREE.CanvasTexture(cv);
    mbl.tex.anisotropy = 8;
    const sm = new THREE.MeshBasicMaterial({ map: mbl.tex, toneMapped: false, fog: false });
    const screen = (g, w, h, x, y, z, ry) => {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm);
        q.position.set(x, y, z);
        q.rotation.y = ry;
        q.raycast = () => {};
        q.userData.noMerge = true;
        g.add(q);
    };
    const mid = (p, i, f) => {
        const k = Math.floor(i / 3) * 3;
        return (p[f](k) + p[f](k + 1) + p[f](k + 2)) / 3;
    };
    // 飛行船(形は +z 向きに作り、進む向きへ回す)。両側の横腹に画面
    const ship = new THREE.Group(),
        pr = [],
        Rm = 3.0,
        HL = 10;
    for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        pr.push(
            new THREE.Vector2(
                Math.max(0.001, Rm * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.85))), 0.55)),
                -HL + HL * 2 * t
            )
        );
    }
    const hull = new THREE.LatheGeometry(pr, 32);
    hull.rotateX(Math.PI / 2);
    const S = [
        [
            hull,
            (t, p, i) => {
                const y = mid(p, i, 'getY'),
                    z = mid(p, i, 'getZ');
                return z > 8.4 || z < -8.6
                    ? HC.orange
                    : z > 7.4 || z < -7.7
                      ? 0xf6f4f8
                      : y > 2.1
                        ? 0xf6f4f8
                        : y < -2.0
                          ? HC.steel
                          : HC.carpet;
            },
        ],
    ];
    for (let a = 0; a < 4; a++) {
        const f = new THREE.BoxGeometry(0.16, 2.7, 3.0);
        f.translate(0, 2.35, 0);
        S.push([
            f,
            HC.orange,
            new THREE.Matrix4().makeRotationZ((a * Math.PI) / 2 + Math.PI / 4).setPosition(0, 0, -8.0),
        ]);
    }
    S.push(
        [new THREE.BoxGeometry(1.8, 1.0, 5.6), 0xf1eef4, mblAt(0, -3.35, 0.8)],
        [new THREE.BoxGeometry(1.86, 0.4, 5.0), 0x2b4a7e, mblAt(0, -3.22, 0.9)],
        [new THREE.BoxGeometry(1.4, 0.2, 5.0), HC.steelD, mblAt(0, -3.9, 0.8)]
    );
    for (const s of [-1, 1]) {
        S.push([new THREE.BoxGeometry(2.0, 0.18, 0.5), HC.steelD, mblAt(s * 1.7, -3.3, -1.4)]);
        const e = new THREE.CylinderGeometry(0.42, 0.32, 1.5, 12);
        e.rotateX(Math.PI / 2);
        S.push([e, HC.orange, mblAt(s * 2.7, -3.3, -1.4)]);
        const px = s * 3.12;
        S.push([new THREE.BoxGeometry(0.5, M.h + 0.4, M.w + 0.4), HC.steelD, mblAt(px - s * 0.27, 0, 0)]); // 画面の台と枠
        for (const y of [-1, 1])
            S.push([new THREE.BoxGeometry(0.3, 0.22, M.w + 0.44), 0xf1eef4, mblAt(px, y * (M.h / 2 + 0.1), 0)]);
        for (const z of [-1, 1])
            S.push([new THREE.BoxGeometry(0.3, M.h + 0.4, 0.22), 0xf1eef4, mblAt(px, 0, z * (M.w / 2 + 0.1))]);
        screen(ship, M.w, M.h, px + s * 0.02, 0, 0, (s * Math.PI) / 2);
        const p = mblMesh([
            [new THREE.BoxGeometry(0.22, 2.3, 0.07), 0xf4f1f3],
            [new THREE.BoxGeometry(2.3, 0.22, 0.07), 0xf4f1f3],
        ]);
        p.position.set(s * 2.7, -3.3, -2.24);
        ship.add(p);
        mbl.props.push(p);
    }
    ship.add(mblMesh(S));
    // 気球。下に両面の画面を吊る
    const ball = new THREE.Group(),
        bp = [],
        by = 2.6,
        sy = -4.1;
    for (let i = 0; i <= 22; i++) {
        const a = (i / 22) * Math.PI * 0.86;
        bp.push(
            new THREE.Vector2(Math.max(0.001, Math.sin(a) * 3.6), Math.cos(a) * 3.5 - (a > 1.9 ? (a - 1.9) * 1.3 : 0))
        );
    }
    const skin = new THREE.LatheGeometry(bp, 36),
        B = [
            [
                skin,
                (t, p, i) => {
                    const y = mid(p, i, 'getY');
                    return y > 3.0 || y < -3.2
                        ? HC.carpet
                        : Math.floor((Math.atan2(mid(p, i, 'getX'), mid(p, i, 'getZ')) + Math.PI) / (Math.PI / 6)) & 1
                          ? 0xf6f4f8
                          : HC.orange;
                },
                mblAt(0, by, 0),
            ],
        ];
    const top = sy + M.h / 2 + 0.2;
    for (const x of [-1, 1])
        for (const z of [-1, 1]) B.push(mblRope(V(x * 1.1, by - 3.9, z * 1.1), V(x * (M.w / 2 - 0.6), top, z * 0.3)));
    B.push([new THREE.BoxGeometry(M.w + 0.4, M.h + 0.4, 0.8), HC.steelD, mblAt(0, sy, 0)]);
    for (const s of [-1, 1]) {
        for (const y of [-1, 1])
            B.push([
                new THREE.BoxGeometry(M.w + 0.44, 0.22, 0.2),
                0xf1eef4,
                mblAt(0, sy + y * (M.h / 2 + 0.1), s * 0.42),
            ]);
        for (const x of [-1, 1])
            B.push([new THREE.BoxGeometry(0.22, M.h + 0.4, 0.2), 0xf1eef4, mblAt(x * (M.w / 2 + 0.1), sy, s * 0.42)]);
        screen(ball, M.w, M.h, 0, sy, s * 0.43, s > 0 ? 0 : Math.PI);
    }
    ball.add(mblMesh(B));
    const fire = (mbl.fire = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.9, 8),
        new THREE.MeshBasicMaterial({ color: 0xffc04a, toneMapped: false })
    ));
    fire.position.y = by - 3.9;
    fire.raycast = () => {};
    ball.add(fire);
    mbl.lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xff3344, toneMapped: false })
    );
    mbl.lamp.position.set(0, -4.05, 3.2);
    mbl.lamp.raycast = () => {};
    ship.add(mbl.lamp);
    root.add(ship);
    root.add(ball);
    mbl.kinds = [ship, ball];
    root.visible = false;
    root.userData.noMerge = true;
    root.userData.cullRoom = -1;
    lobbyGroup.add(root);
}
function mblUnsub() {
    for (const q of mbl.refs) {
        try {
            q[0].off('value', q[1]);
        } catch (e) {}
    }
    mbl.refs = [];
    mbl.id = null;
    mbl.round = null;
    mbl.got = false;
    mbl.names = {};
    if (mbl.root) mbl.root.visible = false;
}
function mblSub(id) {
    mblUnsub();
    mbl.id = id;
    mbl.at = Date.now();
    const db = srv.on && id === srv.roomId ? srv.db : fbDb,
        base = 'rooms/' + id + '/';
    const on = (p, f) => {
        const q = db.ref(base + p),
            h = q.on('value', (s) => {
                if (mbl.id === id) f(s.val());
            });
        mbl.refs.push([q, h]);
    };
    on('presence', (v) => {
        for (const k in v || {}) if (v[k] && v[k].nm) mbl.names[k] = String(v[k].nm);
    }); // 抜けた人の名前も、出ている間は残す
    on('round', (v) => {
        mbl.got = true;
        if (v) nwsMatch(v, mbl.names);
        if (v) mbl.round = v;
        else if (mbl.round) mbl.round = Object.assign({}, mbl.round, { phase: 'matchEnd' });
    }); // 部屋がなくなったら、最後の点数のまま「試合終了」
}
function mblPick(cyc) {
    if (srv.on && srv.db) return srv.roomId;
    const now = Date.now(),
        L = [];
    for (const id in lobbyTv.list) {
        const s = lobbyTv.seen[id];
        if (
            !lobbyTv.list[id] ||
            !s ||
            now - s.at > LIVE_DUEL_STALE_MS ||
            now - (mbl.skip[id] || 0) < LOBBY_TV_ENDED_RETRY_MS
        )
            continue;
        L.push(id);
    }
    L.sort();
    return L.length ? L[cyc % L.length] : null;
}
function mblRows() {
    // 画面に出す中身。3列まで(チーム戦)か、FFAの順位
    const r = mbl.round,
        T = r.teams || {},
        nm = (id) => mbl.names[id] || 'プレイヤー',
        end = r.phase === 'matchEnd' || r.phase === 'vote';
    if (r.mode === 'ffa') {
        const f = r.ffa || {};
        return {
            ffa: Object.keys(T)
                .sort((a, b) => (f[b] || 0) - (f[a] || 0) || (a < b ? -1 : 1))
                .map((id) => [nm(id), f[id] || 0, id]),
            end: end,
            win: r.winnerTeam,
        };
    }
    return {
        cols: ['A', 'B', 'C']
            .map((t) => ({
                t: t,
                n: Object.keys(T)
                    .filter((id) => T[id] === t)
                    .sort()
                    .map(nm),
                s: r['score' + t] || 0,
            }))
            .filter((c) => c.n.length || c.t !== 'C'),
        end: end,
        win: r.winnerTeam,
    };
}
function mblDraw() {
    const r = mbl.round;
    if (!r) return;
    const D = mblRows(),
        key = JSON.stringify([D, r.mode, r.map]);
    if (key === mbl.key) return;
    mbl.key = key;
    const x = mbl.ctx,
        W = 1024,
        H = 440,
        F = '"Segoe UI", "Hiragino Sans", "Noto Sans JP", sans-serif',
        col = { A: '#59a6ff', B: '#ff6a6a', C: '#d5dbe6' };
    const fit = (s, px, w, cx, cy, al) => {
        let q = px;
        x.textAlign = al || 'center';
        do {
            x.font = 'bold ' + q + 'px ' + F;
            q -= 2;
        } while (x.measureText(s).width > w && q > 16);
        x.fillText(s, cx, cy);
    };
    x.textBaseline = 'middle';
    x.fillStyle = '#0b1120';
    x.fillRect(0, 0, W, H);
    x.fillStyle = '#16223c';
    x.fillRect(0, 0, W, 74);
    x.fillStyle = D.end ? '#5a6478' : '#e0162b';
    x.fillRect(16, 10, D.end ? 190 : 150, 54);
    x.fillStyle = '#fff';
    fit(D.end ? '試合終了' : 'LIVE', 44, 170, D.end ? 111 : 91, 39);
    fit((ACC_MODE_NAMES[r.mode] || r.mode || '') + '   ' + (DUEL_MAP_LABEL[r.map] || ''), 50, 740, W - 20, 39, 'right');
    let foot;
    if (D.ffa) {
        const L = D.ffa.slice(0, 6),
            n = L.length > 3 ? 2 : 1,
            rows = Math.ceil(L.length / n) || 1,
            w = W / n,
            h = 280 / rows;
        L.forEach((q, i) => {
            const cx = ((i / rows) | 0) * w,
                cy = 86 + h * ((i % rows) + 0.5);
            x.fillStyle = i ? '#dfe6f2' : '#ffd34a';
            fit(q[0], Math.min(84, h * 0.7), w - 170, cx + 34, cy, 'left');
            fit(String(q[1]), Math.min(100, h * 0.86), 90, cx + w - 60, cy);
        });
        const win = D.ffa.find((q) => q[2] === D.win);
        foot = D.end ? (win ? win[0] + ' の勝利' : '試合終了') : DUEL_FFA_WIN_SCORE + 'ポイント先取';
    } else {
        const n = D.cols.length,
            tot = D.cols.reduce((s, c) => s + c.s, 0);
        if (n === 2) {
            D.cols.forEach((c, i) => {
                const cx = i ? 824 : 200,
                    k = Math.min(3, c.n.length) || 1,
                    h = Math.min(110, 270 / k);
                x.fillStyle = col[c.t];
                (c.n.length ? c.n.slice(0, 3) : ['―']).forEach((s, j) =>
                    fit(s, Math.min(92, h * 0.86), 380, cx, 216 + (j - (k - 1) / 2) * h)
                );
                fit(String(c.s), 200, 125, i ? 582 : 442, 222);
            });
            x.fillStyle = '#8fa0bd';
            fit('-', 90, 50, 512, 218);
        } else
            D.cols.forEach((c, i) => {
                const cx = (W * (i + 0.5)) / n;
                x.fillStyle = col[c.t];
                fit(c.n.join(' & ') || '―', 68, W / n - 24, cx, 132);
                fit(String(c.s), 180, 200, cx, 262);
            });
        const w = D.cols.find((c) => c.t === D.win);
        foot = D.end
            ? w && w.n.length
                ? w.n.join(' & ') + ' の勝利'
                : '試合終了'
            : isDuelRespawnMode(r.mode)
              ? DUEL_RESPAWN_WIN_SCORE + 'ポイント先取'
              : 'ラウンド ' + (tot + 1) + '   /   ' + DUEL_WIN_SCORE + '本先取';
    }
    x.fillStyle = D.end ? '#ffd34a' : '#c4d0e6';
    fit(foot, 54, W - 40, W / 2, 398);
    mbl.tex.needsUpdate = true;
}
function updateMatchBlimp(delta) {
    if (!LOBBY_HANGAR || !lobbyTv.built) return;
    const now = Date.now(),
        sec = now / 1000,
        M = MBL,
        cyc = Math.floor(sec / M.cycle),
        t = sec - cyc * M.cycle;
    if (gameMode !== 'lobby' || !lobbyGroup.visible || t >= M.stay || (mbl.id && mbl.cyc !== cyc)) {
        if (gameMode !== 'lobby') mbl.inAt = 0;
        if (mbl.id) mblUnsub();
        if (mbl.root) mbl.root.visible = false;
        return;
    }
    if (!mbl.inAt) mbl.inAt = now;
    if (!mbl.id) {
        // 飛び始めか、ロビーに入った直後だけ選ぶ(目の前に急に現れないように)
        if (t > M.joinSec && now - mbl.inAt > M.joinSec * 1000) return;
        const id = mblPick(cyc);
        if (!id) return;
        if (!mbl.root) mblBuild();
        mblSub(id);
        mbl.cyc = cyc;
        mbl.key = '';
        mbl.kinds.forEach((o, i) => {
            o.visible = i === cyc % 2;
        });
    }
    const g = mbl.root,
        r = mbl.round;
    if (!r) {
        g.visible = false;
        if (mbl.got || now - mbl.at > M.waitMs) {
            mbl.skip[mbl.id] = now;
            mblUnsub();
        }
        return;
    }
    if (!g.visible) {
        if (r.phase === 'matchEnd' || r.phase === 'vote') {
            mbl.skip[mbl.id] = now;
            mblUnsub();
            return;
        }
        g.visible = true;
    } // もう終わっていた試合では飛ばない
    mblDraw();
    const dir = (cyc >> 1) & 1 ? -1 : 1,
        s = (t / M.stay) * 2 - 1,
        ship = mbl.kinds[0].visible;
    g.position.set(
        M.x + dir * M.far * (0.17 * s + 0.83 * s * s * s),
        M.y + 0.35 * Math.sin(sec * 0.45) + (ship ? 0 : 1.4),
        M.z
    );
    if (ship) g.rotation.set(0.012 * Math.sin(sec * 0.5), (dir * Math.PI) / 2, 0.02 * Math.sin(sec * 0.4));
    else g.rotation.set(0, 0.16 * Math.sin(sec * 0.23), 0.025 * Math.sin(sec * 0.6));
    for (const p of mbl.props) p.rotation.z += delta * 22;
    mbl.fire.scale.set(1, 0.8 + 0.35 * Math.sin(sec * 23) * Math.sin(sec * 7), 1);
    mbl.lamp.visible = sec % 1.2 < 0.6;
}

function renderLobbyTv(delta) {
    if (
        !lobbyTv.built ||
        !lobbyTv.live ||
        !lobbyTv.seen2 ||
        gameMode !== 'lobby' ||
        !tvd.tiles.length ||
        (tvd.open >= 0 && tvd.open < 2.3)
    )
        return; // カットインで隠れている間は描かない
    lobbyTv.renderAcc += delta;
    if (lobbyTv.renderAcc < 1 / (isMobileDevice() ? LOBBY_TV_FPS : 30)) return;
    lobbyTv.renderAcc = 0;
    // 今回描く画面を選ぶ。まだ1回も描いていない画面が先、あとは順番
    const use = tvd.tiles.filter((t, i) => !i || tvd.cut[i] < 1 + TVD.slant),
        job = use.filter((t) => !t.drawn).slice(0, 2);
    for (let k = 0; job.length < Math.min(use.length, isMobileDevice() ? 1 : 2) && k < use.length; k++) {
        const t = use[tvd.turn++ % use.length];
        if (!job.includes(t)) job.push(t);
    }
    const map = lobbyTv.round && DUEL_MAPS.indexOf(lobbyTv.round.map) >= 0 ? lobbyTv.round.map : 'classic';

    const restore = [];
    const setVis = (o, v) => {
        if (o && o.visible !== v) {
            restore.push([o, o.visible]);
            o.visible = v;
        }
    };
    setVis(lobbyGroup, false);
    setVis(duelArenaGroup, duelMapGroupOf(map) === duelArenaGroup);
    setVis(duelForestGroup, map === 'forest');
    setVis(duelConstructionGroup, map === 'construction');
    setVis(duelDockGroup, map === 'dock');
    setVis(duelStationGroup, map === 'station');
    setVis(duelGroundMapGroup, map === 'ground');
    setVis(duelBridgeGroup, map === 'bridge');
    setVis(duelRoomsGroup, map === 'rooms');
    setVis(duelSplashGroup, map === 'splash');
    setVis(player, false);
    for (const id in remotePlayers) setVis(remotePlayers[id].mesh, false);
    setVis(lobbyTv.proxyGroup, true);
    // 写す物だけを残して、ほかは全部隠す(開発者のダミー・ノートPC・ロビーの置物・ロビーの人の効果などが写っていた)
    {
        const map3d = duelMapGroupOf(map),
            tvBody = new Set(corpses.filter((c) => c.tv).map((c) => c.mesh));
        for (const o of scene.children)
            if (!o.isLight && o !== map3d && o !== lobbyTv.proxyGroup) setVis(o, tvBody.has(o));
    }

    const bg = scene.background.getHex(),
        fogC = scene.fog.color.getHex(),
        fogN = scene.fog.near,
        fogF = scene.fog.far;
    applySceneAtmosphere(false);

    const sunShadow = sun.castShadow,
        lightWas = mapLightingNow;
    sun.castShadow = false;
    applyMapLighting(map);
    mapSkyFog(map);
    for (const t of job) {
        const h = (t.hide || []).filter((o) => o.visible);
        for (const o of h) o.visible = false;
        renderer.setRenderTarget(t.rt);
        renderer.render(scene, t.cam);
        t.drawn = true;
        for (const o of h) o.visible = true;
    }
    tvdCompose();
    renderer.setRenderTarget(null);
    applyMapLighting(lightWas);
    sun.castShadow = sunShadow;
    scene.background.setHex(bg);
    scene.fog.color.setHex(fogC);
    scene.fog.near = fogN;
    scene.fog.far = fogF;
    for (let i = restore.length - 1; i >= 0; i--) restore[i][0].visible = restore[i][1];
}
