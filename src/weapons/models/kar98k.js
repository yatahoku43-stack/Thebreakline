// ===== Kar98k(武器投票の候補) =====
// ---------- kar98k のモデル ----------
// 単位はメートル(実銃の寸法)。原点は引き金の真上の銃身の軸。+Z=銃口、+Y=上、-X=射手から見て右(ボルトの側)
// 全体を K98_SCALE 倍して使う。部品は材質ごとに1つの形にまとめる(動く部品だけ別のグループ)
const K98_SCALE = 1.2;
const K98_GEO = {
    boreR: 0.0088,
    boltPull: 0.112,
    boltLift: -1.42, // ボルトを引く長さ / 起こす角度(Z軸まわり)
    knob: [-0.0375, -0.049, -0.0235], // 閉じている時のボルトの玉
    muzzleZ: 0.748,
    rear: [0, 0.03, 0.2],
    front: [0, 0.03, 0.728], // 照門の上の縁 / 照星の先
    magY: -0.0135,
    magZ: 0.0345, // 弾倉の一番上の弾(底の位置)
    clipZ: 0.0335,
    clipY: 0.0035, // クリップを差す所(一番下の弾の中心)
};

function k98Rand(seed) {
    let s = seed;
    return () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
    };
}
// 合板のストック: 薄い板の層が木目に沿って流れる。色むら・導管・使い込んだ艶まで1枚に描く(透明は使わない)
let _k98Wood = null;
function k98WoodTexture() {
    if (_k98Wood) return _k98Wood;
    const W = 256,
        H = 512,
        c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const x = c.getContext('2d', { alpha: false }),
        im = x.createImageData(W, H),
        D = im.data,
        R = k98Rand(98);
    const N = 64,
        tab = [];
    for (let i = 0; i < N * N; i++) tab.push(R());
    const ns = (u, v) => {
        // つなぎ目の出ない柔らかい雑音
        const a = Math.floor(u),
            b = Math.floor(v),
            fu = u - a,
            fv = v - b,
            su = fu * fu * (3 - 2 * fu),
            sv = fv * fv * (3 - 2 * fv);
        const g = (i, j) => tab[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
        return (
            (g(a, b) * (1 - su) + g(a + 1, b) * su) * (1 - sv) + (g(a, b + 1) * (1 - su) + g(a + 1, b + 1) * su) * sv
        );
    };
    const lay = [];
    for (let i = 0; i < 26; i++) lay.push(R());
    for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
            const u = i / W,
                v = j / H;
            const bend = (ns(u * 4, v * 4) - 0.5) * 0.05 + (ns(u * 8, v * 16) - 0.5) * 0.012;
            const q = ((((u + bend) * 26) % 26) + 26) % 26,
                li = Math.floor(q),
                lf = q - li;
            const edge = Math.min(lf, 1 - lf) < 0.07 ? 0.8 : 1; // 板と板の境目の糊の線
            const grain = ns(u * 128, v * 8) * 0.6 + ns(u * 64, v * 4 + 9) * 0.4; // 長い木目
            const pore = ns(u * 256 + 3, v * 32) > 0.86 ? 0.82 : 1; // 導管の短い筋
            const blot = 0.88 + ns(u * 4 + 5, v * 4 + 2) * 0.24;
            const L = (0.7 + lay[li] * 0.24 + (grain - 0.5) * 0.34) * edge * pore * blot,
                k = (j * W + i) * 4,
                w = lay[(li * 7) % 26] * 0.12;
            D[k] = Math.min(255, 172 * L);
            D[k + 1] = Math.min(255, (121 + 14 * w) * L);
            D[k + 2] = Math.min(255, (76 + 30 * w) * L);
            D[k + 3] = 255;
        }
    x.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.format = THREE.RGBFormat;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return (_k98Wood = t);
}
let _k98Mats = null;
function k98Materials() {
    if (_k98Mats) return _k98Mats;
    const env = revolverStudioEnvMap();
    const M = (color, metalness, roughness, k, o) => {
        const m = new THREE.MeshStandardMaterial(
            Object.assign({ color, metalness, roughness, envMap: env, envMapIntensity: k }, o)
        );
        m.userData.plasticFinished = true;
        return m;
    };
    return (_k98Mats = {
        wood: M(0xffffff, 0.0, 0.46, 0.22, { map: k98WoodTexture() }),
        blued: M(0x3a404c, 0.86, 0.34, 0.85), // 青黒く染めた鋼(銃身・機関部)
        worn: M(0x59606c, 0.9, 0.36, 0.95), // 角のすれた鋼(床板・バンド)
        bolt: M(0xc3c8cf, 0.95, 0.22, 1.15), // 磨いた鋼のボルト
        dark: M(0x15171b, 0.45, 0.6, 0.35),
        hole: new THREE.MeshBasicMaterial({ color: 0x050506 }),
        brass: M(0xd9a441, 0.95, 0.24, 1.2),
        copper: M(0xb87545, 0.9, 0.3, 1.0),
        clip: M(0x9aa1aa, 0.55, 0.42, 1.0),
        leather: M(0x4b2c18, 0.02, 0.68, 0.12),
        sight: M(0x0c0d10, 0.2, 0.8, 0.1),
    });
}

