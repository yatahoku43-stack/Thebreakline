const glReload = { active: false, t: 0 };
function isGlHeldNow() {
    return isHolding('launcher');
}

function glSpeedMult() {
    return isGlHeldNow() && state.onGround ? GL.moveSpeedMul : 1.0;
}

function playGlShotSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.2, Math.min(1, 1.2 - d / 45));
    const osc = ctx.createOscillator(),
        og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.18);
    og.gain.setValueAtTime(0.9 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(og);
    og.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.26);
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'glPop', 0.2, sfxDecay(0.25));
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.8 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    src.connect(lp);
    lp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
    gunAudio.playMechanicalSnap(false);
}

function buildGlShellModel() {
    const mats = heldGlModel.userData.roundMats;
    const r = buildGlRoundModel(mats);
    r.children.slice(0, 2).forEach((m) => {
        m.visible = false;
    });
    r.children[r.children.length - 1].visible = false;
    const g = new THREE.Group();
    r.position.z = -0.075;
    r.scale.setScalar(1.4);
    g.add(r);
    return g;
}
function computeGlLaunch() {
    const fwd = new THREE.Vector3(
        Math.sin(state.yaw) * Math.cos(state.pitch),
        Math.sin(state.pitch),
        Math.cos(state.yaw) * Math.cos(state.pitch)
    );
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT - 0.1, 0));
    let pos = eye.clone().addScaledVector(fwd, 0.8);
    raycaster.set(eye, fwd);
    const wallHits = raycaster.intersectObjects(collidableMeshes, false);
    if (wallHits.length > 0 && wallHits[0].distance < 0.8)
        pos = eye.clone().addScaledVector(fwd, Math.max(0.05, wallHits[0].distance - 0.15));
    return { pos, vel: fwd.multiplyScalar(GL.shellSpeed) };
}

function runGlFireAnimation(gd) {
    const g = gd.gun;
    const token = (g.fireAnimToken || 0) + 1;
    g.fireAnimToken = token;
    const start = performance.now();
    const fromA = g.cylAngle,
        toA = (g.cur * Math.PI * 2) / GL_CHAMBERS;
    let dA = toA - fromA;
    dA = Math.atan2(Math.sin(dA), Math.cos(dA));
    function step(now) {
        if (g.fireAnimToken !== token) return;
        const p = Math.min(1, (now - start) / 260);
        g.kick = p < 0.15 ? (p / 0.15) * 0.16 : Math.max(0, 1 - (p - 0.15) / 0.6) * 0.16;

        const q = Math.max(0, Math.min(1, (p - 0.35) / 0.5));
        g.cylAngle = fromA + dA * (q * q * (3 - 2 * q));
        applyGlTransforms(gd);
        if (p < 1) requestAnimationFrame(step);
        else {
            g.kick = 0;
            g.cylAngle = toA;
            applyGlTransforms(gd);
        }
    }
    requestAnimationFrame(step);
}

function glAdvanceAfterShot(g) {
    g.chambers[g.cur] = false;
    for (let k = 1; k <= GL_CHAMBERS; k++) {
        const i = (g.cur + k) % GL_CHAMBERS;
        if (g.chambers[i]) {
            g.cur = i;
            return;
        }
    }
    g.cur = (g.cur + 1) % GL_CHAMBERS;
}
function tryFireGl() {
    const gd = heldGlModel.userData;
    const g = gd.gun;
    if (glReload.active) return;
    const nowSec = performance.now() / 1000;
    if (nowSec - g.lastFireTime < GL.fireCooldown) return;
    if (g.magAmmo <= 0 || !g.chambers[g.cur]) {
        if (nowSec - g.lastFireTime > 0.3) {
            gunAudio.playDryClick();
            g.lastFireTime = nowSec;
        }
        triggerGlReload();
        return;
    }
    g.lastFireTime = nowSec;
    g.magAmmo--;
    glAdvanceAfterShot(g);
    const start = computeGlLaunch();
    spawnProjectile('launcher', start.pos, start.vel, localPlayerId, true);
    broadcastFireEvent('launcher', {
        px: +start.pos.x.toFixed(3),
        py: +start.pos.y.toFixed(3),
        pz: +start.pos.z.toFixed(3),
        vx: +start.vel.x.toFixed(3),
        vy: +start.vel.y.toFixed(3),
        vz: +start.vel.z.toFixed(3),
        c: g.cur,
    });
    playGlShotSound(null);
    triggerMuzzleFlashFX(gd);
    runGlFireAnimation(gd);
    crosshairKick = 14;
    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.035;
        fpRecoilOffset.z += 0.09;
        fpRecoilPitch -= 0.1;
    }
    updateAmmoUI();
}

