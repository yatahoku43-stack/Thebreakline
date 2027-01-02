const FOREST_HALF_X = DUEL_ARENA_HALF_X * 2.5;
const FOREST_HALF_Z = DUEL_ARENA_HALF_Z * 2.5;
const FOREST_HILLS = [
    { x: -13, z: 10, rTop: 3.5, rBase: 8.5, h: 3.4 },
    { x: 13, z: -10, rTop: 3.5, rBase: 8.5, h: 3.4 },
];
const FOREST_TREEHOUSE = { x: 0, z: 0, floorY: 4.0, half: 4.0 };

function allTeamSpawnPoints(t) {
    const out = t.A.concat(t.B, t.C);
    if (t.tri) out.push(...t.tri.A, ...t.tri.B, ...t.tri.C);
    return out;
}
const FOREST_TEAM_SPAWNS = {
    A: [
        { x: -23, z: 4 },
        { x: -23, z: -3 },
    ],
    B: [
        { x: 23, z: -4 },
        { x: 23, z: 3 },
    ],

    C: [
        { x: -3, z: 16.5 },
        { x: 3, z: 16.5 },
    ],

    tri: {
        A: [
            { x: -21.5, z: 16 },
            { x: -21.5, z: 12 },
        ],
        B: [
            { x: 18.5, z: 16 },
            { x: 18.5, z: 12 },
        ],
        C: [
            { x: -1.5, z: -16 },
            { x: 2.5, z: -16 },
        ],
    },
};

const duelForestGroup = new THREE.Group();
duelForestGroup.visible = false;
scene.add(duelForestGroup);
const forestDecorGroup = new THREE.Group();
duelForestGroup.add(forestDecorGroup);
const forestColliders = [];

const forestRng = (() => {
    let s = 20260923;
    return () => {
        s = (s * 1103515245 + 12345) % 2147483648;
        return s / 2147483648;
    };
})();

function forestDistToSegment(px, pz, ax, az, bx, bz) {
    const vx = bx - ax,
        vz = bz - az;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / (vx * vx + vz * vz)));
    return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

function forestSmooth(e0, e1, v) {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
}

function forestHeightRaw(x, z) {
    let h =
        0.5 * Math.cos(0.21 * x) * Math.cos(0.27 * z) +
        0.35 * Math.sin(0.13 * x) * Math.sin(0.17 * z) +
        0.3 * Math.cos(0.09 * x + 0.15 * z) +
        0.25 * Math.cos(0.31 * x - 0.12 * z);

    h *= forestSmooth(11, 14, Math.hypot(x, z));

    for (const sp of allTeamSpawnPoints(FOREST_TEAM_SPAWNS)) {
        h *= forestSmooth(2.5, 5, Math.hypot(x - sp.x, z - sp.z));
    }

    for (const hl of FOREST_HILLS) {
        const m = forestSmooth(hl.rBase, hl.rTop, Math.hypot(x - hl.x, z - hl.z));
        h = h + (hl.h - h) * m;
    }

    const e = Math.max(
        forestSmooth(FOREST_HALF_X - 7, FOREST_HALF_X + 1, Math.abs(x)),
        forestSmooth(FOREST_HALF_Z - 6, FOREST_HALF_Z + 1, Math.abs(z))
    );
    h += 1.6 * e;
    return h;
}

function createTerrainGrid(heightFn, halfX, halfZ, mx, mz) {
    const step = 1;
    const x0 = -(halfX + mx),
        z0 = -(halfZ + mz);
    const nx = Math.round((-x0 * 2) / step),
        nz = Math.round((-z0 * 2) / step);
    const heights = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++) {
        for (let i = 0; i <= nx; i++) {
            heights[j * (nx + 1) + i] = heightFn(x0 + i * step, z0 + j * step);
        }
    }
    return { step, x0, z0, nx, nz, heights };
}

function terrainGroundAt(T, x, z) {
    let fx = (x - T.x0) / T.step,
        fz = (z - T.z0) / T.step;
    fx = Math.max(0, Math.min(T.nx - 1e-4, fx));
    fz = Math.max(0, Math.min(T.nz - 1e-4, fz));
    const i = Math.floor(fx),
        j = Math.floor(fz);
    const u = fx - i,
        v = fz - j;
    const W = T.nx + 1,
        H = T.heights;
    const h00 = H[j * W + i],
        h10 = H[j * W + i + 1],
        h01 = H[(j + 1) * W + i],
        h11 = H[(j + 1) * W + i + 1];
    if (u + v <= 1) return h00 + u * (h10 - h00) + v * (h01 - h00);
    return h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
}

