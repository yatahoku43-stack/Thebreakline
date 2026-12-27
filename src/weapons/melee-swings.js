const katanaAttack = {
    stage: 0,
    swinging: false,
    progress: 0,
    t: 0,
    hitDone: false,
    cooldownLeft: 0,
    comboIdleTime: 0,
    sweep: null,
};

const katanaParry = { active: false, t: 0, blend: 0, cooldownLeft: 0 };

function isKatanaHeldNow() {
    return isHolding('katana');
}

function tryKatanaSwing() {
    if (katanaAttack.swinging || katanaAttack.cooldownLeft > 0) return;
    if (katanaParry.active) return;
    if (equipAnim.state !== 'idle') return;
    katanaAttack.swinging = true;
    katanaAttack.t = 0;
    katanaAttack.progress = 0;
    katanaAttack.hitDone = false;
    katanaAttack.sweep = meleeSweepNew();
    katanaAttack.cooldownLeft = KATANA_CONFIG.cooldown;
    katanaAttack.comboIdleTime = 0;
    gunAudio.playFistWhoosh();
    broadcastFireEvent('katana', { stage: katanaAttack.stage });
}

function tryKatanaParry() {
    if (!isKatanaHeldNow()) return;
    if (katanaParry.active || katanaParry.cooldownLeft > 0) return;
    if (katanaAttack.swinging) return;
    if (equipAnim.state !== 'idle') return;
    if (pvp.isDown || duelFreezeMovement) return;
    katanaParry.active = true;
    katanaParry.t = 0;
    gunAudio.playMechanicalSnap(true);
    broadcastFireEvent('katana', { parry: true });
    updateKatanaParryUI();
}

function endKatanaParry() {
    if (!katanaParry.active) return;
    katanaParry.active = false;
    katanaParry.t = 0;
    katanaParry.cooldownLeft = KATANA_CONFIG.parryCooldown;
    updateKatanaParryUI();
}

function updateKatanaParryUI() {
    if (!adsBtnEl) return;
    if (!isKatanaHeldNow()) return;
    adsBtnEl.classList.toggle('active', katanaParry.active);
    adsBtnEl.classList.toggle('cooling', !katanaParry.active && katanaParry.cooldownLeft > 0);
}

function updateKatanaAttack(delta) {
    if (katanaAttack.cooldownLeft > 0) katanaAttack.cooldownLeft = Math.max(0, katanaAttack.cooldownLeft - delta);
    if (katanaParry.cooldownLeft > 0) {
        katanaParry.cooldownLeft = Math.max(0, katanaParry.cooldownLeft - delta);
        if (katanaParry.cooldownLeft === 0) updateKatanaParryUI();
    }

    if (!isKatanaHeldNow() || pvp.isDown) {
        katanaAttack.swinging = false;
        katanaAttack.progress = 0;
        if (katanaParry.active) endKatanaParry();
        katanaParry.blend += (0 - katanaParry.blend) * smoothK(delta, KATANA_CONFIG.parryBlendSpeed);
        if (katanaParry.blend < 0.001) katanaParry.blend = 0;
        updateKatanaEdgeGlow(heldKatanaModel, katanaParry);
        return;
    }

    if (katanaParry.active) {
        katanaParry.t += delta;
        if (katanaParry.t >= KATANA_CONFIG.parryDuration) endKatanaParry();
    }
    const parryTarget = katanaParry.active ? 1 : 0;
    katanaParry.blend += (parryTarget - katanaParry.blend) * smoothK(delta, KATANA_CONFIG.parryBlendSpeed);
    if (Math.abs(parryTarget - katanaParry.blend) < 0.001) katanaParry.blend = parryTarget;
    updateKatanaEdgeGlow(heldKatanaModel, katanaParry);

    if (katanaAttack.swinging) {
        katanaAttack.t += delta;
        katanaAttack.progress = Math.min(1, katanaAttack.t / KATANA_CONFIG.swingDuration);

        if (katanaAttack.sweep) {
            meleeBasis(state.yaw, state.pitch);
            meleeSweepStep(
                katanaAttack.sweep,
                MELEE_SWEEP_CONFIG.katana,
                katanaAttack.stage,
                katanaAttack.progress,
                resolveKatanaSweepHit
            );
        }
        if (katanaAttack.progress >= 1) {
            katanaAttack.swinging = false;
            katanaAttack.progress = 0;
            katanaAttack.stage = (katanaAttack.stage + 1) % KATANA_CONFIG.stages;
            katanaAttack.comboIdleTime = 0;
        }
    } else if (katanaAttack.stage !== 0) {
        katanaAttack.comboIdleTime += delta;
        if (katanaAttack.comboIdleTime >= KATANA_CONFIG.comboResetTime) katanaAttack.stage = 0;
    }
}

