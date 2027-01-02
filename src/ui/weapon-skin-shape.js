// 武器のスキンとラップ
// 武器ごとに、スキン(その武器だけ)かラップ(どの武器にも貼れる)のどちらか1つ。形・大きさ・銃口・当たり判定は変えず、材質だけを替える
// 武器の形は全員で共有しているので、頂点に「銃の中での場所(aSk)・向き(aSn)・部品の種類と明るさ(aSz)」を1度だけ足し、絵は横・上・前から投げて貼る
const WSF_F = {
    ar: {
        u: 1,
        cut: (z, y) => z < -0.5,
        sk: [-0.5, -0.97, -0.24, 0.35, 0.1],
        br: [0.17, 0.93, 1.47, 0.1],
        sd: [0.02, 0.24, 0.135],
        nb: 'barrelGroup',
    },
    burst: {
        u: 1,
        cut: (z, y) => z < -0.62 || (z < -0.41 && y > -0.02),
        sk: [-0.4, -0.715, -0.18, 0.36, 0.1],
        br: [0.17, 0.91, 1.39, 0.085],
        sd: [0.05, 0.22, 0.15],
        nb: 'barrelGroup',
    },
    wildcat: {
        u: 1,
        cut: (z, y, e) => z < -0.2 || e < -0.3 || (e < -0.165 && y < -0.1),
        sk: [-0.19, -0.52, -0.25, 0.55, 0.085],
        br: [0.46, 0.94, 1.36, 0.105],
        sd: [0.12, 0.42, 0.125],
    },
    sniper: {
        u: 0.42,
        cut: (z, y) => z < -0.2,
        sk: [-0.195, -0.39, -0.145, 0.012, 0.024],
        br: [0, 0.43, 0.85, 0.027],
        sd: [0.3, -0.025, 0.028],
    },
    shotgun: {
        u: 1.5,
        cut: (z, y) => z < -0.27 || (z < -0.1 && y > 0.16),
        sk: [-0.02, -0.56, -0.12, 0.42, 0.1],
        br: [0.32, 1.95, 2.92, 0.235],
        sd: [0.1, 0.47, 0.165],
    },
    rpg: {
        u: 1.8,
        cut: (z, y) => z < -0.3 || z > 2.38,
        sk: [-0.3, -0.72, 0.2, 0.8, 0.1],
        br: [0.5, 0.75, 1.5, 0.2],
        sd: [1.05, 0.5, 0.2],
        nw: 'warheadGroup',
    },
    crossbow: {
        u: 1.7,
        cut: (z, y) => z < -0.02 && y > 0.15,
        sk: [0, -0.5, 0.18, 0.62, 0.17],
        br: [0.42, 1.9, 2.3, 0.2],
        sd: [0.95, 0.44, 0.19],
    },
    launcher: {
        u: 0.42,
        cut: (z, y) => z < -0.004 && y > 0.008,
        sk: [0.004, -0.139, 0, 0.14, 0.026],
        br: [0.105, 0.41, 0.612, 0.05],
        sd: [0.32, 0.105, 0.09],
        nb: 'breakGroup',
        nc: 'cylGroup',
    },
    gunblade: {
        u: 0.42,
        cut: (z, y, e, f) => f > 0.62 || (z > 0.2 && y < 0.078),
        sk: [0, 0, 0, 0, 0],
        br: [0.105, 0.42, 0.585, 0.022],
        sd: [0.1, 0.055, 0.031],
        bl: [0.19, 0.945, -0.105, 0.085],
    },
    erifle: {
        u: 1,
        cut: () => false,
        sk: [-0.68, -0.76, -0.3, 0.34, 0.1],
        br: [0.37, 1.07, 1.31, 0.06],
        sd: [0.55, 0.3, 0.145],
    },
    dmr: {
        u: 1,
        cut: (z, y) => z < -0.56,
        sk: [-0.55, -1.17, -0.11, 0.285, 0.065],
        br: [0.16, 1.45, 1.9, 0.045],
        sd: [-0.1, 0.17, 0.11],
        nb: 'barrelGroup',
    },
    hmg: {
        u: 0.42,
        cut: (z, y) => z < -0.1,
        sk: [-0.095, -0.284, -0.062, 0.066, 0.024],
        br: [0.052, 0.4, 0.685, 0.022],
        sd: [0.3, 0.035, 0.034],
        nb: 'cover',
        nc: 'box',
    },
};

// 横から見た輪郭。x は付け根0〜後ろ1、y は下0〜上1
const WSF_STK = {
    wood: [
        [0, 0.5],
        [0, 1],
        [0.5, 0.96],
        [1, 1.02],
        [1.04, 0],
        [0.86, -0.04],
        [0.45, 0.34],
    ],
    box: [
        [0, 0.1],
        [0, 1.02],
        [1, 1.02],
        [1, 0.02],
        [0.25, 0.02],
    ],
    leaf: [
        [0, 0.5],
        [0.14, 0.86],
        [0.45, 1.12],
        [0.8, 1.02],
        [1.16, 0.62],
        [0.86, 0.14],
        [0.5, 0],
        [0.16, 0.26],
    ],
    tail: [
        [0, 0.42],
        [0, 0.9],
        [0.5, 0.78],
        [0.78, 1.2],
        [1.16, 1.3],
        [0.94, 0.58],
        [1.12, -0.12],
        [0.78, 0.02],
        [0.5, 0.42],
    ],
    fire: [
        [0, 0.3],
        [0, 1],
        [0.36, 1],
        [0.66, 1.3],
        [0.68, 0.98],
        [1.12, 1.12],
        [0.88, 0.72],
        [1.2, 0.5],
        [0.84, 0.38],
        [1, -0.02],
        [0.6, 0.16],
        [0.3, 0.08],
    ],
    wing: [
        [0, 0.45],
        [0, 1],
        [0.5, 1.12],
        [1.18, 1.34],
        [0.96, 1],
        [1.1, 0.8],
        [0.84, 0.66],
        [0.98, 0.4],
        [0.7, 0.36],
        [0.78, 0.08],
        [0.4, 0.2],
    ],
    shard: [
        [0, 0.34],
        [0, 1],
        [0.42, 0.9],
        [0.8, 1.3],
        [0.84, 0.86],
        [1.16, 0.7],
        [0.82, 0.48],
        [0.96, -0.1],
        [0.56, 0.3],
        [0.3, 0.1],
    ],
    claw: [
        [0, 0.5],
        [0, 1],
        [0.7, 1.05],
        [1.05, 0.7],
        [1.12, 0.1],
        [0.98, -0.2],
        [0.9, 0.26],
        [0.66, 0.5],
    ],
    tech: [
        [0, 0.52],
        [0, 1],
        [0.22, 1],
        [0.3, 0.9],
        [0.8, 0.9],
        [0.88, 1.04],
        [1.04, 1.04],
        [1.04, -0.04],
        [0.84, -0.04],
        [0.72, 0.3],
        [0.3, 0.52],
    ],
    hook: [
        [0, 0.6],
        [0, 1],
        [0.9, 1.02],
        [1.06, 0.84],
        [1.06, 0],
        [0.84, -0.06],
        [0.84, 0.66],
    ],
    cloud: [
        [0, 0.3],
        [0, 0.95],
        [0.2, 1.1],
        [0.42, 1.04],
        [0.62, 1.2],
        [0.86, 1.08],
        [1.02, 0.84],
        [1.12, 0.52],
        [1, 0.22],
        [0.78, 0.06],
        [0.56, 0.14],
        [0.34, 0.02],
    ],
};
const WSF_P = {
    // 横に貼る飾りの輪郭(大きさ1)
    star: (n = 5, k = 0.45) =>
        Array.from({ length: n * 2 }, (_, i) => {
            const a = (i * Math.PI) / n + Math.PI / 2,
                r = i % 2 ? k : 1;
            return [Math.cos(a) * r, Math.sin(a) * r];
        }),
    gear: (n = 8) => {
        const o = [];
        for (let i = 0; i < n; i++)
            for (const [d, r] of [
                [-0.3, 0.76],
                [-0.2, 1],
                [0.2, 1],
                [0.3, 0.76],
            ]) {
                const a = ((i + d) * 2 * Math.PI) / n;
                o.push([Math.cos(a) * r, Math.sin(a) * r]);
            }
        return o;
    },
    disc: (n = 12) =>
        Array.from({ length: n }, (_, i) => [Math.cos((i * 2 * Math.PI) / n), Math.sin((i * 2 * Math.PI) / n)]),
    moon: () => {
        const o = [];
        for (let i = 0; i <= 10; i++) {
            const a = -2.2 + i * 0.44;
            o.push([Math.cos(a), Math.sin(a)]);
        }
        for (let i = 9; i > 0; i--) {
            const a = -2.2 + i * 0.44;
            o.push([Math.cos(a) * 0.72 - 0.3, Math.sin(a) * 0.8]);
        }
        return o;
    },
    bolt: () => [
        [-1, 0.1],
        [0.1, 0.5],
        [0, 0.08],
        [1, 0.2],
        [-0.1, -0.5],
        [0, -0.08],
    ],
    leaf: () => [
        [-1, 0],
        [-0.5, 0.36],
        [0.1, 0.42],
        [1, 0],
        [0.1, -0.42],
        [-0.5, -0.36],
    ],
    fire: () => [
        [-0.6, -0.8],
        [0.6, -0.8],
        [0.8, -0.1],
        [0.5, 0.4],
        [0.35, 0],
        [0.05, 1.1],
        [-0.3, 0.3],
        [-0.55, 0.6],
        [-0.8, -0.1],
    ],
    gem: () => [
        [0, 1],
        [0.6, 0.3],
        [0.5, -0.5],
        [0, -1],
        [-0.5, -0.5],
        [-0.6, 0.3],
    ],
    feather: () => [
        [-1, 0.1],
        [0, 0.34],
        [0.8, 0.2],
        [1.1, 0],
        [0.75, -0.14],
        [0, -0.2],
        [-1, -0.1],
    ],
};
var wsf = { geo: {}, cut: new Map(), on: new WeakMap(), v: new THREE.Vector3(), org: null };
function wsfPen(w) {
    // 部品を並べる道具。出来た面は o[部品の名前] = { p:場所, z:種類, c:色 } に入る
    const F = WSF_F[w],
        out = {};
    let node = '';
    const U = F.u,
        T = new THREE.Color();
    const col = (c) => {
        if (typeof c === 'number') return [c, 0, 0, 0];
        const g = c[0] === '*';
        T.set(g ? c.slice(1) : c);
        return [g ? 4 : 3, Math.pow(T.r, 1.5), Math.pow(T.g, 1.5), Math.pow(T.b, 1.5)];
    };
    const tri = (a, b, c, C) => {
        const o = out[node] || (out[node] = { p: [], c: [] });
        o.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
        o.c.push(C, C, C);
    };
    const mir = (x, f) => {
        f(1);
        if (x) f(-1);
    }; // 左右に1つずつ
    const P = {
        F,
        U,
        N(n) {
            node = n ? F[n] || n : '';
            return P;
        },
        // 切り抜いた板。L=[z, y]の輪郭、w=厚みの半分。x をずらすと左右に1枚ずつ。tilt=外へ倒す角度(下の端が軸)
        ex(L, w, c, x = 0, tilt = 0, bev = 0.5) {
            const C = col(c);
            let A = 0;
            L.forEach((p, i) => {
                const q = L[(i + 1) % L.length];
                A += p[0] * q[1] - q[0] * p[1];
            });
            const V = A < 0 ? L.slice().reverse() : L,
                n = V.length,
                d = Math.min(w * 0.8, Math.sqrt(Math.abs(A)) * 0.09),
                y0 = Math.min(...V.map((p) => p[1]));
            const I = V.map((p, i) => {
                const a = V[(i + n - 1) % n],
                    b = V[(i + 1) % n];
                let ux = p[0] - a[0],
                    uy = p[1] - a[1],
                    vx = b[0] - p[0],
                    vy = b[1] - p[1];
                const l = Math.hypot(ux, uy) || 1,
                    m = Math.hypot(vx, vy) || 1;
                ux /= l;
                uy /= l;
                vx /= m;
                vy /= m;
                let nx = -(uy + vy),
                    ny = ux + vx;
                const k = Math.hypot(nx, ny) || 1;
                nx /= k;
                ny /= k;
                const s = Math.min(1.5, 1 / Math.max(0.3, nx * -uy + ny * ux));
                return [p[0] + nx * d * s, p[1] + ny * d * s];
            });
            const f = THREE.ShapeUtils.triangulateShape(
                I.map((p) => new THREE.Vector2(p[0], p[1])),
                []
            );
            mir(x, (s) => {
                const c0 = Math.cos(tilt),
                    s0 = Math.sin(tilt),
                    at = (p, e) => {
                        const h = p[1] - y0;
                        return [s * (x + e * c0 + h * s0), y0 + h * c0 - e * s0, p[0]];
                    },
                    put = (a, b, q) => (s > 0 ? tri(a, b, q, C) : tri(a, q, b, C));
                for (const [i, j, k] of f) {
                    put(at(I[i], w), at(I[k], w), at(I[j], w));
                    put(at(I[i], -w), at(I[j], -w), at(I[k], -w));
                }
                for (let i = 0; i < n; i++) {
                    const j = (i + 1) % n,
                        b = w * bev,
                        R = [
                            [V[i], V[j], I[j], I[i], b, w],
                            [I[i], I[j], V[j], V[i], -w, -b],
                            [V[i], V[j], V[j], V[i], -b, b],
                        ];
                    for (const [a, e, g, h, lo, hi] of R) {
                        put(at(a, lo), at(g, hi), at(e, lo));
                        put(at(a, lo), at(h, hi), at(g, hi));
                    }
                }
            });
            return P;
        },
        // 角や管。L=[x, y, z]の道、r0→r1 の太さ
        one(a, b, r0, r1, c) {
            return P.tb([a, b], r0, r1, c, 5, 0, 1);
        }, // 左右に写さない
        tb(L, r0, r1, c, n = 6, seg = 0, one = 0) {
            const C = col(c),
                x = !one && L.some((p) => Math.abs(p[0]) > 1e-6) ? 1 : 0,
                cu =
                    L.length > 2
                        ? new THREE.CatmullRomCurve3(L.map((p) => new THREE.Vector3(...p))).getPoints(
                              seg || (L.length - 1) * 3
                          )
                        : L.map((p) => new THREE.Vector3(...p)),
                m = cu.length,
                R = [];
            for (let i = 0; i < m; i++) {
                const d = cu[Math.min(m - 1, i + 1)]
                        .clone()
                        .sub(cu[Math.max(0, i - 1)])
                        .normalize(),
                    a = new THREE.Vector3(Math.abs(d.x) > 0.9 ? 0 : 1, Math.abs(d.x) > 0.9 ? 1 : 0, 0)
                        .cross(d)
                        .normalize(),
                    b = d.clone().cross(a),
                    r = r0 + ((r1 - r0) * i) / (m - 1);
                R.push(
                    Array.from({ length: n }, (_, j) => {
                        const t = ((j + 0.5) * 2 * Math.PI) / n;
                        return cu[i]
                            .clone()
                            .addScaledVector(a, Math.cos(t) * r)
                            .addScaledVector(b, Math.sin(t) * r);
                    })
                );
            }
            mir(x, (s) => {
                const q = (v) => [v.x * s, v.y, v.z],
                    put = (a, b, e) => (s > 0 ? tri(q(a), q(b), q(e), C) : tri(q(a), q(e), q(b), C));
                for (let i = 0; i < m - 1; i++)
                    for (let j = 0; j < n; j++) {
                        const k = (j + 1) % n;
                        put(R[i][j], R[i][k], R[i + 1][k]);
                        put(R[i][j], R[i + 1][k], R[i + 1][j]);
                    }
                for (const [g, e] of [
                    [R[0], 1],
                    [R[m - 1], 0],
                ])
                    for (let j = 1; j < n - 1; j++) e ? put(g[0], g[j + 1], g[j]) : put(g[0], g[j], g[j + 1]);
            });
            return P;
        },
        // 前後の軸で回した筒。L=[z, 半径]。端は穴あき(内側 hole)
        sl(y, L, c, n = 8, x = 0, hole = 0) {
            const C = col(c),
                at = (s, z, r, j) => {
                    const t = ((j + 0.5) * 2 * Math.PI) / n;
                    return [s * (x + Math.cos(t) * r), y + Math.sin(t) * r, z];
                };
            if (L[0][0] > L[L.length - 1][0]) L = L.slice().reverse();
            if (hole) L = [[L[0][0], hole], ...L, [L[L.length - 1][0], hole]];
            mir(x, (s) => {
                const put = (a, b, e) => (s > 0 ? tri(a, b, e, C) : tri(a, e, b, C));
                for (let i = 0; i < L.length - 1; i++)
                    for (let j = 0; j < n; j++) {
                        const a = at(s, ...L[i], j),
                            b = at(s, ...L[i], j + 1),
                            d = at(s, ...L[i + 1], j + 1),
                            e = at(s, ...L[i + 1], j);
                        if (L[i][1] > 1e-6) put(a, b, d);
                        if (L[i + 1][1] > 1e-6) put(a, d, e);
                    }
            });
            return P;
        },
        ball(x, y, z, r, c, sy = 1, sz = 1, sx = 1) {
            const C = col(c),
                n = r > 0.14 * U ? 12 : 8,
                m = r > 0.14 * U ? 8 : 5,
                at = (s, i, j) => {
                    const a = (i * Math.PI) / m,
                        t = (j * 2 * Math.PI) / n;
                    return [
                        s * (x + Math.sin(a) * Math.cos(t) * r * sx),
                        y + Math.cos(a) * r * sy,
                        z + Math.sin(a) * Math.sin(t) * r * sz,
                    ];
                };
            mir(x, (s) => {
                const put = (a, b, e) => (s > 0 ? tri(a, b, e, C) : tri(a, e, b, C));
                for (let i = 0; i < m; i++)
                    for (let j = 0; j < n; j++) {
                        const a = at(s, i, j),
                            b = at(s, i, j + 1),
                            d = at(s, i + 1, j + 1),
                            e = at(s, i + 1, j);
                        if (i) put(a, b, d);
                        if (i < m - 1) put(a, d, e);
                    }
            });
            return P;
        },
        box(x, y, z, a, b, d, c) {
            return P.ex(
                [
                    [z - d, y - b],
                    [z + d, y - b],
                    [z + d, y + b],
                    [z - d, y + b],
                ],
                a,
                c,
                x
            );
        },
        // ストック。輪郭の名前か [[x, y], …]
        S(k, c, w = 1, sc = 1) {
            const [a, b, lo, hi, t] = F.sk;
            return P.ex(
                (typeof k === 'string' ? WSF_STK[k] : k).map(([u, v]) => [
                    a + (b - a) * u,
                    (lo + hi) / 2 + (lo + (hi - lo) * v - (lo + hi) / 2) * sc,
                ]),
                t * w,
                c
            );
        },
        s(u, v) {
            const [a, b, lo, hi] = F.sk;
            return [a + (b - a) * u, lo + (hi - lo) * v];
        }, // ストックの枠の中の場所 → [z, y]
        // 銃身の覆い。L=[0〜1, 半径の倍率]
        B(L, c, n = 8, hole = 0.72) {
            const [y, a, b, r] = F.br;
            return P.sl(
                y,
                L.map(([t, k]) => [a + (b - a) * t, r * k]),
                c,
                n,
                0,
                r * hole
            );
        },
        // 横の飾り。k=WSF_P の輪郭、g=大きさ、dz・dy=ずらす量、rot=回す
        D(k, g, c, dz = 0, dy = 0, rot = 0, t = 0.018) {
            const [z, y, x] = F.sd,
                a = Math.cos(rot),
                b = Math.sin(rot);
            return P.ex(
                (typeof k === 'string' ? WSF_P[k]() : k).map(([u, v]) => [
                    z + dz + (u * a - v * b) * g,
                    y + dy + (u * b + v * a) * g,
                ]),
                U * t,
                c,
                x + U * t * 0.6
            );
        },
        // 歯・とげの列。from→to [z, y]、n 個、h=高さ、ln=後ろへ倒す量、x・tilt=左右へ開く
        row(f, e, n, h, ln, c, w = 0.02, x = 0, tilt = 0) {
            const dz = (e[0] - f[0]) / n,
                dy = (e[1] - f[1]) / n;
            for (let i = 0; i < n; i++) {
                const k = 0.65 + 0.35 * Math.sin(((i + 0.7) / n) * Math.PI),
                    z = f[0] + dz * i,
                    y = f[1] + dy * i;
                P.ex(
                    [
                        [z + dz * 0.04, y],
                        [z + dz * 0.96, y + dy],
                        [z + dz * 0.5 - ln * k, y + h * k],
                    ],
                    w * U,
                    c,
                    x,
                    tilt,
                    0.25
                );
            }
            return P;
        },
        out,
    };
    return P;
}

