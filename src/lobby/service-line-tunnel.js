const TRN_MOD = {
    plain: {
        lamps: () => [arkL(1.9, 2.2, 10, 0.75, 9, 'f')],
        amb: [0.03, 0.036, 0.046],
        fn: () => {
            trnBore(TC.con, 0xffffff);
            for (const z of [0.3, 5.3, 10.3, 15.3]) trnRib(z, 0.34, TC.conD);
            arkB(2.22, 2.0, 9.2, 2.34, 2.24, 10.8, TC.ironD);
            arkB(2.19, 2.05, 9.25, 2.22, 2.19, 10.75, TC.tube, { glow: true });
            for (const d of [9.4, 10, 10.6]) ark.halo.push([2.1, 2.12, d, 1.8, [0.16, 0.25, 0.34]]);
            arkB(2.25, 1.2, 3.0, 2.35, 1.7, 3.5, 0x4d565f);
            arkB(-2.35, 0.6, 12.5, -2.2, 1.5, 13.3, 0x4d565f);
            arkB(-2.22, 1.56, 12.8, -2.2, 1.64, 13.0, 0xff5a2a, { glow: true });
        },
    },
    steel: {
        lamps: () => [arkL(0, 3.2, 5, 0.45, 7, 'g'), arkL(0, 3.2, 15, 0.45, 7, 'g'), arkL(-1.9, 0.2, 10, 0.55, 6, 'r')],
        amb: [0.034, 0.044, 0.048],
        fn: () => {
            trnBore(0x59636d, 0);
            for (let z = 1.25; z < 20; z += 2.5) trnRib(z, 0.14, 0x3b424b);
            for (const z of [5, 15]) {
                for (const s of [-1, 1]) {
                    arkB(s * 2.22, -0.9, z - 0.05, s * 2.27, 2.55, z + 0.05, 0x8affde, { glow: true });
                    hgrBeam([s * 2.24, 2.55, z], [s * 1.44, 3.62, z], 0.05, 0.1, 0x8affde, true);
                    for (const y of [0, 1.4]) ark.halo.push([s * 2.1, y, z, 1.5, [0.06, 0.2, 0.16]]);
                }
                arkB(-1.44, 3.6, z - 0.05, 1.44, 3.64, z + 0.05, 0x8affde, { glow: true });
                ark.halo.push([0, 3.5, z, 2.2, [0.08, 0.26, 0.2]]);
            }
            arkB(-2.34, 0.1, 9.9, -2.2, 0.3, 10.1, 0xff3a22, { glow: true });
            ark.halo.push([-2.1, 0.2, 10, 1.3, [0.46, 0.05, 0.03]]);
        },
    },
    wide: {
        lamps: () => [
            arkL(-4.6, 4.8, 10, 0.95, 13, 'a'),
            arkL(1.9, 2.6, 2, 0.4, 7, 'f'),
            arkL(-11.6, 3.0, 4, 0.4, 8, 'a'),
        ],
        amb: [0.034, 0.034, 0.04],
        fn: () => {
            const S = { seg: 1.6 },
                L = 20,
                H = 6.2;
            arkB(-13.4, -1.5, 0, 2.5, -1.24, L, 0x3f444a, { seg: 1.6, skip: 'y-' });
            arkB(2.35, -1.25, 0, 2.55, H, L, TC.con, S);
            arkB(-13.6, -1.25, 0, -13.4, H, L, TC.con, S);
            arkB(-13.4, H, 0, 2.5, H + 0.2, L, TC.conD, S);
            for (const x of [0, -5.0, -9.6]) trnRails(0, L, x, -1.24);
            for (const z of [2.5, 7.5, 12.5, 17.5]) {
                for (const x of [-2.55, -7.3]) {
                    arkB(x - 0.24, -1.24, z - 0.24, x + 0.24, H, z + 0.24, TC.con, S);
                    arkB(x - 0.26, 0.2, z - 0.26, x + 0.26, 0.5, z + 0.26, TC.yel);
                }
                arkB(-13.4, H - 0.6, z - 0.2, 2.4, H, z + 0.2, TC.conD, S);
            }
            arkTube(1.9, 3.4, 0, 1.9, 3.4, L, 0.12, 0x4a525b, 7);
            arkTube(1.95, 3.8, 0, 1.95, 3.8, L, 0.07, TC.or, 6);
            arkB(-4.9, 5.0, 9.6, -4.3, 5.2, 10.4, TC.ironD);
            arkB(-4.8, 4.96, 9.7, -4.4, 5.0, 10.3, 0xffcf8a, { glow: true });
            ark.halo.push([-4.6, 4.9, 10, 3.0, [0.42, 0.24, 0.09]]);
            arkB(2.3, 2.5, 1.6, 2.36, 2.62, 2.4, TC.tube, { glow: true });
            ark.halo.push([2.2, 2.55, 2, 1.3, [0.14, 0.22, 0.3]]);
            arkB(-10.9, -0.5, 1.4, -8.3, -0.2, 9.0, TC.ironD, S);
            arkB(-10.8, -0.2, 1.6, -8.4, 2.3, 4.9, 0x5b4630, S);
            arkB(-10.8, -0.2, 5.3, -8.4, 2.3, 8.8, 0x38505e, S);
            for (const z of [2.4, 8.0])
                for (const s of [-10.3, -9.0]) arkTube(s, -0.8, z, s + 0.14, -0.8, z, 0.36, 0x23282d, 10);
        },
    },
    bridge: {
        lamps: () => [arkL(1.9, 2.0, 10, 0.6, 8, 'a'), arkL(-1.9, 2.0, 0, 0.35, 7, 'f')],
        amb: [0.04, 0.048, 0.062],
        fn: () => {
            const S = { seg: 1.6 };
            arkB(-2.3, -1.5, 0, 2.3, -1.24, 20, TC.iron, S);
            trnRails(0, 20, 0, -1.24);
            for (const s of [-1, 1]) {
                arkB(s * 2.2, -2.2, 0, s * 2.45, -1.1, 20, 0x4a3a30, S);
                for (const y of [-0.55, 0.02]) arkTube(s * 2.3, y, 0, s * 2.3, y, 20, 0.03, TC.steel, 5);
                for (let z = 1; z < 20; z += 2) arkB(s * 2.27, -1.2, z - 0.03, s * 2.33, 0.05, z + 0.03, TC.steel);
                for (let z = 0; z < 20; z += 5)
                    (hgrBeam([s * 2.3, -2.2, z], [s * 2.3, -6.4, z + 2.5], 0.18, 0.14, TC.iron),
                        hgrBeam([s * 2.3, -6.4, z + 2.5], [s * 2.3, -2.2, z + 5], 0.18, 0.14, TC.iron));
                arkB(s * 2.2, -6.6, 0, s * 2.45, -6.3, 20, TC.iron, S);
            }
            arkB(2.28, -1.2, 9.95, 2.38, 2.2, 10.05, TC.iron);
            arkB(1.9, 2.14, 9.9, 2.38, 2.24, 10.1, TC.iron);
            arkB(1.9, 2.1, 9.92, 2.2, 2.14, 10.08, 0xffcf8a, { glow: true });
            ark.halo.push([2.05, 2.05, 10, 1.8, [0.5, 0.29, 0.1]]);
        },
    },
};

