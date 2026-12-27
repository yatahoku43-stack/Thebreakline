// ============================================================
// 武器投票の候補(接頭辞 vt*)。ヘビーマシンガン・ネイルガン・ブーメラン
//   土台はチート武器と同じ(武器を先に置いて両手をIKで付ける)。それに、台本で動く手と部品(vtHands / vtParts)を足してある
//   Kar98k は自前の仕組み(k98*)。使ってよい所は vtRule、投票そのものは wv*
// ============================================================
const VT_FLOOR = new THREE.Vector3();
let _vtMat = null;
function vtMats() {
    if (_vtMat) return _vtMat;
    const env = revolverStudioEnvMap();
    const M = (color, metalness, roughness, k, o) => {
        const m = new THREE.MeshStandardMaterial(
            Object.assign({ color, metalness, roughness, envMap: env, envMapIntensity: k }, o)
        );
        m.userData.plasticFinished = true;
        return m;
    };
    return (_vtMat = {
        olive: M(0x5d6748, 0.15, 0.58, 0.45),
        oliveD: M(0x3b4230, 0.15, 0.62, 0.4),
        poly: M(0x1c1e22, 0.1, 0.62, 0.35),
        gun: M(0x3a3f46, 0.72, 0.38, 0.75),
        steel: M(0x8d959e, 0.88, 0.28, 0.95),
        brass: M(0xd0a048, 0.9, 0.26, 1.05),
        copper: M(0xb8683c, 0.85, 0.32, 0.95),
        rubber: M(0x101114, 0.0, 0.88, 0.1),
        yellow: M(0xf2ab16, 0.1, 0.36, 0.55),
        yellowD: M(0xb8780a, 0.1, 0.45, 0.45),
        red: M(0xc42a1e, 0.1, 0.42, 0.5),
        white: M(0xeef1f4, 0.0, 0.6, 0.3),
        hot: new THREE.MeshBasicMaterial({ color: 0xff4a1c }),
        carbon: M(0x1a212c, 0.25, 0.42, 0.6),
        orange: M(0xff7a1e, 0.1, 0.4, 0.5),
        cyan: new THREE.MeshBasicMaterial({ color: 0x46e8dc }),
    });
}
function vtInst(geo, mat, n) {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.count = 0;
    m.raycast = () => {};
    return m;
}

// ---------- モデル: ヘビーマシンガン ----------
//   ふた(cover)は前の軸で開く。弾の帯は箱から受け皿まで曲がった道の上に並び、撃つと1発ずつ吸い込まれる
const VT_BELT_N = 13,
    VT_BELT_PITCH = 0.0128;
