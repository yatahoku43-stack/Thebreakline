const placedSatchels = [];
function placeSatchel(pos, ownerId, isLocalOwner, provisional, satchelId) {
    const model = buildSatchelModel(true);
    model.position.copy(pos);

    model.rotation.y = Math.random() * Math.PI * 2;
    scene.add(model);
    pushSatchelOutOfWalls(model);
    playMechanicalPlaceSound();
    placedSatchels.push({
        pos: pos.clone(),
        mesh: model,
        ownerId,
        provisional: !!provisional,
        host: null,
        satchelId: satchelId,
    });
    if (isLocalOwner) updateQuickBarUI();
}

const _satBox = new THREE.Box3();
function pushSatchelOutOfWalls(model) {
    for (let iter = 0; iter < 3; iter++) {
        model.updateMatrixWorld(true);

        _satBox.makeEmpty();
        (model.userData.throwGroup || model).traverse((o) => {
            if (o.isMesh) _satBox.expandByObject(o);
        });
        let moved = false;
        for (const c of activeCollidersNow()) {
            const ox = Math.min(_satBox.max.x - c.minX, c.maxX - _satBox.min.x);
            const oy = Math.min(_satBox.max.y - c.minY, c.maxY - _satBox.min.y);
            const oz = Math.min(_satBox.max.z - c.minZ, c.maxZ - _satBox.min.z);
            if (ox <= 0 || oy <= 0 || oz <= 0) continue;
            const cx = (c.minX + c.maxX) / 2,
                cy = (c.minY + c.maxY) / 2,
                cz = (c.minZ + c.maxZ) / 2;
            const p = model.position;
            if (oy <= ox && oy <= oz) p.y += (p.y >= cy ? oy : -oy) + 0.002;
            else if (ox <= oz) p.x += (p.x >= cx ? ox : -ox) + 0.002;
            else p.z += (p.z >= cz ? oz : -oz) + 0.002;
            moved = true;
        }
        if (!moved) break;
    }
}

function removePlacedSatchelsOwnedBy(ownerId) {
    for (let i = placedSatchels.length - 1; i >= 0; i--) {
        if (placedSatchels[i].ownerId === ownerId) {
            const m = placedSatchels[i].mesh;
            if (m.parent) m.parent.remove(m);
            placedSatchels.splice(i, 1);
        }
    }
}

const SATCHEL_REMOVE_MATCH_EPS = 0.05;
function removePlacedSatchelsMatching(ownerId, positions) {
    const wp = new THREE.Vector3();
    for (const pos of positions) {
        let hit = -1;
        for (let i = placedSatchels.length - 1; i >= 0; i--) {
            const s = placedSatchels[i];
            if (s.ownerId !== ownerId) continue;
            if (s.pos.distanceTo(pos) > SATCHEL_REMOVE_MATCH_EPS) continue;
            hit = i;
            break;
        }

        if (hit < 0) {
            let bd = 2.5;
            for (let i = 0; i < placedSatchels.length; i++) {
                const s = placedSatchels[i];
                if (s.ownerId !== ownerId) continue;
                if (s.host && s.mesh.parent) s.mesh.getWorldPosition(wp);
                else wp.copy(s.pos);
                const d = wp.distanceTo(pos);
                if (d < bd) {
                    bd = d;
                    hit = i;
                }
            }
        }
        if (hit < 0) continue;
        const s = placedSatchels[hit];
        if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
        placedSatchels.splice(hit, 1);
    }
}

function clearAllPlacedSatchels() {
    for (const s of placedSatchels) {
        if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
    }
    placedSatchels.length = 0;
}

const SATCHEL_SHIELD_STICK_MARGIN = { edge: 0.65, face: 0.75 };

const SATCHEL_SHIELD_OWN_FALL_VY = 6.0;
const SATCHEL_SHIELD_LOST_GRACE = 0.35;

function isObjectInScene(obj) {
    for (let o = obj; o; o = o.parent) if (o === scene) return true;
    return false;
}

function resolveShieldGroup(playerId, slot) {
    let model = null;
    if (playerId === localPlayerId) {
        if (slot === 'held') model = isShieldHeldNow() ? heldShieldModel : null;
        else {
            const st = player.userData.stowedShield;
            model = st && st.visible ? st : null;
        }
    } else {
        const entry = remotePlayers[playerId];
        if (!entry || !entry.mesh) return null;
        if (slot === 'held') model = entry.weaponKey === 'shield' && entry.weaponModel ? entry.weaponModel : null;
        else {
            const st = entry.mesh.userData.stowedShield;
            model = st && st.visible ? st : null;
        }
    }
    if (!model || !isObjectInScene(model)) return null;
    return model.userData.shieldGroup || null;
}

