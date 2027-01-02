const BOT_TARGET_R = 0.36;

function botShotDamage(P, d, hFrac) {
    const wk = P.dmgKey;
    let body = 0,
        head = 0;
    if (P.fire === 'proj' && P.pk === 'rpg') {
        body = head = RPG7_CONFIG.directDamage;
    } else if (P.fire === 'proj' && P.pk === 'launcher') {
        body = head = GL.directDamage;
    } else if (P.fire === 'proj' && P.pk === 'exogun') {
        const m = exoFalloffMult(d);
        body = EXO.dmgBody * m;
        head = EXO.dmgHead * m;
    } else if (P.fire === 'beam' && wk === 'erifle') {
        body = ERIFLE.dmgBody;
        head = ERIFLE.dmgHead;
    } else {
        body = computeWeaponDamage(wk, 'body', d);
        head = computeWeaponDamage(wk, 'head', d);
    }
    return (body * (1 - hFrac) + head * hFrac) * (P.pellets || 1);
}

function botHitProb(P, d, E, speedMul) {
    d = Math.max(1, d);
    const sc = WEAPON_SPREAD[P.spreadKey] || WEAPON_SPREAD.glock;
    const aimErr = E.drift + E.jitter * 1.5 + 0.004;
    let sig;
    if (P.pellets) {
        const cone = d * P.pelletSpread;
        return Math.min(1, (BOT_TARGET_R * BOT_TARGET_R) / (cone * cone)) * (P.pellets > 1 ? 1 : 1) * 0.95;
    }
    const base = P.fire === 'beam' ? 0 : (sc.base || 0.01) + 0.4 * (sc.move || 0);
    const v = P.speed || (BULLET_CONFIG[P.bulletKey || P.spreadKey] || BULLET_FALLBACK).speed || 120;
    const lat = (1 - E.predict * 0.85) * 3.0 * (d / v) * (speedMul || 1);
    sig = Math.sqrt(Math.pow(d * (base + aimErr), 2) + lat * lat) + 0.01;
    let p = 1 - Math.exp(-(BOT_TARGET_R * BOT_TARGET_R) / (2 * sig * sig));
    if (P.fire === 'proj') p = Math.min(1, p + 0.18 + (P.aimLow ? 0.12 : 0));
    return p;
}

function botWeaponDps(key, d, E) {
    const P = BOT_ARMORY[key];
    if (!P) return 0;
    if (P.kind === 'melee') {
        const dmg = P.dmg * (P.hits || 1);
        const approach = d <= P.reach ? 1 : Math.max(0, 1 - (d - P.reach) / 5);
        return (dmg / Math.max(0.2, P.cd)) * approach * 0.8;
    }
    if (P.kind !== 'gun') return 0;
    if (d > P.max) return 0;
    const hFrac = 0.08 + (E.head || 0.3) * 0.3;
    const perShot = botShotDamage(P, d, hFrac) * botHitProb(P, d, E);

    let cycle, shots;
    if (P.burst) {
        shots = P.burst.n;
        cycle = P.interval * (P.burst.n - 1) + P.burst.delay;
    } else {
        shots = 1;
        cycle = P.interval + (P.bolt ? 0 : 0);
        if (!P.auto && cycle < 0.24) cycle = 0.24;
    }
    const perSec = (perShot * shots) / Math.max(0.03, cycle);

    let up = 1;
    if (isFinite(P.mag)) {
        const reload = P.reloadBase ? P.reloadBase + P.reloadPer * P.mag : P.reloadEmpty;
        const magTime = (P.mag / shots) * cycle;
        up = magTime / (magTime + reload);
    }
    return perSec * up;
}

function botMapProfile(nav) {
    if (nav && nav.profile) return nav.profile;
    const fallback = { dists: [4, 6, 8, 10, 12, 14, 17, 20, 24, 28, 34, 42], mean: 18, near: 0.4, far: 0.2, open: 0.5 };
    if (!nav || !nav.ready) return fallback;
    const cols = nav.cols;
    const N = nav.nx * nav.nz;
    const pick = () => {
        for (let t = 0; t < 40; t++) {
            const c = (Math.random() * N) | 0;
            const h = nav.h[c * BOT_NAV_LV];
            if (h === h) {
                return {
                    x: nav.minX + (c % nav.nx) * nav.cs,
                    y: nav.h[c * BOT_NAV_LV],
                    z: nav.minZ + ((c / nav.nx) | 0) * nav.cs,
                };
            }
        }
        return null;
    };
    const dists = [];
    let tried = 0;
    for (let i = 0; i < 700 && dists.length < 220; i++) {
        const a = pick(),
            b = pick();
        if (!a || !b) continue;
        tried++;
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        if (d < 2 || d > 110 || Math.abs(a.y - b.y) > 5) continue;
        if (botSegBlocked(a.x, a.y + 1.45, a.z, b.x, b.y + 1.45, b.z, cols)) continue;
        dists.push(d);
    }
    if (dists.length < 20) {
        nav.profile = fallback;
        return fallback;
    }
    dists.sort((x, y) => x - y);
    const mean = dists.reduce((s, v) => s + v, 0) / dists.length;
    const near = dists.filter((v) => v < 10).length / dists.length;
    const far = dists.filter((v) => v > 30).length / dists.length;

    const prof = { dists, mean, near, far, open: dists.length / Math.max(1, tried) };
    nav.profile = prof;
    return prof;
}

