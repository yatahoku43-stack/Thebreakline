const BOT_ROOM_PREFIX = 'botduel_';
const BOT_ID_PREFIX = 'bot_';
function isBotRoomId(id) {
    return typeof id === 'string' && id.indexOf(BOT_ROOM_PREFIX) === 0;
}

function isDuelBotId(id) {
    return typeof id === 'string' && id.indexOf(BOT_ID_PREFIX) === 0;
}

const BOT_EFFORT = {
    low: {
        label: 'Low',
        ja: 'ゆっくり考える',
        react: 0.62,
        think: 0.8,
        cand: 10,
        aimW: 7,
        zeta: 0.42,
        maxTurn: 6,
        flick: 0.22,
        settle: 2.2,
        track: 3.5,
        predict: 0.0,
        jitter: 0.028,
        recoil: 0.35,
        head: 0.15,
        learn: 0.0,
        strafe: 0.7,
        hearM: 0.7,
        grenade: 0.5,
        cook: false,
        push: 0.2,
        slide: 0.25,
        drift: 0.034,
    },
    medium: {
        label: 'Medium',
        ja: 'ふつう',
        react: 0.53,
        think: 0.5,
        cand: 18,
        aimW: 10,
        zeta: 0.5,
        maxTurn: 9,
        flick: 0.17,
        settle: 3.0,
        track: 4.5,
        predict: 0.25,
        jitter: 0.022,
        recoil: 0.5,
        head: 0.3,
        learn: 0.45,
        strafe: 1.0,
        hearM: 1.0,
        grenade: 0.8,
        cook: false,
        push: 0.4,
        slide: 0.55,
        drift: 0.025,
    },
    high: {
        label: 'High',
        ja: 'よく考える',
        react: 0.4,
        think: 0.3,
        cand: 30,
        aimW: 14,
        zeta: 0.6,
        maxTurn: 13,
        flick: 0.13,
        settle: 3.8,
        track: 6.5,
        predict: 0.6,
        jitter: 0.012,
        recoil: 0.7,
        head: 0.42,
        learn: 0.75,
        strafe: 1.15,
        hearM: 1.2,
        grenade: 1.0,
        cook: true,
        push: 0.6,
        slide: 0.8,
        drift: 0.018,
    },
    max: {
        label: 'Max',
        ja: '全力で考える',
        react: 0.32,
        think: 0.15,
        cand: 48,
        aimW: 18,
        zeta: 0.7,
        maxTurn: 18,
        flick: 0.1,
        settle: 4.8,
        track: 8.5,
        predict: 0.75,
        jitter: 0.008,
        recoil: 0.8,
        head: 0.5,
        learn: 1.0,
        strafe: 1.3,
        hearM: 1.4,
        grenade: 1.0,
        cook: true,
        push: 0.8,
        slide: 1.0,
        drift: 0.013,
    },
};
const BOT_EFFORT_KEYS = ['low', 'medium', 'high', 'max'];
const BOT_EFFORT_STORAGE_KEY = 'breakline_bot_effort_v1';