function shieldContactAt(group, pos) {
    group.updateWorldMatrix(true, false);
    const lp = pos.clone().applyMatrix4(new THREE.Matrix4().copy(group.matrixWorld).invert());
    const sc = group.matrixWorld.getMaxScaleOnAxis() || 1;

    const rEdge = (PROJ_RADIUS + SATCHEL_SHIELD_STICK_MARGIN.edge) / sc;
    const rFace = (PROJ_RADIUS + SATCHEL_SHIELD_STICK_MARGIN.face) / sc;
    const frontZ = SHIELD_T / 2;
    const backZ = -SHIELD_T / 2 - SHIELD_CURVE * 0.55 - 0.02;
    if (Math.abs(lp.x) > SHIELD_W / 2 + rEdge || Math.abs(lp.y) > SHIELD_H / 2 + rEdge) return null;
    if (lp.z > frontZ + rFace || lp.z < backZ - rFace) return null;
    return { local: lp, face: lp.z >= (frontZ + backZ) / 2 ? 1 : -1 };
}

function findSatchelShieldHit(p, pos) {
    const candidates = [];

    if (p.vel.y < SATCHEL_SHIELD_OWN_FALL_VY && !lbaNo() && isShieldGuardingFront())
        candidates.push([localPlayerId, 'held']);

    for (const rid in remotePlayers) {
        const entry = remotePlayers[rid];
        if (!entry || entry.isDown || entry.remoteGameMode !== gameMode) continue;
        if (isTeammate(rid)) continue;
        candidates.push([rid, 'held'], [rid, 'back']);
    }
    for (const [playerId, slot] of candidates) {
        const group = resolveShieldGroup(playerId, slot);
        if (!group) continue;
        const c = shieldContactAt(group, pos);
        if (c) return { playerId, slot, local: c.local, face: c.face };
    }
    return null;
}

function poseSatchelOnShield(mesh, host, group) {
    const t = Math.max(-0.5, Math.min(0.5, host.local.x / SHIELD_W));
    const halfDepth = 0.08 * SATCHEL_MODEL_SCALE;
    if (host.face === 1) {
        const zc = -SHIELD_CURVE * (t * t) * 4;
        mesh.position.set(host.local.x, host.local.y, zc + SHIELD_T / 2 + halfDepth);
        mesh.rotation.set(0, -t * 0.62, 0);
    } else {
        mesh.position.set(host.local.x, host.local.y, -SHIELD_T / 2 - SHIELD_CURVE * 0.55 - 0.01 - halfDepth);
        mesh.rotation.set(0, Math.PI, 0);
    }

    group.updateWorldMatrix(true, false);
    mesh.scale.setScalar(1 / (group.matrixWorld.getMaxScaleOnAxis() || 1));
}

function attachSatchelToShield(playerId, slot, local, face, ownerId, isLocalOwner, satchelId) {
    const group = resolveShieldGroup(playerId, slot);
    if (!group) return null;

    const lx = Math.max(-SHIELD_W / 2 + 0.12, Math.min(SHIELD_W / 2 - 0.12, local.x));
    const ly = Math.max(-SHIELD_H / 2 + 0.1, Math.min(SHIELD_H / 2 - 0.1, local.y));
    const host = { playerId, slot, local: new THREE.Vector2(lx, ly), face: face === -1 ? -1 : 1, lostFor: 0 };
    const model = buildSatchelModel(true);
    group.add(model);
    poseSatchelOnShield(model, host, group);
    playMechanicalPlaceSound();
    const wp = new THREE.Vector3();
    model.getWorldPosition(wp);

    const entry = { pos: wp, mesh: model, ownerId, provisional: false, host, satchelId: satchelId };
    placedSatchels.push(entry);
    if (isLocalOwner) updateQuickBarUI();
    return entry;
}

