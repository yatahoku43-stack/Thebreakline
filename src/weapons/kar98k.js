// ---------- kar98k の性能 ----------
const K98 = {
    damageBody: 75,
    damageHead: 100, // 体力150: どこに当てても2発(頭1発で倒せるのはスナイパーだけの強み)
    magSize: 5,
    boltDelay: 0.13,
    boltDur: 0.9,
    boltRate: 0.86, // 撃ってからボルトに手を掛けるまで / 台本の長さ / 台本を進める速さ。次の弾まで約1.15秒
    fireReadyAt: 0.87, // ボルトの動きがここまで来たら撃てる
    clipDur: 2.3, // 空から5発まとめて(クリップ)
    openDur: 0.52,
    roundDur: 0.5,
    closeDur: 0.5, // 撃ち残しがある時: 開ける→1発ずつ→閉める
    inspectDur: 3.6,
    equipDuration: 0.85,
    moveSpeedMul: 0.9,
    adsFov: 42,
    adsSpeed: 9,
    hipSpread: 0.115, // 腰だめの広がりの追加(スナイパーは0.40)
    eyeRelief: 0.62, // のぞく時の、目から照門までの距離
};
WEAPON_DAMAGE.kar98k = { body: K98.damageBody, head: K98.damageHead };
WEAPON_DISPLAY_NAME.kar98k = 'Kar98k';
EQUIP_DRAW_DURATION_BY_ITEM.kar98k = K98.equipDuration;
BULLET_CONFIG.kar98k = { speed: 420, gravity: -2.6, range: 300, tracerLen: 3.4, tracerRadius: 0.026, color: 0xffcf70 };
WEAPON_SPREAD.kar98k = {
    base: 0.003,
    move: 0.03,
    run: 0.048,
    air: 0.09,
    crouch: 0.55,
    ads: 0.1,
    bloom: 0.02,
    bloomMax: 0.06,
    recover: 0.5,
};
weaponBloom.kar98k = 0;
IRON_SIGHT_CONFIG.kar98k = { fov: K98.adsFov, eyeDist: K98.eyeRelief, speed: K98.adsSpeed };
SHIELD_BLOCKABLE_WEAPONS.push('kar98k');
WEAPON_SLOT_ICONS.kar98k =
    '<path d="M2 30 L16 27 L30 27 L62 24 L62 27 L36 31 L22 33 L12 40 L2 42 Z" fill="currentColor" /><path d="M24 33 Q26 39 31 34 M22 28 L20 36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />';
const heldKar98kModel = buildKar98kModel();
HELD_WEAPON_MODELS.kar98k = heldKar98kModel;
heldKar98kModel.userData.weaponKey = 'kar98k';
WEAPON_REGISTRY.kar98k = {
    key: 'kar98k',
    refillAmmo: roundRefillKar98k,
    duelReserve: true,
    isRifle: false,
    buildModel: buildKar98kModel,
    scale: K98_SCALE,
    armStretch: 1.0,
    drawPoseConfig: AR_DRAW_POSE_CONFIG,
    aimPoseConfig: Object.assign({ poseSpeed: 14 }, AR_DRAW_POSE_CONFIG), // 腕は下のIKが毎フレーム決めるので、ここの値は最初の1フレームだけ
};
function isKar98kHeld() {
    return isHolding('kar98k');
}
function k98SpeedMult() {
    return isKar98kHeld() ? K98.moveSpeedMul : 1;
}

