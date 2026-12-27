// 手の置き場所。p=手の中心、d=手首から指先への向き、z=手の幅広い向き。既定は銃の座標(REVOLVER_SCALE 前)、cyl=シリンダーの軸の真ん中から、rig=体と一緒
const REV_HANDS = {
    rest: { rig: 1, fp: [0.3, -0.62, 0.24], tp: [0.3, -0.56, 0.06], d: [0, -0.85, 0.5], z: [1, 0, 0] },
    belt: { rig: 1, fp: [0.23, -0.6, 0.26], tp: [0.27, -0.56, 0.16], d: [-0.1, -0.78, 0.62], z: [0.95, 0.1, 0.28] },
    grip: { p: [0, -0.84, -0.7], d: [0.16, 0.26, 0.95], z: [0.06, -0.96, 0.28] },
    finger: { p: [-0.02, -0.98, -0.26], d: [0.1, 0.74, 0.66], z: [0.1, -0.66, 0.74] }, // 引き金の輪に指をかけて回す時
    under: { p: [0.3, -0.56, 0.12], d: [-0.62, 0.62, 0.48], z: [0.1, -0.54, 0.84] },
    cradle: { cyl: 1, p: [0.3, -0.38, 0.06], d: [-0.62, 0.62, 0.48], z: [0.1, -0.54, 0.84] },
    rod: { cyl: 1, p: [0.08, 0.06, 1.64], d: [-0.6, 0.62, -0.5], z: [0.74, 0.66, 0.05] },
    rodHit: { cyl: 1, p: [0.08, 0.06, 0.96], d: [-0.6, 0.62, -0.5], z: [0.74, 0.66, 0.05] },
    loadFar: { cyl: 1, p: [0.3, -0.98, -1.7], d: [-0.2, 0.8, 0.56], z: [0.92, 0.36, -0.1] },
    loadOver: { cyl: 1, p: [0.06, -0.42, -1.52], d: [-0.2, 0.8, 0.56], z: [0.92, 0.36, -0.1] },
    loadSeat: { cyl: 1, p: [0.04, -0.39, -0.74], d: [-0.2, 0.8, 0.56], z: [0.92, 0.36, -0.1] },
    loadTurn: { cyl: 1, p: [0.13, -0.37, -0.74], d: [-0.5, 0.7, 0.5], z: [0.8, 0.58, -0.02] },
    loadOff: { cyl: 1, p: [0.42, -0.3, -1.15], d: [-0.5, 0.7, 0.5], z: [0.8, 0.58, -0.02] },
    shut: { cyl: 1, p: [0.42, -0.06, 0.04], d: [-0.7, 0.36, 0.62], z: [-0.2, -0.92, 0.32] },
    swipeUp: { cyl: 1, p: [0.44, 0.3, 0.04], d: [-0.62, 0.1, 0.78], z: [0.3, -0.9, 0.32] },
    swipeDn: { cyl: 1, p: [0.47, -0.52, 0.04], d: [-0.62, 0.4, 0.68], z: [0.3, -0.86, 0.42] },
    fanUp: { p: [0.24, 0.76, -0.64], d: [-0.86, -0.12, 0.5], z: [0.46, 0.2, 0.86] },
    fanHit: { p: [0.08, 0.6, -0.96], d: [-0.86, -0.3, 0.42], z: [0.42, 0.1, 0.9] },
};

