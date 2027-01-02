function computeRpgLaunch() {
    const fwd = new THREE.Vector3(
        Math.sin(state.yaw) * Math.cos(state.pitch),
        Math.sin(state.pitch),
        Math.cos(state.yaw) * Math.cos(state.pitch)
    );
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT - 0.1, 0));
    let pos = eye.clone().addScaledVector(fwd, 0.9);

    raycaster.set(eye, fwd);
    const wallHits = raycaster.intersectObjects(collidableMeshes, false);
    if (wallHits.length > 0 && wallHits[0].distance < 0.9)
        pos = eye.clone().addScaledVector(fwd, Math.max(0.05, wallHits[0].distance - 0.15));
    return { pos, vel: fwd.multiplyScalar(RPG7_CONFIG.rocketSpeed) };
}

function playRpgLaunchSound() {
    playFlareShotSound();
}

function spawnRpgBackblastFX(gunData) {
    if (!gunData || !gunData.body) return;
    gunData.body.updateMatrixWorld(true);
    const back = gunData.body.localToWorld(gunData.backblastLocalPos.clone());
    const front = gunData.body.localToWorld(gunData.muzzleLocalPos.clone());
    const dir = back.clone().sub(front).normalize();
    fireMuzzleLightFX(back, 0xffb24a, 7, 120);
    for (let k = 0; k < 7; k++) {
        const v = dir
            .clone()
            .multiplyScalar(3 + Math.random() * 4)
            .add(new THREE.Vector3((Math.random() - 0.5) * 1.5, Math.random() * 0.8, (Math.random() - 0.5) * 1.5));
        fxSpawn(
            'fire',
            back,
            v,
            0.18 + Math.random() * 0.12,
            0.16 + Math.random() * 0.1,
            Math.random() < 0.5 ? 0xffd27a : 0xff8a2a,
            { grow: 2.0, drag: 4, fade: 1 }
        );
    }
    for (let k = 0; k < 12; k++) {
        const v = dir
            .clone()
            .multiplyScalar(1.5 + Math.random() * 3.5)
            .add(new THREE.Vector3((Math.random() - 0.5) * 1.2, Math.random() * 0.9, (Math.random() - 0.5) * 1.2));
        fxSpawn('smoke', back, v, 0.8 + Math.random() * 0.6, 0.28 + Math.random() * 0.15, 0xd9d5cc, {
            grow: 3.0,
            drag: 2.6,
            fade: 0.6,
            gravity: 0.4,
        });
    }
    for (let k = 0; k < 4; k++) {
        const v = dir.clone().multiplyScalar(-(1 + Math.random() * 2));
        fxSpawn('smoke', front, v, 0.5 + Math.random() * 0.3, 0.18, 0xcfcac2, { grow: 2.2, drag: 3, fade: 0.6 });
    }
}

function tryFireRpg() {
    const gunData = heldRpgModel.userData;
    const g = gunData.gun;
    if (rpgReloadAnim.active) return;
    const nowSec = performance.now() / 1000;
    if (nowSec - g.lastFireTime < RPG7_CONFIG.fireCooldown) return;
    if (g.magAmmo <= 0) {
        gunAudio.playDryClick();
        return;
    }
    g.lastFireTime = nowSec;
    g.magAmmo = 0;
    const start = computeRpgLaunch();
    spawnProjectile('rpg', start.pos, start.vel, localPlayerId, true);
    broadcastFireEvent('rpg', {
        px: +start.pos.x.toFixed(3),
        py: +start.pos.y.toFixed(3),
        pz: +start.pos.z.toFixed(3),
        vx: +start.vel.x.toFixed(3),
        vy: +start.vel.y.toFixed(3),
        vz: +start.vel.z.toFixed(3),
    });
    gmoGunKick(player, 'rpg');
    gunData.warheadGroup.visible = false;
    playRpgLaunchSound();
    spawnRpgBackblastFX(gunData);
    crosshairKick = 16;
    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.04;
        fpRecoilOffset.z += 0.12;
        fpRecoilPitch -= 0.12;
    }
    updateAmmoUI();
}

