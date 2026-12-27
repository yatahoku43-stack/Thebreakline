const WILDCAT = {
    fireCooldown: 0.06,
    magSize: 30,
    reserveAmmo: 120,
    reloadFlip: 1.0,
    reloadSwap: 2.0,

    recoilPerShot: (3.8304 * Math.PI) / 180,
    recoilMax: (104.832 * Math.PI) / 180,
    recoilRecoverSpeed: 5.0,
    recoilHold: 0.05,
};
const WILDCAT_MAG_DROP = 0.95;
const WILDCAT_BOLT_PULL = 0.16;

function isWildcatHeldNow() {
    return isHolding('wildcat');
}

function applyWildcatTransforms(gunData) {
    const g = gunData.gun;
    if (gunData.magGroup) {
        gunData.magGroup.position.y = gunData.magBaseY - g.magOut * WILDCAT_MAG_DROP;
        gunData.magGroup.rotation.y = g.magFlip * Math.PI;
        gunData.magGroup.visible = g.isMagIn;
    }
    if (gunData.boltHandle) gunData.boltHandle.position.z = gunData.boltBaseZ - g.boltPull * WILDCAT_BOLT_PULL;
    gunData.wildcatGroup.rotation.x = g.barrelTilt;
}

function runWildcatFireAnimation(gunData) {
    const g = gunData.gun;
    const token = (g.fireAnimToken || 0) + 1;
    g.fireAnimToken = token;
    const start = performance.now();
    const duration = 55;
    function step(now) {
        if (g.fireAnimToken !== token) return;
        const p = Math.min(1, (now - start) / duration);
        g.barrelTilt = p < 0.25 ? (p / 0.25) * 0.07 : (1 - (p - 0.25) / 0.75) * 0.07;
        applyWildcatTransforms(gunData);
        if (p >= 1) {
            g.barrelTilt = 0;
            applyWildcatTransforms(gunData);
        } else requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

const wildcatRecoil = { climb: 0, sinceShot: 999 };
function addWildcatRecoil() {
    const room = Math.max(0, WILDCAT.recoilMax - wildcatRecoil.climb);
    const add = Math.min(WILDCAT.recoilPerShot, room);
    if (add > 0) {
        state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch + add));
        wildcatRecoil.climb += add;
    }
    wildcatRecoil.sinceShot = 0;
}
function updateWildcatRecoil(delta) {
    if (wildcatRecoil.climb <= 0.00001) {
        wildcatRecoil.climb = 0;
        return;
    }
    wildcatRecoil.sinceShot += delta;
    if (wildcatRecoil.sinceShot < WILDCAT.recoilHold) return;
    const back = wildcatRecoil.climb * smoothK(delta, WILDCAT.recoilRecoverSpeed);
    wildcatRecoil.climb -= back;
    state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch - back));
}

function resetWildcatRecoil() {
    wildcatRecoil.climb = 0;
    wildcatRecoil.sinceShot = 999;
}

function tryFireWildcat() {
    if (pvp.isDown || duelFreezeMovement) return;
    const gunData = heldWildcatModel.userData;
    const g = gunData.gun;
    if (g.reloading || wildcatReloadAnim.active) return;
    if (equipAnim.state !== 'idle') return;
    const now = performance.now() / 1000;
    if (now - g.lastFireTime < WILDCAT.fireCooldown) return;

    if (g.magAmmo <= 0) {
        if (now - g.lastFireTime > 0.25) {
            gunAudio.playDryClick();
            g.lastFireTime = now;
        }
        return;
    }
    g.lastFireTime = now;
    g.magAmmo--;

    gunAudio.playGunshot();
    triggerMuzzleFlashFX(gunData);
    crosshairKick = 10;
    addWeaponBloom('wildcat');
    const shot = fireBulletShot(gunData, 'wildcat');
    broadcastFireEvent('wildcat', bulletShotPayload(shot));
    runWildcatFireAnimation(gunData);
    addWildcatRecoil();
    updateAmmoUI();
    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.018;
        fpRecoilOffset.z += 0.03;
        fpRecoilPitch -= 0.045;
    }
}

const WILDCAT_RELOAD_PHASES_FLIP = [
    { name: 'tilt_in', dur: 0.12 },
    { name: 'release', dur: 0.13 },
    { name: 'flip', dur: 0.35 },
    { name: 'insert', dur: 0.22 },
    { name: 'tilt_out', dur: 0.18 },
];

const WILDCAT_RELOAD_PHASES_SWAP = [
    { name: 'tilt_in', dur: 0.16 },
    { name: 'release', dur: 0.16 },
    { name: 'drop', dur: 0.34 },
    { name: 'take', dur: 0.44 },
    { name: 'insert', dur: 0.42 },
    { name: 'charge', dur: 0.24 },
    { name: 'tilt_out', dur: 0.24 },
];

