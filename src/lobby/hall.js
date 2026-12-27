// ===== 新ロビー: 変換した形(lobby/lobby_new.bin)と、歩ける高さの地図(lobby/lobby_hf.bin) =====
const lobbyHF = { ready: false, w: 0, h: 0, x0: 0, z0: 0, res: 0.25, y0: 0, data: null };
function lobbyNewBuffer(path, b64Name) {
    const b64 = window[b64Name];
    if (typeof b64 === 'string') {
        const bin = atob(b64),
            u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        return Promise.resolve(u.buffer);
    }
    return rlFile((window.BL_BASE || './') + path);
}
// lobby_new.bin(BLL2): 材質の種類ごとのメッシュ。種類 0=金属(壁・柱・梁・扉・置物) 1=つや消し(床・天井) 2=発光 3=ガラス
function lobbyParseBin(buf) {
    const dv = new DataView(buf);
    if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'BLL2')
        throw new Error('lobby_new.bin の形式が違う');
    let o = 4;
    const mn = [],
        mx = [];
    for (let i = 0; i < 3; i++) {
        mn.push(dv.getFloat32(o, true));
        o += 4;
    }
    for (let i = 0; i < 3; i++) {
        mx.push(dv.getFloat32(o, true));
        o += 4;
    }
    const n = dv.getUint32(o, true);
    o += 4;
    const out = [];
    for (let k = 0; k < n; k++) {
        const kind = dv.getUint32(o, true),
            nv = dv.getUint32(o + 4, true),
            ni = dv.getUint32(o + 8, true);
        o += 12;
        const q = new Uint16Array(buf, o, nv * 3);
        o += nv * 6;
        const pos = new Float32Array(nv * 3);
        for (let i = 0; i < nv; i++)
            for (let a = 0; a < 3; a++) pos[i * 3 + a] = mn[a] + ((mx[a] - mn[a]) * q[i * 3 + a]) / 65535;
        const col = new Uint8Array(buf, o, nv * 3);
        o += nv * 3;
        o = (o + 3) & ~3;
        const big = nv > 65535;
        const idx = big ? new Uint32Array(buf, o, ni) : new Uint16Array(buf, o, ni);
        o += ni * (big ? 4 : 2);
        o = (o + 3) & ~3;
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
        g.setIndex(new THREE.BufferAttribute(idx, 1));
        g.computeBoundingSphere();
        out.push({ kind, geo: g });
    }
    return out;
}
function lobbyHFRaw(x, z, d) {
    const i = Math.floor((x - lobbyHF.x0) / lobbyHF.res),
        j = Math.floor((z - lobbyHF.z0) / lobbyHF.res);
    if (i < 0 || j < 0 || i >= lobbyHF.w || j >= lobbyHF.h) return 254;
    return (d || lobbyHF.data)[j * lobbyHF.w + i];
}
function lobbyHFLayer(x, y) {
    return x > 15 && y > 4.9 && lobbyHF.up ? (y > 8.6 ? lobbyHF.up : lobbyHF.mid) : lobbyHF.data;
} // 2階と屋上は武器庫の真上なので、床の表を分けてある
function lobbyHFH(v) {
    return v / 10 + lobbyHF.y0;
}
const LHF_OFF = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [0.7, 0.7],
    [-0.7, 0.7],
    [0.7, -0.7],
    [-0.7, -0.7],
];
// 体の周りの点が、壁・穴・段差(STEP_HEIGHT超え)に当たっていれば true
function lobbyHFBlocked(x, z, y) {
    if (hq.built) {
        const h = hqBlocked(x, z, y);
        if (h !== null) return h;
    }
    if (gal.built) {
        const g = galBlocked(x, z, y);
        if (g !== null) return g;
    }
    if (elv.built) {
        const e = elvBlocked(x, z, y);
        if (e !== null) return e;
    }
    const r = PLAYER_RADIUS * 0.9,
        lim = y + STEP_HEIGHT + COLLISION_MARGIN,
        L = lobbyHFLayer(x, y);
    for (const o of LHF_OFF) {
        const v = lobbyHFRaw(x + o[0] * r, z + o[1] * r, L);
        if (v >= 250 || lobbyHFH(v) > lim) return true;
    }
    return false;
}
// 足元の床の高さ(いまの高さ+段差で届く範囲のうち一番高い所)
function lobbyHFGround(x, z, y) {
    if (hq.built) {
        const h = hqGround(x, z, y);
        if (h !== null) return h;
    }
    if (gal.built) {
        const g = galGround(x, z, y);
        if (g !== null) return g;
    }
    if (elv.built) {
        const e = elvGround(x, z, y);
        if (e !== null) return e;
    }
    const r = PLAYER_RADIUS * 0.9,
        lim = y + STEP_HEIGHT + COLLISION_MARGIN,
        L = lobbyHFLayer(x, y);
    let best = -1e9;
    for (const o of LHF_OFF) {
        const v = lobbyHFRaw(x + o[0] * r, z + o[1] * r, L);
        if (v < 250) {
            const h = lobbyHFH(v);
            if (h <= lim && h > best) best = h;
        }
    }
    return best > -1e8 ? best : y;
}
// その場所の床の高さ(物を置く時用)
function lobbyHFFloor(x, z) {
    const v = lobbyHFRaw(x, z);
    return v < 250 ? lobbyHFH(v) : NLT.floorY;
}