function trnBore(c) {
    arkB(-2.4, -1.5, 0, 2.4, -1.24, 20, 0x3f444a, { seg: 1.2, skip: 'y-' });
    trnRails(0, 20, 0, -1.24);
    const q = (a, b, col) =>
        arkQ([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], 20], [a[0], a[1], 20], [0, 1, 10], col, 1.2);
    for (const s of [-1, 1]) {
        q([s * 2.35, -1.25], [s * 2.35, 2.6], c);
        q([s * 2.35, 2.6], [s * 1.5, 3.72], c);
        for (const [y, r, k] of [
            [1.3, 0.05, 0x2b3036],
            [1.48, 0.07, s > 0 ? TC.or : 0x4a525b],
            [1.7, 0.05, 0x2b3036],
        ])
            arkTube(s * 2.24, y, 0, s * 2.24, y, 20, r, k, 6);
    }
    q([-1.5, 3.72], [1.5, 3.72], c);
}

function trnRib(z, w, c) {
    const a = z - w / 2,
        b = z + w / 2;
    for (const s of [-1, 1]) {
        arkB(s * 2.12, -1.24, a, s * 2.35, 2.55, b, c, { seg: 1.2 });
        hgrBeam([s * 2.25, 2.5, z], [s * 1.42, 3.62, z], w, 0.2, c);
    }
    arkB(-1.5, 3.5, a, 1.5, 3.72, b, c, { seg: 1.2 });
}

