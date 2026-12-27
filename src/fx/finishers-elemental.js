const FIN2 = {
    burnIn: 0.5,
    burnChar: 1.6,
    burnAsh: 0.9,
    ascendRise: 2.4,
    shockStrike: 0.35,
    shockCook: 1.5,
    shockFall: 0.5,
    burstHold: 1.6,
    burstFade: 0.7,
    glitchA: 0.75,
    glitchB: 1.0,
};

function spawnBurnFinisher(x, y, z, yaw, colorHex, byMe, isPreview) {
    const B = finBody(x, y, z, yaw, colorHex);
    finSfxNoise('finBurnWhoosh', 0.9, 2400, 500, 0.7, 0, B.base, 'bandpass');
    finSfxNoise('finBurnCrackle', 2.2, 3200, 900, 0.35, 0.3, B.base, 'highpass');
    const total = FIN2.burnIn + FIN2.burnChar + FIN2.burnAsh;
    let acc = 0;
    const c = {
        mesh: B.holder,
        born: Date.now(),
        expireAt: Date.now() + (total + 1.5) * 1000,
        mode: gameMode,
        preview: !!isPreview,
        step(self, age) {
            const charK = Math.min(1, Math.max(0, (age - 0.2) / FIN2.burnChar));
            finTint(B.mats, 0x120b08, charK, 0xff5a10, (1 - charK) * 0.9 * Math.min(1, age / FIN2.burnIn));
            B.mesh.position.x = Math.sin(age * 38) * 0.025 * (age < FIN2.burnIn + FIN2.burnChar ? 1 : 0);

            acc += (age < FIN2.burnIn + FIN2.burnChar ? 70 : 20) * 0.016;
            const cur = Math.floor(acc);
            acc -= cur;
            for (let i = 0; i < cur; i++) {
                const a = Math.random() * Math.PI * 2,
                    r = 0.3 * Math.random();
                const p = new THREE.Vector3(
                    x + Math.cos(a) * r,
                    y + 0.1 + Math.random() * 1.6 * Math.min(1, 0.5 + age),
                    z + Math.sin(a) * r
                );
                if (age < FIN2.burnIn + FIN2.burnChar && Math.random() < 0.75)
                    fxSpawn(
                        Math.random() < 0.5 ? 'fire' : 'flame',
                        p,
                        new THREE.Vector3(
                            (Math.random() - 0.5) * 0.4,
                            1.4 + Math.random(),
                            (Math.random() - 0.5) * 0.4
                        ),
                        0.5 + Math.random() * 0.3,
                        0.3 + Math.random() * 0.25,
                        Math.random() < 0.5 ? 0xff7a1a : 0xffc233,
                        { fade: 1 }
                    );
                else
                    fxSpawn(
                        'smoke',
                        p,
                        new THREE.Vector3(
                            (Math.random() - 0.5) * 0.4,
                            0.8 + Math.random() * 0.8,
                            (Math.random() - 0.5) * 0.4
                        ),
                        0.9 + Math.random() * 0.6,
                        0.35 + Math.random() * 0.3,
                        charK > 0.6 ? 0x2a2624 : 0x6a615a,
                        { grow: 2.2, drag: 0.8, fade: 0.8 }
                    );
            }
            const ashT = age - FIN2.burnIn - FIN2.burnChar;
            if (ashT > 0) {
                const m = Math.min(1, ashT / FIN2.burnAsh);
                B.holder.scale.set(1 + 0.25 * m, Math.max(0.001, 1 - m), 1 + 0.25 * m);
                if (ashT < 0.1)
                    for (let i = 0; i < 6; i++)
                        fxSpawn(
                            'dust',
                            new THREE.Vector3(x, y + 0.4, z),
                            new THREE.Vector3(
                                (Math.random() - 0.5) * 2,
                                Math.random() * 1.5,
                                (Math.random() - 0.5) * 2
                            ),
                            0.9,
                            0.3,
                            0x4a4540,
                            { gravity: -2, drag: 1.2, fade: 1 }
                        );
                return m >= 1;
            }
            return false;
        },
    };
    corpses.push(c);
    return c;
}

