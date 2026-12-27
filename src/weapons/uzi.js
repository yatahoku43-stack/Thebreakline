const UZI_RELOAD_T = {
    release: 0.14,
    drop: 0.16,
    take: 0.38,
    seated: 0.8,
    knobPullStart: 1.02,
    knobPullEnd: 1.14,
    tiltIn: 0.14,
    knobTilt: 0.88,
    knobTiltEnd: 0.98,
    tiltOut: 1.2,
};

const UZI_RELOAD_TILT = { mag: { roll: -0.9, pitch: -0.1 }, knob: { roll: 0.6, pitch: 0.0 } };

const UZI_RELOAD_POSES = {
    grip: [
        UZI_AIM_POSE_CONFIG.offShoulderAngle,
        UZI_AIM_POSE_CONFIG.offShoulderYaw,
        UZI_AIM_POSE_CONFIG.offElbowAngle,
        UZI_AIM_POSE_CONFIG.offElbowYaw,
        UZI_AIM_POSE_CONFIG.offWristAngle,
        UZI_AIM_POSE_CONFIG.offWristYaw,
    ],
    grip_off: [-1.499, 0.054, 1.162, -0.017, -1, 0.359],
    pouch: [-1.293, 0.07, 2.5, 0.675, -0.177, -0.057],
    pouch_up: [-2.089, 0.225, 2.425, 1.173, -0.7, 0.962],
    mag_align: [-1.4, -0.063, 0.997, -0.337, -0.93, 0.476],
    mag_insert: [-1.566, 0.19, 1.027, -0.087, -0.998, 0.536],
    knob_grab: [-2.12, 0.258, 0.771, -0.247, -0.854, 0.495],
    knob_pull: [-2.307, 0.058, 1.188, -0.543, -0.953, 0.991],
    knob_release: [-2.508, -0.198, 1.426, -0.611, -0.995, 0.613],
};
const UZI_RELOAD_KEYS = [
    [0.0, 'grip'],
    [0.12, 'grip_off'],
    [0.34, 'pouch'],
    [0.42, 'pouch'],
    [0.52, 'pouch_up'],
    [0.66, 'mag_align'],
    [0.72, 'mag_align'],
    [0.8, 'mag_insert'],
    [0.86, 'mag_insert'],
    [0.98, 'knob_grab'],
    [1.02, 'knob_grab'],
    [1.14, 'knob_pull'],
    [1.22, 'knob_release'],
    [1.5, 'grip'],
];
function uziReloadHandPose(t) {
    const K = UZI_RELOAD_KEYS;
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1][0]) i++;
    const [t0, a] = K[i],
        [t1, b] = K[i + 1];
    const u = Math.max(0, Math.min(1, (t - t0) / Math.max(1e-6, t1 - t0)));
    const e = u * u * (3 - 2 * u);
    const A = UZI_RELOAD_POSES[a] || UZI_RELOAD_POSES.grip,
        B = UZI_RELOAD_POSES[b] || UZI_RELOAD_POSES.grip;
    return A.map((x, k) => x + (B[k] - x) * e);
}
const uziReload = { active: false, t: 0, handMag: null, tossed: false, seated: false, released: false };
function isUziHeldNow() {
    return isHolding('uzi');
}
function uziReloadStateOf(mesh) {
    if (mesh === player) return uziReload.active && isUziHeldNow() ? uziReload : null;
    const entry = findRemoteEntryByMesh(mesh);
    return entry && entry.uziReload && entry.uziReload.active && entry.weaponKey === 'uzi' ? entry.uziReload : null;
}

function runUziFireAnimation(gd) {
    const g = gd.gun;
    const token = (g.fireAnimToken || 0) + 1;
    g.fireAnimToken = token;
    const start = performance.now();
    const duration = 55;
    function step(now) {
        if (g.fireAnimToken !== token) return;
        const p = Math.min(1, (now - start) / duration);
        g.kick = p < 0.25 ? (p / 0.25) * 0.06 : (1 - (p - 0.25) / 0.75) * 0.06;
        applyUziTransforms(gd);
        if (p >= 1) {
            g.kick = 0;
            applyUziTransforms(gd);
        } else requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function tryFireUzi() {
    if (pvp.isDown || duelFreezeMovement) return;
    const gd = heldUziModel.userData;
    const g = gd.gun;
    if (uziReload.active) return;
    if (equipAnim.state !== 'idle') return;
    const now = performance.now() / 1000;
    if (now - g.lastFireTime < UZI.fireInterval - 0.002) return;
    if (g.magAmmo <= 0) {
        if (now - g.lastFireTime > 0.25) {
            gunAudio.playDryClick();
            g.lastFireTime = now;
        }
        return;
    }
    g.lastFireTime = now;
    g.magAmmo--;
    gunAudio.playGunshot();
    triggerMuzzleFlashFX(gd);
    crosshairKick = 8;
    addWeaponBloom('uzi');
    const shot = fireBulletShot(gd, 'uzi');
    broadcastFireEvent('uzi', bulletShotPayload(shot));
    runUziFireAnimation(gd);
    updateAmmoUI();
    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.014;
        fpRecoilOffset.z += 0.024;
        fpRecoilPitch -= 0.035;
    }
}
function triggerUziReload() {
    if (!isUziHeldNow() || uziReload.active) return;
    if (equipAnim.state !== 'idle' || pvp.isDown) return;
    const g = heldUziModel.userData.gun;
    if (g.magAmmo >= g.maxAmmo) return;
    if (!canReloadWithReserve(g, g.maxAmmo - g.magAmmo)) {
        gunAudio.playDryClick();
        return;
    }
    stopAutoFireHold();
    beginUziReloadState(uziReload);
    g.reloading = true;
    broadcastReloadEvent('uzi', false);
}
function beginUziReloadState(st) {
    removeUziHandMag(st);
    st.active = true;
    st.t = 0;
    st.tossed = false;
    st.seated = false;
    st.released = false;
    st.clicked = false;
}
function removeUziHandMag(st) {
    if (st.handMag) {
        if (st.handMag.parent) st.handMag.parent.remove(st.handMag);
        st.handMag = null;
    }
}
const _uziQ = new THREE.Quaternion(),
    _uziV = new THREE.Vector3(),
    _uziP = new THREE.Vector3();

const UZI_MAG_PALM_LOCAL = new THREE.Vector3(0, -0.338, 0.004);

const _uziQUp = new THREE.Quaternion();
const UZI_HAND_MAG_ALIGN = { from: 0.5, to: 0.64 };

const _epQ = new THREE.Quaternion(),
    _epQ2 = new THREE.Quaternion();
