// ===== ガンブレード =====
function newGunbladeAnim() {
    return { swingT: -1, side: 1, kick: 0, reloadT: -1 };
}
function resetGunbladeAnim(a) {
    a.swingT = -1;
    a.kick = 0;
    a.reloadT = -1;
}
const gunbladeState = {
    anim: newGunbladeAnim(),
    stage: 0,
    lastSwing: -9,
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
    gunbladeState.stage = 0;
    gunbladeState.mode = 'gun';
    gunbladeState.dash.active = false;
    gunbladeState.dash.cooldownLeft = 0;
    heldGunbladeModel.userData.gun.reloading = false;
    if (hdOf(player) === 'gunblade') hdStop(player);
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
function gbGunMode() {
    return gunbladeState.mode === 'gun' && heldGunbladeModel.userData.gun.magAmmo > 0;
} // 次に撃てる(銃の構え)か
// 弾の出る所。斬った直後に撃つと、銃はまだ振った先にあるので、その時は銃の構えの銃口の場所から出す
function gbMuzzle() {
    const u = heldGunbladeModel.userData,
        f = currentAimForward(),
        o = u.body.localToWorld(new THREE.Vector3(0, GB_GEO.boreY, GB_GEO.muzzleZ + 0.012)),
        d = new THREE.Vector3(0, 0, 1).transformDirection(u.body.matrixWorld);
    if (d.dot(f) > 0.95) return o;
    const h = Math.hypot(f.x, f.z) || 1,
        x = new THREE.Vector3(-f.z / h, 0, f.x / h),
        y = new THREE.Vector3().crossVectors(x, f).normalize(),
        S = HD.gunblade.stance;
    if (y.y < 0) y.negate();
    o.copy(player.position);
    o.y += EYE_HEIGHT - FP_CAMERA_DROP;
    return o
        .addScaledVector(f, S[2] + GB_GEO.muzzleZ - FP_CAMERA_BACK)
        .addScaledVector(x, -S[0] * 0.75)
        .addScaledVector(y, S[1] + GB_GEO.boreY);
}
function gbShotMotion(mesh, more) {
    hdPlay(mesh, more ? 'shot' : 'shotE');
    const st = hdState(mesh),
        s = Math.random() < 0.5 ? -1 : 1;
    st.trig = 1;
    st.flash = 0.055;
    const f = mesh.userData.heldGun.userData.flash;
    f.rotation.z = Math.random() * 6.28;
    f.scale.setScalar(0.85 + Math.random() * 0.4);
    chtKick(st, [0.08 * s, 0.5, -2.0, 6.4, 0.4 * s, 1.3 * s]);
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
    const now = performance.now() / 1000;
    if (now - gunbladeState.lastSwing > 1.25) gunbladeState.stage = 0;
    gunbladeState.lastSwing = now; // 間が空いたら1段目から
    const n = gunbladeState.stage % 3;
    gunbladeState.stage++;
    a.swingT = 0;
    hdPlay(player, 's' + n);
    gunbladeState.hitDone = false;
    gunbladeState.cooldownLeft = GUNBLADE.cooldown;
    broadcastFireEvent('gunblade', { stage: n });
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
        const st = hdState(player);
        st.hs = 0.05;
        chtKick(st, [0, 0, -0.55, 0.5, 0, 0]);
        setTimeout(() => {
            if (isGunbladeHeldNow() && gbGunMode()) revSound('cock', player);
        }, 190);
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
    let origin = gbMuzzle();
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
    gbShotMotion(player, g.magAmmo > 0);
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
    hdPlay(player, 'dash');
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

    if (a.swingT >= 0) {
        a.swingT += delta;
        if (a.swingT >= GUNBLADE.swingDuration) {
            if (!gunbladeState.hitDone && isGunbladeHeldNow()) {
                gunbladeState.hitDone = true;
                gunbladeSlashHits();
            }
            a.swingT = -1;
        }
    }
    if (a.kick > 0) a.kick = Math.max(0, a.kick - delta * 4.5);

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
    {
        const st = hdState(player),
            C = HD.gunblade.clips.dash;
        st.blT = gbGunMode() ? 0 : 1;
        if (ds.active && st.clip === 'dash' && st.t > C.hold) st.t = C.hold;
    }

    if (a.swingT >= 0 && !gunbladeState.hitDone && a.swingT / GUNBLADE.swingDuration >= GUNBLADE.hitAt) {
        gunbladeState.hitDone = true;
        gunbladeSlashHits();
    }
}

const CHAINSAW_PULL = { from: 0.42, peak: 0.62, back: 0.8 };
function newChainsawAnimState() {
    return { mode: 'idle', t: 0, stage: 0 };
}

const chainsawState = Object.assign(newChainsawAnimState(), {
    fuel: CHAINSAW.fuelMax,
    cooldownLeft: 0,
    regenT: 0,
    swingCooldown: 0,
    nextStage: 0,
    sweep: null,
    boostTickT: 0,
    shownFuel: -1,
});
function isChainsawHeldNow() {
    return isHolding('chainsaw');
}
function chainsawAnimOf(mesh) {
    if (mesh === player) return isChainsawHeldNow() ? chainsawState : null;
    const entry = findRemoteEntryByMesh(mesh);
    if (!entry || entry.weaponKey !== 'chainsaw') return null;
    return entry.chainsaw || (entry.chainsaw = newChainsawAnimState());
}

class ChainsawEngineVoice {
    constructor() {
        gunAudio.init();
        const ctx = gunAudio.ctx;
        this.ctx = ctx;
        this.osc = ctx.createOscillator();
        this.osc.type = 'sawtooth';
        this.osc2 = ctx.createOscillator();
        this.osc2.type = 'square';
        this.filter = ctx.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.gain = ctx.createGain();
        this.gain.gain.value = 0.0001;
        const g2 = ctx.createGain();
        g2.gain.value = 0.35;
        this.osc.connect(this.filter);
        this.osc2.connect(g2);
        g2.connect(this.filter);
        this.filter.connect(this.gain);
        this.gain.connect(gunAudio.bus);
        this.osc.start();
        this.osc2.start();
        this.set(0.2, 0);
    }
    set(rev, vol) {
        const now = this.ctx.currentTime;
        const f = 62 + 110 * rev + Math.random() * 6;
        this.osc.frequency.setTargetAtTime(f, now, 0.05);
        this.osc2.frequency.setTargetAtTime(f * 2.01, now, 0.05);
        this.filter.frequency.setTargetAtTime(600 + 2200 * rev, now, 0.05);
        this.gain.gain.setTargetAtTime(Math.max(0.0001, 0.16 * vol), now, 0.06);
    }
    stop() {
        const now = this.ctx.currentTime;
        this.gain.gain.setTargetAtTime(0.0001, now, 0.08);
        this.osc.stop(now + 0.5);
        this.osc2.stop(now + 0.5);
    }
}
function playChainsawPull(vol) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;

    for (let i = 0; i < 7; i++) {
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.value = 900 + i * 120;
        const g = ctx.createGain();
        const t0 = now + i * 0.028;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.05 * vol, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02);
        o.connect(g);
        g.connect(gunAudio.destination);
        o.start(t0);
        o.stop(t0 + 0.03);
    }
}

