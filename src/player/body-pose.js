function updatePlayerBodyPose(mesh, movedDist, delta, airState) {
    const data = mesh.userData;
    if (!data || !data.legHips) return;
    const cfg = WALK_ANIM_CONFIG;
    const jcfg = JUMP_ANIM_CONFIG;

    const wKey = weaponKeyOfModel(data.heldGun);

    const isRifleEquipped = !!(wKey && WEAPON_REGISTRY[wKey] && WEAPON_REGISTRY[wKey].isRifle);
    const isAREquipped = isArFamilyKey(wKey) || wKey === 'erifle';

    const isSniperEquipped = isRifleEquipped && !isAREquipped;

    const isShotgunEquipped = wKey === 'shotgun';

    const isFlareEquipped = wKey === 'flaregun';

    const isRevolverEquipped = wKey === 'revolver';

    const isWildcatEquipped = wKey === 'wildcat';

    const isKnifeEquipped = wKey === 'knife';
    const isSickleEquipped = sickleKind(wKey) === 'sickle';

    const isThrowableEquipped = !!(wKey && THROWABLE_CONFIG[wKey]);
    const isKatanaEquipped = wKey === 'katana';
    const isWarHornEquipped = wKey === 'warhorn';

    const isMedkitEquipped = wKey === 'medkit' || wKey === 'briefcase';
    const isShieldEquipped = wKey === 'shield';

    const isFistEquipped = wKey === 'fist';

    const poseSeenFromOutside = mesh !== player || state.thirdPerson;

    const mainHandIdx = weaponHandIndex(data.heldGun);
    const offHandIdx = 1 - mainHandIdx;

    const meshRemoteEntry = mesh === player ? null : findRemoteEntryByMesh(mesh);
    const meshEquipAnim = mesh === player ? equipAnim : meshRemoteEntry ? meshRemoteEntry.equipAnim : null;

    const acfg = weaponAimPoseConfig(wKey, poseSeenFromOutside);

    if (data.runPoseBlend === undefined) data.runPoseBlend = 0;
    // 走りの持ち方(RUN_CARRY_KIND)。撃つ・リロード・ADS・構え直し中はすぐ通常の構えへ戻す
    const runCarryKind = RUN_CARRY_KIND[wKey] || null;
    let runCarryOk = !!(
        runCarryKind &&
        data.isAiming &&
        airState &&
        airState.isRunning &&
        airState.onGround &&
        !airState.sliding &&
        (airState.runHoldTime || 0) >= RUN_POSE_DELAY &&
        !(meshEquipAnim && meshEquipAnim.blend < 0.999)
    );
    // 撃つ・ADSなどで解く時は素早く戻す(走るのをやめただけならゆっくり)
    // 走ったまま撃った直後(runHoldTimeが戻されてRUN_POSE_DELAY未満)・スライディングは素早く戻す。走るのをやめた時はゆっくり
    let runCarryCut = !!(
        airState &&
        ((airState.isRunning && airState.runHoldTime < RUN_POSE_DELAY) || airState.sliding)
    );
    // リロード(コッキング・ポンプ含む)が最優先: その間は走りの持ち方を即座に解いて干渉しない。
    // 終わってからRUN_CARRY_AFTER_RELOAD秒たってから移り始める
    let runReloading = false;
    if (runCarryKind) {
        const da = runCarryKind === 'dagger' ? daggerAnimOf(mesh) : null;
        runReloading =
            runCarryIsReloading(mesh, meshRemoteEntry) ||
            getRifleBoltProgressFor(mesh, isSniperEquipped) !== null ||
            !!getShotgunActionFor(mesh, isShotgunEquipped) ||
            !!(da && da.rel >= 0);
    }
    if (runReloading) {
        data.runPoseBlend = 0;
        data.runPoseEase = 0;
        data.runCarryWait = RUN_CARRY_AFTER_RELOAD;
        runCarryOk = false;
    } else if (data.runCarryWait > 0) {
        data.runCarryWait -= delta;
        runCarryOk = false;
    }
    if (runCarryOk) {
        if (mesh === player && adsBlend > 0.01) {
            runCarryOk = false;
            runCarryCut = true;
        }
        if (runCarryKind === 'dagger') {
            const da = daggerAnimOf(mesh);
            if (da && (da.h[0] >= 0 || da.h[1] >= 0)) {
                runCarryOk = false;
                runCarryCut = true;
            }
        }
    }
    // 持ち方が切り替わったら(武器を替えた等)いったん0から
    if (data.runCarryKind !== runCarryKind) {
        data.runCarryKind = runCarryKind;
        data.runPoseBlend = 0;
        data.runPoseEase = 0;
    }
    // 進み具合(0→1)は時間に比例して進め、なめらかに(smoothstep)したrunPoseEaseで腕・手・銃・腕の伸びを全部決める。
    // 移り変わりの間は腕の「追いかけ」(poseSpeed)を使わず直接その角度にするので、銃と手が同時に動いて同時に終わる
    const runDur = runCarryOk ? RUN_POSE_ENTER_SEC : runCarryCut ? RUN_POSE_CUT_SEC : RUN_POSE_RELEASE_SEC;
    data.runPoseBlend = Math.max(0, Math.min(1, data.runPoseBlend + ((runCarryOk ? 1 : -1) * delta) / runDur));
    {
        const b = data.runPoseBlend;
        data.runPoseEase = b * b * (3 - 2 * b);
    }
    const runEase = data.runPoseEase;
    const runSnap = !!(runCarryKind && runCarryKind !== 'dagger' && data.runPoseBlend > 0 && data.runPoseBlend < 1);
    const runMirror = mainHandIdx === HAND_IDX_RIGHT;
    const runPoseCfg =
        runCarryKind === 'primary'
            ? runMirror
                ? RUN_CARRY_PRIMARY_POSE_MIRROR
                : RUN_CARRY_PRIMARY_POSE
            : runMirror
              ? RUN_CARRY_POSE_MIRROR
              : RUN_CARRY_POSE;
    const acfgBlended = runEase > 0.001 && runCarryKind !== 'dagger' ? blendEquipPose(acfg, runPoseCfg, runEase) : acfg;
    // 脚と逆に振るための値。sin>0で右脚(legHips[0])が後ろ。runSwingOf(i)>0でその腕が前
    const runLegSw = Math.sin(rgPhase(data, data.walkPhase || 0, delta));
    const runSwingOf = (i) => (i === 0 ? 1 : -1) * runLegSw;

    const equipBlend = meshEquipAnim ? meshEquipAnim.blend : 1;
    const drawCfg = weaponDrawPoseConfig(wKey);
    const pcfg = blendEquipPose(drawCfg, acfgBlended, equipBlend);

    {
        const armStretchTarget = !data.isAiming
            ? 1.0
            : isShotgunEquipped
              ? SHOTGUN_ARM_STRETCH
              : isWildcatEquipped
                ? WILDCAT_ARM_STRETCH
                : isAREquipped
                  ? AR_ARM_STRETCH
                  : isSniperEquipped
                    ? RIFLE_ARM_STRETCH
                    : wKey === 'medkit' || wKey === 'briefcase'
                      ? MEDKIT_ARM_STRETCH
                      : wKey === 'crossbow'
                        ? CROSSBOW_ARM_STRETCH
                        : wKey === 'uzi' || wKey === 'gunblade' || wKey === 'cooler' || wKey === 'exogun'
                          ? UZI_ARM_STRETCH
                          : wKey === 'launcher'
                            ? GL_ARM_STRETCH
                            : wKey === 'chainsaw'
                              ? CHAINSAW_ARM_STRETCH
                              : 1.0;
        const stretchT = runSnap ? 1 : smoothK(delta, (acfg && acfg.poseSpeed) || 12);
        const cur = data.armStretch === undefined ? 1.0 : data.armStretch;
        // 走りの持ち方の腕の角度は元の腕の長さで決めてあるので、その間は伸びを戻す
        const stretchGoal = armStretchTarget + (1.0 - armStretchTarget) * (runCarryKind === 'dagger' ? 0 : runEase);
        applyArmStretch(data, cur + (stretchGoal - cur) * stretchT);
    }

    let sickleSwingActive = false;
    let sickleDashActive = false;

    let katanaSwingActive = false;

    let fistPunchActive = false;
    let fistPunchOffOverride = null;
    let fistPunchState = null;

    let fistInspectOffOverride = null;

    let warhornCatchOffOverride = null;

    let medkitOffOverride = null;

    let warhornTilt = null;

    if (data.isAiming) {
        const t = smoothK(delta, acfg.poseSpeed);

        const rifleBoltPr = getRifleBoltProgressFor(mesh, isSniperEquipped);
        let rShoulderAngle = pcfg.shoulderAngle,
            rShoulderYaw = pcfg.shoulderYaw;
        let rElbowAngle = pcfg.elbowAngle,
            rElbowYaw = pcfg.elbowYaw;
        let rWristAngle = pcfg.wristAngle,
            rWristYaw = pcfg.wristYaw,
            rWristRoll = 0;
        if (rifleBoltPr !== null) {
            const bl = getRifleBoltRightHandBlend(rifleBoltPr);
            const key = (pose, k, fallback) => (pose ? (pose[k] !== undefined ? pose[k] : 0) : fallback);
            const mixKey = (k, fallback) => {
                const a = key(bl.a, k, fallback),
                    b = key(bl.b, k, fallback);
                return a + (b - a) * poseMixEase(bl.mix);
            };
            rShoulderAngle = mixKey('shoulderAngle', pcfg.shoulderAngle);
            rShoulderYaw = mixKey('shoulderYaw', pcfg.shoulderYaw);
            rElbowAngle = mixKey('elbowAngle', pcfg.elbowAngle);
            rElbowYaw = mixKey('elbowYaw', pcfg.elbowYaw);
            rWristAngle = mixKey('wristAngle', pcfg.wristAngle);
            rWristYaw = mixKey('wristYaw', pcfg.wristYaw);
            rWristRoll = mixKey('wristRoll', 0);
        }

        {
            const rst = null; // 腕は GMO.rpg の台本
            if (rst) {
                const k = rpgReloadTiltAmount(rst.t);
                rShoulderAngle += RPG_RELOAD_GUN.mainShoulder * k;
                rShoulderYaw += RPG_RELOAD_GUN.mainShoulderYaw * k;
                rElbowAngle += RPG_RELOAD_GUN.mainElbow * k;
            }
        }

        if (isKatanaEquipped) {
            const ktEntry = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const kt = mesh === player ? katanaAttack : ktEntry ? ktEntry.katanaAttack : null;
            if (kt && kt.swinging) katanaSwingActive = true;
        }

        if (isFistEquipped) {
            const fEntry = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const fa = mesh === player ? fistAttack : fEntry ? fEntry.fistAttack : null;
            if (fa && fa.punching) {
                const off = sampleFistPunch(fa.progress);
                if (fa.stage % 2 === 0) {
                    rShoulderAngle += off.sAng;
                    rShoulderYaw += off.sYaw;
                    rElbowAngle += off.eAng;
                    rWristAngle += off.wAng;
                } else {
                    fistPunchOffOverride = {
                        shoulderAngle: pcfg.offShoulderAngle + off.sAng,
                        shoulderYaw: pcfg.offShoulderYaw - off.sYaw,
                        elbowAngle: pcfg.offElbowAngle + off.eAng,
                        elbowYaw: pcfg.offElbowYaw,
                        wristAngle: pcfg.offWristAngle + off.wAng,
                        wristYaw: pcfg.offWristYaw,
                    };
                }
                fistPunchActive = true;
                fistPunchState = fa;
            } else {
                const fiSt = getFistInspectStateFor(mesh);
                if (fiSt) {
                    const rFinal = fistInspectHandPoseFor(fiSt.phase, fiSt.progress, false);
                    const lFinal = fistInspectHandPoseFor(fiSt.phase, fiSt.progress, true);
                    rShoulderAngle += rFinal.shoulderAngle - pcfg.shoulderAngle;
                    rShoulderYaw += rFinal.shoulderYaw - pcfg.shoulderYaw;
                    rElbowAngle += rFinal.elbowAngle - pcfg.elbowAngle;
                    rElbowYaw += rFinal.elbowYaw - pcfg.elbowYaw;
                    rWristAngle += rFinal.wristAngle - pcfg.wristAngle;
                    rWristYaw += rFinal.wristYaw - pcfg.wristYaw;
                    fistInspectOffOverride = {
                        shoulderAngle: lFinal.shoulderAngle,
                        shoulderYaw: lFinal.shoulderYaw,
                        elbowAngle: lFinal.elbowAngle,
                        elbowYaw: lFinal.elbowYaw,
                        wristAngle: lFinal.wristAngle,
                        wristYaw: lFinal.wristYaw,
                    };
                }
            }
        }
        let sickleSwingWristRoll = 0;
        let sickleSwingOffOverride = null;
        if (isSickleEquipped) {
            const skEntry = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const sk = mesh === player ? sickleAttack : skEntry ? skEntry.sickleAttack : null;

            const reap = stepSickleReap(mesh, sk, delta, meshEquipAnim, !!(airState && airState.isRunning));
            if (reap) {
                const q = sampleSickleReach(reap[1]);
                rShoulderAngle = q[0];
                rShoulderYaw = q[1];
                rElbowAngle = q[2];
                rElbowYaw = q[3];
                rWristAngle = q[4];
                rWristYaw = q[5];
                sickleSwingOffOverride = {
                    shoulderAngle: q[6],
                    shoulderYaw: q[7],
                    elbowAngle: q[8],
                    elbowYaw: q[9],
                    wristAngle: q[10],
                    wristYaw: q[11],
                };
                sickleSwingActive = true;
            }
        }

        let sickleDashOffOverride = null;
        if (isSickleEquipped) {
            const skEntry2 = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const dashEntryData = mesh === player ? sickleAttack : skEntry2 ? skEntry2.sickleAttack : null;
            const dashing = !!(dashEntryData && dashEntryData.dashing);

            if (dashing) sickleDashActive = true;
        }

        let sickleSpinActive = false;
        let sickleWristRoll = 0;

        const glMainSt = null;
        if (glMainSt) {
            const k = glMainAt(glEffT(glMainSt)),
                P = GL_RELOAD_MAIN_POSE;
            rShoulderAngle += (P[0] - rShoulderAngle) * k;
            rShoulderYaw += (P[1] - rShoulderYaw) * k;
            rElbowAngle += (P[2] - rElbowAngle) * k;
            rElbowYaw += (P[3] - rElbowYaw) * k;
            rWristAngle += (P[4] - rWristAngle) * k;
            rWristYaw += (P[5] - rWristYaw) * k;
        }

        if (isWarHornEquipped) {
            const wa = warhornAnimFor(mesh);
            if (wa && wa.blowing) {
                const seenFromOutside = mesh !== player || state.thirdPerson;
                if (seenFromOutside) {
                    const off = sampleWarHornBlowTP(wa.progress);
                    rShoulderAngle += off.sAng;
                    rShoulderYaw += off.sYaw;
                    rElbowAngle += off.eAng;
                    rElbowYaw += off.eYaw;
                    rWristAngle += off.wAng;
                    warhornTilt = { pitch: off.hPitch, yaw: off.hYaw };
                } else {
                    const off = sampleWarHornBlow(wa.progress);
                    rShoulderAngle += off.sAng;
                    rShoulderYaw += off.sYaw;
                    rElbowAngle += off.eAng;
                    rWristAngle += off.wAng;
                    rWristRoll += off.wRoll;
                    warhornTilt = { pitch: off.hPitch, yaw: off.hYaw };
                }
            } else {
                const wi = warhornInspectAnimFor(mesh);
                const insTilt = wi ? warhornInspectTiltFor(wi) : null;
                warhornTilt = insTilt || WARHORN_IDLE_TILT;
                if (wi) {
                    const b = warhornCatchOffBlendFor(wi);
                    if (b > 0.0005) {
                        const P = WARHORN_CATCH_HAND_POSE;
                        warhornCatchOffOverride = {
                            shoulderAngle: pcfg.offShoulderAngle + (P.shoulderAngle - pcfg.offShoulderAngle) * b,
                            shoulderYaw: pcfg.offShoulderYaw + (P.shoulderYaw - pcfg.offShoulderYaw) * b,
                            elbowAngle: pcfg.offElbowAngle + (P.elbowAngle - pcfg.offElbowAngle) * b,
                            elbowYaw: pcfg.offElbowYaw + (P.elbowYaw - pcfg.offElbowYaw) * b,
                            wristAngle: pcfg.offWristAngle + (P.wristAngle - pcfg.offWristAngle) * b,
                            wristYaw: pcfg.offWristYaw + (P.wristYaw - pcfg.offWristYaw) * b,
                        };
                    }
                }
            }
        }

        let medkitActive = false;
        if (isMedkitEquipped) {
            const ma = medkitActionFor(mesh);

            const mgd = data.heldGun && data.heldGun.userData;
            if (mgd && (mgd.isMedkit || mgd.isBriefcase)) {
                const curStep = ma && ma.steps ? ma.steps[ma.idx] : null;
                const gT = ma && !(curStep && curStep.grip) ? 0 : 1;
                mgd.gripSide += (gT - mgd.gripSide) * smoothK(delta, gT ? 8 : 18);
                if (Math.abs(gT - mgd.gripSide) < 0.002) mgd.gripSide = gT;
                applyMedkitTransforms(mgd);
            }
            if (ma) {
                medkitActive = true;
                const mv = (k, fb) => {
                    const a = medkitPoseValue(ma.mainFrom, k, fb, ma),
                        b = medkitPoseValue(ma.mainTo, k, fb, ma);
                    return a + (b - a) * ma.mix;
                };
                rShoulderAngle = mv('shoulderAngle', pcfg.shoulderAngle);
                rShoulderYaw = mv('shoulderYaw', pcfg.shoulderYaw);
                rElbowAngle = mv('elbowAngle', pcfg.elbowAngle);
                rElbowYaw = mv('elbowYaw', pcfg.elbowYaw);
                rWristAngle = mv('wristAngle', pcfg.wristAngle);
                rWristYaw = mv('wristYaw', pcfg.wristYaw);
                const ov = (k, fb) => {
                    const a = medkitPoseValue(ma.offFrom, k, fb, ma),
                        b = medkitPoseValue(ma.offTo, k, fb, ma);
                    return a + (b - a) * ma.mix;
                };
                medkitOffOverride = {
                    shoulderAngle: ov('shoulderAngle', pcfg.offShoulderAngle),
                    shoulderYaw: ov('shoulderYaw', pcfg.offShoulderYaw),
                    elbowAngle: ov('elbowAngle', pcfg.offElbowAngle),
                    elbowYaw: ov('elbowYaw', pcfg.offElbowYaw),
                    wristAngle: ov('wristAngle', pcfg.offWristAngle),
                    wristYaw: ov('wristYaw', pcfg.offWristYaw),
                };
            }
        }

        if (runCarryKind === 'dagger' && runEase > 0.001) {
            rShoulderAngle -= runSwingOf(mainHandIdx) * RUN_CARRY_DAGGER_SWING * runEase;
        }

        const rT =
            runSnap || sickleSpinActive || sickleSwingActive || katanaSwingActive || medkitActive
                ? 1
                : rifleBoltPr !== null || sickleSwingActive || sickleDashActive || katanaSwingActive || fistPunchActive
                  ? smoothK(delta, acfg.poseSpeed * 1.8)
                  : t;

        data.armPivots[mainHandIdx].rotation.x += (rShoulderAngle - data.armPivots[mainHandIdx].rotation.x) * rT;
        data.armPivots[mainHandIdx].rotation.y += (rShoulderYaw - data.armPivots[mainHandIdx].rotation.y) * rT;
        data.armElbows[mainHandIdx].rotation.x += (rElbowAngle - data.armElbows[mainHandIdx].rotation.x) * rT;
        data.armElbows[mainHandIdx].rotation.y += (rElbowYaw - data.armElbows[mainHandIdx].rotation.y) * rT;
        data.armWrists[mainHandIdx].rotation.x += (rWristAngle - data.armWrists[mainHandIdx].rotation.x) * rT;
        data.armWrists[mainHandIdx].rotation.y += (rWristYaw - data.armWrists[mainHandIdx].rotation.y) * rT;

        const rWristRollTarget = sickleSpinActive
            ? sickleWristRoll
            : sickleSwingActive || sickleDashActive
              ? sickleSwingWristRoll
              : rWristRoll;

        data.armWrists[mainHandIdx].rotation.z += (rWristRollTarget - data.armWrists[mainHandIdx].rotation.z) * rT;

        const remoteEntryForMesh = mesh === player ? null : findRemoteEntryByMesh(mesh);
        const activeReloadAnim =
            mesh === player ? reloadAnim : remoteEntryForMesh ? remoteEntryForMesh.reloadAnim : null;
        const isReloadingThisMesh = !!(activeReloadAnim && activeReloadAnim.active);

        const shotgunActionSt = getShotgunActionFor(mesh, isShotgunEquipped);
        const isPumpingThisMesh = !!shotgunActionSt;

        let offShoulderAngle, offShoulderYaw, offElbowAngle, offElbowYaw, offWristAngle, offWristYaw;
        if (isReloadingThisMesh) {
            const P = isAREquipped
                ? wKey === 'burst'
                    ? BURST_RELOAD_LEFT_HAND_POSES
                    : AR_RELOAD_LEFT_HAND_POSES
                : isSniperEquipped
                  ? RIFLE_RELOAD_LEFT_HAND_POSES
                  : RELOAD_LEFT_HAND_POSES;
            const pr = activeReloadAnim.progress || 0;
            let poseA, poseB, mix;
            if (activeReloadAnim.phase === 'tilt_in' || activeReloadAnim.phase === 'tilt_out') {
                poseA = null;
                poseB = null;
                mix = 0;
            } else if (activeReloadAnim.phase === 'mag_reach') {
                poseA = null;
                poseB = P.mag_grab;
                mix = pr;
            } else if (activeReloadAnim.phase === 'mag_out') {
                poseA = P.mag_grab;
                poseB = P.mag_pulled;
                mix = pr;
            } else if (activeReloadAnim.phase === 'mag_release') {
                poseA = P.mag_grab;
                poseB = P.mag_grab;
                mix = 0;
            } else if (activeReloadAnim.phase === 'mag_swap') {
                // いったん腰のほうへ下がって、新しいマガジンを取って戻ってくる
                const dip = reloadSwapDipPose(P);
                if (pr < 0.5) {
                    poseA = P.mag_pulled;
                    poseB = dip;
                    mix = pr / 0.5;
                } else {
                    poseA = dip;
                    poseB = P.mag_pulled;
                    mix = (pr - 0.5) / 0.5;
                }
            } else if (activeReloadAnim.phase === 'mag_in') {
                if (isSniperEquipped) {
                    if (pr < RIFLE_MAG_IN_ALIGN_END) {
                        poseA = P.mag_pulled;
                        poseB = P.mag_align;
                        mix = pr / RIFLE_MAG_IN_ALIGN_END;
                    } else {
                        poseA = P.mag_align;
                        poseB = P.mag_insert;

                        const q = (pr - RIFLE_MAG_IN_ALIGN_END) / (1 - RIFLE_MAG_IN_ALIGN_END);
                        mix = q * q;
                    }
                } else {
                    poseA = P.mag_pulled;
                    poseB = P.mag_insert;
                    mix = reloadMagInTime(pr);
                }
            } else if (activeReloadAnim.phase === 'mag_seat') {
                poseA = P.mag_insert;
                poseB = P.mag_insert;
                mix = 0;
            } else if (activeReloadAnim.phase === 'slide_rack') {
                if (isSniperEquipped) {
                    poseA = P.mag_insert;
                    poseB = null;
                    mix = Math.min(1, pr / 0.3);
                } else if (isAREquipped) {
                    if (pr < 0.55) {
                        poseA = P.mag_insert;
                        poseB = P.slide_grab;
                        mix = pr / 0.55;
                    } else {
                        poseA = P.slide_grab;
                        poseB = P.slide_pulled;
                        mix = (pr - 0.55) / 0.45;
                    }
                } else {
                    if (pr < 0.35) {
                        poseA = P.mag_insert;
                        poseB = P.slide_grab;
                        mix = pr / 0.35;
                    } else {
                        poseA = P.slide_grab;
                        poseB = P.slide_pulled;
                        mix = (pr - 0.35) / 0.65;
                    }
                }
            } else {
                poseA = null;
                poseB = null;
                mix = 0;
            }
            function lerpKey(key) {
                const a = poseA ? poseA[key] : pcfg['off' + key.charAt(0).toUpperCase() + key.slice(1)];
                const b = poseB ? poseB[key] : pcfg['off' + key.charAt(0).toUpperCase() + key.slice(1)];
                // マガジンを差し込む間は、手とマガジンの進み具合を合わせるため、ここでは滑らかにせずそのまま使う
                return (
                    a +
                    (b - a) *
                        (activeReloadAnim.phase === 'mag_in' && !isSniperEquipped
                            ? Math.min(1, Math.max(0, mix))
                            : poseMixEase(mix))
                );
            }
            offShoulderAngle = lerpKey('shoulderAngle');
            offShoulderYaw = lerpKey('shoulderYaw');
            offElbowAngle = lerpKey('elbowAngle');
            offElbowYaw = lerpKey('elbowYaw');
            offWristAngle = lerpKey('wristAngle');
            offWristYaw = lerpKey('wristYaw');
        } else if (null) {
            const v = glReloadHandPose(glEffT(null));
            offShoulderAngle = v[0];
            offShoulderYaw = v[1];
            offElbowAngle = v[2];
            offElbowYaw = v[3];
            offWristAngle = v[4];
            offWristYaw = v[5];
        } else if (null) {
            const v = crossbowReloadHandPose(null.t);
            offShoulderAngle = v[0];
            offShoulderYaw = v[1];
            offElbowAngle = v[2];
            offElbowYaw = v[3];
            offWristAngle = v[4];
            offWristYaw = v[5];
        } else if (null) {
            const v = rpgReloadHandPose(null.t);
            offShoulderAngle = v[0];
            offShoulderYaw = v[1];
            offElbowAngle = v[2];
            offElbowYaw = v[3];
            offWristAngle = v[4];
            offWristYaw = v[5];
        } else if (isPumpingThisMesh) {
            const restPose = {
                shoulderAngle: pcfg.offShoulderAngle,
                shoulderYaw: pcfg.offShoulderYaw,
                elbowAngle: pcfg.offElbowAngle,
                elbowYaw: pcfg.offElbowYaw,
                wristAngle: pcfg.offWristAngle,
                wristYaw: pcfg.offWristYaw,
            };

            const adsK = mesh === player && !state.thirdPerson ? adsBlend : 0;
            const nameA = shotgunActionSt.handFrom || 'pump_grab',
                nameB = shotgunActionSt.handTo || 'pump_grab';
            const mix = shotgunActionSt.handMix;
            const mixKey = (k) => {
                const a = shotgunActionSt.handFrom || adsK > 0 ? shotgunHandPoseValue(nameA, k, adsK) : restPose[k];
                const b = shotgunActionSt.handTo || adsK > 0 ? shotgunHandPoseValue(nameB, k, adsK) : restPose[k];
                return a + (b - a) * mix;
            };
            offShoulderAngle = mixKey('shoulderAngle');
            offShoulderYaw = mixKey('shoulderYaw');
            offElbowAngle = mixKey('elbowAngle');
            offElbowYaw = mixKey('elbowYaw');
            offWristAngle = mixKey('wristAngle');
            offWristYaw = mixKey('wristYaw');
        } else if (sickleSwingOffOverride) {
            offShoulderAngle = sickleSwingOffOverride.shoulderAngle;
            offShoulderYaw = sickleSwingOffOverride.shoulderYaw;
            offElbowAngle = sickleSwingOffOverride.elbowAngle;
            offElbowYaw = sickleSwingOffOverride.elbowYaw;
            offWristAngle = sickleSwingOffOverride.wristAngle;
            offWristYaw = sickleSwingOffOverride.wristYaw;
        } else if (fistPunchOffOverride) {
            offShoulderAngle = fistPunchOffOverride.shoulderAngle;
            offShoulderYaw = fistPunchOffOverride.shoulderYaw;
            offElbowAngle = fistPunchOffOverride.elbowAngle;
            offElbowYaw = fistPunchOffOverride.elbowYaw;
            offWristAngle = fistPunchOffOverride.wristAngle;
            offWristYaw = fistPunchOffOverride.wristYaw;
        } else if (fistInspectOffOverride) {
            offShoulderAngle = fistInspectOffOverride.shoulderAngle;
            offShoulderYaw = fistInspectOffOverride.shoulderYaw;
            offElbowAngle = fistInspectOffOverride.elbowAngle;
            offElbowYaw = fistInspectOffOverride.elbowYaw;
            offWristAngle = fistInspectOffOverride.wristAngle;
            offWristYaw = fistInspectOffOverride.wristYaw;
        } else if (medkitOffOverride) {
            offShoulderAngle = medkitOffOverride.shoulderAngle;
            offShoulderYaw = medkitOffOverride.shoulderYaw;
            offElbowAngle = medkitOffOverride.elbowAngle;
            offElbowYaw = medkitOffOverride.elbowYaw;
            offWristAngle = medkitOffOverride.wristAngle;
            offWristYaw = medkitOffOverride.wristYaw;
        } else if (warhornCatchOffOverride) {
            offShoulderAngle = warhornCatchOffOverride.shoulderAngle;
            offShoulderYaw = warhornCatchOffOverride.shoulderYaw;
            offElbowAngle = warhornCatchOffOverride.elbowAngle;
            offElbowYaw = warhornCatchOffOverride.elbowYaw;
            offWristAngle = warhornCatchOffOverride.wristAngle;
            offWristYaw = warhornCatchOffOverride.wristYaw;
        } else if (sickleDashOffOverride) {
            offShoulderAngle = sickleDashOffOverride.shoulderAngle;
            offShoulderYaw = sickleDashOffOverride.shoulderYaw;
            offElbowAngle = sickleDashOffOverride.elbowAngle;
            offElbowYaw = sickleDashOffOverride.elbowYaw;
            offWristAngle = sickleDashOffOverride.wristAngle;
            offWristYaw = sickleDashOffOverride.wristYaw;
        } else if (isKatanaEquipped) {
            const idlePose = offHandIdlePoseFor(offHandIdx, true);
            offShoulderAngle = idlePose.shoulderAngle;
            offShoulderYaw = idlePose.shoulderYaw;
            offElbowAngle = idlePose.elbowAngle;
            offElbowYaw = idlePose.elbowYaw;
            offWristAngle = idlePose.wristAngle;
            offWristYaw = idlePose.wristYaw;
        } else if (isRevolverEquipped) {
            const idlePose = offHandIdlePoseFor(offHandIdx);
            offShoulderAngle = idlePose.shoulderAngle;
            offShoulderYaw = idlePose.shoulderYaw;
            offElbowAngle = idlePose.elbowAngle;
            offElbowYaw = idlePose.elbowYaw;
            offWristAngle = idlePose.wristAngle;
            offWristYaw = idlePose.wristYaw;
        } else if (isFlareEquipped) {
            const idlePose = offHandIdlePoseFor(offHandIdx);
            offShoulderAngle = idlePose.shoulderAngle;
            offShoulderYaw = idlePose.shoulderYaw;
            offElbowAngle = idlePose.elbowAngle;
            offElbowYaw = idlePose.elbowYaw;
            offWristAngle = idlePose.wristAngle;
            offWristYaw = ONE_HAND_OFFHAND_IDLE.wristYaw;
        } else if (isShotgunEquipped && mesh === player && !state.thirdPerson && adsBlend > 0.0001) {
            offShoulderAngle = shotgunHandPoseValue('pump_grab', 'shoulderAngle', adsBlend);
            offShoulderYaw = shotgunHandPoseValue('pump_grab', 'shoulderYaw', adsBlend);
            offElbowAngle = shotgunHandPoseValue('pump_grab', 'elbowAngle', adsBlend);
            offElbowYaw = shotgunHandPoseValue('pump_grab', 'elbowYaw', adsBlend);
            offWristAngle = shotgunHandPoseValue('pump_grab', 'wristAngle', adsBlend);
            offWristYaw = shotgunHandPoseValue('pump_grab', 'wristYaw', adsBlend);
        } else {
            offShoulderAngle = pcfg.offShoulderAngle;
            offShoulderYaw = pcfg.offShoulderYaw;
            offElbowAngle = pcfg.offElbowAngle;
            offElbowYaw = pcfg.offElbowYaw;
            offWristAngle = pcfg.offWristAngle;
            offWristYaw = pcfg.offWristYaw;
        }

        if (runCarryKind === 'dagger' && runEase > 0.001) {
            offShoulderAngle -= runSwingOf(offHandIdx) * RUN_CARRY_DAGGER_SWING * runEase;
        } else if (runCarryKind === 'secondary' && runEase > 0.001) {
            // 脚と逆に振る(同じ側の脚が後ろへ行く時に前へ)。sw>0で前、後ろへ振った時は肘を少し深く曲げる
            const sw = runSwingOf(offHandIdx);
            const k = runEase;
            const yawSign = offHandIdx === HAND_IDX_RIGHT ? 1 : -1;
            const back = Math.max(0, -sw);
            const swing = {
                shoulderAngle: RUN_CARRY_SWING.base - sw * RUN_CARRY_SWING.shoulder,
                shoulderYaw: 0.1 * yawSign,
                elbowAngle: RUN_CARRY_SWING.elbow - back * RUN_CARRY_SWING.elbowBack,
                elbowYaw: 0,
                wristAngle: 0.1,
                wristYaw: 0,
            };
            offShoulderAngle += (swing.shoulderAngle - offShoulderAngle) * k;
            offShoulderYaw += (swing.shoulderYaw - offShoulderYaw) * k;
            offElbowAngle += (swing.elbowAngle - offElbowAngle) * k;
            offElbowYaw += (swing.elbowYaw - offElbowYaw) * k;
            offWristAngle += (swing.wristAngle - offWristAngle) * k;
            offWristYaw += (swing.wristYaw - offWristYaw) * k;
        }

        const offT = runSnap
            ? 1
            : isKatanaEquipped && katanaSwingActive
              ? smoothK(delta, acfg.poseSpeed * 0.5)
              : fistPunchActive
                ? smoothK(delta, acfg.poseSpeed * 1.8)
                : sickleSwingActive
                  ? 1
                  : isPumpingThisMesh || medkitOffOverride || null
                    ? 1
                    : isReloadingThisMesh || sickleDashActive
                      ? smoothK(delta, acfg.poseSpeed * 1.4)
                      : t;

        data.armPivots[offHandIdx].rotation.x += (offShoulderAngle - data.armPivots[offHandIdx].rotation.x) * offT;
        data.armPivots[offHandIdx].rotation.y += (offShoulderYaw - data.armPivots[offHandIdx].rotation.y) * offT;
        data.armElbows[offHandIdx].rotation.x += (offElbowAngle - data.armElbows[offHandIdx].rotation.x) * offT;
        data.armElbows[offHandIdx].rotation.y += (offElbowYaw - data.armElbows[offHandIdx].rotation.y) * offT;
        data.armWrists[offHandIdx].rotation.x += (offWristAngle - data.armWrists[offHandIdx].rotation.x) * offT;
        data.armWrists[offHandIdx].rotation.y += (offWristYaw - data.armWrists[offHandIdx].rotation.y) * offT;

        if (data.heldGun && data.heldGun.parent === data.gunAttachPoints[mainHandIdx]) {
            const gunAttach = data.gunAttachPoints[mainHandIdx];

            mesh.updateMatrixWorld(true);
            const attachWorldQuat = _poseQ.attach;
            gunAttach.getWorldQuaternion(attachWorldQuat);

            const desiredWorldQuat = computeGunForwardWorldQuat(mesh.rotation.y, data.gunAimPitch || 0, _poseQ.desired);
            // 走りの持ち方: セカンダリは銃口を上、プライマリは左上(右手持ちの武器は右上)へ
            const runGunK = runCarryKind === 'secondary' || runCarryKind === 'primary' ? runEase : 0;
            if (runGunK > 0.001) {
                const prim = runCarryKind === 'primary';
                const yawOfs = prim ? RUN_CARRY_PRIMARY_GUN_YAW * (runMirror ? -1 : 1) : 0;
                const runQ = computeGunForwardWorldQuat(
                    mesh.rotation.y + yawOfs,
                    prim ? RUN_CARRY_PRIMARY_GUN_PITCH : RUN_CARRY_GUN_PITCH,
                    _poseQ.tmp
                );
                desiredWorldQuat.slerp(runQ, runGunK);
            }
            const targetLocalQuat = _poseQ.target.copy(attachWorldQuat).invert().multiply(desiredWorldQuat);

            if (warhornTilt) {
                targetLocalQuat.multiply(
                    _poseQ.tmp.setFromEuler(
                        _poseE.set(-warhornTilt.pitch, warhornTilt.yaw, warhornTilt.roll || 0, 'YXZ')
                    )
                );
            }

            const sightBlend = mesh === player ? adsBlend : 0;
            if (sightBlend > 0.0001) {
                const line = getAdsSightLine(data.heldGun);
                if (line) {
                    const fix = _poseQ.tmp.identity().slerp(line.fix, sightBlend);
                    targetLocalQuat.multiply(fix);
                }
            }

            if (Math.abs(fpRecoilPitch) > 0.0001) {
                const recoilQuat = _poseQ.tmp.setFromAxisAngle(_AXIS_X, fpRecoilPitch);
                targetLocalQuat.multiply(recoilQuat);
            }

            const flareDrawSpinNow =
                isFlareEquipped && meshEquipAnim && meshEquipAnim.flareSpin && meshEquipAnim.state === 'draw';
            if (equipBlend < 0.999 && !flareDrawSpinNow) {
                const equipPitch =
                    (1 - equipBlend) *
                    (isKnifeEquipped || isSickleEquipped || isThrowableEquipped
                        ? EQUIP_GUN_PITCH.knife
                        : isAREquipped
                          ? EQUIP_GUN_PITCH.ar
                          : isSniperEquipped
                            ? EQUIP_GUN_PITCH.rifle
                            : EQUIP_GUN_PITCH.glock);
                targetLocalQuat.multiply(_poseQ.tmp.setFromAxisAngle(_AXIS_X, equipPitch));
            }

            const activeGunTilt =
                mesh === player ? reloadGunTilt : remoteEntryForMesh ? remoteEntryForMesh.reloadGunTilt : 0;

            if (data.slideGunTilt === undefined) data.slideGunTilt = 0;
            const slideTiltMax = isFlareEquipped
                ? SLIDE_GUN_TILT_MAX_FLARE
                : isRifleEquipped
                  ? SLIDE_GUN_TILT_MAX_RIFLE
                  : SLIDE_GUN_TILT_MAX;
            const slideTiltTarget = data.isAiming && airState.sliding ? slideTiltMax : 0;
            data.slideGunTilt += (slideTiltTarget - data.slideGunTilt) * smoothK(delta, SLIDE_GUN_TILT_SPEED);
            const totalGunTilt = activeGunTilt + data.slideGunTilt;
            if (Math.abs(totalGunTilt) > 0.0001) {
                const tiltQuat = _poseQ.tmp.setFromAxisAngle(_AXIS_Z, totalGunTilt);
                targetLocalQuat.multiply(tiltQuat);
            }

            data.heldGun.quaternion.copy(targetLocalQuat);

            data.gunDesiredWorldQuat = (data.gunDesiredWorldQuat || new THREE.Quaternion())
                .copy(attachWorldQuat)
                .multiply(targetLocalQuat);

            if (isSickleEquipped) {
                data.heldGun.quaternion.copy(SICKLE_GRIP_LOCAL_Q);
                data.gunDesiredWorldQuat = null;
            }

            let gunLocalX = 0,
                gunLocalY = 0,
                gunLocalZ = 0;
            if (rifleBoltPr !== null) {
                const anchorWorld = data.aimPitchPivot.localToWorld(_poseV.copy(RIFLE_GRIP_BODY_ANCHOR));
                const anchorLocal = gunAttach.worldToLocal(anchorWorld);
                gunLocalX = anchorLocal.x;
                gunLocalY = anchorLocal.y;
                gunLocalZ = anchorLocal.z;
            }
            if (runCarryKind === 'primary' && runEase > 0.001) {
                // 銃の元(グリップ)を右手(空いている手)の位置へ。持つ手の中での位置に直してから寄せる。
                // 両手が銃の上で前後を入れ替わるので、先に右手がグリップを掴み(進み具合の最初の3割)、
                // あとは右手に付いたまま左手が銃身へ移る。戻る時は逆に、最後の3割で左手へ戻す
                const rh = gunAttach.worldToLocal(data.gunAttachPoints[offHandIdx].getWorldPosition(_poseV));
                const kb = Math.min(1, data.runPoseBlend / RUN_CARRY_GRIP_FIRST),
                    k = kb * kb * (3 - 2 * kb);
                gunLocalX += (rh.x - gunLocalX) * k;
                gunLocalY += (rh.y - gunLocalY) * k;
                gunLocalZ += (rh.z - gunLocalZ) * k;
            }
            data.heldGun.position.set(gunLocalX + fpGunBob.x, gunLocalY + fpGunBob.y, gunLocalZ + fpGunBob.z);
        }
    } else {
        data.armElbows[0].rotation.x += (0 - data.armElbows[0].rotation.x) * smoothK(delta, cfg.returnSpeed);
        data.armElbows[1].rotation.x += (0 - data.armElbows[1].rotation.x) * smoothK(delta, cfg.returnSpeed);
        data.armElbows[0].rotation.y += (0 - data.armElbows[0].rotation.y) * smoothK(delta, cfg.returnSpeed);
        data.armElbows[1].rotation.y += (0 - data.armElbows[1].rotation.y) * smoothK(delta, cfg.returnSpeed);
        data.armPivots[0].rotation.y += (0 - data.armPivots[0].rotation.y) * smoothK(delta, cfg.returnSpeed);
        data.armPivots[1].rotation.y += (0 - data.armPivots[1].rotation.y) * smoothK(delta, cfg.returnSpeed);
        data.armWrists[0].rotation.x += (0 - data.armWrists[0].rotation.x) * smoothK(delta, cfg.returnSpeed);
        data.armWrists[1].rotation.x += (0 - data.armWrists[1].rotation.x) * smoothK(delta, cfg.returnSpeed);
        data.armWrists[0].rotation.y += (0 - data.armWrists[0].rotation.y) * smoothK(delta, cfg.returnSpeed);
        data.armWrists[1].rotation.y += (0 - data.armWrists[1].rotation.y) * smoothK(delta, cfg.returnSpeed);

        data.armWrists[1].rotation.z += (0 - data.armWrists[1].rotation.z) * smoothK(delta, cfg.returnSpeed);
    }

    if (isFistEquipped && fistPunchActive && fistPunchState) {
        const bt = sampleFistBodyTwist(fistPunchState.progress);
        const twistSign = fistPunchState.stage % 2 === 0 ? 1 : -1;
        const fpTwistScale = kvFp(mesh) ? 0.45 : 1.0;
        const t2 = smoothK(delta, 18);
        data.upperBody.rotation.y += (bt.twist * twistSign * fpTwistScale - data.upperBody.rotation.y) * t2;
    }

    if (isKatanaEquipped && airState.onGround && katanaSwingActive) {
        const t2 = smoothK(delta, 16);
        const ktEntry3 = mesh === player ? null : findRemoteEntryByMesh(mesh);
        const kt3 = mesh === player ? katanaAttack : ktEntry3 ? ktEntry3.katanaAttack : null;
        const bt = sampleKatanaBodyTwist(kt3 ? kt3.stage : 0, kt3 ? kt3.progress : 0);
        const fpTwistScale = kvFp(mesh) ? 0.5 : 1.0;
        data.upperBody.rotation.y += (bt.twist * fpTwistScale - data.upperBody.rotation.y) * t2;
        data.upperBody.rotation.x += (bt.lean - data.upperBody.rotation.x) * t2;
        data.upperBody.rotation.z += (bt.roll - data.upperBody.rotation.z) * t2;
        data.upperBody.position.y += (data.baseUpperBodyY - bt.drop - data.upperBody.position.y) * t2;

        const stepPower = Math.sin(Math.min(1, kt3 ? kt3.progress : 0) * Math.PI) * 0.5;
        const frontLeg = kt3 && (kt3.stage === 1 || kt3.stage === 3) ? 1 : 0;
        const backLeg = 1 - frontLeg;
        data.legHips[frontLeg].rotation.x += (0.36 * stepPower - data.legHips[frontLeg].rotation.x) * t2;
        data.legHips[backLeg].rotation.x += (-0.2 * stepPower - data.legHips[backLeg].rotation.x) * t2;
        data.legKnees[frontLeg].rotation.x += (-0.22 * stepPower - data.legKnees[frontLeg].rotation.x) * t2;
        data.legKnees[backLeg].rotation.x += (-0.38 * stepPower - data.legKnees[backLeg].rotation.x) * t2;
        return;
    }
    const twA =
        wKey !== 'trowel' ? null : mesh === player ? trowelState.anim : (findRemoteEntryByMesh(mesh) || {}).trowelAnim;
    if (twA && twA.active && twA.kind === 'swing') {
        // トロウル: 鎌と同じ体のひねり
        const t2 = smoothK(delta, 16),
            p = trowelAnimP(twA),
            bt = sampleSickleBodyTwist(twA.stage, p),
            f = twA.stage === 1 ? 1 : 0,
            b = 1 - f,
            w = airState.onGround ? Math.sin(p * Math.PI) * 0.5 : 0;
        if (kvFp(mesh)) {
            bt.twist *= SICKLE_FP_TWIST;
            bt.roll *= SICKLE_FP_TWIST;
        }
        data.upperBody.rotation.y += (bt.twist - data.upperBody.rotation.y) * t2;
        data.upperBody.rotation.x += (bt.lean - data.upperBody.rotation.x) * t2;
        data.upperBody.rotation.z += (bt.roll - data.upperBody.rotation.z) * t2;
        data.upperBody.position.y += (data.baseUpperBodyY - bt.drop - data.upperBody.position.y) * t2;
        data.legHips[f].rotation.x += (0.38 * w - data.legHips[f].rotation.x) * t2;
        data.legHips[b].rotation.x += (-0.22 * w - data.legHips[b].rotation.x) * t2;
        data.legKnees[f].rotation.x += (-0.22 * w - data.legKnees[f].rotation.x) * t2;
        data.legKnees[b].rotation.x += (-0.4 * w - data.legKnees[b].rotation.x) * t2;
        return;
    }
    if (isSickleEquipped && (sickleSwingActive || (sickleDashActive && airState.onGround))) {
        const t2 = smoothK(delta, 16);
        if (sickleSwingActive) {
            const skEntry3 = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const sk3 = mesh === player ? sickleAttack : skEntry3 ? skEntry3.sickleAttack : null;
            const dsw3 = sickleDsw(sk3),
                prog3 = dsw3 >= 0 ? dsw3 : sk3 ? sk3.progress : 0,
                bt = sampleSickleBodyTwist(
                    dsw3 >= 0 ? 2 : sk3 ? sk3.stage : 0,
                    dsw3 >= 0 ? Math.min(1, dsw3 + 0.11) : prog3
                );
            if (dsw3 >= 0) bt.lean += 0.22 * Math.sin(Math.PI * dsw3); // 前へ踏み込む

            if (kvFp(mesh)) {
                bt.twist *= SICKLE_FP_TWIST;
                bt.roll *= SICKLE_FP_TWIST;
            }

            data.upperBody.rotation.y += (bt.twist - data.upperBody.rotation.y) * t2;
            data.upperBody.rotation.x += (bt.lean - data.upperBody.rotation.x) * t2;
            data.upperBody.rotation.z += (bt.roll - data.upperBody.rotation.z) * t2;
            data.upperBody.position.y += (data.baseUpperBodyY - bt.drop - data.upperBody.position.y) * t2;

            const stepPower = airState.onGround ? Math.sin(Math.min(1, prog3) * Math.PI) * (dsw3 >= 0 ? 1.5 : 0.5) : 0;
            if (sk3 && sk3.stage === 2 && dsw3 < 0) {
                data.legHips[0].rotation.x += (0.3 * stepPower - data.legHips[0].rotation.x) * t2;
                data.legHips[1].rotation.x += (0.3 * stepPower - data.legHips[1].rotation.x) * t2;
                data.legKnees[0].rotation.x += (-0.35 * stepPower - data.legKnees[0].rotation.x) * t2;
                data.legKnees[1].rotation.x += (-0.35 * stepPower - data.legKnees[1].rotation.x) * t2;
            } else {
                const frontLeg = sk3 && sk3.stage === 1 ? 1 : 0;
                const backLeg = 1 - frontLeg;
                data.legHips[frontLeg].rotation.x += (0.38 * stepPower - data.legHips[frontLeg].rotation.x) * t2;
                data.legHips[backLeg].rotation.x += (-0.22 * stepPower - data.legHips[backLeg].rotation.x) * t2;
                data.legKnees[frontLeg].rotation.x += (-0.22 * stepPower - data.legKnees[frontLeg].rotation.x) * t2;
                data.legKnees[backLeg].rotation.x += (-0.4 * stepPower - data.legKnees[backLeg].rotation.x) * t2;
            }
        } else if (sickleDashActive) {
            const skEntry4 = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const dashData = mesh === player ? sickleAttack : skEntry4 ? skEntry4.sickleAttack : null;
            const dashT = dashData ? dashData.dashT || 0 : 0;
            const dc = SICKLE_DASH_BODY_CONFIG;
            const dashPhase = dashT * dc.bobSpeed;
            data.upperBody.rotation.x += (dc.lean - data.upperBody.rotation.x) * t2;
            data.upperBody.rotation.z += (Math.sin(dashPhase) * dc.rollAmount - data.upperBody.rotation.z) * t2;
            data.upperBody.rotation.y += (0 - data.upperBody.rotation.y) * t2;
            data.upperBody.position.y +=
                (data.baseUpperBodyY + Math.abs(Math.sin(dashPhase)) * dc.bobHeight - data.upperBody.position.y) * t2;
            const dashSwingL = Math.sin(dashPhase);
            const dashSwingR = Math.sin(dashPhase + Math.PI);
            data.legHips[0].rotation.x += (dashSwingL * 0.75 - data.legHips[0].rotation.x) * t2;
            data.legHips[1].rotation.x += (dashSwingR * 0.75 - data.legHips[1].rotation.x) * t2;
            data.legKnees[0].rotation.x += (Math.max(0, -dashSwingL) * -0.9 - data.legKnees[0].rotation.x) * t2;
            data.legKnees[1].rotation.x += (Math.max(0, -dashSwingR) * -0.9 - data.legKnees[1].rotation.x) * t2;
        }
        return;
    } else if (!fistPunchActive && Math.abs(data.upperBody.rotation.y) > 0.0001) {
        data.upperBody.rotation.y += (0 - data.upperBody.rotation.y) * smoothK(delta, 10);
    }

    if (data.landSquatT === undefined) data.landSquatT = 1;
    if (airState.justLanded) data.landSquatT = 0;
    // 着地音: 空中に一定時間いたあと接地した瞬間(自分も他人も同じ判定。他人はjustLandedが来ないので時間で見る)
    if (!airState.onGround) data._fsAir = (data._fsAir || 0) + delta;
    else {
        if (data._fsAir > 0.26 && !airState.sitting) footstepLandFor(mesh);
        data._fsAir = 0;
    }
    if (data.landSquatT < 1) data.landSquatT = Math.min(1, data.landSquatT + delta / jcfg.landDuration);

    const landPhase = data.landSquatT;
    const landSquat = landPhase < 1 ? Math.sin(landPhase * Math.PI) * jcfg.landSquatDepth * (1 - landPhase * 0.3) : 0;

    if (!airState.sliding) {
        data._fsSliding = false;
        if (data._slideVoice) {
            slideVoiceStop(data._slideVoice);
            data._slideVoice = null;
        }
    }

    if (airState.sitting) {
        data.walkPhase = 0;
        data.walkMoving = false;
        data.walkWeight = 0;
        const t = smoothK(delta, SIT_POSE.poseSpeed);
        data.legHips[0].rotation.x += (SIT_POSE.hip - data.legHips[0].rotation.x) * t;
        data.legHips[1].rotation.x += (SIT_POSE.hip - data.legHips[1].rotation.x) * t;
        data.legKnees[0].rotation.x += (SIT_POSE.knee - data.legKnees[0].rotation.x) * t;
        data.legKnees[1].rotation.x += (SIT_POSE.knee - data.legKnees[1].rotation.x) * t;
        if (!data.isAiming) {
            data.armPivots[0].rotation.x += (SIT_POSE.arm - data.armPivots[0].rotation.x) * t;
            data.armPivots[1].rotation.x += (SIT_POSE.arm - data.armPivots[1].rotation.x) * t;
        }
        data.upperBody.position.y += (data.baseUpperBodyY - data.upperBody.position.y) * t;
        data.upperBody.rotation.z += (0 - data.upperBody.rotation.z) * t;
        data.upperBody.rotation.x += (0 - data.upperBody.rotation.x) * t;
        return;
    }

    if (airState.sliding) {
        slideScrapeTick(mesh, data, delta);

        data.walkPhase = 0;
        data.walkMoving = false;
        data.walkWeight = 0;
        const t = smoothK(delta, SLIDE_ANIM_CONFIG.poseSpeed);
        const s = SLIDE_ANIM_CONFIG;

        data.legHips[0].rotation.x += (s.hipAngle - data.legHips[0].rotation.x) * t;
        data.legHips[1].rotation.x += (s.backHipAngle - data.legHips[1].rotation.x) * t;
        data.legKnees[0].rotation.x += (0 - data.legKnees[0].rotation.x) * t;
        data.legKnees[1].rotation.x += (-s.kneeBend - data.legKnees[1].rotation.x) * t;
        if (!data.isAiming) {
            data.armPivots[0].rotation.x += (-s.armForward - data.armPivots[0].rotation.x) * t;
            data.armPivots[1].rotation.x += (s.armForward - data.armPivots[1].rotation.x) * t;
        }

        data.upperBody.position.y += (data.baseUpperBodyY - s.squatDrop - data.upperBody.position.y) * t;
        data.upperBody.rotation.z += (0 - data.upperBody.rotation.z) * t;
        data.upperBody.rotation.x += (-s.lean - data.upperBody.rotation.x) * t;
        return;
    }

    if (airState.onGround && airState.crouching) {
        const c = CROUCH_ANIM_CONFIG;
        const t = smoothK(delta, c.poseSpeed);
        const moving = movedDist > 0.0001;

        if (moving) {
            data.walkPhase += (movedDist * cfg.stepsPerSecond * Math.PI * 2) / 1.4;
            footstepPhaseTick(mesh, data, 'crouch');
            const swing = Math.sin(data.walkPhase) * cfg.legSwingAngle * c.walkAnimScale;
            const kneeLift = Math.max(0, Math.sin(data.walkPhase + Math.PI / 2)) * cfg.kneeBendAngle * c.walkAnimScale;
            data.legHips[0].rotation.x += (c.walkHipAngle + swing - data.legHips[0].rotation.x) * t;
            data.legHips[1].rotation.x += (c.walkHipAngle - swing - data.legHips[1].rotation.x) * t;
            data.legKnees[0].rotation.x +=
                (-(c.walkKneeBend + kneeLift * Math.max(0, Math.sin(data.walkPhase))) - data.legKnees[0].rotation.x) *
                t;
            data.legKnees[1].rotation.x +=
                (-(c.walkKneeBend + kneeLift * Math.max(0, -Math.sin(data.walkPhase))) - data.legKnees[1].rotation.x) *
                t;
            if (!data.isAiming) {
                data.armPivots[0].rotation.x += (-swing * 0.6 - data.armPivots[0].rotation.x) * t;
                data.armPivots[1].rotation.x += (swing * 0.6 - data.armPivots[1].rotation.x) * t;
            }
        } else {
            data.walkPhase = 0;
            data.walkMoving = false;
            data.walkWeight = 0;
            data.legHips[0].rotation.x += (c.hipAngle - data.legHips[0].rotation.x) * t;
            data.legHips[1].rotation.x += (c.hipAngle - data.legHips[1].rotation.x) * t;
            data.legKnees[0].rotation.x += (-c.kneeBend - data.legKnees[0].rotation.x) * t;
            data.legKnees[1].rotation.x += (-c.kneeBend - data.legKnees[1].rotation.x) * t;
            if (!data.isAiming) {
                data.armPivots[0].rotation.x += (0 - data.armPivots[0].rotation.x) * t;
                data.armPivots[1].rotation.x += (0 - data.armPivots[1].rotation.x) * t;
            }
        }

        data.upperBody.position.y += (data.baseUpperBodyY - c.squatDrop - data.upperBody.position.y) * t;
        data.upperBody.rotation.z += (0 - data.upperBody.rotation.z) * t;
        data.upperBody.rotation.x += (-c.lean - data.upperBody.rotation.x) * t;
        return;
    }

    if (!airState.onGround) {
        data.walkPhase = 0;
        data.walkMoving = false;
        data.walkWeight = 0;
        const t = smoothK(delta, jcfg.poseSpeed);
        const rising = airState.velocityY > 0.2;

        const targetHip = rising ? jcfg.riseHipAngle : jcfg.fallHipAngle;
        const targetKnee = rising ? jcfg.riseKneeAngle : jcfg.fallKneeAngle;
        const targetArm = rising ? jcfg.riseArmAngle : jcfg.fallArmAngle;

        data.legHips[0].rotation.x += (targetHip - data.legHips[0].rotation.x) * t;
        data.legHips[1].rotation.x += (targetHip - data.legHips[1].rotation.x) * t;
        data.legKnees[0].rotation.x += (-targetKnee - data.legKnees[0].rotation.x) * t;
        data.legKnees[1].rotation.x += (-targetKnee - data.legKnees[1].rotation.x) * t;
        if (!data.isAiming) {
            data.armPivots[0].rotation.x += (-targetArm - data.armPivots[0].rotation.x) * t;
            data.armPivots[1].rotation.x += (-targetArm - data.armPivots[1].rotation.x) * t;
        }

        data.upperBody.position.y += (data.baseUpperBodyY - data.upperBody.position.y) * t;
        data.upperBody.rotation.z += (0 - data.upperBody.rotation.z) * t;
        const targetLean = rising ? -jcfg.riseLean : jcfg.fallLean;
        data.upperBody.rotation.x += (targetLean - data.upperBody.rotation.x) * t;
        return;
    }

    if (data.walkMoving === undefined) data.walkMoving = false;
    if (data.walkMoving) {
        if (movedDist < 0.0002) data.walkMoving = false;
    } else {
        if (movedDist > 0.0006) data.walkMoving = true;
    }
    const isMoving = data.walkMoving;

    if (data.walkWeight === undefined) data.walkWeight = 0;
    const walkWeightTarget = isMoving ? 1 : 0;
    data.walkWeight += (walkWeightTarget - data.walkWeight) * smoothK(delta, isMoving ? 14 : cfg.returnSpeed);
    if (Math.abs(data.walkWeight - walkWeightTarget) < 0.0005) data.walkWeight = walkWeightTarget;
    const ww = data.walkWeight;

    if (isMoving) {
        data.walkPhase += delta * cfg.stepsPerSecond * Math.PI * 2 * (0.55 + 0.45 * ww);
        if (ww > 0.6) footstepPhaseTick(mesh, data, airState.isRunning ? 'run' : 'walk');
    } else if (data.walkPhase !== 0 && ww > 0.02) {
        const nearest = Math.round(data.walkPhase / Math.PI) * Math.PI;
        data.walkPhase += (nearest - data.walkPhase) * smoothK(delta, 6);
    } else {
        data.walkPhase = 0;
    }

    {
        const phase = data.walkPhase;

        const rawSwingL = Math.sin(phase);
        const rawSwingR = Math.sin(phase + Math.PI);
        const shapeSwing = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.82);
        const swingL = shapeSwing(rawSwingL) * ww;
        const swingR = shapeSwing(rawSwingR) * ww;

        const kneeBendL = Math.max(0, -Math.sin(phase - 0.35)) * ww;
        const kneeBendR = Math.max(0, -Math.sin(phase + Math.PI - 0.35)) * ww;

        const squatKnee = landSquat > 0.001 ? (landSquat / jcfg.landSquatDepth) * jcfg.landKneeAngle : 0;

        const tgtHipL = swingL * cfg.legSwingAngle;
        const tgtHipR = swingR * cfg.legSwingAngle;
        const tgtKneeL = -kneeBendL * cfg.kneeBendAngle - squatKnee * (1 - ww);
        const tgtKneeR = -kneeBendR * cfg.kneeBendAngle - squatKnee * (1 - ww);

        const followSpeed = 10 + 10 * ww;
        const tf = smoothK(delta, followSpeed);
        data.legHips[0].rotation.x += (tgtHipL - data.legHips[0].rotation.x) * tf;
        data.legHips[1].rotation.x += (tgtHipR - data.legHips[1].rotation.x) * tf;
        data.legKnees[0].rotation.x += (tgtKneeL - data.legKnees[0].rotation.x) * tf;
        data.legKnees[1].rotation.x += (tgtKneeR - data.legKnees[1].rotation.x) * tf;

        if (!data.isAiming) {
            const armAngle = -swingL * cfg.armSwingAngle;
            data.armPivots[0].rotation.x += (armAngle - data.armPivots[0].rotation.x) * tf;
            data.armPivots[1].rotation.x += (-armAngle - data.armPivots[1].rotation.x) * tf;
        }

        const bounce = Math.abs(Math.sin(phase)) * cfg.bounceHeight * ww;
        const tgtBodyY = data.baseUpperBodyY + bounce - landSquat;
        const tgtRoll = Math.sin(phase) * cfg.bodyRollAngle * ww;
        const tgtLean = cfg.forwardLean * ww;
        const bf = smoothK(delta, 14);
        data.upperBody.position.y += (tgtBodyY - data.upperBody.position.y) * bf;
        data.upperBody.rotation.z += (tgtRoll - data.upperBody.rotation.z) * bf;
        data.upperBody.rotation.x += (tgtLean - data.upperBody.rotation.x) * bf;
    }
}