const BOT_SLOT_ORDER = ['primary', 'secondary', 'melee', 'utility'];
const BOT_ARMORY = {
    ar: {
        slot: 'primary',
        kind: 'gun',
        fire: 'bullet',
        mag: 30,
        res: 120,
        interval: 0.1,
        auto: true,
        reloadEmpty: 3.0,
        reloadPart: 1.7,
        ideal: [7, 22],
        max: 70,
        burstFar: 16,
    },
    dmr: {
        slot: 'primary',
        kind: 'gun',
        fire: 'bullet',
        mag: 10,
        res: 40,
        interval: 0.33,
        reloadEmpty: 2.6,
        reloadPart: 2.0,
        ideal: [14, 50],
        max: 140,
        burstFar: 0,
        tr: [0.25, 0.35],
    },
    burst: {
        slot: 'primary',
        kind: 'gun',
        fire: 'bullet',
        mag: 24,
        res: 96,
        interval: 0.065,
        burst: { n: 3, delay: 0.32 },
        reloadEmpty: 2.6,
        reloadPart: 1.9,
        ideal: [9, 30],
        max: 90,
        burstFar: 22,
    },
    wildcat: {
        slot: 'primary',
        kind: 'gun',
        fire: 'bullet',
        mag: 30,
        res: 120,
        interval: 0.06,
        auto: true,
        reloadEmpty: 2.0,
        reloadPart: 1.0,
        ideal: [2, 9],
        max: 38,
        burstFar: 12,
        rush: true,
    },
    sniper: {
        slot: 'primary',
        kind: 'gun',
        fire: 'bullet',
        mag: 5,
        res: 20,
        interval: 1.25,
        bolt: 0.45,
        reloadEmpty: 3.2,
        reloadPart: 2.6,
        ideal: [22, 90],
        max: 200,
        burstFar: 0,
        tr: [0.2, 0.32],
    },
    shotgun: {
        slot: 'primary',
        kind: 'gun',
        fire: 'bullet',
        mag: 4,
        res: 16,
        interval: 0.85,
        pellets: SHOTGUN_PELLET_COUNT,
        pelletSpread: SHOTGUN_SPREAD_ANGLE,
        reloadBase: 0.7,
        reloadPer: 0.55,
        ideal: [1, 3.5],
        max: 11,
        burstFar: 0,
        tr: [0.5, 0.55],
        rush: true,
    },
    crossbow: {
        slot: 'primary',
        kind: 'gun',
        fire: 'bullet',
        mag: 1,
        res: 20,
        interval: 0.25,
        reloadEmpty: 1.05,
        reloadPart: 1.05,
        ideal: [10, 60],
        max: 140,
        burstFar: 0,
        tr: [0.22, 0.32],
    },
    rpg: {
        slot: 'primary',
        kind: 'gun',
        fire: 'proj',
        pk: 'rpg',
        mag: 1,
        res: 4,
        interval: 0.3,
        reloadEmpty: 3.5,
        reloadPart: 3.5,
        ideal: [9, 45],
        max: 100,
        aimLow: true,
        speed: RPG7_CONFIG.rocketSpeed,
        grav: 0,
        tr: [0.9, 0.9],
    },
    launcher: {
        slot: 'primary',
        kind: 'gun',
        fire: 'proj',
        pk: 'launcher',
        mag: 6,
        res: 12,
        interval: 0.6,
        reloadEmpty: 5.0,
        reloadPart: 5.0,
        ideal: [8, 30],
        max: 70,
        aimLow: true,
        speed: GL.shellSpeed,
        grav: GL.shellGravityScale,
        tr: [0.8, 0.8],
    },
    erifle: {
        slot: 'primary',
        kind: 'gun',
        fire: 'beam',
        mag: Infinity,
        res: 0,
        interval: 0.3,
        auto: true,
        ideal: [8, 45],
        max: 120,
        burstFar: 24,
        tr: [0.3, 0.34],
    },

    glock: {
        slot: 'secondary',
        kind: 'gun',
        fire: 'bullet',
        mag: 17,
        res: 68,
        interval: 0.17,
        reloadEmpty: 1.6,
        reloadPart: 1.3,
        ideal: [4, 14],
        max: 50,
        burstFar: 99,
    },
    revolver: {
        slot: 'secondary',
        kind: 'gun',
        fire: 'bullet',
        mag: 6,
        res: 36,
        interval: 0.4,
        reloadEmpty: 1.16,
        reloadPart: 1.8,
        ideal: [4, 18],
        max: 55,
        burstFar: 99,
    },
    uzi: {
        slot: 'secondary',
        kind: 'gun',
        fire: 'bullet',
        mag: 27,
        res: 108,
        interval: 0.0667,
        auto: true,
        reloadEmpty: 1.5,
        reloadPart: 1.5,
        ideal: [2, 9],
        max: 30,
        burstFar: 12,
        rush: true,
    },
    epistol: {
        slot: 'secondary',
        kind: 'gun',
        fire: 'beam',
        mag: Infinity,
        res: 0,
        interval: 0.04,
        auto: true,
        ideal: [3, 15],
        max: 60,
        burstFar: 14,
        tr: [0.28, 0.36],
        stateFlag: true,
    },
    dagger: {
        slot: 'secondary',
        kind: 'gun',
        fire: 'bullet',
        mag: 2,
        res: 60,
        interval: 0.13,
        burst: { n: 2, delay: 0.7 },
        reloadEmpty: 1.13,
        reloadPart: 1.13,
        ideal: [4, 18],
        max: 45,
        burstFar: 99,
        arms: true,
    },
    exogun: {
        slot: 'secondary',
        kind: 'gun',
        fire: 'proj',
        pk: 'exogun',
        mag: EXO.magSize,
        res: EXO.reserve,
        interval: EXO.fireInterval,
        reloadEmpty: EXO.reloadSec,
        reloadPart: EXO.reloadSec,
        ideal: [5, 22],
        max: 60,
        speed: EXO.speed,
        grav: 0,
        tr: [0.7, 0.7],
    },

    fist: {
        slot: 'melee',
        kind: 'melee',
        reach: FIST_CONFIG.range,
        cd: FIST_CONFIG.cooldown,
        dmg: FIST_CONFIG.damageBody,
        hitDelay: 0.12,
        stages: FIST_CONFIG.stages,
        ideal: [0, 1.6],
    },
    knife: {
        slot: 'melee',
        kind: 'melee',
        reach: KNIFE_CONFIG.range,
        cd: KNIFE_CONFIG.cooldown,
        dmg: KNIFE_CONFIG.damageBody,
        dmgHead: KNIFE_CONFIG.damageHead,
        hitDelay: KNIFE_CONFIG.hitTime,
        stages: 1,
        ideal: [0, 1.7],
    },
    sickle: {
        slot: 'melee',
        kind: 'melee',
        reach: SICKLE_CONFIG.range,
        cd: SICKLE_CONFIG.cooldown,
        dmg: SICKLE_CONFIG.damageBody,
        hitDelay: SICKLE_CONFIG.hitTime,
        stages: 3,
        ideal: [0, 2.3],
    },
    katana: {
        slot: 'melee',
        kind: 'melee',
        reach: KATANA_CONFIG.range,
        cd: KATANA_CONFIG.cooldown,
        dmg: KATANA_CONFIG.damageBody,
        hitDelay: KATANA_CONFIG.hitTime,
        stages: KATANA_CONFIG.stages,
        ideal: [0, 2.5],
    },
    trowel: {
        slot: 'melee',
        kind: 'melee',
        reach: 2.3,
        cd: TROWEL.cooldown,
        dmg: TROWEL.damage,
        hitDelay: 0.25,
        stages: 3,
        ideal: [0, 1.9],
    },
    chainsaw: {
        slot: 'melee',
        kind: 'melee',
        reach: 2.2,
        cd: CHAINSAW.cooldown,
        dmg: CHAINSAW.damage,
        hitDelay: 0.22,
        stages: 2,
        ideal: [0, 1.8],
    },
    lance: {
        slot: 'melee',
        kind: 'melee',
        reach: LANCE.thrustRange,
        cd: LANCE.thrustDur * LANCE.thrustCount + LANCE.recover,
        dmg: 15,
        hits: LANCE.thrustCount,
        hitGap: LANCE.thrustDur,
        hitDelay: LANCE.thrustDur * 0.5,
        stages: 1,
        ideal: [0, 2.0],
        lance: true,
    },

    grenade: { slot: 'utility', kind: 'throw', count: 2, regen: 25, speed: GRENADE.throwSpeed + 2, fuse: GRENADE.fuse },
    molotov: { slot: 'utility', kind: 'throw', count: 2, regen: 20, speed: MOLOTOV.throwSpeed + 1.5, fuse: 0 },
    smoke: { slot: 'utility', kind: 'throw', count: 2, regen: 20, speed: SMOKE.throwSpeed + 1.5, fuse: 0 },
    flash: { slot: 'utility', kind: 'throw', count: 2, regen: 20, speed: FLASH.throwSpeed + 1.5, fuse: FLASH.fuse },
    medkit: { slot: 'utility', kind: 'heal', count: 1, regen: 0 },
};
for (const k in BOT_ARMORY) {
    const P = BOT_ARMORY[k];
    P.key = k;
    P.dmgKey = P.dmgKey || k;
    P.spreadKey = P.spreadKey || k;
    P.draw = (EQUIP_DRAW_DURATION_BY_ITEM[k] || 0.5) * 0.9;
    if (P.kind === 'gun') {
        P.tr = P.tr || [0.26, 0.34];
        P.max = P.max || 60;
    }
}

