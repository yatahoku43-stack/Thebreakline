const SLIDE_ANIM_CONFIG = {
    poseSpeed: 12,
    hipAngle: 0.95,
    backHipAngle: -0.55,
    kneeBend: 0.6,
    armForward: 0.3,
    squatDrop: 0.24,
    lean: 0.16,
};

const CROUCH_ANIM_CONFIG = {
    poseSpeed: 10,
    hipAngle: 0.5,
    kneeBend: 0.95,
    walkHipAngle: 0.32,
    walkKneeBend: 0.6,
    squatDrop: 0.45,
    lean: 0.05,
    walkAnimScale: 0.6,
};

const AIM_POSE_CONFIG = {
    poseSpeed: 12,

    shoulderYaw: -0.75,
    shoulderAngle: -2.0,
    elbowYaw: -0.4333,
    elbowAngle: 0.825,
    wristYaw: 0.1375,
    wristAngle: 0.4125,

    offShoulderYaw: 0.9167,
    offShoulderAngle: -1.6417,
    offElbowYaw: 1.175,
    offElbowAngle: 0.7,
    offWristYaw: 0.1542,
    offWristAngle: -0.5875,
};

function isOneHandedModel(model) {
    return !!(model && model.userData && model.userData.oneHanded);
}

const HAND_IDX_RIGHT = 0;
const HAND_IDX_LEFT = 1;
function weaponHandIndex(model) {
    return model && model.userData && model.userData.rightHanded ? HAND_IDX_RIGHT : HAND_IDX_LEFT;
}

const ONE_HAND_OFFHAND_IDLE = {
    shoulderAngle: -0.28,
    shoulderYaw: 0.1,
    elbowAngle: 0.62,
    elbowYaw: 0.0,
    wristAngle: 0.12,
    wristYaw: 0.0,
};
const ONE_HAND_OFFHAND_IDLE_MIRROR = {
    shoulderAngle: ONE_HAND_OFFHAND_IDLE.shoulderAngle,
    shoulderYaw: -ONE_HAND_OFFHAND_IDLE.shoulderYaw,
    elbowAngle: ONE_HAND_OFFHAND_IDLE.elbowAngle,
    elbowYaw: -ONE_HAND_OFFHAND_IDLE.elbowYaw,
    wristAngle: ONE_HAND_OFFHAND_IDLE.wristAngle,
    wristYaw: -ONE_HAND_OFFHAND_IDLE.wristYaw,
};

const KATANA_OFFHAND_IDLE = {
    shoulderAngle: 0,
    shoulderYaw: 0,
    elbowAngle: 0,
    elbowYaw: 0,
    wristAngle: 0,
    wristYaw: 0,
};

function offHandIdlePoseFor(handIdx, katanaOverride) {
    if (katanaOverride) return KATANA_OFFHAND_IDLE;
    return handIdx === HAND_IDX_RIGHT ? ONE_HAND_OFFHAND_IDLE : ONE_HAND_OFFHAND_IDLE_MIRROR;
}

const AIM_GUN_ROTATION_X = -Math.PI / 2;

const RIFLE_AIM_POSE_CONFIG = {
    poseSpeed: 12,

    shoulderYaw: 0.63,
    shoulderAngle: -1.43,
    elbowYaw: 1.5,
    elbowAngle: 1.75,
    wristYaw: 0.15,
    wristAngle: 0.3,

    offShoulderYaw: 0.51,
    offShoulderAngle: -1.58,
    offElbowYaw: -1.44,
    offElbowAngle: 0.27,
    offWristYaw: -0.15,
    offWristAngle: 0.2,
};

const AR_AIM_POSE_CONFIG = {
    poseSpeed: 13,
    shoulderYaw: 0.6,
    shoulderAngle: -1.34,
    elbowYaw: 1.42,
    elbowAngle: 1.68,
    wristYaw: 0.17,
    wristAngle: 0.34,
    offShoulderYaw: 0.55,
    offShoulderAngle: -1.49,
    offElbowYaw: -1.3,
    offElbowAngle: 0.38,
    offWristYaw: -0.13,
    offWristAngle: 0.22,
};
const AR_DRAW_POSE_CONFIG = {
    shoulderYaw: 1.15,
    shoulderAngle: -0.85,
    elbowYaw: 0.42,
    elbowAngle: 1.58,
    wristYaw: 0.12,
    wristAngle: 0.27,
    offShoulderYaw: 1.18,
    offShoulderAngle: -1.06,
    offElbowYaw: 1.02,
    offElbowAngle: 0.28,
    offWristYaw: -0.13,
    offWristAngle: 0.22,
};

const KNIFE_AIM_POSE_CONFIG = {
    poseSpeed: 14,
    shoulderYaw: 0.3,
    shoulderAngle: -1.15,
    elbowYaw: 0.55,
    elbowAngle: 1.15,
    wristYaw: 0.05,
    wristAngle: -0.1,

    offShoulderYaw: 0.1,
    offShoulderAngle: -0.35,
    offElbowYaw: -0.1,
    offElbowAngle: 0.55,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};
const KNIFE_DRAW_POSE_CONFIG = {
    shoulderYaw: 0.1,
    shoulderAngle: -0.25,
    elbowYaw: 0.1,
    elbowAngle: 0.25,
    wristYaw: 0.0,
    wristAngle: 0.0,
    offShoulderYaw: 0.05,
    offShoulderAngle: -0.1,
    offElbowYaw: 0.0,
    offElbowAngle: 0.15,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};

const KNIFE_SWING_KEYFRAMES = [
    { p: 0.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0 },
    { p: 0.3, sAng: -0.55, sYaw: -0.35, eAng: 0.3, wAng: -0.2 },
    { p: 0.6, sAng: 0.85, sYaw: 0.55, eAng: -0.55, wAng: 0.25 },
    { p: 1.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0 },
];

function smoothK(delta, speed) {
    const k60 = Math.min(1, speed / 60);
    if (k60 >= 1) return 1;
    return 1 - Math.pow(1 - k60, Math.min(delta, 0.25) * 60);
}

function poseMixEase(x) {
    x = Math.min(1, Math.max(0, x));
    return x * x * x * (x * (x * 6 - 15) + 10);
}

function dampAngle(current, target, delta, speed) {
    let diff = target - current;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    return current + diff * smoothK(delta, speed);
}
const BODY_TURN_SPEED = 16;

