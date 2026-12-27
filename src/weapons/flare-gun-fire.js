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

    if (gunData.loadedShell && gunData.loadedShell.children[2]) {
        gunData.loadedShell.children[2].material = gunData.spentShellMaterial;
    }
    runFlareRecoilAnimation(gunData);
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

const FLARE_RELOAD_PHASES = [
    { name: 'break_open', dur: 0.3 },
    { name: 'eject', dur: 0.2 },
    { name: 'insert', dur: 0.3 },
    { name: 'snap_close', dur: 0.2 },
    { name: 'spin', dur: 0.85 },
    { name: 'settle', dur: 0.15 },
];

const FLARE_SPIN_TURNS = 3;

const FLARE_SPIN_SIDE_YAW = Math.PI / 2;

const FLARE_DRAW_SPIN = {
    total: 1.5,

    raiseEnd: 0.07,

    settleStart: 0.28,
    spinEnd: 0.85,
    turns: 4,
};

function updateFlareDrawSpin() {
    if (!isHolding('flaregun')) return;
    updateFlareDrawSpinFor(heldFlareGunModel.userData, equipAnim);
}

function updateFlareDrawSpinFor(gunData, anim) {
    const g = gunData.gun;
    if (!(anim.flareSpin && anim.state === 'draw')) return;
    const p = Math.min(1, anim.t / FLARE_DRAW_SPIN.total);
    const C = FLARE_DRAW_SPIN;

    if (!anim.flareSpinSound && p >= C.raiseEnd) {
        anim.flareSpinSound = true;
        playFlareSpinSound();
    }

    if (p < C.raiseEnd) {
        g.spinAngle = 0;
    } else if (p < C.spinEnd) {
        const lp = (p - C.raiseEnd) / (C.spinEnd - C.raiseEnd);
        g.spinAngle = -Math.PI * 2 * C.turns * easeOutCubic(lp);
    } else {
        g.spinAngle = 0;
    }

    if (p < C.raiseEnd) {
        g.spinYaw = FLARE_SPIN_SIDE_YAW * easeOutCubic(p / C.raiseEnd);
    } else if (p < C.settleStart) {
        g.spinYaw = FLARE_SPIN_SIDE_YAW;
    } else {
        g.spinYaw = FLARE_SPIN_SIDE_YAW * (1 - easeOutCubic((p - C.settleStart) / (1 - C.settleStart)));
    }
    g.breakOpen = 0;
    applyFlareTransforms(gunData);
}

function flareDrawSpinLift(anim) {
    const p = Math.min(1, (anim || equipAnim).t / FLARE_DRAW_SPIN.total);
    const C = FLARE_DRAW_SPIN;
    if (p < C.raiseEnd) return easeOutCubic(p / C.raiseEnd);
    if (p < C.settleStart) return 1;

    return 1 - easeOutCubic((p - C.settleStart) / (1 - C.settleStart));
}

const FLARE_SPIN_ARM_OFFSET = { sAng: -0.34, sYaw: 0.06, eAng: -0.1, wAng: 0.05 };

const FLARE_SPIN_AXIS_Y = new THREE.Vector3(0, 1, 0);
const FLARE_SPIN_AXIS_Z = new THREE.Vector3(0, 0, 1);
const _flareSpinQuatA = new THREE.Quaternion();
const _flareSpinQuatB = new THREE.Quaternion();

const FLARE_RELOAD_SHELL_HAND_POSES = {
    barrel_grab: {
        shoulderAngle: -1.34,
        shoulderYaw: 1.18,
        elbowAngle: 0.38,
        elbowYaw: 1.78,
        wristAngle: 0.52,
        wristYaw: -0.58,
    },

    barrel_open: {
        shoulderAngle: -1.16,
        shoulderYaw: 1.02,
        elbowAngle: 0.62,
        elbowYaw: 1.55,
        wristAngle: 0.3,
        wristYaw: -0.3,
    },

    shell_take: {
        shoulderAngle: -0.58,
        shoulderYaw: 0.78,
        elbowAngle: 1.02,
        elbowYaw: 0.58,
        wristAngle: 0.16,
        wristYaw: 0.72,
    },

    shell_insert: {
        shoulderAngle: -1.28,
        shoulderYaw: 0.92,
        elbowAngle: 0.18,
        elbowYaw: 1.72,
        wristAngle: 0.08,
        wristYaw: -0.18,
    },
};

