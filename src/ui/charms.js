// チャーム
// 武器の横に下げる小さな飾り。スキン・ラップとは別の枠。武器の子にはせず、場面に直接置いて、毎コマ武器の金具の場所から揺らす(銃口・当たり判定・武器の大きさの計算に一切混ざらない)
// のぞいている間、自分の画面では小さくなって消える(見え方を変えないため)
const CHM_KEY = 'breakline_charm_v1',
    CHM_SIZE = 0.06,
    CHM_CORD = 0.036;
// 金具の場所 [長さの向き(0=真ん中, +=銃口側), 高さ(0=その場所の下の端, 1=上の端), 付ける面(-1=右の面。画面の左寄りに持つ銃は、こちらが自分に見える)]
const CHM_AT = {
    ar: [0.1, 0.45, -1],
    burst: [0.1, 0.45, -1],
    wildcat: [0.27, 0.3, -1],
    sniper: [-0.02, 0.35, -1],
    shotgun: [0.2, 0.3, -1],
    rpg: [-0.06, 0.3, -1],
    crossbow: [-0.06, 0.45, -1],
    launcher: [-0.02, 0.4, -1],
    erifle: [0.02, 0.4, -1],
    dmr: [-0.02, 0.45, -1],
    hmg: [0.16, 0.6],
    gunblade: [-0.24, 0.3],
    glock: [0.22, 0.12, -1],
    revolver: [0.1, 0.1],
    flaregun: [0.34, 0.3],
    uzi: [0.14, 0.1, -1],
    epistol: [0.2, 0.1],
    dagger: [-0.1, 0.3],
    knife: [-0.2, 0.1],
    katana: [-0.3, 0.2],
    chainsaw: [0.02, 0.12],
    lance: [0.1, 0.5],
    trowel: [-0.18, 0.3],
    sickle: [0.24, 0.5],
    candycane: [0.24, 0.5],
    shield: { f: [0.2, 0.1] },
}; // shield は、持つ人の側の面(横, 高さ。真ん中が0)
var chm = { pick: {}, on: new Map(), me: '', at: {}, geo: {}, qt: 0 };
function chmBake(P, tier) {
    // [形, 色, 場所, 回す, 大きさ] の並びを、1つの形と1つの材質にまとめる
    const M = new THREE.Matrix4(),
        q = new THREE.Quaternion(),
        N = new THREE.Matrix3(),
        v = new THREE.Vector3(),
        pos = [],
        nor = [],
        col = [],
        c = new THREE.Color();
    for (const [g0, hex, p, r, s] of P) {
        const g = g0.index ? g0.toNonIndexed() : g0;
        M.compose(
            new THREE.Vector3(...(p || [0, 0, 0])),
            q.setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))),
            new THREE.Vector3(...(s || [1, 1, 1]))
        );
        N.getNormalMatrix(M);
        c.setHex(hex);
        const a = g.attributes.position,
            b = g.attributes.normal;
        for (let i = 0; i < a.count; i++) {
            v.fromBufferAttribute(a, i).applyMatrix4(M);
            pos.push(v.x, v.y, v.z);
            v.fromBufferAttribute(b, i).applyMatrix3(N).normalize();
            nor.push(v.x, v.y, v.z);
            col.push(c.r, c.g, c.b);
        }
        if (g !== g0) g.dispose();
        g0.dispose();
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const glow = { value: { c: 0.06, r: 0.1, l: 0.22, m: 0.62 }[tier] },
        hi = tier === 'l' || tier === 'm',
        m = new THREE.MeshStandardMaterial({
            vertexColors: true,
            roughness: hi ? 0.26 : 0.46,
            metalness: tier === 'l' ? 0.35 : 0.05,
            side: THREE.DoubleSide,
            envMap: hi ? revolverStudioEnvMap() : null,
            envMapIntensity: 0.5,
        });
    m.userData = { plasticFinished: true, glow };
    m.onBeforeCompile = (sh) => {
        sh.uniforms.uGlow = glow;
        sh.fragmentShader =
            'uniform float uGlow;\n' +
            sh.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*uGlow;');
    };
    m.customProgramCacheKey = () => 'chm';
    const o = new THREE.Mesh(G, m);
    o.raycast = () => {};
    o.userData.noMerge = o.userData.noCull = o.userData.sharedGfx = o.userData.own = true;
    return o;
}

function chmShape(L, d, bev) {
    // 平たい形。L = [[x, y], …] か、THREE.Shape を組む関数
    let s = new THREE.Shape();
    if (typeof L === 'function') s = L(s) || s;
    else {
        L.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
        s.closePath();
    }
    const g = new THREE.ExtrudeGeometry(s, {
        depth: d,
        bevelEnabled: bev > 0,
        bevelThickness: bev,
        bevelSize: bev,
        bevelSegments: 2,
        curveSegments: 14,
    });
    g.translate(0, 0, -d / 2);
    return g;
}

