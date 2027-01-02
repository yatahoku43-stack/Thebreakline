const breakClock = { tex: null, sec: -1 };
function breakClockDraw(ctx, w, h, now) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#2b2f36';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7f7f2';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222';
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6,
            r1 = w / 2 - 26,
            r2 = w / 2 - 16;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.sin(a) * r1, h / 2 - Math.cos(a) * r1);
        ctx.lineTo(w / 2 + Math.sin(a) * r2, h / 2 - Math.cos(a) * r2);
        ctx.stroke();
    }
    const sec = now.getSeconds(),
        min = now.getMinutes() + sec / 60,
        hour = (now.getHours() % 12) + min / 60;
    const hand = (ang, len, lw, col) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(w / 2, h / 2);
        ctx.lineTo(w / 2 + Math.sin(ang) * len, h / 2 - Math.cos(ang) * len);
        ctx.stroke();
    };
    hand((hour / 12) * Math.PI * 2, 46, 7, '#222');
    hand((min / 60) * Math.PI * 2, 70, 4, '#222');
    hand((sec / 60) * Math.PI * 2, 76, 2, '#d33');
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 6, 0, Math.PI * 2);
    ctx.fill();
}

function updateBreakClock() {
    if (!breakClock.tex) return;
    const now = new Date(),
        sec = now.getSeconds();
    if (sec === breakClock.sec) return;
    breakClock.sec = sec;
    breakClock.tex.leanFree();
    breakClock.tex.version++; // 次に映る時に、今の時刻で描き直される
}

var breakBoardOpen = false;
const BREAK_BOARD_PATH = 'rooms/_global/breakBoard';
const BREAK_BOARD_LIMIT = 100,
    BREAK_BOARD_TITLE_MAX = 30,
    BREAK_BOARD_TEXT_MAX = 300,
    BREAK_BOARD_COOLDOWN_MS = 15000;
const breakBoard = {
    x: 0,
    z: 0,
    canvas: null,
    tex: null,
    db: null,
    connRef: null,
    baseRef: null,
    postsRef: null,
    onConn: null,
    onPosts: null,
    connected: false,
    loaded: false,
    denied: false,
    posts: [],
    near: false,
    dirty: true,
    lastDraw: 0,
    ui: null,
    promptEl: null,
    lastPostAt: 0,
};

function breakBoardOnline() {
    try {
        return !!(breakBoard.db && breakBoard.connected && !fullyOffline);
    } catch (e) {
        return false;
    }
}

function breakBoardFmtDate(ts) {
    if (!ts) return '';
    const d = new Date(ts),
        z = (n) => (n < 10 ? '0' : '') + n;
    return (
        d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes())
    );
}

function breakBoardWrap(ctx, text, maxW, maxLines) {
    const lines = [];
    let cur = '';
    for (const ch of String(text)) {
        if (ch === '\n') {
            lines.push(cur);
            cur = '';
            if (lines.length >= maxLines) break;
            continue;
        }
        if (ctx.measureText(cur + ch).width > maxW) {
            lines.push(cur);
            cur = ch;
            if (lines.length >= maxLines) break;
        } else cur += ch;
    }
    if (lines.length < maxLines && cur) lines.push(cur);
    const used = lines.join('').length,
        total = String(text).replace(/\n/g, '').length;
    if (used < total && lines.length) {
        let last = lines[lines.length - 1];
        while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
        lines[lines.length - 1] = last + '…';
    }
    return lines.slice(0, maxLines);
}

