function crwPose(a, T, o) {
    const t = T + a.c.i * 1.7,
        s = Math.sin,
        n = a.c.n,
        S = (r, l, f, g, hip, lean, hp, hy) => {
            o[0] = r[0];
            o[1] = r[1];
            o[2] = r[2];
            o[3] = l[0];
            o[4] = l[1];
            o[5] = l[2];
            o[6] = f[0];
            o[7] = f[1];
            o[8] = f[2];
            o[9] = g[0];
            o[10] = g[1];
            o[11] = g[2];
            o[12] = hip;
            o[13] = lean;
            o[14] = hp;
            o[15] = hy;
        },
        br = s(t * 1.5) * 0.02,
        LR = [0, 0.05, 0],
        ps = a.ov || a.ps,
        lk = s(t * 0.43) * 0.35 * (s(t * 0.19) > 0 ? 1 : 0.2);
    const sit = (r, l, hip, lean, hp, hy) => S(r, l, [-1.5, 0.07, 1.48], [-1.5, 0.07, 1.48], hip, lean, hp, hy);
    switch (ps) {
        case 'walk': {
            const f = a.ph * (a.mv > 3 ? 2.5 : 4.1),
                A = a.mv > 3 ? 0.85 : 0.5,
                w = s(f),
                c = Math.cos(f),
                kR = Math.max(0, c) * A * 1.5,
                kL = Math.max(0, -c) * A * 1.5,
                cr = a.carry;
            S(
                cr ? [-0.95, 0.02, -0.75] : [w * A * 0.9, 0.08, -0.25 - (a.mv > 3 ? 1 : 0)],
                cr
                    ? cr === 'cup'
                        ? [-w * A, 0.08, -0.2]
                        : [-0.95, 0.02, -0.75]
                    : [-w * A * 0.9, 0.08, -0.25 - (a.mv > 3 ? 1 : 0)],
                [-w * A, 0, kR],
                [w * A, 0, kL],
                0.56 + Math.abs(c) * 0.02 - 0.015,
                a.mv > 3 ? 0.16 : 0.03,
                0,
                0
            );
            break;
        }
        case 'type': {
            const k = s(t * 0.31) > -0.5;
            sit(
                [-0.72 + br, -0.06, k ? -0.72 + s(t * 11) * 0.05 : -0.5],
                [-0.72, -0.06, k ? -0.72 + s(t * 9 + 2) * 0.05 : -1.5],
                0.575,
                0.06,
                k ? 0.1 : -0.08,
                lk * 0.8
            );
            if (!k) o[13] = -0.06;
            break;
        }
        case 'sit':
            sit([-0.42, 0.02, -0.55], [-0.42, 0.02, -0.55], 0.575, 0, 0.05, lk);
            break;
        case 'ride': {
            const z = s(t * 0.13) > 0.35;
            sit([-0.42, 0, -0.6], [-0.42, 0, -0.6], 0.575, 0, z ? 0.42 + br : 0.05, z ? 0 : lk);
            break;
        }
        case 'craft':
            sit(
                [-0.8 + s(t * 5) * 0.06, -0.12, -0.62 + s(t * 5) * 0.1],
                [-0.78, -0.1, -0.66],
                0.575,
                0.22,
                0.3,
                s(t * 0.4) * 0.15
            );
            break;
        case 'eat': {
            const u = (t * 0.33) % 1,
                m = u > 0.35 && u < 0.6 ? s(((u - 0.35) / 0.25) * Math.PI) : 0;
            sit(
                [-0.7 - m * 0.55, -0.08, -0.75 - m * 0.95],
                [-0.72, -0.05, -0.68],
                0.575,
                0.14 - m * 0.06,
                0.18 - m * 0.1,
                lk * 0.5
            );
            break;
        }
        case 'sleep':
            S([0.05, 0.1, 0], [0.05, 0.1, 0], [0, 0.04, 0.05], [0, 0.04, 0.05], 0.56, 0, 0.05, 0);
            break;
        case 'guard':
            S([0.42, 0.1, -0.5], [0.42, 0.1, -0.5], [0, 0.13, 0], [0, 0.13, 0], 0.553, br * 0.5, 0, lk);
            break;
        case 'wait':
            S(
                [0.03, 0.06, -0.08],
                n % 2 ? [-0.55, -0.12, -1.55] : [0.03, 0.06, -0.08],
                LR,
                LR,
                0.56,
                br * 0.4,
                n % 2 ? 0.34 : 0,
                n % 2 ? 0 : lk
            );
            break;
        case 'note':
            S(
                [-0.62, -0.14, -1.05 + s(t * 7) * 0.05],
                [-0.6, -0.1, -1.15],
                LR,
                LR,
                0.56,
                0.03,
                0.3 - (s(t * 0.5) > 0.5 ? 0.3 : 0),
                s(t * 0.5) > 0.5 ? lk : 0
            );
            break;
        case 'work': {
            const u = s(t * 3.1);
            S(
                [-1.15 + u * 0.18, -0.05, -0.55 - u * 0.2],
                [-1.0, 0.02, -0.7],
                [0.05, 0.06, 0.05],
                [-0.1, 0.06, 0.12],
                0.555,
                0.12,
                0.05,
                s(t * 0.6) * 0.2
            );
            break;
        }
        case 'cook': {
            const u = s(t * 4.2);
            S(
                [-0.85 + u * 0.12, -0.12 + Math.cos(t * 4.2) * 0.1, -0.75],
                [-0.72, 0, -0.8],
                LR,
                LR,
                0.56,
                0.08,
                0.22 - (s(t * 0.45) > 0.6 ? 0.25 : 0),
                lk * 0.6
            );
            break;
        }
        case 'mop': {
            const u = s(t * 2.3);
            S(
                [-0.75 + u * 0.28, -0.1, -0.55],
                [-0.55 + u * 0.28, -0.18, -0.95],
                [0.15 + u * 0.1, 0.08, 0.1],
                [-0.2 + u * 0.1, 0.08, 0.15],
                0.548,
                0.2,
                0.18,
                u * 0.15
            );
            break;
        }
        case 'smoke': {
            const u = (t * 0.115) % 1,
                m = u < 0.26 ? s(Math.min(1, u / 0.07) * CRW_H) * (u > 0.2 ? (0.26 - u) / 0.06 : 1) : 0;
            S(
                [-0.35 - m * 0.55, -0.02 - m * 0.16, -0.85 - m * 1.35],
                [0.03, 0.06, -0.15],
                LR,
                [-0.18, 0.05, 0.3],
                0.556,
                -0.04,
                u > 0.28 && u < 0.38 ? -0.28 : 0.05,
                lk
            );
            break;
        }
        case 'talk': {
            const on = a.spk,
                u = s(t * 3.3);
            S(
                on ? [-0.62 + u * 0.22, 0.12, -1.0 + u * 0.2] : [0.03, 0.06, -0.12],
                on ? [-0.2, 0.08, -0.5 + s(t * 2.1) * 0.2] : [-0.5, -0.2, -1.55],
                LR,
                LR,
                0.56,
                on ? 0.03 : 0,
                on ? u * 0.05 : 0.04 + Math.max(0, s(t * 2.2)) * 0.12,
                0
            );
            break;
        }
        case 'attn':
            S([0, 0.01, -0.02], [0, 0.01, -0.02], [0, 0.0, 0], [0, 0.0, 0], 0.563, -0.02, -0.03, 0);
            break;
        case 'bow':
            S([-0.1, 0.02, 0], [-0.1, 0.02, 0], [0, 0, 0], [0, 0, 0], 0.56, 0.62, 0.2, 0);
            break;
        case 'nod':
            S([0, 0.02, -0.05], [0, 0.02, -0.05], LR, LR, 0.56, 0.1, 0.34, 0);
            break;
        case 'salute':
            S([-1.35, 0.55, -1.95], [0, 0.01, -0.02], [0, 0, 0], [0, 0, 0], 0.563, -0.02, 0, 0);
            break;
        case 'hold':
            S(
                [-0.95, 0.02, -0.75],
                a.carry === 'cup' ? [0.02, 0.05, -0.1] : [-0.95, 0.02, -0.75],
                LR,
                LR,
                0.56,
                0.03,
                0.05,
                0
            );
            break;
        case 'give':
            S(
                [-1.3, 0.02, -0.25],
                a.carry === 'cup' ? [0.02, 0.05, -0.1] : [-1.3, 0.02, -0.25],
                LR,
                LR,
                0.56,
                0.12,
                0.1,
                0
            );
            break;
        case 'point':
            S([-1.45, 0.25, -0.05], [0.02, 0.05, -0.1], LR, LR, 0.56, 0, 0, 0.25);
            break;
        case 'clap': {
            const u = Math.max(0, s(t * 15));
            S([-0.98, -0.16 + u * 0.2, -0.92], [-0.98, -0.16 + u * 0.2, -0.92], LR, LR, 0.56, 0.03, 0, 0);
            break;
        }
        case 'banzai':
            S([-2.95, 0.16, -0.08], [-2.95, 0.16, -0.08], [0, 0.06, 0], [0, 0.06, 0], 0.575, -0.05, -0.22, 0);
            break;
        case 'bye':
            S([-2.55, 0.3 + s(t * 8) * 0.22, -0.45], [0.03, 0.06, -0.1], LR, LR, 0.56, 0.02, 0, 0);
            break;
        case 'peace':
            S([-1.55, 0.35, -1.95], [0.2, 0.25, -1.5], LR, LR, 0.56, 0.02, -0.04, 0.12);
            break;
        case 'massage': {
            const u = s(t * 5.5);
            S(
                [-1.28 + u * 0.07, -0.06, -0.3],
                [-1.28 - u * 0.07, -0.06, -0.3],
                LR,
                [-0.15, 0.05, 0.2],
                0.555,
                0.1 + u * 0.02,
                0.16,
                0
            );
            break;
        }
        case 'gym': {
            const q = (T * 0.55) % 4,
                u = 0.5 - 0.5 * Math.cos(T * 0.55 * 2 * Math.PI);
            if (q < 1) S([0, 0.1 + u * 1.5, 0], [0, 0.1 + u * 1.5, 0], LR, LR, 0.56, 0, 0, 0);
            else if (q < 2)
                S([-3.0 * u, 0.1, 0], [-3.0 * u, 0.1, 0], LR, LR, 0.56 + u * 0.012, -0.04 * u, -0.25 * u, 0);
            else if (q < 3)
                S(
                    [-1.5, 0.1, 0],
                    [-1.5, 0.1, 0],
                    [-0.95 * u, 0.1, 1.75 * u],
                    [-0.95 * u, 0.1, 1.75 * u],
                    0.56 - 0.16 * u,
                    0.12 * u,
                    0,
                    0
                );
            else S([-0.4 * u, 0.15, 0], [-0.4 * u, 0.15, 0], LR, LR, 0.56, 0.75 * u, 0.2 * u, 0);
            break;
        }
        case 'dance': {
            const q = Math.floor(T * 0.5) % 4,
                u = s(T * 6.28),
                v = Math.abs(u),
                w = u > 0;
            if (q === 0)
                S(
                    w ? [-2.7, 0.3, -0.2] : [-0.4, 0.3, -1.4],
                    w ? [-0.4, 0.3, -1.4] : [-2.7, 0.3, -0.2],
                    [-v * 0.3, 0.1, v * 0.5],
                    [-v * 0.3, 0.1, v * 0.5],
                    0.56 - v * 0.03,
                    0,
                    0,
                    u * 0.3
                );
            else if (q === 1)
                S(
                    [-1.2, 0.5 + u * 0.4, -0.7],
                    [-1.2, 0.5 - u * 0.4, -0.7],
                    [w ? -0.7 : 0, 0.1, w ? 1.1 : 0],
                    [w ? 0 : -0.7, 0.1, w ? 0 : 1.1],
                    0.56,
                    0.02,
                    0,
                    0
                );
            else if (q === 2)
                S(
                    [-1.5, 0.1, -1.2 + u * 0.8],
                    [-1.5, 0.1, -1.2 - u * 0.8],
                    [-v * 0.3, 0.12, v * 0.5],
                    [-v * 0.3, 0.12, v * 0.5],
                    0.56 - v * 0.03,
                    0.05,
                    0,
                    u * 0.2
                );
            else
                S(
                    [-2.9, 0.1 + v * 0.4, 0],
                    [-2.9, 0.1 + v * 0.4, 0],
                    [0, 0.1 + v * 0.1, 0],
                    [0, 0.1 + v * 0.1, 0],
                    0.56 + v * 0.02,
                    0,
                    -0.2,
                    0
                );
            break;
        }
        case 'duck':
            S(
                [-2.35, -0.3, -1.55],
                [-2.35, -0.3, -1.55],
                [-1.75, 0.12, 2.35],
                [-1.35, 0.12, 2.25],
                0.28,
                0.62,
                0.45,
                s(t * 17) * 0.05
            );
            break;
        default:
            S([0.03, 0.06, -0.1 + br], [0.03, 0.06, -0.1 - br], LR, LR, 0.56, br * 0.4, 0, lk);
    }
}

