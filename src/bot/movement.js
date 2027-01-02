function botMoveIntent(bot, dt) {
    const E = bot.E,
        W = _botWant;
    W.x = 0;
    W.z = 0;
    W.jump = false;
    bot.preAimPt = null;
    const me = bot.foe.pos;
    const dist = me.distanceTo(bot.pos);
    if (bot.mode === 'evade') {
        const ep = bot.escapePt;
        if (ep) {
            const dx = ep.x - bot.pos.x,
                dz = ep.z - bot.pos.z,
                l = Math.hypot(dx, dz);
            if (l > 0.35) {
                W.x = dx / l;
                W.z = dz / l;
            }
            return W;
        }
        let fx = 0,
            fz = 0;
        for (const th of bot.threats || []) {
            const dx = bot.pos.x - th.x,
                dz = bot.pos.z - th.z,
                d = Math.hypot(dx, dz) || 1;
            fx += dx / d;
            fz += dz / d;
        }
        const l = Math.hypot(fx, fz);
        if (l > 1e-3) {
            W.x = fx / l;
            W.z = fz / l;
        }
        return botSafeStep(bot, W);
    }
    if (bot.mode === 'engage') {
        bot.strafeT -= dt;
        if (bot.strafeT <= 0 || bot.blocked) {
            const pd = bot.strafeDir;
            bot.strafeDir = bot.blocked || Math.random() < 0.65 ? -bot.strafeDir : bot.strafeDir;
            if (pd !== bot.strafeDir) bot.flipWin = 0.35;
            bot.strafeT = (Math.random() < 0.15 ? 0.9 + Math.random() * 0.7 : 0.22 + Math.random() * 0.55) / E.strafe;
            if (Math.random() < 0.09) bot.strafePause = 0.15 + Math.random() * 0.3;
        }
        bot.blocked = false;
        const tx = me.x - bot.pos.x,
            tz = me.z - bot.pos.z,
            tl = Math.hypot(tx, tz) || 1;
        const fx = tx / tl,
            fz = tz / tl,
            rx = -fz,
            rz = fx;

        const WP = BOT_ARMORY[bot.weapon];
        const PW = BOT_ARMORY[botPlanWeapon(bot)] || WP;
        let fwd = 0;
        if (PW && PW.kind === 'melee') fwd = 1;
        else if (PW && PW.kind === 'gun') {
            if (dist > PW.ideal[1]) fwd = PW.rush ? 1 : 0.8;
            else if (dist < PW.ideal[0]) fwd = -0.6;
        }
        if (WP && WP.kind === 'melee' && dist > WP.reach) fwd = Math.max(fwd, 0.9);
        if (bot.healLeft > 0) {
            W.x = 0;
            W.z = 0;
            return W;
        }
        const PSE = bot.persona || BOT_PERSONAS.balanced;
        let side = bot.strafeDir * PSE.strafe;
        if (bot.strafePause > 0) {
            bot.strafePause -= dt;
            side = 0;
        }
        if (PSE.closeIn && PW && PW.kind === 'gun' && botStyleOf(PW) !== 'long' && dist > PW.ideal[0] + 3)
            fwd = Math.max(fwd, 0.45);
        const standToShoot =
            WP && WP.kind === 'gun' && ((WP.auto && dist > WP.burstFar && bot.burstLeft > 0) || WP.still);
        if (standToShoot) {
            side = 0;
            if (fwd > 0) fwd = 0;
        } else if (WP && WP.kind === 'melee') side *= 0.55;

        let tacX = 0,
            tacZ = 0,
            tacOn = false;
        if (
            PW &&
            (PW.kind === 'gun' || PW.kind === 'melee') &&
            !standToShoot &&
            bot.healLeft <= 0 &&
            (dist > PW.ideal[1] * 1.2 + 1 + (PW.kind === 'melee' ? 5 : 0) ||
                (PW.kind === 'gun' && dist < PW.ideal[0] * 0.8 - 0.5))
        ) {
            bot.tacT -= dt;
            if (!bot.tacPt || bot.tacT <= 0) {
                bot.tacPt = botTacticalPoint(bot, PW);
                bot.tacT = 1.4 + Math.random() * 0.8;
            }
            if (bot.tacPt) {
                const W2 = { x: 0, z: 0, jump: false };
                if (botFollowTo(bot, bot.tacPt, W2)) bot.tacPt = null;
                else {
                    tacX = W2.x;
                    tacZ = W2.z;
                    tacOn = true;
                    if (W2.jump) W.jump = true;
                }
            }
        } else bot.tacPt = null;
        if (tacOn) {
            W.x = tacX * 0.95 + rx * side * 0.35;
            W.z = tacZ * 0.95 + rz * side * 0.35;
        } else {
            W.x = fx * fwd + rx * side;
            W.z = fz * fwd + rz * side;
        }

        if (!tacOn && PSE.hold >= 0.6 && bot.holdPt) {
            const hx = bot.holdPt.x - bot.pos.x,
                hz = bot.holdPt.z - bot.pos.z,
                hl = Math.hypot(hx, hz);
            if (hl > 6) {
                W.x = W.x * 0.3 + (hx / hl) * 0.8;
                W.z = W.z * 0.3 + (hz / hl) * 0.8;
            }
        }
        const l = Math.hypot(W.x, W.z);
        if (l > 1) {
            W.x /= l;
            W.z /= l;
        }

        if (dist < 9 && Math.random() < 0.012 * E.strafe) W.jump = true;
        return botSafeStep(bot, W);
    }
    if (bot.mode === 'cover') {
        if (!bot.coverPt || bot.modeT > 5) {
            bot.coverPt = botFindCover(bot);
            bot.modeT = 0.01;
            bot.path = null;
        }
        if (bot.coverPt) {
            const arrived = botFollowTo(bot, bot.coverPt, W);
            if (arrived) {
                W.x = 0;
                W.z = 0;

                const cur = bot.ammo[bot.weapon],
                    CP = BOT_ARMORY[bot.weapon];
                if (
                    CP &&
                    CP.kind === 'gun' &&
                    isFinite(CP.mag) &&
                    cur &&
                    cur.mag < CP.mag &&
                    cur.res > 0 &&
                    bot.reloadLeft <= 0 &&
                    bot.drawLeft <= 0
                )
                    botStartReload(bot);
                else if (
                    bot.reloadLeft <= 0 &&
                    bot.drawLeft <= 0 &&
                    bot.weapon !== bot.loadout.primary &&
                    botWeaponUsable(bot, bot.loadout.primary) &&
                    botAmmoFrac(bot, bot.loadout.primary) > 0
                )
                    botSwitchWeapon(bot, bot.loadout.primary);
                if (bot.know) bot.preAimPt = botPreAimFrom(bot);
            }
            return W;
        }

        const cur = bot.ammo[bot.weapon];
        if (cur && cur.mag === 0 && cur.res > 0 && bot.reloadLeft <= 0 && bot.drawLeft <= 0) botStartReload(bot);
        bot.mode = 'engage';
        return W;
    }
    if (bot.mode === 'retreat') {
        if (bot.retPt) {
            if (botFollowTo(bot, bot.retPt, W)) {
                bot.retPt = null;
                W.x = 0;
                W.z = 0;
            }
        }
        if (bot.know) bot.preAimPt = botPreAimFrom(bot);
        return W;
    }
    if (bot.mode === 'hold') {
        if (!bot.holdPt) bot.holdPt = botPickHoldPoint(bot);
        if (bot.holdPt && !botFollowTo(bot, bot.holdPt, W)) return W;
        W.x = 0;
        W.z = 0;
        bot.scanT -= bot.dtNow || 0.016;
        if (bot.scanT <= 0 || !bot.scanPt) {
            bot.scanT = 2.2 + Math.random() * 2.5;
            const eye = botEye(bot, _bv2),
                cols = activeCollidersNow(),
                sp = botFoeSpawn(bot);
            const opts = [];
            const mm = botMemMap(bot.mem, duel.map);
            if (bot.E.learn > 0) {
                for (const t of botMemTop(mm.peek, 3)) opts.push(new THREE.Vector3(t.x * 3, bot.pos.y + 1.45, t.z * 3));
                for (const t of botMemTop(mm.heat, 2)) opts.push(new THREE.Vector3(t.x * 4, bot.pos.y + 1.45, t.z * 4));
            }
            if (bot.know) opts.push(new THREE.Vector3(bot.know.pos.x, bot.know.pos.y + 1.45, bot.know.pos.z));
            if (sp) opts.push(new THREE.Vector3(sp.x, bot.pos.y + 1.45, sp.z));
            for (let i = 0; i < 4; i++) {
                const a = Math.random() * Math.PI * 2;
                opts.push(
                    new THREE.Vector3(bot.pos.x + Math.sin(a) * 18, bot.pos.y + 1.45, bot.pos.z + Math.cos(a) * 18)
                );
            }
            const open = opts.filter((p) => !botSegBlocked(eye.x, eye.y, eye.z, p.x, p.y, p.z, cols));
            const pool = open.length ? open : opts;
            bot.scanPt = pool[Math.floor(Math.random() * pool.length)];
        }
        bot.preAimPt = bot.scanPt;

        const cur = bot.ammo[bot.weapon],
            CP = BOT_ARMORY[bot.weapon];
        if (
            CP &&
            CP.kind === 'gun' &&
            isFinite(CP.mag) &&
            cur &&
            cur.mag < CP.mag &&
            cur.res > 0 &&
            bot.reloadLeft <= 0 &&
            bot.drawLeft <= 0
        )
            botStartReload(bot);
        return W;
    }
    if (bot.mode === 'hunt' && bot.know) {
        const k = bot.know;

        if (
            !bot.flankDone &&
            (bot.persona || BOT_PERSONAS.balanced).flank > bot.flankRoll &&
            !bot.flankPt &&
            bot.modeT < 0.6
        )
            bot.flankPt = botPickFlankPoint(bot);
        if (bot.flankPt) {
            if (botFollowTo(bot, bot.flankPt, W) || bot.modeT > 10) {
                bot.flankPt = null;
                bot.flankDone = true;
            } else {
                bot.preAimPt = botPreAimFrom(bot);
                return W;
            }
        } else if (bot.modeT >= 0.6) bot.flankDone = true;
        const age = (Date.now() - k.t) / 1000;
        const target = _bv3.copy(k.pos);
        if (k.src === 'see') target.addScaledVector(k.vel, Math.min(1.2, age));

        if (!k.ofs) {
            const sg = (k.src === 'hear' ? 0.5 : 0.8) + Math.min(5, age) * 0.7;
            k.ofs = { x: botGauss() * sg, z: botGauss() * sg };
        }
        target.x += k.ofs.x;
        target.z += k.ofs.z;

        const near = target.distanceTo(bot.pos);
        if (near < 2.5) {
            bot.know.t -= 3000;
        }
        botFollowTo(bot, target, W);
        bot.preAimPt = botPreAimFrom(bot) || new THREE.Vector3(k.pos.x, k.pos.y + 1.45, k.pos.z);
        return W;
    }

    if (!bot.searchPt || bot.searchPt.distanceTo(bot.pos) < 2.5 || bot.modeT > 14) {
        bot.searchPt = botPickSearchPoint(bot);
        bot.modeT = 0.01;
        bot.path = null;
    }
    if (bot.searchPt) {
        botFollowTo(bot, bot.searchPt, W);
        bot.preAimPt = botPreAimFrom(bot);
    }
    return W;
}

