// アリーナ(classic)の寸法。Robloxで作った配置(1スタッド=0.28m)に合わせた: 床100×140スタッド、外壁の厚み5・高さ30
const SKY_ARENA = { halfX: 12.6, halfZ: 18.2, wallH: 8.4, wallT: 1.4, padH: 1.8 };
const skyArenaPads = [];
function skyArenaMesh(geo, x, y, z, ry) {
    const m = new THREE.Mesh(geo, rangeTileMat);
    m.userData.gridBlock = true;
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    duelArenaGroup.add(m);
    return m;
}

function skyBlock(x, y, z, w, h, d, collide) {
    skyArenaMesh(makeRangeBlockGeometry(w, h, d), x, y + h / 2, z);
    if (collide !== false) registerColliderInto(duelColliders, x, y, z, w, h, d);
}

function skyBlockRot(x, y, z, L, H, W, ry) {
    skyArenaMesh(makeRangeBlockGeometry(L, H, W), x, y + H / 2, z, ry);
    const ax = Math.cos(ry),
        az = -Math.sin(ry);
    const bx = Math.sin(ry),
        bz = Math.cos(ry);
    const S = 0.4,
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
            registerColliderInto(duelColliders, x + ax * u + bx * v, y, z + az * u + bz * v, ex, H, ez);
        }
}

// 坂(ウェッジ)。dx,dz=高い側の向き(±1)。見た目は箱の片側の上の頂点を落として作り、当たり判定は1スタッド(0.28m)ずつの階段で近似する
function skyWedge(x, y, z, w, h, d, dx, dz) {
    const geo = dx !== 0 ? makeRangeBlockGeometry(d, h, w) : makeRangeBlockGeometry(w, h, d); // 幅×高さ×坂の長さ(坂は局所+Z向きに高くなる)
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0 && pos.getZ(i) < 0) pos.setY(i, -h / 2);
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    skyArenaMesh(geo, x, y + h / 2, z, Math.atan2(dx, dz));
    const n = Math.max(1, Math.round(h / 0.28));
    const L = dx !== 0 ? w : d; // 坂が伸びる向きの長さ
    for (let i = 0; i < n; i++) {
        const sh = (h * (i + 1)) / n; // この段の高さ
        const lo = -L / 2 + (L * i) / n,
            hi = L / 2; // 低い端からの位置(高い側へ向かって)
        const mid = ((lo + hi) / 2) * (dx !== 0 ? dx : dz),
            len = hi - lo;
        if (dx !== 0) registerColliderInto(duelColliders, x + mid, y, z, len, sh, d);
        else registerColliderInto(duelColliders, x, y, z + mid, w, sh, len);
    }
}

function skySym(fn) {
    fn(1);
    fn(-1);
}

