function lobbyRoomCeilingAt(x, z) {
    const B = BREAK,
        inR = (x0, x1, z0, z1) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
    if (inR(B.xBack, B.xIn, B.zMin, B.zMax)) return B.height;
    if (inR(SMOKE_ROOM.x0, SMOKE_ROOM.x1, B.zMax, SMOKE_ROOM.z1)) return B.height;
    if (inR(FOOD_ROOM.x0, B.xIn, B.zMax, FOOD_ROOM.z1)) return B.height;
    if (inR(FOOD_ROOM.wx0, FOOD_ROOM.x0, FOOD_ROOM.zw, FOOD_ROOM.z1)) return B.height;
    return Infinity;
}

function lobbyBuildBreakRoom() {
    const B = BREAK,
        S = B.scale;
    const roomW = B.xIn - B.xBack,
        roomD = B.zMax - B.zMin,
        H = B.height;
    const midX = (B.xIn + B.xBack) / 2,
        midZ = (B.zMin + B.zMax) / 2;
    const M = (color, rough, metal) =>
        new THREE.MeshStandardMaterial({
            color: color,
            roughness: rough === undefined ? 0.7 : rough,
            metalness: metal === undefined ? 0.1 : metal,
        });
    const add = (geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        lobbyGroup.add(m);
        return m;
    };
    const bx = (w, h, d, mat, x, y, z) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    const cyl = (rt, rb, h, mat, x, y, z, seg) => add(new THREE.CylinderGeometry(rt, rb, h, seg || 12), mat, x, y, z);
    const col = (cx, cz, w, d, h) =>
        lobbyColliders.push({
            minX: cx - w / 2,
            maxX: cx + w / 2,
            minY: 0,
            maxY: h,
            minZ: cz - d / 2,
            maxZ: cz + d / 2,
        });

    const wallMat = M(0xcfc9bd, 0.85, 0.05);
    const trimMat = M(0x3b4048, 0.6, 0.4);
    const metalMat = M(0xc9ccd2, 0.3, 0.9);

    const tileTex = lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = '#b9bdc4';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#c6cad1';
            ctx.fillRect(0, 0, w / 2, h / 2);
            ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
            ctx.strokeStyle = '#8f949c';
            ctx.lineWidth = 3;
            ctx.strokeRect(0, 0, w, h);
            ctx.beginPath();
            ctx.moveTo(w / 2, 0);
            ctx.lineTo(w / 2, h);
            ctx.moveTo(0, h / 2);
            ctx.lineTo(w, h / 2);
            ctx.stroke();
        },
        256,
        256
    );
    tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
    tileTex.repeat.set(roomW / (1.2 * S), roomD / (1.2 * S));
    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(roomW, roomD),
        new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.55, metalness: 0.1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(midX, 0.01, midZ);
    floor.receiveShadow = true;
    lobbyGroup.add(floor);

    bx(0.3, H + 0.2, roomD + 0.6, wallMat, B.xBack - 0.15, (H + 0.2) / 2, midZ);
    col(B.xBack - 0.15, midZ, 0.3, roomD + 0.6, H + 0.2);

    const SMK = { dX0: -18.4, dX1: -17.5, dH: 2.1 },
        FDR = { dX0: -13.5, dX1: -12.3, dH: 2.3 };
    const NSEGS = [
        [B.xBack, SMK.dX0],
        [SMK.dX1, FDR.dX0],
        [FDR.dX1, B.xIn],
    ];
    {
        const wz = B.zMin - 0.15;
        bx(roomW + 0.3, H + 0.2, 0.3, wallMat, midX - 0.15, (H + 0.2) / 2, wz);
        col(midX - 0.15, wz, roomW + 0.3, 0.3, H + 0.2);
        const nz = B.zMax + 0.15,
            nH = H + 0.2;
        for (const [a, b] of NSEGS) {
            bx(b - a, nH, 0.3, wallMat, (a + b) / 2, nH / 2, nz);
            col((a + b) / 2, nz, b - a, 0.3, nH);
        }
        for (const D of [SMK, FDR])
            bx(D.dX1 - D.dX0, nH - D.dH, 0.3, wallMat, (D.dX0 + D.dX1) / 2, D.dH + (nH - D.dH) / 2, nz);
    }
    bx(roomW + 0.45, 0.2, roomD + 0.6, M(0xe6e2d8, 0.9, 0), midX - 0.075, H + 0.1, midZ); // 東の端は壁の中で止める(壁の表と同じ面まで出すと、看板の上に薄緑の帯がちらつく)

    const gz0 = B.doorZ - B.doorW / 2,
        gz1 = B.doorZ + B.doorW / 2;
    bx(0.06, H, gz0 - B.zMin, wallMat, B.xIn - 0.03, H / 2, (B.zMin + gz0) / 2);
    bx(0.06, H, B.zMax - gz1, wallMat, B.xIn - 0.03, H / 2, (gz1 + B.zMax) / 2);
    bx(0.06, H - B.doorH, B.doorW, wallMat, B.xIn - 0.03, (H + B.doorH) / 2, B.doorZ);

    const baseMat = M(0x4a4f57, 0.6, 0.2),
        bh = 0.12 * S;
    bx(0.04, bh, roomD, baseMat, B.xBack + 0.02, bh / 2, midZ);
    bx(roomW, bh, 0.04, baseMat, midX, bh / 2, B.zMin + 0.02);
    for (const [a, b] of NSEGS) bx(b - a, bh, 0.04, baseMat, (a + b) / 2, bh / 2, B.zMax - 0.02);

    for (const pz of [gz0 + 0.03, gz1 - 0.03]) bx(0.7, B.doorH, 0.06, trimMat, B.wallX, B.doorH / 2, pz);
    bx(0.7, 0.06, B.doorW, trimMat, B.wallX, B.doorH - 0.03, B.doorZ);
    bx(0.7, 0.03, B.doorW, M(0x8a9099, 0.5, 0.7), B.wallX, 0.015, B.doorZ);

    const leafW = 1.86,
        leafT = 0.07;
    const pivot = new THREE.Group();
    pivot.position.set(B.wallX, 0, gz1 - 0.06);
    lobbyGroup.add(pivot);
    const leafMat = M(0xd9dcd8, 0.55, 0.25);
    const part = (w, h, d, mat, lx, ly, lz) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(lx, ly, lz);
        pivot.add(m);
        return m;
    };
    part(leafT, 1.1, leafW, leafMat, 0, 0.57, -leafW / 2);
    part(leafT, 0.22, leafW, leafMat, 0, 2.23, -leafW / 2);
    part(leafT, 1.0, 0.5, leafMat, 0, 1.62, -0.25);
    part(leafT, 1.0, 0.5, leafMat, 0, 1.62, -leafW + 0.25);
    part(leafT + 0.01, 0.16, leafW, trimMat, 0, 0.1, -leafW / 2);

    const meshTex = lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = 'rgba(176,232,190,0.40)';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = 'rgba(88,146,104,0.95)';
            ctx.lineWidth = 2.5;
            const s = 34;
            for (let i = -h; i < w + h; i += s) {
                ctx.beginPath();
                ctx.moveTo(i, 0);
                ctx.lineTo(i + h, h);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(i, h);
                ctx.lineTo(i + h, 0);
                ctx.stroke();
            }
            ctx.strokeStyle = 'rgba(64,104,76,1)';
            ctx.lineWidth = 8;
            ctx.strokeRect(0, 0, w, h);
        },
        256,
        298
    );
    const win = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 1.0),
        new THREE.MeshBasicMaterial({ map: meshTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    win.rotation.y = Math.PI / 2;
    win.position.set(0, 1.62, -0.93);
    pivot.add(win);

    for (const s of [1, -1]) {
        const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 16), metalMat);
        rose.rotation.z = Math.PI / 2;
        rose.position.set(s * (leafT / 2 + 0.006), 1.0, -leafW + 0.2);
        pivot.add(rose);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 8), metalMat);
        neck.rotation.z = Math.PI / 2;
        neck.position.set(s * (leafT / 2 + 0.04), 1.0, -leafW + 0.2);
        pivot.add(neck);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), metalMat);
        knob.position.set(s * (leafT / 2 + 0.08), 1.0, -leafW + 0.2);
        pivot.add(knob);
    }
    pivot.traverse((o) => {
        if (o.isMesh) {
            o.userData.noMerge = true;
            o.raycast = () => {};
        }
    });
    breakDoor.pivot = pivot;

    breakDoor.collider = { minX: B.xIn, maxX: B.wallX + 0.3, minY: 0, maxY: B.doorH, minZ: gz0, maxZ: gz1 };
    lobbyColliders.push(breakDoor.collider);

    const signTex = lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = '#07110c';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#8fe8a8';
            ctx.lineWidth = 6;
            ctx.strokeRect(6, 6, w - 12, h - 12);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#d6ffe2';
            ctx.font = 'bold 120px sans-serif';
            ctx.fillText('休憩所', w / 2, h / 2 - 22);
            ctx.fillStyle = '#8fe8a8';
            ctx.font = 'bold 44px sans-serif';
            ctx.fillText('BREAK ROOM', w / 2, h - 52);
        },
        640,
        256
    );
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.68), new THREE.MeshBasicMaterial({ map: signTex }));
    sign.rotation.y = Math.PI / 2;
    sign.position.set(B.wallX + 0.335, 3.05, B.doorZ);
    lobbyGroup.add(sign);
    lobbyAddFakeLight('wallX', '140,235,170', B.wallX + 0.32, 3.05, B.doorZ, 3.6, 1.6, 0.6);
    lobbyAddFakeLight('floor', '140,235,170', B.wallX + 2.4, 0.035, B.doorZ, 5.0, 4.0, 0.18);

    const O = { xBack: -18.9, zMin: 0.5, zMax: 8.5 };
    const FX = (x) => B.xIn + (x - B.xIn) * S;
    const FZ = (z) => B.doorZ + (z - B.doorZ) * S;
    const fbx = (w, h, d, mat, x, y, z) => bx(w * S, h * S, d * S, mat, FX(x), y * S, FZ(z));
    const fcyl = (rt, rb, h, mat, x, y, z, seg) => cyl(rt * S, rb * S, h * S, mat, FX(x), y * S, FZ(z), seg);
    const fsph = (r, mat, x, y, z, sy) => {
        const m = add(new THREE.SphereGeometry(r * S, 8, 6), mat, FX(x), y * S, FZ(z));
        m.scale.set(1, sy, 1);
        return m;
    };
    const fcol = (cx, cz, w, d, h) => col(FX(cx), FZ(cz), w * S, d * S, h * S);

    const panelMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff });
    for (const px of [-13.8, -17.4])
        for (const pz of [2.8, 6.2]) {
            bx(0.6 * S, 0.05, 2.0 * S, panelMat, FX(px), H - 0.03, FZ(pz));
        }

    const roomLight = new THREE.PointLight(
        BREAK_LIGHT.color,
        BREAK_LIGHT.intensity,
        BREAK_LIGHT.distance,
        BREAK_LIGHT.decay
    );
    roomLight.position.set(midX, H - BREAK_LIGHT.drop, midZ);
    lobbyGroup.add(roomLight);

    const topMat = M(0xd8d2c4, 0.6, 0.05),
        legMat = M(0x8a9099, 0.4, 0.7);
    const tx = -16.0,
        tz = B.doorZ;
    fbx(1.0, 0.05, 4.0, topMat, tx, 0.75, tz);
    for (const lx of [-0.42, 0.42])
        for (const lz of [-1.85, 1.85]) fbx(0.05, 0.73, 0.05, legMat, tx + lx, 0.365, tz + lz);
    fbx(0.9, 0.04, 0.04, legMat, tx, 0.3, tz - 1.85);
    fbx(0.9, 0.04, 0.04, legMat, tx, 0.3, tz + 1.85);
    fcol(tx, tz, 1.0, 4.0, 0.8);

    const cupMat = M(0xf4f4f0, 0.8, 0);
    for (const [cx, cz] of [
        [-0.2, -1.2],
        [0.15, -0.4],
        [-0.1, 1.4],
    ])
        fcyl(0.035, 0.027, 0.09, cupMat, tx + cx, 0.82, tz + cz, 10);
    fbx(0.22, 0.012, 0.3, M(0xd24a3a, 0.8, 0), tx + 0.1, 0.781, tz + 0.7);
    fbx(0.2, 0.01, 0.28, M(0x3a78d2, 0.8, 0), tx + 0.12, 0.79, tz + 0.72);
    fcyl(0.06, 0.05, 0.1, M(0xe8e4dc, 0.6, 0), tx, 0.825, tz + 0.1, 12);
    fsph(0.1, M(0x2f8a3e, 0.8, 0), tx, 0.95, tz + 0.1, 0.8);

    const chairBlue = M(0x2a68d8, 0.5, 0.05),
        chairMetal = M(0x9aa0a8, 0.35, 0.8);
    function chair(cx, cz, backDir) {
        fbx(0.44, 0.035, 0.42, chairBlue, cx, 0.44, cz);
        fbx(0.03, 0.26, 0.42, chairBlue, cx + backDir * 0.205, 0.64, cz);
        for (const lx of [-0.19, 0.19])
            for (const lz of [-0.18, 0.18]) fbx(0.025, 0.43, 0.025, chairMetal, cx + lx, 0.215, cz + lz);
        fbx(0.025, 0.025, 0.36, chairMetal, cx - 0.19, 0.2, cz);
        fbx(0.025, 0.025, 0.36, chairMetal, cx + 0.19, 0.2, cz);
        fbx(0.025, 0.25, 0.025, chairMetal, cx + backDir * 0.205, 0.54, cz - 0.17);
        fbx(0.025, 0.25, 0.025, chairMetal, cx + backDir * 0.205, 0.54, cz + 0.17);
        fcol(cx, cz, 0.46, 0.44, 0.9);

        lobbySeats.push({
            cx: FX(cx),
            x: FX(cx) + backDir * (0.19 * S - 0.185),
            z: FZ(cz),
            y: (0.44 + 0.0175) * S,
            yaw: backDir > 0 ? -Math.PI / 2 : Math.PI / 2,
            backDir: backDir,
            range: 1.15 * S,
        });
    }
    for (const cz of [3.0, 4.0, 5.0, 6.0]) chair(tx + 1.2, cz, 1);
    for (const [cx, cz] of [
        [tx - 1.2, 3.0],
        [tx - 1.45, 4.1],
        [tx - 1.2, 5.0],
        [tx - 1.2, 6.0],
    ])
        chair(cx, cz, -1);

    const potMat = M(0xb5653a, 0.8, 0),
        leafG = [M(0x2f7a3c, 0.8, 0), M(0x3f9a4a, 0.8, 0), M(0x256b34, 0.8, 0)];
    function plant(px, pz, sc) {
        fcyl(0.19 * sc, 0.14 * sc, 0.38 * sc, potMat, px, 0.19 * sc, pz, 14);
        fcyl(0.17 * sc, 0.17 * sc, 0.02, M(0x3a2c22, 1, 0), px, 0.37 * sc, pz, 14);
        fcyl(0.025, 0.03, 0.9 * sc, M(0x6b4a30, 0.9, 0), px, 0.38 * sc + 0.45 * sc, pz, 6);
        for (let i = 0; i < 8; i++) {
            const a = i * 2.4,
                r = 0.2 * sc * (0.6 + (i % 3) * 0.25),
                y = (0.62 + 0.09 * i) * sc;
            fsph(0.2 * sc, leafG[i % 3], px + Math.cos(a) * r, y, pz + Math.sin(a) * r, 0.55);
        }
        fcol(px, pz, 0.42 * sc, 0.42 * sc, 1.3 * sc);
    }
    plant(-12.5, 1.0, 1.25);

    const wsX = -13.2,
        wsZ = 0.72;
    fbx(0.32, 0.95, 0.36, M(0xf0f2f5, 0.4, 0.1), wsX, 0.475, wsZ);
    fbx(0.3, 0.1, 0.34, M(0xe3e6ea, 0.4, 0.1), wsX, 1.0, wsZ);
    const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14 * S, 0.14 * S, 0.42 * S, 14),
        new THREE.MeshStandardMaterial({ color: 0x7fc4ff, roughness: 0.15, transparent: true, opacity: 0.55 })
    );
    bottle.position.set(FX(wsX), 1.26 * S, FZ(wsZ));
    lobbyGroup.add(bottle);
    fbx(0.22, 0.28, 0.03, M(0x1e2229, 0.5, 0.3), wsX, 0.78, wsZ + 0.18);
    fbx(0.04, 0.05, 0.05, M(0x2a7bff, 0.5, 0.2), wsX - 0.05, 0.8, wsZ + 0.2);
    fbx(0.04, 0.05, 0.05, M(0xe24a3a, 0.5, 0.2), wsX + 0.05, 0.8, wsZ + 0.2);
    fbx(0.24, 0.025, 0.1, M(0x2b2f36, 0.6, 0.4), wsX, 0.62, wsZ + 0.2);
    fcol(wsX, wsZ, 0.36, 0.4, 1.5);

    function binLabelTex(jp, en, bg) {
        return lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                ctx.fillStyle = '#f5f5f0';
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, w, 56);
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 40px sans-serif';
                ctx.fillText(en, w / 2, 30);
                ctx.fillStyle = '#222';
                lobbyFitFont(ctx, jp, w - 24, 64, 'sans-serif');
                ctx.fillText(jp, w / 2, h / 2 + 34);
            },
            256,
            208
        );
    }
    function bin(bxPos, bodyCol, lidCol, jp, en, bg) {
        const z = 0.72;
        fbx(0.42, 0.8, 0.38, M(bodyCol, 0.6, 0.05), bxPos, 0.4, z);
        fbx(0.45, 0.05, 0.41, M(lidCol, 0.5, 0.1), bxPos, 0.825, z);
        fbx(0.3, 0.02, 0.08, M(0x15171b, 0.8, 0), bxPos, 0.852, z + 0.1);
        const lb = new THREE.Mesh(
            new THREE.PlaneGeometry(0.34 * S, 0.28 * S),
            new THREE.MeshStandardMaterial({ map: binLabelTex(jp, en, bg), roughness: 0.7 })
        );
        lb.position.set(FX(bxPos), 0.5 * S, FZ(z + 0.1915));
        lobbyGroup.add(lb);
        fcol(bxPos, z, 0.46, 0.42, 0.88);
        lobbyBins.push({
            kind: { PLASTIC: 'plastic', PAPER: 'paper', CANS: 'can', BOTTLES: 'bottle' }[en],
            x: FX(bxPos),
            z: FZ(z),
        });
    }
    bin(-14.6, 0xe9c32a, 0xb08f12, 'プラスチック', 'PLASTIC', '#b08f12');
    bin(-15.4, 0x3a6fc4, 0x244a8a, '紙', 'PAPER', '#244a8a');
    bin(-16.2, 0x9aa0a8, 0x5a6068, 'カン', 'CANS', '#5a6068');
    bin(-17.0, 0x2f9a58, 0x1e6a3a, 'ビン', 'BOTTLES', '#1e6a3a');

    const T = LOBBY_TV;
    lobbyAddFakeLight('wallX', '120,170,255', T.x - 0.02, T.y, T.z, (T.w + 0.36) * 1.5, (T.h + 0.36) * 1.7, 0.3);

    {
        const v0 = lobbyGroup.children.length;
        const vx = -18.9 + 0.39 + 0.03,
            vz = 1.45,
            vW = 1.08,
            vD = 0.78,
            vH = 1.83;
        const fr = vx + vD / 2;
        const mt = (c, r, m) => M(c, r === undefined ? 0.5 : r, m === undefined ? 0.1 : m);
        const bodyBlue = mt(0x1c3fae, 0.4, 0.3),
            headBlue = mt(0x2f5ad0, 0.4, 0.3);
        const black = mt(0x0b0d12, 0.6, 0.2),
            gray = mt(0x9aa0a8, 0.35, 0.8),
            darkGray = mt(0x3a3f47, 0.6, 0.4),
            white = mt(0xf2f2ee, 0.5, 0);
        const lit = new THREE.MeshBasicMaterial({ color: 0xf6faff });
        const orange = mt(0xe8a21a, 0.5, 0.1);

        const blk = (u0, u1, y0, y1, n0, n1, mat) =>
            fbx(n1 - n0, y1 - y0, u1 - u0, mat, fr + (n0 + n1) / 2, (y0 + y1) / 2, vz - (u0 + u1) / 2);

        const pb = (w, h, d, mat, u, y, n) => fbx(d, h, w, mat, fr + (n || 0) + d / 2, y, vz - u);

        const pl = (w, h, mat, u, y, n) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), mat);
            m.rotation.y = Math.PI / 2;
            m.position.set(FX(fr + (n || 0)), y * S, FZ(vz - u));
            m.userData.noMerge = true;
            m.raycast = () => {};
            lobbyGroup.add(m);
            return m;
        };
        const pcyl = (r, len, mat, u, y, n) => {
            const m = fcyl(r, r, len, mat, fr + (n || 0) + len / 2, y, vz - u, 14);
            m.rotation.z = Math.PI / 2;
            return m;
        };
        const texMat = (tex) =>
            new THREE.MeshStandardMaterial({
                map: tex,
                emissiveMap: tex,
                emissive: 0xffffff,
                emissiveIntensity: 0.5,
                roughness: 0.5,
            });

        const uL = -0.495,
            uR = 0.345,
            yB = 0.89,
            yT = 1.74,
            uC = (uL + uR) / 2,
            yC = (yB + yT) / 2;
        const cav = 0.3;
        fbx(vD - 0.04, 0.07, vW - 0.12, darkGray, vx - 0.02, 0.035, vz);
        blk(-0.54, 0.54, 0.07, yB, -vD, 0, bodyBlue);
        blk(-0.54, 0.54, yT, vH, -vD, 0, bodyBlue);
        blk(-0.54, uL, yB, yT, -vD, 0, bodyBlue);
        blk(uR, 0.54, yB, yT, -vD, 0, bodyBlue);
        blk(uL, uR, yB, yT, -vD, -cav, bodyBlue);

        blk(uL, uR, yB, yT, -cav - 0.004, -cav, lit);
        blk(uL, uR, yB, yB + 0.006, -cav, 0, lit);
        blk(uL, uR, yT - 0.006, yT, -cav, 0, lit);
        blk(uL, uL + 0.006, yB, yT, -cav, 0, lit);
        blk(uR - 0.006, uR, yB, yT, -cav, 0, lit);

        pb(vW - 0.04, 0.085, 0.006, headBlue, 0, vH - 0.0425, 0);
        const hdrTex = lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                ctx.fillStyle = '#2f5ad0';
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = '#ffffff';
                ctx.font = 'italic 900 78px sans-serif';
                ctx.textAlign = 'left';
                ctx.textBaseline = 'middle';
                ctx.fillText('AZAHi', 18, h / 2 + 4);
            },
            384,
            96
        );
        pl(0.2, 0.05, new THREE.MeshBasicMaterial({ map: hdrTex }), -0.42, vH - 0.0425, 0.0065);

        const fw = 0.02;
        pb(uR - uL + 2 * fw, fw, 0.012, black, uC, yT + fw / 2, 0);
        pb(uR - uL + 2 * fw, fw, 0.012, black, uC, yB - fw / 2, 0);
        pb(fw, yT - yB, 0.012, black, uL - fw / 2, yC, 0);
        pb(fw, yT - yB, 0.012, black, uR + fw / 2, yC, 0);
        const glass = pl(
            uR - uL,
            yT - yB,
            new THREE.MeshStandardMaterial({
                color: 0xcfe6ff,
                roughness: 0.05,
                metalness: 0.2,
                transparent: true,
                opacity: 0.1,
                depthWrite: false,
            }),
            uC,
            yC,
            -0.004
        );

        const shelfTops = [1.46, 1.18, 0.9];
        const shelfMat = mt(0xd5d9df, 0.4, 0.6),
            lipMat = mt(0x2a3a66, 0.5, 0.4),
            btnMat = mt(0x7f98d8, 0.4, 0.3);
        const nCols = 10,
            u0 = uL + 0.045,
            du = (uR - uL - 0.09) / (nCols - 1);
        const mats = {};
        const cm = (c) => mats[c] || (mats[c] = mt(c, 0.4, 0.15));
        const silver = mt(0xc8ccd2, 0.3, 0.9);
        const nProd = -0.17;
        function can(u, y, body, band, tall) {
            const h = tall ? 0.15 : 0.12,
                r = tall ? 0.033 : 0.031;
            fcyl(r, r, h, cm(body), fr + nProd, y + h / 2, vz - u, 14);
            fcyl(r + 0.0007, r + 0.0007, h * 0.42, cm(band), fr + nProd, y + h * 0.5, vz - u, 14);
            fcyl(r * 0.88, r * 0.88, 0.006, silver, fr + nProd, y + h + 0.003, vz - u, 14);
            fcyl(r * 0.92, r * 0.92, 0.004, silver, fr + nProd, y + 0.002, vz - u, 14);
        }
        function pet(u, y, body, label, cap, big) {
            const r = big ? 0.036 : 0.029,
                h = big ? 0.225 : 0.19;
            const clear = body;
            fcyl(r, r, h * 0.78, cm(clear), fr + nProd, y + h * 0.39, vz - u, 14);
            fcyl(r * 0.55, r, h * 0.16, cm(clear), fr + nProd, y + h * 0.78 + h * 0.08, vz - u, 14);
            fcyl(r * 1.01, r * 1.01, h * 0.34, cm(label), fr + nProd, y + h * 0.36, vz - u, 14);
            fcyl(r * 0.36, r * 0.36, h * 0.07, cm(cap), fr + nProd, y + h * 0.94 + h * 0.03, vz - u, 10);
        }
        function glassBottle(u, y, body, label) {
            fcyl(0.028, 0.028, 0.12, cm(body), fr + nProd, y + 0.06, vz - u, 14);
            fcyl(0.012, 0.028, 0.03, cm(body), fr + nProd, y + 0.135, vz - u, 14);
            fcyl(0.012, 0.012, 0.05, cm(body), fr + nProd, y + 0.175, vz - u, 10);
            fcyl(0.015, 0.015, 0.012, silver, fr + nProd, y + 0.206, vz - u, 10);
            fcyl(0.0285, 0.0285, 0.05, cm(label), fr + nProd, y + 0.06, vz - u, 14);
        }

        const rows = [
            [
                ['can', 0x1a1a1a, 0xd8a31a, 1],
                ['can', 0x6b3a1c, 0xf2e6c8, 1],
                ['can', 0x2a2a30, 0xc8222a, 1],
                ['can', 0x1b5fa8, 0xdfe8f5, 1],
                ['can', 0x0e3a24, 0x6fd06b, 1],
                ['can', 0xb21e24, 0xf4f4ee, 1],
                ['can', 0x7a5a2a, 0xe8d49a, 1],
                null,
                ['can', 0x3a1a5a, 0xd07af0, 1],
                ['can', 0xe2b020, 0x1a1a1a, 1],
            ],
            [
                ['pet', 0xe9f3d2, 0x7fc34a, 0xf4f4ee],
                ['pet', 0xf4d63a, 0xffe45e, 0xd23a3a],
                ['pet', 0xe4f2ff, 0x2a8fe0, 0x2a8fe0, 1],
                ['pet', 0xcfe9d0, 0x2f9a58, 0x2f9a58],
                ['pet', 0xf0c9a0, 0xd9772a, 0xf4f4ee],
                ['pet', 0xd8e8f8, 0xf4f4ee, 0x3a78d2, 1],
                ['pet', 0xf0d0d6, 0xd24a6a, 0xd24a6a],
                ['pet', 0xcfe6f6, 0x4aa8e8, 0xf4f4ee],
                ['pet', 0xe9f3d2, 0x8ed05a, 0x2f9a58],
                ['pet', 0xe0d4f0, 0x8a5ad0, 0xf4f4ee],
            ],
            [
                ['can', 0x1fae4a, 0x0e5a24, 0],
                ['can', 0xd23a2a, 0xf4f4ee, 0],
                ['can', 0x2a2a30, 0x2af0a0, 1],
                ['can', 0xe86a1a, 0xf2e6c8, 0],
                ['glass', 0xbfeaff, 0xf4f4ee],
                ['pet', 0xe9f3d2, 0xf2d82a, 0xf2d82a],
                ['can', 0x2a5ad2, 0xf4f4ee, 0],
                ['can', 0xf2d82a, 0xd23a2a, 0],
                null,
                ['can', 0x7a1fa8, 0xf4f4ee, 0],
            ],
        ];
        shelfTops.forEach((ys, ri) => {
            blk(uL + 0.006, uR - 0.006, ys - 0.014, ys, -cav, -0.04, shelfMat);
            blk(uL + 0.006, uR - 0.006, ys - 0.05, ys - 0.014, -0.05, -0.03, lipMat);
            for (let i = 0; i < nCols; i++) {
                const u = u0 + i * du;
                pcyl(0.015, 0.012, btnMat, u, ys - 0.032, -0.03);
                const it = rows[ri][i];
                if (!it) continue;
                if (it[0] === 'can') can(u, ys, it[1], it[2], it[3]);
                else if (it[0] === 'glass') glassBottle(u, ys, it[1], it[2]);
                else pet(u, ys, it[1], it[2], it[3], it[4]);
            }
        });

        pb(0.1, 0.15, 0.004, mt(0x1f9d55, 0.6, 0), 0.435, 1.12, 0);
        pb(0.055, 0.055, 0.002, white, 0.435, 1.14, 0.004);
        pb(0.05, 0.1, 0.014, gray, 0.465, 0.95, 0);
        pb(0.012, 0.04, 0.002, black, 0.465, 0.975, 0.014);

        pb(0.325, 0.28, 0.012, mt(0xd01c2a, 0.5, 0.2), -0.3, 0.69, 0);
        const wTex = lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                ctx.fillStyle = '#d01c2a';
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(16, h * 0.3, w - 32, h * 0.4);
                ctx.fillStyle = '#d01c2a';
                ctx.font = 'italic 900 100px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('WnDA', w / 2, h * 0.5 + 4);
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 34px sans-serif';
                ctx.fillText('COFFEE', w / 2, h * 0.86);
                ctx.fillRect(w * 0.18, h * 0.12, w * 0.64, 6);
            },
            512,
            448
        );
        pl(0.3, 0.262, texMat(wTex), -0.3, 0.69, 0.0125);

        pb(0.1, 0.05, 0.006, black, 0.088, 0.79, 0);
        const dTex = lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                ctx.fillStyle = '#080000';
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = '#ff3a2a';
                ctx.font = 'bold 58px monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('FREE', w / 2, h / 2 + 3);
            },
            160,
            80
        );
        pl(0.09, 0.04, new THREE.MeshBasicMaterial({ map: dTex }), 0.088, 0.79, 0.0065);

        pb(0.1, 0.075, 0.01, darkGray, 0.088, 0.69, 0);
        pb(0.055, 0.008, 0.002, black, 0.088, 0.705, 0.01);
        pb(0.012, 0.035, 0.002, black, 0.062, 0.665, 0.01);
        pb(0.012, 0.012, 0.002, orange, 0.115, 0.665, 0.01);

        pb(0.15, 0.09, 0.016, mt(0x2a2018, 0.6, 0.2), 0.376, 0.73, 0);
        pcyl(0.03, 0.012, orange, 0.36, 0.73, 0.016);
        pb(0.012, 0.05, 0.012, orange, 0.41, 0.73, 0.016);

        const sTex = lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                ctx.fillStyle = '#f4f4ee';
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = '#2a6ad2';
                ctx.fillRect(0, 0, w, h * 0.22);
                ctx.fillStyle = '#9aa0a8';
                for (let i = 0; i < 5; i++) ctx.fillRect(w * 0.1, h * (0.34 + i * 0.12), w * (i % 2 ? 0.6 : 0.8), 5);
            },
            160,
            120
        );
        pl(0.15, 0.11, new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.6 }), 0.38, 0.585, 0.0035);

        const oL = -0.252,
            oR = 0.284,
            oB = 0.3,
            oT = 0.52;
        pb(oR - oL, 0.02, 0.03, darkGray, (oL + oR) / 2, oT + 0.01, 0);
        pb(oR - oL, 0.02, 0.03, darkGray, (oL + oR) / 2, oB - 0.01, 0);
        pb(0.02, oT - oB, 0.03, darkGray, oL - 0.01, (oB + oT) / 2, 0);
        pb(0.02, oT - oB, 0.03, darkGray, oR + 0.01, (oB + oT) / 2, 0);
        pb(oR - oL, oT - oB, 0.004, black, (oL + oR) / 2, (oB + oT) / 2, 0);
        const flap = pl(
            oR - oL - 0.01,
            oT - oB - 0.01,
            new THREE.MeshStandardMaterial({
                color: 0x6a707a,
                roughness: 0.3,
                metalness: 0.2,
                transparent: true,
                opacity: 0.38,
                depthWrite: false,
            }),
            (oL + oR) / 2,
            (oB + oT) / 2,
            0.03
        );
        pb(oR - oL - 0.02, 0.014, 0.014, gray, (oL + oR) / 2, oT - 0.012, 0.03);

        pb(0.11, 0.075, 0.03, orange, 0.405, 0.23, 0);
        pb(0.07, 0.04, 0.002, black, 0.405, 0.235, 0.03);

        pb(0.08, 0.1, 0.006, gray, -0.42, 0.22, 0);
        pcyl(0.012, 0.004, black, -0.42, 0.22, 0.006);

        pb(0.41, 0.05, 0.004, black, 0.04, 0.12, 0);
        for (let i = 0; i < 4; i++) pb(0.39, 0.004, 0.002, darkGray, 0.04, 0.105 + i * 0.012, 0.004);

        const sideTex = lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                ctx.clearRect(0, 0, w, h);
                ctx.save();
                ctx.translate(w / 2, h / 2);
                ctx.rotate(Math.PI / 2);
                ctx.fillStyle = '#ffffff';
                ctx.font = 'italic 900 118px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('AZAHi', 0, 6);
                ctx.restore();
            },
            192,
            512
        );
        const sideMat = new THREE.MeshBasicMaterial({ map: sideTex, transparent: true, alphaTest: 0.3 });
        for (const side of [-1, 1]) {
            const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.2 * S, 0.53 * S), sideMat);
            sp.position.set(FX(vx + 0.1), 1.42 * S, FZ(vz - side * (vW / 2 + 0.002)));
            sp.rotation.y = side === 1 ? Math.PI : 0;
            sp.userData.noMerge = true;
            sp.raycast = () => {};
            lobbyGroup.add(sp);
        }

        roofVendBuild(lobbyGroup.children.slice(v0));
        fcol(vx, vz, vD, vW, vH);
        lobbyVend.fx = FX(fr);
        lobbyVend.z = FZ(vz);
        lobbyVend.built = true;
        lobbyAddFakeLight('floor', '200,225,255', FX(fr + 0.9), 0.035, FZ(vz), 2.0 * S, 1.8 * S, 0.14);
    }

    breakBoard.canvas = document.createElement('canvas');
    breakBoard.canvas.width = 1024;
    breakBoard.canvas.height = 640;
    breakBoard.tex = new THREE.CanvasTexture(breakBoard.canvas);
    breakBoard.x = FX(-15.2);
    breakBoard.z = B.zMax - 0.02;
    const board = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4 * S, 1.5 * S),
        new THREE.MeshBasicMaterial({ map: breakBoard.tex, color: 0xe0e0e0 })
    );
    board.rotation.y = Math.PI;
    board.position.set(breakBoard.x, 1.75 * S, breakBoard.z);
    board.userData.noMerge = true;
    board.raycast = () => {};
    lobbyGroup.add(board);
    breakBoardDraw();

    const clockTex = lobbyCreateTextureFromCanvas((ctx, w, h) => breakClockDraw(ctx, w, h, new Date()), 192, 192);
    const clock = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42 * S, 0.42 * S),
        new THREE.MeshBasicMaterial({ map: clockTex, transparent: true, alphaTest: 0.4 })
    );
    clock.position.set(FX(-16.6), 2.3 * S, B.zMin + 0.01);
    clock.userData.noMerge = true;
    clock.raycast = () => {};
    lobbyGroup.add(clock);
    breakClock.tex = clockTex;
    breakClock.sec = -1;

    {
        const th = 0.2;
        const SZ = B.zMax + 0.15;
        const IX0 = SMOKE_ROOM.x0,
            IX1 = SMOKE_ROOM.x1;
        const IZ0 = B.zMax + 0.3,
            IZ1 = 13.0;
        const dX0 = SMK.dX0,
            dX1 = SMK.dX1,
            dW = dX1 - dX0,
            dH = SMK.dH,
            dCx = (dX0 + dX1) / 2;
        const smokeWall = M(0xb9b3a5, 0.9, 0.02);
        const frameMat = M(0x2e3238, 0.5, 0.5);
        const steel = M(0x8d939b, 0.35, 0.85);
        const cx = (IX0 + IX1) / 2,
            cz = (IZ0 + IZ1) / 2;

        const wall = (w, h, d, wx, wy, wz) => {
            bx(w, h, d, smokeWall, wx, wy, wz);
            col(wx, wz, w, d, h);
        };
        wall(th, H, IZ1 + th - B.zMax, IX0 - th / 2, H / 2, (IZ1 + th + B.zMax) / 2);
        wall(IX1 - IX0, H, th, (IX0 + IX1) / 2, H / 2, IZ1 + th / 2);
        wall(B.xBack - 0.3 - IX0, H + 0.2, 0.3, (IX0 + B.xBack - 0.3) / 2, (H + 0.2) / 2, B.zMax + 0.15);
        wall(th, H, IZ1 + th - IZ0, IX1 + th / 2, H / 2, (IZ0 + IZ1 + th) / 2);
        bx(
            IX1 - IX0 + th,
            0.2,
            IZ1 + th - IZ0,
            M(0xe6e2d8, 0.9, 0),
            (IX0 - th + IX1) / 2,
            H + 0.1,
            (IZ0 + IZ1 + th) / 2
        );

        const sFloor = new THREE.Mesh(
            new THREE.PlaneGeometry(IX1 - IX0, IZ1 - IZ0),
            new THREE.MeshStandardMaterial({ color: 0x6b6f76, roughness: 0.7, metalness: 0.1 })
        );
        sFloor.rotation.x = -Math.PI / 2;
        sFloor.position.set(cx, 0.02, cz);
        sFloor.receiveShadow = true;
        lobbyGroup.add(sFloor);

        const sBase = M(0x4a4f57, 0.6, 0.2);
        bx(0.04, 0.12, IZ1 - IZ0, sBase, IX0 + 0.02, 0.06, cz);
        bx(IX1 - IX0, 0.12, 0.04, sBase, cx, 0.06, IZ1 - 0.02);
        bx(dX0 - IX0, 0.12, 0.04, sBase, (IX0 + dX0) / 2, 0.06, IZ0 + 0.02);
        bx(IX1 - dX1, 0.12, 0.04, sBase, (dX1 + IX1) / 2, 0.06, IZ0 + 0.02);
        const sPanel = new THREE.MeshBasicMaterial({ color: 0xfff1d6 });
        for (const px of [-18.6, -21.0]) for (const pz of [10.0, 12.0]) bx(0.9, 0.05, 0.6, sPanel, px, H - 0.03, pz);

        const sLight = new THREE.PointLight(
            BREAK_LIGHT.color,
            BREAK_LIGHT.intensity,
            BREAK_LIGHT.distance,
            BREAK_LIGHT.decay
        );
        sLight.position.set(cx, H - BREAK_LIGHT.drop, cz);
        lobbyGroup.add(sLight);

        bx(0.04, dH, 0.3, frameMat, dX0 + 0.02, dH / 2, SZ);
        bx(0.04, dH, 0.3, frameMat, dX1 - 0.02, dH / 2, SZ);
        bx(dW, 0.04, 0.3, frameMat, dCx, dH - 0.02, SZ);
        bx(dW, 0.03, 0.3, M(0x8a9099, 0.5, 0.7), dCx, 0.025, SZ);

        const leafW = dW - 0.08,
            leafH = dH - 0.06;
        const sPivot = new THREE.Group();
        sPivot.position.set(dX1 - 0.04, 0, SZ);
        lobbyGroup.add(sPivot);
        const doorTex = lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                ctx.clearRect(0, 0, w, h);
                ctx.fillStyle = 'rgba(122,129,138,0.42)';
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = 'rgba(255,255,255,0.10)';
                ctx.beginPath();
                ctx.moveTo(30, 0);
                ctx.lineTo(90, 0);
                ctx.lineTo(10, h);
                ctx.lineTo(-50, h);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(130, 0);
                ctx.lineTo(150, 0);
                ctx.lineTo(70, h);
                ctx.lineTo(50, h);
                ctx.fill();
                ctx.fillStyle = 'rgba(92,98,108,0.74)';
                ctx.fillRect(0, 150, w, 250);

                ctx.strokeStyle = 'rgba(255,255,255,0.95)';
                ctx.lineWidth = 9;
                ctx.lineCap = 'round';
                for (const sx of [150, 184]) {
                    ctx.beginPath();
                    ctx.moveTo(sx, 268);
                    ctx.bezierCurveTo(sx - 22, 248, sx + 22, 232, sx, 208);
                    ctx.bezierCurveTo(sx - 14, 194, sx + 10, 184, sx, 170);
                    ctx.stroke();
                }
                ctx.fillStyle = '#f4f4f0';
                ctx.fillRect(52, 284, 158, 26);
                ctx.fillStyle = '#e0b97e';
                ctx.fillRect(52, 284, 48, 26);
                ctx.fillStyle = 'rgba(70,74,82,0.9)';
                ctx.fillRect(100, 284, 3, 26);
                ctx.fillStyle = '#ff6a3a';
                ctx.fillRect(206, 284, 8, 26);
                ctx.fillStyle = '#ffffff';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.font = 'bold 46px sans-serif';
                ctx.fillText('喫煙所', w / 2, 352);
                ctx.strokeStyle = 'rgba(255,255,255,0.28)';
                ctx.lineWidth = 6;
                ctx.strokeRect(3, 3, w - 6, h - 6);
            },
            256,
            640
        );
        for (const side of [1, -1]) {
            const p = new THREE.Mesh(
                new THREE.PlaneGeometry(leafW, leafH),
                new THREE.MeshBasicMaterial({ map: doorTex, transparent: true, depthWrite: false })
            );
            p.position.set(-leafW / 2, 0.03 + leafH / 2, side * 0.012);
            if (side === -1) p.rotation.y = Math.PI;
            sPivot.add(p);
        }
        const sPart = (w, h, d, mat, lx, ly, lz) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
            m.position.set(lx, ly, lz);
            sPivot.add(m);
            return m;
        };
        sPart(leafW, 0.04, 0.035, frameMat, -leafW / 2, 0.03 + leafH - 0.02, 0);
        sPart(leafW, 0.12, 0.035, frameMat, -leafW / 2, 0.09, 0);
        sPart(0.035, leafH, 0.035, frameMat, -0.0175, 0.03 + leafH / 2, 0);
        sPart(0.035, leafH, 0.035, frameMat, -leafW + 0.0175, 0.03 + leafH / 2, 0);
        for (const s of [1, -1]) {
            const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), steel);
            hd.position.set(-leafW + 0.09, 1.0, s * 0.055);
            sPivot.add(hd);
            for (const hy of [-0.17, 0.17]) {
                const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 6), steel);
                st.rotation.x = Math.PI / 2;
                st.position.set(-leafW + 0.09, 1.0 + hy, s * 0.035);
                sPivot.add(st);
            }
        }
        sPivot.traverse((o) => {
            if (o.isMesh) {
                o.userData.noMerge = true;
                o.raycast = () => {};
            }
        });
        smokeDoor.pivot = sPivot;
        smokeDoor.x = dCx;
        smokeDoor.z = SZ;
        smokeDoor.w = dW;
        smokeDoor.h = dH;
        smokeDoor.collider = { minX: dX0, maxX: dX1, minY: 0, maxY: dH, minZ: SZ - 0.15, maxZ: SZ + 0.15 };
        lobbyColliders.push(smokeDoor.collider);

        const sSignTex = lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                ctx.fillStyle = '#16181c';
                ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = '#d8dce2';
                ctx.lineWidth = 5;
                ctx.strokeRect(5, 5, w - 10, h - 10);
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 96px sans-serif';
                ctx.fillText('喫煙所', w / 2, h / 2 - 20);
                ctx.fillStyle = '#aab0ba';
                ctx.font = 'bold 36px sans-serif';
                ctx.fillText('SMOKING AREA', w / 2, h - 40);
            },
            512,
            170
        );
        const sSign = new THREE.Mesh(
            new THREE.PlaneGeometry(0.84, 0.28),
            new THREE.MeshBasicMaterial({ map: sSignTex })
        );
        sSign.rotation.y = Math.PI;
        sSign.position.set(dCx, 2.72, B.zMax - 0.005);
        lobbyGroup.add(sSign);

        const ashMat = M(0x3d3f44, 1, 0),
            buttMat = M(0xf2efe6, 0.9, 0),
            filterMat = M(0xd9a566, 0.9, 0);
        const emberMat = new THREE.MeshBasicMaterial({ color: 0xff5a1a });
        const buttsOn = (ax, ay, az, r) => {
            [
                [-0.05, -0.03, 0.4],
                [0.02, 0.05, 2.1],
                [0.06, -0.04, 1.1],
                [-0.03, 0.06, 2.8],
                [0.0, -0.07, 0.2],
                [0.07, 0.03, 1.8],
            ].forEach(([dx, dz, ry], i) => {
                const m = add(
                    new THREE.CylinderGeometry(0.0045, 0.0045, 0.034, 6),
                    i % 2 ? buttMat : filterMat,
                    ax + dx * r,
                    ay,
                    az + dz * r
                );
                m.rotation.z = Math.PI / 2;
                m.rotation.y = ry;
            });
            add(new THREE.SphereGeometry(0.006, 6, 5), emberMat, ax + 0.03 * r, ay + 0.004, az);
        };
        const standAshtray = (ax, az) => {
            cyl(0.17, 0.18, 0.03, steel, ax, 0.035, az, 20);
            cyl(0.022, 0.022, 0.8, steel, ax, 0.45, az, 10);
            cyl(0.13, 0.1, 0.16, steel, ax, 0.91, az, 20);
            const rim = add(new THREE.TorusGeometry(0.13, 0.012, 6, 24), steel, ax, 0.99, az);
            rim.rotation.x = Math.PI / 2;
            cyl(0.118, 0.118, 0.01, ashMat, ax, 0.982, az, 20);
            buttsOn(ax, 0.99, az, 1);
            col(ax, az, 0.36, 0.36, 1.0);
        };
        standAshtray(-17.5, 12.4);
        standAshtray(-22.0, 12.4);
        standAshtray(-22.0, 9.7);
        cigBoxBinMesh(lobbyGroup, CIG_BOXBIN[0], -Math.PI / 2, false);
        col(CIG_BOXBIN[0].x, CIG_BOXBIN[0].z, 0.34, 0.38, 0.9);

        const tx = -19.8,
            tz = 11.0;
        cyl(0.36, 0.36, 0.04, M(0xd8d2c4, 0.6, 0.05), tx, 1.05, tz, 24);
        cyl(0.03, 0.03, 1.03, steel, tx, 0.515, tz, 10);
        cyl(0.24, 0.26, 0.03, steel, tx, 0.015, tz, 20);
        cyl(0.07, 0.06, 0.03, steel, tx + 0.1, 1.085, tz - 0.05, 16);
        cyl(0.058, 0.058, 0.006, ashMat, tx + 0.1, 1.098, tz - 0.05, 16);
        buttsOn(tx + 0.1, 1.103, tz - 0.05, 0.5);
        cyl(0.045, 0.04, 0.09, M(0xf4f4f0, 0.8, 0), tx - 0.12, 1.1, tz + 0.1, 10);
        col(tx, tz, 0.74, 0.74, 1.08);

        const fanFrameMat = M(0x40454c, 0.6, 0.4),
            fanDark = M(0x121418, 0.9, 0.1),
            fanBladeMat = M(0xaeb4bc, 0.4, 0.6);
        for (const fx of [-18.8, -21.0]) {
            const g = new THREE.Group();
            g.position.set(fx, 2.65, IZ1);
            const fb = (w, h, d, mat, x, y, z) => {
                const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
                m.position.set(x, y, z);
                g.add(m);
                return m;
            };
            const fc = (r1, r2, len, mat, x, y, z) => {
                const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 20), mat);
                m.rotation.x = Math.PI / 2;
                m.position.set(x, y, z);
                g.add(m);
                return m;
            };

            fb(0.44, 0.04, 0.07, fanFrameMat, 0, 0.21, -0.035);
            fb(0.44, 0.04, 0.07, fanFrameMat, 0, -0.21, -0.035);
            fb(0.04, 0.44, 0.07, fanFrameMat, 0.21, 0, -0.035);
            fb(0.04, 0.44, 0.07, fanFrameMat, -0.21, 0, -0.035);
            fc(0.19, 0.19, 0.01, fanDark, 0, 0, -0.008);
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.014, 8, 28), steel);
            ring.position.set(0, 0, -0.05);
            g.add(ring);

            fc(0.034, 0.034, 0.05, steel, 0, 0, -0.03);
            fb(0.38, 0.012, 0.012, steel, 0, 0, -0.012);
            fb(0.012, 0.38, 0.012, steel, 0, 0, -0.012);

            const rot = new THREE.Group();
            rot.position.set(0, 0, -0.045);
            g.add(rot);
            const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16), fanFrameMat);
            hub.rotation.x = Math.PI / 2;
            rot.add(hub);
            for (let i = 0; i < 5; i++) {
                const arm = new THREE.Group();
                arm.rotation.z = (i * Math.PI * 2) / 5;
                rot.add(arm);
                const blade = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.085, 0.006), fanBladeMat);
                blade.position.set(0.115, 0, 0);
                blade.rotation.x = 0.5;
                arm.add(blade);
            }
            g.traverse((o) => {
                if (o.isMesh) {
                    o.userData.noMerge = true;
                    o.raycast = () => {};
                }
            });
            lobbyGroup.add(g);
            smokeFans.push({ rot: rot, speed: 11 + smokeFans.length * 1.5 });
        }
    }

    {
        const th = 0.2,
            XE = -16.7,
            XW = FOOD_ROOM.wx0,
            X1 = B.xIn,
            Z0 = B.zMax + 0.3,
            ZW = FOOD_ROOM.zw,
            Z1 = FOOD_ROOM.z1;
        const SZ = B.zMax + 0.15,
            dX0 = FDR.dX0,
            dX1 = FDR.dX1,
            dW = dX1 - dX0,
            dH = FDR.dH,
            dCx = (dX0 + dX1) / 2;
        const wm = M(0xcdc6b8, 0.9, 0.02),
            frameMat = M(0x2e3238, 0.5, 0.5),
            steel = M(0x8d939b, 0.35, 0.85),
            ceil = M(0xe6e2d8, 0.9, 0);
        const wall = (w, h, d, wx, wy, wz) => {
            bx(w, h, d, wm, wx, wy, wz);
            col(wx, wz, w, d, h);
        };
        wall(X1 - XW, H, th, (XW + X1) / 2, H / 2, Z1 + th / 2);
        wall(th, H, Z1 + th - ZW, XW - th / 2, H / 2, (ZW + Z1 + th) / 2);
        bx(X1 - XE + th, 0.2, Z1 + th - Z0, ceil, (XE - th + X1) / 2, H + 0.1, (Z0 + Z1 + th) / 2);
        bx(XE - th - XW + th, 0.2, Z1 + th - ZW, ceil, (XW - th + XE - th) / 2, H + 0.1, (ZW + Z1 + th) / 2);
        bx(0.06, H, Z1 - Z0, wm, X1 - 0.03, H / 2, (Z0 + Z1) / 2);
        const flr = (c, x0, x1, z0, z1) => {
            const q = new THREE.Mesh(
                new THREE.PlaneGeometry(x1 - x0, z1 - z0),
                new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.08 })
            );
            q.rotation.x = -Math.PI / 2;
            q.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2);
            q.receiveShadow = true;
            lobbyGroup.add(q);
        };
        flr(0xb9a98c, XE, X1, Z0, ZW);
        flr(0x8fa3b0, XE, X1, ZW, Z1);
        flr(0xb6b9bf, XW, XE, ZW, Z1);
        const sBase = M(0x4a4f57, 0.6, 0.2);
        bx(XE - XW, 0.12, 0.04, sBase, (XW + XE) / 2, 0.06, ZW + 0.02);
        bx(0.04, 0.12, Z1 - ZW, sBase, XW + 0.02, 0.06, (ZW + Z1) / 2);
        bx(X1 - XW, 0.12, 0.04, sBase, (XW + X1) / 2, 0.06, Z1 - 0.02);
        bx(0.04, 0.12, ZW - Z0, sBase, XE + 0.02, 0.06, (Z0 + ZW) / 2);
        const sPanel = new THREE.MeshBasicMaterial({ color: 0xfff1d6 });
        for (const [px, pz] of [
            [-14.8, 10.4],
            [-13.0, 10.4],
            [-14.8, 12.4],
            [-13.0, 12.4],
            [-14.3, 15.0],
            [-14.3, 17.2],
            [-19.5, 15.0],
            [-19.5, 17.4],
            [-21.0, 14.0],
        ])
            bx(0.9, 0.05, 0.6, sPanel, px, H - 0.03, pz);
        for (const [lx, lz] of [
            [-14.3, 11.2],
            [-14.3, 16.2],
            [-19.5, 16.2],
        ]) {
            const L = new THREE.PointLight(
                BREAK_LIGHT.color,
                BREAK_LIGHT.intensity,
                BREAK_LIGHT.distance,
                BREAK_LIGHT.decay
            );
            L.position.set(lx, H - BREAK_LIGHT.drop, lz);
            lobbyGroup.add(L);
        }

        bx(0.04, dH, 0.3, frameMat, dX0 + 0.02, dH / 2, SZ);
        bx(0.04, dH, 0.3, frameMat, dX1 - 0.02, dH / 2, SZ);
        bx(dW, 0.04, 0.3, frameMat, dCx, dH - 0.02, SZ);
        bx(dW, 0.03, 0.3, M(0x8a9099, 0.5, 0.7), dCx, 0.025, SZ);
        const leafW = dW - 0.08,
            leafH = dH - 0.06,
            fPivot = new THREE.Group(),
            wood = M(0xb98a5e, 0.6, 0.1);
        fPivot.position.set(dX1 - 0.04, 0, SZ);
        lobbyGroup.add(fPivot);
        const fp = (w, h, d, mat, x, y, z) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
            m.position.set(x, y, z);
            fPivot.add(m);
            return m;
        };
        const rb = 0.5,
            rt = 0.14,
            st = 0.12,
            y0 = 0.03;
        fp(leafW, rb, 0.05, wood, -leafW / 2, y0 + rb / 2, 0);
        fp(leafW, rt, 0.05, wood, -leafW / 2, y0 + leafH - rt / 2, 0);
        fp(st, leafH - rb - rt, 0.05, wood, -st / 2, y0 + rb + (leafH - rb - rt) / 2, 0);
        fp(st, leafH - rb - rt, 0.05, wood, -leafW + st / 2, y0 + rb + (leafH - rb - rt) / 2, 0);
        const glass = new THREE.Mesh(
            new THREE.PlaneGeometry(leafW - 2 * st, leafH - rb - rt),
            new THREE.MeshStandardMaterial({
                color: 0xcfeaf5,
                transparent: true,
                opacity: 0.22,
                roughness: 0.05,
                metalness: 0.1,
                depthWrite: false,
                side: THREE.DoubleSide,
            })
        );
        glass.position.set(-leafW / 2, y0 + rb + (leafH - rb - rt) / 2, 0);
        fPivot.add(glass);
        const plateTex = lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                ctx.fillStyle = '#7a5434';
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = '#f4e8cc';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.font = 'bold 64px sans-serif';
                ctx.fillText('食堂・売店', w / 2, h / 2);
            },
            384,
            160
        );
        for (const side of [1, -1]) {
            const p = new THREE.Mesh(
                new THREE.PlaneGeometry(leafW - 2 * st, rb - 0.12),
                new THREE.MeshBasicMaterial({ map: plateTex })
            );
            p.position.set(-leafW / 2, y0 + rb / 2, side * 0.028);
            if (side === -1) p.rotation.y = Math.PI;
            fPivot.add(p);
            const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), steel);
            hd.position.set(-leafW + 0.07, 1.0, side * 0.06);
            fPivot.add(hd);
        }
        fPivot.traverse((o) => {
            if (o.isMesh) {
                o.userData.noMerge = true;
                o.raycast = () => {};
            }
        });
        foodDoor.pivot = fPivot;
        foodDoor.x = dCx;
        foodDoor.z = SZ;
        foodDoor.w = dW;
        foodDoor.h = dH;
        foodDoor.collider = { minX: dX0, maxX: dX1, minY: 0, maxY: dH, minZ: SZ - 0.15, maxZ: SZ + 0.15 };
        lobbyColliders.push(foodDoor.collider);

        const plane = (tex, w, h, x, y, z, ry) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
            m.position.set(x, y, z);
            m.rotation.y = ry;
            lobbyGroup.add(m);
            return m;
        };
        const sign = (t1, t2, w, h, x, y, z, ry, bg) =>
            plane(
                lobbyCreateTextureFromCanvas(
                    (ctx, cw, ch) => {
                        ctx.fillStyle = bg;
                        ctx.fillRect(0, 0, cw, ch);
                        ctx.strokeStyle = '#f2e6c8';
                        ctx.lineWidth = 5;
                        ctx.strokeRect(5, 5, cw - 10, ch - 10);
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        // 枠(左右20pxの余白)に収まるまで文字を小さくする(「休憩コーナー」が枠からはみ出ていた)
                        const fit = (txt, px) => {
                            while (px > 12) {
                                ctx.font = 'bold ' + px + 'px sans-serif';
                                if (ctx.measureText(txt).width <= cw - 40) break;
                                px -= 2;
                            }
                        };
                        ctx.fillStyle = '#fff';
                        fit(t1, 90);
                        ctx.fillText(t1, cw / 2, ch / 2 - 18);
                        ctx.fillStyle = '#f2e6c8';
                        fit(t2, 34);
                        ctx.fillText(t2, cw / 2, ch - 36);
                    },
                    512,
                    170
                ),
                w,
                h,
                x,
                y,
                z,
                ry
            );
        sign('食堂・売店', 'CAFETERIA & SHOP', 1.2, 0.4, dCx, 2.85, B.zMax - 0.005, Math.PI, '#3a2616');
        sign('売店', 'SHOP', 1.8, 0.6, -14.8, 2.7, Z1 - 0.005, Math.PI, '#143a52');
        sign('休憩コーナー', 'REST AREA', 1.8, 0.6, XW + 0.015, 2.7, 15.8, Math.PI / 2, '#2a3b2a');

        foodMenu.canvas = document.createElement('canvas');
        foodMenu.canvas.width = 1280;
        foodMenu.canvas.height = 600;
        foodMenu.tex = new THREE.CanvasTexture(foodMenu.canvas);
        {
            const fm = plane(foodMenu.tex, 2.6, 1.22, XE + 0.015, 2.1, 11.2, Math.PI / 2);
            fm.userData.noMerge = true;
            fm.raycast = () => {};
        }
        foodMenuDraw();
        const poster = (x, y, z, ry, c1, c2) =>
            plane(
                lobbyCreateTextureFromCanvas(
                    (ctx, w, h) => {
                        ctx.fillStyle = c1;
                        ctx.fillRect(0, 0, w, h);
                        ctx.fillStyle = c2;
                        ctx.fillRect(14, 14, w - 28, h * 0.5);
                        ctx.fillStyle = '#fff';
                        for (let k = 0; k < 4; k++) ctx.fillRect(18, h * 0.62 + k * 22, w - 36 - k * 14, 8);
                    },
                    128,
                    180
                ),
                0.5,
                0.7,
                x,
                y,
                z,
                ry
            );
        poster(X1 - 0.07, 1.7, 9.9, -Math.PI / 2, '#d2552d', '#f2d15c');
        poster(X1 - 0.07, 1.7, 14.0, -Math.PI / 2, '#2a68d8', '#9fd0ff');
        poster(X1 - 0.07, 1.7, 14.7, -Math.PI / 2, '#3a9a58', '#d5f2b8');
        poster(XW + 0.015, 1.7, 18.0, Math.PI / 2, '#8a4fb0', '#e6c8ff');
        poster(-17.7, 2.4, Z1 - 0.01, Math.PI, '#e0b030', '#fff2b0');
        if (breakClock.tex) {
            const ck = new THREE.Mesh(
                new THREE.PlaneGeometry(0.5, 0.5),
                new THREE.MeshBasicMaterial({ map: breakClock.tex, transparent: true, alphaTest: 0.4 })
            );
            ck.position.set(X1 - 0.07, 2.4, 12.2);
            ck.rotation.y = -Math.PI / 2;
            ck.userData.noMerge = true;
            ck.raycast = () => {};
            lobbyGroup.add(ck);
        }

        const cm = M(0x6b4a30, 0.7, 0.1),
            topM = M(0xe8e4dc, 0.4, 0.2),
            tblTop = M(0xd8d2c4, 0.6, 0.05),
            leg = M(0x8a9099, 0.4, 0.7),
            cb = M(0xd9742a, 0.5, 0.05);
        bx(0.7, 0.95, 3.2, cm, -15.3, 0.475, 11.2);
        bx(0.78, 0.05, 3.28, topM, -15.3, 0.975, 11.2);
        col(-15.3, 11.2, 0.78, 3.28, 1.0);
        bx(
            0.02,
            0.4,
            2.4,
            new THREE.MeshStandardMaterial({ color: 0xcfe8f0, transparent: true, opacity: 0.25, roughness: 0.1 }),
            -15.0,
            1.22,
            10.8
        );
        [0xd2552d, 0xe0b030].forEach((c, i) => cyl(0.16, 0.16, 0.12, M(c, 0.5, 0.3), -15.35, 1.05, 9.95 + i * 0.6, 14)); // 残りの場所は、ビールなどの見本(dnClerkBuild)
        bx(0.3, 0.2, 0.26, M(0x22262c, 0.5, 0.3), -15.3, 1.1, 12.68);
        bx(0.02, 0.14, 0.19, new THREE.MeshBasicMaterial({ color: 0x7fe0a8 }), -15.15, 1.14, 12.68);
        const fbin = (x, z, c, jp, kind) => {
            bx(0.38, 0.72, 0.34, M(c, 0.6, 0.05), x, 0.36, z);
            bx(0.4, 0.05, 0.36, M(0x3a4048, 0.5, 0.2), x, 0.745, z);
            bx(0.24, 0.012, 0.08, M(0x101215, 0.9, 0), x, 0.773, z + 0.06);
            col(x, z, 0.38, 0.34, 0.8);
            lobbyBins.push({ kind, x, z });
            plane(
                lobbyCreateTextureFromCanvas(
                    (ctx, w, h) => {
                        ctx.fillStyle = '#f5f5f0';
                        ctx.fillRect(0, 0, w, h);
                        ctx.fillStyle = '#222';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.font = 'bold 60px sans-serif';
                        ctx.fillText(jp, w / 2, h / 2, w - 20);
                    },
                    256,
                    110
                ),
                0.3,
                0.13,
                x,
                0.5,
                z + 0.1715,
                0
            );
        };
        fbin(-16.44, 13.38, 0x9aa0a8, 'カン', 'can');
        fbin(-15.98, 13.38, 0xe9c32a, 'プラ', 'plastic');
        fbin(-15.52, 13.38, 0x2f9a58, 'ビン', 'bottle');
        const chairZ = (x, z, face) => {
            bx(0.44, 0.035, 0.42, cb, x, 0.44, z);
            bx(0.42, 0.26, 0.03, cb, x, 0.64, z - face * 0.205);
            for (const lx of [-0.19, 0.19])
                for (const lz of [-0.18, 0.18]) bx(0.025, 0.43, 0.025, leg, x + lx, 0.215, z + lz);
            col(x, z, 0.46, 0.44, 0.9);
            lobbySeats.push({
                cx: x,
                x: x,
                z: z,
                y: 0.4575,
                yaw: face > 0 ? 0 : Math.PI,
                backDir: 0,
                backDirZ: -face,
                range: 1.15,
            });
        };
        const table = (tx, tz, tw, sets) => {
            bx(tw, 0.05, 0.8, tblTop, tx, 0.75, tz);
            col(tx, tz, tw, 0.8, 0.8);
            for (const lx of [-tw / 2 + 0.08, tw / 2 - 0.08])
                for (const lz of [-0.32, 0.32]) bx(0.05, 0.73, 0.05, leg, tx + lx, 0.365, tz + lz);
            bx(0.09, 0.1, 0.06, M(0xf0f0f0, 0.7, 0), tx - 0.1, 0.8, tz);
            cyl(0.025, 0.025, 0.14, M(0xd2352d, 0.5, 0), tx + 0.1, 0.82, tz - 0.05, 8);
            cyl(0.025, 0.025, 0.14, M(0xe0b030, 0.5, 0), tx + 0.17, 0.82, tz - 0.05, 8);
            for (const cxp of sets) {
                chairZ(cxp, tz - 0.65, 1);
                chairZ(cxp, tz + 0.65, -1);
            }
        };
        table(-13.4, 10.9, 1.6, [-13.8, -13.0]);
        table(-13.4, 12.7, 1.6, [-13.8, -13.0]);
        bx(0.4, 0.8, 0.8, M(0xd8d2c4, 0.6, 0.05), XW + 0.3, 0.4, 17.2);
        col(XW + 0.3, 17.2, 0.4, 0.8, 0.8);
        cyl(
            0.07,
            0.06,
            0.24,
            new THREE.MeshStandardMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.6 }),
            XW + 0.3,
            0.92,
            17.0,
            12
        );
        for (let k = 0; k < 3; k++) cyl(0.035, 0.027, 0.09, M(0xf4f4f0, 0.8, 0), XW + 0.3, 0.85, 17.3 + k * 0.1, 10);

        const pal = [0xd2552d, 0xe0b030, 0x3a78d2, 0x6aa84f, 0xe8e4dc, 0x9a4fb0].map((c) => M(c, 0.6, 0.05)),
            shM = M(0x4a4f57, 0.6, 0.3);
        const shelf = (sx, sz, w, d, alongZ, faceDir) => {
            bx(w, 1.9, d, shM, sx, 0.95, sz);
            col(sx, sz, w, d, 1.9);
            const len = alongZ ? d : w,
                n = Math.floor((len - 0.1) / 0.22);
            for (let t = 0; t < 4; t++)
                for (let i = 0; i < n; i++) {
                    const o = -len / 2 + 0.16 + i * 0.22,
                        m = pal[(i + t * 2) % 6];
                    if (alongZ) bx(0.05, 0.2, 0.16, m, sx + faceDir * (w / 2 + 0.025), 0.4 + t * 0.4, sz + o);
                    else bx(0.16, 0.2, 0.05, m, sx + o, 0.4 + t * 0.4, sz + faceDir * (d / 2 + 0.025));
                }
        };

        const island = (ix, iz) => {
            bx(1.2, 0.8, 0.6, M(0xd8d2c4, 0.6, 0.05), ix, 0.4, iz);
            col(ix, iz, 1.2, 0.6, 0.9);
            for (let k = 0; k < 4; k++) bx(0.18, 0.2, 0.18, pal[(k + 1) % 6], ix - 0.45 + k * 0.3, 0.9, iz);
        };

        bx(0.19, H, 1.6, wm, -12.055, H / 2, 18.0);
        col(-12.055, 18.0, 0.19, 1.6, H);

        {
            const rm = M(0x22262c, 0.5, 0.3),
                cz = 15.7,
                cxr = -13.86,
                cl = Z1 - 14.6,
                ccz = (14.6 + Z1) / 2;
            bx(0.6, 0.95, cl, cm, cxr, 0.475, ccz);
            bx(0.68, 0.05, cl + 0.08, topM, cxr, 0.975, ccz);
            col(cxr, ccz, 0.68, cl + 0.08, 1.0);
            bx(0.3, 0.22, 0.3, rm, cxr + 0.05, 1.1, cz - 0.4);
            bx(0.02, 0.14, 0.2, new THREE.MeshBasicMaterial({ color: 0x7fe0a8 }), cxr + 0.21, 1.14, cz - 0.4);
            bx(0.12, 0.03, 0.18, rm, cxr - 0.15, 1.015, cz - 0.4);
            cyl(0.06, 0.07, 0.05, steel, cxr - 0.15, 1.02, cz + 0.2, 12);
            for (let k = 0; k < 3; k++)
                cyl(0.2, 0.15, 0.2, M(0xd2352d, 0.6, 0.1), cxr + 0.05, 1.1 + k * 0.16, cz + 0.7, 12);
            cigBuildShelf(bx, col, M, plane);
            plane(
                lobbyCreateTextureFromCanvas(
                    (ctx, w, h) => {
                        ctx.fillStyle = '#143a52';
                        ctx.fillRect(0, 0, w, h);
                        ctx.strokeStyle = '#f2e6c8';
                        ctx.lineWidth = 5;
                        ctx.strokeRect(5, 5, w - 10, h - 10);
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillStyle = '#fff';
                        ctx.font = 'bold 80px sans-serif';
                        ctx.fillText('会計', w / 2, h / 2 - 16);
                        ctx.fillStyle = '#f2e6c8';
                        ctx.font = 'bold 30px sans-serif';
                        ctx.fillText('REGISTER', w / 2, h - 30);
                    },
                    512,
                    170
                ),
                1.0,
                0.33,
                X1 - 0.07,
                2.4,
                cz,
                -Math.PI / 2
            );
        }

        const vend = (vz, c) => {
            bx(0.7, 1.8, 0.8, M(0xcfd3d8, 0.4, 0.3), XW + 0.37, 0.9, vz);
            col(XW + 0.37, vz, 0.7, 0.8, 1.8);
            plane(
                lobbyCreateTextureFromCanvas(
                    (ctx, w, h) => {
                        ctx.fillStyle = '#f4f4f0';
                        ctx.fillRect(0, 0, w, h);
                        ctx.fillStyle = c;
                        ctx.fillRect(0, 0, w, 40);
                        for (let r = 0; r < 4; r++)
                            for (let q = 0; q < 4; q++) {
                                ctx.fillStyle = ['#d2352d', '#2a68d8', '#3a9a58', '#e0b030'][(r + q) % 4];
                                ctx.fillRect(14 + q * 28, 56 + r * 44, 20, 34);
                            }
                        ctx.fillStyle = '#22262c';
                        ctx.fillRect(20, 236, w - 40, 14);
                    },
                    128,
                    270
                ),
                0.55,
                1.15,
                XW + 0.723,
                1.15,
                vz - 0.05,
                Math.PI / 2
            );
        };

        {
            const bz = 14.85,
                bl = 2.0,
                shw = 0.36;
            bx(shw, 1.9, bl, M(0x6b4a30, 0.7, 0.1), XW + shw / 2 + 0.01, 0.95, bz);
            col(XW + shw / 2 + 0.01, bz, shw, bl, 1.9);
            const bm = [0xc0392b, 0x2a68d8, 0x3a9a58, 0xe0b030, 0x8a4fb0, 0xe8e4dc, 0x22262c].map((c) => M(c, 0.8, 0));
            for (let t = 0; t < 5; t++) {
                bx(0.02, 0.03, bl - 0.06, M(0x4a3420, 0.7, 0.1), XW + shw + 0.015, 0.3 + t * 0.34, bz);
                for (let i = 0; i < 12; i++)
                    bx(
                        0.14,
                        0.24 + (i % 3) * 0.04,
                        0.1,
                        bm[(i * 3 + t) % 7],
                        XW + shw + 0.07,
                        0.45 + t * 0.34 + (i % 3) * 0.02,
                        bz - bl / 2 + 0.14 + i * 0.15
                    );
            }
            cyl(0.12, 0.12, 0.03, steel, XW + 0.5, 0.015, 13.7, 14);
            cyl(0.015, 0.015, 1.5, steel, XW + 0.5, 0.78, 13.7, 8);
            cyl(0.14, 0.2, 0.28, new THREE.MeshBasicMaterial({ color: 0xffe9b0 }), XW + 0.5, 1.6, 13.7, 14);
            col(XW + 0.5, 13.7, 0.3, 0.3, 1.7);
        }
        table(-19.5, 16.0, 1.6, [-19.9, -19.1]);
        const cmk = M(0xe8e4dc, 0.5, 0.1),
            dark = M(0x22262c, 0.5, 0.3);
        bx(3.4, 0.9, 0.6, cmk, -20.3, 0.45, 18.7);
        bx(3.5, 0.04, 0.66, M(0x7a7f87, 0.4, 0.5), -20.3, 0.92, 18.7);
        col(-20.3, 18.7, 3.5, 0.66, 0.95);
        bx(0.6, 0.02, 0.4, dark, -21.3, 0.945, 18.7);
        cyl(0.012, 0.012, 0.25, steel, -21.3, 1.06, 18.88, 8);
        bx(0.5, 0.3, 0.4, M(0xd0d4d8, 0.4, 0.4), -19.4, 1.09, 18.7);
        bx(0.3, 0.2, 0.01, dark, -19.3, 1.09, 18.49);
        cyl(0.09, 0.11, 0.2, M(0xb0392d, 0.4, 0.5), -20.3, 1.04, 18.7, 12);
        bx(3.4, 0.6, 0.35, cmk, -20.3, 2.0, 18.82);
        bx(0.7, 1.8, 0.65, M(0xf0f2f5, 0.4, 0.1), -17.7, 0.9, 18.65);
        col(-17.7, 18.65, 0.7, 0.65, 1.8);
        bx(0.02, 0.5, 0.04, steel, -17.34, 1.2, 18.35);
        bx(0.9, 1.9, 0.5, M(0x7d8a95, 0.5, 0.5), -17.4, 0.95, ZW + 0.25);
        col(-17.4, ZW + 0.25, 0.9, 0.5, 1.9);
        for (let k = 0; k < 4; k++) bx(0.7, 0.02, 0.01, dark, -17.4, 1.55 + k * 0.06, ZW + 0.505);
        plane(
            lobbyCreateTextureFromCanvas(
                (ctx, w, h) => {
                    ctx.fillStyle = '#f2c230';
                    ctx.fillRect(0, 0, w, h);
                    ctx.fillStyle = '#222';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.font = 'bold 48px sans-serif';
                    ctx.fillText('清掃用具', w / 2, h / 2);
                },
                256,
                96
            ),
            0.5,
            0.19,
            -17.4,
            1.3,
            ZW + 0.506,
            0
        );
        cyl(0.015, 0.015, 1.5, M(0x9a7a50, 0.8, 0), -18.15, 0.75, ZW + 0.15, 6);
        bx(0.22, 0.08, 0.22, M(0xe8e4dc, 0.9, 0), -18.15, 0.04, ZW + 0.2);
        cyl(0.17, 0.13, 0.28, M(0x3a78d2, 0.6, 0.1), -18.6, 0.14, ZW + 0.35, 14);
        for (const sd of [1, -1]) {
            const m = bx(0.35, 0.6, 0.01, M(0xf2c230, 0.6, 0), -19.3, 0.3, ZW + 0.7 + sd * 0.09);
            m.rotation.x = sd * 0.25;
        }
        [
            [-19.8, 0xe9c32a],
            [-19.3, 0x3a6fc4],
            [-18.8, 0x2f9a58],
        ].forEach(([gx, gc]) => {
            bx(0.36, 0.7, 0.34, M(gc, 0.6, 0.05), gx, 0.35, ZW + 0.3);
            col(gx, ZW + 0.3, 0.36, 0.34, 0.7);
            lobbyBins.push({
                kind: { 15319850: 'plastic', 3829700: 'paper', 3119704: 'bottle' }[gc],
                x: gx,
                z: ZW + 0.3,
            });
        });
        const potM = M(0xb5653a, 0.8, 0),
            leafM = [M(0x2f7a3c, 0.8, 0), M(0x3f9a4a, 0.8, 0)];
        for (const [px, pz] of [
            [-15.0, 13.5],
            [XW + 0.4, 18.5],
            [-16.3, 18.5],
        ]) {
            cyl(0.2, 0.15, 0.4, potM, px, 0.2, pz, 14);
            col(px, pz, 0.45, 0.45, 1.3);
            cyl(0.185, 0.185, 0.02, M(0x3b2a1c, 0.95, 0), px, 0.4, pz, 14);
            cyl(0.022, 0.03, 0.8, M(0x6b4a30, 0.85, 0), px, 0.8, pz, 8);
            for (let k = 0; k < 6; k++) {
                const m = add(
                    new THREE.SphereGeometry(0.2, 8, 6),
                    leafM[k % 2],
                    px + Math.cos(k * 2.4) * 0.15,
                    0.56 + k * 0.1,
                    pz + Math.sin(k * 2.4) * 0.15
                );
                m.scale.set(1, 0.6, 1);
            }
        }
    }
}
