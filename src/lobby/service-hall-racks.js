function arkBay(P) {
    const i = P.findIndex((e) => e[2].includes('orbital'));
    if (i >= 0) {
        const w = (P[i][2] = P[i][2].filter((k) => k !== 'orbital'));
        w.push('orbital');
    }
    if (i >= 0 && i !== 3 && P.length > 3) {
        const t = P[3];
        P[3] = P[i];
        P[i] = t;
    }
}

function arkRackBuild(g) {
    const b = hq.bays.find((q) => q.w.includes('orbital') && q.z === HQ.bz1);
    if (!b) return;
    const R = ark.rack,
        Y = HQ.by;
    R.bay = b;
    R.seg = b.seg;
    const len = 6,
        sp = [];
    for (const z of [15.8, 26.4])
        for (const dx of [-7.6, -4.4, -1.6, 1.6, 4.4, 7.6]) sp.push([b.x + dx, Y + HQ.bh - 1.0, z, 1.95, 120, 0]);
    const q = hqCap(() => hqBayShape(b), { spots: sp, unlit: false, floorY: Y });
    R.obs = hq.obsB[hq.obsB.length - 1];
    R.obs0 = R.obs.slice();
    g.add(q);
    R.g = q;
    hq.bank[b.seg].mats.push(...q.children.map((m) => m.material));
    const e = hqCap(() => {
        const w = HQ_BAY_W / 2 + 0.03;
        for (const [x0, z0, x1, z1] of [
            [-w, -0.74, w, -0.715],
            [-w - 0.02, -0.74, -w, 0],
            [w, -0.74, w + 0.02, 0],
        ])
            hgrBox(b.x + x0, Y + 0.001, HQ.bz1 + z0, b.x + x1, Y + 0.004, HQ.bz1 + z1, 0x14161e, { skip: 'y-' });
    }, {});
    g.add(e);
    hq.bank[b.seg].mats.push(...e.children.map((m) => m.material));
    const k = b.w.indexOf('orbital'),
        ox = -1.75 + (k % 3) * 1.75,
        oy = k < 3 && !b.low ? 2.82 : 1.45,
        S = HQ_SPOT[16];
    S[0] = b.x - ox;
    S[1] = Y + oy;
    S[2] = HQ.bz1 - 0.44;
    if (!ark.pass) arkBuildPass();
}

function arkTakes(b, k, q, ox, oy) {
    if (b !== ark.rack.bay || k !== 'orbital') return false;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(q.col, 3));
    g.setIndex(q.idx);
    g.computeBoundingSphere();
    const m = (ark.rack.w = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })
    ));
    m.userData.noMerge = true;
    m.raycast = () => {};
    m.rotation.order = 'YXZ';
    m.rotation.y = b.yaw;
    m.userData.at = [b.x - ox, HQ.by + oy, b.z - 0.2];
    hq.deep.add(m);
    arkRackPose();
    return true;
}

function arkUntake(b) {
    const w = ark.rack.w;
    if (b !== ark.rack.bay || !w) return;
    hq.deep.remove(w);
    w.geometry.dispose();
    w.material.dispose();
    ark.rack.w = null;
}

function arkRackPose() {
    const R = ark.rack,
        b = R.bay;
    if (!b) return;
    const d = R.d,
        Y = HQ.by;
    R.g.position.y = -d;
    const v = d < AK.sink - 0.01;
    R.g.visible = v;
    const c = hqDimOf(b.seg),
        hd = R.head;
    if (hd) {
        hd.position.y = b.head.y - d;
        hd.visible = v;
    }
    for (const m of [b.mesh, b.plate])
        if (m) {
            m.position.y = Y - d;
            m.visible = v;
        }
    if (R.w) {
        const a = R.w.userData.at,
            p = R.pull;
        R.w.position.set(a[0], a[1] - d, a[2] - 0.13 * p);
        R.w.rotation.x = 0.16 * p;
        R.w.visible = v;
        R.w.material.color.setScalar(c);
    }
    if (R.obs) {
        if (arkDown()) R.obs[0] = R.obs[2] = 1e9;
        else {
            R.obs[0] = R.obs0[0];
            R.obs[2] = R.obs0[2];
        }
    }
}