// ---------- 音 ----------
// 部品: { t:始まり, d:長さ, n:雑音か, f0→f1:高さ, q, g:大きさ, w:波形 }
function k98Synth(parts, vol) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    if (!ctx) return;
    for (const p of parts) {
        const at = now + (p.t || 0),
            g = ctx.createGain(),
            v = p.g * (vol === undefined ? 1 : vol);
        let s;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(v, at + (p.a || 0.001));
        g.gain.exponentialRampToValueAtTime(0.0006, at + p.d);
        if (p.n) {
            s = ctx.createBufferSource();
            s.buffer = getSfxNoise(ctx, 'k98' + (p.d > 0.6 ? 'L' : 'S'), p.d > 0.6 ? 1.6 : 0.6, sfxFlat);
            const f = ctx.createBiquadFilter();
            f.type = p.n;
            f.Q.value = p.q || 0.7;
            f.frequency.setValueAtTime(p.f0, at);
            f.frequency.exponentialRampToValueAtTime(Math.max(30, p.f1 || p.f0), at + p.d);
            s.connect(f);
            f.connect(g);
        } else {
            s = ctx.createOscillator();
            s.type = p.w || 'sine';
            s.frequency.setValueAtTime(p.f0, at);
            s.frequency.exponentialRampToValueAtTime(Math.max(20, p.f1 || p.f0), at + p.d);
            s.connect(g);
        }
        g.connect(gunAudio.destination);
        s.start(at);
        s.stop(at + p.d + 0.02);
    }
}
const K98_SND = {
    // 撃った音: 破裂 → 胴鳴り → 低い押し → 遠くへ抜ける残響
    shot: [
        { n: 'highpass', f0: 2600, f1: 1800, d: 0.05, g: 1.5 },
        { n: 'lowpass', f0: 5200, f1: 220, d: 0.3, g: 2.3 },
        { n: 'bandpass', f0: 900, f1: 240, q: 0.8, d: 0.22, g: 1.4, t: 0.004 },
        { f0: 165, f1: 34, d: 0.34, g: 2.4 },
        { n: 'lowpass', f0: 1500, f1: 160, d: 1.35, g: 0.42, a: 0.05, t: 0.04 },
        { n: 'bandpass', f0: 520, f1: 300, q: 1.2, d: 0.7, g: 0.2, a: 0.02, t: 0.21 },
    ],
    lift: [
        { n: 'bandpass', f0: 2300, f1: 1700, q: 3, d: 0.045, g: 0.55 },
        { f0: 620, f1: 430, w: 'triangle', d: 0.05, g: 0.2 },
        { n: 'bandpass', f0: 4200, q: 6, d: 0.03, g: 0.35, t: 0.055 },
    ],
    slideBack: [{ n: 'bandpass', f0: 2600, f1: 4200, q: 1.6, d: 0.11, a: 0.03, g: 0.26 }],
    stopBack: [
        { n: 'bandpass', f0: 1900, f1: 1200, q: 2.4, d: 0.07, g: 1.0 },
        { f0: 410, f1: 230, w: 'triangle', d: 0.09, g: 0.42 },
        { f0: 2950, f1: 2900, d: 0.12, g: 0.05 },
    ],
    slideFwd: [
        { n: 'bandpass', f0: 3600, f1: 2100, q: 1.5, d: 0.12, a: 0.02, g: 0.3 },
        { n: 'bandpass', f0: 1500, q: 4, d: 0.035, g: 0.45, t: 0.035 },
    ],
    lock: [
        { n: 'bandpass', f0: 1500, f1: 900, q: 2.2, d: 0.075, g: 1.05 },
        { f0: 320, f1: 170, w: 'triangle', d: 0.1, g: 0.5 },
        { n: 'bandpass', f0: 5000, q: 5, d: 0.025, g: 0.35, t: 0.012 },
    ],
    clipIn: [
        { n: 'bandpass', f0: 3100, f1: 2300, q: 3.5, d: 0.05, g: 0.8 },
        { f0: 1250, f1: 900, w: 'triangle', d: 0.05, g: 0.18 },
        { n: 'bandpass', f0: 4600, q: 7, d: 0.03, g: 0.4, t: 0.05 },
    ],
    roundIn: [
        { n: 'bandpass', f0: 2500, f1: 1500, q: 3, d: 0.05, g: 0.75 },
        { f0: 520, f1: 300, w: 'triangle', d: 0.06, g: 0.26 },
    ],
    tick: [
        { n: 'bandpass', f0: 2900, f1: 2000, q: 4, d: 0.03, g: 0.55 },
        { f0: 700, f1: 480, w: 'triangle', d: 0.03, g: 0.14 },
    ],
    clipPing: [
        { f0: 3350, f1: 3280, d: 0.38, g: 0.1 },
        { f0: 5230, f1: 5180, d: 0.24, g: 0.06 },
        { n: 'highpass', f0: 5000, d: 0.03, g: 0.35 },
    ],
    cloth: [{ n: 'lowpass', f0: 900, f1: 420, d: 0.18, a: 0.06, g: 0.3 }],
    grip: [{ n: 'bandpass', f0: 700, f1: 420, q: 1.2, d: 0.06, g: 0.42 }],
    dry: [
        { n: 'bandpass', f0: 3400, q: 5, d: 0.03, g: 0.7 },
        { f0: 900, f1: 700, w: 'triangle', d: 0.03, g: 0.18 },
    ],
};
function k98Sound(name, vol) {
    try {
        k98Synth(K98_SND[name], vol);
    } catch (e) {}
}

// ---------- 動きの道具 ----------
// キーの並び [時刻, 値, そこまでの動き方]。S=なめらか(既定) I=だんだん速く(当たって止まる) O=だんだんゆっくり L=一定 B=少し行き過ぎて戻る
function k98Ease(u, e) {
    if (e === 'I') return u * u * (0.35 + 0.65 * u);
    if (e === 'O') return 1 - (1 - u) * (1 - u) * (1 - u);
    if (e === 'L') return u;
    if (e === 'B') {
        const c = 1.35,
            q = u - 1;
        return 1 + (c + 1) * q * q * q + c * q * q;
    }
    return u * u * u * (u * (u * 6 - 15) + 10);
}
function k98Track(K, t) {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++)
        if (t < K[i][0])
            return (
                K[i - 1][1] + (K[i][1] - K[i - 1][1]) * k98Ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), K[i][2])
            );
    return K[K.length - 1][1];
}
// 銃の姿勢の並び [時刻, [左右, 上下, 前後, 上向き, 左向き, 傾き], 動き方]
function k98PoseTrack(K, t, out) {
    let i = 1;
    while (i < K.length - 1 && t >= K[i][0]) i++;
    const A = K[i - 1],
        C = K[i],
        u = Math.max(0, Math.min(1, (t - A[0]) / Math.max(1e-6, C[0] - A[0]))),
        k = k98Ease(u, C[2]);
    for (let n = 0; n < 6; n++) out[n] = A[1][n] + (C[1][n] - A[1][n]) * k;
    return out;
}

