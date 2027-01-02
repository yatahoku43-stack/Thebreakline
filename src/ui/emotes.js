// エモート
// 使えるのは、ロビーと、試合の後の勝利の画面だけ。姿勢は時刻だけで決まり、いつもの姿勢の計算が終わった後に上からかぶせる。次のコマの頭で元へ戻す(unposeEmo)
// 姿勢の書き方: b=胴 [前へ, 左へ回す, 右へ傾ける] / h=頭(同じ) / R=体ごと回す(腰が中心) / y=高さ / g=1なら足が床に付くように自動で上げ下げ
const EMO_HANG = [0.4, -0.54, 0.05, 0.08, -1, 0.06, 0, 0.1, 1],
    EMO_LEN = 42;
function emoLegUV(u, v, side) {
    // ももの向き u と、すねの向き v から(外, 上, 前)
    const q = side ? 1 : -1,
        U = new THREE.Vector3(u[0] * q, u[1], u[2]).normalize(),
        V = new THREE.Vector3(v[0] * q, v[1], v[2]).normalize(),
        Y = U.clone().negate(),
        Z = V.clone().addScaledVector(U, -V.dot(U)).normalize().negate(),
        X = new THREE.Vector3().crossVectors(Y, Z),
        e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z), 'XYZ');
    return [e.x, e.y, e.z, Math.acos(Math.max(-1, Math.min(1, U.dot(V))))];
}

