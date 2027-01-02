function heldThrowableKind() {
    const m = player.userData.heldGun;
    return isThrowableModel(m) ? m.userData.throwKind : null;
}

function heldThrowableModelFor(kind) {
    if (kind === 'molotov') return heldMolotovModel;
    if (kind === 'smoke') return heldSmokeModel;
    if (kind === 'flash') return heldFlashModel;
    if (kind === 'warpstone') return heldWarpStoneModel;
    if (kind === 'satchel') return heldSatchelModel;
    return heldGrenadeModel;
}

function updateHeldMolotovFlame(t) {
    const ud = heldMolotovModel.userData;
    if (!ud.flameMesh) return;
    const f = 1 + Math.sin(t * 21) * 0.12 + Math.sin(t * 13.7) * 0.08;
    ud.flameMesh.scale.set(f, 1.6 * (1.05 - (f - 1) * 0.6), f);
    ud.flameCore.scale.set(f * 0.9, 1.5 * (1.05 - (f - 1) * 0.6), f * 0.9);
}

const throwAnim = { active: false, phase: 'throw', t: 0, progress: 0, released: false, cooldownLeft: 0, kind: null };

function computeThrowStart(kind) {
    const cfg =
        kind === 'molotov'
            ? MOLOTOV
            : kind === 'smoke'
              ? SMOKE
              : kind === 'flash'
                ? FLASH
                : kind === 'satchel'
                  ? SATCHEL
                  : kind === 'warpstone'
                    ? WARP
                    : GRENADE;
    const fwd = new THREE.Vector3(
        Math.sin(state.yaw) * Math.cos(state.pitch),
        Math.sin(state.pitch),
        Math.cos(state.yaw) * Math.cos(state.pitch)
    );
    const right = new THREE.Vector3(Math.sin(state.yaw - Math.PI / 2), 0, Math.cos(state.yaw - Math.PI / 2));
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT - 0.1, 0));
    const pos = eye
        .clone()
        .addScaledVector(fwd, 0.55)
        .addScaledVector(right, 0.18)
        .add(new THREE.Vector3(0, -0.05, 0));

    raycaster.set(eye, pos.clone().sub(eye).normalize());
    const wallHits = raycaster.intersectObjects(collidableMeshes, false);
    const dist = pos.distanceTo(eye);
    if (wallHits.length > 0 && wallHits[0].distance < dist) {
        pos.copy(eye).addScaledVector(pos.clone().sub(eye).normalize(), Math.max(0.1, wallHits[0].distance - 0.15));
    }
    const vel = fwd.clone().multiplyScalar(cfg.throwSpeed);
    vel.y += cfg.throwUp;

    vel.x += Math.sin(state.yaw) * state.moveForward * 1.5;
    vel.z += Math.cos(state.yaw) * state.moveForward * 1.5;
    return { pos, vel };
}

function tryThrow(noCook) {
    const kind = heldThrowableKind();
    if (!kind) return;
    if (throwAnim.active || throwAnim.cooldownLeft > 0) return;
    if (throwableAmmo[kind] <= 0) {
        gunAudio.playDryClick();
        return;
    }
    const hasPinPull = !!(THROWABLE_CONFIG[kind] && THROWABLE_CONFIG[kind].hasPinPull);
    throwAnim.active = true;
    throwAnim.phase = hasPinPull ? 'pin' : 'throw';
    throwAnim.t = 0;
    throwAnim.progress = 0;
    throwAnim.released = false;
    throwAnim.kind = kind;

    throwAnim.cooking = kind !== 'warpstone' && !noCook; // 押している間は振りかぶったまま狙う。放すと投げる(グレネードは導火線が進む)
    throwAnim.cookStart = performance.now();
    throwAnim.cooked = 0;
    if (kind === 'grenade')
        setTimeout(() => {
            if (throwAnim.active && throwAnim.kind === 'grenade') gunAudio.playMechanicalSnap(false);
        }, 120);

    throwAnim.cooldownLeft = hasPinPull
        ? PIN_PULL_ANIM.duration + THROW_ANIM.duration + THROW_ANIM.cooldownAfter
        : THROW_ANIM.duration + THROW_ANIM.cooldownAfter;
    if (hasPinPull) {
        resetSmokeGrenadePinVisual(heldThrowableModelFor(kind));
        gunAudio.playMechanicalSnap(true);
    } else {
        gunAudio.playMechanicalSnap(true);
    }
}

