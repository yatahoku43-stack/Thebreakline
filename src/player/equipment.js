const heldKnifeModel = buildKnifeModel();
const heldSickleModel = buildSickleModel();
const heldCandycaneModel = buildCandyCaneModel();
const heldKatanaModel = buildKatanaModel();
const heldShieldModel = buildShieldModel();
const heldFistModel = buildFistModel();

function snapToAimPose(gunModel, poseConfig, rightHandAttach, armStretch, mesh) {
    const target = mesh || player;

    const mainIdx = weaponHandIndex(gunModel);
    const offIdx = 1 - mainIdx;
    target.userData.armPivots[mainIdx].rotation.x = poseConfig.shoulderAngle;
    target.userData.armPivots[mainIdx].rotation.y = poseConfig.shoulderYaw;
    target.userData.armElbows[mainIdx].rotation.x = poseConfig.elbowAngle;
    target.userData.armElbows[mainIdx].rotation.y = poseConfig.elbowYaw;
    target.userData.armWrists[mainIdx].rotation.x = poseConfig.wristAngle;
    target.userData.armWrists[mainIdx].rotation.y = poseConfig.wristYaw;
    target.userData.armWrists[mainIdx].rotation.z = 0;
    const isKatanaModel = !!(gunModel && gunModel.userData && gunModel.userData.isKatana);
    const offPose = isOneHandedModel(gunModel)
        ? offHandIdlePoseFor(offIdx, isKatanaModel)
        : {
              shoulderAngle: poseConfig.offShoulderAngle,
              shoulderYaw: poseConfig.offShoulderYaw,
              elbowAngle: poseConfig.offElbowAngle,
              elbowYaw: poseConfig.offElbowYaw,
              wristAngle: poseConfig.offWristAngle,
              wristYaw: poseConfig.offWristYaw,
          };
    target.userData.armPivots[offIdx].rotation.x = offPose.shoulderAngle;
    target.userData.armPivots[offIdx].rotation.y = offPose.shoulderYaw;
    target.userData.armElbows[offIdx].rotation.x = offPose.elbowAngle;
    target.userData.armElbows[offIdx].rotation.y = offPose.elbowYaw;
    target.userData.armWrists[offIdx].rotation.x = offPose.wristAngle;
    target.userData.armWrists[offIdx].rotation.y = offPose.wristYaw;

    applyArmStretch(player.userData, armStretch || 1.0);

    target.updateMatrixWorld(true);
    const initAttachWorldQuat = new THREE.Quaternion();

    (gunModel.parent || rightHandAttach).getWorldQuaternion(initAttachWorldQuat);
    const initDesiredWorldQuat = computeGunForwardWorldQuat(
        target.rotation.y,
        target.userData.aimPitchPivot.rotation.x
    );
    gunModel.quaternion.copy(initAttachWorldQuat.clone().invert().multiply(initDesiredWorldQuat));
}

function isWeaponReloading() {
    if (cht.rel >= 0 || vtReloading()) return true;
    if (reloadAnim.active) return true;
    if (shotgunAction.active && shotgunAction.kind === 'reload') return true;
    if (flareReloadAnim.active) return true;
    if (revolverReloadAnim.active) return true;
    if (glReload.active) return true;
    if (isHolding('sniper') && awmReloading()) return true;
    if (isHolding('kar98k') && k98Reloading()) return true;
    return false;
}

function isWeaponBusy() {
    if (heldRifleModel.userData.gun.isBolting) return true;

    if (sniperNeedsAutoBolt() && !pvp.isDown) return true;
    if (knifeSwing.active) return true;
    if (trowelState.anim.active) return true;
    if (throwAnim.active) return true;
    if (briefcaseAction.active) return true;
    return false;
}