function addTerrainMeshes(T, group, colors) {
    const W = T.nx + 1;
    const base = new THREE.Color(colors.base),
        base2 = new THREE.Color(colors.base2),
        slopeCol = new THREE.Color(colors.slope);
    const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.95,
        metalness: 0.0,
        flatShading: true,
    });
    const CH = 4;
    for (let cj = 0; cj < CH; cj++) {
        for (let ci = 0; ci < CH; ci++) {
            const i0 = Math.floor((T.nx * ci) / CH),
                i1 = Math.floor((T.nx * (ci + 1)) / CH);
            const j0 = Math.floor((T.nz * cj) / CH),
                j1 = Math.floor((T.nz * (cj + 1)) / CH);
            const cw = i1 - i0 + 1;
            const pos = [],
                col = [],
                idx = [];
            const c = new THREE.Color();
            for (let j = j0; j <= j1; j++) {
                for (let i = i0; i <= i1; i++) {
                    const x = T.x0 + i * T.step,
                        z = T.z0 + j * T.step;
                    const h = T.heights[j * W + i];
                    pos.push(x, h, z);

                    const hx = T.heights[j * W + Math.min(T.nx, i + 1)] - T.heights[j * W + Math.max(0, i - 1)];
                    const hz = T.heights[Math.min(T.nz, j + 1) * W + i] - T.heights[Math.max(0, j - 1) * W + i];
                    const slope = Math.min(1, Math.hypot(hx, hz) / 1.6);
                    const mottle = 0.5 + 0.5 * Math.sin(x * 0.9 + Math.cos(z * 0.7) * 2.0) * Math.cos(z * 0.8);
                    c.copy(base)
                        .lerp(base2, mottle * 0.7)
                        .lerp(slopeCol, slope * 0.75);
                    col.push(c.r, c.g, c.b);
                }
            }
            for (let j = 0; j < j1 - j0; j++) {
                for (let i = 0; i < i1 - i0; i++) {
                    const a = j * cw + i,
                        b = a + 1,
                        d = a + cw,
                        e = d + 1;

                    idx.push(a, d, b, b, d, e);
                }
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
            geo.setIndex(idx);
            geo.computeVertexNormals();
            geo.computeBoundingSphere();
            const mesh = new THREE.Mesh(geo, mat);
            mesh.receiveShadow = true;
            mesh.userData.noMerge = true;
            group.add(mesh);
        }
    }
}

const FOREST_TERRAIN = createTerrainGrid(forestHeightRaw, FOREST_HALF_X, FOREST_HALF_Z, 4.5, 5);
function forestGroundAt(x, z) {
    return terrainGroundAt(FOREST_TERRAIN, x, z);
}
addTerrainMeshes(FOREST_TERRAIN, duelForestGroup, { base: 0x5f8a3a, base2: 0x46702c, slope: 0x7a6443 });

function spawnForestBox(x, y0, z, w, h, d, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y0 + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    duelForestGroup.add(mesh);
    registerColliderInto(forestColliders, x, y0, z, w, h, d);
    return mesh;
}