function breakBoardDraw() {
    const cv = breakBoard.canvas;
    if (!cv) return;
    const ctx = cv.getContext('2d'),
        W = cv.width,
        H = cv.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#c9a26c';
    ctx.fillRect(22, 22, W - 44, H - 44);
    let sd = 7;
    const rnd = () => {
        sd = (sd * 16807) % 2147483647;
        return sd / 2147483647;
    };
    for (let i = 0; i < 260; i++) {
        ctx.fillStyle = rnd() < 0.5 ? 'rgba(120,84,44,0.22)' : 'rgba(235,205,160,0.22)';
        ctx.fillRect(30 + rnd() * (W - 60), 30 + rnd() * (H - 60), 3 + rnd() * 5, 2 + rnd() * 3);
    }
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#3b2a16';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('掲示板', 56, 84);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = 'rgba(59,42,22,0.7)';
    ctx.fillText('BULLETIN BOARD', 210, 82);
    const center = (msg, sub) => {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(59,42,22,0.75)';
        ctx.font = 'bold 54px sans-serif';
        ctx.fillText(msg, W / 2, H / 2 + 6);
        if (sub) {
            ctx.font = '26px sans-serif';
            ctx.fillText(sub, W / 2, H / 2 + 56);
        }
        ctx.textAlign = 'left';
    };
    if (!breakBoardOnline()) {
        center('オフライン', 'オンラインの時だけ見られます');
    } else if (breakBoard.denied) {
        center('つなぎ直しています', '自動でもう一度読み込みます');
    } else if (!breakBoard.loaded) {
        center('読み込み中…');
    } else if (breakBoard.posts.length === 0) {
        center('まだ書き込みがありません', 'Eキーで最初の書き込みをしてみよう');
    } else {
        const cols = 3,
            areaX = 44,
            areaY = 112,
            cw = (W - 88) / cols,
            ch = (H - areaY - 44) / 2;
        const colors = ['#fff6a8', '#ffc4d0', '#c4e8ff', '#d4f5c2', '#ffe0b8', '#e6d4ff'];
        for (let i = 0; i < Math.min(6, breakBoard.posts.length); i++) {
            const p = breakBoard.posts[i];
            const cx = areaX + (i % cols) * cw + cw / 2,
                cy = areaY + Math.floor(i / cols) * ch + ch / 2;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate((((i * 37) % 7) - 3) * 0.012);
            const nw = cw - 30,
                nh = ch - 26;
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(-nw / 2 + 5, -nh / 2 + 6, nw, nh);
            ctx.fillStyle = colors[i % colors.length];
            ctx.fillRect(-nw / 2, -nh / 2, nw, nh);
            ctx.fillStyle = '#d33';
            ctx.beginPath();
            ctx.arc(0, -nh / 2 + 14, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#222';
            ctx.font = 'bold 27px sans-serif';
            const tl = breakBoardWrap(ctx, p.t, nw - 28, 2);
            tl.forEach((ln, k) => ctx.fillText(ln, -nw / 2 + 14, -nh / 2 + 52 + k * 31));
            ctx.fillStyle = '#444';
            ctx.font = '20px sans-serif';
            const ml = breakBoardWrap(ctx, p.m, nw - 28, 3);
            ml.forEach((ln, k) => ctx.fillText(ln, -nw / 2 + 14, -nh / 2 + 52 + tl.length * 31 + 10 + k * 25));
            ctx.fillStyle = '#6a4a22';
            ctx.font = 'bold 19px sans-serif';
            let nm = '— ' + p.n;
            while (nm.length > 2 && ctx.measureText(nm).width > nw - 28) nm = nm.slice(0, -1);
            ctx.fillText(nm, -nw / 2 + 14, nh / 2 - 12);
            ctx.restore();
        }
    }
    if (breakBoard.tex) breakBoard.tex.needsUpdate = true;
    breakBoard.dirty = false;
    breakBoard.lastDraw = performance.now();
}

function breakBoardTeardown() {
    try {
        if (breakBoard.postsRef && breakBoard.onPosts) breakBoard.postsRef.off('value', breakBoard.onPosts);
    } catch (e) {}
    try {
        if (breakBoard.connRef && breakBoard.onConn) breakBoard.connRef.off('value', breakBoard.onConn);
    } catch (e) {}
    breakBoard.connRef = breakBoard.baseRef = breakBoard.postsRef = breakBoard.onConn = breakBoard.onPosts = null;
    breakBoard.connected = false;
    breakBoard.loaded = false;
    breakBoard.denied = false;
    breakBoard.posts = [];
    breakBoard.fails = 0;
    breakBoard.retryAt = 0;
    breakBoard.dirty = true;
    if (breakBoardOpen) breakBoardRenderList();
}

function breakBoardSubscribePosts() {
    const db = breakBoard.db;
    if (!db || breakBoard.postsRef) return;
    breakBoard.baseRef = db.ref(BREAK_BOARD_PATH);
    breakBoard.postsRef = breakBoard.baseRef.limitToLast(BREAK_BOARD_LIMIT);
    breakBoard.onPosts = (snap) => {
        const arr = [];
        snap.forEach((c) => {
            const v = c.val();
            if (v && typeof v.t === 'string' && typeof v.m === 'string') {
                arr.push({
                    k: c.key,
                    n: String(v.n || '名無し').slice(0, 20),
                    t: v.t.slice(0, 60),
                    m: v.m.slice(0, 400),
                    ts: Number(v.ts) || 0,
                });
            }
        });
        arr.reverse();
        breakBoard.posts = arr;
        breakBoard.loaded = true;
        breakBoard.denied = false;
        breakBoard.fails = 0;
        breakBoard.dirty = true;
        if (breakBoardOpen) breakBoardRenderList();
    };
    breakBoard.postsRef.on('value', breakBoard.onPosts, (e) => {
        console.warn('掲示板の読み取りが切られました。つなぎ直します', (e && e.code) || e);
        if (breakBoard.db !== db) return;
        breakBoard.postsRef = null;
        rlNext(breakBoard);
        breakBoard.denied = !breakBoard.loaded && breakBoard.fails >= 3;
        breakBoard.dirty = true; // 前に読めた分があれば、そのまま出しておく
        if (breakBoardOpen) breakBoardRenderList();
        rlFresh(rlUser(fsv.cur));
    });
}

function breakBoardSync() {
    let db = null;
    try {
        db = !fullyOffline && fbDb && !fbDb.isBotLocalDb && fbAuthUid && !fsv.moving ? fbDatabase() : null;
    } catch (e) {
        db = null;
    }
    if (db !== breakBoard.db) {
        breakBoardTeardown();
        breakBoard.db = db;
        if (db) {
            breakBoard.connRef = db.ref('.info/connected');
            breakBoard.onConn = (snap) => {
                breakBoard.connected = snap.val() === true;
                breakBoard.dirty = true;
                if (breakBoardOpen) breakBoardRenderList();
            };
            breakBoard.connRef.on('value', breakBoard.onConn);
        }
    }
    if (db && !breakBoard.postsRef && performance.now() >= (breakBoard.retryAt || 0)) {
        const p = player.position;
        if (p.x < BREAK.xIn + 5 && Math.abs(p.z - BREAK.doorZ) < 14) breakBoardSubscribePosts();
    }
}

function breakBoardEnsureCss() {
    if (document.getElementById('board-style')) return;
}

function breakBoardEnsureUi() {
    if (breakBoard.ui) return breakBoard.ui;
    breakBoardEnsureCss();
    const ov = document.createElement('div');
    ov.id = 'board-overlay';
    ov.innerHTML =
        '<div class="bb-panel"><div class="bb-head"><span>📌 休憩所の掲示板</span><button class="bb-x" type="button" aria-label="閉じる">×</button></div>' +
        '<div class="bb-list"></div>' +
        '<div class="bb-form"><div class="bb-who"></div>' +
        '<input class="bb-title" type="text" maxlength="' +
        BREAK_BOARD_TITLE_MAX +
        '" placeholder="タイトル(' +
        BREAK_BOARD_TITLE_MAX +
        '字まで)" autocomplete="off">' +
        '<textarea class="bb-text" rows="3" maxlength="' +
        BREAK_BOARD_TEXT_MAX +
        '" placeholder="本文(' +
        BREAK_BOARD_TEXT_MAX +
        '字まで)"></textarea>' +
        '<div class="bb-row"><span class="bb-status"></span><button class="bb-post-btn" type="button">書き込む</button></div></div></div>';
    document.body.appendChild(ov);
    const ui = {
        ov,
        list: ov.querySelector('.bb-list'),
        who: ov.querySelector('.bb-who'),
        title: ov.querySelector('.bb-title'),
        text: ov.querySelector('.bb-text'),
        status: ov.querySelector('.bb-status'),
        btn: ov.querySelector('.bb-post-btn'),
    };

    for (const ev of ['mousedown', 'mouseup', 'touchstart', 'touchend', 'pointerdown', 'pointerup', 'click', 'wheel'])
        ov.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    ov.addEventListener('click', (e) => {
        if (e.target === ov) breakBoardClose();
    });
    ov.querySelector('.bb-x').addEventListener('click', () => breakBoardClose());
    ui.btn.addEventListener('click', () => breakBoardSubmit());
    ui.text.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            breakBoardSubmit();
        }
    });
    breakBoard.ui = ui;
    return ui;
}

