const BOT_MEM_TBLS = ['heat', 'peek', 'death', 'hit', 'kill', 'deal', 'safe'];
function botMemMap(m, map) {
    const mm = m.maps[map] || (m.maps[map] = {});
    for (const t of BOT_MEM_TBLS) if (!mm[t]) mm[t] = {};
    return mm;
}

function botMemAt(tbl, x, z) {
    const cx = Math.round(x / 3),
        cz = Math.round(z / 3);
    let v = 0;
    for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) {
            const w = tbl[cx + dx + ',' + (cz + dz)];
            if (w) v += dx || dz ? w * 0.5 : w;
        }
    return v;
}

function botGeoValue(bot, x, z) {
    if (bot.E.learn <= 0) return 0;
    const mm = botMemMap(bot.mem, duel.map);
    const v =
        botMemAt(mm.kill, x, z) * 1.2 +
        botMemAt(mm.deal, x, z) * 0.5 +
        botMemAt(mm.safe, x, z) * 0.6 -
        botMemAt(mm.death, x, z) * 1.6 -
        botMemAt(mm.hit, x, z) * 0.4;
    return Math.max(-6, Math.min(6, v)) * Math.min(1, bot.E.learn * 1.2);
}

function botMemAdd(bot, tbl, x, z, w) {
    if (bot.E.learn <= 0) return;
    const mm = botMemMap(bot.mem, duel.map),
        k = botMemKey(x, z, 3);
    if (Object.keys(mm[tbl]).length > 500 && !mm[tbl][k]) return;
    mm[tbl][k] = (mm[tbl][k] || 0) + w;
}

function botMemKey(x, z, s) {
    return Math.round(x / s) + ',' + Math.round(z / s);
}

function botMemTop(tbl, n) {
    return Object.keys(tbl)
        .sort((a, b) => tbl[b] - tbl[a])
        .slice(0, n)
        .map((k) => {
            const [x, z] = k.split(',').map(Number);
            return { x, z, w: tbl[k] };
        });
}

const botMatch = { active: false, db: null, bot: null, bots: [], roomId: null, effort: 'medium', spectate: false };
function botIsLive(bot) {
    return botMatch.bots.indexOf(bot) >= 0;
}
const _bv1 = new THREE.Vector3(),
    _bv2 = new THREE.Vector3(),
    _bv3 = new THREE.Vector3(),
    _bv4 = new THREE.Vector3(),
    _bv5 = new THREE.Vector3();
function botGauss() {
    return Math.sqrt(-2 * Math.log(Math.max(1e-6, Math.random()))) * Math.cos(Math.PI * 2 * Math.random());
}

function botWrap(a) {
    return Math.atan2(Math.sin(a), Math.cos(a));
}

const BOT_PERSONAS = {
    balanced: {
        ja: '標準型',
        w: 3,
        retreatHp: 0.37,
        hold: 0.2,
        holdSec: 16,
        patrol: 0.4,
        flank: 0.3,
        push: 0,
        strafe: 0.9,
        closeIn: false,
        huntExtra: 0,
    },
    rusher: {
        ja: '突撃型',
        w: 2,
        retreatHp: 0.2,
        hold: 0,
        holdSec: 0,
        patrol: 0.15,
        flank: 0.2,
        push: 0.35,
        strafe: 1.1,
        closeIn: true,
        huntExtra: 14,
    },
    camper: {
        ja: '籠城型',
        w: 2,
        retreatHp: 0.42,
        hold: 0.85,
        holdSec: 30,
        patrol: 0,
        flank: 0,
        push: -0.2,
        strafe: 0.55,
        closeIn: false,
        huntExtra: -5,
    },
    scout: {
        ja: '偵察型',
        w: 2,
        retreatHp: 0.37,
        hold: 0.1,
        holdSec: 10,
        patrol: 1,
        flank: 0.3,
        push: 0,
        strafe: 0.9,
        closeIn: false,
        huntExtra: 2,
    },
    flanker: {
        ja: '回り込み型',
        w: 2,
        retreatHp: 0.33,
        hold: 0.1,
        holdSec: 10,
        patrol: 0.5,
        flank: 0.9,
        push: 0.1,
        strafe: 1.0,
        closeIn: false,
        huntExtra: 8,
    },
    cautious: {
        ja: '慎重型',
        w: 2,
        retreatHp: 0.6,
        hold: 0.5,
        holdSec: 22,
        patrol: 0.2,
        flank: 0.1,
        push: -0.15,
        strafe: 0.8,
        closeIn: false,
        huntExtra: -2,
    },
    berserker: {
        ja: '狂戦士型',
        w: 1,
        retreatHp: 0.04,
        hold: 0,
        holdSec: 0,
        patrol: 0.1,
        flank: 0.1,
        push: 0.5,
        strafe: 1.2,
        closeIn: true,
        huntExtra: 20,
        nerve: 0,
        slideK: 1.6,
        fidget: 0.3,
    },
    coward: {
        ja: '臆病型',
        w: 1,
        retreatHp: 0.75,
        hold: 0.6,
        holdSec: 25,
        patrol: 0.1,
        flank: 0,
        push: -0.3,
        strafe: 0.7,
        closeIn: false,
        huntExtra: -6,
        nerve: 0.35,
        reloadAt: 0.85,
    },
    trickster: {
        ja: '搦め手型',
        w: 1,
        retreatHp: 0.37,
        hold: 0.15,
        holdSec: 12,
        patrol: 0.5,
        flank: 0.4,
        push: 0,
        strafe: 0.9,
        closeIn: false,
        huntExtra: 2,
        util: 2.2,
    },
    lurker: {
        ja: '闇討ち型',
        w: 1,
        retreatHp: 0.4,
        hold: 0.35,
        holdSec: 14,
        patrol: 0.3,
        flank: 0.5,
        push: -0.05,
        strafe: 0.8,
        closeIn: false,
        huntExtra: -2,
        lurk: 0.8,
    },
    peeker: {
        ja: 'ヒット&アウェイ型',
        w: 1,
        retreatHp: 0.45,
        hold: 0.15,
        holdSec: 12,
        patrol: 0.3,
        flank: 0.2,
        push: 0,
        strafe: 0.8,
        closeIn: false,
        huntExtra: 0,
        peek: 0.55,
    },
    showoff: {
        ja: '目立ちたがり型',
        w: 1,
        retreatHp: 0.3,
        hold: 0,
        holdSec: 0,
        patrol: 0.4,
        flank: 0.2,
        push: 0.15,
        strafe: 1.3,
        closeIn: true,
        huntExtra: 6,
        nerve: 0.05,
        slideK: 2.0,
        fidget: 0.9,
    },
    hothead: {
        ja: '熱くなりやすい型',
        w: 1,
        retreatHp: 0.3,
        hold: 0.1,
        holdSec: 10,
        patrol: 0.3,
        flank: 0.2,
        push: 0.1,
        strafe: 1.0,
        closeIn: true,
        huntExtra: 8,
        tiltK: 1.2,
    },
    methodical: {
        ja: '几帳面型',
        w: 1,
        retreatHp: 0.45,
        hold: 0.3,
        holdSec: 18,
        patrol: 0.5,
        flank: 0.3,
        push: -0.05,
        strafe: 0.85,
        closeIn: false,
        huntExtra: 0,
        nerve: 0.05,
        reloadAt: 0.9,
    },
};