BOT_ARMORY.dagger.bulletKey = 'dagger';
BOT_ARMORY.candycane = Object.assign({}, BOT_ARMORY.sickle, { slot: 'gift' }); // 当たりの確認用(ボットは選ばない)

function botArmoryOf(slot) {
    return Object.keys(BOT_ARMORY).filter((k) => BOT_ARMORY[k].slot === slot);
}

const BOT_NAMES = [
    '紅茶の虎109',
    'anonymous2',
    'hypergamers197',
    '名無しさん',
    'ななしのごんべえ',
    'ゲーマー1999',
    'xX_Slayer_Xx',
    'kuroneko_77',
    'ねこまる2号',
    'ガチ勢田中',
    'アキバ系男子',
    'たこやき太郎',
    'ぼっち戦士',
    'ゆとり世代の闇',
    'mixi日記',
    'ニコ厨1号',
    '2chねらー',
    'ROMる専',
    'うp主',
    'caps_lock_ON',
    'ミクミクP',
    'ポテチ命',
    'Mr.Nobody',
    'user_0001',
    'guest_5564',
    'NoName',
    'darkness666',
    'ハイパー君',
    'プロゲーマー志望',
    'チート使ってない',
    '俺TUEEE',
    '初心者です',
    'もう帰りたい',
    '寝不足の猫',
    '深夜2時の男',
    '午後ティー',
    'コタツムリ',
    '餅つき大会',
    'おにぎり王子',
    'カップ麺3分',
    '味噌汁党',
    '納豆ご飯',
    '焼きそばパン',
    'メロンパン号',
    'からあげ君',
    'サバ缶',
    'うまい棒',
    'ぬるぽ',
    'ガッ',
    'ﾁｰﾀｰ',
    'やりますねぇ',
    'ンゴンゴ',
    '草生える',
    '大草原不可避',
    'きたこれ',
    'orz',
    'm9(^Д^)',
    'ｗｗｗ',
    'だが断る',
    'ゆっくりしていってね',
    'ぽんぽこ',
    'ポポポポーン',
    'ほげほげ',
    'ふぁっ！？',
    'はいよろこんで',
    'ちくわ大明神',
    'ダンボール戦士',
    '鳥取砂丘',
    'ムギ畑',
    'ぼくのかんがえた',
    'ﾏｼﾞﾚｽ',
    'ワイ',
    'ぴえん',
    'おこ',
    'きぼんぬ',
    'ウェーイ',
    'テンプレ',
    'HELLO_WORLD',
    'wktk',
    '2ゲット',
    'ぷよぷよ',
    'マジカルバナナ',
    'ゴミ箱の主',
    '圧倒的感謝',
    '神回避',
    'これはひどい',
    '解せぬ',
    '全米が泣いた',
    'どうしてこうなった',
    'ファミコン世代',
    'ドット絵職人',
    '8bit_hero',
    'レトロゲー',
    'ブラウン管',
    'ガラケー愛',
    'ポケベル',
    'FLASH職人',
    'ホムペ管理人',
    'プロフ帳',
    'キリ番ゲッター',
    'ネトゲ廃人',
    'ログボ勢',
    '無課金兵',
    '微課金',
    '廃課金',
    '初見殺し',
    'ワンパン',
    '芋砂',
    'キャンパー',
    'リスキル',
    'エイムおばけ',
    '野良',
    'サブ垢',
    'ひよこ豆',
    'ねぎま串',
    'ぬこ様',
    'ハム太郎2',
    'しろくまカフェ',
    'ラムネ瓶',
    '夏休み最終日',
    '日曜夜のサザエ',
    '3分間の勇者',
    'ブルースクリーン',
    '再起動中',
    '404NotFound',
    '通信エラー',
    'ラグい人',
    '回線落ち',
    'ping999',
    'wifi弱者',
    'Lv1の村人',
    '通りすがり',
    '一般通過',
    'ただの暇人',
    'ワンチャンあり',
    '当たって砕けろ',
    '砕けて当たれ',
    '腹筋崩壊',
    'もやしっこ',
    '茶柱立った',
    '雨男',
    '晴れ女',
    '夜更かしの王',
    '朝活失敗',
    '二度寝の達人',
    'ポチ太郎',
    'ｼﾞｮﾆ男',
    'tanuki_kun',
    'kitsune_99',
    'ゴリラの涙',
    'カピバラ温泉',
    'ペンギン便',
    'ハリネズミ',
    'ぬいぐるみ軍',
    'ひみつ基地',
    'ゲーセン帰り',
    '駄菓子屋の主',
    'ラジオ体操',
    'ハイスコア狙い',
    '連コインNG',
    '天下一ゲーマー',
    '伝説の勇者2',
    '魔王の弟',
    'スライム使い',
    'ドット勇者',
    'ステータスMAX',
    '経験値泥棒',
    'クリア後の男',
    '裏ボス',
    '隠しコマンド',
    '上上下下左右',
    'ゲームオーバー',
    'コンティニュー',
    'ポーズ中',
    'セーブ忘れ',
];