function botStyleOf(P) {
    if (!P) return 'mid';
    if (P.kind === 'melee' || P.rush || (P.ideal && P.ideal[1] <= 10)) return 'close';
    if (P.ideal && P.ideal[1] >= 28) return 'long';
    return 'mid';
}
const _BOT_DIRS = (() => {
    const a = [];
    for (let i = 0; i < 12; i++) a.push([Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]);
    return a;
})();

function botTerrainInfo(nav, x, y, z) {
    if (!nav) return { open: 12, cover: 0 };
    const key = Math.round(x * 1.0) + ',' + Math.round(z * 1.0) + ',' + Math.round(y * 0.5);
    const cache = nav.tcache || (nav.tcache = new Map());
    let v = cache.get(key);
    if (v) return v;
    const cols = nav.cols || activeCollidersNow();
    let sum = 0,
        cov = 0;
    for (const [dx, dz] of _BOT_DIRS) {
        let clear = 0;
        for (const r of [3, 6, 11, 18, 26, 34]) {
            if (botSegBlocked(x, y + 1.5, z, x + dx * r, y + 1.5, z + dz * r, cols)) break;
            clear = r;
        }
        sum += clear;
    }
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        if (botSegBlocked(x, y + 1.0, z, x + Math.cos(a) * 1.3, y + 1.0, z + Math.sin(a) * 1.3, cols)) cov++;
    }
    v = { open: sum / 12, cover: cov / 8 };
    if (cache.size > 6000) cache.clear();
    cache.set(key, v);
    return v;
}

