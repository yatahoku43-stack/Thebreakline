const THROWABLE_SCALE = 0.45;

const THROWABLE_ARM_STRETCH = 1.0;

const THROWABLE_AIM_POSE_CONFIG = {
    poseSpeed: 13,
    shoulderYaw: 0.25,
    shoulderAngle: -0.95,
    elbowYaw: 0.4,
    elbowAngle: 1.05,
    wristYaw: 0.05,
    wristAngle: -0.1,
    offShoulderYaw: 0.1,
    offShoulderAngle: -0.3,
    offElbowYaw: -0.1,
    offElbowAngle: 0.5,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};

const THROWABLE_DRAW_POSE_CONFIG = {
    shoulderYaw: 0.1,
    shoulderAngle: -0.2,
    elbowYaw: 0.1,
    elbowAngle: 0.2,
    wristYaw: 0.0,
    wristAngle: 0.0,
    offShoulderYaw: 0.05,
    offShoulderAngle: -0.1,
    offElbowYaw: 0.0,
    offElbowAngle: 0.15,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};
const THROWABLE_CONFIG = {
    grenade: { key: 'grenade', maxCount: 2, cooldown: 0.9 },
    molotov: { key: 'molotov', maxCount: 2, cooldown: 0.9 },

    smoke: { key: 'smoke', maxCount: 2, cooldown: 0.9, hasPinPull: true },

    flash: { key: 'flash', maxCount: 2, cooldown: 0.9, hasPinPull: true },

    satchel: { key: 'satchel', maxCount: 4, cooldown: 0.5, isSatchel: true },

    warpstone: { key: 'warpstone', maxCount: 1, cooldown: 0.5 },
};

const throwableAmmo = {
    grenade: THROWABLE_CONFIG.grenade.maxCount,
    molotov: THROWABLE_CONFIG.molotov.maxCount,
    smoke: THROWABLE_CONFIG.smoke.maxCount,
    flash: THROWABLE_CONFIG.flash.maxCount,
    satchel: THROWABLE_CONFIG.satchel.maxCount,
    warpstone: THROWABLE_CONFIG.warpstone.maxCount,
};
function refillThrowables() {
    for (const k in THROWABLE_CONFIG) throwableAmmo[k] = THROWABLE_CONFIG[k].maxCount;
    if (typeof throwRegen !== 'undefined') resetThrowRegen();
    clearAllPlacedSatchels();
    if (typeof renderSlotBarIcons === 'function') renderSlotBarIcons();
    if (typeof updateAmmoUI === 'function') updateAmmoUI();
}

const GRENADE = {
    fuse: 2.5,
    radius: 5.5,
    coreRadius: 1.6,
    damageMax: 110,
    damageMin: 28,
    headBonus: 1.0,
    throwSpeed: 15.5,
    throwUp: 3.2,
    bounce: 0.42,
    friction: 0.72,

    cookHoldT: 0.14,
    regenSec: 25,
};

const THROW_REGEN_SEC = { grenade: GRENADE.regenSec, molotov: 20, smoke: 20, flash: 20, warpstone: 30 };

var throwRegen = { grenade: 0, molotov: 0, smoke: 0, flash: 0, warpstone: 0 };
function resetThrowRegen() {
    for (const k in throwRegen) throwRegen[k] = 0;
}
function updateGrenadeRegen(delta) {
    for (const k in THROW_REGEN_SEC) {
        const max = THROWABLE_CONFIG[k].maxCount;
        if (throwableAmmo[k] >= max) {
            throwRegen[k] = 0;
            continue;
        }
        throwRegen[k] += delta;
        if (throwRegen[k] >= THROW_REGEN_SEC[k]) {
            throwRegen[k] = 0;
            throwableAmmo[k] = Math.min(max, throwableAmmo[k] + 1);
            renderSlotBarIcons();
            updateAmmoUI();
        }
    }
}

const SATCHEL = {
    maxPlaced: 4,
    radius: 6.4,
    coreRadius: 1.6,
    damageMax: 65,
    damageMin: 15,
    throwSpeed: 13.0,
    throwUp: 3.4,

    selfKnockbackDistance: 7.5,
    selfKnockbackMinDistance: 2.0,
    selfKnockbackDuration: 0.38,
    selfKnockbackUp: 0.34,
};

