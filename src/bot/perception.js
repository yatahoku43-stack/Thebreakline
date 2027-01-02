function botProjectileImpact(p, hit) {
    const bot = botMatch.bots.find((b) => b.id === p.ownerId);
    if (!bot) return;
    const pos = hit.pos,
        direct = hit.direct;
    const r1 = (v) => Math.round(v * 10) / 10;
    let S;
    if (p.kind === 'rpg') {
        explodeRpg(pos, p.ownerId, false, null);
        S = {
            kind: 'rpg',
            direct: RPG7_CONFIG.directDamage,
            radius: RPG7_CONFIG.splashRadius,
            max: RPG7_CONFIG.splashMax,
            min: RPG7_CONFIG.splashMin,
        };
    } else if (p.kind === 'launcher') {
        explodeGl(pos, p.ownerId, false, null);
        S = {
            kind: 'launcher',
            direct: GL.directDamage,
            radius: GL.splashRadius,
            max: GL.splashDamage,
            min: GL.splashMin,
        };
    } else if (p.kind === 'exo') {
        burstExoOrb(pos, p.ownerId, false, null, null);
        const mult = exoFalloffMult(p.originPos ? p.originPos.distanceTo(pos) : 0);
        const body = r1(EXO.dmgBody * mult),
            head = r1(EXO.dmgHead * mult);
        const sp = r1(body * EXO.splashMult);
        S = {
            kind: 'exogun',
            direct: direct && direct.head ? head : body,
            directPart: direct && direct.head ? 'head' : 'body',
            radius: EXO.splashRadius,
            max: sp,
            min: sp,
        };
    } else return;
    if (direct) botHitFoe(bot, S.direct, S.directPart || 'body', S.kind);
    else botBlastFoe(bot, pos, { radius: S.radius, max: S.max, min: S.min, core: 0, kind: S.kind });
}

function bot2FoeDist(z) {
    const bot = botMatch.bots.find((b) => b.id === z.ownerId);
    return bot ? Math.hypot(bot.foe.pos.x - z.pos.x, bot.foe.pos.z - z.pos.z) : 99;
}

function botZoneTick(z, kind, dmg) {
    const bot = botMatch.bots.find((b) => b.id === z.ownerId);
    if (!bot || bot.foe.down) return;
    const fp = bot.foe.pos;
    if (Math.hypot(fp.x - z.pos.x, fp.z - z.pos.z) > z.radius || Math.abs(fp.y - z.pos.y) > 2.2) return;
    botHitFoe(bot, dmg, 'body', kind);
}

function botMolotovBurst(pos, ownerId) {
    const bot = botMatch.bots.find((b) => b.id === ownerId);
    if (!bot || bot.foe.down) return;
    const fp = bot.foe.pos;
    if (Math.hypot(fp.x - pos.x, fp.z - pos.z) > MOLOTOV.radius * 0.7 || Math.abs(fp.y - pos.y) > 2.2) return;
    botHitFoe(bot, MOLOTOV.tickDamage, 'body', 'molotov');
}

function botFlashPop(pos) {
    for (const b of botMatch.bots) {
        if (b.down) continue;
        const eye = botEye(b, new THREE.Vector3());
        const to = pos
            .clone()
            .add(new THREE.Vector3(0, 0.15, 0))
            .sub(eye);
        const d = to.length();
        if (d > FLASH.radius) continue;
        to.divideScalar(Math.max(d, 0.001));
        if (isBlockedByWall(eye, pos.clone().add(new THREE.Vector3(0, 0.15, 0)))) continue;
        const distK =
            d <= FLASH.fullRange ? 1 : Math.max(0, 1 - (d - FLASH.fullRange) / (FLASH.radius - FLASH.fullRange));
        const fwd = botViewDir(b, new THREE.Vector3());
        const dot = fwd.dot(to);
        const faceK = dot >= 0.6 ? 1 : dot >= -0.2 ? 0.3 + (0.7 * (dot + 0.2)) / 0.8 : 0.15;
        let k = distK * faceK;
        if (isBlockedBySmoke(eye, pos)) k *= 0.35;
        if (k < 0.05) continue;
        b.blindLeft = Math.max(b.blindLeft || 0, FLASH.blindMax * k + FLASH.fadeMax * k * 0.5);
        b.perceived = false;
        b.visible = false;
    }
}

