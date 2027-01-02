const RANGE_BOT_ID = 'range-bot';
function isRangeBotId(id) {
    return typeof id === 'string' && id.indexOf(RANGE_BOT_ID) === 0;
}
const RANGE_BOT = {
    wakeRange: 60,
    turnSpeed: 6,
    ar: {
        range: 24,
        burst: 5,
        interval: 0.1,
        pause: 1.1,
        react: 0.55,
        spreadBase: 0.3,
        spreadPerM: 0.025,
        body: 14,
        head: 17,
        hitRadius: 0.34,
    },
    gren: { range: 26, every: 4.5, firstDelay: 1.2, landFuseLeft: 0.5, short: 0.8 },
};
const rangeBots = [];
function buildRangeBot(kind, spot) {
    const group = buildDummyTarget();

    for (const c of group.children.slice()) {
        if (c === group.userData.headHit || c === group.userData.bodyHit) continue;
        if (c.geometry && c.geometry.type === 'CylinderGeometry' && c.position.y < 0.1) continue;
        group.remove(c);
    }
    const rig = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, 0xc9302a);
    rig.rotation.y = spot.yaw;
    group.add(rig);
    const isArKind = kind === 'ar';
    const model = createRemoteWeaponModel(isArKind ? 'ar' : 'grenade');
    const hand = rig.userData.gunAttachPoints[weaponHandIndex(model)];
    hand.add(model);
    rig.userData.heldGun = model;
    rig.userData.isAiming = true;
    const wcfg = WEAPON_REGISTRY[isArKind ? 'ar' : 'grenade'];
    snapToAimPose(model, wcfg.aimPoseConfig, hand, wcfg.armStretch, rig);
    const entry = Object.assign(
        { mesh: rig, weaponKey: isArKind ? 'ar' : 'grenade', weaponModel: model, equipAnim: null, isRangeBot: true },
        createRemoteWeaponStates()
    );
    rig.userData.remoteEntry = entry;

    group.userData.headMesh = rig;
    group.userData.torsoMesh = new THREE.Object3D();
    group.userData.isRangeBot = true;
    group.position.set(spot.x, spot.y || 0, spot.z);
    arenaGroup.add(group);
    dummyTargets.push(group);
    dummyHitMeshes.push(group.userData.headHit, group.userData.bodyHit);
    const bot = {
        id: RANGE_BOT_ID + '-' + kind,
        kind,
        group,
        rig,
        entry,
        model,
        yaw: spot.yaw,
        homeYaw: spot.yaw,
        seen: 0,
        burstLeft: 0,
        shotT: 0,
        pauseT: 0,
        grenT: RANGE_BOT.gren.firstDelay,
        throwT: -1,
        thrown: false,
        shots: [],
    };

    const air = {
        onGround: true,
        velocityY: 0,
        justLanded: false,
        sliding: false,
        isRunning: false,
        runHoldTime: 0,
        crouching: false,
    };
    for (let i = 0; i < 60; i++) updatePlayerWalkAnimation(rig, 0, 1 / 60, air);
    rangeBots.push(bot);
    return bot;
}
const _rbAir = {
    onGround: true,
    velocityY: 0,
    justLanded: false,
    sliding: false,
    isRunning: false,
    runHoldTime: 0,
    crouching: false,
};
const _rbV = new THREE.Vector3(),
    _rbV2 = new THREE.Vector3(),
    _rbV3 = new THREE.Vector3();
function rangeBotAlive(bot) {
    return bot.group.userData.respawnTimer <= 0;
}