for (const k in BOT_PERSONAS)
    BOT_PERSONAS[k] = Object.assign(
        { lurk: 0, peek: 0, nerve: 0.12, tiltK: 0.5, fidget: 0.12, util: 1, reloadAt: 0.6, slideK: 1 },
        BOT_PERSONAS[k]
    );
function botPickPersona() {
    const keys = Object.keys(BOT_PERSONAS);
    let t = 0;
    for (const k of keys) t += BOT_PERSONAS[k].w;
    let r = Math.random() * t;
    for (const k of keys) {
        r -= BOT_PERSONAS[k].w;
        if (r <= 0) return k;
    }
    return 'balanced';
}

function createDuelBot(id, effortKey, db, roomId) {
    const bot = createDuelBotBase(id, effortKey, db, roomId);
    bot.personaKey = botPickPersona();
    bot.persona = BOT_PERSONAS[bot.personaKey];
    return bot;
}

function createDuelBotBase(id, effortKey, db, roomId) {
    const E = BOT_EFFORT[effortKey] || BOT_EFFORT.medium;
    return {
        id,
        db,
        roomId,
        effortKey,
        E,
        name: botRandomName(),
        personaKey: null,
        persona: null,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        vy: 0,
        onGround: true,
        yaw: 0,
        pitch: 0,
        wy: 0,
        wp: 0,
        aimOfsY: 0,
        aimOfsP: 0,
        jitT: Math.random() * 100,
        hp: pvp.maxHp,
        down: false,
        frozenUntil: 0,
        weapon: 'ar',
        drawLeft: 0,
        ammo: {},
        util: {},
        loadout: { primary: 'ar', secondary: 'glock', melee: 'fist', utility: 'grenade' },
        reloadLeft: 0,
        reloadFor: null,
        fireCd: 0,
        burstLeft: 0,
        burstPause: 0,
        burstFire: null,
        bloom: 0,
        throwLeft: 0,
        throwPlan: null,
        punchCd: 0,
        healLeft: 0,
        heal: null,
        blindLeft: 0,
        timers: [],
        history: { rounds: [], wins: {}, losses: {} },
        taste: null,
        roundNoted: false,

        visible: false,
        seeT: 0,
        reactNeed: E.react,
        perceived: false,
        lostT: 99,
        lastSeenAt: -1e9,
        lastLostAt: -1e9,
        know: null,
        trackPos: new THREE.Vector3(),
        aimHead: false,
        enemyHpEst: pvp.maxHp,
        dealtThisLife: 0,

        mode: 'idle',
        thinkT: 0,
        path: null,
        pathI: 0,
        pathGoal: null,
        pathT: 0,
        stuckT: 0,
        lastProg: new THREE.Vector3(),
        strafeDir: 1,
        strafeT: 0,
        coverPt: null,
        peekPt: null,
        modeT: 0,
        jumpCd: 0,
        searchPt: null,

        netT: 0,
        netSeq: 0,
        evSeq: 0,
        roundStart: 0,
        readySent: 0,
        matchId: null,
        unsub: [],
        shots: [],

        mem: botLoadMemory(),
        memT: 0,
        wasHidden: true,
        retreatWatch: null,
        savedMatch: null,
        nav: null,
        foe: BOT_PLAYER_FOE,
        tacPt: null,
        tacT: 0,
        route: null,
        holdPt: null,
        retPt: null,
        flankPt: null,
        flankDone: false,
        holdCool: 0,
        retCool: 0,
        timePress: 0,
        tilt: 0,
        form: 1,
        bored: 0,
        glanceLeft: 0,
        glancePt: null,
        startleT: 0,
        peekHold: 0,
        holdMax: 20,
        scanT: 0,
        scanIdx: 0,
    };
}

