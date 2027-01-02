// スナイパー
// スナイパー(作り直し): 動きの台本と進行。姿勢の計算(両手のIK)は poseKar98k を共用する。相手側も同じ台本を進める(awmRemoteEvent)
// 性能は本体のまま: ボルト1.08秒・弾を残した装填2.92秒・空からの装填4.00秒・胴50/頭150・4発+薬室1発
const AWM = { boltDelay: 0.14, boltDur: RIFLE_BOLT_CYCLE_DURATION, magDur: 2.92, emptyDur: 4.0, inspectDur: 5.7 };
Object.assign(K98_SND, {
    magClick: [
        { n: 'bandpass', f0: 2100, f1: 1500, q: 3, d: 0.05, g: 0.85 },
        { f0: 480, f1: 330, w: 'triangle', d: 0.05, g: 0.26 },
    ],
    magOut: [
        { n: 'bandpass', f0: 1500, f1: 2700, q: 1.4, d: 0.13, a: 0.03, g: 0.42 },
        { n: 'bandpass', f0: 900, f1: 600, q: 2, d: 0.06, g: 0.45, t: 0.02 },
    ],
    magIn: [
        { n: 'bandpass', f0: 2400, f1: 1300, q: 1.6, d: 0.09, a: 0.02, g: 0.5 },
        { n: 'bandpass', f0: 1150, f1: 700, q: 2, d: 0.08, g: 1.0, t: 0.05 },
        { f0: 260, f1: 140, w: 'triangle', d: 0.11, g: 0.55, t: 0.05 },
    ],
    magTap: [
        { n: 'lowpass', f0: 1300, f1: 300, d: 0.07, g: 1.0 },
        { n: 'bandpass', f0: 2700, f1: 1900, q: 4, d: 0.04, g: 0.6, t: 0.006 },
        { f0: 210, f1: 110, w: 'triangle', d: 0.09, g: 0.45 },
    ],
});
const AWM_HANDS = {
    grip: { gun: 1, p: [-0.006, -0.096, -0.082], d: [0.2, 0.34, 0.92], z: [0.14, -0.92, 0.32] },
    knobUnder: { knob: 1, p: [-0.04, -0.024, -0.016], d: [0.78, 0.45, 0.43], z: [-0.45, -0.05, 0.89] },
    knobOver: { knob: 1, p: [-0.048, -0.038, -0.021], d: [0.7, 0.42, 0.58], z: [-0.55, -0.2, 0.81] },
    knobPush: { knob: 1, p: [-0.044, -0.032, -0.033], d: [0.58, 0.3, 0.76], z: [-0.65, -0.15, 0.74] },
    knobDown: { knob: 1, p: [-0.049, 0.006, -0.017], d: [0.86, 0.1, 0.5], z: [-0.5, 0.1, 0.86] },
    fore: { gun: 1, p: [0.008, -0.064, 0.295], d: [-0.3, 0.9, 0.3], z: [0.05, -0.28, 0.95] },
    foreBack: { gun: 1, p: [0.008, -0.036, 0.245], d: [-0.3, 0.9, 0.3], z: [0.05, -0.28, 0.95] },
    foreLow: { rig: 1, p: [0.26, -0.52, 0.36], d: [-0.35, 0.1, 0.93], z: [0.4, -0.8, 0.3] },
    magSeat: { gun: 1, p: [0.026, -0.2, 0.116], d: [-0.35, 0.9, -0.25], z: [0.3, -0.15, 0.94] },
    magOut: { gun: 1, p: [0.02, -0.34, 0.13], d: [-0.35, 0.9, -0.25], z: [0.3, -0.15, 0.94] },
    magShow: { gun: 1, p: [-0.05, -0.235, 0.29], d: [-0.62, 0.66, -0.42], z: [0.62, 0.1, 0.78] },
    magPeek: { gun: 1, p: [-0.06, -0.235, 0.28], d: [-0.66, 0.62, -0.42], z: [0.62, 0.1, 0.78] },
    magFling: { gun: 1, p: [-0.02, -0.31, 0.3], d: [-0.55, 0.6, 0.4], z: [0.3, -0.3, 0.9] },
    away: { rig: 1, p: [-0.33, -0.52, 0.26], d: [0.2, -0.3, 0.93], z: [-0.4, -0.85, -0.2] },
    magTapLow: { gun: 1, p: [0.01, -0.29, 0.115], d: [-0.35, 0.55, -0.75], z: [0.9, 0.35, -0.1] },
    magTap: { gun: 1, p: [0.008, -0.205, 0.105], d: [-0.35, 0.55, -0.75], z: [0.9, 0.35, -0.1] },
    pouchL: { rig: 1, p: [0.23, -0.54, 0.32], d: [-0.35, -0.8, 0.48], z: [0.85, -0.45, 0.2] },
};
const AWM_OPEN = [0.004, -0.01, -0.006, 0.03, -0.01, -0.12];
const AWM_CLIPS = {
    // 1発ごと: 起こす→引く(薬莢が飛ぶ)→押す→倒す
    bolt: {
        dur: AWM.boltDur,
        R: [
            [0, 'grip'],
            [0.17, 'knobUnder'],
            [0.3, 'knobOver', 'S'],
            [0.48, 'knobOver', 'L'],
            [0.55, 'knobPush'],
            [0.74, 'knobPush', 'L'],
            [0.85, 'knobDown', 'S'],
            [0.9, 'knobDown', 'L'],
            [1.06, 'grip'],
        ],
        lift: [
            [0.17, 0],
            [0.3, 1, 'I'],
            [0.74, 1],
            [0.86, 0, 'I'],
        ],
        pull: [
            [0.32, 0],
            [0.47, 1, 'I'],
            [0.55, 1],
            [0.74, 0, 'I'],
        ],
        gun: [
            [0, K98_P0],
            [0.18, [0.004, 0.004, 0.01, 0.035, -0.08, -0.05]],
            [0.32, [0.006, 0.026, 0.04, 0.07, -0.17, -0.08]],
            [0.5, [0.006, 0.022, 0.036, 0.1, -0.2, -0.11], 'O'],
            [0.74, [0.004, 0.012, 0.046, 0.045, -0.14, -0.08]],
            [0.87, [0.002, -0.014, -0.006, 0.018, -0.03, -0.04]],
            [1.06, K98_P0],
        ],
        ev: [
            [0.18, 'lift'],
            [0.32, 'slideBack'],
            [0.45, 'eject'],
            [0.47, 'stopBack'],
            [0.56, 'slideFwd'],
            [0.56, 'feed'],
            [0.74, 'chamber'],
            [0.86, 'lock'],
            [1.04, 'grip'],
        ],
    },

    // 最後の1発の後: 引いた所で止まる
    boltOpen: {
        dur: 0.8,
        R: [
            [0, 'grip'],
            [0.17, 'knobUnder'],
            [0.3, 'knobOver', 'S'],
            [0.53, 'knobOver', 'L'],
            [0.78, 'grip'],
        ],
        lift: [
            [0.17, 0],
            [0.3, 1, 'I'],
        ],
        pull: [
            [0.32, 0],
            [0.47, 1, 'I'],
        ],
        gun: [
            [0, K98_P0],
            [0.18, [0.004, 0.004, 0.01, 0.035, -0.08, -0.05]],
            [0.32, [0.006, 0.026, 0.04, 0.07, -0.17, -0.08]],
            [0.5, [0.006, 0.022, 0.036, 0.1, -0.2, -0.11], 'O'],
            [0.78, AWM_OPEN],
        ],
        ev: [
            [0.18, 'lift'],
            [0.32, 'slideBack'],
            [0.45, 'eject'],
            [0.47, 'stopBack'],
        ],
    },

    // 撃ち残しがある時: マガジンを抜いてしまう→新しいのを見せて差す→底を手のひらで叩く
    mag: {
        dur: AWM.magDur,
        R: [[0, 'grip']],
        L: [
            [0, 'fore'],
            [0.36, 'magSeat'],
            [0.5, 'magSeat', 'L'],
            [0.7, 'magOut', 'I'],
            [1.02, 'pouchL'],
            [1.16, 'pouchL', 'L'],
            [1.52, 'magShow'],
            [1.64, 'magShow', 'L'],
            [1.9, 'magOut'],
            [2.08, 'magSeat', 'I'],
            [2.16, 'magSeat', 'L'],
            [2.28, 'magTapLow'],
            [2.38, 'magTap', 'I'],
            [2.44, 'magTap', 'L'],
            [2.8, 'fore'],
        ],
        gun: [
            [0, K98_P0],
            [0.36, [-0.02, 0.06, 0.05, 0.19, -0.56, 0.1]],
            [0.52, [-0.02, 0.054, 0.05, 0.2, -0.56, 0.13]],
            [0.72, [-0.02, 0.078, 0.05, 0.235, -0.56, 0.08]],
            [1.1, [-0.02, 0.06, 0.05, 0.2, -0.52, 0.07]],
            [1.58, [-0.02, 0.066, 0.05, 0.21, -0.6, 0.15]],
            [1.92, [-0.02, 0.06, 0.05, 0.19, -0.56, 0.1]],
            [2.09, [-0.02, 0.084, 0.05, 0.22, -0.56, 0.1], 'I'],
            [2.28, [-0.02, 0.056, 0.05, 0.19, -0.56, 0.1]],
            [2.39, [-0.02, 0.08, 0.05, 0.22, -0.56, 0.06], 'I'],
            [2.84, K98_P0],
            [2.92, K98_P0],
        ],
        ev: [
            [0.02, 'cloth'],
            [0.46, 'magClick'],
            [0.51, 'takeOld'],
            [0.55, 'magOut'],
            [1.08, 'stow'],
            [1.14, 'takeNew'],
            [2.02, 'magIn'],
            [2.08, 'seat'],
            [2.38, 'tap'],
            [2.78, 'grip'],
        ],
    },

    // 空の時: 抜いて横へ放る→弾を確かめて差す→叩く→開いたままのボルトを押して閉める
    empty: {
        dur: AWM.emptyDur,
        R: [
            [0, 'grip'],
            [2.74, 'grip', 'L'],
            [3.02, 'knobPush'],
            [3.16, 'knobPush', 'L'],
            [3.34, 'knobPush', 'L'],
            [3.46, 'knobDown', 'S'],
            [3.52, 'knobDown', 'L'],
            [3.8, 'grip'],
        ],
        L: [
            [0, 'fore'],
            [0.32, 'magSeat'],
            [0.42, 'magSeat', 'L'],
            [0.56, 'magOut', 'I'],
            [0.7, 'magFling', 'L'],
            [1.04, 'pouchL'],
            [1.16, 'pouchL', 'L'],
            [1.54, 'magShow'],
            [1.88, 'magShow', 'L'],
            [2.12, 'magOut'],
            [2.3, 'magSeat', 'I'],
            [2.38, 'magSeat', 'L'],
            [2.48, 'magTapLow'],
            [2.58, 'magTap', 'I'],
            [2.64, 'magTap', 'L'],
            [2.98, 'fore'],
        ],
        lift: [
            [0, 1],
            [3.34, 1],
            [3.47, 0, 'I'],
        ],
        pull: [
            [0, 1],
            [3.16, 1],
            [3.34, 0, 'I'],
        ],
        gun: [
            [0, AWM_OPEN],
            [0.32, [-0.02, 0.06, 0.05, 0.19, -0.56, 0.1]],
            [0.44, [-0.02, 0.054, 0.05, 0.2, -0.56, 0.13]],
            [0.62, [-0.01, 0.084, 0.05, 0.26, -0.48, 0.02], 'O'],
            [1.1, [-0.02, 0.06, 0.05, 0.21, -0.53, 0.07]],
            [1.56, [-0.02, 0.066, 0.05, 0.22, -0.6, 0.15]],
            [1.86, [-0.02, 0.062, 0.05, 0.21, -0.62, 0.18]],
            [2.14, [-0.02, 0.06, 0.05, 0.19, -0.56, 0.1]],
            [2.31, [-0.02, 0.084, 0.05, 0.22, -0.56, 0.1], 'I'],
            [2.48, [-0.02, 0.056, 0.05, 0.19, -0.56, 0.1]],
            [2.59, [-0.02, 0.08, 0.05, 0.22, -0.56, 0.06], 'I'],
            [3.02, [0.01, 0.03, 0.03, 0.13, -0.42, -0.12]],
            [3.16, [0.01, 0.028, 0.026, 0.13, -0.42, -0.15]],
            [3.34, [0.006, 0.01, 0.05, 0.06, -0.26, -0.13]],
            [3.47, [0.004, -0.014, 0.0, 0.03, -0.12, -0.06]],
            [3.82, K98_P0],
            [4.0, K98_P0],
        ],
        ev: [
            [0.02, 'cloth'],
            [0.38, 'magClick'],
            [0.43, 'takeOld'],
            [0.45, 'magOut'],
            [0.68, 'toss'],
            [1.12, 'takeNew'],
            [1.14, 'cloth'],
            [2.24, 'magIn'],
            [2.3, 'seat'],
            [2.58, 'tap'],
            [3.16, 'slideFwd'],
            [3.16, 'feed'],
            [3.34, 'chamber'],
            [3.47, 'lock'],
            [3.78, 'grip'],
        ],
    },

    // 眺める: 右の面を大きく見せる(右手は離す)→その向きのままボルトを引いて薬室を見る→閉める→マガジンを抜いて弾を見る→戻す
    inspect: {
        dur: AWM.inspectDur,
        R: [
            [0, 'grip'],
            [0.3, 'grip', 'L'],
            [0.66, 'away'],
            [1.62, 'away', 'L'],
            [1.92, 'knobUnder'],
            [2.06, 'knobOver'],
            [2.4, 'knobOver', 'L'],
            [2.66, 'away'],
            [3.06, 'away', 'L'],
            [3.34, 'knobPush'],
            [3.5, 'knobPush', 'L'],
            [3.62, 'knobDown'],
            [3.7, 'knobDown', 'L'],
            [4.0, 'grip'],
        ],
        L: [
            [0, 'fore'],
            [0.55, 'foreBack'],
            [3.7, 'foreBack', 'L'],
            [3.98, 'magSeat'],
            [4.06, 'magSeat', 'L'],
            [4.32, 'magPeek'],
            [4.8, 'magPeek', 'L'],
            [5.0, 'magOut'],
            [5.12, 'magSeat', 'I'],
            [5.2, 'magSeat', 'L'],
            [5.56, 'fore'],
        ],
        lift: [
            [1.92, 0],
            [2.08, 1],
            [3.5, 1],
            [3.62, 0, 'I'],
        ],
        pull: [
            [2.12, 0],
            [2.32, 0.95],
            [3.34, 0.95],
            [3.5, 0, 'I'],
        ],
        gun: [
            [0, K98_P0],
            [0.62, [0.06, 0.05, 0.06, 0.12, -0.9, 0.02]],
            [1.12, [0.07, 0.064, 0.07, 0.19, -1.04, 0.12]],
            [1.66, [0.07, 0.06, 0.06, 0.15, -0.94, -0.06]],
            [2.1, [0.04, 0.05, 0.05, 0.14, -0.7, -0.18]],
            [2.4, [0.04, 0.05, 0.04, 0.16, -0.7, -0.26]],
            [2.76, [0.03, 0.01, 0.04, 0.06, -0.64, 0.62]],
            [3.1, [0.03, 0.008, 0.04, 0.055, -0.63, 0.64]],
            [3.5, [0.03, 0.04, 0.06, 0.11, -0.6, -0.2]],
            [3.64, [0.01, 0.03, 0.04, 0.13, -0.54, -0.06]],
            [4.0, [-0.02, 0.06, 0.05, 0.19, -0.56, 0.1]],
            [4.36, [-0.02, 0.066, 0.05, 0.21, -0.6, 0.15]],
            [4.8, [-0.02, 0.064, 0.05, 0.205, -0.61, 0.16]],
            [5.13, [-0.02, 0.084, 0.05, 0.22, -0.56, 0.1], 'I'],
            [5.6, K98_P0],
            [5.7, K98_P0],
        ],
        ev: [
            [0.05, 'cloth'],
            [0.5, 'cloth'],
            [1.94, 'lift'],
            [2.14, 'slideBack'],
            [2.32, 'stopBack'],
            [3.36, 'slideFwd'],
            [3.5, 'chamber0'],
            [3.62, 'lock'],
            [3.98, 'grip'],
            [4.02, 'magClick'],
            [4.07, 'takeOld'],
            [4.1, 'magOut'],
            [5.07, 'magIn'],
            [5.12, 'back'],
            [5.54, 'grip'],
        ],
    },

    // 弾が無い時の眺め: 開きっぱなしのボルトを見せる→傾けて空の薬室をのぞく→マガジンを抜いて、振っても何も無い→戻して叩く(ボルトは開いたまま終わる)
    inspectE: {
        dur: 5.6,
        R: [
            [0, 'grip'],
            [0.24, 'grip', 'L'],
            [0.6, 'away'],
            [2.1, 'away', 'L'],
            [2.44, 'grip'],
        ],
        L: [
            [0, 'fore'],
            [0.5, 'foreBack'],
            [2.3, 'foreBack', 'L'],
            [2.6, 'magSeat'],
            [2.68, 'magSeat', 'L'],
            [2.94, 'magOut', 'I'],
            [3.16, 'magPeek'],
            [3.52, 'magPeek', 'L'],
            [3.62, 'magFling'],
            [3.72, 'magPeek'],
            [3.82, 'magFling'],
            [3.92, 'magPeek'],
            [4.28, 'magPeek', 'L'],
            [4.52, 'magOut'],
            [4.66, 'magSeat', 'I'],
            [4.72, 'magSeat', 'L'],
            [4.84, 'magTapLow'],
            [4.94, 'magTap', 'I'],
            [5.0, 'magTap', 'L'],
            [5.4, 'fore'],
        ],
        lift: [[0, 1]],
        pull: [[0, 1]],
        gun: [
            [0, AWM_OPEN],
            [0.56, [0.06, 0.05, 0.06, 0.12, -0.9, 0.02]],
            [1.0, [0.066, 0.058, 0.066, 0.17, -0.98, 0.1]],
            [1.4, [0.03, 0.012, 0.04, 0.06, -0.64, 0.62]],
            [1.86, [0.03, 0.008, 0.04, 0.05, -0.62, 0.68]],
            [2.02, [0.03, 0.012, 0.04, 0.066, -0.64, 0.64]],
            [2.5, [-0.02, 0.06, 0.05, 0.19, -0.56, 0.1]],
            [2.7, [-0.02, 0.054, 0.05, 0.2, -0.56, 0.13]],
            [2.96, [-0.02, 0.074, 0.05, 0.23, -0.56, 0.08]],
            [3.3, [-0.02, 0.064, 0.05, 0.205, -0.61, 0.16]],
            [4.28, [-0.02, 0.062, 0.05, 0.205, -0.62, 0.18]],
            [4.54, [-0.02, 0.06, 0.05, 0.19, -0.56, 0.1]],
            [4.67, [-0.02, 0.084, 0.05, 0.22, -0.56, 0.1], 'I'],
            [4.84, [-0.02, 0.056, 0.05, 0.19, -0.56, 0.1]],
            [4.95, [-0.02, 0.08, 0.05, 0.22, -0.56, 0.06], 'I'],
            [5.5, AWM_OPEN],
            [5.6, AWM_OPEN],
        ],
        ev: [
            [0.05, 'cloth'],
            [1.1, 'cloth'],
            [1.88, 'dry'],
            [2.42, 'grip'],
            [2.64, 'magClick'],
            [2.69, 'takeOld'],
            [2.72, 'magOut'],
            [3.62, 'cloth'],
            [3.82, 'cloth'],
            [4.6, 'magIn'],
            [4.66, 'back'],
            [4.94, 'tap'],
            [5.38, 'grip'],
        ],
    },
};
const AWM_HOLD = {
    // 左右    上下    前後   上向き 左向き  傾き
    fp: [0.135, -0.18, 0.455, 0.025, -0.15, -0.26], // 画面の左寄りに置いて、ボルトのある右側を見せる
    fpRun: [0.13, -0.25, 0.48, 0.26, -0.82, -0.14],
    fpDown: [-0.17, -0.43, 0.3, -0.62, 0.3, -0.5],
    tp: [-0.235, -0.02, 0.29, 0.0, 0.09, -0.05],
    tpRun: [-0.08, -0.19, 0.34, 0.42, 0.95, 0.1],
    tpDown: [-0.24, -0.33, 0.2, -0.7, 0.25, -0.3],
};
const AWM_IK = {
    state: 'awm',
    scale: AWM_SCALE,
    geo: AWM_GEO,
    hands: AWM_HANDS,
    clips: AWM_CLIPS,
    hold: AWM_HOLD,
    eyeRelief: 0.4,
    openPose: AWM_OPEN,
    apply: awmApplyParts,
    scoped: true,
    stretch: 2.15,
    seats: { mag: { seat: 'magSeat', at: AWM_GEO.mag, hand: 1 } },
};
WEAPON_REGISTRY.sniper.scale = AWM_SCALE;
WEAPON_REGISTRY.sniper.armStretch = 1.0;
WEAPON_REGISTRY.sniper.drawPoseConfig = AR_DRAW_POSE_CONFIG;
WEAPON_REGISTRY.sniper.aimPoseConfig = Object.assign({ poseSpeed: 14 }, AR_DRAW_POSE_CONFIG); // 腕はIKが毎フレーム決めるので、最初の1フレームだけ

