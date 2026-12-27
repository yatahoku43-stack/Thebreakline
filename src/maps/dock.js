const DOCK = {
    halfX: 62,
    halfZ: 50,
    waterY: -1.8,
};
const DOCK_TEAM_SPAWNS = {
    A: [
        { x: -29, z: -42 },
        { x: -24, z: -42 },
    ],
    B: [
        { x: 29, z: 42 },
        { x: 24, z: 42 },
    ],

    C: [
        { x: 51, z: -32 },
        { x: 51, z: -27 },
    ],

    tri: {
        A: [
            { x: -59, z: -47 },
            { x: -55, z: -47 },
        ],
        B: [
            { x: 58, z: -47 },
            { x: 58, z: -43 },
        ],
        C: [
            { x: -2, z: 46 },
            { x: 2, z: 46 },
        ],
    },
};
const duelDockGroup = new THREE.Group();
duelDockGroup.visible = false;
scene.add(duelDockGroup);
const dockDecorGroup = new THREE.Group();
duelDockGroup.add(dockDecorGroup);
const dockColliders = [];
{
    const D = DOCK;

    const rng = (() => {
        let s = 20260928;
        return () => {
            s = (s * 1103515245 + 12345) % 2147483648;
            return s / 2147483648;
        };
    })();
    const pick = (arr) => arr[Math.floor(rng() * arr.length)];

    const ribTex = (() => {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 4;
        const g = c.getContext('2d');
        const grd = g.createLinearGradient(0, 0, 64, 0);
        grd.addColorStop(0, '#d2d2d2');
        grd.addColorStop(0.18, '#ffffff');
        grd.addColorStop(0.62, '#ffffff');
        grd.addColorStop(0.72, '#c4c4c4');
        grd.addColorStop(0.86, '#e2e2e2');
        grd.addColorStop(1, '#d2d2d2');
        g.fillStyle = grd;
        g.fillRect(0, 0, 64, 4);
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        return t;
    })();
    const mat = (color, opt) =>
        new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, flatShading: true }, opt || {}));
    const ribMat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, map: ribTex });
    const concreteMat = mat(0x747a82),
        quayMat = mat(0x60666e),
        asphaltMat = mat(0x50555d),
        innerFloorMat = mat(0xb9bec4);
    const yellowLine = mat(0xf2c230, { roughness: 0.6 }),
        whiteLine = mat(0xf2f4f6, { roughness: 0.6 });
    const whiteWall = ribMat(0xf1f3f5),
        frameMat = mat(0x6d757e, { roughness: 0.7 }),
        roofMat = ribMat(0x98a0a8);
    const glassMat = mat(0x3d5566, { roughness: 0.3 });
    const greyBldg = mat(0xb4bac1),
        greyTrim = mat(0x8a929b);
    const pinkWall = ribMat(0xe9959b),
        pinkRoof = ribMat(0x8f979f);
    const crateMat = mat(0xc9a77c),
        crateStrap = mat(0x2a2c30, { roughness: 0.5 }),
        palletMat = mat(0xa7835a);
    const barrelRed = mat(0xd23a32, { roughness: 0.55 }),
        barrelGreen = mat(0x3f8f4a, { roughness: 0.55 }),
        barrelWhite = mat(0xf4f4f4, { roughness: 0.55 });
    const coneMat = mat(0xf57c1f, { roughness: 0.6 });
    const craneRed = mat(0xc7372f, { roughness: 0.6 }),
        craneYellow = mat(0xf2b705, { roughness: 0.6 }),
        craneWhite = mat(0xf2f2f2, { roughness: 0.6 });
    const steelDark = mat(0x3a3f46, { roughness: 0.6 }),
        fenceMat = mat(0x7b838c, { roughness: 0.6 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x3b86c6, roughness: 0.35, metalness: 0.05 });
    const islandGreen = mat(0x7fb069),
        islandGrey = mat(0x9aa3a8);

    const CONTAINER_COLORS = [0xc8342f, 0xf2c230, 0x3f6fd1, 0x9b59d0, 0xf08fc0, 0x4caf5a, 0x7ec8e8, 0xf08a2e];
    const containerMats = CONTAINER_COLORS.map((c) => ribMat(c));
    const lockBarMat = mat(0x5a5f66, { roughness: 0.5 });

    const geoCache = new Map();

    function ribBoxGeo(w, h, d, period) {
        const key = 'r' + w.toFixed(3) + ',' + h.toFixed(3) + ',' + d.toFixed(3) + ',' + period;
        let g = geoCache.get(key);
        if (g) return g;
        g = new THREE.BoxGeometry(w, h, d);
        const uv = g.attributes.uv;

        const spans = [d, d, w, w, w, w];
        for (let f = 0; f < 6; f++)
            for (let k = 0; k < 4; k++) {
                const i = f * 4 + k;
                uv.setX(i, (uv.getX(i) * spans[f]) / period);
            }
        uv.needsUpdate = true;
        geoCache.set(key, g);
        return g;
    }
    function boxGeo(w, h, d) {
        const key = w.toFixed(3) + ',' + h.toFixed(3) + ',' + d.toFixed(3);
        let g = geoCache.get(key);
        if (!g) {
            g = new THREE.BoxGeometry(w, h, d);
            geoCache.set(key, g);
        }
        return g;
    }
    const isRib = (m) => m && m.map === ribTex;

    function solidBox(x, y0, z, w, h, d, material, period) {
        const geo = isRib(material) ? ribBoxGeo(w, h, d, period || 0.6) : boxGeo(w, h, d);
        const m = new THREE.Mesh(geo, material);
        m.position.set(x, y0 + h / 2, z);
        m.castShadow = true;
        m.receiveShadow = true;
        duelDockGroup.add(m);
        registerColliderInto(dockColliders, x, y0, z, w, h, d);
        return m;
    }

    function decorBox(x, y0, z, w, h, d, material, rotY, shadow) {
        const geo = isRib(material) ? ribBoxGeo(w, h, d, 0.6) : boxGeo(w, h, d);
        const m = new THREE.Mesh(geo, material);
        m.position.set(x, y0 + h / 2, z);
        if (rotY) m.rotation.y = rotY;
        m.castShadow = shadow !== false;
        m.receiveShadow = true;
        dockDecorGroup.add(m);
        return m;
    }

    function shotBlocker(mesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        duelDockGroup.add(mesh);
        return mesh;
    }

    function sym(fn) {
        fn(1);
        fn(-1);
    }

    function wallX(z, x0, x1, y0, h, material, T) {
        const a = Math.min(x0, x1),
            b = Math.max(x0, x1);
        if (b - a < 0.01) return;
        solidBox((a + b) / 2, y0, z, b - a, h, T || 0.4, material);
    }
    function wallZ(x, z0, z1, y0, h, material, T) {
        const a = Math.min(z0, z1),
            b = Math.max(z0, z1);
        if (b - a < 0.01) return;
        solidBox(x, y0, (a + b) / 2, T || 0.4, h, b - a, material);
    }

    function stairs(x0, z0, dx, dz, width, rise, steps, material) {
        const run = 0.5,
            hStep = rise / steps;
        for (let k = 1; k <= steps; k++) {
            const t = (k - 0.5) * run;
            const x = x0 + dx * t,
                z = z0 + dz * t;
            if (dx !== 0) solidBox(x, 0, z, run, hStep * k, width, material || steelDark);
            else solidBox(x, 0, z, width, hStep * k, run, material || steelDark);
        }
        return steps * run;
    }

    solidBox(0, -4, 0, D.halfX * 2, 4, D.halfZ * 2, concreteMat);

    for (const s of [-1, 1]) {
        decorBox(0, 0.004, s * (D.halfZ - 0.6), D.halfX * 2, 0.02, 1.2, quayMat, 0, false);
        decorBox(s * (D.halfX - 0.6), 0.004, 0, 1.2, 0.02, D.halfZ * 2 - 2.4, quayMat, 0, false);
    }
    const bollardGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.7, 8);
    for (let x = -D.halfX + 6; x <= D.halfX - 6; x += 10)
        for (const s of [-1, 1]) {
            const b = new THREE.Mesh(bollardGeo, steelDark);
            b.position.set(x, 0.35, s * (D.halfZ - 0.7));
            b.castShadow = true;
            dockDecorGroup.add(b);
        }

    registerColliderInto(dockColliders, 0, -1, -D.halfZ - 0.5, D.halfX * 2 + 2, 13, 1);
    registerColliderInto(dockColliders, 0, -1, D.halfZ + 0.5, D.halfX * 2 + 2, 13, 1);
    registerColliderInto(dockColliders, -D.halfX - 0.5, -1, 0, 1, 13, D.halfZ * 2 + 2);
    registerColliderInto(dockColliders, D.halfX + 0.5, -1, 0, 1, 13, D.halfZ * 2 + 2);

    for (const s of [-1, 1]) {
        decorBox(0, 0.9, s * (D.halfZ - 0.25), D.halfX * 2 - 0.5, 0.08, 0.08, fenceMat, 0, false);
        decorBox(s * (D.halfX - 0.25), 0.9, 0, 0.08, 0.08, D.halfZ * 2 - 0.5, fenceMat, 0, false);
        for (let x = -D.halfX + 1; x <= D.halfX - 1; x += 3)
            decorBox(x, 0, s * (D.halfZ - 0.25), 0.08, 0.95, 0.08, fenceMat, 0, false);
        for (let z = -D.halfZ + 1; z <= D.halfZ - 1; z += 3)
            decorBox(s * (D.halfX - 0.25), 0, z, 0.08, 0.95, 0.08, fenceMat, 0, false);
    }

    {
        const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), waterMat);
        water.rotation.x = -Math.PI / 2;
        water.position.y = D.waterY;
        water.receiveShadow = true;
        water.userData.noMerge = true;
        dockDecorGroup.add(water);
        const hill = (x, z, r, h, rot) => {
            const g = new THREE.ConeGeometry(r, h, 7);
            const m = new THREE.Mesh(g, rng() < 0.75 ? islandGreen : islandGrey);
            m.position.set(x, D.waterY + h / 2 - 1, z);
            m.rotation.y = rot;
            m.scale.set(1, 1, 0.6 + rng() * 0.5);
            m.userData.farScenery = true;
            dockDecorGroup.add(m);
        };
        for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2 + rng() * 0.3;
            const dist = 190 + rng() * 90;
            const n = 2 + Math.floor(rng() * 3);
            for (let k = 0; k < n; k++) {
                hill(
                    Math.cos(a) * dist + (rng() - 0.5) * 40,
                    Math.sin(a) * dist + (rng() - 0.5) * 40,
                    25 + rng() * 35,
                    14 + rng() * 26,
                    rng() * 6
                );
            }
        }
    }

    decorBox(0, 0.006, 0, 100, 0.02, 34, asphaltMat, 0, false);
    decorBox(0, 0.006, 0, 30, 0.02, 86, asphaltMat, 0, false);
    sym((s) => {
        for (let k = 0; k < 9; k++) {
            const x = s * (-40 + k * 3.2);
            decorBox(x, 0.03, s * -14.5, 0.14, 0.02, 4.6, yellowLine, 0, false);
        }
        decorBox(s * -27.2, 0.03, s * -16.8, 26, 0.02, 0.14, yellowLine, 0, false);

        for (let k = 0; k < 8; k++) decorBox(0, 0.03, s * (-18 - k * 4), 0.18, 0.02, 2.2, whiteLine, 0, false);
        for (let k = 0; k < 7; k++) decorBox(s * (-16 - k * 4), 0.03, 0, 2.2, 0.02, 0.18, whiteLine, 0, false);

        decorBox(s * -30, 0.03, s * 16.5, 26, 0.02, 0.16, whiteLine, 0, false);
    });

    {
        const HX = 12,
            HZ = 8,
            WH = 6.5,
            RIDGE = 10,
            T = 0.4;
        decorBox(0, 0.02, 0, HX * 2 - 0.4, 0.02, HZ * 2 - 0.4, innerFloorMat, 0, false);
        sym((s) => {
            wallX(s * (-HZ + T / 2), s * -HX, s * -8, 0, WH, whiteWall);
            wallX(s * (-HZ + T / 2), s * -8, s * -2, 5, WH - 5, whiteWall);
            wallX(s * (-HZ + T / 2), s * -2, s * HX, 0, WH, whiteWall);

            wallZ(s * (HX - T / 2), s * -HZ, s * -2, 0, WH, whiteWall);
            wallZ(s * (HX - T / 2), s * -2, s * 2, 2.8, WH - 2.8, whiteWall);
            wallZ(s * (HX - T / 2), s * 2, s * HZ, 0, WH, whiteWall);

            decorBox(s * -8.1, 0, s * (-HZ - 0.05), 0.3, 5.2, 0.5, frameMat);
            decorBox(s * -1.9, 0, s * (-HZ - 0.05), 0.3, 5.2, 0.5, frameMat);
            decorBox(s * -5, 5, s * (-HZ - 0.05), 6.5, 0.3, 0.5, frameMat);

            for (const x of [-HX, -4, 4, HX]) decorBox(s * x, 0, s * (-HZ - 0.05), 0.35, WH, 0.5, frameMat);

            decorBox(s * 5.5, 4.2, s * (-HZ - 0.03), 8, 1.6, 0.1, glassMat, 0, false);
            decorBox(s * 5.5, 4.1, s * (-HZ - 0.08), 8.3, 0.18, 0.12, frameMat, 0, false);
            decorBox(s * 5.5, 5.8, s * (-HZ - 0.08), 8.3, 0.18, 0.12, frameMat, 0, false);
            for (const x of [1.5, 5.5, 9.5])
                decorBox(s * x, 4.1, s * (-HZ - 0.08), 0.16, 1.88, 0.12, frameMat, 0, false);
            for (const x of [3.5, 7.5])
                for (const r of [-1, 1]) {
                    const brace = decorBox(s * x, 4.2, s * (-HZ - 0.09), 4.3, 0.12, 0.08, frameMat, 0, false);
                    brace.rotation.z = r * Math.atan2(1.6, 4);
                }

            {
                const run = HZ + 0.6,
                    drop = ((RIDGE - WH) * run) / HZ;
                const len = Math.hypot(run, drop);
                const roof = new THREE.Mesh(ribBoxGeo(HX * 2 + 1.2, 0.25, len, 0.9), roofMat);
                roof.position.set(0, RIDGE - drop / 2 + 0.12, (s * -run) / 2);
                roof.rotation.x = s * -Math.atan2(RIDGE - WH, HZ);
                roof.rotation.y = 0;
                shotBlocker(roof);
            }

            {
                const sh = new THREE.Shape();
                sh.moveTo(-HZ, 0);
                sh.lineTo(HZ, 0);
                sh.lineTo(0, RIDGE - WH);
                sh.lineTo(-HZ, 0);
                const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false });
                g.rotateY(Math.PI / 2);
                const m = new THREE.Mesh(g, mat(0xeef0f2));
                m.position.set(s * (HX - T / 2) - T / 2, WH, 0);
                shotBlocker(m);
            }

            {
                const MY = 3.2,
                    x0 = 6.5;
                solidBox((s * (x0 + HX - T)) / 2, MY - 0.3, 0, HX - T - x0, 0.3, HZ * 2 - T * 2, greyBldg);

                for (const z of [-4, 4]) decorBox(s * (x0 + 0.2), 0, z, 0.25, MY - 0.3, 0.25, frameMat);

                const zc = s * (-HZ + T + 0.95);
                stairs(s * (x0 - 11 * 0.5), zc, s, 0, 1.8, MY, 11, steelDark);

                wallZ(s * (x0 + 0.1), s * (-HZ + T + 2.0), s * (HZ - T), MY, 1.0, greyTrim, 0.2);

                solidBox(s * 10.2, MY, s * 5.0, 1.3, 1.3, 1.3, crateMat);
                solidBox(s * 10.4, MY, s * -2.2, 1.3, 1.3, 1.3, crateMat);
            }

            crateStack(s * -3.5, s * 3.2, 2);
            crateStack(s * 1.5, s * -2.5, 1);
            crateStack(s * -8.5, s * -2.5, 3);
            barrel(s * 3.8, s * 4.6, barrelRed);
            barrel(s * 4.7, s * 4.1, barrelGreen);
        });

        decorBox(0, RIDGE - 0.05, 0, HX * 2 + 1.3, 0.3, 0.5, frameMat);
    }

    sym((s) => {
        const x0 = 12,
            x1 = 21,
            z0 = -8,
            z1 = -1,
            H = 4;
        solidBox((s * (x0 + x1)) / 2, 0, (s * (z0 + z1)) / 2, x1 - x0, H, z1 - z0, greyBldg);
        decorBox((s * (x0 + x1)) / 2, H - 0.3, s * (z0 - 0.02), x1 - x0 + 0.1, 0.3, 0.1, greyTrim, 0, false);

        for (const x of [14, 17.5]) decorBox(s * x, 1.4, s * (z0 - 0.04), 1.8, 1.2, 0.08, glassMat, 0, false);
        decorBox(s * 19.8, 0, s * (z0 - 0.04), 1.1, 2.2, 0.08, frameMat, 0, false);

        wallX(s * (z0 + 0.15), s * x0, s * x1, H, 0.9, greyTrim, 0.3);
        wallX(s * (z1 - 0.15), s * x0, s * x1, H, 0.9, greyTrim, 0.3);
        wallZ(s * (x1 - 0.15), s * z0, s * -4.6, H, 0.9, greyTrim, 0.3);

        solidBox(s * 15.0, H, s * -5.5, 2.0, 1.2, 1.6, greyTrim);
        solidBox(s * 17.8, H, s * -2.6, 1.4, 1.0, 1.4, greyTrim);

        stairs(s * (x1 + 12 * 0.5), s * -2.6, -s, 0, 1.8, H, 12, steelDark);
    });

    sym((s) => {
        const x0 = -58,
            x1 = -47,
            z0 = -4,
            z1 = 30,
            WH = 7,
            RIDGE = 9.5,
            T = 0.4;
        const cx = (x0 + x1) / 2,
            cz = (z0 + z1) / 2;
        decorBox(s * cx, 0.02, s * cz, x1 - x0 - 0.4, 0.02, z1 - z0 - 0.4, innerFloorMat, 0, false);
        wallZ(s * (x0 + T / 2), s * z0, s * z1, 0, WH, pinkWall);
        wallX(s * (z0 + T / 2), s * x0, s * x1, 0, WH, pinkWall);
        wallX(s * (z1 - T / 2), s * x0, s * x1, 0, WH, pinkWall);

        const doors = [
            [6, 10],
            [18, 22],
        ];
        let zc = z0;
        for (const [a, b] of doors) {
            wallZ(s * (x1 - T / 2), s * zc, s * a, 0, WH, pinkWall);
            wallZ(s * (x1 - T / 2), s * a, s * b, 4.2, WH - 4.2, pinkWall);
            decorBox(s * (x1 + 0.05), 4.2, (s * (a + b)) / 2, 0.3, 0.3, b - a + 0.3, frameMat);
            zc = b;
        }
        wallZ(s * (x1 - T / 2), s * zc, s * z1, 0, WH, pinkWall);

        for (const e of [-1, 1]) {
            const half = (x1 - x0) / 2 + 0.6,
                drop = ((RIDGE - WH) * half) / ((x1 - x0) / 2);
            const len = Math.hypot(half, drop);
            const roof = new THREE.Mesh(ribBoxGeo(len, 0.25, z1 - z0 + 1.2, 0.9), pinkRoof);
            roof.position.set(s * (cx + (e * half) / 2), RIDGE - drop / 2 + 0.12, s * cz);
            roof.rotation.z = s * e * -Math.atan2(RIDGE - WH, (x1 - x0) / 2);
            shotBlocker(roof);
        }

        for (const zz of [z0, z1]) {
            const hw = (x1 - x0) / 2;
            const sh = new THREE.Shape();
            sh.moveTo(-hw, 0);
            sh.lineTo(hw, 0);
            sh.lineTo(0, RIDGE - WH);
            sh.lineTo(-hw, 0);
            const g = new THREE.ExtrudeGeometry(sh, { depth: T, bevelEnabled: false });
            const m = new THREE.Mesh(g, mat(0xe9959b));

            const zStart = s > 0 ? (zz === z0 ? z0 : z1 - T) : zz === z0 ? -z0 - T : -z1;
            m.position.set(s * cx, WH, zStart);
            shotBlocker(m);
        }

        decorBox(s * (x1 + 2.1), 4.4, s * cz, 4.4, 0.2, z1 - z0 - 4, pinkRoof);
        for (let z = z0 + 3; z <= z1 - 3; z += 6.5) solidBox(s * (x1 + 4.0), 0, s * z, 0.3, 4.4, 0.3, frameMat);

        crateStack(s * -52, s * 3, 2);
        crateStack(s * -54.5, s * 13, 3);
        crateStack(s * -51, s * 25, 2);
        barrel(s * -49.5, s * 14.2, barrelRed);

        pallet(s * -45.2, s * 12.5);
        barrel(s * -45.0, s * 2.2, barrelGreen);
        barrel(s * -44.2, s * 2.9, barrelRed);
        coneAt(s * -43.5, s * 26);
    });

    function container(x, y0, z, len, alongX, colorIdx) {
        const W = 2.44,
            H = 2.6;
        const m = containerMats[colorIdx % containerMats.length];
        const w = alongX ? len : W,
            d = alongX ? W : len;
        solidBox(x, y0, z, w, H, d, m, 0.55);

        const endOff = len / 2 + 0.03;
        for (const k of [-0.75, -0.25, 0.25, 0.75]) {
            if (alongX) decorBox(x + endOff, y0 + 0.15, z + k, 0.06, H - 0.3, 0.07, lockBarMat, 0, false);
            else decorBox(x + k, y0 + 0.15, z + endOff, 0.07, H - 0.3, 0.06, lockBarMat, 0, false);
        }
    }

    const ROW_PAIRS = [
        [-45.6, -43.16],
        [-37.0, -34.56],
        [-28.4, -25.96],
        [-19.8, -17.36],
    ];
    const SLOTS = [
        [15.0, 27.2],
        [27.2, 39.4],
        [42.6, 54.8],
    ];
    const MAX_LEVELS = [4, 3, 3, 2];
    const yard = [];
    for (let p = 0; p < ROW_PAIRS.length; p++)
        for (let r = 0; r < 2; r++)
            for (let si = 0; si < SLOTS.length; si++) {
                if (si === 2 && (p === 1 || p === 2)) continue;

                const levels =
                    p === 3 ? (si <= 1 ? 1 : 1 + Math.floor(rng() * 2)) : 1 + Math.floor(rng() * MAX_LEVELS[p]);
                yard.push({
                    p,
                    r,
                    si,
                    levels,
                    split: rng() < 0.3,
                    colors: [0, 1, 2, 3].map(() => Math.floor(rng() * CONTAINER_COLORS.length)),
                });
            }
    sym((s) => {
        for (const c of yard) {
            const z = ROW_PAIRS[c.p][c.r],
                [a, b] = SLOTS[c.si];
            for (let lv = 0; lv < c.levels; lv++) {
                const y0 = lv * 2.6;
                if (c.split && lv === c.levels - 1 && lv > 0) {
                    container(s * (a + 3.05), y0, s * z, 6.1, true, c.colors[lv]);
                    container(s * (b - 3.05), y0, s * z, 6.1, true, c.colors[(lv + 1) % 4]);
                } else {
                    container((s * (a + b)) / 2, y0, s * z, 12.2, true, c.colors[lv]);
                }
            }
        }

        stairs(s * 18.5, s * -11.9, 0, -s, 1.8, 2.6, 8, steelDark);
        stairs(s * 33.0, s * -11.9, 0, -s, 1.8, 2.6, 8, steelDark);
        solidBox(s * 22.0, 2.6, s * -17.4, 1.3, 1.3, 1.3, crateMat);

        solidBox(s * 56.5, 0, s * -31.5, 2.4, 2.8, 5.0, mat(0x2f6fbf));
        solidBox(s * 56.5, 0, s * -25.4, 2.4, 1.1, 7.0, steelDark);
        container(s * 56.5, 1.1, s * -25.4, 6.1, false, 5);
        crateStack(s * 46.5, s * -24.2, 2);
        pallet(s * 48.8, s * -35.0);

        crateStack(s * 41.0, s * -40.3, 2);
        crateStack(s * 20.5, s * -31.7, 1);
        barrel(s * 30.2, s * -23.1, barrelRed);
        barrel(s * 31.0, s * -22.6, barrelRed);
        barrel(s * 12.5, s * -40.2, barrelGreen);
        coneAt(s * 14.0, s * -22.8);
        coneAt(s * 14.5, s * -31.8);
    });

    sym((s) => {
        container(s * -30.0, 0, s * -9.0, 12.2, true, 2);
        container(s * -30.0, 2.6, s * -9.0, 6.1, true, 4);
        container(s * -21.5, 0, s * 10.5, 6.1, false, 0);
        container(s * 30.0, 0, s * 8.8, 12.2, false, 3);
        container(s * 40.0, 0, s * 20.0, 6.1, true, 6);
        crateStack(s * -17.2, s * -12.0, 2);
        crateStack(s * 23.5, s * 13.2, 1);
        barrel(s * -35.5, s * -12.0, barrelRed);
        barrel(s * -36.3, s * -11.3, barrelWhite);
        barrel(s * 17.2, s * 11.8, barrelGreen);
        pallet(s * -24.5, s * -13.0);
        pallet(s * 36.5, s * 12.0);
        coneAt(s * -14.5, s * -10.5);
        coneAt(s * -14.5, s * 10.5);
        coneAt(s * 8.0, s * -15.5);

        fence(s * -38.5, s * -25.0, s * -38.5, s * -18.0);
        fence(s * 5.5, s * -40.5, s * 5.5, s * -30.0);

        lamp(s * -16, s * -16);
        lamp(s * 16, s * -30);
        lamp(s * -44, s * -16);
        lamp(s * -8, s * 30);
    });

    sym((s) => {
        crane(s * -40, s, craneRed, true);
        crane(s * -16, s, craneYellow, false);

        container(s * -28.0, 0, s * -33.0, 6.1, false, 1);
        container(s * -10.0, 0, s * -34.0, 12.2, true, 7);
        crateStack(s * -34.5, s * -34.0, 2);
    });

    function crateStack(x, z, n) {
        decorBox(x, 0, z, 1.5, 0.14, 1.5, palletMat);
        registerColliderInto(dockColliders, x, 0, z, 1.5, 0.14, 1.5);
        let y = 0.14;
        for (let k = 0; k < n; k++) {
            const sz = k === 0 ? 1.3 : 1.1 - k * 0.1;
            const ox = k % 2 ? 0.08 : -0.05,
                oz = k % 2 ? -0.06 : 0.04;
            solidBox(x + ox, y, z + oz, sz, sz, sz, crateMat);
            decorBox(x + ox, y + sz * 0.4, z + oz, sz + 0.04, 0.08, sz + 0.04, crateStrap, 0, false);
            y += sz;
        }
    }
    function pallet(x, z) {
        solidBox(x, 0, z, 1.4, 0.16, 1.2, palletMat);
        solidBox(x, 0.16, z, 1.3, 0.16, 1.1, palletMat);
    }
    function barrel(x, z, material) {
        const r = 0.4,
            h = 1.0;
        const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), material);
        body.position.set(x, h / 2, z);
        shotBlocker(body);
        registerColliderInto(dockColliders, x, 0, z, r * 2, h, r * 2);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.18, 12), barrelWhite);
        band.position.set(x, 0.62, z);
        dockDecorGroup.add(band);
    }
    function coneAt(x, z) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.7, 10), coneMat);
        c.position.set(x, 0.35, z);
        c.castShadow = true;
        dockDecorGroup.add(c);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.185, 0.1, 10), barrelWhite);
        band.position.set(x, 0.42, z);
        dockDecorGroup.add(band);
        decorBox(x, 0, z, 0.6, 0.05, 0.6, coneMat, 0, false);
    }
    function fence(x0, z0, x1, z1) {
        const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
        const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
        const cx = (x0 + x1) / 2,
            cz = (z0 + z1) / 2,
            H = 2.2;
        registerColliderInto(dockColliders, cx, 0, cz, alongX ? len : 0.1, H, alongX ? 0.1 : len);
        for (let t = -len / 2; t <= len / 2 + 0.01; t += 2.5)
            decorBox(alongX ? cx + t : cx, 0, alongX ? cz : cz + t, 0.08, H, 0.08, fenceMat, 0, false);
        for (const y of [0.1, H - 0.06])
            decorBox(cx, y, cz, alongX ? len : 0.06, 0.06, alongX ? 0.06 : len, fenceMat, 0, false);

        for (let t = -len / 2; t < len / 2 - 0.3; t += 0.6) {
            const m = decorBox(
                alongX ? cx + t + 0.3 : cx,
                0.15,
                alongX ? cz : cz + t + 0.3,
                alongX ? 0.02 : 0.02,
                H - 0.25,
                alongX ? 0.02 : 0.02,
                fenceMat,
                0,
                false
            );
            if (alongX) m.rotation.z = 0.26;
            else m.rotation.x = 0.26;
        }
    }
    function lamp(x, z) {
        solidBox(x, 0, z, 0.25, 8, 0.25, frameMat);
        decorBox(x + 0.9, 7.8, z, 2.0, 0.15, 0.3, frameMat);
        decorBox(x + 1.7, 7.55, z, 0.6, 0.25, 0.45, barrelWhite, 0, false);
    }

    function crane(x, s, legMat, striped) {
        const legZ = [-47.2, -38.2],
            legX = [-6.5, 6.5],
            H = 21,
            boomY = 18.5;
        for (const lz of legZ)
            for (const lx of legX) {
                solidBox(x + s * lx, 0, s * lz, 1.2, H, 1.2, legMat);
                solidBox(x + s * lx, 0, s * lz, 2.2, 1.0, 3.2, steelDark);
            }

        for (const lz of legZ) {
            decorBox(x, H - 1.2, s * lz, 14.2, 1.2, 1.0, legMat);
            decorBox(x, 7.5, s * lz, 13.0, 0.5, 0.5, legMat);
            for (const r of [-1, 1]) {
                const m = decorBox(x, 8.3, s * lz, Math.hypot(13, 11.2), 0.35, 0.35, legMat);
                m.rotation.z = r * Math.atan2(11.2, 13);
                m.position.y = 7.5 + 0.25 + 5.6;
            }
        }
        for (const lx of legX) {
            decorBox(x + s * lx, H - 1.2, s * -42.7, 1.0, 1.2, 9.0, legMat);
            decorBox(x + s * lx, 7.5, s * -42.7, 0.5, 0.5, 9.0, legMat);
        }

        const boomLen = 44,
            bz0 = -30,
            bz1 = bz0 - boomLen;
        for (const bx of [-2.2, 2.2]) {
            decorBox(x + s * bx, boomY, (s * (bz0 + bz1)) / 2, 1.0, 1.6, boomLen, legMat);
            if (striped)
                for (let k = 1; k < 11; k += 2)
                    decorBox(x + s * bx, boomY - 0.02, s * (bz0 - k * 4 - 2), 1.06, 1.64, 4, craneWhite, 0, false);
        }
        for (let k = 0; k <= 10; k++) decorBox(x, boomY + 0.5, s * (bz0 - k * 4.4), 4.4, 0.35, 0.35, legMat, 0, false);
        decorBox(x, boomY + 1.6, s * -44, 5.5, 3.0, 5.5, legMat);
        decorBox(x, boomY - 3.4, s * -52, 2.6, 2.4, 2.6, craneWhite);

        for (const bx of [-2.2, 2.2]) {
            const len = Math.hypot(boomLen * 0.85, 7);
            const m = decorBox(x + s * bx, boomY + 5, s * (bz0 - boomLen * 0.42), 0.12, 0.12, len, steelDark, 0, false);
            m.rotation.x = s * Math.atan2(7, boomLen * 0.85) * -1;
        }
        decorBox(x, boomY + 1.6, s * -34, 1.2, 8.5, 1.2, legMat);
    }
}
mergeTouchingColliders(dockColliders);
