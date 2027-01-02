const GOAP_GOAL_JA = {
    survive: '生き延びる',
    heal: '体力を戻す',
    prepare: '弾を込め直す',
    kill: '倒す',
    blind: '目が戻るまで耐える',
};

function botGoapWorld(bot) {
    const E = bot.E,
        f = bot.foe,
        PS = bot.persona || BOT_PERSONAS.balanced,
        now = Date.now(),
        nowS = performance.now() / 1000;
    const c = { E, PS, f };
    c.knowAge = bot.know ? (now - bot.know.t) / 1000 : 99;
    const vis = !!(bot.perceived && !f.down);
    const known = !!bot.know && c.knowAge < 8 + PS.huntExtra;
    c.thr = PS.retreatHp * (1 - 0.6 * Math.max(0, bot.tilt)) * pvp.maxHp;
    c.hpFrac = bot.hp / pvp.maxHp;
    const P = BOT_ARMORY[bot.weapon],
        a = bot.ammo[bot.weapon];
    const gun = !!(P && P.kind === 'gun' && isFinite(P.mag) && a);
    let hasAlt = false;
    for (const slot of ['primary', 'secondary', 'melee']) {
        const k = bot.loadout[slot];
        if (
            k &&
            k !== bot.weapon &&
            botWeaponUsable(bot, k) &&
            (BOT_ARMORY[k].kind !== 'gun' || botAmmoFrac(bot, k) > 0)
        )
            hasAlt = true;
    }
    let ammoOk = !(gun && a.mag === 0 && a.res > 0 && !hasAlt);
    if (gun && a.mag === 0 && a.res <= 0) ammoOk = true;
    if (!vis && c.knowAge > 1.6 && gun && a.res > 0 && a.mag / P.mag + (bot.ammoOver || 0) < PS.reloadAt)
        ammoOk = false;
    const key = bot.loadout.utility,
        U = bot.util[key];
    const ready = !!(U && U.count > 0 && U.cd <= 0);
    c.long = botStyleOf(BOT_ARMORY[botPlanWeapon(bot)]) === 'long';
    c.foeReload = bot.foeReloadUntil > nowS;
    c.vis = vis;
    c.known = known;
    c.hpOk = bot.hp >= c.thr;

    const safe = !vis && nowS - (bot.lastHitT || -99) > 1.0;

    c.risk = Math.max(0, Math.min(1, 1 - c.hpFrac * 1.4));

    c.aggr = bot.E.push + PS.push + 0.3 * bot.tilt + (bot.timePress > 0 ? 0.5 : 0) + bot.mem.retreat * E.learn * 0.3;
    let s = 0;
    if (vis) s |= GF.VIS;
    if (known) s |= GF.KNOWN;
    if (c.hpOk) s |= GF.HP_OK;
    if (ammoOk) s |= GF.AMMO_OK;
    if (safe) s |= GF.SAFE;
    if (bot.pushAfterFlash > 0) s |= GF.FOE_BLIND;
    if (bot.blindLeft > 0) s |= GF.SELF_BLIND;
    if (ready && key === 'medkit') s |= GF.HAS_HEAL;
    if (ready && key === 'flash') s |= GF.HAS_FLASH;
    if (ready && key === 'smoke') s |= GF.HAS_SMOKE;
    if (ready && (key === 'grenade' || key === 'molotov')) s |= GF.HAS_GREN;
    c.state = s;
    return c;
}