function botResetForRound(bot, spawn) {
    bot.form = 0.88 + Math.random() * 0.3;
    bot.bored = 0;
    bot.glanceLeft = 0;
    bot.startleT = 0;
    bot.peekHold = 0;
    bot.route = null;
    bot.holdPt = null;
    bot.retPt = null;
    bot.flankPt = null;
    bot.flankDone = false;
    bot.holdCool = 0;
    bot.retCool = 0;
    bot.dealSeen = 0;
    bot.hp = pvp.maxHp;
    bot.down = false;
    bot.grappled = null;
    bot.frozenUntil = 0;
    bot.frozenAdmin = false;
    bot.kbx = 0;
    bot.kbz = 0;
    bot.disarmUntil = 0;
    bot.slowUntil = 0;
    bot.spinUntil = 0;
    bot.timers.length = 0;

    const lo = bot.forceLoadout || bot.loadout;
    botInitLoadout(bot, lo);
    bot.weapon = lo.primary;
    bot.drawLeft = 0;
    bot.reloadLeft = 0;
    bot.reloadFor = null;
    bot.fireCd = 0;
    bot.burstLeft = 0;
    bot.burstFire = null;
    bot.bloom = 0;
    bot.throwLeft = 0;
    bot.throwPlan = null;
    bot.healLeft = 0;
    bot.heal = null;
    bot.blindLeft = 0;
    bot.punchCd = 0;
    bot.epAcc = 0;
    bot.roundNoted = false;
    bot.visible = false;
    bot.seeT = 0;
    bot.perceived = false;
    bot.know = null;
    bot.enemyHpEst = pvp.maxHp;
    bot.dealtThisLife = 0;
    bot.mode = 'idle';
    bot.path = null;
    bot.coverPt = null;
    bot.peekPt = null;
    bot.searchPt = null;
    bot.shots.length = 0;
    bot.escapePt = null;
    bot.slide = null;
    bot.slideCd = 0;
    if (bot.threats) bot.threats.length = 0;
    if (bot.threatSeen) bot.threatSeen.clear();
    bot.vel.set(0, 0, 0);
    bot.vy = 0;
    bot.wy = 0;
    bot.wp = 0;
    bot.aimOfsY = 0;
    bot.aimOfsP = 0;
    bot.spawn = spawn || null;
    if (spawn) {
        bot.pos.set(spawn.x, duelGroundAt(spawn.x, spawn.z), spawn.z);
        bot.yaw = Math.atan2(-spawn.x, -spawn.z);
        bot.pitch = 0;
    }
    if (!bot.forceLoadout) {
        botAfter(bot, 0.4 + Math.random() * 0.6, () => {
            if (!botIsLive(bot) || botFighting(bot)) return;
            const nl = botComposeLoadout(bot);
            botInitLoadout(bot, nl);
            bot.weapon = nl.primary;
            botSendState(bot, true);
            botSendPresence(bot);
        });
    } else botSendPresence(bot);
}

function botSendPresence(bot) {
    const lo = BOT_SLOT_ORDER.map((s) => bot.loadout[s]).join('.');
    bot.db
        .ref('rooms/' + bot.roomId + '/presence/' + bot.id)
        .set({ nm: bot.name, g: bot.gm || 'duelArena', aa: 0, lo, am: '', hp: Math.round(bot.hp), ad: 0, os: 0 });
}

function botNoteRoundEnd(bot, won) {
    if (bot.roundNoted) return;
    bot.roundNoted = true;
    botMemAdd(bot, won ? 'kill' : 'death', bot.pos.x, bot.pos.z, 3);

    {
        const PSm = bot.persona || BOT_PERSONAS.balanced;
        bot.tilt = Math.max(-0.5, Math.min(1, bot.tilt + (won ? -0.25 : PSm.tiltK * 0.8)));
    }
    const H = bot.history,
        lo = bot.loadout;
    const tbl = won ? H.wins : H.losses;
    for (const slot of ['primary', 'secondary']) {
        const k = lo[slot];
        if (k) tbl[k] = Math.min(3, (tbl[k] || 0) + (slot === 'primary' ? 1 : 0.5));
    }
    H.rounds.push({ won, primary: lo.primary, secondary: lo.secondary, melee: lo.melee, utility: lo.utility });
    if (H.rounds.length > 12) H.rounds.shift();
}

function botEye(bot, out) {
    return out.set(bot.pos.x, bot.pos.y + EYE_HEIGHT - (bot.slide ? CAMERA_SLIDE_DROP_TARGET : 0), bot.pos.z);
}

function botMyHead(out) {
    const h = player.userData.head;
    if (h) {
        h.getWorldPosition(out);
        return out;
    }
    return out.set(player.position.x, player.position.y + 1.4, player.position.z);
}

