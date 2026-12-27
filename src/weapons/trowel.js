const TROWEL = {
    damage: 45,
    swingSec: 0.5,
    cooldown: 0.6,
    speedMult: 1.1,
    equipDuration: 1.0,
    buildSec: 0.5,
    wall: {
        cols: 5,
        rows: 5,
        bw: 1.1,
        bh: 0.62,
        bd: 0.5,
        gap: 0.04,
        maxBricks: 25,
        life: 30,
        cooldown: 4,
        reach: 14,
        minDist: 2.4,
        riseSec: 0.45,
        sinkSec: 0.6,
    },
};

MELEE_SWEEP_CONFIG.trowel = {
    reach: 2.3,
    base: 0.35,
    samples: 4,
    pivotSide: -0.3,
    pivotUp: -0.25,
    arcs: [
        [
            { p: 0.0, th: 0.0, tilt: 0.0 },
            { p: 0.28, th: -0.95, tilt: 0.0 },
            { p: 0.62, th: 0.45, tilt: 0.0 },
            { p: 1.0, th: 0.0, tilt: 0.0 },
        ],
        [
            { p: 0.0, th: 0.0, tilt: 0.0 },
            { p: 0.28, th: 0.45, tilt: 0.0 },
            { p: 0.62, th: -0.95, tilt: 0.0 },
            { p: 1.0, th: 0.0, tilt: 0.0 },
        ],
    ],
    activeFrom: 0.28,
    activeTo: 0.66,
};

const TROWEL_SCALE = 1.7;
let _twParts = null;
function getTrowelParts() {
    if (_twParts) return _twParts;
    const P = {
        steel: new THREE.MeshStandardMaterial({ color: 0x3d4a6e, roughness: 0.4, metalness: 0.2, flatShading: true }),
        edge: new THREE.MeshStandardMaterial({ color: 0x6a7cab, roughness: 0.4, metalness: 0.2, flatShading: true }),
        wood: new THREE.MeshStandardMaterial({ color: 0x9a5530, roughness: 0.7, flatShading: true }),
        ring: new THREE.MeshStandardMaterial({ color: 0x5f78b8, roughness: 0.4, metalness: 0.2, flatShading: true }),
    };

    const sh = new THREE.Shape();
    [
        [-0.01, 0.0],
        [0.06, 0.05],
        [0.03, 0.145],
        [-0.005, 0.215],
        [-0.02, 0.215],
        [-0.04, 0.075],
        [-0.03, 0.01],
    ].forEach(([x, z], i) => {
        if (i === 0) sh.moveTo(x, z);
        else sh.lineTo(x, z);
    });
    const blade = new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: false });
    blade.rotateX(Math.PI / 2);
    blade.translate(0, 0.004, 0);
    P.bladeGeo = blade;

    const es = new THREE.Shape();
    [
        [-0.04, 0.075],
        [-0.02, 0.215],
        [-0.027, 0.215],
        [-0.047, 0.075],
    ].forEach(([x, z], i) => {
        if (i === 0) es.moveTo(x, z);
        else es.lineTo(x, z);
    });
    const edge = new THREE.ExtrudeGeometry(es, { depth: 0.0095, bevelEnabled: false });
    edge.rotateX(Math.PI / 2);
    edge.translate(0, 0.0045, 0);
    P.edgeGeo = edge;
    P.handleGeo = new THREE.CylinderGeometry(0.019, 0.0125, 0.115, 8);
    P.handleGeo.rotateX(Math.PI / 2);
    P.ringGeo = new THREE.CylinderGeometry(0.0215, 0.0215, 0.007, 8);
    P.ringGeo.rotateX(Math.PI / 2);
    P.neckGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.04, 6);
    P.neckGeo.rotateX(Math.PI / 2);
    _twParts = P;
    return P;
}
function buildTrowelModel() {
    const P = getTrowelParts();
    const wrapper = new THREE.Group();
    const g = new THREE.Group();
    const add = (geo, mat, x, y, z, rx) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        g.add(m);
        return m;
    };
    add(P.handleGeo, P.wood, 0, 0, -0.03);
    add(P.ringGeo, P.ring, 0, 0, -0.045);
    add(P.neckGeo, P.steel, 0, 0.004, 0.047, -0.12);
    const bl = new THREE.Mesh(P.bladeGeo, P.steel);
    bl.position.set(0, 0.012, 0.062);
    g.add(bl);
    const eg = new THREE.Mesh(P.edgeGeo, P.edge);
    eg.position.set(0, 0.012, 0.062);
    g.add(eg);
    g.scale.setScalar(TROWEL_SCALE);
    wrapper.add(g);
    wrapper.userData = {
        isTrowel: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        rightHanded: true,
        oneHanded: true,
        bladeGroup: g,
    };
    return applyPlasticFinish(wrapper);
}
const heldTrowelModel = buildTrowelModel();
function isTrowelHeldNow() {
    return isHolding('trowel');
}