function botThinkAndAct(bot, dt) {
    const E = bot.E;
    const fighting = botFighting(bot);
    const frozen = bot.frozenUntil > performance.now() || !!bot.grappled;
    const now = Date.now();

    if (bot.drawLeft > 0) bot.drawLeft -= dt;
    if (bot.fireCd > 0) bot.fireCd -= dt;
    if (bot.punchCd > 0) bot.punchCd -= dt;
    if (bot.blindLeft > 0) bot.blindLeft -= dt;
    if (bot.pushAfterFlash > 0) bot.pushAfterFlash -= dt;
    if (bot.rushT > 0) bot.rushT -= dt;
    if (bot.jumpCd > 0) bot.jumpCd -= dt;
    if (bot.holdCool > 0) bot.holdCool -= dt;
    if (bot.retCool > 0) bot.retCool -= dt;
    bot.bloom = Math.max(0, bot.bloom - 0.16 * dt);
    if (bot.reloadLeft > 0) {
        bot.reloadLeft -= dt;
        if (bot.reloadLeft <= 0) botFinishReload(bot);
    }
    bot.dtNow = dt;
    botRunTimers(bot, dt);
    botUpdateUtil(bot, dt);

    botPerceive(bot, dt, fighting);
    if (!fighting || frozen) {
        bot.vel.x = 0;
        bot.vel.z = 0;
        botAim(bot, dt, null);
        return;
    }
    if (bot.foe.down && !bot.down) botNoteRoundEnd(bot, true);

    const threats = botUpdateThreats(bot, dt);
    if (threats.length) {
        if (bot.mode !== 'evade') {
            botSetMode(bot, 'evade');
            bot.escapePt = null;
            bot.escapeT = 0;
        }
        bot.escapeT -= dt;
        if (!bot.escapePt || bot.escapeT <= 0 || threats.length !== bot.escapeN) {
            bot.escapePt = botPickEscape(bot, threats);
            bot.escapeT = 0.3;
            bot.escapeN = threats.length;
        }
    } else if (bot.mode === 'evade') {
        bot.escapePt = null;
        bot.thinkT = 0;
    }

    bot.thinkT -= dt;
    if (bot.thinkT <= 0) {
        bot.thinkT = E.think * (0.8 + Math.random() * 0.4);
        botDecide(bot);
    }
    bot.modeT += dt;

    const want = botMoveIntent(bot, dt);

    {
        const PSh = bot.persona || BOT_PERSONAS.balanced;
        const calm = !bot.perceived && bot.healLeft <= 0 && bot.throwLeft <= 0;

        if (!bot.know || now - bot.know.t > 15000) bot.bored += dt;
        else bot.bored = Math.max(0, bot.bored - dt * 3);

        if (bot.startleT > 0) {
            bot.startleT -= dt;
            want.x *= 0.15;
            want.z *= 0.15;
        }

        if (bot.glanceLeft > 0) bot.glanceLeft -= dt;
        else if (calm && Math.random() < (0.05 + PSh.fidget * 0.25) * dt) {
            const a = bot.yaw + (Math.random() < 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.9);
            bot.glancePt = new THREE.Vector3(
                bot.pos.x + Math.sin(a) * 15,
                bot.pos.y + 1.4,
                bot.pos.z + Math.cos(a) * 15
            );
            bot.glanceLeft = 0.5 + Math.random() * 0.5;
        }

        if (calm && bot.onGround && Math.hypot(want.x, want.z) > 0.5 && Math.random() < PSh.fidget * 0.1 * dt)
            want.jump = true;
    }
    const sp = MOVE_SPEED * botMoveMult(bot);
    if (bot.slideCd > 0) bot.slideCd -= dt;
    if (bot.slide) botStepSlide(bot, dt, want);
    else {
        bot.vel.x += (want.x * sp - bot.vel.x) * Math.min(1, dt * 12);
        bot.vel.z += (want.z * sp - bot.vel.z) * Math.min(1, dt * 12);
        botMaybeSlide(bot, want);
        if (want.jump && bot.onGround && bot.jumpCd <= 0) {
            bot.vy = JUMP_SPEED;
            bot.onGround = false;
            bot.jumpCd = 0.6;
        }
    }

    const aimPt = botAimPoint(bot, dt);
    botAim(bot, dt, aimPt);
    if (bot.burstFire) botStepBurst(bot, BOT_ARMORY[bot.weapon]);
    else botTryAttack(bot, aimPt);
    botLearn(bot, dt);
}

