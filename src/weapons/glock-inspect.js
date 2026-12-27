const GLOCK_INSPECT_IDLE_TIME = 5.0;
const GLOCK_INSPECT_PHASES = [
    { name: 'g_bring', dur: 0.8 },
    { name: 'g_left', dur: 1.1 },
    { name: 'g_right', dur: 1.5 },
    { name: 'g_front', dur: 0.7 },
    { name: 'g_grab', dur: 0.55 },
    { name: 'g_pull', dur: 0.45 },
    { name: 'g_look', dur: 1.5 },
    { name: 'g_release', dur: 0.4 },
    { name: 'g_settle', dur: 1.0 },
];
const GLOCK_INSPECT_SLIDE = 0.6;
const GLOCK_INSPECT_HAND_PULL = 0.6;
const GLOCK_INSPECT_PRESS_ROLL = 0.5;
const GLOCK_INSPECT_PRESS_YAW = -0.3;

const GLOCK_INSPECT_YAW_LEFT = 1.15;
const GLOCK_INSPECT_YAW_RIGHT = -1.15;
const GLOCK_INSPECT_ROLL = 0.28;
const GLOCK_INSPECT_LOOK_WOBBLE = 0.05;

const GLOCK_INSPECT_FP_RIG = { x: -0.03, y: 0.2, z: -0.06, yaw: 0, roll: 0 };

const GLOCK_INSPECT_TP_RIG = { x: 0, y: -0.08, z: 0.18, yaw: 0, roll: 0 };
const GLOCK_INSPECT_P0 = { x: 0, z: -0.18 };

function makeGlockInspectState() {
    return {
        isGlockInspect: true,
        active: false,
        phaseIndex: 0,
        phase: 'idle',
        t: 0,
        progress: 0,
        pullSound: false,
        releaseSound: false,
    };
}
const glockInspectAnim = Object.assign(makeGlockInspectState(), { idleT: 0, armed: true, gunData: null });

function isGlockHeldNow() {
    return isHolding('glock');
}
function getGlockInspectStateFor(mesh) {
    if (mesh === player) return glockInspectAnim.active && isGlockHeldNow() ? glockInspectAnim : null;
    const entry = findRemoteEntryByMesh(mesh);
    if (entry && entry.glockInspect && entry.glockInspect.active && entry.weaponKey === 'glock')
        return entry.glockInspect;
    return null;
}

function getGlockInspectLeftHandBlend(st) {
    const P = RELOAD_LEFT_HAND_POSES;
    const pr = Math.min(1, Math.max(0, st.progress));
    const H = GLOCK_INSPECT_HAND_PULL;
    switch (st.phase) {
        case 'g_bring':
            return { a: null, b: P.mag_pulled, mix: pr };
        case 'g_left':
        case 'g_right':
        case 'g_front':
            return { a: null, b: P.mag_pulled, mix: 1 };
        case 'g_grab':
            return { a: P.mag_pulled, b: P.slide_grab, mix: pr };
        case 'g_pull':
            return { a: P.slide_grab, b: P.slide_pulled, mix: H * easeInOutQuad(pr) };
        case 'g_look':
            return { a: P.slide_grab, b: P.slide_pulled, mix: H };
        case 'g_release':
            return { a: P.slide_grab, b: P.slide_pulled, mix: H * (1 - Math.min(1, pr / 0.35)) };
        case 'g_settle':
            return { a: P.slide_grab, b: null, mix: Math.min(1, pr / 0.55) };
        default:
            return { a: null, b: null, mix: 0 };
    }
}

function glockInspectYawFor(st) {
    const p = st.progress,
        e = easeInOutQuad(p);
    switch (st.phase) {
        case 'g_bring':
            return 0.12 * e;
        case 'g_left':
            return 0.12 + (GLOCK_INSPECT_YAW_LEFT - 0.12) * e;
        case 'g_right':
            return GLOCK_INSPECT_YAW_LEFT + (GLOCK_INSPECT_YAW_RIGHT - GLOCK_INSPECT_YAW_LEFT) * e;
        case 'g_front':
            return GLOCK_INSPECT_YAW_RIGHT * (1 - e);

        case 'g_pull':
            return GLOCK_INSPECT_PRESS_YAW * e;
        case 'g_look':
            return GLOCK_INSPECT_PRESS_YAW;
        case 'g_release':
            return GLOCK_INSPECT_PRESS_YAW * (1 - e);
        default:
            return 0;
    }
}

function glockInspectTiltFor(st) {
    const p = st.progress,
        R = GLOCK_INSPECT_ROLL,
        W = GLOCK_INSPECT_LOOK_WOBBLE,
        T = GLOCK_INSPECT_PRESS_ROLL;
    switch (st.phase) {
        case 'g_bring':
            return 0;
        case 'g_left':
            return R * Math.sin((Math.min(1, p * 1.4) * Math.PI) / 2) + W * Math.sin(p * Math.PI * 2);
        case 'g_right':
            return R * (1 - 2 * easeInOutQuad(p)) + W * Math.sin(p * Math.PI * 2);
        case 'g_front':
            return -R * (1 - easeInOutQuad(p));
        case 'g_grab':
            return T * easeInOutQuad(p);
        case 'g_pull':
        case 'g_release':
            return T;
        case 'g_look':
            return T + W * Math.sin(p * Math.PI * 2);
        case 'g_settle':
            return T * (1 - easeInOutQuad(p));
        default:
            return 0;
    }
}

function glockInspectLiftOf(st) {
    if (!st.active) return 0;
    if (st.phase === 'g_bring') return easeInOutQuad(st.progress);
    if (st.phase === 'g_settle') return 1 - easeInOutQuad(st.progress);
    return 1;
}
function glockInspectRigLift() {
    const st = glockInspectAnim;
    if (!st.active || !isGlockHeldNow()) return 0;
    return glockInspectLiftOf(st);
}