const SATCHEL_DETONATE_ANIM = {
    duration: 0.85,
    holdAt: 0.52,
    triggerTime: 0.62,
    maxHoldDelay: 3.0,
};

const SATCHEL_DETONATE_KEYFRAMES = [
    { p: 0.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0 },
    { p: 0.14, sAng: -1.3, sYaw: 0.0, eAng: -0.55, wAng: -0.1, wRoll: 0.0 },
    { p: 0.2, sAng: -1.48, sYaw: 0.0, eAng: -0.45, wAng: -0.25, wRoll: 0.0 },
    { p: 0.46, sAng: -1.36, sYaw: 0.02, eAng: -0.58, wAng: -0.05, wRoll: 0.0 },
    { p: 0.52, sAng: -1.32, sYaw: 0.02, eAng: -0.62, wAng: -0.1, wRoll: 0.0 },
    { p: 0.62, sAng: -1.5, sYaw: 0.02, eAng: -0.5, wAng: -0.08, wRoll: 0.0 },
    { p: 0.78, sAng: -1.36, sYaw: 0.0, eAng: -0.55, wAng: -0.1, wRoll: 0.0 },
    { p: 1.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0 },
];
function sampleSatchelDetonate(p) {
    return sampleKeysPchip(SATCHEL_DETONATE_KEYFRAMES, ['sAng', 'sYaw', 'eAng', 'wAng', 'wRoll'], p);
}
const MOLOTOV = {
    radius: 3.8,
    fireDuration: 5.5,
    tickInterval: 0.5,
    tickDamage: 17,
    throwSpeed: 14.0,
    throwUp: 3.6,
    breakSpeed: 0.0,
};

const SMOKE = {
    radius: 4.3,
    duration: 12.0,
    afterSec: 4.0,
    growTime: 0.35,
    fadeTime: 1.6,
    throwSpeed: 14.5,
    throwUp: 3.4,
    breakSpeed: 0.0,
};

const FLASH = {
    fuse: 1.6,
    radius: 20,
    fullRange: 7,
    blindMax: 3.2,
    fadeMax: 1.8,
    throwSpeed: 15.0,
    throwUp: 3.2,
};
const THROW_ANIM = {
    duration: 0.62,
    releaseTime: 0.3,
    cooldownAfter: 0.25,
};

const PIN_PULL_ANIM = {
    duration: 0.42,
    pullTime: 0.24,
};

const PIN_PULL_OFF_ARM_KEYS = [
    { p: 0.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0 },
    { p: 0.35, sAng: -0.55, sYaw: 0.35, eAng: 0.9, wAng: 0.1 },
    { p: 0.55, sAng: -0.2, sYaw: 0.55, eAng: 0.35, wAng: -0.55 },
    { p: 0.8, sAng: 0.05, sYaw: 0.2, eAng: 0.55, wAng: -0.1 },
    { p: 1.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0 },
];
function samplePinPullOffArm(p) {
    return sampleKeysPchip(PIN_PULL_OFF_ARM_KEYS, ['sAng', 'sYaw', 'eAng', 'wAng'], p);
}

const THROW_ARM_KEYS = [
    { p: 0.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0 },
    { p: 0.3, sAng: 1.25, sYaw: -0.25, eAng: -0.85, wAng: -0.35 },
    { p: 0.48, sAng: -0.75, sYaw: 0.2, eAng: 0.5, wAng: 0.45 },
    { p: 0.7, sAng: -0.35, sYaw: 0.1, eAng: 0.25, wAng: 0.2 },
    { p: 1.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0 },
];
function sampleThrowArm(p) {
    return sampleKeysPchip(THROW_ARM_KEYS, ['sAng', 'sYaw', 'eAng', 'wAng'], p);
}