function equipHotbarSlot(slotIndex) {
    if (gameMode === 'lobby' && !lbaCanDraw()) return;
    if (quickAction.active) return;
    if (isFrozenSelf()) return;
    if (slotIndex >= 0 && !HOTBAR_ITEMS[slotIndex]) return;

    if (slotIndex >= 0 && slotIndex !== currentHotbarSlot && isAdminDisarmed()) {
        gunAudio.playDryClick();
        return;
    }

    if (
        slotIndex >= 0 &&
        THROWABLE_CONFIG[HOTBAR_ITEMS[slotIndex]] &&
        !THROWABLE_CONFIG[HOTBAR_ITEMS[slotIndex]].isSatchel &&
        throwableAmmo[HOTBAR_ITEMS[slotIndex]] <= 0 &&
        currentHotbarSlot !== slotIndex
    ) {
        gunAudio.playDryClick();
        return;
    }
    if (isWeaponBusy()) return;

    resetDamagePopupStacks();
    equipAnim.onDrawComplete = null;
    const targetSlot = currentHotbarSlot === slotIndex ? -1 : slotIndex;
    beginHolsterOrDrawTo(targetSlot);
    updateSlotBarUI();
}

function beginHolsterOrDrawTo(targetSlot, instant) {
    if (player.userData.heldGun) {
        stopSickleDash();

        stopRevolverFanning();
        if (revolverReloadAnim.active || revolverInspectAnim.active) abortRevolverReload();

        resetWildcatRecoil();
        cancelUziReload();
        if (glReload.active) cancelGlReload();

        if (shieldState.bashing) {
            shieldState.bashing = false;
            shieldState.bashT = 0;
            shieldState.bashProgress = 0;
        }

        if (warhornState.blowing) {
            warhornState.blowing = false;
            warhornState.t = 0;
            warhornState.progress = 0;
        }

        if (medkitAction.active) abortLocalMedkitAction();
        if (instant) {
            unequipCurrent();
            beginDrawSlot(targetSlot, true);
            return;
        }
        equipAnim.state = 'holster';

        equipAnim.t = (1 - equipAnim.blend) * EQUIP_HOLSTER_DURATION;
        equipAnim.pendingSlot = targetSlot;
    } else {
        beginDrawSlot(targetSlot, instant);
    }
}

function beginDrawSlot(slotIndex, instant) {
    const item = slotIndex >= 0 ? HOTBAR_ITEMS[slotIndex] : null;
    currentHotbarSlot = item ? slotIndex : -1;

    if (!item) {
        equipAnim.state = 'idle';
        equipAnim.blend = 1;
        equipAnim.pendingSlot = -1;
        updateSlotBarUI();
        updateAmmoUI();

        if (equipAnim.onDrawComplete) {
            const cb = equipAnim.onDrawComplete;
            equipAnim.onDrawComplete = null;
            cb();
        }
        return;
    }

    const isRifle = item === 'sniper';
    const isAR = item === 'ar';
    const isKnife = item === 'knife';
    const isSickle = sickleKind(item) === 'sickle';
    const isThrowable = !!THROWABLE_CONFIG[item];

    const isKatana = item === 'katana';
    const isShield = item === 'shield';
    const isWarHorn = item === 'warhorn';
    const isFist = item === 'fist';
    const model = HELD_WEAPON_MODELS[item] || heldGunModel;

    const handAttach = player.userData.gunAttachPoints[weaponHandIndex(model)];
    handAttach.add(model);
    model.visible = true;
    player.userData.heldGun = model;
    player.userData.isAiming = true;

    equipAnim.state = instant ? 'idle' : 'draw';
    equipAnim.t = 0;
    equipAnim.blend = instant ? 1 : 0;
    equipAnim.pendingSlot = -1;
    equipAnim.drawDuration = EQUIP_DRAW_DURATION_BY_ITEM[item] ?? EQUIP_DRAW_DURATION_DEFAULT;
    if (!instant) snxEquip(item);

    equipAnim.sickleSpin = false;
    equipAnim.flareSpin = false;
    equipAnim.flareSpinSound = false;
    if (isSickle) sickleAttack.stage = 0;
    if (isKatana) {
        katanaAttack.stage = 0;
        katanaAttack.swinging = false;
    }
    if (isFist) {
        fistAttack.stage = 0;
        fistAttack.punching = false;
    }

    snapToAimPose(model, weaponDrawPoseConfig(item), handAttach, weaponArmStretch(item));

    updateSlotBarUI();
    updateAmmoUI();

    if (instant && equipAnim.onDrawComplete) {
        const cb = equipAnim.onDrawComplete;
        equipAnim.onDrawComplete = null;
        cb();
    }
}

