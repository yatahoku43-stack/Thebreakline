const SNIPER_HIP_SPREAD_ANGLE = 0.4;
const SNIPER_HIP_CROSSHAIR_GAP = 130;
let sniperHipGap = 0;

const crosshairEl = document.getElementById('crosshair');
const shotgunCrosshairEl = document.getElementById('shotgun-crosshair');
let crosshairKick = 0;

function equippedGunKind() {
    const g = player.userData.heldGun;
    const chtK = chtGunKind();
    if (chtK) return chtK;
    if (g === heldGunModel) return 'glock';
    if (g === heldRevolverModel) return 'revolver';
    if (g === heldWildcatModel) return 'wildcat';
    if (g === heldARModel) return 'ar';
    if (g === heldBurstModel) return 'burst';
    if (g === heldDmrModel) return 'dmr';
    if (g === heldRifleModel) return 'sniper';
    if (g === heldShotgunModel) return 'shotgun';
    if (g === heldCrossbowModel) return 'crossbow';
    if (g === heldUziModel) return 'uzi';
    if (g === heldEpistolModel) return 'epistol';
    if (g === heldDaggerModel) return 'dagger';
    if (g === heldExoModel) return 'exogun';
    if (g === heldErifleModel) return 'erifle';
    if (g === heldKar98kModel) return 'kar98k';
    return null;
}

const LOOK_SENSITIVITY_STORAGE_KEY = 'lookSensitivity';
const LOOK_SENSITIVITY_MIN = 0.2,
    LOOK_SENSITIVITY_MAX = 3.0,
    LOOK_SENSITIVITY_DEFAULT = 1.0;
function clampLookSensitivity(v) {
    v = Number(v);
    if (!isFinite(v)) return LOOK_SENSITIVITY_DEFAULT;
    return Math.max(LOOK_SENSITIVITY_MIN, Math.min(LOOK_SENSITIVITY_MAX, v));
}
let LOOK_SENSITIVITY = (() => {
    try {
        const saved = localStorage.getItem(LOOK_SENSITIVITY_STORAGE_KEY);
        return saved === null ? LOOK_SENSITIVITY_DEFAULT : clampLookSensitivity(parseFloat(saved));
    } catch (e) {
        return LOOK_SENSITIVITY_DEFAULT;
    }
})();
function setLookSensitivity(v) {
    LOOK_SENSITIVITY = clampLookSensitivity(v);
    try {
        localStorage.setItem(LOOK_SENSITIVITY_STORAGE_KEY, String(LOOK_SENSITIVITY));
    } catch (e) {}
}

const PERF_HUD_STORAGE_KEY = 'perfHudEnabled';
let PERF_HUD_ENABLED = (() => {
    try {
        return localStorage.getItem(PERF_HUD_STORAGE_KEY) === '1';
    } catch (e) {
        return false;
    }
})();
function setPerfHudEnabled(on) {
    PERF_HUD_ENABLED = !!on;
    try {
        localStorage.setItem(PERF_HUD_STORAGE_KEY, PERF_HUD_ENABLED ? '1' : '0');
    } catch (e) {}
}

const perfHud = { frames: 0, lastT: 0, fps: 0, ping: null, pingBusy: false, lastPingAt: 0, pingRef: null };
function updatePerfHud() {
    const el = document.getElementById('perf-hud');
    if (!el) return;
    const show = PERF_HUD_ENABLED && gameMode === 'lobby';
    el.classList.toggle('on', show);
    const now = performance.now();
    perfHud.frames++;
    if (!perfHud.lastT) perfHud.lastT = now;
    if (now - perfHud.lastT >= 500) {
        perfHud.fps = (perfHud.frames * 1000) / (now - perfHud.lastT);
        perfHud.frames = 0;
        perfHud.lastT = now;
        if (show) {
            const f = document.getElementById('perf-hud-fps');
            const fr = Math.round(perfHud.fps);
            f.textContent = 'FPS ' + fr;
            f.className = fr >= 50 ? 'good' : fr >= 30 ? 'mid' : 'bad';
            const pe = document.getElementById('perf-hud-ping');
            if (perfHud.ping === null) {
                pe.textContent = 'ping --';
                pe.className = '';
            } else {
                const pr = Math.round(perfHud.ping);
                pe.textContent = 'ping ' + pr + 'ms';
                pe.className = pr <= 80 ? 'good' : pr <= 160 ? 'mid' : 'bad';
            }
        }
    }
    if (!show || !onlineEnabled || !fbDb || !currentRoomId || perfHud.pingBusy || now - perfHud.lastPingAt < 2000)
        return;
    perfHud.lastPingAt = now;
    perfHud.pingBusy = true;
    const ref = fbDb.ref('rooms/' + currentRoomId + '/ping/' + localPlayerId);
    if (perfHud.pingRef !== ref.toString()) {
        perfHud.pingRef = ref.toString();
        ref.onDisconnect().remove();
    }
    const t0 = performance.now();
    ref.set(Date.now())
        .then(() => {
            perfHud.ping = performance.now() - t0;
        })
        .catch(() => {
            perfHud.ping = null;
        })
        .then(() => {
            perfHud.pingBusy = false;
        });
}

