function newGunbladeAnim() {
    return { swingT: -1, side: 1, kick: 0, flashT: 0, reloadT: -1 };
}
function resetGunbladeAnim(a) {
    a.swingT = -1;
    a.kick = 0;
    a.flashT = 0;
    a.reloadT = -1;
}

const gunbladeState = {
    anim: newGunbladeAnim(),
    stage: 0,
    cooldownLeft: 0,
    hitDone: false,
    shotCd: 0,
    mode: 'gun',
    dash: { active: false, yaw: 0, pitch: 0, left: 0, t: 0, hitGround: false, cooldownLeft: 0 },
};
function resetGunbladeLocalState() {
    resetGunbladeAnim(gunbladeState.anim);
    gunbladeState.cooldownLeft = 0;
    gunbladeState.hitDone = false;
    gunbladeState.shotCd = 0;
    gunbladeState.mode = 'gun';
    gunbladeState.dash.active = false;
    gunbladeState.dash.cooldownLeft = 0;
    heldGunbladeModel.userData.gun.reloading = false;
}
function isGunbladeDashing() {
    return gunbladeState.dash.active;
}
function isGunbladeHeldNow() {
    return isHolding('gunblade');
}
function gunbladeSpeedMult() {
    return isGunbladeHeldNow() ? GUNBLADE.moveSpeedMul : 1.0;
}
function gunbladeAnimOf(mesh) {
    if (mesh === player) return gunbladeState.anim;
    const entry = findRemoteEntryByMesh(mesh);
    return entry ? entry.gunbladeAnim : null;
}

const GUNBLADE_SWING_KEYS = [
    [0.0, 0, 0, 0],
    [0.24, 0.95, -1.15, 0.12],
    [0.52, -1.05, -1.25, -0.12],
    [0.7, -1.05, -1.0, -0.12],
    [1.0, 0, 0, 0],
];
function sampleGunbladeSwing(p) {
    const K = GUNBLADE_SWING_KEYS;
    if (p < 0 || p >= 1) return null;
    let i = 0;
    while (i < K.length - 2 && p > K[i + 1][0]) i++;
    const a = K[i],
        b = K[i + 1];
    let u = Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0])));
    u = u * u * (3 - 2 * u);
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u];
}

function gunbladeReloadTilt(t) {
    if (t < 0 || t >= GUNBLADE.reloadDuration) return 0;
    const u = t / GUNBLADE.reloadDuration;
    return u < 0.2 ? easeOutCubic(u / 0.2) : u > 0.8 ? 1 - easeOutCubic((u - 0.8) / 0.2) : 1;
}
function unposeGunbladeArms(mesh) {
    const d = mesh.userData,
        o = d.gbArmOfs;
    if (!o) return;
    for (let i = 0; i < 2; i++) {
        d.armPivots[i].rotation.y -= o[i];
        o[i] = 0;
    }
}

function poseGunbladeArms(mesh, delta) {
    const d = mesh.userData;
    const main = d.heldGun;
    if (!main || !main.userData.isGunblade) return;
    const a = gunbladeAnimOf(mesh);
    const gd = main.userData;
    if (!a) return;
    if (a.swingT >= 0) {
        a.swingT += delta;
        if (a.swingT >= GUNBLADE.swingDuration) a.swingT = -1;
    }
    if (a.reloadT >= 0) {
        a.reloadT += delta;
        if (a.reloadT >= GUNBLADE.reloadDuration) a.reloadT = -1;
    }
    if (a.kick > 0) a.kick = Math.max(0, a.kick - delta * 4.5);
    if (a.flashT > 0) a.flashT = Math.max(0, a.flashT - delta);
    const sw = a.swingT >= 0 ? sampleGunbladeSwing(a.swingT / GUNBLADE.swingDuration) : null;
    const o = d.gbArmOfs || (d.gbArmOfs = [0, 0]);
    const armYaw = sw ? sw[2] * a.side : 0;
    for (let i = 0; i < 2; i++) {
        o[i] = armYaw;
        d.armPivots[i].rotation.y += armYaw;
    }
    const rl = gunbladeReloadTilt(a.reloadT);
    gd.tiltGroup.rotation.order = 'YXZ';
    gd.tiltGroup.rotation.set(
        -0.35 * rl,
        sw ? sw[0] * a.side : 0.25 * rl,
        GUNBLADE_IDLE_ROLL + (sw ? sw[1] * a.side : (1.0 - GUNBLADE_IDLE_ROLL) * rl)
    );
    gd.kickGroup.rotation.x = -0.55 * a.kick;
    gd.flash.visible = a.flashT > 0;
}

