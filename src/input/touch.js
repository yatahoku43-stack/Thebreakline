const joystickZone = document.getElementById('joystick-zone');
const joystickBase = document.getElementById('joystick-base');
const joystickKnob = document.getElementById('joystick-knob');
let joystickTouchId = null;
const JOY_RADIUS = 55;

function getJoystickCenter() {
    const rect = joystickBase.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

// 指を離した知らせは、画面の端からの操作・通知・画面の回転などで届かないことがある(iOSで多い)。前は、その指を待ち続けて
// スティックが倒れたまま二度と触れなくなっていた。今は、新しく触った指がいつでも引き継ぎ、離したことも別の道(pointer)で見る
let joyPtr = null;
function joyReset() {
    joystickTouchId = null;
    joyPtr = null;
    joystickKnob.style.left = joystickKnob.style.top = '33px';
    state.moveForward = state.moveRight = 0;
}
joystickZone.addEventListener(
    'pointerdown',
    (e) => {
        if (e.pointerType === 'touch') joyPtr = e.pointerId;
    },
    { passive: true }
);
for (const t of ['pointerup', 'pointercancel'])
    window.addEventListener(
        t,
        (e) => {
            if (joyPtr !== null && e.pointerId === joyPtr) {
                if (joystickTouchId !== null) joyReset();
                joyPtr = null;
            }
        },
        true
    );
for (const t of ['blur', 'pagehide', 'orientationchange'])
    window.addEventListener(t, () => {
        if (joystickTouchId !== null) joyReset();
    });
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        joyReset();
        for (const k in keys) keys[k] = false;
    }
});

// PCで歩いている時に文字の欄へ移ると、キーを離したことが届かず、歩き続けていた。Macの Command も、押している間に離したキーが届かない
document.addEventListener('focusin', (e) => {
    const n = e.target && e.target.tagName;
    if (n === 'INPUT' || n === 'TEXTAREA') for (const k in keys) keys[k] = false;
});
window.addEventListener('keyup', (e) => {
    if (e.key === 'Meta') for (const k in keys) keys[k] = false;
});

joystickZone.addEventListener(
    'touchstart',
    (e) => {
        const t = e.changedTouches[e.changedTouches.length - 1];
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
    const dz = cfg.dead / 100,
        mag = Math.min(1, dist / radius),
        k = mag > dz ? (mag - dz) / (1 - dz) / (mag || 1) : 0; // 遊び
    state.moveRight = (dx / radius) * k;
    state.moveForward = (-dy / radius) * k;
}

joystickZone.addEventListener(
    'touchmove',
    (e) => {
        if (e.cancelable) e.preventDefault();
        if (joystickTouchId === null && e.changedTouches[0]) joystickTouchId = e.changedTouches[0].identifier; // 途中で切れても、指が動けば続ける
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
    const [kx, ky] = lookK(true);
    if (dx || dy) aas.lookAt = performance.now() / 1000;
    state.yaw -= dx * 0.0045 * kx;
    state.pitch -= dy * 0.0045 * ky;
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
        if (t) {
            startLookTouch(t);
            tapFireDown(t);
        }
    },
    { passive: true }
);
// 続けて2回触ると攻撃(設定)
const tapFire = { id: null, at: -9999, x: 0, y: 0 };
function tapFireDown(t) {
    const now = performance.now();
    if (
        cfg.tapFire &&
        tapFire.id === null &&
        now - tapFire.at < 280 &&
        Math.hypot(t.clientX - tapFire.x, t.clientY - tapFire.y) < 60
    ) {
        tapFire.id = t.identifier;
        tapFire.at = -9999;
        tryFireGun();
        startAutoFireHold();
        startSickleFireHold();
        return;
    }
    tapFire.at = now;
    tapFire.x = t.clientX;
    tapFire.y = t.clientY;
}

function tapFireUp(t) {
    if (t.identifier !== tapFire.id) return;
    tapFire.id = null;
    stopAutoFireHold();
    stopSickleFireHold();
    releaseGrenadeCook();
}

lookZone.addEventListener(
    'touchmove',
    (e) => {
        if (e.cancelable) e.preventDefault();
        for (const t of e.changedTouches) moveLookTouch(t);
    },
    { passive: false }
);

function endLook(e) {
    for (const t of e.changedTouches) {
        endLookTouchIfMatches(t);
        tapFireUp(t);
    }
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
        if (!cfgSlideWant()) handleSlideCrouchButton();
    },
    { passive: false }
);
for (const t of ['touchend', 'touchcancel'])
    document.getElementById('slide-btn').addEventListener(t, () => cfgHoldUp('crouch'));
// ボタンを押した指で、そのまま視点を動かす(設定で「すべて」にした時)
for (const id of ['jump-btn', 'slide-btn', 'reload-btn', 'ads-btn']) {
    const el = document.getElementById(id);
    el.addEventListener(
        'touchstart',
        (e) => {
            if (cfg.padLook === 'all' && lookTouchId === null) startLookTouch(e.changedTouches[0]);
        },
        { passive: true }
    );
    el.addEventListener(
        'touchmove',
        (e) => {
            if (e.cancelable) e.preventDefault();
            for (const t of e.changedTouches) moveLookTouch(t);
        },
        { passive: false }
    );
    for (const t of ['touchend', 'touchcancel']) el.addEventListener(t, endLook, { passive: true });
}
document.getElementById('fire-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        tryFireGun();
        startAutoFireHold();
        startSickleFireHold();

        if (lookTouchId === null && cfg.padLook !== 'off') startLookTouch(e.changedTouches[0]);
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
        cfgHoldUp('ads');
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
        cfgHoldUp('ads');
    },
    { passive: false }
);
