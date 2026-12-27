const SATCHEL_INSPECT_IDLE_TIME = 5.0;
const SATCHEL_INSPECT_PHASES = [
    { name: 'sc_bring', dur: 0.5 },
    { name: 'sc_look', dur: 1.3 },
    { name: 'sc_press', dur: 0.45 },
    { name: 'sc_nothing', dur: 0.55 },
    { name: 'sc_shrug', dur: 0.85 },
    { name: 'sc_settle', dur: 0.45 },
];

const SATCHEL_INSPECT_BRING = { hx: -0.08, hy: 0.18, hz: -0.3 };

const SATCHEL_INSPECT_FP_RIG = { x: -0.05, y: 0.1, z: 0.16, yaw: 0.18, pitch: 0.1 };

const SATCHEL_INSPECT_PRESENT_TILT = { pitch: 0.28, yaw: -0.45, roll: 0 };

const SATCHEL_IDLE_TILT = { pitch: 0.05, yaw: 0, roll: 0 };

const SATCHEL_SHRUG_LIFT = 0.045;
const SATCHEL_SHRUG_HOLD = 0.55;

function makeSatchelInspectState() {
    return { active: false, phaseIndex: 0, phase: 'idle', t: 0, progress: 0 };
}
const satchelInspectAnim = Object.assign(makeSatchelInspectState(), { idleT: 0, armed: true });

function satchelInspectAnimFor(mesh) {
    if (mesh === player)
        return satchelInspectAnim.active && heldThrowableKind() === 'satchel' ? satchelInspectAnim : null;
    const entry = findRemoteEntryByMesh(mesh);
    return entry && entry.satchelInspect && entry.satchelInspect.active && entry.weaponKey === 'satchel'
        ? entry.satchelInspect
        : null;
}

function satchelInspectRigLiftFor(mesh) {
    const st = satchelInspectAnimFor(mesh);
    if (!st) return 0;
    const p = st.progress;
    switch (st.phase) {
        case 'sc_bring':
            return easeInOutQuad(p);
        case 'sc_look':
            return 1;
        case 'sc_press':
            return 1;
        case 'sc_nothing':
            return 1;
        case 'sc_shrug':
            return 1 - 0.5 * easeInOutQuad(Math.min(1, p / SATCHEL_SHRUG_HOLD));
        case 'sc_settle':
            return 0.5 * (1 - easeInOutQuad(p));
        default:
            return 0;
    }
}

function satchelInspectTiltFor(st) {
    const p = st.progress,
        T = SATCHEL_INSPECT_PRESENT_TILT,
        I = SATCHEL_IDLE_TILT;
    if (st.phase === 'sc_bring') {
        const k = easeInOutQuad(p);
        return { pitch: I.pitch + (T.pitch - I.pitch) * k, yaw: I.yaw + (T.yaw - I.yaw) * k, roll: 0 };
    }
    if (st.phase === 'sc_look') {
        const sway = Math.sin(p * Math.PI * 1.2);
        return { pitch: T.pitch + 0.08 * Math.sin(p * Math.PI * 2 + 0.6), yaw: T.yaw + 0.3 * sway, roll: 0.12 * sway };
    }
    if (st.phase === 'sc_press' || st.phase === 'sc_nothing') {
        return { pitch: T.pitch * 0.6, yaw: T.yaw * 0.4, roll: 0 };
    }
    if (st.phase === 'sc_shrug') {
        const k = easeInOutQuad(Math.min(1, p / SATCHEL_SHRUG_HOLD));
        return { pitch: T.pitch * 0.6 * (1 - k), yaw: T.yaw * 0.4 * (1 - k), roll: 0 };
    }
    if (st.phase === 'sc_settle') {
        const k = easeInOutQuad(p);
        return { pitch: (I.pitch - I.pitch) * k + I.pitch, yaw: I.yaw, roll: 0 };
    }
    return null;
}