// 手の置き場所。gun=銃と一緒に動く / rig=体(目)と一緒に動く。p=手の中心、d=手首から指先への向き、z=手の幅広い向き
// 銃の座標はメートル(K98_SCALE前)、体の座標は目から見た位置(x+=左, y+=上, z+=前)
const K98_HANDS = {
    grip: { gun: 1, p: [-0.007, -0.088, -0.05], d: [0.22, 0.3, 0.93], z: [0.16, -0.92, 0.3] },
    knobUnder: { knob: 1, p: [-0.0385, -0.0225, -0.0155], d: [0.78, 0.45, 0.43], z: [-0.45, -0.05, 0.89] },
    knobOver: { knob: 1, p: [-0.0315, -0.0285, -0.02], d: [0.7, 0.42, 0.58], z: [-0.55, -0.2, 0.81] },
    knobPush: { knob: 1, p: [-0.0275, -0.021, -0.032], d: [0.58, 0.3, 0.76], z: [-0.65, -0.15, 0.74] },
    knobDown: { knob: 1, p: [-0.048, 0.006, -0.016], d: [0.86, 0.1, 0.5], z: [-0.5, 0.1, 0.86] },
    pouch: { rig: 1, p: [-0.23, -0.54, 0.34], d: [0.35, -0.8, 0.48], z: [0.85, 0.45, 0.2] },
    clipUp: { gun: 1, p: [-0.08, 0.13, 0.03], d: [0.9, 0.26, 0.35], z: [-0.3, -0.1, 0.95] },
    clipSeat: { gun: 1, p: [-0.072, 0.016, 0.056], d: [0.9, 0.26, 0.35], z: [-0.3, -0.1, 0.95] },
    clipTop: { gun: 1, p: [-0.07, 0.042, 0.056], d: [0.9, 0.26, 0.35], z: [-0.3, -0.1, 0.95] },
    clipPress: { gun: 1, p: [-0.07, 0.008, 0.056], d: [0.9, 0.26, 0.35], z: [-0.3, -0.1, 0.95] },
    roundUp: { gun: 1, p: [-0.095, 0.09, 0.04], d: [0.9, 0.2, 0.38], z: [-0.3, -0.1, 0.95] },
    roundOver: { gun: 1, p: [-0.072, 0.034, 0.054], d: [0.9, 0.26, 0.35], z: [-0.3, -0.1, 0.95] },
    roundPress: { gun: 1, p: [-0.07, 0.008, 0.056], d: [0.9, 0.26, 0.35], z: [-0.3, -0.1, 0.95] },
    fore: { gun: 1, p: [0.005, -0.072, 0.305], d: [-0.3, 0.9, 0.3], z: [0.05, -0.28, 0.95] },
    foreBack: { gun: 1, p: [0.005, -0.08, 0.19], d: [-0.3, 0.9, 0.3], z: [0.05, -0.28, 0.95] },
    foreLow: { rig: 1, p: [0.26, -0.52, 0.36], d: [-0.35, 0.1, 0.93], z: [0.4, -0.8, 0.3] },
};

