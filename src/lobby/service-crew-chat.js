function crwStaffZone() {
    return (
        crwChatZone() &&
        isStaff() &&
        (player.position.y < -46 || (arkIn(player.position) && ark.lift.moving && player.position.y < -29))
    );
}

function crwChatZone() {
    return gameMode === 'lobby' && !!ark && player.position.y < -20;
}

function crwLog(w, t, c) {
    const d = new Date(fsvNow() + 9 * 3600e3);
    crw.log.push([w, t, c, d.getUTCHours() + ':' + String(d.getUTCMinutes()).padStart(2, '0')]);
    if (crw.log.length > 60) crw.log.shift();
    crwUiLog();
    if (!crw.open && crw.ui) {
        crw.ui.b.classList.add('new');
    }
}

function crwUiLog() {
    const U = crw.ui;
    if (!U || !crw.open) return;
    const keep = U.l.scrollHeight - U.l.scrollTop - U.l.clientHeight > 30 && U.l.childNodes.length,
        at = U.l.scrollTop;
    U.l.textContent = '';
    for (const [w, t, c, h] of crw.log) {
        const d = document.createElement('div'),
            b = document.createElement('b'),
            i = document.createElement('i');
        i.textContent = h + ' ';
        b.textContent = w + ' ';
        b.style.color = c;
        d.append(i, b, document.createTextNode(t));
        U.l.appendChild(d);
    }
    U.l.scrollTop = keep ? at : 1e6;
}

function crwUiMake() {
    const st = document.createElement('style');
    st.textContent =
        'body.crw-on #resume-overlay{display:none!important}.crw-b{position:fixed;left:calc(12px + env(safe-area-inset-left));top:36%;z-index:47;width:54px;height:54px;border-radius:50%;border:2px solid #ff9a55;background:rgba(12,17,23,.82);color:#fff;font:800 11px/1.15 sans-serif;padding:0;display:none}#crw-m{top:calc(36% + 62px)}.crw-b.new{box-shadow:0 0 0 4px rgba(255,154,85,.45)}.crw-b svg{display:block;margin:0 auto 1px}#crw-p{position:fixed;left:calc(76px + env(safe-area-inset-left));top:50%;transform:translateY(-50%);z-index:47;width:min(400px,calc(100vw - 96px));max-height:94vh;display:none;flex-direction:column;background:rgba(12,17,23,.94);border:1px solid #39434e;border-left:4px solid #ff9a55;border-radius:8px;padding:10px;color:#eef3f7;font:600 13px/1.5 sans-serif;box-sizing:border-box}#crw-p .l{height:min(170px,26vh);overflow-y:auto;margin-bottom:8px;overflow-wrap:anywhere}#crw-p .l i{color:#7d8a97;font:500 10px sans-serif}#crw-p .l,#crw-p .l *,#crw-p .q,#crw-p .q *{touch-action:pan-y}#crw-p .t{display:flex;gap:4px;margin-bottom:6px}#crw-p .t button{flex:1;min-width:0;background:none;color:#9fb0c0;border:0;border-bottom:2px solid #39434e;padding:5px 0;font:700 11px sans-serif;white-space:nowrap}#crw-p .t button.on{color:#ffb07a;border-color:#ff9a55}#crw-p .q{display:flex;flex-wrap:wrap;align-content:flex-start;gap:6px;margin-bottom:8px;height:min(112px,25vh);overflow-y:auto}#crw-p .q button{background:#1f2831;color:#eef3f7;border:1px solid #465362;border-radius:6px;padding:7px 10px;font:700 12px sans-serif}#crw-p .q button:active{background:#37c4ff;color:#04121a}#crw-p form{display:flex;gap:6px;margin:0}#crw-p input{flex:1;min-width:0;background:#0a0e13;color:#fff;border:1px solid #465362;border-radius:6px;padding:8px 10px;font:600 16px sans-serif}#crw-p form button{background:#ff9a55;color:#1a0f02;border:0;border-radius:6px;padding:0 14px;font:800 13px sans-serif}#crw-p.guest .t,#crw-p.guest .q{display:none}@media(max-height:380px){#crw-p .q button{padding:5px 8px}}body.memo-on #crosshair,body.memo-on #reticle{opacity:0!important}body.memo-on #lobby-bar{visibility:hidden}#memo-bar{position:fixed;left:50%;bottom:calc(8px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:46;display:none;gap:8px}#memo-bar button{min-width:58px;height:40px;border-radius:8px;border:1px solid #ff9a55;background:rgba(12,17,23,.86);color:#fff;font:800 13px sans-serif}';
    document.head.appendChild(st);
    const b = document.createElement('button'),
        m = document.createElement('button'),
        p = document.createElement('div'),
        bar = document.createElement('div');
    b.id = 'crw-b';
    m.id = 'crw-m';
    b.className = m.className = 'crw-b';
    p.id = 'crw-p';
    bar.id = 'memo-bar';
    b.innerHTML =
        '<svg width="22" height="18" viewBox="0 0 22 18"><path d="M2 2h18v11H9l-4 4v-4H2z" fill="none" stroke="#ff9a55" stroke-width="2"/></svg>会話';
    m.innerHTML =
        '<svg width="18" height="20" viewBox="0 0 18 20"><path d="M2 3h14v15H2zM6 1h6v4H6zM5 9h8M5 13h8" fill="none" stroke="#ff9a55" stroke-width="1.8"/></svg>メモ';
    p.innerHTML =
        '<div class="l"></div><div class="t"></div><div class="q"></div><form><input maxlength="60" autocomplete="off"><button>送る</button></form>';
    for (const [t, f] of [
        ['◀', () => memoFlip(-1)],
        ['しまう', () => memoOpen(false)],
        ['▶', () => memoFlip(1)],
    ]) {
        const q = document.createElement('button');
        q.type = 'button';
        q.textContent = t;
        q.addEventListener('click', f);
        bar.appendChild(q);
    }
    document.body.append(b, m, p, bar);
    const U = (crw.ui = {
        b: b,
        m: m,
        p: p,
        bar: bar,
        l: p.querySelector('.l'),
        t: p.querySelector('.t'),
        q: p.querySelector('.q'),
        i: p.querySelector('input'),
        cat: 3,
    });
    const stop = (e) => e.stopPropagation();
    for (const k of ['pointerdown', 'mousedown', 'touchstart', 'touchmove', 'touchend', 'wheel'])
        for (const q of [p, b, m, bar]) q.addEventListener(k, stop);
    b.addEventListener('click', () => crwOpen(!crw.open));
    m.addEventListener('click', () => memoOpen(!memo.on));
    U.i.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Escape') crwOpen(false);
    });
    U.i.addEventListener('keyup', stop);
    p.querySelector('form').addEventListener('submit', (e) => {
        e.preventDefault();
        const v = U.i.value.trim();
        if (v && crwSpeak(v)) U.i.value = '';
    });
}

