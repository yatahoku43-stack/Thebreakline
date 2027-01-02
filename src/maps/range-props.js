const RANGE_PAD = { apexAbove: 2.4, cooldown: 0.6, drag: 0.8 };
let rangePadCd = 0,
    rangePadT = 0,
    rangeMoveT = 0;
function isRangeActive() {
    return gameMode === 'arena' && activeArenaMap === 'range';
}

function rangePadLaunch(pad) {
    if (pad.launch) return pad.launch;
    const dy = pad.to.y - pad.top;
    const vy = Math.sqrt(2 * -GRAVITY * (Math.max(dy, 0) + RANGE_PAD.apexAbove));
    let y = 0,
        v = vy,
        t = 0;
    const dt = 1 / 240,
        gDown = GRAVITY * RPG7_CONFIG.blastFallGravityMul;
    while (t < 8) {
        v += (v < 0 ? gDown : GRAVITY) * dt;
        y += v * dt;
        t += dt;
        if (v < 0 && y <= dy) break;
    }
    const dx = pad.to.x - pad.x,
        dz = pad.to.z - pad.z,
        dist = Math.hypot(dx, dz);
    const v0 = dist > 0.01 ? (dist * RANGE_PAD.drag) / (1 - Math.exp(-RANGE_PAD.drag * t)) : 0;
    pad.launch = { vy, vx: dist > 0.01 ? (dx / dist) * v0 : 0, vz: dist > 0.01 ? (dz / dist) * v0 : 0 };
    return pad.launch;
}

function playJumpPadSound() {
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime;
        const o = ctx.createOscillator(),
            g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(260, now);
        o.frequency.exponentialRampToValueAtTime(980, now + 0.22);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.16, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
        o.connect(g);
        g.connect(gunAudio.destination);
        o.start(now);
        o.stop(now + 0.34);
    } catch (e) {}
}

function rangeLayerOf(o) {
    return o.userData.rangeLayer || (o.position.y < -0.5 ? 'u' : 's');
}
var rangeLayerForceAll = false;
var rangeLayers = null;
const _rlFrustum = new THREE.Frustum(),
    _rlMat = new THREE.Matrix4();
const _rlHoles = [
    new THREE.Box3(new THREE.Vector3(-34.5, -6.2, -2.2), new THREE.Vector3(-23.5, 0.2, 2.2)),
    new THREE.Box3(new THREE.Vector3(23.5, -6.2, -2.2), new THREE.Vector3(34.5, 0.2, 2.2)),
];
function updateRangeLayers() {
    if (!isRangeActive()) return;
    if (!rangeLayers) {
        rangeLayers = { u: [], s: [], showU: true, showS: true };
        for (const o of arenaGroup.children) {
            const L = o.userData.mergedLayer || o.userData.rangeLayer;
            if (L === 'u') rangeLayers.u.push(o);
            else if (L === 's') rangeLayers.s.push(o);
            else if (
                !L &&
                o.isMesh &&
                !o.isSprite &&
                o !== ground &&
                o.position.y < -0.5 &&
                o.position.y > -11 &&
                o.geometry &&
                o.geometry.type !== 'SphereGeometry'
            )
                rangeLayers.u.push(o);
        }
    }
    let showU = true,
        showS = true;
    if (!rangeLayerForceAll) {
        _rlMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        _rlFrustum.setFromProjectionMatrix(_rlMat);
        const holeSeen = _rlFrustum.intersectsBox(_rlHoles[0]) || _rlFrustum.intersectsBox(_rlHoles[1]);
        const inside = camera.position.y < -0.9;
        showU = inside || holeSeen;
        showS = !inside || holeSeen;
    }
    if (showU !== rangeLayers.showU) {
        rangeLayers.showU = showU;
        for (const o of rangeLayers.u) o.visible = showU;
    }
    if (showS !== rangeLayers.showS) {
        rangeLayers.showS = showS;
        for (const o of rangeLayers.s) o.visible = showS;
    }
    for (const d of dummyTargets) {
        const v = d.position.y < -3 ? showU : showS;
        if (d.visible !== v) d.visible = v;
    }
}

function updateRangeJumpPads(delta) {
    if (!RANGE_JUMP_PADS.glowMat || !isRangeActive()) return;
    rangePadT += delta;
    RANGE_JUMP_PADS.glowMat.emissiveIntensity = 1.25 + 0.55 * Math.sin(rangePadT * 5);
    if (rangePadCd > 0) {
        rangePadCd -= delta;
        return;
    }
    if (pvp.isDown || !state.onGround) return;
    const p = player.position;
    for (const pad of RANGE_JUMP_PADS) {
        if (Math.abs(p.x - pad.x) > pad.half || Math.abs(p.z - pad.z) > pad.half || Math.abs(p.y - pad.top) > 0.3)
            continue;
        const L = rangePadLaunch(pad);
        state.velocityY = L.vy;
        state.onGround = false;
        if (state.sliding) {
            state.sliding = false;
            state.slideCooldown = SLIDE_COOLDOWN;
        }
        rpgBlast.vel.set(L.vx, 0, L.vz);
        rpgBlast.active = L.vx * L.vx + L.vz * L.vz > 0.01;
        rpgBlast.airborne = true;
        rangePadCd = RANGE_PAD.cooldown;
        playJumpPadSound();
        break;
    }
}

function updateRangeMovingDummies(delta) {
    if (!rangeMovingDummies.length || !isRangeActive()) return;
    rangeMoveT += delta;
    for (const d of rangeMovingDummies) {
        const m = d.userData.move;
        d.position[m.ax] = m.base + m.amp * Math.sin(rangeMoveT * m.speed + m.phase);
    }
}
