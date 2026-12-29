function chtWallOn() {
    return performance.now() < cht.wallUntil && !pvp.isDown;
}
function chtGodOn() {
    return performance.now() < cht.godUntil && !pvp.isDown;
}
function chtCanAct() {
    return (
        !pvp.isDown &&
        !duelFreezeMovement &&
        equipAnim.state === 'idle' &&
        !grappledStunned() &&
        !isFrozenSelf() &&
        !lbaNo() &&
        chtMine(chtHeld())
    );
}
function chtState(mesh) {
    // 見た目の状態(自分も相手も同じ形)
    const d = mesh.userData;
    return (
        d.cht ||
        (d.cht = {
            key: '',
            sp: new Float64Array(12),
            run: 0,
            walk: 0,
            breath: 0,
            sway: [0, 0],
            yaw: null,
            pit: 0,
            air: 0,
            ground: true,
            swing: -1,
            side: 1,
            use: -1,
            rel: -1,
            fire: 0,
            spin: 0,
            rot: 0,
            aim: null,
            kick: 0,
            beam: null,
        })
    );
}
function chtResetRound() {
    // ラウンドの始め・復活した時
    cht.hold = false;
    cht.acc = cht.spin = cht.heat = 0;
    cht.over = false;
    cht.pend = {};
    cht.burn = {};
    cht.rel = -1;
    cht.lock = null;
    cht.wallUntil = cht.godUntil = 0;
    for (const k in cht.cd) cht.cd[k] = 0;
    const st = player.userData.cht;
    if (st) {
        st.swing = st.use = st.rel = -1;
        st.fire = st.spin = 0;
    }
    vtReset();
    for (const k in CHT_MADE) {
        const g = CHT_MADE[k].userData.gun;
        if (g) g.magAmmo = g.maxAmmo;
    }
}
function chtCooldown(item) {
    // スロットの輪
    const c = CHT[item],
        cd = cht.cd[item] || 0;
    if (item === 'boomerang' && vtB.on && vtB.ph !== 'ground') return [1, 1];
    if (item === 'boomerang' && !(cd > 0)) return [vtB.n > 0 ? 0 : c.regen - vtB.rt, c.regen];
    if (VT_LIST.includes(item) && !c.cd) return null;
    if (c.blinkCd) return [cd, c.blinkCd];
    if (c.cd) return [cd, c.cd];
    if (chtBase(item) === 'banhammer') return [cd, c.swing + c.rest];
    return null;
}

// ---------- 当たり ----------
function chtSend(id, part, kind, amount) {
    if (!onlineEnabled || !fbDb || !currentRoomId || !(amount > 0)) return;
    fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(id))
        .push()
        .set({ from: localPlayerId, part, weaponKind: kind, amount: Math.round(amount * 10) / 10, ts: Date.now() });
}
function chtHitPlayer(id, part, kind, amount, batch) {
    const e = remotePlayers[id];
    if (!e || e.isDown || e.remoteGameMode !== gameMode || isTeammate(id)) return false;
    const head = part === 'head',
        at = (head ? e.mesh.userData.head : e.mesh.userData.torso).getWorldPosition(new THREE.Vector3());
    if (head) playHeadshotSound();
    else playBodyHitSound();
    spawnDamagePopup(at, amount, head, damagePopupStackKey(kind, remotePopupTargetKey(id)));
    if (HAM[kind] && adminReal()) lbaBan(id, kind);
    if (!batch) {
        chtSend(id, part, kind, amount);
        return true;
    }
    const k = kind + '|' + id,
        p = cht.pend[k] || (cht.pend[k] = { id, kind, n: 0, head: true });
    p.n += amount;
    p.head = p.head && head;
    return true;
}
function chtFlush() {
    for (const k in cht.pend) {
        const p = cht.pend[k];
        delete cht.pend[k];
        chtSend(p.id, p.head ? 'head' : 'body', p.kind, Math.min(p.n, CHT[p.kind].cap));
    }
}
function chtEye() {
    return player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
}
// 近くの敵(的も)を { id | dummy, pos, dist, dot } で返す。dir から cos までの角度で、壁越しは除く
function chtTargets(range, cos, dir, flat) {
    const eye = chtEye(),
        out = [],
        v = new THREE.Vector3(),
        d = dir.clone();
    if (flat) {
        d.y = 0;
        d.normalize();
    }
    const see = (o, pos, r) => {
        v.copy(pos).sub(eye);
        const dist = flat ? Math.hypot(v.x, v.z) : v.length();
        if (dist > range + r || (flat && Math.abs(v.y) > 2.4)) return;
        if (flat) v.y = 0;
        v.normalize();
        const dot = v.dot(d);
        if (dot < cos && dist > r + 0.35) return;
        if (isBlockedByWall(eye, pos)) return;
        out.push(Object.assign(o, { pos: pos.clone(), dist, dot }));
    };
    const p = new THREE.Vector3();
    for (const t of dummyTargets)
        if (!(t.userData.respawnTimer > 0) && t.visible !== false)
            see({ dummy: t }, t.userData.bodyHit.getWorldPosition(p), 0.35);
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (
            e &&
            e.mesh &&
            e.mesh.visible &&
            !e.isDown &&
            e.remoteGameMode === gameMode &&
            !isTeammate(id) &&
            !e.spawnProt
        )
            see({ id }, e.mesh.userData.torso.getWorldPosition(p), 0.35);
    }
    return out;
}
function chtHitTarget(t, kind, amount, batch) {
    if (t.id) chtHitPlayer(t.id, 'body', kind, amount, batch);
    else {
        playBodyHitSound();
        applyDirectDamageToDummy(t.dummy, amount, t.pos, kind);
    }
}

