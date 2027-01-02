const BULLET_IMPACT_SOUND_RANGE = 38;
function playBulletImpactSound(point, isFlesh, hit) {
    if (snxImpact(point, isFlesh, hit)) return;
    const dist = player.position.distanceTo(point);
    if (dist > BULLET_IMPACT_SOUND_RANGE) return;
    const vol = Math.pow(1 - dist / BULLET_IMPACT_SOUND_RANGE, 1.6) * (isFlesh ? 0.5 : 0.34);
    if (vol < 0.01) return;
    gunAudio.init();
    const ctx = gunAudio.ctx;
    const now = ctx.currentTime;
    const dur = isFlesh ? 0.11 : 0.07;

    const noise = ctx.createBufferSource();
    noise.buffer = getSfxNoise(ctx, isFlesh ? 'impactFlesh' : 'impactHard', dur, sfxDecay(0.22));
    const filter = ctx.createBiquadFilter();
    filter.type = isFlesh ? 'lowpass' : 'bandpass';
    filter.frequency.value = isFlesh ? 520 : 2600;
    filter.Q.value = isFlesh ? 0.8 : 2.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(gunAudio.destination);
    noise.start(now);

    if (!isFlesh) {
        const osc = ctx.createOscillator();
        const og = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1800 + Math.random() * 900, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.05);
        og.gain.setValueAtTime(vol * 0.5, now);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.connect(og);
        og.connect(gunAudio.destination);
        osc.start(now);
        osc.stop(now + 0.06);
    }
}

function spawnBulletImpact(point, color, hit, vel) {
    playBulletImpactSound(point, false, hit);
    impBurst(point, color, hit, vel);
}

function spawnBulletFleshImpact(point) {
    playBulletImpactSound(point, true);
    for (let i = 0; i < 4; i++) {
        const d = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.6 + 0.2, Math.random() - 0.5)
            .normalize()
            .multiplyScalar(1.6 + Math.random() * 2.0);
        fxSpawn('spark', point, d, 0.2 + Math.random() * 0.1, 0.045, 0xd8322a, {
            grow: 0.5,
            drag: 2.6,
            gravity: -10,
            fade: 1,
        });
    }
}

// 速すぎて曳光弾が映らない弾は、消える時に、通った線を少しの間だけ残す(cfg.streak = 残す秒数)
var bulletStreaks = [];
function bulletStreak(b, c) {
    if (!cfg.tracer) return;
    const end = b.hitAt || b.pos,
        L = b.org.distanceTo(end),
        skip = Math.min(2.5, L * 0.35);
    if (L < 1) return; // 銃口のすぐ前は空ける(一人称で画面をふさがないように)
    const m = createBulletTracer(c),
        d = _streakV
            .copy(end)
            .sub(b.org)
            .multiplyScalar(1 / L);
    m.scale.y = L - skip;
    m.position.copy(b.org).addScaledVector(d, (L + skip) / 2);
    m.quaternion.setFromUnitVectors(_streakUp, d);
    scene.add(m);
    bulletStreaks.push({ m, t: 0, d: c.streak, o: m.material.opacity, w: c.tracerRadius });
}
const _streakV = new THREE.Vector3(),
    _streakUp = new THREE.Vector3(0, 1, 0);
function updateBulletStreaks(delta) {
    for (let i = bulletStreaks.length - 1; i >= 0; i--) {
        const s = bulletStreaks[i];
        s.t += delta;
        const k = 1 - s.t / s.d;
        if (k <= 0) {
            scene.remove(s.m);
            s.m.material.dispose();
            bulletStreaks.splice(i, 1);
            continue;
        }
        s.m.material.opacity = s.o * k;
        s.m.scale.x = s.m.scale.z = s.w * (0.35 + 0.65 * k);
    }
}

function removeBullet(i) {
    const b = bullets[i],
        cfg = bulletConfigOf(b.weaponKind);
    if (cfg.streak && b.traveled > 0 && b.mode === gameMode) bulletStreak(b, cfg);
    scene.remove(b.tracer);
    if (b.tracer.material) b.tracer.material.dispose();
    bullets.splice(i, 1);
}