function updateThrowAnim(delta) {
    updateGrenadeRegen(delta);
    if (throwAnim.cooldownLeft > 0) throwAnim.cooldownLeft = Math.max(0, throwAnim.cooldownLeft - delta);
    if (!throwAnim.active) return;

    if (heldThrowableKind() !== throwAnim.kind || pvp.isDown) {
        if (throwAnim.kind === 'grenade') setProjectileTint({ mesh: heldThrowableModelFor('grenade') }, 0x000000, 0);
        throwAnim.active = false;
        throwAnim.progress = 0;
        throwAnim.phase = 'throw';
        throwAnim.cooking = false;
        return;
    }
    throwAnim.t += delta;

    if (throwAnim.phase === 'pin') {
        throwAnim.progress = Math.min(1, throwAnim.t / PIN_PULL_ANIM.duration);
        updateSmokeGrenadePinVisual(heldThrowableModelFor(throwAnim.kind), throwAnim.progress);
        if (throwAnim.progress >= 1) {
            throwAnim.phase = 'throw';
            throwAnim.t = 0;
            throwAnim.progress = 0;
            gunAudio.playMechanicalSnap(true);
        }
        return;
    }

    if (throwAnim.kind === 'grenade') {
        throwAnim.cooked = (performance.now() - throwAnim.cookStart) / 1000;
        const held = heldThrowableModelFor('grenade');
        if (throwAnim.cooking || !throwAnim.released) {
            const blink = Math.sin(throwAnim.cooked * (10 + (throwAnim.cooked / GRENADE.fuse) * 40)) > 0.6;
            setProjectileTint({ mesh: held }, blink ? 0xff3b3b : 0x000000, blink ? 0.9 : 0);
        }
        if (!throwAnim.released && throwAnim.cooked >= GRENADE.fuse) {
            explodeCookedGrenadeInHand();
            return;
        }
    }

    if (throwAnim.cooking && throwAnim.t > GRENADE.cookHoldT) {
        throwAnim.t = GRENADE.cookHoldT;
        throwAnim.cooldownLeft = THROW_ANIM.duration + THROW_ANIM.cooldownAfter;
    }
    throwAnim.progress = Math.min(1, throwAnim.t / THROW_ANIM.duration);
    if (!throwAnim.released && throwAnim.t >= THROW_ANIM.releaseTime) {
        throwAnim.released = true;
        releaseThrowable(throwAnim.kind);
    }
    if (throwAnim.progress >= 1) {
        throwAnim.active = false;
        throwAnim.progress = 0;
        throwAnim.phase = 'throw';

        if (
            throwableAmmo[throwAnim.kind] <= 0 &&
            heldThrowableKind() === throwAnim.kind &&
            throwAnim.kind !== 'satchel'
        ) {
            const slot = currentHotbarSlot;
            if (slot >= 0) {
                equipAnim.pendingSlot = -1;
                equipHotbarSlot(slot);
            }
        }
    }
}

