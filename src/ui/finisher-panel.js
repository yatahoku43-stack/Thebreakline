const finUi = { panelEl: null, promptEl: null, open: false, near: false };
const FIN_SVG = {
    none: '<svg viewBox="0 0 120 100"><line x1="10" y1="88" x2="110" y2="88" stroke="#5b6b7a" stroke-width="2"/><g class="fin-ico-tip"><circle cx="60" cy="30" r="9" fill="#ff8a6a"/><rect x="51" y="40" width="18" height="30" rx="5" fill="#ff8a6a"/><rect x="52" y="68" width="6" height="20" fill="#ff8a6a"/><rect x="62" y="68" width="6" height="20" fill="#ff8a6a"/></g></svg>',
    freeze: '<svg viewBox="0 0 120 100"><line x1="10" y1="88" x2="110" y2="88" stroke="#5b6b7a" stroke-width="2"/><g class="fin-ico-frz"><circle cx="60" cy="30" r="9"/><rect x="51" y="40" width="18" height="30" rx="5"/><rect x="52" y="68" width="6" height="20"/><rect x="62" y="68" width="6" height="20"/></g><g class="fin-ico-ice" fill="rgba(170,235,255,0.35)" stroke="#bff4ff" stroke-width="2.5" stroke-linejoin="round"><path d="M60 8 L82 30 L76 76 L60 90 L44 76 L38 30 Z"/><path d="M60 8 L60 90 M38 30 L82 30" fill="none" stroke-width="1.2"/></g></svg>',
    fall: '<svg viewBox="0 0 120 100"><defs><clipPath id="finClipFall"><rect x="0" y="0" width="120" height="86"/></clipPath></defs><line x1="10" y1="86" x2="110" y2="86" stroke="#5b6b7a" stroke-width="2"/><ellipse class="fin-ico-hole" cx="60" cy="86" rx="30" ry="7" fill="#050208" stroke="#9a7aff" stroke-width="2"/><g clip-path="url(#finClipFall)"><g class="fin-ico-fall" fill="#ff8a6a"><circle cx="60" cy="30" r="9"/><rect x="51" y="40" width="18" height="30" rx="5"/><rect x="52" y="68" width="6" height="20"/><rect x="62" y="68" width="6" height="20"/></g></g></svg>',
};
FIN_SVG.burn =
    '<svg viewBox="0 0 120 100"><line x1="10" y1="88" x2="110" y2="88" stroke="#5b6b7a" stroke-width="2"/><circle cx="60" cy="30" r="9" fill="#2a1c16"/><rect x="51" y="40" width="18" height="30" rx="5" fill="#2a1c16"/><rect x="52" y="68" width="6" height="20" fill="#2a1c16"/><rect x="62" y="68" width="6" height="20" fill="#2a1c16"/><path d="M60 8 C70 24 82 30 80 50 C79 66 70 76 60 76 C50 76 41 66 40 50 C39 38 48 34 50 22 C54 28 56 30 58 30 C58 22 58 14 60 8 Z" fill="#ff8a1a" opacity="0.92"/><path d="M60 34 C66 44 71 48 70 58 C69 66 65 70 60 70 C55 70 51 66 50 58 C50 50 55 48 56 42 C58 45 59 46 60 46 Z" fill="#ffd34a"/></svg>';
FIN_SVG.ascend =
    '<svg viewBox="0 0 120 100"><line x1="10" y1="88" x2="110" y2="88" stroke="#5b6b7a" stroke-width="2"/><rect x="42" y="8" width="36" height="80" fill="rgba(255,241,184,0.16)"/><g opacity="0.55"><circle cx="60" cy="30" r="9" fill="#fff1b8"/><rect x="51" y="40" width="18" height="30" rx="5" fill="#fff1b8"/><rect x="52" y="68" width="6" height="20" fill="#fff1b8"/><rect x="62" y="68" width="6" height="20" fill="#fff1b8"/></g><g fill="#fff6d0"><path d="M60 4 l4 9 h-8 z"/><circle cx="34" cy="40" r="2.5"/><circle cx="88" cy="28" r="2"/><circle cx="30" cy="64" r="2"/><circle cx="90" cy="58" r="2.8"/></g></svg>';
FIN_SVG.shock =
    '<svg viewBox="0 0 120 100"><line x1="10" y1="88" x2="110" y2="88" stroke="#5b6b7a" stroke-width="2"/><circle cx="60" cy="30" r="9" fill="#20232a"/><rect x="51" y="40" width="18" height="30" rx="5" fill="#20232a"/><rect x="52" y="68" width="6" height="20" fill="#20232a"/><rect x="62" y="68" width="6" height="20" fill="#20232a"/><polygon points="66,2 44,40 58,40 50,70 82,28 66,28 76,2" fill="#e9fbff" stroke="#6fd8ff" stroke-width="3" stroke-linejoin="round"/></svg>';