function updateBullets(delta) {
    updateBulletStreaks(delta);
    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        if (b.mode !== gameMode) {
            if (b.isLocalOwner && b.pelletGroup) resolvePelletHit(b.pelletGroup, null);
            if (b.isLocalOwner && b.weaponKind === 'lanceThrow') lanceReturnToHand();
            removeBullet(i);
            continue;
        }

        b.prev.copy(b.pos);
        b.vel.y += b.gravity * delta;
        b.pos.addScaledVector(b.vel, delta);
        const step = b.prev.distanceTo(b.pos);
        b.traveled += step;
        snxWhiz(b);

        if (b.isLocalOwner) {
            const hit = findBulletHit(b.prev, b.pos, b.weaponKind),
                jp = b.weaponKind === 'lanceThrow' ? null : jumpPadRay(b.prev, hit ? hit.point : b.pos);
            if (jp) {
                b.hitAt = jp.point;
                spawnBulletImpact(jp.point, 0x6cf0ff);
                jumpPadHurt(
                    jp.pad,
                    computeWeaponDamage(b.weaponKind, 'body', b.traveled - step + jp.d) * (b.pellets || 1),
                    true,
                    jp.point
                );
                if (b.pelletGroup) resolvePelletHit(b.pelletGroup, null);
                removeBullet(i);
                continue;
            }
            if (hit) {
                b.hitAt = hit.point;

                if (b.weaponKind === 'crossbow') crossbowRevealAt(hit.point);

                const hitDist = b.traveled - step + hit.distance;
                if (b.weaponKind === 'gunbladeShot' && (hit.kind === 'player' || hit.kind === 'dummy'))
                    gunbladeShotHit();
                if (hit.kind === 'player') {
                    spawnBulletFleshImpact(hit.point);
                    if (b.pelletGroup) {
                        resolvePelletHit(b.pelletGroup, {
                            kind: 'player',
                            target: hit.remoteId,
                            part: hit.part,
                            weaponKind: b.weaponKind,
                            distance: hitDist,
                        });
                    } else {
                        applyDamageToRemotePlayer(hit.remoteId, hit.part, b.weaponKind, hitDist, b.pellets);
                    }
                    if (b.weaponKind === 'lanceThrow') lanceLandLocal(hit.point, b.vel, true);
                } else if (hit.kind === 'dummy') {
                    spawnBulletFleshImpact(hit.point);
                    if (b.pelletGroup) {
                        resolvePelletHit(b.pelletGroup, {
                            kind: 'dummy',
                            target: hit.dummy,
                            part: hit.part,
                            weaponKind: b.weaponKind,
                            distance: hitDist,
                        });
                    } else {
                        applyDamageToDummy(hit.dummy, hit.part, b.weaponKind, hitDist, b.pellets);
                    }
                    if (b.weaponKind === 'lanceThrow') lanceLandLocal(hit.point, b.vel, true);
                } else {
                    spawnBulletImpact(hit.point, bulletConfigOf(b.weaponKind).color, hit, b.vel);
                    if (b.weaponKind === 'dagger') daggerStickAt(hit.point, b.vel);
                    if (b.weaponKind === 'nailgun') vtNailStick(hit.point, b.vel, b.ownerId);
                    if (b.weaponKind === 'lanceThrow') lanceLandLocal(hit.point, b.vel, false);
                    if (b.pelletGroup) resolvePelletHit(b.pelletGroup, null);
                }
                removeBullet(i);
                continue;
            }
        } else {
            const hit = findBulletHit(b.prev, b.pos, null),
                jp =
                    b.weaponKind === 'lanceThrow'
                        ? null
                        : jumpPadRay(b.prev, hit && hit.kind === 'wall' ? hit.point : b.pos);
            if (jp) {
                b.hitAt = jp.point;
                spawnBulletImpact(jp.point, 0x6cf0ff);
                jumpPadHurt(
                    jp.pad,
                    computeWeaponDamage(b.weaponKind, 'body', b.traveled - step + jp.d) * (b.pellets || 1),
                    false
                );
                removeBullet(i);
                continue;
            }
            if (hit && hit.kind === 'wall') {
                b.hitAt = hit.point;
                spawnBulletImpact(hit.point, bulletConfigOf(b.weaponKind).color, hit, b.vel);
                if (b.weaponKind === 'dagger') daggerStickAt(hit.point, b.vel);
                if (b.weaponKind === 'nailgun') vtNailStick(hit.point, b.vel, b.ownerId);
                removeBullet(i);
                continue;
            }
        }

        if (b.traveled >= b.range) {
            if (b.isLocalOwner && b.weaponKind === 'lanceThrow') lanceLandLocal(b.pos, b.vel, true);
            if (b.isLocalOwner && b.pelletGroup) resolvePelletHit(b.pelletGroup, null);
            removeBullet(i);
            continue;
        }

        const dir = b.vel.clone().normalize();
        const full = b.tracer.userData.tracerLen;
        if (b.len === undefined) b.len = b.tracer.scale.y;
        const len = full || Math.min(b.len, b.traveled);
        if (!full) b.tracer.scale.y = Math.max(0.01, len); // 尾は、銃口より後ろへ伸ばさない
        b.tracer.visible = cfg.tracer || !!full;
        b.tracer.position.copy(b.pos).addScaledVector(dir, -len * 0.5);

        b.tracer.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    }
}

