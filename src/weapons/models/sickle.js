const SICKLE_SCALE = 1.0;
const SICKLE_ARM_STRETCH = 1.0;

const SICKLE_GEO = {
    butt: 0.14,
    offGrip: -0.36,
    headX: -0.84,
    headLen: 0.17,
    headR: 0.05,
    handleR: 0.021,
    bladeLen: 0.78,
    bladeW: 0.13,
};

const SICKLE_GRIP_LOCAL_Q = new THREE.Quaternion(-0.1928, -0.672, 0.5114, 0.4997).normalize();

function sickleHandleWave(x) {
    const u = (x - SICKLE_GEO.butt) / (SICKLE_GEO.headX - SICKLE_GEO.butt);
    return { y: 0.028 * Math.sin(u * Math.PI * 1.6) - 0.01 * u, z: 0.018 * Math.sin(u * Math.PI * 2.4 + 0.5) };
}
const SICKLE_CONFIG = {
    range: 2.8,
    cooldown: 0.75,
    comboResetTime: 0.9,
    damageBody: 40,
    damageHead: 40,
    hitTime: 0.2,
    swingDuration: 0.4,

    dashSpeed: 38.0,
    dashDistance: 8.4,
    dashMaxTime: 0.45,
    dashStepMax: 0.12,
    dashCooldown: 5.0,
    dashHitCooldown: 0.35,
    dashDamageBody: 45,
    dashDamageHead: 45,
};
function buildSickleModel() {
    const wrapper = new THREE.Group();
    const G = SICKLE_GEO;
    const flat = (color, rough) =>
        new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.0, flatShading: true });
    const woodMat = flat(0x9a5f30, 0.75),
        knobMat = flat(0x7a4824, 0.7);
    const metalMat = flat(0x7486ad, 0.45),
        bladeMat = flat(0x5d6c92, 0.42),
        edgeMat = flat(0x8695ba, 0.35);
    const sickle = new THREE.Group();

    const pts = [];
    for (let k = 0; k <= 12; k++) {
        const x = G.butt + ((G.headX - G.butt) * k) / 12;
        const w = sickleHandleWave(x);
        pts.push(new THREE.Vector3(x, w.y, w.z));
    }
    const handle = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, G.handleR, 7, false),
        woodMat
    );
    handle.castShadow = true;
    sickle.add(handle);
    const buttCap = new THREE.Mesh(new THREE.SphereGeometry(G.handleR * 1.05, 8, 6), woodMat);
    buttCap.position.copy(pts[0]);
    sickle.add(buttCap);

    const hw = sickleHandleWave(G.headX);
    const head = new THREE.Group();
    head.position.set(G.headX, hw.y, hw.z);
    sickle.add(head);
    const collarGeo = new THREE.CylinderGeometry(G.headR, G.headR * 1.08, G.headLen, 10);
    collarGeo.rotateZ(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, metalMat);
    collar.position.x = -G.headLen / 2 + 0.02;
    collar.castShadow = true;
    head.add(collar);
    const bevelGeo = new THREE.CylinderGeometry(G.headR * 0.78, G.headR, 0.03, 10);
    bevelGeo.rotateZ(Math.PI / 2);
    for (const [x, flip] of [
        [0.035, 1],
        [-G.headLen + 0.005, -1],
    ]) {
        const b = new THREE.Mesh(bevelGeo, metalMat);
        b.position.x = x;
        b.rotation.z = flip > 0 ? Math.PI : 0;
        head.add(b);
    }
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), knobMat);
    knob.position.x = -G.headLen - 0.012;
    head.add(knob);

    const L = G.bladeLen,
        W = G.bladeW;
    const sh = new THREE.Shape();
    sh.moveTo(-W * 0.55, 0.0);
    sh.bezierCurveTo(-W * 0.75, L * 0.42, -W * 0.15, L * 0.82, W * 0.55 + 0.32, L);
    sh.bezierCurveTo(W * 0.15 + 0.12, L * 0.8, W * 0.3, L * 0.4, W * 0.45, 0.0);
    sh.lineTo(-W * 0.55, 0.0);
    const bladeGeo = new THREE.ExtrudeGeometry(sh, {
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.006,
        bevelSegments: 1,
        curveSegments: 14,
    });
    bladeGeo.translate(0, 0, -0.008);
    bladeGeo.rotateX(Math.PI / 2);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.set(-G.headLen * 0.45, 0, G.headR * 0.4);
    blade.castShadow = true;
    head.add(blade);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.022, L * 0.55), edgeMat);
    ridge.position.set(-G.headLen * 0.45 - W * 0.12, 0, G.headR * 0.4 + L * 0.3);
    ridge.rotation.y = 0.12;
    head.add(ridge);
    sickle.scale.setScalar(SICKLE_SCALE);
    wrapper.add(sickle);

    wrapper.userData = {
        isKnife: false,
        isSickle: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        sickleGroup: sickle,
        edge: [
            new THREE.Vector3(G.headX - G.headLen * 0.45 + W * 0.55 + 0.32, hw.y, hw.z + L),
            new THREE.Vector3(G.headX - G.headLen * 0.45, hw.y, hw.z + L * 0.25),
        ], // 軌跡を引く刃先と刃の根元
        gun: {
            swinging: false,
            swingT: 0,
            hitDone: false,
            cooldownLeft: 0,
        },
    };
    return wrapper;
}

