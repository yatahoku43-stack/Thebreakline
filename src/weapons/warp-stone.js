const heldFlashModel = buildFlashbangModel();

const WARP_IFRAME_MS = 300; // ワープ着地後の無敵時間
let warpIframeUntil = 0;
const WARP = {
    throwSpeed: 24.0,
    throwUp: 2.2,
    gravityScale: 0.4,
    cooldown: 30,
    maxLife: 7,
    trailHold: 2.5,
    trailStep: 0.012,
    ghostStep: 0.06,
    noiseSec: 2.0,
    equipDuration: 0.25,
};

let _warpStoneGeo = null;
function getWarpStoneGeo() {
    if (_warpStoneGeo) return _warpStoneGeo;
    const g = new THREE.IcosahedronGeometry(0.2, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
            y = pos.getY(i),
            z = pos.getZ(i);
        const h = Math.sin(x * 37.1 + y * 17.3 + z * 29.7) * 43758.5453;
        const k = 0.86 + (h - Math.floor(h)) * 0.3;
        pos.setXYZ(i, x * k * 1.05, y * k * 0.95, z * k);
    }
    g.computeVertexNormals();
    _warpStoneGeo = g;
    return g;
}
let _warpGlowTex = null;
function getWarpGlowTex() {
    if (_warpGlowTex) return _warpGlowTex;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    fillAdditiveCanvasBlack(g, 64, 64);
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,140,255,1)');
    grd.addColorStop(0.35, 'rgba(230,60,255,0.55)');
    grd.addColorStop(1, 'rgba(160,0,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    _warpGlowTex = new THREE.CanvasTexture(c);
    return _warpGlowTex;
}

function buildWarpStoneModel(flying) {
    const wrapper = new THREE.Group();
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
        color: 0x4a0c64,
        emissive: 0x2c0644,
        emissiveIntensity: flying ? 1.0 : 0.6,
        roughness: 0.16,
        metalness: 0.1,
        flatShading: true,
    });
    const stone = new THREE.Mesh(getWarpStoneGeo(), mat);
    stone.rotation.set(0.4, 0.7, 0.2);
    g.add(stone);

    const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: getWarpGlowTex(),
            color: 0xffffff,
            transparent: true,
            opacity: flying ? 0.95 : 0.6,
            depthWrite: false,
            fog: false,
            blending: THREE.AdditiveBlending,
        })
    );
    glow.scale.setScalar(flying ? 0.95 : 0.7);
    glow.raycast = () => {};
    g.add(glow);
    g.scale.setScalar(THROWABLE_SCALE);
    wrapper.add(g);
    wrapper.userData = {
        isThrowable: true,
        throwKind: 'warpstone',
        isHd: 'warpstone',
        body: g,
        rightHanded: true,
        ownViewRig: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        throwGroup: g,
        stone,
        glow,
    };
    return applyPlasticFinish(wrapper);
}
const heldWarpStoneModel = buildWarpStoneModel(false);
WEAPON_REGISTRY.warpstone = {
    key: 'warpstone',
    isRifle: false,
    buildModel: () => buildWarpStoneModel(false),
    scale: THROWABLE_SCALE,
    armStretch: THROWABLE_ARM_STRETCH,
    drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
    aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
};

function startWarpHum(p) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = 0.0001;
    out.connect(gunAudio.destination);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700;
    bp.Q.value = 1.4;
    bp.connect(out);
    const o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o1.frequency.setValueAtTime(98, now);
    o1.frequency.linearRampToValueAtTime(150, now + 3);
    const o2 = ctx.createOscillator();
    o2.type = 'square';
    o2.frequency.setValueAtTime(147.5, now);
    o2.frequency.linearRampToValueAtTime(226, now + 3);
    const o3 = ctx.createOscillator();
    o3.type = 'sine';
    o3.frequency.setValueAtTime(1320, now);
    o3.frequency.linearRampToValueAtTime(1980, now + 3);
    const g3 = ctx.createGain();
    g3.gain.value = 0.35;
    o1.connect(bp);
    o2.connect(bp);
    o3.connect(g3);
    g3.connect(out);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 7;
    const lg = ctx.createGain();
    lg.gain.value = 420;
    lfo.connect(lg);
    lg.connect(bp.frequency);
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 13;
    const lg2 = ctx.createGain();
    lg2.gain.value = 0.3;
    lfo2.connect(lg2);
    lg2.connect(g3.gain);
    [o1, o2, o3, lfo, lfo2].forEach((o) => o.start(now));
    return { out, oscs: [o1, o2, o3, lfo, lfo2], p };
}