function botPerceive(bot, dt, fighting) {
    const E = bot.E;
    const eye = botEye(bot, _bv1);
    const head = bot.foe.head(_bv2),
        chest = bot.foe.chest(_bv3);
    let vis = false;
    if (!bot.foe.down && botWorldLive()) {
        const dir = _bv4.copy(chest).sub(eye);
        const dist = dir.length();
        const ang = Math.abs(botWrap(Math.atan2(dir.x, dir.z) - bot.yaw));
        const inFov = ang < 1.05 || dist < 3.5;
        bot.losT = (bot.losT || 0) - dt;
        if (inFov && dist < 120 && !(bot.blindLeft > 0)) {
            if (bot.losT <= 0) {
                bot.losT = 0.08;
                bot.losHead = !isBlockedByWall(eye, head) && !isBlockedBySmoke(eye, head);
                bot.losChest = bot.losHead || (!isBlockedByWall(eye, chest) && !isBlockedBySmoke(eye, chest));
            }
            vis = !!(bot.losHead || bot.losChest);
        }
        bot.peripheral = ang > 0.6;

        bot.stepT = (bot.stepT || 0) - dt;
        if (!vis && dist < 11 * E.hearM && bot.foe.loud() && bot.stepT <= 0) {
            bot.stepT = 0.5;
            {
                const he = botHearErr(bot, 1.0);
                botLearnPos(bot, _bv4.set(bot.foe.pos.x + he.x, bot.foe.pos.y, bot.foe.pos.z + he.z), 'hear');
            }
        }
    }
    const wasVisible = bot.visible;
    bot.visible = vis;
    if (vis) {
        bot.lostT = 0;
        if (!wasVisible) {
            const recently = Date.now() - bot.lastLostAt < 2000;
            bot.reactNeed =
                (E.react / bot.form) * (0.85 + Math.random() * 0.4) * (recently ? 0.55 : 1) +
                (bot.peripheral ? 0.12 : 0) +
                (bot.foe.pos.distanceTo(bot.pos) > 40 ? 0.08 : 0);
            bot.seeT = 0;
        }
        bot.seeT += dt;
        if (!bot.perceived && bot.seeT >= bot.reactNeed) botOnSpot(bot);
        if (bot.perceived) {
            if (!bot.know) bot.know = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), t: 0, src: 'see' };
            const k = bot.know,
                now = Date.now();
            const ddt = Math.max(0.016, (now - (k.t || now)) / 1000);
            if (k.src === 'see' && ddt < 0.3) {
                _bv4.copy(bot.foe.pos).sub(k.pos).divideScalar(ddt);
                if (_bv4.lengthSq() < 30 * 30) k.vel.lerp(_bv4, Math.min(1, ddt * 8));
                else k.vel.set(0, 0, 0);
            }
            k.pos.copy(bot.foe.pos);
            k.t = now;
            k.src = 'see';
            k.ofs = null;
            k.prefireRoll = undefined;
            bot.lastSeenAt = now;
        }
    } else {
        bot.lostT += dt;
        if (bot.perceived && bot.lostT > 0.25) {
            bot.perceived = false;
            bot.lastLostAt = Date.now();
            bot.wasHidden = true;
        }
        if (!bot.perceived) bot.seeT = 0;
    }
}

