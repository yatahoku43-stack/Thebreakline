// ---------- 光と炎 ----------
const _chtGlowTex = {};
function chtGlowTex(key) {
    // 黒地に描いた丸い光(加算で使う)
    if (_chtGlowTex[key]) return _chtGlowTex[key];
    const L = isLiteCheat(key);
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d', { alpha: false });
    fillAdditiveCanvasBlack(x, 64, 64);
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.18, L ? '#d2ff7a' : '#ff8a92');
    g.addColorStop(0.45, L ? '#3c6e08' : '#7a0c1c');
    g.addColorStop(1, '#000000');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return (_chtGlowTex[key] = new THREE.CanvasTexture(c));
}
function chtBeamMake(key) {
    // 目2つ分のビームと、先の光
    const g = new THREE.Group(),
        rays = [];
    for (let s = 0; s < 2; s++)
        for (const [r, color, op, add] of [
            [0.052, chtC(key, 0xb00a1e, 0x4f9a08), 0.55, true],
            [0.024, chtC(key, 0xff1830, 0xa6f514), 0.95, false],
            [0.0095, chtC(key, 0xffe4e4, 0xf7ffe0), 1, false],
        ]) {
            const m = new THREE.Mesh(
                erifleBeamGeo(),
                new THREE.MeshBasicMaterial({
                    color,
                    transparent: true,
                    opacity: op,
                    depthWrite: false,
                    fog: false,
                    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
                })
            );
            m.userData.r = r;
            m.userData.s = s;
            m.frustumCulled = false;
            m.raycast = () => {};
            m.renderOrder = 6;
            g.add(m);
            rays.push(m);
        }
    const tip = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: chtGlowTex(key),
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
        })
    );
    tip.raycast = () => {};
    g.add(tip);
    scene.add(g);
    return { g, rays, tip, key };
}
const _chtA = new THREE.Vector3(),
    _chtB = new THREE.Vector3(),
    _chtUp = new THREE.Vector3(0, 1, 0);