// ---------- 撃つ・使う ----------
function chtTryFire() {
    // 押した瞬間。撃てたら true
    const k = chtHeld();
    if (!k || !chtCanAct()) return false;
    const c = CHT[k],
        kb = chtBase(k),
        st = chtState(player),
        now = performance.now() / 1000;
    if (state.isRunning) state.runHoldTime = Math.min(state.runHoldTime, RUN_POSE_DELAY - RUN_CARRY_FIRE_HOLD);
    if (k === 'boomerang') return vtThrow(k, c, st);
    if (k === 'holoproj') return holoFire(st);
    if (c.auto) return true; // 押している間、updateCheat が撃つ
    if (kb === 'redpistol') {
        const gd = HELD_WEAPON_MODELS[k].userData,
            g = gd.gun;
        if (now - cht.last < c.tick || cht.rel >= 0) return false;
        cht.last = now;
        if (g.magAmmo <= 0) {
            chtSound('dry');
            return false;
        }
        chtMuzzle(player.userData.heldGun, 0, g.magAmmo === 2 ? 0.078 : 0.034, 0.29);
        const shot = fireBulletShot(gd, k);
        broadcastFireEvent(k, bulletShotPayload(shot));
        if (!adminState.infAmmo) g.magAmmo--;
        chtSound('death');
        triggerMuzzleFlashFX(gd);
        chtKick(st, [0.1, 0.5, -2.6, 4.6, 0.3, 0.8]);
        crosshairKick = 16;
        triggerCameraShake(0.1);
        updateAmmoUI();
        return true;
    }
    if (kb === 'banhammer' || kb === 'glitchblade') {
        if (st.swing >= 0 || (kb === 'banhammer' ? cht.cd[k] > 0 : now - cht.last < c.swing + (c.rest || 0)))
            return false;
        cht.last = now;
        st.swing = 0;
        st.hit = false;
        st.side = -st.side;
        if (kb === 'banhammer') cht.cd[k] = c.swing + c.rest;
        chtSound(kb === 'banhammer' ? 'whoosh' : 'slash');
        broadcastFireEvent(k, { sd: st.side });
        return true;
    }
    if (cht.cd[k] > 0 || st.use >= 0) {
        gunAudio.playDryClick();
        return false;
    }
    st.use = 0;
    cht.cd[k] = c.cd;
    broadcastFireEvent(k, { u: 1 });
    if (kb === 'wallhack') {
        cht.wallKey = k;
        cht.wallUntil = performance.now() + (c.sec + 0.2) * 1000;
        chtSound('wall');
    } else {
        cht.godKey = k;
        cht.godUntil = performance.now() + c.sec * 1000;
        warpIframeUntil = Math.max(warpIframeUntil, Date.now() + c.sec * 1000);
        chtSound('god');
    } // 無敵そのものは、ワープ石の無敵と同じ仕組み(通信も同じ)
    return true;
}
function chtAds() {
    // 右クリック・構えるボタン
    const k = chtHeld();
    if (!k) return false;
    if (chtBase(k) === 'glitchblade') chtBlink();
    else if (k === 'holoproj') holoOpen();
    return true;
}
function chtReload() {
    const k = chtHeld(),
        g = k && player.userData.heldGun.userData.gun;
    if (k === 'holoproj') {
        holoMode(holo.me.m + 1);
        return;
    }
    if (k && VT[k]) {
        vtReload();
        return;
    }
    if (!g || cht.rel >= 0 || g.magAmmo >= g.maxAmmo || !chtCanAct()) return;
    if (CHT[k].perRound && duel.active) {
        chtSound('dry');
        return;
    } // 試合では、そのラウンドは2発だけ
    cht.rel = 0;
    chtState(player).rel = 0;
    chtSound('magOut');
    broadcastReloadEvent(k, false);
}
// グリッチブレードの瞬間移動: 向いている方へ、壁に当たるまで進む
function chtBlink() {
    const k = chtHeld(),
        c = CHT[k];
    if (!chtCanAct() || cht.cd[k] > 0) return;
    const a = player.position.clone(),
        fx = Math.sin(state.yaw),
        fz = Math.cos(state.yaw);
    let left = c.blink;
    while (left > 0) {
        const s = Math.min(0.2, left),
            x = player.position.x,
            z = player.position.z;
        tryMove(fx * s, fz * s);
        left -= s;
        if (Math.hypot(player.position.x - x, player.position.z - z) < s * 0.35) break;
    }
    if (a.distanceTo(player.position) < 0.5) {
        player.position.copy(a);
        return;
    }
    cht.cd[k] = c.blinkCd;
    cht.blinkT = 0.22;
    state.velocityY = Math.max(0, state.velocityY);
    chtBlinkFx(a, player.position, k);
    chtSound('blink');
    broadcastFireEvent(k, {
        b: [a.x, a.y, a.z, player.position.x, player.position.y, player.position.z].map((v) => +v.toFixed(2)),
    });
}
function chtBlinkFx(a, b, k) {
    const d = b.clone().sub(a),
        n = 26;
    for (let i = 0; i < n; i++) {
        const p = a.clone().addScaledVector(d, i / n);
        p.x += (Math.random() - 0.5) * 0.5;
        p.z += (Math.random() - 0.5) * 0.5;
        p.y += Math.random() * 1.7;
        fxSpawn(
            'spark',
            p,
            new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8),
            0.25 + Math.random() * 0.25,
            0.035 + Math.random() * 0.035,
            Math.random() < 0.3 ? chtC(k, 0xffd0d4, 0xf3ffd2) : chtC(k, 0xff1c38, 0xa8f51a),
            { drag: 2, fade: 1.6 }
        );
    }
}
function chtMeleeHit(k, st) {
    const c = CHT[k],
        dir = currentAimForward(),
        L = chtTargets(c.range, c.cos, dir, true);
    if (chtBase(k) === 'banhammer') {
        const at = player.position
            .clone()
            .add(new THREE.Vector3(Math.sin(state.yaw) * 1.7, 0.06, Math.cos(state.yaw) * 1.7));
        chtSlamFx(at, L.length > 0, k);
        chtSound('slam');
        triggerCameraShake(0.35);
        chtKick(st, [0, 0.4, 0.5, 2.2, 0, 0]);
        const best = L.sort((a, b) => a.dist - b.dist)[0]; // 1回で追放できるのは1人だけ
        if (best) {
            chtHitTarget(best, k, c.body);
            if (!isLiteCheat(k)) chtBanPopup(best.pos, HAM[k].pop);
        }
        broadcastFireEvent(k, { sl: [+at.x.toFixed(2), +at.y.toFixed(2), +at.z.toFixed(2)], h: best ? 1 : 0 });
        return;
    }
    for (const t of L) {
        chtHitTarget(t, k, c.body);
        for (let i = 0; i < 6; i++)
            fxSpawn(
                'spark',
                t.pos,
                new THREE.Vector3((Math.random() - 0.5) * 5, Math.random() * 4, (Math.random() - 0.5) * 5),
                0.25,
                0.03,
                chtC(k, 0xff2a44, 0xb4ff1e),
                { drag: 3, gravity: -6 }
            );
    }
    if (L.length) {
        triggerCameraShake(0.06);
        chtKick(st, [0, 0, 0.5, 0, 0, 0.6]);
    }
}
function chtSlamFx(at, big, k) {
    chtRing(at, big ? 5.2 : 3.4, chtC(k, 0xff1c38, 0xa8f51a));
    for (let i = 0; i < (big ? 34 : 18); i++) {
        const a = Math.random() * 6.28,
            s = 2 + Math.random() * (big ? 6 : 4);
        fxSpawn(
            'spark',
            at,
            new THREE.Vector3(Math.cos(a) * s, 1 + Math.random() * 4, Math.sin(a) * s),
            0.35 + Math.random() * 0.3,
            0.04,
            Math.random() < 0.4 ? chtC(k, 0xffc2c4, 0xf3ffd2) : chtC(k, 0xff2038, 0xb4ff1e),
            { drag: 1.6, gravity: -11 }
        );
    }
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.28;
        fxSpawn('dust', at, new THREE.Vector3(Math.cos(a) * 2.2, 0.5, Math.sin(a) * 2.2), 0.6, 0.22, 0x8a8480, {
            grow: 2.2,
            drag: 2.4,
            fade: 0.5,
        });
    }
}
// レーザーの当たり: 体か頭か壁までを調べる
const CHT_AIM_FAR = 140;
function chtLaserTrace(k) {
    const eye = chtEye(),
        dir = currentAimForward(),
        t = findAimTarget(dir, k);
    if (t && t.distance <= CHT[k].range) return { p: eye.addScaledVector(dir, t.distance), t };
    const q = resolveAimPoint(eye, dir);
    if (q.distanceTo(eye) > CHT_AIM_FAR) q.sub(eye).setLength(CHT_AIM_FAR).add(eye);
    return { p: q, t: null };
}
function chtTick(k, c, st) {
    // 押している間の1回分
    const kb = chtBase(k);
    if (VT[k]) {
        vtTick(k, c, st);
        return;
    }
    if (kb === 'eyelaser') {
        const r = chtLaserTrace(k);
        st.aim = r.p;
        st.fire = 0.16;
        if (r.t) {
            const a = r.t.part === 'head' ? c.head : c.body;
            if (r.t.kind === 'player') chtHitPlayer(r.t.remoteId, r.t.part, k, a, true);
            else applyDamageToDummy(r.t.dummy, r.t.part, k, r.t.distance);
        }
        crosshairKick = Math.max(crosshairKick, 2);
    } else if (kb === 'minigun') {
        const gd = player.userData.heldGun.userData,
            shot = fireBulletShot(gd, k);
        addWeaponBloom(k);
        st.fire = 0.12;
        if (cht.shot++ % 2 === 0) {
            triggerMuzzleFlashFX(gd);
            broadcastFireEvent(k, bulletShotPayload(shot));
        }
        chtSound('mini', null, 0.62);
        chtKick(st, [
            (Math.random() - 0.5) * 0.1,
            (Math.random() - 0.5) * 0.1,
            -0.34,
            0.16,
            (Math.random() - 0.5) * 0.12,
            (Math.random() - 0.5) * 0.3,
        ]);
        state.pitch = Math.min(1.3, state.pitch + 0.0016);
        state.yaw += (Math.random() - 0.5) * 0.0022;
        crosshairKick = Math.max(crosshairKick, 4);
        triggerCameraShake(0.028);
    } else if (kb === 'flamer') {
        st.fire = 0.16;
        const until = performance.now() + c.burnSec * 1000;
        for (const t of chtTargets(c.range, c.cos, currentAimForward(), false)) {
            chtHitTarget(t, k, Math.max(5, Math.round(c.body * (1 - (0.45 * Math.max(0, t.dist - 4)) / 5.5))), true);
            cht.burn[t.id || t.dummy.uuid] = { k, id: t.id, dummy: t.dummy, until, next: performance.now() + 500 };
        }
        crosshairKick = Math.max(crosshairKick, 5);
    } else if (kb === 'aimbot') {
        const gd = player.userData.heldGun.userData,
            g = gd.gun;
        if (cht.rel >= 0) return;
        if (g.magAmmo <= 0) {
            if (performance.now() / 1000 - cht.last > 0.3) {
                cht.last = performance.now() / 1000;
                chtSound('dry');
            }
            return;
        }
        const L = cht.lock,
            eye = chtEye(),
            dir = currentAimForward();
        let end;
        if (L) {
            end = L.pos
                .clone()
                .add(
                    new THREE.Vector3(
                        (Math.random() - 0.5) * 0.16,
                        (Math.random() - 0.5) * 0.3,
                        (Math.random() - 0.5) * 0.16
                    )
                );
            chtHitTarget(L, k, c.body);
        } else {
            const t = findAimTarget(dir, k);
            if (t && t.distance <= c.range) {
                end = eye.clone().addScaledVector(dir, t.distance);
                if (t.kind === 'player') chtHitPlayer(t.remoteId, t.part, k, c.body);
                else applyDamageToDummy(t.dummy, t.part, k, t.distance);
            } else {
                end = resolveAimPoint(eye, dir);
                spawnBulletImpact(end, chtC(k, 0xff5a5a, 0xc2ff5a));
            }
        }
        if (!adminState.infAmmo) g.magAmmo--;
        cht.last = performance.now() / 1000;
        chtTracer(computeMuzzleWorldPos(gd), end, k);
        triggerMuzzleFlashFX(gd);
        chtSound('aim', null, 0.8);
        broadcastFireEvent(k, { e: [+end.x.toFixed(2), +end.y.toFixed(2), +end.z.toFixed(2)] });
        chtKick(st, [(Math.random() - 0.5) * 0.1, 0.05, -0.55, 0.75, (Math.random() - 0.5) * 0.3, 0]);
        crosshairKick = Math.max(crosshairKick, 5);
        updateAmmoUI();
    }
}
function updateCheat(delta) {
    const k = chtHeld(),
        kb = k && chtBase(k),
        c = k && CHT[k],
        st = player.userData.cht,
        dt = Math.min(0.1, delta),
        now = performance.now();
    for (const q in cht.cd) if (cht.cd[q] > 0) cht.cd[q] = Math.max(0, cht.cd[q] - delta);
    if (cht.blinkT > 0) cht.blinkT -= delta;
    updateChtTracers(delta);
    updateVt(dt);
    // 燃え残り: 離れても少しの間、燃え続ける
    for (const q in cht.burn) {
        const b = cht.burn[q];
        if (now >= b.next) {
            b.next += 500;
            if (b.id) chtHitPlayer(b.id, 'body', b.k, CHT[b.k].burn, true);
            else if (!(b.dummy.userData.respawnTimer > 0))
                applyDirectDamageToDummy(
                    b.dummy,
                    CHT[b.k].burn,
                    b.dummy.userData.bodyHit.getWorldPosition(new THREE.Vector3()),
                    b.k
                );
        }
        const m = b.id ? (remotePlayers[b.id] || {}).mesh : b.dummy;
        if (
            now > b.until ||
            !m ||
            pvp.isDown ||
            (b.id ? remotePlayers[b.id].isDown : b.dummy.userData.respawnTimer > 0)
        ) {
            delete cht.burn[q];
            continue;
        }
        if (Math.random() < delta * 26)
            fxSpawn(
                'fire',
                m.position
                    .clone()
                    .add(
                        new THREE.Vector3(
                            (Math.random() - 0.5) * 0.5,
                            0.4 + Math.random() * 1.1,
                            (Math.random() - 0.5) * 0.5
                        )
                    ),
                new THREE.Vector3(0, 1.5, 0),
                0.35,
                0.1 + Math.random() * 0.08,
                Math.random() < 0.5 ? chtC(b.k, 0xffb347, 0xc8ff3a) : chtC(b.k, 0xff5a1f, 0x6fd018),
                { fade: 0.9 }
            );
    }
    cht.flushT += delta;
    if (cht.flushT >= CHT_FLUSH) {
        cht.flushT = 0;
        chtFlush();
    }
    const act = k && chtCanAct(),
        want = act && cht.hold && c.auto && !cht.over && !(VT[k] && vtLoading(chtState(player)));
    // 熱くなる武器(弾は減らない)。限界まで行くと、冷え切るまで撃てない
    const hot = k && c.heatUp,
        was = cht.over;
    const spun =
        kb === 'minigun'
            ? (cht.spin = Math.max(0, Math.min(1, cht.spin + (want ? dt : -dt * 1.2) / c.spinUp))) >= 1
            : ((cht.spin = 0), true);
    if (kb === 'minigun' && want && !spun && now - cht.sndT > 110) {
        cht.sndT = now;
        chtSound('spin', null, 0.4 + cht.spin);
    }
    if (want && spun) {
        if (hot && !adminState.infAmmo) {
            cht.heat += c.heatUp * dt;
            if (cht.heat >= 1) {
                cht.heat = 1;
                cht.over = true;
                chtSound('over');
            }
        }
        if (cht.acc <= 0 && kb === 'eyelaser' && st && st.fire <= 0) chtSound('laserOn');
        cht.acc += dt;
        let guard = 6;
        while (cht.acc >= c.tick && guard-- > 0) {
            cht.acc -= c.tick;
            chtTick(k, c, chtState(player));
        }
        if (state.isRunning) state.runHoldTime = Math.min(state.runHoldTime, RUN_POSE_DELAY - RUN_CARRY_FIRE_HOLD);
        if (kb === 'eyelaser' || kb === 'flamer') {
            if (now - cht.sndT > 125) {
                cht.sndT = now;
                chtSound(kb === 'eyelaser' ? 'laser' : 'flame');
            }
            if (now - cht.evT > 140) {
                cht.evT = now;
                const f = currentAimForward(),
                    p = kb === 'eyelaser' && st && st.aim;
                broadcastFireEvent(
                    k,
                    p
                        ? { e: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)] }
                        : { d: [+f.x.toFixed(2), +f.y.toFixed(2), +f.z.toFixed(2)] }
                );
            }
            if (kb === 'eyelaser' && st) st.aim = chtLaserTrace(k).p; // 光の先は毎フレーム合わせる
        }
    } else {
        cht.acc = Math.min((c && c.tick) || 0, cht.acc + dt);
        cht.heat = Math.max(0, cht.heat - (hot ? c.cool : 0.5) * dt);
        if (cht.over && cht.heat <= 0) cht.over = false;
    }
    if (was !== cht.over) updateAmmoUI();
    // エイムボット: 前にいる敵へ、勝手に狙いを付ける
    let lock = null;
    if (kb === 'aimbot' && act) {
        let s = -9;
        for (const t of chtTargets(c.range, c.cos, currentAimForward(), false)) {
            const v =
                t.dot -
                t.dist * 0.0012 +
                (cht.lock && (cht.lock.id || cht.lock.dummy) === (t.id || t.dummy) ? 0.012 : 0);
            if (v > s) {
                s = v;
                lock = t;
            }
        }
    }
    if (lock && c.lockSec) {
        const id = lock.id || lock.dummy;
        if (cht.lkId !== id) {
            cht.lkId = id;
            cht.lkT = 0;
        }
        cht.lkT += dt;
        if (cht.lkT < c.lockSec) lock = null;
    } else if (!lock) {
        cht.lkId = null;
        cht.lkT = 0;
    } // 同じ相手を続けて捉えた時だけ、狙いが付く
    if (lock && (!cht.lock || (cht.lock.id || cht.lock.dummy) !== (lock.id || lock.dummy))) chtSound('lock', null, 0.7);
    cht.lock = lock;
    chtLockUi();
    if (cht.rel >= 0) {
        if (!act || !(kb === 'aimbot' || kb === 'redpistol')) {
            cht.rel = -1;
            if (st) st.rel = -1;
        } else {
            const dur = c.reload || c.rangeRefill,
                b = cht.rel < dur * 0.62;
            cht.rel += delta;
            if (b && cht.rel >= dur * 0.62) {
                chtSound('magIn');
                if (st) chtKick(st, [0, 0.35, 0, 0.6, 0, 0]);
            }
            if (cht.rel >= dur) {
                cht.rel = -1;
                if (st) st.rel = -1;
                const g = player.userData.heldGun.userData.gun;
                g.magAmmo = g.maxAmmo;
                updateAmmoUI();
            }
        }
    }
    if (st && k && st.swing >= 0) {
        if (!st.hit && st.swing >= c.hitAt) {
            st.hit = true;
            if (act) chtMeleeHit(k, st);
        }
    }
    if (k) {
        const t = chtAmmoText(k);
        if (t !== cht.uiT) {
            cht.uiT = t;
            updateAmmoUI();
        }
    } else cht.uiT = '';
    chtStatusUi();
    chtSync();
}