function trnModOf(k) {
    const W = ST.wide,
        C = ST.cav;
    return k >= W[0] && k < W[1]
        ? 'wide'
        : k >= C[0] && k < C[1]
          ? 'bridge'
          : k >= ST.blast && k < W[0]
            ? 'steel'
            : 'plain';
}

function trnHole(z, x0, x1, y0, y1, c) {
    const S = { seg: 3 },
        d = 0.6;
    arkB(2.3, y0, z, x1, y1, z + d, c, S);
    arkB(x0, y0, z, -2.3, y1, z + d, c, S);
    arkB(-2.3, 3.7, z, 2.3, y1, z + d, c, S);
    arkB(-2.3, y0, z, 2.3, -1.45, z + d, c, S);
    for (const s of [-1, 1]) {
        arkB(s * 2.3, -1.2, z - 0.1, s * 2.55, 3.95, z + d + 0.1, TC.or);
    }
    arkB(-2.55, 3.7, z - 0.1, 2.55, 3.95, z + d + 0.1, TC.or);
}
const TRN_PIECE = {
    blast: {
        k: () => ST.blast,
        lamps: () => [
            arkL(-2.2, 3.2, -2.5, 0.8, 8, 'a'),
            arkL(2.2, 3.2, -2.5, 0.8, 8, 'a'),
            arkL(0, 3, 4, 0.6, 8, 'r'),
        ],
        amb: [0.05, 0.05, 0.06],
        fn: () => {
            for (const s of [-1, 1]) {
                arkB(s * 2.05, -1.24, -1.1, s * 2.6, 3.9, -0.55, TC.iron, { seg: 1 });
                arkB(s * 2.05, -1.24, 0.55, s * 2.6, 3.9, 1.1, TC.iron, { seg: 1 });
                for (let i = 0; i < 9; i++)
                    arkB(s * 2.04, -1.2 + i * 0.5, -1.14, s * 2.3, -0.95 + i * 0.5, -1.08, i % 2 ? 0x16191d : TC.yel);
                arkB(s * 1.72, 3.0, -1.25, s * 2.0, 3.25, -1.1, 0xff5a1e, { glow: true });
                ark.halo.push(
                    [s * 1.86, 3.12, -1.35, 2.4, [0.8, 0.24, 0.05]],
                    [s * 1.86, 3.12, 1.35, 2.0, [0.6, 0.16, 0.04]]
                );
            }
            arkB(-2.1, 3.25, -1.1, 2.1, 3.9, 1.1, TC.iron, { seg: 1 });
        },
    },
    wcap: {
        k: () => ST.wide[0],
        lamps: () => [arkL(-4, 4, 6, 0.8, 14, 'a'), arkL(-4, 4, (ST.wide[1] - ST.wide[0]) * 20 - 6, 0.8, 14, 'a')],
        amb: [0.035, 0.036, 0.042],
        fn: () => {
            trnHole(0, -13.6, 2.6, -1.3, 6.3, TC.con);
            trnHole((ST.wide[1] - ST.wide[0]) * 20 - 0.6, -13.6, 2.6, -1.3, 6.3, TC.con);
        },
    },
    cave: {
        k: () => ST.cav[0],
        lamps: () => {
            const L = [arkL(0, 6, 4, 0.9, 30, 'a'), arkL(0, 6, 256, 0.9, 30, 'a')];
            for (const [x, y, z, c] of TRN_TOWER)
                L.push(arkL(x * 0.45, y - 2, z + 6, 1.1, 60, c), arkL(x * 0.6, y - 30, z - 10, 0.9, 60, 'a'));
            L.push(
                arkL(-10, 26, 60, 0.9, 110, 'b'),
                arkL(-10, 26, 200, 0.9, 110, 'b'),
                arkL(-50, -50, 130, 1.3, 100, 'a'),
                arkL(20, -50, 130, 1.1, 90, 'a')
            );
            return L;
        },
        amb: [0.085, 0.108, 0.15],
        fn: () => {
            const L = 260,
                R = (ax, n, m, f) => {
                    for (let i = 0; i < n; i++)
                        for (let j = 0; j < m; j++)
                            arkQ(
                                f(i, j),
                                f(i + 1, j),
                                f(i + 1, j + 1),
                                f(i, j + 1),
                                [-15, -10, L / 2],
                                [0x6c747c, 0x5e666e, 0x7a8289][(i * 7 + j * 3) % 3],
                                7
                            );
                },
                nz = (a, b, s) => (arkNoise(a * 0.31 + s, b * 0.31, s) - 0.5) * 16;
            R(0, 20, 9, (i, j) => [-95 + nz(i, j, 2.2), -62 + j * 11.5, i * 13]);
            R(0, 20, 9, (i, j) => [58 + nz(i, j, 7.1), -62 + j * 11.5, i * 13]);
            R(0, 20, 11, (i, j) => [-98 + j * 14.5, 40 + nz(i, j, 4.4), i * 13]);
            R(0, 20, 11, (i, j) => [-98 + j * 14.5, -62 + nz(i, j, 5.9) * 0.6, i * 13]);
            trnHole(0, -100, 64, -70, 46, 0x646c74);
            trnHole(L - 0.6, -100, 64, -70, 46, 0x646c74);
            for (const [x, y, z, c, w, h, d] of TRN_TOWER) {
                arkB(x - w, -66, z - d, x + w, y, z + d, 0x59636d, { seg: 6 });
                arkB(x - w - 0.8, y, z - d - 0.8, x + w + 0.8, y + 1.2, z + d + 0.8, TC.iron, { seg: 6 });
                arkTube(x, y, z, x, y + 9, z, 0.3, TC.steel, 5);
                ark.halo.push([x, y + 9, z, 4, [0.7, 0.07, 0.04]]);
                const s = x < 0 ? 1 : -1,
                    X = x + s * (w + 0.06);
                for (let j = 0; j < h; j++)
                    for (let i = 0; i < Math.floor((d * 2) / 2.6); i++) {
                        const r = arkRnd(i + Math.round(z), j, Math.round(x));
                        if (r < 0.42) continue;
                        const a = z - d + 1.2 + i * 2.6,
                            b = y - 3 - j * 3.4;
                        arkB(
                            X - 0.05,
                            b,
                            a,
                            X + 0.05,
                            b + 1.3,
                            a + 1.5,
                            r > 0.86 ? 0xffd596 : r > 0.6 ? 0x9fc8e0 : 0x3f5f74,
                            { glow: true, skip: 'y-y+' }
                        );
                    }
                arkB(X - 0.04, y - 1.2, z - d, X + 0.1, y - 0.9, z + d, c === 'a' ? 0xff9a4a : 0x8ae6ff, {
                    glow: true,
                });
            }
            for (const [x0, y0, z0, x1, y1, z1] of [
                [-60, -6, 60, -30, -6, 84],
                [-34, -20, 130, -62, -14, 158],
                [-66, 8, 150, -34, 2, 200],
                [22, -12, 70, 36, -12, 120],
                [-34, -30, 90, 24, -34, 70],
            ]) {
                hgrBeam([x0, y0, z0], [x1, y1, z1], 2.4, 1.6, 0x59636d);
                hgrBeam([x0, y0 + 0.9, z0], [x1, y1 + 0.9, z1], 0.2, 0.12, 0xffb060, true);
            }
            for (let i = 0; i < 90; i++) {
                const r = arkRnd(i, 3, 9),
                    q = arkRnd(i, 8, 2);
                ark.halo.push([
                    -88 + q * 138,
                    -58 + arkRnd(i, 1, 5) * 10,
                    8 + r * 244,
                    2.2 + q * 2,
                    i % 3 ? [0.3, 0.2, 0.09] : [0.1, 0.24, 0.32],
                ]);
            }
            for (let i = 1; i < 8; i++) {
                arkB(-3.0, -66, i * 32.5 - 1, 3.0, -6.4, i * 32.5 + 1, 0x4d565f, { seg: 5 });
            }
        },
        lab: (g) => {
            trnLogoAt(g, 'word', 7, '#8fd8f2', -28.0, 5.5, 178, Math.PI / 2, true).renderOrder = 5;
        },
    },
};
const TRN_TOWER = [
    [-46, 12, 62, 'a', 11, 17, 14],
    [-40, 20, 178, 'f', 11.5, 20, 22],
    [-66, 30, 120, 'f', 10, 22, 13],
    [34, 6, 104, 'a', 8, 15, 12],
    [40, 18, 200, 'f', 9, 18, 15],
    [-50, -14, 118, 'a', 9, 9, 16],
];
