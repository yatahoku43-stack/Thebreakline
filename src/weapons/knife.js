const knifeSwing = { active: false, progress: 0, t: 0, hitDone: false, cooldownLeft: 0, sweep: null };

const knifeThrust = { active: false, progress: 0, t: 0, hitDone: false, cooldownLeft: 0, sweep: null };
function isKnifeHeldNow() {
    return isHolding('knife');
}

function createKnifeTossState() {
    return { airborne: false, releaseWorldPos: new THREE.Vector3(), releaseYaw: 0 };
}
const knifeTossState = createKnifeTossState();

function updateKnifeToss() {
    if (!isHolding('knife')) return;
    unapplyFpViewRig(player); // 手から離れている間のナイフも水平で計算し、最後に applyFpViewRig が腕と一緒に回す
    updateKnifeTossFor(player, heldKnifeModel, equipAnim, knifeTossState, state.yaw);
}

function updateKnifeTossFor(mesh, model, anim, tossState, yaw) {
    if (!anim.knifeToss || anim.state !== 'draw') return;
    const T = KNIFE_DRAW_TOSS;
    const p = Math.min(1, anim.t / T.total);
    const hand = mesh.userData.gunAttachPoints[weaponHandIndex(model)];
    const inAir = p >= T.releaseP && p < T.catchP;
    const player = mesh;
    const heldKnifeModel = model;
    const knifeTossState = tossState;

    if (inAir && !knifeTossState.airborne) {
        player.updateMatrixWorld(true);
        hand.getWorldPosition(knifeTossState.releaseWorldPos);
        knifeTossState.releaseYaw = yaw;
        if (heldKnifeModel.parent) heldKnifeModel.parent.remove(heldKnifeModel);
        scene.add(heldKnifeModel);
        knifeTossState.airborne = true;
    }
    if (knifeTossState.airborne && inAir) {
        const f = sampleKnifeTossFlight(p);
        const releaseYaw = knifeTossState.releaseYaw;
        const currentYaw = yaw;

        const px = knifeTossState.releaseWorldPos.x + Math.sin(releaseYaw) * f.fwd;
        const py = knifeTossState.releaseWorldPos.y + f.up;
        const pz = knifeTossState.releaseWorldPos.z + Math.cos(releaseYaw) * f.fwd;

        const blendStart = T.catchP - T.catchBlendP;
        let fx = px,
            fy = py,
            fz = pz;
        if (p > blendStart) {
            player.updateMatrixWorld(true);
            const hw = new THREE.Vector3();
            hand.getWorldPosition(hw);
            const k = knifeSmootherStep((p - blendStart) / T.catchBlendP);
            fx = px + (hw.x - px) * k;
            fy = py + (hw.y - py) * k;
            fz = pz + (hw.z - pz) * k;
        }
        heldKnifeModel.position.set(fx, fy, fz);

        let useYaw = releaseYaw;
        if (p > blendStart) {
            const k = knifeSmootherStep((p - blendStart) / T.catchBlendP);
            let d = currentYaw - releaseYaw;
            d = Math.atan2(Math.sin(d), Math.cos(d));
            useYaw = releaseYaw + d * k;
        }
        heldKnifeModel.quaternion.setFromEuler(new THREE.Euler(f.spin, useYaw, 0, 'YXZ'));
    }
    if (knifeTossState.airborne && p >= T.catchP) {
        endKnifeTossAirborneFor(mesh, model, tossState);
    }
}

function endKnifeTossAirborneFor(mesh, model, tossState) {
    if (!tossState.airborne) return;
    tossState.airborne = false;
    const hand = mesh.userData.gunAttachPoints[weaponHandIndex(model)];
    if (model.parent) model.parent.remove(model);
    hand.add(model);
    model.position.set(0, 0, 0);
    model.quaternion.identity();
}
function endKnifeTossAirborne() {
    endKnifeTossAirborneFor(player, heldKnifeModel, knifeTossState);
}
function endKnifeToss() {
    endKnifeTossAirborne();
    equipAnim.knifeToss = false;
}

