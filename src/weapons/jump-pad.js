const JUMPPAD = {
    maxCharges: 3,
    lifetime: 90,
    placeCooldown: 0.5,
    equipDuration: 0.5,
    reach: 8,
    size: 1.4,
    retrigger: 0.6,
    maxPerOwner: 3,
    blinkSec: 5,
    launchNormal: 18.0,
    launchAlong: 0,
};
const jumpPadState = { charges: JUMPPAD.maxCharges, lastFire: -10 };
const jumpPads = [];
let jumpPadCd = 0,
    jumpPadT = 0,
    jumpPadGhost = null;
let _jpParts = null;
function getJumpPadParts() {
    if (_jpParts) return _jpParts;
    const H = JUMPPAD.size / 2;
    const mk = (color, em, ei, rough) =>
        new THREE.MeshStandardMaterial({
            color,
            emissive: em,
            emissiveIntensity: ei,
            roughness: rough,
            flatShading: true,
        });
    const P = {
        base: mk(0x5b6a80, 0x000000, 0, 0.55),
        dark: mk(0x222b38, 0x000000, 0, 0.6),
        cyan: mk(0x6cf0ff, 0x1ed8ff, 1.2, 0.3),
        white: mk(0xe8fdff, 0x9ff4ff, 1.5, 0.3),
    };

    const a = 0.4,
        k = 0.1,
        e = H;
    const sh = new THREE.Shape();
    [
        [a + k, a],
        [e, a],
        [e, e],
        [a, e],
        [a, a + k],
    ].forEach(([x, z], i) => {
        if (i === 0) sh.moveTo(x, -z);
        else sh.lineTo(x, -z);
    });
    const corner = new THREE.ExtrudeGeometry(sh, { depth: 0.13, bevelEnabled: false });
    corner.rotateX(-Math.PI / 2);
    const tri = new THREE.Shape();
    tri.moveTo(-0.11, -0.64);
    tri.lineTo(0.11, -0.64);
    tri.lineTo(0, -0.46);
    tri.closePath();
    const chev = new THREE.Shape();
    [
        [0, -0.2],
        [0.2, 0.02],
        [0.12, 0.1],
        [0, -0.06],
        [-0.12, 0.1],
        [-0.2, 0.02],
    ].forEach(([x, y], i) => {
        if (i === 0) chev.moveTo(x, y);
        else chev.lineTo(x, y);
    });
    const flat = (g) => {
        g.rotateX(-Math.PI / 2);
        return g;
    };
    P.baseGeo = new THREE.BoxGeometry(JUMPPAD.size, 0.07, JUMPPAD.size);
    P.cornerGeo = corner;
    P.octGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.03, 8);
    P.octGeo.rotateY(Math.PI / 8);
    P.ringGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.025, 8);
    P.ringGeo.rotateY(Math.PI / 8);
    P.armGeoX = new THREE.BoxGeometry(0.26, 0.024, 0.05);
    P.armGeoZ = new THREE.BoxGeometry(0.05, 0.024, 0.26);
    P.triGeo = flat(new THREE.ShapeGeometry(tri));
    P.chevGeo = flat(new THREE.ShapeGeometry(chev));
    _jpParts = P;
    return P;
}

function buildJumpPadModel(ghost) {
    const P = getJumpPadParts();
    const g = new THREE.Group();
    const M = {};
    for (const k of ['base', 'dark', 'cyan', 'white']) {
        M[k] = ghost ? P[k].clone() : P[k];
        if (ghost) {
            M[k].transparent = true;
            M[k].opacity = 0.5;
            M[k].depthWrite = false;
        }
    }
    const add = (geo, mat, x, y, z, ry) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (ry) m.rotation.y = ry;
        m.raycast = () => {};
        g.add(m);
        return m;
    };
    add(P.baseGeo, M.base, 0, 0.035, 0);
    for (let i = 0; i < 4; i++) {
        const c = add(P.cornerGeo, M.dark, 0, 0.07, 0, (i * Math.PI) / 2);
    }
    add(P.ringGeo, M.dark, 0, 0.082, 0);
    add(P.octGeo, M.cyan, 0, 0.098, 0);
    for (let i = 0; i < 4; i++) add(P.triGeo, M.dark, 0, 0.088, 0, (i * Math.PI) / 2);

    for (const [sx, sz] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
    ]) {
        add(P.armGeoX, M.cyan, sx * 0.26, 0.082, sz * 0.38);
        add(P.armGeoZ, M.cyan, sx * 0.38, 0.082, sz * 0.26);
    }
    g.userData.mats = M;
    g.userData.isGhost = !!ghost;
    return g;
}

