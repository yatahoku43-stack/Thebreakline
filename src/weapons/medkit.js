const MEDKIT = {
    longHeal: 75,
    longDuration: 6.0,
    quickHeal: 25,
    quickHealTime: 0.45,
    cooldown: 80,
    moveSpeedMult: 0.9,
};
const MEDKIT_ARM_STRETCH = 1.25;

const MEDKIT_GRIP_BOTTOM_POS = new THREE.Vector3(0.0, 0.035, 0.09);
const MEDKIT_GRIP_SIDE_POS = new THREE.Vector3(-0.19, -0.06 * Math.cos(0.35), 0.06 * Math.sin(0.35));

const MK = {
    width: 0.28,
    depth: 0.27,
    baseH: 0.05,
    lidH: 0.095,
    rim: 0.016,
    hingeZ: 0.135,
};

function medkitShieldShape(w, d) {
    const s = new THREE.Shape();
    const hw = w / 2,
        hd = d / 2,
        c = 0.022;
    s.moveTo(-hw + c, -hd);
    s.lineTo(hw - c, -hd);
    s.lineTo(hw, -hd + c);
    s.lineTo(hw, hd * 0.52);
    s.lineTo(hw * 0.8, hd);
    s.lineTo(-hw * 0.8, hd);
    s.lineTo(-hw, hd * 0.52);
    s.lineTo(-hw, -hd + c);
    s.closePath();
    return s;
}

function medkitSlab(w, d, h, mat, bevel, bevelSize) {
    const bs = bevelSize === undefined ? bevel : bevelSize;
    const geo = new THREE.ExtrudeGeometry(medkitShieldShape(w - bs * 2, d - bs * 2), {
        depth: Math.max(0.001, h - bevel * 2),
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bs,
        bevelSegments: 1,
        curveSegments: 1,
    });

    geo.rotateX(-Math.PI / 2);
    geo.translate(0, bevel, 0);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
}

function medkitBandSlab(w, d, h, mat, bevel) {
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, -d / 2 + 0.004);
    sh.lineTo(w / 2, -d / 2 + 0.004);
    sh.lineTo(w / 2, d / 2 - 0.004);
    sh.lineTo(-w / 2, d / 2 - 0.004);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, {
        depth: Math.max(0.001, h - bevel * 2),
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: 0.004,
        bevelSegments: 1,
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, bevel, 0);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
}

function buildMedkitBandageRoll(whiteMat, redMat) {
    const g = new THREE.Group();
    const r = 0.036,
        len = 0.12;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), whiteMat);
    body.rotation.z = Math.PI / 2;
    g.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.04, len * 0.46, 14), redMat);
    band.rotation.z = Math.PI / 2;
    g.add(band);

    const coreMat = new THREE.MeshStandardMaterial({ color: 0xc9c2b4, roughness: 0.8 });
    for (const sx of [-1, 1]) {
        const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.35, r * 0.35, 0.004, 10), coreMat);
        core.rotation.z = Math.PI / 2;
        core.position.x = sx * (len / 2 + 0.001);
        g.add(core);
    }
    g.userData.radius = r;
    g.userData.length = len;
    return g;
}

