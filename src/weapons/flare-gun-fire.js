function tryFireFlareGun() {
    const gunData = heldFlareGunModel.userData;
    const g = gunData.gun;

    if (flareReloadAnim.active) return;
    if (g.firing) return;
    const nowSec = performance.now() / 1000;
    if (nowSec - g.lastFireTime < FLARE.fireCooldown) return;

    if (g.chamber !== 'LIVE') {
        gunAudio.playDryClick();
        return;
    }

    g.lastFireTime = nowSec;
    playFlareShotSound();
    triggerMuzzleFlashFX(gunData);

    const start = computeFlareMuzzleStart();
    spawnProjectile('flare', start.pos, start.vel, localPlayerId, true);

    broadcastFireEvent('flaregun', {
        px: +start.pos.x.toFixed(3),
        py: +start.pos.y.toFixed(3),
        pz: +start.pos.z.toFixed(3),
        vx: +start.vel.x.toFixed(3),
        vy: +start.vel.y.toFixed(3),
        vz: +start.vel.z.toFixed(3),
    });

    g.chamber = 'SPENT';
    g.recoilKick = 1.0;

    flareFireMotion(player, gunData);
    updateAmmoUI();

    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.055;
        fpRecoilOffset.z += 0.09;
        fpRecoilPitch -= 0.16;
    }
}

const flareZones = [];

function isFriendlyFlareOwner(ownerId, isLocalOwner) {
    if (isLocalOwner || ownerId === localPlayerId) return true;
    return isTeammate(ownerId);
}

function igniteFlareZone(pos, ownerId, isLocalOwner) {
    const friendly = isFriendlyFlareOwner(ownerId, isLocalOwner);
    const hot = friendly ? 0x9dff5a : 0xffc04a;
    const base = friendly ? 0x3ad42f : 0xff5a17;

    playFlareIgniteSound(pos);
    spawnFlareFlash(pos.clone().add(new THREE.Vector3(0, 0.5, 0)), friendly ? 0x9dff6a : 0xffa24a, 7.5, 320);

    for (let i = 0; i < 20; i++) {
        const a = Math.random() * Math.PI * 2,
            sp = 1.5 + Math.random() * 3.5;
        fxSpawn(
            'fire',
            pos,
            new THREE.Vector3(Math.cos(a) * sp, 1.8 + Math.random() * 3.5, Math.sin(a) * sp),
            0.45 + Math.random() * 0.3,
            0.3 + Math.random() * 0.3,
            Math.random() < 0.5 ? hot : base,
            { grow: 1.6, drag: 2.4, fade: 1 }
        );
    }

    for (let i = 0; i < 14; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(4 + Math.random() * 5);
        fxSpawn('spark', pos, d, 0.5 + Math.random() * 0.3, 0.06, hot, { grow: 0.5, drag: 1.0, gravity: -16, fade: 1 });
    }

    const smokeBurstCol = friendly ? 0x1f5c22 : 0x5c2320;
    for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(Math.random()) * FLARE.radius * 0.85;
        fxSpawn(
            'smoke',
            pos.clone().add(new THREE.Vector3(Math.cos(a) * rr, 0.2 + Math.random() * 0.5, Math.sin(a) * rr)),
            new THREE.Vector3(
                Math.cos(a) * (1.2 + Math.random()),
                1.6 + Math.random() * 1.4,
                Math.sin(a) * (1.2 + Math.random())
            ),
            2.8 + Math.random() * 1.4,
            0.6,
            smokeBurstCol,
            { grow: 3.0, drag: 1.6, fade: 1.0 }
        );
    }
    const dPl = player.position.distanceTo(pos);
    if (dPl < 8) triggerCameraShake(Math.max(0.03, 0.25 * (1 - dPl / 8)));

    spawnFlareZone(pos, ownerId, isLocalOwner, friendly);

    if (isLocalOwner) revealEnemiesAround(pos, FLARE.revealRadius, FLARE.revealDuration);
}

let _flareGlowTex = null,
    _flarePoolTex = null;
