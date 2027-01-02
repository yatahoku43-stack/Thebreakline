const loadoutOverlayEl = document.getElementById('loadout-overlay');
const loadoutBodyEl = document.getElementById('loadout-body');
const loadoutPreviewRowEl = document.getElementById('loadout-preview-row');
const loadoutBtnEl = document.getElementById('loadout-btn');

function renderLoadoutPreviewRow() {
    let html = '';
    LOADOUT_CATEGORIES.forEach((cat, i) => {
        const w = currentLoadout[cat.id];
        if (w) {
            html +=
                '<div class="loadout-preview-slot"><span class="loadout-preview-num">' +
                (i + 1) +
                '</span>' +
                weaponIconSvg(w, 'loadout-preview-icon') +
                '</div>';
        } else {
            html +=
                '<div class="loadout-preview-slot empty"><span class="loadout-preview-num">' +
                (i + 1) +
                '</span></div>';
        }
    });
    loadoutPreviewRowEl.innerHTML = html;
}

const LOADOUT_RARITY_RANK = { cheat: -1, lime: -0.5, vote: -0.4, xmas: -0.2, contraband: 0, prime: 1 };
function loadoutDisplayOrder(weapons) {
    const rank = (w) =>
        LOADOUT_RARITY_RANK[WEAPON_RARITY[w]] !== undefined ? LOADOUT_RARITY_RANK[WEAPON_RARITY[w]] : 2;
    return weapons
        .map((w, i) => [w, i])
        .sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1])
        .map((x) => x[0]);
}

function renderLoadoutScreen() {
    let html = '';
    LOADOUT_CATEGORIES.forEach((cat) => {
        html += '<div class="loadout-cat">';
        html += '<div class="loadout-cat-head"><div class="loadout-cat-name">' + cat.name + '</div>';
        if (cat.weapons.length === 1) html += '<div class="loadout-cat-note">今後追加予定</div>';
        html += '</div><div class="loadout-options">';
        if (cat.weapons.length === 0) {
            html += '<div class="loadout-empty-note">まだ武器がありません(今後追加されます)</div>';
        } else {
            if (cat.weapons.length > 1) {
                html +=
                    '<div class="loadout-option loadout-random" data-cat="' +
                    cat.id +
                    '" data-random="1">' +
                    shuffleIconSvg('loadout-opt-icon') +
                    '<div class="loadout-opt-name">ランダム</div></div>';
            }

            for (const w of loadoutDisplayOrder(cat.weapons)) {
                if (!weaponVisibleToMe(w)) continue;
                const sel = currentLoadout[cat.id] === w;
                const rarity = WEAPON_RARITY[w] ? ' rarity-' + WEAPON_RARITY[w] : '';
                html +=
                    '<div class="loadout-option' +
                    (sel ? ' selected' : '') +
                    rarity +
                    '" data-cat="' +
                    cat.id +
                    '" data-weapon="' +
                    w +
                    '">' +
                    (sel ? LOADOUT_CHECK_BADGE : '') +
                    weaponIconSvg(w, 'loadout-opt-icon') +
                    '<div class="loadout-opt-name">' +
                    (WEAPON_RARITY[w] === 'contraband' || isCheatWeapon(w)
                        ? '<span class="contraband-text' +
                          (WEAPON_RARITY[w] === 'cheat'
                              ? ' cheat-text'
                              : WEAPON_RARITY[w] === 'lime'
                                ? ' lime-text'
                                : WEAPON_RARITY[w] === 'vote'
                                  ? ' vote-text'
                                  : '') +
                          '">' +
                          (WEAPON_DISPLAY_NAME[w] || w) +
                          '</span>'
                        : WEAPON_DISPLAY_NAME[w] || w) +
                    '</div></div>';
            }

            if (cat.id === 'primary' && currentLoadout.primary === 'sniper')
                html +=
                    '<div class="loadout-zoom"><span>スコープの倍率</span>' +
                    SCOPE_ZOOMS.map(
                        (z) =>
                            '<button type="button" class="' +
                            (z === scopeZoom ? 'on' : '') +
                            '" data-zoom="' +
                            z +
                            '">' +
                            z +
                            '倍</button>'
                    ).join('') +
                    '</div>';
            if (cat.id === 'secondary')
                html += '<div class="loadout-option loadout-blank" data-blank="1" aria-hidden="true"></div>';
        }
        html += '</div></div>';
    });
    loadoutBodyEl.innerHTML = html;
    renderLoadoutPreviewRow();
}

function selectLoadoutWeapon(catId, weaponKey) {
    if (!canEditLoadoutNow()) return;
    const cat = LOADOUT_CATEGORIES.find((c) => c.id === catId);
    if (!cat || !cat.weapons.includes(weaponKey)) return;
    if (!weaponVisibleToMe(weaponKey)) return;
    currentLoadout[catId] = weaponKey;
    saveLoadout();
    applyLoadoutToHotbar();
    renderSlotBarIcons();
    renderLoadoutScreen();
    if (vw.on) {
        loadoutOverlayEl.classList.add('vw-picked');
        vwShow(catId);
    }
    onDuelLoadoutPicked(catId);
}