function updateShieldAttachedSatchels(delta) {
    for (const s of placedSatchels) {
        const host = s.host;
        if (!host) continue;
        let group = resolveShieldGroup(host.playerId, host.slot);
        if (!group) {
            const other = host.slot === 'held' ? 'back' : 'held';
            group = resolveShieldGroup(host.playerId, other);
            if (group) host.slot = other;
        }
        if (group) {
            host.lostFor = 0;
            if (s.mesh.parent !== group) {
                group.add(s.mesh);
                poseSatchelOnShield(s.mesh, host, group);
            }
            s.mesh.getWorldPosition(s.pos);
            continue;
        }

        host.lostFor += delta;
        if (host.lostFor < SATCHEL_SHIELD_LOST_GRACE) continue;

        if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
        s.pos.y = groundHeightAt(s.pos.x, s.pos.z, s.pos.y) + PROJ_RADIUS;
        s.mesh.position.copy(s.pos);
        s.mesh.rotation.set(0, Math.random() * Math.PI * 2, 0);
        s.mesh.scale.setScalar(1);
        scene.add(s.mesh);
        s.host = null;
    }
}

const satchelDetonateAnim = {
    active: false,
    t: 0,
    progress: 0,
    triggered: false,
    cooldownLeft: 0,
    holding: false,
    holdTime: 0,
    holdDelay: 0,
    released: false,
};

function setSatchelDetonatorVisible(mesh, visible, entry) {
    const data = mesh.userData;
    if (!data || !data.gunAttachPoints) return;
    const model = entry
        ? entry.satchelDetonatorModel || (entry.satchelDetonatorModel = buildSatchelDetonatorModel())
        : heldSatchelDetonatorModel;
    if (!visible) {
        if (model.parent) model.parent.remove(model);
        model.visible = false;
        return;
    }
    const hand = data.gunAttachPoints[HAND_IDX_RIGHT];
    if (model.parent !== hand) {
        if (model.parent) model.parent.remove(model);
        hand.add(model);
        model.position.set(0, 0, 0);
        model.quaternion.identity();
    }
    model.visible = true;
    poseSatchelDetonatorInHand(mesh, model);
}

const SATCHEL_DETONATOR_TOSS = { start: 0.14, end: 0.52, height: 0.26 };
const SATCHEL_DETONATOR_HOLD = {
    offset: new THREE.Vector3(0.0, 0.035, -0.06),
    leanForward: -0.35,
    leanSide: -0.22,
};
const _detQ = new THREE.Quaternion(),
    _detQ2 = new THREE.Quaternion(),
    _detE = new THREE.Euler();
const _detV = new THREE.Vector3(),
    _detV2 = new THREE.Vector3();
function poseSatchelDetonatorInHand(mesh, model, progress) {
    const hand = model.parent;
    if (!hand || !model.visible) return;
    mesh.updateMatrixWorld(true);

    const T = SATCHEL_DETONATOR_TOSS,
        p = progress || 0;
    let tossH = 0,
        tossSpin = 0;
    if (p > T.start && p < T.end) {
        const u = (p - T.start) / (T.end - T.start);
        tossH = 4 * T.height * u * (1 - u);
        tossSpin = -Math.PI * 2 * easeInOutQuad(u);
    }

    mesh.getWorldQuaternion(_detQ);
    _detE.set(SATCHEL_DETONATOR_HOLD.leanForward + tossSpin, 0, SATCHEL_DETONATOR_HOLD.leanSide, 'XYZ');
    _detQ.multiply(_detQ2.setFromEuler(_detE));

    hand.getWorldPosition(_detV);
    mesh.getWorldQuaternion(_detQ2);
    _detV.add(_detV2.copy(SATCHEL_DETONATOR_HOLD.offset).applyQuaternion(_detQ2));
    _detV.y += tossH;

    if (tossSpin !== 0) {
        const center = _detV2.set(0, 0.09 * SATCHEL_DETONATOR_SCALE, 0);
        _detE.set(SATCHEL_DETONATOR_HOLD.leanForward, 0, SATCHEL_DETONATOR_HOLD.leanSide, 'XYZ');
        const q0 = _detQ2
            .copy(mesh.getWorldQuaternion(new THREE.Quaternion()))
            .multiply(new THREE.Quaternion().setFromEuler(_detE));
        _detV.add(center.clone().applyQuaternion(q0)).sub(center.applyQuaternion(_detQ));
    }

    hand.getWorldQuaternion(_detQ2);
    model.quaternion.copy(_detQ2.invert().multiply(_detQ));
    model.position.copy(hand.worldToLocal(_detV));
}

function myAirborneSatchels() {
    return projectiles.filter((p) => p.kind === 'satchel' && p.ownerId === localPlayerId);
}