function emoP(o) {
    // 数字を1列に並べる(混ぜやすいように)
    const L = o.L || [-0.02, 0.05, 0.03, -0.02, 0.05, 0.03],
        l = o.U
            ? [...emoLegUV(o.U[0], o.U[1], 0), ...emoLegUV(o.U[2], o.U[3], 1)]
            : [L[0], 0, -L[1], L[2], L[3], 0, L[4], L[5]];
    return [
        ...(o.b || [0, 0, 0]),
        ...(o.h || [0, 0, 0]),
        ...(o.R || [0, 0, 0]),
        o.y || 0,
        o.g === undefined ? 1 : o.g,
        ...l,
        ...(o.r || o.m || EMO_HANG),
        ...(o.a || o.m || EMO_HANG),
        0,
        0,
        0,
        0,
        0,
    ].slice(0, EMO_LEN);
}
const EMO_I = { b: 0, h: 3, R: 6, y: 9, g: 10, l: 11, r: 19, a: 28 };
const EMO = (() => {
    const S = emoP({}),
        TAU = Math.PI * 2,
        sm = (x) => {
            x = Math.max(0, Math.min(1, x));
            return x * x * (3 - 2 * x);
        },
        I = EMO_I;
    const PUNCH = (x) => [x, 0.0, 0.6, -0.05, 0, 1, 1, 0, 0],
        CH = [0.36, -0.33, -0.05, 0, -0.1, 1, 0, 1, 0],
        FR = [-0.72, 0.06, 0.62, 0.52, 0.06, 0.04],
        FL = [0.52, 0.06, 0.04, -0.72, 0.06, 0.62],
        UP = [0.62, 0.33, 0.06, 0.02, 1, 0.05, 0, 0, 1],
        DN = [0.62, -0.32, 0.06, 0.02, -1, 0.05, 0, 0, 1],
        FW = [0.36, -0.24, 0.36, 0, 0, 1, 0, 1, 0];
    const HS = {
            g: 0,
            y: 0.54,
            r: [0.6, 0.545, 0.02, 0.435, 0.9, 0, 0, 0, 1],
            a: [0.84, 0.16, 0.1, 1, 0.15, 0.1, 0, 0, 1],
        },
        hs = (yaw, L, ro) => emoP(Object.assign({}, HS, { R: [Math.PI, yaw, -0.45 + (ro || 0)], L, h: [-0.35, 0, 0] }));
    const MED = [0.41, -0.3, 0.25, 0.25, -0.35, 0.9, 1, 0, 0],
        MW = [0.64, 0.1, 0.1, 1, 0.1, 0.1, 0, 0, 1],
        MU = [0.34, 0.56, 0.06, -0.25, 1, 0, 0, 0, 1];
    return {
        // コモン
        c1: {
            dur: 2.9,
            k: [
                [0, S],
                [
                    0.32,
                    emoP({
                        r: [0.56, 0.34, 0.14, 0.1, 1, 0.05, 1, 0, 0.1],
                        b: [0, 0.08, -0.05],
                        h: [-0.05, 0.05, -0.12],
                    }),
                ],
                [
                    2.45,
                    emoP({
                        r: [0.56, 0.34, 0.14, 0.1, 1, 0.05, 1, 0, 0.1],
                        b: [0, 0.08, -0.05],
                        h: [-0.05, 0.05, -0.12],
                    }),
                ],
                [2.9, S],
            ],
            f: (E, t) => {
                const k = sm((t - 0.2) / 0.2) * sm((2.55 - t) / 0.25),
                    s = Math.sin((t - 0.2) * 13) * k;
                E[I.r] += s * 0.12;
                E[I.r + 3] += s * 0.55;
                E[2] += s * 0.02;
                E[5] += s * 0.03;
            },
        },
        c2: {
            dur: 3.0,
            k: [
                [0, S],
                [0.3, emoP({ m: [0.16, 0.0, 0.36, -0.1, 0.55, 0.85, 0, 1, -0.5], b: [0.05, 0, 0], h: [0.02, 0, 0] })],
                [2.6, emoP({ m: [0.16, 0.0, 0.36, -0.1, 0.55, 0.85, 0, 1, -0.5], b: [0.05, 0, 0], h: [0.02, 0, 0] })],
                [3.0, S],
            ],
            f: (E, t) => {
                const on = t > 0.3 && t < 2.65,
                    u = on ? ((t - 0.3) / 0.235) % 1 : 0.5,
                    g = on ? Math.abs(Math.cos(u * Math.PI)) : 0,
                    x = 0.175 - 0.128 * g * g;
                if (on) {
                    E[I.r] = E[I.a] = x;
                    E[I.y] -= 0.008 * g;
                    E[3] += 0.05 * g;
                }
            },
            ev: Array.from({ length: 10 }, (_, i) => [0.3 + 0.235 * i, 'clap', i % 2 ? 0.34 : 0.42]),
        },
        c3: {
            dur: 2.6,
            k: [
                [0, S],
                [0.25, emoP({ L: [0, 0.02, 0, 0, 0.02, 0] })],
                [
                    0.75,
                    emoP({
                        b: [0.82, 0, 0],
                        h: [0.28, 0, 0],
                        L: [0.1, 0.02, 0, 0.1, 0.02, 0],
                        m: [0.3, -0.53, 0.14, -0.1, -1, 0.1, 0, 0.1, 1],
                    }),
                ],
                [
                    1.65,
                    emoP({
                        b: [0.86, 0, 0],
                        h: [0.3, 0, 0],
                        L: [0.1, 0.02, 0, 0.1, 0.02, 0],
                        m: [0.3, -0.53, 0.14, -0.1, -1, 0.1, 0, 0.1, 1],
                    }),
                ],
                [2.3, emoP({ L: [0, 0.02, 0, 0, 0.02, 0] })],
                [2.6, S],
            ],
            ev: [
                [0.3, 'cloth', 0.5],
                [1.7, 'cloth', 0.4],
            ],
        },
        // レア
        r1: {
            dur: 2.7,
            k: [
                [0, S],
                [
                    0.32,
                    emoP({
                        L: [-0.7, 0.14, 1.15, -0.7, 0.14, 1.15],
                        b: [0.42, 0, 0],
                        h: [0.15, 0, 0],
                        m: [0.46, -0.4, 0.18, -0.1, -0.7, 0.6, 0, 1, 0.5],
                    }),
                ],
                [
                    0.52,
                    emoP({
                        g: 0,
                        y: 0.2,
                        L: [0.15, 0.2, 0.5, -0.1, 0.2, 0.35],
                        b: [-0.2, 0, 0],
                        h: [-0.25, 0, 0],
                        m: [0.56, 0.46, 0.06, -0.1, 1, 0, 1, 0, 0.3],
                    }),
                ],
                [
                    0.78,
                    emoP({
                        L: [-0.35, 0.26, 0.55, -0.35, 0.26, 0.55],
                        b: [0.06, 0, 0],
                        h: [-0.1, 0, 0],
                        m: [0.6, 0.16, 0.18, -0.1, 1, 0.1, 1, 0, 0.3],
                    }),
                ],
                [
                    0.95,
                    emoP({
                        L: [-0.2, 0.26, 0.3, -0.2, 0.26, 0.3],
                        b: [-0.08, 0, 0],
                        h: [-0.18, 0, 0],
                        m: [0.6, 0.3, 0.16, -0.1, 1, 0.1, 1, 0, 0.3],
                    }),
                ],
                [
                    2.25,
                    emoP({
                        L: [-0.2, 0.26, 0.3, -0.2, 0.26, 0.3],
                        b: [-0.08, 0, 0],
                        h: [-0.18, 0, 0],
                        m: [0.6, 0.3, 0.16, -0.1, 1, 0.1, 1, 0, 0.3],
                    }),
                ],
                [2.7, S],
            ],
            f: (E, t) => {
                const k = sm((t - 0.95) / 0.1) * sm((2.3 - t) / 0.15),
                    p = Math.max(0, Math.sin((t - 0.95) * 9.5)) * k;
                E[I.r + 1] -= p * 0.14;
                E[I.a + 1] -= p * 0.14;
                E[I.l] -= p * 0.14;
                E[I.l + 4] -= p * 0.14;
                E[I.l + 3] += p * 0.28;
                E[I.l + 7] += p * 0.28;
                E[0] += p * 0.1;
            },
            ev: [
                [0.36, 'whFist', 0.7],
                [0.72, 's_concrete', 0.7],
            ],
        },
        r2: {
            dur: 2.8,
            k: [
                [0, S],
                [0.25, emoP({ L: [0, 0.01, 0, 0, 0.01, 0], b: [-0.03, 0, 0] })],
                [
                    0.45,
                    emoP({
                        L: [0, 0.01, 0, 0, 0.01, 0],
                        b: [-0.05, 0, 0],
                        h: [-0.05, 0, 0],
                        r: [0.375, 0.42, 0.21, -0.62, 0.72, 0.1, 0.5, 0.45, 0.8],
                    }),
                    'O',
                ],
                [
                    2.1,
                    emoP({
                        L: [0, 0.01, 0, 0, 0.01, 0],
                        b: [-0.05, 0, 0],
                        h: [-0.05, 0, 0],
                        r: [0.375, 0.42, 0.21, -0.62, 0.72, 0.1, 0.5, 0.45, 0.8],
                    }),
                ],
                [2.32, emoP({ L: [0, 0.01, 0, 0, 0.01, 0], b: [-0.02, 0, 0] }), 'O'],
                [2.8, S],
            ],
            ev: [
                [0.16, 's_tile', 0.5],
                [0.34, 'cloth', 0.9],
                [2.14, 'cloth', 0.7],
            ],
        },
        r3: {
            dur: 6.4,
            loop: 1.0,
            k: [
                [0, S],
                [
                    0.45,
                    emoP({
                        L: [-1.1, 0.1, 1.9, -1.1, 0.1, 1.9],
                        b: [0.35, 0, 0],
                        m: [0.44, -0.44, -0.1, 0, -1, -0.3, 0, 0, 1],
                    }),
                ],
                [
                    0.9,
                    emoP({
                        g: 0,
                        y: -0.445,
                        L: [-1.47, 0.16, 0.05, -2.12, 0.05, 1.96],
                        b: [-0.42, 0, 0],
                        h: [0.12, 0, 0],
                        m: [0.43, -0.25, -0.38, 0.15, -0.7, -0.7, 1, 0, 0],
                    }),
                ],
                [
                    6.4,
                    emoP({
                        g: 0,
                        y: -0.445,
                        L: [-1.47, 0.16, 0.05, -2.12, 0.05, 1.96],
                        b: [-0.42, 0, 0],
                        h: [0.12, 0, 0],
                        m: [0.43, -0.25, -0.38, 0.15, -0.7, -0.7, 1, 0, 0],
                    }),
                ],
            ],
            f: (E, t) => {
                const k = sm((t - 0.9) / 0.3),
                    u = ((t - 1) / 5.4) * TAU;
                E[4] += Math.sin(u) * 0.38 * k;
                E[5] += Math.sin(u * 2) * 0.07 * k;
                E[3] -= (0.1 + Math.sin(u * 2 + 1) * 0.08) * k;
                E[I.l + 1] += Math.sin(u * 3) * 0.1 * k;
                E[0] += Math.sin(u * 2) * 0.012 * k;
            },
            ev: [[0.8, 'cloth', 0.8]],
        },
        // レジェンド
        l1: {
            dur: 5.6,
            k: [
                [0, S],
                [0.35, emoP({ L: [0, 0.02, 0, 0, 0.02, 0], m: [0.07, -0.02, 0.34, -0.3, 0.8, 0.5, 0, 0.4, 1] })],
                [
                    0.75,
                    emoP({
                        L: FL,
                        b: [0.06, 0.5, 0],
                        h: [0, -0.4, 0],
                        a: [0.4, -0.34, 0.34, 0.1, -0.8, 0.6, 1, 0, 0],
                        r: CH,
                    }),
                ],
                [
                    1.05,
                    emoP({
                        L: FL,
                        b: [0.06, 0.45, 0],
                        h: [0, -0.4, 0],
                        a: [0.4, -0.34, 0.34, 0.1, -0.8, 0.6, 1, 0, 0],
                        r: CH,
                    }),
                ],
                [1.17, emoP({ L: FL, b: [0.12, 0.42, 0], h: [0, -0.35, 0], r: PUNCH(0.2), a: CH }), 'I'],
                [1.45, emoP({ L: FL, b: [0.12, 0.4, 0], h: [0, -0.35, 0], r: PUNCH(0.2), a: CH })],
                [1.57, emoP({ L: FL, b: [0.12, -0.42, 0], h: [0, 0.35, 0], a: PUNCH(0.2), r: CH }), 'I'],
                [1.85, emoP({ L: FL, b: [0.12, -0.4, 0], h: [0, 0.35, 0], a: PUNCH(0.2), r: CH })],
                [
                    2.05,
                    emoP({
                        L: [-1.3, 0, 1.7, 0.05, 0.05, 0.25],
                        b: [-0.05, 0, 0],
                        r: CH,
                        a: [0.3, 0.02, 0.34, -0.1, 0.8, 0.5, 0, 0.4, 1],
                    }),
                ],
                [
                    2.18,
                    emoP({
                        L: [-1.85, 0, 0.05, 0.12, 0.05, 0.22],
                        b: [-0.34, 0, 0],
                        h: [0.2, 0, 0],
                        r: [0.5, -0.3, -0.1, 0.2, -1, 0, 0, 0, 1],
                        a: [0.34, 0.02, 0.3, -0.1, 0.8, 0.5, 0, 0.4, 1],
                    }),
                    'I',
                ],
                [
                    2.36,
                    emoP({
                        L: [-1.75, 0, 0.1, 0.1, 0.05, 0.22],
                        b: [-0.3, 0, 0],
                        h: [0.2, 0, 0],
                        r: [0.5, -0.3, -0.1, 0.2, -1, 0, 0, 0, 1],
                        a: [0.34, 0.02, 0.3, -0.1, 0.8, 0.5, 0, 0.4, 1],
                    }),
                ],
                [2.62, emoP({ L: FR, b: [0.1, -0.35, 0], m: [0.3, 0.05, 0.3, -0.1, 0.8, 0.5, 0, 0.4, 1] })],
                [
                    2.86,
                    emoP({
                        L: [-0.5, 0.06, 0.9, -0.5, 0.06, 0.9],
                        b: [0.15, 0.7, 0],
                        R: [0, 0.5, 0],
                        m: [0.3, -0.05, 0.3, -0.1, 0.8, 0.5, 0, 0.4, 1],
                    }),
                ],
                [
                    3.14,
                    emoP({
                        g: 0,
                        y: 0.34,
                        L: [-0.1, 1.55, 0.02, -0.6, 0.1, 1.5],
                        b: [0, 0.2, 0.3],
                        h: [0, 0.2, 0],
                        R: [0, -Math.PI * 1.25, 0.1],
                        m: [0.52, 0.0, 0.22, -0.2, 0.9, 0.2, 0, 0, 1],
                    }),
                ],
                [
                    3.4,
                    emoP({
                        L: [-0.8, 0.3, 1.25, -0.8, 0.3, 1.25],
                        b: [0.25, 0, 0],
                        R: [0, -TAU, 0],
                        m: [0.45, -0.2, 0.25, 0, -0.4, 0.9, 0, 1, 0],
                    }),
                ],
                [3.85, emoP({ L: [-0.62, 0.42, 1.05, -0.62, 0.42, 1.05], b: [0.05, 0, 0], R: [0, -TAU, 0], m: CH })],
                [4.15, emoP({ L: [-0.62, 0.42, 1.05, -0.62, 0.42, 1.05], b: [0.05, 0, 0], R: [0, -TAU, 0], m: CH })],
                [
                    4.27,
                    emoP({
                        L: [-0.66, 0.42, 1.12, -0.66, 0.42, 1.12],
                        b: [0.16, 0, 0],
                        R: [0, -TAU, 0],
                        r: PUNCH(0.1),
                        a: CH,
                    }),
                    'I',
                ],
                [
                    4.95,
                    emoP({
                        L: [-0.66, 0.42, 1.12, -0.66, 0.42, 1.12],
                        b: [0.16, 0, 0],
                        R: [0, -TAU, 0],
                        r: PUNCH(0.1),
                        a: CH,
                    }),
                ],
                [5.6, emoP({ R: [0, -TAU, 0] })],
            ],
            ev: [
                [0.6, 'cloth', 0.9],
                [1.09, 'whFist', 0.9],
                [1.17, '@hit', ['R']],
                [1.49, 'whFist', 0.9],
                [1.57, '@hit', ['L']],
                [2.06, 'whBlade', 0.8],
                [2.18, '@hit', ['F']],
                [2.9, 'whBig', 0.9],
                [3.14, '@hit', ['F']],
                [3.38, 's_concrete', 1],
                [4.19, 'whBig', 0.8],
                [4.27, '@hit', ['R', 0, 0, 2]],
                [4.27, 'whFist', 1],
            ],
        },
        l2: {
            dur: 5.6,
            loop: 0.0,
            snap: 0.1,
            k: [
                [0, emoP({ r: UP, a: DN, b: [0, 0.25, 0], h: [0, 0.6, 0], L: [-0.3, 0.16, 0.5, 0, 0.16, 0] })],
                [0.4, emoP({ r: DN, a: UP, b: [0, -0.25, 0], h: [0, -0.6, 0], L: [0, 0.16, 0, -0.3, 0.16, 0.5] })],
                [0.8, emoP({ r: UP, a: UP, h: [0.3, 0, 0], L: [-0.35, 0.2, 0.6, -0.35, 0.2, 0.6] })],
                [1.2, emoP({ r: DN, a: DN, h: [-0.2, 0, 0], L: [0, 0.2, 0, 0, 0.2, 0] })],
                [1.6, emoP({ m: FW, b: [0, 0.6, 0], h: [0, -0.6, 0], L: [-0.2, 0.16, 0.35, -0.2, 0.16, 0.35] })],
                [2.0, emoP({ m: FW, b: [0, -0.6, 0], h: [0, 0.6, 0], L: [-0.2, 0.16, 0.35, -0.2, 0.16, 0.35] })],
                [
                    2.4,
                    emoP({
                        r: [0.62, -0.1, 0.34, 0, 0, 1, 0, 1, 0],
                        a: DN,
                        b: [0.55, 0, 0],
                        h: [0.3, 0, 0],
                        L: [0.05, 0.16, 0, 0.05, 0.16, 0],
                    }),
                ],
                [
                    2.8,
                    emoP({
                        r: UP,
                        a: [0.92, 0.02, 0.05, 1, 0, 0, 0, 0, 1],
                        b: [0, 0, 0.28],
                        h: [0, 0, -0.35],
                        L: [0, 0.3, 0, -0.5, 0.1, 0.9],
                    }),
                ],
                [
                    3.2,
                    emoP({
                        a: UP,
                        r: [0.92, 0.02, 0.05, 1, 0, 0, 0, 0, 1],
                        b: [0, 0, -0.28],
                        h: [0, 0, 0.35],
                        L: [-0.5, 0.1, 0.9, 0, 0.3, 0],
                    }),
                ],
                [
                    3.6,
                    emoP({
                        m: [0.92, 0.02, 0.05, 1, 0, 0, 0, 0, 1],
                        R: [0, Math.PI / 2, 0],
                        h: [0, -0.7, 0],
                        L: [-0.2, 0.16, 0.35, 0, 0.16, 0],
                    }),
                ],
                [4.0, emoP({ r: UP, a: DN, R: [0, Math.PI, 0], L: [0, 0.16, 0, -0.2, 0.16, 0.35] })],
                [
                    4.4,
                    emoP({ r: DN, a: UP, R: [0, Math.PI * 1.5, 0], h: [0, 0.7, 0], L: [-0.2, 0.16, 0.35, 0, 0.16, 0] }),
                ],
                [
                    4.8,
                    emoP({
                        m: FW,
                        R: [0, TAU, 0],
                        L: [-0.5, 0.2, 0.95, -0.5, 0.2, 0.95],
                        b: [0.2, 0, 0],
                        h: [-0.2, 0, 0],
                    }),
                ],
                [
                    5.2,
                    emoP({
                        m: [0.5, 0.42, 0.2, -0.3, 1, 0, 0, 0, 1],
                        R: [0, TAU, 0],
                        h: [-0.2, 0, 0.3],
                        L: [0, 0.2, 0, 0, 0.2, 0],
                    }),
                ],
                [
                    5.6,
                    emoP({
                        r: UP,
                        a: DN,
                        R: [0, TAU, 0],
                        b: [0, 0.25, 0],
                        h: [0, 0.6, 0],
                        L: [-0.3, 0.16, 0.5, 0, 0.16, 0],
                    }),
                ],
            ],
            f: (E, t) => {
                const q = t % 0.4,
                    j = Math.exp(-q * 16) * Math.sin(q * 90) * 0.02;
                for (const i of [I.r + 1, I.a + 1, 4, 0]) E[i] += j;
            },
            ev: Array.from({ length: 14 }, (_, i) => [i * 0.4 + 0.01, i % 2 ? 'latch' : 'gear', 0.3]),
        },
        l3: {
            dur: 6.0,
            k: [
                [0, S],
                [
                    0.35,
                    emoP({
                        L: [-0.9, 0.08, 1.2, 0.1, 0.08, 0.5],
                        b: [0.55, 0, 0],
                        m: [0.42, 0.36, 0.3, 0, 1, 0.3, 1, 0, 0],
                    }),
                ],
                [
                    0.62,
                    emoP({
                        g: 0,
                        y: 0.22,
                        R: [Math.PI * 0.55, 0, -0.2],
                        L: [0.6, 0.15, 0.5, -0.2, 0.15, 0.3],
                        h: [-0.4, 0, 0],
                        m: [0.46, 0.55, 0.14, 0.1, 1, 0.1, 1, 0, 0],
                    }),
                ],
                [0.95, hs(0, [-0.35, 0.22, 0.5, 0.35, 0.25, 0.2])],
                [1.25, hs(0, [0.35, 0.3, 0.9, -0.55, 0.3, 0.2], 0.05)],
                [2.0, hs(Math.PI * 0.66, [-0.55, 0.35, 0.2, 0.45, 0.3, 1.0], -0.04)],
                [2.8, hs(Math.PI * 1.33, [0.1, 1.0, 0.1, 0.1, 1.0, 0.1], 0.03)],
                [3.6, hs(TAU, [0.35, 0.3, 0.9, -0.55, 0.3, 0.2], -0.03)],
                [4.5, hs(TAU, [0.02, 0.06, 0.05, 0.02, 0.06, 0.05])],
                [
                    4.85,
                    emoP({
                        g: 0,
                        y: 0.2,
                        R: [Math.PI * 1.55, TAU, -0.1],
                        L: [-0.6, 0.15, 0.8, -0.4, 0.15, 0.8],
                        m: [0.5, 0.45, 0.0, 0.1, 1, 0, 0, 0, 1],
                    }),
                ],
                [
                    5.12,
                    emoP({
                        R: [TAU, TAU, 0],
                        L: [-0.85, 0.16, 1.3, -0.85, 0.16, 1.3],
                        b: [0.35, 0, 0],
                        m: [0.62, -0.1, 0.1, 0.8, -0.3, 0, 0, 0, 1],
                    }),
                ],
                [
                    5.45,
                    emoP({
                        R: [TAU, TAU, 0],
                        b: [-0.1, 0, 0],
                        h: [-0.15, 0, 0],
                        m: [0.66, 0.38, 0.05, 0.5, 1, 0, 0, 0, 1],
                    }),
                ],
                [6.0, emoP({ R: [TAU, TAU, 0] })],
            ],
            f: (E, t) => {
                const k = sm((t - 1) / 0.2) * sm((4.5 - t) / 0.2),
                    h = Math.abs(Math.sin(((t - 1.25) * Math.PI) / 0.78));
                if (k > 0 && t > 1.25 && t < 3.6) E[I.y] += 0.1 * h * k;
                E[I.R + 2] += Math.sin(t * 5) * 0.025 * k;
            },
            ev: [
                [0.5, 'whBig', 0.7],
                [0.93, 'r_slap', 0.8],
                [0.93, '@dust', [-0.14, 0.03, 0]],
                [2.03, 'r_slap', 0.6],
                [2.81, 'r_slap', 0.6],
                [3.59, 'r_slap', 0.6],
                [2.03, '@dust', [0, 0.03, 0]],
                [2.81, '@dust', [0, 0.03, 0]],
                [3.59, '@dust', [0, 0.03, 0]],
                [4.6, 'whBig', 0.8],
                [5.1, 's_concrete', 1],
                [5.1, '@dust', [0, 0.03, 0, 1.6]],
            ],
        },
        // ミスティック
        m1: {
            dur: 9.0,
            loop: 1.2,
            fx: 'aura',
            k: [
                [0, S],
                [
                    0.3,
                    emoP({
                        L: [-0.6, 0.1, 1.05, -0.6, 0.1, 1.05],
                        b: [0.2, 0, 0],
                        m: [0.45, -0.3, 0.2, 0, -0.6, 0.8, 0, 1, 0],
                    }),
                ],
                [
                    1.2,
                    emoP({
                        g: 0,
                        y: 0.3,
                        U: [
                            [0.74, -0.1, 0.66],
                            [-0.86, -0.34, 0.3],
                            [0.74, -0.06, 0.66],
                            [-0.86, -0.06, 0.14],
                        ],
                        h: [0.1, 0, 0],
                        m: MED,
                    }),
                ],
                [
                    9.0,
                    emoP({
                        g: 0,
                        y: 0.3,
                        U: [
                            [0.74, -0.1, 0.66],
                            [-0.86, -0.34, 0.3],
                            [0.74, -0.06, 0.66],
                            [-0.86, -0.06, 0.14],
                        ],
                        h: [0.1, 0, 0],
                        m: MED,
                    }),
                ],
            ],
            f: (E, t) => {
                const k = sm((t - 0.9) / 0.6),
                    u = ((t - 1.2) / 7.8) * TAU;
                E[I.y] += Math.sin(u * 2) * 0.055 * k;
                E[I.R + 2] += Math.sin(u) * 0.05 * k;
                E[I.R] += Math.sin(u * 2 + 1) * 0.03 * k;
                E[3] += Math.sin(u * 2) * 0.03 * k;
            },
            ev: [[0.35, 'warp', 0.5]],
        },
        m2: {
            dur: 4.4,
            fx: 'tornado',
            k: [
                [0, S],
                [
                    0.35,
                    emoP({
                        L: [-0.45, 0.14, 0.8, -0.45, 0.14, 0.8],
                        b: [0.12, -0.7, 0],
                        h: [0, 0.3, 0],
                        r: [0.58, -0.05, 0.25, 0.6, 0, 0.8, 0, 0, 1],
                        a: [0.05, -0.05, 0.42, -1, 0, 0.3, 0, 1, 0],
                    }),
                ],
                [0.9, emoP({ L: [0, 0.1, 0.1, -0.5, 0.1, 1.2], g: 0, y: 0.18, m: MW })],
                [1.7, emoP({ g: 0, y: 0.52, L: [0.05, 0.03, 0.05, -0.7, 0.0, 1.5], m: MU, h: [-0.15, 0, 0] })],
                [2.9, emoP({ g: 0, y: 0.6, L: [0.05, 0.03, 0.05, -0.7, 0.0, 1.5], m: MU, h: [-0.15, 0, 0] })],
                [
                    3.45,
                    emoP({
                        L: [-0.75, 0.22, 1.2, -0.75, 0.22, 1.2],
                        b: [0.3, 0, 0],
                        m: [0.72, -0.1, 0.0, 1, -0.2, 0, 0, 0, 1],
                    }),
                ],
                [
                    3.8,
                    emoP({
                        b: [-0.12, 0, 0],
                        h: [-0.18, 0, 0],
                        L: [-0.05, 0.22, 0.1, -0.05, 0.22, 0.1],
                        m: [0.66, 0.38, 0.05, 0.5, 1, 0, 0, 0, 1],
                    }),
                ],
                [4.4, S],
            ],
            f: (E, t) => {
                const u = Math.max(0, Math.min(1, (t - 0.35) / 3.1)),
                    v = u - Math.sin(u * TAU) / TAU;
                E[I.R + 1] += v * TAU * 9;
            },
            ev: [
                [0.4, 'whBig', 1],
                [0.75, 'whBlade', 0.8],
                [1.15, 'whBig', 0.9],
                [1.55, 'whBlade', 0.8],
                [1.95, 'whBig', 0.9],
                [2.35, 'whBlade', 0.8],
                [2.75, 'whBig', 0.8],
                [3.43, 'boom', 0.28],
                [3.43, '@dust', [0, 0.03, 0, 2.2]],
            ],
        },
        m3: {
            dur: 9.4,
            loop: 1.4,
            fx: 'throne',
            k: [
                [0, S],
                [0.45, emoP({ m: [0.62, 0.3, 0.08, 0.4, 1, 0, 0, 0, 1], b: [-0.08, 0, 0], h: [-0.2, 0, 0] })],
                [0.75, emoP({ m: [0.62, 0.3, 0.08, 0.4, 1, 0, 0, 0, 1], b: [-0.08, 0, 0], h: [-0.2, 0, 0] })],
                [
                    1.4,
                    emoP({
                        g: 0,
                        y: 0.0,
                        U: [
                            [-0.12, 0.16, 1],
                            [-0.62, -0.62, 0.36],
                            [0.05, 0.0, 1],
                            [0.02, -1, 0.1],
                        ],
                        b: [0.02, 0.1, -0.16],
                        h: [0.06, 0, -0.1],
                        r: [0.28, 0.06, 0.26, -0.45, 1, 0.1, 0, 0, 1],
                        a: [0.46, -0.2, 0.3, 0, -0.1, 1, 1, 0, 0],
                    }),
                ],
                [
                    9.4,
                    emoP({
                        g: 0,
                        y: 0.0,
                        U: [
                            [-0.12, 0.16, 1],
                            [-0.62, -0.62, 0.36],
                            [0.05, 0.0, 1],
                            [0.02, -1, 0.1],
                        ],
                        b: [0.02, 0.1, -0.16],
                        h: [0.06, 0, -0.1],
                        r: [0.28, 0.06, 0.26, -0.45, 1, 0.1, 0, 0, 1],
                        a: [0.46, -0.2, 0.3, 0, -0.1, 1, 1, 0, 0],
                    }),
                ],
            ],
            f: (E, t) => {
                const k = sm((t - 1.4) / 0.4),
                    u = ((t - 1.4) / 8) * TAU;
                E[I.l + 3] += Math.sin(u * 4) * 0.1 * k;
                E[4] += Math.sin(u) * 0.14 * k;
                E[0] += Math.sin(u * 3) * 0.01 * k;
                E[I.a + 1] += Math.max(0, Math.sin(u * 8)) * 0.018 * k;
            },
            ev: [
                [0.15, 'warp', 0.45],
                [0.75, 'gear', 0.5],
                [1.3, 'cloth', 0.9],
                [1.95, 'latch', 0.6],
            ],
        },
    };
})();
const _emV = new THREE.Vector3(),
    _emW = new THREE.Vector3(),
    _emE = new THREE.Euler(0, 0, 0, 'YXZ'),
    _emQ = new THREE.Quaternion(),
    _emR = new THREE.Quaternion(),
    _emB = new THREE.Quaternion(),
    _emX = new THREE.Vector3(1, 0, 0),
    _emOut = new Array(EMO_LEN).fill(0);