function chmStar(n, R, r) {
    return Array.from({ length: n * 2 }, (_, i) => {
        const a = Math.PI / 2 + (i * Math.PI) / n,
            k = i % 2 ? r : R;
        return [Math.cos(a) * k, Math.sin(a) * k];
    });
}

// 16種の形。正面は +z。大きさと上の端は chmGeo がそろえる
const CHM_MAKE = (() => {
    const Sp = (r, a, b) => new THREE.SphereGeometry(r, a || 20, b || 14),
        Bx = (x, y, z) => new THREE.BoxGeometry(x, y, z),
        Cy = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 16),
        To = (R, r, arc) => new THREE.TorusGeometry(R, r, 10, 28, arc || Math.PI * 2),
        Co = (r, h, n) => new THREE.ConeGeometry(r, h, n || 14),
        H = Math.PI / 2,
        K = 0x15171c,
        W = 0xffffff;
    const eye = (x, y, z, s) => [
        [Sp(0.055 * s, 12, 10), K, [-x, y, z]],
        [Sp(0.055 * s, 12, 10), K, [x, y, z]],
        [Sp(0.02 * s, 8, 6), W, [-x + 0.018 * s, y + 0.022 * s, z + 0.045 * s]],
        [Sp(0.02 * s, 8, 6), W, [x + 0.018 * s, y + 0.022 * s, z + 0.045 * s]],
    ];
    const heart = (s) => {
        s.moveTo(0, -0.46);
        s.bezierCurveTo(-0.62, -0.06, -0.56, 0.42, -0.26, 0.42);
        s.bezierCurveTo(-0.1, 0.42, -0.02, 0.32, 0, 0.22);
        s.bezierCurveTo(0.02, 0.32, 0.1, 0.42, 0.26, 0.42);
        s.bezierCurveTo(0.56, 0.42, 0.62, -0.06, 0, -0.46);
    };
    const fire = (k) => (s) => {
        s.moveTo(0, -0.5 * k);
        s.bezierCurveTo(-0.5 * k, -0.5 * k, -0.48 * k, -0.02 * k, -0.26 * k, 0.16 * k);
        s.bezierCurveTo(-0.24 * k, 0.04 * k, -0.18 * k, 0, -0.12 * k, -0.02 * k);
        s.bezierCurveTo(-0.16 * k, 0.24 * k, 0, 0.42 * k, 0.1 * k, 0.56 * k);
        s.bezierCurveTo(0.12 * k, 0.28 * k, 0.44 * k, 0.16 * k, 0.4 * k, -0.16 * k);
        s.bezierCurveTo(0.38 * k, -0.4 * k, 0.2 * k, -0.5 * k, 0, -0.5 * k);
    };
    return {
        c1: () => [
            [chmShape(chmStar(5, 0.46, 0.25), 0.1, 0.06), 0xffcf1f],
            ...eye(0.11, 0.02, 0.11, 0.8),
            [To(0.055, 0.014, Math.PI), K, [0, -0.06, 0.115], [0, 0, Math.PI]],
        ],
        c2: () => [
            [chmShape(heart, 0.12, 0.08), 0xff2f6c],
            [Sp(0.07), 0xffc2d6, [-0.28, 0.24, 0.12], [0, 0, 0.6], [0.9, 1.3, 0.5]],
        ],
        c3: () => {
            const P = [[Bx(0.74, 0.74, 0.74), W]],
                D = (x, y, z, r, rot, c) => P.push([Cy(r, r, 0.02, 18), c || K, [x, y, z], rot]),
                s = 0.372,
                q = 0.19;
            D(0, 0, s, 0.12, [H, 0, 0], 0xe0202c);
            for (const [a, b] of [
                [-q, -q],
                [q, q],
                [0, 0],
            ])
                D(s, a, b, 0.072, [0, 0, H]);
            for (const [a, b] of [
                [-q, -q],
                [q, q],
                [-q, q],
                [q, -q],
            ])
                D(-s, a, b, 0.072, [0, 0, H]);
            for (const [a, b] of [
                [-q, -q],
                [q, q],
                [-q, q],
                [q, -q],
                [0, 0],
            ])
                D(a, s, b, 0.072, [0, 0, 0]);
            for (const a of [-q, q]) for (const b of [-0.22, 0, 0.22]) D(a, b, -s, 0.065, [H, 0, 0]);
            for (const [a, b] of [
                [-q, -q],
                [q, q],
            ])
                D(a, -s, b, 0.072, [0, 0, 0]);
            return P;
        },
        c4: () => [
            [
                chmShape(
                    (s) => {
                        s.moveTo(-0.34, -0.42);
                        s.quadraticCurveTo(-0.58, -0.42, -0.46, -0.16);
                        s.lineTo(-0.16, 0.36);
                        s.quadraticCurveTo(0, 0.56, 0.16, 0.36);
                        s.lineTo(0.46, -0.16);
                        s.quadraticCurveTo(0.58, -0.42, 0.34, -0.42);
                        s.closePath();
                    },
                    0.18,
                    0.07
                ),
                0xfaf9f4,
            ],
            [Bx(0.36, 0.4, 0.36), 0x121a15, [0, -0.32, 0]],
            ...eye(0.13, 0.04, 0.155, 0.75),
        ],
        r1: () => [
            [Sp(0.34), W, [0, -0.2, 0]],
            [Sp(0.24), W, [0, 0.27, 0]],
            [To(0.2, 0.055), 0xe02c34, [0, 0.1, 0], [H, 0, 0]],
            [Bx(0.1, 0.24, 0.05), 0xe02c34, [0.13, 0.0, 0.26], [-0.3, 0, 0.15]],
            [Co(0.04, 0.2), 0xff7a10, [0, 0.27, 0.31], [H, 0, 0]],
            ...eye(0.085, 0.33, 0.2, 0.62),
            [Sp(0.032), K, [0, -0.1, 0.32]],
            [Sp(0.032), K, [0, -0.24, 0.335]],
            [Cy(0.24, 0.24, 0.03), K, [0, 0.45, 0]],
            [Cy(0.15, 0.16, 0.2), K, [0, 0.55, 0]],
            [Cy(0.166, 0.168, 0.045), 0xe02c34, [0, 0.49, 0]],
        ],
        r2: () => [
            [To(0.1, 0.035), 0xc8d4e0, [0, 0.42, 0]],
            [Cy(0.045, 0.055, 0.8), 0x9fb2c6, [0, -0.04, 0]],
            [Cy(0.04, 0.04, 0.44), 0x9fb2c6, [0, 0.2, 0], [0, 0, H]],
            [Sp(0.055), 0xd8e4f0, [0.22, 0.2, 0]],
            [Sp(0.055), 0xd8e4f0, [-0.22, 0.2, 0]],
            [To(0.36, 0.05, Math.PI), 0x9fb2c6, [0, -0.08, 0], [0, 0, Math.PI]],
            [Co(0.1, 0.2, 4), 0xd8e4f0, [0.37, -0.02, 0], [0, 0, 0.15]],
            [Co(0.1, 0.2, 4), 0xd8e4f0, [-0.37, -0.02, 0], [0, 0, -0.15]],
        ],
        r3: () => [
            [Sp(0.44), 0x3cbf38, [0, -0.06, 0], null, [1, 0.8, 0.82]],
            [Sp(0.15), 0x3cbf38, [-0.22, 0.28, 0.06]],
            [Sp(0.15), 0x3cbf38, [0.22, 0.28, 0.06]],
            [Sp(0.105), W, [-0.22, 0.3, 0.12]],
            [Sp(0.105), W, [0.22, 0.3, 0.12]],
            [Sp(0.055), K, [-0.21, 0.3, 0.2]],
            [Sp(0.055), K, [0.21, 0.3, 0.2]],
            [To(0.15, 0.018, Math.PI), 0x12400f, [0, 0.04, 0.345], [-0.1, 0, Math.PI]],
            [Sp(0.06), 0xff8f9c, [-0.27, -0.03, 0.29], null, [1.2, 0.7, 0.5]],
            [Sp(0.06), 0xff8f9c, [0.27, -0.03, 0.29], null, [1.2, 0.7, 0.5]],
            [Sp(0.34), 0xd8f2b0, [0, -0.24, 0.1], null, [0.9, 0.48, 0.66]],
        ],
        r4: () => {
            const P = [
                    [new THREE.TorusGeometry(0.3, 0.17, 16, 34), 0xc4813a],
                    [new THREE.TorusGeometry(0.3, 0.16, 16, 34), 0xff6ea8, [0, 0, 0.035], null, [1, 1, 0.98]],
                ],
                C = [W, 0x54d8ff, 0xffe14d, 0x8c5cff];
            for (let i = 0; i < 16; i++) {
                const a = i * 2.4,
                    r = 0.3 + (((i * 7) % 5) - 2) * 0.035;
                P.push([
                    Cy(0.016, 0.016, 0.085, 6),
                    C[i % 4],
                    [Math.cos(a) * r, Math.sin(a) * r, 0.035 + Math.sqrt(Math.max(0, 0.0256 - (r - 0.3) * (r - 0.3)))],
                    [0, 0, i * 1.7],
                ]);
            }
            return P;
        },
        l1: () => [
            [chmShape(fire(1), 0.14, 0.05), 0xff2408],
            [chmShape(fire(0.64), 0.24, 0.05), 0xff8a10, [0.01, -0.14, 0]],
            [chmShape(fire(0.34), 0.34, 0.04), 0xffec70, [0.01, -0.26, 0]],
        ],
        l2: () => {
            const P = [
                    [new THREE.CylinderGeometry(0.44, 0.38, 0.26, 30, 1, true), 0xffb31a, [0, -0.18, 0]],
                    [To(0.385, 0.045), 0xffcf4a, [0, -0.31, 0], [H, 0, 0]],
                    [To(0.44, 0.03), 0xffcf4a, [0, -0.05, 0], [H, 0, 0]],
                    [Sp(0.37), 0xc01432, [0, -0.15, 0], null, [1, 0.72, 1]],
                ],
                C = [0xff2a44, 0x28b8ff, 0x30e070];
            for (let i = 0; i < 8; i++) {
                const a = (i * Math.PI) / 4,
                    x = Math.sin(a),
                    z = Math.cos(a);
                P.push(
                    [Co(0.12, 0.34, 4), 0xffb31a, [x * 0.43, 0.12, z * 0.43]],
                    [Sp(0.05, 10, 8), 0xffe08a, [x * 0.43, 0.3, z * 0.43]],
                    [Sp(0.05, 10, 8), C[i % 3], [x * 0.415, -0.18, z * 0.415]]
                );
            }
            return P;
        },
        l3: () => {
            const P = [
                [Sp(0.4), 0xf0ead8, [0, 0.1, 0], null, [1, 0.96, 0.96]],
                [Bx(0.42, 0.26, 0.4), 0xf0ead8, [0, -0.28, 0.08]],
                [Sp(0.125), K, [-0.155, 0.04, 0.3], [0, 0, 0.2], [1, 1.1, 0.7]],
                [Sp(0.125), K, [0.155, 0.04, 0.3], [0, 0, -0.2], [1, 1.1, 0.7]],
                [Sp(0.034), 0xff2a20, [-0.155, 0.04, 0.385]],
                [Sp(0.034), 0xff2a20, [0.155, 0.04, 0.385]],
                [Co(0.055, 0.11, 3), K, [0, -0.12, 0.36]],
            ];
            for (const x of [-0.14, -0.047, 0.047, 0.14]) P.push([Bx(0.012, 0.16, 0.02), K, [x, -0.3, 0.285]]);
            P.push([Bx(0.4, 0.014, 0.02), K, [0, -0.29, 0.285]]);
            return P;
        },
        l4: () => {
            const stem = (x) =>
                new THREE.TubeGeometry(
                    new THREE.QuadraticBezierCurve3(
                        new THREE.Vector3(x, -0.1, 0),
                        new THREE.Vector3(x * 0.9, 0.24, 0),
                        new THREE.Vector3(0.04, 0.46, 0)
                    ),
                    14,
                    0.024,
                    7
                );
            return [
                [Sp(0.23), 0xe00c28, [-0.24, -0.26, 0.02]],
                [Sp(0.23), 0xe00c28, [0.25, -0.3, -0.03]],
                [Sp(0.05), 0xffd0d6, [-0.31, -0.17, 0.19]],
                [Sp(0.05), 0xffd0d6, [0.18, -0.21, 0.14]],
                [stem(-0.24), 0x3c7c1e],
                [stem(0.25), 0x3c7c1e],
                [Sp(0.19), 0x46b024, [0.22, 0.44, 0], [0, 0, 0.25], [1.1, 0.34, 0.5]],
                [Sp(0.045), 0x3c7c1e, [0.04, 0.46, 0]],
            ];
        },
        m1: () => [
            [Sp(0.29, 28, 20), 0xffa84a],
            [Sp(0.293, 28, 20), 0xff6a3a, [0, 0.02, 0], null, [1, 0.28, 1]],
            [Sp(0.292, 28, 20), 0xffe0a0, [0, 0.05, 0], null, [0.985, 0.9, 0.985]],
            [new THREE.TorusGeometry(0.47, 0.055, 6, 48), 0xc890ff, [0, 0, 0], [H - 0.35, 0.3, 0], [1, 1, 0.22]],
            [new THREE.TorusGeometry(0.385, 0.022, 6, 48), 0x70e8ff, [0, 0, 0], [H - 0.35, 0.3, 0], [1, 1, 0.3]],
        ],
        m2: () => [
            [
                chmShape(
                    [
                        [0.1, 0.52],
                        [-0.3, -0.06],
                        [-0.03, -0.06],
                        [-0.12, -0.52],
                        [0.32, 0.12],
                        [0.05, 0.12],
                    ],
                    0.1,
                    0.045
                ),
                0xffd90a,
            ],
            [
                chmShape(
                    [
                        [0.12, 0.58],
                        [-0.38, -0.11],
                        [-0.09, -0.11],
                        [-0.19, -0.62],
                        [0.4, 0.17],
                        [0.11, 0.17],
                    ],
                    0.06,
                    0.05
                ),
                0x7a28ff,
            ],
        ],
        m3: () => {
            const f = (g) => {
                const q = g.toNonIndexed();
                q.computeVertexNormals();
                return q;
            };
            return [
                [f(Cy(0.27, 0.46, 0.2, 8)), 0x9a7cff, [0, 0.24, 0]],
                [f(Co(0.46, 0.6, 8)), 0x2ad8ff, [0, -0.16, 0], [Math.PI, (Math.PI / 8) * 0, 0]],
                [f(Cy(0.26, 0.26, 0.012, 8)), 0xe8f0ff, [0, 0.345, 0]],
            ];
        },
        m4: () => [
            [
                chmShape(
                    (s) => {
                        s.absarc(0, 0, 0.48, Math.PI * 0.32, Math.PI * 1.68, false);
                        s.absarc(0.2, 0, 0.385, Math.PI * 1.6, Math.PI * 0.4, true);
                    },
                    0.12,
                    0.045
                ),
                0xffdc6a,
            ],
            [chmShape(chmStar(5, 0.17, 0.085), 0.07, 0.025), 0xa8c8ff, [0.26, 0.0, 0]],
            [chmShape(chmStar(4, 0.1, 0.035), 0.04, 0.015), 0xffffff, [0.34, 0.3, 0]],
        ],
    };
})();

