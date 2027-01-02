function playShieldBlockSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const osc = ctx.createOscillator(),
        g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.09);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g);
    g.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.13);

    const n = ctx.createBufferSource();
    n.buffer = getSfxNoise(ctx, 'shieldScrape', 0.06, sfxDecay(0.25));
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 2400;
    nf.Q.value = 1.6;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    n.connect(nf);
    nf.connect(ng);
    ng.connect(gunAudio.destination);
    n.start(now);
}

function playShieldBreakSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = getSfxNoise(ctx, 'shieldBreak', 0.5, sfxDecay(0.2));
    const nf = ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = 900;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.5, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    n.connect(nf);
    nf.connect(ng);
    ng.connect(gunAudio.destination);
    n.start(now);
    const osc = ctx.createOscillator(),
        g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.4);
    g.gain.setValueAtTime(0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(g);
    g.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.45);
}

function playShieldBashSwingSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = getSfxNoise(ctx, 'shieldBash', 0.26, sfxHump(0.25));
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.26);
    filter.Q.value = 0.9;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.4, now + 0.11);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(gunAudio.destination);
    noise.start(now);
    noise.stop(now + 0.27);
}

function tryShieldBash() {
    if (!isShieldHeldNow()) return;
    if (shieldState.bashing || shieldState.bashCooldownLeft > 0) return;
    if (equipAnim.state !== 'idle') return;
    if (pvp.isDown || duelFreezeMovement) return;
    shieldState.bashing = true;
    shieldState.bashT = 0;
    shieldState.bashProgress = 0;
    shieldState.bashHitDone = false;
    playShieldBashSwingSound();
    shieldState.bashCooldownLeft = SHIELD_CONFIG.bashCooldown;
    broadcastFireEvent('shield', {});
    updateShieldUI();
}

function resolveShieldBashHit() {
    meleeBasis(state.yaw, state.pitch);
    const cfg = { reach: SHIELD_CONFIG.bashRange, base: 0.3, pivotSide: -0.1, pivotUp: -0.2 };
    let found = null;

    for (const th of [0.32, 0, -0.32]) {
        meleeBladeDir(th, 0);
        meleePivot(state.yaw, state.pitch, cfg, _mPivot);
        const a = _mPivot.clone().addScaledVector(_mDir, cfg.base);
        const b = _mPivot.clone().addScaledVector(_mDir, cfg.reach);
        const hit = meleeSegmentTarget(a, b);
        if (hit) {
            found = hit;
            break;
        }
    }
    if (!found) return false;
    crosshairKick = 8;
    playShieldBlockSound();
    if (found.kind === 'player') {
        applyShieldDamageToRemotePlayer(found.remoteId, found.part, found.distance);
    } else {
        applyDirectDamageToDummy(found.dummy, SHIELD_CONFIG.bashDamage, found.point, 'shield');
    }
    return true;
}

function applyShieldDamageToRemotePlayer(remoteId, part, distance) {
    const entry = remotePlayers[remoteId];
    if (!entry || entry.isDown) return;
    if (entry.remoteGameMode !== gameMode) return;
    if (isTeammate(remoteId)) return;

    const amount = SHIELD_CONFIG.bashDamage;
    const hitMesh = part === 'head' ? entry.mesh.userData.head : entry.mesh.userData.torso;
    const worldPos = new THREE.Vector3();
    hitMesh.getWorldPosition(worldPos);
    spawnDamagePopup(worldPos, amount, false, damagePopupStackKey('shield', remotePopupTargetKey(remoteId)));

    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(remoteId)).push();
    hitRef.set({ from: localPlayerId, part, weaponKind: 'shield', amount, ts: Date.now() });
}

function updateShield(delta) {
    if (shieldState.bashCooldownLeft > 0) {
        shieldState.bashCooldownLeft = Math.max(0, shieldState.bashCooldownLeft - delta);
        if (shieldState.bashCooldownLeft === 0) updateShieldUI();
    }
    if (shieldState.lastBlockFlash > 0) shieldState.lastBlockFlash = Math.max(0, shieldState.lastBlockFlash - delta);
    if (!shieldState.bashing) return;
    shieldState.bashT += delta;
    shieldState.bashProgress = Math.min(1, shieldState.bashT / SHIELD_CONFIG.bashDuration);
    if (!shieldState.bashHitDone && shieldState.bashT >= SHIELD_CONFIG.bashHitTime) {
        shieldState.bashHitDone = true;
        resolveShieldBashHit();
    }
    if (shieldState.bashProgress >= 1) {
        shieldState.bashing = false;
        shieldState.bashT = 0;
        shieldState.bashProgress = 0;
    }
}

function updateStowedShieldFor(mesh, shouldShow) {
    const data = mesh.userData;
    if (!shouldShow) {
        if (data.stowedShield) data.stowedShield.visible = false;
        return;
    }
    if (!data.stowedShield) {
        const m = buildShieldModel();

        if (m.userData.shieldGroup) m.userData.shieldGroup.position.set(0, 0, 0);

        m.rotation.y = Math.PI;
        m.scale.setScalar(0.78);

        m.position.set(0, 0.7, -0.265); // 上のふちが頭にめり込まない高さ
        data.stowedShield = m;
        (data.upperBody || mesh).add(m);
    }
    data.stowedShield.visible = true;
}