const JUMPPAD_HELD_SCALE = 0.17;
const JUMPPAD_HELD_POS = { y: 0.12, z: 0.2, tilt: -0.9 };
function buildJumpPadHeldModel() {
    const wrapper = new THREE.Group();
    const g = new THREE.Group();
    const pad = buildJumpPadModel(false);
    pad.position.y = -0.03;
    g.add(pad);
    g.scale.setScalar(JUMPPAD_HELD_SCALE);
    g.position.set(0, JUMPPAD_HELD_POS.y, JUMPPAD_HELD_POS.z);
    g.rotation.x = JUMPPAD_HELD_POS.tilt;
    wrapper.add(g);
    wrapper.userData = {
        isJumpPad: true,
        isThrowable: false,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        rightHanded: false,
        padGroup: g,
    };
    return applyPlasticFinish(wrapper);
}
const heldJumpPadModel = buildJumpPadHeldModel();
function isJumpPadHeldNow() {
    return isHolding('jumppad');
}
function refillJumpPad() {
    jumpPadState.charges = JUMPPAD.maxCharges;
    jumpPadState.lastFire = -10;
}
WEAPON_REGISTRY.jumppad = {
    key: 'jumppad',
    isRifle: false,
    buildModel: buildJumpPadHeldModel,
    scale: 1,

    armStretch: THROWABLE_ARM_STRETCH,
    drawPoseConfig: WARHORN_DRAW_POSE_CONFIG,
    aimPoseConfig: WARHORN_AIM_POSE_CONFIG,
    refillAmmo: refillJumpPad,
    duelReserve: false,
};

const _jpV = { eye: new THREE.Vector3(), fwd: new THREE.Vector3(), q: new THREE.Vector3() };
function computeJumpPadPlacement() {
    camera.updateMatrixWorld(true);
    const eye = camera.getWorldPosition(_jpV.eye);
    const fwd = camera.getWorldDirection(_jpV.fwd).normalize();

    const near = state.thirdPerson
        ? eye.distanceTo(new THREE.Vector3(player.position.x, player.position.y + EYE_HEIGHT, player.position.z))
        : 0;
    raycaster.set(eye, fwd);
    raycaster.near = near;
    raycaster.far = near + JUMPPAD.reach;
    const hits = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.near = 0;
    raycaster.far = Infinity;
    let p = null,
        n = null,
        dist = Infinity;
    if (hits.length) {
        const h = hits[0];
        p = h.point.clone();
        n = h.face
            ? h.face.normal.clone().transformDirection(h.object.matrixWorld).normalize()
            : new THREE.Vector3(0, 1, 0);
        if (n.dot(fwd) > 0) n.negate();
        dist = h.distance;
    }

    if (fwd.y < -0.02) {
        for (let d = Math.max(near, 0.2); d <= near + JUMPPAD.reach && d < dist; d += 0.25) {
            const x = eye.x + fwd.x * d,
                y = eye.y + fwd.y * d,
                z = eye.z + fwd.z * d;
            const fy = floorBaseAt(x, z);
            if (y <= fy) {
                p = new THREE.Vector3(x, fy, z);
                n = new THREE.Vector3(0, 1, 0);
                dist = d;
                break;
            }
        }
    }
    if (!p) {
        if (fwd.y > 0.2) return null;

        const q = eye.clone().addScaledVector(fwd, near + JUMPPAD.reach);
        raycaster.set(q, new THREE.Vector3(0, -1, 0));
        raycaster.far = 14;
        const dh = raycaster.intersectObjects(collidableMeshes, false);
        raycaster.far = Infinity;
        const fy = floorBaseAt(q.x, q.z);
        const gy = dh.length ? Math.max(dh[0].point.y, fy) : fy;
        if (q.y - gy > 14) return null;
        p = new THREE.Vector3(q.x, gy, q.z);
        n = new THREE.Vector3(0, 1, 0);
    }

    const t = fwd.clone().addScaledVector(n, -fwd.dot(n));
    if (t.length() < 0.3) {
        t.set(0, 1, 0).addScaledVector(n, -n.y);
        if (t.length() < 0.3) {
            t.set(fwd.x, 0, fwd.z).addScaledVector(n, -(fwd.x * n.x + fwd.z * n.z));
            if (t.length() < 0.05) t.set(1, 0, 0).addScaledVector(n, -n.x);
        }
    }
    t.normalize();
    return { pos: p.addScaledVector(n, 0.045), n, t };
}