const SATCHEL_HELD_SCALE = THROWABLE_SCALE * 1.35;
const SATCHEL_MODEL_SCALE = SATCHEL_HELD_SCALE * 1.5;
function buildSatchelModel(placed) {
    const SATCHEL_LAMP_MUL = placed ? 2 / 1.5 : 1;
    const wrapper = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2f4a34, roughness: 0.55, metalness: 0.1 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.7, metalness: 0.1 });
    const wireRedMat = new THREE.MeshStandardMaterial({ color: 0xc23b2f, roughness: 0.4, metalness: 0.1 });
    const wireYellowMat = new THREE.MeshStandardMaterial({ color: 0xe0b62c, roughness: 0.4, metalness: 0.1 });
    const detMat = new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.4, metalness: 0.6 });
    const lightMat = getSatchelLampMaterial();
    const g = new THREE.Group();

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.16), bodyMat);
    body.castShadow = true;
    g.add(body);

    const strapA = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.19), strapMat);
    strapA.rotation.z = 0.5;
    g.add(strapA);
    const strapB = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.19), strapMat);
    strapB.rotation.z = -0.5;
    g.add(strapB);

    for (const dx of [-0.06, 0.06]) {
        const det = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 8), detMat);
        det.position.set(dx, 0.15, 0);
        g.add(det);
    }

    const light = new THREE.Mesh(new THREE.SphereGeometry(0.025 * SATCHEL_LAMP_MUL, 8, 8), lightMat);
    light.position.set(-0.02, 0.02, 0.085);
    g.add(light);

    const glow = new THREE.Sprite(getSatchelGlowMaterial());
    glow.position.set(-0.02, 0.02, 0.1);
    glow.scale.setScalar(1.7 * SATCHEL_LAMP_MUL);
    glow.renderOrder = 2;
    g.add(glow);

    const redWire = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 6, 12, Math.PI * 1.1), wireRedMat);
    redWire.position.set(-0.06, 0.13, 0.09);
    redWire.rotation.set(0.3, 0.5, 0.2);
    g.add(redWire);
    const yellowWire = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 6, 12, Math.PI * 1.1), wireYellowMat);
    yellowWire.position.set(0.07, 0.12, 0.07);
    yellowWire.rotation.set(0.2, -0.4, -0.15);
    g.add(yellowWire);

    g.scale.setScalar(placed ? SATCHEL_MODEL_SCALE : SATCHEL_HELD_SCALE);
    wrapper.add(g);
    wrapper.userData = {
        isThrowable: true,
        throwKind: 'satchel',
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        throwGroup: g,
        indicatorLight: light,
    };
    return applyPlasticFinish(wrapper);
}

const SATCHEL_BLINK_PERIOD = 0.8;
const SATCHEL_BLINK_ON = 0.14;
let _satchelGlowMat = null,
    _satchelLampMat = null;
