const COOLER_SCALE = 0.26;

function coolerOctBoxGeo(w, h, d, c) {
    const s = new THREE.Shape();
    const x = w / 2,
        z = d / 2;
    s.moveTo(-x + c, -z);
    s.lineTo(x - c, -z);
    s.lineTo(x, -z + c);
    s.lineTo(x, z - c);
    s.lineTo(x - c, z);
    s.lineTo(-x + c, z);
    s.lineTo(-x, z - c);
    s.lineTo(-x, -z + c);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false });
    g.rotateX(Math.PI / 2);
    g.translate(0, h / 2, 0);
    return g;
}

function buildMiniCoolerBox() {
    const blue = new THREE.MeshStandardMaterial({
        color: 0x2547b8,
        roughness: 0.45,
        metalness: 0.05,
        flatShading: true,
    });
    const white = new THREE.MeshStandardMaterial({
        color: 0xe9eef7,
        roughness: 0.5,
        metalness: 0.02,
        flatShading: true,
    });
    const inner = new THREE.MeshStandardMaterial({ color: 0xc9d6e6, roughness: 0.6, flatShading: true });
    const iceMat = new THREE.MeshStandardMaterial({
        color: 0x74c8f2,
        emissive: 0x1f7fb8,
        emissiveIntensity: 0.25,
        roughness: 0.25,
        metalness: 0.0,
        flatShading: true,
    });
    const W = 0.42,
        D = 0.6,
        H = 0.22,
        C = 0.07;
    const g = new THREE.Group();
    const base = new THREE.Mesh(coolerOctBoxGeo(W, H, D, C), blue);
    base.position.y = H / 2;
    g.add(base);

    const rim = new THREE.Mesh(coolerOctBoxGeo(W + 0.02, 0.06, D + 0.02, C), white);
    rim.position.y = H + 0.03;
    g.add(rim);
    const well = new THREE.Mesh(coolerOctBoxGeo(W - 0.07, 0.02, D - 0.07, C * 0.7), inner);
    well.position.y = H + 0.055;
    g.add(well);

    for (const sz of [-1, 1]) {
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.05), white);
        h.position.set(0, H + 0.02, sz * (D / 2 + 0.02));
        g.add(h);
    }

    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.09), blue);
    latch.position.set(W / 2 + 0.02, H - 0.02, 0.08);
    g.add(latch);

    const iceGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const ICE = [
        [-0.09, 0.05, -0.17, 0.3],
        [0.08, 0.06, -0.15, 1.1],
        [-0.08, 0.06, 0.0, 0.7],
        [0.09, 0.05, 0.02, 0.2],
        [-0.06, 0.06, 0.16, 1.4],
        [0.08, 0.06, 0.17, 0.5],
        [0.0, 0.13, -0.07, 0.9],
        [0.02, 0.13, 0.09, 0.4],
    ];
    const iceGroup = new THREE.Group();
    for (const [x, y, z, r] of ICE) {
        const c = new THREE.Mesh(iceGeo, iceMat);
        c.position.set(x, H + 0.04 + y, z);
        c.rotation.set(r * 0.6, r, r * 0.3);
        iceGroup.add(c);
    }
    g.add(iceGroup);

    const hinge = new THREE.Group();
    hinge.position.set(-W / 2 - 0.01, H + 0.06, 0);
    const lid = new THREE.Mesh(coolerOctBoxGeo(W + 0.02, 0.05, D + 0.02, C), white);
    lid.position.set(W / 2 + 0.01, 0.025, 0);
    hinge.add(lid);
    const lidGrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.18), white);
    lidGrip.position.set(W + 0.0, 0.06, 0);
    hinge.add(lidGrip);
    hinge.rotation.z = 1.66;
    g.add(hinge);
    g.userData = { lidHinge: hinge, iceMat, iceGroup, iceH: H };
    return g;
}

