const SHIELD_SCALE = 1.0;
const SHIELD_ARM_STRETCH = 1.0;

const SHIELD_W = 0.78,
    SHIELD_H = 1.16,
    SHIELD_T = 0.075;
const SHIELD_CURVE = 0.1;
const SHIELD_SEGMENTS = 9;

const SHIELD_CONFIG = {
    durability: 500,
    moveSpeedMult: 0.9,
    drawDuration: 1.05,
    blockHalfAngle: 1.22,
    backHalfAngle: 1.05,
    bashDamage: 25,
    bashRange: 2.2,
    bashDuration: 0.55,
    bashHitTime: 0.2,
    bashCooldown: 0.75,

    bashOpenFrom: 0.1,
    bashOpenTo: 0.42,
};

function buildShieldModel() {
    const wrapper = new THREE.Group();
    const shield = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.52, metalness: 0.28 });
    const bodyDarkMat = new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.6, metalness: 0.22 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 0.45, metalness: 0.4 });
    const boltMat = new THREE.MeshStandardMaterial({ color: 0x8a93a3, roughness: 0.35, metalness: 0.85 });

    const glassMat = new THREE.MeshStandardMaterial({
        color: 0xc3ccdb,
        roughness: 0.06,
        metalness: 0.0,
        transparent: true,
        opacity: 0.22,
    });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1c1f25, roughness: 0.8, metalness: 0.15 });

    const winW = SHIELD_W * 0.56,
        winH = SHIELD_H * 0.2;
    const winY = SHIELD_H * 0.2;
    const winTop = winY + winH / 2,
        winBot = winY - winH / 2;

    const segW = SHIELD_W / SHIELD_SEGMENTS;
    for (let i = 0; i < SHIELD_SEGMENTS; i++) {
        const t = (i + 0.5) / SHIELD_SEGMENTS - 0.5;
        const x = t * SHIELD_W;
        const z = -SHIELD_CURVE * (t * t) * 4;
        const yaw = -t * 0.62;

        const h = SHIELD_H * (1 - Math.pow(Math.abs(t) * 2, 3.2) * 0.14);
        const top = h / 2,
            bot = -h / 2;
        const inWindow = Math.abs(x) < winW / 2 + segW * 0.5;
        const parts = inWindow
            ? [
                  [winTop, top],
                  [bot, winBot],
              ]
            : [[bot, top]];
        for (const [y0, y1] of parts) {
            const ph = y1 - y0;
            if (ph <= 0.01) continue;
            const seg = new THREE.Mesh(new THREE.BoxGeometry(segW * 1.02, ph, SHIELD_T), bodyMat);
            seg.position.set(x, (y0 + y1) / 2, z);
            seg.rotation.y = yaw;
            seg.castShadow = true;
            seg.receiveShadow = true;
            shield.add(seg);
        }
    }

    const backMat = new THREE.MeshStandardMaterial({ color: 0x1a1d23, roughness: 0.75, metalness: 0.2 });
    const backZ = -SHIELD_T / 2 - SHIELD_CURVE * 0.55;
    for (const [y0, y1] of [
        [winTop, SHIELD_H / 2],
        [-SHIELD_H / 2, winBot],
    ]) {
        const bh = y1 - y0;
        const b = new THREE.Mesh(new THREE.BoxGeometry(SHIELD_W * 0.99, bh, 0.02), backMat);
        b.position.set(0, (y0 + y1) / 2, backZ);
        shield.add(b);
    }

    for (const side of [-1, 1]) {
        const bw = (SHIELD_W - winW) / 2 - 0.01;
        const b = new THREE.Mesh(new THREE.BoxGeometry(bw, winH, 0.02), backMat);
        b.position.set(side * (winW / 2 + bw / 2), winY, backZ);
        shield.add(b);
    }

    for (const [fw, fh, fx, fy] of [
        [winW + 0.09, 0.045, 0, winH / 2 + 0.022],
        [winW + 0.09, 0.045, 0, -winH / 2 - 0.022],
        [0.045, winH, -winW / 2 - 0.022, 0],
        [0.045, winH, winW / 2 + 0.022, 0],
    ]) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.03), backMat);
        f.position.set(fx, winY + fy, backZ - 0.005);
        shield.add(f);
    }

    const panel = new THREE.Mesh(new THREE.BoxGeometry(SHIELD_W * 0.72, SHIELD_H * 0.3, 0.012), bodyDarkMat);
    panel.position.set(0, -SHIELD_H * 0.22, SHIELD_T / 2 + 0.005);
    shield.add(panel);

    const frameT = 0.055;

    const frameZ = SHIELD_T / 2 + 0.004;
    const frames = [
        [winW + frameT * 2, frameT, 0, winH / 2 + frameT / 2],
        [winW + frameT * 2, frameT, 0, -winH / 2 - frameT / 2],
        [frameT, winH, -winW / 2 - frameT / 2, 0],
        [frameT, winH, winW / 2 + frameT / 2, 0],
    ];
    for (const [fw, fh, fx, fy] of frames) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.022), frameMat);
        f.position.set(fx, winY + fy, frameZ);
        shield.add(f);
    }

    const glass = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.01), glassMat);
    glass.position.set(0, winY, SHIELD_T / 2 - 0.012);
    shield.add(glass);

    for (const barY of [winY + winH / 2 + frameT + 0.055, winY - winH / 2 - frameT - 0.055]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(winW + frameT * 2.6, 0.035, 0.018), frameMat);
        bar.position.set(0, barY, frameZ + 0.012);
        shield.add(bar);
        for (const bx of [-winW * 0.42, 0, winW * 0.42]) {
            const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.03, 6), boltMat);
            bolt.rotation.x = Math.PI / 2;
            bolt.position.set(bx, barY, frameZ + 0.028);
            shield.add(bolt);
        }
    }

    const rimMat = bodyDarkMat;
    const rimT = 0.05;
    for (const [rw, rh, rx, ry] of [
        [SHIELD_W, rimT, 0, SHIELD_H / 2 - rimT / 2],
        [SHIELD_W, rimT, 0, -SHIELD_H / 2 + rimT / 2],
    ]) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, SHIELD_T + 0.01), rimMat);
        r.position.set(rx, ry, -SHIELD_CURVE * 0.5);
        shield.add(r);
    }

    const gripBar = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.3, 0.052), gripMat);
    gripBar.position.set(0.02, -0.1, -SHIELD_T / 2 - 0.1);
    gripBar.castShadow = true;
    shield.add(gripBar);
    for (const gy of [0.045, -0.245]) {
        const stay = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.1), gripMat);
        stay.position.set(0.02, gy, -SHIELD_T / 2 - 0.05);
        shield.add(stay);
    }

    const armBand = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.022, 8, 16, Math.PI), gripMat);
    armBand.rotation.y = Math.PI / 2;
    armBand.position.set(0.02, -0.02, -SHIELD_T / 2 - 0.07);
    shield.add(armBand);

    shield.scale.setScalar(SHIELD_SCALE);
    shield.position.set(SHIELD_GRIP_OFFSET.x, SHIELD_GRIP_OFFSET.y, 0);
    wrapper.add(shield);
    wrapper.userData = {
        isShield: true,
        isKnife: false,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        shieldGroup: shield,
        glassMesh: glass,
        gun: { swinging: false, swingT: 0, hitDone: false, cooldownLeft: 0 },
    };
    return wrapper;
}