function playChainsawSwingRev(vol) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(95, now);
    o.frequency.exponentialRampToValueAtTime(170, now + 0.12);
    o.frequency.exponentialRampToValueAtTime(90, now + 0.38);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.15 * vol, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    o.connect(f);
    f.connect(g);
    g.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + 0.42);
    gunAudio.playFistWhoosh();
}
function chainsawVolAt(pos) {
    return Math.max(0, 1 - pos.distanceTo(player.position) / 40);
}

function poseChainsaw(mesh, delta) {
    const model = mesh.userData.heldGun;
    if (!model || !model.userData.isChainsaw) {
        const e0 = mesh === player ? null : findRemoteEntryByMesh(mesh);
        if (e0 && e0.chainsawEngine) {
            e0.chainsawEngine.stop();
            e0.chainsawEngine = null;
        }
        return;
    }
    const gd = model.userData;
    const st = chainsawAnimOf(mesh) || newChainsawAnimState();
    const entry = mesh === player ? null : findRemoteEntryByMesh(mesh);

    if (entry) {
        const rev = !!entry.chainsawRev;
        if (rev && (st.mode === 'idle' || st.mode === 'swing' || st.mode === 'stop')) {
            st.mode = 'start';
            st.t = 0;
            st.pulled = false;
        } else if (!rev && (st.mode === 'start' || st.mode === 'boost')) {
            st.mode = 'stop';
            st.t = 0;
        }
        st.t += delta;
        if (st.mode === 'swing' && st.t >= CHAINSAW.swingDuration) {
            st.mode = 'idle';
            st.t = 0;
        }
        if (st.mode === 'start' && st.t >= CHAINSAW.startDuration) {
            st.mode = 'boost';
            st.t = 0;
        }
        if (st.mode === 'stop' && st.t >= CHAINSAW.stopDuration) {
            st.mode = 'idle';
            st.t = 0;
        }
        if (st.mode === 'start' && !st.pulled && st.t >= CHAINSAW_PULL.from) {
            st.pulled = true;
            playChainsawPull(chainsawVolAt(mesh.position));
        }

        const running = st.mode === 'boost' || (st.mode === 'start' && st.t >= CHAINSAW_PULL.peak);
        if (running && !entry.chainsawEngine) entry.chainsawEngine = new ChainsawEngineVoice();
        if (entry.chainsawEngine) {
            if (!running) {
                entry.chainsawEngine.stop();
                entry.chainsawEngine = null;
            } else entry.chainsawEngine.set(st.mode === 'boost' ? 1 : 0.5, chainsawVolAt(mesh.position) * 0.8);
        }
    }

    const shaking = st.mode === 'boost' || (st.mode === 'start' && st.t >= CHAINSAW_PULL.peak);
    const chainSpeed = st.mode === 'boost' ? 3.2 : st.mode === 'swing' ? 2.4 : shaking ? 1.5 : 0;
    if (chainSpeed > 0) {
        gd.gun.chainPhase = (gd.gun.chainPhase + chainSpeed * delta) % gd.chainPerim;
        applyChainsawChain(gd);
    }
}