function botMyChest(out) {
    const t = player.userData.torso;
    if (t) {
        t.getWorldPosition(out);
        return out;
    }
    return out.set(player.position.x, player.position.y + 0.9, player.position.z);
}

const BOT_PLAYER_FOE = {
    isPlayer: true,
    other: null,
    get id() {
        return localPlayerId;
    },
    get pos() {
        return player.position;
    },
    get down() {
        return pvp.isDown;
    },
    get hp() {
        return pvp.hp;
    },
    head(out) {
        return botMyHead(out);
    },
    chest(out) {
        return botMyChest(out);
    },
    loud() {
        return (
            state.onGround &&
            (state.isRunning || Math.hypot(state.moveForward, state.moveRight) > 0.6) &&
            !state.crouching
        );
    },
    sliding() {
        return !!state.sliding;
    },
};

function botBotFoe(other) {
    return {
        isPlayer: false,
        other,
        get id() {
            return other.id;
        },
        get pos() {
            return other.pos;
        },
        get down() {
            return other.down;
        },
        get hp() {
            return other.hp;
        },
        head(out) {
            return out.set(other.pos.x, other.pos.y + (other.slide ? 0.78 : 1.4), other.pos.z);
        },
        chest(out) {
            return out.set(other.pos.x, other.pos.y + (other.slide ? 0.45 : 0.9), other.pos.z);
        },
        loud() {
            return other.onGround && !other.slide && Math.hypot(other.vel.x, other.vel.z) > 4.2;
        },
        sliding() {
            return !!other.slide;
        },
    };
}

function botRoomRef(bot, sub) {
    return bot.db.ref('rooms/' + bot.roomId + '/' + sub);
}

function botWorldLive() {
    return duel.active || !!botMatch.rangeRoom;
}

function botFighting(bot) {
    if (bot.free) return botWorldLive() && !bot.down && Date.now() >= (bot.freeGo || 0);
    if (!duel.active || bot.down || duel.timeUp || (duelFreezeMovement && !duel.spectator)) return false;
    const ph = String(duel.phase || '');
    if (ph.indexOf('countdown-') !== 0) return false;
    return Date.now() >= duelEffectiveRoundStart(bot.roundStart || 0);
}

function botConnect(bot) {
    const R = 'rooms/' + bot.roomId + '/';
    bot.db
        .ref(R + 'presence/' + bot.id)
        .set({ nm: bot.name, g: bot.gm || 'duelArena', aa: 0, lo: '', am: '', hp: pvp.maxHp, ad: 0, os: 0 });
    const sub = (path, type, cb) => {
        const r = bot.db.ref(R + path);
        r.on(type, cb);
        bot.unsub.push(() => r.off(type, cb));
    };

    sub('hits/' + bot.id, 'child_added', (snap) => {
        const d = snap.val();
        snap.ref.remove();
        if (d) botTakeHit(bot, d);
    });

    sub('round', 'value', (snap) => {
        const d = snap.val();
        if (d) botOnRound(bot, d);
    });

    sub('votes', 'value', (snap) => {
        const v = snap.val() || {};
        const mine = v[localPlayerId];
        if (mine && v[bot.id] !== mine)
            setTimeout(
                () => {
                    if (botIsLive(bot)) bot.db.ref(R + 'votes/' + bot.id).set(mine);
                },
                700 + Math.random() * 600
            );
    });

    sub('rematch', 'value', (snap) => {
        const v = snap.val() || {};
        if (v[localPlayerId] === 'yes' && v[bot.id] !== 'yes')
            setTimeout(() => {
                if (botIsLive(bot)) bot.db.ref(R + 'rematch/' + bot.id).set('yes');
            }, 500);
    });

    sub('admin/' + bot.id, 'child_added', (snap) => {
        const d = snap.val();
        snap.ref.remove();
        if (d && d.from) botApplyAdminCommand(bot, d);
    });

    sub('events', 'child_added', (snap) => botHearEvent(bot, snap));
    sub('events', 'child_changed', (snap) => botHearEvent(bot, snap));
    botSendState(bot, true);
}

function botKnock(bot, dirX, dirZ, speed, up) {
    const l = Math.hypot(dirX, dirZ) || 1;
    bot.kbx = (bot.kbx || 0) + (dirX / l) * speed;
    bot.kbz = (bot.kbz || 0) + (dirZ / l) * speed;
    if (up > 0) {
        bot.vy = up;
        bot.onGround = false;
    }
}