function satchelInspectFpRigLiftFor(mesh) {
    const st = satchelInspectAnimFor(mesh);
    if (!st) return 0;
    const p = st.progress;
    switch (st.phase) {
        case 'sc_bring':
            return easeInOutQuad(p);
        case 'sc_look':
            return 1;
        case 'sc_press':
            return 0.7;
        case 'sc_nothing':
            return 0.7;
        case 'sc_shrug':
            return 0.7 * (1 - easeInOutQuad(Math.min(1, p / SATCHEL_SHRUG_HOLD)));
        case 'sc_settle':
            return 0;
        default:
            return 0;
    }
}

function satchelInspectDetonatorLiftFor(st) {
    const p = st.progress;
    if (st.phase === 'sc_press') return easeInOutQuad(p);
    if (st.phase === 'sc_nothing') return 1;
    if (st.phase === 'sc_shrug') return 1 - easeInOutQuad(Math.min(1, p / SATCHEL_SHRUG_HOLD));
    return 0;
}

function satchelInspectPressPushFor(st) {
    if (st.phase === 'sc_press') return Math.max(0, easeInOutQuad((st.progress - 0.4) / 0.6));
    if (st.phase === 'sc_nothing') return 1;
    return 0;
}

function satchelShrugLiftFor(st) {
    if (st.phase !== 'sc_shrug') return 0;
    const p = st.progress;
    if (p < SATCHEL_SHRUG_HOLD) return easeInOutQuad(p / SATCHEL_SHRUG_HOLD);
    return 1 - easeInOutQuad((p - SATCHEL_SHRUG_HOLD) / (1 - SATCHEL_SHRUG_HOLD));
}

function beginSatchelInspectState(st) {
    st.active = true;
    st.phaseIndex = 0;
    st.phase = SATCHEL_INSPECT_PHASES[0].name;
    st.t = 0;
    st.progress = 0;
}
function resetSatchelInspectState(st, mesh, entry) {
    st.active = false;
    st.phase = 'idle';
    st.phaseIndex = 0;
    st.t = 0;
    st.progress = 0;

    if (mesh) setSatchelDetonatorVisible(mesh, false, entry);
}

function advanceSatchelInspect(st, delta) {
    const phase = SATCHEL_INSPECT_PHASES[st.phaseIndex];
    st.t += delta;
    const p = Math.min(1, st.t / phase.dur);
    st.progress = p;
    if (p >= 1) {
        st.phaseIndex++;
        st.t = 0;
        st.progress = 0;
        if (st.phaseIndex >= SATCHEL_INSPECT_PHASES.length) return false;
        st.phase = SATCHEL_INSPECT_PHASES[st.phaseIndex].name;
    }
    return true;
}

function startSatchelInspect() {
    beginSatchelInspectState(satchelInspectAnim);
    satchelInspectAnim.armed = false;
    broadcastFireEvent('satchel', { ins: 1 });
}
function cancelSatchelInspect() {
    if (!satchelInspectAnim.active) return;
    resetSatchelInspectState(satchelInspectAnim, player, null);
}
function updateSatchelInspect(delta) {
    const st = satchelInspectAnim;
    const held = heldThrowableKind() === 'satchel';
    if (st.active) {
        if (!held || pvp.isDown || equipAnim.state !== 'idle' || satchelDetonateAnim.active || duelFreezeMovement) {
            cancelSatchelInspect();
        } else {
            if (!advanceSatchelInspect(st, delta)) resetSatchelInspectState(st, player, null);
            else {
                const detLift = satchelInspectDetonatorLiftFor(st);
                setSatchelDetonatorVisible(player, detLift > 0.0001, null);
                if (detLift > 0.0001) poseSatchelInspectDetonator(player, heldSatchelDetonatorModel, st);
            }
            return;
        }
    }
    const busy =
        !held ||
        lbaNo() ||
        equipAnim.state !== 'idle' ||
        quickAction.active ||
        satchelDetonateAnim.active ||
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
    if (st.idleT >= SATCHEL_INSPECT_IDLE_TIME) {
        st.idleT = 0;
        startSatchelInspect();
    }
}