function releaseThrowable(kind) {
    if (throwableAmmo[kind] <= 0) return;
    throwableAmmo[kind]--;
    const { pos, vel } = computeThrowStart(kind);
    const proj = spawnProjectile(kind, pos, vel, localPlayerId, true);

    const cooked = kind === 'grenade' ? Math.min(GRENADE.fuse - 0.05, Math.max(0, throwAnim.cooked || 0)) : 0;
    if (cooked > 0) proj.life = cooked;
    if (kind === 'grenade') setProjectileTint({ mesh: heldThrowableModelFor('grenade') }, 0x000000, 0);

    const held = heldThrowableModelFor(kind);
    held.visible = false;
    renderSlotBarIcons();
    updateAmmoUI();
    crosshairKick = 6;
    broadcastEvent('throw', kind, {
        px: +pos.x.toFixed(3),
        py: +pos.y.toFixed(3),
        pz: +pos.z.toFixed(3),
        vx: +vel.x.toFixed(3),
        vy: +vel.y.toFixed(3),
        vz: +vel.z.toFixed(3),
        ck: cooked > 0 ? +cooked.toFixed(2) : null,
    });
}

// 投げる前の予測線: 実物と同じ stepProjectile で飛ばした通り道に玉を並べ、落ちる所に輪を置く。自分にだけ見える
var throwAim = { on: false, dots: null, ring: null, n: 0, tick: 0 };
const _taM = new THREE.Matrix4(),
    _taQ = new THREE.Quaternion(),
    _taS = new THREE.Vector3(),
    _taV = new THREE.Vector3();
function throwAimPath(kind) {
    const s = computeThrowStart(kind),
        p = { kind, pos: s.pos, vel: s.vel, life: 0, spin: new THREE.Vector3(), isLocalOwner: false },
        pts = [s.pos.clone()],
        dt = 1 / 60;
    const stop = kind === 'molotov' || kind === 'smoke' || kind === 'satchel',
        fuse =
            kind === 'grenade'
                ? Math.max(0.1, GRENADE.fuse - throwAnim.cooked - (THROW_ANIM.releaseTime - GRENADE.cookHoldT))
                : kind === 'flash'
                  ? FLASH.fuse
                  : 4;
    for (let t = 0; t < fuse; t += dt) {
        const r = stepProjectile(p, dt);
        p.life += dt;
        pts.push(p.pos.clone());
        if (stop && r.collided) break;
        if (r.collided && p.vel.lengthSq() < 0.3) break;
        if (p.pos.y < -60) break;
    }
    return pts;
}

function updateThrowAim() {
    const A = throwAim,
        on =
            throwAnim.active &&
            throwAnim.cooking &&
            !pvp.isDown &&
            performance.now() - throwAnim.cookStart > 130 &&
            !isFrozenSelf();
    if (!on) {
        if (A.on) {
            A.on = false;
            A.dots.visible = A.ring.visible = false;
        }
        return;
    }
    if (!A.dots) {
        const mat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            fog: false,
            toneMapped: false,
            depthTest: false,
            transparent: true,
        });
        A.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mat, 90);
        A.ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.3, 0.028, 6, 28),
            new THREE.MeshBasicMaterial({
                color: 0x00baff,
                fog: false,
                toneMapped: false,
                depthTest: false,
                transparent: true,
            })
        );
        A.ring.geometry.rotateX(Math.PI / 2);
        for (const m of [A.dots, A.ring]) {
            m.renderOrder = 60;
            m.frustumCulled = false;
            /* 手や武器に隠れないように、最後に上から描く */ m.raycast = () => {};
            m.userData.noCull = true;
            scene.add(m);
        }
    }
    if (A.on && (A.tick ^= 1)) return; // 2コマに1回で足りる
    A.on = true;
    const P = throwAimPath(throwAnim.kind),
        D = A.dots,
        cam = camera.getWorldPosition(_taV);
    let n = 0,
        left = 0.5;
    for (let i = 1; i < P.length && n < 90; i++) {
        // 0.42mごとに1つ
        const L = P[i - 1].distanceTo(P[i]);
        let a = left;
        while (a <= L && n < 90) {
            _taS.copy(P[i - 1]).lerp(P[i], a / L);
            const d = _taS.distanceTo(cam);
            if (d > 0.7) {
                const r = Math.max(0.018, Math.min(0.075, d * 0.0052));
                _taM.makeScale(r, r, r).setPosition(_taS);
                D.setMatrixAt(n++, _taM);
            }
            a += 0.42;
        }
        left = a - L;
    }
    D.count = n;
    D.instanceMatrix.needsUpdate = true;
    D.visible = n > 0;
    const e = P[P.length - 1];
    A.ring.position.copy(e);
    A.ring.position.y -= PROJ_RADIUS - 0.03;
    A.ring.scale.setScalar(Math.max(1, Math.min(2.2, e.distanceTo(cam) * 0.08)));
    A.ring.visible = true;
}