function botGoapGoals(bot, c) {
    const E = c.E,
        PS = c.PS,
        goals = [];
    const hasHeal = (c.state & GF.HAS_HEAL) !== 0;
    if (bot.blindLeft > 0) goals.push({ id: 'blind', ins: 2.0, want: { mask: GF.SELF_BLIND, val: 0 } });

    bot.aggrT = (bot.aggrT || 0) - E.think;
    if (bot.aggrT <= 0) {
        bot.aggrT = 1.5;
        bot.aggrRoll = Math.random();
    }
    const aggressive = bot.enemyHpEst <= 60 && bot.aggrRoll < c.aggr;
    if (!c.hpOk && bot.enemyHpEst > bot.hp + 15 && !aggressive && (c.vis ? E.think <= 0.8 : true) && (c.vis || c.known))
        goals.push({
            id: 'survive',
            ins: 1.4 + (c.thr - bot.hp) / pvp.maxHp,
            want: hasHeal ? { mask: GF.HP_OK, val: GF.HP_OK } : { mask: GF.SAFE, val: GF.SAFE },
        });
    if (bot.timePress < 0 && bot.nav && bot.retCool <= 0 && bot.enemyHpEst > 0)
        goals.push({ id: 'survive', ins: 1.3, want: { mask: GF.SAFE, val: GF.SAFE } });

    if (!c.vis && c.hpFrac < 0.62 && c.knowAge > 1.4 && hasHeal && (!bot.know || bot.foe.pos.distanceTo(bot.pos) > 9))
        goals.push({ id: 'heal', ins: 1.0, want: { mask: GF.HP_OK, val: GF.HP_OK } });

    if (!c.vis && c.knowAge > 1.6 && !(c.state & GF.AMMO_OK))
        goals.push({ id: 'prepare', ins: 0.9, want: { mask: GF.AMMO_OK, val: GF.AMMO_OK } });

    if (c.vis && !(c.state & GF.AMMO_OK))
        goals.push({ id: 'prepare', ins: 1.1, want: { mask: GF.AMMO_OK, val: GF.AMMO_OK } });
    goals.push({ id: 'kill', ins: 0.7, want: { mask: GF.DEAD, val: GF.DEAD } });
    goals.sort((x, y) => y.ins - x.ins);
    return goals;
}

function botGoapPlan(bot, c, goal, banned) {
    const want = goal.want;
    if ((c.state & want.mask) === want.val) return [];
    const jit = {};
    const costOf = (A) => {
        if (jit[A.id] === undefined) jit[A.id] = Math.max(0.2, A.cost(bot, c)) * (0.88 + Math.random() * 0.24);
        return jit[A.id];
    };
    const acts = GOAP_ACTIONS.filter((A) => !(banned && banned[A.id]) && (!A.avail || A.avail(bot, c)));
    const open = [{ s: c.state, g: 0, plan: [] }];
    const best = new Map();
    best.set(c.state, 0);
    let guard = 400;
    while (open.length && guard-- > 0) {
        let bi = 0;
        for (let i = 1; i < open.length; i++)
            if (
                open[i].g + ((open[i].s & want.mask) === want.val ? 0 : 0.5) <
                open[bi].g + ((open[bi].s & want.mask) === want.val ? 0 : 0.5)
            )
                bi = i;
        const n = open.splice(bi, 1)[0];
        if ((n.s & want.mask) === want.val) return n.plan;
        if (n.plan.length >= 6) continue;
        for (const A of acts) {
            if ((n.s & A.pre.t) !== A.pre.t || (n.s & A.pre.f) !== 0) continue;
            const ns = (n.s | A.eff.set) & ~A.eff.clear;
            if (ns === n.s) continue;
            const g = n.g + costOf(A);
            if (best.has(ns) && best.get(ns) <= g) continue;
            best.set(ns, g);
            open.push({ s: ns, g, plan: n.plan.concat(A) });
        }
    }
    return null;
}

function botGoapCommit(bot, c) {
    const E = c.E,
        PS = c.PS;
    if (c.vis) {
        if (PS.peek > 0) {
            if (bot.mode === 'cover' && bot.peekHold > 0) {
                bot.peekHold -= E.think;
                return true;
            }
            if (
                bot.mode === 'engage' &&
                bot.modeT > 1.3 + Math.random() * 1.5 &&
                Math.random() < PS.peek &&
                bot.nav &&
                c.state & GF.AMMO_OK
            ) {
                bot.peekHold = 0.9 + Math.random() * 0.8;
                botSetMode(bot, 'cover');
                return true;
            }
        }
        return false;
    }
    if (bot.mode === 'retreat') {
        if (bot.retPt && bot.modeT < 14) return true;
        botSetMode(bot, 'hold');
        bot.holdPt = bot.retPt || null;
        bot.holdMax = 8 + Math.random() * 7;
        bot.retPt = null;
        bot.retCool = 35;
        return true;
    }
    if (bot.mode === 'hold') {
        if (bot.timePress > 0) {
            bot.holdCool = 99;
            bot.holdPt = null;
            return false;
        }
        if (bot.modeT < bot.holdMax) return true;
        bot.holdCool = 12;
        bot.holdPt = null;
        return false;
    }
    if (bot.mode === 'cover' && bot.reloadLeft > 0) return true;
    if (bot.mode === 'cover' && bot.coverPt && bot.modeT < 1.2) return true;
    return false;
}

