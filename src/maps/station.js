const STATION = {
    halfX: 45,
    halfZ: 36,
    trackS: -12.5,
    trackN: -18.5,
    plazaHalfX: 30,
    plazaZ0: -9.5,
    plazaZ1: 16,
};
const STATION_TEAM_SPAWNS = {
    A: [
        { x: -38, z: 6 },
        { x: -38, z: 10 },
    ],
    B: [
        { x: 38, z: 6 },
        { x: 38, z: 10 },
    ],
    C: [
        { x: -2, z: 31 },
        { x: 2, z: 31 },
    ],

    tri: {
        A: [
            { x: -41, z: 30 },
            { x: -37, z: 30 },
        ],
        B: [
            { x: 41, z: 32 },
            { x: 37, z: 32 },
        ],
        C: [
            { x: 1, z: -2 },
            { x: 5, z: -2 },
        ],
    },
};

function stSmooth(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
}

function stationHeightRaw(x, z) {
    let h = 1.5 + 1.3 * Math.sin(x * 0.11 + 0.7) * Math.cos(z * 0.13 - 0.4) + 0.9 * Math.sin(x * 0.05 - z * 0.08 + 1.1);
    h = Math.max(0, h);
    const ex = stSmooth(STATION.halfX - 6, STATION.halfX + 16, Math.abs(x));
    const ez = stSmooth(STATION.halfZ - 5, STATION.halfZ + 16, Math.abs(z));
    h += 17 * Math.max(ex, ez) * (0.8 + 0.2 * Math.sin(x * 0.3 + z * 0.2));

    const corridor = stSmooth(7.5, 11, Math.abs(z - (STATION.trackS + STATION.trackN) / 2));
    const plaza = Math.max(
        stSmooth(STATION.plazaHalfX, STATION.plazaHalfX + 5, Math.abs(x)),
        stSmooth(STATION.plazaZ1, STATION.plazaZ1 + 5, z),
        1 - stSmooth(STATION.plazaZ0 - 6, STATION.plazaZ0, z)
    );
    const road = Math.max(stSmooth(4.5, 8, Math.abs(x)), 1 - stSmooth(STATION.plazaZ1 - 2, STATION.plazaZ1, z));
    return h * Math.min(corridor, plaza, road);
}
const STATION_TERRAIN = createTerrainGrid(stationHeightRaw, STATION.halfX, STATION.halfZ, 34, 34);
function stationGroundAt(x, z) {
    return terrainGroundAt(STATION_TERRAIN, x, z);
}
const duelStationGroup = new THREE.Group();
duelStationGroup.visible = false;
scene.add(duelStationGroup);
const stationDecorGroup = new THREE.Group();
duelStationGroup.add(stationDecorGroup);
const stationColliders = [];
addTerrainMeshes(STATION_TERRAIN, duelStationGroup, { base: 0x7d8747, base2: 0x6a7a3c, slope: 0x8e6a68 });

