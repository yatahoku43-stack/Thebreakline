const REVOLVER_SCALE = 0.2;
const REVOLVER_CHAMBERS = 6;
const REVOLVER_CHAMBER_RADIUS = 0.195;

let _revolverEnvMapCache = null;
function revolverStudioEnvMap() {
    if (_revolverEnvMapCache) return _revolverEnvMapCache;
    const SIZE = 64;

    const faces = [];
    for (let i = 0; i < 6; i++) {
        const c = document.createElement('canvas');
        c.width = c.height = SIZE;
        const ctx = c.getContext('2d');
        if (i === 2) {
            const g = ctx.createRadialGradient(SIZE * 0.5, SIZE * 0.45, 2, SIZE * 0.5, SIZE * 0.45, SIZE * 0.75);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.55, '#d7dee8');
            g.addColorStop(1, '#8b95a3');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, SIZE, SIZE);
        } else if (i === 3) {
            ctx.fillStyle = '#20242b';
            ctx.fillRect(0, 0, SIZE, SIZE);
        } else {
            const g = ctx.createLinearGradient(0, 0, 0, SIZE);
            g.addColorStop(0, '#c9d3e0');
            g.addColorStop(0.5, '#6d7683');
            g.addColorStop(1, '#2b3038');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, SIZE, SIZE);
            if (i === 0) {
                const s = ctx.createLinearGradient(SIZE * 0.3, 0, SIZE * 0.62, 0);
                s.addColorStop(0, 'rgba(255,255,255,0)');
                s.addColorStop(0.5, 'rgba(255,255,255,0.95)');
                s.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = s;
                ctx.fillRect(SIZE * 0.3, 0, SIZE * 0.32, SIZE);
            }
        }
        faces.push(c);
    }
    const tex = new THREE.CubeTexture(faces);
    tex.format = THREE.RGBAFormat;
    tex.needsUpdate = true;
    _revolverEnvMapCache = tex;
    return tex;
}

function buildRevolverCartridge(brassMat, copperMat) {
    const g = new THREE.Group();
    const caseGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.46, 14);
    caseGeo.rotateX(Math.PI / 2);
    const caseMesh = new THREE.Mesh(caseGeo, brassMat);
    caseMesh.position.z = 0.23;
    g.add(caseMesh);

    const rimGeo = new THREE.CylinderGeometry(0.066, 0.066, 0.035, 14);
    rimGeo.rotateX(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, brassMat);
    rim.position.z = 0.018;
    g.add(rim);

    const headGeo = new THREE.CylinderGeometry(0.022, 0.054, 0.2, 14);
    headGeo.rotateX(Math.PI / 2);
    const head = new THREE.Mesh(headGeo, copperMat);
    head.position.z = 0.55;
    head.name = 'revBullet';
    g.add(head);
    g.userData.bulletHead = head;
    return g;
}