function botStyleScore(style, info, y, fy) {
    const hi = Math.max(-3, Math.min(3, y - fy));
    if (style === 'long') return info.open * 0.13 + hi * 0.7 + info.cover * 1.0;
    if (style === 'close') return info.cover * 2.0 - info.open * 0.04 - Math.max(0, hi) * 0.2;
    return info.cover * 1.1 + info.open * 0.03 + hi * 0.25;
}

function botPoiStep(nav, n) {
    const P = nav.poi || (nav.poi = { n: 0, done: false, perch: [], ambush: [], choke: [], sy: 0, sc: 0 });
    if (P.done) return;
    const tmp = new THREE.Vector3(),
        N = nav.nx * nav.nz;
    const ins = (arr, p, sc) => {
        arr.push({ p: p.clone(), s: sc });
        arr.sort((a, b) => b.s - a.s);
        if (arr.length > 14) arr.length = 14;
    };
    for (let k = 0; k < n; k++) {
        const c = (Math.random() * N) | 0,
            node = c * BOT_NAV_LV;
        if (nav.h[node] !== nav.h[node]) continue;
        botNavPos(nav, node, tmp);
        const info = botTerrainInfo(nav, tmp.x, tmp.y, tmp.z);
        P.sy += tmp.y;
        P.sc++;
        const hi = Math.max(-3, Math.min(5, tmp.y - P.sy / P.sc));
        ins(P.perch, tmp, info.open * 0.13 + hi * 0.8 + info.cover);
        ins(P.ambush, tmp, info.cover * 2 - info.open * 0.04);
        if (info.cover >= 0.25 && info.open >= 5 && info.open <= 15)
            ins(P.choke, tmp, info.cover * 1.5 + (15 - info.open) * 0.05);
    }
    P.n += n;
    if (P.n >= 500) P.done = true;
}

function botPickHoldPoint(bot) {
    const nav = bot.nav;
    if (!nav) return null;
    const style = botStyleOf(BOT_ARMORY[botPlanWeapon(bot)]);
    const P = nav.poi;
    const cand = [];
    if (P) {
        const lists =
            style === 'long'
                ? [P.perch, P.choke]
                : style === 'close'
                  ? [P.ambush, P.choke]
                  : [P.choke, P.ambush, P.perch];
        for (const l of lists) for (const e of l) cand.push(e.p);
    }
    const tmp = new THREE.Vector3();
    for (let i = 0; i < bot.E.cand; i++) {
        const a = Math.random() * Math.PI * 2,
            r = 3 + Math.random() * 24;
        const n = botNavNodeAt(nav, bot.pos.x + Math.cos(a) * r, bot.pos.y, bot.pos.z + Math.sin(a) * r, 2);
        if (n < 0) continue;
        botNavPos(nav, n, tmp);
        cand.push(tmp.clone());
    }
    const fp = botFoeSpawn(bot) || { x: 0, z: 0 };
    let best = null,
        bs = -1e9;
    for (const c of cand) {
        const dMe = c.distanceTo(bot.pos);
        if (dMe > 45) continue;
        if (bot.know && Math.hypot(c.x - bot.know.pos.x, c.z - bot.know.pos.z) < 8) continue;
        let sc =
            botStyleScore(style, botTerrainInfo(nav, c.x, c.y, c.z), c.y, bot.pos.y) * 1.4 +
            botGeoValue(bot, c.x, c.z) * 0.8 -
            dMe * 0.06;
        sc -= Math.hypot(c.x - (bot.pos.x * 0.4 + fp.x * 0.6), c.z - (bot.pos.z * 0.4 + fp.z * 0.6)) * 0.05;
        if (sc > bs) {
            bs = sc;
            best = c;
        }
    }
    return best ? best.clone() : null;
}