const FLARE_HAND_SHELL_SCALE = FLARE_SCALE * 0.95;
function buildFlareHandShell() {
    const shell = heldFlareGunModel.userData.createFlareShell(false);
    shell.scale.setScalar(FLARE_HAND_SHELL_SCALE);

    shell.position.set(0, -0.02, 0.05);
    shell.visible = false;
    return shell;
}

let flareHandShellModel = null;
function getFlareHandShell(mesh, entry) {
    if (mesh === player) {
        if (!flareHandShellModel) flareHandShellModel = buildFlareHandShell();
        return flareHandShellModel;
    }
    if (!entry) return null;
    if (!entry.flareHandShell) entry.flareHandShell = buildFlareHandShell();
    return entry.flareHandShell;
}

function setFlareHandShellVisible(mesh, entry, visible) {
    const shell = getFlareHandShell(mesh, entry);
    if (!shell) return;
    const data = mesh.userData;
    if (!visible) {
        if (shell.parent) shell.parent.remove(shell);
        shell.visible = false;
        shell.scale.setScalar(FLARE_HAND_SHELL_SCALE);
        return;
    }

    const hand = data.gunAttachPoints[0];
    if (shell.parent !== hand) {
        if (shell.parent) shell.parent.remove(shell);
        hand.add(shell);
    }
    shell.visible = true;
}

const flareReloadAnim = {
    active: false,
    phaseIndex: 0,
    phase: 'idle',
    t: 0,
    progress: 0,
    gunData: null,
    ammoApplied: false,
    ejected: false,
    spunSound: false,
    newShell: null,
};

function triggerFlareReload() {
    const gunData = heldFlareGunModel.userData;
    const g = gunData.gun;
    if (flareReloadAnim.active || g.firing) return;
    if (g.chamber === 'LIVE') return;
    if (g.magAmmo <= 0) {
        gunAudio.playDryClick();
        return;
    }

    flareReloadAnim.active = true;
    flareReloadAnim.phaseIndex = 0;
    flareReloadAnim.phase = FLARE_RELOAD_PHASES[0].name;
    flareReloadAnim.t = 0;
    flareReloadAnim.progress = 0;
    flareReloadAnim.gunData = gunData;
    flareReloadAnim.ammoApplied = false;
    flareReloadAnim.ejected = false;
    flareReloadAnim.closedSound = false;
    flareReloadAnim.spunSound = false;
    g.reloading = true;
    playFlareBreakOpenSound();
    broadcastReloadEvent('flaregun', false);
}

function ejectFlareCasing(gunData) {
    const shell = gunData.loadedShell;
    if (!shell) return;
    const worldPos = new THREE.Vector3();
    const worldQuat = new THREE.Quaternion();
    shell.getWorldPosition(worldPos);
    shell.getWorldQuaternion(worldQuat);

    if (shell.parent) shell.parent.remove(shell);
    gunData.loadedShell = null;

    const casing = gunData.createFlareShell(true);
    casing.position.copy(worldPos);
    casing.quaternion.copy(worldQuat);
    casing.scale.setScalar(FLARE_SCALE);
    scene.add(casing);

    const back = new THREE.Vector3(0, 0, -1).applyQuaternion(worldQuat);
    const vel = back
        .multiplyScalar(2.2 + Math.random() * 0.8)
        .add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 2.4 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8));
    const rotVel = new THREE.Vector3(
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12
    );
    activeCasings.push({ mesh: casing, vel, rotVel, bounces: 0 });
    gunAudio.playShellBounce();

    for (let i = 0; i < 5; i++) {
        fxSpawn(
            'smoke',
            worldPos.clone(),
            new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.6 + Math.random() * 0.5, (Math.random() - 0.5) * 0.4),
            0.9 + Math.random() * 0.5,
            0.1,
            0x555049,
            { grow: 3.0, fade: 0.4 }
        );
    }
}

