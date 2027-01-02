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
        if (k === KEY_QUICK_MELEE) {
            cfgQuickDown(true);
            tryQuickMelee();
        }
        if (k === KEY_INSPECT) inspPress();
    }
    if (e.key.toLowerCase() === 'c') toggleView();
    if (e.code === 'Space') tryJump();
    if (e.key === 'Shift' && !adminState.fly) {
        if (!cfg.autoRun) {
            if (!e.repeat) cfgRun = cfg.runToggle ? !cfgRun : true;
        } else if (!cfgSlideWant()) handleSlideCrouchButton();
    }
    if ((e.key === 'Control' || e.key.toLowerCase() === 'z') && !(cfg.crouchHold && e.repeat)) {
        if (cfg.autoRun) toggleCrouch();
        else if (!cfgSlideWant()) handleSlideCrouchButton();
    }
    if (k === 'v' && !e.repeat) sigSend();
    if (e.key.toLowerCase() === 'r') reloadGun();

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
        cfgHoldUp('ads');
    }
    if (k === KEY_QUICK_MELEE) cfgQuickDown(false);
    if (k === 'shift') cfgHoldUp(cfg.autoRun ? 'crouch' : 'run');
    if (k === 'control' || k === 'z') cfgHoldUp('crouch');
    if (!isChatTyping()) keys[k] = false;
});

// スライディングジャンプ: 滑っている時・滑り終わってすぐのジャンプは2割高く、空中にいる間だけ速く動ける。体の後ろに白い尾を引く
const SLJ = { up: Math.sqrt(1.2), air: 1.12, grace: 0.4 }; // 高さは速さの2乗
var slj = { on: false, endAt: -9 };
function sljSpeedMult() {
    return slj.on && !state.onGround ? SLJ.air : 1;
}

function sljReady() {
    return state.sliding || performance.now() / 1000 - slj.endAt < SLJ.grace;
}

function sljGo() {
    slj.on = true;
    slj.endAt = -9;
    return SLJ.up;
}
const sljTails = new Map(),
    _sjV = [0, 1, 2, 3].map(() => new THREE.Vector3());
const SLJ_TAIL = {
    life: 0.5,
    max: 40,
    rows: [
        [0, 1.02, 0.15],
        [0.17, 0.34, 0.075],
        [-0.17, 0.34, 0.075],
    ],
}; // [左右, 高さ, 太さ]: 背中と両足

function sljTail(mesh, on, delta) {
    let t = sljTails.get(mesh);
    if (!t && !on) return;
    const T = SLJ_TAIL,
        R = T.rows.length;
    if (!t) {
        const n = T.max * 3 * R,
            geo = new THREE.BufferGeometry(),
            idx = [];
        for (let r = 0; r < R; r++)
            for (let i = 0; i < T.max - 1; i++) {
                const a = (r * T.max + i) * 3;
                for (const k of [0, 1]) idx.push(a + k, a + k + 1, a + k + 3, a + k + 1, a + k + 4, a + k + 3);
            }
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
        geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
        geo.setIndex(idx);
        const m = new THREE.Mesh(
            geo,
            new THREE.MeshBasicMaterial({
                vertexColors: true,
                blending: THREE.AdditiveBlending,
                transparent: true,
                depthWrite: false,
                side: THREE.DoubleSide,
                fog: false,
            })
        );
        m.frustumCulled = false;
        m.renderOrder = 6;
        m.raycast = () => {};
        m.userData.noCull = true;
        scene.add(m);
        t = { m, geo, pts: [] };
        sljTails.set(mesh, t);
    }
    for (const q of t.pts) q.a += delta;
    while (t.pts.length && t.pts[0].a > T.life) t.pts.shift();
    if (on) {
        t.pts.push({ x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, w: mesh.rotation.y, a: 0 });
        if (t.pts.length > T.max) t.pts.shift();
    }
    const P = t.pts;
    t.m.visible = P.length > 1;
    if (!t.m.visible) return;
    const pos = t.geo.attributes.position,
        col = t.geo.attributes.color,
        [c, d, s, e] = _sjV;
    camera.getWorldPosition(e);
    for (let r = 0; r < R; r++)
        for (let i = 0; i < T.max; i++) {
            // 真ん中が明るく、両ふちと後ろの端で消える帯(黒 = 見えない)
            const q = P[Math.min(i, P.length - 1)],
                b = P[Math.min(i + 1, P.length - 1)],
                o = P[Math.max(0, Math.min(i, P.length - 1) - 1)],
                [sx, h, w] = T.rows[r],
                k = Math.max(0, 1 - q.a / T.life) * Math.min(1, i / 4),
                v = (r * T.max + i) * 3;
            c.set(q.x + Math.cos(q.w) * sx, q.y + h, q.z - Math.sin(q.w) * sx);
            d.set(b.x - o.x, b.y - o.y, b.z - o.z);
            s.copy(e).sub(c);
            const near = Math.max(0, Math.min(1, (s.length() - 0.9) / 1.1));
            s.cross(d);
            const L = s.length();
            s.multiplyScalar(L > 1e-5 ? (w * (0.25 + 0.75 * k)) / L : 0);
            pos.setXYZ(v, c.x + s.x, c.y + s.y, c.z + s.z);
            pos.setXYZ(v + 1, c.x, c.y, c.z);
            pos.setXYZ(v + 2, c.x - s.x, c.y - s.y, c.z - s.z);
            const g = k * k * 0.85 * near;
            col.setXYZ(v, 0, 0, 0);
            col.setXYZ(v + 1, g, g, g);
            col.setXYZ(v + 2, 0, 0, 0);
        }
    pos.needsUpdate = col.needsUpdate = true;
}

