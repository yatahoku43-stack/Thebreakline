function buildFlareGunModel() {
    const redMaterial = new THREE.MeshStandardMaterial({ color: 0xdd2c00, roughness: 0.35, metalness: 0.1 });
    const blackGripMaterial = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.6, metalness: 0.2 });
    const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2d32, roughness: 0.3, metalness: 0.8 });
    const brassMaterial = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.95 });
    const shellRedMaterial = new THREE.MeshStandardMaterial({ color: 0xcc1100, roughness: 0.3, metalness: 0.1 });

    const spentShellMaterial = new THREE.MeshStandardMaterial({ color: 0x3a1208, roughness: 0.85, metalness: 0.1 });

    const flareGroup = new THREE.Group();

    const receiverGroup = new THREE.Group();
    flareGroup.add(receiverGroup);

    const gripShape = new THREE.Shape();
    gripShape.moveTo(0, 0);
    gripShape.lineTo(0.35, -0.15);
    gripShape.lineTo(0.2, -1.1);
    gripShape.lineTo(-0.25, -1.25);
    gripShape.lineTo(-0.35, -0.3);
    gripShape.closePath();
    const gripGeo = new THREE.ExtrudeGeometry(gripShape, {
        depth: 0.38,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.04,
        bevelThickness: 0.04,
    });
    gripGeo.center();
    const gripMesh = new THREE.Mesh(gripGeo, blackGripMaterial);
    gripMesh.position.set(0, -0.45, -0.2);
    gripMesh.rotation.y = Math.PI / 2;
    gripMesh.castShadow = true;
    receiverGroup.add(gripMesh);

    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.7), redMaterial);
    frameMesh.position.set(0, 0.05, -0.05);
    frameMesh.castShadow = true;
    receiverGroup.add(frameMesh);

    const guardMesh = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 16, Math.PI), blackGripMaterial);
    guardMesh.position.set(0, -0.25, 0.05);
    guardMesh.rotation.y = Math.PI / 2;
    guardMesh.rotation.x = -Math.PI / 6;
    receiverGroup.add(guardMesh);

    const triggerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.06), metalMaterial);
    triggerMesh.position.set(0, -0.18, 0.08);
    triggerMesh.rotation.x = -0.3;
    receiverGroup.add(triggerMesh);

    const pinMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 16), blackGripMaterial);
    pinMesh.rotation.z = Math.PI / 2;
    pinMesh.position.set(0, 0.1, 0.22);
    receiverGroup.add(pinMesh);

    const hammerGroup = new THREE.Group();
    hammerGroup.position.set(0, 0.28, -0.38);
    const hammerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.18), blackGripMaterial);
    hammerMesh.position.set(0, 0.08, -0.05);
    hammerGroup.add(hammerMesh);
    receiverGroup.add(hammerGroup);

    const barrelPivotGroup = new THREE.Group();
    barrelPivotGroup.position.set(0, 0.1, 0.22);
    flareGroup.add(barrelPivotGroup);

    const barrelContent = new THREE.Group();
    barrelContent.position.set(0, -0.1, -0.22);
    barrelPivotGroup.add(barrelContent);

    const barrelLength = 1.35;
    const barrelOuterRadius = 0.32;
    const barrelInnerRadius = 0.23;

    const barrelMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(barrelOuterRadius, barrelOuterRadius, barrelLength, 12),
        redMaterial
    );
    barrelMesh.rotation.x = Math.PI / 2;
    barrelMesh.position.set(0, 0.35, 0.55);
    barrelMesh.castShadow = true;
    barrelContent.add(barrelMesh);

    const sightShape = new THREE.Shape();
    sightShape.moveTo(0, 0);
    sightShape.lineTo(0.06, 0);
    sightShape.lineTo(0, 0.18);
    sightShape.lineTo(-0.06, 0);
    sightShape.closePath();
    const sightMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(sightShape, { depth: 0.12, bevelEnabled: false }),
        redMaterial
    );
    sightMesh.position.set(0, 0.67, 1.05);
    barrelContent.add(sightMesh);

    const barrelHingeBlock = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.45), redMaterial);
    barrelHingeBlock.position.set(0, 0.15, 0.22);
    barrelHingeBlock.castShadow = true;
    barrelContent.add(barrelHingeBlock);

    const breachLiner = new THREE.Mesh(
        new THREE.CylinderGeometry(barrelInnerRadius, barrelInnerRadius, barrelLength + 0.02, 16, 1, true),
        metalMaterial
    );
    breachLiner.rotation.x = Math.PI / 2;
    breachLiner.position.set(0, 0.35, 0.55);
    barrelContent.add(breachLiner);

    const breachBack = new THREE.Mesh(new THREE.RingGeometry(0, barrelOuterRadius, 12), metalMaterial);
    breachBack.position.set(0, 0.35, -0.125);
    barrelContent.add(breachBack);

    function createFlareShell(spent) {
        const shellGroup = new THREE.Group();
        const bodyMat = spent ? spentShellMaterial : shellRedMaterial;

        const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.12, 16), brassMaterial);
        baseMesh.rotation.x = Math.PI / 2;
        baseMesh.position.z = -0.06;
        baseMesh.castShadow = true;
        shellGroup.add(baseMesh);

        const rimMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.03, 16), brassMaterial);
        rimMesh.rotation.x = Math.PI / 2;
        rimMesh.position.z = -0.115;
        shellGroup.add(rimMesh);

        const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.218, 0.55, 16), bodyMat);
        bodyMesh.rotation.x = Math.PI / 2;
        bodyMesh.position.z = 0.25;
        bodyMesh.castShadow = true;
        shellGroup.add(bodyMesh);

        const primerMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 12), metalMaterial);
        primerMesh.rotation.x = Math.PI / 2;
        primerMesh.position.z = -0.122;
        shellGroup.add(primerMesh);

        return shellGroup;
    }

    const loadedShell = createFlareShell(false);
    loadedShell.position.set(0, 0.35, -0.005);
    barrelContent.add(loadedShell);
    for (const s of [-1, 1]) {
        const h = new THREE.Mesh(new THREE.CircleGeometry(0.262, 16), new THREE.MeshBasicMaterial({ color: 0x0b0707 }));
        h.position.set(0, 0.35, 0.55 + s * (0.675 + 0.003));
        if (s < 0) h.rotation.y = Math.PI;
        barrelContent.add(h);
    }

    const spinPivot = new THREE.Group();
    spinPivot.position.set(0, FLARE_SPIN_PIVOT_LOCAL.y, FLARE_SPIN_PIVOT_LOCAL.z);
    flareGroup.position.set(0, -FLARE_SPIN_PIVOT_LOCAL.y, -FLARE_SPIN_PIVOT_LOCAL.z);
    spinPivot.add(flareGroup);

    const wrapper = new THREE.Group();
    wrapper.add(spinPivot);
    wrapper.scale.setScalar(FLARE_SCALE);

    const GRIP_LOCAL = { y: -0.45, z: -0.2 };
    wrapper.position.set(0, -GRIP_LOCAL.y * FLARE_SCALE, -GRIP_LOCAL.z * FLARE_SCALE);
    wrapper.rotation.y = 0;

    const muzzleLightLocalPos = new THREE.Vector3(0, 0.35, 1.25);

    const smokeParticles = [];
    for (let i = 0; i < 10; i++) {
        const p = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.09, 1),
            new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 })
        );
        p.visible = false;
        flareGroup.add(p);
        smokeParticles.push(p);
    }

    wrapper.userData = {
        flareGroup,
        spinPivot,
        receiverGroup,
        barrelPivotGroup,
        barrelContent,
        barrelMesh,
        hammerGroup,
        triggerMesh,
        loadedShell,
        createFlareShell,
        shellRedMaterial,
        brassMaterial,
        spentShellMaterial,
        muzzleLightLocalPos,
        muzzleLightHost: barrelContent,
        smokeParticles,
        isRifle: false,
        isFlareGun: true,
        isHd: 'flaregun',
        rightHanded: true,
        ownViewRig: true,
        body: flareGroup,

        oneHanded: true,

        gun: {
            chamber: 'LIVE',
            magAmmo: 1,
            maxAmmo: 2,
            isMagIn: true,
            breakOpen: 0,
            barrelTilt: 0,
            spinAngle: 0,
            spinYaw: 0,
            recoilKick: 0,
            firing: false,
            reloading: false,
            lastFireTime: -999,
        },
    };

    return applyPlasticFinish(wrapper);
}
