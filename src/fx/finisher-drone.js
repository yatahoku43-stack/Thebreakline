function buildDroneModel() {
    const g = new THREE.Group();
    const navy = new THREE.MeshBasicMaterial({ color: 0x23356e, fog: false }),
        light = new THREE.MeshBasicMaterial({ color: 0xcfe6ff, fog: false }),
        dark = new THREE.MeshBasicMaterial({ color: 0x141a33, fog: false });
    const glow = new THREE.MeshBasicMaterial({
        color: 0x9be8ff,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.26, 0.9), navy);
    body.raycast = () => {};
    g.add(body);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.55), light);
    top.position.y = 0.17;
    top.raycast = () => {};
    g.add(top);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), dark);
    bot.position.y = -0.17;
    bot.raycast = () => {};
    g.add(bot);
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14), glow);
    eye.position.y = -0.24;
    eye.raycast = () => {};
    g.add(eye);
    const rotors = [];
    for (const [sx, sz] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
    ]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.7), navy);
        arm.position.set(sx * 0.5, 0.02, sz * 0.5);
        arm.rotation.y = (sx * sz * Math.PI) / 4;
        arm.scale.z = 0.9;
        arm.raycast = () => {};
        g.add(arm);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8), dark);
        hub.position.set(sx * 0.78, 0.1, sz * 0.78);
        hub.raycast = () => {};
        g.add(hub);
        const rot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.42, 0.02, 20),
            new THREE.MeshBasicMaterial({
                color: 0xbfe9ff,
                transparent: true,
                opacity: 0.32,
                depthWrite: false,
                fog: false,
            })
        );
        rot.position.set(sx * 0.78, 0.19, sz * 0.78);
        rot.raycast = () => {};
        g.add(rot);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.012, 0.07), light);
        blade.position.set(sx * 0.78, 0.2, sz * 0.78);
        blade.raycast = () => {};
        g.add(blade);
        rotors.push(blade);
    }
    g.scale.setScalar(1.35);
    g.userData.rotors = rotors;
    return g;
}

function buildDropItem(kind) {
    const g = new THREE.Group();
    const mk = (w, h, d, col, x, y, z) => {
        const m = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            new THREE.MeshBasicMaterial({ color: col, fog: false })
        );
        m.position.set(x, y, z);
        m.raycast = () => {};
        g.add(m);
        return m;
    };
    if (kind === 0) {
        mk(0.8, 0.1, 0.13, 0x2f4a2a, 0, 0, 0);
        mk(0.5, 0.045, 0.045, 0x1a1a1a, 0.62, 0.01, 0);
        mk(0.22, 0.12, 0.1, 0x3a3a3a, -0.46, -0.01, 0);
        const mag = mk(0.1, 0.24, 0.09, 0x1d1d1d, 0.05, -0.17, 0);
        mag.rotation.z = 0.2;
        mk(0.09, 0.2, 0.1, 0x2a2a2a, -0.2, -0.13, 0);
    } else if (kind === 1) {
        const b = new THREE.Mesh(
            new THREE.CylinderGeometry(0.15, 0.17, 0.3, 12),
            new THREE.MeshBasicMaterial({ color: 0x59d8ff, transparent: true, opacity: 0.85, fog: false })
        );
        b.raycast = () => {};
        g.add(b);
        const cap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.1, 0.1, 0.07, 10),
            new THREE.MeshBasicMaterial({ color: 0x4a5560, fog: false })
        );
        cap.position.y = 0.18;
        cap.raycast = () => {};
        g.add(cap);
    } else if (kind === 2) {
        mk(0.46, 0.1, 0.2, 0xb0b8c0, 0, 0, 0);
        mk(0.46, 0.04, 0.2, 0xd8dee4, 0, 0.07, 0);
    } else if (kind === 3) {
        mk(0.4, 0.13, 0.2, 0x9a5f42, 0, 0, 0);
        mk(0.4, 0.03, 0.2, 0xc58a66, 0, 0.08, 0);
    } else if (kind === 4) {
        mk(0.5, 0.09, 0.12, 0x2a2f38, 0, 0, 0);
        mk(0.28, 0.05, 0.05, 0x14161a, 0.35, 0.01, 0);
        mk(0.09, 0.22, 0.09, 0x1a1a1a, -0.05, -0.15, 0);
        mk(0.1, 0.16, 0.1, 0x2a2a2a, 0.12, -0.12, 0);
    } else {
        mk(0.34, 0.1, 0.2, 0xe0b040, 0, 0, 0);
        mk(0.3, 0.1, 0.18, 0xf3cc58, 0.03, 0.1, 0);
    }
    return g;
}

