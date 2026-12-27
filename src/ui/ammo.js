function updateAmmoUI() {
    if (chtAmmoUi()) return;
    const el = document.getElementById('ammo-counter');
    const fireBtn = document.getElementById('fire-btn');
    const reloadBtn = document.getElementById('reload-btn');
    const boltBtn = document.getElementById('bolt-btn');
    const selectorBtn = document.getElementById('selector-btn');
    const isGlockEquipped = isHolding('glock');
    const isRifleEquippedNow = isHolding('sniper');
    const isShotgunEquippedNow = isHolding('shotgun');
    const isAREquippedNow = isHolding('ar');
    const isBurstEquippedNow = isHolding('burst');
    const isDmrEquippedNow = isHolding('dmr');
    const isFlareEquippedNow = isHolding('flaregun');
    const isRpgEquippedNow = isHolding('rpg');
    const isCrossbowEquippedNow = isHolding('crossbow');
    const isGlEquippedNow = isHolding('launcher');
    const isRevolverEquippedNow = isHolding('revolver');
    const isWildcatEquippedNow = isHolding('wildcat');
    const isUziEquippedNow = isHolding('uzi');
    const isKnifeEquippedNow = isHolding('knife');
    const isSickleEquippedNow = isHolding('sickle');
    const isKatanaEquippedNow = isHolding('katana');
    const isFistEquippedNow = isHolding('fist');
    const isEpistolEquippedNow = isHolding('epistol');
    const isDaggerEquippedNow = isHolding('dagger');
    const isGunbladeEquippedNow = isHolding('gunblade');
    const isChainsawEquippedNow = isHolding('chainsaw');
    const isTrowelEquippedNow = isHolding('trowel');
    const throwKindNow = heldThrowableKind();
    const isThrowableEquippedNow = !!throwKindNow;

    const isKar98kEquippedNow = isHolding('kar98k');
    const equipped =
        isKar98kEquippedNow ||
        isGlockEquipped ||
        isBurstEquippedNow ||
        isDmrEquippedNow ||
        isRifleEquippedNow ||
        isShotgunEquippedNow ||
        isAREquippedNow ||
        isFlareEquippedNow ||
        isRevolverEquippedNow ||
        isWildcatEquippedNow ||
        isRpgEquippedNow ||
        isCrossbowEquippedNow ||
        isUziEquippedNow ||
        isGlEquippedNow ||
        isDaggerEquippedNow ||
        isGunbladeEquippedNow ||
        isExoHeldNow() ||
        isErifleHeldNow();

    const isWarHornEquippedNow = isWarHornHeldNow();
    const isMedkitEquippedNow = isMedkitHeldNow();
    const isBriefcaseEquippedNow = isBriefcaseHeldNow();
    const isGrapplerEquippedNow = isGrapplerHeldNow();
    const isCoolerEquippedNow = isCoolerHeldNow();
    const isJumpPadEquippedNow = isJumpPadHeldNow();
    const isExoEquippedNow = isExoHeldNow();
    const isOrbEquippedNow = isOrbHeldNow();
    const isLanceEquippedNow = isLanceHeldNow();
    const isShieldEquippedNow = isShieldHeldNow();
    updateShieldUI();
    if (fireBtn) {
        fireBtn.style.display =
            (equipped ||
                isEpistolEquippedNow ||
                isChainsawEquippedNow ||
                isKnifeEquippedNow ||
                isTrowelEquippedNow ||
                isSickleEquippedNow ||
                isKatanaEquippedNow ||
                isFistEquippedNow ||
                isThrowableEquippedNow ||
                isWarHornEquippedNow ||
                isMedkitEquippedNow ||
                isBriefcaseEquippedNow ||
                isGrapplerEquippedNow ||
                isCoolerEquippedNow ||
                isJumpPadEquippedNow ||
                isExoEquippedNow ||
                isOrbEquippedNow ||
                isLanceEquippedNow ||
                isShieldEquippedNow) &&
            isMobileDevice()
                ? 'flex'
                : 'none';

        if (isWarHornEquippedNow)
            fireBtn.classList.toggle('cooling', warhornState.blowing || warhornState.cooldownLeft > 0);
        else if (isMedkitEquippedNow)
            fireBtn.classList.toggle('cooling', medkitAction.active || medkitState.cooldownLeft > 0);
        else if (isGrapplerEquippedNow)
            fireBtn.classList.toggle('cooling', grapple.phase !== 'idle' || grapple.cooldownLeft > 0);
        else if (isCoolerEquippedNow) fireBtn.classList.toggle('cooling', coolerState.charges <= 0);
        else if (isJumpPadEquippedNow) fireBtn.classList.toggle('cooling', jumpPadState.charges <= 0);
        else if (isOrbEquippedNow) fireBtn.classList.toggle('cooling', !orbState.hasRod || orbState.swing.t >= 0);
        else if (isBriefcaseEquippedNow)
            fireBtn.classList.toggle('cooling', briefcaseAction.active || briefcaseState.cooldownLeft > 0);
        else fireBtn.classList.remove('cooling');
    }

    if (reloadBtn) reloadBtn.style.display = equipped && !isGunbladeEquippedNow && isMobileDevice() ? 'flex' : 'none';

    if (boltBtn) boltBtn.style.display = 'none';

    const adsCapableNow = !!adsCapableKind();

    const adsBtnUsable =
        adsCapableNow ||
        isHolding('trowel') ||
        isKatanaEquippedNow ||
        isSickleEquippedNow ||
        isKnifeEquippedNow ||
        isRevolverEquippedNow ||
        throwKindNow === 'satchel' ||
        isMedkitEquippedNow ||
        isChainsawEquippedNow ||
        isGunbladeEquippedNow ||
        isBriefcaseEquippedNow ||
        isLanceHeldNow();
    if (adsBtnEl) adsBtnEl.style.display = adsBtnUsable && isMobileDevice() ? 'flex' : 'none';
    if (!adsCapableNow) setAdsActive(false);
    if (isKatanaEquippedNow) updateKatanaParryUI();
    else if (isSickleEquippedNow) updateSickleDashUI();
    else if (isKnifeEquippedNow) updateKnifeThrustUI();
    else if (throwKindNow === 'satchel') updateSatchelDetonateUI();
    else if (isMedkitEquippedNow && adsBtnEl)
        adsBtnEl.classList.toggle('cooling', medkitAction.active || medkitState.cooldownLeft > 0);
    else if (isChainsawEquippedNow && adsBtnEl) {
        adsBtnEl.classList.toggle('active', chainsawState.mode === 'start' || chainsawState.mode === 'boost');
        adsBtnEl.classList.toggle('cooling', chainsawState.cooldownLeft > 0 || chainsawState.fuel <= 0);
    } else if (adsBtnEl) {
        adsBtnEl.classList.remove('cooling');
    }
    if (selectorBtn) {
        selectorBtn.style.display = isAREquippedNow && isMobileDevice() ? 'flex' : 'none';
        if (isAREquippedNow) {
            const mode = heldARModel.userData.gun.fireSelector;
            selectorBtn.classList.toggle('auto-mode', mode === 2);
        }
    }

    if (!el) return;

    if (currentHotbarSlot >= 0) {
        const activeSlotEl = document.querySelector('#slot-bar .slot[data-slot="' + (currentHotbarSlot + 1) + '"]');
        if (activeSlotEl && el.parentElement !== activeSlotEl) activeSlotEl.appendChild(el);
    }
    if (isChainsawEquippedNow) {
        el.style.display = 'block';
        const cs = chainsawState;
        el.classList.toggle('reserve-empty', cs.cooldownLeft > 0 || cs.fuel <= 0);
        el.textContent =
            WEAPON_DISPLAY_NAME.chainsaw +
            '  ' +
            Math.ceil(cs.fuel) +
            ' / ∞' +
            (cs.cooldownLeft > 0 ? '  (' + Math.ceil(cs.cooldownLeft) + 's)' : '');
        return;
    }
    if (isEpistolEquippedNow) {
        el.style.display = 'block';
        el.classList.remove('reserve-empty');
        el.textContent = WEAPON_DISPLAY_NAME.epistol + '  ∞ / ∞';
        return;
    }
    if (isShieldEquippedNow) {
        el.style.display = 'block';
        el.classList.toggle('reserve-empty', shieldState.broken);
        el.textContent =
            WEAPON_DISPLAY_NAME.shield +
            '  ' +
            (shieldState.broken ? '破損' : Math.ceil(shieldState.durability) + ' / ' + SHIELD_CONFIG.durability);
        return;
    }
    if (isLanceEquippedNow) {
        el.style.display = 'block';
        el.classList.toggle('reserve-empty', !lanceState.hasLance);
        el.textContent =
            WEAPON_DISPLAY_NAME.lance +
            '  ' +
            (lanceState.hasLance
                ? lanceState.spinning
                    ? '回転防御'
                    : '構え'
                : '投げた(刺さったランスに近づいてADSで回収)');
        return;
    }
    if (isJumpPadEquippedNow) {
        el.style.display = 'block';
        el.classList.toggle('reserve-empty', jumpPadState.charges <= 0);
        el.textContent = WEAPON_DISPLAY_NAME.jumppad + '  ' + jumpPadState.charges + ' / ' + JUMPPAD.maxCharges;
        return;
    }
    if (isCoolerEquippedNow) {
        el.style.display = 'block';
        el.classList.toggle('reserve-empty', coolerState.charges <= 0);
        el.textContent = WEAPON_DISPLAY_NAME.cooler + '  ' + coolerState.charges + ' / ' + COOLER.maxCharges;
        return;
    }
    if (isGrapplerEquippedNow) {
        el.style.display = 'block';
        const name = WEAPON_DISPLAY_NAME.grappler;
        if (grapple.phase !== 'idle') {
            el.classList.remove('reserve-empty');
            el.textContent =
                name + '  ' + (grapple.phase === 'pull' ? '移動中' : grapple.phase === 'reel' ? '引き寄せ中' : '…');
        } else if (grapple.cooldownLeft > 0) {
            el.classList.add('reserve-empty');
            el.textContent = name + '  ' + Math.ceil(grapple.cooldownLeft) + 's';
        } else {
            el.classList.remove('reserve-empty');
            el.textContent = name + '  READY';
        }
        return;
    }
    if (isBriefcaseEquippedNow) {
        el.style.display = 'block';
        const name = WEAPON_DISPLAY_NAME.briefcase;
        const bs = briefcaseState;
        const left = bs.used.filter((u) => !u).length;
        const nextSlot = briefcaseNextSlot();
        const nextName = nextSlot >= 0 ? WEAPON_DISPLAY_NAME[bs.items[nextSlot]] || bs.items[nextSlot] : '';
        const refillsLeft = Math.max(0, BRIEFCASE.maxRefills - bs.refills);
        if (left === 0 && bs.cooldownLeft <= 0) {
            el.classList.add('reserve-empty');
            el.textContent = name + '  空(補充 0回)';
        } else if (bs.cooldownLeft > 0) {
            el.classList.add('reserve-empty');
            el.textContent =
                name +
                '  ' +
                (left > 0 ? '次: ' + nextName + ' ' : '補充(残り' + refillsLeft + '回) ') +
                Math.ceil(bs.cooldownLeft) +
                's';
        } else {
            el.classList.remove('reserve-empty');
            el.textContent = name + '  ' + left + '/2  次: ' + nextName + '  補充' + refillsLeft + '回';
        }
        return;
    }
    if (isMedkitEquippedNow) {
        el.style.display = 'block';
        const name = WEAPON_DISPLAY_NAME.medkit;
        if (medkitAction.active) {
            el.classList.remove('reserve-empty');
            el.textContent = name + '  回復中';
        } else if (medkitState.cooldownLeft > 0) {
            el.classList.add('reserve-empty');
            el.textContent = name + '  ' + Math.ceil(medkitState.cooldownLeft) + 's';
        } else {
            el.classList.remove('reserve-empty');
            el.textContent = name + '  READY';
        }
        return;
    }
    if (isWarHornEquippedNow) {
        el.style.display = 'block';
        const name = WEAPON_DISPLAY_NAME.warhorn;
        if (warhornState.boostLeft > 0) {
            el.classList.remove('reserve-empty');
            el.textContent = name + '  疾走 ' + warhornState.boostLeft.toFixed(1) + 's';
        } else if (warhornState.cooldownLeft > 0) {
            el.classList.add('reserve-empty');
            el.textContent = name + '  ' + Math.ceil(warhornState.cooldownLeft) + 's';
        } else {
            el.classList.remove('reserve-empty');
            el.textContent = name + '  READY';
        }
        return;
    }
    if (isThrowableEquippedNow) {
        el.style.display = 'block';
        el.classList.remove('reserve-empty');
        el.textContent =
            (WEAPON_DISPLAY_NAME[throwKindNow] || throwKindNow) +
            '  ' +
            throwableAmmo[throwKindNow] +
            ' / ' +
            THROWABLE_CONFIG[throwKindNow].maxCount;
        return;
    }
    if (!equipped) {
        el.style.display = 'none';
        el.classList.remove('reserve-empty');
        return;
    }
    el.style.display = 'block';

    let g, inChamber, capText;
    if (isRifleEquippedNow) {
        g = heldRifleModel.userData.gun;
        inChamber = g.chambered ? 1 : 0;
        capText = g.maxAmmo + 1;
    } else if (isKar98kEquippedNow) {
        g = heldKar98kModel.userData.gun;
        inChamber = g.chambered ? 1 : 0;
        capText = g.maxAmmo;
    } else if (isShotgunEquippedNow) {
        g = heldShotgunModel.userData.gun;
        inChamber = g.chamber === 'LIVE' ? 1 : 0;
        capText = g.maxAmmo;
    } else if (isAREquippedNow || isBurstEquippedNow || isDmrEquippedNow || isWildcatEquippedNow || isUziEquippedNow) {
        // フルオート系は残弾そのまま
        g = (
            isAREquippedNow
                ? heldARModel
                : isBurstEquippedNow
                  ? heldBurstModel
                  : isDmrEquippedNow
                    ? heldDmrModel
                    : isUziEquippedNow
                      ? heldUziModel
                      : heldWildcatModel
        ).userData.gun;
        inChamber = 0;
        capText = g.maxAmmo;
    } else if (isRevolverEquippedNow) {
        g = heldRevolverModel.userData.gun;
        inChamber = 0;
        capText = g.maxAmmo;
    } else if (isGlEquippedNow) {
        const lg = heldGlModel.userData.gun;
        el.textContent = `${lg.magAmmo} / ${lg.maxAmmo}  |  予備 ${lg.reserve}`;
        el.classList.toggle('reserve-empty', lg.reserve <= 0);
        return;
    } else if (isGunbladeEquippedNow) {
        const bg = heldGunbladeModel.userData.gun;
        const nextGun = gunbladeState.mode === 'gun' && bg.magAmmo > 0;
        el.textContent = `${WEAPON_DISPLAY_NAME.gunblade}  ${nextGun ? '銃' : '剣'}  ${bg.magAmmo} / ${bg.maxAmmo}`;
        el.classList.toggle('reserve-empty', bg.magAmmo <= 0);
        return;
    } else if (isOrbHeldNow()) {
        el.textContent =
            WEAPON_DISPLAY_NAME.orbital +
            '  ' +
            (orbState.hasRod ? '準備完了' : '次の竿まで ' + Math.ceil(ORB.regenSec - orbState.regen) + 's');
        el.classList.toggle('reserve-empty', !orbState.hasRod);
        return;
    } else if (isErifleHeldNow()) {
        el.textContent = `${WEAPON_DISPLAY_NAME.erifle}  ∞ / ∞`;
        el.classList.toggle('reserve-empty', false);
        return;
    } else if (isExoHeldNow()) {
        const xg = heldExoModel.userData.gun;
        el.textContent = `${WEAPON_DISPLAY_NAME.exogun}  ${xg.magAmmo} / ${xg.maxAmmo}  |  予備 ${xg.reserve}`;
        el.classList.toggle('reserve-empty', xg.magAmmo <= 0 && xg.reserve <= 0);
        return;
    } else if (isDaggerEquippedNow) {
        const dg = heldDaggerModel.userData.gun;
        el.textContent = `${WEAPON_DISPLAY_NAME.dagger}  ${dg.magAmmo} / ${dg.maxAmmo}  |  予備 ${dg.reserve}`;
        el.classList.toggle('reserve-empty', dg.reserve <= 0);
        return;
    } else if (isCrossbowEquippedNow) {
        const cg = heldCrossbowModel.userData.gun;
        el.textContent = `${cg.magAmmo} / ${cg.maxAmmo}  |  予備 ${cg.reserve}`;
        el.classList.toggle('reserve-empty', cg.reserve <= 0);
        return;
    } else if (isRpgEquippedNow) {
        // RPGの予備は18発まで
        const rg = heldRpgModel.userData.gun;
        el.textContent = `${rg.magAmmo} / ${rg.maxAmmo}  |  予備 ${rg.reserve}`;
        el.classList.toggle('reserve-empty', rg.reserve <= 0);
        return;
    } else if (isFlareEquippedNow) {
        g = heldFlareGunModel.userData.gun;
        inChamber = g.chamber === 'LIVE' ? 1 : 0;
        capText = g.maxAmmo;
    } else {
        g = heldGunModel.userData.gun;
        inChamber = g.chamber === 'LIVE' ? 1 : 0;
        capText = g.maxAmmo;
    }
    const reserveNow = duelReserveOfGun(g);
    if (reserveNow === null) {
        el.textContent = `${g.magAmmo + inChamber} / ${capText}`;
        el.classList.remove('reserve-empty');
    } else {
        el.textContent = `${g.magAmmo + inChamber} / ${capText}  |  予備 ${reserveNow}`;

        el.classList.toggle('reserve-empty', reserveNow <= 0);
    }
}
