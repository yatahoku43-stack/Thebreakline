const GUNBLADE = {
    range: 2.6,
    coneDeg: 75,
    swingDuration: 0.46,
    hitAt: 0.4,
    cooldown: 0.52,
    damageBody: 35,
    damageHead: 50,
    magSize: 12,
    reserve: 0,
    shotCooldown: 0.75,
    reloadDuration: 1.2,
    dashDistance: 4.8,
    dashSpeed: 30,
    dashMaxTime: 0.32,
    dashStepMax: 0.12,
    dashCooldown: 1.5,
    equipDuration: 0.55,
    moveSpeedMul: 0.95,
};
// ---------- ガンブレードのモデル ----------
// 参考の形: 大きな刃の背に短い銃身を沿わせ、後ろは切り詰めた散弾銃の肩当てを握る。実寸(m)、+Z=銃口、原点は握りの付け根
// 動く部品: 上のふた(gate。前が軸で跳ね上がる)・撃鉄・引き金・弾(shell)
const GB_GEO = {
    boreY: 0.104,
    muzzleZ: 0.605,
    spineY: 0.088,
    gate: [0, 0.112, 0.146],
    chamber: [0, 0.106, 0.092],
    tip: 0.945,
};
function gbMaterials() {
    const env = revolverStudioEnvMap(),
        M = (color, r, m, k) => {
            const t = new THREE.MeshStandardMaterial({
                color,
                roughness: r,
                metalness: m,
                envMap: env,
                envMapIntensity: k,
            });
            t.userData.plasticFinished = true;
            return t;
        };
    return {
        flat: M(0xd6d3ea, 0.5, 0.06, 0.4),
        bevel: M(0xa6a6c6, 0.46, 0.08, 0.4),
        body: M(0x1d2731, 0.62, 0.1, 0.18),
        dark: M(0x0f141a, 0.72, 0.08, 0.1),
        edge: M(0x36434f, 0.56, 0.12, 0.22),
        pin: M(0x7d8796, 0.46, 0.25, 0.34),
        red: M(0xc23a1e, 0.55, 0.05, 0.12),
        brass: M(0xd9a63a, 0.32, 0.8, 1.0),
    };
}
function buildGbShell(M) {
    // 弾。真ん中が原点、+Zが前
    const g = new THREE.Group(),
        b = revBaker();
    b.add(
        M.red,
        revLathe([
            [-0.012, 0.0001],
            [-0.012, 0.0118],
            [0.029, 0.0118],
            [0.033, 0.008],
            [0.033, 0.0001],
        ])
    );
    b.add(
        M.brass,
        revLathe([
            [-0.033, 0.0001],
            [-0.033, 0.0142],
            [-0.029, 0.0142],
            [-0.029, 0.0124],
            [-0.011, 0.0124],
            [-0.011, 0.0001],
        ])
    );
    b.to(g);
    return g;
}
function buildGunbladeModel() {
    const wrapper = new THREE.Group(),
        body = new THREE.Group(),
        M = gbMaterials(),
        G = GB_GEO,
        B = revBaker(),
        X = [0, 0, Math.PI / 2];
    wrapper.add(body);
    // --- 刃: 平らな面と、刃先へ薄くなる斜めの面。背は銃身と平行でまっすぐ
    const T = 0.0072,
        S = G.spineY,
        inner = [
            [0.166, 0.006],
            [0.4, -0.014],
            [0.56, -0.026],
            [0.655, -0.014],
            [0.775, 0.022],
            [G.tip, S],
        ],
        edge = [
            [0.174, -0.046],
            [0.42, -0.078],
            [0.585, -0.106],
            [0.69, -0.098],
            [0.805, -0.044],
            [G.tip, S],
        ];
    B.add(M.flat, revSlab([[0.15, S]].concat(inner), T * 2, 0));
    {
        const v = [],
            P = (x, p) => [x, p[1], p[0]],
            tri = (a, b, c) => v.push(...a, ...b, ...c);
        for (let i = 0; i < inner.length - 1; i++) {
            const a = inner[i],
                b = inner[i + 1],
                c = edge[i],
                d = edge[i + 1];
            for (const s of [1, -1]) {
                const A = P(s * T, a),
                    Q = P(s * T, b),
                    C = P(0, c),
                    D = P(0, d);
                if (s > 0) {
                    tri(A, C, Q);
                    tri(Q, C, D);
                } else {
                    tri(A, Q, C);
                    tri(Q, D, C);
                }
            }
        }
        tri(P(-T, inner[0]), P(0, edge[0]), P(T, inner[0]));
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
        B.add(M.bevel, g);
    }
    // --- 銃身: 背の上に乗る。前の半分は太い筒。先は中空
    const Y = G.boreY,
        z1 = G.muzzleZ;
    B.add(
        M.body,
        revLathe(
            [
                [0.14, 0.0001],
                [0.14, 0.0165],
                [0.425, 0.0165],
                [0.425, 0.0001],
            ],
            10
        ),
        [0, Y, 0]
    );
    B.add(
        M.dark,
        revLathe(
            [
                [0.418, 0.0001],
                [0.418, 0.0195],
                [0.424, 0.0218],
                [z1 - 0.006, 0.0218],
                [z1, 0.019],
                [z1, 0.0125],
                [z1 - 0.05, 0.012],
            ],
            10
        ),
        [0, Y, 0]
    );
    {
        const c = new THREE.CircleGeometry(0.0128, 10);
        B.add(M.dark, c, [0, Y, z1 - 0.045]);
    }
    for (const z of [0.445, 0.575])
        B.add(
            M.edge,
            revLathe(
                [
                    [z, 0.0215],
                    [z, 0.0232],
                    [z + 0.01, 0.0232],
                    [z + 0.01, 0.0215],
                ],
                10
            ),
            [0, Y, 0]
        );
    for (const z of [0.245, 0.375]) {
        B.add(
            M.edge,
            revSlab(
                [
                    [z - 0.014, 0.128],
                    [z + 0.014, 0.128],
                    [z + 0.018, 0.07],
                    [z - 0.018, 0.07],
                ],
                0.026,
                0.003
            )
        );
        for (const s of [-1, 1])
            B.add(M.pin, new THREE.CylinderGeometry(0.0045, 0.0045, 0.005, 8), [s * 0.0135, 0.078, z], X);
    } // 刃と銃身をつなぐ帯
    B.add(
        M.dark,
        revSlab(
            [
                [0.452, 0.124],
                [0.48, 0.124],
                [0.474, 0.15],
                [0.462, 0.15],
            ],
            0.007,
            0
        )
    );
    for (const s of [-1, 1])
        B.add(
            M.dark,
            revSlab(
                [
                    [0.452, 0.122],
                    [0.48, 0.122],
                    [0.478, 0.142],
                    [0.458, 0.142],
                ],
                0.004,
                0
            ),
            [s * 0.012, 0, 0]
        ); // 前の照準
    // --- 受け: 角を落とした箱。上に弾の入る溝
    B.add(
        M.body,
        revSlab(
            [
                [0.16, 0.094],
                [0.166, 0.04],
                [0.128, 0.01],
                [0.036, 0.002],
                [-0.014, 0.03],
                [-0.026, 0.082],
                [-0.006, 0.098],
                [0.15, 0.098],
            ],
            0.05,
            0.006
        )
    );
    for (const s of [-1, 1]) {
        B.add(M.body, new THREE.BoxGeometry(0.008, 0.018, 0.112), [s * 0.0195, 0.104, 0.096]);
        B.add(
            M.edge,
            revSlab(
                [
                    [0.146, 0.08],
                    [0.15, 0.046],
                    [0.12, 0.024],
                    [0.046, 0.018],
                    [0.036, 0.04],
                    [0.052, 0.08],
                ],
                0.004,
                0
            ),
            [s * 0.0258, 0, 0]
        );
        for (const [z, y] of [
            [0.132, 0.062],
            [0.012, 0.052],
            [0.06, 0.032],
        ])
            B.add(M.pin, new THREE.CylinderGeometry(0.005, 0.005, 0.006, 8), [s * 0.027, y, z], X);
    }
    B.add(M.dark, new THREE.BoxGeometry(0.031, 0.004, 0.11), [0, 0.0985, 0.096]);
    B.add(M.body, new THREE.BoxGeometry(0.047, 0.022, 0.018), [0, 0.105, 0.031]);
    B.add(
        M.edge,
        revSlab(
            [
                [0.196, 0.076],
                [0.204, 0.01],
                [0.18, -0.022],
                [0.15, 0.01],
                [0.15, 0.076],
            ],
            0.026,
            0.004
        )
    );
    for (const y of [0.058, 0.014])
        for (const s of [-1, 1])
            B.add(M.pin, new THREE.CylinderGeometry(0.0055, 0.0055, 0.005, 8), [s * 0.0135, y, 0.18], X); // 刃の根元を挟む板
    B.add(
        M.dark,
        revSlab(
            [
                [0.112, 0.012],
                [0.104, -0.03],
                [0.08, -0.044],
                [0.036, -0.04],
                [0.02, -0.018],
                [0.024, 0.012],
            ],
            0.012,
            0.002,
            [
                [0.1, 0.006],
                [0.032, 0.006],
                [0.03, -0.014],
                [0.042, -0.031],
                [0.076, -0.034],
                [0.094, -0.024],
            ]
        )
    ); // 用心金
    // --- 握り: 切り詰めた肩当て。前に指のくぼみ、後ろは段の付いた背中、底は板
    B.add(
        M.body,
        revSlab(
            [
                [0.03, 0.022],
                [0.016, -0.03],
                [-0.006, -0.062],
                [-0.01, -0.092],
                [0.01, -0.116],
                [-0.006, -0.146],
                [-0.026, -0.206],
                [-0.148, -0.16],
                [-0.128, -0.128],
                [-0.1, -0.112],
                [-0.096, -0.082],
                [-0.066, -0.052],
                [-0.052, 0.0],
                [-0.036, 0.036],
                [-0.022, 0.066],
                [0.03, 0.066],
            ],
            0.04,
            0.007
        )
    );
    B.add(
        M.edge,
        revSlab(
            [
                [-0.03, -0.12],
                [-0.04, -0.168],
                [-0.112, -0.142],
                [-0.09, -0.118],
            ],
            0.0425,
            0
        )
    );
    B.add(
        M.dark,
        revSlab(
            [
                [-0.02, -0.196],
                [-0.026, -0.218],
                [-0.162, -0.166],
                [-0.152, -0.146],
            ],
            0.046,
            0.004
        )
    );
    for (let i = 0; i < 3; i++)
        B.add(
            M.dark,
            revSlab(
                [
                    [-0.002 - i * 0.012, -0.012 - i * 0.022],
                    [-0.004 - i * 0.012, -0.018 - i * 0.022],
                    [-0.046 - i * 0.012, -0.004 - i * 0.022],
                    [-0.044 - i * 0.012, 0.002 - i * 0.022],
                ],
                0.0412,
                0
            )
        ); // 滑り止めの溝
    B.to(body);
    // --- 動く部品
    const gate = new THREE.Group(),
        Q = revBaker();
    gate.position.set(...G.gate);
    Q.add(
        M.edge,
        burstPrism(
            [
                [0, 0.016],
                [0.01, 0.016],
                [0.0225, 0.006],
                [0.0225, 0.002],
                [0, 0.002],
            ],
            -0.106,
            0.006,
            0
        )
    );
    Q.add(
        M.dark,
        revSlab(
            [
                [-0.098, 0.014],
                [-0.084, 0.014],
                [-0.088, 0.028],
                [-0.096, 0.028],
            ],
            0.024,
            0
        )
    );
    Q.add(M.pin, new THREE.CylinderGeometry(0.005, 0.005, 0.05, 8), [0, 0.004, 0.002], X);
    Q.to(gate);
    body.add(gate);
    const hammer = new THREE.Group(),
        H = revBaker();
    hammer.position.set(0, 0.086, 0.002);
    H.add(
        M.dark,
        revSlab(
            [
                [0.012, -0.004],
                [0.014, 0.03],
                [-0.004, 0.044],
                [-0.03, 0.05],
                [-0.034, 0.042],
                [-0.014, 0.032],
                [-0.01, -0.004],
            ],
            0.013,
            0.002
        )
    );
    H.to(hammer);
    body.add(hammer);
    const trigger = new THREE.Group(),
        R = revBaker();
    trigger.position.set(0, 0.008, 0.066);
    R.add(
        M.edge,
        revSlab(
            [
                [0.006, 0.002],
                [0.002, -0.02],
                [0.008, -0.032],
                [0.0, -0.032],
                [-0.008, -0.016],
                [-0.006, 0.002],
            ],
            0.008,
            0
        )
    );
    R.to(trigger);
    body.add(trigger);
    const shell = buildGbShell(M);
    shell.position.set(...G.chamber);
    body.add(shell);
    // --- 発射の火
    const flashMat = new THREE.MeshBasicMaterial({
            color: 0xffb54a,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        }),
        flash = new THREE.Group();
    for (const r of [0, Math.PI / 2]) {
        const a = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.085), flashMat);
        a.rotation.y = Math.PI / 2;
        a.rotation.x = r;
        a.position.z = 0.11;
        flash.add(a);
        const b = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), flashMat);
        b.rotation.z = r + Math.PI / 4;
        flash.add(b);
    }
    flash.position.set(0, Y, z1 + 0.01);
    flash.visible = false;
    flash.traverse((o) => {
        o.raycast = () => {};
    });
    body.add(flash);
    wrapper.userData = {
        isGunblade: true,
        isHd: 'gunblade',
        rightHanded: true,
        oneHanded: true,
        ownViewRig: true,
        isRifle: false,
        body,
        flash,
        gate,
        hammer,
        trigger,
        shell,
        gun: {
            magAmmo: GUNBLADE.magSize,
            maxAmmo: GUNBLADE.magSize,
            reserve: GUNBLADE.reserve,
            chamber: 'EMPTY',
            isMagIn: true,
            lastFireTime: -999,
            reloading: false,
        },
    };
    return wrapper;
}
function roundRefillGunblade(gunData) {
    const g = gunData.gun;
    g.magAmmo = GUNBLADE.magSize;
    g.reserve = GUNBLADE.reserve;
    g.reloading = false;
    if (gunData === heldGunbladeModel.userData) resetGunbladeLocalState();
}
const heldGunbladeModel = buildGunbladeModel();
WEAPON_REGISTRY.gunblade = {
    key: 'gunblade',
    refillAmmo: roundRefillGunblade,
    duelReserve: false,
    isRifle: false,
    buildModel: buildGunbladeModel,
    scale: 1,
    armStretch: 1.0,
    drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
    aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
};

