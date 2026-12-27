function reloadGun() {
    if (pvp.isDown || duelFreezeMovement) return;
    if (isFrozenSelf()) return;
    if (!player.userData.heldGun) return;
    if (equipAnim.state !== 'idle') return;
    if (chtHeld()) {
        chtReload();
        return;
    }
    if (isHolding('knife')) return;
    if (isThrowableModel(player.userData.heldGun)) return;
    if (isWarHornModel(player.userData.heldGun)) return;
    if (isMedkitHeldNow()) return;
    if (isGrapplerHeldNow()) return;
    if (isOrbHeldNow()) return;
    if (isExoHeldNow()) {
        triggerExoReload();
        return;
    }
    if (isErifleHeldNow()) return;
    if (isShieldHeldNow()) return;
    if (isHolding('sniper')) {
        reloadRifle();
        return;
    }
    if (isHolding('shotgun')) {
        triggerShotgunFullReload();
        return;
    }
    if (isHolding('flaregun')) {
        triggerFlareReload();
        return;
    }
    if (isHolding('rpg')) {
        triggerRpgReload();
        return;
    }
    if (isHolding('kar98k')) {
        triggerKar98kReload();
        return;
    }
    if (isHolding('crossbow')) {
        triggerCrossbowReload();
        return;
    }
    if (isHolding('launcher')) {
        triggerGlReload();
        return;
    }
    if (isHolding('revolver')) {
        triggerRevolverReload();
        return;
    }
    if (isHolding('wildcat')) {
        triggerWildcatReload();
        return;
    }
    if (isHolding('uzi')) {
        triggerUziReload();
        return;
    }
    if (isHolding('epistol')) return;
    if (isHolding('dagger')) {
        triggerDaggerReload();
        return;
    }
    if (isHolding('gunblade')) return;
    if (isHolding('chainsaw')) return;
    if (isHolding('ar') || isHolding('burst') || isHolding('dmr')) {
        reloadAR();
        return;
    }
    if (!isHolding('glock')) return;
    const gunData = heldGunModel.userData;
    const g = gunData.gun;
    forceClearStuckGunFiring(gunData);
    if (g.firing || reloadAnim.active) return;
    if (g.isMagIn && g.magAmmo === g.maxAmmo && g.chamber === 'LIVE') return;

    if (!canReloadWithReserve(g, g.maxAmmo - g.magAmmo)) return;

    reloadAnim.active = true;
    reloadAnim.phase = 'tilt_in';
    reloadAnim.t = 0;
    reloadAnim.gunData = gunData;
    reloadAnim.isRifle = false;
    reloadAnim.isAR = false;
    reloadAnim.arRack = g.chamber !== 'LIVE';
    gmoStartReload('glock');
    broadcastReloadEvent('glock', g.chamber === 'LIVE');
}

function syncFpMagazinePosition(gunData) {}

function applyARTransforms(gunData) {
    const g = gunData.gun;

    gunData.boltGroup.position.z = -g.slidePos * 0.22;
    // 銃身は動かさない(撃つたびに銃身だけが傾いてブレて見えていた)。動くのはボルト(スライド)だけ
    gunData.barrelGroup.rotation.x = 0;
    gunData.barrelGroup.position.y = 0;
}

function ejectARCasing(gunData) {
    player.updateMatrixWorld(true);

    const localPos = new THREE.Vector3(0.13, 0.28, gunData.isDmr ? 0.12 : -0.14); // DMR は排莢口が前にある。後ろから出すと、のぞいた時に薬きょうが目の前を通る
    const worldPos = gunData.arGroup.localToWorld(localPos.clone());

    const casingGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.14, 10);
    const mesh = new THREE.Mesh(casingGeo, gunData.brassMat);
    mesh.rotation.x = Math.PI / 2;

    gunData.arGroup.getWorldQuaternion(mesh.quaternion);
    const worldScale = new THREE.Vector3();
    gunData.arGroup.getWorldScale(worldScale);
    mesh.scale.copy(worldScale);
    mesh.position.copy(worldPos);
    scene.add(mesh);

    const rightDir = new THREE.Vector3(1, 0, 0).applyQuaternion(
        gunData.arGroup.getWorldQuaternion(new THREE.Quaternion())
    );
    const upDir = new THREE.Vector3(0, 1, 0);
    const vel = rightDir.multiplyScalar(1.5 + Math.random() * 0.6).add(upDir.multiplyScalar(2.0 + Math.random() * 0.6));
    const rotVel = new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
    );

    activeCasings.push({ mesh, vel, rotVel, bounces: 0 });
    gunAudio.playShellBounce();
}