function releaseGrenadeCook() {
    if (throwAnim.active && throwAnim.cooking) throwAnim.cooking = false;
}

function explodeCookedGrenadeInHand() {
    const kind = 'grenade';
    throwAnim.cooking = false;
    if (throwableAmmo[kind] <= 0) {
        throwAnim.active = false;
        return;
    }
    throwableAmmo[kind]--;
    const { pos } = computeThrowStart(kind);
    const held = heldThrowableModelFor(kind);
    setProjectileTint({ mesh: held }, 0x000000, 0);
    held.visible = false;
    explodeGrenade(pos.clone(), localPlayerId, true);
    broadcastEvent('detonate', 'grenade', { px: +pos.x.toFixed(3), py: +pos.y.toFixed(3), pz: +pos.z.toFixed(3) });
    throwAnim.active = false;
    throwAnim.progress = 0;
    throwAnim.phase = 'throw';
    throwAnim.released = false;
    throwAnim.cooldownLeft = THROW_ANIM.cooldownAfter + 0.3;
    renderSlotBarIcons();
    updateAmmoUI();
    if (throwableAmmo[kind] <= 0 && heldThrowableKind() === kind) {
        const slot = currentHotbarSlot;
        if (slot >= 0) {
            equipAnim.pendingSlot = -1;
            equipHotbarSlot(slot);
        }
    }
}

function restoreHeldThrowableVisual() {
    const kind = heldThrowableKind();
    if (!kind) return;
    const held = heldThrowableModelFor(kind);
    held.visible = throwableAmmo[kind] > 0 && !(throwAnim.active && throwAnim.released);

    if (held.visible && (kind === 'smoke' || kind === 'flash')) resetSmokeGrenadePinVisual(held);
}

const projectiles = [];
const PROJ_GRAVITY = -19;
const PROJ_RADIUS = 0.13;

let satchelIdSeq = 1;

