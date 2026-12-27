// ---- クリスマス飾り(新ロビー)。外す時は NL_XMAS を false にする ----
const NL_XMAS = false;
const nlXmas = { built: false, t: 0, mats: [], snow: null };
const NL_XMAS_COLS = [0xff2233, 0x22e04a, 0xffc93a, 0xf4f8ff];
function lobbyBuildXmas() {
    if (!NL_XMAS || nlXmas.built) return;
    nlXmas.built = true;
    const bulbs = [[], [], [], []],
        wire = [];
    let n = 0;
    const bulb = (p) => {
        bulbs[n++ % 4].push(p);
    };
    // たるんだ電飾コード(D座標の2点の間)
    const swag = (a, b, sag, step) => {
        const A = nlP(...a),
            B = nlP(...b),
            L = A.distanceTo(B),
            N = Math.max(2, Math.round(L / (step || 0.45)));
        let prev = null;
        for (let i = 0; i <= N; i++) {
            const u = i / N,
                p = new THREE.Vector3().lerpVectors(A, B, u);
            p.y -= Math.sin(u * Math.PI) * sag;
            if (prev) wire.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
            bulb(p.clone().add(new THREE.Vector3(0, -0.07, 0)));
            prev = p;
        }
    };
    // ポッド通路: 横に渡すコードと、両脇を流れるコード
    for (let z = -23; z >= -68; z -= 7.5) swag([-7.6, 4.8, z], [3.6, 4.8, z], 0.9);
    for (let z = -23; z > -63; z -= 7.5) {
        swag([-7.6, 4.6, z], [-7.6, 4.6, z - 7.5], 0.45);
        swag([3.6, 4.6, z], [3.6, 4.6, z - 7.5], 0.45);
    }
    // ハブ: 池の上の輪
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2,
            b = ((i + 1) / 12) * Math.PI * 2;
        swag([-2 + Math.cos(a) * 8, 5.4, Math.sin(a) * 8], [-2 + Math.cos(b) * 8, 5.4, Math.sin(b) * 8], 0.6);
    }
    // 射撃場ホールと手前の通路
    for (let z = 22; z <= 54; z += 8) swag([-14, 7.6, z], [10, 7.6, z], 1.6, 0.6);
    // ヤシの幹にらせん、葉の下にも
    for (const p of NL_PALMS) {
        for (let i = 0; i <= 46; i++) {
            const u = i / 46,
                a = u * Math.PI * 10,
                r = p.r * 0.5 * (1 - u * 0.45) + 0.07;
            bulb(
                nlP(
                    p.b[0] + (p.t[0] - p.b[0]) * u + Math.cos(a) * r,
                    p.b[1] + (p.t[1] - p.b[1]) * u,
                    p.b[2] + (p.t[2] - p.b[2]) * u + Math.sin(a) * r
                )
            );
        }
    }
    // ツリー: ポッド通路の入口の両脇
    const green = new THREE.MeshStandardMaterial({
        color: 0x1f7a37,
        roughness: 0.8,
        flatShading: true,
        emissive: 0x06210d,
    });
    const brown = new THREE.MeshStandardMaterial({ color: 0x4a3424, roughness: 0.9 });
    const gold = new THREE.MeshBasicMaterial({ color: 0xffd23a, toneMapped: false });
    const red = new THREE.MeshStandardMaterial({ color: 0xc81e2b, roughness: 0.5, emissive: 0x2a0508 });
    for (const [x, z] of [
        [-5.6, -12.4],
        [1.6, -12.4],
    ]) {
        const X = nlX(x),
            Z = nlZ(z),
            y = lobbyHFFloor(X, Z);
        const g = new THREE.Group();
        g.position.set(X, y, Z);
        lobbyGroup.add(g);
        const add = (geo, mat, px, py, pz) => {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(px, py, pz);
            g.add(m);
            return m;
        };
        add(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), brown, 0, 0.25, 0);
        const tiers = [
            [1.15, 1.2, 1.0],
            [0.9, 1.05, 1.7],
            [0.65, 0.95, 2.35],
        ];
        for (const [r, h, cy] of tiers) add(new THREE.ConeGeometry(r, h, 10), green, 0, cy, 0);
        const star = add(new THREE.OctahedronGeometry(0.24), gold, 0, 3.0, 0);
        star.scale.z = 0.45;
        for (let i = 0; i <= 60; i++) {
            const u = i / 60,
                a = u * Math.PI * 11,
                h = 0.55 + u * 2.2;
            const r =
                h < 1.25 ? (1.15 * (1.6 - h)) / 1.2 : h < 1.95 ? (0.9 * (2.22 - h)) / 1.05 : (0.65 * (2.82 - h)) / 0.95;
            const R = Math.max(0.12, r) + 0.05;
            bulb(new THREE.Vector3(X + Math.cos(a) * R, y + h, Z + Math.sin(a) * R));
        }
        // プレゼント
        for (const [dx, dz, s, m] of [
            [0.85, 0.55, 0.42, red],
            [-0.8, 0.7, 0.34, green],
            [0.15, 1.05, 0.28, red],
        ]) {
            add(new THREE.BoxGeometry(s, s, s), m, dx, s / 2, dz);
            add(new THREE.BoxGeometry(s * 1.04, s * 1.04, s * 0.18), gold, dx, s / 2, dz);
        }
        lobbyColliders.push({ minX: X - 0.8, maxX: X + 0.8, minY: y, maxY: y + 2.4, minZ: Z - 0.8, maxZ: Z + 0.8 });
    }
    // 電球(色ごとにまとめて1回で描く)
    const geo = new THREE.SphereGeometry(0.075, 6, 5),
        m4 = new THREE.Matrix4();
    bulbs.forEach((list, c) => {
        const mat = new THREE.MeshBasicMaterial({ color: NL_XMAS_COLS[c], toneMapped: false });
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        list.forEach((p, i) => {
            m4.makeTranslation(p.x, p.y, p.z);
            im.setMatrixAt(i, m4);
        });
        im.frustumCulled = false;
        im.raycast = () => {};
        lobbyGroup.add(im);
        nlXmas.mats.push(mat);
    });
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
    const wl = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x1d3a24 }));
    wl.raycast = () => {};
    lobbyGroup.add(wl);
    // ハブに降る雪
    const N = 260,
        pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
        pos[i * 3] = nlX(-2) + (Math.random() - 0.5) * 18;
        pos[i * 3 + 1] = NLT.floorY + Math.random() * 9;
        pos[i * 3 + 2] = nlZ(-4) + (Math.random() - 0.5) * 24;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snow = new THREE.Points(
        sg,
        new THREE.PointsMaterial({ color: 0xffffff, size: 0.07, transparent: true, opacity: 0.85, depthWrite: false })
    );
    snow.frustumCulled = false;
    snow.raycast = () => {};
    lobbyGroup.add(snow);
    nlXmas.snow = snow;
}
function updateXmas(delta) {
    if (!nlXmas.built || gameMode !== 'lobby') return;
    nlXmas.t += delta;
    const t = nlXmas.t;
    nlXmas.mats.forEach((m, c) =>
        m.color
            .setHex(NL_XMAS_COLS[c])
            .multiplyScalar(0.55 + 0.45 * Math.max(0, Math.sin(t * 2.6 + (c * Math.PI) / 2) * 0.5 + 0.5))
    );
    const a = nlXmas.snow.geometry.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
        a[i + 1] -= delta * (0.45 + (i % 7) * 0.04);
        a[i] += Math.sin(t + i) * delta * 0.15;
        if (a[i + 1] < NLT.floorY) a[i + 1] = NLT.floorY + (nlXmas.snowTop || 9);
    }
    nlXmas.snow.geometry.attributes.position.needsUpdate = true;
}