function resolveKatanaSweepHit(hit) {
    crosshairKick = 9;
    {
        const st = hdState(player);
        st.hs = 0.045;
        chtKick(st, [0, 0, -0.45, 0.4, 0, 0]);
    }
    if (hit.kind === 'player') {
        applyKatanaDamageToRemotePlayer(hit.remoteId, hit.part, hit.distance);
    } else {
        applyDamageToDummy(hit.dummy, hit.part, 'katana', hit.distance);
    }
}

function resolveKatanaHit() {
    crosshairKick = 9;
    const target = findAimTarget(undefined, 'katana');
    if (!target || target.distance > KATANA_CONFIG.range) return;
    if (target.kind === 'player') {
        applyKatanaDamageToRemotePlayer(target.remoteId, target.part, target.distance);
    } else {
        applyDamageToDummy(target.dummy, target.part, 'katana', target.distance);
    }
}

function applyKatanaDamageToRemotePlayer(remoteId, part, distance) {
    const entry = remotePlayers[remoteId];
    if (!entry || entry.isDown) return;
    if (entry.remoteGameMode !== gameMode) return;
    if (isTeammate(remoteId)) return;

    const isHeadshot = part === 'head';
    const amount = Math.round(computeWeaponDamage('katana', part, distance));

    const hitMesh = isHeadshot ? entry.mesh.userData.head : entry.mesh.userData.torso;
    const worldPos = new THREE.Vector3();
    hitMesh.getWorldPosition(worldPos);
    spawnDamagePopup(worldPos, amount, isHeadshot, damagePopupStackKey('katana', remotePopupTargetKey(remoteId)));

    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(remoteId)).push();
    hitRef.set({ from: localPlayerId, part, weaponKind: 'katana', amount, ts: Date.now() });
}

const fistAttack = {
    stage: 0,
    punching: false,
    progress: 0,
    t: 0,
    cooldownLeft: 0,
    comboIdleTime: 0,
    sweep: null,
};

function isFistHeldNow() {
    return isHolding('fist');
}

function tryFistPunch() {
    if (fistAttack.punching || fistAttack.cooldownLeft > 0) return;
    if (equipAnim.state !== 'idle') return;
    fistAttack.punching = true;
    fistAttack.t = 0;
    fistAttack.progress = 0;
    fistAttack.sweep = meleeSweepNew();
    fistAttack.cooldownLeft = FIST_CONFIG.cooldown;
    fistAttack.comboIdleTime = 0;
    gunAudio.playFistWhoosh();
    broadcastFireEvent('fist', { stage: fistAttack.stage });
}