function spawnDroneFinisher(x, y, z, yaw, colorHex, byMe, isPreview) {
    const B = finBody(x, y, z, yaw, colorHex);
    const base = B.base,
        H = B.holder,
        END = FIN2.droneEnd;
    const CZ = -0.9;
    finSfxTone(170, 230, 3.2, 0.14, 0.25, base, 'sawtooth');
    finSfxNoise('finDroneBuzz', 3.2, 2400, 1800, 0.12, 0.25, base, 'bandpass');
    finSfxTone(420, 1500, 1.7, 0.2, 1.1, base, 'sine');
    finSfxTone(900, 300, 0.25, 0.14, 0, base, 'square');
    finSfxNoise('finDroneWh', 1.0, 700, 6000, 0.3, 3.5, base, 'bandpass');

    const drone = buildDroneModel();
    drone.position.set(4.2, 11, -4.5);
    H.add(drone);

    const beamCore = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 1, 14, 1, true),
        new THREE.MeshBasicMaterial({
            color: 0xe8fcff,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
        })
    );
    const beamOut = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 1, 18, 1, true),
        new THREE.MeshBasicMaterial({
            color: 0x59d8ff,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
        })
    );
    beamCore.raycast = () => {};
    beamOut.raycast = () => {};
    H.add(beamCore);
    H.add(beamOut);

    const rings = [];
    for (let i = 0; i < 3; i++) {
        const r = new THREE.Mesh(
            new THREE.TorusGeometry(1, 0.03, 6, 36),
            new THREE.MeshBasicMaterial({
                color: 0xcff6ff,
                transparent: true,
                opacity: 0,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                fog: false,
            })
        );
        r.rotation.x = Math.PI / 2;
        r.raycast = () => {};
        H.add(r);
        rings.push(r);
    }

    const cubeGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1),
        cubeMat = new THREE.MeshBasicMaterial({
            color: 0x7ae6ff,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
        });
    const cubes = [];
    for (let i = 0; i < 46; i++) {
        const m = new THREE.Mesh(cubeGeo, cubeMat);
        m.raycast = () => {};
        m.visible = false;
        H.add(m);
        cubes.push({
            m,
            t0: 1.15 + Math.random() * 1.6,
            dur: 0.7 + Math.random() * 0.5,
            p: new THREE.Vector3(
                (Math.random() - 0.5) * 0.5,
                0.1 + Math.random() * 0.3,
                CZ + (Math.random() - 0.5) * 1.6
            ),
            w: Math.random() * 6,
        });
    }

    const scan = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.03, 2.1),
        new THREE.MeshBasicMaterial({
            color: 0xbff6ff,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
        })
    );
    scan.position.z = CZ;
    scan.raycast = () => {};
    H.add(scan);

    const items = [];
    for (let i = 0; i < 6; i++) {
        const g = buildDropItem(i);
        const a = (i / 6) * Math.PI * 2 + 0.5 + Math.random() * 0.5,
            sp = 1.3 + Math.random() * 1.1;
        g.position.set(0, 0.9, CZ * 0.4);
        g.visible = false;
        H.add(g);
        const disc = new THREE.Mesh(
            new THREE.CircleGeometry(0.42, 20),
            new THREE.MeshBasicMaterial({
                color: 0x59d8ff,
                transparent: true,
                opacity: 0.3,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                fog: false,
            })
        );
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.03;
        disc.visible = false;
        disc.raycast = () => {};
        H.add(disc);
        items.push({
            g,
            disc,
            vx: Math.cos(a) * sp,
            vz: Math.sin(a) * sp,
            vy: 3.2 + Math.random() * 1.6,
            t0: 0.12 + i * 0.07,
            rest: false,
            bounced: false,
            ph: Math.random() * 6,
            spin: 0.9 + Math.random() * 0.8,
            started: false,
        });
    }
    let last = 0,
        dingDone = 0;
    const ease = (t) => t * t * (3 - 2 * t);
    const c = {
        mesh: H,
        born: Date.now(),
        expireAt: Date.now() + (END + 0.6) * 1000,
        mode: gameMode,
        preview: !!isPreview,
        step(self, age) {
            const dt = Math.min(0.05, Math.max(0, age - last));
            last = age;

            const holo = Math.min(1, age / 0.25);
            const fall = ease(Math.min(1, age / 0.9));
            const ab = ease(Math.max(0, Math.min(1, (age - 1.3) / 1.9)));
            B.mesh.rotation.x = (-Math.PI / 2) * fall;
            const s = Math.max(0.001, 1 - 0.88 * ab);
            B.mesh.scale.set(s, s * (1 + 0.5 * ab), s);
            B.mesh.position.set(0, 0.2 * fall + ab * 4.2, CZ + 0.9 * s);
            const flick = 0.78 + 0.22 * Math.sin(age * 38) * (age > 0.2 ? 1 : 0);
            finTint(B.mats, 0x46e0ff, 0.82 * holo, 0x1ab8ff, 0.9 * holo);
            finSetOpacity(B.mats, (0.28 + 0.5 * flick) * (1 - ab));
            B.mesh.visible = ab < 0.995;
            scan.visible = age < 3.3;
            scan.position.y = 0.2 + ((age * 1.3) % 1) * 0.5;
            scan.material.opacity = 0.5 * flick * (1 - ab);

            const arrive = ease(Math.min(1, Math.max(0, (age - 0.25) / 1.0)));
            const leave = Math.max(0, (age - 3.5) / 1.1);
            let dx = 4.2 * (1 - arrive),
                dy = 11 - 4.8 * arrive,
                dz = -4.5 + (CZ + 4.5) * arrive;
            if (leave > 0) {
                const e = leave * leave;
                dx += -3 * e;
                dy += 16 * e;
                dz += 4 * e;
            }
            const hover = age > 1.25 && leave === 0 ? Math.sin(age * 3.1) * 0.07 : 0;
            drone.position.set(dx, dy + hover, dz);
            drone.rotation.z = (1 - arrive) * -0.35 + Math.sin(age * 2.2) * 0.04 + leave * 0.5;
            drone.rotation.x = (1 - arrive) * 0.25 - leave * 0.5;
            drone.rotation.y = age * 0.5;
            drone.scale.setScalar(1.35 * (1 - Math.min(0.7, leave * leave * 0.7)));
            for (const r of drone.userData.rotors) r.rotation.y += dt * 60;

            const bOn =
                Math.min(1, Math.max(0, (age - 1.2) / 0.25)) * (1 - Math.min(1, Math.max(0, (age - 3.3) / 0.3)));
            const bh = Math.max(0.1, dy + hover - 0.35);
            for (const [m, rr, op] of [
                [beamCore, 0.09, 0.9],
                [beamOut, 0.3 + Math.sin(age * 14) * 0.02, 0.38],
            ]) {
                m.visible = bOn > 0.01;
                m.material.opacity = op * bOn;
                m.scale.set(rr, bh, rr);
                m.position.set(dx, 0.35 + bh / 2, dz);
            }

            rings.forEach((r, i) => {
                const ph = (age * 0.8 + i / 3) % 1;
                r.visible = bOn > 0.01;
                r.position.set(CZ * 0 + dx, 0.2 + ph * 3.6, dz);
                const rad = 1.35 - ph * 0.8;
                r.scale.set(rad, rad, rad);
                r.material.opacity = bOn * 0.85 * Math.sin(Math.PI * Math.min(1, ph * 1.05));
            });

            for (const k of cubes) {
                const u = (age - k.t0) / k.dur;
                if (u < 0 || u > 1 || bOn < 0.01) {
                    k.m.visible = false;
                    continue;
                }
                const e = u * u;
                k.m.visible = true;
                k.m.position.set(
                    k.p.x + (dx - k.p.x) * e + Math.sin(k.w + age * 6) * 0.1 * (1 - e),
                    k.p.y + (dy - 0.3 - k.p.y) * e,
                    k.p.z + (dz - k.p.z) * e
                );
                k.m.scale.setScalar(1 - 0.6 * u);
                k.m.rotation.x += dt * 5;
                k.m.rotation.y += dt * 4;
            }

            const fadeOut = Math.min(1, Math.max(0, (END - 0.7 - age) / 0.7));
            for (const it of items) {
                if (age < it.t0) continue;
                if (!it.started) {
                    it.started = true;
                    it.g.visible = true;
                    finSfxTone(1300 + Math.random() * 500, 2100, 0.14, 0.07, 0.02, base, 'sine');
                }
                if (!it.rest) {
                    it.vy -= 12 * dt;
                    it.g.position.x += it.vx * dt;
                    it.g.position.z += it.vz * dt;
                    it.g.position.y += it.vy * dt;
                    it.g.rotation.x += dt * 5;
                    it.g.rotation.z += dt * 4;
                    if (it.g.position.y <= 0.12 && it.vy < 0) {
                        if (!it.bounced) {
                            it.bounced = true;
                            it.vy = -it.vy * 0.38;
                            it.vx *= 0.6;
                            it.vz *= 0.6;
                            it.g.position.y = 0.12;
                        } else {
                            it.rest = true;
                            it.g.position.y = 0.12;
                            it.g.rotation.x = 0;
                            it.g.rotation.z = 0;
                            it.disc.visible = true;
                        }
                    }
                } else {
                    it.g.rotation.y += dt * it.spin;
                    it.g.position.y = 0.3 + 0.07 * Math.sin(age * 2.4 + it.ph);
                }
                it.disc.position.x = it.g.position.x;
                it.disc.position.z = it.g.position.z;
                it.disc.material.opacity = 0.3 * fadeOut * (0.8 + 0.2 * Math.sin(age * 5 + it.ph));
                it.g.scale.setScalar(Math.max(0.01, 1.6 * (0.5 + 0.5 * fadeOut)));
                it.g.visible = fadeOut > 0.02;
            }
            return age >= END;
        },
    };
    corpses.push(c);
    return c;
}

