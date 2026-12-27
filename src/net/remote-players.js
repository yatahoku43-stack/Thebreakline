function spawnRemotePlayer(id, data) {
    if (remotePlayers[id]) return;
    const colorIndex = Object.keys(remotePlayers).length % REMOTE_PLAYER_COLORS.length;
    const mesh = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, REMOTE_PLAYER_COLORS[colorIndex]);
    mesh.position.set(data.x || 0, data.y || 0, data.z || 0);
    mesh.rotation.y = data.yaw || 0;

    const meta = remoteMeta[id] || {};

    mesh.visible = (meta.gameMode || 'lobby') === gameMode;
    setModelAdminBadge(mesh, metaBadge(meta));
    applySkinToModel(mesh, meta.sk | 0);
    scene.add(mesh);

    const headMesh = mesh.userData.head;
    const torsoMesh = mesh.userData.torso;
    headMesh.userData.hitPart = 'head';
    headMesh.userData.remoteId = id;
    torsoMesh.userData.hitPart = 'body';
    torsoMesh.userData.remoteId = id;
    const hitMeshes = [headMesh, torsoMesh];
    remoteHitMeshes.push(headMesh, torsoMesh);

    const entry = {
        mesh,
        hitMeshes,
        isDown: !!((data.s | 0) & NET_FLAG_DOWN),
        name: meta.name || 'Player-' + id.slice(2, 6),
        remoteGameMode: meta.gameMode || 'lobby',
        targetPos: new THREE.Vector3(data.x || 0, data.y || 0, data.z || 0),
        targetYaw: data.yaw || 0,
        weaponKey: null,
        weaponModel: null,
        prevPos: new THREE.Vector3(data.x || 0, data.y || 0, data.z || 0),
        snapFrom: new THREE.Vector3(data.x || 0, data.y || 0, data.z || 0),
        snapFromYaw: data.yaw || 0,
        snapT: 1,
        snapDuration: 0,
        snapLastRecvMs: 0,

        lastTsReceivedAt: Date.now(),

        localState: {
            onGround: true,
            velocityY: 0,
            justLanded: false,
            sliding: false,
            moveForward: 0,
            moveRight: 0,
            isRunning: false,
            runHoldTime: 0,
            crouching: false,
            sitting: false,
        },

        ...createRemoteWeaponStates(),
    };
    entry.glintSprite.visible = false;
    scene.add(entry.glintSprite);

    entry.nametag = createNametagSprite(entry.name);
    entry.nametag.position.set(0, DEFAULT_PLAYER_MODEL_CONFIG.bodyHeight + NAMETAG_HEIGHT_OFFSET, 0);
    entry.nametag.visible = false;
    mesh.add(entry.nametag);

    entry.aimAssistOn = !!meta.aimAssistOn;
    entry.aimAssistIcon = createAimAssistIconSprite();
    entry.aimAssistIcon.position.set(0, DEFAULT_PLAYER_MODEL_CONFIG.bodyHeight + NAMETAG_HEIGHT_OFFSET + 0.22, 0);
    entry.aimAssistIcon.visible = false;
    mesh.add(entry.aimAssistIcon);
    remotePlayers[id] = entry;
    mesh.userData.remoteEntry = entry;
    applyRemoteWeapon(entry, decodeWeaponKey(data.w));
    updateRemotePlayerTarget(id, data);
}

