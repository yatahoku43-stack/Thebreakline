// ================= 新しいマップ: バックルーム(rooms)とスプラッシュ(splash) =================
// どちらも点対称(x,z を両方とも裏返すと同じ形)。見た目は decor、弾が当たる物は group の直下に置く
const ROOMS = { halfX: 19, halfZ: 27, ceil: 3.4 };
const SPLASH = { halfX: 19, halfZ: 28, floorY: -0.14, bounce: 12.6, slow: 0.85, pads: [] }; // floorY=水の底(水面は0)
const ROOMS_FOG_NEAR = 7,
    ROOMS_FOG_FAR = 52,
    SPLASH_FOG_NEAR = 60,
    SPLASH_FOG_FAR = 340;
const ROOMS_TEAM_SPAWNS = {
    A: [
        { x: -3, z: -25 },
        { x: 3, z: -25 },
    ],
    B: [
        { x: 3, z: 25 },
        { x: -3, z: 25 },
    ],
    C: [
        { x: 17.4, z: 1.6 },
        { x: 17.4, z: 3.4 },
    ],
    tri: {
        A: [
            { x: -5, z: -25 },
            { x: -1, z: -25 },
        ],
        B: [
            { x: 5, z: 25 },
            { x: 1, z: 25 },
        ],
        C: [
            { x: 17.4, z: 1.6 },
            { x: 17.4, z: 3.4 },
        ],
    },
};
const SPLASH_TEAM_SPAWNS = {
    A: [
        { x: -2.6, z: -25.6 },
        { x: 2.6, z: -25.6 },
    ],
    B: [
        { x: 2.6, z: 25.6 },
        { x: -2.6, z: 25.6 },
    ],
    C: [
        { x: 17.2, z: -1 },
        { x: 17.2, z: 1 },
    ],
    tri: {
        A: [
            { x: -3.6, z: -25.6 },
            { x: 0, z: -25.6 },
        ],
        B: [
            { x: 3.6, z: 25.6 },
            { x: 0, z: 25.6 },
        ],
        C: [
            { x: 17.2, z: -1 },
            { x: 17.2, z: 1 },
        ],
    },
};
function isRoomsActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'rooms';
}
function isSplashActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'splash';
}
const mapGroup2 = () => {
    const g = new THREE.Group(),
        d = new THREE.Group();
    g.visible = false;
    scene.add(g);
    g.add(d);
    return [g, d];
};
const [duelRoomsGroup, roomsDecorGroup] = mapGroup2(),
    [duelSplashGroup, splashDecorGroup] = mapGroup2();
const roomsColliders = [],
    splashColliders = [];
function splashStandAt(x, z) {
    let top = SPLASH.floorY;
    for (const c of splashColliders)
        if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.maxY <= 0.7 && c.maxY > top) top = c.maxY;
    return top;
}

