const fireZones = [];

let _softGlowTex = null;
function getSoftGlowTexture() {
    if (_softGlowTex) return _softGlowTex;
    const size = 128,
        c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d'),
        m = size / 2;
    fillAdditiveCanvasBlack(ctx, size, size);
    const rg = ctx.createRadialGradient(m, m, 0, m, m, m);
    rg.addColorStop(0, 'rgba(255,255,255,0.9)');
    rg.addColorStop(0.3, 'rgba(255,255,255,0.45)');
    rg.addColorStop(0.65, 'rgba(255,255,255,0.12)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, size, size);
    _softGlowTex = new THREE.CanvasTexture(c);
    return _softGlowTex;
}

function makeSoftGlowSprite(color, size) {
    const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: getSoftGlowTexture(),
            color,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
            fog: false,
        })
    );
    sp.scale.setScalar(size);
    sp.renderOrder = 3;
    return sp;
}

function spawnSoftGlowFlash(pos, color, size, durationMs) {
    const sp = makeSoftGlowSprite(color, size);
    sp.position.copy(pos);
    scene.add(sp);
    flareFlashes.push({ sprite: sp, life: durationMs / 1000, maxLife: durationMs / 1000, size });
}

function spawnFireZone(pos, ownerId, isLocalOwner) {
    const glow = makeSoftGlowSprite(0xff7a1a, 4.4);
    glow.position.copy(pos).add(new THREE.Vector3(0, 0.8, 0));
    scene.add(glow);
    const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(MOLOTOV.radius * 2.8, MOLOTOV.radius * 2.8),
        new THREE.MeshBasicMaterial({
            map: getFlarePoolTexture(),
            color: 0xff7a1a,
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
            fog: false,
        })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.copy(pos);
    pool.position.y = Math.max(0.05, pos.y - PROJ_RADIUS + 0.05);
    pool.renderOrder = 2;
    scene.add(pool);
    const light = { glow, pool };

    const scorch = new THREE.Mesh(
        new THREE.CircleGeometry(MOLOTOV.radius * 0.95, 28),
        new THREE.MeshBasicMaterial({ color: 0x1a0d05, transparent: true, opacity: 0.55, depthWrite: false })
    );
    scorch.rotation.x = -Math.PI / 2;
    scorch.position.copy(pos);
    scorch.position.y = Math.max(0.03, pos.y - PROJ_RADIUS + 0.03);
    scene.add(scorch);
    fireZones.push({
        pos: pos.clone(),
        radius: MOLOTOV.radius,
        life: MOLOTOV.fireDuration,
        tickLeft: 0.15,
        ownerId,
        isLocalOwner,
        light,
        scorch,
        mode: gameMode,
        spawnAcc: 0,
    });
}

