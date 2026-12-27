function buildGlockModel() {
    const G = GLK_GEO,
        K = GLK_COLORS,
        T = (color, r) =>
            Object.assign(new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 0.06 }), {
                userData: { plasticFinished: true },
            });
    const M = {
        slide: T(K.slide, 0.5),
        frame: T(K.frame, 0.66),
        grip: T(K.grip, 0.7),
        plate: T(K.plate, 0.66),
        black: T(K.black, 0.62),
        pin: T(K.pin, 0.42),
        hole: new THREE.MeshBasicMaterial({ color: 0x030406, side: THREE.DoubleSide }),
        dot: new THREE.MeshBasicMaterial({ color: 0xcfd6f2 }),
    };
    const barrelHeatMaterial = new THREE.MeshStandardMaterial({
        color: 0x24272d,
        roughness: 0.4,
        metalness: 0.06,
        emissive: new THREE.Color(0xff2200),
        emissiveIntensity: 0,
    });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.18, metalness: 0.96 }),
        tipMat = new THREE.MeshStandardMaterial({ color: 0xc87d32, roughness: 0.25, metalness: 0.88 });
    const grp = () => new THREE.Group(),
        glockGroup = grp(),
        frameGroup = grp(),
        barrelGroup = grp(),
        recoilSpringGroup = grp(),
        slideGroup = grp(),
        strikerGroup = grp(),
        magazineGroup = grp();
    const both = (f) => {
            f(-1);
            f(1);
        },
        Y = G.boreY;
    // --- フレーム: 上の長い塊(前の下と後ろの下を斜めに落とす)とグリップ
    const F = revBaker();
    F.add(
        M.frame,
        revSlab(
            [
                [1.05, 0.052],
                [1.056, -0.12],
                [0.96, -0.25],
                [-0.44, -0.25],
                [-0.54, -0.11],
                [-0.56, 0.052],
            ],
            0.392,
            0.012
        )
    );
    F.add(
        M.grip,
        revSlab(
            [
                [0.112, -0.2],
                [0.098, -0.42],
                [0.046, -0.68],
                [0.008, -0.93],
                [0.018, -1.205],
                [-0.5, -1.215],
                [-0.488, -0.93],
                [-0.43, -0.68],
                [-0.412, -0.42],
                [-0.425, -0.2],
            ],
            0.35,
            0.014
        )
    );
    both((s) => {
        // 横の長い板と、青紫のピン
        F.add(
            M.plate,
            revSlab(
                [
                    [0.06, -0.04],
                    [0.02, 0.02],
                    [-0.535, 0.02],
                    [-0.535, -0.09],
                    [-0.49, -0.15],
                    [0.02, -0.15],
                    [0.06, -0.1],
                ],
                0.03,
                0.006
            ),
            [s * 0.196, 0, 0]
        );
        F.add(
            M.pin,
            new THREE.CylinderGeometry(0.046, 0.046, 0.03, 8),
            [s * 0.206, -0.066, -0.022],
            [0, 0, Math.PI / 2]
        );
    });
    F.to(frameGroup);
    // --- 銃身と、前へ突き出た太い八角の輪(中は空洞)
    const barrelMesh = new THREE.Mesh(
        revLathe([
            [-0.25, 0.0001],
            [-0.25, 0.125],
            [0.18, 0.125],
            [0.2, 0.095],
            [1.04, 0.095],
        ]),
        barrelHeatMaterial
    );
    barrelMesh.position.y = Y;
    barrelMesh.castShadow = true;
    barrelGroup.add(barrelMesh);
    const N = revBaker();
    N.add(
        M.black,
        revLathe([
            [1.0, 0.0001],
            [1.0, 0.15],
            [1.196, 0.15],
            [G.muzzleZ, 0.138],
            [G.muzzleZ, 0.104],
            [1.08, 0.098],
        ]),
        [0, Y, 0]
    );
    {
        const g = new THREE.CircleGeometry(0.106, 8);
        g.rotateZ(Math.PI / 8);
        N.add(M.hole, g, [0, Y, 1.1]);
    }
    N.to(barrelGroup);
    const chamberRound = grp();
    {
        const B = revBaker();
        B.add(
            brassMat,
            revLathe([
                [-0.15, 0.0001],
                [-0.15, 0.07],
                [0.13, 0.07],
                [0.13, 0.0001],
            ])
        );
        B.add(
            tipMat,
            revLathe([
                [0.12, 0.064],
                [0.19, 0.052],
                [0.25, 0.0001],
            ])
        );
        B.to(chamberRound);
    }
    chamberRound.position.set(0, Y, GLOCK_CHAMBER_ROUND_Z);
    barrelGroup.add(chamberRound);
    {
        const B = revBaker();
        B.add(M.pin, new THREE.CylinderGeometry(0.034, 0.034, 1.15, 8), [0, 0.085, 0.42], [Math.PI / 2, 0, 0]);
        B.to(recoilSpringGroup);
    }
    // --- スライド: 前の箱・切り欠きの低い所・後ろの箱
    const S = revBaker(),
        W = 0.37,
        zF = G.slideF,
        zR = G.slideR,
        b = G.slideB,
        t = G.slideT;
    S.add(
        M.slide,
        revSlab(
            [
                [zF, t],
                [zF, b],
                [zR, b],
                [zR, t],
                [G.portR - 0.03, t],
                [G.portR, t - 0.02],
                [G.portR + 0.03, 0.215],
                [G.portF, 0.215],
                [G.portF, t - 0.018],
                [G.portF + 0.016, t],
            ],
            W,
            0.01
        )
    );
    // 切り欠きの中。横の壁の内側をくり抜いたように見せる黒い底
    S.add(M.hole, new THREE.BoxGeometry(0.29, 0.006, G.portF - G.portR - 0.06), [
        0,
        0.2165,
        (G.portF + G.portR) / 2 + 0.012,
    ]);
    both((s) => {
        for (const z of [0.405, 0.545, 0.685])
            S.add(
                M.black,
                revSlab(
                    [
                        [z + 0.04, 0.345],
                        [z + 0.04, 0.125],
                        [z - 0.04, 0.105],
                        [z - 0.04, 0.335],
                    ],
                    0.03,
                    0.005
                ),
                [s * 0.188, 0, 0]
            );
    });
    // 前の照準: 前が切り立ち、後ろへ2段で下がる山
    S.add(
        M.black,
        revSlab(
            [
                [1.0, 0.412],
                [0.93, 0.512],
                [0.85, 0.512],
                [0.74, 0.48],
                [0.66, 0.412],
            ],
            0.072,
            0.008
        )
    );
    // 後ろの照準: 角ばった2つの塊。横に青紫のピン、後ろに白い点
    both((s) => {
        S.add(
            M.black,
            revSlab(
                [
                    [-0.33, 0.412],
                    [-0.345, 0.484],
                    [-0.385, 0.512],
                    [-0.5, 0.512],
                    [-0.535, 0.48],
                    [-0.535, 0.412],
                ],
                0.106,
                0.008
            ),
            [s * 0.103, 0, 0]
        );
        S.add(
            M.pin,
            new THREE.CylinderGeometry(0.036, 0.036, 0.026, 8),
            [s * 0.154, 0.462, -0.44],
            [0, 0, Math.PI / 2]
        );
        S.add(
            M.dot,
            new THREE.CylinderGeometry(0.017, 0.017, 0.008, 8),
            [s * 0.09, 0.474, -0.536],
            [Math.PI / 2, 0, 0]
        );
    });
    S.add(M.black, new THREE.BoxGeometry(0.24, 0.03, 0.18), [0, 0.425, -0.44]);
    S.add(M.dot, new THREE.CylinderGeometry(0.015, 0.015, 0.008, 8), [0, 0.448, 0.655], [Math.PI / 2, 0, 0]);
    S.add(M.black, new THREE.BoxGeometry(0.25, 0.25, 0.02), [0, 0.225, zR - 0.004]);
    S.to(slideGroup);
    const extractorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.15), M.black);
    extractorMesh.position.set(0.18, 0.26, -0.36);
    slideGroup.add(extractorMesh);
    {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 8), M.pin);
        m.rotation.x = Math.PI / 2;
        m.position.set(0, 0.25, zR + 0.05);
        strikerGroup.add(m);
        slideGroup.add(strikerGroup);
    }
    const dot = (z) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), M.black);
            m.position.set(0, G.sightY, z);
            m.visible = false;
            slideGroup.add(m);
            return m;
        },
        adsRearSight = dot(G.rearZ),
        adsFrontSight = dot(G.frontZ);
    // --- 弾倉: グリップの中の筒と、すき間をあけて下に付く底板
    {
        const B = revBaker(),
            P = [0, -0.62, -0.195],
            R = [G.rake, 0, 0];
        B.add(M.black, new THREE.BoxGeometry(0.27, 1.26, 0.44), P, R);
        B.add(
            M.plate,
            revSlab(
                [
                    [0.05, -1.236],
                    [0.066, -1.262],
                    [0.036, -1.372],
                    [-0.47, -1.386],
                    [-0.544, -1.29],
                    [-0.53, -1.248],
                ],
                0.372,
                0.018
            )
        );
        B.to(magazineGroup);
    }
    glockGroup.add(frameGroup, barrelGroup, recoilSpringGroup, slideGroup, magazineGroup);
    glockGroup.position.set(0, 0.2, 0);
    const wrapper = grp();
    wrapper.add(glockGroup);
    wrapper.scale.setScalar(GLOCK_SCALE);
    wrapper.position.set(0, 0.45 * GLOCK_SCALE, 0.18 * GLOCK_SCALE);
    wrapper.rotation.y = Math.PI;
    const smokeParticles = [];
    for (let i = 0; i < 10; i++) {
        const p = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.09, 1),
            new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 })
        );
        p.visible = false;
        glockGroup.add(p);
        smokeParticles.push(p);
    }
    wrapper.userData = {
        glockGroup,
        frameGroup,
        barrelGroup,
        recoilSpringGroup,
        slideGroup,
        magazineGroup,
        chamberRound,
        adsRearSight,
        adsFrontSight,
        strikerGroup,
        extractorMesh,
        barrelMesh,
        barrelHeatMaterial,
        brassMat,
        tipMat,
        muzzleLightLocalPos: new THREE.Vector3(0, Y, G.muzzleZ + 0.04),
        muzzleLightHost: glockGroup,
        smokeParticles,
        gun: {
            chamber: 'LIVE',
            magAmmo: 17,
            maxAmmo: 17,
            isMagIn: true,
            isCocked: true,
            slidePos: 0,
            barrelTilt: 0,
            isSlideLocked: false,
            recoilKick: 0,
            barrelTemp: 24.0,
            firing: false,
        },
    };
    return applyPlasticFinish(wrapper);
}