function chmGeo(k) {
    // 形は1度作って使い回す。上の端が0、大きい方の辺が1
    if (chm.geo[k]) return chm.geo[k];
    const m = chmBake(CHM_MAKE[k](), k[0]),
        g = m.geometry;
    g.computeBoundingBox();
    const b = g.boundingBox,
        s = 1 / Math.max(b.max.x - b.min.x, b.max.y - b.min.y);
    g.translate(-(b.max.x + b.min.x) / 2, -b.max.y, -(b.max.z + b.min.z) / 2);
    g.scale(s, s, s);
    g.computeBoundingSphere();
    return (chm.geo[k] = m);
}

// 選ぶ
function chmCan(w) {
    const c = WEAPON_CATEGORY_OF[w];
    return wskCan(w) && c !== 'utility';
}

function chmFits(w, id) {
    const it = boxItem(id);
    return !!it && it.k === 'h' && chmCan(w);
}

function chmRead() {
    let o = {};
    try {
        o = JSON.parse(localStorage.getItem(CHM_KEY)) || {};
    } catch (e) {}
    chm.pick = {};
    for (const k in o) if (WEAPON_CATEGORY_OF[k] && chmFits(k, o[k])) chm.pick[k] = o[k];
}

function chmOf(w) {
    const id = chm.pick[w];
    return id && chmFits(w, id) && wskOwns(id) ? id : '';
}