function playGunbladeSwingSound(pos, vol) {
    const dist = pos ? pos.distanceTo(player.position) : 0;
    const v = (vol || 1) * Math.max(0, 1 - dist / 35);
    if (v <= 0.03) return;
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'gbSwing', 0.32, sfxDecay(0.35));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.frequency.exponentialRampToValueAtTime(2600, now + 0.12);
    bp.frequency.exponentialRampToValueAtTime(700, now + 0.28);
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.6 * v, now + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}
function playGunbladeShotSound(pos) {
    const dist = pos ? pos.distanceTo(player.position) : 0;
    if (dist > 90) return;
    gunAudio.playGunshot();
}

function tryGunbladeFire() {
    if (pvp.isDown || duelFreezeMovement) return;
    if (!isGunbladeHeldNow() || equipAnim.state !== 'idle') return;
    const g = heldGunbladeModel.userData.gun;
    if (gunbladeState.mode === 'gun' && g.magAmmo > 0) {
        tryGunbladeShot();
        return;
    }
    tryGunbladeSwing();
}
function tryGunbladeSwing() {
    if (pvp.isDown || duelFreezeMovement) return;
    if (!isGunbladeHeldNow() || equipAnim.state !== 'idle') return;
    const a = gunbladeState.anim;
    if (gunbladeState.cooldownLeft > 0 || a.swingT >= 0 || a.kick > 0.6) return;
    a.side = gunbladeState.stage % 2 === 0 ? 1 : -1;
    gunbladeState.stage++;
    a.swingT = 0;
    gunbladeState.hitDone = false;
    gunbladeState.cooldownLeft = GUNBLADE.cooldown;
    playGunbladeSwingSound(null, 1);
    broadcastFireEvent('gunblade', { stage: a.side > 0 ? 0 : 1 });
}

const _gbV = new THREE.Vector3(),
    _gbE = new THREE.Vector3();
function gunbladeSlashHits() {
    const eye = _gbE.copy(player.position);
    eye.y += EYE_HEIGHT;
    const fwd = currentAimForward();
    const fx = fwd.x,
        fz = fwd.z,
        fl = Math.hypot(fx, fz) || 1;
    const cosMax = Math.cos((GUNBLADE.coneDeg * Math.PI) / 180);
    const blocked = (p) => {
        const d = p.clone().sub(eye),
            len = d.length();
        if (len < 0.05) return false;
        raycaster.set(eye, d.multiplyScalar(1 / len));
        raycaster.far = len;
        const hit = raycaster.intersectObjects(collidableMeshes, false).length > 0;
        raycaster.far = Infinity;
        return hit;
    };

    const partOf = (headP) => {
        const d = headP.clone().sub(eye).normalize();
        return d.dot(fwd) > Math.cos(0.16) ? 'head' : 'body';
    };
    const test = (bodyP) => {
        const dx = bodyP.x - player.position.x,
            dz = bodyP.z - player.position.z,
            dist = Math.hypot(dx, dz);
        if (dist > GUNBLADE.range || Math.abs(bodyP.y - (player.position.y + 1.0)) > 1.6) return -1;
        if (dist > 0.3 && (dx * fx + dz * fz) / (dist * fl) < cosMax) return -1;
        return dist;
    };
    let n = 0;
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (!e.mesh || e.isDown || e.remoteGameMode !== gameMode || isTeammate(id)) continue;
        const bp = e.mesh.userData.torso.getWorldPosition(_gbV).clone();
        const dist = test(bp);
        if (dist < 0 || blocked(bp)) continue;
        applyDamageToRemotePlayer(
            id,
            partOf(e.mesh.userData.head.getWorldPosition(new THREE.Vector3())),
            'gunblade',
            dist
        );
        spawnBulletFleshImpact(bp);
        n++;
    }
    for (const dm of dummyTargets) {
        if (!dm.visible || dm.userData.respawnTimer > 0 || !dm.userData.bodyHit) continue;
        const bp = dm.userData.bodyHit.getWorldPosition(_gbV).clone();
        const dist = test(bp);
        if (dist < 0 || blocked(bp)) continue;
        applyDamageToDummy(dm, partOf(dm.userData.headHit.getWorldPosition(new THREE.Vector3())), 'gunblade', dist);
        spawnBulletFleshImpact(bp);
        n++;
    }
    if (n > 0) {
        gunAudio.playMechanicalSnap(false);

        gunbladeState.mode = 'gun';
        gunbladeState.shotCd = 0;
        updateAmmoUI();
    }
    return n;
}

