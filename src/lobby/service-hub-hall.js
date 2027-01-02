var CR = {
    z0: 129,
    zt: 136,
    td: 6,
    st: 2.1,
    n: 6,
    z1: 200,
    hw: 34,
    top: 17,
    f: -12.6,
    bx: 2.1,
    ais: [9, 30],
    door: { 2: 146.4, 4: 158.4 },
};
var cmr = {
    al: 0,
    sh: [],
    shV: 0,
    scr: null,
    crane: { x: 0, z: 186, to: 0, g: null },
    pv: null,
    dark: 0,
    holo: null,
    built: false,
    lt: 0,
    mute: 0,
    sc: 0,
    cf: 0,
    shut: 0,
    md: 0,
    uL: { value: new THREE.Vector3(1, 1, 1) },
    lq: 0,
};
const CMR_BIG = /^(al|wk|dk|sh|md)$/,
    CMR_LT = [
        [1, 1, 1],
        [5.6, 3.0, 1.2],
        [1.7, 2.9, 5.4],
        [3.7, 2.1, 5.2],
        [4.2, 4.1, 3.9],
        [0.42, 0.42, 0.48],
        [4.6, 3.0, 4.0],
    ];
function cmrH(z) {
    return z < CR.zt ? 0 : Math.max(CR.f, -CR.st * (Math.floor((z - CR.zt) / CR.td) + 1));
}

function cmrAt(h, fn) {
    const o = ark.obs.length;
    AK.y1 += h;
    try {
        fn();
    } finally {
        AK.y1 -= h;
        for (let k = o; k < ark.obs.length; k++)
            if (ark.obs[k].length < 6) ark.obs[k] = ark.obs[k].slice(0, 4).concat(h - 0.6, h + 2.4);
    }
}
AK_WALK.push([-CR.bx, 125, CR.bx, 131, 0], [-33.4, 129.7, 33.4, CR.zt, 0], [-4.4, 131.6, 4.4, 135.7, 0.2]);
for (let k = 1; k <= CR.n; k++) {
    const e = CR.zt + CR.td * (k - 1),
        h = -CR.st * k;
    AK_WALK.push([-33.4, e, 33.4, k === CR.n ? 198.6 : e + CR.td, h]);
    for (const x of CR.ais)
        for (const s of [-1, 1]) AK_WALK.push([s * x - 1.1, e - 0.06, s * x + 1.1, e + 3, h + CR.st, h]);
}
AK_WALK.push(
    [-36, 145.5, -33, 147.3, -4.2],
    [33, 145.5, 36, 147.3, -4.2],
    [-36, 157.5, -33, 159.3, -8.4],
    [33, 157.5, 36, 159.3, -8.4],
    [-36, 176.2, -33, 183.8, -12.6],
    [33, 178.1, 36, 179.9, -12.6],
    [-54, 139.4, -35, 154, -4.2],
    [35, 139.4, 50, 154, -4.2],
    [-54, 155.4, -35, 170, -8.4],
    [35, 151.4, 62, 173, -8.4],
    [-79, 172.5, -35, 205.5, -12.6],
    [35, 176.4, 63, 181.6, -12.6]
);
function cmrDoor(s, z, w, h, txt) {
    const X = CR.hw,
        a = z - w / 2,
        b = z + w / 2,
        O = { seg: 0.8 };
    for (const q of [a - 0.3, b]) arkB(s * (X - 0.25), 0, q, s * (X + 0.75), h + 0.3, q + 0.3, AKC.or, O);
    arkB(s * (X - 0.25), h, a, s * (X + 0.75), h + 0.3, b, AKC.or, O);
    arkB(s * (X - 0.02), -0.25, a, s * (X + 0.75), 0, b, AKC.floor, O);
    for (let i = 0; i < 4; i++)
        arkB(s * (X - 0.28), 0.1 + i * 0.5, a - 0.24, s * (X - 0.25), 0.32 + i * 0.5, a - 0.06, 0x1c1b19);
    ark.halo.push([AK.x + s * (X - 0.5), AK.y1 + h + 0.7, z, 2.6, [0.3, 0.2, 0.07]]);
    arkB(s * (X - 0.3), h + 0.95, a, s * (X - 0.2), h + 1.02, b, 0xffe2a8, { glow: true });
}

