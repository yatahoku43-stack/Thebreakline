const REVOLVER_CONFIG = {
    fireCooldown: 0.4,
    fanCooldown: 0.15,
    reloadLoaded: 1.8,
    reloadEmpty: 1.16,
    moveSpeedMult: 0.95,
    reserveAmmo: 36,
};

const REVOLVER_CRANE_SLIDE = -0.68;
const REVOLVER_EJECT_TRAVEL = 0.58;
const REVOLVER_HAMMER_ANGLE = -0.55;
const REVOLVER_TRIGGER_ANGLE = 0.45;
const REVOLVER_RECOIL_TILT = 0.3;

const REVOLVER_RELOAD_TILT_MAX = 0.12;
const REVOLVER_STEP_ANGLE = (Math.PI * 2) / REVOLVER_CHAMBERS;

function revEaseOutBack(t) {
    const c1 = 1.70158,
        c3 = c1 + 1;
    const x = t - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
}
function revEaseOutCubic(t) {
    const x = 1 - t;
    return 1 - x * x * x;
}

function isRevolverHeldNow() {
    return isHolding('revolver');
}
function isRevolverModel(m) {
    return !!(m && m.userData && m.userData.isRevolver);
}

function applyRevolverTransforms(gunData) {
    const g = gunData.gun;

    gunData.cranePivotGroup.rotation.y = 0;
    gunData.cranePivotGroup.position.x = gunData.craneBaseX + g.craneOpen * REVOLVER_CRANE_SLIDE;
    gunData.cylinderSpinGroup.rotation.z = g.cylinderAngle;
    gunData.ejectorGroup.position.z = -g.ejectPush * REVOLVER_EJECT_TRAVEL;
    gunData.hammerGroup.rotation.x = g.hammerCock * REVOLVER_HAMMER_ANGLE;
    gunData.triggerPivot.rotation.x = g.triggerPull * REVOLVER_TRIGGER_ANGLE;
    gunData.latchMesh.position.z = gunData.latchMesh.userData.baseZ + g.latchPush * 0.09;

    const spin = g.inspectSpin || 0,
        spinYaw = g.inspectYaw || 0;
    const rg = gunData.revolverGroup;
    if (spin !== 0 || spinYaw !== 0) {
        rg.rotation.order = 'YXZ';
        rg.rotation.set(g.barrelTilt + spin, spinYaw, 0);
        const pivot = _revInspectPivot.copy(REVOLVER_INSPECT_SPIN_PIVOT).add(gunData.bodyGroup.position);
        const rotated = _revInspectPivotRot.copy(pivot).applyEuler(rg.rotation);
        rg.position.copy(pivot).sub(rotated);
    } else {
        rg.rotation.set(g.barrelTilt, 0, 0);
        rg.position.set(0, 0, 0);
    }
    gunData.moonClipGroup.visible = g.clipIn;

    const carts = gunData.cartridgeMeshes;
    for (let i = 0; i < carts.length; i++) {
        const st = g.chambers[i];
        const head = carts[i].userData.bulletHead;
        carts[i].visible = st !== 'EMPTY';
        if (head) head.visible = st === 'LIVE';
    }
}

function refreshRevolverAmmoState(gunData) {
    const g = gunData.gun;
    let live = 0;
    for (const c of g.chambers) if (c === 'LIVE') live++;
    g.magAmmo = live;
    g.chamber = 'EMPTY';
}