function buildMedkitModel() {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xe9e8ee, roughness: 0.55, flatShading: true });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd8231f, roughness: 0.5, flatShading: true });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x151a2a, roughness: 0.55, flatShading: true });
    const boltMat = new THREE.MeshStandardMaterial({ color: 0x5a6788, roughness: 0.45, flatShading: true });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xb9b8c2, roughness: 0.7 });
    const W = MK.width,
        D = MK.depth;

    const kit = new THREE.Group();

    const base = medkitSlab(W, D, MK.baseH, whiteMat, 0.014, 0.01);
    kit.add(base);
    const baseBand = medkitBandSlab(W * 0.3, D - 0.024, MK.baseH - 0.004, redMat, 0.01);
    baseBand.position.z = 0.014;
    baseBand.position.y = 0.002;
    kit.add(baseBand);

    const inner = medkitSlab(W * 0.84, D * 0.82, 0.004, innerMat, 0);
    inner.position.y = MK.baseH - 0.002;
    kit.add(inner);

    const rimBand = medkitSlab(W + MK.rim * 2, D + MK.rim * 2, 0.02, navyMat, 0.006, 0.004);
    rimBand.position.y = MK.baseH - 0.024;
    kit.add(rimBand);

    const kitBandage = buildMedkitBandageRoll(whiteMat, redMat);
    kitBandage.position.set(0, MK.baseH + 0.036, 0.0);
    kit.add(kitBandage);

    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, MK.baseH, MK.hingeZ);
    kit.add(lidGroup);
    const lidBody = new THREE.Group();
    lidBody.position.set(0, 0, -MK.hingeZ);
    lidGroup.add(lidBody);
    const lid = medkitSlab(W, D, MK.lidH, whiteMat, 0.02, 0.014);
    lidBody.add(lid);

    const lidBand = medkitBandSlab(W * 0.3, D - 0.024, MK.lidH + 0.001, redMat, 0.02);
    lidBand.position.set(0, 0.003, 0.014);
    lidBody.add(lidBand);

    [
        [-(D / 2) - 0.002, 0.01, 0.5],
        [D / 2 - 0.004, 0.01, 0.62],
    ].forEach(([z, t, hk]) => {
        const wrapBand = new THREE.Mesh(new THREE.BoxGeometry(W * 0.3, MK.lidH * hk, t), redMat);
        wrapBand.position.set(0, MK.lidH * 0.36, z);
        lidBody.add(wrapBand);
    });

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(W * 0.3, 0.012, 0.06), redMat);
    bridge.position.set(0, MK.lidH * 0.8, -(D / 2) + 0.004);
    bridge.rotation.x = -0.92;
    lidBody.add(bridge);

    const crossY = MK.lidH + 0.008;
    const crossA = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.012, 0.022), whiteMat);
    crossA.position.set(0, crossY, 0.02);
    lidBody.add(crossA);
    const crossB = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.066), whiteMat);
    crossB.position.set(0, crossY, 0.02);
    lidBody.add(crossB);

    [
        [-W * 0.34, D * 0.34],
        [W * 0.34, D * 0.34],
        [-W * 0.3, -D * 0.12],
        [W * 0.26, -D * 0.3],
    ].forEach(([x, z]) => {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.006, 8), boltMat);
        bolt.position.set(x, MK.lidH + 0.002, -z);
        lidBody.add(bolt);
    });

    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.016), navyMat);
    tab.position.set(0, MK.lidH * 0.3, -D / 2 - 0.01);
    lidBody.add(tab);

    kit.rotation.x = -0.35;
    const wrapper = new THREE.Group();
    wrapper.add(kit);
    wrapper.userData = {
        isMedkit: true,
        isHd: 'medkit',
        body: kit,
        rightHanded: true,
        ownViewRig: true,
        isThrowable: false,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        gripBottomPos: new THREE.Vector3(),
        gripSidePos: new THREE.Vector3(), // 箱の真ん中を、持つ場所の基準にする
        kitGroup: kit,
        lidGroup,
        kitBandage,
        whiteMat,
        redMat,
        lidOpen: 0,
        gripSide: 1,
    };
    return applyPlasticFinish(wrapper);
}

function buildMedkitHandProps() {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f0f4, roughness: 0.7 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd8231f, roughness: 0.6 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0xf2d2b8, roughness: 0.75 });
    const padCoreMat = new THREE.MeshStandardMaterial({ color: 0xe8c1a4, roughness: 0.7 });
    const roll = buildMedkitBandageRoll(whiteMat, redMat);

    const wrap = new THREE.Group();
    const rings = [];
    const WRAP_RINGS = 9;
    for (let i = 0; i < WRAP_RINGS; i++) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), i % 3 === 1 ? redMat : whiteMat);
        ring.material.side = THREE.DoubleSide;
        ring.visible = false;
        wrap.add(ring);
        rings.push(ring);
    }

    const pad = new THREE.Group();
    const padBody = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.004, 0.05), padMat);
    pad.add(padBody);
    const padCore = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.005, 0.03), padCoreMat);
    padCore.position.y = 0.0005;
    pad.add(padCore);
    const props = { roll, wrap, rings, pad };
    [roll, wrap, pad].forEach((o) => {
        o.visible = false;
        applyPlasticFinish(o);
    });
    return props;
}

function applyMedkitTransforms(gunData) {
    gunData.lidGroup.rotation.x = gunData.lidOpen || 0;
    const g = gunData.gripSide === undefined ? 1 : gunData.gripSide;
    gunData.kitGroup.position.lerpVectors(
        gunData.gripBottomPos || MEDKIT_GRIP_BOTTOM_POS,
        gunData.gripSidePos || MEDKIT_GRIP_SIDE_POS,
        g
    );
}
const heldMedkitModel = buildMedkitModel();
function isMedkitHeldNow() {
    return isHolding('medkit');
}