let chainsawEngineLocal = null;
function tryChainsawSwing() {
    const st = chainsawState;
    if (!isChainsawHeldNow() || pvp.isDown || duelFreezeMovement) return;
    if (equipAnim.state !== 'idle') return;
    if (st.mode !== 'idle' || st.swingCooldown > 0) return;
    st.mode = 'swing';
    st.t = 0;
    st.stage = st.nextStage;
    st.nextStage = (st.nextStage + 1) & 1;
    st.swingCooldown = CHAINSAW.cooldown;
    st.sweep = meleeSweepNew();
    playChainsawSwingRev(1);
    broadcastFireEvent('chainsaw', { stage: st.stage });
}

function toggleChainsawRev() {
    const st = chainsawState;
    if (!isChainsawHeldNow() || pvp.isDown) return;
    if (st.mode === 'start' || st.mode === 'boost') {
        stopChainsawRev();
        return;
    }
    if (duelFreezeMovement || equipAnim.state !== 'idle') return;
    if (st.cooldownLeft > 0 || st.fuel <= 0) {
        gunAudio.playDryClick();
        return;
    }
    if (st.mode === 'swing') return;
    st.mode = 'start';
    st.t = 0;
    st.pulled = false;
    st.boostTickT = 0;
    updateAmmoUI();
}
function stopChainsawRev() {
    const st = chainsawState;
    if (st.mode !== 'start' && st.mode !== 'boost') return;
    st.mode = 'stop';
    st.t = 0;
    st.cooldownLeft = CHAINSAW.cooldownAfter;
    st.regenT = 0;
    if (chainsawEngineLocal) {
        chainsawEngineLocal.stop();
        chainsawEngineLocal = null;
    }
    updateAmmoUI();
}
function isChainsawRevving() {
    return isChainsawHeldNow() && (chainsawState.mode === 'start' || chainsawState.mode === 'boost');
}
function chainsawSpeedMult() {
    if (!isChainsawHeldNow()) return 1.0;
    if (chainsawState.mode === 'boost') return CHAINSAW.boostSpeedMul;
    if (chainsawState.mode === 'start') return 0.4;
    return CHAINSAW.moveSpeedMul;
}

const _csA = new THREE.Vector3(),
    _csB = new THREE.Vector3(),
    _csP = new THREE.Vector3();
