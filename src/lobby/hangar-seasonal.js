// 格納庫のクリスマス飾り(NL_XMAS で一括オンオフ)。緑のガーランド・リース・ツリーは本体の頂点に混ぜ、電球だけ色ごとに4つにまとめて明滅させる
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

// お正月の飾り。1月1日〜7日(日本時間)だけ、自動で出て自動で片付く。毎年くり返す。見る時は window.__nyDay = '2027-01-01'
// 門松・しめ縄・紅白幕・ちょうちん・鏡餅・凧・書。広間・ポッド通路と、休憩室・屋上のテレビ(nyTv)。最初に要る時に作り、形は3つにまとめて描く
var NY = { g: null, on: false, t: 0, cells: null, year: 0, sway: [], tv: [], wall: null };
function nyDate() {
    return (
        window.__nyDay ||
        new Date((typeof fsvNow === 'function' ? fsvNow() : Date.now()) + 9 * 3600e3).toISOString().slice(0, 10)
    );
}

function nyIn(d) {
    return d.slice(5, 7) === '01' && +d.slice(8, 10) <= 7;
}
const NY_BOX = [
    [-5.75, 20.25, -4.45, 21.55],
    [4.45, 20.25, 5.75, 21.55],
    [7.0, 9.6, 9.0, 11.6],
]; // 門松2つと鏡餅の当たり
function nyLathe(x, y, z, prof, c, seg, glow) {
    for (let i = 0; i < prof.length - 1; i++)
        hgrCyl(x, y + prof[i][1], z, prof[i][0], prof[i + 1][0], prof[i + 1][1] - prof[i][1], c, seg || 18, glow);
}

function nyBamboo(x, z, y, h, r, cut) {
    // 斜めに切った竹。切り口は前(-z)を向く
    const N = 12,
        at = (a, yy, rr) => [x + Math.cos(a) * rr, yy, z + Math.sin(a) * rr],
        top = (a) => y + h + Math.sin(a) * cut,
        c = 0x5f9e45;
    for (let i = 0; i < N; i++) {
        const a = (i / N) * 6.2832,
            b = ((i + 1) / N) * 6.2832;
        hgrQuad(at(b, y, r), at(a, y, r), at(a, top(a), r), at(b, top(b), r), c);
        hgrQuad([x, y + h, z], [x, y + h, z], at(b, top(b), r * 0.86), at(a, top(a), r * 0.86), 0xf3ecc4, 0, true);
        hgrQuad(
            at(a, top(a), r * 0.84),
            at(b, top(b), r * 0.84),
            at(b, top(b) + 0.004, r),
            at(a, top(a) + 0.004, r),
            0x86bd5e,
            0,
            true
        );
    }
    for (let k = 0.42; k < h - cut - 0.1; k += 0.44) hgrCyl(x, y + k, z, r * 1.09, r * 1.09, 0.035, 0x447a34, 12);
}