function botExpectedDps(key, prof, E) {
    let s = 0,
        w = 0;
    for (const d of prof.dists) {
        const wt = 1 / (6 + d);
        s += botWeaponDps(key, d, E) * wt;
        w += wt;
    }
    return w > 0 ? s / w : 0;
}

function botPickWeighted(items, scoreOf, temp) {
    let mx = -1e9;
    const sc = items.map((it) => {
        const v = scoreOf(it);
        if (v > mx) mx = v;
        return v;
    });
    const scale = Math.max(1e-6, Math.abs(mx)) * temp;
    const ws = sc.map((v) => Math.exp((v - mx) / scale));
    const tot = ws.reduce((a, b) => a + b, 0);
    let r = Math.random() * tot;
    for (let i = 0; i < items.length; i++) {
        r -= ws[i];
        if (r <= 0) return items[i];
    }
    return items[items.length - 1];
}

function botComposeLoadout(bot) {
    const E = bot.E;
    const prof = botMapProfile(bot.nav);
    const lo = {};
    const hist = bot.history || (bot.history = { rounds: [], wins: {}, losses: {} });

    const memoMul = (k) => 1 * Math.pow(0.55, hist.losses[k] || 0) * Math.pow(1.35, hist.wins[k] || 0);
    const temp = 0.22 + (1 - Math.min(1, E.learn)) * 0.15;
    const prim = botArmoryOf('primary');
    lo.primary = botPickWeighted(
        prim,
        (k) =>
            botExpectedDps(k, prof, E) *
            memoMul(k) *
            (BOT_ARMORY[k].fire === 'proj' ? 0.82 : 1) *
            botPersonalMul(bot, k),
        temp
    );

    const sec = botArmoryOf('secondary');
    const base = prof.dists.map((d) => botWeaponDps(lo.primary, d, E));
    lo.secondary = botPickWeighted(
        sec,
        (k) => {
            let gain = 0,
                w = 0;
            prof.dists.forEach((d, i) => {
                const wt = 1 / (6 + d);
                gain += Math.max(0, botWeaponDps(k, d, E) * 0.9 - base[i]) * wt + botWeaponDps(k, d, E) * 0.15 * wt;
                w += wt;
            });
            return (gain / w) * memoMul(k) * botPersonalMul(bot, k);
        },
        temp + 0.1
    );

    const mel = botArmoryOf('melee');
    lo.melee = botPickWeighted(
        mel,
        (k) => botWeaponDps(k, 1.2, E) * (BOT_ARMORY[k].reach / 2.2 + 0.5) * memoMul(k) * botPersonalMul(bot, k),
        temp + 0.15
    );

    const pr = BOT_ARMORY[lo.primary];
    const longGun = pr.ideal[0] >= 9,
        shortGun = pr.ideal[1] <= 11;
    const util = {
        grenade: 1.0,
        molotov: 0.8,
        smoke: 0.45 + (longGun ? 0.25 : 0) + (prof.far > 0.2 ? 0.2 : 0),
        flash: 0.5 + (shortGun ? 0.4 : 0) + (prof.near > 0.5 ? 0.15 : 0),
        medkit: 0.5 + (E.think <= 0.3 ? 0.15 : 0),
    };
    lo.utility = botPickWeighted(
        botArmoryOf('utility'),
        (k) => (util[k] || 0.4) * memoMul(k) * botPersonalMul(bot, k),
        temp + 0.2
    );
    return lo;
}

function botPersonalMul(bot, key) {
    if (!bot.taste) bot.taste = {};
    if (bot.taste[key] === undefined) bot.taste[key] = 0.82 + Math.random() * 0.36;
    return bot.taste[key];
}

function botAfter(bot, sec, fn) {
    (bot.timers || (bot.timers = [])).push({ t: sec, fn });
}

function botRunTimers(bot, dt) {
    const T = bot.timers;
    if (!T || !T.length) return;
    for (let i = T.length - 1; i >= 0; i--) {
        const tm = T[i];
        tm.t -= dt;
        if (tm.t > 0) continue;
        T.splice(i, 1);
        try {
            tm.fn();
        } catch (e) {
            if ((botMatch.errCount = (botMatch.errCount | 0) + 1) <= 3) console.error('[bot timer]', e);
        }
    }
}