function spawnAscendFinisher(x, y, z, yaw, colorHex, byMe, isPreview) {
    const B = finBody(x, y, z, yaw, colorHex);
    const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 14, 20, 1, true),
        new THREE.MeshBasicMaterial({
            color: 0xfff1b8,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
        })
    );
    pillar.position.y = 7;
    pillar.raycast = () => {};
    B.holder.add(pillar);
    finSfxTone(520, 1560, 1.6, 0.3, 0, B.base, 'sine');
    finSfxTone(780, 2340, 1.4, 0.16, 0.15, B.base, 'triangle');
    const rp = B.base.clone();
    rp.y += 0.06;
    fxSpawn('ring', rp, new THREE.Vector3(), 0.7, 1.0, 0xfff1b8, { grow: 5.5, fade: 0.8 });
    let acc = 0;
    const T = FIN2.ascendRise;
    const c = {
        mesh: B.holder,
        born: Date.now(),
        expireAt: Date.now() + (T + 1.5) * 1000,
        mode: gameMode,
        preview: !!isPreview,
        step(self, age) {
            const t = Math.min(1, age / T),
                e = t * t * (3 - 2 * t);
            B.mesh.position.y = e * 5.5;
            B.mesh.rotation.y = e * 2.4;
            const glow = Math.min(1, age / 0.5);
            finTint(B.mats, 0xfff6d0, 0.55 * glow, 0xffe9a0, 0.8 * glow);
            finSetOpacity(B.mats, 1 - Math.max(0, (t - 0.35) / 0.65));
            pillar.material.opacity = 0.32 * Math.min(1, age / 0.3) * (1 - Math.max(0, (t - 0.7) / 0.3));
            pillar.scale.x = pillar.scale.z = 1 + 0.08 * Math.sin(age * 9);
            acc += 55 * 0.016;
            const cur = Math.floor(acc);
            acc -= cur;
            for (let i = 0; i < cur; i++) {
                const a = Math.random() * Math.PI * 2,
                    r = 0.5 * Math.random();
                fxSpawn(
                    'spark',
                    new THREE.Vector3(x + Math.cos(a) * r, y + e * 5.5 + Math.random() * 1.7, z + Math.sin(a) * r),
                    new THREE.Vector3(0, 1.2 + Math.random() * 1.5, 0),
                    0.8 + Math.random() * 0.6,
                    0.06 + Math.random() * 0.07,
                    Math.random() < 0.5 ? 0xfff1b8 : 0xffffff,
                    { fade: 1 }
                );
            }
            return age >= T;
        },
    };
    corpses.push(c);
    return c;
}