function nyKadomatsu(x, z, s) {
    nyLathe(
        x,
        0,
        z,
        [
            [0.52 * s, 0],
            [0.5 * s, 0.62 * s],
        ],
        0xc8a35e,
        20
    );
    for (let i = 0; i < 28; i++) {
        const a = (i / 28) * 6.2832,
            q = 0.525 * s;
        hgrBeam(
            [x + Math.cos(a) * q, 0.02, z + Math.sin(a) * q],
            [x + Math.cos(a) * q * 0.97, 0.61 * s, z + Math.sin(a) * q * 0.97],
            0.05,
            0.02,
            i % 2 ? 0xdcb970 : 0xb48e4c
        );
    }
    for (const h of [0.1, 0.17, 0.42, 0.49])
        nyLathe(
            x,
            h * s,
            z,
            [
                [0.545 * s, 0],
                [0.545 * s, 0.05 * s],
            ],
            0x7b5a26,
            20
        );
    nyBamboo(x, z - 0.05 * s, 0.3 * s, 1.75 * s, 0.135 * s, 0.24 * s);
    nyBamboo(x - 0.25 * s, z + 0.02, 0.3 * s, 1.42 * s, 0.125 * s, 0.22 * s);
    nyBamboo(x + 0.25 * s, z + 0.02, 0.3 * s, 1.18 * s, 0.125 * s, 0.22 * s);
    for (let i = 0; i < 46; i++) {
        // 松
        const a = i * 2.399,
            q = 0.3 + (0.16 * ((i * 5) % 4)) / 3,
            bx = x + Math.cos(a) * q * s,
            bz = z + Math.sin(a) * q * s,
            L = (0.34 + 0.12 * (i % 3)) * s,
            c = [0x1f6b3a, 0x2a8148, 0x17552d][i % 3];
        for (let k = -2; k <= 2; k++) {
            const w = a + k * 0.28,
                up = 0.75 - Math.abs(k) * 0.12;
            hgrBeam(
                [bx, 0.58 * s, bz],
                [bx + Math.cos(w) * L * 0.62, 0.58 * s + L * up, bz + Math.sin(w) * L * 0.62],
                0.022 * s,
                0.022 * s,
                c
            );
        }
    }
    for (const [dx, h, dz, c] of [
        [-0.3, 0.86, -0.4, 0xe8384c],
        [0.04, 0.76, -0.5, 0xfdf4f6],
        [0.34, 0.88, -0.36, 0xe8384c],
        [0.18, 1.04, -0.32, 0xfdf4f6],
        [-0.12, 1.02, -0.36, 0xf47a92],
    ])
        for (let i = 0; i < 5; i++) {
            const a = (i / 5) * 6.2832,
                r = 0.075 * s,
                X = x + dx * s,
                Y = h * s,
                Z = z + dz * s,
                p = (b, q) => [X + Math.cos(b) * q, Y + Math.sin(b) * q, Z - 0.02 + (q > 0.01 ? 0.015 : 0)];
            hgrQuad(p(a, 0), p(a - 0.5, r), p(a, r * 1.35), p(a + 0.5, r), c, 0, true);
            hgrBox(X - 0.014 * s, Y - 0.014 * s, Z - 0.035, X + 0.014 * s, Y + 0.014 * s, Z - 0.022, 0xffd34a, {
                glow: true,
            });
        }
    hgrBow(hgrFrame('z-', z - 0.55 * s), x, 0.46 * s, 0, 0.42 * s);
}

function nyShide(x, y, z, s, zz) {
    let X = x,
        Y = y;
    for (let i = 0; i < 4; i++) {
        const w = 0.2 * s,
            h = 0.26 * s,
            d = (i % 2 ? -1 : 1) * 0.09 * s;
        hgrQuad(
            [X - w / 2, Y, z + zz],
            [X + w / 2, Y, z + zz],
            [X + w / 2 + d, Y - h, z + zz - 0.02],
            [X - w / 2 + d, Y - h, z + zz - 0.02],
            i % 2 ? 0xffffff : 0xe9ecf4,
            0,
            true
        );
        X += d * 1.4;
        Y -= h * 0.9;
    }
} // 紙垂

function nyRope(p, q, sag, w) {
    // しめ縄: 真ん中ほど太い、ねじった縄
    const L = Math.hypot(q[0] - p[0], q[2] - p[2]),
        N = Math.round(L / 0.16),
        at = (u) => [
            p[0] + (q[0] - p[0]) * u,
            p[1] + (q[1] - p[1]) * u - Math.sin(u * Math.PI) * sag,
            p[2] + (q[2] - p[2]) * u,
        ];
    for (let i = 0; i < N; i++) {
        const u = i / N,
            a = at(u),
            b = at((i + 1.25) / N),
            r = w * (0.38 + 0.62 * Math.sin(u * Math.PI)),
            M = 8;
        for (let k = 0; k < M; k++) {
            const f = (k / M) * 6.2832,
                g = ((k + 1) / M) * 6.2832,
                t = 0.35,
                P = (e, an, o) => [
                    e[0] + Math.sin(an) * 0.05,
                    e[1] + Math.cos(an) * r * o,
                    e[2] + Math.sin(an) * r * o,
                ];
            hgrQuad(
                P(a, f, 1),
                P(a, g, 1),
                P(b, g + t, 0.86),
                P(b, f + t, 0.86),
                (i + (k >> 2)) % 3 ? 0xd9bc76 : 0xb9954f
            );
        }
    }
    return at;
}