function updateEquipAnimation(delta) {
    if (equipAnim.state === 'holster') {
        equipAnim.t += delta;
        const p = Math.min(1, equipAnim.t / EQUIP_HOLSTER_DURATION);
        equipAnim.blend = 1 - easeInOutQuad(p);
        if (p >= 1) {
            const next = equipAnim.pendingSlot;
            unequipCurrent();
            beginDrawSlot(next);
        }
    } else if (equipAnim.state === 'draw') {
        equipAnim.t += delta;
        const p = Math.min(1, equipAnim.t / equipAnim.drawDuration);

        equipAnim.blend = 1 - Math.pow(1 - p, 3);
        if (p >= 1) {
            equipAnim.blend = 1;
            equipAnim.state = 'idle';
            if (equipAnim.sickleSpin) equipAnim.sickleSpin = false;
            if (equipAnim.flareSpin) {
                equipAnim.flareSpin = false;
                const fg = heldFlareGunModel.userData;
                fg.gun.spinAngle = 0;
                fg.gun.spinYaw = 0;
                applyFlareTransforms(fg);
            }

            if (equipAnim.onDrawComplete) {
                const cb = equipAnim.onDrawComplete;
                equipAnim.onDrawComplete = null;
                cb();
            }
        }
    }
}

function unequipCurrent() {
    if (player.userData.heldGun) {
        const equippedModel = player.userData.heldGun;
        if (equippedModel.parent) equippedModel.parent.remove(equippedModel);
        equippedModel.quaternion.identity();
        equippedModel.position.set(0, 0, 0);
        equippedModel.rotation.x = 0;
        player.userData.heldGun = null;
    }

    if (reloadAnim.active && reloadAnim.gunData && reloadAnim.gunData.isWildcat) abortWildcatReload();
    if (reloadAnim.active) {
        if (reloadAnim.phase === 'slide_rack' && reloadAnim.gunData) {
            completeReloadRackInstantly(
                reloadAnim.gunData,
                !!reloadAnim.isRifle && !reloadAnim.isAR,
                !!reloadAnim.isAR
            );
        }
        reloadAnim.active = false;
        reloadAnim.phase = 'idle';
        reloadGunTilt = 0;
        if (reloadAnim.gunData) {
            const magRef = reloadAnim.isRifle
                ? reloadAnim.gunData.magGroup || reloadAnim.gunData.magazineGroup
                : reloadAnim.gunData.magazineGroup;
            if (magRef) {
                magRef.visible = true;
                setMagScaleK(magRef, 1);

                magRef.position.y = 0;
            }
        }
        reloadAnim.releaseClicked = false;
        reloadAnim.seatClicked = false;
        reloadAnim.isRifle = false;
        reloadAnim.isAR = false;

        if (spareMagModel.parent) spareMagModel.parent.remove(spareMagModel);
        if (rifleSpareMagModel.parent) rifleSpareMagModel.parent.remove(rifleSpareMagModel);
        if (arSpareMagModel.parent) arSpareMagModel.parent.remove(arSpareMagModel);
        if (burstSpareMagModel.parent) burstSpareMagModel.parent.remove(burstSpareMagModel);
    }

    if (rifleBoltAnim.active) {
        rifleBoltAnim.active = false;
        rifleBoltAnim.progress = 0;
        const gunData = heldRifleModel.userData;
        gunData.gun.isBolting = false;
        gunData.gun.boltProgress = 0;
        gunData.gun.handleRot = 0;
        applyRifleTransforms(gunData);
    }

    if (medkitAction.active) abortLocalMedkitAction();

    if (warhornInspectAnim.active) {
        warhornInspectAnim.active = false;
        warhornInspectAnim.phase = 'idle';
        warhornInspectAnim.phaseIndex = 0;
        warhornInspectAnim.t = 0;
        warhornInspectAnim.progress = 0;
    }

    if (shotgunAction.active) abortLocalShotgunAction();
    shotgunAction.roll = 0;
    {
        const sg = heldShotgunModel.userData.gun;
        if (sg.firing) {
            sg.firing = false;
            sg.barrelTilt = 0;
            applyShotgunTransforms(heldShotgunModel.userData);
        }
    }

    if (flareReloadAnim.active) abortFlareReload();

    knifeSwing.active = false;
    knifeSwing.progress = 0;

    throwAnim.active = false;
    throwAnim.progress = 0;
    throwAnim.phase = 'throw';
    heldGrenadeModel.visible = true;
    heldMolotovModel.visible = true;
    heldSmokeModel.visible = true;
    heldFlashModel.visible = true;

    stopAutoFireHold();
    player.userData.isAiming = false;
    currentHotbarSlot = -1;

    if (equipAnim.state !== 'holster') {
        equipAnim.state = 'idle';
        equipAnim.blend = 1;
        equipAnim.pendingSlot = -1;
    }
    updateSlotBarUI();
    updateAmmoUI();
    setAdsActive(false);
}