const TROWEL_AIM_POSE_CONFIG = mirrorYawPose(AIM_POSE_CONFIG, {
    shoulderAngle: -1.85,
    elbowAngle: 0.9,
    wristAngle: 0.3,
    shoulderYaw: 0.2,
});
const TROWEL_DRAW_POSE_CONFIG = mirrorYawPose(KNIFE_DRAW_POSE_CONFIG);
WEAPON_REGISTRY.trowel = {
    key: 'trowel',
    isRifle: false,
    buildModel: buildTrowelModel,
    scale: 1,
    armStretch: 1.0,
    drawPoseConfig: TROWEL_DRAW_POSE_CONFIG,
    aimPoseConfig: TROWEL_AIM_POSE_CONFIG,
    refillAmmo: () => {
        trowelState.wallCd = 0;
        trowelState.cd = 0;
    },
    duelReserve: false,
};

const trowelState = {
    anim: { active: false, t: 0, kind: 'swing', stage: 0 },
    nextStage: 0,
    cd: 0,
    wallCd: 0,
    sweep: null,
};
function createTrowelAnim() {
    return { active: false, t: 0, kind: 'swing', stage: 0 };
}
function trowelAnimDur(a) {
    return a.kind === 'build' ? TROWEL.buildSec : TROWEL.swingSec;
}
function trowelAnimP(a) {
    return a.active ? Math.min(1, a.t / trowelAnimDur(a)) : 0;
}

function trowelKeyLerp(keys, p) {
    if (p <= keys[0][0]) return keys[0].slice(1);
    for (let i = 1; i < keys.length; i++) {
        if (p <= keys[i][0]) {
            const a = keys[i - 1],
                b = keys[i];
            let u = (p - a[0]) / (b[0] - a[0]);
            u = u * u * (3 - 2 * u);
            return a.slice(1).map((v, k) => v + (b[k + 1] - v) * u);
        }
    }
    return keys[keys.length - 1].slice(1);
}