function skyStairsDown(x0, z0, dx, dz, top, width, run, rise) {
    const n = Math.round(top / rise);
    for (let i = 1; i < n; i++) {
        const h = top - rise * i,
            t = (i - 0.5) * run;
        if (dx !== 0) skyBlock(x0 + dx * t, 0, z0, run + 0.01, h, width);
        else skyBlock(x0, 0, z0 + dz * t, width, h, run + 0.01);
    }
}
{
    const HX = SKY_ARENA.halfX,
        HZ = SKY_ARENA.halfZ,
        WH = SKY_ARENA.wallH,
        WT = SKY_ARENA.wallT;

    skyBlock(0, -0.3, 0, HX * 2 + WT * 2, 0.3, HZ * 2 + WT * 2, false);
    skyBlock(0, -6, 0, HX * 2 + WT * 2 + 0.6, 5.7, HZ * 2 + WT * 2 + 0.6, false);
    skyBlock(0, 0, -HZ - WT / 2, HX * 2 + WT * 2, WH, WT);
    skyBlock(0, 0, HZ + WT / 2, HX * 2 + WT * 2, WH, WT);
    skyBlock(-HX - WT / 2, 0, 0, WT, WH, HZ * 2);
    skyBlock(HX + WT / 2, 0, 0, WT, WH, HZ * 2);

    skyBlock(0, WH, -HZ - WT / 2, HX * 2 + WT * 2 + 0.6, 0.35, WT + 0.6, false);
    skyBlock(0, WH, HZ + WT / 2, HX * 2 + WT * 2 + 0.6, 0.35, WT + 0.6, false);
    skyBlock(-HX - WT / 2, WH, 0, WT + 0.6, 0.35, HZ * 2, false);
    skyBlock(HX + WT / 2, WH, 0, WT + 0.6, 0.35, HZ * 2, false);

    registerColliderInto(duelColliders, 0, WH, -HZ - WT / 2, HX * 2 + WT * 2, 40, WT);
    registerColliderInto(duelColliders, 0, WH, HZ + WT / 2, HX * 2 + WT * 2, 40, WT);
    registerColliderInto(duelColliders, -HX - WT / 2, WH, 0, WT, 40, HZ * 2);
    registerColliderInto(duelColliders, HX + WT / 2, WH, 0, WT, 40, HZ * 2);

    // ブロックの配置(Robloxで作ったアリーナをそのまま変換。x,zは床の中心が原点、yは床の上が0、単位はm)
    {
        skyBlock(11.9, 0.84, -11.9, 1.4, 3.36, 1.4);
        skyBlock(9.8, 2.8, -11.9, 2.8, 1.4, 1.4);
        skyBlock(7.7, 0.84, -11.9, 1.4, 3.36, 1.4);
        skyBlock(9.8, 0.0, -11.9, 5.6, 0.84, 1.4);
        skyBlock(9.8, 0.0, 10.5, 5.6, 4.2, 1.4);
        skyWedge(9.8, 0.0, 13.3, 5.6, 4.2, 4.2, 0, -1);
        skyBlock(7.7, 0, 0.0, 4.2, 5.6, 2.8);
        skyBlockRot(4.2, 0, -7.14, 5.6, 5.6, 1.4, 2.62);
        skyBlockRot(6.02, 0.84, 6.09, 1.4, 3.36, 1.4, -2.62);
        skyBlockRot(4.2, 2.8, 7.14, 2.8, 1.4, 1.4, -2.62);
        skyBlockRot(2.38, 0.84, 8.19, 1.4, 3.36, 1.4, -2.62);
        skyBlockRot(4.2, 0.0, 7.14, 5.6, 0.84, 1.4, -2.62);
        skyBlock(0.0, 0, -13.3, 5.6, 5.6, 1.4);
        skyBlock(-2.1, 0.0, -2.1, 1.4, 4.2, 1.4);
        skyBlock(-2.1, 0.0, 2.1, 1.4, 4.2, 1.4);
        skyBlock(2.1, 0.0, -2.1, 1.4, 4.2, 1.4);
        skyBlock(2.1, 0.0, 2.1, 1.4, 4.2, 1.4);
        skyBlock(0.0, 4.2, 0.0, 5.6, 1.4, 5.6);
        skyBlock(0.0, 0, 13.3, 5.6, 5.6, 1.4);
        skyBlockRot(-2.38, 0.84, -8.19, 1.4, 3.36, 1.4, -2.62);
        skyBlockRot(-4.2, 2.8, -7.14, 2.8, 1.4, 1.4, -2.62);
        skyBlockRot(-6.02, 0.84, -6.09, 1.4, 3.36, 1.4, -2.62);
        skyBlockRot(-4.2, 0.0, -7.14, 5.6, 0.84, 1.4, -2.62);
        skyBlockRot(-4.2, 0, 7.14, 5.6, 5.6, 1.4, 2.62);
        skyWedge(-9.8, 0.0, -13.3, 5.6, 4.2, 4.2, 0, 1);
        skyBlock(-9.8, 0.0, -10.5, 5.6, 4.2, 1.4);
        skyBlock(-7.7, 0, 0.0, 4.2, 5.6, 2.8);
        skyBlock(-11.9, 0.84, 11.9, 1.4, 3.36, 1.4);
        skyBlock(-9.8, 2.8, 11.9, 2.8, 1.4, 1.4);
        skyBlock(-7.7, 0.84, 11.9, 1.4, 3.36, 1.4);
        skyBlock(-9.8, 0.0, 11.9, 5.6, 0.84, 1.4);
    }

    {
        const R = 320;
        const geo = new THREE.SphereGeometry(R, 32, 16);
        const pos = geo.attributes.position,
            col = new Float32Array(pos.count * 3);
        const top = new THREE.Color(0x2d78d6),
            hor = new THREE.Color(0xbfe1f8),
            low = new THREE.Color(0xeef4fa),
            c = new THREE.Color();
        for (let i = 0; i < pos.count; i++) {
            const t = pos.getY(i) / R;
            if (t > 0) c.copy(hor).lerp(top, Math.pow(t, 0.55));
            else c.copy(hor).lerp(low, Math.min(1, -t * 3));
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
        duelArenaGroup.add(dome);
        let cd = 23;
        const cr = () => {
            cd = (cd * 16807) % 2147483647;
            return cd / 2147483647;
        };
        const cloudMat = createCloudMaterial(createCloudAlphaTexture(cr, 28, 50, 50, 18, 34), 0.95);
        let sd = 9;
        const rnd = () => {
            sd = (sd * 16807) % 2147483647;
            return sd / 2147483647;
        };
        const cloud = (x, y, z, sc, k) => {
            const sp = new THREE.Sprite(cloudMat);
            sp.position.set(x, y, z);
            sp.scale.set(sc, sc * (k || 0.5), 1);
            sp.raycast = () => {};
            duelArenaGroup.add(sp);
        };
        for (let i = 0; i < 30; i++) {
            const a = rnd() * Math.PI * 2,
                d = 170 + rnd() * 110;
            cloud(Math.cos(a) * d, -45 + rnd() * 60, Math.sin(a) * d, 60 + rnd() * 80);
        }
        for (let i = 0; i < 12; i++) cloud((rnd() - 0.5) * 240, -30 - rnd() * 25, (rnd() - 0.5) * 240, 80 + rnd() * 70);
        cloud(-30, 40, -230, 190, 1.1);
        cloud(-30, 100, -235, 130, 0.9);
    }
}

function skyArenaStandAt(x, z) {
    let top = 0;
    for (const p of skyArenaPads)
        if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) top = Math.max(top, p.top);
    return top;
}