function buildCoolerFreezeModel() {
    const body = new THREE.MeshStandardMaterial({
        color: 0x5cc8f2,
        roughness: 0.42,
        metalness: 0.05,
        flatShading: true,
    });
    const bodyLight = new THREE.MeshStandardMaterial({
        color: 0x8fdcfa,
        roughness: 0.4,
        metalness: 0.05,
        flatShading: true,
    });
    const deep = new THREE.MeshStandardMaterial({
        color: 0x2c92e0,
        roughness: 0.38,
        metalness: 0.08,
        flatShading: true,
    });
    const dark = new THREE.MeshStandardMaterial({ color: 0x103a66, roughness: 0.5, flatShading: true });
    const glow = new THREE.MeshStandardMaterial({
        color: 0x9ff0ff,
        emissive: 0x39d4ff,
        emissiveIntensity: 1.1,
        roughness: 0.3,
    });
    const glass = new THREE.MeshStandardMaterial({
        color: 0xe6f8ff,
        roughness: 0.05,
        metalness: 0.0,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const wrapper = new THREE.Group();
    const g = new THREE.Group();
    const octCyl = (r0, r1, len, mat, z, y) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, 8), mat);
        m.rotation.x = Math.PI / 2;
        m.rotation.y = Math.PI / 8;
        m.position.set(0, y, z);
        g.add(m);
        return m;
    };
    const Y = 0.3;

    const GW = 0.66,
        GH = 0.66,
        GZ0 = -0.42,
        GZ1 = 0.48,
        GL = GZ1 - GZ0,
        GZC = (GZ0 + GZ1) / 2;
    const gl = new THREE.Mesh(new THREE.BoxGeometry(GW, GH, GL), glass);
    gl.position.set(0, Y, GZC);
    gl.renderOrder = 2;
    g.add(gl);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(GW + 0.08, 0.08, GL + 0.04), body);
    floor.position.set(0, Y - GH / 2 - 0.04, GZC);
    g.add(floor);
    for (const sx of [-1, 1])
        for (const sy of [-1, 1]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, GL + 0.02), sy > 0 ? bodyLight : body);
            rail.position.set((sx * GW) / 2, Y + (sy * GH) / 2, GZC);
            g.add(rail);
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, GH, 0.07), body);
            post.position.set((sx * GW) / 2, Y, sy > 0 ? GZ1 : GZ0);
            g.add(post);
        }

    for (const sx of [-1, 1])
        for (const zc of [-0.12, 0.2]) {
            for (const sy of [-1, 1]) {
                const bar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.36), glow);
                bar.position.set(sx * (GW / 2 + 0.005), Y + sy * 0.094, zc);
                bar.rotation.x = sy * 0.55;
                g.add(bar);
            }
        }

    const cooler = buildMiniCoolerBox();
    cooler.position.set(0.04, Y - GH / 2, GZC);
    cooler.scale.setScalar(0.92);
    g.add(cooler);

    octCyl(0.36, 0.36, 0.1, body, GZ1 + 0.05, Y);
    octCyl(0.33, 0.4, 0.26, bodyLight, GZ1 + 0.23, Y);
    octCyl(0.27, 0.33, 0.1, body, GZ1 + 0.41, Y);
    octCyl(0.15, 0.15, 0.06, deep, GZ1 + 0.47, Y);
    const bore = octCyl(0.09, 0.09, 0.04, dark, GZ1 + 0.49, Y);
    const muzzleGlow = octCyl(0.06, 0.06, 0.02, glow, GZ1 + 0.505, Y);

    octCyl(0.2, 0.2, 0.16, body, GZ0 - 0.08, Y - 0.17);
    octCyl(0.14, 0.18, 0.08, bodyLight, GZ0 - 0.2, Y - 0.17);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 8), deep);
    knob.rotation.z = Math.PI / 2;
    knob.position.set(0.3, Y - 0.17, GZ0 - 0.08);
    g.add(knob);
    const knobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 8), deep);
    knobCap.rotation.z = Math.PI / 2;
    knobCap.position.set(0.42, Y - 0.17, GZ0 - 0.08);
    g.add(knobCap);

    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.24), body);
    legF.position.set(0, Y - GH / 2 - 0.36, GZ1 - 0.1);
    legF.rotation.x = -0.1;
    g.add(legF);
    const footF = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.34), body);
    footF.position.set(0, Y - GH / 2 - 0.68, GZ1 - 0.02);
    g.add(footF);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.24), body);
    grip.position.set(0, Y - GH / 2 - 0.34, GZ0 + 0.1);
    grip.rotation.x = 0.16;
    g.add(grip);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 8), deep);
    can.position.set(0, Y - GH / 2 - 0.3, GZC + 0.02);
    g.add(can);
    const canCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.05, 8), bodyLight);
    canCap.position.set(0, Y - GH / 2 - 0.57, GZC + 0.02);
    g.add(canCap);

    g.position.set(0, -(Y - GH / 2 - 0.3), -(GZ0 + 0.12));
    wrapper.add(g);
    wrapper.scale.setScalar(COOLER_SCALE);
    wrapper.userData = {
        isCooler: true,
        isHd: 'cooler',
        body: g,
        rightHanded: true,
        ownViewRig: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        muzzle: muzzleGlow,
        cooler,
        glowMat: glow,
        glassMat: glass,
    };
    applyPlasticFinish(wrapper);
    return wrapper;
}
const heldCoolerModel = buildCoolerFreezeModel();

const COOLER = {
    shellSpeed: 23.1,
    straightSec: 0.8,
    gravityScale: 1.45,
    maxCharges: 1,
    regenSec: 9,
    fireCooldown: 0.7,
    maxLife: 4,
    directRadius: 0.75,
    splashRadius: 3.0,
    directDamage: 0,
    splashDamage: 10,
    freezeSec: 2.0,
    thawSlowMult: 0.55,
    thawSlowSec: 2.0,
    bulletDamageMult: 0.9,
    equipDuration: 0.5,
};
const coolerState = { charges: COOLER.maxCharges, regen: 0, lastFire: -10 };
function isCoolerHeldNow() {
    return isHolding('cooler');
}

function refillCooler() {
    coolerState.charges = COOLER.maxCharges;
    coolerState.regen = 0;
}
WEAPON_REGISTRY.cooler = {
    key: 'cooler',
    isRifle: false,
    buildModel: buildCoolerFreezeModel,
    scale: COOLER_SCALE,

    armStretch: 1.0,
    drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
    aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
    refillAmmo: refillCooler,
    duelReserve: false,
};

let _coolerOrbParts = null;
function getCoolerOrbParts() {
    if (_coolerOrbParts) return _coolerOrbParts;
    _coolerOrbParts = {
        core: new THREE.IcosahedronGeometry(0.2, 0),
        shell: new THREE.IcosahedronGeometry(0.36, 1),
        shard: new THREE.OctahedronGeometry(0.08, 0),
        coreMat: new THREE.MeshStandardMaterial({
            color: 0xc8f6ff,
            emissive: 0x3fd0ff,
            emissiveIntensity: 1.6,
            roughness: 0.2,
            flatShading: true,
        }),
        shellMat: new THREE.MeshStandardMaterial({
            color: 0x9be6ff,
            emissive: 0x2a9fd8,
            emissiveIntensity: 0.5,
            roughness: 0.1,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
            flatShading: true,
        }),
        shardMat: new THREE.MeshStandardMaterial({
            color: 0xe6fbff,
            emissive: 0x6ad8ff,
            emissiveIntensity: 0.9,
            roughness: 0.2,
            flatShading: true,
        }),
    };
    return _coolerOrbParts;
}