function updateRemotePlayerTarget(id, data) {
    const entry = remotePlayers[id];
    if (!entry) return;
    if (rankNow.on) rankSeePos(id, +data.x || 0, +data.z || 0);
    const nowMs = performance.now();
    const gap = entry.snapLastRecvMs ? Math.min(0.5, Math.max(0.02, (nowMs - entry.snapLastRecvMs) / 1000)) : 0.05;
    entry.snapLastRecvMs = nowMs;

    entry.snapDuration = entry.snapDuration ? entry.snapDuration * 0.7 + gap * 0.3 : gap;
    if (entry.snapFrom) entry.snapFrom.copy(entry.mesh.position);
    entry.snapFromYaw = entry.mesh.rotation.y;
    entry.snapT = 0;
    // 補間バッファ: 届いた位置を時刻つきで貯めて、少し過去(netDelay)の位置を表示する。
    // 届く間隔のゆらぎ(ジッタ)をこの遅れで吸収するので、パケットが1個遅れてもカクつかず、先読みの行き過ぎで戻されることも減る
    {
        const buf = entry.netBuf || (entry.netBuf = []);
        const sx = data.x || 0,
            sy = data.y || 0,
            sz = data.z || 0;
        const lastS = buf[buf.length - 1];
        if (lastS) {
            const ddx = sx - lastS.x,
                ddz = sz - lastS.z;
            if (ddx * ddx + ddz * ddz > NET_WARP_DIST * NET_WARP_DIST || Math.abs(sy - lastS.y) > NET_WARP_DIST)
                buf.length = 0; // 大きな飛び(リスポーンなど)は間を補間せず、その場へ移す
        }
        // 通常の間隔だけでゆらぎを測る(止まっている時の長い心拍の間隔は入れない)
        if (gap < (gameMode === 'lobby' ? 0.42 : 0.12)) {
            entry.netGap = entry.netGap ? entry.netGap * 0.9 + gap * 0.1 : gap;
            entry.netJit = (entry.netJit || 0) * 0.9 + Math.abs(gap - entry.netGap) * 0.1;
        }
        buf.push({ t: nowMs, x: sx, y: sy, z: sz, yaw: data.yaw || 0 });
        if (buf.length > 24) buf.shift();
    }
    // 予測用(xzのみ)
    if (p2pSession && gameMode === 'duelArena') {
        if (!entry.netVel) entry.netVel = new THREE.Vector3();
        const g = Math.max(0.016, gap);
        entry.netVel.set(((data.x || 0) - entry.targetPos.x) / g, 0, ((data.z || 0) - entry.targetPos.z) / g);
        if (entry.netVel.lengthSq() > 30 * 30) entry.netVel.set(0, 0, 0);
        entry.netOver = 0;
    }
    entry.targetPos.set(data.x || 0, data.y || 0, data.z || 0);
    entry.targetYaw = data.yaw || 0;
    entry.netPitch = Math.max(-1.6, Math.min(1.6, +data.p || 0));

    const s = data.s | 0;
    entry.localState.onGround = !!(s & NET_FLAG_ON_GROUND);
    entry.localState.sliding = !!(s & NET_FLAG_SLIDING);
    entry.localState.isRunning = !!(s & NET_FLAG_RUNNING);
    entry.localState.crouching = !!(s & NET_FLAG_CROUCHING);
    entry.localState.sitting = !!(s & NET_FLAG_SITTING);
    entry.localState.moveForward = decodeMoveAxis(s >> NET_MOVE_SHIFT_F);
    entry.localState.moveRight = decodeMoveAxis(s >> NET_MOVE_SHIFT_R);
    const wasDown = entry.isDown;
    entry.isDown = !!(s & NET_FLAG_DOWN);

    if (!wasDown && entry.isDown && entry.remoteGameMode === gameMode) {
        const colorHex = entry.mesh.userData.bodyColorHex;
        const finCode = decodeFinisherBits(s);
        if (entry.tvData) spawnTvCorpse(entry, colorHex);
        else {
            const byMeK = performance.now() - (myHitAt[id] || -1e9) < 1500,
                nC = corpses.length;
            spawnCorpse(
                entry.mesh.position.x,
                entry.mesh.position.y,
                entry.mesh.position.z,
                entry.mesh.rotation.y,
                colorHex,
                finCode,
                byMeK,
                finCode ? finShooterGuess(entry.mesh.position.x, entry.mesh.position.z, byMeK, id) : null
            );
            crpTag(nC, id);
        }

        if (entry.frozen) {
            if (finCode !== 1 && !entry.tvData)
                iceKillShatter(entry.mesh.position, performance.now() - (myHitAt[id] || -1e9) < 1500);
            entry.frozen = false;
            if (entry.iceShell) entry.iceShell.visible = false;
        }
    }

    if (wasDown && !entry.isDown && typeof data.x === 'number')
        entry.snapTo = new THREE.Vector3(data.x, data.y || 0, data.z);
    entry.adsActive = !!(s & NET_FLAG_ADS);

    const wasParrying = entry.parrying;
    entry.parrying = !!(s & NET_FLAG_PARRY);

    entry.shieldOnBack = !!(s & NET_FLAG_SHIELD_BACK);
    entry.epistolFiring = !!(s & NET_FLAG_EPISTOL_FIRING);
    if (entry.epistolFiring && entry.localState && entry.localState.isRunning)
        entry.localState.runHoldTime = Math.min(entry.localState.runHoldTime, RUN_POSE_DELAY - RUN_CARRY_FIRE_HOLD);
    entry.chainsawRev = !!(s & NET_FLAG_CHAINSAW_REV);
    entry.adminInvis = !!(s & NET_FLAG_ADMIN_INVIS);
    entry.spawnProt = !!(s & NET_FLAG_SPAWN_PROT);
    const wasFrozen = entry.frozen;
    entry.frozen = !!(s & NET_FLAG_FROZEN);
    if (
        wasFrozen !== undefined &&
        !!wasFrozen !== entry.frozen &&
        !entry.isDown &&
        !entry.tvData &&
        entry.remoteGameMode === gameMode &&
        entry.mesh
    )
        playSfx(entry.frozen ? 'frozen' : 'unfrozen', { pos: entry.mesh.position });
    entry.reactKind = (s >> NET_REACT_SHIFT) & 3;
    entry.act = data.a | 0;
    const lanceSpinNow = !!(s & NET_FLAG_LANCE_SPIN);
    if (lanceSpinNow && !entry.lanceSpin) entry.lanceSpinSince = performance.now();
    entry.lanceSpin = lanceSpinNow;
    if (entry.katanaParry) entry.katanaParry.active = entry.parrying;
    if (!wasParrying && entry.parrying && entry.katanaParry) entry.katanaParry.t = 0;

    entry.lastTsReceivedAt = Date.now();

    const incomingWeaponKey = decodeWeaponKey(data.w);
    if (incomingWeaponKey !== entry.weaponKey) {
        applyRemoteWeapon(entry, incomingWeaponKey);
    }
}