function trySatchelDetonate() {
    if (!isThrowableModel(player.userData.heldGun) || player.userData.heldGun.userData.throwKind !== 'satchel') return;
    if (satchelInspectAnim.active) cancelSatchelInspect();
    if (satchelDetonateAnim.active || satchelDetonateAnim.cooldownLeft > 0) return;
    if (equipAnim.state !== 'idle') return;
    if (pvp.isDown || duelFreezeMovement) return;

    if (!placedSatchels.some((s) => s.ownerId === localPlayerId) && myAirborneSatchels().length === 0) {
        gunAudio.playDryClick();
        return;
    }
    satchelDetonateAnim.active = true;
    satchelDetonateAnim.t = 0;
    satchelDetonateAnim.progress = 0;
    satchelDetonateAnim.triggered = false;
    satchelDetonateAnim.cooldownLeft = SATCHEL_DETONATE_ANIM.duration;

    satchelDetonateAnim.holding = true;
    satchelDetonateAnim.holdTime = 0;
    satchelDetonateAnim.holdDelay = 0;
    satchelDetonateAnim.released = false;
    setSatchelDetonatorVisible(player, true);
    broadcastFireEvent('satchel', { detonateSwitch: true });
}

function releaseSatchelDetonate() {
    if (!satchelDetonateAnim.holding) return;
    satchelDetonateAnim.holding = false;
    satchelDetonateAnim.holdDelay = Math.min(
        SATCHEL_DETONATE_ANIM.maxHoldDelay,
        Math.max(0, satchelDetonateAnim.holdTime)
    );
    satchelDetonateAnim.released = true;
}

function updateSatchelDetonateUI() {
    if (!adsBtnEl || heldThrowableKind() !== 'satchel') return;
    adsBtnEl.classList.toggle('active', satchelDetonateAnim.active);
    adsBtnEl.classList.toggle('cooling', !satchelDetonateAnim.active && satchelDetonateAnim.cooldownLeft > 0);
}

function updateSatchelDetonate(delta) {
    if (satchelDetonateAnim.cooldownLeft > 0)
        satchelDetonateAnim.cooldownLeft = Math.max(0, satchelDetonateAnim.cooldownLeft - delta);
    updateSatchelDetonateUI();

    if (satchelDetonateAnim.holding) satchelDetonateAnim.holdTime += delta;
    if (!satchelDetonateAnim.active) return;

    if (
        !isThrowableModel(player.userData.heldGun) ||
        player.userData.heldGun.userData.throwKind !== 'satchel' ||
        pvp.isDown
    ) {
        satchelDetonateAnim.active = false;
        satchelDetonateAnim.progress = 0;
        satchelDetonateAnim.holding = false;
        setSatchelDetonatorVisible(player, false);
        return;
    }
    const holdAt = SATCHEL_DETONATE_ANIM.holdAt;
    if (!satchelDetonateAnim.released) {
        satchelDetonateAnim.t = Math.min(satchelDetonateAnim.t + delta, holdAt);
        satchelDetonateAnim.progress = satchelDetonateAnim.t / SATCHEL_DETONATE_ANIM.duration;
        poseSatchelDetonatorInHand(player, heldSatchelDetonatorModel, satchelDetonateAnim.progress);
        return;
    }

    satchelDetonateAnim.t += delta;
    satchelDetonateAnim.progress = Math.min(1, satchelDetonateAnim.t / SATCHEL_DETONATE_ANIM.duration);
    poseSatchelDetonatorInHand(player, heldSatchelDetonatorModel, satchelDetonateAnim.progress);

    if (!satchelDetonateAnim.triggered && satchelDetonateAnim.t >= SATCHEL_DETONATE_ANIM.triggerTime) {
        satchelDetonateAnim.triggered = true;
        detonateSatchels(satchelDetonateAnim.holdDelay);
    }
    if (satchelDetonateAnim.progress >= 1) {
        satchelDetonateAnim.active = false;
        satchelDetonateAnim.progress = 0;
        setSatchelDetonatorVisible(player, false);
    }
}