function tryKnifeThrust() {
    if (!isKnifeHeldNow()) return;
    if (knifeThrust.active || knifeThrust.cooldownLeft > 0) return;
    if (knifeSwing.active) return;
    if (equipAnim.state !== 'idle') return;
    if (pvp.isDown || duelFreezeMovement) return;
    knifeThrust.active = true;
    knifeThrust.t = 0;
    knifeThrust.progress = 0;
    knifeThrust.hitDone = false;
    knifeThrust.sweep = meleeSweepNew();
    knifeThrust.cooldownLeft = KNIFE_CONFIG.thrustCooldown;
    gunAudio.playMechanicalSnap(true);
    broadcastFireEvent('knife', { thrust: true });
    updateKnifeThrustUI();
}

function updateKnifeThrustUI() {
    if (!adsBtnEl || !isKnifeHeldNow()) return;
    adsBtnEl.classList.toggle('active', knifeThrust.active);
    adsBtnEl.classList.toggle('cooling', !knifeThrust.active && knifeThrust.cooldownLeft > 0);
}

function tryKnifeSwing() {
    if (knifeThrust.active) return;
    if (knifeSwing.active || knifeSwing.cooldownLeft > 0) return;
    knifeSwing.active = true;
    knifeSwing.t = 0;
    knifeSwing.progress = 0;
    knifeSwing.hitDone = false;
    knifeSwing.sweep = meleeSweepNew();
    knifeSwing.cooldownLeft = KNIFE_CONFIG.cooldown;
    gunAudio.playMechanicalSnap(false);
    broadcastFireEvent('knife');
}

function updateKnifeSwing(delta) {
    if (knifeSwing.cooldownLeft > 0) knifeSwing.cooldownLeft = Math.max(0, knifeSwing.cooldownLeft - delta);
    if (knifeThrust.cooldownLeft > 0) {
        knifeThrust.cooldownLeft = Math.max(0, knifeThrust.cooldownLeft - delta);
        if (knifeThrust.cooldownLeft === 0) updateKnifeThrustUI();
    }

    if (knifeThrust.active) {
        if (!isKnifeHeldNow() || pvp.isDown) {
            knifeThrust.active = false;
            knifeThrust.progress = 0;
            updateKnifeThrustUI();
        } else {
            knifeThrust.t += delta;
            knifeThrust.progress = Math.min(1, knifeThrust.t / KNIFE_CONFIG.thrustDuration);

            if (knifeThrust.sweep) {
                meleeBasis(state.yaw, state.pitch);
                meleeSweepStep(
                    knifeThrust.sweep,
                    MELEE_SWEEP_CONFIG.knifeThrust,
                    0,
                    knifeThrust.progress,
                    resolveKnifeThrustSweepHit
                );
            }
            if (knifeThrust.progress >= 1) {
                knifeThrust.active = false;
                knifeThrust.progress = 0;
                updateKnifeThrustUI();
            }
        }
    }
    if (!knifeSwing.active) return;

    if (!isHolding('knife') || pvp.isDown) {
        knifeSwing.active = false;
        knifeSwing.progress = 0;
        return;
    }
    knifeSwing.t += delta;
    knifeSwing.progress = Math.min(1, knifeSwing.t / KNIFE_CONFIG.swingDuration);

    if (knifeSwing.sweep) {
        meleeBasis(state.yaw, state.pitch);
        meleeSweepStep(knifeSwing.sweep, MELEE_SWEEP_CONFIG.knife, 0, knifeSwing.progress, resolveKnifeSweepHit);
    }
    if (knifeSwing.progress >= 1) {
        knifeSwing.active = false;
        knifeSwing.progress = 0;
    }
}

function resolveKnifeSweepHit(hit) {
    crosshairKick = 8;
    if (hit.kind === 'player') {
        applyKnifeDamageToRemotePlayer(hit.remoteId, hit.part, hit.distance, false);
    } else {
        applyDamageToDummy(hit.dummy, hit.part, 'knife', hit.distance);
    }
}