// 動きの台本。手の並び [時刻, 置き場所, 動き方]、部品(lift/pull)の並び、銃の姿勢の並び、音や出来事
const K98_P0 = [0, 0, 0, 0, 0, 0];
const K98_EMPTY = [0.004, -0.01, -0.006, 0.03, -0.01, -0.12]; // 弾が無くてボルトが開いたままの構え(boltOpen の終わり)
const K98_CLIPS = {
    // 1発ごとのボルト操作: 起こす→引く(薬莢が飛ぶ)→押す→倒す
    bolt: {
        dur: K98.boltDur,
        R: [
            [0, 'grip'],
            [0.14, 'knobUnder'],
            [0.25, 'knobOver', 'S'],
            [0.4, 'knobOver', 'L'],
            [0.46, 'knobPush'],
            [0.6, 'knobPush', 'L'],
            [0.69, 'knobDown', 'S'],
            [0.73, 'knobDown', 'L'],
            [0.88, 'grip'],
        ],
        lift: [
            [0.14, 0],
            [0.25, 1, 'I'],
            [0.6, 1],
            [0.7, 0, 'I'],
        ],
        pull: [
            [0.26, 0],
            [0.39, 1, 'I'],
            [0.45, 1],
            [0.6, 0, 'I'],
        ],
        gun: [
            [0, K98_P0],
            [0.15, [0.012, -0.012, -0.012, 0.03, -0.02, -0.16]],
            [0.26, [0.022, 0.012, 0.036, 0.055, 0.01, -0.27]],
            [0.41, [0.022, 0.006, 0.03, 0.09, 0.012, -0.32], 'O'],
            [0.6, [0.018, 0.002, 0.046, 0.034, 0.004, -0.25]],
            [0.71, [0.004, -0.02, -0.006, 0.018, -0.008, -0.08]],
            [0.88, K98_P0],
        ],
        ev: [
            [0.15, 'lift'],
            [0.26, 'slideBack'],
            [0.375, 'eject'],
            [0.39, 'stopBack'],
            [0.455, 'slideFwd'],
            [0.455, 'feed'],
            [0.6, 'chamber'],
            [0.7, 'lock'],
            [0.86, 'grip'],
        ],
        ads: [
            [0, 1],
            [0.18, 0.45],
            [0.6, 0.45],
            [0.88, 1],
        ],
    },
    // 最後の1発の後: 引いた所で止まる(弾倉の板がボルトを止める)
    boltOpen: {
        dur: 0.66,
        R: [
            [0, 'grip'],
            [0.14, 'knobUnder'],
            [0.25, 'knobOver', 'S'],
            [0.44, 'knobOver', 'L'],
            [0.64, 'grip'],
        ],
        lift: [
            [0.14, 0],
            [0.25, 1, 'I'],
        ],
        pull: [
            [0.26, 0],
            [0.39, 1, 'I'],
        ],
        gun: [
            [0, K98_P0],
            [0.15, [0.012, -0.012, -0.012, 0.03, -0.02, -0.16]],
            [0.26, [0.022, 0.012, 0.036, 0.055, 0.01, -0.27]],
            [0.41, [0.022, 0.006, 0.03, 0.09, 0.012, -0.32], 'O'],
            [0.64, [0.004, -0.01, -0.006, 0.03, -0.01, -0.12]],
        ],
        ev: [
            [0.15, 'lift'],
            [0.26, 'slideBack'],
            [0.375, 'eject'],
            [0.39, 'stopBack'],
        ],
        ads: [
            [0, 1],
            [0.18, 0.45],
            [0.48, 0.45],
            [0.66, 1],
        ],
    },
    // クリップで5発: 差す→親指で押し込む→ボルトを押すと空のクリップが弾け飛ぶ
    clip: {
        dur: K98.clipDur,
        R: [
            [0, 'grip'],
            [0.3, 'pouch'],
            [0.42, 'pouch', 'L'],
            [0.72, 'clipUp'],
            [0.88, 'clipSeat', 'I'],
            [0.94, 'clipSeat', 'L'],
            [1.06, 'clipTop'],
            [1.1, 'clipTop', 'L'],
            [1.42, 'clipPress', 'S'],
            [1.48, 'clipPress', 'L'],
            [1.64, 'knobPush'],
            [1.8, 'knobPush', 'L'],
            [1.9, 'knobDown', 'S'],
            [1.94, 'knobDown', 'L'],
            [2.16, 'grip'],
        ],
        L: [
            [0, 'fore'],
            [0.3, 'foreBack'],
            [1.7, 'foreBack', 'L'],
            [2.1, 'fore'],
        ],
        lift: [
            [0, 1],
            [1.8, 1],
            [1.91, 0, 'I'],
        ],
        pull: [
            [0, 1],
            [1.65, 1],
            [1.8, 0, 'I'],
        ],
        gun: [
            [0, [0.004, -0.01, -0.006, 0.03, -0.01, -0.12]],
            [0.34, [0.052, 0.006, -0.02, 0.3, 0.12, -0.16]],
            [0.72, [0.058, -0.004, -0.03, 0.27, 0.13, -0.2]],
            [0.89, [0.056, -0.014, -0.026, 0.25, 0.125, -0.18], 'I'],
            [1.1, [0.06, -0.006, -0.032, 0.28, 0.135, -0.2]],
            [1.42, [0.056, -0.034, -0.026, 0.215, 0.12, -0.16]],
            [1.62, [0.046, -0.01, -0.03, 0.2, 0.07, -0.1]],
            [1.8, [0.024, -0.014, 0.006, 0.07, 0.01, -0.28]],
            [1.91, [0.01, -0.022, 0.0, 0.03, 0.0, -0.1]],
            [2.16, K98_P0],
        ],
        ev: [
            [0.02, 'cloth'],
            [0.36, 'takeClip'],
            [0.5, 'cloth'],
            [0.88, 'seatClip'],
            [1.12, 'push'],
            [1.17, 'tick'],
            [1.23, 'tick'],
            [1.28, 'tick'],
            [1.34, 'tick'],
            [1.4, 'loaded'],
            [1.65, 'slideFwd'],
            [1.65, 'feed'],
            [1.685, 'popClip'],
            [1.8, 'chamber'],
            [1.91, 'lock'],
            [2.14, 'grip'],
        ],
        press: [
            [1.1, 0],
            [1.42, 1, 'L'],
        ],
    },
    // 撃ち残しがある時: 開けて(薬室の弾は弾倉へ戻る)、足りない分を1発ずつ
    open: {
        dur: K98.openDur,
        R: [
            [0, 'grip'],
            [0.14, 'knobUnder'],
            [0.25, 'knobOver', 'S'],
            [0.42, 'knobOver', 'L'],
            [0.52, 'roundPress'],
        ],
        L: [
            [0, 'fore'],
            [0.5, 'foreBack'],
        ],
        lift: [
            [0.14, 0],
            [0.25, 1, 'I'],
        ],
        pull: [
            [0.26, 0],
            [0.4, 1, 'I'],
        ],
        gun: [
            [0, K98_P0],
            [0.25, [0.024, -0.006, -0.016, 0.09, 0.02, -0.3]],
            [0.52, [0.054, -0.008, -0.03, 0.24, 0.11, -0.17]],
        ],
        ev: [
            [0.15, 'lift'],
            [0.26, 'slideBack'],
            [0.4, 'stopBack'],
            [0.44, 'unchamber'],
            [0.5, 'tick'],
        ],
    },
    round: {
        dur: K98.roundDur,
        R: [
            [0, 'roundPress'],
            [0.17, 'pouch'],
            [0.21, 'pouch', 'L'],
            [0.35, 'roundUp'],
            [0.42, 'roundOver'],
            [0.48, 'roundPress', 'I'],
            [0.5, 'roundPress'],
        ],
        L: [[0, 'foreBack']],
        lift: [[0, 1]],
        pull: [[0, 1]],
        gun: [
            [0, [0.054, -0.008, -0.03, 0.24, 0.11, -0.17]],
            [0.2, [0.058, 0.0, -0.034, 0.268, 0.118, -0.19]],
            [0.42, [0.056, -0.004, -0.032, 0.255, 0.114, -0.18]],
            [0.485, [0.053, -0.018, -0.028, 0.225, 0.106, -0.16], 'I'],
            [0.5, [0.054, -0.008, -0.03, 0.24, 0.11, -0.17]],
        ],
        ev: [
            [0.19, 'takeRound'],
            [0.475, 'roundIn'],
        ],
        press: [
            [0.42, 0],
            [0.475, 1, 'I'],
            [0.476, 0],
        ],
    },
    close: {
        dur: K98.closeDur,
        R: [
            [0, 'roundPress'],
            [0.12, 'knobPush'],
            [0.26, 'knobPush', 'L'],
            [0.35, 'knobDown', 'S'],
            [0.38, 'knobDown', 'L'],
            [0.5, 'grip'],
        ],
        L: [
            [0, 'foreBack'],
            [0.1, 'foreBack', 'L'],
            [0.46, 'fore'],
        ],
        lift: [
            [0, 1],
            [0.26, 1],
            [0.36, 0, 'I'],
        ],
        pull: [
            [0, 1],
            [0.13, 1],
            [0.26, 0, 'I'],
        ],
        gun: [
            [0, [0.054, -0.008, -0.03, 0.24, 0.11, -0.17]],
            [0.13, [0.044, -0.01, -0.03, 0.19, 0.07, -0.1]],
            [0.27, [0.022, -0.014, 0.004, 0.07, 0.01, -0.27]],
            [0.36, [0.008, -0.02, 0.0, 0.03, 0.0, -0.1]],
            [0.5, K98_P0],
        ],
        ev: [
            [0.13, 'slideFwd'],
            [0.13, 'feed'],
            [0.26, 'chamber'],
            [0.36, 'lock'],
            [0.49, 'grip'],
        ],
    },
    // 眺める(虫眼鏡ボタン): 左の面を見る→薬室を少し開けて弾を確かめる→戻す
    inspect: {
        dur: K98.inspectDur,
        R: [
            [0, 'grip'],
            [1.38, 'grip', 'L'],
            [1.58, 'knobUnder'],
            [1.72, 'knobOver'],
            [2.42, 'knobOver', 'L'],
            [2.58, 'knobPush'],
            [2.66, 'knobPush', 'L'],
            [2.8, 'knobDown'],
            [2.92, 'knobDown', 'L'],
            [3.2, 'grip'],
        ],
        L: [
            [0, 'fore'],
            [1.3, 'fore', 'L'],
            [1.7, 'foreBack'],
            [2.9, 'foreBack', 'L'],
            [3.4, 'fore'],
        ],
        lift: [
            [1.58, 0],
            [1.74, 1],
            [2.66, 1],
            [2.8, 0, 'I'],
        ],
        pull: [
            [1.8, 0],
            [2.1, 0.4],
            [2.4, 0.4],
            [2.64, 0, 'I'],
        ],
        gun: [
            [0, K98_P0],
            [0.5, [0.07, 0.05, 0.03, 0.16, 0.7, 0.42]],
            [1.05, [0.078, 0.056, 0.034, 0.19, 0.78, 0.52]],
            [1.65, [0.046, 0.01, -0.01, 0.23, 0.06, -0.42]],
            [2.1, [0.056, 0.018, -0.03, 0.29, 0.12, -0.56]],
            [2.45, [0.056, 0.014, -0.03, 0.28, 0.12, -0.55]],
            [2.82, [0.02, -0.012, 0.0, 0.07, 0.01, -0.2]],
            [3.35, K98_P0],
            [3.6, K98_P0],
        ],
        ev: [
            [0.05, 'cloth'],
            [1.1, 'cloth'],
            [1.6, 'lift'],
            [1.82, 'slideBack'],
            [2.46, 'slideFwd'],
            [2.64, 'chamber0'],
            [2.8, 'lock'],
            [3.18, 'grip'],
        ],
    },
    // 弾が無い時の眺め: 左の面→傾けて、開いたままの空の弾倉をのぞく→親指で押し板を2回押す(ボルトは開いたまま終わる)
    inspectE: {
        dur: 3.9,
        R: [
            [0, 'grip'],
            [1.3, 'grip', 'L'],
            [1.62, 'roundUp'],
            [1.86, 'roundOver'],
            [2.02, 'roundPress', 'I'],
            [2.16, 'roundOver'],
            [2.32, 'roundPress', 'I'],
            [2.46, 'roundOver'],
            [2.7, 'roundUp'],
            [3.1, 'grip'],
        ],
        L: [
            [0, 'fore'],
            [1.2, 'fore', 'L'],
            [1.6, 'foreBack'],
            [3.1, 'foreBack', 'L'],
            [3.5, 'fore'],
        ],
        lift: [[0, 1]],
        pull: [[0, 1]],
        gun: [
            [0, K98_EMPTY],
            [0.5, [0.07, 0.05, 0.03, 0.16, 0.7, 0.42]],
            [1.0, [0.078, 0.056, 0.034, 0.19, 0.78, 0.52]],
            [1.55, [0.054, 0.004, -0.03, 0.27, 0.12, -0.36]],
            [2.0, [0.054, 0.002, -0.03, 0.26, 0.114, -0.34]],
            [2.04, [0.053, -0.01, -0.028, 0.238, 0.108, -0.33]],
            [2.18, [0.054, 0.002, -0.03, 0.262, 0.114, -0.35]],
            [2.34, [0.053, -0.01, -0.028, 0.238, 0.108, -0.33]],
            [2.9, [0.054, 0.004, -0.03, 0.27, 0.12, -0.38]],
            [3.7, K98_EMPTY],
            [3.9, K98_EMPTY],
        ],
        ev: [
            [0.05, 'cloth'],
            [1.06, 'cloth'],
            [2.02, 'tick'],
            [2.32, 'tick'],
            [3.08, 'grip'],
        ],
        press: [
            [1.9, 0],
            [2.02, 1, 'I'],
            [2.14, 0],
            [2.2, 0],
            [2.32, 1, 'I'],
            [2.44, 0],
        ],
    },
};
function k98Looking(st) {
    return st.clip === 'inspect' || st.clip === 'inspectE';
} // 眺めている途中か(弾あり・弾なし)

