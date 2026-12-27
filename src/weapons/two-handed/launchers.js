// ===== 前からの仕組みで動くプライマリ4つ(ショットガン・RPG・ボウガン・グレネードランチャー)の動き =====
// 時間・弾・部品(ポンプ・弦・筒)は、今までの段の仕組み(shotgunAction / rpgReloadAnim / crossbowReload / glReload)が進める。ここは、銃の揺れと両手だけを上に重ねる
//   fx: 1=取り出し・反動もここの台本で動く。keep=撃つ合図などで止めない台本。live=その台本の元の動きがまだ続いているか。lock=元の動きの長さ(その後は余韻)
//   hands の { hold: 1, o } は、いつもの手の場所からずらした所
const MO_BELT = {
    rig: 1,
    fp: [-0.24, -0.56, 0.25],
    tp: [-0.27, -0.56, 0.12],
    d: [0.1, -0.62, 0.78],
    z: [0.95, -0.1, -0.1],
};
const moAdd = (a, b) => a.map((v, i) => v + b[i]);
Object.assign(GMO, {
    shotgun: {
        fx: 1,
        piv: [0, 0.06, 0.12],
        kick: [0.06, 0.34, -1.55, 3.0, 0.3, 1.0],
        live: (m) =>
            m === player ? shotgunAction.active : !!((findRemoteEntryByMesh(m) || {}).shotgunAction || {}).active,
        parts: {
            slide: {
                fn: (u, v) => {
                    u.gun.slidePos = v;
                    applyShotgunTransforms(u);
                },
            },
        },
        hands: {
            rest: GMO_REST,
            pump: { hold: 1, o: [0, 0, 0] },
            pumpB: { hold: 1, o: [0, 0, -0.084] },
            pumpH: { hold: 1, o: [0, 0, -0.045] },
            saddle: gmoH('side', -0.112, 0.098, 0.14),
            saddleO: gmoH('side', -0.19, 0.09, 0.11),
            portUp: gmoH('top', 0.01, 0.25, 0.19),
            port: gmoH('top', 0.022, 0.166, 0.184),
            gateLow: gmoH('under', -0.07, -0.13, 0.13),
            gate: gmoH('under', -0.022, -0.036, 0.185),
            look: {
                rig: 1,
                fp: [-0.06, -0.215, 0.4],
                tp: [0.06, 0.0, 0.36],
                d: [0.4, 0.25, 0.85],
                z: [0.85, 0.05, -0.4],
            },
            lookUp: {
                rig: 1,
                fp: [-0.06, -0.18, 0.4],
                tp: [0.06, 0.035, 0.36],
                d: [0.4, 0.3, 0.85],
                z: [0.85, 0.05, -0.4],
            },
        },
        clips: {
            // 肩へ上げて、ポンプを少しだけ引いて薬室を確かめる
            draw: {
                dur: 0.98,
                gun: [
                    [0, [0.02, -0.06, -0.02, -0.3, 0.1, 0.36]],
                    [0.34, [-0.02, 0.06, -0.02, 0.22, 0.1, -0.26]],
                    [0.46, [-0.02, 0.052, -0.05, 0.19, 0.1, -0.28], 'O'],
                    [0.64, [-0.018, 0.056, -0.044, 0.2, 0.09, -0.24]],
                    [0.73, [-0.01, 0.04, 0.006, 0.1, 0.04, -0.08], 'I'],
                    [0.98, GMO_Z],
                ],
                off: [
                    [0, 'rest'],
                    [0.05, 'rest'],
                    [0.32, 'pump'],
                    [0.36, 'pump'],
                    [0.46, 'pumpH', 'O'],
                    [0.64, 'pumpH'],
                    [0.72, 'pump', 'I'],
                    [0.98, 'hold'],
                ],
                p: {
                    slide: [
                        [0.36, 0],
                        [0.46, 0.54, 'O'],
                        [0.64, 0.54],
                        [0.72, 0, 'I'],
                    ],
                },
                ev: [
                    [0.02, 'cloth'],
                    [0.32, 'grip'],
                    [0.38, 'latch', [0, -0.05, -0.2, 0.3, 0, 0.2]],
                    [0.715, 'close', [0, 0.1, 0.36, -0.8, 0, -0.3]],
                ],
            },
            // 撃った後のポンプ: 引く時に銃口が沈み、戻す時に肩へ入る
            pump: {
                keep: 1,
                lock: 0.44,
                dur: 0.62,
                ads: 0.22,
                gun: [
                    [0, GMO_Z],
                    [0.13, [-0.012, -0.012, -0.062, 0.13, 0.04, 0.17], 'O'],
                    [0.19, [-0.012, -0.01, -0.058, 0.12, 0.04, 0.165]],
                    [0.36, [0.004, 0.012, 0.014, -0.05, -0.012, -0.05], 'I'],
                    [0.62, GMO_Z],
                ],
                off: [
                    [0, 'pump'],
                    [0.13, 'pumpB', 'O'],
                    [0.19, 'pumpB'],
                    [0.36, 'pump', 'I'],
                    [0.44, 'hold'],
                ],
                ev: [
                    [0.12, '', [0.02, -0.08, -0.3, 0.55, 0.06, 0.4]],
                    [0.35, '', [0, 0.12, 0.42, -0.95, 0, -0.45]],
                ],
            },
        },
    },
});
Object.assign(GMO.rpg, { fx: 1, kick: [0.05, 0.26, -1.3, 2.1, 0.3, 0.9], live: (m) => !!rpgReloadStateOf(m) });
Object.assign(GMO.rpg.hands, {
    head: gmoH('side', -0.088, 0.14, 0.7),
    headO: gmoH('side', -0.088, 0.14, 0.868),
    headFar: gmoH('side', -0.11, 0.13, 0.96),
    headT: gmoH('top', -0.05, 0.218, 0.7),
    grab: MO_BELT,
    up: { rig: 1, fp: [-0.38, -0.4, 0.4], tp: [-0.28, -0.18, 0.26], d: [0.1, 0.35, 0.93], z: [0.95, 0.0, -0.2] },
});
Object.assign(GMO.rpg.clips, {
    draw: {
        // 担ぎ上げて、重みで一度沈む
        dur: 1.0,
        gun: [
            [0, [0.04, -0.16, -0.06, -0.42, 0.24, 0.3]],
            [0.4, [-0.02, 0.09, -0.05, 0.2, 0.08, -0.16]],
            [0.56, [-0.01, -0.034, -0.04, -0.06, 0.02, 0.04], 'I'],
            [0.74, [0, 0.012, -0.01, 0.03, 0, 0]],
            [1.0, GMO_Z],
        ],
        off: [
            [0, 'rest'],
            [0.1, 'rest'],
            [0.4, 'tubeUp'],
            [0.54, 'tube', 'I'],
            [0.66, 'tube'],
            [0.96, 'hold'],
        ],
        ev: [
            [0.02, 'cloth'],
            [0.54, 'pat', [0, -0.35, 0, -0.6, 0, 0.2]],
            [0.94, 'grip'],
        ],
    },
    // 筒先を右の手元へ振り、背中の弾頭を取って、筒へ押し込み、ひねって締める(長さと弾が入る瞬間は前のまま)
    rl: {
        keep: 1,
        lock: 3.5,
        dur: 3.72,
        ads: 0.4,
        gun: [
            [0, GMO_Z],
            [0.22, [-0.01, 0.04, -0.04, 0.14, -0.1, -0.08]],
            [0.62, [0.1, -0.01, -0.25, 0.26, -0.78, -0.16]],
            [1.1, [0.11, -0.024, -0.26, 0.23, -0.86, -0.2]],
            [1.7, [0.11, -0.004, -0.25, 0.29, -0.84, -0.18]],
            [2.3, [0.11, 0.02, -0.26, 0.33, -0.8, -0.14]],
            [2.42, [0.108, 0.024, -0.262, 0.34, -0.8, -0.14]],
            [2.72, [0.116, 0.01, -0.3, 0.3, -0.81, -0.13], 'I'],
            [2.8, [0.112, 0.014, -0.28, 0.31, -0.8, -0.12]],
            [2.98, [0.106, 0.02, -0.27, 0.33, -0.79, -0.22]],
            [3.14, [0.096, 0.024, -0.25, 0.32, -0.72, -0.15]],
            [3.46, [-0.008, 0.018, -0.02, 0.04, -0.04, 0.03]],
            [3.72, GMO_Z],
        ],
        off: [
            [0, 'hold'],
            [0.1, 'hold'],
            [0.3, 'tubeUp'],
            [0.58, 'rest'],
            [0.98, 'grab'],
            [1.12, 'grab'],
            [1.62, 'up'],
            [1.86, 'up'],
            [2.24, 'headFar'],
            [2.35, 'headO'],
            [2.72, 'head', 'I'],
            [2.78, 'head'],
            [2.97, 'headT'],
            [3.04, 'headT'],
            [3.44, 'hold'],
        ],
        ev: [
            [0.03, 'cloth'],
            [0.66, 'cloth'],
            [1.12, 'grip', [0, -0.12, 0, -0.2, 0, 0.1]],
            [1.66, 'cloth'],
            [2.34, 'tick', [0, -0.05, -0.12, 0, 0, 0]],
            [2.715, 'grip', [0, 0.1, -0.85, 0.9, 0.2, 0.4]],
            [2.96, 'tick', [0, 0.05, 0, 0.1, 0, -0.9]],
            [3.1, 'cloth'],
            [3.45, 'grip', [0, -0.28, 0, -0.5, 0, 0]],
        ],
    },
});
Object.assign(GMO.crossbow, {
    fx: 1,
    kick: [0.03, 0.1, -0.85, 1.2, 0.18, 0.6],
    live: (m) => !!crossbowReloadStateOf(m),
});
Object.assign(GMO.crossbow.hands, {
    s0: gmoH('top', -0.066, 0.236, 0.3),
    s1: gmoH('top', -0.066, 0.24, -0.01),
    s1U: gmoH('top', -0.1, 0.31, -0.01),
    bolt: gmoH('pinch', -0.04, 0.224, 0.215),
    boltU: gmoH('pinch', -0.08, 0.32, 0.13),
    pre: gmoH('pinch', -0.05, 0.268, 0.17),
    grab: { rig: 1, fp: [-0.3, -0.52, 0.2], tp: [-0.29, -0.42, 0.06], d: [0.05, -0.55, 0.8], z: [0.95, 0, -0.1] },
});
Object.assign(GMO.crossbow.clips, {
    draw: {
        dur: 0.62,
        gun: [
            [0, [0.02, -0.04, 0, -0.24, 0.06, 0.5]],
            [0.26, [-0.02, 0.05, -0.01, 0.18, 0.06, -0.22]],
            [0.4, [-0.004, -0.008, 0.004, -0.03, 0.01, 0.04]],
            [0.62, GMO_Z],
        ],
        off: [
            [0, 'rest'],
            [0.06, 'rest'],
            [0.32, 'hold'],
        ],
        ev: [
            [0.02, 'cloth'],
            [0.31, 'grip', [0, -0.12, 0, -0.3, 0, 0.2]],
        ],
    },
    // 弦を力いっぱい引いて掛け、腰の矢を取って溝へ置く
    rl: {
        keep: 1,
        lock: 1.05,
        dur: 1.26,
        gun: [
            [0, GMO_Z],
            [0.16, [-0.014, 0.03, 0.02, 0.07, 0.05, 0.11]],
            [0.24, [-0.014, 0.034, 0.026, 0.06, 0.055, 0.12]],
            [0.46, [-0.02, 0.062, -0.046, 0.31, 0.08, 0.22], 'I'],
            [0.54, [-0.02, 0.044, -0.02, 0.2, 0.08, 0.16]],
            [0.68, [-0.02, 0.04, -0.02, 0.17, 0.09, 0.13]],
            [0.88, [-0.018, 0.034, -0.016, 0.12, 0.07, 0.09]],
            [1.04, [0, -0.01, 0.006, -0.03, 0, -0.02]],
            [1.26, GMO_Z],
        ],
        off: [
            [0, 'hold'],
            [0.02, 'hold'],
            [0.15, 's0'],
            [0.2, 's0'],
            [0.46, 's1', 'S'],
            [0.49, 's1'],
            [0.54, 's1U'],
            [0.65, 'grab'],
            [0.68, 'grab'],
            [0.78, 'boltU'],
            [0.84, 'pre'],
            [0.88, 'bolt', 'I'],
            [0.91, 'bolt'],
            [1.04, 'hold'],
        ],
        ev: [
            [0.02, 'cloth'],
            [0.17, 'grip'],
            [0.45, 'latch', [0, -0.18, 0.42, -1.4, 0, -0.5]],
            [0.58, 'cloth'],
            [0.875, 'tick', [0, -0.22, 0.1, -0.5, 0, -0.2]],
            [1.04, 'grip', [0, -0.14, 0, -0.3, 0, 0]],
        ],
    },
});
Object.assign(GMO.launcher, { fx: 1, kick: [0.05, 0.3, -1.3, 2.5, 0.24, 0.8], live: (m) => !!glReloadStateOf(m) });
Object.assign(GMO.launcher.hands, {
    belt: MO_BELT,
    near: { rig: 1, fp: [-0.215, -0.4, 0.33], tp: [-0.2, -0.33, 0.22], d: [0.3, 0.1, 0.9], z: [0.9, 0.05, -0.3] },
    latch: gmoH('side', -0.092, 0.11, 0.08),
    clipU: gmoH('top', -0.04, 0.3, 0.0),
    clip: gmoH('top', -0.022, 0.112, 0.092),
    clipX: gmoH('top', -0.03, 0.268, -0.008),
    rdU: gmoH('pinch', -0.05, 0.232, 0.098),
    rd: gmoH('pinch', -0.03, 0.128, 0.164),
    cylA: gmoH('side', -0.12, 0.078, 0.17),
    cylB: gmoH('side', -0.118, -0.01, 0.12),
    shutL: gmoH('under', -0.05, -0.32, 0.21),
    shutH: { hold: 1, o: [0, 0, 0] },
});
GMO.launcher.clips.draw = {
    dur: 0.66,
    gun: [
        [0, [0.02, -0.05, 0, -0.3, 0.1, 0.44]],
        [0.28, [-0.02, 0.056, -0.012, 0.23, 0.05, -0.2]],
        [0.4, [-0.006, -0.01, 0.006, -0.04, 0.01, 0.03], 'I'],
        [0.66, GMO_Z],
    ],
    off: [
        [0, 'rest'],
        [0.06, 'rest'],
        [0.36, 'hold'],
    ],
    ev: [
        [0.02, 'cloth'],
        [0.36, 'grip', [0, -0.18, 0, -0.5, 0, 0.2]],
    ],
};
(function () {
    // リロード: 折って開く → 空を抜く → 6発を1つずつ込めて筒を回す → 手首で閉じる
    const O = [-0.02, 0.13, -0.04, 0.42, 0.16, -0.1],
        L = [-0.016, 0.124, -0.05, 0.4, 0.12, -0.12],
        T = [0, 0, 0, 0, 0, 0];
    const gun = [
        [0, T],
        [0.3, [-0.02, 0.08, -0.03, 0.3, 0.14, 0.08]],
        [0.4, [-0.02, 0.09, -0.03, 0.36, 0.15, 0.06]],
        [0.56, [-0.026, 0.086, -0.03, 0.24, 0.18, -0.06], 'I'],
        [0.66, O],
        [1.36, moAdd(O, [0, 0.01, 0, 0.04, 0, 0.04])],
        [1.47, moAdd(O, [0, -0.016, 0.01, -0.04, 0, 0]), 'I'],
        [1.78, moAdd(O, [0, 0.016, 0, 0.08, 0.02, 0.06]), 'O'],
        [1.98, O],
    ];
    const off = [
        [0, 'hold'],
        [0.12, 'hold'],
        [0.32, 'latch'],
        [0.42, 'latch'],
        [0.66, 'near'],
        [0.92, 'belt'],
        [1.0, 'belt'],
        [1.32, 'clipU'],
        [1.45, 'clip', 'I'],
        [1.5, 'clip'],
        [1.78, 'clipX', 'S'],
        [1.9, 'belt'],
        [1.98, 'near'],
    ];
    const ev = [
        [0.03, 'cloth'],
        [0.4, 'latch'],
        [0.6, 'open', [0, -0.26, 0.1, -0.9, 0, 0.2]],
        [0.8, 'cloth'],
        [1.45, 'grip', [0, -0.2, 0.1, -0.4, 0, 0]],
        [1.52, 'eject', [0, 0.2, 0, 0.5, 0, 0]],
        [1.86, 'cloth'],
    ];
    for (let i = 0; i < 6; i++) {
        const s = 2.3 + 0.38 * i,
            w = i % 2 ? 1 : -1;
        off.push(
            [s + 0.045, 'belt'],
            [s + 0.075, 'belt'],
            [s + 0.2, 'rdU'],
            [s + 0.28, 'rd', 'I'],
            [s + 0.3, 'cylA', 'O'],
            [s + 0.36, 'cylB']
        );
        gun.push(
            [s + 0.05, moAdd(L, [0, 0, 0, 0, 0, 0.02 * w])],
            [s + 0.2, moAdd(L, [0, 0.008, 0, 0.04, 0, 0.03])],
            [s + 0.28, moAdd(L, [0, -0.008, 0.008, -0.03, 0, 0]), 'I'],
            [s + 0.36, moAdd(L, [0.004, 0.002, 0, 0.01, 0.02, -0.05])]
        );
        ev.push([s + 0.275, 'seat', [0, -0.16, 0.06, -0.35, 0, 0]], [s + 0.33, 'tick', [0.03, 0, 0, 0, 0.1, -0.35]]);
    }
    off.push([4.56, 'shutL'], [4.62, 'shutL'], [4.76, 'shutH', 'I'], [5.0, 'hold']);
    gun.push(
        [4.58, moAdd(L, [0, 0.01, -0.01, 0.14, 0, 0.08])],
        [4.64, moAdd(L, [0, 0.014, -0.01, 0.17, 0, 0.08])],
        [4.77, [-0.01, 0.01, 0.01, -0.06, 0.06, -0.02], 'I'],
        [4.94, [0, 0.012, 0, 0.04, 0.01, 0.01]],
        [5.2, T]
    );
    ev.push([4.765, 'close', [0, -0.4, 0.2, -1.3, 0, 0.3]], [4.98, 'grip']);
    const cut = (K) =>
        K.filter((k) => k[0] <= 0.66 || k[0] >= 1.98).map((k) => {
            const c = k.slice();
            if (c[0] >= 1.98) c[0] = +(c[0] - 1.32 + (c[0] < 1.99 ? 0.02 : 0)).toFixed(3);
            return c;
        });
    GMO.launcher.clips.rl = { keep: 1, lock: 5.0, dur: 5.2, ads: 0.4, gun, off, ev };
    GMO.launcher.clips.rlE = { keep: 1, lock: 3.68, dur: 3.88, ads: 0.4, gun: cut(gun), off: cut(off), ev: cut(ev) }; // 空の時は、抜く動きを飛ばす(GL_SKIP_FROM〜TO)
})();

