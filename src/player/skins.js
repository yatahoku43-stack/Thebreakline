// ===== スキン(見た目だけ。性能は一切変わらない。他の人にも見える) =====
const SKIN_STORAGE_KEY = 'breakline_skin_v1';
const SKIN_SLOT_IDS = ['head', 'torso', 'shoes'];
function skBox(g, w, h, d, mat, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true;
    m.raycast = () => {};
    g.add(m);
    return m;
}
function skCyl(g, rt, rb, h, seg, mat, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true;
    m.raycast = () => {};
    g.add(m);
    return m;
}
function skCone(g, r, h, mat, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true;
    m.raycast = () => {};
    g.add(m);
    return m;
}
function skSph(g, r, mat, x, y, z, sx, sy, sz) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.scale.set(sx || 1, sy || 1, sz || 1);
    m.castShadow = true;
    m.raycast = () => {};
    g.add(m);
    return m;
}
function skTorus(g, r, t, mat, x, y, z, rx, ry, rz, arc) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 24, arc || Math.PI * 2), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.raycast = () => {};
    g.add(m);
    return m;
}
function skCanvasTex(w, h, draw, nearest) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (nearest) {
        t.magFilter = THREE.NearestFilter;
        t.minFilter = THREE.NearestFilter;
        t.generateMipmaps = false;
    }
    return t;
}
function skFeathers(g, mat, side, x, y, z, n, len) {
    for (let i = 0; i < n; i++) {
        const l = len - i * len * 0.14,
            a = 0.35 + i * 0.28;
        const f = skBox(
            g,
            0.09,
            l,
            0.02,
            mat,
            x + (side * Math.sin(a) * l) / 2,
            y + (Math.cos(a) * l) / 2,
            z,
            0,
            0,
            -side * a
        );
        f.rotation.y = side * 0.25;
    }
}