function startRemoteSatchelInspect(entry) {
    const st = entry.satchelInspect || (entry.satchelInspect = makeSatchelInspectState());
    beginSatchelInspectState(st);
}
function updateRemoteSatchelInspect(entry, delta) {
    const st = entry.satchelInspect;
    if (!entry.weaponModel || entry.weaponKey !== 'satchel') {
        resetSatchelInspectState(st, entry.mesh, entry);
        return;
    }
    if (!advanceSatchelInspect(st, delta)) resetSatchelInspectState(st, entry.mesh, entry);
    else {
        const detLift = satchelInspectDetonatorLiftFor(st);
        if (entry.mesh) setSatchelDetonatorVisible(entry.mesh, detLift > 0.0001, entry);
        if (detLift > 0.0001 && entry.mesh) {
            const model = entry.satchelDetonatorModel || (entry.satchelDetonatorModel = buildSatchelDetonatorModel());
            poseSatchelInspectDetonator(entry.mesh, model, st);
        }
    }
}

function applySatchelInspectRigOffset(mesh) {
    const data = mesh.userData;
    const pivot = data.aimPitchPivot;
    if (!pivot) return;
    if (data.adsPivotBaseY === undefined) data.adsPivotBaseY = pivot.position.y;
    const inspectLift = satchelInspectRigLiftFor(mesh);
    const fpLift = mesh === player && !state.thirdPerson ? satchelInspectFpRigLiftFor(mesh) : 0;
    if (!(inspectLift > 0.0001) && !(fpLift > 0.0001)) {
        pivot.position.set(0, data.adsPivotBaseY, 0);
        pivot.rotation.y = 0;
        pivot.rotation.x = 0;
        const off0 = data.armPivots && data.armPivots[HAND_IDX_RIGHT];
        if (off0 && data._satchelOffShoulderBase) off0.position.copy(data._satchelOffShoulderBase);
        return;
    }
    const b = SATCHEL_INSPECT_BRING;
    const hx = b.hx * inspectLift,
        hy = b.hy * inspectLift,
        hz = b.hz * inspectLift;

    const upperQuat = new THREE.Quaternion();
    (data.upperBody || mesh).getWorldQuaternion(upperQuat);
    const world = new THREE.Vector3(hx, hy, hz).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()));
    const local = world.applyQuaternion(upperQuat.invert());
    pivot.position.set(local.x, data.adsPivotBaseY + local.y, local.z);

    if (fpLift > 0.0001) {
        const R = SATCHEL_INSPECT_FP_RIG;
        pivot.position.x += R.x * fpLift;
        pivot.position.y += R.y * fpLift;
        pivot.position.z += R.z * fpLift;
        pivot.rotation.y = R.yaw * fpLift;
        pivot.rotation.x = R.pitch * fpLift;
    } else {
        pivot.rotation.y = 0;
        pivot.rotation.x = 0;
    }

    const stForShrug = satchelInspectAnimFor(mesh);
    const holdingDetonator =
        stForShrug &&
        (stForShrug.phase === 'sc_press' || stForShrug.phase === 'sc_nothing' || stForShrug.phase === 'sc_shrug');
    const offShoulder = data.armPivots && data.armPivots[HAND_IDX_RIGHT];
    if (offShoulder && !holdingDetonator) {
        if (!data._satchelOffShoulderBase) data._satchelOffShoulderBase = offShoulder.position.clone();
        offShoulder.position.set(
            data._satchelOffShoulderBase.x - local.x,
            data._satchelOffShoulderBase.y - local.y,
            data._satchelOffShoulderBase.z - local.z
        );
    } else if (offShoulder && data._satchelOffShoulderBase) {
        offShoulder.position.copy(data._satchelOffShoulderBase);
    }

    const shrug = stForShrug ? satchelShrugLiftFor(stForShrug) : 0;
    if (shrug > 0.0001 && data.armPivots) {
        for (const idx of [HAND_IDX_LEFT, HAND_IDX_RIGHT]) {
            const sp = data.armPivots[idx];
            if (!sp) continue;
            if (!data._satchelShrugBase) data._satchelShrugBase = {};
            if (data._satchelShrugBase[idx] === undefined) data._satchelShrugBase[idx] = sp.position.y;
            sp.position.y = data._satchelShrugBase[idx] + SATCHEL_SHRUG_LIFT * shrug;
        }
    } else if (data._satchelShrugBase && data.armPivots) {
        for (const idx of [HAND_IDX_LEFT, HAND_IDX_RIGHT]) {
            const sp = data.armPivots[idx];
            if (sp && data._satchelShrugBase[idx] !== undefined) sp.position.y = data._satchelShrugBase[idx];
        }
    }
}