// ---------- 状態(メッシュごと) ----------
function k98State(mesh, key) {
    // key: 武器ごとの状態の名前(Kar98k は省略)
    const d = mesh.userData;
    key = key || 'k98';
    return (
        d[key] ||
        (d[key] = {
            clip: null,
            t: 0,
            q: false,
            stop: false,
            boltIn: -1,
            need: 0,
            sp: new Float64Array(12),
            run: 0,
            sway: [0, 0],
            yaw: null,
            pit: 0,
            idle: 0,
            view: [0, 0],
            ads: 0,
            prop: null,
            propKind: '',
            stuck: null,
            ready: true,
            trig: 0,
            breath: 0,
            land: 0,
            air: 0,
            dry: 0,
        })
    );
}
// ばね(6つ: 左右・上下・前後・上向き・左向き・傾き)。衝撃を足すと、揺れて元へ戻る
function k98Kick(st, v) {
    for (let i = 0; i < 6; i++) st.sp[6 + i] += v[i];
}
const K98_SPK = [260, 260, 230, 190, 200, 170],
    K98_SPC = [21, 20, 19, 15, 18, 15];
function k98Springs(st, dt) {
    const n = Math.max(1, Math.ceil(dt * 240)),
        h = dt / n; // 刻みを細かく固定して、フレームレートで動きが変わらないようにする
    for (let s = 0; s < n; s++)
        for (let i = 0; i < 6; i++) {
            st.sp[6 + i] += (-K98_SPK[i] * st.sp[i] - K98_SPC[i] * st.sp[6 + i]) * h;
            st.sp[i] += st.sp[6 + i] * h;
        }
}

