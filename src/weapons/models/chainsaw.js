const CHAINSAW = {
    damage: 60,
    cooldown: 0.6,
    swingDuration: 0.5,
    moveSpeedMul: 0.9,
    fuelMax: 150,
    fuelPerSec: 15,
    boostSpeedMul: 1.85,
    boostDps: 180,
    boostTick: 0.2,
    cooldownAfter: 8,
    regenEvery: 5,
    regenAmount: 75,
    startDuration: 1.15,
    stopDuration: 0.25,
    equipDuration: 0.7,
    boostReach: 0.55,
};
// ---------- チェーンソーのモデル ----------
// 実寸(m)、+Z=刃の先、原点は後ろの取っ手を握る所。先へ広がる板の周りを、大きな三角の刃が回る
const CHAINSAW_ARM_STRETCH = 1.0;
const CHAINSAW_GEO = {
    frontGrip: new THREE.Vector3(0, 0.196, 0.15),
    starter: new THREE.Vector3(0.098, 0.004, 0.128),
    pull: new THREE.Vector3(0.34, 0.03, -0.09),
    barStart: 0.3,
    barEnd: 0.78,
    h0: 0.07,
    r: 0.102,
    barY: 0.005,
    barHalfH: 0.102,
};
const CHAINSAW_PATH = (() => {
    // 刃の通り道: 上のまっすぐ → 先の丸み → 下のまっすぐ
    const G = CHAINSAW_GEO,
        d = G.barEnd - G.barStart,
        a = Math.asin(G.r / Math.hypot(d, G.h0)) - Math.atan2(G.h0, d),
        len = Math.hypot(d - G.r * Math.sin(a), G.r * Math.cos(a) - G.h0),
        arc = (Math.PI + 2 * a) * G.r;
    return { a, len, arc, total: len * 2 + arc };
})();
function buildChainsawModel() {
    const wrapper = new THREE.Group(),
        body = new THREE.Group(),
        G = CHAINSAW_GEO,
        Q = CHAINSAW_PATH,
        B = revBaker();
    wrapper.add(body);
    const orange = kcMat(0xf07a16, 0.58, 0.04, 0.22),
        deep = kcMat(0xc4590a, 0.62, 0.04, 0.16),
        black = kcMat(0x1a2030, 0.66, 0.06, 0.14),
        plate = kcMat(0x49547c, 0.52, 0.12, 0.28),
        bar = kcMat(0x7480aa, 0.5, 0.1, 0.34),
        tooth = kcMat(0x66709a, 0.44, 0.14, 0.4),
        pin = kcMat(0x6c779c, 0.46, 0.2, 0.34);
    bar.emissive.setHex(0x14161f);
    tooth.emissive.setHex(0x101219);
    const rod = (m, a, b, r) => {
        const A = new THREE.Vector3(...a),
            C = new THREE.Vector3(...b),
            d = C.clone().sub(A),
            g = new THREE.CylinderGeometry(r, r, d.length() + r * 0.8, 8);
        g.applyMatrix4(
            new THREE.Matrix4().makeRotationFromQuaternion(
                new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
            )
        );
        B.add(m, g, A.add(C).multiplyScalar(0.5).toArray());
    };
    // --- 本体: 角を落とした箱。上は一段細い
    B.add(
        orange,
        revSlab(
            [
                [0.318, 0.07],
                [0.318, -0.07],
                [0.29, -0.1],
                [0.105, -0.1],
                [0.072, -0.07],
                [0.072, 0.045],
                [0.098, 0.078],
                [0.3, 0.088],
            ],
            0.156,
            0.012
        )
    );
    B.add(
        deep,
        revSlab(
            [
                [0.296, 0.084],
                [0.12, 0.074],
                [0.132, 0.108],
                [0.282, 0.112],
            ],
            0.122,
            0.01
        )
    );
    B.add(plate, new THREE.BoxGeometry(0.07, 0.006, 0.07), [0, 0.1125, 0.215]);
    B.add(
        deep,
        revSlab(
            [
                [0.33, 0.062],
                [0.33, -0.062],
                [0.312, -0.066],
                [0.312, 0.066],
            ],
            0.11,
            0.004
        )
    );
    for (const s of [-1, 1]) {
        B.add(plate, new THREE.BoxGeometry(0.008, 0.108, 0.052), [s * 0.079, 0.002, 0.266]);
        B.add(
            orange,
            new THREE.CylinderGeometry(0.066, 0.074, 0.018, 10),
            [s * 0.084, -0.01, 0.15],
            [0, 0, (-s * Math.PI) / 2]
        );
        for (let i = 0; i < 5; i++)
            B.add(plate, new THREE.BoxGeometry(0.006, [0.05, 0.082, 0.094, 0.082, 0.05][i], 0.011), [
                s * 0.094,
                -0.01,
                0.106 + i * 0.022,
            ]);
        for (const [y, z] of [
            [0.066, 0.3],
            [-0.076, 0.296],
            [-0.08, 0.092],
            [0.052, 0.086],
        ])
            B.add(pin, new THREE.CylinderGeometry(0.008, 0.008, 0.006, 8), [s * 0.08, y, z], [0, 0, Math.PI / 2]);
    }
    B.add(
        black,
        revLathe(
            [
                [0, 0.0001],
                [0, 0.02],
                [0.03, 0.017],
                [0.034, 0.0001],
            ],
            10
        ),
        [-0.058, -0.052, 0.04]
    ); // 排気の口
    // --- 前の取っ手: 横棒3本の枠。左手は後ろの太い棒を持つ
    const f = G.frontGrip;
    for (const s of [-1, 1]) {
        rod(black, [s * 0.074, 0.07, f.z + 0.01], [s * 0.074, f.y - 0.012, f.z], 0.0125);
        rod(black, [s * 0.074, f.y - 0.012, f.z], [s * 0.06, f.y, f.z], 0.0125);
        rod(black, [s * 0.07, f.y - 0.006, f.z], [s * 0.066, f.y + 0.004, f.z + 0.082], 0.0105);
        rod(black, [s * 0.066, f.y + 0.004, f.z + 0.082], [s * 0.072, 0.085, f.z + 0.11], 0.0105);
    }
    rod(black, [-0.06, f.y, f.z], [0.06, f.y, f.z], 0.0145);
    rod(black, [-0.066, f.y + 0.004, f.z + 0.082], [0.066, f.y + 0.004, f.z + 0.082], 0.0105);
    rod(black, [-0.066, f.y + 0.002, f.z + 0.044], [0.066, f.y + 0.002, f.z + 0.044], 0.008);
    // --- 後ろの取っ手: 輪。右手は上の斜めの棒を握る
    B.add(
        black,
        revSlab(
            [
                [0.095, 0.048],
                [0.06, 0.038],
                [-0.075, -0.008],
                [-0.098, -0.034],
                [-0.092, -0.098],
                [-0.07, -0.112],
                [0.095, -0.1],
            ],
            0.034,
            0.007,
            [
                [0.07, 0.004],
                [-0.055, -0.04],
                [-0.064, -0.05],
                [-0.06, -0.08],
                [0.07, -0.074],
            ]
        )
    );
    B.add(
        plate,
        revSlab(
            [
                [0.03, -0.008],
                [0.022, -0.03],
                [0.006, -0.034],
                [0.008, -0.014],
            ],
            0.012,
            0
        )
    );
    // --- 刃の付く板。先へ広がって丸く終わる
    {
        const o = [],
            c = Math.cos(Q.a),
            s = Math.sin(Q.a),
            r = G.r - 0.006,
            h = G.h0 - 0.006;
        o.push([G.barStart, h]);
        for (let i = 0; i <= 12; i++) {
            const t = Math.PI / 2 + Q.a - ((Math.PI + 2 * Q.a) * i) / 12;
            o.push([G.barEnd + Math.cos(t) * r, Math.sin(t) * r]);
        }
        o.push([G.barStart, -h]);
        B.add(bar, revSlab(o, 0.02, 0.003), [0, G.barY, 0]);
        const e = o.map((p, i) =>
            i === 0 || i === o.length - 1 ? [p[0], p[1] * 1.1] : [G.barEnd + (p[0] - G.barEnd) * 1.07, p[1] * 1.07]
        );
        B.add(black, revSlab(e, 0.009, 0), [0, G.barY, 0]);
    }
    B.add(plate, new THREE.BoxGeometry(0.034, 0.14, 0.026), [0, G.barY, 0.336]);
    B.to(body);
    // --- 回る刃: 四角い底の三角。進む方へ少し傾く
    const teeth = [],
        N = 23,
        tg = (() => {
            const x = 0.0125,
                z = 0.0235,
                y = 0.05,
                a = [0, y, 0.01],
                b = [
                    [-x, 0, -z],
                    [x, 0, -z],
                    [x, 0, z],
                    [-x, 0, z],
                ],
                v = [];
            for (let i = 0; i < 4; i++) v.push(...a, ...b[(i + 1) % 4], ...b[i]);
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
            g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(24), 2));
            g.computeVertexNormals();
            return g;
        })();
    const chainGroup = new THREE.Group();
    body.add(chainGroup);
    for (let i = 0; i < N; i++) {
        const t = new THREE.Mesh(tg, tooth);
        chainGroup.add(t);
        teeth.push(t);
    }
    // --- 始動のひも
    const starter = new THREE.Group(),
        R = revBaker();
    R.add(
        black,
        revSlab(
            [
                [-0.012, 0.034],
                [0.012, 0.034],
                [0.012, -0.034],
                [-0.012, -0.034],
            ],
            0.02,
            0.004
        )
    );
    R.add(plate, new THREE.BoxGeometry(0.022, 0.012, 0.012), [-0.006, 0, 0]);
    R.to(starter);
    starter.position.copy(G.starter);
    body.add(starter);
    const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0035, 0.0035, 1, 5),
        new THREE.MeshBasicMaterial({ color: 0x1a1a1e })
    );
    cord.visible = false;
    body.add(cord);
    wrapper.userData = {
        isChainsaw: true,
        isHd: 'chainsaw',
        rightHanded: true,
        ownViewRig: true,
        isRifle: false,
        body,
        teeth,
        starter,
        cord,
        chainPerim: Q.total,
        gun: { chainPhase: 0 },
    };
    applyChainsawChain(wrapper.userData);
    return wrapper;
}
function applyChainsawChain(gd) {
    const G = CHAINSAW_GEO,
        Q = CHAINSAW_PATH,
        N = gd.teeth.length,
        c = Math.cos(Q.a),
        n = Math.sin(Q.a);
    for (let i = 0; i < N; i++) {
        const s = ((i / N) * Q.total + gd.gun.chainPhase) % Q.total,
            t = gd.teeth[i];
        if (s < Q.len) {
            t.position.set(0, G.barY + G.h0 + n * s, G.barStart + c * s);
            t.rotation.set(-Q.a, 0, 0);
        } else if (s < Q.len + Q.arc) {
            const a = (s - Q.len) / G.r - Q.a;
            t.position.set(0, G.barY + Math.cos(a) * G.r, G.barEnd + Math.sin(a) * G.r);
            t.rotation.set(a, 0, 0);
        } else {
            const u = Q.total - s;
            t.position.set(0, G.barY - G.h0 - n * u, G.barStart + c * u);
            t.rotation.set(Math.PI + Q.a, 0, 0);
        }
    }
}

const heldChainsawModel = buildChainsawModel();
