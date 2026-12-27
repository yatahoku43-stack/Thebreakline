const REVOLVER_INSPECT_IDLE_TIME = 5.0;
const REVOLVER_INSPECT_PHASES = [
    { name: 'insp_spin', dur: 2.05 },
    { name: 'insp_latch', dur: 0.2 },
    { name: 'insp_open', dur: 0.3 },
    { name: 'insp_roll', dur: 1.4 },
    { name: 'insp_snap', dur: 0.7 },
    { name: 'insp_settle', dur: 0.45 },
];
const REVOLVER_INSPECT_SPIN_TURNS = 6;
const REVOLVER_INSPECT_ROLL_TURNS = 3;

const REVOLVER_INSPECT_ROLL_TOUCH = 0.12;
const REVOLVER_INSPECT_ROLL_START = 0.22;

const REVOLVER_INSPECT_ROLL_END_SPEED = 0.45;

const REVOLVER_INSPECT_SPIN_PIVOT = new THREE.Vector3(0, -0.42, -0.36);
const REVOLVER_INSPECT_SPIN_YAW = 1.15;

const REVOLVER_INSPECT_TILT = REVOLVER_RELOAD_TILT_MAX;
const REVOLVER_INSPECT_SNAP_FLICK = 0.7;
const REVOLVER_INSPECT_SNAP_WIND = 0.22;

const REVOLVER_INSPECT_SNAP_START = 0.3;
const REVOLVER_INSPECT_SNAP_CLOSE = 0.55;

const REVOLVER_INSPECT_ARM_OFFSET = { sAng: -0.3, sYaw: 0.12, eAng: -0.12, wAng: 0.04 };
const _revInspectPivot = new THREE.Vector3();
const _revInspectPivotRot = new THREE.Vector3();

function makeRevolverInspectState() {
    return {
        isInspect: true,
        active: false,
        phaseIndex: 0,
        phase: 'idle',
        t: 0,
        progress: 0,
        cylBase: 0,
        rollTicks: 0,
        latchSound: false,
        openSound: false,
        snapSound: false,
        spinSound: false,
    };
}
const revolverInspectAnim = Object.assign(makeRevolverInspectState(), { idleT: 0, armed: true, gunData: null });

function stepRevolverInspectVisual(gunData, st) {
    const g = gunData.gun;
    const p = st.progress;
    g.inspectSpin = 0;
    g.inspectYaw = 0;
    switch (st.phase) {
        case 'insp_spin': {
            const yawIn = Math.min(1, p / 0.15),
                yawOut = Math.min(1, (1 - p) / 0.15);
            g.inspectYaw = REVOLVER_INSPECT_SPIN_YAW * easeInOutQuad(Math.min(yawIn, yawOut));
            const sp = Math.max(0, Math.min(1, (p - 0.08) / 0.84));
            g.inspectSpin = Math.PI * 2 * REVOLVER_INSPECT_SPIN_TURNS * easeInOutQuad(sp);
            if (sp >= 1) g.inspectSpin = 0;
            g.latchPush = 0;
            g.craneOpen = 0;
            break;
        }
        case 'insp_latch':
            g.latchPush = easeInOutQuad(p);
            g.craneOpen = 0;
            break;
        case 'insp_open':
            g.latchPush = 1 - p * 0.6;
            g.craneOpen = revEaseOutCubic(p);
            break;
        case 'insp_roll':
            g.latchPush = 0.4 * (1 - p);
            g.craneOpen = 1;
            g.cylinderAngle = revolverInspectCylinderAngle(st);
            break;
        case 'insp_snap': {
            g.latchPush = 0;
            const cp = Math.max(
                0,
                Math.min(
                    1,
                    (p - REVOLVER_INSPECT_SNAP_START) / (REVOLVER_INSPECT_SNAP_CLOSE - REVOLVER_INSPECT_SNAP_START)
                )
            );
            g.craneOpen = 1 - cp * cp;

            g.cylinderAngle = revolverInspectCylinderAngle(st);
            break;
        }
        default:
            g.latchPush = 0;
            g.craneOpen = 0;
            break;
    }
    applyRevolverTransforms(gunData);
}

