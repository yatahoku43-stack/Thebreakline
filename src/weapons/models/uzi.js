const UZI = {
    fireInterval: 60 / (600 * 1.5),
    magSize: 27,
    reserve: 108,
    reloadDuration: 1.5,
    equipDuration: 0.35,
};
const UZI_ARM_STRETCH = 1.1;
// ---------- UZI のモデル ----------
// ほぼ黒の角ばった箱。細い八角の銃身と根元の太い輪、爪のような前の照準、横に青灰の筋2本、段の付いた横の板と青紫のピン、
// 下まで真っすぐで後ろ下だけ斜めに欠けたグリップ、長い青灰の弾倉。上の平たいふたが、引くと後ろへすべる。原点は握る所、+Z が銃口
const UZI_GRIP_RAKE = 0;
const UZI_MAG_PULL = 0.17;
const UZI_KNOB_PULL = 0.058;
const UZI_GEO = { boreY: 0.158, muzzleZ: 0.368, sightY: 0.238, rearZ: -0.102, frontZ: 0.206 };
const UZI_COLORS = {
    body: 0x212429,
    plate: 0x25282e,
    dark: 0x15171b,
    black: 0x0e1013,
    bar: 0x384251,
    lid: 0x29303b,
    pin: 0x5e678f,
    mag: 0x2f3845,
    magTop: 0x262e39,
};
let uziMats = null;
function uziMat() {
    if (uziMats) return uziMats;
    const K = UZI_COLORS,
        T = (color, r) =>
            Object.assign(new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 0.06 }), {
                userData: { plasticFinished: true },
            });
    return (uziMats = {
        body: T(K.body, 0.62),
        plate: T(K.plate, 0.6),
        dark: T(K.dark, 0.66),
        black: T(K.black, 0.7),
        bar: T(K.bar, 0.5),
        lid: T(K.lid, 0.55),
        pin: T(K.pin, 0.42),
        tip: new THREE.MeshBasicMaterial({ color: 0xb9c3e2 }),
        mag: T(K.mag, 0.52),
        magTop: T(K.magTop, 0.55),
        hole: new THREE.MeshBasicMaterial({ color: 0x030406, side: THREE.DoubleSide }),
    });
}
function buildUziMagazine() {
    // 原点は口。下へ長く、いちばん下が少し広い
    const M = uziMat(),
        g = new THREE.Group(),
        B = revBaker();
    B.add(
        M.magTop,
        revSlab(
            [
                [0.0275, 0],
                [0.0275, -0.208],
                [-0.0275, -0.208],
                [-0.0275, 0],
            ],
            0.044,
            0.002
        )
    );
    B.add(
        M.mag,
        revSlab(
            [
                [0.0285, -0.205],
                [0.0285, -0.33],
                [-0.0285, -0.33],
                [-0.0285, -0.205],
            ],
            0.046,
            0.002
        )
    );
    B.add(
        M.mag,
        revSlab(
            [
                [0.0285, -0.322],
                [0.0335, -0.334],
                [0.0335, -0.35],
                [0.029, -0.362],
                [-0.03, -0.362],
                [-0.0345, -0.35],
                [-0.0345, -0.334],
                [-0.0285, -0.322],
            ],
            0.054,
            0.004
        )
    );
    B.to(g);
    return g;
}
function buildUziModel() {
    const G = UZI_GEO,
        M = uziMat(),
        Y = G.boreY,
        SY = G.sightY,
        grp = () => new THREE.Group(),
        both = (f) => {
            f(-1);
            f(1);
        };
    const wrapper = grp(),
        tiltGroup = grp(),
        kickGroup = grp(),
        bodyGroup = grp(),
        gripGroup = grp();
    wrapper.add(tiltGroup);
    tiltGroup.add(kickGroup);
    kickGroup.add(bodyGroup);
    bodyGroup.add(gripGroup);
    gripGroup.rotation.x = UZI_GRIP_RAKE;
    const B = revBaker(),
        pinX = (x, y, z, r) =>
            B.add(
                M.pin,
                new THREE.CylinderGeometry(r || 0.0098, r || 0.0098, 0.007, 8),
                [x, y, z],
                [0, 0, Math.PI / 2]
            );
    // --- 本体の箱。後ろの下の角は斜め。前の面から少し奥まって下の段が付く
    B.add(
        M.body,
        revSlab(
            [
                [0.235, 0.208],
                [0.235, 0.074],
                [-0.118, 0.066],
                [-0.135, 0.082],
                [-0.135, 0.208],
            ],
            0.066,
            0.002
        )
    );
    B.add(
        M.dark,
        revSlab(
            [
                [0.226, 0.085],
                [0.226, 0.066],
                [0.03, 0.052],
                [-0.06, 0.052],
                [-0.06, 0.085],
            ],
            0.062,
            0.002
        )
    );
    both((s) => {
        // 横の筋2本(両端は丸みのある六角)
        for (const [y, a, b] of [
            [0.1835, 0.162, -0.028],
            [0.1605, 0.166, -0.024],
        ])
            B.add(
                M.bar,
                revSlab(
                    [
                        [a, y + 0.0035],
                        [a, y - 0.0035],
                        [a - 0.005, y - 0.007],
                        [b + 0.005, y - 0.007],
                        [b, y - 0.0035],
                        [b, y + 0.0035],
                        [b + 0.005, y + 0.007],
                        [a - 0.005, y + 0.007],
                    ],
                    0.006,
                    0.0015
                ),
                [s * 0.0345, 0, 0]
            );
        // 前の板 → それに重なる真ん中の板(グリップとつながる) → 後ろの角の板
        B.add(
            M.body,
            revSlab(
                [
                    [0.214, 0.146],
                    [0.214, 0.072],
                    [0.112, 0.068],
                    [0.112, 0.146],
                ],
                0.006,
                0.0015
            ),
            [s * 0.0345, 0, 0]
        );
        B.add(
            M.plate,
            revSlab(
                [
                    [0.112, 0.138],
                    [0.13, 0.09],
                    [0.126, 0.064],
                    [-0.074, 0.044],
                    [-0.088, 0.054],
                    [-0.088, 0.12],
                    [-0.07, 0.138],
                ],
                0.009,
                0.002
            ),
            [s * 0.0355, 0, 0]
        );
        B.add(
            M.body,
            revSlab(
                [
                    [-0.094, 0.2065],
                    [-0.05, 0.152],
                    [-0.062, 0.128],
                    [-0.082, 0.1],
                    [-0.116, 0.07],
                    [-0.133, 0.084],
                    [-0.133, 0.2065],
                ],
                0.005,
                0.0015
            ),
            [s * 0.0345, 0, 0]
        );
        pinX(s * 0.0385, 0.088, 0.196);
        pinX(s * 0.0405, 0.119, 0.104);
        pinX(s * 0.0405, 0.112, -0.072);
        pinX(s * 0.038, 0.088, -0.118, 0.0086);
    });
    // --- 銃身: 根元の太い輪と、細い八角の筒。中は空洞
    B.add(
        M.dark,
        revLathe([
            [0.23, 0.0001],
            [0.23, 0.0365],
            [0.274, 0.0365],
            [0.277, 0.0335],
            [0.277, 0.0001],
        ]),
        [0, Y, 0]
    );
    B.add(
        M.dark,
        revLathe([
            [0.27, 0.0205],
            [G.muzzleZ - 0.003, 0.0205],
            [G.muzzleZ, 0.0185],
            [G.muzzleZ, 0.0135],
            [G.muzzleZ - 0.03, 0.013],
        ]),
        [0, Y, 0]
    );
    {
        const g = new THREE.CircleGeometry(0.0138, 8);
        g.rotateZ(Math.PI / 8);
        B.add(M.hole, g, [0, Y, G.muzzleZ - 0.024]);
    }
    // --- 上の溝(ふたの下)。ふたが下がると、前に黒い口が見える
    B.add(M.hole, new THREE.BoxGeometry(0.04, 0.0012, 0.176), [0, 0.2084, 0.076]);
    // --- 前から見た形に厚みをつける
    const face = (mat, pts, d, x, z, hole) => {
        const s = new THREE.Shape();
        pts.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
        if (hole) {
            const h = new THREE.Path();
            hole.forEach((p, i) => h[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
            s.holes.push(h);
        }
        const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
        g.translate(0, 0, -d / 2);
        B.add(mat, g, [x, 0, z]);
    };
    const ring = (r) =>
        Array.from({ length: 16 }, (_, i) => [
            Math.cos(((i + 0.5) / 16) * Math.PI * 2) * r,
            SY + Math.sin(((i + 0.5) / 16) * Math.PI * 2) * r,
        ]);
    // 前の照準: 上が斜めに欠けた2本の爪と、間の細い柱
    B.add(M.dark, new THREE.BoxGeometry(0.056, 0.008, 0.036), [0, 0.2105, G.frontZ]);
    both((s) =>
        B.add(
            M.dark,
            revSlab(
                [
                    [G.frontZ + 0.018, 0.206],
                    [G.frontZ + 0.016, 0.238],
                    [G.frontZ + 0.008, 0.254],
                    [G.frontZ - 0.006, 0.254],
                    [G.frontZ - 0.018, 0.232],
                    [G.frontZ - 0.018, 0.206],
                ],
                0.0125,
                0.002
            ),
            [s * 0.0215, 0, 0]
        )
    );
    face(
        M.bar,
        [
            [-0.003, 0.212],
            [0.003, 0.212],
            [0.0026, SY - 0.007],
            [-0.0026, SY - 0.007],
        ],
        0.009,
        0,
        G.frontZ
    );
    face(
        M.tip,
        [
            [-0.0026, SY - 0.007],
            [0.0026, SY - 0.007],
            [0.0022, SY],
            [-0.0022, SY],
        ],
        0.009,
        0,
        G.frontZ
    ); // 先だけ明るい
    // 後ろの照準: 角ばった2つの塊(横に青紫のピン)と、間の輪
    B.add(M.dark, new THREE.BoxGeometry(0.052, 0.008, 0.04), [0, 0.2105, G.rearZ]);
    both((s) => {
        B.add(
            M.dark,
            revSlab(
                [
                    [G.rearZ + 0.021, 0.206],
                    [G.rearZ + 0.022, 0.236],
                    [G.rearZ + 0.01, 0.251],
                    [G.rearZ - 0.012, 0.251],
                    [G.rearZ - 0.022, 0.238],
                    [G.rearZ - 0.022, 0.206],
                ],
                0.0125,
                0.002
            ),
            [s * 0.0265, 0, 0]
        );
        pinX(s * 0.0335, 0.232, G.rearZ, 0.008);
    });
    B.add(M.dark, new THREE.BoxGeometry(0.014, 0.012, 0.007), [0, 0.217, G.rearZ]);
    face(M.dark, ring(0.0178), 0.007, 0, G.rearZ, ring(0.013));
    B.to(bodyGroup);
    // --- 引いてすべらせるふた。前の端に、指を掛ける段
    const knob = grp(),
        knobBaseZ = 0.066;
    knob.position.set(0, 0.2095, knobBaseZ);
    bodyGroup.add(knob);
    {
        const k = revBaker();
        k.add(
            M.lid,
            revSlab(
                [
                    [0.092, -0.001],
                    [0.084, 0.0065],
                    [-0.088, 0.0065],
                    [-0.094, -0.001],
                ],
                0.048,
                0.001
            )
        );
        for (const z of [0.07, 0.058, 0.046]) k.add(M.dark, new THREE.BoxGeometry(0.04, 0.003, 0.005), [0, 0.007, z]);
        k.to(knob);
    }
    // --- グリップ: 前は真っすぐ、後ろの下が斜めに欠ける
    {
        const k = revBaker();
        k.add(
            M.plate,
            revSlab(
                [
                    [0.046, 0.075],
                    [0.046, -0.122],
                    [-0.02, -0.122],
                    [-0.049, -0.06],
                    [-0.047, 0.075],
                ],
                0.078,
                0.003
            )
        );
        k.add(M.hole, new THREE.BoxGeometry(0.052, 0.002, 0.062), [0, -0.1222, 0.01]);
        k.to(gripGroup);
    }
    const magGroup = buildUziMagazine(),
        magBaseY = 0.055;
    magGroup.position.set(0, magBaseY, 0.01);
    gripGroup.add(magGroup);
    const point = (z) => {
        const o = new THREE.Object3D();
        o.position.set(0, SY, z);
        bodyGroup.add(o);
        return o;
    };
    const smokeParticles = [];
    for (let i = 0; i < 8; i++) {
        const p = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.03, 1),
            new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 })
        );
        p.visible = false;
        bodyGroup.add(p);
        smokeParticles.push(p);
    }
    wrapper.userData = {
        isUzi: true,
        adsRearSight: point(G.rearZ),
        adsFrontSight: point(G.frontZ),
        tiltGroup,
        kickGroup,
        bodyGroup,
        gripGroup,
        magGroup,
        knob,
        magBaseY,
        knobBaseZ,
        muzzleLightLocalPos: new THREE.Vector3(0, Y, G.muzzleZ + 0.01),
        muzzleLightHost: bodyGroup,
        smokeParticles,
        gun: {
            magAmmo: 27,
            maxAmmo: 27,
            reserveCap: 108,
            isMagIn: true,
            chamber: 'EMPTY',
            magOut: 0,
            knobPull: 0,
            kick: 0,
            firing: false,
            reloading: false,
            lastFireTime: -999,
        },
    };
    return applyPlasticFinish(wrapper);
}

function applyUziTransforms(gd) {
    const g = gd.gun;
    gd.magGroup.position.y = gd.magBaseY - g.magOut * UZI_MAG_PULL;
    gd.magGroup.visible = g.isMagIn;
    gd.knob.position.z = gd.knobBaseZ - g.knobPull * UZI_KNOB_PULL;
    gd.kickGroup.rotation.x = -g.kick;
}
