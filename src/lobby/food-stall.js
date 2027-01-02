const SMOKE_ROOM = { x0: -22.4, x1: -16.9, z1: 13.0 };
const foodDoor = { pivot: null, collider: null, angle: 0, target: 0, hold: 0, dir: 1, x: 0, z: 0, w: 1.2, h: 2.3 };
const FOOD_ROOM = { x0: -16.7, wx0: -22.4, zw: 13.2, z1: 19.0 };

const FOOD_MENU_PATH = 'rooms/_global/foodMenu';
const FOOD_MENU_FIXED = { n: 'うどん・そば', p: 350 };
const FOOD_MENU_PICK = [
    ['tei', 2],
    ['don', 1],
    ['cur', 1],
    ['yos', 1],
    ['men', 1],
    ['sid', 1],
    ['des', 1],
];
const FOOD_MENU_POOL = [
    ['t01', 'tei', '唐揚げ定食', 500],
    ['t02', 'tei', '焼き魚定食', 500],
    ['t03', 'tei', '生姜焼き定食', 550],
    ['t04', 'tei', 'サバ味噌煮定食', 550],
    ['t05', 'tei', 'ハンバーグ定食', 600],
    ['t06', 'tei', 'とんかつ定食', 600],
    ['t07', 'tei', 'チキン南蛮定食', 580],
    ['t08', 'tei', '肉豆腐定食', 520],
    ['t09', 'tei', '麻婆豆腐定食', 500],
    ['t10', 'tei', '刺身定食', 700],
    ['t11', 'tei', '鮭の塩焼き定食', 550],
    ['t12', 'tei', 'メンチカツ定食', 580],
    ['t13', 'tei', '野菜炒め定食', 480],
    ['t14', 'tei', '天ぷら定食', 650],
    ['d01', 'don', '親子丼', 450],
    ['d02', 'don', 'カツ丼', 550],
    ['d03', 'don', '牛丼', 450],
    ['d04', 'don', '天丼', 600],
    ['d05', 'don', '海鮮丼', 700],
    ['d06', 'don', '中華丼', 480],
    ['d07', 'don', '豚キムチ丼', 480],
    ['d08', 'don', 'そぼろ丼', 430],
    ['d09', 'don', '麻婆丼', 450],
    ['d10', 'don', 'ネギトロ丼', 600],
    ['c01', 'cur', 'カレーライス', 400],
    ['c02', 'cur', 'カツカレー', 550],
    ['c03', 'cur', 'ほうれん草カレー', 480],
    ['c04', 'cur', 'キーマカレー', 480],
    ['c05', 'cur', 'チキンカレー', 480],
    ['c06', 'cur', 'シーフードカレー', 550],
    ['c07', 'cur', '野菜カレー', 450],
    ['c08', 'cur', 'エビフライカレー', 600],
    ['y01', 'yos', 'オムライス', 500],
    ['y02', 'yos', 'ハヤシライス', 500],
    ['y03', 'yos', 'ナポリタン', 450],
    ['y04', 'yos', 'ミートソースパスタ', 480],
    ['y05', 'yos', 'カルボナーラ', 520],
    ['y06', 'yos', 'エビフライ定食', 650],
    ['y07', 'yos', 'クリームシチュー', 450],
    ['y08', 'yos', 'グラタン', 500],
    ['y09', 'yos', 'ドリア', 480],
    ['y10', 'yos', 'ハンバーグプレート', 600],
    ['m01', 'men', '醤油ラーメン', 450],
    ['m02', 'men', '味噌ラーメン', 500],
    ['m03', 'men', '塩ラーメン', 450],
    ['m04', 'men', '担々麺', 550],
    ['m05', 'men', '焼きそば', 400],
    ['m06', 'men', '冷やし中華', 480],
    ['m07', 'men', 'ちゃんぽん', 520],
    ['m08', 'men', 'つけ麺', 580],
    ['s01', 'sid', 'ポテトサラダ', 120],
    ['s02', 'sid', '冷奴', 100],
    ['s03', 'sid', 'ひじきの煮物', 120],
    ['s04', 'sid', 'きんぴらごぼう', 120],
    ['s05', 'sid', 'ほうれん草のおひたし', 110],
    ['s06', 'sid', '切り干し大根', 110],
    ['s07', 'sid', '唐揚げ(3個)', 200],
    ['s08', 'sid', 'コロッケ', 150],
    ['s09', 'sid', '味噌汁', 80],
    ['s10', 'sid', '豚汁', 150],
    ['s11', 'sid', '茶碗蒸し', 160],
    ['s12', 'sid', 'サラダ', 130],
    ['e01', 'des', 'プリン', 150],
    ['e02', 'des', '杏仁豆腐', 160],
    ['e03', 'des', 'ヨーグルト', 120],
    ['e04', 'des', 'みかんゼリー', 130],
    ['e05', 'des', 'チョコケーキ', 220],
    ['e06', 'des', 'アイスクリーム', 140],
    ['e07', 'des', 'わらび餅', 180],
    ['e08', 'des', 'フルーツポンチ', 170],
];
const FOOD_MENU_BY_ID = {};
for (const e of FOOD_MENU_POOL) FOOD_MENU_BY_ID[e[0]] = { id: e[0], cat: e[1], n: e[2], p: e[3] };
const foodMenu = {
    canvas: null,
    tex: null,
    db: null,
    ref: null,
    offRef: null,
    onVal: null,
    onOff: null,
    offset: 0,
    offsetKnown: false,
    remote: null,
    loaded: false,
    denied: false,
    writing: false,
    dirty: true,
    lastDraw: 0,
    lastCheck: 0,
    drawnKey: '',
};

