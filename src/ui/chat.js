const CHAT_MESSAGE_TTL_MS = 180000;
const CHAT_MAX_LINES = 60;
const CHAT_COLLAPSE_KEY = 'breakline_chat_collapsed';
const chatPanelEl = document.getElementById('chat-panel');
const chatHeaderEl = document.getElementById('chat-header');
const chatToggleEl = document.getElementById('chat-toggle');
const chatBadgeEl = document.getElementById('chat-badge');
const chatLogEl = document.getElementById('chat-log');
const chatInputEl = document.getElementById('chat-input');
const chatSendEl = document.getElementById('chat-send');
let chatRef = null;
let chatJoinTime = 0;
let chatUnread = 0;
let chatCollapsed = false;
try {
    chatCollapsed = localStorage.getItem(CHAT_COLLAPSE_KEY) === '1';
} catch (e) {}

function isChatTyping() {
    return (
        document.activeElement === chatInputEl ||
        !!(crw && crw.open) ||
        breakBoardOpen ||
        lobbyVendOpen ||
        cigShopOpen ||
        cigBanActive ||
        sec.paOpen ||
        !!(holo && holo.open) ||
        !!hq.arcOn ||
        accOpenNow ||
        rec.on ||
        stf.on ||
        gms.on ||
        (typeof isAdminPanelTyping === 'function' && isAdminPanelTyping())
    );
}

function setChatCollapsed(collapsed) {
    chatCollapsed = !!collapsed;
    chatPanelEl.classList.toggle('collapsed', chatCollapsed);
    chatToggleEl.textContent = chatCollapsed ? '+' : '−';
    try {
        localStorage.setItem(CHAT_COLLAPSE_KEY, chatCollapsed ? '1' : '0');
    } catch (e) {}
    if (!chatCollapsed) {
        chatUnread = 0;
        updateChatBadge();
        scrollChatToBottom();
    }
    if (chatCollapsed && document.activeElement === chatInputEl) chatInputEl.blur(); // 起動中にも呼ばれる。isChatTyping() はまだ使えない(ここでログインが止まっていた)
}

function updateChatBadge() {
    chatBadgeEl.textContent = chatUnread > 99 ? '99+' : String(chatUnread);
    chatBadgeEl.classList.toggle('on', chatCollapsed && chatUnread > 0);
}

function scrollChatToBottom() {
    chatLogEl.scrollTop = chatLogEl.scrollHeight;
}

// チャットの見た目と、頭の上の吹き出し
// 誰の発言かは、発言に付いている f(在室のID)で分かるので、ルールも通信も前のまま。
// 吹き出しは名札の子ではなく、体に付けて名札のすぐ上に置く。1人2つまで(古い方は上へ押し上がって薄くなる)
const SAY = {
    font: 40,
    wide: 500,
    lines: 4,
    k: 0.0037,
    near: 5,
    max: 2.3,
    far: 45,
    base: 4.2,
    per: 0.09,
    cap: 10,
    quick: [
        'よろしく！',
        'ナイス！',
        'ありがとう！',
        'ごめん！',
        '試合しよう！',
        '屋上に集合！',
        '待って！',
        'おつかれさま！',
    ],
};
const SAY_COL = ['#7fd1ff', '#ff9ec4', '#8ee6a8', '#ffc37a', '#c9a9ff', '#6fe3dc', '#ff9f8c', '#d6e07a'];
const sayMine = [];
function sayColor(name) {
    let h = 7;
    for (const c of String(name)) h = (h * 31 + c.codePointAt(0)) >>> 0;
    return SAY_COL[h % SAY_COL.length];
}

function sayWrap(k, text) {
    const out = [];
    let line = '';
    for (const c of text) {
        // 行の頭に「。」や「!」だけが来ないように、記号は前の行にぶら下げる
        if (line && k.measureText(line + c).width > SAY.wide && !/[、。！？!?」)）ー…]/.test(c)) {
            out.push(line);
            line = c === ' ' ? '' : c;
            if (out.length === SAY.lines) {
                out[SAY.lines - 1] = out[SAY.lines - 1].replace(/.$/u, '…');
                return out;
            }
        } else line += c;
    }
    if (line) out.push(line);
    return out;
}