function getFlareGlowTexture() {
    if (_flareGlowTex) return _flareGlowTex;
    const size = 128,
        c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d'),
        m = size / 2;
    fillAdditiveCanvasBlack(ctx, size, size);
    const rg = ctx.createRadialGradient(m, m, 0, m, m, m);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.18, 'rgba(255,255,255,0.75)');
    rg.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'lighter';
    for (const horizontal of [true, false]) {
        const lg = horizontal ? ctx.createLinearGradient(0, 0, size, 0) : ctx.createLinearGradient(0, 0, 0, size);
        lg.addColorStop(0, 'rgba(255,255,255,0)');
        lg.addColorStop(0.5, 'rgba(255,255,255,0.9)');
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        if (horizontal) {
            ctx.moveTo(0, m);
            ctx.lineTo(m, m - 3);
            ctx.lineTo(size, m);
            ctx.lineTo(m, m + 3);
        } else {
            ctx.moveTo(m, 0);
            ctx.lineTo(m + 3, m);
            ctx.lineTo(m, size);
            ctx.lineTo(m - 3, m);
        }
        ctx.closePath();
        ctx.fill();
    }
    _flareGlowTex = new THREE.CanvasTexture(c);
    return _flareGlowTex;
}
function getFlarePoolTexture() {
    if (_flarePoolTex) return _flarePoolTex;
    const size = 128,
        c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d'),
        m = size / 2;
    fillAdditiveCanvasBlack(ctx, size, size);
    const rg = ctx.createRadialGradient(m, m, 0, m, m, m);
    rg.addColorStop(0, 'rgba(255,255,255,0.95)');
    rg.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, size, size);
    _flarePoolTex = new THREE.CanvasTexture(c);
    return _flarePoolTex;
}
function makeFlareGlowSprite(color, size) {
    const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: getFlareGlowTexture(),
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

const flareFlashes = [];
function spawnFlareFlash(pos, color, size, durationMs) {
    const sp = makeFlareGlowSprite(color, size);
    sp.position.copy(pos);
    scene.add(sp);
    flareFlashes.push({ sprite: sp, life: durationMs / 1000, maxLife: durationMs / 1000, size });
}
function updateFlareFlashes(delta) {
    for (let i = flareFlashes.length - 1; i >= 0; i--) {
        const f = flareFlashes[i];
        f.life -= delta;
        if (f.life <= 0) {
            scene.remove(f.sprite);
            f.sprite.material.dispose();
            flareFlashes.splice(i, 1);
            continue;
        }
        const t = f.life / f.maxLife;
        f.sprite.material.opacity = t;
        f.sprite.scale.setScalar(f.size * (1.25 - 0.25 * t));
    }
}
function spawnFlareZone(pos, ownerId, isLocalOwner, friendly) {
    const color = friendly ? 0x6cff4a : 0xff7a1a;

    const glow = makeFlareGlowSprite(color, 3.6);
    glow.position.copy(pos).add(new THREE.Vector3(0, 0.8, 0));
    scene.add(glow);

    const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(FLARE.radius * 2.8, FLARE.radius * 2.8),
        new THREE.MeshBasicMaterial({
            map: getFlarePoolTexture(),
            color,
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
        new THREE.CircleGeometry(FLARE.radius * 0.95, 32),
        new THREE.MeshBasicMaterial({
            color: friendly ? 0x0d2208 : 0x220d05,
            transparent: true,
            opacity: 0.5,
            depthWrite: false,
        })
    );
    scorch.rotation.x = -Math.PI / 2;
    scorch.position.copy(pos);
    scorch.position.y = Math.max(0.03, pos.y - PROJ_RADIUS + 0.03);
    scene.add(scorch);
    flareZones.push({
        pos: pos.clone(),
        radius: FLARE.radius,
        life: FLARE.duration,
        tickLeft: 0.15,
        ownerId,
        isLocalOwner,
        friendly,
        light,
        scorch,
        mode: gameMode,
        spawnAcc: 0,
    });
}

function updateFlareZones(delta) {
    updateFlareFlashes(delta);
    for (let i = flareZones.length - 1; i >= 0; i--) {
        const z = flareZones[i];
        if (z.mode !== gameMode) {
            removeFlareZone(i);
            continue;
        }
        z.life -= delta;
        if (z.life <= 0) {
            removeFlareZone(i);
            continue;
        }
        const k = z.life / FLARE.duration;
        const hot = z.friendly ? 0x9dff5a : 0xffb23a;
        const base = z.friendly ? 0x2dc42a : 0xff5a17;
        const smokeCol = z.friendly ? 0x1f5c22 : 0x5c2320;

        z.spawnAcc += delta * (34 * Math.min(1, 0.4 + k));
        while (z.spawnAcc >= 1) {
            z.spawnAcc -= 1;
            const a = Math.random() * Math.PI * 2;
            const rr = Math.sqrt(Math.random()) * z.radius * 0.92;
            const fpos = new THREE.Vector3(
                z.pos.x + Math.cos(a) * rr,
                z.pos.y - PROJ_RADIUS + 0.12,
                z.pos.z + Math.sin(a) * rr
            );
            fxSpawn(
                'flame',
                fpos,
                new THREE.Vector3((Math.random() - 0.5) * 0.4, 1.3 + Math.random() * 1.5, (Math.random() - 0.5) * 0.4),
                0.55 + Math.random() * 0.35,
                0.22 + Math.random() * 0.22,
                Math.random() < 0.5 ? hot : base,
                { grow: 0.25, fade: 0.9 }
            );

            if (Math.random() < 0.85) {
                const sa = Math.random() * Math.PI * 2;
                const sr = Math.sqrt(Math.random()) * z.radius * 0.9;
                fxSpawn(
                    'smoke',
                    new THREE.Vector3(
                        z.pos.x + Math.cos(sa) * sr,
                        z.pos.y - PROJ_RADIUS + 0.35,
                        z.pos.z + Math.sin(sa) * sr
                    ),
                    new THREE.Vector3(
                        (Math.random() - 0.5) * 0.45,
                        1.3 + Math.random() * 1.0,
                        (Math.random() - 0.5) * 0.45
                    ),
                    3.4 + Math.random() * 1.6,
                    0.55,
                    smokeCol,
                    { grow: 3.4, fade: 1.0 }
                );
            }
        }

        {
            const flick = 0.82 + Math.sin(performance.now() * 0.028) * 0.12 + Math.random() * 0.1;
            const fade = Math.min(1, k * 3.0);
            z.light.glow.material.opacity = Math.min(1, flick * fade);
            z.light.glow.scale.setScalar(3.6 * (0.9 + 0.2 * flick));
            z.light.pool.material.opacity = 0.55 * flick * fade;
        }
        z.scorch.material.opacity = 0.5 * Math.min(1, k * 4);

        z.tickLeft -= delta;
        if (z.tickLeft <= 0) {
            z.tickLeft += FLARE.tickInterval;
            if (z.isLocalOwner) applyFlareZoneDamage(z);
            else if (isDuelBotId(z.ownerId))
                botZoneTick(
                    z,
                    'flaregun',
                    bot2FoeDist(z) <= FLARE.centerRadius ? FLARE.tickDamageCenter : FLARE.tickDamageOuter
                );
        }
    }
}

function removeFlareZone(i) {
    const z = flareZones[i];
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
    flareZones.splice(i, 1);
}

function applyFlareZoneDamage(z) {
    const center = z.pos.clone().add(new THREE.Vector3(0, 0.25, 0));

    for (const dummy of dummyTargets) {
        if (dummy.userData.respawnTimer > 0) continue;
        const bodyPos = new THREE.Vector3();
        dummy.userData.bodyHit.getWorldPosition(bodyPos);
        const flat = Math.hypot(bodyPos.x - z.pos.x, bodyPos.z - z.pos.z);
        const dist = Math.hypot(flat, Math.max(0, Math.abs(bodyPos.y - z.pos.y) - 0.4));
        if (dist > z.radius) continue;
        if (isBlockedByWall(center, bodyPos)) continue;
        const dmg = dist <= FLARE.centerRadius ? FLARE.tickDamageCenter : FLARE.tickDamageOuter;
        applyDirectDamageToDummy(dummy, dmg, bodyPos, 'flaregun');
    }

    for (const rid in remotePlayers) {
        const entry = remotePlayers[rid];
        if (!entry || entry.isDown) continue;
        if (entry.remoteGameMode !== gameMode) continue;
        if (!isEnemyTarget(rid)) continue;
        const tp = new THREE.Vector3();
        entry.mesh.userData.torso.getWorldPosition(tp);
        const flat = Math.hypot(tp.x - z.pos.x, tp.z - z.pos.z);
        const dist = Math.hypot(flat, Math.max(0, Math.abs(tp.y - z.pos.y) - 0.4));
        if (dist > z.radius) continue;
        if (isBlockedByWall(center, tp)) continue;
        const dmg = dist <= FLARE.centerRadius ? FLARE.tickDamageCenter : FLARE.tickDamageOuter;
        spawnDamagePopup(tp, dmg, false, damagePopupStackKey('flaregun', remotePopupTargetKey(rid)));
        if (!onlineEnabled || !fbDb || !currentRoomId) continue;
        const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(rid)).push();
        hitRef.set({ from: z.ownerId, part: 'body', weaponKind: 'flaregun', amount: dmg, ts: Date.now() });
    }
}

const enemyReveals = [];

function buildRevealSilhouette() {
    const group = new THREE.Group();
    const mats = [];
    const makeMat = () => {
        const m = new THREE.MeshBasicMaterial({
            color: 0xff3326,
            transparent: true,
            opacity: 0.55,
            depthTest: false,
            depthWrite: false,
        });
        mats.push(m);
        return m;
    };
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), makeMat());
    head.position.y = 1.66;
    group.add(head);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.95, 0.4), makeMat());
    torso.position.y = 1.16;
    group.add(torso);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.76, 0.34), makeMat());
    legs.position.y = 0.4;
    group.add(legs);
    group.traverse((o) => {
        if (o.isMesh) o.renderOrder = 997;
    });
    group.userData.mats = mats;
    return group;
}