const wildcatReloadAnim = {
    active: false,
    phases: WILDCAT_RELOAD_PHASES_FLIP,
    phaseIndex: 0,
    phase: 'idle',
    t: 0,
    progress: 0,
    gunData: null,
    isFlip: true,
    dropped: false,
    ammoApplied: false,
    clickSound: false,
    boltSound: false,
};

const wildcatDroppedMags = [];
function spawnWildcatDroppedMag(gunData) {
    const src = gunData.magGroup;
    if (!src) return;
    const mag = src.clone(true);
    mag.visible = true;
    const wp = new THREE.Vector3(),
        wq = new THREE.Quaternion(),
        ws = new THREE.Vector3();
    src.updateWorldMatrix(true, false);
    src.matrixWorld.decompose(wp, wq, ws);
    mag.position.copy(wp);
    mag.quaternion.copy(wq);
    mag.scale.copy(ws);
    scene.add(mag);
    const leftDir = new THREE.Vector3(Math.cos(state.yaw), 0, -Math.sin(state.yaw));
    wildcatDroppedMags.push({
        mesh: mag,
        vel: leftDir.multiplyScalar(0.5).add(new THREE.Vector3(0, 0.3, 0)),
        spin: new THREE.Vector3((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7),
        life: 1.6,
    });
}
function updateWildcatDroppedMags(delta) {
    for (let i = wildcatDroppedMags.length - 1; i >= 0; i--) {
        const c = wildcatDroppedMags[i];
        c.life -= delta;
        c.vel.y -= 9.8 * delta;
        c.mesh.position.addScaledVector(c.vel, delta);
        c.mesh.rotation.x += c.spin.x * delta;
        c.mesh.rotation.y += c.spin.y * delta;
        c.mesh.rotation.z += c.spin.z * delta;
        if (c.life <= 0) {
            scene.remove(c.mesh);
            wildcatDroppedMags.splice(i, 1);
        }
    }
}

function triggerWildcatReload() {
    const gunData = heldWildcatModel.userData;
    const g = gunData.gun;
    if (wildcatReloadAnim.active) return;
    if (g.magAmmo >= g.maxAmmo) return;
    if (!canReloadWithReserve(g, g.maxAmmo - g.magAmmo)) {
        gunAudio.playDryClick();
        return;
    }

    stopAutoFireHold();

    const isFlip = g.reloadCount % 2 === 0;
    wildcatReloadAnim.isFlip = isFlip;
    wildcatReloadAnim.phases = isFlip ? WILDCAT_RELOAD_PHASES_FLIP : WILDCAT_RELOAD_PHASES_SWAP;
    wildcatReloadAnim.active = true;
    wildcatReloadAnim.phaseIndex = 0;
    wildcatReloadAnim.phase = wildcatReloadAnim.phases[0].name;
    wildcatReloadAnim.t = 0;
    wildcatReloadAnim.progress = 0;
    wildcatReloadAnim.gunData = gunData;
    wildcatReloadAnim.dropped = false;
    wildcatReloadAnim.ammoApplied = false;
    wildcatReloadAnim.clickSound = false;
    wildcatReloadAnim.boltSound = false;
    g.reloading = true;
    broadcastReloadEvent('wildcat', isFlip);
}

function stepWildcatReloadVisual(gunData, st) {
    const g = gunData.gun;
    switch (st.phase) {
        case 'tilt_in':
            g.magOut = 0;
            g.boltPull = 0;
            break;
        case 'release':
            g.magOut = revEaseOutCubic(st.progress);
            break;
        case 'flip':
            g.magOut = 1;

            g.magFlip =
                (st.magFlipFrom || 0) +
                ((st.magFlipTo || 1) - (st.magFlipFrom || 0)) * easeInOutQuad(Math.min(1, st.progress / 0.75));
            break;
        case 'drop':
            g.magOut = 1;
            break;
        case 'take':
            g.magOut = 1;
            break;
        case 'insert':
            g.magOut = 1 - revEaseOutCubic(st.progress);
            break;
        case 'charge':
            g.magOut = 0;
            g.boltPull =
                st.progress < 0.45 ? revEaseOutCubic(st.progress / 0.45) : Math.max(0, 1 - (st.progress - 0.45) / 0.55);
            break;
        default:
            g.magOut = 0;
            g.boltPull = 0;
            break;
    }
    applyWildcatTransforms(gunData);
}

const WILDCAT_RELOAD_TILT_MAX = 0.42;
function wildcatReloadTiltFor(st) {
    switch (st.phase) {
        case 'tilt_in':
            return easeInOutQuad(st.progress) * WILDCAT_RELOAD_TILT_MAX;
        case 'tilt_out':
            return (1 - easeInOutQuad(st.progress)) * WILDCAT_RELOAD_TILT_MAX;
        case 'idle':
            return 0;
        default:
            return WILDCAT_RELOAD_TILT_MAX;
    }
}

function updateWildcatReloadAnimation(delta) {
    if (!wildcatReloadAnim.active) return;
    const gunData = wildcatReloadAnim.gunData;
    if (!gunData || !isWildcatHeldNow()) {
        abortWildcatReload();
        return;
    }
    const g = gunData.gun;
    const phases = wildcatReloadAnim.phases;
    const phase = phases[wildcatReloadAnim.phaseIndex];
    wildcatReloadAnim.t += delta;
    const p = Math.min(1, wildcatReloadAnim.t / phase.dur);
    wildcatReloadAnim.progress = p;
    reloadGunTilt = wildcatReloadTiltFor(wildcatReloadAnim);

    if (phase.name === 'release' && !wildcatReloadAnim.clickSound && p >= 0.35) {
        wildcatReloadAnim.clickSound = true;
        gunAudio.playMechanicalSnap(false);
    }
    if (phase.name === 'drop' && !wildcatReloadAnim.dropped && p >= 0.25) {
        wildcatReloadAnim.dropped = true;
        spawnWildcatDroppedMag(gunData);
        g.isMagIn = false;
        applyWildcatTransforms(gunData);
    }
    if (phase.name === 'take' && !g.isMagIn && p >= 0.45) {
        g.isMagIn = true;
        g.magFlip = 0;
        g.magSide = 0;
        applyWildcatTransforms(gunData);
    }
    if (phase.name === 'insert' && !wildcatReloadAnim.ammoApplied && p >= 0.85) {
        wildcatReloadAnim.ammoApplied = true;
        const need = g.maxAmmo - g.magAmmo;
        const grant = isReserveLimited() ? duelReserveGrantable(g, need) : need;
        duelReserveConsume(g, grant);
        g.magAmmo = Math.min(g.maxAmmo, g.magAmmo + grant);
        gunAudio.playMechanicalSnap(true);
        updateAmmoUI();
    }
    if (phase.name === 'charge' && !wildcatReloadAnim.boltSound && p >= 0.5) {
        wildcatReloadAnim.boltSound = true;
        gunAudio.playMechanicalSnap(true);
    }

    stepWildcatReloadVisual(gunData, wildcatReloadAnim);

    if (p >= 1) {
        wildcatReloadAnim.phaseIndex++;
        wildcatReloadAnim.t = 0;
        wildcatReloadAnim.progress = 0;
        if (wildcatReloadAnim.phaseIndex >= phases.length) {
            if (wildcatReloadAnim.isFlip) {
                g.magSide = 1 - g.magSide;
                g.magFlip = g.magSide;
            }
            g.reloadCount++;
            wildcatReloadAnim.active = false;
            wildcatReloadAnim.phase = 'idle';
            g.reloading = false;
            g.magOut = 0;
            g.boltPull = 0;
            g.isMagIn = true;
            reloadGunTilt = 0;
            applyWildcatTransforms(gunData);
            updateAmmoUI();
            return;
        }

        wildcatReloadAnim.phase = phases[wildcatReloadAnim.phaseIndex].name;
        if (wildcatReloadAnim.phase === 'flip') {
            wildcatReloadAnim.magFlipFrom = g.magSide;
            wildcatReloadAnim.magFlipTo = 1 - g.magSide;
        }
    }
}

function abortWildcatReload() {
    const gunData = wildcatReloadAnim.gunData;
    wildcatReloadAnim.active = false;
    wildcatReloadAnim.phase = 'idle';
    wildcatReloadAnim.gunData = null;
    reloadGunTilt = 0;
    if (gunData) {
        const g = gunData.gun;
        g.reloading = false;
        g.magOut = 0;
        g.boltPull = 0;
        g.isMagIn = true;
        g.magFlip = g.magSide;
        applyWildcatTransforms(gunData);
    }
}

const WILDCAT_HAND_POSES = {
    mag_grab: {
        shoulderAngle: -0.95,
        shoulderYaw: 0.86,
        elbowAngle: 0.92,
        elbowYaw: 1.1,
        wristAngle: 0.2,
        wristYaw: 0.1,
    },

    mag_out: {
        shoulderAngle: -0.6,
        shoulderYaw: 0.7,
        elbowAngle: 1.1,
        elbowYaw: 0.7,
        wristAngle: 0.15,
        wristYaw: 0.35,
    },

    mag_flip: {
        shoulderAngle: -0.66,
        shoulderYaw: 0.74,
        elbowAngle: 1.02,
        elbowYaw: 0.8,
        wristAngle: -0.3,
        wristYaw: 0.9,
    },

    mag_take: {
        shoulderAngle: -0.4,
        shoulderYaw: 0.62,
        elbowAngle: 1.16,
        elbowYaw: 0.48,
        wristAngle: 0.1,
        wristYaw: 0.62,
    },

    mag_insert: {
        shoulderAngle: -0.98,
        shoulderYaw: 0.9,
        elbowAngle: 0.86,
        elbowYaw: 1.16,
        wristAngle: 0.14,
        wristYaw: 0.06,
    },

    bolt_pull: {
        shoulderAngle: -1.22,
        shoulderYaw: 0.66,
        elbowAngle: 0.62,
        elbowYaw: 1.34,
        wristAngle: 0.08,
        wristYaw: -0.22,
    },
};
function getWildcatReloadOffHandBlend(st, restPose) {
    const P = WILDCAT_HAND_POSES;
    const pr = Math.min(1, Math.max(0, st.progress));
    switch (st.phase) {
        case 'tilt_in':
            return { a: restPose, b: P.mag_grab, mix: pr };
        case 'release':
            return { a: P.mag_grab, b: P.mag_out, mix: pr };
        case 'flip':
            return pr < 0.6
                ? { a: P.mag_out, b: P.mag_flip, mix: pr / 0.6 }
                : { a: P.mag_flip, b: P.mag_insert, mix: (pr - 0.6) / 0.4 };
        case 'drop':
            return { a: P.mag_out, b: P.mag_take, mix: pr };
        case 'take':
            return { a: P.mag_take, b: P.mag_take, mix: 0 };
        case 'insert':
            return { a: P.mag_take, b: P.mag_insert, mix: pr };
        case 'charge':
            return { a: P.mag_insert, b: P.bolt_pull, mix: Math.min(1, pr / 0.5) };
        default:
            return { a: P.mag_insert, b: restPose, mix: pr };
    }
}
function getWildcatReloadStateFor(mesh, isWildcatEquipped) {
    if (!isWildcatEquipped) return null;
    if (mesh === player) return wildcatReloadAnim.active ? wildcatReloadAnim : null;
    const entry = findRemoteEntryByMesh(mesh);
    if (entry && entry.wildcatReload && entry.wildcatReload.active) return entry.wildcatReload;
    return null;
}

function startRemoteWildcatReload(entry, gunData, isFlip) {
    const st = entry.wildcatReload;
    if (!st) return;
    st.active = true;
    st.isFlip = !!isFlip;
    st.phases = isFlip ? WILDCAT_RELOAD_PHASES_FLIP : WILDCAT_RELOAD_PHASES_SWAP;
    st.phaseIndex = 0;
    st.phase = st.phases[0].name;
    st.t = 0;
    st.progress = 0;
    st.dropped = false;
    if (gunData) gunData.gun.reloading = true;
}

function updateRemoteWildcatReloadAnimations(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        if (!entry || !entry.wildcatReload || !entry.wildcatReload.active) continue;
        updateRemoteWildcatReload(entry, delta);
    }
}