// 新ロビーのポッド配置: 原作(Rivals)と同じ位置。黒い通路の両脇に壁沿いで11基ずつ(左=1v1の列、右=チーム戦の列)
// 座標は設計用のD座標で書いて nlX/nlZ でゲーム内へ変換する
function lobbyBuildNewPods() {
    const padTex = lobbyCreatePodPadTexture();
    const pad2v1 = lobbyCreatePodPadTexture(true);
    const padGray = lobbyCreatePodPadTexture(false, true);
    const pad3v3 = lobbyCreatePodPadTexture(false, false, true);
    const padFfa = lobbyCreatePodPadTexture(false, false, false, true);
    const ZS = [-25.8, -29.5, -35.4, -39.1, -46.4, -50.2, -54.2, -57.9, -61.6, -64.9, -68.1];
    const D = (g) => ({ duelGroup: g });
    // 左: 1v1が隣り合い(2基で1組)×5組 + FFA
    const left = [];
    for (let i = 0; i < 10; i++) left.push([padTex, '0/1', false, undefined, undefined, D(Math.floor(i / 2))]);
    left.push([padFfa, '0/6', true, 'ffa', null]);
    // 右: 2v2(A,B)×2組、3v3(A,B)、2v1(A,B)、2v2v2(A,B,C)
    const right = [
        [padTex, '0/2', true, undefined, 'A2'],
        [padTex, '0/2', true, undefined, 'B2'],
        [padTex, '0/2', true, undefined, 'A2'],
        [padTex, '0/2', true, undefined, 'B2'],
        [pad3v3, '0/3', true, '3v3', 'A'],
        [pad3v3, '0/3', true, '3v3', 'B'],
        [pad2v1, '0/2', true, '2v1', 'A'],
        [pad2v1, '0/1', true, '2v1', 'B'],
        [padTex, '0/2', true, '2v2v2', 'A'],
        [padTex, '0/2', true, '2v2v2', 'B'],
        [padGray, '0/2', true, '2v2v2', 'C'],
    ];
    // xD: 列の中心 / wallD: 画面を掛ける壁 / yawD: 画面の向き / kxD: 台の横位置(通路側)
    const place = (col, xD, wallD, yawD, kxD) => {
        col.forEach((e, i) => {
            const cx = nlX(xD),
                z = nlZ(ZS[i]);
            const [tex, cap, ranked, variant, slot, extra] = e;
            lobbyCreatePodStation(
                1,
                z,
                tex,
                cap,
                ranked,
                variant,
                slot === 'A2' || slot === 'B2' ? null : slot,
                Object.assign(
                    {
                        cx,
                        padW: 4.2,
                        padD: 3.3,
                        flat: true,
                        radius: 1.65,
                        yOff: lobbyHFFloor(cx, z),
                        wall: true,
                        wallX: nlX(wallD),
                        wallYaw: nlYaw(yawD),
                        kiosk: [nlX(kxD), nlZ(ZS[i] + 1.2)],
                    },
                    extra || {}
                )
            );
        });
    };
    place(left, -8.3, -10.9, Math.PI / 2, -6.6);
    place(right, 4.3, 6.5, -Math.PI / 2, 2.6);
    // 2v2はハブに近い順に(A,B)=1組目、(A,B)=2組目
    const pods2v2 = lobbyPods.filter((p) => p.is2v2).sort((a, b) => a.zPos - b.zPos);
    pods2v2.forEach((p, idx) => {
        p.groupId = Math.floor(idx / 2);
        p.teamSlot = idx % 2 === 0 ? 'A' : 'B';
    });
}