// ---------- バックルーム ----------
{
    const C = ROOMS.ceil,
        HX = ROOMS.halfX,
        HZ = ROOMS.halfZ,
        B = [],
        LOW = [],
        LIN = [],
        both = (a, f) => {
            f(a);
            f([-a[0], -a[1], ...a.slice(2)]);
        };
    // 天井までの壁と柱 [x, z, 幅, 奥行き]
    B.push(
        [0, 0, 7.4, 2.4],
        [0, HZ + 0.6, HX * 2 + 2.4, 1.2],
        [0, -HZ - 0.6, HX * 2 + 2.4, 1.2],
        [HX + 0.6, 0, 1.2, HZ * 2],
        [-HX - 0.6, 0, 1.2, HZ * 2]
    );
    for (const a of [
        [-7.6, 2.4, 1.6, 1.6],
        [7.2, 4.6, 4.2, 1.6],
        [-13.6, 6, 2.2, 6],
        [1.5, 9, 1.6, 5.2],
        [-6.5, 10.6, 5, 1.6],
        [12.6, 10, 1.8, 1.8],
        [15.3, 15.4, 7.4, 1.4],
        [6.8, 15.4, 1.6, 4.6],
        [0, 19.2, 5.8, 1.6],
        [-7.6, 17.4, 1.8, 1.8],
        [-14.6, 15.6, 1.6, 5],
        [12, 21, 1.6, 1.6],
        [-11.6, 22.2, 4.4, 1.4],
    ])
        both(a, (q) => B.push(q));
    // 出入口の上の壁 [x, z, 幅, 奥行き] と、低い仕切り [x, z, 幅, 奥行き, 高さ]
    for (const a of [
        [-1.65, 10.6, 4.7, 1.0],
        [9.6, 15.4, 4.0, 0.9],
        [-13.6, 11.05, 1.0, 4.1],
    ])
        both(a, (q) => LIN.push(q));
    for (const a of [
        [-2.6, 5.3, 3.2, 0.45, 1.15],
        [9.6, 1.2, 0.45, 2.8, 1.15],
        [-2.4, 14.6, 0.45, 3.0, 1.15],
        [17.6, 9.6, 1.1, 1.1, 1.0],
        [16.4, 10.0, 0.8, 0.8, 0.7],
        [-17.7, 20.6, 1.0, 1.4, 1.1],
    ])
        both(a, (q) => LOW.push(q));
    const LINTEL = 2.6,
        lamps = [];
    for (let i = 0; i < 6; i++)
        for (let j = 0; j < 9; j++) {
            const x = -15 + i * 6,
                z = -24 + j * 6;
            if (B.concat(LIN).some((b) => Math.abs(x - b[0]) < b[2] / 2 + 1.1 && Math.abs(z - b[1]) < b[3] / 2 + 0.6))
                continue;
            const k = Math.min(i * 9 + j, 53 - i * 9 - j);
            lamps.push({ x, z, p: k % 9 === 7 ? 0 : k % 5 === 2 ? 0.6 : 1 }); // 消えた灯りと、弱い灯り
        }
    const clear = (x0, z0, x1, z1) => {
        // 灯りから見えるか(上から見た線と、天井までの壁)
        for (const b of B) {
            const ax = b[0] - b[2] / 2 + 0.03,
                bx = b[0] + b[2] / 2 - 0.03,
                az = b[1] - b[3] / 2 + 0.03,
                bz = b[1] + b[3] / 2 - 0.03,
                dx = x1 - x0,
                dz = z1 - z0;
            let t0 = 0,
                t1 = 1;
            if (Math.abs(dx) < 1e-6) {
                if (x0 < ax || x0 > bx) continue;
            } else {
                const u = (ax - x0) / dx,
                    v = (bx - x0) / dx;
                t0 = Math.max(t0, Math.min(u, v));
                t1 = Math.min(t1, Math.max(u, v));
            }
            if (Math.abs(dz) < 1e-6) {
                if (z0 < az || z0 > bz) continue;
            } else {
                const u = (az - z0) / dz,
                    v = (bz - z0) / dz;
                t0 = Math.max(t0, Math.min(u, v));
                t1 = Math.min(t1, Math.max(u, v));
            }
            if (t0 < t1) return false;
        }
        return true;
    };
    const lit = (x, y, z, nx, ny, nz) => {
        // その場所の明るさ。1=灯りの真下の床くらい
        let s = 0;
        for (const l of lamps) {
            if (!l.p) continue;
            const dx = l.x - x,
                dy = C - 0.06 - y,
                dz = l.z - z,
                d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > 130) continue;
            const d = Math.sqrt(d2),
                c = ny < -0.5 ? 0.16 : Math.max(0, (dx * nx + dy * ny + dz * nz) / d) * 0.75 + 0.25;
            if (dx * nx + dz * nz < -0.2 && ny === 0) continue;
            if (clear(l.x, l.z, x + nx * 0.05, z + nz * 0.05)) s += (l.p * c * Math.max(0.25, dy / d) * 9) / (d2 + 5);
        }
        return 0.4 + 1.0 * (1 - Math.exp(-s * 1.05));
    };
    const mk = () => ({ p: [], n: [], u: [], c: [], i: [] });
    // 四角い面を細かく分けて、角ごとに明るさを焼き込む。o=角 a,b=辺 n=向き
    const quad = (G, o, a, b, n, us, vs, step, tint) => {
        const la = Math.hypot(...a),
            lb = Math.hypot(...b),
            na = Math.max(1, Math.round(la / step)),
            nb = Math.max(1, Math.round(lb / step)),
            v0 = G.p.length / 3;
        for (let j = 0; j <= nb; j++)
            for (let i = 0; i <= na; i++) {
                const s = i / na,
                    t = j / nb,
                    x = o[0] + a[0] * s + b[0] * t,
                    y = o[1] + a[1] * s + b[1] * t,
                    z = o[2] + a[2] * s + b[2] * t,
                    L = lit(x, y, z, n[0], n[1], n[2]) * (tint || 1);
                G.p.push(x, y, z);
                G.n.push(...n);
                G.u.push(n[1] ? x / us : (la * s) / us, n[1] ? z / vs : y / vs);
                G.c.push(L, L, L);
            }
        for (let j = 0; j < nb; j++)
            for (let i = 0; i < na; i++) {
                const k = v0 + j * (na + 1) + i;
                G.i.push(k, k + 1, k + na + 2, k, k + na + 2, k + na + 1);
            }
    };
    // 箱の側面を、下から順に [高さ, 張り出し] の形で積む(幅木の段もこれで作る)
    const sides = (G, b, prof, us, vs, step, tint) => {
        for (let k = 0; k < prof.length - 1; k++) {
            const [y0, e0] = prof[k],
                [y1, e1] = prof[k + 1],
                sl = Math.hypot(y1 - y0, e1 - e0),
                nh = (y1 - y0) / sl,
                ny = (e0 - e1) / sl;
            for (const [sx, sz] of [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
            ]) {
                const L = sx ? b[3] : b[2],
                    off = sx ? b[2] / 2 : b[3] / 2,
                    tx = sz,
                    tz = -sx,
                    at = (s, e, y) => [
                        b[0] + sx * (off + e) + tx * s * (L / 2 + e),
                        y,
                        b[1] + sz * (off + e) + tz * s * (L / 2 + e),
                    ];
                if (Math.abs(b[0] + sx * off) > HX + 0.7 || Math.abs(b[1] + sz * off) > HZ + 0.7) continue; // 外側の面はいらない
                const p = at(-1, e0, y0),
                    q = at(1, e0, y0),
                    r = at(-1, e1, y1);
                quad(
                    G,
                    p,
                    [q[0] - p[0], 0, q[2] - p[2]],
                    [r[0] - p[0], r[1] - p[1], r[2] - p[2]],
                    [sx * nh, ny, sz * nh],
                    us,
                    vs,
                    step,
                    tint
                );
            }
        }
    };
    const tex = (w, h, draw) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        draw(c.getContext('2d'), w, h);
        const t = leanCanvasTexture(c, draw, { solid: true });
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4;
        return t;
    };
    let sd = 7;
    const rnd = () => {
        sd = (sd * 16807) % 2147483647;
        return sd / 2147483647;
    };
    const wallT = tex(256, 64, (g, w, h) => {
        g.fillStyle = '#e0b440';
        g.fillRect(0, 0, w, h);
        for (let k = 0; k < 8; k++) {
            const q = g.createLinearGradient(k * 32, 0, k * 32 + 32, 0);
            q.addColorStop(0, '#e0b440');
            q.addColorStop(0.1, '#c39a33');
            q.addColorStop(0.22, '#cfa53a');
            q.addColorStop(0.34, '#e3b845');
            q.addColorStop(0.9, '#e6bc48');
            q.addColorStop(1, '#e0b440');
            g.fillStyle = q;
            g.fillRect(k * 32, 0, 32, h);
        }
    });
    const carpetT = tex(256, 256, (g, w, h) => {
        sd = 5;
        g.fillStyle = '#8a7646';
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9000; i++) {
            g.fillStyle = rnd() < 0.5 ? 'rgba(40,28,8,0.22)' : 'rgba(222,196,130,0.16)';
            g.fillRect(rnd() * w, rnd() * h, 2, 1 + rnd() * 2);
        }
    });
    const ceilT = tex(256, 128, (g, w, h) => {
        sd = 9;
        g.fillStyle = '#c0a468';
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
            g.fillStyle = 'rgba(70,50,16,0.16)';
            g.fillRect(rnd() * w, rnd() * h, 2, 2);
        }
        g.fillStyle = '#7d6637';
        g.fillRect(0, 0, w, 3);
        g.fillRect(0, 0, 3, h);
        g.fillStyle = '#d8bd80';
        g.fillRect(3, 3, w, 2);
        g.fillRect(3, 3, 2, h);
    });
    const std = (o) =>
        new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, roughness: 0.95, vertexColors: true }, o));
    const show = (G, mat, recv) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3));
        g.setIndex(G.i);
        const m = new THREE.Mesh(g, mat);
        m.receiveShadow = !!recv;
        m.userData.noMerge = true;
        roomsDecorGroup.add(m);
        return m;
    };
    const wall = mk(),
        trim = mk(),
        floor = mk(),
        ceil = mk(),
        box = mk();
    const TRIM = [
        [0, 0.13],
        [0.3, 0.13],
        [0.38, 0.06],
        [0.45, 0.06],
        [0.5, 0],
    ];
    for (const b of B) {
        sides(
            wall,
            b,
            [
                [0.48, 0],
                [C, 0],
            ],
            2.2,
            4,
            0.8
        );
        sides(trim, b, TRIM, 1, 1, 1.2);
    }
    for (const b of LIN) {
        sides(
            wall,
            b,
            [
                [LINTEL, 0],
                [C, 0],
            ],
            2.2,
            4,
            0.8
        );
        quad(wall, [b[0] - b[2] / 2, LINTEL, b[1] - b[3] / 2], [b[2], 0, 0], [0, 0, b[3]], [0, -1, 0], 2.2, 4, 1, 0.9);
    }
    const top = (G, b, y, tint) =>
        quad(G, [b[0] - b[2] / 2, y, b[1] + b[3] / 2], [b[2], 0, 0], [0, 0, -b[3]], [0, 1, 0], 1, 1, 1, tint);
    LOW.forEach((b) => {
        if (b[2] < 0.5 || b[3] < 0.5) {
            sides(
                wall,
                b,
                [
                    [0.48, 0],
                    [b[4] - 0.1, 0],
                ],
                2.2,
                4,
                0.8
            );
            sides(trim, b, TRIM, 1, 1, 1.2);
            sides(
                trim,
                b,
                [
                    [b[4] - 0.1, 0.05],
                    [b[4], 0.05],
                ],
                1,
                1,
                1.2
            );
            top(trim, [b[0], b[1], b[2] + 0.1, b[3] + 0.1], b[4]);
        } else {
            sides(
                box,
                b,
                [
                    [0, 0],
                    [b[4], 0],
                ],
                1,
                1,
                0.6
            );
            top(box, b, b[4]);
        }
    }); // 細い物は仕切り、太い物は段ボール
    quad(floor, [-HX, 0, HZ], [HX * 2, 0, 0], [0, 0, -HZ * 2], [0, 1, 0], 2.4, 2.4, 0.8);
    quad(ceil, [-HX, C, -HZ], [HX * 2, 0, 0], [0, 0, HZ * 2], [0, -1, 0], 2, 1, 1);
    show(wall, std({ map: wallT }), true);
    show(trim, std({ color: 0xffd884, roughness: 0.7 }), true);
    show(floor, std({ map: carpetT }), true);
    show(ceil, std({ map: ceilT }));
    show(box, std({ color: 0xdca662 }), true);
    // 灯り: 黒い枠と、光る板
    {
        const fr = [],
            on = [],
            off = [],
            frame = (l) => {
                for (const [x, z, w, d] of [
                    [0, 0.62, 2.36, 0.12],
                    [0, -0.62, 2.36, 0.12],
                    [1.12, 0, 0.12, 1.12],
                    [-1.12, 0, 0.12, 1.12],
                ])
                    fr.push([l.x + x, C - 0.05, l.z + z, w, 0.13, d]);
            };
        for (const l of lamps) {
            frame(l);
            (l.p ? on : off).push([l.x, C - 0.03, l.z, 2.14, 0.05, 1.14]);
        }
        const put = (L, mat) => {
            const g = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, L.length),
                M = new THREE.Matrix4();
            L.forEach((q, i) => g.setMatrixAt(i, M.makeScale(q[3], q[4], q[5]).setPosition(q[0], q[1], q[2])));
            g.frustumCulled = false;
            roomsDecorGroup.add(g);
        };
        put(fr, new THREE.MeshStandardMaterial({ color: 0x17140e, roughness: 0.8 }));
        put(on, new THREE.MeshBasicMaterial({ color: 0xffeea6 }));
        put(off, new THREE.MeshStandardMaterial({ color: 0x5d5030, roughness: 0.6 }));
    }
    // 当たる所は、見えない簡単な箱で受ける(見た目の細かい面は弾の計算に使わない)
    const hitM = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }),
        wM = hitM(0xb8943d),
        cM = hitM(0x7a663a),
        bM = hitM(0xb98a4a);
    const hit = (x, y0, z, w, h, d, m) => {
        const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        q.position.set(x, y0 + h / 2, z);
        q.visible = false;
        duelRoomsGroup.add(q);
    };
    for (const b of B) {
        hit(b[0], 0, b[1], b[2], C, b[3], wM);
        registerColliderInto(roomsColliders, b[0], 0, b[1], b[2], 60, b[3]);
    }
    for (const b of LIN) {
        hit(b[0], LINTEL, b[1], b[2], C - LINTEL, b[3], wM);
        registerColliderInto(roomsColliders, b[0], LINTEL, b[1], b[2], 60, b[3]);
    }
    for (const b of LOW) {
        hit(b[0], 0, b[1], b[2], b[4], b[3], b[2] < 0.5 || b[3] < 0.5 ? wM : bM);
        registerColliderInto(roomsColliders, b[0], 0, b[1], b[2], b[4], b[3]);
    }
    registerColliderInto(roomsColliders, 0, C, 0, HX * 2 + 2.4, 60, HZ * 2 + 2.4); // 天井(投げ物が抜けないように)
    hit(0, -0.4, 0, HX * 2, 0.4, HZ * 2, cM);
    hit(0, C, 0, HX * 2, 0.4, HZ * 2, wM);
}