function wsfGeo(w, id, G) {
    // { 部品の名前: 形 }。形は全員で共用
    const key = id;
    if (wsf.geo[key]) return wsf.geo[key];
    const f = WSF[id.slice(2)],
        R = (wsf.geo[key] = {});
    if (!f) return R;
    const p = wsfPen(w);
    f(p);
    const c0 = G.c,
        L0 = G.L0;
    for (const n in p.out) {
        const o = p.out[n],
            k = o.p.length / 3,
            pos = new Float32Array(o.p),
            nor = new Float32Array(k * 3),
            A = new Float32Array(k * 3),
            Z = new Float32Array(k * 2),
            a = new THREE.Vector3(),
            b = new THREE.Vector3(),
            c = new THREE.Vector3(),
            g = new THREE.BufferGeometry();
        for (let i = 0; i < k; i += 3) {
            a.fromArray(pos, i * 3);
            b.fromArray(pos, i * 3 + 3);
            c.fromArray(pos, i * 3 + 6);
            b.sub(a);
            c.sub(a);
            b.cross(c).normalize();
            for (let j = 0; j < 3; j++) {
                b.toArray(nor, (i + j) * 3);
                const q = o.c[i + j],
                    m = (i + j) * 3;
                if (q[0] > 2) {
                    A[m] = q[1];
                    A[m + 1] = q[2];
                    A[m + 2] = q[3];
                } else {
                    A[m] = (pos[m] - c0.x) / L0;
                    A[m + 1] = (pos[m + 1] - c0.y) / L0;
                    A[m + 2] = (pos[m + 2] - c0.z) / L0 + 0.5;
                }
                Z[(i + j) * 2] = q[0];
                Z[(i + j) * 2 + 1] = 1;
            }
        }
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        g.setAttribute('aSk', new THREE.BufferAttribute(A, 3));
        g.setAttribute('aSn', g.attributes.normal);
        g.setAttribute('aSz', new THREE.BufferAttribute(Z, 2));
        g.computeBoundingSphere();
        R[n] = g;
    }
    return R;
}

// 元の形から、外す所の面を抜いた写し(頂点は共用で、並びだけが別)。全部残る時は null、全部消える時は 0
function wsfCut(w, geo, M) {
    const key = geo.id + w;
    if (wsf.cut.has(key)) return wsf.cut.get(key);
    const f = WSF_F[w].cut,
        a = geo.attributes.position,
        I = geo.index,
        n = I ? I.count : a.count,
        L = [],
        v = wsf.v,
        at = (i) => {
            const k = I ? I.getX(i) : i;
            v.fromBufferAttribute(a, k).applyMatrix4(M);
            return k;
        };
    for (let i = 0; i < n; i += 3) {
        let z = 0,
            y = 0,
            e = 9,
            u = -9;
        const q = [0, 1, 2].map((j) => {
            const k = at(i + j);
            z += v.z / 3;
            y += v.y / 3;
            e = Math.min(e, v.z);
            u = Math.max(u, v.z);
            return k;
        });
        if (!f(z, y, e, u)) L.push(...q);
    }
    let r = null;
    if (!L.length) r = 0;
    else if (L.length < n) {
        r = new THREE.BufferGeometry();
        for (const k in geo.attributes) r.setAttribute(k, geo.attributes[k]);
        r.setIndex(L);
        r.boundingSphere = geo.boundingSphere;
    }
    wsf.cut.set(key, r);
    return r;
}

function wsfPrep(w, m, out, inv) {
    // 型から1度だけ: 部品の付く所の向き・外す面のある形・銃口
    const F = WSF_F[w],
        R = out.rest || (out.rest = {}),
        C = out.cutm || (out.cutm = new Map()),
        M = new THREE.Matrix4(),
        ud = m.userData;
    for (const k of [F.nb, F.nw, F.nc])
        if (k && ud[k]) {
            M.multiplyMatrices(inv, ud[k].matrixWorld);
            R[k] = M.clone().invert();
        }
    m.traverse((o) => {
        if (!o.isMesh || !o.geometry.attributes.position || (!Array.isArray(o.material) && o.material.transparent))
            return;
        const c = wsfCut(w, o.geometry, M.multiplyMatrices(inv, o.matrixWorld));
        if (c !== null) C.set(o.geometry, c);
    });
    if (ud.muzzleLightHost && ud.muzzleLightLocalPos)
        (out.muz || (out.muz = [])).push([ud.muzzleLightLocalPos.clone(), getMuzzleLocalPoint(ud).clone()]);
}

function wsfOn(model, w, id, E) {
    // 形を替える
    const ud = model.userData,
        G = wskPrep(w);
    if (!WSF_F[w] || !WSF[id.slice(2)] || !G.rest) return;
    const R = wsfGeo(w, id, G),
        L = [],
        V = [];
    if (!wsf.org) wsf.org = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
    if (ud.muzzleLightLocalPos && !ud._muzzleLocal) {
        const q = (G.muz || []).find((a) => a[0].distanceTo(ud.muzzleLightLocalPos) < 1e-5);
        if (q) ud._muzzleLocal = q[1].clone();
    } // 銃口は元の形のまま(足した部品で動かさない)
    let sh = false;
    model.traverse((q) => {
        if (!q.isMesh) return;
        if (q.castShadow) sh = true;
        const c = G.cutm.get(q.geometry);
        if (c === undefined) return;
        V.push([q, q.geometry, q.visible]);
        if (c) q.geometry = c;
        else q.visible = false;
    });
    const mat = wskMat(wsf.org, w, E);
    for (const n in R) {
        const host = n ? ud[n] : model;
        if (!host) continue;
        const m = new THREE.Mesh(R[n], mat);
        m.userData.wsf = true;
        m.matrixAutoUpdate = false;
        if (n) m.matrix.copy(G.rest[n]);
        m.matrixWorldNeedsUpdate = true;
        m.castShadow = sh;
        m.raycast = () => {};
        host.add(m);
        L.push(m);
    }
    wsf.on.set(model, { L, V });
}

function wsfOff(model) {
    const r = wsf.on.get(model);
    if (!r) return;
    wsf.on.delete(model);
    for (const m of r.L) if (m.parent) m.parent.remove(m);
    for (const [q, g, v] of r.V) {
        q.geometry = g;
        q.visible = v;
    }
}