function applyRemoteWeapon(entry, weaponKey) {
    const data = entry.mesh.userData;

    if (entry.weaponModel) {
        if (entry.weaponModel.parent) entry.weaponModel.parent.remove(entry.weaponModel);
        gfxRetire(entry.weaponModel);
        entry.weaponModel = null;
    }

    if (entry.reloadAnim.active) {
        entry.reloadAnim.active = false;
        entry.reloadAnim.phase = 'idle';
        entry.reloadAnim.releaseClicked = false;
        entry.reloadAnim.seatClicked = false;
        entry.reloadGunTilt = 0;
    }

    if (entry.boltAnim.active) {
        entry.boltAnim.active = false;
        entry.boltAnim.progress = 0;
    }

    entry.knifeSwing.active = false;
    entry.knifeSwing.progress = 0;

    if (entry.fistAttack) {
        entry.fistAttack.punching = false;
        entry.fistAttack.progress = 0;
        entry.fistAttack.stage = 0;
    }
    entry.throwAnim.active = false;
    entry.throwAnim.progress = 0;
    if (entry.daggerAnim) resetDaggerAnim(entry.daggerAnim);
    if (entry.gunbladeAnim) resetGunbladeAnim(entry.gunbladeAnim);

    if (entry.shotgunAction && entry.shotgunAction.active) finishShotgunAction(entry.shotgunAction, null);

    if (entry.revolverReload && entry.revolverReload.active) {
        entry.revolverReload.active = false;
        entry.revolverReload.phase = 'idle';
        entry.reloadGunTilt = 0;
        if (entry.mesh) setRevolverHandClipVisible(entry.mesh, false);
    }
    if (entry.glockInspect && entry.glockInspect.active) {
        entry.glockInspect.active = false;
        entry.glockInspect.phase = 'idle';
        entry.reloadGunTilt = 0;
    }
    if (entry.warhornInspect && entry.warhornInspect.active)
        resetWarHornInspectState(entry.warhornInspect, entry.mesh, entry.weaponModel);
    if (entry.medkitAction && entry.medkitAction.active) finishMedkitAction(entry.medkitAction, entry.mesh);
    if (entry.briefcaseAction && entry.briefcaseAction.active) finishMedkitAction(entry.briefcaseAction, entry.mesh);
    if (entry.grapple) endRemoteGrapple(entry);
    if (entry.crossbowReload) {
        entry.crossbowReload.active = false;
        removeCrossbowHandBolt(entry.crossbowReload);
    }
    if (entry.glReload) {
        entry.glReload.active = false;
        cleanupGlReloadProps(entry.glReload);
    }
    if (entry.uziReload) {
        entry.uziReload.active = false;
        removeUziHandMag(entry.uziReload);
    }
    if (entry.exoReload) entry.exoReload.t = -1;
    if (entry.orbSwing) entry.orbSwing.t = -1;
    if (entry.trowelAnim) entry.trowelAnim.active = false;
    if (entry.revolverInspect && entry.revolverInspect.active) {
        entry.revolverInspect.active = false;
        entry.revolverInspect.phase = 'idle';
        entry.reloadGunTilt = 0;
    }
    if (entry.wildcatReload && entry.wildcatReload.active) {
        entry.wildcatReload.active = false;
        entry.wildcatReload.phase = 'idle';
        entry.reloadGunTilt = 0;
    }
    if (entry.flareReload && entry.flareReload.active) {
        entry.flareReload.active = false;
        entry.flareReload.phase = 'idle';
        entry.flareReload.newShell = null;
        setFlareHandShellVisible(entry.mesh, entry, false);
        entry.reloadGunTilt = 0;
    }

    if (entry.satchelDetonateAnim && entry.satchelDetonateAnim.active) {
        entry.satchelDetonateAnim.active = false;
        entry.satchelDetonateAnim.progress = 0;
        setSatchelDetonatorVisible(entry.mesh, false, entry);
    }
    if (entry.satchelInspect && entry.satchelInspect.active)
        resetSatchelInspectState(entry.satchelInspect, entry.mesh, entry);
    if (entry.spareMagModel && entry.spareMagModel.parent) entry.spareMagModel.parent.remove(entry.spareMagModel);
    if (entry.rifleSpareMagModel && entry.rifleSpareMagModel.parent)
        entry.rifleSpareMagModel.parent.remove(entry.rifleSpareMagModel);
    if (entry.arSpareMagModel && entry.arSpareMagModel.parent)
        entry.arSpareMagModel.parent.remove(entry.arSpareMagModel);
    if (entry.burstSpareMagModel && entry.burstSpareMagModel.parent)
        entry.burstSpareMagModel.parent.remove(entry.burstSpareMagModel);
    if (entry.dmrSpareMagModel && entry.dmrSpareMagModel.parent)
        entry.dmrSpareMagModel.parent.remove(entry.dmrSpareMagModel);

    if (entry.knifeTossState && entry.knifeTossState.airborne) {
        entry.knifeTossState.airborne = false;
        if (entry.weaponModel && entry.weaponModel.parent === scene) scene.remove(entry.weaponModel);
    }
    if (entry.equipAnim) {
        entry.equipAnim.state = 'idle';
        entry.equipAnim.blend = 1;
        entry.equipAnim.knifeToss = false;
        entry.equipAnim.sickleSpin = false;
        entry.equipAnim.flareSpin = false;
        entry.equipAnim.flareSpinSound = false;
    }
    entry.weaponKey = weaponKey || null;
    if (!weaponKey || !WEAPON_REGISTRY[weaponKey]) {
        data.heldGun = null;
        data.isAiming = false;
        return;
    }
    const model = createRemoteWeaponModel(weaponKey);
    if (!model) return;
    const handAttach = data.gunAttachPoints[weaponHandIndex(model)];
    handAttach.add(model);
    data.heldGun = model;
    data.isAiming = true;
    entry.weaponModel = model;

    const anim = entry.equipAnim;
    anim.state = 'draw';
    anim.t = 0;
    anim.blend = 0;
    anim.drawDuration = EQUIP_DRAW_DURATION_BY_ITEM[weaponKey] ?? EQUIP_DRAW_DURATION_DEFAULT;
    anim.knifeToss = weaponKey === 'knife';
    anim.sickleSpin = false;
    anim.flareSpin = weaponKey === 'flaregun';
    anim.flareSpinSound = false;

    const wcfg = WEAPON_REGISTRY[weaponKey];
    snapToAimPose(model, wcfg.drawPoseConfig, handAttach, wcfg.armStretch, entry.mesh);
}