const TROWEL_SWING_KEYS = [
    [
        [0.0, 0, 0, 0, 0, 0, 0],
        [0.28, -0.1, -0.95, 0.3, 0, 0, -0.35],
        [0.62, -0.05, 0.15, -0.35, 0, 0, 0.4],
        [1.0, 0, 0, 0, 0, 0, 0],
    ],
    [
        [0.0, 0, 0, 0, 0, 0, 0],
        [0.28, -0.1, 0.15, 0.2, 0, 0, 0.3],
        [0.62, -0.05, -0.95, -0.35, 0, 0, -0.6],
        [1.0, 0, 0, 0, 0, 0, 0],
    ],
];
const TROWEL_BUILD_KEYS = [
    [0.0, 0, 0, 0, 0, 0, 0],
    [0.3, -0.4, -0.1, 0.2, 0, -0.1, 0],
    [0.55, 0.2, 0.0, -0.2, 0, 0.1, 0],
    [1.0, 0, 0, 0, 0, 0, 0],
];
function trowelArmOf(a) {
    if (!a || !a.active) return null;
    return trowelKeyLerp(a.kind === 'build' ? TROWEL_BUILD_KEYS : TROWEL_SWING_KEYS[a.stage & 1], trowelAnimP(a));
}
function unposeTrowelArms(mesh) {
    const o = mesh.userData.trowelArmOfs;
    if (!o) return;
    addArm(mesh.userData, o.idx, o.arr, 1, -1);
    mesh.userData.trowelArmOfs = null;
}
function poseTrowelArms(mesh) {
    const gun = mesh.userData.heldGun;
    if (!gun || weaponKeyOfModel(gun) !== 'trowel') return;
    const entry = mesh === player ? null : findRemoteEntryByMesh(mesh);
    const a = mesh === player ? trowelState.anim : entry ? entry.trowelAnim : null;
    const ea = mesh === player ? equipAnim : entry ? entry.equipAnim : null;
    if (ea && ea.state !== 'idle') return;
    const arr = trowelArmOf(a);
    if (!arr) return;
    const idx = weaponHandIndex(gun);
    addArm(mesh.userData, idx, arr, 1, 1);
    mesh.userData.trowelArmOfs = { idx, arr };
}
function tryTrowelSwing() {
    if (!isTrowelHeldNow() || equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement || grappledStunned())
        return false;
    if (trowelState.anim.active || trowelState.cd > 0) return false;
    const a = trowelState.anim;
    a.active = true;
    a.t = 0;
    a.kind = 'swing';
    a.stage = trowelState.nextStage;
    trowelState.nextStage ^= 1;
    trowelState.cd = TROWEL.cooldown;
    trowelState.sweep = meleeSweepNew();
    gunAudio.playFistWhoosh();
    broadcastFireEvent('trowel', { stage: a.stage });
    return true;
}
function resolveTrowelSweepHit(hit) {
    crosshairKick = 8;
    if (hit.kind === 'player') applyTrowelDamageToRemotePlayer(hit.remoteId, hit.part, hit.distance);
    else applyDamageToDummy(hit.dummy, hit.part, 'trowel', hit.distance);
}
function applyTrowelDamageToRemotePlayer(remoteId, part, distance) {
    const entry = remotePlayers[remoteId];
    if (!entry || entry.isDown) return;
    if (entry.remoteGameMode !== gameMode) return;
    if (isTeammate(remoteId)) return;
    const isHeadshot = part === 'head';
    const amount = Math.round(computeWeaponDamage('trowel', part, distance));
    const hitMesh = isHeadshot ? entry.mesh.userData.head : entry.mesh.userData.torso;
    const worldPos = new THREE.Vector3();
    hitMesh.getWorldPosition(worldPos);
    spawnDamagePopup(worldPos, amount, isHeadshot, damagePopupStackKey('trowel', remotePopupTargetKey(remoteId)));
    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(remoteId)).push();
    hitRef.set({ from: localPlayerId, part, weaponKind: 'trowel', amount, ts: Date.now() });
}

const brickWalls = [];
let _brickGeo = null,
    _brickMat = null;