// 断面(丸みを変えられる角丸の楕円)を長さ方向につないだ形。ストックやバンドに使う
// 断面: [z, 上端y, 下端y, 半幅, 角ばり(2=楕円、大きいほど四角)]
function k98Loft(secs, o) {
    o = o || {};
    const N = o.seg || 24,
        pos = [],
        uv = [],
        idx = [],
        rows = [];
    // 断面の間はなめらかに補間して、節の角を出さない
    const S = [],
        sub = o.sub || 1;
    for (let i = 0; i < secs.length - 1; i++)
        for (let k = 0; k < sub; k++) {
            const p0 = secs[Math.max(0, i - 1)],
                p1 = secs[i],
                p2 = secs[i + 1],
                p3 = secs[Math.min(secs.length - 1, i + 2)],
                t = k / sub;
            S.push(
                p1.map((v, n) => {
                    if (n === 0) return v + (p2[0] - v) * t;
                    const d = p2[0] - p1[0],
                        m1 = ((p2[n] - p0[n]) / Math.max(1e-6, p2[0] - p0[0])) * d,
                        m2 = ((p3[n] - p1[n]) / Math.max(1e-6, p3[0] - p1[0])) * d,
                        a = t * t,
                        b = a * t;
                    return (2 * b - 3 * a + 1) * v + (b - 2 * a + t) * m1 + (3 * a - 2 * b) * p2[n] + (b - a) * m2;
                })
            );
        }
    S.push(secs[secs.length - 1]);
    const a0 = o.a0 === undefined ? -Math.PI / 2 : o.a0,
        aw = o.aw === undefined ? Math.PI * 2 : o.aw;
    for (const s of S) {
        const [z, t, b, w, n] = s,
            cy = (t + b) / 2,
            h = (t - b) / 2,
            row = [];
        for (let i = 0; i <= N; i++) {
            const a = a0 + (i / N) * aw,
                c = Math.cos(a),
                q = Math.sin(a),
                e = 2 / n;
            let px = w * Math.sign(c) * Math.pow(Math.abs(c), e),
                py = cy + h * Math.sign(q) * Math.pow(Math.abs(q), e);
            if (o.well && z > o.well[0] && z < o.well[1] && q > 0 && Math.abs(px) < o.well[2]) py = o.well[3];
            if (o.dent) {
                const d = o.dent(z, c, q);
                px *= 1 - d;
            }
            row.push(pos.length / 3);
            pos.push(px, py, z);
            uv.push(((o.uk || 1) * i) / N, z * 1.9);
        }
        rows.push(row);
    }
    for (let j = 0; j < rows.length - 1; j++)
        for (let i = 0; i < N; i++) {
            const a = rows[j][i],
                b = rows[j][i + 1],
                c = rows[j + 1][i],
                d = rows[j + 1][i + 1];
            idx.push(a, b, c, b, d, c);
        }
    const cap = (row, z, f) => {
        const c = pos.length / 3;
        let cy = 0;
        for (const r of row) cy += pos[r * 3 + 1] / row.length;
        pos.push(0, cy, z);
        uv.push(0.5, 0.5);
        const base = pos.length / 3;
        for (const r of row) {
            pos.push(pos[r * 3], pos[r * 3 + 1], z);
            uv.push(0.5 + pos[r * 3] * 8, pos[r * 3 + 1] * 8);
        }
        for (let i = 0; i < N; i++) f ? idx.push(c, base + i, base + i + 1) : idx.push(c, base + i + 1, base + i);
    };
    if (o.cap0 !== false) cap(rows[0], S[0][0], false);
    if (o.cap1 !== false) cap(rows[rows.length - 1], S[S.length - 1][0], true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (Math.abs(aw - Math.PI * 2) < 1e-6) {
        // 1周のつなぎ目の法線をそろえる
        const n = g.attributes.normal,
            A = new THREE.Vector3();
        for (const r of rows) {
            const a = r[0],
                b = r[N];
            A.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
            n.setXYZ(a, A.x, A.y, A.z);
            n.setXYZ(b, A.x, A.y, A.z);
        }
    }
    return g;
}
// 回転体(軸はZ)。[z, 半径] の並び
function k98Lathe(pts, seg) {
    const g = new THREE.LatheGeometry(
        pts.map((p) => new THREE.Vector2(Math.max(0.00001, p[1]), p[0])),
        seg || 20
    );
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
}
// 角を落とした箱
function k98Box(w, h, d, bv) {
    if (!bv) return new THREE.BoxGeometry(w, h, d);
    const s = new THREE.Shape(),
        a = w / 2 - bv,
        b = h / 2 - bv;
    s.moveTo(-a, -b);
    s.lineTo(a, -b);
    s.lineTo(a, b);
    s.lineTo(-a, b);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
        depth: d - bv * 2,
        bevelEnabled: true,
        bevelThickness: bv,
        bevelSize: bv,
        bevelSegments: 1,
    });
    g.translate(0, 0, -d / 2 + bv);
    return g;
}
function k98Tube(pts, r, seg, rs) {
    return new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))),
        seg || 16,
        r,
        rs || 8,
        false
    );
}