// 動きの台本。gun=銃の姿勢 [左右(+左), 上下, 前後, 上向き, 左向き, 傾き]、L/R=手、ほかは部品の動き、ev=音や弾の出入り。lock=撃てるようになる時刻
const REV_Z = [0, 0, 0, 0, 0, 0];
const REV_CLIPS = {
    // 撃ち残しあり: 押さえて開け、棒を叩いて全部落とし、まとめて6発
    loaded: {
        lock: REVOLVER_CONFIG.reloadLoaded,
        dur: 2.02,
        gun: [
            [0, REV_Z],
            [0.13, [0.04, 0.03, 0.01, 0.16, 0.18, 0.22]],
            [0.2, [0.052, 0.036, 0.012, 0.2, 0.24, 0.14], 'I'],
            [0.3, [0.066, 0.06, 0.02, 0.42, 0.3, 0.33]],
            [0.46, [0.07, 0.13, 0.03, 1.02, 0.34, 0.26]],
            [0.53, [0.07, 0.11, 0.02, 0.96, 0.34, 0.27], 'I'],
            [0.62, [0.074, 0.12, 0.03, 0.9, 0.35, 0.3]],
            [0.86, [0.09, 0.12, 0.08, -0.1, 0.62, 0.28]],
            [1.02, [0.092, 0.13, 0.07, -0.14, 0.66, 0.3]],
            [1.13, [0.104, 0.118, 0.09, -0.17, 0.64, 0.28], 'I'],
            [1.28, [0.086, 0.12, 0.07, -0.1, 0.56, 0.3]],
            [1.4, [0.054, 0.05, 0.04, -0.08, 0.24, 0.46]],
            [1.48, [0.03, 0.014, 0.02, 0.06, 0.08, -0.14], 'I'],
            [1.62, [0.01, 0.02, -0.006, 0.12, 0.03, 0.03]],
            [2.02, REV_Z],
        ],
        L: [
            [0, 'rest'],
            [0.13, 'under', 'O'],
            [0.19, 'under'],
            [0.3, 'cradle'],
            [0.36, 'cradle'],
            [0.47, 'rod'],
            [0.53, 'rodHit', 'I'],
            [0.56, 'rodHit'],
            [0.62, 'rod'],
            [0.8, 'belt'],
            [0.84, 'belt'],
            [0.98, 'loadFar'],
            [1.05, 'loadOver'],
            [1.13, 'loadSeat', 'I'],
            [1.15, 'loadSeat'],
            [1.21, 'loadTurn'],
            [1.28, 'loadOff', 'O'],
            [1.38, 'shut'],
            [1.48, 'under', 'I'],
            [1.54, 'under'],
            [1.9, 'rest'],
        ],
        latch: [
            [0.08, 0],
            [0.14, 1, 'I'],
            [0.24, 1],
            [0.32, 0],
        ],
        crane: [
            [0.18, 0],
            [0.29, 1, 'B'],
            [1.36, 1],
            [1.47, 0, 'I'],
        ],
        eject: [
            [0.47, 0],
            [0.53, 1, 'I'],
            [0.57, 1],
            [0.66, 0],
        ],
        spin: [
            [1.4, 0],
            [1.72, 1, 'O'],
        ],
        hammer: [
            [0.02, 0],
            [0.09, 0.35],
            [1.5, 0.35],
            [1.56, 0],
        ],
        ev: [
            [0.03, 'cloth'],
            [0.14, 'latch'],
            [0.18, 'open'],
            [0.525, 'eject'],
            [0.7, 'cloth'],
            [0.82, 'takeLoader'],
            [1.125, 'seat'],
            [1.19, 'twist'],
            [1.27, 'dropLoader'],
            [1.47, 'close'],
            [1.66, 'tick'],
            [1.9, 'grip'],
        ],
    },
    // 撃ち切った後: 銃を跳ね上げた勢いで薬莢を振り落とし、手首の返しで閉める(片手は先に弾を取りに行っている)
    empty: {
        lock: REVOLVER_CONFIG.reloadEmpty,
        dur: 1.42,
        gun: [
            [0, REV_Z],
            [0.08, [0.03, 0.01, 0.01, 0.06, 0.12, -0.2]],
            [0.16, [0.056, 0.06, 0.02, 0.46, 0.26, 0.46], 'I'],
            [0.26, [0.066, 0.136, 0.01, 1.12, 0.32, 0.3], 'O'],
            [0.36, [0.07, 0.11, 0.03, 0.9, 0.34, 0.32]],
            [0.52, [0.09, 0.12, 0.08, -0.1, 0.62, 0.28]],
            [0.6, [0.092, 0.128, 0.07, -0.14, 0.66, 0.3]],
            [0.67, [0.104, 0.116, 0.09, -0.17, 0.64, 0.28], 'I'],
            [0.78, [0.08, 0.106, 0.06, -0.08, 0.46, 0.4]],
            [0.88, [0.058, 0.056, 0.03, 0.06, 0.24, 0.62]],
            [0.95, [0.02, 0.004, 0.03, 0.02, 0.02, -0.34], 'I'],
            [1.08, [0.004, 0.02, -0.006, 0.12, 0.02, 0.06]],
            [1.42, REV_Z],
        ],
        L: [
            [0, 'rest'],
            [0.16, 'belt'],
            [0.36, 'belt'],
            [0.52, 'loadFar'],
            [0.59, 'loadOver'],
            [0.67, 'loadSeat', 'I'],
            [0.69, 'loadSeat'],
            [0.74, 'loadTurn'],
            [0.82, 'loadOff', 'O'],
            [1.1, 'rest'],
        ],
        latch: [
            [0.03, 0],
            [0.08, 1, 'I'],
            [0.16, 1],
            [0.24, 0],
        ],
        crane: [
            [0.09, 0],
            [0.18, 1, 'B'],
            [0.86, 1],
            [0.95, 0, 'I'],
        ],
        eject: [
            [0.18, 0],
            [0.26, 1, 'I'],
            [0.3, 1],
            [0.38, 0],
        ],
        spin: [
            [0.88, 0],
            [1.24, 2, 'O'],
        ],
        hammer: [
            [0.02, 0],
            [0.07, 0.35],
            [0.98, 0.35],
            [1.04, 0],
        ],
        ev: [
            [0.08, 'latch'],
            [0.09, 'open'],
            [0.255, 'eject'],
            [0.3, 'takeLoader'],
            [0.665, 'seat'],
            [0.72, 'twist'],
            [0.81, 'dropLoader'],
            [0.945, 'close'],
            [1.18, 'tick'],
            [1.28, 'grip'],
        ],
    },
    // 眺める: 左の面 → 指で2回まわす → 開いてシリンダーを弾く → 手首で閉めて、右の面 → 構え直す
    inspect: {
        lock: 0,
        dur: 6.1,
        gun: [
            [0, REV_Z],
            [0.45, [0.06, 0.09, 0.02, 0.3, 0.8, 0.18]],
            [1.05, [0.066, 0.098, 0.024, 0.36, 0.9, 0.3]],
            [1.32, [0.02, 0.07, 0.04, 0.1, 0.3, 0.0]],
            [1.5, [0.01, 0.08, 0.04, 0.16, 0.25, -0.05]],
            [2.12, [0.01, 0.08, 0.04, 0.16, 0.25, -0.05]],
            [2.24, [0.014, 0.04, 0.03, -0.06, 0.26, -0.04], 'O'],
            [2.46, [0.05, 0.07, 0.03, 0.2, 0.32, -0.12]],
            [2.6, [0.074, 0.09, 0.03, 0.38, 0.42, 0.42], 'I'],
            [2.86, [0.078, 0.11, 0.03, 0.3, 0.44, 0.36]],
            [3.9, [0.082, 0.116, 0.03, 0.26, 0.48, 0.42]],
            [4.06, [0.08, 0.12, 0.02, 0.3, 0.42, 0.64]],
            [4.15, [0.03, 0.06, 0.04, 0.16, 0.12, -0.34], 'I'],
            [4.36, [0.01, 0.08, 0.02, 0.34, -0.2, -0.3]],
            [4.75, [-0.01, 0.11, 0.03, 0.56, -0.76, -0.42]],
            [5.35, [-0.014, 0.116, 0.034, 0.6, -0.86, -0.52]],
            [6.1, REV_Z],
        ],
        R: [
            [0, 'grip'],
            [1.24, 'grip'],
            [1.48, 'finger'],
            [2.12, 'finger'],
            [2.26, 'grip', 'O'],
        ],
        L: [
            [0, 'rest'],
            [2.55, 'rest'],
            [2.82, 'swipeUp'],
            [2.92, 'swipeUp'],
            [3.04, 'swipeDn', 'I'],
            [3.12, 'swipeDn'],
            [3.5, 'rest'],
        ],
        latch: [
            [2.46, 0],
            [2.5, 1, 'I'],
            [2.6, 1],
            [2.68, 0],
        ],
        crane: [
            [2.51, 0],
            [2.61, 1, 'B'],
            [4.06, 1],
            [4.15, 0, 'I'],
        ],
        roll: [
            [1.46, 0],
            [2.14, 2, 'O'],
        ],
        turns: [
            [2.95, 0],
            [3.03, 0.4, 'I'],
            [4.1, 4, 'O'],
            [4.6, 5, 'O'],
        ],
        ev: [
            [0.04, 'cloth'],
            [1.1, 'cloth'],
            [1.48, 'whirl'],
            [1.7, 'whirl'],
            [2.16, 'grip'],
            [2.5, 'latch'],
            [2.51, 'open'],
            [4.145, 'close'],
            [4.4, 'cloth'],
            [6.0, 'grip'],
        ],
    },
};
function revTrack(K, t, i0) {
    // 1つの値の並び
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++)
        if (t < K[i][0])
            return (
                K[i - 1][1] + (K[i][1] - K[i - 1][1]) * chtEase((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), K[i][2])
            );
    return K[K.length - 1][1];
}