const MEDKIT_HAND_POSES = {
    hold: sgHandPose([-1.607, 0.338, 0.993, 1.85, 1.0, 0.058]),
    present: sgHandPose([-2.033, 0.032, 1.077, 1.067, 0.595, 0.398]),
    watch: sgHandPose([-1.608, -0.387, 0.627, 1.556, 0.159, 0.285]),
    raise: sgHandPose([-1.17, 0.967, 1.755, 1.743, 0.998, 0.28]),
    padarm: sgHandPose([-1.714, -0.281, 0.233, 1.217, 0.837, 0.252]),
    lid_grab: sgHandPose([-1.668, -0.027, 1.434, -1.825, -0.273, -0.54]),
    lid_open: sgHandPose([-1.899, 0.068, 0.825, -1.9, 0.518, -0.883]),
    bandage_grab: sgHandPose([-1.908, 0.322, 0.59, -1.783, -0.61, -0.095]),
    bandage_up: sgHandPose([-1.753, -0.427, 1.71, -1.9, -0.972, -0.285]),
    retract: sgHandPose([-1.008, -1.141, 2.305, -1.9, -0.995, -0.603]),
    wrap_a0: sgHandPose([-1.888, -0.165, 1.489, -1.566, -0.805, -0.295]),
    wrap_a1: sgHandPose([-1.897, -0.298, 1.796, -1.577, -0.991, -0.328]),
    wrap_a2: sgHandPose([-1.968, -0.31, 1.939, -1.338, -0.991, -0.292]),
    wrap_a3: sgHandPose([-1.793, -0.246, 1.829, -1.226, -0.944, -0.083]),
    wrap_a4: sgHandPose([-1.628, -0.108, 1.518, -1.265, -1, -0.031]),
    wrap_a5: sgHandPose([-1.754, 0.054, 1.183, -1.163, -0.705, -0.491]),
    wrap_a6: sgHandPose([-1.754, 0.068, 1.026, -1.358, -0.517, -0.594]),
    wrap_a7: sgHandPose([-1.839, 0.035, 1.101, -1.535, -0.86, -0.848]),
    wrap_b0: sgHandPose([-1.886, 0.067, 1.373, -1.658, -0.944, -0.979]),
    wrap_b1: sgHandPose([-1.848, -0.063, 1.687, -1.713, -1, -0.986]),
    wrap_b2: sgHandPose([-1.869, -0.1, 1.857, -1.502, -0.916, -0.824]),
    wrap_b3: sgHandPose([-1.694, -0.032, 1.706, -1.465, -1, -1]),
    wrap_b4: sgHandPose([-1.588, 0.064, 1.432, -1.45, -0.871, -0.843]),
    wrap_b5: sgHandPose([-1.598, 0.15, 1.132, -1.444, -0.426, -0.822]),
    wrap_b6: sgHandPose([-1.533, 0.221, 0.96, -1.781, -0.368, -0.946]),
    wrap_b7: sgHandPose([-1.699, 0.163, 1.11, -1.717, -0.535, -0.768]),
    pad_above: sgHandPose([-1.826, 0.431, 0.44, -1.9, -0.109, -0.229]),
    pad_press: sgHandPose([-1.742, 0.467, 0.353, -1.893, 0.015, -0.227]),
};

MEDKIT_HAND_POSES.stow_off = sgHandPose([
    WARHORN_DRAW_POSE_CONFIG.offShoulderAngle,
    -0.6,
    WARHORN_DRAW_POSE_CONFIG.offElbowAngle,
    WARHORN_DRAW_POSE_CONFIG.offElbowYaw,
    WARHORN_DRAW_POSE_CONFIG.offWristAngle,
    WARHORN_DRAW_POSE_CONFIG.offWristYaw,
]);
MEDKIT_HAND_POSES.stow = sgHandPose([
    WARHORN_DRAW_POSE_CONFIG.shoulderAngle,
    0.25,
    WARHORN_DRAW_POSE_CONFIG.elbowAngle,
    WARHORN_DRAW_POSE_CONFIG.elbowYaw,
    WARHORN_DRAW_POSE_CONFIG.wristAngle,
    WARHORN_DRAW_POSE_CONFIG.wristYaw,
]);
const MEDKIT_WRAP_TURNS = 5;

const MEDKIT_AIM_POSE_CONFIG = {
    poseSpeed: 13,
    shoulderAngle: MEDKIT_HAND_POSES.hold.shoulderAngle,
    shoulderYaw: MEDKIT_HAND_POSES.hold.shoulderYaw,
    elbowAngle: MEDKIT_HAND_POSES.hold.elbowAngle,
    elbowYaw: MEDKIT_HAND_POSES.hold.elbowYaw,
    wristAngle: MEDKIT_HAND_POSES.hold.wristAngle,
    wristYaw: MEDKIT_HAND_POSES.hold.wristYaw,

    offShoulderYaw: -MEDKIT_HAND_POSES.hold.shoulderYaw,
    offShoulderAngle: MEDKIT_HAND_POSES.hold.shoulderAngle,
    offElbowYaw: -MEDKIT_HAND_POSES.hold.elbowYaw,
    offElbowAngle: MEDKIT_HAND_POSES.hold.elbowAngle,
    offWristYaw: -MEDKIT_HAND_POSES.hold.wristYaw,
    offWristAngle: MEDKIT_HAND_POSES.hold.wristAngle,
};
const MEDKIT_DRAW_POSE_CONFIG = WARHORN_DRAW_POSE_CONFIG;
WEAPON_REGISTRY.medkit = {
    key: 'medkit',
    isRifle: false,
    buildModel: buildMedkitModel,
    scale: 1,
    armStretch: 1.0,
    drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
    aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
};