function botPickRetreatPoint(bot) {
    const nav = bot.nav;
    if (!nav) return null;
    const from = bot.know ? bot.know.pos : bot.foe.pos,
        cols = activeCollidersNow();
    const ax = bot.pos.x - from.x,
        az = bot.pos.z - from.z,
        al = Math.hypot(ax, az) || 1;
    let best = null,
        bs = -1e9;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < bot.E.cand * 2; i++) {
        const a = Math.atan2(az, ax) + (Math.random() - 0.5) * 3.0,
            r = 7 + Math.random() * 22;
        const n = botNavNodeAt(nav, bot.pos.x + Math.cos(a) * r, bot.pos.y, bot.pos.z + Math.sin(a) * r, 2);
        if (n < 0) continue;
        botNavPos(nav, n, tmp);
        if (Math.abs(tmp.y - bot.pos.y) > 3) continue;
        if (!botSegBlocked(from.x, from.y + 1.5, from.z, tmp.x, tmp.y + 1.45, tmp.z, cols)) continue;
        const dFrom = Math.hypot(tmp.x - from.x, tmp.z - from.z);
        let sc =
            dFrom * 0.3 -
            tmp.distanceTo(bot.pos) * 0.1 +
            botTerrainInfo(nav, tmp.x, tmp.y, tmp.z).cover * 1.5 +
            botGeoValue(bot, tmp.x, tmp.z) * 0.9;
        sc += (((tmp.x - bot.pos.x) * ax + (tmp.z - bot.pos.z) * az) / (al * Math.max(1, tmp.distanceTo(bot.pos)))) * 2;
        if (sc > bs) {
            bs = sc;
            best = tmp.clone();
        }
    }
    return best;
}

function botNextRoutePoint(bot) {
    const nav = bot.nav;
    if (!nav) return null;
    if (!bot.route || !bot.route.length) {
        const pts = [];
        const P = nav.poi;
        if (P)
            for (const l of [P.perch, P.ambush, P.choke]) {
                const pick = l
                    .slice()
                    .sort(() => Math.random() - 0.5)
                    .slice(0, 2);
                for (const e of pick) pts.push(e.p.clone());
            }
        if (bot.E.learn > 0) {
            const mm = botMemMap(bot.mem, duel.map);
            for (const t of botMemTop(mm.heat, 2)) pts.push(new THREE.Vector3(t.x * 4, bot.pos.y, t.z * 4));
            for (const t of botMemTop(mm.peek, 2)) pts.push(new THREE.Vector3(t.x * 3, bot.pos.y, t.z * 3));
        }
        const sp = botFoeSpawn(bot);
        if (sp) pts.push(new THREE.Vector3(sp.x * 0.6, bot.pos.y, sp.z * 0.6));
        const keep = pts.filter((p) => botGeoValue(bot, p.x, p.z) > -3);
        const route = [];
        let cur = bot.pos.clone(),
            pool = keep.length ? keep : pts;
        while (pool.length && route.length < 6) {
            pool.sort((a, b) => a.distanceTo(cur) - b.distanceTo(cur));
            cur = pool.shift();
            route.push(cur);
        }
        bot.route = route;
    }
    return bot.route.length ? bot.route.shift() : null;
}

function botPickAmbushNear(bot) {
    const nav = bot.nav;
    if (!nav || !bot.know) return null;
    const k = bot.know.pos,
        cols = activeCollidersNow();
    let best = null,
        bs = -1e9;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < bot.E.cand * 2; i++) {
        const a = Math.random() * Math.PI * 2,
            r = 6 + Math.random() * 10;
        const n = botNavNodeAt(nav, k.x + Math.cos(a) * r, k.y, k.z + Math.sin(a) * r, 2);
        if (n < 0) continue;
        botNavPos(nav, n, tmp);
        if (Math.abs(tmp.y - bot.pos.y) > 3 || tmp.distanceTo(bot.pos) > 30) continue;
        if (botSegBlocked(tmp.x, tmp.y + 1.45, tmp.z, k.x, k.y + 1.2, k.z, cols)) continue;
        const sc =
            botTerrainInfo(nav, tmp.x, tmp.y, tmp.z).cover * 2 +
            botGeoValue(bot, tmp.x, tmp.z) * 0.7 -
            tmp.distanceTo(bot.pos) * 0.08;
        if (sc > bs) {
            bs = sc;
            best = tmp.clone();
        }
    }
    return best;
}

function botPickFlankPoint(bot) {
    const nav = bot.nav;
    if (!nav || !bot.know) return null;
    const k = bot.know.pos,
        cols = activeCollidersNow();
    const dx = k.x - bot.pos.x,
        dz = k.z - bot.pos.z,
        dl = Math.hypot(dx, dz) || 1;
    if (dl < 14) return null;
    const side = Math.random() < 0.5 ? 1 : -1;
    let best = null,
        bs = -1e9;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < bot.E.cand; i++) {
        const t = 0.35 + Math.random() * 0.4,
            off = (8 + Math.random() * 10) * side;
        const px = bot.pos.x + dx * t + (-dz / dl) * off,
            pz = bot.pos.z + dz * t + (dx / dl) * off;
        const n = botNavNodeAt(nav, px, bot.pos.y, pz, 3);
        if (n < 0) continue;
        botNavPos(nav, n, tmp);
        let sc =
            -Math.abs(Math.hypot(tmp.x - k.x, tmp.z - k.z) - 12) * 0.3 -
            tmp.distanceTo(bot.pos) * 0.05 +
            botGeoValue(bot, tmp.x, tmp.z) * 0.6;
        if (botSegBlocked(k.x, k.y + 1.5, k.z, tmp.x, tmp.y + 1.45, tmp.z, cols)) sc += 2.5;
        if (sc > bs) {
            bs = sc;
            best = tmp.clone();
        }
    }
    return best;
}