function spawnProjectile(kind, pos, vel, ownerId, isLocalOwner) {
    const model =
        kind === 'rpg'
            ? buildRpgRocketModel()
            : kind === 'freeze'
              ? buildCoolerOrbModel()
              : kind === 'exo'
                ? buildExoOrbModel()
                : kind === 'launcher'
                  ? buildGlShellModel()
                  : kind === 'flare'
                    ? buildFlareProjectileModel()
                    : kind === 'molotov'
                      ? buildMolotovModel()
                      : kind === 'smoke'
                        ? buildSmokeGrenadeModel()
                        : kind === 'flash'
                          ? buildFlashbangModel()
                          : kind === 'warpstone'
                            ? buildWarpStoneModel(true)
                            : kind === 'satchel'
                              ? buildSatchelModel(true)
                              : buildGrenadeModel();

    if ((kind === 'smoke' || kind === 'flash') && model.userData.pinGroup) model.userData.pinGroup.visible = false;
    if (kind === 'rpg') wsfHead(model.children[0], wskOfAny(ownerId, kind));
    if (wskCan(kind) && WEAPON_CATEGORY_OF[kind] === 'utility') {
        const q = wskOfAny(ownerId, kind);
        if (q) wskApply(model, kind, q);
    } // 投げた後も、手に持っていた時と同じ柄
    model.position.copy(pos);
    scene.add(model);
    const p = {
        kind,
        mesh: model,
        pos: pos.clone(),
        vel: vel.clone(),
        life: 0,

        gravityScale:
            kind === 'flare'
                ? FLARE.gravityScale
                : kind === 'rpg'
                  ? 0
                  : kind === 'launcher'
                    ? GL.shellGravityScale
                    : kind === 'freeze'
                      ? COOLER.gravityScale
                      : kind === 'warpstone'
                        ? WARP.gravityScale
                        : kind === 'exo'
                          ? 0
                          : 1,

        light: null,
        ownerId,
        isLocalOwner,
        spin: new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 9),
        settled: false,
        mode: gameMode,
    };
    if (kind === 'satchel') p.satchelId = satchelIdSeq++;
    if (kind === 'freeze') {
        p.spin.set(0.6, 1.4, 0.3);
        p.prevPos = pos.clone();
    }
    if (kind === 'exo') {
        p.spin.set(1.1, 1.7, 0.6);
        p.prevPos = pos.clone();
        p.originPos = pos.clone();
    }
    if (kind === 'warpstone') {
        p.spin.set(1.2, 2.0, 0.7);
        makeWarpTrail(p);
    }
    if (kind === 'rpg' || kind === 'launcher') {
        p.spin.set(0, 0, 0);
        model.lookAt(pos.clone().add(vel));
        p.prevPos = pos.clone();
    }
    projectiles.push(p);
    return p;
}

function activeCollidersNow() {
    return gameMode === 'lobby' ? lobbyColliders : gameMode === 'duelArena' ? duelColliders : colliders;
}