function updateWarpHum(v) {
    const ctx = gunAudio.ctx;
    const d = v.p.pos.distanceTo(player.position);
    const vol = Math.max(0.05, Math.min(1, 1.35 - d / 50)) * 0.42;
    v.out.gain.setTargetAtTime(vol, ctx.currentTime, 0.05);
}

function stopWarpHum(v) {
    if (!v || v.stopped) return;
    v.stopped = true;
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    v.out.gain.cancelScheduledValues(now);
    v.out.gain.setTargetAtTime(0.0001, now, 0.04);
    v.oscs.forEach((o) => {
        try {
            o.stop(now + 0.25);
        } catch (e) {}
    });
}

function playWarpArriveSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.2, Math.min(1, 1.3 - d / 45));

    const o = ctx.createOscillator(),
        og = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(420, now);
    o.frequency.exponentialRampToValueAtTime(60, now + 0.35);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    og.gain.setValueAtTime(0.55 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    o.connect(lp);
    lp.connect(og);
    og.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + 0.42);
    const s = ctx.createOscillator(),
        sg = ctx.createGain();
    s.type = 'triangle';
    s.frequency.setValueAtTime(2400, now);
    s.frequency.exponentialRampToValueAtTime(3600, now + 0.25);
    sg.gain.setValueAtTime(0.18 * vol, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    s.connect(sg);
    sg.connect(gunAudio.destination);
    s.start(now);
    s.stop(now + 0.32);
}

function playWarpNoiseSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.1, Math.min(1, 1.2 - d / 35));
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'warpStatic', WARP.noiseSec, sfxFlat);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    for (let t = 0; t < WARP.noiseSec; t += 0.07)
        g.gain.setValueAtTime((Math.random() < 0.8 ? 0.32 : 0.04) * vol * (1 - (t / WARP.noiseSec) * 0.6), now + t);
    g.gain.setValueAtTime(0.0001, now + WARP.noiseSec);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
    src.stop(now + WARP.noiseSec + 0.05);
}