function cmrStair(x, e) {
    for (let i = 0; i < 10; i++) {
        const z = e + i * 0.3,
            y = -i * 0.21;
        arkB(x - 1.1, y - 0.21 - 0.05, z, x + 1.1, y - 0.21 + 0.0, z + 0.32, 0x77736a);
        arkB(x - 1.1, y - 0.222, z + 0.24, x + 1.1, y - 0.206, z + 0.3, i % 3 ? 0x3a3833 : AKC.or);
        arkB(x - 1.1, -CR.st, z + 0.28, x + 1.1, y - 0.26, z + 0.3, 0x2a2926);
    }
    for (const s of [-1, 1]) {
        const X = AK.x + x + s * 1.12,
            Y = AK.y1;
        hgrBeam([X, Y - 0.1, e - 0.05], [X, Y - CR.st - 0.1, e + 3.05], 0.06, 0.3, 0x3a3833);
        hgrBeam([X, Y + 0.95, e - 0.05], [X, Y - CR.st + 0.95, e + 3.05], 0.045, 0.045, AKC.steel);
        for (const t of [0, 0.5, 1])
            arkTube(
                x + s * 1.12,
                -CR.st * t,
                e + 3 * t,
                x + s * 1.12,
                0.95 - CR.st * t,
                e + 3 * t,
                0.024,
                AKC.steel,
                5
            );
        hgrBeam(
            [X - s * 0.05, Y + 0.02, e + 0.1],
            [X - s * 0.05, Y - CR.st + 0.02, e + 2.9],
            0.02,
            0.035,
            0xff9a45,
            true
        );
        ark.obs.push([x + s * 1.12 - 0.04, e + 0.1, x + s * 1.12 + 0.04, e + 2.95]);
    }
}
const CMR_DESK = [-26, -21.5, -17, -12.6, -4.9, 0, 4.9, 12.6, 17, 21.5, 26];
const cmrGlow = { glow: true },
    cmrBlue = 0x8fd0ff;
