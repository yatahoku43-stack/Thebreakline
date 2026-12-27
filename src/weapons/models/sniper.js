// ===== スナイパーの形 =====
// ---------- スナイパーのモデル(作り直し) ----------
// 八角形の太い銃身、緑の一体型ストック(親指の穴つき)、大きなスコープ。面をはっきり見せる角ばった作り
// 単位はメートル。原点は引き金の真上の銃身の軸。+Z=銃口、+Y=上、-X=射手から見て右(ボルトの側)
const AWM_SCALE = 1.1;
const AWM_GEO = {
    boltPull: 0.092,
    boltLift: -1.02,
    knob: [-0.0445, -0.054, -0.045],
    face: 0.085,
    muzzleZ: 0.886,
    rear: [0, 0.08, -0.13],
    front: [0, 0.08, 0.3], // スコープの軸
    mag: [0, -0.105, 0.098], // マガジンの中心
};
let _awmMats = null;
function awmMaterials() {
    if (_awmMats) return _awmMats;
    const env = revolverStudioEnvMap();
    const M = (color, metalness, roughness, k, o) => {
        const m = new THREE.MeshStandardMaterial(
            Object.assign({ color, metalness, roughness, envMap: env, envMapIntensity: k }, o)
        );
        m.userData.plasticFinished = true;
        return m;
    };
    // 樹脂の細かいざらつき(ほんのわずかな明暗)
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d', { alpha: false }),
        im = x.createImageData(128, 128);
    let s = 7;
    for (let i = 0; i < 128 * 128; i++) {
        s = (s * 16807) % 2147483647;
        const v = 236 + (s % 20);
        im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v;
        im.data[i * 4 + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    const grain = new THREE.CanvasTexture(c);
    grain.format = THREE.RGBFormat;
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    grain.repeat.set(7, 7);
    // レンズ: 空が映り込んだ青いガラス。下に暗い山の影
    const l = document.createElement('canvas');
    l.width = l.height = 128;
    const y = l.getContext('2d', { alpha: false }),
        g = y.createLinearGradient(20, 0, 80, 128);
    g.addColorStop(0, '#6f8aa6');
    g.addColorStop(0.45, '#8fa9c0');
    g.addColorStop(0.75, '#54708c');
    g.addColorStop(1, '#26384c');
    y.fillStyle = g;
    y.fillRect(0, 0, 128, 128);
    y.fillStyle = '#1c2836';
    y.beginPath();
    y.moveTo(0, 128);
    y.lineTo(0, 112);
    y.lineTo(38, 104);
    y.lineTo(56, 92);
    y.lineTo(66, 101);
    y.lineTo(84, 84);
    y.lineTo(100, 106);
    y.lineTo(128, 98);
    y.lineTo(128, 128);
    y.fill();
    const glass = new THREE.CanvasTexture(l);
    glass.format = THREE.RGBFormat;
    glass.encoding = THREE.sRGBEncoding;
    return (_awmMats = {
        green: M(0x2e581c, 0.0, 0.66, 0.14, { map: grain }),
        dark: M(0x232936, 0.35, 0.46, 0.55),
        black: M(0x171b24, 0.25, 0.6, 0.35),
        grey: M(0x59616b, 0.55, 0.42, 0.7),
        screw: M(0x7c80a0, 0.6, 0.35, 0.8),
        steel: M(0xaeb4bd, 0.92, 0.26, 1.1),
        brass: M(0xd9a441, 0.95, 0.24, 1.2),
        copper: M(0xb87545, 0.9, 0.3, 1.0),
        hole: new THREE.MeshBasicMaterial({ color: 0x040406 }),
        glass: new THREE.MeshBasicMaterial({ map: glass }),
    });
}
function awmBaker() {
    // 面ごとに法線を持たせて(角ばって見える)、材質ごとに1つにまとめる
    const by = new Map(),
        m4 = new THREE.Matrix4(),
        e = new THREE.Euler(),
        q = new THREE.Quaternion(),
        one = new THREE.Vector3(1, 1, 1);
    return {
        add(mat, geo, pos, rot, smooth) {
            const g = geo.index ? geo.toNonIndexed() : geo.clone();
            g.applyMatrix4(
                m4.compose(new THREE.Vector3(...(pos || [0, 0, 0])), q.setFromEuler(e.set(...(rot || [0, 0, 0]))), one)
            );
            if (!smooth) g.computeVertexNormals();
            if (!by.has(mat)) by.set(mat, []);
            by.get(mat).push(g);
        },
        to(group) {
            for (const [mat, l] of by) {
                const m = new THREE.Mesh(mergeSimpleGeometries(l), mat);
                m.castShadow = true;
                group.add(m);
            }
            return group;
        },
    };
}
// 八角形(など)の回転体。[z, 半径] の並び。面が真上を向くように回す
function awmLathe(pts, seg) {
    const n = seg || 8,
        g = new THREE.LatheGeometry(
            pts.map((p) => new THREE.Vector2(Math.max(0.00001, p[1]), p[0])),
            n
        );
    g.rotateX(Math.PI / 2);
    g.rotateZ(Math.PI / n);
    return g;
}
// 横から見た形 [z, y] を、幅 w の板にする(角は少し落とす)
function awmSlab(pts, w, bv, holes) {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    for (const h of holes || []) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(s, {
        depth: w - bv * 2,
        bevelEnabled: bv > 0,
        bevelThickness: bv,
        bevelSize: bv,
        bevelOffset: -bv,
        bevelSegments: 1,
        curveSegments: 1,
    });
    g.translate(0, 0, -w / 2 + bv);
    g.rotateY(-Math.PI / 2);
    return g;
}
// 八角の筒の一部(a0〜a1度)。機関部の、弾の出る窓を開けるため
function awmShell(r0, r1, z0, z1, a0, a1) {
    const s = new THREE.Shape(),
        n = Math.round((a1 - a0) / 45),
        P = (r, a) => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)];
    for (let i = 0; i <= n; i++) {
        const p = P(r1, a0 + i * 45);
        i ? s.lineTo(...p) : s.moveTo(...p);
    }
    for (let i = n; i >= 0; i--) s.lineTo(...P(r0, a0 + i * 45));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false });
    g.translate(0, 0, z0);
    return g;
}
let _awmRoundGeo = null;
function buildAwmRound(spent) {
    // .338 の弾。底が原点、弾頭が+Z
    const M = awmMaterials(),
        g = new THREE.Group();
    if (!_awmRoundGeo)
        _awmRoundGeo = [
            awmLathe(
                [
                    [0, 0.0001],
                    [0, 0.0066],
                    [0.0016, 0.0074],
                    [0.003, 0.0062],
                    [0.0042, 0.0074],
                    [0.05, 0.0068],
                    [0.0555, 0.005],
                    [0.064, 0.0049],
                ],
                12
            ),
            awmLathe(
                [
                    [0.0635, 0.0046],
                    [0.072, 0.0044],
                    [0.08, 0.003],
                    [0.087, 0.0003],
                ],
                12
            ),
        ];
    const c = new THREE.Mesh(_awmRoundGeo[0], M.brass);
    c.castShadow = true;
    g.add(c);
    if (!spent) g.add(new THREE.Mesh(_awmRoundGeo[1], M.copper));
    else {
        const h = new THREE.Mesh(new THREE.CircleGeometry(0.0047, 12), M.hole);
        h.position.z = 0.0641;
        g.add(h);
    }
    return g;
}
function buildAwmMag() {
    // マガジン。原点は中心
    const M = awmMaterials(),
        g = new THREE.Group(),
        b = awmBaker(),
        C = AWM_GEO.mag,
        off = [0, -C[1], -C[2]];
    b.add(
        M.dark,
        awmSlab(
            [
                [0.042, -0.056],
                [0.042, -0.136],
                [0.15, -0.129],
                [0.152, -0.056],
            ],
            0.037,
            0.0025
        ),
        off
    );
    b.add(
        M.dark,
        awmSlab(
            [
                [0.036, -0.136],
                [0.035, -0.154],
                [0.142, -0.15],
                [0.16, -0.14],
                [0.158, -0.127],
            ],
            0.043,
            0.003
        ),
        off
    ); // 底の張り出し
    b.add(
        M.grey,
        awmSlab(
            [
                [0.0385, -0.06],
                [0.035, -0.156],
                [0.064, -0.155],
                [0.066, -0.06],
            ],
            0.04,
            0.0015
        ),
        off
    ); // 後ろの灰色の部分
    for (const s of [-1, 1])
        for (const z of [0.0455, 0.0555])
            b.add(M.black, new THREE.BoxGeometry(0.0012, 0.076, 0.0036), [s * 0.0202, -0.106 - C[1], z - C[2]]); // 縦の溝
    b.add(M.black, new THREE.BoxGeometry(0.026, 0.002, 0.098), [0, -0.0555 - C[1], 0]);
    b.to(g);
    const rounds = [
        [-0.005, -0.05],
        [0.005, -0.056],
    ].map(([x, y]) => {
        const r = buildAwmRound();
        r.position.set(x, y - C[1], 0.052 - C[2]);
        g.add(r);
        return r;
    });
    g.userData.rounds = rounds;
    g.userData.setRounds = function (n) {
        this.rounds[0].visible = n > 0;
        this.rounds[1].visible = n > 1;
    }; // 写した物でも動くように this から見る
    return g;
}