function awmReloading() {
    const c = k98State(player, 'awm').clip;
    return c === 'mag' || c === 'empty';
}

// 途中で止める(武器を替えた・倒れた)。弾の数は変えない: 薬室が空なら、次に構えた時にボルト操作をやり直す
function awmReset(mesh, gd) {
    const st = k98State(mesh, 'awm'),
        g = gd.gun;
    st.clip = null;
    st.boltIn = -1;
    st.q = false;
    k98DropProp(st);
    st.sp.fill(0);
    g.magOut = false;
    g.feeding = false;
    g.isBolting = false;
    g.trig = 0;
    g.open = !g.chambered && !g.casingInChamber && g.magAmmo <= 0;
    g.lift = g.pull = g.open ? 1 : 0;
    awmApplyParts(gd);
}

function tryFireRifle() {
    if (pvp.isDown || duelFreezeMovement || equipAnim.state !== 'idle') return;
    const gd = heldRifleModel.userData,
        g = gd.gun,
        st = k98State(player, 'awm');
    if (k98Looking(st)) awmReset(player, gd);
    if (st.clip || st.boltIn >= 0) return;
    if (!g.chambered) {
        gunAudio.playDryClick();
        g.trig = 1;
        return;
    }
    gunAudio.playGunshot();
    triggerRifleMuzzleFlashFX(gd);
    startBarrelSmoke(gd);
    crosshairKick = 12;
    addWeaponBloom('sniper');
    broadcastFireEvent(
        'sniper',
        Object.assign(bulletShotPayload(fireBulletShot(gd, 'sniper', state.adsActive ? 0 : SNIPER_HIP_SPREAD_ANGLE)), {
            m: g.magAmmo,
        })
    );
    g.chambered = false;
    g.casingInChamber = true;
    g.trig = 1;
    g.isBolting = true;
    st.boltIn = AWM.boltDelay;
    const s = Math.random() < 0.5 ? -1 : 1;
    k98Kick(st, [0.1 * s, 0.36, -2.7, 3.1, 0.35 * s, 1.0 * s]);
    updateAmmoUI();
}
INSP_OF.sniper = {
    on: () => k98Looking(k98State(player, 'awm')),
    stop: () => awmReset(player, heldRifleModel.userData),
    start: () => {
        const st = k98State(player, 'awm');
        if (!st.clip && st.boltIn < 0) {
            const g = heldRifleModel.userData.gun;
            k98Play(st, g.open ? 'inspectE' : 'inspect');
            broadcastFireEvent('sniper', { ins: 1, m: g.open ? 0 : 1 });
        }
    },
}; // 虫眼鏡ボタン

