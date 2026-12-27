// ---------- 姿勢: 銃を先に置いて、両手をIKで銃の部品に付ける ----------
const _k98 = {
    F: new THREE.Matrix4(),
    Fi: new THREE.Matrix4(),
    G: new THREE.Matrix4(),
    A: new THREE.Matrix4(),
    T: new THREE.Matrix4(),
    one: new THREE.Vector3(1, 1, 1),
    e: new THREE.Euler(),
    p: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    s: new THREE.Vector3(),
    a: new THREE.Vector3(),
    b: new THREE.Vector3(),
    c: new THREE.Vector3(),
    d: new THREE.Vector3(),
    x: new THREE.Vector3(),
    y: new THREE.Vector3(),
    z: new THREE.Vector3(),
    q1: new THREE.Quaternion(),
    q2: new THREE.Quaternion(),
    q3: new THREE.Quaternion(),
    pose: new Float64Array(6),
    P: new Float64Array(6),
    H: [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })),
    h0: { p: new THREE.Vector3(), q: new THREE.Quaternion() },
    h1: { p: new THREE.Vector3(), q: new THREE.Quaternion() },
};
const K98_HOLD = {
    //        左右    上下    前後   上向き 左向き  傾き
    fp: [-0.128, -0.166, 0.43, 0.012, 0.03, -0.045],
    fpRun: [-0.03, -0.265, 0.44, 0.33, 0.92, 0.2],
    fpDown: [-0.17, -0.42, 0.3, -0.62, 0.3, -0.5], // しまっている時
    tp: [-0.235, -0.02, 0.265, 0.0, 0.09, -0.05],
    tpRun: [-0.08, -0.19, 0.33, 0.42, 0.95, 0.1],
    tpDown: [-0.24, -0.33, 0.2, -0.7, 0.25, -0.3],
};
// 姿勢を決める時に使う、この武器の決まりごと(スナイパーも同じ形の表を持つ)
const K98_IK = {
    state: 'k98',
    scale: K98_SCALE,
    geo: K98_GEO,
    hands: K98_HANDS,
    clips: K98_CLIPS,
    hold: K98_HOLD,
    eyeRelief: K98.eyeRelief,
    openPose: K98_CLIPS.boltOpen.gun[4][1],
    apply: k98ApplyParts,
    after: k98Thumb,
    seats: {
        clip: { seat: 'clipSeat', at: [0, K98_GEO.clipY, K98_GEO.clipZ] },
        round: { seat: 'roundPress', at: [0, K98_GEO.magY + 0.006, K98_GEO.magZ] },
    },
};
const K98_SHOULDER = { fp: [0, -0.453, 0.18] }; // 目から見た、肩の軸の位置(元の体と同じ)