function updateGlShell(p, stepResult) {
    if (p.vel.lengthSq() > 1e-4) p.mesh.lookAt(p.pos.clone().add(p.vel));
    if (Math.random() < 0.5)
        fxSpawn('smoke', p.pos, p.vel.clone().multiplyScalar(-0.03), 0.4 + Math.random() * 0.2, 0.08, 0xcfcac2, {
            grow: 1.8,
            drag: 2,
            fade: 0.5,
        });
    const from = p.prevPos || p.pos.clone();
    const seg = p.pos.clone().sub(from);
    const len = seg.length();
    let best = null;
    if (len > 1e-4) {
        const dir = seg.clone().divideScalar(len);
        raycaster.set(from, dir);
        raycaster.far = len;
        const hits = raycaster.intersectObjects(collidableMeshes, false);
        raycaster.far = Infinity;
        if (hits.length > 0)
            best = { d: hits[0].distance, pos: hits[0].point.clone().addScaledVector(dir, -0.1), direct: null };
        if (p.isLocalOwner) {
            const hit = findRpgDirectHit(from, p.pos);
            if (hit && (!best || hit.d < best.d)) best = hit;
        }
    }
    p.prevPos = p.pos.clone();
    if (best) return { pos: best.pos, direct: best.direct };
    if (stepResult.collided || p.life > GL.shellMaxLife) return { pos: p.pos.clone(), direct: null };
    return null;
}

function explodeGl(pos, ownerId, isLocalOwner, direct) {
    explodeGrenade(pos, ownerId, false, true);
    if (!isLocalOwner) return;
    if (direct) {
        const D = GL.directDamage;
        if (direct.dummy) applyDirectDamageToDummy(direct.dummy, D, direct.pos, 'launcher');
        else if (direct.remoteId) {
            spawnDamagePopup(
                direct.pos,
                D,
                false,
                damagePopupStackKey('launcher', remotePopupTargetKey(direct.remoteId))
            );
            if (onlineEnabled && fbDb && currentRoomId) {
                fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(direct.remoteId))
                    .push()
                    .set({ from: localPlayerId, part: 'body', weaponKind: 'launcher', amount: D, ts: Date.now() });
            }
        }
    }
    applyAreaDamage(pos, GL.splashRadius, GL.splashDamage, GL.splashMin, 0, 'launcher', ownerId, true, {
        dummy: direct ? direct.dummy || null : null,
        remoteId: direct ? direct.remoteId || null : null,
        noSelf: true,
    });

    applyBlastKnockback(pos, BLAST_KNOCKBACK.launcher);
}

const GL_LOAD_START = 2.3,
    GL_LOAD_STEP = 0.38;
const GL_RELOAD_T = {
    tiltIn: 0.35,
    latch: 0.4,
    openStart: 0.42,
    openEnd: 0.62,
    clipTake: 0.95,
    clipSeat: 1.45,
    extractStart: 1.5,
    extractEnd: 1.78,
    clipStow: 1.88,

    roundTake: 0.06,
    roundSeat: 0.28,
    rotStart: 0.29,
    rotEnd: 0.37,
    closeStart: 4.62,
    closeEnd: 4.78,
    tiltOut: 4.86,
    holdIn0: 0.18,
    holdIn1: 0.45,
    holdOut0: 4.7,
    holdOut1: 4.86,
    mainIn: 0.22,
    mainOut: 4.86,
};
const GL_EXTRACT = 0.16;

const GL_RELOAD_FP_RIG = { x: 0.0, y: 0.0, z: 0.0, yaw: 0.55, roll: 0.0 };
const GL_RELOAD_TILT = { pitch: 0.15, yaw: 1.2, roll: 0.0 };