function updateLocalStowedShield() {
    updateStowedShieldFor(player, isShieldGuardingBack() || (hasShieldEquipped() && !isShieldHeldNow()));
}

function tryFireGun() {
    if (wskLev(player)) {
        player.userData.wsl.sync = true;
        wskLevStop(player);
        player.userData.wsl.sync = false;
    } // 弾は、いつもの構えの銃口から出す
    if (pvp.isDown || duelFreezeMovement) return;
    if (grappledStunned()) return;
    if (!player.userData.heldGun) return;
    if (equipAnim.state !== 'idle') return;
    if (chtHeld()) {
        chtTryFire();
        return;
    }
    if (isThrowableModel(player.userData.heldGun)) {
        tryThrow();
        return;
    }
    if (isWarHornModel(player.userData.heldGun)) {
        tryBlowWarHorn();
        return;
    }
    if (isMedkitHeldNow()) {
        tryMedkitLongHeal();
        return;
    }
    if (isBriefcaseHeldNow()) {
        tryBriefcaseFire();
        return;
    }
    if (isGrapplerHeldNow()) {
        tryGrapple();
        return;
    }
    if (isCoolerHeldNow()) {
        tryFireCooler();
        return;
    }
    if (isJumpPadHeldNow()) {
        tryFireJumpPad();
        return;
    }
    if (isExoHeldNow()) {
        tryFireExo();
        return;
    }
    if (isErifleHeldNow()) {
        tryFireErifle();
        return;
    }
    if (isOrbHeldNow()) {
        tryFireOrbital();
        return;
    }
    if (isHolding('knife')) {
        tryKnifeSwing();
        return;
    }
    if (isLanceHeldNow()) {
        tryLanceThrust();
        return;
    }
    if (isTrowelHeldNow()) {
        tryTrowelSwing();
        return;
    }
    if (isHolding('sickle')) {
        trySickleSwing();
        return;
    }
    if (isHolding('katana')) {
        tryKatanaSwing();
        return;
    }
    if (isHolding('fist')) {
        tryFistPunch();
        return;
    }
    if (isHolding('chainsaw')) {
        tryChainsawSwing();
        return;
    }
    if (isHolding('shield')) {
        tryShieldBash();
        return;
    }
    if (isHolding('sniper')) {
        tryFireRifle();
        return;
    }
    if (isHolding('shotgun')) {
        tryFireShotgun();
        return;
    }
    if (isHolding('flaregun')) {
        tryFireFlareGun();
        return;
    }
    if (isHolding('rpg')) {
        tryFireRpg();
        return;
    }
    if (isHolding('kar98k')) {
        tryFireKar98k();
        return;
    }
    if (isHolding('crossbow')) {
        tryFireCrossbow();
        return;
    }
    if (isHolding('launcher')) {
        tryFireGl();
        return;
    }
    if (isHolding('revolver')) {
        tryFireRevolver(false);
        return;
    }
    if (isHolding('wildcat')) {
        tryFireWildcat();
        return;
    }
    if (isHolding('uzi')) {
        tryFireUzi();
        return;
    }
    if (isHolding('gunblade')) {
        tryGunbladeFire();
        return;
    }
    if (isHolding('dagger')) {
        tryFireDagger();
        return;
    }
    if (isHolding('epistol')) {
        tryFireEpistol();
        return;
    }
    if (isHolding('ar')) {
        tryFireAR();
        return;
    }
    if (isHolding('burst')) {
        tryFireBurst();
        return;
    }
    if (isHolding('dmr')) {
        tryFireDmr();
        return;
    }
    if (!isHolding('glock')) return;
    const gunData = heldGunModel.userData;
    const g = gunData.gun;

    forceClearStuckGunFiring(gunData);

    if (!g.firing && !reloadAnim.active && g.slidePos > 0.05) {
        if (g.isMagIn && (g.magAmmo > 0 || g.chamber === 'LIVE')) {
            if (g.chamber !== 'LIVE') {
                g.magAmmo--;
                g.chamber = 'LIVE';
            }
            g.isCocked = true;
            g.isSlideLocked = false;
            g.slidePos = 0;
            g.barrelTilt = 0;
            applyGunTransforms(gunData);
            gunAudio.playMechanicalSnap(false);
            updateAmmoUI();
        } else if (!g.isSlideLocked) {
            g.slidePos = 0;
            g.barrelTilt = 0;
            applyGunTransforms(gunData);
        }
    }
    if (g.slidePos > 0.05 || g.firing) return;
    if (reloadAnim.active) return;

    if (!g.isCocked) {
        gunAudio.playDryClick();
        return;
    }

    if (g.chamber === 'LIVE') {
        gunAudio.playGunshot();
        triggerMuzzleFlashFX(gunData);

        crosshairKick = 12;
        addWeaponBloom('glock');
        const shot = fireBulletShot(gunData, 'glock');
        broadcastFireEvent('glock', bulletShotPayload(shot));
        g.barrelTemp += 15.0;
        g.recoilKick = 1.0;
        g.isCocked = false;
        g.chamber = 'SPENT';
        runGunRecoilAnimation(gunData);
        gmoGunKick(player, 'glock');
        updateAmmoUI();

        if (!state.thirdPerson) {
            fpRecoilOffset.y += 0.035;
            fpRecoilOffset.z += 0.06;
            fpRecoilPitch -= 0.09;
        }
    } else {
        gunAudio.playDryClick();
        g.isCocked = false;
    }
}
