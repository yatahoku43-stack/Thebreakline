// 体力の上限。3v2の2人側だけ1.25倍(150→188)
const HP_BASE = 150,
    HP_3V2_DUO = 188;
function hpMaxOf(id) {
    return duel.active && duel.mode === '3v2' && duel.teams[id] === 'B' ? HP_3V2_DUO : HP_BASE;
}
const pvp = {
    get maxHp() {
        return hpMaxOf(localPlayerId);
    },
    hp: 150,
    isDown: false,
    respawnAt: 0,
};
const RESPAWN_DELAY_MS = 3000;

const RESPAWN_POINTS = [
    { x: 0, z: 2 },
    { x: -5, z: 0 },
    { x: 5, z: 0 },
    { x: 0, z: 6 },
];

const duel = {
    active: false,
    roomId: null,
    opponentId: null,
    opponentName: '',
    mySpawn: null,
    opponentSpawn: null,
    myScore: 0,
    opponentScore: 0,
    scores: { A: 0, B: 0, C: 0 },
    phase: 'none',
    isHost: false,

    mode: '1v1',
    myTeam: 'A',
    teams: {},
    downed: {},
    hostId: null,
    map: 'classic',
    matchId: null,

    battleStartMs: 0,
    timeUp: false,
    timeoutFired: false,
    roundDecided: false,
    spectator: false,
    sideA: 'cyan',
};

function duelSideOfTeam(team) {
    if (duel.mode === 'ffa') return team === duel.myTeam ? 'cyan' : 'orange';
    if (team === 'C') return 'gray';
    const a = duel.sideA === 'orange' ? 'orange' : 'cyan';
    return team === 'A' ? a : a === 'cyan' ? 'orange' : 'cyan';
}
const DUEL_SIDE_LABEL = { cyan: 'シアンサイド', orange: 'オレンジサイド', gray: 'グレーサイド' };

function isDuelTeamMode(mode) {
    return mode === '2v2' || mode === '2v1' || mode === '3v2' || mode === '2v2v2' || mode === '3v3' || mode === 'ch2v2';
}

function duelTeamIds() {
    if (duel.mode === 'ffa') return Array.from(new Set(Object.values(duel.teams || {}))).sort();
    const out = [];
    for (const t of ['A', 'B', 'C']) {
        if (duelTeamMembers(t).length || t !== 'C') out.push(t);
    }
    return out;
}

function duelScoresOf(data) {
    const sc = { A: (data && data.scoreA) || 0, B: (data && data.scoreB) || 0, C: (data && data.scoreC) || 0 };
    const f = data && data.ffa;
    if (f) for (const id in f) sc[id] = f[id] || 0;
    return sc;
}

function duelFfaScoresOf(sc) {
    if (duel.mode !== 'ffa' || !sc) return null;
    const out = {};
    for (const id in duel.teams) if (sc[id]) out[id] = sc[id];
    return out;
}

function isDuelFfa(mode) {
    return (mode === undefined ? duel.mode : mode) === 'ffa';
}

const duelStats = {};

let duelLifeDamagers = {};
const DUEL_KILL_CREDIT_MS = 10000;

function duelRecentDamagerId() {
    let best = null,
        bestAt = Date.now() - DUEL_KILL_CREDIT_MS;
    for (const id in duelLifeDamagers) {
        const at = duelLifeDamagers[id];
        if (typeof at === 'number' && at >= bestAt) {
            best = id;
            bestAt = at;
        }
    }
    return best;
}

function duelStatOf(id) {
    return duelStats[id] || (duelStats[id] = { k: 0, d: 0, a: 0, w: {}, h: {} });
} // w=武器ごとの倒した数 / h=武器ごとの持っていた秒数

function vicKeyOf(k) {
    // 当たりの名前(lanceThrow など)を武器のキーにそろえる
    if (!k) return null;
    k = String(k);
    if (WEAPON_REGISTRY[k]) return k;
    let b = null;
    for (const q in WEAPON_REGISTRY) if (k.startsWith(q) && (!b || q.length > b.length)) b = q;
    return b;
}