function getBrickWallGeo() {
    if (_brickGeo) return _brickGeo;
    const W = TROWEL.wall,
        px = W.bw + W.gap,
        py = W.bh + W.gap * 0.5;
    const pos = [],
        nor = [],
        col = [],
        idx = [];
    const F = [
        [
            [1, 0, 0],
            [
                [1, -1, -1],
                [1, 1, -1],
                [1, 1, 1],
                [1, -1, 1],
            ],
        ],
        [
            [-1, 0, 0],
            [
                [-1, -1, 1],
                [-1, 1, 1],
                [-1, 1, -1],
                [-1, -1, -1],
            ],
        ],
        [
            [0, 1, 0],
            [
                [-1, 1, -1],
                [-1, 1, 1],
                [1, 1, 1],
                [1, 1, -1],
            ],
        ],
        [
            [0, -1, 0],
            [
                [-1, -1, 1],
                [-1, -1, -1],
                [1, -1, -1],
                [1, -1, 1],
            ],
        ],
        [
            [0, 0, 1],
            [
                [-1, -1, 1],
                [1, -1, 1],
                [1, 1, 1],
                [-1, 1, 1],
            ],
        ],
        [
            [0, 0, -1],
            [
                [1, -1, -1],
                [-1, -1, -1],
                [-1, 1, -1],
                [1, 1, -1],
            ],
        ],
    ];
    const box = (cx, cy, cz, hx, hy, hz, r, g, b) => {
        for (const [n, vs] of F) {
            const base = pos.length / 3;
            for (const v of vs) {
                pos.push(cx + v[0] * hx, cy + v[1] * hy, cz + v[2] * hz);
                nor.push(n[0], n[1], n[2]);
                col.push(r, g, b);
            }
            idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
    };
    const shift = -px / 4;
    let minX = 1e9,
        maxX = -1e9;
    const rowsX = [];
    for (let r = 0; r < W.rows; r++) {
        const off = r % 2 ? px / 2 : 0;
        rowsX.push(off);
        for (let c = 0; c < W.cols; c++) {
            const cx = (c - (W.cols - 1) / 2) * px + off + shift;
            minX = Math.min(minX, cx - W.bw / 2);
            maxX = Math.max(maxX, cx + W.bw / 2);
        }
    }
    box(
        (minX + maxX) / 2,
        (W.rows * py) / 2,
        0,
        (maxX - minX) / 2 + 0.01,
        (W.rows * py) / 2,
        W.bd * 0.36,
        0.3,
        0.22,
        0.21
    );
    let seed = 7;
    const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
    for (let r = 0; r < W.rows; r++)
        for (let c = 0; c < W.cols; c++) {
            const cx = (c - (W.cols - 1) / 2) * px + rowsX[r] + shift,
                cy = r * py + W.bh / 2 + 0.005;
            const k = 0.82 + rnd() * 0.36;
            box(cx, cy, 0, W.bw / 2, W.bh / 2, W.bd / 2, 0.64 * k, 0.27 * k, 0.17 * k);
        }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.userData = { minX, maxX, height: W.rows * py };
    _brickGeo = geo;
    return geo;
}

function getBrickGlintMaterial() {
    if (_brickMat) return _brickMat;
    _brickMat = new THREE.ShaderMaterial({
        vertexColors: true,
        uniforms: { uTime: rodGlint },
        vertexShader: `
            varying vec3 vCol; varying vec3 vP; varying float vShade;
            void main() {
                vCol = color; vP = position;
                vec3 n = normalize(normalMatrix * normal);
                vShade = 0.6 + 0.4 * max(dot(n, normalize(vec3(0.35, 0.8, 0.5))), 0.0);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            uniform float uTime; varying vec3 vCol; varying vec3 vP; varying float vShade;
            void main() {
                vec3 q = vP * 0.34;
                float d = (q.x * 0.8 + q.y * 1.1 + q.z * 0.6) * 26.0;
                float warp = sin(q.x * 38.0 + q.y * 17.0 + uTime * 1.3) * 1.6 + sin(q.z * 23.0 + q.x * 9.0 - uTime * 0.9) * 1.1;
                float a = sin(d - uTime * 3.2 + warp);
                float b = sin(d * 2.1 + uTime * 2.2 - warp * 1.4);
                float band = smoothstep(0.35, 0.95, a * 0.6 + b * 0.4);
                float sheen = 0.5 + 0.5 * sin(d * 0.7 - uTime * 1.5 + warp * 0.5);
                vec3 glint = mix(vec3(0.45, 0.2, 0.95), vec3(0.85, 0.55, 1.0), sheen) * band;
                vec3 c = vCol * vShade + glint * 0.85 + vec3(0.22, 0.06, 0.38) * (0.35 + 0.65 * sheen) * 0.30;
                gl_FragColor = vec4(c, 1.0);
            }`,
    });
    return _brickMat;
}
function brickWallBox(cx, y0, cz, axis) {
    const W = TROWEL.wall,
        g = getBrickWallGeo(),
        ud = g.userData;
    const hw = (ud.maxX - ud.minX) / 2,
        mid = (ud.maxX + ud.minX) / 2,
        hd = W.bd / 2;

    if (axis === 'z')
        return {
            minX: cx + mid - hw,
            maxX: cx + mid + hw,
            minY: y0,
            maxY: y0 + ud.height,
            minZ: cz - hd,
            maxZ: cz + hd,
        };
    return { minX: cx - hd, maxX: cx + hd, minY: y0, maxY: y0 + ud.height, minZ: cz + mid - hw, maxZ: cz + mid + hw };
}
function brickWallOverlapsPlayer(box) {
    const p = player.position,
        r = PLAYER_RADIUS + 0.05;
    return (
        p.x > box.minX - r &&
        p.x < box.maxX + r &&
        p.z > box.minZ - r &&
        p.z < box.maxZ + r &&
        p.y < box.maxY &&
        p.y + PLAYER_HEIGHT > box.minY
    );
}
function playBrickBuildSound(pos) {
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime;
        const d = pos ? player.position.distanceTo(pos) : 0;
        const vol = Math.max(0.12, Math.min(1, 1.2 - d / 40));
        const o = ctx.createOscillator(),
            g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(95, now);
        o.frequency.exponentialRampToValueAtTime(42, now + 0.4);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.35 * vol, now + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 520;
        o.connect(lp);
        lp.connect(g);
        g.connect(gunAudio.destination);
        o.start(now);
        o.stop(now + 0.52);
        const o2 = ctx.createOscillator(),
            g2 = ctx.createGain();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(700, now + 0.1);
        o2.frequency.exponentialRampToValueAtTime(1500, now + 0.45);
        g2.gain.setValueAtTime(0.0001, now);
        g2.gain.setValueAtTime(0.1 * vol, now + 0.1);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
        o2.connect(g2);
        g2.connect(gunAudio.destination);
        o2.start(now);
        o2.stop(now + 0.52);
    } catch (e) {}
}
function spawnBrickWall(ownerId, cx, y0, cz, axis) {
    const W = TROWEL.wall;

    const mine = brickWalls.filter((w) => w.ownerId === ownerId);
    while ((mine.length + 1) * W.cols * W.rows > W.maxBricks && mine.length) removeBrickWall(mine.shift());
    const mesh = new THREE.Mesh(getBrickWallGeo(), getBrickGlintMaterial());
    mesh.position.set(cx, y0, cz);
    mesh.rotation.y = axis === 'z' ? 0 : -Math.PI / 2;
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    scene.add(mesh);
    collidableMeshes.push(mesh);
    const box = brickWallBox(cx, y0, cz, axis);
    const wall = {
        ownerId,
        mode: gameMode,
        cx,
        y0,
        cz,
        axis,
        life: W.life,
        age: 0,
        mesh,
        collider: box,
        colArr: activeCollidersNow(),
        colPending: false,
    };
    if (brickWallOverlapsPlayer(box)) wall.colPending = true;
    else wall.colArr.push(box);
    brickWalls.push(wall);

    for (let i = 0; i < 16; i++) {
        const along = (Math.random() - 0.5) * (W.cols * W.bw);
        const pos = new THREE.Vector3(cx + (axis === 'z' ? along : 0), y0 + 0.2, cz + (axis === 'x' ? along : 0));
        fxSpawn(
            'spark',
            pos,
            new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2.5, (Math.random() - 0.5) * 3),
            0.6,
            0.12,
            i % 3 ? 0xb89478 : 0xb98af0,
            { gravity: -5, drag: 1.5 }
        );
    }
    return wall;
}
function removeBrickWall(w) {
    const i = brickWalls.indexOf(w);
    if (i >= 0) brickWalls.splice(i, 1);
    if (w.mesh.parent) w.mesh.parent.remove(w.mesh);
    const ci = collidableMeshes.indexOf(w.mesh);
    if (ci >= 0) collidableMeshes.splice(ci, 1);
    if (!w.colPending) {
        const k = w.colArr.indexOf(w.collider);
        if (k >= 0) w.colArr.splice(k, 1);
    }

    const c = new THREE.Vector3(w.cx, w.y0 + 1.2, w.cz);
    for (let n = 0; n < 12; n++)
        fxSpawn(
            'spark',
            c,
            new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 4, (Math.random() - 0.5) * 6),
            0.7,
            0.1,
            n % 2 ? 0xa4492e : 0xb98af0,
            { gravity: -14, drag: 1 }
        );
}
function clearAllBrickWalls() {
    while (brickWalls.length) removeBrickWall(brickWalls[0]);
}
function removeBrickWallsOwnedBy(ownerId) {
    for (let i = brickWalls.length - 1; i >= 0; i--)
        if (brickWalls[i].ownerId === ownerId) removeBrickWall(brickWalls[i]);
}
function resetTrowelLocal() {
    trowelState.wallCd = 0;
    trowelState.cd = 0;
    trowelState.anim.active = false;
    if (brickWalls.some((w) => w.ownerId === localPlayerId)) {
        removeBrickWallsOwnedBy(localPlayerId);
        broadcastFireEvent('trowel', { wc: 1 });
    }
}