const warpTrails = [];
let _warpGhostMat = null;
function makeWarpTrail(p) {
    const MAX = 700;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX * 3), 3));
    geo.setDrawRange(0, 0);
    const mat = new THREE.PointsMaterial({
        map: getWarpGlowTex(),
        color: 0xff7bff,
        size: 0.62,
        sizeAttenuation: true,
        transparent: true,
        opacity: 1.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.raycast = () => {};
    scene.add(points);
    const tr = {
        p,
        points,
        geo,
        mat,
        n: 0,
        max: MAX,
        ghosts: [],
        sampleT: 0,
        ghostT: 0,
        fade: -1,
        mode: gameMode,
        hum: startWarpHum(p),
    };
    warpTrails.push(tr);
    return tr;
}

function warpTrailAddPoint(tr, v) {
    if (tr.n >= tr.max) return;
    tr.geo.attributes.position.setXYZ(tr.n, v.x, v.y, v.z);
    tr.n++;
    tr.geo.setDrawRange(0, tr.n);
    tr.geo.attributes.position.needsUpdate = true;
}

function updateWarpTrails(delta) {
    for (let i = warpTrails.length - 1; i >= 0; i--) {
        const tr = warpTrails[i];
        const flying = tr.fade < 0 && projectiles.includes(tr.p) && tr.mode === gameMode;
        if (flying) {
            updateWarpHum(tr.hum);
            tr.sampleT += delta;
            if (tr.sampleT >= WARP.trailStep) {
                tr.sampleT = 0;
                warpTrailAddPoint(tr, tr.p.pos);
            }
            tr.ghostT += delta;
            if (tr.ghostT >= WARP.ghostStep) {
                tr.ghostT = 0;
                if (!_warpGhostMat)
                    _warpGhostMat = new THREE.MeshBasicMaterial({
                        color: 0xc040ff,
                        transparent: true,
                        opacity: 0.5,
                        depthWrite: false,
                        blending: THREE.AdditiveBlending,
                    });
                const m = new THREE.Mesh(getWarpStoneGeo(), _warpGhostMat.clone());
                m.position.copy(tr.p.pos);
                m.quaternion.copy(tr.p.mesh.quaternion);
                m.scale.setScalar(THROWABLE_SCALE);
                m.raycast = () => {};
                scene.add(m);
                tr.ghosts.push({ m, life: 1.4 });
            }
        } else if (tr.fade < 0) {
            tr.fade = WARP.trailHold;
            stopWarpHum(tr.hum);
        }
        for (let k = tr.ghosts.length - 1; k >= 0; k--) {
            const gh = tr.ghosts[k];
            gh.life -= delta;
            if (gh.life <= 0) {
                scene.remove(gh.m);
                gh.m.material.dispose();
                tr.ghosts.splice(k, 1);
                continue;
            }
            gh.m.material.opacity = (0.55 * gh.life) / 1.4;
            gh.m.scale.setScalar(THROWABLE_SCALE * (0.6 + (0.4 * gh.life) / 1.4));
        }
        if (tr.fade >= 0) {
            tr.fade -= delta;
            tr.mat.opacity = Math.max(0, tr.fade / WARP.trailHold);
            if (tr.fade <= 0 || tr.mode !== gameMode) {
                stopWarpHum(tr.hum);
                tr.ghosts.forEach((gh) => {
                    scene.remove(gh.m);
                    gh.m.material.dispose();
                });
                scene.remove(tr.points);
                tr.geo.dispose();
                tr.mat.dispose();
                warpTrails.splice(i, 1);
            }
        }
    }
    updateWarpNoises(delta);
}

const warpNoises = [];
let _warpNoiseCanvas = null,
    _warpNoiseTex = null;
function getWarpNoiseTex() {
    if (_warpNoiseTex) return _warpNoiseTex;
    _warpNoiseCanvas = document.createElement('canvas');
    _warpNoiseCanvas.width = 48;
    _warpNoiseCanvas.height = 96;
    _warpNoiseTex = new THREE.CanvasTexture(_warpNoiseCanvas);
    _warpNoiseTex.magFilter = THREE.NearestFilter;
    _warpNoiseTex.minFilter = THREE.NearestFilter;
    return _warpNoiseTex;
}

function redrawWarpNoise() {
    const c = _warpNoiseCanvas,
        g = c.getContext('2d');
    const img = g.createImageData(c.width, c.height);
    for (let y = 0; y < c.height; y++) {
        const band = Math.random() < 0.12;
        for (let x = 0; x < c.width; x++) {
            const i = (y * c.width + x) * 4,
                v = Math.random();

            const cx = Math.abs(x / c.width - 0.5) * 2,
                cy = Math.abs(y / c.height - 0.5) * 2;
            const a = Math.min(1, 1.25 * Math.max(0, 1 - cx * cx * 0.9 - cy * cy * cy * 0.8));
            const purple = v < 0.55;
            img.data[i] = band ? 255 : purple ? 170 + v * 80 : 230 * v;
            img.data[i + 1] = band ? 210 : purple ? 20 + v * 40 : 230 * v;
            img.data[i + 2] = band ? 255 : purple ? 230 + v * 25 : 255 * v;
            img.data[i + 3] = Math.floor(255 * a * (band ? 1 : 0.35 + v * 0.65));
        }
    }
    g.putImageData(img, 0, 0);
    _warpNoiseTex.needsUpdate = true;
}

function spawnWarpNoise(feet) {
    const mat = new THREE.MeshBasicMaterial({
        map: getWarpNoiseTex(),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.0), mat);
    m.position.set(feet.x, feet.y + 1.0, feet.z);
    m.raycast = () => {};
    scene.add(m);

    const bars = [];
    for (let i = 0; i < 5; i++) {
        const b = new THREE.Mesh(
            new THREE.PlaneGeometry(1.4, 0.05 + Math.random() * 0.08),
            new THREE.MeshBasicMaterial({
                color: i % 2 ? 0xffffff : 0xd040ff,
                transparent: true,
                opacity: 0.8,
                depthWrite: false,
                side: THREE.DoubleSide,
                blending: THREE.AdditiveBlending,
            })
        );
        b.raycast = () => {};
        m.add(b);
        bars.push(b);
    }
    warpNoises.push({ m, bars, life: WARP.noiseSec, mode: gameMode, base: m.position.clone() });
    playWarpNoiseSound(feet);
}
let warpNoiseRedrawT = 0;
function updateWarpNoises(delta) {
    if (!warpNoises.length) return;
    warpNoiseRedrawT -= delta;
    if (warpNoiseRedrawT <= 0) {
        warpNoiseRedrawT = 1 / 30;
        redrawWarpNoise();
    }
    const cam = camera.getWorldPosition(new THREE.Vector3());
    for (let i = warpNoises.length - 1; i >= 0; i--) {
        const n = warpNoises[i];
        n.life -= delta;
        if (n.life <= 0 || n.mode !== gameMode) {
            n.bars.forEach((b) => {
                b.geometry.dispose();
                b.material.dispose();
            });
            scene.remove(n.m);
            n.m.geometry.dispose();
            n.m.material.dispose();
            warpNoises.splice(i, 1);
            continue;
        }

        n.m.rotation.set(0, Math.atan2(cam.x - n.base.x, cam.z - n.base.z), 0);
        n.m.position.set(n.base.x + (Math.random() - 0.5) * 0.08, n.base.y, n.base.z);
        const fade = Math.min(1, n.life / 0.35);
        n.m.material.opacity = (0.75 + Math.random() * 0.25) * fade;
        n.m.scale.set(1 + (Math.random() - 0.5) * 0.12, 1, 1);
        for (const b of n.bars) {
            b.visible = Math.random() < 0.7;
            b.position.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 1.9, 0.01);
            b.material.opacity = 0.8 * fade;
        }
    }
}

