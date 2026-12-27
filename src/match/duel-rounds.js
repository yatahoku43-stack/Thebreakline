function applyDuelRoundState(data) {
    if (data.teams) duel.teams = data.teams;
    if (data.mode) duel.mode = data.mode;
    if (data.hostId && !(p2pSession && p2pSession.hostId)) duel.hostId = data.hostId;

    duel.map = DUEL_MAPS.indexOf(data.map) >= 0 ? data.map : 'classic';
    if (activeDuelMap !== duel.map) setActiveDuelMap(duel.map);
    duel.sideA = data.sideA === 'orange' ? 'orange' : 'cyan';

    if (data.matchId && data.matchId !== duel.matchId) {
        duel.matchId = data.matchId;
        resetDuelStats();
    }
    duel.myTeam = duel.teams[localPlayerId] || duel.myTeam;
    const enemyTeam = duelEnemyTeamId();

    const spawns = data.spawns || {};
    duel.mySpawn = spawns[localPlayerId] || null;

    const enemyIds = Object.keys(duel.teams)
        .filter((id) => duel.teams[id] === enemyTeam)
        .sort();
    if (enemyIds.length) {
        duel.opponentId = enemyIds[0];
        duel.opponentSpawn = spawns[enemyIds[0]] || null;
    }
    duel.scores = duelScoresOf(data);
    duel.myScore = duel.scores[duel.myTeam] || 0;
    duel.opponentScore = duel.scores[enemyTeam] || 0;
    updateDuelScoreboard();

    if (data.phase === 'vote') {
        if (duel.phase !== 'vote-' + data.voteStartAt) {
            resetDuelStats();

            if (duelResultShow.active) {
                endDuelResultShow();
                const vo = document.getElementById('duel-victory-overlay');
                if (vo) vo.style.display = 'none';
                const br = document.getElementById('duel-btn-rematch');
                if (br) {
                    br.textContent = 'リマッチ';
                    br.disabled = false;
                }
                player.visible = true;
            }
        }
        duel.phase = 'vote-' + data.voteStartAt;
        showDuelVoteOverlay(data);
        return;
    }
    if (data.phase === 'countdown' && data.voteResult && duel.phase !== 'countdown-' + data.startAt) {
        showDuelVoteResult(data.voteResult);
    }
    if (data.phase === 'countdown' && duel.phase !== 'countdown-' + data.startAt) {
        duel.phase = 'countdown-' + data.startAt;
        duel.downed = {};
        beginDuelRoundCountdown(data.startAt);
    } else if (data.phase === 'matchEnd' && duel.phase !== 'matchEnd') {
        duel.phase = 'matchEnd';
        showDuelVictory(data.winnerTeam === duel.myTeam, data.winnerTeam);
    }
}

function resetAllUtilityCooldowns() {
    chtResetRound();

    coolerState.charges = COOLER.maxCharges;
    coolerState.regen = 0;
    coolerState.lastFire = -10;
    resetTrowelLocal();
    resetJumpPadLocal();
    frozenSelf.left = 0;
    frozenSelf.slowLeft = 0;

    resetWarHornState();
    resetMedkitState();
    resetGrappleState();
    resetShieldState();

    knifeThrust.cooldownLeft = 0;
    sickleAttack.cooldownLeft = 0;
    sickleAttack.dashCooldownLeft = 0;
    sickleAttack.dashHitCooldownLeft = 0;
    katanaParry.cooldownLeft = 0;
    satchelDetonateAnim.cooldownLeft = 0;

    resetBriefcaseLocal();
    resetLanceLocal();
    refillOrbital();
}
function refillAllGunAmmo() {
    for (const k in HELD_WEAPON_MODELS) {
        const reg = WEAPON_REGISTRY[k];
        if (reg && reg.refillAmmo) reg.refillAmmo(HELD_WEAPON_MODELS[k].userData);
    }
    resetAllUtilityCooldowns();
    clearAllBrickWalls();
    clearAllJumpPads();

    resetDuelReserve();
    if (typeof updateAmmoUI === 'function') updateAmmoUI();
}

