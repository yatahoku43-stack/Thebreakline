const RPG7_CONFIG = {
    directDamage: 100,
    splashMax: 60,
    splashMin: 40,
    splashRadius: 2.0,
    magSize: 1,
    reserve: 18,
    equipDuration: 1.0,
    moveSpeedMul: 0.85,
    reloadDuration: 3.5,
    rocketSpeed: 17,
    rocketMaxLife: 6.5,
    directHitRadius: 0.55,
    fireCooldown: 0.3,

    selfBlastRadius: 4.0,
    selfBlastMax: 24,
    selfBlastMin: 8,
    selfBlastHorizMul: 1.0,
    selfBlastGroundLift: 4.2,
    blastFallGravityMul: 0.65,
    blastSpeedBoost: 1.4,
    blastSpeedBoostTime: 2.0,
};
const RPG7_SCALE = 0.28;

const RPG7_GEO = {
    tubeR: 0.15,
    tubeY: 0.5,
    tubeBack: -0.65,
    tubeFront: 2.3,
    frontGrip: { y: 0.3, z: 0.45 },
    warheadBase: 2.3,
    warheadScale: 0.8,
};

const RPG_AIM_POSE_CONFIG = Object.assign({}, SHOTGUN_AIM_POSE_CONFIG, {
    shoulderAngle: SHOTGUN_AIM_POSE_CONFIG.shoulderAngle + 0.297,
    shoulderYaw: SHOTGUN_AIM_POSE_CONFIG.shoulderYaw,
    elbowAngle: SHOTGUN_AIM_POSE_CONFIG.elbowAngle - 0.4,

    offShoulderAngle: -1.557,
    offShoulderYaw: 0.691,
    offElbowAngle: -0.01,
    offElbowYaw: -1.602,
    offWristAngle: 0.102,
    offWristYaw: 1.004,
});

function buildRpg7WarheadModel() {
    const green = new THREE.MeshStandardMaterial({
        color: 0x3e6b2b,
        roughness: 0.6,
        metalness: 0.05,
        flatShading: true,
    });
    const greenDark = new THREE.MeshStandardMaterial({
        color: 0x2f5421,
        roughness: 0.65,
        metalness: 0.05,
        flatShading: true,
    });
    const g = new THREE.Group();
    const seg = (r0, r1, z0, z1, mat) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, z1 - z0, 8), mat);
        m.rotation.x = Math.PI / 2;
        m.position.z = (z0 + z1) / 2;
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
        return m;
    };

    seg(0.11, 0.11, 0.0, 0.32, greenDark);
    seg(0.13, 0.2, 0.32, 0.62, green);
    seg(0.2, 0.56, 0.62, 1.9, green);
    seg(0.56, 0.52, 1.9, 2.3, green);
    seg(0.52, 0.24, 2.3, 3.5, green);
    seg(0.24, 0.2, 3.5, 3.75, green);
    g.scale.setScalar(RPG7_GEO.warheadScale);
    return g;
}