function stepProjectile(p, dt) {
    let collided = false;

    const steps = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / steps;
    const cols = activeCollidersNow();
    for (let s = 0; s < steps; s++) {
        const gs =
            p.kind === 'freeze' && p.life < COOLER.straightSec ? 0 : p.gravityScale === undefined ? 1 : p.gravityScale;
        p.vel.y += PROJ_GRAVITY * gs * h;
        const np = p.pos.clone().addScaledVector(p.vel, h);

        if (p.kind === 'satchel' && p.isLocalOwner) {
            const shieldHit = findSatchelShieldHit(p, np);
            if (shieldHit) {
                p.pos.copy(np);
                return { collided: true, axis: null, top: false, shield: shieldHit };
            }
        }

        for (const c of cols) {
            if (
                np.x > c.minX - PROJ_RADIUS &&
                np.x < c.maxX + PROJ_RADIUS &&
                np.y > c.minY - PROJ_RADIUS &&
                np.y < c.maxY + PROJ_RADIUS &&
                np.z > c.minZ - PROJ_RADIUS &&
                np.z < c.maxZ + PROJ_RADIUS
            ) {
                const prev = p.pos;
                const inX = prev.x > c.minX - PROJ_RADIUS && prev.x < c.maxX + PROJ_RADIUS;
                const inY = prev.y > c.minY - PROJ_RADIUS && prev.y < c.maxY + PROJ_RADIUS;
                const inZ = prev.z > c.minZ - PROJ_RADIUS && prev.z < c.maxZ + PROJ_RADIUS;
                let hitAxis = 'y';
                if (!inX) hitAxis = 'x';
                else if (!inZ) hitAxis = 'z';
                else if (!inY) hitAxis = 'y';
                else {
                    const dx = Math.min(np.x - (c.minX - PROJ_RADIUS), c.maxX + PROJ_RADIUS - np.x);
                    const dy = Math.min(np.y - (c.minY - PROJ_RADIUS), c.maxY + PROJ_RADIUS - np.y);
                    const dz = Math.min(np.z - (c.minZ - PROJ_RADIUS), c.maxZ + PROJ_RADIUS - np.z);
                    hitAxis = dx <= dy && dx <= dz ? 'x' : dy <= dz ? 'y' : 'z';
                }
                collided = true;

                if (
                    p.kind === 'molotov' ||
                    p.kind === 'smoke' ||
                    p.kind === 'satchel' ||
                    p.kind === 'flare' ||
                    p.kind === 'rpg' ||
                    p.kind === 'launcher' ||
                    p.kind === 'freeze' ||
                    p.kind === 'exo' ||
                    p.kind === 'warpstone'
                ) {
                    p.pos.copy(np);
                    return { collided: true, axis: hitAxis, top: false };
                }
                if (hitAxis === 'x') {
                    p.vel.x = -p.vel.x * GRENADE.bounce;
                    p.vel.z *= GRENADE.friction;
                    np.x = p.pos.x;
                } else if (hitAxis === 'z') {
                    p.vel.z = -p.vel.z * GRENADE.bounce;
                    p.vel.x *= GRENADE.friction;
                    np.z = p.pos.z;
                } else {
                    p.vel.y = -p.vel.y * GRENADE.bounce;
                    p.vel.x *= GRENADE.friction;
                    p.vel.z *= GRENADE.friction;

                    if (prev.y >= c.maxY) np.y = c.maxY + PROJ_RADIUS + 0.001;
                    else np.y = c.minY - PROJ_RADIUS - 0.001;
                }
                p.spin.multiplyScalar(0.7);
            }
        }

        if (gameMode === 'lobby' && lbaWall(np.x, np.z, np.y) && !lbaWall(p.pos.x, p.pos.z, p.pos.y)) {
            // ロビーの壁は箱の一覧に無いので、床の表で見る
            collided = true;
            const ax = lbaWall(np.x, p.pos.z, np.y),
                az = lbaWall(p.pos.x, np.z, np.y);
            if (p.kind !== 'frag' && p.kind !== 'grenade') {
                np.x = p.pos.x;
                np.z = p.pos.z;
                p.pos.copy(np);
                return { collided: true, axis: ax ? 'x' : 'z', top: false };
            }
            if (ax || !az) {
                p.vel.x *= -GRENADE.bounce;
                np.x = p.pos.x;
            }
            if (az || !ax) {
                p.vel.z *= -GRENADE.bounce;
                np.z = p.pos.z;
            }
        }
        const floorY = (gameMode === 'lobby' ? lbaFloor(np.x, np.z, np.y) : floorBaseAt(np.x, np.z)) + PROJ_RADIUS;
        if (np.y < floorY) {
            collided = true;
            if (
                p.kind === 'molotov' ||
                p.kind === 'smoke' ||
                p.kind === 'satchel' ||
                p.kind === 'flare' ||
                p.kind === 'rpg' ||
                p.kind === 'launcher' ||
                p.kind === 'freeze' ||
                p.kind === 'exo' ||
                p.kind === 'warpstone'
            ) {
                np.y = floorY;
                p.pos.copy(np);
                return { collided: true, axis: 'y', top: true };
            }
            np.y = floorY;
            p.vel.y = -p.vel.y * GRENADE.bounce;
            p.vel.x *= GRENADE.friction;
            p.vel.z *= GRENADE.friction;
            if (Math.abs(p.vel.y) < 1.2) p.vel.y = 0;
            p.spin.multiplyScalar(0.6);
        }
        p.pos.copy(np);
    }
    return { collided, axis: null, top: false };
}