function updateRpgRocket(p, stepResult, delta) {
    p.mesh.lookAt(p.pos.clone().add(p.vel));
    const fl = p.mesh.userData.flameMesh;
    if (fl) {
        const f = 0.8 + Math.random() * 0.5;
        fl.scale.set(1, f, 1);
    }

    if (Math.random() < 0.9) {
        fxSpawn('smoke', p.pos, p.vel.clone().multiplyScalar(-0.04), 0.55 + Math.random() * 0.3, 0.14, 0xd8d4cc, {
            grow: 2.4,
            drag: 2,
            fade: 0.55,
        });
    }
    const from = p.prevPos || p.pos.clone();
    const seg = p.pos.clone().sub(from);
    const len = seg.length();
    let best = null;
    if (len > 1e-4) {
        const dir = seg.clone().divideScalar(len);
        raycaster.set(from, dir);
        raycaster.far = len;
        const hits = raycaster.intersectObjects(collidableMeshes, false);
        raycaster.far = Infinity;
        if (hits.length > 0)
            best = { d: hits[0].distance, pos: hits[0].point.clone().addScaledVector(dir, -0.12), direct: null };
        if (p.isLocalOwner) {
            const hit = findRpgDirectHit(from, p.pos);
            if (hit && (!best || hit.d < best.d)) best = hit;
        }
    }
    p.prevPos = p.pos.clone();
    if (best) return { pos: best.pos, direct: best.direct };
    if (stepResult.collided || p.life > RPG7_CONFIG.rocketMaxLife) return { pos: p.pos.clone(), direct: null };
    return null;
}

function _rpgSegClosest(a, b, c) {
    const ab = b.clone().sub(a);
    const l2 = ab.lengthSq();
    const t = l2 > 0 ? Math.max(0, Math.min(1, c.clone().sub(a).dot(ab) / l2)) : 0;
    const pt = a.clone().addScaledVector(ab, t);
    return { t, pt, dist: pt.distanceTo(c), d: Math.sqrt(l2) * t };
}

function findRpgDirectHit(a, b, radius) {
    const R = radius || RPG7_CONFIG.directHitRadius;
    let best = null;
    const consider = (pt, target) => {
        const c = _rpgSegClosest(a, b, pt);
        if (c.dist > R) return;
        if (!best || c.d < best.d) best = { d: c.d, pos: c.pt, direct: Object.assign({ pos: pt.clone() }, target) };
    };
    for (const dummy of dummyTargets) {
        if (dummy.userData.respawnTimer > 0) continue;
        const bp = new THREE.Vector3(),
            hp = new THREE.Vector3();
        dummy.userData.bodyHit.getWorldPosition(bp);
        dummy.userData.headHit.getWorldPosition(hp);
        consider(bp, { dummy });
        consider(hp, { dummy });
    }
    for (const rid in remotePlayers) {
        const entry = remotePlayers[rid];
        if (!entry || entry.isDown) continue;
        if (entry.remoteGameMode !== gameMode) continue;
        if (!isEnemyTarget(rid)) continue;
        const tp = new THREE.Vector3();
        entry.mesh.userData.torso.getWorldPosition(tp);
        consider(tp, { remoteId: rid });
        consider(tp.clone().add(new THREE.Vector3(0, 0.6, 0)), { remoteId: rid });
    }
    return best;
}