function botInitLoadout(bot, lo) {
    bot.loadout = lo;
    bot.ammo = {};
    bot.util = {};
    for (const slot of BOT_SLOT_ORDER) {
        const k = lo[slot],
            P = BOT_ARMORY[k];
        if (!P) continue;
        if (P.kind === 'gun')
            bot.ammo[k] = { mag: isFinite(P.mag) ? P.mag : Infinity, res: isFinite(P.mag) ? P.res : Infinity };
        else if (P.kind === 'throw' || P.kind === 'heal')
            bot.util[k] = { count: P.count, regen: 0, cd: 2 + Math.random() * 3 };
    }
}

function botSwitchWeapon(bot, key) {
    if (bot.weapon === key) return;
    bot.weapon = key;
    const P = BOT_ARMORY[key];
    bot.drawLeft = P ? P.draw : 0.4;
    bot.reloadLeft = 0;
    bot.reloadFor = null;
    bot.burstFire = null;
    bot.burstLeft = 0;
    bot.burstPause = 0;
    bot.bloom = 0;
    bot.fireCd = Math.max(bot.fireCd, 0);
    bot.heldSince = 0;
    botSendState(bot, true);
}

function botReloadTime(P, a) {
    if (P.reloadBase) return P.reloadBase * 0.5 + P.reloadPer * Math.max(1, P.mag - a.mag);
    return a.mag === 0 ? P.reloadEmpty : P.reloadPart;
}

function botStartReload(bot) {
    const w = bot.weapon,
        P = BOT_ARMORY[w],
        a = bot.ammo[w];
    if (
        !P ||
        P.kind !== 'gun' ||
        !a ||
        !isFinite(P.mag) ||
        a.res <= 0 ||
        a.mag >= P.mag ||
        bot.reloadLeft > 0 ||
        bot.drawLeft > 0
    )
        return;
    bot.reloadLeft = botReloadTime(P, a);
    bot.reloadFor = w;
    bot.burstFire = null;
    const extra = { chamberWasLive: a.mag > 0 };
    if (w === 'shotgun') extra.n = P.mag - a.mag;
    botEmit(bot, 'reload', w, extra);
}

function botFinishReload(bot) {
    const w = bot.reloadFor;
    bot.reloadFor = null;
    if (!w || w !== bot.weapon) return;
    const a = bot.ammo[w],
        P = BOT_ARMORY[w];
    const take = Math.min(P.mag - a.mag, a.res);
    a.mag += take;
    a.res -= take;

    bot.ammoOver = Math.random() < 0.15 ? 0.3 + Math.random() * 0.15 : botGauss() * 0.07;
}

function botAmmoFrac(bot, key) {
    const P = BOT_ARMORY[key],
        a = bot.ammo[key];
    if (!P || P.kind !== 'gun' || !a || !isFinite(P.mag)) return 1;
    return a.mag / P.mag;
}

function botWeaponUsable(bot, key) {
    const P = BOT_ARMORY[key],
        a = bot.ammo[key];
    if (!P) return false;
    if (P.kind === 'melee') return true;
    if (P.kind !== 'gun') return false;
    if (!isFinite(P.mag)) return true;
    return !!a && (a.mag > 0 || a.res > 0);
}

function botPickWeapon(bot, d, force) {
    const E = bot.E,
        cur = bot.weapon;
    let best = cur,
        bestV = -1;
    const slots = ['primary', 'secondary', 'melee'];
    for (const slot of slots) {
        const k = bot.loadout[slot],
            P = BOT_ARMORY[k];
        if (!P || !botWeaponUsable(bot, k)) continue;
        let v = botWeaponDps(k, d, E);
        if (P.kind === 'gun' && isFinite(P.mag)) {
            const a = bot.ammo[k];
            if (a.mag <= 0) v *= 0.12;
            else v *= 0.65 + 0.35 * Math.min(1, a.mag / Math.max(2, P.mag * 0.25));
        }
        if (k === cur && !force) v *= 1.22;
        else v /= 1 + P.draw * 0.8;
        if (v > bestV) {
            bestV = v;
            best = k;
        }
    }
    if (best !== cur && !(bestV <= 0)) botSwitchWeapon(bot, best);
    return best;
}

function botMuzzle(bot, eye, dir) {
    let origin = eye.clone().addScaledVector(dir, 0.4);
    const entry = remotePlayers[bot.id];
    const gd = entry && entry.weaponModel && entry.weaponModel.userData;
    if (gd && gd.muzzleLightHost && gd.muzzleLightLocalPos) {
        gd.muzzleLightHost.updateMatrixWorld(true);
        origin = gd.muzzleLightHost.localToWorld(gd.muzzleLightLocalPos.clone());
    }
    return origin;
}

function botAimTol(bot, P, dist) {
    const tr = bot.aimHead ? P.tr[0] : P.tr[1];
    return Math.max(0.006, Math.atan(tr / Math.max(1, dist)) * 1.25);
}