function nyLantern(x, y, z, s, red) {
    const c = red ? 0xf04a3c : 0xfff6e6;
    nyLathe(
        x,
        y,
        z,
        [
            [0.13 * s, -0.42 * s],
            [0.13 * s, -0.36 * s],
        ],
        0x2a2024,
        10
    );
    nyLathe(
        x,
        y,
        z,
        [
            [0.13 * s, -0.36 * s],
            [0.25 * s, -0.27 * s],
            [0.3 * s, -0.12 * s],
            [0.3 * s, 0.06 * s],
            [0.25 * s, 0.21 * s],
            [0.13 * s, 0.3 * s],
        ],
        c,
        10,
        true
    );
    for (const h of [-0.2, -0.03, 0.14])
        nyLathe(
            x,
            y,
            z,
            [
                [0.302 * s, h * s],
                [0.302 * s, (h + 0.012) * s],
            ],
            red ? 0xb82a22 : 0xe0483c,
            10,
            true
        );
    nyLathe(
        x,
        y,
        z,
        [
            [0.13 * s, 0.3 * s],
            [0.13 * s, 0.36 * s],
        ],
        0x2a2024,
        10
    );
    hgrBox(x - 0.01, y - 0.68 * s, z - 0.01, x + 0.01, y - 0.42 * s, z + 0.01, 0xd8b04a);
}

function nyLine(p, q, sag, n, s) {
    const at = (u) => [
        p[0] + (q[0] - p[0]) * u,
        p[1] + (q[1] - p[1]) * u - Math.sin(u * Math.PI) * sag,
        p[2] + (q[2] - p[2]) * u,
    ];
    for (let i = 0; i < 16; i++) hgrBeam(at(i / 16), at((i + 1) / 16), 0.022, 0.022, 0x39303a);
    for (let i = 0; i < n; i++) {
        const e = at((i + 0.5) / n);
        nyLantern(e[0], e[1] - 0.4 * s, e[2], s, i % 2 === 0);
    }
}

function nyCurtain(f, a, b, y, v, h) {
    const n = Math.round((b - a) / 0.62),
        w = (b - a) / n;
    for (let i = 0; i < n; i++)
        for (let k = 0; k < 2; k++) {
            const u0 = a + w * (i + k / 2),
                u1 = u0 + w / 2,
                v0 = v + (k ? 0.07 : 0),
                v1 = v + (k ? 0 : 0.07),
                P = (u, yy, vv) => {
                    const m = f.xz(u, vv);
                    return [m[0], yy, m[1]];
                };
            hgrQuad(
                P(u0, y - h, v0 + 0.03),
                P(u1, y - h, v1 + 0.03),
                P(u1, y, v1),
                P(u0, y, v0),
                i % 2 ? 0xf7f4f2 : 0xd42532
            );
        }
    f.box(a, y - 0.02, v - 0.02, b, y + 0.05, v + 0.05, 0xe4c25c);
}