// 射撃場ホールの入口: 触れるとロードアウト選択が開き、閉じると射撃場へ
const LOBBY_RANGE_GATE = { x: 0, z: 0, radius: 2.2, cool: 0, waiting: false };
let lobbyRangeGateSign = null;
function lobbyBuildRangeGate() {
    LOBBY_RANGE_GATE.x = LOBBY_HANGAR ? 10 : nlX(-2);
    LOBBY_RANGE_GATE.z = LOBBY_HANGAR ? -14 : nlZ(20);
    if (LOBBY_HANGAR) LOBBY_RANGE_GATE.radius = 1.9;
    const y = lobbyHFFloor(LOBBY_RANGE_GATE.x, LOBBY_RANGE_GATE.z);
    const grp = new THREE.Group();
    grp.position.set(LOBBY_RANGE_GATE.x, y, LOBBY_RANGE_GATE.z);
    const orange = new THREE.MeshBasicMaterial({ color: 0xff8800, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(LOBBY_RANGE_GATE.radius, 0.05, 6, 48), orange);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.05;
    grp.add(ring);
    const disc = new THREE.Mesh(
        new THREE.CircleGeometry(LOBBY_RANGE_GATE.radius, 48),
        new THREE.MeshBasicMaterial({
            color: 0xff8800,
            transparent: true,
            opacity: 0.18,
            toneMapped: false,
            depthWrite: false,
        })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.04;
    grp.add(disc);
    // 頭上の看板は付けない: 文字は床の円の中に描く(ハブから入ってくる向きで読める)
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 512;
    const c = cv.getContext('2d');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffffff';
    c.font = 'bold 150px sans-serif';
    c.fillText('射撃場', 256, 210);
    c.fillStyle = '#ffb04d';
    c.font = 'bold 38px sans-serif';
    c.fillText('触れるとロードアウト選択', 256, 340);
    const tex = new THREE.CanvasTexture(cv);
    const label = new THREE.Mesh(
        new THREE.PlaneGeometry(LOBBY_RANGE_GATE.radius * 1.7, LOBBY_RANGE_GATE.radius * 1.7),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false })
    );
    label.rotation.x = -Math.PI / 2;
    label.position.y = 0.06;
    label.renderOrder = 2;
    grp.add(label);
    lobbyGroup.add(grp);
}
function lobbyCheckRangeGate(dt) {
    if (!NEW_LOBBY || gameMode !== 'lobby' || !lobbyHF.ready) return;
    if (lobbyRangeGateSign)
        lobbyRangeGateSign.rotation.y = Math.atan2(
            camera.position.x - LOBBY_RANGE_GATE.x,
            camera.position.z - LOBBY_RANGE_GATE.z
        );
    if (LOBBY_RANGE_GATE.cool > 0) {
        LOBBY_RANGE_GATE.cool -= dt || 0.016;
        return;
    }
    if (duel.active || botMatch.active) return;
    const inside =
        Math.hypot(player.position.x - LOBBY_RANGE_GATE.x, player.position.z - LOBBY_RANGE_GATE.z) <
        LOBBY_RANGE_GATE.radius;
    if (LOBBY_RANGE_GATE.waiting) {
        // ロードアウト選択を閉じたら射撃場へ(閉じた時に入口から離れていたら取り消し)
        if (!loadoutScreenOpen) {
            LOBBY_RANGE_GATE.waiting = false;
            LOBBY_RANGE_GATE.cool = 3;
            if (inside) enterShootingRange();
        }
        return;
    }
    if (inside) {
        // 入口に触れた: ロードアウト選択を自動で開く(射撃場の中では、赤いゴミ箱の所でだけ替えられる)
        openLoadoutScreen();
        if (loadoutScreenOpen) LOBBY_RANGE_GATE.waiting = true;
        else {
            LOBBY_RANGE_GATE.cool = 3;
            enterShootingRange();
        }
    }
}