function buildSniperRifleModel() {
    const M = awmMaterials(),
        G = AWM_GEO,
        wrapper = new THREE.Group(),
        body = new THREE.Group(),
        B = awmBaker();
    wrapper.add(body);
    // --- 緑のストック(1枚の板から切り出した形)
    const oct = (cz, cy, rz, ry) => {
        const l = [];
        for (let i = 0; i < 8; i++) {
            const a = ((22.5 + i * 45) * Math.PI) / 180;
            l.push([cz + rz * Math.cos(a), cy + ry * Math.sin(a)]);
        }
        return l;
    };
    B.add(
        M.green,
        awmSlab(
            [
                [-0.366, -0.136],
                [-0.366, 0.012],
                [-0.234, 0.012],
                [-0.212, -0.014],
                [-0.116, -0.014],
                [-0.096, 0.004],
                [0.4, 0.004],
                [0.4, -0.048],
                [0.215, -0.052],
                [0.176, -0.082],
                [0.032, -0.082],
                [0.028, -0.06],
                [-0.028, -0.06],
                [-0.042, -0.166],
                [-0.114, -0.166],
                [-0.146, -0.118],
                [-0.172, -0.104],
                [-0.198, -0.126],
            ].reverse(),
            0.054,
            0.003,
            [oct(-0.142, -0.064, 0.027, 0.036)]
        )
    );
    for (const s of [-1, 1]) {
        B.add(
            M.black,
            awmSlab(
                [
                    [0.228, -0.035],
                    [0.228, -0.015],
                    [0.37, -0.015],
                    [0.37, -0.035],
                ],
                0.003,
                0.001
            ),
            [s * 0.0265, 0, 0]
        ); // 横の長い溝
        for (const [z, y] of [
            [0.386, -0.035],
            [0.162, -0.056],
            [0.09, -0.064],
            [-0.062, -0.144],
            [-0.2, -0.032],
        ])
            B.add(
                M.screw,
                new THREE.CylinderGeometry(0.0074, 0.0074, 0.0026, 10),
                [s * 0.0276, y, z],
                [0, 0, Math.PI / 2]
            );
    }
    B.add(
        M.dark,
        awmSlab(
            [
                [-0.39, -0.148],
                [-0.39, 0.022],
                [-0.366, 0.022],
                [-0.366, -0.148],
            ],
            0.06,
            0.003
        )
    ); // 肩に当てる板
    B.add(
        M.dark,
        awmSlab(
            [
                [-0.356, 0.011],
                [-0.35, 0.033],
                [-0.256, 0.033],
                [-0.242, 0.011],
            ],
            0.044,
            0.004
        )
    ); // 頬を当てる台
    B.add(
        M.dark,
        awmSlab(
            [
                [-0.366, -0.146],
                [-0.366, -0.135],
                [-0.23, -0.129],
                [-0.218, -0.136],
            ],
            0.05,
            0.002
        )
    );
    // --- 銃身と、2段の太い銃口
    B.add(
        M.dark,
        awmLathe([
            [0.15, 0.0252],
            [0.3, 0.025],
            [0.73, 0.022],
        ])
    );
    B.add(
        M.dark,
        awmLathe([
            [0.72, 0.019],
            [0.724, 0.0325],
            [0.796, 0.0335],
            [0.8, 0.0315],
            [0.8, 0.015],
        ])
    );
    B.add(
        M.black,
        awmLathe([
            [0.798, 0.0268],
            [0.807, 0.0268],
        ])
    );
    B.add(
        M.dark,
        awmLathe([
            [0.805, 0.015],
            [0.805, 0.029],
            [G.muzzleZ, 0.029],
            [G.muzzleZ, 0.0205],
            [0.83, 0.02],
        ])
    );
    B.add(
        M.hole,
        awmLathe(
            [
                [0.83, 0.0204],
                [0.829, 0.0001],
            ].reverse()
        )
    );
    {
        const g = new THREE.CircleGeometry(0.0205, 8);
        g.rotateZ(Math.PI / 8);
        B.add(M.hole, g, [0, 0, 0.831]);
    }
    // --- 機関部: 八角の筒。右上が弾の出る窓、右の後ろがボルトの通り道
    B.add(M.dark, awmShell(0.0128, 0.0255, 0.086, 0.18, 22.5, 382.5));
    B.add(M.dark, awmShell(0.0128, 0.0255, -0.006, 0.086, -157.5, 112.5));
    B.add(M.dark, awmShell(0.0128, 0.0255, -0.098, -0.006, -157.5, 157.5));
    B.add(M.black, new THREE.BoxGeometry(0.022, 0.03, 0.09), [0, -0.028, 0.04]);
    B.add(
        M.black,
        awmSlab(
            [
                [-0.094, 0.022],
                [-0.092, 0.031],
                [0.176, 0.031],
                [0.18, 0.022],
            ],
            0.02,
            0.0015
        )
    );
    for (let i = 0; i < 13; i++)
        B.add(M.dark, new THREE.BoxGeometry(0.022, 0.003, 0.011), [0, 0.0322, -0.083 + i * 0.0205]);
    // --- 用心金と引き金
    B.add(
        M.black,
        awmSlab(
            [
                [-0.033, -0.06],
                [-0.036, -0.102],
                [0.018, -0.102],
                [0.033, -0.08],
                [0.033, -0.06],
                [0.027, -0.06],
                [0.027, -0.078],
                [0.015, -0.096],
                [-0.03, -0.096],
                [-0.027, -0.06],
            ].reverse(),
            0.012,
            0
        )
    );
    // --- スコープ
    const y = G.rear[1];
    B.add(
        M.dark,
        awmLathe([
            [-0.13, 0.023],
            [-0.13, 0.029],
            [-0.072, 0.029],
            [-0.052, 0.018],
            [0.15, 0.018],
            [0.2, 0.0345],
            [0.3, 0.0365],
            [0.3, 0.029],
            [0.286, 0.0285],
        ]),
        [0, y, 0]
    );
    B.add(M.dark, new THREE.CylinderGeometry(0.014, 0.015, 0.02, 8), [0, y + 0.025, 0.05]);
    B.add(M.dark, new THREE.CylinderGeometry(0.013, 0.014, 0.02, 8), [0.025, y, 0.05], [0, 0, -Math.PI / 2]);
    for (const z of [0.008, 0.098]) {
        // 台: 左右の腕と、締めるつまみ
        for (const s of [-1, 1])
            B.add(
                M.grey,
                new THREE.BoxGeometry(0.005, 0.064, 0.013),
                [s * 0.0195, 0.062, z],
                [s > 0 ? 0.1 : -0.1, 0, 0]
            );
        B.add(M.grey, new THREE.BoxGeometry(0.042, 0.008, 0.017), [0, 0.035, z]);
        B.add(
            M.grey,
            awmLathe([
                [-0.007, 0.0186],
                [-0.007, 0.0218],
                [0.007, 0.0218],
                [0.007, 0.0186],
            ]),
            [0, y, z]
        );
        B.add(M.grey, new THREE.CylinderGeometry(0.0105, 0.0105, 0.009, 8), [0, y + 0.0265, z]);
        B.add(M.grey, new THREE.CylinderGeometry(0.0095, 0.0095, 0.009, 8), [0.026, 0.045, z], [0, 0, Math.PI / 2]);
    }
    B.to(body);
    const lens = (r, z, back) => {
        const g = new THREE.CircleGeometry(r, 8);
        g.rotateZ(Math.PI / 8);
        const m = new THREE.Mesh(g, M.glass);
        m.position.set(0, y, z);
        if (back) m.rotation.y = Math.PI;
        body.add(m);
        return m;
    };
    const frontLens = lens(0.0292, 0.287);
    lens(0.0235, -0.1285, true);

    const trigger = new THREE.Group();
    {
        const b = awmBaker();
        b.add(
            M.grey,
            awmSlab(
                [
                    [-0.004, 0],
                    [-0.002, -0.016],
                    [0.004, -0.029],
                    [0.009, -0.029],
                    [0.004, -0.014],
                    [0.004, 0],
                ],
                0.007,
                0.0008
            )
        );
        b.to(trigger);
    }
    trigger.position.set(0, -0.059, 0.002);
    body.add(trigger);
    // --- ボルト(回って前後に動く)
    const slide = new THREE.Group(),
        turn = new THREE.Group();
    body.add(slide);
    slide.add(turn);
    {
        const b = awmBaker();
        b.add(
            M.steel,
            awmLathe(
                [
                    [-0.07, 0.0001],
                    [-0.07, 0.0118],
                    [G.face - 0.001, 0.0118],
                    [G.face, 0.0098],
                    [G.face, 0.0001],
                ],
                16
            ),
            null,
            null,
            true
        );
        for (const a of [0.5, 2.6, 4.7])
            b.add(
                M.steel,
                new THREE.BoxGeometry(0.006, 0.005, 0.011),
                [Math.cos(a) * 0.0122, Math.sin(a) * 0.0122, G.face - 0.008],
                [0, 0, a]
            );
        b.add(
            M.dark,
            new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3(
                    [
                        [-0.006, 0, -0.045],
                        [-0.022, -0.003, -0.045],
                        [-0.035, -0.014, -0.045],
                        [-0.042, -0.034, -0.045],
                        [-0.044, -0.048, -0.045],
                    ].map((p) => new THREE.Vector3(...p))
                ),
                8,
                0.005,
                6,
                false
            )
        );
        b.add(M.black, new THREE.DodecahedronGeometry(0.0125, 0), G.knob);
        b.to(turn);
    }
    {
        const b = awmBaker();
        b.add(
            M.black,
            awmLathe([
                [-0.12, 0.0001],
                [-0.12, 0.0098],
                [-0.116, 0.0125],
                [-0.072, 0.0125],
                [-0.069, 0.01],
            ])
        );
        b.add(M.screw, new THREE.CylinderGeometry(0.004, 0.004, 0.003, 8), [0, 0, -0.121], [Math.PI / 2, 0, 0]);
        b.to(slide);
    }

    const mag = buildAwmMag();
    mag.position.set(...G.mag);
    body.add(mag);
    const faceLive = buildAwmRound(),
        faceSpent = buildAwmRound(true);
    faceLive.visible = faceSpent.visible = false;
    body.add(faceLive, faceSpent);
    const muzzle = new THREE.Object3D();
    body.add(muzzle);
    wrapper.scale.setScalar(AWM_SCALE);
    wrapper.userData = {
        isRifle: true,
        isAwm: true,
        rightHanded: true,
        ownViewRig: true,
        get ik() {
            return AWM_IK;
        },
        body,
        slide,
        turn,
        trigger,
        mag,
        faceLive,
        faceSpent,
        scopeFrontLensMesh: frontLens,
        brassMat: M.brass,
        smokeParticles: [],
        muzzleLightHost: muzzle,
        muzzleLightLocalPos: new THREE.Vector3(0, 0, G.muzzleZ + 0.012),
        _muzzleLocal: new THREE.Vector3(0, 0, G.muzzleZ + 0.03),
        gun: {
            chambered: true,
            casingInChamber: false,
            magAmmo: 4,
            maxAmmo: 4,
            isMagIn: true,
            isBolting: false,
            boltProgress: 0,
            handleRot: 0,
            firing: false,
            open: false,
            lift: 0,
            pull: 0,
            trig: 0,
            feeding: false,
        },
    };
    awmApplyParts(wrapper.userData);
    return wrapper;
}
function awmApplyParts(u) {
    const g = u.gun,
        G = AWM_GEO;
    if (!u.slide) return;
    u.slide.position.z = -g.pull * G.boltPull;
    u.turn.rotation.z = g.lift * G.boltLift;
    u.trigger.rotation.x = -(g.trig || 0) * 0.35;
    u.mag.visible = !g.magOut;
    u.mag.userData.setRounds(g.magAmmo);
    const f = G.face - g.pull * G.boltPull,
        d = g.feeding ? Math.max(0, Math.min(1, (g.pull - 0.25) / 0.6)) : 0,
        L = u.faceLive,
        S = u.faceSpent;
    L.visible = g.chambered && g.pull > 0.02;
    S.visible = g.casingInChamber && g.pull > 0.02;
    L.position.set(-0.005 * d, -0.023 * d, f);
    L.rotation.x = -Math.sin(d * Math.PI) * 0.12;
    S.position.set(0, 0, f);
}
