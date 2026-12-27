const joystickZone = document.getElementById('joystick-zone');
const joystickBase = document.getElementById('joystick-base');
const joystickKnob = document.getElementById('joystick-knob');
let joystickTouchId = null;
const JOY_RADIUS = 55;

function getJoystickCenter() {
    const rect = joystickBase.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

joystickZone.addEventListener(
    'touchstart',
    (e) => {
        if (joystickTouchId !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        joystickTouchId = t.identifier;
        updateJoystickFromTouch(t);
    },
    { passive: true }
);

function updateJoystickFromTouch(t) {
    const center = getJoystickCenter();

    const joyScale = typeof getHudScale === 'function' ? getHudScale('joystick') : 1;
    const radius = JOY_RADIUS * joyScale;
    let dx = t.clientX - center.x;
    let dy = t.clientY - center.y;
    const dist = Math.hypot(dx, dy);
    if (dist > radius) {
        dx = (dx / dist) * radius;
        dy = (dy / dist) * radius;
    }
    joystickKnob.style.left = 33 + dx / joyScale + 'px';
    joystickKnob.style.top = 33 + dy / joyScale + 'px';
    state.moveRight = dx / radius;
    state.moveForward = -dy / radius;
}

joystickZone.addEventListener(
    'touchmove',
    (e) => {
        if (e.cancelable) e.preventDefault();
        for (const t of e.changedTouches) {
            if (t.identifier !== joystickTouchId) continue;
            updateJoystickFromTouch(t);
        }
    },
    { passive: false }
);

function endJoystick(e) {
    for (const t of e.changedTouches) {
        if (t.identifier !== joystickTouchId) continue;
        joystickTouchId = null;
        joystickKnob.style.left = '33px';
        joystickKnob.style.top = '33px';
        state.moveForward = 0;
        state.moveRight = 0;
    }
}
joystickZone.addEventListener('touchend', endJoystick, { passive: true });
joystickZone.addEventListener('touchcancel', endJoystick, { passive: true });

const lookZone = document.getElementById('look-zone');
let lookTouchId = null;
let lastLookPos = { x: 0, y: 0 };

function startLookTouch(t) {
    lookTouchId = t.identifier;
    lastLookPos = { x: t.clientX, y: t.clientY };
}

function moveLookTouch(t) {
    if (t.identifier !== lookTouchId) return;
    const dx = t.clientX - lastLookPos.x;
    const dy = t.clientY - lastLookPos.y;
    lastLookPos = { x: t.clientX, y: t.clientY };
    state.yaw -= dx * 0.0045 * LOOK_SENSITIVITY * scopeLookMult();
    state.pitch -= dy * 0.0045 * LOOK_SENSITIVITY * scopeLookMult();
    state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch));
}

function endLookTouchIfMatches(t) {
    if (t.identifier === lookTouchId) lookTouchId = null;
}

function isTouchStillActive(touchList, id) {
    for (let i = 0; i < touchList.length; i++) if (touchList[i].identifier === id) return true;
    return false;
}
function dropStaleTouchTracking(e) {
    const active = e.touches;
    if (!active) return;
    if (lookTouchId !== null && !isTouchStillActive(active, lookTouchId)) lookTouchId = null;
    if (joystickTouchId !== null && !isTouchStillActive(active, joystickTouchId)) {
        joystickTouchId = null;
        joystickKnob.style.left = '33px';
        joystickKnob.style.top = '33px';
        state.moveForward = 0;
        state.moveRight = 0;
    }
}

for (const ev of ['touchstart', 'touchend', 'touchcancel']) {
    document.addEventListener(ev, dropStaleTouchTracking, { capture: true, passive: true });
}

lookZone.addEventListener(
    'touchstart',
    (e) => {
        const t = e.changedTouches[e.changedTouches.length - 1];
        if (t) startLookTouch(t);
    },
    { passive: true }
);

lookZone.addEventListener(
    'touchmove',
    (e) => {
        if (e.cancelable) e.preventDefault();
        for (const t of e.changedTouches) moveLookTouch(t);
    },
    { passive: false }
);

function endLook(e) {
    for (const t of e.changedTouches) endLookTouchIfMatches(t);
}
lookZone.addEventListener('touchend', endLook, { passive: true });
lookZone.addEventListener('touchcancel', endLook, { passive: true });

renderer.domElement.addEventListener(
    'touchstart',
    (e) => {
        if (lookTouchId !== null) return;
        const t = e.changedTouches[e.changedTouches.length - 1];
        if (t) startLookTouch(t);
    },
    { passive: true }
);
renderer.domElement.addEventListener(
    'touchmove',
    (e) => {
        if (e.cancelable) e.preventDefault();
        for (const t of e.changedTouches) moveLookTouch(t);
    },
    { passive: false }
);
renderer.domElement.addEventListener('touchend', endLook, { passive: true });
renderer.domElement.addEventListener('touchcancel', endLook, { passive: true });

for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(
        ev,
        (e) => {
            if (e.cancelable) e.preventDefault();
        },
        { passive: false }
    );
}

document.getElementById('jump-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        tryJump();
    },
    { passive: false }
);
document.getElementById('view-toggle-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        toggleView();
    },
    { passive: false }
);
document.getElementById('slide-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        handleSlideCrouchButton();
    },
    { passive: false }
);
document.getElementById('fire-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        tryFireGun();
        startAutoFireHold();
        startSickleFireHold();

        if (lookTouchId === null) startLookTouch(e.changedTouches[0]);
    },
    { passive: false }
);
document.getElementById('fire-btn').addEventListener(
    'touchmove',
    (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) moveLookTouch(t);
    },
    { passive: false }
);
document.getElementById('fire-btn').addEventListener(
    'touchend',
    (e) => {
        e.preventDefault();
        stopAutoFireHold();
        stopSickleFireHold();
        releaseGrenadeCook();
        for (const t of e.changedTouches) endLookTouchIfMatches(t);
    },
    { passive: false }
);
document.getElementById('fire-btn').addEventListener(
    'touchcancel',
    (e) => {
        e.preventDefault();
        stopAutoFireHold();
        stopSickleFireHold();
        releaseGrenadeCook();
        for (const t of e.changedTouches) endLookTouchIfMatches(t);
    },
    { passive: false }
);
document.getElementById('reload-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        reloadGun();
    },
    { passive: false }
);

document.getElementById('selector-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        toggleARFireMode();
    },
    { passive: false }
);

document.getElementById('ads-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        toggleAds();
    },
    { passive: false }
);
document.getElementById('ads-btn').addEventListener(
    'touchend',
    (e) => {
        e.preventDefault();
        releaseSatchelDetonate();
        releaseBriefcaseAds();
        releaseLanceAds();
    },
    { passive: false }
);
document.getElementById('ads-btn').addEventListener(
    'touchcancel',
    (e) => {
        e.preventDefault();
        releaseSatchelDetonate();
        releaseBriefcaseAds();
        releaseLanceAds();
    },
    { passive: false }
);