function botApplyAdminCommand(bot, d) {
    if (!adminReal()) return;
    const nowMs = performance.now();
    switch (d.c) {
        case 'launch':
            botKnock(bot, Math.sin(bot.yaw), Math.cos(bot.yaw), 13, 22);
            break;
        case 'kill':
            if (!bot.down) botDie(bot, null, 'admin');
            break;
        case 'nuke':
            if (!bot.down) {
                if (!(typeof srvBgNow === 'function' && srvBgNow())) {
                    try {
                        explodeGrenade(bot.pos.clone(), d.from || null, false, true);
                    } catch (e) {}
                }
                botKnock(bot, Math.sin(bot.yaw), Math.cos(bot.yaw), -9, 14);
                botDie(bot, null, 'admin');
            }
            break;
        case 'hp':
            if (bot.down) break;
            bot.hp = Math.max(0, Math.min(pvp.maxHp, bot.hp + (Number(d.v) || 0)));
            if (bot.hp <= 0) botDie(bot, null, 'admin');
            break;
        case 'ammo':
            for (const k in bot.ammo) {
                const P = BOT_ARMORY[k];
                if (P && P.kind === 'gun' && isFinite(P.mag)) {
                    bot.ammo[k].mag = P.mag;
                    bot.ammo[k].res = P.res;
                }
            }
            break;
        case 'drain':
            for (const k in bot.ammo) {
                const P = BOT_ARMORY[k];
                if (P && P.kind === 'gun' && isFinite(P.mag)) {
                    bot.ammo[k].mag = 0;
                    bot.ammo[k].res = 0;
                }
            }
            break;
        case 'freeze':
            bot.frozenUntil = d.v ? nowMs + 3600 * 1000 : 0;
            bot.frozenAdmin = !!d.v;
            break;
        case 'blind':
            bot.blindLeft = Math.max(bot.blindLeft || 0, 3.5);
            bot.perceived = false;
            bot.visible = false;
            break;
        case 'disarm':
            bot.disarmUntil = nowMs + ADMIN_DISARM_SEC * 1000;
            break;
        case 'spin':
            bot.spinUntil = nowMs + ADMIN_SPIN_SEC * 1000;
            break;
        case 'slow':
            bot.slowUntil = nowMs + ADMIN_SLOW_SEC * 1000;
            break;
        case 'god':
            bot.god = !!d.v;
            break;
        case 'bring':
            if (typeof d.x === 'number' && typeof d.z === 'number') {
                bot.pos.set(d.x, typeof d.y === 'number' ? d.y : bot.pos.y, d.z);
                bot.vy = 0;
                bot.vel.set(0, 0, 0);
                bot.path = null;
            }
            break;
    }
    bot.hv = bot.hv || {};
    bot.hv.admin = (bot.hv.admin | 0) + 1;
    botSendState(bot, true);
}

function botDisconnect(bot) {
    for (const u of bot.unsub) {
        try {
            u();
        } catch (e) {}
    }
    bot.unsub.length = 0;
}

function botOnRound(bot, d) {
    if (d.matchId) bot.matchId = d.matchId;

    if (botMatch.spectate && d.phase === 'vote' && bot.votedFor !== d.voteStartAt) {
        bot.votedFor = d.voteStartAt;
        setTimeout(
            () => {
                if (botIsLive(bot))
                    bot.db.ref('rooms/' + bot.roomId + '/votes/' + bot.id).set(botMatch.mapChoice || 'random');
            },
            500 + Math.random() * 500
        );
    }

    if (d.phase === 'vote' && d.spawns && d.spawns[bot.id] && bot.pos.lengthSq() < 1e-6) {
        const sp = d.spawns[bot.id];
        bot.pos.set(sp.x, duelGroundAt(sp.x, sp.z), sp.z);
    }
    if (d.phase === 'countdown' && d.startAt && d.startAt !== bot.roundStart) {
        bot.roundStart = d.startAt;
        const sp = (d.spawns && d.spawns[bot.id]) || null;
        botResetForRound(bot, sp);
        bot.readySent = 0;

        const st = d.startAt;
        setTimeout(
            () => {
                if (botIsLive(bot) && bot.roundStart === st)
                    bot.db.ref('rooms/' + bot.roomId + '/loadoutReady/' + st + '/' + bot.id).set(true);
            },
            1200 + Math.random() * 1500
        );
        botSendState(bot, true);
    }
    if (d.phase === 'matchEnd' && bot.savedMatch !== (d.matchId || d.ts)) {
        bot.savedMatch = d.matchId || d.ts;
        bot.mem.age = (bot.mem.age | 0) + 1;
        if (!bot.noSave) botSaveMemory(bot.mem);
    }
}

function botSendState(bot, force) {
    const ry = Math.round(bot.yaw * 100) / 100;
    let s = 0;
    if (bot.onGround) s |= NET_FLAG_ON_GROUND;
    if (bot.slide) s |= NET_FLAG_SLIDING;
    const sp = Math.hypot(bot.vel.x, bot.vel.z);
    if (sp > 4.2) s |= NET_FLAG_RUNNING;
    if (bot.down) s |= NET_FLAG_DOWN | encodeFinisherBits(bot.finisher);
    if (bot.frozenUntil > performance.now()) s |= NET_FLAG_FROZEN;
    s |= (botReactKind(bot) & 3) << NET_REACT_SHIFT;
    const f = (bot.vel.x * Math.sin(bot.yaw) + bot.vel.z * Math.cos(bot.yaw)) / MOVE_SPEED;
    const r = (bot.vel.x * -Math.cos(bot.yaw) + bot.vel.z * Math.sin(bot.yaw)) / MOVE_SPEED;
    s |= encodeMoveAxis(f) << NET_MOVE_SHIFT_F;
    s |= encodeMoveAxis(r) << NET_MOVE_SHIFT_R;
    bot.netSeq = (bot.netSeq + 1) & 0xfff;
    if (bot.epistolUntil > performance.now() / 1000 && !bot.down) s |= NET_FLAG_EPISTOL_FIRING;
    const w = encodeWeaponKey(bot.down ? null : bot.weapon);
    botRoomRef(bot, 'players/' + bot.id).set({
        x: Math.round(bot.pos.x * 100) / 100,
        y: Math.round(bot.pos.y * 100) / 100,
        z: Math.round(bot.pos.z * 100) / 100,
        yaw: ry,
        s,
        w,
        n: bot.netSeq,
        p: Math.round(bot.pitch * 50) / 50,
    });
}