function explodeRpg(pos, ownerId, isLocalOwner, direct) {
    explodeGrenade(pos, ownerId, false, true);
    jumpPadBlast(pos, RPG7_CONFIG.splashRadius, RPG7_CONFIG.splashMax, isLocalOwner);
    if (!isLocalOwner) return;
    if (direct) {
        const D = RPG7_CONFIG.directDamage;
        if (direct.dummy) {
            applyDirectDamageToDummy(direct.dummy, D, direct.pos, 'rpg');
        } else if (direct.remoteId) {
            spawnDamagePopup(direct.pos, D, false, damagePopupStackKey('rpg', remotePopupTargetKey(direct.remoteId)));
            if (onlineEnabled && fbDb && currentRoomId) {
                fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(direct.remoteId))
                    .push()
                    .set({ from: localPlayerId, part: 'body', weaponKind: 'rpg', amount: D, ts: Date.now() });
            }
        }
    }

    applyAreaDamage(
        pos,
        RPG7_CONFIG.splashRadius,
        RPG7_CONFIG.splashMax,
        RPG7_CONFIG.splashMin,
        0,
        'rpg',
        ownerId,
        true,
        { dummy: direct ? direct.dummy || null : null, remoteId: direct ? direct.remoteId || null : null, noSelf: true }
    );
    applyRpgSelfKnockback(pos);
}

const rpgBlast = { active: false, vel: new THREE.Vector3(), airborne: false, boostLeft: 0, boostMul: 1.0 };
function rpgBlastSpeedMult() {
    return rpgBlast.boostLeft > 0 ? rpgBlast.boostMul : 1.0;
}

const BLAST_KNOCKBACK = {
    rpg: { radius: 4.0, max: 24, min: 8, boost: 1.4 },
    grenade: { radius: 5.5, max: 20, min: 6, boost: 1.2 },
    tnt: { radius: 11, max: 26, min: 8, boost: 1.3 },
    satchel: { radius: 6.4, max: 22, min: 7, boost: 1.2 },

    launcher: { radius: 3.5, max: 20, min: 7, boost: 1.3 },
};

function applyBlastKnockback(pos, cfg) {
    applyBlastKnockbackMulti([pos], cfg);
}

function applyBlastKnockbackMulti(positions, cfg) {
    if (!cfg || pvp.isDown || lobbySeat.active || !positions || positions.length === 0) return;
    const me = new THREE.Vector3(player.position.x, player.position.y + PLAYER_HEIGHT * 0.5, player.position.z);
    const sum = new THREE.Vector3();
    let hits = 0,
        bestT = 1;
    for (const pos of positions) {
        const d = me.distanceTo(pos);
        if (d > cfg.radius) continue;
        if (isBlockedByWall(pos.clone().add(new THREE.Vector3(0, 0.25, 0)), me)) continue;
        const t = d / cfg.radius;
        const m = cfg.max - (cfg.max - cfg.min) * t;
        const dd = me.clone().sub(pos);
        if (dd.lengthSq() < 1e-4) dd.set(0, 1, 0);
        sum.addScaledVector(dd.normalize(), m);
        hits++;
        bestT = Math.min(bestT, t);
    }
    if (hits === 0) return;
    const t = bestT;
    let mag = Math.min(sum.length(), cfg.max * 1.6);
    const dir = sum.lengthSq() > 1e-6 ? sum.normalize() : new THREE.Vector3(0, 1, 0);
    if (mag < cfg.min) mag = cfg.min;
    let vy = dir.y * mag;
    if (state.onGround) vy = Math.max(vy, RPG7_CONFIG.selfBlastGroundLift);

    state.velocityY = vy > 0 ? Math.max(state.velocityY, vy) : state.velocityY + vy;
    if (vy > 0) state.onGround = false;
    if (state.sliding) {
        state.sliding = false;
        state.slideCooldown = SLIDE_COOLDOWN;
    }
    rpgBlast.vel.set(dir.x * mag, 0, dir.z * mag);
    rpgBlast.active = rpgBlast.vel.lengthSq() > 0.01;
    if (vy > 0) rpgBlast.airborne = true;

    rpgBlast.boostMul = rpgBlast.boostLeft > 0 ? Math.max(rpgBlast.boostMul, cfg.boost) : cfg.boost;
    rpgBlast.boostLeft = RPG7_CONFIG.blastSpeedBoostTime;
    triggerCameraShake(Math.max(0.35, 1 - t));
}

