const BURST = {
    shots: 3,
    shotInterval: 0.065,
    burstDelay: 0.32,
    magSize: 24,
    equipDuration: 0.9,
};
const BURST_FALLOFF = { start: 6, end: 25, minDamage: 7 };
// ---------- バーストライフルのモデル ----------
// 黒に近い紺の角ばった作り。太い八角の銃身、上へ伸びた三角穴の照門、持ち手の付いた受け、弓なりの弾倉。座標は AR と同じ(AR_SCALE 前、+Z=銃口)
const BURST_GEO = { boreY: 0.17, muzzleZ: 1.42, rearSightZ: -0.3, frontSightZ: 0.84 };
const BURST_COLORS = {
    body: 0x2b3240,
    panel: 0x343c4c,
    dark: 0x1d222d,
    line: 0x07090d,
    rivet: 0x6a6c98,
    hole: 0x030406,
};
function isArFamilyKey(k) {
    return k === 'ar' || k === 'burst' || k === 'dmr';
}
function burstMaterials() {
    const C = BURST_COLORS,
        M = (color, r) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 0.06 });
    return {
        body: M(C.body, 0.72),
        panel: M(C.panel, 0.68),
        dark: M(C.dark, 0.78),
        rivet: M(C.rivet, 0.5),
        line: new THREE.MeshBasicMaterial({ color: C.line }),
        hole: new THREE.MeshBasicMaterial({ color: C.hole }),
    };
}
// 前から見た形 [x, y](右半分だけ書く。左は写す)を、z0〜z1 の柱にする
function burstPrism(half, z0, z1, bv) {
    const p = half.concat(
            half
                .slice()
                .reverse()
                .filter((q) => q[0] > 0.0001)
                .map((q) => [-q[0], q[1]])
        ),
        s = new THREE.Shape(p.map((q) => new THREE.Vector2(q[0], q[1]))),
        b = bv || 0;
    const g = new THREE.ExtrudeGeometry(s, {
        depth: z1 - z0 - b * 2,
        bevelEnabled: b > 0,
        bevelThickness: b,
        bevelSize: b,
        bevelOffset: -b,
        bevelSegments: 1,
        curveSegments: 1,
    });
    g.translate(0, 0, z0 + b);
    return g;
}
// 弾倉。前へ反った弓なりで、横に3本の溝。原点は差し込み口
const BURST_MAG = [
    [0.11, 0.045, 0],
    [0.114, -0.12, 0.004],
    [0.12, -0.25, 0.022],
    [0.128, -0.37, 0.054],
    [0.14, -0.48, 0.098],
]; // [前後の半分, 高さ, 前へのずれ]
function buildBurstMagazine(M) {
    const g = new THREE.Group(),
        B = revBaker(),
        K = BURST_MAG,
        tilt = Math.atan2(K[4][2] - K[3][2], K[3][1] - K[4][1]);
    B.add(
        M.body,
        revSlab(
            K.map((k) => [k[2] + k[0], k[1]]).concat(
                K.slice()
                    .reverse()
                    .map((k) => [k[2] - k[0], k[1]])
            ),
            0.165,
            0.014
        )
    );
    for (const o of [-0.055, 0, 0.055]) {
        // 溝: 弾倉の反りに沿わせる
        const P = K.slice(1).map((k, i) => [
                k[2] + o * (1 + i * 0.12),
                k[1] - o * 0.35 + (i === 0 ? 0.03 : i === 3 ? 0.035 : 0),
            ]),
            w = 0.0065,
            e = P.map((p) => [p[0] + w, p[1]]).concat(
                P.slice()
                    .reverse()
                    .map((p) => [p[0] - w, p[1]])
            );
        for (const s of [-1, 1]) B.add(M.line, revSlab(e, 0.004, 0), [s * 0.0835, 0, 0]);
    }
    B.add(M.dark, new THREE.BoxGeometry(0.205, 0.085, 0.33), [0, -0.505, 0.112], [-tilt, 0, 0]);
    B.to(g);
    return g;
}
function burstMagRounds(brass, tip) {
    // 弾倉の口に見えている弾
    const g = new THREE.Group(),
        B = revBaker();
    B.add(
        brass,
        revLathe([
            [-0.085, 0.0001],
            [-0.085, 0.024],
            [0.035, 0.024],
            [0.05, 0.014],
        ]),
        [0.022, 0.058, 0]
    );
    B.add(
        tip,
        revLathe([
            [0.05, 0.014],
            [0.095, 0.0001],
        ]),
        [0.022, 0.058, 0]
    );
    B.add(
        brass,
        revLathe([
            [-0.085, 0.0001],
            [-0.085, 0.024],
            [0.035, 0.024],
            [0.05, 0.014],
        ]),
        [-0.022, 0.034, 0]
    );
    B.add(
        tip,
        revLathe([
            [0.05, 0.014],
            [0.095, 0.0001],
        ]),
        [-0.022, 0.034, 0]
    );
    B.to(g);
    return g;
}
function buildBurstRifleModel() {
    const w = buildArBaseModel(),
        ud = w.userData,
        G = BURST_GEO,
        M = burstMaterials(),
        Y = G.boreY;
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
        rivet = (hw, y, z, r) => {
            for (const s of [-1, 1])
                B.add(
                    M.rivet,
                    new THREE.CylinderGeometry(r || 0.02, r || 0.02, 0.018, 8),
                    [s * (hw + 0.004), y, z],
                    [0, 0, Math.PI / 2]
                );
        };
    // 横の面に貼る矢羽の板。黒い縁をひと回り大きく敷いて、線に見せる
    const chevron = (hw, z0, z1, y0, y1, d, side) => {
        const f = (e) => {
            const m = (y0 + y1) / 2;
            return [
                [z0 - e, y0 - e],
                [z1 + e * 0.6, y0 - e],
                [z1 + d + e * 1.2, m],
                [z1 + e * 0.6, y1 + e],
                [z0 - e, y1 + e],
                [z0 + d - e * 0.6, m],
            ];
        };
        for (const s of side ? [side] : [-1, 1]) // 左の面の後ろ側は排莢口なので空ける
        {
            B.add(M.line, revSlab(f(0.013).slice().reverse(), 0.012, 0), [s * (hw - 0.001), 0, 0]);
            B.add(M.panel, revSlab(f(0).slice().reverse(), 0.024, 0), [s * hw, 0, 0]);
        }
    };
    // --- 前の板: 上は八角、くびれて、下も角ばった塊
    B.add(
        M.dark,
        burstPrism(
            [
                [0, 0.385],
                [0.09, 0.385],
                [0.176, 0.29],
                [0.176, 0.17],
                [0.128, 0.075],
                [0.158, -0.035],
                [0.09, -0.125],
                [0, -0.15],
            ],
            0.8,
            0.895,
            0.01
        )
    );
    // --- 筒の覆い: 上の太い八角と、下の細い段
    B.add(
        M.body,
        burstPrism(
            [
                [0, 0.36],
                [0.075, 0.36],
                [0.138, 0.29],
                [0.138, 0.16],
                [0.095, 0.085],
                [0, 0.085],
            ],
            0.3,
            0.81
        )
    );
    B.add(
        M.dark,
        burstPrism(
            [
                [0, 0.1],
                [0.1, 0.1],
                [0.118, 0.03],
                [0.08, -0.06],
                [0, -0.06],
            ],
            0.3,
            0.81
        )
    );
    chevron(0.136, 0.41, 0.715, 0.175, 0.282, 0.035);
    // --- 真ん中の帯
    B.add(
        M.dark,
        burstPrism(
            [
                [0, 0.38],
                [0.082, 0.38],
                [0.154, 0.3],
                [0.154, 0.08],
                [0.12, -0.075],
                [0, -0.075],
            ],
            0.27,
            0.33,
            0.006
        )
    );
    // --- 受け
    B.add(
        M.body,
        burstPrism(
            [
                [0, 0.365],
                [0.078, 0.365],
                [0.14, 0.3],
                [0.14, 0.055],
                [0.11, 0.01],
                [0, 0.01],
            ],
            -0.42,
            0.28
        )
    );
    chevron(0.138, -0.02, 0.17, 0.165, 0.285, 0.035);
    chevron(0.138, -0.18, -0.1, 0.165, 0.285, 0.035, -1);
    B.add(
        M.dark,
        burstPrism(
            [
                [0, 0.378],
                [0.08, 0.378],
                [0.152, 0.305],
                [0.152, 0.06],
                [0.112, 0.0],
                [0, 0.0],
            ],
            -0.33,
            -0.255,
            0.006
        )
    );
    B.add(M.line, new THREE.BoxGeometry(0.012, 0.02, 0.27), [-0.137, 0.33, 0.105]); // 引く取っ手の溝
    // --- 弾倉の受け口(横から見ると角を落とした板)
    B.add(
        M.body,
        revSlab(
            [
                [0.355, 0.06],
                [0.355, -0.03],
                [0.315, -0.095],
                [-0.06, -0.19],
                [-0.15, -0.13],
                [-0.2, 0.06],
            ],
            0.25,
            0.014
        )
    );
    rivet(0.125, -0.01, 0.27, 0.024);
    rivet(0.125, -0.12, -0.03, 0.024);
    // --- 前の照準: 後ろへ倒れた台に、三角の穴。上は溝
    B.add(
        M.body,
        revSlab(
            [
                [0.88, 0.34],
                [0.88, 0.6],
                [0.75, 0.6],
                [0.575, 0.34],
            ],
            0.17,
            0.012,
            [
                [0.835, 0.4],
                [0.7, 0.4],
                [0.785, 0.545],
                [0.835, 0.545],
            ]
        )
    );
    for (const s of [-1, 1])
        B.add(
            M.body,
            revSlab(
                [
                    [0.88, 0.58],
                    [0.88, 0.69],
                    [0.8, 0.69],
                    [0.73, 0.58],
                ],
                0.052,
                0.008
            ),
            [s * 0.059, 0, 0]
        );
    rivet(0.085, 0.375, 0.85);
    rivet(0.085, 0.375, 0.64);
    rivet(0.085, 0.575, 0.79);
    // --- 持ち手の付いた後ろの照準
    B.add(
        M.body,
        revSlab(
            [
                [0.02, 0.34],
                [0.02, 0.5],
                [-0.04, 0.56],
                [-0.3, 0.56],
                [-0.37, 0.5],
                [-0.37, 0.34],
            ],
            0.15,
            0.012,
            [
                [-0.04, 0.39],
                [-0.31, 0.39],
                [-0.31, 0.48],
                [-0.28, 0.51],
                [-0.07, 0.51],
                [-0.04, 0.48],
            ]
        )
    );
    for (const s of [-1, 1])
        for (const z of [-0.055, -0.3]) B.add(M.body, new THREE.BoxGeometry(0.048, 0.06, 0.07), [s * 0.051, 0.58, z]);
    rivet(0.075, 0.365, -0.005, 0.015);
    rivet(0.075, 0.365, -0.345, 0.015);
    rivet(0.075, 0.5, -0.345, 0.015);
    // --- 肩当て: 首と、大きい角ばった板
    B.add(
        M.body,
        burstPrism(
            [
                [0, 0.31],
                [0.085, 0.31],
                [0.115, 0.25],
                [0.115, 0.06],
                [0.08, -0.12],
                [0, -0.12],
            ],
            -0.64,
            -0.41
        )
    );
    chevron(0.113, -0.57, -0.48, 0.08, 0.23, 0.03);
    B.add(
        M.dark,
        burstPrism(
            [
                [0, 0.365],
                [0.085, 0.365],
                [0.14, 0.3],
                [0.14, -0.11],
                [0.085, -0.19],
                [0, -0.19],
            ],
            -0.715,
            -0.625,
            0.012
        )
    );
    // --- グリップと引き金
    B.add(
        M.dark,
        revSlab(
            [
                [-0.215, 0.03],
                [-0.255, -0.16],
                [-0.31, -0.37],
                [-0.5, -0.34],
                [-0.43, -0.12],
                [-0.405, 0.03],
            ],
            0.15,
            0.02
        )
    );
    B.add(
        M.line,
        revSlab(
            [
                [-0.11, -0.08],
                [-0.12, -0.19],
                [-0.14, -0.2],
                [-0.15, -0.08],
            ].reverse(),
            0.022,
            0
        )
    );
    B.add(
        M.dark,
        revSlab(
            [
                [-0.055, -0.15],
                [-0.08, -0.245],
                [-0.24, -0.245],
                [-0.24, -0.225],
                [-0.095, -0.225],
                [-0.075, -0.15],
            ].reverse(),
            0.05,
            0
        )
    );
    B.to(ud.upperGroup);
    // --- 銃身: 太い八角の筒。先は黒い穴
    const N = revBaker();
    N.add(
        M.dark,
        revLathe([
            [0.86, 0.072],
            [G.muzzleZ - 0.01, 0.072],
            [G.muzzleZ, 0.066],
            [G.muzzleZ, 0.048],
            [G.muzzleZ - 0.09, 0.046],
        ]),
        [0, Y, 0]
    );
    {
        const g = new THREE.CircleGeometry(0.047, 8);
        g.rotateZ(Math.PI / 8);
        N.add(M.hole, g, [0, Y, G.muzzleZ - 0.07]);
    }
    N.to(ud.barrelGroup);
    ud.muzzleFlashMesh.position.set(0, Y, G.muzzleZ + 0.16);
    ud.muzzleLightLocalPos.set(0, Y, G.muzzleZ + 0.02);
    // --- 引く取っ手(右側。撃つたびに前後する)
    const H = revBaker();
    H.add(M.rivet, new THREE.BoxGeometry(0.085, 0.03, 0.04), [-0.17, 0.33, 0.215]);
    H.add(M.dark, new THREE.BoxGeometry(0.04, 0.048, 0.062), [-0.215, 0.33, 0.215]);
    H.to(ud.boltGroup);
    // --- 弾倉
    const mag = buildBurstMagazine(M),
        rounds = burstMagRounds(ud.brassMat, ud.tipMat);
    mag.add(rounds);
    mag.position.set(0, -0.05, 0.165);
    ud.magazineGroup.add(mag);
    // --- のぞく時に合わせる2点
    const dot = (y, z, h, vis) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.014, h, 0.014), M.rivet);
        m.position.set(0, y, z);
        m.visible = vis;
        ud.sightsGroup.add(m);
        return m;
    };
    ud.adsRearSight = dot(0.585, G.rearSightZ, 0.02, false);
    ud.adsFrontSight = dot(0.625, G.frontSightZ, 0.06, true);
    ud.selectorLever = null;
    ud.isBurst = true;
    ud.gun.magAmmo = ud.gun.maxAmmo = BURST.magSize;
    ud.gun.fireSelector = 1;
    ud.burstRounds = rounds;
    return applyPlasticFinish(w);
}
function buildBurstSpareMagazineModel() {
    const g = new THREE.Group();
    g.scale.setScalar(0.27);
    return applyPlasticFinish(g); // 今は使わない(リロードは gmo)
}