function updateRemoteWildcatReload(entry, delta) {
    const st = entry.wildcatReload;
    const model = entry.weaponModel;
    if (!model || !model.userData || !model.userData.isWildcat || entry.weaponKey !== 'wildcat') {
        st.active = false;
        st.phase = 'idle';
        entry.reloadGunTilt = 0;
        return;
    }
    const gunData = model.userData;
    const g = gunData.gun;
    const phases = st.phases || WILDCAT_RELOAD_PHASES_FLIP;
    const phase = phases[st.phaseIndex];
    st.t += delta;
    const p = Math.min(1, st.t / phase.dur);
    st.progress = p;
    entry.reloadGunTilt = wildcatReloadTiltFor(st);

    if (phase.name === 'drop' && !st.dropped && p >= 0.25) {
        st.dropped = true;
        g.isMagIn = false;
    }
    if (phase.name === 'take' && !g.isMagIn && p >= 0.45) {
        g.isMagIn = true;
        g.magFlip = 0;
        g.magSide = 0;
    }
    stepWildcatReloadVisual(gunData, st);

    if (p >= 1) {
        st.phaseIndex++;
        st.t = 0;
        st.progress = 0;
        if (st.phaseIndex >= phases.length) {
            if (st.isFlip) {
                g.magSide = 1 - g.magSide;
                g.magFlip = g.magSide;
            }
            st.active = false;
            st.phase = 'idle';
            g.reloading = false;
            g.magOut = 0;
            g.boltPull = 0;
            g.isMagIn = true;
            entry.reloadGunTilt = 0;
            applyWildcatTransforms(gunData);
            return;
        }
        st.phase = phases[st.phaseIndex].name;
        if (st.phase === 'flip') {
            st.magFlipFrom = g.magSide;
            st.magFlipTo = 1 - g.magSide;
        }
    }
}