function botTacticalPoint(bot, PW) {
    const nav = bot.nav;
    if (!nav) return null;
    const f = bot.foe.pos,
        cols = activeCollidersNow();
    const mid = (PW.ideal[0] + PW.ideal[1]) / 2;
    const style = botStyleOf(PW);
    const fy = f.y + 1.1;
    let best = null,
        bestS = -1e9;
    const tmp = new THREE.Vector3();
    const R = 5 + Math.min(14, Math.abs(mid - bot.pos.distanceTo(f)));
    for (let i = 0; i < bot.E.cand * 2; i++) {
        const a = Math.random() * Math.PI * 2,
            r = 2 + Math.random() * R;
        const n = botNavNodeAt(nav, bot.pos.x + Math.cos(a) * r, bot.pos.y, bot.pos.z + Math.sin(a) * r, 2);
        if (n < 0) continue;
        botNavPos(nav, n, tmp);
        if (Math.abs(tmp.y - bot.pos.y) > 2.5) continue;
        if (botSegBlocked(tmp.x, tmp.y + 1.45, tmp.z, f.x, fy, f.z, cols)) continue;
        const d = Math.hypot(tmp.x - f.x, tmp.z - f.z);
        const off = d < PW.ideal[0] ? PW.ideal[0] - d : d > PW.ideal[1] ? d - PW.ideal[1] : 0;
        let sc = -off * 1.2 - Math.abs(d - mid) * 0.15 - tmp.distanceTo(bot.pos) * 0.22;

        let hid = 0;
        for (const [ox, oz] of [
            [1.4, 0],
            [-1.4, 0],
            [0, 1.4],
            [0, -1.4],
        ])
            if (botSegBlocked(tmp.x + ox, tmp.y + 1.45, tmp.z + oz, f.x, fy, f.z, cols)) hid++;
        sc += Math.min(2, hid) * 1.1;
        sc +=
            botStyleScore(style, botTerrainInfo(nav, tmp.x, tmp.y, tmp.z), tmp.y, f.y) +
            botGeoValue(bot, tmp.x, tmp.z) * 0.7;
        if (sc > bestS) {
            bestS = sc;
            best = tmp.clone();
        }
    }
    return best;
}

function botSafeStep(bot, W) {
    const nav = bot.nav;
    if (!nav || (W.x === 0 && W.z === 0)) return W;
    const ax = bot.pos.x + W.x * 0.9,
        az = bot.pos.z + W.z * 0.9;
    const c = botNavCell(nav, ax, az);
    if (c < 0 || !botNavHasLevelNear(nav, c, bot.pos.y, 1.2)) {
        W.x = -W.x * 0.3;
        W.z = -W.z * 0.3;
        bot.blocked = true;
    }
    return W;
}

function botFollowTo(bot, goal, W) {
    const nav = bot.nav;
    if (!nav) {
        const dx = goal.x - bot.pos.x,
            dz = goal.z - bot.pos.z,
            l = Math.hypot(dx, dz);
        if (l < 0.6) return true;
        W.x = dx / l;
        W.z = dz / l;
        return false;
    }
    bot.pathT += bot.dtNow || 0.016;
    const needPlan = !bot.path || !bot.pathGoal || bot.pathGoal.distanceTo(goal) > 1.5 || bot.pathT > 4;
    if (needPlan) {
        const s = botNavNodeAt(nav, bot.pos.x, bot.pos.y, bot.pos.z, 3),
            g = botNavNodeAt(nav, goal.x, goal.y, goal.z, 6);
        bot.path = botNavFindPath(nav, s, g, bot.E.think < 0.3 ? 60000 : 30000);
        bot.pathI = 1;
        bot.pathGoal = goal.clone();
        bot.pathT = 0;
        bot.stuckT = 0;
        bot.lastProg.copy(bot.pos);
        if (!bot.path) {
            bot.path = [bot.pos.clone(), goal.clone()];
        }
    }
    const P = bot.path;
    while (bot.pathI < P.length && Math.hypot(P[bot.pathI].x - bot.pos.x, P[bot.pathI].z - bot.pos.z) < 0.45)
        bot.pathI++;
    if (bot.pathI >= P.length) return Math.hypot(goal.x - bot.pos.x, goal.z - bot.pos.z) < 1.2;
    const wp = P[bot.pathI];
    const dx = wp.x - bot.pos.x,
        dz = wp.z - bot.pos.z,
        l = Math.hypot(dx, dz) || 1;
    W.x = dx / l;
    W.z = dz / l;
    if (wp.y > bot.pos.y + STEP_HEIGHT + 0.05 && l < 1.4) W.jump = true;

    bot.stuckT += bot.dtNow || 0.016;
    if (bot.stuckT > 0.8) {
        if (bot.lastProg.distanceTo(bot.pos) < 0.5) {
            W.jump = true;
            if (bot.stuckT > 1.6) bot.path = null;
        } else {
            bot.stuckT = 0;
            bot.lastProg.copy(bot.pos);
        }
    }
    return false;
}

function botFindCover(bot) {
    const nav = bot.nav;
    if (!nav || !bot.know) return null;
    const E = bot.E;
    const cols = activeCollidersNow();
    const ep = bot.know.pos,
        eyeY = ep.y + EYE_HEIGHT;
    let best = null,
        bestS = -1e9;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < E.cand; i++) {
        const a = Math.random() * Math.PI * 2,
            r = 2 + Math.random() * 10;
        const n = botNavNodeAt(nav, bot.pos.x + Math.cos(a) * r, bot.pos.y, bot.pos.z + Math.sin(a) * r, 2);
        if (n < 0) continue;
        botNavPos(nav, n, tmp);
        if (Math.abs(tmp.y - bot.pos.y) > 2.5) continue;

        if (!botSegBlocked(ep.x, eyeY, ep.z, tmp.x, tmp.y + 1.45, tmp.z, cols)) continue;
        if (!botSegBlocked(ep.x, eyeY, ep.z, tmp.x, tmp.y + 0.9, tmp.z, cols)) continue;
        const d = tmp.distanceTo(bot.pos),
            de = Math.hypot(tmp.x - ep.x, tmp.z - ep.z);
        let s = -d * 0.7 - Math.abs(de - 14) * 0.15 + botGeoValue(bot, tmp.x, tmp.z) * 0.8;
        if (de < 6) s -= 6;

        for (const [ox, oz] of [
            [1.2, 0],
            [-1.2, 0],
            [0, 1.2],
            [0, -1.2],
        ]) {
            if (!botSegBlocked(ep.x, eyeY, ep.z, tmp.x + ox, tmp.y + 1.45, tmp.z + oz, cols)) {
                s += 3;
                break;
            }
        }
        if (s > bestS) {
            bestS = s;
            best = tmp.clone();
        }
    }
    return best;
}