const VT_BELT = (() => {
    const c = new THREE.CatmullRomCurve3(
        [
            [-0.004, 0.0985, 0.098],
            [0.026, 0.0985, 0.098],
            [0.05, 0.094, 0.098],
            [0.068, 0.078, 0.098],
            [0.079, 0.052, 0.098],
            [0.083, 0.024, 0.098],
            [0.083, -0.016, 0.098],
        ].map((p) => new THREE.Vector3(...p))
    );
    const L = c.getLength(),
        out = [];
    for (let i = 0; i <= 60; i++) out.push(c.getPointAt(i / 60));
    out.len = L;
    return out;
})();
function vtBeltAt(s, out) {
    const u = Math.max(0, Math.min(1, s / VT_BELT.len)) * 60,
        i = Math.min(59, Math.floor(u));
    return out.lerpVectors(VT_BELT[i], VT_BELT[i + 1], u - i);
}
function buildHmgModel(key) {
    const m = vtMats(),
        w = chtWrap(key),
        b = w.userData.body,
        K = chtKit();
    // 機関部
    K.box(m.gun, 0.06, 0.07, 0.3, 0, 0.05, 0.085, 0, 0, 0, 0.006)
        .box(m.olive, 0.066, 0.036, 0.235, 0, 0.038, 0.09, 0, 0, 0, 0.006)
        .box(m.gun, 0.064, 0.008, 0.302, 0, 0.0865, 0.085, 0, 0, 0, 0.002);
    for (let i = 0; i < 5; i++) K.side(m.steel, 0.0045, 0.0705, 0, 0.04, -0.01 + i * 0.048, 8);
    K.box(m.poly, 0.004, 0.026, 0.06, -0.034, 0.052, 0.07, 0, 0, 0, 0.002).box(
        m.steel,
        0.005,
        0.016,
        0.052,
        -0.0345,
        0.052,
        0.07,
        0,
        0,
        0,
        0.001
    ); // 排莢口
    K.box(m.steel, 0.052, 0.006, 0.066, 0.006, 0.0905, 0.098, 0, 0, 0, 0.002).box(
        m.gun,
        0.03,
        0.006,
        0.07,
        0.044,
        0.0865,
        0.098,
        0,
        0,
        -0.35,
        0.002
    ); // 受け皿と、帯の入り口
    // 握り・引き金・銃床
    chtGrip(K, { rubber: m.poly, dark: m.gun, steel: m.steel }, -0.06, -0.018);
    K.box(m.poly, 0.05, 0.06, 0.05, 0, 0.04, -0.085, 0, 0, 0, 0.01)
        .box(m.poly, 0.04, 0.044, 0.13, 0, 0.04, -0.165, 0, 0, 0, 0.01)
        .box(m.poly, 0.036, 0.05, 0.11, 0, 0.006, -0.205, 0.34, 0, 0, 0.012)
        .box(m.poly, 0.046, 0.132, 0.034, 0, 0.004, -0.255, 0, 0, 0, 0.01)
        .box(m.rubber, 0.048, 0.136, 0.016, 0, 0.004, -0.276, 0, 0, 0, 0.007);
    K.box(m.oliveD, 0.042, 0.01, 0.11, 0, 0.065, -0.17, 0, 0, 0, 0.004);
    // 前: 銃身の覆い(穴あき)・ガス管・握り・二脚
    K.box(m.olive, 0.054, 0.052, 0.15, 0, 0.036, 0.31, 0, 0, 0, 0.012);
    for (let i = 0; i < 4; i++)
        K.box(m.poly, 0.0555, 0.007, 0.018, 0, 0.052, 0.258 + i * 0.034, 0, 0, 0, 0.002).box(
            m.poly,
            0.0555,
            0.007,
            0.018,
            0,
            0.03,
            0.258 + i * 0.034,
            0,
            0,
            0,
            0.002
        );
    K.tube(m.gun, 0.0085, 0.0085, 0.29, 0, 0.018, 0.44, 12)
        .tube(m.gun, 0.0125, 0.0125, 0.04, 0, 0.018, 0.56, 14)
        .box(m.gun, 0.02, 0.05, 0.026, 0, 0.044, 0.566, 0, 0, 0, 0.004);
    K.box(m.poly, 0.03, 0.02, 0.05, 0, 0.004, 0.318, 0, 0, 0, 0.006).box(
        m.poly,
        0.032,
        0.1,
        0.036,
        0,
        -0.05,
        0.322,
        -0.1,
        0,
        0,
        0.012
    );
    for (let i = 0; i < 4; i++) K.box(m.rubber, 0.034, 0.006, 0.038, 0, -0.078 + i * 0.016, 0.322, -0.1, 0, 0, 0.002);
    for (const s of [-1, 1])
        K.put(
            m.gun,
            new THREE.CylinderGeometry(0.0052, 0.0052, 0.23, 10),
            s * 0.021,
            0.004,
            0.462,
            Math.PI / 2,
            0,
            0
        ).box(m.rubber, 0.014, 0.01, 0.026, s * 0.021, 0.004, 0.345, 0, 0, 0, 0.003);
    K.box(m.gun, 0.054, 0.016, 0.02, 0, 0.008, 0.578, 0, 0, 0, 0.004);
    // 取っ手・照準
    K.bar(m.gun, 0.006, 0.05, 0.02, 0.08, 0.29, 10, 0, -0.55).box(
        m.poly,
        0.022,
        0.022,
        0.125,
        0.04,
        0.112,
        0.3,
        0,
        0,
        0,
        0.009
    );
    K.box(m.gun, 0.012, 0.052, 0.012, 0, 0.086, 0.612, 0, 0, 0, 0.002)
        .box(m.gun, 0.026, 0.02, 0.004, 0, 0.114, 0.612, 0, 0, 0, 0.001)
        .box(m.white, 0.003, 0.01, 0.005, 0, 0.112, 0.609, 0, 0, 0, 0.001);
    K.done(b);
    // 銃身: 撃ち続けると赤くなる(材質はこの銃だけの物)
    const heatMat = m.gun.clone();
    heatMat.userData.plasticFinished = true;
    heatMat.emissive = new THREE.Color(0x000000);
    const B = chtKit();
    B.tube(heatMat, 0.0155, 0.0135, 0.3, 0, 0.052, 0.5, 18).tube(heatMat, 0.0205, 0.0205, 0.03, 0, 0.052, 0.4, 20);
    for (let i = 0; i < 7; i++) B.tube(heatMat, 0.0195, 0.0195, 0.006, 0, 0.052, 0.43 + i * 0.02, 18);
    B.tube(m.gun, 0.0175, 0.0205, 0.062, 0, 0.052, 0.672, 16);
    for (let i = 0; i < 3; i++) B.box(m.rubber, 0.043, 0.012, 0.007, 0, 0.052, 0.656 + i * 0.015, 0, 0, 0, 0.001);
    B.done(b);
    // ふた: 後ろ端の留め具を押して、上へ開く
    const cover = new THREE.Group();
    cover.position.set(0, 0.0905, 0.228);
    b.add(cover);
    const C = chtKit();
    C.box(m.olive, 0.058, 0.024, 0.25, 0, 0.016, -0.128, 0, 0, 0, 0.008)
        .box(m.gun, 0.02, 0.006, 0.21, 0, 0.031, -0.128, 0, 0, 0, 0.002)
        .box(m.gun, 0.04, 0.012, 0.018, 0, 0.012, -0.258, 0, 0, 0, 0.004)
        .side(m.steel, 0.007, 0.064, 0, 0.004, 0, 12);
    for (let i = 0; i < 7; i++) C.box(m.gun, 0.024, 0.004, 0.012, 0, 0.0355, -0.042 - i * 0.028, 0, 0, 0, 0.001);
    C.box(m.steel, 0.034, 0.005, 0.09, 0, 0.0015, -0.125, 0, 0, 0, 0.001).box(
        m.brass,
        0.012,
        0.006,
        0.05,
        0.008,
        -0.001,
        -0.125,
        0,
        0,
        0,
        0.001
    ); // 裏側の送り爪
    C.box(m.gun, 0.034, 0.024, 0.01, 0, 0.038, -0.225, 0, 0, 0, 0.002).box(
        m.poly,
        0.008,
        0.012,
        0.012,
        0,
        0.049,
        -0.225,
        0,
        0,
        0,
        0.001
    );
    C.done(cover);
    // 弾の箱(左にぶら下がる)
    const box = new THREE.Group();
    box.position.set(0.084, -0.05, 0.098);
    b.add(box);
    const X = chtKit();
    X.box(m.olive, 0.082, 0.12, 0.128, 0, 0, 0, 0, 0, 0, 0.007)
        .box(m.oliveD, 0.086, 0.014, 0.132, 0, 0.054, 0, 0, 0, 0, 0.004)
        .box(m.oliveD, 0.086, 0.01, 0.132, 0, -0.05, 0, 0, 0, 0, 0.003)
        .box(m.steel, 0.01, 0.03, 0.022, 0.043, 0.04, 0, 0, 0, 0, 0.003)
        .box(m.brass, 0.002, 0.03, 0.062, 0.0418, -0.006, 0, 0, 0, 0, 0.0005)
        .box(m.gun, 0.02, 0.016, 0.05, -0.044, 0.046, 0, 0, 0, 0, 0.003);
    X.done(box);
    // 帯: 薬きょう・弾頭・つなぎ金具
    const cg = new THREE.CylinderGeometry(0.005, 0.005, 0.044, 10);
    cg.rotateX(Math.PI / 2);
    const ng = new THREE.CylinderGeometry(0.001, 0.004, 0.022, 10);
    ng.rotateX(Math.PI / 2);
    ng.translate(0, 0, 0.033);
    const lg = new THREE.BoxGeometry(0.0125, 0.0112, 0.012);
    lg.translate(0.003, 0, -0.004);
    const belt = [vtInst(cg, m.brass, VT_BELT_N), vtInst(ng, m.copper, VT_BELT_N), vtInst(lg, m.gun, VT_BELT_N)];
    for (const q of belt) b.add(q);
    const beltTip = new THREE.Object3D();
    b.add(beltTip);
    const charger = new THREE.Group();
    charger.position.set(-0.034, 0.064, 0.03);
    b.add(charger);
    const H = chtKit();
    H.box(m.gun, 0.012, 0.014, 0.04, 0, 0, 0, 0, 0, 0, 0.003).side(m.steel, 0.0075, 0.04, -0.022, 0, -0.006, 12);
    H.done(charger);
    Object.assign(w.userData, {
        cover,
        box,
        boxRest: box.position.clone(),
        belt,
        beltTip,
        charger,
        heatMat,
        isRifle: false,
        gun: { magAmmo: CHT.hmg.mag, maxAmmo: CHT.hmg.mag, weaponKey: 'hmg', reserveCap: CHT.hmg.reserve },
        vtHeat: 0,
        beltFeed: 0,
    });
    chtMuzzle(w, 0, 0.052, 0.72);
    vtBeltDraw(w.userData, 1, VT_BELT_N);
    return w;
}
const _vtA = new THREE.Vector3(),
    _vtB = new THREE.Vector3(),
    _vtC = new THREE.Vector3(),
    _vtM = new THREE.Matrix4(),
    _vtM2 = new THREE.Matrix4(),
    _vtG = new THREE.Matrix4(),
    _vtQ = new THREE.Quaternion(),
    _vtOne = new THREE.Vector3(1, 1, 1),
    _vtE = new THREE.Euler();