{
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6d6a62, roughness: 0.95, flatShading: true });
    const rockMat2 = new THREE.MeshStandardMaterial({ color: 0x57544d, roughness: 0.95, flatShading: true });
    const HX = FOREST_HALF_X,
        HZ = FOREST_HALF_Z,
        T = 2.0,
        WALL_H = 10;
    registerColliderInto(forestColliders, 0, -2, -HZ - T / 2, HX * 2 + T * 2, WALL_H + 2, T);
    registerColliderInto(forestColliders, 0, -2, HZ + T / 2, HX * 2 + T * 2, WALL_H + 2, T);
    registerColliderInto(forestColliders, -HX - T / 2, -2, 0, T, WALL_H + 2, HZ * 2);
    registerColliderInto(forestColliders, HX + T / 2, -2, 0, T, WALL_H + 2, HZ * 2);

    const ROCK_STAGGER = 0.07;
    let rockIndex = 0;
    function rockRow(axis, fixed, from, to, outward) {
        let p = from;
        while (p < to) {
            const len = Math.min(3 + forestRng() * 2, to - p + 0.5);
            const h = 6.5 + forestRng() * 3.5;
            const thick = 2.2 + forestRng() * 1.6;
            const mid = p + len / 2;
            const base = forestGroundAt(axis === 'x' ? mid : fixed, axis === 'x' ? fixed : mid) - 1.5;
            const off = fixed + outward * (thick / 2 + (rockIndex++ % 3) * ROCK_STAGGER);
            const m = new THREE.Mesh(
                new THREE.BoxGeometry(axis === 'x' ? len + 0.6 : thick, h, axis === 'x' ? thick : len + 0.6),
                forestRng() < 0.5 ? rockMat : rockMat2
            );
            m.position.set(axis === 'x' ? mid : off, base + h / 2, axis === 'x' ? off : mid);
            m.castShadow = true;
            m.receiveShadow = true;
            duelForestGroup.add(m);
            p += len;
        }
    }
    rockRow('x', -HZ, -HX - 2, HX + 2, -1);
    rockRow('x', HZ, -HX - 2, HX + 2, 1);
    rockRow('z', -HX, -HZ, HZ, -1);
    rockRow('z', HX, -HZ, HZ, 1);
}

{
    const TH = FOREST_TREEHOUSE;
    const cx = TH.x,
        cz = TH.z,
        fy = TH.floorY,
        hf = TH.half;
    const g0 = forestGroundAt(cx, cz);
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 0.85, flatShading: true });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x6a4424, roughness: 0.9, flatShading: true });
    const plank = new THREE.MeshStandardMaterial({ color: 0xa06d3e, roughness: 0.85, flatShading: true });
    const bark = new THREE.MeshStandardMaterial({ color: 0x5b4030, roughness: 0.95, flatShading: true });

    const trunkR = 0.75,
        trunkH = 13;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(trunkR * 0.8, trunkR * 1.15, trunkH, 10), bark);
    trunk.position.set(cx, g0 - 0.5 + trunkH / 2, cz);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    duelForestGroup.add(trunk);
    registerColliderInto(forestColliders, cx, g0 - 1, cz, trunkR * 1.6, trunkH + 1, trunkR * 1.6);

    spawnForestBox(cx, fy - 0.3, cz, hf * 2, 0.3, hf * 2, plank);
    for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
            spawnForestBox(
                cx + sx * (hf - 0.3),
                g0 - 0.5,
                cz + sz * (hf - 0.3),
                0.35,
                fy - 0.3 - g0 + 0.5,
                0.35,
                woodDark
            );
        }

    const STEPS = 12,
        RISE = fy / STEPS,
        RUN = 0.5,
        SW = 1.6;
    for (const side of [-1, 1]) {
        const sz = cz - side * 2.0;
        for (let k = 1; k <= STEPS; k++) {
            const x = cx + side * (hf + RUN * (STEPS - k) + RUN / 2);

            spawnForestBox(x, g0 - 0.6, sz, RUN, RISE * k - g0 + 0.6, SW, k % 2 ? plank : wood);
        }

        for (const e of [-1, 1]) {
            const len = RUN * STEPS + 0.4;
            const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.1), woodDark);
            rail.position.set(cx + side * (hf + len / 2 - 0.2), fy / 2 + 0.9, sz + e * (SW / 2 + 0.05));
            rail.rotation.z = side * -Math.atan2(fy, len);
            forestDecorGroup.add(rail);
        }
    }

    const railH = 1.0,
        railT = 0.14;
    const railMat = woodDark;

    spawnForestBox(cx, fy, cz - hf + railT / 2, hf * 2, railH, railT, railMat);
    spawnForestBox(cx, fy, cz + hf - railT / 2, hf * 2, railH, railT, railMat);

    for (const side of [-1, 1]) {
        const x = cx + side * (hf - railT / 2);
        const gapC = cz - side * 2.0;
        const gapMin = gapC - SW / 2 - 0.1,
            gapMax = gapC + SW / 2 + 0.1;
        const a0 = cz - hf,
            a1 = cz + hf;
        if (gapMin - a0 > 0.05) spawnForestBox(x, fy, (a0 + gapMin) / 2, railT, railH, gapMin - a0, railMat);
        if (a1 - gapMax > 0.05) spawnForestBox(x, fy, (gapMax + a1) / 2, railT, railH, a1 - gapMax, railMat);
    }

    const hutHalf = 2.2,
        wallH = 2.3,
        wallT = 0.16,
        door = 0.7;
    for (const s of [-1, 1]) {
        const zW = cz + s * (hutHalf - wallT / 2);
        spawnForestBox(cx - (hutHalf + door) / 2, fy, zW, hutHalf - door, wallH, wallT, wood);
        spawnForestBox(cx + (hutHalf + door) / 2, fy, zW, hutHalf - door, wallH, wallT, wood);
        spawnForestBox(cx, fy + 1.9, zW, door * 2, wallH - 1.9, wallT, wood);

        const xW = cx + s * (hutHalf - wallT / 2);
        spawnForestBox(xW, fy, cz - (hutHalf + door) / 2, wallT, wallH, hutHalf - door, wood);
        spawnForestBox(xW, fy, cz + (hutHalf + door) / 2, wallT, wallH, hutHalf - door, wood);
        spawnForestBox(xW, fy + 1.9, cz, wallT, wallH - 1.9, door * 2, wood);
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(hutHalf * 1.62, 1.8, 4), woodDark);
    roof.position.set(cx, fy + wallH + 0.9, cz);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    duelForestGroup.add(roof);

    const crownMat = new THREE.MeshStandardMaterial({ color: 0x3f7a34, roughness: 0.9, flatShading: true });
    for (const [ox, oy, oz, r] of [
        [0, 11.2, 0, 3.6],
        [1.8, 10.2, 1.2, 2.6],
        [-1.9, 10.4, -1.0, 2.7],
        [0.6, 12.6, -1.4, 2.4],
    ]) {
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), crownMat);
        crown.position.set(cx + ox, g0 + oy, cz + oz);
        crown.castShadow = true;
        forestDecorGroup.add(crown);
    }
}