function nyKagami(x, z, s) {
    // 三方の上の、二段の餅とだいだい
    hgrBox(x - 0.62 * s, 0, z - 0.62 * s, x + 0.62 * s, 0.1 * s, z + 0.62 * s, 0x9c7440);
    hgrBox(x - 0.5 * s, 0.1 * s, z - 0.5 * s, x + 0.5 * s, 0.62 * s, z + 0.5 * s, 0xe0b981);
    for (const [a, b] of [
        [0, -1],
        [0, 1],
        [1, 0],
        [-1, 0],
    ]) {
        const X = x + a * 0.506 * s,
            Z = z + b * 0.506 * s;
        hgrBox(
            X - (a ? 0.004 : 0.13 * s),
            0.24 * s,
            Z - (b ? 0.004 : 0.13 * s),
            X + (a ? 0.004 : 0.13 * s),
            0.48 * s,
            Z + (b ? 0.004 : 0.13 * s),
            0x5b3d1e
        );
    }
    hgrBox(x - 0.78 * s, 0.62 * s, z - 0.78 * s, x + 0.78 * s, 0.7 * s, z + 0.78 * s, 0xe9c690);
    for (const [a, b, c, d] of [
        [-0.78, -0.78, 0.78, -0.73],
        [-0.78, 0.73, 0.78, 0.78],
        [-0.78, -0.73, -0.73, 0.73],
        [0.73, -0.73, 0.78, 0.73],
    ])
        hgrBox(x + a * s, 0.7 * s, z + b * s, x + c * s, 0.8 * s, z + d * s, 0xd9b27a);
    for (const [a, b] of [
        [0, -1],
        [0, 1],
        [1, 0],
        [-1, 0],
    ]) {
        const X = x + a * 0.79 * s,
            Z = z + b * 0.79 * s,
            t = (k, h) => [X + (b ? k * s : 0), h * s, Z + (a ? k * s : 0)];
        hgrQuad(t(-0.42, 0.71), t(0.42, 0.71), t(0, 0.24), t(0, 0.24), 0xe0303c, 0, true);
        const o = (p) => [p[0] + a * 0.006, p[1], p[2] + b * 0.006];
        hgrQuad(o(t(-0.36, 0.71)), o(t(0.36, 0.71)), o(t(0, 0.31)), o(t(0, 0.31)), 0xffffff, 0, true);
    }
    const mochi = (y, r, h) => {
        const P = [];
        for (let i = 0; i <= 11; i++) {
            const u = i / 11,
                a = -0.7 + u * (Math.PI / 2 + 0.7);
            P.push([
                r * (0.45 + 0.55 * Math.cos(a)) * (i === 11 ? 0.5 : 1),
                (h * (Math.sin(a) + Math.sin(0.7))) / (1 + Math.sin(0.7)),
            ]);
        }
        nyLathe(x, y, z, P, 0xfffaf2, 28);
    };
    mochi(0.7 * s, 0.64 * s, 0.36 * s);
    mochi(1.03 * s, 0.46 * s, 0.28 * s);
    nyLathe(
        x,
        1.27 * s,
        z,
        [
            [0.08 * s, 0],
            [0.17 * s, 0.05 * s],
            [0.2 * s, 0.14 * s],
            [0.17 * s, 0.24 * s],
            [0.05 * s, 0.3 * s],
        ],
        0xff9a1e,
        18
    );
    hgrBox(x - 0.015 * s, 1.56 * s, z - 0.015 * s, x + 0.015 * s, 1.64 * s, z + 0.015 * s, 0x5a4020);
    for (const k of [-1, 1])
        hgrQuad(
            [x, 1.58 * s, z],
            [x + k * 0.1 * s, 1.66 * s, z - 0.06 * s],
            [x + k * 0.27 * s, 1.63 * s, z],
            [x + k * 0.1 * s, 1.6 * s, z + 0.06 * s],
            0x2f8a45,
            0,
            true
        );
    hgrHalo(x, 0.02, z, 1.5 * s, 1.5 * s, 0.06);
}

