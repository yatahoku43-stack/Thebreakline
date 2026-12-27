// ===== DMR(セミオートのマークスマンライフル) =====
//   ダメージ・間隔などの数字はここだけで調整できる(WEAPON_DAMAGE の dmr と BOT_ARMORY の dmr は同じ値を直接書いてあるので、変えたら揃える)
const DMR = {
    magSize: 10,
    fireInterval: 0.33,
    equipDuration: 0.9,
    damageBody: 30,
    damageHead: 40,
    reloadEmpty: 2.6,
    reloadPart: 2.0,
};
const DMR_FALLOFF = { start: 20, end: 70, minBody: 18, minHead: 24 }; // 胴と頭で別の最小値(頭の優位を遠距離でも残す)
// ---------- DMR のモデル ----------
// 前の形(細長い銃身・溝の並んだ筒・上のレール・中倍率スコープ・頬当て付きの肩当て・細い弾倉)と、黒と鉄色の雰囲気はそのまま、面取りと段差を付けて作り直した物。座標は AR と同じ(AR_SCALE 前、+Z=銃口、-X=画面の右)
const DMR_GEO = { boreY: 0.16, muzzleZ: 1.97, scopeY: 0.47, rearZ: -0.265, frontZ: 0.685 };
const DMR_COLORS = {
    poly: 0x1a1e26,
    metal: 0x313945,
    rail: 0x3f4855,
    edge: 0x596475,
    line: 0x07090c,
    rubber: 0x101217,
    pin: 0x8791a6,
};
function buildDmrModel() {
    const w = buildArBaseModel(),
        ud = w.userData,
        G = DMR_GEO,
        C = DMR_COLORS,
        Y = G.boreY,
        SY = G.scopeY;
    const T = (color, r, side) => {
        const m = new THREE.MeshStandardMaterial({
            color,
            roughness: r,
            metalness: 0.06,
            side: side || THREE.FrontSide,
        });
        m.userData.plasticFinished = true;
        return m;
    };
    const M = {
        poly: T(C.poly, 0.74),
        metal: T(C.metal, 0.62),
        rail: T(C.rail, 0.66),
        edge: T(C.edge, 0.56),
        rubber: T(C.rubber, 0.92),
        pin: T(C.pin, 0.48),
        inner: T(0x0b0d11, 0.9, THREE.DoubleSide),
        line: new THREE.MeshBasicMaterial({ color: C.line }),
        hole: new THREE.MeshBasicMaterial({ color: 0x030406, side: THREE.DoubleSide }),
    };
    const keep = new Set([ud.muzzleFlashMesh, ...ud.smokeParticles]);
    for (const grp of [
        ud.upperGroup,
        ud.barrelGroup,
        ud.sightsGroup,
        ud.lowerGroup,
        ud.magazineGroup,
        ud.boltGroup,
        ud.stockGroup,
    ])
        for (const m of grp.children.slice()) if (!keep.has(m)) grp.remove(m);
    const B = revBaker(),
        R = (z0, z1, y0, y1) => [
            [z0, y0],
            [z1, y0],
            [z1, y1],
            [z0, y1],
        ],
        X = [0, 0, Math.PI / 2],
        box = (b, m, wx, hy, dz, x, y, z, r) => b.add(m, new THREE.BoxGeometry(wx, hy, dz), [x, y, z], r);
    const panel = (b, m, hw, P, sides) => {
            // 横の面の、縁の付いた板
            const cz = P.reduce((a, p) => a + p[0], 0) / P.length,
                cy = P.reduce((a, p) => a + p[1], 0) / P.length,
                out = P.map((p) => [p[0] + Math.sign(p[0] - cz) * 0.008, p[1] + Math.sign(p[1] - cy) * 0.008]);
            for (const s of sides || [-1, 1]) {
                b.add(M.line, revSlab(out, 0.006, 0), [s * hw, 0, 0]);
                b.add(m, revSlab(P, 0.014, 0), [s * hw, 0, 0]);
            }
        },
        pin = (hw, y, z, r) => {
            for (const s of [-1, 1])
                B.add(M.pin, new THREE.CylinderGeometry(r, r, 0.014, 8), [s * (hw + 0.003), y, z], X);
        };
    // --- 受け: 上の角を落とした鉄の箱。左の面に排莢口、右の面に取っ手の溝
    B.add(
        M.metal,
        burstPrism(
            [
                [0, 0.334],
                [0.054, 0.334],
                [0.086, 0.302],
                [0.086, 0.132],
                [0.072, 0.112],
                [0, 0.112],
            ],
            -0.47,
            0.51,
            0.007
        )
    );
    B.add(M.edge, revSlab(R(-0.44, 0.48, 0.29, 0.3), 0.176, 0));
    panel(B, M.rail, 0.086, [
        [0.27, 0.15],
        [0.46, 0.15],
        [0.48, 0.17],
        [0.48, 0.255],
        [0.3, 0.255],
        [0.27, 0.225],
    ]);
    panel(B, M.metal, 0.086, [
        [-0.42, 0.15],
        [-0.14, 0.15],
        [-0.11, 0.18],
        [-0.11, 0.205],
        [-0.42, 0.205],
    ]);
    box(B, M.line, 0.008, 0.034, 0.34, -0.0855, 0.25, -0.03);
    B.add(
        M.metal,
        revSlab(
            [
                [-0.03, 0.205],
                [-0.075, 0.215],
                [-0.075, 0.285],
                [-0.03, 0.295],
            ],
            0.034,
            0.005
        ),
        [0.088, 0, 0]
    ); // 取っ手の溝・薬きょうを当てる出っぱり
    // --- 後ろの帯
    B.add(
        M.poly,
        burstPrism(
            [
                [0, 0.34],
                [0.06, 0.34],
                [0.096, 0.304],
                [0.096, 0.104],
                [0, 0.104],
            ],
            -0.555,
            -0.462,
            0.01
        )
    );
    pin(0.096, 0.215, -0.508, 0.017);
    // --- 上のレール: 台と、角を落とした歯
    B.add(
        M.rail,
        burstPrism(
            [
                [0, 0.354],
                [0.042, 0.354],
                [0.034, 0.33],
                [0, 0.33],
            ],
            -0.545,
            0.955,
            0
        )
    );
    for (let i = 0; i < 25; i++)
        B.add(
            M.rail,
            burstPrism(
                [
                    [0, 0.371],
                    [0.04, 0.371],
                    [0.05, 0.361],
                    [0.05, 0.35],
                    [0, 0.35],
                ],
                -0.54 + i * 0.06,
                -0.507 + i * 0.06,
                0
            )
        );
    B.add(
        M.rail,
        revSlab(
            [
                [0.955, 0.354],
                [0.985, 0.332],
                [0.985, 0.236],
                [0.94, 0.236],
                [0.94, 0.3],
                [0.7, 0.3],
                [0.7, 0.332],
                [0.955, 0.332],
            ],
            0.062,
            0
        )
    );
    // --- 前の筒: 八角。横・斜め下・下に長い穴の列
    const HY = 0.166,
        hr = 0.069,
        fl = hr * Math.cos(Math.PI / 8);
    B.add(
        M.metal,
        revLathe([
            [0.5, 0.0001],
            [0.5, 0.084],
            [0.548, 0.084],
            [0.566, 0.07],
            [0.566, 0.0001],
        ]),
        [0, HY, 0]
    );
    B.add(
        M.poly,
        revLathe([
            [0.56, 0.0001],
            [0.56, hr],
            [1.388, hr],
            [1.388, 0.0001],
        ]),
        [0, HY, 0]
    );
    B.add(
        M.metal,
        revLathe([
            [1.384, 0.0001],
            [1.384, 0.07],
            [1.394, 0.077],
            [1.42, 0.077],
            [1.434, 0.066],
            [1.434, 0.024],
            [1.4, 0.022],
        ]),
        [0, HY, 0]
    );
    for (const a of [0, 1, 3, 4, 5, 7]) {
        if (a === 1 || a === 3) continue;
        const t = (a * Math.PI) / 4;
        for (let i = 0; i < 7; i++) {
            const z = 0.655 + i * 0.105,
                q = [Math.sin(t) * fl, HY - Math.cos(t) * fl, z];
            B.add(M.line, new THREE.BoxGeometry(0.026, 0.004, 0.074), q, [0, 0, t]);
        }
    }
    for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
            const z = 0.655 + i * 0.105;
            box(B, M.line, 0.004, 0.026, 0.074, s * fl, HY, z);
            box(B, M.edge, 0.006, 0.004, 0.074, s * fl, HY - 0.015, z);
        }
    B.add(
        M.rail,
        revSlab(
            [
                [0.96, 0.246],
                [1.38, 0.246],
                [1.38, 0.226],
                [0.96, 0.226],
            ],
            0.046,
            0
        )
    );
    B.to(ud.upperGroup);
    // --- 下の受け・弾倉の口・引き金・グリップ
    const L = revBaker();
    L.add(
        M.poly,
        revSlab(
            [
                [0.35, 0.124],
                [0.352, 0.01],
                [0.366, -0.14],
                [0.35, -0.158],
                [0.078, -0.2],
                [0.036, -0.08],
                [-0.06, -0.058],
                [-0.42, -0.058],
                [-0.42, 0.124],
            ],
            0.19,
            0.012
        )
    );
    L.add(
        M.metal,
        revSlab(
            [
                [0.376, -0.128],
                [0.374, -0.17],
                [0.066, -0.216],
                [0.062, -0.176],
            ],
            0.2,
            0.006
        )
    );
    panel(L, M.metal, 0.095, [
        [0.32, 0.085],
        [0.326, -0.095],
        [0.108, -0.128],
        [0.07, -0.03],
        [0.07, 0.085],
    ]);
    for (let i = 0; i < 3; i++)
        for (const s of [-1, 1]) box(L, M.line, 0.004, 0.12, 0.012, s * 0.1025, -0.02, 0.15 + i * 0.055, [-0.1, 0, 0]);
    for (const [y, z] of [
        [0.085, 0.02],
        [0.08, -0.385],
        [-0.01, -0.01],
    ])
        for (const s of [-1, 1]) L.add(M.pin, new THREE.CylinderGeometry(0.015, 0.015, 0.014, 8), [s * 0.097, y, z], X);
    L.add(M.edge, new THREE.CylinderGeometry(0.028, 0.028, 0.022, 8), [-0.1, 0.058, -0.255], X);
    L.add(
        M.edge,
        revSlab(
            [
                [-0.262, 0.046],
                [-0.262, 0.07],
                [-0.18, 0.074],
                [-0.17, 0.058],
                [-0.18, 0.044],
            ],
            0.014,
            0
        ),
        [-0.11, 0, 0]
    ); // 切り替えのつまみ
    L.add(M.edge, revSlab(R(0.02, 0.05, -0.03, 0.03), 0.03, 0.004), [0.092, 0, 0]);
    L.add(
        M.poly,
        revSlab(
            [
                [0.012, -0.06],
                [-0.018, -0.196],
                [-0.05, -0.226],
                [-0.222, -0.226],
                [-0.222, -0.206],
                [-0.06, -0.204],
                [-0.04, -0.186],
                [-0.014, -0.06],
            ],
            0.046,
            0
        )
    );
    L.add(
        M.edge,
        revSlab(
            [
                [-0.098, -0.05],
                [-0.098, -0.11],
                [-0.076, -0.168],
                [-0.092, -0.176],
                [-0.12, -0.12],
                [-0.126, -0.05],
            ],
            0.022,
            0
        )
    );
    L.add(
        M.poly,
        revSlab(
            [
                [-0.186, -0.05],
                [-0.206, -0.118],
                [-0.186, -0.16],
                [-0.202, -0.194],
                [-0.232, -0.214],
                [-0.316, -0.47],
                [-0.478, -0.424],
                [-0.404, -0.17],
                [-0.42, -0.12],
                [-0.392, -0.05],
            ],
            0.146,
            0.018
        )
    );
    L.add(
        M.rubber,
        revSlab(
            [
                [-0.308, -0.462],
                [-0.318, -0.496],
                [-0.496, -0.446],
                [-0.484, -0.412],
            ],
            0.158,
            0.008
        )
    );
    for (let i = 0; i < 4; i++)
        for (const s of [-1, 1])
            L.add(
                M.line,
                revSlab(
                    [
                        [-0.262 - i * 0.0165, -0.232 - i * 0.05],
                        [-0.266 - i * 0.0165, -0.246 - i * 0.05],
                        [-0.392 - i * 0.015, -0.21 - i * 0.05],
                        [-0.388 - i * 0.015, -0.196 - i * 0.05],
                    ],
                    0.005,
                    0
                ),
                [s * 0.0725, 0, 0]
            );
    L.to(ud.lowerGroup);
    // --- 銃身: 根元が少し太く、先に3段の穴の付いたブレーキ。先は中空
    const N = revBaker(),
        z1 = G.muzzleZ,
        hd = 0.043 * Math.cos(Math.PI / 8);
    N.add(
        M.edge,
        revLathe([
            [1.4, 0.0001],
            [1.4, 0.031],
            [1.5, 0.031],
            [1.516, 0.025],
            [1.785, 0.025],
            [1.785, 0.0001],
        ]),
        [0, Y, 0]
    );
    N.add(
        M.metal,
        revLathe([
            [1.778, 0.0001],
            [1.778, 0.034],
            [1.79, 0.04],
            [1.806, 0.043],
            [z1 - 0.012, 0.043],
            [z1, 0.036],
            [z1, 0.02],
            [z1 - 0.06, 0.019],
        ]),
        [0, Y, 0]
    );
    {
        const g = new THREE.CircleGeometry(0.021, 8);
        g.rotateZ(Math.PI / 8);
        N.add(M.hole, g, [0, Y, z1 - 0.05]);
    }
    for (let i = 0; i < 3; i++) {
        const z = 1.834 + i * 0.044;
        for (const s of [-1, 1]) box(N, M.line, 0.005, 0.03, 0.022, s * hd, Y, z);
        box(N, M.line, 0.03, 0.005, 0.022, 0, Y + hd, z);
    }
    N.to(ud.barrelGroup);
    ud.muzzleFlashMesh.position.set(0, Y, z1 + 0.16);
    ud.muzzleLightLocalPos.set(0, Y, z1 + 0.02);
    ud._muzzleLocal = new THREE.Vector3(0, Y, z1 + 0.02);
    // --- スコープ: 両端の開いた筒。のぞくと、筒の中を通して向こうが見える
    const S = revBaker(),
        Z = G.rearZ,
        F = G.frontZ,
        tube = (m, P) => S.add(m, revLathe(P, 16), [0, SY, 0]);
    tube(M.metal, [
        [-0.13, 0.054],
        [-0.115, 0.057],
        [0.4, 0.057],
        [0.575, 0.074],
        [0.6, 0.083],
        [F - 0.012, 0.083],
        [F, 0.078],
        [F, 0.071],
    ]);
    tube(M.poly, [
        [Z, 0.056],
        [Z, 0.061],
        [Z + 0.012, 0.066],
        [-0.15, 0.066],
        [-0.128, 0.057],
    ]);
    tube(M.inner, [
        [Z, 0.057],
        [-0.13, 0.0535],
        [0.4, 0.0535],
        [0.59, 0.072],
        [F, 0.072],
    ]);
    tube(M.edge, [
        [0.622, 0.0835],
        [0.622, 0.087],
        [0.638, 0.087],
        [0.638, 0.0835],
    ]);
    tube(M.edge, [
        [-0.232, 0.066],
        [-0.232, 0.069],
        [-0.22, 0.069],
        [-0.22, 0.066],
    ]);
    for (const z of [-0.04, 0.31]) {
        tube(M.rail, [
            [z - 0.032, 0.057],
            [z - 0.032, 0.067],
            [z + 0.032, 0.067],
            [z + 0.032, 0.057],
        ]);
        S.add(
            M.rail,
            burstPrism(
                [
                    [0, 0.414],
                    [0.034, 0.414],
                    [0.058, 0.385],
                    [0.058, 0.352],
                    [0, 0.352],
                ],
                z - 0.04,
                z + 0.04,
                0.005
            )
        );
        for (const s of [-1, 1]) {
            S.add(M.pin, new THREE.CylinderGeometry(0.01, 0.01, 0.012, 8), [s * 0.06, 0.369, z], X);
            box(S, M.rail, 0.02, 0.026, 0.05, s * 0.069, SY, z);
        }
    }
    {
        const cap = (rot, h) => {
            S.add(
                M.metal,
                new THREE.CylinderGeometry(0.031, 0.034, 0.03, 8),
                rot ? [0.07, SY, 0.135] : [0, SY + 0.07, 0.135],
                rot ? [0, 0, -Math.PI / 2] : [0, 0, 0]
            );
            S.add(
                M.rail,
                new THREE.CylinderGeometry(0.026, 0.028, h, 10),
                rot ? [0.082 + h / 2, SY, 0.135] : [0, SY + 0.082 + h / 2, 0.135],
                rot ? [0, 0, -Math.PI / 2] : [0, 0, 0]
            );
        };
        cap(false, 0.03);
        cap(true, 0.022);
    }
    S.to(ud.sightsGroup);
    // 右の面の、回るつまみ(眺めで回す)
    const kg = new THREE.Group(),
        Q = revBaker();
    Q.add(M.metal, new THREE.CylinderGeometry(0.034, 0.034, 0.02, 8), [0.012, 0, 0], X);
    Q.add(M.rail, new THREE.CylinderGeometry(0.03, 0.032, 0.032, 10), [-0.012, 0, 0], X);
    for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        box(Q, M.line, 0.026, 0.006, 0.006, -0.013, Math.cos(a) * 0.0305, Math.sin(a) * 0.0305, [a, 0, 0]);
    }
    box(Q, M.pin, 0.004, 0.02, 0.005, -0.029, 0.014, 0);
    Q.to(kg);
    kg.position.set(-0.077, SY, 0.135);
    ud.sightsGroup.add(kg);
    ud.scopeKnob = kg;
    // のぞいていない時だけ見えるレンズ(のぞく時は消して、向こうを見せる)
    const lens = new THREE.Group(),
        face = (z, r, flip) => {
            const g = new THREE.CircleGeometry(r, 16),
                p = g.attributes.position,
                col = new Float32Array(p.count * 3),
                a = new THREE.Color(0x0c2733),
                b = new THREE.Color(0x3f8fa8),
                c = new THREE.Color();
            for (let i = 0; i < p.count; i++) {
                c.copy(a).lerp(
                    b,
                    Math.max(0, Math.min(1, 0.45 + ((p.getX(i) * (flip ? 1 : -1) + p.getY(i)) / r) * 0.42))
                );
                col.set([c.r, c.g, c.b], i * 3);
            }
            g.setAttribute('color', new THREE.BufferAttribute(col, 3));
            if (flip) g.rotateY(Math.PI);
            const m = new THREE.Mesh(g, lensMat);
            m.position.set(0, SY, z);
            lens.add(m);
        },
        lensMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    lensMat.userData.wltShared = true;
    face(F - 0.03, 0.073, false);
    face(Z + 0.022, 0.056, true);
    ud.sightsGroup.add(lens);
    ud.scopeLens = lens;
    // --- 肩当て: 首・本体・頬当て・後ろの足・ゴム
    const K = revBaker();
    K.add(
        M.poly,
        burstPrism(
            [
                [0, 0.232],
                [0.04, 0.232],
                [0.056, 0.214],
                [0.056, 0.092],
                [0, 0.092],
            ],
            -0.76,
            -0.548,
            0.006
        )
    );
    K.add(
        M.poly,
        revSlab(
            [
                [-0.6, 0.222],
                [-0.606, 0.09],
                [-0.65, 0.028],
                [-0.985, 0.012],
                [-1.002, -0.098],
                [-1.075, -0.104],
                [-1.108, -0.06],
                [-1.108, 0.222],
            ],
            0.112,
            0.014
        )
    );
    panel(K, M.metal, 0.056, [
        [-0.68, 0.07],
        [-0.96, 0.056],
        [-0.98, 0.08],
        [-0.98, 0.15],
        [-0.95, 0.172],
        [-0.68, 0.172],
        [-0.655, 0.145],
        [-0.655, 0.1],
    ]);
    K.add(
        M.rail,
        burstPrism(
            [
                [0, 0.282],
                [0.03, 0.282],
                [0.058, 0.258],
                [0.058, 0.222],
                [0, 0.222],
            ],
            -0.99,
            -0.66,
            0.008
        )
    );
    for (const z of [-0.74, -0.91])
        for (const s of [-1, 1])
            K.add(M.pin, new THREE.CylinderGeometry(0.012, 0.012, 0.012, 8), [s * 0.059, 0.24, z], X);
    K.add(
        M.metal,
        revSlab(
            [
                [-1.1, 0.246],
                [-1.1, -0.05],
                [-1.126, -0.05],
                [-1.126, 0.246],
            ],
            0.112,
            0
        )
    );
    K.add(
        M.rubber,
        revSlab(
            [
                [-1.122, 0.25],
                [-1.122, -0.05],
                [-1.152, -0.058],
                [-1.164, 0.02],
                [-1.164, 0.18],
                [-1.152, 0.258],
            ],
            0.12,
            0.008
        )
    );
    for (let i = 0; i < 4; i++) box(K, M.line, 0.1, 0.007, 0.004, 0, 0.034 + i * 0.044, -1.1705);
    K.to(ud.stockGroup);
    // --- 引く取っ手(右の面)。中の遊底ごと動く
    const H = revBaker();
    box(H, M.edge, 0.12, 0.09, 0.3, 0, 0.25, 0.04);
    H.add(M.edge, new THREE.BoxGeometry(0.08, 0.026, 0.034), [-0.118, 0.25, 0.08]);
    H.add(
        M.rail,
        revLathe([
            [-0.045, 0.0001],
            [-0.045, 0.022],
            [-0.036, 0.027],
            [0.036, 0.027],
            [0.045, 0.022],
            [0.045, 0.0001],
        ]),
        [-0.196, 0.25, 0.08],
        [0, Math.PI / 2, 0]
    );
    H.to(ud.boltGroup);
    // --- 10発の細い弾倉
    const A = revBaker(),
        MG = ud.magazineGroup,
        inn = new THREE.Group();
    A.add(
        M.metal,
        revSlab(
            [
                [0.098, 0.23],
                [0.098, -0.19],
                [0.088, -0.23],
                [-0.098, -0.23],
                [-0.098, 0.23],
            ],
            0.1,
            0.007
        )
    );
    for (let i = 0; i < 4; i++)
        for (const s of [-1, 1]) {
            A.add(
                M.edge,
                revSlab(
                    [
                        [0.082, 0.052 - i * 0.066],
                        [-0.082, 0.052 - i * 0.066],
                        [-0.082, 0.04 - i * 0.066],
                        [0.082, 0.04 - i * 0.066],
                    ],
                    0.006,
                    0
                ),
                [s * 0.051, 0, 0]
            );
            box(A, M.line, 0.003, 0.018, 0.018, s * 0.0505, 0.018 - i * 0.066, -0.055);
        }
    A.add(
        M.poly,
        revSlab(
            [
                [0.124, -0.212],
                [0.116, -0.258],
                [-0.112, -0.258],
                [-0.112, -0.212],
            ],
            0.124,
            0.007
        )
    );
    A.to(inn);
    inn.position.set(0, -0.3, 0.23);
    inn.rotation.x = 0.1;
    MG.add(inn);
    // --- のぞく時に合わせる2点(見えない)
    const dot = (z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), M.line);
        m.position.set(0, SY - 0.002, z);
        m.visible = false;
        ud.sightsGroup.add(m);
        return m;
    };
    ud.adsRearSight = dot(Z);
    ud.adsFrontSight = dot(F);
    ud.selectorLever = null;
    ud.isDmr = true;
    ud.gun.magAmmo = ud.gun.maxAmmo = DMR.magSize;
    ud.gun.fireSelector = 1;
    return applyPlasticFinish(w);
}

const heldDmrModel = buildDmrModel();
WEAPON_REGISTRY.dmr = Object.assign({}, WEAPON_REGISTRY.ar, {
    key: 'dmr',
    buildModel: buildDmrModel,
});

WEAPON_REGISTRY.chainsaw = {
    key: 'chainsaw',

    refillAmmo: () => {
        chainsawState.fuel = CHAINSAW.fuelMax;
        chainsawState.cooldownLeft = 0;
        chainsawState.regenT = 0;
    },
    isRifle: false,
    buildModel: buildChainsawModel,
    scale: 1,
    armStretch: CHAINSAW_ARM_STRETCH,
    drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
    aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
};
WEAPON_REGISTRY.epistol = {
    key: 'epistol',
    refillAmmo: () => {},
    duelReserve: false,
    isRifle: false,
    buildModel: buildEnergyPistolModel,
    scale: 1,
    armStretch: 1.0,
    drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
    aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
};