function abortFlareReload() {
    const gunData = flareReloadAnim.gunData || heldFlareGunModel.userData;
    flareReloadAnim.active = false;
    flareReloadAnim.phase = 'idle';
    flareReloadAnim.phaseIndex = 0;
    flareReloadAnim.t = 0;
    flareReloadAnim.progress = 0;
    flareReloadAnim.gunData = null;

    if (flareReloadAnim.newShell && !flareReloadAnim.ammoApplied) {
        if (flareReloadAnim.newShell.parent) flareReloadAnim.newShell.parent.remove(flareReloadAnim.newShell);
    }
    flareReloadAnim.newShell = null;
    setFlareHandShellVisible(player, null, false);
    if (gunData && gunData.gun) {
        gunData.gun.reloading = false;
        gunData.gun.breakOpen = 0;
        gunData.gun.spinAngle = 0;
        gunData.gun.spinYaw = 0;
        gunData.gun.barrelTilt = 0;
        applyFlareTransforms(gunData);
    }
    reloadGunTilt = 0;
}

function stepFlareReloadVisual(gunData, st, mesh, entry) {
    const g = gunData.gun;
    const pr = st.progress;

    if (mesh) {
        if (st.phase === 'insert') {
            setFlareHandShellVisible(mesh, entry, true);
        } else if (st.phase === 'snap_close') {
            const shell = getFlareHandShell(mesh, entry);
            if (shell) {
                if (pr < 0.55) {
                    setFlareHandShellVisible(mesh, entry, true);
                    shell.scale.setScalar(FLARE_HAND_SHELL_SCALE);
                } else if (pr < 0.85) {
                    const k = 1 - (pr - 0.55) / 0.3;
                    shell.scale.setScalar(FLARE_HAND_SHELL_SCALE * Math.max(0, k));
                } else {
                    setFlareHandShellVisible(mesh, entry, false);
                }
            }
        } else if (st.phase === 'spin' || st.phase === 'settle') {
            setFlareHandShellVisible(mesh, entry, false);
        }
    }
    switch (st.phase) {
        case 'break_open':
            g.breakOpen = easeOutCubic(pr);
            break;
        case 'eject':
            g.breakOpen = 1;
            break;
        case 'insert':
            g.breakOpen = 1;

            if (st.newShell) {
                const e = easeOutCubic(pr);
                st.newShell.position.z = -0.62 + e * 0.63;
            }
            break;
        case 'snap_close': {
            const e = easeInCubic(pr);
            let v = 1 - e;
            if (pr > 0.86) v = -0.06 * Math.sin(((pr - 0.86) / 0.14) * Math.PI);
            g.breakOpen = v;

            g.spinYaw = pr > 0.6 ? FLARE_SPIN_SIDE_YAW * easeOutCubic((pr - 0.6) / 0.4) : 0;
            break;
        }
        case 'spin': {
            g.breakOpen = 0;
            g.spinYaw = FLARE_SPIN_SIDE_YAW;
            g.spinAngle = -Math.PI * 2 * FLARE_SPIN_TURNS * easeOutCubic(pr);
            break;
        }
        case 'settle':
            g.breakOpen = 0;
            g.spinAngle = 0;
            g.spinYaw = FLARE_SPIN_SIDE_YAW * (1 - easeOutCubic(pr));
            break;
        default:
            break;
    }
    applyFlareTransforms(gunData);
}