const AIM_ASSIST_STORAGE_KEY = 'aimAssistEnabled';
let AIM_ASSIST_ENABLED = (() => {
    try {
        const saved = localStorage.getItem(AIM_ASSIST_STORAGE_KEY);
        return saved === null ? true : saved === '1';
    } catch (e) {
        return true;
    }
})();

function setAimAssistEnabled(on) {
    AIM_ASSIST_ENABLED = !!on;
    try {
        localStorage.setItem(AIM_ASSIST_STORAGE_KEY, AIM_ASSIST_ENABLED ? '1' : '0');
    } catch (e) {}
    if (typeof publishPresenceMeta === 'function') publishPresenceMeta();
}
const AIM_ASSIST_CONE_RAD = THREE.MathUtils.degToRad(5.5 * 1.4);
const AIM_ASSIST_DEADZONE_RAD = THREE.MathUtils.degToRad(1.1);
const AIM_ASSIST_MAX_DIST = 30;
const AIM_ASSIST_BASE_PULL_RATE = 0.45;
const AIM_ASSIST_STRENGTH = 1.3;
const AIM_ASSIST_PULL_RATE = AIM_ASSIST_BASE_PULL_RATE * AIM_ASSIST_STRENGTH;

function shortestAngleDiff(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

const ADMIN_AIMBOT = { cone: THREE.MathUtils.degToRad(25), maxDist: 80, pullRate: 14 };
function updateAimAssist(delta) {
    const sup = adminState.aimbot;
    if (!sup && (!AIM_ASSIST_ENABLED || !isMobileDevice())) return;
    if (pvp.isDown || (gameMode !== 'arena' && !(sup && gameMode === 'duelArena'))) return;
    if (!equippedGunKind()) return;
    const coneRad = sup ? ADMIN_AIMBOT.cone : AIM_ASSIST_CONE_RAD;
    const maxDist = sup ? ADMIN_AIMBOT.maxDist : AIM_ASSIST_MAX_DIST;

    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const dir = currentAimForward();

    raycaster.set(eye, dir);
    raycaster.far = maxDist;
    const wallHits = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.far = Infinity;
    const wallDist = wallHits.length > 0 ? wallHits[0].distance : maxDist;

    const worldPos = new THREE.Vector3();
    let bestCandidate = null;
    let bestAngle = coneRad;

    for (const mesh of remoteHitMeshes) {
        const remoteId = mesh.userData.remoteId;
        const entry = remotePlayers[remoteId];
        if (!entry || entry.isDown || isTeammate(remoteId)) continue;
        if (sup && mesh.userData.hitPart !== 'head') continue;
        if (entry.remoteGameMode !== gameMode) continue;
        mesh.getWorldPosition(worldPos);
        const toTarget = worldPos.clone().sub(eye);
        const dist = toTarget.length();
        if (dist < 0.1 || dist > wallDist) continue;
        toTarget.normalize();
        const angle = dir.angleTo(toTarget);
        if (angle < bestAngle) {
            bestAngle = angle;
            bestCandidate = worldPos.clone();
        }
    }

    for (const mesh of dummyHitMeshes) {
        const dummy = mesh.userData.dummyRoot;
        if (!dummy || dummy.userData.respawnTimer > 0) continue;
        mesh.getWorldPosition(worldPos);
        const toTarget = worldPos.clone().sub(eye);
        const dist = toTarget.length();
        if (dist < 0.1 || dist > wallDist) continue;
        toTarget.normalize();
        const angle = dir.angleTo(toTarget);
        if (angle < bestAngle) {
            bestAngle = angle;
            bestCandidate = worldPos.clone();
        }
    }

    if (!bestCandidate || (!sup && bestAngle < AIM_ASSIST_DEADZONE_RAD)) return;

    const toBest = bestCandidate.clone().sub(eye).normalize();
    const targetYaw = Math.atan2(toBest.x, toBest.z);
    const targetPitch = Math.max(-1.3, Math.min(1.3, Math.asin(Math.max(-1, Math.min(1, toBest.y)))));

    const falloffLinear = THREE.MathUtils.clamp(
        (bestAngle - AIM_ASSIST_DEADZONE_RAD) / (AIM_ASSIST_CONE_RAD - AIM_ASSIST_DEADZONE_RAD),
        0,
        1
    );
    const falloff = falloffLinear * falloffLinear;
    const maxStep = sup ? ADMIN_AIMBOT.pullRate * delta : AIM_ASSIST_PULL_RATE * delta * falloff;
    state.yaw += THREE.MathUtils.clamp(shortestAngleDiff(state.yaw, targetYaw), -maxStep, maxStep);
    state.pitch += THREE.MathUtils.clamp(targetPitch - state.pitch, -maxStep, maxStep);
    state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch));
}