function resolveKnifeThrustSweepHit(hit) {
    crosshairKick = 10;
    if (hit.kind === 'player') {
        applyKnifeDamageToRemotePlayer(hit.remoteId, hit.part, hit.distance, true);
    } else if (isBackstabDummy(hit.dummy)) {
        const hitMesh = hit.part === 'head' ? hit.dummy.userData.headHit : hit.dummy.userData.bodyHit;
        const wp = new THREE.Vector3();
        hitMesh.getWorldPosition(wp);
        applyDirectDamageToDummy(hit.dummy, KNIFE_CONFIG.damageBack, wp, 'knife');
    } else {
        applyDamageToDummy(hit.dummy, hit.part, 'knife', hit.distance);
    }
}

function resolveKnifeHit() {
    crosshairKick = 8;

    const target = findAimTarget(undefined, 'knife');
    if (!target || target.distance > KNIFE_CONFIG.range) return;
    if (target.kind === 'player') {
        applyKnifeDamageToRemotePlayer(target.remoteId, target.part, target.distance, false);
    } else {
        applyDamageToDummy(target.dummy, target.part, 'knife', target.distance);
    }
}

function resolveKnifeThrustHit() {
    crosshairKick = 10;
    const target = findAimTarget(undefined, 'knife');
    if (!target || target.distance > KNIFE_CONFIG.thrustRange) return;
    if (target.kind === 'player') {
        applyKnifeDamageToRemotePlayer(target.remoteId, target.part, target.distance, true);
    } else if (isBackstabDummy(target.dummy)) {
        const hitMesh = target.part === 'head' ? target.dummy.userData.headHit : target.dummy.userData.bodyHit;
        const wp = new THREE.Vector3();
        hitMesh.getWorldPosition(wp);
        applyDirectDamageToDummy(target.dummy, KNIFE_CONFIG.damageBack, wp, 'knife');
    } else {
        applyDamageToDummy(target.dummy, target.part, 'knife', target.distance);
    }
}

function isBackstabDummy(dummy) {
    if (!dummy) return false;
    const yaw = dummy.rotation.y;
    const facing = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const toMe = new THREE.Vector3(player.position.x - dummy.position.x, 0, player.position.z - dummy.position.z);
    if (toMe.lengthSq() < 1e-6) return false;
    toMe.normalize();
    return facing.dot(toMe) <= -KNIFE_CONFIG.backstabDotThreshold;
}

function isBackstab(remoteId) {
    const entry = remotePlayers[remoteId];
    if (!entry) return false;
    const yaw = entry.mesh.rotation.y;
    const facing = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const toMe = new THREE.Vector3(
        player.position.x - entry.mesh.position.x,
        0,
        player.position.z - entry.mesh.position.z
    );
    if (toMe.lengthSq() < 1e-6) return false;
    toMe.normalize();
    return facing.dot(toMe) <= -KNIFE_CONFIG.backstabDotThreshold;
}

function applyKnifeDamageToRemotePlayer(remoteId, part, distance, allowBackstab) {
    const entry = remotePlayers[remoteId];
    if (!entry || entry.isDown) return;
    if (entry.remoteGameMode !== gameMode) return;
    if (isTeammate(remoteId)) return;

    const backstab = !!allowBackstab && isBackstab(remoteId);
    const isHeadshot = part === 'head';
    const amount = backstab ? KNIFE_CONFIG.damageBack : Math.round(computeWeaponDamage('knife', part, distance));

    const hitMesh = isHeadshot ? entry.mesh.userData.head : entry.mesh.userData.torso;
    const worldPos = new THREE.Vector3();
    hitMesh.getWorldPosition(worldPos);
    spawnDamagePopup(
        worldPos,
        amount,
        isHeadshot || backstab,
        damagePopupStackKey('knife', remotePopupTargetKey(remoteId))
    );

    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(remoteId)).push();
    hitRef.set({ from: localPlayerId, part, weaponKind: 'knife', amount, ts: Date.now() });
}

const sickleAttack = {
    stage: 0,
    swinging: false,
    progress: 0,
    t: 0,
    hitDone: false,
    cooldownLeft: 0,
    comboIdleTime: 0,
    sweep: null,
    dashing: false,
    dashCooldownLeft: 0,
    dashDistLeft: 0,
    dashYaw: 0,
    dashPitch: 0,
    dashHitGround: false,
    dashHitCooldownLeft: 0,
    dashT: 0,
};

