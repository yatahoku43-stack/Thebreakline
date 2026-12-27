const burstState = { remaining: 0, nextT: 0, cooldown: 0, hold: false };

function tryFireBurst() {
    if (!isHolding('burst') || pvp.isDown || duelFreezeMovement) return;
    if (burstState.remaining > 0 || burstState.cooldown > 0) return;
    if (reloadAnim.active || equipAnim.state !== 'idle') return;
    const g = heldBurstModel.userData.gun;
    if (!g.isMagIn || g.magAmmo <= 0) {
        gunAudio.playDryClick();
        burstState.cooldown = BURST.burstDelay;
        return;
    }
    burstState.remaining = BURST.shots;
    burstState.nextT = 0;
    updateBurst(0);
}
function fireBurstShot() {
    const gunData = heldBurstModel.userData;
    const g = gunData.gun;
    if (!g.isMagIn || g.magAmmo <= 0) {
        gunAudio.playDryClick();
        return false;
    }
    g.magAmmo--;
    gunAudio.playGunshot();
    triggerMuzzleFlashFX(gunData);
    crosshairKick = 10;
    addWeaponBloom('burst');
    const shot = fireBulletShot(gunData, 'burst');
    broadcastFireEvent('burst', bulletShotPayload(shot));
    g.recoilKick = 1.0;
    runARRecoilAnimation(gunData);
    updateAmmoUI();
    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.022;
        fpRecoilOffset.z += 0.04;
        fpRecoilPitch -= 0.05;
    }
    return true;
}
function updateBurst(delta) {
    if (burstState.cooldown > 0) burstState.cooldown = Math.max(0, burstState.cooldown - delta);
    if (!isHolding('burst') || pvp.isDown || reloadAnim.active) {
        burstState.remaining = 0;
        burstState.hold = burstState.hold && isHolding('burst');
        return;
    }
    if (burstState.remaining > 0) {
        burstState.nextT -= delta;
        let guard = 4;
        while (burstState.remaining > 0 && burstState.nextT <= 1e-6 && guard-- > 0) {
            const ok = fireBurstShot();
            burstState.remaining = ok ? burstState.remaining - 1 : 0;
            burstState.nextT += BURST.shotInterval;
            if (burstState.remaining === 0) burstState.cooldown = BURST.burstDelay;
        }
    } else if (burstState.hold && burstState.cooldown <= 0) {
        tryFireBurst();
    }
}

function poseUziHandMag(mesh) {
    const gd = mesh.userData.heldGun && mesh.userData.heldGun.userData;
    const st = uziReloadStateOf(mesh);
    if (!st || !st.handMag || !gd || !gd.magGroup) return;
    mesh.updateMatrixWorld(true);
    gd.magGroup.getWorldQuaternion(_uziQ);
    const A = UZI_HAND_MAG_ALIGN;
    const w = Math.max(0, Math.min(1, (st.t - A.from) / (A.to - A.from)));
    if (w < 1) {
        mesh.getWorldQuaternion(_uziQUp);
        _uziQ.copy(_uziQUp.slerp(_uziQ, w * w * (3 - 2 * w)));
    }
    mesh.userData.gunAttachPoints[HAND_IDX_RIGHT].getWorldPosition(_uziP);
    _uziV.copy(UZI_MAG_PALM_LOCAL).applyQuaternion(_uziQ);
    st.handMag.position.copy(_uziP).sub(_uziV);
    st.handMag.quaternion.copy(_uziQ);
    st.handMag.visible = mesh.visible !== false;
}
function spawnUziHandMag(st, gd) {
    const m = buildUziMagazine(gd.magMats.magMat, gd.magMats.plateMat);
    m.scale.setScalar(1);
    scene.add(m);
    st.handMag = m;
}
function uziTiltAt(t) {
    const T = UZI_RELOAD_T,
        M = UZI_RELOAD_TILT.mag,
        N = UZI_RELOAD_TILT.knob;
    const ease = (u) => {
        u = Math.max(0, Math.min(1, u));
        return u * u * (3 - 2 * u);
    };
    if (t < T.tiltIn) {
        const k = ease(t / T.tiltIn);
        return { roll: M.roll * k, pitch: M.pitch * k };
    }
    if (t < T.knobTilt) return { roll: M.roll, pitch: M.pitch };
    if (t < T.knobTiltEnd) {
        const k = ease((t - T.knobTilt) / (T.knobTiltEnd - T.knobTilt));
        return { roll: M.roll + (N.roll - M.roll) * k, pitch: M.pitch + (N.pitch - M.pitch) * k };
    }
    if (t < T.tiltOut) return { roll: N.roll, pitch: N.pitch };
    const k = 1 - ease((t - T.tiltOut) / (UZI.reloadDuration - T.tiltOut));
    return { roll: N.roll * k, pitch: N.pitch * k };
}

function dropUziMag(gd, mesh) {
    const m = buildUziMagazine(gd.magMats.magMat, gd.magMats.plateMat);
    gd.magGroup.updateWorldMatrix(true, false);
    gd.magGroup.matrixWorld.decompose(m.position, m.quaternion, m.scale);
    m.visible = mesh.visible !== false;
    scene.add(m);
    const yaw = mesh === player ? state.yaw : mesh.rotation.y;
    const rightDir = new THREE.Vector3(-Math.cos(yaw), 0, Math.sin(yaw));
    wildcatDroppedMags.push({
        mesh: m,
        vel: rightDir.multiplyScalar(0.25).add(new THREE.Vector3(0, -1.2, 0)),
        spin: new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, -2 - Math.random() * 2),
        life: 1.2,
    });
}