function revealEnemiesAround(pos, radius, duration) {
    const addReveal = (targetMesh) => {
        const existing = enemyReveals.find((r) => r.target === targetMesh);
        if (existing) {
            existing.life = duration;
            existing.maxLife = duration;
            return;
        }
        const group = buildRevealSilhouette();
        group.position.copy(targetMesh.position);
        scene.add(group);
        enemyReveals.push({ target: targetMesh, group, life: duration, maxLife: duration });
    };

    for (const dummy of dummyTargets) {
        if (dummy.userData.respawnTimer > 0) continue;
        if (dummy.position.distanceTo(pos) > radius) continue;
        addReveal(dummy);
    }
    for (const rid in remotePlayers) {
        const entry = remotePlayers[rid];
        if (!entry || entry.isDown) continue;
        if (entry.remoteGameMode !== gameMode) continue;
        if (!isEnemyTarget(rid)) continue;
        if (entry.mesh.position.distanceTo(pos) > radius) continue;
        addReveal(entry.mesh);
    }
}

function updateEnemyReveals(delta) {
    for (let i = enemyReveals.length - 1; i >= 0; i--) {
        const r = enemyReveals[i];
        const gone =
            !r.target.parent || !r.target.visible || (r.target.userData.isDummy && r.target.userData.respawnTimer > 0);
        r.life -= delta;
        if (r.life <= 0 || gone) {
            scene.remove(r.group);
            r.group.userData.mats.forEach((m) => m.dispose());
            r.group.traverse((o) => {
                if (o.isMesh) o.geometry.dispose();
            });
            enemyReveals.splice(i, 1);
            continue;
        }
        r.group.position.copy(r.target.position);
        r.group.rotation.y = r.target.rotation.y;

        const fade = Math.min(1, r.life / 0.5);
        const pulse = 0.46 + Math.sin(performance.now() * 0.009) * 0.12;
        r.group.userData.mats.forEach((m) => {
            m.opacity = pulse * fade;
        });
    }
}