function buildCoolerOrbModel() {
    const P = getCoolerOrbParts();
    const g = new THREE.Group();
    g.add(new THREE.Mesh(P.core, P.coreMat));
    const shell = new THREE.Mesh(P.shell, P.shellMat);
    shell.renderOrder = 3;
    g.add(shell);
    const ring = new THREE.Group();
    for (let i = 0; i < 6; i++) {
        const s = new THREE.Mesh(P.shard, P.shardMat);
        const a = (i / 6) * Math.PI * 2;
        s.position.set(Math.cos(a) * 0.46, Math.sin(a * 2) * 0.12, Math.sin(a) * 0.46);
        s.scale.set(0.8, 1.6, 0.8);
        s.rotation.set(a, a * 0.5, 0);
        ring.add(s);
    }
    g.add(ring);
    g.userData.ring = ring;
    g.traverse((o) => {
        if (o.isMesh) o.raycast = () => {};
    });
    return g;
}

let _coolerIceParts = null;
function buildIceShell() {
    if (!_coolerIceParts)
        _coolerIceParts = {
            body: new THREE.IcosahedronGeometry(1, 1),
            spike: new THREE.ConeGeometry(0.12, 0.5, 5),
            mat: new THREE.MeshStandardMaterial({
                color: 0xaeeaff,
                emissive: 0x2a8fc8,
                emissiveIntensity: 0.35,
                roughness: 0.08,
                transparent: true,
                opacity: 0.5,
                depthWrite: false,
                flatShading: true,
            }),
        };
    const P = _coolerIceParts;
    const g = new THREE.Group();
    const b = new THREE.Mesh(P.body, P.mat);
    b.scale.set(0.62, 1.05, 0.55);
    b.position.y = 0.98;
    b.renderOrder = 4;
    g.add(b);
    const SP = [
        [0.45, 0.6, 0.1, 0.0, 0.0, -0.9],
        [-0.45, 1.2, -0.1, 0, 0, 0.9],
        [0.1, 1.85, 0.2, 0.4, 0, -0.2],
        [-0.2, 0.3, 0.4, 1.1, 0, 0.3],
        [0.3, 1.5, -0.35, -1.0, 0, -0.5],
    ];
    for (const [x, y, z, rx, ry, rz] of SP) {
        const s = new THREE.Mesh(P.spike, P.mat);
        s.position.set(x, y, z);
        s.rotation.set(rx, ry, rz);
        s.renderOrder = 4;
        g.add(s);
    }
    g.traverse((o) => {
        if (o.isMesh) o.raycast = () => {};
    });
    return g;
}
const frozenSelf = { left: 0, shell: null, slowLeft: 0 };
function isFrozenSelf() {
    return frozenSelf.left > 0 && !pvp.isDown;
}

function breakFrozenSelf() {
    if (!isFrozenSelf()) return;
    frozenSelf.left = 0;
    frozenSelf.slowLeft = COOLER.thawSlowSec;
    playSfx('unfrozen') || playIceShatterSound(null, 0.8);
    const c = player.position.clone();
    c.y += PLAYER_HEIGHT * 0.5;
    for (let i = 0; i < 14; i++)
        fxSpawn(
            'spark',
            c,
            new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6),
            0.45,
            0.07,
            0xbff4ff,
            { gravity: -14, drag: 1.2 }
        );
}

function coolerThawSpeedMult() {
    return frozenSelf.slowLeft > 0 && !pvp.isDown ? COOLER.thawSlowMult : 1.0;
}

function startFrozenSelf(sec) {
    if (pvp.isDown) return;
    frozenSelf.left = Math.max(frozenSelf.left, sec);
    stopAutoFireHold();
    state.sliding = false;
    playSfx('frozen') || playIceShatterSound(null, 0.6);
}
const frozenDummies = [];
function freezeDummy(dummy, sec) {
    let f = frozenDummies.find((x) => x.dummy === dummy);
    if (!f) {
        f = { dummy, left: 0, shell: buildIceShell() };
        dummy.add(f.shell);
        frozenDummies.push(f);
        playSfx('frozen', { pos: dummy.getWorldPosition(new THREE.Vector3()) });
    }
    f.left = Math.max(f.left, sec);
    f.hp = dummy.userData.health;
}

function playCoolerShotSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.2, Math.min(1, 1.2 - d / 40));

    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'coolerShot', 0.4, sfxDecay(0.3));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, now);
    bp.frequency.exponentialRampToValueAtTime(900, now + 0.3);
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.7 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
    const osc = ctx.createOscillator(),
        og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.2);
    og.gain.setValueAtTime(0.6 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(og);
    og.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.25);
}

function playIceShatterSound(pos, gainMul) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.15, Math.min(1, 1.25 - d / 35)) * (gainMul || 1);

    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'iceShatter', 0.5, sfxDecay(0.35));
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    src.connect(hp);
    hp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
    for (const [f, t] of [
        [2600, 0],
        [3400, 0.03],
        [1900, 0.06],
    ]) {
        const o = ctx.createOscillator(),
            og = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + t);
        og.gain.setValueAtTime(0.0001, now);
        og.gain.setValueAtTime(0.18 * vol, now + t);
        og.gain.exponentialRampToValueAtTime(0.001, now + t + 0.25);
        o.connect(og);
        og.connect(gunAudio.destination);
        o.start(now + t);
        o.stop(now + t + 0.27);
    }
}

function computeCoolerLaunch() {
    camera.updateMatrixWorld(true);
    const eye = camera.getWorldPosition(new THREE.Vector3());
    const fwd = camera.getWorldDirection(new THREE.Vector3()).normalize();
    const startDist = state.thirdPerson
        ? eye.distanceTo(player.position.clone().setY(player.position.y + EYE_HEIGHT)) + 0.6
        : 0.7;
    let pos = eye.clone().addScaledVector(fwd, startDist);
    raycaster.set(eye, fwd);
    const wallHits = raycaster.intersectObjects(collidableMeshes, false);
    if (wallHits.length > 0 && wallHits[0].distance < startDist)
        pos = eye.clone().addScaledVector(fwd, Math.max(0.05, wallHits[0].distance - 0.2));
    return { pos, vel: fwd.multiplyScalar(COOLER.shellSpeed) };
}