function chmSend() {
    return LOADOUT_CATEGORIES.slice(0, 3)
        .map((c) => chmOf(currentLoadout[c.id] || ''))
        .join('.');
} // 在室情報に書く文字

function chmHear(v) {
    return typeof v === 'string' && v.length <= 40 ? v.split('.').slice(0, 3) : [];
}

function chmOfAny(id, w) {
    if (id === localPlayerId) return chmOf(w);
    const m = remoteMeta[id],
        s = m && m.ch && m.ch[LOADOUT_CATEGORIES.findIndex((c) => c.id === WEAPON_CATEGORY_OF[w])];
    return s && chmFits(w, s) ? s : '';
}

function chmSet(L) {
    for (const w in L) {
        if (L[w]) chm.pick[w] = L[w];
        else delete chm.pick[w];
    }
    try {
        localStorage.setItem(CHM_KEY, JSON.stringify(chm.pick));
    } catch (e) {}
}

// 武器の金具の場所(武器ごとに1回、横から線を当てて調べる)
function chmAnchor(w, front) {
    // front=陳列の画面(いつも左の面から見るので、そちらに付ける)
    const T = CHM_AT[w] || [0.04, 0.42],
        sd = front || T.f ? 1 : T[2] || 1,
        key = w + sd;
    if (chm.at[key] !== undefined) return chm.at[key];
    chm.at[key] = null;
    const reg = WEAPON_REGISTRY[w];
    if (!reg || !reg.buildModel) return null;
    const m = reg.buildModel();
    m.position.set(0, 0, 0);
    m.quaternion.identity();
    m.scale.set(1, 1, 1);
    m.updateMatrixWorld(true);
    const inv = m.matrixWorld.clone().invert(),
        list = [],
        box = new THREE.Box3(),
        v = new THREE.Vector3(),
        M = new THREE.Matrix4();
    m.traverse((o) => {
        if (!o.isMesh || !o.material || o.material.transparent) return;
        for (let p = o; p && p !== m.parent; p = p.parent) if (!p.visible) return;
        list.push(o);
        M.multiplyMatrices(inv, o.matrixWorld);
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i++) box.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(M));
    });
    if (box.isEmpty()) return null;
    const S = box.getSize(new THREE.Vector3()),
        C = box.getCenter(new THREE.Vector3()),
        ax = S.z >= S.y && S.z >= S.x ? 0 : S.y >= S.x ? 1 : 2,
        L = Math.max(S.x, S.y, S.z),
        un = (x, y, z) =>
            ax === 1 ? new THREE.Vector3(x, z, y) : ax === 2 ? new THREE.Vector3(z, y, x) : new THREE.Vector3(x, y, z),
        d = T.f ? new THREE.Vector3(0, 0, -1) : un(sd, 0, 0),
        ray = new THREE.Raycaster(),
        dir = d.clone().negate();
    let hit = [];
    for (const dz of [0, 0.02, -0.02, 0.05, -0.05, 0.1, -0.1]) {
        hit = [];
        for (let i = T.f ? 90 : 0; i <= 90; i++) {
            const o = T.f
                ? new THREE.Vector3((T.f[0] + dz) * S.x, T.f[1] * S.y, -3 * L).add(C)
                : un(sd * 3, ((i / 90 - 0.5) * 1.01 * (ax === 1 ? S.z : S.y)) / L, T[0] + dz)
                      .multiplyScalar(L)
                      .add(C);
            ray.set(o.applyMatrix4(m.matrixWorld), dir);
            let b = null;
            for (const q of list) {
                const h = [];
                THREE.Mesh.prototype.raycast.call(q, ray, h);
                for (const x of h) if (!b || x.distance < b.distance) b = x;
            }
            if (b) hit.push(b.point.clone());
        }
        if (hit.length) break;
    }
    if (!hit.length) return null;
    return (chm.at[key] = { p: hit[Math.round((hit.length - 1) * (T[1] || 0))].applyMatrix4(inv), d });
}