function botOnSpot(bot) {
    const E = bot.E;
    bot.perceived = true;
    const d = bot.foe.pos.distanceTo(bot.pos);
    const m =
        (E.flick / bot.form) *
        (1 + 0.5 * Math.max(0, bot.tilt)) *
        (0.55 + Math.random() * 0.7) *
        Math.min(1.6, 0.6 + 12 / Math.max(4, d));
    const a = Math.random() * Math.PI * 2;
    bot.aimOfsY = Math.cos(a) * m;
    bot.aimOfsP = Math.sin(a) * m * 0.6;
    bot.aimHead = Math.random() < E.head;
    bot.trackPos.copy(bot.foe.pos);

    if (d < 10 && bot.wasHidden && Math.random() < (bot.persona || BOT_PERSONAS.balanced).nerve) {
        bot.startleT = 0.25 + Math.random() * 0.35;
        bot.fireCd = Math.max(bot.fireCd, bot.startleT);
    }

    if (bot.wasHidden && E.learn > 0) {
        const mm = botMemMap(bot.mem, duel.map);
        const k = botMemKey(bot.foe.pos.x, bot.foe.pos.z, 3);
        mm.peek[k] = (mm.peek[k] || 0) + 1;
    }
    bot.wasHidden = false;
}

function botProjSpeed(P) {
    if (!P) return 120;
    if (P.speed) return P.speed;
    if (P.kind === 'gun') return bulletConfigOf(P.bulletKey || P.key).speed || 120;
    return 120;
}

function botMoveMult(bot) {
    switch (bot.weapon) {
        case 'fist':
            return FIST_HELD_MOVE_SPEED_MULT;
        case 'sniper':
            return SNIPER_HELD_MOVE_SPEED_MULT;
        case 'rpg':
            return RPG7_CONFIG.moveSpeedMul;
        case 'launcher':
            return GL.moveSpeedMul;
        case 'dagger':
            return DAGGER.moveSpeedMul;
        case 'crossbow':
            return CROSSBOW.moveSpeedMul;
        case 'revolver':
            return REVOLVER_CONFIG.moveSpeedMult;
        case 'trowel':
            return TROWEL.speedMult;
        case 'chainsaw':
            return CHAINSAW.moveSpeedMul;
        case 'medkit':
            return MEDKIT.moveSpeedMult;
        case 'gunblade':
            return GUNBLADE.moveSpeedMul;
        default:
            return 1;
    }
}

function botAimPoint(bot, dt) {
    const E = bot.E;
    if (bot.perceived && !bot.foe.down) {
        const k = bot.know;
        bot.trackPos.lerp(bot.foe.pos, 1 - Math.exp(-E.track * dt));
        const out = new THREE.Vector3().copy(bot.trackPos);
        const dist = out.distanceTo(bot.pos);
        const WP = BOT_ARMORY[bot.weapon];
        const tFly = dist / botProjSpeed(WP);
        bot.predT = (bot.predT || 0) - dt;
        if (bot.predT <= 0) {
            bot.predT = 0.8 + Math.random() * 1.0;
            bot.predJ = 0.65 + Math.random() * 0.7;
        }
        if (k && E.predict > 0) out.addScaledVector(k.vel, (tFly + 0.04) * E.predict * (bot.predJ || 1));

        if (k && E.learn > 0 && Math.abs(bot.mem.strafe) > 0.2) {
            const fx = out.x - bot.pos.x,
                fz = out.z - bot.pos.z,
                fl = Math.hypot(fx, fz) || 1;
            const rx = -fz / fl,
                rz = fx / fl;
            const lat = k.vel.x * rx + k.vel.z * rz;
            if (Math.abs(lat) < 2)
                ((out.x += rx * bot.mem.strafe * 0.18 * E.learn), (out.z += rz * bot.mem.strafe * 0.18 * E.learn));
        }

        out.y = bot.aimHead ? bot.foe.head(_bv4).y : bot.foe.chest(_bv4).y + 0.05;
        if (WP && WP.kind === 'gun') {
            if (WP.aimLow) out.y = bot.foe.pos.y + 0.12;
            const dd = Math.hypot(out.x - bot.pos.x, out.z - bot.pos.z);
            if (WP.fire === 'proj' && WP.grav > 0) {
                const eyeP = botEye(bot, _bv5);
                const sol = botSolveLob(eyeP, out, WP.speed, false, -PROJ_GRAVITY * WP.grav);
                if (sol) out.y = eyeP.y + dd * Math.tan(sol.th);
            } else if (WP.fire === 'bullet') {
                const cfg = bulletConfigOf(WP.bulletKey || WP.key);
                const tt = dd / cfg.speed;
                out.y += 0.5 * -cfg.gravity * tt * tt;
            }
        }
        return out;
    }

    if (bot.glanceLeft > 0 && bot.glancePt) return bot.glancePt;

    if (bot.know && Date.now() - bot.know.t < 9000) {
        const p = bot.know.pos;

        if (bot.preAimPt) return bot.preAimPt;
        return new THREE.Vector3(p.x, p.y + 1.45, p.z);
    }
    if (bot.preAimPt) return bot.preAimPt;
    return null;
}