// 休憩所の入口: ホールの壁のくぼみに、旧ロビーと同じ壁・枠をはめる(休憩所の中身は旧コードがそのまま作る)
function lobbyBuildBreakEntrance() {
    const B = BREAK;
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x181b22, roughness: 0.7, metalness: 0.4 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.8 });
    const neon = new THREE.MeshBasicMaterial({ color: 0x00d9ff, toneMapped: false });
    const add = (w, h, d, mat, x, y, z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        lobbyGroup.add(m);
        return m;
    };
    const HH = 3.75,
        z0 = 3.25,
        z1 = 5.75,
        xw = B.wallX,
        xIn = B.xIn,
        xOut = -9.95;
    const gz0 = B.doorZ - B.doorW / 2,
        gz1 = B.doorZ + B.doorW / 2;
    // 壁(ドアの穴あき): 旧ロビーの通路の壁と同じ厚み
    const t = xw - xIn,
        cx = (xw + xIn) / 2;
    add(t, HH, gz0 - z0, wallMat, cx, HH / 2, (z0 + gz0) / 2);
    add(t, HH, z1 - gz1, wallMat, cx, HH / 2, (gz1 + z1) / 2);
    add(t, HH - B.doorH, B.doorW, wallMat, cx, (HH + B.doorH) / 2, B.doorZ);
    // くぼみの両脇と天井
    for (const zz of [z0 - 0.1, z1 + 0.1]) {
        add(xOut - xw, HH, 0.2, wallMat, (xw + xOut) / 2, HH / 2, zz);
        lobbyColliders.push({ minX: xw, maxX: xOut, minY: 0, maxY: HH, minZ: zz - 0.1, maxZ: zz + 0.1 });
        add(0.08, HH * 0.8, 0.12, neon, xOut - 0.05, HH * 0.45, zz + (zz < B.doorZ ? 0.12 : -0.12));
    }
    add(xOut - xw, 0.2, z1 - z0 + 0.4, wallMat, (xw + xOut) / 2, HH + 0.1, (z0 + z1) / 2);
    add(xOut - xIn, 0.02, z1 - z0, floorMat, (xIn + xOut) / 2, 0.005, (z0 + z1) / 2);
}