function computeBrickWallPlacement() {
    camera.updateMatrixWorld(true);
    const eye = camera.getWorldPosition(new THREE.Vector3());
    const fwd = camera.getWorldDirection(new THREE.Vector3()).normalize();
    const near = state.thirdPerson
        ? eye.distanceTo(new THREE.Vector3(player.position.x, player.position.y + EYE_HEIGHT, player.position.z))
        : 0;
    const far = near + TROWEL.wall.reach;
    raycaster.set(eye, fwd);
    raycaster.near = near;
    raycaster.far = far;
    const hits = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.near = 0;
    raycaster.far = Infinity;
    let p = null,
        dist = Infinity;
    const fl = new THREE.Vector3(fwd.x, 0, fwd.z);
    if (fl.lengthSq() < 1e-4) fl.set(0, 0, 1);
    fl.normalize();
    if (hits.length) {
        const h = hits[0];
        p = h.point.clone();
        dist = h.distance;
        const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
        if (Math.abs(n.y) < 0.6) p.addScaledVector(fl, -0.9);
    }
    if (fwd.y < -0.02) {
        for (let d = Math.max(near, 0.2); d <= far && d < dist; d += 0.25) {
            const x = eye.x + fwd.x * d,
                y = eye.y + fwd.y * d,
                z = eye.z + fwd.z * d;
            const fy = floorBaseAt(x, z);
            if (y <= fy) {
                p = new THREE.Vector3(x, fy, z);
                dist = d;
                break;
            }
        }
    }
    if (!p) return null;

    const px = player.position.x,
        pz = player.position.z;
    const dx = p.x - px,
        dz = p.z - pz,
        hd = Math.hypot(dx, dz);
    if (hd < TROWEL.wall.minDist) {
        p.x = px + fl.x * TROWEL.wall.minDist;
        p.z = pz + fl.z * TROWEL.wall.minDist;
    }

    raycaster.set(new THREE.Vector3(p.x, p.y + 1.5, p.z), new THREE.Vector3(0, -1, 0));
    raycaster.far = 30;
    const dh = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.far = Infinity;
    const gy = Math.max(dh.length ? dh[0].point.y : -Infinity, floorBaseAt(p.x, p.z));
    return { cx: p.x, y0: gy - 0.12, cz: p.z, axis: Math.abs(fwd.x) > Math.abs(fwd.z) ? 'x' : 'z' };
}
function tryTrowelBuild() {
    if (!isTrowelHeldNow() || equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement || grappledStunned())
        return false;
    if (trowelState.anim.active || trowelState.wallCd > 0) {
        if (trowelState.wallCd > 0) gunAudio.playDryClick();
        return false;
    }
    const pl = computeBrickWallPlacement();
    if (!pl) {
        gunAudio.playDryClick();
        return false;
    }
    spawnBrickWall(localPlayerId, pl.cx, pl.y0, pl.cz, pl.axis);
    const a = trowelState.anim;
    a.active = true;
    a.t = 0;
    a.kind = 'build';
    a.stage = 0;
    trowelState.wallCd = TROWEL.wall.cooldown;
    playBrickBuildSound(null);
    broadcastFireEvent('trowel', {
        wl: 1,
        px: +pl.cx.toFixed(2),
        py: +pl.y0.toFixed(2),
        pz: +pl.cz.toFixed(2),
        ax: pl.axis === 'x' ? 1 : 0,
    });
    renderSlotBarIcons();
    updateAmmoUI();
    return true;
}

