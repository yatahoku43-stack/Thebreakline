const RIFLE_SCALE = 0.58;

const RIFLE_ARM_STRETCH = 1.38;

const AR_SCALE = 0.5;
const AR_ARM_STRETCH = 1.22;

function buildSniperRifleModel() {
    const gunMetalMat = new THREE.MeshStandardMaterial({ color: 0x1d2127, roughness: 0.35, metalness: 0.85 });
    const anodizedMat = new THREE.MeshStandardMaterial({ color: 0x3d434d, roughness: 0.3, metalness: 0.8 });

    const bodyGreenMat = new THREE.MeshStandardMaterial({ color: 0x002e0d, roughness: 0.4, metalness: 0.5 });
    const blackPolymerMat = new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.7, metalness: 0.1 });
    const chromeSteelMat = new THREE.MeshStandardMaterial({ color: 0xd0d5dd, roughness: 0.15, metalness: 0.95 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.9 });
    const copperTipMat = new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.3, metalness: 0.8 });
    const scopeBodyMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.4, metalness: 0.75 });
    const glassLensMat = new THREE.MeshPhysicalMaterial({
        color: 0x00f0ff,
        roughness: 0.05,
        metalness: 0.1,
        transmission: 0.9,
        transparent: true,
        opacity: 0.8,
        ior: 1.52,
        reflectivity: 0.9,
    });

    const rifleGroup = new THREE.Group();

    const barrelGroup = new THREE.Group();
    const barrelGeo = new THREE.CylinderGeometry(0.028, 0.035, 1.8, 24);
    barrelGeo.rotateX(Math.PI / 2);
    const barrelMesh = new THREE.Mesh(barrelGeo, gunMetalMat);
    barrelMesh.position.set(0, 0.28, 0.9);
    barrelMesh.castShadow = true;
    barrelMesh.receiveShadow = true;
    barrelGroup.add(barrelMesh);

    for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const grooveGeo = new THREE.BoxGeometry(0.006, 0.006, 1.2);
        const groove = new THREE.Mesh(grooveGeo, blackPolymerMat);
        groove.position.set(Math.cos(angle) * 0.031, 0.28 + Math.sin(angle) * 0.031, 0.85);
        barrelGroup.add(groove);
    }

    const muzzleGroup = new THREE.Group();
    const muzzleMainGeo = new THREE.CylinderGeometry(0.048, 0.045, 0.28, 16);
    muzzleMainGeo.rotateX(Math.PI / 2);
    const muzzleMainMesh = new THREE.Mesh(muzzleMainGeo, gunMetalMat);
    muzzleGroup.add(muzzleMainMesh);
    for (let i = 0; i < 4; i++) {
        const slitGeo = new THREE.BoxGeometry(0.08, 0.015, 0.06);
        const slit = new THREE.Mesh(slitGeo, blackPolymerMat);
        slit.position.set(0, (i - 1.5) * 0.05, 0);
        muzzleGroup.add(slit);
    }
    muzzleGroup.position.set(0, 0.28, 1.88);
    barrelGroup.add(muzzleGroup);

    const muzzleFlashGeo = new THREE.ConeGeometry(0.25, 0.6, 8);
    muzzleFlashGeo.rotateX(Math.PI / 2);
    const muzzleFlashMat = new THREE.MeshBasicMaterial({
        color: 0xffaa33,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
    });
    const muzzleFlashMesh = new THREE.Mesh(muzzleFlashGeo, muzzleFlashMat);
    muzzleFlashMesh.position.set(0, 0.28, 2.25);
    muzzleFlashMesh.visible = false;
    barrelGroup.add(muzzleFlashMesh);

    rifleGroup.add(barrelGroup);

    const handguardGroup = new THREE.Group();
    const hgShape = new THREE.Shape();
    const hgR = 0.075;
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const x = Math.cos(a) * hgR,
            y = Math.sin(a) * hgR;
        if (i === 0) hgShape.moveTo(x, y);
        else hgShape.lineTo(x, y);
    }
    hgShape.closePath();
    const hgGeo = new THREE.ExtrudeGeometry(hgShape, {
        depth: 0.95,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
    });
    const handguardMesh = new THREE.Mesh(hgGeo, bodyGreenMat);
    handguardMesh.position.set(0, 0.28, 0.05);
    handguardMesh.castShadow = true;
    handguardGroup.add(handguardMesh);

    for (let z = 0.15; z < 0.85; z += 0.15) {
        [-0.076, 0.076].forEach((xPos) => {
            const slot = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.035, 0.09), blackPolymerMat);
            slot.position.set(xPos, 0.28, z);
            handguardGroup.add(slot);
        });
    }

    const railGeo = new THREE.BoxGeometry(0.045, 0.02, 1.2);
    const railMesh = new THREE.Mesh(railGeo, gunMetalMat);
    railMesh.position.set(0, 0.36, 0.4);
    handguardGroup.add(railMesh);
    for (let z = -0.15; z < 0.95; z += 0.04) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.008, 0.018), blackPolymerMat);
        tooth.position.set(0, 0.368, z);
        handguardGroup.add(tooth);
    }
    rifleGroup.add(handguardGroup);

    const receiverGroup = new THREE.Group();
    const receiverGeo = new THREE.BoxGeometry(0.13, 0.14, 0.45);
    const receiverMesh = new THREE.Mesh(receiverGeo, bodyGreenMat);
    receiverMesh.position.set(0, 0.25, -0.1);
    receiverMesh.castShadow = true;
    receiverGroup.add(receiverMesh);

    const portGeo = new THREE.BoxGeometry(0.02, 0.05, 0.16);
    const portMesh = new THREE.Mesh(portGeo, blackPolymerMat);
    portMesh.position.set(0.062, 0.28, -0.05);
    receiverGroup.add(portMesh);

    const triggerGuardGeo = new THREE.TorusGeometry(0.055, 0.008, 8, 16, Math.PI);
    const triggerGuardMesh = new THREE.Mesh(triggerGuardGeo, gunMetalMat);
    triggerGuardMesh.rotation.y = Math.PI / 2;
    triggerGuardMesh.position.set(0, 0.13, -0.08);
    receiverGroup.add(triggerGuardMesh);

    const triggerGeo = new THREE.BoxGeometry(0.006, 0.04, 0.015);
    const triggerMesh = new THREE.Mesh(triggerGeo, chromeSteelMat);
    triggerMesh.position.set(0, 0.16, -0.08);
    triggerMesh.rotation.x = 0.3;
    receiverGroup.add(triggerMesh);

    const gripGeo = new THREE.BoxGeometry(0.06, 0.18, 0.07);
    const gripMesh = new THREE.Mesh(gripGeo, bodyGreenMat);
    gripMesh.rotation.x = 0.35;
    gripMesh.position.set(0, 0.05, -0.22);
    gripMesh.castShadow = true;
    receiverGroup.add(gripMesh);
    [-0.031, 0.031].forEach((x) => {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.12, 0.05), gunMetalMat);
        panel.rotation.x = 0.35;
        panel.position.set(x, 0.05, -0.22);
        receiverGroup.add(panel);
    });
    rifleGroup.add(receiverGroup);

    const boltGroup = new THREE.Group();
    const boltShaftGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.4, 16);
    boltShaftGeo.rotateX(Math.PI / 2);
    const boltShaftMesh = new THREE.Mesh(boltShaftGeo, chromeSteelMat);
    boltShaftMesh.position.set(0, 0.28, -0.1);
    boltShaftMesh.castShadow = true;
    boltGroup.add(boltShaftMesh);
    for (let i = 0; i < 4; i++) {
        const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.003, 8, 16, Math.PI), gunMetalMat);
        spiral.rotation.x = Math.PI / 2;
        spiral.position.set(0, 0.28, 0.05 - i * 0.08);
        boltGroup.add(spiral);
    }

    const handleGroup = new THREE.Group();
    const stemGeo = new THREE.CylinderGeometry(0.008, 0.01, 0.09, 12);
    const stemMesh = new THREE.Mesh(stemGeo, chromeSteelMat);
    stemMesh.rotation.z = -Math.PI / 3;
    stemMesh.position.set(0.035, -0.01, 0);
    handleGroup.add(stemMesh);
    const boltKnobGeo = new THREE.SphereGeometry(0.022, 16, 16);
    const boltKnobMesh = new THREE.Mesh(boltKnobGeo, blackPolymerMat);
    boltKnobMesh.position.set(0.07, -0.03, 0);
    handleGroup.add(boltKnobMesh);
    handleGroup.position.set(0.02, 0.28, -0.22);
    boltGroup.add(handleGroup);
    rifleGroup.add(boltGroup);

    const magGroup = new THREE.Group();

    const MAG_HALF_W = 0.026;
    const MAG_HALF_D = 0.07;
    const MAG_HALF_H = 0.055;
    const MAG_CUT = 0.05;
    const magShape = new THREE.Shape();
    magShape.moveTo(-MAG_HALF_D, -MAG_HALF_H);
    magShape.lineTo(MAG_HALF_D, -MAG_HALF_H + MAG_CUT);
    magShape.lineTo(MAG_HALF_D, MAG_HALF_H);
    magShape.lineTo(-MAG_HALF_D, MAG_HALF_H);
    magShape.closePath();
    const magGeo = new THREE.ExtrudeGeometry(magShape, { depth: MAG_HALF_W * 2, bevelEnabled: false });

    magGeo.rotateY(-Math.PI / 2);
    magGeo.translate(MAG_HALF_W, 0, 0);
    const magMesh = new THREE.Mesh(magGeo, blackPolymerMat);
    magMesh.rotation.x = -0.15;
    magMesh.position.set(0, 0.115, 0.08);
    magMesh.castShadow = true;
    magGroup.add(magMesh);

    for (const y of [0.09, 0.13]) {
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.012, 0.13), gunMetalMat);
        ridge.rotation.x = -0.15;
        ridge.position.set(0, y, 0.08);
        magGroup.add(ridge);
    }

    const roundGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.09, 12);
    roundGeo.rotateX(Math.PI / 2);
    const roundCasing = new THREE.Mesh(roundGeo, brassMat);
    roundCasing.position.set(0, 0.17, 0.08);
    magGroup.add(roundCasing);
    const roundTipGeo = new THREE.ConeGeometry(0.014, 0.04, 12);
    roundTipGeo.rotateX(Math.PI / 2);
    const roundTip = new THREE.Mesh(roundTipGeo, copperTipMat);
    roundTip.position.set(0, 0.17, 0.115);
    magGroup.add(roundTip);
    rifleGroup.add(magGroup);

    const scopeGroup = new THREE.Group();
    const scopeTubeGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.32, 24);
    scopeTubeGeo.rotateX(Math.PI / 2);
    const scopeTubeMesh = new THREE.Mesh(scopeTubeGeo, scopeBodyMat);
    scopeTubeMesh.position.set(0, 0.48, 0.2);
    scopeGroup.add(scopeTubeMesh);

    const scopeFrontGeo = new THREE.CylinderGeometry(0.052, 0.032, 0.18, 24);
    scopeFrontGeo.rotateX(Math.PI / 2);
    const scopeFrontMesh = new THREE.Mesh(scopeFrontGeo, scopeBodyMat);
    scopeFrontMesh.position.set(0, 0.48, 0.42);
    scopeGroup.add(scopeFrontMesh);
    const frontLensGeo = new THREE.CircleGeometry(0.048, 24);
    const frontLensMesh = new THREE.Mesh(frontLensGeo, glassLensMat);
    frontLensMesh.position.set(0, 0.48, 0.51);
    scopeGroup.add(frontLensMesh);

    const scopeRearGeo = new THREE.CylinderGeometry(0.032, 0.04, 0.12, 24);
    scopeRearGeo.rotateX(Math.PI / 2);
    const scopeRearMesh = new THREE.Mesh(scopeRearGeo, scopeBodyMat);
    scopeRearMesh.position.set(0, 0.48, -0.02);
    scopeGroup.add(scopeRearMesh);
    const rearLensGeo = new THREE.CircleGeometry(0.038, 24);
    const rearLensMesh = new THREE.Mesh(rearLensGeo, glassLensMat);
    rearLensMesh.position.set(0, 0.48, -0.081);
    scopeGroup.add(rearLensMesh);

    const turretGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.03, 16);
    const elevTurretMesh = new THREE.Mesh(turretGeo, gunMetalMat);
    elevTurretMesh.position.set(0, 0.525, 0.2);
    scopeGroup.add(elevTurretMesh);
    const windTurretMesh = new THREE.Mesh(turretGeo, gunMetalMat);
    windTurretMesh.rotation.z = Math.PI / 2;
    windTurretMesh.position.set(0.042, 0.48, 0.2);
    scopeGroup.add(windTurretMesh);

    [0.32, 0.08].forEach((z) => {
        const ringGeo = new THREE.TorusGeometry(0.038, 0.01, 8, 16);
        const ringMesh = new THREE.Mesh(ringGeo, gunMetalMat);
        ringMesh.position.set(0, 0.48, z);
        scopeGroup.add(ringMesh);
        const baseGeo = new THREE.BoxGeometry(0.05, 0.04, 0.04);
        const baseMesh = new THREE.Mesh(baseGeo, blackPolymerMat);
        baseMesh.position.set(0, 0.4, z);
        scopeGroup.add(baseMesh);
    });
    rifleGroup.add(scopeGroup);

    const stockGroup = new THREE.Group();
    [-0.025, 0.025].forEach((x) => {
        const railGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.35, 12);
        railGeo.rotateX(Math.PI / 2);
        const railMesh = new THREE.Mesh(railGeo, chromeSteelMat);
        railMesh.position.set(x, 0.24, -0.48);
        stockGroup.add(railMesh);
    });
    const cheekGeo = new THREE.BoxGeometry(0.08, 0.06, 0.22);
    const cheekMesh = new THREE.Mesh(cheekGeo, blackPolymerMat);
    cheekMesh.position.set(0, 0.31, -0.52);
    stockGroup.add(cheekMesh);

    const buttGeo = new THREE.BoxGeometry(0.07, 0.2, 0.06);
    const buttMesh = new THREE.Mesh(buttGeo, blackPolymerMat);
    buttMesh.position.set(0, 0.2, -0.68);
    buttMesh.castShadow = true;
    stockGroup.add(buttMesh);

    for (let y = 0.12; y <= 0.28; y += 0.03) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.012, 0.015), gunMetalMat);
        pad.position.set(0, y, -0.71);
        stockGroup.add(pad);
    }

    const monoGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.12, 12);
    const monoMesh = new THREE.Mesh(monoGeo, chromeSteelMat);
    monoMesh.position.set(0, 0.08, -0.65);
    stockGroup.add(monoMesh);
    rifleGroup.add(stockGroup);

    const wrapper = new THREE.Group();
    wrapper.add(rifleGroup);
    wrapper.scale.setScalar(RIFLE_SCALE);

    const GRIP_LOCAL = { y: 0.05, z: -0.22 };
    wrapper.position.set(0, -GRIP_LOCAL.y * RIFLE_SCALE, -GRIP_LOCAL.z * RIFLE_SCALE);

    const muzzleLightLocalPos = new THREE.Vector3(0, 0.28, 2.1);
    const smokeParticles = [];
    for (let i = 0; i < 10; i++) {
        const pGeo = new THREE.DodecahedronGeometry(0.09, 1);
        const pMat = new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 });
        const p = new THREE.Mesh(pGeo, pMat);
        p.visible = false;
        barrelGroup.add(p);
        smokeParticles.push(p);
    }

    wrapper.userData = {
        isRifle: true,
        rifleGroup,
        barrelGroup,
        handguardGroup,
        receiverGroup,
        boltGroup,
        magGroup,
        scopeGroup,
        stockGroup,
        scopeFrontLensMesh: frontLensMesh,
        muzzleFlashMesh,
        muzzleLightLocalPos,
        muzzleLightHost: barrelGroup,
        smokeParticles,
        brassMat,
        tipMat: copperTipMat,

        gun: {
            chambered: true,
            casingInChamber: false,
            magAmmo: 4,
            maxAmmo: 4,
            isMagIn: true,
            isBolting: false,
            boltProgress: 0,
            handleRot: 0,
            firing: false,
        },
    };

    return applyPlasticFinish(wrapper);
}