function arkRackTick(dt) {
    const R = ark.rack;
    if (!R.bay || !hq.deep) return;
    const X = AK.x,
        below = dpPeople(arkAt),
        at = { x: X, y: HQ.by + 1, z: HQ.bz1 },
        near = dpPeople((q) => q.y < -6 && q.y > -46 && Math.abs(q.x - X) < 3.1 && q.z > 30.5 && q.z < 32.6);
    if (below) {
        R.want = 1;
        R.idle = 0;
    } else if (R.want && R.d > 4) {
        R.idle += dt;
        if (R.idle > 25 || !hq.lt.on) R.want = 0;
    }
    const was = R.d,
        p0 = R.pull;
    R.pull = Math.max(0, Math.min(1, R.pull + (R.want ? dt / 0.22 : R.d > 0 ? 0 : -dt / 0.5)));
    if (R.want && p0 === 0 && R.d === 0) {
        R.wait = 0.75;
        arkSnd('unlock', at, 24);
        triggerCameraShake(0.12 * Math.max(0, 1 - player.position.distanceTo(at) / 14));
    }
    if (R.wait > 0) R.wait -= dt;
    else if (R.want ? R.d < AK.sink : R.d > 0 && !near) {
        if (R.want && R.d === 0) arkSnd('sink', at, 30);
        if (!R.want && R.d === AK.sink) arkSnd('sink', at, 30);
        R.d = Math.max(
            0,
            Math.min(
                AK.sink,
                R.d +
                    (R.want ? 1 : -1) *
                        dt *
                        (0.25 + 0.75 * Math.min(1, Math.min(R.d, AK.sink - R.d) / 0.5 + (R.want ? 0.05 : 0.05))) *
                        0.98
            )
        );
        if (AK.sink - R.d < 0.012 && R.want) R.d = AK.sink;
        if (R.d < 0.012 && !R.want) R.d = 0;
        if ((R.d === AK.sink || R.d === 0) && was !== R.d) {
            arkSnd('thud', at, 26, 0.9);
            triggerCameraShake(0.25 * Math.max(0, 1 - player.position.distanceTo(at) / 16));
            for (let i = 0; i < 16; i++)
                dpPuff(
                    X + (Math.random() - 0.5) * 5,
                    HQ.by + 0.1,
                    HQ.bz1 - 0.6,
                    (Math.random() - 0.5) * 1.5,
                    0.3 + Math.random() * 0.4,
                    -0.8 - Math.random(),
                    1.8,
                    0.3,
                    1.6,
                    0.12
                );
        }
    }
    arkRackPose();
}