function getSatchelGlowMaterial() {
    if (_satchelGlowMat) return _satchelGlowMat;
    const size = 128,
        c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const m = size / 2;
    fillAdditiveCanvasBlack(ctx, size, size);

    const rg = ctx.createRadialGradient(m, m, 0, m, m, m * 0.42);
    rg.addColorStop(0, 'rgba(255,235,225,1)');
    rg.addColorStop(0.25, 'rgba(255,90,70,0.9)');
    rg.addColorStop(1, 'rgba(255,30,20,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, size, size);

    ctx.globalCompositeOperation = 'lighter';
    for (const horizontal of [true, false]) {
        const lg = horizontal ? ctx.createLinearGradient(0, 0, size, 0) : ctx.createLinearGradient(0, 0, 0, size);
        lg.addColorStop(0, 'rgba(255,40,30,0)');
        lg.addColorStop(0.5, 'rgba(255,200,190,1)');
        lg.addColorStop(1, 'rgba(255,40,30,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        if (horizontal) {
            ctx.moveTo(0, m);
            ctx.lineTo(m, m - 4);
            ctx.lineTo(size, m);
            ctx.lineTo(m, m + 4);
        } else {
            ctx.moveTo(m, 0);
            ctx.lineTo(m + 4, m);
            ctx.lineTo(m, size);
            ctx.lineTo(m - 4, m);
        }
        ctx.closePath();
        ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    _satchelGlowMat = new THREE.SpriteMaterial({
        map: tex,
        color: 0xff4a3a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
        fog: false,
    });

    _satchelGlowMat.color.multiplyScalar(3.5);
    return _satchelGlowMat;
}
function getSatchelLampMaterial() {
    if (!_satchelLampMat) _satchelLampMat = new THREE.MeshBasicMaterial({ color: 0x5a1010, toneMapped: false });
    return _satchelLampMat;
}

function updateSatchelLampBlink() {
    const glow = getSatchelGlowMaterial(),
        lamp = getSatchelLampMaterial();
    const t = (performance.now() / 1000) % SATCHEL_BLINK_PERIOD;

    const k = t < SATCHEL_BLINK_ON ? 1 - t / SATCHEL_BLINK_ON : 0;
    const bright = k * k * (3 - 2 * k);
    glow.opacity = bright;

    lamp.color.setRGB(0.35 + 0.65 * bright, 0.06 + 0.3 * bright, 0.06 + 0.24 * bright);
}

const SATCHEL_DETONATOR_SCALE = 1.6;

function buildSatchelDetonatorModel() {
    const wrapper = new THREE.Group();
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x262b38, roughness: 0.55, metalness: 0.15 });
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2f5a3d, roughness: 0.45, metalness: 0.1 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x28503a, roughness: 0.45, metalness: 0.1 });
    const buttonMat = new THREE.MeshStandardMaterial({ color: 0xe23f35, roughness: 0.35, metalness: 0.05 });
    const g = new THREE.Group();

    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.015, 0.055, 20), gripMat);
    grip.position.y = 0;
    g.add(grip);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.0255, 0.0175, 0.13, 24), bodyMat);
    body.position.y = 0.0275 + 0.065;
    body.castShadow = true;
    g.add(body);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.0265, 0.0275, 0.016, 24), collarMat);
    collar.position.y = 0.0275 + 0.13 + 0.008;
    g.add(collar);
    const collarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.0235, 0.0265, 0.006, 24), collarMat);
    collarTop.position.y = collar.position.y + 0.011;
    g.add(collarTop);

    const button = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0195, 0.022, 24), buttonMat);
    button.position.y = collarTop.position.y + 0.003 + 0.011;
    g.add(button);
    const buttonTop = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0185, 0.004, 24), buttonMat);
    buttonTop.position.y = button.position.y + 0.013;
    g.add(buttonTop);
    g.scale.setScalar(SATCHEL_DETONATOR_SCALE);
    wrapper.add(g);
    wrapper.userData = { isSatchelDetonator: true, button };
    applyPlasticFinish(wrapper);
    wrapper.visible = false;
    return wrapper;
}
function buildGrenadeModel() {
    const wrapper = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x4a5a3a, roughness: 0.55, metalness: 0.35 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.3, metalness: 0.9 });
    const g = new THREE.Group();

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 16), bodyMat);
    body.scale.set(1, 1.18, 1);
    body.castShadow = true;
    g.add(body);

    for (let i = -2; i <= 2; i++) {
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(
                0.157 * Math.sqrt(Math.max(0.05, 1 - Math.pow(((i * 0.38) / 1.18) * 0.85, 2))),
                0.008,
                6,
                20
            ),
            bodyMat.clone()
        );
        ring.material.color.setHex(0x333f28);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = i * 0.075;
        g.add(ring);
    }

    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.1, 12), metalMat);
    fuse.position.y = 0.235;
    g.add(fuse);

    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, 0.05), metalMat);
    lever.position.set(0.085, 0.13, 0);
    lever.rotation.z = -0.12;
    g.add(lever);

    const pin = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 8, 16), metalMat);
    pin.position.set(-0.075, 0.25, 0);
    pin.rotation.y = Math.PI / 2;
    g.add(pin);
    g.scale.setScalar(THROWABLE_SCALE);
    wrapper.add(g);
    wrapper.userData = {
        isThrowable: true,
        throwKind: 'grenade',
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        throwGroup: g,
    };
    return applyPlasticFinish(wrapper);
}
function buildMolotovModel() {
    const wrapper = new THREE.Group();
    const glassMat = new THREE.MeshStandardMaterial({
        color: 0x3f7a4a,
        roughness: 0.12,
        metalness: 0.15,
        transparent: true,
        opacity: 0.78,
    });
    const liquidMat = new THREE.MeshStandardMaterial({
        color: 0xd98b2b,
        roughness: 0.3,
        metalness: 0.0,
        transparent: true,
        opacity: 0.85,
    });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xd8cfb8, roughness: 0.95 });
    const g = new THREE.Group();

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.3, 16), glassMat);
    body.castShadow = true;
    g.add(body);

    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.2, 14), liquidMat);
    liquid.position.y = -0.04;
    g.add(liquid);

    const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.115, 0.1, 16), glassMat);
    shoulder.position.y = 0.2;
    g.add(shoulder);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.14, 12), glassMat);
    neck.position.y = 0.32;
    g.add(neck);

    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.022, 0.16, 8), clothMat);
    cloth.position.y = 0.44;
    g.add(cloth);

    const flame = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xffa02e })
    );
    flame.scale.set(1, 1.6, 1);
    flame.position.y = 0.55;
    g.add(flame);
    const flameCore = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xfff1a8 })
    );
    flameCore.scale.set(1, 1.5, 1);
    flameCore.position.y = 0.54;
    g.add(flameCore);
    g.scale.setScalar(THROWABLE_SCALE * 0.95);
    wrapper.add(g);
    wrapper.userData = {
        isThrowable: true,
        throwKind: 'molotov',
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        throwGroup: g,
        flameMesh: flame,
        flameCore: flameCore,
    };
    return applyPlasticFinish(wrapper);
}