function revolverInspectCylinderAngle(st) {
    const durOf = (name) => REVOLVER_INSPECT_PHASES.find((ph) => ph.name === name).dur;
    const tRoll = durOf('insp_roll'),
        tSnap = durOf('insp_snap');
    const start = REVOLVER_INSPECT_ROLL_START * tRoll;
    const end = tRoll + REVOLVER_INSPECT_SNAP_CLOSE * tSnap;
    let now;
    if (st.phase === 'insp_roll') now = st.progress * tRoll;
    else if (st.phase === 'insp_snap') now = tRoll + st.progress * tSnap;
    else return st.cylBase;
    const u = Math.max(0, Math.min(1, (now - start) / (end - start)));
    if (u >= 1) return st.cylBase;

    const a = REVOLVER_INSPECT_ROLL_END_SPEED;
    const f = (1 - a) * (2 * u - u * u) + a * u;
    return st.cylBase + Math.PI * 2 * REVOLVER_INSPECT_ROLL_TURNS * f;
}

function revolverInspectTiltFor(st) {
    const p = st.progress;
    switch (st.phase) {
        case 'insp_latch':
            return easeInOutQuad(p) * REVOLVER_INSPECT_TILT;
        case 'insp_open':
        case 'insp_roll':
            return REVOLVER_INSPECT_TILT;
        case 'insp_snap': {
            const T = REVOLVER_INSPECT_TILT,
                S = REVOLVER_INSPECT_SNAP_START,
                C = REVOLVER_INSPECT_SNAP_CLOSE;

            const wound = T + REVOLVER_INSPECT_SNAP_WIND,
                flicked = T - REVOLVER_INSPECT_SNAP_FLICK;

            if (p < S) return T + (wound - T) * easeInOutQuad(p / S);

            if (p < C) {
                const k = (p - S) / (C - S);
                return wound + (flicked - wound) * k * k;
            }

            return flicked * (1 - revEaseOutCubic((p - C) / (1 - C)));
        }
        default:
            return 0;
    }
}

function revolverInspectLiftFor(st) {
    if (st.phase !== 'insp_spin') return 0;
    const p = st.progress;
    return easeInOutQuad(Math.min(1, p / 0.2, (1 - p) / 0.2));
}

function getRevolverInspectOffHandBlend(st, restPose) {
    const P = REVOLVER_HAND_POSES_L;
    const pr = Math.min(1, Math.max(0, st.progress));
    switch (st.phase) {
        case 'insp_latch':
            return { a: restPose, b: P.latch_push, mix: pr };
        case 'insp_open':
            return { a: P.latch_push, b: P.cyl_push, mix: pr };
        case 'insp_roll':
            if (pr < REVOLVER_INSPECT_ROLL_TOUCH)
                return { a: P.cyl_push, b: P.clip_insert, mix: pr / REVOLVER_INSPECT_ROLL_TOUCH };
            if (pr < REVOLVER_INSPECT_ROLL_START)
                return {
                    a: P.clip_insert,
                    b: P.cyl_swipe,
                    mix:
                        (pr - REVOLVER_INSPECT_ROLL_TOUCH) /
                        (REVOLVER_INSPECT_ROLL_START - REVOLVER_INSPECT_ROLL_TOUCH),
                };
            if (pr < 0.55)
                return {
                    a: P.cyl_swipe,
                    b: P.clip_insert,
                    mix: (pr - REVOLVER_INSPECT_ROLL_START) / (0.55 - REVOLVER_INSPECT_ROLL_START),
                };
            return { a: P.clip_insert, b: P.clip_insert, mix: 0 };
        case 'insp_snap':
            return { a: P.clip_insert, b: restPose, mix: Math.min(1, pr / REVOLVER_INSPECT_SNAP_START) };
        default:
            return { a: restPose, b: restPose, mix: 0 };
    }
}