function emoAt(D, t) {
    // 台本の時刻 t の姿勢
    const K = D.k,
        E = _emOut;
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1][0]) i++;
    const A = K[i],
        B = K[i + 1];
    let u = Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0])));
    if (D.snap) {
        const s = B[0] - A[0];
        u = Math.max(0, Math.min(1, (t - B[0] + D.snap) / Math.min(s, D.snap)));
        u = 1 - (1 - u) * (1 - u);
    } else u = B[2] === 'I' ? u * u : B[2] === 'O' ? 1 - (1 - u) * (1 - u) * (1 - u) : u * u * (3 - 2 * u);
    for (let n = 0; n < EMO_LEN; n++) E[n] = A[1][n] + (B[1][n] - A[1][n]) * u;
    if (D.f) D.f(E, t);
    return E;
}

function emoStart(mesh, id, at) {
    const k = id.slice(2),
        D = EMO[k],
        d = mesh && mesh.userData;
    if (!D || !d || !d.armPivots) return false;
    unposeEmo(mesh);
    if (d.emo) emoFxOff(d.emo);
    d.emo = { id, D, t: 0, w: 0, end: false, age: 0, fx: null, mv: 0 };
    if (at > 0) d.emo.t = D.loop === undefined ? Math.min(at, D.dur - 0.1) : at;
    return true;
}