function detonateSatchels(holdDelay) {
    const placedIds = placedSatchels.filter((s) => s.ownerId === localPlayerId).map((s) => s.satchelId);
    const airborneIds = myAirborneSatchels().map((p) => p.satchelId);
    const ids = placedIds.concat(airborneIds).sort((a, b) => a - b);
    if (ids.length === 0) return false;

    for (const s of placedSatchels) {
        if (s.ownerId === localPlayerId && s.host && s.mesh.parent) s.mesh.getWorldPosition(s.pos);
    }
    const delay = Math.max(0, holdDelay || 0);

    const detonateOne = (satchelId) => {
        const pi = placedSatchels.findIndex((s) => s.satchelId === satchelId);
        if (pi !== -1) {
            const s = placedSatchels[pi];
            if (s.host && s.mesh.parent) s.mesh.getWorldPosition(s.pos);
            const pos = s.pos.clone();
            if (s.mesh.parent) s.mesh.parent.remove(s.mesh);
            placedSatchels.splice(pi, 1);
            return pos;
        }
        const ai = projectiles.findIndex((p) => p.kind === 'satchel' && p.satchelId === satchelId);
        if (ai !== -1) {
            const p = projectiles[ai];
            const pos = p.pos.clone();
            if (p.light) {
                releasePoolLight(p.light);
                p.light = null;
            }
            if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
            projectiles.splice(ai, 1);
            return pos;
        }
        return null;
    };
    if (delay <= 0) {
        const positions = ids.map(detonateOne).filter(Boolean);
        detonateSatchelBatch(positions, true);
    } else {
        ids.forEach((id, i) => {
            setTimeout(
                () => {
                    const pos = detonateOne(id);
                    if (pos) detonateSatchelBatch([pos], i === ids.length - 1);
                },
                i * delay * 1000
            );
        });
    }
    renderSlotBarIcons();
    return true;
}

function detonateSatchelBatch(positions, isLastBatch) {
    explodeSatchelGroup(positions, localPlayerId, true);
    applySatchelBlastKnockback(positions);

    const rem = [];
    for (const sc of placedSatchels) {
        if (sc.ownerId !== localPlayerId) continue;
        const wp = sc.host && sc.mesh.parent ? sc.mesh.getWorldPosition(new THREE.Vector3()) : sc.pos;
        rem.push([+wp.x.toFixed(2), +wp.y.toFixed(2), +wp.z.toFixed(2)]);
    }
    broadcastEvent('satchelDetonate', 'satchel', {
        pts: positions.map((p) => [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)]),
        rem: rem.length ? rem : null,
        rn: rem.length,
    });
}