function runRevolverFireAnimation(gunData, isFan, isDry) {
    const g = gunData.gun;
    const token = (g.fireAnimToken || 0) + 1;
    g.fireAnimToken = token;
    g.firing = true;
    const startAngle = g.cylinderAngle;
    const targetAngle = startAngle + REVOLVER_STEP_ANGLE;
    const start = performance.now();
    const duration = isFan ? 150 : 260;
    const recoil = isDry ? 0 : isFan ? REVOLVER_RECOIL_TILT * 0.75 : REVOLVER_RECOIL_TILT;
    function step(now) {
        if (g.fireAnimToken !== token) return;
        const p = Math.min(1, (now - start) / duration);

        g.cylinderAngle = startAngle + REVOLVER_STEP_ANGLE * revEaseOutBack(Math.min(1, p / 0.4));

        if (p < 0.24) g.hammerCock = p / 0.24;
        else if (p < 0.36) g.hammerCock = 1 - (p - 0.24) / 0.12;
        else g.hammerCock = 0;

        g.triggerPull = p < 0.36 ? Math.min(1, p / 0.16) : Math.max(0, 1 - (p - 0.36) / 0.4);

        g.barrelTilt = p < 0.16 ? (p / 0.16) * recoil : (1 - revEaseOutCubic((p - 0.16) / 0.84)) * recoil;
        applyRevolverTransforms(gunData);
        if (p >= 1) {
            g.cylinderAngle = targetAngle;
            g.hammerCock = 0;
            g.triggerPull = 0;
            g.barrelTilt = 0;
            g.firing = false;
            applyRevolverTransforms(gunData);
            return;
        }
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function tryFireRevolver(isFan) {
    const gunData = heldRevolverModel.userData;
    const g = gunData.gun;
    if (revolverInspectAnim.active) cancelRevolverInspect();
    if (g.reloading || revolverReloadAnim.active) return;
    const now = performance.now() / 1000;
    const cd = isFan ? REVOLVER_CONFIG.fanCooldown : REVOLVER_CONFIG.fireCooldown;
    if (now - g.lastFireTime < cd) return;
    g.lastFireTime = now;

    g.currentChamber = (g.currentChamber + 1) % REVOLVER_CHAMBERS;
    const idx = g.currentChamber;

    if (g.chambers[idx] === 'LIVE') {
        gunAudio.playGunshot();
        triggerMuzzleFlashFX(gunData);
        crosshairKick = 16;
        addWeaponBloom('revolver');
        const shot = fireBulletShot(gunData, 'revolver');
        const payload = bulletShotPayload(shot);
        payload.fan = !!isFan;
        broadcastFireEvent('revolver', payload);
        g.chambers[idx] = 'SPENT';
        runRevolverFireAnimation(gunData, isFan, false);
        refreshRevolverAmmoState(gunData);
        updateAmmoUI();

        if (!state.thirdPerson) {
            fpRecoilOffset.y += isFan ? 0.05 : 0.075;
            fpRecoilOffset.z += isFan ? 0.09 : 0.14;
            fpRecoilPitch -= isFan ? 0.14 : 0.22;
        }
    } else {
        gunAudio.playDryClick();
        broadcastFireEvent('revolver', { dry: 1, fan: !!isFan });
        runRevolverFireAnimation(gunData, isFan, true);
    }
}

let revolverFanTimer = null;
function isRevolverFanning() {
    return revolverFanTimer !== null;
}

function revolverHasLiveRounds() {
    if (!isRevolverHeldNow()) return false;
    return heldRevolverModel.userData.gun.chambers.indexOf('LIVE') >= 0;
}
function startRevolverFanning() {
    stopRevolverFanning();
    if (!isRevolverHeldNow()) return;
    if (equipAnim.state !== 'idle') return;
    if (pvp.isDown || duelFreezeMovement) return;
    const g = heldRevolverModel.userData.gun;
    if (g.reloading || revolverReloadAnim.active) return;
    if (revolverInspectAnim.active) cancelRevolverInspect();
    if (!revolverHasLiveRounds()) {
        gunAudio.playDryClick();
        return;
    }
    g.fanning = true;
    tryFireRevolver(true);
    revolverFanTimer = setInterval(
        () => {
            if (!isRevolverHeldNow() || pvp.isDown || duelFreezeMovement) {
                stopRevolverFanning();
                return;
            }
            if (heldRevolverModel.userData.gun.reloading || revolverReloadAnim.active) {
                stopRevolverFanning();
                return;
            }

            if (!revolverHasLiveRounds()) {
                stopRevolverFanning();
                return;
            }
            tryFireRevolver(true);
        },
        Math.round(REVOLVER_CONFIG.fanCooldown * 1000)
    );
}
function stopRevolverFanning() {
    if (revolverFanTimer) {
        clearInterval(revolverFanTimer);
        revolverFanTimer = null;
    }
    if (typeof heldRevolverModel !== 'undefined' && heldRevolverModel) heldRevolverModel.userData.gun.fanning = false;
}

const REVOLVER_RELOAD_PHASES_LOADED = [
    { name: 'latch', dur: 0.16 },
    { name: 'swing_out', dur: 0.26 },
    { name: 'eject', dur: 0.34 },
    { name: 'clip_in', dur: 0.44 },
    { name: 'swing_in', dur: 0.28 },
    { name: 'settle', dur: 0.32 },
];

const REVOLVER_RELOAD_PHASES_EMPTY = [
    { name: 'latch', dur: 0.12 },
    { name: 'swing_out', dur: 0.22 },
    { name: 'clip_in', dur: 0.4 },
    { name: 'swing_in', dur: 0.22 },
    { name: 'settle', dur: 0.2 },
];

const revolverReloadAnim = {
    active: false,
    phases: REVOLVER_RELOAD_PHASES_LOADED,
    phaseIndex: 0,
    phase: 'idle',
    t: 0,
    progress: 0,
    gunData: null,
    wasEmpty: false,
    ejected: false,
    clipApplied: false,
    latchSound: false,
    openSound: false,
    closeSound: false,
};

const revolverEjectedClips = [];
function spawnRevolverEjectedClip(gunData) {
    const src = gunData.moonClipGroup;
    if (!src) return;
    const clip = src.clone(true);

    clip.traverse((o) => {
        if (o.name === 'revBullet') o.visible = false;
    });
    clip.visible = true;
    const wp = new THREE.Vector3(),
        wq = new THREE.Quaternion(),
        ws = new THREE.Vector3();
    src.updateWorldMatrix(true, false);
    src.matrixWorld.decompose(wp, wq, ws);
    clip.position.copy(wp);
    clip.quaternion.copy(wq);
    clip.scale.copy(ws);
    scene.add(clip);

    const leftDir = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
    const vel = leftDir.multiplyScalar(1.1).add(new THREE.Vector3(0, 0.9, 0));
    revolverEjectedClips.push({
        mesh: clip,
        vel,
        spin: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9),
        life: 1.4,
    });
}
function updateRevolverEjectedClips(delta) {
    for (let i = revolverEjectedClips.length - 1; i >= 0; i--) {
        const c = revolverEjectedClips[i];
        c.life -= delta;
        c.vel.y -= 9.8 * delta;
        c.mesh.position.addScaledVector(c.vel, delta);
        c.mesh.rotation.x += c.spin.x * delta;
        c.mesh.rotation.y += c.spin.y * delta;
        c.mesh.rotation.z += c.spin.z * delta;
        if (c.life <= 0) {
            scene.remove(c.mesh);
            revolverEjectedClips.splice(i, 1);
        }
    }
}

function triggerRevolverReload() {
    const gunData = heldRevolverModel.userData;
    const g = gunData.gun;
    if (revolverInspectAnim.active) cancelRevolverInspect();
    if (revolverReloadAnim.active || g.firing) return;
    let live = 0;
    for (const c of g.chambers) if (c === 'LIVE') live++;
    if (live >= REVOLVER_CHAMBERS) return;
    if (!canReloadWithReserve(g, REVOLVER_CHAMBERS - live)) {
        gunAudio.playDryClick();
        return;
    }

    stopRevolverFanning();

    const noLiveRounds = !g.chambers.some((c) => c === 'LIVE');
    revolverReloadAnim.wasEmpty = noLiveRounds;
    revolverReloadAnim.phases = noLiveRounds ? REVOLVER_RELOAD_PHASES_EMPTY : REVOLVER_RELOAD_PHASES_LOADED;
    revolverReloadAnim.active = true;
    revolverReloadAnim.phaseIndex = 0;
    revolverReloadAnim.phase = revolverReloadAnim.phases[0].name;
    revolverReloadAnim.t = 0;
    revolverReloadAnim.progress = 0;
    revolverReloadAnim.gunData = gunData;
    revolverReloadAnim.ejected = false;
    revolverReloadAnim.clipApplied = false;
    revolverReloadAnim.latchSound = false;
    revolverReloadAnim.openSound = false;
    revolverReloadAnim.closeSound = false;
    g.reloading = true;
    broadcastReloadEvent('revolver', !noLiveRounds);
}

function stepRevolverReloadVisual(gunData, st, mesh) {
    const g = gunData.gun;
    const ph = st.phase,
        p = st.progress;
    switch (ph) {
        case 'latch':
            g.latchPush = easeInOutQuad(p);
            g.craneOpen = 0;
            break;
        case 'swing_out':
            g.latchPush = 1 - p * 0.6;
            g.craneOpen = revEaseOutCubic(p);
            break;
        case 'eject':
            g.latchPush = 0.4 * (1 - p);
            g.craneOpen = 1;

            g.ejectPush = p < 0.45 ? revEaseOutCubic(p / 0.45) : Math.max(0, 1 - (p - 0.45) / 0.55);
            break;
        case 'clip_in':
            g.latchPush = 0;
            g.craneOpen = 1;
            g.ejectPush = 0;
            break;
        case 'swing_in':
            g.latchPush = 0;
            g.craneOpen = 1 - revEaseOutCubic(p);
            g.ejectPush = 0;
            break;
        default:
            g.latchPush = 0;
            g.craneOpen = 0;
            g.ejectPush = 0;
            break;
    }

    if (mesh) setRevolverHandClipVisible(mesh, revolverHandClipShown(st), gunData);
    applyRevolverTransforms(gunData);
}

const REVOLVER_HAND_CLIP_AIM = new THREE.Vector3(-0.444, -0.766, -0.465).normalize();
const REVOLVER_HAND_CLIP_REACH = 0.11;

function setRevolverHandClipVisible(mesh, visible, gunData) {
    const data = mesh.userData;
    if (!visible) {
        if (data.revolverHandClip) data.revolverHandClip.visible = false;
        return;
    }
    if (!data.revolverHandClip) {
        if (!gunData || !gunData.moonClipGroup || !data.gunAttachPoints) return;

        const clip = gunData.moonClipGroup.clone(true);
        clip.traverse((o) => {
            o.visible = true;
        });
        clip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), REVOLVER_HAND_CLIP_AIM);
        clip.position.copy(REVOLVER_HAND_CLIP_AIM).multiplyScalar(REVOLVER_HAND_CLIP_REACH);

        clip.scale.setScalar(REVOLVER_SCALE);
        data.revolverHandClip = clip;
        data.gunAttachPoints[HAND_IDX_LEFT].add(clip);
    }
    data.revolverHandClip.visible = true;
}

