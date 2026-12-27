const WILDCAT_SCALE = 0.52;
const WILDCAT_ARM_STRETCH = 1.1;

// ---------- ワイルドキャットのモデル ----------
// 琥珀色の角ばった受けに、前の黒い角ばった弾倉の口・六角の穴の引き金・黒いグリップを抱えた肩当て。
// 弾倉は2本を互い違い(上下逆さ)にして帯でくくった物。束の真ん中を軸に、前後の軸まわりで半回転させると、もう1本が上を向く
const WLC_GEO = {
    boreY: 0.3,
    muzzleZ: 1.14,
    sightY: 0.59,
    rearZ: -0.27,
    frontZ: 0.5,
    magZ: 0.195,
    magY: -0.45,
    gap: 0.058,
    half: 0.385,
    boltZ: 0.2,
};
const WLC_COLORS = {
    amber: 0xf0a445,
    deep: 0xdc8f36,
    dark: 0x1a212c,
    block: 0x10141c,
    line: 0x0a0d13,
    pin: 0x8a8db6,
    mag: 0x25262f,
    band: 0x3e4552,
};
function buildWildcatModel() {
    const G = WLC_GEO,
        K = WLC_COLORS,
        T = (color, r) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 0.06 });
    const M = {
        amber: T(K.amber, 0.62),
        deep: T(K.deep, 0.66),
        dark: T(K.dark, 0.7),
        block: T(K.block, 0.7),
        pin: T(K.pin, 0.5),
        mag: T(K.mag, 0.62),
        band: T(K.band, 0.7),
        line: new THREE.MeshBasicMaterial({ color: K.line }),
        hole: new THREE.MeshBasicMaterial({ color: 0x030406, side: THREE.DoubleSide }),
    };
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.22, metalness: 0.9 }),
        tipMat = new THREE.MeshStandardMaterial({ color: 0xc87d32, roughness: 0.28, metalness: 0.85 });
    const wrapper = new THREE.Group(),
        wildcatGroup = new THREE.Group(),
        bodyGroup = new THREE.Group(),
        upperGroup = new THREE.Group(),
        lowerGroup = new THREE.Group();
    wrapper.add(wildcatGroup);
    wildcatGroup.add(bodyGroup);
    bodyGroup.add(upperGroup, lowerGroup);
    wrapper.scale.setScalar(WILDCAT_SCALE);
    bodyGroup.position.set(0, 0.16, 0.26); // 握る所(グリップの真ん中)を原点へ
    const U = revBaker(),
        L = revBaker(),
        Y = G.boreY,
        SY = G.sightY,
        both = (f) => {
            f(-1);
            f(1);
        };
    // --- 上の受け: 角を落とした長い箱と、横の段。前は斜めに細くなる
    U.add(
        M.amber,
        burstPrism(
            [
                [0, 0.462],
                [0.066, 0.462],
                [0.118, 0.398],
                [0.118, 0.312],
                [0, 0.312],
            ],
            -0.4,
            0.64,
            0.01
        )
    );
    U.add(
        M.amber,
        revSlab(
            [
                [0.56, 0.33],
                [0.5, 0.248],
                [-0.4, 0.248],
                [-0.4, 0.33],
            ],
            0.236,
            0.006
        )
    );
    both((s) => {
        // 六角の窓と、細いすき間2本
        U.add(
            M.line,
            revSlab(
                [
                    [0.448, 0.396],
                    [0.474, 0.366],
                    [0.452, 0.316],
                    [0.322, 0.316],
                    [0.296, 0.346],
                    [0.318, 0.396],
                ],
                0.01,
                0
            ),
            [s * 0.1175, 0, 0]
        );
        if (s > 0)
            U.add(
                M.dark,
                revSlab(
                    [
                        [0.44, 0.386],
                        [0.461, 0.363],
                        [0.443, 0.326],
                        [0.33, 0.326],
                        [0.309, 0.349],
                        [0.326, 0.386],
                    ],
                    0.018,
                    0
                ),
                [s * 0.1175, 0, 0]
            );
        for (const y of [0.37, 0.316])
            U.add(
                M.block,
                revSlab(
                    [
                        [0.226, y + 0.015],
                        [0.24, y],
                        [0.226, y - 0.015],
                        [-0.2, y - 0.015],
                        [-0.214, y],
                        [-0.2, y + 0.015],
                    ],
                    0.016,
                    0
                ),
                [s * 0.1175, 0, 0]
            );
        for (const [z, y, r, x] of [
            [0.59, 0.235, 0.026, 0.106],
            [0.196, 0.205, 0.026, 0.106],
            [-0.3, 0.3, 0.024, 0.119],
            [0.04, -0.16, 0.024, 0.1],
        ])
            U.add(M.pin, new THREE.CylinderGeometry(r, r, 0.022, 10), [s * x, y, z], [0, 0, Math.PI / 2]);
    });
    // --- 上の黒い帯と、前の照準(開いた2本の爪)
    U.add(
        M.dark,
        burstPrism(
            [
                [0, 0.482],
                [0.034, 0.482],
                [0.046, 0.462],
                [0, 0.462],
            ],
            -0.39,
            0.56,
            0
        )
    );
    U.add(
        M.dark,
        revSlab(
            [
                [0.59, 0.455],
                [0.575, 0.535],
                [0.54, 0.556],
                [0.44, 0.556],
                [0.405, 0.53],
                [0.39, 0.455],
            ],
            0.128,
            0.012
        )
    );
    U.add(
        M.block,
        revSlab(
            [
                [0.545, 0.47],
                [0.54, 0.52],
                [0.43, 0.52],
                [0.42, 0.47],
            ],
            0.15,
            0
        )
    );
    both((s) => {
        const h = new THREE.Shape();
        [
            [0.018, 0.545],
            [0.052, 0.56],
            [0.062, 0.6],
            [0.046, 0.634],
            [0.058, 0.664],
            [0.04, 0.676],
            [0.022, 0.64],
            [0.038, 0.604],
            [0.03, 0.576],
            [0.012, 0.566],
        ].forEach((p, i) => h[i ? 'lineTo' : 'moveTo'](s * p[0], p[1]));
        const g = new THREE.ExtrudeGeometry(h, { depth: 0.04, bevelEnabled: false });
        g.translate(0, 0, G.frontZ - 0.02);
        U.add(M.dark, g);
    });
    // --- 後ろの照準(八角の輪)
    U.add(
        M.dark,
        revSlab(
            [
                [-0.16, 0.46],
                [-0.18, 0.506],
                [-0.22, 0.528],
                [-0.33, 0.528],
                [-0.362, 0.5],
                [-0.37, 0.46],
            ],
            0.104,
            0.01
        )
    );
    U.add(
        M.block,
        revSlab(
            [
                [-0.205, 0.468],
                [-0.215, 0.512],
                [-0.325, 0.512],
                [-0.335, 0.468],
            ],
            0.134,
            0
        )
    );
    {
        const s = new THREE.Shape(),
            h = new THREE.Path(),
            n = 8;
        for (let i = 0; i < n; i++) {
            const a = ((i + 0.5) / n) * Math.PI * 2,
                c = Math.cos(a),
                d = Math.sin(a);
            s[i ? 'lineTo' : 'moveTo'](c * 0.068, d * 0.068);
            h[i ? 'lineTo' : 'moveTo'](c * 0.05, d * 0.05);
        }
        s.holes.push(h);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
        g.translate(0, SY, G.rearZ - 0.015);
        U.add(M.dark, g);
    }
    // --- 銃身: 根元の輪と、先が少し細い八角の筒。中は空洞
    U.add(
        M.block,
        revLathe([
            [0.62, 0.0001],
            [0.62, 0.112],
            [0.69, 0.112],
            [0.7, 0.1],
            [0.7, 0.0001],
        ]),
        [0, Y, 0]
    );
    U.add(
        M.dark,
        revLathe([
            [0.69, 0.088],
            [0.72, 0.1],
            [1.06, 0.1],
            [G.muzzleZ, 0.082],
            [G.muzzleZ, 0.052],
            [G.muzzleZ - 0.14, 0.05],
        ]),
        [0, Y, 0]
    );
    {
        const g = new THREE.CircleGeometry(0.054, 8);
        g.rotateZ(Math.PI / 8);
        U.add(M.hole, g, [0, Y, G.muzzleZ - 0.11]);
    }
    // --- 後ろの黒い帯
    U.add(
        M.block,
        burstPrism(
            [
                [0, 0.474],
                [0.074, 0.474],
                [0.128, 0.404],
                [0.128, 0.232],
                [0.1, 0.205],
                [0, 0.205],
            ],
            -0.452,
            -0.404,
            0.006
        )
    );
    U.to(upperGroup);
    // --- 下の受け: 前の鼻先から、弾倉の口の後ろの縦の柱まで
    L.add(
        M.amber,
        revSlab(
            [
                [0.64, 0.33],
                [0.65, 0.212],
                [0.6, 0.15],
                [0.3, 0.108],
                [0.112, 0.108],
                [0.112, -0.226],
                [0.022, -0.2],
                [-0.004, -0.15],
                [-0.004, -0.11],
                [-0.03, -0.07],
                [-0.034, 0.08],
                [-0.06, 0.14],
                [-0.4, 0.14],
                [-0.4, 0.33],
            ],
            0.206,
            0.012
        )
    );
    L.add(
        M.deep,
        revSlab(
            [
                [0.02, -0.085],
                [0.01, -0.128],
                [-0.06, -0.136],
                [-0.134, -0.096],
                [-0.174, -0.04],
                [-0.174, 0.15],
                [-0.13, 0.15],
                [-0.136, 0.06],
                [-0.13, -0.03],
                [-0.1, -0.078],
                [-0.03, -0.094],
            ],
            0.12,
            0.008
        )
    ); // 引き金の囲い(六角の穴)
    // --- 弾倉の口: 前の黒い大きなブロック。口は空いている
    {
        const x = 0.112,
            w = 0.02;
        L.add(
            M.block,
            revSlab(
                [
                    [0.33, 0.128],
                    [0.342, 0.07],
                    [0.342, -0.19],
                    [0.312, -0.236],
                    [0.284, -0.236],
                    [0.284, 0.128],
                ],
                x * 2,
                0.01
            )
        );
        both((s) =>
            L.add(
                M.block,
                revSlab(
                    [
                        [0.312, 0.16],
                        [0.312, -0.236],
                        [0.104, -0.236],
                        [0.104, 0.09],
                        [0.15, 0.16],
                    ],
                    w,
                    0.004
                ),
                [s * (x - w / 2), 0, 0]
            )
        );
        L.add(M.hole, new THREE.BoxGeometry(0.184, 0.01, 0.18), [0, 0.06, 0.196]);
    }
    // --- グリップ
    L.add(
        M.block,
        revSlab(
            [
                [-0.182, 0.15],
                [-0.19, 0.04],
                [-0.176, -0.06],
                [-0.206, -0.15],
                [-0.206, -0.345],
                [-0.4, -0.345],
                [-0.404, -0.2],
                [-0.372, 0.02],
                [-0.372, 0.15],
            ],
            0.142,
            0.018
        )
    );
    // --- 肩当て: 首から斜めに下り、足がグリップの底へ回り込む
    L.add(
        M.amber,
        revSlab(
            [
                [-0.446, 0.446],
                [-0.54, 0.372],
                [-0.726, 0.372],
                [-0.726, -0.408],
                [-0.232, -0.392],
                [-0.215, -0.338],
                [-0.44, -0.338],
                [-0.486, -0.262],
                [-0.476, 0.0],
                [-0.446, 0.16],
            ],
            0.142,
            0.014
        )
    );
    L.add(
        M.block,
        revSlab(
            [
                [-0.72, 0.396],
                [-0.72, -0.432],
                [-0.782, -0.432],
                [-0.782, 0.396],
            ],
            0.176,
            0.01
        )
    );
    L.add(
        M.dark,
        revSlab(
            [
                [-0.674, 0.384],
                [-0.674, -0.418],
                [-0.694, -0.418],
                [-0.694, 0.384],
            ],
            0.15,
            0
        )
    );
    L.to(lowerGroup);
    const triggerMesh = new THREE.Mesh(
        revSlab(
            [
                [-0.072, 0.142],
                [-0.05, 0.06],
                [-0.062, 0.0],
                [-0.08, 0.004],
                [-0.076, 0.06],
                [-0.104, 0.142],
            ],
            0.034,
            0
        ),
        M.block
    );
    lowerGroup.add(triggerMesh);
    // --- 引く取っ手: 右の上のすき間を通る
    const boltHandle = new THREE.Group();
    boltHandle.position.set(-0.118, 0.37, G.boltZ);
    boltHandle.userData.baseZ = G.boltZ;
    upperGroup.add(boltHandle);
    {
        const B = revBaker();
        B.add(M.pin, new THREE.BoxGeometry(0.044, 0.024, 0.036), [-0.014, 0, 0]);
        B.add(
            M.dark,
            revSlab(
                [
                    [0.036, 0.022],
                    [0.036, -0.022],
                    [-0.018, -0.026],
                    [-0.036, 0],
                    [-0.018, 0.026],
                ],
                0.046,
                0.006
            ),
            [-0.054, 0, 0]
        );
        B.to(boltHandle);
    }
    const ejectPort = new THREE.Object3D();
    ejectPort.position.set(-0.13, 0.356, 0.385);
    upperGroup.add(ejectPort);
    // --- 弾倉の束。magGroup は手で運ぶ入れ物、magSpin がひっくり返る中身
    const magGroup = new THREE.Group(),
        magSpin = new THREE.Group();
    magGroup.position.set(-G.gap, G.magY, G.magZ);
    magGroup.add(magSpin);
    bodyGroup.add(magGroup);
    const oneMag = (s) => {
        const g = new THREE.Group(),
            B = revBaker(),
            w = 0.108;
        B.add(
            M.mag,
            revSlab(
                [
                    [0.076, 0],
                    [0.076, -0.52],
                    [-0.076, -0.52],
                    [-0.076, 0],
                ],
                w,
                0.008
            )
        );
        B.add(
            M.mag,
            revSlab(
                [
                    [0.07, 0.02],
                    [0.07, -0.01],
                    [-0.07, -0.01],
                    [-0.07, 0.02],
                ],
                w - 0.02,
                0
            )
        );
        B.add(
            M.dark,
            revSlab(
                [
                    [0.08, -0.508],
                    [0.08, -0.56],
                    [-0.082, -0.576],
                    [-0.102, -0.544],
                    [-0.102, -0.508],
                ],
                w + 0.004,
                0.006
            )
        );
        B.add(M.line, new THREE.BoxGeometry(w + 0.002, 0.3, 0.008), [0, -0.27, -0.034]);
        B.to(g);
        g.position.set(s * G.gap, s * G.half, 0);
        g.rotation.z = s > 0 ? 0 : Math.PI;
        magSpin.add(g);
        return g;
    };
    const magA = oneMag(1),
        magB = oneMag(-1);
    {
        const B = revBaker();
        for (const y of [0.046, -0.046])
            B.add(
                M.band,
                burstPrism(
                    [
                        [0, 0.088],
                        [0.12, 0.088],
                        [0.12, -0.088],
                        [0, -0.088],
                    ],
                    -0.026,
                    0.026,
                    0.004
                ),
                [0, y, 0],
                [Math.PI / 2, 0, 0]
            );
        B.to(magSpin);
    }
    // --- のぞく時に合わせる2点(見えない)
    const dot = (z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), M.line);
        m.position.set(0, SY, z);
        m.visible = false;
        upperGroup.add(m);
        return m;
    };
    const smokeParticles = [];
    for (let i = 0; i < 10; i++) {
        const p = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.07, 1),
            new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 })
        );
        p.visible = false;
        bodyGroup.add(p);
        smokeParticles.push(p);
    }
    wrapper.userData = {
        isRifle: true,
        isWildcat: true,
        wildcatGroup,
        bodyGroup,
        upperGroup,
        lowerGroup,
        magGroup,
        magSpin,
        mags: [magA, magB],
        boltHandle,
        ejectPort,
        triggerMesh,
        boltBaseZ: G.boltZ,
        adsRearSight: dot(G.rearZ),
        adsFrontSight: dot(G.frontZ),
        brassMat,
        tipMat,
        muzzleLightLocalPos: new THREE.Vector3(0, Y, G.muzzleZ + 0.02),
        muzzleLightHost: bodyGroup,
        smokeParticles,
        gun: {
            magAmmo: 30,
            maxAmmo: 30,
            reserveCap: 120,
            isMagIn: true,
            chamber: 'EMPTY',
            magSide: 0,
            boltPull: 0,
            barrelTilt: 0,
            recoilKick: 0,
            firing: false,
            reloading: false,
            reloadCount: 0,
            lastFireTime: -999,
        },
    };
    return applyPlasticFinish(wrapper);
}
