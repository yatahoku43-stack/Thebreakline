function newDaggerAnim() {
    return { h: [-1, -1], vis: [true, true], rel: -1 };
}
function resetDaggerAnim(a) {
    a.h[0] = a.h[1] = -1;
    a.vis[0] = a.vis[1] = true;
    a.rel = -1;
}
const daggerState = {
    anim: newDaggerAnim(),
    queue: [],
    t: 0,
    reloadWait: -1,
};
function resetDaggerLocalState() {
    resetDaggerAnim(daggerState.anim);
    daggerState.queue.length = 0;
    daggerState.t = 0;
    daggerState.reloadWait = -1;
    heldDaggerModel.userData.gun.reloading = false;
    syncDaggerLocalVisibility();
}
function isDaggerHeldNow() {
    return isHolding('dagger');
}
function daggerSpeedMult() {
    return isDaggerHeldNow() ? DAGGER.moveSpeedMul : 1.0;
}

function syncDaggerLocalVisibility() {
    const g = heldDaggerModel.userData.gun;
    const a = daggerState.anim;
    if (a.rel >= 0 && a.rel < DAGGER.reloadReveal) return;
    const mainIdx = weaponHandIndex(heldDaggerModel);
    a.vis[mainIdx] = g.magAmmo >= 1;
    a.vis[1 - mainIdx] = g.magAmmo >= 2;
}

const DAGGER_THROW_KEYS = [
    [0.0, 0, 0, 0, 0],
    [0.07, -0.1, 0.12, -0.42, 0.55],
    [0.13, 0.1, 0.1, 0.2, -0.55],
    [0.32, 0, 0, 0, 0],
];
function sampleDaggerThrow(t) {
    const K = DAGGER_THROW_KEYS;
    if (t < 0 || t >= K[K.length - 1][0]) return null;
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const a = K[i],
        b = K[i + 1];
    let u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
    u = u * u * (3 - 2 * u);
    return [1, 2, 3, 4].map((k) => a[k] + (b[k] - a[k]) * u);
}

function sampleDaggerReload(t) {
    if (t < 0 || t >= DAGGER.reloadDuration) return 0;
    return Math.sin((Math.PI * t) / DAGGER.reloadDuration);
}
function daggerAnimOf(mesh) {
    if (mesh === player) return daggerState.anim;
    const entry = findRemoteEntryByMesh(mesh);
    return entry ? entry.daggerAnim : null;
}

function posInSmoke(pos) {
    for (const z of smokeZones) {
        if (z.mode !== gameMode || z.age < SMOKE.growTime * 0.4) continue;
        const dx = pos.x - z.pos.x,
            dz = pos.z - z.pos.z,
            dy = pos.y + 1.2 - z.pos.y;
        if (dx * dx + dz * dz + dy * dy * 0.4 < z.radius * z.radius * 0.62) return true;
    }
    return false;
}
function localReactKind() {
    if (pvp.isDown) return 0;
    if (flashBlind.hold > 0.15) return 1;
    if (typeof player !== 'undefined' && player && posInSmoke(player.position)) return 2;
    return 0;
}
function botReactKind(bot) {
    if (bot.down) return 0;
    if (bot.blindLeft > 0.1) return 1;
    return posInSmoke(bot.pos) ? 2 : 0;
}
function reactKindOf(mesh) {
    if (mesh === player) return localReactKind();
    const entry = findRemoteEntryByMesh(mesh);
    return entry ? entry.reactKind | 0 : 0;
}
function unposeReactArms(mesh) {
    const d = mesh.userData,
        o = d.reactArmOfs;
    if (!o) return;
    for (let i = 0; i < 2; i++) {
        const v = o[i];
        d.armPivots[i].rotation.x -= v[0];
        d.armPivots[i].rotation.y -= v[1];
        d.armElbows[i].rotation.x -= v[2];
        v[0] = v[1] = v[2] = 0;
    }
}
function poseReactArms(mesh, delta) {
    const d = mesh.userData;
    if (!d.armPivots) return;
    const kind = reactKindOf(mesh);
    const o =
        d.reactArmOfs ||
        (d.reactArmOfs = [
            [0, 0, 0],
            [0, 0, 0],
        ]);
    if (kind) {
        d.reactKindLast = kind;
        d.reactT = (d.reactT || 0) + delta;
    }
    const w = Math.max(0, Math.min(1, (d.reactW || 0) + (kind ? 7 : -3.5) * delta));
    d.reactW = w;
    if (w <= 0.001) {
        d.reactT = 0;
        return;
    }
    const k = kind || d.reactKindLast || 0,
        t = d.reactT || 0;
    for (let i = 0; i < 2; i++) {
        let tx,
            ty,
            te,
            ww = w;
        if (k === 1) {
            const jit = Math.sin(t * 17 + i * 1.7) * 0.05;
            tx = -1.25 + jit;
            ty = (i === HAND_IDX_RIGHT ? 1 : -1) * 0.22;
            te = -1.95 + jit;
        } else {
            if (i !== HAND_IDX_RIGHT) ww = 0;
            const cough = Math.max(0, Math.sin(t * 9.5)) * 0.12 + Math.sin(t * 23) * 0.025;
            tx = -1.1 + cough;
            ty = 0.28;
            te = -2.05 + cough * 1.4;
        }
        const piv = d.armPivots[i],
            elb = d.armElbows[i];
        const v = o[i];
        v[0] = (tx - piv.rotation.x) * ww;
        v[1] = (ty - piv.rotation.y) * ww;
        v[2] = (te - elb.rotation.x) * ww;
        piv.rotation.x += v[0];
        piv.rotation.y += v[1];
        elb.rotation.x += v[2];
    }
}

