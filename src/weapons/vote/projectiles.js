// ---------- 刺さった釘 ----------
//   壁や床に8秒残る(1人10本まで)。同じ相手には0.7秒あける。相手が触れると、釘を撃った人の側で当たりにして、少しの間足を遅くする。自分と味方の釘は水色、相手の釘は赤
const VT_NAIL = { life: 8, max: 10, again: 700, r: 0.62, dmg: 10, slow: 0.75, slowMul: 0.55 };
const vtNails = { L: [], a: null, b: null, wait: {} };
function vtNailStick(point, vel, owner) {
    const N = vtNails,
        mine = owner === localPlayerId,
        friend = mine || isTeammate(owner),
        d = vel.clone().normalize(),
        own = N.L.filter((q) => q.o === owner);
    if (own.length >= VT_NAIL.max) N.L.splice(N.L.indexOf(own[0]), 1);
    if (N.L.length >= 96) N.L.shift();
    N.L.push({
        p: point.clone().addScaledVector(d, -0.035),
        d,
        o: owner,
        mine,
        friend,
        t: VT_NAIL.life,
        k: 1,
        mode: gameMode,
    });
    const v = Math.max(0, 1 - point.distanceTo(player.position) / 26);
    if (v > 0.05) chtSound('nailIn', null, v * 0.6);
}
function vtNailMeshes() {
    const N = vtNails;
    if (N.a) return;
    const s = new THREE.CylinderGeometry(0.0065, 0.0035, 0.115, 8),
        h = new THREE.CylinderGeometry(0.02, 0.018, 0.01, 14);
    h.translate(0, 0.06, 0);
    N.a = vtInst(s, vtMats().steel, 96);
    N.b = vtInst(h, new THREE.MeshBasicMaterial({ color: 0xffffff }), 96);
    N.b.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(96 * 3).fill(1), 3);
    scene.add(N.a, N.b);
}
function vtNailGone(q, pop) {
    const i = vtNails.L.indexOf(q);
    if (i >= 0) vtNails.L.splice(i, 1);
    if (!pop) return;
    for (let j = 0; j < 9; j++)
        fxSpawn(
            'spark',
            q.p,
            new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4),
            0.28,
            0.028,
            q.friend ? 0x6ff5ea : 0xff6a4a,
            { drag: 3, gravity: -7 }
        );
    const v = Math.max(0, 1 - q.p.distanceTo(player.position) / 26);
    if (v > 0.05) chtSound('nailPop', null, v);
}
function vtNailTouch(q, x, y, z) {
    return Math.hypot(q.p.x - x, q.p.z - z) < VT_NAIL.r && q.p.y > y - 0.35 && q.p.y < y + 1.95;
}
function vtNailStep(dt) {
    const N = vtNails,
        now = performance.now();
    if (!N.L.length && !(N.a && N.a.count)) return;
    vtNailMeshes();
    for (let i = N.L.length - 1; i >= 0; i--) {
        const q = N.L[i];
        if (!q) continue;
        q.t -= dt;
        q.k = Math.max(0, q.k - dt * 5);
        if (q.t <= 0 || q.mode !== gameMode) {
            N.L.splice(i, 1);
            continue;
        }
        if (!q.mine || pvp.isDown || VT_NAIL.life - q.t < 0.25) continue;
        let hit = null;
        for (const id in remotePlayers) {
            const e = remotePlayers[id];
            if (
                !e ||
                !e.mesh ||
                !e.mesh.visible ||
                e.isDown ||
                e.spawnProt ||
                e.remoteGameMode !== gameMode ||
                isTeammate(id) ||
                N.wait[id] > now
            )
                continue;
            const p = e.mesh.position;
            if (vtNailTouch(q, p.x, p.y, p.z)) {
                hit = id;
                break;
            }
        }
        if (hit) {
            N.wait[hit] = now + VT_NAIL.again;
            vtTrapHit(hit);
            vtNailGone(q, true);
            broadcastFireEvent('nailgun', { rm: [q.p.x, q.p.y, q.p.z].map((v) => +v.toFixed(2)) });
            continue;
        }
        for (const d of dummyTargets) {
            if (d.userData.respawnTimer > 0 || d.visible === false || N.wait[d.uuid] > now) continue;
            const p = d.getWorldPosition(_vtA);
            if (vtNailTouch(q, p.x, p.y, p.z)) {
                N.wait[d.uuid] = now + VT_NAIL.again;
                playBodyHitSound();
                applyDirectDamageToDummy(d, VT_NAIL.dmg, q.p.clone(), 'nailgun');
                vtNailGone(q, true);
                break;
            }
        }
    }
    let n = 0;
    const c = new THREE.Color(),
        up = _vtC.set(0, 1, 0);
    for (const q of N.L) {
        _vtQ.setFromUnitVectors(up, _vtA.copy(q.d).negate());
        _vtB.copy(q.p);
        if (q.k > 0) {
            _vtB.x += Math.sin(q.k * 40) * 0.004 * q.k;
        }
        _vtM.compose(_vtB, _vtQ, _vtOne);
        N.a.setMatrixAt(n, _vtM);
        N.b.setMatrixAt(n, _vtM);
        const bl = q.t < 1.6 ? (Math.sin(q.t * 22) > 0 ? 1 : 0.25) : 0.8 + 0.2 * Math.sin(now * 0.006 + n);
        c.setHex(q.friend ? 0x46e8dc : 0xff3a24).multiplyScalar(bl);
        N.b.instanceColor.setXYZ(n, c.r, c.g, c.b);
        n++;
    }
    for (const m of [N.a, N.b]) {
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
    }
    N.b.instanceColor.needsUpdate = true;
}
function vtTrapHit(id) {
    const e = remotePlayers[id];
    playBodyHitSound();
    spawnDamagePopup(
        e.mesh.userData.torso.getWorldPosition(new THREE.Vector3()),
        VT_NAIL.dmg,
        false,
        damagePopupStackKey('nailgun', remotePopupTargetKey(id))
    );
    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(id))
        .push()
        .set({ from: localPlayerId, part: 'body', weaponKind: 'nailgun', amount: VT_NAIL.dmg, sl: 1, ts: Date.now() });
}
function vtSlowed() {
    vtS.slowUntil = performance.now() + VT_NAIL.slow * 1000;
}

