// ===== 倒された時のカメラ(接頭辞 kv*)。どのモードでも、倒した相手の一人称視点を見る =====
// 相手が倒れた・抜けた・相手のいない死に方(落下など)の時は、試合なら味方 → ほかの敵の順に見る。だれもいなければ最後の所で止まる
var kv = {
    from: null,
    on: null,
    fp: null,
    hid: [],
    tag: null,
    rig: false,
    p: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    pitch: 0,
    drop: 0,
    fov: 0,
    held: false,
    pos: new THREE.Vector3(),
    rot: new THREE.Quaternion(),
    e: new THREE.Euler(),
    q0: new THREE.Quaternion(),
    q1: new THREE.Quaternion(),
    qp: new THREE.Quaternion(),
    eye: new THREE.Vector3(),
    v: new THREE.Vector3(),
};
function kvLive(id) {
    const e = remotePlayers[id];
    return !!(e && e.mesh && !e.isDown && e.remoteGameMode === gameMode && !(e.adminInvis && !adminReal()));
}
const KV_GUNS =
    'glock revolver wildcat ar burst dmr sniper shotgun uzi erifle rpg crossbow epistol grenadelauncher flaregun exogun handgun gunblade'.split(
        ' '
    );
// 倒した相手は、外から見る用ではなく、一人称用の持ち方にする(一人称用の置き場所を別に持つ武器だけに効く)
function kvIs(mesh) {
    return !!kv && !!kv.on && kv.fp === mesh;
}
function kvFp(mesh) {
    return (mesh === player && !state.thirdPerson) || kvIs(mesh);
}
function kvPick() {
    // 見る相手 { key, mesh, yaw, pitch, entry }
    const f = kv.from;
    if (f && isRangeBotId(f)) {
        const b = rangeBots.find((q) => q.id === f);
        return b && rangeBotAlive(b)
            ? { key: f, mesh: b.rig, yaw: b.yaw, pitch: b.rig.userData.gunAimPitch || 0, posed: true, entry: b.entry }
            : null;
    }
    let id = f && kvLive(f) ? f : null;
    if (!id && duel.active) {
        const L = Object.keys(remotePlayers).filter((q) => duel.teams[q] && kvLive(q));
        id = L.find((q) => isTeammate(q)) || (kv.on && L.includes(kv.on) ? kv.on : L[0]) || null;
    }
    if (!id) return null;
    const e = remotePlayers[id];
    return { key: id, mesh: e.mesh, yaw: e.mesh.rotation.y, pitch: e.netPitch || 0, entry: e };
}
function kvUnrig() {
    if (!kv.rig) return;
    const U = kv.rig.userData.upperBody;
    U.position.copy(kv.p);
    U.quaternion.copy(kv.q);
    kv.rig = false;
}
function kvShow() {
    kvUnrig();
    kv.fp = null;
    for (const p of kv.hid) p.visible = true;
    kv.hid.length = 0;
    kv.on = null;
}
function kvEnd() {
    if (kv.on || kv.held) {
        kvShow();
        kv.held = false;
    }
    kv.from = null;
    kv.fov = 0;
}
function kvFrame(delta) {
    if (!pvp.isDown || duelResultShow.active || duel.spectator) {
        if (kv.on || kv.held || (kv.from && !pvp.isDown)) kvEnd();
        return;
    }
    player.visible = false;
    kvUnrig();
    const t = kvPick();
    if (!t) {
        if (kv.on) kvShow();
        if (kv.held) {
            camera.position.copy(kv.pos);
            camera.quaternion.copy(kv.rot);
        }
        kv.fov = 0;
        return;
    }
    const u = t.mesh.userData,
        first = kv.on !== t.key,
        L = (t.entry && t.entry.localState) || {};
    if (first) {
        kvShow();
        kv.on = t.key;
        kv.pitch = t.pitch;
        kv.drop = 0;
        kv.fp = t.posed ? null : t.mesh;
    }
    for (const p of u.firstPersonHiddenParts || [])
        if (p.visible) {
            p.visible = false;
            if (!kv.hid.includes(p)) kv.hid.push(p);
        } // 頭と胴は隠して、腕と武器だけにする
    if (t.entry)
        for (const k of ['nametag', 'aimAssistIcon', 'spawnProtBubble', 'iceShell'])
            if (t.entry[k]) t.entry[k].visible = false;
    t.mesh.updateWorldMatrix(true, false);
    kv.eye.setFromMatrixPosition(t.mesh.matrixWorld);
    kv.eye.x -= Math.sin(t.yaw) * FP_CAMERA_BACK;
    kv.eye.z -= Math.cos(t.yaw) * FP_CAMERA_BACK;
    kv.eye.y += EYE_HEIGHT - FP_CAMERA_DROP - kv.drop;
    // 相手の腕は水平に作ってあるので、目を中心に、見ている上下の向きまで回す
    const U = u.upperBody,
        gun = u.heldGun;
    if (U && gun) {
        const own = gun.userData.ownViewRig,
            up =
                t.posed || own
                    ? 0
                    : kv.pitch +
                      (KV_GUNS.includes(weaponKeyOfModel(gun)) ? FP_VIEW_RIG.liftGun : FP_VIEW_RIG.liftOther);
        kv.p.copy(U.position);
        kv.q.copy(U.quaternion);
        kv.rig = t.mesh;
        U.updateWorldMatrix(true, false);
        kv.q0.setFromEuler(kv.e.set(0, t.yaw, 0, 'YXZ')).invert();
        kv.q1.setFromEuler(kv.e.set(-up, t.yaw, 0, 'YXZ')).multiply(kv.q0);
        U.getWorldPosition(kv.v).sub(kv.eye).applyQuaternion(kv.q1).add(kv.eye);
        U.position.copy(U.parent.worldToLocal(kv.v));
        U.parent.getWorldQuaternion(kv.qp);
        U.quaternion.premultiply(kv.qp).premultiply(kv.q1).premultiply(kv.qp.invert());
        U.updateMatrixWorld(true);
    }
    const c = Math.cos(kv.pitch);
    camera.position.copy(kv.eye);
    camera.lookAt(
        kv.v.set(kv.eye.x + Math.sin(t.yaw) * c, kv.eye.y + Math.sin(kv.pitch), kv.eye.z + Math.cos(t.yaw) * c)
    );
    kv.fov = t.entry && t.entry.adsActive ? DEFAULT_CAMERA_FOV * 0.68 : 0; // のぞいている時は少し寄る
    kv.pitch += (t.pitch - kv.pitch) * smoothK(delta, 22);
    kv.drop +=
        ((L.sliding ? CAMERA_SLIDE_DROP_TARGET : L.crouching ? CAMERA_CROUCH_DROP_TARGET : 0) - kv.drop) *
        smoothK(delta, 10);
    kv.pos.copy(camera.position);
    kv.rot.copy(camera.quaternion);
    kv.held = true;
}
// 倒された時の文。どのモードでも同じ
function kvText(fromId, weaponKind) {
    if (weaponKind === 'fall') return '落下で倒れました';
    if (weaponKind === 'train') return '電車にひかれました';
    if (!fromId || fromId === localPlayerId || weaponKind === 'admin') return 'やられました';
    const e = remotePlayers[fromId],
        n = isRangeBotId(fromId) ? 'ボット' : (e && e.name) || '相手',
        w = WEAPON_DISPLAY_NAME[weaponKind];
    return n + ' に' + (w ? ' ' + w + ' で' : '') + '倒されました';
}