function foodMenuDateKey() {
    return new Date(Date.now() + foodMenu.offset + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

function foodMenuSeededRnd(key) {
    let h = 2166136261;
    for (let k = 0; k < key.length; k++) {
        h ^= key.charCodeAt(k);
        h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function foodMenuGenerate(rnd) {
    const ids = [];
    for (const [cat, n] of FOOD_MENU_PICK) {
        const pool = FOOD_MENU_POOL.filter((e) => e[1] === cat);
        for (let k = 0; k < n && pool.length; k++) ids.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0][0]);
    }
    return ids;
}

function foodMenuParse(v) {
    if (!v || typeof v.d !== 'string' || !Array.isArray(v.i)) return null;
    const ids = v.i.filter((x) => typeof x === 'string' && FOOD_MENU_BY_ID[x]).slice(0, 12);
    return ids.length ? { d: v.d, ids: ids } : null;
}

function foodMenuView() {
    const today = foodMenuDateKey();
    if (foodMenu.db && foodMenu.ref && !foodMenu.denied) {
        if (foodMenu.remote && foodMenu.remote.d >= today)
            return { d: foodMenu.remote.d, ids: foodMenu.remote.ids, src: 'online' };
        return { d: today, ids: null, src: 'loading' };
    }
    return { d: today, ids: foodMenuGenerate(foodMenuSeededRnd(today)), src: 'local' };
}

function foodMenuDraw() {
    const cv = foodMenu.canvas;
    if (!cv) return;
    const ctx = cv.getContext('2d'),
        w = cv.width,
        h = cv.height,
        v = foodMenuView();
    ctx.fillStyle = '#1d2b22';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8b6a3e';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('本日のメニュー', 50, 100);
    const ymd = v.d.split('-').map(Number);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f2e6c8';
    ctx.font = '38px sans-serif';
    ctx.fillText(
        ymd[1] +
            '/' +
            ymd[2] +
            '(' +
            '日月火水木金土'[new Date(Date.UTC(ymd[0], ymd[1] - 1, ymd[2])).getUTCDay()] +
            ')',
        w - 50,
        96
    );
    ctx.strokeStyle = 'rgba(242,230,200,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 128);
    ctx.lineTo(w - 40, 128);
    ctx.stroke();
    if (v.ids) {
        const items = v.ids.map((id) => FOOD_MENU_BY_ID[id]).filter(Boolean),
            rows = Math.ceil(items.length / 2),
            colW = w / 2 - 70;
        ctx.font = '38px sans-serif';
        items.forEach((it, k) => {
            const col = k < rows ? 0 : 1,
                row = col === 0 ? k : k - rows,
                x = col === 0 ? 50 : w / 2 + 20,
                y = 192 + row * 66;
            ctx.textAlign = 'left';
            ctx.fillStyle = '#fff';
            ctx.fillText(it.n, x, y);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#f2d15c';
            ctx.fillText('¥' + it.p, x + colW, y);
        });
    } else {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#c9d6cf';
        ctx.font = '44px sans-serif';
        ctx.fillText('メニューを読み込み中…', w / 2, 300);
    }

    ctx.fillStyle = 'rgba(242,209,92,0.16)';
    ctx.fillRect(36, 452, w - 72, 96);
    ctx.strokeStyle = 'rgba(242,209,92,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 452, w - 72, 96);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText(FOOD_MENU_FIXED.n, 64, 515);
    ctx.fillStyle = '#9fd0ff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('毎日あるよ', 340, 513);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f2d15c';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('¥' + FOOD_MENU_FIXED.p, w - 64, 515);
    if (foodMenu.tex) foodMenu.tex.needsUpdate = true;
    foodMenu.dirty = false;
    foodMenu.lastDraw = performance.now();
    foodMenu.drawnKey = v.d;
}

function foodMenuTeardown() {
    try {
        if (foodMenu.ref && foodMenu.onVal) foodMenu.ref.off('value', foodMenu.onVal);
    } catch (e) {}
    try {
        if (foodMenu.offRef && foodMenu.onOff) foodMenu.offRef.off('value', foodMenu.onOff);
    } catch (e) {}
    foodMenu.ref = foodMenu.offRef = foodMenu.onVal = foodMenu.onOff = null;
    foodMenu.remote = null;
    foodMenu.loaded = false;
    foodMenu.denied = false;
    foodMenu.writing = false;
    foodMenu.fails = 0;
    foodMenu.retryAt = 0;
    foodMenu.offsetKnown = false;
    foodMenu.offset = 0;
    foodMenu.dirty = true;
}

function foodMenuEnsureToday() {
    if (!foodMenu.ref || !foodMenu.offsetKnown || foodMenu.writing || foodMenu.denied) return;
    const today = foodMenuDateKey();
    if (foodMenu.remote && foodMenu.remote.d >= today) return;
    foodMenu.writing = true;
    const ids = foodMenuGenerate(Math.random);
    try {
        foodMenu.ref.transaction(
            (cur) => {
                if (cur && typeof cur.d === 'string' && cur.d >= today && foodMenuParse(cur)) return;
                return { d: today, i: ids, ts: firebase.database.ServerValue.TIMESTAMP };
            },
            (err) => {
                foodMenu.writing = false;
                if (err) {
                    foodMenu.denied = true;
                    foodMenu.dirty = true;
                }
            },
            false
        );
    } catch (e) {
        foodMenu.writing = false;
        foodMenu.denied = true;
        foodMenu.dirty = true;
    }
}

function foodMenuSync() {
    let db = null;
    try {
        db = !fullyOffline && fbDb && !fbDb.isBotLocalDb && fbAuthUid && !fsv.moving ? fbDatabase() : null;
    } catch (e) {
        db = null;
    }
    if (db !== foodMenu.db) {
        foodMenuTeardown();
        foodMenu.db = db;
        if (db) {
            foodMenu.offRef = db.ref('.info/serverTimeOffset');
            foodMenu.onOff = (snap) => {
                const o = Number(snap.val());
                foodMenu.offset = isFinite(o) ? o : 0;
                foodMenu.offsetKnown = true;
                foodMenu.dirty = true;
                foodMenuEnsureToday();
            };
            foodMenu.offRef.on('value', foodMenu.onOff);
        }
    }
    if (db && !foodMenu.ref && performance.now() >= (foodMenu.retryAt || 0)) {
        const p = player.position;
        if (p.x < BREAK.xIn + 5 && Math.abs(p.z - BREAK.doorZ) < 14) {
            foodMenu.ref = db.ref(FOOD_MENU_PATH);
            foodMenu.onVal = (snap) => {
                foodMenu.remote = foodMenuParse(snap.val());
                foodMenu.loaded = true;
                foodMenu.denied = false;
                foodMenu.fails = 0;
                foodMenu.dirty = true;
                foodMenuEnsureToday();
            };
            foodMenu.ref.on('value', foodMenu.onVal, () => {
                if (foodMenu.db !== db) return;
                foodMenu.ref = null;
                rlNext(foodMenu);
                foodMenu.denied = !foodMenu.remote;
                foodMenu.loaded = true;
                foodMenu.dirty = true;
                rlFresh(rlUser(fsv.cur));
            });
            foodMenu.dirty = true;
        }
    }
}

function updateFoodMenu() {
    foodMenuSync();
    const now = performance.now();
    if (now - foodMenu.lastCheck > 30000) {
        foodMenu.lastCheck = now;
        if (foodMenuDateKey() !== foodMenu.drawnKey) foodMenu.dirty = true;
        foodMenuEnsureToday();
    }
    if (foodMenu.dirty && now - foodMenu.lastDraw > 250) foodMenuDraw();
}

const _lobbyDoorActors = [];
function lobbyDoorActors() {
    const out = _lobbyDoorActors;
    out.length = 0;
    out.push({ x: player.position.x, z: player.position.z, self: true });
    for (const rid in remotePlayers) {
        const e = remotePlayers[rid];
        if (!e || !e.mesh || e.isDown || e.remoteGameMode !== 'lobby') continue;
        out.push({ x: e.mesh.position.x, z: e.mesh.position.z, self: false });
    }
    return out;
}

var lobbyVendOpen = false;
const lobbyVend = { fx: 0, z: 0, built: false };
const lobbyBins = [];
const LOBBY_VEND_MENU = [
    { id: 'c1', name: 'WnDA ブラック', kind: 'can', body: 0x1a1a1a, band: 0xd8a31a, sips: 3 },
    { id: 'c2', name: 'WnDA カフェオレ', kind: 'can', body: 0x6b3a1c, band: 0xf2e6c8, sips: 3 },
    { id: 'c3', name: 'WnDA 微糖', kind: 'can', body: 0x2a2a30, band: 0xc8222a, sips: 3 },
    { id: 'c4', name: 'コーラ', kind: 'can', body: 0xb21e24, band: 0xf4f4ee, sips: 3 },
    { id: 'c5', name: 'レモンスカッシュ', kind: 'can', body: 0xf2d82a, band: 0xd23a2a, sips: 3 },
    { id: 'c6', name: 'メロンソーダ', kind: 'can', body: 0x1fae4a, band: 0x0e5a24, sips: 3 },
    { id: 'c7', name: 'エナジードリンク', kind: 'can', body: 0x2a2a30, band: 0x2af0a0, sips: 3 },
    { id: 'p1', name: '緑茶', kind: 'pet', body: 0xe9f3d2, band: 0x7fc34a, cap: 0xf4f4ee, sips: 4 },
    { id: 'p2', name: '麦茶', kind: 'pet', body: 0xf0c9a0, band: 0xd9772a, cap: 0xf4f4ee, sips: 4 },
    { id: 'p3', name: '天然水', kind: 'pet', body: 0xe4f2ff, band: 0x2a8fe0, cap: 0x2a8fe0, sips: 4, big: 1 },
    { id: 'p4', name: 'オレンジジュース', kind: 'pet', body: 0xf6d29a, band: 0xe8761a, cap: 0xe8761a, sips: 4 },
    { id: 'p5', name: 'スポーツドリンク', kind: 'pet', body: 0xd8e8f8, band: 0xf4f4ee, cap: 0x3a78d2, sips: 4, big: 1 },
    { id: 'g1', name: 'ラムネ', kind: 'glass', body: 0xbfeaff, band: 0xf4f4ee, cap: 0xc8ccd2, sips: 3 },
    { id: 'g2', name: 'コーヒー牛乳', kind: 'glass', body: 0xd9b27a, band: 0xf4f4ee, cap: 0xf4f4ee, sips: 3 },
    // お酒(1口ずつだけ。alc=1口で酔う量)
    { id: 'a1', name: '生ビール', kind: 'can', body: 0xf0c23a, band: 0xf8f6ec, sips: 4, alc: 0.12 },
    { id: 'a2', name: 'ハイボール', kind: 'can', body: 0xdfe6ea, band: 0xb8741a, sips: 4, alc: 0.16 },
    { id: 'a3', name: '日本酒', kind: 'glass', body: 0xe6f2f4, band: 0x2a4fa0, cap: 0xd8b24a, sips: 3, alc: 0.27 },
];