function updateFireZones(delta) {
    for (let i = fireZones.length - 1; i >= 0; i--) {
        const z = fireZones[i];
        if (z.mode !== gameMode) {
            removeFireZone(i);
            continue;
        }
        z.life -= delta;
        if (z.life <= 0) {
            removeFireZone(i);
            continue;
        }
        const k = z.life / MOLOTOV.fireDuration;

        z.spawnAcc += delta * (38 * Math.min(1, 0.35 + k));
        while (z.spawnAcc >= 1) {
            z.spawnAcc -= 1;
            const a = Math.random() * Math.PI * 2;
            const rr = Math.sqrt(Math.random()) * z.radius * 0.92;
            const pos = new THREE.Vector3(
                z.pos.x + Math.cos(a) * rr,
                z.pos.y - PROJ_RADIUS + 0.12,
                z.pos.z + Math.sin(a) * rr
            );
            const hot = Math.random() < 0.55;
            fxSpawn(
                'flame',
                pos,
                new THREE.Vector3((Math.random() - 0.5) * 0.4, 1.4 + Math.random() * 1.6, (Math.random() - 0.5) * 0.4),
                0.55 + Math.random() * 0.35,
                0.22 + Math.random() * 0.22,
                hot ? 0xffb23a : 0xff5a17,
                { grow: 0.25, fade: 0.9 }
            );
            if (Math.random() < 0.18) {
                fxSpawn(
                    'smoke',
                    pos.clone().add(new THREE.Vector3(0, 0.6, 0)),
                    new THREE.Vector3((Math.random() - 0.5) * 0.5, 1.2 + Math.random(), (Math.random() - 0.5) * 0.5),
                    1.3 + Math.random() * 0.7,
                    0.28,
                    0x2a2622,
                    { grow: 3.2, fade: 0.45 }
                );
            }
        }

        {
            const flick = 0.8 + Math.sin(performance.now() * 0.03) * 0.13 + Math.random() * 0.12;
            const fade = Math.min(1, k * 2.2);
            z.light.glow.material.opacity = Math.min(1, 0.85 * flick * fade);
            z.light.glow.scale.setScalar(4.4 * (0.9 + 0.2 * flick));
            z.light.pool.material.opacity = 0.6 * flick * fade;
        }
        z.scorch.material.opacity = 0.55 * Math.min(1, k * 3);

        z.tickLeft -= delta;
        if (z.tickLeft <= 0) {
            z.tickLeft += MOLOTOV.tickInterval;
            if (z.isLocalOwner)
                applyAreaDamage(
                    z.pos,
                    z.radius,
                    MOLOTOV.tickDamage,
                    MOLOTOV.tickDamage,
                    0,
                    'molotov',
                    z.ownerId,
                    false
                );
            else if (isDuelBotId(z.ownerId)) botZoneTick(z, 'molotov', MOLOTOV.tickDamage);
            else applyFireToSelfOnly(z);
        }
    }
}

function removeFireZone(i) {
    const z = fireZones[i];
    if (z.light) {
        if (z.light.glow) {
            scene.remove(z.light.glow);
            z.light.glow.material.dispose();
        }
        if (z.light.pool) {
            scene.remove(z.light.pool);
            z.light.pool.geometry.dispose();
            z.light.pool.material.dispose();
        }
    }
    scene.remove(z.scorch);
    z.scorch.geometry.dispose();
    z.scorch.material.dispose();
    fireZones.splice(i, 1);
}

function applyFireToSelfOnly(z) {}

const smokeZones = [];
function spawnSmokeZone(pos, ownerId, isLocalOwner) {
    smokeZones.push({
        pos: pos.clone(),
        radius: SMOKE.radius,
        life: SMOKE.duration,
        ownerId,
        isLocalOwner,
        mode: gameMode,
        spawnAcc: 0,
        age: 0,
        puffs: [],
    });
}

function updateSmokeZones(delta) {
    for (let i = smokeZones.length - 1; i >= 0; i--) {
        const z = smokeZones[i];
        if (z.mode !== gameMode) {
            removeSmokeZone(i);
            continue;
        }
        z.life -= delta;
        z.age += delta;
        if (z.life <= 0) {
            removeSmokeZone(i);
            continue;
        }

        const growK = Math.min(1, z.age / SMOKE.growTime);

        const fadeK = Math.min(1, z.life / SMOKE.fadeTime);

        const spawnRate = (34 + (1 - growK) * 46) * 1.4;
        z.spawnAcc += delta * spawnRate;
        while (z.spawnAcc >= 1) {
            z.spawnAcc -= 1;
            const a = Math.random() * Math.PI * 2;
            const rr = Math.sqrt(Math.random()) * z.radius * Math.max(0.55, growK) * 0.9;
            const ppos = new THREE.Vector3(
                z.pos.x + Math.cos(a) * rr,
                z.pos.y - PROJ_RADIUS + 0.15 + Math.random() * z.radius * 0.6,
                z.pos.z + Math.sin(a) * rr
            );
            fxSpawn(
                'smoke',
                ppos,
                new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.3 + Math.random() * 0.35, (Math.random() - 0.5) * 0.3),
                3.0 + Math.random() * 1.2,
                0.95 + Math.random() * 0.55,
                0xe9ebef,
                { grow: 2.4, drag: 1.4, fade: 0.92 * fadeK, gravity: 0.08 }
            );
        }
    }
}