const MEDKIT_FP_RIG = {
    watch: { x: 0.0, y: 0.12, z: -0.1, yaw: 0, roll: 0 },
    pad: { x: 0.0, y: 0.13, z: -0.08, yaw: 0, roll: 0 },
};

const MEDKIT_REDRAW_TIME = 0.9;
const MEDKIT_LONG_STEPS = [
    { dur: 0.2, main: 'present', off: 'retract' },
    { dur: 0.25, off: 'lid_grab' },
    { dur: 0.4, off: 'lid_open', lid: 1.0, ease: 'out', start: 'lidLatch' },
    { dur: 0.4, off: 'bandage_grab', start: 'lidRelease' },
    { dur: 0.3, end: 'takeBandage' },
    { dur: 0.4, off: 'bandage_up', start: 'lidSlam' },
    { dur: 0.45, main: 'stow', end: 'hideKit' },
    { dur: 0.25, main: 'raise', off: 'wrap_a0' },
    { dur: 0.35, main: 'watch', rig: MEDKIT_FP_RIG.watch },
    { dur: 2.6, off: 'WRAP', start: 'wrapStart', during: 'wrap', end: 'wrapEnd' },
    { dur: 0.15, main: 'raise', off: 'retract', rig: 0 },
    { dur: 0.2, main: 'stow', off: 'stow_off', end: 'showKit', redraw: true },
    { dur: MEDKIT_REDRAW_TIME, main: null, off: null, grip: 1, redraw: true },
];

const MEDKIT_QUICK_STEPS = [
    { dur: 0.08, main: 'padarm', off: 'retract', rig: MEDKIT_FP_RIG.pad, start: 'quickStart' },
    { dur: 0.08, off: 'pad_above' },
    { dur: 0.12, off: 'pad_press', ease: 'in', end: 'padStick' },
    { dur: 0.17 },
    { dur: 0.15, main: 'raise', off: 'retract', rig: 0 },
    { dur: 0.2, main: 'stow', off: 'stow_off', end: 'showKit', redraw: true },
    { dur: MEDKIT_REDRAW_TIME, main: null, off: null, grip: 1, redraw: true },
];
const MEDKIT_RIG_KEYS = ['x', 'y', 'z', 'yaw', 'roll'];
function makeMedkitActionState() {
    return {
        active: false,
        kind: null,
        steps: null,
        idx: 0,
        t: 0,
        stepStarted: false,
        mainFrom: null,
        mainTo: null,
        offFrom: null,
        offTo: null,
        mix: 1,
        rig: { x: 0, y: 0, z: 0, yaw: 0, roll: 0 },
        fromRig: { x: 0, y: 0, z: 0, yaw: 0, roll: 0 },
        lidMode: 'closed',
        lid: 0,
        lidVel: 0,
        lidFrom: 0,
        wrapU: 0,
        healLeft: 0,
        healRate: 0,
    };
}
const medkitAction = makeMedkitActionState();
const medkitState = { cooldownLeft: 0 };
function medkitActionFor(mesh) {
    if (mesh === player) {
        if (isHolding('briefcase')) return briefcaseAction.active ? briefcaseAction : null;
        return medkitAction.active && isMedkitHeldNow() ? medkitAction : null;
    }
    const entry = findRemoteEntryByMesh(mesh);
    if (entry && entry.weaponKey === 'briefcase')
        return entry.briefcaseAction && entry.briefcaseAction.active ? entry.briefcaseAction : null;
    return entry && entry.medkitAction && entry.medkitAction.active && entry.weaponKey === 'medkit'
        ? entry.medkitAction
        : null;
}

function medkitFpRigFor(mesh) {
    if (mesh !== player || state.thirdPerson || !isMedkitHeldNow()) return null;
    const r = medkitAction.rig;
    return r.x || r.y || r.z || r.yaw || r.roll ? r : null;
}

function medkitPoseValue(name, k, fallback, st) {
    if (!name) return fallback;
    if (name === 'WRAP') {
        const u = Math.min(1, Math.max(0, st.wrapU));
        const pos = u * MEDKIT_WRAP_TURNS * 8;
        const i0 = Math.floor(pos) % 8,
            i1 = (i0 + 1) % 8,
            fr = pos - Math.floor(pos);
        const P = MEDKIT_HAND_POSES;
        const a = P['wrap_a' + i0][k] + (P['wrap_a' + i1][k] - P['wrap_a' + i0][k]) * fr;
        const b = P['wrap_b' + i0][k] + (P['wrap_b' + i1][k] - P['wrap_b' + i0][k]) * fr;
        return a + (b - a) * u;
    }
    return MEDKIT_HAND_POSES[name][k];
}