function saySprite(text, color) {
    const c = document.createElement('canvas'),
        k = c.getContext('2d'),
        F = SAY.font,
        font = 'bold ' + F + 'px -apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif';
    k.font = font;
    const L = sayWrap(k, text),
        lh = F * 1.28,
        px = 26,
        py = 18,
        tail = 22,
        m = 5;
    const bw = Math.max(96, Math.ceil(Math.max(...L.map((l) => k.measureText(l).width))) + px * 2),
        bh = Math.ceil(L.length * lh) + py * 2;
    c.width = bw + m * 2;
    c.height = bh + tail + m * 2;
    const r = Math.min(30, bh / 2),
        x0 = m,
        y0 = m,
        x1 = m + bw,
        y1 = m + bh,
        cx = c.width / 2;
    k.beginPath();
    k.moveTo(x0 + r, y0);
    k.arcTo(x1, y0, x1, y1, r);
    k.arcTo(x1, y1, x0, y1, r);
    k.lineTo(cx + 17, y1);
    k.lineTo(cx, y1 + tail);
    k.lineTo(cx - 17, y1);
    k.arcTo(x0, y1, x0, y0, r);
    k.arcTo(x0, y0, x1, y0, r);
    k.closePath();
    k.fillStyle = '#ffffff';
    k.fill();
    k.lineWidth = 6;
    k.lineJoin = 'round';
    k.strokeStyle = color;
    k.stroke();
    k.font = font;
    k.fillStyle = '#18202c';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    L.forEach((l, i) => k.fillText(l, cx, y0 + py + lh * (i + 0.5) + 2));
    const t = new THREE.CanvasTexture(c);
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })
    );
    s.center.set(0.5, 0);
    s.renderOrder = 999;
    s.raycast = () => {};
    s.userData.noMerge = true;
    s.userData.w = c.width * SAY.k;
    s.userData.h = c.height * SAY.k;
    s.visible = false;
    return s;
}

function sayDrop(o) {
    if (o.sp.parent) o.sp.parent.remove(o.sp);
    o.sp.material.map.dispose();
    o.sp.material.dispose();
}

function sayClear(L) {
    if (L) {
        L.forEach(sayDrop);
        L.length = 0;
    }
}

// 発言が届いた時。まだ部屋に出ていない人の分は、チャットの欄だけに出る
function sayPut(from, name, text) {
    const me = from === localPlayerId,
        e = me ? null : remotePlayers[from],
        body = me ? player : e && e.mesh;
    if (!body || !text) return;
    const L = me ? sayMine : e.say || (e.say = []),
        sp = saySprite(text, me ? '#ffc93d' : sayColor(name)),
        o = { sp, t: 0, up: 0, life: Math.min(SAY.cap, SAY.base + Array.from(text).length * SAY.per) };
    while (L.length > 1) sayDrop(L.shift());
    body.add(sp);
    L.push(o);
    return o;
}
const _sayV = new THREE.Vector3();
function sayStep(L, body, show, y, over, delta) {
    if (!L || !L.length) return;
    for (let i = L.length - 1; i >= 0; i--) {
        L[i].t += delta;
        if (L[i].t > L[i].life) {
            sayDrop(L[i]);
            L.splice(i, 1);
        }
    }
    if (!L.length) return;
    body.getWorldPosition(_sayV);
    _sayV.y += y;
    const d = _sayV.distanceTo(camera.position),
        comp = Math.min(SAY.max, Math.max(1, d / SAY.near));
    show = show && d < SAY.far;
    let up = 0;
    for (let i = L.length - 1; i >= 0; i--) {
        const o = L[i],
            u = o.sp.userData,
            a = Math.min(1, o.t / 0.22),
            pop = 1 + 2.2 * Math.pow(a - 1, 3) + 1.2 * Math.pow(a - 1, 2); // 少し行き過ぎてから戻る
        o.up += (up - o.up) * Math.min(1, delta * 12);
        if (up === 0) o.up = 0;
        o.sp.visible = show;
        o.sp.position.y = y + o.up;
        o.sp.scale.set(u.w * comp * pop, u.h * comp * pop, 1);
        o.sp.material.opacity = Math.min(1, (o.life - o.t) / 0.45) * (i === L.length - 1 ? 1 : 0.72);
        if (o.sp.material.depthTest === over) {
            o.sp.material.depthTest = !over;
            o.sp.material.needsUpdate = true;
        }
        o.sp.renderOrder = (over ? 1001 : 999) + i * 0.1;
        up += u.h * comp + 0.03;
    }
}