function botPreAimFrom(bot) {
    const E = bot.E;
    const cols = activeCollidersNow();
    const eye = botEye(bot, _bv2);
    if (E.learn > 0) {
        const tops = botMemTop(botMemMap(bot.mem, duel.map).peek, 4);
        for (const t of tops) {
            const x = t.x * 3,
                z = t.z * 3;
            const d = Math.hypot(x - bot.pos.x, z - bot.pos.z);
            if (d < 4 || d > 45 || t.w < 2 - E.learn) continue;
            const y =
                (bot.nav
                    ? (() => {
                          const n = botNavNodeAt(bot.nav, x, bot.pos.y, z, 2);
                          return n >= 0 ? bot.nav.h[n] : bot.pos.y;
                      })()
                    : bot.pos.y) + 1.45;
            if (!botSegBlocked(eye.x, eye.y, eye.z, x, y, z, cols)) return new THREE.Vector3(x, y, z);
        }
    }
    if (bot.know) return new THREE.Vector3(bot.know.pos.x, bot.know.pos.y + 1.45, bot.know.pos.z);
    return null;
}

function botFoeSpawn(bot) {
    if (bot.foe.isPlayer) return duel.mySpawn || null;
    return bot.foe.other.spawn || null;
}

function botPickSearchPoint(bot) {
    const E = bot.E;
    if (bot.nav && bot.persona && Math.random() < bot.persona.patrol) {
        const rp = botNextRoutePoint(bot);
        if (rp) return rp;
    }
    if (E.learn > 0) {
        const tops = botMemTop(botMemMap(bot.mem, duel.map).heat, 3);
        if (tops.length && Math.random() < 0.5 + 0.4 * E.learn) {
            const t = tops[Math.floor(Math.random() * tops.length)];
            return new THREE.Vector3(t.x * 4, bot.pos.y, t.z * 4);
        }
    }

    if (bot.nav && Math.random() < 0.7) {
        const PW = BOT_ARMORY[botPlanWeapon(bot)],
            style = botStyleOf(PW);
        if (style !== 'mid') {
            const fp = botFoeSpawn(bot) || { x: 0, z: 0 };
            let best = null,
                bs = -1e9;
            const tmp = new THREE.Vector3();
            for (let i = 0; i < E.cand * 2; i++) {
                const a = Math.random() * Math.PI * 2,
                    r = 4 + Math.random() * 26;
                const n = botNavNodeAt(bot.nav, bot.pos.x + Math.cos(a) * r, bot.pos.y, bot.pos.z + Math.sin(a) * r, 2);
                if (n < 0) continue;
                botNavPos(bot.nav, n, tmp);
                let sc =
                    botStyleScore(style, botTerrainInfo(bot.nav, tmp.x, tmp.y, tmp.z), tmp.y, bot.pos.y) * 1.5 -
                    tmp.distanceTo(bot.pos) * 0.05 +
                    botGeoValue(bot, tmp.x, tmp.z) * 0.8;

                sc -= Math.hypot(tmp.x - (bot.pos.x + fp.x) / 2, tmp.z - (bot.pos.z + fp.z) / 2) * 0.06;
                if (sc > bs) {
                    bs = sc;
                    best = tmp.clone();
                }
            }
            if (best) return best;
        }
    }
    const sp = botFoeSpawn(bot);
    if (sp && Math.random() < 0.55) return new THREE.Vector3(sp.x * 0.6, bot.pos.y, sp.z * 0.6);
    return new THREE.Vector3((Math.random() - 0.5) * 10, bot.pos.y, (Math.random() - 0.5) * 10);
}

function botMaybeSlide(bot, want) {
    const E = bot.E;

    if (bot.flipWin > 0) bot.flipWin -= bot.dtNow || 0.016;
    const flipped = bot.flipWin > 0;
    if (
        !E.slide ||
        bot.slideCd > 0 ||
        !bot.onGround ||
        bot.throwPlan ||
        bot.healLeft > 0 ||
        (BOT_ARMORY[bot.weapon] && BOT_ARMORY[bot.weapon].kind !== 'gun' && BOT_ARMORY[bot.weapon].kind !== 'melee')
    )
        return;
    const wl = Math.hypot(want.x, want.z);
    if (wl < 0.7) return;
    const sp = Math.hypot(bot.vel.x, bot.vel.z);
    if (sp < MOVE_SPEED * 0.75) return;
    const dirX = want.x / wl,
        dirZ = want.z / wl;
    if ((bot.vel.x * dirX + bot.vel.z * dirZ) / sp < 0.8) return;

    {
        const cols = activeCollidersNow();
        const P = bot.pos;
        if (botSegBlocked(P.x, P.y + 0.5, P.z, P.x + dirX * 3, P.y + 0.5, P.z + dirZ * 3, cols)) return;
        let lastY = P.y;
        for (let k = 1; k <= 6; k++) {
            const x = P.x + dirX * 0.5 * k,
                z = P.z + dirZ * 0.5 * k;
            const g = groundHeightAt(x, z, lastY + STEP_HEIGHT);
            if (g > lastY + STEP_HEIGHT || g < lastY - 0.6) return;
            lastY = g;
        }
    }
    const dist = bot.foe.pos.distanceTo(bot.pos);
    let p = 0;
    const dt = bot.dtNow || 0.016;
    if (bot.mode === 'evade') p = 6;
    else if (bot.mode === 'cover' && bot.coverPt && bot.coverPt.distanceTo(bot.pos) > 3.5) p = 1.4;
    else if (bot.mode === 'engage') {
        if (flipped && dist > 4 && dist < 22) p = 7;
        else if (dist > 16 && !(BOT_ARMORY[bot.weapon] && BOT_ARMORY[bot.weapon].kind === 'melee')) p = 0.15;
        else if (BOT_ARMORY[bot.weapon] && BOT_ARMORY[bot.weapon].kind === 'melee' && dist > 4 && dist < 11) p = 2;
    } else if (bot.mode === 'hunt' || bot.mode === 'search') p = 0.35;
    if (slideDownhillSlope(dirX, dirZ, bot.pos) > 0) p = Math.max(p, 3);
    if (Math.random() >= p * E.slide * (bot.persona || BOT_PERSONAS.balanced).slideK * dt) return;
    bot.flipWin = 0;
    bot.slide = { vx: dirX * SLIDE_START_SPEED, vz: dirZ * SLIDE_START_SPEED, t: 0 };
}