function poseSatchelInspectDetonator(mesh, model, st) {
    const hand = model.parent;
    if (!hand || !model.visible) return;
    mesh.updateMatrixWorld(true);
    const lift = satchelInspectDetonatorLiftFor(st);
    const push = satchelInspectPressPushFor(st);
    _detQ.copy(mesh.getWorldQuaternion(_poseQ.tmp));
    _detE.set(SATCHEL_DETONATOR_HOLD.leanForward - 0.25 * push, 0, SATCHEL_DETONATOR_HOLD.leanSide, 'XYZ');
    _detQ.multiply(_detQ2.setFromEuler(_detE));
    hand.getWorldPosition(_detV);
    mesh.getWorldQuaternion(_detQ2);
    const off = _detV2.copy(SATCHEL_DETONATOR_HOLD.offset).clone();
    off.y -= 0.02 * push;
    _detV.add(off.applyQuaternion(_detQ2));
    _detV.y += 0.02 * (1 - lift);
    hand.getWorldQuaternion(_detQ2);
    model.quaternion.copy(_detQ2.invert().multiply(_detQ));
    model.position.copy(hand.worldToLocal(_detV));
}

function warhornAnimFor(mesh) {
    if (mesh === player) return warhornState;
    const entry = findRemoteEntryByMesh(mesh);
    return entry ? entry.warhornBlow : null;
}

function playWarHornSound(pos, isSelf) {
    let vol = 0.55;
    if (!isSelf) {
        const dist = player.position.distanceTo(pos);
        if (dist > WARHORN_SOUND_RANGE) return;
        vol = Math.pow(1 - dist / WARHORN_SOUND_RANGE, 1.4) * 0.5;
        if (vol < 0.01) return;
    }
    gunAudio.init();
    const ctx = gunAudio.ctx;
    const now = ctx.currentTime;
    const start = now + 0.19;
    const dur = WARHORN.blowDuration;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, start);
    master.gain.exponentialRampToValueAtTime(vol, start + 0.1);
    master.gain.setValueAtTime(vol, start + dur * 0.72);
    master.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    master.connect(gunAudio.destination);

    const partials = [
        [1, 1.0],
        [2, 0.55],
        [3, 0.3],
        [4, 0.14],
    ];
    for (const [mult, amp] of partials) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';

        osc.frequency.setValueAtTime(128 * mult, start);
        osc.frequency.linearRampToValueAtTime(146 * mult, start + 0.18);
        osc.frequency.setValueAtTime(146 * mult, start + dur * 0.8);
        osc.frequency.linearRampToValueAtTime(138 * mult, start + dur);
        g.gain.value = amp;
        osc.connect(g);
        g.connect(master);
        osc.start(start);
        osc.stop(start + dur + 0.05);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = getSfxNoise(ctx, 'warhornBreath', 0.35, sfxDecay(0.3));
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 900;
    nf.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.28, start);
    ng.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);
    noise.connect(nf);
    nf.connect(ng);
    ng.connect(gunAudio.destination);
    noise.start(start);
}
const WARHORN_SOUND_RANGE = 70;
const heldGrenadeModel = buildGrenadeModel();
const heldMolotovModel = buildMolotovModel();
const heldSmokeModel = buildSmokeGrenadeModel();