function spawnShockFinisher(x, y, z, yaw, colorHex, byMe, isPreview) {
    const B = finBody(x, y, z, yaw, colorHex);

    const bolt = new THREE.Group();
    const boltMat = new THREE.MeshBasicMaterial({
        color: 0xdff6ff,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
    });
    let px = (Math.random() - 0.5) * 1.2,
        py = 14,
        pz = (Math.random() - 0.5) * 1.2;
    const pts = [[px, py, pz]];
    for (let i = 0; i < 9; i++) {
        py -= 1.5;
        px += (Math.random() - 0.5) * 1.3;
        pz += (Math.random() - 0.5) * 1.3;
        if (i === 8) {
            px *= 0.1;
            pz *= 0.1;
            py = 0.1;
        }
        pts.push([px, py, pz]);
    }
    for (let i = 0; i < pts.length - 1; i++) {
        const a = new THREE.Vector3(...pts[i]),
            b = new THREE.Vector3(...pts[i + 1]);
        const len = a.distanceTo(b);
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.16, len, 0.16), boltMat);
        seg.position.copy(a).add(b).multiplyScalar(0.5);
        seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        seg.raycast = () => {};
        bolt.add(seg);
    }
    B.holder.add(bolt);
    bolt.traverse((o) => {
        if (o.material) o.userData.sharedGfx = false;
    });
    const base = B.base;
    finSfxNoise('finThunder', 1.4, 5200, 300, 1.0, 0, base, 'lowpass');
    finSfxNoise('finZap', 1.0, 8000, 1200, 0.5, 0.05, base, 'highpass');
    finSfxTone(1900, 140, 0.9, 0.2, 0, base, 'sawtooth');
    const dist = player.position.distanceTo(base);
    if (!isPreview && dist < 22) triggerCameraShake(0.5 * (1 - dist / 22) + 0.05);
    const rp = base.clone();
    rp.y += 0.06;
    fxSpawn('ring', rp, new THREE.Vector3(), 0.5, 1.0, 0xbfe9ff, { grow: 8, fade: 0.8 });
    const T = FIN2.shockStrike + FIN2.shockCook + FIN2.shockFall;
    let acc = 0;
    const c = {
        mesh: B.holder,
        born: Date.now(),
        expireAt: Date.now() + (T + 1.5) * 1000,
        mode: gameMode,
        preview: !!isPreview,
        step(self, age) {
            bolt.visible = age < 0.3 && (age < 0.12 || Math.floor(age * 40) % 2 === 0);
            boltMat.opacity = Math.max(0, 1 - age / 0.3);
            if (age < FIN2.shockStrike + 0.35) {
                const flick = Math.floor(age * 36) % 2 === 0;
                finTint(B.mats, flick ? 0xffffff : 0x1c2430, 0.95, flick ? 0xbfe9ff : 0x000000, flick ? 1 : 0);
                B.mesh.position.x = (Math.random() - 0.5) * 0.12;
                B.mesh.position.z = (Math.random() - 0.5) * 0.06;
            } else {
                const k = Math.min(1, (age - 0.7) / 0.5);
                finTint(B.mats, 0x0c0a0a, 0.5 + 0.5 * k);
                B.mesh.position.x = Math.sin(age * 55) * 0.012 * (1 - k);
                B.mesh.position.z = 0;
                acc += 28 * 0.016;
                const cur = Math.floor(acc);
                acc -= cur;
                for (let i = 0; i < cur; i++)
                    fxSpawn(
                        'smoke',
                        new THREE.Vector3(
                            x + (Math.random() - 0.5) * 0.4,
                            y + 0.3 + Math.random() * 1.5,
                            z + (Math.random() - 0.5) * 0.4
                        ),
                        new THREE.Vector3(0, 0.9 + Math.random() * 0.6, 0),
                        1 + Math.random() * 0.6,
                        0.3 + Math.random() * 0.2,
                        0x35312e,
                        { grow: 2, drag: 0.6, fade: 0.7 }
                    );
                if (Math.random() < 0.15)
                    fxSpawn(
                        'spark',
                        new THREE.Vector3(
                            x + (Math.random() - 0.5) * 0.5,
                            y + 0.2 + Math.random() * 1.6,
                            z + (Math.random() - 0.5) * 0.5
                        ),
                        new THREE.Vector3((Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2),
                        0.3,
                        0.05,
                        0xbfe9ff,
                        { gravity: -6, fade: 1 }
                    );
            }
            const fallT = age - FIN2.shockStrike - FIN2.shockCook;
            if (fallT > 0) {
                const m = Math.min(1, fallT / FIN2.shockFall);
                B.mesh.rotation.x = m * m * 1.5;
                B.mesh.position.y = -m * 0.35;
                return m >= 1;
            }
            return false;
        },
    };
    corpses.push(c);
    return c;
}

