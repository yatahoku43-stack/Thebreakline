const WILDCAT = {
    fireCooldown: 0.06,
    magSize: 30,
    reserveAmmo: 120,
    reloadFlip: 1.0,
    reloadSwap: 2.0,

    recoilPerShot: (2.2 * Math.PI) / 180, // 弾が抜けなくなった分、1発の跳ねを下げて、跳ね上がり方を前とそろえる
    recoilMax: (104.832 * Math.PI) / 180,
    recoilRecoverSpeed: 5.0,
    recoilHold: 0.02,
};
const WILDCAT_BOLT_PULL = 0.16;

function isWildcatHeldNow() {
    return isHolding('wildcat');
}

function applyWildcatTransforms(gunData) {
    const g = gunData.gun;
    gunData.magSpin.rotation.z = g.magSide * Math.PI; // 今どちらの弾倉が上か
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
    const was = wildcatRecoil.sinceShot;
    wildcatRecoil.sinceShot += delta;
    const rec = Math.max(0, wildcatRecoil.sinceShot - WILDCAT.recoilHold) - Math.max(0, was - WILDCAT.recoilHold);
    if (rec <= 0) return; // 戻る時間を正確に数える(コマの細かさで変わらない)
    const back = wildcatRecoil.climb * smoothK(rec, WILDCAT.recoilRecoverSpeed);
    wildcatRecoil.climb -= back;
    state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch - back));
}

function resetWildcatRecoil() {
    wildcatRecoil.climb = 0;
    wildcatRecoil.sinceShot = 999;
}

function tryFireWildcat(due) {
    // due: 押しっぱなしの時の、撃つはずだった時刻。今の時刻で数えると、コマの刻みで弾が抜ける
    if (pvp.isDown || duelFreezeMovement) return;
    const gunData = heldWildcatModel.userData;
    const g = gunData.gun;
    if (reloadAnim.active) return;
    if (equipAnim.state !== 'idle') return;
    const now = performance.now() / 1000;
    if (now - g.lastFireTime < WILDCAT.fireCooldown - (due ? 0.002 : 0)) return;

    if (g.magAmmo <= 0) {
        if (now - g.lastFireTime > 0.25) {
            gunAudio.playDryClick();
            g.lastFireTime = now;
        }
        return;
    }
    g.lastFireTime = due || now;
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

// リロードは台本(gmo.js の GMO.wildcat)で動く。1回目は束を返して残りの1本へ(1.0秒)、2回目は束ごと交換(2.0秒)
function triggerWildcatReload() {
    const gunData = heldWildcatModel.userData,
        g = gunData.gun;
    if (reloadAnim.active) return;
    if (g.magAmmo >= g.maxAmmo) return;
    if (!canReloadWithReserve(g, g.maxAmmo - g.magAmmo)) {
        gunAudio.playDryClick();
        return;
    }
    stopAutoFireHold();
    const isFlip = g.reloadCount % 2 === 0;
    Object.assign(reloadAnim, {
        active: true,
        phase: 'tilt_in',
        t: 0,
        gunData,
        isRifle: true,
        isAR: true,
        arRack: !isFlip,
    });
    gmoStartReload('wildcat');
    broadcastReloadEvent('wildcat', isFlip);
}

function abortWildcatReload() {
    if (reloadAnim.active && reloadAnim.gunData === heldWildcatModel.userData) {
        reloadAnim.active = reloadAnim.gmo = reloadAnim.isRifle = reloadAnim.isAR = false;
        reloadAnim.phase = 'idle';
        gmoStop(player);
    }
    heldWildcatModel.userData.gun.reloading = false;
    applyWildcatTransforms(heldWildcatModel.userData);
}

function isUziHeldNow() {
    return isHolding('uzi');
}

function runUziFireAnimation(gd) {
    const g = gd.gun;
    const token = (g.fireAnimToken || 0) + 1;
    g.fireAnimToken = token;
    const start = performance.now();
    const duration = 55,
        top = gd === heldUziModel.userData && state.adsActive ? 0.018 : 0.06; // のぞいている間は、輪から柱がはみ出さないくらいに抑える
    function step(now) {
        if (g.fireAnimToken !== token) return;
        const p = Math.min(1, (now - start) / duration);
        g.kick = p < 0.25 ? (p / 0.25) * top : (1 - (p - 0.25) / 0.75) * top;
        applyUziTransforms(gd);
        if (p >= 1) {
            g.kick = 0;
            applyUziTransforms(gd);
        } else requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function tryFireUzi() {
    if (pvp.isDown || duelFreezeMovement) return;
    const gd = heldUziModel.userData;
    const g = gd.gun;
    if (reloadAnim.active) return;
    if (equipAnim.state !== 'idle') return;
    const now = performance.now() / 1000;
    if (now - g.lastFireTime < UZI.fireInterval - 0.002) return;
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
    triggerMuzzleFlashFX(gd);
    crosshairKick = 8;
    addWeaponBloom('uzi');
    const shot = fireBulletShot(gd, 'uzi');
    broadcastFireEvent('uzi', bulletShotPayload(shot));
    runUziFireAnimation(gd);
    updateAmmoUI();
    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.014;
        fpRecoilOffset.z += 0.024;
        fpRecoilPitch -= 0.035;
    }
}

// リロードは台本(sidearm_gmo.js)で動く。残弾があってもなくても 1.50 秒
function triggerUziReload() {
    if (!isUziHeldNow() || reloadAnim.active) return;
    if (equipAnim.state !== 'idle' || pvp.isDown) return;
    const gd = heldUziModel.userData,
        g = gd.gun;
    if (g.magAmmo >= g.maxAmmo) return;
    if (!canReloadWithReserve(g, g.maxAmmo - g.magAmmo)) {
        gunAudio.playDryClick();
        return;
    }
    stopAutoFireHold();
    Object.assign(reloadAnim, {
        active: true,
        phase: 'tilt_in',
        t: 0,
        gunData: gd,
        isRifle: false,
        isAR: false,
        arRack: g.magAmmo <= 0,
    });
    gmoStartReload('uzi');
    broadcastReloadEvent('uzi', !reloadAnim.arRack);
}

function cancelUziReload() {
    // 途中でやめる(持ち替え・補充)
    if (!reloadAnim.active || reloadAnim.gunData !== heldUziModel.userData) return;
    reloadAnim.active = reloadAnim.gmo = false;
    reloadAnim.phase = 'idle';
    gmoStop(player);
    applyUziTransforms(heldUziModel.userData);
}

const _epQ = new THREE.Quaternion(),
    _epQ2 = new THREE.Quaternion();