// 部品をためて、材質ごとに1つのメッシュへまとめる
function k98Baker() {
    const by = new Map(),
        m4 = new THREE.Matrix4(),
        e = new THREE.Euler(),
        q = new THREE.Quaternion(),
        p = new THREE.Vector3(),
        one = new THREE.Vector3(1, 1, 1);
    return {
        add(mat, geo, pos, rot, sc) {
            let g = geo.index ? geo.toNonIndexed() : geo.clone();
            m4.compose(
                p.set(...(pos || [0, 0, 0])),
                q.setFromEuler(e.set(...(rot || [0, 0, 0]))),
                sc ? new THREE.Vector3(...sc) : one
            );
            g.applyMatrix4(m4);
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

// 7.92×57mm の弾。底が原点、弾頭が+Z
const _k98RoundGeo = {};
function k98RoundGeometry(part) {
    if (_k98RoundGeo[part]) return _k98RoundGeo[part];
    const P = {
        case: [
            [0, 0.0001],
            [0, 0.0054],
            [0.0004, 0.00597],
            [0.0013, 0.00597],
            [0.0017, 0.005],
            [0.0028, 0.005],
            [0.0036, 0.0059],
            [0.046, 0.00545],
            [0.0492, 0.0045],
            [0.057, 0.0044],
            [0.057, 0.004],
        ],
        bullet: [
            [0.0565, 0.0041],
            [0.062, 0.0041],
            [0.068, 0.0036],
            [0.074, 0.0025],
            [0.0785, 0.0012],
            [0.0803, 0.0002],
        ],
    }[part];
    return (_k98RoundGeo[part] = k98Lathe(P, 12));
}
function buildK98Round(spent) {
    const M = k98Materials(),
        g = new THREE.Group();
    const c = new THREE.Mesh(k98RoundGeometry('case'), M.brass);
    c.castShadow = true;
    g.add(c);
    if (!spent) g.add(new THREE.Mesh(k98RoundGeometry('bullet'), M.copper));
    else {
        const h = new THREE.Mesh(new THREE.CircleGeometry(0.004, 12), M.hole);
        h.position.z = 0.0571;
        g.add(h);
    }
    return g;
}
// 5発を束ねる板(ストリッパークリップ)。弾は下から上へ積み、互い違いに少しずらす
const K98_CLIP_PITCH = 0.0118;
function buildK98Clip() {
    const M = k98Materials(),
        g = new THREE.Group(),
        b = k98Baker(),
        H = K98_CLIP_PITCH * 4 + 0.014,
        cy = K98_CLIP_PITCH * 2;
    b.add(M.clip, k98Box(0.0122, H, 0.0012), [0, cy, -0.0016]);
    for (const s of [-1, 1]) {
        b.add(M.clip, k98Box(0.0012, H, 0.0042), [s * 0.0066, cy, 0.0002]);
        b.add(M.clip, k98Box(0.0016, H, 0.001), [s * 0.0058, cy, 0.0021]);
    }
    b.add(M.clip, k98Box(0.005, H * 0.9, 0.0008), [0, cy, -0.0004], [0.03, 0, 0]); // 弾を押さえる板ばね
    b.to(g);
    const rounds = [];
    for (let i = 0; i < 5; i++) {
        const r = buildK98Round();
        r.position.set(0, i * K98_CLIP_PITCH, 0);
        g.add(r);
        rounds.push(r);
    }
    g.userData.rounds = rounds;
    return g;
}

function buildKar98kModel() {
    const M = k98Materials(),
        G = K98_GEO,
        wrapper = new THREE.Group(),
        body = new THREE.Group();
    wrapper.add(body);
    const B = k98Baker(),
        smooth = (a, b, v) => {
            const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
            return u * u * (3 - 2 * u);
        };

    // --- ストック: 床尾から先まで1本。握りの膨らみ、頬の当たる線、前の指溝まで断面で作る
    B.add(
        M.wood,
        k98Loft(
            [
                [-0.343, -0.029, -0.15, 0.02, 2.5],
                [-0.3, -0.0265, -0.1415, 0.0212, 2.45],
                [-0.24, -0.0245, -0.125, 0.0216, 2.4],
                [-0.18, -0.0235, -0.1065, 0.0212, 2.35],
                [-0.135, -0.0245, -0.0925, 0.0205, 2.3],
                [-0.108, -0.029, -0.087, 0.0198, 2.25],
                [-0.085, -0.031, -0.0855, 0.0192, 2.2],
                [-0.058, -0.0285, -0.08, 0.0196, 2.2],
                [-0.03, -0.02, -0.065, 0.0208, 2.4],
                [-0.005, -0.011, -0.056, 0.0224, 2.8],
                [0.03, -0.006, -0.052, 0.024, 3.2],
                [0.085, -0.0045, -0.0505, 0.0252, 3.2],
                [0.135, -0.0035, -0.049, 0.0252, 3.0],
                [0.18, -0.0025, -0.0455, 0.024, 2.8],
                [0.25, -0.0015, -0.041, 0.0222, 2.6],
                [0.4, -0.001, -0.0355, 0.0198, 2.5],
                [0.53, -0.001, -0.0305, 0.018, 2.4],
                [0.598, -0.001, -0.028, 0.0168, 2.3],
            ],
            {
                seg: 28,
                sub: 3,
                uk: 1,
                well: [0.029, 0.104, 0.0112, -0.046],
                dent: (z, c, s) =>
                    smooth(0.165, 0.185, z) *
                    (1 - smooth(0.315, 0.335, z)) *
                    Math.max(0, 1 - Math.abs(s + 0.12) / 0.32) *
                    0.085,
            }
        )
    );
    // 上の木被(照門の前から前のバンドまで)
    B.add(
        M.wood,
        k98Loft(
            [
                [0.292, 0.0158, -0.01, 0.016, 2.1],
                [0.3, 0.017, -0.01, 0.0168, 2.1],
                [0.44, 0.0155, -0.01, 0.0155, 2.1],
                [0.56, 0.0142, -0.01, 0.0146, 2.1],
            ],
            { seg: 20, sub: 3 }
        )
    );
    // ボルトのハンドルが収まる、ストックの右の削り込み
    B.add(
        M.dark,
        k98Loft(
            [
                [-0.036, -0.03, -0.046, 0.004, 2],
                [-0.0235, -0.026, -0.053, 0.0056, 2],
                [-0.011, -0.03, -0.046, 0.004, 2],
            ],
            { seg: 12, sub: 2 }
        ),
        [-0.0165, 0, 0]
    );

    // --- 銃身と機関部
    B.add(
        M.blued,
        k98Lathe(
            [
                [0.128, 0.0152],
                [0.172, 0.0152],
                [0.182, 0.0138],
                [0.3, 0.0126],
                [0.306, 0.0112],
                [0.52, 0.0096],
                [G.muzzleZ - 0.004, 0.0082],
                [G.muzzleZ - 0.001, 0.0078],
                [G.muzzleZ, 0.0066],
                [G.muzzleZ - 0.0015, 0.0044],
                [G.muzzleZ - 0.012, 0.004],
            ],
            22
        )
    );
    B.add(M.hole, new THREE.CircleGeometry(0.0041, 14), [0, 0, G.muzzleZ - 0.006]);
    B.add(
        M.blued,
        k98Lathe(
            [
                [0.0945, 0.0095],
                [0.0945, 0.0168],
                [0.0965, 0.0178],
                [0.15, 0.0178],
                [0.16, 0.0172],
                [0.1665, 0.0154],
            ],
            26
        )
    ); // 機関部の前の輪
    // 後ろの橋: 上は半円の輪。左に親指の逃げ、前の縁にクリップを差す溝
    const arc = (r0, r1, z0, z1, a0, a1) => {
        const s = new THREE.Shape();
        s.absarc(0, 0, r1, a0, a1, false);
        s.absarc(0, 0, r0, a1, a0, true);
        const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 14 });
        g.translate(0, 0, z0);
        return g;
    };
    B.add(M.blued, arc(0.0094, 0.0168, 0.002, 0.03, 0.1, Math.PI - 0.1));
    B.add(M.blued, arc(0.0094, 0.0168, -0.0125, 0.002, 0.1, Math.PI * 0.62));
    for (const s of [-1, 1]) {
        B.add(M.blued, k98Box(0.0068, 0.011, 0.15, 0.0012), [s * 0.0136, -0.007, 0.025]); // 左右の長い枠
        B.add(M.blued, k98Box(0.0034, 0.0098, 0.006, 0.0008), [s * 0.0092, 0.0178, 0.0282]); // クリップの溝の左右の耳
    }
    B.add(
        M.blued,
        k98Loft(
            [
                [-0.082, -0.0245, -0.03, 0.005, 3],
                [-0.06, -0.017, -0.026, 0.0062, 3],
                [-0.036, -0.011, -0.02, 0.008, 3],
                [-0.012, -0.0095, -0.017, 0.0098, 3],
            ],
            { seg: 14, sub: 2 }
        )
    ); // 後ろへ伸びる舌
    // 弾倉の中(4枚の壁と底)。上から弾が見えるように、ストックもここだけ掘ってある
    for (const s of [-1, 1]) B.add(M.dark, k98Box(0.0008, 0.044, 0.09), [s * 0.0104, -0.0245, 0.066]);
    B.add(M.dark, k98Box(0.021, 0.044, 0.0008), [0, -0.0245, 0.0315]);
    B.add(M.dark, k98Box(0.021, 0.036, 0.0008), [0, -0.0285, 0.111]);
    B.add(M.hole, k98Box(0.021, 0.0008, 0.08), [0, -0.044, 0.071]);
    B.add(M.blued, k98Box(0.005, 0.013, 0.021, 0.001), [0.0186, 0.001, 0.0]); // 左のボルト止め
    B.add(M.worn, new THREE.CylinderGeometry(0.0022, 0.0022, 0.0016, 10), [0.0213, 0.001, 0.006], [0, 0, Math.PI / 2]);

    // --- 照門(タンジェントサイト): 台、傾いた板、つまみ、V の切り欠き
    B.add(
        M.blued,
        k98Loft(
            [
                [0.183, 0.0176, 0.004, 0.01, 5],
                [0.19, 0.02, 0.004, 0.0108, 5],
                [0.215, 0.0212, 0.004, 0.0108, 5],
                [0.285, 0.0178, 0.004, 0.0108, 5],
                [0.293, 0.016, 0.004, 0.01, 5],
            ],
            { seg: 16, sub: 1 }
        )
    );
    B.add(M.worn, k98Box(0.012, 0.002, 0.08, 0.0005), [0, 0.0216, 0.242], [0.035, 0, 0]);
    B.add(M.blued, k98Box(0.0206, 0.0052, 0.009, 0.001), [0, 0.0226, 0.23], [0.035, 0, 0]);
    for (const s of [-1, 1])
        B.add(
            M.worn,
            new THREE.CylinderGeometry(0.0028, 0.0028, 0.003, 10),
            [s * 0.0116, 0.0226, 0.23],
            [0, 0, Math.PI / 2]
        );
    {
        const s = new THREE.Shape(),
            T = G.rear[1],
            V = 0.0046;
        s.moveTo(-0.0078, 0.021);
        s.lineTo(0.0078, 0.021);
        s.lineTo(0.0078, T - 0.0012);
        s.lineTo(0.0066, T);
        s.lineTo(V, T);
        s.lineTo(0, T - 0.0062);
        s.lineTo(-V, T);
        s.lineTo(-0.0066, T);
        s.lineTo(-0.0078, T - 0.0012);
        s.closePath();
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.0024, bevelEnabled: false });
        g.translate(0, 0, G.rear[2]);
        B.add(M.sight, g);
    }
    // --- 照星: 山形の先と、丸い覆い
    B.add(
        M.blued,
        k98Loft(
            [
                [0.7, 0.0086, -0.009, 0.009, 2.2],
                [0.712, 0.0128, -0.0094, 0.0094, 2.4],
                [0.738, 0.0128, -0.0094, 0.0094, 2.4],
                [0.741, 0.011, -0.0088, 0.0088, 2.2],
            ],
            { seg: 18, sub: 1 }
        )
    );
    {
        const s = new THREE.Shape(),
            T = G.front[1];
        s.moveTo(-0.0034, 0.012);
        s.lineTo(0.0034, 0.012);
        s.lineTo(0.0007, T);
        s.lineTo(-0.0007, T);
        s.closePath();
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: false });
        g.translate(0, 0, G.front[2]);
        B.add(M.sight, g);
    }
    {
        const hood = new THREE.CylinderGeometry(0.0128, 0.0128, 0.023, 22, 1, true, Math.PI * 1.17, Math.PI * 1.66);
        hood.rotateX(Math.PI / 2);
        hood.rotateZ(Math.PI);
        const inn = hood.clone();
        inn.scale(0.92, 0.92, 1);
        const ii = inn.index.array;
        for (let k = 0; k < ii.length; k += 3) {
            const t = ii[k];
            ii[k] = ii[k + 1];
            ii[k + 1] = t;
        }
        inn.computeVertexNormals();
        const flip = hood.clone(),
            fi = flip.index.array;
        for (let k = 0; k < fi.length; k += 3) {
            const t = fi[k];
            fi[k] = fi[k + 1];
            fi[k + 1] = t;
        }
        flip.computeVertexNormals();
        for (const g of [hood, inn, flip]) B.add(M.blued, g, [0, 0.0238, 0.727]);
    }

    // --- バンドと金具
    const band = (z, d, t, b, w) =>
        B.add(
            M.worn,
            k98Loft(
                [
                    [z - d, t - 0.0006, b + 0.0006, w - 0.0006, 2.3],
                    [z - d + 0.001, t, b, w, 2.3],
                    [z + d - 0.001, t, b, w, 2.3],
                    [z + d, t - 0.0006, b + 0.0006, w - 0.0006, 2.3],
                ],
                { seg: 24 }
            )
        );
    band(0.372, 0.0065, 0.0182, -0.0382, 0.0216);
    band(0.552, 0.013, 0.0162, -0.0318, 0.0192);
    band(0.598, 0.005, 0.011, -0.0296, 0.018);
    B.add(M.worn, k98Box(0.01, 0.011, 0.042, 0.0012), [0, -0.03, 0.618]); // 銃剣の台
    B.add(M.bolt, new THREE.CylinderGeometry(0.003, 0.003, 0.09, 10), [0, -0.0175, 0.642], [Math.PI / 2, 0, 0]);
    B.add(M.bolt, new THREE.SphereGeometry(0.0042, 10, 8), [0, -0.0175, 0.688]); // 掃除棒
    for (const z of [0.372, 0.552])
        B.add(M.blued, new THREE.CylinderGeometry(0.003, 0.003, 0.002, 10), [-0.0212, -0.014, z], [0, 0, Math.PI / 2]);
    B.add(
        M.worn,
        k98Loft(
            [
                [-0.349, -0.03, -0.149, 0.0192, 2.5],
                [-0.3475, -0.0285, -0.1505, 0.0205, 2.5],
                [-0.342, -0.0285, -0.1505, 0.0205, 2.5],
            ],
            { seg: 24 }
        )
    ); // 床尾の鉄板
    for (const s of [-1, 1]) {
        // ストックの円盤と、負い革の通る穴
        B.add(
            M.worn,
            new THREE.CylinderGeometry(0.011, 0.011, 0.002, 20),
            [s * 0.0212, -0.07, -0.205],
            [0, 0, Math.PI / 2]
        );
        B.add(
            M.hole,
            new THREE.CylinderGeometry(0.0045, 0.0045, 0.0024, 12),
            [s * 0.0212, -0.07, -0.205],
            [0, 0, Math.PI / 2]
        );
        B.add(
            M.hole,
            new THREE.CylinderGeometry(0.007, 0.007, 0.002, 12),
            [s * 0.0213, -0.08, -0.27],
            [0, 0, Math.PI / 2],
            [2.2, 1, 0.8]
        );
    }
    // 負い革: 左側に沿わせる(床尾の穴から後ろのバンドまで)
    {
        const C = new THREE.CatmullRomCurve3(
            [
                [0.0225, -0.08, -0.27],
                [0.0262, -0.08, -0.22],
                [0.0258, -0.077, -0.12],
                [0.0272, -0.064, -0.02],
                [0.0296, -0.052, 0.09],
                [0.028, -0.039, 0.22],
                [0.025, -0.024, 0.33],
                [0.0228, -0.018, 0.37],
            ].map((p) => new THREE.Vector3(...p))
        );
        const n = 40,
            P = [],
            U = [],
            I = [];
        for (let i = 0; i <= n; i++) {
            const p = C.getPoint(i / n);
            for (const [a, b] of [
                [0, -0.0105],
                [0, 0.0105],
                [0.0024, 0.0098],
                [0.0024, -0.0098],
            ]) {
                P.push(p.x + a, p.y + b, p.z);
                U.push(0, i / n);
            }
        }
        for (let i = 0; i < n; i++)
            for (let k = 0; k < 4; k++) {
                const a = i * 4 + k,
                    b = i * 4 + ((k + 1) % 4);
                I.push(a, b, a + 4, b, b + 4, a + 4);
            }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        g.setIndex(I);
        const f = g.toNonIndexed();
        f.computeVertexNormals();
        B.add(M.leather, f);
        B.add(M.worn, k98Box(0.003, 0.025, 0.01, 0.0008), [0.0292, -0.048, 0.12]);
    }

    // --- 弾倉の床板と用心金
    B.add(M.worn, k98Box(0.026, 0.006, 0.108, 0.0014), [0, -0.052, 0.083]);
    B.add(M.blued, new THREE.CylinderGeometry(0.0032, 0.0032, 0.0014, 12), [0, -0.0554, 0.126]);
    B.add(M.blued, new THREE.CylinderGeometry(0.0032, 0.0032, 0.0014, 12), [0, -0.0554, 0.036]);
    {
        const g = k98Tube(
            [
                [0, -0.052, 0.038],
                [0, -0.062, 0.035],
                [0, -0.085, 0.024],
                [0, -0.093, 0.004],
                [0, -0.089, -0.02],
                [0, -0.078, -0.033],
                [0, -0.074, -0.048],
            ],
            0.0026,
            26,
            8
        );
        g.scale(2.1, 1, 1);
        B.add(M.worn, g);
    }
    B.to(body);

    // --- 引き金
    const trigger = new THREE.Group();
    {
        const b = k98Baker();
        const g = k98Tube(
            [
                [0, 0.0, 0],
                [0, -0.012, 0.002],
                [0, -0.022, 0.0004],
                [0, -0.03, 0.005],
            ],
            0.0022,
            12,
            8
        );
        g.scale(1.7, 1, 1);
        b.add(M.bolt, g);
        b.to(trigger);
    }
    trigger.position.set(0, -0.051, 0.0);
    body.add(trigger);

    // --- ボルト(回って前後に動く): 筒・抽筒子・曲がったハンドルと玉。後ろの覆いと安全子は回らない
    const slide = new THREE.Group(),
        turn = new THREE.Group(),
        cock = new THREE.Group();
    body.add(slide);
    slide.add(turn);
    {
        const b = k98Baker();
        b.add(
            M.bolt,
            k98Lathe(
                [
                    [-0.03, 0.0001],
                    [-0.03, 0.0088],
                    [0.118, 0.0088],
                    [0.1186, 0.0082],
                    [0.123, 0.0082],
                    [0.1236, 0.006],
                    [0.1236, 0.0001],
                ],
                24
            )
        );
        for (const a of [0, Math.PI])
            b.add(
                M.bolt,
                k98Box(0.006, 0.0052, 0.011, 0.0008),
                [Math.cos(a) * 0.0104, Math.sin(a) * 0.0104, 0.116],
                [0, 0, a]
            ); // 噛み合う爪
        b.add(
            M.bolt,
            k98Lathe(
                [
                    [-0.033, 0.0088],
                    [-0.0325, 0.0112],
                    [-0.015, 0.0112],
                    [-0.014, 0.0088],
                ],
                22
            )
        );
        b.add(
            M.bolt,
            k98Tube(
                [
                    [-0.007, -0.001, -0.0235],
                    [-0.018, -0.002, -0.0235],
                    [-0.0275, -0.0075, -0.0235],
                    [-0.0335, -0.0205, -0.0235],
                    [-0.0365, -0.036, -0.0235],
                    [-0.0375, -0.044, -0.0235],
                ],
                0.0046,
                20,
                10
            )
        );
        b.add(M.bolt, new THREE.SphereGeometry(0.0098, 18, 14), [G.knob[0], G.knob[1], G.knob[2]]);
        b.to(turn);
    }
    {
        const b = k98Baker(); // 抽筒子(右側の長い板ばね)
        b.add(M.blued, k98Box(0.0032, 0.0062, 0.086, 0.0006), [-0.0096, 0.0042, 0.072], [0, 0, 0.42]);
        b.add(
            M.blued,
            k98Lathe(
                [
                    [0.062, 0.0089],
                    [0.062, 0.0097],
                    [0.07, 0.0097],
                    [0.07, 0.0089],
                ],
                20
            )
        );
        b.add(
            M.blued,
            k98Lathe(
                [
                    [-0.062, 0.0072],
                    [-0.061, 0.0088],
                    [-0.05, 0.0112],
                    [-0.042, 0.012],
                    [-0.0335, 0.012],
                    [-0.033, 0.0085],
                ],
                22
            )
        );
        b.add(M.worn, k98Box(0.014, 0.0024, 0.01, 0.0005), [0.0125, 0.0098, -0.0465], [0, 0, 0.18]);
        b.add(M.worn, new THREE.CylinderGeometry(0.0034, 0.0034, 0.015, 12), [0, 0.0098, -0.0465], [Math.PI / 2, 0, 0]); // 安全子(撃てる側=左に倒した所)
        b.to(slide);
    }
    {
        const b = k98Baker();
        b.add(
            M.bolt,
            k98Lathe(
                [
                    [-0.08, 0.0001],
                    [-0.08, 0.0056],
                    [-0.0785, 0.0066],
                    [-0.064, 0.0066],
                    [-0.062, 0.0058],
                    [-0.056, 0.0058],
                ],
                18
            )
        );
        b.to(cock);
        slide.add(cock);
    }

    // --- 弾倉の中: 上から2発と、弾を押し上げる板
    const magRounds = [];
    for (let i = 0; i < 2; i++) {
        const r = buildK98Round();
        r.position.set(i ? 0.0052 : -0.0048, G.magY - i * 0.0085, G.magZ - 0.0015);
        body.add(r);
        magRounds.push(r);
    }
    const follower = new THREE.Mesh(k98Box(0.019, 0.003, 0.058, 0.0008), M.bolt);
    follower.position.set(0, G.magY - 0.004, 0.064);
    body.add(follower);
    // 薬室から出入りする弾(ボルトの顔に付いて動く)
    const faceLive = buildK98Round(),
        faceSpent = buildK98Round(true);
    faceLive.visible = faceSpent.visible = false;
    body.add(faceLive, faceSpent);

    const muzzle = new THREE.Object3D();
    body.add(muzzle);
    wrapper.scale.setScalar(K98_SCALE);
    wrapper.userData = {
        isRifle: true,
        isKar98k: true,
        ownViewRig: true,
        get ik() {
            return K98_IK;
        },
        rightHanded: true,
        body,
        slide,
        turn,
        cock,
        trigger,
        magRounds,
        follower,
        faceLive,
        faceSpent,
        muzzleLightHost: muzzle,
        muzzleLightLocalPos: new THREE.Vector3(0, 0, G.muzzleZ + 0.01),
        _muzzleLocal: new THREE.Vector3(0, 0, G.muzzleZ + 0.02),
        brassMat: M.brass,
        gun: {
            magAmmo: 4,
            maxAmmo: 5,
            chambered: true,
            casing: false,
            open: false,
            lift: 0,
            pull: 0,
            cocked: true,
            weaponKey: 'kar98k',
            reserveCap: 25,
        },
    };
    k98ApplyParts(wrapper.userData);
    return wrapper;
}