function updateFlareReloadAnimation(delta) {
    if (!flareReloadAnim.active) return;
    const gunData = flareReloadAnim.gunData;
    if (!gunData) {
        abortFlareReload();
        return;
    }
    const g = gunData.gun;

    const phase = FLARE_RELOAD_PHASES[flareReloadAnim.phaseIndex];
    flareReloadAnim.t += delta;
    const p = Math.min(1, flareReloadAnim.t / phase.dur);
    flareReloadAnim.progress = p;

    if (phase.name === 'break_open') reloadGunTilt = easeInOutQuad(p) * FLARE_RELOAD_TILT_MAX;
    else if (phase.name === 'eject' || phase.name === 'insert') reloadGunTilt = FLARE_RELOAD_TILT_MAX;
    else if (phase.name === 'snap_close') reloadGunTilt = (1 - easeInOutQuad(p)) * FLARE_RELOAD_TILT_MAX;
    else reloadGunTilt = 0;

    if (phase.name === 'eject' && !flareReloadAnim.ejected && p >= 0.35) {
        flareReloadAnim.ejected = true;
        ejectFlareCasing(gunData);
    }
    if (phase.name === 'insert' && !flareReloadAnim.newShell) {
        const shell = gunData.createFlareShell(false);
        shell.position.set(0, 0.35, -0.62);
        gunData.barrelContent.add(shell);
        flareReloadAnim.newShell = shell;
        playFlareInsertSound();
    }
    if (phase.name === 'insert' && !flareReloadAnim.ammoApplied && p >= 0.92) {
        flareReloadAnim.ammoApplied = true;
        g.magAmmo = Math.max(0, g.magAmmo - 1);
        g.chamber = 'LIVE';
        gunData.loadedShell = flareReloadAnim.newShell;
        updateAmmoUI();
    }
    if (phase.name === 'snap_close' && p >= 0.86 && !flareReloadAnim.closedSound) {
        flareReloadAnim.closedSound = true;
        playFlareSnapCloseSound();
    }
    if (phase.name === 'spin' && !flareReloadAnim.spunSound) {
        flareReloadAnim.spunSound = true;
        playFlareSpinSound();
    }

    stepFlareReloadVisual(gunData, flareReloadAnim, player, null);

    if (p >= 1) {
        flareReloadAnim.phaseIndex++;
        flareReloadAnim.t = 0;
        flareReloadAnim.progress = 0;
        flareReloadAnim.closedSound = flareReloadAnim.phaseIndex > 3 ? flareReloadAnim.closedSound : false;
        if (flareReloadAnim.phaseIndex >= FLARE_RELOAD_PHASES.length) {
            flareReloadAnim.active = false;
            flareReloadAnim.phase = 'idle';
            flareReloadAnim.newShell = null;
            setFlareHandShellVisible(player, null, false);
            g.reloading = false;
            g.spinAngle = 0;
            g.spinYaw = 0;
            g.breakOpen = 0;
            reloadGunTilt = 0;
            applyFlareTransforms(gunData);
            updateAmmoUI();
            return;
        }
        flareReloadAnim.phase = FLARE_RELOAD_PHASES[flareReloadAnim.phaseIndex].name;
    }
}

function getFlareReloadStateFor(mesh, isFlareEquipped) {
    if (!isFlareEquipped) return null;
    if (mesh === player) return flareReloadAnim.active ? flareReloadAnim : null;
    const entry = findRemoteEntryByMesh(mesh);
    if (entry && entry.flareReload && entry.flareReload.active) return entry.flareReload;
    return null;
}

function getFlareReloadLeftHandBlend(st, restPose) {
    const P = FLARE_RELOAD_SHELL_HAND_POSES;
    const pr = Math.min(1, Math.max(0, st.progress));
    switch (st.phase) {
        case 'break_open':
            if (pr < 0.45) return { a: restPose, b: P.barrel_grab, mix: pr / 0.45 };
            return { a: P.barrel_grab, b: P.barrel_open, mix: (pr - 0.45) / 0.55 };
        case 'eject':
            return { a: P.barrel_open, b: P.shell_take, mix: pr };
        case 'insert':
            return { a: P.shell_take, b: P.shell_insert, mix: pr };
        case 'snap_close':
            return { a: P.shell_insert, b: restPose, mix: pr };
        default:
            return { a: restPose, b: restPose, mix: 0 };
    }
}

function applyRifleTransforms(gunData) {
    const g = gunData.gun;

    gunData.boltGroup.position.z = -g.boltProgress * 0.3;

    const handleGroup = gunData.boltGroup.children[gunData.boltGroup.children.length - 1];
    if (handleGroup) handleGroup.rotation.z = g.handleRot;
}
