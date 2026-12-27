const _revV = new THREE.Vector3(),
    _revQ = new THREE.Quaternion();
// 部品から離れて飛んでいく物。床で跳ねる処理は、ほかの銃の薬莢と同じ
function revFling(gunData, src, obj, vel, spin) {
    // vel: 銃の向きでの速さ + 上
    src.updateWorldMatrix(true, false);
    src.getWorldQuaternion(_revQ);
    obj.position.copy(src.getWorldPosition(new THREE.Vector3()));
    obj.quaternion.copy(_revQ);
    obj.scale.setScalar(REVOLVER_SCALE);
    scene.add(obj);
    gunData.bodyGroup.getWorldQuaternion(_revQ);
    const v = new THREE.Vector3(vel[0], vel[1], vel[2]).applyQuaternion(_revQ);
    v.y += vel[3];
    activeCasings.push({ mesh: obj, vel: v, rotVel: new THREE.Vector3(...spin), bounces: 0 });
}
function revEjectCases(gunData) {
    // 6発を全部落とす。撃ち残した弾は弾頭つきのまま落ちる
    const g = gunData.gun,
        R = () => Math.random() - 0.5;
    if (!g.clipIn) return;
    gunData.cartridgeMeshes.forEach((c, i) => {
        if (g.chambers[i] === 'EMPTY') return;
        const o = buildRevolverCartridge(gunData.brassMat, gunData.copperMat);
        o.userData.bulletHead.visible = g.chambers[i] === 'LIVE';
        revFling(
            gunData,
            c,
            o,
            [0.25 + R() * 0.5, R() * 0.35, -1.25 + R() * 0.7, 0.35 + Math.random() * 0.5],
            [R() * 16, R() * 12, R() * 16]
        );
    });
}
function revEvent(name, st, mesh, gunData, local) {
    const g = gunData.gun,
        snd = (n, v) => revSound(n, mesh, v);
    switch (name) {
        case 'open':
            snd('open');
            chtKick(st, [0.12, -0.1, 0, 0, 0.35, 0.9]);
            break;
        case 'eject':
            revEjectCases(gunData);
            g.clipIn = false;
            g.chambers = Array(REVOLVER_CHAMBERS).fill('EMPTY');
            refreshRevolverAmmoState(gunData);
            snd('eject');
            chtKick(st, [0, -0.3, -0.45, -0.9, 0, 0]);
            setTimeout(() => revSound('fall', mesh, 0.7), 430);
            if (local) updateAmmoUI();
            break;
        case 'takeLoader':
            revDropProp(st);
            st.prop = buildRevolverLoader(gunData.revMats);
            break;
        case 'seat': {
            const grant = local && isReserveLimited() ? duelReserveGrantable(g, REVOLVER_CHAMBERS) : REVOLVER_CHAMBERS;
            if (local) duelReserveConsume(g, grant);
            g.chambers = Array(REVOLVER_CHAMBERS).fill('EMPTY');
            for (let i = 0; i < grant; i++) g.chambers[i] = 'LIVE';
            g.currentChamber = REVOLVER_CHAMBERS - 1;
            g.cylinderAngle = -g.currentChamber * REVOLVER_STEP_ANGLE;
            g.clipIn = true;
            refreshRevolverAmmoState(gunData);
            if (st.prop) for (const r of st.prop.userData.rounds) r.visible = false;
            snd('seat');
            chtKick(st, [0, -0.12, 0.55, -0.8, 0, 0.15]);
            if (local) updateAmmoUI();
            break;
        }
        case 'dropLoader':
            if (st.prop) {
                const o = st.prop,
                    R = Math.random() - 0.5;
                revFling(gunData, o, o, [0.9, 0, -0.7 + R * 0.4, 0.25], [7 + R * 4, 5, 9]);
                st.prop = null;
                setTimeout(() => revSound('grip', mesh, 0.5), 520);
            }
            break;
        case 'close':
            snd('close');
            chtKick(st, [-0.16, -0.3, 0, -0.9, -0.5, -1.7]);
            break;
        case 'latch':
        case 'twist':
            snd(name);
            chtKick(st, [0, 0, 0, 0, 0, name === 'twist' ? 0.5 : -0.3]);
            break;
        default:
            snd(name);
    }
}
// 台本を進める。戻り値: まだ続いているか
function revAdvance(mesh, gunData, delta, local) {
    const st = revState(mesh),
        g = gunData.gun;
    if (st.fire >= 0) {
        st.fire += delta;
        const t = st.fire,
            fan = st.fanShot;
        g.hammerCock =
            t < 0.03
                ? 1 - t / 0.03
                : fan
                  ? Math.max(0, Math.min(1, (t - 0.055) / 0.055)) * (t < 0.15 ? 1 : 0)
                  : Math.sin(Math.max(0, Math.min(1, (t - 0.14) / 0.18)) * Math.PI) * 0.45;
        g.triggerPull = t < 0.05 ? 1 : Math.max(0, 1 - (t - 0.05) / 0.12);
        g.spin = (1 - chtEase(Math.min(1, t / 0.085), 'B')) / REVOLVER_CHAMBERS;
        if (t >= (fan ? 0.15 : 0.34)) {
            st.fire = -1;
            g.firing = false;
            g.hammerCock = g.triggerPull = g.spin = 0;
        }
    }
    if (st.clip) {
        const C = REV_CLIPS[st.clip];
        st.t += delta;
        while (st.clip && st.evi < C.ev.length && C.ev[st.evi][0] <= st.t)
            revEvent(C.ev[st.evi++][1], st, mesh, gunData, local);
        g.craneOpen = C.crane ? revTrack(C.crane, st.t) : 0;
        g.latchPush = C.latch ? revTrack(C.latch, st.t) : 0;
        g.ejectPush = C.eject ? revTrack(C.eject, st.t) : 0;
        g.hammerCock = C.hammer ? revTrack(C.hammer, st.t) : 0;
        g.spin = C.spin ? revTrack(C.spin, st.t) : C.turns ? revTrack(C.turns, st.t) : 0;
        if (C.turns) {
            const n = Math.floor(g.spin * REVOLVER_CHAMBERS);
            if (n > st.ticks) {
                st.ticks = n;
                if (g.spin < 4.99) revSound('tick', mesh, 0.7);
            }
        }
        if (st.t >= C.dur) {
            st.clip = null;
            revDropProp(st);
            revSettleParts(g);
        }
    } else if (st.fire < 0 && (g.craneOpen || g.latchPush || g.ejectPush)) {
        // 途中で止めた後は、すばやく閉じる
        const k = Math.max(0, 1 - delta * 22);
        for (const n of ['craneOpen', 'latchPush', 'ejectPush']) g[n] = g[n] < 0.01 ? 0 : g[n] * k;
        g.hammerCock = 0;
    }
    applyRevolverTransforms(gunData);
    return !!st.clip;
}

