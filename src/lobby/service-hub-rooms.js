function cmrShell(x0, z0, x1, z1, H, c, dx, dz, dw, dh) {
    const S = { seg: 1.0 },
        W = c || 0x7a766e;
    arkFloor(x0, z0, x1, z1, 1.8);
    arkB(x0, H, z0, x1, H + 0.15, z1, 0x2a2c31, { seg: 1.4 });
    arkB(x0, 0, z0 - 0.25, x1, H, z0, W, S);
    arkB(x0, 0, z1, x1, H, z1 + 0.25, W, S);
    for (const [x, s] of [
        [x0, -1],
        [x1, 1],
    ]) {
        const b = x + s * 0.25;
        if (Math.abs(x - dx) > 0.5) {
            arkB(x, 0, z0, b, H, z1, W, S);
            continue;
        }
        arkB(x, 0, z0, b, H, dz - dw / 2, W, S);
        arkB(x, 0, dz + dw / 2, b, H, z1, W, S);
        arkB(x, dh, dz - dw / 2, b, H, dz + dw / 2, W, S);
    }
    for (const [a, b, q, r] of [
        [x0, z0, x1, z0 + 0.04],
        [x0, z1 - 0.04, x1, z1],
    ])
        arkB(a, 0.9, b, q, 1.02, r, AKC.or);
}

function cmrTube(x, y, z, L, c) {
    arkB(x - L / 2, y, z - 0.1, x + L / 2, y + 0.08, z + 0.1, 0x2b2d31);
    arkB(x - L / 2 + 0.05, y - 0.02, z - 0.06, x + L / 2 - 0.05, y, z + 0.06, c || 0xfff0c8, cmrGlow);
    ark.halo.push([AK.x + x, AK.y1 + y - 0.1, z, 2.6, [0.22, 0.18, 0.09]]);
}

function cmrTable(x, z, w, d, c) {
    arkB(x - w / 2, 0.71, z - d / 2, x + w / 2, 0.76, z + d / 2, c || 0xb8ae98, { seg: 0.7 });
    for (const s of [-1, 1]) {
        arkB(
            x + s * (w / 2 - 0.25) - 0.04,
            0,
            z - d / 2 + 0.1,
            x + s * (w / 2 - 0.25) + 0.04,
            0.71,
            z + d / 2 - 0.1,
            AKC.steel
        );
    }
    ark.obs.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
}

function cmrStool(x, z) {
    dpTube([AK.x + x, AK.y1 + 0.42, z], [AK.x + x, AK.y1 + 0.48, z], 0.19, 0.19, AKC.orD, 12);
    arkTube(x, 0, z, x, 0.42, z, 0.035, AKC.steel, 6);
    dpTube([AK.x + x, AK.y1, z], [AK.x + x, AK.y1 + 0.03, z], 0.17, 0.15, AKC.steel, 10);
}