const stationTrain = { cars: [], colliders: [], lamps: [], built: false };
{
    const S = STATION;
    const rng = (() => {
        let s = 20261104;
        return () => {
            s = (s * 1103515245 + 12345) % 2147483648;
            return s / 2147483648;
        };
    })();
    const mat = (color, opt) =>
        new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, flatShading: true }, opt || {}));

    const plankTex = (() => {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 4;
        const g = c.getContext('2d');
        const grd = g.createLinearGradient(0, 0, 64, 0);
        grd.addColorStop(0, '#9a9a9a');
        grd.addColorStop(0.06, '#f4f4f4');
        grd.addColorStop(0.5, '#ffffff');
        grd.addColorStop(0.9, '#ececec');
        grd.addColorStop(0.97, '#b0b0b0');
        grd.addColorStop(1, '#9a9a9a');
        g.fillStyle = grd;
        g.fillRect(0, 0, 64, 4);
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        return t;
    })();
    const plankMat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, map: plankTex });

    const pavingMat = mat(0x9c8886),
        curbMat = mat(0x857270),
        dirtMat = mat(0x7a5646);
    const ballastMat = mat(0x6d5f5f),
        sleeperMat = mat(0x4f3a30),
        railMat = mat(0x5a5358, { roughness: 0.55 });
    const redWall = plankMat(0xb24d40),
        redWall2 = plankMat(0xa84438),
        whiteWall = plankMat(0xeee2d6);
    const roofBrown = mat(0x5a302a),
        roofDark = mat(0x4a2a26),
        trimMat = mat(0x6e4a3a),
        doorGreen = plankMat(0x5d7a58);
    const windowMat = mat(0x3a3440, { roughness: 0.35 }),
        windowFrame = mat(0xf2e8dc);
    const stoneMat = mat(0xa39b98),
        stoneDark = mat(0x8a8280);
    const crateMat = mat(0xc98a52),
        crateStrap = mat(0x2a2224, { roughness: 0.5 }),
        palletMat = mat(0xa87a52);
    const barrelOrange = mat(0xd9652e, { roughness: 0.55 }),
        barrelGrey = mat(0x8c8a98, { roughness: 0.55 });
    const trunkMat = mat(0x5a3a2c),
        pineA = mat(0x4f6d3a),
        pineB = mat(0x5f7c42),
        pineC = mat(0x44603a);
    const poleMat = mat(0x5e4232),
        wireMat = mat(0x2a2224, { roughness: 0.5 }),
        concreteMat = mat(0xb3a39e);
    const forkYellow = mat(0xe8b830, { roughness: 0.6 }),
        darkMetal = mat(0x2f2a2e, { roughness: 0.6 });

    const geoCache = new Map();
    function boxGeo(w, h, d) {
        const key = w.toFixed(3) + ',' + h.toFixed(3) + ',' + d.toFixed(3);
        let g = geoCache.get(key);
        if (!g) {
            g = new THREE.BoxGeometry(w, h, d);
            geoCache.set(key, g);
        }
        return g;
    }

    function plankBoxGeo(w, h, d, period) {
        const key = 'p' + w.toFixed(3) + ',' + h.toFixed(3) + ',' + d.toFixed(3) + ',' + period;
        let g = geoCache.get(key);
        if (g) return g;
        g = new THREE.BoxGeometry(w, h, d);
        const uv = g.attributes.uv,
            spans = [d, d, w, w, w, w];
        for (let f = 0; f < 6; f++)
            for (let k = 0; k < 4; k++) {
                const i = f * 4 + k;
                uv.setX(i, (uv.getX(i) * spans[f]) / period);
            }
        uv.needsUpdate = true;
        geoCache.set(key, g);
        return g;
    }
    const isPlank = (m) => m && m.map === plankTex;
    function solidBox(x, y0, z, w, h, d, material) {
        const m = new THREE.Mesh(isPlank(material) ? plankBoxGeo(w, h, d, 0.45) : boxGeo(w, h, d), material);
        m.position.set(x, y0 + h / 2, z);
        m.castShadow = true;
        m.receiveShadow = true;
        duelStationGroup.add(m);
        registerColliderInto(stationColliders, x, y0, z, w, h, d);
        return m;
    }
    function decorBox(x, y0, z, w, h, d, material, rotY, shadow) {
        const m = new THREE.Mesh(isPlank(material) ? plankBoxGeo(w, h, d, 0.45) : boxGeo(w, h, d), material);
        m.position.set(x, y0 + h / 2, z);
        if (rotY) m.rotation.y = rotY;
        m.castShadow = shadow !== false;
        m.receiveShadow = true;
        stationDecorGroup.add(m);
        return m;
    }
    function shotBlocker(mesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        duelStationGroup.add(mesh);
        return mesh;
    }

    function wallWithHoles(alongX, fixed, from, to, y0, h, T, material, holes) {
        const xs = [from, to];
        for (const ho of holes) xs.push(ho.a, ho.b);
        const cuts = [...new Set(xs)].sort((p, q) => p - q);
        for (let i = 0; i < cuts.length - 1; i++) {
            const a = cuts[i],
                b = cuts[i + 1],
                mid = (a + b) / 2;
            if (b - a < 0.01) continue;
            const hole = holes.find((ho) => mid > ho.a && mid < ho.b);
            const pieces = hole
                ? [
                      [y0, hole.y0],
                      [hole.y1, y0 + h],
                  ]
                : [[y0, y0 + h]];
            for (const [p0, p1] of pieces) {
                if (p1 - p0 < 0.01) continue;
                if (alongX) solidBox(mid, p0, fixed, b - a, p1 - p0, T, material);
                else solidBox(fixed, p0, mid, T, p1 - p0, b - a, material);
            }
        }
    }

    function gableRoof(x0, x1, z0, z1, eave, ridge, alongX, material, over) {
        const o = over || 0.6;
        const spanHalf = alongX ? (z1 - z0) / 2 : (x1 - x0) / 2;
        const run = spanHalf + o,
            drop = ((ridge - eave) * run) / spanHalf;
        const len = Math.hypot(run, drop),
            ang = Math.atan2(ridge - eave, spanHalf);
        const cx = (x0 + x1) / 2,
            cz = (z0 + z1) / 2,
            L = (alongX ? x1 - x0 : z1 - z0) + o * 2;
        for (const e of [-1, 1]) {
            const r = new THREE.Mesh(alongX ? boxGeo(L, 0.22, len) : boxGeo(len, 0.22, L), material);
            if (alongX) {
                r.position.set(cx, ridge - drop / 2 + 0.1, cz + (e * run) / 2);
                r.rotation.x = e * ang;
            } else {
                r.position.set(cx + (e * run) / 2, ridge - drop / 2 + 0.1, cz);
                r.rotation.z = -e * ang;
            }
            shotBlocker(r);
        }

        decorBox(cx, ridge - 0.05, cz, alongX ? L : 0.35, 0.3, alongX ? 0.35 : L, trimMat);
        for (const e of [-1, 1]) {
            const sh = new THREE.Shape();
            sh.moveTo(-spanHalf, 0);
            sh.lineTo(spanHalf, 0);
            sh.lineTo(0, ridge - eave);
            sh.lineTo(-spanHalf, 0);
            const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false });
            const m = new THREE.Mesh(g, material === roofDark ? mat(0xeee2d6) : mat(0xb24d40));
            if (alongX) {
                g.rotateY(Math.PI / 2);
                m.position.set(e > 0 ? x1 - 0.3 : x0, eave, cz);
            } else {
                m.position.set(cx, eave, e > 0 ? z1 - 0.3 : z0);
            }
            shotBlocker(m);
        }
    }
    function crate(x, z, y0, s, rot) {
        const m = solidBox(x, y0 || 0, z, s, s, s, crateMat);
        if (rot) m.rotation.y = rot;
        decorBox(x, (y0 || 0) + s * 0.42, z, s + 0.04, 0.07, s + 0.04, crateStrap, rot || 0, false);
        decorBox(x, y0 || 0, z, 0.07, s + 0.02, s + 0.04, crateStrap, rot || 0, false).position.y = (y0 || 0) + s / 2;
    }
    function crateStack(x, z, n) {
        decorBox(x, 0, z, 1.5, 0.14, 1.5, palletMat);
        registerColliderInto(stationColliders, x, 0, z, 1.5, 0.14, 1.5);
        let y = 0.14;
        for (let k = 0; k < n; k++) {
            const s = k === 0 ? 1.25 : 1.0;
            crate(x + (k % 2 ? 0.1 : -0.05), z + (k % 2 ? -0.08 : 0.04), y, s);
            y += s;
        }
    }
    function barrel(x, z, material) {
        const r = 0.4,
            h = 1.0,
            y = stationGroundAt(x, z);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), material);
        body.position.set(x, y + h / 2, z);
        shotBlocker(body);
        registerColliderInto(stationColliders, x, y, z, r * 2, h, r * 2);
        for (const yy of [0.22, 0.78]) {
            const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.025, r + 0.025, 0.06, 12), darkMetal);
            band.position.set(x, y + yy, z);
            stationDecorGroup.add(band);
        }
    }

    function pine(x, z, hgt) {
        const y = stationGroundAt(x, z) - 0.2;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, hgt * 0.35, 6), trunkMat);
        trunk.position.set(x, y + hgt * 0.175, z);
        shotBlocker(trunk);
        if (Math.abs(x) < S.halfX + 1 && Math.abs(z) < S.halfZ + 1) {
            registerColliderInto(stationColliders, x, y, z, 0.5, hgt * 0.35, 0.5);
            stationColliders[stationColliders.length - 1].noStand = true;
        }
        const mats = [pineA, pineB, pineC];
        const m = mats[Math.floor(rng() * 3)];
        for (let k = 0; k < 3; k++) {
            const r = hgt * (0.3 - k * 0.07),
                h = hgt * (0.42 - k * 0.07);
            const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), m);
            cone.position.set(x, y + hgt * (0.3 + k * 0.2) + h / 2, z);
            cone.rotation.y = rng() * 3;
            cone.castShadow = true;
            cone.receiveShadow = true;
            stationDecorGroup.add(cone);
        }
    }
    function stairs(x0, z0, dx, dz, width, rise, steps, material, yBase) {
        const run = 0.5,
            hStep = rise / steps,
            yb = yBase || 0;
        for (let k = 1; k <= steps; k++) {
            const t = (k - 0.5) * run;
            if (dx !== 0) solidBox(x0 + dx * t, yb, z0, run, hStep * k, width, material);
            else solidBox(x0, yb, z0 + dz * t, width, hStep * k, run, material);
        }
    }

    registerColliderInto(stationColliders, 0, -2, -S.halfZ - 0.5, S.halfX * 2 + 2, 30, 1);
    registerColliderInto(stationColliders, 0, -2, S.halfZ + 0.5, S.halfX * 2 + 2, 30, 1);
    registerColliderInto(stationColliders, -S.halfX - 0.5, -2, 0, 1, 30, S.halfZ * 2 + 2);
    registerColliderInto(stationColliders, S.halfX + 0.5, -2, 0, 1, 30, S.halfZ * 2 + 2);

    decorBox(0, 0.004, (S.plazaZ0 + S.plazaZ1) / 2, S.plazaHalfX * 2, 0.02, S.plazaZ1 - S.plazaZ0, pavingMat, 0, false);
    solidBox(0, 0, S.plazaZ0 + 0.2, S.plazaHalfX * 2, 0.3, 0.9, curbMat);
    decorBox(0, 0.006, 28, 7, 0.02, 26, dirtMat, 0, false);

    for (let x = -S.plazaHalfX + 3; x < S.plazaHalfX; x += 3)
        decorBox(x, 0.026, (S.plazaZ0 + S.plazaZ1) / 2 + 0.5, 0.05, 0.01, S.plazaZ1 - S.plazaZ0 - 1, curbMat, 0, false);

    const TRACK_X0 = -140,
        TRACK_X1 = 170;
    for (const tz of [S.trackS, S.trackN]) {
        decorBox((TRACK_X0 + TRACK_X1) / 2, 0.0, tz, TRACK_X1 - TRACK_X0, 0.18, 3.6, ballastMat, 0, false);
        for (const side of [-1, 1])
            decorBox(
                (TRACK_X0 + TRACK_X1) / 2,
                0.36,
                tz + side * 0.72,
                TRACK_X1 - TRACK_X0,
                0.14,
                0.12,
                railMat,
                0,
                false
            );
        for (let x = TRACK_X0 + 0.5; x < TRACK_X1; x += 1.1)
            decorBox(x, 0.18, tz, 0.3, 0.12, 2.5, sleeperMat, 0, false);
    }

    decorBox(
        (TRACK_X0 + TRACK_X1) / 2,
        0.003,
        (S.trackS + S.trackN) / 2,
        TRACK_X1 - TRACK_X0,
        0.02,
        14,
        mat(0x7a6a66),
        0,
        false
    );

    {
        const px = -S.halfX - 3,
            zc = (S.trackS + S.trackN) / 2,
            halfW = 6.2,
            H = 7.2;

        solidBox(px, 0, zc - halfW - 1.2, 2.4, H + 3, 2.4, concreteMat);
        solidBox(px, 0, zc + halfW + 1.2, 2.4, H + 3, 2.4, concreteMat);
        const arch = new THREE.Mesh(
            new THREE.CylinderGeometry(halfW + 1.2, halfW + 1.2, 2.4, 20, 1, false, 0, Math.PI),
            concreteMat
        );
        arch.rotation.z = Math.PI / 2;
        arch.rotation.y = Math.PI / 2;
        arch.position.set(px, H - 1.2, zc);
        shotBlocker(arch);
        decorBox(px, H + 1.5, zc, 2.4, 4, halfW * 2 + 4.8, concreteMat);

        decorBox(px - 30, 0, zc, 0.2, H + 2, halfW * 2, mat(0x0a0808), 0, false);
        for (const e of [-1, 1]) decorBox(px - 15, 0, zc + e * halfW, 30, H + 1, 0.3, mat(0x2a2224), 0, false);
        decorBox(px - 15, H + 1, zc, 30, 0.3, halfW * 2, mat(0x2a2224), 0, false);

        const hillMat = mat(0x8e6a68),
            hx = px - 41.3,
            hw = halfW + 2.4;
        for (const e of [-1, 1]) {
            const hill = new THREE.Mesh(new THREE.BoxGeometry(80, 16, 17 - hw), hillMat);
            hill.position.set(hx, 7, zc + e * (hw + (17 - hw) / 2));
            stationDecorGroup.add(hill);
        }
        const hillTop = new THREE.Mesh(new THREE.BoxGeometry(80, 16 - (H + 3.5), hw * 2), hillMat);
        hillTop.position.set(hx, (H + 3.5 + 15) / 2, zc);
        stationDecorGroup.add(hillTop);
        for (let k = 0; k < 7; k++) pine(px - 6 - rng() * 30, zc + (rng() - 0.5) * 26, 8 + rng() * 5);
    }

    {
        const x0 = -27,
            x1 = -15,
            z0 = -5,
            z1 = 11,
            H = 5.2,
            T = 0.35;
        decorBox((x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0 - 0.4, 0.02, z1 - z0 - 0.4, mat(0x6e5446), 0, false);
        wallWithHoles(false, x1 - T / 2, z0, z1, 0, H, T, redWall, [
            { a: -2, b: 2, y0: 0, y1: 3.8 },
            { a: 5, b: 9, y0: 0, y1: 3.8 },
        ]);
        wallWithHoles(false, x0 + T / 2, z0, z1, 0, H, T, redWall, [{ a: 2, b: 4, y0: 1.2, y1: 2.4 }]);
        wallWithHoles(true, z0 + T / 2, x0, x1, 0, H, T, redWall2, [{ a: -22.5, b: -19.5, y0: 0, y1: 2.6 }]);
        wallWithHoles(true, z1 - T / 2, x0, x1, 0, H, T, redWall2, []);
        gableRoof(x0, x1, z0, z1, H, 8.2, false, roofBrown, 0.7);

        for (const [a, b] of [
            [-2, 2],
            [5, 9],
        ]) {
            for (const e of [-1, 1]) {
                const hz = (e < 0 ? a : b) + e * 0.08;
                decorBox(x1 + 1.0, 0, hz, 2.0, 3.7, 0.12, doorGreen);
                for (const r of [-1, 1]) {
                    const bar = decorBox(x1 + 1.0, 1.85 - 0.06, hz + e * 0.08, 2.3, 0.12, 0.04, trimMat, 0, false);
                    bar.rotation.z = r * 1.07;
                }
            }
            decorBox(x1 + 0.06, 3.8, (a + b) / 2, 0.2, 0.25, b - a + 0.4, trimMat);
        }

        decorBox(x1 + 1.4, 4.1, (z0 + z1) / 2, 2.8, 0.18, z1 - z0 + 0.6, roofBrown);
        for (const z of [z0 + 0.3, 3.5, z1 - 0.3]) solidBox(x1 + 2.6, 0, z, 0.25, 4.1, 0.25, trimMat);

        crateStack(-24.5, -2.5, 2);
        crateStack(-24.5, 7.5, 1);
        crateStack(-20.5, 2.8, 2);
        barrel(-17.5, -3.5, barrelOrange);
        barrel(-18.3, -4.1, barrelGrey);
        solidBox(-26.2, 0, 3, 1.0, 2.4, 5, trimMat);
    }

    {
        const x0 = -27,
            x1 = -19,
            z0 = 12.5,
            z1 = 18.5,
            H = 3.6;
        solidBox((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, H, z1 - z0, redWall2);
        const roof = new THREE.Mesh(boxGeo(x1 - x0 + 1, 0.2, z1 - z0 + 1.2), roofBrown);
        roof.position.set((x0 + x1) / 2, H + 0.5, (z0 + z1) / 2);
        roof.rotation.x = -0.16;
        shotBlocker(roof);
        decorBox(x1 + 0.05, 0, 15.5, 0.1, 2.3, 1.4, doorGreen, 0, false);
    }

    {
        const x0 = 13,
            x1 = 23,
            z0 = -7,
            z1 = 2,
            H1 = 3.2,
            H = 6.4,
            T = 0.35;
        const floorY = H1;

        wallWithHoles(false, x0 + T / 2, z0, z1, 0, H1, T, redWall, [
            { a: -3.2, b: -1.6, y0: 0, y1: 2.4 },
            { a: 0, b: 1.4, y0: 1.0, y1: 2.2 },
        ]);
        wallWithHoles(false, x1 - T / 2, z0, z1, 0, H1, T, redWall, [{ a: -2, b: -0.5, y0: 0, y1: 2.3 }]);
        wallWithHoles(true, z0 + T / 2, x0, x1, 0, H1, T, redWall2, [{ a: 15, b: 16.6, y0: 1.0, y1: 2.2 }]);
        wallWithHoles(true, z1 - T / 2, x0, x1, 0, H1, T, redWall2, [{ a: 19, b: 20.6, y0: 1.0, y1: 2.2 }]);

        wallWithHoles(false, x0 + T / 2, z0, z1, H1, H - H1, T, whiteWall, [
            { a: -5.5, b: -3.5, y0: H1 + 0.9, y1: H1 + 2.2 },
            { a: -1.5, b: 0.5, y0: H1 + 0.9, y1: H1 + 2.2 },
        ]);
        wallWithHoles(false, x1 - T / 2, z0, z1, H1, H - H1, T, whiteWall, [
            { a: -3, b: -1.6, y0: H1 + 1.0, y1: H1 + 2.1 },
        ]);
        wallWithHoles(true, z0 + T / 2, x0, x1, H1, H - H1, T, whiteWall, [
            { a: 17, b: 19, y0: H1 + 0.9, y1: H1 + 2.2 },
        ]);
        wallWithHoles(true, z1 - T / 2, x0, x1, H1, H - H1, T, whiteWall, [
            { a: 16, b: 18, y0: H1 + 1.0, y1: H1 + 2.1 },
        ]);

        const holeX0 = 15.2,
            holeX1 = 21.2,
            holeZ0 = z1 - T - 1.6;
        solidBox(
            (x0 + x1) / 2,
            floorY - 0.25,
            (z0 + T + holeZ0) / 2,
            x1 - x0 - T * 2,
            0.25,
            holeZ0 - (z0 + T),
            mat(0x8a6446)
        );
        solidBox(
            (x0 + T + holeX0) / 2,
            floorY - 0.25,
            (holeZ0 + z1 - T) / 2,
            holeX0 - x0 - T,
            0.25,
            z1 - T - holeZ0,
            mat(0x8a6446)
        );
        solidBox(
            (holeX1 + x1 - T) / 2,
            floorY - 0.25,
            (holeZ0 + z1 - T) / 2,
            x1 - T - holeX1,
            0.25,
            z1 - T - holeZ0,
            mat(0x8a6446)
        );
        stairs(holeX0 + 0.1, z1 - T - 0.8, 1, 0, 1.5, floorY, 11, trimMat);

        solidBox((holeX0 + holeX1) / 2, floorY, holeZ0 + 0.06, holeX1 - holeX0, 0.9, 0.1, trimMat);
        gableRoof(x0, x1, z0, z1, H, 8.6, true, roofDark, 0.7);

        for (const [z, y] of [
            [-4.5, H1 + 1.55],
            [-0.5, H1 + 1.55],
        ])
            decorBox(x0 - 0.04, y - 0.72, z, 0.08, 1.44, 2.2, windowFrame, 0, false).scale.set(1, 1, 1);
        decorBox(x0 - 0.9, 2.6, -2.4, 1.8, 0.15, 2.6, roofDark);

        crate(20.5, -5, 0, 1.2);
        crate(21.3, -3.7, 0, 0.9);
        solidBox(16.5, 0, -4.6, 1.8, 0.8, 1.0, trimMat);
    }
    {
        const x0 = 15,
            x1 = 25,
            z0 = 5,
            z1 = 13,
            H = 6.2;
        solidBox((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, 3.1, z1 - z0, redWall);
        solidBox((x0 + x1) / 2, 3.1, (z0 + z1) / 2, x1 - x0, H - 3.1, z1 - z0, whiteWall);
        gableRoof(x0, x1, z0, z1, H, 8.4, false, roofDark, 0.7);
        for (const z of [6.5, 9, 11.5])
            for (const y of [1.0, 4.0]) {
                decorBox(x0 - 0.05, y, z, 0.1, 1.3, 1.3, windowMat, 0, false);
                decorBox(x0 - 0.08, y - 0.08, z, 0.08, 1.46, 1.46, windowFrame, 0, false).scale.set(1, 1, 1);
            }
        decorBox(x0 - 1.2, 2.7, 9, 2.4, 0.15, 3.4, roofDark);
        for (const z of [7.5, 10.5]) solidBox(x0 - 2.2, 0, z, 0.22, 2.7, 0.22, trimMat);
    }

    {
        const planter = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, 0.7, 16), stoneMat);
        planter.position.set(0, 0.35, 3);
        shotBlocker(planter);
        registerColliderInto(stationColliders, 0, 0, 3, 3.6, 0.7, 3.6);
        decorBox(0, 0.7, 3, 3.4, 0.05, 3.4, mat(0x5a4636), 0, false).scale.set(1, 1, 1);
        pine(0, 3, 11);

        for (const [x, z, w, d] of [
            [-9, -2.5, 0.6, 5],
            [-9, 9.5, 0.6, 5],
            [9, -4, 0.6, 5],
            [8.5, 9, 5, 0.6],
        ]) {
            solidBox(x, 0, z, w, 1.1, d, stoneMat);
            for (const e of [-1, 1])
                solidBox(x + (w > d ? (e * w) / 2 : 0), 0, z + (d > w ? (e * d) / 2 : 0), 0.8, 1.45, 0.8, stoneDark);
        }

        const px0 = -8,
            px1 = 8,
            pz = S.plazaZ0 + 1.5;
        for (const x of [px0, 0, px1]) solidBox(x, 0, pz, 0.28, 3.4, 0.28, trimMat);
        decorBox(0, 3.4, pz, px1 - px0 + 1.6, 0.2, 3.0, roofBrown);
        solidBox(-4, 0, pz + 0.6, 2.4, 0.5, 0.6, trimMat);
        solidBox(4, 0, pz + 0.6, 2.4, 0.5, 0.6, trimMat);

        {
            const fx = 7.5,
                fz = -6.5;
            solidBox(fx, 0.25, fz, 1.2, 1.1, 2.0, forkYellow);
            decorBox(fx, 1.35, fz + 0.3, 1.1, 0.9, 0.9, darkMetal);
            decorBox(fx, 2.25, fz + 0.1, 1.2, 0.08, 1.5, darkMetal);
            for (const e of [-1, 1]) decorBox(fx + e * 0.5, 0.25, fz - 1.1, 0.12, 2.2, 0.12, darkMetal);
            for (const e of [-1, 1]) decorBox(fx + e * 0.3, 0.1, fz - 1.8, 0.16, 0.06, 1.2, darkMetal);
            for (const [dx, dz] of [
                [-0.62, -0.6],
                [0.62, -0.6],
                [-0.62, 0.6],
                [0.62, 0.6],
            ]) {
                const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10), darkMetal);
                w.rotation.z = Math.PI / 2;
                w.position.set(fx + dx, 0.3, fz + dz);
                stationDecorGroup.add(w);
            }
        }

        crateStack(-4.5, -5.5, 2);
        crateStack(12.5, 6.5, 1);
        crateStack(-11.5, 12.5, 2);
        crateStack(4.5, 12.0, 1);
        crate(-6.2, -4.2, 0, 1.0, 0.4);
        crate(10.8, -7.2, 0, 1.1, 0.2);
        crate(2.5, -7.5, 0, 0.9, 0.7);
        barrel(-2.5, 8.5, barrelOrange);
        barrel(-1.6, 9.1, barrelOrange);
        barrel(10.5, 2.5, barrelGrey);
        barrel(-13, -7.5, barrelOrange);
        barrel(14.5, 3.5, barrelOrange);
        crateStack(26, -6.5, 2);
        crateStack(-29, -7, 1);
    }

    {
        const poleTops = [];
        const pole = (x, z, h) => {
            const y = stationGroundAt(x, z);
            solidBox(x, y, z, 0.3, h, 0.3, poleMat);
            decorBox(x, y + h - 0.8, z, 0.18, 0.18, 2.6, poleMat);
            for (const e of [-1, 1]) decorBox(x, y + h - 0.66, z + e * 1.1, 0.12, 0.2, 0.12, mat(0xd8d0c8), 0, false);
            return { x, y: y + h - 0.6, z };
        };
        for (let x = -40; x <= 44; x += 14) poleTops.push(pole(x, -24.5, 9));

        const wire = (a, b, sag, dz) => {
            const N = 8;
            for (let i = 0; i < N; i++) {
                const t0 = i / N,
                    t1 = (i + 1) / N;
                const p0 = new THREE.Vector3(
                    a.x + (b.x - a.x) * t0,
                    a.y + (b.y - a.y) * t0 - sag * 4 * t0 * (1 - t0),
                    a.z + (b.z - a.z) * t0 + dz
                );
                const p1 = new THREE.Vector3(
                    a.x + (b.x - a.x) * t1,
                    a.y + (b.y - a.y) * t1 - sag * 4 * t1 * (1 - t1),
                    a.z + (b.z - a.z) * t1 + dz
                );
                const len = p0.distanceTo(p1);
                const m = new THREE.Mesh(boxGeo(0.05, 0.05, len), wireMat);
                m.position.copy(p0).add(p1).multiplyScalar(0.5);
                m.lookAt(p1);
                stationDecorGroup.add(m);
            }
        };
        for (let i = 0; i < poleTops.length - 1; i++)
            for (const dz of [-1.1, 1.1]) wire(poleTops[i], poleTops[i + 1], 0.8, dz);

        const c = pole(0.8, 6.5, 7.5);
        wire(c, { x: -15, y: 4.6, z: 11 }, 0.5, 0);
        wire(c, { x: 13, y: 5.8, z: -7 }, 0.5, 0);
        wire(c, { x: -15, y: 4.6, z: -5 }, 0.5, 0);
        wire(c, { x: 15, y: 5.6, z: 13 }, 0.5, 0);
        decorBox(
            0.8,
            stationGroundAt(0.8, 6.5) + 7.0,
            6.5,
            0.5,
            0.3,
            0.5,
            mat(0xffe6a8, { emissive: 0xffb35a, emissiveIntensity: 0.8 }),
            0,
            false
        );
    }

    {
        const keepOut = (x, z) => {
            if (Math.abs(z - (S.trackS + S.trackN) / 2) < 8.5) return true;
            if (Math.abs(x) < S.plazaHalfX + 2 && z > S.plazaZ0 - 2 && z < S.plazaZ1 + 1.5) return true;
            if (Math.abs(x) < 5.5 && z > S.plazaZ1 - 1) return true;
            for (const sp of allTeamSpawnPoints(STATION_TEAM_SPAWNS))
                if (Math.hypot(x - sp.x, z - sp.z) < 4) return true;
            if (x < -S.halfX - 2 && Math.abs(z - (S.trackS + S.trackN) / 2) < 14) return true;
            return false;
        };
        const placed = [];
        let tries = 0;
        while (placed.length < 230 && tries < 5000) {
            tries++;
            const x = (rng() * 2 - 1) * (S.halfX + 30),
                z = (rng() * 2 - 1) * (S.halfZ + 30);
            if (keepOut(x, z)) continue;
            const inside = Math.abs(x) < S.halfX && Math.abs(z) < S.halfZ;
            const minGap = inside ? 3.4 : 2.6;
            if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < minGap)) continue;
            placed.push({ x, z });
            pine(x, z, (inside ? 7 : 9) + rng() * 6);
        }

        for (const [x, z, s] of [
            [-36, 18, 1.6],
            [-30, 26, 1.3],
            [34, 20, 1.5],
            [28, 27, 1.2],
            [-40, -4, 1.4],
            [40, -3, 1.4],
            [-12, 26, 1.2],
            [12, 25, 1.3],
        ]) {
            const y = stationGroundAt(x, z);
            const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), stoneDark);
            r.position.set(x, y + s * 0.5, z);
            r.rotation.set(rng(), rng() * 3, rng());
            shotBlocker(r);
            registerColliderInto(stationColliders, x, y - 0.3, z, s * 1.4, s * 1.3, s * 1.4);
        }
    }

    const trainMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, flatShading: true });
    function colorGeometry(parts) {
        const pos = [],
            nor = [],
            col = [];
        const m4 = new THREE.Matrix4(),
            q = new THREE.Quaternion(),
            e = new THREE.Euler(),
            one = new THREE.Vector3(1, 1, 1),
            cc = new THREE.Color();
        for (const p of parts) {
            const g = p.g.index ? p.g.toNonIndexed() : p.g.clone();
            e.set(p.rx || 0, p.ry || 0, p.rz || 0);
            q.setFromEuler(e);
            m4.compose(new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0), q, one);
            g.applyMatrix4(m4);
            const pa = g.attributes.position.array,
                na = g.attributes.normal.array;
            for (let i = 0; i < pa.length; i++) {
                pos.push(pa[i]);
                nor.push(na[i]);
            }
            cc.setHex(p.c);
            for (let i = 0; i < pa.length / 3; i++) col.push(cc.r, cc.g, cc.b);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.computeBoundingSphere();
        return g;
    }
    const shade = (hex, k) => {
        const c = new THREE.Color(hex);
        c.multiplyScalar(k);
        return c.getHex();
    };
    const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const DARK = 0x2e2828,
        WHEEL = 0x3a3434;

    function runningGear(parts, L) {
        parts.push({ g: BOX(L - 0.4, 0.42, 2.6), c: DARK, y: 1.05 });
        for (const bx of [-(L / 2 - 2.3), L / 2 - 2.3]) {
            parts.push({ g: BOX(2.8, 0.45, 2.1), c: DARK, x: bx, y: 0.6 });
            for (const ax of [-0.9, 0.9])
                for (const wz of [-0.72, 0.72]) {
                    parts.push({
                        g: new THREE.CylinderGeometry(0.45, 0.45, 0.16, 12),
                        c: WHEEL,
                        x: bx + ax,
                        y: 0.45,
                        z: wz,
                        rx: Math.PI / 2,
                    });
                }
        }
        for (const ex of [-1, 1]) parts.push({ g: BOX(0.6, 0.3, 0.45), c: DARK, x: ex * (L / 2 + 0.2), y: 1.05 });
    }
    function boxcarGeo(L, color) {
        const parts = [];
        runningGear(parts, L);
        parts.push({ g: BOX(L, 2.9, 3.0), c: color, y: 2.7 });
        for (let x = -L / 2 + 0.55; x < L / 2 - 0.3; x += 1.1)
            parts.push({ g: BOX(0.12, 2.8, 3.1), c: shade(color, 0.86), x, y: 2.7 });
        parts.push({ g: BOX(3.0, 2.55, 3.12), c: shade(color, 0.72), y: 2.55 });
        parts.push({ g: BOX(3.3, 0.14, 3.2), c: DARK, y: 3.9 });
        parts.push({ g: BOX(L + 0.1, 0.22, 3.15), c: shade(color, 0.62), y: 4.26 });
        parts.push({ g: BOX(0.7, 0.16, 3.2), c: DARK, x: -L / 2 + 0.8, y: 4.45 });
        return colorGeometry(parts);
    }
    function tankGeo(L, color) {
        const parts = [];
        runningGear(parts, L);
        parts.push({ g: BOX(L, 0.08, 3.0), c: DARK, y: 1.32 });
        parts.push({ g: new THREE.CylinderGeometry(1.4, 1.4, L - 0.6, 16), c: color, y: 2.8, rz: Math.PI / 2 });
        for (const bx of [-L / 4, L / 4])
            parts.push({
                g: new THREE.CylinderGeometry(1.44, 1.44, 0.14, 16),
                c: shade(color, 0.7),
                x: bx,
                y: 2.8,
                rz: Math.PI / 2,
            });
        parts.push({ g: new THREE.CylinderGeometry(0.55, 0.6, 0.6, 12), c: shade(color, 0.85), y: 4.4 });
        return colorGeometry(parts);
    }

    function locoGeo(L) {
        const parts = [],
            body = 0x2c2a30,
            band = 0xa83a30;
        runningGear(parts, L);
        parts.push({ g: BOX(L, 0.4, 3.08), c: band, y: 1.5 });
        parts.push({ g: BOX(L - 6, 2.4, 2.4), c: body, x: -2.6, y: 2.9 });
        parts.push({ g: BOX(4.4, 3.2, 3.0), c: body, x: L / 2 - 4.0, y: 3.3 });
        parts.push({ g: BOX(4.6, 0.25, 3.2), c: shade(body, 0.8), x: L / 2 - 4.0, y: 5.0 });
        parts.push({ g: BOX(1.6, 1.8, 2.6), c: body, x: L / 2 - 1.0, y: 2.6 });
        parts.push({ g: BOX(2.0, 0.9, 3.06), c: 0x3a3440, x: L / 2 - 4.0, y: 3.8 });
        parts.push({ g: BOX(0.1, 0.9, 2.3), c: 0x3a3440, x: L / 2 - 1.78, y: 3.9 });
        for (let x = -L / 2 + 1.5; x < L / 2 - 7; x += 1.4)
            parts.push({ g: BOX(0.5, 1.6, 2.46), c: shade(body, 1.35), x, y: 2.9 });
        parts.push({ g: new THREE.CylinderGeometry(0.28, 0.32, 0.9, 10), c: shade(body, 0.8), x: -L / 2 + 3, y: 4.5 });
        return colorGeometry(parts);
    }
    const CAR_COLORS = { red: 0xb5463c, green: 0x6a8d4f, blue: 0x8196a8, black: 0x2f2d31, grey: 0x9a9296 };
    const RAIL_TOP = 0.5;

    const PARKED = [
        ['box', 13, 'red', -30],
        ['box', 13, 'green', -15.5],
        ['tank', 12, 'black', 0],
        ['box', 13, 'blue', 13.7],
        ['box', 13, 'red', 29.7],
        ['box', 13, 'grey', -44.5],
    ];
    for (const [type, L, color, x] of PARKED) {
        const g = type === 'tank' ? tankGeo(L, CAR_COLORS[color]) : boxcarGeo(L, CAR_COLORS[color]);
        const m = new THREE.Mesh(g, trainMat);
        m.position.set(x, RAIL_TOP, S.trackN);
        m.castShadow = true;
        m.receiveShadow = true;
        duelStationGroup.add(m);
        registerColliderInto(stationColliders, x, 0, S.trackN, L + 0.8, 5.0, 3.1);
    }
    mergeTouchingColliders(stationColliders);

    const CONSIST = [
        ['loco', 16],
        ['box', 13, 'red'],
        ['box', 13, 'green'],
        ['tank', 12, 'black'],
        ['box', 13, 'blue'],
    ];
    const GAP = 1.0;
    let off = 0;
    for (const [type, L, color] of CONSIST) {
        const g =
            type === 'loco'
                ? locoGeo(L)
                : type === 'tank'
                  ? tankGeo(L, CAR_COLORS[color])
                  : boxcarGeo(L, CAR_COLORS[color]);
        const m = new THREE.Mesh(g, trainMat);
        m.userData.noMerge = true;
        m.castShadow = true;
        m.receiveShadow = true;
        m.position.set(3000, RAIL_TOP, S.trackS);
        duelStationGroup.add(m);
        if (type === 'loco') {
            const lamp = new THREE.Mesh(
                new THREE.BoxGeometry(0.08, 0.35, 0.8),
                new THREE.MeshBasicMaterial({ color: 0xffe9b0 })
            );
            lamp.position.set(L / 2 - 0.16, 2.3, 0);
            lamp.raycast = () => {};
            m.add(lamp);
        }
        const col = { minX: 3000, maxX: 3000, minY: 0, maxY: 5.2, minZ: S.trackS - 1.55, maxZ: S.trackS + 1.55 };
        stationColliders.push(col);
        stationTrain.cars.push({ mesh: m, L, offsetFromHead: off + L / 2, collider: col });
        off += L + GAP;
    }
    stationTrain.length = off - GAP;

    for (const x of [-S.plazaHalfX - 1.2, S.plazaHalfX + 1.2]) {
        solidBox(x, 0, S.plazaZ0 + 0.4, 0.2, 3.6, 0.2, mat(0xe8e2dc));
        for (const r of [-1, 1]) {
            const bar = decorBox(x, 3.0, S.plazaZ0 + 0.3, 0.06, 0.25, 1.7, mat(0xf2ece6), 0, false);
            bar.rotation.x = r * 0.7;
            decorBox(x, 3.05, S.plazaZ0 + 0.26, 0.07, 0.12, 1.6, mat(0xb03030), 0, false).rotation.x = r * 0.7;
        }
        decorBox(x, 2.2, S.plazaZ0 + 0.4, 0.9, 0.3, 0.3, darkMetal, 0, false);
        for (const e of [-1, 1]) {
            const lamp = new THREE.Mesh(
                new THREE.SphereGeometry(0.17, 10, 8),
                new THREE.MeshBasicMaterial({ color: 0x3a1010 })
            );
            lamp.position.set(x + e * 0.34, 2.2, S.plazaZ0 + 0.58);
            lamp.userData.noMerge = true;
            lamp.raycast = () => {};
            stationDecorGroup.add(lamp);
            stationTrain.lamps.push(lamp);
        }
    }

    {
        const sunDir = new THREE.Vector3(
            STATION_SUN_OFFSET.x,
            STATION_SUN_OFFSET.y * 0.35,
            STATION_SUN_OFFSET.z
        ).normalize();
        const sky = new THREE.SphereGeometry(430, 40, 20);
        const p = sky.attributes.position,
            cols = new Float32Array(p.count * 3);
        const cHaze = new THREE.Color(0xc98a7c),
            cHor = new THREE.Color(0xf6ab72),
            cMid = new THREE.Color(0xe8948a),
            cTop = new THREE.Color(0x7e6c9c),
            cGlow = new THREE.Color(0xffdca6);
        const c = new THREE.Color(),
            v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).normalize();
            const y = v.y;
            if (y < 0) c.copy(cHor).lerp(cHaze, Math.min(1, -y * 4));
            else if (y < 0.3) c.copy(cHor).lerp(cMid, y / 0.3);
            else c.copy(cMid).lerp(cTop, Math.min(1, (y - 0.3) / 0.55));
            c.lerp(cGlow, Math.pow(Math.max(0, v.dot(sunDir)), 8) * 0.85);
            cols[i * 3] = c.r;
            cols[i * 3 + 1] = c.g;
            cols[i * 3 + 2] = c.b;
        }
        sky.setAttribute('color', new THREE.BufferAttribute(cols, 3));
        const skyMesh = new THREE.Mesh(
            sky,
            new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })
        );
        skyMesh.renderOrder = -10;
        skyMesh.frustumCulled = false;
        skyMesh.userData.noMerge = true;
        skyMesh.raycast = () => {};
        stationDecorGroup.add(skyMesh);

        const cv = document.createElement('canvas');
        cv.width = cv.height = 128;
        const g2 = cv.getContext('2d');
        fillAdditiveCanvasBlack(g2, 128, 128);
        const grd = g2.createRadialGradient(64, 64, 0, 64, 64, 64);
        grd.addColorStop(0, 'rgba(255,248,225,1)');
        grd.addColorStop(0.22, 'rgba(255,236,190,1)');
        grd.addColorStop(0.3, 'rgba(255,200,140,0.55)');
        grd.addColorStop(1, 'rgba(255,170,110,0)');
        g2.fillStyle = grd;
        g2.fillRect(0, 0, 128, 128);
        const sunSprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: new THREE.CanvasTexture(cv),
                fog: false,
                depthWrite: false,
                transparent: true,
                blending: THREE.AdditiveBlending,
            })
        );
        sunSprite.scale.set(90, 90, 1);
        sunSprite.position.copy(sunDir).multiplyScalar(400);
        sunSprite.renderOrder = -9;
        sunSprite.raycast = () => {};
        stationDecorGroup.add(sunSprite);
    }
    stationTrain.built = true;
}