function breakBoardRenderList() {
    const ui = breakBoard.ui;
    if (!ui) return;
    ui.who.textContent = '名前: ' + (shownName() || '名無し') + '(プレイヤー名で投稿されます。投稿は消せません)';
    ui.list.textContent = '';
    const online = breakBoardOnline();
    ui.btn.disabled = !online;
    if (!online) {
        const d = document.createElement('div');
        d.className = 'bb-empty';
        d.textContent = 'オフラインのため、掲示板は表示できません';
        ui.list.appendChild(d);
        return;
    }
    if (breakBoard.denied) {
        const d = document.createElement('div');
        d.className = 'bb-empty';
        d.textContent = 'つなぎ直しています。このままお待ちください';
        ui.list.appendChild(d);
        return;
    }
    if (!breakBoard.loaded) {
        const d = document.createElement('div');
        d.className = 'bb-empty';
        d.textContent = '読み込み中…';
        ui.list.appendChild(d);
        return;
    }
    if (breakBoard.posts.length === 0) {
        const d = document.createElement('div');
        d.className = 'bb-empty';
        d.textContent = 'まだ書き込みがありません。最初の1件を書いてみよう';
        ui.list.appendChild(d);
        return;
    }
    for (const p of breakBoard.posts) {
        const box = document.createElement('div');
        box.className = 'bb-post';
        const t = document.createElement('div');
        t.className = 'bb-pt';
        t.textContent = p.t;
        const m = document.createElement('div');
        m.className = 'bb-pm';
        m.textContent = p.m;
        const n = document.createElement('div');
        n.className = 'bb-pn';
        n.textContent = p.n + '  ·  ' + breakBoardFmtDate(p.ts);
        box.append(t, m, n);
        let admin = false;
        try {
            admin = adminReal();
        } catch (e) {}
        if (admin) {
            const del = document.createElement('button');
            del.className = 'bb-del';
            del.type = 'button';
            del.textContent = '削除';
            del.addEventListener('click', () => {
                try {
                    breakBoard.baseRef
                        .child(p.k)
                        .remove()
                        .catch(() => {});
                } catch (e) {}
            });
            box.appendChild(del);
        }
        ui.list.appendChild(box);
    }
}