function updateRangeBots(delta) {
    if (!isRangeActive()) return;
    if (!rangeBots.length) {
        buildRangeBot('ar', RANGE_BOT_SPOTS.ar);
        buildRangeBot('grenade', RANGE_BOT_SPOTS.grenade);
    }
    const me = player.position;
    const chest = _rbV3.set(me.x, me.y + 1.0, me.z);
    for (const bot of rangeBots) {
        for (let i = bot.shots.length - 1; i >= 0; i--) {
            const sh = bot.shots[i];
            sh.t -= delta;
            if (sh.t > 0) continue;
            bot.shots.splice(i, 1);
            if (sh.bullet.deflected || pvp.isDown || !isRangeActive()) continue;
            rangeBotResolveShot(sh);
        }
        const dist = bot.group.position.distanceTo(me);
        if (dist > RANGE_BOT.wakeRange) continue;

        const alive = rangeBotAlive(bot);
        const R = bot.kind === 'ar' ? RANGE_BOT.ar.range : RANGE_BOT.gren.range;

        const sameLevel = Math.abs(me.y - bot.group.position.y) <= 3.5;
        const eye = _rbV.set(bot.group.position.x, bot.group.position.y + 1.5, bot.group.position.z);
        const sees =
            alive && !pvp.isDown && sameLevel && dist <= R && (bot.kind !== 'ar' || !isBlockedByWall(eye, chest));

        const want = sees ? Math.atan2(me.x - bot.group.position.x, me.z - bot.group.position.z) : bot.homeYaw;
        let dy = want - bot.yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        bot.yaw += dy * Math.min(1, delta * RANGE_BOT.turnSpeed);
        bot.rig.rotation.y = bot.yaw;

        if (bot.kind === 'ar') {
            const hd = Math.hypot(me.x - bot.group.position.x, me.z - bot.group.position.z);
            const pt = sees ? Math.atan2(chest.y - 1.35, Math.max(0.5, hd)) : 0;
            bot.rig.userData.gunAimPitch =
                (bot.rig.userData.gunAimPitch || 0) +
                (pt - (bot.rig.userData.gunAimPitch || 0)) * Math.min(1, delta * 8);
        }
        bot.seen = sees ? bot.seen + delta : 0;
        const facing = Math.abs(dy) < 0.18;
        if (bot.kind === 'ar') rangeBotUpdateAr(bot, delta, sees && facing, dist);
        else rangeBotUpdateGrenade(bot, delta, sees, dist);

        const ta = bot.entry.throwAnim;
        if (ta && ta.active) {
            ta.t += delta;
            ta.progress = Math.min(1, ta.t / THROW_ANIM.duration);
            if (ta.progress >= 1) {
                ta.active = false;
                ta.progress = 0;
            }
        }
        if (alive) updatePlayerWalkAnimation(bot.rig, 0, delta, _rbAir);
    }
}

function rangeBotUpdateAr(bot, delta, canShoot, dist) {
    const C = RANGE_BOT.ar;
    if (bot.pauseT > 0) bot.pauseT -= delta;
    if (!canShoot || bot.seen < C.react) {
        bot.burstLeft = 0;
        return;
    }
    if (bot.burstLeft <= 0) {
        if (bot.pauseT > 0) return;
        bot.burstLeft = C.burst;
        bot.shotT = 0;
    }
    bot.shotT -= delta;
    if (bot.shotT > 0) return;
    bot.shotT += C.interval;
    bot.burstLeft--;
    if (bot.burstLeft <= 0) bot.pauseT = C.pause;
    rangeBotFireAr(bot, dist);
}

function rangeBotFireAr(bot, dist) {
    const C = RANGE_BOT.ar,
        gd = bot.model.userData;
    gd.muzzleLightHost.updateMatrixWorld(true);
    const origin = gd.muzzleLightHost.localToWorld(gd.muzzleLightLocalPos.clone());

    const target = new THREE.Vector3(player.position.x, player.position.y + 0.8, player.position.z);
    const sig = C.spreadBase + C.spreadPerM * dist;
    const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-6, Math.random()))) * Math.cos(Math.PI * 2 * Math.random());
    const fwd = target.clone().sub(origin).normalize();
    const side = new THREE.Vector3(fwd.z, 0, -fwd.x).normalize(),
        up = new THREE.Vector3().crossVectors(side, fwd);
    target.addScaledVector(side, gauss() * sig).addScaledVector(up, gauss() * sig);
    const dir = target.sub(origin).normalize();
    spawnBullet(origin, dir, 'ar', false, bot.id, 1);
    const bullet = bullets[bullets.length - 1];
    const speed = bulletConfigOf('ar').speed;
    bot.shots.push({ bullet, origin: origin.clone(), dir: dir.clone(), t: dist / speed, from: bot.id });
    triggerMuzzleFlashFX(gd);
    if (!gd.gun || !gd.gun.firing) runARRecoilAnimation(gd);
    gunAudio.playGunshot('ar', origin);
}