function botGoapExec(bot, A, c) {
    const key = bot.loadout.utility;
    switch (A.id) {
        case 'attack': {
            const dist = c.f.pos.distanceTo(bot.pos);
            botPickWeapon(bot, dist, false);
            botSetMode(bot, 'engage');
            return true;
        }
        case 'reload': {
            if (bot.reloadLeft > 0 || bot.drawLeft > 0) {
                botSetMode(bot, 'cover');
                return true;
            }
            const pk = bot.loadout.primary,
                P = BOT_ARMORY[bot.weapon];
            if (
                bot.weapon !== pk &&
                botWeaponUsable(bot, pk) &&
                (!P ||
                    P.kind !== 'gun' ||
                    !bot.ammo[bot.weapon] ||
                    bot.ammo[bot.weapon].mag > 0 ||
                    bot.ammo[bot.weapon].res <= 0)
            ) {
                botSwitchWeapon(bot, pk);
                return true;
            }
            botStartReload(bot);
            if (bot.mode !== 'cover') botSetMode(bot, 'cover');
            return true;
        }
        case 'takeCover':
        case 'waitBlind':
            botSetMode(bot, 'cover');
            return true;
        case 'retreat': {
            if (bot.mode !== 'retreat') bot.retPt = botPickRetreatPoint(bot);
            if (bot.retPt) {
                botSetMode(bot, 'retreat');
                return true;
            }
            botSetMode(bot, 'cover');
            return true;
        }
        case 'smoke':
            return botSmokeEscape(bot);
        case 'heal':
            return botStartHeal(bot, c.hpFrac < 0.4 || c.knowAge < 5);
        case 'flash':
        case 'gren': {
            if (!bot.know) return false;
            const U = bot.util[key],
                P = BOT_ARMORY[key];
            if (
                !P ||
                !U ||
                U.count <= 0 ||
                U.cd > 0 ||
                bot.drawLeft > 0 ||
                bot.reloadLeft > 0 ||
                bot.throwPlan ||
                bot.healLeft > 0
            )
                return false;
            const tgt = bot.know.pos.clone();
            if (bot.know.src === 'see') tgt.addScaledVector(bot.know.vel, 0.5);
            if (key === 'flash') {
                if (!botPlanThrow(bot, 'flash', tgt, 5, 18)) return false;
                bot.pushAfterFlash = 3.2;
                return true;
            }
            if (key === 'grenade') return botPlanThrow(bot, 'grenade', tgt, 6, 24);
            if (key === 'molotov') return botPlanThrow(bot, 'molotov', tgt, 5, 22);
            return false;
        }
        case 'pushBlind':
            bot.rushT = 2.5;
            botSetMode(bot, 'hunt');
            return true;
        case 'hunt': {
            if (c.long && c.knowAge >= 3) {
                if (bot.mode !== 'search') bot.searchPt = null;
                botSetMode(bot, 'search');
                return true;
            }
            if (c.foeReload && !bot.rushedReload) {
                bot.rushedReload = true;
                if (bot.know) bot.know.t = Date.now();
                bot.holdPt = null;
                bot.holdCool = Math.max(bot.holdCool, 6);
                bot.hv = bot.hv || {};
                bot.hv.rush = (bot.hv.rush | 0) + 1;
            }
            botSetMode(bot, 'hunt');
            return true;
        }
        case 'ambush': {
            if (bot.mode === 'hold') return true;
            const PS = c.PS;
            let lp = null;
            if (PS.lurk > 0 && c.knowAge > 1 && c.knowAge < 6) lp = botPickAmbushNear(bot);
            botSetMode(bot, 'hold');
            bot.holdPt = lp;
            bot.holdMax = lp ? 8 + Math.random() * 7 : PS.holdSec * (0.7 + Math.random() * 0.6);
            return true;
        }
        case 'search': {
            if (bot.bored > 45 && bot.nav) {
                bot.bored = 0;
                bot.holdCool = 30;
                bot.holdPt = null;
                const sp0 = botFoeSpawn(bot);
                if (sp0) bot.searchPt = new THREE.Vector3(sp0.x * 0.6, bot.pos.y, sp0.z * 0.6);
            }
            botSetMode(bot, 'search');
            return true;
        }
    }
    return false;
}