function advanceRevolverInspect(st, gunData, delta) {
    const phase = REVOLVER_INSPECT_PHASES[st.phaseIndex];
    st.t += delta;
    const p = Math.min(1, st.t / phase.dur);
    st.progress = p;

    if (phase.name === 'insp_spin' && !st.spinSound && p >= 0.08) {
        st.spinSound = true;
        playRevolverSpinSound();
    }
    if (phase.name === 'insp_latch' && !st.latchSound && p >= 0.5) {
        st.latchSound = true;
        playRevolverLatchSound();
    }
    if (phase.name === 'insp_open' && !st.openSound && p >= 0.75) {
        st.openSound = true;
        playRevolverSwingSound();
    }
    stepRevolverInspectVisual(gunData, st);
    if (phase.name === 'insp_roll' || (phase.name === 'insp_snap' && !st.snapSound)) {
        const ticks = Math.floor((gunData.gun.cylinderAngle - st.cylBase) / REVOLVER_STEP_ANGLE + 1e-6);
        if (ticks > st.rollTicks) {
            st.rollTicks = ticks;
            playRevolverTickSound();
        }
    }
    if (phase.name === 'insp_snap' && !st.snapSound && p >= REVOLVER_INSPECT_SNAP_CLOSE) {
        st.snapSound = true;
        playRevolverSwingSound();
        playRevolverLatchSound();
    }
    if (p >= 1) {
        st.phaseIndex++;
        st.t = 0;
        st.progress = 0;
        if (st.phaseIndex >= REVOLVER_INSPECT_PHASES.length) return false;
        st.phase = REVOLVER_INSPECT_PHASES[st.phaseIndex].name;
    }
    return true;
}
function resetRevolverInspectState(st, gunData) {
    st.active = false;
    st.phase = 'idle';
    st.phaseIndex = 0;
    st.t = 0;
    st.progress = 0;
    if (gunData) {
        const g = gunData.gun;
        g.inspectSpin = 0;
        g.inspectYaw = 0;
        g.craneOpen = 0;
        g.latchPush = 0;
        g.ejectPush = 0;
        g.cylinderAngle = st.cylBase;
        applyRevolverTransforms(gunData);
    }
}
function beginRevolverInspectState(st, gunData) {
    st.active = true;
    st.phaseIndex = 0;
    st.phase = REVOLVER_INSPECT_PHASES[0].name;
    st.t = 0;
    st.progress = 0;
    st.cylBase = gunData.gun.cylinderAngle;
    st.rollTicks = 0;
    st.latchSound = false;
    st.openSound = false;
    st.snapSound = false;
    st.spinSound = false;
}

