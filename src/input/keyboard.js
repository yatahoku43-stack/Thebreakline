const keys = {};

const KEY_LOOK_YAW_SPEED = 2.4;
const KEY_LOOK_PITCH_SPEED = 1.7;
const KEY_FIRE = 'j',
    KEY_ADS = 'k',
    KEY_QUICK_UTILITY = 'q',
    KEY_QUICK_MELEE = 'f';
let keyboardMoveWasActive = false;
function isGameplayKeyBlocked() {
    return isChatTyping() || isLoadoutScreenOpen();
}
window.addEventListener('keydown', (e) => {
    if (isChatTyping()) return;
    keys[e.key.toLowerCase()] = true;

    if (e.key.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    const k = e.key.toLowerCase();

    if (!e.repeat && !isLoadoutScreenOpen()) {
        if (k === KEY_FIRE) {
            tryFireGun();
            startAutoFireHold();
            startSickleFireHold();
        }
        if (k === KEY_ADS) toggleAds();
        if (k === KEY_QUICK_UTILITY) tryQuickUtility();
        if (k === KEY_QUICK_MELEE) tryQuickMelee();
        if (k === KEY_INSPECT) inspPress();
    }
    if (e.key.toLowerCase() === 'c') toggleView();
    if (e.code === 'Space') tryJump();
    if (e.key === 'Shift' && !adminState.fly) handleSlideCrouchButton();
    if (e.key === 'Control' || e.key.toLowerCase() === 'z') toggleCrouch();
    if (e.key.toLowerCase() === 'r') reloadGun();

    if (e.key.toLowerCase() === 'v') toggleARFireMode();
    if (k === 'x' && !e.repeat && localIsAdmin && adminState.clickTp) adminTeleportToAim();

    if (!e.repeat && e.code >= 'Digit1' && e.code <= 'Digit4' && !isLoadoutScreenOpen()) {
        equipHotbarSlot(parseInt(e.code.slice(5), 10) - 1);
    }
});
window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();

    if (k === KEY_FIRE) {
        stopAutoFireHold();
        stopSickleFireHold();
        releaseGrenadeCook();
    }

    if (k === KEY_ADS) {
        releaseSatchelDetonate();
        releaseBriefcaseAds();
        releaseLanceAds();
    }
    if (!isChatTyping()) keys[k] = false;
});

function tryJump() {
    if (lobbySeat.active) {
        lobbySeatStand();
        return;
    }
    if (grappledStunned()) return;
    if (adminFx.frozen) return;
    if (state.onGround) {
        if (state.sliding) {
            state.sliding = false;
            state.slideCooldown = SLIDE_COOLDOWN;
        }

        if (state.crouching) state.crouching = false;
        state.velocityY = JUMP_SPEED * adminJumpMul();
        state.onGround = false;
        state.airJumpsUsed = 0;
        return;
    }

    if (adminState.airJump && !pvp.isDown && !duelFreezeMovement) {
        state.velocityY = JUMP_SPEED * adminJumpMul();
        return;
    }
    if (!isFistHeldNow() && !isHolding('dagger')) return;
    if (state.airJumpsUsed >= FIST_CONFIG.airJumps) return;
    if (pvp.isDown || duelFreezeMovement) return;
    state.airJumpsUsed++;

    state.velocityY = JUMP_SPEED;
    gunAudio.playFistWhoosh();
}

function toggleSlide() {
    if (state.sliding) {
        state.sliding = false;
        state.slideCooldown = SLIDE_COOLDOWN;
        if (state.onGround) {
            state.velocityY = SLIDE_CANCEL_HOP_SPEED;
            state.onGround = false;
        }
        return;
    }
    if (!state.onGround) return;
    if (state.slideCooldown > 0) return;
    if (!state.isRunning) return;

    const forwardX = Math.sin(state.yaw);
    const forwardZ = Math.cos(state.yaw);
    const rightX = Math.sin(state.yaw - Math.PI / 2);
    const rightZ = Math.cos(state.yaw - Math.PI / 2);
    let dirX = forwardX * state.moveForward + rightX * state.moveRight;
    let dirZ = forwardZ * state.moveForward + rightZ * state.moveRight;
    const len = Math.hypot(dirX, dirZ);
    if (len < 0.001) {
        dirX = Math.sin(player.rotation.y);
        dirZ = Math.cos(player.rotation.y);
    } else {
        dirX /= len;
        dirZ /= len;
    }
    state.sliding = true;
    state.slideStartAt = performance.now();
    state.slideVelX = dirX * SLIDE_START_SPEED;
    state.slideVelZ = dirZ * SLIDE_START_SPEED;
}

function toggleCrouch() {
    if (lobbySeat.active) {
        lobbySeatStand();
        return;
    }
    if (state.sliding) return;
    if (pvp.isDown || duelFreezeMovement) return;
    state.crouching = !state.crouching;
}

function handleSlideCrouchButton() {
    if (state.isRunning) {
        toggleSlide();
    } else {
        toggleCrouch();
    }
}

const slideBtnIconSlideEl = document.getElementById('slide-btn-icon-slide');
const slideBtnIconCrouchEl = document.getElementById('slide-btn-icon-crouch');
let lastSlideBtnIsRunning = null;
function updateSlideCrouchBtnIcon() {
    if (state.isRunning === lastSlideBtnIsRunning) return;
    lastSlideBtnIsRunning = state.isRunning;
    if (slideBtnIconSlideEl) slideBtnIconSlideEl.style.display = state.isRunning ? '' : 'none';
    if (slideBtnIconCrouchEl) slideBtnIconCrouchEl.style.display = state.isRunning ? 'none' : '';

    if (state.isRunning && state.crouching) state.crouching = false;
}