function emoStop(mesh) {
    const e = mesh && mesh.userData.emo;
    if (e && !e.end) e.end = true;
}

function emoClear(mesh) {
    const d = mesh && mesh.userData;
    if (!d || !d.emo) return;
    unposeEmo(mesh);
    emoFxOff(d.emo);
    d.emo = null;
    if (d.vicGun) d.vicGun.visible = true;
}

function unposeEmo(mesh) {
    const d = mesh.userData,
        S = d.emoS;
    if (!S) return;
    d.emoS = null;
    for (const [o, p, , r] of S.n) {
        o.position.copy(p);
        o.rotation.copy(r);
    } // 四元数から戻すと90度を超えた肩がおかしくなるので、角度のまま戻す
    for (const [m, s, y] of S.m) {
        m.scale.y = s;
        m.position.y = y;
    }
}

function poseEmo(mesh, dt, moved) {
    const d = mesh.userData,
        e = d.emo;
    if (!e) return;
    const D = e.D,
        was = e.t;
    dt = Math.min(dt || 0, 0.1);
    e.t += dt;
    e.age += dt;
    let wrap = false;
    if (mesh !== player && moved !== undefined && dt > 0) {
        e.mv = e.age > 0.6 && moved / dt > 0.7 ? e.mv + dt : 0;
        if (e.mv > 0.12) e.end = true;
    } // 相手が歩き出した(止めた知らせが抜けた時のため)
    if (e.t >= D.dur) {
        if (D.loop === undefined) {
            if (!e.end) {
                e.end = true;
                e.w = 0;
            }
            e.t = D.dur;
        } else {
            e.t -= D.dur - D.loop;
            wrap = true;
        }
    }
    e.w += e.end ? -dt / 0.28 : dt / 0.16;
    if (e.w > 1) e.w = 1;
    if (e.end && e.w <= 0) {
        emoClear(mesh);
        return;
    }
    if (D.ev && !e.end)
        for (const v of D.ev)
            if (
                wrap
                    ? v[0] > was || (v[0] >= D.loop && v[0] <= e.t)
                    : (v[0] > was && v[0] <= e.t) || (v[0] === 0 && was === 0)
            )
                emoEvent(mesh, v);
    const E = emoAt(D, e.t),
        I = EMO_I,
        w = e.w * e.w * (3 - 2 * e.w),
        hy = d.legHips[0].position.y,
        ub = d.upperBody,
        ap = d.aimPitchPivot,
        sy = 0.917,
        N = [ub, ...d.legHips, ...d.legKnees, ap, ...d.armPivots, ...d.armElbows, ...d.armWrists],
        neck = mesh.userData.emoNeck,
        heads = neck
            ? [neck]
            : [d.firstPersonHiddenParts[0], d.head, d.skin && d.skin.head].filter((o) => o && o.parent === ub);
    const S = (d.emoS = {
        n: N.concat(heads).map((o) => [o, o.position.clone(), o.quaternion.clone(), o.rotation.clone()]),
        m: [...d.upperArmMeshes, ...d.lowerArmMeshes].map((m) => [m, m.scale.y, m.position.y]),
    });
    const C = _emW.set(0, hy, 0),
        mix = (o, p, q) => {
            const s = S.n.find((x) => x[0] === o);
            if (p) o.position.lerpVectors(s[1], p, w);
            if (q) o.quaternion.copy(s[2]).slerp(q, w);
        };
    // 体ごとの向き → 脚 → 胴 → 頭 → 腕
    const R = _emR.setFromEuler(_emE.set(E[6], E[7], E[8], 'YXZ'));
    let y = E[9];
    const L1 = hy * 0.52,
        L2 = hy - L1,
        lq = [0, 1].map((n) => {
            const o = I.l + n * 4,
                sd = d.legHips[n].position.x;
            return {
                q: new THREE.Quaternion().setFromEuler(new THREE.Euler(E[o], E[o + 1], E[o + 2], 'XYZ')),
                k: new THREE.Quaternion().setFromAxisAngle(_emX, E[o + 3]),
                x: sd,
            };
        });
    if (E[10] > 0) {
        let low = 1e9;
        for (const l of lq) {
            _emV.set(0, -L2, 0).applyQuaternion(l.k);
            _emV.y -= L1;
            _emV.applyQuaternion(l.q);
            low = Math.min(low, hy + _emV.y);
        }
        y += -low * E[10];
    }
    for (let n = 0; n < 2; n++) {
        _emV.set(lq[n].x, 0, 0).applyQuaternion(R);
        _emV.y += hy + y;
        mix(d.legHips[n], _emV, lq[n].q.premultiply(R));
        mix(d.legKnees[n], null, lq[n].k);
    }
    const B = _emB.setFromEuler(_emE.set(E[0], E[1], E[2], 'YXZ')).premultiply(R);
    _emV.set(0, -hy, 0).applyQuaternion(B);
    _emV.y += hy + y;
    mix(ub, _emV, B);
    const ny = d.skinDims.headY - d.skinDims.headR * 0.9,
        H = _emQ.setFromEuler(_emE.set(E[3], E[4], E[5], 'YXZ'));
    for (const o of heads) {
        const s = S.n.find((x) => x[0] === o);
        _emV.copy(s[1]);
        _emV.y -= ny;
        _emV.applyQuaternion(H);
        _emV.y += ny;
        o.position.lerp(_emV, w);
        _emB.copy(s[2]).premultiply(H);
        o.quaternion.slerp(_emB, w);
    }
    _emV.set(0, sy, 0);
    _emB.identity();
    mix(ap, _emV, _emB);
    const was2 = S.n.slice(6, 12),
        keep = [];
    for (let i = 0; i < 2; i++) {
        const o = i ? I.a : I.r,
            q = i ? 1 : -1,
            G = _chtK.H[i];
        chtHand(
            {
                rig: 1,
                fp: [E[o] * q, E[o + 1], E[o + 2]],
                tp: [E[o] * q, E[o + 1], E[o + 2]],
                d: [E[o + 3] * q, E[o + 4], E[o + 5]],
                z: [E[o + 6] * q, E[o + 7], E[o + 8]],
            },
            false,
            G
        );
        const el = G.el;
        G.el = 0;
        chtArm(d, i, G);
        G.el = el;
    }
    if (w < 1) {
        for (const s of was2)
            if (s) {
                const o = s[0];
                _emB.copy(o.quaternion);
                o.quaternion.copy(s[2]).slerp(_emB, w);
                o.position.lerpVectors(s[1], (keep[0] = _emV.copy(o.position)), w);
            }
        for (const [m, sc, py] of S.m) {
            m.scale.y = sc + (m.scale.y - sc) * w;
            m.position.y = py + (m.position.y - py) * w;
        }
    }
    if (e.at) {
        mesh.updateMatrixWorld(true);
        const q = e.at;
        e.at = null;
        if (q.at === 'F') d.legKnees[0].localToWorld(q.m.position.set(0, -L2, 0));
        else d.gunAttachPoints[q.at === 'R' ? 0 : 1].getWorldPosition(q.m.position);
        mesh.worldToLocal(q.m.position);
    }
    if (d.vicGun) d.vicGun.visible = e.w < 0.5;
    emoFxStep(mesh, e, dt, w);
}