function botEmit(bot, type, weaponKind, extra) {
    bot.evSeq++;
    const packet = compactEventExtra(extra || {});
    packet.t = encodeEventType(type);
    const k = encodeEventWeapon(weaponKind);
    if (k !== null) packet.k = k;
    packet.q = bot.evSeq;
    packet.s = Date.now();
    botRoomRef(bot, 'events/' + bot.id).set(packet);
}

const _botHE = { x: 0, z: 0 };
function botHearErr(bot, sigma) {
    const now = performance.now() / 1000;
    const hb = bot.hearBias || (bot.hearBias = { x: 0, z: 0, t: -99 });
    if (now - hb.t > 2.2) {
        hb.x = botGauss() * sigma;
        hb.z = botGauss() * sigma;
        hb.t = now;
    }
    _botHE.x = hb.x + botGauss() * sigma * 0.25;
    _botHE.z = hb.z + botGauss() * sigma * 0.25;
    return _botHE;
}

function botHearEvent(bot, snap) {
    if (snap.key !== bot.foe.id) return;
    const raw = snap.val();
    if (!raw) return;
    const d = expandRemoteEvent(raw, snap.key);
    if (d.type !== 'fire' && d.type !== 'throw' && d.type !== 'reload') return;
    if (bot.down) return;
    const src = typeof d.bx === 'number' ? _bv1.set(d.bx, d.by, d.bz) : _bv1.copy(bot.foe.pos);
    const dist = src.distanceTo(bot.pos);
    if (dist > 70 * bot.E.hearM) return;
    if (d.type === 'reload') {
        if (dist > 26 * bot.E.hearM) return;
        bot.foeReloadUntil = performance.now() / 1000 + 1.8;
        bot.rushedReload = false;
    }
    if (bot.perceived && bot.visible) return;
    const he = botHearErr(bot, 0.6 + (dist * 0.05) / bot.E.hearM);
    botLearnPos(bot, _bv2.set(bot.foe.pos.x + he.x, bot.foe.pos.y, bot.foe.pos.z + he.z), 'hear');
}

function botLearnPos(bot, p, src) {
    if (!bot.know) bot.know = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), t: 0, src };
    bot.know.pos.copy(p);
    bot.know.t = Date.now();
    bot.know.src = src;
    bot.know.ofs = null;
    bot.know.prefireRoll = undefined;
    if (src !== 'see') bot.know.vel.set(0, 0, 0);
}

function botTakeHit(bot, d) {
    if (bot.down || !botWorldLive()) return;
    if (bot.god) return;
    if (d.weaponKind === 'grappler') {
        bot.grappled = {
            to: new THREE.Vector3(+d.px || bot.pos.x, +d.py || bot.pos.y, +d.pz || bot.pos.z),
            t: 0,
            pulling: true,
            stunLeft: GRAPPLER.stunAfter,
            blockedT: 0,
        };
        bot.vel.set(0, 0, 0);
        bot.reloadLeft = 0;
        bot.burstLeft = 0;
        return;
    }
    if (d.weaponKind === 'cooler' && +d.fz > 0) {
        bot.frozenUntil = performance.now() + Math.min(5, +d.fz) * 1000;
        bot.frozenAdmin = false;
    }
    if (d.weaponKind === 'nailgun' && d.sl === 1)
        bot.slowUntil = Math.max(bot.slowUntil || 0, performance.now() + VT_NAIL.slow * 1000);
    const amt = +d.amount || 0;
    if (amt <= 0) return;

    if (d.weaponKind !== 'cooler' && bot.frozenUntil > performance.now() && !bot.frozenAdmin) {
        bot.frozenUntil = 0;
        bot.slowUntil = performance.now() + COOLER.thawSlowSec * 1000;
        playIceShatterSound(bot.pos, 0.8);
    }
    bot.hp = Math.max(0, bot.hp - amt);
    bot.lastHitT = performance.now() / 1000;
    botMemAdd(bot, 'hit', bot.pos.x, bot.pos.z, Math.min(3, amt / 12));
    if (bot.heal && !bot.heal.quick && amt >= 5) {
        bot.healLeft = 0.01;
        bot.heal = null;
    }

    if (!bot.visible)
        botLearnPos(
            bot,
            _bv1.set(bot.foe.pos.x + botGauss() * 1.2, bot.foe.pos.y, bot.foe.pos.z + botGauss() * 1.2),
            'hit'
        );
    bot.reactNeed = Math.min(bot.reactNeed, bot.E.react * 0.7);
    if (bot.hp <= 0) botDie(bot, d.from || bot.foe.id, d.weaponKind);
}