function crwGeo(list, flat) {
    const P = [],
        C = [],
        I = [],
        U = [],
        v = new THREE.Vector3(),
        n = new THREE.Vector3(),
        c = new THREE.Color(),
        N = new THREE.Matrix3();
    for (const [g, col, m] of list) {
        const b = P.length / 3,
            p = g.attributes.position,
            q = g.attributes.normal;
        if (m) N.getNormalMatrix(m);
        c.set(col);
        for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i);
            n.fromBufferAttribute(q, i);
            if (m) {
                v.applyMatrix4(m);
                n.applyMatrix3(N).normalize();
            }
            P.push(v.x, v.y, v.z);
            const s = flat ? 1 : 0.66 + 0.26 * n.y + 0.16 * n.z + 0.04 * n.x;
            C.push(c.r * s, c.g * s, c.b * s);
            if (g.attributes.uv) U.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
            else U.push(0, 0);
        }
        const x = g.index;
        if (x) for (let i = 0; i < x.count; i++) I.push(b + x.getX(i));
        else for (let i = 0; i < p.count; i++) I.push(b + i);
        g.dispose();
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    G.setIndex(I);
    return G;
}
const crwM = (x, y, z, rx, ry, rz, sx, sy, sz) =>
    new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
        new THREE.Vector3(sx || 1, sy || 1, sz || 1)
    );
