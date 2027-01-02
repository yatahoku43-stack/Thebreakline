const CROSSBOW_SCALE = 0.28;

const CROSSBOW_ARM_STRETCH = 1.38;
const CROSSBOW_GEO = {
    railY: 0.5,
    railBack: -0.45,
    railFront: 2.25,
    limbZ: 2.1,
    camX: 1.45,
    camZ: 1.55,
    nockRestZ: 1.15,
    nockCockedZ: -0.05,
    boltLen: 2.3,
    frontGrip: { y: 0.3, z: 0.45 },
};

function buildCrossbowBolt(limeMat, shaftMat) {
    const bolt = new THREE.Group();
    const L = CROSSBOW_GEO.boltLen;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, L - 0.35, 6), shaftMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = (L - 0.35) / 2;
    bolt.add(shaft);
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 6), shaftMat);
    ferrule.rotation.x = Math.PI / 2;
    ferrule.position.z = L - 0.35;
    bolt.add(ferrule);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.5, 6), limeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = L - 0.2;
    bolt.add(tip);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0);
    bladeShape.lineTo(0.15, 0.02);
    bladeShape.lineTo(0.0, 0.46);
    bladeShape.closePath();
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.012, bevelEnabled: false });
    bladeGeo.rotateX(Math.PI / 2);
    const vaneShape = new THREE.Shape();
    vaneShape.moveTo(0, 0);
    vaneShape.lineTo(0.09, 0.05);
    vaneShape.lineTo(0.09, 0.2);
    vaneShape.lineTo(0, 0.3);
    vaneShape.closePath();
    const vaneGeo = new THREE.ExtrudeGeometry(vaneShape, { depth: 0.01, bevelEnabled: false });
    vaneGeo.rotateX(Math.PI / 2);
    for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3;
        const blade = new THREE.Mesh(bladeGeo, limeMat);
        blade.rotation.z = a;
        blade.position.z = L - 0.46;
        bolt.add(blade);
        const vane = new THREE.Mesh(vaneGeo, limeMat);
        vane.rotation.z = a;
        vane.position.z = 0.08;
        bolt.add(vane);
    }
    return bolt;
}

