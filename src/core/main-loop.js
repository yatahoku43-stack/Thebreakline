const clock = new THREE.Clock();

let animateErrorCount = 0;
let fpsCapAt = 0;
function animate() {
    requestAnimationFrame(animate);
    if (cfg.fps !== '0') {
        const now = performance.now(),
            gap = 1000 / +cfg.fps;
        if (now - fpsCapAt < gap - 2) return;
        fpsCapAt = now - fpsCapAt > gap * 3 ? now : fpsCapAt + gap;
    } // フレームレートの上限
    try {
        animateFrame();
    } catch (err) {
        if (animateErrorCount < 5) {
            animateErrorCount++;
            console.error('[animate] フレーム処理中に例外(描画は続行)', err);
        }
        try {
            renderer.render(scene, camera);
        } catch (e2) {}
    }
}
const _camTmp = {
    eye: new THREE.Vector3(),
    a: new THREE.Vector3(),
    b: new THREE.Vector3(),
    c: new THREE.Vector3(),
    d: new THREE.Vector3(),
};

function animateFrame() {
    const delta = Math.min(0.05, clock.getDelta());

    {
        let f = 0,
            r = 0;
        if (!isGameplayKeyBlocked()) {
            if (keys['w']) f += 1;
            if (keys['s']) f -= 1;
            if (keys['d']) r += 1;
            if (keys['a']) r -= 1;
        }
        const kbActive = f !== 0 || r !== 0;
        if (pvp.isDown || duelFreezeMovement) {
            state.moveForward = 0;
            state.moveRight = 0;
        } else if (!isMobileDevice() || kbActive) {
            state.moveForward = f;
            state.moveRight = r;
        } else if (joystickTouchId === null) {
            state.moveForward = 0;
            state.moveRight = 0;
        }
        keyboardMoveWasActive = kbActive;

        if (!isGameplayKeyBlocked()) {
            blSoftEdge(delta);
            const lx = (keys['arrowright'] ? 1 : 0) - (keys['arrowleft'] ? 1 : 0);
            const ly = (keys['arrowup'] ? 1 : 0) - (keys['arrowdown'] ? 1 : 0);
            if (lx || ly) {
                state.yaw -= lx * KEY_LOOK_YAW_SPEED * delta;
                state.pitch += ly * KEY_LOOK_PITCH_SPEED * delta;
                state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch));
            }
        }
    }

    if (pvp.isDown || duelFreezeMovement) {
        state.moveForward = 0;
        state.moveRight = 0;
    }

    updateElevator(delta);
    galTick(delta);
    exdTick(delta);
    updateSec(delta);
    updateHq(delta);
    updateLobbySeat(delta);
    updateCigarette(delta);
    updateAccount(delta);
    rankTick();
    updateLobbyDrink(delta);

    const forwardX = Math.sin(state.yaw);
    const forwardZ = Math.cos(state.yaw);
    const rightX = Math.sin(state.yaw - Math.PI / 2);
    const rightZ = Math.cos(state.yaw - Math.PI / 2);

    let movedDist = 0;

    if (state.slideCooldown > 0) {
        state.slideCooldown = Math.max(0, state.slideCooldown - delta);
    }

    if (state.sliding) {
        let speed = Math.hypot(state.slideVelX, state.slideVelZ);
        if (speed > 0.001 && state.onGround && gameMode !== 'lobby') {
            const slope = slideDownhillSlope(state.slideVelX / speed, state.slideVelZ / speed);
            if (slope > 0) {
                const boosted = Math.min(Math.max(speed, SLIDE_MAX_SPEED), speed + SLIDE_SLOPE_ACCEL * slope * delta);
                const k = boosted / speed;
                state.slideVelX *= k;
                state.slideVelZ *= k;
                speed = boosted;
            }
        }
        if (speed > 0.001) {
            const decayFactor = Math.max(0, 1 - (SLIDE_DECAY * delta) / speed);
            let newVelX = state.slideVelX * decayFactor;
            let newVelZ = state.slideVelZ * decayFactor;
            const keptSpeed = Math.hypot(newVelX, newVelZ);

            if (keptSpeed > 0.001) {
                let targetAngle = state.yaw;
                const inX = forwardX * state.moveForward + rightX * state.moveRight;
                const inZ = forwardZ * state.moveForward + rightZ * state.moveRight;
                const inLen = Math.hypot(inX, inZ);
                if (inLen > 0.001) {
                    targetAngle = Math.atan2(inX, inZ);
                }
                const curAngle = Math.atan2(newVelX, newVelZ);
                let angleDiff = targetAngle - curAngle;

                angleDiff = Math.atan2(Math.sin(angleDiff), Math.cos(angleDiff));
                const maxStep = SLIDE_STEER_RATE * delta;
                const steer = Math.max(-maxStep, Math.min(maxStep, angleDiff));
                const newAngle = curAngle + steer;
                newVelX = Math.sin(newAngle) * keptSpeed;
                newVelZ = Math.cos(newAngle) * keptSpeed;
            }
            state.slideVelX = newVelX;
            state.slideVelZ = newVelZ;
        }
        const newSpeed = Math.hypot(state.slideVelX, state.slideVelZ);
        if (newSpeed <= SLIDE_MIN_SPEED || !state.onGround) {
            state.sliding = false;
            if (state.onGround) slj.endAt = performance.now() / 1000;
            state.slideCooldown = SLIDE_COOLDOWN;
        } else {
            tryMove(state.slideVelX * delta, state.slideVelZ * delta);
            movedDist = newSpeed * delta;
            player.rotation.y = dampAngle(
                player.rotation.y,
                Math.atan2(state.slideVelX, state.slideVelZ),
                delta,
                BODY_TURN_SPEED
            );
        }
    } else {
        let moveX = forwardX * state.moveForward + rightX * state.moveRight;
        let moveZ = forwardZ * state.moveForward + rightZ * state.moveRight;
        let moveLen = Math.hypot(moveX, moveZ);
        if (moveLen > 0.001) {
            moveX /= moveLen;
            moveZ /= moveLen;
            moveLen = cfgWalk(moveLen);
            {
                const w = drunkSway();
                if (w) {
                    const c = Math.cos(w),
                        q = Math.sin(w),
                        mx = moveX;
                    moveX = mx * c - moveZ * q;
                    moveZ = mx * q + moveZ * c;
                }
            } // 酔っているとまっすぐ歩けない

            let effectiveMoveSpeed = isSniperHeldNow() ? MOVE_SPEED * SNIPER_HELD_MOVE_SPEED_MULT : MOVE_SPEED;

            if (isHolding('knife')) effectiveMoveSpeed *= KNIFE_HELD_MOVE_SPEED_MULT;
            effectiveMoveSpeed *= trowelSpeedMult();
            if (isHolding('fist')) effectiveMoveSpeed *= FIST_HELD_MOVE_SPEED_MULT;
            effectiveMoveSpeed *= daggerSpeedMult();
            effectiveMoveSpeed *= gunbladeSpeedMult();
            if (state.crouching) effectiveMoveSpeed *= CROUCH_MOVE_SPEED_MULT;

            if (isShieldHeldNow()) effectiveMoveSpeed *= SHIELD_CONFIG.moveSpeedMult;

            if (isRevolverHeldNow()) effectiveMoveSpeed *= REVOLVER_CONFIG.moveSpeedMult;

            effectiveMoveSpeed *= warhornSpeedMult();
            effectiveMoveSpeed *= medkitSpeedMult();
            effectiveMoveSpeed *= grapplerSpeedMult();
            effectiveMoveSpeed *= lanceSpeedMult();
            effectiveMoveSpeed *= coolerThawSpeedMult();
            effectiveMoveSpeed *= crossbowSpeedMult();
            effectiveMoveSpeed *= k98SpeedMult();
            effectiveMoveSpeed *= glSpeedMult();
            if (isHolding('rpg')) effectiveMoveSpeed *= RPG7_CONFIG.moveSpeedMul;
            effectiveMoveSpeed *= rpgBlastSpeedMult();
            effectiveMoveSpeed *= sljSpeedMult();
            effectiveMoveSpeed *= chainsawSpeedMult();
            effectiveMoveSpeed *= chtSpeedMult();
            effectiveMoveSpeed *= mapSpeedMult();
            if (adminState.fly) effectiveMoveSpeed = MOVE_SPEED * ADMIN_FLY_MOVE_MUL;
            effectiveMoveSpeed *= adminMoveSpeedMul();
            const step = effectiveMoveSpeed * delta * Math.min(1, moveLen);

            if (adminFx.frozen) {
            } else if (adminState.noclip && adminState.fly) {
                player.position.x += moveX * step;
                player.position.z += moveZ * step;
            } else if (!sickleAttack.dashing && !isGunbladeDashing() && !grappleSelfMoving() && !grappledStunned()) {
                const inv = adminInvertMul();
                tryMove(moveX * step * inv, moveZ * step * inv);
            }
            movedDist = step;

            if (!sickleAttack.dashing && !isGunbladeDashing() && !grappledStunned())
                player.rotation.y = dampAngle(player.rotation.y, Math.atan2(moveX, moveZ), delta, BODY_TURN_SPEED);
        }

        const inputMag = Math.min(1, moveLen);

        if (state.onGround && inputMag >= RUN_INPUT_THRESHOLD && !state.crouching) {
            state.isRunning = true;
            state.runHoldTime += delta;
        } else {
            state.isRunning = false;
            state.runHoldTime = 0;
        }
    }

    updateSlideCrouchBtnIcon();

    updateAimAssist(delta);

    // スナイパーで空中にいると照準が頭に強く吸い付く(感度が上がったように感じる)処理は、なくした
    updateSniperScopeUi(delta);

    updateCrosshairVisual(delta, movedDist);
    updateCdr();

    const ironCfgNow = ironSightConfigOf(adsCapableKind());
    const adsSpeedNow = ironCfgNow ? ironCfgNow.speed : SCOPE_FOV_LERP_SPEED;

    const adsBlendTarget = state.adsActive ? 1 : 0;
    adsBlend += (adsBlendTarget - adsBlend) * smoothK(delta, adsSpeedNow);
    if (Math.abs(adsBlendTarget - adsBlend) < 0.001) adsBlend = adsBlendTarget;
    const targetFov = kv.fov
        ? kv.fov
        : !state.adsActive
          ? cfgFov(0)
          : cfgFov(ironCfgNow ? ironCfgNow.fov : isHolding('crossbow') ? CROSSBOW.adsFov : scopeFovNow(), !ironCfgNow);
    if (Math.abs(camera.fov - targetFov) > 0.01) {
        camera.fov += (targetFov - camera.fov) * smoothK(delta, SCOPE_FOV_LERP_SPEED);
        camera.updateProjectionMatrix();
    } else if (camera.fov !== targetFov) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
    }

    updateLocalScopeGlint(delta);

    const rideTop = updateRocketRide(delta);
    let groundY = groundHeightAt(player.position.x, player.position.z, player.position.y);
    if (rideTop !== null && rideTop > groundY) groundY = rideTop;

    if (
        lobbySeat.active ||
        sickleAttack.dashing ||
        isGunbladeDashing() ||
        grappleSelfMoving() ||
        grappledStun.pulling
    ) {
        state.velocityY = 0;
    } else if (adminState.fly) {
        const up = (!isGameplayKeyBlocked() && keys[' '] ? 1 : 0) - (!isGameplayKeyBlocked() && keys['shift'] ? 1 : 0);
        state.velocityY = 0;
        player.position.y +=
            (up * ADMIN_FLY_SPEED + state.moveForward * Math.sin(state.pitch) * MOVE_SPEED * ADMIN_FLY_MOVE_MUL) *
            delta;
    } else {
        const g =
            (rpgBlast.airborne && state.velocityY < 0 ? GRAVITY * RPG7_CONFIG.blastFallGravityMul : GRAVITY) *
            adminGravityMul();
        state.velocityY += g * delta;
        player.position.y += state.velocityY * delta;
    }
    if (gameMode === 'lobby' && !lobbySeat.active) {
        const roomCeil = lobbyRoomCeilingAt(player.position.x, player.position.z);
        if (roomCeil !== Infinity && player.position.y + PLAYER_HEIGHT > roomCeil) {
            player.position.y = roomCeil - PLAYER_HEIGHT;
            if (state.velocityY > 0) state.velocityY = 0;
        }
    }
    const wasOnGround = state.onGround;
    const yBeforeGround = player.position.y;
    const prevFootY = cameraStepPrevY;
    if (player.position.y <= groundY) {
        player.position.y = groundY;
        state.velocityY = 0;
        state.onGround = true;
    } else if (
        wasOnGround &&
        state.velocityY <= 0 &&
        (isTerrainActive() || state.sliding) &&
        player.position.y - groundY <= FOREST_SLOPE_SNAP
    ) {
        player.position.y = groundY;
        state.velocityY = 0;
        state.onGround = true;
    } else {
        state.onGround = false;
    }
    if (lobbySeat.active) {
        state.onGround = true;
        state.velocityY = 0;
    }

    clampPlayerToPlayBounds();

    if (isConstructionActive() && player.position.y < CONSTRUCTION.fallDeathY) {
        const fighting = duel.active && !duelFreezeMovement && String(duel.phase).indexOf('countdown-') === 0;
        if (!pvp.isDown && fighting) {
            handleLocalDeath(localPlayerId, 'fall');
        } else if (!pvp.isDown && duel.mySpawn) {
            player.position.set(duel.mySpawn.x, duelGroundAt(duel.mySpawn.x, duel.mySpawn.z), duel.mySpawn.z);
            state.velocityY = 0;
        }
        if (pvp.isDown) {
            player.position.y = CONSTRUCTION.fallDeathY;
            state.velocityY = 0;
        }
    }
    const justLanded = state.onGround && !wasOnGround;

    if (state.onGround) state.airJumpsUsed = 0;

    const terrainNowY = gameMode === 'lobby' ? 0 : floorBaseAt(player.position.x, player.position.z);
    if (wasOnGround && state.onGround && cameraStepPrevY !== null && !rocketRide.p) {
        const dy = player.position.y - prevFootY - (terrainNowY - cameraStepPrevTerrainY);
        if (Math.abs(dy) > 0.001 && Math.abs(dy) <= STEP_HEIGHT + COLLISION_MARGIN + 0.01) {
            cameraStepLag = Math.max(-CAMERA_STEP_LAG_MAX, Math.min(CAMERA_STEP_LAG_MAX, cameraStepLag + dy));
        }
    }
    cameraStepPrevY = player.position.y;
    cameraStepPrevTerrainY = terrainNowY;
    cameraStepLag += (0 - cameraStepLag) * smoothK(delta, CAMERA_STEP_LAG_SPEED);
    if (Math.abs(cameraStepLag) < 0.0005) cameraStepLag = 0;

    player.userData.aimPitchPivot.rotation.x = 0;
    rideStep();
    emoStep(delta, movedDist);

    player.userData.gunAimPitch = 0; // のぞく姿勢も水平で作る。視点の上下は applyFpViewRig が腕ごと回す
    if (state.thirdPerson) {
        if (lobbySeat.active && lobbySeat.seat) player.rotation.y = lobbySeat.seat.yaw;
    } else {
        player.rotation.y = state.yaw;
    }

    if (player.userData.heldGun) {
        fpArmBobPhase += movedDist * 6.0;

        fpRecoilOffset.z += (0 - fpRecoilOffset.z) * smoothK(delta, 10);
        fpRecoilOffset.y += (0 - fpRecoilOffset.y) * smoothK(delta, 10);
        fpRecoilPitch += (0 - fpRecoilPitch) * smoothK(delta, 10);

        fpGunBob.x = 0;
        fpGunBob.y = fpRecoilOffset.y;
        fpGunBob.z = fpRecoilOffset.z;
    } else {
        fpGunBob.x = 0;
        fpGunBob.y = 0;
        fpGunBob.z = 0;
    }

    updateEquipAnimation(delta);
    updateKnifeSwing(delta);
    updateSickleAttack(delta);
    updateKatanaAttack(delta);
    updateFistAttack(delta);
    updateFistInspect(delta);
    updateShield(delta);
    updateLocalStowedShield();
    updateWarHorn(delta);
    updateMedkit(delta);
    updateBriefcase(delta);
    updateGrapple(delta);
    updateFlashBlind(delta);
    updateVisionFx(delta);
    updateDamageDirections(delta);
    updateTrowel(delta);
    updateJumpPad(delta);
    updateCooler(delta);
    updateExo(delta);
    updateErifle(delta);
    updateCheat(delta);
    updateOrbital(delta);
    updateWarpTrails(delta);
    updateLance(delta);
    updateRemoteLancePulls(delta);
    updateRangeJumpPads(delta);
    updateMaps2(delta);
    updateSnx();
    updateRangeMovingDummies(delta);
    updateRangeBots(delta);
    updateRangeBotRoom();

    if (!duel.active) {
        const cdE = _duelCdEl || (_duelCdEl = document.getElementById('duel-round-countdown'));
        if (cdE && cdE.style.display !== 'none') cdE.style.display = 'none';
    }
    if (srv.on) srvUpdate(delta);
    else updateBotMatch(delta);
    updateLowHpGlow();
    lbaTick(delta);
    updatePerfHud();
    updateSlotCooldownRings();
    updateRemoteMedkitActions(delta);
    updateRemoteBriefcaseActions(delta);
    updateRemoteGrapples(delta);
    updateThrowAnim(delta);
    updateThrowAim();
    updateSatchelDetonate(delta);
    updateShieldAttachedSatchels(delta);
    updateSatchelLampBlink();
    updateQuickAction();
    updateQuickActionCooldown(delta);
    if (isThrowableModel(player.userData.heldGun)) {
        restoreHeldThrowableVisual();
        if (isHolding('molotov')) updateHeldMolotovFlame(performance.now() * 0.001);
    }

    const slideDropTarget = state.sliding ? CAMERA_SLIDE_DROP_TARGET : 0;
    cameraSlideDrop += (slideDropTarget - cameraSlideDrop) * smoothK(delta, CAMERA_SLIDE_DROP_SPEED);
    const crouchDropTarget = state.crouching ? CAMERA_CROUCH_DROP_TARGET : 0;
    cameraCrouchDrop += (crouchDropTarget - cameraCrouchDrop) * smoothK(delta, CAMERA_CROUCH_DROP_SPEED);

    updatePlayerWalkAnimation(player, movedDist, delta, {
        onGround: state.onGround,
        velocityY: state.velocityY,
        justLanded,
        sliding: state.sliding,
        isRunning: state.isRunning,
        runHoldTime: state.runHoldTime,
        crouching: state.crouching,
        sitting: lobbySeat.active,
    });

    const eyeBase = _camTmp.eye.copy(player.position);
    eyeBase.y += EYE_HEIGHT - cameraSlideDrop - cameraCrouchDrop - cameraStepLag;

    duelHoldTick(delta);
    if (duelResultShow.active) {
        player.visible = false;
        updateDuelResultShow(delta);
    } else if (duel.spectator && duel.active) {
        player.visible = false;
        updateSpectatorCamera(delta);
    } else if (duelSpectateTarget) {
        player.visible = false;
        const targetPos = _camTmp.a.copy(duelSpectateTarget.position);
        targetPos.y += 1.5;
        const behindDist = 3.5;
        const camPos = _camTmp.b.set(
            targetPos.x + Math.sin(duelSpectateTarget.rotation.y) * behindDist,
            targetPos.y + 1.2,
            targetPos.z + Math.cos(duelSpectateTarget.rotation.y) * behindDist
        );
        camera.position.lerp(camPos, smoothK(delta, 4));
        camera.lookAt(targetPos);
    } else if (state.thirdPerson) {
        player.visible = true;
        setFirstPersonArmsOnly(false);
        {
            const backDist = 4.2,
                upDist = 1.6;
            const camOffsetX = -Math.sin(state.yaw) * Math.cos(state.pitch) * backDist;
            const camOffsetZ = -Math.cos(state.yaw) * Math.cos(state.pitch) * backDist;
            const camOffsetY = upDist + Math.sin(state.pitch) * backDist * 0.6;
            const desiredPos = _camTmp.a.set(eyeBase.x + camOffsetX, eyeBase.y + camOffsetY, eyeBase.z + camOffsetZ);

            const dirToCam = _camTmp.b.copy(desiredPos).sub(eyeBase);
            const dist = dirToCam.length();
            dirToCam.normalize();
            raycaster.set(eyeBase, dirToCam);
            const hits = raycaster.intersectObjects(collidableMeshes, false);
            let finalDist = dist;
            if (hits.length > 0 && hits[0].distance < dist) {
                finalDist = Math.max(0.6, hits[0].distance - 0.2);
            }
            camera.position.copy(eyeBase).addScaledVector(dirToCam, finalDist);
            camera.lookAt(_camTmp.a.set(eyeBase.x, eyeBase.y + 0.2, eyeBase.z));
        }
    } else {
        player.visible = true;
        setFirstPersonArmsOnly(true);

        const backOffset = _camTmp.a.set(-Math.sin(state.yaw) * 0.18, -0.28, -Math.cos(state.yaw) * 0.18);
        const renderEye = _camTmp.b.copy(eyeBase).add(backOffset);
        camera.position.copy(renderEye);
        const viewPitch = state.pitch;
        const lookDir = _camTmp.a.set(
            Math.sin(state.yaw) * Math.cos(viewPitch),
            Math.sin(viewPitch),
            Math.cos(state.yaw) * Math.cos(viewPitch)
        );
        camera.lookAt(renderEye.add(lookDir));
    }
    drunkCamera(delta);

    updateKatanaParryDeflection();
    updateLanceDeflection(delta);
    updateBullets(delta);
    updateWeaponBloom(delta);
    updateProjectiles(delta);
    updateFireZones(delta);
    updateSmokeZones(delta);
    updateFlareZones(delta);
    updateEnemyReveals(delta);
    updateFxParticles(delta);
    updateImpacts(delta);
    updateBladeTrails(delta);
    updateSlj(delta);
    updateDashLines(delta);
    gfxRetireFlush();
    updateMuzzleFlashes(delta);
    updateBarrelSmoke(delta);
    applyCameraShake(delta);
    updateCigaretteVisual(delta);
    updateDevStaff(delta);
    updateLobbyDrinkVisual(delta);

    updateReloadAnimation(delta);
    updateSniperAutoBolt(delta);
    if (state.adsActive && adsReloadLock()) setAdsActive(false); // リロードが優先
    updateHd(delta);
    updateFlareReloadAnimation();
    updateRpgReload(delta);
    updateRpgBlast(delta);
    updateRemoteRpgReloads(delta);
    updateCrossbow(delta);
    updateKar98k(delta);
    updateGl(delta);
    updateEpistol(delta);
    updateDagger(delta);
    updateGunblade(delta);
    updateDuelTimeLimit();
    updateDuelRespawnGrace();
    updateBurst(delta);
    updateChainsaw(delta);
    updateRemoteGlReloads(delta);
    updateXbowLock(delta);
    updatePortalMarker();
    updateAdminPanel(delta);
    updateAdminGhostPublish(delta);
    updateRemoteAdminGhosts(delta);
    updateIntelPublish(delta);
    updateQuickMatch(delta);
    updateRemoteCrossbowReloads(delta);
    updateRevolverReloadAnimation(delta);
    updateRevolverInspect(delta);
    updateWarHornInspect(delta);
    updateShotgunAction(delta);
    updateRemoteShotgunActions(delta);
    updateRemoteRevolverReloadAnimations(delta);
    updateGmo(delta);
    updateInspBtn();
    updateWildcatRecoil(delta);

    updateDummyTargets(delta);
    updateDamagePopups(delta);
    updateDpsLabels();

    for (let i = activeCasings.length - 1; i >= 0; i--) {
        const c = activeCasings[i];
        c.mesh.position.addScaledVector(c.vel, delta);
        c.mesh.rotation.x += c.rotVel.x * delta;
        c.mesh.rotation.y += c.rotVel.y * delta;
        c.mesh.rotation.z += c.rotVel.z * delta;

        c.vel.y += GRAVITY * 0.5 * delta;

        const floorY = groundHeightAt(c.mesh.position.x, c.mesh.position.z, c.mesh.position.y) + 0.03;
        if (c.mesh.position.y <= floorY) {
            c.mesh.position.y = floorY;
            c.vel.y = -c.vel.y * 0.35;
            c.vel.x *= 0.55;
            c.vel.z *= 0.55;
            c.rotVel.multiplyScalar(0.5);
            c.bounces++;
            if (Math.abs(c.vel.y) < 0.3) c.vel.y = 0;

            if (c.bounces > 4 || (c.vel.y === 0 && Math.hypot(c.vel.x, c.vel.z) < 0.05)) {
                scene.remove(c.mesh);
                activeCasings.splice(i, 1);
            }
        }
    }

    sendLocalStateIfDue(delta);
    updateRemotePlayers(delta);
    updateSay(delta);
    kvFrame(delta);
    elvFixRemotes();
    lftFixRemotes();
    dpFixRemotes();
    galFixRemotes();
    arkFixRemotes();
    trnFixRemotes();
    updateActProps(delta);
    updateDockSun();
    updateStationTrain(delta);
    updateCorpses();

    checkLobbyPodCollisions();
    updateLobbyBreakDoor(delta);

    if (gameMode === 'lobby') {
        updateLobbyBgmPosition();
    }

    checkPortalCollisions();

    if (gameMode === 'lobby' && currentLobbyPod && currentLobbyPod.previewTarget) {
        const hiddenParts = player.userData.firstPersonHiddenParts;
        const wasVisible = hiddenParts.map((part) => part.visible);
        hiddenParts.forEach((part) => {
            part.visible = true;
        });

        renderer.setRenderTarget(currentLobbyPod.previewTarget);
        renderer.render(scene, currentLobbyPod.previewCamera);
        renderer.setRenderTarget(null);

        hiddenParts.forEach((part, i) => {
            part.visible = wasVisible[i];
        });
    }

    updatePdi();
    updateLobbyTv(delta);
    updateMatchBlimp(delta);
    renderLobbyTv(delta);
    secRenderCams(delta);
    updateFinisherHolo(delta);
    updateHolo(delta);
    updateTvm(delta);
    cfgTick(delta);
    updateXmas(delta);
    updateNy(delta);
    if (sec.built) facUpdate(delta);
    updateXmasGift(delta);
    updateSkinShop(delta);
    if (bx.R.length) bxTick(delta);
    wskTick(delta);
    chmTick(delta);
    updateWv(delta);

    if (lobbyShadowBakePending && gameMode === 'lobby') bakeLobbyShadows();
    updateRangeLayers();
    updateRbin(delta);
    updateShadowMapCadence();
    if (gms.on && gmsFrame(delta)) return; // ショップの間も、ロビーを描かない
    if (vw.on && vwFrame(delta)) return; // 陳列の画面の間は、ロビーを描かない
    const cc = csCamera();
    if (cc) {
        const v = player.visible;
        player.visible = false;
        renderer.render(scene, cc);
        player.visible = v;
    } else renderer.render(scene, camera);
    gpuHealthCheck();
}