function breakBoardSubmit() {
    const ui = breakBoard.ui;
    if (!ui) return;
    const t = ui.title.value.trim().slice(0, BREAK_BOARD_TITLE_MAX),
        m = ui.text.value.trim().slice(0, BREAK_BOARD_TEXT_MAX);
    if (!breakBoardOnline() || !breakBoard.baseRef) {
        ui.status.textContent = 'オフラインのため書き込めません';
        return;
    }
    if (!t || !m) {
        ui.status.textContent = 'タイトルと本文を入力してください';
        return;
    }
    const wait = BREAK_BOARD_COOLDOWN_MS - (Date.now() - breakBoard.lastPostAt);
    if (wait > 0) {
        ui.status.textContent = '連続投稿はできません。あと' + Math.ceil(wait / 1000) + '秒';
        return;
    }
    const name = String(shownName() || '名無し').slice(0, PLAYER_NAME_MAX_LENGTH);
    ui.btn.disabled = true;
    ui.status.textContent = '書き込み中…';
    try {
        // lastAtも一緒に書かないとルールで弾かれる
        const key = breakBoard.baseRef.push().key;
        const upd = {};
        upd[BREAK_BOARD_PATH + '/' + key] = {
            n: name,
            t: sanitizeChatText(t),
            m: m.replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ''),
            ts: firebase.database.ServerValue.TIMESTAMP,
            f: localPlayerId,
            u: fbAuthUid,
        };
        upd['rl/board/' + fbAuthUid] = firebase.database.ServerValue.TIMESTAMP;
        fbDatabase()
            .ref()
            .update(upd)
            .then(
                () => {
                    ui.btn.disabled = !breakBoardOnline();
                    breakBoard.lastPostAt = Date.now();
                    ui.title.value = '';
                    ui.text.value = '';
                    ui.status.textContent = '書き込みました';
                },
                () => {
                    ui.btn.disabled = !breakBoardOnline();
                    ui.status.textContent = '書き込めませんでした(連続投稿の制限か、サーバーの許可が無い可能性)';
                }
            );
    } catch (e) {
        ui.btn.disabled = false;
        ui.status.textContent = '書き込めませんでした';
    }
}