function buildSmokeGrenadeModel() {
    return buildPinCanisterModel('smoke');
}

function buildFlashbangModel() {
    return buildPinCanisterModel('flash');
}
function buildPinCanisterModel(kind) {
    const isFlash = kind === 'flash';
    const wrapper = new THREE.Group();

    const S = 0.16 / 0.62;

    const darkMetalMat = new THREE.MeshStandardMaterial({
        color: isFlash ? 0x5b6446 : 0x363a43,
        roughness: 0.45,
        metalness: 0.4,
        flatShading: true,
    });
    const stripeBandMat = new THREE.MeshStandardMaterial({
        color: isFlash ? 0xe6dcae : 0x9aa2b2,
        roughness: 0.35,
        metalness: 0.3,
        flatShading: true,
    });
    const capDarkMat = new THREE.MeshStandardMaterial({
        color: 0x22252c,
        roughness: 0.5,
        metalness: 0.5,
        flatShading: true,
    });
    const pinRingMat = new THREE.MeshStandardMaterial({
        color: 0x2d313a,
        roughness: 0.3,
        metalness: 0.8,
        flatShading: true,
    });

    const g = new THREE.Group();

    const bodyGroup = new THREE.Group();
    const bodyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.62 * S, 0.62 * S, 1.8 * S, 18), darkMetalMat);
    bodyMesh.castShadow = true;
    bodyGroup.add(bodyMesh);
    const topBand = new THREE.Mesh(new THREE.CylinderGeometry(0.625 * S, 0.625 * S, 0.22 * S, 18), stripeBandMat);
    topBand.position.y = 0.5 * S;
    bodyGroup.add(topBand);
    const botBand = new THREE.Mesh(new THREE.CylinderGeometry(0.625 * S, 0.625 * S, 0.22 * S, 18), stripeBandMat);
    botBand.position.y = -0.45 * S;
    bodyGroup.add(botBand);
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.66 * S, 0.62 * S, 0.1 * S, 18), capDarkMat);
    topCap.position.y = 0.95 * S;
    bodyGroup.add(topCap);
    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.62 * S, 0.66 * S, 0.1 * S, 18), capDarkMat);
    botCap.position.y = -0.95 * S;
    bodyGroup.add(botCap);
    if (isFlash) {
        const holeMat = new THREE.MeshStandardMaterial({
            color: 0x101210,
            roughness: 0.8,
            metalness: 0.1,
            flatShading: true,
        });
        const holeGeo = new THREE.BoxGeometry(0.13 * S, 0.2 * S, 0.06 * S);
        for (const hy of [0.22, -0.12, 0.76]) {
            for (let k = 0; k < 10; k++) {
                const a = ((k + (hy < 0 ? 0.5 : 0)) / 10) * Math.PI * 2;
                const hole = new THREE.Mesh(holeGeo, holeMat);
                hole.position.set(Math.sin(a) * 0.605 * S, hy * S, Math.cos(a) * 0.605 * S);
                hole.rotation.y = a;
                bodyGroup.add(hole);
            }
        }
    }
    g.add(bodyGroup);

    const fuseGroup = new THREE.Group();
    fuseGroup.position.y = 1.0 * S;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.38 * S, 0.52 * S, 0.25 * S, 14), capDarkMat);
    neck.position.y = 0.12 * S;
    fuseGroup.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42 * S, 0.45 * S, 0.42 * S), darkMetalMat);
    head.position.y = 0.42 * S;
    fuseGroup.add(head);
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * S, 0.22 * S, 0.12 * S, 12), capDarkMat);
    vent.position.y = 0.68 * S;
    fuseGroup.add(vent);
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * S, 0.08 * S, 0.46 * S, 12), capDarkMat);
    rivet.rotation.x = Math.PI / 2;
    rivet.position.set(0.08 * S, 0.5 * S, 0);
    fuseGroup.add(rivet);
    g.add(fuseGroup);

    const leverGroup = new THREE.Group();
    leverGroup.position.set(0.12 * S, 1.5 * S, 0);
    const leverShape = new THREE.Shape();
    leverShape.moveTo(0, 0);
    leverShape.lineTo(-0.1, 0.18);
    leverShape.lineTo(0.35, 0.22);
    leverShape.lineTo(0.65, -0.45);
    leverShape.lineTo(0.62, -1.85);
    leverShape.lineTo(0.5, -1.85);
    leverShape.lineTo(0.52, -0.42);
    leverShape.lineTo(0.22, 0.12);
    leverShape.closePath();
    const leverGeo = new THREE.ExtrudeGeometry(leverShape, {
        depth: 0.16,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.02,
        bevelThickness: 0.02,
    });
    leverGeo.center();
    leverGeo.scale(S, S, S);
    const leverMesh = new THREE.Mesh(leverGeo, darkMetalMat);
    leverMesh.position.set(0.28 * S, -0.82 * S, 0);
    leverGroup.add(leverMesh);
    g.add(leverGroup);

    const pinGroup = new THREE.Group();
    const pinRestPos = new THREE.Vector3(-0.15 * S, 1.48 * S, 0.12 * S);
    pinGroup.position.copy(pinRestPos);
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.32 * S, 0.042 * S, 8, 8), pinRingMat);
    ringMesh.rotation.y = Math.PI / 5;
    pinGroup.add(ringMesh);
    const pinShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * S, 0.03 * S, 0.55 * S, 8), pinRingMat);
    pinShaft.rotation.z = Math.PI / 2;
    pinShaft.position.set(0.22 * S, 0, -0.12 * S);
    pinGroup.add(pinShaft);
    g.add(pinGroup);

    g.scale.setScalar(THROWABLE_SCALE);

    g.position.y -= 0.15 * S * THROWABLE_SCALE;
    wrapper.add(g);
    wrapper.userData = {
        isThrowable: true,
        throwKind: kind,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        throwGroup: g,
        pinGroup,
        leverGroup,
        pinRestPos: pinRestPos.clone(),
        pinPulled: false,
    };
    return applyPlasticFinish(wrapper);
}

