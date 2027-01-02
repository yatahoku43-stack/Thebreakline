const BRIDGE = {
    halfX: 15,
    halfZ: 33,
    roadHX: 11,
    walkH: 0.22,
    pylonX: 14.6,
    pylonZ: 12,
    pylonW: 2.6,
    pylonH: 74,
    bunkerZ: 24,
    bunkerH: 3.0,
    gantryZ: 29.8,
    gantryTop: 4.2,
};
const BRIDGE_TEAM_SPAWNS = {
    A: [
        { x: -3, z: -30.6 },
        { x: 3, z: -30.6 },
    ],
    B: [
        { x: 3, z: 30.6 },
        { x: -3, z: 30.6 },
    ],
    C: [
        { x: 13.4, z: -0.9 },
        { x: 13.4, z: 0.9 },
    ],
    tri: {
        A: [
            { x: -5, z: -30.6 },
            { x: -1, z: -30.6 },
        ],
        B: [
            { x: 5, z: 30.6 },
            { x: 1, z: 30.6 },
        ],
        C: [
            { x: 13.4, z: -0.9 },
            { x: 13.4, z: 0.9 },
        ],
    },
};

function isBridgeActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'bridge';
}
const duelBridgeGroup = new THREE.Group();
duelBridgeGroup.visible = false;
scene.add(duelBridgeGroup);
const bridgeDecorGroup = new THREE.Group();
duelBridgeGroup.add(bridgeDecorGroup);
const bridgeColliders = [];