function vtBeltDraw(u, lay, left) {
    // lay: 0=箱の中 1=受け皿まで届いた / left: 見せる弾の数
    const tip = (1 - lay) * (VT_BELT.len - 0.03),
        P = VT_BELT_PITCH;
    let n = 0;
    for (let i = 0; i < VT_BELT_N && n < left; i++) {
        const s = tip + (i + u.beltFeed) * P;
        if (s > VT_BELT.len) break;
        vtBeltAt(s, _vtA);
        vtBeltAt(s + 0.004, _vtB).sub(_vtA);
        const lift = (1 - lay) * lay * 4 * Math.max(0, 1 - i / 7);
        _vtA.y += lift * 0.04;
        _vtA.x += lift * 0.018;
        _vtQ.setFromEuler(_vtE.set(0, 0, Math.atan2(_vtB.y, _vtB.x)));
        _vtM.compose(_vtA, _vtQ, _vtOne);
        for (const q of u.belt) q.setMatrixAt(n, _vtM);
        if (!n) u.beltTip.position.copy(_vtA);
        n++;
    }
    for (const q of u.belt) {
        q.count = n;
        q.instanceMatrix.needsUpdate = true;
    }
}

// ---------- モデル: ネイルガン ----------
//   釘の束は、先端から握りの下へ斜めに入る。左に圧力計(残りの釘に合わせて針が動く)、後ろから空気のホース
const VT_NAIL_AXIS = [0, -0.7071, -0.7071];
function buildNailgunModel(key) {
    const m = vtMats(),
        w = chtWrap(key),
        b = w.userData.body,
        K = chtKit();
    K.tube(m.yellow, 0.04, 0.04, 0.12, 0, 0.044, 0.07, 28)
        .tube(m.yellowD, 0.0425, 0.0425, 0.012, 0, 0.044, 0.112, 28)
        .tube(m.poly, 0.036, 0.041, 0.03, 0, 0.044, -0.004, 28)
        .tube(m.poly, 0.024, 0.034, 0.014, 0, 0.044, -0.025, 24)
        .tube(m.gun, 0.034, 0.024, 0.03, 0, 0.044, 0.144, 24);
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        K.put(
            m.steel,
            new THREE.CylinderGeometry(0.0035, 0.0035, 0.01, 6).rotateX(Math.PI / 2),
            Math.cos(a) * 0.031,
            0.044 + Math.sin(a) * 0.031,
            -0.018
        );
    }
    for (let i = 0; i < 4; i++) K.tube(m.yellowD, 0.0412, 0.0412, 0.004, 0, 0.044, 0.03 + i * 0.014, 28);
    K.box(m.poly, 0.026, 0.008, 0.07, 0, 0.087, 0.068, 0, 0, 0, 0.003).box(
        m.yellow,
        0.034,
        0.04,
        0.066,
        0,
        0.004,
        0.004,
        0,
        0,
        0,
        0.01
    );
    chtGrip(K, { rubber: m.rubber, dark: m.poly, steel: m.red }, -0.05, -0.014);
    K.box(m.yellow, 0.038, 0.02, 0.052, 0, -0.112, -0.03, 0.24, 0, 0, 0.006).box(
        m.steel,
        0.016,
        0.02,
        0.016,
        0,
        -0.128,
        -0.036,
        0.24,
        0,
        0,
        0.004
    );
    K.put(
        m.rubber,
        new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(
                [
                    [0, -0.134, -0.038],
                    [0.004, -0.17, -0.052],
                    [0.02, -0.2, -0.09],
                    [0.044, -0.212, -0.14],
                    [0.07, -0.236, -0.176],
                    [0.086, -0.268, -0.19],
                ].map((p) => new THREE.Vector3(...p))
            ),
            22,
            0.0075,
            8
        )
    ); // ホース
    K.box(m.gun, 0.03, 0.006, 0.12, 0, -0.018, 0.112, 0.7854, 0, 0, 0.002).box(
        m.gun,
        0.01,
        0.03,
        0.012,
        0,
        -0.08,
        0.04,
        0,
        0,
        0,
        0.002
    ); // 釘の束の受け
    // 圧力計
    K.side(m.steel, 0.0175, 0.012, 0.044, 0.05, 0.044, 22).side(m.white, 0.0148, 0.0135, 0.044, 0.05, 0.044, 22);
    K.done(b);
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.001, 0.012, 0.0022).translate(0, 0.0045, 0), m.red);
    needle.position.set(0.0514, 0.05, 0.044);
    b.add(needle);
    // 先端: 撃つたびに引っ込む
    const nose = new THREE.Group();
    b.add(nose);
    const N = chtKit();
    N.tube(m.steel, 0.0115, 0.0105, 0.085, 0, 0.044, 0.198, 16)
        .tube(m.gun, 0.0165, 0.0165, 0.016, 0, 0.044, 0.172, 18)
        .box(m.steel, 0.034, 0.006, 0.012, 0, 0.044, 0.236, 0, 0, 0, 0.002)
        .box(m.red, 0.012, 0.01, 0.012, 0, 0.06, 0.226, 0, 0, 0, 0.003);
    for (let i = 0; i < 5; i++)
        N.put(m.steel, new THREE.TorusGeometry(0.014, 0.0016, 6, 18), 0, 0.044, 0.184 + i * 0.008);
    N.done(nose);
    // 釘の束: 中の釘が窓から見える
    const mag = new THREE.Group();
    mag.position.set(0, -0.034, 0.104);
    mag.rotation.x = -0.7854;
    b.add(mag);
    const G = chtKit();
    G.box(m.yellowD, 0.024, 0.01, 0.15, 0, -0.021, 0, 0, 0, 0, 0.003)
        .box(m.poly, 0.026, 0.044, 0.014, 0, 0, -0.078, 0, 0, 0, 0.004)
        .box(m.poly, 0.022, 0.008, 0.15, 0, 0.02, 0, 0, 0, 0, 0.003)
        .box(m.red, 0.028, 0.012, 0.022, 0, -0.022, -0.07, 0, 0, 0, 0.003);
    G.done(mag);
    const sg = new THREE.CylinderGeometry(0.0022, 0.0022, 0.036, 6),
        hg = new THREE.CylinderGeometry(0.005, 0.005, 0.003, 8);
    hg.translate(0, 0.018, 0);
    const nails = [vtInst(sg, m.steel, 12), vtInst(hg, m.brass, 12)];
    for (const q of nails) mag.add(q);
    Object.assign(w.userData, {
        nose,
        needle,
        mag,
        magRest: mag.position.clone(),
        nails,
        nailsN: -1,
        noseK: 0,
        gun: {
            magAmmo: CHT.nailgun.mag,
            maxAmmo: CHT.nailgun.mag,
            weaponKey: 'nailgun',
            reserveCap: CHT.nailgun.reserve,
        },
    });
    chtMuzzle(w, 0, 0.044, 0.25);
    vtNailStrip(w.userData, 12);
    return w;
}
function vtNailStrip(u, n) {
    if (u.nailsN === n) return;
    u.nailsN = n;
    for (let i = 0; i < n; i++) {
        _vtM.makeTranslation(0, 0, 0.066 - i * 0.0115);
        for (const q of u.nails) q.setMatrixAt(i, _vtM);
    }
    for (const q of u.nails) {
        q.count = n;
        q.instanceMatrix.needsUpdate = true;
    }
}