function botPrefire(bot, aimPt) {
    const k = bot.know,
        f = bot.foe;
    if (!k || !aimPt || bot.down || f.down || bot.visible || bot.fireCd > 0) return;
    if (
        bot.drawLeft > 0 ||
        bot.reloadLeft > 0 ||
        bot.throwLeft > 0 ||
        bot.healLeft > 0 ||
        bot.blindLeft > 0 ||
        bot.burstFire
    )
        return;
    const now = performance.now() / 1000;
    if ((bot.prefireCd || 0) > now) return;
    const age = (Date.now() - k.t) / 1000;
    if (age > 1.4 || k.src === 'hear') return;
    const P = BOT_ARMORY[bot.weapon];
    if (!P || P.kind !== 'gun' || P.fire !== 'bullet' || !P.auto || P.burst) return;
    const a = bot.ammo[bot.weapon];
    if (isFinite(P.mag) && a.mag < P.mag * 0.4) return;
    const dist = k.pos.distanceTo(bot.pos);
    if (dist > 22 || dist < 3) return;
    if (k.prefireRoll === undefined) {
        const PS = bot.persona || BOT_PERSONAS.balanced;
        k.prefireRoll =
            Math.random() < 0.08 + 0.2 * bot.E.push + 0.2 * Math.max(0, PS.push) + 0.2 * Math.max(0, bot.tilt);
        bot.prefireN = 2 + Math.floor(Math.random() * 3);
    }
    if (!k.prefireRoll) return;
    const eye = botEye(bot, _bv1),
        vd = botViewDir(bot, _bv2),
        to = _bv3.copy(aimPt).sub(eye).normalize();
    if (Math.acos(Math.max(-1, Math.min(1, vd.dot(to)))) > 0.07) return;
    botFireOnce(bot, P, eye, vd, dist);
    bot.fireCd = P.interval;
    bot.hv = bot.hv || {};
    bot.hv.prefire = (bot.hv.prefire | 0) + 1;
    if (--bot.prefireN <= 0) {
        k.prefireRoll = false;
        bot.prefireCd = now + 5 + Math.random() * 4;
    }
}

function botTryAttack(bot, aimPt) {
    const f = bot.foe;
    if (bot.disarmUntil > performance.now()) return;
    if (!bot.perceived) botPrefire(bot, aimPt);
    if (
        !bot.perceived ||
        f.down ||
        bot.drawLeft > 0 ||
        bot.reloadLeft > 0 ||
        bot.throwLeft > 0 ||
        bot.healLeft > 0 ||
        bot.blindLeft > 0
    ) {
        if (!bot.perceived) {
            bot.burstLeft = 0;
            bot.burstFire = null;
        }
        return;
    }
    const w = bot.weapon,
        P = BOT_ARMORY[w];
    if (!P) return;
    const dist = f.pos.distanceTo(bot.pos);
    if (P.kind === 'melee') {
        botTryMelee(bot, P, dist);
        return;
    }
    if (P.kind !== 'gun') return;
    const a = bot.ammo[w];
    if (isFinite(P.mag) && a.mag <= 0) {
        if (a.res > 0 && bot.loadout.primary !== w && !bot.foeNear) botStartReload(bot);
        return;
    }
    if (bot.burstFire) return;
    if (dist > P.max || !aimPt) return;

    const eye = botEye(bot, _bv1);
    const vd = botViewDir(bot, _bv2);
    const to = _bv3.copy(aimPt).sub(eye).normalize();

    if (bot.driftY || bot.driftP) {
        const ty = Math.atan2(to.x, to.z) + (bot.driftY || 0),
            tp = Math.asin(Math.max(-1, Math.min(1, to.y))) + (bot.driftP || 0);
        to.set(Math.sin(ty) * Math.cos(tp), Math.sin(tp), Math.cos(ty) * Math.cos(tp));
    }
    const err = Math.acos(Math.max(-1, Math.min(1, vd.dot(to))));
    const thr = botAimTol(bot, P, dist);

    if (bot.burstPause > 0) {
        bot.burstPause -= bot.dtNow || 0.016;
        return;
    }
    if (err > thr) return;
    if (bot.fireCd > 0) return;
    if (P.burst) {
        bot.burstFire = { left: P.burst.n, t: 0 };
        botStepBurst(bot, P);
        return;
    }
    if (bot.burstLeft <= 0) bot.burstLeft = P.auto && dist > P.burstFar ? 3 + Math.floor(Math.random() * 3) : 99;
    botFireOnce(bot, P, eye, vd, dist);
    bot.fireCd = P.auto ? P.interval : Math.max(P.interval, 0.2 + Math.random() * 0.12);
    if (P.bolt)
        botAfter(bot, P.bolt, () => {
            if (botIsLive(bot) && bot.weapon === P.key) botEmit(bot, 'bolt', P.key);
        });
    if (--bot.burstLeft <= 0) {
        bot.burstPause = 0.16 + Math.random() * 0.2;
        bot.burstLeft = 0;
    }
}