const SNIPER_AIR_MAGNET = {
    airDelay: 1.2,
    pullRate: AIM_ASSIST_BASE_PULL_RATE * 3,
    minPull: 0.35,
    cone: THREE.MathUtils.degToRad(5.5),
    maxDist: 160,
};
let sniperAirTime = 0;
function updateSniperAirMagnet(delta) {
    sniperAirTime = !state.onGround && !pvp.isDown ? sniperAirTime + delta : 0;
    if (sniperAirTime < SNIPER_AIR_MAGNET.airDelay) return;
    if (!state.adsActive || !isSniperHeldNow() || pvp.isDown || duelFreezeMovement) return;
    const eye = computeRenderEyeWorld();
    const dir = currentAimForward();
    const wp = new THREE.Vector3();
    let best = null,
        bestAngle = SNIPER_AIR_MAGNET.cone;
    const consider = (headMesh) => {
        headMesh.getWorldPosition(wp);
        const to = wp.clone().sub(eye);
        const dist = to.length();
        if (dist < 0.5 || dist > SNIPER_AIR_MAGNET.maxDist) return;

        to.normalize();
        const ang = dir.angleTo(to);
        if (ang >= bestAngle) return;
        raycaster.set(eye, to);
        raycaster.far = dist - 0.3;
        const blocked = raycaster.intersectObjects(collidableMeshes, false).length > 0;
        raycaster.far = Infinity;
        if (blocked) return;
        bestAngle = ang;
        best = wp.clone();
    };
    for (const mesh of remoteHitMeshes) {
        if (mesh.userData.hitPart !== 'head') continue;
        const id = mesh.userData.remoteId;
        const entry = remotePlayers[id];
        if (!entry || entry.isDown || isTeammate(id) || entry.remoteGameMode !== gameMode) continue;
        if (entry.mesh && !entry.mesh.visible) continue;
        consider(mesh);
    }
    for (const mesh of dummyHitMeshes) {
        const dummy = mesh.userData.dummyRoot;
        if (!dummy || dummy.userData.respawnTimer > 0 || dummy.userData.headHit !== mesh) continue;
        consider(mesh);
    }
    if (!best) return;
    const to = best.sub(eye).normalize();
    const targetYaw = Math.atan2(to.x, to.z);
    const targetPitch = Math.max(-1.3, Math.min(1.3, Math.asin(Math.max(-1, Math.min(1, to.y)))));
    const f = Math.max(SNIPER_AIR_MAGNET.minPull, bestAngle / SNIPER_AIR_MAGNET.cone);
    const maxStep = SNIPER_AIR_MAGNET.pullRate * f * delta;
    state.yaw += THREE.MathUtils.clamp(shortestAngleDiff(state.yaw, targetYaw), -maxStep, maxStep);
    state.pitch += THREE.MathUtils.clamp(targetPitch - state.pitch, -maxStep, maxStep);
    state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch));
}