function buildRpg7Model() {
    const G = RPG7_GEO;
    const tubeMat = new THREE.MeshStandardMaterial({
        color: 0x282e3c,
        roughness: 0.55,
        metalness: 0.3,
        flatShading: true,
    });
    const darkMat = new THREE.MeshStandardMaterial({
        color: 0x1b1f28,
        roughness: 0.6,
        metalness: 0.3,
        flatShading: true,
    });
    const woodMat = new THREE.MeshStandardMaterial({
        color: 0xb4552a,
        roughness: 0.75,
        metalness: 0.0,
        flatShading: true,
    });
    const woodDark = new THREE.MeshStandardMaterial({
        color: 0x8c3f1f,
        roughness: 0.8,
        metalness: 0.0,
        flatShading: true,
    });
    const body = new THREE.Group();
    const Y = G.tubeY;
    const octZ = (r0, r1, z0, z1, mat) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, z1 - z0, 8), mat);
        m.rotation.x = Math.PI / 2;
        m.rotation.y = Math.PI / 8;
        m.position.set(0, Y, (z0 + z1) / 2);
        m.castShadow = true;
        m.receiveShadow = true;
        body.add(m);
        return m;
    };
    const box = (w, h, d, x, y, z, mat, rx) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        m.castShadow = true;
        m.receiveShadow = true;
        body.add(m);
        return m;
    };

    octZ(G.tubeR, G.tubeR, -0.35, G.tubeFront, tubeMat);

    for (const [z, r] of [
        [1.62, 0.19],
        [1.86, 0.19],
        [2.08, 0.18],
        [2.27, 0.17],
    ])
        octZ(r, r, z - 0.09, z + 0.09, darkMat);

    octZ(0.2, 0.2, -0.3, 0.02, woodMat);
    octZ(0.16, 0.16, -0.42, -0.3, darkMat);
    octZ(0.24, 0.19, -0.65, -0.42, tubeMat);
    const nozzle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.02, 8),
        new THREE.MeshBasicMaterial({ color: 0x07080a })
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.rotation.y = Math.PI / 8;
    nozzle.position.set(0, Y, -0.655);
    body.add(nozzle);

    const sight = (z, h) => {
        const top = Y + G.tubeR + h;
        box(0.05, h, 0.05, -0.07, Y + G.tubeR + h / 2, z, darkMat);
        box(0.05, h, 0.05, 0.07, Y + G.tubeR + h / 2, z, darkMat);
        box(0.19, 0.05, 0.05, 0, top, z, darkMat);
        box(0.16, 0.06, 0.16, 0, Y + G.tubeR + 0.02, z, darkMat);
    };
    const frontSight = sight(2.0, 0.32);
    sight(0.3, 0.26);

    box(0.2, 0.24, 0.36, 0, Y - G.tubeR - 0.1, 0.0, darkMat);
    box(0.16, 0.44, 0.2, 0, 0.02, 0, woodMat, 0.18);
    box(0.04, 0.1, 0.04, 0, Y - G.tubeR - 0.28, 0.13, darkMat, -0.3);
    box(0.05, 0.04, 0.18, 0, Y - G.tubeR - 0.4, 0.12, darkMat);

    box(0.14, 0.1, 0.2, 0, Y - G.tubeR - 0.03, G.frontGrip.z, darkMat);
    box(0.13, 0.38, 0.17, 0, G.frontGrip.y - 0.2, G.frontGrip.z, woodDark, 0.12);

    const warheadGroup = buildRpg7WarheadModel();
    warheadGroup.position.set(0, Y, G.warheadBase - 0.26);
    body.add(warheadGroup);
    const warheadSeatZ = warheadGroup.position.z;

    const wrapper = new THREE.Group();
    wrapper.add(body);
    wrapper.scale.setScalar(RPG7_SCALE);
    wrapper.userData = {
        body,
        warheadGroup,
        warheadSeatZ,
        muzzleLocalPos: new THREE.Vector3(0, Y, G.warheadBase),
        backblastLocalPos: new THREE.Vector3(0, Y, -0.66),
        gun: {
            magAmmo: RPG7_CONFIG.magSize,
            maxAmmo: RPG7_CONFIG.magSize,
            reserve: RPG7_CONFIG.reserve,
            lastFireTime: 0,
            firing: false,
        },
        isRifle: false,
        isRpg7: true,
    };
    return wrapper;
}

function roundRefillRpg(gunData) {
    const g = gunData.gun;
    g.magAmmo = RPG7_CONFIG.magSize;
    g.reserve = RPG7_CONFIG.reserve;
    if (gunData.warheadGroup) gunData.warheadGroup.visible = true;
}

function buildRpgRocketModel() {
    const g = new THREE.Group();
    const w = buildRpg7WarheadModel();
    w.scale.multiplyScalar(RPG7_SCALE);
    w.position.z = -0.3;
    g.add(w);
    const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.07, 0.45, 8),
        new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.9 })
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.z = -0.52;
    g.add(flame);
    g.userData.flameMesh = flame;
    return g;
}