function applyRpgSelfKnockback(pos) {
    applyBlastKnockback(pos, BLAST_KNOCKBACK.rpg);
}

function updateRpgBlast(delta) {
    if (rpgBlast.boostLeft > 0) rpgBlast.boostLeft = Math.max(0, rpgBlast.boostLeft - delta);

    if (rpgBlast.airborne && state.onGround && state.velocityY <= 0) rpgBlast.airborne = false;
    if (pvp.isDown || lobbySeat.active) {
        rpgBlast.active = false;
        rpgBlast.vel.set(0, 0, 0);
        rpgBlast.airborne = false;
        rpgBlast.boostLeft = 0;
        return;
    }
    if (!rpgBlast.active) return;
    tryMove(rpgBlast.vel.x * delta, rpgBlast.vel.z * delta);

    const drag = state.onGround ? 9 : 0.8;
    rpgBlast.vel.multiplyScalar(Math.exp(-drag * delta));
    if (rpgBlast.vel.lengthSq() < 0.04) {
        rpgBlast.active = false;
        rpgBlast.vel.set(0, 0, 0);
    }
}

const RPG_RELOAD_POSES = {
    grip: [-1.557, 0.691, -0.01, -1.602, 0.102, 1.004],
    release: [-1.022, 0.611, 0.489, -1.698, 0.18, 0.718],
    pouch: [-0.487, 0.504, 1.687, 0.065, 1.081, 0.666],
    swingA: [-1.181, -0.085, 1.135, -0.081, 1.029, 0.8],
    pull: [-0.335, 0.674, 2.459, 0.374, 1.116, 0.938],
    swingB: [-2.609, -0.827, 2.159, -0.131, 0.175, 0.995],
    lift: [-1.171, -0.379, 1.596, -2.511, -1.684, 1.006],
    align: [-1.75, 0.106, -0.178, -1.698, 0.351, 1.001],
    insert: [-1.652, -0.11, 0.55, -1.659, 0.664, 1.001],
    twist: [-1.652, -0.11, 0.55, -1.659, 0.664, 0.551],
};

const RPG_RELOAD_KEYS = [
    [0.0, 'grip'],
    [0.45, 'release'],
    [0.75, 'swingA'],
    [1.05, 'pouch'],
    [1.18, 'pouch'],
    [1.4, 'pull'],
    [1.65, 'swingB'],
    [1.95, 'lift'],
    [2.35, 'align'],
    [2.75, 'insert'],
    [2.95, 'twist'],
    [3.05, 'insert'],
    [3.5, 'grip'],
];
const RPG_RELOAD_TAKE_T = 1.1;
const RPG_RELOAD_SLIDE_T0 = 2.35;
const RPG_RELOAD_SEAT_T = 2.72;
const RPG_RELOAD_TWIST_T0 = 2.78,
    RPG_RELOAD_TWIST_T1 = 2.98;
const RPG_RELOAD_SLIDE = 0.6;

const RPG_SPARE_IN_HAND = {
    pos: [0.0164, 0.0133, -0.0518],
    quat: [0.1644, -0.0688, -0.6026, 0.7779],
    solvedSlide: 0.6,
};

const RPG_SPARE_CARRY_DIR = [-0.49, 0.52, 0.7];
const RPG_SPARE_TURN_T0 = 1.95;
const _rpgQA = new THREE.Quaternion(),
    _rpgQB = new THREE.Quaternion(),
    _rpgQP = new THREE.Quaternion(),
    _rpgQM = new THREE.Quaternion();
const _rpgAx = new THREE.Vector3(),
    _rpgZ = new THREE.Vector3(0, 0, 1),
    _rpgDir = new THREE.Vector3();