function updateFistAttack(delta) {
    if (fistAttack.cooldownLeft > 0) fistAttack.cooldownLeft = Math.max(0, fistAttack.cooldownLeft - delta);

    if (!isFistHeldNow() || pvp.isDown) {
        fistAttack.punching = false;
        fistAttack.progress = 0;
        return;
    }

    if (fistAttack.punching) {
        fistAttack.t += delta;
        fistAttack.progress = Math.min(1, fistAttack.t / FIST_CONFIG.swingDuration);

        if (fistAttack.sweep) {
            meleeBasis(state.yaw, state.pitch);
            meleeSweepStep(
                fistAttack.sweep,
                MELEE_SWEEP_CONFIG.fist,
                fistAttack.stage,
                fistAttack.progress,
                resolveFistSweepHit
            );
        }
        if (fistAttack.progress >= 1) {
            fistAttack.punching = false;
            fistAttack.progress = 0;
            fistAttack.stage = (fistAttack.stage + 1) % FIST_CONFIG.stages;
            fistAttack.comboIdleTime = 0;
        }
    } else if (fistAttack.stage !== 0) {
        fistAttack.comboIdleTime += delta;
        if (fistAttack.comboIdleTime >= FIST_CONFIG.comboResetTime) fistAttack.stage = 0;
    }
}

function makeFistInspectState() {
    return { isFistInspect: true, active: false, phaseIndex: 0, phase: 'idle', t: 0, progress: 0, dustSpawned: 0 };
}
const fistInspectAnim = Object.assign(makeFistInspectState(), {});

function getFistInspectStateFor(mesh) {
    if (mesh === player) return fistInspectAnim.active && isFistHeldNow() ? fistInspectAnim : null;
    const entry = findRemoteEntryByMesh(mesh);
    return entry && entry.fistInspect && entry.fistInspect.active && entry.weaponKey === 'fist'
        ? entry.fistInspect
        : null;
}

const _fistDustPos = new THREE.Vector3();
function spawnFistInspectDust(wristPivot) {
    if (!wristPivot) return;
    wristPivot.getWorldPosition(_fistDustPos);
    for (let i = 0; i < 3; i++) {
        const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6 + 0.15, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(0.4 + Math.random() * 0.5);
        const p = _fistDustPos.clone();
        p.x += (Math.random() - 0.5) * 0.08;
        p.y += (Math.random() - 0.5) * 0.08;
        p.z += (Math.random() - 0.5) * 0.08;
        fxSpawn('dust', p, dir, 0.55 + Math.random() * 0.35, 0.05 + Math.random() * 0.04, 0xcabfa8, {
            grow: 1.6,
            drag: 1.1,
            gravity: -0.15,
            fade: 1,
            opacity: 0.55,
        });
    }
}

function stepFistInspectDust(st, mesh) {
    if (st.phase !== 'r_brush' && st.phase !== 'l_brush') {
        st.dustSpawned = 0;
        return;
    }
    const wave = fistInspectBrushWave(st.progress);
    const cyclesPassed = Math.floor(st.progress * FIST_INSPECT_BRUSH_CYCLES * 2);
    if (cyclesPassed > st.dustSpawned) {
        st.dustSpawned = cyclesPassed;

        const idx = st.phase === 'r_brush' ? HAND_IDX_RIGHT : HAND_IDX_LEFT;
        const data = mesh.userData;
        if (data && data.armWrists) spawnFistInspectDust(data.armWrists[idx]);
    }
}
function advanceFistInspect(st, mesh, delta) {
    const phase = FIST_INSPECT_PHASES[st.phaseIndex];
    st.t += delta;
    const p = Math.min(1, st.t / phase.dur);
    st.progress = p;
    stepFistInspectDust(st, mesh);
    if (p >= 1) {
        st.phaseIndex++;
        st.t = 0;
        st.progress = 0;
        st.dustSpawned = 0;
        if (st.phaseIndex >= FIST_INSPECT_PHASES.length) return false;
        st.phase = FIST_INSPECT_PHASES[st.phaseIndex].name;
    }
    return true;
}
function beginFistInspectState(st) {
    st.active = true;
    st.phaseIndex = 0;
    st.phase = FIST_INSPECT_PHASES[0].name;
    st.t = 0;
    st.progress = 0;
    st.dustSpawned = 0;
}
function resetFistInspectState(st) {
    st.active = false;
    st.phase = 'idle';
    st.phaseIndex = 0;
    st.t = 0;
    st.progress = 0;
    st.dustSpawned = 0;
}