const sniperScopeUi = { built: false, sx: 0, sy: 0, lastYaw: 0, lastPitch: 0, rangeT: 0, rangeTxt: '' };
function buildSniperScopeReticle() {
    const ret = document.getElementById('sniper-scope-ret');
    if (!ret || sniperScopeUi.built) return;
    sniperScopeUi.built = true;
    const add = (cls, style) => {
        const i = document.createElement('i');
        i.className = cls;
        i.style.cssText = style;
        ret.appendChild(i);
    };

    for (const k of [1, 2, 3]) {
        const d = (0.055 * k).toFixed(3);
        add('ss-dot', 'left: calc(var(--scope-r) * ' + d + '); top: 0;');
        add('ss-dot', 'left: calc(var(--scope-r) * -' + d + '); top: 0;');
        add('ss-dot', 'left: 0; top: calc(var(--scope-r) * -' + d + ');');
    }

    [0.055, 0.11, 0.165].forEach((d, n) => {
        const w = (0.075 - n * 0.018).toFixed(3);
        add(
            'ss-hold',
            'top: calc(var(--scope-r) * ' +
                d +
                '); left: calc(var(--scope-r) * -' +
                w +
                '); width: calc(var(--scope-r) * ' +
                (w * 2).toFixed(3) +
                ');'
        );
    });
    updateScopeMagText();
}
function updateSniperScopeUi(delta) {
    const on = !!(scopeOverlayEl && state.adsActive && isSniperHeldNow());
    const ui = sniperScopeUi;
    if (!on) {
        ui.lastYaw = state.yaw;
        ui.lastPitch = state.pitch;
        ui.sx = ui.sy = 0;
        return;
    }
    if (!ui.built) buildSniperScopeReticle();

    const dYaw = shortestAngleDiff(ui.lastYaw, state.yaw);
    const dPitch = state.pitch - ui.lastPitch;
    ui.lastYaw = state.yaw;
    ui.lastPitch = state.pitch;
    const h = window.innerHeight || 600;
    const k = h * 1.6;
    ui.sx += dYaw * k;
    ui.sy += dPitch * k;

    const bob = (!state.onGround ? 0.012 : state.isRunning ? 0.006 : 0) * h;
    const lim = h * 0.035;
    ui.sx = THREE.MathUtils.clamp(ui.sx, -lim, lim);
    ui.sy = THREE.MathUtils.clamp(ui.sy, -lim, lim);
    const back = smoothK(delta, 9);
    ui.sx -= ui.sx * back;
    ui.sy -= ui.sy * back;
    const t = performance.now() / 1000;
    const bx = bob * Math.sin(t * 7.3),
        by = bob * Math.cos(t * 5.1);
    scopeOverlayEl.style.setProperty('--sx', (ui.sx + bx).toFixed(1) + 'px');
    scopeOverlayEl.style.setProperty('--sy', (-ui.sy + by).toFixed(1) + 'px');

    ui.rangeT -= delta;
    if (ui.rangeT <= 0) {
        ui.rangeT = 0.1;
        raycaster.set(computeRenderEyeWorld(), currentAimForward());
        raycaster.far = 999;
        const hits = raycaster.intersectObjects(collidableMeshes.concat(remoteHitMeshes, dummyHitMeshes), false);
        raycaster.far = Infinity;
        const txt = hits.length
            ? (hits[0].distance < 100 ? hits[0].distance.toFixed(1) : Math.round(hits[0].distance)) + 'm'
            : '---m';
        if (txt !== ui.rangeTxt) {
            ui.rangeTxt = txt;
            const el = document.getElementById('sniper-scope-range');
            if (el) el.textContent = txt;
        }
    }
}

function spreadAngleToPixels(angle) {
    if (!(angle > 0)) return 0;
    const halfFov = THREE.MathUtils.degToRad(camera.fov) * 0.5;
    return (Math.tan(angle) / Math.tan(halfFov)) * (renderer.domElement.clientHeight * 0.5);
}

function updateCrosshairVisual(delta, movedDist) {
    crosshairKick += (0 - crosshairKick) * smoothK(delta, 6);
    const moveSpread = state.sliding ? 9 : Math.min(7, movedDist * 260);

    const isShotgunEquippedNow = isHolding('shotgun');

    // DMRはADS中もクロスヘアを出す(スコープの筒を隠して、画角のズームとクロスヘアで狙うため)
    crosshairEl.style.display = isShotgunEquippedNow || (state.adsActive && !isHolding('dmr')) ? 'none' : '';

    shotgunCrosshairEl.style.display = isShotgunEquippedNow && !state.adsActive ? 'block' : 'none';
    crosshairEl.style.setProperty('--ch-scale', '1');

    const hipSniper = isHolding('sniper') && !state.adsActive;
    const hipTarget = hipSniper ? SNIPER_HIP_CROSSHAIR_GAP : 0;
    sniperHipGap += (hipTarget - sniperHipGap) * smoothK(delta, 14);

    const gunKindNow = equippedGunKind();
    let gap;
    if (gunKindNow) {
        const extra = gunKindNow === 'sniper' && !state.adsActive ? SNIPER_HIP_SPREAD_ANGLE : 0;
        gap = 5 + spreadAngleToPixels(currentSpreadAngle(gunKindNow) + extra) + crosshairKick * 0.4;
    } else {
        gap = 5 + moveSpread + crosshairKick + sniperHipGap;
    }
    crosshairEl.style.setProperty('--ch-gap', gap.toFixed(1) + 'px');
    const isLockedOn = !!findAimTarget(undefined, gunKindNow);
    crosshairEl.classList.toggle('locked', isLockedOn);
    shotgunCrosshairEl.classList.toggle('locked', isLockedOn);
    if (isShotgunEquippedNow) {
        // 粒が散る範囲そのものを四角で出す(枠の内側に収まるよう、線の太さ分だけ外に広げる)
        const halfFov = THREE.MathUtils.degToRad(camera.fov) * 0.5;
        const halfPx = (currentShotgunBoxHalfTan() / Math.tan(halfFov)) * (renderer.domElement.clientHeight * 0.5);
        shotgunCrosshairEl.style.setProperty('--sqch-size', (Math.max(6, halfPx * 2) + 6).toFixed(1) + 'px');
    }
}