// ---- 新ロビーの置物(元モデルの置物の位置そのまま。形はこのゲームの作り方で作り直す) ----
// 座標はすべて設計用のD座標(ハブ中心が原点)。高さもD座標(ハブの床が0)で、F座標へは nlX/nlZ と NLT.floorY で直す
function nlP(x, y, z) {
    return new THREE.Vector3(nlX(x), y + NLT.floorY, nlZ(z));
}
// D座標で(dx,dz)の方を向く時のヨー(F座標は180°回っているので向きも反転する)
function nlFaceYaw(dx, dz) {
    return Math.atan2(-dx, -dz);
}
const NL_PALMS = [
    // b: 幹の根元 / t: 幹の先 / c,s: 葉の茂みの中心と大きさ / r: 幹の太さ(元モデルから測った値)
    { b: [2.39, 0.47, 66.08], t: [1.96, 6.16, 66.69], c: [1.94, 7.54, 66.7], s: [3.53, 2.98, 3.41], r: 0.45 },
    { b: [-6.89, -1.48, 62.34], t: [-6.51, 5.48, 63.09], c: [-6.52, 7.13, 63.1], s: [4.33, 3.59, 4.17], r: 0.5 },
    { b: [-6.92, -0.27, 63.3], t: [-4.22, 4.99, 61.92], c: [-3.75, 6.17, 61.85], s: [4.05, 3.82, 3.79], r: 0.5 },
    { b: [15.13, -1.65, -7.5], t: [16.31, 4.63, -7.89], c: [16.35, 5.97, -7.96], s: [4.12, 3.24, 4.35], r: 0.55 },
    { b: [26.44, 0.66, -6.81], t: [25.36, 3.82, -7.55], c: [25.22, 5.02, -7.64], s: [3.69, 3.47, 3.78], r: 0.55 },
    { b: [-9.13, 0.51, -8.16], t: [-9.63, 6.52, -8.16], c: [-9.65, 7.92, -8.16], s: [3.84, 3.2, 4.05], r: 0.36 },
    { b: [6.19, 0.52, -6.67], t: [6.8, 6.89, -6.67], c: [6.83, 8.38, -6.67], s: [4.14, 3.12, 4.3], r: 0.39 },
    { b: [3.19, 0.33, 10.53], t: [2.79, 4.63, 10.53], c: [2.76, 5.97, 10.53], s: [3.65, 3.07, 3.85], r: 0.33 },
    { b: [-7.61, 0.39, 9.88], t: [-6.91, 3.9, 9.34], c: [-6.87, 4.98, 9.29], s: [3.47, 3.0, 3.35], r: 0.45 },
];
const NL_FERNS = [
    { c: [25.89, -7.47], y0: 0.68, s: [2.22, 0.92, 2.11] },
    { c: [16.02, -7.44], y0: 0.56, s: [2.78, 1.0, 2.29] },
    { c: [-9.51, 6.44], y0: 0.46, s: [2.3, 0.9, 2.46] },
    { c: [4.09, -7.8], y0: 0.43, s: [2.73, 1.07, 2.35] },
    { c: [-5.64, 11.17], y0: 0.46, s: [2.44, 0.89, 2.29] },
    { c: [-9.27, -7.35], y0: 0.43, s: [1.91, 0.77, 1.6] },
    { c: [4.62, 8.12], y0: 0.46, s: [2.18, 1.0, 2.77] },
];
// ハブの天井の上の茂み(幹なし)
const NL_CANOPY = [
    [4.1, 16.6, 3.5],
    [4.11, 16.65, -3.06],
    [-4.97, 16.61, 1.72],
    [1.04, 16.61, 0.84],
    [-6.17, 16.67, -5.46],
    [-2.04, 16.67, 3.5],
    [1.16, 16.67, -6.31],
    [-8.88, 16.67, 0.33],
    [0.53, 16.67, -2.51],
    [-1.65, 16.93, 6.96],
];
// 水風船(バケツの中。バケツ本体は元モデルの形のまま残してある)
const NL_BALLOONS = [
    [27.25, 1.04, -4.04],
    [27.36, 1.03, -3.93],
    [27.28, 1.11, -3.77],
    [27.2, 1.01, -3.77],
    [27.21, 1.17, -3.93],
    [27.11, 1.1, -3.84],
    [27.09, 1.04, -3.98],
    [1.64, 1.03, 11.42],
    [1.65, 1.17, 11.29],
    [1.77, 1.12, 11.16],
    [1.77, 1.11, 11.36],
    [1.52, 1.05, 11.3],
    [1.82, 1.02, 11.25],
    [1.59, 1.04, 11.15],
    [2.09, -0.01, -42.62],
    [2.19, -0.11, -42.57],
    [2.1, 0.05, -42.45],
    [2.03, -0.08, -42.36],
    [1.96, -0.09, -42.5],
    [2.19, -0.1, -42.37],
    [2.23, -0.02, -42.48],
    [-5.63, 1.04, -10.67],
    [-5.51, 1.04, -10.8],
    [-5.71, 1.01, -10.96],
    [-5.59, 1.1, -10.93],
    [-5.8, 1.11, -10.9],
    [-5.66, 1.17, -10.8],
    [-5.78, 1.04, -10.72],
    [1.5, -0.66, -69.54],
    [1.63, -0.5, -69.64],
    [1.49, -0.57, -69.67],
    [1.57, -0.56, -69.48],
    [1.74, -0.63, -69.54],
    [1.59, -0.65, -69.77],
    [1.74, -0.63, -69.7],
];