function botStepSlide(bot, dt, want) {
    const S = bot.slide;
    S.t += dt;
    let speed = Math.hypot(S.vx, S.vz);
    if (speed > 0.001 && bot.onGround) {
        const slope = slideDownhillSlope(S.vx / speed, S.vz / speed, bot.pos);
        if (slope > 0) {
            const boosted = Math.min(Math.max(speed, SLIDE_MAX_SPEED), speed + SLIDE_SLOPE_ACCEL * slope * dt);
            S.vx *= boosted / speed;
            S.vz *= boosted / speed;
            speed = boosted;
        }
    }
    if (speed > 0.001) {
        const k = Math.max(0, 1 - (SLIDE_DECAY * dt) / speed);
        let vx = S.vx * k,
            vz = S.vz * k;
        const kept = Math.hypot(vx, vz);
        const wl = Math.hypot(want.x, want.z);
        if (kept > 0.001 && wl > 0.1) {
            const cur = Math.atan2(vx, vz);
            const d = botWrap(Math.atan2(want.x, want.z) - cur);
            const na = cur + Math.max(-SLIDE_STEER_RATE * dt, Math.min(SLIDE_STEER_RATE * dt, d));
            vx = Math.sin(na) * kept;
            vz = Math.cos(na) * kept;
        }
        S.vx = vx;
        S.vz = vz;
    }
    const ns = Math.hypot(S.vx, S.vz);

    const hop = bot.mode === 'engage' && S.t > 0.45 && Math.random() < 1.2 * bot.E.slide * dt;
    if (ns <= SLIDE_MIN_SPEED || !bot.onGround || bot.blockedSlide || hop) {
        bot.slide = null;
        bot.blockedSlide = false;
        bot.slideCd = SLIDE_COOLDOWN + Math.random() * 0.5;
        if (hop && bot.onGround) {
            bot.vy = SLIDE_CANCEL_HOP_SPEED;
            bot.onGround = false;
        }
        return;
    }
    bot.vel.x = S.vx;
    bot.vel.z = S.vz;
}

function botPredictLanding(pr, out) {
    out.copy(pr.pos);
    if (pr.vel.lengthSq() < 0.5) return out;
    let vx = pr.vel.x,
        vy = pr.vel.y,
        vz = pr.vel.z;
    const gs = pr.gravityScale === undefined ? 1 : pr.gravityScale;
    for (let i = 0; i < 45; i++) {
        vy += PROJ_GRAVITY * gs * 0.04;
        const nx = out.x + vx * 0.04,
            ny = out.y + vy * 0.04,
            nz = out.z + vz * 0.04;
        const g = groundHeightAt(nx, nz, out.y + 0.3);
        if (ny <= g + 0.05) {
            out.set(nx, g, nz);
            return out;
        }
        out.set(nx, ny, nz);
    }
    return out;
}

function botThreatOf(bot, pr) {
    const k = pr.kind;
    if (k === 'grenade' || k === 'molotov') {
        const land = botPredictLanding(pr, _bv4);
        const r = k === 'grenade' ? GRENADE.radius + 1.0 : MOLOTOV.radius + 0.8;
        const left = k === 'grenade' ? GRENADE.fuse - pr.life : 1.2;
        return { x: land.x, y: land.y, z: land.z, r, t: Math.max(0, left) };
    }
    if (k === 'rpg' || k === 'launcher') {
        const rel = _bv4.set(bot.pos.x - pr.pos.x, bot.pos.y + 0.9 - pr.pos.y, bot.pos.z - pr.pos.z);
        const v2 = pr.vel.lengthSq();
        if (v2 < 1) return null;
        const tc = Math.max(0, rel.dot(pr.vel) / v2);
        if (tc > 1.6) return null;
        const cx = pr.pos.x + pr.vel.x * tc,
            cy = pr.pos.y + pr.vel.y * tc,
            cz = pr.pos.z + pr.vel.z * tc;
        const miss = Math.hypot(cx - bot.pos.x, cy - (bot.pos.y + 0.9), cz - bot.pos.z);
        const r = (k === 'rpg' ? RPG7_CONFIG.splashRadius : GL.splashRadius) + 1.6;
        if (miss > r) return null;
        return { x: cx, y: cy, z: cz, r, t: tc, line: true, vx: pr.vel.x, vz: pr.vel.z };
    }
    return null;
}