function nyPlate(w, h, W, H, draw, x, y, z, ry) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d', { alpha: false });
    draw(g, W, H);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.raycast = () => {};
    NY.g.add(m);
    elv.mats.push(m.material);
    return m;
}
const NY_FONT = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "Noto Serif JP", serif';
function nyBuild() {
    const G = (NY.g = new THREE.Group()),
        H = HGR,
        py = H.podY,
        fW = hgrFrame('x+', H.x0),
        fE = hgrFrame('x-', H.x1);
    G.userData.noCull = true;
    lobbyGroup.add(G);
    NY.year = +nyDate().slice(0, 4);
    const part = (fn) => {
        const g = hgrCapture(fn, { unlit: false, floorY: 0 });
        for (const m of g.children) {
            m.raycast = () => {};
            if (m.material.blending === THREE.NormalBlending) elv.mats.push(m.material);
        }
        G.add(g);
    };
    part(() => {
        // 広間
        nyKadomatsu(-5.1, 20.9, 1.25);
        nyKadomatsu(5.1, 20.9, 1.25);
        nyKagami(8.0, 10.6, 1.25);
        const at = nyRope([-5.8, 9.5, 21.5], [5.8, 9.5, 21.5], 0.55, 0.34);
        for (const u of [0.14, 0.32, 0.5, 0.68, 0.86]) {
            const e = at(u);
            nyShide(e[0] - 0.05, e[1] - 0.18, e[2], 1.5, -0.3);
        }
        for (const u of [0.23, 0.41, 0.59, 0.77]) {
            const e = at(u);
            hgrCyl(e[0], e[1] - 1.05, e[2] - 0.1, 0.16, 0.05, 0.85, 0xcfae66, 10);
        }
        nyCurtain(fW, H.z0 + 0.9, 14.6, 5.82, 2.26, 0.98);
        nyCurtain(fE, H.z0 + 0.9, H.z1 - 0.9, 5.82, 2.26, 0.98);
        for (const z of [-6.5, 2.5, 11.5]) nyLine([-9.2, 9.6, z], [12.6, 9.6, z], 1.0, 9, 1.25);
    });
    for (const [a, b] of [
        [0, 3],
        [3, H.bays + 1],
    ])
        part(() => {
            hgr.floorY = py;
            for (let i = a; i < b; i++) {
                const z = H.bay0 + H.bay * i;
                nyLine([-7.4, py + 9.5, z], [7.4, py + 9.5, z], 1.1, 7, 1.15);
            }
        });
    // 書と絵。年の数字は、その時の年
    nyPlate(
        9.2,
        1.45,
        1472,
        232,
        (g, W, h) => {
            g.fillStyle = '#c3202c';
            g.fillRect(0, 0, W, h);
            g.strokeStyle = '#f0cf6a';
            g.lineWidth = 8;
            g.strokeRect(12, 12, W - 24, h - 24);
            g.fillStyle = '#fff8ea';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.font = '700 150px ' + NY_FONT;
            g.fillText('謹 賀 新 年', W * 0.42, h * 0.53);
            g.fillStyle = '#f7d774';
            g.font = '700 96px ' + NY_FONT;
            g.fillText(NY.year, W * 0.85, h * 0.54);
        },
        0,
        12.75,
        21.55,
        Math.PI
    );
    nyPlate(
        5.4,
        3.6,
        1080,
        720,
        (g, W, h) => {
            // 初日の出と富士
            const k = g.createLinearGradient(0, 0, 0, h);
            k.addColorStop(0, '#f6b23c');
            k.addColorStop(0.55, '#fbe3a6');
            k.addColorStop(1, '#fdf3da');
            g.fillStyle = k;
            g.fillRect(0, 0, W, h);
            g.fillStyle = 'rgba(255,255,255,0.28)';
            for (let i = 0; i < 18; i++) {
                g.beginPath();
                g.moveTo(W * 0.7, h * 0.33);
                const a = (i / 18) * 6.2832;
                g.arc(W * 0.7, h * 0.33, 1300, a, a + 0.17);
                g.fill();
            }
            g.fillStyle = '#dc2f34';
            g.beginPath();
            g.arc(W * 0.7, h * 0.33, 118, 0, 7);
            g.fill();
            const F = (a, c) => {
                g.fillStyle = c;
                g.beginPath();
                a.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * W, p[1] * h));
                g.fill();
            };
            F(
                [
                    [0.02, 0.88],
                    [0.22, 0.6],
                    [0.355, 0.3],
                    [0.465, 0.3],
                    [0.6, 0.6],
                    [0.86, 0.88],
                ],
                '#3a5f98'
            );
            F(
                [
                    [0.283, 0.46],
                    [0.355, 0.3],
                    [0.465, 0.3],
                    [0.537, 0.46],
                    [0.495, 0.43],
                    [0.462, 0.5],
                    [0.42, 0.43],
                    [0.375, 0.51],
                    [0.335, 0.43],
                ],
                '#ffffff'
            );
            F(
                [
                    [0, 0.82],
                    [0.3, 0.86],
                    [0.62, 0.81],
                    [1, 0.87],
                    [1, 1],
                    [0, 1],
                ],
                '#2f7a52'
            );
            g.fillStyle = '#b81f2a';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.font = '700 150px ' + NY_FONT;
            g.fillText('迎', W * 0.905, h * 0.3);
            g.fillText('春', W * 0.905, h * 0.55);
            g.strokeStyle = '#b8872e';
            g.lineWidth = 22;
            g.strokeRect(11, 11, W - 22, h - 22);
        },
        9.9,
        8.6,
        -11.55,
        0
    );
    const kite = (ch, bg, fg, x, z) => {
        const m = nyPlate(
            1.9,
            2.4,
            380,
            480,
            (g, W, h) => {
                g.fillStyle = bg;
                g.fillRect(0, 0, W, h);
                g.strokeStyle = fg;
                g.lineWidth = 14;
                g.strokeRect(16, 16, W - 32, h - 32);
                g.fillStyle = fg;
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.font = '700 290px ' + NY_FONT;
                g.fillText(ch, W / 2, h * 0.53);
            },
            x,
            7.6,
            z,
            Math.PI
        );
        m.material.side = THREE.FrontSide;
        const back = new THREE.Mesh(m.geometry, m.material);
        back.rotation.y = Math.PI;
        back.raycast = () => {};
        m.add(back);
        NY.sway.push(m);
        const tail = new THREE.Mesh(
            new THREE.PlaneGeometry(0.12, 1.5),
            new THREE.MeshBasicMaterial({ color: 0xd42532, side: THREE.DoubleSide })
        );
        for (const k of [-0.6, 0.6]) {
            const t = tail.clone();
            t.position.set(k, -1.9, 0);
            t.raycast = () => {};
            m.add(t);
        }
    };
    kite('寿', '#fbf3e2', '#c3202c', -4.6, 8.5);
    kite('福', '#c3202c', '#fff3d6', 4.6, 8.5);
    G.traverse((o) => {
        if (o.isMesh) {
            o.userData.noCull = o.userData.noMerge = true;
            o.castShadow = o.receiveShadow = false;
        }
    });
}