function reloadRifle() {
    if (!isHolding('sniper') || pvp.isDown || duelFreezeMovement || equipAnim.state !== 'idle') return;
    const g = heldRifleModel.userData.gun,
        st = k98State(player, 'awm');
    if (awmReloading()) return;
    if (k98Looking(st)) awmReset(player, heldRifleModel.userData);
    if (st.clip || st.boltIn >= 0) {
        st.q = true;
        return;
    } // ボルト操作の途中なら、終わってから
    if (g.magAmmo >= g.maxAmmo && g.chambered) return;
    if (!canReloadWithReserve(g, g.maxAmmo - g.magAmmo)) return;
    if (state.adsActive) setAdsActive(false);
    k98Play(st, g.open ? 'empty' : 'mag');
    broadcastReloadEvent('sniper', g.chambered);
}

function awmEvent(name, st, mesh, gd, local) {
    const g = gd.gun,
        snd = (n, v) => {
            if (local) k98Sound(n, v);
            else if (player.position.distanceTo(mesh.position) < 14) snxAt(mesh.position, () => k98Sound(n, 0.4));
        };
    switch (name) {
        case 'lift':
            snd('lift');
            k98Kick(st, [0, 0.1, 0, 0.12, 0, -0.55]);
            break;
        case 'slideBack':
        case 'slideFwd':
        case 'cloth':
            snd(name);
            break;
        case 'stopBack':
            snd('stopBack');
            k98Kick(st, [0, -0.06, -0.62, 0.55, -0.1, -0.25]);
            break;
        case 'eject':
            if (g.casingInChamber) {
                g.casingInChamber = false;
                awmEjectCase(gd, local);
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
        case 'grip':
            snd('grip', 0.7);
            k98Kick(st, [0.03, 0.02, 0, 0, 0, 0.1]);
            break;
        case 'magClick':
            snd('magClick');
            k98Kick(st, [0, 0.08, 0, 0.12, 0, 0.18]);
            break;
        case 'magOut':
            snd('magOut');
            k98Kick(st, [0, -0.2, 0, -0.18, 0, 0.12]);
            break;
        case 'takeOld':
            k98DropProp(st);
            st.prop = buildAwmMag();
            st.prop.userData.setRounds(g.magAmmo);
            st.propKind = 'mag';
            g.magOut = true;
            break;
        case 'stow':
            k98DropProp(st);
            snd('cloth');
            break;
        case 'toss':
            awmTossMag(st, mesh);
            snd('cloth');
            break;
        case 'takeNew':
            k98DropProp(st);
            st.prop = buildAwmMag();
            st.prop.userData.setRounds(
                Math.min(g.maxAmmo, g.magAmmo + (local ? duelReserveGrantable(g, g.maxAmmo - g.magAmmo) : g.maxAmmo))
            );
            st.propKind = 'mag';
            break;
        case 'magIn':
            snd('magIn');
            break;
        case 'seat':
            k98DropProp(st);
            g.magOut = false;
            k98Kick(st, [0, 0.42, 0, 0.45, 0, -0.3]);
            {
                const n = local ? duelReserveGrantable(g, g.maxAmmo - g.magAmmo) : g.maxAmmo - g.magAmmo;
                g.magAmmo += n;
                if (local) {
                    duelReserveConsume(g, n);
                    updateAmmoUI();
                }
            }
            break;
        case 'back':
            k98DropProp(st);
            g.magOut = false;
            k98Kick(st, [0, 0.36, 0, 0.4, 0, -0.25]);
            break;
        case 'dry':
            snd('dry', 0.5);
            break;
        case 'tap':
            snd('magTap');
            k98Kick(st, [0, 0.5, 0, 0.6, 0, -0.35]);
            break;
    }
}

function awmEjectCase(gd, local) {
    const R = () => Math.random() - 0.5;
    k98Fling(
        gd,
        buildAwmRound(true),
        [-0.016, 0.014, 0.04],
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

function awmTossMag(st, mesh) {
    // 空のマガジンは、手の勢いのまま左下へ放る
    const m = st.prop;
    if (!m || !m.parent) return;
    m.updateWorldMatrix(true, false);
    const p = new THREE.Vector3(),
        q = new THREE.Quaternion(),
        s = new THREE.Vector3();
    m.matrixWorld.decompose(p, q, s);
    m.parent.remove(m);
    m.position.copy(p);
    m.quaternion.copy(q);
    m.scale.copy(s);
    scene.add(m);
    st.prop = null;
    st.propKind = '';
    activeCasings.push({
        mesh: m,
        vel: new THREE.Vector3(1.5, -0.2, 0.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), mesh.rotation.y),
        rotVel: new THREE.Vector3(3, 2, -6),
        bounces: 0,
    });
}

function awmAdvance(st, mesh, gd, dt, local) {
    const g = gd.gun;
    if (st.boltIn >= 0) {
        st.boltIn -= dt;
        if (st.boltIn < 0) {
            k98Play(st, g.magAmmo > 0 ? 'bolt' : 'boltOpen');
            st.t = -st.boltIn;
            st.boltIn = -1;
        }
    } // 相手側は撃った合図だけで同じ動きを進めるので、ボルトの合図は送らない
    else if (st.clip) st.t += dt;
    if (!st.clip) return;
    const C = AWM_CLIPS[st.clip];
    while (st.evi < C.ev.length && C.ev[st.evi][0] <= st.t) awmEvent(C.ev[st.evi++][1], st, mesh, gd, local);
    if (C.lift) g.lift = k98Track(C.lift, st.t);
    if (C.pull) g.pull = k98Track(C.pull, st.t);
    if (st.t >= C.dur) {
        if (st.clip === 'boltOpen') g.open = true;
        st.clip = null;
        k98DropProp(st);
    }
}

function updateSniperAutoBolt(delta) {
    // 毎フレーム
    const gd = heldRifleModel.userData,
        g = gd.gun,
        st = k98State(player, 'awm');
    const on = st.clip || st.boltIn >= 0 || st.prop;
    if (!isHolding('sniper') || pvp.isDown || equipAnim.state === 'holster') {
        if (on) awmReset(player, gd);
        return;
    }
    g.trig = (g.trig || 0) * (1 - smoothK(delta, 14));
    if (k98Looking(st) && (state.adsActive || state.sliding)) awmReset(player, gd);
    if (state.adsActive && awmReloading()) setAdsActive(false);

    // 途中で持ち替えて薬室が空のままなら、構え直した所でボルトを操作する
    if (
        !st.clip &&
        st.boltIn < 0 &&
        !g.chambered &&
        (g.casingInChamber || g.magAmmo > 0) &&
        equipAnim.state === 'idle' &&
        !duelFreezeMovement
    )
        st.boltIn = 0;
    awmAdvance(st, player, gd, delta, true);
    g.isBolting = st.boltIn >= 0 || st.clip === 'bolt' || st.clip === 'boltOpen';
    if (!st.clip && st.boltIn < 0 && st.q) {
        st.q = false;
        reloadRifle();
    }
}

// 通信: 相手のスナイパー
function awmRemoteEvent(entry, gd, data) {
    const m = entry.mesh,
        g = gd.gun,
        st = k98State(m, 'awm');
    if (!gd.isAwm || m.userData.heldGun !== entry.weaponModel) return;
    const n = typeof data.m === 'number' ? Math.max(0, Math.min(g.maxAmmo, data.m | 0)) : -1,
        busy = !!st.clip || st.boltIn >= 0;
    if (data.type === 'fire') {
        if (data.ins) {
            if (!busy) {
                if (n === 0) {
                    g.magAmmo = 0;
                    g.chambered = g.casingInChamber = false;
                    g.open = true;
                    g.lift = g.pull = 1;
                }
                k98Play(st, n === 0 ? 'inspectE' : 'inspect');
            }
            return;
        }
        if (busy) awmReset(m, gd);
        if (n >= 0) g.magAmmo = n;
        g.open = false;
        g.lift = g.pull = 0;
        g.chambered = false;
        g.casingInChamber = true;
        g.trig = 1;
        st.boltIn = AWM.boltDelay;
        gunAudio.playGunshot();
        triggerRifleMuzzleFlashFX(gd);
        startBarrelSmoke(gd);
        spawnRemoteBulletsFromEvent(data);
        k98Kick(st, [0.05, 0.3, -2.2, 2.4, 0.2, 0.8]);
    } else if (data.type === 'reload') {
        if (busy) awmReset(m, gd);
        if (n >= 0) g.magAmmo = n;
        g.casingInChamber = false;
        g.chambered = !!data.chamberWasLive;
        if (!g.chambered) g.magAmmo = 0;
        g.open = !g.chambered;
        g.lift = g.pull = g.open ? 1 : 0;
        k98Play(st, g.open ? 'empty' : 'mag');
    }
}

let weaponPhotoStarted = false;
var weaponPhotosDone = false,
    weaponPhotoWaiters = [];
function whenWeaponPhotosDone(cb) {
    if (weaponPhotosDone) cb();
    else weaponPhotoWaiters.push(cb);
}

function startWeaponPhotoIcons() {
    if (weaponPhotoStarted) return;
    weaponPhotoStarted = true;
    const keys = [];
    for (const cat of LOADOUT_CATEGORIES) for (const w of cat.weapons) if (!WEAPON_PHOTO_SKIP[w]) keys.push(w);
    let i = 0;
    const step = () => {
        let rendered = false;
        while (i < keys.length && !rendered) {
            const k = keys[i++];
            if (blStaticWeapon[k]) {
                weaponPhotoIcons[k] = blStaticWeapon[k];
                continue;
            }
            const hit = blPhotoCacheGet('w:' + k);
            if (hit) {
                weaponPhotoIcons[k] = hit;
                continue;
            }
            let url = null;
            try {
                url = renderWeaponPhoto(k);
            } catch (e) {
                console.warn('[写真] ' + k, e);
            }
            if (url) {
                weaponPhotoIcons[k] = url;
                blPhotoCachePut('w:' + k, url);
            }
            rendered = true;
        }
        if (rendered || i < keys.length) {
            requestAnimationFrame(step);
            return;
        }
        if (weaponPhotoRig) {
            weaponPhotoRig.target.dispose();
            weaponPhotoRig = null;
        }
        renderSlotBarIcons();
        if (typeof loadoutScreenOpen !== 'undefined' && loadoutScreenOpen) renderLoadoutScreen();
        weaponPhotosDone = true;
        const ws = weaponPhotoWaiters;
        weaponPhotoWaiters = [];
        ws.forEach((cb) => {
            try {
                cb();
            } catch (e) {
                console.warn(e);
            }
        });
    };

    // 撮影済みの画像を先に全部読む(読めたものは撮らない)
    blStaticPreload(keys, DUEL_MAPS).then(
        () => requestAnimationFrame(step),
        () => requestAnimationFrame(step)
    );
}

function shuffleIconSvg(cls) {
    return (
        '<svg class="' +
        (cls || 'slot-icon') +
        '" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M6 20 H22 L44 44 H58" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />' +
        '<path d="M48 36 L58 44 L48 52" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />' +
        '<path d="M6 44 H22 L44 20 H58" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />' +
        '<path d="M48 12 L58 20 L48 28" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />' +
        '</svg>'
    );
}

const LOADOUT_CHECK_BADGE =
    '<div class="loadout-opt-check"><svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4 12 L10 18 L20 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg></div>';

function renderSlotBarIcons() {
    document.querySelectorAll('#slot-bar .slot').forEach((el) => {
        const idx = parseInt(el.dataset.slot, 10) - 1;
        const item = HOTBAR_ITEMS[idx];
        const host = el.querySelector('.slot-icon-host');
        if (host) host.innerHTML = item ? weaponIconSvg(item, 'slot-icon') : '<span class="slot-dash">－</span>';
        el.classList.toggle('empty', !item);

        let pipsEl = el.querySelector('.slot-pips');
        if (item && THROWABLE_CONFIG[item]) {
            if (!pipsEl) {
                pipsEl = document.createElement('span');
                pipsEl.className = 'slot-pips';
                el.appendChild(pipsEl);
            }
            const max = THROWABLE_CONFIG[item].maxCount;
            const left = throwableAmmo[item];
            let html = '';
            for (let i = 0; i < max; i++) html += '<span class="slot-pip' + (i < left ? '' : ' spent') + '"></span>';
            pipsEl.innerHTML = html;
            el.classList.toggle('no-ammo', left <= 0);
        } else {
            if (pipsEl) pipsEl.remove();
            el.classList.remove('no-ammo');
        }
    });
    updateQuickBarUI();
}

function slotAbilityCooldown(item) {
    if (isCheatWeapon(item)) return chtCooldown(item);
    switch (item) {
        case 'knife':
            return [knifeThrust.cooldownLeft, KNIFE_CONFIG.thrustCooldown];
        case 'candycane':
        case 'sickle':
            return [sickleAttack.dashCooldownLeft, SICKLE_CONFIG.dashCooldown];
        case 'katana':
            return [katanaParry.cooldownLeft, KATANA_CONFIG.parryCooldown];
        case 'warhorn':
            return [warhornState.cooldownLeft, WARHORN.cooldown];
        case 'medkit':
            return [medkitState.cooldownLeft, MEDKIT.cooldown];
        case 'cooler':
            return null;
        case 'jumppad':
            return null;
        case 'trowel':
            return [trowelState.wallCd, TROWEL.wall.cooldown];
        case 'orbital':
            return orbState.hasRod ? null : [ORB.regenSec - orbState.regen, ORB.regenSec];
        case 'grappler':
            return [grapple.cooldownLeft, grapple.cooldownTotal];

        case 'briefcase':
            if (!briefcaseState.used.includes(false) && briefcaseState.cooldownLeft <= 0) return [1, 1, false];
            return [
                briefcaseState.cooldownLeft,
                briefcaseState.cooldownTotal || 1,
                briefcaseState.used.includes(false),
            ];

        case 'grenade':
        case 'molotov':
        case 'smoke':
        case 'flash':
        case 'warpstone':
            return throwableAmmo[item] < THROWABLE_CONFIG[item].maxCount
                ? [THROW_REGEN_SEC[item] - throwRegen[item], THROW_REGEN_SEC[item], throwableAmmo[item] > 0]
                : null;
        default:
            return null;
    }
}

const SLOT_CD_RING_R = 46;
const SLOT_CD_RING_LEN = 2 * Math.PI * SLOT_CD_RING_R;
const slotCdRingState = {};
function updateSlotCooldownRings() {
    document.querySelectorAll('#slot-bar .slot').forEach((el) => {
        const idx = parseInt(el.dataset.slot, 10) - 1;
        let st = slotCdRingState[idx];
        if (!st || st.el !== el) {
            const ns = 'http://www.w3.org/2000/svg';
            const svg = document.createElementNS(ns, 'svg');
            svg.setAttribute('class', 'slot-cd-ring');
            svg.setAttribute('viewBox', '0 0 100 100');
            const track = document.createElementNS(ns, 'circle');
            const prog = document.createElementNS(ns, 'circle');
            for (const c of [track, prog]) {
                c.setAttribute('cx', '50');
                c.setAttribute('cy', '50');
                c.setAttribute('r', String(SLOT_CD_RING_R));
            }
            track.setAttribute('class', 'cd-track');
            prog.setAttribute('class', 'cd-prog');
            prog.setAttribute('stroke-dasharray', SLOT_CD_RING_LEN.toFixed(2));
            svg.appendChild(track);
            svg.appendChild(prog);
            el.appendChild(svg);
            st = slotCdRingState[idx] = { el, prog, cooling: false, lastK: -1 };
        }
        const cd = slotAbilityCooldown(HOTBAR_ITEMS[idx]);
        const cooling = !!(cd && cd[0] > 0 && cd[1] > 0);
        if (cooling) {
            const k = Math.min(1, Math.max(0, 1 - cd[0] / cd[1]));
            if (Math.abs(k - st.lastK) > 0.001) {
                st.prog.setAttribute('stroke-dashoffset', (SLOT_CD_RING_LEN * (1 - k)).toFixed(2));
                st.lastK = k;
            }
        }
        el.classList.toggle('cd-partial', !!(cooling && cd[2]));
        if (cooling !== st.cooling) {
            el.classList.toggle('cooling', cooling);
            if (!cooling && st.cooling) {
                el.classList.remove('cd-ready');
                void el.offsetWidth;
                el.classList.add('cd-ready');
            }
            st.cooling = cooling;
            st.lastK = -1;
        }
    });
}

function updateSlotBarUI() {
    document.querySelectorAll('#slot-bar .slot').forEach((el) => {
        const idx = parseInt(el.dataset.slot, 10) - 1;
        el.classList.toggle('active', idx === currentHotbarSlot);
    });
    updateQuickBarUI();
}

function updateQuickBarUI() {
    const utilityBtn = document.getElementById('quick-utility-btn');
    if (utilityBtn) {
        const item = currentLoadout.utility;

        const noAmmo =
            item === 'satchel'
                ? !placedSatchels.some((s) => s.ownerId === localPlayerId)
                : item === 'briefcase'
                  ? briefcaseNextSlot() < 0
                  : item && THROWABLE_CONFIG[item] && throwableAmmo[item] <= 0;
        const utilitySlot = LOADOUT_CATEGORIES.findIndex((c) => c.id === 'utility');

        const onCooldown =
            (currentHotbarSlot === utilitySlot && item !== 'satchel' && item !== 'briefcase') ||
            quickAction.cooldownLeft > 0 ||
            (item === 'briefcase' && briefcaseState.cooldownLeft > 0);
        utilityBtn.classList.toggle('empty', !item || noAmmo);
        utilityBtn.classList.toggle('on-cooldown', !!item && !noAmmo && onCooldown);
        utilityBtn.classList.toggle('active', quickAction.active && quickAction.kind === 'utility');
    }
    const meleeBtn = document.getElementById('quick-melee-btn');
    if (meleeBtn) {
        const meleeSlot = LOADOUT_CATEGORIES.findIndex((c) => c.id === 'melee');
        const onCooldown = currentHotbarSlot === meleeSlot || quickAction.cooldownLeft > 0 || quickMeleeCooling();
        meleeBtn.classList.toggle('empty', !currentLoadout.melee);
        meleeBtn.classList.toggle('on-cooldown', !!currentLoadout.melee && onCooldown);
        meleeBtn.classList.toggle('active', quickAction.active && quickAction.kind === 'melee');
    }
}

renderSlotBarIcons();

document.querySelectorAll('#slot-bar .slot').forEach((el) => {
    let suppressNextClick = false;

    el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (suppressNextClick) {
            suppressNextClick = false;
            return;
        }
        const idx = parseInt(el.dataset.slot, 10) - 1;
        equipHotbarSlot(idx);
    });

    el.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            e.stopPropagation();
            suppressNextClick = true;
            const idx = parseInt(el.dataset.slot, 10) - 1;
            equipHotbarSlot(idx);
        },
        { passive: false }
    );
});