function removeSmokeZone(i) {
    smokeZones.splice(i, 1);
}

function isBlockedBySmoke(from, to) {
    for (const z of smokeZones) {
        if (z.age < SMOKE.growTime * 0.4) continue;
        const dir = to.clone().sub(from);
        const dist = dir.length();
        if (dist < 0.01) continue;
        dir.normalize();

        const toCenter = z.pos.clone().sub(from);
        const t = THREE.MathUtils.clamp(toCenter.dot(dir), 0, dist);
        const closest = from.clone().addScaledVector(dir, t);
        if (closest.distanceTo(z.pos) < z.radius) return true;
    }
    return false;
}

function explodeGrenade(pos, ownerId, isLocalOwner, noKnockback) {
    playExplosionSound(pos);

    fireMuzzleLightFX(pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xffc46b, 26, 220);

    for (let i = 0; i < 26; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.1, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(2.5 + Math.random() * 5.5);
        fxSpawn(
            'fire',
            pos,
            d,
            0.35 + Math.random() * 0.3,
            0.35 + Math.random() * 0.35,
            Math.random() < 0.5 ? 0xffd27a : 0xff7a1a,
            { grow: 2.2, drag: 3.2, fade: 1 }
        );
    }

    for (let i = 0; i < 16; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(1.2 + Math.random() * 2.8);
        fxSpawn('smoke', pos, d, 1.2 + Math.random() * 0.8, 0.5 + Math.random() * 0.4, 0x3a3733, {
            grow: 3.4,
            drag: 2.2,
            fade: 0.6,
            gravity: 0.6,
        });
    }

    for (let i = 0; i < 22; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.7, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(9 + Math.random() * 9);
        fxSpawn('spark', pos, d, 0.35 + Math.random() * 0.25, 0.07, 0xfff0b0, {
            grow: 0.4,
            drag: 1.2,
            gravity: -14,
            fade: 1,
        });
    }

    fxSpawn('ring', pos.clone().add(new THREE.Vector3(0, 0.08, 0)), new THREE.Vector3(0, 0, 0), 0.45, 1.0, 0xfff2d0, {
        grow: GRENADE.radius * 1.5,
        fade: 0.7,
    });

    const dPl = player.position.distanceTo(pos);
    if (dPl < GRENADE.radius * 2.2) triggerCameraShake(Math.max(0.05, 1 - dPl / (GRENADE.radius * 2.2)));

    if (isRangeBotId(ownerId)) rangeBotBlastSelf(pos, ownerId);
    else if (isDuelBotId(ownerId) && !noKnockback) duelBotBlastSelf(pos, ownerId);
    if (isLocalOwner) {
        applyAreaDamage(
            pos,
            GRENADE.radius,
            GRENADE.damageMax,
            GRENADE.damageMin,
            GRENADE.coreRadius,
            'grenade',
            ownerId,
            true,
            { noSelf: true }
        );
    }

    if (!noKnockback) applyBlastKnockback(pos, BLAST_KNOCKBACK.grenade);
}

function shatterMolotov(pos, ownerId, isLocalOwner) {
    playGlassShatterSound();
    playFireIgniteSound();
    spawnSoftGlowFlash(pos.clone().add(new THREE.Vector3(0, 0.5, 0)), 0xffa050, 5.5, 280);

    for (let i = 0; i < 14; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(3 + Math.random() * 4);
        fxSpawn('spark', pos, d, 0.5 + Math.random() * 0.3, 0.05, 0xbfe7d0, {
            grow: 0.5,
            drag: 1.0,
            gravity: -16,
            fade: 1,
        });
    }

    for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2,
            sp = 1.5 + Math.random() * 3.5;
        fxSpawn(
            'fire',
            pos,
            new THREE.Vector3(Math.cos(a) * sp, 1.5 + Math.random() * 3.5, Math.sin(a) * sp),
            0.45 + Math.random() * 0.3,
            0.3 + Math.random() * 0.3,
            Math.random() < 0.5 ? 0xffc04a : 0xff5a17,
            { grow: 1.6, drag: 2.4, fade: 1 }
        );
    }
    const dPl = player.position.distanceTo(pos);
    if (dPl < 8) triggerCameraShake(Math.max(0.04, 0.35 * (1 - dPl / 8)));
    spawnFireZone(pos, ownerId, isLocalOwner);

    if (isLocalOwner)
        applyAreaDamage(pos, MOLOTOV.radius * 0.7, MOLOTOV.tickDamage, MOLOTOV.tickDamage, 0, 'molotov', ownerId, true);
    else if (isDuelBotId(ownerId)) botMolotovBurst(pos, ownerId);
}