function buildRevolverModel() {
    const env = revolverStudioEnvMap();
    const steelMat = new THREE.MeshStandardMaterial({
        color: 0xd9dee6,
        metalness: 0.96,
        roughness: 0.14,
        envMap: env,
        envMapIntensity: 1.35,
    });
    const steelSatinMat = new THREE.MeshStandardMaterial({
        color: 0xb9c0c9,
        metalness: 0.92,
        roughness: 0.3,
        envMap: env,
        envMapIntensity: 1.0,
    });
    const darkSteelMat = new THREE.MeshStandardMaterial({
        color: 0x31363f,
        metalness: 0.88,
        roughness: 0.32,
        envMap: env,
        envMapIntensity: 0.8,
    });
    const blackMat = new THREE.MeshStandardMaterial({
        color: 0x14171c,
        metalness: 0.55,
        roughness: 0.45,
        envMap: env,
        envMapIntensity: 0.5,
    });
    const brassMat = new THREE.MeshStandardMaterial({
        color: 0xe0b23c,
        metalness: 0.95,
        roughness: 0.18,
        envMap: env,
        envMapIntensity: 1.3,
    });
    const copperMat = new THREE.MeshStandardMaterial({
        color: 0xc0742f,
        metalness: 0.85,
        roughness: 0.28,
        envMap: env,
        envMapIntensity: 1.0,
    });
    const moonClipMat = new THREE.MeshStandardMaterial({
        color: 0x555c66,
        metalness: 0.9,
        roughness: 0.38,
        envMap: env,
        envMapIntensity: 0.9,
    });
    const woodMat = new THREE.MeshStandardMaterial({
        color: 0x4a2c13,
        metalness: 0.03,
        roughness: 0.56,
        envMap: env,
        envMapIntensity: 0.12,
    });
    const woodDarkMat = new THREE.MeshStandardMaterial({
        color: 0x2e1a09,
        metalness: 0.03,
        roughness: 0.66,
        envMap: env,
        envMapIntensity: 0.1,
    });
    const orangeMat = new THREE.MeshStandardMaterial({
        color: 0xff7a1a,
        metalness: 0.1,
        roughness: 0.4,
        emissive: new THREE.Color(0x7a2a00),
        emissiveIntensity: 0.35,
    });

    const revolverGroup = new THREE.Group();
    const bodyGroup = new THREE.Group();
    revolverGroup.add(bodyGroup);
    const frameGroup = new THREE.Group();
    bodyGroup.add(frameGroup);

    const BARREL_BACK = 0.52,
        BARREL_FRONT = 2.46;
    const barrelLen = BARREL_FRONT - BARREL_BACK;
    const barrelMidZ = (BARREL_FRONT + BARREL_BACK) / 2;

    const barrelGeo = new THREE.CylinderGeometry(0.105, 0.105, barrelLen, 20);
    barrelGeo.rotateX(Math.PI / 2);
    const barrelMesh = new THREE.Mesh(barrelGeo, steelMat);
    barrelMesh.position.set(0, 0.075, barrelMidZ);
    barrelMesh.castShadow = true;
    frameGroup.add(barrelMesh);

    const boreGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.1, 14);
    boreGeo.rotateX(Math.PI / 2);
    const bore = new THREE.Mesh(boreGeo, blackMat);
    bore.position.set(0, 0.075, BARREL_FRONT - 0.03);
    frameGroup.add(bore);

    const ribGeo = new THREE.BoxGeometry(0.115, 0.075, barrelLen);
    const rib = new THREE.Mesh(ribGeo, steelSatinMat);
    rib.position.set(0, 0.205, barrelMidZ);
    frameGroup.add(rib);
    for (let i = 0; i < 7; i++) {
        const slitGeo = new THREE.BoxGeometry(0.125, 0.035, 0.05);
        const slit = new THREE.Mesh(slitGeo, blackMat);
        slit.position.set(0, 0.205, BARREL_BACK + 0.28 + i * 0.24);
        frameGroup.add(slit);
    }

    const lugGeo = new THREE.BoxGeometry(0.165, 0.235, barrelLen - 0.1);
    const lug = new THREE.Mesh(lugGeo, steelMat);
    lug.position.set(0, -0.095, barrelMidZ + 0.02);
    lug.castShadow = true;
    frameGroup.add(lug);

    for (const sx of [-1, 1]) {
        const chamGeo = new THREE.BoxGeometry(0.03, 0.1, barrelLen - 0.16);
        const cham = new THREE.Mesh(chamGeo, steelSatinMat);
        cham.position.set(sx * 0.082, -0.185, barrelMidZ + 0.02);
        frameGroup.add(cham);
    }

    const fsGeo = new THREE.BoxGeometry(0.07, 0.15, 0.2);
    const frontSight = new THREE.Mesh(fsGeo, blackMat);
    frontSight.position.set(0, 0.315, BARREL_FRONT - 0.16);
    frameGroup.add(frontSight);
    const fsInsGeo = new THREE.BoxGeometry(0.045, 0.125, 0.045);
    const fsIns = new THREE.Mesh(fsInsGeo, orangeMat);
    fsIns.position.set(0, 0.325, BARREL_FRONT - 0.075);
    frameGroup.add(fsIns);

    const topStrapGeo = new THREE.BoxGeometry(0.3, 0.095, 1.18);
    const topStrap = new THREE.Mesh(topStrapGeo, steelMat);
    topStrap.position.set(0, 0.295, -0.06);
    topStrap.castShadow = true;
    frameGroup.add(topStrap);

    const rsGeo = new THREE.BoxGeometry(0.22, 0.085, 0.17);
    const rearSight = new THREE.Mesh(rsGeo, blackMat);
    rearSight.position.set(0, 0.355, -0.6);
    frameGroup.add(rearSight);
    const rsNotchGeo = new THREE.BoxGeometry(0.045, 0.06, 0.18);
    const rsNotch = new THREE.Mesh(
        rsNotchGeo,
        new THREE.MeshStandardMaterial({ color: 0x05070a, metalness: 0.2, roughness: 0.8 })
    );
    rsNotch.position.set(0, 0.375, -0.6);
    frameGroup.add(rsNotch);

    const breechGeo = new THREE.BoxGeometry(0.33, 0.62, 0.2);
    const breech = new THREE.Mesh(breechGeo, steelMat);
    breech.position.set(0, 0.03, -0.64);
    breech.castShadow = true;
    frameGroup.add(breech);
    const shieldGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.1, 20);
    shieldGeo.rotateX(Math.PI / 2);
    const recoilShield = new THREE.Mesh(shieldGeo, steelSatinMat);
    recoilShield.position.set(0, 0.075, -0.56);
    frameGroup.add(recoilShield);

    const fpGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.05, 10);
    fpGeo.rotateX(Math.PI / 2);
    const firingPin = new THREE.Mesh(fpGeo, blackMat);
    firingPin.position.set(0, 0.075, -0.52);
    frameGroup.add(firingPin);

    const lowerGeo = new THREE.BoxGeometry(0.275, 0.3, 0.66);
    const lower = new THREE.Mesh(lowerGeo, steelMat);
    lower.position.set(0, -0.28, -0.4);
    lower.castShadow = true;
    frameGroup.add(lower);

    const backStrapGeo = new THREE.BoxGeometry(0.26, 0.55, 0.13);
    const backStrap = new THREE.Mesh(backStrapGeo, steelMat);
    backStrap.position.set(0, -0.38, -0.73);
    backStrap.rotation.x = -0.2;
    frameGroup.add(backStrap);

    const spGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16);
    spGeo.rotateY(Math.PI / 2);
    const sidePlate = new THREE.Mesh(spGeo, steelSatinMat);
    sidePlate.position.set(0.142, -0.22, -0.55);
    frameGroup.add(sidePlate);

    const latchGeo = new THREE.BoxGeometry(0.05, 0.13, 0.26);
    const latchMesh = new THREE.Mesh(latchGeo, steelSatinMat);
    latchMesh.position.set(-0.172, 0.14, -0.55);
    frameGroup.add(latchMesh);
    latchMesh.userData.baseZ = -0.55;

    const guardWrap = new THREE.Group();
    guardWrap.rotation.y = Math.PI / 2;
    guardWrap.position.set(0, -0.5, -0.38);
    frameGroup.add(guardWrap);
    const guardGeo = new THREE.TorusGeometry(0.195, 0.035, 8, 24);
    const guard = new THREE.Mesh(guardGeo, steelMat);
    guard.scale.set(1.0, 0.85, 1.0);
    guardWrap.add(guard);

    const triggerPivot = new THREE.Group();
    triggerPivot.position.set(0, -0.36, -0.4);
    frameGroup.add(triggerPivot);
    const triggerGeo = new THREE.BoxGeometry(0.055, 0.25, 0.075);
    const triggerMesh = new THREE.Mesh(triggerGeo, darkSteelMat);
    triggerMesh.position.set(0, -0.12, 0.02);
    triggerMesh.rotation.x = -0.12;
    triggerPivot.add(triggerMesh);

    const hammerGroup = new THREE.Group();
    hammerGroup.position.set(0, 0.1, -0.76);
    frameGroup.add(hammerGroup);
    const hammerBodyGeo = new THREE.BoxGeometry(0.072, 0.32, 0.12);
    const hammerBody = new THREE.Mesh(hammerBodyGeo, darkSteelMat);
    hammerBody.position.set(0, 0.16, -0.1);
    hammerGroup.add(hammerBody);

    const spurGeo = new THREE.BoxGeometry(0.082, 0.065, 0.2);
    const spur = new THREE.Mesh(spurGeo, darkSteelMat);
    spur.position.set(0, 0.325, -0.17);
    hammerGroup.add(spur);

    for (let i = 0; i < 4; i++) {
        const gr = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.02, 0.022), blackMat);
        gr.position.set(0, 0.362, -0.24 + i * 0.042);
        hammerGroup.add(gr);
    }

    const CRANE_HINGE = { x: -0.215, y: 0.075, z: 0.47 };
    const cranePivotGroup = new THREE.Group();
    cranePivotGroup.position.set(CRANE_HINGE.x, CRANE_HINGE.y, CRANE_HINGE.z);
    frameGroup.add(cranePivotGroup);

    const craneArmGeo = new THREE.BoxGeometry(0.3, 0.19, 0.3);
    const craneArm = new THREE.Mesh(craneArmGeo, steelMat);
    craneArm.position.set(-CRANE_HINGE.x * 0.6, -0.02, -0.18);
    cranePivotGroup.add(craneArm);

    const cylinderSpinGroup = new THREE.Group();
    cylinderSpinGroup.position.set(-CRANE_HINGE.x, 0, -0.47);
    cranePivotGroup.add(cylinderSpinGroup);

    const CYL_R = 0.305,
        CYL_LEN = 0.95;
    const cylGeo = new THREE.CylinderGeometry(CYL_R, CYL_R, CYL_LEN, 28);
    cylGeo.rotateX(Math.PI / 2);
    const cylinderBody = new THREE.Mesh(cylGeo, steelMat);
    cylinderBody.castShadow = true;
    cylinderSpinGroup.add(cylinderBody);

    for (let i = 0; i < REVOLVER_CHAMBERS; i++) {
        const a = (i / REVOLVER_CHAMBERS) * Math.PI * 2;

        const fa = a + Math.PI / REVOLVER_CHAMBERS;
        const fluteGeo = new THREE.BoxGeometry(0.115, 0.035, 0.58);
        const flute = new THREE.Mesh(fluteGeo, darkSteelMat);
        flute.position.set(Math.cos(fa) * (CYL_R - 0.015), Math.sin(fa) * (CYL_R - 0.015), 0);
        flute.rotation.z = fa;
        cylinderSpinGroup.add(flute);

        const holeGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.06, 12);
        holeGeo.rotateX(Math.PI / 2);
        const hole = new THREE.Mesh(holeGeo, blackMat);
        hole.position.set(
            Math.cos(a) * REVOLVER_CHAMBER_RADIUS,
            Math.sin(a) * REVOLVER_CHAMBER_RADIUS,
            CYL_LEN / 2 - 0.02
        );
        cylinderSpinGroup.add(hole);
    }

    const ejectorGroup = new THREE.Group();
    cylinderSpinGroup.add(ejectorGroup);

    const rodGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.45, 12);
    rodGeo.rotateX(Math.PI / 2);
    const ejectorRod = new THREE.Mesh(rodGeo, steelSatinMat);
    ejectorRod.position.z = 0.6;
    ejectorGroup.add(ejectorRod);

    const rodHeadGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.14, 12);
    rodHeadGeo.rotateX(Math.PI / 2);
    const rodHead = new THREE.Mesh(rodHeadGeo, darkSteelMat);
    rodHead.position.z = 1.28;
    ejectorGroup.add(rodHead);

    const starGeo = new THREE.CylinderGeometry(0.195, 0.195, 0.05, REVOLVER_CHAMBERS);
    starGeo.rotateX(Math.PI / 2);
    const starMesh = new THREE.Mesh(starGeo, darkSteelMat);
    starMesh.position.z = -CYL_LEN / 2 + 0.03;
    ejectorGroup.add(starMesh);

    const moonClipGroup = new THREE.Group();
    moonClipGroup.position.z = -CYL_LEN / 2 + 0.06;
    ejectorGroup.add(moonClipGroup);
    const clipRingGeo = new THREE.TorusGeometry(REVOLVER_CHAMBER_RADIUS, 0.022, 8, 24);
    const clipRing = new THREE.Mesh(clipRingGeo, moonClipMat);
    moonClipGroup.add(clipRing);

    const cartridgeMeshes = [];
    for (let i = 0; i < REVOLVER_CHAMBERS; i++) {
        const a = (i / REVOLVER_CHAMBERS) * Math.PI * 2;
        const cart = buildRevolverCartridge(brassMat, copperMat);
        cart.position.set(Math.cos(a) * REVOLVER_CHAMBER_RADIUS, Math.sin(a) * REVOLVER_CHAMBER_RADIUS, 0);
        moonClipGroup.add(cart);
        cartridgeMeshes.push(cart);
    }

    const gripShape = new THREE.Shape();
    gripShape.moveTo(-0.03, 0.22);
    gripShape.lineTo(0.14, 0.26);
    gripShape.lineTo(0.27, -0.08);
    gripShape.lineTo(0.32, -0.46);
    gripShape.quadraticCurveTo(0.29, -0.71, 0.12, -0.78);
    gripShape.quadraticCurveTo(-0.01, -0.8, -0.05, -0.62);
    gripShape.lineTo(-0.08, -0.34);
    gripShape.quadraticCurveTo(-0.07, -0.02, -0.03, 0.22);
    const GRIP_DEPTH = 0.285;
    const gripGeo = new THREE.ExtrudeGeometry(gripShape, {
        depth: GRIP_DEPTH,
        bevelEnabled: true,
        bevelSegments: 3,
        steps: 1,
        bevelSize: 0.024,
        bevelThickness: 0.022,
    });
    gripGeo.translate(0, 0, -GRIP_DEPTH / 2);

    const GRIP_ANCHOR = { y: -0.5, z: -0.58 };
    const grip = new THREE.Mesh(gripGeo, woodMat);
    grip.position.set(0, GRIP_ANCHOR.y, GRIP_ANCHOR.z);
    grip.rotation.y = Math.PI / 2;
    grip.castShadow = true;
    frameGroup.add(grip);

    const GRIP_CENTER = { y: GRIP_ANCHOR.y - 0.3, z: GRIP_ANCHOR.z - 0.14 };

    for (let i = 0; i < 3; i++) {
        const grainGeo = new THREE.BoxGeometry(0.315, 0.028, 0.3 - i * 0.05);
        const grain = new THREE.Mesh(grainGeo, woodDarkMat);
        grain.position.set(0, GRIP_ANCHOR.y - 0.08 - i * 0.22, GRIP_ANCHOR.z - 0.16 - i * 0.02);
        grain.rotation.x = 0.22;
        frameGroup.add(grain);
    }

    const pinGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.34, 10);
    pinGeo.rotateZ(Math.PI / 2);
    const gripPin = new THREE.Mesh(pinGeo, steelSatinMat);
    gripPin.position.set(0, GRIP_ANCHOR.y - 0.28, GRIP_ANCHOR.z - 0.16);
    frameGroup.add(gripPin);

    const wrapper = new THREE.Group();
    wrapper.add(revolverGroup);
    wrapper.scale.setScalar(REVOLVER_SCALE);

    bodyGroup.position.set(0, -GRIP_CENTER.y, -GRIP_CENTER.z);
    wrapper.position.set(0, 0, 0);
    wrapper.rotation.y = Math.PI;

    const muzzleLightLocalPos = new THREE.Vector3(0, 0.075, BARREL_FRONT + 0.06);
    const smokeParticles = [];
    for (let i = 0; i < 10; i++) {
        const pGeo = new THREE.DodecahedronGeometry(0.09, 1);
        const pMat = new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 });
        const p = new THREE.Mesh(pGeo, pMat);
        p.visible = false;
        bodyGroup.add(p);
        smokeParticles.push(p);
    }

    wrapper.userData = {
        isRifle: false,
        isRevolver: true,

        rightHanded: true,
        oneHanded: true,
        revolverGroup,
        bodyGroup,
        frameGroup,
        cranePivotGroup,
        cylinderSpinGroup,
        ejectorGroup,
        moonClipGroup,
        craneArm,
        craneBaseX: CRANE_HINGE.x,
        cartridgeMeshes,
        hammerGroup,
        triggerPivot,
        triggerMesh,
        latchMesh,
        barrelMesh,
        brassMat,
        copperMat,
        moonClipMat,
        muzzleLightLocalPos,
        muzzleLightHost: bodyGroup,
        smokeParticles,
        cylLen: CYL_LEN,

        gun: {
            chambers: Array(REVOLVER_CHAMBERS).fill('LIVE'),
            currentChamber: 0,
            magAmmo: REVOLVER_CHAMBERS,
            maxAmmo: REVOLVER_CHAMBERS,
            reserveCap: 36,
            isMagIn: true,
            chamber: 'LIVE',
            clipIn: true,
            craneOpen: 0,
            cylinderAngle: 0,
            ejectPush: 0,
            latchPush: 0,
            hammerCock: 0,
            triggerPull: 0,
            barrelTilt: 0,
            recoilKick: 0,
            firing: false,
            reloading: false,
            fanning: false,
            lastFireTime: -999,
        },
    };

    wrapper.traverse((o) => {
        if (o.isMesh && o.material && !Array.isArray(o.material)) {
            o.material.userData = o.material.userData || {};
            o.material.userData.plasticFinished = true;
        }
    });
    return wrapper;
}