function duelHoldTick(dt) {
    // 持っていた時間を数える(倒した数が同じ時に使う)
    if (!duel.active || duelResultShow.active || duel.phase === 'matchEnd') return;
    const add = (id, k) => {
        if (k && duel.teams && duel.teams[id]) {
            const h = duelStatOf(id).h;
            h[k] = (h[k] || 0) + dt;
        }
    };
    add(localPlayerId, currentHotbarSlot >= 0 ? HOTBAR_ITEMS[currentHotbarSlot] : null);
    for (const id in remotePlayers) if (!remotePlayers[id].isDown) add(id, remotePlayers[id].weaponKey);
}

function resetDuelStats() {
    for (const id in duelStats) delete duelStats[id];
    duelLifeDamagers = {};
}

function applyDuelKillToStats(data) {
    if (!data || !data.victim) return;
    accCountWeapon(data);
    duelStatOf(data.victim).d++;
    if (data.killer && data.killer !== data.victim) {
        const q = duelStatOf(data.killer),
            wk = vicKeyOf(data.weaponKind);
        q.k++;
        if (wk) q.w[wk] = (q.w[wk] || 0) + 1;
    }
    const assisters = Array.isArray(data.assisters) ? data.assisters : [];
    for (const id of assisters) {
        if (id && id !== data.killer && id !== data.victim) duelStatOf(id).a++;
    }
}

function isTeammate(remoteId) {
    if (!duel.active) return false;
    const t = duel.teams[remoteId];
    return !!t && t === duel.myTeam;
}

function isEnemyTarget(remoteId) {
    return !isTeammate(remoteId);
}

function duelTeamMembers(team) {
    const out = [];
    for (const id in duel.teams) {
        if (duel.teams[id] === team) out.push(id);
    }
    return out;
}

function duelEnemyTeamId() {
    return duelEnemyTeamIds()[0] || (duel.myTeam === 'A' ? 'B' : 'A');
}

function duelEnemyTeamIds() {
    return duelTeamIds().filter((t) => t !== duel.myTeam);
}

const DUEL_SPAWN_POINTS = [
    { x: -9, z: 6 },
    { x: 9, z: -6 },
];

const DUEL_TEAM_SPAWNS = {
    A: [
        { x: -3.9, z: -15.9 },
        { x: 4.2, z: -15.9 },
    ],
    B: [
        { x: 3.9, z: 16.1 },
        { x: -3.4, z: 16.1 },
    ],

    C: [
        { x: 11, z: 4.2 },
        { x: -11.2, z: 4 },
    ],
};

// アリーナの1v1だけ、真ん中の両端から始める(2v2・FFAは上の表)
const DUEL_TEAM_SPAWNS_1V1 = {
    A: [{ x: -0.1, z: -15.7 }],
    B: [{ x: 0, z: 16 }],
    C: [
        { x: 11, z: 4.2 },
        { x: -11.2, z: 4 },
    ],
};

function buildDuelSpawnMap() {
    const map = {};
    if (duel.mode === 'ffa') {
        const pts = duelRespawnPointsOf(duel.map);
        const ids = Object.keys(duel.teams).sort();
        const order = [];
        const left = pts.slice();
        if (left.length) order.push(left.shift());
        while (left.length) {
            let bi = 0,
                bd = -1;
            left.forEach((p, i) => {
                const d = Math.min(...order.map((q) => Math.hypot(p.x - q.x, p.z - q.z)));
                if (d > bd) {
                    bd = d;
                    bi = i;
                }
            });
            order.push(left.splice(bi, 1)[0]);
        }
        ids.forEach((id, i) => {
            const base = order[i % order.length] || { x: 0, z: 0 };
            const lap = Math.floor(i / Math.max(1, order.length));
            const a = lap * 2.1;
            map[id] = lap ? { x: base.x + Math.cos(a) * 1.4, z: base.z + Math.sin(a) * 1.4 } : base;
        });
        return map;
    }
    for (const team of ['A', 'B', 'C']) {
        const ids = Object.keys(duel.teams)
            .filter((id) => duel.teams[id] === team)
            .sort();
        ids.forEach((id, i) => {
            const list = duelTeamSpawnsOf(duel.map, duel.mode)[team];

            if (i >= list.length && list.length >= 2)
                map[id] = { x: (list[0].x + list[1].x) / 2, z: (list[0].z + list[1].z) / 2 };
            else map[id] = list[Math.min(i, list.length - 1)];
        });
    }
    return map;
}
const DUEL_ROUND_COUNTDOWN_MS = 10000;