function cmrWeapon(g, key, x, y, z, s) {
    try {
        const b = hqBakeWeapon(key);
        if (!b) return null;
        const G = new THREE.BufferGeometry();
        G.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
        G.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
        G.setIndex(b.idx);
        const m = hqAdd(
            g,
            G,
            hqMat({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
            AK.x + x,
            AK.y1 + y,
            z
        );
        m.scale.setScalar(s || 1);
        return m;
    } catch (e) {
        return null;
    }
}
const cmrIn = (k, y0, y1) => (z, x, y) =>
    z > 133 && z < 207 && y > AK.y1 + y0 && y < AK.y1 + y1 && (k < 0 ? x < AK.x - 20 : x > AK.x + 20);
ARK_ROOM.push(
    {
        lv: -4.2,
        see: cmrIn(-1, -5.5, 0),
        lamps: () => {
            const L = [arkL(-51.5, 2.6, 146.5, 0.9, 7, 'w')];
            for (const x of [-38, -43, -48]) for (const z of [142.5, 150.5]) L.push(arkL(x, 2.9, z, 1.05, 7.5, 'y'));
            return L;
        },
        amb: [0.2, 0.165, 0.115],
        fn: () => {
            cmrShell(-54.3, 139.2, -34.5, 154.3, 3.5, 0x9a8c74, -34.5, 146.4, 1.8, 2.7);
            for (const x of [-38, -43, -48]) for (const z of [142.5, 150.5]) cmrTube(x, 3.3, z, 2.2);
            for (const x of [-38.4, -42.8, -47.2])
                for (const z of [142.2, 150.8]) {
                    cmrTable(x, z, 2.9, 1.0, 0xc9a878);
                    for (const d of [-0.95, 0, 0.95]) for (const s of [-1, 1]) cmrStool(x + d, z + s * 0.82);
                    arkB(x - 0.1, 0.76, z - 0.06, x + 0.1, 0.94, z + 0.06, 0xd8d2c2);
                    dpTube(
                        [AK.x + x + 0.25, AK.y1 + 0.76, z],
                        [AK.x + x + 0.25, AK.y1 + 0.92, z],
                        0.035,
                        0.025,
                        0xb3261e,
                        8
                    );
                }
            arkB(-51.4, 0, 141.4, -50.7, 1.02, 151.6, 0x6a7078, { seg: 0.8 });
            arkB(-51.5, 1.02, 141.3, -50.5, 1.08, 151.7, 0xc4cad0, { seg: 0.8 });
            arkB(-51.5, 2.35, 141.3, -50.8, 3.5, 151.7, 0x8a4a22, { seg: 0.8 });
            ark.obs.push([-51.5, 141.3, -50.5, 151.7]);
            for (let i = 0; i < 6; i++) {
                const z = 142.2 + i * 1.3;
                arkB(-51.35, 1.08, z, -50.75, 1.11, z + 0.9, 0x9aa2aa);
                dpTube(
                    [AK.x - 51.05, AK.y1 + 1.1, z + 0.3],
                    [AK.x - 51.05, AK.y1 + 1.17, z + 0.3],
                    0.09,
                    0.13,
                    0xe8e2d4,
                    10
                );
                arkB(-51.2, 1.11, z + 0.55, -50.9, 1.17, z + 0.8, [0xc46a2a, 0x6a9a3a, 0xd8a84a][i % 3]);
            }
            arkB(-54.2, 0, 141, -53.4, 0.95, 152, 0xa8aeb4, { seg: 0.8 });
            for (const z of [142.5, 145.5]) {
                arkB(-54.1, 0.95, z - 0.5, -53.5, 1.0, z + 0.5, 0x1c1e22);
                dpTube([AK.x - 53.8, AK.y1 + 1.0, z], [AK.x - 53.8, AK.y1 + 1.34, z], 0.26, 0.26, 0xb8bec4, 14);
            }
            arkB(-54.2, 1.9, 141.6, -53.2, 2.6, 146.6, 0x8a9098, { seg: 0.8 });
            arkB(-54.2, 0, 152.2, -53.3, 2.1, 153.6, 0xd0d4d8, { seg: 0.7 });
            ark.obs.push([-54.3, 141, -53.3, 153.8]);
            for (let i = 0; i < 7; i++)
                arkTube(-54.0, 1.55, 147.4 + i * 0.5, -54.0, 1.2, 147.4 + i * 0.5, 0.02, AKC.steel, 5);
            arkB(-36.0, 0, 139.3, -34.9, 1.95, 140.5, 0x1b3a86, { seg: 0.6 });
            arkB(-35.9, 0.9, 140.5, -35.0, 1.8, 140.53, 0xdfeaff, cmrGlow);
            ark.obs.push([-36.1, 139.2, -34.8, 140.6]);
            for (const [x, z] of [
                [-34.95, 153.6],
                [-53, 139.9],
            ]) {
                dpTube([AK.x + x - 0.3, AK.y1, z], [AK.x + x - 0.3, AK.y1 + 0.4, z], 0.22, 0.27, 0x6a4a2c, 10);
                for (let j = 0; j < 12; j++) {
                    const a = j * 0.9;
                    hgrBeam(
                        [AK.x + x - 0.3, AK.y1 + 0.4, z],
                        [AK.x + x - 0.3 + Math.sin(a) * 0.4, AK.y1 + 1.0 + (j % 3) * 0.2, z + Math.cos(a) * 0.35],
                        0.1,
                        0.02,
                        j % 2 ? 0x3f7a45 : 0x2f6238
                    );
                }
            }
        },
        lab: (g) => {
            const Y = AK.y1;
            const c = hqTex(512, 288, (k, W, H) => {
                k.fillStyle = '#123026';
                k.fillRect(0, 0, W, H);
                k.strokeStyle = '#8a5a2c';
                k.lineWidth = 14;
                k.strokeRect(0, 0, W, H);
                k.fillStyle = '#f4f0e0';
                k.textBaseline = 'middle';
                k.font = 'bold 34px sans-serif';
                k.fillText('本日の献立', 30, 44);
                k.font = '28px sans-serif';
                ['A  鶏のから揚げ定食', 'B  さばの味噌煮定食', 'カレー(大盛り無料)', 'そば・うどん'].forEach((t, i) =>
                    k.fillText(t, 36, 98 + i * 44)
                );
                k.fillStyle = '#ffd27a';
                k.fillText('残さず食べましょう', 250, 44, 240);
            });
            hqAdd(g, new THREE.PlaneGeometry(2.3, 1.3), hqMat({ map: c }), AK.x - 50.79, Y + 2.9, 146.5).rotation.y =
                Math.PI / 2;
            hqLabel(g, 'AZAHI', 0.9, 0.2, '#1b3a86', '#ffffff', AK.x - 35.45, Y + 0.5, 140.54, 0);
            if (lobbyTv.screenMat) {
                const T = new THREE.Group();
                T.position.set(AK.x - 43, Y + 2.3, 154.2);
                T.rotation.y = Math.PI;
                g.add(T);
                lobbyTvFace(T, 2.9, 1.63, 0);
            }
        },
    },
    {
        lv: -4.2,
        see: cmrIn(1, -5.5, 0),
        lamps: () => [
            arkL(37.5, 2.9, 146.5, 0.75, 7, 'y'),
            arkL(43, 2.9, 146.5, 0.55, 7, 'y'),
            arkL(47.5, 1.9, 141.5, 0.5, 5, 'b'),
            arkL(41, 1.9, 141.5, 0.5, 5, 'b'),
            arkL(42, 1.9, 152, 0.6, 5, 'y'),
        ],
        amb: [0.09, 0.086, 0.094],
        fn: () => {
            cmrShell(34.5, 139.2, 50.3, 154.3, 3.3, 0x6f727a, 34.5, 146.4, 1.8, 2.7);
            cmrTube(37.5, 3.1, 146.5, 1.8);
            cmrTube(43, 3.1, 146.5, 1.8);
            for (let i = 0; i < 5; i++) {
                const x = 37 + i * 2.7;
                for (const y of [0.35, 1.45]) {
                    arkB(x - 0.95, y, 139.5, x + 0.95, y + 0.1, 140.6, 0x3a3f47, { seg: 0.6 });
                    arkB(x - 0.9, y + 0.1, 139.55, x + 0.9, y + 0.25, 140.55, 0xb8bec8, { seg: 0.6 });
                    arkB(
                        x - 0.3,
                        y + 0.25,
                        139.6,
                        x + 0.92,
                        y + 0.31,
                        140.57,
                        [0x3d5a80, 0x5a4a6a, 0x3f6a5a][(i + (y > 1 ? 1 : 0)) % 3],
                        { seg: 0.6 }
                    );
                    arkB(x - 0.85, y + 0.25, 139.7, x - 0.45, y + 0.36, 140.4, 0xe8eaee);
                }
                for (const [a, b] of [
                    [-0.95, 139.5],
                    [0.95, 139.5],
                    [-0.95, 140.6],
                    [0.95, 140.6],
                ])
                    arkTube(x + a, 0, b, x + a, 2.05, b, 0.03, AKC.steel, 6);
                arkB(x + 1.0, 1.2, 139.3, x + 1.06, 1.26, 139.4, 0xffb765, cmrGlow);
                ark.halo.push([AK.x + x + 1.03, AK.y1 + 1.23, 139.5, 0.8, [0.4, 0.26, 0.1]]);
                ark.obs.push([x - 1, 139.3, x + 1, 140.65]);
            }
            arkLocker(36.0, 154.2, Math.PI * 2, 1);
            arkLocker(44.2, 153.7, 0, 9);
            cmrTable(40.8, 150.4, 1.6, 0.8, AKC.wood);
            arkChair(40.3, 151.4, Math.PI * 0.0, true);
            arkChair(41.5, 151.4, 0, true);
            arkB(39.9, 0.76, 150.2, 40.2, 0.79, 150.6, 0xe8e2d0);
            arkB(49.5, 0, 143, 50.2, 0.9, 149, 0xa8aeb4, { seg: 0.7 });
            arkB(50.15, 1.2, 143.2, 50.28, 2.2, 148.8, 0x9fc0d8, { seg: 0.7 });
            for (let i = 0; i < 4; i++) {
                const z = 143.8 + i * 1.5;
                dpTube([AK.x + 49.85, AK.y1 + 0.91, z], [AK.x + 49.85, AK.y1 + 0.93, z], 0.25, 0.25, 0xf0f2f4, 14);
                arkTube(50.1, 0.9, z, 50.0, 1.15, z, 0.02, AKC.steel, 6);
            }
            ark.obs.push([49.4, 143, 50.3, 149]);
        },
        lab: (g) => hqLabel(g, 'お静かに', 1.6, 0.3, '#1a2230', '#ffe2a8', AK.x + 42.4, AK.y1 + 2.6, 139.24, 0),
    },
    {
        lv: -8.4,
        see: cmrIn(-1, -9.7, -4.6),
        lamps: () => [
            arkL(-44, 2.9, 159, 0.5, 9, 'y'),
            arkL(-44, 2.9, 167, 0.5, 9, 'y'),
            arkL(-52, 2, 162.5, 0.9, 9, 'f'),
            arkL(-37, 2.9, 163, 0.6, 7, 'y'),
        ],
        amb: [0.075, 0.085, 0.105],
        fn: () => {
            cmrShell(-54.3, 155.2, -34.5, 170.3, 3.7, 0x5d626c, -34.5, 158.4, 1.8, 2.7);
            arkB(-54.25, 0.5, 156.4, -54.05, 3.4, 169.2, 0x14171c, { seg: 1 });
            for (let i = 0; i < 2; i++)
                for (let j = 0; j < 2; j++)
                    for (const e of [0, 1]) {
                        const z = (e ? 166.6 : 156.6) + j * 1.3,
                            y = 0.7 + i * 1.3;
                        arkPane(
                            [
                                [AK.x - 54.03, AK.y1 + y, z + 1.2],
                                [AK.x - 54.03, AK.y1 + y, z],
                                [AK.x - 54.03, AK.y1 + y + 1.16, z],
                                [AK.x - 54.03, AK.y1 + y + 1.16, z + 1.2],
                            ].map((p) => p),
                            [0, 3, 4, 7, 1, 2, 5, 6][e * 4 + i * 2 + j]
                        );
                    }
            for (const x of [-50, -46.2])
                for (const z of [159.2, 162.8, 166.4]) {
                    arkLow(x, z, -Math.PI / 2, 3.0, Math.round(-x + z) % 8);
                    arkChair(x + 0.6, z - 0.6, Math.PI / 2);
                    arkChair(x + 0.6, z + 0.7, Math.PI / 2 - 0.2);
                }
            arkRack(-43.6, 156.0, Math.PI, 6);
            arkRack(-41.6, 169.5, 0, 8);
            for (const z of [159, 167]) cmrTube(-44, 3.5, z, 2.0, 0xd8ecff);
            arkB(-38.6, 0, 164.2, -34.6, 1.0, 164.35, 0x4a505a, { seg: 0.7 });
            arkB(-38.6, 2.6, 164.2, -34.6, 3.7, 164.35, 0x4a505a, { seg: 0.7 });
            arkB(-38.7, 0, 164.2, -38.55, 3.7, 166.2, 0x4a505a, { seg: 0.7 });
            ark.obs.push([-38.7, 164.1, -34.5, 164.45], [-38.75, 164.2, -38.5, 166.2]);
            arkLow(-36.3, 168.4, 0, 2.4, 3);
            arkChair(-36.3, 167.8, Math.PI);
            arkTube(-36.3, 0.8, 168.7, -36.3, 1.15, 168.5, 0.015, 0x1c1e22, 6);
            dpTube([AK.x - 36.3, AK.y1 + 1.12, 168.5], [AK.x - 36.3, AK.y1 + 1.26, 168.42], 0.04, 0.045, 0x2b2d31, 10);
        },
        lab: (g) => {
            const Y = AK.y1;
            if (lobbyTv.screenMat) {
                const T = new THREE.Group();
                T.position.set(AK.x - 54.02, Y + 1.98, 162.9);
                T.rotation.y = Math.PI / 2;
                g.add(T);
                lobbyTvFace(T, 5.0, 2.81, 0);
            }
            hqLabel(g, '放送中は入室禁止', 1.7, 0.24, '#8a1c14', '#fff', AK.x - 36.6, Y + 2.9, 164.19, Math.PI);
        },
    },
    {
        lv: -8.4,
        see: cmrIn(1, -9.7, -4.6),
        lamps: () => {
            const L = [];
            for (const x of [39, 47, 55]) for (const z of [156, 166]) L.push(arkL(x, 3.0, z, 1.0, 8.5, 'w'));
            L.push(arkL(60, 1.6, 161.5, 0.7, 6, 'c'));
            return L;
        },
        amb: [0.15, 0.15, 0.15],
        fn: () => {
            cmrShell(34.5, 151.2, 62.3, 173.3, 3.7, 0x8c9098, 34.5, 158.4, 1.8, 2.7);
            for (const x of [39, 47, 55]) for (const z of [156, 166]) cmrTube(x, 3.45, z, 3.0, 0xeaf4ff);
            for (const [x, z] of [
                [41.5, 155.2],
                [48.5, 155.2],
                [41.5, 163.4],
                [48.5, 163.4],
            ]) {
                cmrTable(x, z, 4.2, 1.5, 0x59616c);
                arkB(x - 2.1, 0.76, z - 0.75, x + 2.1, 0.775, z + 0.75, 0x2f6a5a, { seg: 0.8 });
                arkB(x + 1.4, 0.77, z - 0.6, x + 2.0, 1.1, z - 0.2, 0xb8442a);
                arkTube(x - 1.9, 0.77, z + 0.6, x - 1.9, 1.7, z + 0.6, 0.02, AKC.steel, 6);
                arkTube(x - 1.9, 1.7, z + 0.6, x - 1.3, 1.55, z + 0.2, 0.02, AKC.steel, 6);
                dpTube(
                    [AK.x + x - 1.3, AK.y1 + 1.52, z + 0.2],
                    [AK.x + x - 1.25, AK.y1 + 1.42, z + 0.16],
                    0.06,
                    0.12,
                    0xfff4d0,
                    10,
                    true
                );
                for (let i = 0; i < 7; i++) {
                    const q = arkRnd(i, Math.round(x), Math.round(z));
                    arkB(
                        x - 0.9 + i * 0.32,
                        0.775,
                        z - 0.55 + q * 0.3,
                        x - 0.72 + i * 0.32,
                        0.8 + q * 0.08,
                        z - 0.4 + q * 0.5,
                        [0x77736a, 0x2b2d31, 0xa8521e][i % 3]
                    );
                }
                for (const d of [-1, 0.6]) cmrStool(x + d, z - 1.15);
            }
            arkB(36.5, 1.1, 151.2, 46.5, 2.8, 151.3, 0x3a3f47, { seg: 1 });
            for (let i = 0; i < 34; i++) {
                const x = 36.8 + (i % 17) * 0.58,
                    y = 1.3 + Math.floor(i / 17) * 0.75,
                    q = arkRnd(i, 4, 9);
                arkB(x, y, 151.3, x + 0.06 + q * 0.06, y + 0.35 + q * 0.2, 151.35, q > 0.5 ? AKC.steel : AKC.or);
                arkB(x - 0.05, y + 0.3, 151.3, x + 0.2, y + 0.4, 151.36, 0x2b2d31);
            }
            arkB(36.4, 0, 151.25, 46.6, 0.9, 152.0, 0x4c525c, { seg: 0.9 });
            ark.obs.push([36.3, 151.2, 46.7, 152.05]);
            for (const x of [51.5, 55.3]) {
                arkB(x - 1.5, 0, 151.4, x + 1.5, 2.2, 153.4, 0xd0d4d8, { seg: 0.8 });
                arkB(x - 1.1, 0.9, 153.4, x + 0.5, 1.9, 153.44, 0x0f2630);
                arkB(x - 1.0, 1.0, 153.44, x + 0.4, 1.06, 153.45, 0x6fe0ff, cmrGlow);
                arkB(x + 0.7, 1.1, 153.4, x + 1.3, 1.7, 153.45, 0x2b2d31);
                arkB(x - 1.5, 2.2, 151.6, x + 1.5, 2.26, 153.45, AKC.or);
                ark.obs.push([x - 1.55, 151.3, x + 1.55, 153.5]);
            }
            arkShelf(38.0, 172.5, 0, 4.6);
            arkShelf(43.2, 172.5, 0, 4.6);
            arkB(52.2, 0, 164.6, 52.5, 1.05, 173.3, 0x59616c, { seg: 0.8 });
            arkB(52.2, 2.3, 164.6, 52.5, 3.7, 173.3, 0x59616c, { seg: 0.8 });
            for (const z of [164.6, 167.4, 170.3, 173.1]) arkB(52.18, 1.05, z, 52.52, 2.3, z + 0.18, AKC.or);
            arkB(52.5, 0, 164.4, 62.2, 3.7, 164.6, 0x59616c, { seg: 0.9 });
            ark.obs.push([52.1, 164.4, 62.3, 173.4]);
            for (const z of [166.2, 168.9, 171.6]) {
                arkTube(60.6, 0, z, 60.6, 1.4, z, 0.04, AKC.steel, 6);
                for (const [r, c, d] of [
                    [0.5, 0xe8e2d4, 0],
                    [0.34, 0xc4382a, 0.02],
                    [0.18, 0xe8e2d4, 0.04],
                    [0.07, 0xc4382a, 0.06],
                ])
                    dpTube([AK.x + 60.6 - d, AK.y1 + 1.5, z], [AK.x + 60.55 - d, AK.y1 + 1.5, z], r, r, c, 20);
            }
            for (let i = 0; i < 9; i++)
                arkB(61.9, 0.3 + i * 0.36, 164.8, 62.2, 0.55 + i * 0.36, 173.1, i % 2 ? 0x3a3329 : 0x2b2620);
            for (let i = 0; i < 4; i++) {
                const z = 155.6 + i * 2.2;
                arkB(60.2, 0, z - 0.6, 61.6, 0.9, z + 0.6, 0x3a3f47, { seg: 0.6 });
                arkB(60.15, 0.84, z - 0.65, 61.65, 0.9, z + 0.65, 0x6fe0ff, cmrGlow);
                ark.obs.push([60.1, z - 0.7, 61.7, z + 0.7]);
                ark.halo.push([AK.x + 60.9, AK.y1 + 1.4, z, 1.8, [0.08, 0.22, 0.28]]);
            }
        },
        lab: (g) => {
            const Y = AK.y1;
            cmr.proto = ['exogun', 'hmg', 'erifle', 'revolver']
                .map((k, i) => {
                    const m = cmrWeapon(g, k, 60.9, 1.55, 155.6 + i * 2.2, 0.8);
                    return m;
                })
                .filter(Boolean);
            cmrWeapon(g, 'sniper', 41.2, 1.05, 155.2, 0.8);
            cmrWeapon(g, 'wildcat', 48.2, 1.05, 163.2, 0.7);
            hqLabel(
                g,
                '試作品  さわらないこと',
                2.6,
                0.3,
                '#8a5a1c',
                '#fff',
                AK.x + 62.28,
                Y + 2.6,
                158.9,
                -Math.PI / 2
            );
            hqLabel(g, '失敗作(捨てないで)', 2.4, 0.3, '#6a3a8a', '#fff', AK.x + 42.9, Y + 2.9, 173.28, Math.PI);
            hqLabel(g, '試射室', 1.3, 0.28, '#1a2230', '#fff', AK.x + 52.17, Y + 2.8, 168.9, -Math.PI / 2);
        },
    },
    {
        lv: -12.6,
        see: (z, x, y) => z > 133 && x < AK.x - (y < AK.y1 - 11 ? 4 : 12) && y < AK.y1 - 7,
        lamps: () => {
            const L = [arkL(-40, 6, 180, 0.9, 14, 'y')];
            for (const x of [-45, -58, -71]) for (const z of [179, 198]) L.push(arkL(x, 10.5, z, 1.05, 22, 'w', 1));
            for (const x of [-50, -62, -74]) L.push(arkL(x, 3, 196, 0.55, 9, 'a'));
            return L;
        },
        amb: [0.085, 0.09, 0.105],
        fn: () => {
            const S = { seg: 1.8 };
            cmrShell(-79.5, 172.2, -34.5, 205.8, 12.2, 0x666b74, -34.5, 180, 7.6, 6.2);
            for (const x of [-45, -58, -71]) {
                arkTruss([x, 11.2, 172.3], [x, 11.2, 205.7], 1.1, AKC.or);
                for (const z of [179, 198]) {
                    arkB(x - 1.6, 10.2, z - 0.4, x + 1.6, 10.5, z + 0.4, 0x2b2d31);
                    arkB(x - 1.5, 10.17, z - 0.32, x + 1.5, 10.2, z + 0.32, 0xfff4dc, cmrGlow);
                    ark.halo.push([AK.x + x, AK.y1 + 10, z, 6, [0.24, 0.2, 0.12]]);
                }
            }
            cmr.bots = [
                [-50, 199],
                [-62, 199],
                [-74, 199],
            ];
            for (const [i, [x, z]] of cmr.bots.entries()) {
                arkB(x - 3.4, 0, z - 3.2, x + 3.4, 0.25, z + 3.2, 0x3a3f47, S);
                for (const e of [-1, 1]) {
                    arkB(x + e * 3.2, 0.25, z + 2.2, x + e * 3.7, 8.4, z + 2.8, 0x4a505a, S);
                    arkTube(x + e * 3.4, 6.4, z + 2.4, x + e * 1.9, 5.8, z + 0.3, 0.14, AKC.or, 10);
                }
                arkB(x - 3.7, 8.4, z + 2.1, x + 3.7, 8.9, z + 2.9, AKC.or, S);
                for (let k = 0; k < 14; k++)
                    arkB(x - 3.4 + k * 0.5, 0.25, z - 3.25, x - 3.15 + k * 0.5, 0.262, z - 3.0, 0xe0a020);
                ark.obs.push([x - 3.5, z - 3.2, x + 3.7, z + 3.3, -13.2, -3]);
                arkPut(x, z, -Math.PI / 2 - Math.PI, () => {
                    if (i !== 1) {
                        dpBotShape([0, 0.25, 0]);
                    } else {
                        dpTube([0, 0.25, -0.9], [0, 2.9, -0.7], 0.42, 0.34, 0x59616c, 12);
                        dpTube([0, 0.25, 0.9], [0, 2.9, 0.7], 0.42, 0.34, 0x59616c, 12);
                        hgrBox(-0.7, 2.8, -1.2, 0.7, 3.5, 1.2, 0x6a727e);
                    }
                });
                if (i === 1) {
                    for (const e of [-1, 1]) arkTube(x + e * 0.9, 9, z, x + e * 0.9, 6.9, z, 0.04, 0x1c1e22, 5);
                    arkB(x - 1.3, 5.2, z - 0.8, x + 1.3, 6.9, z + 0.8, 0x6a727e, S);
                    dpTube(
                        [AK.x + x, AK.y1 + 6.0, z - 0.8],
                        [AK.x + x, AK.y1 + 6.0, z - 0.95],
                        0.36,
                        0.36,
                        0xffb347,
                        20,
                        true
                    );
                }
            }
            for (const [x, z, w, h, c] of [
                [-40, 174, 2.2, 1.6, 0x3f465c],
                [-42.6, 174, 2, 1.3, 0x4d3a2c],
                [-40.2, 174, 1.6, 1.2, 0x6a4a2c],
                [-77, 176, 2.4, 1.8, 0x4a4f45],
                [-77, 179, 2.2, 1.5, 0x3f465c],
                [-37, 203, 2.2, 1.7, 0x4d3a2c],
                [-37.2, 200.5, 1.9, 1.3, 0x4a4f45],
            ]) {
                hgrCrate(AK.x + x, AK.y1 + (x === -40.2 ? 1.6 : 0), z, w, h, w, c);
                ark.obs.push([x - w / 2, z - w / 2, x + w / 2, z + w / 2]);
            }
            for (const x of [-50, -58, -66]) {
                cmrTable(x, 176, 4.4, 1.3, 0x59616c);
                arkB(x - 2, 0.76, 175.5, x - 1.2, 1.3, 176.1, 0xa8521e);
                dpTube([AK.x + x + 0.6, AK.y1 + 0.76, 176], [AK.x + x + 0.6, AK.y1 + 1.0, 176], 0.3, 0.2, 0x8a9098, 14);
                arkTube(x - 0.6, 0.85, 176, x + 0.1, 0.85, 175.8, 0.07, 0x8a9098, 8);
            }
            arkShelf(-57, 172.9, Math.PI, 0.01 + 5);
            arkRack(-71, 172.9 + 0.2, Math.PI, 6);
            for (const z of [183.5, 190.5]) arkB(-78, 0, z, -38, 0.008, z + 0.14, 0xe0a020);
            for (let x = -76; x < -40; x += 4.4) arkB(x, 0, 186.9, x + 2, 0.008, 187.1, 0xd8d2c2);
            for (const s of [[-79.4, 1]]) {
                arkB(-79.5, 0, 184, -79.2, 8, 198, 0x3a3f47, S);
                for (let i = 0; i < 9; i++)
                    arkB(-79.2, 0.4 + i * 0.84, 184.2, -79.1, 0.95 + i * 0.84, 197.8, i % 2 ? 0x4c525c : 0x565c66, S);
                arkB(-79.1, 3.8, 190.7, -79.05, 4.2, 191.3, 0xff3a22, cmrGlow);
            }
        },
        lab: (g) => {
            const Y = AK.y1;
            cmr.bots.forEach(([x, z], i) =>
                hqLabel(
                    g,
                    ['BOT-07  整備中', 'BOT-09  組み立て中', 'BOT-04  待機'][i],
                    2.6,
                    0.34,
                    '#10141e',
                    '#ffb03a',
                    AK.x + x,
                    Y + 0.6,
                    z - 3.27,
                    Math.PI
                )
            );
            hqLabel(g, '搬入口  使用停止', 4.2, 0.6, '#8a1c14', '#fff', AK.x - 79.02, Y + 5.6, 191, Math.PI / 2);
            cmrBreaker(g, 1, [AK.x - 34.56, Y + 1.5, 174.6], [-1, 0, 0]);
            cmr.heads = cmr.bots
                .filter((b, i) => i !== 1)
                .map(([x, z]) => {
                    const h = arkCap(
                        () => dpBotHead(),
                        [
                            [-3, 5, 0, 1.0, 12, AKL.w, 0],
                            [3, 5, 0, 0.6, 12, AKL.w, 0],
                        ],
                        [0.12, 0.12, 0.13]
                    );
                    h.position.set(AK.x + x, Y + 6.32, z - 0.35);
                    h.rotation.y = -Math.PI / 2;
                    h.userData.y = -Math.PI / 2;
                    g.add(h);
                    const e = hqMat({ color: 0xffb347 });
                    for (const [a, b] of [
                        [-0.4, 0.08],
                        [0.17, 0.4],
                    ])
                        hqAdd(h, new THREE.BoxGeometry(0.04, 0.085, b - a), e, -0.735, 0.34, (a + b) / 2);
                    h.userData.eye = e;
                    return h;
                });
        },
    },
    {
        lv: -12.6,
        see: cmrIn(1, -13.5, -9),
        lamps: () => [
            arkL(40, 2.7, 179, 0.55, 7, 'r'),
            arkL(48, 2.7, 179, 0.5, 7, 'r'),
            arkL(56, 2.7, 179, 0.55, 7, 'r'),
            arkL(42, 1.8, 174.3, 0.9, 5, 'c'),
            arkL(54, 1.8, 174.3, 0.35, 5, 'w'),
            arkL(42, 1.8, 183.8, 0.8, 5, 'g'),
            arkL(54, 1.8, 183.8, 0.06, 5, 'w'),
        ],
        amb: [0.06, 0.056, 0.062],
        fn: () => {
            const S = { seg: 0.8 },
                W = 0x5d6068;
            arkFloor(34.5, 176.2, 63.3, 181.8, 1.4);
            arkB(34.5, 3.3, 171.8, 63.3, 3.5, 186.2, 0x23262c, S);
            arkB(63.2, 0, 176.2, 63.5, 3.3, 181.8, W, S);
            for (const [s, za, zb, zo] of [
                [-1, 176.2, 175.9, 172],
                [1, 181.8, 182.1, 186],
            ]) {
                const z0 = Math.min(za, zb),
                    z1 = Math.max(za, zb),
                    rows = [
                        [34.5, 39],
                        [45, 51],
                        [57, 63.3],
                    ];
                for (const [a, b] of rows) arkB(a, 0, z0, b, 3.3, z1, W, S);
                for (const [a, b] of [
                    [39, 45],
                    [51, 57],
                ]) {
                    arkB(a, 0, z0, b, 0.8, z1, W, S);
                    arkB(a, 2.6, z0, b, 3.3, z1, W, S);
                    for (const y of [0.74, 2.56])
                        arkB(a - 0.12, y, z0 - 0.06, b + 0.12, y + 0.12, z1 + 0.06, 0xb3261e, S);
                    for (const x of [a - 0.12, b]) arkB(x, 0.74, z0 - 0.06, x + 0.12, 2.68, z1 + 0.06, 0xb3261e, S);
                    arkB(a - 0.3, -0.05, Math.min(za, zo), b + 0.3, 0, Math.max(za, zo), 0x77797f, S);
                    arkB(a - 0.3, 0, zo - 0.1, b + 0.3, 3.3, zo + 0.1, 0x8a8d94, S);
                    for (const x of [a - 0.3, b + 0.3])
                        arkB(x - 0.05, 0, Math.min(zb, zo), x + 0.05, 3.3, Math.max(zb, zo), 0x8a8d94, S);
                }
            }
            for (let x = 36; x < 63; x += 2.5)
                for (const z of [176.5, 181.3]) arkB(x, 0, z, x + 1.2, 0.008, z + 0.16, 0xe0a020);
            for (const x of [40, 48, 56]) {
                dpTube([AK.x + x, AK.y1 + 3.3, 179], [AK.x + x, AK.y1 + 3.1, 179], 0.12, 0.12, 0xff3a22, 12, true);
                ark.halo.push([AK.x + x, AK.y1 + 3.1, 179, 2.6, [0.5, 0.08, 0.04]]);
            }
            arkB(53.7, 0, 173.9, 54.3, 0.45, 174.5, 0xd8d2c2);
            arkB(53.7, 0.45, 173.8, 54.3, 1.0, 173.9, 0xd8d2c2);
            dpTube([AK.x + 42, AK.y1, 184], [AK.x + 42, AK.y1 + 0.3, 184], 0.9, 0.8, 0x3a3f47, 20);
            dpTube([AK.x + 42, AK.y1 + 2.8, 184], [AK.x + 42, AK.y1 + 3.3, 184], 0.7, 0.9, 0x3a3f47, 20);
            dpTube([AK.x + 42, AK.y1, 174], [AK.x + 42, AK.y1 + 0.5, 174], 0.5, 0.35, 0x3a3f47, 16);
            arkB(62.95, 0, 177.6, 63.2, 2.7, 180.4, 0x3a3f47, S);
            for (const y of [0.5, 1.3, 2.1]) arkB(62.85, y, 177.4, 63.0, y + 0.22, 180.6, 0x8a1c14);
            dpTube([AK.x + 62.95, AK.y1 + 1.4, 179], [AK.x + 62.75, AK.y1 + 1.4, 179], 0.36, 0.36, AKC.steel, 18);
        },
        lab: (g) => {
            const Y = AK.y1;
            for (const [x, z, t, r] of [
                [42, 176.22, '第1室  止められなかった輪', 0],
                [54, 176.22, '第2室  空席', 0],
                [42, 181.78, '第3室  光る柱', Math.PI],
                [54, 181.78, '第4室  点灯しないこと', Math.PI],
            ])
                hqLabel(g, t, 2.7, 0.26, '#14171c', '#ffcf8a', AK.x + x, Y + 2.96, z, r);
            cmrBreaker(g, 2, [AK.x + 48, Y + 1.5, 176.26], [0, 0, 1]);
            hqLabel(g, '開けない', 1.3, 0.3, '#8a1c14', '#fff', AK.x + 62.84, Y + 2.9, 179, -Math.PI / 2);
            cmr.cell = [0, 1, 2].map((i) => {
                const m = hqAdd(
                    g,
                    new THREE.TorusGeometry(0.5 + i * 0.2, 0.035, 8, 40),
                    hqMat({ color: [0x8fe8ff, 0xffb347, 0xffffff][i], fog: false }),
                    AK.x + 42,
                    Y + 1.6,
                    174
                );
                return m;
            });
            cmr.pil = hqAdd(
                g,
                new THREE.CylinderGeometry(0.34, 0.34, 2.5, 20, 1, true),
                hqMat({ color: 0x46ffb4, fog: false }),
                AK.x + 42,
                Y + 1.55,
                184
            );
            cmr.four = hqAdd(
                g,
                new THREE.PlaneGeometry(0.5, 0.07),
                hqMat({ color: 0x000000, fog: false }),
                AK.x + 54,
                Y + 1.5,
                185.4
            );
            cmr.four.rotation.y = Math.PI;
        },
    }
);
function cmrShutters(g) {
    cmr.sh = [
        [-1, -4.2, 146.4, 1.8, 2.7],
        [1, -4.2, 146.4, 1.8, 2.7],
        [-1, -8.4, 158.4, 1.8, 2.7],
        [1, -8.4, 158.4, 1.8, 2.7],
        [-1, CR.f, 180, 7.6, 6.2],
        [1, CR.f, 179, 1.8, 2.7],
    ].map(([s, h, z, w, t]) => {
        const tx = hqTex(128, 128, (k) => {
                k.fillStyle = '#4a505a';
                k.fillRect(0, 0, 128, 128);
                k.fillStyle = '#2b2f36';
                for (let y = 0; y < 128; y += 16) k.fillRect(0, y, 128, 3);
                k.fillStyle = '#d8902a';
                k.fillRect(0, 104, 128, 24);
                k.fillStyle = '#16181c';
                for (let x = -24; x < 128; x += 32) {
                    k.beginPath();
                    k.moveTo(x, 128);
                    k.lineTo(x + 16, 128);
                    k.lineTo(x + 40, 104);
                    k.lineTo(x + 24, 104);
                    k.fill();
                }
            }),
            m = hqAdd(
                g,
                new THREE.BoxGeometry(0.16, t, w),
                hqMat({ map: tx, color: 0x9aa2ac }),
                AK.x + s * (CR.hw + 0.35),
                AK.y1 + h + t / 2,
                z
            );
        m.visible = false;
        const q = {
            m: m,
            s: s,
            h: h,
            z: z,
            w: w,
            t: t,
            o: 1,
            y: AK.y1 + h,
            obs: [1e9, z - w / 2, 1e9, z + w / 2, h - 0.6, h + 2.4],
        };
        ark.obs.push(q.obs);
        return q;
    });
}

function cmrShutTick(dt) {
    for (const q of cmr.sh) {
        const X = AK.x + q.s * CR.hw,
            wS = (p) => Math.abs(p.x - X) < 2.4 && Math.abs(p.z - q.z) < q.w / 2 + 1.2 && Math.abs(p.y - q.y) < 2,
            want = (cmr.al < 2 && !cmr.shut) || dpPeople(wS) || crwAt(wS),
            o0 = q.o;
        q.o = Math.max(0, Math.min(1, q.o + ((want ? 1 : -1) * dt) / 0.9));
        if (o0 !== q.o && (o0 === 1 || o0 === 0)) arkSnd('door', { x: X, y: q.y + 1, z: q.z }, 30);
        q.m.visible = q.o < 1;
        q.m.position.y = q.y + q.t / 2 + q.t * 0.98 * q.o;
        q.m.scale.y = 1;
        const c = q.o < 0.7;
        q.obs[0] = c ? (q.s > 0 ? CR.hw + 0.2 : -CR.hw - 0.5) : 1e9;
        q.obs[2] = c ? q.obs[0] + 0.3 : 1e9;
    }
}
const CMR_CR = [
    [-24, 192],
    [24, 192],
    [0, 168],
];
function cmrCrane(g) {
    const C = cmr.crane,
        G = (C.g = new THREE.Group()),
        or = hqMat({ color: 0x7a4018 }),
        dk = hqMat({ color: 0x23262c });
    G.position.set(AK.x, AK.y1, 192);
    g.add(G);
    for (const d of [-0.7, 0.7]) hqAdd(G, new THREE.BoxGeometry(CR.hw * 2 - 1, 0.5, 0.3), or, 0, 13.9, d);
    const T = (C.t = new THREE.Group());
    G.add(T);
    hqAdd(T, new THREE.BoxGeometry(2.0, 0.6, 2.2), dk, 0, 13.7, 0);
    C.w = [-0.6, 0.6].map((x) => hqAdd(T, new THREE.BoxGeometry(0.05, 1, 0.05), dk, x, 0, 0));
    C.b = new THREE.Group();
    T.add(C.b);
    hqAdd(
        C.b,
        new THREE.BoxGeometry(2.4, 1.7, 2.0),
        hqMat({
            map: hqTex(128, 96, (k) => {
                k.fillStyle = '#4a5a70';
                k.fillRect(0, 0, 128, 96);
                k.fillStyle = '#35435a';
                for (let x = 6; x < 128; x += 14) k.fillRect(x, 4, 6, 88);
                k.fillStyle = '#0f1620';
                k.fillRect(18, 32, 92, 30);
                arkLogo(k, 'word', 64, 47, 12, '#e8f2ff');
            }),
        }),
        0,
        0.85,
        0
    );
    hqAdd(C.b, new THREE.BoxGeometry(1.5, 0.14, 0.2), or, 0, 1.78, 0);
    C.p = C.p || [CMR_CR[0][0], CMR_CR[0][1], CR.f];
    C.obs = [1e9, 0, 1e9, 0, CR.f - 0.6, CR.f + 2.4];
    ark.obs.push(C.obs);
    arkBtn(
        g,
        'クレーン',
        '#a8521e',
        [AK.x + 16.5, AK.y1 + CR.f + 1.2, CR.z1 - 2.27],
        [0, 0, -1],
        'crn',
        () => cmrAsk('cr', (cmr.crane.to + 1) % 3),
        null,
        0.16
    );
}

function cmrCraneTick(dt) {
    const C = cmr.crane;
    if (!C.g) return;
    const q = CMR_CR[C.to],
        P = C.p,
        d = Math.hypot(q[0] - P[0], q[1] - P[1]),
        up = CR.f + 7,
        mv = (a, b, v) => a + Math.max(-v, Math.min(v, b - a));
    let on = false;
    if (d > 0.02) {
        if (P[2] < up) {
            P[2] = mv(P[2], up, dt * 2.2);
            on = true;
        } else {
            const v = dt * 4.2;
            P[0] += ((q[0] - P[0]) / d) * Math.min(v, d);
            P[1] += ((q[1] - P[1]) / d) * Math.min(v, d);
            on = true;
        }
    } else if (
        P[2] > CR.f &&
        !dpPeople((p) => Math.abs(p.x - AK.x - P[0]) < 1.9 && Math.abs(p.z - P[1]) < 1.7 && p.y < AK.y1 + CR.f + 1)
    ) {
        P[2] = mv(P[2], CR.f, dt * 1.8);
        on = true;
        if (P[2] <= CR.f) arkSnd('unlock', { x: AK.x + P[0], y: AK.y1 + P[2], z: P[1] }, 50);
    }
    C.g.position.z = P[1];
    C.t.position.x = P[0];
    C.b.position.y = P[2];
    const L = 13.5 - P[2] - 1.8;
    for (const w of C.w) {
        w.scale.y = L;
        w.position.y = P[2] + 1.8 + L / 2;
    }
    const dn = P[2] < CR.f + 1.9;
    C.obs[0] = dn ? P[0] - 1.25 : 1e9;
    C.obs[2] = dn ? P[0] + 1.25 : 1e9;
    C.obs[1] = P[1] - 1.05;
    C.obs[3] = P[1] + 1.05;
    if (on && (C.sn = (C.sn || 0) - dt) < 0) {
        C.sn = 1.2;
        arkSnd('lift', { x: AK.x + P[0], y: AK.y1 + 8, z: P[1] }, 45, 0.5);
    }
}

function cmrSeatLab(g) {
    const Y = AK.y1 + 0.2;
    [
        ['平常', '#2b8a5a', 'al', 0],
        ['警戒', '#b3841a', 'al', 1],
        ['非常', '#b3261e', 'al', 2],
        ['PV', '#2f7bd0', 'pv', 1],
        ['出勤', '#5a3fb8', 'wk', 1],
        ['通常', '#4c5568', 'wk', 0],
        ['停電', '#34406a', 'dk', 1],
    ].forEach(([t, c, k, v], i) =>
        arkBtn(
            g,
            t,
            c,
            [AK.x - (i - 3) * 0.4, Y + 0.8, 134.66],
            [0, 1, -0.35],
            'c' + k + v,
            () => cmrAsk(k, v),
            k === 'al' ? () => cmr.al === v : k === 'wk' && v ? () => !!crw.all : undefined,
            0.13
        )
    );
    hqLabel(g, '司令席', 0.62, 0.13, '#6e3412', '#ffe9c4', AK.x, Y + 0.38, 132.685, Math.PI);
    lobbySeats.push({
        cx: AK.x,
        x: AK.x,
        z: 133.1,
        y: Y + 0.5,
        yaw: 0,
        backDir: 0,
        range: 1.0,
        base: Y,
        front: [-1, 0],
        tea: 1,
    });
    for (const x of [-13, 13]) {
        hqLabel(g, 'モデレーター席', 1.1, 0.16, '#0e4a56', '#d6f8ff', AK.x + x, AK.y1 + 0.45, 134.372, Math.PI);
        lobbySeats.push({
            cx: AK.x + x,
            x: AK.x + x,
            z: 133.95,
            y: AK.y1 + 0.5,
            yaw: 0,
            backDir: 0,
            range: 0.9,
            base: AK.y1,
            front: [0, -0.9],
            tea: 1,
        });
    }
}

function cmrAsk(k, v) {
    const big = CMR_BIG.test(k);
    if (!(big ? adminReal() : isStaff())) {
        secSfx('deny');
        lobbyDrinkToast('本物の管理者だけが使えます');
        return;
    }
    const t = Math.floor(fsvNow() / 1000);
    cmrSet(k, v, t, true);
    broadcastEvent('hq', null, { hq: ['cm', k, v, t].join(',') });
}

function cmrRemote(id, a) {
    const k = a[1],
        v = parseInt(a[2], 10),
        t = parseInt(a[3], 10),
        big = CMR_BIG.test(k);
    if (!(v >= 0 && v < 9) || !(t > 0) || Math.abs(t - fsvNow() / 1000) > 7200) return;
    if (k === 'bk' ? !!remotePlayers[id] : big ? lbaFrom(id) : isPlayerAdmin(id) || isPlayerMod(id)) cmrSet(k, v, t);
}

function cmrSet(k, v, t, me) {
    const here = player.position.y < -46,
        p = { x: AK.x, y: AK.y1, z: 150 };
    if (k === 'al' && v < 3) {
        if (cmr.al !== v && here) {
            arkSnd('unlock', p, 200);
            cmrSay(
                [
                    '警戒レベルを、平常に戻しました。通常の業務に戻ってください。',
                    '警戒レベルを、警戒に引き上げます。職員は、持ち場についてください。',
                    '非常事態です。扉を閉鎖します。職員は、落ち着いて指示に従ってください。',
                ][v]
            );
        }
        cmr.al = v;
        cmr.alT = t;
        if (me) lobbyDrinkToast('警戒レベル: ' + CMR_AL[v][0]);
    } else if (k === 'lt' && v < 7) {
        cmr.lt = v;
        if (here) arkSnd('unlock', p, 200, 0.7);
    } else if (k === 'ms') cmr.mute = v ? 0 : 1;
    else if (k === 'sc' && v < 4) {
        cmr.sc = v;
        cmr.scAt = 0;
    } else if (k === 'cf') {
        cmr.cf = t;
        if (here) arkSnd('chime', p, 200, 0.8);
    } else if (k === 'sh') {
        cmr.shut = v ? 1 : 0;
        if (here) cmrSay(v ? '司令室の扉を、閉鎖します。' : '司令室の扉を、開放しました。');
    } else if (k === 'md') cmr.md = v ? 1 : 0;
    else if (k === 'cr' && v < 3) cmr.crane.to = v;
    else if (k === 'pv') cmr.pvT = v ? t : 0;
    else if (k === 'wk') {
        stfmAllSet(v, t);
        if (me) lobbyDrinkToast(v ? '全員に出勤を指示しました' : '通常の勤務に戻します');
    } else if (k === 'dk') {
        if (!cmr.dark) {
            cmr.dark = 1;
            cmr.bk = [0, 0, 0];
            if (here) {
                arkSnd('unlock', p, 200);
                cmrSay('主電源が停止しました。3か所の遮断器を、入れ直してください。');
            }
        }
    } else if (k === 'bk' && v < 3) {
        cmr.bk[v] = 1;
        if (here) arkSnd('unlock', p, 200);
        if (cmr.bk.every(Boolean) && cmr.dark) {
            cmr.dark = 0;
            if (here) cmrSay('主電源が復旧しました。お疲れさまでした。');
        }
    }
}