function revolverHandClipShown(st) {
    if (st.phase === 'eject') return st.progress >= 0.55;
    if (st.phase === 'clip_in') return st.progress < 0.8;
    return false;
}

function revolverReloadTiltFor(st) {
    switch (st.phase) {
        case 'latch':
            return easeInOutQuad(st.progress) * REVOLVER_RELOAD_TILT_MAX;
        case 'swing_out':
        case 'eject':
        case 'clip_in':
        case 'swing_in':
            return REVOLVER_RELOAD_TILT_MAX;
        default:
            return (1 - easeInOutQuad(st.progress)) * REVOLVER_RELOAD_TILT_MAX;
    }
}

function updateRevolverReloadAnimation(delta) {
    if (!revolverReloadAnim.active) return;
    const gunData = revolverReloadAnim.gunData;
    if (!gunData || !isRevolverHeldNow()) {
        abortRevolverReload();
        return;
    }
    const g = gunData.gun;
    const phases = revolverReloadAnim.phases;
    const phase = phases[revolverReloadAnim.phaseIndex];
    revolverReloadAnim.t += delta;
    const p = Math.min(1, revolverReloadAnim.t / phase.dur);
    revolverReloadAnim.progress = p;

    reloadGunTilt = revolverReloadTiltFor(revolverReloadAnim);

    if (phase.name === 'latch' && !revolverReloadAnim.latchSound && p >= 0.5) {
        revolverReloadAnim.latchSound = true;
        playRevolverLatchSound();
    }
    if (phase.name === 'swing_out' && !revolverReloadAnim.openSound && p >= 0.75) {
        revolverReloadAnim.openSound = true;
        playRevolverSwingSound();
    }

    if (revolverReloadAnim.wasEmpty && phase.name === 'swing_out' && !revolverReloadAnim.ejected && p >= 0.85) {
        revolverReloadAnim.ejected = true;
        if (g.clipIn) spawnRevolverEjectedClip(gunData);
        g.clipIn = false;
        g.chambers = Array(REVOLVER_CHAMBERS).fill('EMPTY');
        refreshRevolverAmmoState(gunData);
        playRevolverEjectSound();
        updateAmmoUI();
    }
    if (phase.name === 'eject' && !revolverReloadAnim.ejected && p >= 0.42) {
        revolverReloadAnim.ejected = true;
        spawnRevolverEjectedClip(gunData);
        g.clipIn = false;
        g.chambers = Array(REVOLVER_CHAMBERS).fill('EMPTY');
        refreshRevolverAmmoState(gunData);
        playRevolverEjectSound();
        updateAmmoUI();
    }
    if (phase.name === 'clip_in' && !revolverReloadAnim.clipApplied && p >= 0.8) {
        revolverReloadAnim.clipApplied = true;
        const need = REVOLVER_CHAMBERS;
        const grant = isReserveLimited() ? duelReserveGrantable(g, need) : need;
        duelReserveConsume(g, grant);
        g.chambers = Array(REVOLVER_CHAMBERS).fill('EMPTY');
        for (let i = 0; i < grant; i++) g.chambers[i] = 'LIVE';
        g.currentChamber = REVOLVER_CHAMBERS - 1;
        g.clipIn = true;
        refreshRevolverAmmoState(gunData);
        playRevolverClipInSound();
        updateAmmoUI();
    }
    if (phase.name === 'swing_in' && !revolverReloadAnim.closeSound && p >= 0.72) {
        revolverReloadAnim.closeSound = true;
        playRevolverSwingSound();
    }

    stepRevolverReloadVisual(gunData, revolverReloadAnim, player);

    if (p >= 1) {
        revolverReloadAnim.phaseIndex++;
        revolverReloadAnim.t = 0;
        revolverReloadAnim.progress = 0;
        if (revolverReloadAnim.phaseIndex >= phases.length) {
            revolverReloadAnim.active = false;
            revolverReloadAnim.phase = 'idle';
            g.reloading = false;
            g.craneOpen = 0;
            g.ejectPush = 0;
            g.latchPush = 0;
            reloadGunTilt = 0;
            setRevolverHandClipVisible(player, false);
            applyRevolverTransforms(gunData);
            updateAmmoUI();
            return;
        }
        revolverReloadAnim.phase = phases[revolverReloadAnim.phaseIndex].name;
    }
}

function abortRevolverReload() {
    const gunData = revolverReloadAnim.gunData;
    revolverReloadAnim.active = false;
    revolverReloadAnim.phase = 'idle';
    revolverReloadAnim.gunData = null;
    reloadGunTilt = 0;
    setRevolverHandClipVisible(player, false);
    if (gunData) {
        const g = gunData.gun;
        g.reloading = false;
        g.craneOpen = 0;
        g.ejectPush = 0;
        g.latchPush = 0;
        g.clipIn = true;

        applyRevolverTransforms(gunData);
    }
}