// ---------- ブーメラン ----------
//   行き25・帰り35。飛んでいる間は、見ている方へ曲がる。戻ってきたのを受け取ると、すぐ次を投げられる。続けて投げられるのは3回までで、8秒ごとに1回戻る。壁に当たると落ちて、拾うか12秒待つ
const VT_BOOM = { range: 18, speed: 23, back: 21, hit: 0.8, pick: 1.7, max: 6.5 };
const vtB = {
        on: false,
        ph: '',
        wait: -1,
        p: new THREE.Vector3(),
        d: new THREE.Vector3(),
        v: 0,
        gone: 0,
        t: 0,
        dist: 0,
        hits: {},
        streak: 0,
        n: CHT.boomerang.stock,
        rt: 0,
        evT: 0,
        sndT: 0,
        m: null,
        side: 1,
    },
    vtBR = {};
function vtBoomFly() {
    // 飛んでいる姿。回っている跡は、黒地の輪を加算で重ねる
    const g = new THREE.Group(),
        s = new THREE.Group(),
        b = vtBoomMesh();
    b.position.y = -0.03;
    s.add(b);
    g.add(s);
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const x = c.getContext('2d', { alpha: false });
    fillAdditiveCanvasBlack(x, 128, 128);
    for (const [r, w, a] of [
        [50, 16, 0.3],
        [56, 5, 0.75],
        [30, 18, 0.12],
    ]) {
        x.strokeStyle = 'rgba(70,232,220,' + a + ')';
        x.lineWidth = w;
        x.beginPath();
        x.arc(64, 64, r, 0, 7);
        x.stroke();
    }
    const disc = new THREE.Mesh(
        new THREE.PlaneGeometry(0.6, 0.6),
        new THREE.MeshBasicMaterial({
            map: new THREE.CanvasTexture(c),
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
        })
    );
    disc.raycast = () => {};
    g.add(disc);
    g.userData = { spin: s, disc };
    g.rotation.order = 'YXZ';
    g.visible = false;
    scene.add(g);
    return g;
}
function vtBoomPlace(m, p, d, dt, ground) {
    m.visible = true;
    m.scale.setScalar(ground ? 1.15 : 1.45);
    m.position.copy(p);
    const u = m.userData;
    u.disc.visible = !ground;
    if (ground) {
        m.rotation.set(-Math.PI / 2, m.rotation.y, 0);
        m.position.y += 0.02 + Math.sin(performance.now() * 0.004) * 0.0;
        return;
    }
    m.rotation.set(-Math.PI / 2 + 0.3, Math.atan2(d.x, d.z), 0.22 * (u.bank || 1));
    u.spin.rotation.z += dt * 27;
}
function vtThrow(k, c, st) {
    if (vtB.on) {
        gunAudio.playDryClick();
        return false;
    }
    if (cht.cd[k] > 0 || st.use >= 0 || vtB.n <= 0) {
        gunAudio.playDryClick();
        return false;
    }
    if (st.clip) vtStop(st, k);
    if (!adminState.infAmmo) vtB.n--;
    st.use = 0;
    vtB.wait = 0.17;
    vtB.on = true;
    vtB.ph = 'hand';
    chtSound('boomOut', null, 0.9);
    return true;
}
function vtBoomRelease() {
    const B = vtB,
        f = currentAimForward();
    if (pvp.isDown) {
        B.on = false;
        B.ph = '';
        return;
    }
    if (!B.m) B.m = vtBoomFly();
    B.ph = 'out';
    B.p.copy(chtEye()).addScaledVector(f, 0.45);
    B.p.y -= 0.1;
    B.d.copy(f);
    B.v = VT_BOOM.speed;
    B.gone = 0;
    B.t = 0;
    B.hits = {};
    B.evT = 0;
    B.sndT = 0;
    vtBoomSend('o');
}
function vtBoomSend(s) {
    broadcastFireEvent('boomerang', { s, p: [vtB.p.x, vtB.p.y, vtB.p.z].map((v) => +v.toFixed(2)), n: vtB.streak });
}
const _vtRay = new THREE.Raycaster();
function vtWallHit(a, b) {
    const d = _vtB.copy(b).sub(a),
        l = d.length();
    if (l < 1e-5) return null;
    _vtRay.set(a, d.multiplyScalar(1 / l));
    _vtRay.far = l + 0.12;
    return _vtRay.intersectObjects(collidableMeshes, false)[0] || null;
}
function vtBoomDrop(at) {
    const B = vtB;
    B.ph = 'ground';
    B.streak = 0;
    cht.cd.boomerang = CHT.boomerang.cd;
    B.p.copy(at).addScaledVector(B.d, -0.25);
    _vtRay.set(B.p, _vtB.set(0, -1, 0));
    _vtRay.far = 60;
    const h = _vtRay.intersectObjects(collidableMeshes, false)[0],
        fl = gameMode === 'lobby' ? lbaFloor(B.p.x, B.p.z, B.p.y) : floorBaseAt(B.p.x, B.p.z);
    B.fallTo = Math.max(h ? h.point.y : -999, h && h.point.y > fl ? h.point.y : Math.min(fl, B.p.y));
    B.fv = 0;
    chtSound('boomDrop', null, Math.max(0.15, 1 - B.p.distanceTo(player.position) / 30));
    vtBoomSend('g');
    for (let i = 0; i < 7; i++)
        fxSpawn(
            'spark',
            B.p,
            new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4),
            0.25,
            0.026,
            0x8ff8ee,
            { drag: 3, gravity: -7 }
        );
}
function vtBoomEnd(got) {
    // 手に戻った
    const B = vtB,
        st = chtState(player);
    B.on = false;
    B.ph = '';
    if (B.m) B.m.visible = false;
    cht.cd.boomerang = 0;
    vtBoomSend('e');
    if (!got) return;
    B.streak = Math.min(12, B.streak + 1);
    const s = Math.pow(1.0595, B.streak * 2);
    try {
        chtSynth(
            [
                { n: 'lowpass', f0: 1100, f1: 260, d: 0.07, g: 0.9 },
                { w: 'triangle', f0: 392 * s, f1: 392 * s, d: 0.16, g: 0.3 },
                { w: 'sine', f0: 784 * s, f1: 784 * s, d: 0.2, g: 0.14, t: 0.02 },
            ],
            1
        );
    } catch (e) {}
    if (chtHeld() === 'boomerang') chtKick(st, [0.1, -0.25, -1.0, 0.6, 0.5, -0.5]);
    updateAmmoUI();
}
function vtBoomHit(prev) {
    const B = vtB,
        back = B.ph === 'back',
        a = back ? CHT.boomerang.back : CHT.boomerang.out,
        S = _vtA.copy(B.p).sub(prev),
        L2 = Math.max(1e-6, S.lengthSq());
    const near = (x, y, z) => {
        const t = Math.max(
                0,
                Math.min(1, ((x - prev.x) * S.x + (z - prev.z) * S.z) / Math.max(1e-6, S.x * S.x + S.z * S.z))
            ),
            px = prev.x + S.x * t,
            py = prev.y + S.y * t,
            pz = prev.z + S.z * t;
        return Math.hypot(px - x, pz - z) < VT_BOOM.hit && py > y - 0.25 && py < y + 2.0;
    };
    const fx = (q) => {
        for (let i = 0; i < 10; i++)
            fxSpawn(
                'spark',
                q,
                new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 3.5, (Math.random() - 0.5) * 6),
                0.28,
                0.03,
                Math.random() < 0.4 ? 0xffb070 : 0x6ff5ea,
                { drag: 3, gravity: -7 }
            );
        triggerCameraShake(0.04);
    };
    for (const id in remotePlayers) {
        const e = remotePlayers[id],
            h = (back ? 'b' : 'o') + id;
        if (
            !e ||
            !e.mesh ||
            !e.mesh.visible ||
            e.isDown ||
            e.spawnProt ||
            e.remoteGameMode !== gameMode ||
            isTeammate(id) ||
            B.hits[h]
        )
            continue;
        const p = e.mesh.position;
        if (near(p.x, p.y, p.z)) {
            B.hits[h] = 1;
            chtHitPlayer(id, 'body', 'boomerang', a);
            fx(B.p);
        }
    }
    for (const d of dummyTargets) {
        const h = (back ? 'b' : 'o') + d.uuid;
        if (d.userData.respawnTimer > 0 || d.visible === false || B.hits[h]) continue;
        const p = d.getWorldPosition(_vtC);
        if (near(p.x, p.y, p.z)) {
            B.hits[h] = 1;
            playBodyHitSound();
            applyDirectDamageToDummy(d, a, B.p.clone(), 'boomerang');
            fx(B.p);
        }
    }
}
function vtBoomStep(dt) {
    const B = vtB;
    if (B.wait >= 0) {
        B.wait -= dt;
        if (B.wait < 0) vtBoomRelease();
    }
    if (!B.on || B.ph === 'hand') return;
    if (pvp.isDown) {
        vtBoomEnd(false);
        B.streak = 0;
        return;
    }
    const me = _vtC.copy(player.position);
    me.y += 1.05;
    const mx = me.x,
        my = me.y,
        mz = me.z;
    if (B.ph === 'ground') {
        if (B.p.y > B.fallTo) {
            B.fv += 14 * dt;
            B.p.y = Math.max(B.fallTo, B.p.y - B.fv * dt);
        }
        vtBoomPlace(B.m, B.p, B.d, dt, true);
        if (Math.hypot(B.p.x - mx, B.p.z - mz) < VT_BOOM.pick && Math.abs(B.p.y - player.position.y) < 2) {
            chtSound('pat');
            vtBoomEnd(false);
            updateAmmoUI();
        } else if (!(cht.cd.boomerang > 0)) vtBoomEnd(false);
        return;
    }
    B.t += dt;
    const n = Math.max(1, Math.ceil(dt * 90)),
        h = dt / n;
    for (let i = 0; i < n && (B.ph === 'out' || B.ph === 'back'); i++) {
        const prev = VT_FLOOR.copy(B.p);
        if (B.ph === 'out') {
            B.d.lerp(currentAimForward(), 1 - Math.exp(-2.6 * h)).normalize();
            B.v = Math.max(5, VT_BOOM.speed * (1 - 0.72 * Math.pow(B.gone / VT_BOOM.range, 2.2)));
            B.p.addScaledVector(B.d, B.v * h);
            B.gone += B.v * h;
            if (B.gone >= VT_BOOM.range - 0.3) {
                B.ph = 'back';
                B.bt = 0;
                const r = B.d.z * Math.sin(state.yaw) - B.d.x * Math.cos(state.yaw);
                if (Math.abs(r) > 0.12) B.side = r > 0 ? 1 : -1;
                vtBoomSend('b');
            }
        } else {
            B.bt += h;
            _vtB.set(mx - B.p.x, my - B.p.y, mz - B.p.z);
            B.dist = _vtB.length();
            _vtB.normalize();
            const away = B.d.dot(_vtB);
            if (away < 0.3) {
                const l = Math.hypot(_vtB.x, _vtB.z) || 1,
                    w = (0.3 - away) * 1.1 * B.side;
                _vtB.set(
                    _vtB.x + (_vtB.z / l) * w,
                    Math.max(_vtB.y, B.p.y < player.position.y + 0.9 ? 0.15 : -0.1),
                    _vtB.z - (_vtB.x / l) * w
                ).normalize();
            } // 折り返しは、下へ潜らずに横へ弧を描く
            B.d.lerp(_vtB, 1 - Math.exp(-(4.5 + B.bt * 9) * h)).normalize();
            B.v = Math.min(VT_BOOM.back + B.bt * 5, B.v + 46 * h);
            B.p.addScaledVector(B.d, B.v * h);
            if (_vtB.set(mx - B.p.x, my - B.p.y, mz - B.p.z).length() < 1.15) {
                vtBoomEnd(true);
                return;
            }
        }
        const w = vtWallHit(prev, B.p);
        if (w && !(B.ph === 'back' && B.dist < 1.8)) {
            vtBoomHit(prev);
            vtBoomDrop(w.point);
            return;
        }
        vtBoomHit(prev);
    }
    if (B.t > VT_BOOM.max) {
        vtBoomDrop(B.p);
        return;
    }
    B.sndT -= dt;
    if (B.sndT <= 0) {
        B.sndT = 0.115;
        chtSound('boomSpin', null, Math.max(0.08, 1 - B.p.distanceTo(player.position) / 24) * 0.75);
    }
    B.evT -= dt;
    if (B.evT <= 0) {
        B.evT = 0.12;
        vtBoomSend(B.ph === 'out' ? 'o' : 'b');
    }
    vtBoomPlace(B.m, B.p, B.d, dt, false);
    if (Math.random() < dt * 40)
        fxSpawn('spark', B.p, new THREE.Vector3(0, 0.2, 0), 0.22, 0.022, 0x46e8dc, { fade: 1.4 });
}
function vtBoomRemoteStep(dt) {
    for (const id in vtBR) {
        const o = vtBR[id];
        o.age += dt;
        const e = remotePlayers[id];
        if (!e || o.age > (o.s === 'g' ? 14 : 1.2)) {
            o.m.visible = false;
            scene.remove(o.m);
            delete vtBR[id];
            if (e && e.mesh && e.mesh.userData.cht) e.mesh.userData.cht.boomOut = false;
            continue;
        }
        const a = VT_FLOOR.copy(o.p);
        if (o.s === 'g') {
            const fl = floorBaseAt(o.p.x, o.p.z);
            if (o.fallTo === undefined) {
                _vtRay.set(o.p, _vtB.set(0, -1, 0));
                _vtRay.far = 60;
                const h = _vtRay.intersectObjects(collidableMeshes, false)[0];
                o.fallTo = h ? h.point.y : fl;
            }
            o.fv = (o.fv || 0) + 14 * dt;
            o.p.y = Math.max(o.fallTo, o.p.y - o.fv * dt);
            vtBoomPlace(o.m, o.p, o.d, dt, true);
            continue;
        }
        o.p.lerp(o.goal, smoothK(dt, 14));
        a.subVectors(o.p, a);
        if (a.lengthSq() > 1e-6) o.d.lerp(a.normalize(), 0.3);
        vtBoomPlace(o.m, o.p, o.d, dt, false);
        o.snd = (o.snd || 0) - dt;
        if (o.snd <= 0) {
            o.snd = 0.115;
            const v = 1 - o.p.distanceTo(player.position) / 24;
            if (v > 0.05) chtSound('boomSpin', null, v * 0.8);
        }
    }
}