function chtBeamDraw(st, mesh, dt) {
    if (st.beam && st.beam.key !== st.key) chtDispose(mesh);
    const on = chtBase(st.key) === 'eyelaser' && st.fire > 0 && st.aim && mesh.visible !== false;
    if (!on) {
        if (st.beam) st.beam.g.visible = false;
        return;
    }
    const B = st.beam || (st.beam = chtBeamMake(st.key)),
        fp = mesh === player && !state.thirdPerson,
        yaw = mesh.rotation.y,
        rx = Math.cos(yaw),
        rz = -Math.sin(yaw),
        T = performance.now() / 1000;
    B.g.visible = true;
    let base;
    if (fp) base = computeRenderEyeWorld();
    else {
        base = mesh.userData.head.getWorldPosition(new THREE.Vector3());
        base.y += 0.04;
    }
    _chtB.copy(st.aim).sub(base).normalize();
    for (const m of B.rays) {
        const s = m.userData.s ? 1 : -1,
            o = fp ? 0.115 : 0.125;
        _chtA
            .set(base.x + rx * s * o, base.y - (fp ? 0.085 : 0), base.z + rz * s * o)
            .addScaledVector(_chtB, fp ? 0.05 : 0.4);
        const d = st.aim.clone().sub(_chtA),
            len = Math.max(0.05, d.length()),
            r = m.userData.r * (fp ? 0.62 : 1) * (0.88 + 0.12 * Math.sin(T * 90 + s)) * Math.min(1, st.fire / 0.06);
        m.position.copy(_chtA);
        m.quaternion.setFromUnitVectors(_chtUp, d.normalize());
        m.scale.set(r, len, r);
    }
    B.tip.position.copy(st.aim).addScaledVector(_chtB, -0.06);
    B.tip.scale.setScalar(0.62 + 0.14 * Math.sin(T * 70));
    if (Math.random() < dt * 60)
        fxSpawn(
            'spark',
            st.aim,
            new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3.4, (Math.random() - 0.5) * 4),
            0.3,
            0.022,
            Math.random() < 0.4 ? chtC(st.key, 0xffd2a0, 0xf3ffd2) : chtC(st.key, 0xff2a3c, 0xb4ff1e),
            { gravity: -9, drag: 1 }
        );
}
function chtFlameDraw(st, gun, mesh, dt) {
    if (chtBase(st.key) !== 'flamer' || st.fire <= 0 || !st.dir) return;
    const at = computeMuzzleWorldPos(gun.userData),
        fp = mesh === player && !state.thirdPerson,
        L = isLiteCheat(st.key);
    st.flameN = (st.flameN || 0) + dt * 95;
    if (isBlockedByWall(chtFlameEye(mesh), at)) {
        st.flameN = 0;
        return;
    }
    while (st.flameN >= 1) {
        st.flameN--;
        const v = st.dir.clone(),
            sp = 0.2;
        v.x += (Math.random() - 0.5) * sp;
        v.y += (Math.random() - 0.5) * sp + 0.03;
        v.z += (Math.random() - 0.5) * sp;
        const c = Math.random();
        fxSpawn(
            'fire',
            at.clone().addScaledVector(st.dir, Math.random() * 0.3 - 0.28),
            v.multiplyScalar(17 + Math.random() * 5),
            0.42 + Math.random() * 0.2,
            (fp ? 0.045 : 0.06) + Math.random() * 0.04,
            L
                ? c < 0.25
                    ? 0xf6ffc8
                    : c < 0.6
                      ? 0xb8f52a
                      : c < 0.9
                        ? 0x6cc814
                        : 0x2c7a10
                : c < 0.25
                  ? 0xfff0b0
                  : c < 0.6
                    ? 0xffa030
                    : c < 0.9
                      ? 0xff5418
                      : 0xd01818,
            { grow: 9, drag: 1.7, gravity: 1.6, fade: 0.85 }
        );
        if (Math.random() < 0.05)
            fxSpawn(
                'smoke',
                at.clone().addScaledVector(st.dir, 5),
                st.dir.clone().multiplyScalar(4),
                0.8,
                0.3,
                0x2a2624,
                { grow: 3, gravity: 1.5, fade: 0.3 }
            );
    }
}
function chtFlameEye(mesh) {
    return mesh.position.clone().add(_chtA.set(0, EYE_HEIGHT * 0.82, 0));
}
const chtTracers = [];
function chtTracer(a, b, k) {
    let t = chtTracers.find((q) => q.life <= 0);
    if (!t) {
        if (chtTracers.length >= 14) t = chtTracers[0];
        else {
            const m = new THREE.Mesh(
                erifleBeamGeo(),
                new THREE.MeshBasicMaterial({
                    color: 0xff3448,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    fog: false,
                })
            );
            m.frustumCulled = false;
            m.raycast = () => {};
            scene.add(m);
            t = { m, life: 0 };
            chtTracers.push(t);
        }
    }
    t.m.material.color.setHex(chtC(k, 0xff3448, 0xb4ff1e));
    const d = b.clone().sub(a),
        l = Math.max(0.05, d.length());
    t.m.position.copy(a);
    t.m.quaternion.setFromUnitVectors(_chtUp, d.normalize());
    t.m.scale.set(0.014, l, 0.014);
    t.life = 0.07;
    t.m.visible = true;
}
const chtRings = [];
function chtRing(at, size, color) {
    // 地面を広がる衝撃波の輪
    let r = chtRings.find((q) => q.life <= 0);
    if (!r) {
        if (chtRings.length >= 6) r = chtRings[0];
        else {
            const m = new THREE.Mesh(
                new THREE.RingGeometry(0.8, 1, 48).rotateX(-Math.PI / 2),
                new THREE.MeshBasicMaterial({
                    color: 0xff1c38,
                    transparent: true,
                    depthWrite: false,
                    side: THREE.DoubleSide,
                    fog: false,
                })
            );
            m.raycast = () => {};
            scene.add(m);
            r = { m, life: 0, size: 1 };
            chtRings.push(r);
        }
    }
    r.m.material.color.setHex(color);
    r.life = 0.42;
    r.size = size;
    r.m.position.copy(at);
    r.m.visible = true;
}
function updateChtTracers(dt) {
    for (const r of chtRings)
        if (r.life > 0) {
            r.life -= dt;
            const u = 1 - Math.max(0, r.life) / 0.42;
            r.m.scale.setScalar(0.3 + r.size * (1 - (1 - u) * (1 - u)));
            r.m.material.opacity = 0.85 * (1 - u);
            if (r.life <= 0) r.m.visible = false;
        }
    for (const t of chtTracers)
        if (t.life > 0) {
            t.life -= dt;
            t.m.material.opacity = Math.max(0, t.life / 0.07);
            if (t.life <= 0) t.m.visible = false;
        }
}