function jumpPadQuaternion(n, t) {
    const x = new THREE.Vector3().crossVectors(n, t).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, n, t));
}
function spawnJumpPad(ownerId, pos, n, t) {
    const mine = jumpPads.filter((p) => p.ownerId === ownerId);
    while (mine.length >= JUMPPAD.maxPerOwner) removeJumpPad(mine.shift());
    const mesh = buildJumpPadModel(false);
    mesh.position.copy(pos);
    mesh.quaternion.copy(jumpPadQuaternion(n, t));
    scene.add(mesh);
    const pad = {
        ownerId,
        mode: gameMode,
        pos: pos.clone(),
        n: n.clone(),
        t: t.clone(),
        x: new THREE.Vector3().crossVectors(n, t).normalize(),
        life: JUMPPAD.lifetime,
        mesh,
        flash: 0,
    };
    jumpPads.push(pad);
    return pad;
}
function removeJumpPad(pad) {
    const i = jumpPads.indexOf(pad);
    if (i >= 0) jumpPads.splice(i, 1);
    if (pad.mesh && pad.mesh.parent) pad.mesh.parent.remove(pad.mesh);
}
function clearAllJumpPads() {
    while (jumpPads.length) removeJumpPad(jumpPads[0]);
}
function removeJumpPadsOwnedBy(ownerId) {
    for (let i = jumpPads.length - 1; i >= 0; i--) if (jumpPads[i].ownerId === ownerId) removeJumpPad(jumpPads[i]);
}

function resetJumpPadLocal() {
    refillJumpPad();
    if (jumpPads.some((p) => p.ownerId === localPlayerId)) {
        removeJumpPadsOwnedBy(localPlayerId);
        broadcastFireEvent('jumppad', { jc: 1 });
    }
}
function playJumpPadPlaceSound(pos) {
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime;
        const d = pos ? player.position.distanceTo(pos) : 0;
        const vol = Math.max(0.12, Math.min(1, 1.2 - d / 30));
        const o = ctx.createOscillator(),
            g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(140, now);
        o.frequency.exponentialRampToValueAtTime(60, now + 0.12);
        g.gain.setValueAtTime(0.5 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        o.connect(g);
        g.connect(gunAudio.destination);
        o.start(now);
        o.stop(now + 0.18);
        const o2 = ctx.createOscillator(),
            g2 = ctx.createGain();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(520, now + 0.05);
        o2.frequency.exponentialRampToValueAtTime(900, now + 0.2);
        g2.gain.setValueAtTime(0.0001, now);
        g2.gain.setValueAtTime(0.14 * vol, now + 0.05);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        o2.connect(g2);
        g2.connect(gunAudio.destination);
        o2.start(now);
        o2.stop(now + 0.26);
    } catch (e) {}
}
function tryFireJumpPad() {
    if (!isJumpPadHeldNow() || equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement || grappledStunned())
        return false;
    const nowSec = performance.now() / 1000;
    if (nowSec - jumpPadState.lastFire < JUMPPAD.placeCooldown) return false;
    if (jumpPadState.charges <= 0) {
        if (nowSec - jumpPadState.lastFire > 0.3) {
            gunAudio.playDryClick();
            jumpPadState.lastFire = nowSec - JUMPPAD.placeCooldown + 0.3;
        }
        return false;
    }
    const pl = computeJumpPadPlacement();
    if (!pl) {
        gunAudio.playDryClick();
        return false;
    }
    jumpPadState.lastFire = nowSec;
    jumpPadState.charges--;
    spawnJumpPad(localPlayerId, pl.pos, pl.n, pl.t);
    broadcastFireEvent('jumppad', {
        px: +pl.pos.x.toFixed(3),
        py: +pl.pos.y.toFixed(3),
        pz: +pl.pos.z.toFixed(3),
        vx: +pl.n.x.toFixed(3),
        vy: +pl.n.y.toFixed(3),
        vz: +pl.n.z.toFixed(3),
        tx: +pl.t.x.toFixed(3),
        ty: +pl.t.y.toFixed(3),
        tz: +pl.t.z.toFixed(3),
    });
    playJumpPadPlaceSound(null);
    jumpPadKick(heldJumpPadModel);
    crosshairKick = 6;
    if (!state.thirdPerson) {
        fpRecoilOffset.z += 0.03;
    }
    renderSlotBarIcons();
    updateAmmoUI();
    return true;
}

function jumpPadKick(model) {
    if (model && model.userData) model.userData.kickT = 0.28;
}
function updateJumpPadModelFx(model, delta) {
    const ud = model && model.userData;
    if (!ud || !ud.padGroup) return;
    let k = 0;
    if (ud.kickT > 0) {
        ud.kickT = Math.max(0, ud.kickT - delta);
        const u = 1 - ud.kickT / 0.28;
        k = Math.sin(u * Math.PI);
    }
    ud.padGroup.position.z = JUMPPAD_HELD_POS.z + 0.05 * k;
    ud.padGroup.position.y = JUMPPAD_HELD_POS.y;
    ud.padGroup.rotation.x = JUMPPAD_HELD_POS.tilt + 0.3 * k;
}

