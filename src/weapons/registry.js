const WEAPON_REGISTRY = {
    glock: {
        key: 'glock',
        refillAmmo: roundRefillGlock,
        duelReserve: true,
        isRifle: false,
        buildModel: buildGlockModel,
        scale: GLOCK_SCALE,
        armStretch: 1.0,
        drawPoseConfig: PISTOL_DRAW_POSE_CONFIG,
        aimPoseConfig: AIM_POSE_CONFIG,
    },
    wildcat: {
        key: 'wildcat',
        refillAmmo: roundRefillWildcat,
        duelReserve: true,
        isRifle: true,
        buildModel: buildWildcatModel,
        scale: WILDCAT_SCALE,
        armStretch: WILDCAT_ARM_STRETCH,
        drawPoseConfig: AR_DRAW_POSE_CONFIG,
        aimPoseConfig: AR_AIM_POSE_CONFIG,
    },
    revolver: {
        key: 'revolver',
        refillAmmo: roundRefillRevolver,
        duelReserve: true,
        isRifle: false,
        buildModel: buildRevolverModel,
        scale: REVOLVER_SCALE,
        armStretch: 1.0,

        drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
        aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
    },
    flaregun: {
        key: 'flaregun',
        refillAmmo: roundRefillFlareGun,
        duelReserve: false,
        isRifle: false,
        buildModel: buildFlareGunModel,
        scale: FLARE_SCALE,
        armStretch: 1.0,
        drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
        aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
    },
    rpg: {
        key: 'rpg',
        refillAmmo: roundRefillRpg,
        duelReserve: false,
        isRifle: false,
        buildModel: buildRpg7Model,
        scale: RPG7_SCALE,
        armStretch: SHOTGUN_ARM_STRETCH,
        drawPoseConfig: AR_DRAW_POSE_CONFIG,
        aimPoseConfig: RPG_AIM_POSE_CONFIG,
    },
    sniper: {
        key: 'sniper',
        refillAmmo: roundRefillSniper,
        duelReserve: true,
        isRifle: true,
        buildModel: buildSniperRifleModel,
        scale: RIFLE_SCALE,
        armStretch: RIFLE_ARM_STRETCH,
        drawPoseConfig: RIFLE_DRAW_POSE_CONFIG,
        aimPoseConfig: RIFLE_AIM_POSE_CONFIG,
    },
    shotgun: {
        key: 'shotgun',
        refillAmmo: roundRefillShotgun,
        duelReserve: true,
        isRifle: false,
        buildModel: buildShotgunModel,
        scale: SHOTGUN_SCALE,
        armStretch: SHOTGUN_ARM_STRETCH,
        drawPoseConfig: AR_DRAW_POSE_CONFIG,
        aimPoseConfig: SHOTGUN_AIM_POSE_CONFIG,
    },
    ar: {
        key: 'ar',
        refillAmmo: roundRefillAR,
        duelReserve: true,
        isRifle: true,
        buildModel: buildArBaseModel, // 下で新しい形に差し替える
        scale: AR_SCALE,
        armStretch: AR_ARM_STRETCH,
        drawPoseConfig: AR_DRAW_POSE_CONFIG,
        aimPoseConfig: AR_AIM_POSE_CONFIG,
    },
    knife: {
        key: 'knife',
        isRifle: false,
        buildModel: buildKnifeModel,
        scale: KNIFE_SCALE,
        armStretch: KNIFE_ARM_STRETCH,
        drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
        aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
    },
    sickle: {
        key: 'sickle',
        isRifle: false,
        buildModel: buildSickleModel,
        scale: SICKLE_SCALE,
        armStretch: SICKLE_ARM_STRETCH,
        drawPoseConfig: SICKLE_DRAW_POSE_CONFIG,
        aimPoseConfig: SICKLE_AIM_POSE_CONFIG,
    },
    candycane: {
        key: 'candycane',
        isRifle: false,
        buildModel: buildCandyCaneModel,
        scale: SICKLE_SCALE,
        armStretch: SICKLE_ARM_STRETCH,
        drawPoseConfig: SICKLE_DRAW_POSE_CONFIG,
        aimPoseConfig: SICKLE_AIM_POSE_CONFIG,
    },
    shield: {
        key: 'shield',
        isRifle: false,
        buildModel: buildShieldModel,
        scale: SHIELD_SCALE,
        armStretch: SHIELD_ARM_STRETCH,
        drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
        aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
    },
    katana: {
        key: 'katana',
        isRifle: false,
        buildModel: buildKatanaModel,
        scale: KATANA_SCALE,
        armStretch: KATANA_ARM_STRETCH,
        drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
        aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
    },
    fist: {
        key: 'fist',
        isRifle: false,

        buildModel: buildFistModel,

        buildDisplayModel: buildFistDisplayModel,
        scale: FIST_SCALE,
        armStretch: 1.0,
        drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
        aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
    },
};

