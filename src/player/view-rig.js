// ===== 一人称の腕と武器を、視点に付いてこさせる =====
// 腕のポーズは水平を向いた姿勢のまま作り、最後に「目を中心に、腕ごと」視点の上下へ回す。次のフレームの始めに元へ戻す。
// 視点を振った時は、少し遅れて付いてくる。userData.ownViewRig の武器は自分で付いてくるので、何もしない
const FP_VIEW_RIG = {
    on: false,
    w: 0,
    p: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    yaw: null,
    pitch: 0,
    sx: 0,
    sy: 0,
    lim: 0.075,
    gain: 0.55,
    back: 9,
    up: 0,
    liftGun: 0.19,
    liftOther: 0.09,
}; // lift: 武器を画面の上へ持ち上げる角度。水平のポーズのままだと低くて見えにくい(少し下を向いた時の見え方に合わせた値)。のぞくと0になる
const _fvr = {
    e: new THREE.Euler(),
    q0: new THREE.Quaternion(),
    q1: new THREE.Quaternion(),
    qp: new THREE.Quaternion(),
    eye: new THREE.Vector3(),
    v: new THREE.Vector3(),
};
function unapplyFpViewRig(mesh) {
    const R = FP_VIEW_RIG;
    if (mesh !== player || !R.on) return;
    mesh.userData.upperBody.position.copy(R.p);
    mesh.userData.upperBody.quaternion.copy(R.q);
    R.on = false;
}
function applyFpViewRig(mesh, delta) {
    if (mesh !== player) return;
    const R = FP_VIEW_RIG,
        gun = mesh.userData.heldGun,
        U = mesh.userData.upperBody,
        k = _fvr;
    if (R.yaw === null) {
        R.yaw = state.yaw;
        R.pitch = state.pitch;
    }
    const dy = shortestAngleDiff(R.yaw, state.yaw),
        dp = state.pitch - R.pitch;
    R.yaw = state.yaw;
    R.pitch = state.pitch;
    const cl = (v) => Math.max(-R.lim, Math.min(R.lim, v)),
        bk = 1 - smoothK(delta, R.back);
    R.sx = cl(R.sx - dy * R.gain) * bk;
    R.sy = cl(R.sy - dp * R.gain) * bk;
    if (state.thirdPerson || duelResultShow.active || pvp.isDown || (gun && gun.userData.ownViewRig)) {
        R.w = 0;
        return;
    }
    R.w += ((gun ? 1 : 0) - R.w) * smoothK(delta, 16);
    if (gun && R.w > 0.995) R.w = 1;
    if (!gun && R.w < 0.005) {
        R.w = 0;
        return;
    }
    const free = R.w * (1 - 0.9 * adsBlend); // のぞいている間は遅れをほぼ無くす(照準がずれないように)
    if (gun) R.up += ((equippedGunKind() ? R.liftGun : R.liftOther) - R.up) * smoothK(delta, 12);
    U.updateWorldMatrix(true, false);
    k.q0.setFromEuler(k.e.set(0, state.yaw, 0, 'YXZ')).invert();
    k.q1
        .setFromEuler(
            k.e.set(
                -((state.pitch + R.up * (1 - adsBlend)) * R.w + R.sy * free),
                state.yaw + R.sx * free,
                R.sx * 0.6 * free,
                'YXZ'
            )
        )
        .multiply(k.q0);
    k.eye.set(
        mesh.position.x - Math.sin(state.yaw) * FP_CAMERA_BACK,
        mesh.position.y + EYE_HEIGHT - FP_CAMERA_DROP - cameraSlideDrop - cameraCrouchDrop - cameraStepLag,
        mesh.position.z - Math.cos(state.yaw) * FP_CAMERA_BACK
    );
    R.p.copy(U.position);
    R.q.copy(U.quaternion);
    R.on = true;
    U.getWorldPosition(k.v).sub(k.eye).applyQuaternion(k.q1).add(k.eye);
    U.position.copy(mesh.worldToLocal(k.v));
    mesh.getWorldQuaternion(k.qp);
    U.quaternion.premultiply(k.qp).premultiply(k.q1).premultiply(k.qp.invert());
    U.updateMatrixWorld(true);
    if (knifeTossState.airborne && gun && gun.parent === scene) {
        gun.position.sub(k.eye).applyQuaternion(k.q1).add(k.eye);
        gun.quaternion.premultiply(k.q1);
    }
}