function buildARModel() {
    const upperMat = new THREE.MeshStandardMaterial({ color: 0xb5925e, metalness: 0.65, roughness: 0.35 });
    const lowerPolymerMat = new THREE.MeshStandardMaterial({ color: 0x9e8667, metalness: 0.1, roughness: 0.65 });
    const stockTanMat = new THREE.MeshStandardMaterial({ color: 0x8f785a, metalness: 0.08, roughness: 0.7 });
    const cheekTanMat = new THREE.MeshStandardMaterial({ color: 0x826d52, metalness: 0.08, roughness: 0.6 });
    const rubberBlackMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.05, roughness: 0.9 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x222428, metalness: 0.85, roughness: 0.35 });
    const barrelSteelMat = new THREE.MeshStandardMaterial({ color: 0x36393e, metalness: 0.88, roughness: 0.28 });
    const brightSteelMat = new THREE.MeshStandardMaterial({ color: 0x8a9099, metalness: 0.9, roughness: 0.2 });
    const magTanMat = new THREE.MeshStandardMaterial({ color: 0x87765b, metalness: 0.55, roughness: 0.38 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, metalness: 0.9, roughness: 0.2 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb85d38, metalness: 0.85, roughness: 0.3 });

    const arGroup = new THREE.Group();

    const upperGroup = new THREE.Group();
    const upperMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1.5), upperMat);
    upperMesh.position.set(0, 0.22, 0.05);
    upperMesh.castShadow = true;
    upperGroup.add(upperMesh);

    const topChamfer = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 1.5), upperMat);
    topChamfer.position.set(0, 0.32, 0.05);
    upperGroup.add(topChamfer);

    const topRailBase = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 1.55), darkSteelMat);
    topRailBase.position.set(0, 0.37, 0.05);
    upperGroup.add(topRailBase);
    for (let z = -0.65; z <= 0.7; z += 0.06) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.03), darkSteelMat);
        tooth.position.set(0, 0.395, z);
        upperGroup.add(tooth);
    }

    [-0.12, 0.12].forEach((x) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.5), darkSteelMat);
        rail.position.set(x, 0.22, 0.4);
        upperGroup.add(rail);
    });

    const deflector = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.12), lowerPolymerMat);
    deflector.position.set(0.12, 0.23, -0.14);
    deflector.rotation.y = -0.2;
    upperGroup.add(deflector);
    arGroup.add(upperGroup);

    const barrelGroup = new THREE.Group();
    const barrelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 1.15, 16), barrelSteelMat);
    barrelMesh.rotation.x = Math.PI / 2;
    barrelMesh.position.set(0, 0.16, 0.85);
    barrelMesh.castShadow = true;
    barrelGroup.add(barrelMesh);

    const gasBlock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.18), darkSteelMat);
    gasBlock.position.set(0, 0.22, 0.9);
    gasBlock.castShadow = true;
    barrelGroup.add(gasBlock);

    const gasDial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 12), brightSteelMat);
    gasDial.rotation.x = Math.PI / 2;
    gasDial.position.set(0, 0.31, 0.9);
    barrelGroup.add(gasDial);

    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.22, 12), darkSteelMat);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.16, 1.53);
    barrelGroup.add(flashHider);

    const muzzleFlashGeo = new THREE.ConeGeometry(0.22, 0.5, 8);
    muzzleFlashGeo.rotateX(Math.PI / 2);
    const muzzleFlashMat = new THREE.MeshBasicMaterial({
        color: 0xffaa33,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
    });
    const muzzleFlashMesh = new THREE.Mesh(muzzleFlashGeo, muzzleFlashMat);
    muzzleFlashMesh.position.set(0, 0.16, 1.78);
    muzzleFlashMesh.visible = false;
    barrelGroup.add(muzzleFlashMesh);
    arGroup.add(barrelGroup);

    const sightsGroup = new THREE.Group();
    const rearSightBase = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.12), darkSteelMat);
    rearSightBase.position.set(0, 0.42, -0.55);
    sightsGroup.add(rearSightBase);
    const rearSightPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.02), darkSteelMat);
    rearSightPost.position.set(0, 0.5, -0.55);
    sightsGroup.add(rearSightPost);
    const frontSightPost = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.02), darkSteelMat);
    frontSightPost.position.set(0, 0.41, 0.9);
    sightsGroup.add(frontSightPost);
    arGroup.add(sightsGroup);

    const lowerGroup = new THREE.Group();
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.18, 0.7), lowerPolymerMat);
    lowerBody.position.set(0, 0.03, -0.05);
    lowerBody.castShadow = true;
    lowerGroup.add(lowerBody);

    const magWell = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.26, 0.3), lowerPolymerMat);
    magWell.position.set(0, -0.06, 0.18);
    magWell.rotation.x = 0.15;
    magWell.castShadow = true;
    lowerGroup.add(magWell);

    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 16, Math.PI), lowerPolymerMat);
    guard.rotation.z = Math.PI / 2;
    guard.rotation.y = Math.PI / 2;
    guard.position.set(0, -0.15, -0.15);
    lowerGroup.add(guard);

    const trigger = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.1, 8), darkSteelMat);
    trigger.rotation.z = -0.4;
    trigger.position.set(0, -0.12, -0.14);
    lowerGroup.add(trigger);

    const selectorLever = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.12), darkSteelMat);
    selectorLever.position.set(-0.115, 0.06, -0.24);
    selectorLever.name = 'arSelectorLever';
    lowerGroup.add(selectorLever);

    const gripGroup = new THREE.Group();
    const gripMain = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.18), lowerPolymerMat);
    gripMain.position.set(0, -0.22, 0);
    gripGroup.add(gripMain);
    const gripNub = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.05), lowerPolymerMat);
    gripNub.position.set(0, -0.18, 0.1);
    gripGroup.add(gripNub);
    gripGroup.position.set(0, -0.05, -0.34);
    gripGroup.rotation.x = 0.32;
    gripGroup.castShadow = true;
    lowerGroup.add(gripGroup);
    arGroup.add(lowerGroup);

    const stockGroup = new THREE.Group();
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.15), lowerPolymerMat);
    hinge.position.set(0, 0.15, -0.72);
    stockGroup.add(hinge);
    const stockMain = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.32, 0.26), stockTanMat);
    stockMain.position.set(0, 0.06, -0.854);
    stockMain.castShadow = true;
    stockGroup.add(stockMain);
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.15), cheekTanMat);
    cheek.position.set(0, 0.23, -0.859);
    stockGroup.add(cheek);
    const buttpad = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, 0.05), rubberBlackMat);
    buttpad.position.set(0, 0.04, -1.001);
    stockGroup.add(buttpad);
    arGroup.add(stockGroup);

    const magazineGroup = new THREE.Group();
    const magBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.26), magTanMat);
    magBody.position.set(0, -0.36, 0.24);
    magBody.rotation.x = 0.15;
    magBody.castShadow = true;
    magazineGroup.add(magBody);
    for (let y = -0.16; y >= -0.55; y -= 0.1) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.24), magTanMat);
        rib.position.set(0, y, 0.24);
        rib.rotation.x = 0.15;
        magazineGroup.add(rib);
    }
    const bulletCasing = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 12), brassMat);
    bulletCasing.rotation.x = Math.PI / 2;
    bulletCasing.position.set(0, -0.08, 0.19);
    magazineGroup.add(bulletCasing);
    const bulletTip = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.08, 12), copperMat);
    bulletTip.rotation.x = Math.PI / 2;
    bulletTip.position.set(0, -0.08, 0.3);
    magazineGroup.add(bulletTip);
    arGroup.add(magazineGroup);

    const boltGroup = new THREE.Group();
    const boltCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.4), darkSteelMat);
    boltCarrier.position.set(0, 0.22, -0.05);
    boltGroup.add(boltCarrier);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.05), darkSteelMat);
    handle.position.set(-0.16, 0.25, 0.08);
    boltGroup.add(handle);
    arGroup.add(boltGroup);

    const wrapper = new THREE.Group();
    wrapper.add(arGroup);
    wrapper.scale.setScalar(AR_SCALE);

    const GRIP_LOCAL = { y: -0.05, z: -0.34 };
    wrapper.position.set(0, -GRIP_LOCAL.y * AR_SCALE, -GRIP_LOCAL.z * AR_SCALE);

    const muzzleLightLocalPos = new THREE.Vector3(0, 0.16, 1.78);
    const smokeParticles = [];
    for (let i = 0; i < 10; i++) {
        const pGeo = new THREE.DodecahedronGeometry(0.08, 1);
        const pMat = new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 });
        const p = new THREE.Mesh(pGeo, pMat);
        p.visible = false;
        barrelGroup.add(p);
        smokeParticles.push(p);
    }

    wrapper.userData = {
        isRifle: true,
        isAR: true,
        arGroup,
        upperGroup,
        lowerGroup,
        barrelGroup,
        stockGroup,
        magazineGroup,
        boltGroup,
        sightsGroup,

        adsRearSight: rearSightPost,
        adsFrontSight: frontSightPost,
        muzzleFlashMesh,
        muzzleLightLocalPos,
        muzzleLightHost: barrelGroup,
        smokeParticles,
        brassMat,
        tipMat: copperMat,
        selectorLever,

        gun: {
            slidePos: 0,
            barrelTilt: 0,
            magAmmo: 20,
            maxAmmo: 20,
            isMagIn: true,
            isSlideLocked: false,
            firing: false,
            fireSelector: 1,
        },
    };

    return applyPlasticFinish(wrapper);
}