// 音と光
var emoG = null;
function emoGfx() {
    // 光の絵と形は全員で共用。半透明は「黒地+加算」だけで作る
    if (emoG) return emoG;
    const C = (w, h, f, rep) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const k = c.getContext('2d', { alpha: false });
        k.fillStyle = '#000';
        k.fillRect(0, 0, w, h);
        f(k);
        const t = new THREE.CanvasTexture(c);
        if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
        return t;
    };
    const dot = C(64, 64, (k) => {
            const g = k.createRadialGradient(32, 32, 0, 32, 32, 32);
            g.addColorStop(0, '#fff');
            g.addColorStop(0.25, '#999');
            g.addColorStop(1, '#000');
            k.fillStyle = g;
            k.fillRect(0, 0, 64, 64);
        }),
        ring = C(256, 256, (k) => {
            const g = k.createRadialGradient(128, 128, 60, 128, 128, 126);
            g.addColorStop(0, '#000');
            g.addColorStop(0.7, '#555');
            g.addColorStop(0.86, '#fff');
            g.addColorStop(0.92, '#888');
            g.addColorStop(1, '#000');
            k.fillStyle = g;
            k.fillRect(0, 0, 256, 256);
        });
    const wind = C(
        256,
        256,
        (k) => {
            k.lineCap = 'round';
            for (let i = 0; i < 26; i++) {
                const y = (i * 47) % 256,
                    x = (i * 83) % 256,
                    v = 40 + ((i * 37) % 130);
                for (const dx of [-256, 0, 256])
                    for (const dy of [-256, 0, 256]) {
                        const g = k.createLinearGradient(x + dx, 0, x + dx + 170, 0);
                        g.addColorStop(0, '#000');
                        g.addColorStop(0.7, 'rgb(' + v + ',' + v + ',' + v + ')');
                        g.addColorStop(1, '#000');
                        k.strokeStyle = g;
                        k.globalCompositeOperation = 'lighter';
                        k.lineWidth = 2 + (i % 5);
                        k.beginPath();
                        k.moveTo(x + dx, y + dy);
                        k.lineTo(x + dx + 170, y + dy - 34);
                        k.stroke();
                    }
            }
        },
        true
    );
    const sigil = C(512, 512, (k) => {
        k.strokeStyle = '#fff';
        k.translate(256, 256);
        const ci = (r, l) => {
            k.lineWidth = l;
            k.beginPath();
            k.arc(0, 0, r, 0, 7);
            k.stroke();
        };
        ci(238, 5);
        ci(222, 2);
        ci(150, 3);
        ci(70, 3);
        k.lineWidth = 3;
        for (const o of [0, Math.PI / 3]) {
            k.beginPath();
            for (let i = 0; i < 4; i++) {
                const a = o + (i * Math.PI * 2) / 3 - Math.PI / 2;
                k.lineTo(Math.cos(a) * 222, Math.sin(a) * 222);
            }
            k.stroke();
        }
        for (let i = 0; i < 36; i++) {
            k.save();
            k.rotate((i * Math.PI) / 18);
            k.fillStyle = '#ccc';
            k.fillRect(-2, -206, 4, i % 3 ? 12 : 26);
            k.restore();
        }
    });
    return (emoG = {
        dot,
        ring,
        wind,
        sigil,
        disc: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
        quad: new THREE.PlaneGeometry(1, 1),
        cone: [
            [0.95, 0.16, 2.3],
            [0.62, 0.1, 2.0],
            [1.25, 0.3, 1.5],
        ].map((s) => new THREE.CylinderGeometry(s[0], s[1], s[2], 28, 6, true).translate(0, s[2] / 2, 0)),
    });
}