function botAim(bot, dt, target) {
    const E = bot.E;
    let dyaw = 0,
        dpit = 0;
    if (target) {
        const eye = botEye(bot, _bv2);
        const dx = target.x - eye.x,
            dy = target.y - eye.y,
            dz = target.z - eye.z;
        const wantY = Math.atan2(dx, dz) + bot.aimOfsY + (bot.driftY || 0);
        const wantP = Math.atan2(dy, Math.hypot(dx, dz)) + bot.aimOfsP + (bot.driftP || 0);
        dyaw = botWrap(wantY - bot.yaw);
        dpit = wantP - bot.pitch;
    } else {
        const sp = Math.hypot(bot.vel.x, bot.vel.z);
        if (sp > 1) dyaw = botWrap(Math.atan2(bot.vel.x, bot.vel.z) - bot.yaw) * 0.6;
        dpit = -bot.pitch * 0.5;
    }

    const dec = Math.exp(-E.settle * dt);
    bot.aimOfsY *= dec;
    bot.aimOfsP *= dec;
    const w = E.aimW,
        zeta = E.zeta;
    bot.wy += (w * w * dyaw - 2 * zeta * w * bot.wy) * dt;
    bot.wp += (w * w * dpit - 2 * zeta * w * bot.wp) * dt;
    const mt = E.maxTurn;
    bot.wy = Math.max(-mt, Math.min(mt, bot.wy));
    bot.wp = Math.max(-mt, Math.min(mt, bot.wp));

    if (E.drift) {
        const th = 1.6,
            sg = E.drift * (1 + (1 - bot.hp / pvp.maxHp) * 0.7 + Math.max(0, bot.tilt) * 0.4) * Math.sqrt(2 * th);
        bot.driftY = (bot.driftY || 0) + -th * (bot.driftY || 0) * dt + sg * Math.sqrt(dt) * botGauss();
        bot.driftP = (bot.driftP || 0) + -th * (bot.driftP || 0) * dt + sg * 0.7 * Math.sqrt(dt) * botGauss();
    }
    bot.jitT += dt;
    const j = E.jitter;

    const stag = bot.blindLeft > 0 ? Math.min(1, bot.blindLeft) * Math.sin(bot.jitT * 5.2) * 1.1 * dt : 0;
    const spin = bot.spinUntil > performance.now() ? 11 * dt : 0;
    bot.yaw = botWrap(
        bot.yaw +
            spin +
            stag +
            bot.wy * dt +
            (Math.sin(bot.jitT * 7.3) + Math.sin(bot.jitT * 13.1 + 1.7)) * 0.5 * j * dt * 9
    );
    bot.pitch = Math.max(-1.2, Math.min(1.2, bot.pitch + bot.wp * dt + Math.sin(bot.jitT * 9.1 + 0.4) * j * dt * 6));
}

function botViewDir(bot, out) {
    const cp = Math.cos(bot.pitch);
    return out.set(Math.sin(bot.yaw) * cp, Math.sin(bot.pitch), Math.cos(bot.yaw) * cp);
}

const GF = {
    VIS: 1,
    KNOWN: 2,
    HP_OK: 4,
    AMMO_OK: 8,
    SAFE: 16,
    FOE_BLIND: 32,
    SELF_BLIND: 64,
    DEAD: 128,
    HAS_HEAL: 256,
    HAS_FLASH: 512,
    HAS_SMOKE: 1024,
    HAS_GREN: 2048,
};