const BOT_NAME_BASES = [
    '紅茶の虎',
    'anonymous',
    'hypergamers',
    'kuroneko',
    '名無し',
    'ゲーマー',
    'ninja',
    'xX_dark',
    'tora',
    'ぬこ',
    'user',
    'guest',
    'ﾆｺ厨',
    'sniper',
    'noob',
    'pro_',
    'ハイパー',
    'ガチ勢',
    'うさぎ',
    'neko',
    'player',
    'cat_',
    'tanuki',
];
function botRandomName() {
    if (Math.random() < 0.3) {
        const base = BOT_NAME_BASES[Math.floor(Math.random() * BOT_NAME_BASES.length)];
        const n = Math.random() < 0.5 ? 1 + Math.floor(Math.random() * 9) : 10 + Math.floor(Math.random() * 990);
        return (base + n).slice(0, 16);
    }
    return BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
}
const BOT_MEMORY_KEY = 'breakline_bot_memory_v1';
const BOT_MEMORY_KEEP_MATCHES = 2;

function botDbSplit(path) {
    return String(path || '')
        .split('/')
        .filter(Boolean);
}

function botDbClone(v) {
    return v === null || v === undefined ? null : JSON.parse(JSON.stringify(v));
}

function botDbPrefix(a, b) {
    if (a.length > b.length) return false;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
}