INSP_OF.kar98k = {
    on: () => k98Looking(k98State(player)),
    stop: () => {
        k98Reset(player);
        k98ApplyParts(heldKar98kModel.userData);
    },
    start: () => {
        const st = k98State(player);
        if (!st.clip && st.boltIn < 0) {
            k98Play(st, heldKar98kModel.userData.gun.open ? 'inspectE' : 'inspect');
            broadcastFireEvent('kar98k', { ins: 1 });
        }
    },
};
function k98Play(st, name) {
    st.clip = name;
    st.t = 0;
    st.evi = 0;
}
function k98Busy() {
    const st = k98State(player);
    return !!st.clip && !k98Looking(st);
}
function k98Reloading() {
    const c = k98State(player).clip;
    return c === 'clip' || c === 'open' || c === 'round' || c === 'close';
}

function roundRefillKar98k(gd) {
    const g = gd.gun;
    g.magAmmo = K98.magSize - 1;
    g.chambered = true;
    g.casing = false;
    g.open = false;
    g.lift = g.pull = 0;
    g.cocked = true;
    g.feeding = false;
    g.press = 0;
    if (gd === heldKar98kModel.userData) k98Reset(player);
    k98ApplyParts(gd);
}
// 途中で止める(武器を替えた・倒れた)。ボルトは、弾の状態に合う所へ落ち着かせる
function k98Reset(mesh) {
    const st = mesh.userData.k98;
    if (!st) return;
    st.clip = null;
    st.boltIn = -1;
    st.q = st.stop = false;
    k98DropProp(st);
    if (st.stuck) {
        if (st.stuck.parent) st.stuck.parent.remove(st.stuck);
        st.stuck = null;
    }
    if (st.thumb) st.thumb.visible = false;
    st.sp.fill(0);
    st.view[0] = st.view[1] = 0;
    const m = mesh.userData.heldGun,
        g = (m && m.userData.isKar98k ? m : heldKar98kModel).userData.gun;
    g.press = 0;
    g.feeding = false;
    g.trig = 0;
    if (!g.chambered && g.magAmmo > 0) {
        g.magAmmo--;
        g.chambered = true;
        g.cocked = true;
    }
    g.casing = false;
    g.open = !g.chambered;
    g.lift = g.pull = g.open ? 1 : 0;
    if (g.open) g.cocked = true;
}
// 親指: 手は箱なので、弾やクリップをつまむ間だけ、右手から指を1本出す。つまんでいる間は弾の横、押す時は一番上の弾の上
const K98_THUMB = { len: 0.054, a: new THREE.Vector3(), b: new THREE.Vector3() };
function k98Thumb(data, gd, st, RH, S) {
    const c = st.clip,
        t = st.t,
        clip = c === 'clip',
        rnd = c === 'round',
        k = _k98;
    let m = st.thumb;
    if (!(clip && t > 0.36 && t < 1.56) && !(rnd && t > 0.19)) {
        if (m) m.visible = false;
        return;
    }
    if (!m) {
        m = st.thumb = new THREE.Mesh(
            k98Box(0.021, 1, 0.023, 0.004),
            data.armWrists[HAND_IDX_RIGHT].children.find((o) => o.isMesh && o.geometry.type === 'BoxGeometry').material
        );
        m.castShadow = true;
    }
    const attach = data.gunAttachPoints[HAND_IDX_RIGHT];
    if (m.parent !== attach) attach.add(m);
    // 指先の行き先(手の座標)
    const tip = K98_THUMB.a,
        root = K98_THUMB.b.set(0, -0.034, 0.03);
    const push = clip
        ? k98Track(
              [
                  [0.92, 0],
                  [1.05, 1],
                  [1.46, 1],
                  [1.56, 0],
              ],
              t
          )
        : k98Track(
              [
                  [0.38, 0],
                  [0.43, 1],
              ],
              t
          );
    const y = clip
        ? K98_GEO.clipY + K98_CLIP_PITCH * 4 + 0.006 - k98Track(K98_CLIPS.clip.press, t) * K98_CLIP_PITCH * 5
        : K98_GEO.magY + 0.013;
    tip.set(-0.002, y + 0.007, K98_GEO.clipZ + 0.018)
        .multiplyScalar(K98_SCALE)
        .applyMatrix4(k.G)
        .sub(k.c.set(S[0], S[1], S[2]))
        .sub(RH.p)
        .applyQuaternion(k.q1.copy(RH.q).invert());
    const hold = k.d;
    if (st.prop)
        hold.set(-0.004, clip ? K98_CLIP_PITCH * 2.4 : 0.002, 0.016)
            .multiplyScalar(K98_SCALE)
            .applyQuaternion(st.prop.quaternion)
            .add(st.prop.position);
    else hold.copy(tip);
    if (st.prop) tip.lerpVectors(hold, tip, st.propKind === 'round' ? push : 0);
    else if (clip && push < 1) tip.lerpVectors(root, tip, 0.35 + 0.65 * push);
    const v = k.a.subVectors(tip, root),
        L = Math.min(0.105, v.length());
    v.normalize();
    m.visible = L > 0.01;
    m.scale.set(1, L, 1);
    m.position.copy(root).addScaledVector(v, L / 2);
    m.quaternion.setFromUnitVectors(k.b.set(0, 1, 0), v);
}
function k98DropProp(st) {
    if (st.prop && st.prop.parent) st.prop.parent.remove(st.prop);
    st.prop = null;
    st.propKind = '';
}