function poseRpgSpare(w, t, mesh) {
    const H = RPG_SPARE_IN_HAND;
    const hand = w.parent;
    if (!hand) return;
    hand.updateMatrixWorld(true);
    hand.getWorldQuaternion(_rpgQP);

    (mesh || player).getWorldQuaternion(_rpgQM);
    _rpgDir.set(RPG_SPARE_CARRY_DIR[0], RPG_SPARE_CARRY_DIR[1], RPG_SPARE_CARRY_DIR[2]).normalize();
    _rpgQA.setFromUnitVectors(_rpgZ, _rpgDir).premultiply(_rpgQM);

    _rpgQB.set(H.quat[0], H.quat[1], H.quat[2], H.quat[3]).premultiply(_rpgQP);
    const u = _rpgEase((t - RPG_SPARE_TURN_T0) / (RPG_RELOAD_SLIDE_T0 - RPG_SPARE_TURN_T0));
    _rpgQA.slerp(_rpgQB, u);

    w.quaternion.copy(_rpgQP.invert()).multiply(_rpgQA);

    _rpgAx.set(0, 0, 1).applyQuaternion(_rpgQB.set(H.quat[0], H.quat[1], H.quat[2], H.quat[3]));
    w.position
        .set(H.pos[0], H.pos[1], H.pos[2])
        .addScaledVector(_rpgAx, -(H.solvedSlide - RPG_RELOAD_SLIDE) * RPG7_SCALE * u);
}

const RPG_RELOAD_GUN = {
    tilt: -0.5,
    yaw: -1.15,
    drop: 0.2,
    mainShoulder: 0.725,
    mainShoulderYaw: 0.5,
    mainElbow: -0.4,
};

function rpgReloadHandPose(t) {
    const K = RPG_RELOAD_KEYS;
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const [t0, a] = K[i],
        [t1, b] = K[i + 1];
    let u = t1 > t0 ? Math.max(0, Math.min(1, (t - t0) / (t1 - t0))) : 1;
    u = u * u * (3 - 2 * u);
    const A = RPG_RELOAD_POSES[a],
        B = RPG_RELOAD_POSES[b];
    return A.map((v, k) => v + (B[k] - v) * u);
}
const _rpgEase = (u) => {
    u = Math.max(0, Math.min(1, u));
    return u * u * (3 - 2 * u);
};

function rpgReloadTiltAmount(t) {
    return 0; // 傾きは GMO.rpg の台本
    if (t < 0.5) return _rpgEase(t / 0.5);
    if (t < 3.0) return 1;
    return 1 - _rpgEase((t - 3.0) / 0.45);
}

function applyRpgReloadGunPose(gunData, t) {
    if (!gunData || !gunData.body) return;
    const k = rpgReloadTiltAmount(t);

    gunData.body.rotation.set(RPG_RELOAD_GUN.tilt * k, RPG_RELOAD_GUN.yaw * k, 0, 'YXZ');
    gunData.body.position.y = -RPG_RELOAD_GUN.drop * k;
    const w = gunData.warheadGroup;
    if (!w) return;
    const seatZ = gunData.warheadSeatZ;
    if (t >= RPG_RELOAD_SLIDE_T0 && t < RPG_RELOAD_SEAT_T) {
        const u = (t - RPG_RELOAD_SLIDE_T0) / (RPG_RELOAD_SEAT_T - RPG_RELOAD_SLIDE_T0);
        w.position.z = seatZ + RPG_RELOAD_SLIDE * (1 - u * u);
    } else {
        w.position.z = seatZ;
    }

    if (t >= RPG_RELOAD_TWIST_T0 && t < RPG_RELOAD_TWIST_T1) {
        const u = (t - RPG_RELOAD_TWIST_T0) / (RPG_RELOAD_TWIST_T1 - RPG_RELOAD_TWIST_T0);
        w.rotation.z = Math.sin(u * Math.PI) * 0.45;
    } else {
        w.rotation.z = 0;
    }
}