function updateProjectiles(delta) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];

        if (p.mode !== gameMode) {
            scene.remove(p.mesh);
            if (p.light) {
                releasePoolLight(p.light);
                p.light = null;
            }
            projectiles.splice(i, 1);
            continue;
        }
        p.life += delta;

        const r = stepProjectile(p, delta);
        snxBounce(p, r);
        p.mesh.position.copy(p.pos);
        p.mesh.rotation.x += p.spin.x * delta;
        p.mesh.rotation.y += p.spin.y * delta;
        p.mesh.rotation.z += p.spin.z * delta;
        if (p.kind === 'molotov') updateProjectileFlame(p);

        if (p.kind === 'warpstone') {
            if (r.collided || p.life > WARP.maxLife) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                if (p.isLocalOwner && r.collided) warpOwnerArrive(p);
            }
            continue;
        }
        if (p.kind === 'freeze') {
            const hit = updateCoolerOrb(p, r, delta);
            if (hit) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                if (p.isLocalOwner) {
                    shatterCoolerOrb(hit.pos, p.ownerId, true, hit.direct);
                    broadcastEvent('detonate', 'cooler', {
                        px: +hit.pos.x.toFixed(3),
                        py: +hit.pos.y.toFixed(3),
                        pz: +hit.pos.z.toFixed(3),
                    });
                }
            }
            continue;
        }
        if (p.kind === 'exo') {
            const botDirect =
                !p.isLocalOwner && isDuelBotId(p.ownerId) ? botProjectileDirect(p, EXO.directRadius) : null;
            let hit = updateExoOrb(p, r, delta);
            if (botDirect) hit = botDirect;
            if (hit) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                if (p.isLocalOwner) {
                    burstExoOrb(hit.pos, p.ownerId, true, hit.direct, p.originPos);
                    broadcastEvent('detonate', 'exogun', {
                        px: +hit.pos.x.toFixed(3),
                        py: +hit.pos.y.toFixed(3),
                        pz: +hit.pos.z.toFixed(3),
                    });
                } else if (isDuelBotId(p.ownerId)) botProjectileImpact(p, hit);
            }
            continue;
        }
        if (p.kind === 'launcher') {
            const botDirect =
                !p.isLocalOwner && isDuelBotId(p.ownerId) ? botProjectileDirect(p, GL.directHitRadius) : null;
            let hit = updateGlShell(p, r);
            if (botDirect) hit = botDirect;
            if (hit) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                if (p.isLocalOwner) {
                    explodeGl(hit.pos, p.ownerId, true, hit.direct);
                    broadcastEvent('detonate', 'launcher', {
                        px: +hit.pos.x.toFixed(3),
                        py: +hit.pos.y.toFixed(3),
                        pz: +hit.pos.z.toFixed(3),
                    });
                } else if (isDuelBotId(p.ownerId)) botProjectileImpact(p, hit);
            }
            continue;
        }
        if (p.kind === 'rpg') {
            const botDirect =
                !p.isLocalOwner && isDuelBotId(p.ownerId) ? botProjectileDirect(p, RPG7_CONFIG.directHitRadius) : null;
            let hit = updateRpgRocket(p, r, delta);
            if (botDirect) hit = botDirect;
            if (hit) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                if (p.isLocalOwner) {
                    explodeRpg(hit.pos, p.ownerId, true, hit.direct);
                    broadcastEvent('detonate', 'rpg', {
                        px: +hit.pos.x.toFixed(3),
                        py: +hit.pos.y.toFixed(3),
                        pz: +hit.pos.z.toFixed(3),
                    });
                } else if (isDuelBotId(p.ownerId)) botProjectileImpact(p, hit);
            }
            continue;
        }

        if (p.kind === 'flare') {
            updateFlareProjectileVisual(p, delta);

            const hitBody = p.isLocalOwner ? findFlareDirectHit(p) : false;
            if (r.collided || hitBody || p.life > FLARE.maxLife) {
                scene.remove(p.mesh);
                if (p.light) {
                    releasePoolLight(p.light);
                    p.light = null;
                }
                projectiles.splice(i, 1);
                igniteFlareZone(p.pos.clone(), p.ownerId, p.isLocalOwner);
                if (p.isLocalOwner)
                    broadcastEvent('detonate', 'flaregun', {
                        px: +p.pos.x.toFixed(3),
                        py: +p.pos.y.toFixed(3),
                        pz: +p.pos.z.toFixed(3),
                    });
            }
            continue;
        }

        if (p.kind === 'molotov') {
            if (r.collided || p.life > 8) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                shatterMolotov(p.pos.clone(), p.ownerId, p.isLocalOwner);
                if (p.isLocalOwner)
                    broadcastEvent('detonate', 'molotov', {
                        px: +p.pos.x.toFixed(3),
                        py: +p.pos.y.toFixed(3),
                        pz: +p.pos.z.toFixed(3),
                    });
            }
        } else if (p.kind === 'smoke') {
            if (r.collided || p.life > 8) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                popSmokeGrenade(p.pos.clone(), p.ownerId, p.isLocalOwner);
                if (p.isLocalOwner)
                    broadcastEvent('detonate', 'smoke', {
                        px: +p.pos.x.toFixed(3),
                        py: +p.pos.y.toFixed(3),
                        pz: +p.pos.z.toFixed(3),
                    });
            }
        } else if (p.kind === 'flash') {
            if (p.isLocalOwner && p.life >= FLASH.fuse) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                popFlashbang(p.pos.clone(), p.ownerId, true);
                broadcastEvent('detonate', 'flash', {
                    px: +p.pos.x.toFixed(3),
                    py: +p.pos.y.toFixed(3),
                    pz: +p.pos.z.toFixed(3),
                });
            } else if (!p.isLocalOwner && isDuelBotId(p.ownerId) && p.life >= FLASH.fuse) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                popFlashbang(p.pos.clone(), p.ownerId, false);
            } else if (!p.isLocalOwner && p.life >= FLASH.fuse + 2.0) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
            }
        } else if (p.kind === 'satchel') {
            if (r.collided || p.life > 8) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                const placeExtra = { px: +p.pos.x.toFixed(3), py: +p.pos.y.toFixed(3), pz: +p.pos.z.toFixed(3) };
                const stuck = r.shield
                    ? attachSatchelToShield(
                          r.shield.playerId,
                          r.shield.slot,
                          r.shield.local,
                          r.shield.face,
                          p.ownerId,
                          p.isLocalOwner,
                          p.satchelId
                      )
                    : null;
                if (stuck) {
                    placeExtra.sh = r.shield.playerId;
                    placeExtra.ss = r.shield.slot;
                    placeExtra.sl = [+stuck.host.local.x.toFixed(3), +stuck.host.local.y.toFixed(3)];
                    placeExtra.sf = stuck.host.face;
                } else {
                    placeSatchel(p.pos.clone(), p.ownerId, p.isLocalOwner, !p.isLocalOwner, p.satchelId);
                }
                if (p.isLocalOwner) broadcastEvent('place', 'satchel', placeExtra);
            }
        } else {
            const t = p.life / GRENADE.fuse;
            const blink = Math.sin(p.life * (10 + t * 40)) > 0.6;
            setProjectileTint(p, blink ? 0xff3b3b : 0x000000, blink ? 0.9 : 0);
            if (p.life >= GRENADE.fuse) {
                scene.remove(p.mesh);
                projectiles.splice(i, 1);
                explodeGrenade(p.pos.clone(), p.ownerId, p.isLocalOwner);
                if (p.isLocalOwner)
                    broadcastEvent('detonate', 'grenade', {
                        px: +p.pos.x.toFixed(3),
                        py: +p.pos.y.toFixed(3),
                        pz: +p.pos.z.toFixed(3),
                    });
            }
        }
    }
}

function setProjectileTint(p, hex, amt) {
    p.mesh.traverse((o) => {
        if (o.isMesh && o.material && o.material.emissive) {
            o.material.emissive.setHex(hex);
            o.material.emissiveIntensity = amt;
        }
    });
}

function updateProjectileFlame(p) {
    const ud = p.mesh.userData;
    if (!ud.flameMesh) return;
    const f = 1 + Math.sin(p.life * 30) * 0.18;
    ud.flameMesh.scale.set(f, 1.8 * (1.08 - (f - 1)), f);
}