function k98HandTarget(name, u, out) {
    // 置き場所の名前 → 体の座標での手の中心と向き
    const W = u.ik,
        D = W.hands[name],
        k = _k98,
        Y = k.y.set(-D.d[0], -D.d[1], -D.d[2]).normalize(),
        Z = k.z.set(...D.z);
    Z.addScaledVector(Y, -Z.dot(Y)).normalize();
    const X = k.x.crossVectors(Y, Z);
    out.q.setFromRotationMatrix(k.T.makeBasis(X, Y, Z));
    if (D.rig) {
        out.p.set(...D.p);
        return out;
    }
    out.p.set(...D.p);
    if (D.knob) {
        // ボルトの玉: 起こした角度と引いた量に付いて動く
        const g = u.gun,
            a = g.lift * W.geo.boltLift,
            K = W.geo.knob,
            c = Math.cos(a),
            s = Math.sin(a);
        out.p.x += K[0] * c - K[1] * s;
        out.p.y += K[0] * s + K[1] * c;
        out.p.z += K[2] - g.pull * W.geo.boltPull;
    }
    out.p.multiplyScalar(W.scale).applyMatrix4(k.G);
    k.q3.setFromRotationMatrix(k.G);
    out.q.premultiply(k.q3);
    return out;
}
function k98HandTrack(K, t, u, out) {
    const k = _k98;
    let i = 1;
    while (i < K.length && t >= K[i][0]) i++;
    if (i >= K.length) return k98HandTarget(K[K.length - 1][1], u, out);
    const A = K[i - 1],
        C = K[i];
    if (A[1] === C[1]) return k98HandTarget(A[1], u, out);
    const w = k98Ease(Math.max(0, Math.min(1, (t - A[0]) / (C[0] - A[0]))), C[2]);
    k98HandTarget(A[1], u, k.h0);
    k98HandTarget(C[1], u, k.h1);
    const far = k.h0.p.distanceTo(k.h1.p);
    out.p.lerpVectors(k.h0.p, k.h1.p, w);
    out.q.copy(k.h0.q).slerp(k.h1.q, w);
    const arc = Math.sin(w * Math.PI) * Math.min(0.05, far * 0.16);
    out.p.x -= arc * 0.8;
    out.p.y -= arc * 0.15; // まっすぐ動かさず、少し外へ膨らませる
    return out;
}
// 腕1本のIK。肩(親=aimPitchPivot)から手首まで。届かない分だけ腕を少し伸ばす(ほかの銃は常に1.38倍)
const K98_WRIST = 0.0847; // 手首から手の中心まで
function k98Arm(data, i, H, maxStretch) {
    const k = _k98,
        piv = data.armPivots[i],
        elb = data.armElbows[i],
        wr = data.armWrists[i],
        L1 = data.upperArmLen,
        L2 = data.lowerArmLen;
    const S = piv.position,
        W = k.a.set(0, K98_WRIST, 0).applyQuaternion(H.q).add(H.p); // 手首
    const v = k.b.subVectors(W, S),
        dist = Math.max(0.05, v.length()),
        f = Math.max(1, Math.min(maxStretch || 1.75, dist / ((L1 + L2) * 0.965)));
    const a = L1 * f,
        b = L2 * f,
        D = Math.min(dist, (a + b) * 0.9995);
    if (v.lengthSq() < 1e-6) v.set(0, 0, 1);
    v.normalize();
    const ca = Math.max(-1, Math.min(1, (a * a + D * D - b * b) / (2 * a * D))),
        sa = Math.sqrt(1 - ca * ca);
    const pole = i === 0 ? k.c.set(-0.75, -0.95, -0.15) : k.c.set(0.8, -1.0, 0.05);
    pole.addScaledVector(v, -pole.dot(v));
    if (pole.lengthSq() < 1e-4) pole.set(0, 0, -1).addScaledVector(v, v.z);
    pole.normalize(); // ひじは外の下へ
    const U = k.d.copy(v).multiplyScalar(ca).addScaledVector(pole, sa); // 上腕の向き
    const E = k.s.copy(S).addScaledVector(U, a),
        Fd = k.p.copy(S).addScaledVector(v, D).sub(E).normalize(); // 前腕の向き
    const N = k.x.crossVectors(pole, v).normalize(); // ひじの曲がる軸。腕が伸び切った時・畳み切った時も決まるように、上腕と前腕の向きからは出さない
    const Y = k.y.copy(U).negate(),
        Z = k.z.crossVectors(N, Y);
    k.q1.setFromRotationMatrix(k.T.makeBasis(N, Y, Z));
    piv.quaternion.copy(k.q1);
    const Y2 = k.y.copy(Fd).negate(),
        Z2 = k.z.crossVectors(N, Y2);
    k.q2.setFromRotationMatrix(k.T.makeBasis(N, Y2, Z2));
    elb.quaternion.copy(k.q3.copy(k.q1).invert().multiply(k.q2));
    wr.quaternion.copy(k.q3.copy(k.q2).invert().multiply(H.q));
    elb.position.y = -a;
    wr.position.y = -b;
    const ua = data.upperArmMeshes[i],
        la = data.lowerArmMeshes[i];
    ua.scale.y = la.scale.y = f;
    ua.position.y = -a / 2;
    la.position.y = -b / 2;
}
// 物を、手の子のまま「肩の座標での狙った場所」へ置く。手が狙い通りの場所に来ていない時(肩のすぐ近くを通る・届かない)でも、
// 本当の手の位置から逆算するので、銃が手に引っ張られて一瞬ブレることがない
function k98PlaceInHand(data, i, o, pos, quat) {
    const k = _k98,
        sx = o.scale.x,
        M = k.T.identity();
    for (const n of [data.armPivots[i], data.armElbows[i], data.armWrists[i], data.gunAttachPoints[i]]) {
        n.updateMatrix();
        M.multiply(n.matrix);
    }
    M.invert()
        .multiply(k.A.compose(pos, quat, k.one))
        .decompose(o.position, o.quaternion, k.b);
    o.scale.setScalar(sx);
}
function k98Unpose(data) {
    // ほかの武器へ持ち替えた時、IKで付けたひねりを消す
    data.k98On = false;
    for (const p of data.armPivots) p.visible = true;
    for (let i = 0; i < 2; i++) {
        for (const o of [data.armPivots[i], data.armElbows[i], data.armWrists[i]]) o.rotation.z = 0;
    }
    applyArmStretch(data, data.armStretch || 1);
    data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
    data.aimPitchPivot.quaternion.identity();
}
function poseKar98k(mesh, delta) {
    const data = mesh.userData,
        gun = data.heldGun;
    if (!gun || !gun.userData.ik) {
        if (data.k98On) k98Unpose(data);
        return;
    }
    const attach = data.gunAttachPoints[HAND_IDX_RIGHT];
    if (gun.parent !== attach) return;
    data.k98On = true;
    const k = _k98,
        u = gun.userData,
        W = u.ik,
        st = k98State(mesh, W.state),
        local = mesh === player,
        fp = (local && !state.thirdPerson) || kvIs(mesh),
        dt = Math.min(0.05, delta || 0);
    const ent = local ? null : findRemoteEntryByMesh(mesh) || {},
        eq = local ? equipAnim : ent.equipAnim || null,
        ls = local ? state : ent.localState || {},
        wk = u.isAwm ? 'sniper' : 'kar98k';
    if (!local && u.isKar98k) {
        u.gun.trig = (u.gun.trig || 0) * (1 - smoothK(dt, 14));
        k98Advance(st, mesh, u, delta || 0, false);
    } // 相手の Kar98k は、ここで台本を進める
    if (!local && u.isAwm) {
        u.gun.trig = (u.gun.trig || 0) * (1 - smoothK(dt, 14));
        awmAdvance(st, mesh, u, delta || 0, false);
    }
    W.apply(u); // 部品と手を同じ瞬間の状態で置く(ずらすと、速いボルトから手が離れて見える)
    const yaw = mesh.rotation.y,
        pitch = local ? state.pitch : kvIs(mesh) ? kv.pitch : 0;

    // 体の座標 F: 一人称は目(視線に付いて回る)、三人称は両肩の真ん中
    k.e.set(fp ? -pitch : -pitch * 0.75, yaw, 0, 'YXZ');
    k.q.setFromEuler(k.e);
    if (fp) {
        const b = -FP_CAMERA_BACK;
        k.p.set(
            mesh.position.x + Math.sin(yaw) * b,
            mesh.position.y + EYE_HEIGHT - FP_CAMERA_DROP - (local ? cameraSlideDrop + cameraCrouchDrop : kv.drop),
            mesh.position.z + Math.cos(yaw) * b
        );
    } else {
        data.upperBody.updateWorldMatrix(true, false);
        data.upperBody.localToWorld(
            k.p.set(0, data.adsPivotBaseY === undefined ? data.aimPitchPivot.position.y : data.adsPivotBaseY, 0)
        );
    }
    k.F.compose(k.p, k.q, k.one);
    const S = fp ? K98_SHOULDER.fp : K98_P0; // 肩をFの中のいつもの位置に置く
    data.upperBody.updateWorldMatrix(true, false);
    k.A.copy(data.upperBody.matrixWorld).invert().multiply(k.F);
    k.A.decompose(k.a, k.q1, k.b);
    data.aimPitchPivot.quaternion.copy(k.q1);
    data.aimPitchPivot.position.copy(k.c.set(S[0], S[1], S[2]).applyMatrix4(k.A));

    // --- 混ぜる割合
    const ads = fp ? adsBlend : 0;
    st.ads = ads;
    const running =
        !!ls.isRunning &&
        ls.onGround !== false &&
        !ls.sliding &&
        (ls.runHoldTime === undefined || ls.runHoldTime >= RUN_POSE_DELAY) &&
        !st.clip &&
        st.boltIn < 0 &&
        !(local && state.adsActive) &&
        (!eq || eq.state === 'idle');
    const rk = rgStep(st, wk, running, ls, dt);
    let away = 0;
    if (eq) {
        if (eq.state === 'holster') away = 1 - eq.blend;
        else if (eq.state === 'draw') {
            const v = Math.min(1, eq.t / eq.drawDuration);
            away = 1 - k98Ease(Math.min(1, v / 0.86), 'B');
            if (v > 0.55 && !st.drew) {
                st.drew = true;
                if (local) k98Sound('grip');
                k98Kick(st, [0, -0.1, 0, 0.3, 0, -0.55]);
            }
        }
    }
    if (!eq || eq.state !== 'draw') st.drew = false;

    // --- 銃の姿勢 = 構え + 台本 + 走り + 息 + 視点の遅れ + ばね
    const P = k.P,
        H0 = fp ? W.hold.fp : W.hold.tp,
        HR = fp ? W.hold.fpRun : W.hold.tpRun,
        HD = fp ? W.hold.fpDown : W.hold.tpDown;
    const C = st.clip ? W.clips[st.clip] : null,
        pose = k.pose;
    if (C) k98PoseTrack(C.gun, st.t, pose);
    else if (u.gun.open) for (let i = 0; i < 6; i++) pose[i] = W.openPose[i];
    else pose.fill(0);
    let aw = ads;
    if (C && C.ads) aw *= k98Track(C.ads, st.t);
    for (let i = 0; i < 6; i++) P[i] = (H0[i] + (HR[i] - H0[i]) * rk) * (1 - away) + HD[i] * away;
    st.breath += dt;
    const w = rgPhase(st, data.walkPhase || 0, dt),
        mv = data.walkMoving ? 1 : 0;
    st.walk = (st.walk || 0) + (mv - (st.walk || 0)) * smoothK(dt, 8);
    const free = 1 - aw * 0.9,
        bob = st.walk * free * (1 + rk * 1.6),
        B = st.breath;
    P[0] += Math.sin(w) * 0.0055 * bob + Math.sin(B * 0.9) * 0.0012 * free;
    P[1] += -Math.abs(Math.cos(w)) * 0.007 * bob + Math.sin(B * 1.7) * 0.002 * free;
    P[3] += Math.sin(B * 1.7 + 0.6) * 0.0035 * free + Math.sin(w * 2) * 0.006 * bob;
    P[4] += Math.sin(w) * 0.01 * bob * (1 + rk * 2);
    P[5] += Math.sin(w) * 0.012 * bob;
    rgAdd(P, wk, w, rk * st.walk * free, fp);
    if (local && fp) {
        // 視点を振ると、銃が少し遅れて付いてくる
        if (st.yaw === null) {
            st.yaw = state.yaw;
            st.pit = state.pitch;
        }
        const dy = shortestAngleDiff(st.yaw, state.yaw),
            dp = state.pitch - st.pit;
        st.yaw = state.yaw;
        st.pit = state.pitch;
        const lim = 0.075;
        st.sway[0] = Math.max(-lim, Math.min(lim, st.sway[0] - dy * 0.55));
        st.sway[1] = Math.max(-lim, Math.min(lim, st.sway[1] - dp * 0.55));
        const bk = smoothK(dt, 9);
        st.sway[0] -= st.sway[0] * bk;
        st.sway[1] -= st.sway[1] * bk;
        P[4] += st.sway[0] * free;
        P[3] += st.sway[1] * free;
        P[5] += st.sway[0] * 0.6 * free;
        P[0] += st.sway[0] * 0.1 * free;
        const vy = state.onGround ? 0 : Math.max(-9, Math.min(7, state.velocityY));
        st.air += (vy - st.air) * smoothK(dt, 10);
        P[1] -= st.air * 0.0028 * free;
        P[3] += st.air * 0.006 * free;
        if (state.onGround && !st.ground) k98Kick(st, [0, -0.45 * free, 0, -0.5 * free, 0, 0.15]);
        st.ground = state.onGround;
        const sl = state.sliding ? 1 : 0;
        st.slide = (st.slide || 0) + (sl - (st.slide || 0)) * smoothK(dt, 9);
        P[5] -= st.slide * 0.3 * free;
        P[0] += st.slide * 0.02 * free;
    }
    k98Springs(st, dt);
    // のぞく姿勢: 照門の溝と照星の先を、目の正面の線にぴったり合わせる
    const R = W.geo.rear,
        T = W.geo.front,
        ay = -R[1] * W.scale,
        az = W.eyeRelief - R[2] * W.scale,
        tilt = Math.atan2(T[1] - R[1], T[2] - R[2]);
    const AD = [0, ay, az, -tilt, 0, 0];
    for (let i = 0; i < 6; i++) P[i] += (AD[i] - P[i]) * aw;
    const cs = fp ? 1 - 0.35 * aw : 0.8;
    for (let i = 0; i < 6; i++) P[i] += pose[i] * cs + st.sp[i] * (fp ? 1 : 0.8);
    k.e.set(-P[3], P[4], P[5], 'YXZ');
    k.q.setFromEuler(k.e);
    k.G.compose(k.p.set(P[0], P[1], P[2]), k.q, k.one);

    // --- 両手
    const RH = k.H[0],
        LH = k.H[1];
    if (C) k98HandTrack(C.R, st.t, u, RH);
    else k98HandTarget('grip', u, RH);
    if (C && C.L) k98HandTrack(C.L, st.t, u, LH);
    else k98HandTarget('fore', u, LH);
    if (away > 0 && eq && eq.state === 'draw') {
        const v = Math.min(1, eq.t / eq.drawDuration),
            h = 1 - k98Ease(Math.min(1, Math.max(0, (v - 0.12) / 0.48)));
        if (h > 0) {
            k98HandTarget('foreLow', u, k.h1);
            LH.p.lerp(k.h1.p, h);
            LH.q.slerp(k.h1.q, h);
        }
    } // 左手は遅れて前を掴む
    // 肩の座標へ(Fと向きは同じで、位置だけずれている)
    for (const h of k.H) h.p.sub(k.c.set(S[0], S[1], S[2]));
    k98Arm(data, 0, RH, W.stretch);
    k98Arm(data, 1, LH, W.stretch);

    // --- 銃は右手の子なので、手の中での位置に直して置く
    k98PlaceInHand(data, HAND_IDX_RIGHT, gun, k.p.set(P[0] - S[0], P[1] - S[1], P[2] - S[2]), k.q);
    data.gunDesiredWorldQuat = null;
    // --- 手に持っている弾・クリップ・マガジン: 差し込む所で、ちょうど銃の決まった位置に重なる
    if (st.prop) {
        const E = W.seats[st.propKind],
            hi = E.hand || 0,
            H = k.H[hi],
            at = data.gunAttachPoints[hi];
        if (st.prop.parent !== at) at.add(st.prop);
        k98HandTarget(E.seat, u, k.h0);
        k.h0.p.sub(k.c.set(S[0], S[1], S[2]));
        k.q1.copy(k.h0.q).invert();
        k.p
            .set(E.at[0], E.at[1], E.at[2])
            .multiplyScalar(W.scale)
            .applyMatrix4(k.G)
            .sub(k.c.set(S[0], S[1], S[2]))
            .sub(k.h0.p)
            .applyQuaternion(k.q1);
        st.prop.position.copy(k.p);
        st.prop.quaternion.copy(k.q1).multiply(k.q);
        st.prop.scale.setScalar(W.scale);
    }
    const hide = !!W.scoped && fp && state.adsActive;
    for (const p of data.armPivots) p.visible = !hide; // スコープをのぞいている間は、銃と一緒に腕も隠す。のぞいたまま、スコープの無い Kar98k へ替えた時のために、毎フレーム戻す
    if (W.after) W.after(data, u, st, RH, S);
}