function botStepBurst(bot, P) {
    const B = bot.burstFire;
    if (!B) return;
    B.t -= bot.dtNow || 0.016;
    let guard = 4;
    while (B.left > 0 && B.t <= 0 && guard-- > 0) {
        const a = bot.ammo[P.key];
        if (bot.foe.down || (isFinite(P.mag) && a.mag <= 0)) {
            B.left = 0;
            break;
        }
        const eye = botEye(bot, _bv1),
            vd = botViewDir(bot, _bv2);
        botFireOnce(bot, P, eye, vd, bot.foe.pos.distanceTo(bot.pos), B.left);
        B.left--;
        B.t += P.interval;
    }
    if (B.left <= 0) {
        bot.burstFire = null;
        bot.fireCd = P.burst.delay;
    }
}

function botFireOnce(bot, P, eye, vd, dist, burstIdx) {
    const E = bot.E,
        a = bot.ammo[P.key];
    if (isFinite(P.mag)) a.mag--;
    if (P.fire === 'beam') {
        botShootBeam(bot, P, eye, vd, dist);
        return;
    }
    if (P.fire === 'proj') {
        botShootProj(bot, P, eye, vd, dist);
        return;
    }

    const sc = WEAPON_SPREAD[P.spreadKey] || WEAPON_SPREAD.ar;
    const moving = Math.hypot(bot.vel.x, bot.vel.z) > 1.5;
    const stress = (1 - bot.hp / pvp.maxHp) * 0.006 + Math.max(0, bot.tilt) * 0.004;
    const spread = sc.base + (moving ? sc.move : 0) + (bot.onGround ? 0 : sc.air) + bot.bloom + stress;
    bot.bloom = Math.min(sc.bloomMax || 0.09, bot.bloom + (sc.bloom || 0.009) * (1 - 0.65 * E.recoil));
    const dir0 = applySpreadToDir(vd.clone(), spread);
    const origin = botMuzzle(bot, eye, dir0);
    const n = P.pellets || 1;
    const dirs = [];
    const aimBase = Math.max(3, Math.min(150, dist));
    for (let i = 0; i < n; i++) {
        const d = n > 1 ? applySpreadToDir(dir0, P.pelletSpread) : dir0;

        const aimP = eye.clone().addScaledVector(d, aimBase);
        dirs.push(aimP.sub(origin).normalize());
    }
    const before = bullets.length;
    let payload;
    if (n > 1)
        payload = {
            bx: +origin.x.toFixed(2),
            by: +origin.y.toFixed(2),
            bz: +origin.z.toFixed(2),
            pd: dirs.map((d) => {
                const yp = dirToYawPitch(d);
                return [yp.yaw, yp.pitch];
            }),
        };
    else payload = bulletShotPayload({ origin, dir: dirs[0] });
    if (P.arms) {
        bot.armIdx = ((bot.armIdx | 0) + 1) & 1;
        payload.h = bot.armIdx;
    }
    botEmit(bot, 'fire', P.key, payload);
    const cfg = bulletConfigOf(P.bulletKey || P.key);
    const mine = [];
    for (let i = bullets.length - 1; i >= before; i--) if (bullets[i].ownerId === bot.id) mine.push(bullets[i]);
    for (let i = 0; i < n; i++) {
        bot.shots.push({
            bullet: mine[mine.length - 1 - i] || null,
            origin: origin.clone(),
            dir: dirs[i],
            t: dist / cfg.speed,
            kind: P.dmgKey,
            speed: cfg.speed,
            grav: -cfg.gravity,
        });
    }
}