function spawnWarpArriveFx(feet) {
    const c = new THREE.Vector3(feet.x, feet.y + 1.0, feet.z);
    for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2,
            s = 2 + Math.random() * 4;
        fxSpawn(
            'spark',
            c,
            new THREE.Vector3(Math.cos(a) * s, (Math.random() - 0.3) * 5, Math.sin(a) * s),
            0.5 + Math.random() * 0.3,
            0.07,
            i % 3 ? 0xe060ff : 0xffffff,
            { drag: 2.5 }
        );
    }
    fxSpawn('ring', new THREE.Vector3(feet.x, feet.y + 0.05, feet.z), new THREE.Vector3(), 0.45, 0.8, 0xd050ff, {
        grow: 3.5,
        fade: 0.9,
    });
    spawnSoftGlowFlash(c, 0xd050ff, 2.8, 260);
    playWarpArriveSound(c);
}

function warpLandingFeet(p, tr) {
    const tryAt = (x, y, z) => {
        const gy = groundHeightAt(x, z, y + 0.25);
        if (y - gy > 3.5) return { x, y: gy, z, drop: true };
        return resolveCollision(x, z, gy) ? null : { x, y: gy, z };
    };
    let r = tryAt(p.pos.x, p.pos.y - PROJ_RADIUS, p.pos.z);
    if (r && !resolveCollision(r.x, r.z, r.y)) return r;
    if (tr) {
        const a = tr.geo.attributes.position;
        for (let k = tr.n - 1; k >= 0; k--) {
            r = tryAt(a.getX(k), a.getY(k) - PROJ_RADIUS, a.getZ(k));
            if (r && !resolveCollision(r.x, r.z, r.y)) return r;
        }
    }
    return null;
}

function warpOwnerArrive(p) {
    const tr = warpTrails.find((t) => t.p === p);
    const feet = warpLandingFeet(p, tr);
    if (!feet || pvp.isDown || p.mode !== gameMode) return;
    const from = player.position.clone();
    player.position.set(feet.x, feet.y, feet.z);
    warpIframeUntil = Date.now() + WARP_IFRAME_MS;
    state.velocityY = 0;
    state.sliding = false;
    state.onGround = false;
    if (typeof rpgBlast !== 'undefined') {
        rpgBlast.active = false;
        rpgBlast.vel.set(0, 0, 0);
    }
    spawnWarpNoise(from);
    spawnWarpArriveFx(player.position);
    broadcastEvent('detonate', 'warpstone', {
        px: +feet.x.toFixed(2),
        py: +feet.y.toFixed(2),
        pz: +feet.z.toFixed(2),
        fx: +from.x.toFixed(2),
        fy: +from.y.toFixed(2),
        fz: +from.z.toFixed(2),
    });
}

function handleRemoteWarpArrive(data) {
    const to = new THREE.Vector3(+data.px || 0, +data.py || 0, +data.pz || 0);
    if (typeof data.fx === 'number') spawnWarpNoise(new THREE.Vector3(data.fx, data.fy, data.fz));
    spawnWarpArriveFx(to);
    const entry = remotePlayers[data.from];
    if (entry) entry.snapTo = to;
}
const heldSatchelModel = buildSatchelModel();
const heldSatchelDetonatorModel = buildSatchelDetonatorModel();
function isThrowableModel(m) {
    return !!(m && m.userData && m.userData.isThrowable);
}