// ショットガンのリロードと眺めは、段の並びから台本を作る(弾の数で長さが変わるので)。名前は 'r口から込めるか_下から込める数'
const SG_P = [0.03, 0.105, -0.08, 0.16, -0.42, -0.48],
    SG_G = [-0.02, 0.14, -0.07, 0.44, 0.26, -0.42],
    SG_L = [0.02, 0.08, -0.08, 0.16, -0.56, -0.46];
const SG_STEP = {
    // 手の名前(今までの段の中の名前から番号を取った物) → 手の場所と、銃の差
    r1: {
        base: SG_P,
        pump_grab: ['pump', [0, 0, 0, 0, 0, 0]],
        pump_pulled: ['pumpB', [0, -0.006, -0.026, 0.05, 0, 0.04]],
        saddle: ['saddle', [0, 0.01, 0, 0.03, 0.14, 0.2]],
        port_above: ['portUp', [0, 0.006, 0, 0.02, 0.04, 0.04]],
        port_in: ['port', [0, -0.014, 0, -0.05, 0, 0.06]],
    },
    r2: {
        base: SG_G,
        pump_grab: ['saddleO', [0, 0, 0, 0, 0, 0]],
        saddle: ['saddle', [0.008, -0.01, 0.004, -0.06, 0.05, 0.13]],
        gate_below: ['gateLow', [0, 0.004, 0, 0.04, 0, -0.03]],
        gate_in: ['gate', [0, 0.02, 0, 0.07, 0, -0.02]],
    },
    r3: {
        base: SG_L,
        pump_grab: ['pump', [0, 0, 0, 0, 0, 0]],
        pump_pulled: ['pumpB', [0, 0.01, -0.03, 0.05, -0.04, 0.06]],
        port_take: ['port', [0, 0.01, -0.03, 0.05, -0.04, 0.06]],
    },
    look: ['look', [0.06, -0.12, -0.06, -0.06, -0.1, 0.1]],
    look_up: ['lookUp', [0.06, -0.124, -0.06, -0.07, -0.1, 0.1]],
};
const SG_KICK = {
    eject: ['', [0, -0.05, -0.34, 0.45, 0, 0.35]],
    pumpFwd: ['', [0, 0.1, 0.44, -0.9, 0, -0.4]],
    grabSaddle: ['tick', [0, 0, 0, 0, 0, 0]],
    portIn: ['seat', [0, -0.3, 0, -0.6, 0, 0.3]],
    gateIn: ['seat', [0, 0.34, 0.06, 0.6, 0, -0.2]],
    takeChamber: ['grip', [0, 0.06, 0, 0.2, 0, 0]],
    tossUp: ['cloth', [0, 0, 0, 0, 0, 0]],
    tossPort: ['cloth', [0, 0, 0, 0, 0, 0]],
};
function sgClip(kind, steps) {
    if (kind === 'pump') return 'pump';
    const name = kind + steps.length,
        C = GMO.shotgun.clips;
    if (C[name]) return name;
    const gun = [[0, GMO_Z]],
        off = [[0, 'hold']],
        ev = [[0.02, 'cloth']];
    let t = 0,
        last = GMO_Z,
        R = null;
    for (const s of steps) {
        const t0 = t;
        t = +(t + s.dur).toFixed(4);
        if (s.end && SG_KICK[s.end])
            ev.push([s.end === 'pumpFwd' || s.end === 'eject' ? t - 0.01 : t - 0.004, ...SG_KICK[s.end]]);
        if (s.hand === undefined) {
            off.push([t, off[off.length - 1][1]]);
            gun.push([t, moAdd(last, [0, 0.004, 0, 0.02, 0.03, 0.02])]);
            continue;
        }
        const e = s.ease === 'in' ? 'I' : s.ease === 'out' ? 'O' : 'S';
        if (s.hand === null) {
            off.push([t, 'hold']);
            gun.push([t, [0, -0.004, 0, -0.01, 0, 0]], [t + 0.2, GMO_Z]);
            continue;
        }
        const m = /^(.*)_(r\d)$/.exec(s.hand),
            D = m ? SG_STEP[m[2]][m[1]] : SG_STEP[s.hand];
        if (m) R = SG_STEP[m[2]].base;
        const B = R || SG_L;
        if (off.length > 1 && off[off.length - 1][1] !== D[0] && s.dur >= 0.3 && kind === 'reload')
            off.push([t0 + 0.1, off[off.length - 1][1]]);
        off.push([t, D[0], e]);
        last = moAdd(B, D[1]);
        gun.push([t, last, e]);
    }
    ev.sort((a, b) => a[0] - b[0]);
    C[name] = { keep: 1, lock: t, dur: t + 0.2, ads: kind === 'reload' ? 0.35 : 1, gun, off, ev };
    return name;
}