// 休憩室のテレビと屋上のミニテレビの飾り。座標はテレビの正面が -z、床が 0(x は画面に向かって左が +)
function nyTv() {
    const T = LOBBY_TV,
        M = LOBBY_TV_MINI,
        put = (to, y, fn, unlit) => {
            const G = new THREE.Group();
            G.rotation.y = Math.PI;
            G.position.y = y;
            const g = hgrCapture(fn, { unlit: !!unlit, floorY: 0 });
            for (const m of g.children) {
                m.raycast = () => {};
                m.castShadow = m.receiveShadow = false;
                if (m.material.blending === THREE.NormalBlending) elv.mats.push(m.material);
            }
            G.add(g);
            to.add(G);
            NY.tv.push(G);
            return G;
        };
    const w = T.w / 2 + 0.18,
        b = T.y - T.h / 2 - 0.18,
        t = T.y + T.h / 2 + 0.18,
        G = put(lobbyTv.group, -T.y, () => {
            const F = (x0, y0, x1, y1, z, c) => hgrBox(x0, y0, z, x1, y1, -0.03, c);
            for (const k of [-1, 1]) {
                const a = k * (w - 0.13),
                    c = k * w;
                F(Math.min(a, c), b, Math.max(a, c), t, -0.055, 0xa81824);
                const q = k * (w - 0.135);
                F(q - 0.012, b + 0.13, q + 0.012, t - 0.13, -0.068, 0xe9c25a);
            } // 朱塗りと金の額
            F(-w, b, w, b + 0.13, -0.055, 0xa81824);
            F(-w, t - 0.13, w, t, -0.055, 0xa81824);
            F(-w + 0.13, b + 0.123, w - 0.13, b + 0.147, -0.068, 0xe9c25a);
            const at = nyRope([-w - 0.02, t - 0.05, -0.16], [w + 0.02, t - 0.05, -0.16], 0.09, 0.085);
            for (const u of [0.1, 0.3, 0.5, 0.7, 0.9]) {
                const e = at(u);
                nyShide(e[0] - 0.02, e[1] - 0.03, e[2], 0.19, -0.07);
            }
            for (const k of [-1, 1]) {
                hgrBow(hgrFrame('z-', -0.07), k * (w - 0.1), b + 0.1, 0, 0.17);
                nyKadomatsu(k * (w + 0.42), -0.02, 0.5);
            }
            nyCurtain(hgrFrame('z-', 0), -w + 0.02, w - 0.02, b - 0.02, 0.0, 0.56);
            nyLine([-3.85, T.y + 1.24, -1.7], [3.85, T.y + 1.24, -1.7], 0.1, 8, 0.4);
            nyLine([-3.85, T.y + 1.24, -4.6], [3.85, T.y + 1.24, -4.6], 0.1, 8, 0.4);
        });
    for (const [k, txt] of [
        [-1, '迎春'],
        [1, '賀正'],
    ]) {
        const m = nyPlate(
            0.52,
            1.32,
            240,
            610,
            (g, W, h) => {
                g.fillStyle = '#b8872e';
                g.fillRect(0, 0, W, h);
                g.fillStyle = '#a81824';
                g.fillRect(10, 24, W - 20, h - 48);
                g.fillStyle = '#fbf5e6';
                g.fillRect(34, 84, W - 68, h - 168);
                g.fillStyle = '#1b1416';
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.font = '700 140px ' + NY_FONT;
                g.fillText(txt[0], W / 2, h * 0.36);
                g.fillText(txt[1], W / 2, h * 0.62);
                g.fillStyle = '#c3202c';
                g.fillRect(W - 82, h - 130, 28, 28);
            },
            k * (w + 0.62),
            2.66,
            0.3,
            Math.PI
        );
        m.userData.noCull = m.userData.noMerge = true;
        G.add(m);
    } // 掛け軸
    if (!lobbyTv.mini) return;
    const d = M.h / 2 + 0.09;
    put(lobbyTv.mini, -d, () => {
        // 机の上が 0
        const y = d + M.h / 2 + 0.035;
        nyRope([-M.w / 2 - 0.05, y, -0.02], [M.w / 2 + 0.05, y, -0.02], 0.02, 0.03);
        for (const x of [-0.3, 0, 0.3]) nyShide(x, y - 0.01, -0.03, 0.06, -0.03);
        nyKadomatsu(0.66, 0.02, 0.17);
        nyKagami(-0.66, 0.02, 0.15);
        for (const k of [-1, 1]) hgrBow(hgrFrame('z-', -0.02), (k * M.w) / 2, 0.09, 0, 0.07);
    });
}