const GL_RELOAD_MAIN_POSE = [-1.984, 0.313, 1.294, 1.043, 0.502, 0.114];
const GL_RELOAD_POSES = {
    grip: [
        GL_AIM_POSE_CONFIG.offShoulderAngle,
        GL_AIM_POSE_CONFIG.offShoulderYaw,
        GL_AIM_POSE_CONFIG.offElbowAngle,
        GL_AIM_POSE_CONFIG.offElbowYaw,
        GL_AIM_POSE_CONFIG.offWristAngle,
        GL_AIM_POSE_CONFIG.offWristYaw,
    ],
    latch: [-2.105, -0.319, 1.108, -1.9, 1, 0.576],
    pouch: [-1.902, -1.2, 2.462, -0.025, 0.974, 0.925],
    pouch_up: [-2.582, -0.716, 2.5, -0.349, 0.998, 0.873],
    clip_align: [-2.102, -1.041, 1.832, -1.9, 0.653, 0.993],
    clip_on: [-1.84, -0.601, 1.651, -1.895, 0.529, 0.897],
    clip_out: [-2.186, -1.184, 1.811, -1.884, 0.786, 0.673],
    round_align: [-2.152, -0.96, 1.746, -1.9, 0.232, 0.845],
    round_in: [-1.989, -0.487, 1.506, -1.844, 0.345, 0.974],
    cyl_a: [-1.798, -0.032, 0.756, -1.813, 0.527, 0.88],
    cyl_b: [-1.762, -0.026, 0.706, -1.758, 0.988, 0.911],
    barrel_under: [-1.556, -0.863, 1.94, -1.6, 0.325, 0.747],
    barrel_up: [-1.669, -0.826, 1.902, -1.862, 0.14, 0.564],
};

function glLoadKeys(s) {
    return [
        [s + 0.0, 'pouch'],
        [s + 0.07, 'pouch'],
        [s + 0.16, 'pouch_up'],
        [s + 0.24, 'round_align'],
        [s + 0.28, 'round_in'],
        [s + 0.3, 'cyl_a'],
        [s + 0.37, 'cyl_b'],
    ];
}
const GL_RELOAD_KEYS = (() => {
    const k = [
        [0.0, 'grip'],
        [0.32, 'latch'],
        [0.44, 'latch'],
        [0.66, 'pouch_up'],
        [0.86, 'pouch'],
        [1.0, 'pouch'],
        [1.18, 'pouch_up'],
        [1.32, 'clip_align'],
        [1.45, 'clip_on'],
        [1.5, 'clip_on'],
        [1.78, 'clip_out'],
        [1.98, 'pouch_up'],
        [2.22, 'pouch'],
    ];
    for (let i = 0; i < GL_CHAMBERS; i++) k.push(...glLoadKeys(GL_LOAD_START + i * GL_LOAD_STEP));
    k.push([4.6, 'barrel_under'], [4.78, 'barrel_up'], [5.0, 'grip']);
    return k;
})();
function glReloadHandPose(t) {
    const K = GL_RELOAD_KEYS;
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1][0]) i++;
    const [t0, a] = K[i],
        [t1, b] = K[i + 1];
    const u = Math.max(0, Math.min(1, (t - t0) / Math.max(1e-6, t1 - t0)));
    const e = u * u * (3 - 2 * u);
    const A = GL_RELOAD_POSES[a] || GL_RELOAD_POSES.grip,
        B = GL_RELOAD_POSES[b] || GL_RELOAD_POSES.grip;
    return A.map((x, k) => x + (B[k] - x) * e);
}
function glReloadStateOf(mesh) {
    if (mesh === player) return glReload.active && isGlHeldNow() ? glReload : null;
    const entry = findRemoteEntryByMesh(mesh);
    return entry && entry.glReload && entry.glReload.active && entry.weaponKey === 'launcher' ? entry.glReload : null;
}
function triggerGlReload() {
    if (!isGlHeldNow() || glReload.active) return;
    if (equipAnim.state !== 'idle' || pvp.isDown) return;
    const g = heldGlModel.userData.gun;
    if (g.magAmmo >= g.maxAmmo) return;
    if (g.reserve <= 0 && !duel.active) {
        g.reserve = GL.reserve;
        updateAmmoUI();
    }
    if (g.reserve <= 0 && g.magAmmo <= 0) {
        gunAudio.playDryClick();
        return;
    }
    beginGlReloadState(glReload, heldGlModel.userData, true);
    broadcastReloadEvent('launcher', false);
}

