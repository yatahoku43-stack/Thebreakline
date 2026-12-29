// ---- 描かなくていい物を飛ばす(絵は変わらない) ----
// 広間と通路から見る時、休憩所と武器庫は、入口の枠越しに見える分だけ描く。人は、視界の外なら体ごと飛ばす。
// 部屋の中から外を見る時は、窓があるので部屋単位では飛ばさない(飛ばすと窓の外の街が消える)
// 画面・監視カメラ・ポッドの背中の画面のどれを描く時も同じように働くよう、描く直前に隠して、描いた直後に戻す
const HGR_ROOMS = [
    { box: [-27, -0.5, -1.6, -11.74, 6, 21.6], port: [-11.6, -0.1, 3.3, -11.6, 2.7, 5.7] },
    { box: [15.38, -0.5, -4.6, 30.6, 5.3, 14.6], port: [15.2, -0.1, 1.3, 15.2, 4.3, 7.9] },
];
function hgrRoomOfBox(b) {
    for (let i = 0; i < HGR_ROOMS.length; i++) {
        const q = HGR_ROOMS[i].box;
        if (
            b.min.x >= q[0] &&
            b.max.x <= q[3] &&
            b.min.y >= q[1] &&
            b.max.y <= q[4] &&
            b.min.z >= q[2] &&
            b.max.z <= q[5]
        )
            return i;
    }
    return -1;
}
function hgrRoomOf(o) {
    if (!LOBBY_HANGAR) return '';
    const i = hgrRoomOfBox(_hcB.setFromObject(o));
    return i < 0 ? '' : 'r' + i;
}
const _hcB = new THREE.Box3(),
    _hcF = new THREE.Frustum(),
    _hcM = new THREE.Matrix4(),
    _hcP = new THREE.Vector3(),
    _hcA = new THREE.Vector3(),
    _hcC = new THREE.Vector3(),
    _hcN = new THREE.Vector3(),
    _hcS = new THREE.Sphere();
const hgrCull = { list: null, kids: 0, off: [], runs: [], planes: [] };
for (let i = 0; i < 8; i++) hgrCull.planes.push(new THREE.Plane());
function hgrCullBox(o) {
    // まとめ描き(InstancedMesh)は、並べた1つ1つまで入れる
    const b = new THREE.Box3(),
        g = new THREE.Box3();
    o.updateWorldMatrix(true, true);
    o.traverse((q) => {
        if (!q.geometry) return;
        if (!q.geometry.boundingBox) q.geometry.computeBoundingBox();
        for (let i = 0, n = q.isInstancedMesh ? q.count : 1; i < n; i++) {
            g.copy(q.geometry.boundingBox);
            if (q.isInstancedMesh) {
                q.getMatrixAt(i, _hcM);
                g.applyMatrix4(_hcM);
            }
            b.union(g.applyMatrix4(q.matrixWorld));
        }
    });
    return b;
}
function hgrCullScan() {
    // ロビー直下の部品を部屋に振り分ける。灯りを含む物は、消すと明るさが変わるので触らない
    const L = [];
    hgrCull.kids = lobbyGroup.children.length;
    for (const o of lobbyGroup.children) {
        if (o.userData.noCull) continue; // 手に持つ物など、動く物。調べた時の部屋で決めると、部屋を出た時に消える
        let bad = false;
        o.traverse((q) => {
            if (q.isLight) bad = true;
        });
        if (bad) continue;
        const b = o.userData.cullBox || hgrCullBox(o);
        if (b.isEmpty()) continue;
        const room = o.userData.cullRoom !== undefined ? o.userData.cullRoom : hgrRoomOfBox(b);
        if (room < 0 && !o.userData.cullBox) continue;
        L.push({
            o,
            room,
            own: !!o.userData.cullBox,
            b: b.clone().expandByScalar(o.userData.cullBox ? 0.1 : o.userData.mergedStatic ? 0.05 : 1.0),
        });
    }
    hgrCull.list = L;
}
// 目と入口の枠4辺でできる四角すいの面を planes の at 番目から4枚書く。枠に近すぎる時は false(飛ばさない)
function hgrPortPlanes(p, eye, at) {
    if (Math.abs(eye.x - p[0]) < 0.7) return false;
    const c = [
        [p[0], p[1], p[2]],
        [p[0], p[1], p[5]],
        [p[0], p[4], p[5]],
        [p[0], p[4], p[2]],
    ];
    const mx = (p[0] + p[3]) / 2,
        my = (p[1] + p[4]) / 2,
        mz = (p[2] + p[5]) / 2;
    for (let i = 0; i < 4; i++) {
        const a = c[i],
            b = c[(i + 1) % 4];
        _hcA.set(a[0], a[1], a[2]).sub(eye);
        _hcC.set(b[0], b[1], b[2]).sub(eye);
        _hcN.crossVectors(_hcA, _hcC).normalize();
        const pl = hgrCull.planes[at + i].setFromNormalAndCoplanarPoint(_hcN, eye);
        if (pl.distanceToPoint(_hcA.set(mx, my, mz)) < 0) pl.negate();
    }
    return true;
}
function hgrInPlanes(b, at) {
    for (let i = at; i < at + 4; i++) {
        const pl = hgrCull.planes[i],
            n = pl.normal;
        if (
            n.x * (n.x > 0 ? b.max.x : b.min.x) +
                n.y * (n.y > 0 ? b.max.y : b.min.y) +
                n.z * (n.z > 0 ? b.max.z : b.min.z) +
                pl.constant <
            0
        )
            return false;
    }
    return true;
}
const _hcVis = []; // 部屋ごとの 0=見えない 1=枠越し 2=全部。枠は [面の始まり, …]
// 大きな塊を、並び順のまま短い区間に区切っておく。描く直前に、視界の外の区間を飛ばした範囲(groups)を作る。
// 並びを変えないので、ぴったり重なった面のどちらが上に見えるかも変わらない(場所ごとに分け直すと、ここが変わってちらつきの出方が変わる)
const HGR_RUN = 48,
    HGR_RUN_MAX = 14; // 1区間の三角形の数、1つの塊で描く回数の上限