function triggerRevolverReload() {
    const gunData = heldRevolverModel.userData;
    const g = gunData.gun;
    if (revolverInspectAnim.active) cancelRevolverInspect();
    if (revolverReloadAnim.active || g.firing) return;
    let live = 0;
    for (const c of g.chambers) if (c === 'LIVE') live++;
    if (live >= REVOLVER_CHAMBERS) return;
    if (!canReloadWithReserve(g, REVOLVER_CHAMBERS - live)) {
        gunAudio.playDryClick();
        return;
    }
    stopRevolverFanning();
    revStop(player);
    revSettleParts(g);
    revolverReloadAnim.active = g.reloading = true;
    revPlay(revState(player), live ? 'loaded' : 'empty');
    broadcastReloadEvent('revolver', live > 0);
}
function updateRevolverReloadAnimation(delta) {
    const gunData = heldRevolverModel.userData,
        g = gunData.gun,
        st = revState(player);
    if (!isRevolverHeldNow() || pvp.isDown) {
        if (st.clip || st.prop || revolverReloadAnim.active) abortRevolverReload();
        return;
    }
    revAdvance(player, gunData, delta, true);
    if (revolverReloadAnim.active && (!st.clip || st.t >= REV_CLIPS[st.clip].lock)) {
        revolverReloadAnim.active = g.reloading = false;
        updateAmmoUI();
    }
    if (revolverInspectAnim.active && st.clip !== 'inspect') revolverInspectAnim.active = false;
    if (st.clip === 'inspect' && (equipAnim.state !== 'idle' || state.sliding || g.fanning || lbaNo()))
        cancelRevolverInspect();
}
function abortRevolverReload() {
    // 持ち替え・倒れた時
    const gunData = heldRevolverModel.userData,
        g = gunData.gun,
        st = revState(player);
    revolverReloadAnim.active = revolverInspectAnim.active = g.reloading = g.firing = false;
    revStop(player);
    st.fire = -1;
    st.sp.fill(0);
    revSettleParts(g);
    g.triggerPull = 0;
    g.clipIn = true;
    applyRevolverTransforms(gunData);
}