function spawnBurstFinisher(x, y, z, yaw, colorHex, byMe, isPreview) {
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    scene.add(holder);
    const base = new THREE.Vector3(x, y, z);
    finSfxNoise('finBurstBoom', 0.8, 1500, 120, 1.0, 0, base, 'lowpass');
    finSfxNoise('finBurstSplat', 0.5, 3000, 600, 0.5, 0.04, base, 'bandpass');
    const dist = player.position.distanceTo(base);
    if (!isPreview && dist < 16) triggerCameraShake(0.4 * (1 - dist / 16) + 0.05);
    const rp = base.clone();
    rp.y += 0.06;
    fxSpawn('ring', rp, new THREE.Vector3(), 0.45, 1.0, 0xffb27a, { grow: 7, fade: 0.8 });
    const cc = base.clone();
    cc.y += 1.0;
    for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2,
            sp = 2 + Math.random() * 4;
        fxSpawn(
            'spark',
            cc,
            new THREE.Vector3(Math.cos(a) * sp, 1 + Math.random() * 3, Math.sin(a) * sp),
            0.5 + Math.random() * 0.4,
            0.08 + Math.random() * 0.06,
            i % 2 ? 0xffd27a : 0xff6a3a,
            { gravity: -8, drag: 1.2, fade: 1 }
        );
    }
    for (let i = 0; i < 6; i++)
        fxSpawn(
            'smoke',
            cc,
            new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2),
            0.9,
            0.5,
            0x555049,
            { grow: 2.5, drag: 1, fade: 0.8 }
        );
    const col = new THREE.Color(colorHex || 0xff7a66);
    const dark = col.clone().multiplyScalar(0.55);
    const chunks = [];
    const shapes = [
        [0.34, 0.34, 0.34],
        [0.5, 0.22, 0.28],
        [0.22, 0.5, 0.24],
        [0.4, 0.4, 0.3],
        [0.18, 0.46, 0.18],
    ];
    for (let i = 0; i < 16; i++) {
        const sz = shapes[i % shapes.length];
        const m = new THREE.Mesh(
            new THREE.BoxGeometry(sz[0], sz[1], sz[2]),
            new THREE.MeshStandardMaterial({
                color: i % 4 === 0 ? 0xf2d8c0 : i % 3 === 0 ? dark : col,
                roughness: 0.7,
                metalness: 0.0,
            })
        );
        m.raycast = () => {};
        const a = Math.random() * Math.PI * 2,
            sp = 3 + Math.random() * 5;
        m.position.set((Math.random() - 0.5) * 0.4, 0.4 + Math.random() * 1.2, (Math.random() - 0.5) * 0.4);
        holder.add(m);
        chunks.push({
            m,
            v: new THREE.Vector3(Math.cos(a) * sp, 3 + Math.random() * 4, Math.sin(a) * sp),
            w: new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
            h: Math.min(sz[0], sz[1], sz[2]) * 0.5,
        });
    }
    let last = 0;
    const T = FIN2.burstHold + FIN2.burstFade;
    const c = {
        mesh: holder,
        born: Date.now(),
        expireAt: Date.now() + (T + 1.5) * 1000,
        mode: gameMode,
        preview: !!isPreview,
        step(self, age) {
            const dt = Math.min(0.05, Math.max(0, age - last));
            last = age;
            for (const k of chunks) {
                k.v.y -= 22 * dt;
                k.m.position.addScaledVector(k.v, dt);
                k.m.rotation.x += k.w.x * dt;
                k.m.rotation.y += k.w.y * dt;
                k.m.rotation.z += k.w.z * dt;
                if (k.m.position.y < k.h) {
                    k.m.position.y = k.h;
                    k.v.y = Math.abs(k.v.y) * 0.32;
                    k.v.x *= 0.7;
                    k.v.z *= 0.7;
                    k.w.multiplyScalar(0.6);
                    if (k.v.y < 0.6) k.v.y = 0;
                }
                if (age > FIN2.burstHold)
                    k.m.scale.setScalar(Math.max(0.001, 1 - (age - FIN2.burstHold) / FIN2.burstFade));
            }
            return age >= T;
        },
    };
    corpses.push(c);
    return c;
}