function resetRpgGunPose(gunData) {
    if (!gunData || !gunData.body) return;
    gunData.body.rotation.set(0, 0, 0, 'YXZ');
    gunData.body.position.y = 0;
    if (gunData.warheadGroup) {
        gunData.warheadGroup.position.z = gunData.warheadSeatZ;
        gunData.warheadGroup.rotation.z = 0;
    }
}
const rpgReloadAnim = { active: false, t: 0, inserted: false, spare: null };

function rpgReloadStateOf(mesh) {
    if (mesh === player) return rpgReloadAnim.active ? rpgReloadAnim : null;
    const entry = typeof findRemoteEntryByMesh === 'function' ? findRemoteEntryByMesh(mesh) : null;
    return entry && entry.rpgReload && entry.rpgReload.active ? entry.rpgReload : null;
}

function removeRpgSpare(st) {
    if (st.spare && st.spare.parent) st.spare.parent.remove(st.spare);
    st.spare = null;
}

function triggerRpgReload() {
    if (!isHolding('rpg') || rpgReloadAnim.active) return;
    if (equipAnim.state !== 'idle' || pvp.isDown) return;
    const g = heldRpgModel.userData.gun;
    if (g.magAmmo >= g.maxAmmo || g.reserve <= 0) return;
    rpgReloadAnim.active = true;
    rpgReloadAnim.t = 0;
    rpgReloadAnim.inserted = false;
    removeRpgSpare(rpgReloadAnim);
    resetRpgGunPose(heldRpgModel.userData);
    broadcastReloadEvent('rpg', false);
    gmoPlay(player, 'rpg', 'rl');
}

function cancelRpgReload() {
    removeRpgSpare(rpgReloadAnim);
    rpgReloadAnim.active = false;
    if (typeof heldRpgModel !== 'undefined') {
        resetRpgGunPose(heldRpgModel.userData);

        if (heldRpgModel.userData.gun.magAmmo <= 0) heldRpgModel.userData.warheadGroup.visible = false;
    }
}

function stepRpgReload(st, mesh, gunData, delta, isLocal) {
    const prevT = st.t;
    st.t += delta;
    const t = st.t;

    if (!st.spare && !st.inserted && t >= RPG_RELOAD_TAKE_T && t < RPG_RELOAD_SLIDE_T0) {
        const pts = mesh.userData.gunAttachPoints;
        const sup = weaponHandIndex(mesh.userData.heldGun) === HAND_IDX_LEFT ? HAND_IDX_RIGHT : HAND_IDX_LEFT;
        if (pts && pts[sup]) {
            const w = buildRpg7WarheadModel();
            w.scale.multiplyScalar(RPG7_SCALE);

            wsfHead(w, mesh.userData.heldGun.userData.skId);
            w.visible = false;
            scene.add(w); // 手に合わせるのは moLate
            st.spare = w;
        }
        if (isLocal) gunAudio.playMechanicalSnap(false, gunData);
    }

    if (!st.inserted && t >= RPG_RELOAD_SLIDE_T0) {
        st.inserted = true;
        removeRpgSpare(st);
        if (gunData && gunData.warheadGroup) gunData.warheadGroup.visible = true;
    }

    if (prevT < RPG_RELOAD_SEAT_T && t >= RPG_RELOAD_SEAT_T && isLocal) {
        const g = gunData.gun;
        g.magAmmo = RPG7_CONFIG.magSize;
        g.reserve = Math.max(0, g.reserve - 1);
        gunAudio.playMechanicalSnap(true, gunData);
        updateAmmoUI();
    }

    if (isLocal && prevT < RPG_RELOAD_TWIST_T1 && t >= RPG_RELOAD_TWIST_T1) gunAudio.playMechanicalSnap(false, gunData);
    applyRpgReloadGunPose(gunData, Math.min(t, RPG7_CONFIG.reloadDuration));
    if (t >= RPG7_CONFIG.reloadDuration) {
        st.active = false;
        removeRpgSpare(st);
        resetRpgGunPose(gunData);
    }
}

