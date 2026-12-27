const KNIFE_SCALE = 1.0;
const KNIFE_ARM_STRETCH = 1.0;
const KNIFE_CONFIG = {
    range: 2.0,
    cooldown: 0.55,
    damageBody: 40,
    damageHead: 65,
    damageBack: 150,

    backstabDotThreshold: -0.7,
    hitTime: 0.14,
    swingDuration: 0.42,

    thrustRange: 2.4,
    thrustCooldown: 1.0,

    thrustDuration: 0.95,
    thrustHitTime: 0.2,
};

// ---------- ナイフのモデル ----------
// 実寸(m)、+Z=刃先、-Y=刃、原点はつばのすぐ後ろ。まっすぐな背・腹のふくらんだ幅広の刃・大きな八角のつば・巻き溝の柄
//   KNF_ST: [前後, 背の高さ, 背側のしのぎ, 刃側のしのぎ, 刃先の高さ, 厚みの半分]
const KNF_ST = [
        [0.074, 0.032, 0.026, -0.022, -0.036, 0.007],
        [0.16, 0.034, 0.024, -0.026, -0.044, 0.007],
        [0.25, 0.035, 0.021, -0.034, -0.06, 0.0068],
        [0.325, 0.036, 0.017, -0.038, -0.069, 0.0064],
        [0.4, 0.036, 0.012, -0.03, -0.059, 0.0056],
        [0.46, 0.035, 0.01, -0.01, -0.034, 0.0044],
        [0.505, 0.032, 0.014, 0.006, -0.006, 0.0028],
    ],
    KNF_TIP = [0.548, 0.026];
function triGeo(list) {
    const v = [];
    for (const t of list) for (const p of t) v.push(p[0], p[1], p[2]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
    return g;
}
function buildKnifeModel() {
    const wrapper = new THREE.Group(),
        body = new THREE.Group(),
        B = revBaker();
    wrapper.add(body);
    const flat = kcMat(0x9d97a9, 0.44, 0.06, 0.4),
        back = kcMat(0x7f869f, 0.42, 0.1, 0.42),
        edge = kcMat(0xc9c5d6, 0.38, 0.06, 0.46),
        neck = kcMat(0x2a3040, 0.55, 0.12, 0.22),
        black = kcMat(0x12141a, 0.62, 0.08, 0.16),
        wrap = kcMat(0x1d2028, 0.76, 0.04, 0.08),
        tan = kcMat(0x8d7a66, 0.7, 0.04, 0.12);
    flat.emissive.setHex(0x1d1b22);
    back.emissive.setHex(0x141620);
    edge.emissive.setHex(0x26252c);
    const F = [],
        K = [],
        E = [],
        S = KNF_ST,
        n = S.length - 1,
        tip = [0, KNF_TIP[1], KNF_TIP[0]];
    const quad = (o, s, a, b, c, d) => {
            if (s > 0) o.push([a, c, b], [b, c, d]);
            else o.push([a, b, c], [b, d, c]);
        },
        P = (s, i, k) => [k === 1 ? s * S[i][5] * 0.45 : k === 4 ? 0 : s * S[i][5], S[i][k], S[i][0]];
    for (const s of [1, -1])
        for (let i = 0; i <= n; i++)
            for (const [o, a, b] of [
                [K, 1, 2],
                [F, 2, 3],
                [E, 3, 4],
            ]) {
                if (i < n) quad(o, s, P(s, i, a), P(s, i + 1, a), P(s, i, b), P(s, i + 1, b));
                else o.push(s > 0 ? [P(s, i, a), P(s, i, b), tip] : [P(s, i, a), tip, P(s, i, b)]);
            }
    for (let i = 0; i < n; i++) quad(K, 1, P(-1, i, 1), P(-1, i + 1, 1), P(1, i, 1), P(1, i + 1, 1));
    K.push([P(-1, n, 1), P(1, n, 1), tip]);
    B.add(flat, triGeo(F));
    B.add(back, triGeo(K));
    B.add(edge, triGeo(E));
    // 首・つば
    B.add(
        neck,
        revSlab(
            [
                [0.044, 0.03],
                [0.079, 0.03],
                [0.079, -0.034],
                [0.044, -0.034],
            ],
            0.02,
            0.003
        )
    );
    B.add(
        black,
        burstPrism(
            [
                [0, 0.072],
                [0.013, 0.07],
                [0.026, 0.052],
                [0.026, -0.052],
                [0.013, -0.07],
                [0, -0.072],
            ],
            0.014,
            0.046,
            0.005
        )
    );
    // 柄: 太めの八角。溝をはさんで巻き、間に細い茶の線
    const oct = (k) => [
        [0, 0.029 * k],
        [0.0125 * k, 0.0265 * k],
        [0.0215 * k, 0.015 * k],
        [0.0215 * k, -0.015 * k],
        [0.0125 * k, -0.0265 * k],
        [0, -0.029 * k],
    ];
    B.add(black, burstPrism(oct(0.86), -0.14, 0.018, 0));
    for (let i = 0; i < 6; i++) {
        const z = -0.128 + i * 0.0238;
        B.add(wrap, burstPrism(oct(1), z, z + 0.0185, 0.003));
        if (i < 5) B.add(tan, burstPrism(oct(0.92), z + 0.0195, z + 0.0225, 0));
    }
    B.add(
        black,
        burstPrism(
            [
                [0, 0.038],
                [0.016, 0.035],
                [0.026, 0.022],
                [0.026, -0.026],
                [0.016, -0.041],
                [0, -0.044],
            ],
            -0.172,
            -0.134,
            0.006
        )
    );
    B.to(body);
    wrapper.userData = {
        isKnife: true,
        isHd: 'knife',
        rightHanded: true,
        oneHanded: true,
        ownViewRig: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        body,
        knifeGroup: body,
    };
    return wrapper;
}