function crwUiBtns() {
    const U = crw.ui,
        staff = crwStaffZone();
    U.p.classList.toggle('guest', !staff);
    U.i.placeholder = staff ? '話す・頼む(例: 42番、椅子を出して)' : 'ここにいる人と話す';
    if (!staff) return;
    U.t.textContent = U.q.textContent = '';
    const mk = (par, t, fn, on) => {
        const q = document.createElement('button');
        q.type = 'button';
        q.textContent = t;
        if (on) q.className = 'on';
        q.addEventListener('click', fn);
        par.appendChild(q);
    };
    const L = (i) =>
            i === 5
                ? CRW_ROOM.map((r) => [r[1], r[1] + 'へ案内して'])
                : CRW_ORD.filter((o) => o[3] === i && o[2] && crwMay(o[4])).map((o) => [o[2], o[5].split(' / ')[0]]),
        C = CRW_CAT.map((c, i) => i).filter((i) => L(i).length);
    if (!C.includes(U.cat)) U.cat = 3;
    for (const i of C)
        mk(
            U.t,
            CRW_CAT[i].replace('照明・', ''),
            () => {
                U.cat = i;
                crwUiBtns();
            },
            i === U.cat
        );
    for (const [t, s] of L(U.cat)) mk(U.q, t, () => crwSpeak(s, 1));
}

function crwSpeak(s, btn) {
    s = sanitizeChatText(s).slice(0, 60);
    if (!s) return false;
    const n = performance.now();
    if (n - (crw.spAt || -1e4) < 600) return false;
    crw.spAt = n;
    s = ngMask(s);
    crwLog(shownName(), s, sayColor(shownName()));
    sayPut(localPlayerId, shownName(), s);
    broadcastEvent('hq', null, { hq: 'sc,' + s });
    if (isStaff()) setTimeout(() => crwHear(s, btn), 260);
    return true;
}

function crwOpen(v) {
    const U = crw.ui;
    if (!U) return;
    crw.open = v;
    crw.opT = performance.now();
    document.body.classList.toggle('crw-on', v);
    U.p.style.display = v ? 'flex' : 'none';
    U.b.classList.remove('new');
    if (v) {
        memoOpen(false);
        crwUiBtns();
        blExitLock();
        for (const k in keys) keys[k] = false;
        if (!isMobileDevice()) setTimeout(() => U.i.focus(), 30);
        crwUiLog();
        U.l.scrollTop = 1e6;
    } else U.i.blur();
}

function crwKeyOk(e) {
    return (
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        crw.ui &&
        !isChatTyping() &&
        !isLoadoutScreenOpen() &&
        !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')
    );
}
window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyX' && crwKeyOk(e) && crwChatZone()) {
        e.preventDefault();
        crwOpen(!crw.open);
    } else if (e.code === 'KeyM' && crwKeyOk(e) && crwStaffZone()) {
        e.preventDefault();
        memoOpen(!memo.on);
    } else if (memo.on && (e.code === 'ArrowLeft' || e.code === 'ArrowRight') && crwKeyOk(e)) {
        e.preventDefault();
        memoFlip(e.code === 'ArrowLeft' ? -1 : 1);
    }
});
var memo = { on: false, pg: 0, k: 0, fl: 0, rig: null, pages: [] };