// ヤシの葉1枚: 根元から外へ伸びて垂れる細長い葉(3区切り)
function nlFrondGeo(len, width, rise, droop) {
    const pts = [];
    const prof = [
        [0, 0, 0.05],
        [0.35, rise, 1.0],
        [0.7, rise * 0.4 - droop * 0.35, 0.75],
        [1.0, -droop, 0.08],
    ];
    for (const [t, y, w] of prof) {
        pts.push([t * len, y, (-w * width) / 2], [t * len, y + 0.02, (w * width) / 2]);
    }
    const pos = [],
        idx = [];
    for (const p of pts) pos.push(p[0], p[1], p[2]);
    for (let i = 0; i < prof.length - 1; i++) {
        const a = i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
}
function nlAddCrown(origin, spanX, spanZ, height, n, mat, seed) {
    const len = Math.max(spanX, spanZ) * 0.55;
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + seed;
        const k = 0.85 + 0.3 * (((i * 7 + seed * 13) % 5) / 5);
        const f = new THREE.Mesh(nlFrondGeo(len * k, 0.7, height * 0.35, height * 0.75), mat);
        f.position.copy(origin);
        f.rotation.y = a;
        f.rotation.z = 0.08 * ((i % 3) - 1);
        lobbyGroup.add(f);
    }
}
function lobbyBuildNewProps() {
    const trunkMat = new THREE.MeshStandardMaterial({
        color: 0x4a3424,
        roughness: 0.9,
        metalness: 0.05,
        flatShading: true,
    });
    const ringMat = new THREE.MeshStandardMaterial({
        color: 0x33241a,
        roughness: 0.9,
        metalness: 0.05,
        flatShading: true,
    });
    const leafMat = new THREE.MeshStandardMaterial({
        color: 0x2f7d3a,
        roughness: 0.8,
        metalness: 0.0,
        flatShading: true,
        side: THREE.DoubleSide,
    });
    const leafDark = new THREE.MeshStandardMaterial({
        color: 0x23602d,
        roughness: 0.8,
        metalness: 0.0,
        flatShading: true,
        side: THREE.DoubleSide,
    });
    const fernMat = new THREE.MeshStandardMaterial({
        color: 0x3f9a45,
        roughness: 0.8,
        metalness: 0.0,
        flatShading: true,
        side: THREE.DoubleSide,
    });
    const up = new THREE.Vector3(0, 1, 0);
    // ヤシ: 幹は根元から先へ少しずつ細くなる筒を4本つなぐ。先に葉を放射状に
    NL_PALMS.forEach((p, pi) => {
        const b = nlP(...p.b),
            t = nlP(...p.t),
            c = nlP(...p.c);
        const SEG = 4;
        for (let i = 0; i < SEG; i++) {
            const u0 = i / SEG,
                u1 = (i + 1) / SEG;
            // 少しだけ弓なりに(中ほどを茂みの反対側へ)
            const bend = (u) =>
                new THREE.Vector3()
                    .lerpVectors(b, t, u)
                    .add(new THREE.Vector3(c.x - t.x, 0, c.z - t.z).multiplyScalar(-0.25 * Math.sin(u * Math.PI)));
            const p0 = bend(u0),
                p1 = bend(u1),
                d = new THREE.Vector3().subVectors(p1, p0),
                L = d.length();
            const r0 = p.r * 0.5 * (1 - u0 * 0.45),
                r1 = p.r * 0.5 * (1 - u1 * 0.45);
            const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, L, 7), trunkMat);
            seg.position.copy(p0).addScaledVector(d, 0.5);
            seg.quaternion.setFromUnitVectors(up, d.normalize());
            lobbyGroup.add(seg);
            const ring = new THREE.Mesh(new THREE.CylinderGeometry(r1 * 1.12, r1 * 1.12, 0.12, 7), ringMat);
            ring.position.copy(p1);
            ring.quaternion.copy(seg.quaternion);
            lobbyGroup.add(ring);
        }
        nlAddCrown(
            t.clone().add(new THREE.Vector3(0, 0.15, 0)),
            p.s[0],
            p.s[2],
            p.s[1],
            9,
            pi % 2 ? leafMat : leafDark,
            pi * 0.7
        );
        nlAddCrown(
            t.clone().add(new THREE.Vector3(0, 0.35, 0)),
            p.s[0] * 0.6,
            p.s[2] * 0.6,
            p.s[1] * 0.7,
            5,
            leafMat,
            pi * 0.7 + 0.35
        );
    });
    // シダ: 植え込みの土から低く広がる葉
    NL_FERNS.forEach((f, fi) => {
        const o = nlP(f.c[0], f.y0, f.c[1]);
        const len = Math.max(f.s[0], f.s[2]) * 0.5;
        for (let i = 0; i < 11; i++) {
            const a = (i / 11) * Math.PI * 2 + fi;
            const m = new THREE.Mesh(
                nlFrondGeo(len * (0.75 + (0.25 * ((i * 3) % 4)) / 3), 0.42, f.s[1] * 0.9, f.s[1] * 0.15),
                fernMat
            );
            m.position.copy(o);
            m.rotation.y = a;
            m.rotation.z = 0.35;
            lobbyGroup.add(m);
        }
    });
    NL_CANOPY.forEach((c, i) =>
        nlAddCrown(nlP(c[0], c[1] + 0.6, c[2]), 3.9, 3.9, 2.7, 9, i % 2 ? leafMat : leafDark, i * 0.9)
    );
    // 水風船: 色とりどりの小さい玉
    const bcols = [0xff4d6d, 0x3fa9ff, 0x4dd97a, 0xffb02e, 0xffe14d, 0xb46bff, 0xff7ad9];
    const bmats = bcols.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.0 }));
    const bgeo = new THREE.SphereGeometry(0.115, 10, 8);
    NL_BALLOONS.forEach((q, i) => {
        const m = new THREE.Mesh(bgeo, bmats[i % 7]);
        m.position.copy(nlP(...q));
        m.scale.set(1, 1.15, 1);
        lobbyGroup.add(m);
    });
    lobbyBuildToyPoliceCar();
}
// おもちゃのパトカー(元モデルの位置・向き・大きさに合わせる。車輪の位置から向きを出した)
function lobbyBuildToyPoliceCar() {
    const g = new THREE.Group();
    const c = nlP(17.05, 0.8, 9.05);
    g.position.copy(c);
    g.rotation.y = nlFaceYaw(1.155, 0.47) - Math.PI / 2; // 車の前(+x)を元モデルの前へ
    const mt = (col, r, m) => new THREE.MeshStandardMaterial({ color: col, roughness: r, metalness: m });
    const black = mt(0x15171c, 0.4, 0.3),
        white = mt(0xeef1f5, 0.35, 0.2),
        glass = mt(0x22344a, 0.15, 0.5),
        tire = mt(0x0b0c0f, 0.9, 0.0),
        hub = mt(0x9aa3ad, 0.3, 0.7);
    const box = (w, h, d, m, x, y, z) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(x, y, z);
        g.add(b);
        return b;
    };
    box(2.2, 0.36, 1.12, black, 0, 0.38, 0); // 下回り(黒)
    box(1.2, 0.2, 1.14, white, 0.02, 0.47, 0); // 白いドア
    box(1.16, 0.38, 1.0, white, -0.12, 0.75, 0); // 屋根
    box(1.0, 0.28, 1.02, glass, -0.12, 0.74, 0); // 窓
    box(0.42, 0.04, 1.0, glass, 0.5, 0.7, 0).rotation.z = -0.9; // フロントガラス
    const red = new THREE.MeshBasicMaterial({ color: 0xff2a3a, toneMapped: false }),
        blue = new THREE.MeshBasicMaterial({ color: 0x2a6bff, toneMapped: false });
    box(0.26, 0.1, 0.34, red, -0.12, 1.0, -0.2);
    box(0.26, 0.1, 0.34, blue, -0.12, 1.0, 0.2);
    const lamp = new THREE.MeshBasicMaterial({ color: 0xfff2c0, toneMapped: false });
    box(0.04, 0.08, 0.2, lamp, 1.11, 0.42, -0.38);
    box(0.04, 0.08, 0.2, lamp, 1.11, 0.42, 0.38);
    for (const [x, z] of [
        [0.62, 0.48],
        [0.62, -0.48],
        [-0.62, 0.48],
        [-0.62, -0.48],
    ]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.16, 12), tire);
        w.rotation.x = Math.PI / 2;
        w.position.set(x, 0.215, z);
        g.add(w);
        const h = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.17, 8), hub);
        h.rotation.x = Math.PI / 2;
        h.position.set(x, 0.215, z);
        g.add(h);
    }
    lobbyGroup.add(g);
}