function roundRefillGlock(gunData) {
    const g = gunData.gun;
    g.magAmmo = g.maxAmmo;
    g.chamber = 'LIVE';
    g.isCocked = true;
    g.isMagIn = true;
    g.isSlideLocked = false;

    g.slidePos = 0;
    g.barrelTilt = 0;
    g.firing = false;
    if (typeof applyGunTransforms === 'function') applyGunTransforms(gunData);
}

function roundRefillAR(gunData) {
    const g = gunData.gun;
    g.magAmmo = g.maxAmmo;
    g.isMagIn = true;
    g.isSlideLocked = false;
    g.slidePos = 0;
    g.firing = false;
}

function roundRefillShotgun(gunData) {
    const g = gunData.gun;
    if (gunData === heldShotgunModel.userData && shotgunAction.active) abortLocalShotgunAction();
    g.magAmmo = g.maxAmmo - 1;
    g.chamber = 'LIVE';
    g.isMagIn = true;
    g.reloading = false;
    g.pumping = false;
    g.spentInChamber = false;
    g.slidePos = 0;
    applyShotgunTransforms(gunData);
}

function roundRefillSniper(gunData) {
    const g = gunData.gun;
    g.magAmmo = g.maxAmmo;
    g.chambered = true;
    g.casingInChamber = false;
    g.isMagIn = true;
    g.isBolting = false;
    if (gunData === heldRifleModel.userData) awmReset(player, gunData);
    else {
        g.open = g.magOut = false;
        g.lift = g.pull = 0;
        awmApplyParts(gunData);
    }
}

function roundRefillFlareGun(gunData) {
    const g = gunData.gun;
    if (gunData === heldFlareGunModel.userData && flareReloadAnim.active) abortFlareReload();
    flareShellShow(gunData, 'live');
    g.chamber = 'LIVE';
    g.magAmmo = g.maxAmmo - 1;
    g.breakOpen = 0;
    g.spinAngle = 0;
    g.spinYaw = 0;
    g.reloading = false;
    g.firing = false;
}

function roundRefillRevolver(gunData) {
    if (gunData === heldRevolverModel.userData && player.userData.rev) abortRevolverReload();
    stopRevolverFanning();
    const rv = gunData.gun;
    rv.chambers = Array(REVOLVER_CHAMBERS).fill('LIVE');
    rv.currentChamber = REVOLVER_CHAMBERS - 1;
    rv.clipIn = true;
    rv.isMagIn = true;
    rv.reloading = false;
    rv.firing = false;
    rv.fanning = false;
    rv.craneOpen = 0;
    rv.ejectPush = 0;
    rv.latchPush = 0;
    rv.hammerCock = 0;
    rv.triggerPull = 0;
    refreshRevolverAmmoState(gunData);
    applyRevolverTransforms(gunData);
}

function roundRefillWildcat(gunData) {
    if (isWildcatHeldNow()) abortWildcatReload();
    resetWildcatRecoil();
    const wc = gunData.gun;
    wc.magAmmo = wc.maxAmmo;
    wc.isMagIn = true;
    wc.reloading = false;
    wc.firing = false;
    wc.boltPull = 0;
}

function updateDuelLoadoutButton() {
    const btn = document.getElementById('loadout-btn');
    if (!btn) return;
    if (duel.active)
        btn.style.display =
            (duelCountdownActive && !duelLoadoutPick.locked) || isDuelRespawnEditOpen() ? 'flex' : 'none';
}

const DUEL_RESPAWN_PROT_MS = 5000;
const DUEL_RESPAWN_EDIT_MS = 10000;
const DUEL_RESPAWN_EDIT_MOVE = 0.35;
const duelRespawnProt = { until: 0 };
const duelRespawnEdit = { until: 0, x: 0, z: 0 };
function isDuelSpawnProtected() {
    return duel.active && isDuelRespawnMode() && !pvp.isDown && Date.now() < duelRespawnProt.until;
}
function isDuelRespawnEditOpen() {
    return duel.active && isDuelRespawnMode() && !pvp.isDown && Date.now() < duelRespawnEdit.until;
}
function clearDuelRespawnGrace() {
    duelRespawnProt.until = 0;
    closeDuelRespawnEdit();
}
function closeDuelRespawnEdit() {
    if (!duelRespawnEdit.until) return;
    duelRespawnEdit.until = 0;
    if (loadoutScreenOpen) closeLoadoutScreen();
    updateDuelLoadoutButton();
}