function wsfHead(head, id) {
    // 手に持った予備の弾頭と、飛んでいく弾頭も同じ形にする
    if (!id || id[0] !== 's') return;
    const E = wskLoad(id),
        G = E && wskPrep('rpg'),
        g = G && G.rest && wsfGeo('rpg', id, G).warheadGroup;
    if (!g) return;
    if (!wsf.org) wsf.org = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
    head.traverse((q) => {
        if (q.isMesh) q.visible = false;
    });
    const m = new THREE.Mesh(g, wskMat(wsf.org, 'rpg', E));
    m.matrixAutoUpdate = false;
    m.matrix.copy(G.rest.warheadGroup);
    m.raycast = () => {};
    head.add(m);
}
const WSF_BOW = [
    [0.46, 0.5, 2.13],
    [0.82, 0.5, 2.2],
    [1.14, 0.51, 2.12],
    [1.33, 0.53, 1.86],
    [1.44, 0.55, 1.56],
]; // クロスボウの弓の道
const WSF_OF = {
    // よく使う組み合わせ
    bone(p, a, b, r, c) {
        p.tb(
            [
                [0, a[1], a[0]],
                [0, b[1], b[0]],
            ],
            r,
            r,
            c,
            7
        );
        for (const q of [a, b]) for (const s of [-1, 1]) p.ball(0, q[1] + s * r * 1.1, q[0], r * 1.35, c);
    },
    horns(p, x, y, z, r, c, k = 1) {
        const U = p.U;
        p.tb(
            [
                [x, y, z],
                [x + 0.12 * U * k, y + 0.1 * U * k, z + 0.02 * U],
                [x + 0.13 * U * k, y + 0.2 * U * k, z - 0.12 * U * k],
            ],
            r,
            r * 0.12,
            c,
            6
        );
    },
    eyes(p, z, y, x, r, c) {
        p.ball(x, y, z, r, c, 0.8, 1, 0.5);
    },
    flames(p, z0, y, n, r, c1, c2) {
        const U = p.U;
        for (let i = 0; i < n; i++) {
            const a = -0.5 + i * (1 / Math.max(1, n - 1));
            p.ex(
                [
                    [z0, y + a * r],
                    [z0 - 0.34 * U * (1 - Math.abs(a)), y + a * r * 2.4],
                    [z0 - 0.06 * U, y + a * r + 0.05 * U],
                ],
                0.02 * U,
                i % 2 ? c1 : c2
            );
        }
    },
    band(p, y, z, r, d, c, n = 10) {
        p.sl(
            y,
            [
                [z, r],
                [z + d, r],
            ],
            c,
            n,
            0,
            r * 0.8
        );
    },
    shards(p, L, r, c) {
        for (const [x, y, z, dx, dy, dz] of L)
            p.tb(
                [
                    [x, y, z],
                    [x + dx * 0.55, y + dy * 0.55, z + dz * 0.55],
                    [x + dx, y + dy, z + dz],
                ],
                r,
                r * 0.05,
                c,
                5,
                2
            );
    },
    bow(p, r, c, c2, f) {
        const L = WSF_BOW;
        p.tb(L, r, r * 0.55, c, 6, 10);
        for (let i = 1; i < 9; i++) {
            const t = i / 2,
                a = L[Math.min(3, t | 0)],
                b = L[Math.min(4, (t | 0) + 1)],
                k = t % 1,
                q = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * k),
                dx = b[0] - a[0],
                dz = b[2] - a[2],
                l = Math.hypot(dx, dz);
            f(p, q, [-dz / l, dx / l], i, c2);
        }
    }, // クロスボウの弓。q=弓の上の場所、n=外向き
    gear(p, z, y, r, x, t, c, n = 9) {
        p.ex(
            WSF_P.gear(n).map(([a, b]) => [z + a * r, y + b * r]),
            t,
            c,
            x
        );
    },
};
const WSF = {
    // アサルトライフル
    'ar-c1': (p) => {
        p.S('leaf', 0, 0.8).S(
            [
                [0.1, 0.48],
                [0.12, 0.58],
                [1.08, 0.66],
                [1.08, 0.6],
            ],
            1,
            0.95
        );
        p.N('nb').B(
            [
                [0, 1],
                [0.5, 1.15],
                [0.55, 0.9],
                [1, 1],
            ],
            1,
            7
        );
        p.N()
            .ex(
                [
                    [0.72, 0.36],
                    [0.92, 0.47],
                    [1.16, 0.45],
                    [1, 0.36],
                    [0.8, 0.32],
                ],
                0.016,
                '#8cc63f',
                0.06,
                0.9
            )
            .ex(
                [
                    [0.3, -0.02],
                    [0.52, -0.14],
                    [0.78, -0.1],
                    [0.66, 0],
                ],
                0.016,
                '#b4de6a',
                0.07,
                -0.5
            );
        p.D('leaf', 0.17, '#6aa52c', -0.06, 0.03, 0.4);
    },
    'ar-c2': (p) => {
        p.S('hook', 0).S(
            [
                [0.2, 0.72],
                [0.2, 0.84],
                [0.9, 0.3],
                [0.9, 0.16],
            ],
            2,
            0.6
        );
        p.N('nb').B(
            [
                [0, 1.1],
                [0.22, 1.1],
                [0.24, 0.8],
                [0.5, 0.8],
                [0.52, 1.25],
                [1, 1.25],
            ],
            2,
            8
        );
        p.N()
            .box(0.15, 0.25, 0.02, 0.035, 0.09, 0.2, 1)
            .box(0.17, 0.22, -0.1, 0.03, 0.07, 0.07, '#6d5636')
            .box(0.17, 0.22, 0.11, 0.03, 0.07, 0.07, '#6d5636')
            .sl(
                -0.03,
                [
                    [0.44, 0.06],
                    [0.72, 0.06],
                ],
                2,
                8
            );
    },
    'ar-r1': (p) => {
        p.S(
            [
                [0, 0.2],
                [0, 1],
                [0.4, 0.95],
                [0.75, 1.15],
                [1, 1.45],
                [1.25, 1.35],
                [1.3, 1.05],
                [1.1, 1.12],
                [1.12, 0.8],
                [0.9, 0.5],
                [1.1, 0],
                [0.5, 0.1],
            ],
            0
        );
        p.N('nb').B(
            [
                [0, 1],
                [0.15, 1.35],
                [0.35, 1],
                [0.5, 1.35],
                [0.7, 1],
                [0.85, 1.35],
                [1, 1],
            ],
            1,
            9
        );
        p.N().row([0.72, 0.3], [-0.3, 0.3], 5, 0.13, 0.12, '#f1f7ff', 0.014, 0.12, 0.75);
        p.ex(
            [
                [0.4, 0],
                [0.75, 0.02],
                [0.72, -0.1],
                [0.62, -0.05],
                [0.56, -0.13],
                [0.47, -0.06],
            ],
            0.07,
            1
        );
    },
    'ar-r2': (p) => {
        p.S('tech', 0, 0.8).S(
            [
                [0.34, 0.6],
                [0.34, 0.68],
                [1.0, 0.68],
                [1.0, 0.6],
            ],
            '*#36c8ff',
            0.5
        );
        p.N('nb').B(
            [
                [0, 1.3],
                [0.3, 1.3],
                [0.34, 0.85],
                [0.4, 0.85],
                [0.44, 1.3],
                [0.64, 1.3],
                [0.68, 0.85],
                [0.74, 0.85],
                [0.78, 1.3],
                [1, 1.3],
            ],
            0,
            6
        );
        WSF_OF.band(p.N('nb'), 0.17, 1.12, 0.1, 0.02, '*#36c8ff', 6);
        WSF_OF.band(p, 0.17, 1.3, 0.1, 0.02, '*#36c8ff', 6);
        p.N()
            .ex(
                [
                    [-0.34, 0.1],
                    [0.2, 0.1],
                    [0.3, 0.2],
                    [0.62, 0.2],
                    [0.62, 0.34],
                    [-0.34, 0.34],
                ],
                0.018,
                0,
                0.155
            )
            .ex(
                [
                    [-0.3, 0.2],
                    [0.12, 0.2],
                    [0.24, 0.29],
                    [0.6, 0.29],
                    [0.6, 0.31],
                    [0.22, 0.31],
                    [0.1, 0.22],
                    [-0.3, 0.22],
                ],
                0.008,
                '*#36c8ff',
                0.177
            );
    },
    'ar-l1': (p) => {
        p.S('fire', 0).S('fire', '#ff8a1c', 1.15, 0.62);
        p.N('nb').B(
            [
                [0, 1],
                [0.35, 1.3],
                [0.5, 1.1],
                [1, 1.35],
            ],
            1,
            7
        );
        p.N()
            .row([0.7, 0.33], [-0.3, 0.33], 6, 0.17, 0.2, 0, 0.016, 0.1, 0.5)
            .row([0.66, 0.24], [-0.4, 0.24], 5, 0.15, 0.13, '*#ff6a1c', 0.014, 0.135, 0.9);
        p.ex(
            [
                [0.4, 0],
                [0.74, 0.02],
                [0.98, -0.12],
                [0.72, -0.1],
                [0.66, -0.22],
                [0.54, -0.1],
                [0.46, -0.16],
            ],
            0.05,
            '#ff8a1c'
        );
        p.N('nb').tb(
            [
                [0.08, 0.17, 0.94],
                [0.17, 0.2, 1.12],
                [0.13, 0.2, 1.32],
            ],
            0.035,
            0.004,
            0,
            5
        );
    },
    'ar-l2': (p) => {
        WSF_OF.bone(p, [-0.5, 0.2], [-0.94, 0.24], 0.055, '#efe3c8');
        for (let i = 0; i < 4; i++)
            p.tb(
                [
                    [0.02, 0.24, -0.56 - i * 0.1],
                    [0.13, 0.12, -0.58 - i * 0.1],
                    [0.03, -0.06 + i * 0.015, -0.62 - i * 0.1],
                ],
                0.026,
                0.012,
                '#efe3c8',
                5
            );
        p.ex(
            [
                [-0.94, 0.4],
                [-1, 0.35],
                [-1, -0.16],
                [-0.94, -0.2],
            ],
            0.07,
            '#d8c8a4'
        );
        p.row([0.7, 0.36], [-0.44, 0.36], 7, 0.075, 0.07, '#efe3c8', 0.022);
        for (let i = 0; i < 4; i++)
            p.tb(
                [
                    [0.12, 0.36, 0.5 - i * 0.2],
                    [0.2, 0.22, 0.47 - i * 0.2],
                    [0.13, 0.05, 0.42 - i * 0.2],
                ],
                0.024,
                0.008,
                '#efe3c8',
                5
            );
        p.N('nb')
            .ex(
                [
                    [0.9, 0.3],
                    [1.46, 0.27],
                    [1.48, 0.2],
                    [1.38, 0.18],
                    [1.3, 0.2],
                    [0.9, 0.17],
                ],
                0.085,
                '#efe3c8'
            )
            .ex(
                [
                    [0.9, 0.15],
                    [1.28, 0.1],
                    [1.42, 0.13],
                    [1.44, 0.08],
                    [1.3, 0.02],
                    [0.92, 0.04],
                ],
                0.07,
                '#d8c8a4'
            )
            .row([1.02, 0.17], [1.44, 0.18], 6, -0.06, 0, '#ffffff', 0.012, 0.075);
        WSF_OF.eyes(p, 1.02, 0.26, 0.09, 0.028, '*#ff2a1a');
        WSF_OF.horns(p, 0.06, 0.24, 0.98, 0.032, '#d8c8a4', 0.7);
    },
    'ar-m1': (p) => {
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.55, 1.1],
                [1.2, 1.4],
                [0.9, 0.85],
                [0.8, 0.5],
                [1.15, -0.1],
                [0.5, 0.15],
            ],
            0,
            0.7
        );
        p.ball(0, 0.06, -0.78, 0.07, '*#8a5aff');
        p.N('nb').B(
            [
                [0, 1],
                [0.2, 1.4],
                [0.45, 1.05],
                [0.9, 1.25],
                [1, 1],
            ],
            0,
            8
        );
        p.N();
        for (const [z, r, t] of [
            [0.08, 0.22, 0.3],
            [0.42, 0.2, -0.3],
        ]) {
            const L = [];
            for (let i = 0; i <= 16; i++) {
                const a = (i * Math.PI) / 8;
                L.push([Math.sin(a) * r, 0.2 + Math.cos(a) * r * 0.9, z + Math.cos(a) * t * 0.4]);
            }
            for (let i = 0; i < 8; i++) p.tb([L[i], L[i + 1]], 0.012, 0.012, '*#b08aff', 5);
        }
        p.ex(
            [
                [0.7, 0.24],
                [0.3, 0.38],
                [-0.3, 0.42],
                [-0.1, 0.33],
                [-0.4, 0.3],
            ],
            0.014,
            0,
            0.14,
            0.8
        );
        p.ball(0.2, 0.35, 0.3, 0.028, '*#ffe6a0').ball(0.24, 0.12, 0.02, 0.02, '*#7ad0ff');
    },
    'ar-m2': (p) => {
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.7, 1.05],
                [1.35, 1.5],
                [1.05, 0.9],
                [1.3, 0.78],
                [0.95, 0.6],
                [1.2, 0.3],
                [0.85, 0.36],
                [1, -0.25],
                [0.5, 0.2],
            ],
            0,
            0.75
        );
        for (let i = 0; i < 3; i++)
            p.ex(
                [
                    [0.62 - i * 0.22, 0.24],
                    [0.34 - i * 0.22, 0.35],
                    [-0.02 - i * 0.22, 0.45],
                    [0.12 - i * 0.22, 0.33],
                    [0.28 - i * 0.22, 0.22],
                ],
                0.014,
                i % 2 ? 1 : 0,
                0.13,
                1.1 - i * 0.15
            );
        p.N('nb')
            .ex(
                [
                    [0.9, 0.3],
                    [1.2, 0.3],
                    [1.47, 0.22],
                    [1.2, 0.24],
                    [0.9, 0.2],
                ],
                0.1,
                0
            )
            .ex(
                [
                    [0.9, 0.06],
                    [1.15, 0.03],
                    [1.47, 0.12],
                    [1.2, 0.13],
                    [0.9, 0.14],
                ],
                0.1,
                0
            );
        p.tb(
            [
                [0.1, 0.12, 0.92],
                [0.2, 0.02, 1.08],
                [0.13, 0, 1.34],
            ],
            0.03,
            0.003,
            1,
            5
        );
        p.N().D(
            [
                [-1, -0.1],
                [-0.2, 0.3],
                [1, 0.5],
                [0.1, 0],
                [-0.4, -0.2],
            ],
            0.24,
            '*#a060ff',
            0.1,
            0
        );
        p.ex(
            [
                [0.36, -0.02],
                [0.76, 0.02],
                [1, -0.16],
                [0.7, -0.12],
                [0.56, -0.26],
                [0.48, -0.12],
            ],
            0.04,
            1
        );
    },

    // バースト
    'burst-c1': (p) => {
        p.S('leaf', 0, 0.8);
        p.N('nb').B(
            [
                [0, 1.15],
                [0.3, 1.35],
                [0.34, 0.95],
                [0.64, 1.3],
                [0.68, 0.9],
                [1, 1.2],
            ],
            0,
            8
        );
        p.N();
        for (const [z, y, r] of [
            [0.58, 0.28, 0.25],
            [0.24, 0.3, 0.2],
        ])
            p.ex(
                WSF_P.leaf().map(([a, b]) => [z + a * r, y + 0.12 + b * r]),
                0.014,
                '#5cc496',
                0.13,
                1
            );
        p.D('leaf', 0.13, '#ffffff', -0.4, 0.02, 0.5);
    },
    'burst-c2': (p) => {
        p.S('box', 0, 1.1).S(
            [
                [0.3, 1],
                [0.3, 1.1],
                [0.62, 1.1],
                [0.62, 0],
                [0.55, 0],
            ],
            '#e3c48c',
            1.18
        );
        p.N('nb')
            .ex(
                [
                    [0.9, 0.03],
                    [1.38, 0.03],
                    [1.38, 0.31],
                    [0.9, 0.31],
                ],
                0.125,
                0,
                0,
                0,
                1
            )
            .ex(
                [
                    [1.06, 0.02],
                    [1.16, 0.02],
                    [1.16, 0.32],
                    [1.06, 0.32],
                ],
                0.132,
                '#e3c48c',
                0,
                0,
                1
            );
        p.N()
            .ex(
                [
                    [-0.1, 0.34],
                    [0.3, 0.34],
                    [0.36, 0.44],
                    [-0.16, 0.44],
                ],
                0.014,
                0,
                0.12,
                1.1
            )
            .ex(
                [
                    [0.34, 0.34],
                    [0.6, 0.34],
                    [0.64, 0.42],
                    [0.3, 0.42],
                ],
                0.014,
                0,
                0.12,
                0.8
            );
    },
    'burst-r1': (p) => {
        p.S('shard', 0, 0.72);
        p.N('nb').B(
            [
                [0, 1.1],
                [0.4, 1.35],
                [1, 0.95],
            ],
            0,
            6
        );
        p.N();
        for (let i = 0; i < 8; i++) {
            const z = 0.82 - i * 0.13,
                h = [0.22, 0.13, 0.27, 0.16, 0.2, 0.1, 0.14, 0.2][i];
            if (z < 0.05 && z > -0.5) continue;
            p.tb(
                [
                    [0.05, -0.03, z],
                    [0.06, -0.05 - h, z],
                ],
                0.038,
                0.002,
                '#dff6ff',
                5
            );
        }
        WSF_OF.shards(
            p,
            [
                [0.14, 0.2, 0.7, 0.14, 0.12, -0.12],
                [0.14, 0.16, 0.42, 0.16, 0.04, -0.14],
                [0.13, 0.26, 0.1, 0.13, 0.14, -0.16],
            ],
            0.05,
            '#bfe9ff'
        );
        p.N('nb');
        for (const [z, h] of [
            [0.98, 0.13],
            [1.12, 0.2],
            [1.26, 0.1],
        ])
            p.tb(
                [
                    [0, 0.1, z],
                    [0, 0.06 - h, z],
                ],
                0.034,
                0.002,
                '#dff6ff',
                5
            );
    },
    'burst-r2': (p) => {
        p.S('tech', 0, 0.9);
        p.N('nb').B(
            [
                [0, 1.3],
                [0.18, 1.3],
                [0.2, 0.9],
                [0.36, 0.9],
                [0.38, 1.3],
                [0.56, 1.3],
                [0.58, 0.9],
                [0.74, 0.9],
                [0.76, 1.3],
                [1, 1.3],
            ],
            1,
            6
        );
        p.N().ex(
            [
                [0.1, 0.09],
                [0.52, 0.09],
                [0.52, 0.34],
                [0.1, 0.34],
            ],
            0.02,
            '#0e4a38',
            0.16
        );
        p.box(0.185, 0.215, 0.31, 0.012, 0.07, 0.1, '#101816');
        for (let i = 0; i < 5; i++)
            for (const s of [-1, 1]) p.box(0.185, 0.215 + s * 0.085, 0.23 + i * 0.04, 0.008, 0.018, 0.008, '#e6c45a');
        p.box(0.198, 0.215, 0.31, 0.006, 0.025, 0.05, '*#27ff9a');
        p.tb(
            [
                [0.1, 0.3, 0.6],
                [0.24, 0.42, 0.52],
            ],
            0.012,
            0.012,
            2,
            5
        ).ball(0.24, 0.43, 0.515, 0.024, '*#27ff9a');
    },
    'burst-l1': (p) => {
        p.S(
            [
                [0, 0.2],
                [0, 1],
                [0.4, 1.12],
                [0.7, 0.96],
                [1, 1.2],
                [1.12, 0.7],
                [0.96, 0.42],
                [1.1, 0],
                [0.6, -0.08],
                [0.3, 0.12],
            ],
            0,
            1.15
        ).S(
            [
                [0.2, 0.6],
                [0.5, 0.72],
                [0.7, 0.5],
                [0.95, 0.62],
                [0.9, 0.5],
                [0.66, 0.36],
                [0.46, 0.56],
            ],
            '*#ff6a14',
            1.25
        );
        p.N('nb').B(
            [
                [0, 1.3],
                [0.2, 1.5],
                [0.4, 1.15],
                [0.6, 1.45],
                [0.8, 1.1],
                [1, 1.35],
            ],
            1,
            7
        );
        p.N();
        for (const [x, y, z, r] of [
            [0.15, 0.28, 0.6, 0.08],
            [0.16, 0.1, 0.44, 0.07],
            [0.15, 0.26, 0.24, 0.09],
            [0.14, 0.02, 0.68, 0.075],
        ])
            p.ball(x, y, z, r, 0, 0.85, 1.1, 0.7);
        for (const [z, h] of [
            [0.7, 0.14],
            [0.56, 0.2],
            [0.4, 0.12],
        ]) {
            p.tb(
                [
                    [0.07, -0.02, z],
                    [0.07, -0.04 - h, z],
                ],
                0.03,
                0.022,
                '*#ff6a14',
                6
            );
            p.ball(0.07, -0.05 - h, z, 0.036, '*#ffb02e');
        }
    },
    'burst-l2': (p) => {
        p.S(
            [
                [0, 0.7],
                [0, 1],
                [1, 1],
                [1, 0],
                [0.84, 0],
                [0.84, 0.7],
            ],
            1,
            0.7
        );
        const [z, y] = p.s(0.45, 0.42);
        WSF_OF.gear(p, z, y, 0.13, 0, 0.05, '#d9a04a', 10);
        for (const [a, b, r, x, c, n] of [
            [0.1, 0.22, 0.17, 0.155, '#d9a04a', 12],
            [0.36, 0.14, 0.12, 0.165, '#a8643a', 9],
            [0.56, 0.26, 0.13, 0.155, '#e6c070', 10],
            [-0.3, 0.24, 0.1, 0.15, '#a8643a', 8],
        ]) {
            WSF_OF.gear(p, a, b, r, x, 0.016, c, n);
            p.ex(
                WSF_P.disc(8).map(([u, v]) => [a + u * r * 0.3, b + v * r * 0.3]),
                0.016,
                2,
                x + 0.02
            );
        }
        p.tb(
            [
                [0.17, 0.1, 0.66],
                [0.2, 0.04, 0.3],
                [0.17, 0.06, -0.1],
            ],
            0.02,
            0.02,
            '#c8783a',
            6
        );
        p.N('nb').B(
            [
                [0, 1.3],
                [0.12, 1.3],
                [0.14, 1],
                [0.44, 1],
                [0.46, 1.3],
                [0.56, 1.3],
                [0.58, 1],
                [0.86, 1],
                [0.88, 1.4],
                [1, 1.4],
            ],
            '#d9a04a',
            10
        );
    },
    'burst-m1': (p) => {
        p.S('tail', 0, 0.55);
        p.N().ex(
            [
                [0.55, 0.3],
                [0.2, 0.44],
                [-0.24, 0.5],
                [-0.12, 0.34],
                [-0.34, 0.26],
                [0.1, 0.2],
            ],
            0.012,
            1,
            0.14,
            1.05
        );
        p.N('nb').B(
            [
                [0, 1.2],
                [0.3, 1.5],
                [0.7, 1.2],
                [1, 1.45],
            ],
            0,
            9
        );
        p.N();
        p.tb(
            [
                [0, 0.02, 0.86],
                [0, -0.16, 1.02],
                [0, -0.14, 1.24],
            ],
            0.02,
            0.01,
            1,
            6
        ).ball(0, -0.13, 1.28, 0.055, '*#7af0ff');
        p.row([0.84, -0.03], [0.42, -0.03], 6, -0.09, 0, '#eef6ff', 0.012, 0.09);
        WSF_OF.eyes(p, 0.7, 0.24, 0.155, 0.05, '*#7af0ff');
        for (let i = 0; i < 3; i++) p.ball(0.155, 0.1, 0.5 - i * 0.14, 0.026 - i * 0.004, '*#b08aff');
    },
    'burst-m2': (p) => {
        p.S(
            [
                [0, 0.5],
                [0, 1],
                [0.3, 1],
                [0.3, 1.2],
                [0.5, 1.2],
                [0.5, 1],
                [0.62, 1],
                [0.62, 1.2],
                [0.84, 1.2],
                [0.84, 1],
                [1.05, 1],
                [1.05, 0],
                [0.8, 0],
                [0.8, 0.5],
            ],
            0,
            0.78
        );
        p.N('nb')
            .ex(
                [
                    [0.91, 0.04],
                    [1.3, 0.04],
                    [1.39, 0.13],
                    [1.39, 0.21],
                    [1.3, 0.3],
                    [0.91, 0.3],
                ],
                0.11,
                0,
                0,
                0,
                0.9
            )
            .row([0.94, 0.3], [1.3, 0.3], 3, 0.1, 0, 1, 0.05);
        p.N()
            .ex(
                WSF_P.disc(16).map(([a, b]) => [0.2 + a * 0.19, 0.2 + b * 0.19]),
                0.02,
                '#d9b45a',
                0.16
            )
            .ex(
                WSF_P.disc(16).map(([a, b]) => [0.2 + a * 0.16, 0.2 + b * 0.16]),
                0.008,
                '*#d8c0ff',
                0.186
            )
            .ex(
                [
                    [0.19, 0.2],
                    [0.21, 0.2],
                    [0.205, 0.33],
                    [0.195, 0.33],
                ],
                0.006,
                '#1a0c3a',
                0.198
            )
            .ex(
                [
                    [0.2, 0.19],
                    [0.2, 0.21],
                    [0.3, 0.16],
                    [0.295, 0.15],
                ],
                0.006,
                '#1a0c3a',
                0.198
            );
        p.ex(
            [
                [0.5, 0.33],
                [0.7, 0.33],
                [0.7, 0.4],
                [0.6, 0.5],
                [0.5, 0.4],
            ],
            0.03,
            1,
            0.14
        );
        p.tb(
            [
                [0.2, 0, 0.2],
                [0.2, -0.14, 0.24],
            ],
            0.012,
            0.012,
            '#d9b45a',
            5
        ).ball(0.2, -0.16, 0.245, 0.045, '#d9b45a', 1, 1, 0.5);
    },

    // ワイルドキャット
    'wildcat-c1': (p) => {
        p.S('wood', 0, 0.9);
        p.tb(
            [
                [0, 0.5, -0.5],
                [0, 0.58, -0.62],
                [0, 0.72, -0.64],
                [0, 0.78, -0.56],
            ],
            0.034,
            0.03,
            '#2b2523',
            7
        );
        p.B(
            [
                [0, 1.05],
                [0.8, 1.15],
                [1, 1],
            ],
            0,
            8
        );
        p.ex(
            [
                [0.88, 0.58],
                [0.78, 0.74],
                [0.66, 0.58],
            ],
            0.03,
            '#e8913a',
            0.1,
            0.4
        )
            .tb(
                [
                    [0.11, 0.44, 0.9],
                    [0.24, 0.48, 0.96],
                ],
                0.007,
                0.004,
                '#2b2523',
                4
            )
            .tb(
                [
                    [0.11, 0.4, 0.9],
                    [0.25, 0.39, 0.95],
                ],
                0.007,
                0.004,
                '#2b2523',
                4
            );
    },
    'wildcat-c2': (p) => {
        p.S('hook', 0).S(
            [
                [0.12, 0.3],
                [0.2, 0.62],
                [0.9, 0.32],
                [0.84, 0.06],
            ],
            '#e8433f',
            0.6
        );
        for (const [x, c] of [
            [0.06, '#2f7de0'],
            [0.1, '#f0b429'],
        ])
            p.tb(
                [
                    [x, 0.3 + x, 0.9],
                    [x, 0.3 + x, 0.62],
                ],
                0.028,
                0.028,
                c,
                6
            ).tb(
                [
                    [x, 0.3 + x, 0.9],
                    [x, 0.3 + x, 0.99],
                ],
                0.028,
                0.004,
                '#f2d8a8',
                6
            );
        p.B(
            [
                [0, 1],
                [0.7, 1],
                [0.72, 1.25],
                [1, 1.25],
            ],
            '#3bb54a',
            6
        );
        p.D('star', 0.1, '#f0b429', 0.06, 0);
    },
    'wildcat-r1': (p) => {
        p.S('claw', 0, 1);
        p.tb(
            [
                [0, 0.48, -0.5],
                [0, 0.6, -0.63],
                [0, 0.8, -0.6],
            ],
            0.038,
            0.03,
            1,
            7
        );
        p.B(
            [
                [0, 1.15],
                [0.5, 1.25],
                [1, 1.05],
            ],
            0,
            8
        );
        p.ex(
            [
                [0.92, 0.56],
                [0.82, 0.72],
                [0.68, 0.56],
            ],
            0.035,
            0,
            0.095,
            0.35
        );
        for (let i = 0; i < 3; i++)
            p.tb(
                [
                    [0.05 + i * 0.03, 0.34, 0.96 - i * 0.03],
                    [0.07 + i * 0.04, 0.24, 1.04 - i * 0.03],
                    [0.05 + i * 0.03, 0.16, 1],
                ],
                0.024,
                0.002,
                '#e9f4ff',
                5
            );
        WSF_OF.eyes(p, 0.86, 0.46, 0.13, 0.034, '*#5ad0ff');
        p.row([0.5, 0.5], [0, 0.5], 4, 0.12, 0.08, 1, 0.014, 0.12, 0.9);
    },
    'wildcat-r2': (p) => {
        const [z, y] = p.s(0.5, 0.52);
        p.sl(
            y,
            [
                [-0.2, 0.1],
                [-0.28, 0.13],
                [-0.44, 0.13],
                [-0.5, 0.1],
            ],
            '#b8f4ff',
            10
        );
        p.S(
            [
                [0, 0.86],
                [0, 1],
                [1, 1],
                [1, 0],
                [0.9, 0],
                [0.9, 0.86],
            ],
            1,
            0.7
        );
        p.B(
            [
                [0, 1.25],
                [0.3, 1.25],
                [0.5, 0.85],
                [0.62, 0.85],
                [0.7, 1.2],
                [1, 1.2],
            ],
            '#b8f4ff',
            10
        );
        p.ball(0, 0.46, 1.1, 0.07, '#ffffff');
        p.ball(0.15, 0.5, 0.1, 0.045, '#dffaff')
            .ball(0.15, 0.4, 0.3, 0.035, '#dffaff')
            .ball(0.15, 0.53, 0.44, 0.03, '#dffaff');
        WSF_OF.band(p, 0.46, 1.2, 0.13, 0.04, '#2a9cd8');
    },
    'wildcat-l1': (p) => {
        p.S('claw', 0, 1.1);
        p.tb(
            [
                [0, 0.48, -0.48],
                [0, 0.6, -0.62],
                [0, 0.78, -0.64],
                [0, 0.82, -0.55],
            ],
            0.038,
            0.03,
            0,
            7
        ).ball(0, 0.82, -0.54, 0.042, '#1f0a08');
        p.ex(
            [
                [0.92, 0.52],
                [1.3, 0.56],
                [1.37, 0.5],
                [1.3, 0.47],
                [0.92, 0.46],
            ],
            0.13,
            0
        ).ex(
            [
                [0.92, 0.42],
                [1.26, 0.36],
                [1.34, 0.4],
                [1.3, 0.32],
                [1, 0.28],
                [0.9, 0.34],
            ],
            0.11,
            1
        );
        p.row([1.06, 0.48], [1.34, 0.49], 3, -0.08, 0, '#fff4e0', 0.02, 0.1).row(
            [1.06, 0.38],
            [1.3, 0.38],
            3,
            0.06,
            0,
            '#fff4e0',
            0.018,
            0.085
        );
        p.ex(
            [
                [0.94, 0.56],
                [0.86, 0.74],
                [0.7, 0.57],
            ],
            0.035,
            0,
            0.1,
            0.35
        );
        WSF_OF.eyes(p, 0.98, 0.55, 0.12, 0.034, '*#ffd02e');
        p.row([0.5, 0.52], [0.06, 0.52], 4, 0.12, 0.14, '#ff8a2e', 0.014, 0.12, 0.8);
    },
    'wildcat-l2': (p) => {
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.6, 1.02],
                [1.4, 1.2],
                [0.9, 0.84],
                [1.35, 0.72],
                [0.86, 0.56],
                [1.25, 0.28],
                [0.8, 0.3],
                [1, -0.1],
                [0.5, 0.1],
            ],
            0,
            0.9
        );
        p.B(
            [
                [0, 1.2],
                [0.6, 1.1],
                [1, 1.2],
            ],
            1,
            6
        );
        for (let i = 0; i < 3; i++)
            p.tb(
                [
                    [0.1, 0.56 - i * 0.1, 0.86],
                    [0.24 - i * 0.03, 0.56 - i * 0.12, 1.08],
                    [0.15 - i * 0.02, 0.5 - i * 0.07, 1.34],
                ],
                0.036,
                0.002,
                '*#ff2f2c',
                5
            );
        for (let i = 0; i < 3; i++)
            p.ex(
                [
                    [0.62 - i * 0.16, 0.48],
                    [0.44 - i * 0.16, 0.6],
                    [0.16 - i * 0.16, 0.66],
                    [0.32 - i * 0.16, 0.52],
                ],
                0.014,
                i % 2 ? 0 : 1,
                0.12,
                1
            );
        p.D('bolt', 0.16, '*#ff2f2c', 0, 0, 0.7);
    },
    'wildcat-m1': (p) => {
        p.S('wing', 0, 0.55);
        for (const s of [0.05, 0.11])
            p.tb(
                [
                    [s, 0.45, -0.46],
                    [s * 1.7, 0.54, -0.6],
                    [s * 2, 0.7, -0.62],
                    [s * 1.7, 0.77, -0.54],
                ],
                0.028,
                0.008,
                0,
                7
            ).ball(s * 1.7, 0.78, -0.53, 0.022, '*#7dffd0');
        p.B(
            [
                [0, 1.1],
                [0.5, 1.3],
                [1, 1],
            ],
            0,
            8
        );
        p.ex(
            [
                [0.94, 0.56],
                [0.88, 0.8],
                [0.68, 0.57],
            ],
            0.032,
            0,
            0.1,
            0.4
        ).ex(
            [
                [0.89, 0.6],
                [0.86, 0.72],
                [0.75, 0.6],
            ],
            0.036,
            '*#8a2ae0',
            0.1,
            0.4
        );
        WSF_OF.eyes(p, 0.96, 0.52, 0.11, 0.04, '*#7dffd0');
        WSF_OF.flames({ U: 1, ex: (...a) => p.ex(a[0], a[1], a[2], 0.1, 0.4) }, 0.4, 0.44, 4, 0.1, '*#7a3af0', 0);
    },
    'wildcat-m2': (p) => {
        p.S(
            [
                [0, 0.4],
                [0, 1],
                [0.8, 1.05],
                [1.2, 1.4],
                [1.05, 0.9],
                [1.2, 0.1],
                [0.8, -0.1],
                [0.9, 0.5],
                [0.5, 0.56],
            ],
            0,
            0.8
        );
        p.B(
            [
                [0, 1.1],
                [0.2, 1.4],
                [0.3, 1.05],
                [0.7, 1.05],
                [0.8, 1.4],
                [1, 1.15],
            ],
            '#f0d8ff',
            8
        );
        for (let i = 0; i < 4; i++) {
            const z = 0.66 - i * 0.24,
                y = 0.34 + (i % 2) * 0.13;
            p.ball(0.155, y, z, 0.05, '*#e0a8ff', 1, 1, 0.6)
                .ball(0.15, y + 0.06, z + 0.045, 0.024, '*#e0a8ff')
                .ball(0.15, y + 0.06, z - 0.045, 0.024, '*#e0a8ff');
        }
        p.ball(0, 0.3, -0.36, 0.06, '*#e0a8ff');
        p.ex(
            [
                [0.94, 0.56],
                [0.86, 0.74],
                [0.7, 0.57],
            ],
            0.03,
            0,
            0.1,
            0.35
        );
    },

    // スナイパー
    'sniper-c1': (p) => {
        p.S('wood', 0, 1).S(
            [
                [0.1, 1],
                [0.16, 1.16],
                [0.8, 1.18],
                [0.9, 1.02],
            ],
            1,
            0.9
        );
        p.B(
            [
                [0, 1.3],
                [0.5, 1.15],
                [0.52, 1.3],
                [1, 1.1],
            ],
            1,
            7
        );
        for (let i = 0; i < 6; i++) {
            const z = 0.44 + i * 0.05;
            p.tb(
                [
                    [0.012, -0.018, z],
                    [0.05, -0.052, z + 0.045],
                ],
                0.006,
                0.001,
                '#8fae4c',
                4
            ).tb(
                [
                    [0.014, 0.012, z],
                    [0.05, 0.024, z + 0.05],
                ],
                0.006,
                0.001,
                '#6c8a3c',
                4
            );
        }
        p.ball(0, -0.055, 0.42, 0.018, '#8a5a2c', 1.4);
    },
    'sniper-c2': (p) => {
        p.S('tech', 0, 0.9);
        p.B(
            [
                [0, 1.25],
                [0.34, 1.25],
                [0.36, 1],
                [0.62, 1],
                [0.64, 1.25],
                [1, 1.25],
            ],
            '#f2ead6',
            6
        );
        p.tb(
            [
                [0.01, -0.02, 0.45],
                [0.06, -0.11, 0.36],
            ],
            0.007,
            0.006,
            '#c9a13a',
            6
        ).tb(
            [
                [0, -0.02, 0.45],
                [0, -0.105, 0.52],
            ],
            0.007,
            0.006,
            '#c9a13a',
            6
        );
        p.box(0.034, 0.08, 0.1, 0.01, 0.022, 0.04, '#f0b429').sl(
            0.08,
            [
                [0.07, 0.014],
                [0.16, 0.014],
            ],
            2,
            8,
            0.05
        );
        p.box(0.03, -0.025, 0.28, 0.004, 0.016, 0.07, '#f2ead6');
    },
    'sniper-r1': (p) => {
        p.S('shard', 0, 0.8);
        p.B(
            [
                [0, 1.3],
                [0.25, 1.1],
                [0.5, 1.4],
                [0.75, 1.05],
                [1, 1.3],
            ],
            0,
            6
        );
        WSF_OF.shards(
            p,
            [
                [0.014, 0.012, 0.44, 0.03, 0.03, -0.05],
                [0.014, 0.012, 0.56, 0.035, 0.03, -0.05],
                [0.014, 0.01, 0.68, 0.028, 0.026, -0.04],
                [0.02, -0.03, 0.36, 0.045, -0.03, -0.05],
            ],
            0.012,
            '#e4f6ff'
        );
        for (const [z, h] of [
            [0.38, 0.05],
            [0.44, 0.075],
            [0.5, 0.045],
            [0.56, 0.06],
            [0.62, 0.035],
        ])
            p.tb(
                [
                    [0, -0.02, z],
                    [0, -0.03 - h, z],
                ],
                0.011,
                0.001,
                '#dff6ff',
                5
            );
    },
    'sniper-r2': (p) => {
        p.S(
            [
                [0, 0.35],
                [0, 1],
                [0.5, 1],
                [1.35, 1.45],
                [1, 1.02],
                [1.5, 1.05],
                [1, 0.72],
                [1.35, 0.5],
                [0.95, 0.4],
                [1.1, 0],
                [0.5, 0.2],
            ],
            0,
            0.7
        );
        p.B(
            [
                [0, 1.1],
                [0.72, 1.1],
                [0.78, 1.5],
                [0.9, 1.35],
                [1, 1],
            ],
            0,
            8
        );
        p.ex(
            [
                [0.42, 0.01],
                [0.3, 0.05],
                [0.12, 0.06],
                [0.2, 0.03],
                [0.08, 0.02],
            ],
            0.004,
            1,
            0.024,
            0.9
        );
        p.ex(
            WSF_P.star(4, 0.34).map(([a, b]) => [0.3 + a * 0.05, -0.025 + b * 0.05]),
            0.005,
            '*#9ad8ff',
            0.033
        );
        p.tb(
            [
                [0.03, 0, 0.62],
                [0.042, 0.012, 0.42],
            ],
            0.005,
            0.001,
            '*#9ad8ff',
            4
        ).tb(
            [
                [0.028, -0.022, 0.56],
                [0.045, -0.03, 0.38],
            ],
            0.005,
            0.001,
            '#ffffff',
            4
        );
    },
    'sniper-l1': (p) => {
        const [z, y] = p.s(0.5, 0.45),
            o = [];
        for (let i = 0; i <= 14; i++) {
            const a = 0.55 + (i * (2 * Math.PI - 1.1)) / 14;
            o.push([z + Math.cos(a) * 0.095, y + Math.sin(a) * 0.095]);
        }
        for (let i = 14; i >= 0; i--) {
            const a = 0.55 + (i * (2 * Math.PI - 1.1)) / 14;
            o.push([z + 0.022 + Math.cos(a) * 0.066, y + Math.sin(a) * 0.066]);
        }
        p.ex(o, 0.022, 0);
        p.S(
            [
                [0, 0.5],
                [0, 1],
                [0.35, 0.96],
                [0.35, 0.6],
            ],
            1,
            1
        );
        p.ball(0, y, z + 0.02, 0.036, '*#ff3a2a');
        p.B(
            [
                [0, 1.25],
                [0.45, 1.1],
                [0.5, 1.5],
                [0.58, 1.1],
                [1, 1.3],
            ],
            1,
            8
        );
        p.ex(
            WSF_P.moon().map(([a, b]) => [0.3 + a * 0.05, -0.02 + b * 0.05]),
            0.005,
            '*#ff3a2a',
            0.032
        );
        p.row([0.42, -0.04], [0.2, -0.055], 4, -0.045, 0.03, 0, 0.012);
    },
    'sniper-l2': (p) => {
        p.S('wing', 0, 0.8);
        for (let i = 0; i < 4; i++)
            p.ex(
                [
                    [0.38 - i * 0.075, -0.005],
                    [0.26 - i * 0.075, 0.045],
                    [0.09 - i * 0.075, 0.07],
                    [0.17 - i * 0.075, 0.03],
                    [0.26 - i * 0.075, -0.015],
                ],
                0.004,
                i % 2 ? 1 : 0,
                0.026,
                0.95 - i * 0.08
            );
        p.B(
            [
                [0, 1.3],
                [0.8, 1.05],
                [1, 1.3],
            ],
            0,
            7
        );
        p.ex(
            [
                [0.7, 0.045],
                [0.8, 0.03],
                [0.86, -0.005],
                [0.8, -0.012],
                [0.7, -0.03],
                [0.64, 0],
            ],
            0.035,
            1
        ).ball(0.03, 0.016, 0.72, 0.009, '*#ff2a1a');
    },
    'sniper-m1': (p) => {
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.4, 1.16],
                [1, 1.1],
                [1.35, 1.4],
                [1.2, 0.8],
                [1.3, 0.3],
                [0.9, 0.4],
                [0.7, -0.05],
                [0.4, 0.2],
            ],
            0,
            0.7
        );
        p.B(
            [
                [0, 1.2],
                [0.25, 1.45],
                [0.5, 1.15],
                [0.75, 1.45],
                [1, 1.1],
            ],
            0,
            9
        );
        const L = [];
        for (let i = 0; i <= 30; i++) {
            const a = i * 0.72;
            L.push([Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.38 + i * 0.0125]);
        }
        for (let i = 0; i < 30; i++) {
            const [a, b] = [L[i], L[i + 1]];
            WSF_ONE(p, a, b, 0.004, i % 3 ? '*#8a7aff' : '*#ffffff');
        }
        p.ball(0.045, -0.025, 0.28, 0.015, '*#ffe6a0', 1, 1, 0.6)
            .ball(0.04, -0.05, 0.2, 0.01, '*#8ad0ff', 1, 1, 0.6)
            .ball(0.036, -0.01, 0.36, 0.008, '*#ffffff', 1, 1, 0.6);
    },
    'sniper-m2': (p) => {
        p.ex(
            [
                [-0.19, 0.012],
                [-0.39, 0.06],
                [-0.55, 0.01],
                [-0.62, -0.12],
                [-0.52, -0.05],
                [-0.4, -0.03],
                [-0.2, -0.05],
            ].map(([z, y]) => [z * 0.8 - 0.03, y]),
            0.014,
            1
        );
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.5, 0.96],
                [0.9, 0.5],
                [0.7, 0.1],
                [0.3, 0.1],
            ],
            0,
            0.9
        );
        p.B(
            [
                [0, 1.3],
                [0.3, 1.05],
                [0.9, 1.05],
                [1, 1.35],
            ],
            1,
            6
        );
        p.ex(
            [
                [0.42, -0.02],
                [0.3, -0.045],
                [0.24, -0.14],
                [0.2, -0.2],
                [0.19, -0.12],
                [0.2, -0.06],
                [0.28, -0.02],
            ].map(([z, y]) => [z + 0.2, y]),
            0.006,
            0,
            0.02,
            -0.35
        );
        p.ball(0.034, -0.02, 0.3, 0.022, '#f4f0fa', 1.1, 0.9, 0.5)
            .ball(0.045, -0.018, 0.307, 0.006, '*#b48cff')
            .ball(0.045, -0.018, 0.292, 0.006, '*#b48cff');
        p.row([0.85, 0.02], [0.66, 0.02], 4, 0.035, 0.03, 0, 0.008, 0.012, 0.5);
    },

    // ショットガン
    'shotgun-c1': (p) => {
        p.S('box', 0, 1);
        p.tb(
            [
                [0, 0.42, -0.14],
                [0, 0.48, -0.19],
                [0, 0.48, -0.41],
                [0, 0.42, -0.46],
            ],
            0.022,
            0.022,
            2,
            6
        );
        p.S(
            [
                [0.42, 0.7],
                [0.42, 0.88],
                [0.62, 0.88],
                [0.62, 0.7],
            ],
            '#c8ccd2',
            1.25
        );
        p.B(
            [
                [0, 1],
                [0.12, 1],
                [0.14, 0.95],
                [0.86, 0.95],
                [0.88, 1.02],
                [1, 1.02],
            ],
            0,
            6
        );
        p.ex(
            [
                [2.0, 0.02],
                [2.6, 0.02],
                [2.72, 0.12],
                [2.66, 0.14],
                [2.56, 0.08],
                [2.0, 0.08],
            ],
            0.03,
            '#c8ccd2',
            0.2
        );
    },
    'shotgun-c2': (p) => {
        const [z, y] = p.s(0.5, 0.5);
        p.sl(
            0.2,
            [
                [-0.04, 0.15],
                [-0.3, 0.2],
                [-0.62, 0.2],
            ],
            0,
            9
        ).sl(
            0.2,
            [
                [-0.62, 0.2],
                [-0.64, 0.17],
                [-0.645, 0],
            ],
            '#e8c48c',
            9
        );
        p.tb(
            [
                [0.1, 0.25, -0.3],
                [0.3, 0.38, -0.38],
            ],
            0.05,
            0.035,
            0,
            6
        );
        p.sl(
            0.32,
            [
                [1.95, 0.24],
                [2.2, 0.22],
                [2.6, 0.24],
                [2.9, 0.22],
            ],
            0,
            9,
            0,
            0.16
        )
            .tb(
                [
                    [0.18, 0.22, 2.3],
                    [0.34, 0.12, 2.4],
                ],
                0.05,
                0.035,
                0,
                6
            )
            .tb(
                [
                    [0.34, 0.12, 2.4],
                    [0.42, 0.14, 2.42],
                ],
                0.07,
                0.01,
                '#6cae3c',
                5
            );
    },
    'shotgun-r1': (p) => {
        p.S(
            [
                [0, 0.2],
                [0, 1],
                [0.4, 0.9],
                [0.7, 0.95],
                [1, 1.12],
                [1.3, 1.0],
                [1.24, 0.78],
                [1.1, 0.84],
                [1.1, 0.7],
                [0.9, 0.4],
                [1.1, 0],
                [0.5, 0.05],
            ],
            0
        );
        p.B(
            [
                [0, 0.95],
                [0.2, 1.05],
                [0.36, 0.92],
                [0.56, 1.05],
                [0.74, 0.92],
                [0.92, 1.05],
                [1, 0.9],
            ],
            0,
            9
        );
        p.ex(
            [
                [2.95, 0.2],
                [2.6, 0.02],
                [2.2, -0.14],
                [2.3, 0],
                [2.0, -0.04],
                [2.14, 0.1],
            ],
            0.02,
            '#eaf8ff',
            0.12,
            -0.4
        );
        p.row([1.1, 0.52], [0.1, 0.52], 5, 0.16, 0.16, '#eaf8ff', 0.014, 0.17, 1.1);
        p.ball(0.26, 0.5, 2.5, 0.04, '#eaf8ff').ball(0.3, 0.3, 2.3, 0.03, '#eaf8ff');
    },
    'shotgun-r2': (p) => {
        p.S('tail', 0, 0.78);
        p.ex(
            [
                [1.94, 0.1],
                [2.3, 0],
                [2.85, 0.04],
                [2.96, 0.2],
                [2.94, 0.28],
                [1.94, 0.24],
            ],
            0.2,
            '#e6f2fb'
        ).ex(
            [
                [1.94, 0.24],
                [2.94, 0.28],
                [2.94, 0.44],
                [2.8, 0.54],
                [1.94, 0.55],
            ],
            0.22,
            0
        );
        p.ball(0.215, 0.33, 2.6, 0.04, '#0a1830', 1, 1, 0.6);
        p.ex(
            [
                [1.9, 0.12],
                [1.5, -0.12],
                [1.3, -0.1],
                [1.7, 0.1],
            ].map(([z, y]) => [z + 0.5, y]),
            0.025,
            1,
            0.2,
            -0.7
        );
        p.ex(
            [
                [0.5, 0.58],
                [0.3, 0.6],
                [0.1, 0.58],
            ],
            0.03,
            1
        );
    },
    'shotgun-l1': (p) => {
        p.S('box', 0, 1.1).S(
            [
                [0.3, 0.3],
                [0.3, 0.7],
                [0.8, 0.7],
                [0.8, 0.3],
            ],
            '*#ff6a1c',
            1.18
        );
        for (let i = 0; i < 4; i++)
            p.S(
                [
                    [0.36 + i * 0.12, 0.28],
                    [0.36 + i * 0.12, 0.72],
                    [0.4 + i * 0.12, 0.72],
                    [0.4 + i * 0.12, 0.28],
                ],
                2,
                1.25
            );
        p.tb(
            [
                [0.1, 0.35, -0.3],
                [0.2, 0.46, -0.38],
                [0.2, 0.56, -0.46],
            ],
            0.05,
            0.06,
            2,
            8
        );
        p.B(
            [
                [0, 1.05],
                [0.1, 1.05],
                [0.12, 0.96],
                [0.4, 0.96],
                [0.42, 1.06],
                [0.52, 1.06],
                [0.54, 0.96],
                [0.84, 0.96],
                [0.86, 1.1],
                [1, 1.1],
            ],
            0,
            8
        );
        p.ex(
            [
                [2.2, 0.18],
                [2.75, 0.18],
                [2.75, 0.34],
                [2.2, 0.34],
            ],
            0.02,
            '*#ff8a1c',
            0.215
        );
        p.tb(
            [
                [0.12, 0.08, 2.0],
                [0.12, -0.02, 2.3],
                [0.12, 0.06, 2.8],
            ],
            0.035,
            0.035,
            '#a8643a',
            7
        );
    },
    'shotgun-l2': (p) => {
        p.S(
            [
                [0, 0.2],
                [0, 1],
                [0.5, 0.9],
                [0.9, 1.12],
                [1.2, 1.14],
                [1.4, 0.98],
                [1.1, 0.95],
                [1.24, 0.6],
                [0.95, 0.5],
                [1, 0],
                [0.5, 0.1],
            ],
            0,
            0.8
        );
        p.ex(
            [
                [1.94, 0.34],
                [2.9, 0.34],
                [2.98, 0.42],
                [2.84, 0.5],
                [2.5, 0.51],
                [2.3, 0.54],
                [1.94, 0.53],
            ],
            0.27,
            '#d8201e'
        ).ex(
            [
                [1.94, 0.24],
                [2.84, 0.2],
                [2.94, 0.28],
                [2.9, 0.12],
                [2.5, 0.02],
                [1.94, 0.06],
            ],
            0.24,
            '#d8201e'
        );
        p.row([2.3, 0.33], [2.92, 0.33], 6, -0.09, 0, '#ffe08a', 0.02, 0.24).row(
            [2.3, 0.22],
            [2.88, 0.21],
            6,
            0.07,
            0,
            '#ffe08a',
            0.02,
            0.21
        );
        p.ball(0.25, 0.46, 2.36, 0.1, '#fff6dc')
            .ball(0.3, 0.46, 2.39, 0.05, '#140808')
            .ball(0.2, 0.44, 2.92, 0.06, '#ffd24a');
        for (let i = 0; i < 5; i++)
            p.tb(
                [
                    [0.24, 0.5 - i * 0.1, 1.98],
                    [0.4 - i * 0.02, 0.5 - i * 0.14, 1.86],
                    [0.42 - i * 0.03, 0.44 - i * 0.15, 1.66],
                ],
                0.06,
                0.01,
                i % 2 ? '#ffffff' : 0,
                5
            );
    },
    'shotgun-m1': (p) => {
        p.S('cloud', 0, 1.02);
        p.S(
            [
                [0.3, 0.1],
                [0.5, -0.5],
                [0.42, -0.48],
                [0.7, -1.1],
                [0.62, -0.4],
                [0.72, -0.44],
                [0.6, 0.1],
            ],
            '*#c8a0ff',
            0.25
        );
        p.B(
            [
                [0, 0.9],
                [0.5, 0.95],
                [1, 0.9],
            ],
            1,
            8
        );
        for (const [x, y, z, r] of [
            [0.2, 0.36, 2.1, 0.13],
            [0.22, 0.24, 2.32, 0.12],
            [0.2, 0.38, 2.52, 0.11],
            [0.19, 0.26, 2.72, 0.1],
            [0.2, 0.44, 0.06, 0.1],
        ])
            p.ball(x, y, z, r, 0, 0.85, 1.2);
        p.ex(
            [
                [2.3, 0.1],
                [2.5, -0.06],
                [2.42, -0.06],
                [2.62, -0.3],
                [2.38, -0.02],
                [2.46, -0.02],
                [2.2, 0.1],
            ],
            0.02,
            '*#e8d0ff',
            0.1
        ).ex(
            [
                [2.6, 0.12],
                [2.76, 0],
                [2.7, 0],
                [2.84, -0.16],
                [2.66, 0.03],
                [2.72, 0.03],
                [2.52, 0.12],
            ],
            0.02,
            '*#e8d0ff',
            0.08
        );
    },
    'shotgun-m2': (p) => {
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.2, 1],
                [0.2, 1.1],
                [0.45, 1.1],
                [0.45, 1],
                [0.6, 1],
                [0.6, 1.1],
                [0.85, 1.1],
                [0.85, 1],
                [1.05, 1],
                [1.05, 0],
                [0.7, 0],
            ],
            0,
            1
        );
        p.ex(
            [
                [1.94, 0],
                [2.4, 0],
                [2.4, 0.57],
                [1.94, 0.57],
            ],
            0.25,
            0,
            0,
            0,
            0.95
        ).ex(
            [
                [2.4, 0.06],
                [2.92, 0.06],
                [2.92, 0.55],
                [2.4, 0.55],
            ],
            0.2,
            0,
            0,
            0,
            0.95
        );
        p.row([2.36, 0.04], [1.98, 0.04], 4, -0.12, 0, '#b8a0e0', 0.03, 0.2);
        p.ex(
            [
                [2.02, 0.08],
                [2.32, 0.08],
                [2.32, 0.38],
                [2.17, 0.5],
                [2.02, 0.38],
            ],
            0.012,
            '*#a060ff',
            0.255
        );
        for (let i = 0; i < 3; i++) p.box(0.27, 0.27, 2.09 + i * 0.08, 0.01, 0.2, 0.012, 2);
        WSF_OF.horns(p, 0.22, 0.3, 2.1, 0.06, '#b8a0e0', 1);
    },

    // RPG(弾頭は部品ごと替わる)
    'rpg-c1': (p) => {
        p.sl(
            0.5,
            [
                [-0.3, 0.19],
                [-0.45, 0.21],
                [-0.7, 0.3],
            ],
            1,
            8,
            0,
            0.17
        );
        p.N('nw').sl(
            0.5,
            [
                [2.3, 0.2],
                [2.5, 0.38],
                [2.8, 0.44],
                [3.3, 0.38],
                [4.2, 0.2],
                [4.9, 0.05],
                [5.04, 0],
            ],
            0,
            9
        );
        for (const [y, x, a] of [
            [0.85, 0, 0],
            [0.7, 0.3, 0],
            [0.34, 0.28, 0],
            [0.16, 0, 0],
        ])
            p.tb(
                [
                    [x * 0.4, 0.5 + (y - 0.5) * 0.5, 2.62],
                    [x, y, 2.4],
                    [x * 1.7, 0.5 + (y - 0.5) * 1.7, 2.05],
                ],
                0.07,
                0.01,
                '#5cae3c',
                5
            );
        p.N();
    },
    'rpg-c2': (p) => {
        p.sl(
            0.5,
            [
                [-0.3, 0.2],
                [-0.4, 0.2],
                [-0.42, 0.28],
                [-0.56, 0.28],
                [-0.58, 0.22],
                [-0.7, 0.22],
            ],
            '#c9a13a',
            10,
            0,
            0.17
        );
        p.N('nw')
            .sl(
                0.5,
                [
                    [2.34, 0.28],
                    [2.5, 0.28],
                    [2.52, 0.36],
                    [3.7, 0.36],
                    [3.72, 0.48],
                    [4.1, 0.48],
                    [4.12, 0.36],
                    [4.5, 0.36],
                    [4.9, 0.14],
                    [5.02, 0],
                ],
                0,
                10
            )
            .sl(
                0.5,
                [
                    [2.7, 0.42],
                    [2.9, 0.42],
                ],
                '#c9a13a',
                10,
                0,
                0.34
            );
        p.tb(
            [
                [0, 0.85, 3.1],
                [0, 1.02, 3.1],
            ],
            0.06,
            0.06,
            2,
            7
        ).ex(
            WSF_P.gear(6).map(([a, b]) => [3.1 + a * 0.2, 1.05 + b * 0.05]),
            0.18,
            '#e0362c'
        );
        p.N().tb(
            [
                [0.18, 0.5, 0.7],
                [0.36, 0.5, 0.8],
                [0.36, 0.5, 1.2],
                [0.18, 0.5, 1.3],
            ],
            0.06,
            0.06,
            '#c9a13a',
            7
        );
    },
    'rpg-r1': (p) => {
        p.sl(
            0.5,
            [
                [-0.3, 0.2],
                [-0.5, 0.26],
                [-0.72, 0.34],
            ],
            0,
            6,
            0,
            0.17
        );
        p.N('nw').sl(
            0.5,
            [
                [2.3, 0.2],
                [2.7, 0.46],
                [3.2, 0.36],
                [3.6, 0.44],
                [4.2, 0.26],
                [5.04, 0],
            ],
            0,
            6
        );
        WSF_OF.shards(
            p,
            [
                [0.2, 0.7, 2.8, 0.28, 0.3, -0.3],
                [0.24, 0.4, 3.1, 0.34, -0.12, -0.34],
                [0.2, 0.66, 3.6, 0.2, 0.24, -0.24],
                [0, 0.76, 3.0, 0, 0.3, -0.34],
                [0, 0.2, 3.3, 0, -0.26, -0.3],
            ],
            0.14,
            '#e2f6ff'
        );
        p.N();
        WSF_OF.shards(
            p,
            [
                [0.16, 0.5, 1.2, 0.2, 0.1, -0.24],
                [0.1, 0.36, 0.95, 0.1, -0.2, -0.14],
            ],
            0.08,
            '#bfe6fb'
        );
    },
    'rpg-r2': (p) => {
        p.sl(
            0.5,
            [
                [-0.3, 0.19],
                [-0.72, 0.26],
            ],
            1,
            8,
            0,
            0.17
        );
        p.N('nw')
            .sl(
                0.5,
                [
                    [2.34, 0.3],
                    [2.4, 0.36],
                    [4.2, 0.36],
                    [4.22, 0.46],
                    [5.04, 0],
                ],
                0,
                10
            )
            .sl(
                0.5,
                [
                    [2.9, 0.37],
                    [3.1, 0.37],
                ],
                '#ffd23a',
                10,
                0,
                0.35
            )
            .sl(
                0.5,
                [
                    [3.5, 0.37],
                    [3.7, 0.37],
                ],
                '#ff6fa8',
                10,
                0,
                0.35
            );
        for (const a of [0.78, 2.36, 3.93, 5.5]) {
            const c = Math.cos(a),
                s = Math.sin(a);
            if (c > 0)
                p.ex(
                    [
                        [2.9, 0],
                        [2.36, 0],
                        [2.1, 0.3],
                        [2.3, 0.3],
                    ].map(([z, h]) => [z, 0.5 + (s > 0 ? 1 : -1) * (0.26 + h)]),
                    0.02,
                    '#ff5a4a',
                    0.24,
                    s > 0 ? 0.6 : 0
                );
        }
        p.N()
            .tb(
                [
                    [0.17, 0.62, 1.3],
                    [0.26, 0.72, 0.9],
                    [0.2, 0.6, 0.5],
                ],
                0.02,
                0.02,
                '#f2e0b0',
                5
            )
            .ball(0.19, 0.59, 0.48, 0.05, '*#ffd23a');
    },
    'rpg-l1': (p) => {
        p.sl(
            0.5,
            [
                [-0.3, 0.2],
                [-0.5, 0.24],
                [-0.74, 0.36],
            ],
            0,
            7,
            0,
            0.17
        );
        p.N('nw')
            .sl(
                0.5,
                [
                    [2.3, 0.22],
                    [2.6, 0.48],
                    [3.3, 0.42],
                    [4.1, 0.28],
                    [4.7, 0.2],
                    [5.0, 0.22],
                ],
                0,
                7
            )
            .sl(
                0.5,
                [
                    [4.9, 0.17],
                    [5.04, 0.12],
                    [5.045, 0],
                ],
                '*#ff6a1c',
                7
            );
        for (const a of [0.5, 1.6, 2.9, 4.2, 5.4]) {
            const q = (z, r, d = 0) => [Math.cos(a + d) * r, 0.5 + Math.sin(a + d) * r, z];
            for (const [u, v] of [
                [q(4.9, 0.23), q(4.3, 0.28, 0.25)],
                [q(4.3, 0.28, 0.25), q(3.6, 0.39, -0.1)],
                [q(3.6, 0.39, -0.1), q(3.1, 0.45, 0.2)],
            ])
                WSF_ONE(p, u, v, 0.045, '*#ff5a14');
        }
        p.ball(0.34, 0.62, 2.7, 0.16, 0).ball(0.3, 0.3, 2.9, 0.14, 0);
        p.N().ball(0.16, 0.4, 1.1, 0.1, 0).ball(0.14, 0.6, 1.3, 0.09, 0);
    },
    'rpg-l2': (p) => {
        p.sl(
            0.5,
            [
                [-0.3, 0.2],
                [-0.72, 0.3],
            ],
            '#1a0c0a',
            8,
            0,
            0.17
        );
        p.N('nw').sl(
            0.5,
            [
                [2.3, 0.24],
                [2.6, 0.44],
                [3.5, 0.52],
                [4.3, 0.46],
                [4.75, 0.26],
                [4.86, 0],
            ],
            0,
            9
        );
        p.tb(
            [
                [0.18, 0.9, 3.6],
                [0.38, 1.0, 3.74],
                [0.42, 1.14, 3.6],
            ],
            0.11,
            0.01,
            '#ffe6b0',
            7
        );
        p.ball(0.34, 0.72, 4.15, 0.1, '#fff4d0').ball(0.38, 0.73, 4.22, 0.05, '#140404');
        p.ex(
            [
                [3.96, 0.86],
                [4.4, 0.78],
                [4.38, 0.72],
                [3.96, 0.78],
            ],
            0.05,
            '#140404',
            0.3
        );
        p.tb(
            [
                [0.18, 0.34, 4.5],
                [0.22, 0.3, 4.72],
                [0.2, 0.5, 4.86],
            ],
            0.06,
            0.005,
            '#fff8e8',
            6
        ).ball(0, 0.52, 4.84, 0.1, '#a01014');
        for (let i = 0; i < 4; i++)
            p.ball(0.16 + (i % 2) * 0.18, 0.94 - (i % 2) * 0.16, 3.0 + i * 0.16, 0.15, '#140c0a');
        p.N().ex(
            [
                [0.8, 0.26],
                [1.5, 0.26],
                [1.5, 0.74],
                [0.8, 0.74],
            ],
            0.02,
            '#f2b41c',
            0.21
        );
    },
    'rpg-m1': (p) => {
        p.sl(
            0.5,
            [
                [-0.3, 0.2],
                [-0.5, 0.28],
                [-0.72, 0.24],
            ],
            1,
            9,
            0,
            0.17
        );
        p.N('nw').ball(0, 0.5, 4.5, 0.42, 0, 1, 1.25);
        p.ball(0.3, 0.64, 4.6, 0.09, '#1a1460', 1, 1, 0.6).ball(0.34, 0.4, 4.35, 0.07, '#1a1460', 1, 1, 0.6);
        for (let i = 0; i < 7; i++) {
            const a = (i * 2 * Math.PI) / 7 + 0.4,
                c = Math.cos(a),
                s = Math.sin(a),
                k = i % 2;
            WSF_ONE(
                p,
                [c * 0.32, 0.5 + s * 0.32, 4.36],
                [c * (0.44 + k * 0.1), 0.5 + s * (0.44 + k * 0.1), 3.5 - k * 0.3],
                0.13,
                k ? '*#7ad0ff' : 0,
                0.08
            );
            WSF_ONE(
                p,
                [c * (0.44 + k * 0.1), 0.5 + s * (0.44 + k * 0.1), 3.5 - k * 0.3],
                [c * 0.5, 0.5 + s * 0.5, 2.4 + k * 0.4],
                0.08,
                k ? '*#7ad0ff' : 0,
                0.004
            );
        }
        p.sl(
            0.5,
            [
                [2.3, 0.18],
                [4.3, 0.24],
            ],
            1,
            8
        );
        p.N().ex(
            [
                [1.5, 0.6],
                [0.9, 0.8],
                [0.3, 0.86],
                [0.7, 0.66],
                [0.2, 0.6],
            ],
            0.02,
            0,
            0.18,
            0.6
        );
    },
    'rpg-m2': (p) => {
        p.sl(
            0.5,
            [
                [-0.3, 0.2],
                [-0.4, 0.3],
                [-0.5, 0.2],
                [-0.6, 0.32],
                [-0.72, 0.22],
            ],
            '#d9b45a',
            10,
            0,
            0.17
        );
        p.N('nw').sl(
            0.5,
            [
                [2.3, 0.22],
                [2.5, 0.4],
                [3.1, 0.44],
                [3.14, 0.52],
                [3.9, 0.52],
                [3.94, 0.44],
                [4.3, 0.3],
                [5.04, 0],
            ],
            0,
            12
        );
        p.ex(
            WSF_P.disc(18).map(([a, b]) => [3.52 + a * 0.44, 0.5 + b * 0.44]),
            0.03,
            '#d9b45a',
            0.5
        )
            .ex(
                WSF_P.disc(18).map(([a, b]) => [3.52 + a * 0.37, 0.5 + b * 0.37]),
                0.012,
                '*#b890ff',
                0.54
            )
            .ex(
                [
                    [3.5, 0.5],
                    [3.54, 0.5],
                    [3.54, 0.8],
                    [3.52, 0.84],
                    [3.5, 0.8],
                ],
                0.012,
                '#1c0c34',
                0.56
            )
            .ex(
                [
                    [3.5, 0.48],
                    [3.5, 0.53],
                    [3.34, 0.66],
                    [3.32, 0.64],
                ],
                0.012,
                '#1c0c34',
                0.56
            );
        p.row([3.0, 0.9], [2.4, 0.84], 3, 0.24, 0.1, '#d9b45a', 0.02).row(
            [3.0, 0.1],
            [2.4, 0.16],
            3,
            -0.24,
            0.1,
            '#d9b45a',
            0.02
        );
        p.N();
        WSF_OF.gear(p, 1.05, 0.5, 0.26, 0.21, 0.03, '#d9b45a', 10);
    },

    // クロスボウ
    'crossbow-c1': (p) => {
        WSF_OF.bow(p, 0.13, 0, '#8cc63f', (p, q, n, i, c) => {
            p.ball(q[0], q[1], q[2], 0.15 - i * 0.006, 1, 1, 0.5, 0.5);
            if (i % 3 === 1) p.tb([q, [q[0] + n[0] * 0.3, q[1] + 0.16, q[2] + n[1] * 0.3]], 0.05, 0.002, c, 4);
        });
        for (const [x, y] of [
            [0.09, 0.5],
            [0.09, 0.32],
        ])
            p.sl(
                y,
                [
                    [0.02, 0.1],
                    [-0.2, 0.09],
                    [-0.22, 0.12],
                    [-0.26, 0.12],
                    [-0.28, 0.09],
                    [-0.56, 0.1],
                ],
                0,
                8,
                x
            );
        for (const x of [0.16])
            p.sl(
                0.28,
                [
                    [0.66, 0.1],
                    [0.98, 0.09],
                    [1, 0.12],
                    [1.04, 0.12],
                    [1.06, 0.09],
                    [1.4, 0.09],
                    [1.42, 0.12],
                    [1.46, 0.12],
                    [1.48, 0.1],
                    [1.8, 0.1],
                ],
                0,
                8,
                x
            );
        p.ex(
            [
                [2.0, 0.6],
                [1.7, 0.78],
                [1.3, 0.84],
                [1.6, 0.66],
            ],
            0.016,
            '#8cc63f',
            0.26,
            0.9
        ).ex(
            [
                [1.5, 0.3],
                [1.2, 0.14],
                [0.9, 0.1],
                [1.2, 0.26],
            ],
            0.016,
            '#8cc63f',
            0.24,
            -0.5
        );
    },
    'crossbow-c2': (p) => {
        WSF_OF.bow(p, 0.1, 1, '#c8ccd2', (p, q, n, i, c) => {
            if (i % 2)
                p.box(q[0] + n[0] * 0.07, q[1], q[2] + n[1] * 0.07, 0.15, 0.13, 0.15, i % 4 === 1 ? 0 : '#8a5a30');
            else p.ball(q[0] + n[0] * 0.12, q[1], q[2] + n[1] * 0.12, 0.05, c);
        });
        p.S('wood', 0, 0.9);
        p.box(0, 0.22, 1.2, 0.17, 0.07, 0.56, 0);
        for (const z of [0.72, 1.1, 1.5])
            p.box(0.19, 0.24, z, 0.02, 0.09, 0.07, '#8a5a30').ball(0.22, 0.24, z, 0.03, '#c8ccd2');
        p.ex(
            [
                [0.3, 0.36],
                [1.7, 0.36],
                [1.7, 0.46],
                [0.3, 0.46],
            ],
            0.025,
            '#e8c48c',
            0.2
        );
        p.ex(
            [
                [2.2, 0.3],
                [2.5, 0.42],
                [2.5, 0.52],
                [2.2, 0.62],
            ],
            0.1,
            0
        );
    },
    'crossbow-r1': (p) => {
        WSF_OF.bow(p, 0.14, 0, '#dff6ff', (p, q, n, i, c) => {
            const h = [0.3, 0.5, 0.24][i % 3];
            p.tb([q, [q[0] + n[0] * h, q[1] + (i % 2 ? 0.14 : -0.16), q[2] + n[1] * h * 0.5]], 0.1, 0.004, c, 5);
        });
        p.S('shard', 0, 0.8);
        WSF_OF.shards(
            p,
            [
                [0.25, 0.56, 2.1, 0.5, 0.2, -0.24],
                [0.25, 0.5, 1.95, 0.36, -0.14, -0.2],
                [0.16, 0.24, 1.6, 0.2, -0.2, -0.2],
                [0.16, 0.24, 1.2, 0.16, -0.24, -0.16],
                [0.16, 0.24, 0.85, 0.14, -0.16, -0.14],
                [0.14, 0.66, 2.1, 0.14, 0.22, -0.2],
            ],
            0.085,
            '#dff6ff'
        );
        p.ex(
            [
                [2.1, 0.3],
                [2.45, 0.36],
                [2.66, 0.5],
                [2.4, 0.6],
                [2.1, 0.66],
            ],
            0.12,
            0
        );
    },
    'crossbow-r2': (p) => {
        WSF_OF.bow(p, 0.12, 1, '#8cf0c8', (p, q, n, i, c) => {
            p.ball(q[0], q[1], q[2], 0.17 - i * 0.008, i % 2 ? c : '#3cc890', 1, 1, 1);
        });
        {
            const e = WSF_BOW[4];
            p.tb([e, [1.56, 0.66, 1.36], [1.5, 0.84, 1.3], [1.4, 0.8, 1.38]], 0.08, 0.02, '#8cf0c8', 6);
        }
        p.S('cloud', 0, 0.9);
        p.ex(
            WSF_P.disc(14).map(([a, b]) => [0.9 + a * 0.22, 0.4 + b * 0.22]),
            0.03,
            '#8cf0c8',
            0.19
        ).ex(
            WSF_P.disc(8).map(([a, b]) => [0.9 + a * 0.08, 0.4 + b * 0.08]),
            0.03,
            1,
            0.21
        );
        p.tb(
            [
                [0.2, 0.28, 1.9],
                [0.3, 0.2, 1.6],
                [0.26, 0.36, 1.35],
                [0.3, 0.22, 1.15],
            ],
            0.06,
            0.03,
            0,
            7
        );
        p.tb(
            [
                [0.22, 0.5, 2.1],
                [0.34, 0.62, 2.34],
                [0.22, 0.56, 2.52],
            ],
            0.07,
            0.02,
            0,
            7
        );
        p.tb(
            [
                [0.06, 0.1, 2.1],
                [0.06, -0.14, 2.14],
            ],
            0.016,
            0.016,
            '#e0362c',
            5
        ).ball(0.06, -0.16, 2.14, 0.06, '#8cf0c8');
    },
    'crossbow-l1': (p) => {
        WSF_OF.bow(p, 0.11, 0, '#ffb02e', (p, q, n, i, c) => {
            const h = 0.34 + i * 0.045;
            p.tb(
                [
                    q,
                    [q[0] + n[0] * h * 0.6, q[1] - 0.02, q[2] + n[1] * h * 0.3 - 0.08],
                    [q[0] + n[0] * h, q[1] - 0.1, q[2] + n[1] * h * 0.3 - 0.34],
                ],
                0.1,
                0.004,
                i % 2 ? c : '#ff5a1c',
                4
            );
        });
        p.S('wing', 0, 0.6);
        for (let i = 0; i < 4; i++)
            p.ex(
                [
                    [0, 0],
                    [-0.3, 0.2],
                    [-0.85 + i * 0.1, 0.5 - i * 0.06],
                    [-0.5, 0.14],
                    [-0.3, -0.04],
                ].map(([z, y]) => [2.14 - i * 0.14 + z, 0.5 + y]),
                0.014,
                i % 2 ? '#ffb02e' : 0,
                0.28 + i * 0.05,
                1.15 - i * 0.12
            );
        p.ex(
            [
                [2.0, 0.34],
                [2.3, 0.36],
                [2.66, 0.44],
                [2.4, 0.58],
                [2.24, 0.68],
                [2.0, 0.64],
            ],
            0.11,
            0
        )
            .ex(
                [
                    [2.4, 0.57],
                    [2.66, 0.45],
                    [2.4, 0.42],
                ],
                0.06,
                '#ffd24a'
            )
            .ball(0.11, 0.56, 2.3, 0.035, '*#fff0a0');
        p.row([2.26, 0.66], [2.0, 0.7], 3, 0.14, 0.14, '*#ff8a1c', 0.016);
        WSF_OF.flames({ U: 1.5, ex: (...a) => p.ex(a[0], a[1], a[2], 0.1) }, 0.8, 0.26, 3, 0.12, '#ffb02e', 0);
    },
    'crossbow-l2': (p) => {
        WSF_OF.bow(p, 0.1, '#3c5a24', '#8c2c1c', (p, q, n, i, c) => {
            const u = i % 2 ? 1 : -1;
            p.tb([q, [q[0] + n[0] * 0.22, q[1] + u * 0.2, q[2] + n[1] * 0.16]], 0.06, 0.001, c, 4);
            if (i === 4 || i === 7)
                for (let j = 0; j < 5; j++) {
                    const a = j * 1.257;
                    p.ball(
                        q[0] + n[0] * 0.1,
                        q[1] + Math.sin(a) * 0.09,
                        q[2] + n[1] * 0.1 + Math.cos(a) * 0.09,
                        0.08,
                        j % 2 ? '#e8303a' : '#a80c18'
                    );
                }
        });
        p.S('hook', 0, 0.6);
        p.tb(
            [
                [0, 0.3, 0.1],
                [0.1, 0.1, -0.1],
                [0, 0.16, -0.36],
                [0, 0.36, -0.5],
            ],
            0.05,
            0.03,
            1,
            6
        );
        const R = (x, y, z, r) => {
            p.ball(x, y, z, r, '#c8141f', 0.9, 1, 0.7);
            for (let i = 0; i < 5; i++) {
                const a = i * 1.257;
                p.ball(
                    x + r * 0.5,
                    y + Math.sin(a) * r * 0.62,
                    z + Math.cos(a) * r * 0.62,
                    r * 0.5,
                    i % 2 ? '#e8303a' : '#a80c18',
                    1,
                    1,
                    0.5
                );
            }
            p.ball(x + r * 0.8, y, z, r * 0.34, '#ff5a5a', 1, 1, 0.6);
        };
        R(0.2, 0.42, 0.9, 0.15);
        R(0.28, 0.48, 2.1, 0.13);
        p.tb(
            [
                [0.2, 0.3, 2.2],
                [0.3, 0.16, 1.8],
                [0.22, 0.3, 1.4],
                [0.24, 0.3, 1.05],
            ],
            0.035,
            0.03,
            '#3c5a24',
            6
        );
        for (let i = 0; i < 7; i++)
            p.tb(
                [
                    [0.24, 0.26, 2.1 - i * 0.18],
                    [0.36, 0.26 + (i % 2 ? 0.16 : -0.16), 2.04 - i * 0.18],
                ],
                0.03,
                0.001,
                '#6a2a1c',
                4
            );
    },
    'crossbow-m1': (p) => {
        const o = [],
            C = [2.1, 0.5];
        for (let i = 0; i <= 12; i++) {
            const a = -2 + (i * 4) / 12;
            o.push([-0.24 + Math.cos(a) * 0.34, 0.42 + Math.sin(a) * 0.42]);
        }
        for (let i = 12; i >= 0; i--) {
            const a = -2 + (i * 4) / 12;
            o.push([-0.34 + Math.cos(a) * 0.24, 0.42 + Math.sin(a) * 0.34]);
        }
        p.ex(
            o.map(([z, y]) => [-0.48 - z, y]),
            0.07,
            '#ffe9a8'
        );
        p.S(
            [
                [0, 0.5],
                [0, 0.9],
                [0.5, 0.8],
                [0.5, 0.5],
            ],
            0,
            0.8
        );
        {
            const o = [];
            for (let i = 0; i <= 8; i++) {
                const a = 0.15 + i * 0.3;
                o.push([0.3 + Math.sin(a) * 1.36, 0.52 + i * 0.012, 1.12 + Math.cos(a * 0.9) * 1.2]);
            }
            p.tb(o, 0.15, 0.015, '#ffe9a8', 6);
        }
        p.ex(
            WSF_P.moon().map(([a, b]) => [0.95 + a * 0.2, 0.42 + b * 0.2]),
            0.02,
            '*#ffe9a8',
            0.2
        );
        p.ex(
            WSF_P.star(4, 0.3).map(([a, b]) => [1.4 + a * 0.13, 0.36 + b * 0.13]),
            0.02,
            '*#c8b8ff',
            0.2
        );
        p.ball(0, 0.5, 2.5, 0.1, '*#ffe9a8');
    },
    'crossbow-m2': (p) => {
        WSF_OF.bow(p, 0.1, 0, 0, () => 0);
        p.S(
            [
                [0, 0.4],
                [0, 1],
                [0.5, 0.9],
                [0.9, 1.2],
                [1.3, 1.5],
                [1.1, 1],
                [1.4, 0.9],
                [1, 0.7],
                [1.2, 0.1],
                [0.8, 0.36],
                [0.6, -0.1],
                [0.4, 0.4],
            ],
            0,
            0.6
        );
        const B = (a) => p.tb(a, 0.07, 0.012, 0, 6);
        B([
            [0.24, 0.5, 2.1],
            [0.6, 0.66, 2.24],
            [1, 0.7, 2.1],
            [1.4, 0.94, 1.9],
        ]);
        B([
            [0.6, 0.66, 2.24],
            [0.7, 0.86, 2.3],
            [0.9, 1, 2.2],
        ]);
        B([
            [1, 0.7, 2.1],
            [1.2, 0.62, 2.16],
            [1.5, 0.66, 2],
        ]);
        for (const [x, y, z] of [
            [1.4, 0.96, 1.9],
            [0.9, 1.02, 2.2],
            [1.5, 0.67, 2],
            [0.66, 0.78, 2.28],
        ])
            p.ball(x, y, z, 0.07, '*#9affd8', 1.3);
        p.tb(
            [
                [0.14, 0.26, 1.9],
                [0.24, 0.16, 1.5],
                [0.18, 0.28, 1.1],
                [0.2, 0.2, 0.7],
            ],
            0.07,
            0.03,
            0,
            6
        );
        p.ball(0.2, 0.44, 0.95, 0.09, '*#9affd8', 1.2, 1, 0.5);
        p.ex(
            [
                [1.3, 0.16],
                [1, -0.02],
                [0.8, 0.1],
            ],
            0.016,
            '#7ad8b0',
            0.18,
            -0.5
        );
    },

    // グレネードランチャー(回る胴が主役)
    'launcher-c1': (p) => {
        p.S('leaf', 1, 0.8);
        p.N('nc').sl(
            0.075,
            [
                [0.04, 0.128],
                [0.08, 0.15],
                [0.135, 0.157],
                [0.19, 0.15],
                [0.232, 0.128],
            ],
            0,
            12,
            0,
            0.11
        );
        p.N('nb').tb(
            [
                [0, 0.17, 0.3],
                [0, 0.198, 0.34],
                [0.03, 0.2, 0.37],
            ],
            0.012,
            0.008,
            '#6a9a34',
            6
        );
        p.sl(
            0.105,
            [
                [0.41, 0.056],
                [0.5, 0.062],
                [0.61, 0.056],
            ],
            '#6a9a34',
            8,
            0,
            0.042
        ).ex(
            [
                [0.34, 0.17],
                [0.42, 0.2],
                [0.5, 0.19],
                [0.42, 0.165],
            ],
            0.005,
            '#8cc63f',
            0.03,
            1
        );
    },
    'launcher-c2': (p) => {
        p.S('hook', 2);
        p.N('nc').sl(
            0.075,
            [
                [0.036, 0.145],
                [0.05, 0.145],
                [0.052, 0.135],
                [0.215, 0.135],
                [0.217, 0.145],
                [0.233, 0.145],
            ],
            0,
            14,
            0,
            0.11
        );
        p.N('nb').tb(
            [
                [0, 0.17, 0.24],
                [0, 0.205, 0.3],
                [0, 0.17, 0.38],
            ],
            0.006,
            0.006,
            '#c8ccd2',
            6
        );
        p.sl(
            0.105,
            [
                [0.41, 0.056],
                [0.52, 0.056],
                [0.525, 0.068],
                [0.612, 0.068],
            ],
            '#e8433f',
            8,
            0,
            0.042
        );
        for (const [x, y, z, r, c] of [
            [0.09, 0.05, 0.3, 0.025, '#2f7de0'],
            [0.085, 0.02, 0.34, 0.016, '#2f7de0'],
            [0.09, 0.14, 0.34, 0.022, '#f0b429'],
        ])
            p.ball(x, y, z, r, c, 1.3, 1, 0.4);
    },
    'launcher-r1': (p) => {
        p.S('tech', 1, 0.9);
        p.N('nc').sl(
            0.075,
            [
                [0.036, 0.125],
                [0.05, 0.145],
                [0.1, 0.138],
                [0.18, 0.138],
                [0.22, 0.145],
                [0.233, 0.125],
            ],
            0,
            10,
            0,
            0.11
        );
        p.N('nb').sl(
            0.105,
            [
                [0.41, 0.052],
                [0.47, 0.075],
                [0.53, 0.05],
                [0.56, 0.05],
                [0.565, 0.062],
                [0.612, 0.062],
            ],
            '#9af0ec',
            10,
            0,
            0.042
        );
        p.tb(
            [
                [0.03, 0.19, 0.3],
                [0.05, 0.25, 0.28],
            ],
            0.007,
            0.007,
            '#ffffff',
            6
        ).tb(
            [
                [0.05, 0.25, 0.28],
                [0.08, 0.255, 0.28],
            ],
            0.007,
            0.007,
            '#ff5a7a',
            6
        );
        for (const [x, y, z, r] of [
            [0.095, 0.08, 0.32, 0.016],
            [0.095, 0.12, 0.35, 0.012],
            [0.09, 0.05, 0.37, 0.01],
            [0.06, 0.15, 0.45, 0.012],
        ])
            p.ball(x, y, z, r, '#e8ffff');
    },
    'launcher-r2': (p) => {
        p.S('cloud', 0, 1.1);
        p.N('nc').ball(0, 0.075, 0.135, 0.158, '#ef5a78', 1, 0.8);
        p.N('nb').ball(0.07, 0.15, 0.27, 0.03, '#ffffff').ball(0.088, 0.153, 0.282, 0.014, '#1a0c14');
        for (const [x, y, a, b] of [
            [0.06, 0.02, -0.05, 0.1],
            [0.1, 0.08, 0.02, 0.07],
            [0.07, 0.15, 0.06, 0.05],
            [0.02, 0, -0.09, 0.02],
        ]) {
            p.tb(
                [
                    [x, y, 0.3],
                    [x + b, y + a * 0.6, 0.38],
                    [x + b * 0.9, y + a, 0.47],
                    [x + b * 1.2, y + a + 0.03, 0.52],
                ],
                0.022,
                0.006,
                '#ef5a78',
                6
            );
            p.ball(x + b, y + a * 0.6 - 0.014, 0.39, 0.008, '#ffd8e0');
        }
        p.sl(
            0.105,
            [
                [0.41, 0.06],
                [0.56, 0.05],
                [0.58, 0.066],
                [0.612, 0.066],
            ],
            '#ef5a78',
            9,
            0,
            0.042
        );
    },
    'launcher-l1': (p) => {
        p.S('wood', 1, 0.9);
        p.N('nc')
            .sl(
                0.075,
                [
                    [0.036, 0.13],
                    [0.05, 0.142],
                    [0.22, 0.142],
                    [0.233, 0.13],
                ],
                0,
                12,
                0,
                0.11
            )
            .sl(
                0.075,
                [
                    [0.09, 0.15],
                    [0.11, 0.15],
                ],
                '#f7e6cc',
                12,
                0,
                0.13
            )
            .sl(
                0.075,
                [
                    [0.16, 0.15],
                    [0.18, 0.15],
                ],
                '#f7e6cc',
                12,
                0,
                0.13
            );
        p.N('nb');
        for (const [x, y] of [
            [0.06, 0.06],
            [0.06, 0.15],
        ]) {
            p.sl(
                y,
                [
                    [0.27, 0.022],
                    [0.5, 0.022],
                ],
                y > 0.1 ? '#ffd23a' : '#d8201e',
                8,
                x + 0.03
            );
            p.sl(
                y,
                [
                    [0.5, 0.03],
                    [0.58, 0],
                ],
                '#f7e6cc',
                8,
                x + 0.03
            );
        }
        p.sl(
            0.105,
            [
                [0.41, 0.056],
                [0.55, 0.056],
                [0.612, 0.078],
            ],
            '#d8201e',
            10,
            0,
            0.042
        );
        p.ex(
            WSF_P.star(8, 0.4).map(([a, b]) => [0.33 + a * 0.06, 0.02 + b * 0.06]),
            0.004,
            '*#ffd23a',
            0.07
        );
    },
    'launcher-l2': (p) => {
        p.S('box', '#a8201c', 1);
        p.N('nc').ball(0, 0.075, 0.135, 0.162, '#d8201e', 1, 0.78);
        p.N('nb')
            .ex(
                WSF_P.disc(14).map(([a, b]) => [0.31 + a * 0.075, 0.1 + b * 0.085]),
                0.008,
                '#f7e6cc',
                0.092
            )
            .ball(0.105, 0.125, 0.335, 0.02, '#ffffff', 1, 1, 0.4)
            .ball(0.113, 0.125, 0.337, 0.011, '#140808', 1, 1, 0.4);
        p.ex(
            [
                [0.27, 0.16],
                [0.36, 0.175],
                [0.37, 0.16],
                [0.28, 0.145],
            ],
            0.006,
            '#140808',
            0.108
        ).ex(
            [
                [0.29, 0.07],
                [0.35, 0.06],
                [0.34, 0.045],
                [0.29, 0.055],
            ],
            0.006,
            '#a8201c',
            0.104
        );
        p.sl(
            0.105,
            [
                [0.41, 0.06],
                [0.43, 0.066],
                [0.59, 0.06],
                [0.612, 0.05],
            ],
            '#d8a83a',
            10,
            0,
            0.042
        );
    },
    'launcher-m1': (p) => {
        p.S('shard', 0, 0.9);
        p.N('nc').ball(0, 0.075, 0.135, 0.156, '#c8864a', 1, 0.82);
        p.N('nc');
        {
            const o = [];
            for (let i = 0; i < 18; i++) {
                const a = (i * Math.PI) / 9,
                    b = ((i + 1) * Math.PI) / 9;
                WSF_ONE(
                    p,
                    [Math.cos(a) * 0.215, 0.075 + Math.sin(a) * 0.05, 0.135 + Math.sin(a) * 0.19],
                    [Math.cos(b) * 0.215, 0.075 + Math.sin(b) * 0.05, 0.135 + Math.sin(b) * 0.19],
                    0.009,
                    '*#e8c8ff'
                );
            }
        }
        p.N('nb').ball(0.11, 0.17, 0.36, 0.026, '#8cf0d8').ball(0.1, 0.03, 0.42, 0.018, '#ffd9a0');
        p.sl(
            0.105,
            [
                [0.41, 0.06],
                [0.46, 0.08],
                [0.5, 0.055],
                [0.58, 0.055],
                [0.612, 0.075],
            ],
            0,
            10,
            0,
            0.042
        );
        WSF_OF.band(p, 0.105, 0.535, 0.066, 0.012, '*#b08aff');
    },
    'launcher-m2': (p) => {
        p.S(
            [
                [0, 0.5],
                [0, 1],
                [0.6, 1],
                [0.6, 1.4],
                [1.2, 1.1],
                [0.72, 0.9],
                [1.05, 0.9],
                [1.05, 0],
                [0.6, 0.3],
            ],
            0,
            0.9
        );
        p.N('nc').ex(
            [
                [0.035, -0.065],
                [0.235, -0.065],
                [0.235, 0.215],
                [0.035, 0.215],
            ],
            0.14,
            0,
            0,
            0,
            0.95
        );
        p.ex(
            WSF_P.star().map(([a, b]) => [0.135 + a * 0.07, 0.075 + b * 0.07]),
            0.006,
            '*#ffe14a',
            0.144
        );
        p.N('nb');
        const c = ['#ffe14a', '#c8ccd2'];
        for (let i = 0; i < 7; i++)
            p.sl(
                0.105,
                [
                    [0.41 + i * 0.027, 0.06],
                    [0.422 + i * 0.027, 0.068],
                    [0.434 + i * 0.027, 0.06],
                ],
                c[i % 2],
                9,
                0,
                0.045
            );
        p.ball(0.09, 0.14, 0.3, 0.03, '#ffe14a')
            .ball(0.112, 0.148, 0.31, 0.01, '#1c0a40')
            .ball(0.1, 0.11, 0.33, 0.012, '#ff3a6a');
        p.tb(
            [
                [0.05, 0.17, 0.28],
                [0.09, 0.23, 0.26],
                [0.13, 0.2, 0.25],
            ],
            0.022,
            0.006,
            '#7a2ae0',
            6
        ).ball(0.13, 0.195, 0.25, 0.012, '#ffe14a');
    },

    // ガンブレード(刃が替わる。長さは同じ)
    'gunblade-c1': (p) => {
        p.ex(
            [
                [0.19, 0.078],
                [0.45, 0.078],
                [0.7, 0.06],
                [0.945, 0],
                [0.72, -0.075],
                [0.45, -0.09],
                [0.26, -0.05],
                [0.19, -0.02],
            ],
            0.009,
            0,
            0,
            0,
            0.2
        ).ex(
            [
                [0.2, 0.02],
                [0.2, 0.03],
                [0.88, 0.008],
                [0.9, 0],
                [0.5, 0.008],
            ],
            0.012,
            '#6aa52c'
        );
        for (const [z, s] of [
            [0.34, 1],
            [0.5, 1],
            [0.66, 1],
        ])
            p.ex(
                [
                    [z, 0.02],
                    [z + 0.07, -0.05],
                    [z + 0.075, -0.045],
                    [z + 0.012, 0.022],
                ],
                0.0115,
                '#6aa52c'
            );
        p.D('leaf', 0.13, '#8cc63f', 0, 0, 0.3);
    },
    'gunblade-c2': (p) => {
        p.ex(
            [
                [0.19, 0.075],
                [0.5, 0.07],
                [0.52, 0.05],
                [0.6, 0.072],
                [0.84, 0.06],
                [0.82, 0.03],
                [0.945, 0.01],
                [0.9, -0.08],
                [0.72, -0.07],
                [0.7, -0.1],
                [0.46, -0.1],
                [0.44, -0.07],
                [0.19, -0.05],
            ],
            0.01,
            0,
            0,
            0,
            0.5
        );
        p.ex(
            [
                [0.3, -0.08],
                [0.48, -0.06],
                [0.48, 0.05],
                [0.28, 0.04],
            ],
            0.006,
            1,
            0.012
        ).ex(
            [
                [0.6, -0.09],
                [0.78, -0.07],
                [0.74, 0.04],
                [0.58, 0.02],
            ],
            0.006,
            '#a8643a',
            0.012
        );
        for (const [z, y] of [
            [0.31, -0.06],
            [0.46, 0.035],
            [0.61, -0.07],
            [0.72, 0.02],
        ])
            p.ball(0.02, y, z, 0.008, '#c8ccd2');
    },
    'gunblade-r1': (p) => {
        const o = [];
        for (let i = 0; i <= 12; i++) {
            const t = i / 12;
            o.push([0.19 + t * 0.755, 0.06 - Math.sin(t * Math.PI) * 0.17 + t * 0.02]);
        }
        for (let i = 12; i >= 0; i--) {
            const t = i / 12;
            o.push([0.19 + t * 0.755 - (t > 0.98 ? 0.0 : 0), 0.078 - Math.sin(t * Math.PI) * 0.05]);
        }
        p.ex(o, 0.008, 0, 0, 0, 0.15);
        p.ex(
            WSF_P.moon().map(([a, b]) => [0.1 + a * 0.045, 0.055 + b * 0.045]),
            0.005,
            '#ffffff',
            0.032
        );
        WSF_OF.band(p, 0.105, 0.4, 0.028, 0.02, '#e8f0ff');
    },
    'gunblade-r2': (p) => {
        p.ex(
            [
                [0.19, 0.078],
                [0.36, 0.06],
                [0.42, 0.078],
                [0.6, 0.055],
                [0.66, 0.075],
                [0.945, 0.03],
                [0.78, -0.02],
                [0.74, -0.09],
                [0.58, -0.05],
                [0.52, -0.12],
                [0.38, -0.05],
                [0.32, -0.1],
                [0.19, -0.03],
            ],
            0.011,
            0,
            0,
            0,
            0.15
        );
        WSF_OF.shards(
            p,
            [
                [0.008, 0, 0.3, 0.035, -0.045, 0.07],
                [0.008, 0.01, 0.46, 0.03, -0.05, 0.08],
                [0.02, 0.11, 0.38, 0.03, 0.035, -0.05],
            ],
            0.014,
            '#e0fbff'
        );
    },
    'gunblade-l1': (p) => {
        p.ex(
            [
                [0.19, 0.078],
                [0.55, 0.078],
                [0.86, 0.1],
                [0.945, 0.06],
                [0.88, -0.02],
                [0.7, -0.1],
                [0.46, -0.1],
                [0.36, -0.06],
                [0.19, -0.05],
            ],
            0.009,
            0,
            0,
            0,
            0.15
        ).ex(
            [
                [0.24, 0],
                [0.8, 0.045],
                [0.84, 0.03],
                [0.5, -0.03],
                [0.26, -0.02],
            ],
            0.012,
            '*#ff4a3a'
        );
        p.ex(
            [
                [0.16, -0.09],
                [0.22, -0.06],
                [0.23, 0.09],
                [0.19, 0.08],
                [0.175, 0],
            ],
            0.028,
            '#d9a04a'
        );
        p.ex(
            WSF_P.gem().map(([a, b]) => [0.1 + a * 0.04, 0.055 + b * 0.045]),
            0.008,
            '*#ff2a2a',
            0.032
        );
    },
    'gunblade-l2': (p) => {
        p.ex(
            [
                [0.19, 0.078],
                [0.5, 0.07],
                [0.945, 0.04],
                [0.8, -0.04],
                [0.6, -0.08],
                [0.4, -0.075],
                [0.19, -0.04],
            ],
            0.008,
            0,
            0,
            0,
            0.15
        );
        const M = [
            [0, 1],
            [0.16, 0.5],
            [0.42, 0.66],
            [0.36, 0.3],
            [0.95, 0.3],
            [0.6, 0],
            [0.7, -0.35],
            [0.2, -0.26],
            [0, -0.8],
            [-0.2, -0.26],
            [-0.7, -0.35],
            [-0.6, 0],
            [-0.95, 0.3],
            [-0.36, 0.3],
            [-0.42, 0.66],
            [-0.16, 0.5],
        ];
        for (const [z, y, r, c, x] of [
            [0.1, 0.055, 0.055, '#e8401c', 0.033],
            [0.28, 0.02, 0.06, '#ff8a2a', 0.014],
            [0.42, -0.06, 0.05, '#e8401c', 0.014],
            [0.58, 0.01, 0.045, '#ffb03a', 0.013],
            [0.72, -0.045, 0.036, '#e8401c', 0.013],
        ])
            p.ex(
                M.map(([a, b]) => [z + a * r, y + b * r]),
                0.004,
                c,
                x
            );
    },
    'gunblade-m1': (p) => {
        p.ex(
            [
                [0.19, 0.078],
                [0.46, 0.04],
                [0.43, 0.075],
                [0.72, 0.03],
                [0.68, 0.07],
                [0.945, 0],
                [0.66, -0.04],
                [0.7, -0.09],
                [0.42, -0.05],
                [0.46, -0.115],
                [0.19, -0.05],
            ],
            0.009,
            0,
            0,
            0,
            0.12
        ).ex(
            [
                [0.2, 0.01],
                [0.48, -0.01],
                [0.45, 0.025],
                [0.74, -0.005],
                [0.72, 0.018],
                [0.9, 0],
                [0.7, -0.025],
                [0.72, -0.008],
                [0.43, 0.005],
                [0.45, -0.03],
                [0.2, -0.01],
            ],
            0.012,
            '*#d8b0ff'
        );
        p.tb(
            [
                [0.02, 0.1, 0.36],
                [0.06, 0.13, 0.42],
                [0.04, 0.12, 0.48],
                [0.07, 0.1, 0.54],
            ],
            0.006,
            0.001,
            '*#d8b0ff',
            4
        );
        p.D('bolt', 0.13, '*#d8b0ff', 0, 0, 0.3);
    },
    'gunblade-m2': (p) => {
        p.ex(
            [
                [0.19, 0.078],
                [0.6, 0.082],
                [0.945, 0.045],
                [0.7, 0.022],
                [0.3, 0.018],
                [0.19, 0.015],
            ],
            0.009,
            '#f6f2ff',
            0,
            0,
            0.15
        )
            .ex(
                [
                    [0.19, -0.015],
                    [0.3, -0.012],
                    [0.44, -0.03],
                    [0.5, -0.012],
                    [0.58, -0.035],
                    [0.64, -0.015],
                    [0.72, -0.035],
                    [0.9, -0.005],
                    [0.72, -0.09],
                    [0.66, -0.075],
                    [0.6, -0.11],
                    [0.5, -0.09],
                    [0.44, -0.115],
                    [0.34, -0.085],
                    [0.19, -0.05],
                ],
                0.009,
                '#1a0c2a',
                0,
                0,
                0.15
            )
            .ex(
                [
                    [0.2, -0.012],
                    [0.2, 0.012],
                    [0.86, 0.02],
                    [0.62, -0.002],
                ],
                0.004,
                '*#a060ff'
            );
        p.ex(
            [
                [0.13, 0.055],
                [0.1, 0.11],
                [0.06, 0.055],
                [0.1, 0.06],
            ],
            0.006,
            '#f6f2ff',
            0.032
        )
            .ex(
                [
                    [0.13, 0.05],
                    [0.1, 0.055],
                    [0.06, 0.05],
                    [0.1, -0.005],
                ],
                0.006,
                '#1a0c2a',
                0.032
            )
            .ball(0.04, 0.052, 0.1, 0.01, '*#a060ff');
    },

    // エネルギーライフル
    'erifle-c1': (p) => {
        p.S(
            [
                [-0.1, -0.04],
                [-0.1, 1.06],
                [1.1, 1.06],
                [1.1, -0.04],
            ],
            '#c8ccd2',
            1.25
        );
        p.sl(
            0.3,
            [
                [0.1, 0.2],
                [0.12, 0.215],
                [0.86, 0.215],
                [0.88, 0.2],
            ],
            0,
            12,
            0,
            0.17
        );
        p.B(
            [
                [0, 1.3],
                [0.9, 1.3],
                [1, 1.1],
            ],
            '#d8a03a',
            8
        );
        p.ex(
            [
                [0.94, 0.1],
                [1.06, 0.1],
                [1.06, 0.46],
                [0.94, 0.46],
            ],
            0.17,
            '#d8a03a'
        );
        p.box(0.22, 0.3, 0.3, 0.008, 0.016, 0.06, '#f4f4f4').box(0.22, 0.3, 0.3, 0.008, 0.06, 0.016, '#f4f4f4');
    },
    'erifle-c2': (p) => {
        p.S(
            [
                [-0.1, 0.2],
                [-0.1, 1],
                [1, 1.06],
                [1, 0],
            ],
            1,
            1.1
        );
        for (const [z, c] of [
            [0.72, '#7cc83c'],
            [0.48, '#3aa8dc'],
            [0.24, '#f0a030'],
        ])
            p.tb(
                [
                    [0.17, 0.52, z],
                    [0.17, 0.12, z],
                ],
                0.045,
                0.045,
                c,
                8
            )
                .tb(
                    [
                        [0.17, 0.12, z],
                        [0.17, 0.07, z],
                    ],
                    0.045,
                    0.01,
                    c,
                    8
                )
                .tb(
                    [
                        [0.17, 0.52, z],
                        [0.17, 0.56, z],
                    ],
                    0.055,
                    0.055,
                    '#ffffff',
                    8
                );
        p.ex(
            [
                [0.14, 0.34],
                [0.82, 0.34],
                [0.82, 0.38],
                [0.14, 0.38],
            ],
            0.02,
            '#dfe8e4',
            0.2
        );
        p.B(
            [
                [0, 1.1],
                [0.5, 1.1],
                [0.7, 1.6],
                [1, 1.6],
            ],
            '#dffaff',
            10
        );
    },
    'erifle-r1': (p) => {
        p.sl(
            0.28,
            [
                [0.12, 0.05],
                [0.2, 0.1],
                [0.68, 0.1],
                [0.76, 0.05],
            ],
            '#dff2fb',
            10,
            0.2
        );
        p.sl(
            0.28,
            [
                [0.76, 0.03],
                [0.82, 0.03],
            ],
            2,
            8,
            0.2
        );
        WSF_OF.band(p, 0.37, 1.1, 0.085, 0.04, '#e8f8ff');
        WSF_OF.band(p, 0.37, 1.2, 0.085, 0.04, '#e8f8ff');
        p.tb(
            [
                [0.2, 0.28, 0.8],
                [0.18, 0.3, 0.96],
                [0.08, 0.34, 1.1],
            ],
            0.022,
            0.022,
            2,
            6
        );
        for (const [z, h] of [
            [0.9, 0.16],
            [0.76, 0.24],
            [0.64, 0.14],
            [0.5, 0.18],
        ])
            p.tb(
                [
                    [0.05, 0, z],
                    [0.05, -0.04 - h, z],
                ],
                0.035,
                0.002,
                '#dff6ff',
                5
            );
        p.row([0.9, 0.44], [0.1, 0.44], 5, 0.12, 0.08, '#dff6ff', 0.02, 0.12, 0.9);
    },
    'erifle-r2': (p) => {
        for (let i = 0; i < 4; i++)
            p.ex(
                [
                    [1.0 - i * 0.2, 0.3],
                    [0.7 - i * 0.2, 0.44 + i * 0.01],
                    [0.3 - i * 0.2, 0.46 + i * 0.02],
                    [0.5 - i * 0.2, 0.36],
                ],
                0.01,
                ['*#2ad8a0', 0, '*#3a90e0', 0][i],
                0.14,
                1.05 - i * 0.14
            );
        p.B(
            [
                [0, 1.2],
                [0.3, 1.5],
                [0.6, 1.1],
                [1, 1.5],
            ],
            0,
            8
        );
        p.ex(
            [
                [0.3, 0],
                [0.7, -0.08],
                [1.05, -0.06],
                [0.8, -0.2],
                [0.4, -0.14],
            ],
            0.02,
            '*#7a50e0',
            0.06,
            -0.4
        );
        p.S(
            [
                [-0.1, 0.3],
                [-0.1, 1],
                [0.8, 1.3],
                [1.6, 1.5],
                [1.1, 0.9],
                [1.5, 0.4],
                [0.9, 0.3],
            ],
            1,
            0.7
        );
    },
    'erifle-l1': (p) => {
        p.ex(
            [
                [0.34, 0.06],
                [0.74, 0.06],
                [0.82, 0.16],
                [0.82, 0.44],
                [0.74, 0.52],
                [0.34, 0.52],
                [0.26, 0.44],
                [0.26, 0.16],
            ],
            0.03,
            1,
            0.16
        ).ex(
            WSF_P.disc(12).map(([a, b]) => [0.54 + a * 0.15, 0.29 + b * 0.15]),
            0.02,
            '*#ff5a24',
            0.2
        );
        for (let i = 0; i < 3; i++) {
            const a = i * 2.094 + 0.5;
            p.ex(
                [
                    [-0.24, 0.42],
                    [0.24, 0.42],
                    [0.12, 1],
                    [-0.12, 1],
                ].map(([u, v]) => [
                    0.54 + (u * Math.cos(a) - v * Math.sin(a)) * 0.2,
                    0.29 + (u * Math.sin(a) + v * Math.cos(a)) * 0.2,
                ]),
                0.02,
                '#ffc020',
                0.215
            );
        }
        p.tb(
            [
                [0.13, 0.05, 0.86],
                [0.2, -0.06, 0.6],
                [0.16, -0.02, 0.2],
            ],
            0.035,
            0.035,
            '#ffc020',
            7
        ).tb(
            [
                [0.1, 0.46, 0.2],
                [0.22, 0.52, 0],
                [0.16, 0.36, -0.34],
            ],
            0.03,
            0.03,
            '#a8201c',
            7
        );
        p.B(
            [
                [0, 1.5],
                [0.3, 1.5],
                [0.32, 1.1],
                [0.6, 1.1],
                [0.62, 1.5],
                [1, 1.5],
            ],
            '#ffc020',
            8
        );
        WSF_OF.band(p, 0.37, 1.16, 0.075, 0.05, '*#ff5a24', 8);
        p.S(
            [
                [-0.1, 0],
                [-0.1, 1.04],
                [1.3, 1.1],
                [1.3, -0.1],
            ],
            1,
            1.1
        );
    },
    'erifle-l2': (p) => {
        p.ball(0.06, 0.27, 0.42, 0.2, '*#ff5a24', 1, 1, 0.8);
        for (let i = 0; i < 9; i++) {
            const a = (i * 2 * Math.PI) / 9,
                c = Math.cos(a),
                s = Math.sin(a),
                k = i % 2 ? 1.3 : 1;
            p.ex(
                [
                    [-s * 0.06, c * 0.06],
                    [c * 0.16 * k, s * 0.16 * k],
                    [s * 0.06, -c * 0.06],
                ].map(([u, v]) => [0.42 + c * 0.2 + u, 0.27 + s * 0.2 + v]),
                0.014,
                i % 2 ? '*#ffb02e' : 0,
                0.15
            );
        }
        p.S('fire', 0, 1);
        p.S(
            [
                [-0.2, 0.3],
                [-0.2, 1],
                [1, 1.24],
                [2.4, 1.5],
                [1.4, 0.9],
                [2.2, 0.6],
                [1.2, 0.4],
            ],
            0,
            0.8
        );
        p.B(
            [
                [0, 1.2],
                [0.5, 1.6],
                [1, 1.2],
            ],
            1,
            8
        );
        p.row([0.96, 0.46], [0.1, 0.46], 4, 0.07, 0.16, '*#ff8a2e', 0.014, 0.1, 0.9);
        p.row([0.9, -0.02], [0.4, 0], 4, -0.14, 0.1, 0, 0.03);
    },
    'erifle-m1': (p) => {
        for (const [z, y, r, c] of [
            [0.72, 0.3, 0.19, '#ffb0e0'],
            [0.42, 0.24, 0.16, '#b0f0ff'],
            [0.16, 0.34, 0.13, '#fff0b0'],
        ]) {
            p.ex(
                [
                    [z - r, y - r * 0.8],
                    [z + r, y - r * 0.8],
                    [z, y + r * 1.05],
                ],
                0.05,
                c,
                0.16,
                0,
                0.1
            );
            p.ex(
                [
                    [z - r * 0.5, y - r * 0.5],
                    [z + r * 0.5, y - r * 0.5],
                    [z, y + r * 0.5],
                ],
                0.02,
                '*#ffffff',
                0.2
            );
        }
        WSF_OF.shards(
            p,
            [
                [0.1, 0.44, 0.9, 0.13, 0.07, -0.2],
                [0.1, 0.44, 0.6, 0.15, 0.08, -0.2],
                [0.05, 0, 0.9, 0.05, -0.2, -0.1],
                [0.05, -0.02, 0.66, 0.05, -0.24, -0.14],
            ],
            0.055,
            0
        );
        p.B(
            [
                [0, 1.6],
                [1, 1],
            ],
            0,
            3,
            0.7
        );
        p.S(
            [
                [-0.1, 0.1],
                [-0.1, 1],
                [1.8, 0.7],
                [1.4, 0.3],
            ],
            0,
            0.9
        );
    },
    'erifle-m2': (p) => {
        p.ball(0, 0.27, 0.42, 0.14, '#000000');
        for (const [r, t] of [
            [0.27, 0.35],
            [0.23, -0.45],
        ])
            for (let i = 0; i < 16; i++) {
                const a = (i * Math.PI) / 8,
                    b = ((i + 1) * Math.PI) / 8,
                    q = (e) => [
                        Math.cos(e) * r * 0.86,
                        0.27 + Math.sin(e) * r * 0.86,
                        0.42 + Math.cos(e) * 0 + Math.sin(e) * t * r,
                    ];
                WSF_ONE(p, q(a), q(b), 0.013, '*#a040ff');
            }
        p.S(
            [
                [-0.2, 0.4],
                [-0.2, 1],
                [1.2, 1.2],
                [2.6, 1.6],
                [1.6, 1],
                [2.2, 0.7],
                [1.3, 0.55],
                [1.9, 0],
                [0.9, 0.2],
            ],
            0,
            0.8
        );
        p.ex(
            [
                [1.04, 0.44],
                [1.3, 0.46],
                [1.34, 0.4],
                [1.04, 0.42],
            ],
            0.05,
            1
        ).ex(
            [
                [1.04, 0.3],
                [1.3, 0.27],
                [1.34, 0.34],
                [1.04, 0.33],
            ],
            0.05,
            1
        );
        for (const [x, y, z] of [
            [0.2, 0.52, 0.7],
            [0.24, 0.1, 0.16],
            [0.22, 0.44, 0.06],
            [0.2, 0.04, 0.78],
        ])
            p.ex(
                [
                    [z - 0.05, y],
                    [z, y + 0.05],
                    [z + 0.06, y + 0.01],
                    [z + 0.01, y - 0.05],
                ],
                0.018,
                0,
                x
            );
    },

    // DMR
    'dmr-c1': (p) => {
        p.S('wood', 1, 1);
        for (let i = 0; i < 9; i++) {
            const z = -0.62 - i * 0.055,
                h = 0.1 + ((i * 37) % 5) * 0.024;
            p.ex(
                [
                    [z, 0.24],
                    [z - 0.045, 0.24],
                    [z - 0.06 - (i % 3) * 0.02, 0.28 + h],
                ],
                0.008,
                i % 2 ? '#a8cc4c' : '#7ca03c',
                0.02 + (i % 3) * 0.016,
                0.3
            );
        }
        p.N('nb').B(
            [
                [0, 1.2],
                [0.5, 1.4],
                [0.52, 1.1],
                [1, 1.3],
            ],
            1,
            8
        );
        p.N();
        for (let i = 0; i < 7; i++) {
            const z = 1.34 - i * 0.1;
            p.ex(
                [
                    [z, 0.14],
                    [z - 0.05, 0.14],
                    [z - 0.12, 0.02 + (i % 3) * 0.02],
                ],
                0.007,
                i % 2 ? '#a8cc4c' : '#7ca03c',
                0.085,
                0.3
            );
        }
        p.ball(0.1, 0.24, 1.0, 0.03, '#ffffff').ball(0.118, 0.24, 1.0, 0.016, '#ffd24a');
    },
    'dmr-c2': (p) => {
        p.S('tech', 0, 0.9).S(
            [
                [0.34, 0.34],
                [0.34, 0.42],
                [0.86, 0.42],
                [0.86, 0.34],
            ],
            '#eaf3ff',
            0.7
        );
        p.N('nb').B(
            [
                [0, 1.3],
                [0.7, 1.3],
                [0.72, 1.6],
                [1, 1.6],
            ],
            '#eaf3ff',
            6
        );
        p.N()
            .ex(
                [
                    [0.56, 0.08],
                    [1.4, 0.08],
                    [0.56, -0.08],
                ],
                0.012,
                '#eaf3ff',
                0.07
            )
            .ex(
                [
                    [0.62, 0.06],
                    [1.16, 0.06],
                    [0.62, -0.03],
                ],
                0.014,
                0,
                0.07
            );
        p.tb(
            [
                [0.11, 0.3, 1.3],
                [0.11, 0.26, 0.66],
            ],
            0.02,
            0.02,
            '#f0b429',
            6
        ).tb(
            [
                [0.11, 0.3, 1.3],
                [0.11, 0.306, 1.4],
            ],
            0.02,
            0.002,
            '#2a2a2a',
            6
        );
    },
    'dmr-r1': (p) => {
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.3, 1.02],
                [0.55, 1.2],
                [0.8, 1.05],
                [1.05, 1.14],
                [1.02, 0],
                [0.84, -0.06],
                [0.7, 0.36],
                [0.4, 0.22],
            ],
            0,
            0.9
        );
        p.N('nb').B(
            [
                [0, 1.2],
                [0.25, 1.5],
                [0.5, 1.15],
                [0.75, 1.5],
                [1, 1.2],
            ],
            0,
            9
        );
        p.N();
        for (let i = 0; i < 4; i++)
            p.ex(
                [
                    [1.36 - i * 0.2, 0.16],
                    [1.26 - i * 0.2, 0.24],
                    [1.12 - i * 0.2, 0.2],
                    [1.2 - i * 0.2, 0.08],
                ],
                0.012,
                i % 2 ? '#d8f4f8' : 1,
                0.09,
                0.5
            );
        p.ex(
            WSF_P.disc(10).map(([a, b]) => [0.66 + a * 0.16, -0.01 + b * 0.05]),
            0.1,
            '#7cd0a0'
        ).ball(0.06, 0.05, 0.68, 0.035, '#ffb0d0');
    },
    'dmr-r2': (p) => {
        p.S('wing', 0, 0.7);
        for (let i = 0; i < 4; i++)
            p.ex(
                [
                    [1.2 - i * 0.16, 0.2],
                    [0.9 - i * 0.16, 0.32],
                    [0.54 - i * 0.16, 0.36],
                    [0.7 - i * 0.16, 0.26],
                    [0.9 - i * 0.16, 0.16],
                ],
                0.01,
                i % 2 ? '#ffffff' : 0,
                0.09,
                1 - i * 0.1
            );
        p.N('nb')
            .B(
                [
                    [0, 1.2],
                    [0.6, 1.4],
                    [0.62, 1],
                    [1, 1.2],
                ],
                0,
                8
            )
            .ex(
                [
                    [1.5, 0.22],
                    [1.72, 0.2],
                    [1.9, 0.16],
                    [1.72, 0.13],
                    [1.5, 0.1],
                ],
                0.06,
                1
            )
            .ex(
                [
                    [1.72, 0.18],
                    [1.93, 0.17],
                    [1.72, 0.14],
                ],
                0.062,
                '#ffb02e'
            )
            .ball(0.05, 0.19, 1.62, 0.016, '#0a1020');
    },
    'dmr-l1': (p) => {
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.6, 1],
                [0.66, 1.16],
                [1.08, 1.1],
                [1.08, 0.04],
                [0.84, -0.06],
                [0.8, 0.44],
                [0.4, 0.5],
            ],
            0,
            0.9
        );
        const [z, y] = [0.96, 0.17];
        for (let i = 0; i < 7; i++) {
            const a = (i * Math.PI) / 6;
            p.ex(
                [
                    [-0.05, 0.2],
                    [0.05, 0.2],
                    [0, 0.36 - (i % 2) * 0.06],
                ].map(([u, v]) => [
                    z + u * Math.sin(a) + v * Math.cos(a),
                    y - 0.06 + v * Math.sin(a) - u * Math.cos(a),
                ]),
                0.01,
                i % 2 ? '#ffd060' : '*#ff6a2a',
                0.1,
                0.3
            );
        }
        p.ex(
            WSF_P.disc(14)
                .filter(([, b]) => b > -0.1)
                .map(([a, b]) => [z + a * 0.17, y - 0.06 + b * 0.17]),
            0.016,
            '*#ffb03a',
            0.1
        );
        p.N('nb').B(
            [
                [0, 1.3],
                [0.2, 1.3],
                [0.22, 1.05],
                [0.78, 1.05],
                [0.8, 1.4],
                [1, 1.4],
            ],
            1,
            8
        );
    },
    'dmr-l2': (p) => {
        p.S('hook', 0, 1).S(
            [
                [0.3, 0.9],
                [0.5, 0.3],
                [0.58, 0.32],
                [0.4, 0.92],
            ],
            '#f0d8a8',
            0.9
        );
        p.tb(
            [
                [0.1, 0.16, 1.24],
                [0.26, 0.28, 1.34],
                [0.3, 0.46, 1.24],
                [0.24, 0.56, 1.08],
            ],
            0.034,
            0.006,
            '#f0d8a8',
            6
        )
            .tb(
                [
                    [0.28, 0.36, 1.32],
                    [0.36, 0.44, 1.44],
                ],
                0.022,
                0.003,
                '#f0d8a8',
                5
            )
            .tb(
                [
                    [0.3, 0.46, 1.24],
                    [0.4, 0.5, 1.32],
                ],
                0.02,
                0.003,
                '#f0d8a8',
                5
            );
        p.N('nb').B(
            [
                [0, 1.2],
                [1, 1.2],
            ],
            1,
            7
        );
        p.N().ball(0, 0.02, 0.96, 0.05, '#6a3a1c', 0.8, 5);
        p.tb(
            [
                [0.1, 0.02, 0.7],
                [0.13, -0.14, 0.66],
            ],
            0.018,
            0.012,
            '#8c2c1c',
            5
        ).ex(
            [
                [0.72, -0.1],
                [0.6, -0.1],
                [0.62, -0.3],
                [0.68, -0.32],
            ],
            0.008,
            '*#e0321a',
            0.12
        );
    },
    'dmr-m1': (p) => {
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.9, 1.3],
                [1.14, 0.9],
                [0.9, 0.5],
                [1.14, 0],
                [0.9, -0.1],
                [0.5, 0.4],
            ],
            0,
            0.7
        );
        const C = [
            [-0.96, 0.4],
            [-0.72, 0.28],
            [-0.1, 0.3],
            [0.36, 0.24],
            [0.72, 0.3],
            [1.06, 0.18],
            [1.34, 0.26],
        ];
        C.forEach(([z, y], i) => {
            const x = 0.13 + (i % 2) * 0.03;
            p.ex(
                WSF_P.star(4, 0.34).map(([a, b]) => [z + a * 0.06, y + b * 0.06]),
                0.012,
                '*#ffe6a0',
                x
            );
            if (i)
                p.tb(
                    [
                        [0.13 + ((i - 1) % 2) * 0.03, C[i - 1][1], C[i - 1][0]],
                        [x, y, z],
                    ],
                    0.007,
                    0.007,
                    '*#a0a0ff',
                    4
                );
        });
        for (let i = 0; i < 14; i++) {
            const a = (i * Math.PI) / 7,
                b = ((i + 1) * Math.PI) / 7;
            WSF_ONE(
                p,
                [Math.cos(a) * 0.2, 0.17 + Math.sin(a) * 0.17, 0.98 + Math.sin(a) * 0.08],
                [Math.cos(b) * 0.2, 0.17 + Math.sin(b) * 0.17, 0.98 + Math.sin(b) * 0.08],
                0.011,
                '#d9b45a'
            );
        }
        p.N('nb').B(
            [
                [0, 1.2],
                [0.3, 1.6],
                [0.4, 1.1],
                [1, 1.35],
            ],
            0,
            9
        );
    },
    'dmr-m2': (p) => {
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.6, 1.1],
                [1.15, 1.45],
                [1.05, 0.9],
                [1.2, 0.6],
                [1, 0.4],
                [1.1, -0.1],
                [0.6, 0.3],
            ],
            0,
            0.8
        );
        const E = (z, y, r, x) => {
            p.ex(
                [
                    [z - r, y],
                    [z - r * 0.4, y + r * 0.56],
                    [z + r * 0.4, y + r * 0.56],
                    [z + r, y],
                    [z + r * 0.4, y - r * 0.56],
                    [z - r * 0.4, y - r * 0.56],
                ],
                0.014,
                '#f0e8ff',
                x
            );
            p.ball(x + 0.012, y, z, r * 0.44, '*#b060ff', 1, 1, 0.4).ball(
                x + 0.012 + r * 0.14,
                y,
                z,
                r * 0.18,
                '#08020f',
                1.6,
                1,
                0.4
            );
        };
        E(-0.1, 0.17, 0.13, 0.115);
        E(0.74, 0.16, 0.1, 0.09);
        E(1.04, 0.16, 0.08, 0.09);
        E(1.28, 0.16, 0.06, 0.09);
        const [z, y] = p.s(0.7, 0.66);
        E(z, y, 0.1, 0.055);
        p.row([1.38, 0.22], [0.66, 0.22], 6, 0.13, 0.1, 0, 0.01, 0.08, 0.9);
        p.N('nb').B(
            [
                [0, 1.2],
                [0.4, 1.6],
                [0.6, 1.1],
                [1, 1.5],
            ],
            1,
            8
        );
    },

    // ヘビーマシンガン
    'hmg-c1': (p) => {
        p.S('wood', 1, 1);
        p.B(
            [
                [0, 1.5],
                [0.1, 1.5],
                [0.12, 1.2],
                [0.5, 1.2],
                [0.52, 1.5],
                [0.6, 1.5],
                [0.62, 1.2],
                [1, 1.2],
            ],
            0,
            8
        );
        p.ex(
            [
                [0.38, -0.012],
                [0.38, 0],
                [0.64, 0],
                [0.64, -0.012],
            ],
            0.06,
            '#f2ead0'
        );
        for (let i = 0; i < 5; i++)
            p.tb(
                [
                    [0.012 + i * 0.011, -0.004, 0.64 - 0],
                    [0.012 + i * 0.011, -0.02, 0.68],
                    [0.012 + i * 0.011, -0.05, 0.69],
                ],
                0.004,
                0.003,
                '#c8ccd2',
                5
            );
        p.N('nb').tb(
            [
                [0.035, 0.09, 0.0],
                [0.05, 0.13, -0.02],
                [0.05, 0.15, -0.02],
            ],
            0.008,
            0.01,
            2,
            6
        );
    },
    'hmg-c2': (p) => {
        p.S('box', 0, 1.1);
        p.tb(
            [
                [0.03, 0.045, 0.24],
                [0.05, 0.1, 0.36],
                [0.05, 0.095, 0.5],
            ],
            0.012,
            0.01,
            '#201d18',
            6
        ).tb(
            [
                [0.03, 0.045, 0.3],
                [0.045, 0.08, 0.42],
            ],
            0.007,
            0.007,
            '#c8ccd2',
            6
        );
        p.ex(
            [
                [0.5, 0.11],
                [0.54, 0.1],
                [0.58, 0.03],
                [0.61, 0],
                [0.56, 0.01],
                [0.5, 0.06],
            ],
            0.006,
            0,
            0.055
        ).ex(
            [
                [0.56, -0.02],
                [0.62, 0],
                [0.645, 0.03],
                [0.6, 0.05],
                [0.55, 0.03],
            ],
            0.05,
            0
        );
        for (let i = 0; i < 4; i++)
            p.box(0.014 + (i % 2) * 0.026, 0.0 + 0.004, 0.64 + 0.002, 0.006, 0.006, 0.012, '#c8ccd2');
        p.N('nb').ex(
            [
                [0.08, 0.13],
                [0.2, 0.13],
                [0.2, 0.137],
                [0.08, 0.137],
            ],
            0.03,
            '#201d18'
        );
        p.sl(
            0.095,
            [
                [0.0, 0.012],
                [0.03, 0.012],
            ],
            '*#ffb02e',
            8,
            0.045
        );
    },
    'hmg-r1': (p) => {
        p.S('box', 0, 1);
        p.B(
            [
                [0, 1.3],
                [1, 1.3],
            ],
            1,
            8
        );
        p.ex(
            [
                [0.5, -0.05],
                [0.56, -0.05],
                [0.66, -0.075],
                [0.62, -0.02],
                [0.6, 0.03],
                [0.62, 0.08],
                [0.56, 0.05],
                [0.52, 0.02],
            ],
            0.085,
            '#f0b429',
            0,
            0,
            0.9
        );
        p.ex(
            [
                [0.5, -0.035],
                [0.57, -0.035],
                [0.57, -0.02],
                [0.5, -0.02],
            ],
            0.087,
            '#201d18',
            0,
            0,
            1
        );
        p.tb(
            [
                [0.03, 0.02, 0.42],
                [0.06, -0.01, 0.52],
            ],
            0.008,
            0.008,
            2,
            6
        );
        p.N('nb').tb(
            [
                [0.03, 0.09, 0.2],
                [0.05, 0.125, 0.22],
                [0.07, 0.13, 0.26],
            ],
            0.014,
            0.018,
            '#c8ccd2',
            8
        );
        p.N().ball(0.05, -0.03, 0.66, 0.016, '#ffffff').ball(0.085, 0.03, 0.645, 0.013, '#ffffff');
    },
    'hmg-r2': (p) => {
        p.S(
            [
                [0, 0.3],
                [0, 1],
                [0.7, 0.86],
                [0.8, 1.35],
                [1.06, 1.35],
                [0.98, 0.6],
                [1.06, -0.15],
                [0.8, -0.15],
                [0.7, 0.2],
            ],
            0,
            0.8
        );
        const [z, y] = p.s(1, 0.56);
        for (let i = 0; i < 3; i++) {
            const a = i * 2.094 + 0.5;
            WSF_ONE(
                p,
                [0, y, z - 0.012],
                [Math.cos(a) * 0.05, y + Math.sin(a) * 0.05, z - 0.02],
                0.014,
                '#d9a04a',
                0.008
            );
        }
        p.sl(
            0.03,
            [
                [0.4, 0.05],
                [0.46, 0.058],
                [0.58, 0.055],
                [0.65, 0.035],
                [0.67, 0.026],
            ],
            0,
            10,
            0,
            0.024
        );
        for (const q of [0.46, 0.52, 0.58])
            p.ex(
                WSF_P.disc(10).map(([a, b]) => [q + a * 0.016, 0.03 + b * 0.016]),
                0.006,
                '#d9a04a',
                0.056
            ).ex(
                WSF_P.disc(8).map(([a, b]) => [q + a * 0.01, 0.03 + b * 0.01]),
                0.003,
                '*#bff4ff',
                0.063
            );
        p.tb(
            [
                [0.028, 0.08, 0.24],
                [0.028, 0.14, 0.26],
                [0.028, 0.145, 0.29],
            ],
            0.008,
            0.008,
            2,
            7
        );
    },
    'hmg-l1': (p) => {
        p.S(
            [
                [0, 0.66],
                [0, 1],
                [1, 1],
                [1, 0],
                [0.84, 0],
                [0.84, 0.66],
            ],
            1,
            0.8
        );
        const [z, y] = p.s(0.4, 0.3);
        WSF_OF.gear(p, z, y, 0.05, 0, 0.014, '#d9a04a', 10);
        p.sl(
            0.05,
            [
                [0.4, 0.048],
                [0.41, 0.054],
                [0.43, 0.054],
                [0.44, 0.046],
                [0.54, 0.046],
                [0.55, 0.054],
                [0.57, 0.054],
                [0.58, 0.046],
                [0.65, 0.046],
                [0.66, 0.03],
            ],
            0,
            12,
            0,
            0.024
        );
        p.tb(
            [
                [0, 0.088, 0.6],
                [0, 0.114, 0.605],
            ],
            0.012,
            0.012,
            '#2a1a14',
            8
        ).tb(
            [
                [0, 0.114, 0.605],
                [0, 0.128, 0.605],
            ],
            0.012,
            0.022,
            '#2a1a14',
            8
        );
        p.tb(
            [
                [0.045, 0.02, 0.62],
                [0.066, 0, 0.5],
                [0.05, 0, 0.36],
                [0.045, 0.03, 0.26],
            ],
            0.009,
            0.009,
            '#e08a4a',
            7
        );
        WSF_OF.gear(p, 0.3, -0.015, 0.036, 0.05, 0.005, '#d9a04a', 10);
        WSF_OF.gear(p, 0.36, 0.01, 0.026, 0.056, 0.005, '#e08a4a', 8);
        p.ex(
            WSF_P.disc(10).map(([a, b]) => [0.5 + a * 0.024, 0.065 + b * 0.024]),
            0.006,
            '#fff4dc',
            0.048
        );
    },
    'hmg-l2': (p) => {
        p.S('fire', 1, 0.9);
        p.B(
            [
                [0, 1.9],
                [0.08, 1.9],
                [0.1, 1.3],
                [0.18, 1.3],
                [0.2, 1.9],
                [0.28, 1.9],
                [0.3, 1.3],
                [0.38, 1.3],
                [0.4, 1.9],
                [0.48, 1.9],
                [0.5, 1.3],
                [0.58, 1.3],
                [0.6, 1.9],
                [0.68, 1.9],
                [0.7, 1.4],
                [1, 1.7],
            ],
            0,
            8
        );
        for (const t of [0.14, 0.34, 0.54]) WSF_OF.band(p, 0.052, 0.4 + t * 0.285 - 0.009, 0.032, 0.018, '*#ff5a1c', 8);
        p.ex(
            [
                [0.38, -0.01],
                [0.64, -0.005],
                [0.68, 0.02],
                [0.6, 0.012],
                [0.38, 0.012],
            ],
            0.03,
            '*#ffb02e'
        );
        p.row([0.36, 0.07], [0.08, 0.075], 5, 0.055, 0.035, '*#ff6a2a', 0.01, 0.036, 0.9);
    },
    'hmg-m1': (p) => {
        p.S('cloud', 0, 1.4);
        for (let i = 0; i < 16; i++) {
            const a = (i * Math.PI) / 8,
                b = ((i + 1) * Math.PI) / 8,
                r = 0.105;
            WSF_ONE(
                p,
                [Math.cos(a) * r, 0.04 + Math.sin(a) * r * 0.85, 0.36],
                [Math.cos(b) * r, 0.04 + Math.sin(b) * r * 0.85, 0.36],
                0.005,
                '#f2c14b'
            );
        }
        for (const a of [-0.9, -0.2, 0.55, 2.6, 3.35, 4.05]) {
            const c = Math.cos(a),
                s = Math.sin(a);
            WSF_ONE(p, [c * 0.105, 0.04 + s * 0.09, 0.345], [c * 0.105, 0.04 + s * 0.09, 0.375], 0.024, '#e8dcf8');
            WSF_ONE(p, [c * 0.105, 0.04 + s * 0.09, 0.376], [c * 0.105, 0.04 + s * 0.09, 0.38], 0.015, '*#c8a0ff');
        }
        p.B(
            [
                [0, 1.4],
                [0.6, 1.2],
                [0.9, 1.7],
                [1, 1.4],
            ],
            0,
            8
        );
        p.ex(
            [
                [0.6, -0.01],
                [0.52, -0.05],
                [0.55, -0.045],
                [0.46, -0.11],
                [0.5, -0.055],
                [0.47, -0.06],
                [0.52, -0.01],
            ],
            0.005,
            '*#ffe14a',
            0.03
        );
        p.tb(
            [
                [0.016, 0.07, 0.62],
                [0.05, 0.1, 0.63],
                [0.055, 0.12, 0.6],
            ],
            0.01,
            0.001,
            '#f2c14b',
            6
        );
    },
    'hmg-m2': (p) => {
        p.S(
            [
                [0, 0],
                [0, 1],
                [0.2, 1],
                [0.2, 1.2],
                [0.4, 1.2],
                [0.4, 1],
                [0.6, 1],
                [0.6, 1.2],
                [0.8, 1.2],
                [0.8, 1],
                [1, 1],
                [1, 0],
            ],
            0,
            1.3
        );
        for (const z of [0.42, 0.57]) {
            p.tb(
                [
                    [0.045, -0.035, z],
                    [0.045, 0.085, z],
                ],
                0.026,
                0.026,
                0,
                8
            ).tb(
                [
                    [0.045, 0.085, z],
                    [0.045, 0.125, z],
                ],
                0.032,
                0.001,
                '#7a4ae0',
                8
            );
            p.ex(
                [
                    [z - 0.006, 0.02],
                    [z + 0.006, 0.02],
                    [z + 0.006, 0.045],
                    [z, 0.052],
                    [z - 0.006, 0.045],
                ],
                0.003,
                '*#ffd88a',
                0.07
            );
        }
        p.ex(
            [
                [0.44, -0.03],
                [0.56, -0.03],
                [0.56, 0.06],
                [0.44, 0.06],
            ],
            0.045,
            0,
            0,
            0,
            0.95
        );
        p.ex(
            [
                [0.47, -0.03],
                [0.53, -0.03],
                [0.53, 0.015],
                [0.5, 0.03],
                [0.47, 0.015],
            ],
            0.003,
            '#1a0c2a',
            0.048
        );
        for (const [z, r] of [
            [0.04, 0.026],
            [0.14, 0.026],
            [0.3, 0.026],
        ])
            WSF_OF.gear(p, z, z > 0.2 ? -0.02 : 0.028, r, z > 0.2 ? 0.045 : 0.037, 0.007, '#8a7ab0', 8);
        p.B(
            [
                [0.6, 1.2],
                [1, 1.5],
            ],
            1,
            8
        );
        p.tb(
            [
                [0.045, 0.125, 0.57],
                [0.045, 0.145, 0.57],
            ],
            0.0015,
            0.0015,
            2,
            4
        );
    },
};

// 左右に写さない管(a → b)
function WSF_ONE(p, a, b, r, c, r1) {
    const S = p.one;
    S(a, b, r, r1 === undefined ? r : r1, c);
}