function chainsawBoostHits() {
    // 当たる範囲は、見た目の揺れや作り直しに左右されないように、体からの決まった場所(前の見た目の刃と同じ)
    const at = (v, x, y, z) => {
        const c = Math.cos(state.pitch),
            n = Math.sin(state.pitch);
        return v
            .set(x, 1.35 + y * c + z * n, -0.15 + z * c - y * n)
            .applyAxisAngle(THREE.Object3D.DefaultUp, state.yaw)
            .add(player.position);
    };
    at(_csA, -0.077, -0.275, 0.613);
    at(_csB, 0.348, -0.28, 1.108);
    const seg = new THREE.Line3(_csA, _csB);
    const amount = CHAINSAW.boostDps * CHAINSAW.boostTick;
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (!e || e.isDown || e.remoteGameMode !== gameMode || isTeammate(id)) continue;
        const tc = e.mesh.userData.torso.getWorldPosition(new THREE.Vector3());
        seg.closestPointToPoint(tc, true, _csP);
        if (_csP.distanceTo(tc) > CHAINSAW.boostReach) continue;
        applyChainsawDamageToRemotePlayer(id, 'body', amount);
    }
    for (const dm of dummyTargets) {
        if (!dm.userData || dm.userData.respawnTimer > 0 || !dm.userData.bodyHit) continue;
        let vis = true;
        for (let p = dm; p; p = p.parent)
            if (!p.visible) {
                vis = false;
                break;
            }
        if (!vis) continue;
        const tc = dm.userData.bodyHit.getWorldPosition(new THREE.Vector3());
        seg.closestPointToPoint(tc, true, _csP);
        if (_csP.distanceTo(tc) > CHAINSAW.boostReach) continue;
        applyDirectDamageToDummy(dm, amount, tc, 'chainsaw');
    }
}
function applyChainsawDamageToRemotePlayer(remoteId, part, amount) {
    const entry = remotePlayers[remoteId];
    if (!entry || entry.isDown || entry.remoteGameMode !== gameMode || isTeammate(remoteId)) return;
    const isHead = part === 'head';
    const hitMesh = isHead ? entry.mesh.userData.head : entry.mesh.userData.torso;
    spawnDamagePopup(
        hitMesh.getWorldPosition(new THREE.Vector3()),
        amount,
        isHead,
        damagePopupStackKey('chainsaw', remotePopupTargetKey(remoteId))
    );
    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(remoteId))
        .push()
        .set({ from: localPlayerId, part, weaponKind: 'chainsaw', amount, ts: Date.now() });
}
function resolveChainsawSweepHit(hit) {
    crosshairKick = 9;
    {
        const st = hdState(player);
        st.hs = 0.06;
        chtKick(st, [0.2 * (Math.random() - 0.5), 0.2, -0.7, 0.8, 0, 0.5]);
    }
    if (hit.kind === 'player') applyChainsawDamageToRemotePlayer(hit.remoteId, hit.part, CHAINSAW.damage);
    else applyDamageToDummy(hit.dummy, hit.part, 'chainsaw', hit.distance);
}
function updateChainsaw(delta) {
    const st = chainsawState;
    if (st.swingCooldown > 0) st.swingCooldown = Math.max(0, st.swingCooldown - delta);

    if (st.mode !== 'start' && st.mode !== 'boost') {
        if (st.cooldownLeft > 0) st.cooldownLeft = Math.max(0, st.cooldownLeft - delta);
        else if (st.fuel < CHAINSAW.fuelMax) {
            st.regenT += delta;
            if (st.regenT >= CHAINSAW.regenEvery) {
                st.regenT -= CHAINSAW.regenEvery;
                st.fuel = Math.min(CHAINSAW.fuelMax, st.fuel + CHAINSAW.regenAmount);
            }
        } else st.regenT = 0;
    }
    const held = isChainsawHeldNow();
    if (!held || pvp.isDown) {
        if (st.mode === 'start' || st.mode === 'boost') stopChainsawRev();
        st.mode = 'idle';
        st.t = 0;
        if (chainsawEngineLocal) {
            chainsawEngineLocal.stop();
            chainsawEngineLocal = null;
        }
        return;
    }
    st.t += delta;
    if (st.mode === 'swing') {
        const p = Math.min(1, st.t / CHAINSAW.swingDuration);
        if (st.sweep) {
            meleeBasis(state.yaw, state.pitch);
            meleeSweepStep(st.sweep, MELEE_SWEEP_CONFIG.chainsaw, st.stage, p, resolveChainsawSweepHit);
        }
        if (p >= 1) {
            st.mode = 'idle';
            st.t = 0;
        }
    } else if (st.mode === 'start' || st.mode === 'boost') {
        st.fuel = Math.max(0, st.fuel - CHAINSAW.fuelPerSec * delta);
        if (st.mode === 'start') {
            if (!st.pulled && st.t >= CHAINSAW_PULL.from) {
                st.pulled = true;
                playChainsawPull(1);
            }
            if (st.t >= CHAINSAW_PULL.peak && !chainsawEngineLocal) chainsawEngineLocal = new ChainsawEngineVoice();
            if (st.t >= CHAINSAW.startDuration) {
                st.mode = 'boost';
                st.t = 0;
                st.boostTickT = 0;
            }
        } else {
            st.boostTickT += delta;
            while (st.boostTickT >= CHAINSAW.boostTick) {
                st.boostTickT -= CHAINSAW.boostTick;
                chainsawBoostHits();
            }
        }
        if (chainsawEngineLocal) chainsawEngineLocal.set(st.mode === 'boost' ? 1 : 0.5, 1);
        if (st.fuel <= 0) stopChainsawRev();
    } else if (st.mode === 'stop') {
        if (st.t >= CHAINSAW.stopDuration) {
            st.mode = 'idle';
            st.t = 0;
        }
    }

    const shown = Math.ceil(st.fuel) * 100 + Math.ceil(st.cooldownLeft);
    if (shown !== st.shownFuel) {
        st.shownFuel = shown;
        updateAmmoUI();
    }
}