// ---- 武器庫: ホールの両側の壁(元モデルの展示用ライトが照らしている所)に武器ラックを掛ける ----
// 右の壁 D x=14.5、左の壁 D x=-18.5。ホールの床はF座標でちょうど0
const NL_HALL_RACKS = [
    // [壁, D z, 武器, 長さ, 追加オプション]
    ['R', 19.4, 'ar', 2.3],
    ['R', 27.44, 'sniper', 2.5],
    ['R', 36.4, 'shotgun', 2.2],
    ['R', 45.36, 'rpg', 2.4],
    ['R', 54.32, 'dmr', 2.4],
    ['L', 19.88, 'revolver', 1.9],
    ['L', 28.84, 'katana', 2.4, { roll: 0.42 }],
    ['L', 37.8, 'crossbow', 2.2],
    ['L', 46.76, 'shield', 1.9],
    ['L', 55.72, 'knife', 1.5],
];
function lobbyBuildHallArmoury() {
    for (const [side, zD, key, len, extra] of NL_HALL_RACKS) {
        if (!WEAPON_REGISTRY[key]) continue;
        const xD = side === 'R' ? 14.5 : -18.5;
        const yaw = side === 'R' ? Math.PI / 2 : -Math.PI / 2;
        const label = (typeof WEAPON_DISPLAY_NAME !== 'undefined' && WEAPON_DISPLAY_NAME[key]) || key;
        lobbyCreateWeaponRack(nlX(xD), nlZ(zD), yaw, key, label, Object.assign({ length: len }, extra || {}));
    }
}

