function buildGlockModel() {
    const glockGroup = new THREE.Group();

    const polymerMat = new THREE.MeshStandardMaterial({ color: 0x181d26, roughness: 0.55, metalness: 0.1 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.6, metalness: 0.1 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x2e3c4e, roughness: 0.45, metalness: 0.2 });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0x8e97c4, roughness: 0.4, metalness: 0.2 });

    const sidePrism = (mat, pts, w) => {
        const sh = new THREE.Shape();
        sh.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
        const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
        g.rotateY(-Math.PI / 2);
        g.translate(w / 2, 0, 0);
        const m = new THREE.Mesh(g, mat);
        m.castShadow = true;
        return m;
    };

    const frontPrism = (mat, pts, z0, depth) => {
        const sh = new THREE.Shape();
        sh.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
        const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
        const m = new THREE.Mesh(g, mat);
        m.position.z = z0;
        m.castShadow = true;
        return m;
    };
    const barrelHeatMaterial = new THREE.MeshStandardMaterial({
        color: 0x0c0f14,
        roughness: 0.3,
        metalness: 0.3,
        emissive: new THREE.Color(0xff2200),
        emissiveIntensity: 0,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.35, metalness: 0.85 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.18, metalness: 0.96 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xc87d32, roughness: 0.25, metalness: 0.88 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.1, metalness: 0.98 });

    const frameGroup = new THREE.Group();

    const grip = sidePrism(
        gripMat,
        [
            [0.217, -0.087],
            [-0.007, -1.317],
            [-0.5, -1.305],
            [-0.585, -1.2],
            [-0.36, 0.017],
        ],
        0.35
    );
    frameGroup.add(grip);

    const upperFrame = sidePrism(
        polymerMat,
        [
            [-0.825, 0.11],
            [-0.825, -0.12],
            [-0.74, -0.21],
            [0.93, -0.21],
            [1.03, -0.11],
            [1.03, 0.11],
        ],
        0.39
    );
    frameGroup.add(upperFrame);

    for (const sx of [-1, 1]) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 8), pinMat);
        pin.rotation.z = Math.PI / 2;
        pin.position.set(sx * 0.2, -0.07, -0.16);
        frameGroup.add(pin);
    }

    const railGeo = new THREE.BoxGeometry(0.33, 0.08, 0.65);
    const rail = new THREE.Mesh(railGeo, polymerMat);
    rail.position.set(0, -0.19, 0.68);
    frameGroup.add(rail);

    const triggerGeo = new THREE.BoxGeometry(0.06, 0.22, 0.08);
    const triggerBlade = new THREE.Mesh(triggerGeo, darkMetalMat);
    triggerBlade.position.set(0, -0.14, 0.12);
    triggerBlade.rotation.x = -0.2;
    frameGroup.add(triggerBlade);

    const safetyTabGeo = new THREE.BoxGeometry(0.02, 0.12, 0.04);
    const safetyTab = new THREE.Mesh(safetyTabGeo, new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }));
    safetyTab.position.set(0, -0.14, 0.14);
    frameGroup.add(safetyTab);

    glockGroup.add(frameGroup);

    const barrelGroup = new THREE.Group();

    const tubeGeo = new THREE.CylinderGeometry(0.085, 0.085, 1.08, 8);
    const barrelMesh = new THREE.Mesh(tubeGeo, barrelHeatMaterial);
    barrelMesh.rotation.x = Math.PI / 2;
    barrelMesh.position.set(0, 0.16, 0.53);
    barrelMesh.castShadow = true;
    barrelGroup.add(barrelMesh);

    const chamberGeo = new THREE.BoxGeometry(0.26, 0.24, 0.38);
    const chamberBlock = new THREE.Mesh(chamberGeo, barrelHeatMaterial);
    chamberBlock.position.set(0, 0.16, -0.2);
    barrelGroup.add(chamberBlock);

    const chamberRound = build9mmRoundForGun(brassMat, tipMat);
    chamberRound.position.set(0, 0.16, GLOCK_CHAMBER_ROUND_Z);
    barrelGroup.add(chamberRound);

    const muzzleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 8), darkMetalMat);
    muzzleCollar.rotation.x = Math.PI / 2;
    muzzleCollar.position.set(0, 0.16, 1.11);
    muzzleCollar.castShadow = true;
    barrelGroup.add(muzzleCollar);
    const muzzleBore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.072, 0.02, 8),
        new THREE.MeshStandardMaterial({ color: 0x020305, roughness: 0.9 })
    );
    muzzleBore.rotation.x = Math.PI / 2;
    muzzleBore.position.set(0, 0.16, 1.186);
    barrelGroup.add(muzzleBore);

    glockGroup.add(barrelGroup);

    const recoilSpringGroup = new THREE.Group();
    const springRodGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.15, 12);
    const springRod = new THREE.Mesh(springRodGeo, chromeMat);
    springRod.rotation.x = Math.PI / 2;
    springRod.position.set(0, -0.02, 0.32);
    recoilSpringGroup.add(springRod);

    const coilGeo = new THREE.TorusGeometry(0.055, 0.012, 8, 30, Math.PI * 16);
    const coil = new THREE.Mesh(coilGeo, chromeMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0, -0.02, 0.32);
    recoilSpringGroup.add(coil);

    glockGroup.add(recoilSpringGroup);

    const slideGroup = new THREE.Group();

    const SX = 0.185,
        SC = 0.065;
    const slideSection = [
        [-SX, 0.01],
        [SX, 0.01],
        [SX, 0.37 - SC],
        [SX - SC, 0.37],
        [-SX + SC, 0.37],
        [-SX, 0.37 - SC],
    ];
    slideGroup.add(frontPrism(steelMat, slideSection, -0.84, 0.48));
    slideGroup.add(frontPrism(steelMat, slideSection, 0.0, 1.04));
    slideGroup.add(
        frontPrism(
            steelMat,
            [
                [-SX, 0.2],
                [-0.07, 0.2],
                [-0.07, 0.37],
                [-SX + SC, 0.37],
                [-SX, 0.37 - SC],
            ],
            -0.36,
            0.36
        )
    );
    for (const [w, h, d, x, y, z] of [
        [0.185, 0.19, 0.36, -0.0925, 0.105, -0.18],
        [0.185, 0.07, 0.36, 0.0925, 0.045, -0.18],
    ]) {
        const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steelMat);
        part.position.set(x, y, z);
        part.castShadow = true;
        slideGroup.add(part);
    }

    for (const sx of [-1, 1])
        for (const gz of [0.3, 0.43, 0.56]) {
            const bar = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.22, 0.055), darkMetalMat);
            bar.position.set(sx * (SX + 0.009), 0.17, gz);
            slideGroup.add(bar);
        }

    const extractorGeo = new THREE.BoxGeometry(0.04, 0.08, 0.18);
    const extractorMesh = new THREE.Mesh(extractorGeo, pinMat);
    extractorMesh.position.set(0.18, 0.22, -0.45);
    slideGroup.add(extractorMesh);

    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.06), darkMetalMat);
    rearSight.position.set(0, 0.39, -0.72);
    rearSight.visible = false;
    slideGroup.add(rearSight);
    for (const sx of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.08), darkMetalMat);
        post.position.set(sx * 0.075, 0.4, -0.72);
        slideGroup.add(post);
        const dot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.024, 0.024, 0.012, 8),
            new THREE.MeshStandardMaterial({ color: 0xd9e1ff, roughness: 0.4 })
        );
        dot.rotation.x = Math.PI / 2;
        dot.position.set(sx * 0.075, 0.405, -0.72 - 0.042);
        slideGroup.add(dot);
    }
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.07), darkMetalMat);
    frontSight.position.set(0, 0.39, 0.92);
    slideGroup.add(frontSight);

    const strikerGroup = new THREE.Group();
    const strikerPinGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.45, 10);
    const strikerPinMesh = new THREE.Mesh(strikerPinGeo, chromeMat);
    strikerPinMesh.rotation.x = Math.PI / 2;
    strikerPinMesh.position.set(0, 0.19, -0.5);
    strikerGroup.add(strikerPinMesh);
    slideGroup.add(strikerGroup);

    glockGroup.add(slideGroup);

    const magazineGroup = new THREE.Group();
    const magBodyGeo = new THREE.BoxGeometry(0.29, 1.3, 0.5);
    const magBody = new THREE.Mesh(magBodyGeo, darkMetalMat);
    magBody.position.set(0, -0.68, -0.18);
    magBody.rotation.x = 0.18;
    magazineGroup.add(magBody);

    const magBaseGeo = new THREE.BoxGeometry(0.4, 0.1, 0.66);
    const magBase = new THREE.Mesh(magBaseGeo, gripMat);
    magBase.position.set(0, -1.3, -0.29);
    magBase.rotation.x = 0.18;
    magazineGroup.add(magBase);

    glockGroup.add(magazineGroup);

    glockGroup.position.set(0, 0.2, 0);

    const wrapper = new THREE.Group();
    wrapper.add(glockGroup);

    wrapper.scale.setScalar(GLOCK_SCALE);

    const GRIP_LOCAL = { y: -0.65 + 0.2, z: -0.18 };
    wrapper.position.set(0, -GRIP_LOCAL.y * GLOCK_SCALE, -GRIP_LOCAL.z * GLOCK_SCALE);
    wrapper.rotation.y = Math.PI;

    const muzzleLightLocalPos = new THREE.Vector3(0, 0.32, 1.25);

    const smokeParticles = [];
    for (let i = 0; i < 10; i++) {
        const pGeo = new THREE.DodecahedronGeometry(0.09, 1);
        const pMat = new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 });
        const p = new THREE.Mesh(pGeo, pMat);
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

        adsRearSight: rearSight,
        adsFrontSight: frontSight,
        strikerGroup,
        extractorMesh,
        barrelMesh,
        barrelHeatMaterial,
        brassMat,
        tipMat,
        muzzleLightLocalPos,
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
