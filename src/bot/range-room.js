const RANGE_BOT_ROOM = {
    x0: -20,
    x1: -0.3,
    z0: 3.6,
    z1: 26,
    spawn: { x: -10, z: 22.5 },
    respawnMs: 4000,
    goDelayMs: 1200,
};
const RANGE_BOT_EFFORT_STORAGE_KEY = 'breakline_range_bot_effort_v1';
var rangeBotRoom = {
    effort: (() => {
        try {
            const v = localStorage.getItem(RANGE_BOT_EFFORT_STORAGE_KEY);
            return BOT_EFFORT[v] ? v : 'medium';
        } catch (e) {
            return 'medium';
        }
    })(),
    panelEl: null,
};

function rangeBotRoomNavOpts() {
    const R = RANGE_BOT_ROOM;
    return {
        bounds: [R.x0 - 0.6, R.x1 + 0.3, R.z0 - 0.6, R.z1 + 0.4],
        cols: colliders.filter((c) => c.maxX > R.x0 - 1 && c.minX < R.x1 + 1 && c.maxZ > R.z0 - 1 && c.minZ < R.z1 + 1),
    };
}

function startRangeBotRoom() {
    if (botMatch.rangeRoom || duel.active || botMatch.bots.length || currentRoomId || pvp.isDown) return;
    const key = rangeBotRoom.effort;
    const db = new BotLocalDb();
    const roomId = BOT_ROOM_PREFIX + 'range_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    botMatch.db = db;
    botMatch.roomId = roomId;
    botMatch.effort = key;
    botMatch.spectate = false;
    botMatch.rangeRoom = true;
    const bot = createDuelBot(BOT_ID_PREFIX + Math.random().toString(36).slice(2, 10), key, db, roomId);
    bot.free = true;
    bot.gm = 'arena';
    bot.personaKey = 'balanced';
    bot.persona = BOT_PERSONAS.balanced;
    bot.forceLoadout = Object.assign({}, DEFAULT_LOADOUT);
    bot.mem = botFreshMemory();
    bot.noSave = true;
    botMatch.bots = [bot];
    botMatch.bot = bot;
    botMatch.active = true;
    botConnect(bot);
    connectToRoom(roomId);
    botResetForRound(bot, RANGE_BOT_ROOM.spawn);
    bot.roundStart = Date.now();
    bot.freeGo = Date.now() + RANGE_BOT_ROOM.goDelayMs;
    bot.freeRespawnAt = 0;
    botSendState(bot, true);
}

function stopRangeBotRoom() {
    if (!botMatch.rangeRoom) return;
    if (currentRoomId && isBotRoomId(currentRoomId)) {
        leaveCurrentRoom();
        despawnAllRemotePlayers();
        currentRoomId = null;
    } else stopBotMatch();
    botMatch.rangeRoom = false;
}

function setRangeBotRoomEffort(key) {
    if (!BOT_EFFORT[key]) return;
    rangeBotRoom.effort = key;
    try {
        localStorage.setItem(RANGE_BOT_EFFORT_STORAGE_KEY, key);
    } catch (e) {}
    const bot = botMatch.rangeRoom ? botMatch.bots[0] : null;
    if (bot) {
        bot.effortKey = key;
        bot.E = BOT_EFFORT[key];
        bot.reactNeed = bot.E.react;
        botMatch.effort = key;
    }
    renderRangeBotRoomPanel();
}

function renderRangeBotRoomPanel() {
    const el = rangeBotRoom.panelEl;
    if (el)
        el.querySelectorAll('.rb-eff').forEach((b) =>
            b.classList.toggle('active', b.dataset.eff === rangeBotRoom.effort)
        );
}

function rangeBotRoomPanel(show) {
    let el = rangeBotRoom.panelEl;
    if (!el) {
        if (!show) return;
        el = document.createElement('div');
        el.id = 'range-bot-panel';
        el.innerHTML =
            '<div class="rb-title">BOT ROOM</div><div class="rb-sub">初期装備のボットが1体。<b>エフォート</b>=ボットが考える量(反応・狙い・立ち回り)</div>' +
            '<div class="rb-efforts">' +
            BOT_EFFORT_KEYS.map(
                (k) =>
                    '<button class="rb-eff" data-eff="' +
                    k +
                    '"><b>' +
                    BOT_EFFORT[k].label +
                    '</b><small>' +
                    BOT_EFFORT[k].ja +
                    '</small></button>'
            ).join('') +
            '</div>' +
            '<div class="rb-hint">PCはESCでマウスを解除すると押せます。部屋を出ると片付き、入り直すと新しいボットが出ます。</div>';
        const tap = (target, fn) => {
            target.addEventListener('click', (e) => {
                e.stopPropagation();
                fn(e);
            });
            target.addEventListener(
                'touchend',
                (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    fn(e);
                },
                { passive: false }
            );
        };
        el.querySelectorAll('.rb-eff').forEach((b) => tap(b, () => setRangeBotRoomEffort(b.dataset.eff)));
        ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
            el.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
        );
        document.body.appendChild(el);
        rangeBotRoom.panelEl = el;
        renderRangeBotRoomPanel();
    }
    el.classList.toggle('show', !!show);
}

function updateRangeBotRoom() {
    const R = RANGE_BOT_ROOM,
        me = player.position,
        active = isRangeActive();
    const under = active && me.y < -3;
    const inside = under && me.x > R.x0 && me.x < R.x1 && me.z > R.z0 && me.z < R.z1;
    const near = under && me.x > R.x0 - 1 && me.x < R.x1 + 1 && me.z > R.z0 - 1 && me.z < R.z1 + 1;
    if (!botMatch.rangeRoom) {
        if (inside) startRangeBotRoom();
    } else if (!near) stopRangeBotRoom();
    rangeBotRoomPanel(!!botMatch.rangeRoom && near);
    const bot = botMatch.rangeRoom ? botMatch.bots[0] : null;
    if (bot && bot.down) {
        if (!bot.freeRespawnAt) bot.freeRespawnAt = Date.now() + R.respawnMs;
        else if (Date.now() >= bot.freeRespawnAt) {
            bot.freeRespawnAt = 0;
            botResetForRound(bot, R.spawn);
            bot.freeGo = Date.now() + R.goDelayMs;
            botSendState(bot, true);
        }
    }
}