function startRevolverInspect() {
    const gunData = heldRevolverModel.userData;
    beginRevolverInspectState(revolverInspectAnim, gunData);
    revolverInspectAnim.gunData = gunData;
    revolverInspectAnim.armed = false;
    broadcastFireEvent('revolver', { ins: 1 });
}
function cancelRevolverInspect() {
    if (!revolverInspectAnim.active) return;
    resetRevolverInspectState(revolverInspectAnim, revolverInspectAnim.gunData);
    revolverInspectAnim.gunData = null;
    reloadGunTilt = 0;
}
function updateRevolverInspect(delta) {
    const st = revolverInspectAnim;
    const held = isRevolverHeldNow();
    const g = held ? heldRevolverModel.userData.gun : null;
    if (st.active) {
        if (
            !held ||
            pvp.isDown ||
            equipAnim.state !== 'idle' ||
            revolverReloadAnim.active ||
            g.reloading ||
            g.fanning
        ) {
            const gd = st.gunData;
            resetRevolverInspectState(st, gd);
            st.gunData = null;
            reloadGunTilt = 0;
        } else {
            reloadGunTilt = revolverInspectTiltFor(st);
            if (!advanceRevolverInspect(st, st.gunData, delta)) {
                resetRevolverInspectState(st, st.gunData);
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
        revolverReloadAnim.active ||
        g.reloading ||
        g.firing ||
        g.fanning ||
        isRevolverFanning() ||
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
    if (st.idleT >= REVOLVER_INSPECT_IDLE_TIME) {
        st.idleT = 0;
        startRevolverInspect();
    }
}

function startRemoteRevolverInspect(entry, gunData) {
    if (!gunData || !gunData.isRevolver) return;
    if (entry.revolverReload && entry.revolverReload.active) return;
    const st = entry.revolverInspect || (entry.revolverInspect = makeRevolverInspectState());
    beginRevolverInspectState(st, gunData);
}
function cancelRemoteRevolverInspect(entry, gunData) {
    const st = entry.revolverInspect;
    if (!st || !st.active) return;
    resetRevolverInspectState(st, gunData && gunData.isRevolver ? gunData : null);
    entry.reloadGunTilt = 0;
}
function updateRemoteRevolverInspect(entry, delta) {
    const st = entry.revolverInspect;
    const model = entry.weaponModel;
    if (!model || !model.userData || !model.userData.isRevolver || entry.weaponKey !== 'revolver') {
        st.active = false;
        st.phase = 'idle';
        entry.reloadGunTilt = 0;
        return;
    }
    entry.reloadGunTilt = revolverInspectTiltFor(st);
    if (!advanceRevolverInspect(st, model.userData, delta)) {
        resetRevolverInspectState(st, model.userData);
        entry.reloadGunTilt = 0;
    }
}

const REVOLVER_HAND_POSES = {
    latch_push: {
        shoulderAngle: -1.22,
        shoulderYaw: 0.96,
        elbowAngle: 0.46,
        elbowYaw: 1.62,
        wristAngle: 0.3,
        wristYaw: -0.28,
    },

    cyl_push: {
        shoulderAngle: -1.06,
        shoulderYaw: 1.14,
        elbowAngle: 0.7,
        elbowYaw: 1.44,
        wristAngle: 0.18,
        wristYaw: -0.1,
    },

    rod_slap: {
        shoulderAngle: -1.4,
        shoulderYaw: 1.02,
        elbowAngle: 0.24,
        elbowYaw: 1.8,
        wristAngle: 0.44,
        wristYaw: -0.46,
    },

    clip_take: {
        shoulderAngle: -0.52,
        shoulderYaw: 0.72,
        elbowAngle: 1.06,
        elbowYaw: 0.52,
        wristAngle: 0.14,
        wristYaw: 0.7,
    },

    clip_insert: {
        shoulderAngle: -1.63,
        shoulderYaw: 0.88,
        elbowAngle: 0.2,
        elbowYaw: 2.26,
        wristAngle: 0.06,
        wristYaw: -0.16,
    },

    cyl_swipe: {
        shoulderAngle: -1.34,
        shoulderYaw: 0.88,
        elbowAngle: 0.44,
        elbowYaw: 2.1,
        wristAngle: 0.62,
        wristYaw: -0.16,
    },

    cyl_close: {
        shoulderAngle: -1.12,
        shoulderYaw: 0.88,
        elbowAngle: 0.52,
        elbowYaw: 1.5,
        wristAngle: 0.36,
        wristYaw: -0.34,
    },

    fan_up: {
        shoulderAngle: -1.46,
        shoulderYaw: 0.7,
        elbowAngle: 0.3,
        elbowYaw: 1.3,
        wristAngle: -0.28,
        wristYaw: -0.2,
    },

    fan_hit: {
        shoulderAngle: -1.22,
        shoulderYaw: 0.66,
        elbowAngle: 0.58,
        elbowYaw: 1.22,
        wristAngle: 0.26,
        wristYaw: -0.18,
    },
};

const REVOLVER_HAND_POSES_L = (() => {
    const out = {};
    for (const k in REVOLVER_HAND_POSES) {
        const v = REVOLVER_HAND_POSES[k];
        out[k] = {
            shoulderAngle: v.shoulderAngle,
            shoulderYaw: -v.shoulderYaw,
            elbowAngle: v.elbowAngle,
            elbowYaw: -v.elbowYaw,
            wristAngle: v.wristAngle,
            wristYaw: -v.wristYaw,
        };
    }
    return out;
})();

function getRevolverReloadOffHandBlend(st, restPose) {
    if (st.isInspect) return getRevolverInspectOffHandBlend(st, restPose);
    const P = REVOLVER_HAND_POSES_L;
    const pr = Math.min(1, Math.max(0, st.progress));
    switch (st.phase) {
        case 'latch':
            return { a: restPose, b: P.latch_push, mix: pr };
        case 'swing_out':
            return { a: P.latch_push, b: P.cyl_push, mix: pr };
        case 'eject':
            if (pr < 0.5) return { a: P.cyl_push, b: P.rod_slap, mix: pr / 0.5 };
            return { a: P.rod_slap, b: P.clip_take, mix: (pr - 0.5) / 0.5 };
        case 'clip_in':
            if (st.wasEmpty && pr < 0.35) return { a: P.cyl_push, b: P.clip_take, mix: pr / 0.35 };
            return { a: P.clip_take, b: P.clip_insert, mix: st.wasEmpty ? (pr - 0.35) / 0.65 : pr };
        case 'swing_in':
            return { a: P.clip_insert, b: P.cyl_close, mix: pr };
        default:
            return { a: P.cyl_close, b: restPose, mix: pr };
    }
}

function getRevolverReloadStateFor(mesh, isRevolverEquipped) {
    if (!isRevolverEquipped) return null;
    if (mesh === player) {
        if (revolverReloadAnim.active) return revolverReloadAnim;
        return revolverInspectAnim.active ? revolverInspectAnim : null;
    }
    const entry = findRemoteEntryByMesh(mesh);
    if (entry && entry.revolverReload && entry.revolverReload.active) return entry.revolverReload;
    if (entry && entry.revolverInspect && entry.revolverInspect.active) return entry.revolverInspect;
    return null;
}

function getRevolverFanPhaseFor(mesh, isRevolverEquipped) {
    if (!isRevolverEquipped) return null;
    const gunData =
        mesh === player
            ? isRevolverHeldNow()
                ? heldRevolverModel.userData
                : null
            : (() => {
                  const e = findRemoteEntryByMesh(mesh);
                  return e && e.weaponModel && e.weaponKey === 'revolver' ? e.weaponModel.userData : null;
              })();
    if (!gunData || !gunData.gun.fanning) return null;

    const since = performance.now() / 1000 - gunData.gun.lastFireTime;
    const k = Math.min(1, since / REVOLVER_CONFIG.fanCooldown);
    return k < 0.35 ? k / 0.35 : 1 - (k - 0.35) / 0.65;
}

function playRevolverLatchSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const osc = ctx.createOscillator(),
        gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.05);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.08);
}

function playRevolverTickSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const osc = ctx.createOscillator(),
        gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2200, now);
    osc.frequency.exponentialRampToValueAtTime(900, now + 0.02);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.035);
}
function playRevolverSwingSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'revolverSwing', 0.14, sfxDecay(0.22));
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2400;
    f.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(f);
    f.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}
function playRevolverEjectSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;

    for (let k = 0; k < 3; k++) {
        const t0 = now + k * 0.045;
        const src = ctx.createBufferSource();
        src.buffer = getSfxNoise(ctx, 'revolverEject', 0.09, sfxDecay(0.16));
        const f = ctx.createBiquadFilter();
        f.type = 'highpass';
        f.frequency.value = 3200;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.11 - k * 0.025, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
        src.connect(f);
        f.connect(g);
        g.connect(gunAudio.destination);
        src.start(t0);
    }
}
function playRevolverClipInSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const osc = ctx.createOscillator(),
        gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.08);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.12);
}

function playRevolverSpinSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx;
    const now = ctx.currentTime;
    const dur = 1.85;
    const noise = ctx.createBufferSource();
    noise.buffer = getSfxNoise(ctx, 'revolverSpin', dur, sfxFlat);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.linearRampToValueAtTime(280, now + dur);

    const tremolo = ctx.createOscillator();
    tremolo.type = 'sine';
    tremolo.frequency.value = 3.5;
    const tremDepth = ctx.createGain();
    tremDepth.gain.value = 0.5;
    const tremBase = ctx.createGain();
    tremBase.gain.value = 0.5;
    tremolo.connect(tremDepth);
    tremDepth.connect(tremBase.gain);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0, now);
    gain.gain.linearRampToValueAtTime(0.17, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(tremBase);
    tremBase.connect(gain);
    gain.connect(gunAudio.destination);
    noise.start(now);
    noise.stop(now + dur);
    tremolo.start(now);
    tremolo.stop(now + dur);
}