// 揺らす
const _cmA = new THREE.Vector3(),
    _cmB = new THREE.Vector3(),
    _cmC = new THREE.Vector3(),
    _cmD = new THREE.Vector3(),
    _cmM = new THREE.Matrix4(),
    _cmS = new THREE.Vector3();
function chmMake(id) {
    const k = id.slice(2),
        src = chmGeo(k),
        g = new THREE.Group(),
        body = new THREE.Mesh(src.geometry, src.material),
        ring =
            chm.ring ||
            (chm.ring = chmBake(
                [
                    [new THREE.TorusGeometry(0.0062, 0.0015, 7, 16), 0xc8ced8, [0, 0, 0], [0, Math.PI / 2, 0]],
                    [
                        new THREE.CylinderGeometry(0.0034, 0.0034, 0.006, 8),
                        0x8a929e,
                        [0, 0.004, 0],
                        [0, 0, Math.PI / 2],
                    ],
                ],
                'r'
            )),
        cord =
            chm.cord ||
            (chm.cord = chmBake(
                [
                    [new THREE.CylinderGeometry(0.0017, 0.0017, 1, 6), 0x23262e, [0, -0.5, 0]],
                    [new THREE.SphereGeometry(0.0034, 8, 6), 0xd8b35a, [0, -0.93, 0], null, [1, 0.1, 1]],
                ],
                'c'
            ));
    const r = new THREE.Mesh(ring.geometry, ring.material),
        c = new THREE.Mesh(cord.geometry, cord.material),
        G = {
            g,
            r,
            c,
            body,
            id,
            b: new THREE.Vector3(),
            v: new THREE.Vector3(),
            o: new THREE.Vector3(),
            tw: 0,
            tv: 0,
            fresh: true,
        };
    if (k[0] === 'm') {
        G.halo = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: emoGfx().dot,
                color: { m1: 0x8a5a30, m2: 0x6a30c0, m3: 0x2a7ca0, m4: 0x6a6a40 }[k],
                blending: THREE.AdditiveBlending,
                transparent: true,
                depthWrite: false,
            })
        );
        G.halo.raycast = () => {};
        g.add(G.halo);
    }
    g.add(r, c, body);
    g.userData.noCull = g.userData.noMerge = true;
    g.traverse((o) => {
        o.raycast = () => {};
        o.frustumCulled = false;
        o.userData.noCull = o.userData.noMerge = o.userData.sharedGfx = true;
        o.matrixAutoUpdate = true;
    });
    return G;
}