function unposeDaggerArms(mesh) {
    const d = mesh.userData,
        o = d.daggerArmOfs;
    if (!o) return;
    for (let i = 0; i < 2; i++) {
        const v = o[i];
        d.armPivots[i].rotation.x -= v[0];
        d.armPivots[i].rotation.y -= v[1];
        d.armElbows[i].rotation.x -= v[2];
        d.armWrists[i].rotation.x -= v[3];
        v[0] = v[1] = v[2] = v[3] = 0;
    }
}

function poseDaggerArms(mesh, delta) {
    const d = mesh.userData;
    const main = d.heldGun;
    if (!main || !main.userData.isDagger) return;
    const a = daggerAnimOf(mesh);
    if (!a) return;
    const o =
        d.daggerArmOfs ||
        (d.daggerArmOfs = [
            [0, 0, 0, 0],
            [0, 0, 0, 0],
        ]);
    const k = sampleDaggerReload(a.rel);
    for (let i = 0; i < 2; i++) {
        if (a.h[i] >= 0) {
            a.h[i] += delta;
            if (a.h[i] >= DAGGER.throwDur) a.h[i] = -1;
        }
        const th = sampleDaggerThrow(a.h[i]);
        const out = i === HAND_IDX_RIGHT ? -1 : 1;
        const v = o[i];
        v[0] = (th ? th[0] : 0) + 0.3 * k;
        v[1] = (th ? th[1] * out : 0) + 0.5 * k * out;
        v[2] = (th ? th[2] : 0) - 0.35 * k;
        v[3] = th ? th[3] : 0;
        d.armPivots[i].rotation.x += v[0];
        d.armPivots[i].rotation.y += v[1];
        d.armElbows[i].rotation.x += v[2];
        d.armWrists[i].rotation.x += v[3];
    }
    if (a.rel >= 0) {
        const prev = a.rel;
        a.rel += delta;
        if (prev < DAGGER.reloadReveal && a.rel >= DAGGER.reloadReveal) onDaggerReloadReveal(mesh, a);
        if (a.rel >= DAGGER.reloadDuration) a.rel = -1;
    }
}

function onDaggerReloadReveal(mesh, a) {
    if (mesh === player) {
        const g = heldDaggerModel.userData.gun;
        const need = Math.min(DAGGER.magSize - g.magAmmo, g.reserve);
        g.magAmmo += need;
        g.reserve -= need;
        g.reloading = false;
        syncDaggerLocalVisibility();
        updateAmmoUI();
    } else {
        a.vis[0] = a.vis[1] = true;
    }
    playDaggerDrawSound(mesh.position, mesh === player ? 1 : 0.6);
}

const _dgQ = new THREE.Quaternion(),
    _dgQ2 = new THREE.Quaternion();