const SHIELD_AIM_POSE_CONFIG = {
    poseSpeed: 9,
    shoulderYaw: 0.16,
    shoulderAngle: -1.52,
    elbowYaw: 0.1,
    elbowAngle: 1.05,
    wristYaw: 0.0,
    wristAngle: 0.0,
    offShoulderYaw: 0.06,
    offShoulderAngle: -0.52,
    offElbowYaw: -0.06,
    offElbowAngle: 0.85,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};
const SHIELD_DRAW_POSE_CONFIG = {
    shoulderYaw: 0.08,
    shoulderAngle: -0.22,
    elbowYaw: 0.08,
    elbowAngle: 0.22,
    wristYaw: 0.0,
    wristAngle: 0.0,
    offShoulderYaw: 0.04,
    offShoulderAngle: -0.1,
    offElbowYaw: 0.0,
    offElbowAngle: 0.14,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};

const SHIELD_TP_AIM_POSE_CONFIG = {
    poseSpeed: 9,
    shoulderYaw: 0.22,
    shoulderAngle: -1.18,
    elbowYaw: 0.16,
    elbowAngle: 0.95,
    wristYaw: 0.0,
    wristAngle: 0.0,
    offShoulderYaw: 0.08,
    offShoulderAngle: -0.42,
    offElbowYaw: -0.08,
    offElbowAngle: 0.7,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};