const SATCHEL_CLUSTER_RADIUS = 2.6;
const SATCHEL_CLUSTER_MAX_TIER = 5;
function clusterSatchelPositions(positions) {
    const n = positions.length,
        parent = positions.map((_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
            if (positions[i].distanceTo(positions[j]) <= SATCHEL_CLUSTER_RADIUS) parent[find(i)] = find(j);
        }
    const groups = {};
    for (let i = 0; i < n; i++) (groups[find(i)] = groups[find(i)] || []).push(positions[i]);
    return Object.values(groups);
}
function explodeSatchelGroup(positions, ownerId, isLocalOwner) {
    for (const cluster of clusterSatchelPositions(positions)) {
        const center = new THREE.Vector3();
        for (const p of cluster) center.add(p);
        center.multiplyScalar(1 / cluster.length);
        satchelExplosionFX(center, cluster.length);
        if (isLocalOwner) for (const p of cluster) applySatchelAreaDamage(p, ownerId);
    }
}

function satchelExplosionFX(pos, count) {
    const tier = Math.max(1, Math.min(SATCHEL_CLUSTER_MAX_TIER, count));
    const k = 1 + 0.38 * (tier - 1);
    const sp = Math.sqrt(k);
    playExplosionSound(pos);
    if (tier >= 3) setTimeout(() => playExplosionSound(pos), 70);
    fireMuzzleLightFX(
        pos.clone().add(new THREE.Vector3(0, 0.5 * k, 0)),
        tier >= 4 ? 0xfff0d0 : 0xffc46b,
        26 * k,
        220 + 60 * (tier - 1)
    );

    for (let i = 0; i < Math.round(26 * k); i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.1, Math.random() - 0.5)
            .normalize()
            .multiplyScalar((2.5 + Math.random() * 5.5) * sp);
        fxSpawn(
            'fire',
            pos,
            d,
            (0.35 + Math.random() * 0.3) * (0.8 + 0.2 * k),
            (0.35 + Math.random() * 0.35) * k,
            Math.random() < 0.5 ? 0xffd27a : 0xff7a1a,
            { grow: 2.2, drag: 3.2, fade: 1 }
        );
    }

    for (let i = 0; i < Math.round(16 * k); i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5)
            .normalize()
            .multiplyScalar((1.2 + Math.random() * 2.8) * sp);
        fxSpawn(
            'smoke',
            pos,
            d,
            (1.2 + Math.random() * 0.8) * (0.8 + 0.2 * k),
            (0.5 + Math.random() * 0.4) * k,
            0x3a3733,
            { grow: 3.4, drag: 2.2, fade: 0.6, gravity: 0.6 }
        );
    }

    for (let i = 0; i < Math.round(22 * k); i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.7, Math.random() - 0.5)
            .normalize()
            .multiplyScalar((9 + Math.random() * 9) * sp);
        fxSpawn('spark', pos, d, 0.35 + Math.random() * 0.25, 0.07 * (0.8 + 0.2 * k), 0xfff0b0, {
            grow: 0.4,
            drag: 1.2,
            gravity: -14,
            fade: 1,
        });
    }

    const ringPos = pos.clone().add(new THREE.Vector3(0, 0.08, 0));
    fxSpawn('ring', ringPos, new THREE.Vector3(0, 0, 0), 0.45, 1.0, 0xfff2d0, {
        grow: SATCHEL.radius * 1.5 * k,
        fade: 0.7,
    });
    if (tier >= 2) {
        setTimeout(
            () =>
                fxSpawn('ring', ringPos, new THREE.Vector3(0, 0, 0), 0.55, 1.0, 0xffb060, {
                    grow: SATCHEL.radius * 1.9 * k,
                    fade: 0.6,
                }),
            90
        );
    }

    if (tier >= 3) {
        for (let i = 0; i < 10 + 6 * (tier - 3); i++) {
            const d = new THREE.Vector3(
                (Math.random() - 0.5) * 1.4,
                7 + Math.random() * 6 * sp,
                (Math.random() - 0.5) * 1.4
            );
            fxSpawn('fire', pos, d, 0.6 + Math.random() * 0.4, 0.5 * k, Math.random() < 0.5 ? 0xffe09a : 0xff8a2a, {
                grow: 1.8,
                drag: 1.6,
                fade: 1,
            });
            fxSpawn(
                'smoke',
                pos.clone().add(new THREE.Vector3(0, 1, 0)),
                d.clone().multiplyScalar(0.55),
                1.8 + Math.random(),
                0.7 * k,
                0x2e2b28,
                { grow: 3.8, drag: 1.4, fade: 0.55, gravity: 0.4 }
            );
        }
    }

    if (tier >= 4) {
        fxSpawn(
            'fire',
            pos.clone().add(new THREE.Vector3(0, 0.4, 0)),
            new THREE.Vector3(0, 0, 0),
            0.22,
            1.4 * k,
            0xfff8e8,
            { grow: 2.8, fade: 1 }
        );
        setTimeout(() => {
            const p2 = pos.clone().add(new THREE.Vector3(0, 1.2 * k, 0));
            playExplosionSound(p2);
            fireMuzzleLightFX(p2, 0xffb050, 20 * k, 260);
            for (let i = 0; i < Math.round(18 * k); i++) {
                const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6 + 0.2, Math.random() - 0.5)
                    .normalize()
                    .multiplyScalar((3 + Math.random() * 4) * sp);
                fxSpawn('fire', p2, d, 0.4 + Math.random() * 0.3, 0.45 * k, Math.random() < 0.5 ? 0xffd27a : 0xff6a10, {
                    grow: 2.4,
                    drag: 2.8,
                    fade: 1,
                });
            }
            const dPl2 = player.position.distanceTo(p2);
            if (dPl2 < SATCHEL.radius * 2.6 * k)
                triggerCameraShake(Math.max(0.05, 1 - dPl2 / (SATCHEL.radius * 2.6 * k)) * 0.7);
        }, 160);
    }

    const reach = SATCHEL.radius * 2.2 * k;
    const dPl = player.position.distanceTo(pos);
    if (dPl < reach) triggerCameraShake(Math.min(1, Math.max(0.05, 1 - dPl / reach) * (0.8 + 0.2 * k)));
}