function botDecideGoap(bot) {
    const E = bot.E,
        f = bot.foe;
    if (bot.threats && bot.threats.length) {
        botSetMode(bot, 'evade');
        return;
    }
    if (bot.throwLeft > 0 || bot.healLeft > 0) return;
    {
        const remainMs = duel.battleStartMs && !isDuelRespawnMode() ? duelTimeLeftMs() : 1e9;
        const foeHp = f.isPlayer ? pvp.hp : f.other.hp;
        bot.timePress = remainMs < 30000 ? (bot.hp > foeHp + 5 ? -1 : bot.hp < foeHp - 5 ? 1 : 0) : 0;
    }
    const c = botGoapWorld(bot);
    if (botGoapCommit(bot, c)) {
        bot.goap = bot.goap || { goal: 'kill', plan: [] };
        return;
    }
    const goals = botGoapGoals(bot, c);
    const banned = {};
    for (let tries = 0; tries < 3; tries++) {
        let chosen = null,
            plan = null;
        for (const g of goals) {
            if ((c.state & g.want.mask) === g.want.val) continue;
            const p = botGoapPlan(bot, c, g, banned);
            if (p && p.length) {
                chosen = g;
                plan = p;
                break;
            }
        }
        if (!plan) {
            botSetMode(bot, 'search');
            bot.goap = { goal: 'kill', plan: ['search'] };
            return;
        }
        const A = plan[0];
        if (botGoapExec(bot, A, c)) {
            bot.goap = { goal: chosen.id, plan: plan.map((x) => x.id) };
            return;
        }
        banned[A.id] = true;
    }
    botSetMode(bot, 'search');
}

const BOT_GOAP = { enabled: true };
function botDecide(bot) {
    if (BOT_GOAP.enabled) botDecideGoap(bot);
    else botDecideLegacy(bot);
}