function stepUziReload(st, mesh, gd, delta, isLocal) {
    st.t += delta;
    const t = st.t,
        T = UZI_RELOAD_T,
        g = gd.gun;
    const tilt = uziTiltAt(t);
    gd.tiltGroup.rotation.set(tilt.pitch, 0, tilt.roll);
    if (!st.clicked && t >= T.release) {
        st.clicked = true;
        if (isLocal) gunAudio.playMechanicalSnap(false);
    }

    if (t < T.drop) {
        g.isMagIn = true;
        g.magOut = 0;
    } else if (t < T.seated) {
        if (!st.tossed) {
            st.tossed = true;
            dropUziMag(gd, mesh);
        }
        g.isMagIn = false;
        if (!st.handMag && t >= T.take) spawnUziHandMag(st, gd);
    } else if (!st.seated) {
        st.seated = true;
        removeUziHandMag(st);
        g.isMagIn = true;
        g.magOut = 0;
        if (isLocal) {
            const need = g.maxAmmo - g.magAmmo;
            const grant = isReserveLimited() ? duelReserveGrantable(g, need) : need;
            duelReserveConsume(g, grant);
            g.magAmmo = Math.min(g.maxAmmo, g.magAmmo + grant);
            gunAudio.playMechanicalSnap(true);
            updateAmmoUI();
        }
    }

    if (t < T.knobPullStart) g.knobPull = 0;
    else if (t < T.knobPullEnd) {
        const u = (t - T.knobPullStart) / (T.knobPullEnd - T.knobPullStart);
        g.knobPull = u * u * (3 - 2 * u);
    } else {
        g.knobPull = Math.max(0, 1 - (t - T.knobPullEnd) / 0.04);
        if (!st.released) {
            st.released = true;
            if (isLocal) gunAudio.playMechanicalSnap(true);
        }
    }
    applyUziTransforms(gd);
    if (t >= UZI.reloadDuration) finishUziReload(st, gd);
}
function finishUziReload(st, gd) {
    st.active = false;
    removeUziHandMag(st);
    if (!gd) return;
    const g = gd.gun;
    g.reloading = false;
    g.isMagIn = true;
    g.magOut = 0;
    g.knobPull = 0;
    gd.tiltGroup.rotation.set(0, 0, 0);
    applyUziTransforms(gd);
}
function cancelUziReload() {
    if (!uziReload.active) return;
    finishUziReload(uziReload, heldUziModel.userData);
}
function updateUzi(delta) {
    if (!uziReload.active) return;
    if (!isUziHeldNow() || pvp.isDown) {
        cancelUziReload();
        return;
    }
    stepUziReload(uziReload, player, heldUziModel.userData, delta, true);
    if (!uziReload.active) updateAmmoUI();
}

function roundRefillUzi(gd) {
    if (gd === heldUziModel.userData) cancelUziReload();
    const g = gd.gun;
    g.magAmmo = g.maxAmmo;
    g.isMagIn = true;
    g.reloading = false;
    g.firing = false;
    g.magOut = 0;
    g.knobPull = 0;
    applyUziTransforms(gd);
}

function startRemoteUziReload(entry, gd) {
    if (!entry.uziReload) entry.uziReload = { active: false, t: 0, handMag: null };
    beginUziReloadState(entry.uziReload);
    if (gd) gd.gun.reloading = true;
}
function updateRemoteUziReloads(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        const st = entry && entry.uziReload;
        if (!st || !st.active) continue;
        const model = entry.weaponModel;
        if (entry.weaponKey !== 'uzi' || !model || !model.userData.isUzi) {
            st.active = false;
            removeUziHandMag(st);
            continue;
        }
        stepUziReload(st, entry.mesh, model.userData, delta, false);
    }
}

function spawnRemoteBulletsFromEvent(data) {
    if (typeof data.bx !== 'number') return;
    const origin = new THREE.Vector3(data.bx, data.by, data.bz);
    const kind = data.weaponKind;
    if (Array.isArray(data.pd)) {
        for (const d of data.pd) {
            if (!Array.isArray(d)) continue;
            const dir = d.length >= 3 ? new THREE.Vector3(d[0], d[1], d[2]).normalize() : yawPitchToDir(d[0], d[1]);
            spawnBullet(origin, dir, kind, false, data.from, 1);
        }
        return;
    }
    if (typeof data.yw === 'number') {
        spawnBullet(origin, yawPitchToDir(data.yw, data.pt), kind, false, data.from, 1);
        return;
    }
    if (typeof data.dx !== 'number') return;
    spawnBullet(origin, new THREE.Vector3(data.dx, data.dy, data.dz).normalize(), kind, false, data.from, 1);
}

function playRemoteShotgunPumpVisual(entry, gunData) {
    if (entry.shotgunAction && entry.shotgunAction.active) return;
    startRemoteShotgunAction(entry, gunData, 'pump', SHOTGUN_PUMP_STEPS);
}
