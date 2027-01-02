function trnCarRoom(end) {
    return {
        lamps: () =>
            [-6.3, -2.1, 2.1, 6.3]
                .map((z) => arkL(0, 2.15, z, 1.02, 4.8, 'f'))
                .concat([
                    arkL(-4.2, 2.6, -5, 0.26, 7, 'f'),
                    arkL(-4.2, 2.6, 5, 0.26, 7, 'f'),
                    arkL(4.2, 2.6, 0, 0.16, 8, 'f'),
                    arkL(0, 2.0, 15, 0.3, 7, 'f'),
                ]),
        amb: [0.06, 0.072, 0.09],
        mat: trnMat(),
        fn: () => {
            const S = { seg: 0.8 },
                Z = 8.35,
                B = arkB,
                x0 = 1.38,
                x1 = 1.52,
                A = 0x3d454e,
                AD = 0x2a3037,
                IN = 0xa9b3bc;
            B(-x1, -0.1, -Z, x1, 0, Z, 0x4b535b, S);
            for (let z = -8; z < 8.3; z += 1.5) B(-1.3, 0, z, 1.3, 0.003, z + 0.02, 0x2f353b);
            B(-0.5, 0, -Z, 0.5, 0.004, Z, 0x59636c, S);
            for (const d of ST.door) B(-x0, 0, d - 0.75, -1.05, 0.006, d + 0.75, TC.yel);
            const side = (s, a, b) => {
                const n = Math.max(1, Math.round((b - a) / 1.7)),
                    w = (b - a) / n;
                B(s * x0, 0, a, s * x1, 0.88, b, IN, S);
                B(s * x0, 1.78, a, s * x1, 2.36, b, IN, S);
                for (let i = 0; i <= n; i++) {
                    const z = a + i * w;
                    B(s * x0, 0.88, Math.max(a, z - 0.14), s * x1, 1.78, Math.min(b, z + 0.14), IN, S);
                }
                B(s * (x0 - 0.02), 0.86, a, s * x0, 0.9, b, TC.or);
                trnGx(s * 1.45, 0.88, a, 1.78, b);
                B(s * x1, -0.42, a, s * (x1 + 0.1), 0.72, b, A, S);
                B(s * x1, 0.74, a, s * (x1 + 0.03), 0.84, b, TC.or);
                B(s * x1, 1.84, a, s * (x1 + 0.06), 2.34, b, A, S);
                for (let z = a + 0.5; z < b - 0.2; z += 1.15) {
                    B(s * (x1 + 0.1), -0.38, z, s * (x1 + 0.13), 0.68, z + 0.09, AD);
                    for (const y of [-0.28, 0.56])
                        B(s * (x1 + 0.1), y, z + 0.5, s * (x1 + 0.12), y + 0.06, z + 0.56, TC.steel);
                }
            };
            side(1, -Z, Z);
            side(-1, -Z, -5.05);
            side(-1, -3.45, 3.45);
            side(-1, 5.05, Z);
            for (const d of ST.door) {
                B(-x0, 2.06, d - 0.8, -x1 - 0.06, 2.36, d + 0.8, A, S);
                for (const e of [-0.82, 0.74]) B(-x0 + 0.02, 0, d + e, -x1 - 0.08, 2.1, d + e + 0.08, 0x59636c, S);
                B(-x0, -0.42, d - 0.8, -x1 - 0.1, -0.02, d + 0.8, A, S);
                B(-x1, 2.14, d - 0.04, -x1 - 0.09, 2.22, d + 0.04, 0xff7a30, { glow: true });
            }
            B(-x0, 2.36, -Z, x0, 2.4, Z, 0xc4ccd3, S);
            for (const s of [-1, 1]) {
                B(s * 0.5, 2.335, -Z + 0.2, s * 0.62, 2.36, Z - 0.2, TC.tube, { glow: true });
                arkQ(
                    [AK.x + s * (x1 + 0.08), AK.y1 + 2.34, -Z],
                    [AK.x + s * (x1 + 0.08), AK.y1 + 2.34, Z],
                    [AK.x + s * 1.15, AK.y1 + 2.86, Z],
                    [AK.x + s * 1.15, AK.y1 + 2.86, -Z],
                    [0, 0, 0].map((v, i) => (i === 1 ? 9 : i === 0 ? s * 9 : 0)),
                    A,
                    0.9
                );
                arkTube(s * 0.95, 2.93, -Z, s * 0.95, 2.93, Z, 0.06, AD, 6);
            }
            B(-1.15, 2.8, -Z, 1.15, 2.86, Z, AD, S);
            for (const z of [-5.4, 0, 5.4]) {
                B(-0.75, 2.86, z - 1.3, 0.75, 3.14, z + 1.3, A, S);
                for (let i = 0; i < 6; i++) B(-0.6, 3.14, z - 1.1 + i * 0.38, 0.6, 3.16, z - 0.95 + i * 0.38, AD);
            }
            B(-1.15, -0.62, -Z + 0.3, 1.15, -0.1, Z - 0.3, AD, S);
            for (const z of [-5.9, 5.9]) {
                B(-1.25, -0.84, z - 1.5, 1.25, -0.5, z + 1.5, 0x1d2126, S);
                for (const d of [-0.95, 0.95])
                    for (const s of [-1, 1]) {
                        arkTube(s * 0.66, -0.66, z + d, s * 0.8, -0.66, z + d, 0.4, 0x343a41, 14);
                        arkTube(s * 0.8, -0.66, z + d, s * 1.22, -0.66, z + d, 0.12, 0x59636c, 8);
                    }
            }
            B(-1.3, -0.95, -2.6, 1.3, -0.42, 2.6, A, S);
            const seat = (s, a, b) => {
                B(s * 0.86, 0.38, a, s * x0, 0.47, b, TC.seat, S);
                B(s * 1.27, 0.47, a, s * x0, 0.9, b, TC.seat, S);
                B(s * 0.98, 0.06, a + 0.05, s * x0, 0.38, b - 0.05, 0x3b434b, S);
                for (const z of [a, b]) {
                    B(s * 0.86, 0.38, z - 0.03, s * x0, 1.3, z + 0.03, 0x59636c);
                    arkTube(s * 0.84, 0, z, s * 0.84, 2.34, z, 0.018, 0xb9c2ca, 7);
                }
                for (let z = a + 0.55; z < b - 0.2; z += 0.55)
                    B(s * 0.855, 0.395, z - 0.006, s * 1.37, 0.475, z + 0.006, 0x223b50);
                ark.obs.push([Math.min(s * 0.86, s * 1.5), a, Math.max(s * 0.86, s * 1.5), b]);
            };
            seat(1, -7.3, -0.4);
            seat(1, 0.4, 7.3);
            seat(-1, -3.2, 3.2);
            for (const s of [-1, 1]) {
                arkTube(s * 0.8, 2.04, -7.4, s * 0.8, 2.04, 7.4, 0.016, 0xb9c2ca, 6);
                for (let z = -6.9; z < 7; z += 0.69) {
                    if (s < 0 && ST.door.some((d) => Math.abs(z - d) < 0.9)) continue;
                    B(s * 0.8 - 0.012, 1.78, z - 0.008, s * 0.8 + 0.012, 2.05, z + 0.008, 0x2b3036);
                    for (const [a, b, c, d] of [
                        [-0.07, 1.62, 0.07, 1.645],
                        [-0.07, 1.76, 0.07, 1.785],
                        [-0.07, 1.62, -0.05, 1.785],
                        [0.05, 1.62, 0.07, 1.785],
                    ])
                        B(s * 0.8 + a, b, z - 0.01, s * 0.8 + c, d, z + 0.01, TC.or);
                }
            }
            const wall = (z, t) => {
                    B(-x0, 0, z, -0.58, 2.36, z + t, IN, S);
                    B(0.58, 0, z, x0, 2.36, z + t, IN, S);
                    B(-0.58, 2.02, z, 0.58, 2.36, z + t, IN, S);
                    ark.obs.push([-1.5, z, -0.58, z + t], [0.58, z, 1.5, z + t]);
                },
                bell = (a, b) => {
                    B(-0.72, 0, a, -0.6, 2.1, b, 0x1c2025);
                    B(0.6, 0, a, 0.72, 2.1, b, 0x1c2025);
                    B(-0.72, 2.02, a, 0.72, 2.14, b, 0x1c2025);
                    B(-0.6, -0.06, a, 0.6, 0.004, b, 0x59636c);
                    B(-1.3, -0.3, a, 1.3, -0.08, b, 0x1c2025);
                };
            wall(-Z, 0.1);
            bell(-8.52, -Z);
            if (!end) {
                wall(Z - 0.1, 0.1);
                bell(Z, 8.52);
                return;
            }
            const P = (x, y, z) => [AK.x + x, AK.y1 + y, z],
                Q = (a, b, c, d, to, col) => arkQ(P(...a), P(...b), P(...c), P(...d), P(...to), col, 0.7);
            for (const s of [-1, 1]) {
                B(s * 1.16, 0.95, Z - 0.05, s * x1, 2.36, Z + 0.25, A, S);
                Q(
                    [s * (x1 + 0.1), -0.42, Z],
                    [s * (x1 + 0.1), 0.95, Z],
                    [s * 1.12, 0.95, 9.5],
                    [s * 1.12, -0.42, 9.7],
                    [s * 9, 0, 12],
                    A
                );
                Q(
                    [s * x1, 0.95, Z],
                    [s * x1, 2.34, Z],
                    [s * 1.05, 2.34, 8.8],
                    [s * 1.12, 0.95, 9.5],
                    [s * 9, 1, 12],
                    A
                );
                arkTube(s * 0.72, 0.46, 9.5, s * 0.72, 0.46, 9.66, 0.2, 0x15181c, 16);
                arkTube(s * 0.72, 0.46, 9.66, s * 0.72, 0.46, 9.675, 0.15, 0xfff6dc, 16, true);
                arkTube(s * 0.95, 2.52, 8.55, s * 0.95, 2.52, 8.72, 0.13, 0x15181c, 12);
                arkTube(s * 0.95, 2.52, 8.72, s * 0.95, 2.52, 8.735, 0.1, 0xfff6dc, 12, true);
                ark.halo.push(
                    [s * 0.72, 0.46, 9.8, 1.5, [0.6, 0.56, 0.46]],
                    [s * 0.95, 2.52, 8.85, 1.1, [0.46, 0.43, 0.36]]
                );
                B(s * 0.3, 0.1, 9.58, s * 0.5, 0.2, 9.66, 0xff3a22, { glow: true });
            }
            Q([-1.12, -0.42, 9.7], [1.12, -0.42, 9.7], [1.12, 0.95, 9.5], [-1.12, 0.95, 9.5], [0, 0.3, 14], A);
            Q([-1.05, 2.34, 8.8], [1.05, 2.34, 8.8], [1.15, 2.86, Z], [-1.15, 2.86, Z], [0, 6, 14], A);
            Q([-1.5, -0.42, 9.0], [1.5, -0.42, 9.0], [1.25, -1.0, 10.1], [-1.25, -1.0, 10.1], [0, 1, 14], AD);
            for (let i = 0; i < 7; i++) {
                const x = -1.05 + i * 0.35;
                hgrBeam(P(x, -0.45, 9.2), P(x, -0.98, 10.05), 0.1, 0.06, i % 2 ? TC.or : 0x1c2025);
            }
            B(-1.06, 1.6, 9.02, -1.0, 1.66, 9.1, A);
            B(-x0, 0, Z - 0.05, x0, 0.78, Z + 0.05, IN, S);
            B(-1.14, 0.78, Z - 0.28, 1.14, 0.9, 9.4, 0x252b32, S);
            B(-1.14, 2.2, Z - 0.05, 1.14, 2.36, 8.7, IN, S);
            ark.obs.push([-1.6, Z - 0.3, 1.6, 9.5]);
            for (let i = 0; i < 10; i++)
                ark.leds.push([
                    [
                        [-0.7 + i * 0.14, 0.905, 8.5],
                        [-0.62 + i * 0.14, 0.905, 8.5],
                        [-0.62 + i * 0.14, 0.905, 8.58],
                        [-0.7 + i * 0.14, 0.905, 8.58],
                    ],
                    hgrRgb([0x4affa0, 0xffc24a, 0x46b8ff, 0xff6a2a][i % 4]),
                    0.1 * i + 0.07,
                ]);
            trn.gl.push([
                [-1.12, 0.95, 9.48],
                [1.12, 0.95, 9.48],
                [1.05, 2.34, 8.78],
                [-1.05, 2.34, 8.78],
            ]);
        },
    };
}