function botShootBeam(bot, P, eye, vd, dist) {
    const f = bot.foe;
    let hit = null;
    if (!f.down && botWorldLive()) {
        const head = f.head(_bv3),
            chest = f.chest(_bv4);
        const parts = [
            { p: head.clone(), r: 0.4 * HEAD_HITBOX_SCALE, head: true },
            { p: chest.clone(), r: 0.36 },
            { p: chest.clone().add(new THREE.Vector3(0, -0.3, 0)), r: 0.34 },
        ];
        for (const pt of parts) {
            const t = pt.p.clone().sub(eye).dot(vd);
            if (t <= 0) continue;
            const c = eye.clone().addScaledVector(vd, t);
            if (c.distanceTo(pt.p) > pt.r) continue;
            if (isBlockedByWall(eye, c)) break;
            hit = { head: !!pt.head, pos: c, d: t };
            break;
        }
    }
    if (P.key === 'erifle') {
        let end;
        if (hit) end = hit.pos;
        else {
            raycaster.set(eye, vd);
            raycaster.far = 60;
            const hs = raycaster.intersectObjects(collidableMeshes, false);
            raycaster.far = Infinity;
            end = hs.length ? hs[0].point.clone() : eye.clone().addScaledVector(vd, 60);
        }
        const o = botMuzzle(bot, eye, vd);
        botEmit(bot, 'fire', 'erifle', {
            pts: [
                +o.x.toFixed(2),
                +o.y.toFixed(2),
                +o.z.toFixed(2),
                +end.x.toFixed(2),
                +end.y.toFixed(2),
                +end.z.toFixed(2),
            ],
        });
        if (hit) botHitFoe(bot, hit.head ? ERIFLE.dmgHead : ERIFLE.dmgBody, hit.head ? 'head' : 'body', 'erifle');
    } else {
        bot.epistolUntil = performance.now() / 1000 + EPISTOL.firingHold;
        if (hit) {
            const dmg = hit.head ? WEAPON_DAMAGE.epistol.head : WEAPON_DAMAGE.epistol.body;
            bot.epAcc = (bot.epAcc || 0) + dmg;
            bot.epHead = bot.epHead || hit.head;
        }
    }
}

function botShootProj(bot, P, eye, vd, dist) {
    let dir = vd.clone();
    if (P.pk === 'exogun') dir = applySpreadToDir(dir, 0.011);

    const startD = P.pk === 'rpg' ? 0.9 : P.pk === 'exogun' ? 0.7 : 0.8;
    const base = botEye(bot, new THREE.Vector3());
    if (P.pk !== 'exogun') base.y -= 0.1;
    let origin = base.clone().addScaledVector(dir, startD);
    if (isBlockedByWall(base, origin)) origin = base.clone().addScaledVector(dir, 0.1);
    const sdir = dir.clone().normalize();
    const vel = sdir.clone().multiplyScalar(P.speed);
    botEmit(bot, 'fire', P.key, {
        px: +origin.x.toFixed(3),
        py: +origin.y.toFixed(3),
        pz: +origin.z.toFixed(3),
        vx: +vel.x.toFixed(3),
        vy: +vel.y.toFixed(3),
        vz: +vel.z.toFixed(3),
    });
    bot.fireCd = P.interval;
    return { origin, sdir };
}

function botTryMelee(bot, P, dist) {
    if (bot.punchCd > 0) return;
    const f = bot.foe;
    if (dist > P.reach + 0.45) return;
    const dx = f.pos.x - bot.pos.x,
        dz = f.pos.z - bot.pos.z,
        d = Math.hypot(dx, dz) || 1;
    if ((dx * Math.sin(bot.yaw) + dz * Math.cos(bot.yaw)) / d < 0.72) return;
    if (Math.abs(f.pos.y - bot.pos.y) > 1.5) return;
    botMeleeSwing(bot, P);
}

function botMeleeSwing(bot, P) {
    bot.punchCd = P.cd;
    const st = P.stages || 1;
    bot.punchStage = ((bot.punchStage | 0) + 1) % Math.max(1, st);
    let extra;
    if (P.lance) extra = { k: 'tr' };
    else if (P.key === 'knife') extra = undefined;
    else extra = { stage: bot.punchStage };
    botEmit(bot, 'fire', P.key, extra);
    const n = P.hits || 1;
    for (let i = 0; i < n; i++) botAfter(bot, P.hitDelay + i * (P.hitGap || 0), () => botMeleeHit(bot, P));
}

function botMeleeHit(bot, P) {
    if (!botIsLive(bot) || bot.down) return;
    const f = bot.foe;
    const dx = f.pos.x - bot.pos.x,
        dz = f.pos.z - bot.pos.z,
        d = Math.hypot(dx, dz);
    if (d > P.reach + 0.3 || Math.abs(f.pos.y - bot.pos.y) > 1.5) return;
    if ((dx * Math.sin(bot.yaw) + dz * Math.cos(bot.yaw)) / (d || 1) < 0.6) return;
    if (isBlockedByWall(botEye(bot, _bv1), f.chest(_bv2))) return;
    botHitFoe(bot, P.dmg, 'body', P.dmgKey);
}

function botSolveLob(from, to, speed, wallCheck, gravMag) {
    const hx = to.x - from.x,
        hz = to.z - from.z,
        hd = Math.hypot(hx, hz);
    if (hd < 1) return null;
    const v = speed,
        g = gravMag || -PROJ_GRAVITY,
        dy = to.y - from.y;
    const disc = v * v * v * v - g * (g * hd * hd + 2 * dy * v * v);
    if (disc < 0) return null;
    let th = Math.atan((v * v - Math.sqrt(disc)) / (g * hd));
    if (wallCheck) {
        const cols = activeCollidersNow();
        const midH = from.y + Math.tan(th) * hd * 0.5 - 0.5 * g * Math.pow((hd * 0.5) / (v * Math.cos(th)), 2);
        if (botSegBlocked(from.x, from.y, from.z, from.x + hx * 0.5, midH, from.z + hz * 0.5, cols))
            th = Math.atan((v * v + Math.sqrt(disc)) / (g * hd));
    }
    const T = hd / (v * Math.cos(th));
    return {
        vel: new THREE.Vector3((hx / hd) * v * Math.cos(th), v * Math.sin(th), (hz / hd) * v * Math.cos(th)),
        T,
        th,
    };
}

