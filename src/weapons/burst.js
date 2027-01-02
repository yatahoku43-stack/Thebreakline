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
    gmoGunKick(player, 'burst');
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