function crwBuild() {
    const g = (crw.g = new THREE.Group());
    g.userData.hqKeep = g.userData.noCull = true;
    lobbyGroup.add(g);
    const B = BODY,
        Box = (x, y, z) => new THREE.BoxGeometry(x, y, z),
        Cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 12),
        Sph = (r, a, b) => new THREE.SphereGeometry(r, a || 20, b || 14),
        mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }),
        blk = new THREE.MeshBasicMaterial({ color: 0x050608, side: THREE.BackSide, fog: false });
    const inst = (G, n, m) => {
            const q = new THREE.InstancedMesh(G, m || mat, n);
            q.frustumCulled = false;
            q.raycast = () => {};
            q.userData.noMerge = true;
            q.count = 0;
            g.add(q);
            return q;
        },
        col = (q, n) => {
            q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
            return q;
        },
        out = (G, q) => {
            const o = inst(G, q.instanceMatrix.count, blk);
            o.instanceMatrix = q.instanceMatrix;
            q.userData.out = o;
            return q;
        };
    const W = '#e6e9ec',
        J = '#9aa4ae',
        JD = '#6b7580',
        K = '#14161a',
        R = B.headR,
        M = (crw.m = {}),
        N = CRW.length;
    M.head = out(Sph(R + 0.022), col(inst(crwGeo([[Sph(R), W]]), N), N));
    const dome = (r, y) => {
        const s = new THREE.SphereGeometry(r, 20, 7, 0, 6.2832, 0, 1.28);
        return [s, '#2a323c', crwM(0, y, 0, 0, 0, 0, 1, 0.92, 1)];
    };
    M.cap = out(
        crwGeo([
            [new THREE.SphereGeometry(R + 0.052, 20, 7, 0, 6.2832, 0, 1.3), K, crwM(0, 0.01, 0, 0, 0, 0, 1, 0.93, 1)],
        ]),
        col(
            inst(
                crwGeo([
                    dome(R + 0.026, 0.012),
                    [Cyl(R + 0.02, R + 0.02, 0.05, 20), '#232a33', crwM(0, 0.112, 0)],
                    [Cyl(0.21, 0.21, 0.022, 18), '#1b2027', crwM(0, 0.1, 0.27, 0.16, 0, 0, 1.15, 1, 0.75)],
                    [Sph(0.03, 8, 6), '#1b2027', crwM(0, 0.33, 0)],
                ]),
                N
            ),
            N
        )
    );
    M.line = col(inst(crwGeo([[Cyl(R + 0.029, R + 0.031, 0.036, 22), '#ffffff', crwM(0, 0.142, -0.002)]], true), N), N);
    M.visor = col(
        inst(
            crwGeo(
                [
                    [
                        new THREE.CylinderGeometry(R + 0.016, R + 0.012, 0.135, 18, 1, false, -1.05, 2.1),
                        '#101720',
                        crwM(0, 0.018, 0),
                    ],
                    [
                        new THREE.CylinderGeometry(R + 0.019, R + 0.018, 0.028, 14, 1, true, -0.85, 0.75),
                        '#4f7f9c',
                        crwM(0, 0.052, 0),
                    ],
                ],
                true
            ),
            N
        ),
        N
    );
    M.eyes = col(
        inst(
            crwGeo(
                [-1, 1].map((s) => [
                    Sph(0.032, 8, 6),
                    '#15181d',
                    crwM(s * 0.105, 0.01, R - 0.022, 0, 0, 0, 1, 1.5, 0.5),
                ]),
                true
            ),
            N
        ),
        N
    );
    M.torso = out(
        Box(B.tw * 1.07, B.th * 1.07, B.td * 1.14),
        col(
            inst(
                crwGeo([
                    [Box(B.tw, B.th, B.td), J],
                    [Box(B.tw + 0.006, 0.055, B.td + 0.008), '#22272e', crwM(0, -B.th / 2 + 0.04, 0)],
                    [Box(0.07, 0.045, 0.012), '#c9ced4', crwM(0, -B.th / 2 + 0.04, B.td / 2 + 0.008)],
                    [Box(0.02, B.th * 0.82, 0.006), JD, crwM(0, 0.03, B.td / 2 + 0.002)],
                    [Box(0.24, 0.05, B.td + 0.012), JD, crwM(0, B.th / 2 - 0.022, 0)],
                    ...[-1, 1].map((s) => [Box(0.13, 0.1, 0.012), JD, crwM(s * 0.13, -0.065, B.td / 2 + 0.004)]),
                    ...[-1, 1].map((s) => [Sph(0.082, 10, 8), J, crwM(s * (B.tw / 2 + 0.025), B.th / 2 - 0.085, 0)]),
                ]),
                N
            ),
            N
        )
    );
    const limb = (r, h, c, e) =>
            crwGeo(
                [
                    [Cyl(r[0], r[1], h, 10), c, crwM(0, -h / 2, 0)],
                    [Sph(r[0] * 1.02, 10, 8), c],
                ].concat(e || [])
            ),
        ol = (r, h) => {
            const q = Cyl(r[0] + 0.019, r[1] + 0.019, h + 0.02, 10);
            q.applyMatrix4(crwM(0, -h / 2, 0));
            return q;
        },
        al = B.th * 0.675,
        ul = B.hipY || 0.56;
    crw.al = al;
    crw.ul = ul * 0.52;
    crw.ll = ul * 0.48;
    M.ua = out(ol(B.ua, al), col(inst(limb([0.062, 0.056], al, J), N * 2), N * 2));
    M.la = out(
        ol(B.la, al - 0.02),
        col(
            inst(
                limb([0.054, 0.046], al - 0.02, J, [
                    [Cyl(0.052, 0.052, 0.03, 10), JD, crwM(0, -al + 0.05, 0)],
                    [Box(0.078, 0.11, 0.074), W, crwM(0, -al - 0.025, 0)],
                ]),
                N * 2
            ),
            N * 2
        )
    );
    M.ul = out(ol(B.ul, crw.ul), col(inst(limb([0.076, 0.066], crw.ul, '#3c444e'), N * 2), N * 2));
    M.ll = out(
        ol(B.ll, crw.ll - 0.02),
        col(
            inst(
                limb([0.064, 0.056], crw.ll - 0.05, '#3c444e', [
                    [Box(0.115, 0.085, 0.2), K, crwM(0, -crw.ll + 0.043, 0.03)],
                    [Cyl(0.066, 0.066, 0.08, 10), K, crwM(0, -crw.ll + 0.12, 0)],
                ]),
                N * 2
            ),
            N * 2
        )
    );
    M.band = col(inst(crwGeo([[Cyl(0.07, 0.068, 0.085, 12), '#ffffff', crwM(0, -al * 0.55, 0)]], true), N), N);
    const c = document.createElement('canvas');
    c.width = c.height = 640;
    const k = c.getContext('2d');
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    CRW.forEach((q, i) => {
        const x = (i % 5) * 128 + 64,
            y = Math.floor(i / 5) * 128 + 64;
        k.font = '900 86px sans-serif';
        k.lineWidth = 9;
        k.strokeStyle = '#eef2f5';
        k.strokeText(crwNo(q.n), x, y + 2);
        k.fillStyle = '#12161b';
        k.fillText(crwNo(q.n), x, y + 2);
    });
    const tx = new THREE.CanvasTexture(c);
    tx.anisotropy = 4;
    const nm = new THREE.MeshBasicMaterial({ map: tx, alphaTest: 0.45, fog: false });
    nm.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nattribute vec2 aIx;')
            .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUv = vUv * 0.2 + aIx;');
    };
    const pl = (w, x, y, z, ry) => {
            const q = new THREE.PlaneGeometry(w, w);
            return [q, '#ffffff', crwM(x, y, z, 0, ry)];
        },
        ng = crwGeo([pl(0.36, 0, 0.02, -B.td / 2 - 0.008, Math.PI), pl(0.13, 0.125, 0.095, B.td / 2 + 0.009, 0)], true);
    M.num = inst(ng, N, nm);
    ng.setAttribute('aIx', (crw.ix = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2)));
    col(M.num, N);
    const pr = (k2, L, n) => {
        M[k2] = col(inst(crwGeo(L), n || N), n || N);
    };
    pr(
        'box',
        [
            [Box(0.46, 0.34, 0.36), '#8a6a44'],
            [Box(0.47, 0.03, 0.1), '#c9b58c', crwM(0, 0.16, 0)],
        ],
        6
    );
    pr(
        'chair',
        [
            [Box(0.42, 0.04, 0.4), '#39424d', crwM(0, 0.44, 0)],
            [Box(0.42, 0.26, 0.03), '#39424d', crwM(0, 0.78, 0.2)],
            ...[-1, 1].flatMap((s) => [
                [Cyl(0.013, 0.013, 0.92, 6), '#aab2ba', crwM(s * 0.2, 0.45, 0.06, 0.33)],
                [Cyl(0.013, 0.013, 0.62, 6), '#aab2ba', crwM(s * 0.2, 0.24, -0.04, -0.62)],
            ]),
        ],
        18
    );
    pr(
        'cup',
        [
            [Cyl(0.042, 0.033, 0.1, 10), '#f2f4f5'],
            [Cyl(0.036, 0.036, 0.004, 10), '#4a2c18', crwM(0, 0.047, 0)],
            [Cyl(0.0435, 0.039, 0.04, 10), '#d8742a'],
        ],
        8
    );
    pr(
        'pad',
        [
            [Box(0.2, 0.015, 0.27), '#c9a878'],
            [Box(0.17, 0.017, 0.22), '#f4f5f2', crwM(0, 0.002, -0.01)],
        ],
        10
    );
    pr(
        'mop',
        [
            [Cyl(0.014, 0.014, 1.3, 6), '#c9b58c', crwM(0, 0.25, 0)],
            [Box(0.36, 0.05, 0.1), '#e8eaec', crwM(0, -0.42, 0)],
        ],
        2
    );
    pr('cig', [[Cyl(0.0055, 0.0055, 0.075, 6), '#f4f1ea', crwM(0, 0, 0, CRW_H)]], 12);
    M.fire = col(inst(crwGeo([[Sph(0.0085, 6, 5), '#ff7a2a']], true), 12), 12);
    const sh = hqTex(64, 64, (q) => {
            const r = q.createRadialGradient(32, 32, 4, 32, 32, 31);
            r.addColorStop(0, 'rgba(0,0,0,.55)');
            r.addColorStop(1, 'rgba(0,0,0,0)');
            q.clearRect(0, 0, 64, 64);
            q.fillStyle = r;
            q.fillRect(0, 0, 64, 64);
        }),
        sg = new THREE.PlaneGeometry(0.9, 0.9);
    sg.rotateX(-CRW_H);
    M.shade = inst(sg, N, new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false, fog: false }));
    crw.smk = [];
    for (let i = 0; i < 14; i++) {
        const q = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: dpSoft(),
                color: 0,
                blending: THREE.AdditiveBlending,
                transparent: true,
                depthWrite: false,
                fog: false,
            })
        );
        q.visible = false;
        q.raycast = () => {};
        q.userData.noMerge = true;
        g.add(q);
        crw.smk.push({ s: q, t: 9 });
    }
    crw.a = CRW.map((c2) => ({
        c: c2,
        on: false,
        k: '',
        q: [],
        x: 0,
        z: 0,
        h: 0,
        yw: 0,
        yaw: 0,
        ps: 'stand',
        o: new Float32Array(20),
        L: [],
        mv: 0,
        ph: 0,
        arr: false,
    }));
}