const QUICK_ACTION_RETURN_COOLDOWN = 0.3;
const quickAction = {
    active: false,
    kind: null,
    returnSlot: -1,

    stage: null,
    cooldownLeft: 0,
};

function canStartQuickAction() {
    if (gameMode === 'lobby' && !lbaCanDraw()) return false;
    if (quickAction.active) return false;
    if (quickAction.cooldownLeft > 0) return false;
    if (equipAnim.state !== 'idle') return false;
    if (isWeaponBusy()) return false;
    if (isFrozenSelf()) return false;
    if (pvp.isDown || duelFreezeMovement) return false;
    return true;
}

function updateQuickActionCooldown(delta) {
    {
        const c = quickMeleeCooling();
        if (c !== quickAction.mc) {
            quickAction.mc = c;
            updateQuickBarUI();
        }
    } // 能力が戻った・使った瞬間に、ボタンの色を替える
    if (quickAction.cooldownLeft <= 0) return;
    const wasOnCooldown = quickAction.cooldownLeft > 0;
    quickAction.cooldownLeft = Math.max(0, quickAction.cooldownLeft - delta);

    if (wasOnCooldown && quickAction.cooldownLeft === 0 && typeof updateQuickBarUI === 'function') {
        updateQuickBarUI();
    }
}

function tryQuickUtility() {
    if (!canStartQuickAction()) return;
    const utilityItem = currentLoadout.utility;
    if (!utilityItem) return;
    const utilitySlot = LOADOUT_CATEGORIES.findIndex((c) => c.id === 'utility');

    if (isCheatWeapon(utilityItem)) {
        if (currentHotbarSlot === utilitySlot) {
            chtTryFire();
            return;
        }
        if (cht.cd[utilityItem] > 0) {
            gunAudio.playDryClick();
            return;
        }
    }
    if (utilityItem === 'satchel') {
        if (currentHotbarSlot === utilitySlot) {
            trySatchelDetonate();
            releaseSatchelDetonate();
            return;
        }
        if (satchelDetonateAnim.active || satchelDetonateAnim.cooldownLeft > 0) return;

        if (!placedSatchels.some((s) => s.ownerId === localPlayerId)) {
            gunAudio.playDryClick();
            return;
        }
    }

    if (utilityItem === 'cooler') {
        if (currentHotbarSlot === utilitySlot) {
            tryFireCooler();
            return;
        }
        if (coolerState.charges <= 0) {
            gunAudio.playDryClick();
            return;
        }
    }
    if (utilityItem === 'jumppad') {
        if (currentHotbarSlot === utilitySlot) {
            tryFireJumpPad();
            return;
        }
        if (jumpPadState.charges <= 0) {
            gunAudio.playDryClick();
            return;
        }
    }
    if (utilityItem === 'grappler') {
        if (currentHotbarSlot === utilitySlot) {
            tryGrapple();
            return;
        }
        if (grapple.phase !== 'idle' || grapple.cooldownLeft > 0) return;
    }

    if (utilityItem === 'briefcase') {
        if (currentHotbarSlot === utilitySlot) {
            tryBriefcaseFire();
            return;
        }
        if (briefcaseAction.active || briefcaseState.cooldownLeft > 0 || briefcaseNextSlot() < 0) {
            gunAudio.playDryClick();
            return;
        }
    }
    if (utilityItem === 'medkit') {
        if (currentHotbarSlot === utilitySlot) {
            tryMedkitQuickHeal();
            return;
        }
        if (medkitAction.active || medkitState.cooldownLeft > 0) return;
        if (pvp.hp >= pvp.maxHp) {
            gunAudio.playDryClick();
            return;
        }
    }

    if (currentHotbarSlot === utilitySlot) return;
    if (utilityItem === 'holoproj') {
        equipHotbarSlot(utilitySlot);
        return;
    } // 持って使う道具なので、普通に持ち替える

    if (utilityItem !== 'satchel' && THROWABLE_CONFIG[utilityItem] && throwableAmmo[utilityItem] <= 0) {
        gunAudio.playDryClick();
        return;
    }
    resetDamagePopupStacks();
    quickAction.active = true;
    quickAction.kind = 'utility';
    quickAction.returnSlot = currentHotbarSlot;
    quickAction.stage = 'toAction';

    equipAnim.onDrawComplete = onQuickUtilityDrawn;
    beginHolsterOrDrawTo(utilitySlot, true);
    updateSlotBarUI();
}