function updateDuelRespawnGrace() {
    if (duelRespawnEdit.until) {
        const moved =
            Math.hypot(player.position.x - duelRespawnEdit.x, player.position.z - duelRespawnEdit.z) >
            DUEL_RESPAWN_EDIT_MOVE;
        if (!isDuelRespawnEditOpen() || moved) closeDuelRespawnEdit();
    }
    const badge = document.getElementById('spawn-prot-badge');
    if (badge) {
        const prot = isDuelSpawnProtected();
        if (prot) {
            const txt = '無敵 ' + ((duelRespawnProt.until - Date.now()) / 1000).toFixed(1) + 's';
            if (badge.textContent !== txt) badge.textContent = txt;
        }
        const disp = prot ? 'block' : 'none';
        if (badge.style.display !== disp) badge.style.display = disp;
    }
}

function updateRemoteSpawnProtBubble(entry, delta) {
    const on = !!entry.spawnProt && entry.mesh && entry.mesh.visible;
    if (!entry.spawnProtBubble) {
        if (!on) return;
        const m = new THREE.Mesh(
            new THREE.SphereGeometry(1.05, 20, 14),
            new THREE.MeshBasicMaterial({
                color: 0x66e0ff,
                transparent: true,
                opacity: 0.22,
                depthWrite: false,
                side: THREE.DoubleSide,
            })
        );
        m.raycast = () => {};
        m.position.y = 0.95;
        entry.mesh.add(m);
        entry.spawnProtBubble = m;
        entry.spawnProtPhase = 0;
    }
    const b = entry.spawnProtBubble;
    b.visible = on;
    if (on) {
        entry.spawnProtPhase += delta;
        b.material.opacity = 0.16 + 0.08 * Math.sin(entry.spawnProtPhase * 6);
    }
}