// 名札が見える相手の分だけ出す(試合中の敵の居場所が分からないように)。自分の分は、三人称の時だけ見える
function updateSay(delta) {
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (!e || !e.say || !e.say.length || !e.mesh) continue;
        const n = e.nametag,
            ally = !!(n && n.userData.nametagAlly);
        let y = n ? n.position.y + n.scale.y / 2 + 0.05 : 2.4;
        if (e.qmIcon && e.qmIcon.visible) y = Math.max(y, e.qmIcon.position.y + e.qmIcon.scale.y / 2 + 0.05);
        if (e.aimAssistIcon && e.aimAssistIcon.visible)
            y = Math.max(y, e.aimAssistIcon.position.y + e.aimAssistIcon.scale.y / 2 + 0.04);
        sayStep(e.say, e.mesh, !!(n && n.visible) && !e.isDown, y, ally, delta);
    }
    sayStep(
        sayMine,
        player,
        state.thirdPerson && !pvp.isDown,
        DEFAULT_PLAYER_MODEL_CONFIG.bodyHeight + 0.3,
        false,
        delta
    );
}

// チャットの欄
const sayUi = { last: null, dim: 0, peek: null, peekT: 0, more: null, quick: null, cnt: null };
function sayWake() {
    chatPanelEl.classList.remove('dim');
    clearTimeout(sayUi.dim);
    sayUi.dim = setTimeout(() => {
        if (document.activeElement !== chatInputEl && !chatPanelEl.classList.contains('quick'))
            chatPanelEl.classList.add('dim');
    }, 9000);
}

function sayTime(ts) {
    const d = new Date(ts || Date.now());
    return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2);
}

function sayMention(text) {
    const n = String(shownName() || '');
    return Array.from(n).length >= 2 && text.toLowerCase().includes(n.toLowerCase());
}

function saySfx() {
    try {
        gunAudio.init();
        const c = gunAudio.ctx,
            now = c.currentTime;
        [
            [880, 0],
            [1320, 0.09],
        ].forEach(([f, t]) => {
            const o = c.createOscillator(),
                g = c.createGain();
            o.type = 'sine';
            o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, now + t);
            g.gain.exponentialRampToValueAtTime(0.09, now + t + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.22);
            o.connect(g);
            g.connect(gunAudio.destination);
            o.start(now + t);
            o.stop(now + t + 0.24);
        });
    } catch (e) {}
}

