const WARHORN = {
    blowDuration: 1.2,

    motionDuration: 1.55,
    boostDuration: 8.0,
    speedMult: 1.35,
    cooldown: 45.0,
    allyRadius: Infinity,
};

const WARHORN_SCALE = 0.5;
const WARHORN_ARM_STRETCH = 1.0;

const WARHORN_SEGMENTS = 16;
function warhornCenterline(t) {
    return new THREE.Vector3(0, 0.34 * t * t - 0.028, -0.21 + 0.62 * t);
}

function warhornRadius(t) {
    return 0.018 + 0.046 * Math.pow(t, 1.7);
}

function warhornSegmentMesh(p0, p1, r0, r1, mat) {
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const len = dir.length();

    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 14, 1, true), mat);
    mesh.position.copy(p0).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    return mesh;
}

function buildWarHornModel() {
    const wrapper = new THREE.Group();
    const g = new THREE.Group();

    const hornDark = new THREE.Color(0x3d2411);
    const hornLight = new THREE.Color(0x7d4f26);
    const brassMat = new THREE.MeshStandardMaterial({
        color: 0x8a6a2a,
        roughness: 0.45,
        metalness: 0.35,
        emissive: 0x140d03,
    });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3b2413, roughness: 0.85, metalness: 0.0 });

    for (let i = 0; i < WARHORN_SEGMENTS; i++) {
        const t0 = i / WARHORN_SEGMENTS,
            t1 = (i + 1) / WARHORN_SEGMENTS;
        const mat = new THREE.MeshStandardMaterial({
            color: hornDark.clone().lerp(hornLight, Math.pow((t0 + t1) * 0.5, 1.35)),
            roughness: 0.52,
            metalness: 0.06,
        });
        g.add(
            warhornSegmentMesh(warhornCenterline(t0), warhornCenterline(t1), warhornRadius(t0), warhornRadius(t1), mat)
        );
    }

    const mouthP = warhornCenterline(0);
    const mouthDir = new THREE.Vector3().subVectors(warhornCenterline(0.06), mouthP).normalize();
    const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.029, 0.042, 14), brassMat);
    mouth.position.copy(mouthP).addScaledVector(mouthDir, -0.012);
    mouth.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mouthDir);
    mouth.castShadow = true;
    g.add(mouth);

    const bellP = warhornCenterline(1);
    const bellDir = new THREE.Vector3().subVectors(bellP, warhornCenterline(0.94)).normalize();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(warhornRadius(1) * 0.99, 0.008, 8, 22), brassMat);
    rim.position.copy(bellP);

    rim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), bellDir);
    rim.castShadow = true;
    g.add(rim);

    for (const t of [0.34, 0.6]) {
        const p = warhornCenterline(t);
        const d = new THREE.Vector3().subVectors(warhornCenterline(t + 0.03), warhornCenterline(t - 0.03)).normalize();
        const band = new THREE.Mesh(
            new THREE.CylinderGeometry(warhornRadius(t) * 1.06, warhornRadius(t) * 1.06, 0.022, 14),
            brassMat
        );
        band.position.copy(p);
        band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
        band.castShadow = true;
        g.add(band);
    }

    const strapCurve = new THREE.CatmullRomCurve3([
        warhornCenterline(0.34)
            .clone()
            .add(new THREE.Vector3(0, -warhornRadius(0.34) * 0.9, 0)),
        new THREE.Vector3(0.01, -0.115, 0.01),
        new THREE.Vector3(0, -0.125, 0.14),
        warhornCenterline(0.6)
            .clone()
            .add(new THREE.Vector3(0, -warhornRadius(0.6) * 0.9, 0)),
    ]);
    const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 18, 0.0075, 6, false), leatherMat);
    strap.castShadow = true;
    g.add(strap);

    for (const t of [0.42, 0.46, 0.5]) {
        const p = warhornCenterline(t);
        const d = new THREE.Vector3().subVectors(warhornCenterline(t + 0.03), warhornCenterline(t - 0.03)).normalize();
        const wrap = new THREE.Mesh(
            new THREE.CylinderGeometry(warhornRadius(t) * 1.04, warhornRadius(t) * 1.04, 0.026, 12),
            leatherMat
        );
        wrap.position.copy(p);
        wrap.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
        g.add(wrap);
    }

    g.scale.setScalar(WARHORN_SCALE);
    wrapper.add(g);
    wrapper.userData = {
        isWarHorn: true,
        isHd: 'warhorn',
        body: g,
        ownViewRig: true,
        isThrowable: false,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        rightHanded: true,
        hornGroup: g,
    };
    return applyPlasticFinish(wrapper);
}
const heldWarHornModel = buildWarHornModel();
function isWarHornModel(m) {
    return !!(m && m.userData && m.userData.isWarHorn);
}