function weaponKeyOfModel(model) {
    return (model && model.userData && model.userData.weaponKey) || null;
}

function heldWeaponKey(mesh) {
    return weaponKeyOfModel((mesh || player).userData.heldGun);
}

function sickleKind(k) {
    return k === 'candycane' ? 'sickle' : k;
} // キャンディケインは、動きも性能も鎌と同じ

function isHolding(key) {
    const k = weaponKeyOfModel(player.userData.heldGun);
    return k === key || (k === 'candycane' && key === 'sickle');
}

function weaponAimPoseConfig(key, seenFromOutside) {
    const w = key ? WEAPON_REGISTRY[key] : null;
    if (!w) return AIM_POSE_CONFIG;
    return (!seenFromOutside && w.aimPoseConfigFp) || w.aimPoseConfig;
}

function weaponDrawPoseConfig(key) {
    const w = key ? WEAPON_REGISTRY[key] : null;
    return w ? w.drawPoseConfig : PISTOL_DRAW_POSE_CONFIG;
}

function weaponArmStretch(key) {
    const w = key ? WEAPON_REGISTRY[key] : null;
    return w ? w.armStretch : 1.0;
}

const heldGunModel = buildGlockModel();
const heldRifleModel = buildSniperRifleModel();
const heldShotgunModel = buildShotgunModel();
const heldWildcatModel = buildWildcatModel();
const heldRevolverModel = buildRevolverModel();
const heldFlareGunModel = buildFlareGunModel();
const heldRpgModel = buildRpg7Model();

const CROSSBOW_AIM_POSE_CONFIG = Object.assign({}, RPG_AIM_POSE_CONFIG, {
    shoulderAngle: -1.834,
    shoulderYaw: 0.389,
    elbowAngle: 1.945,
    elbowYaw: 1.124,
    wristAngle: 0.325,
    wristYaw: 0.223,
    offShoulderAngle: -1.506,
    offShoulderYaw: 0.125,
    offElbowAngle: 1.097,
    offElbowYaw: -1.75,
    offWristAngle: 0.794,
    offWristYaw: 0.848,
});
const heldCrossbowModel = buildCrossbowModel();
WEAPON_REGISTRY.crossbow = {
    key: 'crossbow',
    refillAmmo: roundRefillCrossbow,
    duelReserve: false,
    isRifle: false,
    buildModel: buildCrossbowModel,
    scale: CROSSBOW_SCALE,
    armStretch: SHOTGUN_ARM_STRETCH,
    drawPoseConfig: AR_DRAW_POSE_CONFIG,
    aimPoseConfig: CROSSBOW_AIM_POSE_CONFIG,
};