function computeMuzzleWorldPos(gunData) {
    gunData.muzzleLightHost.updateMatrixWorld(true);
    return gunData.muzzleLightHost.localToWorld(gunData.muzzleLightLocalPos.clone());
}

function fireBulletShot(gunData, weaponKind, extraSpread, pellets) {
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const spread = adminState.nospread ? 0 : currentSpreadAngle(weaponKind) + (extraSpread || 0);

    const aimPoint = resolveAimPoint(eye, currentAimForward());

    let origin = computeMuzzleWorldPos(gunData);

    const toMuzzle = origin.clone().sub(eye);
    const muzzleDist = toMuzzle.length();
    if (muzzleDist > 0.01) {
        raycaster.set(eye, toMuzzle.multiplyScalar(1 / muzzleDist));
        raycaster.far = muzzleDist;
        if (raycaster.intersectObjects(collidableMeshes, false).length > 0) origin = eye.clone();
    }

    const shotDir = applySpreadToDir(aimPoint.sub(origin).normalize(), spread);
    spawnBullet(origin, shotDir, weaponKind, true, localPlayerId, pellets);
    return { origin, dir: shotDir };
}

function resolveAimPoint(eye, dir) {
    raycaster.set(eye, dir);
    raycaster.far = 250;
    const hits = raycaster.intersectObjects(collidableMeshes.concat(dummyHitMeshes, remoteHitMeshes), false);
    raycaster.far = Infinity;
    for (const h of hits) {
        if (h.object.userData && h.object.userData.remoteId && isTeammate(h.object.userData.remoteId)) continue;
        return h.point.clone();
    }
    return eye.clone().addScaledVector(dir, 250);
}

function dirToYawPitch(dir) {
    return {
        yaw: +Math.atan2(dir.x, dir.z).toFixed(3),
        pitch: +Math.asin(Math.max(-1, Math.min(1, dir.y))).toFixed(3),
    };
}

function yawPitchToDir(yaw, pitch) {
    const cp = Math.cos(pitch);
    return new THREE.Vector3(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
}

function bulletShotPayload(shot) {
    const yp = dirToYawPitch(shot.dir);
    return {
        bx: +shot.origin.x.toFixed(2),
        by: +shot.origin.y.toFixed(2),
        bz: +shot.origin.z.toFixed(2),
        yw: yp.yaw,
        pt: yp.pitch,
    };
}

function clearAllBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) removeBullet(i);

    if (typeof pelletGroups !== 'undefined') pelletGroups.clear();
}

const SHOTGUN_PELLET_COUNT = 6;

const SHOTGUN_SPREAD_ANGLE = 0.22;

const SHOTGUN_ADS_SPREAD_MULT = 0.55;
// 自分のショットガンの粒は、画面の四角いレティクルの中に必ず収まる(SHOTGUN_SPREAD_ANGLE はボット用に残している)
// 止まっている時の四角の半分の幅(tanの値。0.045 ≒ 2.6度)。歩く・跳ぶ・撃ち続けるとその分だけ四角が広がり、粒もその中に広がる
const SHOTGUN_RETICLE_HALF_TAN = 0.045;
function currentShotgunBoxHalfTan() {
    const t =
        SHOTGUN_RETICLE_HALF_TAN * (1 + (SHOTGUN_ADS_SPREAD_MULT - 1) * adsBlend) +
        Math.tan(currentSpreadAngle('shotgun'));
    return adminState.nospread ? 0 : t;
}

let shotgunPelletGroupSeq = 0;
const pelletGroups = new Map();

function resolvePelletHit(groupId, pending) {
    if (!groupId) {
        if (!pending) return;
        applyPelletDamageImmediate(pending, 1);
        return;
    }
    const g = pelletGroups.get(groupId);
    if (!g) return;
    if (pending) {
        const key =
            pending.kind +
            ':' +
            (pending.kind === 'player' ? pending.target : pending.target.uuid || pending.target.id || pending.target);
        let entry = g.hits.get(key);
        if (!entry) {
            entry = {
                kind: pending.kind,
                target: pending.target,
                part: pending.part,
                weaponKind: pending.weaponKind,
                distance: pending.distance,
                count: 0,
            };
            g.hits.set(key, entry);
        }
        entry.count += 1;

        if (pending.part === 'head') entry.part = 'head';
    }
    g.remaining -= 1;
    if (g.remaining <= 0) {
        for (const entry of g.hits.values()) {
            applyPelletDamageImmediate(entry, entry.count);
        }
        pelletGroups.delete(groupId);
    }
}