function handleRemoteBrickEvent(data) {
    if (data.from === localPlayerId) return;
    if (data.wc) {
        removeBrickWallsOwnedBy(data.from);
        return;
    }
    if (typeof data.px !== 'number') return;
    const pos = new THREE.Vector3(data.px, data.py, data.pz);
    spawnBrickWall(data.from, data.px, data.py, data.pz, data.ax ? 'x' : 'z');
    playBrickBuildSound(pos);
    const entry = remotePlayers[data.from];
    if (entry && entry.trowelAnim && entry.weaponKey === 'trowel') {
        const a = entry.trowelAnim;
        a.active = true;
        a.t = 0;
        a.kind = 'build';
        a.stage = 0;
    }
}
function updateBrickWalls(delta) {
    const W = TROWEL.wall;
    for (let i = brickWalls.length - 1; i >= 0; i--) {
        const w = brickWalls[i];
        w.age += delta;
        w.life -= delta;
        if (w.life <= 0 || w.mode !== gameMode) {
            removeBrickWall(w);
            continue;
        }
        if (w.colPending && !brickWallOverlapsPlayer(w.collider)) {
            w.colPending = false;
            w.colArr.push(w.collider);
        }

        const H = getBrickWallGeo().userData.height;
        const rise = Math.min(1, w.age / W.riseSec),
            sink = w.life < W.sinkSec ? 1 - w.life / W.sinkSec : 0;
        const up = 1 - Math.pow(1 - rise, 3) - sink;
        w.mesh.position.y = w.y0 - H * (1 - up);
    }
}
function updateTrowel(delta) {
    if (trowelState.cd > 0) trowelState.cd = Math.max(0, trowelState.cd - delta);
    if (trowelState.wallCd > 0) {
        trowelState.wallCd = Math.max(0, trowelState.wallCd - delta);
        if (trowelState.wallCd === 0) {
            renderSlotBarIcons();
            updateAmmoUI();
        }
    }
    const a = trowelState.anim;
    if (a.active) {
        if (!isTrowelHeldNow() || pvp.isDown) {
            a.active = false;
        } else {
            a.t += delta;
            const p = trowelAnimP(a);
            if (a.kind === 'swing' && trowelState.sweep) {
                meleeBasis(state.yaw, state.pitch);
                meleeSweepStep(trowelState.sweep, MELEE_SWEEP_CONFIG.trowel, a.stage, p, resolveTrowelSweepHit);
            }
            if (p >= 1) a.active = false;
        }
    }
    updateBrickWalls(delta);
}
function trowelSpeedMult() {
    return isTrowelHeldNow() ? TROWEL.speedMult : 1.0;
}

