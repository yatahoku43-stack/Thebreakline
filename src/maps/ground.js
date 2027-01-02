const GROUNDMAP = {
    halfX: 40,
    halfZ: 30,
    corner: 8,
    wallH: 9,
    padX: 31,
    padHalfZ: 13,
    padH: 1.6,
    padRamp: 6,
    bldgX: 9,
    bldgHalfX: 4,
    bldgHalfZ: 4,
    bldgH: 3.4,
    roofTop: 3.6,
};
const GROUND_TEAM_SPAWNS = {
    A: [
        { x: -36, z: -4 },
        { x: -36, z: 4 },
    ],
    B: [
        { x: 36, z: 4 },
        { x: 36, z: -4 },
    ],
    C: [
        { x: -3, z: 26 },
        { x: 3, z: 26 },
    ],

    tri: {
        A: [
            { x: -36, z: -9 },
            { x: -36, z: -5 },
        ],
        B: [
            { x: 36, z: -9 },
            { x: 36, z: -5 },
        ],
        C: [
            { x: -2, z: 26 },
            { x: 2, z: 26 },
        ],
    },
};

function isGroundMapActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'ground';
}
const duelGroundMapGroup = new THREE.Group();
duelGroundMapGroup.visible = false;
scene.add(duelGroundMapGroup);
const groundDecorGroup = new THREE.Group();
duelGroundMapGroup.add(groundDecorGroup);
const groundMapColliders = [];