function chmDrop(key) {
    const G = chm.on.get(key);
    if (!G) return;
    if (G.g.parent) G.g.parent.remove(G.g);
    if (G.halo) G.halo.material.dispose();
    chm.on.delete(key);
}

function chmPut(gun, w, id, root, dt, k, scn, front) {
    // 1つ分。root=持っている人の場所(歩いた分は、全部は揺れにしない)/ k=大きさ
    let G = chm.on.get(gun);
    if (G && G.id !== id) {
        chmDrop(gun);
        G = null;
    }
    const A = id && chmAnchor(w, front);
    if (!A) return;
    for (let p = gun; p; p = p.parent) {
        if (!p.visible) return;
        if (!p.parent && p !== scn) return;
    }
    if (!G) chm.on.set(gun, (G = chmMake(id)));
    if (G.g.parent !== scn) scn.add(G.g);
    G.used = true;
    G.g.visible = k > 0.02;
    gun.updateWorldMatrix(true, false);
    const m = gun.matrixWorld,
        sc = _cmS.setFromMatrixScale(m).x / (gun.scale.x || 1),
        a = _cmA.copy(A.p).applyMatrix4(m),
        side = _cmB.copy(A.d).transformDirection(m),
        len = (CHM_CORD + CHM_SIZE * 0.45) * sc;
    a.addScaledVector(side, 0.004 * sc);
    if (G.fresh || G.b.distanceToSquared(a) > len * len * 400) {
        G.fresh = false;
        G.b.copy(a);
        G.b.y -= len;
        G.v.set(0, 0, 0);
        if (root) G.o.copy(root);
        G.a = a.clone();
    }
    if (root) {
        _cmC.copy(root).sub(G.o);
        G.o.copy(root);
        G.b.addScaledVector(_cmC, 0.86);
        G.a.addScaledVector(_cmC, 0.86);
    }

    // 振り子。細かい刻みで、金具の方も少しずつ動かす
    const n = Math.max(1, Math.min(8, Math.ceil(dt / 0.006))),
        h = dt / n,
        a0 = G.a,
        damp = Math.exp(-h * 2.6);
    for (let i = 1; i <= n && h > 0; i++) {
        const p = _cmC.copy(a0).lerp(a, i / n);
        G.v.y -= 9.8 * sc * h;
        G.v.multiplyScalar(damp);
        _cmD.copy(G.b);
        G.b.addScaledVector(G.v, h);
        G.b.sub(p);
        const out = G.b.dot(side),
            min = CHM_SIZE * 0.2 * sc;
        if (out < min) G.b.addScaledVector(side, min - out);
        G.b.setLength(len).add(p);
        G.v.copy(G.b).sub(_cmD).divideScalar(h);
        const sp = G.v.length(),
            mx = 3.2 * sc;
        if (sp > mx) G.v.multiplyScalar(mx / sp);
    }
    G.a.copy(a);
    G.tv += (-G.tw * 42 + ((G.v.x - G.v.z) * 9) / sc) * dt;
    G.tv *= Math.exp(-dt * 1.5);
    G.tw = Math.max(-0.9, Math.min(0.9, G.tw + G.tv * dt));

    // 向き: ひもの先へまっすぐ、正面は武器の外側
    const Y = _cmC.copy(a).sub(G.b).normalize(),
        Z = _cmD.copy(side).addScaledVector(Y, -side.dot(Y)).normalize(),
        X = new THREE.Vector3().crossVectors(Y, Z);
    _cmM.makeBasis(X, Y, Z);
    G.g.position.copy(a);
    G.g.quaternion.setFromRotationMatrix(_cmM);
    G.g.scale.setScalar(sc * Math.max(0.001, k));
    G.c.scale.y = CHM_CORD;
    G.body.position.y = -CHM_CORD;
    G.body.scale.setScalar(CHM_SIZE);
    G.body.rotation.y = G.tw;
    G.r.rotation.y = 0;
    if (G.halo) {
        G.halo.position.set(0, -CHM_CORD - CHM_SIZE * 0.5, -0.004);
        G.halo.scale.setScalar(CHM_SIZE * 2.5);
    }
}