function getMedkitProps(mesh) {
    const d = mesh.userData;
    if (d.medkitProps) return d.medkitProps;
    const props = buildMedkitHandProps();
    d.gunAttachPoints[HAND_IDX_RIGHT].add(props.roll);

    props.roll.position.set(0, -0.075, 0.0);
    d.armElbows[HAND_IDX_LEFT].add(props.wrap);
    d.gunAttachPoints[HAND_IDX_RIGHT].add(props.pad);
    props.pad.position.set(0, -0.056, 0.0);
    d.medkitProps = props;
    return props;
}

function layoutMedkitWrap(mesh, props) {
    const d = mesh.userData;
    const L = d.lowerArmLen * (d.armStretch || 1);
    const n = props.rings.length;
    props.rings.forEach((ring, i) => {
        const f = 0.93 - (0.93 - 0.52) * (i / (n - 1));
        ring.position.set(0, -L * f, 0);
        ring.scale.set(0.06, L * 0.052, 0.06);
    });
}

function resetMedkitProps(mesh) {
    const d = mesh.userData;
    const props = d.medkitProps;
    if (!props) return;
    props.roll.visible = false;
    props.roll.scale.set(1, 1, 1);
    props.wrap.visible = false;
    props.rings.forEach((r) => {
        r.visible = false;
    });
    props.pad.visible = false;
    if (props.pad.parent !== d.gunAttachPoints[HAND_IDX_RIGHT]) {
        d.gunAttachPoints[HAND_IDX_RIGHT].add(props.pad);
    }
    props.pad.position.set(0, -0.056, 0.0);
    props.pad.quaternion.identity();
}

const MEDKIT_EVENTS = {
    lidLatch(st) {
        st.lidMode = 'hand';
        if (!st.sfx) gunAudio.playMechanicalSnap(true);
    },

    lidRelease(st) {
        st.lidMode = 'flap';
        st.lidVel = 3.2;
    },
    takeBandage(st, gd, mesh) {
        if (gd && gd.kitBandage) gd.kitBandage.visible = false;
        const p = getMedkitProps(mesh);
        p.roll.visible = true;
        p.roll.scale.set(1, 1, 1);
    },

    lidSlam(st) {
        st.lidMode = 'slam';
        st.lidVel = -2.0;
    },
    hideKit(st, gd, mesh) {
        const m = mesh.userData.heldGun;
        if (m && (m.userData.isMedkit || m.userData.isBriefcase)) m.visible = false;
    },
    showKit(st, gd, mesh) {
        const m = mesh.userData.heldGun;
        if (m && m.userData.isMedkit) m.visible = true;
        if (gd && gd.kitBandage) gd.kitBandage.visible = true;
        st.lidMode = 'closed';
        st.lid = 0;
        st.lidVel = 0;
    },
    wrapStart(st, gd, mesh) {
        const p = getMedkitProps(mesh);
        layoutMedkitWrap(mesh, p);
        p.wrap.visible = true;
        st.wrapU = 0;
    },
    wrapEnd(st, gd, mesh) {
        const p = getMedkitProps(mesh);
        p.roll.visible = false;
        st.wrapU = 1;
    },
    quickStart(st, gd, mesh) {
        const m = mesh.userData.heldGun;
        if (m && m.userData.isMedkit) m.visible = false;
        const p = getMedkitProps(mesh);
        p.pad.visible = true;
    },

    padStick(st, gd, mesh) {
        const d = mesh.userData;
        const p = getMedkitProps(mesh);
        const elbow = d.armElbows[HAND_IDX_LEFT];
        mesh.updateMatrixWorld(true);
        const L = d.lowerArmLen * (d.armStretch || 1);

        const inv = elbow.getWorldQuaternion(new THREE.Quaternion()).invert();
        const n = new THREE.Vector3(
            -Math.sin(mesh.rotation.y) * 0.57,
            0.82,
            -Math.cos(mesh.rotation.y) * 0.57
        ).applyQuaternion(inv); // padStick: 手前の上の面に貼る(HD.medkit.late と同じ向き)
        n.y = 0;
        if (n.lengthSq() < 1e-6) n.set(0, 0, 1);
        n.normalize();
        elbow.add(p.pad);
        p.pad.position.set(0, -L * 0.72, 0).addScaledVector(n, 0.056);
        p.pad.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
        if (!st.sfx) gunAudio.playMechanicalSnap(false);
    },
};