const SKINS = {
    head: [
        { id: 'none', name: 'なし', icon: '🚫' },
        {
            id: 'cap',
            name: 'キャップ',
            icon: '🧢',
            build(D, mk) {
                const g = new THREE.Group();
                const c = mk(0xd83a3a);
                const dome = new THREE.Mesh(
                    new THREE.SphereGeometry(0.43, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
                    c
                );
                dome.position.y = 0.04;
                dome.raycast = () => {};
                g.add(dome);
                skBox(g, 0.5, 0.04, 0.3, mk(0xa82727), 0, 0.12, 0.5, 0.15, 0, 0);
                skSph(g, 0.04, mk(0xf2f2f2), 0, 0.46, 0);
                return g;
            },
        },
        {
            id: 'neko',
            name: 'ネコ耳',
            icon: '🐱',
            build(D, mk) {
                const g = new THREE.Group();
                const o = mk(0x22252c),
                    p = mk(0xff8fb8);
                for (const s of [-1, 1]) {
                    skCone(g, 0.11, 0.24, o, s * 0.21, 0.4, 0.02, 0, 0, -s * 0.35);
                    skCone(g, 0.07, 0.17, p, s * 0.21, 0.39, 0.06, 0, 0, -s * 0.35);
                }
                return g;
            },
        },
        {
            id: 'usagi',
            name: 'ウサ耳',
            icon: '🐰',
            build(D, mk) {
                const g = new THREE.Group();
                const w = mk(0xf6f6f8),
                    p = mk(0xffb3c8);
                for (const s of [-1, 1]) {
                    skCyl(g, 0.065, 0.07, 0.5, 10, w, s * 0.14, 0.63, 0, 0, 0, -s * 0.16);
                    skSph(g, 0.068, w, s * 0.14 + s * 0.04, 0.88, 0);
                    skBox(g, 0.05, 0.38, 0.015, p, s * 0.14, 0.62, 0.06, 0, 0, -s * 0.16);
                }
                return g;
            },
        },
        {
            id: 'headphone',
            name: 'ヘッドホン',
            icon: '🎧',
            build(D, mk) {
                const g = new THREE.Group();
                const b = mk(0x20232a),
                    c = mk(0xe03a3a);
                skTorus(g, 0.44, 0.035, b, 0, 0, 0, 0, 0, 0, Math.PI);
                for (const s of [-1, 1]) {
                    skCyl(g, 0.13, 0.13, 0.09, 14, c, s * 0.44, 0, 0, 0, 0, Math.PI / 2);
                    skCyl(g, 0.1, 0.1, 0.03, 14, mk(0x111318), s * 0.495, 0, 0, 0, 0, Math.PI / 2);
                }
                return g;
            },
        },
        {
            id: 'crown',
            name: '王冠',
            icon: '👑',
            build(D, mk) {
                const g = new THREE.Group();
                const gold = mk(0xffc928, { metalness: 0.7, roughness: 0.3, emissive: 0x4a3200 });
                skCyl(g, 0.3, 0.27, 0.14, 12, gold, 0, 0.42, 0);
                for (let i = 0; i < 5; i++) {
                    const a = (i / 5) * Math.PI * 2;
                    skCone(g, 0.06, 0.18, gold, Math.sin(a) * 0.29, 0.58, Math.cos(a) * 0.29);
                    skSph(g, 0.025, mk(0xff3a5a, { emissive: 0x500010 }), Math.sin(a) * 0.29, 0.69, Math.cos(a) * 0.29);
                }
                skSph(g, 0.045, mk(0x3ac8ff, { emissive: 0x0a3a50 }), 0, 0.43, 0.29);
                return g;
            },
        },
        {
            id: 'owl',
            name: 'フクロウハット',
            icon: '🦉',
            build(D, mk) {
                const g = new THREE.Group();
                const br = mk(0x7a5232),
                    w = mk(0xf6f2e6),
                    k = mk(0x111111);
                const dome = new THREE.Mesh(
                    new THREE.SphereGeometry(0.44, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
                    br
                );
                dome.position.y = 0.06;
                dome.raycast = () => {};
                g.add(dome);
                for (const s of [-1, 1]) {
                    skSph(g, 0.11, w, s * 0.13, 0.24, 0.38, 1, 1, 0.45);
                    skSph(g, 0.055, k, s * 0.13, 0.24, 0.425);
                    skSph(g, 0.018, w, s * 0.15, 0.26, 0.45);
                    skCone(g, 0.07, 0.2, br, s * 0.27, 0.5, 0.02, 0, 0, -s * 0.3);
                }
                skCone(g, 0.04, 0.1, mk(0xff9a1a), 0, 0.12, 0.45, Math.PI / 2, 0, 0);
                return g;
            },
        },
        {
            id: 'sunglass',
            name: 'サングラス',
            icon: '🕶️',
            build(D, mk) {
                const g = new THREE.Group();
                const l = mk(0x0b0b10, { roughness: 0.2, metalness: 0.4 }),
                    f = mk(0x1b1b22);
                for (const s of [-1, 1]) {
                    skBox(g, 0.2, 0.12, 0.035, l, s * 0.15, 0.04, 0.365, 0, -s * 0.4, 0);
                    skBox(g, 0.02, 0.02, 0.28, f, s * 0.355, 0.07, 0.14, 0, -s * 0.15, 0);
                }
                skBox(g, 0.1, 0.025, 0.03, f, 0, 0.07, 0.395);
                return g;
            },
        },
        {
            id: 'pixelglass',
            name: 'ピクセルサングラス',
            icon: '😎',
            build(D, mk) {
                const g = new THREE.Group();
                const PIX = [
                    '########################',
                    '#######w#w#########w#w##',
                    '.#####w#w##..#####w#w##.',
                    '..###w#w##....###w#w##..',
                    '...######......######...',
                ];
                const tex = skCanvasTex(
                    24 * 8,
                    5 * 8,
                    (c) => {
                        c.clearRect(0, 0, 24 * 8, 5 * 8);
                        PIX.forEach((row, y) => {
                            for (let x = 0; x < 24; x++) {
                                const ch = row[x];
                                if (ch === '.') continue;
                                c.fillStyle = ch === 'w' ? '#fff' : '#000';
                                c.fillRect(x * 8, y * 8, 8, 8);
                            }
                        });
                    },
                    true
                );
                const m = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.425, 0.425, 0.2, 24, 1, true, -1.1, 2.2),
                    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })
                );
                m.position.y = 0.06;
                m.raycast = () => {};
                g.add(m);
                g.userData.mats = [m.material];
                return g;
            },
        },
        {
            id: 'mohawk',
            name: 'モヒカン',
            icon: '🤘',
            build(D, mk) {
                const g = new THREE.Group();
                const c = mk(0xff3fa8, { emissive: 0x4a0a30 });
                for (let i = -3; i <= 3; i++) {
                    const z = i * 0.11,
                        h = 0.3 - Math.abs(i) * 0.03;
                    skBox(
                        g,
                        0.06,
                        h,
                        0.09,
                        c,
                        0,
                        Math.sqrt(Math.max(0.0001, 0.16 - z * z)) + h / 2 - 0.02,
                        z,
                        i * 0.12,
                        0,
                        0
                    );
                }
                return g;
            },
        },
        {
            id: 'oni',
            name: '鬼の角',
            icon: '👹',
            build(D, mk) {
                const g = new THREE.Group();
                const c = mk(0xff4a1f),
                    t = mk(0xffe0b0);
                for (const s of [-1, 1]) {
                    skCone(g, 0.075, 0.28, c, s * 0.15, 0.4, 0.2, 0.55, 0, -s * 0.2);
                    skCone(g, 0.03, 0.08, t, s * 0.17, 0.53, 0.29, 0.55, 0, -s * 0.2);
                }
                return g;
            },
        },
        {
            id: 'halo',
            name: '天使の輪',
            icon: '😇',
            build(D, mk) {
                const g = new THREE.Group();
                skTorus(g, 0.24, 0.03, mk(0xffe36a, { emissive: 0xaa8a10 }), 0, 0.68, 0, Math.PI / 2, 0, 0);
                return g;
            },
        },
    ],
    torso: [
        { id: 'none', name: 'なし', icon: '🚫' },
        {
            id: 'parka',
            name: 'パーカー',
            icon: '🧥',
            build(D, mk) {
                const g = new THREE.Group();
                const c = mk(0x2f6fd6),
                    d = mk(0x2458ad);
                skBox(g, D.tw * 1.1, D.th * 1.08, D.td * 1.2, c, 0, 0, 0);
                skSph(g, 0.14, d, 0, D.th * 0.5, -D.td * 0.62, 1.5, 0.9, 0.8);
                skBox(g, D.tw * 0.5, 0.1, 0.02, d, 0, -0.1, D.td * 0.6 + 0.01);
                for (const s of [-1, 1])
                    skBox(g, 0.015, 0.1, 0.015, mk(0xf2f2f2), s * 0.05, D.th * 0.35, D.td * 0.6 + 0.01);
                return g;
            },
        },
        {
            id: 'armor',
            name: 'アーマーベスト',
            icon: '🛡️',
            build(D, mk) {
                const g = new THREE.Group();
                const c = mk(0x4a5260, { metalness: 0.4 }),
                    d = mk(0x2b3038, { metalness: 0.4 }),
                    a = mk(0xffb02e);
                skBox(g, D.tw * 1.12, D.th * 0.92, D.td * 1.25, c, 0, 0, 0);
                for (const z of [D.td * 0.62 + 0.02, -D.td * 0.62 - 0.02]) {
                    skBox(g, D.tw * 0.8, D.th * 0.7, 0.05, d, 0, 0, z);
                    skBox(g, D.tw * 0.8, 0.04, 0.055, a, 0, 0.02, z);
                }
                for (const s of [-1, 1]) skBox(g, 0.2, 0.06, 0.26, d, s * (D.sx + 0.01), D.th * 0.42, 0, 0, 0, s * 0.2);
                return g;
            },
        },
        {
            id: 'sukajan',
            name: 'スカジャン',
            icon: '🐉',
            build(D, mk) {
                const g = new THREE.Group();
                const gold = mk(0xffc83a);
                skBox(g, D.tw * 1.1, D.th * 1.05, D.td * 1.2, mk(0x15151a), 0, 0, 0);
                skBox(g, D.tw * 1.12, 0.05, D.td * 1.22, gold, 0, -D.th * 0.5 + 0.03, 0);
                skBox(g, D.tw * 1.0, 0.05, D.td * 1.2, mk(0xd8222a), 0, D.th * 0.5, 0);
                const tex = skCanvasTex(128, 128, (c) => {
                    c.clearRect(0, 0, 128, 128);
                    c.fillStyle = '#ffc83a';
                    c.font = 'bold 110px sans-serif';
                    c.textAlign = 'center';
                    c.textBaseline = 'middle';
                    c.fillText('龍', 64, 70);
                });
                const p = new THREE.Mesh(
                    new THREE.PlaneGeometry(0.34, 0.34),
                    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
                );
                p.position.set(0, 0, -D.td * 0.6 - 0.011);
                p.rotation.y = Math.PI;
                p.raycast = () => {};
                g.add(p);
                g.userData.mats = [p.material];
                return g;
            },
        },
        {
            id: 'cape',
            name: 'マント',
            icon: '🦸',
            build(D, mk) {
                const g = new THREE.Group();
                const r = mk(0xb01c2e, { side: THREE.DoubleSide });
                skBox(g, D.tw * 1.05, 0.95, 0.03, r, 0, D.th * 0.5 - 0.47, -D.td * 0.62, 0.1, 0, 0);
                skBox(g, D.tw * 1.1, 0.06, D.td * 1.2, mk(0x8a1020), 0, D.th * 0.5, 0);
                for (const s of [-1, 1])
                    skSph(g, 0.04, mk(0xffc928, { metalness: 0.6 }), s * D.tw * 0.38, D.th * 0.5, D.td * 0.55);
                return g;
            },
        },
        {
            id: 'space',
            name: '宇宙服風',
            icon: '👨‍🚀',
            build(D, mk) {
                const g = new THREE.Group();
                const w = mk(0xf2f4f8);
                skBox(g, D.tw * 1.15, D.th * 1.05, D.td * 1.3, w, 0, 0, 0);
                skBox(g, D.tw * 0.5, 0.16, 0.03, mk(0x303844), 0, 0.03, D.td * 0.66 + 0.01);
                [
                    [-0.1, 0x39ff7a],
                    [0, 0xff4a4a],
                    [0.1, 0x39e8ff],
                ].forEach(([x, col]) =>
                    skBox(g, 0.045, 0.045, 0.02, mk(col, { emissive: col }), x, 0.03, D.td * 0.66 + 0.03)
                );
                skBox(g, D.tw * 0.7, D.th * 0.9, 0.18, mk(0xd6dae2), 0, 0, -D.td * 0.65 - 0.09);
                return g;
            },
        },
        {
            id: 'happi',
            name: 'お祭り服(法被)',
            icon: '🏮',
            build(D, mk) {
                const g = new THREE.Group();
                const w = mk(0xf6f6f6);
                skBox(g, D.tw * 1.12, D.th * 1.1, D.td * 1.25, mk(0x1b3a8a), 0, 0, 0);
                skBox(g, D.tw * 1.14, 0.05, D.td * 1.27, w, 0, -D.th * 0.5 + 0.03, 0);
                skBox(g, D.tw * 1.14, 0.07, D.td * 1.27, mk(0xd8222a), 0, -0.07, 0);
                for (const s of [-1, 1])
                    skBox(g, 0.06, D.th * 1.08, 0.02, w, s * 0.12, 0, D.td * 0.63 + 0.01, 0, 0, s * 0.18);
                const tex = skCanvasTex(128, 128, (c) => {
                    c.clearRect(0, 0, 128, 128);
                    c.fillStyle = '#fff';
                    c.beginPath();
                    c.arc(64, 64, 58, 0, 7);
                    c.fill();
                    c.fillStyle = '#1b3a8a';
                    c.font = 'bold 84px sans-serif';
                    c.textAlign = 'center';
                    c.textBaseline = 'middle';
                    c.fillText('祭', 64, 68);
                });
                const p = new THREE.Mesh(
                    new THREE.PlaneGeometry(0.32, 0.32),
                    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
                );
                p.position.set(0, 0.02, -D.td * 0.625 - 0.011);
                p.rotation.y = Math.PI;
                p.raycast = () => {};
                g.add(p);
                g.userData.mats = [p.material];
                return g;
            },
        },
        {
            id: 'jet',
            name: 'ジェットパック',
            icon: '🚀',
            build(D, mk) {
                const g = new THREE.Group();
                const gr = mk(0x6b7380, { metalness: 0.5 }),
                    fl = mk(0xff8a1a, { emissive: 0xff6a00 }),
                    fl2 = mk(0xffe27a, { emissive: 0xffc84a });
                skBox(g, D.tw * 1.02, 0.05, D.td * 1.1, mk(0x2b3038), 0, 0.05, 0);
                for (const s of [-1, 1]) {
                    skCyl(g, 0.075, 0.085, 0.44, 10, gr, s * 0.13, 0, -D.td * 0.5 - 0.1);
                    skCone(g, 0.06, 0.1, mk(0xff7a1a), s * 0.13, -0.27, -D.td * 0.5 - 0.1, Math.PI, 0, 0);
                    skCone(g, 0.05, 0.26, fl, s * 0.13, -0.43, -D.td * 0.5 - 0.1, Math.PI, 0, 0);
                    skCone(g, 0.03, 0.16, fl2, s * 0.13, -0.39, -D.td * 0.5 - 0.1, Math.PI, 0, 0);
                }
                return g;
            },
        },
        {
            id: 'spike',
            name: 'とげとげ肩パッド',
            icon: '⛓️',
            build(D, mk) {
                const g = new THREE.Group();
                const m = mk(0x2a2d35, { metalness: 0.6, roughness: 0.4 }),
                    sp = mk(0xcfd4dc, { metalness: 0.7 });
                for (const s of [-1, 1]) {
                    const x = s * (D.sx + 0.04),
                        y = D.th * 0.45;
                    skSph(g, 0.13, m, x, y, 0);
                    [
                        [0, 1, 0],
                        [s, 0.6, 0],
                        [0, 0.6, 1],
                        [0, 0.6, -1],
                        [s * 0.5, 0.9, 0.6],
                        [s * 0.5, 0.9, -0.6],
                    ].forEach(([dx, dy, dz]) => {
                        const v = new THREE.Vector3(dx, dy, dz).normalize();
                        const c = skCone(g, 0.04, 0.18, sp, x + v.x * 0.17, y + v.y * 0.17, v.z * 0.17);
                        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
                    });
                }
                skBox(g, 0.05, 0.55, 0.02, m, 0.05, 0, D.td * 0.58, 0, 0, 0.6);
                skBox(g, 0.05, 0.55, 0.02, m, -0.05, 0, D.td * 0.58, 0, 0, -0.6);
                return g;
            },
        },
        {
            id: 'wings',
            name: '羽',
            icon: '🪽',
            build(D, mk) {
                const g = new THREE.Group();
                const w = mk(0xffffff, { side: THREE.DoubleSide, emissive: 0x303030 });
                for (const s of [-1, 1]) skFeathers(g, w, s, s * 0.1, D.th * 0.2, -D.td * 0.6, 4, 0.62);
                return g;
            },
        },
    ],
    shoes: [
        { id: 'none', name: 'なし', icon: '🚫' },
        {
            id: 'sneaker',
            name: 'スニーカー',
            icon: '👟',
            build(D, mk) {
                const g = new THREE.Group();
                skBox(g, 0.15, 0.08, 0.3, mk(0xf4f4f6), 0, 0.065, 0.06);
                skBox(g, 0.16, 0.026, 0.31, mk(0xd8222a), 0, 0.013, 0.06);
                skBox(g, 0.1, 0.03, 0.1, mk(0xd8222a), 0, 0.11, 0.0);
                return g;
            },
        },
        {
            id: 'boot',
            name: 'ブーツ',
            icon: '🥾',
            build(D, mk) {
                const g = new THREE.Group();
                const b = mk(0x6b4423);
                skCyl(g, 0.08, 0.088, 0.24, 10, b, 0, 0.14, 0);
                skCyl(g, 0.09, 0.09, 0.04, 10, mk(0x8d5c33), 0, 0.27, 0);
                skBox(g, 0.15, 0.08, 0.3, b, 0, 0.04, 0.06);
                skBox(g, 0.16, 0.025, 0.31, mk(0x241a12), 0, 0.012, 0.06);
                return g;
            },
        },
        {
            id: 'glow',
            name: '光るソール',
            icon: '✨',
            build(D, mk) {
                const g = new THREE.Group();
                skBox(g, 0.15, 0.08, 0.3, mk(0x20232b), 0, 0.07, 0.06);
                skBox(g, 0.17, 0.03, 0.32, mk(0x39e8ff, { emissive: 0x39e8ff }), 0, 0.015, 0.06);
                return g;
            },
        },
        {
            id: 'rocket',
            name: 'ロケットブーツ風',
            icon: '🔥',
            build(D, mk) {
                const g = new THREE.Group();
                skBox(g, 0.16, 0.1, 0.3, mk(0x8a929e, { metalness: 0.5 }), 0, 0.075, 0.05);
                skBox(g, 0.165, 0.03, 0.12, mk(0xd8222a), 0, 0.11, 0.1);
                skCone(g, 0.055, 0.1, mk(0xff7a1a, { emissive: 0xff5a00 }), 0, 0.06, -0.14, -Math.PI / 2, 0, 0);
                skCone(g, 0.03, 0.14, mk(0xffe27a, { emissive: 0xffc84a }), 0, 0.04, -0.23, -Math.PI / 2, 0, 0);
                return g;
            },
        },
        {
            id: 'geta',
            name: '下駄',
            icon: '🩴',
            build(D, mk) {
                const g = new THREE.Group();
                const w = mk(0xb67a3e);
                skBox(g, 0.15, 0.025, 0.3, w, 0, 0.08, 0.06);
                skBox(g, 0.15, 0.065, 0.04, w, 0, 0.035, 0.0);
                skBox(g, 0.15, 0.065, 0.04, w, 0, 0.035, 0.17);
                skBox(g, 0.16, 0.025, 0.035, mk(0xd8222a), 0, 0.11, 0.06);
                return g;
            },
        },
        {
            id: 'platform',
            name: '鉄の厚底',
            icon: '⚙️',
            build(D, mk) {
                const g = new THREE.Group();
                skBox(g, 0.17, 0.14, 0.32, mk(0x3d424c, { metalness: 0.5 }), 0, 0.07, 0.05);
                skBox(g, 0.18, 0.02, 0.33, mk(0x8e96a3, { metalness: 0.6 }), 0, 0.15, 0.05);
                skBox(g, 0.13, 0.05, 0.22, mk(0x20232b), 0, 0.18, 0.02);
                return g;
            },
        },
        {
            id: 'winged',
            name: '羽つきシューズ',
            icon: '🕊️',
            build(D, mk, side) {
                const g = new THREE.Group();
                const w = mk(0xffffff, { side: THREE.DoubleSide, emissive: 0x303030 });
                skBox(g, 0.15, 0.08, 0.3, mk(0xf4f4f6), 0, 0.065, 0.06);
                skBox(g, 0.16, 0.026, 0.31, mk(0x59b8ff), 0, 0.013, 0.06);
                skFeathers(g, w, side || 1, (side || 1) * 0.09, 0.16, -0.02, 3, 0.2);
                return g;
            },
        },
        {
            id: 'flame',
            name: '炎のブーツ',
            icon: '👺',
            build(D, mk, side) {
                const g = new THREE.Group();
                const b = mk(0x1b1b20);
                skCyl(g, 0.078, 0.085, 0.22, 10, b, 0, 0.13, 0);
                skBox(g, 0.15, 0.08, 0.3, b, 0, 0.04, 0.06);
                skBox(g, 0.16, 0.026, 0.31, mk(0xff3a1a, { emissive: 0xff2a00 }), 0, 0.013, 0.06);
                for (let i = 0; i < 6; i++) {
                    const a = (i / 6) * Math.PI * 2;
                    skCone(
                        g,
                        0.035,
                        0.17 + (i % 2) * 0.06,
                        mk(i % 2 ? 0xffd34a : 0xff7a1a, { emissive: i % 2 ? 0xffb020 : 0xff5a00 }),
                        Math.sin(a) * 0.085,
                        0.2 + (i % 2) * 0.03,
                        Math.cos(a) * 0.085
                    );
                }
                return g;
            },
        },
    ],
};
// カジュアル系(後ろに足す。番号がずれないように)
SKINS.head.push(
    {
        id: 'knit',
        name: 'ニット帽',
        icon: '🧶',
        build(D, mk) {
            const g = new THREE.Group();
            const dome = new THREE.Mesh(
                new THREE.SphereGeometry(0.43, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
                mk(0x3a7a5a)
            );
            dome.position.y = 0.04;
            dome.raycast = () => {};
            g.add(dome);
            skCyl(g, 0.44, 0.44, 0.1, 18, mk(0x2a5a42), 0, 0.12, 0);
            skSph(g, 0.075, mk(0xf6f6f6), 0, 0.47, 0);
            return g;
        },
    },
    {
        id: 'bucket',
        name: 'バケットハット',
        icon: '🪣',
        build(D, mk) {
            const g = new THREE.Group();
            const c = mk(0xd9c9a0);
            skCyl(g, 0.37, 0.43, 0.22, 16, c, 0, 0.26, 0);
            skCyl(g, 0.62, 0.62, 0.03, 20, c, 0, 0.15, 0, 0.06, 0, 0);
            skCyl(g, 0.435, 0.435, 0.05, 16, mk(0x6b4a2a), 0, 0.2, 0);
            return g;
        },
    },
    {
        id: 'hachimaki',
        name: 'はちまき',
        icon: '🎌',
        build(D, mk) {
            const g = new THREE.Group();
            const b = new THREE.Mesh(
                new THREE.CylinderGeometry(0.41, 0.41, 0.1, 20, 1, true),
                mk(0xf6f6f6, { side: THREE.DoubleSide })
            );
            b.position.y = 0.14;
            b.raycast = () => {};
            g.add(b);
            skSph(g, 0.06, mk(0xd8222a), 0, 0.14, 0.4, 1, 1, 0.25);
            for (const s of [-1, 1]) skBox(g, 0.045, 0.26, 0.01, mk(0xf6f6f6), s * 0.05, 0.02, -0.42, 0.2, 0, s * 0.2);
            return g;
        },
    }
);
SKINS.torso.push(
    {
        id: 'tshirt',
        name: 'Tシャツ',
        icon: '👕',
        build(D, mk) {
            const g = new THREE.Group();
            const w = mk(0xf4f4f6);
            skBox(g, D.tw * 1.06, D.th * 1.04, D.td * 1.14, w, 0, 0, 0);
            for (const s of [-1, 1]) skBox(g, 0.156, 0.165, 0.2, w, s * D.sx, D.th * 0.35, 0);
            const tex = skCanvasTex(128, 128, (c) => {
                c.clearRect(0, 0, 128, 128);
                c.fillStyle = '#e03a3a';
                c.beginPath();
                c.arc(64, 64, 52, 0, 7);
                c.fill();
                c.fillStyle = '#fff';
                c.font = 'bold 54px sans-serif';
                c.textAlign = 'center';
                c.textBaseline = 'middle';
                c.fillText('BL', 64, 68);
            });
            const p = new THREE.Mesh(
                new THREE.PlaneGeometry(0.22, 0.22),
                new THREE.MeshBasicMaterial({ map: tex, transparent: true })
            );
            p.position.set(0, 0.02, D.td * 0.57 + 0.012);
            p.raycast = () => {};
            g.add(p);
            g.userData.mats = [p.material];
            return g;
        },
    },
    {
        id: 'border',
        name: 'ボーダーシャツ',
        icon: '🎽',
        build(D, mk) {
            const g = new THREE.Group();
            const a = mk(0xf4f4f6),
                b = mk(0x1d2f6b);
            for (let i = 0; i < 5; i++)
                skBox(
                    g,
                    D.tw * 1.07,
                    (D.th * 1.04) / 5,
                    D.td * 1.15,
                    i % 2 ? a : b,
                    0,
                    D.th * 0.52 - ((D.th * 1.04) / 5) * (i + 0.5),
                    0
                );
            for (const s of [-1, 1]) skBox(g, 0.156, 0.165, 0.2, b, s * D.sx, D.th * 0.35, 0);
            return g;
        },
    },
    {
        id: 'uniform',
        name: 'ユニフォーム(10番)',
        icon: '⚽',
        build(D, mk) {
            const g = new THREE.Group();
            skBox(g, D.tw * 1.08, D.th * 1.06, D.td * 1.16, mk(0xf2c500), 0, 0, 0);
            skBox(g, D.tw * 1.0, 0.05, D.td * 1.1, mk(0x1f6fd0), 0, D.th * 0.5, 0);
            for (const s of [-1, 1]) skBox(g, 0.03, D.th * 0.9, D.td * 1.17, mk(0x1f6fd0), s * D.tw * 0.5, 0, 0);
            const mkNum = (size) =>
                skCanvasTex(128, 128, (c) => {
                    c.clearRect(0, 0, 128, 128);
                    c.fillStyle = '#1f3a8a';
                    c.font = 'bold ' + size + 'px sans-serif';
                    c.textAlign = 'center';
                    c.textBaseline = 'middle';
                    c.fillText('10', 64, 68);
                });
            const tb = mkNum(96),
                tf = mkNum(46);
            const pb = new THREE.Mesh(
                new THREE.PlaneGeometry(0.3, 0.3),
                new THREE.MeshBasicMaterial({ map: tb, transparent: true, side: THREE.DoubleSide })
            );
            pb.position.set(0, 0.0, -D.td * 0.58 - 0.011);
            pb.rotation.y = Math.PI;
            pb.raycast = () => {};
            g.add(pb);
            const pf = new THREE.Mesh(
                new THREE.PlaneGeometry(0.16, 0.16),
                new THREE.MeshBasicMaterial({ map: tf, transparent: true })
            );
            pf.position.set(0, 0.05, D.td * 0.58 + 0.011);
            pf.raycast = () => {};
            g.add(pf);
            g.userData.mats = [pb.material, pf.material];
            return g;
        },
    },
    {
        id: 'overall',
        name: 'オーバーオール',
        icon: '👖',
        build(D, mk) {
            const g = new THREE.Group();
            const d = mk(0x3a5f9a);
            skBox(g, D.tw * 1.04, D.th * 1.04, D.td * 1.14, mk(0xf4f4f6), 0, 0, 0);
            skBox(g, D.tw * 0.72, D.th * 0.98, 0.03, d, 0, -0.02, D.td * 0.57 + 0.015);
            skBox(g, D.tw * 0.72, D.th * 0.98, 0.03, d, 0, -0.02, -D.td * 0.57 - 0.015);
            for (const s of [-1, 1]) skBox(g, 0.06, D.th * 0.95, 0.04, d, s * 0.2, 0.02, D.td * 0.57 + 0.015);
            skBox(g, 0.2, 0.1, 0.02, mk(0xf2c500), 0, 0.0, D.td * 0.57 + 0.04);
            for (const s of [-1, 1])
                skSph(g, 0.022, mk(0xffc928, { metalness: 0.6 }), s * 0.2, D.th * 0.28, D.td * 0.57 + 0.04);
            return g;
        },
    },
    {
        id: 'aloha',
        name: 'アロハシャツ',
        icon: '🌺',
        build(D, mk) {
            const g = new THREE.Group();
            const tex = skCanvasTex(128, 128, (c) => {
                c.fillStyle = '#17b5a6';
                c.fillRect(0, 0, 128, 128);
                const f = ['#ff4a6a', '#ffd34a', '#ffffff'];
                for (let i = 0; i < 16; i++) {
                    c.fillStyle = f[i % 3];
                    const x = ((i * 37) % 120) + 4,
                        y = ((i * 53) % 120) + 4;
                    for (let k = 0; k < 5; k++) {
                        c.beginPath();
                        c.arc(x + Math.cos(k * 1.256) * 7, y + Math.sin(k * 1.256) * 7, 5, 0, 7);
                        c.fill();
                    }
                    c.fillStyle = '#ffb000';
                    c.beginPath();
                    c.arc(x, y, 4, 0, 7);
                    c.fill();
                }
            });
            const m = mk(0xffffff, { map: tex });
            skBox(g, D.tw * 1.07, D.th * 1.05, D.td * 1.15, m, 0, 0, 0);
            for (const s of [-1, 1]) skBox(g, 0.156, 0.165, 0.2, m, s * D.sx, D.th * 0.35, 0);
            skBox(g, D.tw * 0.3, 0.05, D.td * 1.17, mk(0xf4f4f6), 0, D.th * 0.5, 0);
            return g;
        },
    },
    {
        id: 'track',
        name: 'ジャージ',
        icon: '🏃',
        build(D, mk) {
            const g = new THREE.Group();
            const w = mk(0xf4f4f6);
            skBox(g, D.tw * 1.1, D.th * 1.06, D.td * 1.2, mk(0x1a2a5a), 0, 0, 0);
            skBox(g, D.tw * 0.9, 0.06, D.td * 1.15, w, 0, D.th * 0.5, 0);
            for (const s of [-1, 1]) {
                skBox(g, 0.03, D.th * 1.0, 0.02, w, s * 0.17, 0, D.td * 0.6 + 0.011);
                skBox(g, 0.03, D.th * 1.0, 0.02, w, s * 0.2, 0, D.td * 0.6 + 0.011);
            }
            skBox(g, 0.012, D.th * 0.95, 0.02, mk(0x9aa4b8), 0, 0, D.td * 0.6 + 0.011);
            return g;
        },
    },
    {
        id: 'apron',
        name: 'エプロン',
        icon: '🍳',
        build(D, mk) {
            const g = new THREE.Group();
            const a = mk(0xe8dcc0);
            skBox(g, D.tw * 1.04, D.th * 1.04, D.td * 1.14, mk(0x4a4f5a), 0, 0, 0);
            skBox(g, D.tw * 0.74, D.th * 1.0, 0.03, a, 0, -0.03, D.td * 0.57 + 0.015);
            skBox(g, D.tw * 0.5, 0.11, 0.03, mk(0xc9b98f), 0, -0.1, D.td * 0.57 + 0.04);
            for (const s of [-1, 1]) skBox(g, 0.045, D.th * 0.55, 0.03, a, s * 0.2, D.th * 0.28, D.td * 0.57 + 0.015);
            skBox(g, D.tw * 1.05, 0.04, D.td * 1.15, a, 0, -0.04, 0);
            return g;
        },
    },
    {
        id: 'tank',
        name: 'タンクトップ',
        icon: '🏝️',
        build(D, mk) {
            const g = new THREE.Group();
            skBox(g, D.tw * 0.92, D.th * 1.04, D.td * 1.12, mk(0x20232b), 0, 0, 0);
            skBox(g, D.tw * 0.93, 0.07, D.td * 1.13, mk(0xff8a1a), 0, -0.05, 0);
            for (const s of [-1, 1]) skBox(g, 0.07, 0.1, D.td * 1.0, mk(0x20232b), s * 0.17, D.th * 0.5, 0);
            return g;
        },
    }
);
SKINS.shoes.push(
    {
        id: 'sandal',
        name: 'サンダル',
        icon: '🩴',
        build(D, mk) {
            const g = new THREE.Group();
            skBox(g, 0.15, 0.025, 0.3, mk(0x8d6b3f), 0, 0.013, 0.06);
            const st = mk(0x2b2b2b);
            skBox(g, 0.16, 0.02, 0.04, st, 0, 0.05, 0.02, 0.15, 0, 0);
            skBox(g, 0.16, 0.02, 0.04, st, 0, 0.05, 0.13, -0.15, 0, 0);
            return g;
        },
    },
    {
        id: 'slipper',
        name: 'もこもこスリッパ',
        icon: '🧸',
        build(D, mk) {
            const g = new THREE.Group();
            skBox(g, 0.15, 0.025, 0.3, mk(0xf4f4f6), 0, 0.013, 0.06);
            skSph(g, 0.1, mk(0xffb6d0), 0, 0.075, 0.07, 1, 0.65, 1.5);
            skSph(g, 0.06, mk(0xffd0e0), 0, 0.1, 0.0, 1, 0.8, 1);
            return g;
        },
    },
    {
        id: 'hightop',
        name: 'ハイカット',
        icon: '⭐',
        build(D, mk) {
            const g = new THREE.Group();
            const w = mk(0xf4f4f6);
            skBox(g, 0.15, 0.08, 0.3, w, 0, 0.065, 0.06);
            skCyl(g, 0.075, 0.08, 0.17, 10, w, 0, 0.16, -0.02);
            skBox(g, 0.152, 0.05, 0.1, mk(0x20232b), 0, 0.07, 0.17);
            skBox(g, 0.16, 0.026, 0.31, mk(0xd8222a), 0, 0.013, 0.06);
            skCyl(g, 0.045, 0.045, 0.012, 10, mk(0xd8222a), (D ? 0 : 0) + 0.077, 0.17, -0.02, 0, 0, Math.PI / 2);
            return g;
        },
    }
);
// 頭と靴の追加(第3弾・10種ずつ)。胴の衣装とそろえられる物が中心。番号がずれないように、必ず後ろへ足す(頭と靴は32まで)
function skDome(g, r, k, mat, y, o) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 12, 0, Math.PI * 2, 0, Math.PI * k), mat);
    m.position.y = y || 0;
    if (o) m.scale.set(o[0], o[1], o[2]);
    m.raycast = () => {};
    g.add(m);
    return m;
}
function skShell(g, r, y0, y1, a, mat, h) {
    const m = new THREE.Mesh(
        new THREE.SphereGeometry(r, 24, 12, Math.PI * 1.5 - a, a * 2, y0 * Math.PI, (y1 - y0) * Math.PI),
        mat
    );
    if (h) m.position.y = h;
    m.raycast = () => {};
    mat.side = THREE.DoubleSide;
    g.add(m);
    return m;
} // 球の殻の一部。真後ろを中心に、左右へ a ずつ(顔の所は開く)
SKINS.head.push(
    {
        id: 'silkhat',
        name: 'シルクハット',
        icon: '🎩',
        build(D, mk) {
            const g = new THREE.Group(),
                h = new THREE.Group(),
                k = mk(0x1c1e27, { roughness: 0.35 }),
                r = mk(0xa81e35);
            h.position.set(0, 0.24, -0.02);
            h.rotation.set(-0.06, 0, -0.1);
            g.add(h);
            skCyl(h, 0.58, 0.58, 0.03, 28, k, 0, 0, 0);
            skTorus(h, 0.575, 0.022, k, 0, 0.012, 0, Math.PI / 2, 0, 0);
            skCyl(h, 0.41, 0.36, 0.5, 26, k, 0, 0.26, 0);
            skCyl(h, 0.372, 0.366, 0.09, 26, r, 0, 0.065, 0);
            skTorus(h, 0.4, 0.014, k, 0, 0.51, 0, Math.PI / 2, 0, 0);
            return g;
        },
    },
    {
        id: 'cowboy',
        name: 'カウボーイハット',
        icon: '🤠',
        build(D, mk) {
            const g = new THREE.Group(),
                b = mk(0x9a6233, { side: THREE.DoubleSide }),
                d = mk(0x4a2b14),
                au = mk(0xf0c04a, { metalness: 0.5 });
            const geo = new THREE.RingGeometry(0.34, 0.7, 36, 5),
                p = geo.attributes.position;
            for (let i = 0; i < p.count; i++) {
                const x = p.getX(i),
                    z = p.getY(i),
                    q = Math.max(0, Math.abs(x) - 0.3) / 0.4;
                p.setXYZ(i, x * (1 - q * 0.12), 0.24 + q * q * 0.26 - Math.max(0, Math.abs(z) - 0.42) * 0.22, z);
            }
            geo.computeVertexNormals();
            const m = new THREE.Mesh(geo, b);
            m.raycast = () => {};
            g.add(m);
            skCyl(g, 0.29, 0.385, 0.3, 24, b, 0, 0.38, 0);
            for (const s of [-1, 1]) skSph(g, 0.17, b, s * 0.12, 0.53, 0, 0.95, 0.55, 1.45);
            skCyl(g, 0.382, 0.39, 0.055, 24, d, 0, 0.275, 0);
            skBox(g, 0.08, 0.06, 0.02, au, 0, 0.275, 0.39);
            return g;
        },
    },
    {
        id: 'piratehat',
        name: '海賊の帽子',
        icon: '🏴‍☠️',
        build(D, mk) {
            const g = new THREE.Group(),
                k = mk(0x1d1a22, { side: THREE.DoubleSide }),
                au = mk(0xe6b84a, { metalness: 0.5 });
            skDome(g, 0.43, 0.46, k, 0.05);
            const sh = new THREE.Shape();
            sh.moveTo(-0.62, 0.02);
            sh.quadraticCurveTo(-0.44, 0.24, -0.3, 0.25);
            sh.quadraticCurveTo(0, 0.52, 0.3, 0.25);
            sh.quadraticCurveTo(0.44, 0.24, 0.62, 0.02);
            sh.quadraticCurveTo(0, -0.1, -0.62, 0.02);
            for (const f of [-1, 1]) {
                const m = new THREE.Mesh(
                    new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }),
                    k
                );
                m.position.set(0, 0.2, f > 0 ? 0.36 : -0.39);
                m.rotation.x = f * -0.16;
                m.raycast = () => {};
                g.add(m);
            }
            const c = new THREE.CatmullRomCurve3(
                    [
                        [-0.62, 0.22],
                        [-0.42, 0.42],
                        [-0.28, 0.46],
                        [0, 0.6],
                        [0.28, 0.46],
                        [0.42, 0.42],
                        [0.62, 0.22],
                    ].map((q) => new THREE.Vector3(q[0], q[1], 0.375 - (q[1] - 0.2) * 0.16))
                ),
                t = new THREE.Mesh(new THREE.TubeGeometry(c, 30, 0.016, 6), au);
            t.raycast = () => {};
            g.add(t);
            const f = skFace(
                g,
                0.26,
                0.24,
                (q, W, H) => {
                    q.fillStyle = '#1d1a22';
                    q.fillRect(0, 0, W, H);
                    q.strokeStyle = '#f4f0e4';
                    q.lineWidth = H * 0.09;
                    q.lineCap = 'round';
                    for (const s of [-1, 1]) {
                        q.beginPath();
                        q.moveTo(W * (0.5 - s * 0.36), H * 0.62);
                        q.lineTo(W * (0.5 + s * 0.36), H * 0.92);
                        q.stroke();
                    }
                    q.fillStyle = '#f4f0e4';
                    q.beginPath();
                    q.arc(W / 2, H * 0.36, H * 0.27, 0, 7);
                    q.fill();
                    q.fillRect(W * 0.36, H * 0.46, W * 0.28, H * 0.24);
                    q.fillStyle = '#1d1a22';
                    for (const s of [-1, 1]) {
                        q.beginPath();
                        q.arc(W / 2 + s * W * 0.105, H * 0.36, H * 0.075, 0, 7);
                        q.fill();
                    }
                },
                0.4,
                0.372
            );
            if (f && f.rotation) f.rotation.x = -0.16;
            return g;
        },
    },
    {
        id: 'chefhat',
        name: 'コック帽',
        icon: '👨‍🍳',
        build(D, mk) {
            const g = new THREE.Group(),
                w = mk(0xfafafa),
                e = mk(0xe6e9ee);
            skCyl(g, 0.4, 0.395, 0.24, 24, w, 0, 0.32, 0);
            for (let i = 0; i < 16; i++) {
                const a = (i / 16) * Math.PI * 2;
                skBox(g, 0.012, 0.23, 0.012, e, Math.sin(a) * 0.398, 0.32, Math.cos(a) * 0.398, 0, a, 0);
            }
            for (let i = 0; i < 7; i++) {
                const a = (i / 7) * Math.PI * 2;
                skSph(g, 0.205, w, Math.sin(a) * 0.27, 0.54, Math.cos(a) * 0.27, 1, 0.85, 1);
            }
            skSph(g, 0.3, w, 0, 0.6, 0, 1, 0.6, 1);
            return g;
        },
    },
    {
        id: 'ninjahood',
        name: '忍び頭巾',
        icon: '🥷',
        build(D, mk) {
            const g = new THREE.Group(),
                k = mk(0x222738),
                m = mk(0xb9c2d0, { metalness: 0.5, roughness: 0.3 }),
                r = mk(0xa3202f);
            skShell(g, 0.445, 0, 0.4, Math.PI, k);
            skShell(g, 0.445, 0.4, 0.555, 2.35, k);
            skShell(g, 0.445, 0.555, 0.98, Math.PI, k);
            skBox(g, 0.3, 0.11, 0.04, m, 0, 0.225, 0.425, -0.5, 0, 0);
            for (const s of [-1, 1]) skSph(g, 0.016, k, s * 0.115, 0.236, 0.446);
            skTorus(g, 0.4, 0.022, r, 0, 0.215, 0, Math.PI / 2, 0, 0);
            skSph(g, 0.055, r, 0, 0.2, -0.43);
            for (const s of [-1, 1]) skBox(g, 0.075, 0.36, 0.014, r, s * 0.075, 0.02, -0.5, 0.24, 0, s * 0.26);
            return g;
        },
    },
    {
        id: 'kabuto',
        name: '武者の兜',
        icon: '🏯',
        build(D, mk) {
            const g = new THREE.Group(),
                k = mk(0x23262f, { metalness: 0.35, roughness: 0.4 }),
                r = mk(0xb81f2f),
                au = mk(0xe8b94a, { metalness: 0.5, roughness: 0.3 });
            skDome(g, 0.455, 0.46, k, 0.04);
            for (let i = 0; i < 10; i++) {
                const a = (i / 10) * Math.PI * 2,
                    t = new THREE.Mesh(new THREE.TorusGeometry(0.455, 0.008, 4, 10, Math.PI * 0.42), au);
                t.position.y = 0.04;
                t.rotation.set(0, a, Math.PI * 0.08);
                t.raycast = () => {};
                g.add(t);
            }
            skSph(g, 0.05, au, 0, 0.5, 0, 1, 0.6, 1);
            for (let i = 0; i < 4; i++) {
                const m = new THREE.Mesh(
                    new THREE.CylinderGeometry(
                        0.455 + i * 0.045,
                        0.485 + i * 0.045,
                        0.085,
                        24,
                        1,
                        true,
                        Math.PI * 0.36,
                        Math.PI * 1.28
                    ),
                    mk(i % 2 ? 0xb81f2f : 0x23262f, { side: THREE.DoubleSide })
                );
                m.position.y = 0.06 - i * 0.08;
                m.raycast = () => {};
                g.add(m);
            }
            skBox(g, 0.46, 0.028, 0.15, k, 0, 0.14, 0.455, 0.55, 0, 0);
            skBox(g, 0.46, 0.016, 0.016, au, 0, 0.1, 0.52);
            for (const s of [-1, 1]) {
                const c = new THREE.CatmullRomCurve3(
                        [
                            [0.03, 0.22, 0.45],
                            [0.17, 0.34, 0.47],
                            [0.27, 0.55, 0.44],
                            [0.29, 0.8, 0.38],
                        ].map((q) => new THREE.Vector3(s * q[0], q[1], q[2]))
                    ),
                    n = 12,
                    geo = new THREE.TubeGeometry(c, n, 0.04, 6),
                    p = geo.attributes.position;
                for (let i = 0; i <= n; i++) {
                    const o = c.getPoint(i / n),
                        f = 1 - (i / n) * 0.85;
                    for (let j = 0; j <= 6; j++) {
                        const q = i * 7 + j;
                        p.setXYZ(
                            q,
                            o.x + (p.getX(q) - o.x) * f,
                            o.y + (p.getY(q) - o.y) * f,
                            o.z + (p.getZ(q) - o.z) * f * 0.5
                        );
                    }
                }
                geo.computeVertexNormals();
                const m = new THREE.Mesh(geo, au);
                m.raycast = () => {};
                g.add(m);
                skBox(g, 0.1, 0.13, 0.03, r, s * 0.455, 0.12, 0.2, 0, s * 1.0, 0);
            }
            skSph(g, 0.065, r, 0, 0.225, 0.46, 1, 1, 0.45);
            return g;
        },
    },
    {
        id: 'knighthelm',
        name: '騎士の兜',
        icon: '⚔️',
        build(D, mk) {
            const g = new THREE.Group(),
                m = mk(0xb9c2d0, { metalness: 0.5, roughness: 0.3 }),
                d = mk(0x7b8596, { metalness: 0.5 }),
                k = mk(0x0d0f15),
                b = mk(0x2458ad);
            skDome(g, 0.455, 0.5, m, 0.02);
            skCyl(g, 0.455, 0.43, 0.32, 26, m, 0, -0.14, 0);
            skCyl(g, 0.445, 0.47, 0.05, 26, d, 0, -0.31, 0);
            skBox(g, 0.44, 0.045, 0.06, k, 0, 0.055, 0.425);
            skBox(g, 0.05, 0.4, 0.04, d, 0, -0.03, 0.452);
            skTorus(g, 0.458, 0.018, d, 0, 0.11, 0, Math.PI / 2, 0, 0);
            for (const s of [-1, 1]) {
                for (let i = 0; i < 4; i++)
                    for (let j = 0; j < 2; j++)
                        skSph(
                            g,
                            0.016,
                            k,
                            s * (0.1 + i * 0.055),
                            -0.08 - j * 0.07,
                            Math.sqrt(0.449 * 0.449 - Math.pow(0.1 + i * 0.055, 2)) - 0.004
                        );
                skCyl(g, 0.045, 0.045, 0.03, 12, d, s * 0.46, 0.06, 0.04, 0, 0, Math.PI / 2);
            }
            for (let i = 0; i < 8; i++) {
                const a = -0.55 + i * 0.27;
                skSph(g, 0.085 - i * 0.004, b, 0, 0.02 + Math.cos(a) * 0.53, -Math.sin(a) * 0.53, 0.62, 1, 1.15);
            }
            return g;
        },
    },
    {
        id: 'dinohood',
        name: '恐竜のフード',
        icon: '🦖',
        build(D, mk) {
            const g = new THREE.Group(),
                c = mk(0x4fae4a),
                o = mk(0xff8a3a),
                w = mk(0xffffff),
                k = mk(0x14161d);
            skShell(g, 0.455, 0, 0.36, Math.PI, c);
            skShell(g, 0.455, 0.36, 0.92, 2.12, c);
            skSph(g, 0.25, c, 0, 0.36, 0.33, 1.12, 0.52, 1.0);
            for (const s of [-1, 1]) {
                skSph(g, 0.022, k, s * 0.07, 0.42, 0.56);
                skSph(g, 0.1, c, s * 0.21, 0.45, 0.17);
                skSph(g, 0.075, w, s * 0.232, 0.468, 0.225);
                skSph(g, 0.04, k, s * 0.245, 0.472, 0.275);
            }
            for (let i = 0; i < 7; i++) {
                const a = (i - 3) * 0.17;
                skCone(g, 0.03, 0.075, w, Math.sin(a) * 0.29, 0.255, 0.33 + Math.cos(a) * 0.225, Math.PI, 0, 0);
            }
            for (let i = 0; i < 5; i++) {
                const a = 0.15 + i * 0.42;
                skCone(g, 0.085 - i * 0.007, 0.17 - i * 0.012, o, 0, Math.cos(a) * 0.51, -Math.sin(a) * 0.51, -a, 0, 0);
            }
            return g;
        },
    },
    {
        id: 'robothead',
        name: 'ロボットの頭',
        icon: '🤖',
        build(D, mk) {
            const g = new THREE.Group(),
                m = mk(0xc4ccd8, { metalness: 0.4, roughness: 0.4 }),
                d = mk(0x3c4452),
                y = mk(0xffb52e, { emissive: 0x7a4a00 }),
                r = mk(0xff4a4a, { emissive: 0xb01010 });
            skBox(g, 0.9, 0.84, 0.88, m, 0, 0.05, 0);
            skBox(g, 0.94, 0.06, 0.92, d, 0, -0.35, 0);
            skBox(g, 0.94, 0.06, 0.92, d, 0, 0.46, 0);
            skFace(
                g,
                0.74,
                0.54,
                (q, W, H) => {
                    q.fillStyle = '#06141a';
                    q.fillRect(0, 0, W, H);
                    q.fillStyle = '#39ffb0';
                    for (const s of [-1, 1]) {
                        q.beginPath();
                        q.arc(W / 2 + s * W * 0.22, H * 0.4, H * 0.15, 0, 7);
                        q.fill();
                    }
                    q.fillRect(W * 0.32, H * 0.72, W * 0.36, H * 0.07);
                    for (const s of [-1, 1]) q.fillRect(W / 2 + s * W * 0.18 - H * 0.035, H * 0.64, H * 0.07, H * 0.12);
                    q.fillStyle = 'rgba(0,0,0,0.25)';
                    for (let i = 0; i < H; i += 8) q.fillRect(0, i, W, 3);
                },
                0.05,
                0.446
            );
            for (const s of [-1, 1]) {
                skCyl(g, 0.12, 0.12, 0.08, 16, d, s * 0.48, 0.02, 0, 0, 0, Math.PI / 2);
                skCyl(g, 0.06, 0.06, 0.1, 12, y, s * 0.495, 0.02, 0, 0, 0, Math.PI / 2);
            }
            skCyl(g, 0.018, 0.018, 0.2, 8, d, 0, 0.57, 0);
            skSph(g, 0.06, r, 0, 0.69, 0);
            return g;
        },
    },
    {
        id: 'firehair',
        name: '炎の髪',
        icon: '🔥',
        build(D, mk) {
            const g = new THREE.Group(),
                C = [
                    mk(0xff3a10, { emissive: 0xc02000 }),
                    mk(0xff8a1a, { emissive: 0xc05000 }),
                    mk(0xffd94a, { emissive: 0xb07a00 }),
                ];
            skDome(g, 0.435, 0.36, C[0], 0.03);
            let n = 5;
            const R = () => (n = (n * 16807) % 2147483647) / 2147483647;
            for (let k = 0; k < 3; k++)
                for (let i = 0, N = [12, 9, 4][k]; i < N; i++) {
                    const a = (i / N) * Math.PI * 2 + k * 0.4,
                        t = [0.92, 0.56, 0.2][k],
                        h = [0.3, 0.44, 0.58][k] * (0.85 + R() * 0.35),
                        x = Math.sin(t) * Math.sin(a),
                        y = Math.cos(t),
                        z = Math.sin(t) * Math.cos(a);
                    if (z > 0.62) continue;
                    const d = new THREE.Vector3(x * 0.42, 1, z * 0.42 - 0.22).normalize(),
                        m = skCone(
                            g,
                            [0.1, 0.12, 0.13][k],
                            h,
                            C[k],
                            x * 0.38 + d.x * h * 0.38,
                            0.03 + y * 0.38 + d.y * h * 0.38,
                            z * 0.38 + d.z * h * 0.38
                        );
                    (m && m.isMesh ? m : g.children[g.children.length - 1]).quaternion.setFromUnitVectors(
                        new THREE.Vector3(0, 1, 0),
                        d
                    );
                }
            return g;
        },
    }
);
SKINS.shoes.push(
    {
        id: 'loafer',
        name: '革靴',
        icon: '👞',
        build(D, mk) {
            const g = new THREE.Group(),
                b = mk(0x3a1d12, { roughness: 0.25 }),
                k = mk(0x17110e),
                au = mk(0xf0c04a, { metalness: 0.5 });
            skBox(g, 0.152, 0.022, 0.31, k, 0, 0.011, 0.06);
            skBox(g, 0.145, 0.03, 0.09, k, 0, 0.022, -0.05);
            skBox(g, 0.142, 0.07, 0.2, b, 0, 0.065, 0.0);
            skSph(g, 0.076, b, 0, 0.05, 0.14, 0.95, 0.72, 1.15);
            skBox(g, 0.146, 0.016, 0.05, k, 0, 0.096, 0.075, 0.2, 0, 0);
            skBox(g, 0.05, 0.02, 0.02, au, 0, 0.102, 0.085, 0.2, 0, 0);
            return g;
        },
    },
    {
        id: 'westernboot',
        name: 'ウエスタンブーツ',
        icon: '🤠',
        build(D, mk, side) {
            const g = new THREE.Group(),
                b = mk(0x8a5128),
                d = mk(0x4a2b14),
                au = mk(0xf0c04a, { metalness: 0.6 });
            skCyl(g, 0.095, 0.078, 0.26, 14, b, 0, 0.19, -0.02);
            for (const s of [-1, 1]) skBox(g, 0.018, 0.07, 0.1, b, s * 0.088, 0.33, -0.02);
            skTorus(g, 0.094, 0.009, d, 0, 0.315, -0.02, Math.PI / 2, 0, 0);
            skBox(g, 0.13, 0.07, 0.18, b, 0, 0.07, 0.04);
            skCone(g, 0.066, 0.13, b, 0, 0.062, 0.185, Math.PI / 2, 0, 0);
            skBox(g, 0.14, 0.02, 0.22, d, 0, 0.028, 0.1);
            skBox(g, 0.12, 0.05, 0.08, d, 0, 0.025, -0.055);
            skTorus(g, 0.085, 0.008, au, 0, 0.1, -0.02, Math.PI / 2, 0, 0);
            skCyl(g, 0.034, 0.034, 0.008, 8, au, 0, 0.1, -0.135, 0, 0, Math.PI / 2);
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                skCone(g, 0.01, 0.03, au, 0, 0.1 + Math.cos(a) * 0.042, -0.135 + Math.sin(a) * 0.042, a, 0, 0);
            }
            return g;
        },
    },
    {
        id: 'rainboot',
        name: '長ぐつ',
        icon: '☔',
        build(D, mk) {
            const g = new THREE.Group(),
                y = mk(0xffc81e, { roughness: 0.2 }),
                w = mk(0xf6f6f6),
                k = mk(0x8a5a10);
            skCyl(g, 0.098, 0.084, 0.24, 14, y, 0, 0.18, -0.01);
            skTorus(g, 0.098, 0.014, w, 0, 0.3, -0.01, Math.PI / 2, 0, 0);
            skBox(g, 0.15, 0.07, 0.2, y, 0, 0.06, 0.03);
            skSph(g, 0.082, y, 0, 0.055, 0.14, 0.95, 0.8, 1.05);
            skBox(g, 0.162, 0.026, 0.32, k, 0, 0.013, 0.06);
            skBox(g, 0.155, 0.014, 0.31, w, 0, 0.034, 0.06);
            return g;
        },
    },
    {
        id: 'roller',
        name: 'ローラースケート',
        icon: '🛼',
        build(D, mk) {
            const g = new THREE.Group(),
                w = mk(0xfafafa),
                p = mk(0xff5fa8),
                c = mk(0x38d6e8),
                d = mk(0x8a929e, { metalness: 0.5 });
            skBox(g, 0.142, 0.075, 0.27, w, 0, 0.115, 0.05);
            skCyl(g, 0.082, 0.076, 0.16, 12, w, 0, 0.22, -0.02);
            skTorus(g, 0.082, 0.012, p, 0, 0.3, -0.02, Math.PI / 2, 0, 0);
            skBox(g, 0.146, 0.018, 0.1, p, 0, 0.13, 0.12, 0.25, 0, 0);
            for (let i = 0; i < 3; i++) skBox(g, 0.09, 0.01, 0.012, c, 0, 0.165 + i * 0.035, 0.064 - i * 0.004);
            skBox(g, 0.12, 0.02, 0.28, d, 0, 0.068, 0.05);
            for (const s of [-1, 1])
                for (const z of [-0.045, 0.15]) {
                    skCyl(g, 0.036, 0.036, 0.036, 14, p, s * 0.064, 0.036, z, 0, 0, Math.PI / 2);
                    skCyl(g, 0.014, 0.014, 0.04, 8, w, s * 0.064, 0.036, z, 0, 0, Math.PI / 2);
                }
            skCyl(g, 0.024, 0.03, 0.045, 10, c, 0, 0.055, 0.205, 0.5, 0, 0);
            return g;
        },
    },
    {
        id: 'iceskate',
        name: 'スケート靴',
        icon: '⛸️',
        build(D, mk) {
            const g = new THREE.Group(),
                w = mk(0xf2f6fc),
                b = mk(0x4aa8ff),
                m = mk(0xd6e2f0, { metalness: 0.6, roughness: 0.2 });
            skBox(g, 0.138, 0.075, 0.27, w, 0, 0.115, 0.05);
            skCyl(g, 0.082, 0.074, 0.18, 12, w, 0, 0.23, -0.02);
            skTorus(g, 0.084, 0.018, b, 0, 0.32, -0.02, Math.PI / 2, 0, 0);
            for (let i = 0; i < 4; i++) skBox(g, 0.085, 0.009, 0.012, b, 0, 0.16 + i * 0.034, 0.064 - i * 0.003);
            skBox(g, 0.14, 0.02, 0.28, b, 0, 0.07, 0.05);
            for (const z of [-0.04, 0.13]) skBox(g, 0.035, 0.045, 0.05, m, 0, 0.042, z);
            skBox(g, 0.014, 0.028, 0.34, m, 0, 0.016, 0.06);
            skBox(g, 0.014, 0.03, 0.04, m, 0, 0.028, 0.238, -0.7, 0, 0);
            return g;
        },
    },
    {
        id: 'tabi',
        name: '忍びの足袋',
        icon: '🥷',
        build(D, mk) {
            const g = new THREE.Group(),
                k = mk(0x222738),
                d = mk(0x141824),
                r = mk(0xa3202f),
                w = mk(0xc9a86a);
            skCyl(g, 0.074, 0.07, 0.26, 12, k, 0, 0.18, -0.02);
            for (let i = 0; i < 4; i++)
                skTorus(
                    g,
                    0.076,
                    0.009,
                    i === 3 ? r : d,
                    0,
                    0.12 + i * 0.055,
                    -0.02,
                    Math.PI / 2 + (i % 2 ? 0.16 : -0.16),
                    0,
                    0
                );
            skBox(g, 0.13, 0.065, 0.18, k, 0, 0.065, 0.01);
            skBox(g, 0.076, 0.06, 0.12, k, -0.026, 0.062, 0.14);
            skBox(g, 0.038, 0.06, 0.12, k, 0.046, 0.062, 0.14);
            skBox(g, 0.145, 0.028, 0.31, w, 0, 0.014, 0.06);
            for (const s of [-1, 1]) skBox(g, 0.02, 0.016, 0.13, r, s * 0.034, 0.1, 0.085, 0.12, -s * 0.42, 0);
            return g;
        },
    },
    {
        id: 'catpaw',
        name: 'ねこの足',
        icon: '🐾',
        build(D, mk) {
            const g = new THREE.Group(),
                c = mk(0xf3a65a),
                w = mk(0xfff4e4),
                p = mk(0xff9fb0);
            skCyl(g, 0.088, 0.086, 0.17, 14, c, 0, 0.17, -0.02);
            skTorus(g, 0.088, 0.026, w, 0, 0.25, -0.02, Math.PI / 2, 0, 0);
            skSph(g, 0.115, w, 0, 0.082, 0.07, 0.86, 0.7, 1.32);
            for (const x of [-1, 0, 1]) {
                skSph(g, 0.046, w, x * 0.058, 0.055, 0.195 - Math.abs(x) * 0.014);
                skSph(g, 0.022, p, x * 0.058, 0.066, 0.235 - Math.abs(x) * 0.014, 1, 1, 0.5);
            }
            return g;
        },
    },
    {
        id: 'dinofoot',
        name: '恐竜の足',
        icon: '🦖',
        build(D, mk) {
            const g = new THREE.Group(),
                c = mk(0x4fae4a),
                d = mk(0x3a8a3a),
                o = mk(0xff8a3a),
                w = mk(0xfdf6e0);
            skCyl(g, 0.09, 0.094, 0.2, 12, c, 0, 0.17, -0.02);
            for (let i = 0; i < 3; i++) skCone(g, 0.032, 0.07, o, 0, 0.12 + i * 0.065, -0.125, -Math.PI / 2, 0, 0);
            skSph(g, 0.115, c, 0, 0.075, 0.05, 0.88, 0.65, 1.2);
            for (const x of [-1, 0, 1]) {
                skSph(g, 0.05, c, x * 0.06, 0.05, 0.165 - Math.abs(x) * 0.012, 1, 0.95, 1.3);
                skCone(g, 0.026, 0.085, w, x * 0.066, 0.034, 0.255 - Math.abs(x) * 0.014, Math.PI / 2, 0, 0);
            }
            for (const [x, y, z] of [
                [-0.075, 0.19, 0.03],
                [0.07, 0.22, 0.03],
                [0.04, 0.14, 0.066],
            ])
                skSph(g, 0.02, d, x, y, z);
            return g;
        },
    },
    {
        id: 'robofoot',
        name: 'ロボットの足',
        icon: '🤖',
        build(D, mk) {
            const g = new THREE.Group(),
                m = mk(0xc4ccd8, { metalness: 0.4, roughness: 0.4 }),
                d = mk(0x3c4452),
                y = mk(0x39ffb0, { emissive: 0x10a060 });
            skBox(g, 0.17, 0.07, 0.17, m, 0, 0.06, -0.01);
            skBox(g, 0.17, 0.055, 0.13, m, 0, 0.052, 0.155, 0.12, 0, 0);
            skBox(g, 0.176, 0.026, 0.33, d, 0, 0.013, 0.06);
            skBox(g, 0.1, 0.012, 0.012, y, 0, 0.058, 0.222);
            skCyl(g, 0.06, 0.06, 0.09, 12, d, 0, 0.13, -0.02);
            skBox(g, 0.16, 0.15, 0.16, m, 0, 0.24, -0.02);
            skBox(g, 0.08, 0.05, 0.012, y, 0, 0.255, 0.064);
            for (const s of [-1, 1]) {
                skCyl(g, 0.032, 0.032, 0.018, 12, d, s * 0.085, 0.24, -0.02, 0, 0, Math.PI / 2);
                skCyl(g, 0.012, 0.012, 0.12, 6, d, s * 0.05, 0.12, 0.05, -0.5, 0, 0);
            }
            return g;
        },
    },
    {
        id: 'crystalshoe',
        name: 'クリスタルの靴',
        icon: '💎',
        build(D, mk) {
            const g = new THREE.Group(),
                a = mk(0x7fe4ff, { emissive: 0x145a78, roughness: 0.15 }),
                b = mk(0xc6a4ff, { emissive: 0x3c1f78, roughness: 0.15 }),
                d = mk(0x26304a);
            skBox(g, 0.15, 0.08, 0.29, d, 0, 0.066, 0.06);
            skBox(g, 0.162, 0.028, 0.31, a, 0, 0.014, 0.06);
            skCyl(g, 0.074, 0.078, 0.15, 6, d, 0, 0.17, -0.02);
            for (let i = 0; i < 7; i++) {
                const t = (i / 7) * Math.PI * 2;
                skCone(
                    g,
                    0.03,
                    0.13 + (i % 3) * 0.035,
                    i % 2 ? b : a,
                    Math.sin(t) * 0.082,
                    0.21,
                    -0.02 + Math.cos(t) * 0.082,
                    Math.cos(t) * 0.35,
                    0,
                    -Math.sin(t) * 0.35
                );
            }
            for (const [x, z, h, c] of [
                [0, 0.17, 0.11, a],
                [-0.045, 0.13, 0.08, b],
                [0.045, 0.13, 0.08, b],
                [0, 0.1, 0.07, b],
            ])
                skCone(g, 0.03, h, c, x, 0.1 + h * 0.35, z, 0.35, 0, -x * 6);
            return g;
        },
    }
);
// 胴の追加(第3弾)。番号がずれないように、必ず後ろへ足す
function skFace(g, w, h, draw, y, z, back, px) {
    // 前か後ろに貼る絵
    const t = skCanvasTex(Math.round(w * (px || 420)), Math.round(h * (px || 420)), draw),
        m = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.3 })
        );
    m.position.set(0, y, back ? -z : z);
    if (back) m.rotation.y = Math.PI;
    m.raycast = () => {};
    g.add(m);
    (g.userData.mats = g.userData.mats || []).push(m.material);
    return m;
}
function skSleeves(g, D, m, cuff, len) {
    for (const s of [-1, 1]) {
        const l = len || 0.2;
        skBox(g, 0.156, l, 0.168, m, s * D.sx, D.th * 0.35 + 0.0825 - l / 2, 0);
        if (cuff) skBox(g, 0.164, 0.035, 0.176, cuff, s * D.sx, D.th * 0.35 + 0.0825 - l + 0.01, 0);
    }
}
function skBody(g, D, m, a, b, c) {
    return skBox(g, D.tw * (a || 1.1), D.th * (b || 1.06), D.td * (c || 1.2), m, 0, 0, 0);
}
function skButtons(g, D, m, n, x, z, r) {
    for (let i = 0; i < n; i++)
        skSph(g, r || 0.014, m, x || 0, D.th * 0.32 - (i * D.th * 0.68) / (n - 1), z, 1, 1, 0.5);
}
SKINS.torso.push(
    {
        id: 'santa',
        name: 'サンタ服',
        icon: '🎅',
        build(D, mk) {
            const g = new THREE.Group(),
                r = mk(0xc8182c),
                w = mk(0xfafafa),
                z = D.td * 0.62;
            skBody(g, D, r, 1.14, 1.08, 1.26);
            skBox(g, D.tw * 1.2, 0.075, D.td * 1.36, w, 0, -D.th * 0.52, 0);
            skBox(g, 0.085, D.th * 0.98, 0.03, w, 0, 0.02, z + 0.006);
            skBox(g, D.tw * 1.17, 0.06, D.td * 1.31, mk(0x17171c), 0, -0.07, 0);
            skBox(g, 0.11, 0.085, 0.02, mk(0xf2c24a, { metalness: 0.5 }), 0, -0.07, z + 0.032);
            skBox(g, 0.058, 0.036, 0.024, mk(0x17171c), 0, -0.07, z + 0.034);
            for (const s of [-1, 1]) skBox(g, 0.16, 0.07, 0.12, w, s * 0.12, D.th * 0.52, 0.05, 0, 0, -s * 0.2);
            skSleeves(g, D, r, w);
            return g;
        },
    },
    {
        id: 'reindeer',
        name: 'トナカイのセーター',
        icon: '🦌',
        build(D, mk) {
            const g = new THREE.Group(),
                c = mk(0x8f1d2a),
                d = mk(0xf2ead8);
            skBody(g, D, c);
            skBox(g, D.tw * 1.12, 0.045, D.td * 1.22, d, 0, -D.th * 0.5 + 0.02, 0);
            skFace(
                g,
                0.42,
                0.36,
                (q, W, H) => {
                    q.fillStyle = '#6b4226';
                    q.beginPath();
                    q.ellipse(W / 2, H * 0.62, W * 0.16, H * 0.24, 0, 0, 7);
                    q.fill();
                    q.strokeStyle = '#f2ead8';
                    q.lineWidth = 7;
                    q.lineCap = 'round';
                    for (const s of [-1, 1]) {
                        q.beginPath();
                        q.moveTo(W / 2 + s * W * 0.08, H * 0.4);
                        q.lineTo(W / 2 + s * W * 0.2, H * 0.12);
                        q.moveTo(W / 2 + s * W * 0.14, H * 0.27);
                        q.lineTo(W / 2 + s * W * 0.28, H * 0.24);
                        q.moveTo(W / 2 + s * W * 0.17, H * 0.18);
                        q.lineTo(W / 2 + s * W * 0.09, H * 0.08);
                        q.stroke();
                        q.fillStyle = '#fff';
                        q.beginPath();
                        q.arc(W / 2 + s * W * 0.06, H * 0.55, 8, 0, 7);
                        q.fill();
                        q.fillStyle = '#111';
                        q.beginPath();
                        q.arc(W / 2 + s * W * 0.06, H * 0.56, 4, 0, 7);
                        q.fill();
                    }
                },
                0.01,
                D.td * 0.6 + 0.006
            );
            skSph(g, 0.034, mk(0xff3a3a, { emissive: 0xa01010 }), 0, -0.045, D.td * 0.6 + 0.02);
            skSleeves(g, D, c, d);
            return g;
        },
    },
    {
        id: 'nordic',
        name: '雪柄のセーター',
        icon: '❄️',
        build(D, mk) {
            const g = new THREE.Group(),
                c = mk(0x1d3f73),
                w = mk(0xeef3fa);
            skBody(g, D, c);
            skTorus(g, 0.11, 0.032, w, 0, D.th * 0.53, 0, Math.PI / 2, 0, 0);
            const P = [
                    '#...#...#...#...',
                    '.#.#.#.#.#.#.#.#',
                    '..#...#...#...#.',
                    '................',
                    '#.#.#.#.#.#.#.#.',
                    '................',
                    '..#...#...#...#.',
                    '.###.###.###.###',
                    '..#...#...#...#.',
                ],
                dr = (q, W, H) => {
                    q.fillStyle = '#eef3fa';
                    const u = W / 16,
                        v = H / 9;
                    P.forEach((r, y) => {
                        for (let x = 0; x < 16; x++) if (r[x] === '#') q.fillRect(x * u, y * v, u - 1, v - 1);
                    });
                };
            for (const b of [0, 1]) skFace(g, 0.48, 0.24, dr, 0.05, D.td * 0.6 + 0.005, b);
            skSleeves(g, D, c, w);
            return g;
        },
    },
    {
        id: 'tuxedo',
        name: 'タキシード',
        icon: '🤵',
        build(D, mk) {
            const g = new THREE.Group(),
                k = mk(0x16181f),
                z = D.td * 0.6;
            skBody(g, D, k);
            skBox(g, 0.17, D.th * 0.84, 0.014, mk(0xfbfbfd), 0, 0.045, z + 0.004);
            skButtons(g, D, k, 3, 0, z + 0.014, 0.012);
            for (const s of [-1, 1]) {
                skBox(
                    g,
                    0.055,
                    0.3,
                    0.018,
                    mk(0x2b2f3a, { roughness: 0.25 }),
                    s * 0.082,
                    0.06,
                    z + 0.014,
                    0,
                    0,
                    -s * 0.22
                );
                skCone(g, 0.034, 0.07, mk(0xc21a30), s * 0.032, D.th * 0.44, z + 0.028, 0, 0, (s * Math.PI) / 2);
            }
            skBox(g, 0.055, 0.03, 0.012, mk(0xffffff), 0.15, 0.09, z + 0.01);
            for (const s of [-1, 1])
                skBox(g, 0.12, 0.26, 0.025, k, s * 0.075, -D.th * 0.5 - 0.1, -z + 0.01, 0.12, 0, s * 0.06);
            skSleeves(g, D, k);
            return g;
        },
    },
    {
        id: 'gakuran',
        name: '学ラン',
        icon: '🎓',
        build(D, mk) {
            const g = new THREE.Group(),
                k = mk(0x14161d),
                au = mk(0xf0c04a, { metalness: 0.5 }),
                z = D.td * 0.6;
            skBody(g, D, k, 1.1, 1.14);
            skBox(g, 0.25, 0.06, D.td * 1.05, k, 0, D.th * 0.6, 0);
            skBox(g, 0.008, D.th * 1.1, 0.008, mk(0x2d313c), 0.02, 0, z + 0.003);
            skButtons(g, D, au, 5, 0, z + 0.006, 0.02);
            skSph(g, 0.012, au, 0.08, D.th * 0.59, D.td * 0.53);
            skSleeves(g, D, k);
            return g;
        },
    },
    {
        id: 'kimono',
        name: '着物と羽織',
        icon: '👘',
        build(D, mk) {
            const g = new THREE.Group(),
                a = mk(0x27324f),
                b = mk(0x7d2438),
                w = mk(0xf4efe4),
                z = D.td * 0.6;
            skBody(g, D, b, 1.06, 1.3, 1.14);
            for (const s of [-1, 1]) {
                skBox(g, 0.05, 0.27, 0.016, w, s * 0.045, D.th * 0.28, z + 0.0, 0, 0, s * 0.42);
                skBox(g, D.tw * 0.3, D.th * 1.42, D.td * 1.3, a, s * D.tw * 0.44, -0.03, 0);
            }
            skBox(g, D.tw * 1.18, D.th * 1.42, 0.03, a, 0, -0.03, -z);
            skBox(g, 0.32, 0.075, 0.02, mk(0xd9b25a), 0, -0.1, z + 0.004);
            for (const s of [-1, 1]) skSph(g, 0.022, w, s * 0.17, 0.09, D.td * 0.65, 1, 1, 0.3);
            for (const s of [-1, 1]) {
                skBox(g, 0.165, 0.24, 0.18, a, s * D.sx, D.th * 0.15, 0);
                skBox(g, 0.1, 0.13, 0.15, a, s * (D.sx + 0.01), -D.th * 0.24, -0.02);
            }
            return g;
        },
    },
    {
        id: 'leather',
        name: '革ジャン',
        icon: '🏍️',
        build(D, mk) {
            const g = new THREE.Group(),
                k = mk(0x1b1b1f, { roughness: 0.3 }),
                m = mk(0xc9ced8, { metalness: 0.6, roughness: 0.3 }),
                z = D.td * 0.62;
            skBody(g, D, k, 1.14, 1.0, 1.24);
            skBox(g, 0.12, D.th * 0.9, 0.012, mk(0xf1f1f3), 0, 0.03, z + 0.002);
            for (const s of [-1, 1]) {
                skBox(g, 0.1, 0.17, 0.022, k, s * 0.095, 0.1, z + 0.014, 0, 0, -s * 0.3);
                skBox(g, 0.008, D.th * 0.8, 0.012, m, s * 0.062, -0.02, z + 0.012);
                skBox(g, 0.09, 0.009, 0.01, m, s * 0.16, -0.07, z + 0.006, 0, 0, s * 0.3);
            }
            skBox(g, D.tw * 1.17, 0.045, D.td * 1.28, mk(0x0e0e11), 0, -D.th * 0.46, 0);
            skBox(g, 0.06, 0.05, 0.02, m, 0, -D.th * 0.46, z + 0.024);
            skSleeves(g, D, k, null, 0.22);
            skFace(
                g,
                0.36,
                0.3,
                (q, W, H) => {
                    q.fillStyle = '#f2f2f4';
                    q.beginPath();
                    q.arc(W / 2, H * 0.42, W * 0.24, 0, 7);
                    q.fill();
                    q.fillRect(W * 0.38, H * 0.55, W * 0.24, H * 0.25);
                    q.fillStyle = '#1b1b1f';
                    for (const s of [-1, 1]) {
                        q.beginPath();
                        q.arc(W / 2 + s * W * 0.1, H * 0.42, W * 0.065, 0, 7);
                        q.fill();
                    }
                    for (let i = -1; i < 2; i++) q.fillRect(W * (0.5 + i * 0.08) - 2, H * 0.66, 4, H * 0.14);
                },
                0.02,
                z + 0.004,
                1
            );
            return g;
        },
    },
    {
        id: 'samurai',
        name: '武者の鎧',
        icon: '🏯',
        build(D, mk) {
            const g = new THREE.Group(),
                k = mk(0x23262f, { metalness: 0.3 }),
                r = mk(0xb81f2f),
                au = mk(0xe0b04a, { metalness: 0.5 });
            skBody(g, D, k, 1.14, 0.96, 1.28);
            for (let i = 0; i < 4; i++)
                skBox(g, D.tw * 1.16, 0.016, D.td * 1.31, i % 2 ? au : r, 0, 0.13 - i * 0.085, 0);
            for (const s of [-1, 1])
                for (let i = 0; i < 4; i++)
                    skBox(
                        g,
                        0.205,
                        0.052,
                        0.235,
                        i % 2 ? r : k,
                        s * (D.sx + 0.03 + i * 0.012),
                        D.th * 0.5 - i * 0.052,
                        0,
                        0,
                        0,
                        -s * 0.12
                    );
            for (let j = -1; j < 2; j++)
                for (let i = 0; i < 3; i++)
                    for (const s of [-1, 1])
                        skBox(
                            g,
                            0.15,
                            0.05,
                            0.02,
                            i % 2 ? r : k,
                            j * 0.16,
                            -D.th * 0.5 - 0.03 - i * 0.052,
                            s * (D.td * 0.6 + i * 0.012)
                        );
            skSph(g, 0.045, au, 0, 0.08, D.td * 0.64, 1, 1, 0.4);
            return g;
        },
    },
    {
        id: 'knight',
        name: '騎士の鎧',
        icon: '⚔️',
        build(D, mk) {
            const g = new THREE.Group(),
                m = mk(0xb9c2d0, { metalness: 0.5, roughness: 0.3 }),
                d = mk(0x7b8596, { metalness: 0.5 }),
                b = mk(0x2458ad);
            skBody(g, D, m, 1.12, 0.98, 1.24);
            skSph(g, 0.2, m, 0, 0.05, D.td * 0.42, 1.0, 0.9, 0.55);
            skBox(g, D.tw * 0.44, D.th * 1.5, 0.02, b, 0, -0.1, D.td * 0.74);
            skBox(g, 0.035, 0.22, 0.012, mk(0xf4f6fa), 0, 0.04, D.td * 0.76 + 0.004);
            skBox(g, 0.13, 0.035, 0.012, mk(0xf4f6fa), 0, 0.075, D.td * 0.76 + 0.004);
            skBox(g, D.tw * 1.16, 0.05, D.td * 1.62, mk(0x6b4423), 0, -0.13, 0.02);
            for (const s of [-1, 1]) {
                skSph(g, 0.125, m, s * (D.sx + 0.02), D.th * 0.42, 0, 1.0, 0.8, 1.05);
                skTorus(g, 0.105, 0.013, d, s * (D.sx + 0.03), D.th * 0.34, 0, Math.PI / 2, 0, 0);
            }
            return g;
        },
    },
    {
        id: 'ninja',
        name: '忍び装束',
        icon: '🥷',
        build(D, mk) {
            const g = new THREE.Group(),
                k = mk(0x222738),
                d = mk(0x141824),
                r = mk(0xa3202f),
                z = D.td * 0.58;
            skBody(g, D, k, 1.08, 1.08, 1.16);
            for (const s of [-1, 1]) skBox(g, 0.05, 0.34, 0.016, d, s * 0.05, 0.06, z + 0.006, 0, 0, s * 0.36);
            skBox(g, D.tw * 1.12, 0.07, D.td * 1.22, r, 0, -0.11, 0);
            for (const s of [-1, 1])
                skBox(g, 0.045, 0.22, 0.012, r, -0.12 + s * 0.03, -0.24, z + 0.014, 0, 0, s * 0.12);
            skSleeves(g, D, k, d);
            skCyl(g, 0.017, 0.017, 0.62, 8, mk(0x111318), 0, 0.05, -D.td * 0.72, 0, 0, 0.75);
            skCyl(g, 0.021, 0.021, 0.19, 8, r, 0.265, 0.297, -D.td * 0.72, 0, 0, 0.75);
            return g;
        },
    },
    {
        id: 'pirate',
        name: '海賊のコート',
        icon: '🏴‍☠️',
        build(D, mk) {
            const g = new THREE.Group(),
                c = mk(0x5a1f2c),
                au = mk(0xe6b84a, { metalness: 0.5 }),
                w = mk(0xf3ecdc),
                z = D.td * 0.6;
            skBox(g, D.tw * 1.02, D.th * 1.04, D.td * 1.1, w, 0, 0, 0);
            for (const s of [-1, 1]) {
                skBox(g, D.tw * 0.36, D.th * 1.62, D.td * 1.26, c, s * D.tw * 0.42, -0.08, 0);
                skBox(g, 0.018, D.th * 1.55, 0.016, au, s * D.tw * 0.24, -0.08, D.td * 0.64);
                for (let i = 0; i < 4; i++) skSph(g, 0.015, au, s * 0.15, 0.13 - i * 0.085, D.td * 0.65, 1, 1, 0.5);
                skBox(g, 0.21, 0.022, 0.2, au, s * D.sx, D.th * 0.51, 0);
            }
            skBox(g, D.tw * 1.2, D.th * 1.62, 0.03, c, 0, -0.08, -z);
            skBox(g, D.tw * 0.5, 0.05, 0.02, mk(0x3a2413), 0, -0.1, z);
            skBox(g, 0.07, 0.06, 0.02, au, 0, -0.1, z + 0.012);
            skBox(g, 0.045, 0.52, 0.016, mk(0x3a2413), 0, 0, z + 0.02, 0, 0, 0.75);
            skSleeves(g, D, c, au, 0.22);
            return g;
        },
    },
    {
        id: 'western',
        name: 'ウエスタンベスト',
        icon: '🤠',
        build(D, mk) {
            const g = new THREE.Group(),
                b = mk(0x7a4a26),
                s1 = mk(0xd9cdb0),
                z = D.td * 0.6;
            skBox(g, D.tw * 1.05, D.th * 1.04, D.td * 1.12, s1, 0, 0, 0);
            for (const s of [-1, 1]) {
                skBox(g, D.tw * 0.38, D.th * 0.98, D.td * 1.24, b, s * D.tw * 0.37, 0, 0);
                for (let i = 0; i < 5; i++)
                    skBox(g, 0.014, 0.075, 0.008, mk(0xa96f3e), s * (0.1 + i * 0.033), -D.th * 0.5 - 0.02, D.td * 0.61);
            }
            skBox(g, D.tw * 1.12, D.th * 0.98, 0.03, b, 0, 0, -z);
            const st = mk(0xf0c04a, { metalness: 0.6 });
            for (let i = 0; i < 5; i++)
                skCone(
                    g,
                    0.02,
                    0.05,
                    st,
                    0.16 + Math.sin(i * 1.2566) * 0.026,
                    0.09 + Math.cos(i * 1.2566) * 0.026,
                    z + 0.026,
                    0,
                    0,
                    -i * 1.2566
                );
            skSph(g, 0.024, st, 0.16, 0.09, z + 0.026, 1, 1, 0.4);
            skCone(g, 0.12, 0.14, mk(0xc21a30), 0, D.th * 0.4, z - 0.03, Math.PI, 0, 0).scale.z = 0.5;
            skSleeves(g, D, s1);
            return g;
        },
    },
    {
        id: 'hivis',
        name: '反射ベスト',
        icon: '🦺',
        build(D, mk) {
            const g = new THREE.Group(),
                o = mk(0xff7a1a, { emissive: 0x4a1c00 }),
                y = mk(0xf1ffb0, { emissive: 0x6a7a30 });
            skBody(g, D, o, 1.12, 1.0, 1.24);
            for (const h of [-0.02, -0.11]) skBox(g, D.tw * 1.14, 0.04, D.td * 1.27, y, 0, h, 0);
            for (const s of [-1, 1])
                for (const f of [-1, 1]) skBox(g, 0.045, 0.24, 0.01, y, s * 0.14, 0.1, f * (D.td * 0.62 + 0.006));
            skBox(g, 0.01, D.th, 0.01, mk(0x33363e), 0, 0, D.td * 0.62 + 0.012);
            return g;
        },
    },
    {
        id: 'doctor',
        name: '白衣',
        icon: '🥼',
        build(D, mk) {
            const g = new THREE.Group(),
                w = mk(0xf7f9fc),
                b = mk(0x7fb7d8),
                z = D.td * 0.6;
            skBox(g, D.tw * 1.02, D.th * 1.04, D.td * 1.1, b, 0, 0, 0);
            for (const s of [-1, 1]) {
                skBox(g, D.tw * 0.44, D.th * 1.75, D.td * 1.24, w, s * D.tw * 0.35, -0.11, 0);
                skBox(g, 0.1, 0.09, 0.012, mk(0xe6ebf2), s * 0.15, -0.16, z + 0.018);
            }
            skBox(g, D.tw * 1.14, D.th * 1.75, 0.03, w, 0, -0.11, -z);
            const m = mk(0x2e3440);
            skTorus(g, 0.105, 0.012, m, 0, D.th * 0.36, z - 0.02, 0.5, 0, Math.PI, Math.PI);
            skCyl(g, 0.007, 0.007, 0.14, 6, m, 0.03, 0.03, z + 0.035, 0, 0, 0.3);
            skCyl(
                g,
                0.028,
                0.028,
                0.016,
                12,
                mk(0xc9ced8, { metalness: 0.6 }),
                0.05,
                -0.05,
                z + 0.036,
                Math.PI / 2,
                0,
                0
            );
            skSleeves(g, D, w, null, 0.24);
            return g;
        },
    },
    {
        id: 'chef',
        name: 'コックコート',
        icon: '👨‍🍳',
        build(D, mk) {
            const g = new THREE.Group(),
                w = mk(0xf8f8f8),
                z = D.td * 0.6;
            skBody(g, D, w, 1.12, 1.1);
            for (const s of [-1, 1])
                for (let i = 0; i < 4; i++)
                    skSph(g, 0.016, mk(0x23262f), s * 0.075, 0.14 - i * 0.08, z + 0.004, 1, 1, 0.5);
            skBox(g, 0.008, D.th * 0.9, 0.006, mk(0xd4d8de), 0.12, 0, z + 0.003);
            skTorus(g, 0.12, 0.03, mk(0xd8222a), 0, D.th * 0.55, 0, Math.PI / 2, 0, 0);
            skCone(g, 0.045, 0.12, mk(0xd8222a), 0, D.th * 0.4, z + 0.008, Math.PI, 0, 0);
            skSleeves(g, D, w, mk(0xd8222a));
            return g;
        },
    },
    {
        id: 'cat',
        name: 'ねこのパーカー',
        icon: '🐱',
        build(D, mk) {
            const g = new THREE.Group(),
                c = mk(0xf3a65a),
                w = mk(0xfff4e4),
                p = mk(0xff9fb0),
                z = D.td * 0.6;
            skBody(g, D, c);
            skSph(g, 0.17, w, 0, -0.03, z - 0.055, 0.95, 0.85, 0.42);
            skSph(g, 0.15, c, 0, D.th * 0.52, -D.td * 0.66, 1.4, 0.85, 0.7);
            for (const s of [-1, 1]) {
                skCone(g, 0.06, 0.12, c, s * 0.12, D.th * 0.52 + 0.14, -D.td * 0.72, 0, 0, -s * 0.2);
                skCone(g, 0.034, 0.075, p, s * 0.12, D.th * 0.52 + 0.13, -D.td * 0.72 + 0.034, 0, 0, -s * 0.2);
            }
            for (const s of [-1, 0, 1]) skSph(g, 0.016, p, s * 0.045, 0.02 - Math.abs(s) * 0.012, z + 0.016, 1, 1, 0.5);
            skSph(g, 0.032, p, 0, -0.045, z + 0.014, 1.2, 0.9, 0.5);
            for (let i = 0; i < 6; i++) {
                const a = i * 0.36;
                skSph(
                    g,
                    0.042 - i * 0.002,
                    i % 2 ? w : c,
                    Math.sin(a * 1.7) * 0.1,
                    -0.16 + i * 0.062,
                    -z - 0.05 - Math.sin(a) * 0.12
                );
            }
            skSleeves(g, D, c, w);
            return g;
        },
    },
    {
        id: 'dino',
        name: '恐竜のきぐるみ',
        icon: '🦖',
        build(D, mk) {
            const g = new THREE.Group(),
                c = mk(0x4fae4a),
                b = mk(0xe6efa8),
                o = mk(0xff8a3a),
                z = D.td * 0.62;
            skBody(g, D, c, 1.14, 1.08, 1.26);
            for (let i = 0; i < 4; i++)
                skBox(g, D.tw * (0.62 - i * 0.02), 0.075, 0.02, b, 0, 0.13 - i * 0.092, z + 0.004);
            for (let i = 0; i < 4; i++)
                skCone(g, 0.06 - i * 0.006, 0.13 - i * 0.012, o, 0, 0.17 - i * 0.105, -z - 0.04, -Math.PI / 2, 0, 0);
            for (let i = 0; i < 6; i++) skSph(g, 0.1 - i * 0.014, c, 0, -0.17 - i * 0.045, -z - 0.03 - i * 0.075);
            skSleeves(g, D, c);
            return g;
        },
    },
    {
        id: 'bee',
        name: 'ハチ',
        icon: '🐝',
        build(D, mk) {
            const g = new THREE.Group(),
                y = mk(0xffc629),
                k = mk(0x1d1a16),
                f = mk(0xdff4ff, { side: THREE.DoubleSide, emissive: 0x24343c });
            for (let i = 0; i < 5; i++)
                skBox(
                    g,
                    D.tw * [1.06, 1.16, 1.2, 1.16, 1.04][i],
                    D.th * 0.22,
                    D.td * [1.14, 1.28, 1.34, 1.28, 1.14][i],
                    i % 2 ? k : y,
                    0,
                    D.th * (0.43 - i * 0.215),
                    0
                );
            skTorus(g, 0.17, 0.055, mk(0xfff0b8), 0, D.th * 0.53, 0, Math.PI / 2, 0, 0);
            for (const s of [-1, 1]) {
                const a = skSph(g, 0.17, f, s * 0.21, 0.13, -D.td * 0.86, 1.25, 0.62, 0.09);
                a.rotation.z = s * 0.5;
                const b = skSph(g, 0.12, f, s * 0.18, -0.02, -D.td * 0.84, 1.2, 0.6, 0.09);
                b.rotation.z = -s * 0.3;
            }
            skCone(g, 0.035, 0.12, k, 0, -0.15, -D.td * 0.82, -Math.PI / 2, 0, 0);
            return g;
        },
    },
    {
        id: 'robot',
        name: 'ロボットの胴',
        icon: '🤖',
        build(D, mk) {
            const g = new THREE.Group(),
                m = mk(0xc4ccd8, { metalness: 0.4 }),
                d = mk(0x3c4452),
                z = D.td * 0.64;
            skBody(g, D, m, 1.16, 1.02, 1.3);
            skBox(g, 0.34, 0.17, 0.02, d, 0, 0.07, z + 0.004);
            skFace(
                g,
                0.31,
                0.14,
                (q, W, H) => {
                    q.fillStyle = '#06141a';
                    q.fillRect(0, 0, W, H);
                    q.strokeStyle = '#39ffb0';
                    q.lineWidth = 5;
                    q.beginPath();
                    q.moveTo(0, H / 2);
                    for (const [x, y] of [
                        [0.25, 0.5],
                        [0.33, 0.25],
                        [0.42, 0.85],
                        [0.5, 0.12],
                        [0.58, 0.62],
                        [0.65, 0.5],
                        [1, 0.5],
                    ])
                        q.lineTo(W * x, H * y);
                    q.stroke();
                },
                0.07,
                z + 0.017
            );
            [0xff4a4a, 0xffc84a, 0x39e8ff].forEach((c, i) =>
                skSph(g, 0.024, mk(c, { emissive: c }), -0.09 + i * 0.09, -0.08, z + 0.008, 1, 1, 0.6)
            );
            for (const s of [-1, 1]) {
                skCyl(g, 0.035, 0.035, 0.03, 12, d, s * (D.tw * 0.58 + 0.01), -0.08, 0, 0, 0, Math.PI / 2);
                skBox(g, 0.19, 0.12, 0.2, m, s * (D.sx + 0.01), D.th * 0.4, 0);
                skSph(g, 0.03, d, s * (D.sx + 0.105), D.th * 0.4, 0);
            }
            for (let i = 0; i < 4; i++) skBox(g, 0.26, 0.018, 0.02, d, 0, 0.09 - i * 0.05, -z - 0.004);
            skCyl(g, 0.006, 0.006, 0.22, 6, d, -0.16, D.th * 0.5 + 0.09, -D.td * 0.5);
            skSph(g, 0.02, mk(0xff4a4a, { emissive: 0xff2a2a }), -0.16, D.th * 0.5 + 0.21, -D.td * 0.5);
            return g;
        },
    },
    {
        id: 'crystal',
        name: 'クリスタル',
        icon: '💎',
        build(D, mk) {
            const g = new THREE.Group(),
                a = mk(0x7fe4ff, { emissive: 0x145a78, roughness: 0.15 }),
                b = mk(0xc6a4ff, { emissive: 0x3c1f78, roughness: 0.15 }),
                d = mk(0x26304a);
            skBody(g, D, d, 1.06, 1.02, 1.14);
            const S = [
                [0, 0.02, 0.09, 0.3, 0],
                [-0.13, -0.05, 0.06, 0.2, 0.3],
                [0.13, -0.05, 0.06, 0.2, -0.3],
                [-0.09, 0.12, 0.045, 0.14, 0.5],
                [0.09, 0.12, 0.045, 0.14, -0.5],
            ];
            for (const f of [-1, 1])
                S.forEach(([x, y, r, h, q], i) => {
                    const m = i % 2 ? b : a;
                    for (const u of [1, -1]) {
                        const c = skCone(
                            g,
                            r,
                            h * (u > 0 ? 0.6 : 0.4),
                            m,
                            x - Math.sin(q) * u * h * 0.25,
                            y + u * h * (u > 0 ? 0.3 : 0.2),
                            f * (D.td * 0.58),
                            u > 0 ? 0 : Math.PI,
                            0,
                            u > 0 ? q : -q
                        );
                        c.scale.z = 0.6;
                    }
                });
            for (const s of [-1, 1])
                for (let i = 0; i < 4; i++)
                    skCone(
                        g,
                        0.045 - i * 0.005,
                        0.24 - i * 0.03,
                        i % 2 ? b : a,
                        s * (D.sx - 0.05 + i * 0.045),
                        D.th * 0.5 + 0.06 - i * 0.02,
                        (i % 2 ? 1 : -1) * 0.035,
                        0,
                        0,
                        -s * (0.1 + i * 0.28)
                    );
            return g;
        },
    },
    {
        id: 'magma',
        name: 'マグマ',
        icon: '🌋',
        build(D, mk) {
            const g = new THREE.Group(),
                k = mk(0x2a2220),
                l = mk(0xff6a1a, { emissive: 0xff4a00 });
            skBody(g, D, l, 1.04, 1.02, 1.12);
            let n = 7;
            const R = () => (n = (n * 16807) % 2147483647) / 2147483647;
            for (let x = 0; x < 4; x++)
                for (let y = 0; y < 4; y++)
                    for (const f of [-1, 1])
                        skBox(
                            g,
                            0.105 + R() * 0.012,
                            0.093 + R() * 0.012,
                            0.04,
                            k,
                            -0.18 + x * 0.12 + (R() - 0.5) * 0.012,
                            -0.16 + y * 0.107 + (R() - 0.5) * 0.012,
                            f * (D.td * 0.57 + R() * 0.012),
                            0,
                            0,
                            (R() - 0.5) * 0.22
                        );
            for (const s of [-1, 1])
                for (let y = 0; y < 4; y++)
                    for (let z = 0; z < 2; z++)
                        skBox(
                            g,
                            0.03,
                            0.093,
                            0.115,
                            k,
                            s * D.tw * 0.525,
                            -0.16 + y * 0.107,
                            -0.062 + z * 0.124,
                            (R() - 0.5) * 0.2,
                            0,
                            0
                        );
            for (const s of [-1, 1]) {
                skSph(g, 0.1, l, s * (D.sx + 0.01), D.th * 0.45, 0, 1, 0.75, 1);
                for (let i = 0; i < 5; i++) {
                    const a = i * 1.2566;
                    skBox(
                        g,
                        0.08,
                        0.05,
                        0.08,
                        k,
                        s * (D.sx + 0.01) + Math.sin(a) * 0.066,
                        D.th * 0.45 + 0.045,
                        Math.cos(a) * 0.066,
                        Math.cos(a) * 0.6,
                        a,
                        -Math.sin(a) * 0.6
                    );
                }
            }
            return g;
        },
    },
    {
        id: 'galaxy',
        name: '銀河',
        icon: '🌌',
        build(D, mk) {
            const g = new THREE.Group(),
                v = mk(0x1a1140, { emissive: 0x0d0828 });
            skBody(g, D, v);
            const dr = (q, W, H) => {
                q.fillStyle = '#130c33';
                q.fillRect(0, 0, W, H);
                for (const [x, y, r, c] of [
                    [0.3, 0.35, 0.5, '#7a2fd0'],
                    [0.7, 0.6, 0.55, '#1f6fe0'],
                    [0.55, 0.42, 0.3, '#ff5fb8'],
                ]) {
                    const t = q.createRadialGradient(W * x, H * y, 0, W * x, H * y, W * r);
                    t.addColorStop(0, c);
                    t.addColorStop(1, 'rgba(19,12,51,0)');
                    q.fillStyle = t;
                    q.fillRect(0, 0, W, H);
                }
                let n = 11;
                const R = () => (n = (n * 16807) % 2147483647) / 2147483647;
                for (let i = 0; i < 90; i++) {
                    q.fillStyle = i % 5 ? '#fff' : '#ffe9a8';
                    const s = 1 + R() * 2.4;
                    q.fillRect(R() * W, R() * H, s, s);
                }
            };
            for (const b of [0, 1]) {
                const m = skFace(g, D.tw * 1.1, D.th * 1.06, dr, 0, D.td * 0.6 + 0.004, b);
                m.material.emissive.setHex(0x555555);
                m.material.emissiveMap = m.material.map;
            }
            skTorus(g, 0.19, 0.011, mk(0xffd98a, { emissive: 0x8a6020 }), 0, 0.02, D.td * 0.62, 1.15, 0.35, 0);
            skSph(g, 0.062, mk(0xffb45a, { emissive: 0x7a3a10 }), 0, 0.02, D.td * 0.66);
            skSleeves(g, D, v, mk(0xb06bff, { emissive: 0x5a20a0 }));
            return g;
        },
    },
    {
        id: 'gold',
        name: '黄金の鎧',
        icon: '👑',
        build(D, mk) {
            const g = new THREE.Group(),
                a = mk(0xf6c640, { metalness: 0.35, roughness: 0.22, emissive: 0x3a2600 }),
                d = mk(0xb47d18, { metalness: 0.4 }),
                r = mk(0xd01c3c, { emissive: 0x400410, roughness: 0.15 }),
                z = D.td * 0.64;
            skBody(g, D, a, 1.14, 1.0, 1.28);
            for (const s of [-1, 1]) {
                skSph(g, 0.115, a, s * 0.105, 0.075, z - 0.05, 1, 0.85, 0.6);
                for (let i = 0; i < 3; i++)
                    skCone(
                        g,
                        0.05 - i * 0.008,
                        0.2 - i * 0.03,
                        a,
                        s * (D.sx + 0.03 + i * 0.05),
                        D.th * 0.52 + 0.03 - i * 0.035,
                        0,
                        0,
                        0,
                        -s * (0.45 + i * 0.28)
                    );
                skSph(g, 0.115, d, s * (D.sx + 0.01), D.th * 0.4, 0, 1, 0.75, 1.05);
            }
            for (let i = 0; i < 3; i++)
                skBox(g, D.tw * (0.72 - i * 0.12), 0.03, 0.03, d, 0, -0.05 - i * 0.055, z + 0.002);
            skSph(g, 0.042, r, 0, 0.09, z + 0.035, 0.85, 1.15, 0.6);
            skTorus(g, 0.047, 0.009, d, 0, 0.09, z + 0.032, 0, 0, 0);
            skBox(g, D.tw * 1.17, 0.045, D.td * 1.32, d, 0, -D.th * 0.47, 0);
            return g;
        },
    },
    {
        id: 'turtle',
        name: 'カメの甲羅',
        icon: '🐢',
        build(D, mk) {
            const g = new THREE.Group(),
                s1 = mk(0x3f7a3a),
                s2 = mk(0x6fae4c),
                b = mk(0xe9dca0);
            skBox(g, D.tw * 1.06, D.th * 1.02, D.td * 1.12, b, 0, 0, 0);
            for (let i = 0; i < 3; i++)
                skBox(g, D.tw * 0.86, 0.008, 0.006, mk(0xb9a765), 0, -0.1 + i * 0.1, D.td * 0.565);
            const sh = skSph(g, 0.31, s1, 0, 0, -D.td * 0.5, 0.95, 0.98, 0.62);
            sh.renderOrder = 0;
            skTorus(g, 0.285, 0.035, b, 0, 0, -D.td * 0.54, 0, 0, 0).scale.set(0.98, 1.02, 1);
            const hx = (x, y, z, r) => {
                const m = skCyl(g, r * 0.82, r, 0.03, 6, s2, x, y, z);
                m.lookAt(new THREE.Vector3(x * 3.2, y * 3.2, z * 2.6 + 0.3));
                m.rotateX(Math.PI / 2);
            };
            hx(0, 0, -D.td * 0.5 - 0.188, 0.085);
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * 6.2832 + 0.52;
                hx(Math.sin(a) * 0.165, Math.cos(a) * 0.17, -D.td * 0.5 - 0.138, 0.068);
            }
            for (const s of [-1, 1]) skBox(g, 0.05, D.th * 1.04, 0.012, mk(0x6b4423), s * 0.14, 0, D.td * 0.57);
            return g;
        },
    },
    {
        id: 'backpack',
        name: '登山リュック',
        icon: '🎒',
        build(D, mk) {
            const g = new THREE.Group(),
                r = mk(0xe0552b),
                d = mk(0x2f3a4a),
                z = D.td * 0.5;
            for (const s of [-1, 1]) skBox(g, 0.05, D.th * 1.02, 0.025, d, s * 0.14, 0, z + 0.012);
            skBox(g, D.tw * 0.86, 0.025, 0.02, d, 0, 0.05, z + 0.016);
            skBox(g, 0.05, 0.035, 0.026, mk(0xf0c04a), 0, 0.05, z + 0.02);
            skBox(g, 0.38, 0.46, 0.2, r, 0, 0.02, -z - 0.11);
            skBox(g, 0.39, 0.09, 0.22, d, 0, 0.25, -z - 0.11);
            skBox(g, 0.27, 0.19, 0.06, mk(0xc4431d), 0, -0.07, -z - 0.235);
            skCyl(g, 0.062, 0.062, 0.46, 14, mk(0x3f8f7a), 0, 0.345, -z - 0.11, 0, 0, Math.PI / 2);
            for (const s of [-1, 1]) {
                skCyl(g, 0.066, 0.066, 0.03, 14, d, s * 0.13, 0.345, -z - 0.11, 0, 0, Math.PI / 2);
                skCyl(g, 0.036, 0.036, 0.17, 10, s > 0 ? mk(0x59b8ff) : mk(0xd6dae2), s * 0.225, -0.07, -z - 0.1);
            }
            skTorus(g, 0.045, 0.009, mk(0xb67a3e), 0.1, 0.08, -z - 0.22, 0, 0, 0);
            return g;
        },
    },
    {
        id: 'guitar',
        name: '背負ったギター',
        icon: '🎸',
        build(D, mk) {
            const g = new THREE.Group(),
                r = mk(0xd1202f, { roughness: 0.25 }),
                k = mk(0x16181f),
                w = mk(0xf4f1e6),
                z = -D.td * 0.5 - 0.07;
            skBox(g, D.tw * 1.05, D.th * 1.03, D.td * 1.12, k, 0, 0, 0);
            skBox(g, 0.045, 0.6, 0.016, mk(0xf0c04a), 0, 0, D.td * 0.58, 0, 0, -0.7);
            const u = new THREE.Group();
            u.position.set(0, 0.02, z);
            u.rotation.z = -0.62;
            g.add(u);
            skSph(u, 0.17, r, 0, -0.19, 0, 1, 0.95, 0.24);
            skSph(u, 0.125, r, 0, -0.04, 0, 1, 0.9, 0.3);
            for (const s of [-1, 1]) skCone(u, 0.045, 0.15, r, s * 0.095, 0.07, 0, 0, 0, -s * 0.35);
            skSph(u, 0.1, w, 0.02, -0.14, -0.022, 0.9, 1.15, 0.22);
            skBox(u, 0.042, 0.56, 0.022, mk(0x5a3a20), 0, 0.27, -0.03);
            skBox(u, 0.066, 0.13, 0.022, k, 0, 0.59, -0.03);
            for (const y of [-0.2, -0.12, -0.04]) skBox(u, 0.075, 0.022, 0.014, k, 0, y, -0.048);
            for (const s of [-1, 1])
                for (let i = 0; i < 3; i++) skSph(u, 0.011, mk(0xd6dae2), s * 0.042, 0.55 + i * 0.04, -0.03);
            return g;
        },
    },
    {
        id: 'dragon',
        name: 'ドラゴンの翼',
        icon: '🐲',
        build(D, mk) {
            const g = new THREE.Group(),
                m = mk(0x8f1430, { side: THREE.DoubleSide }),
                b = mk(0x2b1a22),
                h = mk(0xe9d9b0);
            skBox(g, D.tw * 1.04, D.th * 0.9, D.td * 1.1, b, 0, 0, 0);
            for (let i = 0; i < 4; i++)
                skCone(g, 0.035, 0.09, h, 0, 0.15 - i * 0.1, -D.td * 0.55 - 0.03, -Math.PI / 2, 0, 0);
            for (const s of [-1, 1]) {
                const T = [
                        [0.06, 0.1],
                        [0.36, 0.42],
                        [0.74, 0.3],
                        [0.66, 0.0],
                        [0.5, 0.06],
                        [0.44, -0.18],
                        [0.3, -0.04],
                        [0.2, -0.22],
                        [0.06, -0.06],
                    ],
                    sh = new THREE.Shape();
                T.forEach(([x, y], i) => (i ? sh.lineTo(s * x, y) : sh.moveTo(s * x, y)));
                const w = new THREE.Group();
                w.position.set(0, 0.04, -D.td * 0.62);
                w.rotation.y = s * 0.32;
                g.add(w);
                const q = new THREE.Mesh(new THREE.ShapeGeometry(sh), m);
                q.castShadow = true;
                q.raycast = () => {};
                w.add(q);
                const bone = (a, c, r) => {
                    const dx = s * (c[0] - a[0]),
                        dy = c[1] - a[1],
                        l = Math.hypot(dx, dy);
                    skCyl(w, r * 0.6, r, l, 7, b, s * a[0] + dx / 2, a[1] + dy / 2, 0, 0, 0, Math.atan2(-dx, dy));
                };
                bone(T[0], T[1], 0.026);
                for (const i of [2, 3, 5, 7]) bone(T[1], T[i], 0.017);
                skCone(w, 0.02, 0.09, h, s * 0.36, 0.46, 0);
            }
            return g;
        },
    },
    {
        id: 'butterfly',
        name: '蝶の羽',
        icon: '🦋',
        build(D, mk) {
            const g = new THREE.Group(),
                z = -D.td * 0.5 - 0.05;
            skBox(g, 0.05, D.th * 0.9, 0.06, mk(0x1b2038), 0, 0, z + 0.01);
            const w = 0.62,
                h = 0.86,
                t = skCanvasTex(256, 356, (q, W, H) => {
                    q.strokeStyle = '#101428';
                    q.lineWidth = 13;
                    q.beginPath();
                    q.moveTo(0, H * 0.52);
                    q.bezierCurveTo(W * 0.5, H * 0.5, W * 0.95, H * 0.62, W * 0.68, H * 0.9);
                    q.bezierCurveTo(W * 0.45, H * 1.02, W * 0.15, H * 0.8, 0, H * 0.56);
                    q.fillStyle = '#36a4ff';
                    q.fill();
                    q.stroke();
                    q.beginPath();
                    q.moveTo(0, H * 0.5);
                    q.bezierCurveTo(W * 0.1, H * 0.2, W * 0.6, -H * 0.02, W * 0.95, H * 0.06);
                    q.bezierCurveTo(W * 1.02, H * 0.35, W * 0.7, H * 0.56, 0, H * 0.52);
                    const u = q.createLinearGradient(0, H * 0.5, W, 0);
                    u.addColorStop(0, '#8ff4ff');
                    u.addColorStop(0.5, '#3b8bff');
                    u.addColorStop(1, '#6a3fe0');
                    q.fillStyle = u;
                    q.fill();
                    q.stroke();
                    q.fillStyle = '#fff';
                    for (const [x, y, r] of [
                        [0.86, 0.13, 9],
                        [0.85, 0.22, 7],
                        [0.8, 0.31, 6],
                        [0.62, 0.86, 7],
                        [0.7, 0.78, 6],
                    ]) {
                        q.beginPath();
                        q.arc(W * x, H * y, r, 0, 7);
                        q.fill();
                    }
                    q.fillStyle = '#ffd34d';
                    q.beginPath();
                    q.arc(W * 0.55, H * 0.27, 17, 0, 7);
                    q.fill();
                    q.beginPath();
                    q.arc(W * 0.42, H * 0.74, 12, 0, 7);
                    q.fill();
                });
            const mat = new THREE.MeshLambertMaterial({
                map: t,
                transparent: true,
                alphaTest: 0.35,
                side: THREE.DoubleSide,
                emissive: 0x404040,
                emissiveMap: t,
            });
            g.userData.mats = [mat];
            for (const s of [-1, 1]) {
                const p = new THREE.Group();
                p.position.set(s * 0.02, 0.06, z);
                p.rotation.y = s * 0.35;
                g.add(p);
                const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
                m.position.x = (s * w) / 2;
                m.scale.x = s;
                m.raycast = () => {};
                p.add(m);
            }
            return g;
        },
    }
);