function updateSlj(delta) {
    if (
        slj.on &&
        (state.onGround ||
            pvp.isDown ||
            lobbySeat.active ||
            state.sliding ||
            adminState.fly ||
            grappleSelfMoving() ||
            rpgBlast.airborne)
    )
        slj.on = false; // 着地した瞬間に、速さは元へ戻る
    sljTail(player, slj.on && player.visible, delta);
    for (const id in remotePlayers) {
        // ほかの人の分は、滑っていた人が宙に浮いたことから分かる(通信は増やさない)
        const e = remotePlayers[id],
            L = e.localState;
        if (!e.mesh || !L) continue;
        const now = performance.now() / 1000;
        if (L.sliding && L.onGround !== false) e.sjAt = now;
        if (L.onGround !== false || e.isDown) e.sjOn = false;
        else if (!e.sjOn && now - (e.sjAt || -9) < SLJ.grace && L.onGround === false && !L.sliding) e.sjOn = true;
        sljTail(e.mesh, !!e.sjOn && e.mesh.visible, delta);
    }
    for (const [k, t] of sljTails)
        if (k !== player && !k.parent) {
            scene.remove(t.m);
            t.geo.dispose();
            t.m.material.dispose();
            sljTails.delete(k);
        }
}

function tryJump() {
    if (lobbySeat.active) {
        lobbySeatStand();
        return;
    }
    if (grappledStunned()) return;
    if (adminFx.frozen) return;
    if (state.onGround) {
        const up = sljReady() ? sljGo() : 1;
        if (state.sliding) {
            state.sliding = false;
            state.slideCooldown = SLIDE_COOLDOWN;
        }

        if (state.crouching) state.crouching = false;
        state.velocityY = JUMP_SPEED * up * adminJumpMul();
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
            state.velocityY = SLIDE_CANCEL_HOP_SPEED * sljGo();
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

// スマホの操作ボタンの絵。濃い灰色の円から、絵の形をくり抜く(100×100 の座標)。暗い所でも見えるように、抜いた所にうすい白を重ねる
const PAD_ICON = {
    ads:
        '<circle cx="50" cy="50" r="7"/><circle cx="50" cy="50" r="28.3" fill="none" stroke="currentColor" stroke-width="9.6" pathLength="360" stroke-dasharray="55 35" stroke-dashoffset="-17.5"/>' +
        [0, 90, 180, 270]
            .map(
                (a) =>
                    '<path transform="rotate(' +
                    a +
                    ' 50 50)" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" d="M46.7 12.6 H53.3 L54.2 33.8 H45.8 Z"/>'
            )
            .join(''),
    fire: '<path stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M79 26.6 L46 19.4 Q19.8 17 19.8 38 V52 Q21 65 27 78.4 L35.2 59.4 L49.6 88 L47.2 67.8 L39.4 56 L29.6 40.4 Q25 28 34 28 Q39 28.4 55 39.8 L66.7 47.2 L87 49 L60 34.6 Z"/><path stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M33.4 36 Q35.6 33.6 41 36.6 Q58 47.4 74 61.8 L77.4 64.4 Q79.4 66 77.6 68 L67.4 77 Q65 78.6 63.4 76.6 L61.8 73.4 L42 50.4 Q32.6 39 33.4 36 Z"/>',
    reload:
        '<path d="M22.6 50 A27.4 27.4 0 1 1 50 77.4" fill="none" stroke="currentColor" stroke-width="8.8"/><path stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M14.8 51 H32.2 L23.6 64 Z"/>' +
        [42.2, 57.8]
            .map(
                (x) =>
                    '<path transform="translate(' +
                    x +
                    ' 0)" d="M0 35.6 Q4.4 41 4.6 50 V58.6 L5.6 60.4 V64.2 H-5.6 V60.4 L-4.6 58.6 V50 Q-4.4 41 0 35.6 Z"/>'
            )
            .join(''),
    crouch: '<rect x="45.4" y="14.2" width="20.4" height="20.4" rx="6.6"/><path stroke="currentColor" stroke-width="3" stroke-linejoin="round" d="M25.2 32 H31.8 V51.4 H37.2 L28.5 64 L19.8 51.4 H25.2 Z"/><path stroke="currentColor" stroke-width="4" stroke-linejoin="round" d="M50.6 41.2 H66 L79.8 49.4 L77.4 54.4 L63 50.6 L62.6 60.4 L71.6 63.4 L73.6 67 L72.2 82.4 H66.6 L66.8 69 L53.8 66 L51.6 81 Q51 83.6 48.4 83 L34.8 80 L36.6 74.6 L45.4 73.6 Z"/>',
    slide: '<rect x="25" y="18" width="19.6" height="19.6" rx="6.4" transform="rotate(-16 35 28)"/><path fill="none" stroke="currentColor" stroke-width="12.5" stroke-linecap="round" stroke-linejoin="round" d="M36 47 L46 66 L62 54 L72 66"/><path fill="none" stroke="currentColor" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round" d="M47 70 L79 77"/><path fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" d="M40 47 L55 41"/><path fill="none" stroke="currentColor" stroke-width="5.4" stroke-linecap="round" d="M13 58 H26 M17 71 H33"/>',
    jump: '<path stroke="currentColor" stroke-width="5" stroke-linejoin="round" d="M50 14.6 L73 41 L70.6 43.2 H60 L57 84.6 H43 L40 43.2 H29.4 L27 41 Z"/>',
    view: '<path fill-rule="evenodd" d="M26 38 H36 L41 31 H59 L64 38 H74 Q79 38 79 43 V64 Q79 69 74 69 H26 Q21 69 21 64 V43 Q21 38 26 38 Z M50 42 A11 11 0 1 0 50 64 A11 11 0 1 0 50 42 Z"/><circle cx="50" cy="53" r="6"/><path d="M36 17 L25 22.5 L36 28 V24.8 H60 V20.2 H36 Z M64 72 L75 77.5 L64 83 V79.8 H40 V75.2 H64 Z"/>',
    nade: '<circle cx="48" cy="60" r="21"/><rect x="40" y="27" width="16" height="13" rx="3"/><path fill="none" stroke="currentColor" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round" d="M42 23 H62 L70 40"/><circle cx="33" cy="26" r="5.6" fill="none" stroke="currentColor" stroke-width="4"/>',
    melee: '<path stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" d="M79 20 Q80 41 51 62 L38 49 Z"/><path fill="none" stroke="currentColor" stroke-width="6.4" stroke-linecap="round" d="M32 47 L53 68"/><path fill="none" stroke="currentColor" stroke-width="10.5" stroke-linecap="round" d="M37 63 L25 75"/>',
    inspect:
        '<circle cx="44" cy="44" r="19" fill="none" stroke="currentColor" stroke-width="8.4"/><path fill="none" stroke="currentColor" stroke-width="10.5" stroke-linecap="round" d="M61 61 L75 75"/>',
};

function padIcon(id, icon, attr) {
    const el = document.getElementById(id);
    if (!el) return;
    const m = 'pad-m-' + icon,
        g = PAD_ICON[icon];
    el.insertAdjacentHTML(
        'beforeend',
        '<svg class="pad-i" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"' +
            (attr || '') +
            '><mask id="' +
            m +
            '" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><g fill="#000" color="#000">' +
            g +
            '</g></mask><circle class="pi-c" cx="50" cy="50" r="50" mask="url(#' +
            m +
            ')"/><g class="pi-g" fill="currentColor">' +
            g +
            '</g></svg>'
    );
}
for (const [id, k, at] of [
    ['fire-btn', 'fire'],
    ['ads-btn', 'ads'],
    ['reload-btn', 'reload'],
    ['jump-btn', 'jump'],
    ['view-toggle-btn', 'view'],
    ['slide-btn', 'slide', ' id="slide-btn-icon-slide" style="display:none"'],
    ['slide-btn', 'crouch', ' id="slide-btn-icon-crouch"'],
    ['quick-utility-btn', 'nade'],
    ['quick-melee-btn', 'melee'],
    ['inspect-btn', 'inspect'],
])
    padIcon(id, k, at);

// 押している間は水色。「離した」が届かないことがあるので、指が全部離れた時にもまとめて消す
for (const id of [
    'fire-btn',
    'ads-btn',
    'reload-btn',
    'jump-btn',
    'view-toggle-btn',
    'slide-btn',
    'quick-utility-btn',
    'quick-melee-btn',
    'inspect-btn',
]) {
    const el = document.getElementById(id),
        up = () => el.classList.remove('hold'),
        down = () => {
            if (!document.body.classList.contains('hud-editing')) el.classList.add('hold');
        };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('mousedown', down);
    for (const t of ['touchend', 'touchcancel']) el.addEventListener(t, up, { passive: true });
    for (const t of ['mouseup', 'mouseleave']) el.addEventListener(t, up);
}
{
    const all = (e) => {
        if (!e.touches || !e.touches.length)
            for (const x of document.querySelectorAll('.hold')) x.classList.remove('hold');
    };
    for (const t of ['touchend', 'touchcancel', 'blur'])
        window.addEventListener(t, all, { capture: true, passive: true });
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