function botDie(bot, killer, weaponKind) {
    if (bot.down) return;
    bot.down = true;
    bot.hp = 0;
    if (botMatch.rangeRoom && killer === localPlayerId) killSndPlay(true);
    bot.finisher = finisherCodeForKiller(killer || (bot.foe && bot.foe.id));
    botNoteRoundEnd(bot, false);
    bot.healLeft = 0;
    bot.heal = null;
    bot.vel.set(0, 0, 0);
    const R = 'rooms/' + bot.roomId + '/';
    bot.db.ref(R + 'kills').push({
        killer: killer || bot.foe.id,
        victim: bot.id,
        victimName: bot.name,
        weaponKind: weaponKind || null,
        assisters: [],
        match: bot.matchId || duel.matchId || null,
        ts: Date.now(),
    });
    bot.db.ref(R + 'deathReport').push({
        victim: bot.id,
        roundStartAt: bot.roundStart || 0,
        ts: Date.now(),
        killer: killer || null,
        wk: weaponKind || null,
    });
    botSendState(bot, true);
}

function duelBotBlastSelf(pos, fromId) {
    const bot = botMatch.bots.find((b) => b.id === fromId);
    if (!bot) return;
    botBlastFoe(bot, pos, {
        radius: GRENADE.radius,
        max: GRENADE.damageMax,
        min: GRENADE.damageMin,
        core: GRENADE.coreRadius,
        kind: 'grenade',
    });
}

function updateBotMatch(delta) {
    if (!botMatch.bots.length) return;
    const dt = Math.min(0.05, delta);

    let nav = null;
    if (gameMode === 'duelArena') {
        nav = botNavCache[activeDuelMap];
        if (!nav) nav = botNavBegin(activeDuelMap);
        if (nav && !nav.ready) botNavBuildStep(nav, 5000);
        if (nav && !nav.ready) nav = null;
        if (nav) botPoiStep(nav, 10);
    } else if (botMatch.rangeRoom && gameMode === 'arena') {
        nav = botNavCache['range-bot-room'];
        if (!nav) nav = botNavBegin('range-bot-room', rangeBotRoomNavOpts());
        if (nav && !nav.ready) botNavBuildStep(nav, 5000);
        if (nav && !nav.ready) nav = null;
        if (nav) botPoiStep(nav, 10);
    }
    for (const bot of botMatch.bots) {
        bot.nav = nav;

        try {
            botStepShots(bot, dt);
            if (!bot.down) botThinkAndAct(bot, dt);
            botPhysics(bot, dt);
        } catch (err) {
            if ((botMatch.errCount = (botMatch.errCount | 0) + 1) <= 3)
                console.error('[bot] 例外(自分のフレームは続行)', err);
        }
        bot.netT += dt;
        if (bot.netT >= 1 / 30) {
            bot.netT = 0;
            botSendState(bot);
        }
    }
}

function botPhysics(bot, dt) {
    const p = bot.pos;
    if (bot.down || !botFighting(bot) || bot.frozenUntil > performance.now()) {
        bot.vel.x = 0;
        bot.vel.z = 0;
    }
    let sm = 1;
    if (bot.slowUntil > performance.now()) sm = 0.5;
    if (isSplashActive() && bot.onGround && p.y < -0.05) sm *= SPLASH.slow;
    let dx = bot.vel.x * dt * sm,
        dz = bot.vel.z * dt * sm;
    const gr = bot.grappled;
    let grStep = 0;
    if (gr) {
        gr.t += dt;
        if (gr.pulling) {
            const tx = gr.to.x - p.x,
                tz = gr.to.z - p.z,
                flat = Math.hypot(tx, tz);
            if (flat <= GRAPPLER.enemyStopDist || gr.t >= GRAPPLER.maxPullTime || gr.blockedT > 0.3) gr.pulling = false;
            else {
                grStep = Math.min(GRAPPLER.pullSpeed * dt, flat - GRAPPLER.enemyStopDist);
                dx = (tx / flat) * grStep;
                dz = (tz / flat) * grStep;
            }
        } else {
            gr.stunLeft -= dt;
            if (gr.stunLeft <= 0) bot.grappled = null;
        }
    }
    const gx0 = p.x,
        gz0 = p.z;
    if (bot.kbx || bot.kbz) {
        dx += bot.kbx * dt;
        dz += bot.kbz * dt;
        const k = Math.exp(-(bot.onGround ? 3.0 : 0.5) * dt);
        bot.kbx *= k;
        bot.kbz *= k;
        if (Math.abs(bot.kbx) < 0.05 && Math.abs(bot.kbz) < 0.05) {
            bot.kbx = 0;
            bot.kbz = 0;
        }
    }
    if (!resolveCollision(p.x + dx, p.z, p.y)) p.x += dx;
    else {
        bot.blocked = true;
        if (bot.slide) bot.blockedSlide = true;
    }
    if (!resolveCollision(p.x, p.z + dz, p.y)) p.z += dz;
    else {
        bot.blocked = true;
        if (bot.slide) bot.blockedSlide = true;
    }
    const b = currentPlayBounds();
    if (b) {
        p.x = Math.max(b[0] + PLAYER_RADIUS, Math.min(b[1] - PLAYER_RADIUS, p.x));
        p.z = Math.max(b[2] + PLAYER_RADIUS, Math.min(b[3] - PLAYER_RADIUS, p.z));
    }
    if (gr && gr.pulling && grStep > 0.05)
        gr.blockedT = Math.hypot(p.x - gx0, p.z - gz0) < grStep * 0.3 ? gr.blockedT + dt : 0;
    bot.vy += GRAVITY * dt;
    let ny = p.y + bot.vy * dt;
    const g = groundHeightAt(p.x, p.z, p.y);
    if (ny <= g) {
        ny = g;
        bot.vy = 0;
        bot.onGround = true;
    } else if (bot.onGround && bot.vy <= 0 && p.y - g < 0.45) {
        ny = g;
        bot.vy = 0;
    } else bot.onGround = false;
    p.y = ny;
    if (isConstructionActive() && p.y < CONSTRUCTION.fallDeathY) {
        if (botFighting(bot)) botDie(bot, null, 'fall');
        else if (botWorldLive() && bot.spawn) {
            p.set(bot.spawn.x, duelGroundAt(bot.spawn.x, bot.spawn.z), bot.spawn.z);
            bot.vy = 0;
        }
    }
}