function pchipTangents(keys, field) {
    const n = keys.length;
    const d = new Array(n - 1),
        h = new Array(n - 1);
    for (let i = 0; i < n - 1; i++) {
        h[i] = keys[i + 1].p - keys[i].p;
        d[i] = h[i] > 0 ? (keys[i + 1][field] - keys[i][field]) / h[i] : 0;
    }
    const m = new Array(n).fill(0);
    if (n === 2) {
        m[0] = m[1] = d[0];
        return m;
    }
    for (let i = 1; i < n - 1; i++) {
        if (d[i - 1] * d[i] <= 0) {
            m[i] = 0;
        } else {
            const w1 = 2 * h[i] + h[i - 1],
                w2 = h[i] + 2 * h[i - 1];
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
        }
    }

    const endSlope = (h0, h1, d0, d1) => {
        let v = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
        if (v * d0 <= 0) v = 0;
        else if (d0 * d1 <= 0 && Math.abs(v) > 3 * Math.abs(d0)) v = 3 * d0;
        return v;
    };
    m[0] = endSlope(h[0], h[1], d[0], d[1]);
    m[n - 1] = endSlope(h[n - 2], h[n - 3], d[n - 2], d[n - 3]);
    if (keys._flatEnds) {
        m[0] = 0;
        m[n - 1] = 0;
    }
    return m;
}
function sampleKeysPchip(keys, fields, p) {
    const n = keys.length;
    if (p <= keys[0].p) {
        const o = {};
        for (const f of fields) o[f] = keys[0][f];
        return o;
    }
    if (p >= keys[n - 1].p) {
        const o = {};
        for (const f of fields) o[f] = keys[n - 1][f];
        return o;
    }
    if (!keys._tan) keys._tan = {};
    let i = 0;
    while (i < n - 2 && p > keys[i + 1].p) i++;
    const h = keys[i + 1].p - keys[i].p;
    const t = h > 0 ? (p - keys[i].p) / h : 0;
    const t2 = t * t,
        t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1,
        h10 = t3 - 2 * t2 + t,
        h01 = -2 * t3 + 3 * t2,
        h11 = t3 - t2;
    const out = {};
    for (const f of fields) {
        if (!keys._tan[f]) keys._tan[f] = pchipTangents(keys, f);
        const m = keys._tan[f];
        out[f] = h00 * keys[i][f] + h10 * h * m[i] + h01 * keys[i + 1][f] + h11 * h * m[i + 1];
    }
    return out;
}

const KNIFE_DRAW_TOSS = {
    total: 0.6,
    releaseP: 0.2,
    catchP: 0.8,
    peakHeight: 0.55,
    forwardDist: 0.1,
    spins: 1.0,
    apexU: 0.44,
    catchBlendP: 0.06,
};

const KNIFE_TOSS_ARM_KEYS = [
    { p: 0.0, sAng: 1.1, sYaw: 0.1, eAng: -0.6, wAng: 0.4 },
    { p: 0.2, sAng: -0.55, sYaw: 0.15, eAng: -0.35, wAng: -0.5 },
    { p: 0.52, sAng: -0.3, sYaw: 0.1, eAng: -0.1, wAng: -0.25 },
    { p: 0.8, sAng: 0.1, sYaw: 0.05, eAng: 0.05, wAng: 0.05 },
    { p: 1.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0 },
];
function sampleKnifeTossArm(p) {
    return sampleKeysPchip(KNIFE_TOSS_ARM_KEYS, ['sAng', 'sYaw', 'eAng', 'wAng'], p);
}

function knifeSmootherStep(x) {
    x = Math.min(1, Math.max(0, x));
    return x * x * x * (x * (x * 6 - 15) + 10);
}

function knifeSpinEase(x) {
    x = Math.min(1, Math.max(0, x));
    return 0.5 * x + 0.5 * (x * x * (3 - 2 * x));
}
function sampleKnifeTossFlight(p) {
    const T = KNIFE_DRAW_TOSS;
    const u = Math.min(1, Math.max(0, (p - T.releaseP) / (T.catchP - T.releaseP)));

    const apexU = T.apexU;
    let h;
    if (u < apexU) {
        const x = u / apexU;
        h = 1 - (1 - x) * (1 - x);
    } else {
        const x = (u - apexU) / (1 - apexU);
        h = 1 - x * x;
    }
    return {
        up: T.peakHeight * h,
        fwd: T.forwardDist * knifeSmootherStep(u),
        spin: T.spins * Math.PI * 2 * knifeSpinEase(u),
    };
}

function sampleKnifeSwing(p) {
    return sampleKeysPchip(KNIFE_SWING_KEYFRAMES, ['sAng', 'sYaw', 'eAng', 'wAng'], p);
}

const SICKLE_AIM_POSE_CONFIG = {
    poseSpeed: 13,
    shoulderAngle: -0.906,
    shoulderYaw: 0.295,
    elbowAngle: 1.226,
    elbowYaw: 1.754,
    wristAngle: -0.015,
    wristYaw: 0.153,
    offShoulderAngle: -0.975,
    offShoulderYaw: -0.501,
    offElbowAngle: 1.076,
    offElbowYaw: -1.584,
    offWristAngle: 0.998,
    offWristYaw: 0.029,
};

const SICKLE_DRAW_POSE_CONFIG = Object.assign({}, SICKLE_AIM_POSE_CONFIG);

const SICKLE_DRAW_RIG = { y: -0.3, z: -0.06, roll: 0.18 };

const SICKLE_FP_RIG = { y: 0.22, z: 0.02 };
const SICKLE_FP_TWIST = 0.4;

// 構え(0)から、柄を前へ突き出した姿勢(1)までの両腕の関節。持つ手・添える手が柄から離れないように計算で求めた値
//   [肩pitch, 肩yaw, 肘pitch, 肘yaw, 手首pitch, 手首yaw](持つ手) + 同じ並び(添える手)
const SICKLE_REACH = [
    [-0.906, 0.295, 1.226, 1.754, -0.015, 0.153, -0.975, -0.501, 1.076, -1.584, 0.998, 0.029],
    [-0.427, 0.38, 1.714, 1.991, -0.548, -0.103, -0.994, -0.334, 0.927, -1.766, 1.093, -0.009],
    [0.577, 1.221, 1.733, 1.45, -0.347, -1.019, -1.074, -0.2, 0.714, -1.929, 1.1, -0.071],
    [0.722, 1.127, 1.778, 1.814, -0.725, 0.278, -1.249, 0.121, 0.57, -1.83, 0.077, -0.062],
    [0.678, 0.75, 1.642, 1.702, -0.052, 1.15, -1.22, 0.232, 0.713, -1.911, -0.043, 0.219],
];
// 刃の向き(柄のまわりの回転): 左へ薙ぐ時 / 右へ薙ぐ時
const SICKLE_BLADE_L = -2.374,
    SICKLE_BLADE_R = 1.326;
