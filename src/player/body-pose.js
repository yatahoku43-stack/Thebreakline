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
        if ((mesh === player && adsBlend > 0.01) || getGlockInspectStateFor(mesh)) {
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
    const runLegSw = Math.sin(data.walkPhase || 0);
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
                              : wKey === 'lance'
                                ? LANCE_ARM_STRETCH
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
    let katanaBlade = null;

    const csPose = wKey === 'chainsaw' ? chainsawPoseOf(mesh) : null;

    let fistPunchActive = false;
    let fistPunchOffOverride = null;
    let fistPunchState = null;

    let fistInspectOffOverride = null;

    let smokePinPullOffOverride = null;

    let satchelDetonateOffOverride = null;

    let warhornCatchOffOverride = null;

    let medkitOffOverride = null;

    let knifeBladeRoll = 0;

    let warhornTilt = null;
    let satchelTilt = null;

    let shieldTilt = null;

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
            const rst = rpgReloadStateOf(mesh);
            if (rst) {
                const k = rpgReloadTiltAmount(rst.t);
                rShoulderAngle += RPG_RELOAD_GUN.mainShoulder * k;
                rShoulderYaw += RPG_RELOAD_GUN.mainShoulderYaw * k;
                rElbowAngle += RPG_RELOAD_GUN.mainElbow * k;
            }
        }

        let knifeSwingActive = false;
        if (isKnifeEquipped) {
            const kEntry = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const ks = mesh === player ? knifeSwing : kEntry ? kEntry.knifeSwing : null;

            const kt = mesh === player ? knifeThrust : kEntry ? kEntry.knifeThrust : null;
            if (kt && kt.active) {
                const off = sampleKnifeThrust(kt.progress);
                rShoulderAngle += off.sAng;
                rShoulderYaw += off.sYaw;
                rElbowAngle += off.eAng;
                rWristAngle += off.wAng;
                rWristRoll = off.wRoll || 0;
                knifeBladeRoll = off.wRoll || 0;
                knifeSwingActive = true;
            } else if (ks && ks.active) {
                const off = sampleKnifeSwing(ks.progress);
                rShoulderAngle += off.sAng;
                rShoulderYaw += off.sYaw;
                rElbowAngle += off.eAng;
                rWristAngle += off.wAng;
                knifeSwingActive = true;
            }
        }

        let satchelDetonateActive = false;
        if (isThrowableEquipped && data.heldGun.userData.throwKind === 'satchel') {
            const sEntry = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const sd = mesh === player ? satchelDetonateAnim : sEntry ? sEntry.satchelDetonateAnim : null;
            if (sd && sd.active) satchelDetonateActive = true;
        }

        let knifeTossActive = false;
        if (isKnifeEquipped && meshEquipAnim && meshEquipAnim.knifeToss && meshEquipAnim.state === 'draw') {
            const tp = Math.min(1, meshEquipAnim.t / KNIFE_DRAW_TOSS.total);
            const off = sampleKnifeTossArm(tp);
            rShoulderAngle += off.sAng;
            rShoulderYaw += off.sYaw;
            rElbowAngle += off.eAng;
            rWristAngle += off.wAng;
            knifeTossActive = true;
        }

        if (isKatanaEquipped) {
            const ktEntry = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const kt = mesh === player ? katanaAttack : ktEntry ? ktEntry.katanaAttack : null;
            const kp = mesh === player ? katanaParry : ktEntry ? ktEntry.katanaParry : null;
            if (kt && kt.swinging) {
                const off = sampleKatanaSwing(kt.stage, kt.progress);
                rShoulderAngle += off.sAng;
                rElbowAngle += off.eAng;
                rWristAngle += off.wAng;

                if (mesh !== player || state.thirdPerson) {
                    rShoulderYaw += off.kx * KATANA_TP_ARM_GAIN.yaw;
                    rShoulderAngle -= off.ky * KATANA_TP_ARM_GAIN.pitch;
                }
                rWristRoll = off.wRoll || 0;
                katanaBlade = { bPitch: off.bPitch, bRoll: off.bRoll };
                katanaSwingActive = true;
            } else if (kp && kp.blend > 0.0001) {
                const b = kp.blend;
                rShoulderAngle += KATANA_PARRY_ARM.sAng * b;
                rElbowAngle += KATANA_PARRY_ARM.eAng * b;
                rWristAngle += KATANA_PARRY_ARM.wAng * b;
                katanaBlade = {
                    bPitch: KATANA_IDLE_BLADE.bPitch + (KATANA_PARRY_BLADE.bPitch - KATANA_IDLE_BLADE.bPitch) * b,
                    bRoll: KATANA_IDLE_BLADE.bRoll + (KATANA_PARRY_BLADE.bRoll - KATANA_IDLE_BLADE.bRoll) * b,
                };
            } else {
                katanaBlade = { bPitch: KATANA_IDLE_BLADE.bPitch, bRoll: KATANA_IDLE_BLADE.bRoll };
            }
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
        let flareSpinActive = false;
        let sickleWristRoll = 0;

        const flareReloadState = getFlareReloadStateFor(mesh, isFlareEquipped);

        const revolverReloadState = getRevolverReloadStateFor(mesh, isRevolverEquipped);
        const wildcatReloadState = getWildcatReloadStateFor(mesh, isWildcatEquipped);
        const revolverFanPhase = revolverReloadState ? null : getRevolverFanPhaseFor(mesh, isRevolverEquipped);

        if (isFlareEquipped && meshEquipAnim && meshEquipAnim.flareSpin && meshEquipAnim.state === 'draw') {
            const lift = flareDrawSpinLift(meshEquipAnim);
            if (lift > 0) {
                rShoulderAngle += FLARE_SPIN_ARM_OFFSET.sAng * lift;
                rShoulderYaw += FLARE_SPIN_ARM_OFFSET.sYaw * lift;
                rElbowAngle += FLARE_SPIN_ARM_OFFSET.eAng * lift;
                rWristAngle += FLARE_SPIN_ARM_OFFSET.wAng * lift;
                flareSpinActive = true;
            }
        }
        if (flareReloadState) {
            let lift = 0;
            if (flareReloadState.phase === 'spin') lift = Math.min(1, flareReloadState.progress / 0.18);
            else if (flareReloadState.phase === 'snap_close')
                lift = Math.max(0, (flareReloadState.progress - 0.6) / 0.4);
            else if (flareReloadState.phase === 'settle') lift = 1 - easeOutCubic(flareReloadState.progress);
            if (lift > 0) {
                rShoulderAngle += FLARE_SPIN_ARM_OFFSET.sAng * lift;
                rShoulderYaw += FLARE_SPIN_ARM_OFFSET.sYaw * lift;
                rElbowAngle += FLARE_SPIN_ARM_OFFSET.eAng * lift;
                rWristAngle += FLARE_SPIN_ARM_OFFSET.wAng * lift;
                flareSpinActive = true;
            }
        }

        if (csPose) {
            rShoulderAngle = csPose.main[0];
            rShoulderYaw = csPose.main[1];
            rElbowAngle = csPose.main[2];
            rElbowYaw = csPose.main[3];
            rWristAngle = csPose.main[4];
            rWristYaw = csPose.main[5];
        }

        const glMainSt = glReloadStateOf(mesh);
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
        if (revolverReloadState && revolverReloadState.isInspect) {
            const lift = revolverInspectLiftFor(revolverReloadState);
            if (lift > 0) {
                rShoulderAngle += REVOLVER_INSPECT_ARM_OFFSET.sAng * lift;
                rShoulderYaw += REVOLVER_INSPECT_ARM_OFFSET.sYaw * lift;
                rElbowAngle += REVOLVER_INSPECT_ARM_OFFSET.eAng * lift;
                rWristAngle += REVOLVER_INSPECT_ARM_OFFSET.wAng * lift;
            }
        }

        let throwActive = false;
        if (isThrowableEquipped) {
            const tEntry = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const ta = mesh === player ? throwAnim : tEntry ? tEntry.throwAnim : null;
            if (ta && ta.active && ta.phase === 'pin') {
                const off = samplePinPullOffArm(ta.progress);
                smokePinPullOffOverride = {
                    shoulderAngle: pcfg.offShoulderAngle + off.sAng,
                    shoulderYaw: pcfg.offShoulderYaw + off.sYaw,
                    elbowAngle: pcfg.offElbowAngle + off.eAng,
                    elbowYaw: pcfg.offElbowYaw,
                    wristAngle: pcfg.offWristAngle + off.wAng,
                    wristYaw: pcfg.offWristYaw,
                };
                throwActive = true;
            } else if (ta && ta.active) {
                const off = sampleThrowArm(ta.progress);
                rShoulderAngle += off.sAng;
                rShoulderYaw += off.sYaw;
                rElbowAngle += off.eAng;
                rWristAngle += off.wAng;
                throwActive = true;
            }
        }

        if (isThrowableEquipped && data.heldGun.userData.throwKind === 'satchel') {
            const sEntry = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const sd = mesh === player ? satchelDetonateAnim : sEntry ? sEntry.satchelDetonateAnim : null;
            if (sd && sd.active) {
                const off = sampleSatchelDetonate(sd.progress);
                satchelDetonateOffOverride = {
                    shoulderAngle: pcfg.offShoulderAngle + off.sAng,
                    shoulderYaw: pcfg.offShoulderYaw + off.sYaw,
                    elbowAngle: pcfg.offElbowAngle + off.eAng,
                    elbowYaw: pcfg.offElbowYaw,
                    wristAngle: pcfg.offWristAngle + off.wAng,
                    wristYaw: pcfg.offWristYaw,
                    wristRoll: off.wRoll || 0,
                };
            }
        }

        if (isThrowableEquipped && data.heldGun.userData.throwKind === 'satchel') {
            const si = satchelInspectAnimFor(mesh);
            if (si) satchelTilt = satchelInspectTiltFor(si) || SATCHEL_IDLE_TILT;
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

        if (isShieldEquipped) {
            const sa = shieldAnimFor(mesh);
            const tilt = { pitch: SHIELD_IDLE_TILT.pitch, yaw: SHIELD_IDLE_TILT.yaw, roll: SHIELD_IDLE_TILT.roll };
            if (sa && sa.bashing) {
                const off = sampleShieldBash(sa.bashProgress);
                rShoulderAngle += off.sAng;
                rElbowAngle += off.eAng;
                tilt.yaw += off.yaw;
                tilt.roll += off.roll;
            }
            shieldTilt = tilt;
        }

        if (runCarryKind === 'dagger' && runEase > 0.001) {
            rShoulderAngle -= runSwingOf(mainHandIdx) * RUN_CARRY_DAGGER_SWING * runEase;
        }

        const rT =
            runSnap ||
            knifeTossActive ||
            sickleSpinActive ||
            sickleSwingActive ||
            katanaSwingActive ||
            medkitActive ||
            csPose
                ? 1
                : rifleBoltPr !== null ||
                    knifeSwingActive ||
                    satchelDetonateActive ||
                    throwActive ||
                    sickleSwingActive ||
                    sickleDashActive ||
                    katanaSwingActive ||
                    flareSpinActive ||
                    fistPunchActive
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

        const glockInspectSt = isReloadingThisMesh ? null : getGlockInspectStateFor(mesh);

        const shotgunActionSt = getShotgunActionFor(mesh, isShotgunEquipped);
        const isPumpingThisMesh = !!shotgunActionSt;

        let offShoulderAngle, offShoulderYaw, offElbowAngle, offElbowYaw, offWristAngle, offWristYaw;
        if (isReloadingThisMesh || glockInspectSt) {
            const P = isAREquipped
                ? wKey === 'burst'
                    ? BURST_RELOAD_LEFT_HAND_POSES
                    : AR_RELOAD_LEFT_HAND_POSES
                : isSniperEquipped
                  ? RIFLE_RELOAD_LEFT_HAND_POSES
                  : RELOAD_LEFT_HAND_POSES;
            const pr = glockInspectSt ? glockInspectSt.progress : activeReloadAnim.progress || 0;
            let poseA, poseB, mix;
            if (glockInspectSt) {
                const bl = getGlockInspectLeftHandBlend(glockInspectSt);
                poseA = bl.a;
                poseB = bl.b;
                mix = bl.mix;
            } else if (activeReloadAnim.phase === 'tilt_in' || activeReloadAnim.phase === 'tilt_out') {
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
        } else if (wildcatReloadState) {
            const restPose = {
                shoulderAngle: pcfg.offShoulderAngle,
                shoulderYaw: pcfg.offShoulderYaw,
                elbowAngle: pcfg.offElbowAngle,
                elbowYaw: pcfg.offElbowYaw,
                wristAngle: pcfg.offWristAngle,
                wristYaw: pcfg.offWristYaw,
            };
            const bl = getWildcatReloadOffHandBlend(wildcatReloadState, restPose);
            const key = (pose, k) => (pose ? pose[k] : restPose[k]);
            const mixKey = (k) => {
                const a = key(bl.a, k),
                    b = key(bl.b, k);
                return a + (b - a) * poseMixEase(Math.min(1, Math.max(0, bl.mix)));
            };
            offShoulderAngle = mixKey('shoulderAngle');
            offShoulderYaw = mixKey('shoulderYaw');
            offElbowAngle = mixKey('elbowAngle');
            offElbowYaw = mixKey('elbowYaw');
            offWristAngle = mixKey('wristAngle');
            offWristYaw = mixKey('wristYaw');
        } else if (revolverReloadState) {
            const restPose = offHandIdlePoseFor(offHandIdx);
            const bl = getRevolverReloadOffHandBlend(revolverReloadState, restPose);
            const key = (pose, k) => (pose ? pose[k] : restPose[k]);
            const mixKey = (k) => {
                const a = key(bl.a, k),
                    b = key(bl.b, k);
                return a + (b - a) * poseMixEase(Math.min(1, Math.max(0, bl.mix)));
            };
            offShoulderAngle = mixKey('shoulderAngle');
            offShoulderYaw = mixKey('shoulderYaw');
            offElbowAngle = mixKey('elbowAngle');
            offElbowYaw = mixKey('elbowYaw');
            offWristAngle = mixKey('wristAngle');
            offWristYaw = mixKey('wristYaw');
        } else if (revolverFanPhase !== null) {
            const P = REVOLVER_HAND_POSES_L;
            const mix = poseMixEase(Math.min(1, Math.max(0, revolverFanPhase)));
            const mixKey = (k) => P.fan_up[k] + (P.fan_hit[k] - P.fan_up[k]) * mix;
            offShoulderAngle = mixKey('shoulderAngle');
            offShoulderYaw = mixKey('shoulderYaw');
            offElbowAngle = mixKey('elbowAngle');
            offElbowYaw = mixKey('elbowYaw');
            offWristAngle = mixKey('wristAngle');
            offWristYaw = mixKey('wristYaw');
        } else if (flareReloadState) {
            const restPose = ONE_HAND_OFFHAND_IDLE;
            const bl = getFlareReloadLeftHandBlend(flareReloadState, restPose);
            const key = (pose, k) => (pose ? pose[k] : restPose[k]);
            const mixKey = (k) => {
                const a = key(bl.a, k),
                    b = key(bl.b, k);
                return a + (b - a) * poseMixEase(bl.mix);
            };
            offShoulderAngle = mixKey('shoulderAngle');
            offShoulderYaw = mixKey('shoulderYaw');
            offElbowAngle = mixKey('elbowAngle');
            offElbowYaw = mixKey('elbowYaw');
            offWristAngle = mixKey('wristAngle');
            offWristYaw = mixKey('wristYaw');
        } else if (csPose) {
            offShoulderAngle = csPose.off[0];
            offShoulderYaw = csPose.off[1];
            offElbowAngle = csPose.off[2];
            offElbowYaw = csPose.off[3];
            offWristAngle = csPose.off[4];
            offWristYaw = csPose.off[5];
        } else if (glReloadStateOf(mesh)) {
            const v = glReloadHandPose(glEffT(glReloadStateOf(mesh)));
            offShoulderAngle = v[0];
            offShoulderYaw = v[1];
            offElbowAngle = v[2];
            offElbowYaw = v[3];
            offWristAngle = v[4];
            offWristYaw = v[5];
        } else if (uziReloadStateOf(mesh)) {
            const v = uziReloadHandPose(uziReloadStateOf(mesh).t);
            offShoulderAngle = v[0];
            offShoulderYaw = v[1];
            offElbowAngle = v[2];
            offElbowYaw = v[3];
            offWristAngle = v[4];
            offWristYaw = v[5];
        } else if (crossbowReloadStateOf(mesh)) {
            const v = crossbowReloadHandPose(crossbowReloadStateOf(mesh).t);
            offShoulderAngle = v[0];
            offShoulderYaw = v[1];
            offElbowAngle = v[2];
            offElbowYaw = v[3];
            offWristAngle = v[4];
            offWristYaw = v[5];
        } else if (rpgReloadStateOf(mesh)) {
            const v = rpgReloadHandPose(rpgReloadStateOf(mesh).t);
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
        } else if (smokePinPullOffOverride) {
            offShoulderAngle = smokePinPullOffOverride.shoulderAngle;
            offShoulderYaw = smokePinPullOffOverride.shoulderYaw;
            offElbowAngle = smokePinPullOffOverride.elbowAngle;
            offElbowYaw = smokePinPullOffOverride.elbowYaw;
            offWristAngle = smokePinPullOffOverride.wristAngle;
            offWristYaw = smokePinPullOffOverride.wristYaw;
        } else if (satchelDetonateOffOverride) {
            offShoulderAngle = satchelDetonateOffOverride.shoulderAngle;
            offShoulderYaw = satchelDetonateOffOverride.shoulderYaw;
            offElbowAngle = satchelDetonateOffOverride.elbowAngle;
            offElbowYaw = satchelDetonateOffOverride.elbowYaw;
            offWristAngle = satchelDetonateOffOverride.wristAngle;
            offWristYaw = satchelDetonateOffOverride.wristYaw;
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
                  : isPumpingThisMesh || medkitOffOverride || uziReloadStateOf(mesh) || glReloadStateOf(mesh) || csPose
                    ? 1
                    : isReloadingThisMesh || flareReloadState || sickleDashActive || satchelDetonateActive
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

            if (katanaBlade) {
                targetLocalQuat.multiply(
                    _poseQ.tmp.setFromEuler(_poseE.set(katanaBlade.bPitch, 0, katanaBlade.bRoll, 'ZYX'))
                );
            }

            if (shieldTilt) {
                targetLocalQuat.multiply(
                    _poseQ.tmp.setFromEuler(_poseE.set(-shieldTilt.pitch, shieldTilt.yaw, shieldTilt.roll, 'YXZ'))
                );
            }

            if (warhornTilt) {
                targetLocalQuat.multiply(
                    _poseQ.tmp.setFromEuler(
                        _poseE.set(-warhornTilt.pitch, warhornTilt.yaw, warhornTilt.roll || 0, 'YXZ')
                    )
                );
            }

            if (satchelTilt) {
                targetLocalQuat.multiply(
                    _poseQ.tmp.setFromEuler(
                        _poseE.set(-satchelTilt.pitch, satchelTilt.yaw, satchelTilt.roll || 0, 'YXZ')
                    )
                );
            }

            if (Math.abs(knifeBladeRoll) > 0.0001) {
                targetLocalQuat.multiply(_poseQ.tmp.setFromAxisAngle(_AXIS_Z, knifeBladeRoll));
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
    if (isSickleEquipped && (sickleSwingActive || (sickleDashActive && airState.onGround))) {
        const t2 = smoothK(delta, 16);
        if (sickleSwingActive) {
            const skEntry3 = mesh === player ? null : findRemoteEntryByMesh(mesh);
            const sk3 = mesh === player ? sickleAttack : skEntry3 ? skEntry3.sickleAttack : null;
            const bt = sampleSickleBodyTwist(sk3 ? sk3.stage : 0, sk3 ? sk3.progress : 0);

            if (kvFp(mesh)) {
                bt.twist *= SICKLE_FP_TWIST;
                bt.roll *= SICKLE_FP_TWIST;
            }

            data.upperBody.rotation.y += (bt.twist - data.upperBody.rotation.y) * t2;
            data.upperBody.rotation.x += (bt.lean - data.upperBody.rotation.x) * t2;
            data.upperBody.rotation.z += (bt.roll - data.upperBody.rotation.z) * t2;
            data.upperBody.position.y += (data.baseUpperBodyY - bt.drop - data.upperBody.position.y) * t2;

            const stepPower = airState.onGround ? Math.sin(Math.min(1, sk3 ? sk3.progress : 0) * Math.PI) * 0.5 : 0;
            if (sk3 && sk3.stage === 2) {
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

function applyKatanaRigOffset(mesh) {
    const data = mesh.userData;
    const pivot = data.aimPitchPivot;
    if (!pivot) return;
    if (data.adsPivotBaseY === undefined) data.adsPivotBaseY = pivot.position.y;
    let kx = 0,
        ky = 0;
    if (katanaAttack.swinging) {
        const off = sampleKatanaSwing(katanaAttack.stage, katanaAttack.progress);
        kx = off.kx;
        ky = off.ky;
    } else if (katanaParry.blend > 0.0001) {
        kx = KATANA_PARRY_ARM.kx * katanaParry.blend;
        ky = KATANA_PARRY_ARM.ky * katanaParry.blend;
    }
    kx += KATANA_HAND_BASE.kx;
    ky += KATANA_HAND_BASE.ky;

    const upperQuat = new THREE.Quaternion();
    (data.upperBody || mesh).getWorldQuaternion(upperQuat);
    const world = new THREE.Vector3(kx, ky, 0).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()));
    const local = world.applyQuaternion(upperQuat.invert());
    pivot.position.set(local.x, data.adsPivotBaseY + local.y, local.z);

    const offIdx = 1;
    const offShoulder = data.armPivots && data.armPivots[offIdx];
    if (offShoulder) {
        if (!data._katanaOffShoulderBase) data._katanaOffShoulderBase = offShoulder.position.clone();
        offShoulder.position.set(
            data._katanaOffShoulderBase.x - local.x,
            data._katanaOffShoulderBase.y - local.y,
            data._katanaOffShoulderBase.z - local.z
        );
    }
    mesh.updateMatrixWorld(true);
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