const UZI_AIM_POSE_CONFIG = Object.assign({}, AIM_POSE_CONFIG, {
    shoulderAngle: -1.771,
    shoulderYaw: -0.132,
    elbowAngle: 0.861,
    elbowYaw: 0.878,
    wristAngle: 0.205,
    wristYaw: 0.478,
    offShoulderAngle: -1.331,
    offShoulderYaw: 0.274,
    offElbowAngle: -0.3,
    offElbowYaw: 1.415,
    offWristAngle: -0.972,
    offWristYaw: -0.065,
});

const UZI_DRAW_POSE_CONFIG = Object.assign({}, PISTOL_DRAW_POSE_CONFIG, {
    shoulderAngle: -1.2,
    offShoulderAngle: -1.4,
    offShoulderYaw: 0.35,
});
const heldUziModel = buildUziModel();
WEAPON_REGISTRY.uzi = {
    key: 'uzi',
    refillAmmo: roundRefillUzi,
    duelReserve: true,
    isRifle: false,
    buildModel: buildUziModel,
    scale: 1,
    armStretch: UZI_ARM_STRETCH,

    drawPoseConfig: UZI_DRAW_POSE_CONFIG,
    aimPoseConfig: UZI_AIM_POSE_CONFIG,
};
const heldBurstModel = buildBurstRifleModel();

const BURST_DRAW_POSE_CONFIG = Object.assign({}, AR_DRAW_POSE_CONFIG, {
    shoulderAngle: -1.6,
    shoulderYaw: 0.6,
    elbowAngle: 0.5,
    offShoulderAngle: -1.4,
    offShoulderYaw: 0.2,
});
WEAPON_REGISTRY.burst = Object.assign({}, WEAPON_REGISTRY.ar, {
    key: 'burst',
    buildModel: buildBurstRifleModel,
    drawPoseConfig: BURST_DRAW_POSE_CONFIG,
});