// yaw=腕ごとの向き(正が左) reach=柄を突き出す量 spin=刃の向き y,z=腕ごとの上下と前後 roll=傾き
//   時刻は当たり判定(MELEE_SWEEP_CONFIG.sickle の arcs)と同じ。1:右から左 2:左から右 3:右から左へ大きく
const SICKLE_REAP_KEYS = (() => {
    const K = (L, a) => a.map((q) => ({ p: q[0], yaw: q[1], reach: q[2], spin: L, y: q[3], z: q[4], roll: q[5] }));
    const one = [
        [0, -0.35, 0.5, 0.02, 0, 0],
        [0.28, -1.12, 1, 0.09, -0.05, 0.1],
        [0.42, -0.25, 1, 0.03, 0.05, 0],
        [0.54, 0.95, 1, -0.03, 0.05, -0.08],
        [0.68, 1.3, 1, -0.05, 0, -0.1],
        [1, 1.12, 0.85, -0.02, 0, -0.05],
    ];
    const big = [
        [0, -0.45, 0.5, 0.04, 0, 0],
        [0.28, -1.45, 1, 0.2, -0.1, 0.22],
        [0.42, -0.35, 1, 0.08, 0.08, 0.05],
        [0.54, 1.15, 1, -0.08, 0.1, -0.16],
        [0.68, 1.62, 1, -0.13, 0.02, -0.22],
        [1, 1.3, 0.85, -0.05, 0, -0.1],
    ];
    return [
        K(SICKLE_BLADE_L, one),
        K(
            SICKLE_BLADE_R,
            one.map((q) => [q[0], -q[1], q[2], q[3], q[4], -q[5]])
        ),
        K(SICKLE_BLADE_L, big),
    ];
})();
const SICKLE_REAP_FIELDS = ['yaw', 'reach', 'spin', 'y', 'z', 'roll'];
const SICKLE_REAP_JOIN = 0.24; // 振り始めのこの割合で、今の姿勢(前の振りの終わり)から滑らかにつなぐ
const SICKLE_REAP_BACK = 9; // 振り終わってから構えへ戻る速さ
function sickleReapOf(mesh) {
    const d = mesh.userData;
    return d._reap || (d._reap = { cur: [0, 0, 0, 0, 0, 0], from: null, p: 1 });
}
function stepSickleReap(mesh, sk, delta, anim, running) {
    const st = sickleReapOf(mesh),
        c = st.cur;
    if (sk && sk.swinging) {
        if (!st.from || sk.progress < st.p) st.from = c.slice();
        st.p = sk.progress;
        const T = sampleKeysPchip(
                SICKLE_REAP_KEYS[Math.max(0, Math.min(2, sk.stage))],
                SICKLE_REAP_FIELDS,
                sk.progress
            ),
            u = Math.min(1, sk.progress / SICKLE_REAP_JOIN),
            k = u * u * (3 - 2 * u);
        for (let i = 0; i < 6; i++) c[i] = st.from[i] + (T[SICKLE_REAP_FIELDS[i]] - st.from[i]) * k;
    } else {
        st.from = null;
        st.p = 1;
        const k = smoothK(delta, running ? SICKLE_REAP_BACK * 2 : SICKLE_REAP_BACK);
        for (let i = 0; i < 6; i++) {
            c[i] -= c[i] * k;
            if (Math.abs(c[i]) < 0.004) c[i] = 0;
        }
    }
    let spin = c[2];
    if (anim && anim.state === 'draw') {
        c.fill(0);
        const q = 1 - anim.blend;
        spin = -Math.PI * 2 * Math.pow(q, 1.2);
    } // 取り出し: 手の中で柄を1回転させて握る
    const g = mesh.userData.heldGun && mesh.userData.heldGun.userData.sickleGroup;
    if (g) g.rotation.x = spin;
    return c[1] > 0 ? c : null;
}
function sampleSickleReach(r) {
    const T = SICKLE_REACH,
        f = Math.max(0, Math.min(1, r)) * (T.length - 1),
        i = Math.min(T.length - 2, Math.floor(f)),
        u = f - i,
        a = T[i],
        b = T[i + 1];
    return a.map((v, k) => v + (b[k] - v) * u);
}