function selectRandomLoadoutWeapon(catId) {
    const cat = LOADOUT_CATEGORIES.find((c) => c.id === catId);
    if (!cat || cat.weapons.length === 0) return;
    let pool = cat.weapons.filter((w) => weaponVisibleToMe(w) && (!isCheatWeapon(w) || (isLiteCheat(w) && chtOpen()))); // 管理者のおまかせに、チート武器を混ぜない
    if (pool.length > 1) pool = pool.filter((w) => w !== currentLoadout[catId]);
    const pick = pool[Math.floor(Math.random() * pool.length)];
    selectLoadoutWeapon(catId, pick);
}

function canEditLoadoutNow() {
    if (gameMode === 'lobby' && !duel.active) return true;
    if (RBIN.near) return true; // 射撃場の赤いゴミ箱のそば
    if (duel.active && duelFreezeMovement && isDuelCountdownPhase() && !duelLoadoutPick.locked) return true;
    if (isDuelRespawnEditOpen()) return true;
    return false;
}

const duelLoadoutPick = { token: 0, cats: new Set(), locked: false, readyRef: null, readyCb: null, goAt: 0 };
function onDuelLoadoutPicked(catId) {
    if (!duel.active || !isDuelCountdownPhase() || duelLoadoutPick.locked) return;
    duelLoadoutPick.cats.add(catId);
    const need = LOADOUT_CATEGORIES.filter((c) => c.weapons.length > 0).length;
    if (duelLoadoutPick.cats.size >= need) closeLoadoutScreen();
}

function lockDuelLoadout() {
    if (duelLoadoutPick.locked) return;
    duelLoadoutPick.locked = true;
    updateDuelLoadoutButton();
    if (fbDb && duel.roomId && duelLoadoutPick.token) {
        fbDb.ref('rooms/' + duel.roomId + '/loadoutReady/' + duelLoadoutPick.token + '/' + localPlayerId).set(true);
    }
}

function startDuelLoadoutPhase(startAt) {
    stopDuelLoadoutWatch();
    duelLoadoutPick.token = startAt;
    duelLoadoutPick.cats = new Set();
    duelLoadoutPick.locked = false;
    duelLoadoutPick.goAt = 0;
    if (!fbDb || !duel.roomId) return;
    const ref = fbDb.ref('rooms/' + duel.roomId + '/loadoutReady/' + startAt);
    const cb = (snap) => {
        if (duelLoadoutPick.token !== startAt || duelLoadoutPick.goAt) return;
        const ready = snap.val() || {};

        const members = Object.keys(duel.teams || {}).filter((id) => id === localPlayerId || remotePlayers[id]);
        if (!members.length || !members.every((id) => ready[id])) return;
        duelLoadoutPick.goAt = Math.min(startAt, Date.now() + DUEL_LOADOUT_ALL_READY_MS);
    };
    ref.on('value', cb);
    duelLoadoutPick.readyRef = ref;
    duelLoadoutPick.readyCb = cb;
}

function stopDuelLoadoutWatch() {
    if (duelLoadoutPick.readyRef) {
        try {
            duelLoadoutPick.readyRef.off('value', duelLoadoutPick.readyCb);
        } catch (e) {}
    }
    duelLoadoutPick.readyRef = null;
    duelLoadoutPick.readyCb = null;
}

function duelEffectiveRoundStart(startAt) {
    return duelLoadoutPick.token === startAt && duelLoadoutPick.goAt
        ? Math.min(startAt, duelLoadoutPick.goAt)
        : startAt;
}

let duelCountdownActive = false;
function isDuelCountdownPhase() {
    return duelCountdownActive;
}

// 試合の準備中(武器を選んでいる間)は、だれの攻撃も受けない。前のラウンドの攻撃が遅れて届いても、ここで止まる
function duelPrepNow() {
    return duel.active && duelCountdownActive;
}

function openLoadoutScreen() {
    if (!canEditLoadoutNow()) return;
    if (lbaArmed()) resetHeldWeaponAfterLoadoutChange();
    if (LOBBY_HANGAR && gameMode === 'lobby' && !duel.active && vwOpen()) return;
    renderLoadoutScreen();
    loadoutScreenOpen = true;
    loadoutOverlayEl.classList.add('active');
    setLobbyBgmMuffled(true);

    blExitLock();
}

