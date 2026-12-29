// ---------- 姿勢 ----------
const _chtK = {
    F: new THREE.Matrix4(),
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
    P: new Float64Array(6),
    S: new THREE.Vector3(),
    H: [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })),
};
// 構え [左右(+左), 上下, 前後, 上向き, 左向き, 傾き]。体の座標: 一人称は目、三人称は両肩の真ん中
// 手: ax=握っている棒の向き(手首の向きは腕に合わせて自動) / d,z=指先の向きと手の幅の向き / rig=武器ではなく体に付いている
const CHT_REST_L = { rig: 1, fp: [0.3, -0.62, 0.24], tp: [0.3, -0.56, 0.06], d: [0, -0.85, 0.5], z: [1, 0, 0] };
const CHT_G = { p: [0, -0.07, -0.012], d: [0.2, 0.25, 0.94], z: [0.1, -0.94, 0.3] };
const CHT_POSE = {
    eyelaser: {
        fp: [0, 0, 0, 0, 0, 0],
        tp: [0, 0, 0, 0, 0, 0],
        eyes: 1,
        R: { rig: 1, fp: [-0.3, -0.335, 0.48], tp: [-0.33, -0.42, 0.2], d: [0.12, 0.42, 0.9], z: [-0.92, 0.32, 0.0] },
        L: { rig: 1, fp: [0.3, -0.335, 0.48], tp: [0.33, -0.42, 0.2], d: [-0.12, 0.42, 0.9], z: [-0.92, -0.32, 0.0] },
    },
    minigun: {
        fp: [-0.2, -0.3, 0.33, 0.02, 0.075, -0.04],
        tp: [-0.17, -0.33, 0.25, 0, 0.05, 0],
        run: [0.02, -0.06, 0.0, -0.16, 0.3, 0.1],
        R: Object.assign({}, CHT_G, { p: [0, -0.08, -0.078] }),
        L: { p: [0.118, -0.018, 0.15], ax: [0, 1, 0] },
    },
    flamer: {
        fp: [-0.165, -0.245, 0.34, 0.03, 0.07, -0.04],
        tp: [-0.17, -0.22, 0.26, 0, 0.06, 0],
        run: [0.06, -0.08, 0.02, 0.24, 0.62, 0.16],
        R: Object.assign({}, CHT_G, { p: [0, -0.06, -0.014] }),
        L: { p: [0, -0.062, 0.225], ax: [0, 1, 0.1] },
    },
    redpistol: {
        fp: [-0.12, -0.205, 0.5, 0.02, 0.045, -0.03],
        tp: [-0.11, -0.04, 0.43, 0, 0.04, 0],
        run: [0.02, -0.1, -0.06, 0.55, 0.5, 0.12],
        R: Object.assign({}, CHT_G, { p: [0, -0.05, -0.034] }),
        L: { p: [0.034, -0.062, -0.02], d: [-0.55, 0.22, 0.8], z: [0.1, -0.94, 0.3] },
    },
    aimbot: {
        fp: [-0.13, -0.2, 0.48, 0.02, 0.045, -0.03],
        tp: [-0.12, -0.05, 0.42, 0, 0.04, 0],
        run: [0.02, -0.1, -0.06, 0.5, 0.5, 0.12],
        R: Object.assign({}, CHT_G, { p: [0, -0.044, -0.022] }),
        L: { p: [0.034, -0.056, -0.008], d: [-0.55, 0.22, 0.8], z: [0.1, -0.94, 0.3] },
    },
    banhammer: {
        fp: [-0.25, -0.47, 0.52, -0.34, 0.12, 0.24],
        tp: [-0.15, -0.33, 0.34, -0.1, 0.1, 0.16],
        run: [0.04, -0.06, 0.0, 0.35, 0.1, 0.2],
        R: { p: [0, 0.13, 0], ax: [0, -1, 0] },
        L: { p: [0, -0.085, 0], ax: [0, -1, 0] },
    },
    glitchblade: {
        fp: [-0.24, -0.3, 0.5, -0.5, 0.2, 0.38],
        tp: [-0.3, -0.26, 0.33, -0.55, 0.1, 0.2],
        run: [0.02, -0.1, -0.12, -0.35, 0.2, 0.55],
        R: { p: [0, 0, 0], ax: [0, -1, 0] },
        L: CHT_REST_L,
    },
    wallhack: {
        fp: [-0.15, -0.23, 0.44, 0.16, 0.1, 0.04],
        tp: [-0.19, -0.14, 0.38, 0.1, 0.1, 0],
        run: [0.02, -0.14, -0.04, -0.3, 0.2, 0.2],
        R: { p: [-0.012, -0.018, 0.05], d: [0.2, 0.95, 0.1], z: [0.96, -0.2, 0.05] },
        L: CHT_REST_L,
    },
    holoproj: {
        fp: [-0.19, -0.27, 0.5, 0.04, 0.1, 0],
        tp: [-0.21, -0.2, 0.4, 0, 0.1, 0],
        run: [0.02, -0.12, -0.04, -0.2, 0.2, 0.2],
        R: { p: [0, -0.048, -0.012], d: [0.1, 0.12, 0.98], z: [0.99, 0.0, -0.1] },
        L: CHT_REST_L,
    },
    godmode: {
        fp: [-0.17, -0.255, 0.47, 0.05, 0.1, 0],
        tp: [-0.21, -0.22, 0.38, 0, 0.1, 0],
        run: [0.02, -0.12, -0.04, -0.2, 0.2, 0.2],
        R: { p: [0, -0.046, -0.01], d: [0.1, 0.12, 0.98], z: [0.99, 0.0, -0.1] },
        L: CHT_REST_L,
    },
};
const CHT_DOWN = [0.02, -0.4, -0.14, -0.55, 0.25, -0.3]; // しまっている時に足す
const CHT_SHOULDER = [0, -0.453, 0.18]; // 目から見た、肩の軸の位置
function chtEase(u, e) {
    if (e === 'L') return u;
    if (e === 'S') return u * u * (3 - 2 * u);
    if (e === 'I') return u * u * (0.3 + 0.7 * u);
    if (e === 'O') return 1 - (1 - u) * (1 - u) * (1 - u);
    if (e === 'B') {
        const c = 1.35,
            q = u - 1;
        return 1 + (c + 1) * q * q * q + c * q * q;
    }
    return u * u * u * (u * (u * 6 - 15) + 10);
}
function chtTrack(K, t, out) {
    // [時刻, 6つの値, 動き方] の並び。out へ足す
    let i = 1;
    while (i < K.length - 1 && t >= K[i][0]) i++;
    const A = K[i - 1],
        C = K[i],
        k = chtEase(Math.max(0, Math.min(1, (t - A[0]) / (C[0] - A[0]))), C[2]);
    for (let n = 0; n < 6; n++) out[n] += A[1][n] + (C[1][n] - A[1][n]) * k;
}
const CHT_Z = [0, 0, 0, 0, 0, 0];
const CHT_SWING = {
    // 振りかぶる(頭が背中へ回るまで溜める)→ 叩きつける → 地面で弾んで止まる → 戻す
    banhammer: [
        [0, CHT_Z],
        [0.3, [0.05, 0.3, -0.16, 1.18, -0.06, -0.1]],
        [0.37, [0.05, 0.32, -0.17, 1.26, -0.06, -0.12]],
        [0.47, [0.2, 0.08, 0.08, -1.2, 0.02, -0.18], 'I'],
        [0.54, [0.2, 0.12, 0.06, -1.02, 0.02, -0.16], 'O'],
        [0.68, [0.2, 0.08, 0.07, -1.14, 0.02, -0.17]],
        [1.02, CHT_Z],
    ],
    // 右上から左下へ / 左から右へ 交互に斬る
    glitchR: [
        [0, CHT_Z],
        [0.07, [-0.05, 0.16, -0.06, 0.55, -0.35, -0.55]],
        [0.17, [0.3, -0.02, 0.1, -0.75, 0.95, 1.0], 'I'],
        [0.22, [0.34, -0.05, 0.08, -0.85, 1.15, 1.15], 'O'],
        [0.36, CHT_Z],
    ],
    glitchL: [
        [0, CHT_Z],
        [0.07, [0.3, 0.1, -0.04, 0.1, 0.9, 1.25]],
        [0.17, [-0.02, 0.04, 0.12, -0.6, -0.55, 0.55], 'I'],
        [0.22, [-0.06, 0.02, 0.1, -0.65, -0.75, 0.4], 'O'],
        [0.36, CHT_Z],
    ],
    use: [
        [0, CHT_Z],
        [0.12, [0.06, 0.09, 0.05, 0.1, 0.05, 0.05], 'O'],
        [0.28, [0.06, 0.09, 0.05, 0.12, 0.05, 0.05]],
        [0.42, CHT_Z],
    ],
    reload: [
        [0, CHT_Z],
        [0.2, [0.03, 0.03, -0.04, 0.3, 0.3, -0.3]],
        [0.8, [0.03, 0.03, -0.04, 0.26, 0.34, -0.34]],
        [1, CHT_Z],
    ],
};
function chtKick(st, v) {
    for (let i = 0; i < 6; i++) st.sp[6 + i] += v[i];
}
function chtSprings(st, dt) {
    const n = Math.max(1, Math.ceil(dt * 240)),
        h = dt / n;
    for (let s = 0; s < n; s++)
        for (let i = 0; i < 6; i++) {
            st.sp[6 + i] += (-230 * st.sp[i] - 19 * st.sp[6 + i]) * h;
            st.sp[i] += st.sp[6 + i] * h;
        }
}
const CHT_WRIST = 0.0847; // 手首から手の中心まで
function chtHand(D, fp, out) {
    // 手の中心と向き(体の座標)
    const k = _chtK;
    if (D.rig) out.p.set(...(fp ? D.fp : D.tp));
    else out.p.set(...D.p).applyMatrix4(k.G);
    if (!D.rig) k.q3.setFromRotationMatrix(k.G);
    else k.q3.identity();
    if (D.ax) {
        // 棒を握る手: 手首は、肩から来る腕に合わせる
        const Z = k.z
                .set(...D.ax)
                .normalize()
                .applyQuaternion(k.q3),
            d = k.d.copy(out.p).sub(k.S);
        d.y += 0.1;
        d.addScaledVector(Z, -d.dot(Z));
        if (d.lengthSq() < 0.004) d.set(0, 0, 1).applyQuaternion(k.q3);
        d.normalize();
        const Y = k.y.copy(d).negate(),
            X = k.x.crossVectors(Y, Z);
        out.q.setFromRotationMatrix(k.T.makeBasis(X, Y, Z));
        return out;
    }
    const Y = k.y.set(-D.d[0], -D.d[1], -D.d[2]).normalize(),
        Z = k.z.set(...D.z);
    Z.addScaledVector(Y, -Z.dot(Y)).normalize();
    const X = k.x.crossVectors(Y, Z);
    out.q.setFromRotationMatrix(k.T.makeBasis(X, Y, Z));
    if (!D.rig) out.q.premultiply(k.q3);
    return out;
}
function chtArm(data, i, H) {
    // 腕1本のIK。肩(親=aimPitchPivot)から手首まで。届かない分だけ少し伸ばす
    const k = _chtK,
        piv = data.armPivots[i],
        elb = data.armElbows[i],
        wr = data.armWrists[i],
        L1 = data.upperArmLen,
        L2 = data.lowerArmLen;
    const S = piv.position,
        W = k.a.set(0, CHT_WRIST, 0).applyQuaternion(H.q).add(H.p),
        v = k.b.subVectors(W, S),
        dist = Math.max(0.05, v.length()),
        f = Math.max(1, Math.min(1.9, dist / ((L1 + L2) * 0.965)));
    const a = L1 * f,
        b = L2 * f,
        D = Math.min(dist, (a + b) * 0.9995);
    if (v.lengthSq() < 1e-6) v.set(0, 0, 1);
    v.normalize();
    const ca = Math.max(-1, Math.min(1, (a * a + D * D - b * b) / (2 * a * D))),
        sa = Math.sqrt(1 - ca * ca),
        pole = i === 0 ? k.c.set(-0.75, -0.95, -0.15) : k.c.set(0.8, -1.0 + (H.el || 0), 0.05);
    pole.addScaledVector(v, -pole.dot(v));
    if (pole.lengthSq() < 1e-4) pole.set(0, 0, -1).addScaledVector(v, v.z);
    pole.normalize(); // ひじは外の下へ
    const U = k.d.copy(v).multiplyScalar(ca).addScaledVector(pole, sa),
        E = k.s.copy(S).addScaledVector(U, a),
        Fd = k.p.copy(S).addScaledVector(v, D).sub(E).normalize(),
        N = k.x.crossVectors(pole, v).normalize(); // ひじの曲がる軸。腕が伸び切った時・畳み切った時も決まるように、上腕と前腕の向きからは出さない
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
// 武器を、手の子のまま狙った場所へ置く。手が狙い通りに来ていない時も、本当の手の位置から逆算するのでブレない
function chtPlaceInHand(data, o, pos, quat) {
    const k = _chtK,
        M = k.T.identity(),
        i = HAND_IDX_RIGHT;
    for (const n of [data.armPivots[i], data.armElbows[i], data.armWrists[i], data.gunAttachPoints[i]]) {
        n.updateMatrix();
        M.multiply(n.matrix);
    }
    M.invert()
        .multiply(k.A.compose(pos, quat, k.one))
        .decompose(o.position, o.quaternion, k.b);
}
function unposeCheat(mesh) {
    // ほかの武器へ持ち替えた時、IKで付けたひねりを消す(毎フレームの頭で見る)
    const d = mesh.userData;
    if (
        !d.chtOn ||
        (d.heldGun && (d.heldGun.userData.isCheat || d.heldGun.userData.isRevolver || d.heldGun.userData.isHd))
    )
        return;
    d.chtOn = false;
    if (d.cht) chtStClear(d.cht, '');
    for (let i = 0; i < 2; i++) for (const o of [d.armPivots[i], d.armElbows[i], d.armWrists[i]]) o.rotation.z = 0;
    applyArmStretch(d, d.armStretch || 1);
    d.aimPitchPivot.position.set(0, d.adsPivotBaseY, 0);
    d.aimPitchPivot.quaternion.identity();
}
function poseCheat(mesh, delta) {
    const data = mesh.userData,
        gun = data.heldGun,
        key = gun && gun.userData.isCheat;
    if (!key) return;
    const attach = data.gunAttachPoints[HAND_IDX_RIGHT];
    if (gun.parent !== attach) return;
    data.chtOn = true;
    const k = _chtK,
        kb = chtBase(key),
        u = gun.userData,
        W = CHT_POSE[kb],
        st = chtState(mesh),
        local = mesh === player,
        fp = (local && !state.thirdPerson && !duelResultShow.active) || kvIs(mesh),
        dt = Math.min(0.05, delta || 0),
        c = CHT[key];
    if (st.key !== key) chtStClear(st, key);
    const entry = local ? null : findRemoteEntryByMesh(mesh),
        eq = local ? equipAnim : (entry && entry.equipAnim) || null,
        yaw = mesh.rotation.y,
        pitch = local && !duelResultShow.active ? state.pitch : kvIs(mesh) ? kv.pitch : 0;
    // 時間を進める
    if (st.swing >= 0) {
        st.swing += delta || 0;
        if (st.swing >= c.swing) st.swing = -1;
    }
    if (st.use >= 0) {
        st.use += delta || 0;
        if (st.use >= c.use) st.use = -1;
    }
    if (st.rel >= 0) {
        st.rel += delta || 0;
        if (st.rel >= (c.reload || c.rangeRefill || 1)) st.rel = -1;
    }
    if (st.fire > 0) st.fire -= delta || 0;
    if (VT[kb] && !local) vtAdvance(mesh, st, u, delta || 0, false);
    if (st.goal) st.aim.lerp(st.goal, smoothK(dt, 22));
    if (local) st.dir = currentAimForward();
    // 体の座標
    k.e.set(fp ? -pitch : -pitch * 0.75, yaw, 0, 'YXZ');
    k.q.setFromEuler(k.e);
    if (data.adsPivotBaseY === undefined) data.adsPivotBaseY = data.aimPitchPivot.position.y;
    if (fp) {
        const b = -FP_CAMERA_BACK;
        k.p.set(
            mesh.position.x + Math.sin(yaw) * b,
            mesh.position.y + EYE_HEIGHT - FP_CAMERA_DROP - (local ? cameraSlideDrop + cameraCrouchDrop : kv.drop),
            mesh.position.z + Math.cos(yaw) * b
        );
    } else {
        data.upperBody.updateWorldMatrix(true, false);
        data.upperBody.localToWorld(k.p.set(0, data.adsPivotBaseY, 0));
    }
    k.F.compose(k.p, k.q, k.one);
    const S = fp ? CHT_SHOULDER : CHT_Z;
    data.upperBody.updateWorldMatrix(true, false);
    k.A.copy(data.upperBody.matrixWorld).invert().multiply(k.F);
    k.A.decompose(k.a, k.q1, k.b);
    data.aimPitchPivot.quaternion.copy(k.q1);
    data.aimPitchPivot.position.copy(k.c.set(S[0], S[1], S[2]).applyMatrix4(k.A));
    // 武器の姿勢 = 構え + 走り + 振り + 息 + 視点の遅れ + ばね
    const P = k.P,
        H0 = fp ? W.fp : W.tp,
        busy = st.swing >= 0 || st.use >= 0 || st.rel >= 0 || st.fire > 0 || !!st.clip,
        ls = local ? state : (entry && entry.localState) || {};
    const running =
        W.run &&
        !!ls.isRunning &&
        ls.onGround !== false &&
        !ls.sliding &&
        (ls.runHoldTime === undefined || ls.runHoldTime >= RUN_POSE_DELAY) &&
        !busy &&
        (!eq || eq.state === 'idle');
    const rk = rgStep(st, kb, !!running, ls, dt);
    let away = 0;
    if (eq) {
        if (eq.state === 'holster') away = 1 - eq.blend;
        else if (eq.state === 'draw')
            away = 1 - chtEase(Math.min(1, eq.t / Math.max(0.01, eq.drawDuration) / 0.9), 'B');
    }
    for (let i = 0; i < 6; i++) P[i] = H0[i] + (W.run ? W.run[i] * rk : 0) + CHT_DOWN[i] * away;
    if (st.swing >= 0)
        chtTrack(
            kb === 'banhammer' ? CHT_SWING.banhammer : st.side > 0 ? CHT_SWING.glitchR : CHT_SWING.glitchL,
            st.swing,
            P
        );
    if (VT[kb]) vtPoseAdd(kb, st, P, dt, local);
    else if (st.use >= 0) chtTrack(CHT_SWING.use, st.use, P);
    if (st.rel >= 0) chtTrack(CHT_SWING.reload, st.rel / (c.reload || c.rangeRefill), P);
    st.breath += dt;
    const w = rgPhase(st, data.walkPhase || 0, dt),
        B = st.breath;
    st.walk += ((data.walkMoving ? 1 : 0) - st.walk) * smoothK(dt, 8);
    const bob = st.walk * (1 + rk * 1.6),
        hv = kb === 'minigun' || kb === 'banhammer' || kb === 'hmg' ? 1.5 : 1;
    P[0] += (Math.sin(w) * 0.0055 * bob + Math.sin(B * 0.9) * 0.0012) * hv;
    P[1] += (-Math.abs(Math.cos(w)) * 0.007 * bob + Math.sin(B * 1.7) * 0.0022) * hv;
    P[3] += Math.sin(B * 1.7 + 0.6) * 0.004 + Math.sin(w * 2) * 0.006 * bob;
    P[4] += Math.sin(w) * 0.01 * bob * (1 + rk * 2);
    P[5] += Math.sin(w) * 0.012 * bob;
    rgAdd(P, kb, w, rk * st.walk, fp);
    if (local && fp) {
        if (st.yaw === null) {
            st.yaw = state.yaw;
            st.pit = state.pitch;
        }
        const dy = shortestAngleDiff(st.yaw, state.yaw),
            dp = state.pitch - st.pit,
            lim = 0.075;
        st.yaw = state.yaw;
        st.pit = state.pitch;
        st.sway[0] = Math.max(-lim, Math.min(lim, st.sway[0] - dy * 0.55));
        st.sway[1] = Math.max(-lim, Math.min(lim, st.sway[1] - dp * 0.55));
        const bk = smoothK(dt, 9 / hv);
        st.sway[0] -= st.sway[0] * bk;
        st.sway[1] -= st.sway[1] * bk;
        P[4] += st.sway[0];
        P[3] += st.sway[1];
        P[5] += st.sway[0] * 0.6;
        P[0] += st.sway[0] * 0.1;
        const vy = state.onGround ? 0 : Math.max(-9, Math.min(7, state.velocityY));
        st.air += (vy - st.air) * smoothK(dt, 10);
        P[1] -= st.air * 0.0028;
        P[3] += st.air * 0.006;
        if (state.onGround && !st.ground) chtKick(st, [0, -0.45, 0, -0.5, 0, 0.15]);
        st.ground = state.onGround;
    }
    chtSprings(st, dt);
    for (let i = 0; i < 6; i++) P[i] += st.sp[i] * (fp ? 1 : 0.8);
    k.e.set(-P[3], P[4], P[5], 'YXZ');
    k.q.setFromEuler(k.e);
    k.G.compose(k.p.set(P[0], P[1], P[2]), k.q, k.one);
    k.S.set(S[0], S[1], S[2]);
    // 両手
    const RH = k.H[0],
        LH = k.H[1];
    if (VT[kb]) {
        vtParts(u, kb, st, local, dt, mesh);
        vtHands(kb, st, u, fp, k.H, dt);
    } else {
        chtHand(W.R, fp, RH);
        chtHand(W.L, fp, LH);
    }
    if (W.L === CHT_REST_L) {
        LH.p.x += Math.sin(B * 1.3) * 0.004;
        rgFree(LH, w, st.walk, rk);
    }
    if (W.eyes) {
        // 素手: 走ると交互に振り、撃つ間は握りこぶしに力を込めて後ろへ引く
        const f = Math.max(0, Math.min(1, st.fire / 0.1));
        st.kick += (f - st.kick) * smoothK(dt, 12);
        for (const [h, s] of [
            [RH, -1],
            [LH, 1],
        ]) {
            h.p.z -= Math.sin(w) * s * 0.09 * st.walk * (1 - st.kick) - 0.1 * st.kick;
            h.p.y +=
                Math.abs(Math.sin(w)) * 0.02 * st.walk +
                0.05 * st.kick +
                (Math.random() - 0.5) * 0.006 * st.kick -
                away * 0.25;
            h.p.x += s * 0.05 * st.kick;
        }
    }
    if (st.rel >= 0 && kb === 'aimbot') {
        // 左手で弾倉を抜いて、差し直す
        const t = st.rel / c.reload,
            o = chtEase(Math.max(0, Math.min(1, t < 0.62 ? t / 0.2 : (0.8 - t) / 0.18))),
            far = Math.max(0, Math.min(1, t < 0.62 ? (t - 0.18) / 0.16 : (0.62 - t) / 0.1 + 1)),
            g = k.c.set(0.004, -0.08 - 0.05 * 0, 0.112).applyMatrix4(k.G);
        g.y -= 0.34 * chtEase(far);
        g.x += 0.1 * far;
        LH.p.lerp(g, o);
    }
    for (const h of k.H) h.p.sub(k.S);
    chtArm(data, 0, RH);
    chtArm(data, 1, LH);
    if (W.eyes) {
        // 光る目は顔に付ける
        gun.visible = !fp && mesh.visible !== false;
        u.photoRay.visible = false;
        mesh.updateMatrixWorld(true);
        data.head.getWorldPosition(k.p);
        k.a.set(Math.sin(yaw), 0, Math.cos(yaw));
        k.p.addScaledVector(k.a, 0.372);
        k.p.y += 0.04;
        attach.updateWorldMatrix(true, false);
        attach.worldToLocal(k.p);
        gun.position.copy(k.p);
        attach.getWorldQuaternion(k.q2);
        gun.quaternion.copy(k.q2.invert()).multiply(k.q3.setFromEuler(k.e.set(0, yaw, 0, 'YXZ')));
    } else chtPlaceInHand(data, gun, k.p.set(P[0], P[1], P[2]).sub(k.S), k.q);
    data.gunDesiredWorldQuat = null;
    chtParts(u, kb, st, local, dt, c);
    if (kb === 'eyelaser') chtBeamDraw(st, mesh, dt);
    else if (kb === 'flamer') {
        mesh.updateMatrixWorld(true);
        chtFlameDraw(st, gun, mesh, dt);
    }
}
// 動く部品
function chtParts(u, key, st, local, dt, c) {
    if (key === 'minigun') {
        const t = local ? cht.spin : st.fire > 0 ? 1 : 0;
        st.spin += (t - st.spin) * smoothK(dt, 8);
        st.rot += st.spin * 46 * dt;
        u.rotor.rotation.z = st.rot;
    } else if (key === 'flamer') u.pilot.scale.setScalar(0.85 + Math.random() * 0.35);
    else if (key === 'redpistol') {
        const n = local ? u.gun.magAmmo : 2;
        u.lamps[0].visible = n > 1;
        u.lamps[1].visible = n > 0;
    } else if (key === 'aimbot') {
        u.holo.rotation.z += dt * (local && cht.lock ? 7 : 1.6);
        u.holo.scale.setScalar(local && cht.lock ? 0.82 : 1);
        const t = st.rel / c.reload,
            o =
                st.rel < 0
                    ? 0
                    : t < 0.62
                      ? chtEase(Math.max(0, Math.min(1, (t - 0.18) / 0.16)))
                      : chtEase(Math.max(0, Math.min(1, (0.72 - t) / 0.1)));
        u.mag.position.y = -0.032 - 0.34 * o;
        u.mag.visible = o < 0.97;
    } else if (key === 'glitchblade') {
        u.glitchT -= dt;
        if (u.glitchT <= 0) {
            u.glitchT = 0.05 + Math.random() * 0.09;
            const a = st.swing >= 0 ? 2.2 : 1;
            for (const s of u.segs) {
                const j = Math.random() < 0.34 * a;
                s.position.z = j ? (Math.random() - 0.5) * 0.05 * a : 0;
                s.position.x = j ? (Math.random() - 0.5) * 0.02 : 0;
                s.visible = Math.random() > 0.05 * a;
            }
        }
    } else if (key === 'godmode') {
        const T = st.breath;
        u.r1.rotation.y = T * 1.6;
        u.r2.rotation.x = 0.4 + T * 2.1;
        u.orb.scale.setScalar(
            1 + Math.sin(T * 4) * 0.06 + (st.use >= 0 ? 0.6 * Math.sin((st.use / 0.42) * Math.PI) : 0)
        );
        u.halo.position.y = 0.172 + Math.sin(T * 2) * 0.004;
    }
}

// ---------- 画面 ----------
function chtAmmoText(k) {
    const n = WEAPON_DISPLAY_NAME[k] + '  ',
        c = CHT[k],
        kb = chtBase(k),
        g = c.mag && player.userData.heldGun.userData.gun;
    if (VT[k] && g)
        return n + (vtReloading() ? 'リロード中' : g.magAmmo + ' / ' + (isReserveLimited() ? duelReserve[k] : '∞'));
    if (k === 'boomerang')
        return (
            n +
            (vtB.on
                ? vtB.ph === 'ground'
                    ? '拾う / ' + Math.ceil(cht.cd[k] || 0) + 's'
                    : '飛行中'
                : vtB.n + ' / ' + c.stock + (vtB.n < c.stock ? '  +1まで ' + Math.ceil(c.regen - vtB.rt) + 's' : ''))
        );
    if (k === 'holoproj') return n + HOLO.mode[holo.me.m];
    if (g)
        return (
            n +
            (cht.rel >= 0
                ? 'リロード中'
                : g.magAmmo + ' / ' + (c.perRound ? (duel.active ? 'このラウンドは補充なし' : '2') : '∞'))
        );
    if (c.heatUp) return n + (cht.over ? '冷却中 ' : '熱 ') + Math.round(cht.heat * 10) * 10 + '%';
    const cd = cht.cd[k];
    if (kb === 'glitchblade') return n + (cd > 0 ? 'ブリンク ' + Math.ceil(cd) + 's' : 'ブリンク READY');
    if (kb === 'banhammer')
        return n + (isLiteCheat(k) ? (cd > 0 ? '' : 'READY') : localMini ? '当たると追放' : HAM[k].ui);
    return n + (cd > 0 ? Math.ceil(cd) + 's' : 'READY');
}