const SICKLE_BODY_TWIST_KEYFRAMES = [
    [
        { p: 0.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
        { p: 0.28, twist: -0.48, lean: -0.04, roll: 0.08, drop: 0.05 },
        { p: 0.42, twist: -0.1, lean: 0.06, roll: 0.02, drop: 0.07 },
        { p: 0.54, twist: 0.45, lean: 0.12, roll: -0.08, drop: 0.04 },
        { p: 0.68, twist: 0.62, lean: 0.08, roll: -0.1, drop: 0.02 },
        { p: 1.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
    ],
    [
        { p: 0.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
        { p: 0.28, twist: 0.48, lean: -0.04, roll: -0.08, drop: 0.05 },
        { p: 0.42, twist: 0.1, lean: 0.06, roll: -0.02, drop: 0.07 },
        { p: 0.54, twist: -0.45, lean: 0.12, roll: 0.08, drop: 0.04 },
        { p: 0.68, twist: -0.62, lean: 0.08, roll: 0.1, drop: 0.02 },
        { p: 1.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
    ],
    [
        { p: 0.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
        { p: 0.28, twist: -0.62, lean: -0.06, roll: 0.1, drop: 0.08 },
        { p: 0.42, twist: -0.12, lean: 0.08, roll: 0.02, drop: 0.1 },
        { p: 0.54, twist: 0.58, lean: 0.14, roll: -0.1, drop: 0.05 },
        { p: 0.68, twist: 0.78, lean: 0.1, roll: -0.12, drop: 0.02 },
        { p: 1.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
    ],
];
function sampleSickleBodyTwist(stage, p) {
    const K = SICKLE_BODY_TWIST_KEYFRAMES[Math.max(0, Math.min(2, stage))];
    return sampleKeysPchip(K, ['twist', 'lean', 'roll', 'drop'], p);
}

const SICKLE_DASH_BODY_CONFIG = {
    lean: 0.3,
    bobHeight: 0.05,
    bobSpeed: 11,
    rollAmount: 0.06,
};

const KATANA_AIM_POSE_CONFIG = {
    poseSpeed: 14,

    shoulderYaw: 0.1,
    shoulderAngle: -1.25,
    elbowYaw: 0.0,
    elbowAngle: 0.0,
    wristYaw: 0.0,
    wristAngle: -0.12,

    offShoulderYaw: -0.1,
    offShoulderAngle: -0.35,
    offElbowYaw: 0.1,
    offElbowAngle: 0.55,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};

const KATANA_TP_AIM_POSE_CONFIG = {
    poseSpeed: 14,
    shoulderYaw: 0.0,
    shoulderAngle: -0.6,
    elbowYaw: 0.0,
    elbowAngle: 0.0,
    wristYaw: 0.0,
    wristAngle: 0.0,
    offShoulderYaw: 0.0,
    offShoulderAngle: 0.0,
    offElbowYaw: 0.0,
    offElbowAngle: 0.0,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};

const KATANA_DRAW_POSE_CONFIG = {
    shoulderYaw: 0.0,
    shoulderAngle: 0.0,
    elbowYaw: 0.0,
    elbowAngle: 0.0,
    wristYaw: 0.0,
    wristAngle: 0.0,
    offShoulderYaw: 0.0,
    offShoulderAngle: 0.0,
    offElbowYaw: 0.0,
    offElbowAngle: 0.0,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};

const KATANA_IDLE_BLADE = { bPitch: -1.1, bRoll: 0.12 };

const KATANA_HAND_BASE = { kx: 0.13, ky: 0.26 };

const KATANA_TP_ARM_GAIN = { yaw: 2.4, pitch: 2.2 };

const KATANA_PARRY_BLADE = { bPitch: -1.55, bRoll: -1.57 };

const KATANA_PARRY_ARM = { kx: 0.1, ky: 0.34, sAng: -0.14, eAng: -0.1, wAng: -0.2 };

const KATANA_SWING_KEYFRAMES = [
    [
        { p: 0.0, kx: 0.0, ky: 0.0, sAng: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0, bPitch: -1.1, bRoll: 0.12 },
        { p: 0.34, kx: -0.18, ky: 0.28, sAng: -0.1, eAng: 0.14, wAng: -0.1, wRoll: -0.15, bPitch: -1.05, bRoll: 0.75 },
        { p: 0.52, kx: 0.16, ky: -0.02, sAng: 0.02, eAng: 0.02, wAng: 0.04, wRoll: 0.05, bPitch: -1.05, bRoll: -0.9 },
        { p: 0.72, kx: 0.22, ky: -0.13, sAng: 0.06, eAng: -0.03, wAng: 0.09, wRoll: 0.09, bPitch: -1.05, bRoll: -2.05 },
        { p: 1.0, kx: 0.0, ky: 0.0, sAng: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0, bPitch: -1.1, bRoll: 0.12 },
    ],
    [
        { p: 0.0, kx: 0.0, ky: 0.0, sAng: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0, bPitch: -1.1, bRoll: 0.12 },
        { p: 0.34, kx: 0.3, ky: 0.08, sAng: -0.06, eAng: 0.12, wAng: 0.1, wRoll: 0.15, bPitch: -1.05, bRoll: -1.45 },
        { p: 0.52, kx: -0.1, ky: 0.04, sAng: 0.0, eAng: 0.0, wAng: -0.04, wRoll: -0.05, bPitch: -1.05, bRoll: 0.05 },
        {
            p: 0.72,
            kx: -0.21,
            ky: 0.03,
            sAng: 0.01,
            eAng: -0.04,
            wAng: -0.09,
            wRoll: -0.09,
            bPitch: -1.05,
            bRoll: 1.45,
        },
        { p: 1.0, kx: 0.0, ky: 0.0, sAng: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0, bPitch: -1.1, bRoll: 0.12 },
    ],
    [
        { p: 0.0, kx: 0.0, ky: 0.0, sAng: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0, bPitch: -1.1, bRoll: 0.12 },
        { p: 0.34, kx: -0.18, ky: -0.14, sAng: 0.1, eAng: 0.14, wAng: 0.1, wRoll: 0.15, bPitch: -1.05, bRoll: 2.3 },
        { p: 0.52, kx: 0.14, ky: 0.12, sAng: -0.04, eAng: 0.0, wAng: -0.04, wRoll: -0.05, bPitch: -1.05, bRoll: 0.3 },
        {
            p: 0.72,
            kx: 0.21,
            ky: 0.22,
            sAng: -0.08,
            eAng: -0.05,
            wAng: -0.09,
            wRoll: -0.09,
            bPitch: -1.05,
            bRoll: -1.2,
        },
        { p: 1.0, kx: 0.0, ky: 0.0, sAng: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0, bPitch: -1.1, bRoll: 0.12 },
    ],
    [
        { p: 0.0, kx: 0.0, ky: 0.0, sAng: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0, bPitch: -1.1, bRoll: 0.12 },
        { p: 0.34, kx: 0.28, ky: 0.32, sAng: -0.12, eAng: 0.16, wAng: 0.12, wRoll: 0.18, bPitch: -1.05, bRoll: -0.75 },
        { p: 0.52, kx: -0.12, ky: -0.04, sAng: 0.04, eAng: 0.02, wAng: -0.04, wRoll: -0.05, bPitch: -1.05, bRoll: 0.9 },
        {
            p: 0.72,
            kx: -0.19,
            ky: -0.15,
            sAng: 0.08,
            eAng: -0.04,
            wAng: -0.09,
            wRoll: -0.09,
            bPitch: -1.05,
            bRoll: 2.05,
        },
        { p: 1.0, kx: 0.0, ky: 0.0, sAng: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0, bPitch: -1.1, bRoll: 0.12 },
    ],
];
KATANA_SWING_KEYFRAMES.forEach((k) => {
    k._flatEnds = true;
});
const KATANA_SWING_FIELDS = ['kx', 'ky', 'sAng', 'eAng', 'wAng', 'wRoll', 'bPitch', 'bRoll'];

function katanaTimeWarp(p) {
    return p;
}
function sampleKatanaSwing(stage, p) {
    const K = KATANA_SWING_KEYFRAMES[Math.max(0, Math.min(KATANA_SWING_KEYFRAMES.length - 1, stage))];
    return sampleKeysPchip(K, KATANA_SWING_FIELDS, katanaTimeWarp(p));
}

const KATANA_BODY_TWIST_KEYFRAMES = [
    [
        { p: 0.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
        { p: 0.3, twist: -0.059, lean: -0.028, roll: 0.05, drop: 0.05 },
        { p: 0.6, twist: 0.054, lean: 0.077, roll: -0.061, drop: 0.02 },
        { p: 0.82, twist: 0.064, lean: 0.05, roll: -0.072, drop: 0.0 },
        { p: 1.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
    ],
    [
        { p: 0.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
        { p: 0.3, twist: 0.064, lean: 0.011, roll: -0.039, drop: 0.03 },
        { p: 0.6, twist: -0.059, lean: 0.044, roll: 0.055, drop: 0.01 },
        { p: 0.82, twist: -0.072, lean: 0.028, roll: 0.072, drop: 0.0 },
        { p: 1.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
    ],
    [
        { p: 0.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
        { p: 0.3, twist: -0.05, lean: 0.094, roll: 0.039, drop: 0.12 },
        { p: 0.6, twist: 0.047, lean: -0.088, roll: -0.05, drop: -0.05 },
        { p: 0.82, twist: 0.059, lean: -0.061, roll: -0.066, drop: -0.02 },
        { p: 1.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
    ],
    [
        { p: 0.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
        { p: 0.3, twist: 0.059, lean: -0.11, roll: -0.055, drop: 0.09 },
        { p: 0.6, twist: -0.057, lean: 0.143, roll: 0.061, drop: -0.05 },
        { p: 0.82, twist: -0.072, lean: 0.11, roll: 0.077, drop: -0.015 },
        { p: 1.0, twist: 0.0, lean: 0.0, roll: 0.0, drop: 0.0 },
    ],
];
KATANA_BODY_TWIST_KEYFRAMES.forEach((k) => {
    k._flatEnds = true;
});
function sampleKatanaBodyTwist(stage, p) {
    const K = KATANA_BODY_TWIST_KEYFRAMES[Math.max(0, Math.min(KATANA_BODY_TWIST_KEYFRAMES.length - 1, stage))];
    return sampleKeysPchip(K, ['twist', 'lean', 'roll', 'drop'], katanaTimeWarp(p));
}

const FIST_AIM_POSE_CONFIG = {
    poseSpeed: 18,

    shoulderYaw: 0.3,
    shoulderAngle: -0.55,
    elbowYaw: 0.2,
    elbowAngle: -2.0,
    wristYaw: 0.0,
    wristAngle: 0.2,

    offShoulderYaw: -0.3,
    offShoulderAngle: -0.62,
    offElbowYaw: -0.2,
    offElbowAngle: -1.95,
    offWristYaw: 0.0,
    offWristAngle: 0.2,
};

const FIST_DRAW_POSE_CONFIG = {
    shoulderYaw: 0.0,
    shoulderAngle: 0.0,
    elbowYaw: 0.0,
    elbowAngle: 0.0,
    wristYaw: 0.0,
    wristAngle: 0.0,
    offShoulderYaw: 0.0,
    offShoulderAngle: 0.0,
    offElbowYaw: 0.0,
    offElbowAngle: 0.0,
    offWristYaw: 0.0,
    offWristAngle: 0.0,
};

const FIST_PUNCH_KEYFRAMES = [
    { p: 0.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0 },
    { p: 0.14, sAng: 0.12, sYaw: -0.06, eAng: -0.24, wAng: 0.04 },
    { p: 0.3, sAng: -0.52, sYaw: 0.02, eAng: 1.05, wAng: -0.05 },
    { p: 0.46, sAng: -1.02, sYaw: 0.06, eAng: 2.0, wAng: -0.2 },
    { p: 0.6, sAng: -0.94, sYaw: 0.05, eAng: 1.88, wAng: -0.18 },
    { p: 1.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0 },
];
function sampleFistPunch(p) {
    return sampleKeysPchip(FIST_PUNCH_KEYFRAMES, ['sAng', 'sYaw', 'eAng', 'wAng'], p);
}

const FIST_BODY_TWIST_KEYFRAMES = [
    { p: 0.0, twist: 0.0 },
    { p: 0.14, twist: -0.16 },
    { p: 0.46, twist: 0.22 },
    { p: 0.6, twist: 0.2 },
    { p: 1.0, twist: 0.0 },
];
function sampleFistBodyTwist(p) {
    return sampleKeysPchip(FIST_BODY_TWIST_KEYFRAMES, ['twist'], p);
}

const FIST_INSPECT_IDLE_TIME = 5.0;
const FIST_INSPECT_PHASES = [
    { name: 'r_lift', dur: 0.35 },
    { name: 'r_brush', dur: 0.9 },
    { name: 'r_down', dur: 0.3 },
    { name: 'l_lift', dur: 0.35 },
    { name: 'l_brush', dur: 0.9 },
    { name: 'l_down', dur: 0.3 },
];

const FIST_INSPECT_HAND_UP = {
    shoulderYaw: 0.7967,
    shoulderAngle: -1.3399,
    elbowYaw: 0.5123,
    elbowAngle: -0.852,
    wristYaw: 0.0,
    wristAngle: 0.2326,
};

const FIST_INSPECT_BRUSHER_REACH_NEAR = {
    shoulderYaw: -0.3657,
    shoulderAngle: -0.7751,
    elbowYaw: -0.527,
    elbowAngle: -1.952,
    wristYaw: 0.0,
    wristAngle: -0.0215,
};
const FIST_INSPECT_BRUSHER_REACH_MID = {
    shoulderYaw: -0.3189,
    shoulderAngle: -0.8363,
    elbowYaw: -0.4868,
    elbowAngle: -1.8067,
    wristYaw: 0.0,
    wristAngle: 0.0227,
};
const FIST_INSPECT_BRUSHER_REACH_FAR = {
    shoulderYaw: -0.2886,
    shoulderAngle: -0.9156,
    elbowYaw: -0.4556,
    elbowAngle: -1.6347,
    wristYaw: 0.0,
    wristAngle: 0.0696,
};
const FIST_INSPECT_BRUSH_CYCLES = 2;

function fistInspectRestPose(isOff) {
    const c = FIST_AIM_POSE_CONFIG;
    return isOff
        ? {
              shoulderAngle: c.offShoulderAngle,
              shoulderYaw: c.offShoulderYaw,
              elbowAngle: c.offElbowAngle,
              elbowYaw: c.offElbowYaw,
              wristAngle: c.offWristAngle,
              wristYaw: c.offWristYaw,
          }
        : {
              shoulderAngle: c.shoulderAngle,
              shoulderYaw: c.shoulderYaw,
              elbowAngle: c.elbowAngle,
              elbowYaw: c.elbowYaw,
              wristAngle: c.wristAngle,
              wristYaw: c.wristYaw,
          };
}

function fistInspectRaisedPose(mix, mirror) {
    const U = FIST_INSPECT_HAND_UP,
        rest = fistInspectRestPose(mirror);
    const yawSign = mirror ? -1 : 1;
    return {
        shoulderAngle: rest.shoulderAngle + (U.shoulderAngle - rest.shoulderAngle) * mix,
        shoulderYaw: rest.shoulderYaw + (U.shoulderYaw * yawSign - rest.shoulderYaw) * mix,
        elbowAngle: rest.elbowAngle + (U.elbowAngle - rest.elbowAngle) * mix,
        elbowYaw: rest.elbowYaw + (U.elbowYaw * yawSign - rest.elbowYaw) * mix,
        wristAngle: rest.wristAngle + (U.wristAngle - rest.wristAngle) * mix,
        wristYaw: rest.wristYaw + (U.wristYaw * yawSign - rest.wristYaw) * mix,
    };
}

function fistInspectBrusherPose(mix, mirror) {
    const U = FIST_INSPECT_BRUSHER_REACH_MID,
        rest = fistInspectRestPose(mirror);
    const yawSign = mirror ? 1 : -1;
    return {
        shoulderAngle: rest.shoulderAngle + (U.shoulderAngle - rest.shoulderAngle) * mix,
        shoulderYaw: rest.shoulderYaw + (U.shoulderYaw * yawSign - rest.shoulderYaw) * mix,
        elbowAngle: rest.elbowAngle + (U.elbowAngle - rest.elbowAngle) * mix,
        elbowYaw: rest.elbowYaw + (U.elbowYaw * yawSign - rest.elbowYaw) * mix,
        wristAngle: rest.wristAngle + (U.wristAngle - rest.wristAngle) * mix,
        wristYaw: rest.wristYaw + (U.wristYaw * yawSign - rest.wristYaw) * mix,
    };
}

function fistInspectBrushWave(p) {
    return Math.sin(p * Math.PI * 2 * FIST_INSPECT_BRUSH_CYCLES);
}

function fistInspectBrusherSweepPose(sweep, mirror) {
    const yawSign = mirror ? 1 : -1;
    const N = FIST_INSPECT_BRUSHER_REACH_NEAR,
        M = FIST_INSPECT_BRUSHER_REACH_MID,
        F = FIST_INSPECT_BRUSHER_REACH_FAR;

    const a = sweep < 0 ? N : M;
    const b = sweep < 0 ? M : F;
    const t = sweep < 0 ? sweep + 1 : sweep;
    return {
        shoulderAngle: a.shoulderAngle + (b.shoulderAngle - a.shoulderAngle) * t,
        shoulderYaw: (a.shoulderYaw + (b.shoulderYaw - a.shoulderYaw) * t) * yawSign,
        elbowAngle: a.elbowAngle + (b.elbowAngle - a.elbowAngle) * t,
        elbowYaw: (a.elbowYaw + (b.elbowYaw - a.elbowYaw) * t) * yawSign,
        wristAngle: a.wristAngle + (b.wristAngle - a.wristAngle) * t,
        wristYaw: (a.wristYaw + (b.wristYaw - a.wristYaw) * t) * yawSign,
    };
}

function fistInspectHandPoseFor(phase, progress, mirror) {
    const isRPhase = phase === 'r_lift' || phase === 'r_brush' || phase === 'r_down';
    const isLPhase = phase === 'l_lift' || phase === 'l_brush' || phase === 'l_down';

    const isRaisedArm = (isRPhase && !mirror) || (isLPhase && mirror);

    const isBrusherArm = (isRPhase && mirror) || (isLPhase && !mirror);
    if (!isRaisedArm && !isBrusherArm) return fistInspectRestPose(mirror);
    switch (phase) {
        case 'r_lift':
        case 'l_lift': {
            const mix = easeInOutQuad(progress);
            return isRaisedArm ? fistInspectRaisedPose(mix, mirror) : fistInspectBrusherPose(mix, mirror);
        }
        case 'r_brush':
        case 'l_brush': {
            if (isRaisedArm) return fistInspectRaisedPose(1, mirror);
            const sweep = fistInspectBrushWave(progress);
            return fistInspectBrusherSweepPose(sweep, mirror);
        }
        case 'r_down':
        case 'l_down': {
            const mix = 1 - easeInOutQuad(progress);
            return isRaisedArm ? fistInspectRaisedPose(mix, mirror) : fistInspectBrusherPose(mix, mirror);
        }
        default:
            return fistInspectRestPose(mirror);
    }
}

// 走りの持ち方。走り出したらすぐ(RUN_POSE_DELAY)切り替える。武器の種類で3通り:
// ・セカンダリ(拳銃など): 片手で持って銃口を上に向け、空いた手は脚と逆に振る
// ・プライマリ(ARなど): 胸の前で両手で斜めに抱える。銃口は左上。右手でグリップ、左手で銃身
// ・ダガー: 構えたまま、両腕を脚と逆に振る
// 値は左手持ち(既定)用。右手持ちの武器はヨーだけ反転して使う(mirrorYawPose)。
// 腕の角度は射撃場の自機で、手の位置と銃の向きを数値で合わせて決めた。

// セカンダリ。持つ手は肩の高さ・肩のほぼ真上(頭と重ならない位置)、0.24前。
// 前腕はほぼ縦で、肘は手の0.22下(位置の誤差0.0002、向きの誤差0.2°)。
const RUN_CARRY_POSE = {
    poseSpeed: 12,

    shoulderYaw: 0.089,
    shoulderAngle: -0.706,
    elbowYaw: 0.016,
    elbowAngle: -2.531,
    wristYaw: 0.103,
    wristAngle: 1.991,

    offShoulderYaw: 0.1,
    offShoulderAngle: -0.25,
    offElbowYaw: 0.0,
    offElbowAngle: -1.25,
    offWristYaw: 0.0,
    offWristAngle: 0.1,
};
const RUN_CARRY_POSE_MIRROR = mirrorYawPose(RUN_CARRY_POSE);
// セカンダリの銃口の上向きの角度(水平から、ラジアン)。1.25で約72°
const RUN_CARRY_GUN_PITCH = 1.25;

// プライマリ。胸の前で斜めに抱える。銃の向きは左へ1.30・上へ0.60(前から見ると、縦から左へ約55°傾く)。
// 右手(グリップ)はベルトの少し上・体の中心のやや右(-0.06, -0.31, 0.18。胸の前面から2cm)、
// 左手はそこから銃の向きへ0.18先の銃身。肘は胴体にめり込まない位置。左手は銃身を下から支える向き。
// 銃は左手に付いたままなので、走りの間は毎フレーム銃の元(グリップ)を右手の位置へ動かす。
// これで武器ごとに形や長さが違っても、右手は必ずグリップを握る。
const RUN_CARRY_PRIMARY_POSE = {
    poseSpeed: 12,

    shoulderYaw: 0.4,
    shoulderAngle: -0.292,
    elbowYaw: -1.369,
    elbowAngle: -1.842,
    wristYaw: 0.581,
    wristAngle: 0.488,

    offShoulderYaw: -0.196,
    offShoulderAngle: -0.418,
    offElbowYaw: 1.5,
    offElbowAngle: -1.603,
    offWristYaw: -0.504,
    offWristAngle: 0.925,
};
const RUN_CARRY_PRIMARY_POSE_MIRROR = mirrorYawPose(RUN_CARRY_PRIMARY_POSE);
const RUN_CARRY_PRIMARY_GUN_YAW = 1.3;
const RUN_CARRY_PRIMARY_GUN_PITCH = 0.6;

// 空いた手(セカンダリ)の振り。肩の前後の振れ幅と、肘の曲げ(前腕が前を向く)
const RUN_CARRY_SWING = { base: -0.15, shoulder: 0.6, elbow: -1.25, elbowBack: 0.35 };
// ダガーの両腕の振れ幅(構えに足す)
const RUN_CARRY_DAGGER_SWING = 0.45;

// 走りの持ち方になる武器(プライマリ・セカンダリは全部)
const RUN_CARRY_KIND = {
    glock: 'secondary',
    revolver: 'secondary',
    flaregun: 'secondary',
    uzi: 'secondary',
    exogun: 'secondary',
    epistol: 'secondary',
    orbital: 'secondary',
    ar: 'primary',
    burst: 'primary',
    dmr: 'primary',
    wildcat: 'primary',
    sniper: 'primary',
    shotgun: 'primary',
    crossbow: 'primary',
    erifle: 'primary',
    rpg: 'primary',
    launcher: 'primary',
    gunblade: 'primary',
    dagger: 'dagger',
};
// プライマリの移り変わりで、右手がグリップを掴み終わるまでの割合(進み具合0〜1のうち)
const RUN_CARRY_GRIP_FIRST = 0.3;
// リロードが終わってから走りの持ち方へ移り始めるまでの秒数
const RUN_CARRY_AFTER_RELOAD = 0.3;
// 撃った後、この秒数は走りの持ち方に戻らない(runHoldTimeを RUN_POSE_DELAY - この秒数 にして数え直す)
const RUN_CARRY_FIRE_HOLD = 0.5;

const RELOAD_LEFT_HAND_POSES = {
    mag_grab: {
        shoulderAngle: -1.1878,
        shoulderYaw: 0.6562,
        elbowAngle: 0.0112,
        elbowYaw: 2.0427,
        wristAngle: -0.0386,
        wristYaw: -0.4297,
    },

    mag_pulled: {
        shoulderAngle: -1.3573,
        shoulderYaw: 0.933,
        elbowAngle: 0.7698,
        elbowYaw: 0.5681,
        wristAngle: 0.1074,
        wristYaw: 0.8891,
    },

    mag_insert: {
        shoulderAngle: -1.2181,
        shoulderYaw: 0.6623,
        elbowAngle: 0.0129,
        elbowYaw: 2.2089,
        wristAngle: -0.0127,
        wristYaw: 0.0297,
    },

    slide_grab: {
        shoulderAngle: -1.436,
        shoulderYaw: 1.3883,
        elbowAngle: 1.0169,
        elbowYaw: 2.2179,
        wristAngle: 0.8823,
        wristYaw: -0.827,
    },

    slide_pulled: {
        shoulderAngle: -1.6853,
        shoulderYaw: 0.6177,
        elbowAngle: -0.0174,
        elbowYaw: 1.1442,
        wristAngle: -0.0815,
        wristYaw: 0.2547,
    },
};

const SHOTGUN_AIM_POSE_CONFIG = {
    poseSpeed: 13,
    shoulderAngle: -1.488,
    shoulderYaw: 0.267,
    elbowAngle: 1.787,
    elbowYaw: 1.471,
    wristAngle: 0.742,
    wristYaw: 0.85,
    offShoulderAngle: -1.588,
    offShoulderYaw: 0.441,
    offElbowAngle: -0.037,
    offElbowYaw: -1.602,
    offWristAngle: 0.2,
    offWristYaw: 1.0,
};

const SHOTGUN_ROLL_PORT = 0.9;
const SHOTGUN_ROLL_GATE = -0.6;
const SHOTGUN_ROLL_INSPECT = 1.1;
function sgHandPose(v) {
    return {
        shoulderAngle: v[0],
        shoulderYaw: v[1],
        elbowAngle: v[2],
        elbowYaw: v[3],
        wristAngle: v[4],
        wristYaw: v[5],
    };
}
const SHOTGUN_HAND_POSES = {
    pump_grab: sgHandPose([-1.588, 0.441, -0.037, -1.602, 0.2, 1.0]),
    pump_pulled: sgHandPose([-1.597, 0.157, 0.486, -1.642, 1.0, 0.529]),
    pump_grab_r1: sgHandPose([-1.574, 0.456, -0.101, -1.9, 0.232, 0.927]),
    pump_pulled_r1: sgHandPose([-1.535, 0.144, 0.493, -1.722, 1.0, 0.483]),
    saddle_r1: sgHandPose([-1.395, -0.315, 1.346, -1.778, 0.998, 0.39]),
    port_above_r1: sgHandPose([-1.695, -0.12, 1.151, -1.778, 0.677, 0.418]),
    port_in_r1: sgHandPose([-1.89, -0.143, 1.152, -1.417, 0.838, 0.241]),
    pump_grab_r2: sgHandPose([-1.579, 0.461, -0.024, -1.698, -0.026, 0.967]),
    saddle_r2: sgHandPose([-1.657, -0.034, 1.104, -1.825, 0.972, 0.484]),
    gate_below_r2: sgHandPose([-1.576, 0.022, 0.882, -1.553, 0.967, 0.495]),
    gate_in_r2: sgHandPose([-1.681, 0.046, 0.947, -1.461, 0.951, 0.428]),
    pump_grab_r3: sgHandPose([-1.541, 0.451, -0.052, -1.003, 0.173, 1.0]),
    pump_pulled_r3: sgHandPose([-1.873, 0.226, 0.758, -0.771, 0.533, 0.995]),
    port_take_r3: sgHandPose([-2.075, -0.086, 1.182, -1.224, 1.0, 0.834]),
    look: sgHandPose([-2.056, -0.769, 1.263, -1.9, 1.0, 0.215]),
    look_up: sgHandPose([-2.149, -0.678, 1.029, -1.9, 0.934, 0.133]),

    pump_grab_ads: sgHandPose([-1.161, 0.149, 0.548, -1.598, 0.575, 0.555]),
    pump_pulled_ads: sgHandPose([-1.049, 0.035, 0.84, -1.9, 0.866, 0.496]),
};

function shotgunHandPoseValue(name, k, adsK) {
    const base = SHOTGUN_HAND_POSES[name][k];
    const ads = adsK > 0 ? SHOTGUN_HAND_POSES[name + '_ads'] : null;
    return ads ? base + (ads[k] - base) * adsK : base;
}

const RIFLE_RELOAD_LEFT_HAND_POSES = {
    mag_grab: {
        shoulderAngle: -1.46,
        shoulderYaw: 0.78,
        elbowAngle: 0.18,
        elbowYaw: 1.48,
        wristAngle: 0.2,
        wristYaw: -0.15,
    },

    mag_pulled: {
        shoulderAngle: -1.11,
        shoulderYaw: 0.66,
        elbowAngle: 0.15,
        elbowYaw: -0.93,
        wristAngle: 0.2,
        wristYaw: -0.15,
    },

    mag_align: {
        shoulderAngle: -1.4,
        shoulderYaw: 0.72,
        elbowAngle: 0.15,
        elbowYaw: 0.55,
        wristAngle: 0.2,
        wristYaw: -0.15,
    },

    mag_insert: {
        shoulderAngle: -1.5,
        shoulderYaw: 0.76,
        elbowAngle: 0.15,
        elbowYaw: 1.24,
        wristAngle: 0.2,
        wristYaw: -0.15,
    },
};

const AR_RELOAD_LEFT_HAND_POSES = {
    mag_grab: {
        shoulderAngle: -1.32,
        shoulderYaw: 0.58,
        elbowAngle: 0.28,
        elbowYaw: 1.15,
        wristAngle: 0.15,
        wristYaw: -0.1,
    },

    mag_pulled: {
        shoulderAngle: -0.92,
        shoulderYaw: 0.5,
        elbowAngle: 0.22,
        elbowYaw: -0.7,
        wristAngle: 0.15,
        wristYaw: -0.1,
    },

    mag_insert: {
        shoulderAngle: -1.38,
        shoulderYaw: 0.62,
        elbowAngle: 0.24,
        elbowYaw: 1.05,
        wristAngle: 0.15,
        wristYaw: -0.1,
    },

    slide_grab: {
        shoulderAngle: -1.2,
        shoulderYaw: 1.05,
        elbowAngle: 0.55,
        elbowYaw: 1.85,
        wristAngle: 0.35,
        wristYaw: -0.55,
    },

    slide_pulled: {
        shoulderAngle: -1.42,
        shoulderYaw: 0.68,
        elbowAngle: 0.1,
        elbowYaw: 1.2,
        wristAngle: 0.05,
        wristYaw: 0.05,
    },
};

const BURST_RELOAD_LEFT_HAND_POSES = Object.assign({}, AR_RELOAD_LEFT_HAND_POSES, {
    mag_pulled: Object.assign({}, AR_RELOAD_LEFT_HAND_POSES.mag_pulled, { shoulderAngle: -1.0, shoulderYaw: 0.25 }),
});

const RIFLE_BOLT_RIGHT_HAND_POSES = {
    bolt_reach: {
        shoulderAngle: -1.82,
        shoulderYaw: 0.72,
        elbowAngle: 1.73,
        elbowYaw: 1.31,
        wristAngle: 0.59,
        wristYaw: 0.0,
        wristRoll: -0.76,
    },

    bolt_open: {
        shoulderAngle: -2.08,
        shoulderYaw: 0.75,
        elbowAngle: 1.65,
        elbowYaw: 1.5,
        wristAngle: 0.71,
        wristYaw: 0.42,
        wristRoll: 0.52,
    },

    bolt_back: {
        shoulderAngle: -2.58,
        shoulderYaw: 1.0,
        elbowAngle: 2.16,
        elbowYaw: 1.5,
        wristAngle: 0.76,
        wristYaw: 0.42,
        wristRoll: 0.58,
    },
};

const RIFLE_GRIP_BODY_ANCHOR = new THREE.Vector3(0.17, -0.07, 0.47);

const RIFLE_DRAW_POSE_CONFIG = {
    shoulderYaw: 1.21,
    shoulderAngle: -0.81,
    elbowYaw: 0.38,
    elbowAngle: 1.63,
    wristYaw: 0.1,
    wristAngle: 0.25,
    offShoulderYaw: 1.25,
    offShoulderAngle: -1.03,
    offElbowYaw: 1.09,
    offElbowAngle: 0.22,
    offWristYaw: -0.15,
    offWristAngle: 0.2,
};
const PISTOL_DRAW_POSE_CONFIG = {
    shoulderYaw: 0.53,
    shoulderAngle: -0.98,
    elbowYaw: 0.96,
    elbowAngle: 1.54,
    wristYaw: 0.15,
    wristAngle: 0.3,
    offShoulderYaw: 0.69,
    offShoulderAngle: -1.16,
    offElbowYaw: -1.0,
    offElbowAngle: 0.68,
    offWristYaw: -0.15,
    offWristAngle: 0.2,
};

function mirrorYawPose(cfg, extra) {
    const out = {
        poseSpeed: cfg.poseSpeed,
        shoulderYaw: -cfg.shoulderYaw,
        shoulderAngle: cfg.shoulderAngle,
        elbowYaw: -cfg.elbowYaw,
        elbowAngle: cfg.elbowAngle,
        wristYaw: -cfg.wristYaw,
        wristAngle: cfg.wristAngle,
        offShoulderYaw: -cfg.offShoulderYaw,
        offShoulderAngle: cfg.offShoulderAngle,
        offElbowYaw: -cfg.offElbowYaw,
        offElbowAngle: cfg.offElbowAngle,
        offWristYaw: -cfg.offWristYaw,
        offWristAngle: cfg.offWristAngle,
    };
    if (extra) Object.assign(out, extra);
    return out;
}

const REVOLVER_AIM_POSE_CONFIG = mirrorYawPose(AIM_POSE_CONFIG, {
    shoulderAngle: -1.88,
    elbowAngle: 0.72,
    wristAngle: 0.34,
});
const REVOLVER_DRAW_POSE_CONFIG = mirrorYawPose(PISTOL_DRAW_POSE_CONFIG);

function createEquipAnimState() {
    return {
        state: 'idle',
        t: 0,
        blend: 1,
        pendingSlot: -1,
        knifeToss: false,
        sickleSpin: false,
        flareSpin: false,
        flareSpinSound: false,
        drawDuration: 0.34,
    };
}

function stepEquipDraw(anim, delta) {
    if (anim.state !== 'draw') return false;
    anim.t += delta;
    const p = Math.min(1, anim.t / anim.drawDuration);

    anim.blend = anim.knifeToss ? 1 : 1 - Math.pow(1 - p, 3);
    if (p >= 1) {
        anim.blend = 1;
        anim.state = 'idle';
        return true;
    }
    return false;
}
const equipAnim = {
    state: 'idle',
    t: 0,
    blend: 1,
    pendingSlot: -1,
    knifeToss: false,
    sickleSpin: false,
    flareSpin: false,
    flareSpinSound: false,
    drawDuration: 0.34,

    onDrawComplete: null,
};

const EQUIP_DRAW_DURATION_BY_ITEM = {
    erifle: 1.05,
    orbital: 0.5,
    exogun: 0.7,
    sniper: 1.0,
    ar: 1.0,
    burst: 0.9,
    dmr: 0.9, // DMR.equipDuration と同じ
    shotgun: 1.0,
    glock: 0.3,
    flaregun: 1.5,
    rpg: 1.0,
    knife: 0.6,
    sickle: 0.5,
    candycane: 0.5,
    shield: 1.05,
};
const EQUIP_DRAW_DURATION_DEFAULT = 0.3;
const EQUIP_HOLSTER_DURATION = 0.24;

const EQUIP_GUN_PITCH = { rifle: 0.15, glock: 0.55, ar: 0.3, knife: 0.0, sickle: 0.0 };

function blendEquipPose(drawCfg, aimCfg, blend) {
    if (blend >= 0.999 || !drawCfg) return aimCfg;
    const out = { poseSpeed: aimCfg.poseSpeed };
    const keys = [
        'shoulderYaw',
        'shoulderAngle',
        'elbowYaw',
        'elbowAngle',
        'wristYaw',
        'wristAngle',
        'offShoulderYaw',
        'offShoulderAngle',
        'offElbowYaw',
        'offElbowAngle',
        'offWristYaw',
        'offWristAngle',
    ];
    for (const k of keys) {
        const a = drawCfg[k],
            b = aimCfg[k];
        out[k] = a + (b - a) * blend;
    }
    return out;
}

function findRemoteEntryByMesh(mesh) {
    return (mesh && mesh.userData && mesh.userData.remoteEntry) || null;
}

function getRifleBoltProgressFor(mesh, isSniperEquippedForMesh) {
    if (!isSniperEquippedForMesh) return null;
    if (mesh === player) {
        if (rifleBoltAnim.active) return rifleBoltAnim.progress || 0;

        if (reloadAnim.active && reloadAnim.isRifle && !reloadAnim.isAR && reloadAnim.phase === 'slide_rack') {
            return reloadAnim.progress || 0;
        }
        return null;
    }

    const entry = findRemoteEntryByMesh(mesh);
    if (
        entry &&
        entry.reloadAnim.active &&
        entry.reloadAnim.isRifle &&
        !entry.reloadAnim.isAR &&
        entry.reloadAnim.phase === 'slide_rack'
    ) {
        return entry.reloadAnim.progress || 0;
    }
    if (entry && entry.boltAnim.active) {
        return entry.boltAnim.progress || 0;
    }
    return null;
}

function getRifleBoltRightHandBlend(pr) {
    const P = RIFLE_BOLT_RIGHT_HAND_POSES;
    if (pr < 0.15) return { a: null, b: P.bolt_reach, mix: pr / 0.15 };
    if (pr < 0.3) return { a: P.bolt_reach, b: P.bolt_open, mix: (pr - 0.15) / 0.15 };
    if (pr < 0.56) return { a: P.bolt_open, b: P.bolt_back, mix: (pr - 0.3) / 0.26 };
    if (pr < 0.64) return { a: P.bolt_back, b: P.bolt_back, mix: 0 };
    if (pr < 0.8) return { a: P.bolt_back, b: P.bolt_open, mix: (pr - 0.64) / 0.16 };
    if (pr < 0.9) return { a: P.bolt_open, b: P.bolt_reach, mix: (pr - 0.8) / 0.1 };
    return { a: P.bolt_reach, b: null, mix: (pr - 0.9) / 0.1 };
}

function getShotgunActionFor(mesh, isShotgunEquipped) {
    if (!isShotgunEquipped) return null;
    if (mesh === player) return shotgunAction.active ? shotgunAction : null;
    const entry = findRemoteEntryByMesh(mesh);
    if (entry && entry.shotgunAction && entry.shotgunAction.active) return entry.shotgunAction;
    return null;
}

const _gunFwdEuler = new THREE.Euler();
function computeGunForwardWorldQuat(playerYaw, aimPitch, out) {
    return (out || new THREE.Quaternion()).setFromEuler(_gunFwdEuler.set(-aimPitch, playerYaw, 0, 'YXZ'));
}

const _poseQ = {
    attach: new THREE.Quaternion(),
    desired: new THREE.Quaternion(),
    target: new THREE.Quaternion(),
    tmp: new THREE.Quaternion(),
};
const _poseE = new THREE.Euler();
const _poseV = new THREE.Vector3();
const _AXIS_X = new THREE.Vector3(1, 0, 0);
const _AXIS_Z = new THREE.Vector3(0, 0, 1);

function applyArmStretch(data, k) {
    if (!data.upperArmMeshes) return;
    data.armStretch = k;
    for (let i = 0; i < 2; i++) {
        data.armElbows[i].position.y = -data.upperArmLen * k;
        data.armWrists[i].position.y = -data.lowerArmLen * k;
        const ua = data.upperArmMeshes[i],
            la = data.lowerArmMeshes[i];
        ua.scale.y = k;
        ua.position.y = (-data.upperArmLen * k) / 2;
        la.scale.y = k;
        la.position.y = (-data.lowerArmLen * k) / 2;
    }
}