function hgrRuns(m) {
    const g = m.geometry,
        I = g.index.array,
        P = g.attributes.position.array,
        n = I.length,
        k = Math.ceil(n / 3 / HGR_RUN),
        B = new Float32Array(k * 6);
    for (let r = 0; r < k; r++) {
        let x0 = 1e9,
            y0 = 1e9,
            z0 = 1e9,
            x1 = -1e9,
            y1 = -1e9,
            z1 = -1e9;
        for (let i = r * HGR_RUN * 3, e = Math.min(n, i + HGR_RUN * 3); i < e; i++) {
            const v = I[i] * 3,
                x = P[v],
                y = P[v + 1],
                z = P[v + 2];
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
            if (z < z0) z0 = z;
            if (z > z1) z1 = z;
        }
        B.set([x0 - 0.01, y0 - 0.01, z0 - 0.01, x1 + 0.01, y1 + 0.01, z1 + 0.01], r * 6);
    }
    m.material = [m.material];
    g.clearGroups();
    g.addGroup(0, n, 0);
    hgrCull.runs.push({
        m,
        B,
        k,
        n,
        vis: new Uint8Array(k),
        arm: Uint8Array.from(
            { length: k },
            (_, r) =>
                +(
                    B[r * 6] > 15.3 &&
                    B[r * 6 + 1] > -0.5 &&
                    B[r * 6 + 2] > -4.6 &&
                    B[r * 6 + 4] < 5.3 &&
                    B[r * 6 + 5] < 14.7
                )
        ),
    }); // arm: 丸ごと武器庫の中にある区間
}
function hgrRunsPick(q, arm) {
    // arm: 武器庫が 0=見えない 1=枠越し 2=全部
    const pl = _hcF.planes,
        B = q.B,
        V = q.vis,
        G = q.m.geometry.groups;
    let c = 0;
    for (let r = 0, o = 0; r < q.k; r++, o += 6) {
        let ok = 1;
        for (let i = 0; i < 6; i++) {
            const p = pl[i],
                a = p.normal;
            if (
                a.x * B[a.x > 0 ? o + 3 : o] +
                    a.y * B[a.y > 0 ? o + 4 : o + 1] +
                    a.z * B[a.z > 0 ? o + 5 : o + 2] +
                    p.constant <
                0
            ) {
                ok = 0;
                break;
            }
        }
        if (ok && arm < 2 && q.arm[r]) {
            if (arm === 0) ok = 0;
            else {
                _hcB.min.set(B[o], B[o + 1], B[o + 2]);
                _hcB.max.set(B[o + 3], B[o + 4], B[o + 5]);
                if (!hgrInPlanes(_hcB, 4)) ok = 0;
            }
        }
        V[r] = ok;
    }
    // 区間の切れ目が多すぎる時は、短いすき間から順に埋める(描く回数を増やさない)
    for (let gap = 1; ; gap *= 2) {
        c = 0;
        let last = -1;
        for (let r = 0; r < q.k; r++)
            if (V[r]) {
                if (last < 0 || r - last > 1) {
                    if (last >= 0 && r - last - 1 <= gap) for (let i = last + 1; i < r; i++) V[i] = 1;
                    else c++;
                }
                last = r;
            }
        if (c <= HGR_RUN_MAX) break;
    }
    let w = 0;
    for (let r = 0; r < q.k; r++) {
        if (!V[r]) continue;
        let e = r;
        while (e + 1 < q.k && V[e + 1]) e++;
        const s = r * HGR_RUN * 3,
            z = G[w] || (G[w] = { start: 0, count: 0, materialIndex: 0 });
        z.start = s;
        z.count = Math.min(q.n, (e + 1) * HGR_RUN * 3) - s;
        w++;
        r = e;
    }
    G.length = w;
}
function hgrRunsAll() {
    for (const q of hgrCull.runs) {
        const G = q.m.geometry.groups;
        G.length = 1;
        G[0] = { start: 0, count: q.n, materialIndex: 0 };
    }
}
function hgrCullRestore() {
    hgrRunsAll();
    const a = hgrCull.off;
    for (let i = 0; i < a.length; i++) a[i].visible = true;
    a.length = 0;
}
function hgrCullHide(o) {
    if (o.visible) {
        o.visible = false;
        hgrCull.off.push(o);
    }
}
function hgrPortSeen(p) {
    _hcB.min.set(p[0] - 0.05, p[1], p[2] - 0.05);
    _hcB.max.set(p[3] + 0.05, p[4], p[5] + 0.05);
    return _hcF.intersectsBox(_hcB);
}
if (LOBBY_HANGAR) {
    scene.onBeforeRender = (rd, sc, cam) => {
        hgrCullRestore();
        if (
            gameMode !== 'lobby' ||
            !lobbyGroup.visible ||
            !cam ||
            !cam.isPerspectiveCamera ||
            rd.shadowMap.autoUpdate ||
            rd.shadowMap.needsUpdate ||
            window.__noCull
        )
            return;
        if (!hgrCull.list || hgrCull.kids !== lobbyGroup.children.length) hgrCullScan();
        if (hq.inDeep) {
            hqCullDeep();
            return;
        }
        const eye = _hcP.setFromMatrixPosition(cam.matrixWorld);
        _hcF.setFromProjectionMatrix(_hcM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
        // 目が広間か通路の中にある時だけ、部屋で飛ばす(屋上・2階・部屋の中・壁の外では飛ばさない)
        const inHall =
            eye.y > -1.3 &&
            eye.y < 13.4 &&
            ((eye.x > -11.55 && eye.x < 15 && eye.z > -11.9 && eye.z < 22.4) ||
                (Math.abs(eye.x) < 9.9 && eye.z >= 22.4 && eye.z < 94));
        if (inHall)
            for (let i = 0; i < 2; i++) {
                const p = HGR_ROOMS[i].port;
                _hcVis[i] = !hgrPortSeen(p) ? 0 : hgrPortPlanes(p, eye, i * 4) ? 1 : 2;
            }
        for (const q of hgrCull.runs) if (q.m.visible) hgrRunsPick(q, inHall ? _hcVis[1] : 2);
        for (const e of hgrCull.list) {
            if (!e.o.visible) continue;
            if (e.own && !_hcF.intersectsBox(e.b)) {
                hgrCullHide(e.o);
                continue;
            }
            if (!inHall || e.room < 0) continue;
            const v = _hcVis[e.room];
            if (v === 0 || (v === 1 && !hgrInPlanes(e.b, e.room * 4))) hgrCullHide(e.o);
        }
        // 人(ほかのプレイヤー・開発者・置物): 頭上の名前や吹き出しまで入る大きめの球で見る
        const man = (o) => {
            if (!o || !o.visible || o.parent !== scene || o === player) return;
            const w = o.position;
            _hcS.center.set(w.x, w.y + 1.4, w.z);
            _hcS.radius = 4;
            if (!_hcF.intersectsSphere(_hcS)) {
                hgrCullHide(o);
                return;
            }
            if (!inHall) return;
            _hcB.min.set(w.x - 1.6, w.y - 0.5, w.z - 1.6);
            _hcB.max.set(w.x + 1.6, w.y + 3.6, w.z + 1.6);
            for (let i = 0; i < 2; i++) {
                const q = HGR_ROOMS[i].box;
                if (
                    !(w.x > q[0] && w.x < q[3] - (i ? 0 : 1) && w.y > -0.5 && w.y < 4.6 && w.z > q[2] && w.z < q[5]) ||
                    (i && w.x < q[0] + 1)
                )
                    continue;
                const v = _hcVis[i];
                if (v === 0 || (v === 1 && !hgrInPlanes(_hcB, i * 4))) hgrCullHide(o);
            }
        };
        for (const id in remotePlayers) man(remotePlayers[id].mesh);
        for (const d of devStaff.list) man(d.mesh || d.m || d);
    };
    scene.onAfterRender = hgrCullRestore;
}