function popSmokeGrenade(pos, ownerId, isLocalOwner) {
    playSmokePopSound();

    for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2,
            sp = 0.6 + Math.random() * 2.2;
        const rr = Math.random() * SMOKE.radius * 0.5;
        const startPos = pos.clone().add(new THREE.Vector3(Math.cos(a) * rr, 0.1, Math.sin(a) * rr));
        fxSpawn(
            'smoke',
            startPos,
            new THREE.Vector3(Math.cos(a) * sp, 2.0 + Math.random() * 1.6, Math.sin(a) * sp),
            1.8 + Math.random() * 0.7,
            0.65 + Math.random() * 0.4,
            0xeef0f4,
            { grow: 2.8, drag: 1.8, fade: 0.95 }
        );
    }
    spawnSmokeZone(pos, ownerId, isLocalOwner);
}

const camShake = { power: 0 };
function triggerCameraShake(p) {
    if (!cfg.shake) return;
    camShake.power = Math.max(camShake.power, Math.min(1, p));
}

function applyCameraShake(delta) {
    if (camShake.power <= 0.001) {
        camShake.power = 0;
        return;
    }
    const m = camShake.power * 0.16;
    camera.position.x += (Math.random() - 0.5) * m;
    camera.position.y += (Math.random() - 0.5) * m;
    camera.position.z += (Math.random() - 0.5) * m;
    camShake.power = Math.max(0, camShake.power - delta * 1.8);
}

function isBlockedByWall(from, to) {
    const dir = to.clone().sub(from);
    const dist = dir.length();
    if (dist < 0.01) return false;
    dir.normalize();
    raycaster.set(from, dir);
    const hits = raycaster.intersectObjects(collidableMeshes, false);
    return hits.length > 0 && hits[0].distance < dist - 0.05;
}

function areaDamageFalloff(dist, radius, dmgMax, dmgMin, coreR) {
    if (dist <= coreR) return dmgMax;
    if (dist >= radius) return 0;
    const t = (dist - coreR) / (radius - coreR);
    return Math.round(dmgMax - (dmgMax - dmgMin) * t);
}