function crwNo(n) {
    return String(n).padStart(2, '0');
}
const _cA = new THREE.Matrix4(),
    _cB = new THREE.Matrix4(),
    _cC = new THREE.Matrix4(),
    _cD = new THREE.Matrix4(),
    _cE = new THREE.Euler(),
    _cV = new THREE.Vector3(),
    _cW = new THREE.Vector3(),
    _cCol = new THREE.Color();
function crwRT(m, x, y, z, rx, ry, rz) {
    _cE.set(rx || 0, ry || 0, rz || 0, 'YXZ');
    m.makeRotationFromEuler(_cE);
    m.setPosition(x, y, z);
    return m;
}

function crwDraw(T, dt) {
    const M = crw.m,
        n = {};
    for (const k in M) n[k] = 0;
    const put = (k, m, r, g, b) => {
            const q = M[k],
                i = n[k]++;
            if (i >= q.instanceMatrix.count) return;
            q.setMatrixAt(i, m);
            if (q.instanceColor) q.instanceColor.setXYZ(i, r, g, b);
        },
        B = BODY,
        cam = camera.position,
        mz = trnZone(player.position),
        ride = trn.on && trn.t[trn.on.l] < ST.ride;
    for (const a of crw.a) {
        a.vis = false;
        if (!a.on) continue;
        let x = AK.x + a.x,
            y = AK.y1 + a.h,
            z = a.z;
        const w = a.w,
            Z = crwZ(a),
            at = w.at;
        if (w.tr !== undefined && a.arr) {
            const G = trn.tr[w.tr];
            if (!G || !G.g.visible) continue;
            if (ride && trn.on.l !== w.tr) continue;
            x = AK.x + crwSeatAt(a.c, w.tr, 'A').seat.x;
            y = G.g.position.y;
            z = G.g.position.z + crwTrain(a.c, w.tr).dz;
        } else if (Z === 'H') {
            if (mz !== 'H') continue;
        } else {
            const G = trn.g[Z];
            if (!G || !G.visible) continue;
            y += G.position.y;
            z += G.position.z;
        }
        {
            const up =
                a.ov && a.ov !== 'duck' && a.arr && a.ps === 'type' && Z === 'H' && a.z > 128 && Math.abs(a.x) < 34;
            a.sd = (a.sd || 0) + ((up ? 1 : 0) - (a.sd || 0)) * Math.min(1, dt * 6);
            if (a.sd > 0.01) {
                let c = 0,
                    e = 9;
                for (const q of CMR_DESK)
                    if (Math.abs(q - a.x) < e) {
                        e = Math.abs(q - a.x);
                        c = q;
                    }
                x += Math.sign(c - a.x) * 0.58 * a.sd;
            }
        }
        const dx = x - cam.x,
            dz = z - cam.z,
            d = Math.hypot(dx, dz, y - cam.y);
        if (d > 95) continue;
        if (mz === 'H' && Z === 'H' && cam.z > 128 !== z > 92 && d > 40) continue;
        a.vis = true;
        a.d = d;
        a.wx = x;
        a.wy = y;
        a.wz = z;
        const lie = a.ps === 'sleep' && a.arr && !a.ov,
            seat = a.arr && /^(type|sit|ride|craft|eat)$/.test(a.ov || a.ps);
        let tg = a.face !== undefined ? a.face : a.yw,
            dy = ((((tg - a.yaw + Math.PI) % 6.2832) + 6.2832) % 6.2832) - Math.PI;
        a.yaw += a.cold ? 0 : dy * Math.min(1, dt * 7);
        if (!a.seen) {
            a.yaw = tg;
        }
        const o = a.o;
        crwPose(a, T, _cwZ);
        const f = a.seen ? Math.min(1, dt * 9) : 1;
        a.seen = true;
        for (let i = 0; i < 16; i++) o[i] += (_cwZ[i] - o[i]) * f;
        const Lt = arkLit({ x: x, y: y + 0.1, z: z }),
            am = ark.mat ? ark.mat.color : null,
            hall = Z === 'H' && a.z > 128 && Math.abs(a.x) < 34,
            li = Math.min(1.05, Z !== 'H' ? 0.72 : hall ? 0.66 : Lt * 1.45 + 0.18),
            uL = cmr.uL.value,
            hk = (v) => (hall ? 1 + (v - 1) * (v > 1 ? 0.085 : 0.5) : 1),
            r = li * (am ? am.r : 1) * (hall ? 0.95 : 1) * hk(uL.x),
            g = li * (am ? am.g : 1) * hk(uL.y),
            b = li * (am ? am.b : 1) * (hall ? 1.08 : 1) * hk(uL.z);
        if (lie) {
            crwRT(_cA, x + 0.82, y + 0.62, z, -CRW_H, CRW_H, 0);
            _cA.premultiply(crwRT(_cB, 0, 0, 0));
        } else crwRT(_cA, x, y, z, 0, a.yaw, 0);
        if (!lie) {
            crwRT(_cB, x, y + 0.015 + (seat ? 0 : 0), z, 0, 0, 0);
            M.shade.setMatrixAt(n.shade++, _cB);
        }
        const hip = o[12],
            ln = o[13],
            sy = B.th;
        crwRT(_cB, 0, hip, 0, ln);
        _cB.premultiply(_cA);
        crwRT(_cC, 0, 0.77 - 0.56, 0);
        _cC.premultiply(_cB);
        put('torso', _cC, r, g, b);
        M.num.setMatrixAt(n.num, _cC);
        M.num.instanceColor.setXYZ(n.num, r * 1.15, g * 1.15, b * 1.15);
        crw.ix.setXY(n.num, (a.c.i % 5) / 5, 0.8 - Math.floor(a.c.i / 5) / 5);
        n.num++;
        crwRT(_cD, 0, B.headY - 0.56 - 0.02, 0.01, o[14], o[15] + (a.hy || 0));
        _cD.premultiply(_cB);
        put('head', _cD, r, g, b);
        put('cap', _cD, r, g, b);
        _cCol.set(CRW_DEP[a.c.d]);
        const q = Math.min(1, li * 1.1 + 0.1);
        put('line', _cD, _cCol.r * q, _cCol.g * q, _cCol.b * q);
        put(
            a.c.d === 5 ? 'eyes' : 'visor',
            _cD,
            a.c.d === 5 ? r : Math.max(0.5, r),
            a.c.d === 5 ? g : Math.max(0.5, g),
            a.c.d === 5 ? b : Math.max(0.5, b)
        );
        for (const s of [0, 1]) {
            const e = s ? 1 : -1,
                j = s * 3;
            crwRT(_cC, e * (B.tw / 2 + 0.028), 0.917 - 0.56, 0, o[j], 0, e * o[j + 1]);
            _cC.premultiply(_cB);
            put('ua', _cC, r, g, b);
            if (s) put('band', _cC, _cCol.r * q, _cCol.g * q, _cCol.b * q);
            crwRT(_cD, 0, -crw.al, 0, o[j + 2]);
            _cD.premultiply(_cC);
            put('la', _cD, r, g, b);
            _cV.set(0, -crw.al - 0.05, 0).applyMatrix4(_cD);
            if (s) a.hl = (a.hl || new THREE.Vector3()).copy(_cV);
            else {
                a.hr = (a.hr || new THREE.Vector3()).copy(_cV);
                if (a.ps === 'smoke' && a.arr && !a.ov) {
                    crwRT(_cC, 0.02, -crw.al - 0.09, 0.05);
                    _cC.premultiply(_cD);
                    put('cig', _cC, r, g, b);
                    crwRT(_cC, 0.02, -crw.al - 0.09, 0.088);
                    _cC.premultiply(_cD);
                    M.fire.setMatrixAt(n.fire++, _cC);
                    a.tip = (a.tip || new THREE.Vector3()).setFromMatrixPosition(_cC);
                }
            }
        }
        for (const s of [0, 1]) {
            const e = s ? 1 : -1,
                j = 6 + s * 3;
            crwRT(_cC, e * B.legX, hip, 0, o[j], 0, e * o[j + 1]);
            _cC.premultiply(_cA);
            put('ul', _cC, r, g, b);
            crwRT(_cD, 0, -crw.ul, 0, o[j + 2]);
            _cD.premultiply(_cC);
            put('ll', _cD, r, g, b);
        }
        const cy =
                a.carry ||
                (a.arr && !a.ov ? { note: 'pad', mop: 'mop' }[a.ps] : null) ||
                (!a.arr && a.w.box ? 'box' : null),
            mx = (a.hl.x + a.hr.x) / 2,
            my = (a.hl.y + a.hr.y) / 2,
            mz2 = (a.hl.z + a.hr.z) / 2,
            sn = Math.sin(a.yaw),
            cs = Math.cos(a.yaw);
        if (cy === 'box') put('box', crwRT(_cC, mx + sn * 0.06, my + 0.1, mz2 + cs * 0.06, 0, a.yaw), r, g, b);
        else if (cy === 'chair')
            put('chair', crwRT(_cC, mx - sn * 0.02, my - 0.42, mz2 - cs * 0.02, 0, a.yaw + Math.PI), r, g, b);
        else if (cy === 'cup') put('cup', crwRT(_cC, a.hr.x + sn * 0.03, a.hr.y + 0.05, a.hr.z + cs * 0.03), r, g, b);
        else if (cy === 'pad')
            put(
                'pad',
                crwRT(_cC, a.hl.x + sn * 0.05, a.hl.y + 0.03, a.hl.z + cs * 0.05, -0.45, a.yaw + Math.PI),
                r,
                g,
                b
            );
        else if (cy === 'mop')
            put('mop', crwRT(_cC, mx + sn * 0.05, my - 0.02, mz2 + cs * 0.05, -0.42, a.yaw), r, g, b);
        if (a.mv && d < 15) {
            const k = Math.floor((a.ph * (a.mv > 3 ? 2.5 : 4.1)) / Math.PI);
            if (k !== a.stp) {
                a.stp = k;
                crwStepSnd(x, y, z, a.mv > 3 ? 1.3 : 0.8);
            }
        }
    }
    for (const c of crw.ch)
        if (Math.hypot(AK.x + c.x - cam.x, c.z - cam.z) < 70 && Math.abs(AK.y1 + c.h - player.position.y) < 16) {
            const v = ark.mat ? ark.mat.color : { r: 1, g: 1, b: 1 };
            put('chair', crwRT(_cC, AK.x + c.x, AK.y1 + c.h, c.z, 0, c.yaw), 0.75 * v.r, 0.75 * v.g, 0.75 * v.b);
        }
    for (const k in M) {
        const q = M[k];
        q.count = Math.min(n[k], q.instanceMatrix.count);
        q.visible = q.count > 0;
        q.instanceMatrix.needsUpdate = true;
        if (q.instanceColor) q.instanceColor.needsUpdate = true;
        if (q.userData.out) {
            q.userData.out.count = q.count;
            q.userData.out.visible = q.visible;
        }
    }
    crw.ix.needsUpdate = true;
    for (const p of crw.smk) {
        p.t += dt;
        const u = p.t / 2.6;
        if (u >= 1) {
            p.s.visible = false;
            continue;
        }
        p.s.visible = true;
        p.s.position.y += dt * 0.24;
        p.s.position.x += dt * 0.05;
        const k = 0.1 * Math.sin(Math.min(1, u * 1.1) * Math.PI);
        p.s.material.color.setRGB(k, k, k * 1.08);
        const s = 0.08 + u * 0.5;
        p.s.scale.set(s, s, 1);
    }
    if ((crw.smT = (crw.smT || 0) - dt) < 0) {
        crw.smT = 0.5;
        const L = crw.a.filter((a) => a.vis && a.tip && a.ps === 'smoke' && a.arr && a.d < 22);
        if (L.length) {
            const a = L[Math.floor(Math.random() * L.length)],
                p = crw.smk.find((q) => q.t > 2.6);
            if (p) {
                p.t = 0;
                const u = ((T + a.c.i * 1.7) * 0.115) % 1;
                if (u > 0.28 && u < 0.38)
                    p.s.position.set(a.wx + Math.sin(a.yaw) * 0.45, a.wy + 1.32, a.wz + Math.cos(a.yaw) * 0.45);
                else p.s.position.copy(a.tip);
            }
        }
    }
}

function crwStepSnd(x, y, z, v) {
    const p = player.position,
        d = Math.hypot(p.x - x, p.y - y, p.z - z),
        k = v * Math.max(0, 1 - d / 15) * 0.1;
    if (k < 0.004) return;
    try {
        gunAudio.init();
        const c = gunAudio.ctx,
            t = c.currentTime;
        if (c.state !== 'running') return;
        if (!crw.nb) {
            const n = Math.floor(c.sampleRate * 0.09),
                b = (crw.nb = c.createBuffer(1, n, c.sampleRate)),
                q = b.getChannelData(0);
            for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
        }
        const s = c.createBufferSource(),
            f = c.createBiquadFilter(),
            g = c.createGain();
        s.buffer = crw.nb;
        s.playbackRate.value = 0.8 + Math.random() * 0.4;
        f.type = 'lowpass';
        f.frequency.value = 900;
        g.gain.value = k;
        s.connect(f);
        f.connect(g);
        g.connect(gunAudio.destination);
        s.start(t);
    } catch (e) {}
}
