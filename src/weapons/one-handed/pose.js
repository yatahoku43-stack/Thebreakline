// ---------- 姿勢 ----------
function hdHand(D, name, u, fp, out) {
    const k = _chtK,
        S = D.hands[name];
    if (!S.ch) return chtHand(S, fp, out);
    _hdk.G.copy(k.G);
    k.G.multiply(D.chamber(u));
    chtHand(S, fp, out);
    k.G.copy(_hdk.G);
    return out;
}
function hdHandTrack(D, K, t, u, fp, idle, last, out) {
    // '=' は直前の手の場所、'@' はその時の構えの場所
    const at = (n, o) => {
        if (n === '=' && last) {
            o.p.copy(last.p);
            o.q.copy(last.q);
            return o;
        }
        return hdHand(D, n === '@' || n === '=' ? idle : n, u, fp, o);
    };
    let i = 1;
    while (i < K.length && t >= K[i][0]) i++;
    if (i >= K.length) return at(K[K.length - 1][1], out);
    const A = K[i - 1],
        C = K[i];
    if (A[1] === C[1]) return at(A[1], out);
    const w = chtEase(Math.max(0, Math.min(1, (t - A[0]) / (C[0] - A[0]))), C[2]),
        a = at(A[1], _hdk.ha),
        b = at(C[1], _hdk.hb),
        arc = Math.sin(w * Math.PI) * Math.min(0.05, a.p.distanceTo(b.p) * 0.16);
    out.p.lerpVectors(a.p, b.p, w);
    out.q.copy(a.q).slerp(b.q, w);
    out.p.x += arc * 0.8 * _hdk.sx;
    out.p.y -= arc * 0.3;
    return out;
}
function hdRight(D, C, st, u, fp, rk, dt, out) {
    // two の武器の右手
    const idle = rk > 0.3 && D.runR ? D.runR : 'grip',
        L = st.lastR,
        own = C && C.R;
    _hdk.sx = -1;
    if (own) hdHandTrack(D, C.R, st.t, u, fp, idle, L, out);
    else hdHand(D, idle, u, fp, out);
    _hdk.sx = 1;
    if (!C && idle !== st.idleR) st.hmR = 0;
    st.idleR = idle;
    if (L) {
        if (st.hmR < 1) {
            st.hmR = Math.min(1, st.hmR + dt / 0.16);
            if (!(own && C.R[0][1] === '=')) {
                const m = 1 - chtEase(st.hmR);
                out.p.lerp(L.p, m);
                out.q.slerp(L.q, m);
            }
        }
    } else {
        st.lastR = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
        st.hmR = 1;
    }
    if ((st.hmR >= 1 && !C) || !L) {
        st.lastR.p.copy(out.p);
        st.lastR.q.copy(out.q);
    }
    st.nowR = st.nowR || { p: new THREE.Vector3(), q: new THREE.Quaternion() };
    st.nowR.p.copy(out.p);
    st.nowR.q.copy(out.q);
}
function hdRoll(D, roll, p, q) {
    // 指を中心に回す
    const k = _chtK,
        n = k.a.set(...D.spinPiv);
    k.q2.setFromAxisAngle(k.b.set(1, 0, 0), -roll * Math.PI * 2);
    k.c.copy(n).applyQuaternion(k.q2);
    n.sub(k.c).applyQuaternion(q);
    p.add(n);
    q.multiply(k.q2);
}
function hdPlaceLeft(data, o, pos, quat) {
    // 左手の武器(chtPlaceInHand と同じ計算)
    const k = _chtK,
        M = k.T.identity(),
        i = HAND_IDX_LEFT;
    for (const n of [data.armPivots[i], data.armElbows[i], data.armWrists[i], data.gunAttachPoints[i]]) {
        n.updateMatrix();
        M.multiply(n.matrix);
    }
    M.invert()
        .multiply(k.A.compose(pos, quat, k.one))
        .decompose(o.position, o.quaternion, k.b);
}
function poseHd(mesh, delta) {
    const data = mesh.userData,
        gun = data.heldGun,
        key = gun && gun.userData.isHd;
    if (!key || !data.gunAttachPoints || (mesh === player && duelResultShow.active)) return;
    const attach = data.gunAttachPoints[HAND_IDX_RIGHT];
    if (gun.parent !== attach) return;
    const st = hdState(mesh);
    if (st.key !== key) hdClear(mesh, key);
    data.chtOn = true;
    const k = _chtK,
        D = HD[key],
        u = gun.userData,
        local = mesh === player,
        fp = (local && !state.thirdPerson) || kvIs(mesh),
        dt = Math.min(0.05, delta || 0),
        C = hdClip(st);
    const entry = local ? null : findRemoteEntryByMesh(mesh),
        eq = local ? equipAnim : (entry && entry.equipAnim) || null,
        yaw = mesh.rotation.y,
        pitch = local ? state.pitch : kvIs(mesh) ? kv.pitch : 0;
    // 体の座標: 一人称は目(視線に付いて回る)、三人称は両肩の真ん中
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
    // 今の構え = 銃と剣の間 + 走り
    const H = _hdk.H,
        P = k.P,
        ls = local ? state : (entry && entry.localState) || {},
        bl = D.blade ? st.bl * st.bl * (3 - 2 * st.bl) : 0;
    const running =
        !!ls.isRunning &&
        ls.onGround !== false &&
        !ls.sliding &&
        (ls.runHoldTime === undefined || ls.runHoldTime >= RUN_POSE_DELAY) &&
        !C &&
        st.mix >= 1 &&
        !(D.keepBlade && st.blT) &&
        (!eq || eq.state === 'idle');
    const rk = rgStep(st, key, running, ls, dt);
    for (let i = 0; i < 6; i++) {
        H[i] = D.stance[i] + (D.blade ? (D.blade[i] - D.stance[i]) * bl : 0);
        H[i] += (D.run[i] - H[i]) * rk;
    }
    if (C) hdTrack(C.gun, st.t, st.from, H, P);
    else {
        if (st.mix < 1) st.mix = Math.min(1, st.mix + dt / 0.2);
        const m = chtEase(st.mix);
        for (let i = 0; i < 6; i++) P[i] = st.from[i] + (H[i] - st.from[i]) * (st.mix < 1 ? m : 1);
    }
    st.cur.set(P);
    const away = eq && eq.state === 'holster' ? 1 - eq.blend : 0;
    for (let i = 0; i < 6; i++) P[i] += D.down[i] * away;
    if (!fp) for (let i = 0; i < 3; i++) P[i] += D.tp[i];
    // 指で回す時は、体や顔に当たらないように少し外へ出す
    let roll = 0;
    if (C && C.roll) {
        roll = revTrack(C.roll, st.t);
        const f = roll - Math.floor(roll + 1e-6);
        P[0] -= D.spinOut[fp ? 0 : 1] * Math.min(1, Math.sin(Math.max(0, f) * Math.PI) * 1.8);
    }
    const Q = _hdk.Q,
        off = D.dual ? data[D.dual] : null;
    let roll2 = 0;
    if (D.dual) {
        // 左手の武器: 右の鏡。撃つ・投げる動きは左右別々
        Q.set(st.cur);
        for (let i = 0; i < 6; i++) Q[i] += D.down[i] * away + (!fp && i < 3 ? D.tp[i] : 0);
        if (C && C.roll2) {
            roll2 = revTrack(C.roll2, st.t);
            const f = roll2 - Math.floor(roll2 + 1e-6);
            Q[0] -= D.spinOut[fp ? 0 : 1] * Math.min(1, Math.sin(Math.max(0, f) * Math.PI) * 1.8);
        }
        if (D.arm) {
            D.arm(P, 0, st);
            D.arm(Q, 1, st);
        }
        if (D.kick) {
            D.kick(P, u);
            if (off) D.kick(Q, off.userData);
        }
        const s = Math.sin(rgPhase(st, data.walkPhase || 0, 0)) * st.walk * (0.006 + 0.075 * rk);
        P[2] += s;
        Q[2] -= s;
        Q[0] = -Q[0];
        Q[4] = -Q[4];
        Q[5] = -Q[5];
        _hdk.d0.set(P);
    }
    // 息・歩き・視点の遅れ・ばね
    st.breath += dt;
    const w = rgPhase(st, data.walkPhase || 0, dt),
        B = st.breath;
    st.walk += ((data.walkMoving ? 1 : 0) - st.walk) * smoothK(dt, 8);
    const bob = st.walk * (1 + rk * 1.6);
    P[0] += Math.sin(w) * 0.0055 * bob + Math.sin(B * 0.9) * 0.0012;
    P[1] += -Math.abs(Math.cos(w)) * 0.007 * bob + Math.sin(B * 1.7) * 0.0022;
    P[3] += Math.sin(B * 1.7 + 0.6) * 0.004 + Math.sin(w * 2) * 0.006 * bob;
    P[4] += Math.sin(w) * 0.01 * bob * (1 + rk * 2);
    P[5] += Math.sin(w) * 0.012 * bob;
    rgAdd(P, key, w, rk * st.walk, fp);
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
        const bk = smoothK(dt, 9);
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
    if (st.shk) {
        const a = st.shk,
            z = (st.shT = (st.shT || 0) + dt);
        P[0] += Math.sin(z * 151) * 0.003 * a;
        P[1] += Math.sin(z * 173 + 1) * 0.0042 * a;
        P[3] += Math.sin(z * 131 + 2) * 0.0075 * a;
        P[5] += Math.sin(z * 109) * 0.011 * a;
    } // エンジンの震え
    if (D.mod) D.mod(P, st, fp);
    if (D.dual) for (let i = 0; i < 6; i++) Q[i] += P[i] - _hdk.d0[i];
    k.e.set(-P[3], P[4], P[5], 'YXZ');
    k.q.setFromEuler(k.e);
    k.G.compose(k.p.set(P[0], P[1], P[2]), k.q, k.one);
    k.S.set(S[0], S[1], S[2]);
    // 両手
    const RH = k.H[0],
        LH = k.H[1],
        idle = rk > 0.3 ? D.runL || 'rest' : D.idleL(st);
    if (D.two) hdRight(D, C, st, u, fp, rk, dt, RH);
    else chtHand(D.grip, fp, RH);
    if (D.grip2 && st.sw > 0.01) {
        const h = chtHand(D.grip2, fp, _hdk.hb),
            w = chtEase(Math.min(1, st.sw));
        RH.p.lerp(h.p, w);
        RH.q.slerp(h.q, w);
    } // 回している間は、手は動かさず、武器だけが回る
    if (D.dual) {
        _hdk.G2.copy(k.G);
        k.e.set(-Q[3], Q[4], Q[5], 'YXZ');
        _hdk.q2.setFromEuler(k.e);
        _hdk.p2.set(Q[0], Q[1], Q[2]);
        k.G.compose(_hdk.p2, _hdk.q2, k.one);
        chtHand(D.grip, fp, LH);
        k.G.copy(_hdk.G2);
        if (roll2) hdRoll(D, roll2, _hdk.p2, _hdk.q2);
        if (C && C.fly2) _hdk.p2.y += revTrack(C.fly2, st.t);
    } else if (C) hdHandTrack(D, C.L, st.t, u, fp, idle, st.last, LH);
    else hdHand(D, idle, u, fp, LH);
    if (!C && idle !== st.idle) {
        if (st.last && st.now) {
            st.last.p.copy(st.now.p);
            st.last.q.copy(st.now.q);
        }
        st.hm = 0;
    }
    st.idle = idle;
    if (!C && !D.dual && idle === 'rest') {
        LH.p.x += Math.sin(B * 1.3) * 0.004;
        rgFree(LH, w, st.walk, rk);
    }
    if (st.last) {
        if (st.hm < 1) {
            st.hm = Math.min(1, st.hm + dt / (C ? 0.16 : 0.3));
            if (!(C && C.L[0][1] === '=')) {
                const m = 1 - chtEase(st.hm);
                LH.p.lerp(st.last.p, m);
                LH.q.slerp(st.last.q, m);
            }
        }
    } else st.last = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
    if (st.hm >= 1 && !C) {
        st.last.p.copy(LH.p);
        st.last.q.copy(LH.q);
    }
    st.now = st.now || { p: new THREE.Vector3(), q: new THREE.Quaternion() };
    st.now.p.copy(LH.p);
    st.now.q.copy(LH.q);
    if (st.prop) {
        // 手の中の弾: 押し込んだ時に、薬室の弾とぴったり重なる場所
        const o = st.prop,
            at = data.gunAttachPoints[HAND_IDX_LEFT];
        if (o.parent !== at) at.add(o);
        const h = hdHand(D, 'load1', u, fp, _hdk.ha),
            M = _hdk.G.copy(k.G).multiply(D.chamber(u)),
            iq = k.q1.copy(h.q).invert();
        o.position.setFromMatrixPosition(M).sub(h.p).applyQuaternion(iq);
        o.quaternion.copy(iq).multiply(k.q2.setFromRotationMatrix(M));
    }
    k.q.setFromRotationMatrix(k.G);
    k.p.setFromMatrixPosition(k.G);
    if (roll) hdRoll(D, roll, k.p, k.q);
    if (C && C.fly) k.p.y += revTrack(C.fly, st.t); // 手から離れて、上へ浮く
    const gp = _hdk.v.copy(k.p).sub(k.S),
        gq = _hdk.q.copy(k.q);
    if (D.early) D.early(RH, LH, data, st, fp, w, rk);
    for (const h of k.H) h.p.sub(k.S);
    chtArm(data, 1, LH);
    LH.el = 0;
    if (D.late) D.late(RH, LH, data, st, fp);
    chtArm(data, 0, RH);
    chtPlaceInHand(data, gun, gp, gq);
    if (off) hdPlaceLeft(data, off, _hdk.p2.sub(k.S), _hdk.q2);
    data.gunDesiredWorldQuat = null;
}