function sickleRigFor(mesh) {
    const d = mesh.userData;
    if (!d || !d.heldGun || sickleKind(weaponKeyOfModel(d.heldGun)) !== 'sickle') return null;
    const anim = mesh === player ? equipAnim : (findRemoteEntryByMesh(mesh) || {}).equipAnim || null;
    const k = 1 - (anim ? anim.blend : 1);
    const e = k * k * (3 - 2 * k);
    const fp = kvFp(mesh) ? 1 : 0;
    // 三人称は体のひねりも足されるので腕ごと回す量は控えめに。一人称は鎌が画面の端に残る所で止め、前へ出てくる肩の切り口が映らないよう腕の付け根を引く
    const c = sickleReapOf(mesh).cur,
        yaw = c[0] * (fp ? 0.72 : 0.8),
        back = fp * Math.abs(Math.sin(yaw));
    return {
        x: 0,
        y: SICKLE_DRAW_RIG.y * e + SICKLE_FP_RIG.y * fp + c[3] * (fp ? 0.5 : 1) - 0.07 * back,
        z: SICKLE_DRAW_RIG.z * e + SICKLE_FP_RIG.z * fp + c[4] - 0.36 * back,
        yaw: yaw,
        roll: SICKLE_DRAW_RIG.roll * e + c[5],
    };
}