// ===== 限定武器「キャンディケイン」と、ツリーのプレゼント(接頭辞 xg*) =====
// 性能と動きは鎌とまったく同じ(isHolding('sickle') は、この杖を持っている時も true)。合図と当たりだけ、自分の名前(candycane)で送る
//   もらった印は XG_KEY に残り、アカウントにも同期する。もらった人は、配布の日が過ぎてもずっと使える
const XG = {
    day: '2026-12-25',
    r: 5.4,
    near: 3.3,
    trees: () => [
        [8.0, 0, 10.6, 3.05, Math.PI * 1.5],
        [0, HGR.podY, 90.9, 3.1, Math.PI],
    ],
}; // day: 日本時間。trees: [x, 床, z, ツリーの中心から箱まで, 箱がある向き]
function xgToday() {
    const d = window.__xgDay || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    return d === XG.day;
}
function xgGive() {
    if (xgHas()) return;
    accLsSet(XG_KEY, '1');
    if (typeof renderLoadoutScreen === 'function' && isLoadoutScreenOpen()) renderLoadoutScreen();
}
const xg = { boxes: null, chk: 0, day: false, conf: null };
function xgMat(c, o) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.42, metalness: 0 }, o || {}));
}
function xgMesh(g, geo, m, x, y, z) {
    const q = new THREE.Mesh(geo, m);
    q.position.set(x || 0, y || 0, z || 0);
    q.raycast = () => {};
    q.userData.noMerge = true;
    g.add(q);
    return q;
}
function xgPaper(c0, c1) {
    // 包み紙: 斜めのしまと小さい星
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const c = cv.getContext('2d');
    c.fillStyle = c0;
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = c1;
    c.lineWidth = 14;
    for (let i = -256; i < 512; i += 64) {
        c.beginPath();
        c.moveTo(i, 256);
        c.lineTo(i + 256, 0);
        c.stroke();
    }
    c.fillStyle = '#ffe9a8';
    for (let i = 0; i < 16; i++) {
        const x = (i % 4) * 64 + 32 + (i & 4 ? 16 : 0),
            y = (i >> 2) * 64 + 32;
        c.beginPath();
        for (let k = 0; k < 10; k++) {
            const a = (k / 10) * 6.2832 - 1.57,
                r = k % 2 ? 4 : 10;
            c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        }
        c.fill();
    }
    const t = new THREE.CanvasTexture(cv);
    return t;
}
// 光は「黒地+足し算の合成」(透明つきの絵は、iOS Safari で色のノイズが出る)
function xgGlowTex(beam) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    fillAdditiveCanvasBlack(c, 128, 128);
    const im = c.getImageData(0, 0, 128, 128),
        d = im.data;
    for (let y = 0; y < 128; y++)
        for (let x = 0; x < 128; x++) {
            const u = (x - 63.5) / 63.5,
                v = (y - 63.5) / 63.5;
            let k;
            if (beam) {
                const h = y / 127,
                    w = 0.95 - h * 0.55;
                k = Math.pow(Math.max(0, 1 - Math.abs(u) / w), 1.4) * Math.pow(h, 1.3);
            } else k = Math.pow(Math.max(0, 1 - Math.hypot(u, v)), 2.2);
            const i = (y * 128 + x) * 4;
            d[i] = 255 * k;
            d[i + 1] = 226 * k;
            d[i + 2] = 150 * k;
        }
    c.putImageData(im, 0, 0);
    return new THREE.CanvasTexture(cv);
}
function xgAdd(g, tex, w, h, x, y, z) {
    const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
            map: tex,
            color: 0x000000,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
            toneMapped: false,
        })
    );
    m.position.set(x, y, z);
    m.raycast = () => {};
    m.userData.noMerge = true;
    m.renderOrder = 5;
    g.add(m);
    return m;
}
function xgBow(g, y, m, k) {
    for (const s of [-1, 1]) {
        const l = xgMesh(g, new THREE.TorusGeometry(0.105 * k, 0.034 * k, 8, 18), m, s * 0.105 * k, y + 0.07 * k, 0);
        l.scale.set(1.15, 0.78, 1.5);
        l.rotation.z = s * 0.5;
        const t = xgMesh(g, new THREE.BoxGeometry(0.06 * k, 0.012, 0.19 * k), m, s * 0.07 * k, y + 0.015, 0.12 * k);
        t.rotation.set(0.1, s * 0.5, 0);
    }
    xgMesh(g, new THREE.SphereGeometry(0.045 * k, 10, 8), m, 0, y + 0.055 * k, 0).scale.set(1.1, 0.9, 1.1);
}
function xgBuildBox(T, red) {
    const root = new THREE.Group(),
        box = new THREE.Group(),
        lid = new THREE.Group();
    root.userData.noMerge = true;
    root.add(box);
    box.add(lid);
    const paper = new THREE.MeshStandardMaterial({
            map: red ? xgPaper('#c81428', '#e0384a') : xgPaper('#12703a', '#1f8d4e'),
            roughness: 0.5,
        }),
        rib = xgMat(0xf6cf55, { roughness: 0.28, metalness: 0.25, emissive: 0x4a3405 }),
        dark = xgMat(red ? 0x5c0813 : 0x07341a, { side: THREE.DoubleSide });
    const W = 0.74,
        H = 0.56,
        t = 0.03;
    for (const [w, d, x, z] of [
        [W, t, 0, W / 2 - t / 2],
        [W, t, 0, -W / 2 + t / 2],
        [t, W, W / 2 - t / 2, 0],
        [t, W, -W / 2 + t / 2, 0],
    ])
        xgMesh(box, new THREE.BoxGeometry(w, H, d), paper, x, H / 2, z);
    xgMesh(box, new THREE.PlaneGeometry(W - 0.02, W - 0.02), dark, 0, 0.03, 0).rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) {
        xgMesh(box, new THREE.BoxGeometry(0.13, H + 0.002, 0.012), rib, 0, H / 2, s * (W / 2 + 0.004));
        xgMesh(box, new THREE.BoxGeometry(0.012, H + 0.002, 0.13), rib, s * (W / 2 + 0.004), H / 2, 0);
    }
    lid.position.y = H;
    xgMesh(lid, new THREE.BoxGeometry(W + 0.07, 0.15, W + 0.07), paper, 0, 0.055, 0);
    xgMesh(lid, new THREE.BoxGeometry(0.135, 0.156, W + 0.082), rib, 0, 0.056, 0);
    xgMesh(lid, new THREE.BoxGeometry(W + 0.082, 0.156, 0.135), rib, 0, 0.056, 0);
    xgBow(lid, 0.13, rib, 1.45);
    const beam = xgAdd(root, xg.tBeam, 1.7, 3.0, 0, H + 1.35, 0),
        glow = xgAdd(root, xg.tGlow, 1.6, 1.6, 0, H + 0.1, 0),
        sparkle = xgAdd(root, xg.tGlow, 0.9, 0.9, 0, H + 0.35, 0);
    root.userData.cullBox = new THREE.Box3(
        new THREE.Vector3(T[0] - 4.6, T[1] - 0.2, T[2] - 4.6),
        new THREE.Vector3(T[0] + 4.6, T[1] + 5, T[2] + 4.6)
    );
    lobbyGroup.add(root);
    return {
        T,
        root,
        box,
        lid,
        beam,
        glow,
        sparkle,
        H,
        ang: T[4],
        st: 'wait',
        t: 0,
        lv: new THREE.Vector3(),
        la: new THREE.Vector3(),
        cane: null,
        idle: Math.random() * 3,
        beat: 0,
    };
}
function xgPlace(b) {
    b.root.position.set(b.T[0] + Math.sin(b.ang) * b.T[3], b.T[1], b.T[2] + Math.cos(b.ang) * b.T[3]);
    b.root.rotation.y = b.ang;
}
function xgOpened(b) {
    b.st = 'open';
    b.t = 99;
    b.lid.position.set(0.62, 0.3, 0.36);
    b.lid.rotation.set(0.25, 0.4, -1.12);
    b.box.scale.set(1, 1, 1);
    b.box.rotation.set(0, 0, 0);
    b.box.position.set(0, 0, 0);
} // もう開けた箱: ふたを横に立てかける
// 音: 鈴とふたの「ポンッ」は合成
function xgNote(f, at, v, d, type) {
    const c = gunAudio.ctx,
        o = c.createOscillator(),
        g = c.createGain();
    o.type = type || 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(v, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + d);
    o.connect(g);
    g.connect(gunAudio.destination);
    o.start(at);
    o.stop(at + d + 0.02);
}
function xgSound(k, u) {
    try {
        gunAudio.init();
        const c = gunAudio.ctx,
            t = c.currentTime + 0.01;
        if (k === 'bell')
            for (const [f, v] of [
                [2350, 0.05],
                [3120, 0.035],
                [4180, 0.02],
            ])
                xgNote(f * (1 + u * 0.12), t + Math.random() * 0.02, v, 0.32);
        if (k === 'thump') {
            const o = c.createOscillator(),
                g = c.createGain();
            o.frequency.setValueAtTime(170, t);
            o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
            g.gain.setValueAtTime(0.22, t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
            o.connect(g);
            g.connect(gunAudio.destination);
            o.start(t);
            o.stop(t + 0.14);
        }
        if (k === 'pop') {
            const o = c.createOscillator(),
                g = c.createGain();
            o.frequency.setValueAtTime(190, t);
            o.frequency.exponentialRampToValueAtTime(880, t + 0.07);
            g.gain.setValueAtTime(0.42, t);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
            o.connect(g);
            g.connect(gunAudio.destination);
            o.start(t);
            o.stop(t + 0.15);
            [1047, 1319, 1568, 2093, 2637, 3136].forEach((f, i) => {
                xgNote(f, t + 0.08 + i * 0.07, 0.11, 0.9);
                xgNote(f * 2.01, t + 0.08 + i * 0.07, 0.03, 0.5);
            });
        }
        if (k === 'get') [1568, 2093, 3136].forEach((f, i) => xgNote(f, t + i * 0.055, 0.1, 0.7));
    } catch (e) {}
}
// 紙ふぶき
function xgConfInit() {
    const N = 120,
        m = new THREE.InstancedMesh(
            new THREE.PlaneGeometry(0.055, 0.085),
            new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
            N
        );
    m.frustumCulled = false;
    m.raycast = () => {};
    m.userData.noMerge = true;
    m.visible = false;
    m.userData.cullBox = new THREE.Box3(new THREE.Vector3(-20, -5, -20), new THREE.Vector3(30, 20, 110));
    const cs = [0xe02234, 0xffffff, 0x2ca35a, 0xf6cf55, 0xff7f90].map((h) => new THREE.Color(h));
    for (let i = 0; i < N; i++) m.setColorAt(i, cs[i % 5]);
    lobbyGroup.add(m);
    xg.conf = { m, N, P: null, t: 9 };
}
function xgConfFire(p) {
    const R = Math.random;
    xg.conf.t = 0;
    xg.conf.m.visible = true;
    xg.conf.floor = p.y - 0.55;
    xg.conf.P = Array.from({ length: xg.conf.N }, () => {
        const a = R() * 6.2832,
            q = 0.5 + R() * 2.1;
        return {
            p: p.clone(),
            v: new THREE.Vector3(Math.cos(a) * q, 3.6 + R() * 4.2, Math.sin(a) * q),
            r: new THREE.Euler(R() * 6, R() * 6, R() * 6),
            w: 4 + R() * 9,
            f: R() * 6,
        };
    });
}
const _xgM = new THREE.Matrix4(),
    _xgQ = new THREE.Quaternion(),
    _xgS = new THREE.Vector3(),
    _xgV = new THREE.Vector3();
function xgConfStep(dt) {
    const C = xg.conf;
    if (!C || !C.m.visible) return;
    C.t += dt;
    if (C.t > 5) {
        C.m.visible = false;
        return;
    }
    const k = Math.min(1, (5 - C.t) * 1.5);
    C.P.forEach((o, i) => {
        o.v.y -= 7.5 * dt;
        o.v.multiplyScalar(Math.max(0, 1 - 1.5 * dt));
        if (o.v.y < -1.1) o.v.y = -1.1;
        if (o.p.y > C.floor + 0.02) {
            o.p.addScaledVector(o.v, dt);
            o.p.x += Math.sin(C.t * 5 + o.f) * dt * 0.35;
            o.r.x += o.w * dt;
            o.r.z += o.w * 0.6 * dt;
        } else {
            o.p.y = C.floor + 0.015;
            o.r.set(-Math.PI / 2, 0, o.r.z);
        }
        _xgM.compose(o.p, _xgQ.setFromEuler(o.r), _xgS.setScalar(k));
        C.m.setMatrixAt(i, _xgM);
    });
    C.m.instanceMatrix.needsUpdate = true;
}
function xgToast() {
    const el = document.createElement('div');
    el.id = 'xg-toast';
    const src = weaponPhotoIcons && weaponPhotoIcons.candycane;
    el.innerHTML =
        (src ? '<img src="' + src + '" alt="">' : '') +
        '<div><small>クリスマス限定武器</small><b>キャンディケイン</b><span>ロードアウトの「メレー」で装備できます</span></div>';
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), 5200);
    setTimeout(() => el.remove(), 5800);
}
function updateXmasGift(dt) {
    if (gameMode !== 'lobby' || !LOBBY_HANGAR || !nlXmas.built) return;
    xg.chk -= dt;
    if (xg.chk <= 0) {
        xg.chk = 1;
        xg.day = xgToday();
        if (xg.day && !xg.boxes) {
            xg.tBeam = xgGlowTex(true);
            xg.tGlow = xgGlowTex(false);
            xg.boxes = XG.trees().map((T, i) => xgBuildBox(T, i === 0));
            xgConfInit();
            xg.boxes.forEach((b) => {
                if (xgHas()) xgOpened(b);
                xgPlace(b);
            });
        }
        if (xg.boxes) for (const b of xg.boxes) b.root.visible = xg.day || b.st === 'pop' || b.st === 'shake';
    }
    if (!xg.boxes) return;
    xgConfStep(dt);
    const cam = camera.getWorldPosition(_xgV.set(0, 0, 0)).clone();
    for (const b of xg.boxes) {
        if (!b.root.visible) continue;
        b.t += dt;
        const p = player.position,
            dx = p.x - b.T[0],
            dz = p.z - b.T[2],
            dT = Math.hypot(dx, dz),
            level = Math.abs(p.y - b.T[1]) < 2.5;
        for (const q of [b.beam, b.glow, b.sparkle])
            if (q === b.beam)
                q.rotation.y = Math.atan2(cam.x - b.root.position.x, cam.z - b.root.position.z) - b.root.rotation.y;
            else {
                q.quaternion
                    .copy(camera.getWorldQuaternion(_xgQ))
                    .premultiply(new THREE.Quaternion().setFromAxisAngle(_xgS.set(0, 1, 0), -b.root.rotation.y));
            }
        if (b.st === 'wait') {
            if (xgHas()) {
                xgOpened(b);
                for (const q of [b.beam, b.glow, b.sparkle]) q.material.color.setScalar(0);
                continue;
            }
            b.idle -= dt;
            const w =
                b.idle < 0.5 && b.idle > 0 ? Math.sin(b.idle * 38) * 0.05 * Math.sin((b.idle / 0.5) * Math.PI) : 0;
            if (b.idle <= 0) b.idle = 2.2 + Math.random() * 1.6;
            b.box.rotation.z = w;
            b.box.scale.set(1, 1 + w * 0.4, 1); // 遠くにいる間も、ときどきコトッと動く
            const pu = 0.22 + 0.1 * Math.sin(b.t * 2.4);
            b.glow.material.color.setScalar(pu);
            b.sparkle.material.color.setScalar(0);
            if (level && !pvp.isDown && dT < XG.r) {
                // 近づいた: プレイヤーから見える側へ跳ねていって、ゆれ始める
                let want = Math.atan2(dx, dz);
                const cur = b.ang;
                let d = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
                if (dT < b.T[3] + 1.1) d -= Math.sign(d || 1) * Math.min(Math.abs(d), 0.55);
                if (
                    dT < b.T[3] + 1.1 &&
                    Math.abs(d) < 0.1 &&
                    Math.abs(Math.atan2(Math.sin(want - cur), Math.cos(want - cur))) < 0.4
                )
                    d = 0.5;
                b.a0 = cur;
                b.a1 = cur + d;
                b.hop = Math.min(1.1, (Math.abs(d) * b.T[3]) / 4.2);
                b.st = 'shake';
                b.t = 0;
                b.beat = 0;
            }
        } else if (b.st === 'shake') {
            let h = 0;
            if (b.hop > 0.05) {
                const u = Math.min(1, b.t / b.hop),
                    n = Math.max(1, Math.round(b.hop / 0.28));
                b.ang = b.a0 + (b.a1 - b.a0) * u;
                h = u < 1 ? Math.abs(Math.sin(u * Math.PI * n)) * 0.42 : 0;
                xgPlace(b);
                const k = Math.floor(u * n);
                if (k > b.beat && u < 1) {
                    b.beat = k;
                    xgSound('thump');
                }
            }
            const s = b.t - b.hop,
                D = 1.7;
            if (s < 0) {
                b.box.position.y = h;
                b.box.scale.set(1 - h * 0.12, 1 + h * 0.25, 1 - h * 0.12);
            } else if (s < D) {
                // だんだん激しく。ふたが浮いて、すき間から光がもれる
                const u = s / D,
                    a = 0.03 + u * u * 0.16,
                    f = 22 + u * 26,
                    k = Math.floor(s * (3 + u * 5));
                if (k !== b.beat) {
                    b.beat = k;
                    xgSound(k % 2 ? 'thump' : 'bell', u);
                }
                const jump = Math.abs(Math.sin(s * f * 0.5)) * u * 0.1;
                b.box.rotation.set(
                    Math.sin(s * f * 0.83 + 1) * a * 0.6,
                    Math.sin(s * f * 0.37) * a * 0.7,
                    Math.sin(s * f) * a
                );
                b.box.position.set(Math.sin(s * f * 1.1) * a * 0.12, jump, 0);
                const sq = Math.sin(s * f * 0.9) * 0.05 * u;
                b.box.scale.set(1 + sq, 1 - sq * 1.4, 1 + sq);
                b.lid.position.y = b.H + Math.abs(Math.sin(s * f * 0.7)) * u * 0.07;
                b.lid.rotation.z = Math.sin(s * f * 0.7) * u * 0.05;
                b.glow.material.color.setScalar(0.25 + u * 0.55);
                if (s > D - 0.18) {
                    const v = (s - D + 0.18) / 0.18;
                    b.box.scale.set(1 + v * 0.16, 1 - v * 0.3, 1 + v * 0.16);
                    b.box.rotation.set(0, 0, 0);
                } // ためる
            } else {
                b.st = 'pop';
                b.t = 0;
                b.box.rotation.set(0, 0, 0);
                b.box.position.set(0, 0, 0);
                b.lv.set(0.95, 6.4, 0.7);
                b.la.set(0, 0, 0);
                xgSound('pop');
                xgConfFire(b.root.localToWorld(new THREE.Vector3(0, b.H + 0.1, 0)));
                b.first = !xgHas();
                xgGive();
                b.cane = buildCandyCaneModel();
                const cg = b.cane.userData.sickleGroup;
                cg.position.set(0.36, 0, -0.16);
                b.caneR = new THREE.Group();
                b.caneR.add(b.cane);
                b.cane.rotation.z = -Math.PI / 2;
                b.cane.traverse((q) => {
                    q.raycast = () => {};
                });
                b.root.add(b.caneR); // 頭(持ち手の反対の曲がった方)を上に
            }
        } else if (b.st === 'pop') {
            const t = b.t,
                e = 1 - Math.exp(-t * 9) * Math.cos(t * 22);
            b.box.scale.set(1.16 - 0.16 * e, 0.7 + 0.3 * e, 1.16 - 0.16 * e);
            if (!b.lidDown) {
                b.lv.y -= 13 * dt;
                b.lid.position.addScaledVector(b.lv, dt);
                b.lid.rotation.x += dt * 7.5;
                b.lid.rotation.z -= dt * 4.6;
                if (b.lid.position.y < 0.33 && b.lv.y < 0) {
                    if (b.lv.y < -3) {
                        b.lv.y *= -0.32;
                        b.lv.x *= 0.4;
                        b.lv.z *= 0.4;
                        b.lid.position.y = 0.33;
                        xgSound('thump');
                    } else {
                        b.lidDown = true;
                        b.lidP = b.lid.position.clone();
                        b.lidQ = b.lid.quaternion.clone();
                        b.lidT = t;
                    }
                }
            } else if (t - b.lidT < 0.3) {
                const u = (t - b.lidT) / 0.3,
                    k = u * u * (3 - 2 * u);
                b.lid.position.lerpVectors(b.lidP, new THREE.Vector3(Math.max(0.9, b.lidP.x), 0.03, b.lidP.z), k);
                b.lid.quaternion.copy(b.lidQ).slerp(new THREE.Quaternion(), k);
            } // ふたは床に落ち着く
            const L = Math.min(1, t * 6) * Math.max(0, Math.min(1, (4.4 - t) / 1.2));
            b.beam.material.color.setScalar(L * (0.55 + 0.05 * Math.sin(t * 9)));
            b.glow.material.color.setScalar(L * 0.9);
            b.glow.scale.setScalar(1 + Math.max(0, 0.35 - t) * 5);
            if (b.caneR) {
                // 杖: 飛び出して、回りながら浮かぶ → 自分の胸へ吸い込まれる
                const up = Math.min(1, t / 0.55),
                    y =
                        b.H +
                        0.1 +
                        (1 - Math.pow(1 - up, 3)) * 0.66 +
                        Math.sin(up * Math.PI) * 0.35 +
                        Math.sin(t * 2.6) * 0.04 * up,
                    s0 = Math.min(1, 0.15 + up * 1.0) * 1.05;
                b.caneR.position.set(0, y, 0);
                b.caneR.rotation.y = t * 2.3 + (1 - up) * 9;
                b.caneR.scale.setScalar(s0);
                b.sparkle.position.y = y;
                b.sparkle.scale.setScalar(1.5);
                b.sparkle.material.color.setScalar(0.28 * up);
                if (t > 3.0) {
                    const u = Math.min(1, (t - 3.0) / 0.55),
                        k = u * u;
                    const to = b.root.worldToLocal(new THREE.Vector3(p.x, p.y + 1.0, p.z));
                    b.caneR.position.lerp(to, k);
                    b.caneR.position.y += Math.sin(u * Math.PI) * 0.4;
                    b.caneR.scale.setScalar(s0 * (1 - k * 0.92));
                    b.sparkle.material.color.setScalar(0.28 * (1 - u));
                    if (u >= 1) {
                        b.root.remove(b.caneR);
                        b.caneR = null;
                        if (b.first) {
                            xgSound('get');
                            xgToast();
                        }
                    }
                }
            }
            if (t > 6) {
                b.st = 'open';
                for (const q of [b.beam, b.glow, b.sparkle]) q.material.color.setScalar(0);
            }
        }
    }
}
// 杖のキャンディ。鎌と同じ所を握り、同じ所に「刃」が来る(曲がった先が鎌の刃の向き)
let _candyTex = null;
function buildCandyCaneModel() {
    const wrapper = new THREE.Group(),
        g = new THREE.Group(),
        G = SICKLE_GEO,
        env = revolverStudioEnvMap();
    wrapper.add(g);
    if (!_candyTex) {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 128;
        const c = cv.getContext('2d');
        c.fillStyle = '#fbf7f5';
        c.fillRect(0, 0, 128, 128);
        const band = (o, w, col) => {
            c.fillStyle = col;
            for (const k of [-128, 0, 128]) {
                c.beginPath();
                c.moveTo(o + k, 0);
                c.lineTo(o + k + w, 0);
                c.lineTo(o + k + w + 128, 128);
                c.lineTo(o + k + 128, 128);
                c.fill();
            }
        };
        band(8, 58, '#d3142b');
        band(82, 9, '#e2394c');
        band(104, 7, '#1f8d4e');
        _candyTex = new THREE.CanvasTexture(cv);
        _candyTex.wrapS = _candyTex.wrapT = THREE.RepeatWrapping;
        _candyTex.anisotropy = 4;
        _candyTex.repeat.set(11, 1);
    }
    const candy = new THREE.MeshStandardMaterial({
            map: _candyTex,
            roughness: 0.16,
            metalness: 0,
            envMap: env,
            envMapIntensity: 0.55,
        }),
        gold = new THREE.MeshStandardMaterial({
            color: 0xf2c24a,
            roughness: 0.25,
            metalness: 0.75,
            envMap: env,
            envMapIntensity: 0.9,
        }),
        green = new THREE.MeshStandardMaterial({ color: 0x167a3f, roughness: 0.5 }),
        berry = new THREE.MeshStandardMaterial({ color: 0xe0142c, roughness: 0.2, envMap: env, envMapIntensity: 0.5 });
    const P = [],
        x1 = G.headX - 0.02,
        R = 0.235;
    for (let k = 0; k <= 9; k++)
        P.push(new THREE.Vector3(G.butt + ((x1 - G.butt) * k) / 9, 0.016 * Math.sin((k / 9) * 4), 0));
    for (let k = 1; k <= 9; k++) {
        const a = ((Math.PI * k) / 9) * 1.04;
        P.push(new THREE.Vector3(x1 - Math.sin(a) * R, 0, R - Math.cos(a) * R));
    }
    for (const d of [0.09, 0.19]) P.push(new THREE.Vector3(x1 + d + 0.03, 0, 2 * R + 0.012 + d * 0.13));
    const curve = new THREE.CatmullRomCurve3(P),
        S = 130,
        V = 12,
        geo = new THREE.TubeGeometry(curve, S, 1, V, false),
        A = geo.attributes.position,
        c = new THREE.Vector3(),
        v = new THREE.Vector3();
    const rad = (u) => {
        const a = 0.0235 + 0.022 * Math.min(1, Math.max(0, (u - 0.42) / 0.2));
        return u > 0.86 ? a * Math.max(0.05, 1 - Math.pow((u - 0.86) / 0.14, 1.5)) : a * Math.min(1, 0.75 + u * 14);
    }; // 握る所は細く、曲がった所は太く、先はなめて尖らせた形
    for (let i = 0; i <= S; i++) {
        curve.getPointAt(i / S, c);
        const r = rad(i / S);
        for (let j = 0; j <= V; j++) {
            const n = i * (V + 1) + j;
            v.fromBufferAttribute(A, n).sub(c).multiplyScalar(r).add(c);
            A.setXYZ(n, v.x, v.y, v.z);
        }
    }
    geo.computeVertexNormals();
    const body = new THREE.Mesh(geo, candy);
    body.castShadow = true;
    g.add(body);
    const add = (ge, m, x, y, z) => {
        const q = new THREE.Mesh(ge, m);
        q.position.set(x, y, z);
        g.add(q);
        return q;
    };
    add(new THREE.SphereGeometry(0.0225, 12, 8), candy, G.butt, 0, 0);
    const cap = add(new THREE.CylinderGeometry(0.027, 0.03, 0.034, 14), gold, G.butt - 0.006, 0, 0);
    cap.rotation.z = Math.PI / 2;
    // 首元: 金の輪、ひいらぎの葉、赤い実、鈴
    const nx = -0.66;
    for (const d of [-0.035, 0.035]) {
        const r = add(new THREE.TorusGeometry(0.043, 0.0085, 8, 20), gold, nx + d, 0, 0);
        r.rotation.y = Math.PI / 2;
    }
    const wrap = add(new THREE.CylinderGeometry(0.044, 0.044, 0.062, 14), green, nx, 0, 0);
    wrap.rotation.z = Math.PI / 2;
    const leaf = new THREE.Shape();
    leaf.moveTo(0, 0);
    for (const [x, y] of [
        [0.022, 0.03],
        [0.04, 0.018],
        [0.058, 0.036],
        [0.08, 0.02],
        [0.1, 0.028],
        [0.135, 0],
    ])
        leaf.lineTo(x, y);
    for (const [x, y] of [
        [0.1, -0.028],
        [0.08, -0.02],
        [0.058, -0.036],
        [0.04, -0.018],
        [0.022, -0.03],
    ])
        leaf.lineTo(x, y);
    const lg = new THREE.ExtrudeGeometry(leaf, {
        depth: 0.006,
        bevelEnabled: true,
        bevelSize: 0.003,
        bevelThickness: 0.003,
        bevelSegments: 1,
    });
    for (const s of [-1, 1])
        for (const y of [0.046, -0.054]) {
            const l = add(lg, green, nx, y, 0.004);
            l.rotation.set(-Math.PI / 2, 0, s > 0 ? 0.62 : Math.PI - 0.62);
        }
    for (const y of [0.056, -0.056])
        for (const [x, z] of [
            [-0.016, 0.006],
            [0.016, 0.006],
            [0, -0.018],
        ])
            add(new THREE.SphereGeometry(0.0145, 10, 8), berry, nx + x, y, z);
    const bell = add(new THREE.SphereGeometry(0.03, 14, 10), gold, nx, 0, -0.075);
    bell.scale.y = 0.94;
    add(new THREE.TorusGeometry(0.03, 0.004, 6, 18), gold, nx, 0, -0.075).rotation.x = Math.PI / 2;
    add(new THREE.TorusGeometry(0.01, 0.003, 6, 12), gold, nx, 0, -0.048);
    wrapper.userData = {
        isKnife: false,
        isSickle: true,
        isCane: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        sickleGroup: g,
        edge: [new THREE.Vector3(x1 + 0.22, 0, 2 * R + 0.036), new THREE.Vector3(x1 - R, 0, R)],
        gun: { swinging: false, swingT: 0, hitDone: false, cooldownLeft: 0 },
    };
    return wrapper;
}