function beginGlReloadState(st, gd, isLocal) {
    cleanupGlReloadProps(st);
    const g = gd.gun;
    st.active = true;
    st.t = 0;
    st.opened = false;
    st.clipOn = false;
    st.extracted = false;
    st.stowed = false;
    st.closed = false;
    st.startCur = g.cur;
    st.kept = g.chambers.slice();
    st.skipClip = !st.kept.some(Boolean);
    st.loadCount = isLocal ? Math.min(GL_CHAMBERS, g.reserve + g.magAmmo) : GL_CHAMBERS;
    st.loaded = 0;
    st.handRound = null;
    st.handClip = null;
    g.reloading = true;
}
function cleanupGlReloadProps(st) {
    for (const k of ['handRound', 'handClip']) {
        if (st[k]) {
            if (st[k].parent) st[k].parent.remove(st[k]);
            st[k] = null;
        }
    }
}
const _glQ = new THREE.Quaternion(),
    _glV = new THREE.Vector3(),
    _glP = new THREE.Vector3(),
    _glAxis = new THREE.Vector3();

function poseGlHandRound(mesh) {
    const gd = mesh.userData.heldGun && mesh.userData.heldGun.userData;
    const st = glReloadStateOf(mesh);
    if (!st || !gd || !gd.cylGroup) return;
    if (st.handRound) {
        mesh.updateMatrixWorld(true);
        gd.cylGroup.getWorldQuaternion(_glQ);
        mesh.userData.gunAttachPoints[HAND_IDX_RIGHT].getWorldPosition(_glP);
        _glAxis.set(0, 0, 1).applyQuaternion(_glQ);
        st.handRound.position.copy(_glP).addScaledVector(_glAxis, 0.012 * GL_SCALE);
        st.handRound.quaternion.copy(_glQ);
        st.handRound.scale.setScalar(GL_SCALE);
        st.handRound.visible = mesh.visible !== false;
    }
}

const GL_SKIP_FROM = 0.66,
    GL_SKIP_TO = 1.98;
function glEffT(st) {
    return st.skipClip && st.t >= GL_SKIP_FROM ? st.t + (GL_SKIP_TO - GL_SKIP_FROM) : st.t;
}
function glEase(u) {
    u = Math.max(0, Math.min(1, u));
    return u * u * (3 - 2 * u);
}
function glTiltAt(t) {
    const T = GL_RELOAD_T;
    const k =
        t < T.tiltIn
            ? glEase(t / T.tiltIn)
            : t < T.tiltOut
              ? 1
              : 1 - glEase((t - T.tiltOut) / (GL.reloadDuration - T.tiltOut));
    return k;
}

function glMainAt(t) {
    const T = GL_RELOAD_T;
    if (t < T.mainIn) return glEase(t / T.mainIn);
    if (t < T.mainOut) return 1;
    return 1 - glEase((t - T.mainOut) / (GL.reloadDuration - T.mainOut));
}

