// ===== 片手で持つ武器の、作り直した動き(ガンブレード・フレアガン。接頭辞 hd*) =====
// 武器を先に置いて、両手をIKで付ける(道具は cht* のもの)。台本 clips の gun は、構えからの差ではなく「目から見た場所」そのもの
//   gun: [時刻, [左右(−が画面右), 上下, 前後, 上向き, 左向き, 傾き], 動き方]。値が null の所は、始まりなら「今の姿勢」、途中と終わりなら「その時の構え」
//   L: 空いた手 / roll: 引き金の指を中心に回る回数 / p: 部品 / ev: 音と出来事 / lock: 次に動けるようになる時刻
const HD_REST = { rig: 1, fp: [0.3, -0.62, 0.24], tp: [0.3, -0.56, 0.06], d: [0, -0.85, 0.5], z: [1, 0, 0] }; // 下ろした空いた手
const HD = {
    gunblade: {
        // 銃の構え: 銃口を前へ。剣の構え: 刃を立てて前へ寝かせる(blade)。走る時は峰を肩へ担ぐ
        stance: [-0.165, -0.275, 0.45, 0.02, 0.06, -0.05],
        blade: [-0.235, -0.33, 0.47, 0.92, 0.3, 0.42],
        run: [-0.33, -0.42, 0.35, 1.2, -0.32, 0.15],
        down: [-0.02, -0.46, -0.14, -0.8, 0.25, -0.4],
        tp: [-0.045, 0.01, -0.11],
        grip: { p: [0, -0.03, -0.034], ax: [0, -0.943, -0.333] },
        spinPiv: [0, -0.012, 0.062],
        spinOut: [0.12, 0.26],
        hands: {
            rest: HD_REST,
            cup: { p: [0.036, -0.06, -0.03], d: [-0.62, 0.2, 0.76], z: [0.05, -0.94, -0.33] },
            both: { p: [0.004, -0.128, -0.082], ax: [0, -0.93, -0.367] },
            out: {
                rig: 1,
                fp: [0.42, -0.42, 0.3],
                tp: [0.46, -0.26, 0.16],
                d: [0.45, 0.25, 0.86],
                z: [0.2, -0.95, 0.15],
            },
            belt: {
                rig: 1,
                fp: [0.2, -0.56, 0.26],
                tp: [0.26, -0.56, 0.16],
                d: [-0.1, -0.78, 0.62],
                z: [0.95, 0.1, 0.28],
            },
            load0: { ch: 1, p: [0.125, 0.105, -0.04], d: [-0.84, -0.42, 0.34], z: [0.3, 0.12, 0.94] },
            load1: { ch: 1, p: [0.068, 0.03, -0.006], d: [-0.84, -0.42, 0.34], z: [0.3, 0.12, 0.94] },
            shut0: { p: [0.07, 0.22, 0.06], d: [-0.86, -0.2, 0.46], z: [0.45, 0.02, 0.89] },
            shut1: { p: [0.036, 0.166, 0.076], d: [-0.86, -0.2, 0.46], z: [0.45, 0.02, 0.89] },
            face0: { p: [0.062, 0.02, 0.29], d: [0.1, 0.92, 0.36], z: [0.05, -0.36, 0.92] },
            face1: { p: [0.062, 0.01, 0.7], d: [0.1, 0.92, 0.36], z: [0.05, -0.36, 0.92] },
            flick0: { p: [0.13, 0.0, 0.64], d: [-0.94, 0.2, 0.1], z: [0.05, -0.3, 0.95] },
            flick1: { p: [0.078, 0.0, 0.64], d: [-0.94, 0.2, 0.1], z: [0.05, -0.3, 0.95] },
        },
        chamber: () => _hdk.C.makeTranslation(...GB_GEO.chamber),
        prop: () => buildGbShell(hdGbMats()),
        idleL: (st) => (st.bl < 0.5 ? 'cup' : 'rest'),
        clips: {
            // 取り出し: 腰から回しながら抜いて、刃を一度立ててから構える
            draw: {
                dur: 0.55,
                gun: [
                    [0, null],
                    [0.2, [-0.25, -0.26, 0.47, 0.3, 0.05, -0.1], 'O'],
                    [0.4, [-0.215, -0.215, 0.46, 0.3, 0.1, -0.06], 'S'],
                    [0.55, null],
                ],
                roll: [
                    [0.1, 0],
                    [0.41, 1, 'S'],
                ],
                L: [
                    [0, 'rest'],
                    [0.36, 'rest'],
                    [0.54, '@'],
                ],
                ev: [
                    [0.02, 'cloth'],
                    [0.13, 'whirl'],
                    [0.41, 'grip', [0, -0.25, 0.1, -0.9, 0, 0]],
                    [0.45, 'cock'],
                ],
            },
            // 撃った後: 跳ね上がる → ふたが開いて空の弾が飛ぶ → 次の弾を入れて手のひらで閉める → 一回転して剣の構えへ
            shot: {
                dur: 0.86,
                gun: [
                    [0, null],
                    [0.045, [-0.165, -0.275, 0.45, 0.02, 0.06, -0.05], 'O'],
                    [0.075, [-0.165, -0.275, 0.45, 0.02, 0.06, -0.05]],
                    [0.2, [-0.12, -0.225, 0.37, 0.36, 0.42, -0.26], 'O'],
                    [0.42, [-0.115, -0.245, 0.37, 0.27, 0.47, -0.28]],
                    [0.485, [-0.12, -0.275, 0.375, 0.17, 0.44, -0.22], 'I'],
                    [0.6, [-0.24, -0.26, 0.45, 0.45, 0.15, 0.1]],
                    [0.86, null],
                ],
                roll: [
                    [0.53, 0],
                    [0.8, 1, 'S'],
                ],
                p: {
                    gate: [
                        [0.09, 0],
                        [0.135, 1, 'O'],
                        [0.445, 1],
                        [0.485, 0, 'I'],
                    ],
                },
                L: [
                    [0, '='],
                    [0.05, 'cup'],
                    [0.17, 'belt'],
                    [0.2, 'belt'],
                    [0.32, 'load0'],
                    [0.375, 'load1', 'I'],
                    [0.43, 'shut0'],
                    [0.485, 'shut1', 'I'],
                    [0.52, 'shut0', 'O'],
                    [0.72, 'rest'],
                ],
                ev: [
                    [0.105, 'latch'],
                    [0.12, '@eject'],
                    [0.185, '@take'],
                    [0.375, '@seat'],
                    [0.485, '@shut'],
                    [0.55, 'whirl'],
                    [0.8, 'grip', [0, -0.15, 0, -0.5, 0, 0.4]],
                ],
            },
            shotE: {
                dur: 0.62,
                gun: [
                    [0, null],
                    [0.045, [-0.165, -0.275, 0.45, 0.02, 0.06, -0.05], 'O'],
                    [0.075, [-0.165, -0.275, 0.45, 0.02, 0.06, -0.05]],
                    [0.2, [-0.14, -0.215, 0.38, 0.46, 0.3, -0.2], 'O'],
                    [0.3, [-0.24, -0.26, 0.45, 0.45, 0.15, 0.1]],
                    [0.62, null],
                ],
                roll: [
                    [0.26, 0],
                    [0.55, 1, 'S'],
                ],
                p: {
                    gate: [
                        [0.09, 0],
                        [0.135, 1, 'O'],
                        [0.24, 1],
                        [0.28, 0, 'I'],
                    ],
                },
                L: [
                    [0, '='],
                    [0.05, 'cup'],
                    [0.3, 'rest'],
                ],
                ev: [
                    [0.105, 'latch'],
                    [0.12, '@eject'],
                    [0.28, '@shut'],
                    [0.3, 'whirl'],
                    [0.55, 'grip', [0, -0.15, 0, -0.5, 0, 0.4]],
                ],
            },
            // 斬る(当たるのは 0.184秒): 1=右上から左下へ、2=返す刀で左から右へ、3=両手で振りかぶって真下へ
            s0: {
                dur: 0.6,
                cut: [0.1, 0.27],
                gun: [
                    [0, null],
                    [0.095, [-0.34, -0.08, 0.36, 1.3, -0.55, 0.45]],
                    [0.184, [-0.12, -0.21, 0.56, 0.2, 0.05, 0.95], 'I'],
                    [0.25, [0.11, -0.29, 0.52, -0.2, 0.85, 1.2], 'O'],
                    [0.33, [0.13, -0.3, 0.49, -0.24, 0.95, 1.23]],
                    [0.6, null],
                ],
                L: [
                    [0, '='],
                    [0.1, 'out'],
                    [0.24, 'rest'],
                    [0.6, '@'],
                ],
                ev: [[0.1, '@cut']],
            },
            s1: {
                dur: 0.6,
                cut: [0.1, 0.27],
                gun: [
                    [0, null],
                    [0.095, [0.12, -0.27, 0.4, 0.1, 1.2, -1.25]],
                    [0.184, [-0.08, -0.225, 0.57, 0.02, 0.08, -1.42], 'I'],
                    [0.25, [-0.33, -0.17, 0.46, 0.2, -0.9, -1.35], 'O'],
                    [0.33, [-0.345, -0.16, 0.43, 0.26, -1.0, -1.3]],
                    [0.6, null],
                ],
                L: [
                    [0, '='],
                    [0.09, 'rest'],
                    [0.24, 'out'],
                    [0.42, 'rest'],
                    [0.6, '@'],
                ],
                ev: [[0.1, '@cut']],
            },
            s2: {
                dur: 0.66,
                cut: [0.11, 0.28],
                gun: [
                    [0, null],
                    [0.105, [-0.08, -0.03, 0.32, 1.95, 0.0, 0.06]],
                    [0.184, [-0.07, -0.18, 0.56, 0.3, 0.02, 0.02], 'I'],
                    [0.245, [-0.08, -0.32, 0.54, -0.36, 0.02, 0.0], 'O'],
                    [0.35, [-0.08, -0.325, 0.52, -0.34, 0.02, 0.0]],
                    [0.66, null],
                ],
                L: [
                    [0, '='],
                    [0.08, 'both'],
                    [0.4, 'both'],
                    [0.62, '@'],
                ],
                ev: [
                    [0.11, '@cut'],
                    [0.246, 'grip', [0, -0.5, 0, -1.6, 0, 0]],
                ],
            },
            // ダッシュ: 引いてから、刃を前へ突き出したまま進む(hold の間は止まる)
            dash: {
                dur: 0.52,
                hold: 0.13,
                gun: [
                    [0, null],
                    [0.045, [-0.27, -0.27, 0.29, 0.08, 0.05, 0.9], 'O'],
                    [0.11, [-0.11, -0.235, 0.63, 0.03, 0.05, 1.45], 'I'],
                    [0.2, [-0.115, -0.24, 0.61, 0.04, 0.05, 1.42]],
                    [0.52, null],
                ],
                L: [
                    [0, '='],
                    [0.09, 'out'],
                    [0.24, 'out'],
                    [0.5, '@'],
                ],
                ev: [],
            },
            // 眺め: 指で2回転 → 刃の面を見せて手でなで、指ではじく → ふたを開けて弾を見る → 閉めて一回転
            inspect: {
                dur: 5.6,
                gun: [
                    [0, null],
                    [0.36, [-0.27, -0.25, 0.48, 0.25, 0.05, 0.0]],
                    [1.3, [-0.27, -0.24, 0.48, 0.25, 0.05, 0.0]],
                    [1.42, [-0.265, -0.29, 0.48, 0.08, 0.05, 0.02], 'O'],
                    [1.95, [-0.25, -0.2, 0.52, 0.52, 0.98, 0.18]],
                    [3.0, [-0.26, -0.19, 0.52, 0.56, 1.06, 0.26]],
                    [3.5, [-0.11, -0.215, 0.37, 0.3, 0.48, -0.3]],
                    [4.05, [-0.105, -0.205, 0.36, 0.33, 0.54, -0.34]],
                    [4.22, [-0.115, -0.26, 0.37, 0.18, 0.46, -0.24], 'I'],
                    [4.42, [-0.24, -0.25, 0.46, 0.3, 0.15, 0.0]],
                    [5.0, [-0.23, -0.24, 0.46, 0.3, 0.12, 0.0]],
                    [5.6, null],
                ],
                roll: [
                    [0.34, 0],
                    [1.36, 2, 'S'],
                    [4.42, 2],
                    [4.96, 3, 'S'],
                ],
                p: {
                    gate: [
                        [3.52, 0],
                        [3.62, 1, 'B'],
                        [4.16, 1],
                        [4.22, 0, 'I'],
                    ],
                },
                L: [
                    [0, '='],
                    [0.24, 'rest'],
                    [1.6, 'rest'],
                    [2.02, 'face0'],
                    [2.62, 'face1'],
                    [2.78, 'flick0'],
                    [2.86, 'flick1', 'I'],
                    [2.94, 'flick0', 'O'],
                    [3.28, 'rest'],
                    [3.9, 'rest'],
                    [4.12, 'shut0'],
                    [4.22, 'shut1', 'I'],
                    [4.3, 'shut0', 'O'],
                    [4.6, 'rest'],
                    [5.5, '@'],
                ],
                ev: [
                    [0.03, 'cloth'],
                    [0.38, 'whirl'],
                    [0.66, 'whirl'],
                    [0.94, 'whirl'],
                    [1.37, 'grip', [0, -0.35, 0, -0.9, 0, 0]],
                    [1.6, 'cloth'],
                    [2.08, 'rub'],
                    [2.86, 'ring', [0.2, 0, 0, 0.2, 0.4, 0.3]],
                    [3.1, 'cloth'],
                    [3.53, 'open'],
                    [4.22, '@shut'],
                    [4.44, 'whirl'],
                    [4.7, 'whirl'],
                    [4.97, 'grip', [0, -0.3, 0, -0.8, 0, 0]],
                    [5.2, 'cock'],
                ],
            },
        },
    },
    flaregun: {
        stance: [-0.15, -0.255, 0.57, 0.02, 0.06, -0.03],
        run: [-0.14, -0.35, 0.44, 0.5, 0.42, 0.14],
        down: [0.02, -0.36, -0.14, -0.9, 0.2, -0.3],
        tp: [0.035, 0.03, -0.08],
        grip: { p: [0, -0.15, -0.056], d: [0.14, 0.2, 0.97], z: [0.06, -0.97, 0.2] },
        spinPiv: [0, -0.066, 0.016],
        spinOut: [0.02, 0.1],
        hands: {
            rest: HD_REST,
            belt: {
                rig: 1,
                fp: [0.18, -0.54, 0.3],
                tp: [0.25, -0.54, 0.18],
                d: [-0.1, -0.6, 0.78],
                z: [0.95, 0.1, 0.2],
            },
            // 弾の底の近くを横からつまんで押し込む。座標は筒の中の弾から
            load0: { ch: 1, p: [0.112, -0.012, -0.235], d: [-0.93, 0.1, 0.34], z: [0.34, 0.1, 0.93] },
            load1: { ch: 1, p: [0.088, -0.01, -0.066], d: [-0.93, 0.1, 0.34], z: [0.34, 0.1, 0.93] },
            off: { ch: 1, p: [0.2, -0.02, -0.15], d: [-0.9, -0.1, 0.42], z: [0.42, 0.05, 0.9] },
            tap0: { p: [0.04, -0.03, 0.33], d: [-0.6, 0.7, 0.3], z: [0.1, -0.3, 0.95] },
            tap1: { p: [0.03, 0.0, 0.33], d: [-0.6, 0.7, 0.3], z: [0.1, -0.3, 0.95] },
        },
        chamber: (u) => {
            const a = u.gun.breakOpen * FLARE_BREAK_ANGLE,
                c = Math.cos(a),
                s = Math.sin(a),
                k = _hdk;
            return k.C.makeRotationX(a).setPosition(
                0,
                (0.1 + 0.25 * c + 0.225 * s) * FLARE_SCALE,
                (0.22 + 0.25 * s - 0.225 * c) * FLARE_SCALE
            );
        },
        prop: (u) => {
            const o = u.createFlareShell(false);
            o.scale.setScalar(FLARE_SCALE);
            return o;
        },
        idleL: () => 'rest',
        clips: {
            // 取り出しは0.2秒: 抜きながら1回転させて、そのまま前へ止める
            draw: {
                dur: 0.2,
                gun: [
                    [0, null],
                    [0.13, [-0.15, -0.195, 0.49, 0.2, 0.075, -0.06], 'O'],
                    [0.2, null],
                ],
                roll: [
                    [0.015, 0],
                    [0.185, 1, 'O'],
                ],
                L: [[0, 'rest']],
                ev: [
                    [0.01, 'whirl'],
                    [0.18, 'grip', [0, -0.3, 0.2, -1.3, 0, 0]],
                    [0.185, 'cock'],
                ],
            },
            // リロードは合計0.75秒: 手首を振って筒を折る → 空の弾が跳ねて出る → 弾を押し込む → 振り上げて閉じる → 1回転
            reload: {
                dur: 0.75,
                lock: 0.75,
                gun: [
                    [0, null],
                    [0.06, [-0.14, -0.175, 0.46, 0.42, 0.12, -0.2], 'O'],
                    [0.125, [-0.115, -0.285, 0.43, 0.06, 0.26, 0.1], 'I'],
                    [0.19, [-0.11, -0.245, 0.42, 0.3, 0.3, 0.14], 'O'],
                    [0.365, [-0.11, -0.25, 0.42, 0.26, 0.3, 0.13]],
                    [0.415, [-0.11, -0.275, 0.435, 0.16, 0.29, 0.11], 'I'],
                    [0.46, [-0.12, -0.3, 0.43, 0.02, 0.22, 0.0]],
                    [0.53, [-0.145, -0.18, 0.47, 0.46, 0.06, -0.14], 'O'],
                    [0.75, null],
                ],
                roll: [
                    [0.525, 0],
                    [0.72, 1, 'S'],
                ],
                p: {
                    brk: [
                        [0.055, 0],
                        [0.125, 1.04, 'I'],
                        [0.165, 1],
                        [0.455, 1],
                        [0.52, 0, 'I'],
                    ],
                },
                L: [
                    [0, 'rest'],
                    [0.02, 'rest'],
                    [0.15, 'belt'],
                    [0.17, 'belt'],
                    [0.32, 'load0'],
                    [0.415, 'load1', 'I'],
                    [0.45, 'load1'],
                    [0.52, 'off'],
                    [0.68, 'rest'],
                ],
                ev: [
                    [0.06, '@open'],
                    [0.135, '@eject'],
                    [0.16, '@take'],
                    [0.415, '@seat'],
                    [0.52, '@close'],
                    [0.54, 'whirl'],
                    [0.722, 'grip', [0, -0.22, 0.1, -0.8, 0, 0]],
                ],
            },
            // 眺め: 2回転 → 横を見せて筒を指ではじく → 折って中の弾を見る → 閉じて構える
            inspect: {
                dur: 4.6,
                gun: [
                    [0, null],
                    [0.3, [-0.15, -0.19, 0.48, 0.2, 0.08, 0.0]],
                    [1.1, [-0.15, -0.185, 0.48, 0.2, 0.08, 0.0]],
                    [1.22, [-0.15, -0.24, 0.48, 0.02, 0.08, 0.0], 'O'],
                    [1.7, [-0.12, -0.15, 0.44, 0.28, 1.05, 0.14]],
                    [2.45, [-0.12, -0.145, 0.44, 0.33, 1.15, 0.22]],
                    [2.72, [-0.115, -0.17, 0.43, 0.38, 0.35, -0.1]],
                    [2.8, [-0.11, -0.265, 0.42, 0.1, 0.32, 0.06], 'I'],
                    [2.98, [-0.105, -0.235, 0.39, 0.26, 0.34, 0.13]],
                    [3.62, [-0.105, -0.228, 0.385, 0.29, 0.38, 0.15]],
                    [3.74, [-0.115, -0.285, 0.41, 0.06, 0.26, 0.02]],
                    [3.83, [-0.145, -0.185, 0.46, 0.46, 0.08, -0.12], 'O'],
                    [4.6, null],
                ],
                roll: [
                    [0.28, 0],
                    [1.14, 2, 'S'],
                ],
                p: {
                    brk: [
                        [2.71, 0],
                        [2.8, 1.04, 'I'],
                        [2.86, 1],
                        [3.74, 1],
                        [3.82, 0, 'I'],
                    ],
                },
                L: [
                    [0, 'rest'],
                    [1.6, 'rest'],
                    [2.02, 'tap0'],
                    [2.1, 'tap1', 'I'],
                    [2.18, 'tap0', 'O'],
                    [2.26, 'tap1', 'I'],
                    [2.36, 'tap0', 'O'],
                    [2.7, 'rest'],
                ],
                ev: [
                    [0.03, 'cloth'],
                    [0.32, 'whirl'],
                    [0.58, 'whirl'],
                    [0.84, 'whirl'],
                    [1.15, 'grip', [0, -0.3, 0, -0.8, 0, 0]],
                    [1.36, 'cloth'],
                    [2.1, 'tick'],
                    [2.26, 'tick'],
                    [2.72, '@open'],
                    [3.82, '@close'],
                    [4.4, 'grip'],
                ],
            },
        },
    },
};
const _hdk = {
    sx: 1,
    d0: new Float64Array(6),
    Q: new Float64Array(6),
    G2: new THREE.Matrix4(),
    p2: new THREE.Vector3(),
    q2: new THREE.Quaternion(),
    C: new THREE.Matrix4(),
    G: new THREE.Matrix4(),
    a: new Float64Array(6),
    b: new Float64Array(6),
    H: new Float64Array(6),
    ha: { p: new THREE.Vector3(), q: new THREE.Quaternion() },
    hb: { p: new THREE.Vector3(), q: new THREE.Quaternion() },
    v: new THREE.Vector3(),
    v2: new THREE.Vector3(),
    q: new THREE.Quaternion(),
};
let _hdGbM = null;
function hdGbMats() {
    return _hdGbM || (_hdGbM = gbMaterials());
}