function applyAreaDamage(pos, radius, dmgMax, dmgMin, coreR, weaponKind, ownerId, isBurst, exclude) {
    const center = pos.clone().add(new THREE.Vector3(0, 0.25, 0));

    for (const dummy of dummyTargets) {
        if (dummy.userData.respawnTimer > 0) continue;
        if (exclude && exclude.dummy === dummy) continue;
        const bodyPos = new THREE.Vector3();
        dummy.userData.bodyHit.getWorldPosition(bodyPos);
        const flat = Math.hypot(bodyPos.x - pos.x, bodyPos.z - pos.z);
        const dist = Math.hypot(flat, Math.max(0, Math.abs(bodyPos.y - pos.y) - 0.4));
        if (dist > radius) continue;
        if (isBlockedByWall(center, bodyPos)) continue;
        const dmg = areaDamageFalloff(dist, radius, dmgMax, dmgMin, coreR);
        if (dmg > 0) applyDirectDamageToDummy(dummy, dmg, bodyPos, weaponKind);
    }

    for (const rid in remotePlayers) {
        const entry = remotePlayers[rid];
        if (!entry || entry.isDown || duelPrepNow()) continue;
        if (entry.remoteGameMode !== gameMode) continue;
        if (isTeammate(rid)) continue;
        if (exclude && exclude.remoteId === rid) continue;
        const tp = new THREE.Vector3();
        entry.mesh.userData.torso.getWorldPosition(tp);
        const flat = Math.hypot(tp.x - pos.x, tp.z - pos.z);
        const dist = Math.hypot(flat, Math.max(0, Math.abs(tp.y - pos.y) - 0.4));
        if (dist > radius) continue;
        if (isBlockedByWall(center, tp)) continue;
        const dmg = areaDamageFalloff(dist, radius, dmgMax, dmgMin, coreR);
        if (dmg <= 0) continue;
        spawnDamagePopup(tp, dmg, false, damagePopupStackKey(weaponKind, remotePopupTargetKey(rid)));
        if (!onlineEnabled || !fbDb || !currentRoomId) continue;
        const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(rid)).push();
        hitRef.set({ from: localPlayerId, part: 'body', weaponKind, amount: dmg, ts: Date.now() });
    }

    if (!pvp.isDown && !lbaNo() && !(exclude && exclude.noSelf)) {
        const me = new THREE.Vector3(player.position.x, player.position.y + PLAYER_HEIGHT * 0.5, player.position.z);
        const flat = Math.hypot(me.x - pos.x, me.z - pos.z);
        const dist = Math.hypot(flat, Math.max(0, Math.abs(me.y - pos.y) - 0.4));
        if (dist <= radius && !isBlockedByWall(center, me)) {
            const dmg = areaDamageFalloff(dist, radius, dmgMax, dmgMin, coreR);
            if (dmg > 0) {
                spawnDamagePopup(
                    me.clone().add(new THREE.Vector3(0, 0.6, 0)),
                    dmg,
                    false,
                    damagePopupStackKey(weaponKind, 'self')
                );
                applyIncomingHit(dmg, false, ownerId, weaponKind, pos);
            }
        }
    }
}

function applyDirectDamageToDummy(dummy, amount, worldPos, weaponKind) {
    if (dummy.userData.respawnTimer > 0) return;
    if (adminState.oneshot) amount *= 100;
    if (dummy.userData.isDpsDummy) {
        recordDpsHit(dummy, amount);
    } else {
        dummy.userData.health = Math.max(0, dummy.userData.health - amount);
    }
    spawnDamagePopup(worldPos, amount, false, damagePopupStackKey(weaponKind, dummyPopupTargetKey(dummy)));
    if (!dummy.userData.isDpsDummy && dummy.userData.health <= 0) {
        dummy.userData.respawnTimer = DUMMY_RESPAWN_DELAY;
        dummy.userData.headMesh.visible = false;
        dummy.userData.torsoMesh.visible = false;
        dummy.userData.headHit.visible = false;
        dummy.userData.bodyHit.visible = false;
        dummyDownFinisher(dummy);
        killSndPlay(true);
    }
}