function glHoldAt(t) {
    const T = GL_RELOAD_T;
    if (t < T.holdIn0) return 0;
    if (t < T.holdIn1) return glEase((t - T.holdIn0) / (T.holdIn1 - T.holdIn0));
    if (t < T.holdOut0) return 1;
    return 1 - glEase((t - T.holdOut0) / (T.holdOut1 - T.holdOut0));
}
function stepGlReload(st, mesh, gd, delta, isLocal) {
    st.t += delta;
    const t = glEffT(st),
        T = GL_RELOAD_T,
        g = gd.gun;
    const k = glTiltAt(t);
    gd.tiltGroup.rotation.set(GL_RELOAD_TILT.pitch * k, GL_RELOAD_TILT.yaw * k, GL_RELOAD_TILT.roll * k, 'YXZ');
    g.frontHold = glHoldAt(t);

    if (t < T.openStart) g.breakOpen = 0;
    else if (t < T.closeStart) g.breakOpen = glEase((t - T.openStart) / (T.openEnd - T.openStart));
    else g.breakOpen = 1 - glEase((t - T.closeStart) / (T.closeEnd - T.closeStart));
    if (!st.opened && t >= T.openStart) {
        st.opened = true;
        if (isLocal) gunAudio.playMechanicalSnap(false);
    }
    if (!st.closed && t >= T.closeEnd) {
        st.closed = true;
        if (isLocal) gunAudio.playMechanicalSnap(true);
    }

    const clip = gd.moonClip,
        cylLen = GL_GEO.cylFront - GL_GEO.cylBack;
    if (!st.skipClip && t >= T.clipTake && t < T.clipSeat && !st.clipOn) {
        clip.visible = false;
        if (!st.handClip) {
            st.handClip = buildGlMoonClip(gd.clipMat);
            scene.add(st.handClip);
        }
        mesh.updateMatrixWorld(true);
        gd.cylGroup.getWorldQuaternion(_glQ);
        mesh.userData.gunAttachPoints[HAND_IDX_RIGHT].getWorldPosition(_glP);
        _glAxis.set(0, 0, 1).applyQuaternion(_glQ);
        st.handClip.position.copy(_glP).addScaledVector(_glAxis, 0.045 * GL_SCALE);
        st.handClip.quaternion.copy(_glQ);
        st.handClip.scale.setScalar(GL_SCALE);
        st.handClip.visible = mesh.visible !== false;
    }
    if (!st.skipClip && !st.clipOn && t >= T.clipSeat) {
        st.clipOn = true;
        if (st.handClip) {
            if (st.handClip.parent) st.handClip.parent.remove(st.handClip);
            st.handClip = null;
        }
        clip.visible = true;
        clip.position.set(0, 0, -cylLen / 2 - 0.008);
        if (isLocal) gunAudio.playMechanicalSnap(true);
    }

    let ex = 0;
    if (t >= T.extractStart) ex = glEase((t - T.extractStart) / (T.extractEnd - T.extractStart));
    if (st.clipOn && !st.extracted) {
        clip.position.z = -cylLen / 2 - 0.008 - ex * GL_EXTRACT;
        for (let i = 0; i < GL_CHAMBERS; i++) {
            gd.rounds[i].position.z = gd.rounds[i].userData.seatZ - (st.kept[i] ? ex * GL_EXTRACT : 0);
        }
    }
    if (!st.skipClip && !st.extracted && t >= T.extractEnd) {
        st.extracted = true;
        const grp = new THREE.Group();
        gd.cylGroup.updateMatrixWorld(true);
        gd.cylGroup.matrixWorld.decompose(grp.position, grp.quaternion, grp.scale);
        const c2 = buildGlMoonClip(gd.clipMat);
        c2.position.copy(clip.position);
        grp.add(c2);
        for (let i = 0; i < GL_CHAMBERS; i++) {
            if (!st.kept[i]) continue;
            const r = buildGlRoundModel(gd.roundMats);
            r.position.copy(gd.rounds[i].position);
            grp.add(r);
            g.chambers[i] = false;
            gd.rounds[i].position.z = gd.rounds[i].userData.seatZ;
        }
        clip.visible = false;
        scene.add(grp);
        mesh.userData.gunAttachPoints[HAND_IDX_RIGHT].attach(grp);
        st.handClip = grp;
        if (isLocal) {
            g.reserve += g.magAmmo;
            g.magAmmo = 0;
            updateAmmoUI();
        }
    }
    if (st.extracted && !st.stowed && t >= T.clipStow) {
        st.stowed = true;
        if (st.handClip) {
            if (st.handClip.parent) st.handClip.parent.remove(st.handClip);
            st.handClip = null;
        }
    }

    const li = Math.floor((t - GL_LOAD_START) / GL_LOAD_STEP);
    if (t >= GL_LOAD_START && li < GL_CHAMBERS) {
        const lt = t - GL_LOAD_START - li * GL_LOAD_STEP;
        const willLoad = li < st.loadCount;
        if (willLoad && li >= st.loaded && lt >= T.roundTake && lt < T.roundSeat && !st.handRound) {
            st.handRound = buildGlRoundModel(gd.roundMats);
            scene.add(st.handRound);
        }
        if (willLoad && li >= st.loaded && lt >= T.roundSeat) {
            if (st.handRound) {
                if (st.handRound.parent) st.handRound.parent.remove(st.handRound);
                st.handRound = null;
            }
            const ci = (st.startCur + li) % GL_CHAMBERS;
            g.chambers[ci] = true;
            st.loaded = li + 1;
            if (isLocal) {
                g.reserve = Math.max(0, g.reserve - 1);
                g.magAmmo = Math.min(g.maxAmmo, g.magAmmo + 1);
                gunAudio.playMechanicalSnap(true);
                updateAmmoUI();
            }
        }

        const baseA = ((st.startCur + li) * Math.PI * 2) / GL_CHAMBERS;
        const r = glEase((lt - T.rotStart) / (T.rotEnd - T.rotStart));
        g.cylAngle = baseA + ((Math.PI * 2) / GL_CHAMBERS) * r;
    } else if (t >= GL_LOAD_START + GL_CHAMBERS * GL_LOAD_STEP) {
        const target = (st.startCur * Math.PI * 2) / GL_CHAMBERS + Math.PI * 2;
        g.cylAngle = target;
    }
    applyGlTransforms(gd);
    if (t >= GL.reloadDuration) finishGlReload(st, gd);
}
function finishGlReload(st, gd) {
    st.active = false;
    cleanupGlReloadProps(st);
    if (!gd) return;
    const g = gd.gun;
    g.reloading = false;
    g.breakOpen = 0;
    g.frontHold = 0;
    g.cur = st.startCur === undefined ? g.cur : st.startCur;
    g.cylAngle = (g.cur * Math.PI * 2) / GL_CHAMBERS;
    gd.moonClip.visible = false;
    for (const r of gd.rounds) r.position.z = r.userData.seatZ;
    gd.tiltGroup.rotation.set(0, 0, 0);
    applyGlTransforms(gd);
}