// ---------- モデル: ブーメラン ----------
//   平らな面はXY、回る軸はZ。手に持つ時は、片方の羽の先を握る
const VT_BOOM_A = [-0.205, -0.105],
    VT_BOOM_C = [0, 0.245],
    VT_BOOM_B = [0.205, -0.105];
function vtBoomShape(w0, w1, from, to) {
    // まがった帯。w0=先の幅 w1=真ん中の幅
    const P = (t) => [
        (1 - t) * (1 - t) * VT_BOOM_A[0] + 2 * t * (1 - t) * VT_BOOM_C[0] + t * t * VT_BOOM_B[0],
        (1 - t) * (1 - t) * VT_BOOM_A[1] + 2 * t * (1 - t) * VT_BOOM_C[1] + t * t * VT_BOOM_B[1],
    ];
    const L = [],
        R = [],
        n = 26;
    for (let i = 0; i <= n; i++) {
        const t = from + ((to - from) * i) / n,
            p = P(t),
            q = P(t + 0.001),
            dx = q[0] - p[0],
            dy = q[1] - p[1],
            l = Math.hypot(dx, dy),
            e = Math.min(1, Math.min(t, 1 - t) / 0.055),
            h =
                ((w0 + (w1 - w0) * Math.sin(t * Math.PI)) *
                    (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - (1 - e) * (1 - e))))) /
                2;
        L.push([p[0] - (dy / l) * h, p[1] + (dx / l) * h]);
        R.push([p[0] + (dy / l) * h, p[1] - (dx / l) * h]);
    }
    const s = new THREE.Shape();
    L.concat(R.reverse()).forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
    s.closePath();
    return s;
}
function vtBoomMesh() {
    const m = vtMats(),
        g = new THREE.Group(),
        K = chtKit(),
        ex = (w0, w1, a, b, d, bv) => {
            const q = new THREE.ExtrudeGeometry(vtBoomShape(w0, w1, a, b), {
                depth: d - bv * 2,
                bevelThickness: bv,
                bevelSize: bv,
                bevelSegments: 2,
                steps: 1,
                curveSegments: 4,
            });
            q.translate(0, 0, -(d / 2 - bv));
            return q;
        };
    K.put(m.orange, ex(0.046, 0.062, 0, 1, 0.012, 0.004)).put(m.carbon, ex(0.034, 0.05, 0.035, 0.965, 0.0165, 0.003));
    for (const [a, b] of [
        [0.1, 0.135],
        [0.155, 0.175],
        [0.825, 0.845],
        [0.865, 0.9],
    ])
        K.put(m.orange, ex(0.036, 0.05, a, b, 0.0185, 0.001));
    K.put(m.cyan, ex(0.007, 0.01, 0.22, 0.78, 0.019, 0.001));
    K.put(m.steel, new THREE.CylinderGeometry(0.0125, 0.0125, 0.022, 20).rotateX(Math.PI / 2), 0, 0.07, 0).put(
        m.cyan,
        new THREE.CylinderGeometry(0.0065, 0.0065, 0.0235, 16).rotateX(Math.PI / 2),
        0,
        0.07,
        0
    );
    K.done(g);
    return g;
}
function buildBoomerangModel(key) {
    const w = chtWrap(key),
        g = vtBoomMesh(),
        t = new THREE.Group();
    g.position.set(0.186, 0.07, 0);
    t.add(g);
    t.rotation.set(0, Math.PI / 2 - 0.35, 0.25);
    w.userData.body.add(t);
    Object.assign(w.userData, { boom: t, boomIn: g });
    chtMuzzle(w, 0, 0.1, 0.1);
    return w;
}