function botDecideLegacy(bot) {
    const E = bot.E,
        f = bot.foe;
    const now = Date.now();

    if (bot.threats && bot.threats.length) {
        botSetMode(bot, 'evade');
        return;
    }
    if (bot.throwLeft > 0 || bot.healLeft > 0) return;

    {
        const remainMs = duel.battleStartMs && !isDuelRespawnMode() ? duelTimeLeftMs() : 1e9;
        const foeHp = f.isPlayer ? pvp.hp : f.other.hp;
        bot.timePress = remainMs < 30000 ? (bot.hp > foeHp + 5 ? -1 : bot.hp < foeHp - 5 ? 1 : 0) : 0;
    }
    const knowAge = bot.know ? (now - bot.know.t) / 1000 : 99;
    if (bot.perceived && !f.down) {
        const dist = f.pos.distanceTo(bot.pos);
        botPickWeapon(bot, dist, false);
        const w = bot.weapon,
            P = BOT_ARMORY[w],
            a = bot.ammo[w];
        const empty = P && P.kind === 'gun' && isFinite(P.mag) && a && a.mag === 0;

        if (empty) {
            botSetMode(bot, 'cover');
            return;
        }

        const PS = bot.persona || BOT_PERSONAS.balanced;
        const aggressive =
            bot.enemyHpEst <= 60 &&
            Math.random() <
                E.push + PS.push + 0.3 * bot.tilt + (bot.timePress > 0 ? 0.5 : 0) + bot.mem.retreat * E.learn * 0.3;

        if (PS.peek > 0) {
            if (bot.mode === 'cover' && bot.peekHold > 0) {
                bot.peekHold -= E.think;
                return;
            }
            if (bot.mode === 'engage' && bot.modeT > 1.3 + Math.random() * 1.5 && Math.random() < PS.peek && bot.nav) {
                bot.peekHold = 0.9 + Math.random() * 0.8;
                botSetMode(bot, 'cover');
                return;
            }
        }
        if (bot.timePress < 0 && bot.nav && bot.mode !== 'retreat' && bot.retCool <= 0 && bot.enemyHpEst > 0) {
            bot.retPt = botPickRetreatPoint(bot);
            if (bot.retPt) {
                botSetMode(bot, 'retreat');
                return;
            }
        }
        if (
            bot.hp < PS.retreatHp * (1 - 0.6 * Math.max(0, bot.tilt)) * pvp.maxHp &&
            bot.enemyHpEst > bot.hp + 15 &&
            !aggressive &&
            E.think <= 0.8
        ) {
            if (botSmokeEscape(bot)) return;

            if (bot.nav && bot.mode !== 'retreat' && bot.retCool <= 0) {
                bot.retPt = botPickRetreatPoint(bot);
            }
            if (bot.retPt && bot.retCool <= 0) {
                botSetMode(bot, 'retreat');
                return;
            }
            botSetMode(bot, 'cover');
            return;
        }
        botSetMode(bot, 'engage');
        return;
    }

    if (botUtilityPlan(bot, knowAge)) return;

    if (bot.foeReloadUntil > performance.now() / 1000 && !bot.rushedReload && bot.know && bot.mode !== 'retreat') {
        bot.rushedReload = true;
        const PSr = bot.persona || BOT_PERSONAS.balanced;
        if (
            bot.hp > 0.3 * pvp.maxHp &&
            Math.random() <
                Math.max(0.05, Math.min(0.85, 0.22 + PSr.push * 0.6 + bot.E.push * 0.35 + 0.2 * Math.max(0, bot.tilt)))
        ) {
            bot.holdPt = null;
            bot.holdCool = Math.max(bot.holdCool, 6);
            bot.know.t = Date.now();
            botSetMode(bot, 'hunt');
            bot.hv = bot.hv || {};
            bot.hv.rush = (bot.hv.rush | 0) + 1;
            return;
        }
    }

    if (knowAge > 1.6 && bot.reloadLeft <= 0 && bot.drawLeft <= 0) {
        const pk = bot.loadout.primary;
        const P = BOT_ARMORY[bot.weapon],
            a = bot.ammo[bot.weapon];
        if (bot.weapon !== pk && botWeaponUsable(bot, pk) && (!P || P.kind !== 'gun' || !a || a.mag > 0 || a.res <= 0))
            botSwitchWeapon(bot, pk);
        else if (
            P &&
            P.kind === 'gun' &&
            isFinite(P.mag) &&
            a &&
            a.mag / P.mag + (bot.ammoOver || 0) < bot.persona.reloadAt &&
            a.res > 0
        )
            botStartReload(bot);
        else if (bot.weapon === 'medkit' || (P && P.kind !== 'gun' && bot.weapon !== pk && botWeaponUsable(bot, pk)))
            botSwitchWeapon(bot, pk);
    }
    const PS2 = bot.persona || BOT_PERSONAS.balanced;

    if (
        bot.nav &&
        bot.retCool <= 0 &&
        bot.hp < PS2.retreatHp * (1 - 0.6 * Math.max(0, bot.tilt)) * pvp.maxHp &&
        bot.mode !== 'retreat' &&
        bot.mode !== 'hold'
    ) {
        bot.retPt = botPickRetreatPoint(bot);
        if (bot.retPt) {
            botSetMode(bot, 'retreat');
            return;
        }
    }
    if (bot.mode === 'retreat' && bot.retPt && bot.modeT < 14) return;
    if (bot.mode === 'retreat') {
        botSetMode(bot, 'hold');
        bot.holdPt = bot.retPt || null;
        bot.holdMax = 8 + Math.random() * 7;
        bot.retPt = null;
        bot.retCool = 35;
        return;
    }

    if (bot.bored > 45 && bot.nav) {
        bot.bored = 0;
        bot.holdCool = 30;
        bot.holdPt = null;
        const sp0 = botFoeSpawn(bot);
        if (sp0) bot.searchPt = new THREE.Vector3(sp0.x * 0.6, bot.pos.y, sp0.z * 0.6);
        botSetMode(bot, 'search');
        return;
    }

    if (
        PS2.lurk > 0 &&
        bot.nav &&
        bot.know &&
        knowAge > 1 &&
        knowAge < 6 &&
        bot.holdCool <= 0 &&
        bot.mode !== 'hold' &&
        bot.mode !== 'retreat' &&
        Math.random() < PS2.lurk * 0.5
    ) {
        const lp = botPickAmbushNear(bot);
        if (lp) {
            botSetMode(bot, 'hold');
            bot.holdPt = lp;
            bot.holdMax = 8 + Math.random() * 7;
            return;
        }
    }
    if (bot.timePress > 0 && bot.mode === 'hold') {
        bot.holdCool = 99;
        bot.holdPt = null;
        botSetMode(bot, 'hunt');
        return;
    }
    if (bot.mode === 'hold') {
        if (bot.modeT < bot.holdMax) return;
        bot.holdCool = 12;
        bot.holdPt = null;
    } else if (
        bot.nav &&
        bot.holdCool <= 0 &&
        PS2.hold > 0 &&
        knowAge > 2 &&
        Math.random() < PS2.hold * 0.12 * bot.E.think
    ) {
        botSetMode(bot, 'hold');
        bot.holdPt = null;
        bot.holdMax = PS2.holdSec * (0.7 + Math.random() * 0.6);
        return;
    }
    if (bot.mode === 'cover' && bot.reloadLeft > 0) return;
    if (bot.mode === 'cover' && bot.coverPt && bot.modeT < 1.2) return;
    if (bot.know && knowAge < 8 + PS2.huntExtra) {
        if (botStyleOf(BOT_ARMORY[botPlanWeapon(bot)]) === 'long' && knowAge >= 3) {
            if (bot.mode !== 'search') bot.searchPt = null;
            botSetMode(bot, 'search');
            return;
        }

        botSetMode(bot, 'hunt');
        return;
    }
    botSetMode(bot, 'search');
}