function groundMapStandAt(x, z) {
    let top = 0;
    for (const c of groundMapColliders) {
        if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.minY <= 0.05 && c.maxY <= 2.0 && c.maxY > top)
            top = c.maxY;
    }
    return top;
}
{
    const G = GROUNDMAP;
    const canvasTex = (w, h, draw, repeat) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        draw(c.getContext('2d'), w, h);
        const t = new THREE.CanvasTexture(c);
        if (repeat !== false) {
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
        }
        t.anisotropy = 4;
        return t;
    };

    const TILE_SEAM = 3;
    const tileTex = canvasTex(128, 128, (g) => {
        const cols = ['#f3a3c0', '#fdf3f7', '#fdf3f7', '#f3a3c0'];
        for (let i = 0; i < 4; i++) {
            const x = (i % 2) * 64,
                y = Math.floor(i / 2) * 64;
            g.fillStyle = cols[i];
            g.fillRect(x, y, 64, 64);

            g.fillStyle = 'rgba(255,255,255,0.35)';
            g.fillRect(x, y, 64, 5);
            g.fillStyle = 'rgba(120,60,90,0.10)';
            g.fillRect(x, y + 58, 64, 6);
        }
        g.fillStyle = '#9aa7c8';
        for (const p of [0, 64]) {
            g.fillRect(p - TILE_SEAM / 2, 0, TILE_SEAM, 128);
            g.fillRect(0, p - TILE_SEAM / 2, 128, TILE_SEAM);
        }
        g.fillRect(128 - TILE_SEAM / 2, 0, TILE_SEAM, 128);
        g.fillRect(0, 128 - TILE_SEAM / 2, 128, TILE_SEAM);
    });
    const tileGlowTex = canvasTex(128, 128, (g) => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = '#ffffff';
        for (const p of [0, 64, 128]) {
            g.fillRect(p - 1, 0, 2, 128);
            g.fillRect(0, p - 1, 128, 2);
        }
    });

    const hazardTex = canvasTex(64, 64, (g) => {
        g.fillStyle = '#f2c21b';
        g.fillRect(0, 0, 64, 64);
        g.fillStyle = '#1d1d22';
        for (let k = -2; k < 3; k++) {
            g.beginPath();
            g.moveTo(k * 32, 64);
            g.lineTo(k * 32 + 16, 64);
            g.lineTo(k * 32 + 16 + 64, 0);
            g.lineTo(k * 32 + 64, 0);
            g.closePath();
            g.fill();
        }
    });

    const grateTex = canvasTex(64, 64, (g) => {
        g.clearRect(0, 0, 64, 64);
        g.fillStyle = '#ffffff';
        for (let i = 0; i < 8; i++) {
            g.fillRect(i * 8, 0, 2, 64);
            g.fillRect(0, i * 8, 64, 2);
        }
        g.fillStyle = 'rgba(255,255,255,0.9)';
        g.fillRect(0, 0, 64, 2);
    });

    const windowTex = canvasTex(
        128,
        128,
        (g) => {
            const grd = g.createLinearGradient(0, 0, 0, 128);
            grd.addColorStop(0, '#2a2f58');
            grd.addColorStop(1, '#141730');
            g.fillStyle = grd;
            g.fillRect(0, 0, 128, 128);
            g.strokeStyle = '#4b5aa8';
            g.lineWidth = 3;
            for (const [cx, cy] of [
                [40, 44],
                [92, 84],
            ]) {
                for (const r of [10, 20, 30]) {
                    g.beginPath();
                    g.arc(cx, cy, r, 0, Math.PI * 2);
                    g.stroke();
                }
            }
            g.fillStyle = '#6fd9ff';
            g.beginPath();
            g.arc(40, 44, 4, 0, Math.PI * 2);
            g.fill();
            g.beginPath();
            g.arc(92, 84, 4, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = 'rgba(160,220,255,0.18)';
            g.fillRect(8, 8, 18, 112);
            g.strokeStyle = '#0c0e1e';
            g.lineWidth = 8;
            g.strokeRect(0, 0, 128, 128);
        },
        false
    );

    const crateTex = canvasTex(
        64,
        64,
        (g) => {
            g.fillStyle = '#c98b4a';
            g.fillRect(0, 0, 64, 64);
            g.fillStyle = '#b07638';
            for (let y = 0; y < 64; y += 13) g.fillRect(0, y, 64, 2);
            g.fillStyle = '#8f5a28';
            g.fillRect(0, 0, 64, 7);
            g.fillRect(0, 57, 64, 7);
            g.fillRect(0, 0, 7, 64);
            g.fillRect(57, 0, 7, 64);
            g.save();
            g.translate(32, 32);
            g.rotate(Math.PI / 4);
            g.fillRect(-40, -3.5, 80, 7);
            g.restore();
        },
        false
    );

    const grassTex = canvasTex(128, 128, (g) => {
        g.fillStyle = '#4c9434';
        g.fillRect(0, 0, 64, 128);
        g.fillStyle = '#44892e';
        g.fillRect(64, 0, 64, 128);
        let s = 7;
        for (let i = 0; i < 900; i++) {
            s = (s * 1103515245 + 12345) % 2147483648;
            const x = s % 128;
            s = (s * 1103515245 + 12345) % 2147483648;
            const y = s % 128;
            g.fillStyle = i % 3 === 0 ? 'rgba(40,90,25,0.35)' : 'rgba(170,230,120,0.25)';
            g.fillRect(x, y, 1, 2);
        }
    });
    grassTex.repeat.set(1 / 16, 1 / 16);

    const hangarTex = canvasTex(256, 128, (g) => {
        g.fillStyle = '#5d6170';
        g.fillRect(0, 0, 256, 128);
        for (let i = 0; i < 4; i++)
            for (let j = 0; j < 2; j++) {
                const x = i * 64 + 4,
                    y = j * 64 + 4;
                const grd = g.createLinearGradient(x, y, x + 56, y + 56);
                grd.addColorStop(0, '#8c7fb4');
                grd.addColorStop(1, '#4f4878');
                g.fillStyle = grd;
                g.fillRect(x, y, 56, 56);
                g.strokeStyle = '#3a3d48';
                g.lineWidth = 4;
                g.beginPath();
                g.moveTo(x, y);
                g.lineTo(x + 56, y + 56);
                g.moveTo(x + 56, y);
                g.lineTo(x, y + 56);
                g.stroke();
                g.fillStyle = 'rgba(255,255,255,0.12)';
                g.fillRect(x + 4, y + 4, 10, 48);
            }
    });

    const panelTex = canvasTex(128, 128, (g) => {
        g.fillStyle = '#b7bac2';
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = '#9fa3ac';
        g.fillRect(0, 0, 128, 3);
        g.fillRect(0, 0, 3, 128);
        g.fillRect(0, 64, 128, 2);
        g.fillStyle = '#c7cad1';
        g.fillRect(3, 3, 122, 4);
    });

    const signTex = canvasTex(
        256,
        64,
        (g) => {
            g.fillStyle = '#2b2e38';
            g.fillRect(0, 0, 256, 64);
            g.strokeStyle = '#f2c21b';
            g.lineWidth = 4;
            g.strokeRect(4, 4, 248, 56);
            g.fillStyle = '#f2c21b';
            g.font = 'bold 30px Arial';
            g.textAlign = 'center';
            g.textBaseline = 'middle';
            g.fillText('BREAKLINE LAB', 128, 34);
        },
        false
    );
    const mat = (color, opt) =>
        new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, flatShading: true }, opt || {}));
    const tileMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tileTex,
        roughness: 0.55,
        emissive: 0x7fd8ff,
        emissiveMap: tileGlowTex,
        emissiveIntensity: 0.35,
    });
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: hazardTex, roughness: 0.7 });
    const grateMat = new THREE.MeshStandardMaterial({
        color: 0x6f7682,
        map: grateTex,
        alphaTest: 0.5,
        roughness: 0.5,
        metalness: 0.2,
        side: THREE.DoubleSide,
    });
    const windowMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: windowTex,
        roughness: 0.3,
        emissive: 0x1a2250,
        emissiveIntensity: 0.4,
    });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: crateTex, roughness: 0.85 });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: grassTex, roughness: 0.95 });
    const concreteMat = mat(0xa7abb2),
        concreteDark = mat(0x8a8f97),
        rampMat = mat(0x9ea3aa);
    const steelDark = mat(0x3a3e47, { roughness: 0.6 }),
        steelMid = mat(0x6b717c, { roughness: 0.55 });
    const lineWhite = mat(0xf4f6f2, { roughness: 0.9 });
    const robotWhite = mat(0xeef0f4, { roughness: 0.5 }),
        robotDark = mat(0x2d3140, { roughness: 0.5 });
    const robotEye = new THREE.MeshStandardMaterial({
        color: 0xff5ad8,
        emissive: 0xff3cc8,
        emissiveIntensity: 1.6,
        roughness: 0.4,
    });

    const PAL = {
        1: { wall: mat(0x8d5fd6), trim: mat(0x5e3c9e), pipe: mat(0xc2a6f0, { roughness: 0.45 }), glow: 0xd07bff },
        '-1': { wall: mat(0xf0b43c), trim: mat(0xc07420), pipe: mat(0xf08a3a, { roughness: 0.45 }), glow: 0xffb040 },
    };

    const hangarMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: hangarTex,
        roughness: 0.4,
        emissive: 0x241a40,
        emissiveIntensity: 0.5,
    });
    const panelMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: panelTex, roughness: 0.75 });
    const signMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: signTex,
        roughness: 0.5,
        emissive: 0xffffff,
        emissiveMap: signTex,
        emissiveIntensity: 0.35,
    });
    const beigeMat = mat(0x928874),
        beigeDark = mat(0x7a7262),
        pathMat = mat(0x9f9682);
    const wallGrey = mat(0x80858f),
        wallDark = mat(0x6e727c),
        roofGrey = mat(0x7d828c),
        roofDark = mat(0x5c616b);
    const trimYellow = mat(0xe9b43a, { roughness: 0.6 });
    const purpleGlow = new THREE.MeshStandardMaterial({
        color: 0xb06cff,
        emissive: 0x9a4dff,
        emissiveIntensity: 1.0,
        roughness: 0.5,
    });
    const blueGlow = new THREE.MeshStandardMaterial({ color: 0xbff4ff, emissive: 0x5fe0ff, emissiveIntensity: 1.6 });
    const doorMat = mat(0x3b3f4a, { roughness: 0.6 }),
        doorGlow = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x6fd9ff, emissiveIntensity: 1.2 });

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

    function tiledBoxGeo(w, h, d, period) {
        const key = 't' + w.toFixed(3) + ',' + h.toFixed(3) + ',' + d.toFixed(3) + ',' + period;
        let g = geoCache.get(key);
        if (g) return g;
        g = new THREE.BoxGeometry(w, h, d);
        const uv = g.attributes.uv;

        const us = [d, d, w, w, w, w],
            vs = [h, h, d, d, h, h];
        for (let f = 0; f < 6; f++)
            for (let k = 0; k < 4; k++) {
                const i = f * 4 + k;
                uv.setXY(i, (uv.getX(i) * us[f]) / period, (uv.getY(i) * vs[f]) / period);
            }
        uv.needsUpdate = true;
        geoCache.set(key, g);
        return g;
    }
    const periodOf = (m) => (m === tileMat ? 2 : m === hazardMat ? 0.8 : m === hangarMat ? 8 : m === panelMat ? 4 : 0);
    const geoFor = (w, h, d, m) => (periodOf(m) ? tiledBoxGeo(w, h, d, periodOf(m)) : boxGeo(w, h, d));

    function solidBox(x, y0, z, w, h, d, material) {
        const m = new THREE.Mesh(geoFor(w, h, d, material), material);
        m.position.set(x, y0 + h / 2, z);
        m.castShadow = true;
        m.receiveShadow = true;
        duelGroundMapGroup.add(m);
        registerColliderInto(groundMapColliders, x, y0, z, w, h, d);
        return m;
    }

    function decorBox(x, y0, z, w, h, d, material, rotY, shadow) {
        const m = new THREE.Mesh(geoFor(w, h, d, material), material);
        m.position.set(x, y0 + h / 2, z);
        if (rotY) m.rotation.y = rotY;
        m.castShadow = shadow !== false;
        m.receiveShadow = true;
        groundDecorGroup.add(m);
        return m;
    }
    function decorMesh(geo, material, x, y, z, shadow) {
        const m = new THREE.Mesh(geo, material);
        m.position.set(x, y, z);
        m.castShadow = shadow !== false;
        m.receiveShadow = true;
        groundDecorGroup.add(m);
        return m;
    }

    function sym(fn) {
        fn(1);
        fn(-1);
    }

    const wedgeCache = new Map();
    function wedgeGeo(L, W, H) {
        const key = L + ',' + W + ',' + H;
        if (wedgeCache.has(key)) return wedgeCache.get(key);
        const w = W / 2;
        const A = [0, 0, -w],
            B = [0, 0, w],
            C = [L, 0, -w],
            D = [L, 0, w],
            E = [L, H, -w],
            F = [L, H, w];
        const tris = [A, B, F, A, F, E, A, C, D, A, D, B, C, E, F, C, F, D, A, E, C, B, D, F];
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
        g.computeVertexNormals();
        wedgeCache.set(key, g);
        return g;
    }

    const rotOfDir = (dx, dz) => (dx > 0 ? 0 : dx < 0 ? Math.PI : dz > 0 ? -Math.PI / 2 : Math.PI / 2);
    function ramp(x0, z0, dx, dz, L, W, H, material, noEdge) {
        const m = new THREE.Mesh(wedgeGeo(L, W, H), material || rampMat);
        m.position.set(x0, 0, z0);
        m.rotation.y = rotOfDir(dx, dz);
        m.castShadow = true;
        m.receiveShadow = true;
        duelGroundMapGroup.add(m);
        const n = Math.ceil(H / 0.22),
            run = L / n,
            rise = H / n;
        for (let k = 1; k <= n; k++) {
            const t = (k - 0.5) * run,
                top = k === n ? H : (k - 0.5) * rise;
            if (dx !== 0) registerColliderInto(groundMapColliders, x0 + dx * t, 0, z0, run, top, W);
            else registerColliderInto(groundMapColliders, x0, 0, z0 + dz * t, W, top, run);
        }

        if (!noEdge)
            for (const side of [-1, 1]) {
                const e = new THREE.Mesh(wedgeGeo(L, 0.08, H + 0.001), concreteDark);
                e.position.set(
                    x0 + (dx === 0 ? side * (W / 2 + 0.045) : 0),
                    0,
                    z0 + (dz === 0 ? side * (W / 2 + 0.045) : 0)
                );
                e.rotation.y = m.rotation.y;
                groundDecorGroup.add(e);
            }
        return m;
    }

    function rampDecor(x0, z0, dx, dz, L, W, H, material, lift) {
        const m = new THREE.Mesh(wedgeGeo(L, W, H), material);
        m.position.set(x0, lift || 0, z0);
        m.rotation.y = rotOfDir(dx, dz);
        m.receiveShadow = true;
        m.castShadow = false;
        groundDecorGroup.add(m);
        return m;
    }

    const railPostGeo = new THREE.CylinderGeometry(0.048, 0.048, 1.0, 6);
    function railing(x0, z0, x1, z1, y0, material) {
        const len = Math.hypot(x1 - x0, z1 - z0);
        if (len < 0.05) return;
        const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
        const cx = (x0 + x1) / 2,
            cz = (z0 + z1) / 2;
        registerColliderInto(groundMapColliders, cx, y0, cz, alongX ? len : 0.12, 1.0, alongX ? 0.12 : len);
        const bar = decorBox(cx, y0 + 0.95, cz, alongX ? len : 0.07, 0.07, alongX ? 0.07 : len, material);
        bar.castShadow = false;
        decorBox(cx, y0 + 0.5, cz, alongX ? len : 0.04, 0.04, alongX ? 0.04 : len, material, 0, false);
        const n = Math.max(1, Math.round(len / 1.4));
        for (let i = 0; i <= n; i++) {
            const t = i / n;
            decorMesh(railPostGeo, material, x0 + (x1 - x0) * t, y0 + 0.5, z0 + (z1 - z0) * t, false);
        }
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

    solidBox(0, -1, 0, G.halfX * 2 + 2, 1, G.halfZ * 2 + 2, beigeMat);
    {
        const hx = G.halfX,
            hz = G.halfZ,
            ch = G.corner;
        const sh = new THREE.Shape();
        sh.moveTo(-hx + ch, -hz);
        sh.lineTo(hx - ch, -hz);
        sh.lineTo(hx, -hz + ch);
        sh.lineTo(hx, hz - ch);
        sh.lineTo(hx - ch, hz);
        sh.lineTo(-hx + ch, hz);
        sh.lineTo(-hx, hz - ch);
        sh.lineTo(-hx, -hz + ch);
        sh.closePath();
        const pl = new THREE.Mesh(new THREE.ShapeGeometry(sh), grassMat);
        pl.rotation.x = -Math.PI / 2;
        pl.position.y = 0.02;
        pl.receiveShadow = true;
        pl.userData.noMerge = true;
        groundDecorGroup.add(pl);
    }

    {
        const lx = G.padX - G.padRamp - 0.6,
            lz = G.halfZ - 1.6,
            y = 0.03;
        decorBox(0, y, -lz, lx * 2, 0.01, 0.12, lineWhite, 0, false);
        decorBox(0, y, lz, lx * 2, 0.01, 0.12, lineWhite, 0, false);
        decorBox(-lx, y, 0, 0.12, 0.01, lz * 2, lineWhite, 0, false);
        decorBox(lx, y, 0, 0.12, 0.01, lz * 2, lineWhite, 0, false);
        decorBox(0, y, 0, 0.12, 0.01, lz * 2, lineWhite, 0, false);
        const ring = new THREE.Mesh(new THREE.RingGeometry(4.4, 4.52, 48), lineWhite);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = y + 0.01;
        ring.receiveShadow = true;
        groundDecorGroup.add(ring);
    }

    {
        const H = G.wallH,
            T = 1.0,
            C = G.corner,
            hx = G.halfX,
            hz = G.halfZ;

        for (const s of [-1, 1]) {
            const len = (hx - C) * 2;
            solidBox(0, 0, s * (hz + T / 2), len, H, T, panelMat);
            for (const wx of [-15, 15]) {
                decorBox(wx, 1.2, s * (hz - 0.06), 16, 6.4, 0.12, hangarMat, 0, false);
                decorBox(wx, 7.6, s * (hz - 0.15), 16.6, 0.3, 0.3, wallDark);
                decorBox(wx, 1.0, s * (hz - 0.15), 16.6, 0.3, 0.3, wallDark);
                for (const e of [-1, 1]) decorBox(wx + e * 8.15, 1.0, s * (hz - 0.15), 0.3, 6.9, 0.3, wallDark);
            }
            decorBox(0, 0, s * (hz - 0.08), 6, 0.6, 0.16, purpleGlow, 0, false);
            decorBox(0, H - 0.35, s * (hz - 0.1), len, 0.35, 0.2, trimYellow, 0, false);
            for (const lx of [-25, -5, 5, 25]) {
                decorBox(lx, 6.4, s * (hz - 0.2), 0.7, 0.35, 0.4, steelDark);
                decorBox(lx, 6.25, s * (hz - 0.42), 0.55, 0.15, 0.05, blueGlow, 0, false);
            }

            decorBox(0, 0, s * (hz + 7), len + 6, H + 3, 12, wallGrey);
            decorBox(0, H + 3, s * (hz + 1.4), len + 6, 0.3, 0.8, trimYellow);
            decorBox(-14, H + 3, s * (hz + 8), 10, 1.6, 6, roofDark);
            decorBox(16, H + 3, s * (hz + 6), 6, 2.4, 4, roofGrey);
        }

        for (const s of [-1, 1]) {
            const len = (hz - C) * 2;
            solidBox(s * (hx + T / 2), 0, 0, T, H, len, panelMat);
            const y0 = G.padH;
            decorBox(s * (hx - 0.1), y0, 0, 0.2, 3.4, 4.4, wallDark, 0, false);
            decorBox(s * (hx - 0.16), y0, 0, 0.12, 3.0, 3.6, doorMat, 0, false);
            decorBox(s * (hx - 0.24), y0 + 3.05, 0, 0.06, 0.12, 3.6, doorGlow, 0, false);
            for (const e of [-1, 1]) decorBox(s * (hx - 0.22), y0, e * 2.35, 0.16, 3.4, 0.3, hazardMat, 0, false);
            const sign = decorBox(s * (hx - 0.1), y0 + 4.0, 0, 0.12, 1.1, 4.4, signMat, 0, false);
            sign.rotation.y = s > 0 ? Math.PI : 0;
            for (const e of [-1, 1]) decorBox(s * (hx - 0.08), 2.4, e * 10, 0.16, 5.5, 0.5, purpleGlow, 0, false);
            decorBox(s * (hx - 0.1), H - 0.35, 0, 0.2, 0.35, len, trimYellow, 0, false);
            for (const lz of [-6, 6]) {
                decorBox(s * (hx - 0.2), 6.4, lz, 0.4, 0.35, 0.7, steelDark);
                decorBox(s * (hx - 0.42), 6.25, lz, 0.05, 0.15, 0.55, blueGlow, 0, false);
            }
            decorBox(s * (hx + 6), 0, 0, 11, H + 4, len + 6, wallGrey);
            decorBox(s * (hx + 1.4), H + 4, 0, 0.8, 0.3, len + 6, trimYellow);
            decorBox(s * (hx + 7), H + 4, s * 4, 6, 1.8, 8, roofDark);
        }

        for (const sx of [-1, 1])
            for (const sz of [-1, 1]) {
                const ax = sx * (hx - C),
                    az = sz * hz,
                    bx = sx * hx,
                    bz = sz * (hz - C);
                const mx = (ax + bx) / 2,
                    mz = (az + bz) / 2,
                    L = Math.hypot(bx - ax, bz - az) + 1.2;
                const nx = sx / Math.SQRT2,
                    nz = sz / Math.SQRT2;
                const rot = -Math.atan2(bz - az, bx - ax);
                const w = new THREE.Mesh(geoFor(L, H, T, panelMat), panelMat);
                w.position.set(mx + (nx * T) / 2, H / 2, mz + (nz * T) / 2);
                w.rotation.y = rot;
                w.castShadow = true;
                w.receiveShadow = true;
                duelGroundMapGroup.add(w);
                const strip = new THREE.Mesh(boxGeo(L * 0.7, 0.5, 0.1), purpleGlow);
                strip.position.set(mx - nx * 0.06, 4.6, mz - nz * 0.06);
                strip.rotation.y = rot;
                groundDecorGroup.add(strip);
                const strip2 = new THREE.Mesh(boxGeo(L * 0.5, 0.25, 0.1), purpleGlow);
                strip2.position.set(mx - nx * 0.06, 3.9, mz - nz * 0.06);
                strip2.rotation.y = rot;
                groundDecorGroup.add(strip2);
                const trim = new THREE.Mesh(boxGeo(L, 0.35, 0.2), trimYellow);
                trim.position.set(mx - nx * 0.1, H - 0.17, mz - nz * 0.1);
                trim.rotation.y = rot;
                groundDecorGroup.add(trim);
                const lamp = new THREE.Mesh(boxGeo(0.7, 0.35, 0.4), steelDark);
                lamp.position.set(mx - nx * 0.2, 6.6, mz - nz * 0.2);
                lamp.rotation.y = rot;
                groundDecorGroup.add(lamp);
                const lit = new THREE.Mesh(boxGeo(0.55, 0.15, 0.05), blueGlow);
                lit.position.set(mx - nx * 0.42, 6.45, mz - nz * 0.42);
                lit.rotation.y = rot;
                groundDecorGroup.add(lit);
                const back = new THREE.Mesh(boxGeo(L + 4, H + 2, 10), wallGrey);
                back.position.set(mx + nx * 5.8, (H + 2) / 2, mz + nz * 5.8);
                back.rotation.y = rot;
                groundDecorGroup.add(back);
                const step = 0.5;
                for (let i = 0; i < C / step; i++) {
                    const xa = hx - C + i * step,
                        xb = xa + step;
                    const zIn = hz - (xb - (hx - C));
                    registerColliderInto(
                        groundMapColliders,
                        (sx * (xa + xb)) / 2,
                        -2,
                        sz * (zIn + (hz + 1 - zIn) / 2),
                        step,
                        30,
                        hz + 1 - zIn
                    );
                }
            }

        registerColliderInto(groundMapColliders, 0, -2, -hz - 0.5, hx * 2 + 2, 30, 1);
        registerColliderInto(groundMapColliders, 0, -2, hz + 0.5, hx * 2 + 2, 30, 1);
        registerColliderInto(groundMapColliders, -hx - 0.5, -2, 0, 1, 30, hz * 2 + 2);
        registerColliderInto(groundMapColliders, hx + 0.5, -2, 0, 1, 30, hz * 2 + 2);
    }

    sym((s) => {
        const x0 = -s * G.halfX,
            x1 = -s * G.padX,
            cx = (x0 + x1) / 2,
            w = Math.abs(x1 - x0);
        const hz = G.padHalfZ,
            H = G.padH;
        solidBox(cx, 0, 0, w, H, hz * 2, beigeMat);

        ramp(x1 + s * G.padRamp, 0, -s, 0, G.padRamp, hz * 2, H, beigeMat, true);
        rampDecor(x1 + s * G.padRamp, 0, -s, 0, G.padRamp, 4.0, H, pathMat, 0.02);

        for (const e of [-1, 1]) decorBox(cx, H - 0.2, e * (hz + 0.02), w, 0.2, 0.04, hazardMat, 0, false);
        decorBox(x0 + s * 2.2, H + 0.01, 0, 3.0, 0.01, 3.6, hazardMat, 0, false);

        solidBox(x0 + s * 1.0, H, s * 6.5, 1.2, 1.2, 1.2, crateMat);
        solidBox(x0 + s * 1.0, H, s * 7.7, 1.0, 1.0, 1.0, crateMat);
        solidBox(x0 + s * 2.2, H, s * 6.6, 1.0, 1.0, 1.0, crateMat);
        solidBox(x1 - s * 1.6, H, -s * 11, 2.0, 1.2, 2.0, tileMat);
    });

    const robotBaseGeo = new THREE.CylinderGeometry(0.34, 0.4, 0.22, 10);
    const robotNeckGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.3, 8);
    const robotBarrelGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8);
    robotBarrelGeo.rotateX(Math.PI / 2);
    function robot(x, y, z, faceYaw, withCollider) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = faceYaw;
        const add = (geo, m, px, py, pz) => {
            const o = new THREE.Mesh(geo, m);
            o.position.set(px, py, pz);
            o.castShadow = true;
            o.receiveShadow = true;
            g.add(o);
            return o;
        };
        add(robotBaseGeo, robotDark, 0, 0.11, 0);
        add(robotNeckGeo, steelMid, 0, 0.37, 0);
        add(boxGeo(0.62, 0.42, 0.5), robotWhite, 0, 0.72, 0);
        add(boxGeo(0.64, 0.08, 0.52), robotDark, 0, 0.53, 0);
        add(boxGeo(0.46, 0.14, 0.04), robotEye, 0, 0.76, 0.27);
        add(boxGeo(0.12, 0.3, 0.3), robotDark, 0.37, 0.72, 0);
        add(boxGeo(0.12, 0.3, 0.3), robotDark, -0.37, 0.72, 0);
        add(robotBarrelGeo, steelDark, 0.37, 0.64, 0.3);
        add(robotBarrelGeo, steelDark, -0.37, 0.64, 0.3);
        add(boxGeo(0.06, 0.2, 0.06), steelMid, 0.18, 1.02, -0.1);
        add(boxGeo(0.08, 0.05, 0.08), robotEye, 0.18, 1.14, -0.1);
        groundDecorGroup.add(g);
        if (withCollider) registerColliderInto(groundMapColliders, x, y, z, 0.8, 1.0, 0.8);
    }

    const pipeVGeo = new THREE.CylinderGeometry(0.11, 0.11, G.bldgH + 0.2, 8);
    const cornerGeo = new THREE.CylinderGeometry(0.62, 0.62, G.bldgH, 16);

    const edgeRollX = new THREE.CylinderGeometry(0.2, 0.2, G.bldgHalfX * 2 - 0.06, 10);
    edgeRollX.rotateZ(Math.PI / 2);
    const edgeRollZ = new THREE.CylinderGeometry(0.2, 0.2, G.bldgHalfZ * 2 - 0.06, 10);
    edgeRollZ.rotateX(Math.PI / 2);
    const cornerCapGeo = new THREE.SphereGeometry(0.62, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const winGeo = new THREE.PlaneGeometry(1.7, 1.3);
    const pipeHGeoCache = new Map();
    const pipeH = (len) => {
        if (!pipeHGeoCache.has(len)) {
            const g = new THREE.CylinderGeometry(0.1, 0.1, len, 8);
            g.rotateZ(Math.PI / 2);
            pipeHGeoCache.set(len, g);
        }
        return pipeHGeoCache.get(len);
    };
    const elbowGeo = new THREE.SphereGeometry(0.15, 8, 6);
    const grateGeoCache = new Map();
    function grate(x, y, z, w, d) {
        const key = w + ',' + d;
        let g = grateGeoCache.get(key);
        if (!g) {
            g = new THREE.PlaneGeometry(w, d);
            const uv = g.attributes.uv;
            for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 0.8, (uv.getY(i) * d) / 0.8);
            grateGeoCache.set(key, g);
        }
        const m = new THREE.Mesh(g, grateMat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, y, z);
        m.receiveShadow = true;
        m.castShadow = false;
        groundDecorGroup.add(m);
        return m;
    }
    sym((s) => {
        const P = PAL[s];
        const cx = -s * G.bldgX,
            hx = G.bldgHalfX,
            hz = G.bldgHalfZ,
            H = G.bldgH,
            T = 0.4,
            R = G.roofTop;
        const x0 = cx - hx,
            x1 = cx + hx,
            z0 = -hz,
            z1 = hz;

        const door = { a: -1.2, b: 1.2, y0: 0, y1: 2.4 };
        wallWithHoles(false, x0 + T / 2, z0 + T, z1 - T, 0, H, T, P.wall, [door]);
        wallWithHoles(false, x1 - T / 2, z0 + T, z1 - T, 0, H, T, P.wall, [door]);

        const doorX = { a: cx - s * 1.0 - 1.0, b: cx - s * 1.0 + 1.0, y0: 0, y1: 2.4 };
        const winX = { a: cx + s * 0.2 - 1.4, b: cx + s * 0.2 + 1.4, y0: 1.25, y1: 2.25 };
        wallWithHoles(true, -s * (z1 - T / 2), x0, x1, 0, H, T, P.wall, [doorX]);
        wallWithHoles(true, s * (z1 - T / 2), x0, x1, 0, H, T, P.wall, [winX]);

        solidBox(cx, H, 0, hx * 2, R - H, hz * 2, steelDark);
        grate(cx, R + 0.02, 0, hx * 2 - 0.2, hz * 2 - 0.2);
        for (const e of [-1, 1]) {
            const rx = new THREE.Mesh(edgeRollX, P.trim);
            rx.position.set(cx, H - 0.05, e * hz);
            rx.castShadow = true;
            groundDecorGroup.add(rx);
            const rz = new THREE.Mesh(edgeRollZ, P.trim);
            rz.position.set(cx + e * hx, H - 0.05, 0);
            rz.castShadow = true;
            groundDecorGroup.add(rz);
        }

        for (const ex of [-1, 1])
            for (const ez of [-1, 1]) {
                const px = cx + ex * (hx - 0.25),
                    pz = ez * (hz - 0.25);
                const c = new THREE.Mesh(cornerGeo, P.wall);
                c.position.set(px, H / 2, pz);
                c.castShadow = true;
                c.receiveShadow = true;
                duelGroundMapGroup.add(c);
                registerColliderInto(groundMapColliders, px, 0, pz, 1.24, H, 1.24);
                decorMesh(cornerCapGeo, P.trim, px, H, pz);
            }

        decorBox(cx, 0, -hz - 0.03, hx * 2 - 0.8, 0.35, 0.06, P.trim, 0, false);
        decorBox(cx, 0, hz + 0.03, hx * 2 - 0.8, 0.35, 0.06, P.trim, 0, false);
        decorBox(x0 - 0.03, 0, 0, 0.06, 0.35, hz * 2 - 0.8, P.trim, 0, false);
        decorBox(x1 + 0.03, 0, 0, 0.06, 0.35, hz * 2 - 0.8, P.trim, 0, false);

        decorBox(cx, 0.03, 0, hx * 2 - 0.8, 0.01, hz * 2 - 0.8, concreteMat, 0, false);

        const panel = (x, y, z, rotY) => {
            const m = new THREE.Mesh(winGeo, windowMat);
            m.position.set(x, y, z);
            m.rotation.y = rotY;
            m.receiveShadow = true;
            groundDecorGroup.add(m);
        };
        panel(cx + s * 1.6, 1.75, -s * (hz + 0.02), s > 0 ? Math.PI : 0);
        panel(x0 - 0.02, 1.75, -2.3, -Math.PI / 2);
        panel(x0 - 0.02, 1.75, 2.3, -Math.PI / 2);
        panel(x1 + 0.02, 1.75, -2.3, Math.PI / 2);
        panel(x1 + 0.02, 1.75, 2.3, Math.PI / 2);

        decorBox(cx + s * 0.2, 1.17, s * (hz + 0.02), 3.0, 0.08, 0.1, P.trim, 0, false);
        decorBox(cx + s * 0.2, 2.25, s * (hz + 0.02), 3.0, 0.08, 0.1, P.trim, 0, false);

        const glowM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: P.glow, emissiveIntensity: 1.1 });
        decorBox(doorX.a + 1.0, 2.5, -s * (hz + 0.04), 2.2, 0.1, 0.06, glowM, 0, false);
        decorBox(x0 - 0.04, 2.5, 0, 0.06, 0.1, 2.6, glowM, 0, false);
        decorBox(x1 + 0.04, 2.5, 0, 0.06, 0.1, 2.6, glowM, 0, false);

        const outerX = -s > 0 ? x1 : x0;
        for (const pz of [-3.0, 3.0]) decorMesh(pipeVGeo, P.pipe, outerX + (s > 0 ? -0.18 : 0.18), (H + 0.2) / 2, pz);
        decorMesh(pipeH(2.6), P.pipe, cx + s * 1.9, 2.95, -s * (hz + 0.18));
        decorMesh(pipeH(2.6), P.pipe, cx + s * 1.9, 0.62, -s * (hz + 0.18));
        decorMesh(elbowGeo, P.pipe, cx + s * 0.6, 2.95, -s * (hz + 0.18));
        decorMesh(elbowGeo, P.pipe, cx + s * 3.2, 0.62, -s * (hz + 0.18));
        const vp = decorMesh(
            new THREE.CylinderGeometry(0.1, 0.1, 2.33, 8),
            P.pipe,
            cx + s * 3.2,
            1.785,
            -s * (hz + 0.18)
        );
        vp.castShadow = true;

        const ry = R;
        const stairSideZ = s * hz;
        const innerX = s > 0 ? x1 : x0,
            outerEdgeX = s > 0 ? x0 : x1;
        railing(outerEdgeX, -hz + 0.1, outerEdgeX, hz - 0.1, ry, steelMid);
        railing(innerX, -hz + 0.1, innerX, -1.3, ry, steelMid);
        railing(innerX, 1.3, innerX, hz - 0.1, ry, steelMid);
        railing(x0 + 0.1, -stairSideZ, x1 - 0.1, -stairSideZ, ry, steelMid);
        railing(outerEdgeX + (s > 0 ? 0.1 : -0.1), stairSideZ, innerX - (s > 0 ? 2.4 : -2.4), stairSideZ, ry, steelMid);

        const rampZ = s * (hz + 0.4 + 1.2);
        ramp(outerEdgeX - s * 0.6, rampZ, s, 0, 7.4, 2.4, R);
        solidBox(innerX - s * 0.6, 0, s * (hz + 1.4), 1.2, R, 2.8, rampMat);
        railing(innerX - s * 1.2, s * (hz + 2.8), innerX, s * (hz + 2.8), R, steelMid);

        robot(outerEdgeX + s * 0.9, R, -stairSideZ * 0.8, s > 0 ? Math.PI / 2 : -Math.PI / 2, true);
    });

    {
        const hx = G.bldgX - G.bldgHalfX,
            R = G.roofTop;
        solidBox(0, R - 0.22, -1.15, hx * 2, 0.22, 0.14, steelDark);
        solidBox(0, R - 0.22, 1.15, hx * 2, 0.22, 0.14, steelDark);
        registerColliderInto(groundMapColliders, 0, R - 0.12, 0, hx * 2, 0.12, 2.2);
        grate(0, R + 0.02, 0, hx * 2, 2.2);
        for (let x = -hx + 0.5; x < hx; x += 1.0) decorBox(x, R - 0.16, 0, 0.08, 0.12, 2.2, steelDark, 0, false);
        decorBox(0, R - 0.36, -1.23, hx * 2, 0.14, 0.03, hazardMat, 0, false);
        decorBox(0, R - 0.36, 1.23, hx * 2, 0.14, 0.03, hazardMat, 0, false);
        railing(-hx, -1.15, hx, -1.15, R, steelMid);
        railing(-hx, 1.15, hx, 1.15, R, steelMid);
    }

    function crate(x, y0, z, size) {
        const sz = size || 1.2;
        solidBox(x, y0, z, sz, sz, sz, crateMat);
    }
    function barrier(x, z, len, alongX) {
        const w = alongX ? len : 0.8,
            d = alongX ? 0.8 : len;
        solidBox(x, 0, z, w, 0.95, d, concreteMat);
        decorBox(x, 0.95, z, w + 0.02, 0.16, d + 0.02, hazardMat);
    }
    sym((s) => {
        const P = (x, z) => [s * x, s * z];
        let p;

        p = P(-22, 0);
        solidBox(p[0], 0, p[1], 1.2, 2.2, 4.0, tileMat);

        p = P(-20, 8);
        solidBox(p[0], 0, p[1], 3.2, 2.2, 1.2, tileMat);
        p = P(-26.5, 17);
        solidBox(p[0], 0, p[1], 2.0, 1.2, 2.0, tileMat);
        p = P(-24.5, 17);
        solidBox(p[0], 0, p[1], 2.0, 2.4, 2.0, tileMat);
        p = P(-8, 21.5);
        solidBox(p[0], 0, p[1], 2.2, 1.6, 2.2, tileMat);
        p = P(-2, 18.5);
        solidBox(p[0], 0, p[1], 5.0, 2.4, 1.0, tileMat);

        p = P(-17, -11);
        solidBox(p[0], 0, p[1], 2.2, 2.2, 2.2, tileMat);
        robot(p[0], 2.2, p[1], s > 0 ? Math.PI / 2 : -Math.PI / 2, true);
        p = P(-27.5, -17);
        solidBox(p[0], 0, p[1], 1.5, 3.0, 1.5, tileMat);

        {
            const [px, pz] = P(-20, -19);
            solidBox(px, 0, pz, 6.0, 1.8, 4.0, concreteMat);
            decorBox(px, 1.62, pz + s * 2.02, 6.0, 0.18, 0.04, hazardMat, 0, false);
            decorBox(px, 1.62, pz - s * 2.02, 6.0, 0.18, 0.04, hazardMat, 0, false);
            ramp(px + s * 8.0, pz, -s, 0, 5.0, 2.6, 1.8);
            const [qx, qz] = P(-21.6, -18.0);
            solidBox(qx, 1.8, qz, 1.6, 1.1, 1.2, tileMat);
        }

        p = P(-4, 12);
        barrier(p[0], p[1], 6.0, true);
        p = P(-14, -22);
        barrier(p[0], p[1], 5.0, true);
        p = P(-19, 1.5);
        barrier(p[0], p[1], 3.2, false);

        p = P(-12, 13.5);
        crate(p[0], 0, p[1]);
        p = P(-10.8, 13.5);
        crate(p[0], 0, p[1]);
        p = P(-11.4, 13.5);
        crate(p[0], 1.2, p[1], 1.0);
        p = P(-29.5, 20);
        crate(p[0], 0, p[1]);
        p = P(-16.5, 2.5);
        crate(p[0], 0, p[1], 1.0);
        p = P(-7, -9);
        crate(p[0], 0, p[1]);
        p = P(-5.9, -9.3);
        crate(p[0], 0, p[1], 0.9);
        p = P(-27, -21);
        crate(p[0], 0, p[1], 0.9);
    });

    mergeTouchingColliders(groundMapColliders);
}