function breakBoardOpenUi() {
    if (breakBoardOpen || gameMode !== 'lobby' || !breakBoardOnline()) return;
    const ui = breakBoardEnsureUi();
    breakBoardOpen = true;
    blExitLock();
    for (const k in keys) keys[k] = false;
    state.moveForward = 0;
    state.moveRight = 0;
    ui.status.textContent = '';
    breakBoardRenderList();
    ui.ov.classList.add('show');
    ui.list.scrollTop = 0;
}

function breakBoardClose() {
    if (!breakBoardOpen) return;
    breakBoardOpen = false;
    if (breakBoard.ui) {
        breakBoard.ui.ov.classList.remove('show');
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }
    for (const k in keys) keys[k] = false;
}

function breakBoardSetPrompt(show) {
    if (!breakBoard.promptEl) {
        if (!show) return;
        breakBoardEnsureCss();
        const pr = document.createElement('div');
        pr.id = 'board-prompt';
        pr.innerHTML = '<b>E</b> 掲示板を見る・書く';
        const fire = (e) => {
            e.preventDefault();
            e.stopPropagation();
            breakBoardOpenUi();
        };
        pr.addEventListener('click', fire);
        pr.addEventListener('touchend', fire, { passive: false });
        ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
            pr.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
        );
        document.body.appendChild(pr);
        breakBoard.promptEl = pr;
    }
    breakBoard.promptEl.style.display = show ? 'block' : 'none';
}

function updateBreakBoard(delta) {
    breakBoardSync();
    updateFoodMenu();
    const p = player.position;
    breakBoard.near =
        p.y < 1.0 && Math.abs(p.x - breakBoard.x) < 1.7 && p.z > breakBoard.z - 1.6 && p.z < breakBoard.z + 0.3;
    let show =
        breakBoard.near &&
        breakBoardOnline() &&
        !breakBoardOpen &&
        !lobbySeat.active &&
        !lobbyFindNearSeat() &&
        !isLoadoutScreenOpen();
    try {
        if (finUi && finUi.open) show = false;
    } catch (e) {}
    breakBoardSetPrompt(show);
    if (breakBoard.dirty && performance.now() - breakBoard.lastDraw > 250) breakBoardDraw();
}