function clearAllFlareEffects() {
    for (let i = enemyReveals.length - 1; i >= 0; i--) {
        const r = enemyReveals[i];
        scene.remove(r.group);
        r.group.userData.mats.forEach((m) => m.dispose());
        r.group.traverse((o) => {
            if (o.isMesh) o.geometry.dispose();
        });
        enemyReveals.splice(i, 1);
    }
    for (let i = flareZones.length - 1; i >= 0; i--) removeFlareZone(i);
}

const FLARE_SPIN_AXIS_Y = new THREE.Vector3(0, 1, 0);
const FLARE_SPIN_AXIS_Z = new THREE.Vector3(0, 0, 1);
const _flareSpinQuatA = new THREE.Quaternion();
const _flareSpinQuatB = new THREE.Quaternion();

// ===== フレアガン(動きは HD.flaregun の台本) =====
const flareReloadAnim = { active: false };
function flareShellShow(u, kind) {
    // 筒の中の弾: live / spent / 無し
    if (!u.loadedShell || !u.loadedShell.parent) {
        const o = u.createFlareShell(false);
        o.position.set(0, 0.35, -0.005);
        u.barrelContent.add(o);
        u.loadedShell = o;
    }
    u.loadedShell.visible = !!kind;
    if (kind) u.loadedShell.children[2].material = kind === 'spent' ? u.spentShellMaterial : u.shellRedMaterial;
}
function flareEject(u) {
    const s = u.loadedShell;
    if (!s || !s.visible) return;
    s.updateWorldMatrix(true, false);
    const p = s.getWorldPosition(new THREE.Vector3()),
        q = s.getWorldQuaternion(new THREE.Quaternion()),
        R = () => Math.random() - 0.5;
    flareShellShow(u, null);
    const o = u.createFlareShell(true);
    o.position.copy(p);
    o.quaternion.copy(q);
    o.scale.setScalar(FLARE_SCALE);
    scene.add(o);
    const v = new THREE.Vector3(-1.3 - Math.random() * 0.4, 0, -1.2 - Math.random() * 0.4).applyQuaternion(q);
    v.x += R() * 0.6;
    v.z += R() * 0.6;
    v.y += 1.2 + Math.random() * 0.4;
    activeCasings.push({ mesh: o, vel: v, rotVel: new THREE.Vector3(R() * 14, R() * 10, R() * 14), bounces: 0 });
    gunAudio.playShellBounce();
    for (let i = 0; i < 4; i++)
        fxSpawn(
            'smoke',
            p.clone(),
            new THREE.Vector3(R() * 0.4, 0.6 + Math.random() * 0.5, R() * 0.4),
            0.7 + Math.random() * 0.4,
            0.07,
            0x555049,
            { grow: 2.6, fade: 0.35 }
        );
}
function triggerFlareReload() {
    const u = heldFlareGunModel.userData,
        g = u.gun;
    if (flareReloadAnim.active || g.firing || g.chamber === 'LIVE') return;
    if (g.magAmmo <= 0) {
        gunAudio.playDryClick();
        return;
    }
    if (!hdPlay(player, 'reload')) return;
    flareReloadAnim.active = g.reloading = true;
    broadcastReloadEvent('flaregun', false);
}
function abortFlareReload() {
    const u = heldFlareGunModel.userData;
    flareReloadAnim.active = u.gun.reloading = u.gun.firing = false;
    u.gun.breakOpen = 0;
    hdStop(player);
    applyFlareTransforms(u);
    reloadGunTilt = 0;
}
function updateFlareReloadAnimation() {
    if (!flareReloadAnim.active) return;
    const st = hdState(player);
    if (st.clip !== 'reload' || st.t >= HD.flaregun.clips.reload.lock) {
        flareReloadAnim.active = heldFlareGunModel.userData.gun.reloading = false;
        updateAmmoUI();
    }
}
function flareFireMotion(mesh, u) {
    hdStop(mesh);
    const st = hdState(mesh),
        s = Math.random() < 0.5 ? -1 : 1;
    st.fireT = 0.22;
    u.gun.firing = true;
    flareShellShow(u, 'spent');
    chtKick(st, [0.12 * s, 0.75, -2.7, 9.6, 0.5 * s, 1.8 * s]);
}

function applyRifleTransforms(gunData) {
    const g = gunData.gun;

    gunData.boltGroup.position.z = -g.boltProgress * 0.3;

    const handleGroup = gunData.boltGroup.children[gunData.boltGroup.children.length - 1];
    if (handleGroup) handleGroup.rotation.z = g.handleRot;
}