{
    const keepOut = (x, z, margin) => {
        if (Math.abs(x) > FOREST_HALF_X - 1.5 - margin || Math.abs(z) > FOREST_HALF_Z - 1.5 - margin) return true;
        if (Math.abs(x) < FOREST_TREEHOUSE.half + 6.6 + margin && Math.abs(z) < 3.4 + margin) return true;
        if (Math.hypot(x, z) < FOREST_TREEHOUSE.half + 2.2 + margin) return true;
        for (const sp of allTeamSpawnPoints(FOREST_TEAM_SPAWNS)) {
            if (Math.hypot(x - sp.x, z - sp.z) < 4.0 + margin) return true;
        }
        for (const hl of FOREST_HILLS) {
            if (Math.hypot(x - hl.x, z - hl.z) < hl.rTop + 0.8 + margin) return true;
        }
        return false;
    };
    const placed = [];
    const free = (x, z, r) => placed.every((p) => Math.hypot(p.x - x, p.z - z) >= p.r + r);

    const m4 = new THREE.Matrix4(),
        q = new THREE.Quaternion(),
        sc = new THREE.Vector3(),
        p3 = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    const rocks = [];
    for (const hl of FOREST_HILLS) {
        const dirX = -Math.sign(hl.x);
        rocks.push({ x: hl.x + dirX * 2.3, z: hl.z, sx: 1.3, sy: 1.1, sz: 1.6, yaw: 0.3 });
    }
    let tries = 0;
    let rockPairs = 0;
    while (rockPairs < 8 && tries < 3000) {
        tries++;
        const x = (forestRng() * 2 - 1) * FOREST_HALF_X,
            z = (forestRng() * 2 - 1) * FOREST_HALF_Z;
        const sx = 0.9 + forestRng() * 0.8,
            sy = 0.8 + forestRng() * 0.6,
            sz = 0.9 + forestRng() * 0.8;
        const rr = Math.max(sx, sz) + 0.3;
        if (keepOut(x, z, 0.5) || keepOut(-x, -z, 0.5) || Math.hypot(x, z) < 2) continue;
        if (!free(x, z, rr) || !free(-x, -z, rr)) continue;
        const yaw = forestRng() * Math.PI;
        for (const s of [1, -1]) {
            placed.push({ x: s * x, z: s * z, r: rr });
            rocks.push({ x: s * x, z: s * z, sx, sy, sz, yaw });
        }
        rockPairs++;
    }
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x85827a, roughness: 0.95, flatShading: true });
    const rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, rocks.length);
    rocks.forEach((r, i) => {
        const g = forestGroundAt(r.x, r.z);
        q.setFromAxisAngle(up, r.yaw);
        m4.compose(p3.set(r.x, g + r.sy * 0.35, r.z), q, sc.set(r.sx, r.sy, r.sz));
        rockMesh.setMatrixAt(i, m4);

        const half = Math.min(r.sx, r.sz) * 0.85;
        registerColliderInto(forestColliders, r.x, g - 1, r.z, half * 2, 1 + r.sy * 1.2, half * 2);
    });
    rockMesh.castShadow = true;
    rockMesh.receiveShadow = true;
    rockMesh.frustumCulled = false;
    rockMesh.instanceMatrix.needsUpdate = true;
    duelForestGroup.add(rockMesh);

    const logMat = new THREE.MeshStandardMaterial({ color: 0x6b4c34, roughness: 0.95, flatShading: true });
    tries = 0;
    let logPairs = 0;
    while (logPairs < 3 && tries < 3000) {
        tries++;
        const x = (forestRng() * 2 - 1) * FOREST_HALF_X,
            z = (forestRng() * 2 - 1) * FOREST_HALF_Z;
        const len = 4 + forestRng() * 1.5,
            rad = 0.42;
        const alongX = forestRng() < 0.5;
        const rr = len / 2 + 0.8;
        if (keepOut(x, z, len / 2) || keepOut(-x, -z, len / 2)) continue;
        if (!free(x, z, rr) || !free(-x, -z, rr)) continue;
        for (const s of [1, -1]) {
            const lx = s * x,
                lz = s * z;
            placed.push({ x: lx, z: lz, r: rr });

            const e1 = forestGroundAt(lx + (alongX ? len / 2 : 0), lz + (alongX ? 0 : len / 2));
            const e2 = forestGroundAt(lx - (alongX ? len / 2 : 0), lz - (alongX ? 0 : len / 2));
            const gy = Math.min(e1, e2, forestGroundAt(lx, lz)) + rad * 0.8;
            const log = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.1, len, 8), logMat);
            log.position.set(lx, gy, lz);
            if (alongX) log.rotation.z = Math.PI / 2;
            else log.rotation.x = Math.PI / 2;
            log.castShadow = true;
            log.receiveShadow = true;
            duelForestGroup.add(log);
            registerColliderInto(
                forestColliders,
                lx,
                gy - rad - 1,
                lz,
                alongX ? len : rad * 2,
                rad * 2 + 1,
                alongX ? rad * 2 : len
            );
        }
        logPairs++;
    }

    const trees = [];
    tries = 0;
    while (trees.length < 72 && tries < 12000) {
        tries++;
        const x = (forestRng() * 2 - 1) * FOREST_HALF_X,
            z = (forestRng() * 2 - 1) * FOREST_HALF_Z;
        const r = 0.3 + forestRng() * 0.25;
        const spacing = 1.5;
        if (keepOut(x, z, 0) || keepOut(-x, -z, 0)) continue;

        if (
            FOREST_HILLS.some(
                (hl) =>
                    Math.hypot(x - hl.x, z - hl.z) < hl.rTop + 3.2 || Math.hypot(-x - hl.x, -z - hl.z) < hl.rTop + 3.2
            )
        )
            continue;

        if (
            FOREST_HILLS.some(
                (hl) =>
                    forestDistToSegment(x, z, hl.x, hl.z, 0, 0) < 2.6 ||
                    forestDistToSegment(-x, -z, hl.x, hl.z, 0, 0) < 2.6
            )
        )
            continue;
        if (!free(x, z, r + spacing) || !free(-x, -z, r + spacing)) continue;
        const pine = forestRng() < 0.55;
        const height = pine ? 8 + forestRng() * 3 : 7 + forestRng() * 2.5;
        const yaw = forestRng() * Math.PI * 2;
        const shade = forestRng();
        for (const s of [1, -1]) {
            placed.push({ x: s * x, z: s * z, r: r + spacing });
            trees.push({ x: s * x, z: s * z, r, pine, height, yaw, shade });
        }
    }

    const bark = new THREE.MeshStandardMaterial({ color: 0x5e4331, roughness: 0.95, flatShading: true });
    const trunkGeo = new THREE.CylinderGeometry(0.75, 1.0, 1, 7);
    trunkGeo.translate(0, 0.5, 0);
    const trunks = new THREE.InstancedMesh(trunkGeo, bark, trees.length);

    const coneGeo = new THREE.ConeGeometry(1, 1, 7);
    const blobGeo = new THREE.IcosahedronGeometry(1, 1);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const pines = trees.filter((t) => t.pine),
        broads = trees.filter((t) => !t.pine);
    const cones = new THREE.InstancedMesh(coneGeo, leafMat, pines.length * 3);
    const blobs = new THREE.InstancedMesh(blobGeo, leafMat, broads.length * 2);
    const pineCol = new THREE.Color(0x2f5e32),
        pineCol2 = new THREE.Color(0x3d7040);
    const broadCol = new THREE.Color(0x4f8a38),
        broadCol2 = new THREE.Color(0x6a9a3c);
    const leafC = new THREE.Color();
    let ci = 0,
        bi = 0;
    trees.forEach((t, i) => {
        const g = forestGroundAt(t.x, t.z);
        q.setFromAxisAngle(up, t.yaw);
        m4.compose(p3.set(t.x, g - 0.4, t.z), q, sc.set((t.r / 0.75) * 0.75, t.height, (t.r / 0.75) * 0.75));
        trunks.setMatrixAt(i, m4);
        registerColliderInto(forestColliders, t.x, g - 1, t.z, t.r * 1.7, t.height + 1, t.r * 1.7);
        if (t.pine) {
            leafC.copy(pineCol).lerp(pineCol2, t.shade);

            const tiers = [
                [2.4, 2.6, 3.6],
                [4.2, 2.0, 3.0],
                [5.8, 1.4, 2.6],
            ];
            for (const [y, rad, hgt] of tiers) {
                const k = t.height / 9.5;
                m4.compose(p3.set(t.x, g + y * k + (hgt * k) / 2, t.z), q, sc.set(rad, hgt * k, rad));
                cones.setMatrixAt(ci, m4);
                cones.setColorAt(ci, leafC);
                ci++;
            }
        } else {
            leafC.copy(broadCol).lerp(broadCol2, t.shade);
            const k = t.height / 8;
            m4.compose(p3.set(t.x, g + 5.2 * k, t.z), q, sc.set(2.5, 2.1, 2.5));
            blobs.setMatrixAt(bi, m4);
            blobs.setColorAt(bi, leafC);
            bi++;
            m4.compose(
                p3.set(t.x + Math.cos(t.yaw) * 0.9, g + 6.6 * k, t.z + Math.sin(t.yaw) * 0.9),
                q,
                sc.set(1.8, 1.6, 1.8)
            );
            blobs.setMatrixAt(bi, m4);
            blobs.setColorAt(bi, leafC);
            bi++;
        }
    });
    for (const im of [trunks, cones, blobs]) {
        im.castShadow = true;
        im.receiveShadow = true;

        im.frustumCulled = false;
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    duelForestGroup.add(trunks);
    forestDecorGroup.add(cones);
    forestDecorGroup.add(blobs);

    const bgCount = 70;
    const bgCones = new THREE.InstancedMesh(coneGeo, leafMat, bgCount);
    for (let i = 0; i < bgCount; i++) {
        const a = (i / bgCount) * Math.PI * 2 + forestRng() * 0.05;

        const k = 1.12 + forestRng() * 0.25;
        const x = Math.cos(a) * (FOREST_HALF_X + 4) * k,
            z = Math.sin(a) * (FOREST_HALF_Z + 4) * k;
        const hgt = 9 + forestRng() * 6,
            rad = 2.4 + forestRng() * 1.4;
        m4.compose(p3.set(x, 3 + hgt / 2, z), q.identity(), sc.set(rad, hgt, rad));
        bgCones.setMatrixAt(i, m4);
        bgCones.setColorAt(i, leafC.copy(pineCol).lerp(pineCol2, forestRng()));
    }
    bgCones.frustumCulled = false;
    bgCones.instanceMatrix.needsUpdate = true;
    bgCones.instanceColor.needsUpdate = true;
    forestDecorGroup.add(bgCones);
}