function startFistInspect() {
    beginFistInspectState(fistInspectAnim);
    broadcastFireEvent('fist', { ins: 1 });
}
function cancelFistInspect() {
    if (!fistInspectAnim.active) return;
    resetFistInspectState(fistInspectAnim);
}
function updateFistInspect(delta) {
    const st = fistInspectAnim;
    const held = isFistHeldNow();
    if (st.active) {
        if (
            !held ||
            pvp.isDown ||
            equipAnim.state !== 'idle' ||
            fistAttack.punching ||
            !state.onGround ||
            !!player.userData.walkMoving
        ) {
            cancelFistInspect();
        } else {
            if (!advanceFistInspect(st, player, delta)) {
                resetFistInspectState(st);
            }
            return;
        }
    }
    const busy =
        !held ||
        lbaNo() ||
        equipAnim.state !== 'idle' ||
        quickAction.active ||
        fistAttack.punching ||
        pvp.isDown ||
        duelFreezeMovement ||
        !state.onGround ||
        !!player.userData.walkMoving;
    if (!busy && inspTake()) startFistInspect();
}

function startRemoteFistInspect(entry) {
    if (entry.equipAnim && entry.equipAnim.state !== 'idle') return;
    const st = entry.fistInspect || (entry.fistInspect = makeFistInspectState());
    beginFistInspectState(st);
}
function cancelRemoteFistInspect(entry) {
    const st = entry.fistInspect;
    if (!st || !st.active) return;
    resetFistInspectState(st);
}
function updateRemoteFistInspect(entry, delta) {
    const st = entry.fistInspect;
    if (entry.weaponKey !== 'fist' || !entry.mesh) {
        st.active = false;
        st.phase = 'idle';
        return;
    }
    if (!advanceFistInspect(st, entry.mesh, delta)) {
        resetFistInspectState(st);
    }
}

function resolveFistSweepHit(hit) {
    crosshairKick = 7;
    {
        const st = hdState(player);
        st.hs = 0.03;
        chtKick(st, [0, 0, -0.9, 0, 0, 0]);
    }
    if (hit.kind === 'player') {
        applyFistDamageToRemotePlayer(hit.remoteId, hit.part, hit.distance);
    } else {
        applyDamageToDummy(hit.dummy, hit.part, 'fist', hit.distance);
    }
}

function applyFistDamageToRemotePlayer(remoteId, part, distance) {
    const entry = remotePlayers[remoteId];
    if (!entry || entry.isDown) return;
    if (entry.remoteGameMode !== gameMode) return;
    if (isTeammate(remoteId)) return;

    const amount = Math.round(computeWeaponDamage('fist', part, distance));

    const hitMesh = part === 'head' ? entry.mesh.userData.head : entry.mesh.userData.torso;
    const worldPos = new THREE.Vector3();
    hitMesh.getWorldPosition(worldPos);
    spawnDamagePopup(worldPos, amount, false, damagePopupStackKey('fist', remotePopupTargetKey(remoteId)));

    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(remoteId)).push();
    hitRef.set({ from: localPlayerId, part, weaponKind: 'fist', amount, ts: Date.now() });
}

function deflectBulletAt(b, takeOwnership) {
    b.vel.negate();
    b.deflected = true;
    if (takeOwnership) {
        b.isLocalOwner = true;
        b.ownerId = localPlayerId;
    } else {
        b.isLocalOwner = false;
    }
    spawnBulletImpact(b.pos.clone(), 0xbfe6ff);
    playBulletImpactSound(b.pos, false);
}

function collectParryCenters(out) {
    out.length = 0;
    if (katanaParry.active && isKatanaHeldNow() && !pvp.isDown) {
        out.push({
            pos: new THREE.Vector3(player.position.x, player.position.y + PLAYER_HEIGHT * 0.55, player.position.z),
            isSelf: true,
        });
    }
    for (const rid in remotePlayers) {
        const entry = remotePlayers[rid];
        if (!entry || !entry.parrying || entry.isDown) continue;
        if (entry.remoteGameMode !== gameMode) continue;
        const p = new THREE.Vector3();
        entry.mesh.userData.torso.getWorldPosition(p);
        out.push({ pos: p, isSelf: false, id: rid });
    }
}
const _parryCenters = [];