setInterval(() => {
    if (gameMode !== 'lobby') {
        if (breakBoardOpen) breakBoardClose();
        if (breakBoard.promptEl) breakBoard.promptEl.style.display = 'none';
    }
}, 500);
window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && breakBoardOpen) {
        e.preventDefault();
        breakBoardClose();
        return;
    }
    if (e.code !== 'KeyE' || e.repeat || breakBoardOpen || gameMode !== 'lobby') return;
    if (isChatTyping() || isLoadoutScreenOpen() || lobbySeat.active || lobbyFindNearSeat()) return;
    try {
        if (finUi && finUi.open) return;
    } catch (err) {}
    if (!breakBoard.near || !breakBoardOnline()) return;
    e.preventDefault();
    breakBoardOpenUi();
});

const BREAK_DOOR_OPEN = (Math.PI / 2) * 0.95,
    BREAK_DOOR_SPEED = 4.2;

const lobbyNeonLights = { cyan: null, orange: null, base: 3, fade: 1 };
function updateLobbyNeonLeak(delta) {
    const n = lobbyNeonLights;
    if (!n.cyan || !n.orange) return;

    const px = player.position.x,
        pz = player.position.z;
    const inBreak = px < BREAK.xIn - 0.15 && px > BREAK.xBack && pz > BREAK.zMin && pz < BREAK.zMax;

    const inSmoke = px < SMOKE_ROOM.x1 && px > SMOKE_ROOM.x0 && pz >= BREAK.zMax && pz < SMOKE_ROOM.z1;
    const inFood =
        px < BREAK.xIn - 0.15 &&
        (px > FOOD_ROOM.x0 || (px > FOOD_ROOM.wx0 && pz >= FOOD_ROOM.zw)) &&
        pz >= BREAK.zMax &&
        pz < FOOD_ROOM.z1;
    const inRoom = inBreak || inSmoke || inFood;

    setLobbyBgmInRoom(
        (inBreak && Math.abs(breakDoor.angle) < 0.3) ||
            (inSmoke && Math.abs(smokeDoor.angle) < 0.3) ||
            (inFood && Math.abs(foodDoor.angle) < 0.3)
    );
    const target = inRoom ? 0 : 1;
    n.fade += Math.max(-delta * 6, Math.min(delta * 6, target - n.fade));
    n.cyan.intensity = n.base * n.fade;
    n.orange.intensity = n.base * n.fade;
}

function updateSmokeDoor(delta) {
    for (const f of smokeFans) f.rot.rotation.z -= f.speed * delta;
    updateNorthDoor(smokeDoor, delta);
    updateNorthDoor(foodDoor, delta);
}

function updateNorthDoor(d, delta) {
    if (!d.pivot) return;

    let pushing = false,
        inDoorway = false,
        dz = 0;
    for (const a of lobbyDoorActors()) {
        const adz = a.z - d.z;
        const inX = Math.abs(a.x - d.x) < d.w / 2 + 0.1;
        if (inX && Math.abs(adz) < 0.9 && (!pushing || a.self)) {
            pushing = true;
            dz = adz;
        }
        if (inX && Math.abs(adz) < 1.4) inDoorway = true;
    }
    if (pushing) {
        if (d.target === 0) {
            if (Math.abs(d.angle) < 0.05) d.dir = dz < 0 ? 1 : -1;
            d.target = d.dir * BREAK_DOOR_OPEN;
        }
        d.hold = 0.6;
    } else if (inDoorway && d.target !== 0) {
        d.hold = 0.6;
    } else if (d.hold > 0) {
        d.hold -= delta;
        if (d.hold <= 0) d.target = 0;
    }
    const step = BREAK_DOOR_SPEED * delta,
        diff = d.target - d.angle;
    d.angle += Math.max(-step, Math.min(step, diff));
    d.pivot.rotation.y = d.angle;
    d.collider.maxY = Math.abs(d.angle) < 0.5 ? d.h : 0;
}