const HELD_WEAPON_MODELS = {
    glock: heldGunModel,
    revolver: heldRevolverModel,
    flaregun: heldFlareGunModel,
    uzi: heldUziModel,
    epistol: heldEpistolModel,
    dagger: heldDaggerModel,
    gunblade: heldGunbladeModel,
    ar: heldARModel,
    burst: heldBurstModel,
    dmr: heldDmrModel,
    wildcat: heldWildcatModel,
    sniper: heldRifleModel,
    shotgun: heldShotgunModel,
    rpg: heldRpgModel,
    crossbow: heldCrossbowModel,
    launcher: heldGlModel,
    knife: heldKnifeModel,
    sickle: heldSickleModel,
    candycane: heldCandycaneModel,
    katana: heldKatanaModel,
    shield: heldShieldModel,
    fist: heldFistModel,
    chainsaw: heldChainsawModel,
    lance: heldLanceModel,
    grenade: heldGrenadeModel,
    molotov: heldMolotovModel,
    smoke: heldSmokeModel,
    satchel: heldSatchelModel,
    warhorn: heldWarHornModel,
    medkit: heldMedkitModel,
    flash: heldFlashModel,
    grappler: heldGrapplerModel,
    briefcase: heldBriefcaseModel,
    cooler: heldCoolerModel,
    erifle: heldErifleModel,
    exogun: heldExoModel,
    orbital: heldOrbModel,
    warpstone: heldWarpStoneModel,
    jumppad: heldJumpPadModel,
    trowel: heldTrowelModel,
};
for (const k in HELD_WEAPON_MODELS) {
    const ud = HELD_WEAPON_MODELS[k].userData;
    ud.weaponKey = k;
    if (ud.gun) ud.gun.weaponKey = k;
}
EQUIP_DRAW_DURATION_BY_ITEM.grenade = 0.35;
EQUIP_DRAW_DURATION_BY_ITEM.molotov = 0.35;
EQUIP_DRAW_DURATION_BY_ITEM.smoke = 0.35;
EQUIP_DRAW_DURATION_BY_ITEM.flash = 0.35;
EQUIP_DRAW_DURATION_BY_ITEM.warhorn = 0.38;
EQUIP_DRAW_DURATION_BY_ITEM.crossbow = CROSSBOW.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.launcher = GL.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.epistol = EPISTOL.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.dagger = DAGGER.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.gunblade = GUNBLADE.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.chainsaw = CHAINSAW.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.grappler = 0.5;
EQUIP_DRAW_DURATION_BY_ITEM.cooler = COOLER.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.trowel = TROWEL.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.jumppad = JUMPPAD.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.warpstone = WARP.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.lance = LANCE.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.briefcase = BRIEFCASE.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.medkit = 0.9;

EQUIP_DRAW_DURATION_BY_ITEM.revolver = 0.6;

EQUIP_DRAW_DURATION_BY_ITEM.wildcat = 0.45;

EQUIP_DRAW_DURATION_BY_ITEM.uzi = UZI.equipDuration;
EQUIP_DRAW_DURATION_BY_ITEM.fist = 0.3;

if (LOBBY_HANGAR) lobbyBuildHangarArmoury();
else if (NEW_LOBBY)
    lobbyBuildHallArmoury(); // 新ロビー: ホールの両側の壁に武器ラック
else if (typeof lobbyBuildArmouryRacks === 'function') lobbyBuildArmouryRacks();