function stepMedkitLid(st, delta) {
    if (st.lidMode === 'flap') {
        const rest = 1.15,
            floor = 0.92;
        st.lidVel += (-(st.lid - rest) * 55 - st.lidVel * 3.0) * delta;
        st.lid += st.lidVel * delta;
        if (st.lid < floor) {
            st.lid = floor;
            st.lidVel = Math.abs(st.lidVel) * 0.55;
        }
        if (st.lid > 2.1) {
            st.lid = 2.1;
            st.lidVel = -Math.abs(st.lidVel) * 0.3;
        }
    } else if (st.lidMode === 'slam') {
        st.lidVel += (-st.lid * 160 - st.lidVel * 8) * delta;
        st.lid += st.lidVel * delta;
        if (st.lid < 0) {
            st.lid = 0;
            if (st.lidVel < -0.8 && !st.sfx) gunAudio.playMechanicalSnap(false);
            st.lidVel = Math.abs(st.lidVel) * 0.28;
            if (st.lidVel < 0.3) {
                st.lidVel = 0;
                st.lidMode = 'closed';
            }
        }
    } else if (st.lidMode === 'closed') {
        st.lid = 0;
        st.lidVel = 0;
    }
}

function beginMedkitAction(st, kind, pos) {
    st.active = true;

    // 動きの全部に合わせた1本の音なので、これが鳴る時は細かい合成音を出さない
    st.sfx =
        kind === 'briefcase' ? null : playSfx(kind === 'long' ? 'medkit_long' : 'medkit_short', pos ? { pos } : null);
    st.kind = kind;
    st.steps = kind === 'long' ? MEDKIT_LONG_STEPS : MEDKIT_QUICK_STEPS;
    st.idx = 0;
    st.t = 0;
    st.stepStarted = false;
    st.mainFrom = null;
    st.mainTo = null;
    st.offFrom = null;
    st.offTo = null;
    st.mix = 1;
    st.lidMode = 'closed';
    st.lid = 0;
    st.lidVel = 0;
    st.wrapU = 0;
}

function advanceMedkitAction(st, mesh, delta) {
    const model = mesh.userData.heldGun;
    const gd = model && (model.userData.isMedkit || model.userData.isBriefcase) ? model.userData : null;
    const step = st.steps[st.idx];
    if (!st.stepStarted) {
        st.stepStarted = true;
        st.mainFrom = st.mainTo;
        st.offFrom = st.offTo;
        if (step.main !== undefined) st.mainTo = step.main;
        if (step.off !== undefined) st.offTo = step.off;
        st.lidFrom = st.lid;
        for (const k of MEDKIT_RIG_KEYS) st.fromRig[k] = st.rig[k];
        if (step.start) MEDKIT_EVENTS[step.start](st, gd, mesh);
    }
    st.t += delta;
    const u = Math.min(1, st.t / step.dur);
    const e = step.ease === 'in' ? u * u * u : step.ease === 'out' ? 1 - (1 - u) * (1 - u) * (1 - u) : easeInOutQuad(u);
    st.mix = e;
    if (step.rig !== undefined) {
        for (const k of MEDKIT_RIG_KEYS) st.rig[k] = st.fromRig[k] + ((step.rig ? step.rig[k] : 0) - st.fromRig[k]) * e;
    }
    if (step.lid !== undefined && st.lidMode === 'hand') st.lid = st.lidFrom + (step.lid - st.lidFrom) * e;
    else stepMedkitLid(st, delta);
    if (step.during === 'wrap') {
        st.wrapU = u;
        const p = getMedkitProps(mesh);
        const n = p.rings.length;
        p.rings.forEach((r, i) => {
            r.visible = u >= (i + 0.6) / n;
        });

        const k = 1 - 0.45 * u;
        p.roll.scale.set(1, k, k);
    }
    if (gd) {
        gd.lidOpen = st.lid;
        applyMedkitTransforms(gd);
    }
    if (u >= 1) {
        if (step.end) MEDKIT_EVENTS[step.end](st, gd, mesh);
        const leftover = st.t - step.dur;
        st.idx++;
        st.t = 0;
        st.stepStarted = false;
        st.mix = 1;
        st.mainFrom = st.mainTo;
        st.offFrom = st.offTo;
        if (st.idx >= st.steps.length) {
            finishMedkitAction(st, mesh, true);
            return false;
        }
        if (leftover > 1e-6) return advanceMedkitAction(st, mesh, leftover);
    }
    return true;
}