function updateLobbyBreakDoor(delta) {
    const d = breakDoor;
    if (!d.pivot || gameMode !== 'lobby') return;
    updateLobbyNeonLeak(delta);
    updateBreakClock();
    try {
        updateBreakBoard(delta);
    } catch (e) {}
    try {
        updateSmokeDoor(delta);
    } catch (e) {}

    let pushing = false,
        inDoorway = false,
        dx = 0;
    for (const a of lobbyDoorActors()) {
        const adx = a.x - BREAK.wallX;
        const inZ = Math.abs(a.z - BREAK.doorZ) < BREAK.doorW / 2 + 0.1;
        if (inZ && Math.abs(adx) < 0.95 && (!pushing || a.self)) {
            pushing = true;
            dx = adx;
        }
        if (inZ && Math.abs(adx) < 1.7) inDoorway = true;
    }
    if (pushing) {
        if (d.target === 0) {
            if (Math.abs(d.angle) < 0.05) d.dir = dx > 0 ? 1 : -1;
            d.target = d.dir * BREAK_DOOR_OPEN;
        }
        d.hold = 0.6;
    } else if (inDoorway && d.target !== 0) {
        d.hold = 0.6;
    } else if (d.hold > 0) {
        d.hold -= delta;
        if (d.hold <= 0) d.target = 0;
    }
    const step = BREAK_DOOR_SPEED * delta,
        diff = d.target - d.angle;
    d.angle += Math.max(-step, Math.min(step, diff));
    d.pivot.rotation.y = d.angle;
    d.collider.maxY = Math.abs(d.angle) < 0.5 ? BREAK.doorH : 0;
}

const SIT_POSE = { hip: -1.52, knee: 1.45, arm: -0.4, poseSpeed: 12 };
const SIT_TWEEN_SEC = 0.35;
const SIT_HIP_ABOVE_SEAT = 0.09;
let lobbySeatPromptEl = null,
    lobbySeatPromptMode = '';

function lobbySeatRootY(seat) {
    return seat.y + SIT_HIP_ABOVE_SEAT - player.userData.legHips[0].position.y;
}

function lobbyFindNearSeat() {
    if (gameMode !== 'lobby' || lobbySeats.length === 0 || pvp.isDown) return null;
    let best = null,
        bestD = Infinity;
    for (const s of lobbySeats) {
        if (s.devTaken || player.position.y - (s.base || 0) > 0.6 || player.position.y - (s.base || 0) < -3) continue;
        const d = Math.hypot(s.x - player.position.x, s.z - player.position.z);
        if (d < s.range && d < bestD) {
            bestD = d;
            best = s;
        }
    }
    return best;
}

function lobbySeatSit(seat) {
    const L = lobbySeat;
    L.active = true;
    L.seat = seat;
    L.t = 0;
    L.grace = 0.3;
    L.fromX = player.position.x;
    L.fromY = player.position.y;
    L.fromZ = player.position.z;
    state.crouching = false;
    state.sliding = false;
    state.slideVelX = 0;
    state.slideVelZ = 0;
    state.isRunning = false;
    state.velocityY = 0;
    state.yaw = seat.yaw;
    state.pitch = -0.08;
}

function lobbySeatClear() {
    lobbySeat.active = false;
    lobbySeat.seat = null;
    lobbySeat.t = 1;
}

function lobbySeatStand() {
    const L = lobbySeat;
    if (!L.active) return;
    const seat = L.seat,
        S = BREAK.scale,
        b = seat.backDir;
    lobbySeatClear();
    const bz = seat.backDirZ || 0,
        base = seat.base || 0,
        fr = seat.front;
    const offs = fr
        ? [
              [1, 0],
              [0, 1],
              [0, -1],
              [-1, 0],
              [0.8, 0.8],
              [0.8, -0.8],
          ].map(([a, b]) => [(fr[0] * a + fr[1] * b) * 1.05, (fr[1] * a - fr[0] * b) * 1.05])
        : bz
          ? [
                [0, bz * 0.95],
                [0, bz * 1.3],
                [0.7, bz * 0.95],
                [-0.7, bz * 0.95],
                [1.05, 0],
                [-1.05, 0],
                [0, -bz * 1.5],
            ]
          : [
                [b * 0.95 * S, 0],
                [b * 1.3 * S, 0],
                [b * 0.95 * S, 0.7 * S],
                [b * 0.95 * S, -0.7 * S],
                [0, 1.05 * S],
                [0, -1.05 * S],
                [-b * 1.5 * S, 0],
            ];
    let ex = BREAK.xIn - 1.5,
        ez = BREAK.doorZ;
    for (const o of offs) {
        const x = seat.cx + o[0],
            z = seat.z + o[1];
        if (!resolveCollision(x, z, base)) {
            ex = x;
            ez = z;
            break;
        }
    }
    player.position.set(ex, base, ez);
    state.velocityY = 0;
    state.onGround = true;
}