function botUtilityPlan(bot, knowAge) {
    const E = bot.E;
    const key = bot.loadout.utility,
        U = bot.util[key],
        P = BOT_ARMORY[key];
    if (
        !P ||
        !U ||
        U.count <= 0 ||
        U.cd > 0 ||
        bot.drawLeft > 0 ||
        bot.reloadLeft > 0 ||
        bot.throwPlan ||
        bot.healLeft > 0
    )
        return false;
    const hpFrac = bot.hp / pvp.maxHp;
    if (key === 'medkit') {
        if (hpFrac < 0.62 && knowAge > 1.4 && (!bot.know || bot.foe.pos.distanceTo(bot.pos) > 9))
            return botStartHeal(bot, hpFrac < 0.4 || knowAge < 5);
        return false;
    }
    if (!bot.know || Math.random() >= E.grenade * (bot.persona || BOT_PERSONAS.balanced).util) return false;
    const k = bot.know;
    const tgt = k.pos.clone();
    if (k.src === 'see') tgt.addScaledVector(k.vel, 0.5);
    if (key === 'grenade') return knowAge < 3.5 && botPlanThrow(bot, 'grenade', tgt, 6, 24);
    if (key === 'molotov') return knowAge < 4 && botPlanThrow(bot, 'molotov', tgt, 5, 22);
    if (key === 'flash') {
        if (knowAge > 3.5) return false;
        if (!botPlanThrow(bot, 'flash', tgt, 5, 18)) return false;
        bot.pushAfterFlash = 2.4;
        return true;
    }
    return false;
}

function botSmokeEscape(bot) {
    if (bot.loadout.utility !== 'smoke') return false;
    const U = bot.util.smoke;
    if (!U || U.count <= 0 || U.cd > 0 || bot.throwPlan || bot.drawLeft > 0) return false;
    const f = bot.foe.pos,
        me = bot.pos;
    const d = f.distanceTo(me);
    if (d < 5 || d > 36) return false;

    const t = Math.max(4, Math.min(8, d * 0.35)) / d;
    const tgt = new THREE.Vector3(me.x + (f.x - me.x) * t, me.y, me.z + (f.z - me.z) * t);
    if (!botPlanThrow(bot, 'smoke', tgt, 3.5, 12)) return false;
    botSetMode(bot, 'cover');
    return true;
}

function botSetMode(bot, m) {
    if (bot.mode !== m) {
        bot.mode = m;
        bot.modeT = 0;
        bot.path = null;
        bot.tacPt = null;
        bot.flankPt = null;
        bot.flankDone = false;
        bot.flankRoll = Math.random();
        if (m !== 'cover') bot.coverPt = null;
    }
}

const _botWant = { x: 0, z: 0, jump: false };

function botPlanWeapon(bot) {
    for (const slot of ['primary', 'secondary', 'melee']) {
        const k = bot.loadout[slot];
        if (
            k &&
            botWeaponUsable(bot, k) &&
            (BOT_ARMORY[k].kind !== 'gun' || botAmmoFrac(bot, k) > 0 || (bot.ammo[k] && bot.ammo[k].res > 0))
        )
            return k;
    }
    return bot.weapon;
}