function explodeSatchelAt(pos, ownerId, isLocalOwner) {
    playExplosionSound(pos);
    fireMuzzleLightFX(pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xffc46b, 26, 220);
    for (let i = 0; i < 26; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.1, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(2.5 + Math.random() * 5.5);
        fxSpawn(
            'fire',
            pos,
            d,
            0.35 + Math.random() * 0.3,
            0.35 + Math.random() * 0.35,
            Math.random() < 0.5 ? 0xffd27a : 0xff7a1a,
            { grow: 2.2, drag: 3.2, fade: 1 }
        );
    }
    for (let i = 0; i < 16; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(1.2 + Math.random() * 2.8);
        fxSpawn('smoke', pos, d, 1.2 + Math.random() * 0.8, 0.5 + Math.random() * 0.4, 0x3a3733, {
            grow: 3.4,
            drag: 2.2,
            fade: 0.6,
            gravity: 0.6,
        });
    }
    for (let i = 0; i < 22; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.7, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(9 + Math.random() * 9);
        fxSpawn('spark', pos, d, 0.35 + Math.random() * 0.25, 0.07, 0xfff0b0, {
            grow: 0.4,
            drag: 1.2,
            gravity: -14,
            fade: 1,
        });
    }
    fxSpawn('ring', pos.clone().add(new THREE.Vector3(0, 0.08, 0)), new THREE.Vector3(0, 0, 0), 0.45, 1.0, 0xfff2d0, {
        grow: SATCHEL.radius * 1.5,
        fade: 0.7,
    });
    const dPl = player.position.distanceTo(pos);
    if (dPl < SATCHEL.radius * 2.2) triggerCameraShake(Math.max(0.05, 1 - dPl / (SATCHEL.radius * 2.2)));

    if (isLocalOwner) applySatchelAreaDamage(pos, ownerId);
}

const SATCHEL_SPAWN_SAFE_RADIUS = 6.0;
function isInDuelRespawnSafeZone(pos) {
    if (!duel.active || !isDuelRespawnMode()) return false;
    for (const p of duelRespawnPointsOf(duel.map))
        if (Math.hypot(pos.x - p.x, pos.z - p.z) < SATCHEL_SPAWN_SAFE_RADIUS) return true;
    return false;
}
function applySatchelAreaDamage(pos, ownerId) {
    if (isInDuelRespawnSafeZone(pos)) return;
    const center = pos.clone().add(new THREE.Vector3(0, 0.25, 0));
    for (const dummy of dummyTargets) {
        if (dummy.userData.respawnTimer > 0) continue;
        const bodyPos = new THREE.Vector3();
        dummy.userData.bodyHit.getWorldPosition(bodyPos);
        const flat = Math.hypot(bodyPos.x - pos.x, bodyPos.z - pos.z);
        const dist = Math.hypot(flat, Math.max(0, Math.abs(bodyPos.y - pos.y) - 0.4));
        if (dist > SATCHEL.radius) continue;
        if (isBlockedByWall(center, bodyPos)) continue;
        const dmg = areaDamageFalloff(dist, SATCHEL.radius, SATCHEL.damageMax, SATCHEL.damageMin, SATCHEL.coreRadius);
        if (dmg > 0) applyDirectDamageToDummy(dummy, dmg, bodyPos, 'satchel');
    }
    for (const rid in remotePlayers) {
        const entry = remotePlayers[rid];
        if (!entry || entry.isDown) continue;
        if (entry.remoteGameMode !== gameMode) continue;
        if (isTeammate(rid)) continue;
        const tp = new THREE.Vector3();
        entry.mesh.userData.torso.getWorldPosition(tp);
        const flat = Math.hypot(tp.x - pos.x, tp.z - pos.z);
        const dist = Math.hypot(flat, Math.max(0, Math.abs(tp.y - pos.y) - 0.4));
        if (dist > SATCHEL.radius) continue;
        if (isBlockedByWall(center, tp)) continue;
        const dmg = areaDamageFalloff(dist, SATCHEL.radius, SATCHEL.damageMax, SATCHEL.damageMin, SATCHEL.coreRadius);
        if (dmg <= 0) continue;
        spawnDamagePopup(tp, dmg, false, damagePopupStackKey('satchel', remotePopupTargetKey(rid)));
        if (!onlineEnabled || !fbDb || !currentRoomId) continue;
        const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(rid)).push();
        hitRef.set({ from: localPlayerId, part: 'body', weaponKind: 'satchel', amount: dmg, ts: Date.now() });
    }
}

function applySatchelBlastKnockback(positions) {
    applyBlastKnockbackMulti(positions, BLAST_KNOCKBACK.satchel);
}

function applySatchelSelfKnockback(positions) {
    if (!positions || positions.length === 0) return;
    if (pvp.isDown || lbaNo()) return;
    const me = new THREE.Vector3(player.position.x, player.position.y + PLAYER_HEIGHT * 0.5, player.position.z);
    let nearest = null,
        nearestDist = 1e9;
    for (const pos of positions) {
        const d = me.distanceTo(pos);
        if (d < nearestDist) {
            nearestDist = d;
            nearest = pos;
        }
    }
    if (!nearest || nearestDist > SATCHEL.radius * 1.6) return;
    const t = Math.max(0, Math.min(1, nearestDist / SATCHEL.radius));
    const dist = SATCHEL.selfKnockbackDistance - (SATCHEL.selfKnockbackDistance - SATCHEL.selfKnockbackMinDistance) * t;
    let dir = me.clone().sub(nearest);
    dir.y = 0;
    if (dir.lengthSq() < 0.0001) {
        const a = Math.random() * Math.PI * 2;
        dir.set(Math.sin(a), 0, Math.cos(a));
    } else {
        dir.normalize();
    }
    satchelKnockback.active = true;
    satchelKnockback.t = 0;
    satchelKnockback.dir = dir;
    satchelKnockback.distLeft = dist;
    satchelKnockback.totalDist = dist;
    triggerCameraShake(Math.max(0.3, 1 - t));
}