function poseDaggerOffGun(mesh) {
    const d = mesh.userData;
    const main = d.heldGun;
    const on = !!(main && main.userData.isDagger);
    let off = d.daggerOff;
    if (!on) {
        if (off) off.visible = false;
        return;
    }
    if (!off) {
        off = buildDaggerModel();
        off.userData.weaponKey = 'dagger';
        d.daggerOff = off;
    }
    const mainIdx = weaponHandIndex(main);
    const offIdx = 1 - mainIdx;
    const hand = d.gunAttachPoints[offIdx];
    if (off.parent !== hand) hand.add(off);
    off.scale.copy(main.scale);
    off.position.copy(main.position);
    main.getWorldQuaternion(_dgQ);
    hand.getWorldQuaternion(_dgQ2);
    off.quaternion.copy(_dgQ2.invert().multiply(_dgQ));
    const a = daggerAnimOf(mesh);
    const entry = mesh === player ? null : findRemoteEntryByMesh(mesh);
    const anim = mesh === player ? equipAnim : entry ? entry.equipAnim : null;

    let spin = 0;
    if (anim && anim.state === 'draw')
        spin =
            Math.PI * 2 * easeOutCubic(Math.min(1, anim.t / Math.max(0.01, anim.drawDuration || DAGGER.equipDuration)));
    else if (a && a.rel >= DAGGER.reloadReveal)
        spin =
            Math.PI *
            2 *
            easeOutCubic(Math.min(1, (a.rel - DAGGER.reloadReveal) / (DAGGER.reloadDuration - DAGGER.reloadReveal)));
    const mainVisible = main.visible !== false;
    main.userData.body.visible = !a || a.vis[mainIdx];
    off.visible = mainVisible && (!a || a.vis[offIdx]);

    main.userData.body.rotation.z = mainIdx === HAND_IDX_RIGHT ? -1.2 : 1.2;
    off.userData.body.rotation.z = offIdx === HAND_IDX_RIGHT ? -1.2 : 1.2;
    main.userData.spinGroup.rotation.x = -spin;
    off.userData.spinGroup.rotation.x = -spin;
}

function playDaggerThrowSound(pos, vol) {
    const dist = pos ? pos.distanceTo(player.position) : 0;
    const v = (vol || 1) * Math.max(0, 1 - dist / 40);
    if (v <= 0.03) return;
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'daggerWhoosh', 0.22, sfxDecay(0.25));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, now);
    bp.frequency.exponentialRampToValueAtTime(1200, now + 0.16);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.55 * v, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}
function playDaggerDrawSound(pos, vol) {
    const dist = pos ? pos.distanceTo(player.position) : 0;
    const v = (vol || 1) * Math.max(0, 1 - dist / 30);
    if (v <= 0.03) return;
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'daggerScrape', 0.2, sfxDecay(0.2));
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.35 * v, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    src.connect(hp);
    hp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}

const daggerStuck = [];
const _dgUp = new THREE.Vector3(0, 0, 1);
function daggerStickAt(point, dir) {
    let s = daggerStuck.find((x) => x.life <= 0);
    if (!s) {
        if (daggerStuck.length >= 16) s = daggerStuck.reduce((a, b) => (a.life < b.life ? a : b));
        else {
            const m = addDaggerMeshes(new THREE.Group());
            m.scale.setScalar(DAGGER_SCALE);
            m.traverse((o) => {
                o.raycast = () => {};
                o.castShadow = false;
            });
            scene.add(m);
            s = { mesh: m, life: 0, mode: null };
            daggerStuck.push(s);
        }
    }
    const d = dir.clone().normalize();
    s.mesh.quaternion.setFromUnitVectors(_dgUp, d);
    s.mesh.rotateZ(Math.random() * Math.PI);

    s.mesh.position.copy(point).addScaledVector(d, 0.05 - 0.305 * DAGGER_SCALE);
    s.mesh.visible = true;
    s.life = DAGGER.stickLife;
    s.mode = gameMode;
}
function updateDaggerStuck(delta) {
    for (const s of daggerStuck) {
        if (s.life <= 0) continue;
        s.life -= delta;
        if (s.life <= 0 || s.mode !== gameMode) {
            s.life = 0;
            s.mesh.visible = false;
        }
    }
}

