const CONSTRUCTION = {
    cellX: 8.5,
    cellZ: 8.5,
    cols: 5,
    rows: 7,
    upperY: 4.5,
    voidY: -200,
    fallDeathY: -14,
};
const CONSTRUCTION_LAYOUT = ['.FFFF', '.FVVF', '.FFF.', '.FFF.', '.FFF.', 'FVVF.', 'FFFF.'];

const CONSTRUCTION_UPPER_CELLS = [
    [2, 0],
    [3, 0],
    [4, 0],
];

const CONSTRUCTION_TEAM_SPAWNS = {
    A: [
        { x: 0, z: -25.5 },
        { x: 8.5, z: -25.5 },
    ],
    B: [
        { x: 0, z: 25.5 },
        { x: -8.5, z: 25.5 },
    ],

    C: [
        { x: -9.5, z: -1.8 },
        { x: -9.5, z: 1.8 },
    ],

    tri: {
        A: [
            { x: 15, z: -25.5 },
            { x: 19, z: -25.5 },
        ],
        B: [
            { x: -19, z: 25.5 },
            { x: -15, z: 25.5 },
        ],
        C: [
            { x: -2, z: 0 },
            { x: 2, z: 0 },
        ],
    },
};
const duelConstructionGroup = new THREE.Group();
duelConstructionGroup.visible = false;
scene.add(duelConstructionGroup);
const constructionDecorGroup = new THREE.Group();
duelConstructionGroup.add(constructionDecorGroup);
const constructionColliders = [];
{
    const C = CONSTRUCTION;
    const cellAt = (i, j) => (j >= 0 && j < C.rows && i >= 0 && i < C.cols ? CONSTRUCTION_LAYOUT[j][i] : '.');
    const cx = (i) => (i - (C.cols - 1) / 2) * C.cellX;
    const cz = (j) => (j - (C.rows - 1) / 2) * C.cellZ;
    const gx = (i) => (i - C.cols / 2) * C.cellX;
    const gz = (j) => (j - C.rows / 2) * C.cellZ;

    const rng = (() => {
        let s = 20261003;
        return () => {
            s = (s * 1103515245 + 12345) % 2147483648;
            return s / 2147483648;
        };
    })();

    const mat = (color, opt) =>
        new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, flatShading: true }, opt || {}));
    const floorMat = mat(0xe6e9ec),
        floorMat2 = mat(0xd9dde2);
    const steelMat = mat(0x7a828c, { roughness: 0.7 }),
        steelDark = mat(0x5e656e, { roughness: 0.7 });
    const brickMat = mat(0xf1f2f4),
        brickMat2 = mat(0xe2e5e8);
    const tarpMat = mat(0x2f72d6, { roughness: 0.55 });
    const plankMat = mat(0xc98b52),
        plankDark = mat(0x8e5d36);
    const barrelMat = mat(0x8f949b, { roughness: 0.6 }),
        barrelBand = mat(0x5f646b, { roughness: 0.6 });
    const crateMat = mat(0xb07a45);
    const containerMat = mat(0xa8262f, { roughness: 0.6 }),
        containerRib = mat(0x7e1b23, { roughness: 0.6 });
    const strapMat = mat(0x23262b, { roughness: 0.5 }),
        cableMat = mat(0x1d2126, { roughness: 0.5 });

    const barrelBodyGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.0, 12);
    const barrelBandGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.06, 12);

    const boxGeoCache = new Map();
    function boxGeo(w, h, d) {
        const key = w.toFixed(3) + ',' + h.toFixed(3) + ',' + d.toFixed(3);
        let g = boxGeoCache.get(key);
        if (!g) {
            g = new THREE.BoxGeometry(w, h, d);
            boxGeoCache.set(key, g);
        }
        return g;
    }

    function solidBox(x, y0, z, w, h, d, material) {
        const m = new THREE.Mesh(boxGeo(w, h, d), material);
        m.position.set(x, y0 + h / 2, z);
        m.castShadow = true;
        m.receiveShadow = true;
        duelConstructionGroup.add(m);
        registerColliderInto(constructionColliders, x, y0, z, w, h, d);
        return m;
    }

    function decorBox(x, y0, z, w, h, d, material, rotY, shadow) {
        const m = new THREE.Mesh(boxGeo(w, h, d), material);
        m.position.set(x, y0 + h / 2, z);
        if (rotY) m.rotation.y = rotY;
        m.castShadow = shadow !== false;
        m.receiveShadow = true;
        constructionDecorGroup.add(m);
        return m;
    }

    function sym(fn) {
        fn(1);
        fn(-1);
    }

    const HALF_WALL_H = 1.15,
        WALL_T = 0.3;
    function halfWall(x, y0, z, w, d) {
        solidBox(x, y0, z, w, HALF_WALL_H, d, brickMat);
        const len = Math.max(w, d),
            alongX = w >= d;
        const n = Math.floor(len / 1.3);
        for (let k = 0; k < n; k++) {
            if (rng() < 0.45) continue;
            const t = -len / 2 + (k + 0.5) * (len / n);
            const bw = 0.55 + rng() * 0.3,
                bh = 0.24;
            decorBox(
                alongX ? x + t : x,
                y0 + HALF_WALL_H,
                alongX ? z : z + t,
                alongX ? bw : WALL_T * 0.9,
                bh,
                alongX ? WALL_T * 0.9 : bw,
                rng() < 0.5 ? brickMat : brickMat2,
                0,
                false
            );
        }
    }

    function fullWall(x, y0, z, w, d, material) {
        solidBox(x, y0, z, w, 2.8, d, material || tarpMat);
    }

    const onGridLine = (v, isX) => {
        const n = isX ? C.cols : C.rows,
            g = isX ? gx : gz;
        for (let k = 0; k <= n; k++) if (Math.abs(v - g(k)) < 0.01) return true;
        return false;
    };
    const nearGridLine = (v, isX) => {
        const n = isX ? C.cols : C.rows,
            g = isX ? gx : gz;
        for (let k = 0; k <= n; k++) if (Math.abs(v - g(k)) < 0.45) return true;
        return false;
    };
    const PILLAR_TRIM = 0.3;
    function trimSpan(a0, a1, alongIsX, fixed) {
        let lo = Math.min(a0, a1),
            hi = Math.max(a0, a1);
        if (nearGridLine(fixed, !alongIsX)) {
            if (onGridLine(lo, alongIsX)) lo += PILLAR_TRIM;
            if (onGridLine(hi, alongIsX)) hi -= PILLAR_TRIM;
        }
        return [lo, hi];
    }
    const wallX = (z, x0, x1, fn, y0) => {
        const [a, b] = trimSpan(x0, x1, true, z);
        fn((a + b) / 2, y0 || 0, z, b - a, WALL_T);
    };
    const wallZ = (x, z0, z1, fn, y0) => {
        const [a, b] = trimSpan(z0, z1, false, x);
        fn(x, y0 || 0, (a + b) / 2, WALL_T, b - a);
    };
    const hw = (x, y0, z, w, d) => halfWall(x, y0, z, w, d);
    const fw = (x, y0, z, w, d) => fullWall(x, y0, z, w, d, tarpMat);
    const bw = (x, y0, z, w, d) => fullWall(x, y0, z, w, d, brickMat);

    for (let j = 0; j < C.rows; j++)
        for (let i = 0; i < C.cols; i++) {
            if (cellAt(i, j) !== 'F') continue;
            solidBox(cx(i), -0.4, cz(j), C.cellX, 0.4, C.cellZ, (i + j) % 2 ? floorMat : floorMat2);
        }

    const upperSet = new Set();
    for (const [i, j] of CONSTRUCTION_UPPER_CELLS) {
        upperSet.add(i + ',' + j);
        upperSet.add(C.cols - 1 - i + ',' + (C.rows - 1 - j));
    }
    const isBuilt = (i, j) => {
        const c = cellAt(i, j);
        return c === 'F' || c === 'V';
    };
    const PILLAR = 0.7,
        PILLAR_BOTTOM = -9;
    const pillarTop = {};
    for (let gj = 0; gj <= C.rows; gj++)
        for (let gi = 0; gi <= C.cols; gi++) {
            const around = [
                [gi - 1, gj - 1],
                [gi, gj - 1],
                [gi - 1, gj],
                [gi, gj],
            ];
            if (!around.some(([a, b]) => isBuilt(a, b))) continue;
            const tall = around.some(([a, b]) => upperSet.has(a + ',' + b));
            const top = tall ? C.upperY + 4.9 : 4.9;
            pillarTop[gi + ',' + gj] = top;
            solidBox(gx(gi), PILLAR_BOTTOM, gz(gj), PILLAR, top - PILLAR_BOTTOM, PILLAR, steelMat);
        }

    const beam = (x0, z0, x1, z1, y, material) => {
        const alongX = Math.abs(x1 - x0) > 0.01;
        decorBox(
            (x0 + x1) / 2,
            y,
            (z0 + z1) / 2,
            alongX ? Math.abs(x1 - x0) : 0.45,
            0.5,
            alongX ? 0.45 : Math.abs(z1 - z0),
            material
        );
    };
    for (let gj = 0; gj <= C.rows; gj++)
        for (let gi = 0; gi <= C.cols; gi++) {
            const t0 = pillarTop[gi + ',' + gj];
            if (t0 === undefined) continue;
            for (const [di, dj] of [
                [1, 0],
                [0, 1],
            ]) {
                const t1 = pillarTop[gi + di + ',' + (gj + dj)];
                if (t1 === undefined) continue;
                const x0 = gx(gi),
                    z0 = gz(gj),
                    x1 = gx(gi + di),
                    z1 = gz(gj + dj);

                const centerRing =
                    Math.max(Math.abs(x0), Math.abs(x1)) < 4.3 && Math.max(Math.abs(z0), Math.abs(z1)) < 4.3;
                beam(x0, z0, x1, z1, -0.95, steelDark);
                beam(x0, z0, x1, z1, PILLAR_BOTTOM + 2.5, steelDark);
                if (centerRing) continue;
                if (t0 > 5 && t1 > 5) beam(x0, z0, x1, z1, Math.min(t0, t1) - 0.6, steelMat);
                else beam(x0, z0, x1, z1, 4.3, steelMat);
            }
        }

    for (const key of upperSet) {
        const [i, j] = key.split(',').map(Number);
        solidBox(cx(i), C.upperY - 0.35, cz(j), C.cellX, 0.35, C.cellZ, (i + j) % 2 ? floorMat2 : floorMat);
    }

    sym((s) => {
        const STEPS = 15,
            RISE = C.upperY / STEPS,
            RUN = 0.45,
            SW = 2.0;
        const edgeX = gx(2),
            zc = cz(0);
        for (let k = 1; k <= STEPS; k++) {
            const x = edgeX - RUN * (STEPS - k) - RUN / 2;
            solidBox(s * x, 0, s * zc, RUN, RISE * k, SW, k % 2 ? plankMat : plankDark);
        }

        for (const e of [-1, 1]) {
            const len = RUN * STEPS + 0.3;
            const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.1), steelDark);
            rail.position.set(s * (edgeX - len / 2 + 0.15), C.upperY / 2 + 0.9, s * (zc + e * (SW / 2 + 0.06)));
            rail.rotation.z = s * Math.atan2(C.upperY, len);
            rail.castShadow = true;
            constructionDecorGroup.add(rail);
        }
    });

    sym((s) => {
        const U = C.upperY,
            x0 = gx(2),
            x1 = gx(5),
            zN = gz(0),
            zS = gz(1);
        wallX(s * (zN + WALL_T / 2), s * x0, s * x1, hw, U);
        wallX(s * (zS - WALL_T / 2), s * x0, s * x1, hw, U);
        wallZ(s * (x1 - WALL_T / 2), s * zN, s * zS, hw, U);
        const zc = cz(0),
            gap = 1.25;
        wallZ(s * (x0 + WALL_T / 2), s * zN, s * (zc - gap), hw, U);
        wallZ(s * (x0 + WALL_T / 2), s * (zc + gap), s * zS, hw, U);

        solidBox(s * 11.5, U, s * -25.0, 1.3, 1.3, 1.3, crateMat);
        solidBox(s * 2.5, U, s * -23.2, 2.4, 0.55, 1.1, plankMat);
    });

    sym((s) => {
        const zN = gz(0),
            z1 = gz(1),
            z2 = gz(2);

        wallX(s * (zN + WALL_T / 2), s * gx(2), s * gx(5), fw);
        wallX(s * (zN + WALL_T / 2), s * gx(1), s * gx(2), hw);

        wallZ(s * (gx(1) + WALL_T / 2), s * zN, s * z1, hw);
        wallZ(s * (gx(5) - WALL_T / 2), s * zN, s * z1, fw);

        const bridgeA = -1.5,
            bridgeB = 8.5,
            gapHalf = 0.95;
        for (const zz of [z1 - WALL_T / 2, z2 + WALL_T / 2]) {
            wallX(s * zz, s * gx(2), s * (bridgeA - gapHalf), hw);
            wallX(s * zz, s * (bridgeA + gapHalf), s * (bridgeB - gapHalf), hw);
            wallX(s * zz, s * (bridgeB + gapHalf), s * gx(4), hw);
        }

        wallZ(s * (gx(2) - WALL_T / 2), s * z1, s * z2, hw);
        wallZ(s * (gx(4) + WALL_T / 2), s * z1, s * z2, hw);

        wallZ(s * (gx(1) + WALL_T / 2), s * z1, s * (z1 + 3.0), hw);
        wallZ(s * (gx(1) + WALL_T / 2), s * (z2 - 3.0), s * z2, hw);

        wallZ(s * (gx(5) - WALL_T / 2), s * z1, s * z2, fw);
        wallX(s * (z2 - WALL_T / 2), s * gx(4), s * gx(5), bw);

        solidBox(s * bridgeA, -0.12, s * cz(1), 0.8, 0.12, C.cellZ, plankMat);
        solidBox(s * bridgeB, -0.12, s * cz(1), 1.2, 0.12, C.cellZ, plankDark);

        decorBox(s * cx(2), -1.05, s * cz(1), 0.45, 0.45, C.cellZ, steelDark);
        decorBox(s * 4.0, -2.2, s * cz(1), C.cellX * 2, 0.45, 0.45, steelDark);

        barrel(s * 18.3, s * -27.6);
        barrel(s * 19.3, s * -26.8);
        solidBox(s * 15.0, 0, s * -23.4, 1.3, 1.3, 1.3, crateMat);
        solidBox(s * 4.6, 0, s * -28.2, 2.2, 0.6, 1.2, plankMat);

        solidBox(s * -9.0, 0, s * -16.5, 1.3, 1.3, 1.3, crateMat);
        barrel(s * -6.0, s * -19.2);
    });

    sym((s) => {
        const xW = gx(1),
            xE = gx(4),
            z2 = gz(2);
        wallZ(s * (xW + WALL_T / 2), s * z2, s * -7.0, hw);
        wallZ(s * (xW + WALL_T / 2), s * -2.5, s * 2.5, hw);
        wallZ(s * (xE - WALL_T / 2), s * z2, s * -9.0, hw);
        wallZ(s * (xE - WALL_T / 2), s * -6.0, s * -2.5, fw);

        wallZ(s * gx(2), s * -10.5, s * -6.0, bw);
        wallX(s * -6.5, s * -3.0, s * 1.5, hw);
        wallZ(s * gx(3), s * -2.0, s * 2.0, fw);

        solidBox(s * -8.0, 0, s * -9.5, 1.3, 1.3, 1.3, crateMat);
        solidBox(s * -8.2, 1.3, s * -9.6, 0.9, 0.9, 0.9, crateMat);
        barrel(s * 6.4, s * -10.2);
        barrel(s * 7.3, s * -9.3);
        barrel(s * 5.9, s * -8.9);
        solidBox(s * 0.0, 0, s * -2.9, 2.6, 0.6, 1.2, plankMat);
        solidBox(s * 9.2, 0, s * 1.6, 1.3, 1.3, 1.3, crateMat);
    });

    let plankLayer = 0;
    for (let j = 0; j < C.rows; j++)
        for (let i = 0; i < C.cols; i++) {
            if (cellAt(i, j) !== 'F' || j > 3) continue;
            if (j === 3 && i > 1) continue;
            const n = 1 + Math.floor(rng() * 2);
            for (let k = 0; k < n; k++) {
                const x = cx(i) + (rng() - 0.5) * 5.5,
                    z = cz(j) + (rng() - 0.5) * 5.5;
                const rot = rng() * Math.PI,
                    len = 1.6 + rng() * 1.6,
                    m = rng() < 0.5 ? plankMat : plankDark;

                const y0 = 0.004 + (plankLayer++ % 6) * 0.012;
                decorBox(x, y0, z, len, 0.07, 0.34, m, rot, false);
                decorBox(-x, y0 + 0.006, -z, len, 0.07, 0.34, m, rot, false);
            }
        }

    {
        const L = 10.5,
            W = 2.45,
            H = 2.6,
            bottom = 2.4;
        const yaw = -Math.PI / 4;
        const dir = { x: Math.SQRT1_2, z: Math.SQRT1_2 };
        const side = { x: -Math.SQRT1_2, z: Math.SQRT1_2 };
        const place = (m, along, up, across, group) => {
            m.position.set(dir.x * along + side.x * across, bottom + up, dir.z * along + side.z * across);
            m.rotation.y = yaw;
            m.castShadow = true;
            m.receiveShadow = true;
            (group || constructionDecorGroup).add(m);
            return m;
        };

        place(new THREE.Mesh(new THREE.BoxGeometry(L, H, W), containerMat), 0, H / 2, 0, duelConstructionGroup);

        for (let k = -3; k <= 3; k++) {
            const t = k * 1.4;
            registerColliderInto(constructionColliders, dir.x * t, bottom, dir.z * t, 1.9, H, 1.9);
        }

        const STRAPS = [-0.9, 0, 0.9];
        for (let t = -L / 2 + 0.5; t < L / 2; t += 0.62) {
            if (STRAPS.some((st) => Math.abs(st - t) < 0.3)) continue;
            for (const e of [-1, 1])
                place(new THREE.Mesh(boxGeo(0.16, H * 0.92, 0.06), containerRib), t, H / 2, e * (W / 2 + 0.02));
        }
        for (const t of STRAPS) place(new THREE.Mesh(boxGeo(0.28, H + 0.14, W + 0.2), strapMat), t, H / 2, 0);

        for (const e of [-1, 1])
            for (const f of [-1, 1]) {
                const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, H * 0.94, W / 2), containerMat);
                const hingeAlong = (e * L) / 2,
                    hingeAcross = (f * W) / 2;
                const open = 0.9;
                const ax = e * Math.sin(open) * (W / 4),
                    ac = -f * Math.cos(open) * (W / 4);
                place(door, hingeAlong + ax, H / 2, hingeAcross + ac);
                door.rotation.y = yaw + e * f * open;
            }

        place(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.3, 0.9), strapMat), 0, H + 0.15, 0);
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 60, 6), cableMat);
        cable.position.set(0, bottom + H + 30, 0);
        constructionDecorGroup.add(cable);
    }

    function barrel(x, z) {
        const r = 0.42,
            h = 1.0;
        const body = new THREE.Mesh(barrelBodyGeo, barrelMat);
        body.position.set(x, h / 2, z);
        body.castShadow = true;
        body.receiveShadow = true;
        duelConstructionGroup.add(body);
        registerColliderInto(constructionColliders, x, 0, z, r * 2, h, r * 2);
        for (const y of [0.25, 0.75]) {
            const band = new THREE.Mesh(barrelBandGeo, barrelBand);
            band.position.set(x, y, z);
            constructionDecorGroup.add(band);
        }
    }
}