function emoAdd(map, color, geo) {
    const m = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
            map,
            color,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
        })
    );
    m.userData.c = new THREE.Color(color);
    m.raycast = () => {};
    m.userData.sharedGfx = m.userData.noMerge = m.userData.noCull = true;
    return m;
}

function emoLit(m, k) {
    m.material.color.copy(m.userData.c).multiplyScalar(Math.max(0, k));
    m.visible = k > 0.004;
}

function emoDots(n, size, color) {
    const G = emoGfx(),
        g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(
        g,
        new THREE.PointsMaterial({
            map: G.dot,
            size,
            color,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            fog: false,
        })
    );
    p.frustumCulled = false;
    p.raycast = () => {};
    p.userData.c = new THREE.Color(color);
    p.userData.sharedGfx = true;
    p.userData.own = true;
    return p;
}

function emoThrone() {
    // 光の玉座と冠(1つの形にまとめた物)
    const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d),
        G = 0xe8b23a,
        V = 0x5a2aa8,
        D = 0x2a1650,
        P = [
            [Bx(0.86, 0.1, 0.76), D, [0, 0.05, 0]],
            [Bx(0.74, 0.3, 0.62), D, [0, 0.25, 0]],
            [Bx(0.8, 0.035, 0.68), G, [0, 0.115, 0]],
            [Bx(0.6, 0.09, 0.56), V, [0, 0.43, 0.03]],
            [Bx(0.72, 1.2, 0.1), D, [0, 0.98, -0.33]],
            [Bx(0.54, 0.92, 0.04), V, [0, 0.98, -0.27]],
        ];
    for (const s of [-1, 1])
        P.push(
            [Bx(0.1, 0.07, 0.56), G, [s * 0.42, 0.68, -0.02]],
            [Bx(0.07, 0.34, 0.07), D, [s * 0.42, 0.49, 0.2]],
            [new THREE.SphereGeometry(0.062, 12, 10), G, [s * 0.42, 0.69, 0.27]],
            [Bx(0.07, 1.34, 0.13), G, [s * 0.37, 1.03, -0.33]],
            [new THREE.ConeGeometry(0.06, 0.2, 4), G, [s * 0.37, 1.8, -0.33]]
        );
    for (const [x, h] of [
        [0, 0.4],
        [-0.17, 0.28],
        [0.17, 0.28],
    ])
        P.push([new THREE.ConeGeometry(0.085, h, 4), G, [x, 1.58 + h / 2, -0.33], [0, Math.PI / 4, 0]]);
    P.push([new THREE.OctahedronGeometry(0.075), 0xff5bd8, [0, 1.52, -0.27], null, [1, 1.3, 0.5]]);
    return chmBake(P, 'l');
}

function emoCrown() {
    const P = [[new THREE.CylinderGeometry(0.19, 0.175, 0.07, 20, 1, true), 0xf2c03c, [0, 0, 0]]];
    for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7;
        P.push(
            [new THREE.ConeGeometry(0.05, 0.14, 4), 0xf2c03c, [Math.sin(a) * 0.185, 0.09, Math.cos(a) * 0.185]],
            [new THREE.SphereGeometry(0.02, 8, 6), 0xff5bd8, [Math.sin(a) * 0.19, 0.165, Math.cos(a) * 0.19]]
        );
    }
    return chmBake(P, 'l');
}