function playExplosionSound(pos) {
    if (playSfx('explosion', { pos })) return;
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;

    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.15, Math.min(1, 1.2 - d / 40));
    const buf = getSfxNoise(ctx, 'explosion', 1.3, sfxDecay(0.16));
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(5200, now);
    lp.frequency.exponentialRampToValueAtTime(90, now + 1.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(3.2 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
    noise.connect(lp);
    lp.connect(g);
    g.connect(gunAudio.destination);

    const sub = ctx.createOscillator(),
        sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(20, now + 0.7);
    sg.gain.setValueAtTime(3.6 * vol, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    sub.connect(sg);
    sg.connect(gunAudio.destination);

    const crack = ctx.createBufferSource();
    crack.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2400;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(1.4 * vol, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    crack.connect(hp);
    hp.connect(cg);
    cg.connect(gunAudio.destination);
    noise.start(now);
    sub.start(now);
    sub.stop(now + 0.8);
    crack.start(now);
    crack.stop(now + 0.15);
}

function playGlassShatterSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;

    const buf = getSfxNoise(ctx, 'glass', 0.35, (i, len) => {
        const env = Math.exp(-i / (len * 0.25));
        return (Math.random() < 0.06 ? Math.random() * 2 - 1 : 0) * env * 2.2 + (Math.random() * 2 - 1) * env * 0.25;
    });
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(hp);
    hp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}

function playFireIgniteSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(
        ctx,
        'fireIgnite',
        0.9,
        (i, len) =>
            (Math.random() * 2 - 1) * (i < len * 0.1 ? i / (len * 0.1) : Math.exp(-(i - len * 0.1) / (len * 0.5)))
    );
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(700, now);
    bp.frequency.exponentialRampToValueAtTime(260, now + 0.8);
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(1.3, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}

function playSmokePopSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'smokeHiss', 1.1, sfxDecay(0.55));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, now);
    bp.frequency.exponentialRampToValueAtTime(1500, now + 1.0);
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.9, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);

    const csrc = ctx.createBufferSource();
    csrc.buffer = getSfxNoise(ctx, 'snap', 0.08, sfxDecay(0.2));
    const chp = ctx.createBiquadFilter();
    chp.type = 'highpass';
    chp.frequency.value = 2000;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.5, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    csrc.connect(chp);
    chp.connect(cg);
    cg.connect(gunAudio.destination);
    csrc.start(now);
}

function playFlashbangSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.15, Math.min(1, 1.2 - d / 40));
    const buf = getSfxNoise(ctx, 'flashBang', 0.7, sfxDecay(0.09));
    const crack = ctx.createBufferSource();
    crack.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1400;
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(2.6 * vol, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    crack.connect(hp);
    hp.connect(cg);
    cg.connect(gunAudio.destination);
    const body = ctx.createBufferSource();
    body.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3000, now);
    lp.frequency.exponentialRampToValueAtTime(200, now + 0.5);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(1.6 * vol, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    body.connect(lp);
    lp.connect(bg);
    bg.connect(gunAudio.destination);
    const sub = ctx.createOscillator(),
        sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 0.3);
    sg.gain.setValueAtTime(1.2 * vol, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    sub.connect(sg);
    sg.connect(gunAudio.destination);
    crack.start(now);
    body.start(now);
    sub.start(now);
    sub.stop(now + 0.4);
}

function playFlashRinging(strength, seconds) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const osc = ctx.createOscillator(),
        g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(3300, now);
    osc.frequency.linearRampToValueAtTime(3150, now + seconds);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.16 * strength + 0.001, now + 0.05);
    g.gain.setValueAtTime(0.16 * strength + 0.001, now + seconds * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(g);
    g.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.05);
}

function popFlashbang(pos, ownerId, isLocalOwner) {
    playFlashbangSound(pos);
    fireMuzzleLightFX(pos.clone().add(new THREE.Vector3(0, 0.4, 0)), 0xffffff, 32, 200);
    spawnSoftGlowFlash(pos.clone().add(new THREE.Vector3(0, 0.3, 0)), 0xffffff, 7.5, 320);
    for (let i = 0; i < 22; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.1, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(6 + Math.random() * 7);
        fxSpawn('spark', pos, d, 0.25 + Math.random() * 0.2, 0.06, 0xffffff, {
            grow: 0.4,
            drag: 1.6,
            gravity: -10,
            fade: 1,
        });
    }

    for (let i = 0; i < 8; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6 + 0.3, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(0.6 + Math.random() * 1.2);
        fxSpawn('smoke', pos, d, 1.0 + Math.random() * 0.6, 0.35 + Math.random() * 0.2, 0xdedbd2, {
            grow: 2.4,
            drag: 2.2,
            fade: 0.6,
            gravity: 0.4,
        });
    }
    const dPl = player.position.distanceTo(pos);
    if (dPl < 6) triggerCameraShake(Math.max(0.04, 0.3 * (1 - dPl / 6)));
    if (!duel.spectator) applyFlashBlindFrom(pos);
    if (duel.active && botMatch.bots.length) botFlashPop(pos);
}