// 状態(人ごと。自分も相手も同じ形)
function revState(mesh) {
    const d = mesh.userData;
    return (
        d.rev ||
        (d.rev = {
            clip: null,
            t: 0,
            evi: 0,
            sp: new Float64Array(12),
            run: 0,
            walk: 0,
            breath: 0,
            sway: [0, 0],
            yaw: null,
            pit: 0,
            air: 0,
            ground: true,
            fire: -1,
            fan: 0,
            dry: false,
            prop: null,
            mix: 1,
            last: null,
            ticks: 0,
            drew: false,
        })
    );
}
function revDropProp(st) {
    if (st.prop && st.prop.parent) st.prop.parent.remove(st.prop);
    st.prop = null;
}
function revPlay(st, clip) {
    revDropProp(st);
    st.clip = clip;
    st.t = 0;
    st.evi = 0;
    st.ticks = 0;
    st.mix = 0;
}
// 台本を途中で止める。銃の今の位置はばねに預けるので、飛ばずに構えへ戻る
function revStop(mesh) {
    const st = mesh.userData.rev;
    if (!st) return;
    revDropProp(st);
    if (!st.clip) return;
    const v = [0, 0, 0, 0, 0, 0];
    chtTrack(REV_CLIPS[st.clip].gun, st.t, v);
    for (let i = 0; i < 6; i++) st.sp[i] += v[i];
    st.clip = null;
    st.mix = 0;
}