// ---------- 手に持っている物(弾頭・矢・榴弾・赤い弾)を、腕を動かし終わった後の手に合わせる ----------
const _mo = {
    p: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    q2: new THREE.Quaternion(),
    v: new THREE.Vector3(),
    t: new THREE.Vector3(),
    s: new THREE.Vector3(),
    e: new THREE.Euler(),
};
function moEase(a, b, t) {
    const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return u * u * (3 - 2 * u);
}
function moHold(mesh, o, base, eu, g, u, target, slide, w) {
    // base の向きから eu だけ傾けて持ち、u で base の向きへそろえる。最後に w で target(銃の中の本当の場所)へ合わせる
    const k = _mo,
        gun = mesh.userData.heldGun;
    if (!k._r) k._r = new THREE.Quaternion();
    mesh.userData.gunAttachPoints[1 - weaponHandIndex(gun)].getWorldPosition(k.p);
    base.getWorldQuaternion(k.q2);
    mesh.getWorldQuaternion(k.q);
    k.q.multiply(k._r.setFromEuler(k.e.set(eu[0], eu[1], eu[2], 'YXZ'))).slerp(k.q2, u);
    k.p.sub(k.v.set(g[0], g[1], g[2]).applyQuaternion(k.q));
    if (target && w > 0) {
        target.getWorldPosition(k.t);
        k.t.add(k.v.set(0, 0, slide).applyQuaternion(k.q2));
        k.p.lerp(k.t, w);
    }
    o.position.copy(k.p);
    o.quaternion.copy(k.q);
    o.visible = mesh.visible !== false;
}
function moLate(mesh) {
    const g = mesh.userData.heldGun,
        u = g && g.userData;
    if (!u || !mesh.userData.gunAttachPoints) return;
    if (u.isShotgun) {
        const st = mesh === player ? shotgunAction : (findRemoteEntryByMesh(mesh) || {}).shotgunAction;
        if (st && st.active && st.carry) updateShotgunCarry(st, u, mesh, 0);
        return;
    }
    if (u.isGrenadeLauncher) {
        const st = glReloadStateOf(mesh);
        if (!st || !(st.handRound || (st.handClip && !st.extracted))) return;
        const t = glEffT(st);
        mesh.updateMatrixWorld(true);
        if (st.handRound) {
            const lt = t - GL_LOAD_START - st.loaded * GL_LOAD_STEP;
            st.handRound.scale.setScalar(GL_SCALE);
            moHold(
                mesh,
                st.handRound,
                u.cylGroup,
                [0.2, 0.3, 0],
                [0, 0.03, -0.03],
                moEase(0.09, 0.2, lt),
                u.rounds[(st.startCur + st.loaded) % GL_CHAMBERS],
                0,
                moEase(0.24, 0.28, lt)
            );
        } else
            moHold(mesh, st.handClip, u.cylGroup, [0.2, 0.3, 0], [0, 0.03, -0.04], moEase(1.05, 1.32, t), null, 0, 0);
        return;
    }
    if (u.isCrossbow) {
        const st = crossbowReloadStateOf(mesh);
        if (st && st.handBolt) {
            mesh.updateMatrixWorld(true);
            moHold(
                mesh,
                st.handBolt,
                u.body,
                [-0.8, 0.25, 0],
                [-0.03, 0.012, 0.23],
                moEase(0.67, 0.82, st.t),
                u.boltGroup,
                0,
                moEase(0.8, 0.88, st.t)
            );
        }
        return;
    }
    if (u.warheadGroup) {
        const st = rpgReloadStateOf(mesh);
        if (st && st.spare) {
            mesh.updateMatrixWorld(true);
            moHold(
                mesh,
                st.spare,
                u.body,
                [-0.62, 0.12, 0],
                [-0.07, 0, 0.13],
                moEase(1.8, 2.3, st.t),
                u.warheadGroup,
                RPG_RELOAD_SLIDE * RPG7_SCALE,
                moEase(2.2, 2.35, st.t)
            );
        }
    }
}