function resetHeldWeaponAfterLoadoutChange() {
    if (currentHotbarSlot < 0 && !player.userData.heldGun) return;
    stopSickleDash();
    resetWarHornState();
    resetMedkitState();
    resetGrappleState();
    clearFlashBlind();
    resetShieldState();
    if (typeof stopAutoFireHold === 'function') stopAutoFireHold();
    unequipCurrent();

    if (heldKnifeModel.parent) heldKnifeModel.parent.remove(heldKnifeModel);
    knifeSwing.active = false;
    knifeSwing.progress = 0;
    fistAttack.punching = false;
    fistAttack.progress = 0;
    fistAttack.stage = 0;
    state.airJumpsUsed = 0;
    if (heldGrenadeModel.parent) heldGrenadeModel.parent.remove(heldGrenadeModel);
    if (heldMolotovModel.parent) heldMolotovModel.parent.remove(heldMolotovModel);
    if (heldSmokeModel.parent) heldSmokeModel.parent.remove(heldSmokeModel);
    if (heldFlashModel.parent) heldFlashModel.parent.remove(heldFlashModel);
    heldGrenadeModel.visible = true;
    heldMolotovModel.visible = true;
    heldSmokeModel.visible = true;
    heldFlashModel.visible = true;
    player.userData.heldGun = null;
    player.userData.isAiming = false;
    currentHotbarSlot = -1;
    equipAnim.state = 'idle';
    equipAnim.blend = 1;
    equipAnim.pendingSlot = -1;
    equipAnim.onDrawComplete = null;
    if (typeof updateSlotBarUI === 'function') updateSlotBarUI();
    if (typeof updateAmmoUI === 'function') updateAmmoUI();
}

function closeLoadoutScreen() {
    if (!loadoutScreenOpen) return;
    if (vw.on && vw.sel && gameMode === 'lobby' && !duel.active) {
        vwBack();
        return;
    } // 選択画面の「決定」は、陳列の画面へ戻る
    vwClose();
    loadoutScreenOpen = false;
    if (duel.active && isDuelCountdownPhase()) lockDuelLoadout();
    loadoutOverlayEl.classList.remove('active');
    setLobbyBgmMuffled(false);

    rbinClosed();
    if (duel.active) resetHeldWeaponAfterLoadoutChange();

    if (!isMobileDevice() && startOverlay.style.display === 'none') {
        blRequestLock();
    }
}

(function bindLoadoutInput() {
    let suppressNextClick = false;
    const handle = (e) => {
        const opt = e.target.closest ? e.target.closest('.loadout-option') : null;
        if (!opt) return false;
        if (opt.dataset.blank === '1') return true;
        if (opt.dataset.random === '1') {
            if (!canEditLoadoutNow()) return true;
            selectRandomLoadoutWeapon(opt.dataset.cat);
            return true;
        }
        selectLoadoutWeapon(opt.dataset.cat, opt.dataset.weapon);
        return true;
    };
    const zoomPick = (e) => {
        const b = e.target.closest && e.target.closest('[data-zoom]');
        if (!b) return false;
        if (canEditLoadoutNow()) {
            setScopeZoom(+b.dataset.zoom);
            renderLoadoutScreen();
        }
        return true;
    };
    loadoutBodyEl.addEventListener('click', (e) => {
        if (suppressNextClick) {
            suppressNextClick = false;
            return;
        }
        if (zoomPick(e)) return;
        handle(e);
    });

    let touchStartY = null,
        touchMoved = false;
    loadoutBodyEl.addEventListener(
        'touchstart',
        (e) => {
            touchStartY = e.touches[0].clientY;
            touchMoved = false;
        },
        { passive: true }
    );
    loadoutBodyEl.addEventListener(
        'touchmove',
        (e) => {
            if (touchStartY !== null && Math.abs(e.touches[0].clientY - touchStartY) > 8) touchMoved = true;
        },
        { passive: true }
    );
    loadoutBodyEl.addEventListener(
        'touchend',
        (e) => {
            if (touchMoved) return;
            if (zoomPick(e) || handle(e)) {
                suppressNextClick = true;
                e.preventDefault();
            }
        },
        { passive: false }
    );
})();
document.getElementById('loadout-close-btn').addEventListener('click', closeLoadoutScreen);
document.getElementById('loadout-close-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        closeLoadoutScreen();
    },
    { passive: false }
);

loadoutOverlayEl.addEventListener('click', (e) => {
    if (e.target === loadoutOverlayEl) closeLoadoutScreen();
});
loadoutBtnEl.addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        openLoadoutScreen();
    },
    { passive: false }
);
loadoutBtnEl.addEventListener('click', (e) => {
    e.preventDefault();
    openLoadoutScreen();
});

window.addEventListener('keydown', (e) => {
    if (isChatTyping()) return;
    if (vw.on && (skinShop.open || finUi.open || accOpenNow)) return;
    if (e.key === 'Escape' && loadoutScreenOpen) {
        closeLoadoutScreen();
        return;
    }
    if (vw.on && !vw.sel && vwKey(e)) {
        e.preventDefault();
        return;
    }
    if (e.key.toLowerCase() === 'l' && !e.repeat) {
        if (loadoutScreenOpen) closeLoadoutScreen();
        else openLoadoutScreen();
    }
});