// kind: 'me'=自分 / 'system'=お知らせ / なし=ほかの人。同じ人が続けて話した時は、名前と丸を1回だけ出す
function appendChatLine(name, text, kind, ts) {
    const near = chatLogEl.scrollHeight - chatLogEl.scrollTop - chatLogEl.clientHeight < 40,
        el = (c, t) => {
            const e = document.createElement('div');
            e.className = c;
            if (t !== undefined) e.textContent = t;
            return e;
        };
    const now = ts || Date.now(),
        u = sayUi.last,
        same = kind !== 'system' && u && u.kind === kind && u.name === name && now - u.ts < 60000,
        hit = !kind && sayMention(text);
    const line = el('chat-line' + (kind ? ' ' + kind : '') + (same ? ' same' : '') + (hit ? ' hit' : ''));
    if (kind === 'system') line.appendChild(el('chat-text', text));
    else {
        line.style.setProperty('--c', kind === 'me' ? '#ffc93d' : sayColor(name));
        if (kind !== 'me') line.appendChild(el('chat-face', same ? '' : Array.from(name)[0] || '?'));
        const b = el('chat-body2');
        if (!same) {
            const h = el('chat-head');
            if (kind !== 'me') h.appendChild(el('chat-name', name));
            h.appendChild(el('chat-time', sayTime(now)));
            b.appendChild(h);
        }
        b.appendChild(el('chat-text', text));
        line.appendChild(b);
    }
    sayUi.last = kind === 'system' ? null : { name, kind, ts: now };
    chatLogEl.appendChild(line);
    while (chatLogEl.childElementCount > CHAT_MAX_LINES) chatLogEl.removeChild(chatLogEl.firstElementChild);
    if (near || kind === 'me') scrollChatToBottom();
    else if (sayUi.more) sayUi.more.classList.add('on');
    if (chatCollapsed && kind !== 'me') {
        chatUnread++;
        updateChatBadge();
    }
    sayWake();
    return { hit, line };
}

// 今届いた発言(部屋に入った時の昔の発言では呼ばない)
function sayLive(from, name, text, hit) {
    const o = sayPut(from, name, text);
    if (hit) saySfx();
    if (chatCollapsed && from !== localPlayerId && sayUi.peek) {
        sayUi.peek.textContent = name + ': ' + text;
        sayUi.peek.classList.add('on');
        clearTimeout(sayUi.peekT);
        sayUi.peekT = setTimeout(() => sayUi.peek.classList.remove('on'), 5000);
    }
    return o;
}

function sayQuick(on) {
    chatPanelEl.classList.toggle('quick', on);
    sayWake();
}

function sayInit() {
    const $ = (id) => document.getElementById(id),
        S = sayUi;
    S.peek = $('chat-peek');
    S.more = $('chat-more');
    S.quick = $('chat-quick');
    S.cnt = $('chat-count');
    for (const q of SAY.quick) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = q;
        b.addEventListener('mousedown', (e) => e.preventDefault());
        b.addEventListener('click', (e) => {
            e.preventDefault();
            sendChatMessage(q);
            sayQuick(false);
            chatInputEl.blur();
        });
        S.quick.appendChild(b);
    }
    const qb = $('chat-quick-btn');
    qb.addEventListener('mousedown', (e) => e.preventDefault());
    qb.addEventListener('click', (e) => {
        e.preventDefault();
        sayQuick(!chatPanelEl.classList.contains('quick'));
    });
    S.peek.addEventListener('click', () => {
        S.peek.classList.remove('on');
        setChatCollapsed(false);
    });
    S.more.addEventListener('click', () => scrollChatToBottom());
    chatLogEl.addEventListener('scroll', () => {
        if (chatLogEl.scrollHeight - chatLogEl.scrollTop - chatLogEl.clientHeight < 40) S.more.classList.remove('on');
    });
    chatInputEl.addEventListener('input', () => {
        const n = Array.from(chatInputEl.value).length;
        S.cnt.textContent = n > 90 ? '残り' + Math.max(0, 120 - n) : '';
    });
    chatInputEl.addEventListener('focus', () => sayWake());
    for (const ev of ['pointerdown', 'mouseenter', 'touchstart'])
        chatPanelEl.addEventListener(ev, () => sayWake(), { passive: true });
}

// 制御文字除去+連打を8文字に
function sanitizeChatText(s) {
    return String(s || '')
        .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
        .replace(/(.)\1{8,}/gu, (m, c) => c.repeat(8))
        .trim();
}