function botDbSame(a, b) {
    return a.length === b.length && botDbPrefix(a, b);
}

class BotSnap {
    constructor(db, parts, v) {
        this._db = db;
        this._parts = parts;
        this._v = v === undefined ? null : v;
        this.key = parts.length ? parts[parts.length - 1] : null;
        this.ref = new BotLocalRef(db, parts);
    }
    val() {
        return botDbClone(this._v);
    }
    exists() {
        return this._v !== null;
    }
    child(k) {
        const p = this._parts.concat(botDbSplit(k));
        return new BotSnap(this._db, p, botDbClone(this._db.get(p)));
    }
    hasChild(k) {
        return !!(this._v && typeof this._v === 'object' && k in this._v);
    }
    numChildren() {
        return this._v && typeof this._v === 'object' ? Object.keys(this._v).length : 0;
    }
    forEach(fn) {
        if (!this._v || typeof this._v !== 'object') return false;
        for (const k of Object.keys(this._v).sort())
            if (fn(new BotSnap(this._db, this._parts.concat([k]), this._v[k])) === true) return true;
        return false;
    }
}

class BotLocalRef {
    constructor(db, parts) {
        this.db = db;
        this.parts = parts;
        this.key = parts.length ? parts[parts.length - 1] : null;
        this._limit = 0;
    }
    child(p) {
        return new BotLocalRef(this.db, this.parts.concat(botDbSplit(p)));
    }
    get parent() {
        return this.parts.length ? new BotLocalRef(this.db, this.parts.slice(0, -1)) : null;
    }
    set(v) {
        this.db.write(this.parts, v);
        return Promise.resolve();
    }
    update(obj) {
        if (obj) for (const k in obj) this.db.write(this.parts.concat(botDbSplit(k)), obj[k]);
        return Promise.resolve();
    }
    remove() {
        this.db.write(this.parts, null);
        return Promise.resolve();
    }
    push(v) {
        const r = this.child(this.db.pushKey());
        if (v !== undefined) r.set(v);
        return r;
    }
    once(type, cb) {
        return new Promise((res) =>
            setTimeout(() => {
                const s = new BotSnap(this.db, this.parts, botDbClone(this.db.get(this.parts)));
                if (cb) this.db.call(cb, s);
                res(s);
            }, 0)
        );
    }
    on(type, cb) {
        const l = { parts: this.parts, type, cb, limit: this._limit, pending: true };
        this.db.ls.push(l);
        Promise.resolve().then(() => {
            if (this.db.ls.indexOf(l) < 0) return;
            l.pending = false;
            this.db.initial(l);
        });
        return cb;
    }
    off(type, cb) {
        this.db.ls = this.db.ls.filter(
            (l) => !(botDbSame(l.parts, this.parts) && (!type || l.type === type) && (!cb || l.cb === cb))
        );
    }
    transaction(fn) {
        const cur = botDbClone(this.db.get(this.parts));
        const res = fn(cur);
        if (res !== undefined && !(res === null && cur === null)) this.db.write(this.parts, res);
        return Promise.resolve({ committed: res !== undefined });
    }
    onDisconnect() {
        const ok = () => Promise.resolve();
        return { remove: ok, set: ok, update: ok, cancel: ok };
    }
    limitToLast(n) {
        const q = new BotLocalRef(this.db, this.parts);
        q._limit = n;
        return q;
    }
}