function setGlockInspectYaw(gunData, yaw) {
    const g = gunData.glockGroup;
    if (!g) return;
    const P = GLOCK_INSPECT_P0,
        c = Math.cos(yaw),
        sn = Math.sin(yaw);
    g.rotation.y = yaw;
    g.position.set(P.x - (P.x * c + P.z * sn), 0.2, P.z - (-P.x * sn + P.z * c));
}
function stepGlockInspectVisual(gunData, st) {
    const g = gunData.gun,
        p = st.progress,
        S = GLOCK_INSPECT_SLIDE;
    switch (st.phase) {
        case 'g_pull':
            g.slidePos = S * easeInOutQuad(p);
            break;
        case 'g_look':
            g.slidePos = S;
            break;

        case 'g_release': {
            const k = Math.min(1, p / 0.35);
            g.slidePos = S * (1 - k * k);
            break;
        }
        default:
            g.slidePos = 0;
            break;
    }
    setGlockInspectYaw(gunData, glockInspectYawFor(st));
    applyGunTransforms(gunData);
}
function advanceGlockInspect(st, gunData, delta) {
    const phase = GLOCK_INSPECT_PHASES[st.phaseIndex];
    st.t += delta;
    const p = Math.min(1, st.t / phase.dur);
    st.progress = p;
    if (phase.name === 'g_pull' && !st.pullSound && p >= 0.2) {
        st.pullSound = true;
        gunAudio.playMechanicalSnap(true);
    }
    if (phase.name === 'g_release' && !st.releaseSound && p >= 0.35) {
        st.releaseSound = true;
        gunAudio.playMechanicalSnap(false);
    }
    stepGlockInspectVisual(gunData, st);
    if (p >= 1) {
        st.phaseIndex++;
        st.t = 0;
        st.progress = 0;
        if (st.phaseIndex >= GLOCK_INSPECT_PHASES.length) return false;
        st.phase = GLOCK_INSPECT_PHASES[st.phaseIndex].name;
    }
    return true;
}
function beginGlockInspectState(st) {
    st.active = true;
    st.phaseIndex = 0;
    st.phase = GLOCK_INSPECT_PHASES[0].name;
    st.t = 0;
    st.progress = 0;
    st.pullSound = false;
    st.releaseSound = false;
}
function resetGlockInspectState(st, gunData) {
    st.active = false;
    st.phase = 'idle';
    st.phaseIndex = 0;
    st.t = 0;
    st.progress = 0;
    if (gunData && gunData.gun) setGlockInspectYaw(gunData, 0);
    if (gunData && gunData.gun && !gunData.gun.firing) {
        gunData.gun.slidePos = 0;
        applyGunTransforms(gunData);
    }
}

function startGlockInspect() {
    beginGlockInspectState(glockInspectAnim);
    glockInspectAnim.gunData = heldGunModel.userData;
    glockInspectAnim.armed = false;
    broadcastFireEvent('glock', { ins: 1 });
}
function cancelGlockInspect() {
    if (!glockInspectAnim.active) return;
    resetGlockInspectState(glockInspectAnim, glockInspectAnim.gunData);
    glockInspectAnim.gunData = null;
    reloadGunTilt = 0;
}
function updateGlockInspect(delta) {
    const st = glockInspectAnim;
    const held = isGlockHeldNow();
    const g = held ? heldGunModel.userData.gun : null;
    if (st.active) {
        if (!held || pvp.isDown || equipAnim.state !== 'idle' || reloadAnim.active || g.firing || state.adsActive) {
            cancelGlockInspect();
        } else {
            reloadGunTilt = glockInspectTiltFor(st);
            if (!advanceGlockInspect(st, st.gunData, delta)) {
                resetGlockInspectState(st, st.gunData);
                st.gunData = null;
                reloadGunTilt = 0;
            }
            return;
        }
    }
    const busy =
        !held ||
        lbaNo() ||
        equipAnim.state !== 'idle' ||
        quickAction.active ||
        reloadAnim.active ||
        g.firing ||
        state.adsActive ||
        pvp.isDown ||
        duelFreezeMovement ||
        !state.onGround ||
        !!player.userData.walkMoving;
    if (busy) {
        st.idleT = 0;
        st.armed = true;
        return;
    }
    if (!st.armed) return;
    st.idleT += delta;
    if (st.idleT >= GLOCK_INSPECT_IDLE_TIME) {
        st.idleT = 0;
        startGlockInspect();
    }
}

function startRemoteGlockInspect(entry, gunData) {
    if (!gunData || !gunData.glockGroup) return;
    if (entry.reloadAnim && entry.reloadAnim.active) return;
    const st = entry.glockInspect || (entry.glockInspect = makeGlockInspectState());
    beginGlockInspectState(st);
}
function cancelRemoteGlockInspect(entry, gunData) {
    const st = entry.glockInspect;
    if (!st || !st.active) return;
    resetGlockInspectState(st, gunData && gunData.glockGroup ? gunData : null);
    entry.reloadGunTilt = 0;
}
function updateRemoteGlockInspect(entry, delta) {
    const st = entry.glockInspect;
    const model = entry.weaponModel;
    if (!model || !model.userData || !model.userData.glockGroup || entry.weaponKey !== 'glock') {
        st.active = false;
        st.phase = 'idle';
        entry.reloadGunTilt = 0;
        return;
    }
    entry.reloadGunTilt = glockInspectTiltFor(st);
    if (!advanceGlockInspect(st, model.userData, delta)) {
        resetGlockInspectState(st, model.userData);
        entry.reloadGunTilt = 0;
    }
}