function trnMat() {
    if (trn.mat) return trn.mat;
    const k = ark.mat;
    ark.mat = null;
    trn.mat = arkMat();
    ark.mat = k;
    return trn.mat;
}

function trnBuildTrain() {
    const o = ark.obs,
        seen = [];
    ark.obs = seen;
    const E = trnMake(0, true, trnCarRoom(true)),
        nE = seen.length,
        M = trnMake(0, true, trnCarRoom(false)),
        OE = seen.slice(0, nE),
        OM = seen.slice(nE);
    ark.obs = o;
    const copy = (G) => {
        const g = new THREE.Group();
        G.traverse((m) => {
            if (!m.isMesh) return;
            const q = new THREE.Mesh(m.geometry, m.material);
            q.renderOrder = m.renderOrder;
            q.frustumCulled = m.frustumCulled;
            q.raycast = () => {};
            q.userData.noMerge = true;
            g.add(q);
        });
        return g;
    };
    const dt = hqTex(128, 256, (k, W, H) => {
            const g = k.createLinearGradient(0, 0, W, 0);
            g.addColorStop(0, '#7e8891');
            g.addColorStop(0.5, '#a4aeb7');
            g.addColorStop(1, '#737d86');
            k.fillStyle = g;
            k.fillRect(0, 0, W, H);
            k.fillStyle = '#16202a';
            k.fillRect(28, 30, W - 56, 104);
            k.strokeStyle = '#4b545d';
            k.lineWidth = 5;
            k.strokeRect(28, 30, W - 56, 104);
            k.fillStyle = '#d8742a';
            k.fillRect(0, 150, W, 9);
            k.fillStyle = '#2b3238';
            k.fillRect(0, 0, 5, H);
            k.fillRect(W - 5, 0, 5, H);
        }),
        dm = (trn.dm = hqMat({ map: dt, color: 0x77828d }));
    const gt = hqMat({
            color: 0x7d8a96,
            map: hqTex(64, 80, (k, W, H) => {
                k.fillStyle = '#39424b';
                k.fillRect(0, 0, W, H);
                k.fillStyle = '#1a2026';
                k.fillRect(7, 8, W - 14, 28);
                k.fillStyle = '#b5631f';
                k.fillRect(0, 44, W, 5);
                k.strokeStyle = '#12161a';
                k.lineWidth = 4;
                k.strokeRect(0, 0, W, H);
            }),
        }),
        cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 96;
    trn.lcd = { c: cv.getContext('2d'), t: new THREE.CanvasTexture(cv), k: '' };
    const lm = hqMat({ map: trn.lcd.t });
    trn.ad = [
        ['BREAK LINE', '公式競技場  館内で毎日開催中', '#16202b', '#e8eef3'],
        ['整備の前に、電源を切る。', '安全第一', '#d8a52c', '#16202b'],
        ['見たものは、外で話さない。', '情報管理の強化月間', '#e9eef2', '#16202b'],
    ].map(([a, b, bg, fg]) =>
        hqMat({
            color: 0xb8c4ce,
            map: hqTex(512, 128, (k, W, H) => {
                k.fillStyle = bg;
                k.fillRect(0, 0, W, H);
                k.fillStyle = fg;
                k.textAlign = 'center';
                k.font = '900 44px sans-serif';
                k.fillText(a, W / 2, 58, W - 30);
                k.font = '700 22px sans-serif';
                k.fillText(b, W / 2, 96);
                arkLogo(k, 'word', W - 74, 116, 11, fg);
            }),
        })
    );
    for (const l of [0, 1]) {
        const d = l ? -1 : 1,
            T = { g: new THREE.Group(), d: d, open: 0, x: AK.x + d * ST.tx };
        T.g.userData.hqKeep = T.g.userData.noCull = true;
        lobbyGroup.add(T.g);
        for (let i = 0; i < 3; i++) {
            const q = copy(i === 1 ? M : E);
            q.position.z = (i - 1) * ST.car;
            q.scale.set(d, 1, i === 0 ? -1 : 1);
            T.g.add(q);
        }
        const I = (T.dr = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 2.08, 0.78), dm, 12));
        I.frustumCulled = false;
        I.raycast = () => {};
        I.userData.noMerge = true;
        T.g.add(I);
        for (let i = 0; i < 3; i++)
            for (const z of ST.door)
                hqAdd(T.g, new THREE.PlaneGeometry(0.92, 0.172), lm, -d * 1.365, 2.2, (i - 1) * ST.car + z).rotation.y =
                    (d * Math.PI) / 2;
        for (let i = 0; i < 3; i++)
            for (const [s, z, a] of [
                [1, -5.4, 0],
                [1, -1.8, 1],
                [1, 1.8, 2],
                [1, 5.4, 0],
                [-1, -1.6, 2],
                [-1, 1.6, 1],
            ])
                hqAdd(
                    T.g,
                    new THREE.PlaneGeometry(1.7, 0.36),
                    trn.ad[a],
                    d * s * 1.37,
                    2.06,
                    (i - 1) * ST.car + z
                ).rotation.y = (-d * s * Math.PI) / 2;
        for (let i = 0; i < 3; i++)
            for (const s of [-1, 1]) {
                const m = trnLogoAt(T.g, 'word', 0.3, '#dfe7ee', s * 1.655, 0.2, (i - 1) * ST.car, (s * Math.PI) / 2);
                m.renderOrder = 1;
            }
        trn.tr[l] = T;
        for (const st of ['A', 'B']) {
            const q = ST[st],
                y = AK.y1 + q.h;
            for (let i = 0; i < 3; i++) {
                const cz = q.zc + (i - 1) * ST.car,
                    zs = i === 0 ? -1 : 1;
                for (const b of i === 1 ? OM : OE) {
                    const a = [b[0] * d, b[1] * zs, b[2] * d, b[3] * zs];
                    ark.obs.push([
                        d * ST.tx + Math.min(a[0], a[2]),
                        cz + Math.min(a[1], a[3]),
                        d * ST.tx + Math.max(a[0], a[2]),
                        cz + Math.max(a[1], a[3]),
                        q.h - 0.6,
                        q.h + 2.4,
                    ]);
                }
                for (const [s, z] of [-6.6, -5.5, -4.4, -3.3, -2.2, -1.1, 1.1, 2.2, 3.3, 4.4, 5.5, 6.6]
                    .map((z) => [1, z])
                    .concat([-2.4, -1.2, 0, 1.2, 2.4].map((z) => [-1, z]))) {
                    const x = T.x + d * s * 1.0;
                    lobbySeats.push({
                        cx: x,
                        x: x,
                        z: cz + z,
                        y: y + 0.47,
                        yaw: (-d * s * Math.PI) / 2,
                        backDir: 0,
                        range: 1.2,
                        base: y,
                        front: [-d * s, 0],
                        trn: [l, st],
                    });
                }
            }
        }
    }
    const S = lobbySeats.filter((s) => s.trn);
    for (const s of S)
        s.twin = S.find(
            (q) =>
                q.trn[0] === s.trn[0] &&
                q.trn[1] !== s.trn[1] &&
                q.x === s.x &&
                Math.abs(q.z - ST[q.trn[1]].zc - s.z + ST[s.trn[1]].zc) < 0.01
        );
    for (const z of [47.4, 48.5, 49.7, 50.9, 52.0])
        lobbySeats.push({
            cx: AK.x - 5.1,
            x: AK.x - 5.1,
            z: z,
            y: AK.y1 + 14.48,
            yaw: Math.PI / 2,
            backDir: 0,
            range: 1.0,
            base: AK.y1 + 14,
            front: [1, 0],
        });
    for (const l of [0, 1])
        for (const st of ['A', 'B']) {
            const I = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.16, 0.95), gt, 12);
            I.frustumCulled = false;
            I.raycast = () => {};
            I.userData.noMerge = true;
            trn.g[st].add(I);
            trn.tr[l]['g' + st] = I;
        }
}
const _trM = new THREE.Matrix4();
function trnLeaves(T, o) {
    if (T.lo === o) return;
    T.lo = o;
    let n = 0;
    for (const z of trnDoorZ(0))
        for (const s of [-1, 1])
            T.dr.setMatrixAt(n++, _trM.makeTranslation(-T.d * 1.545, 1.04, z + s * (0.39 + 0.74 * o)));
    T.dr.instanceMatrix.needsUpdate = true;
}

function trnFence(T, st, o) {
    const k = 'f' + st;
    if (T[k] === o) return;
    T[k] = o;
    const I = T['g' + st],
        q = ST[st];
    let n = 0;
    for (const z of trnDoorZ(q.zc))
        for (const s of [-1, 1])
            I.setMatrixAt(
                n++,
                _trM.makeTranslation(AK.x + T.d * (ST.hw - 0.16), AK.y1 + q.h + 0.64, z + s * (0.475 + 0.9 * o))
            );
    I.instanceMatrix.needsUpdate = true;
}