const EPISTOL = {
    fireInterval: 0.06 / 1.5,
    equipDuration: 0.6,
    spinTurns: 3,
    range: 200,
    flushInterval: 0.12,
    firingHold: 0.12,
};
const EPISTOL_SPIN_PIVOT = new THREE.Vector3(0, -0.012, 0.052);
function buildEnergyPistolModel() {
    const wrapper = new THREE.Group();
    const spinGroup = new THREE.Group();
    const spinInner = new THREE.Group();
    const kickGroup = new THREE.Group();
    const body = new THREE.Group();
    wrapper.add(spinGroup);
    spinGroup.add(spinInner);
    spinInner.add(kickGroup);
    kickGroup.add(body);
    spinGroup.position.copy(EPISTOL_SPIN_PIVOT);
    spinInner.position.copy(EPISTOL_SPIN_PIVOT).multiplyScalar(-1);

    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1b2129, roughness: 0.55, metalness: 0.2 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x10141a, roughness: 0.6, metalness: 0.2 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xdfe6f7, roughness: 0.35, metalness: 0.1 });
    const paleMat = new THREE.MeshStandardMaterial({ color: 0xb9c6e6, roughness: 0.4, metalness: 0.1 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x46f3ff });
    const glowDimMat = new THREE.MeshBasicMaterial({ color: 0x0e6a78 });
    const box = (w, h, d, mat, x, y, z, parent) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        (parent || body).add(m);
        return m;
    };

    box(0.05, 0.06, 0.255, blackMat, 0, 0.088, 0.062);
    box(0.04, 0.016, 0.17, blackMat, 0, 0.126, 0.035);
    box(0.03, 0.012, 0.05, darkMat, 0, 0.121, 0.16);

    for (const sx of [-1, 1]) box(0.011, 0.018, 0.022, darkMat, sx * 0.012, 0.142, -0.048);

    for (const sx of [-1, 1]) {
        box(0.004, 0.034, 0.078, whiteMat, sx * 0.0265, 0.097, -0.018);
        box(0.004, 0.034, 0.118, whiteMat, sx * 0.0265, 0.097, 0.086);
        box(0.004, 0.012, 0.2, paleMat, sx * 0.0262, 0.071, 0.052);
        box(0.018, 0.004, 0.19, whiteMat, sx * 0.012, 0.1185, 0.052);
    }

    box(0.054, 0.072, 0.04, blackMat, 0, 0.082, 0.205);
    const muzzleGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.008, 8);
    muzzleGeo.rotateX(Math.PI / 2);
    const muzzle = new THREE.Mesh(muzzleGeo, glowDimMat);
    muzzle.position.set(0, 0.088, 0.226);
    body.add(muzzle);

    box(0.046, 0.04, 0.15, blackMat, 0, 0.04, 0.085);
    const discGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.006, 8);
    discGeo.rotateZ(Math.PI / 2);
    const ringGeo = new THREE.TorusGeometry(0.017, 0.0048, 4, 8);
    for (const sx of [-1, 1]) {
        const disc = new THREE.Mesh(discGeo, darkMat);
        disc.position.set(sx * 0.025, 0.042, 0.03);
        body.add(disc);
        const ring = new THREE.Mesh(ringGeo, glowMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(sx * 0.0285, 0.042, 0.03);
        body.add(ring);
    }

    const grip = box(0.04, 0.12, 0.054, blackMat, 0, -0.03, -0.012);
    grip.rotation.x = 0.26;
    box(0.042, 0.02, 0.058, darkMat, 0, -0.088, -0.028).rotation.x = 0.26;

    const tg = [
        [0.018, 0.016, 0.05, 0, -0.07, 0.04, -0.35],
        [0.018, 0.016, 0.046, 0, -0.058, 0.085, 0.45],
        [0.018, 0.05, 0.016, 0, -0.022, 0.11, 0.3],
    ];
    for (const [w, h, d, x, y, z, rx] of tg) box(w, h, d, blackMat, x, y, z).rotation.x = rx;
    box(0.008, 0.03, 0.01, paleMat, 0, -0.006, 0.058).rotation.x = 0.2;

    const flashMat = new THREE.MeshBasicMaterial({
        color: 0x7ff8ff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
    });
    const flash = new THREE.Group();
    for (const r of [0, Math.PI / 2]) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), flashMat);
        pl.rotation.z = r + Math.PI / 4;
        flash.add(pl);
        const pl2 = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.045), flashMat);
        pl2.rotation.y = Math.PI / 2;
        pl2.rotation.x = r;
        pl2.position.z = 0.03;
        flash.add(pl2);
    }
    flash.position.set(0, 0.088, 0.245);
    flash.visible = false;
    body.add(flash);

    wrapper.userData = {
        isEnergyPistol: true,
        isHd: 'epistol',
        body: body,
        rightHanded: true,
        ownViewRig: true,
        spinGroup,
        kickGroup,
        flash,
        muzzleLocal: new THREE.Vector3(0, 0.088, 0.245),
        gun: {
            magAmmo: Infinity,
            maxAmmo: Infinity,
            chamber: 'EMPTY',
            isMagIn: true,
            kick: 0,
            flashT: 0,
            spin: 0,
            lastFireTime: -999,
            firing: false,
            reloading: false,
        },
    };
    return applyPlasticFinish(wrapper);
}

function applyEpistolTransforms(gd) {
    const g = gd.gun;
    gd.spinGroup.rotation.x = -g.spin;
    gd.kickGroup.rotation.x = -g.kick;
    gd.flash.visible = g.flashT > 0;
    if (g.flashT > 0) gd.flash.rotation.z = g.flashRot || 0;
}

const EPISTOL_AIM_POSE_CONFIG = Object.assign({}, AIM_POSE_CONFIG, {
    shoulderAngle: -1.395,
    shoulderYaw: -0.115,
    elbowAngle: -0.3,
    elbowYaw: -0.492,
    wristAngle: -1,
    wristYaw: -0.077,
    offShoulderAngle: -1.396,
    offShoulderYaw: 0.115,
    offElbowAngle: -0.3,
    offElbowYaw: 0.494,
    offWristAngle: -1,
    offWristYaw: 0.072,
});

const EPISTOL_DRAW_POSE_CONFIG = Object.assign({}, PISTOL_DRAW_POSE_CONFIG, {
    shoulderAngle: -1.3,
    shoulderYaw: 0.45,
    elbowAngle: 0.1,
    elbowYaw: -0.49,
    wristAngle: -1,
    wristYaw: 0,
    offShoulderAngle: -1.3,
    offShoulderYaw: -0.45,
    offElbowAngle: 0.1,
    offElbowYaw: 0.49,
    offWristAngle: -1,
    offWristYaw: 0,
});
const heldEpistolModel = buildEnergyPistolModel();