function finishMedkitAction(st, mesh, completed) {
    if (st.sfx) {
        if (!completed) st.sfx.stop();
        st.sfx = null;
    }
    if (completed && mesh === player && st.healLeft > 0) {
        playSfx('heal');
        pvp.hp = Math.min(pvp.maxHp, pvp.hp + st.healLeft);
        updateHpUI();
    }
    st.active = false;
    st.kind = null;
    st.lidMode = 'closed';
    st.lid = 0;
    st.lidVel = 0;
    st.healLeft = 0;
    if (mesh && mesh.userData) {
        resetMedkitProps(mesh);
        dropBriefcaseCarry(mesh);
        const m = mesh.userData.heldGun;
        if (m && (m.userData.isMedkit || m.userData.isBriefcase)) {
            m.visible = true;
            m.userData.lidOpen = 0;
            applyMedkitTransforms(m.userData);
            if (m.userData.kitBandage) m.userData.kitBandage.visible = true;
        }
    }
}

function canUseMedkit() {
    if (!isMedkitHeldNow() || medkitAction.active) return false;
    if (equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement) return false;
    if (medkitState.cooldownLeft > 0) return false;
    return true;
}

function startLocalMedkit(kind) {
    if (!canUseMedkit()) return false;

    beginMedkitAction(medkitAction, kind);
    const total = kind === 'long' ? MEDKIT.longHeal : MEDKIT.quickHeal;
    const time = kind === 'long' ? MEDKIT.longDuration : MEDKIT.quickHealTime;
    medkitAction.healLeft = total;
    medkitAction.healRate = total / time;
    medkitState.cooldownLeft = MEDKIT.cooldown;
    broadcastFireEvent('medkit', { heal: kind === 'long' ? 1 : 2 });
    updateAmmoUI();
    return true;
}

function tryMedkitLongHeal() {
    return startLocalMedkit('long');
}

function tryMedkitQuickHeal() {
    return startLocalMedkit('quick');
}

function abortLocalMedkitAction() {
    if (!medkitAction.active) return;
    finishMedkitAction(medkitAction, player);
}

function updateMedkit(delta) {
    if (medkitState.cooldownLeft > 0) medkitState.cooldownLeft = Math.max(0, medkitState.cooldownLeft - delta);
    const st = medkitAction;
    const held = isMedkitHeldNow();
    if (st.active && (!held || pvp.isDown || equipAnim.state !== 'idle')) abortLocalMedkitAction();
    if (st.active) {
        advanceMedkitAction(st, player, delta);
    } else {
        const r = st.rig;
        if (r.x || r.y || r.z || r.yaw || r.roll) {
            const k = smoothK(delta, 12);
            for (const key of MEDKIT_RIG_KEYS) {
                r[key] -= r[key] * k;
                if (Math.abs(r[key]) < 0.0005) r[key] = 0;
            }
        }
    }
    setHealGlow(st.active && st.healLeft > 0 && !pvp.isDown);
    if (held) updateAmmoUI();
}

const healGlowEl = document.getElementById('heal-glow');
let healGlowOn = false;
function setHealGlow(on) {
    if (on === healGlowOn || !healGlowEl) return;
    healGlowOn = on;
    healGlowEl.classList.toggle('on', on);
}

function medkitSpeedMult() {
    return isMedkitHeldNow() ? MEDKIT.moveSpeedMult : 1.0;
}

function resetMedkitState() {
    abortLocalMedkitAction();
    setHealGlow(false);
    medkitState.cooldownLeft = 0;
}

function startRemoteMedkit(entry, gunData, kind) {
    if (!gunData || !gunData.isMedkit) return;
    const st = entry.medkitAction || (entry.medkitAction = makeMedkitActionState());
    if (st.active) finishMedkitAction(st, entry.mesh);
    beginMedkitAction(st, kind, entry.mesh.position);
}

function updateRemoteMedkitActions(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        if (!entry || !entry.medkitAction || !entry.medkitAction.active) continue;
        const model = entry.weaponModel;
        if (!model || !model.userData || !model.userData.isMedkit || entry.weaponKey !== 'medkit') {
            finishMedkitAction(entry.medkitAction, entry.mesh);
            continue;
        }
        advanceMedkitAction(entry.medkitAction, entry.mesh, delta);
    }
}

const BRIEFCASE = {
    firstCooldown: 5,
    refillCooldown: 45,
    maxRefills: 3,
    satchelFuse: 1.0,
    equipDuration: 0.6,
};

const BC = { width: 0.28, depth: 0.25, baseH: 0.072, lidH: 0.05, hingeZ: 0.125, corner: 0.006, bevel: 0.004 };

const BRIEFCASE_SCALE = 1.5;
const BC_STOW_YAW_EXTRA = 0.08;
const BRIEFCASE_SWAP_TIME = 0.34;
const BRIEFCASE_SWAP_LIFT = 0.02;
const BRIEFCASE_ADS_HOLD = 0.4;

const BC_POCKET = { x: 0.066, z: -0.004, w: 0.114, d: 0.196, sink: 0.022, h: 0.022 + BC.lidH - 0.008 };