const GL_AIM_POSE_CONFIG = Object.assign({}, CROSSBOW_AIM_POSE_CONFIG, {
    shoulderAngle: -1.834,
    shoulderYaw: 0.144,
    elbowAngle: 1.744,
    elbowYaw: 1.024,
    wristAngle: 0.626,
    wristYaw: 0.189,
    offShoulderAngle: -1.408,
    offShoulderYaw: 0.363,
    offElbowAngle: 0.185,
    offElbowYaw: -1.433,
    offWristAngle: 0.13,
    offWristYaw: 0.772,
});

const GL_DRAW_POSE_CONFIG = Object.assign({}, AR_DRAW_POSE_CONFIG, {
    shoulderAngle: -1.15,
    offShoulderAngle: -1.2,
    offShoulderYaw: 0.6,
});
const heldGlModel = buildGrenadeLauncherModel();
WEAPON_REGISTRY.launcher = {
    key: 'launcher',
    refillAmmo: roundRefillGl,
    duelReserve: false,
    isRifle: false,
    buildModel: buildGrenadeLauncherModel,
    scale: GL_SCALE,
    armStretch: GL_ARM_STRETCH,
    drawPoseConfig: GL_DRAW_POSE_CONFIG,
    aimPoseConfig: GL_AIM_POSE_CONFIG,
};
// ---------- アサルトライフルのモデル ----------
// 明るいオレンジの角ばった受けに、黒い紺の銃身・弾倉。前後とも輪の照準で、のぞくと2つの輪が重なる。土台は buildArBaseModel(バースト・DMR と共用)
const ARN_GEO = { boreY: 0.17, muzzleZ: 1.5, sightY: 0.505, rearZ: -0.27, frontZ: 0.8 };
const ARN_COLORS = { tan: 0xf2a262, low: 0xe98b49, dark: 0x1e2632, line: 0x0d1118, rivet: 0x9293bd };
function buildARModel() {
    const w = buildArBaseModel(),
        ud = w.userData,
        G = ARN_GEO,
        K = ARN_COLORS,
        Y = G.boreY,
        SY = G.sightY,
        T = (color, r) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 0.06 });
    const M = {
        tan: T(K.tan, 0.66),
        low: T(K.low, 0.7),
        dark: T(K.dark, 0.72),
        rivet: T(K.rivet, 0.5),
        line: new THREE.MeshBasicMaterial({ color: K.line }),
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
        slot = (hw, P, sides) => {
            // 横の面の黒いくぼみ: 縁の線と、少し沈んだ板
            const cz = P.reduce((a, p) => a + p[0], 0) / P.length,
                cy = P.reduce((a, p) => a + p[1], 0) / P.length,
                out = P.map((p) => [p[0] + Math.sign(p[0] - cz) * 0.01, p[1] + Math.sign(p[1] - cy) * 0.01]);
            for (const s of sides || [-1, 1]) {
                B.add(M.line, revSlab(out, 0.008, 0), [s * hw, 0, 0]);
                B.add(M.dark, revSlab(P, 0.014, 0), [s * hw, 0, 0]);
            }
        },
        rivet = (hw, y, z, r) => {
            for (const s of [-1, 1])
                B.add(
                    M.rivet,
                    new THREE.CylinderGeometry(r, r, 0.02, 8),
                    [s * (hw + 0.004), y, z],
                    [0, 0, Math.PI / 2]
                );
        };
    const R = (z0, z1, y0, y1) => [
        [z0, y0],
        [z1, y0],
        [z1, y1],
        [z0, y1],
    ];
    // --- 受け: 下の広い箱と、上の細い段
    B.add(
        M.tan,
        burstPrism(
            [
                [0, 0.375],
                [0.086, 0.375],
                [0.086, 0.285],
                [0.126, 0.285],
                [0.126, 0.08],
                [0.11, 0.062],
                [0, 0.062],
            ],
            -0.42,
            0.73,
            0.008
        )
    );
    slot(0.086, R(0.53, 0.655, 0.3, 0.352));
    slot(0.086, R(0.365, 0.48, 0.3, 0.352));
    slot(0.086, R(-0.33, -0.1, 0.3, 0.352), [1]);
    slot(0.126, [
        [0.39, 0.165],
        [0.42, 0.11],
        [0.655, 0.11],
        [0.69, 0.14],
        [0.69, 0.215],
        [0.66, 0.248],
        [0.42, 0.248],
        [0.39, 0.22],
    ]);
    slot(0.126, R(0.1, 0.33, 0.12, 0.235));
    // --- 前の下に付いた黒いくさび
    B.add(
        M.dark,
        burstPrism(
            [
                [0, 0.075],
                [0.104, 0.075],
                [0.07, 0.004],
                [0, 0.004],
            ],
            0.3,
            0.64,
            0.01
        )
    );
    B.add(
        M.dark,
        revSlab(
            [
                [0.7, 0.075],
                [0.64, 0.01],
                [0.64, 0.075],
            ],
            0.13,
            0
        )
    );
    B.add(
        M.dark,
        revSlab(
            [
                [0.3, 0.075],
                [0.3, 0.01],
                [0.23, 0.075],
            ],
            0.13,
            0
        )
    );
    // --- 後ろの黒い帯
    B.add(
        M.dark,
        burstPrism(
            [
                [0, 0.4],
                [0.092, 0.4],
                [0.146, 0.32],
                [0.146, 0.03],
                [0.105, -0.045],
                [0, -0.045],
            ],
            -0.5,
            -0.41,
            0.01
        )
    );
    // --- 下の受け(弾倉の口まで)。前の角に折り目
    B.add(
        M.low,
        revSlab(
            [
                [0.37, 0.085],
                [0.37, 0.005],
                [0.348, -0.035],
                [0.372, -0.15],
                [0.33, -0.17],
                [0.03, -0.215],
                [-0.05, -0.11],
                [-0.42, -0.08],
                [-0.42, 0.085],
            ],
            0.214,
            0.012
        )
    );
    rivet(0.107, 0.022, 0.3, 0.022);
    rivet(0.107, 0.0, -0.29, 0.022);
    for (const s of [-1, 1])
        B.add(M.dark, new THREE.CylinderGeometry(0.04, 0.04, 0.026, 6), [s * 0.107, -0.03, 0.03], [0, 0, Math.PI / 2]);
    // --- グリップ・引き金
    B.add(
        M.low,
        revSlab(
            [
                [-0.205, -0.06],
                [-0.245, -0.2],
                [-0.29, -0.39],
                [-0.5, -0.36],
                [-0.435, -0.16],
                [-0.41, -0.06],
            ],
            0.148,
            0.018
        )
    );
    B.add(
        M.low,
        revSlab(
            [
                [-0.268, -0.38],
                [-0.262, -0.425],
                [-0.52, -0.385],
                [-0.505, -0.34],
            ],
            0.166,
            0.01
        )
    );
    B.add(
        M.line,
        revSlab(
            [
                [-0.11, -0.08],
                [-0.12, -0.2],
                [-0.14, -0.21],
                [-0.15, -0.08],
            ],
            0.022,
            0
        )
    );
    B.add(
        M.dark,
        revSlab(
            [
                [-0.045, -0.12],
                [-0.07, -0.255],
                [-0.25, -0.255],
                [-0.25, -0.235],
                [-0.086, -0.235],
                [-0.066, -0.12],
            ],
            0.05,
            0
        )
    );
    // --- 肩当て: 角を落とした首・板・反った黒い底
    B.add(
        M.tan,
        burstPrism(
            [
                [0, 0.35],
                [0.07, 0.35],
                [0.112, 0.29],
                [0.112, 0.06],
                [0.08, 0.01],
                [0, 0.01],
            ],
            -0.69,
            -0.495,
            0.008
        )
    );
    B.add(
        M.tan,
        revSlab(
            [
                [-0.6, 0.33],
                [-0.62, 0.02],
                [-0.72, -0.09],
                [-0.905, -0.19],
                [-0.905, 0.33],
            ],
            0.15,
            0.016
        )
    );
    B.add(
        M.dark,
        revSlab(
            [
                [-0.89, 0.365],
                [-0.905, 0.16],
                [-0.905, 0.0],
                [-0.89, -0.23],
                [-0.975, -0.25],
                [-0.95, 0.0],
                [-0.95, 0.16],
                [-0.97, 0.375],
            ],
            0.172,
            0.012
        )
    );
    // --- 前の台: 太い八角と、上の丸い管
    const oct = (z0, z1, r0, r1, m) =>
        B.add(
            m || M.dark,
            revLathe([
                [z0, 0.0001],
                [z0, r0],
                [z1, r1 === undefined ? r0 : r1],
                [z1, 0.0001],
            ]),
            [0, Y, 0]
        );
    oct(0.715, 0.885, 0.108);
    oct(0.885, 0.915, 0.084);
    B.add(
        M.dark,
        revLathe([
            [0.655, 0.0001],
            [0.655, 0.04],
            [0.865, 0.04],
            [0.865, 0.0001],
        ]),
        [-0.062, 0.3, 0]
    );
    // --- 照準の輪: 前は柱の上、後ろは低い台の上。横に回すつまみ
    const ring = (z, r, t, d) => {
        const s = new THREE.Shape(),
            h = new THREE.Path(),
            n = 12;
        for (let i = 0; i < n; i++) {
            const a = ((i + 0.5) / n) * Math.PI * 2;
            s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * (r + t), Math.sin(a) * (r + t));
            h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
        }
        s.holes.push(h);
        const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
        g.translate(0, SY, z - d / 2);
        B.add(M.dark, g);
    };
    ring(G.frontZ, 0.068, 0.02, 0.05);
    B.add(
        M.dark,
        revSlab(
            [
                [0.88, 0.25],
                [0.835, 0.35],
                [0.83, 0.44],
                [0.77, 0.44],
                [0.765, 0.35],
                [0.7, 0.25],
            ],
            0.074,
            0.008
        )
    );
    B.add(
        M.dark,
        revSlab(
            [
                [0.808, 0.43],
                [0.802, SY],
                [0.798, SY],
                [0.792, 0.43],
            ],
            0.012,
            0
        )
    );
    ring(G.rearZ, 0.066, 0.012, 0.034);
    B.add(
        M.dark,
        revSlab(
            [
                [-0.18, 0.37],
                [-0.205, 0.412],
                [-0.245, 0.44],
                [-0.295, 0.44],
                [-0.335, 0.412],
                [-0.36, 0.37],
            ],
            0.1,
            0.008
        )
    );
    B.add(
        M.dark,
        revLathe([
            [-0.34, 0.0001],
            [-0.34, 0.03],
            [-0.2, 0.03],
            [-0.2, 0.0001],
        ]),
        [0.082, 0.4, 0]
    );
    B.add(M.line, new THREE.BoxGeometry(0.01, 0.024, 0.3), [-0.0865, 0.322, 0.11]); // 引く取っ手の溝
    B.to(ud.upperGroup);
    // --- 銃身: 途中で太くなる八角。先は中空
    const N = revBaker(),
        z1 = G.muzzleZ;
    N.add(
        M.dark,
        revLathe([
            [0.9, 0.058],
            [1.17, 0.052],
            [1.17, 0.098],
            [1.215, 0.098],
            [1.215, 0.09],
            [z1 - 0.008, 0.09],
            [z1, 0.084],
            [z1, 0.062],
            [z1 - 0.12, 0.06],
        ]),
        [0, Y, 0]
    );
    {
        const g = new THREE.CircleGeometry(0.062, 8);
        g.rotateZ(Math.PI / 8);
        N.add(M.hole, g, [0, Y, z1 - 0.1]);
    }
    N.to(ud.barrelGroup);
    ud.muzzleFlashMesh.position.set(0, Y, z1 + 0.16);
    ud.muzzleLightLocalPos.set(0, Y, z1 + 0.02);
    ud._muzzleLocal = new THREE.Vector3(0, Y, z1 + 0.04);
    // --- 引く取っ手(右側)
    const H = revBaker();
    H.add(M.rivet, new THREE.BoxGeometry(0.08, 0.028, 0.04), [-0.12, 0.322, 0.225]);
    H.add(M.dark, new THREE.BoxGeometry(0.044, 0.05, 0.066), [-0.172, 0.322, 0.225]);
    H.to(ud.boltGroup);
    // --- 弾倉
    const mag = buildBurstMagazine({ body: M.dark, dark: M.dark, line: M.line }),
        rounds = burstMagRounds(ud.brassMat, ud.tipMat);
    mag.add(rounds);
    mag.position.set(0, -0.06, 0.18);
    ud.magazineGroup.add(mag);
    // --- のぞく時に合わせる2点(見えない)
    const dot = (z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), M.line);
        m.position.set(0, SY - 0.002, z);
        m.visible = false;
        ud.sightsGroup.add(m);
        return m;
    };
    ud.adsRearSight = dot(G.rearZ);
    ud.adsFrontSight = dot(G.frontZ);
    ud.selectorLever = null;
    ud.burstRounds = rounds;
    ud.gun.fireSelector = 2; // いつもフルオート(切り替えは無い)
    return applyPlasticFinish(w);
}
WEAPON_REGISTRY.ar.buildModel = buildARModel;
const heldARModel = buildARModel();