ARK_ROOM.push(
    {
        see: (z, x, y) => z > 93 && Math.abs(x - AK.x) < 36.5 && y < AK.y1 + 4,
        lamps: () => {
            const L = [
                arkL(0, 5, 131, 0.6, 14, 'c'),
                arkL(-20, 6, 132, 0.55, 17, 'c'),
                arkL(20, 6, 132, 0.55, 17, 'c'),
                arkL(0, 2, 196, 1.25, 72, 'f'),
                arkL(-22, 0, 196, 1.05, 60, 'f'),
                arkL(22, 0, 196, 1.05, 60, 'f'),
                arkL(0, 9, 168, 0.42, 46, 'b'),
            ];
            for (const s of [-1, 1]) {
                for (const z of [140, 155, 172, 190]) L.push(arkL(s * 31, 7, z, 0.42, 20, 'b'));
                L.push(
                    arkL(s * 31, -2.2, 146.4, 0.75, 8, 'y'),
                    arkL(s * 31, -6.4, 158.4, 0.75, 8, 'y'),
                    arkL(s * 31, -8.6, 179.5, 0.9, 13, 'y')
                );
            }
            for (const k of [1, 2, 3, 4, 5])
                for (const x of [-22, -12, 0, 12, 22])
                    L.push(arkL(x, -CR.st * k + 1.5, CR.zt + CR.td * k - 1.6, 0.34, 6.5, 'a'));
            return L;
        },
        amb: [0.088, 0.098, 0.122],
        fn: () => {
            const S = { seg: 2.2 },
                W = 0x6a6d74,
                D = 0x45484f,
                X = CR.hw,
                T = CR.top,
                F = CR.f,
                a = CR.z0,
                b = CR.z1;
            for (const s of [-1, 1]) {
                arkB(s * 15, F - 0.5, a - 0.8, s * X, T, a, W, S);
                arkB(s * 15, -6, a - 1.1, s * 15.5, 10.3, a + 0.25, AKC.orD, S);
            }
            arkB(-15, 10, a - 0.8, 15, T, a, W, S);
            arkB(-15.5, 10, a - 1.1, 15.5, 10.5, a + 0.25, AKC.orD, S);
            arkB(-15, F - 0.5, a - 0.8, 15, -0.35, a, W, S);
            const holes = [
                [-4.2, 146.4, 1.8, 2.7],
                [-8.4, 158.4, 1.8, 2.7],
            ];
            for (const s of [-1, 1]) {
                const H = holes.concat([s < 0 ? [F, 180, 7.6, 6.2] : [F, 179, 1.8, 2.7]]);
                let z = a - 0.8;
                for (const [h, c, w, t] of H) {
                    arkB(s * X, F - 0.5, z, s * (X + 0.5), T, c - w / 2, W, S);
                    arkB(s * X, F - 0.5, c - w / 2, s * (X + 0.5), h, c + w / 2, W, S);
                    arkB(s * X, h + t, c - w / 2, s * (X + 0.5), T, c + w / 2, W, S);
                    z = c + w / 2;
                }
                arkB(s * X, F - 0.5, z, s * (X + 0.5), T, b + 0.5, W, S);
                for (let z = 134; z < 199; z += 9) {
                    if (Math.abs(z - 179.5) < 5.2) continue;
                    arkB(s * X, F, z, s * (X - 0.8), T, z + 1.0, D, S);
                    arkB(s * (X - 0.8), F + 1, z + 0.42, s * (X - 0.83), 12, z + 0.58, cmrBlue, cmrGlow);
                    ark.halo.push(
                        [AK.x + s * (X - 1.1), AK.y1 + 4, z + 0.5, 5, [0.04, 0.09, 0.14]],
                        [AK.x + s * (X - 1.1), AK.y1 - 6, z + 0.5, 5, [0.04, 0.09, 0.14]]
                    );
                }
                for (const y of [1.6, 6.4, 11.2]) {
                    arkB(s * X, y, a, s * (X - 1.6), y + 0.22, b, D, S);
                    for (const k of [0.5, 1.0])
                        arkTube(s * (X - 1.55), y + 0.2 + k, a, s * (X - 1.55), y + 0.2 + k, b, 0.03, AKC.steel, 5);
                    for (let z = 131; z < 199; z += 3.4)
                        arkTube(s * (X - 1.55), y + 0.2, z, s * (X - 1.55), y + 1.2, z, 0.025, AKC.steel, 5);
                    for (let z = 132.5; z < 198; z += 2.25) {
                        const q = arkRnd(Math.round(z * 10), Math.round(y * 10) + s, 3);
                        if (q < 0.34) continue;
                        arkB(
                            s * (X - 0.01),
                            y + 1.1,
                            z,
                            s * (X - 0.05),
                            y + 2.6,
                            z + 1.3,
                            q > 0.82 ? 0xa8dcff : q > 0.6 ? 0xc48a3e : 0x4f4128,
                            cmrGlow
                        );
                    }
                }
            }
            arkB(-X, F - 0.5, b, X, T, b + 0.5, D, S);
            arkB(-X, T, a - 0.8, X, T + 0.3, b + 0.5, 0x23262c, { seg: 4 });
            for (let z = 138; z < 199; z += 8.6) {
                arkTruss([-X, T - 1.5, z], [X, T - 1.5, z], 1.5, 0x4a4f58);
            }
            for (const x of [-20, 0, 20]) arkTruss([x, T - 0.7, a], [x, T - 0.7, b], 0.9, 0x3a3f47);
            for (let z = 142; z < 194; z += 8.6)
                for (const x of [-26, -13, 0, 13, 26]) {
                    arkB(x - 2.4, T - 2.8, z - 0.2, x + 2.4, T - 2.58, z + 0.2, 0x1c1e22);
                    arkB(x - 2.3, T - 2.83, z - 0.14, x + 2.3, T - 2.8, z + 0.14, 0x9ec8ea, cmrGlow);
                    for (const d of [-2, 2]) arkTube(x + d, T - 2.6, z, x + d, T - 1.6, z, 0.02, 0x1c1e22, 4);
                    ark.halo.push([AK.x + x, AK.y1 + T - 3, z, 5.5, [0.055, 0.1, 0.15]]);
                }
            arkFloor(-CR.bx - 0.2, 125.9, CR.bx + 0.2, a + 0.2, 1.1);
            arkFloor(-X, a, X, CR.zt, 2.3);
            arkB(-X, -CR.st, CR.zt - 0.3, X, -0.02, CR.zt, D, S);
            for (let k = 1; k <= CR.n; k++) {
                const e = CR.zt + CR.td * (k - 1),
                    h = -CR.st * k,
                    last = k === CR.n,
                    z1 = last ? b : e + CR.td;
                cmrAt(h, () => {
                    arkFloor(-X, e, X, z1, last ? 2.8 : 2.0);
                    if (!last) {
                        arkB(-X, -CR.st, z1 - 0.3, X, -0.02, z1, D, S);
                        arkB(-X, -0.5, z1, X, -0.42, z1 + 0.02, 0xff9a45, cmrGlow);
                    }
                });
                cmrAt(h + CR.st, () => {
                    for (const x of CR.ais) for (const s of [-1, 1]) cmrStair(s * x, e);
                });
            }
            for (const s of [-1, 1]) {
                cmrAt(-4.2, () => cmrDoor(s, 146.4, 1.8, 2.7));
                cmrAt(-8.4, () => cmrDoor(s, 158.4, 1.8, 2.7));
            }
            cmrAt(F, () => {
                cmrDoor(-1, 180, 7.6, 6.2);
                cmrDoor(1, 179, 1.8, 2.7);
            });
            cmrAt(F, () => {
                for (let i = 0; i < 6; i++) {
                    const x = -15 + i * 6;
                    for (const [a, b, c, d] of [
                        [x - 2.2, 187.2, x + 2.2, 187.3],
                        [x - 2.2, 191.7, x + 2.2, 191.8],
                        [x - 2.2, 187.2, x - 2.1, 191.8],
                        [x + 2.1, 187.2, x + 2.2, 191.8],
                    ])
                        arkB(a, 0, b, c, 0.008, d, [0xd8d2c2, 0x4aa8ff, 0xd03a2a, 0xe8a030, 0x56b070, 0xb888d8][i]);
                }
            });
        },
        lab: (g) => {
            const Y = AK.y1;
            for (const [s, h, z, t] of [
                [-1, -4.2, 146.4, '3F  食堂'],
                [1, -4.2, 146.4, '3F  仮眠室'],
                [-1, -8.4, 158.4, '2F  通信室'],
                [1, -8.4, 158.4, '2F  開発棟'],
                [1, CR.f, 179, '1F  封鎖区画'],
            ])
                hqLabel(
                    g,
                    t,
                    1.9,
                    0.3,
                    t.includes('封鎖') ? '#8a1c14' : '#1a2230',
                    '#eef6ff',
                    AK.x + s * (CR.hw - 0.29),
                    Y + h + 3.3,
                    z,
                    (-s * Math.PI) / 2
                );
            hqLabel(
                g,
                '1F  格納庫',
                5.2,
                0.8,
                '#1a2230',
                '#eef6ff',
                AK.x - CR.hw + 0.29,
                Y + CR.f + 7.2,
                180,
                Math.PI / 2
            );
            cmrShutters(g);
            cmrCrane(g);
        },
    },
    {
        see: (z, x, y) => z > 118 && Math.abs(x - AK.x) < 36.5 && y < AK.y1 + 4,
        lamps: () => {
            const L = [arkL(0, 4, 190, 0.9, 64, 'f'), arkL(0, 3, 133, 0.7, 8, 'a')];
            for (const k of [1, 2, 3, 4, 5])
                for (const x of [-22, -12, 0, 12, 22])
                    L.push(arkL(x, -CR.st * k + 1.6, CR.zt + CR.td * k - 1.9, 0.62, 6.5, 'a'));
            return L;
        },
        amb: [0.1, 0.108, 0.125],
        fn: () => {
            for (let k = 1; k < CR.n; k++) {
                const z = CR.zt + CR.td * k;
                cmrAt(-CR.st * k, () => {
                    CMR_DESK.forEach((x, i) => {
                        arkLow(x, z - 1.3, 0, Math.abs(x) < 6 ? 4.4 : 3.9, k * 3 + i);
                        for (const d of [-1, 1]) arkChair(x + d, z - 1.75, Math.PI + (arkRnd(i, k, d + 2) - 0.5) * 0.5);
                        arkB(x - 1.7, 0.76, z - 0.52, x + 1.7, 0.8, z - 0.48, 0xff9a45, cmrGlow);
                        ark.halo.push([AK.x + x, AK.y1 + 1.0, z - 0.8, 2.6, [0.16, 0.085, 0.025]]);
                    });
                    for (const [a, b] of [
                        [-33.6, -31.2],
                        [-28.8, -10.2],
                        [-7.8, 7.8],
                        [10.2, 28.8],
                        [31.2, 33.6],
                    ]) {
                        arkTube(a, 1.0, z - 0.14, b, 1.0, z - 0.14, 0.026, AKC.steel, 6);
                        for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 2.4)))
                            arkTube(x, 0, z - 0.14, x, 1.0, z - 0.14, 0.022, AKC.steel, 5);
                    }
                });
            }
            for (const [a, b] of [
                [-33.6, -31.2],
                [-28.8, -10.2],
                [-7.8, 7.8],
                [10.2, 28.8],
                [31.2, 33.6],
            ]) {
                arkRail([
                    [a, 135.86],
                    [b, 135.86],
                ]);
                ark.obs.push([a, 135.8, b, 135.92, -0.6, 2.4]);
            }
            for (const s of [-1, 1])
                arkRail([
                    [s * (CR.bx + 0.1), 126],
                    [s * (CR.bx + 0.1), 129.2],
                ]);
            for (const x of [-13, 13]) {
                arkB(x - 1.5, 0, 133.35, x + 1.5, 0.012, 135.4, 0x1c5f6c);
                arkLow(x, 134.4, 0, 2.2, 3);
                arkChair(x, 133.95, Math.PI);
                arkB(x - 1.0, 0.77, 135.18, x + 1.0, 0.8, 135.22, 0x6fe6ff, cmrGlow);
            }
            arkB(-4.5, 0, 131.5, 4.5, 0.2, 135.7, 0x3a3d44, { seg: 0.9 });
            arkB(-4.55, 0.13, 131.45, 4.55, 0.2, 135.75, AKC.or, { seg: 0.9 });
            arkB(-4.4, 0.2, 131.6, 4.4, 0.206, 135.6, 0x3a3f47, { seg: 0.9 });
            for (const s of [-1, 1]) arkB(s * 4.56, 0.04, 131.5, s * 4.58, 0.08, 135.7, 0xff9a45, cmrGlow);
            cmrAt(0.2, () => {
                arkLow(0, 134.6, 0, 4.0, 2);
                for (const s of [-1, 1]) arkLow(s * 2.75, 133.75, -s * 0.95, 2.1, 5 + s);
                arkPut(0, 133.15, Math.PI, () => {
                    hgrBox(-0.42, 0.3, -0.36, 0.42, 0.5, 0.4, 0x23211f);
                    hgrBox(-0.36, 0.5, 0.28, 0.36, 1.02, 0.44, 0x35332f);
                    hgrBox(-0.38, 1.02, 0.26, 0.38, 1.07, 0.46, AKC.or);
                    for (const y of [0.62, 0.8]) hgrBox(-0.28, y, 0.44, 0.28, y + 0.03, 0.455, AKC.orD);
                    for (const s of [-1, 1]) {
                        hgrBox(s * 0.44, 0.5, -0.34, s * 0.58, 0.74, 0.4, 0x35332f);
                        hgrBox(s * 0.45, 0.74, -0.3, s * 0.57, 0.77, 0.3, AKC.orD);
                    }
                    hgrBox(-0.12, 0, -0.1, 0.12, 0.3, 0.14, 0x4c4a45);
                });
            });
            ark.halo.push([AK.x, AK.y1 + 1.6, 134.4, 4.4, [0.2, 0.11, 0.03]]);
        },
        lab: (g) => cmrSeatLab(g),
    },
    {
        see: (z, x, y) => z > 93 && Math.abs(x - AK.x) < 36.5 && y < AK.y1 + 4,
        lamps: () => [
            arkL(0, -8, 192, 1.1, 40, 'f'),
            arkL(0, -9.5, 178, 0.8, 11, 'c'),
            arkL(-20, -9, 174, 0.5, 14, 'a'),
            arkL(20, -9, 174, 0.5, 14, 'a'),
        ],
        amb: [0.075, 0.085, 0.105],
        fn: () => {
            const S = { seg: 1.5 },
                Z = CR.z1,
                D = 0x23262c;
            arkB(-30.6, -9.6, Z - 0.7, 30.6, 13.2, Z, D, S);
            for (const x of [-30.2, -16.85, 16.85, 30.2]) {
                arkB(x - 0.25, CR.f, Z - 1.2, x + 0.25, 13.6, Z, 0x3a3f47, S);
                arkB(x - 0.05, CR.f + 0.5, Z - 1.23, x + 0.05, 13.3, Z - 1.2, 0xff9a45, cmrGlow);
            }
            for (const y of [-9.35, 9.95, 13.2])
                arkB(-30.4, y, Z - 1.0, 30.4, y + 0.3, Z, y > 0 ? 0x3a3f47 : AKC.orD, S);
            arkB(-30, CR.f, Z - 2.2, 30, CR.f + 1.0, Z, 0x3a3f47, S);
            for (let x = -28; x < 29; x += 4) {
                arkB(x, CR.f + 0.25, Z - 2.24, x + 3, CR.f + 0.8, Z - 2.2, 0x23262c);
                arkB(x + 0.2, CR.f + 0.6, Z - 2.26, x + 2.8, CR.f + 0.66, Z - 2.24, cmrBlue, cmrGlow);
            }
            ark.obs.push([-30, Z - 2.3, 30, Z, CR.f - 0.6, CR.f + 2.4]);
            for (const x of [-21, 0, 21]) ark.halo.push([AK.x + x, AK.y1 - 1, Z - 2, 38, [0.035, 0.065, 0.1]]);
            cmrAt(CR.f, () => {
                const X = AK.x,
                    Y = AK.y1,
                    C = (y0, y1, r0, r1, c, gl) => dpTube([X, Y + y0, 178], [X, Y + y1, 178], r0, r1, c, 36, gl);
                C(0, 0.25, 4.3, 4.3, 0x2b2e34);
                C(0.25, 0.8, 3.6, 3.8, 0x3a3f47);
                C(0.8, 0.95, 4.0, 4.0, AKC.or);
                C(0.95, 0.97, 3.7, 3.7, 0x0b2026);
                for (let i = 0; i < 30; i++) {
                    const a = (i / 30) * 6.2832;
                    hgrBeam(
                        [X + Math.sin(a) * 3.85, Y + 0.5, 178 + Math.cos(a) * 3.85],
                        [X + Math.sin(a + 0.15) * 3.85, Y + 0.5, 178 + Math.cos(a + 0.15) * 3.85],
                        0.05,
                        0.05,
                        0x7fe6ff,
                        true
                    );
                }
                ark.obs.push([-4.1, 176.2, 4.1, 179.8], [-1.8, 173.9, 1.8, 182.1], [-3.2, 174.8, 3.2, 181.2]);
                ark.halo.push([X, Y + 2.4, 178, 11, [0.05, 0.15, 0.19]]);
                for (const s of [-1, 1])
                    for (const z of [172.5, 177.5]) {
                        arkDesk(s * 14, z + 3, 0, 5.2, { s: s > 0 ? 3 : 0, b: [s] });
                        for (const d of [-1.3, 1.3]) arkChair(s * 14 + d, z + 2.2, Math.PI);
                        arkDesk(s * 22, z + 3, 0, 5.2, { s: 5, b: [s] });
                        for (const d of [-1.3, 1.3]) arkChair(s * 22 + d, z + 2.2, Math.PI);
                    }
            });
        },
        lab: (g) => cmrScreenLab(g),
    }
);
function cmrScreenLab(g) {
    const Z = CR.z1 - 1.24,
        mk = (w, h) => {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const t = new THREE.CanvasTexture(c);
            t.generateMipmaps = false;
            t.minFilter = THREE.LinearFilter;
            return { c: c, k: c.getContext('2d'), t: t };
        },
        put = (t, w, h, x, y, z) => {
            const m = hqAdd(
                g,
                new THREE.PlaneGeometry(w, h),
                hqMat({ map: t, fog: false }),
                AK.x + x,
                AK.y1 + y,
                z || Z
            );
            m.rotation.y = Math.PI;
            return m;
        };
    const A = (cmr.scr = { l: mk(512, 742), r: mk(512, 742), h: mk(2048, 96), at: 0, n: 0 });
    put(A.l.t, 12.75, 18.5, 23.5, 0.45);
    put(A.r.t, 12.75, 18.5, -23.5, 0.45);
    put(A.h.t, 59.6, 2.8, 0, 11.7);
    if (lobbyTv.screenMat) {
        const T = new THREE.Group();
        T.position.set(AK.x, AK.y1 + 0.45, Z);
        T.rotation.y = Math.PI;
        g.add(T);
        lobbyTvFace(T, 33.0, 18.56, 0);
    }
    {
        const X = CR.hw,
            L = [];
        for (const s of [-1, 1]) {
            for (const y of [6.3, 11.1]) L.push([0.16, 0.07, 68, s * (X - 1.5), y, 164.5]);
            L.push([0.12, 0.07, 13, s * (X - 1.3), 1.5, 135.5]);
        }
        for (const x of [-10, 10]) L.push([0.34, 0.06, 58, x, CR.top - 2.9, 168]);
        const V = [],
            I = [];
        for (const [w, h, d, x, y, z] of L) {
            const q = new THREE.BoxGeometry(w, h, d),
                n = V.length / 3,
                a = q.attributes.position;
            for (let i = 0; i < a.count; i++) V.push(a.getX(i) + x, a.getY(i) + y, a.getZ(i) + z);
            for (const i of q.index.array) I.push(i + n);
        }
        const q = new THREE.BufferGeometry();
        q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
        q.setIndex(I);
        cmr.lamp = hqAdd(g, q, hqMat({ color: 0, fog: false }), AK.x, AK.y1, 0);
        cmr.lamp.visible = false;
    }
    const P = (cmr.pv = mk(960, 540));
    P.m = put(P.t, 33.0, 18.56, 0, 0.45, Z - 0.3);
    P.m.visible = false;
    P.m.renderOrder = 6;
    P.on = 0;
    const L = [],
        B = (x0, y0, z0, x1, y1, z1) => {
            const c = [
                [x0, y0, z0],
                [x1, y0, z0],
                [x1, y0, z1],
                [x0, y0, z1],
                [x0, y1, z0],
                [x1, y1, z0],
                [x1, y1, z1],
                [x0, y1, z1],
            ];
            for (const [a, b] of [
                [0, 1],
                [1, 2],
                [2, 3],
                [3, 0],
                [4, 5],
                [5, 6],
                [6, 7],
                [7, 4],
                [0, 4],
                [1, 5],
                [2, 6],
                [3, 7],
            ])
                L.push(...c[a], ...c[b]);
        };
    B(-0.3, 2.3, -1.3, 0.3, 2.55, 0.2);
    B(-0.3, 1.6, -3.1, 0.3, 1.85, -1.5);
    B(-0.15, 1.2, -1.2, 0.15, 1.35, -0.3);
    B(-0.5, 1.1, -0.3, 0.5, 2.1, 0.5);
    B(-0.8, 1.1, 0.5, 0.8, 1.5, 1.2);
    B(-1.3, 0.55, 1.2, 1.3, 1.8, 3.1);
    for (let i = 1; i < 6; i++) B(-1.3, 1.2 - i * 0.11, 1.35 + i * 0.16, 1.3, 1.21 - i * 0.11, 1.5 + i * 0.16);
    B(-2.1, 0.95, 1.5, -1.35, 1.1, 1.9);
    B(1.35, 0.95, 1.5, 1.95, 1.1, 1.9);
    B(-2.1, 0.75, 2.0, -1.35, 0.9, 2.4);
    B(1.35, 0.75, 1.9, 2.3, 0.9, 2.5);
    B(-3.0, 0.55, 2.4, -1.35, 1.1, 3.2);
    B(1.35, 0.55, 2.6, 2.4, 0.7, 2.9);
    L.push(0, 2.5, -1.3, 0, 2.5, -3.1, 0, 1.6, -3.1, 0, 2.3, -3.1, 0, 2.55, 0.2, 0, 3.2, 0.2);
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
    const m = (cmr.holo = new THREE.LineSegments(
        G,
        new THREE.LineBasicMaterial({
            color: 0x5fe0ff,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
        })
    ));
    m.position.set(AK.x, AK.y1 + CR.f + 0.9, 178);
    m.userData.noMerge = true;
    m.raycast = () => {};
    g.add(m);
    cmrDraw(0);
    cmrDraw(1);
    cmrDraw(2);
}
const CMR_AL = [
    ['平常', '#3fd08a', 0x5fe0ff],
    ['警戒', '#ffc02a', 0xffc02a],
    ['非常', '#ff3a22', 0xff4a30],
];
function cmrDraw(i) {
    const A = cmr.scr;
    if (!A) return;
    const d = new Date(fsvNow() + 9 * 3600e3),
        H2 = (n) => String(n).padStart(2, '0'),
        al = CMR_AL[cmr.al],
        T = (k, s, x, y, f, c, a, w) => {
            k.font = 'bold ' + f + 'px sans-serif';
            k.fillStyle = c;
            k.textAlign = a || 'left';
            k.textBaseline = 'middle';
            k.fillText(s, x, y, w || 500);
        };
    if (i === 0) {
        const { c, k, t } = A.h,
            W = c.width,
            H = c.height;
        k.fillStyle = '#060a10';
        k.fillRect(0, 0, W, H);
        k.fillStyle = al[1];
        k.fillRect(0, 0, 420, H);
        T(k, '警戒レベル  ' + al[0], 210, H / 2 + 3, 44, '#0a0d12', 'center', 400);
        arkLogo(k, 'word', 1024, H / 2, 52, '#e8f2ff');
        T(
            k,
            H2(d.getUTCHours()) + ':' + H2(d.getUTCMinutes()) + ':' + H2(d.getUTCSeconds()),
            2020,
            H / 2 + 4,
            68,
            '#e8f2ff',
            'right'
        );
        T(k, d.getUTCMonth() + 1 + '月' + d.getUTCDate() + '日', 1690, H / 2 + 4, 40, '#7f9ab8', 'right');
        t.needsUpdate = true;
        return;
    }
    const { k, t } = i === 1 ? A.l : A.r,
        g = k.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#0a1422');
    g.addColorStop(1, '#050a12');
    k.fillStyle = g;
    k.fillRect(0, 0, 512, 742);
    k.strokeStyle = 'rgba(120,190,255,.10)';
    k.lineWidth = 1;
    for (let q = 32; q < 742; q += 32) {
        k.beginPath();
        k.moveTo(q, 56);
        k.lineTo(q, 742);
        k.moveTo(0, q + 24);
        k.lineTo(512, q + 24);
        k.stroke();
    }
    k.fillStyle = al[1];
    k.fillRect(0, 0, 512, 6);
    T(k, i === 1 ? '職員のようす' : '施設のようす', 18, 32, 28, '#e8f2ff');
    if (i === 1) {
        const S = stfmAll();
        T(k, S.filter((q) => q[2]).length + ' / 25 名', 494, 32, 26, al[1], 'right');
        S.forEach(([n, st, on, col], j) => {
            const x = 14 + (j % 5) * 98,
                y = 66 + Math.floor(j / 5) * 134;
            k.fillStyle = on ? 'rgba(90,170,255,.16)' : 'rgba(90,110,140,.07)';
            k.fillRect(x, y, 92, 124);
            k.fillStyle = on ? col : '#2a3442';
            k.fillRect(x, y, 92, 9);
            T(k, n, x + 46, y + 52, 52, on ? '#eef6ff' : '#48566a', 'center');
            T(k, st, x + 46, y + 98, 21, on ? '#9fc4e8' : '#48566a', 'center', 86);
        });
    } else {
        const list = lobbyTv && lobbyTv.list ? Object.keys(lobbyTv.list).length : 0,
            P = arkPeople(),
            tr = [0, 1].map((l) => {
                const q = trn.t[l],
                    s = Math.round(ST.cyc - q);
                return cmr.al === 2
                    ? '運転見合わせ'
                    : q < ST.ride
                      ? '走行中  あと' + Math.round(ST.ride - q) + '秒'
                      : '発車まで ' + s + '秒';
            }),
            rows = [
                ['サーバーの人数', presenceCount + ' 人'],
                ['進行中の試合', list + ' 試合'],
                ['区域内の来訪者', P.filter((q) => q[0].y < -46).length + ' 人'],
                ['1番線', tr[0]],
                ['2番線', tr[1]],
                ['地下1階の照明', hq.lt.on ? '点灯' : '消灯'],
                ['専用エレベーター', ark.lift.moving ? '動いています' : ['B1', '駅', 'B4'][ark.lift.at]],
                ['非常灯', ark.red ? '点灯' : '消灯'],
                ['主電源', cmr.dark ? '停止' : '正常'],
            ];
        rows.forEach((q, j) => {
            const y = 100 + j * 74;
            k.fillStyle = j % 2 ? 'rgba(90,170,255,.05)' : 'rgba(90,170,255,.11)';
            k.fillRect(12, y - 33, 488, 66);
            T(k, q[0], 26, y, 26, '#8fb4d8', 'left', 240);
            T(k, q[1], 488, y, 32, q[1] === '停止' || q[1] === '運転見合わせ' ? '#ff6a4a' : '#eef6ff', 'right', 260);
        });
    }
    t.needsUpdate = true;
}