FIN_SVG.burst =
    '<svg viewBox="0 0 120 100"><line x1="10" y1="88" x2="110" y2="88" stroke="#5b6b7a" stroke-width="2"/><g fill="#ff8a6a"><rect x="52" y="40" width="14" height="14" transform="rotate(20 59 47)"/><rect x="22" y="26" width="12" height="12" transform="rotate(-25 28 32)"/><rect x="86" y="24" width="14" height="10" transform="rotate(35 93 29)"/><rect x="30" y="64" width="16" height="9" transform="rotate(15 38 68)"/><rect x="82" y="62" width="12" height="12" transform="rotate(-30 88 68)"/><rect x="58" y="10" width="9" height="16" transform="rotate(10 62 18)"/></g><g stroke="#ffd27a" stroke-width="3" stroke-linecap="round"><line x1="60" y1="52" x2="34" y2="44"/><line x1="60" y1="52" x2="86" y2="44"/><line x1="60" y1="52" x2="42" y2="70"/><line x1="60" y1="52" x2="80" y2="70"/></g></svg>';
FIN_SVG.drone =
    '<svg viewBox="0 0 120 100"><line x1="10" y1="92" x2="110" y2="92" stroke="#5b6b7a" stroke-width="2"/><rect x="48" y="26" width="24" height="10" rx="3" fill="#3a56a8"/><rect x="40" y="22" width="40" height="5" fill="#cfe6ff" opacity="0.5"/><polygon points="56,38 64,38 78,88 42,88" fill="rgba(120,230,255,0.28)"/><g fill="none" stroke="#cff6ff" stroke-width="2"><ellipse cx="60" cy="84" rx="20" ry="4"/><ellipse cx="60" cy="68" rx="14" ry="3"/><ellipse cx="60" cy="52" rx="8" ry="2"/></g><rect x="38" y="82" width="44" height="6" fill="#59d8ff" opacity="0.7"/></svg>';
FIN_SVG.ragdoll =
    '<svg viewBox="0 0 120 100"><line x1="10" y1="92" x2="110" y2="92" stroke="#5b6b7a" stroke-width="2"/><g fill="#ff9a7a" stroke="#ff9a7a" stroke-linecap="round" stroke-linejoin="round"><circle cx="86" cy="34" r="9"/><path d="M80 44 L58 58" stroke-width="12" fill="none"/><path d="M62 52 L40 44 L24 56" stroke-width="5" fill="none"/><path d="M62 58 L72 74 L88 84" stroke-width="5" fill="none"/><path d="M58 60 L42 76 L26 78" stroke-width="5" fill="none"/></g><g stroke="#ffd27a" stroke-width="3" stroke-linecap="round"><line x1="8" y1="30" x2="30" y2="30"/><line x1="4" y1="42" x2="22" y2="42"/><line x1="10" y1="54" x2="26" y2="54"/></g></svg>';
FIN_SVG.truck =
    '<svg viewBox="0 0 120 100"><line x1="10" y1="92" x2="110" y2="92" stroke="#5b6b7a" stroke-width="2"/><g stroke="#ffd27a" stroke-width="2.5" stroke-linecap="round" opacity="0.8"><line x1="6" y1="48" x2="20" y2="48"/><line x1="4" y1="58" x2="18" y2="58"/><line x1="8" y1="68" x2="20" y2="68"/></g><rect x="26" y="52" width="40" height="26" rx="3" fill="#eeeeea"/><rect x="66" y="44" width="22" height="34" rx="3" fill="#eeeeea"/><rect x="72" y="49" width="12" height="11" fill="#8fc4e8"/><rect x="34" y="42" width="14" height="10" fill="#b98b55"/><circle cx="40" cy="80" r="7" fill="#15171b"/><circle cx="78" cy="80" r="7" fill="#15171b"/><g fill="#ff9a7a" stroke="#ff9a7a" stroke-linecap="round" stroke-width="3"><circle cx="104" cy="22" r="5"/><line x1="100" y1="28" x2="92" y2="36"/><line x1="100" y1="28" x2="110" y2="34"/><line x1="94" y1="36" x2="102" y2="44"/></g></svg>';
FIN_SVG.glitch =
    '<svg viewBox="0 0 120 100"><line x1="10" y1="88" x2="110" y2="88" stroke="#5b6b7a" stroke-width="2"/><g transform="translate(-5 0)" opacity="0.8"><circle cx="60" cy="30" r="9" fill="#38f0ff"/><rect x="51" y="40" width="18" height="30" rx="5" fill="#38f0ff"/><rect x="52" y="68" width="6" height="20" fill="#38f0ff"/><rect x="62" y="68" width="6" height="20" fill="#38f0ff"/></g><g transform="translate(5 0)" opacity="0.8"><circle cx="60" cy="30" r="9" fill="#ff3df2"/><rect x="51" y="40" width="18" height="30" rx="5" fill="#ff3df2"/><rect x="52" y="68" width="6" height="20" fill="#ff3df2"/><rect x="62" y="68" width="6" height="20" fill="#ff3df2"/></g><g fill="#fff"><rect x="26" y="22" width="6" height="6"/><rect x="88" y="46" width="7" height="7"/><rect x="30" y="58" width="5" height="5"/><rect x="84" y="16" width="5" height="5"/></g><rect x="30" y="52" width="60" height="4" fill="#fff" opacity="0.6"/></svg>';