function tryFireCooler() {
    if (!isCoolerHeldNow() || equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement) return false;
    const nowSec = performance.now() / 1000;
    if (nowSec - coolerState.lastFire < COOLER.fireCooldown) return false;
    if (coolerState.charges <= 0) {
        if (nowSec - coolerState.lastFire > 0.3) {
            gunAudio.playDryClick();
            coolerState.lastFire = nowSec - COOLER.fireCooldown + 0.3;
        }
        return false;
    }
    coolerState.lastFire = nowSec;
    coolerState.charges--;
    const start = computeCoolerLaunch();
    spawnProjectile('freeze', start.pos, start.vel, localPlayerId, true);
    broadcastFireEvent('cooler', {
        px: +start.pos.x.toFixed(3),
        py: +start.pos.y.toFixed(3),
        pz: +start.pos.z.toFixed(3),
        vx: +start.vel.x.toFixed(3),
        vy: +start.vel.y.toFixed(3),
        vz: +start.vel.z.toFixed(3),
    });
    playCoolerShotSound(null);
    coolerKick(heldCoolerModel);
    crosshairKick = 10;
    if (!state.thirdPerson) {
        fpRecoilOffset.z += 0.06;
        fpRecoilPitch -= 0.05;
    }
    renderSlotBarIcons();
    updateAmmoUI();
    return true;
}

function coolerKick(model) {
    const ud = model && model.userData;
    if (!ud || !ud.cooler) return;
    ud.kickT = 0.35;
    ud.iceTarget = 0;
}
const _coolerFxPos = new THREE.Vector3();

function updateCoolerModelFx(model, delta, hasAmmo) {
    const ud = model && model.userData;
    if (!ud || !ud.cooler) return;
    const hinge = ud.cooler.userData.lidHinge;

    const cu = ud.cooler.userData;
    if (cu.iceGroup) {
        if (ud.iceLevel === undefined) ud.iceLevel = 1;
        if (hasAmmo !== undefined) ud.iceTarget = hasAmmo ? 1 : 0;
        const tgt = ud.iceTarget === undefined ? 1 : ud.iceTarget;
        const before = ud.iceLevel;
        if (ud.iceLevel > tgt) ud.iceLevel = Math.max(tgt, ud.iceLevel - delta / 1.1);
        else if (ud.iceLevel < tgt) ud.iceLevel = Math.min(tgt, ud.iceLevel + delta / 0.5);
        const lv = ud.iceLevel,
            e = lv * lv * (3 - 2 * lv);
        const ig = cu.iceGroup;
        ig.visible = lv > 0.01;
        ig.position.y = -(1 - e) * 0.2;
        ig.scale.setScalar(0.55 + 0.45 * e);
        cu.iceMat.transparent = lv < 0.999;
        cu.iceMat.opacity = Math.min(1, lv * 1.6);

        if (lv !== before && ud.cooler.parent && Math.random() < 0.5) {
            ud.cooler.getWorldPosition(_coolerFxPos);
            _coolerFxPos.y += 0.06;
            if (lv < before)
                fxSpawn(
                    'smoke',
                    _coolerFxPos,
                    new THREE.Vector3((Math.random() - 0.5) * 0.25, 0.35, (Math.random() - 0.5) * 0.25),
                    0.55,
                    0.07,
                    0xd8f6ff,
                    { grow: 1.8, drag: 1.5, fade: 0.5 }
                );
            else
                fxSpawn(
                    'spark',
                    _coolerFxPos,
                    new THREE.Vector3(
                        (Math.random() - 0.5) * 0.8,
                        0.6 + Math.random() * 0.6,
                        (Math.random() - 0.5) * 0.8
                    ),
                    0.4,
                    0.03,
                    0xdff8ff,
                    { drag: 1.2 }
                );
        }
    }
    if (ud.kickT > 0) {
        ud.kickT = Math.max(0, ud.kickT - delta);
        const k = ud.kickT / 0.35;
        hinge.rotation.z = 1.66 - 0.35 * Math.sin(k * Math.PI);
        ud.glowMat.emissiveIntensity = 1.1 + 2.2 * k;
    } else {
        hinge.rotation.z = 1.66;
        ud.glowMat.emissiveIntensity = 1.1;
    }
}

function updateCoolerOrb(p, stepResult, delta) {
    const ring = p.mesh.userData.ring;
    if (ring) ring.rotation.y += delta * 6;
    if (p.life > 0.1 && Math.random() < 0.6)
        fxSpawn(
            'smoke',
            p.pos
                .clone()
                .add(
                    new THREE.Vector3(
                        (Math.random() - 0.5) * 0.3,
                        (Math.random() - 0.5) * 0.3,
                        (Math.random() - 0.5) * 0.3
                    )
                ),
            p.vel.clone().multiplyScalar(-0.05),
            0.45 + Math.random() * 0.25,
            0.11,
            0xd8f6ff,
            { grow: 1.8, drag: 2, fade: 0.5 }
        );
    if (Math.random() < 0.35)
        fxSpawn(
            'spark',
            p.pos,
            new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2),
            0.3,
            0.05,
            0x9ff0ff,
            { drag: 3 }
        );
    const from = p.prevPos || p.pos.clone();
    let best = null;
    const seg = p.pos.clone().sub(from),
        len = seg.length();
    if (len > 1e-4) {
        const dir = seg.clone().divideScalar(len);
        raycaster.set(from, dir);
        raycaster.far = len;
        const hits = raycaster.intersectObjects(collidableMeshes, false);
        raycaster.far = Infinity;
        if (hits.length > 0)
            best = { d: hits[0].distance, pos: hits[0].point.clone().addScaledVector(dir, -0.15), direct: null };
        if (p.isLocalOwner) {
            const hit = findRpgDirectHit(from, p.pos, COOLER.directRadius);
            if (hit && (!best || hit.d < best.d)) best = hit;
        }
    }
    p.prevPos = p.pos.clone();
    if (best) return { pos: best.pos, direct: best.direct };
    if (stepResult.collided || p.life > COOLER.maxLife) return { pos: p.pos.clone(), direct: null };
    return null;
}