function updatePlayerWalkAnimation(mesh, movedDist, delta, airState) {
    if (kv && kv.rig === mesh) kvUnrig();

    unposeHq(mesh);
    unapplyFpViewRig(mesh);
    unapplyStepLagToArms(mesh);
    unposeDaggerArms(mesh);
    unposeGunbladeArms(mesh);
    unposeLanceArms(mesh);
    unposeCheat(mesh);
    unposeOrbitalArms(mesh);
    unposeTrowelArms(mesh);
    unposeReactArms(mesh);
    unposeActArms(mesh);
    updatePlayerBodyPose(mesh, movedDist, delta, airState);
    poseDaggerArms(mesh, delta);
    poseGunbladeArms(mesh, delta);
    poseOrbitalArms(mesh);
    poseTrowelArms(mesh);
    poseReactArms(mesh, delta);
    poseActArms(mesh, delta);
    poseLanceArms(mesh, delta);

    finalizeHeldGunPose(mesh);
    poseLanceModel(mesh);
    poseCheat(mesh, delta);

    if (mesh.userData.heldGun && mesh.userData.heldGun.userData.isWarHorn) applyWarHornRigOffset(mesh);

    if (mesh.userData.heldGun && mesh.userData.heldGun.userData.throwKind === 'satchel')
        applySatchelInspectRigOffset(mesh);

    if (mesh.userData.heldGun && mesh.userData.heldGun.userData.isUzi) poseUziHandMag(mesh);
    poseEpistolOffGun(mesh, delta);
    poseDaggerOffGun(mesh);
    poseChainsaw(mesh, delta);
    applyStepLagToArms(mesh);

    if (mesh.userData.heldGun && mesh.userData.heldGun.userData.isGrenadeLauncher) poseGlHandRound(mesh);
    applyFpViewRig(mesh, delta);
    poseHq(mesh);
}

function unapplyStepLagToArms(mesh) {
    const d = mesh.userData;
    if (d && d.stepLagArmOfs) {
        d.upperBody.position.y += d.stepLagArmOfs;
        d.stepLagArmOfs = 0;
    }
}
function applyStepLagToArms(mesh) {
    if (mesh !== player || state.thirdPerson || duelResultShow.active || cameraStepLag === 0) return;
    const d = mesh.userData;
    d.upperBody.position.y -= cameraStepLag;
    d.stepLagArmOfs = cameraStepLag;
    mesh.updateMatrixWorld(true);
}
// 走りの持ち方を止めるためのリロード判定(武器ごとにリロードの状態の持ち方が違うので全部見る)
function runCarryIsReloading(mesh, entry) {
    const on = (o) => !!(o && (o.active === true || (o.active === undefined && o.t !== undefined && o.t >= 0)));
    if (mesh === player) {
        if (isWeaponReloading() || rpgReloadAnim.active || crossbowReload.active || exoState.rel.t >= 0) return true;
        const g = mesh.userData.heldGun && mesh.userData.heldGun.userData.gun;
        return !!(g && g.reloading);
    }
    if (!entry) return false;
    return (
        on(entry.reloadAnim) ||
        on(entry.glReload) ||
        on(entry.crossbowReload) ||
        on(entry.revolverReload) ||
        on(entry.uziReload) ||
        on(entry.flareReload) ||
        on(entry.wildcatReload) ||
        on(entry.rpgReload) ||
        on(entry.exoReload)
    );
}