function tryGunbladeShot() {
    if (pvp.isDown || duelFreezeMovement) return;
    if (!isGunbladeHeldNow() || equipAnim.state !== 'idle') return;
    const a = gunbladeState.anim;
    const gd = heldGunbladeModel.userData,
        g = gd.gun;

    if ((a.swingT >= 0 && !gunbladeState.hitDone) || gunbladeState.shotCd > 0) return;
    if (g.magAmmo <= 0) {
        gunAudio.playDryClick();
        return;
    }
    a.swingT = -1;
    g.magAmmo--;
    gunbladeState.shotCd = GUNBLADE.shotCooldown;
    gunbladeState.mode = 'blade';
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const aimPoint = resolveAimPoint(eye, currentAimForward());
    heldGunbladeModel.updateMatrixWorld(true);
    let origin = gd.body.localToWorld(GUNBLADE_MUZZLE.clone());
    const toO = origin.clone().sub(eye),
        od = toO.length();
    if (od > 0.01) {
        raycaster.set(eye, toO.multiplyScalar(1 / od));
        raycaster.far = od;
        if (raycaster.intersectObjects(collidableMeshes, false).length > 0) origin = eye.clone();
        raycaster.far = Infinity;
    }
    const dir = applySpreadToDir(
        aimPoint.sub(origin).normalize(),
        adminState.nospread ? 0 : currentSpreadAngle('gunbladeShot')
    );
    spawnBullet(origin, dir, 'gunbladeShot', true, localPlayerId, 1);
    a.kick = 1;
    a.flashT = 0.05;
    playGunbladeShotSound(null);
    broadcastFireEvent('gunblade', Object.assign({ g: 1 }, bulletShotPayload({ origin, dir })));
    crosshairKick = Math.max(crosshairKick, 10);
    if (!state.thirdPerson) {
        fpRecoilOffset.z += 0.04;
        fpRecoilPitch -= 0.06;
    }
    updateAmmoUI();
}

function startGunbladeDash() {
    const ds = gunbladeState.dash;
    if (!isGunbladeHeldNow() || ds.active || ds.cooldownLeft > 0) return;
    if (equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement || grappledStunned() || adminFx.frozen) return;
    ds.active = true;
    ds.yaw = state.yaw;
    ds.pitch = state.pitch;
    ds.hitGround = false;
    ds.left = GUNBLADE.dashDistance;
    ds.t = 0;
    ds.cooldownLeft = GUNBLADE.dashCooldown;
    player.rotation.y = state.yaw;
    playSickleDashSound();
    broadcastFireEvent('gunblade', { dashStart: true });
}
function stepGunbladeDash(delta) {
    const ds = gunbladeState.dash;
    if (!ds.active) return;
    ds.t += delta;
    const pitch = ds.hitGround ? 0 : ds.pitch;
    const hr = Math.cos(pitch),
        vr = Math.sin(pitch);
    let want = Math.min(GUNBLADE.dashSpeed * delta, ds.left);
    while (want > 0.0001) {
        const stepLen = Math.min(want, GUNBLADE.dashStepMax);
        const hStep = stepLen * hr;
        const bx = player.position.x,
            bz = player.position.z;
        tryMove(Math.sin(ds.yaw) * hStep, Math.cos(ds.yaw) * hStep);
        const ny = player.position.y + stepLen * vr;
        const gy = groundHeightAt(player.position.x, player.position.z, ny);
        if (ny <= gy) {
            player.position.y = gy;
            if (vr < 0) ds.hitGround = true;
        } else player.position.y = ny;
        const movedH = Math.hypot(player.position.x - bx, player.position.z - bz);
        ds.left = Math.max(0, ds.left - stepLen);
        want -= stepLen;
        if (Math.abs(hr) > 0.15 && movedH < hStep * 0.5) break;
    }
    if (ds.left <= 0 || ds.t >= GUNBLADE.dashMaxTime) ds.active = false;
}

let gunbladeAdsUiOn = false;
function updateGunblade(delta) {
    const a = gunbladeState.anim;
    const ds = gunbladeState.dash;
    if (gunbladeState.cooldownLeft > 0) gunbladeState.cooldownLeft = Math.max(0, gunbladeState.cooldownLeft - delta);
    if (gunbladeState.shotCd > 0) gunbladeState.shotCd = Math.max(0, gunbladeState.shotCd - delta);
    if (ds.cooldownLeft > 0) ds.cooldownLeft = Math.max(0, ds.cooldownLeft - delta);

    const held = isGunbladeHeldNow();
    if (adsBtnEl && (held || gunbladeAdsUiOn)) {
        adsBtnEl.classList.toggle('active', held && ds.active);
        adsBtnEl.classList.toggle('cooling', held && !ds.active && ds.cooldownLeft > 0);
        gunbladeAdsUiOn = held;
    }
    if (!held) {
        if (a.swingT >= 0 || ds.active) {
            resetGunbladeAnim(a);
            ds.active = false;
        }
        return;
    }
    if (pvp.isDown) ds.active = false;
    stepGunbladeDash(delta);

    if (a.swingT >= 0 && !gunbladeState.hitDone && a.swingT / GUNBLADE.swingDuration >= GUNBLADE.hitAt) {
        gunbladeState.hitDone = true;
        gunbladeSlashHits();
    }
}