// ---------- 通信: 相手の Kar98k ----------
//   撃った合図とリロードの合図だけで、相手の側でも同じ台本を進める(ボルトの合図は使わない)。残りの弾は合図の m と n で合わせる
function k98RemoteEvent(entry, gunData, data) {
    const m = entry.mesh,
        g = gunData.gun,
        st = k98State(m);
    if (!gunData.isKar98k || m.userData.heldGun !== entry.weaponModel) return;
    if (data.type === 'fire') {
        if (data.ins) {
            if (!st.clip && st.boltIn < 0) k98Play(st, g.open ? 'inspectE' : 'inspect');
            return;
        }
        if (st.clip || st.boltIn >= 0) k98Reset(m);
        if (typeof data.m === 'number') g.magAmmo = Math.max(0, Math.min(K98.magSize, data.m));
        g.open = false;
        g.lift = g.pull = 0;
        g.chambered = false;
        g.casing = true;
        g.cocked = false;
        g.trig = 1;
        st.boltIn = K98.boltDelay;
        spawnRemoteBulletsFromEvent(data);
        triggerMuzzleFlashFX(gunData);
        startBarrelSmoke(gunData);
        const v = Math.min(1, 1.15 - m.position.distanceTo(player.position) / 90);
        if (v > 0.06) k98Sound('shot', v);
        k98Kick(st, [0.06, 0.25, -2.0, 2.2, 0.2, 0.8]);
    } else if (data.type === 'reload') {
        if (st.clip || st.boltIn >= 0) k98Reset(m);
        if (typeof data.m === 'number') g.magAmmo = Math.max(0, Math.min(K98.magSize, data.m));
        g.chambered = !!data.chamberWasLive;
        g.open = !g.chambered && g.magAmmo === 0;
        g.lift = g.pull = g.open ? 1 : 0;
        st.stop = false;
        const n = Math.max(1, Math.min(K98.magSize, data.n | 0 || K98.magSize));
        if (g.open && n >= K98.magSize) k98Play(st, 'clip');
        else {
            st.need = n;
            k98Play(st, g.open ? 'round' : 'open');
        }
    }
}