function botPlanThrow(bot, key, tgt, minD, maxD) {
    if (srvBgNow()) return false;
    const P = BOT_ARMORY[key],
        u = bot.util[key];
    if (
        !P ||
        P.kind !== 'throw' ||
        !u ||
        u.count <= 0 ||
        bot.throwPlan ||
        bot.drawLeft > 0 ||
        bot.reloadLeft > 0 ||
        bot.healLeft > 0
    )
        return false;
    const hand = new THREE.Vector3(bot.pos.x, bot.pos.y + 1.55, bot.pos.z);
    const hd = Math.hypot(tgt.x - hand.x, tgt.z - hand.z);
    if (hd < (minD || 5) || hd > (maxD || 24)) return false;
    const sol = botSolveLob(hand, new THREE.Vector3(tgt.x, tgt.y + 0.1, tgt.z), P.speed, true);
    if (!sol) return false;
    if (P.fuse && sol.T > P.fuse - 0.15) return false;

    botSwitchWeapon(bot, key);
    const draw = bot.drawLeft;
    const cook = key === 'grenade' && bot.E.cook ? Math.max(0, GRENADE.fuse - sol.T - THROW_ANIM.releaseTime - 0.5) : 0;
    bot.throwPlan = {
        key,
        vel: sol.vel,
        cook,
        t: 0,
        drawT: draw,
        endT: draw + THROW_ANIM.duration + 0.15,
        done: false,
    };
    bot.throwLeft = bot.throwPlan.endT;
    u.cd = 5 + Math.random() * 4;
    return true;
}

function botReleaseThrow(bot) {
    const Pl = bot.throwPlan;
    if (!Pl || Pl.done) return;
    Pl.done = true;
    const u = bot.util[Pl.key];
    if (!u || u.count <= 0) return;
    u.count--;
    const hand = new THREE.Vector3(bot.pos.x, bot.pos.y + 1.55, bot.pos.z);

    botEmit(bot, 'throw', Pl.key, {
        px: +hand.x.toFixed(3),
        py: +hand.y.toFixed(3),
        pz: +hand.z.toFixed(3),
        vx: +Pl.vel.x.toFixed(3),
        vy: +Pl.vel.y.toFixed(3),
        vz: +Pl.vel.z.toFixed(3),
        ck: +Pl.cook.toFixed(2),
    });
}

function botUpdateUtil(bot, dt) {
    for (const k in bot.util) {
        const P = BOT_ARMORY[k],
            u = bot.util[k];
        if (u.cd > 0) u.cd -= dt;
        if (P.regen > 0 && u.count < P.count) {
            u.regen += dt;
            if (u.regen >= P.regen) {
                u.regen = 0;
                u.count++;
            }
        }
    }
    const Pl = bot.throwPlan;
    if (Pl) {
        Pl.t += dt;
        if (!Pl.done && Pl.t >= Pl.drawT) botReleaseThrow(bot);
        if (Pl.t >= Pl.endT) {
            bot.throwPlan = null;
            bot.throwLeft = 0;
            botPickWeapon(bot, bot.foe.pos.distanceTo(bot.pos), true);
        }
    }

    if (bot.healLeft > 0) {
        bot.healLeft -= dt;
        const H = bot.heal;
        if (H) {
            const add = H.rate * dt;
            bot.hp = Math.min(pvp.maxHp, bot.hp + add);
            H.left -= add;
        }
        if (bot.healLeft <= 0) {
            bot.healLeft = 0;
            bot.heal = null;
            botPickWeapon(bot, bot.foe.pos.distanceTo(bot.pos), true);
        }
    }
}

function botStartHeal(bot, quick) {
    const u = bot.util.medkit;
    if (!u || u.count <= 0 || bot.healLeft > 0 || bot.throwPlan || bot.reloadLeft > 0) return false;
    u.count--;
    botSwitchWeapon(bot, 'medkit');
    const dur = quick ? MEDKIT.quickHealTime : MEDKIT.longDuration;
    const amt = quick ? MEDKIT.quickHeal : MEDKIT.longHeal;
    bot.healLeft = bot.drawLeft + dur + 0.3;
    bot.heal = { rate: amt / dur, left: amt, startDelay: bot.drawLeft, quick };
    botAfter(bot, bot.drawLeft, () => {
        if (botIsLive(bot) && bot.heal) botEmit(bot, 'fire', 'medkit', { heal: quick ? 2 : 1 });
    });

    bot.heal.rate = 0;
    botAfter(bot, bot.drawLeft, () => {
        if (botIsLive(bot) && bot.heal) bot.heal.rate = amt / dur;
    });
    return true;
}