function tryFireDagger() {
    if (pvp.isDown || duelFreezeMovement) return;
    if (!isDaggerHeldNow() || equipAnim.state !== 'idle') return;
    const g = heldDaggerModel.userData.gun;
    const a = daggerState.anim;
    if (daggerState.queue.length || a.rel >= 0 || g.reloading) return;
    if (g.magAmmo <= 0) {
        triggerDaggerReload();
        return;
    }
    const mainIdx = weaponHandIndex(heldDaggerModel);
    const offIdx = 1 - mainIdx;

    const arms = g.magAmmo >= 2 ? [offIdx, mainIdx] : [mainIdx];
    daggerState.t = 0;
    daggerState.reloadWait = -1;
    arms.forEach((arm, i) => daggerState.queue.push({ at: i * DAGGER.burstGap, arm, started: false }));
}

function throwDaggerFromArm(arm) {
    const g = heldDaggerModel.userData.gun;
    if (g.magAmmo <= 0) return;
    const mainIdx = weaponHandIndex(heldDaggerModel);
    const model = arm === mainIdx ? heldDaggerModel : player.userData.daggerOff;
    g.magAmmo--;
    daggerState.anim.vis[arm] = false;
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const aimPoint = resolveAimPoint(eye, currentAimForward());
    let origin = eye.clone();
    if (model) {
        model.updateMatrixWorld(true);
        origin = model.userData.body.localToWorld(DAGGER_BLADE_MID.clone());

        const toO = origin.clone().sub(eye),
            od = toO.length();
        if (od > 0.01) {
            raycaster.set(eye, toO.multiplyScalar(1 / od));
            raycaster.far = od;
            if (raycaster.intersectObjects(collidableMeshes, false).length > 0) origin = eye.clone();
            raycaster.far = Infinity;
        }
    }
    const spread = adminState.nospread ? 0 : currentSpreadAngle('dagger');
    const dir = applySpreadToDir(aimPoint.sub(origin).normalize(), spread);
    spawnBullet(origin, dir, 'dagger', true, localPlayerId, 1);
    broadcastFireEvent('dagger', Object.assign(bulletShotPayload({ origin, dir }), { h: arm }));
    playDaggerThrowSound(null, 1);
    crosshairKick = Math.max(crosshairKick, 4);
    updateAmmoUI();
}
function triggerDaggerReload() {
    if (!isDaggerHeldNow() || equipAnim.state !== 'idle' || pvp.isDown) return;
    const g = heldDaggerModel.userData.gun;
    const a = daggerState.anim;
    if (a.rel >= 0 || daggerState.queue.length) return;

    if (g.reserve <= 0 && !duel.active) {
        g.reserve = DAGGER.reserve;
    }
    if (g.magAmmo >= DAGGER.magSize || g.reserve <= 0) {
        updateAmmoUI();
        return;
    }
    g.reloading = true;
    a.rel = 0;

    a.vis[0] = a.vis[1] = false;
    daggerState.reloadWait = -1;
    broadcastReloadEvent('dagger', false);
    updateAmmoUI();
}

function updateDagger(delta) {
    updateDaggerStuck(delta);
    if (!isDaggerHeldNow()) {
        if (daggerState.queue.length || daggerState.anim.rel >= 0) resetDaggerLocalState();
        return;
    }
    const g = heldDaggerModel.userData.gun;
    const a = daggerState.anim;
    if (daggerState.queue.length) {
        daggerState.t += delta;
        for (const q of daggerState.queue) {
            if (!q.started && daggerState.t >= q.at) {
                q.started = true;
                a.h[q.arm] = 0;
            }
            if (!q.thrown && daggerState.t >= q.at + DAGGER.release) {
                q.thrown = true;
                throwDaggerFromArm(q.arm);
            }
        }
        if (daggerState.queue.every((q) => q.thrown)) {
            daggerState.queue.length = 0;
            if (g.magAmmo <= 0) daggerState.reloadWait = DAGGER.reloadDelay;
        }
    }
    if (daggerState.reloadWait >= 0) {
        daggerState.reloadWait -= delta;
        if (daggerState.reloadWait < 0) {
            daggerState.reloadWait = -1;
            triggerDaggerReload();
        }
    }
    if (a.rel < 0) syncDaggerLocalVisibility();

    if (
        equipAnim.state === 'idle' &&
        g.magAmmo <= 0 &&
        a.rel < 0 &&
        !daggerState.queue.length &&
        daggerState.reloadWait < 0 &&
        (g.reserve > 0 || !duel.active)
    )
        triggerDaggerReload();
}