function runARRecoilAnimation(gunData) {
    const g = gunData.gun;
    g.firing = true;
    const start = performance.now();

    const fireIntervalMs = 60000 / AR_RPM;
    const duration = Math.max(40, Math.min(90, fireIntervalMs * 0.85));

    g.firingStartedAt = start;
    g.firingDuration = duration;
    let ejected = false;

    function step(now) {
        const p = Math.max(0, (now - start) / duration);
        if (p < 0.5) {
            g.slidePos = p * 2.0;
            if (g.slidePos > 0.2) g.barrelTilt = Math.min((g.slidePos - 0.2) * 0.18, 0.08);
            if (p > 0.28 && !ejected) {
                ejected = true;
                ejectARCasing(gunData);
            }
        } else if (p <= 1.0) {
            g.slidePos = (1.0 - p) * 2.0;
            if (g.slidePos < 0.3) g.barrelTilt = g.slidePos * 0.18;
        } else {
            if (!ejected) {
                ejected = true;
                ejectARCasing(gunData);
            }
            g.slidePos = 0;
            g.barrelTilt = 0;
            g.firing = false;
            applyARTransforms(gunData);
            return;
        }
        applyARTransforms(gunData);
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function tryFireAR() {
    if (pvp.isDown || duelFreezeMovement) return;
    const gunData = heldARModel.userData;
    const g = gunData.gun;

    if (g.firing && g.firingStartedAt && performance.now() - g.firingStartedAt >= (g.firingDuration || 0)) {
        g.firing = false;
        g.slidePos = 0;
        g.barrelTilt = 0;
    }
    if (g.slidePos > 0.05 || g.firing) return;
    if (reloadAnim.active) return;
    if (equipAnim.state !== 'idle') return;

    if (g.fireSelector === 0) {
        gunAudio.playDryClick();
        return;
    }

    if (!g.isMagIn || g.magAmmo <= 0) {
        const nowS = performance.now() / 1000;
        if (!(nowS - (g.lastDryClickAt || 0) < 0.25)) {
            gunAudio.playDryClick();
            g.lastDryClickAt = nowS;
        }
        return;
    }
    g.magAmmo--;
    gunAudio.playGunshot();
    triggerMuzzleFlashFX(gunData);
    crosshairKick = 12;
    addWeaponBloom('ar');
    const arShot = fireBulletShot(gunData, 'ar');
    broadcastFireEvent('ar', bulletShotPayload(arShot));
    g.recoilKick = 1.0;
    runARRecoilAnimation(gunData);
    gmoGunKick(player, 'ar');
    updateAmmoUI();

    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.03;
        fpRecoilOffset.z += 0.05;
        fpRecoilPitch -= 0.075;
    }
}

// DMR: セミオート。1回押すと1発(押しっぱなしでは連射しない)。連打しても DMR.fireInterval より速くは撃てない
const dmrState = { lastFire: -10 };
function tryFireDmr() {
    if (pvp.isDown || duelFreezeMovement) return;
    const gunData = heldDmrModel.userData;
    const g = gunData.gun;

    if (g.firing && g.firingStartedAt && performance.now() - g.firingStartedAt >= (g.firingDuration || 0)) {
        g.firing = false;
        g.slidePos = 0;
        g.barrelTilt = 0;
    }
    if (g.slidePos > 0.05 || g.firing) return;
    if (reloadAnim.active) return;
    if (equipAnim.state !== 'idle') return;

    if (!g.isMagIn || g.magAmmo <= 0) {
        const nowS = performance.now() / 1000;
        if (!(nowS - (g.lastDryClickAt || 0) < 0.25)) {
            gunAudio.playDryClick();
            g.lastDryClickAt = nowS;
        }
        return;
    }
    const now = performance.now() / 1000;
    if (now - dmrState.lastFire < DMR.fireInterval - 0.005) return;
    dmrState.lastFire = now;

    g.magAmmo--;
    gunAudio.playGunshot();
    triggerMuzzleFlashFX(gunData);
    crosshairKick = 16;
    addWeaponBloom('dmr');
    const shot = fireBulletShot(gunData, 'dmr');
    broadcastFireEvent('dmr', bulletShotPayload(shot));
    g.recoilKick = 1.0;
    runARRecoilAnimation(gunData);
    gmoGunKick(player, 'dmr');
    updateAmmoUI();

    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.045;
        fpRecoilOffset.z += 0.07;
        fpRecoilPitch -= 0.11;
    }
}