function ensureFinisherUi() {
    if (finUi.panelEl) return;
    const p = document.createElement('div');
    p.id = 'finisher-panel';
    p.innerHTML =
        '<div class="fp-head"><span class="fp-title">FINISHER PANEL</span><span class="fp-sub">フィニッシャー — 倒した敵の最期の見た目と音</span></div>' +
        '<div class="fp-desc">自分が倒した相手がどうなるかを選ぶ。全員の画面で同じように見える(倒された本人にも)。</div>' +
        '<div class="fp-snds"><b>キルサウンド</b><small>倒した時に、周りの人にも響く音(標準は自分だけ)。押すと試し聞きできる</small><div>' +
        KILL_SNDS.map((x) => '<button class="fp-snd" data-snd="' + x.id + '"><i></i>' + x.name + '</button>').join('') +
        '</div></div>' +
        '<div class="fp-cards">' +
        FINISHERS.map(
            (f) =>
                '<button class="fp-card" data-fin="' +
                f.id +
                '">' +
                FIN_SVG[f.id] +
                '<b>' +
                f.name +
                '</b><small>' +
                f.ja +
                '</small><i class="fp-tag">装備中</i></button>'
        ).join('') +
        '</div>' +
        '<button class="fp-close">閉じる</button>';
    // 指でスクロールした時はタップ扱いにしない(スクロール後に勝手にカードが選ばれるのを防ぐ)
    let tY = null,
        tMoved = false;
    p.addEventListener(
        'touchstart',
        (e) => {
            tY = e.touches[0].clientY;
            tMoved = false;
        },
        { passive: true }
    );
    p.addEventListener(
        'touchmove',
        (e) => {
            if (tY !== null && Math.abs(e.touches[0].clientY - tY) > 8) tMoved = true;
        },
        { passive: true }
    );
    const tap = (target, fn) => {
        target.addEventListener('click', (e) => {
            e.stopPropagation();
            fn(e);
        });
        target.addEventListener(
            'touchend',
            (e) => {
                e.stopPropagation();
                if (tMoved) return;
                e.preventDefault();
                fn(e);
            },
            { passive: false }
        );
    };
    p.querySelectorAll('.fp-card').forEach((b) => tap(b, () => setFinisherChoice(b.dataset.fin)));
    p.querySelectorAll('.fp-snd').forEach((b) => tap(b, () => setKillSnd(b.dataset.snd, true)));
    tap(p.querySelector('.fp-close'), () => closeFinisherPanel());
    ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
        p.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
    );
    document.body.appendChild(p);
    finUi.panelEl = p;
    const pr = document.createElement('div');
    pr.id = 'finisher-prompt';
    pr.innerHTML = '<b>E</b> フィニッシャーパネルを開く';
    tap(pr, () => openFinisherPanel());
    document.body.appendChild(pr);
    finUi.promptEl = pr;
}

function renderFinisherPanel() {
    if (!finUi.panelEl) return;
    finUi.panelEl
        .querySelectorAll('.fp-card')
        .forEach((b) => b.classList.toggle('active', b.dataset.fin === finisherChoice));
    finUi.panelEl
        .querySelectorAll('.fp-snd')
        .forEach((b) => b.classList.toggle('active', b.dataset.snd === killSnd.id));
}

function openFinisherPanel() {
    if (gameMode !== 'lobby') return;
    ensureFinisherUi();
    finUi.open = true;
    renderFinisherPanel();
    sfxLoadAll();
    killSndLoad(true);
    finUi.panelEl.classList.add('show');
    blExitLock();
}

function closeFinisherPanel() {
    if (!finUi.panelEl) return;
    finUi.open = false;
    if (killSnd.on[localPlayerId]) killSnd.on[localPlayerId].stop();
    finUi.panelEl.classList.remove('show');
}
window.addEventListener('keydown', (e) => {
    if (e.repeat || isChatTyping()) return;
    if (e.code === 'KeyE' && elvEKey()) {
        e.preventDefault();
        return;
    }
    if (e.code === 'KeyE' && gameMode === 'lobby' && lobbyDrinkEKey()) {
        e.preventDefault();
        return;
    }
    if (e.code === 'KeyE' && gameMode === 'lobby' && cigShopEKey()) {
        e.preventDefault();
        return;
    }
    if (e.code === 'KeyU' && gameMode === 'lobby' && cigUKey()) {
        e.preventDefault();
        return;
    }
    if (e.code === 'KeyJ' && gameMode === 'lobby' && cigJKey()) {
        e.preventDefault();
        return;
    }
    if (e.code === 'KeyK' && gameMode === 'lobby' && cigKKey()) {
        e.preventDefault();
        return;
    }
    if (e.code === 'KeyE' && gameMode === 'lobby' && lobbySeatToggle()) {
        e.preventDefault();
        return;
    }
    if (e.code === 'KeyE' && gameMode === 'lobby' && !finUi.open && finUi.near && !isLoadoutScreenOpen()) {
        e.preventDefault();
        openFinisherPanel();
    } else if (e.code === 'Escape' && finUi.open) closeFinisherPanel();
});

const SKIN_SHOP_Z = -29.3;