function rangeBotResolveShot(sh) {
    const C = RANGE_BOT.ar;
    const parts = [
        { p: new THREE.Vector3(player.position.x, player.position.y + 1.4, player.position.z), r: 0.4, head: true },
        {
            p: new THREE.Vector3(player.position.x, player.position.y + 0.62, player.position.z),
            r: C.hitRadius,
            head: false,
        },
        {
            p: new THREE.Vector3(player.position.x, player.position.y + 0.92, player.position.z),
            r: C.hitRadius,
            head: false,
        },
    ];
    for (const pt of parts) {
        const t = pt.p.clone().sub(sh.origin).dot(sh.dir);
        if (t <= 0) continue;
        const closest = sh.origin.clone().addScaledVector(sh.dir, t);
        if (closest.distanceTo(pt.p) > pt.r) continue;
        if (isBlockedByWall(sh.origin, closest)) return;
        applyIncomingHit(pt.head ? C.head : C.body, pt.head, sh.from, 'ar', sh.origin);
        spawnBulletFleshImpact(closest);
        return;
    }
}

function rangeBotUpdateGrenade(bot, delta, inRange, dist) {
    const C = RANGE_BOT.gren;
    const ta = bot.entry.throwAnim;

    if (bot.throwT >= 0) {
        bot.throwT += delta;
        if (!bot.thrown && bot.throwT >= THROW_ANIM.releaseTime) {
            bot.thrown = true;
            rangeBotThrowGrenade(bot);
            bot.model.visible = false;
        }
        if (bot.throwT >= THROW_ANIM.duration + 0.4) {
            bot.throwT = -1;
            bot.model.visible = true;
        }
        return;
    }
    if (!inRange) {
        bot.grenT = Math.max(bot.grenT, C.firstDelay);
        return;
    }
    bot.grenT -= delta;
    if (bot.grenT > 0) return;
    bot.grenT = C.every;
    bot.throwT = 0;
    bot.thrown = false;
    ta.active = true;
    ta.t = 0;
    ta.progress = 0;
    ta.phase = 'throw';
}

function rangeBotThrowGrenade(bot) {
    const hand = bot.model.getWorldPosition(new THREE.Vector3());

    const tgt = new THREE.Vector3(player.position.x, player.position.y + 0.15, player.position.z);
    const hd0 = Math.hypot(tgt.x - hand.x, tgt.z - hand.z);
    if (hd0 > 1) {
        tgt.x -= ((tgt.x - hand.x) / hd0) * RANGE_BOT.gren.short;
        tgt.z -= ((tgt.z - hand.z) / hd0) * RANGE_BOT.gren.short;
    }
    const hd = Math.hypot(tgt.x - hand.x, tgt.z - hand.z);
    const T = Math.max(0.9, Math.min(1.7, 0.7 + hd / 18));
    const g = -PROJ_GRAVITY;
    const vel = new THREE.Vector3((tgt.x - hand.x) / T, (tgt.y - hand.y + 0.5 * g * T * T) / T, (tgt.z - hand.z) / T);
    const pr = spawnProjectile('grenade', hand, vel, bot.id, false);
    pr.life = Math.max(0, GRENADE.fuse - (T + RANGE_BOT.gren.landFuseLeft));
}

function rangeBotBlastSelf(pos, fromId) {
    if (pvp.isDown || !isRangeActive()) return;
    const center = pos.clone().add(new THREE.Vector3(0, 0.25, 0));
    const meP = new THREE.Vector3(player.position.x, player.position.y + PLAYER_HEIGHT * 0.5, player.position.z);
    const flat = Math.hypot(meP.x - pos.x, meP.z - pos.z);
    const dist = Math.hypot(flat, Math.max(0, Math.abs(meP.y - pos.y) - 0.4));
    if (dist > GRENADE.radius || isBlockedByWall(center, meP)) return;
    const dmg = areaDamageFalloff(dist, GRENADE.radius, GRENADE.damageMax, GRENADE.damageMin, GRENADE.coreRadius);
    if (dmg > 0) applyIncomingHit(dmg, false, fromId, 'grenade', pos);
}