// ---------- 撃つ・リロード ----------
function tryFireKar98k() {
    if (pvp.isDown || duelFreezeMovement || equipAnim.state !== 'idle') return;
    const gd = heldKar98kModel.userData,
        g = gd.gun,
        st = k98State(player);
    if (k98Looking(st)) {
        k98Reset(player);
        k98ApplyParts(gd);
    }
    if (st.clip === 'open' || st.clip === 'round') {
        st.stop = true;
        return;
    } // 今の1発を入れたら閉めて撃てるようにする
    if (st.clip === 'bolt' && st.t >= K98.fireReadyAt) {
        st.clip = null;
    }
    if (st.clip || st.boltIn >= 0) return;
    if (!g.chambered) {
        if (performance.now() - st.dry > 250) {
            st.dry = performance.now();
            k98Sound('dry');
            g.trig = 1;
        }
        return;
    } // リロードはRだけで始まる

    k98Sound('shot');
    triggerMuzzleFlashFX(gd);
    startBarrelSmoke(gd);
    crosshairKick = 13;
    addWeaponBloom('kar98k');
    const shot = fireBulletShot(gd, 'kar98k', state.adsActive ? 0 : K98.hipSpread * (state.crouching ? 0.6 : 1));
    broadcastFireEvent('kar98k', Object.assign(bulletShotPayload(shot), { m: g.magAmmo }));
    g.chambered = false;
    g.casing = true;
    g.cocked = false;
    g.trig = 1;
    st.boltIn = K98.boltDelay;
    st.fired = 0;
    const s = Math.random() < 0.5 ? -1 : 1,
        a = 1 - 0.35 * st.ads; // 反動: 肩へ押され、銃口が跳ね、少しねじれる
    k98Kick(st, [0.1 * s * a, 0.3 * a, -2.3 * (1 - 0.35 * st.ads), 2.7 * a, 0.35 * s * a, 1.1 * s * a]);
    st.view[1] += state.adsActive ? 0.03 : 0.022;
    st.viewYaw = (Math.random() - 0.5) * 0.01;
    st.view[0] += st.viewYaw;
    triggerCameraShake(0.06);
    updateAmmoUI();
}
function triggerKar98kReload() {
    if (!isKar98kHeld() || equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement) return;
    const gd = heldKar98kModel.userData,
        g = gd.gun,
        st = k98State(player);
    if (k98Reloading()) return;
    if (k98Looking(st)) {
        k98Reset(player);
        k98ApplyParts(gd);
    }
    if (st.clip || st.boltIn >= 0) {
        st.q = true;
        return;
    } // ボルト操作の途中なら、終わってから
    const have = g.magAmmo + (g.chambered ? 1 : 0),
        need = K98.magSize - have;
    if (need <= 0) return;
    if (!canReloadWithReserve(g, need)) return;
    if (state.adsActive) setAdsActive(false);
    const can = duelReserveGrantable(g, need);
    st.stop = false;
    if (have === 0 && can >= K98.magSize) k98Play(st, 'clip');
    else {
        st.need = can;
        k98Play(st, g.open ? 'round' : 'open');
    }
    broadcastEvent('reload', 'kar98k', { chamberWasLive: g.chambered, m: g.magAmmo, n: can });
}