// ---------- 音 ----------
Object.assign(CHT_SND, {
    hmg: [
        { n: 'highpass', f0: 2000, f1: 1200, d: 0.045, g: 0.85 },
        { n: 'lowpass', f0: 2600, f1: 170, d: 0.17, g: 1.25 },
        { f0: 128, f1: 36, d: 0.12, g: 1.25 },
        { n: 'bandpass', f0: 3400, f1: 2600, q: 4, d: 0.05, g: 0.22, t: 0.03 },
    ],
    hmgOpen: [
        { n: 'bandpass', f0: 1700, f1: 900, q: 2.5, d: 0.06, g: 0.9 },
        { n: 'bandpass', f0: 620, f1: 400, q: 2, d: 0.14, g: 0.55, t: 0.06 },
    ],
    hmgShut: [
        { n: 'lowpass', f0: 2600, f1: 200, d: 0.16, g: 1.7 },
        { f0: 180, f1: 60, d: 0.13, g: 1.2 },
        { n: 'bandpass', f0: 2400, f1: 1700, q: 3, d: 0.07, g: 0.6, t: 0.01 },
    ],
    hmgBox: [
        { n: 'bandpass', f0: 900, f1: 420, q: 1.5, d: 0.12, g: 1.1 },
        { f0: 150, f1: 70, d: 0.09, g: 0.6 },
    ],
    link: [
        { n: 'bandpass', f0: 4200, f1: 3400, q: 6, d: 0.035, g: 0.35 },
        { n: 'bandpass', f0: 5200, f1: 4300, q: 7, d: 0.03, g: 0.28, t: 0.045 },
        { n: 'bandpass', f0: 3900, f1: 3300, q: 6, d: 0.03, g: 0.25, t: 0.085 },
    ],
    chgBack: [{ n: 'bandpass', f0: 1100, f1: 2100, q: 2, d: 0.11, g: 0.8 }],
    chgFwd: [
        { n: 'lowpass', f0: 3400, f1: 400, d: 0.08, g: 1.4 },
        { f0: 240, f1: 90, d: 0.06, g: 0.7 },
    ],
    nail: [
        { n: 'highpass', f0: 3800, f1: 2200, d: 0.05, g: 0.6 },
        { n: 'bandpass', f0: 1500, f1: 520, q: 0.9, d: 0.085, g: 1.05 },
        { f0: 210, f1: 70, d: 0.05, g: 0.8 },
        { n: 'highpass', f0: 5200, f1: 3600, d: 0.13, g: 0.2, t: 0.03, a: 0.02 },
    ],
    nailIn: [
        { n: 'bandpass', f0: 2900, f1: 1500, q: 4, d: 0.05, g: 0.8 },
        { w: 'triangle', f0: 1250, f1: 900, d: 0.09, g: 0.22 },
    ],
    nailPop: [
        { n: 'bandpass', f0: 2200, f1: 700, q: 1.4, d: 0.1, g: 0.9 },
        { w: 'triangle', f0: 1700, f1: 700, d: 0.1, g: 0.25 },
    ],
    air: [{ n: 'highpass', f0: 6200, f1: 3000, d: 0.34, g: 0.36, a: 0.01 }],
    boomOut: [{ n: 'bandpass', f0: 500, f1: 1500, q: 1, d: 0.22, g: 0.9, a: 0.06 }],
    boomSpin: [{ n: 'bandpass', f0: 760, f1: 420, q: 2.4, d: 0.11, g: 0.55, a: 0.04 }],
    boomDrop: [
        { n: 'bandpass', f0: 900, f1: 500, q: 2, d: 0.07, g: 0.9 },
        { f0: 260, f1: 150, d: 0.07, g: 0.5 },
        { n: 'bandpass', f0: 1100, f1: 700, q: 2, d: 0.05, g: 0.5, t: 0.13 },
    ],
    pat: [{ n: 'lowpass', f0: 900, f1: 200, d: 0.07, g: 0.7 }],
});
