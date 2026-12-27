const GUNBLADE = {
    range: 2.6,
    coneDeg: 75,
    swingDuration: 0.46,
    hitAt: 0.4,
    cooldown: 0.52,
    damageBody: 35,
    damageHead: 50,
    magSize: 12,
    reserve: 0,
    shotCooldown: 0.75,
    reloadDuration: 1.2,
    dashDistance: 4.8,
    dashSpeed: 30,
    dashMaxTime: 0.32,
    dashStepMax: 0.12,
    dashCooldown: 1.5,
    equipDuration: 0.55,
    moveSpeedMul: 0.95,
};
const GUNBLADE_MUZZLE = new THREE.Vector3(0, 0.035, 0.45);
const GUNBLADE_SCALE = 1.2;
const GUNBLADE_IDLE_ROLL = 0.45;
function buildGunbladeModel() {
    const wrapper = new THREE.Group();
    const tiltGroup = new THREE.Group();
    const kickGroup = new THREE.Group();
    const body = new THREE.Group();
    wrapper.add(tiltGroup);
    tiltGroup.add(kickGroup);
    kickGroup.add(body);
    const navy = new THREE.MeshStandardMaterial({ color: 0x27313f, roughness: 0.55, metalness: 0.2 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x151a22, roughness: 0.6, metalness: 0.2 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xb8b7da, roughness: 0.3, metalness: 0.35 });
    const spine = new THREE.MeshStandardMaterial({ color: 0x7e7ca3, roughness: 0.4, metalness: 0.3 });
    const box = (w, h, d, mat, x, y, z, rx) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        body.add(m);
        return m;
    };

    box(0.036, 0.125, 0.046, navy, 0, -0.052, -0.012, 0.28);
    box(0.04, 0.016, 0.052, dark, 0, -0.112, -0.03, 0.28);
    box(0.012, 0.01, 0.06, dark, 0, -0.04, 0.05);
    box(0.012, 0.04, 0.01, dark, 0, -0.022, 0.078);
    box(0.008, 0.026, 0.01, dark, 0, -0.018, 0.04, 0.3);

    box(0.046, 0.066, 0.17, navy, 0, 0.022, 0.05);
    box(0.016, 0.03, 0.024, dark, 0, 0.066, -0.028, -0.5);

    const cylGeo = new THREE.CylinderGeometry(0.031, 0.031, 0.07, 10);
    cylGeo.rotateX(Math.PI / 2);
    const cyl = new THREE.Mesh(cylGeo, dark);
    cyl.position.set(0, 0.028, 0.062);
    body.add(cyl);

    const barGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.3, 10);
    barGeo.rotateX(Math.PI / 2);
    const bar = new THREE.Mesh(barGeo, dark);
    bar.position.set(0, 0.035, 0.29);
    body.add(bar);
    const ringGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.02, 10);
    ringGeo.rotateX(Math.PI / 2);
    const ring = new THREE.Mesh(ringGeo, navy);
    ring.position.set(0, 0.035, 0.435);
    body.add(ring);

    const sh = new THREE.Shape();
    sh.moveTo(0.075, 0.052);
    sh.lineTo(0.62, 0.052);
    sh.lineTo(0.8, 0.215);
    sh.lineTo(0.66, 0.232);
    sh.lineTo(0.1, 0.182);
    sh.quadraticCurveTo(0.06, 0.16, 0.075, 0.052);
    const bladeGeo = new THREE.ExtrudeGeometry(sh, {
        depth: 0.008,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.006,
        bevelSegments: 1,
        curveSegments: 4,
    });
    bladeGeo.translate(0, 0, -0.004);
    bladeGeo.rotateY(-Math.PI / 2);
    body.add(new THREE.Mesh(bladeGeo, steel));

    box(0.018, 0.022, 0.55, spine, 0, 0.06, 0.345);
    box(0.03, 0.09, 0.04, navy, 0, 0.095, 0.085);
    for (const z of [0.16, 0.26]) {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.026, 8), dark);
        r.rotation.z = Math.PI / 2;
        r.position.set(0, 0.075, z);
        body.add(r);
    }

    const flashMat = new THREE.MeshBasicMaterial({
        color: 0xffb54a,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const flash = new THREE.Group();
    for (const r of [0, Math.PI / 2]) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.07), flashMat);
        pl.rotation.y = Math.PI / 2;
        pl.rotation.x = r;
        pl.position.z = 0.08;
        flash.add(pl);
        const pl2 = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), flashMat);
        pl2.rotation.z = r + Math.PI / 4;
        flash.add(pl2);
    }
    flash.position.copy(GUNBLADE_MUZZLE);
    flash.visible = false;
    flash.traverse((o) => {
        o.raycast = () => {};
    });
    body.add(flash);
    body.scale.setScalar(GUNBLADE_SCALE);
    wrapper.userData = {
        isGunblade: true,
        tiltGroup,
        kickGroup,
        body,
        flash,
        gun: {
            magAmmo: GUNBLADE.magSize,
            maxAmmo: GUNBLADE.magSize,
            reserve: GUNBLADE.reserve,
            chamber: 'EMPTY',
            isMagIn: true,
            lastFireTime: -999,
            reloading: false,
        },
    };
    return applyPlasticFinish(wrapper);
}
function roundRefillGunblade(gunData) {
    const g = gunData.gun;
    g.magAmmo = GUNBLADE.magSize;
    g.reserve = GUNBLADE.reserve;
    g.reloading = false;
    if (gunData === heldGunbladeModel.userData) resetGunbladeLocalState();
}
const heldGunbladeModel = buildGunbladeModel();
WEAPON_REGISTRY.gunblade = {
    key: 'gunblade',
    refillAmmo: roundRefillGunblade,
    duelReserve: false,
    isRifle: false,
    buildModel: buildGunbladeModel,
    scale: 1,

    armStretch: UZI_ARM_STRETCH,
    drawPoseConfig: UZI_DRAW_POSE_CONFIG,
    aimPoseConfig: UZI_AIM_POSE_CONFIG,
};

const GL_AIM_POSE_CONFIG = Object.assign({}, CROSSBOW_AIM_POSE_CONFIG, {
    shoulderAngle: -1.834,
    shoulderYaw: 0.144,
    elbowAngle: 1.744,
    elbowYaw: 1.024,
    wristAngle: 0.626,
    wristYaw: 0.189,
    offShoulderAngle: -1.408,
    offShoulderYaw: 0.363,
    offElbowAngle: 0.185,
    offElbowYaw: -1.433,
    offWristAngle: 0.13,
    offWristYaw: 0.772,
});

const GL_DRAW_POSE_CONFIG = Object.assign({}, AR_DRAW_POSE_CONFIG, {
    shoulderAngle: -1.15,
    offShoulderAngle: -1.2,
    offShoulderYaw: 0.6,
});
const heldGlModel = buildGrenadeLauncherModel();
WEAPON_REGISTRY.launcher = {
    key: 'launcher',
    refillAmmo: roundRefillGl,
    duelReserve: false,
    isRifle: false,
    buildModel: buildGrenadeLauncherModel,
    scale: GL_SCALE,
    armStretch: GL_ARM_STRETCH,
    drawPoseConfig: GL_DRAW_POSE_CONFIG,
    aimPoseConfig: GL_AIM_POSE_CONFIG,
};
const heldARModel = buildARModel();
