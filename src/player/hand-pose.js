function finalizeHeldGunPose(mesh) {
    const data = mesh.userData;
    if (!data || !data.heldGun || !data.gunAttachPoints) return;
    const gunAttach = data.gunAttachPoints[weaponHandIndex(data.heldGun)];
    if (data.heldGun.parent !== gunAttach) return;

    if (mesh === player) {
        const ironBlend = !state.thirdPerson && ironSightConfigOf(equippedGunKind()) ? adsBlend : 0;
        applyAdsRigAlignment(mesh, ironBlend);
    }

    if (data.aimPitchPivot) {
        if (data.adsPivotBaseY === undefined) data.adsPivotBaseY = data.aimPitchPivot.position.y;
        const fistFp = !!(kvFp(mesh) && data.heldGun && data.heldGun.userData.isFist);

        if (fistFp) {
            const fr = FIST_FP_RIG;
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY + fr.lift, fr.forward);
        } else if (data._fistRigApplied) {
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
        }
        data._fistRigApplied = fistFp;

        const skRig = !fistFp ? sickleRigFor(mesh) : null;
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

        const glLift =
            mesh === player && !state.thirdPerson && !fistFp && glReload.active && isGlHeldNow()
                ? glTiltAt(glEffT(glReload))
                : 0;
        if (glLift > 0) {
            const R = GL_RELOAD_FP_RIG;
            data.aimPitchPivot.position.set(R.x * glLift, data.adsPivotBaseY + R.y * glLift, R.z * glLift);
            data.aimPitchPivot.rotation.y = R.yaw * glLift;
            data.aimPitchPivot.rotation.z = (R.roll || 0) * glLift;
            data._glRigApplied = true;
        } else if (data._glRigApplied) {
            data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
            data.aimPitchPivot.rotation.y = 0;
            data.aimPitchPivot.rotation.z = 0;
            data._glRigApplied = false;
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