// ---------- 相手から届いた動き ----------
function chtRemoteEvent(entry, gunData, data) {
    if (!gunData.isCheat) return;
    const k = gunData.isCheat,
        kb = chtBase(k),
        m = entry.mesh,
        st = chtState(m);
    const V = (a) =>
        Array.isArray(a) && a.length >= 3 && a.every((v) => typeof v === 'number' && isFinite(v))
            ? new THREE.Vector3(a[0], a[1], a[2])
            : null;
    if (st.key !== k) chtStClear(st, k);
    if (VT[k]) {
        vtRemote(entry, gunData, data, k, m, st);
        return;
    }
    if (data.type === 'reload') {
        st.rel = 0;
        chtSound('magOut', m, 0.6);
        return;
    }
    if (data.type !== 'fire') return;
    if (kb === 'eyelaser') {
        const p = V(data.e);
        if (!p) return;
        st.goal = p;
        if (!st.aim || st.fire <= 0) st.aim = p.clone();
        st.fire = 0.3;
        chtSound('laser', m);
    } else if (kb === 'flamer') {
        const d = V(data.d);
        if (!d) return;
        st.dir = d.normalize();
        st.fire = 0.3;
        chtSound('flame', m);
    } else if (kb === 'minigun') {
        st.fire = 0.26;
        spawnRemoteBulletsFromEvent(data);
        triggerMuzzleFlashFX(gunData);
        chtSound('mini', m, 0.8);
        chtKick(st, [0, 0, -0.4, 0.2, 0, 0]);
    } else if (kb === 'redpistol') {
        spawnRemoteBulletsFromEvent(data);
        triggerMuzzleFlashFX(gunData);
        chtSound('death', m);
        chtKick(st, [0, 0.4, -2.2, 4.0, 0, 0.6]);
    } else if (kb === 'aimbot') {
        const p = V(data.e);
        if (!p) return;
        chtTracer(computeMuzzleWorldPos(gunData), p, k);
        triggerMuzzleFlashFX(gunData);
        chtSound('aim', m);
        chtKick(st, [0, 0, -0.5, 0.7, 0, 0]);
    } else if (data.sl) {
        const p = V(data.sl);
        if (p) {
            chtSlamFx(p, !!data.h, k);
            chtSound('slam', m);
        }
    } else if (data.b) {
        const a = V(data.b),
            b = Array.isArray(data.b) ? V(data.b.slice(3)) : null;
        if (a && b) {
            chtBlinkFx(a, b, k);
            chtSound('blink', m);
        }
    } else if (kb === 'banhammer' || kb === 'glitchblade') {
        st.swing = 0;
        st.side = data.sd < 0 ? -1 : 1;
        chtSound(kb === 'banhammer' ? 'whoosh' : 'slash', m);
    } else {
        st.use = 0;
        chtSound(kb === 'wallhack' ? 'wall' : 'god', m, 0.7);
    }
}
function chtStClear(st, k) {
    st.key = k;
    st.clip = null;
    st.boomOut = false;
    st.swing = st.use = st.rel = -1;
    st.fire = st.spin = st.kick = 0;
    st.aim = st.dir = st.goal = null;
    if (st.beam) st.beam.g.visible = false;
    st.sp.fill(0);
}
function chtDispose(mesh) {
    const st = mesh && mesh.userData.cht;
    if (st && st.beam) {
        scene.remove(st.beam.g);
        st.beam.g.traverse((o) => {
            if (o.material) o.material.dispose();
        });
        st.beam = null;
    }
}