// ---------- 毎フレーム・相手の動き ----------
function updateVt(dt) {
    const k = chtHeld(),
        kb = k && VT[k] ? k : null,
        st = player.userData.cht,
        act = kb && chtCanAct();
    if (st && kb) {
        if (
            st.clip &&
            (equipAnim.state === 'holster' ||
                pvp.isDown ||
                (st.clip === 'inspect' && (state.isRunning || state.sliding)))
        )
            vtStop(st, kb);
        vtAdvance(player, st, player.userData.heldGun.userData, dt, true);
    }
    // ヘビーマシンガン: 撃ち続けると、だんだんまとまる。しゃがむと最初からまとまる。走りながらは散る
    const fire = kb === 'hmg' && act && cht.hold && !vtLoading(st) && player.userData.heldGun.userData.gun.magAmmo > 0,
        brace = state.crouching && state.onGround;
    if (fire) vtS.loose += (0.06 - vtS.loose) * (1 - Math.exp(-dt / 0.62));
    else vtS.loose += (1 - vtS.loose) * (1 - Math.exp(-dt / 0.45));
    if (brace) vtS.loose = Math.min(vtS.loose, 0.16);
    WEAPON_SPREAD.hmg.base = 0.0045 + 0.04 * vtS.loose;
    const B = vtB,
        C = CHT.boomerang,
        was = Math.ceil(C.regen - B.rt); // ブーメランの回数を戻す
    if (B.n < C.stock) {
        B.rt += dt;
        if (B.rt >= C.regen) {
            B.rt = 0;
            B.n++;
        }
        if (kb === 'boomerang' && was !== Math.ceil(C.regen - B.rt)) updateAmmoUI();
    } else B.rt = 0;
    vtNailStep(dt);
    vtBoomStep(dt);
    vtBoomRemoteStep(dt);
    vtShellStep(dt);
}
function vtReset() {
    vtNails.L.length = 0;
    vtNails.wait = {};
    vtS.loose = 1;
    vtS.slowUntil = 0;
    const B = vtB;
    if (B.on && B.ph !== 'hand') vtBoomEnd(false);
    B.on = false;
    B.ph = '';
    B.wait = -1;
    B.streak = 0;
    B.n = CHT.boomerang.stock;
    B.rt = 0;
    const st = player.userData.cht;
    if (st) st.clip = null;
    for (const k in vtBR) vtBR[k].age = 99;
}
function vtRemote(entry, u, data, k, m, st) {
    st.u = u;
    const g = u.gun;
    if (data.type === 'reload') {
        if (g) {
            vtPlay(st, k === 'hmg' && data.chamberWasLive ? 'reloadS' : 'reload');
        }
        return;
    }
    if (data.type !== 'fire') return;
    if (data.ins) {
        vtPlay(st, 'inspect');
        return;
    }
    if (k === 'boomerang') {
        const a = data.p;
        if (!Array.isArray(a) || a.length < 3 || !a.every((v) => typeof v === 'number' && isFinite(v))) return;
        const id = data.from;
        let o = vtBR[id];
        if (data.s === 'e') {
            if (o) o.age = 99;
            st.boomOut = false;
            chtSound('pat', m, 0.8);
            return;
        }
        if (!o) {
            o = vtBR[id] = {
                m: vtBoomFly(),
                p: new THREE.Vector3(...a),
                goal: new THREE.Vector3(...a),
                d: new THREE.Vector3(0, 0, 1),
                age: 0,
                s: '',
            };
            if (data.s === 'o') {
                st.use = 0.16;
                chtSound('boomOut', m);
            }
        }
        if (data.s === 'g' && o.s !== 'g') {
            o.p.set(...a);
            o.fallTo = undefined;
            o.fv = 0;
        }
        o.goal.set(...a);
        o.s = data.s;
        o.age = 0;
        st.boomOut = true;
        return;
    }
    if (k === 'nailgun' && Array.isArray(data.rm)) {
        let b = null,
            bd = 0.5;
        for (const q of vtNails.L)
            if (q.o === data.from) {
                const d = Math.hypot(q.p.x - data.rm[0], q.p.y - data.rm[1], q.p.z - data.rm[2]);
                if (d < bd) {
                    bd = d;
                    b = q;
                }
            }
        if (b) vtNailGone(b, true);
        return;
    }
    if (st.clip) vtStop(st, k);
    st.fire = 0.16;
    spawnRemoteBulletsFromEvent(data);
    if (g.magAmmo > 1) g.magAmmo--;
    if (typeof data.m === 'number') g.magAmmo = data.m;
    if (k === 'hmg') {
        triggerMuzzleFlashFX(u);
        chtSound('hmg', m, 0.9);
        u.beltFeed = 1;
        u.vtHeat = Math.min(1, u.vtHeat + 0.016);
        if (m.position.distanceTo(player.position) < 16) vtShell(u, m);
        chtKick(st, [0, 0, -0.5, 0.35, 0, 0]);
    } else {
        u.noseK = 1;
        chtSound('nail', m);
        vtAirPuff(u, false);
        chtKick(st, [0, 0, -0.5, 0.7, 0, 0]);
    }
}
for (const k in VT) {
    const r = WEAPON_REGISTRY[k];
    if (VT[k].clips.reload) {
        r.duelReserve = true;
        r.refillAmmo = (u) => {
            u.gun.magAmmo = u.gun.maxAmmo;
        };
    }
}
REMOTE_WEAPON_EVENT_HANDLERS.kar98k = k98RemoteEvent;
REMOTE_WEAPON_EVENT_HANDLERS.sniper = awmRemoteEvent;