function onQuickUtilityDrawn() {
    const watchActive = fireQuickUtilityAction();
    if (watchActive) {
        quickAction.stage = 'waitingAttack';
        quickActionWatchActive = watchActive;
    } else {
        beginQuickReturn();
    }
}

function fireQuickUtilityAction() {
    const kind = heldThrowableKind();
    if (chtHeld()) return chtTryFire() ? () => chtState(player).use >= 0 : null;

    if (kind === 'satchel') {
        trySatchelDetonate();
        releaseSatchelDetonate();
        if (!satchelDetonateAnim.active) return null;
        return () => satchelDetonateAnim.active;
    }
    if (kind) {
        tryThrow(true);

        if (!throwAnim.active) return null;
        return () => throwAnim.active;
    }
    if (isWarHornHeldNow()) {
        tryBlowWarHorn();
        if (!warhornState.blowing) return null;
        return () => warhornState.blowing;
    }
    if (isCoolerHeldNow()) {
        if (!tryFireCooler()) return null;
        const t0 = performance.now();
        return () => performance.now() - t0 < 350;
    }
    if (isJumpPadHeldNow()) {
        if (!tryFireJumpPad()) return null;
        const t0 = performance.now();
        return () => performance.now() - t0 < 300;
    }
    if (isGrapplerHeldNow()) {
        if (!tryGrapple()) return null;
        return () => grapple.phase !== 'idle';
    }
    if (isBriefcaseHeldNow()) {
        if (!tryBriefcaseFire(true)) return null;
        return () => briefcaseAction.active;
    }
    if (isMedkitHeldNow()) {
        if (!tryMedkitQuickHeal()) return null;

        return () => {
            const on = medkitAction.active && !(medkitAction.steps[medkitAction.idx] || {}).redraw;
            if (!on && medkitAction.active && medkitAction.healLeft > 0) {
                playSfx('heal');
                pvp.hp = Math.min(pvp.maxHp, pvp.hp + medkitAction.healLeft);
                medkitAction.healLeft = 0;
                updateHpUI();
            }
            return on;
        };
    }
    return null;
}

// 構えるボタンの能力を使うメレー(ナイフの突き・鎌のダッシュ・カタナの受け流し・トロウルの壁)は、それが戻るまでクイックメレーも使えない
function quickMeleeCooling() {
    const m = currentLoadout.melee;
    if (!['knife', 'sickle', 'candycane', 'katana', 'trowel'].includes(m)) return false;
    const c = slotAbilityCooldown(m);
    return !!(c && c[0] > 0);
}