// ---- 刃の軌跡: 刃先と根元が通った所に、すっと消える光の帯を張る(黒地に加算なので、iOSでも色のノイズが出ない) ----
const BLADE_TRAIL = { life: 0.17, sub: 6, max: 24, color: [0.62, 0.74, 1.0] };
const bladeTrails = new Map();
function bladeTrailFor(mesh) {
    let t = bladeTrails.get(mesh);
    if (t) return t;
    const n = BLADE_TRAIL.max * BLADE_TRAIL.sub * 2,
        geo = new THREE.BufferGeometry(),
        idx = [];
    for (let i = 0; i < n - 2; i += 2) idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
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
    scene.add(m);
    t = { m: m, pts: [], geo: geo };
    bladeTrails.set(mesh, t);
    return t;
}
const _btV = [0, 1, 2, 3].map(() => new THREE.Vector3());
function bladeTrailStep(mesh, model, on, delta) {
    let t = bladeTrails.get(mesh);
    if (!t && !on) return;
    if (!t) t = bladeTrailFor(mesh);
    for (const q of t.pts) q.age += delta;
    while (t.pts.length && t.pts[0].age > BLADE_TRAIL.life) t.pts.shift();
    if (on) {
        const g = model.userData.sickleGroup,
            e = model.userData.edge;
        g.updateWorldMatrix(true, false);
        t.pts.push({
            a: e[0].clone().applyMatrix4(g.matrixWorld),
            b: e[1].clone().applyMatrix4(g.matrixWorld),
            age: 0,
        });
        if (t.pts.length > BLADE_TRAIL.max) t.pts.shift();
    }
    const P = t.pts,
        S = BLADE_TRAIL.sub;
    t.m.visible = P.length > 1;
    if (!t.m.visible) return;
    const pos = t.geo.attributes.position,
        col = t.geo.attributes.color,
        C = BLADE_TRAIL.color;
    let n = 0;
    const cr = (k, i, u, out) => {
        // 点の間を曲線でつなぐ(1コマで大きく動いても角ばらない)
        const p0 = P[Math.max(0, i - 1)][k],
            p1 = P[i][k],
            p2 = P[i + 1][k],
            p3 = P[Math.min(P.length - 1, i + 2)][k],
            f = (a, b, c, d) =>
                0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
        return out.set(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y), f(p0.z, p1.z, p2.z, p3.z));
    };
    for (let i = 0; i < P.length - 1; i++)
        for (let s = 0; s < (i === P.length - 2 ? S + 1 : S) && n < pos.count; s++) {
            const u = s / S,
                age = P[i].age + (P[i + 1].age - P[i].age) * u,
                v = Math.max(0, 1 - age / BLADE_TRAIL.life),
                w = v * v * 0.75,
                a = cr('a', i, u, _btV[0]),
                b = cr('b', i, u, _btV[1]);
            pos.setXYZ(n, a.x, a.y, a.z);
            col.setXYZ(n++, C[0] * w, C[1] * w, C[2] * w);
            pos.setXYZ(n, b.x, b.y, b.z);
            col.setXYZ(n++, C[0] * w * 0.12, C[1] * w * 0.12, C[2] * w * 0.16);
        }
    pos.needsUpdate = col.needsUpdate = true;
    t.geo.setDrawRange(0, Math.max(0, (n / 2 - 1) * 6));
}
function bladeTrailOn(sk) {
    return !!sk && (sk.dashing || (sk.swinging && sk.progress > 0.24 && sk.progress < 0.76));
}
function updateBladeTrails(delta) {
    const g = player.userData.heldGun;
    bladeTrailStep(player, g, !!(g && g.userData.isSickle && player.visible && bladeTrailOn(sickleAttack)), delta);
    for (const id in remotePlayers) {
        const e = remotePlayers[id],
            m = e.weaponModel;
        if (e.mesh)
            bladeTrailStep(
                e.mesh,
                m,
                !!(m && m.userData.isSickle && e.mesh.visible && !e.isDown && bladeTrailOn(e.sickleAttack)),
                delta
            );
    }
    for (const [k, t] of bladeTrails)
        if (k !== player && !k.parent) {
            scene.remove(t.m);
            t.geo.dispose();
            t.m.material.dispose();
            bladeTrails.delete(k);
        } // 抜けた人の分
}