// ---- 人の置物: 元モデルで人形が立っていた所に、このゲームのキャラを置く ----
function nlSkinIdx(slot, id) {
    const i = SKINS[slot].findIndex((d) => d.id === id);
    return i < 0 ? 0 : i;
}
function nlPoseArm(model, i, a) {
    const d = model.userData;
    d.armPivots[i].rotation.set(a[0], a[1], a[2]);
    d.armElbows[i].rotation.set(a[3], 0, 0);
    d.armWrists[i].rotation.set(a[4] || 0, 0, 0);
}
function nlPlaceFigure(xD, yFootD, zD, faceDx, faceDz, color, skin, pose) {
    const m = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, color);
    m.position.copy(nlP(xD, yFootD, zD));
    m.rotation.y = nlFaceYaw(faceDx, faceDz);
    m.traverse((o) => {
        o.raycast = () => {};
    });
    if (skin)
        applySkinToModel(
            m,
            skinPack({
                head: nlSkinIdx('head', skin[0]),
                torso: nlSkinIdx('torso', skin[1]),
                shoes: nlSkinIdx('shoes', skin[2]),
            })
        );
    if (pose) pose(m);
    lobbyGroup.add(m);
    return m;
}
function lobbyBuildNewNpcs() {
    // つきあたりの広間: 本を読んでいる人(元モデルの読書キャラの位置)
    nlPlaceFigure(-3.12, -1.15, -70.63, 0, 1, 0x7a5cff, ['neko', 'parka', 'sneaker'], (m) => {
        nlPoseArm(m, 0, [-0.95, 0.25, 0.15, -1.05, 0.2]);
        nlPoseArm(m, 1, [-0.95, -0.25, -0.15, -1.05, 0.2]);
        m.userData.upperBody.rotation.x = 0.12;
        const book = new THREE.Group();
        const cover = new THREE.MeshStandardMaterial({ color: 0xb8342c, roughness: 0.7 }),
            paper = new THREE.MeshStandardMaterial({ color: 0xf2ecd8, roughness: 0.9 });
        for (const s of [-1, 1]) {
            const half = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.025), cover);
            half.position.set(s * 0.1, 0, 0);
            half.rotation.y = s * -0.35;
            book.add(half);
            const pg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.02), paper);
            pg.position.set(s * 0.1, 0, 0.018);
            pg.rotation.y = s * -0.35;
            book.add(pg);
        }
        book.position.set(0, 1.28, 0.5);
        book.rotation.x = -0.55;
        m.add(book);
    });
    // ブロックの部屋: 立っている人
    nlPlaceFigure(-22.78, 0.56, 6.3, 0, -1, 0xffc857, ['headphone', 'tshirt', 'hightop'], (m) => {
        nlPoseArm(m, 0, [-0.15, 0, 0.12, -0.3]);
        nlPoseArm(m, 1, [-0.15, 0, -0.12, -0.3]);
    });
    // ダイヤ部屋の手前: 腕を組んで壁にもたれる人(水風船のバケツの横)
    nlPlaceFigure(29.17, 0.56, -3.71, -1, 0, 0x9be08a, ['bucket', 'track', 'boot'], (m) => {
        nlPoseArm(m, 0, [-0.55, 0.5, 0.45, -1.75]);
        nlPoseArm(m, 1, [-0.45, -0.5, -0.45, -1.75]);
        m.rotation.z = 0;
        m.userData.upperBody.rotation.x = -0.06;
    });
    // ダイヤ部屋のロープの奥: 6体のマネキン(台の高さは元モデルのまま)。スキンを着せて飾る
    const MANNEQ = [
        [33.04, 1.0, -16.99, ['crown', 'cape', 'flame']],
        [35.85, 0.645, -17.92, ['owl', 'space', 'rocket']],
        [34.7, 0.225, -16.69, ['oni', 'happi', 'geta']],
        [33.33, 0.325, -14.76, ['halo', 'wings', 'winged']],
        [31.09, 0.79, -14.51, ['mohawk', 'spike', 'platform']],
        [31.53, 0.225, -12.58, ['pixelglass', 'sukajan', 'glow']],
    ];
    for (const [x, y, z, sk] of MANNEQ) {
        nlPlaceFigure(x, y, z, 37 - x, -8.5 - z, 0xdfe4ee, sk, (m) => {
            nlPoseArm(m, 0, [-0.05, 0, 0.35, -0.1]);
            nlPoseArm(m, 1, [-0.05, 0, -0.35, -0.1]);
        });
    }
}