function updateSmokeGrenadePinVisual(model, pinPullProgress) {
    const ud = model.userData;
    if (!ud || !ud.pinGroup || (ud.throwKind !== 'smoke' && ud.throwKind !== 'flash')) return;
    const t = Math.min(1, Math.max(0, pinPullProgress));
    const pullT = PIN_PULL_ANIM.pullTime / PIN_PULL_ANIM.duration;
    if (t < pullT) {
        const k = t / pullT;
        ud.pinGroup.position.set(ud.pinRestPos.x, ud.pinRestPos.y, ud.pinRestPos.z - k * 0.09);
        ud.pinGroup.rotation.y = k * 0.6;
    } else {
        ud.pinGroup.visible = false;
        ud.pinPulled = true;
        const k = Math.min(1, (t - pullT) / Math.max(0.001, 1 - pullT));
        if (ud.leverGroup) ud.leverGroup.rotation.z = -k * 0.1;
    }
}

function resetSmokeGrenadePinVisual(model) {
    const ud = model.userData;
    if (!ud || !ud.pinGroup || (ud.throwKind !== 'smoke' && ud.throwKind !== 'flash')) return;
    ud.pinGroup.visible = true;
    ud.pinGroup.position.copy(ud.pinRestPos);
    ud.pinGroup.rotation.y = 0;
    ud.pinPulled = false;
    if (ud.leverGroup) ud.leverGroup.rotation.z = 0;
}
