var ARK_ROOM = [
    {
        see: (z, x) => z < 64.5,
        lamps: () => [
            arkL(0, 3.3, 44, 1.05, 12, 'y'),
            arkL(0, 3.3, 51, 0.95, 12, 'y'),
            arkL(0, 3.3, 58, 1.0, 12, 'y'),
            arkL(0, 2.6, 41, 0.55, 6, 'w'),
            arkL(-2.6, 1.0, 47, 0.4, 6, 'r'),
        ],
        amb: [0.085, 0.075, 0.06],
        fn: () => {
            arkRock(40.3, 62.4, 4.3, 4.7, 3.3);
            arkFloor(-4.8, 40.0, 4.8, 62.4, 2.4);
            const S = { seg: 0.7 };
            for (const s of [-1, 1]) {
                arkB(s * 3.95, 0, 40.02, s * 5.6, 5.6, 40.22, AKC.wall, S);
                arkB(s * AK.dh, 0, 40.02, s * 1.8, 5.6, 40.22, AKC.wall, S);
                arkB(s * 1.8, 2.6, 40.02, s * 3.95, 5.6, 40.22, AKC.wall, S);
                for (const x of [1.78, 3.85]) arkB(s * x, 0, 40.2, s * (x + 0.1), 2.7, 40.27, AKC.or);
                arkB(s * 1.78, 2.6, 40.2, s * 3.95, 2.7, 40.27, AKC.or);
            }
            arkB(-AK.dh, AK.doorH, 40.02, AK.dh, 5.6, 40.22, AKC.wall, S);
            for (const s of [-1, 1]) arkB(s * AK.dh, 0, 40.0, s * (AK.dh + 0.1), AK.doorH + 0.1, 40.27, AKC.or);
            arkB(-AK.dh, AK.doorH, 40.0, AK.dh, AK.doorH + 0.1, 40.27, AKC.or);
            arkB(-0.42, AK.doorH + 0.22, 40.2, 0.42, AK.doorH + 0.44, 40.28, 0x14130f);
            for (const z of [44, 51, 58]) {
                arkB(-0.16, 3.36, z - 1.0, 0.16, 3.5, z + 1.0, 0x2b2a27);
                arkB(-0.11, 3.34, z - 0.94, 0.11, 3.36, z + 0.94, 0xffefb8, { glow: true });
                for (const d of [-0.8, 0.8]) arkTube(0, 3.5, z + d, 0, 5.2, z + d, 0.015, 0x1c1b19, 5);
                for (const d of [-0.6, 0, 0.6]) ark.halo.push([AK.x, AK.y1 + 3.3, z + d, 1.8, [0.42, 0.33, 0.14]]);
            }
            for (const [x, y, r, c] of [
                [-2.0, 3.9, 0.1, AKC.orD],
                [-1.7, 4.05, 0.06, AKC.steel],
                [2.1, 3.85, 0.13, 0x4a4843],
            ]) {
                arkTube(x, y, 40.2, x, y, 62.2, r, c, 8);
                for (let z = 42; z < 62; z += 4)
                    arkB(x - r - 0.05, y - 0.03, z, x + r + 0.05, y + 1.0, z + 0.06, 0x24231f);
            }
            {
                const x0 = -3.6,
                    x1 = -2.2,
                    a = 44.2,
                    b = 47.4,
                    O = AKC.or;
                arkB(x0, 0.22, a, x1, 0.52, b, O, S);
                for (const x of [x0 + 0.05, x1 - 0.25])
                    for (const z of [a + 0.4, b - 0.4])
                        dpTube([AK.x + x, AK.y1 + 0.2, z], [AK.x + x + 0.2, AK.y1 + 0.2, z], 0.2, 0.2, 0x1c1b19, 12);
                for (let k = 0; k < 2; k++)
                    for (const x of [x0 + 0.15, x1 - 0.15]) {
                        const y = 0.55 + k * 0.72;
                        arkTube(x, y, a + 0.2, x, y + 0.72, b - 0.2, 0.045, O, 6);
                        arkTube(x, y, b - 0.2, x, y + 0.72, a + 0.2, 0.045, O, 6);
                    }
                arkB(x0, 2.0, a, x1, 2.12, b, 0x3a3833, S);
                for (const y of [2.55, 3.0]) {
                    for (const x of [x0, x1]) arkTube(x, y, a, x, y, b, 0.025, O, 6);
                    for (const z of [a, b]) arkTube(x0, y, z, x1, y, z, 0.025, O, 6);
                }
                for (const x of [x0, x1])
                    for (const z of [a, (a + b) / 2, b]) arkTube(x, 2.1, z, x, 3.0, z, 0.025, O, 6);
                ark.obs.push([x0 - 0.05, a - 0.05, x1 + 0.05, b + 0.05]);
            }
            arkLocker(3.35, 49.6, Math.PI / 2, 6);
            arkShelf(3.25, 55.6, Math.PI / 2, 3.4);
            arkShelf(-3.25, 51.0, -Math.PI / 2, 4.2);
            for (const [x, z, w, h, d, c, y] of [
                [-3.3, 57.4, 1.1, 0.8, 1.3, 0x5b4a30, 0],
                [-3.35, 57.5, 0.9, 0.7, 1.0, 0x6a4a2c, 0.8],
                [3.3, 59.2, 1.2, 0.95, 1.2, 0x4a4f45, 0],
                [-2.5, 60.2, 0.8, 0.6, 0.8, 0x7a4a20, 0],
                [3.4, 43.6, 1.0, 0.7, 1.6, 0x4a4f45, 0],
            ]) {
                hgrCrate(AK.x + x, AK.y1 + y, z, w, h, d, c);
                ark.obs.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
            }
            const e = 61.7;
            arkB(-6, 0, e, -1.15, 6.4, 62.5, AKC.wall, S);
            arkB(1.15, 0, e, 6, 6.4, 62.5, AKC.wall, S);
            arkB(-1.15, 2.5, e, 1.15, 6.4, 62.5, AKC.wall, S);
            for (const s of [-1, 1]) {
                arkB(s * 1.15, 0, e - 0.12, s * 1.33, 2.68, 62.62, AKC.or, S);
                arkSconce(s * 1.75, 2.15, e, 0, -1);
            }
            arkB(-1.15, 2.5, e - 0.12, 1.15, 2.68, 62.62, AKC.or, S);
            for (const [x, z, n] of [
                [-4.05, 42.6, 1],
                [4.1, 45.0, -1],
                [4.1, 52.6, -1],
                [-4.05, 49.4, 1],
            ])
                arkSconce(x, 2.1, z, n, 0);
        },
        lab: (g) => {
            hqLabel(g, 'B4', 0.8, 0.2, '#14130f', '#ffb765', AK.x, AK.y1 + AK.doorH + 0.33, 40.285, 0);
            hqLabel(g, '中央管理室', 1.5, 0.22, '#14130f', '#ffcf8a', AK.x, AK.y1 + 2.95, 61.69, Math.PI);
        },
    },
    {
        see: (z, x) => z > 40,
        lamps: () => {
            const L = [
                arkL(0, 13, 90.5, 2.3, 30, 'y'),
                arkL(0, 13, 80, 1.0, 34, 'y'),
                arkL(-4.2, 3.2, 90.6, 1.0, 9, 'y'),
                arkL(4.2, 3.2, 90.6, 1.0, 9, 'y'),
                arkL(0, 9, 66, 0.35, 26, 'b'),
                arkL(0, -9, 74, 0.55, 26, 'r'),
            ];
            for (const z of [65, 71, 77, 83]) for (const s of [-1, 1]) L.push(arkL(s * 2.9, 2.5, z, 0.62, 7.5, 'c'));
            return L;
        },
        amb: [0.05, 0.05, 0.056],
        fn: () => {
            const S = { seg: 1.6 },
                W = 0x5a5751,
                X = 24,
                T = 25,
                B = -15;
            arkFloor(-3.1, 62.4, 3.1, 86, 2.07);
            arkFloor(-9, 86, 9, 92.2, 2.25);
            for (const s of [-1, 1]) {
                arkB(s * 3.1, -0.9, 62.4, s * 3.5, 0.1, 85.9, 0x3a3833, S);
                arkB(s * 9, -0.9, 85.7, s * 9.4, 0.1, 92.2, 0x3a3833, S);
            }
            arkB(-9.4, -0.9, 85.6, -3.1, 0.1, 86, 0x3a3833, S);
            arkB(3.1, -0.9, 85.6, 9.4, 0.1, 86, 0x3a3833, S);
            for (const s of [-1, 1]) {
                arkB(s * 2.4, -1.7, 62.4, s * 2.9, -0.35, 92, 0x3a3833, S);
                arkTruss([s * 2.6, -2.7, 62.6], [s * 2.6, -2.7, 92], 1.7, AKC.orD);
            }
            for (const z of [70, 79, 88]) {
                arkB(-1.6, B, z - 0.8, 1.6, -1.6, z + 0.8, 0x4a4843, S);
                arkB(-3.4, -2.2, z - 1.0, 3.4, -1.5, z + 1.0, 0x3a3833, S);
            }
            arkSheet(-X, 62, X, 94, B, 3.2, 3, 2.2, true, 0x4a4338);
            for (const [x, z] of [
                [-13, 70],
                [14, 78],
                [-15, 86],
                [12, 67],
            ])
                ark.halo.push([AK.x + x, AK.y1 + B + 3, z, 11, [0.2, 0.07, 0.03]]);
            arkB(-X, B, 62.0, -1.33, T, 62.5, W, S);
            arkB(1.33, B, 62.0, X, T, 62.5, W, S);
            arkB(-1.33, 2.68, 62.0, 1.33, T, 62.5, W, S);
            arkB(-1.33, B, 62.0, 1.33, -0.35, 62.5, W, S);
            for (const s of [-1, 1]) {
                arkB(s * X, B, 62, s * (X + 0.4), T, 94, W, S);
                for (let z = 63; z < 93; z += 6) {
                    arkB(s * X, B, z, s * (X - 1.5), T, z + 1.3, 0x46443f, S);
                    arkB(s * (X - 1.5), 1.2, z + 0.45, s * (X - 1.55), 12, z + 0.85, AKC.orD, S);
                }
                for (const y of [-6, 3.5, 13, 20]) arkB(s * X, y, 62.5, s * (X - 0.9), y + 0.8, 92, 0x3a3833, S);
                for (let z = 66; z < 92; z += 6) {
                    arkB(s * (X - 0.02), 5.0, z + 0.2, s * (X - 0.08), 5.25, z + 2.6, 0x9fd4ff, { glow: true });
                    ark.halo.push([AK.x + s * (X - 0.4), AK.y1 + 5.1, z + 1.4, 5, [0.1, 0.2, 0.3]]);
                }
            }
            arkSheet(-X, 62, X, 94, T, 4.5, 3, 7.7, false, 0x4a453c);
            for (const z of [68, 76, 84]) {
                arkTruss([-X, 19.5, z], [X, 19.5, z], 1.6, AKC.orD);
            }
            for (const s of [-1, 1]) {
                arkRail([
                    [s * 2.95, 62.7],
                    [s * 2.95, 86.1],
                    [s * 8.85, 86.1],
                    [s * 8.85, 91.9],
                ]);
                for (const z of [65, 71, 77, 83]) {
                    arkTube(s * 2.95, 0, z, s * 2.95, 2.3, z, 0.045, 0x24231f, 8);
                    dpTube(
                        [AK.x + s * 2.95, AK.y1 + 2.3, z],
                        [AK.x + s * 2.95, AK.y1 + 2.62, z],
                        0.09,
                        0.09,
                        0xd8f0ff,
                        10,
                        true
                    );
                    arkB(s * 2.95 - 0.13, 2.62, z - 0.13, s * 2.95 + 0.13, 2.68, z + 0.13, 0x24231f);
                    ark.halo.push([AK.x + s * 2.95, AK.y1 + 2.45, z, 2.6, [0.34, 0.55, 0.75]]);
                }
            }
            const G = 5.2,
                Z = 92.2;
            for (const s of [-1, 1]) {
                arkB(s * 2.6, B, Z, s * X, T, 93.4, 0x625e57, S);
                arkB(s * 2.6, 0, Z - 0.5, s * 3.5, G + 0.9, Z, AKC.or, S);
                arkB(s * 2.75, 0.2, Z - 0.62, s * 3.35, G + 0.6, Z - 0.5, AKC.orD, S);
                arkB(s * 6.6, 0, Z - 1.0, s * 7.8, 19, Z, 0x46443f, S);
                arkB(s * 6.95, 1, Z - 1.06, s * 7.45, 17, Z - 1.0, AKC.orD, S);
                dpTube(
                    [AK.x + s * 4.6, AK.y1 + 2.5, Z - 0.35],
                    [AK.x + s * 4.6, AK.y1 + 3.6, Z - 0.35],
                    0.22,
                    0.22,
                    0xffe59a,
                    14,
                    true
                );
                for (const y of [2.42, 3.6])
                    dpTube(
                        [AK.x + s * 4.6, AK.y1 + y, Z - 0.35],
                        [AK.x + s * 4.6, AK.y1 + y + 0.1, Z - 0.35],
                        0.29,
                        0.29,
                        0x24231f,
                        14
                    );
                for (let a = 0; a < 4; a++)
                    arkTube(
                        s * 4.6 + Math.cos(a * 1.571) * 0.26,
                        2.45,
                        Z - 0.35 + Math.sin(a * 1.571) * 0.26,
                        s * 4.6 + Math.cos(a * 1.571) * 0.26,
                        3.65,
                        Z - 0.35 + Math.sin(a * 1.571) * 0.26,
                        0.018,
                        0x24231f,
                        5
                    );
                ark.halo.push([AK.x + s * 4.6, AK.y1 + 3.05, Z - 0.6, 4.2, [0.66, 0.48, 0.18]]);
            }
            arkB(-2.6, B, Z, 2.6, -0.35, 93.4, 0x625e57, S);
            arkB(-2.6, G, Z, 2.6, T, 93.4, 0x625e57, S);
            arkB(-3.5, G, Z - 0.5, 3.5, G + 0.9, Z, AKC.or, S);
            arkB(-7.8, 7.2, Z - 0.8, 7.8, 7.9, Z, 0x46443f, S);
            for (let i = -7; i < 8; i++)
                arkB(i * 0.46 - 0.14, G + 0.2, Z - 0.56, i * 0.46 + 0.1, G + 0.7, Z - 0.5, 0x1c1b19);
            const cx = AK.x,
                cy = AK.y1 + 13.2,
                R = 5.2,
                arc = (r, a0, a1, w, z0, z1, col, gl) => {
                    const n = Math.ceil((a1 - a0) * 9),
                        P = (a, q, z) => [cx - Math.cos(a) * q, cy - Math.sin(a) * q, z];
                    for (let i = 0; i < n; i++) {
                        const a = a0 + ((a1 - a0) * i) / n,
                            b = a0 + ((a1 - a0) * (i + 1)) / n,
                            c = P((a + b) / 2, r, (z0 + z1) / 2);
                        dpQ(P(a, r - w, z0), P(b, r - w, z0), P(b, r + w, z0), P(a, r + w, z0), c, col, gl);
                        dpQ(P(a, r + w, z0), P(b, r + w, z0), P(b, r + w, z1), P(a, r + w, z1), c, col, gl);
                        dpQ(P(a, r - w, z0), P(b, r - w, z0), P(b, r - w, z1), P(a, r - w, z1), c, col, gl);
                    }
                    for (const a of [a0, a1]) {
                        const c = P(a + (a === a0 ? 0.1 : -0.1), r, (z0 + z1) / 2);
                        dpQ(P(a, r - w, z0), P(a, r + w, z0), P(a, r + w, z1), P(a, r - w, z1), c, col, gl);
                    }
                };
            dpTube([cx, cy, Z - 0.02], [cx, cy, Z - 0.12], R * 1.16, R * 1.16, 0x24211b, 48);
            arc(R * 1.13, 0, 6.283, R * 0.045, Z - 0.75, Z, 0x8a5a24);
            for (const [r, a, b, w, d] of [
                [0.92, 0.35, 2.55, 0.075, 0.95],
                [0.92, 3.45, 5.95, 0.075, 0.95],
                [0.66, -0.75, 1.55, 0.06, 0.75],
                [0.66, 2.35, 4.75, 0.06, 0.75],
                [0.41, 1.0, 3.1, 0.045, 0.55],
                [0.41, 4.15, 6.25, 0.045, 0.55],
            ])
                arc(R * r, a, b, R * w, Z - d, Z - 0.1, 0xb9782c);
            for (const s of [-1, 1])
                for (const f of [-1, 1])
                    dpQ(
                        [cx, cy + f * R * 1.1, Z - 0.5],
                        [cx + s * R * 0.09, cy, Z - 0.5],
                        [cx, cy, Z - 1.25],
                        [cx, cy, Z - 1.25],
                        [cx, cy, Z],
                        0xc98a38
                    );
            dpTube([cx, cy, Z - 0.12], [cx, cy, Z - 0.16], R * 0.3, R * 0.3, 0xfff0b4, 28, true);
            ark.halo.push(
                [cx, cy, Z - 1.4, 7, [0.95, 0.72, 0.3]],
                [cx, cy, Z - 1.0, 20, [0.34, 0.21, 0.07]],
                [cx, cy, Z - 2.5, 40, [0.1, 0.065, 0.025]]
            );
            for (const s of [-1, 1]) {
                for (const y of [-12, -8.4, -2.6, 0.6, 5.2, 8.6, 14.8, 17.6])
                    for (let z = 64.7; z < 91; z += 1.1) {
                        const q = arkRnd(Math.round(z * 10), Math.round(y * 10) + s, 7);
                        if (q < 0.42 || (z - 63) % 6 < 1.6) continue;
                        arkB(
                            s * (X - 0.02),
                            y,
                            z,
                            s * (X - 0.06),
                            y + 0.9,
                            z + 0.62,
                            q > 0.9 ? 0x9fd8ff : q > 0.6 ? 0xd09a4a : 0x6a4a22,
                            { glow: true }
                        );
                        if (q > 0.8)
                            ark.halo.push([
                                AK.x + s * (X - 0.4),
                                AK.y1 + y + 0.45,
                                z + 0.3,
                                3.2,
                                q > 0.9 ? [0.07, 0.11, 0.15] : [0.15, 0.1, 0.04],
                            ]);
                    }
                for (const y of [-4.6, 4.2, 11.6]) {
                    arkB(s * X, y - 0.18, 62.6, s * (X - 2.6), y, 92, 0x4a4843, S);
                    for (const k of [0.5, 1.0])
                        arkTube(s * (X - 2.55), y + k, 62.6, s * (X - 2.55), y + k, 92, 0.035, AKC.steel, 5);
                    for (let z = 63; z < 92; z += 2.9) {
                        arkTube(s * (X - 2.55), y, z, s * (X - 2.55), y + 1, z, 0.03, AKC.steel, 5);
                        arkB(s * (X - 2.4), y - 0.24, z + 1, s * (X - 1.9), y - 0.18, z + 1.5, 0xffe2a0, {
                            glow: true,
                        });
                        ark.halo.push([AK.x + s * (X - 2.15), AK.y1 + y - 0.4, z + 1.25, 2.4, [0.26, 0.19, 0.08]]);
                    }
                }
                for (const z of [68.6, 86.6])
                    for (const d of [-0.9, 0.9])
                        arkB(s * (X - 3.0), B, z + d - 0.08, s * (X - 2.8), T, z + d + 0.08, AKC.orD, S);
                for (let i = 0; i < 4; i++) {
                    let q = null;
                    for (let k = 0; k <= 10; k++) {
                        const u = k / 10,
                            p = [s * (3.6 + u * 20), 17 - Math.sin(u * 3.1416) * (3 + i * 1.1), 64 + i * 7.4 + u * 3];
                        if (q) arkTube(q[0], q[1], q[2], p[0], p[1], p[2], 0.05, 0x1c1b19, 5);
                        q = p;
                    }
                }
            }
        },
        lab: (g) => {
            ark.cars = [-1, 1].flatMap((s) =>
                [68.6, 86.6].map((z) => {
                    const m = new THREE.Group();
                    g.add(m);
                    m.position.set(AK.x + s * 20.2, AK.y1, z);
                    hqAdd(m, new THREE.BoxGeometry(1.8, 0.16, 1.7), hqMat({ color: 0x6e3412 }), 0, 0, 0);
                    hqAdd(m, new THREE.BoxGeometry(1.1, 0.9, 1.0), hqMat({ color: 0x4a4234 }), 0, 0.55, 0);
                    hqAdd(m, new THREE.BoxGeometry(1.6, 0.05, 0.12), hqMat({ color: 0xffe2a0 }), 0, 0.02, -0.88);
                    return m;
                })
            );
            hqLabel(g, 'ARKLINE INDUSTRIES', 6.2, 0.42, '#46443f', '#ffcf8a', AK.x, AK.y1 + 7.55, 91.39, Math.PI);
            hqLabel(g, '中央管理室', 2.4, 0.36, '#6e3412', '#ffe9c4', AK.x, AK.y1 + 6.45, 92.19, Math.PI);
            hqLabel(g, '← 昇降機', 1.6, 0.24, '#5a5751', '#ffcf8a', AK.x + 0, AK.y1 + 2.95, 62.51, 0);
            arkGate(g);
        },
    },
    {
        see: (z, x) => z > 84,
        lamps: () => {
            const L = [
                arkL(0, 6.6, 99, 1.25, 15, 'y'),
                arkL(0, 7.0, 109, 1.05, 14, 'y'),
                arkL(0, 7.2, 118, 0.8, 13, 'y'),
                arkL(-9.4, 6.9, 98.4, 0.85, 13, 'y'),
                arkL(9.4, 6.9, 98.4, 0.85, 13, 'y'),
                arkL(0, 1.7, 100.2, 0.55, 5.5, 'c'),
                arkL(-16.4, 3.9, 99, 0.7, 7, 'y'),
                arkL(16.4, 3.9, 99, 0.7, 7, 'y'),
                arkL(0, 6, 127, 1.15, 24, 'b'),
                arkL(-10, 5, 121, 0.7, 16, 'b'),
                arkL(10, 5, 121, 0.7, 16, 'b'),
            ];
            for (const z of [106.5, 110.5, 114.5])
                for (const s of [-1, 1]) L.push(arkL(s * 5.4, 1.9, z, 0.32, 3.6, 'r'));
            for (const s of [-1, 1])
                L.push(arkL(s * 16.6, 2.6, 96.7, 0.75, 7, 'y'), arkL(s * 16.6, 2.6, 101.4, 0.75, 7, 'y'));
            return L;
        },
        amb: [0.125, 0.11, 0.092],
        fn: () => {
            const S = { seg: 1.2 },
                W = AKC.wall,
                T = 10.5;
            arkFloor(-18.8, 93.4, 18.8, 104.6, 2.35);
            arkFloor(-7.2, 104.6, 7.2, 116.6, 2.4);
            arkFloor(-11, 116.6, 11, 119.8, 2.2);
            arkFloor(-9.9, 119.8, 9.9, 122.8, 2.2);
            arkFloor(-7.5, 122.8, 7.5, 126, 2.5);
            arkFloor(-2.6, 92.2, 2.6, 93.6, 1.3);
            for (const s of [-1, 1]) {
                arkB(s * 2.6, 0, 93.4, s * 19.2, T + 2, 93.9, W, S);
                arkB(s * 2.6, 0, 93.9, s * 3.2, 5.8, 94.15, AKC.or, S);
                const a = s * 18.8,
                    b = s * 19.4;
                arkB(a, 0, 93.4, b, T + 2, 97.9, W, S);
                arkB(a, 0, 100.1, b, T + 2, 105, W, S);
                arkB(a, 2.6, 97.9, b, s > 0 ? 4.4 : T + 2, 100.1, W, S);
                if (s > 0) arkB(a, 7.0, 97.9, b, T + 2, 100.1, W, S);
                arkB(s * 18.65, 0, 97.7, s * 20.7, 2.78, 97.9, AKC.or, S);
                arkB(s * 18.65, 0, 100.1, s * 20.7, 2.78, 100.3, AKC.or, S);
                arkB(s * 18.65, 2.6, 97.9, s * 20.7, 2.78, 100.1, AKC.or, S);
                arkB(s * 18.8, -0.3, 97.9, s * 20.7, 0, 100.1, AKC.floor, S);
                arkSconce(s * 18.8, 2.2, 96.7, -s, 0);
                arkSconce(s * 18.8, 2.2, 101.4, -s, 0);
                for (const z of [94.6, 103.6]) arkB(a, 0, z, s * 18.2, T + 1, z + 0.7, 0x55514a, S);
            }
            arkB(-2.6, 5.2, 93.4, 2.6, T + 2, 93.9, W, S);
            arkB(-3.2, 5.2, 93.9, 3.2, 5.8, 94.15, AKC.or, S);
            arkSheet(-20, 93, 20, 130, T + 1.5, 4.2, 1.9, 4.4, false, 0x6e6454);
            arkSheet(-21, 104, 21, 131, -5.8, 1.0, 2.2, 9.1, true, 0x5a5144);
            for (const s of [-1, 1]) {
                arkTruss([s * 7.6, 8.4, 94], [s * 7.6, 8.4, 124], 0.9, AKC.or);
                arkB(s * 7.2, -0.6, 104.6, s * 7.0, -0.02, 116.6, AKC.orD, S);
                arkB(s * 18.9, -0.42, 104.4, s * 7.2, -0.02, 104.6, AKC.orD, S);
            }
            for (const z of [96, 104, 112, 120]) arkTruss([-18, 9.3, z], [18, 9.3, z], 0.8, 0x4a4843);
            for (const [x, y, z, R] of [
                [0, 6.4, 99, 2.0],
                [0, 6.8, 109, 2.5],
                [0, 7.0, 118, 1.8],
                [-9.4, 6.9, 98.4, 1.4],
                [9.4, 6.9, 98.4, 1.4],
            ])
                arkRing(x, y, z, R);
            let n = 0;
            for (const z of [106.6, 110.5, 114.4])
                for (const s of [-1, 1]) {
                    arkDesk(s * 5.35, z, (s * Math.PI) / 2, 3.2, { s: n, b: [s] });
                    n += 3;
                    arkChair(s * 4.5, z + 0.3, (-s * Math.PI) / 2);
                    arkRail([
                        [s * 6.95, z - 1.95],
                        [s * 6.95, z + 1.95],
                    ]);
                }
            for (const [x, s] of [
                [-9.0, 5],
                [9.0, 2],
            ]) {
                arkDesk(x, 102.4, 0, 3.6, { s: s, b: [x < 0 ? -1 : 1] });
                arkChair(x + 0.6, 101.5, Math.PI);
                arkChair(x - 0.8, 101.4, Math.PI + 0.3);
            }
            for (const s of [-1, 1]) {
                arkRail([
                    [s * 18.6, 104.4],
                    [s * 16.25, 104.4],
                ]);
                arkRail([
                    [s * 14.55, 104.4],
                    [s * 6.95, 104.4],
                    [s * 6.95, 116.4],
                    [s * 10.8, 116.4],
                    [s * 10.8, 119.7],
                    [s * 9.7, 119.7],
                    [s * 9.7, 122.7],
                    [s * 7.3, 122.7],
                    [s * 7.3, 125.8],
                ]);
                arkDesk(s * 8.2, 118.4, s * 0.45, 2.8, { s: s < 0 ? 3 : 7, b: [s] });
            }
            for (const s of [-1, 1]) {
                arkRail([
                    [s * 2.2, 125.8],
                    [s * 7.3, 125.8],
                ]);
                arkB(s * 2.36, 0, 126.95, s * 2.64, 3.7, 127.45, AKC.or, S);
            }
            arkB(-2.64, 3.5, 126.95, 2.64, 3.78, 127.45, AKC.or, S);
            arkTable();
            arkDesk(0, 121.6, 0, 4.8, { s: 0, b: [-1, 1] });
            arkChair(0, 120.7, Math.PI);
            for (const s of [-1, 1]) {
                const x = s * 9.4;
                arkB(x - 4.1, 2.5, 93.9, x + 4.1, 5.4, 94.1, 0x1c1b19, S);
                for (const e of [-1, 1])
                    for (let i = 0; i < 2; i++) {
                        const c = AK.x + x + e * 3.22,
                            y0 = AK.y1 + 2.66 + i * 1.31;
                        arkPane(
                            [
                                [c - 0.78, y0, 94.13],
                                [c + 0.78, y0, 94.13],
                                [c + 0.78, y0 + 1.2, 94.13],
                                [c - 0.78, y0 + 1.2, 94.13],
                            ],
                            (s < 0 ? [2, 0, 7, 1] : [3, 4, 5, 6])[e + 1 + i]
                        );
                    }
                arkB(x - 4.2, 2.36, 93.9, x + 4.2, 2.5, 94.2, AKC.or, S);
                arkB(x - 4.2, 5.4, 93.9, x + 4.2, 5.54, 94.2, AKC.or, S);
            }
            const cz = 110,
                R = 17.4,
                P = (a, y, r) => [AK.x + Math.sin(a) * (r || R), AK.y1 + y, cz + Math.cos(a) * (r || R)],
                M = 1.32,
                N = 18,
                K = (y) => R - Math.max(0, y - 5) * 0.55;
            for (let i = 0; i <= N; i++) {
                const a = -M + (2 * M * i) / N,
                    w = i % 3 ? 0.1 : 0.3;
                for (let j = 0; j < 5; j++) {
                    const y = -2.6 + j * 3.1;
                    if (i === 9 && j < 2) continue;
                    hgrBeam(P(a, y, K(y)), P(a, y + 3.1, K(y + 3.1)), w, w, i % 3 ? 0x3a3833 : 0x55514a);
                }
                if (i < N) {
                    const b = -M + (2 * M * (i + 1)) / N;
                    for (let j = 0; j < 9; j++) {
                        const y = -2.6 + j * 1.55,
                            t = j % 2 ? 0.08 : 0.18;
                        if ((i === 8 || i === 9) && (j === 2 || j === 3)) continue;
                        hgrBeam(P(a, y, K(y)), P(b, y, K(y)), t, t, j % 2 ? 0x3a3833 : 0x55514a);
                    }
                    dpQ(P(a, -5.5), P(b, -5.5), P(b, -2.5), P(a, -2.5), [AK.x, AK.y1 - 4, 110], 0x4a4843);
                    if (i % 2 === 0 && i !== 8) hgrBeam(P(a, 0.5, K(0.5)), P(b, 2.05, K(2.05)), 0.05, 0.05, 0x3a3833);
                }
            }
            for (const s of [-1, 1]) arkB(s * 16.6, -5.5, 104.4, s * 19.4, T + 2, 114.6, 0x55514a, S);
            for (const [x, z] of [
                [-5, 125],
                [5, 125],
                [0, 126],
            ])
                ark.halo.push([AK.x + x, AK.y1 + 5, z, 16, [0.05, 0.09, 0.14]]);
        },
        lab: (g) => {
            arkTableLab(g);
            hqLabel(g, '観測室', 1.5, 0.26, '#6e3412', '#ffe9c4', AK.x - 18.64, AK.y1 + 2.96, 99, Math.PI / 2);
            hqLabel(g, '執務室', 1.5, 0.26, '#6e3412', '#ffe9c4', AK.x + 18.64, AK.y1 + 2.96, 99, -Math.PI / 2);
            hqLabel(g, '本番は、一度も来なくていい。', 5.2, 0.42, '#8a8276', '#1c1b19', AK.x, AK.y1 + 6.5, 93.92, 0);
        },
    },
    {
        see: (z, x) => z > 93 && z < 128 && x < AK.x - 6,
        lamps: () => [
            arkL(-27, 4.0, 99.5, 1.05, 12, 'y'),
            arkL(-36, 4.0, 99.5, 1.05, 12, 'y'),
            arkL(-27, 4.0, 108.5, 0.95, 12, 'y'),
            arkL(-36, 4.0, 108.5, 0.95, 12, 'y'),
            arkL(-42, 1.7, 100, 0.45, 5, 'r'),
            arkL(-42, 1.7, 108, 0.45, 5, 'r'),
            arkL(-52, 5, 98, 4.0, 38, 'y'),
            arkL(-58, -3, 111, 3.4, 34, 'r'),
            arkL(-50, 4, 106, 2.2, 34, 'w'),
        ],
        amb: [0.13, 0.11, 0.08],
        fn: () => {
            const S = { seg: 0.9 },
                W = AKC.wall,
                H = 5.6,
                x0 = -44.2,
                x1 = -20.6,
                a = 94.2,
                b = 113.8;
            arkFloor(x0, a, x1, b, 2.36);
            arkB(x0, H, a, x1, H + 0.2, b, 0x3a3833, S);
            arkB(x0, 0, a - 0.3, x1, H, a, W, S);
            arkB(x0, 0, b, x1, H, b + 0.3, W, S);
            arkB(x1, 0, a, x1 + 0.3, H, 97.9, W, S);
            arkB(x1, 0, 100.1, x1 + 0.3, H, b, W, S);
            arkB(x1, 2.6, 97.9, x1 + 0.3, H, 100.1, W, S);
            const w = x0,
                V = [
                    [95.6, 103.0],
                    [105.0, 112.4],
                ];
            arkB(w - 0.4, 0, a, w, 1.75, b, W, S);
            arkB(w - 0.4, 4.7, a, w, H, b, W, S);
            for (const [p, q] of [
                [a, 95.6],
                [103.0, 105.0],
                [112.4, b],
            ])
                arkB(w - 0.4, 1.75, p, w, 4.7, q, W, S);
            for (const [p, q] of V) {
                for (const y of [1.62, 4.7]) arkB(w - 0.45, y, p - 0.18, w + 0.16, y + 0.18, q + 0.18, AKC.or, S);
                for (const z of [p - 0.18, q]) arkB(w - 0.45, 1.62, z, w + 0.16, 4.88, z + 0.18, AKC.or, S);
                for (let i = 1; i < 4; i++) {
                    const z = p + ((q - p) * i) / 4;
                    arkB(w - 0.3, 1.8, z - 0.05, w + 0.06, 4.7, z + 0.05, AKC.orD, S);
                }
                arkB(w - 0.25, 3.6, p, w + 0.02, 3.68, q, AKC.orD, S);
            }
            arkSheet(-74, 84, -44.6, 124, -9, 5, 2.6, 1.1, true, 0x6a5c48);
            arkSheet(-74, 84, -44.6, 124, 13, 7, 2.6, 6.1, false, 0x6a5c48);
            for (let i = 0; i < 16; i++)
                for (let j = 0; j < 9; j++) {
                    const P = (u, v) => {
                        const t = (u / 16) * Math.PI,
                            n = arkNoise(u * 0.7, v * 0.7, 12) * 4;
                        return [AK.x - 44.6 - Math.sin(t) * (27 + n), AK.y1 - 10 + v * 2.7, 84 + (40 * u) / 16];
                    };
                    arkQ(
                        P(i, j),
                        P(i + 1, j),
                        P(i + 1, j + 1),
                        P(i, j + 1),
                        [AK.x - 44, AK.y1 + 2, 104],
                        0x766851,
                        1.6
                    );
                }
            arkTruss([-56, -9, 101], [-56, 9, 101], 2.2, AKC.or);
            arkTruss([-56, 7.4, 101], [-49, 7.4, 101], 1.2, AKC.or);
            arkTube(-49.4, 7, 101, -49.4, -2, 101, 0.05, 0x1c1b19, 5);
            arkB(-50.4, -3.2, 100, -48.4, -2, 102, AKC.orD, S);
            for (const [x, y, z, s, c] of [
                [-54, 6, 97, 6, [0.5, 0.36, 0.14]],
                [-62, -4, 111, 12, [0.36, 0.12, 0.05]],
                [-66, 3, 92, 9, [0.24, 0.16, 0.06]],
                [-56, 9, 101, 3.5, [0.8, 0.2, 0.1]],
            ])
                ark.halo.push([AK.x + x, AK.y1 + y, z, s, c]);
            for (const [p, k] of [
                [97.4, 0],
                [101.0, 3],
                [106.8, 6],
                [110.4, 1],
            ]) {
                arkDesk(-42.7, p, -Math.PI / 2, 3.4, { s: k, b: [k % 2 ? 1 : -1] });
                arkChair(-41.7, p + 0.3, Math.PI / 2);
            }
            for (const z of [97, 104, 111]) arkTruss([x0, 4.95, z], [x1, 4.95, z], 0.6, AKC.or);
            for (const [x, z] of [
                [-27, 99.5],
                [-36, 99.5],
                [-27, 108.5],
                [-36, 108.5],
            ])
                arkRing(x, 3.7, z, 0.95);
            arkLocker(-31.0, 94.75 + 0.05, Math.PI, 7);
            arkShelf(-23.4, 113.1, 0, 2.4);
            arkLocker(-38.4, 113.2, 0, 5);
            {
                const y = 1.25,
                    r = 0.85;
                dpTube([AK.x - 33.4, AK.y1 + y, 112.4], [AK.x - 28.0, AK.y1 + y, 112.4], r, r, AKC.or, 20);
                for (const x of [-33.4, -28.0])
                    dpTube(
                        [AK.x + x, AK.y1 + y, 112.4],
                        [AK.x + x + (x < -30 ? -0.4 : 0.4), AK.y1 + y, 112.4],
                        r,
                        r * 0.45,
                        AKC.or,
                        20
                    );
                for (const x of [-32.6, -30.7, -28.8]) {
                    dpTube(
                        [AK.x + x, AK.y1 + y, 112.4],
                        [AK.x + x + 0.14, AK.y1 + y, 112.4],
                        r + 0.04,
                        r + 0.04,
                        0x2b2a27,
                        20
                    );
                }
                for (const x of [-32.2, -29.4]) arkB(x, 0, 111.8, x + 0.3, 0.7, 113.0, 0x2b2a27);
                arkTube(-30.7, y + r, 112.4, -30.7, 5.6, 112.4, 0.07, AKC.steel, 8);
                ark.obs.push([-34, 111.4, -27.4, 113.8]);
            }
            for (const [x, z, c] of [
                [-24.6, 110.9, AKC.orD],
                [-21.6, 111.6, 0x4a4f45],
                [-21.7, 102.2, AKC.orD],
            ]) {
                dpTube([AK.x + x, AK.y1, z], [AK.x + x, AK.y1 + 0.9, z], 0.3, 0.3, c, 14);
                for (const y of [0.28, 0.6])
                    dpTube([AK.x + x, AK.y1 + y, z], [AK.x + x, AK.y1 + y + 0.03, z], 0.32, 0.32, 0x2b2a27, 14);
                ark.obs.push([x - 0.32, z - 0.32, x + 0.32, z + 0.32]);
            }
            for (const [x, z, nx, nz] of [
                [-20.6, 96.6, -1, 0],
                [-20.6, 102.0, -1, 0],
                [-20.6, 108, -1, 0],
                [-40.6, 94.2, 0, 1],
                [-28.6, 94.2, 0, 1],
                [-24, 94.2, 0, 1],
                [-40, 113.8, 0, -1],
                [-26, 113.8, 0, -1],
            ])
                arkSconce(x, 2.4, z, nx, nz);
            dpTube([AK.x - 31.5, AK.y1, 104], [AK.x - 31.5, AK.y1 + 0.78, 104], 0.5, 0.62, 0x2b2a27, 20);
            dpTube([AK.x - 31.5, AK.y1 + 0.78, 104], [AK.x - 31.5, AK.y1 + 0.88, 104], 1.35, 1.35, AKC.or, 28);
            dpTube([AK.x - 31.5, AK.y1 + 0.88, 104], [AK.x - 31.5, AK.y1 + 0.9, 104], 1.24, 1.24, 0x15262e, 28);
            ark.obs.push([-32.75, 102.75, -30.25, 105.25]);
        },
        lab: (g) => arkHolo(g),
    },
    {
        see: (z, x) => z > 93 && z < 128 && x > AK.x + 6,
        lamps: () => {
            const L = [arkL(41.6, 1.5, 99.4, 0.55, 5, 'y'), arkL(41.6, 1.5, 108.6, 0.55, 5, 'y')];
            for (const [x, z] of [
                [23.4, 101.6],
                [29, 102.3],
                [35.6, 102.3],
                [39.2, 104],
            ])
                L.push(arkL(x, 1.8, z, 0.6, 4.5, 'y'));
            for (const [x, z] of [
                [26, 98.5],
                [32, 98.5],
                [38, 98.5],
                [26, 109],
                [32, 109],
                [38, 109],
            ])
                L.push(arkL(x, 2.5, z, 1.25, 8.5, 'y', 1));
            for (const x of [23, 29, 35]) for (const z of [95.4, 112.6]) L.push(arkL(x, 1.9, z, 0.7, 5.5, 'y'));
            return L;
        },
        amb: [0.24, 0.185, 0.115],
        fn: () => {
            const S = 0.8,
                W = 0x9a8c74,
                H = 3.4,
                x0 = 20.7,
                x1 = 43.6,
                a = 94.2,
                b = 113.8,
                k = 1.0,
                O = [AK.x + 32, AK.y1 + 1.6, 104],
                P = (x, y, z) => [AK.x + x, AK.y1 + y, z];
            arkFloor(x0, a, x1, b, 1.9);
            arkQ(P(x0, 0, a), P(x1, 0, a), P(x1 - k, H, a + k), P(x0 + k, H, a + k), O, W, S);
            arkQ(P(x0, 0, b), P(x1, 0, b), P(x1 - k, H, b - k), P(x0 + k, H, b - k), O, W, S);
            arkQ(P(x1, 0, a), P(x1, 0, b), P(x1 - k, H, b - k), P(x1 - k, H, a + k), O, W, S);
            const h = 2.6,
                e = (k * h) / H;
            arkQ(P(x0, 0, a), P(x0, 0, 97.9), P(x0 + e, h, 97.9), P(x0 + e, h, a + e), O, W, S);
            arkQ(P(x0, 0, 100.1), P(x0, 0, b), P(x0 + e, h, b - e), P(x0 + e, h, 100.1), O, W, S);
            arkQ(P(x0 + e, h, a + e), P(x0 + e, h, b - e), P(x0 + k, H, b - k), P(x0 + k, H, a + k), O, W, S);
            for (const z of [97.9, 100.1]) arkB(x0 - 0.1, 0, z - 0.12, x0 + e + 0.1, h + 0.14, z + 0.12, AKC.or);
            arkB(x0 - 0.1, h, 97.9, x0 + e + 0.1, h + 0.14, 100.1, AKC.or);
            for (const z of [a + 0.02, b - 0.02]) {
                const s = z < 104 ? 1 : -1;
                for (let x = 24; x < 43; x += 4.6)
                    hgrBeam(P(x, 0, z + s * 0.06), P(x, H, z + s * (k + 0.06)), 0.42, 0.22, AKC.orD);
            }
            for (let z = 97; z < 113; z += 4.7)
                hgrBeam(P(x1 - 0.06, 0, z), P(x1 - k - 0.06, H, z), 0.42, 0.22, AKC.orD);
            for (let x = x0 + k; x < x1 - k - 0.1; x += 2.09)
                for (let z = a + k; z < b - k - 0.1; z += 2.2) {
                    arkB(x + 0.05, H - 0.03, z + 0.05, x + 2.04, H + 0.1, z + 2.15, 0x3b372f, { seg: 1.1 });
                }
            arkB(x0, H + 0.06, a, x1, H + 0.16, b, 0x14130f);
            for (const [x, z] of [
                [26, 98.5],
                [32, 98.5],
                [38, 98.5],
                [26, 109],
                [32, 109],
                [38, 109],
            ]) {
                arkLamp(x, 2.42, z, H);
            }
            arkB(22.6, 0, 96.4, 42.2, 0.006, 111.6, 0x5a2f20, { seg: 0.9, skip: 'y-' });
            arkB(23.0, 0.004, 96.8, 41.8, 0.009, 111.2, 0x3a4238, { seg: 0.9, skip: 'y-' });
            for (let i = 0; i < 5; i++) {
                const z = 98.2 + i * 2.9,
                    X = 43.0,
                    k = 0.294;
                arkQ(
                    P(X - 0.82 * k - 0.04, 0.82, z - 1.3),
                    P(X - 0.82 * k - 0.04, 0.82, z + 1.3),
                    P(X - 2.5 * k - 0.04, 2.5, z + 1.3),
                    P(X - 2.5 * k - 0.04, 2.5, z - 1.3),
                    O,
                    0x14130f
                );
                arkPane(
                    [
                        P(X - 0.9 * k - 0.07, 0.9, z - 1.22),
                        P(X - 0.9 * k - 0.07, 0.9, z + 1.22),
                        P(X - 2.42 * k - 0.07, 2.42, z + 1.22),
                        P(X - 2.42 * k - 0.07, 2.42, z - 1.22),
                    ],
                    [6, 2, 0, 3, 7][i]
                );
            }
            arkFiles(29.6, 113.0, 0, 4.6);
            arkFiles(27.4, 95.05, Math.PI, 0.01 + 3.6);
            for (const [x, z] of [
                [23.4, 101.6],
                [29, 102.3],
                [35.6, 102.3],
                [39.2, 104],
            ]) {
                arkTube(x, 0, z, x, 1.7, z, 0.022, 0x2b2a27, 6);
                dpTube(P(x, 0, z), P(x, 0.04, z), 0.17, 0.15, 0x2b2a27, 14);
                dpTube(P(x, 1.62, z), P(x, 1.92, z), 0.2, 0.13, 0xffdf9a, 14, true);
                ark.halo.push([AK.x + x, AK.y1 + 1.76, z, 1.9, [0.42, 0.32, 0.14]]);
                ark.obs.push([x - 0.15, z - 0.15, x + 0.15, z + 0.15]);
            }
            for (const [x, y] of [[33.2, 0]]) {
                arkB(x - 1.9, 0.06, 103.0, x + 1.9, 0.62, 103.7, 0x4a3522, { seg: 0.6 });
                arkB(x - 1.96, 0.62, 102.94, x + 1.96, 0.66, 103.76, AKC.wood, { seg: 0.6 });
                ark.obs.push([x - 1.96, 102.94, x + 1.96, 103.76]);
                for (let i = 0; i < 6; i++) {
                    const q = x - 1.6 + i * 0.64;
                    dpTube(P(q, 0.66, 103.35), P(q, 0.86, 103.35), 0.13, 0.16, 0x7a4a2c, 10);
                    for (let j = 0; j < 9; j++) {
                        const a = j * 0.7 + i;
                        hgrBeam(
                            P(q, 0.84, 103.35),
                            P(q + Math.sin(a) * 0.24, 1.16 + (j % 3) * 0.12, 103.35 + Math.cos(a) * 0.22),
                            0.07,
                            0.015,
                            j % 2 ? 0x3f7a45 : 0x2f6238
                        );
                    }
                }
            }
            const top = (x, z, r, rz) => {
                for (let i = 0, n = 28; i < n; i++) {
                    const p = (q, f, y) => P(x + Math.sin(q) * r * f, y, z + Math.cos(q) * (rz || r) * f),
                        A = (i / n) * 6.2832,
                        B = ((i + 1) / n) * 6.2832;
                    arkQ(p(A, 1, 0.76), p(B, 1, 0.76), P(x, 0.76, z), P(x, 0.76, z), P(x, 9, z), AKC.wood);
                    dpQ(p(A, 1, 0.7), p(B, 1, 0.7), p(B, 1, 0.76), p(A, 1, 0.76), P(x, 0.73, z), 0x4a3522);
                }
                dpTube(P(x, 0, z), P(x, 0.7, z), 0.09, 0.07, 0x2b2a27, 10);
                dpTube(P(x, 0, z), P(x, 0.04, z), 0.36, 0.3, 0x2b2a27, 16);
                ark.obs.push([x - r * 0.86, z - (rz || r) * 0.86, x + r * 0.86, z + (rz || r) * 0.86]);
            };
            top(26, 98.5, 0.95);
            top(32, 98.5, 0.95);
            top(25.6, 105, 0.8);
            arkChair(24.3, 105.2, -Math.PI / 2, true);
            arkChair(26.9, 104.8, Math.PI / 2, true);
            top(32, 108.8, 2.6, 1.15);
            for (const [x, z] of [
                [26, 98.5],
                [32, 98.5],
            ])
                for (let i = 0; i < 3; i++) {
                    const q = (i / 3) * 6.283 + 0.5;
                    arkChair(x + Math.sin(q) * 1.5, z + Math.cos(q) * 1.5, q, true);
                }
            for (const x of [30.2, 32, 33.8]) {
                arkChair(x, 107.1, Math.PI, true);
                arkChair(x, 110.5, 0, true);
            }
            for (const [x, z] of [
                [31.2, 108.4],
                [33.1, 109.2],
                [32.2, 108.9],
            ]) {
                arkB(x, 0.762, z, x + 0.22, 0.768, z + 0.31, 0xe8e2d0);
            }
            dpTube(P(26.3, 0.76, 98.3), P(26.3, 0.86, 98.3), 0.035, 0.04, 0xd8d2c2, 10);
            dpTube(P(31.7, 0.76, 98.8), P(31.7, 0.86, 98.8), 0.035, 0.04, 0xa8521e, 10);
            for (const [z, s] of [
                [99.4, 2],
                [108.6, 5],
            ])
                arkPut(40.4, z, Math.PI / 2, () => {
                    hgrBox(-1.3, 0.72, -0.45, 1.3, 0.78, 0.45, AKC.wood, { seg: 0.6 });
                    for (const x of [-1.25, 0.75]) {
                        hgrBox(x, 0, -0.4, x + 0.5, 0.72, 0.4, 0x4a3522, { seg: 0.6 });
                        for (let i = 0; i < 3; i++) {
                            hgrBox(x + 0.04, 0.06 + i * 0.22, 0.4, x + 0.46, 0.25 + i * 0.22, 0.415, 0x5e4430);
                            hgrBox(x + 0.18, 0.15 + i * 0.22, 0.415, x + 0.32, 0.17 + i * 0.22, 0.43, 0xb9a06a);
                        }
                    }
                    hgrBox(-0.45, 1.0, -0.16, 0.45, 1.5, -0.1, 0x24231f);
                    hgrBox(-0.05, 0.78, -0.2, 0.05, 1.05, -0.14, 0x24231f);
                    hgrBox(-0.2, 0.78, -0.3, 0.2, 0.8, 0, 0x24231f);
                    arkPane(
                        [
                            [-0.41, 1.04, -0.095],
                            [0.41, 1.04, -0.095],
                            [0.41, 1.46, -0.095],
                            [-0.41, 1.46, -0.095],
                        ].map(hgr.xf),
                        s
                    );
                    hgrBox(-0.35, 0.78, 0.1, 0.3, 0.8, 0.28, 0x24231f);
                    dpTube([0.95, 0.78, 0], [0.95, 0.81, 0], 0.11, 0.1, 0x2b2a27, 12);
                    dpTube([0.95, 0.8, 0], [0.85, 1.22, 0], 0.012, 0.012, 0xb9a06a, 6);
                    dpTube([0.82, 1.14, 0], [0.86, 1.28, 0], 0.13, 0.05, 0xffe9a0, 14, true);
                    const q = hgr.xf([0.8, 1.12, 0]);
                    ark.halo.push([q[0], q[1], q[2], 1.6, [0.5, 0.38, 0.15]]);
                });
            for (const z of [99.4, 108.6]) {
                ark.obs.push([39.9, z - 1.32, 40.9, z + 1.32]);
                arkChair(41.6, z, (Math.PI / 2) * 0 + Math.PI / 2, true);
            }
            for (const [x, z, nz] of [
                [23.0, 94.45, 1],
                [28.9, 94.45, 1],
                [35.0, 94.45, 1],
                [28.9, 113.55, -1],
                [35.0, 113.55, -1],
            ])
                arkSconce(x, 1.9, z + nz * 0.32, 0, nz);
            arkPut(36.5, 112.55, 0, () => {
                for (let i = 0; i < 5; i++) {
                    hgrBox(i * 0.92, 0, 0, i * 0.92 + 0.9, 1.25, 0.5, 0x4c4a45, { seg: 0.6 });
                    for (let j = 0; j < 3; j++) {
                        hgrBox(i * 0.92 + 0.04, 0.06 + j * 0.4, -0.015, i * 0.92 + 0.86, 0.42 + j * 0.4, 0, 0x5d5a53);
                        hgrBox(
                            i * 0.92 + 0.33,
                            0.24 + j * 0.4,
                            -0.03,
                            i * 0.92 + 0.57,
                            0.27 + j * 0.4,
                            -0.015,
                            0xb9a06a
                        );
                    }
                }
            });
            ark.obs.push([36.4, 112.4, 41.2, 113.8]);
            arkPut(23.2, 111.6, 0, () => {
                for (let i = 0; i < 3; i++) {
                    hgrBox(i * 0.8, 0.18, 0, i * 0.8 + 0.78, 0.44, 0.8, AKC.cloth);
                    hgrBox(i * 0.8, 0.44, 0.6, i * 0.8 + 0.78, 0.92, 0.82, AKC.cloth);
                }
                for (const x of [-0.14, 2.4]) hgrBox(x, 0, 0, x + 0.14, 0.62, 0.82, AKC.wood);
            });
            ark.obs.push([23.0, 111.6, 25.8, 113.8]);
        },
        lab: (g) => {
            for (const [t, x, z, r, c] of [['わたしたちは、備える側の会社です。', 32, 94.98, 0, '#2b261d']]) {
                const m = hqLabel(g, t, 4.6, 0.36, '#9a8c74', c, AK.x + x, AK.y1 + 2.72, z + 0.05, r);
                m.rotation.x = 0.286;
            }
        },
    },
];