function spawnGlitchFinisher(x, y, z, yaw, colorHex, byMe, isPreview) {
    const B = finBody(x, y, z, yaw, colorHex);
    const base = B.base;
    finSfxNoise('finGlitchA', 0.5, 9000, 2500, 0.45, 0, base, 'highpass');
    finSfxTone(220, 1760, 0.12, 0.2, 0.05, base, 'square');
    finSfxTone(1760, 110, 0.18, 0.2, 0.3, base, 'square');
    finSfxNoise('finGlitchB', 0.7, 6000, 800, 0.5, 0.75, base, 'bandpass');

    const bars = [];
    for (let i = 0; i < 3; i++) {
        const bar = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, 0.05, 0.9),
            new THREE.MeshBasicMaterial({
                color: i === 1 ? 0xff3df2 : 0x38f0ff,
                transparent: true,
                opacity: 0.85,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                fog: false,
            })
        );
        bar.raycast = () => {};
        B.holder.add(bar);
        bars.push(bar);
    }

    const cubeGeo = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const cubes = [];
    const palette = [0x38f0ff, 0xff3df2, 0xffffff, 0x7a5cff];
    for (let i = 0; i < 70; i++) {
        const m = new THREE.Mesh(cubeGeo, new THREE.MeshBasicMaterial({ color: palette[i % 4], fog: false }));
        m.raycast = () => {};
        const head = i < 12;
        m.position.set(
            head ? (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 0.6,
            head ? 1.55 + Math.random() * 0.4 : 0.1 + Math.random() * 1.4,
            head ? (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 0.35
        );
        m.visible = false;
        B.holder.add(m);
        cubes.push({
            m,
            v: new THREE.Vector3((Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 2.2, (Math.random() - 0.5) * 1.6),
            p0: m.position.clone(),
        });
    }
    cubeGeo.userData = {};
    const T = FIN2.glitchA + FIN2.glitchB;
    let split = false,
        last = 0;
    const c = {
        mesh: B.holder,
        born: Date.now(),
        expireAt: Date.now() + (T + 1.5) * 1000,
        mode: gameMode,
        preview: !!isPreview,
        step(self, age) {
            const dt = Math.min(0.05, Math.max(0, age - last));
            last = age;
            if (age < FIN2.glitchA) {
                const step = Math.floor(age * 20);
                const r1 = Math.sin(step * 12.9898) * 43758.5453,
                    r = r1 - Math.floor(r1);
                B.mesh.position.x = (r - 0.5) * 0.16 * Math.min(1, age * 3);
                B.mesh.scale.set(1 + (r > 0.7 ? 0.25 : 0), 1, 1);
                finTint(
                    B.mats,
                    step % 3 === 0 ? 0x38f0ff : step % 3 === 1 ? 0xff3df2 : 0xffffff,
                    0.45 + 0.4 * r,
                    0x38f0ff,
                    0.5
                );
                bars.forEach((bar, i) => {
                    bar.visible = true;
                    bar.position.y = ((age * (1.6 + i * 0.5) + i * 0.4) % 1) * 1.9;
                });
                B.mesh.visible = r > 0.12 || age < 0.2;
            } else {
                if (!split) {
                    split = true;
                    B.mesh.visible = false;
                    bars.forEach((bar) => {
                        bar.visible = false;
                    });
                    for (const k of cubes) k.m.visible = true;
                    const rp = base.clone();
                    rp.y += 0.06;
                    fxSpawn('ring', rp, new THREE.Vector3(), 0.5, 1.0, 0x38f0ff, { grow: 6, fade: 0.8 });
                }
                const m = (age - FIN2.glitchA) / FIN2.glitchB;
                for (const k of cubes) {
                    k.m.position.addScaledVector(k.v, dt);
                    k.v.y += 0.5 * dt;
                    k.m.scale.setScalar(Math.max(0.001, 1 - m * m));
                    k.m.rotation.x += dt * 4;
                    k.m.rotation.y += dt * 5;
                    k.m.visible = Math.random() > m * 0.35;
                }
            }
            return age >= T;
        },
    };
    corpses.push(c);
    return c;
}

FIN2.droneEnd = 6.0;