function shatterCoolerOrb(pos, ownerId, isLocalOwner, direct) {
    playIceShatterSound(pos, 1);
    for (let i = 0; i < 26; i++) {
        const v = new THREE.Vector3((Math.random() - 0.5) * 9, Math.random() * 7, (Math.random() - 0.5) * 9);
        fxSpawn('spark', pos, v, 0.5 + Math.random() * 0.4, 0.07 + Math.random() * 0.05, i % 3 ? 0xbff4ff : 0xffffff, {
            gravity: -14,
            drag: 1.2,
        });
    }
    for (let i = 0; i < 10; i++) {
        const v = new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 1.2, (Math.random() - 0.5) * 3);
        fxSpawn('smoke', pos, v, 0.9 + Math.random() * 0.5, 0.5, 0xe2f7ff, { grow: 3.2, drag: 2.2, fade: 0.6 });
    }
    fxSpawn('ring', pos.clone().setY(pos.y + 0.05), new THREE.Vector3(), 0.45, COOLER.splashRadius * 0.35, 0x9fe8ff, {
        grow: 3.2,
        fade: 0.8,
    });
    spawnSoftGlowFlash(pos, 0x9fe8ff, 2.4, 220);
    if (!isLocalOwner) return;
    const send = (rid, amount, fz) => {
        if (!onlineEnabled || !fbDb || !currentRoomId) return;
        fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(rid))
            .push()
            .set({ from: localPlayerId, part: 'body', weaponKind: 'cooler', amount, fz, ts: Date.now() });
    };

    if (direct) {
        if (direct.dummy) {
            if (COOLER.directDamage > 0)
                applyDirectDamageToDummy(direct.dummy, COOLER.directDamage, direct.pos, 'cooler');
            freezeDummy(direct.dummy, COOLER.freezeSec);
        } else if (direct.remoteId) {
            if (COOLER.directDamage > 0)
                spawnDamagePopup(
                    direct.pos,
                    COOLER.directDamage,
                    false,
                    damagePopupStackKey('cooler', remotePopupTargetKey(direct.remoteId))
                );
            send(direct.remoteId, COOLER.directDamage, COOLER.freezeSec);
        }
    }

    const R = COOLER.splashRadius;
    for (const dummy of dummyTargets) {
        if (dummy.userData.respawnTimer > 0 || (direct && direct.dummy === dummy)) continue;
        const bp = dummy.userData.bodyHit.getWorldPosition(new THREE.Vector3());
        if (bp.distanceTo(pos) > R) continue;
        applyDirectDamageToDummy(dummy, COOLER.splashDamage, bp, 'cooler');
        freezeDummy(dummy, COOLER.freezeSec);
    }
    for (const rid in remotePlayers) {
        const entry = remotePlayers[rid];
        if (!entry || entry.isDown || entry.remoteGameMode !== gameMode || !isEnemyTarget(rid)) continue;
        if (direct && direct.remoteId === rid) continue;
        const tp = entry.mesh.userData.torso.getWorldPosition(new THREE.Vector3());
        if (tp.distanceTo(pos) > R) continue;
        spawnDamagePopup(tp, COOLER.splashDamage, false, damagePopupStackKey('cooler', remotePopupTargetKey(rid)));
        send(rid, COOLER.splashDamage, COOLER.freezeSec);
    }

    const me = new THREE.Vector3(player.position.x, player.position.y + PLAYER_HEIGHT * 0.5, player.position.z);
    if (me.distanceTo(pos) <= R && !isDuelSpawnProtected() && !adminState.god) startFrozenSelf(COOLER.freezeSec);
}
let coolerUiShown = '';
function updateCooler(delta) {
    updateCoolerModelFx(heldCoolerModel, delta, coolerState.charges > 0);
    updateIceChunks(delta);

    if (frozenSelf.left > 0) {
        frozenSelf.left = pvp.isDown ? 0 : Math.max(0, frozenSelf.left - delta);
        if (!frozenSelf.left && !pvp.isDown) playSfx('unfrozen');
    }
    if (frozenSelf.slowLeft > 0) frozenSelf.slowLeft = pvp.isDown ? 0 : Math.max(0, frozenSelf.slowLeft - delta);
    const fz = isFrozenSelf();
    if (fz && !frozenSelf.shell) {
        frozenSelf.shell = buildIceShell();
        player.add(frozenSelf.shell);
    }
    if (frozenSelf.shell) frozenSelf.shell.visible = fz && state.thirdPerson;
    const frostEl = document.getElementById('frost-overlay');
    if (frostEl) {
        const op = fz ? Math.min(1, frozenSelf.left / 0.4) : 0;
        const key = op.toFixed(2);
        if (key !== coolerUiShown) {
            coolerUiShown = key;
            frostEl.style.display = op > 0 ? 'block' : 'none';
            frostEl.style.opacity = key;
        }
    }

    for (let i = frozenDummies.length - 1; i >= 0; i--) {
        const f = frozenDummies[i];
        f.left -= delta;

        const broke = f.dummy.userData.health < f.hp;
        if (broke && f.dummy.userData.health <= 0) {
            iceKillShatter(f.dummy.getWorldPosition(new THREE.Vector3()), true);
        } else if (broke) {
            const c = f.dummy.userData.bodyHit.getWorldPosition(new THREE.Vector3());
            playSfx('unfrozen', { pos: c }) || playIceShatterSound(c, 0.7);
            for (let k = 0; k < 12; k++)
                fxSpawn(
                    'spark',
                    c,
                    new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6),
                    0.45,
                    0.07,
                    0xbff4ff,
                    { gravity: -14, drag: 1.2 }
                );
        }
        if (broke || f.left <= 0 || f.dummy.userData.respawnTimer > 0) {
            f.dummy.remove(f.shell);
            frozenDummies.splice(i, 1);
        }
    }
}