const DUEL_LOADOUT_ALL_READY_MS = 2000;

const DUEL_FIRST_ROUND_JOIN_GRACE_MS = 3000;
const DUEL_ROUND_END_DELAY_MS = 4500;
const DUEL_TRADE_WINDOW_MS = 500; // 相打ち判定の猶予(この間に全滅したら引き分け→もう一戦)
const DUEL_WIN_SCORE = 5;
const DUEL_MATCH_POINT_SCORE = 4;

const DUEL_RESPAWN_WIN_SCORE = 15;
const DUEL_RESPAWN_DELAY_MS = 5000;
const DUEL_FFA_WIN_SCORE = 10;

function isDuelRespawnMode(mode) {
    const m = mode === undefined ? duel.mode : mode;
    return m === '2v2v2' || m === '3v3' || m === 'ffa';
}

function duelWinScore() {
    return isDuelFfa() ? DUEL_FFA_WIN_SCORE : isDuelRespawnMode() ? DUEL_RESPAWN_WIN_SCORE : DUEL_WIN_SCORE;
}

function duelMatchPointTeamCount() {
    const sc = duel.scores || { A: 0, B: 0, C: 0 };
    let n = 0;
    const mp = isDuelRespawnMode() ? duelWinScore() - 1 : DUEL_MATCH_POINT_SCORE;
    for (const t of duelTeamIds()) if ((sc[t] || 0) >= mp) n++;
    return n;
}

const DUEL_RESERVE_MAG_COUNT = 4;

const duelReserve = {};

function duelReserveKeyOfGun(g) {
    const key = g && g.weaponKey;
    const reg = key ? WEAPON_REGISTRY[key] : null;
    return reg && reg.duelReserve ? key : null;
}

function duelReserveCapOfGun(g) {
    if (typeof g.reserveCap === 'number') return g.reserveCap;
    return g.maxAmmo * DUEL_RESERVE_MAG_COUNT;
}

function isReserveLimited() {
    return !!duel.active;
}

function resetDuelReserve() {
    for (const k of VT_KIT) if (CHT[k].reserve) duelReserve[k] = CHT[k].reserve; // 遅れて作る武器は、下の一覧に出てこない
    for (const k in HELD_WEAPON_MODELS) {
        const reg = WEAPON_REGISTRY[k];
        if (reg && reg.duelReserve) duelReserve[k] = duelReserveCapOfGun(HELD_WEAPON_MODELS[k].userData.gun);
    }
}

function duelReserveGrantable(g, need) {
    if (!isReserveLimited()) return need;
    const key = duelReserveKeyOfGun(g);
    if (!key) return need;
    return Math.max(0, Math.min(need, duelReserve[key]));
}

function duelReserveConsume(g, amount) {
    if (!isReserveLimited() || amount <= 0) return;
    const key = duelReserveKeyOfGun(g);
    if (!key) return;
    duelReserve[key] = Math.max(0, duelReserve[key] - amount);
}

function canReloadWithReserve(g, need) {
    if (!isReserveLimited()) return true;
    if (need <= 0) return true;
    return duelReserveGrantable(g, need) > 0;
}

function duelReserveOfGun(g) {
    if (!isReserveLimited()) return null;
    const key = duelReserveKeyOfGun(g);
    return key ? duelReserve[key] : null;
}
let _duelFreezeRaw = false;