// ---------- スプラッシュ ----------
{
    const S = SPLASH,
        H0 = -0.9,
        MAT = 0.2,
        group = duelSplashGroup,
        decor = splashDecorGroup;
    const pvc = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.52 }, o || {}));
    const G = pvc(0x3fb449),
        Y = pvc(0xf6d04a),
        BL = pvc(0x4a7ae6),
        R = pvc(0xd9485a),
        DK = pvc(0x46464d, { roughness: 0.6 }),
        W = pvc(0xf3f1ea),
        TR = pvc(0xa8512f, { roughness: 0.8 }),
        LF = pvc(0x37a343, { roughness: 0.6 });
    const cache = new Map();
    // 角の丸い、ふくらんだ箱
    const puff = (w, h, d, r, lo) => {
        // lo=平たいマットと遠くの物は粗く
        r = Math.min(r === undefined ? 0.22 : r, w / 2, h / 2, d / 2);
        const key = [w, h, d, r].map((v) => v.toFixed(3)).join() + (lo ? 'l' : ''),
            K = lo ? 3 : 5;
        if (cache.has(key)) return cache.get(key);
        const g = new THREE.BoxGeometry(2, 2, 2, K, K, K),
            p = g.attributes.position,
            n = g.attributes.normal,
            v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i);
            const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)];
            const f = (q) => Math.sign(q) * Math.max(0, (Math.abs(q) - 1 / K) / (1 - 1 / K));
            v.set(f(v.x), f(v.y), f(v.z));
            v.x = Math.tan((v.x * Math.PI) / 4);
            v.y = Math.tan((v.y * Math.PI) / 4);
            v.z = Math.tan((v.z * Math.PI) / 4);
            v.normalize();
            n.setXYZ(i, v.x, v.y, v.z);
            p.setXYZ(i, v.x * r + s[0] * (w / 2 - r), v.y * r + s[1] * (h / 2 - r), v.z * r + s[2] * (d / 2 - r));
        }
        cache.set(key, g);
        return g;
    };
    // 見える物は decor へ(まとめて描く)。弾が当たるのは、同じ形の見えない写し(1つずつ離れているので、弾の計算が軽い)
    const put = (geo, m, x, y, z, ry, o) => {
        const q = new THREE.Mesh(geo, m),
            far = o && o.decor;
        q.position.set(x, y, z);
        if (ry) q.rotation.y = ry;
        if (o && o.rx) q.rotation.x = o.rx;
        q.castShadow = !(o && (o.flat || far));
        q.receiveShadow = true;
        decor.add(q);
        if (!far) {
            const h = new THREE.Mesh(geo, m);
            h.position.copy(q.position);
            h.rotation.copy(q.rotation);
            h.visible = false;
            h.updateMatrix();
            h.matrixAutoUpdate = false;
            group.add(h);
        }
        return q;
    };
    const col = (x, y0, z, w, h, d) => registerColliderInto(splashColliders, x, y0, z, w, h, d);
    const block = (x, y0, z, w, y1, d, m, r) => {
        const lo = y1 < 0.3;
        put(puff(w, y1 - y0, d, r, lo), m, x, (y0 + y1) / 2, z, 0, { flat: lo });
        col(x, y0, z, w - 0.06, y1 - y0, d - 0.06);
    };
    // 道筋に沿って、角の丸い断面を押し出す。up=断面の縦の向き、k(t)=太さの波
    const sweep = (pts, w, h, up, k, M) => {
        const P = [],
            N = [],
            I = [],
            r = Math.min(w, h) * 0.38,
            T = new THREE.Vector3(),
            A = new THREE.Vector3(),
            U = new THREE.Vector3(),
            n = pts.length;
        const sec = [];
        M = M || 12;
        for (let i = 0; i < M; i++) {
            const a = ((i + 0.5) / M) * Math.PI * 2,
                c = Math.cos(a),
                s = Math.sin(a);
            sec.push([Math.sign(c) * (w / 2 - r) + c * r, Math.sign(s) * (h / 2 - r) + s * r, c, s]);
        }
        const ring = (i, q, nt) => {
            const b = pts[i];
            for (const [x, y, c, s] of sec) {
                P.push(
                    b.x + A.x * x * q + U.x * y * q,
                    b.y + A.y * x * q + U.y * y * q,
                    b.z + A.z * x * q + U.z * y * q
                );
                const m = nt ? 0.45 : 1;
                N.push(
                    (A.x * c + U.x * s) * m + T.x * (nt || 0),
                    (A.y * c + U.y * s) * m + T.y * (nt || 0),
                    (A.z * c + U.z * s) * m + T.z * (nt || 0)
                );
            }
        };
        for (let i = 0; i < n; i++) {
            const a = Math.max(0, i - 1),
                b = Math.min(n - 1, i + 1);
            T.copy(pts[b]).sub(pts[a]).normalize();
            A.crossVectors(T, up);
            if (A.lengthSq() < 1e-6) A.set(1, 0, 0);
            A.normalize();
            U.crossVectors(A, T).normalize();
            const q = k ? k(i / (n - 1)) : 1;
            if (i === 0) {
                ring(i, 0.02, -1);
                ring(i, 0.8, -1);
            }
            ring(i, q);
            if (i === n - 1) {
                ring(i, 0.8, 1);
                ring(i, 0.02, 1);
            }
        }
        const rows = P.length / 3 / M;
        for (let j = 0; j < rows - 1; j++)
            for (let i = 0; i < M; i++) {
                const a = j * M + i,
                    b = j * M + ((i + 1) % M);
                I.push(a, a + M, b, b, a + M, b + M);
            }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
        g.setIndex(I);
        return g;
    };
    const V = (x, y, z) => new THREE.Vector3(x, y, z),
        UP = V(0, 1, 0),
        ZA = V(0, 0, 1),
        path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n)),
        bulge = (n, a) => (t) => 1 + a * (Math.abs(Math.sin(t * Math.PI * n)) - 0.6);
    const lathe = (pr) =>
        new THREE.LatheGeometry(
            pr.map((q) => new THREE.Vector2(q[0], q[1])),
            16
        );
    const both = (f) => {
        f(1);
        f(-1);
    };
    const tramp = (x, y, z, w, d) => S.pads.push({ x, z, top: y, hw: w / 2, hd: d / 2 });

    // 真ん中のお城。床はトランポリン
    for (const s of [1, -1]) {
        block(0, H0, s * 4.15, 9.6, 0.55, 1.3, Y, 0.3);
        block(s * 4.15, H0, 0, 1.3, 0.55, 7.0, Y, 0.3);
    }
    for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) put(puff(2.36, 0.5, 2.36, 0.12, true), DK, i * 2.34, 0.23, j * 2.34);
    col(0, H0, 0, 7.0, 0.48 - H0, 7.0);
    tramp(0, 0.48, 0, 6.6, 6.6);
    const towerG = lathe([
            [0, H0],
            [0.8, H0],
            [0.86, 0.2],
            [0.8, 0.7],
            [0.84, 2.6],
            [0.8, 4.9],
            [0.72, 5.15],
            [0, 5.2],
        ]),
        coneG = lathe([
            [0, 5.02],
            [0.9, 5.02],
            [1.0, 5.14],
            [0.92, 5.32],
            [0.5, 6.2],
            [0.1, 6.95],
            [0, 7.0],
        ]),
        poleG = new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8);
    const flagG = new THREE.BufferGeometry();
    flagG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0.52, 0, 0.95, 0.24, 0.06], 3));
    flagG.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
    flagG.setIndex([0, 1, 2]);
    flagG.computeVertexNormals();
    const flagM = pvc(0xdd3b48, { side: THREE.DoubleSide });
    const tower = (x, z, dec) => {
        const o = { decor: dec };
        put(towerG, BL, x, 0, z, 0, o);
        put(coneG, R, x, 0, z, 0, o);
        put(poleG, DK, x, 7.4, z, 0, { decor: true });
        put(flagG, flagM, x, 7.36, z, 0, { decor: true });
        if (!dec) {
            col(x, H0, z, 1.36, 5.2 - H0, 1.36);
        }
    };
    for (const x of [4.6, -4.6]) for (const z of [4.6, -4.6]) tower(x, z);
    both((s) => {
        put(
            sweep(
                path(8, (t) => V(-4.2 + 8.4 * t, 3.45, s * 4.6)),
                0.78,
                0.78,
                UP
            ),
            Y,
            0,
            0,
            0
        );
        col(0, 3.06, s * 4.6, 7.9, 0.78, 0.74);
        const y = (t) => 4.0 + 1.05 * Math.sin(t * Math.PI) + 0.14 * Math.abs(Math.sin(t * Math.PI * 4));
        put(
            sweep(
                path(28, (t) => V(-4.1 + 8.2 * t, y(t), s * 4.6)),
                0.86,
                0.72,
                UP
            ),
            G,
            0,
            0,
            0
        );
        for (let i = 0; i < 16; i++) {
            const t = (i + 0.5) / 16;
            col(-4.1 + 8.2 * t, 3.8, s * 4.6, 8.2 / 16 + 0.01, y(t) + 0.32 - 3.8, 0.78);
        }
        put(
            sweep(
                path(8, (t) => V(s * 4.6, 3.45, -4.2 + 8.4 * t)),
                0.84,
                0.84,
                UP
            ),
            Y,
            0,
            0,
            0
        );
        col(s * 4.6, 3.03, 0, 0.8, 0.84, 7.9); // 横の梁は上を歩ける
    });
    // まわりのマットと、丸い壁
    both((s) => {
        block(0, H0, s * 6.35, 5.0, MAT, 3.0, R);
        block(s * 6.35, H0, 0, 3.0, MAT, 5.0, BL);
        for (const q of [1, -1]) block(s * 6.0, H0, q * 6.0, 2.9, MAT, 2.9, G, 0.3);
        for (const q of [0, 1]) {
            const a0 = (q ? 0.62 : 0.12) * Math.PI + (s < 0 ? Math.PI : 0),
                a1 = a0 + 0.26 * Math.PI,
                at = (t, y) => {
                    const a = a0 + (a1 - a0) * t;
                    return V(Math.cos(a) * 9.7, y, Math.sin(a) * 9.7);
                };
            put(
                sweep(
                    path(12, (t) => at(t, -0.1)),
                    1.5,
                    1.2,
                    UP,
                    null,
                    16
                ),
                Y,
                0,
                0,
                0
            );
            put(
                sweep(
                    path(22, (t) => at(t, 1.0)),
                    1.15,
                    1.15,
                    UP,
                    bulge(5, 0.05),
                    20
                ),
                G,
                0,
                0,
                0
            );
            for (const t of [0.02, 0.98]) {
                const p = at(t, 0);
                put(puff(1.35, 1.95, 0.7, 0.24), Y, p.x, 0.75, p.z, Math.PI / 2 - (a0 + (a1 - a0) * t) + Math.PI / 2);
            }
            for (let i = 0; i < 14; i++) {
                const p = at((i + 0.5) / 14, 0);
                col(p.x, H0, p.z, 1.0, 1.55 - H0, 1.0);
            }
        }
    });
    // トンネル(上にも乗れる)
    const tunnel = (cx, cz, L, dec) => {
        const RX = 2.5,
            HY = 2.75,
            at = (t, dx) => V(-RX * Math.cos(t * Math.PI), 0.15 + HY * Math.pow(Math.sin(t * Math.PI), 0.62), dx),
            o = { decor: dec };
        const ribs = 5,
            rw = (L - 1.0) / ribs;
        for (let i = 0; i < ribs; i++)
            put(
                sweep(
                    path(dec ? 10 : 16, (t) => at(t, -L / 2 + 0.5 + rw * (i + 0.5))),
                    0.46,
                    rw * 1.1,
                    ZA,
                    null,
                    12
                ),
                G,
                cx,
                0,
                cz,
                0,
                o
            );
        for (const s of [1, -1])
            put(
                sweep(
                    path(dec ? 10 : 16, (t) => at(t, s * (L / 2 - 0.3))),
                    0.66,
                    0.66,
                    ZA
                ),
                Y,
                cx,
                0,
                cz,
                0,
                o
            );
        if (dec) return;
        for (let i = 0; i < 16; i++) {
            const a = at(i / 16, 0),
                b = at((i + 1) / 16, 0),
                y0 = Math.min(a.y, b.y) - 0.18,
                y1 = Math.max(a.y, b.y) + 0.2;
            col(cx + (a.x + b.x) / 2, y0, cz, Math.abs(a.x - b.x) + 0.42, y1 - y0, L);
        }
    };
    both((s) => {
        block(0, H0, s * 9.35, 3.6, MAT, 3.1, Y);
        block(0, H0, s * 14.6, 4.6, MAT, 7.6, BL);
        tunnel(0, s * 14.6, 6.6);
        block(0, H0, s * 20.1, 3.6, MAT, 3.6, R);
    });
    // 滑り台: 黄色い段を登って、青い坂を下りる
    const slide = (x, z, s, dec) => {
        const o = { decor: dec },
            B = (dx, y0, dz, w, y1, d, m, r) => {
                put(puff(w, y1 - y0, d, r, dec || w < 0.7), m, x + s * dx, (y0 + y1) / 2, z + s * dz, 0, o);
                if (!dec) col(x + s * dx, y0, z + s * dz, w - 0.06, y1 - y0, d - 0.06);
            };
        B(0, H0, 0, 3.6, 3.0, 3.2, BL, 0.35);
        B(1.6, 2.9, 0, 0.5, 3.75, 3.2, Y, 0.24);
        for (const q of [1, -1]) B(-1.6, 2.9, q * 1.42, 0.5, 3.75, 0.42, Y, 0.2);
        B(0, 2.9, -1.45, 3.0, 4.1, 0.55, G, 0.26);
        const n = 8;
        for (let i = 0; i < n; i++) {
            const y = MAT + ((3.0 - MAT) * (i + 1)) / (n + 1);
            B(-1.8 - (n - i - 0.5) * 0.55, H0, 0, 0.62, y, 2.4, i % 2 ? Y : R, 0.14);
        }
        const L = 6.4,
            y0 = 3.0,
            y1 = MAT + 0.02,
            len = Math.hypot(L, y0 - y1),
            a = Math.atan2(y0 - y1, L),
            zc = 1.5 + L / 2,
            ym = (y0 + y1) / 2;
        for (const q of [-1, 0, 1]) {
            put(puff(0.98, 0.5, len + 0.3, 0.2, dec), BL, x + s * q * 0.94, ym - 0.24, z + s * zc, 0, {
                decor: dec,
                rx: s * a,
            });
        }
        for (const q of [1, -1]) {
            put(puff(0.5, 0.95, len + 0.2, 0.24, dec), Y, x + s * q * 1.62, ym - 0.02, z + s * zc, 0, {
                decor: dec,
                rx: s * a,
            });
        }
        put(puff(3.0, 1.2, L * 0.55, 0.3, true), G, x, 0.1, z + s * (1.4 + L * 0.27), 0, { decor: dec, flat: true });
        if (dec) return;
        const c = 14;
        for (let i = 0; i < c; i++) {
            const t = (i + 0.5) / c,
                y = y0 + (y1 - y0) * t;
            col(x, H0, z + s * (1.5 + L * t), 2.8, y - H0, L / c + 0.01);
            for (const q of [1, -1])
                col(x + s * q * 1.62, H0, z + s * (1.5 + L * t), 0.44, y + 0.42 - H0, L / c + 0.01);
        }
    };
    // 点対称: (13.6,-12.4) から +z へ下りる物と、その裏返し
    const slideAt = (s) => {
        slide(s * 13.6, s * -12.4, s);
        block(s * 13.6, H0, s * -2.6, 4.6, MAT, 3.6, G);
        block(s * 7.2, H0, s * -12.4, 2.6, MAT, 3.4, G);
    };
    both(slideAt);
    // 角の広場: 輪とバーの遮蔽物
    both((s) => {
        const x = s * -13.4,
            z = s * -13.4;
        block(x, H0, z, 6.0, MAT, 6.0, Y, 0.3);
        for (const [dx, dz, w] of [
            [0, -1.6, 3.4],
            [0.6, 1.7, 2.6],
        ]) {
            const bx = x + s * dx,
                bz = z + s * dz;
            block(bx, MAT - 0.1, bz, w, 1.5, 0.75, G, 0.34);
            for (const q of [1, -1])
                (put(
                    sweep(
                        path(20, (t) =>
                            V(
                                bx + q * (w / 2 + 0.1),
                                MAT + 0.05 + 1.75 * Math.sin(t * Math.PI),
                                bz - 0.85 * Math.cos(t * Math.PI)
                            )
                        ),
                        0.42,
                        0.42,
                        V(1, 0, 0)
                    ),
                    Y,
                    0,
                    0,
                    0
                ),
                    col(bx + q * (w / 2 + 0.1), 0, bz, 0.42, 2.1, 1.7));
        }
        block(s * -8.6, H0, s * -13.4, 3.2, MAT, 2.6, BL);
        // 横の丸い島と、小さいトランポリン
        put(
            lathe([
                [0, H0],
                [2.5, H0],
                [2.75, -0.2],
                [2.62, 0.13],
                [2.3, MAT],
                [0, MAT],
            ]),
            BL,
            s * -13.8,
            0,
            s * -4.6,
            0
        );
        col(s * -13.8, H0, s * -4.6, 4.9, MAT - H0, 3.0);
        col(s * -13.8, H0, s * -4.6, 3.0, MAT - H0, 4.9);
        put(
            lathe([
                [0, MAT - 0.1],
                [1.35, MAT - 0.1],
                [1.35, 0.4],
                [1.2, 0.46],
                [0, 0.46],
            ]),
            DK,
            s * -13.8,
            0,
            s * -4.6,
            0
        );
        col(s * -13.8, H0, s * -4.6, 2.2, 0.46 - H0, 2.2);
        tramp(s * -13.8, 0.46, s * -4.6, 2.3, 2.3);
        // 出てくる所
        block(0, H0, s * 25.0, 10.4, MAT, 4.6, s > 0 ? R : BL, 0.3);
        block(0, MAT - 0.1, s * 22.55, 6.6, 2.1, 0.9, G, 0.4);
        for (const q of [1, -1]) block(q * 5.0, MAT - 0.1, s * 25.0, 0.9, 1.35, 4.4, Y, 0.38);
        block(s * 9.8, H0, s * 21.4, 3.4, MAT, 3.4, G, 0.3);
        block(s * -9.6, H0, s * 20.6, 3.0, MAT, 4.2, Y, 0.3);
        block(s * -9.6, MAT - 0.1, s * 20.6, 1.1, 1.55, 2.4, R, 0.4);
        for (const [a, b, w, d, m] of [
            [5.4, 11.6, 3.0, 2.6, G],
            [-5.6, 12.0, 3.2, 3.0, BL],
            [11.0, 9.6, 3.2, 2.8, Y],
            [-11.6, 8.4, 3.0, 3.2, R],
            [5.6, 19.4, 3.0, 2.8, Y],
            [15.6, 8.8, 2.8, 3.0, BL],
            [-15.4, 21.4, 3.6, 3.6, BL],
            [14.8, 23.6, 3.2, 3.2, R],
        ])
            block(s * a, H0, s * b, w, MAT, d, m, 0.28);
        block(s * 5.9, MAT - 0.1, s * 19.8, 1.9, 2.05, 0.9, BL, 0.36);
        block(s * 17.0, H0, 0, 3.4, MAT, 4.2, R, 0.3);
        block(s * 15.1, MAT - 0.1, 0, 0.8, 1.5, 3.0, Y, 0.36);
        block(s * 10.4, H0, s * 0.2, 3.0, MAT, 2.6, G, 0.3);
    });
    // ヤシの木。遊び場の中の幹は当たる
    {
        const seg = [],
            L = [];
        const spots = [
            [8.6, 16.6, 1],
            [-16.4, 8.6, 1],
            [16.6, 18.4, 1],
            [-4.9, 18.0, 1],
            [9.4, -5.2, 1],
        ];
        for (const q of spots) for (const s of [1, -1]) L.push([q[0] * s, q[1] * s, 1]);
        let sd = 31;
        const rnd = () => {
            sd = (sd * 16807) % 2147483647;
            return sd / 2147483647;
        };
        for (let i = 0; i < 20; i++) {
            const a = (i / 20) * 6.283 + rnd() * 0.2,
                d = 1.15 + rnd() * 0.9;
            L.push([Math.cos(a) * 24 * d, Math.sin(a) * 33 * d, 0]);
        }
        const frond = new THREE.BufferGeometry();
        {
            const g = new THREE.BoxGeometry(2.3, 0.34, 0.95, 7, 1, 2),
                q = g.attributes.position;
            for (let i = 0; i < q.count; i++) {
                const t = q.getX(i) / 2.3 + 0.5,
                    zz = q.getZ(i) / 0.475,
                    e = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(zz), 2.4))),
                    wd = 0.22 + 0.36 * Math.sin(Math.min(1, t * 1.02 + 0.05) * Math.PI * 0.92);
                q.setXYZ(
                    i,
                    t * 2.05,
                    q.getY(i) * (0.45 + 1.0 * e) -
                        0.07 * (1 - Math.abs(zz)) * Math.sin(t * 3.1) * (t > 0.95 ? 0.4 : 1) +
                        0.66 * Math.sin(t * 2.0) -
                        1.15 * t * t,
                    zz * wd
                );
            }
            g.computeVertexNormals();
            frond.copy(g);
        }
        const nF = L.length * 8,
            F = new THREE.InstancedMesh(frond, LF, nF),
            T = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.33, 1, 8, 1, true), TR, L.length * 6),
            M = new THREE.Matrix4(),
            Q = new THREE.Quaternion(),
            E = new THREE.Euler(),
            sc = new THREE.Vector3();
        let f = 0,
            t = 0;
        for (const [x, z, inn] of L) {
            const h = 3.9 + rnd() * 1.7,
                a = rnd() * 6.283,
                b = inn ? 0.25 : 0.5 + rnd() * 0.9;
            let X = x,
                Z = z;
            for (let i = 0; i < 6; i++) {
                const u = (i + 0.5) / 6,
                    o = b * u * u;
                X = x + Math.cos(a) * o;
                Z = z + Math.sin(a) * o;
                const y = H0 + (h - H0) * u;
                E.set(Math.sin(a) * b * u * 0.32, 0, -Math.cos(a) * b * u * 0.32);
                T.setMatrixAt(
                    t++,
                    M.compose(
                        V(X, y, Z),
                        Q.setFromEuler(E),
                        sc.set(1.1 - 0.35 * u, ((h - H0) / 6) * 1.03, 1.1 - 0.35 * u)
                    )
                );
            }
            for (let i = 0; i < 8; i++) {
                const r = a + (i / 8) * 6.283 + rnd() * 0.25,
                    k = (i % 2 ? 0.92 : 1.12) * (0.95 + rnd() * 0.15);
                E.set(0, -r, i % 2 ? 0.3 : -0.06, 'YXZ');
                F.setMatrixAt(f++, M.compose(V(X, h - 0.05, Z), Q.setFromEuler(E), sc.set(k, k, k)));
            }
            if (inn) {
                col(x, H0, z, 0.52, h - H0, 0.52);
                const q = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, h - H0, 8), TR);
                q.position.set(x, (h + H0) / 2, z);
                q.visible = false;
                q.userData.noMerge = true;
                group.add(q);
            }
        }
        for (const m of [F, T]) {
            m.castShadow = m.receiveShadow = true;
            m.frustumCulled = false;
            decor.add(m);
        }
    }
    // 遠くの遊具・あひるの浮き輪・境目のロープ
    {
        const o = { decor: true };
        slide(36, 14, -1, true);
        slide(-36, -16, 1, true);
        tunnel(33, -16, 6.6, true);
        tunnel(-33, 17, 6.6, true);
        for (const [x, z] of [
            [30, 34],
            [-30, -35],
        ]) {
            put(puff(9, 1.4, 9, 0.3, true), Y, x, -0.2, z, 0, o);
            for (const q of [1, -1]) for (const w of [1, -1]) tower(x + q * 3.6, z + w * 3.6, true);
        }
        for (const [x, z, m] of [
            [36, 14, G],
            [-36, -16, R],
            [33, -16, BL],
            [-33, 17, R],
            [27, 0, G],
            [-27, 2, Y],
            [8, 38, G],
            [-10, -39, BL],
        ])
            put(puff(8, 1.2, 8, 0.3, true), m, x, -0.32, z, 0, o);
        const ring = new THREE.TorusGeometry(0.72, 0.24, 7, 16);
        ring.rotateX(Math.PI / 2);
        const hd = new THREE.SphereGeometry(0.27, 12, 10),
            bk = new THREE.ConeGeometry(0.1, 0.26, 8);
        bk.rotateZ(-Math.PI / 2);
        for (const [x, z] of [
            [21.5, 7],
            [-21.8, -6],
            [22, -21],
            [-22.5, 20],
            [6, -31],
            [-7, 31.5],
            [27, 27],
            [-26, -26],
        ]) {
            put(ring, Y, x, 0.1, z, 0, o);
            put(hd, Y, x + 0.72, 0.62, z, 0, o);
            put(bk, R, x + 1.06, 0.6, z, 0, o);
        }
        const n = 2 * Math.round(((S.halfX + S.halfZ) * 2) / 0.9 / 2),
            rope = [
                new THREE.InstancedMesh(new THREE.SphereGeometry(0.21, 7, 4), R, n),
                new THREE.InstancedMesh(new THREE.SphereGeometry(0.21, 7, 4), W, n),
            ],
            M = new THREE.Matrix4(),
            X = S.halfX + 0.4,
            Z = S.halfZ + 0.4,
            per = (X + Z) * 4;
        for (let i = 0; i < n * 2; i++) {
            let d = (i / (n * 2)) * per,
                x,
                z;
            if (d < 2 * X) {
                x = d - X;
                z = -Z;
            } else if ((d -= 2 * X) < 2 * Z) {
                x = X;
                z = d - Z;
            } else if ((d -= 2 * Z) < 2 * X) {
                x = X - d;
                z = Z;
            } else {
                x = -X;
                z = Z - (d - 2 * X);
            }
            rope[(i >> 2) & 1].setMatrixAt((i >> 3) * 4 + (i & 3), M.makeTranslation(x, 0.05, z));
        }
        for (const r of rope) {
            r.count = Math.floor(n / 4) * 4;
            r.frustumCulled = false;
            decor.add(r);
        }
    }
    // 水: 明るい水色に、ゆれる光の筋。絵は1枚を繰り返して、ゆっくり流す
    {
        const N = 256,
            draw = (g) => {
                const im = g.createImageData(N, N),
                    D = im.data,
                    w = 6.28318 / N,
                    S1 = Math.sin; // うねる太い筋と細い筋(四方がつながる波だけで作る)
                for (let y = 0; y < N; y++)
                    for (let x = 0; x < N; x++) {
                        const a = x * w,
                            b = y * w,
                            f =
                                S1(a + 1.5 * S1(b + 0.6) + 0.5 * S1(2 * a - b)) +
                                S1(b * 2 + 1.3 * S1(a + 2.1) + 0.6 * S1(a + b)),
                            h = S1(2 * a - b + 1.2 * S1(b + 1.0)) + S1(b + 1.4 * S1(a * 2 + 0.4));
                        const l = Math.max(0, 1 - Math.abs(f - 0.35) / 0.1),
                            m = Math.max(0, 1 - Math.abs(h + 0.25) / 0.09) * 0.8,
                            z = 0.5 + 0.25 * f,
                            k = (y * N + x) * 4;
                        D[k] = 62 + 12 * z + 84 * m - 30 * l;
                        D[k + 1] = 178 + 14 * z + 40 * m - 52 * l;
                        D[k + 2] = 206 + 10 * z + 26 * m - 34 * l;
                        D[k + 3] = 255;
                    }
                g.putImageData(im, 0, 0);
            };
        const cv = document.createElement('canvas');
        cv.width = cv.height = N;
        const t = leanCanvasTexture(cv, draw, { lazy: true, solid: true });
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(50, 50);
        t.anisotropy = 8;
        S.tex = t;
        const w = new THREE.Mesh(
            new THREE.PlaneGeometry(700, 700),
            new THREE.MeshStandardMaterial({ color: 0xffffff, map: t, roughness: 0.5 })
        );
        w.rotation.x = -Math.PI / 2;
        w.receiveShadow = true;
        w.userData.noMerge = true;
        group.add(w);
    }
    mergeTouchingColliders(splashColliders);
}
function mapSpeedMult() {
    return isSplashActive() && state.onGround && player.position.y < -0.05 ? SPLASH.slow : 1;
} // 水の中は少し遅い
function roomsCeil(y, h) {
    return isRoomsActive() && y + h > ROOMS.ceil - 0.02 ? ROOMS.ceil - 0.02 - h : null;
}
let splashPadCd = 0;
function updateMaps2(delta) {
    const c = roomsCeil(player.position.y, PLAYER_HEIGHT);
    if (c !== null && !adminState.noclip) {
        player.position.y = c;
        if (state.velocityY > 0) state.velocityY = 0;
    }
    if (!isSplashActive()) return;
    const T = performance.now() / 1000;
    SPLASH.tex.offset.set((T * 0.012) % 1, (T * 0.008) % 1);
    if (splashPadCd > 0) {
        splashPadCd -= delta;
        return;
    }
    if (pvp.isDown || !state.onGround || state.crouching) return; // しゃがんでいる間は跳ねない
    const p = player.position;
    for (const q of SPLASH.pads)
        if (Math.abs(p.x - q.x) < q.hw && Math.abs(p.z - q.z) < q.hd && Math.abs(p.y - q.top) < 0.2) {
            state.velocityY = SPLASH.bounce;
            state.onGround = false;
            if (state.sliding) {
                state.sliding = false;
                state.slideCooldown = SLIDE_COOLDOWN;
            }
            splashPadCd = 0.25;
            playMapBoing();
            break;
        }
}

function isConstructionActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'construction';
}

function isSkyArenaActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'classic';
}
function duelGroundAt(x, z) {
    if (isGroundMapActive()) return groundMapStandAt(x, z);
    if (isSkyArenaActive()) return skyArenaStandAt(x, z);
    if (isBridgeActive()) return bridgeStandAt(x, z);
    if (isSplashActive()) return splashStandAt(x, z);
    return isConstructionActive() ? 0 : floorBaseAt(x, z);
}
