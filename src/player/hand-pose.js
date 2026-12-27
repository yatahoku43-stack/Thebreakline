function finalizeHeldGunPose(mesh) {
    const data = mesh.userData;
    if (!data || !data.heldGun || !data.gunAttachPoints) return;
    const gunAttach = data.gunAttachPoints[weaponHandIndex(data.heldGun)];
    if (data.heldGun.parent !== gunAttach) return;

    if (mesh === player) {
        const ironBlend = !state.thirdPerson && ironSightConfigOf(equippedGunKind()) ? adsBlend : 0;
        applyAdsRigAlignment(mesh, ironBlend);

        if (!state.thirdPerson && data.heldGun && data.heldGun.userData.isKatana) applyKatanaRigOffset(mesh);
        else if (data._katanaOffShoulderBase && data.armPivots && data.armPivots[1]) {
            data.armPivots[1].position.copy(data._katanaOffShoulderBase);
            data._katanaOffShoulderBase = null;
        }
    }

    if (mesh === player && !state.thirdPerson && data.heldGun && data.heldGun.userData.isShield) {
        applyShieldRigOffset(mesh);
    } else if (data._shieldOffShoulderBase && data.armPivots && data.armPivots[HAND_IDX_RIGHT]) {
        data.armPivots[HAND_IDX_RIGHT].position.copy(data._shieldOffShoulderBase);
        data._shieldOffShoulderBase = null;
        if (data.aimPitchPivot && data.adsPivotBaseY !== undefined)
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
    }

    if (data.aimPitchPivot) {
        if (data.adsPivotBaseY === undefined) data.adsPivotBaseY = data.aimPitchPivot.position.y;
        const fistFp = !!(
            kvFp(mesh) &&
            data.heldGun &&
            (data.heldGun.userData.isFist || data.heldGun.userData.isTrowel)
        );

        if (fistFp) {
            const fr = data.heldGun.userData.isTrowel ? TROWEL_FP_RIG : FIST_FP_RIG;
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY + fr.lift, fr.forward);
        } else if (data._fistRigApplied) {
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
        }
        data._fistRigApplied = fistFp;

        const csFp = !!(mesh === player && !state.thirdPerson && data.heldGun && data.heldGun.userData.isChainsaw);
        if (csFp) {
            data.aimPitchPivot.position.set(
                CHAINSAW_FP_RIG.x,
                data.adsPivotBaseY + CHAINSAW_FP_RIG.lift,
                CHAINSAW_FP_RIG.forward
            );
            data.aimPitchPivot.rotation.set(CHAINSAW_FP_RIG.pitch, CHAINSAW_FP_RIG.yaw, 0, 'XYZ');
        } else if (data._csRigApplied && !fistFp) {
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
            data.aimPitchPivot.rotation.set(0, 0, 0);
        }
        data._csRigApplied = csFp;

        const skRig = !fistFp && !csFp ? sickleRigFor(mesh) : null;
        if (skRig) {
            data.aimPitchPivot.position.set(skRig.x, data.adsPivotBaseY + skRig.y, skRig.z);
            data.aimPitchPivot.rotation.z = skRig.roll;
            data.aimPitchPivot.rotation.y = skRig.yaw;
            data._skRigApplied = true;
        } else if (data._skRigApplied) {
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
            data.aimPitchPivot.rotation.z = 0;
            data.aimPitchPivot.rotation.y = 0;
            if (data._reap) data._reap.cur.fill(0);
            data._skRigApplied = false;
        }

        const mkRig = !fistFp ? medkitFpRigFor(mesh) : null;
        if (mkRig) {
            data.aimPitchPivot.position.set(mkRig.x, data.adsPivotBaseY + mkRig.y, mkRig.z);
            data.aimPitchPivot.rotation.y = mkRig.yaw;
            data.aimPitchPivot.rotation.z = mkRig.roll;
            data._mkRigApplied = true;
        } else if (data._mkRigApplied) {
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
            data.aimPitchPivot.rotation.y = 0;
            data.aimPitchPivot.rotation.z = 0;
            data._mkRigApplied = false;
        }

        const sgRig =
            mesh === player &&
            !state.thirdPerson &&
            !fistFp &&
            isHolding('shotgun') &&
            !isShotgunRigZero(shotgunAction.rig)
                ? shotgunAction.rig
                : null;
        if (sgRig) {
            data.aimPitchPivot.position.set(sgRig.x, data.adsPivotBaseY + sgRig.y, sgRig.z);
            data.aimPitchPivot.rotation.y = sgRig.yaw;
            data.aimPitchPivot.rotation.z = sgRig.roll;
            data._sgRigApplied = true;
        } else if (data._sgRigApplied) {
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
            data.aimPitchPivot.rotation.y = 0;
            data.aimPitchPivot.rotation.z = 0;
            data._sgRigApplied = false;
        }

        const glockInspectFp = mesh === player && !state.thirdPerson && !fistFp;
        const glockInspectSt2 = !glockInspectFp && !fistFp ? getGlockInspectStateFor(mesh) : null;
        const glockInspectLift = glockInspectFp
            ? glockInspectRigLift()
            : glockInspectSt2
              ? glockInspectLiftOf(glockInspectSt2)
              : 0;

        const glLift =
            mesh === player && !state.thirdPerson && !fistFp && glReload.active && isGlHeldNow()
                ? glTiltAt(glEffT(glReload))
                : 0;
        if (glLift > 0) {
            const R = GL_RELOAD_FP_RIG;
            data.aimPitchPivot.position.set(R.x * glLift, data.adsPivotBaseY + R.y * glLift, R.z * glLift);
            data.aimPitchPivot.rotation.y = R.yaw * glLift;
            data.aimPitchPivot.rotation.z = (R.roll || 0) * glLift;
            data._glockInspectRigApplied = true;
        } else if (glockInspectLift > 0) {
            const R = glockInspectFp ? GLOCK_INSPECT_FP_RIG : GLOCK_INSPECT_TP_RIG;
            data.aimPitchPivot.position.set(
                R.x * glockInspectLift,
                data.adsPivotBaseY + R.y * glockInspectLift,
                R.z * glockInspectLift
            );

            data.aimPitchPivot.rotation.y = R.yaw * glockInspectLift;
            data.aimPitchPivot.rotation.z = R.roll * glockInspectLift;
            data._glockInspectRigApplied = true;
        } else if (data._glockInspectRigApplied) {
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
            data.aimPitchPivot.rotation.y = 0;
            data.aimPitchPivot.rotation.z = 0;
            data._glockInspectRigApplied = false;
        }
    }

    if (
        data._warhornOffShoulderBase &&
        (!data.heldGun || !data.heldGun.userData.isWarHorn) &&
        data.armPivots &&
        data.armPivots[HAND_IDX_RIGHT]
    ) {
        data.armPivots[HAND_IDX_RIGHT].position.copy(data._warhornOffShoulderBase);
        data._warhornOffShoulderBase = null;
        if (data.aimPitchPivot && data.adsPivotBaseY !== undefined)
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
    }

    if (!data.gunDesiredWorldQuat) return;
    mesh.updateMatrixWorld(true);
    const attachWorldQuat = _poseQ.attach;
    gunAttach.getWorldQuaternion(attachWorldQuat);
    data.heldGun.quaternion.copy(attachWorldQuat.invert().multiply(data.gunDesiredWorldQuat));
}