function handleRemoteJumpPadEvent(data) {
    if (data.from === localPlayerId) return;
    if (data.jc) {
        removeJumpPadsOwnedBy(data.from);
        return;
    }
    if (typeof data.px !== 'number' || typeof data.vx !== 'number' || typeof data.tx !== 'number') return;
    const pos = new THREE.Vector3(data.px, data.py, data.pz);
    const n = new THREE.Vector3(data.vx, data.vy, data.vz).normalize();
    const t = new THREE.Vector3(data.tx, data.ty, data.tz).normalize();
    spawnJumpPad(data.from, pos, n, t);
    playJumpPadPlaceSound(pos);
    const entry = remotePlayers[data.from];
    if (entry && entry.weaponModel && entry.weaponKey === 'jumppad') jumpPadKick(entry.weaponModel);
}

function launchFromJumpPad(pad) {
    const L = pad.n.clone().multiplyScalar(JUMPPAD.launchNormal).addScaledVector(pad.t, JUMPPAD.launchAlong);
    state.velocityY = L.y;
    state.onGround = false;
    if (state.sliding) {
        state.sliding = false;
        state.slideCooldown = SLIDE_COOLDOWN;
    }
    rpgBlast.vel.set(L.x, 0, L.z);
    rpgBlast.active = L.x * L.x + L.z * L.z > 0.01;
    rpgBlast.airborne = true;
    jumpPadCd = JUMPPAD.retrigger;
    pad.flash = 0.5;
    playJumpPadSound();
    for (let i = 0; i < 10; i++) {
        const v = pad.n
            .clone()
            .multiplyScalar(2 + Math.random() * 3)
            .addScaledVector(pad.t, Math.random() * 3)
            .add(new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2));
        fxSpawn('spark', pad.pos, v, 0.45, 0.07, 0x6cf0ff, { gravity: -6, drag: 1.4 });
    }
    return L;
}
const _jpU = new THREE.Vector3();
function jumpPadTouches(pad, wx, wy, wz) {
    _jpU.set(wx - pad.pos.x, wy - pad.pos.y, wz - pad.pos.z);
    const a = _jpU.dot(pad.n),
        bx = _jpU.dot(pad.x),
        bz = _jpU.dot(pad.t),
        lim = JUMPPAD.size / 2 + 0.25;
    return a > -0.25 && a < 0.5 && Math.abs(bx) < lim && Math.abs(bz) < lim;
}
function updateJumpPad(delta) {
    jumpPadT += delta;
    const parts = _jpParts;
    if (parts) parts.cyan.emissiveIntensity = 1.1 + 0.5 * Math.sin(jumpPadT * 4);
    if (heldJumpPadModel) updateJumpPadModelFx(heldJumpPadModel, delta);
    if (jumpPadCd > 0) jumpPadCd -= delta;
    for (let i = jumpPads.length - 1; i >= 0; i--) {
        const pad = jumpPads[i];
        pad.life -= delta;
        if (pad.life <= 0) {
            removeJumpPad(pad);
            continue;
        }
        pad.mesh.visible = pad.mode === gameMode;

        if (pad.life < JUMPPAD.blinkSec) pad.mesh.visible = pad.mesh.visible && Math.floor(pad.life * 6) % 2 === 0;
        if (pad.flash > 0) pad.flash = Math.max(0, pad.flash - delta);
        const s = 1 + 0.12 * Math.sin(Math.min(1, pad.flash / 0.5) * Math.PI);
        pad.mesh.scale.set(s, 1 + (s - 1) * 2, s);
    }

    if (jumpPadCd <= 0 && !pvp.isDown && jumpPads.length && !(typeof isFrozenSelf === 'function' && isFrozenSelf())) {
        const p = player.position;
        for (const pad of jumpPads) {
            if (!pad.mesh.visible || pad.mode !== gameMode) continue;
            if (jumpPadTouches(pad, p.x, p.y, p.z) || jumpPadTouches(pad, p.x, p.y + 0.9, p.z)) {
                launchFromJumpPad(pad);
                break;
            }
        }
    }

    const showGhost = isJumpPadHeldNow() && !pvp.isDown && jumpPadState.charges > 0 && equipAnim.state === 'idle';
    if (showGhost) {
        const pl = computeJumpPadPlacement();
        if (pl) {
            if (!jumpPadGhost) {
                jumpPadGhost = buildJumpPadModel(true);
                scene.add(jumpPadGhost);
            }
            jumpPadGhost.visible = true;
            jumpPadGhost.position.copy(pl.pos);
            jumpPadGhost.quaternion.copy(jumpPadQuaternion(pl.n, pl.t));
            jumpPadGhost.userData.mats.cyan.emissiveIntensity = 0.8 + 0.4 * Math.sin(jumpPadT * 6);
            return;
        }
    }
    if (jumpPadGhost) jumpPadGhost.visible = false;
}
