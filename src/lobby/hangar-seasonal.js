// ---- 格納庫のクリスマス飾り(NL_XMAS で一括オンオフ)。緑のガーランド・リース・ツリーは本体の頂点に混ぜ、電球だけ色ごとに4つにまとめて明滅させる ----
const hgrXm = { bulbs: [[], [], [], []], n: 0, hat: null };
function hgrBulb(x, y, z) {
    hgrXm.bulbs[hgrXm.n++ % 4].push([x, y, z]);
}
// もこもこのガーランド: p→q を sag だけたるませ、緑の葉の面を交差させて並べる。step ごとに電球
function hgrGarland(p, q, sag, w, step) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
        n = Math.max(2, Math.round(L / 0.42)),
        at = (u) => [
            p[0] + (q[0] - p[0]) * u,
            p[1] + (q[1] - p[1]) * u - Math.sin(u * Math.PI) * sag,
            p[2] + (q[2] - p[2]) * u,
        ];
    const hx = -(q[2] - p[2]),
        hz = q[0] - p[0],
        hl = Math.hypot(hx, hz) || 1,
        g = [0x1c7a3c, 0x27934b, 0x15652f],
        flat = Math.hypot(hx, hz) > 0.01;
    for (let i = 0; i < n; i++) {
        const a = at(i / n),
            b = at((i + 1) / n),
            k = w * (0.8 + (0.4 * ((i * 7) % 5)) / 4),
            c = g[i % 3],
            sx = flat ? (hx / hl) * k : k,
            sz = flat ? (hz / hl) * k : 0;
        for (const s of [1, -1])
            hgrQuad(
                [a[0] - sx, a[1] - k * s, a[2] - sz],
                [b[0] - sx * 1.15, b[1] - k * s * 1.1, b[2] - sz * 1.15],
                [b[0] + sx, b[1] + k * s, b[2] + sz],
                [a[0] + sx * 1.15, a[1] + k * s * 1.1, a[2] + sz * 1.15],
                c
            );
    }
    if (step) {
        const m = Math.round(L / step);
        for (let i = 0; i <= m; i++) {
            const e = at(i / m),
                s = (i % 2 ? 1 : -1) * w * 0.7;
            hgrBulb(e[0] + (flat ? (hx / hl) * s : 0), e[1] - w * 0.6, e[2] + (flat ? (hz / hl) * s : s));
        }
    }
}
function hgrCord(p, q, sag, step) {
    // 細いコード+電球
    const L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
        n = Math.round(L / step);
    let a = p;
    for (let i = 1; i <= n; i++) {
        const u = i / n,
            b = [
                p[0] + (q[0] - p[0]) * u,
                p[1] + (q[1] - p[1]) * u - Math.sin(u * Math.PI) * sag,
                p[2] + (q[2] - p[2]) * u,
            ];
        hgrQuad(
            [a[0], a[1] - 0.012, a[2]],
            [b[0], b[1] - 0.012, b[2]],
            [b[0], b[1] + 0.012, b[2]],
            [a[0], a[1] + 0.012, a[2]],
            0x1d3a24,
            0,
            true
        );
        if (i < n) hgrBulb(b[0], b[1] - 0.08, b[2]);
        a = b;
    }
}
// 赤いリボン(f: 壁の枠, u/y/v: 結び目)
function hgrBow(f, u, y, v, s) {
    const Q = (pts, c) => {
        const P = pts.map(([a, b, d]) => {
            const m = f.xz(u + a * s, v + (d || 0) * s);
            return [m[0], y + b * s, m[1]];
        });
        hgrQuad(P[0], P[1], P[2], P[3], c, 0, true);
    };
    for (const k of [-1, 1]) {
        Q(
            [
                [0, 0.06, 0.05],
                [k * 0.5, 0.3, 0.12],
                [k * 0.55, -0.12, 0.12],
                [0, -0.06, 0.05],
            ],
            0xe02234
        );
        Q(
            [
                [k * 0.12, 0.05, 0.07],
                [k * 0.42, 0.2, 0.14],
                [k * 0.44, -0.04, 0.14],
                [k * 0.12, -0.03, 0.07],
            ],
            0xa81424
        );
        Q(
            [
                [0, 0, 0.04],
                [k * 0.14, 0, 0.04],
                [k * 0.42, -0.75, 0.06],
                [k * 0.2, -0.68, 0.06],
            ],
            0xc81a2c
        );
    }
    Q(
        [
            [-0.1, -0.1, 0.13],
            [0.1, -0.1, 0.13],
            [0.1, 0.1, 0.13],
            [-0.1, 0.1, 0.13],
        ],
        0xff4456
    );
}
function hgrWreath(f, u, y, v, r) {
    // リース: 葉の輪+電球+下にリボン
    const N = 26,
        g = [0x1c7a3c, 0x27934b, 0x15652f],
        P = (a, q, d) => {
            const m = f.xz(u + Math.cos(a) * q, v + d);
            return [m[0], y + Math.sin(a) * q, m[1]];
        };
    for (let i = 0; i < N; i++) {
        const a = (i / N) * 6.2832,
            b = a + 0.42;
        for (const [i0, o0, d] of [
            [0.62, 0.98, 0.05],
            [0.72, 1.12, 0.12],
        ])
            hgrQuad(
                P(a, r * i0, d),
                P(b, r * (i0 + 0.05), d + 0.05),
                P(b + 0.1, r * o0, d),
                P(a + 0.1, r * (o0 - 0.08), d + 0.05),
                g[(i + (d > 0.1 ? 1 : 0)) % 3],
                0,
                true
            );
        if (i % 3 === 0) {
            const e = P(a, r * 0.86, 0.2);
            hgrBulb(e[0], e[1], e[2]);
        }
    }
    hgrBow(f, u, y - r * 0.85, v + 0.14, r * 0.8);
}
function hgrGift(x, y, z, w, h, d, c, rc) {
    hgrBox(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, c);
    hgrBox(x - w * 0.09, y, z - d / 2 - 0.012, x + w * 0.09, y + h + 0.012, z + d / 2 + 0.012, rc);
    hgrBox(x - w / 2 - 0.012, y, z - d * 0.09, x + w / 2 + 0.012, y + h + 0.012, z + d * 0.09, rc);
    for (const k of [-1, 1]) {
        hgrQuad(
            [x, y + h, z],
            [x + k * w * 0.3, y + h + 0.2, z - 0.06],
            [x + k * w * 0.36, y + h + 0.06, z + 0.06],
            [x, y + h + 0.01, z + 0.02],
            rc,
            0,
            true
        );
    }
}
// ツリー: ぎざぎざの段を重ねて、枝先に雪。らせんの電球と大きい玉、てっぺんに星、足元にプレゼント
function hgrTree(x, y, z, H, R) {
    hgrCyl(x, y, z, R * 0.14, R * 0.11, H * 0.14, 0x6a4326, 8);
    hgrCyl(x, y, z, R * 0.36, R * 0.42, H * 0.07, 0xb5202e, 14);
    hgrCyl(x, y + H * 0.07, z, R * 0.45, R * 0.45, H * 0.015, 0xf1c84a, 14);
    const T = 6,
        N = 20,
        tier = (k) => {
            const u = k / T;
            return { y0: y + H * (0.12 + 0.72 * u), r: R * (1 - 0.8 * u), h: H * (0.27 - 0.09 * u) };
        };
    for (let k = 0; k < T; k++) {
        const t = tier(k),
            E = [];
        for (let i = 0; i < N; i++) {
            const a = ((i + k * 0.37) / N) * 6.2832,
                o = i % 2 === 0,
                q = t.r * (o ? 1 : 0.8);
            E.push([x + Math.cos(a) * q, t.y0 + (o ? -0.03 : 0.07) * H * 0.4, z + Math.sin(a) * q, o]);
        }
        const ap = [x, t.y0 + t.h, z],
            ce = [x, t.y0 + t.h * 0.25, z];
        for (let i = 0; i < N; i++) {
            const a = E[i],
                b = E[(i + 1) % N],
                tip = a[3] ? a : b,
                c = i % 4 < 2 ? 0x1f7f41 : 0x2b9a52;
            hgrQuad([b[0], b[1], b[2]], [a[0], a[1], a[2]], ap, ap, c);
            hgrQuad([a[0], a[1], a[2]], [b[0], b[1], b[2]], ce, ce, 0x0f4a26, 0, true);
            const L = (s, o) => [
                    tip[0] + (s[0] - tip[0]) * o,
                    tip[1] + (s[1] - tip[1]) * o + 0.02,
                    tip[2] + (s[2] - tip[2]) * o,
                ],
                ot = a[3] ? b : a; // 枝先の雪
            const m1 = L(ot, 0.42),
                m2 = L(ap, 0.13),
                out = (p) => [x + (p[0] - x) * 1.012, p[1] + 0.015, z + (p[2] - z) * 1.012];
            hgrQuad(out(tip), out(m1), out(m2), out(m2), 0xf4f9ff, 0, true);
        }
        for (let i = 0; i < 7 - k; i++) {
            const a = (i / (7 - k) + k * 0.13) * 6.2832,
                q = t.r * 0.82,
                c = [0xe02234, 0xf1c84a, 0x3f8ff0, 0xe8edf5][(i + k) % 4],
                s = 0.055 * R + 0.03,
                bx = x + Math.cos(a) * q,
                bz = z + Math.sin(a) * q,
                by = t.y0 + 0.02 * H;
            hgrCyl(bx, by - s, bz, s * 0.55, s, s, c, 8);
            hgrCyl(bx, by, bz, s, s * 0.45, s, c, 8);
        }
    }
    const M = Math.round(H * 17);
    for (let i = 0; i <= M; i++) {
        const u = i / M,
            a = u * 6.2832 * 8,
            h = y + H * (0.15 + 0.76 * u);
        let q = 0.05;
        for (let k = 0; k < T; k++) {
            const t = tier(k),
                v = (h - t.y0) / t.h;
            if (v >= 0 && v < 1) q = Math.max(q, t.r * 0.92 * (1 - v));
        }
        hgrBulb(x + Math.cos(a) * (q + 0.05), h, z + Math.sin(a) * (q + 0.05));
    }
    const sy = y + H * 1.0,
        sr = R * 0.2; // 星(前後と左右の2枚)
    for (const ax of [0, 1])
        for (let i = 0; i < 10; i++) {
            const p = (j) => {
                const a = (j / 10) * 6.2832 + Math.PI / 2,
                    q = sr * (j % 2 ? 0.45 : 1);
                return ax
                    ? [x, sy + Math.sin(a) * q, z + Math.cos(a) * q]
                    : [x + Math.cos(a) * q, sy + Math.sin(a) * q, z];
            };
            const c = ax ? [x + sr * 0.16, sy, z] : [x, sy, z + sr * 0.16],
                c2 = ax ? [x - sr * 0.16, sy, z] : [x, sy, z - sr * 0.16];
            hgrQuad(c, c, p(i), p(i + 1), i % 2 ? 0xffd84a : 0xffe98a, 0, true);
            hgrQuad(c2, c2, p(i + 1), p(i), i % 2 ? 0xffd84a : 0xffe98a, 0, true);
        }
    for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.2832,
            b = ((i + 1) / 16) * 6.2832,
            q = sr * 3;
        for (const ax of [0, 1])
            hgrGlowTri(
                [x, sy, z],
                ax ? [x, sy + Math.sin(a) * q, z + Math.cos(a) * q] : [x + Math.cos(a) * q, sy + Math.sin(a) * q, z],
                ax ? [x, sy + Math.sin(b) * q, z + Math.cos(b) * q] : [x + Math.cos(b) * q, sy + Math.sin(b) * q, z],
                [0.32, 0.26, 0.08],
                [0, 0, 0],
                [0, 0, 0]
            );
    }
    const gs = [
        [0.75, 0.55, 0.8, 0.6, 0xc81e2b, 0xf1c84a],
        [-0.8, 0.5, 0.65, 0.75, 0x1f7f41, 0xf4f4f8],
        [0.1, 0.95, 0.6, 0.45, 0xf4f4f8, 0xc81e2b],
        [-0.45, -0.85, 0.75, 0.55, 0xc81e2b, 0xf4f4f8],
        [0.6, -0.75, 0.6, 0.7, 0x2f62b8, 0xf1c84a],
        [0.98, -0.1, 0.5, 0.4, 0x1f7f41, 0xc81e2b],
        [-0.98, -0.2, 0.55, 0.5, 0xf1c84a, 0xc81e2b],
    ];
    for (const [a, b, w, h, c, rc] of gs)
        hgrGift(x + a * R * 0.85, y, z + b * R * 0.85, (w * R) / 2.3, (h * R) / 2.3, (w * R) / 2.3, c, rc);
    hgrHf(x - R * 0.95, z - R * 0.6, x + R * 0.95, z + R * 0.6, null);
    hgrHf(x - R * 0.6, z - R * 0.95, x + R * 0.6, z + R * 0.95, null);
}
function hgrCane(x, y, z, h, dir) {
    // 杖の形のキャンディ
    const P = [];
    for (let i = 0; i <= 9; i++) P.push([x, y + ((h - 0.45) * i) / 9, z]);
    for (let i = 1; i <= 7; i++) {
        const a = (Math.PI * i) / 7;
        P.push([x + dir * (0.38 - Math.cos(a) * 0.38), y + h - 0.45 + Math.sin(a) * 0.45, z]);
    }
    for (let i = 0; i < P.length - 1; i++) {
        const m = [0, 1, 2].map((k) => (P[i][k] + P[i + 1][k]) / 2);
        hgrBeam(P[i], m, 0.17, 0.17, 0xe02234);
        hgrBeam(m, P[i + 1], 0.17, 0.17, 0xf7f7fa);
    }
    hgrHf(x - 0.25, z - 0.25, x + 0.25, z + 0.25, null);
}
// 形を集める(本体のメッシュを作る前に呼ぶ)
function hgrBuildXmas() {
    if (!NL_XMAS) return;
    const H = HGR,
        py = H.podY,
        plv = [py + 5.0, py + 9.3],
        lv = [4.7, 9.2],
        fW = hgrFrame('x+', H.x0),
        fE = hgrFrame('x-', H.x1),
        fS = hgrFrame('z+', H.z0),
        fN = hgrFrame('z-', H.z1);
    const swags = (f, a, b, y, v, n, sag, w, step, bow) => {
        for (let i = 0; i < n; i++) {
            const p = f.xz(a + ((b - a) * i) / n, v),
                q = f.xz(a + ((b - a) * (i + 1)) / n, v);
            hgrGarland([p[0], y, p[1]], [q[0], y, q[1]], sag, w, step);
            if (bow && i) hgrBow(f, a + ((b - a) * i) / n, y, v + 0.12, 0.7);
        }
    };
    // 広間: 張り出しの手すり、大窓と通路の入口の枠
    for (const f of [fW, fE]) {
        swags(f, H.z0 + 0.9, H.z1 - 0.9, lv[0] + 1.2, 2.2, 8, 0.45, 0.13, 0.5, true);
        swags(f, H.z0 + 0.9, H.z1 - 0.9, lv[1] + 1.2, 2.2, 8, 0.45, 0.13, 0.5, false);
    }
    for (const x of [-10.0, 4.8]) hgrGarland([x, 0.3, H.z0 + 0.5], [x, 12.6, H.z0 + 0.5], 0, 0.15, 0.45);
    swags(fS, -10.0, 4.8, 12.7, 0.5, 4, 0.55, 0.16, 0.45, true);
    for (const x of [-5.85, 5.85]) hgrGarland([x, 0.2, H.z1 - 0.5], [x, 11.8, H.z1 - 0.5], 0, 0.15, 0.45);
    swags(fN, -5.85, 5.85, 11.9, 0.5, 3, 0.6, 0.17, 0.45, true);
    hgrWreath(fN, -8.75, 3.0, 0.02, 0.95);
    hgrWreath(fN, -8.75, 6.5, 0.1, 0.85);
    hgrWreath(fN, 10.5, 6.6, 0.1, 0.85);
    hgrWreath(fS, 10, 5.6, 0.02, 0.9);
    hgrWreath(fE, 4.6, 5.4 - 0.55, 2.35, 0.55);
    hgrWreath(fW, 4.5, 5.4 - 0.55, 2.35, 0.55);
    hgrTree(8.0, 0, 10.6, 8.4, 2.3);
    hgrTree(0, py, 90.9, 8.6, 2.4);
    hgrCane(-5.0, 0, 21.2, 2.5, 1);
    hgrCane(5.0, 0, 21.2, 2.5, -1);
    hgrCane(7.0, 0, -11.2, 2.3, 1);
    hgrCane(13.0, 0, -11.2, 2.3, -1);
    // ツリーのてっぺんから張り出しへ伸びる電飾
    for (const [x, z] of [
        [13, 4],
        [13, 17],
        [-9.6, 2],
        [-9.6, 18],
    ])
        hgrCord([8, 8.3, 10.6], [x, lv[1] + 1.1, z], 1.3, 0.6);
    // カウンターの上のプレゼント
    hgrGift(-10.3, 1.14, 10.6, 0.5, 0.4, 0.5, 0xc81e2b, 0xf4f4f8);
    hgrGift(-10.3, 1.14, 11.4, 0.4, 0.55, 0.4, 0x1f7f41, 0xf1c84a);
    hgrGift(-10.3, 1.14, 15.4, 0.6, 0.35, 0.5, 0xf4f4f8, 0xc81e2b);
    hgrGift(24.2, 1.14, 4.75, 0.5, 0.4, 0.5, 0xc81e2b, 0xf1c84a);
    hgrGift(21.0, 1.14, 4.75, 0.4, 0.3, 0.4, 0x1f7f41, 0xf4f4f8);
    // ポッド通路: 両側の手すり、柱のリース、横に渡す電飾
    for (let i = 0; i < H.bays; i++)
        for (const f of [hgrFrame('x+', -H.podX), hgrFrame('x-', H.podX)]) {
            const a = H.bay0 + H.bay * i + 0.75,
                b = a + H.bay - 1.5;
            swags(f, a, b, plv[0] + 1.2, 2.32, 3, 0.4, 0.13, 0.5, true);
            swags(f, a, b, plv[1] + 1.2, 2.32, 3, 0.4, 0.12, 0.6, false);
        }
    for (let i = 0; i <= H.bays; i++) {
        const z = H.bay0 + H.bay * i;
        for (const [d, x] of [
            ['x+', -H.podX + 2.42],
            ['x-', H.podX - 2.42],
        ])
            hgrWreath(hgrFrame(d, x), z, py + 3.5, 0, 0.62);
        hgrCord([-7.4, plv[1] + 0.4, z], [7.4, plv[1] + 0.4, z], 1.5, 0.5);
    }
    // 武器庫: 天井ぎわの鉄骨に沿って
    const aE = hgrFrame('x-', H.arX1),
        aN = hgrFrame('z-', H.arZ1),
        aS = hgrFrame('z+', H.arZ0),
        y = H.arH - 0.62;
    swags(aE, H.arZ0 + 0.4, H.arZ1 - 0.4, y, 0.4, 6, 0.22, 0.1, 0.42, true);
    swags(aN, H.arX0 + 0.4, H.arX1 - 0.4, y, 0.4, 5, 0.22, 0.1, 0.42, true);
    swags(aS, H.arX0 + 0.4, H.arX1 - 0.4, y, 0.4, 5, 0.22, 0.1, 0.42, true);
}
// 電球と、窓の外に降る雪
function hgrBuildXmasLive() {
    if (!NL_XMAS) return;
    const geo = new THREE.OctahedronGeometry(0.085),
        m4 = new THREE.Matrix4();
    hgrXm.bulbs.forEach((list, c) => {
        const mat = new THREE.MeshBasicMaterial({ color: NL_XMAS_COLS[c], toneMapped: false }),
            bins = {};
        for (const p of list) {
            const q = p[0] > 15.35 && p[2] < 14.6 && p[1] < 5.3 ? 'a' : p[2] < 5 ? 'n' : p[2] < 26 ? 'm' : 's';
            (bins[q] = bins[q] || []).push(p);
        }
        for (const q in bins) {
            const im = new THREE.InstancedMesh(geo, mat, bins[q].length);
            bins[q].forEach((p, i) => {
                m4.makeTranslation(p[0], p[1], p[2]);
                im.setMatrixAt(i, m4);
            });
            im.frustumCulled = false;
            im.raycast = () => {};
            if (q === 'a') im.userData.cullRoom = 1;
            im.userData.cullBox = new THREE.Box3()
                .setFromPoints(bins[q].map((p) => new THREE.Vector3(p[0], p[1], p[2])))
                .expandByScalar(0.2);
            lobbyGroup.add(im);
        }
        nlXmas.mats.push(mat);
    });
    const N = 420,
        pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
        pos[i * 3] = -2.5 + (Math.random() - 0.5) * 34;
        pos[i * 3 + 1] = Math.random() * 14;
        pos[i * 3 + 2] = -13.2 - Math.random() * 20;
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snow = new THREE.Points(
        sg,
        new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.13,
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
            fog: false,
        })
    );
    snow.frustumCulled = false;
    snow.raycast = () => {};
    lobbyGroup.add(snow);
    nlXmas.snow = snow;
    nlXmas.snowTop = 14;
    nlXmas.built = true;
    hgrXm.count = hgrXm.n;
    hgrXm.bulbs = null;
}
// 地球儀のサンタ帽(パネルに変わる時は縮んで消える)
function hgrGlobeHat(g) {
    if (!NL_XMAS) return;
    const h = new THREE.Group(),
        mk = (geo, c, x, y, r) => {
            const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c }));
            m.position.set(x, y, 0);
            if (r) m.rotation.z = r;
            m.userData.noMerge = true;
            m.raycast = () => {};
            h.add(m);
            return m;
        };
    mk(new THREE.TorusGeometry(0.3, 0.075, 8, 20), 0xffffff, 0, 0).rotation.x = Math.PI / 2;
    mk(new THREE.ConeGeometry(0.29, 0.36, 16, 1), 0xd8202f, 0.0, 0.17);
    mk(new THREE.ConeGeometry(0.16, 0.36, 12, 1), 0xbf1a28, 0.1, 0.36, -0.75);
    mk(new THREE.SphereGeometry(0.085, 10, 8), 0xffffff, 0.24, 0.47);
    h.rotation.z = -0.16;
    g.add(h);
    hgrXm.hat = h;
}