Object.defineProperty(window, 'duelFreezeMovement', {
    get() {
        return _duelFreezeRaw;
    },
    set(v) {
        _duelFreezeRaw = v;
    },
    configurable: true,
});
let duelSpectateTarget = null;

function updateHpUI() {
    const fill = document.getElementById('hp-bar-fill');
    if (!fill) return;
    const pct = Math.max(0, (pvp.hp / pvp.maxHp) * 100);
    fill.style.width = pct + '%';
    fill.classList.toggle('low', pvp.hp <= pvp.maxHp * 0.3);
    const n = document.getElementById('hp-num');
    n.firstChild.textContent = Math.ceil(Math.max(0, pvp.hp));
    n.classList.toggle('out', pct < 84);
}

const LOW_HP_THRESHOLD = 40;
const lowHpGlowEl = document.getElementById('low-hp-glow');
let lowHpGlowLastHp = -1,
    lowHpGlowLastOn = false;
function updateLowHpGlow() {
    if (!lowHpGlowEl) return;
    const on = !pvp.isDown && pvp.hp > 0 && pvp.hp <= LOW_HP_THRESHOLD;
    const hpKey = Math.round(pvp.hp);
    if (on === lowHpGlowLastOn && (!on || hpKey === lowHpGlowLastHp)) return;
    lowHpGlowLastOn = on;
    lowHpGlowLastHp = hpKey;
    lowHpGlowEl.classList.toggle('on', on);
    if (on) {
        const k = 1 - hpKey / LOW_HP_THRESHOLD;
        lowHpGlowEl.style.setProperty('--low-k', k.toFixed(2));
        lowHpGlowEl.style.setProperty('--low-beat', (1.1 - 0.5 * k).toFixed(2) + 's');
    }
}

function flashHitOverlay() {
    const el = document.getElementById('hit-flash');
    if (!el) return;
    el.style.transition = 'none';
    const k = { on: 0.35, weak: 0.14, off: 0 }[cfg.hurt],
        rgb = [1, 3, 5].map((i) => parseInt(cfg.hurtCol.slice(i, i + 2), 16)).join(',');
    if (!k) return;
    el.style.background = 'rgba(' + rgb + ',' + k + ')';
    requestAnimationFrame(() => {
        el.style.transition = 'background 0.4s ease-out';
        el.style.background = 'rgba(' + rgb + ',0)';
    });
}