// ---------- 出来事(音・弾の出入り・銃への衝撃) ----------
function k98Event(name, st, mesh, gd, local) {
    const g = gd.gun,
        snd = (n, v) => {
            if (local) k98Sound(n, v);
            else if (player.position.distanceTo(mesh.position) < 14) snxAt(mesh.position, () => k98Sound(n, 0.4));
        };
    switch (name) {
        case 'lift':
            snd('lift');
            k98Kick(st, [0, 0.1, 0, 0.12, 0, -0.55]);
            g.cocked = true;
            break;
        case 'slideBack':
            snd('slideBack');
            break;
        case 'stopBack':
            snd('stopBack');
            k98Kick(st, [0, -0.06, -0.62, 0.55, -0.1, -0.25]);
            break;
        case 'slideFwd':
            snd('slideFwd');
            break;
        case 'eject':
            if (g.casing) {
                g.casing = false;
                k98EjectCase(gd, local);
            }
            break;
        case 'feed':
            if (g.magAmmo > 0 && !g.chambered) {
                g.magAmmo--;
                g.chambered = true;
                g.feeding = true;
            }
            break;
        case 'chamber':
            k98Kick(st, [0, 0, 0.42, -0.35, 0, 0]);
            g.feeding = false;
            g.open = false;
            break;
        case 'chamber0':
            k98Kick(st, [0, 0, 0.2, -0.18, 0, 0]);
            break;
        case 'lock':
            snd('lock');
            k98Kick(st, [0, -0.2, 0, -0.22, 0, 0.75]);
            if (local) updateAmmoUI();
            break;
        case 'cloth':
            snd('cloth');
            break;
        case 'grip':
            snd('grip', 0.7);
            k98Kick(st, [0.03, 0.02, 0, 0, 0, 0.1]);
            break;
        case 'tick':
            snd('tick');
            k98Kick(st, [0, -0.09, 0, -0.1, 0, 0]);
            break;
        case 'push':
            k98Kick(st, [0, -0.16, 0, -0.18, 0, 0]);
            break;
        case 'takeClip':
            k98DropProp(st);
            st.prop = buildK98Clip();
            st.propKind = 'clip';
            break;
        case 'seatClip':
            snd('clipIn');
            k98Kick(st, [0, -0.22, 0.05, -0.28, 0, 0.12]);
            if (st.prop) {
                const c = st.prop;
                if (c.parent) c.parent.remove(c);
                c.scale.setScalar(1);
                c.quaternion.identity();
                c.position.set(0, K98_GEO.clipY, K98_GEO.clipZ);
                gd.body.add(c);
                st.stuck = c;
                st.prop = null;
                st.propKind = '';
            }
            break;
        case 'loaded':
            g.magAmmo = K98.magSize;
            if (local) {
                duelReserveConsume(g, K98.magSize);
                updateAmmoUI();
            }
            snd('roundIn');
            if (st.stuck) for (const r of st.stuck.userData.rounds) r.visible = false;
            break;
        case 'popClip':
            if (st.stuck) {
                k98ThrowProp(gd, st.stuck, [-0.45, 1.75, -0.3]);
                st.stuck = null;
                snd('clipPing');
            }
            break;
        case 'unchamber':
            if (g.chambered) {
                g.chambered = false;
                g.magAmmo++;
            }
            g.open = true;
            break;
        case 'takeRound':
            k98DropProp(st);
            st.prop = buildK98Round();
            st.propKind = 'round';
            break;
        case 'roundIn':
            snd('roundIn');
            k98DropProp(st);
            k98Kick(st, [0, -0.2, 0, -0.24, 0, 0.1]);
            if (g.magAmmo < K98.magSize) {
                g.magAmmo++;
                st.need--;
                if (local) {
                    duelReserveConsume(g, 1);
                    updateAmmoUI();
                }
            }
            break;
    }
}
function k98NextClip(st, g) {
    // 1つ終わった後
    const c = st.clip;
    st.clip = null;
    k98DropProp(st);
    if (c === 'boltOpen') g.open = true;
    if (c === 'open' || c === 'round') {
        k98Play(st, st.need > 0 && !st.stop && g.magAmmo < K98.magSize ? 'round' : 'close');
        return;
    }
    if (c === 'close') st.stop = false;
}
function k98Advance(st, mesh, gd, dt, local) {
    const g = gd.gun;
    if (st.boltIn >= 0) {
        st.boltIn -= dt;
        if (st.boltIn < 0) {
            k98Play(st, g.magAmmo > 0 ? 'bolt' : 'boltOpen');
            st.t = -st.boltIn;
            st.boltIn = -1;
        }
    } else if (st.clip) st.t += dt * (st.clip === 'bolt' || st.clip === 'boltOpen' ? K98.boltRate : 1);
    if (!st.clip) return;
    for (let guard = 0; guard < 4 && st.clip; guard++) {
        const C = K98_CLIPS[st.clip];
        while (st.evi < C.ev.length && C.ev[st.evi][0] <= st.t) k98Event(C.ev[st.evi++][1], st, mesh, gd, local);
        g.lift = C.lift ? k98Track(C.lift, st.t) : g.lift;
        g.pull = C.pull ? k98Track(C.pull, st.t) : g.pull;
        g.press = (st.clip === 'round' || st.clip === 'inspectE') && C.press ? k98Track(C.press, st.t) : 0;
        if (st.stuck && st.clip === 'clip') {
            const p = k98Track(C.press, st.t) * K98_CLIP_PITCH * 5;
            st.stuck.userData.rounds.forEach((r, i) => {
                r.position.y = i * K98_CLIP_PITCH - p;
                r.visible = r.visible && r.position.y > -0.02;
            });
        }
        if (st.t < C.dur) break;
        const over = st.t - C.dur;
        k98NextClip(st, g);
        if (st.clip) st.t = over;
    }
}
// 薬莢とクリップは、右上へ回りながら飛ぶ(床で跳ねる処理は本体と同じ物を使う)
const _k98V = new THREE.Vector3(),
    _k98Q = new THREE.Quaternion();
function k98Fling(gd, mesh, local3, vel, spin) {
    gd.body.updateWorldMatrix(true, false);
    gd.body.getWorldQuaternion(_k98Q);
    mesh.position.copy(gd.body.localToWorld(new THREE.Vector3(...local3)));
    mesh.quaternion.copy(_k98Q);
    mesh.scale.setScalar(gd.ik.scale);
    scene.add(mesh);
    activeCasings.push({
        mesh,
        vel: new THREE.Vector3(...vel).applyQuaternion(_k98Q),
        rotVel: new THREE.Vector3(...spin),
        bounces: 0,
    });
}
function k98EjectCase(gd, local) {
    const R = () => Math.random() - 0.5;
    k98Fling(
        gd,
        buildK98Round(true),
        [-0.012, 0.012, 0.03],
        [-1.9 + R() * 0.5, 1.75 + R() * 0.4, -0.55 + R() * 0.4],
        [R() * 10, 14 + R() * 8, R() * 10]
    );
    if (local)
        setTimeout(() => {
            try {
                gunAudio.playShellBounce();
            } catch (e) {}
        }, 520);
}
function k98ThrowProp(gd, obj, vel) {
    const p = obj.position.toArray();
    if (obj.parent) obj.parent.remove(obj);
    k98Fling(gd, obj, p, [vel[0] * 2 + (Math.random() - 0.5) * 0.3, vel[1], vel[2] * 1.4], [9, 3, 11]);
}

function updateKar98k(delta) {
    const gd = heldKar98kModel.userData,
        g = gd.gun,
        st = k98State(player);
    if (!isKar98kHeld() || pvp.isDown) {
        if (st.clip || st.boltIn >= 0 || st.prop || st.stuck) {
            k98Reset(player);
            k98ApplyParts(gd);
        }
        st.q = false;
        return;
    }
    g.trig = (g.trig || 0) * (1 - smoothK(delta, 14));
    if (equipAnim.state === 'holster' && (st.clip || st.boltIn >= 0)) k98Reset(player);
    if (k98Looking(st) && (state.adsActive || state.sliding)) k98Reset(player);
    if (state.adsActive && k98Reloading()) setAdsActive(false);
    k98Advance(st, player, gd, delta, true);
    if (!st.clip && st.boltIn < 0 && st.q) {
        st.q = false;
        triggerKar98kReload();
    } // ボルト操作の途中にRを押していた分
    // 反動で上がった視点は、7割ほど自分で戻る
    const V = st.view,
        up = V[1] * smoothK(delta, 26),
        sd = V[0] * smoothK(delta, 26);
    V[1] -= up;
    V[0] -= sd;
    st.back = (st.back || 0) + up * 0.7;
    const dn = st.back * smoothK(delta, 5);
    st.back -= dn;
    state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch + up - dn));
    state.yaw += sd;
}