function buildCrossbowModel() {
    const G = CROSSBOW_GEO;
    const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x262b39,
        roughness: 0.5,
        metalness: 0.3,
        flatShading: true,
    });
    const darkMat = new THREE.MeshStandardMaterial({
        color: 0x171a23,
        roughness: 0.55,
        metalness: 0.3,
        flatShading: true,
    });
    const metalMat = new THREE.MeshStandardMaterial({
        color: 0x5c616d,
        roughness: 0.4,
        metalness: 0.4,
        flatShading: true,
    });
    const limeMat = new THREE.MeshStandardMaterial({
        color: 0x86cc2e,
        roughness: 0.45,
        metalness: 0.1,
        flatShading: true,
        emissive: 0x112600,
    });
    const lensMat = new THREE.MeshStandardMaterial({
        color: 0x9fb8d8,
        roughness: 0.15,
        metalness: 0.2,
        flatShading: true,
    });
    const stringMat = new THREE.MeshStandardMaterial({ color: 0x0e0f13, roughness: 0.8, metalness: 0.0 });
    const body = new THREE.Group();
    const add = (m, x, y, z) => {
        m.position.set(x, y, z);
        m.castShadow = true;
        body.add(m);
        return m;
    };
    const box = (w, h, d, x, y, z, mat, rx) => {
        const m = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z);
        if (rx) m.rotation.x = rx;
        return m;
    };
    const cylZ = (r0, r1, len, x, y, z, mat, seg) => {
        const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, seg || 8), mat), x, y, z);
        m.rotation.x = Math.PI / 2;
        return m;
    };

    box(0.18, 0.62, 0.26, 0, -0.18, 0.0, darkMat, 0.22);

    box(0.2, 0.32, 0.36, 0, 0.36, -0.22, bodyMat);
    box(0.22, 0.36, 0.08, 0, 0.36, -0.42, darkMat);
    box(0.26, 0.22, G.railFront - G.railBack, 0, G.railY, (G.railFront + G.railBack) / 2, bodyMat);
    box(0.1, 0.04, G.railFront - G.railBack - 0.2, 0, G.railY + 0.12, (G.railFront + G.railBack) / 2 + 0.05, darkMat);
    box(0.2, 0.16, 1.1, 0, G.railY - 0.18, 1.2, darkMat);
    box(0.12, 0.08, 0.18, 0, G.railY - 0.16, G.frontGrip.z, darkMat);
    box(0.13, 0.36, 0.16, 0, G.frontGrip.y - 0.16, G.frontGrip.z, darkMat, 0.12);
    box(0.06, 0.16, 0.05, 0, G.railY - 0.2, 0.18, metalMat);

    const scopeY = G.railY + 0.33;
    cylZ(0.12, 0.12, 0.95, 0, scopeY, 0.95, darkMat);
    cylZ(0.17, 0.13, 0.22, 0, scopeY, 1.5, darkMat);
    cylZ(0.13, 0.15, 0.16, 0, scopeY, 0.42, darkMat);
    const lens = cylZ(0.14, 0.14, 0.02, 0, scopeY, 1.62, lensMat);
    cylZ(0.07, 0.07, 0.1, 0.16, scopeY, 1.0, metalMat).rotation.set(0, 0, Math.PI / 2);
    box(0.1, 0.2, 0.1, 0, G.railY + 0.18, 0.7, bodyMat);
    box(0.1, 0.2, 0.1, 0, G.railY + 0.18, 1.25, bodyMat);

    box(0.9, 0.3, 0.26, 0, G.railY, G.limbZ, bodyMat);
    box(0.5, 0.5, 0.2, 0, G.railY - 0.25, G.limbZ + 0.05, darkMat);
    const stirrup = add(
        new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 6, 12, Math.PI), darkMat),
        0,
        G.railY - 0.2,
        G.limbZ + 0.25
    );
    stirrup.rotation.x = Math.PI / 2 + 0.3;

    const camPos = [];
    for (const sx of [-1, 1]) {
        const pts = [
            [0.4, G.limbZ + 0.05],
            [0.8, G.limbZ + 0.12],
            [1.15, G.limbZ + 0.02],
            [1.4, G.camZ + 0.2],
            [G.camX, G.camZ],
        ];
        for (let i = 0; i < pts.length - 1; i++) {
            const [x0, z0] = pts[i],
                [x1, z1] = pts[i + 1];
            const dx = (x1 - x0) * sx,
                dz = z1 - z0,
                len = Math.hypot(dx, dz);
            const ang = Math.atan2(dx, dz);
            for (const dy of [0.13, -0.13]) {
                const beam = box(0.08, 0.07, len + 0.04, ((x0 + x1) / 2) * sx, G.railY + dy, (z0 + z1) / 2, bodyMat);
                beam.rotation.y = ang;
            }

            const brace = box(0.06, 0.34, 0.06, ((x0 + x1) / 2) * sx, G.railY, (z0 + z1) / 2, darkMat);
            brace.rotation.y = ang;
            brace.rotation.z = 0.55 * sx * (i % 2 ? 1 : -1);
        }

        const damp = add(
            new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8), limeMat),
            0.62 * sx,
            G.railY,
            G.limbZ + 0.02
        );
        damp.rotation.z = Math.PI / 2;
        for (let r = 0; r < 3; r++) {
            const coil = add(
                new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 4, 10), limeMat),
                (0.52 + r * 0.1) * sx,
                G.railY,
                G.limbZ + 0.02
            );
            coil.rotation.y = Math.PI / 2;
        }

        const cam = new THREE.Group();
        cam.position.set(G.camX * sx, G.railY, G.camZ);
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12), darkMat);
        cam.add(disc);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 4, 12), metalMat);
        rim.rotation.x = Math.PI / 2;
        cam.add(rim);
        for (let k = 0; k < 4; k++) {
            const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.04), metalMat);
            spoke.rotation.y = (k * Math.PI) / 4;
            cam.add(spoke);
        }
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 6), limeMat);
        cam.add(hub);
        body.add(cam);
        camPos.push(new THREE.Vector3(G.camX * sx, G.railY, G.camZ));
    }

    const makeCord = (r) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 4, 1, true), stringMat);
        body.add(m);
        return m;
    };
    const setCord = (m, a, b) => {
        const len = a.distanceTo(b);
        m.position.copy(a).add(b).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        m.scale.set(1, Math.max(0.001, len), 1);
    };
    const stringL = makeCord(0.018),
        stringR = makeCord(0.018);

    const cableA = makeCord(0.012),
        cableB = makeCord(0.012);
    setCord(
        cableA,
        camPos[0].clone().add(new THREE.Vector3(0, 0.05, 0)),
        new THREE.Vector3(0.45, G.railY + 0.05, G.limbZ - 0.05)
    );
    setCord(
        cableB,
        camPos[1].clone().add(new THREE.Vector3(0, -0.05, 0)),
        new THREE.Vector3(-0.45, G.railY - 0.05, G.limbZ - 0.05)
    );

    const nock = new THREE.Group();
    body.add(nock);
    const nockBlock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.08), limeMat);
    nock.add(nockBlock);

    const boltGroup = buildCrossbowBolt(limeMat, metalMat);
    boltGroup.position.set(0, G.railY + 0.16, G.nockCockedZ);
    body.add(boltGroup);

    const wrapper = new THREE.Group();
    wrapper.add(body);
    wrapper.scale.setScalar(CROSSBOW_SCALE);

    const muzzleLightHost = body;
    const muzzleLightLocalPos = new THREE.Vector3(0, G.railY + 0.16, G.railFront + 0.3);
    wrapper.userData = {
        isCrossbow: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        rightHanded: false,
        body,
        boltGroup,
        nock,
        stringL,
        stringR,
        camPos,
        setCord,
        lensMesh: lens,
        boltMats: { lime: limeMat, metal: metalMat },
        muzzleLightHost,
        muzzleLightLocalPos,
        gun: { magAmmo: 1, maxAmmo: 1, reserve: 20, lastFireTime: -10 },
        drawK: 1,
    };
    applyCrossbowTransforms(wrapper.userData);
    return applyPlasticFinish(wrapper);
}

function applyCrossbowTransforms(gd) {
    const G = CROSSBOW_GEO;
    const z = G.nockRestZ + (G.nockCockedZ - G.nockRestZ) * gd.drawK;
    gd.nock.position.set(0, G.railY + 0.16, z);
    gd.setCord(gd.stringL, gd.camPos[0], gd.nock.position);
    gd.setCord(gd.stringR, gd.camPos[1], gd.nock.position);
}
const CROSSBOW = {
    magSize: 1,
    reserve: 20,
    equipDuration: 1.0,
    moveSpeedMul: 1.05,
    reloadDuration: 1.05,
    fireCooldown: 0.25,
    adsFov: 40,
    revealRadius: 4.0,
    revealDuration: 2.0,
    glintScale: 0.4,
};

function roundRefillCrossbow(gunData) {
    const g = gunData.gun;
    g.magAmmo = CROSSBOW.magSize;
    g.reserve = CROSSBOW.reserve;
    gunData.drawK = 1;
    if (gunData.boltGroup) gunData.boltGroup.visible = true;
    applyCrossbowTransforms(gunData);
}