function startAutoFireHold() {
    stopAutoFireHold();
    if (chtHeld()) {
        cht.hold = true;
        return;
    }

    if (isHolding('burst')) {
        burstState.hold = true;
        return;
    }

    if (isHolding('lance')) {
        // 押している間、突き続ける
        const state = { kind: 'lance', rafId: null };
        arAutoFireActive = state;
        const tick = () => {
            if (arAutoFireActive !== state) return;
            if (!isLanceHeldNow() || pvp.isDown || duelFreezeMovement) {
                stopAutoFireHold();
                return;
            }
            tryLanceThrust();
            state.rafId = requestAnimationFrame(tick);
        };
        state.rafId = requestAnimationFrame(tick);
        return;
    }

    if (isHolding('wildcat')) {
        const intervalMs = Math.round(WILDCAT.fireCooldown * 1000);
        const state = { kind: 'wildcat', intervalMs, lastFireAt: performance.now(), rafId: null };
        arAutoFireActive = state;
        const tick = (now) => {
            if (arAutoFireActive !== state) return;
            if (!isWildcatHeldNow() || pvp.isDown || duelFreezeMovement) {
                stopAutoFireHold();
                return;
            }
            if (reloadAnim.active) {
                stopAutoFireHold();
                return;
            }

            let guard = 12;
            while (now - state.lastFireAt >= state.intervalMs && guard-- > 0) {
                state.lastFireAt += state.intervalMs;
                tryFireWildcat(state.lastFireAt / 1000);
            }
            state.rafId = requestAnimationFrame(tick);
        };
        state.rafId = requestAnimationFrame(tick);
        return;
    }

    if (isHolding('epistol')) {
        const state = {
            kind: 'epistol',
            intervalMs: EPISTOL.fireInterval * 1000,
            lastFireAt: performance.now(),
            rafId: null,
        };
        arAutoFireActive = state;
        const tick = (now) => {
            if (arAutoFireActive !== state) return;
            if (!isHolding('epistol') || pvp.isDown || duelFreezeMovement) {
                stopAutoFireHold();
                return;
            }
            let guard = 12;
            while (now - state.lastFireAt >= state.intervalMs && guard-- > 0) {
                state.lastFireAt += state.intervalMs;
                tryFireEpistol();
            }
            state.rafId = requestAnimationFrame(tick);
        };
        state.rafId = requestAnimationFrame(tick);
        return;
    }

    if (isHolding('erifle')) {
        const state = {
            kind: 'erifle',
            intervalMs: ERIFLE.fireInterval * 1000,
            lastFireAt: performance.now(),
            rafId: null,
        };
        arAutoFireActive = state;
        const tick = (now) => {
            if (arAutoFireActive !== state) return;
            if (!isErifleHeldNow() || pvp.isDown || duelFreezeMovement) {
                stopAutoFireHold();
                return;
            }
            let guard = 4;
            while (now - state.lastFireAt >= state.intervalMs && guard-- > 0) {
                state.lastFireAt += state.intervalMs;
                tryFireErifle(state.lastFireAt / 1000);
            }
            state.rafId = requestAnimationFrame(tick);
        };
        state.rafId = requestAnimationFrame(tick);
        return;
    }

    if (isHolding('exogun')) {
        const state = {
            kind: 'exogun',
            intervalMs: EXO.fireInterval * 1000,
            lastFireAt: performance.now(),
            rafId: null,
        };
        arAutoFireActive = state;
        const tick = (now) => {
            if (arAutoFireActive !== state) return;
            if (!isExoHeldNow() || pvp.isDown || duelFreezeMovement || exoState.rel.t >= 0) {
                stopAutoFireHold();
                return;
            }
            let guard = 6;
            while (now - state.lastFireAt >= state.intervalMs && guard-- > 0) {
                state.lastFireAt += state.intervalMs;
                tryFireExo(state.lastFireAt / 1000);
            }
            state.rafId = requestAnimationFrame(tick);
        };
        state.rafId = requestAnimationFrame(tick);
        return;
    }

    if (isHolding('uzi')) {
        const state = { kind: 'uzi', intervalMs: UZI.fireInterval * 1000, lastFireAt: performance.now(), rafId: null };
        arAutoFireActive = state;
        const tick = (now) => {
            if (arAutoFireActive !== state) return;
            if (!isUziHeldNow() || pvp.isDown || duelFreezeMovement) {
                stopAutoFireHold();
                return;
            }
            if (reloadAnim.active) {
                stopAutoFireHold();
                return;
            }
            let guard = 12;
            while (now - state.lastFireAt >= state.intervalMs && guard-- > 0) {
                state.lastFireAt += state.intervalMs;
                tryFireUzi();
            }
            state.rafId = requestAnimationFrame(tick);
        };
        state.rafId = requestAnimationFrame(tick);
        return;
    }

    if (!player.userData.heldGun || !isHolding('ar')) return;
    const gunData = heldARModel.userData;
    if (gunData.gun.fireSelector !== 2) return;
    const intervalMs = 60000 / AR_RPM;
    const state = { kind: 'ar', intervalMs, lastFireAt: performance.now(), rafId: null };
    arAutoFireActive = state;
    const tick = (now) => {
        if (arAutoFireActive !== state) return;

        if (!player.userData.heldGun || !isHolding('ar')) {
            stopAutoFireHold();
            return;
        }
        if (heldARModel.userData.gun.fireSelector !== 2) {
            stopAutoFireHold();
            return;
        }
        if (pvp.isDown || duelFreezeMovement) {
            stopAutoFireHold();
            return;
        }
        let guard = 12;
        while (now - state.lastFireAt >= state.intervalMs && guard-- > 0) {
            state.lastFireAt += state.intervalMs;
            tryFireAR();
        }
        state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
}

function toggleARFireMode() {
    if (!player.userData.heldGun || !isHolding('ar')) return;
    const selModel = heldARModel;
    const g = selModel.userData.gun;
    g.fireSelector = g.fireSelector === 2 ? 1 : 2;
    gunAudio.playMechanicalSnap(true);

    const lever = selModel.userData.selectorLever;
    if (lever) {
        const angle = g.fireSelector === 2 ? -Math.PI / 4 : 0;
        lever.rotation.x = angle;
    }

    if (arAutoFireActive) startAutoFireHold();
    updateAmmoUI();
}

function reloadAR() {
    if (pvp.isDown || duelFreezeMovement) return;
    const isBurstNow = isHolding('burst');
    const isDmrNow = isHolding('dmr');
    const gunData = (isBurstNow ? heldBurstModel : isDmrNow ? heldDmrModel : heldARModel).userData;
    if (isBurstNow) burstState.remaining = 0;
    const g = gunData.gun;
    if (g.firing || reloadAnim.active) return;
    if (equipAnim.state !== 'idle') return;
    if (g.isMagIn && g.magAmmo >= g.maxAmmo) return;

    if (!canReloadWithReserve(g, g.maxAmmo - g.magAmmo)) return;

    stopAutoFireHold();

    reloadAnim.active = true;
    reloadAnim.phase = 'tilt_in';
    reloadAnim.t = 0;
    reloadAnim.gunData = gunData;
    reloadAnim.isRifle = true;
    reloadAnim.isAR = true;

    reloadAnim.arRack = g.magAmmo <= 0;

    gunAudio.playMechanicalSnap(false);
    startBarrelSmoke(gunData);

    gmoStartReload(isBurstNow ? 'burst' : isDmrNow ? 'dmr' : 'ar');
    broadcastReloadEvent(isBurstNow ? 'burst' : isDmrNow ? 'dmr' : 'ar', !reloadAnim.arRack);
}

function applyShotgunTransforms(gunData) {
    const g = gunData.gun;

    gunData.pumpGroup.position.z = SHOTGUN_GEO.pumpRestZ - g.slidePos * SHOTGUN_GEO.pumpTravel;

    gunData.boltMesh.position.z = SHOTGUN_GEO.boltRestZ - g.slidePos * SHOTGUN_GEO.boltTravel;

    if (gunData.chamberShell) {
        const showChamber = (g.chamber === 'LIVE' || g.spentInChamber) && !g.chamberShellHidden && g.slidePos > 0.12;
        gunData.chamberShell.visible = showChamber;
        const body = gunData.chamberShell.userData.body;
        if (body) body.material = g.chamber === 'LIVE' ? gunData.shellRedMat : gunData.spentRedMat;
    }

    const tilt = g.barrelTilt + g.pumpTilt;
    const G = SHOTGUN_GEO.gripLocal;
    gunData.shotgunGroup.rotation.x = tilt;
    gunData.shotgunGroup.position.set(
        0,
        -G.y * Math.cos(tilt) + G.z * Math.sin(tilt),
        -G.y * Math.sin(tilt) - G.z * Math.cos(tilt)
    );
}