const satchelKnockback = { active: false, t: 0, dir: null, distLeft: 0, totalDist: 0 };
function updateSatchelKnockback(delta) {
    if (!satchelKnockback.active) return;
    if (pvp.isDown) {
        satchelKnockback.active = false;
        return;
    }
    satchelKnockback.t += delta;
    const dur = SATCHEL.selfKnockbackDuration;
    const p = Math.min(1, satchelKnockback.t / dur);

    const eased = 1 - Math.pow(1 - p, 2);
    const prevDist =
        satchelKnockback.totalDist *
        (satchelKnockback.t <= 0
            ? 0
            : Math.max(0, 1 - Math.pow(1 - Math.max(0, (satchelKnockback.t - delta) / dur), 2)));
    const wantTotal = satchelKnockback.totalDist * eased;
    const step = Math.max(0, wantTotal - prevDist);
    if (step > 0) {
        const horiz = step * (1 - SATCHEL.selfKnockbackUp);
        tryMove(satchelKnockback.dir.x * horiz, satchelKnockback.dir.z * horiz);
        const upStep = step * SATCHEL.selfKnockbackUp;

        if (p < 0.6) player.position.y += upStep;
    }
    if (p >= 1) satchelKnockback.active = false;
}

function playMechanicalPlaceSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const osc = ctx.createOscillator(),
        g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.05);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.09);
}

WEAPON_REGISTRY.grenade = {
    key: 'grenade',
    isRifle: false,
    buildModel: buildGrenadeModel,
    scale: THROWABLE_SCALE,
    armStretch: THROWABLE_ARM_STRETCH,
    drawPoseConfig: THROWABLE_DRAW_POSE_CONFIG,
    aimPoseConfig: THROWABLE_AIM_POSE_CONFIG,
};
WEAPON_REGISTRY.molotov = {
    key: 'molotov',
    isRifle: false,
    buildModel: buildMolotovModel,
    scale: THROWABLE_SCALE,
    armStretch: THROWABLE_ARM_STRETCH,
    drawPoseConfig: THROWABLE_DRAW_POSE_CONFIG,
    aimPoseConfig: THROWABLE_AIM_POSE_CONFIG,
};
WEAPON_REGISTRY.smoke = {
    key: 'smoke',
    isRifle: false,
    buildModel: buildSmokeGrenadeModel,
    scale: THROWABLE_SCALE,
    armStretch: THROWABLE_ARM_STRETCH,
    drawPoseConfig: THROWABLE_DRAW_POSE_CONFIG,
    aimPoseConfig: THROWABLE_AIM_POSE_CONFIG,
};
WEAPON_REGISTRY.flash = {
    key: 'flash',
    isRifle: false,
    buildModel: buildFlashbangModel,
    scale: THROWABLE_SCALE,
    armStretch: THROWABLE_ARM_STRETCH,
    drawPoseConfig: THROWABLE_DRAW_POSE_CONFIG,
    aimPoseConfig: THROWABLE_AIM_POSE_CONFIG,
};
WEAPON_REGISTRY.satchel = {
    key: 'satchel',
    isRifle: false,
    buildModel: buildSatchelModel,
    scale: THROWABLE_SCALE,
    armStretch: THROWABLE_ARM_STRETCH,
    drawPoseConfig: THROWABLE_DRAW_POSE_CONFIG,
    aimPoseConfig: THROWABLE_AIM_POSE_CONFIG,
};
WEAPON_REGISTRY.warhorn = {
    key: 'warhorn',
    isRifle: false,
    buildModel: buildWarHornModel,
    scale: WARHORN_SCALE,
    armStretch: WARHORN_ARM_STRETCH,
    drawPoseConfig: WARHORN_DRAW_POSE_CONFIG,
    aimPoseConfig: WARHORN_AIM_POSE_CONFIG,
};