function botUpdateThreats(bot, dt) {
    const E = bot.E;
    const eye = botEye(bot, _bv1);
    const now = performance.now();
    const list = bot.threats || (bot.threats = []);
    list.length = 0;
    const seen = bot.threatSeen || (bot.threatSeen = new Map());
    const alive = new Set();
    const notice = (key, x, y, z) => {
        alive.add(key);
        let st = seen.get(key);
        if (!st) {
            st = { since: -1, need: E.react * (1.1 + Math.random() * 0.5) };
            seen.set(key, st);
        }
        if (st.since < 0) {
            const dx = x - eye.x,
                dz = z - eye.z,
                d = Math.hypot(dx, dz);
            const ang = Math.abs(botWrap(Math.atan2(dx, dz) - bot.yaw));
            let ok = d < 9 * E.hearM;
            if (!ok && ang < 1.22 && d < 60) ok = !isBlockedByWall(eye, _bv5.set(x, y + 0.15, z));
            if (ok) st.since = now;
        }
        return st.since >= 0 && now - st.since >= st.need * 1000;
    };
    for (const pr of projectiles) {
        if (pr.ownerId === bot.id || pr.mode !== gameMode) continue;
        if (pr.kind !== 'grenade' && pr.kind !== 'molotov' && pr.kind !== 'rpg' && pr.kind !== 'launcher') continue;
        if (!notice(pr, pr.pos.x, pr.pos.y, pr.pos.z)) continue;
        const th = botThreatOf(bot, pr);
        if (th) list.push(th);
    }
    for (const sc of placedSatchels) {
        if (sc.ownerId === bot.id || !sc.pos) continue;
        if (!notice(sc, sc.pos.x, sc.pos.y, sc.pos.z)) continue;
        list.push({ x: sc.pos.x, y: sc.pos.y, z: sc.pos.z, r: SATCHEL.radius + 0.6, t: 9 });
    }
    for (const s of orbStrikes) {
        if (s.ownerId === bot.id || (s.mode !== undefined && s.mode !== gameMode) || !s.mark || !s.mark.visible)
            continue;
        if (!notice(s, s.pos.x, s.pos.y, s.pos.z)) continue;
        list.push({ x: s.pos.x, y: s.pos.y, z: s.pos.z, r: ORB.radius + 1, t: Math.max(0, ORB.fuseSec - (s.t || 0)) });
    }
    for (const z of fireZones) {
        if (z.ownerId === bot.id || (z.mode !== undefined && z.mode !== gameMode)) continue;
        if (!notice(z, z.pos.x, z.pos.y, z.pos.z)) continue;
        list.push({ x: z.pos.x, y: z.pos.y, z: z.pos.z, r: z.radius + 0.7, t: 0.3 });
    }
    for (const key of seen.keys()) if (!alive.has(key)) seen.delete(key);

    for (let i = list.length - 1; i >= 0; i--) {
        const th = list[i];
        const d = Math.hypot(bot.pos.x - th.x, bot.pos.z - th.z);
        if (d > th.r || Math.abs(bot.pos.y - th.y) > 3.5) list.splice(i, 1);
    }
    return list;
}

function botThreatSafety(bot, x, y, z, threats, cols) {
    let s = 0;
    for (const th of threats) {
        const d = Math.hypot(x - th.x, z - th.z);
        if (d >= th.r) {
            s += 2;
            continue;
        }
        if (!th.line && botSegBlocked(th.x, th.y + 0.4, th.z, x, y + 0.9, z, cols)) {
            s += 1.6;
            continue;
        }
        s -= ((th.r - d) / th.r) * 3;
    }
    return s;
}

function botPickEscape(bot, threats) {
    const nav = bot.nav;
    const cols = activeCollidersNow();
    const P = bot.pos;
    const sp = MOVE_SPEED * (bot.weapon === 'fist' ? FIST_HELD_MOVE_SPEED_MULT : 1);
    let tMin = 9;
    for (const th of threats) tMin = Math.min(tMin, th.t);
    const dirs = Math.max(8, Math.min(24, Math.round(bot.E.cand / 2)));
    let best = null,
        bestS = botThreatSafety(bot, P.x, P.y, P.z, threats, cols) - 0.5;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < dirs; i++) {
        const a = (i / dirs) * Math.PI * 2 + Math.random() * 0.2;
        for (const dist of [2.5, 4.5, 7, 9.5]) {
            let x = P.x + Math.sin(a) * dist,
                z = P.z + Math.cos(a) * dist,
                y = P.y;
            if (nav) {
                const n = botNavNodeAt(nav, x, P.y, z, 1);
                if (n < 0) continue;
                botNavPos(nav, n, tmp);
                x = tmp.x;
                y = tmp.y;
                z = tmp.z;
                if (!botNavLineWalkable(nav, P, tmp)) continue;
            } else if (botSegBlocked(P.x, P.y + 0.5, P.z, x, y + 0.5, z, cols)) continue;
            let s = botThreatSafety(bot, x, y, z, threats, cols);
            const tRun = dist / sp;
            if (tRun > tMin + 0.15) s -= 2.5 * (tRun - tMin);
            s -= dist * 0.06;

            if (bot.know) {
                const k = bot.know.pos;
                if (botSegBlocked(k.x, k.y + EYE_HEIGHT, k.z, x, y + 1.45, z, cols)) s += 0.35;
            }

            for (const th of threats)
                if (th.line) {
                    const vl = Math.hypot(th.vx, th.vz) || 1;
                    const side = Math.abs(((x - th.x) * -th.vz + (z - th.z) * th.vx) / vl);
                    s += Math.min(side, 3) * 0.4;
                }
            if (s > bestS) {
                bestS = s;
                best = new THREE.Vector3(x, y, z);
            }
        }
    }
    return best;
}