function startRevolverInspect() {
    revPlay(revState(player), 'inspect');
    revolverInspectAnim.active = true;
    broadcastFireEvent('revolver', { ins: 1 });
}
function cancelRevolverInspect() {
    if (!revolverInspectAnim.active) return;
    revolverInspectAnim.active = false;
    revStop(player);
}
function updateRevolverInspect() {
    if (!isRevolverHeldNow() || revolverInspectAnim.active) return;
    const g = heldRevolverModel.userData.gun;
    if (
        revolverReloadAnim.active ||
        revState(player).clip ||
        g.reloading ||
        g.firing ||
        g.fanning ||
        isRevolverFanning() ||
        inspBusy()
    )
        return;
    if (inspTake()) startRevolverInspect();
}

// ---------- ほかの人のリボルバー ----------
function startRemoteRevolverInspect(entry, gunData) {
    if (!gunData || !gunData.isRevolver || (entry.revolverReload && entry.revolverReload.active)) return;
    revPlay(revState(entry.mesh), 'inspect');
}
function startRemoteRevolverReload(entry, gunData, hadRounds) {
    if (!gunData || !gunData.isRevolver) return;
    revStop(entry.mesh);
    revSettleParts(gunData.gun);
    revPlay(revState(entry.mesh), hadRounds ? 'loaded' : 'empty');
    if (entry.revolverReload) entry.revolverReload.active = true;
    gunData.gun.reloading = true;
}
function updateRemoteRevolver(entry, delta) {
    const model = entry.weaponModel,
        st = entry.mesh && entry.mesh.userData.rev;
    if (!st) return;
    if (!model || !model.userData.isRevolver || entry.weaponKey !== 'revolver') {
        st.clip = null;
        revDropProp(st);
        if (entry.revolverReload) entry.revolverReload.active = false;
        return;
    }
    revAdvance(entry.mesh, model.userData, delta, false);
    const on = !!st.clip && st.clip !== 'inspect' && st.t < REV_CLIPS[st.clip].lock;
    if (entry.revolverReload) entry.revolverReload.active = on;
    model.userData.gun.reloading = on;
    const g = model.userData.gun;
    if (g.fanning && performance.now() / 1000 - g.lastFireTime > 0.45) g.fanning = false;
}
function updateRemoteRevolverReloadAnimations(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        if (!entry) continue;
        updateRemoteRevolver(entry, delta);
        if (entry.warhornInspect && entry.warhornInspect.active) updateRemoteWarHornInspect(entry, delta);
        if (entry.fistInspect && entry.fistInspect.active) updateRemoteFistInspect(entry, delta);
    }
}