function updateKatanaParryDeflection() {
    collectParryCenters(_parryCenters);
    if (_parryCenters.length === 0) return;
    const rB = KATANA_CONFIG.parryBulletRadius,
        rP = KATANA_CONFIG.parryProjectileRadius;
    for (const b of bullets) {
        if (b.deflected) continue;
        for (const c of _parryCenters) {
            if (c.isSelf && b.isLocalOwner) continue;
            if (!c.isSelf && b.ownerId === c.id) continue;
            if (b.pos.distanceTo(c.pos) > rB) continue;
            deflectBulletAt(b, c.isSelf);
            kwGuard(c);
            break;
        }
    }
    for (const pr of projectiles) {
        if (pr.deflected) continue;
        if (pr.kind === 'warpstone' || pr.kind === 'satchel') continue;
        for (const c of _parryCenters) {
            if (c.isSelf && pr.isLocalOwner) continue;
            if (!c.isSelf && pr.ownerId === c.id) continue;
            if (pr.pos.distanceTo(c.pos) > rP) continue;
            deflectProjectileAt(pr, c);
            kwGuard(c);
            break;
        }
    }
}

const PARRY_STRAIGHT_PROJECTILES = ['rpg', 'exo', 'flare'];
function deflectProjectileAt(pr, c) {
    const sp = pr.vel.length();
    let aimed = false;
    if (PARRY_STRAIGHT_PROJECTILES.indexOf(pr.kind) >= 0) {
        const shooter =
            pr.ownerId === localPlayerId ? player : remotePlayers[pr.ownerId] && remotePlayers[pr.ownerId].mesh;
        if (shooter) {
            const to = new THREE.Vector3(
                shooter.position.x,
                shooter.position.y + PLAYER_HEIGHT * 0.6,
                shooter.position.z
            ).sub(pr.pos);
            if (to.lengthSq() > 0.01) {
                pr.vel.copy(to.normalize().multiplyScalar(Math.max(sp, 12)));
                aimed = true;
            }
        }
    }
    if (!aimed) {
        pr.vel.negate().multiplyScalar(0.75);
        pr.vel.y = Math.abs(pr.vel.y) * 0.5 + 2.0;
    }
    pr.deflected = true;
    if (pr.prevPos) pr.prevPos.copy(pr.pos);
    if (pr.kind === 'exo' && pr.originPos) pr.originPos.copy(pr.pos);
    if (c.isSelf) {
        pr.isLocalOwner = true;
        pr.ownerId = localPlayerId;
    } else pr.isLocalOwner = false;
    spawnBulletImpact(pr.pos.clone(), 0xbfe6ff);
    playBulletImpactSound(pr.pos, false);
}

