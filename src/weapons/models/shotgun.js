const SHOTGUN_ARM_STRETCH = 1.38;
const SHOTGUN_SCALE = 0.28;

const SHOTGUN_GEO = {
    pumpRestZ: 0.98,
    pumpTravel: 0.3,
    boltRestZ: 0.1,
    boltTravel: 0.3,
    portPos: new THREE.Vector3(0.125, 0.06, 0.1),
    gatePos: new THREE.Vector3(0, -0.215, 0.12),
    gripLocal: { y: -0.32, z: -0.55 },
    tubeY: -0.11,
    barrelY: 0.12,
};

function buildShotgunModel() {
    const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x262c38,
        roughness: 0.55,
        metalness: 0.35,
        flatShading: true,
    });
    const darkMat = new THREE.MeshStandardMaterial({
        color: 0x1a1e27,
        roughness: 0.6,
        metalness: 0.3,
        flatShading: true,
    });
    const boltMat = new THREE.MeshStandardMaterial({
        color: 0x4a5160,
        roughness: 0.35,
        metalness: 0.6,
        flatShading: true,
    });
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x050608 });
    const shellRedMat = new THREE.MeshStandardMaterial({
        color: 0xcf1f1f,
        roughness: 0.4,
        metalness: 0.1,
        flatShading: true,
    });
    const shellBrassMat = new THREE.MeshStandardMaterial({
        color: 0xe6a94a,
        roughness: 0.35,
        metalness: 0.5,
        flatShading: true,
    });
    const spentRedMat = new THREE.MeshStandardMaterial({
        color: 0x6a1a1a,
        roughness: 0.7,
        metalness: 0.05,
        flatShading: true,
    });
    const G = SHOTGUN_GEO;

    const octZ = (r, len, mat) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat);
        m.rotation.x = Math.PI / 2;
        m.rotation.y = Math.PI / 8;
        m.castShadow = true;
        m.receiveShadow = true;
        return m;
    };
    const box = (w, h, d, mat) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.castShadow = true;
        m.receiveShadow = true;
        return m;
    };

    const shotgunGroup = new THREE.Group();

    const receiver = box(0.24, 0.4, 0.94, bodyMat);
    receiver.position.set(0, 0, -0.11);
    shotgunGroup.add(receiver);
    const receiverTop = box(0.19, 0.08, 0.9, bodyMat);
    receiverTop.position.set(0, 0.23, -0.11);
    shotgunGroup.add(receiverTop);

    const barrel = octZ(0.085, 2.24, bodyMat);
    barrel.position.set(0, G.barrelY, 1.48);
    shotgunGroup.add(barrel);
    const muzzle = octZ(0.112, 0.26, bodyMat);
    muzzle.position.set(0, G.barrelY, 2.48);
    shotgunGroup.add(muzzle);
    const hole = octZ(0.07, 0.02, holeMat);
    hole.position.set(0, G.barrelY, 2.615);
    shotgunGroup.add(hole);

    const magTube = octZ(0.085, 1.94, bodyMat);
    magTube.position.set(0, G.tubeY, 1.33);
    shotgunGroup.add(magTube);
    const tubeCap = octZ(0.108, 0.16, bodyMat);
    tubeCap.position.set(0, G.tubeY, 2.38);
    shotgunGroup.add(tubeCap);
    const clamp = box(0.14, 0.3, 0.1, darkMat);
    clamp.position.set(0, 0.005, 2.2);
    shotgunGroup.add(clamp);

    const pumpGroup = new THREE.Group();

    const pumpBody = octZ(0.158, 0.5, bodyMat);
    pumpGroup.add(pumpBody);
    const pumpFront = octZ(0.132, 0.06, bodyMat);
    pumpFront.position.z = 0.28;
    pumpGroup.add(pumpFront);
    const pumpBack = octZ(0.132, 0.06, bodyMat);
    pumpBack.position.z = -0.28;
    pumpGroup.add(pumpBack);
    pumpGroup.position.set(0, G.tubeY, G.pumpRestZ);
    shotgunGroup.add(pumpGroup);

    const port = box(0.012, 0.15, 0.3, holeMat);
    port.position.set(G.portPos.x, G.portPos.y, G.portPos.z);
    shotgunGroup.add(port);
    const boltMesh = box(0.018, 0.15, 0.3, boltMat);
    boltMesh.position.set(G.portPos.x + 0.006, G.portPos.y, G.boltRestZ);
    shotgunGroup.add(boltMesh);

    const chamberShell = createShotgunShellMesh(shellRedMat, shellBrassMat);
    chamberShell.rotation.x = Math.PI / 2;
    chamberShell.scale.setScalar(0.92);
    chamberShell.position.set(G.portPos.x - 0.02, G.portPos.y, G.portPos.z + 0.02);
    shotgunGroup.add(chamberShell);

    const portRear = box(0.02, 0.17, 0.1, darkMat);
    portRear.position.set(G.portPos.x + 0.004, G.portPos.y, G.portPos.z - 0.21);
    shotgunGroup.add(portRear);

    const gate = box(0.12, 0.012, 0.3, holeMat);
    gate.position.copy(G.gatePos);
    shotgunGroup.add(gate);

    const guard = box(0.06, 0.03, 0.34, darkMat);
    guard.position.set(0, -0.36, -0.3);
    shotgunGroup.add(guard);
    const guardFront = box(0.06, 0.16, 0.03, darkMat);
    guardFront.position.set(0, -0.28, -0.13);
    shotgunGroup.add(guardFront);
    const triggerMesh = box(0.03, 0.11, 0.04, boltMat);
    triggerMesh.position.set(0, -0.26, -0.26);
    triggerMesh.rotation.x = 0.2;
    shotgunGroup.add(triggerMesh);

    const gripGroup = new THREE.Group();
    const grip = box(0.18, 0.56, 0.26, darkMat);
    grip.rotation.x = 0.3;
    grip.position.set(0, -0.32, -0.55);
    gripGroup.add(grip);
    const gripCap = box(0.2, 0.06, 0.3, darkMat);
    gripCap.rotation.x = 0.3;
    gripCap.position.set(0, -0.58, -0.64);
    gripGroup.add(gripCap);

    const stock = box(0.19, 0.28, 0.34, darkMat);
    stock.rotation.x = 0.38;
    stock.position.set(0, -0.16, -0.78);
    gripGroup.add(stock);
    const butt = box(0.21, 0.4, 0.1, darkMat);
    butt.rotation.x = 0.38;
    butt.position.set(0, -0.26, -0.95);
    gripGroup.add(butt);
    shotgunGroup.add(gripGroup);

    const saddle = box(0.05, 0.25, 0.74, darkMat);
    saddle.position.set(-0.145, 0.03, -0.01);
    shotgunGroup.add(saddle);
    const saddleShells = [];
    [-0.29, -0.15, -0.01, 0.13, 0.27].forEach((zPos) => {
        const shell = createShotgunShellMesh(shellRedMat, shellBrassMat);
        shell.rotation.x = Math.PI;
        shell.position.set(-0.2, 0.02, zPos);
        shell.userData.homePosition = shell.position.clone();
        shell.userData.homeRotation = shell.rotation.clone();
        shotgunGroup.add(shell);
        saddleShells.push(shell);
    });

    const rearSight = box(0.07, 0.05, 0.16, darkMat);
    rearSight.position.set(0, 0.29, -0.22);
    shotgunGroup.add(rearSight);
    const frontSight = box(0.035, 0.07, 0.05, boltMat);
    frontSight.position.set(0, G.barrelY + 0.11, 2.46);
    shotgunGroup.add(frontSight);

    const wrapper = new THREE.Group();
    wrapper.add(shotgunGroup);
    wrapper.scale.setScalar(SHOTGUN_SCALE);

    const GRIP_LOCAL = G.gripLocal;
    shotgunGroup.position.set(0, -GRIP_LOCAL.y, -GRIP_LOCAL.z);
    wrapper.rotation.y = 0;

    const muzzleLightLocalPos = new THREE.Vector3(0, G.barrelY, 2.66);
    const smokeParticles = [];
    for (let i = 0; i < 10; i++) {
        const pGeo = new THREE.DodecahedronGeometry(0.09, 1);
        const pMat = new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 });
        const p = new THREE.Mesh(pGeo, pMat);
        p.visible = false;
        shotgunGroup.add(p);
        smokeParticles.push(p);
    }

    wrapper.userData = {
        shotgunGroup,
        pumpGroup,
        boltMesh,
        triggerMesh,
        saddleShells,
        chamberShell,
        loadingGatePos: G.gatePos.clone(),
        portPos: G.portPos.clone(),

        adsRearSight: rearSight,
        adsFrontSight: frontSight,
        shellRedMat,
        shellBrassMat,
        spentRedMat,
        muzzleLightLocalPos,
        muzzleLightHost: shotgunGroup,
        smokeParticles,
        isRifle: false,
        isShotgun: true,

        gun: {
            chamber: 'LIVE',
            spentInChamber: false,
            magAmmo: 4,
            maxAmmo: 5,
            isMagIn: true,
            slidePos: 0,
            barrelTilt: 0,
            pumpTilt: 0,
            recoilKick: 0,
            firing: false,
            pumping: false,
            nextRefillShellIndex: 0,
            reloading: false,
        },
    };
    applyShotgunTransforms(wrapper.userData);
    return applyPlasticFinish(wrapper);
}

const FLARE_SCALE = 0.26;

const FLARE_SPIN_PIVOT_LOCAL = { y: -0.25, z: 0.05 };