function emoFxMake(e) {
    const G = emoGfx(),
        g = new THREE.Group(),
        k = e.D.fx;
    g.userData.noCull = true;
    const F = { g, hits: [] };
    if (!k) return F;
    if (k === 'aura') {
        F.sig = emoAdd(G.sigil, 0x9a5cff, G.disc);
        F.sig.scale.setScalar(1.9);
        F.sig.position.y = 0.03;
        F.rg = [0, 1, 2].map(() => {
            const m = emoAdd(G.ring, 0x7a4cff, G.disc);
            g.add(m);
            return m;
        });
        F.p = emoDots(46, 0.085, 0xb58cff);
        F.o = [0, 1, 2, 3, 4, 5].map((i) => {
            const m = emoAdd(G.dot, i % 2 ? 0x58e0ff : 0xd070ff, G.quad);
            m.scale.setScalar(0.26);
            g.add(m);
            return m;
        });
        g.add(F.sig, F.p);
    } else if (k === 'tornado') {
        F.c = G.cone.map((geo, i) => {
            const t = G.wind.clone();
            t.needsUpdate = true;
            const m = emoAdd(t, [0x8a5cff, 0x58d8ff, 0xc080ff][i], geo);
            t.repeat.set(2, 1.5);
            m.userData.t = t;
            g.add(m);
            return m;
        });
        F.p = emoDots(70, 0.07, 0xa8c8ff);
        F.rg = [emoAdd(G.ring, 0x8a6cff, G.disc)];
        g.add(F.p, F.rg[0]);
    } else if (k === 'throne') {
        F.th = emoThrone();
        F.cr = emoCrown();
        F.sig = emoAdd(G.sigil, 0xffb640, G.disc);
        F.sig.scale.setScalar(2.3);
        F.sig.position.y = 0.03;
        F.p = emoDots(40, 0.07, 0xffc860);
        g.add(F.th, F.cr, F.sig, F.p);
    }
    return F;
}

function emoFxOff(e) {
    const F = e.fx;
    if (!F) return;
    e.fx = null;
    if (F.g.parent) F.g.parent.remove(F.g);
    F.g.traverse((o) => {
        if (o.userData.own && o.geometry) o.geometry.dispose();
        if (o.userData.t) o.userData.t.dispose();
        if (o.material && !o.userData.keepMat) o.material.dispose();
    });
}

function emoEvent(mesh, v) {
    const p = mesh.position;
    if (v[1] === 'clap') {
        arkSnd('clap', { x: p.x, y: p.y + 1.2, z: p.z }, 24, v[2]);
        return;
    }
    if (v[1][0] === '@') {
        const e = mesh.userData.emo;
        if (!e.fx) e.fx = emoFxMake(e);
        const G = emoGfx(),
            dust = v[1] === '@dust',
            m = emoAdd(G.ring, dust ? 0x8899aa : 0xff6a3c, dust ? G.disc : G.quad);
        const at = v[2][0];
        if (dust) m.position.set(v[2][0], v[2][1], v[2][2]);
        else e.at = { m, at }; // 拳と足の先は、姿勢を付けた後の本当の場所へ
        m.userData.a = 0;
        m.userData.s = (v[2][3] || 1) * (dust ? 1.3 : 0.8);
        e.fx.g.add(m);
        e.fx.hits.push(m);
        return;
    }
    snxPlay(v[1], { pos: _emV.set(p.x, p.y + 0.9, p.z).clone(), vol: v[2], ref: 4, far: 26 });
}

function emoFxStep(mesh, e, dt, w) {
    const D = e.D;
    if (D.fx && !e.fx) e.fx = emoFxMake(e);
    const F = e.fx;
    if (!F) return;
    if (F.g.parent !== mesh) mesh.add(F.g);
    const t = e.age,
        k = w,
        sm = (x) => {
            x = Math.max(0, Math.min(1, x));
            return x * x * (3 - 2 * x);
        };
    for (let i = F.hits.length - 1; i >= 0; i--) {
        const m = F.hits[i];
        m.userData.a += dt / 0.38;
        const a = m.userData.a;
        if (a >= 1) {
            F.g.remove(m);
            m.material.dispose();
            F.hits.splice(i, 1);
            continue;
        }
        m.scale.setScalar(m.userData.s * (0.2 + 0.9 * (1 - (1 - a) * (1 - a))));
        emoLit(m, (1 - a) * (1 - a) * 0.9);
    }
    const P = F.p && F.p.geometry.attributes.position,
        hz = (i, s) => {
            const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
            return x - Math.floor(x);
        };
    if (D.fx === 'aura') {
        const a = sm((t - 0.3) / 0.9) * k;
        F.sig.rotation.y = t * 0.5;
        emoLit(F.sig, a * 0.85);
        F.rg.forEach((m, i) => {
            const u = (t * 0.45 + i / 3) % 1;
            m.position.y = 0.05 + u * 1.7;
            m.scale.setScalar(1.7 - u * 0.7);
            emoLit(m, a * Math.sin(u * Math.PI) * 0.55);
        });
        F.o.forEach((m, i) => {
            const q = t * 1.3 + (i * Math.PI) / 3;
            m.position.set(Math.cos(q) * 0.78, 0.85 + Math.sin(t * 1.7 + i * 2) * 0.34, Math.sin(q) * 0.78);
            m.rotation.y =
                Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z) - mesh.rotation.y;
            emoLit(m, a);
        });
        for (let i = 0; i < P.count; i++) {
            const u = (t * (0.18 + hz(i, 1) * 0.22) + hz(i, 2)) % 1,
                q = hz(i, 3) * 6.283 + t * 0.4,
                r = 0.35 + hz(i, 4) * 0.6;
            P.setXYZ(i, Math.cos(q) * r, u * 2.1, Math.sin(q) * r);
        }
        F.p.material.color.copy(F.p.userData.c).multiplyScalar(a * 0.9);
    } else if (D.fx === 'tornado') {
        const a = sm((e.t - 0.45) / 0.9) * sm((3.45 - e.t) / 0.35) * k;
        F.c.forEach((m, i) => {
            m.userData.t.offset.set(-t * [2.1, 2.8, 1.5][i], -t * 0.5);
            m.rotation.y = -t * 3;
            m.scale.set(0.5 + a * 0.5, 0.25 + a * 0.75, 0.5 + a * 0.5);
            emoLit(m, a * [0.75, 0.8, 0.45][i]);
        });
        F.rg[0].position.y = 0.05;
        F.rg[0].scale.setScalar(1.5 + Math.sin(t * 9) * 0.12);
        emoLit(F.rg[0], a * 0.7);
        for (let i = 0; i < P.count; i++) {
            const u = (t * (0.5 + hz(i, 1) * 0.5) + hz(i, 2)) % 1,
                q = t * (9 - u * 4) + hz(i, 3) * 6.283,
                r = 0.22 + u * 0.85;
            P.setXYZ(i, Math.cos(q) * r, u * 2.3, Math.sin(q) * r);
        }
        F.p.material.color.copy(F.p.userData.c).multiplyScalar(a);
    } else if (D.fx === 'throne') {
        const a = sm((t - 0.1) / 0.5) * k,
            q = Math.min(1, Math.max(0, (t - 0.15) / 0.65)),
            u = 1 - Math.pow(1 - q, 3);
        F.sig.rotation.y = -t * 0.35;
        emoLit(F.sig, a * 0.7);
        F.th.visible = u > 0.01 && w > 0.02;
        F.th.position.set(0, -2.0 * (1 - u), -0.16);
        F.th.scale.setScalar(Math.max(0.01, e.end ? w : 1));
        F.th.material.userData.glow.value = 0.28 + (1 - u) * 1.6;
        const c = sm((t - 1.35) / 0.6),
            ub = mesh.userData.upperBody,
            top = _emV.set(0, mesh.userData.skinDims.headY + mesh.userData.skinDims.headR * 0.96, 0),
            hq = mesh.userData.emoNeck || mesh.userData.head;
        top.copy(hq.position);
        const ny = mesh.userData.emoNeck ? mesh.userData.skinDims.headR * 1.86 : mesh.userData.skinDims.headR * 0.97;
        _emW.set(0, ny + (1 - c) * 0.75 + 0.02, 0).applyQuaternion(hq.quaternion);
        top.add(_emW).applyQuaternion(ub.quaternion).add(ub.position);
        F.cr.visible = t > 1.2 && w > 0.3;
        F.cr.position.copy(top);
        F.cr.quaternion.copy(ub.quaternion).multiply(hq.quaternion);
        if (c < 1) F.cr.rotateY((1 - c) * 5);
        F.cr.material.userData.glow.value = 0.35 + (1 - c) * 1.2;
        for (let i = 0; i < P.count; i++) {
            const s = (t * (0.12 + hz(i, 1) * 0.16) + hz(i, 2)) % 1,
                r = 0.5 + hz(i, 4) * 0.6,
                g = hz(i, 3) * 6.283;
            P.setXYZ(i, Math.cos(g) * r, s * 2.2, Math.sin(g) * r - 0.1);
        }
        F.p.material.color.copy(F.p.userData.c).multiplyScalar(a * (0.6 + 0.3 * Math.sin(t * 5)));
    }
    if (P) P.needsUpdate = true;
}