// 部品の位置を、今の状態(起こし・引き・弾数)に合わせる
function k98ApplyParts(u) {
    const g = u.gun,
        G = K98_GEO,
        z = -g.pull * G.boltPull;
    u.slide.position.z = z;
    u.turn.rotation.z = g.lift * G.boltLift;
    u.cock.position.z = g.cocked ? 0 : 0.01; // 撃つと撃鉄が前へ落ちる
    u.trigger.rotation.x = -(g.trig || 0) * 0.32;
    const n = g.magAmmo,
        press = g.press || 0;
    u.magRounds[0].visible = n > 0;
    u.magRounds[1].visible = n > 1;
    const flip = n % 2 ? 1 : -1;
    u.magRounds[0].position.x = -0.0048 * flip;
    u.magRounds[1].position.x = 0.0052 * flip;
    u.magRounds[0].position.y = G.magY - press * 0.01;
    u.magRounds[1].position.y = G.magY - 0.0085 - press * 0.01;
    u.follower.position.y = G.magY - 0.004 - Math.min(2, n) * 0.0085 - press * 0.01;
    // ボルトの顔に付いた弾: 閉じた時は薬室の中。押し込む間は弾倉から持ち上がって入っていく
    const f = 0.1236 + z,
        live = u.faceLive,
        sp = u.faceSpent;
    live.visible = !!g.chambered && g.pull > 0.02;
    sp.visible = !!g.casing && g.pull > 0.02;
    const dip = g.feeding ? Math.max(0, Math.min(1, (g.pull - 0.25) / 0.6)) : 0;
    live.position.set(-0.0048 * dip * flip, G.magY * dip, f);
    live.rotation.x = -Math.sin(dip * Math.PI) * 0.07;
    sp.position.set(0, 0, f);
}