const RAGDOLL = { T: 5.6, fadeSec: 0.9, gravity: 22, speed: 12, up: 4.2, iters: 7, damp: 0.996 };
function spawnRagdollFinisher(x, y, z, yaw, colorHex, byMe, isPreview, dir, opts) {
    opts = opts || {};
    const launchDelay = opts.delay || 0,
        launchSpeed = opts.speed || RAGDOLL.speed,
        launchUp = opts.up || RAGDOLL.up;
    let d = new THREE.Vector3(dir ? dir.x : -Math.sin(yaw), 0, dir ? dir.z : -Math.cos(yaw));
    if (d.lengthSq() < 1e-6) d.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    d.normalize();
    const cy = Math.cos(yaw),
        sy = Math.sin(yaw);
    const W = (lx, ly, lz) => new THREE.Vector3(x + lx * cy + lz * sy, y + ly, z - lx * sy + lz * cy);

    const rest = [
        [0, BODY.headY, 0],
        [0, 1.02, 0],
        [0, 0.56, 0],
        [0.3, 0.94, 0],
        [-0.3, 0.94, 0],
        [0.33, 0.66, 0],
        [-0.33, 0.66, 0],
        [0.33, 0.4, 0],
        [-0.33, 0.4, 0],
        [0.16, 0.56, 0],
        [-0.16, 0.56, 0],
        [0.16, 0.29, 0],
        [-0.16, 0.29, 0],
        [0.16, 0.05, 0.04],
        [-0.16, 0.05, 0.04],
    ];
    const radius = [BODY.headR, 0.1, 0.1, 0.07, 0.07, 0.06, 0.06, 0.08, 0.08, 0.08, 0.08, 0.07, 0.07, 0.09, 0.09];
    const mult = [1.3, 1.15, 0.95, 1.05, 1.05, 0.9, 0.9, 0.75, 0.75, 0.8, 0.8, 0.65, 0.65, 0.55, 0.55];
    const dt = 1 / 60;
    const P = rest.map((r, i) => {
        const p = W(r[0], r[1], r[2]);
        return { p, o: p.clone(), r: radius[i] };
    });

    // 発射(delay秒後。トラックの時は当たった瞬間)
    let launched = false;
    const launch = () => {
        launched = true;
        P.forEach((q, i) => {
            const j = 0.9 + Math.random() * 0.2;
            const v = d.clone().multiplyScalar(launchSpeed * mult[i] * j * dt);
            v.y = launchUp * (0.6 + 0.4 * mult[i]) * dt;
            v.x += (Math.random() - 0.5) * 0.02;
            v.z += (Math.random() - 0.5) * 0.02;
            q.o.copy(q.p).sub(v);
        });
        if (opts.onLaunch) opts.onLaunch(P[2].p);
    };
    if (!launchDelay) launch();
    const link = [
        [0, 1, 1],
        [1, 2, 1],
        [1, 3, 1],
        [1, 4, 1],
        [3, 4, 1],
        [3, 5, 1],
        [5, 7, 1],
        [4, 6, 1],
        [6, 8, 1],
        [2, 9, 1],
        [2, 10, 1],
        [9, 10, 1],
        [9, 11, 1],
        [11, 13, 1],
        [10, 12, 1],
        [12, 14, 1],
        [2, 3, 0.8],
        [2, 4, 0.8],
        [1, 9, 0.8],
        [1, 10, 0.8],
        [0, 3, 0.35],
        [0, 4, 0.35],
    ];
    const C = link.map(([a, b, k]) => ({ a, b, k, len: P[a].p.distanceTo(P[b].p) }));
    const holder = new THREE.Group();
    scene.add(holder);
    const mats = [];
    const mk = (col) => {
        const m = new THREE.MeshStandardMaterial({
            color: col,
            roughness: 0.5,
            metalness: 0.05,
            transparent: true,
            opacity: 1,
        });
        mats.push(m);
        return m;
    };
    const skin = mk(colorHex || 0xf0f0f0),
        dark = mk(0x2a2d36);
    const add = (geo, mat) => {
        const m = new THREE.Mesh(geo, mat);
        m.raycast = () => {};
        m.castShadow = false;
        holder.add(m);
        return m;
    };
    const head = add(new THREE.SphereGeometry(BODY.headR, 16, 12), skin);
    const visor = add(new THREE.BoxGeometry(0.4, 0.13, 0.16), dark);
    const torso = add(new THREE.BoxGeometry(1, 1, 1), skin);
    torso.matrixAutoUpdate = false;
    const bones = [
        [1, 2, 0.1, dark],
        [3, 5, 0.062, skin],
        [5, 7, 0.05, skin],
        [4, 6, 0.062, skin],
        [6, 8, 0.05, skin],
        [9, 11, 0.075, skin],
        [11, 13, 0.062, skin],
        [10, 12, 0.075, skin],
        [12, 14, 0.062, skin],
        [2, 9, 0.08, skin],
        [2, 10, 0.08, skin],
        [1, 3, 0.07, skin],
        [1, 4, 0.07, skin],
    ].map(([a, b, r, m]) => ({ a, b, mesh: add(new THREE.CylinderGeometry(r, r * 0.9, 1, 7), m) }));
    const balls = [7, 8, 13, 14].map((i) => ({
        i,
        mesh: add(new THREE.SphereGeometry(i < 9 ? 0.08 : 0.095, 8, 6), skin),
    }));
    const base = P[2].p.clone();
    finSfxNoise('finRagWhoosh', 0.5, 1800, 300, 0.4, 0, base, 'bandpass');
    finSfxTone(150, 45, 0.3, 0.5, 0.02, base, 'sine');
    const _y = new THREE.Vector3(0, 1, 0),
        _a = new THREE.Vector3(),
        _b = new THREE.Vector3(),
        _c = new THREE.Vector3(),
        _X = new THREE.Vector3(),
        _Y = new THREE.Vector3(),
        _Z = new THREE.Vector3(),
        _v = new THREE.Vector3();
    let simT = launchDelay,
        lastThud = -1,
        sub = 0;
    const ex = opts.build ? opts.build(holder, d, x, y, z) : null;
    const solve = () => {
        for (const q of P) {
            _v.copy(q.p).sub(q.o).multiplyScalar(RAGDOLL.damp);
            q.o.copy(q.p);
            q.p.add(_v);
            q.p.y -= RAGDOLL.gravity * dt * dt;
        }

        for (let it = 0; it < RAGDOLL.iters; it++) {
            for (const c of C) {
                const A = P[c.a].p,
                    B = P[c.b].p;
                _v.copy(B).sub(A);
                const L = _v.length() || 1e-6;
                const k = ((L - c.len) / L) * 0.5 * c.k;
                A.addScaledVector(_v, k);
                B.addScaledVector(_v, -k);
            }
        }

        let touched = 0,
            maxFall = 0;
        for (const q of P) {
            const gy = groundHeightAt(q.p.x, q.p.z, q.p.y);
            const minY = gy + q.r;
            if (q.p.y < minY) {
                const before = q.p.y,
                    vy = before - q.o.y;
                q.p.y = minY;
                q.o.y = minY + vy * 0.22;
                q.o.x = q.p.x - (q.p.x - q.o.x) * 0.9;
                q.o.z = q.p.z - (q.p.z - q.o.z) * 0.9;
                touched++;
                if (-vy > maxFall) maxFall = -vy;
            }
        }
        return maxFall / dt;
    };
    const wallCheck = () => {
        const q = P[2];
        _v.copy(q.p).sub(q.o);
        _v.y = 0;
        const sp = _v.length() / dt;
        if (sp < 2.5) return;
        _a.copy(_v).normalize();
        _b.set(q.p.x, Math.max(q.p.y, groundHeightAt(q.p.x, q.p.z, q.p.y) + 0.5), q.p.z);
        raycaster.set(_b, _a);
        raycaster.far = sp * dt * 2 + 0.55;
        const hits = raycaster.intersectObjects(collidableMeshes, false);
        raycaster.far = Infinity;
        if (!hits.length || !hits[0].face) return;
        _c.copy(hits[0].face.normal).transformDirection(hits[0].object.matrixWorld);
        _c.y = 0;
        if (_c.lengthSq() < 0.01) return;
        _c.normalize();
        if (_c.dot(_a) > 0) _c.negate();
        const push = Math.max(0, 0.5 - hits[0].distance);
        for (const p of P) {
            _v.copy(p.p).sub(p.o);
            const vn = _v.dot(_c);
            if (vn < 0) _v.addScaledVector(_c, -1.35 * vn);
            p.p.addScaledVector(_c, push);
            p.o.copy(p.p).sub(_v);
        }
        finSfxTone(110, 55, 0.18, 0.28, 0, q.p, 'sine');
    };
    const draw = (fade) => {
        for (const m of mats) m.opacity = fade;
        head.position.copy(P[0].p);

        _Y.copy(P[0].p).sub(P[1].p).normalize();
        _X.copy(P[3].p).sub(P[4].p);
        _X.addScaledVector(_Y, -_X.dot(_Y)).normalize();
        _Z.crossVectors(_X, _Y);
        head.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(_X, _Y, _Z));
        visor.quaternion.copy(head.quaternion);
        visor.position.copy(P[0].p).addScaledVector(_Z, 0.24).addScaledVector(_Y, 0.03);

        _a.copy(P[1].p).sub(P[2].p);
        const tl = _a.length();
        _Y.copy(_a).normalize();
        _X.copy(P[3].p).sub(P[4].p);
        _X.addScaledVector(_Y, -_X.dot(_Y)).normalize();
        _Z.crossVectors(_X, _Y);
        _b.copy(P[2].p).lerp(P[1].p, 0.45);
        torso.matrix
            .makeBasis(
                _X.multiplyScalar(BODY.tw),
                _Y.multiplyScalar(Math.max(0.3, tl * 0.82)),
                _Z.multiplyScalar(BODY.td)
            )
            .setPosition(_b);
        torso.matrixWorldNeedsUpdate = true;
        for (const bn of bones) {
            const A = P[bn.a].p,
                B = P[bn.b].p;
            _a.copy(B).sub(A);
            const L = _a.length();
            bn.mesh.position.copy(A).addScaledVector(_a, 0.5);
            bn.mesh.quaternion.setFromUnitVectors(_y, _a.multiplyScalar(1 / (L || 1)));
            bn.mesh.scale.set(1, Math.max(0.01, L), 1);
        }
        for (const bl of balls) bl.mesh.position.copy(P[bl.i].p);
    };
    draw(1);
    const c = {
        mesh: holder,
        born: Date.now(),
        expireAt: Date.now() + (RAGDOLL.T + launchDelay + 0.8) * 1000,
        mode: gameMode,
        preview: !!isPreview,
        step(self, age) {
            if (!launched && age >= launchDelay) launch();
            if (ex) ex.update(age);
            if (!launched) {
                draw(1);
                return false;
            }
            let n = 0;
            while (simT < age && n++ < 6) {
                simT += dt;
                sub++;
                const hit = solve();
                if (sub % 2 === 0) wallCheck();
                if (hit > 5 && simT - lastThud > 0.22) {
                    lastThud = simT;
                    finSfxTone(90 + Math.random() * 40, 40, 0.16, Math.min(0.5, hit / 30), 0, P[2].p, 'sine');
                }
            }
            const fade = Math.max(0, Math.min(1, (RAGDOLL.T + launchDelay - age) / RAGDOLL.fadeSec));
            draw(fade);
            return age >= RAGDOLL.T + launchDelay;
        },
    };
    corpses.push(c);
    return c;
}