function beginDuelRoundCountdown(startAt) {
    hideDuelRespawnScreen();
    clearDuelRespawnGrace();
    duel.currentRoundStartAt = startAt;
    if (!accMatchT0 || accLastMatch === duel.roomId + '|' + (duel.matchId || '')) accMatchStarted();
    rankMatchStarted();
    duel.downed = {};
    duelLifeDamagers = {};
    if (duelSpectateTimer) {
        clearInterval(duelSpectateTimer);
        duelSpectateTimer = null;
    }
    pvp.isDown = false;
    pvp.hp = pvp.maxHp;
    if (typeof resetThrowables === 'function') resetThrowables();
    updateHpUI();
    const downOverlay = document.getElementById('down-overlay');
    if (downOverlay) downOverlay.style.display = 'none';
    const deathOverlay = document.getElementById('duel-death-overlay');
    if (deathOverlay) deathOverlay.style.display = 'none';
    hideDuelRoundResult();
    clearAllCorpses();

    const victoryOverlay = document.getElementById('duel-victory-overlay');
    if (victoryOverlay) victoryOverlay.style.display = 'none';
    endDuelResultShow();
    const btnRematch = document.getElementById('duel-btn-rematch');
    if (btnRematch) {
        btnRematch.textContent = 'リマッチ';
        btnRematch.disabled = false;
    }
    duelSpectateTarget = null;
    player.visible = true;
    state.thirdPersonForcedByDeath = false;
    if (!duel.spectator && !isMobileDevice() && !blIsLocked()) blRequestLock();

    if (duel.mySpawn && !duel.spectator) {
        player.position.set(duel.mySpawn.x, duelGroundAt(duel.mySpawn.x, duel.mySpawn.z), duel.mySpawn.z);
        state.velocityY = 0;

        if (duel.mode === '2v2v2' || duel.mode === 'ffa') {
            state.yaw = Math.atan2(-duel.mySpawn.x, -duel.mySpawn.z);
        } else if (duel.opponentSpawn) {
            state.yaw = Math.atan2(duel.opponentSpawn.x - duel.mySpawn.x, duel.opponentSpawn.z - duel.mySpawn.z);
        }
    }
    duelFreezeMovement = true;
    duel.battleStartMs = 0;
    duel.timeUp = false;
    duel.timeoutFired = false;
    duel.roundDecided = false;
    {
        const te = document.getElementById('duel-timer');
        if (te) {
            te.style.display = 'none';
            te.className = '';
        }
    }
    duelCountdownActive = true;
    if (duel.spectator) {
        startDuelLoadoutPhase(startAt);
        duelLoadoutPick.locked = true;
        player.visible = false;
    } else {
        startDuelLoadoutPhase(startAt);
        updateDuelLoadoutButton();

        resetHeldWeaponAfterLoadoutChange();
        refillAllGunAmmo();
        applyLoadoutToHotbar();
        renderSlotBarIcons();
    }

    const countdownEl = document.getElementById('duel-round-countdown');
    const numberEl = document.getElementById('duel-round-countdown-number');
    const labelEl = document.getElementById('duel-round-countdown-label');
    const hintEl = document.getElementById('duel-round-countdown-hint');
    if (hintEl && duel.spectator) hintEl.innerHTML = '';
    else if (hintEl)
        hintEl.innerHTML = isMobileDevice() ? 'ロードアウトボタンで装備を変更' : '<kbd>L</kbd>ロードアウトを変更';
    const progEl = document.getElementById('duel-round-countdown-prog');
    let shownSec = -1,
        pointSfx = false;
    if (countdownEl) countdownEl.style.display = 'flex';
    const myRoundToken = startAt;

    function tick() {
        if (duel.currentRoundStartAt !== myRoundToken) {
            if (!duel.active && countdownEl) countdownEl.style.display = 'none';
            return;
        }
        const remainMs = duelEffectiveRoundStart(startAt) - Date.now();
        if (remainMs <= 0) {
            if (countdownEl) countdownEl.style.display = 'none';
            duelFreezeMovement = !!duel.spectator;
            duelCountdownActive = false;
            duel.battleStartMs = Date.now();

            if (typeof loadoutScreenOpen !== 'undefined' && loadoutScreenOpen) closeLoadoutScreen();
            stopDuelLoadoutWatch();
            updateDuelLoadoutButton();
            return;
        }
        const remainSec = Math.ceil(remainMs / 1000);

        if (numberEl && remainSec !== shownSec) {
            shownSec = remainSec;
            numberEl.textContent = String(remainSec);
            sfxNumber(numberEl.textContent);
            numberEl.classList.remove('pop');
            void numberEl.offsetWidth;
            numberEl.classList.add('pop');
        }

        if (progEl) progEl.style.strokeDashoffset = String(339.3 * (1 - (remainMs % 1000) / 1000));
        if (labelEl) {
            const mpCount = duelMatchPointTeamCount();
            const sudden = mpCount >= 2;
            const matchPt = mpCount >= 1;
            if (!pointSfx && remainMs <= DUEL_ROUND_COUNTDOWN_MS) {
                pointSfx = true;
                if (matchPt) playSfx(sudden ? 'sudden_death' : 'match_point');
            }
            const html = sudden
                ? '<span class="v alert sudden">サドンデス</span>'
                : matchPt
                  ? '<span class="v alert">マッチポイント</span>'
                  : '<span class="k">MAP</span><span class="v">' +
                    (DUEL_MAP_LABEL[duel.map] || DUEL_MAP_LABEL.classic) +
                    '</span>';
            if (labelEl.innerHTML !== html) labelEl.innerHTML = html;
        }
        requestAnimationFrame(tick);
    }
    tick();

    setTimeout(() => {
        if (duel.currentRoundStartAt !== myRoundToken || !duelCountdownActive || duelLoadoutPick.locked) return;
        if (!loadoutScreenOpen) openLoadoutScreen();
    }, 700);
}