const SHIELD_FP_RIG = { hx: -0.16, hy: 0.3, hz: 0.1 };

const SHIELD_GRIP_OFFSET = { x: -0.22, y: 0.175 };

const SHIELD_IDLE_TILT = { pitch: 0.0, yaw: 0.2, roll: 0.0 };

const SHIELD_BASH_FIELDS = ['hx', 'hy', 'hz', 'yaw', 'roll', 'sAng', 'eAng'];
const SHIELD_BASH_KEYFRAMES = [
    { p: 0.0, hx: 0.0, hy: 0.0, hz: 0.0, yaw: 0.0, roll: 0.0, sAng: 0.0, eAng: 0.0 },
    { p: 0.18, hx: 0.14, hy: -0.04, hz: -0.22, yaw: 0.55, roll: -0.16, sAng: 0.16, eAng: 0.3 },
    { p: 0.4, hx: -0.26, hy: 0.02, hz: 0.4, yaw: -0.42, roll: 0.12, sAng: -0.26, eAng: -0.42 },
    { p: 0.62, hx: -0.16, hy: 0.0, hz: 0.22, yaw: -0.22, roll: 0.06, sAng: -0.14, eAng: -0.22 },
    { p: 1.0, hx: 0.0, hy: 0.0, hz: 0.0, yaw: 0.0, roll: 0.0, sAng: 0.0, eAng: 0.0 },
];
function sampleShieldBash(p) {
    return sampleKeysPchip(SHIELD_BASH_KEYFRAMES, SHIELD_BASH_FIELDS, p);
}

const shieldState = {
    durability: SHIELD_CONFIG.durability,
    broken: false,
    bashing: false,
    bashT: 0,
    bashProgress: 0,
    bashHitDone: false,
    bashCooldownLeft: 0,
    lastBlockFlash: 0,
};
function isShieldHeldNow() {
    return isHolding('shield');
}

function hasShieldEquipped() {
    return currentLoadout && currentLoadout.melee === 'shield';
}

function isShieldGuardingFront() {
    if (!isShieldHeldNow() || shieldState.broken) return false;
    if (equipAnim.state !== 'idle') return false;
    if (shieldState.bashing) {
        const p = shieldState.bashProgress;
        if (p >= SHIELD_CONFIG.bashOpenFrom && p <= SHIELD_CONFIG.bashOpenTo) return false;
    }
    return true;
}

function isShieldGuardingBack() {
    return hasShieldEquipped() && !isShieldHeldNow() && !shieldState.broken;
}

function updateShieldUI() {
    const bar = document.getElementById('shield-bar');
    const label = document.getElementById('shield-bar-label');
    if (!bar || !label) return;
    const show = hasShieldEquipped();
    bar.classList.toggle('shown', show);
    label.classList.toggle('shown', show);
    if (!show) return;
    const ratio = Math.max(0, shieldState.durability / SHIELD_CONFIG.durability);
    const fill = document.getElementById('shield-bar-fill');
    if (fill) fill.style.width = (ratio * 100).toFixed(1) + '%';
    bar.classList.toggle('low', !shieldState.broken && ratio <= 0.3);
    bar.classList.toggle('broken', shieldState.broken);
    bar.classList.toggle('stowed', !isShieldHeldNow());
    const where = shieldState.broken ? '破損' : isShieldHeldNow() ? '構え' : '背負い';
    label.textContent = 'SHIELD ' + Math.ceil(shieldState.durability) + ' / ' + SHIELD_CONFIG.durability + '  ' + where;
}
function resetShieldState() {
    shieldState.durability = SHIELD_CONFIG.durability;
    shieldState.broken = false;
    shieldState.bashing = false;
    shieldState.bashT = 0;
    shieldState.bashProgress = 0;
    shieldState.bashHitDone = false;
    shieldState.bashCooldownLeft = 0;
    updateShieldUI();
}