const BRIEFCASE_GRIP_SIDE_POS = new THREE.Vector3(
    -((BC.width / 2) * BRIEFCASE_SCALE + 0.05),
    -0.085 * Math.cos(0.35),
    0.085 * Math.sin(0.35)
);

const BRIEFCASE_GRIP_BOTTOM_POS = new THREE.Vector3(0.0, 0.035, 0.13);
function briefcaseShape(w, d, c) {
    const s = new THREE.Shape();
    const hw = w / 2,
        hd = d / 2;
    s.moveTo(-hw + c, -hd);
    s.lineTo(hw - c, -hd);
    s.lineTo(hw, -hd + c);
    s.lineTo(hw, hd - c);
    s.lineTo(hw - c, hd);
    s.lineTo(-hw + c, hd);
    s.lineTo(-hw, hd - c);
    s.lineTo(-hw, -hd + c);
    s.closePath();
    return s;
}

function briefcaseSlab(w, d, h, mat, bevel, corner) {
    const geo = new THREE.ExtrudeGeometry(briefcaseShape(w - bevel * 2, d - bevel * 2, corner), {
        depth: Math.max(0.001, h - bevel * 2),
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 1,
        curveSegments: 1,
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, bevel, 0);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
}

function buildBriefcaseModel() {
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.62, flatShading: true });
    const seamMat = new THREE.MeshStandardMaterial({ color: 0x33363d, roughness: 0.6, flatShading: true });
    const partMat = new THREE.MeshStandardMaterial({ color: 0x4a505c, roughness: 0.5, flatShading: true });
    const foamMat = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.95 });
    const pocketMat = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.95 });
    const W = BC.width,
        D = BC.depth;
    const kit = new THREE.Group();

    kit.add(briefcaseSlab(W, D, BC.baseH, shellMat, BC.bevel, BC.corner));

    const seam = briefcaseSlab(W + 0.004, D + 0.004, 0.007, seamMat, 0.001, BC.corner);
    seam.position.y = BC.baseH - 0.006;
    kit.add(seam);

    const foam = briefcaseSlab(W - 0.03, D - 0.03, 0.004, foamMat, 0, BC.corner);
    foam.position.y = BC.baseH - 0.006;
    kit.add(foam);
    [1, -1].forEach((sx) => {
        const pocket = new THREE.Mesh(
            new THREE.BoxGeometry(BC_POCKET.w + 0.006, 0.002, BC_POCKET.d + 0.006),
            pocketMat
        );
        pocket.position.set(sx * BC_POCKET.x, BC.baseH - 0.0015, BC_POCKET.z);
        kit.add(pocket);
    });

    [-0.088, 0.088].forEach((x) => {
        const latch = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.03, 0.012), partMat);
        latch.position.set(x, BC.baseH - 0.004, -D / 2 - 0.004);
        kit.add(latch);
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.006), seamMat);
        tab.position.set(x, BC.baseH + 0.004, -D / 2 - 0.011);
        kit.add(tab);
    });
    [-0.048, 0.048].forEach((x) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.024, 0.024), partMat);
        post.position.set(x, BC.baseH - 0.026, -D / 2 - 0.01);
        kit.add(post);
    });
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.018, 0.016), partMat);
    grip.position.set(0, BC.baseH - 0.03, -D / 2 - 0.026);
    kit.add(grip);

    const lidGroup = new THREE.Group();
    lidGroup.position.set(0, BC.baseH, BC.hingeZ);
    kit.add(lidGroup);
    const lidBody = new THREE.Group();
    lidBody.position.set(0, 0, -BC.hingeZ);
    lidGroup.add(lidBody);
    lidBody.add(briefcaseSlab(W, D, BC.lidH, shellMat, BC.bevel, BC.corner));

    const lidFoam = briefcaseSlab(W - 0.03, D - 0.03, 0.004, foamMat, 0, BC.corner);
    lidFoam.position.y = 0.001;
    lidBody.add(lidFoam);

    kit.scale.setScalar(BRIEFCASE_SCALE);
    kit.position.copy(BRIEFCASE_GRIP_SIDE_POS);
    kit.rotation.x = -0.35;
    const wrapper = new THREE.Group();
    wrapper.add(kit);
    wrapper.userData = {
        isBriefcase: true,
        isThrowable: false,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        rightHanded: false,
        kitGroup: kit,
        lidGroup,
        minis: [null, null],
        trayItems: [null, null],
        gripSidePos: BRIEFCASE_GRIP_SIDE_POS,
        gripBottomPos: BRIEFCASE_GRIP_BOTTOM_POS,
        lidOpen: 0,
        gripSide: 1,
    };
    return applyPlasticFinish(wrapper);
}