function botLearn(bot, dt) {
    const E = bot.E;
    if (E.learn <= 0) return;
    bot.memT += dt;
    if (bot.memT < 1) return;
    bot.memT = 0;
    const mm = botMemMap(bot.mem, duel.map);

    if (bot.dealtThisLife > (bot.dealSeen || 0))
        botMemAdd(bot, 'deal', bot.pos.x, bot.pos.z, Math.min(3, (bot.dealtThisLife - (bot.dealSeen || 0)) / 15));
    bot.dealSeen = Math.max(0, bot.dealtThisLife);
    if (!bot.perceived && Math.hypot(bot.vel.x, bot.vel.z) < 0.5 && (!bot.know || Date.now() - bot.know.t > 4000))
        botMemAdd(bot, 'safe', bot.pos.x, bot.pos.z, 0.25);
    if (bot.perceived || (bot.know && Date.now() - bot.know.t < 1500)) {
        const k = botMemKey(bot.foe.pos.x, bot.foe.pos.z, 4);
        mm.heat[k] = (mm.heat[k] || 0) + 1;
    }

    if (bot.perceived && bot.know) {
        const fx = bot.foe.pos.x - bot.pos.x,
            fz = bot.foe.pos.z - bot.pos.z,
            fl = Math.hypot(fx, fz) || 1;
        const lat = bot.know.vel.x * (-fz / fl) + bot.know.vel.z * (fx / fl);
        if (Math.abs(lat) > 2.5) {
            bot.mem.strafeN++;
            bot.mem.strafe += ((lat > 0 ? 1 : -1) - bot.mem.strafe) / Math.min(30, bot.mem.strafeN);
        }
    }

    if (bot.dealtThisLife >= 90 && !bot.retreatWatch) bot.retreatWatch = { t: 0, d0: bot.foe.pos.distanceTo(bot.pos) };
    if (bot.retreatWatch) {
        const w = bot.retreatWatch;
        w.t += 1;
        if (w.t >= 2) {
            const retreated = !bot.perceived || bot.foe.pos.distanceTo(bot.pos) > w.d0 + 2;
            bot.mem.retreatN++;
            bot.mem.retreat += ((retreated ? 1 : 0) - bot.mem.retreat) / Math.min(20, bot.mem.retreatN);
            bot.retreatWatch = null;
            bot.dealtThisLife = -1e9;
        }
    }
}

function startBotMatch(effortKey, opts) {
    opts = opts || {};
    if (duel.active || botMatch.bots.length) return;
    const db = new BotLocalDb();
    const roomId = BOT_ROOM_PREFIX + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    botMatch.db = db;
    botMatch.roomId = roomId;
    botMatch.effort = effortKey;
    botMatch.spectate = !!opts.spectate;
    const ids = [BOT_ID_PREFIX + Math.random().toString(36).slice(2, 10)];
    if (opts.spectate) ids.push(BOT_ID_PREFIX + Math.random().toString(36).slice(2, 10));
    const bots = ids.map((id, i) => createDuelBot(id, (i === 1 && opts.effortB) || effortKey, db, roomId));
    if (bots.length === 2) {
        while (bots[1].name === bots[0].name) bots[1].name = botRandomName();
        bots[0].foe = botBotFoe(bots[1]);
        bots[1].foe = botBotFoe(bots[0]);
        for (const b of bots) {
            b.mem = botFreshMemory();
            b.noSave = true;
        }
    }
    botMatch.bots = bots;
    botMatch.bot = bots[0];
    botMatch.active = true;
    const teams = {};
    if (opts.spectate) {
        teams[ids[0]] = 'A';
        teams[ids[1]] = 'B';
        duel.spectator = true;
    } else {
        teams[localPlayerId] = 'A';
        teams[ids[0]] = 'B';
        duel.spectator = false;
    }
    joinDuelRoom(roomId, ids[0], true, { mode: '1v1', teams });
    setSpectatorUi(!!opts.spectate);
    for (const b of bots) botConnect(b);
}

function stopBotMatch() {
    for (const bot of botMatch.bots) {
        botDisconnect(bot);
        if (!bot.noSave && bot.mem && bot.savedMatch === null && bot.E.learn > 0) botSaveMemory(bot.mem);
    }
    botMatch.bots = [];
    botMatch.bot = null;
    botMatch.active = false;
    botMatch.spectate = false;
    duel.spectator = false;
    setSpectatorUi(false);
    if (fbDb && fbDb.isBotLocalDb) fbDb = null;
    botMatch.db = null;
    botMatch.roomId = null;
}