function updateRpgReload(delta) {
    const gd = heldRpgModel.userData;
    if (!isHolding('rpg') || pvp.isDown) {
        if (rpgReloadAnim.active) cancelRpgReload();
        return;
    }
    if (rpgReloadAnim.active) {
        stepRpgReload(rpgReloadAnim, player, gd, delta, true);
        return;
    }

    const g = gd.gun;
    gd.warheadGroup.visible = g.magAmmo > 0;
}

function startRemoteRpgReload(entry, gunData) {
    if (!entry.rpgReload) entry.rpgReload = { active: false, t: 0, inserted: false, spare: null };
    const st = entry.rpgReload;
    removeRpgSpare(st);
    st.active = true;
    st.t = 0;
    st.inserted = false;
    gmoPlay(entry.mesh, 'rpg', 'rl');
    resetRpgGunPose(gunData);
    if (gunData && gunData.warheadGroup) gunData.warheadGroup.visible = false;
}

function updateRemoteRpgReloads(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        const st = entry && entry.rpgReload;
        if (!st || !st.active) continue;
        const model = entry.mesh && entry.mesh.userData.heldGun;
        if (entry.weaponKey !== 'rpg' || !model) {
            removeRpgSpare(st);
            st.active = false;
            if (model) resetRpgGunPose(model.userData);
            continue;
        }
        stepRpgReload(st, entry.mesh, model.userData, delta, false);
    }
}

const crossbowReload = { active: false, t: 0, loaded: false, handBolt: null };
function isCrossbowHeldNow() {
    return isHolding('crossbow');
}

function crossbowSpeedMult() {
    return isCrossbowHeldNow() ? CROSSBOW.moveSpeedMul : 1.0;
}

function playCrossbowShotSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.2, Math.min(1, 1.2 - d / 40));
    const osc = ctx.createOscillator(),
        og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.18);
    og.gain.setValueAtTime(0.5 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(og);
    og.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.24);
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'xbowWhoosh', 0.25, sfxDecay(0.3));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, now);
    bp.frequency.exponentialRampToValueAtTime(900, now + 0.2);
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.7 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
    gunAudio.playMechanicalSnap(false);
}

function crossbowFiredVisual(gd) {
    gd.drawK = 0;
    if (gd.boltGroup) gd.boltGroup.visible = false;
    applyCrossbowTransforms(gd);
}

function tryFireCrossbow() {
    const gd = heldCrossbowModel.userData;
    const g = gd.gun;
    if (crossbowReload.active) return;
    const nowSec = performance.now() / 1000;
    if (nowSec - g.lastFireTime < CROSSBOW.fireCooldown) return;
    if (g.magAmmo <= 0) {
        gunAudio.playDryClick();
        return;
    }
    g.lastFireTime = nowSec;
    g.magAmmo = 0;
    const shot = fireBulletShot(gd, 'crossbow', 0);
    broadcastFireEvent('crossbow', bulletShotPayload(shot));
    crossbowFiredVisual(gd);
    gmoGunKick(player, 'crossbow');
    playCrossbowShotSound(null);
    crosshairKick = 8;
    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.02;
        fpRecoilOffset.z += 0.05;
        fpRecoilPitch -= 0.05;
    }
    updateAmmoUI();
}

function triggerCrossbowReload() {
    if (!isCrossbowHeldNow() || crossbowReload.active) return;
    if (equipAnim.state !== 'idle' || pvp.isDown) return;
    const g = heldCrossbowModel.userData.gun;

    if (g.reserve <= 0 && !duel.active) {
        g.reserve = CROSSBOW.reserve;
        updateAmmoUI();
    }
    if (g.magAmmo >= g.maxAmmo || g.reserve <= 0) return;

    if (state.adsActive) setAdsActive(false);
    crossbowReload.active = true;
    crossbowReload.t = 0;
    crossbowReload.loaded = false;
    gunAudio.playMechanicalSnap(true);
    broadcastReloadEvent('crossbow', false);
    gmoPlay(player, 'crossbow', 'rl');
}