function updateRemoteFrozenShell(entry) {
    const on = !!entry.frozen && entry.mesh && entry.mesh.visible;
    if (!entry.iceShell) {
        if (!on) return;
        entry.iceShell = buildIceShell();
        entry.mesh.add(entry.iceShell);
    }
    entry.iceShell.visible = on;
}

var iceChunks = [];
var deathWhileFrozen = false;

const myHitAt = {};
function noteMyHitOn(id) {
    myHitAt[id] = performance.now();
    return id;
}
let _iceKillParts = null;
function getIceKillParts() {
    if (_iceKillParts) return _iceKillParts;
    _iceKillParts = {
        big: new THREE.IcosahedronGeometry(1, 0),
        shardA: new THREE.TetrahedronGeometry(1, 0),
        shardB: new THREE.OctahedronGeometry(1, 0),
        matBig: new THREE.MeshStandardMaterial({
            color: 0xc8f2ff,
            emissive: 0x2a8fc8,
            emissiveIntensity: 0.32,
            roughness: 0.1,
            metalness: 0.1,
            transparent: true,
            opacity: 0.84,
            flatShading: true,
        }),
        matShard: new THREE.MeshStandardMaterial({
            color: 0xe4fbff,
            emissive: 0x3aa8e0,
            emissiveIntensity: 0.4,
            roughness: 0.08,
            transparent: true,
            opacity: 0.8,
            flatShading: true,
        }),
    };
    return _iceKillParts;
}

function clearIceChunks() {
    if (!iceChunks) return;
    for (const c of iceChunks) scene.remove(c.mesh);
    iceChunks.length = 0;
}

let _iceKillOut = null;
function iceKillOutput() {
    gunAudio.init();
    const ctx = gunAudio.ctx;
    if (!_iceKillOut || _iceKillOut.context !== ctx) {
        _iceKillOut = ctx.createGain();
        _iceKillOut.gain.value = getSfxVolumeGain();
        _iceKillOut.connect(ctx.destination);
        registerSfxMasterGain(_iceKillOut);
    }
    return _iceKillOut;
}

function playIceKillShatterSound(pos) {
    const out = iceKillOutput();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.35, Math.min(1, 1.3 - d / 45));

    {
        const src = ctx.createBufferSource();
        src.buffer = getSfxNoise(ctx, 'iceKillCrack', 0.35, sfxDecay(0.16));
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 2200;
        const g = ctx.createGain();
        g.gain.setValueAtTime(1.0 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        src.connect(hp);
        hp.connect(g);
        g.connect(out);
        src.start(now);
    }

    {
        const src = ctx.createBufferSource();
        src.buffer = getSfxNoise(ctx, 'iceKillSweep', 0.9, sfxDecay(0.5));
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 5;
        bp.frequency.setValueAtTime(1800, now);
        bp.frequency.exponentialRampToValueAtTime(9000, now + 0.22);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.7 * vol, now + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
        src.connect(bp);
        bp.connect(g);
        g.connect(out);
        src.start(now);
    }

    const pings = [
        [1568, 0.0, 1.3],
        [2349, 0.02, 1.2],
        [3136, 0.04, 1.1],
        [4699, 0.06, 0.9],
        [6272, 0.09, 0.8],
        [7459, 0.12, 0.6],
    ];
    for (const [f, t, len] of pings) {
        const o = ctx.createOscillator(),
            og = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f * 0.96, now + t);
        o.frequency.exponentialRampToValueAtTime(f, now + t + 0.06);
        og.gain.setValueAtTime(0.0001, now);
        og.gain.setValueAtTime(0.0001, now + t);
        og.gain.linearRampToValueAtTime(0.2 * vol * (1.3 - f / 9000), now + t + 0.012);
        og.gain.exponentialRampToValueAtTime(0.001, now + t + len);
        o.connect(og);
        og.connect(out);
        o.start(now + t);
        o.stop(now + t + len + 0.05);
    }

    for (let i = 0; i < 22; i++) {
        const t = 0.1 + Math.random() * 0.95,
            f = 3200 + Math.random() * 6400;
        const o = ctx.createOscillator(),
            og = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = f;
        og.gain.setValueAtTime(0.0001, now + t);
        og.gain.linearRampToValueAtTime((0.05 + Math.random() * 0.06) * vol, now + t + 0.004);
        og.gain.exponentialRampToValueAtTime(0.001, now + t + 0.1 + Math.random() * 0.1);
        o.connect(og);
        og.connect(out);
        o.start(now + t);
        o.stop(now + t + 0.25);
    }

    {
        const o = ctx.createOscillator(),
            og = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(170, now);
        o.frequency.exponentialRampToValueAtTime(42, now + 0.35);
        og.gain.setValueAtTime(0.8 * vol, now);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        o.connect(og);
        og.connect(out);
        o.start(now);
        o.stop(now + 0.45);
    }

    {
        const src = ctx.createBufferSource();
        src.buffer = getSfxNoise(ctx, 'iceKillTail', 1.6, sfxDecay(0.4));
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 5200;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.22 * vol, now + 0.12);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
        src.connect(hp);
        hp.connect(g);
        g.connect(out);
        src.start(now);
    }
}