// ---------- 姿勢 ----------
const REV_HOLD = {
    //       左右    上下    前後   上向き  左向き  傾き
    fp: [-0.145, -0.335, 0.56, 0.03, 0.075, -0.04],
    fpRun: [-0.13, -0.44, 0.52, 0.43, 0.44, 0.12],
    fan: [0.02, -0.085, -0.02, 0.02, 0.03, -0.12], // ファニング中に足す
    down: [0.02, -0.34, -0.14, -0.9, 0.2, -0.3], // しまっている時に足す
    tp: [-0.11, -0.19, 0.42, 0.0, 0.04, 0.0],
    tpRun: [-0.12, -0.3, 0.32, 0.62, 0.35, 0.08],
};
function revHand(name, u, fp, out) {
    // 置き場所の名前 → 体の座標での手の中心と向き
    const D = REV_HANDS[name],
        k = _chtK,
        G = REV_GEO,
        Y = k.y.set(-D.d[0], -D.d[1], -D.d[2]).normalize(),
        Z = k.z.set(...D.z);
    Z.addScaledVector(Y, -Z.dot(Y)).normalize();
    const X = k.x.crossVectors(Y, Z);
    out.q.setFromRotationMatrix(k.T.makeBasis(X, Y, Z));
    if (D.rig) {
        out.p.set(...(fp ? D.fp : D.tp));
        return out;
    }
    let x = D.p[0],
        y = D.p[1];
    if (D.cyl) {
        const a = u.gun.craneOpen * G.craneAngle,
            c = Math.cos(a),
            s = Math.sin(a);
        x += G.crane[0] - G.crane[0] * c + G.crane[1] * s;
        y += G.crane[1] - G.crane[0] * s - G.crane[1] * c;
    }
    out.p
        .set(x, y - G.grip[1], D.p[2] - G.grip[2])
        .multiplyScalar(REVOLVER_SCALE)
        .applyMatrix4(k.G);
    out.q.premultiply(k.q3.setFromRotationMatrix(k.G));
    return out;
}
const _revH = [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }));
function revHandTrack(K, t, u, fp, out) {
    let i = 1;
    while (i < K.length && t >= K[i][0]) i++;
    if (i >= K.length) return revHand(K[K.length - 1][1], u, fp, out);
    const A = K[i - 1],
        C = K[i];
    if (A[1] === C[1]) return revHand(A[1], u, fp, out);
    const w = chtEase(Math.max(0, Math.min(1, (t - A[0]) / (C[0] - A[0]))), C[2]),
        a = revHand(A[1], u, fp, _revH[0]),
        b = revHand(C[1], u, fp, _revH[1]),
        arc = Math.sin(w * Math.PI) * Math.min(0.05, a.p.distanceTo(b.p) * 0.16);
    out.p.lerpVectors(a.p, b.p, w);
    out.q.copy(a.q).slerp(b.q, w);
    out.p.x += arc * 0.8;
    out.p.y -= arc * 0.3;
    return out; // まっすぐ動かさず、少し外へ膨らませる
}
function poseRevolver(mesh, delta) {
    const data = mesh.userData,
        gun = data.heldGun;
    if (!gun || !gun.userData.isRevolver || !data.gunAttachPoints || (mesh === player && duelResultShow.active)) return;
    const attach = data.gunAttachPoints[HAND_IDX_RIGHT];
    if (gun.parent !== attach) return;
    data.chtOn = true;
    const k = _chtK,
        u = gun.userData,
        g = u.gun,
        st = revState(mesh),
        local = mesh === player,
        fp = (local && !state.thirdPerson) || kvIs(mesh),
        dt = Math.min(0.05, delta || 0),
        HD = REV_HOLD;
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
    // 銃の姿勢 = 構え + 走り + 台本 + 息 + 視点の遅れ + ばね
    const P = k.P,
        H0 = fp ? HD.fp : HD.tp,
        HR = fp ? HD.fpRun : HD.tpRun,
        C = st.clip ? REV_CLIPS[st.clip] : null,
        ls = local ? state : (entry && entry.localState) || {},
        fan = g.fanning ? 1 : 0;
    st.fan += (fan - st.fan) * smoothK(dt, fan ? 26 : 9);
    if (st.fan < 0.002) st.fan = 0;
    const running =
        !!ls.isRunning &&
        ls.onGround !== false &&
        !ls.sliding &&
        (ls.runHoldTime === undefined || ls.runHoldTime >= RUN_POSE_DELAY) &&
        !C &&
        st.fire < 0 &&
        !fan &&
        (!eq || eq.state === 'idle');
    const rk = rgStep(st, 'revolver', running, ls, dt);
    let away = 0;
    if (eq) {
        if (eq.state === 'holster') away = 1 - eq.blend;
        else if (eq.state === 'draw') {
            const v = Math.min(1, eq.t / Math.max(0.01, eq.drawDuration));
            away = 1 - chtEase(Math.min(1, v / 0.8), 'B');
            if (v > 0.6 && !st.drew) {
                st.drew = true;
                revSound('cock', mesh);
                chtKick(st, [0, -0.08, 0, 0.6, 0, -0.5]);
            }
        }
    }
    if (!eq || eq.state !== 'draw') st.drew = false;
    for (let i = 0; i < 6; i++) P[i] = H0[i] + (HR[i] - H0[i]) * rk + HD.down[i] * away + HD.fan[i] * st.fan;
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
    rgAdd(P, 'revolver', w, rk * st.walk, fp);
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
    const cs = fp ? 1 : 0.8;
    if (C) {
        const v = st.v || (st.v = [0, 0, 0, 0, 0, 0]);
        v.fill(0);
        chtTrack(C.gun, st.t, v);
        for (let i = 0; i < 6; i++) P[i] += v[i] * cs;
    }
    for (let i = 0; i < 6; i++) P[i] += st.sp[i] * cs;
    k.e.set(-P[3], P[4], P[5], 'YXZ');
    k.q.setFromEuler(k.e);
    k.G.compose(k.p.set(P[0], P[1], P[2]), k.q, k.one);
    k.S.set(S[0], S[1], S[2]);
    // 両手
    const RH = k.H[0],
        LH = k.H[1];
    if (C && C.R) revHandTrack(C.R, st.t, u, fp, RH);
    else revHand('grip', u, fp, RH);
    if (C) revHandTrack(C.L, st.t, u, fp, LH);
    else {
        revHand('rest', u, fp, LH);
        LH.p.x += Math.sin(B * 1.3) * 0.004;
        rgFree(LH, w, st.walk, rk);
        if (st.fan > 0) {
            const t = st.fire < 0 ? 0 : st.fire,
                h =
                    t < 0.055
                        ? 0
                        : t < 0.105
                          ? chtEase((t - 0.055) / 0.05, 'I')
                          : 1 - chtEase(Math.min(1, (t - 0.105) / 0.045)),
                a = revHand('fanUp', u, fp, _revH[0]),
                b = revHand('fanHit', u, fp, _revH[1]);
            a.p.lerp(b.p, h);
            a.q.slerp(b.q, h);
            LH.p.lerp(a.p, st.fan);
            LH.q.slerp(a.q, st.fan);
        } // 手のひらで撃鉄を叩く
    }
    if (st.last) {
        if (st.mix < 1) {
            st.mix = Math.min(1, st.mix + dt / 0.14);
            const m = 1 - chtEase(st.mix);
            LH.p.lerp(st.last.p, m);
            LH.q.slerp(st.last.q, m);
        }
    } else st.last = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
    if (st.mix >= 1) {
        st.last.p.copy(LH.p);
        st.last.q.copy(LH.q);
    } // 台本が替わる時は、直前の手の位置からつなぐ
    // 弾をまとめた道具: 差し込む所で、シリンダーの後ろにちょうど重なるように手の中へ置く
    if (st.prop) {
        const o = st.prop,
            at = data.gunAttachPoints[HAND_IDX_LEFT],
            G = REV_GEO,
            h = revHand('loadSeat', u, fp, _revH[0]);
        if (o.parent !== at) at.add(o);
        const a = g.craneOpen * G.craneAngle,
            c = Math.cos(a),
            s = Math.sin(a),
            iq = k.q1.copy(h.q).invert();
        k.q3.setFromRotationMatrix(k.G);
        k.a
            .set(
                G.crane[0] - G.crane[0] * c + G.crane[1] * s,
                G.crane[1] - G.crane[0] * s - G.crane[1] * c - G.grip[1],
                -G.cylHalf - G.grip[2]
            )
            .multiplyScalar(REVOLVER_SCALE)
            .applyMatrix4(k.G)
            .sub(h.p)
            .applyQuaternion(iq);
        o.position.copy(k.a);
        o.quaternion
            .copy(iq)
            .multiply(k.q3)
            .multiply(k.q2.setFromAxisAngle(k.b.set(0, 0, 1), a));
        o.scale.setScalar(REVOLVER_SCALE);
    }
    // 指で回す時は、手はそのままで、銃だけが引き金の輪を中心に回る
    const roll = C && C.roll ? revTrack(C.roll, st.t) * Math.PI * 2 : 0;
    k.q.setFromRotationMatrix(k.G);
    k.p.setFromMatrixPosition(k.G);
    if (roll) {
        const F = REV_GEO.finger,
            n = k.a.set(F[0], F[1] - REV_GEO.grip[1], F[2] - REV_GEO.grip[2]).multiplyScalar(REVOLVER_SCALE);
        k.q2.setFromAxisAngle(k.b.set(1, 0, 0), -roll);
        k.c.copy(n).applyQuaternion(k.q2);
        n.sub(k.c).applyQuaternion(k.q);
        k.p.add(n);
        k.q.multiply(k.q2);
    }
    const gp = _revV.copy(k.p).sub(k.S),
        gq = _revQ.copy(k.q);
    for (const h of k.H) h.p.sub(k.S);
    chtArm(data, 0, RH);
    chtArm(data, 1, LH);
    chtPlaceInHand(data, gun, gp, gq);
    data.gunDesiredWorldQuat = null;
}