const GOAP_ACTIONS = [
    {
        id: 'attack',
        ja: '撃つ',
        pre: { t: GF.VIS | GF.AMMO_OK, f: GF.SELF_BLIND },
        eff: { set: GF.DEAD, clear: 0 },
        cost: () => 1,
    },
    { id: 'reload', ja: 'リロード', pre: { t: GF.SAFE, f: 0 }, eff: { set: GF.AMMO_OK, clear: 0 }, cost: () => 1.2 },
    {
        id: 'takeCover',
        ja: '隠れる',
        pre: { t: 0, f: 0 },
        eff: { set: GF.SAFE, clear: GF.VIS },
        cost: (b, c) => 2.2 - 0.6 * c.PS.retreatHp,
    },
    {
        id: 'retreat',
        ja: '逃げる',
        pre: { t: 0, f: 0 },
        eff: { set: GF.SAFE, clear: GF.VIS },
        avail: (b) => !!b.nav && b.retCool <= 0,
        cost: (b, c) => 1.7 - 1.0 * Math.max(0, c.PS.retreatHp - 0.5) + (b.timePress < 0 ? -0.5 : 0),
    },
    {
        id: 'smoke',
        ja: '煙で隠れる',
        pre: { t: GF.HAS_SMOKE | GF.VIS, f: 0 },
        eff: { set: GF.SAFE, clear: GF.VIS | GF.HAS_SMOKE },
        cost: (b, c) => 1.6 / Math.max(0.3, c.E.grenade),
    },
    {
        id: 'heal',
        ja: '治す',
        pre: { t: GF.HAS_HEAL | GF.SAFE, f: 0 },
        eff: { set: GF.HP_OK, clear: GF.HAS_HEAL },
        cost: () => 1.8,
    },
    {
        id: 'flash',
        ja: '閃光を投げる',
        pre: { t: GF.HAS_FLASH | GF.KNOWN, f: GF.VIS | GF.SELF_BLIND },
        eff: { set: GF.FOE_BLIND, clear: GF.HAS_FLASH },
        avail: (b, c) => c.knowAge <= 3.5,
        cost: (b, c) => 2.6 / Math.max(0.3, c.E.grenade * c.PS.util),
    },
    {
        id: 'gren',
        ja: '爆弾を投げる',
        pre: { t: GF.HAS_GREN | GF.KNOWN, f: GF.VIS | GF.SELF_BLIND },
        eff: { set: GF.VIS, clear: GF.HAS_GREN },
        avail: (b, c) => c.knowAge <= 3.5,
        cost: (b, c) => 3.2 / Math.max(0.3, c.E.grenade * c.PS.util),
    },
    {
        id: 'pushBlind',
        ja: '目つぶしの隙に詰める',
        pre: { t: GF.FOE_BLIND | GF.KNOWN, f: GF.SELF_BLIND },
        eff: { set: GF.VIS, clear: 0 },
        cost: () => 0.8,
    },
    {
        id: 'hunt',
        ja: '追う',
        pre: { t: GF.KNOWN, f: GF.SELF_BLIND },
        eff: { set: GF.VIS, clear: GF.SAFE },
        cost: (b, c) =>
            3.0 -
            2.2 * Math.max(0, Math.min(1, c.aggr)) +
            (c.long && c.knowAge >= 3 ? 2.2 : 0) +
            (c.foeReload ? -1.2 : 0) +
            2.4 * c.risk,
    },
    {
        id: 'ambush',
        ja: '待ち伏せる',
        pre: { t: GF.KNOWN, f: 0 },
        eff: { set: GF.VIS, clear: 0 },
        avail: (b) => !!b.nav && b.holdCool <= 0 && b.timePress <= 0,
        cost: (b, c) =>
            3.6 -
            3.0 * c.PS.lurk * (c.knowAge > 1 && c.knowAge < 6 ? 1 : 0) -
            2.8 * c.PS.hold * (c.knowAge > 2 ? 1 : 0) -
            1.4 * c.risk,
    },
    {
        id: 'search',
        ja: '探す',
        pre: { t: 0, f: 0 },
        eff: { set: GF.KNOWN, clear: 0 },
        cost: (b, c) => 4.5 - (b.bored > 45 ? 3 : 0) - (c.long ? 1.5 : 0),
    },
    {
        id: 'waitBlind',
        ja: '目が戻るのを待つ',
        pre: { t: GF.SELF_BLIND, f: 0 },
        eff: { set: GF.SAFE, clear: GF.SELF_BLIND },
        cost: () => 0.4,
    },
];