function iceKillShatter(feetPos, mine, quiet) {
    if (!feetPos) return;
    const P = getIceKillParts();
    const base = feetPos.clone();
    const c = base.clone();
    c.y += PLAYER_HEIGHT * 0.5;
    const rnd = (a, b) => a + Math.random() * (b - a);
    playIceKillShatterSound(base);

    const dist = player.position.distanceTo(base);
    if (!quiet && dist < 14) triggerCameraShake(0.55 * (1 - dist / 14) + 0.1);

    fxSpawn('spark', c, new THREE.Vector3(), 0.22, 2.2, 0xffffff, { grow: 3.2, fade: 1 });
    fxSpawn('spark', c, new THREE.Vector3(), 0.4, 1.4, 0x9fe8ff, { grow: 3.6, fade: 0.8 });
    const ringPos = base.clone();
    ringPos.y = floorBaseAt(base.x, base.z) + 0.08;
    fxSpawn('ring', ringPos, new THREE.Vector3(), 0.55, 1.0, 0xcff6ff, { grow: 8.5, fade: 0.8 });
    setTimeout(() => fxSpawn('ring', ringPos, new THREE.Vector3(), 0.7, 1.0, 0x8fdcff, { grow: 11, fade: 0.6 }), 90);
    for (let i = 0; i < 16; i++) {
        const a = Math.random() * Math.PI * 2,
            sp = rnd(1.5, 5);
        fxSpawn(
            'spark',
            c,
            new THREE.Vector3(Math.cos(a) * sp, rnd(0.5, 3.5), Math.sin(a) * sp),
            rnd(0.6, 1.0),
            rnd(0.45, 0.8),
            0xdff8ff,
            { grow: 2.4, drag: 2.5, fade: 0.8, opacity: 0.5 }
        );
    }
    for (let i = 0; i < 80; i++) {
        const a = Math.random() * Math.PI * 2,
            el = rnd(-0.3, 1.2),
            sp = rnd(4, 14);
        const v = new THREE.Vector3(
            Math.cos(a) * Math.cos(el) * sp,
            Math.sin(el) * sp + 2,
            Math.sin(a) * Math.cos(el) * sp
        );
        fxSpawn(
            'spark',
            c,
            v,
            rnd(0.6, 1.4),
            rnd(0.05, 0.15),
            i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xbff4ff : 0x7fd6ff,
            { gravity: -13, drag: 0.9, fade: 1 }
        );
    }

    const addChunk = (big) => {
        const geo = big ? P.big : Math.random() < 0.5 ? P.shardA : P.shardB;
        const mesh = new THREE.Mesh(geo, big ? P.matBig : P.matShard);
        const sc = big ? rnd(0.22, 0.46) : rnd(0.05, 0.16);
        mesh.scale.set(sc * rnd(0.8, 1.35), sc * rnd(0.7, 1.2), sc * rnd(0.8, 1.35));
        mesh.position.set(c.x + rnd(-0.3, 0.3), c.y + rnd(-0.6, 0.7), c.z + rnd(-0.3, 0.3));
        mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        mesh.renderOrder = 4;
        mesh.traverse((o) => {
            o.raycast = () => {};
        });
        scene.add(mesh);
        const a = Math.random() * Math.PI * 2,
            sp = big ? rnd(2.5, 6.5) : rnd(3, 11);
        const life = big ? rnd(6.5, 8) : rnd(1.6, 2.6);
        iceChunks.push({
            mesh,
            big,
            r: sc,
            life,
            maxLife: life,
            grounded: false,
            mode: gameMode,
            baseScale: mesh.scale.clone(),
            vel: new THREE.Vector3(Math.cos(a) * sp, big ? rnd(3.5, 8) : rnd(2, 9), Math.sin(a) * sp),
            spin: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)),
        });
    };
    const nBig = 6 + Math.floor(Math.random() * 3);
    const firstSmall = iceChunks.length + nBig;
    for (let i = 0; i < nBig; i++) addChunk(true);
    for (let i = 0; i < 38; i++) addChunk(false);

    if (mine && currentLoadout && currentLoadout.utility === 'cooler' && coolerState.charges < COOLER.maxCharges) {
        const grp = { total: 0, arrived: 0, crushed: 0, done: false };
        for (let i = firstSmall; i < iceChunks.length && grp.total < 12; i++) {
            const ch = iceChunks[i];
            ch.absorb = { grp, delay: 0.35 + Math.random() * 0.4, t: 0, ht: 0 };
            ch.life = ch.maxLife = 3.5;
            grp.total++;
        }
    }

    while (iceChunks.length > 160) {
        const o = iceChunks.shift();
        scene.remove(o.mesh);
    }
}

const _iceTarget = new THREE.Vector3();
function iceAbsorbTarget() {
    const mdl = heldCoolerModel;
    if (isCoolerHeldNow() && mdl && mdl.parent && mdl.userData.cooler) {
        mdl.userData.cooler.getWorldPosition(_iceTarget);
        _iceTarget.y += 0.08;
        return _iceTarget;
    }
    _iceTarget.copy(camera.position);
    return _iceTarget;
}
let _iceCrunchAt = 0;
function playIceCrunchSound() {
    const now = performance.now();
    if (now - _iceCrunchAt < 55) return;
    _iceCrunchAt = now;
    const out = iceKillOutput();
    const ctx = gunAudio.ctx,
        t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'iceCrunch', 0.12, sfxDecay(0.25));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600 + Math.random() * 1800;
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(t);
}