const REMOTE_WEAPON_STATE_FACTORIES = {
    common: () => ({
        equipAnim: createEquipAnimState(),
        throwAnim: { active: false, progress: 0, t: 0 },
        reloadAnim: {
            active: false,
            phase: 'idle',
            t: 0,
            progress: 0,
            isRifle: false,
            isAR: false,
            chamberWasLive: false,
        },
        reloadGunTilt: 0,
        spareMagModel: null,
        rifleSpareMagModel: null,
    }),

    sniper: () => ({
        boltAnim: { active: false, progress: 0 },
        adsActive: false,
        glintSprite: createScopeGlintSprite(),
        glintTime: 0,
    }),

    shotgun: () => ({ shotgunAction: makeShotgunActionState() }),

    rpg: () => ({ rpgReload: { active: false, t: 0, inserted: false, spare: null } }),

    launcher: () => ({ glReload: { active: false, t: 0 } }),
    flaregun: () => ({
        flareReload: {
            active: false,
            phaseIndex: 0,
            phase: 'idle',
            t: 0,
            progress: 0,
            ejected: false,
            newShell: null,
            ammoApplied: false,
        },
    }),

    revolver: () => ({
        revolverReload: {
            active: false,
            phases: null,
            phaseIndex: 0,
            phase: 'idle',
            t: 0,
            progress: 0,
            wasEmpty: false,
            ejected: false,
            clipApplied: false,
        },
    }),

    uzi: () => ({ uziReload: { active: false, t: 0, handMag: null } }),
    wildcat: () => ({
        wildcatReload: {
            active: false,
            phases: null,
            phaseIndex: 0,
            phase: 'idle',
            t: 0,
            progress: 0,
            isFlip: true,
            dropped: false,
        },
    }),

    knife: () => ({
        knifeSwing: { active: false, progress: 0, t: 0 },
        knifeThrust: { active: false, progress: 0, t: 0 },
        knifeTossState: createKnifeTossState(),
    }),

    sickle: () => ({ sickleAttack: { stage: 0, swinging: false, progress: 0, t: 0, dashing: false, dashT: 0 } }),

    katana: () => ({
        katanaAttack: { stage: 0, swinging: false, progress: 0, t: 0 },
        katanaParry: { active: false, t: 0, blend: 0 },
        parrying: false,
    }),

    fist: () => ({ fistAttack: { stage: 0, punching: false, progress: 0, t: 0 } }),

    dagger: () => ({ daggerAnim: newDaggerAnim() }),

    gunblade: () => ({ gunbladeAnim: newGunbladeAnim() }),

    exogun: () => ({ exoReload: { t: -1 } }),

    orbital: () => ({ orbSwing: { t: -1 }, orbGone: 0 }),
    trowel: () => ({ trowelAnim: createTrowelAnim() }),

    shield: () => ({
        shieldBash: { bashing: false, bashProgress: 0, bashT: 0 },
        shieldOnBack: false,
    }),

    satchel: () => ({
        satchelDetonateAnim: { active: false, progress: 0, t: 0 },
        satchelInspect: makeSatchelInspectState(),
    }),

    warhorn: () => ({ warhornBlow: { blowing: false, progress: 0, t: 0 }, warhornInspect: makeWarHornInspectState() }),

    medkit: () => ({ medkitAction: makeMedkitActionState() }),
    briefcase: () => ({ briefcaseAction: makeMedkitActionState() }),
    grappler: () => ({ grapple: makeRemoteGrappleState() }),
};
function createRemoteWeaponStates() {
    const out = {};
    for (const k in REMOTE_WEAPON_STATE_FACTORIES) Object.assign(out, REMOTE_WEAPON_STATE_FACTORIES[k]());
    return out;
}