const KATANA_REFLECT_BEAMS = ['erifle', 'epistol'];
function tryKatanaReflectBeam(amount, isHeadshot, fromId, weaponKind) {
    if (KATANA_REFLECT_BEAMS.indexOf(weaponKind) < 0) return false;
    if (!katanaParry.active || !isKatanaHeldNow() || !fromId || fromId === localPlayerId) return false;
    const att = remotePlayers[fromId];
    if (!att || !att.mesh || att.isDown || att.remoteGameMode !== gameMode) return false;
    const dx = att.mesh.position.x - player.position.x,
        dz = att.mesh.position.z - player.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.01 && (dx * Math.sin(state.yaw) + dz * Math.cos(state.yaw)) / dist < 0.2) return false;
    const chest = new THREE.Vector3(player.position.x, player.position.y + PLAYER_HEIGHT * 0.55, player.position.z);
    spawnBulletImpact(chest, 0xbfe6ff);
    playBulletImpactSound(chest, false);
    applyDamageToRemotePlayer(fromId, isHeadshot ? 'head' : 'body', weaponKind, dist);
    return true;
}
let netRawIn = 0; // 受け取ったダメージの合計(盾・回復・受け流しの前の値)。ホストの強制死亡の判定に使うので、他の人にも伝える
function applyIncomingHit(amount, isHeadshot, fromId, weaponKind, sourcePos) {
    if (amount > 0) netRawIn += amount;
    if (pvp.isDown || duelPrepNow()) return;
    if (gameMode === 'lobby' && !lbaFrom(fromId)) return;
    if (isCheatWeapon(weaponKind) && !chtMayUse(fromId, weaponKind)) return;
    if (adminState.god) return;
    if (isDuelSpawnProtected()) return;
    if (Date.now() < warpIframeUntil) return;
    rankSeeHit(amount, fromId, weaponKind);
    if (tryKatanaReflectBeam(amount, !!isHeadshot, fromId, weaponKind)) return;

    let src = sourcePos || null;
    if (!src && fromId && remotePlayers[fromId] && remotePlayers[fromId].mesh) {
        src = remotePlayers[fromId].mesh.position;
    }

    if (lanceGuards(weaponKind, src, fromId)) return;
    if (isAdminOneShotFrom(fromId)) amount = pvp.hp + 999;
    else amount = shieldAbsorbDamage(amount, weaponKind, src);

    if (isFrozenSelf() && weaponKind !== 'dagger' && SHIELD_BLOCKABLE_WEAPONS.includes(weaponKind))
        amount = Math.round(amount * COOLER.bulletDamageMult * 10) / 10;
    const wasFrozenAtHit = isFrozenSelf();
    if (amount > 0 && weaponKind !== 'cooler') breakFrozenSelf();
    if (amount <= 0) return;

    if (duel.active && fromId && fromId !== localPlayerId && !isTeammate(fromId)) duelLifeDamagers[fromId] = Date.now();
    pvp.hp = Math.max(0, pvp.hp - amount);
    updateHpUI();
    flashHitOverlay();
    snxHurt(amount, src);
    noteDamageDirection(fromId, src);

    if (typeof medkitAction !== 'undefined' && medkitAction.active && medkitAction.kind === 'long')
        abortLocalMedkitAction();
    if (pvp.hp <= 0) {
        deathWhileFrozen = wasFrozenAtHit && weaponKind !== 'cooler';
        handleLocalDeath(fromId, weaponKind);
        if (chtBase(weaponKind) === 'banhammer' && !isLiteCheat(weaponKind)) chtBanned(fromId, weaponKind);
    }
}

function handleLocalDeath(fromId, weaponKind) {
    const diedFrozen = deathWhileFrozen;
    deathWhileFrozen = false;

    if (adminState.god && weaponKind !== 'admin') {
        if (weaponKind === 'fall') {
            const sp = duel.mySpawn || { x: 0, z: 0 };
            player.position.set(sp.x, 6, sp.z);
            state.velocityY = 0;
        }
        return;
    }
    pvp.isDown = true;
    localDeathFinisher = finisherCodeForKiller(fromId);
    kvEnd();
    kv.from = fromId && fromId !== localPlayerId ? fromId : null;
    if (state.adsActive) setAdsActive(false);
    if (diedFrozen && localDeathFinisher !== 1) iceKillShatter(player.position);
    stopAutoFireHold();
    stopRevolverFanning();
    resetWildcatRecoil();
    stopSickleDash();
    stopWarHornBlow();
    resetShieldState();

    spawnCorpse(
        player.position.x,
        player.position.y,
        player.position.z,
        player.rotation.y,
        player.userData.bodyColorHex,
        localDeathFinisher,
        fromId === localPlayerId,
        remotePlayers[fromId] && remotePlayers[fromId].mesh ? remotePlayers[fromId].mesh.position : null
    );
    player.visible = false;
    if (duel.active) {
        handleDuelLocalDeath(fromId, weaponKind);
        return;
    }
    pvp.respawnAt = Date.now() + RESPAWN_DELAY_MS;
    const overlay = document.getElementById('down-overlay');
    if (overlay) {
        overlay.style.display = 'flex';
        overlay.querySelector('.down-title').textContent = kvText(fromId, weaponKind);
    }
    updateRespawnCountdownLoop();
}

function updateRespawnCountdownLoop() {
    const span = document.getElementById('respawn-countdown');
    function tick() {
        if (!pvp.isDown || duel.active) return;
        const remainMs = Math.max(0, pvp.respawnAt - Date.now());
        if (span) span.textContent = (remainMs / 1000).toFixed(1) + '秒';
        if (remainMs <= 0) {
            respawnLocalPlayer();
            return;
        }
        requestAnimationFrame(tick);
    }
    tick();
}