function chmTick(dt) {
    dt = Math.min(dt || 0, 0.05);
    for (const G of chm.on.values()) G.used = false;
    const d = player.userData,
        g = d.heldGun,
        w = g && weaponKeyOfModel(g);
    if (w && player.visible) {
        const id = chmOf(w);
        if (id)
            chmPut(
                g,
                w,
                id,
                player.position,
                dt,
                state.thirdPerson ? 1 : 1 - Math.min(1, Math.max(0, sightK(), adsBlend) * 2.2),
                scene
            );
    }
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (
            !e.weaponModel ||
            !e.weaponKey ||
            !e.mesh ||
            !e.mesh.visible ||
            e.mesh.position.distanceToSquared(camera.position) > 256
        )
            continue;
        const c = chmOfAny(id, e.weaponKey);
        if (c)
            chmPut(
                e.weaponModel,
                e.weaponKey,
                c,
                e.mesh.position,
                dt,
                kvIs(e.mesh) ? 1 - Math.min(1, Math.max(0, adsBlend) * 2.2) : 1,
                scene
            );
    }
    if (duelResultShow.active)
        for (const a of duelResultShow.actors) {
            const c = a.cap && a.cap.gun && chmOfAny(a.id, a.cap.key);
            if (c) chmPut(a.cap.gun, a.cap.key, c, a.mesh.position, dt, 1, scene);
        }
    if (vw.on && vw.rig && chm.show && chm.show[1])
        for (const o of vw.rig.base.children)
            if (o.userData.m) {
                let r = o;
                while (r.parent) r = r.parent;
                chmPut(o.userData.m, chm.show[0], chm.show[1], null, dt, 1, r, true);
            }
    for (const [k, G] of chm.on) if (!G.used) chmDrop(k);
    if ((chm.qt -= dt) < 0) {
        chm.qt = 0.3;
        const me = chmSend();
        if (me !== chm.me) {
            chm.me = me;
            if (typeof publishPresenceMeta === 'function') publishPresenceMeta();
        }
    }
}