function arkTick(dt) {
    if (!hq.deep || !ark.pass) return;
    const p = player.position,
        L = ark.lift,
        S = L.dur || AK.sec,
        at = { x: AK.x, y: L.y + 1, z: 38.8 };
    ark.t += dt;
    arkRackTick(dt);
    if (L.moving) {
        const was = arkIn(p);
        L.t += dt;
        const u = Math.min(1, L.t / S),
            s = u * u * u * (u * (u * 6 - 15) + 10),
            a = AK.lv[L.from],
            b = AK.lv[L.to];
        L.y = a + (b - a) * s;
        if (was) {
            p.y = L.y;
            state.velocityY = 0;
        }
        if (u >= 1) {
            L.moving = false;
            L.at = L.to;
            L.want = 1;
            L.hold = 0;
            at.y = L.y + 1;
            arkSnd('chime', at, 20);
            arkSnd('door', at, 14);
        }
    } else {
        const dz = L.at ? AK.c1 : AK.c0,
            stuck = dpPeople(
                (q) => Math.abs(q.z - dz) < 0.6 && Math.abs(q.x - AK.x) < 0.8 && Math.abs(q.y - L.y) < 1.2
            );
        if (L.next !== null && L.next === L.at) {
            L.next = null;
            L.want = 1;
            L.hold = 0;
        }
        if (L.next !== null) L.want = 0;
        if (L.want && L.open >= 1 && !stuck) {
            L.hold += dt;
            if (L.hold > 7) {
                L.want = 0;
                arkSnd('door', at, 14);
            }
        }
        const w = L.want || (stuck && L.open > 0.05) ? 1 : 0;
        L.open = Math.max(0, Math.min(1, L.open + ((w ? 1 : -1) * dt) / 1.15));
        if (L.next !== null && L.open <= 0) {
            L.from = L.at;
            L.to = L.next;
            L.next = null;
            L.t = 0;
            L.dur = 6 + 0.25 * Math.abs(AK.lv[L.to] - AK.lv[L.from]);
            L.moving = true;
            arkSnd('lift', at, 16);
        }
    }
    arkLiftPose();
    arkFace();
    const deep = p.y < -46,
        up = arkAt(p) && !deep,
        ride = arkIn(p);
    const hqz = trnZone(p) === 'H';
    if ((arkAt(p) || (ark.rack.want && p.y < -6)) && trn.built < TRN_STEPS.length && (up || deep || ark.rack.d > 1)) {
        if (deep && !ride) while (trnBuildOne());
        else if ((ark.bw = (ark.bw || 0) + dt) > 0.4) {
            ark.bw = 0;
            trnBuildOne();
        }
    } else if (
        (arkAt(p) || (ark.rack.want && p.y < -6)) &&
        ark.built < ARK_ROOM.length &&
        (up || deep || ark.rack.d > 1)
    ) {
        if (hqz && p.z > 24 && !ride) while (ark.built < ARK_ROOM.length) arkBuildRoom(ark.built);
        else if ((ark.bw = (ark.bw || 0) + dt) > 0.5) {
            ark.bw = 0;
            arkBuildRoom(ark.built);
        }
    }
    ark.pass.visible = p.y < -6 && !deep && ark.rack.d > 0.3;
    ark.car.visible = (deep && p.z < 64 && p.z > 30 && !trn.on) || (p.y < -6 && !deep && ark.rack.d > 0.3);
    ark.g.forEach((g, i) => {
        g.visible =
            hqz &&
            ARK_ROOM[i].see(p.z, p.x, p.y) &&
            !(i > 1 && p.z < 93 && ark.gate.o < 0.01) &&
            !(i < 2 && p.z > 93.4 && ark.gate.o < 0.01);
    });
    const G = ark.gate,
        wG = (q) => q.y < -58 && Math.abs(q.z - 93) < 6.5 && Math.abs(q.x - AK.x) < 5,
        nearG = dpPeople(wG) || crwAt(wG),
        g0 = G.o;
    if (nearG || G.keep) G.hold = 2.5;
    else G.hold = Math.max(0, (G.hold || 0) - dt);
    G.o = Math.max(0, Math.min(1, G.o + ((G.hold > 0 ? 1 : -1) * dt) / 2.4));
    if (deep && ((g0 === 0 && G.o > 0) || (g0 === 1 && G.o < 1))) arkSnd('gate', { x: AK.x, y: AK.y1 + 2, z: 93 }, 40);
    const e = G.o * G.o * (3 - 2 * G.o);
    for (const m of G.leaf) {
        m.position.x = m.userData.s * 2.5 * e;
        m.visible = hqz && p.z > 60 && p.z < 140;
    }
    if (ark.sky) {
        ark.sky.visible = deep || (ride && L.moving);
        ark.sky.position.copy(p);
    }
    trnTick(dt);
    cmrTick(dt);
    crwTick(dt);
    if (deep) {
        arkLive(dt);
        arkLogTick(dt);
        if (ark.scr && (ark.scr.at += dt) > 0.14) {
            ark.scr.at = 0;
            arkDraw((ark.scr.n = (ark.scr.n + 1) % 8));
        }
        ark.haloMat && (ark.haloMat.uniforms.k.value = 0.96 + 0.04 * Math.sin(ark.t * 1.9));
        if (ark.holo) ark.holo.rotation.y = ark.t * 0.25;
    }
    if (arkAt(p) && !localIsAdmin) {
        let ad = false;
        for (const id in remotePlayers) {
            const r = remotePlayers[id];
            if (r && r.mesh && isPlayerAdmin(id) && arkAt(r.mesh.position)) ad = true;
        }
        ark.lone = ad && isStaff() ? 0 : (ark.lone || 0) + dt;
        if (ark.lone > (isStaff() ? 6 : 0.5)) {
            ark.lone = 0;
            p.set(20.5, SEC.y, 10);
            state.velocityY = 0;
            lobbyDrinkToast(isStaff() ? '管理者がいなくなったので、2階へ戻りました' : 'ここへは入れません');
        }
    } else ark.lone = 0;
}