function tryQuickMelee() {
    if (!canStartQuickAction()) return;
    const meleeItem = currentLoadout.melee;
    if (!meleeItem) return;
    const meleeSlot = LOADOUT_CATEGORIES.findIndex((c) => c.id === 'melee');

    if (currentHotbarSlot === meleeSlot) return;
    if (quickMeleeCooling()) {
        gunAudio.playDryClick();
        return;
    }
    resetDamagePopupStacks();
    quickAction.active = true;
    quickAction.kind = 'melee';
    quickAction.returnSlot = currentHotbarSlot;
    quickAction.stage = 'toAction';

    equipAnim.onDrawComplete = onQuickMeleeDrawn;
    beginHolsterOrDrawTo(meleeSlot, true);
    updateSlotBarUI();
}

function onQuickMeleeDrawn() {
    fireQuickMeleeAbility();
}

function fireQuickMeleeAbility() {
    let watchActive = null;
    if (chtHeld()) {
        if (chtTryFire()) watchActive = () => chtState(player).swing >= 0;
    } else if (isKnifeHeldNow()) {
        if (!knifeThrust.active && knifeThrust.cooldownLeft <= 0) {
            tryKnifeThrust();
            watchActive = () => knifeThrust.active;
        } else {
            tryKnifeSwing();
            watchActive = () => knifeSwing.active;
        }
    } else if (isSickleHeldNow()) {
        if (!sickleAttack.dashing && sickleAttack.dashCooldownLeft <= 0 && !sickleAttack.swinging) {
            startSickleDash();
            watchActive = () => sickleAttack.dashing;
        } else {
            trySickleSwing();
            watchActive = () => sickleAttack.swinging;
        }
    } else if (isKatanaHeldNow()) {
        if (!katanaParry.active && katanaParry.cooldownLeft <= 0 && !katanaAttack.swinging) {
            tryKatanaParry();
            watchActive = () => katanaParry.active;
        } else {
            tryKatanaSwing();
            watchActive = () => katanaAttack.swinging;
        }
    } else if (isTrowelHeldNow()) {
        if (trowelState.wallCd <= 0 && !trowelState.anim.active && tryTrowelBuild())
            watchActive = () => trowelState.anim.active;
        else {
            tryTrowelSwing();
            watchActive = () => trowelState.anim.active;
        }
    } else if (isShieldHeldNow()) {
        tryShieldBash();
        watchActive = () => shieldState.bashing;
    } else if (isLanceHeldNow()) {
        if (tryLanceThrust()) watchActive = () => lanceState.anim.thrustT >= 0;
    } else if (isChainsawHeldNow()) {
        tryChainsawSwing();
        if (chainsawState.mode === 'swing') watchActive = () => chainsawState.mode === 'swing';
    } else if (isFistHeldNow()) {
        tryFistPunch();
        watchActive = () => fistAttack.punching;
    }
    if (watchActive) {
        quickAction.stage = 'waitingAttack';
        quickActionWatchActive = watchActive;
    } else {
        beginQuickReturn();
    }
}

let quickActionWatchActive = null;

function beginQuickReturn() {
    if (quickAction.kind === 'briefcase') restoreBriefcaseHotbar();
    quickAction.stage = 'toReturn';
    equipAnim.onDrawComplete = onQuickReturnDrawn;
    beginHolsterOrDrawTo(quickAction.returnSlot, true);
    updateSlotBarUI();
}

function onQuickReturnDrawn() {
    quickAction.active = false;
    quickAction.kind = null;
    quickAction.returnSlot = -1;
    quickAction.stage = null;
    quickActionWatchActive = null;
    quickAction.cooldownLeft = QUICK_ACTION_RETURN_COOLDOWN;
    updateSlotBarUI();
}

function updateQuickAction() {
    if (!quickAction.active || quickAction.stage !== 'waitingAttack') return;
    if (!quickActionWatchActive || !quickActionWatchActive()) {
        if (!cfgKeepMelee()) beginQuickReturn();
    }
}

function isSniperHeldNow() {
    return isHolding('sniper');
}
