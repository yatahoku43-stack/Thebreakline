const WILDCAT_SCALE = 0.52;
const WILDCAT_ARM_STRETCH = 1.1;

const WILDCAT_MAG_HALF_GAP = 0.075;

function buildWildcatModel() {
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xa66208, roughness: 0.45, metalness: 0.15 });
    const amberDeepMat = new THREE.MeshStandardMaterial({ color: 0x7d4705, roughness: 0.5, metalness: 0.15 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x141926, roughness: 0.55, metalness: 0.25 });
    const navyLightMat = new THREE.MeshStandardMaterial({ color: 0x222a3a, roughness: 0.5, metalness: 0.3 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0c1016, roughness: 0.45, metalness: 0.4 });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0x8a93a5, roughness: 0.35, metalness: 0.6 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.22, metalness: 0.9 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xc87d32, roughness: 0.28, metalness: 0.85 });

    const wildcatGroup = new THREE.Group();
    const bodyGroup = new THREE.Group();
    wildcatGroup.add(bodyGroup);

    const upperGroup = new THREE.Group();
    bodyGroup.add(upperGroup);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.23, 1.12), amberMat);
    upper.position.set(0, 0.3, 0.18);
    upper.castShadow = true;
    upperGroup.add(upper);

    const topChamfer = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.07, 1.12), amberMat);
    topChamfer.position.set(0, 0.425, 0.18);
    upperGroup.add(topChamfer);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.17, 0.22), amberMat);
    nose.position.set(0, 0.29, 0.8);
    nose.rotation.x = -0.16;
    upperGroup.add(nose);

    const lowChamfer = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.06, 1.05), amberDeepMat);
    topChamfer.castShadow = true;
    lowChamfer.position.set(0, 0.185, 0.16);
    upperGroup.add(lowChamfer);

    for (let i = 0; i < 2; i++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.035, 0.46), blackMat);
        slot.position.set(0, 0.345 - i * 0.085, 0.34);
        upperGroup.add(slot);
    }

    const port = new THREE.Mesh(new THREE.BoxGeometry(0.215, 0.075, 0.14), blackMat);
    port.position.set(0, 0.335, 0.02);
    upperGroup.add(port);

    for (const [px, py, pz] of [
        [0, 0.24, 0.62],
        [0, 0.22, -0.12],
        [0, 0.35, -0.3],
    ]) {
        const pinGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.225, 10);
        pinGeo.rotateZ(Math.PI / 2);
        const pin = new THREE.Mesh(pinGeo, pinMat);
        pin.position.set(px, py, pz);
        upperGroup.add(pin);
    }

    const ejectPort = new THREE.Object3D();
    ejectPort.position.set(-0.12, 0.35, 0.1);
    upperGroup.add(ejectPort);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, 0.98), navyMat);
    rail.position.set(0, 0.48, 0.2);
    upperGroup.add(rail);
    for (let i = 0; i < 11; i++) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.028), blackMat);
        tooth.position.set(0, 0.5, -0.24 + i * 0.086);
        upperGroup.add(tooth);
    }

    const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.07), navyMat);
    rearSight.position.set(0, 0.535, -0.2);
    upperGroup.add(rearSight);
    const rearNotch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.08), blackMat);
    rearNotch.position.set(0, 0.555, -0.2);
    upperGroup.add(rearNotch);

    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.13, 0.04), navyMat);
    frontSight.position.set(0, 0.565, 0.7);
    upperGroup.add(frontSight);
    for (const sx of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.15, 0.035), navyMat);
        wing.position.set(sx * 0.055, 0.575, 0.7);
        wing.rotation.z = sx * 0.22;
        upperGroup.add(wing);
    }

    const shroudGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.6, 6);
    shroudGeo.rotateX(Math.PI / 2);
    const shroud = new THREE.Mesh(shroudGeo, blackMat);
    shroud.position.set(0, 0.3, 1.02);
    shroud.castShadow = true;
    upperGroup.add(shroud);

    const collarGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.1, 8);
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, navyLightMat);
    collar.position.set(0, 0.3, 0.74);
    upperGroup.add(collar);

    const boreGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.09, 12);
    boreGeo.rotateX(Math.PI / 2);
    const bore = new THREE.Mesh(
        boreGeo,
        new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.9, metalness: 0.1 })
    );
    bore.position.set(0, 0.3, 1.29);
    upperGroup.add(bore);

    const lowerGroup = new THREE.Group();
    bodyGroup.add(lowerGroup);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.2, 0.74), navyMat);
    lower.position.set(0, 0.075, 0.0);
    lower.castShadow = true;
    lowerGroup.add(lower);

    const magWell = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.2, 0.26), navyLightMat);
    magWell.position.set(0, 0.0, 0.06);
    lowerGroup.add(magWell);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.42, 0.2), navyMat);
    const GRIP_CENTER = { y: -0.16, z: -0.26 };
    grip.position.set(0, GRIP_CENTER.y, GRIP_CENTER.z);
    grip.rotation.x = 0.2;
    grip.castShadow = true;
    lowerGroup.add(grip);

    for (let i = 0; i < 4; i++) {
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.158, 0.022, 0.035), blackMat);
        ridge.position.set(0, GRIP_CENTER.y + 0.11 - i * 0.075, GRIP_CENTER.z + 0.095);
        ridge.rotation.x = 0.2;
        lowerGroup.add(ridge);
    }

    const guardFront = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.17, 0.045), navyMat);
    guardFront.position.set(0, -0.07, -0.03);
    lowerGroup.add(guardFront);
    const guardBottom = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.045, 0.24), navyMat);
    guardBottom.position.set(0, -0.145, -0.13);
    lowerGroup.add(guardBottom);
    const triggerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.13, 0.05), blackMat);
    triggerMesh.position.set(0, -0.055, -0.1);
    triggerMesh.rotation.x = -0.12;
    lowerGroup.add(triggerMesh);

    const stockArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.26), amberMat);
    stockArm.position.set(0, 0.29, -0.45);
    lowerGroup.add(stockArm);
    const stockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.07), navyMat);
    stockPlate.position.set(0, 0.235, -0.57);
    stockPlate.rotation.x = -0.14;
    stockPlate.castShadow = true;
    lowerGroup.add(stockPlate);

    const boltHandle = new THREE.Group();
    boltHandle.position.set(-0.115, 0.44, -0.26);
    upperGroup.add(boltHandle);
    const ringGeo = new THREE.TorusGeometry(0.052, 0.016, 8, 16);
    const ring = new THREE.Mesh(ringGeo, navyMat);
    ring.rotation.y = Math.PI / 2;
    boltHandle.add(ring);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.03), navyMat);
    stem.position.set(0.03, -0.05, 0);
    boltHandle.add(stem);
    boltHandle.userData.baseZ = -0.26;

    const magGroup = new THREE.Group();
    magGroup.position.set(WILDCAT_MAG_HALF_GAP, -0.02, 0.06);
    bodyGroup.add(magGroup);

    function buildOneMag(sx) {
        const g = new THREE.Group();
        g.position.x = sx * WILDCAT_MAG_HALF_GAP;
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.6, 0.17), navyMat);
        body.position.set(0, -0.3, 0);
        body.castShadow = true;
        g.add(body);

        const base = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.19), blackMat);
        base.position.set(0, -0.615, 0);
        g.add(base);

        const lips = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.14), blackMat);
        lips.position.set(0, 0.01, 0);
        g.add(lips);
        return g;
    }
    const magA = buildOneMag(-1);
    const magB = buildOneMag(1);
    magGroup.add(magA, magB);

    for (let i = 0; i < 2; i++) {
        const tape = new THREE.Mesh(new THREE.BoxGeometry(WILDCAT_MAG_HALF_GAP * 2 + 0.145, 0.05, 0.185), navyLightMat);
        tape.position.set(0, -0.4 - i * 0.1, 0);
        magGroup.add(tape);
    }
    magGroup.userData.magA = magA;
    magGroup.userData.magB = magB;

    const wrapper = new THREE.Group();
    wrapper.add(wildcatGroup);
    wrapper.scale.setScalar(WILDCAT_SCALE);

    bodyGroup.position.set(0, -GRIP_CENTER.y, -GRIP_CENTER.z);
    wrapper.position.set(0, 0, 0);
    wrapper.rotation.y = 0;

    const muzzleLightLocalPos = new THREE.Vector3(0, 0.3, 1.38);
    const smokeParticles = [];
    for (let i = 0; i < 10; i++) {
        const pGeo = new THREE.DodecahedronGeometry(0.07, 1);
        const pMat = new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 });
        const pm = new THREE.Mesh(pGeo, pMat);
        pm.visible = false;
        pm.visible = false;
        bodyGroup.add(pm);
        smokeParticles.push(pm);
    }

    wrapper.userData = {
        isRifle: true,
        isWildcat: true,
        wildcatGroup,
        bodyGroup,
        upperGroup,
        lowerGroup,
        magGroup,
        boltHandle,
        ejectPort,
        triggerMesh,
        magBaseY: -0.02,
        boltBaseZ: -0.26,

        adsRearSight: rearSight,
        adsFrontSight: frontSight,
        brassMat,
        tipMat,
        muzzleLightLocalPos,
        muzzleLightHost: bodyGroup,
        smokeParticles,

        gun: {
            magAmmo: 30,
            maxAmmo: 30,
            reserveCap: 120,
            isMagIn: true,
            chamber: 'EMPTY',
            magOut: 0,
            magFlip: 0,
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