function mergeTouchingColliders(list) {
    const E = 1e-6;
    const eq = (a, b) => Math.abs(a - b) < E;
    let merged = true;
    while (merged) {
        merged = false;
        outer: for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
                const a = list[i],
                    b = list[j];
                const sameZ = eq(a.minZ, b.minZ) && eq(a.maxZ, b.maxZ);
                const sameX = eq(a.minX, b.minX) && eq(a.maxX, b.maxX);

                if (sameX && sameZ && (eq(a.maxY, b.minY) || eq(b.maxY, a.minY))) {
                    a.minY = Math.min(a.minY, b.minY);
                    a.maxY = Math.max(a.maxY, b.maxY);
                    list.splice(j, 1);
                    merged = true;
                    break outer;
                }
                if (!eq(a.minY, b.minY) || !eq(a.maxY, b.maxY)) continue;
                if (sameZ && (eq(a.maxX, b.minX) || eq(b.maxX, a.minX))) {
                    a.minX = Math.min(a.minX, b.minX);
                    a.maxX = Math.max(a.maxX, b.maxX);
                } else if (sameX && (eq(a.maxZ, b.minZ) || eq(b.maxZ, a.minZ))) {
                    a.minZ = Math.min(a.minZ, b.minZ);
                    a.maxZ = Math.max(a.maxZ, b.maxZ);
                } else continue;
                list.splice(j, 1);
                merged = true;
                break outer;
            }
        }
    }
}
mergeTouchingColliders(constructionColliders);