function applyRevolverTransforms(gunData) {
    const g = gunData.gun;
    gunData.cranePivotGroup.rotation.z = g.craneOpen * REV_GEO.craneAngle;
    gunData.cylinderSpinGroup.rotation.z = g.cylinderAngle + (g.spin || 0) * Math.PI * 2;
    gunData.ejectorGroup.position.z = -g.ejectPush * 0.52;
    gunData.hammerGroup.rotation.x = g.hammerCock * -0.62;
    gunData.triggerPivot.rotation.x = g.triggerPull * 0.42;
    gunData.latchMesh.position.z = gunData.latchMesh.userData.baseZ + g.latchPush * 0.085;
    gunData.moonClipGroup.visible = g.clipIn;
    gunData.cartridgeMeshes.forEach((c, i) => {
        c.visible = g.chambers[i] !== 'EMPTY';
        c.userData.bulletHead.visible = g.chambers[i] === 'LIVE';
    });
}
function revSettleParts(g) {
    g.craneOpen = g.ejectPush = g.latchPush = g.spin = 0;
    g.hammerCock = 0;
}

function refreshRevolverAmmoState(gunData) {
    const g = gunData.gun;
    let live = 0;
    for (const c of g.chambers) if (c === 'LIVE') live++;
    g.magAmmo = live;
    g.chamber = 'EMPTY';
}