function nyTvWall(on) {
    // 門松2つの当たり
    if (!on) {
        for (const c of NY.wall || []) {
            const i = lobbyColliders.indexOf(c);
            if (i >= 0) lobbyColliders.splice(i, 1);
        }
        NY.wall = null;
        return;
    }
    if (NY.wall) return;
    const T = LOBBY_TV;
    NY.wall = [-1, 1].map((k) => {
        const z = T.z + k * (T.w / 2 + 0.6);
        return { minX: T.x - 0.33, maxX: T.x + 0.28, minY: 0, maxY: 1.1, minZ: z - 0.28, maxZ: z + 0.28 };
    });
    lobbyColliders.push(...NY.wall);
    const p = player.position;
    for (const c of NY.wall)
        if (
            gameMode === 'lobby' &&
            p.x < c.maxX + 0.35 &&
            p.x > c.minX &&
            p.z > c.minZ - 0.35 &&
            p.z < c.maxZ + 0.35 &&
            p.y < 1.2
        )
            p.x = c.maxX + 0.4;
}

function nyCells(on) {
    // 当たり: 床の表の、門松と鏡餅の所を壁にする。片付ける時は元に戻す
    const F = lobbyHF;
    if (!F.ready || !F.data) return;
    if (!on) {
        if (NY.cells) for (const [i, v] of NY.cells) F.data[i] = v;
        NY.cells = null;
        return;
    }
    if (NY.cells) return;
    NY.cells = [];
    for (const [x0, z0, x1, z1] of NY_BOX) {
        for (let j = Math.floor((z0 - F.z0) / F.res); j < Math.ceil((z1 - F.z0) / F.res); j++)
            for (let i = Math.floor((x0 - F.x0) / F.res); i < Math.ceil((x1 - F.x0) / F.res); i++) {
                const k = j * F.w + i;
                NY.cells.push([k, F.data[k]]);
                F.data[k] = 254;
            }
        const p = player.position;
        if (gameMode === 'lobby' && p.y < 3 && p.x > x0 - 0.4 && p.x < x1 + 0.4 && p.z > z0 - 0.4 && p.z < z1 + 0.4)
            p.z = z0 - 0.9; // 中に立っていた人は、前へ出す
    }
}

function updateNy(delta) {
    NY.t -= delta;
    if (NY.t <= 0) {
        NY.t = 5;
        if (gameMode === 'lobby') lobbyBgmPick();
        const want = LOBBY_HANGAR && gameMode === 'lobby' && lobbyHF.ready && cfgDeco() && nyIn(nyDate());
        if (want !== NY.on) {
            NY.on = want;
            if (want && !NY.g) {
                nyBuild();
                nyTv();
            }
            if (NY.g) NY.g.visible = want;
            for (const g of NY.tv) g.visible = want;
            nyCells(want);
            nyTvWall(want);
        }
    }
    if (NY.on && gameMode === 'lobby') {
        const t = performance.now() / 1000;
        NY.sway.forEach((m, i) => {
            m.rotation.z = Math.sin(t * 0.7 + i * 2) * 0.05;
            m.position.y = 7.6 + Math.sin(t * 0.9 + i) * 0.08;
        });
    }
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