function startRemoteRevolverReload(entry, gunData, hadRounds) {
    const st = entry.revolverReload;
    if (!st) return;
    st.active = true;
    st.wasEmpty = !hadRounds;
    st.phases = hadRounds ? REVOLVER_RELOAD_PHASES_LOADED : REVOLVER_RELOAD_PHASES_EMPTY;
    st.phaseIndex = 0;
    st.phase = st.phases[0].name;
    st.t = 0;
    st.progress = 0;
    st.ejected = false;
    st.clipApplied = false;
    if (gunData) gunData.gun.reloading = true;
    playRevolverLatchSound();
}

function updateRemoteRevolverReloadAnimations(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        if (!entry) continue;
        if (entry.revolverReload && entry.revolverReload.active) updateRemoteRevolverReload(entry, delta);
        else if (entry.revolverInspect && entry.revolverInspect.active) updateRemoteRevolverInspect(entry, delta);
        if (entry.glockInspect && entry.glockInspect.active) updateRemoteGlockInspect(entry, delta);
        if (entry.warhornInspect && entry.warhornInspect.active) updateRemoteWarHornInspect(entry, delta);
        if (entry.satchelInspect && entry.satchelInspect.active) updateRemoteSatchelInspect(entry, delta);
        if (entry.fistInspect && entry.fistInspect.active) updateRemoteFistInspect(entry, delta);
    }
}

function updateRemoteRevolverReload(entry, delta) {
    const st = entry.revolverReload;
    const model = entry.weaponModel;
    if (!model || !model.userData || !model.userData.isRevolver || entry.weaponKey !== 'revolver') {
        st.active = false;
        st.phase = 'idle';
        entry.reloadGunTilt = 0;
        if (entry.mesh) setRevolverHandClipVisible(entry.mesh, false);
        return;
    }
    const gunData = model.userData;
    const g = gunData.gun;
    const phases = st.phases || REVOLVER_RELOAD_PHASES_LOADED;
    const phase = phases[st.phaseIndex];
    st.t += delta;
    const p = Math.min(1, st.t / phase.dur);
    st.progress = p;
    entry.reloadGunTilt = revolverReloadTiltFor(st);

    if (st.wasEmpty && phase.name === 'swing_out' && !st.ejected && p >= 0.85) {
        st.ejected = true;
        g.clipIn = false;
        g.chambers = Array(REVOLVER_CHAMBERS).fill('EMPTY');
        playRevolverEjectSound();
    }
    if (phase.name === 'eject' && !st.ejected && p >= 0.42) {
        st.ejected = true;
        g.clipIn = false;
        g.chambers = Array(REVOLVER_CHAMBERS).fill('EMPTY');
        playRevolverEjectSound();
    }
    if (phase.name === 'clip_in' && !st.clipApplied && p >= 0.8) {
        st.clipApplied = true;
        g.chambers = Array(REVOLVER_CHAMBERS).fill('LIVE');
        g.clipIn = true;
        playRevolverClipInSound();
    }
    stepRevolverReloadVisual(gunData, st, entry.mesh);

    if (p >= 1) {
        st.phaseIndex++;
        st.t = 0;
        st.progress = 0;
        if (st.phaseIndex >= phases.length) {
            st.active = false;
            st.phase = 'idle';
            g.reloading = false;
            g.craneOpen = 0;
            g.ejectPush = 0;
            g.latchPush = 0;
            entry.reloadGunTilt = 0;
            if (entry.mesh) setRevolverHandClipVisible(entry.mesh, false);
            applyRevolverTransforms(gunData);
            return;
        }
        st.phase = phases[st.phaseIndex].name;
    }
}