[
    ['quick-utility-btn', tryQuickUtility],
    ['quick-melee-btn', tryQuickMelee],
    ['inspect-btn', inspPress],
].forEach(([id, handler]) => {
    const el = document.getElementById(id);
    if (!el) return;
    let suppressNextClick = false;
    el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (suppressNextClick) {
            suppressNextClick = false;
            return;
        }
        handler();
    });
    el.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            e.stopPropagation();
            suppressNextClick = true;
            if (handler === tryQuickMelee) cfgQuickDown(true);
            handler();
        },
        { passive: false }
    );
    if (handler === tryQuickMelee)
        for (const t of ['touchend', 'touchcancel']) el.addEventListener(t, () => cfgQuickDown(false));
});

const PLAYER_RADIUS = 0.34;

function currentPlayBounds() {
    if (gameMode === 'arena') {
        if (activeArenaMap === 'range')
            return [-RANGE_OUTER_HALF_X, RANGE_OUTER_HALF_X, RANGE_OUTER_MIN_Z, RANGE_OUTER_MAX_Z];
        return null;
    }
    if (gameMode !== 'duelArena') return null;
    switch (activeDuelMap) {
        case 'forest':
            return [-FOREST_HALF_X, FOREST_HALF_X, -FOREST_HALF_Z, FOREST_HALF_Z];
        case 'construction': {
            const hx = (CONSTRUCTION.cols * CONSTRUCTION.cellX) / 2,
                hz = (CONSTRUCTION.rows * CONSTRUCTION.cellZ) / 2;
            return [-hx, hx, -hz, hz];
        }
        case 'dock':
            return [-DOCK.halfX, DOCK.halfX, -DOCK.halfZ, DOCK.halfZ];
        case 'station':
            return [-STATION.halfX, STATION.halfX, -STATION.halfZ, STATION.halfZ];
        case 'ground':
            return [-GROUNDMAP.halfX, GROUNDMAP.halfX, -GROUNDMAP.halfZ, GROUNDMAP.halfZ];
        case 'bridge':
            return [-BRIDGE.halfX, BRIDGE.halfX, -BRIDGE.halfZ, BRIDGE.halfZ];
        case 'rooms':
            return [-ROOMS.halfX, ROOMS.halfX, -ROOMS.halfZ, ROOMS.halfZ];
        case 'splash':
            return [-SPLASH.halfX, SPLASH.halfX, -SPLASH.halfZ, SPLASH.halfZ];
        default:
            return [-SKY_ARENA.halfX, SKY_ARENA.halfX, -SKY_ARENA.halfZ, SKY_ARENA.halfZ];
    }
}

function clampPlayerToPlayBounds() {
    if (adminState.noclip && adminState.fly) return;
    const b = currentPlayBounds();
    if (!b) return;
    const r = PLAYER_RADIUS;
    const x = Math.max(b[0] + r, Math.min(b[1] - r, player.position.x));
    const z = Math.max(b[2] + r, Math.min(b[3] - r, player.position.z));
    if (x !== player.position.x || z !== player.position.z) {
        player.position.x = x;
        player.position.z = z;

        state.slideVelX = 0;
        state.slideVelZ = 0;
    }
}