// ロードアウトの「武器の見た目」の中の、チャームの一覧
function chmList(L, h) {
    const w = vw.key;
    if (!chmCan(w)) {
        L.innerHTML = h + '<p class="sk-no">この武器にはチャームを付けられません</p>';
        return;
    }
    const now = chmOf(w),
        cur = chm.try || now,
        A = [];
    for (const r of 'mlrc') for (let i = 1; i < 5; i++) A.push('h-' + r + i);
    const card = (id) => {
            const it = boxItem(id),
                R = BOX_RAR[it.rar],
                own = wskOwns(id);
            return (
                '<button type="button" data-sk="' +
                id +
                '" class="sk-i' +
                (id === cur ? ' on' : '') +
                (own ? '' : ' no') +
                '" style="--c:' +
                R.c +
                ';--d:' +
                R.d +
                '"><svg class="sk-h" viewBox="0 0 100 100">' +
                boxSvg(it) +
                '</svg><span>' +
                it.n +
                '</span>' +
                (id === now ? '<em>使用中</em>' : own ? '' : '<em class="lk">未所持</em>') +
                '</button>'
            );
        },
        it = boxItem(cur);
    h +=
        '<div class="sk-bar">' +
        (it
            ? '<small style="color:' +
              BOX_RAR[it.rar].c +
              '">' +
              BOX_RAR[it.rar].n +
              'のチャーム</small><b>' +
              it.n +
              '</b>' +
              (wskOwns(cur)
                  ? '<button type="button" data-sk="all">全部の武器に付ける</button>'
                  : '<button type="button" data-sk="shop">ショップへ</button>')
            : '<small>チャームなし</small>') +
        '</div><div class="sk-g"><button type="button" data-sk="none" class="sk-i std' +
        (cur ? '' : ' on') +
        '"><svg class="sk-h" viewBox="0 0 100 100"><path d="M24 24l52 52M76 24L24 76" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".7"/></svg><span>なし</span>' +
        (now ? '' : '<em>使用中</em>') +
        '</button>' +
        A.map(card).join('') +
        '</div>';
    const top = L.scrollTop;
    L.innerHTML = h;
    L.scrollTop = top;
}

function chmClick(a) {
    const w = vw.key;
    if (a === 'all') {
        const id = chm.try || chmOf(w),
            L = {};
        if (!id || !wskOwns(id)) return;
        for (const c of LOADOUT_CATEGORIES) for (const k of c.weapons) if (chmCan(k)) L[k] = id;
        chmSet(L);
        chm.try = '';
        vwSnd('pick');
        lobbyDrinkToast('「' + boxItem(id).n + '」を全部の武器に付けました');
    } else if (a === 'none') {
        chm.try = '';
        chmSet({ [w]: '' });
        vwSnd('pick');
    } else if (chmFits(w, a)) {
        if (wskOwns(a)) {
            chm.try = '';
            chmSet({ [w]: a });
            vwSnd('pick');
        } else {
            chm.try = a;
            vwSnd('tick');
        }
    }
    wskShowNow();
    vwList();
}