let bulkDespawning = false;
function despawnAllRemotePlayers() {
    bulkDespawning = true;
    try {
        for (const id in remotePlayers) {
            despawnRemotePlayer(id);
        }
    } finally {
        bulkDespawning = false;
    }
}

function despawnRemotePlayer(id) {
    const entry = remotePlayers[id];
    if (!entry) return;
    if (entry.chainsawEngine) {
        entry.chainsawEngine.stop();
        entry.chainsawEngine = null;
    }
    removeRemoteLanceOf(id);
    chtDispose(entry.mesh);

    if (!bulkDespawning && duel.active && duel.teams[id] && duel.phase !== 'matchEnd' && duel.roomId) {
        handleDuelParticipantLeft(id);
    }
    if (entry.grapple) endRemoteGrapple(entry);
    if (entry.crossbowReload) removeCrossbowHandBolt(entry.crossbowReload);
    if (entry.glReload) cleanupGlReloadProps(entry.glReload);
    if (entry.uziReload) removeUziHandMag(entry.uziReload);
    if (entry.weaponModel) {
        entry.mesh.userData.gunAttachPoints[weaponHandIndex(entry.weaponModel)].remove(entry.weaponModel);
    }

    if (entry.spareMagModel && entry.spareMagModel.parent) entry.spareMagModel.parent.remove(entry.spareMagModel);
    if (entry.rifleSpareMagModel && entry.rifleSpareMagModel.parent)
        entry.rifleSpareMagModel.parent.remove(entry.rifleSpareMagModel);
    if (entry.arSpareMagModel && entry.arSpareMagModel.parent)
        entry.arSpareMagModel.parent.remove(entry.arSpareMagModel);
    if (entry.burstSpareMagModel && entry.burstSpareMagModel.parent)
        entry.burstSpareMagModel.parent.remove(entry.burstSpareMagModel);
    if (entry.dmrSpareMagModel && entry.dmrSpareMagModel.parent)
        entry.dmrSpareMagModel.parent.remove(entry.dmrSpareMagModel);

    if (entry.satchelDetonatorModel && entry.satchelDetonatorModel.parent)
        entry.satchelDetonatorModel.parent.remove(entry.satchelDetonatorModel);

    if (entry.glintSprite) scene.remove(entry.glintSprite);

    sayClear(entry.say);
    if (entry.nametag) {
        if (entry.nametag.parent) entry.nametag.parent.remove(entry.nametag);
        entry.nametag.material.dispose();
        entry.nametag = null;
    }
    if (entry.qmIcon) {
        if (entry.qmIcon.parent) entry.qmIcon.parent.remove(entry.qmIcon);
        entry.qmIcon.material.dispose();
        entry.qmIcon = null;
    }

    if (entry.aimAssistIcon) {
        if (entry.aimAssistIcon.parent) entry.aimAssistIcon.parent.remove(entry.aimAssistIcon);
        entry.aimAssistIcon.material.dispose();
        entry.aimAssistIcon = null;
    }

    for (const hitMesh of entry.hitMeshes) {
        const idx = remoteHitMeshes.indexOf(hitMesh);
        if (idx >= 0) remoteHitMeshes.splice(idx, 1);
    }
    scene.remove(entry.mesh);
    gfxRetire(
        entry.mesh,
        entry.weaponModel,
        entry.satchelDetonatorModel,
        entry.spareMagModel,
        entry.rifleSpareMagModel,
        entry.arSpareMagModel,
        entry.burstSpareMagModel,
        entry.dmrSpareMagModel
    );
    if (entry.mesh) entry.mesh.userData.remoteEntry = null;
    delete remotePlayers[id];
}

const REMOTE_POS_LERP_SPEED = 12;

let liveDuelRegistration = null;
function registerLiveDuel(roomId, mode) {
    unregisterLiveDuel();
    if (!fbDb) return;
    try {
        const ref = fbDb.ref('rooms/' + MAIN_LOBBY_ID + '/liveDuels/' + roomId);
        const stamp = () => {
            ref.set({
                mode,
                hostId: localPlayerId,
                u: fbAuthUid || null,
                ts: firebase.database.ServerValue.TIMESTAMP,
            }).catch(() => {});
            ref.onDisconnect().remove();
        };
        stamp();
        const timer = setInterval(stamp, LIVE_DUEL_HEARTBEAT_MS);
        liveDuelRegistration = { roomId, ref, timer };
    } catch (err) {
        console.warn('liveDuels登録に失敗', err);
    }
}
function unregisterLiveDuel() {
    const r = liveDuelRegistration;
    if (!r) return;
    clearInterval(r.timer);
    try {
        r.ref.remove();
    } catch (err) {}
    liveDuelRegistration = null;
}