function botHitFoe(bot, amount, part, kind, extra) {
    const f = bot.foe;
    if (f.down || !botWorldLive() || !(amount > 0)) return false;
    if (f.isPlayer)
        botRoomRef(bot, 'hits/' + f.id).push(
            Object.assign({ from: bot.id, part, weaponKind: kind, amount, ts: Date.now() }, extra || {})
        );
    else botTakeHit(f.other, Object.assign({ from: bot.id, part, weaponKind: kind, amount }, extra || {}));
    bot.dealtThisLife += amount;
    bot.enemyHpEst = Math.max(0, bot.enemyHpEst - amount);
    return true;
}

function botBlastFoe(bot, pos, spec) {
    const f = bot.foe;
    if (f.down || !botWorldLive()) return 0;
    const c = f.chest(_bv5);
    const center = pos.clone().add(new THREE.Vector3(0, 0.25, 0));
    const dist = Math.hypot(Math.hypot(c.x - pos.x, c.z - pos.z), Math.max(0, Math.abs(c.y - pos.y) - 0.4));
    if (dist > spec.radius || isBlockedByWall(center, c.clone())) return 0;
    const dmg = areaDamageFalloff(dist, spec.radius, spec.max, spec.min, spec.core || 0);
    if (dmg <= 0) return 0;
    if (f.isPlayer) applyIncomingHit(dmg, false, bot.id, spec.kind, pos);
    else botTakeHit(f.other, { from: bot.id, part: 'body', weaponKind: spec.kind, amount: dmg });
    bot.dealtThisLife += dmg;
    bot.enemyHpEst = Math.max(0, bot.enemyHpEst - dmg);
    return dmg;
}

function botStepShots(bot, dt) {
    for (let i = bot.shots.length - 1; i >= 0; i--) {
        const sh = bot.shots[i];
        sh.t -= dt;
        if (sh.t > 0) continue;
        bot.shots.splice(i, 1);
        const f = bot.foe;
        if ((sh.bullet && sh.bullet.deflected) || f.down || !botWorldLive()) continue;
        const head = f.head(_bv1),
            chest = f.chest(_bv2);
        const hr = 0.4 * HEAD_HITBOX_SCALE,
            br = 0.36;
        const parts = [
            { p: head.clone(), r: hr, head: true },
            { p: chest.clone(), r: br, head: false },
            { p: chest.clone().add(new THREE.Vector3(0, -0.3, 0)), r: 0.34, head: false },
        ];
        for (const pt of parts) {
            const s0 = pt.p.clone().sub(sh.origin).dot(sh.dir);
            if (s0 <= 0) continue;
            let bestD = 1e9,
                bestP = null;
            for (let k = -3; k <= 3; k++) {
                const s = s0 + k * 0.5;
                if (s <= 0) continue;
                const tt = s / sh.speed;
                const p = sh.origin.clone().addScaledVector(sh.dir, s);
                p.y -= 0.5 * sh.grav * tt * tt;
                const dd = p.distanceTo(pt.p);
                if (dd < bestD) {
                    bestD = dd;
                    bestP = p;
                }
            }
            if (bestD > pt.r) continue;
            if (isBlockedByWall(sh.origin, bestP)) break;
            const dist = sh.origin.distanceTo(bestP);
            let dmg = computeWeaponDamage(sh.kind, pt.head ? 'head' : 'body', dist);
            if (sh.kind !== 'dagger' && sh.kind !== 'epistol') dmg = Math.round(dmg);
            botHitFoe(bot, dmg, pt.head ? 'head' : 'body', sh.kind);
            spawnBulletFleshImpact(bestP);
            break;
        }
    }

    if (bot.epAcc > 0) {
        bot.epT = (bot.epT || 0) + dt;
        if (bot.epT >= EPISTOL.flushInterval) {
            bot.epT = 0;
            botHitFoe(bot, bot.epAcc, bot.epHead ? 'head' : 'body', 'epistol');
            bot.epAcc = 0;
            bot.epHead = false;
        }
    }
}

function botProjectileDirect(p, radius) {
    const bot = botMatch.bots.find((b) => b.id === p.ownerId);
    if (!bot || bot.foe.down) return null;
    const from = p.prevPos || p.pos;
    const pts = [bot.foe.chest(new THREE.Vector3()), bot.foe.head(new THREE.Vector3())];
    let best = null;
    pts.forEach((pt, idx) => {
        const c = _rpgSegClosest(from, p.pos, pt);
        if (c.dist > radius) return;
        if (!best || c.d < best.d) best = { d: c.d, pos: c.pt, direct: { head: idx === 1 } };
    });
    return best;
}