// ---------- 状態と台本 ----------
function hdState(mesh) {
    const d = mesh.userData;
    return (
        d.hd ||
        (d.hd = {
            key: '',
            clip: null,
            t: 0,
            evi: 0,
            cur: new Float64Array(6),
            from: new Float64Array(6),
            mix: 1,
            sp: new Float64Array(12),
            bl: 0,
            blT: 0,
            run: 0,
            walk: 0,
            breath: 0,
            sway: [0, 0],
            yaw: null,
            pit: 0,
            air: 0,
            ground: true,
            eq: '',
            hs: 0,
            ham: 1,
            trig: 0,
            flash: 0,
            prop: null,
            last: null,
            hm: 1,
        })
    );
}
function hdOf(mesh) {
    const g = mesh.userData.heldGun;
    return (g && g.userData.isHd) || '';
}
function hdDrop(st) {
    if (st.prop && st.prop.parent) st.prop.parent.remove(st.prop);
    st.prop = null;
}
function hdClear(mesh, key) {
    // 別の武器へ替えた時
    const st = mesh.userData.hd;
    if (!st) return;
    hdDrop(st);
    st.key = key || '';
    st.shk = st.orb = st.pad = 0;
    st.lastR = null;
    st.clip = null;
    st.t = 0;
    st.mix = st.hm = 1;
    st.sp.fill(0);
    st.bl = st.blT = st.run = st.hs = st.trig = st.flash = 0;
    st.ham = 1;
    st.yaw = null;
    st.last = null;
    st.eq = '';
    const D = HD[key];
    if (D) st.cur.set(D.stance);
}
function hdNow(st) {
    // 続けて別の動きへ移る時、手は今ある場所から動き出す
    const D = HD[st.key];
    if (!D || !D.two) return;
    if (st.now && st.last) {
        st.last.p.copy(st.now.p);
        st.last.q.copy(st.now.q);
    }
    if (st.nowR && st.lastR) {
        st.lastR.p.copy(st.nowR.p);
        st.lastR.q.copy(st.nowR.q);
    }
    st.hmR = 0;
}
function hdPlay(mesh, clip) {
    const st = hdState(mesh),
        key = hdOf(mesh);
    if (!key) return false;
    if (st.key !== key) hdClear(mesh, key);
    hdDrop(st);
    hdNow(st);
    st.from.set(st.cur);
    st.clip = clip;
    st.t = 0;
    st.evi = 0;
    st.mix = 1;
    st.hm = 0;
    return true;
}
function hdStop(mesh) {
    // 途中で止める。今の姿勢から、構えへなめらかに戻る
    const st = mesh.userData.hd;
    if (!st || !st.clip) return;
    hdDrop(st);
    hdNow(st);
    st.from.set(st.cur);
    st.clip = null;
    st.mix = 0;
    st.hm = 0;
}
function hdClip(st) {
    return st && st.clip && HD[st.key] ? HD[st.key].clips[st.clip] : null;
}
function hdTrack(K, t, from, H, out) {
    let i = 1;
    while (i < K.length - 1 && t >= K[i][0]) i++;
    const A = K[i - 1],
        C = K[i],
        a = A[1] || (i === 1 ? from : H),
        c = C[1] || H,
        w = chtEase(Math.max(0, Math.min(1, (t - A[0]) / (C[0] - A[0]))), C[2]);
    for (let n = 0; n < 6; n++) out[n] = a[n] + (c[n] - a[n]) * w;
}
const HD_RING = { ring: 1, rub: 1 };
function hdSound(n, mesh, v) {
    if (HD_RING[n]) chtSound(n, mesh, v);
    else revSound(n, mesh, v);
}
function hdFling(u, o, at, vel, spin) {
    // 銃から飛び出す物。vel: 銃の向きでの速さ + 上
    const B = u.body;
    B.updateWorldMatrix(true, false);
    B.getWorldQuaternion(_hdk.q);
    o.position.set(...at);
    B.localToWorld(o.position);
    o.quaternion.copy(_hdk.q);
    scene.add(o);
    const v = new THREE.Vector3(vel[0], vel[1], vel[2]).applyQuaternion(_hdk.q);
    v.y += vel[3];
    activeCasings.push({ mesh: o, vel: v, rotVel: new THREE.Vector3(...spin), bounces: 0 });
}
function hdEvent(n, st, mesh, u, local) {
    const D = HD[st.key];
    if (D.step) {
        if (!D.event || !D.event(n, st, mesh)) hdSound(n, mesh);
        return;
    }
    const R = () => Math.random() - 0.5;
    if (st.key === 'gunblade')
        switch (n) {
            case '@eject':
                u.shell.visible = false;
                hdFling(
                    u,
                    buildGbShell(hdGbMats()),
                    GB_GEO.chamber,
                    [-0.55 + R() * 0.3, 0.6, -0.55 + R() * 0.3, 1.7 + Math.random() * 0.5],
                    [14 + R() * 8, R() * 10, R() * 12]
                );
                hdSound('eject', mesh, 0.55);
                chtKick(st, [0, -0.1, 0, -0.35, 0, 0]);
                return;
            case '@take':
                hdDrop(st);
                st.prop = HD.gunblade.prop(u);
                return;
            case '@seat':
                hdDrop(st);
                u.shell.visible = true;
                hdSound('seat', mesh, 0.8);
                chtKick(st, [0, -0.22, 0, -0.45, 0, 0]);
                return;
            case '@shut':
                hdSound('close', mesh, 0.9);
                chtKick(st, [0, -0.4, 0, -0.9, 0, 0.3]);
                return;
            case '@cut':
                playGunbladeSwingSound(local ? null : mesh.position, st.clip === 's2' ? 1.15 : local ? 1 : 0.8);
                return;
        }
    else
        switch (n) {
            case '@open':
                playFlareBreakOpenSound();
                return;
            case '@eject':
                flareEject(u);
                chtKick(st, [0, -0.15, 0, -0.6, 0, 0]);
                return;
            case '@take':
                hdDrop(st);
                st.prop = HD.flaregun.prop(u);
                return;
            case '@seat':
                hdDrop(st);
                flareShellShow(u, 'live');
                u.gun.chamber = 'LIVE';
                if (local) {
                    u.gun.magAmmo = Math.max(0, u.gun.magAmmo - 1);
                    updateAmmoUI();
                }
                playFlareInsertSound();
                chtKick(st, [0, -0.1, 0.45, -0.7, 0, 0]);
                return;
            case '@close':
                playFlareSnapCloseSound();
                chtKick(st, [0, 0.1, 0, 0.9, 0, -0.5]);
                return;
        }
    hdSound(n, mesh);
}
// 1コマ進める(自分も相手も同じ)
function hdAdvance(mesh, u, delta, local) {
    const st = hdState(mesh),
        g = u.gun;
    if (st.hs > 0) {
        st.hs -= delta;
        delta *= 0.12;
    } // 斬り当てた瞬間だけ、刃が止まって見える
    let C = hdClip(st);
    const v = {};
    if (C) {
        st.t += delta;
        while (st.clip && st.evi < C.ev.length && C.ev[st.evi][0] <= st.t) {
            const e = C.ev[st.evi++];
            hdEvent(e[1], st, mesh, u, local);
            if (e[2]) chtKick(st, e[2]);
        }
        for (const n in C.p || {}) v[n] = revTrack(C.p[n], st.t);
        if (st.t >= C.dur) {
            hdDrop(st);
            st.clip = null;
            st.mix = 1;
            st.from.set(st.cur);
            C = null;
        }
    }
    st.trig = Math.max(0, st.trig - delta * 7);
    if (st.flash > 0) st.flash -= delta;
    if (HD[st.key].step) {
        st.bl += (st.blT - st.bl) * smoothK(delta, st.blT ? 7 : 10);
        HD[st.key].step(mesh, u, st, delta, C, v);
    } else if (st.key === 'gunblade') {
        st.bl += (st.blT - st.bl) * smoothK(delta, st.blT ? 9 : 13);
        st.gate = C && C.p ? v.gate || 0 : (st.gate || 0) * Math.max(0, 1 - delta * 26);
        const h = st.blT || st.trig > 0.4 ? 0 : 1;
        st.ham += (h - st.ham) * smoothK(delta, h ? 22 : 60);
        u.gate.rotation.x = 1.85 * st.gate;
        u.hammer.rotation.x = -0.62 * st.ham;
        u.trigger.rotation.x = -0.45 * st.trig;
        u.flash.visible = st.flash > 0;
        if (!(C && C.p)) u.shell.visible = !local || g.magAmmo > 0 || !st.blT;
    } else {
        g.breakOpen = C && C.p ? v.brk || 0 : g.breakOpen < 0.01 ? 0 : g.breakOpen * Math.max(0, 1 - delta * 22);
        g.barrelTilt = g.spinAngle = g.spinYaw = 0;
        if (st.fireT > 0 && (st.fireT -= delta) <= 0) g.firing = false;
        applyFlareTransforms(u);
    }
}
function hdBusy(k) {
    // 使っている途中や、手に何も無い時は、眺めない
    if (k === 'fist') return fistAttack.punching;
    if (k === 'warhorn') return warhornState.blowing;
    if (k === 'medkit') return medkitAction.active;
    if (k === 'grappler') return grapple.phase !== 'idle';
    if (k === 'epistol') return isEpistolFiringNow();
    if (k === 'exogun') return exoState.rel.t >= 0;
    if (k === 'orbital') return !orbState.hasRod || orbState.swing.t >= 0;
    if (k === 'dagger') {
        const a = daggerState.anim;
        return a.rel >= 0 || a.h[0] >= 0 || a.h[1] >= 0 || !a.vis[0] || !a.vis[1];
    }
    if (THROWABLE_CONFIG[k])
        return throwAnim.active || throwableAmmo[k] <= 0 || (k === 'satchel' && satchelDetonateAnim.active);
    if (k === 'jumppad') return jumpPadState.charges <= 0;
    if (k === 'lance')
        return !lanceState.hasLance || lanceState.adsDown || lanceWindingDown() || lanceState.anim.thrustT >= 0;
    if (k === 'knife') return knifeSwing.active || knifeThrust.active;
    return k === 'shield' && shieldState.bashing;
}
function updateHd(delta) {
    // 毎フレーム、武器の処理の前に呼ぶ
    const one = (mesh, eq, local) => {
        const k = hdOf(mesh),
            st = mesh.userData.hd;
        if (!k) {
            if (st && st.key) hdClear(mesh, '');
            return;
        }
        const s = hdState(mesh);
        if (s.key !== k) hdClear(mesh, k);
        const e = eq ? eq.state : 'idle';
        if (e !== s.eq) {
            s.eq = e;
            if (e === 'draw') {
                const D = HD[k];
                for (let i = 0; i < 6; i++) s.cur[i] = D.stance[i] + D.down[i];
                hdPlay(mesh, 'draw');
            } else if (e === 'holster') hdStop(mesh);
        }
        if (HD[k].sync) HD[k].sync(mesh, s);
        hdAdvance(mesh, mesh.userData.heldGun.userData, delta, local);
    };
    one(player, equipAnim, true);
    {
        const st = player.userData.hd;
        if (
            st &&
            (st.clip === 'inspect' || st.clip === 'clapOn' || st.clip === 'clapOff') &&
            (inspBusy() || pvp.isDown)
        )
            hdStop(player);
    }
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (e && e.mesh) one(e.mesh, e.equipAnim, false);
    }
    if (isRangeActive()) for (const b of rangeBots) if (b.kind === 'grenade') one(b.rig, null, false); // 射撃場の、手榴弾を投げるボット
}
// ---------- カタナ(台本。構えは両手。当たりの判定・時間は KATANA_CONFIG と MELEE_SWEEP_CONFIG のまま) ----------
HD.katana = {
    stance: [-0.145, -0.285, 0.48, 0.88, 0.3, 0.2],
    run: [-0.3, -0.4, 0.4, 0.62, -0.42, 0.5],
    down: [0.1, -0.4, -0.12, -0.9, 0.7, 0.3],
    tp: [0.02, 0.06, -0.06],
    grip: { p: [0, 0, -0.012], ax: [0, 0, -1] },
    spinPiv: [0, 0, 0],
    spinOut: [0.1, 0.22],
    edge: [new THREE.Vector3(0, 0.165, 0.93), new THREE.Vector3(0, 0.0, 0.42)],
    hands: {
        rest: HD_REST,
        both: { p: [0, 0, -0.118], ax: [0, 0, -1] },
        out: { rig: 1, fp: [0.4, -0.42, 0.28], tp: [0.44, -0.24, 0.14], d: [0.45, 0.25, 0.86], z: [0.2, -0.95, 0.15] },
        hip: { rig: 1, fp: [0.17, -0.47, 0.3], tp: [0.2, -0.42, 0.16], d: [-0.6, -0.4, 0.69], z: [0.7, -0.55, 0.4] },
        spine: { p: [0.0, 0.128, 0.56], d: [0.3, -0.9, 0.3], z: [0.9, 0.2, -0.3] },
        wipe0: { p: [0.03, 0.072, 0.19], d: [-0.6, -0.76, 0.24], z: [0.2, 0.1, 0.97] },
        wipe1: { p: [0.03, 0.205, 0.8], d: [-0.6, -0.7, 0.38], z: [0.2, 0.3, 0.93] },
    },
    idleL: () => 'both',
    clips: {
        // 抜く: 左の腰から横へ抜いて、刃を返して両手で構える
        draw: {
            dur: 0.62,
            cut: [0.06, 0.24],
            gun: [
                [0, null],
                [0.06, [0.09, -0.4, 0.3, -0.25, 1.3, -1.2], 'O'],
                [0.21, [-0.3, -0.23, 0.44, 0.35, -0.55, -1.05], 'S'],
                [0.3, [-0.31, -0.23, 0.43, 0.55, -0.56, -0.7]],
                [0.62, null],
            ],
            L: [
                [0, 'hip'],
                [0.16, 'hip'],
                [0.34, 'rest'],
                [0.58, '@'],
            ],
            ev: [
                [0.02, 'cloth'],
                [0.06, 'ring'],
                [0.1, '@whoosh'],
                [0.58, 'grip', [0, -0.25, 0, -0.6, 0, 0]],
            ],
        },
        // 4段: 右上から左下 → 左から右へ → 右下から左上 → 両手で左上から右下。どれも 0.31秒の前後で前を通る
        k0: {
            dur: 0.98,
            cut: [0.17, 0.42],
            gun: [
                [0, null],
                [0.19, [-0.3, -0.11, 0.36, 1.35, -0.42, 0.5]],
                [0.305, [-0.11, -0.215, 0.56, 0.2, 0.05, 0.95], 'I'],
                [0.39, [0.12, -0.31, 0.51, -0.26, 0.9, 1.15], 'O'],
                [0.56, [0.145, -0.325, 0.48, -0.31, 1.0, 1.18]],
                [0.98, null],
            ],
            L: [
                [0, '='],
                [0.12, 'both'],
                [0.22, 'both'],
                [0.36, 'out'],
                [0.62, 'out'],
                [0.92, '@'],
            ],
            ev: [[0.185, '@cut']],
        },
        k1: {
            dur: 0.98,
            cut: [0.17, 0.42],
            gun: [
                [0, null],
                [0.185, [0.13, -0.27, 0.4, 0.13, 1.25, -1.15]],
                [0.305, [-0.08, -0.235, 0.57, 0.02, 0.06, -1.4], 'I'],
                [0.39, [-0.33, -0.19, 0.45, 0.14, -0.9, -1.38], 'O'],
                [0.56, [-0.345, -0.185, 0.42, 0.18, -1.0, -1.35]],
                [0.98, null],
            ],
            L: [
                [0, '='],
                [0.16, 'both'],
                [0.24, 'both'],
                [0.36, 'out'],
                [0.62, 'out'],
                [0.92, '@'],
            ],
            ev: [[0.185, '@cut']],
        },
        k2: {
            dur: 0.98,
            cut: [0.17, 0.42],
            gun: [
                [0, null],
                [0.185, [-0.29, -0.27, 0.43, -0.12, -0.66, 2.0]],
                [0.305, [-0.1, -0.245, 0.57, 0.06, 0.05, 2.25], 'I'],
                [0.39, [0.1, -0.09, 0.47, 0.76, 0.7, 2.05], 'O'],
                [0.56, [0.115, -0.075, 0.44, 0.84, 0.78, 1.98]],
                [0.98, null],
            ],
            L: [
                [0, '='],
                [0.2, 'out'],
                [0.6, 'out'],
                [0.92, '@'],
            ],
            ev: [[0.185, '@cut']],
        },
        k3: {
            dur: 1.02,
            cut: [0.18, 0.42],
            gun: [
                [0, null],
                [0.2, [0.05, -0.07, 0.34, 1.65, 0.48, -0.35]],
                [0.305, [-0.08, -0.205, 0.56, 0.26, 0.04, -0.7], 'I'],
                [0.385, [-0.2, -0.275, 0.54, -0.23, -0.42, -0.8], 'O'],
                [0.58, [-0.21, -0.285, 0.52, -0.25, -0.46, -0.8]],
                [1.02, null],
            ],
            L: [
                [0, '='],
                [0.12, 'both'],
            ],
            ev: [
                [0.195, '@cut'],
                [0.39, 'grip', [0, -0.55, 0, -1.7, 0, 0]],
            ],
        },
        // 受け流し: 刃を横に寝かせて前へ。左手は背を支える
        parry: {
            dur: 1.55,
            gun: [
                [0, null],
                [0.09, [-0.215, -0.15, 0.47, 0.1, 1.42, -1.15], 'O'],
                [0.17, [-0.215, -0.165, 0.45, 0.09, 1.4, -1.1]],
                [0.8, [-0.212, -0.16, 0.455, 0.11, 1.41, -1.12]],
                [1.55, [-0.215, -0.165, 0.45, 0.09, 1.4, -1.1]],
            ],
            L: [
                [0, '='],
                [0.12, 'spine'],
            ],
            ev: [
                [0.02, 'whirl'],
                [0.09, 'ring', [0, 0.1, 0.45, 0.4, 0, 0]],
            ],
        },
        // 眺め: 立てた刃を返して光を走らせる → 背を左手でなでる → 手首で一回転 → 血振りして構え直す
        inspect: {
            dur: 5.4,
            cut: [4.28, 4.46],
            gun: [
                [0, null],
                [0.5, [-0.19, -0.29, 0.5, 1.22, 0.42, 0.85]],
                [1.05, [-0.185, -0.285, 0.5, 1.24, 0.46, -0.75]],
                [1.7, [-0.25, -0.185, 0.48, 0.22, 1.12, 0.12]],
                [2.95, [-0.255, -0.18, 0.49, 0.28, 1.2, 0.26]],
                [3.35, [-0.23, -0.25, 0.48, 0.42, 0.12, 0.05]],
                [4.02, [-0.23, -0.245, 0.48, 0.42, 0.12, 0.05]],
                [4.26, [-0.18, -0.12, 0.4, 1.25, 0.25, -0.2]],
                [4.42, [-0.33, -0.36, 0.48, -0.3, -0.62, -0.5], 'I'],
                [4.72, [-0.335, -0.365, 0.47, -0.31, -0.64, -0.5]],
                [5.4, null],
            ],
            roll: [
                [3.34, 0],
                [3.98, 1, 'S'],
            ],
            L: [
                [0, '='],
                [0.2, 'both'],
                [0.95, 'both'],
                [1.68, 'wipe0'],
                [1.8, 'wipe0'],
                [2.72, 'wipe1'],
                [3.0, 'out'],
                [3.25, 'rest'],
                [4.6, 'rest'],
                [5.25, '@'],
            ],
            ev: [
                [0.03, 'cloth'],
                [0.62, 'ring'],
                [1.15, 'cloth'],
                [1.84, 'rub'],
                [2.7, 'ring', [0, 0, 0, 0.2, 0, 0.3]],
                [3.36, 'whirl'],
                [3.98, 'grip', [0, -0.25, 0, -0.7, 0, 0]],
                [4.28, '@cut'],
                [5.22, 'grip', [0, -0.2, 0, -0.5, 0, 0]],
            ],
        },
    },
    event(n, st, mesh) {
        if (n === '@cut' || n === '@whoosh') {
            const l = mesh === player;
            playGunbladeSwingSound(
                l ? null : mesh.position,
                n === '@whoosh' ? 0.45 : st.clip === 'k3' ? 0.95 : l ? 0.75 : 0.6
            );
            return true;
        }
    },
    sync(mesh, st) {
        // 斬る・受け流すの状態に、台本を合わせる(自分も相手も同じ)
        const e = mesh === player ? null : findRemoteEntryByMesh(mesh),
            a = e ? e.katanaAttack : katanaAttack,
            b = e ? e.katanaParry : katanaParry;
        if (!a || !b) return;
        if (a.swinging) {
            if (!(st.kt >= 0 && a.t >= st.kt)) hdPlay(mesh, 'k' + (a.stage & 3));
            st.kt = a.t;
        } else st.kt = -1;
        if (b.active) {
            if (st.clip !== 'parry' && !st.par) hdPlay(mesh, 'parry');
            st.par = true;
            if (st.clip === 'parry' && st.t > 1.5) st.t = 1.5;
        } else {
            st.par = false;
            if (st.clip === 'parry') hdStop(mesh);
        }
    },
    step() {},
};