// ---------- 撃つ ----------
function revFireMotion(mesh, gunData, isFan, isDry) {
    // シリンダーが1つ回り、撃鉄が落ちて、銃が跳ねる
    const st = revState(mesh),
        g = gunData.gun;
    revStop(mesh);
    g.cylinderAngle = -g.currentChamber * REVOLVER_STEP_ANGLE;
    g.firing = true;
    st.fire = 0;
    st.dry = isDry;
    st.fanShot = isFan;
    if (isDry) {
        chtKick(st, [0, -0.1, 0, -0.35, 0, 0.1]);
        return;
    }
    const s = Math.random() < 0.5 ? -1 : 1,
        a = isFan ? 0.72 : 1;
    chtKick(st, [0.1 * s * a, 0.55 * a, -2.1 * a, 8.2 * a, 0.5 * s * a, 1.5 * s * a]);
}
function tryFireRevolver(isFan) {
    const gunData = heldRevolverModel.userData;
    const g = gunData.gun;
    if (revolverInspectAnim.active) cancelRevolverInspect();
    if (g.reloading || revolverReloadAnim.active) return;
    const now = performance.now() / 1000;
    const cd = isFan ? REVOLVER_CONFIG.fanCooldown : REVOLVER_CONFIG.fireCooldown;
    if (now - g.lastFireTime < cd) return;
    g.lastFireTime = now;

    g.currentChamber = (g.currentChamber + 1) % REVOLVER_CHAMBERS;
    const idx = g.currentChamber;

    if (g.chambers[idx] === 'LIVE') {
        gunAudio.playGunshot();
        triggerMuzzleFlashFX(gunData);
        crosshairKick = 16;
        addWeaponBloom('revolver');
        const shot = fireBulletShot(gunData, 'revolver');
        const payload = bulletShotPayload(shot);
        payload.fan = !!isFan;
        broadcastFireEvent('revolver', payload);
        g.chambers[idx] = 'SPENT';
        revFireMotion(player, gunData, isFan, false);
        refreshRevolverAmmoState(gunData);
        updateAmmoUI();
    } else {
        gunAudio.playDryClick();
        broadcastFireEvent('revolver', { dry: 1, fan: !!isFan });
        revFireMotion(player, gunData, isFan, true);
    }
}

let revolverFanTimer = null;
function isRevolverFanning() {
    return revolverFanTimer !== null;
}

function revolverHasLiveRounds() {
    if (!isRevolverHeldNow()) return false;
    return heldRevolverModel.userData.gun.chambers.indexOf('LIVE') >= 0;
}
function startRevolverFanning() {
    stopRevolverFanning();
    if (!isRevolverHeldNow()) return;
    if (equipAnim.state !== 'idle') return;
    if (pvp.isDown || duelFreezeMovement) return;
    const g = heldRevolverModel.userData.gun;
    if (g.reloading || revolverReloadAnim.active) return;
    if (revolverInspectAnim.active) cancelRevolverInspect();
    if (!revolverHasLiveRounds()) {
        gunAudio.playDryClick();
        return;
    }
    g.fanning = true;
    tryFireRevolver(true);
    revolverFanTimer = setInterval(
        () => {
            if (!isRevolverHeldNow() || pvp.isDown || duelFreezeMovement) {
                stopRevolverFanning();
                return;
            }
            if (heldRevolverModel.userData.gun.reloading || revolverReloadAnim.active) {
                stopRevolverFanning();
                return;
            }

            if (!revolverHasLiveRounds()) {
                stopRevolverFanning();
                return;
            }
            tryFireRevolver(true);
        },
        Math.round(REVOLVER_CONFIG.fanCooldown * 1000)
    );
}
function stopRevolverFanning() {
    if (revolverFanTimer) {
        clearInterval(revolverFanTimer);
        revolverFanTimer = null;
    }
    if (typeof heldRevolverModel !== 'undefined' && heldRevolverModel) heldRevolverModel.userData.gun.fanning = false;
}

// ---------- リロードと眺め ----------
const revolverReloadAnim = { active: false }; // リロード中(撃てない間)
const revolverInspectAnim = { active: false };