function applyPelletDamageImmediate(entry, pelletCount) {
    if (entry.kind === 'player') {
        applyDamageToRemotePlayer(entry.target, entry.part, entry.weaponKind, entry.distance, pelletCount);
    } else if (entry.kind === 'dummy') {
        applyDamageToDummy(entry.target, entry.part, entry.weaponKind, entry.distance, pelletCount);
    }
}

function fireShotgunPellets(gunData) {
    crosshairKick = 20;

    // 撃つ直前に画面に出ていた四角の大きさで散らす(撃った後の広がりは次の弾から)
    const half = currentShotgunBoxHalfTan();
    addWeaponBloom('shotgun');

    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const aimPoint = resolveAimPoint(eye, currentAimForward());

    let origin = computeMuzzleWorldPos(gunData);
    const toMuzzle = origin.clone().sub(eye);
    const muzzleDist = toMuzzle.length();
    if (muzzleDist > 0.01) {
        raycaster.set(eye, toMuzzle.multiplyScalar(1 / muzzleDist));
        raycaster.far = muzzleDist;
        if (raycaster.intersectObjects(collidableMeshes, false).length > 0) origin = eye.clone();
    }

    const pelletGroupId = ++shotgunPelletGroupSeq;
    const center = aimPoint.sub(origin).normalize();

    // 四角の中に散らす。偏らないよう 3x2 のマスに1粒ずつ置いて、マスの中でずらす(縦横はランダムに入れ替え)
    const worldUp = Math.abs(center.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(center, worldUp).normalize();
    const up = new THREE.Vector3().crossVectors(right, center).normalize();
    const cols = Math.random() < 0.5 ? 3 : 2,
        rows = Math.ceil(SHOTGUN_PELLET_COUNT / cols);
    const cells = [];
    for (let i = 0; i < cols * rows; i++) cells.push(i);
    for (let i = cells.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = cells[i];
        cells[i] = cells[j];
        cells[j] = t;
    }
    const dirs = [];
    for (let i = 0; i < SHOTGUN_PELLET_COUNT; i++) {
        const c = cells[i] % cols,
            r = Math.floor(cells[i] / cols);
        const tx = (-1 + (2 * (c + Math.random())) / cols) * half;
        const ty = (-1 + (2 * (r + Math.random())) / rows) * half;
        const d = center.clone().addScaledVector(right, tx).addScaledVector(up, ty).normalize();
        dirs.push(d);
        spawnBullet(origin, d, 'shotgun', true, localPlayerId, 1, pelletGroupId);
    }
    pelletGroups.set(pelletGroupId, { remaining: SHOTGUN_PELLET_COUNT, hits: new Map() });
    return { origin, dirs };
}

function setFirstPersonArmsOnly(enabled) {
    player.userData.firstPersonHiddenParts.forEach((part) => {
        part.visible = !enabled;
    });
}

const LOADOUT_CATEGORIES = [
    {
        id: 'primary',
        name: 'プライマリ',
        weapons: [
            'ar',
            'burst',
            'wildcat',
            'sniper',
            'shotgun',
            'rpg',
            'crossbow',
            'launcher',
            'gunblade',
            'erifle',
            'dmr',
            'hmg',
        ],
    },
    {
        id: 'secondary',
        name: 'セカンダリ',
        weapons: ['glock', 'revolver', 'flaregun', 'uzi', 'epistol', 'dagger', 'exogun', 'orbital'],
    },
    {
        id: 'melee',
        name: 'メレー',
        weapons: ['knife', 'sickle', 'katana', 'shield', 'fist', 'chainsaw', 'lance', 'trowel', 'candycane'],
    },
    {
        id: 'utility',
        name: 'ユーティリティ',
        weapons: [
            'grenade',
            'molotov',
            'smoke',
            'flash',
            'satchel',
            'warhorn',
            'medkit',
            'grappler',
            'cooler',
            'warpstone',
            'jumppad',
        ],
    },
];

for (const cat of LOADOUT_CATEGORIES) cat.weapons.push(...CHT_WEAPONS[cat.id]); // チート武器(使える時だけ見える)