function updateSickleAttack(delta) {
    if (sickleAttack.cooldownLeft > 0) sickleAttack.cooldownLeft = Math.max(0, sickleAttack.cooldownLeft - delta);
    if (sickleAttack.dashHitCooldownLeft > 0)
        sickleAttack.dashHitCooldownLeft = Math.max(0, sickleAttack.dashHitCooldownLeft - delta);
    if (sickleAttack.dashCooldownLeft > 0) {
        sickleAttack.dashCooldownLeft = Math.max(0, sickleAttack.dashCooldownLeft - delta);
        if (sickleAttack.dashCooldownLeft === 0) updateSickleDashUI();
    }

    if (!isHolding('sickle') || pvp.isDown) {
        sickleAttack.swinging = false;
        sickleAttack.progress = 0;
        if (sickleAttack.dashing) stopSickleDash();
        sickleAttack.dsw = -1;
        return;
    }
    stepSickleDsw(sickleAttack, delta);

    if (sickleAttack.swinging) {
        sickleAttack.t += delta;
        sickleAttack.progress = Math.min(1, sickleAttack.t / SICKLE_CONFIG.swingDuration);

        if (sickleAttack.sweep) {
            meleeBasis(state.yaw, state.pitch);
            meleeSweepStep(
                sickleAttack.sweep,
                MELEE_SWEEP_CONFIG.sickle,
                sickleAttack.stage,
                sickleAttack.progress,
                resolveSickleSweepHit
            );
        }
        if (sickleAttack.progress >= 1) {
            sickleAttack.swinging = false;
            sickleAttack.progress = 0;
            sickleAttack.stage = (sickleAttack.stage + 1) % 3;
            sickleAttack.comboIdleTime = 0;
        }
    } else if (sickleAttack.stage !== 0) {
        sickleAttack.comboIdleTime += delta;
        if (sickleAttack.comboIdleTime >= SICKLE_CONFIG.comboResetTime) sickleAttack.stage = 0;
    }

    if (sickleAttack.dashing) {
        sickleAttack.dashT += delta;
        const yaw = sickleAttack.dashYaw;

        const pitch = sickleAttack.dashHitGround ? 0 : sickleAttack.dashPitch;
        const horizRatio = Math.cos(pitch);
        const vertRatio = Math.sin(pitch);

        let want = Math.min(SICKLE_CONFIG.dashSpeed * delta, sickleAttack.dashDistLeft);

        while (want > 0.0001) {
            const stepLen = Math.min(want, SICKLE_CONFIG.dashStepMax);
            const hStep = stepLen * horizRatio;
            const before = player.position.x,
                beforeZ = player.position.z;
            tryMove(Math.sin(yaw) * hStep, Math.cos(yaw) * hStep);

            const ny = player.position.y + stepLen * vertRatio;
            const gy = groundHeightAt(player.position.x, player.position.z, ny);
            if (ny <= gy) {
                player.position.y = gy;
                if (vertRatio < 0) sickleAttack.dashHitGround = true;
            } else {
                player.position.y = ny;
            }
            const movedH = Math.hypot(player.position.x - before, player.position.z - beforeZ);
            sickleAttack.dashDistLeft = Math.max(0, sickleAttack.dashDistLeft - stepLen);
            want -= stepLen;

            if (Math.abs(horizRatio) > 0.15 && movedH < hStep * 0.5) break;
        }
        if (sickleAttack.dashHitCooldownLeft <= 0) {
            const hit = resolveSickleDashHit();
            if (hit) sickleAttack.dashHitCooldownLeft = SICKLE_CONFIG.dashHitCooldown;
        }

        if (sickleAttack.dashDistLeft <= 0 || sickleAttack.dashT >= SICKLE_CONFIG.dashMaxTime) stopSickleDash();
    }
}

function resolveSickleSweepHit(hit) {
    crosshairKick = 8;
    if (hit.kind === 'player') {
        applySickleDamageToRemotePlayer(hit.remoteId, hit.part, hit.distance);
    } else {
        applyDamageToDummy(hit.dummy, hit.part, sickleKeyNow(), hit.distance);
    }
}

function resolveSickleHit(stage) {
    crosshairKick = 8;
    const target = findAimTarget(undefined, 'sickle');
    if (!target || target.distance > SICKLE_CONFIG.range) return;
    if (target.kind === 'player') {
        applySickleDamageToRemotePlayer(target.remoteId, target.part, target.distance);
    } else {
        applyDamageToDummy(target.dummy, target.part, sickleKeyNow(), target.distance);
    }
}