function playCoolerRefillSound() {
    const out = iceKillOutput();
    const ctx = gunAudio.ctx,
        t = ctx.currentTime;
    for (const [f, d] of [
        [1760, 0],
        [2349, 0.07],
        [3520, 0.14],
    ]) {
        const o = ctx.createOscillator(),
            g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.linearRampToValueAtTime(0.28, t + d + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.5);
        o.connect(g);
        g.connect(out);
        o.start(t + d);
        o.stop(t + d + 0.55);
    }
}

function iceAbsorbArrive(c, crushed, tp) {
    const a = c.absorb;
    if (!a || a.counted) return;
    a.counted = true;
    if (crushed) a.grp.crushed++;
    if (crushed && tp) {
        for (let k = 0; k < 5; k++)
            fxSpawn(
                'spark',
                tp,
                new THREE.Vector3((Math.random() - 0.5) * 2.4, Math.random() * 2, (Math.random() - 0.5) * 2.4),
                0.3,
                0.045,
                0xdff8ff,
                { gravity: -6, drag: 2 }
            );
        playIceCrunchSound();
    }
    const g = a.grp;
    g.arrived++;
    if (!g.done && g.arrived >= g.total) {
        g.done = true;

        if (g.crushed >= 1 && coolerState.charges < COOLER.maxCharges && !pvp.isDown) {
            coolerState.charges = Math.min(COOLER.maxCharges, coolerState.charges + 1);
            coolerState.regen = 0;
            const tp2 = iceAbsorbTarget();
            fxSpawn('spark', tp2, new THREE.Vector3(), 0.3, 0.7, 0xffffff, { grow: 2.5, fade: 1 });
            for (let k = 0; k < 14; k++)
                fxSpawn(
                    'spark',
                    tp2,
                    new THREE.Vector3((Math.random() - 0.5) * 3.5, Math.random() * 3, (Math.random() - 0.5) * 3.5),
                    0.5,
                    0.05,
                    0xbff4ff,
                    { gravity: -5, drag: 1.5 }
                );
            playCoolerRefillSound();
            renderSlotBarIcons();
            if (isCoolerHeldNow()) updateAmmoUI();
        }
    }
}
const _iceRollAxis = new THREE.Vector3();
function updateIceChunks(delta) {
    if (!iceChunks.length) return;
    const dt = Math.min(delta, 0.05);
    for (let i = iceChunks.length - 1; i >= 0; i--) {
        const c = iceChunks[i];

        if (!(c.absorb && c.absorb.active)) c.life -= dt;
        if (c.life <= 0) {
            if (c.absorb) iceAbsorbArrive(c, false);
            scene.remove(c.mesh);
            iceChunks.splice(i, 1);
            continue;
        }
        c.mesh.visible = c.mode === gameMode;
        const m = c.mesh;
        if (c.absorb) c.absorb.t += dt;
        if (c.absorb && isCoolerHeldNow() && c.absorb.t >= c.absorb.delay) {
            c.grounded = false;
            c.absorb.active = true;
            c.absorb.ht += dt;
            const tp = iceAbsorbTarget();
            const toT = tp.clone().sub(m.position),
                dist = toT.length();
            if (dist < 0.28 || c.absorb.ht > 2.4) {
                iceAbsorbArrive(c, true, tp);
                scene.remove(m);
                iceChunks.splice(i, 1);
                continue;
            }
            const sp = 7 + c.absorb.ht * 22;
            c.vel.lerp(toT.multiplyScalar(sp / Math.max(dist, 1e-4)), Math.min(1, dt * 7));
            m.position.addScaledVector(c.vel, dt);
            m.rotation.x += c.spin.x * dt;
            m.rotation.y += c.spin.y * dt;
            m.scale.copy(c.baseScale).multiplyScalar(Math.max(0.25, Math.min(1, dist / 1.2)));
            if (Math.random() < 0.3)
                fxSpawn('spark', m.position, new THREE.Vector3(), 0.22, 0.04, 0xbff4ff, { drag: 2 });
            continue;
        }
        if (!c.grounded) {
            c.vel.y -= 20 * dt;
            m.position.addScaledVector(c.vel, dt);
            m.rotation.x += c.spin.x * dt;
            m.rotation.y += c.spin.y * dt;
            m.rotation.z += c.spin.z * dt;
        } else {
            m.position.x += c.vel.x * dt;
            m.position.z += c.vel.z * dt;
            const sp = Math.hypot(c.vel.x, c.vel.z);
            if (sp > 0.02) {
                _iceRollAxis.set(c.vel.z, 0, -c.vel.x).normalize();
                m.rotateOnWorldAxis(_iceRollAxis, (sp / Math.max(0.08, c.r)) * dt);
            }
            const k = Math.exp(-(c.big ? 1.6 : 4.5) * dt);
            c.vel.x *= k;
            c.vel.z *= k;
        }
        const gy = floorBaseAt(m.position.x, m.position.z) + c.r * 0.8;
        if (m.position.y < gy) {
            m.position.y = gy;
            if (c.vel.y < -1.5) {
                c.vel.y = -c.vel.y * (c.big ? 0.42 : 0.3);
                c.vel.x *= 0.82;
                c.vel.z *= 0.82;
                c.spin.multiplyScalar(0.7);
                if (c.big && Math.random() < 0.6) {
                    const wp = m.position.clone();
                    for (let n = 0; n < 4; n++)
                        fxSpawn(
                            'spark',
                            wp,
                            new THREE.Vector3(
                                (Math.random() - 0.5) * 5,
                                Math.random() * 3.5,
                                (Math.random() - 0.5) * 5
                            ),
                            0.4,
                            0.06,
                            0xdff8ff,
                            { gravity: -12, drag: 1.2 }
                        );
                }
            } else {
                c.vel.y = 0;
                c.grounded = true;
            }
        }

        const melt = Math.min(1, c.life / 1.0);
        m.scale.copy(c.baseScale).multiplyScalar(0.15 + 0.85 * melt);
    }
}