function isWarHornHeldNow() {
    return isHolding('warhorn');
}

const WARHORN_AIM_POSE_CONFIG = {
    poseSpeed: 13,

    shoulderYaw: -0.05,
    shoulderAngle: -1.8,
    elbowYaw: 0.34,
    elbowAngle: 0.6,
    wristYaw: 0.05,
    wristAngle: -0.14,
    offShoulderYaw: 0.08,
    offShoulderAngle: -0.26,
    offElbowYaw: -0.08,
    offElbowAngle: 0.44,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};

const WARHORN_DRAW_POSE_CONFIG = {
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

const WARHORN_IDLE_TILT = { pitch: 0.3, yaw: -1.25 };
const WARHORN_BLOW_FIELDS = ['hx', 'hy', 'hz', 'sAng', 'sYaw', 'eAng', 'wAng', 'wRoll', 'hPitch', 'hYaw'];

const WARHORN_BLOW_KEYFRAMES = [
    {
        p: 0.0,
        hx: 0.0,
        hy: 0.0,
        hz: 0.0,
        sAng: 0.0,
        sYaw: 0.0,
        eAng: 0.0,
        wAng: 0.0,
        wRoll: 0.0,
        hPitch: 0.3,
        hYaw: -1.25,
    },
    {
        p: 0.07,
        hx: -0.1,
        hy: 0.11,
        hz: -0.15,
        sAng: -0.1,
        sYaw: -0.04,
        eAng: 0.22,
        wAng: -0.06,
        wRoll: 0.05,
        hPitch: 0.38,
        hYaw: -1.22,
    },
    {
        p: 0.12,
        hx: -0.24,
        hy: 0.26,
        hz: -0.36,
        sAng: -0.18,
        sYaw: -0.07,
        eAng: 0.38,
        wAng: -0.1,
        wRoll: 0.08,
        hPitch: 0.5,
        hYaw: -1.2,
    },
    {
        p: 0.24,
        hx: -0.24,
        hy: 0.28,
        hz: -0.36,
        sAng: -0.19,
        sYaw: -0.07,
        eAng: 0.39,
        wAng: -0.11,
        wRoll: 0.08,
        hPitch: 0.55,
        hYaw: -1.19,
    },
    {
        p: 0.5,
        hx: -0.24,
        hy: 0.27,
        hz: -0.36,
        sAng: -0.18,
        sYaw: -0.07,
        eAng: 0.38,
        wAng: -0.1,
        wRoll: 0.08,
        hPitch: 0.52,
        hYaw: -1.2,
    },
    {
        p: 0.77,
        hx: -0.24,
        hy: 0.28,
        hz: -0.36,
        sAng: -0.19,
        sYaw: -0.07,
        eAng: 0.39,
        wAng: -0.11,
        wRoll: 0.08,
        hPitch: 0.56,
        hYaw: -1.19,
    },
    {
        p: 0.9,
        hx: -0.11,
        hy: 0.12,
        hz: -0.16,
        sAng: -0.1,
        sYaw: -0.04,
        eAng: 0.22,
        wAng: -0.06,
        wRoll: 0.05,
        hPitch: 0.39,
        hYaw: -1.22,
    },
    {
        p: 1.0,
        hx: 0.0,
        hy: 0.0,
        hz: 0.0,
        sAng: 0.0,
        sYaw: 0.0,
        eAng: 0.0,
        wAng: 0.0,
        wRoll: 0.0,
        hPitch: 0.3,
        hYaw: -1.25,
    },
];
function sampleWarHornBlow(p) {
    return sampleKeysPchip(WARHORN_BLOW_KEYFRAMES, WARHORN_BLOW_FIELDS, p);
}

const WARHORN_TP_BLOW_FIELDS = ['hx', 'hy', 'hz', 'sAng', 'sYaw', 'eAng', 'eYaw', 'wAng', 'hPitch', 'hYaw'];
const WARHORN_TP_BLOW_KEYFRAMES = [
    {
        p: 0.0,
        hx: 0.0,
        hy: 0.0,
        hz: 0.0,
        sAng: 0.0,
        sYaw: 0.0,
        eAng: 0.0,
        eYaw: 0.0,
        wAng: 0.0,
        hPitch: 0.3,
        hYaw: -1.25,
    },
    {
        p: 0.07,
        hx: -0.02,
        hy: 0.13,
        hz: 0.01,
        sAng: -0.15,
        sYaw: 0.08,
        eAng: 0.24,
        eYaw: 0.05,
        wAng: -0.09,
        hPitch: 0.38,
        hYaw: -1.12,
    },
    {
        p: 0.12,
        hx: -0.04,
        hy: 0.3,
        hz: 0.02,
        sAng: -0.35,
        sYaw: 0.18,
        eAng: 0.55,
        eYaw: 0.12,
        wAng: -0.2,
        hPitch: 0.45,
        hYaw: -1.0,
    },
    {
        p: 0.24,
        hx: -0.04,
        hy: 0.32,
        hz: 0.02,
        sAng: -0.37,
        sYaw: 0.18,
        eAng: 0.57,
        eYaw: 0.12,
        wAng: -0.21,
        hPitch: 0.5,
        hYaw: -0.99,
    },
    {
        p: 0.5,
        hx: -0.04,
        hy: 0.31,
        hz: 0.02,
        sAng: -0.36,
        sYaw: 0.18,
        eAng: 0.56,
        eYaw: 0.12,
        wAng: -0.2,
        hPitch: 0.47,
        hYaw: -1.0,
    },
    {
        p: 0.77,
        hx: -0.04,
        hy: 0.32,
        hz: 0.02,
        sAng: -0.37,
        sYaw: 0.18,
        eAng: 0.57,
        eYaw: 0.12,
        wAng: -0.21,
        hPitch: 0.51,
        hYaw: -0.99,
    },
    {
        p: 0.9,
        hx: -0.02,
        hy: 0.14,
        hz: 0.01,
        sAng: -0.15,
        sYaw: 0.08,
        eAng: 0.24,
        eYaw: 0.05,
        wAng: -0.09,
        hPitch: 0.39,
        hYaw: -1.12,
    },
    {
        p: 1.0,
        hx: 0.0,
        hy: 0.0,
        hz: 0.0,
        sAng: 0.0,
        sYaw: 0.0,
        eAng: 0.0,
        eYaw: 0.0,
        wAng: 0.0,
        hPitch: 0.3,
        hYaw: -1.25,
    },
];
function sampleWarHornBlowTP(p) {
    return sampleKeysPchip(WARHORN_TP_BLOW_KEYFRAMES, WARHORN_TP_BLOW_FIELDS, p);
}

function warhornBodyLean(p) {
    if (p <= 0.07 || p >= 0.93) return 0;
    const q = Math.min(1, (p - 0.07) / 0.1) * Math.min(1, (0.93 - p) / 0.14);
    return -0.12 * q;
}

const warhornState = { blowing: false, t: 0, progress: 0, boostApplied: false, boostLeft: 0, cooldownLeft: 0 };

let speedLinesOn = false;
function showSpeedLines(on) {
    const el = document.getElementById('speed-lines');
    if (!el) return;
    if (on && !speedLinesOn) {
        el.classList.remove('burst');
        void el.offsetWidth;
        el.classList.add('on', 'burst');
        setTimeout(() => el.classList.remove('burst'), 600);
    } else if (!on) {
        el.classList.remove('on', 'burst');
    }
    speedLinesOn = on;
}

function updateWarHornUI() {
    updateAmmoUI();
}

function tryBlowWarHorn() {
    if (!isWarHornHeldNow()) return;
    if (warhornInspectAnim.active) cancelWarHornInspect();
    if (warhornState.blowing || warhornState.cooldownLeft > 0) return;
    if (equipAnim.state !== 'idle') return;
    warhornState.blowing = true;
    warhornState.t = 0;
    warhornState.progress = 0;
    warhornState.boostApplied = false;
    warhornState.cooldownLeft = WARHORN.cooldown;
    playWarHornSound(player.position, true);
    broadcastFireEvent('warhorn', {});
    updateWarHornUI();
}

function applyWarHornBoost() {
    warhornState.boostLeft = WARHORN.boostDuration;
    showSpeedLines(true);
    updateWarHornUI();
}

function scheduleAllyWarHornBoost(fromId) {
    if (!isTeammate(fromId)) return;
    setTimeout(() => {
        const e = remotePlayers[fromId];
        if (!e || !e.mesh || e.isDown || pvp.isDown || !duel.active) return;
        if (e.mesh.position.distanceTo(player.position) > WARHORN.allyRadius) return;
        if (warhornState.boostLeft < WARHORN.boostDuration) applyWarHornBoost();
    }, WARHORN.blowDuration * 1000);
}

function updateWarHorn(delta) {
    if (warhornState.cooldownLeft > 0) warhornState.cooldownLeft = Math.max(0, warhornState.cooldownLeft - delta);
    if (warhornState.blowing) {
        warhornState.t += delta;
        warhornState.progress = Math.min(1, warhornState.t / WARHORN.motionDuration);

        if (!warhornState.boostApplied && warhornState.t >= WARHORN.blowDuration) {
            warhornState.boostApplied = true;
            applyWarHornBoost();
        }
        if (warhornState.progress >= 1) {
            warhornState.blowing = false;
            warhornState.progress = 0;
            warhornState.t = 0;
        }
    }
    if (warhornState.boostLeft > 0) {
        warhornState.boostLeft = Math.max(0, warhornState.boostLeft - delta);
        if (warhornState.boostLeft === 0) showSpeedLines(false);
    }

    if (isWarHornHeldNow()) updateWarHornUI();
}

function warhornSpeedMult() {
    return warhornState.boostLeft > 0 ? WARHORN.speedMult : 1.0;
}

function stopWarHornBlow() {
    warhornState.blowing = false;
    warhornState.t = 0;
    warhornState.progress = 0;
    warhornState.boostApplied = false;
    warhornState.boostLeft = 0;
    showSpeedLines(false);
    updateWarHornUI();
}

function resetWarHornState() {
    if (warhornInspectAnim.active) resetWarHornInspectState(warhornInspectAnim, player, heldWarHornModel);
    warhornState.blowing = false;
    warhornState.t = 0;
    warhornState.progress = 0;
    warhornState.boostApplied = false;
    warhornState.boostLeft = 0;
    warhornState.cooldownLeft = 0;
    showSpeedLines(false);
    updateWarHornUI();
}

const WARHORN_INSPECT_PHASES = [
    { name: 'wh_bring', dur: 0.6 },
    { name: 'wh_look', dur: 1.35 },
    { name: 'wh_toss_up', dur: 0.36 },
    { name: 'wh_catch', dur: 0.55 },
    { name: 'wh_toss_down', dur: 0.34 },
    { name: 'wh_settle', dur: 0.45 },
];

const WARHORN_INSPECT_BRING = { hx: -0.05, hy: 0.15, hz: -0.2 };

const WARHORN_INSPECT_PRESENT_TILT = { pitch: 0.55, yaw: -0.85 };

const WARHORN_TOSS_HEIGHT = 0.42;
const WARHORN_TOSS_SPINS = 0.8;
const WARHORN_TOSS_CATCH_BLEND = 0.7;

const WARHORN_CATCH_HAND_POSE = {
    shoulderAngle: -1.3,
    shoulderYaw: 0.05,
    elbowAngle: 0.95,
    elbowYaw: -0.1,
    wristAngle: 0.05,
    wristYaw: 0.0,
};

function makeWarHornInspectState() {
    return {
        active: false,
        phaseIndex: 0,
        phase: 'idle',
        t: 0,
        progress: 0,
        fromPos: new THREE.Vector3(),
        toPos: new THREE.Vector3(),
    };
}
const warhornInspectAnim = Object.assign(makeWarHornInspectState(), {});

function warhornInspectAnimFor(mesh) {
    if (mesh === player) return warhornInspectAnim.active && isWarHornHeldNow() ? warhornInspectAnim : null;
    const entry = findRemoteEntryByMesh(mesh);
    return entry && entry.warhornInspect && entry.warhornInspect.active && entry.weaponKey === 'warhorn'
        ? entry.warhornInspect
        : null;
}

function warhornInspectRigLiftFor(mesh) {
    const st = warhornInspectAnimFor(mesh);
    if (!st) return 0;
    const p = st.progress;
    switch (st.phase) {
        case 'wh_bring':
            return easeInOutQuad(p);
        case 'wh_look':
            return 1;
        case 'wh_toss_up':
            return 1 - 0.6 * easeInOutQuad(p);
        case 'wh_catch':
            return 0.4;
        case 'wh_toss_down':
            return 0.4 + 0.6 * easeInOutQuad(p);
        case 'wh_settle':
            return 1 - easeInOutQuad(p);
        default:
            return 0;
    }
}

function warhornInspectTiltFor(st) {
    const p = st.progress,
        T = WARHORN_INSPECT_PRESENT_TILT,
        I = WARHORN_IDLE_TILT;
    if (st.phase === 'wh_bring') {
        const k = easeInOutQuad(p);
        return { pitch: I.pitch + (T.pitch - I.pitch) * k, yaw: I.yaw + (T.yaw - I.yaw) * k, roll: 0 };
    }
    if (st.phase === 'wh_look') {
        const sway = Math.sin(p * Math.PI * 1.5);
        return { pitch: T.pitch + 0.1 * Math.sin(p * Math.PI * 2 + 1), yaw: T.yaw + 0.35 * sway, roll: 0.3 * sway };
    }
    if (st.phase === 'wh_settle') {
        const k = easeInOutQuad(p);
        return { pitch: T.pitch + (I.pitch - T.pitch) * k, yaw: T.yaw + (I.yaw - T.yaw) * k, roll: 0 };
    }
    return null;
}

function warhornCatchOffBlendFor(st) {
    switch (st.phase) {
        case 'wh_toss_up':
            return easeInOutQuad(st.progress);
        case 'wh_catch':
            return 1;
        case 'wh_toss_down':
            return 1 - easeInOutQuad(st.progress);
        default:
            return 0;
    }
}

function beginWarHornInspectState(st) {
    st.active = true;
    st.phaseIndex = 0;
    st.phase = WARHORN_INSPECT_PHASES[0].name;
    st.t = 0;
    st.progress = 0;
}

function resetWarHornInspectState(st, mesh, model) {
    st.active = false;
    st.phase = 'idle';
    st.phaseIndex = 0;
    st.t = 0;
    st.progress = 0;
    if (model && mesh && mesh.userData.gunAttachPoints) {
        const hand = mesh.userData.gunAttachPoints[HAND_IDX_LEFT];
        if (model.parent !== hand) {
            if (model.parent) model.parent.remove(model);
            hand.add(model);
        }
        model.position.set(0, 0, 0);
        model.quaternion.identity();
    }
}

const _whFlightV = new THREE.Vector3();
const _whLiveV = new THREE.Vector3();
const _whLiveQ = new THREE.Quaternion();

function stepWarHornTossVisual(mesh, model, st, liveHandIdx, spinDir) {
    const p = st.progress;
    _whFlightV.copy(st.fromPos).lerp(st.toPos, easeInOutQuad(p));
    _whFlightV.y += WARHORN_TOSS_HEIGHT * Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
    if (p > WARHORN_TOSS_CATCH_BLEND) {
        mesh.updateMatrixWorld(true);
        mesh.userData.gunAttachPoints[liveHandIdx].getWorldPosition(_whLiveV);
        const k = easeInOutQuad((p - WARHORN_TOSS_CATCH_BLEND) / (1 - WARHORN_TOSS_CATCH_BLEND));
        _whFlightV.lerp(_whLiveV, k);
    }
    model.position.copy(_whFlightV);
    model.quaternion.setFromEuler(
        new THREE.Euler(
            0.35,
            WARHORN_IDLE_TILT.yaw,
            spinDir * WARHORN_TOSS_SPINS * Math.PI * 2 * easeInOutQuad(p),
            'YXZ'
        )
    );
}

function stepWarHornCatchVisual(mesh, model) {
    mesh.updateMatrixWorld(true);
    const hand = mesh.userData.gunAttachPoints[HAND_IDX_RIGHT];
    hand.getWorldPosition(_whLiveV);
    hand.getWorldQuaternion(_whLiveQ);
    model.position.copy(_whLiveV);
    model.quaternion.copy(_whLiveQ).multiply(_poseQ.tmp.setFromEuler(_poseE.set(WARHORN_IDLE_TILT.pitch, 0, 0, 'YXZ')));
}

function stepWarHornInspectVisual(mesh, model, st) {
    if (st.phase === 'wh_toss_up') stepWarHornTossVisual(mesh, model, st, HAND_IDX_RIGHT, 1);
    else if (st.phase === 'wh_catch') stepWarHornCatchVisual(mesh, model);
    else if (st.phase === 'wh_toss_down') stepWarHornTossVisual(mesh, model, st, HAND_IDX_LEFT, -1);
}

function stepWarHornInspectPhaseEnter(mesh, model, st) {
    mesh.updateMatrixWorld(true);
    if (st.phase === 'wh_toss_up') {
        const hand = mesh.userData.gunAttachPoints[HAND_IDX_LEFT];
        st.fromPos.copy(hand.getWorldPosition(_whLiveV.clone()));
        const q = model.getWorldQuaternion(new THREE.Quaternion());
        if (model.parent) model.parent.remove(model);
        scene.add(model);
        model.position.copy(st.fromPos);
        model.quaternion.copy(q);
        st.toPos.copy(mesh.userData.gunAttachPoints[HAND_IDX_RIGHT].getWorldPosition(new THREE.Vector3()));
    } else if (st.phase === 'wh_toss_down') {
        st.fromPos.copy(model.position);
        st.toPos.copy(mesh.userData.gunAttachPoints[HAND_IDX_LEFT].getWorldPosition(new THREE.Vector3()));
    } else if (st.phase === 'wh_settle') {
        const hand = mesh.userData.gunAttachPoints[HAND_IDX_LEFT];
        if (model.parent) model.parent.remove(model);
        hand.add(model);
        model.position.set(0, 0, 0);
        model.quaternion.identity();
    }
}

function advanceWarHornInspect(st, mesh, model, delta) {
    const phase = WARHORN_INSPECT_PHASES[st.phaseIndex];
    st.t += delta;
    const p = Math.min(1, st.t / phase.dur);
    st.progress = p;
    stepWarHornInspectVisual(mesh, model, st);
    if (p >= 1) {
        st.phaseIndex++;
        st.t = 0;
        st.progress = 0;
        if (st.phaseIndex >= WARHORN_INSPECT_PHASES.length) return false;
        st.phase = WARHORN_INSPECT_PHASES[st.phaseIndex].name;
        stepWarHornInspectPhaseEnter(mesh, model, st);
    }
    return true;
}

function startWarHornInspect() {
    beginWarHornInspectState(warhornInspectAnim);
    broadcastFireEvent('warhorn', { ins: 1 });
}

function cancelWarHornInspect() {
    if (!warhornInspectAnim.active) return;
    resetWarHornInspectState(warhornInspectAnim, player, heldWarHornModel);
}

function updateWarHornInspect(delta) {
    const st = warhornInspectAnim;
    const held = isWarHornHeldNow();
    if (st.active) {
        if (!held || pvp.isDown || equipAnim.state !== 'idle' || warhornState.blowing || duelFreezeMovement) {
            cancelWarHornInspect();
        } else {
            if (!advanceWarHornInspect(st, player, heldWarHornModel, delta)) {
                resetWarHornInspectState(st, player, heldWarHornModel);
            }
            return;
        }
    }
    const busy =
        !held ||
        lbaNo() ||
        equipAnim.state !== 'idle' ||
        quickAction.active ||
        warhornState.blowing ||
        pvp.isDown ||
        duelFreezeMovement ||
        inspBusy();
    if (!busy && inspTake()) startWarHornInspect();
}

function startRemoteWarHornInspect(entry, gunData) {
    if (!gunData || !gunData.hornGroup) return;
    const st = entry.warhornInspect || (entry.warhornInspect = makeWarHornInspectState());
    if (entry.warhornBlow) {
        entry.warhornBlow.blowing = false;
        entry.warhornBlow.t = 0;
        entry.warhornBlow.progress = 0;
    }
    beginWarHornInspectState(st);
}

function updateRemoteWarHornInspect(entry, delta) {
    const st = entry.warhornInspect;
    const model = entry.weaponModel;
    if (!model || !model.userData || !model.userData.isWarHorn || entry.weaponKey !== 'warhorn') {
        resetWarHornInspectState(st, entry.mesh, model);
        return;
    }
    if (!advanceWarHornInspect(st, entry.mesh, model, delta)) {
        resetWarHornInspectState(st, entry.mesh, model);
    }
}

function applyWarHornRigOffset(mesh) {
    const data = mesh.userData;
    const pivot = data.aimPitchPivot;
    if (!pivot) return;
    if (data.adsPivotBaseY === undefined) data.adsPivotBaseY = pivot.position.y;
    const anim = warhornAnimFor(mesh);

    const inspectLift = warhornInspectRigLiftFor(mesh);
    if (!(anim && anim.blowing) && !(inspectLift > 0.0001)) {
        pivot.position.set(0, data.adsPivotBaseY, 0);
        const off0 = data.armPivots && data.armPivots[HAND_IDX_RIGHT];
        if (off0 && data._warhornOffShoulderBase) off0.position.copy(data._warhornOffShoulderBase);
        return;
    }

    const seenFromOutside = mesh !== player || state.thirdPerson;
    let hx, hy, hz;
    if (anim && anim.blowing) {
        const k = seenFromOutside ? sampleWarHornBlowTP(anim.progress) : sampleWarHornBlow(anim.progress);
        hx = k.hx;
        hy = k.hy;
        hz = k.hz;
    } else {
        const b = WARHORN_INSPECT_BRING;
        hx = b.hx * inspectLift;
        hy = b.hy * inspectLift;
        hz = b.hz * inspectLift;
    }

    const upperQuat = new THREE.Quaternion();
    (data.upperBody || mesh).getWorldQuaternion(upperQuat);
    const world = new THREE.Vector3(hx, hy, hz).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()));
    const local = world.applyQuaternion(upperQuat.invert());
    pivot.position.set(local.x, data.adsPivotBaseY + local.y, local.z);

    const offShoulder = data.armPivots && data.armPivots[HAND_IDX_RIGHT];
    if (offShoulder) {
        if (!data._warhornOffShoulderBase) data._warhornOffShoulderBase = offShoulder.position.clone();
        offShoulder.position.set(
            data._warhornOffShoulderBase.x - local.x,
            data._warhornOffShoulderBase.y - local.y,
            data._warhornOffShoulderBase.z - local.z
        );
    }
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