const SICKLE_DASH_SWEEP_HALF = 0.55;
const _sickleDashKeys = [
    { p: 0, th: 0, tilt: 0 },
    { p: 1, th: 0, tilt: 0 },
];
function resolveSickleDashHit() {
    meleeBasis(state.yaw, state.pitch);
    const cfg = MELEE_SWEEP_CONFIG.sickle;
    let found = null;

    for (const th of [SICKLE_DASH_SWEEP_HALF, 0, -SICKLE_DASH_SWEEP_HALF]) {
        meleeBladeDir(th, 0);
        meleePivot(state.yaw, state.pitch, cfg, _mPivot);
        const a = _mPivot.clone().addScaledVector(_mDir, cfg.base);
        const b = _mPivot.clone().addScaledVector(_mDir, cfg.reach);
        const hit = meleeSegmentTarget(a, b);
        if (hit) {
            found = hit;
            break;
        }
    }
    if (!found) return false;
    crosshairKick = 8;
    if (found.kind === 'player') {
        applySickleDamageToRemotePlayer(found.remoteId, found.part, found.distance);
    } else {
        applyDamageToDummy(found.dummy, found.part, sickleKeyNow(), found.distance);
    }
    return true;
}

function applySickleDamageToRemotePlayer(remoteId, part, distance) {
    const entry = remotePlayers[remoteId];
    if (!entry || entry.isDown) return;
    if (entry.remoteGameMode !== gameMode) return;
    if (isTeammate(remoteId)) return;

    const isHeadshot = part === 'head';
    const amount = Math.round(computeWeaponDamage('sickle', part, distance));

    const hitMesh = isHeadshot ? entry.mesh.userData.head : entry.mesh.userData.torso;
    const worldPos = new THREE.Vector3();
    hitMesh.getWorldPosition(worldPos);
    spawnDamagePopup(worldPos, amount, isHeadshot, damagePopupStackKey(sickleKeyNow(), remotePopupTargetKey(remoteId)));

    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(remoteId)).push();
    hitRef.set({ from: localPlayerId, part, weaponKind: sickleKeyNow(), amount, ts: Date.now() });
}

const SHIELD_BLOCKABLE_WEAPONS = [
    'glock',
    'sniper',
    'shotgun',
    'ar',
    'burst',
    'dmr',
    'flaregun',
    'revolver',
    'wildcat',
    'crossbow',
    'uzi',
    'epistol',
    'dagger',
    'gunbladeShot',
    'exogun',
    'erifle',
];
function isShieldBlockableWeapon(kind) {
    return SHIELD_BLOCKABLE_WEAPONS.indexOf(kind) >= 0;
}

function incomingAngleFromFront(sourcePos) {
    if (!sourcePos) return null;
    const dx = sourcePos.x - player.position.x;
    const dz = sourcePos.z - player.position.z;
    if (Math.hypot(dx, dz) < 0.01) return null;

    const fx = Math.sin(state.yaw),
        fz = Math.cos(state.yaw);
    const len = Math.hypot(dx, dz);
    const dot = (dx / len) * fx + (dz / len) * fz;
    return Math.acos(Math.max(-1, Math.min(1, dot)));
}

function shieldAbsorbDamage(amount, weaponKind, sourcePos) {
    if (amount <= 0) return amount;
    if (!hasShieldEquipped() || shieldState.broken) return amount;
    if (!isShieldBlockableWeapon(weaponKind)) return amount;
    const ang = incomingAngleFromFront(sourcePos);
    if (ang === null) return amount;

    let guards = false;
    if (isShieldGuardingFront() && ang <= SHIELD_CONFIG.blockHalfAngle) guards = true;
    else if (isShieldGuardingBack() && Math.PI - ang <= SHIELD_CONFIG.backHalfAngle) guards = true;
    if (!guards) return amount;

    const absorbed = Math.min(amount, shieldState.durability);
    shieldState.durability = Math.max(0, shieldState.durability - absorbed);
    shieldState.lastBlockFlash = 0.18;
    playShieldBlockSound();
    if (isShieldGuardingFront()) shdGuardKick(absorbed);
    if (shieldState.durability <= 0 && !shieldState.broken) {
        shieldState.broken = true;
        playShieldBreakSound();
    }
    updateShieldUI();
    return amount - absorbed;
}