function bridgeStandAt(x, z) {
    let top = 0;
    for (const c of bridgeColliders) {
        if (x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ && c.minY <= 0.05 && c.maxY <= 0.5 && c.maxY > top)
            top = c.maxY;
    }
    return top;
}
{
    const B = BRIDGE,
        HX = B.halfX,
        HZ = B.halfZ,
        RX = B.roadHX,
        WH = B.walkH;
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
    let seed = 11;
    const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };

    const asphaltTex = canvasTex(256, 256, (g) => {
        g.fillStyle = '#2f3237';
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 9; i++) {
            g.fillStyle = 'rgba(255,255,255,0.025)';
            g.fillRect(rnd() * 256, rnd() * 256, 30 + rnd() * 80, 20 + rnd() * 60);
        }
        for (let i = 0; i < 5000; i++) {
            g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.22)' : 'rgba(170,175,185,0.16)';
            g.fillRect(rnd() * 256, rnd() * 256, 1, 1);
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

    const meshTex = canvasTex(64, 64, (g) => {
        g.clearRect(0, 0, 64, 64);
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2.2;
        for (let i = -64; i < 128; i += 11) {
            g.beginPath();
            g.moveTo(i, 0);
            g.lineTo(i + 64, 64);
            g.moveTo(i + 64, 0);
            g.lineTo(i, 64);
            g.stroke();
        }
    });
    const grateTex = canvasTex(64, 64, (g) => {
        g.clearRect(0, 0, 64, 64);
        g.fillStyle = '#ffffff';
        for (let i = 0; i < 8; i++) {
            g.fillRect(i * 8, 0, 2, 64);
            g.fillRect(0, i * 8, 64, 2);
        }
    });

    const paveTex = canvasTex(128, 128, (g) => {
        g.fillStyle = '#8e939b';
        g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 1500; i++) {
            g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)';
            g.fillRect(rnd() * 128, rnd() * 128, 1, 1);
        }
        g.fillStyle = '#767b83';
        for (const p of [0, 64]) {
            g.fillRect(p, 0, 2, 128);
            g.fillRect(0, p, 128, 2);
        }
    });

    const screenTex = canvasTex(
        256,
        128,
        (g) => {
            const grd = g.createLinearGradient(0, 0, 256, 128);
            grd.addColorStop(0, '#3b1170');
            grd.addColorStop(1, '#7d3bd6');
            g.fillStyle = grd;
            g.fillRect(0, 0, 256, 128);
            g.strokeStyle = 'rgba(235,215,255,0.9)';
            g.lineWidth = 6;
            g.beginPath();
            g.moveTo(100, 30);
            g.lineTo(150, 64);
            g.lineTo(100, 98);
            g.stroke();
            g.fillStyle = 'rgba(255,255,255,0.15)';
            for (let y = 0; y < 128; y += 4) g.fillRect(0, y, 256, 1);
            g.strokeStyle = '#d7b8ff';
            g.lineWidth = 6;
            g.strokeRect(3, 3, 250, 122);
        },
        false
    );

    const signTex = (bg, lines, w, h) =>
        canvasTex(
            w || 256,
            h || 192,
            (g, W, H) => {
                g.fillStyle = bg;
                g.fillRect(0, 0, W, H);
                g.strokeStyle = '#ffffff';
                g.lineWidth = 6;
                g.strokeRect(6, 6, W - 12, H - 12);
                g.fillStyle = '#ffffff';
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                for (const [t, y, sz, col] of lines) {
                    g.fillStyle = col || '#ffffff';
                    g.font = 'bold ' + sz + 'px system-ui, sans-serif';
                    g.fillText(t, W / 2, y);
                }
            },
            false
        );
    const signGreen = signTex('#1f8a4c', [
        ['料金所', 46, 40],
        ['TOLLGATE', 92, 30],
        ['1 km', 136, 30],
        ['↓', 172, 30],
    ]);
    const signBlue = signTex('#2155b8', [
        ['BREAKLINE', 34, 26],
        ['スタジアム ↓', 74, 26],
        ['市街  2 km', 128, 34],
        ['CITY ↓', 168, 24],
    ]);
    const signOrange = signTex('#f0a12a', [
        ['4.5t 以上', 54, 34, '#1d1d22'],
        ['貨物車', 104, 34, '#1d1d22'],
        ['右側へ', 152, 34, '#1d1d22'],
    ]);

    const busAdTex = canvasTex(
        256,
        96,
        (g) => {
            const grd = g.createLinearGradient(0, 0, 256, 0);
            grd.addColorStop(0, '#23b6ff');
            grd.addColorStop(1, '#8be4ff');
            g.fillStyle = grd;
            g.fillRect(0, 0, 256, 96);
            g.fillStyle = '#ffffff';
            g.font = 'italic 900 34px system-ui, sans-serif';
            g.fillText('BREAKLINE', 92, 46);
            g.font = 'bold 18px system-ui, sans-serif';
            g.fillText('NEW MAP  BRIDGE', 96, 76);
            g.fillStyle = '#2b2f6a';
            g.beginPath();
            g.arc(46, 48, 30, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#ffd54f';
            g.beginPath();
            g.moveTo(46, 26);
            g.lineTo(52, 42);
            g.lineTo(68, 44);
            g.lineTo(55, 54);
            g.lineTo(60, 70);
            g.lineTo(46, 61);
            g.lineTo(32, 70);
            g.lineTo(37, 54);
            g.lineTo(24, 44);
            g.lineTo(40, 42);
            g.closePath();
            g.fill();
        },
        false
    );
    const mat = (color, opt) =>
        new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, flatShading: true }, opt || {}));
    const tileMat = new THREE.MeshStandardMaterial({ color: 0xc4c8cf, map: RANGE_TILE_TEX, roughness: 0.7 });
    const tileDark = new THREE.MeshStandardMaterial({ color: 0xa2a7af, map: RANGE_TILE_TEX, roughness: 0.75 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: hazardTex, roughness: 0.7 });
    const meshMat = new THREE.MeshStandardMaterial({
        color: 0x6f747d,
        map: meshTex,
        alphaTest: 0.5,
        roughness: 0.55,
        metalness: 0.2,
        side: THREE.DoubleSide,
    });
    const grateMat = new THREE.MeshStandardMaterial({
        color: 0x7a808a,
        map: grateTex,
        alphaTest: 0.5,
        roughness: 0.5,
        metalness: 0.2,
        side: THREE.DoubleSide,
    });
    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: asphaltTex, roughness: 0.92 });
    const paveMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: paveTex, roughness: 0.9 });
    const curbMat = mat(0xb7bbc2),
        concrete = mat(0x9da2aa),
        concreteDark = mat(0x6f747c);
    const pylonMat = mat(0x3a3f48, { roughness: 0.7 }),
        pylonDark = mat(0x2c3038, { roughness: 0.75 });
    const steel = mat(0x5d636d, { roughness: 0.5 }),
        steelDark = mat(0x26292f, { roughness: 0.55 });
    const lineWhite = mat(0xeef0ee, { roughness: 0.9 }),
        lineYellow = mat(0xe8b632, { roughness: 0.85 });
    const cableMat = mat(0x8a9099, { roughness: 0.45, flatShading: false });
    const screenMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: screenTex,
        emissive: 0xffffff,
        emissiveMap: screenTex,
        emissiveIntensity: 0.55,
        roughness: 0.4,
    });
    const lampGlow = new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xfff0c8, emissiveIntensity: 1.2 });
    const busYellow = mat(0xffcc22, { roughness: 0.4, emissive: 0x3a2800 }),
        busBlue = mat(0x2f78e8, { roughness: 0.4, emissive: 0x081a3a }),
        busGlass = mat(0x3567c2, { roughness: 0.2, emissive: 0x0c1d44 });
    const busDark = mat(0x22252b, { roughness: 0.6 }),
        busTire = mat(0x15161a, { roughness: 0.9 }),
        busLight = new THREE.MeshStandardMaterial({ color: 0xfff4c0, emissive: 0xffe9a0, emissiveIntensity: 0.6 });
    const busAdMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: busAdTex, roughness: 0.5 });
    const signMats = [signGreen, signBlue, signOrange].map(
        (t) =>
            new THREE.MeshStandardMaterial({
                color: 0xffffff,
                map: t,
                roughness: 0.6,
                emissive: 0xffffff,
                emissiveMap: t,
                emissiveIntensity: 0.12,
            })
    );
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x6893b5, roughness: 0.35, metalness: 0.1 });
    const hillMat = mat(0x7fa86a, { roughness: 0.95 }),
        hillMat2 = mat(0x6c9a5c, { roughness: 0.95 });
    const cityMat = mat(0xb3c6d8, { roughness: 0.9, flatShading: false }),
        cityMat2 = mat(0xa4b9cf, { roughness: 0.9, flatShading: false });

    const geoCache = new Map();
    function boxGeo(w, h, d, period) {
        const key = w.toFixed(3) + ',' + h.toFixed(3) + ',' + d.toFixed(3) + ',' + (period || 0);
        let g = geoCache.get(key);
        if (g) return g;
        g = new THREE.BoxGeometry(w, h, d);
        if (period) {
            const uv = g.attributes.uv;
            const us = [d, d, w, w, w, w],
                vs = [h, h, d, d, h, h];
            for (let f = 0; f < 6; f++)
                for (let k = 0; k < 4; k++) {
                    const i = f * 4 + k;
                    uv.setXY(i, (uv.getX(i) * us[f]) / period, (uv.getY(i) * vs[f]) / period);
                }
            uv.needsUpdate = true;
        }
        geoCache.set(key, g);
        return g;
    }
    const periodOf = (m) =>
        m === tileMat || m === tileDark
            ? 2
            : m === hazardMat
              ? 0.8
              : m === meshMat
                ? 0.5
                : m === grateMat
                  ? 0.6
                  : m === paveMat
                    ? 2
                    : m === asphaltMat
                      ? 6
                      : 0;

    function solidBox(x, y0, z, w, h, d, material) {
        const m = new THREE.Mesh(boxGeo(w, h, d, periodOf(material)), material);
        m.position.set(x, y0 + h / 2, z);
        m.castShadow = true;
        m.receiveShadow = true;
        duelBridgeGroup.add(m);
        registerColliderInto(bridgeColliders, x, y0, z, w, h, d);
        return m;
    }

    function decorBox(x, y0, z, w, h, d, material, rotY, shadow) {
        const m = new THREE.Mesh(boxGeo(w, h, d, periodOf(material)), material);
        m.position.set(x, y0 + h / 2, z);
        if (rotY) m.rotation.y = rotY;
        m.castShadow = shadow !== false;
        m.receiveShadow = true;
        bridgeDecorGroup.add(m);
        return m;
    }
    function decorMesh(geo, material, x, y, z, shadow) {
        const m = new THREE.Mesh(geo, material);
        m.position.set(x, y, z);
        m.castShadow = shadow !== false;
        m.receiveShadow = true;
        bridgeDecorGroup.add(m);
        return m;
    }
    function sym(fn) {
        fn(1);
        fn(-1);
    }

    function longDecor(x, y0, w, h, z0, z1, material) {
        const n = Math.max(1, Math.ceil((z1 - z0) / 20)),
            L = (z1 - z0) / n;
        for (let i = 0; i < n; i++) decorBox(x, y0, z0 + (i + 0.5) * L, w, h, L, material, 0, false);
    }

    function rotBlock(x, y0, z, L, H, W, ry, material, band) {
        const m = new THREE.Mesh(boxGeo(L, H, W, periodOf(material)), material);
        m.position.set(x, y0 + H / 2, z);
        m.rotation.y = ry;
        m.castShadow = true;
        m.receiveShadow = true;
        duelBridgeGroup.add(m);
        if (band) {
            const b = new THREE.Mesh(boxGeo(L + 0.024, 0.32, W + 0.024, 0.8), hazardMat);
            b.position.set(x, y0 + 0.16, z);
            b.rotation.y = ry;
            b.receiveShadow = true;
            bridgeDecorGroup.add(b);
        }
        rotColliders(x, y0, z, L, H, W, ry);
        return m;
    }
    function rotColliders(x, y0, z, L, H, W, ry) {
        const ax = Math.cos(ry),
            az = -Math.sin(ry),
            bx = Math.sin(ry),
            bz = Math.cos(ry);
        const S = 0.45,
            nL = Math.max(1, Math.round(L / S)),
            nW = Math.max(1, Math.round(W / S));
        const sl = L / nL,
            sw = W / nW;
        const ex = (Math.abs(ax) * sl + Math.abs(bx) * sw) * 0.82,
            ez = (Math.abs(az) * sl + Math.abs(bz) * sw) * 0.82;
        for (let i = 0; i < nL; i++)
            for (let j = 0; j < nW; j++) {
                const u = -L / 2 + (i + 0.5) * sl,
                    v = -W / 2 + (j + 0.5) * sw;
                registerColliderInto(bridgeColliders, x + ax * u + bx * v, y0, z + az * u + bz * v, ex, H, ez);
            }
    }

    function block(x, z, w, h, d, material, y0) {
        const m = solidBox(x, y0 || 0, z, w, h, d, material || tileMat);
        decorBox(x, y0 || 0, z, w + 0.024, Math.min(0.32, h * 0.3), d + 0.024, hazardMat, 0, false);
        return m;
    }

    const wedgeCache = new Map();
    function wedgeGeo(L, W, H) {
        const key = L + ',' + W + ',' + H;
        if (wedgeCache.has(key)) return wedgeCache.get(key);
        const w = W / 2;
        const A = [0, 0, -w],
            Bv = [0, 0, w],
            C = [L, 0, -w],
            D = [L, 0, w],
            E = [L, H, -w],
            F = [L, H, w];
        const tris = [A, Bv, F, A, F, E, A, C, D, A, D, Bv, C, E, F, C, F, D, A, E, C, Bv, D, F];
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));

        const pos = g.attributes.position,
            uv = new Float32Array(pos.count * 2);
        for (let i = 0; i < pos.count; i++) {
            uv[i * 2] = (pos.getX(i) + pos.getY(i) * 0.6) / 2;
            uv[i * 2 + 1] = (pos.getZ(i) + pos.getY(i) * 0.8) / 2;
        }
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        g.computeVertexNormals();
        wedgeCache.set(key, g);
        return g;
    }
    const rotOfDir = (dx, dz) => (dx > 0 ? 0 : dx < 0 ? Math.PI : dz > 0 ? -Math.PI / 2 : Math.PI / 2);

    function ramp(x0, z0, dx, dz, L, W, H, material) {
        const m = new THREE.Mesh(wedgeGeo(L, W, H), material || tileMat);
        m.position.set(x0, 0, z0);
        m.rotation.y = rotOfDir(dx, dz);
        m.castShadow = true;
        m.receiveShadow = true;
        duelBridgeGroup.add(m);
        const n = Math.ceil(H / 0.22),
            run = L / n,
            rise = H / n;
        for (let k = 1; k <= n; k++) {
            const t = (k - 0.5) * run,
                top = k === n ? H : (k - 0.5) * rise;
            if (dx !== 0) registerColliderInto(bridgeColliders, x0 + dx * t, 0, z0, run, top, W);
            else registerColliderInto(bridgeColliders, x0, 0, z0 + dz * t, W, top, run);
        }
        return m;
    }

    function fence(x0, z0, x1, z1, y0, baseH, meshH, col) {
        const len = Math.hypot(x1 - x0, z1 - z0),
            alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
        const cx = (x0 + x1) / 2,
            cz = (z0 + z1) / 2,
            T = 0.36;
        const W = alongX ? len : T,
            D = alongX ? T : len;
        if (baseH > 0) {
            const b = new THREE.Mesh(boxGeo(W, baseH, D, 0), curbMat);
            b.position.set(cx, y0 + baseH / 2, cz);
            b.castShadow = true;
            b.receiveShadow = true;
            duelBridgeGroup.add(b);
        }
        decorBox(cx, y0 + baseH, cz, alongX ? len : 0.02, meshH, alongX ? 0.02 : len, meshMat, 0, false);
        decorBox(
            cx,
            y0 + baseH + meshH - 0.03,
            cz,
            alongX ? len - 0.03 : 0.08,
            0.08,
            alongX ? 0.08 : len - 0.03,
            steel,
            0,
            false
        );
        decorBox(
            cx,
            y0 + baseH + 0.02,
            cz,
            alongX ? len - 0.05 : 0.06,
            0.05,
            alongX ? 0.06 : len - 0.05,
            steel,
            0,
            false
        );
        const n = Math.max(1, Math.round(len / 2.5));
        for (let i = 0; i <= n; i++) {
            const t = i / n;
            decorBox(x0 + (x1 - x0) * t, y0 + baseH, z0 + (z1 - z0) * t, 0.1, meshH - 0.005, 0.1, steelDark, 0, false);
        }
        if (col !== false) registerColliderInto(bridgeColliders, cx, y0, cz, W, baseH + meshH, D);
    }

    const lampPoleGeo = new THREE.CylinderGeometry(0.09, 0.13, 7.2, 8);
    const lampArmGeo = new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6);
    function lamp(x, z, dir, collide) {
        decorMesh(lampPoleGeo, steelDark, x, 3.6 + WH, z);
        const arm = decorMesh(lampArmGeo, steelDark, x + dir * 1.05, 7.35 + WH, z);
        arm.rotation.z = Math.PI / 2 - dir * 0.22;
        const bend = decorMesh(lampArmGeo, steelDark, x + dir * 0.12, 7.0 + WH, z, false);
        bend.scale.set(1, 0.32, 1);
        bend.rotation.z = -dir * 0.6;
        decorBox(x + dir * 2.15, 7.42 + WH, z, 0.7, 0.16, 0.32, steelDark);
        decorBox(x + dir * 2.15, 7.38 + WH, z, 0.6, 0.04, 0.24, lampGlow, 0, false);
        if (collide) registerColliderInto(bridgeColliders, x, 0, z, 0.26, 7.2 + WH, 0.26);
    }

    const FAR = 230;
    {
        const SEG = 23;
        const g = new THREE.PlaneGeometry(RX * 2, (FAR * 2) / SEG);
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * RX * 2) / 6, (uv.getY(i) * FAR * 2) / SEG / 6);
        for (let i = 0; i < SEG; i++) {
            const road = new THREE.Mesh(g, asphaltMat);
            road.rotation.x = -Math.PI / 2;
            road.receiveShadow = true;
            road.position.z = -FAR + ((i + 0.5) * FAR * 2) / SEG;
            duelBridgeGroup.add(road);
        }

        for (const sx of [-1, 1]) {
            const cx = sx * (RX + (HX - RX) / 2),
                w = HX - RX;
            const inMesh = new THREE.Mesh(boxGeo(w, WH, HZ * 2, 2), paveMat);
            inMesh.position.set(cx, WH / 2, 0);
            inMesh.receiveShadow = true;
            duelBridgeGroup.add(inMesh);
            registerColliderInto(bridgeColliders, cx, 0, 0, w, WH, HZ * 2);
            longDecor(cx, 0, w, WH, HZ, FAR, paveMat);
            longDecor(cx, 0, w, WH, -FAR, -HZ, paveMat);

            longDecor(sx * (RX + 0.108), 0, 0.24, WH + 0.012, -FAR, FAR, curbMat);

            longDecor(sx * (HX + 1.3), -2.6, 2.6, 2.6 + WH, -FAR, FAR, concrete);
            longDecor(sx * (HX + 2.66), -2.9, 0.12, 0.3, -FAR, FAR, concreteDark);
        }
        longDecor(0, -3.2, RX * 2 + 0.2, 3.2 - 0.05, -FAR, FAR, concreteDark);

        const dashL = 3,
            gapL = 4;
        for (const x of [-7.4, -3.9, 3.9, 7.4]) {
            for (let z = -FAR + 2.3; z < FAR - 2; z += dashL + gapL) {
                if (Math.abs(z + dashL / 2) < HZ + 4 && Math.abs(z + dashL / 2) > HZ - 1) continue;
                decorBox(x, 0.003, z + dashL / 2, 0.16, 0.012, dashL, lineWhite, 0, false);
            }
        }
        for (const sx of [-1, 1]) {
            longDecor(sx * 10.6, 0.003, 0.18, 0.012, -FAR, FAR, lineWhite);
            longDecor(sx * 0.62, 0.003, 0.14, 0.012, -FAR, FAR, lineYellow);
        }
    }

    for (const sx of [-1, 1]) {
        for (let z = -FAR; z < FAR - 1; z += 20)
            fence(sx * (HX + 0.18), z, sx * (HX + 0.18), Math.min(FAR, z + 20), 0, 0.9, 1.7, false);
        registerColliderInto(bridgeColliders, sx * (HX + 0.18), 0, 0, 0.36, 2.6, HZ * 2 + 2);
        registerColliderInto(bridgeColliders, sx * (HX + 0.7), 2.6, 0, 1.0, 40, HZ * 2 + 2);
    }
    sym((s) => {
        const z = s * (HZ + 0.4);

        for (let i = 0; i < 6; i++) {
            const x = -RX + 1.0 + i * ((RX * 2 - 2) / 5);
            block(x, z, 2.3, 1.15, 0.8, tileMat);
        }
        decorBox(0, 0, z, RX * 2 - 0.2, 1.0, 0.5, concrete, 0, false);
        fence(-HX + 0.03, z + s * 0.5, HX - 0.03, z + s * 0.5, 0, 0, 3.4);
        registerColliderInto(bridgeColliders, 0, 0, z + s * 0.5, HX * 2 + 2, 42, 1.2);
    });

    {
        const P = B.pylonW,
            PH = B.pylonH;
        sym((s) => {
            for (const sx of [-1, 1]) {
                const x = sx * B.pylonX,
                    z = s * -B.pylonZ;
                solidBox(x, 0, z, P, PH, P, pylonMat);
                decorBox(x, 0, z, P + 0.2, 1.2, P + 0.2, pylonDark, 0, false);
                decorBox(x - sx * (P / 2 + 0.006), 0.5, z, 0.012, 0.6, P * 0.8, hazardMat, 0, false);
            }

            for (const y of [46, 66]) decorBox(0, y, s * -B.pylonZ, B.pylonX * 2 + P - 0.04, 3.2, P * 0.9, pylonMat);
        });

        const cab = new THREE.CylinderGeometry(0.07, 0.07, 1, 5);
        const up = new THREE.Vector3(0, 1, 0),
            dv = new THREE.Vector3(),
            q = new THREE.Quaternion();
        const cable = (x0, y0, z0, x1, y1, z1) => {
            dv.set(x1 - x0, y1 - y0, z1 - z0);
            const len = dv.length();
            dv.divideScalar(len);
            const m = new THREE.Mesh(cab, cableMat);
            m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
            q.setFromUnitVectors(up, dv);
            m.quaternion.copy(q);
            m.scale.set(1, len, 1);
            m.castShadow = false;
            m.receiveShadow = false;
            bridgeDecorGroup.add(m);
        };
        const towers = [
            [-B.pylonZ, -1],
            [B.pylonZ, 1],
            [-150, -1],
            [150, 1],
        ];
        for (const [tz, outward] of towers) {
            for (const sx of [-1, 1]) {
                const tx = sx * B.pylonX,
                    far = Math.abs(tz) > 100;
                if (far) {
                    decorBox(tx, -3, tz, B.pylonW, B.pylonH + 3, B.pylonW, pylonMat);
                    if (sx === 1)
                        for (const y of [46, 66])
                            decorBox(0, y, tz, B.pylonX * 2 + B.pylonW - 0.04, 3.2, B.pylonW * 0.9, pylonMat);
                }
                for (let k = 0; k < 9; k++) {
                    const ty = 40 + k * 3.2;
                    const ax = sx * 16.4;
                    cable(tx + sx * 0.9, ty, tz, ax, 0.6, tz + outward * (8 + k * 9));
                    if (Math.abs(tz) < 100 || k < 7)
                        cable(
                            tx + sx * 0.9,
                            ty,
                            tz,
                            ax,
                            0.6,
                            tz - outward * (Math.min(B.pylonZ - 1.5, 2 + k * 1.3) + (far ? 50 + k * 8 : 0))
                        );
                }
            }
        }
    }

    sym((s) => {
        const zc = s * -B.bunkerZ,
            BH = B.bunkerH;

        solidBox(0, 0, zc, 6, BH, 3, tileMat);
        decorBox(0, 0, zc, 6.024, 0.32, 3.024, hazardMat, 0, false);
        ramp(0, zc + s * (1.5 + 4.6), 0, -s, 4.6, 3.2, BH, tileDark);
        sym2((sx) => {
            ramp(sx * (3 + 1.4), zc, -sx, 0, 1.4, 2.6, BH * 0.85, tileDark);

            solidBox(sx * 2.45, BH, zc + s * 1.2, 1.1, 1.0, 0.5, tileMat);
        });

        solidBox(0, BH, zc - s * 1.25, 3.6, 1.7, 0.4, steelDark);
        const scr = decorBox(0, BH + 0.15, zc - s * 1.04, 3.2, 1.4, 0.02, screenMat, s > 0 ? 0 : Math.PI, false);
        scr.position.z = zc - s * 1.03;

        const gz = s * -B.gantryZ,
            GT = B.gantryTop;
        solidBox(0, GT - 0.3, gz, HX * 2, 0.3, 2.6, steel);
        decorBox(0, GT + 0.002, gz, HX * 2 - 0.1, 0.012, 2.5, grateMat, 0, false);
        for (const e of [-1, 1]) {
            const rz = gz + e * 1.26;

            if (e === s) fence(-11.4, rz, 11.4, rz, GT, 0.0, 1.15);
            else fence(-HX + 0.2, rz, HX - 0.2, rz, GT, 0.0, 1.15);
            decorBox(0, GT - 0.75, rz + e * 0.04, HX * 2, 0.45, 0.12, steelDark);
        }
        for (const sx of [-1, 1]) {
            solidBox(sx * 10.6, 0, gz, 0.6, GT - 0.3, 0.6, steelDark);

            const sxc = sx * 13.1,
                n = Math.round(GT / 0.3),
                run = 0.56;
            const zTop = gz + s * 1.3;
            for (let i = 0; i < n - 1; i++) {
                const h = 0.3 * (i + 1),
                    zz = zTop + s * (n - 1 - i - 0.5) * run;
                solidBox(sxc, 0, zz, 3.0, h, run + 0.01, steel);
                decorBox(sxc, h + 0.002, zz, 2.96, 0.012, run - 0.04, grateMat, 0, false);
            }

            const zLow = zTop + s * (n - 1) * run;
            const stringer = decorBox(sx * 11.55, 0, (zTop + zLow) / 2, 0.1, 0.1, 1, steelDark);
            const len = Math.hypot(GT, (n - 1) * run);
            stringer.scale.set(1, 1, len);
            stringer.position.y = GT / 2 + 0.6;
            stringer.rotation.x = s * Math.atan2(GT, (n - 1) * run);
            const sideP = decorBox(sx * 11.58, 0, (zTop + zLow) / 2, 0.02, 1, 1, meshMat, 0, false);
            sideP.scale.set(1, 1.0, len);
            sideP.position.y = GT / 2 + 0.05;
            sideP.rotation.x = stringer.rotation.x;
        }

        decorBox(0, GT - 1.25, gz + s * 1.36, 3.4, 0.8, 0.1, steelDark);
        const sg = decorBox(0, GT - 1.2, gz + s * 1.42, 3.2, 0.7, 0.02, hazardMat, 0, false);
        sg.position.z = gz + s * 1.42;
    });
    function sym2(fn) {
        fn(1);
        fn(-1);
    }

    sym((s) => {
        const P = (x, z) => [s * x, s * z];
        let [x, z] = [0, 0];

        for (const [z0, z1] of [
            [-15.2, -12.4],
            [-10.8, -6.4],
        ]) {
            const zc = (s * (z0 + z1)) / 2,
                L = z1 - z0;
            solidBox(0, 0, zc, 0.7, 0.85, L, curbMat);
            decorBox(0, 0.85, zc, 0.5, 0.06, L - 0.1, lineYellow, 0, false);
        }

        [x, z] = P(-7.2, -17.2);
        block(x, z, 2.6, 1.8, 2.6);
        [x, z] = P(-9.0, -15.3);
        block(x, z, 1.2, 1.2, 1.2, tileDark);

        [x, z] = P(7.6, -18);
        block(x, z, 2.0, 2.7, 2.0);

        [x, z] = P(9.6, -11.8);
        rotBlock(x, 0, z, 2.6, 2.3, 2.0, 0.62, tileMat, true);

        [x, z] = P(-3.2, -14.2);
        block(x, z, 1.2, 1.2, 1.2, tileDark);
        [x, z] = P(-3.2, -14.2);
        solidBox(x, 1.2, z, 1.0, 0.9, 1.0, tileMat);

        [x, z] = P(4.8, -8.6);
        rotBlock(x, 0, z, 3.4, 1.5, 0.9, 0.55, tileMat, true);
        [x, z] = P(-8.8, -6.4);
        rotBlock(x, 0, z, 3.0, 2.2, 0.9, -0.7, tileMat, true);

        [x, z] = P(3.0, -4.6);
        block(x, z, 1.6, 1.3, 1.6, tileDark);

        [x, z] = P(-5.6, -10.6);
        solidBox(x, 0, z, 3.2, 1.0, 0.6, curbMat);
        decorBox(x, 0, z, 3.224, 0.3, 0.624, hazardMat, 0, false);

        [x, z] = P(1.8, -11.5);
        {
            const c = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 1.0, 12), tileMat);
            c.position.set(x, 0.5, z);
            c.castShadow = true;
            c.receiveShadow = true;
            duelBridgeGroup.add(c);
            registerColliderInto(bridgeColliders, x, 0, z, 1.1, 1.0, 1.1);
            decorMesh(new THREE.CylinderGeometry(0.3, 0.36, 0.28, 10), steelDark, x, 1.14, z);
        }

        {
            const sx = s;
            solidBox(sx * 11.75, WH, 0, 0.4, 1.25, 3.0, tileMat);
            decorBox(sx * 11.75, WH, 0, 0.424, 0.3, 3.024, hazardMat, 0, false);
            for (const ez of [-1, 1]) solidBox(sx * 13.3, WH, ez * 2.9 * s, 2.8, 2.6, 0.5, tileDark);
            decorBox(sx * 13.3, WH + 2.6, 0, 3.4, 0.16, 6.4, steelDark);
            for (const ez of [-1, 1]) decorBox(sx * 11.9, WH, ez * 2.9, 0.12, 2.57, 0.12, steelDark);
            const ks = decorBox(sx * 13.3, WH + 1.0, -2.62 * s, 1.6, 0.9, 0.02, screenMat, 0, false);
            ks.rotation.y = s > 0 ? 0 : Math.PI;
        }

        for (const sx of [-1, 1]) for (const lz of [-17, -5.5]) lamp(sx * 14.5, s * lz, -sx, true);
    });

    for (const sx of [-1, 1])
        for (let z = 40; z < FAR; z += 18) {
            lamp(sx * 14.5, z, -sx, false);
            lamp(sx * 14.5, -z, -sx, false);
        }

    {
        const cx = 0.3,
            cz = 0.4,
            ry = 0.36,
            L = 11.2,
            W = 2.6,
            H = 3.15;
        const ax = Math.cos(ry),
            az = -Math.sin(ry),
            bx = Math.sin(ry),
            bz = Math.cos(ry);

        const part = (u, y0, v, l, h, w, m, solid) => {
            const mesh = new THREE.Mesh(boxGeo(l, h, w, 0), m);
            mesh.position.set(cx + ax * u + bx * v, y0 + h / 2, cz + az * u + bz * v);
            mesh.rotation.y = ry;
            mesh.castShadow = solid !== false;
            mesh.receiveShadow = true;
            (solid === false ? bridgeDecorGroup : duelBridgeGroup).add(mesh);
            return mesh;
        };
        part(0, 0.45, 0, L - 0.8, 1.15, W, busYellow);
        part(0, 1.6, 0, L - 0.8, 1.05, W - 0.02, busGlass);
        part(0, 2.65, 0, L - 0.8, 0.32, W, busYellow);
        part(0, 2.97, 0, L - 0.8, 0.18, W - 0.36, busYellow);
        const edge = new THREE.CylinderGeometry(0.18, 0.18, L - 0.8, 10);
        for (const e of [-1, 1]) {
            const m = new THREE.Mesh(edge, busYellow);
            m.position.set(cx + bx * e * (W / 2 - 0.18), 2.97, cz + bz * e * (W / 2 - 0.18));
            m.rotation.set(0, ry, 0);
            m.rotateZ(Math.PI / 2);
            m.castShadow = true;
            m.receiveShadow = true;
            duelBridgeGroup.add(m);
        }
        for (const e of [-1, 1]) {
            part(e * (L / 2 - 0.4), 0.45, 0, 0.8, 2.6, W - 0.04, busBlue);
            part(e * (L / 2 + 0.005), 1.55, 0, 0.03, 1.1, W - 0.5, busGlass, false);
            for (const v of [-0.85, 0.85]) part(e * (L / 2 + 0.02), 0.8, v, 0.04, 0.22, 0.4, busLight, false);
            part(e * (L / 2 - 0.1), 0.25, 0, 0.3, 0.32, W - 0.1, busDark, false);
        }
        part(-1.4, 3.15, 0, 3.4, 0.28, 1.5, busDark);
        part(2.6, 3.15, 0, 0.8, 0.12, 0.8, busDark, false);
        part(-4.0, 3.15, 0, 0.8, 0.12, 0.8, busDark, false);
        part(0, 1.68, 0, L - 0.9, 0.06, W + 0.02, busYellow, false);
        for (const e of [-1, 1]) part(1.2, 0.6, e * (W / 2 + 0.006), 4.2, 0.85, 0.012, busAdMat, false);

        const tire = new THREE.CylinderGeometry(0.5, 0.5, 0.34, 14);
        for (const u of [-3.6, 3.4])
            for (const e of [-1, 1]) {
                const t = new THREE.Mesh(tire, busTire);
                t.position.set(cx + ax * u + bx * e * (W / 2 - 0.12), 0.5, cz + az * u + bz * e * (W / 2 - 0.12));
                t.rotation.set(Math.PI / 2, 0, 0);
                t.rotation.order = 'YXZ';
                t.rotation.y = ry;
                t.castShadow = true;
                bridgeDecorGroup.add(t);
            }
        rotColliders(cx, 0, cz, L, H, W, ry);
        BRIDGE.bus = { cx, cz, ry, L, W };
    }

    sym((s) => {
        const z = s * -46;
        for (const sx of [-1, 1]) decorBox(sx * 9.5, 0, z, 0.45, 7.2, 0.45, steelDark);
        decorBox(0, 6.4, z, 19.5, 0.5, 0.5, steelDark);
        const order = s > 0 ? [0, 1, 2] : [2, 1, 0];
        [-3.2, 0, 3.2].forEach((x, i) => {
            const m = new THREE.Mesh(boxGeo(2.8, 2.1, 0.08, 0), [
                steel,
                steel,
                steel,
                steel,
                s > 0 ? signMats[order[i]] : steel,
                s > 0 ? steel : signMats[order[i]],
            ]);
            m.position.set(x, 5.2, z + s * 0.32);
            m.castShadow = true;
            m.userData.noMerge = true;
            bridgeDecorGroup.add(m);
        });
    });

    {
        const water = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100, 12, 12), waterMat);
        water.rotation.x = -Math.PI / 2;
        water.position.y = -36;
        water.userData.noMerge = true;
        bridgeDecorGroup.add(water);

        for (const z of [-B.pylonZ, B.pylonZ, -150, 150])
            for (const sx of [-1, 1])
                decorBox(sx * B.pylonX, -36, z, B.pylonW + 0.6, 33, B.pylonW + 0.6, pylonDark, 0, false);

        const hillGeo = new THREE.IcosahedronGeometry(1, 1);
        for (let i = 0; i < 16; i++) {
            const side = i % 2 ? 1 : -1,
                x = side * (200 + rnd() * 150),
                z = -300 + rnd() * 600;
            const h = decorMesh(hillGeo, i % 3 ? hillMat : hillMat2, x, -36, z, false);
            h.scale.set(60 + rnd() * 90, 30 + rnd() * 50, 60 + rnd() * 80);
        }

        for (let i = 0; i < 46; i++) {
            const w = 12 + rnd() * 22,
                h = 18 + rnd() * 110,
                x = -200 + rnd() * 400,
                z = 300 + rnd() * 100;
            decorBox(x, -36, z, w, h + 36, w * (0.7 + rnd() * 0.6), i % 2 ? cityMat : cityMat2, 0, false);
        }
        for (let i = 0; i < 6; i++) {
            const h = decorMesh(hillGeo, hillMat2, -200 + i * 80, -36, -360 - rnd() * 40, false);
            h.scale.set(80, 40 + rnd() * 50, 50);
        }

        const R = 470;
        const geo = new THREE.SphereGeometry(R, 32, 16);
        const pos = geo.attributes.position,
            col = new Float32Array(pos.count * 3);
        const top = new THREE.Color(0x4f8fd6),
            hor = new THREE.Color(BRIDGE_SKY_COLOR),
            low = new THREE.Color(0x9fbcd2),
            c = new THREE.Color();
        for (let i = 0; i < pos.count; i++) {
            const t = pos.getY(i) / R;
            if (t > 0) c.copy(hor).lerp(top, Math.pow(t, 0.6));
            else c.copy(hor).lerp(low, Math.min(1, -t * 4));
            col[i * 3] = c.r;
            col[i * 3 + 1] = c.g;
            col[i * 3 + 2] = c.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const dome = new THREE.Mesh(
            geo,
            new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })
        );
        dome.renderOrder = -1;
        dome.userData.noMerge = true;
        dome.raycast = () => {};
        bridgeDecorGroup.add(dome);
        const cloudMat = createCloudMaterial(createCloudAlphaTexture(rnd, 26, 50, 46, 18, 32), 0.9);
        for (let i = 0; i < 22; i++) {
            const a = rnd() * Math.PI * 2,
                d = 300 + rnd() * 140;
            const sp = new THREE.Sprite(cloudMat);
            sp.position.set(Math.cos(a) * d, 40 + rnd() * 90, Math.sin(a) * d);
            const sc = 90 + rnd() * 110;
            sp.scale.set(sc, sc * 0.45, 1);
            sp.raycast = () => {};
            bridgeDecorGroup.add(sp);
        }
    }
    mergeTouchingColliders(bridgeColliders);
}