// 使う・知らせる
var emo = { on: false, was: false, re: 0, el: null, open: false };
function emoOwns(id) {
    return wskOwns(id);
} // 管理者は全部使える

function emoVicMe() {
    const S = duelResultShow;
    return S.active && S.buttonsShown ? S.actors.find((a) => a.id === localPlayerId) || null : null;
}

function emoCan(say) {
    // 今ロビーで使えるか
    if (
        gameMode !== 'lobby' ||
        duel.active ||
        pvp.isDown ||
        isLoadoutScreenOpen() ||
        gms.on ||
        ride.on ||
        rideCab() ||
        lobbyVendOpen ||
        cigShopOpen ||
        cigBanActive ||
        cigPen.active ||
        !state.onGround
    )
        return false;
    const m = lobbySeat.active
        ? '立ってから使えます'
        : lbaArmed()
          ? '武器をしまってから使えます'
          : dn.h[0] || dn.h[1] || cigSt.phase !== 'none'
            ? '手に持っている物を片づけてから使えます'
            : '';
    if (m && say) lobbyDrinkToast(m);
    return !m;
}

function emoPlay(id) {
    if (!boxItem(id) || !emoOwns(id)) return false;
    const a = emoVicMe();
    if (a) {
        emoStart(a.mesh, id);
        broadcastEvent('em', null, { v: id });
        return true;
    }
    if (!emoCan(true)) return false;
    if (!emo.on) emo.was = state.thirdPerson;
    emo.on = true;
    emo.re = 0;
    state.thirdPerson = true;
    emoStart(player, id);
    broadcastEvent('em', null, { v: id, e: 0 });
    return true;
}

function emoEnd() {
    if (!emo.on) return;
    emoStop(player);
    broadcastEvent('em', null, { v: '' });
}

function emoStep(dt, moved) {
    // 姿勢を作る前に、毎フレーム。動く・乗る・倒れるなどで止める
    if (!emo.on) return;
    const e = player.userData.emo;
    if (e && !e.end && (!emoCan() || (dt > 0 && moved / dt > 0.4) || state.sliding || state.crouching)) emoEnd();
    if (!e) {
        emo.on = false;
        if (!duel.active && !ride.on) state.thirdPerson = emo.was;
        return;
    }
    if (gameMode !== 'lobby') {
        emoClear(player);
        emo.on = false;
        return;
    }
    if (!ride.on) state.thirdPerson = true;
    if (!e.end && e.D.loop !== undefined && (emo.re += dt) > 9) {
        emo.re = 0;
        broadcastEvent('em', null, { v: e.id, e: +e.t.toFixed(1) });
    } // 後から来た人のため
}

function emoHear(d) {
    const id = typeof d.v === 'string' ? d.v : '',
        it = id && boxItem(id),
        S = duelResultShow,
        a = S.active && S.actors.find((x) => x.id === d.from),
        e = remotePlayers[d.from],
        mesh = a ? a.mesh : e && e.mesh && gameMode === 'lobby' && e.remoteGameMode === 'lobby' ? e.mesh : null;
    if (!mesh) return;
    if (!it || it.k !== 'e') {
        emoStop(mesh);
        return;
    }
    const now = mesh.userData.emo;
    if (d.e > 0 && now && !now.end && now.id === id) return;
    emoStart(mesh, id, Math.max(0, Math.min(30, +d.e || 0)));
}

// 選ぶ画面
const EMO_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.600" r="2.900" fill="currentColor"/><path d="M12 9v6.500M12 10.200 6.600 8 4.800 3.800M12 10.200l5.400 2.300 2-4M12 15.500l-3.600 6M12 15.500l4.800 2.600-.4 3.700" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function emoToggle(on) {
    if (on === undefined) on = !emo.open;
    if (on === emo.open) return;
    if (on && !emoVicMe() && !emoCan(true) && !emo.on) return;
    emo.open = on;
    if (!emo.el) {
        const el = (emo.el = document.createElement('div'));
        el.id = 'emo';
        document.body.appendChild(el);
        for (const t of ['mousedown', 'touchstart', 'pointerdown'])
            el.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
        el.addEventListener('click', (e) => {
            const b = e.target.closest('[data-em]');
            if (!b) {
                if (e.target === el) emoToggle(false);
                return;
            }
            const a = b.dataset.em;
            if (a === 'x') emoToggle(false);
            else if (a === 'stop') {
                emoEnd();
                emoToggle(false);
            } else if (a === 'shop') {
                emoToggle(false);
                gmsOpen();
            } else if (emoOwns(a)) {
                if (emoPlay(a)) emoToggle(false);
            } else {
                emo.say = '「' + boxItem(a).n + '」はまだ持っていません';
                emoDraw();
            }
        });
    }
    emo.say = '';
    emo.el.classList.toggle('show', on);
    emo.el.classList.toggle('vic', !!emoVicMe());
    if (on) {
        emoDraw();
        if (!isMobileDevice()) blExitLock();
    } else if (gameMode === 'lobby' && !isMobileDevice() && !gms.on) blRequestLock();
}

function emoDraw() {
    const L = [];
    for (const r of 'mlrc') for (let i = 1; i < 4; i++) L.push('e-' + r + i);
    const own = L.filter(emoOwns),
        no = L.filter((x) => !emoOwns(x)),
        c = (id) => {
            const it = boxItem(id),
                R = BOX_RAR[it.rar];
            return (
                '<button type="button" data-em="' +
                id +
                '" class="' +
                (emoOwns(id) ? '' : 'no') +
                '" style="--c:' +
                R.c +
                ';--d:' +
                R.d +
                '"><svg viewBox="0 0 100 100">' +
                boxSvg(it) +
                '</svg><span>' +
                it.n +
                '</span></button>'
            );
        };
    emo.el.innerHTML =
        '<div class="em-w"><div class="em-t"><b>エモート</b><span>' +
        (emo.say || own.length + ' / 12') +
        '</span>' +
        (emo.on ? '<button type="button" data-em="stop">やめる</button>' : '') +
        (no.length && !emoVicMe() ? '<button type="button" data-em="shop">ショップへ</button>' : '') +
        '<button type="button" data-em="x" aria-label="閉じる">✕</button></div><div class="em-g">' +
        own.map(c).join('') +
        no.map(c).join('') +
        '</div></div>';
}
window.addEventListener('keydown', (e) => {
    if (e.repeat || isChatTyping()) return;
    const n = e.target && e.target.tagName;
    if (n === 'INPUT' || n === 'TEXTAREA') return;
    if (e.code === 'KeyI' && (gameMode === 'lobby' || emoVicMe())) {
        e.preventDefault();
        emoToggle();
    } else if (e.code === 'Escape' && emo.open) emoToggle(false);
});
document.getElementById('emo-btn').addEventListener('click', () => emoToggle());
document.getElementById('duel-btn-emote').addEventListener('click', () => emoToggle());
document.querySelector('#emo-btn i').innerHTML = EMO_ICON;