function lobbySeatToggle() {
    if (gameMode !== 'lobby') return false;
    if (lobbySeat.active) {
        if (lobbySeat.grace <= 0) lobbySeatStand();
        return true;
    }
    if (isLoadoutScreenOpen() || (typeof finUi !== 'undefined' && finUi.open)) return false;
    const s = lobbyFindNearSeat();
    if (!s) return false;
    if (lbaArmed()) resetHeldWeaponAfterLoadoutChange();
    lobbySeatSit(s);
    return true;
}

function lobbySeatShowPrompt(mode) {
    if (mode && ((typeof finUi !== 'undefined' && finUi.open) || isLoadoutScreenOpen() || dn.modeE || cigSt.modeE))
        mode = null; // E の案内は1つだけ
    const m = mode || '';
    if (m === lobbySeatPromptMode) return;
    lobbySeatPromptMode = m;
    if (!lobbySeatPromptEl) {
        if (!m) return;
        const pr = document.createElement('div');
        pr.id = 'seat-prompt';
        const fire = (e) => {
            e.preventDefault();
            e.stopPropagation();
            lobbySeatToggle();
        };
        pr.addEventListener('click', fire);
        pr.addEventListener('touchend', fire, { passive: false });
        ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
            pr.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
        );
        document.body.appendChild(pr);
        lobbySeatPromptEl = pr;
    }
    if (!m) {
        lobbySeatPromptEl.style.display = 'none';
        return;
    }
    lobbySeatPromptEl.innerHTML =
        m === 'sit' ? '<b>E</b> 座る' : '<b>E</b> 立つ<small>(移動・ジャンプでも立てる)</small>';
    lobbySeatPromptEl.style.display = 'block';
}

function updateLobbySeat(delta) {
    const L = lobbySeat;
    if (breakBoardOpen) {
        state.moveForward = 0;
        state.moveRight = 0;
    }
    if (L.active) {
        const s = L.seat;

        if (
            !s ||
            gameMode !== 'lobby' ||
            pvp.isDown ||
            (L.t >= 1 && Math.hypot(player.position.x - s.x, player.position.z - s.z) > 0.8)
        ) {
            lobbySeatClear();
            lobbySeatShowPrompt(null);
            return;
        }
        L.grace = Math.max(0, L.grace - delta);
        if (s.cam) secSeatInput();

        if (L.grace <= 0 && (Math.abs(state.moveForward) > 0.4 || Math.abs(state.moveRight) > 0.4)) {
            lobbySeatStand();
            lobbySeatShowPrompt(null);
            return;
        }
        state.moveForward = 0;
        state.moveRight = 0;
        state.crouching = false;
        state.sliding = false;
        state.isRunning = false;
        state.velocityY = 0;

        if (L.t < 1) L.t = Math.min(1, L.t + delta / SIT_TWEEN_SEC);
        const k = L.t * L.t * (3 - 2 * L.t);
        const ty = lobbySeatRootY(s);
        player.position.set(L.fromX + (s.x - L.fromX) * k, L.fromY + (ty - L.fromY) * k, L.fromZ + (s.z - L.fromZ) * k);
        lobbySeatShowPrompt('stand');
        return;
    }
    lobbySeatShowPrompt(lobbyFindNearSeat() ? 'sit' : null);
}