class BotLocalDb {
    constructor() {
        this.root = {};
        this.ls = [];
        this.pushN = 0;
        this.isBotLocalDb = true;
        this.wrap = null;
    }

    call(cb, snap) {
        if (this.wrap) this.wrap(() => cb(snap));
        else cb(snap);
    }
    ref(path) {
        return new BotLocalRef(this, botDbSplit(path));
    }
    pushKey() {
        return '-' + Date.now().toString(36).padStart(9, '0') + (this.pushN++).toString(36).padStart(5, '0');
    }
    get(parts) {
        let o = this.root;
        for (const p of parts) {
            if (o === null || typeof o !== 'object' || !(p in o)) return null;
            o = o[p];
        }
        return o === undefined ? null : o;
    }
    write(parts, val) {
        const aff = this.ls.filter((l) => !l.pending && (botDbPrefix(l.parts, parts) || botDbPrefix(parts, l.parts)));
        const before = aff.map((l) => botDbClone(this.get(l.parts)));
        const v = botDbClone(val);
        if (v === null) {
            if (!parts.length) this.root = {};
            else {
                const chain = [this.root];
                for (let i = 0; i < parts.length - 1; i++) {
                    const o = chain[i];
                    if (!o || typeof o !== 'object' || !(parts[i] in o)) {
                        chain.length = 0;
                        break;
                    }
                    chain.push(o[parts[i]]);
                }
                if (
                    chain.length === parts.length &&
                    chain[parts.length - 1] &&
                    typeof chain[parts.length - 1] === 'object'
                ) {
                    delete chain[parts.length - 1][parts[parts.length - 1]];
                    for (let d = parts.length - 1; d > 0; d--) {
                        const o = chain[d];
                        if (o && typeof o === 'object' && !Object.keys(o).length) delete chain[d - 1][parts[d - 1]];
                        else break;
                    }
                }
            }
        } else if (!parts.length) {
            this.root = typeof v === 'object' ? v : {};
        } else {
            let o = this.root;
            for (let i = 0; i < parts.length - 1; i++) {
                if (!o[parts[i]] || typeof o[parts[i]] !== 'object') o[parts[i]] = {};
                o = o[parts[i]];
            }
            o[parts[parts.length - 1]] = v;
        }
        aff.forEach((l, i) => {
            if (this.ls.indexOf(l) >= 0) this.notify(l, before[i], this.get(l.parts));
        });
    }
    initial(l) {
        const v = this.get(l.parts);
        if (l.type === 'value') {
            this.call(l.cb, new BotSnap(this, l.parts, botDbClone(v)));
            return;
        }
        if (l.type !== 'child_added' || !v || typeof v !== 'object') return;
        let keys = Object.keys(v).sort();
        if (l.limit) keys = keys.slice(-l.limit);
        for (const k of keys) {
            if (this.ls.indexOf(l) < 0) return;
            const cv = this.get(l.parts.concat([k]));
            if (cv !== null) this.call(l.cb, new BotSnap(this, l.parts.concat([k]), botDbClone(cv)));
        }
    }
    notify(l, oldV, newV) {
        if (l.type === 'value') {
            if (JSON.stringify(oldV) !== JSON.stringify(newV))
                this.call(l.cb, new BotSnap(this, l.parts, botDbClone(newV)));
            return;
        }
        const o = oldV && typeof oldV === 'object' ? oldV : {},
            n = newV && typeof newV === 'object' ? newV : {};
        if (l.type === 'child_added') {
            for (const k of Object.keys(n).sort())
                if (!(k in o) && this.ls.indexOf(l) >= 0)
                    this.call(l.cb, new BotSnap(this, l.parts.concat([k]), botDbClone(n[k])));
        } else if (l.type === 'child_changed') {
            for (const k of Object.keys(n))
                if (k in o && JSON.stringify(o[k]) !== JSON.stringify(n[k]) && this.ls.indexOf(l) >= 0)
                    this.call(l.cb, new BotSnap(this, l.parts.concat([k]), botDbClone(n[k])));
        } else if (l.type === 'child_removed') {
            for (const k of Object.keys(o))
                if (!(k in n) && this.ls.indexOf(l) >= 0) this.call(l.cb, new BotSnap(this, l.parts.concat([k]), o[k]));
        }
    }
}