function cancelGlReload() {
    if (!glReload.active) return;
    const gd = heldGlModel.userData,
        g = gd.gun;

    for (let k = 0; k < GL_CHAMBERS; k++) {
        const i = (glReload.startCur + k) % GL_CHAMBERS;
        if (g.chambers[i]) {
            glReload.startCur = i;
            break;
        }
    }
    finishGlReload(glReload, gd);
    updateAmmoUI();
}
function updateGl(delta) {
    if (!glReload.active) {
        if (isGlHeldNow() && !pvp.isDown) {
            const g = heldGlModel.userData.gun;
            if (
                g.magAmmo <= 0 &&
                (g.reserve > 0 || !duel.active) &&
                performance.now() / 1000 - g.lastFireTime > GL.fireCooldown
            )
                triggerGlReload();
        }
        return;
    }
    if (!isGlHeldNow() || pvp.isDown) {
        cancelGlReload();
        return;
    }
    stepGlReload(glReload, player, heldGlModel.userData, delta, true);
    if (!glReload.active) updateAmmoUI();
}

function roundRefillGl(gd) {
    if (gd === heldGlModel.userData && glReload.active) cancelGlReload();
    const g = gd.gun;
    g.magAmmo = GL.magSize;
    g.reserve = GL.reserve;
    g.chambers = Array(GL_CHAMBERS).fill(true);
    g.cur = 0;
    g.cylAngle = 0;
    g.breakOpen = 0;
    g.frontHold = 0;
    g.reloading = false;
    applyGlTransforms(gd);
}

function startRemoteGlReload(entry, gd) {
    if (!entry.glReload) entry.glReload = { active: false, t: 0 };
    if (gd) beginGlReloadState(entry.glReload, gd, false);
}
function updateRemoteGlReloads(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        const st = entry && entry.glReload;
        if (!st || !st.active) continue;
        const model = entry.weaponModel;
        if (entry.weaponKey !== 'launcher' || !model || !model.userData.isGrenadeLauncher) {
            st.active = false;
            cleanupGlReloadProps(st);
            continue;
        }
        stepGlReload(st, entry.mesh, model.userData, delta, false);
    }
}
