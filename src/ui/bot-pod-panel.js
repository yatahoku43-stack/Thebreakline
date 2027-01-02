let botPodEffort = (() => {
    try {
        const v = localStorage.getItem(BOT_EFFORT_STORAGE_KEY);
        return BOT_EFFORT[v] ? v : 'medium';
    } catch (e) {
        return 'medium';
    }
})();
const botPodState = { shown: false, countdownAt: 0, el: null, lastTxt: null };
let botPodSpectate = (() => {
    try {
        return localStorage.getItem('breakline_bot_spectate_v1') === '1';
    } catch (e) {
        return false;
    }
})();
let botPodMap = 'random';
let botPodEffortB = (() => {
    try {
        const v = localStorage.getItem('breakline_bot_effort_b_v1');
        return BOT_EFFORT[v] ? v : null;
    } catch (e) {
        return null;
    }
})();
let botPodServer = (() => {
    try {
        return localStorage.getItem('breakline_bot_server_v1') === '1';
    } catch (e) {
        return false;
    }
})();

function ensureBotPodPanel() {
    if (botPodState.el) return botPodState.el;
    const el = document.createElement('div');
    el.id = 'bot-pod-panel';
    el.innerHTML =
        '<div class="bp-head"><span class="bp-title">BOT MATCH</span><span class="bp-sub">ボット戦(1v1・オフラインでも遊べる)</span></div>' +
        '<div class="bp-desc">ロジックで動くボットとデュエル。<b>エフォート</b>はボットが考える量(反応・狙い・立ち回り・癖の学習)。どれもズルはしない。</div>' +
        '<div class="bp-efflabel bp-efflabel-a">ボットAのエフォート</div><div class="bp-efforts">' +
        BOT_EFFORT_KEYS.map(
            (k) =>
                '<button class="bp-eff" data-eff="' +
                k +
                '"><b>' +
                BOT_EFFORT[k].label +
                '</b><small>' +
                BOT_EFFORT[k].ja +
                '</small></button>'
        ).join('') +
        '</div>' +
        '<div class="bp-effb-wrap"><div class="bp-efflabel">ボットBのエフォート</div><div class="bp-efforts bp-efforts-b">' +
        BOT_EFFORT_KEYS.map(
            (k) =>
                '<button class="bp-eff" data-effb="' +
                k +
                '"><b>' +
                BOT_EFFORT[k].label +
                '</b><small>' +
                BOT_EFFORT[k].ja +
                '</small></button>'
        ).join('') +
        '</div></div>' +
        '<div class="bp-row"><button class="bp-spec">観戦: AI同士を戦わせる(自分は参加しない)</button></div>' +
        '<div class="bp-row bp-maprow"><span>マップ</span><select class="bp-map"><option value="random">ランダム</option>' +
        DUEL_MAPS.map((m) => '<option value="' + m + '">' + DUEL_MAP_LABEL[m] + '</option>').join('') +
        '</select></div>' +
        '<div class="bp-row bp-srvrow"><button class="bp-srv">自律的にサーバーを立てて動かす</button></div>' +
        '<div class="bp-srvnote">端末の中だけにサーバーを立てて、AI同士の試合を背後で動かし続けます(通信は一切しません)。ロビーに戻ってもテレビで見られます。</div>' +
        '<div class="bp-srvstat"></div>' +
        '<button class="bp-start">スタート</button><button class="bp-close">閉じる</button>';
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
    el.querySelectorAll('.bp-eff[data-effb]').forEach((b) =>
        tap(b, () => {
            botPodEffortB = b.dataset.effb;
            try {
                localStorage.setItem('breakline_bot_effort_b_v1', botPodEffortB);
            } catch (e) {}
            renderBotPodPanel();
        })
    );
    el.querySelectorAll('.bp-eff[data-eff]').forEach((b) =>
        tap(b, () => {
            botPodEffort = b.dataset.eff;
            try {
                localStorage.setItem(BOT_EFFORT_STORAGE_KEY, botPodEffort);
            } catch (e) {}
            renderBotPodPanel();
        })
    );
    tap(el.querySelector('.bp-spec'), () => {
        botPodSpectate = !botPodSpectate;
        try {
            localStorage.setItem('breakline_bot_spectate_v1', botPodSpectate ? '1' : '0');
        } catch (e) {}
        renderBotPodPanel();
    });
    tap(el.querySelector('.bp-srv'), () => {
        botPodServer = !botPodServer;
        try {
            localStorage.setItem('breakline_bot_server_v1', botPodServer ? '1' : '0');
        } catch (e) {}
        renderBotPodPanel();
    });
    el.querySelector('.bp-map').addEventListener('change', (e) => {
        botPodMap = e.target.value;
    });
    tap(el.querySelector('.bp-start'), () => {
        hideBotPodPanel();
        if (botPodServer && fullyOffline) {
            if (srvStart(botPodEffort, botPodMap, botPodEffortB || botPodEffort)) srvAttachViewer();
            return;
        }
        botMatch.mapChoice = botPodMap === 'random' ? null : botPodMap;
        startBotMatch(
            botPodEffort,
            botPodSpectate ? { spectate: true, effortB: botPodEffortB || botPodEffort } : undefined
        );
    });

    tap(el.querySelector('.bp-close'), () => hideBotPodPanel());
    ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
        el.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
    );
    document.body.appendChild(el);
    botPodState.el = el;
    return el;
}

function renderBotPodPanel() {
    const el = ensureBotPodPanel();
    el.querySelectorAll('.bp-eff[data-eff]').forEach((b) =>
        b.classList.toggle('active', b.dataset.eff === botPodEffort)
    );
    el.querySelectorAll('.bp-eff[data-effb]').forEach((b) =>
        b.classList.toggle('active', b.dataset.effb === (botPodEffortB || botPodEffort))
    );
    const sp = el.querySelector('.bp-spec');
    const srvOn = !!srv.on,
        srvOpt = !!fullyOffline;
    const asServer = srvOpt && botPodServer;
    sp.classList.toggle('active', botPodSpectate || asServer);
    sp.textContent = (botPodSpectate || asServer ? '✔ ' : '') + '観戦: AI同士を戦わせる(自分は参加しない)';
    el.querySelector('.bp-maprow').style.display = botPodSpectate || asServer ? 'flex' : 'none';

    const both = (botPodSpectate || asServer) && !srvOn;
    el.querySelector('.bp-effb-wrap').style.display = both ? 'block' : 'none';
    el.querySelector('.bp-efflabel-a').style.display = both ? 'block' : 'none';

    const sr = el.querySelector('.bp-srv');
    el.querySelector('.bp-srvrow').style.display = srvOpt && !srvOn ? 'flex' : 'none';
    el.querySelector('.bp-srvnote').style.display = srvOpt && !srvOn ? 'block' : 'none';
    sr.classList.toggle('active', botPodServer);
    sr.textContent = (botPodServer ? '✔ ' : '') + '自律的にサーバーを立てて動かす';
    for (const sel of ['.bp-efforts', '.bp-desc']) {
        const n = el.querySelector(sel);
        if (n) n.style.display = srvOn ? 'none' : '';
    }
    sp.parentNode.style.display = srvOn ? 'none' : 'flex';
    if (srvOn) el.querySelector('.bp-maprow').style.display = 'none';
    el.querySelector('.bp-start').style.display = srvOn ? 'none' : '';
    const st = el.querySelector('.bp-srvstat');
    st.style.display = srvOn ? 'block' : 'none';
    if (srvOn) {
        const [A, B] = botMatch.bots;
        const stateJa =
            { countdown: 'カウントダウン', fighting: '交戦中', roundEnd: 'ラウンド決着', matchEnd: '試合終了' }[
                srv.phase
            ] || srv.phase;
        st.innerHTML =
            '<div class="bp-srvon">● ローカルサーバー稼働中(通信なし)</div><div class="bp-srvline">' +
            (A ? A.name : '?') +
            ' <b>' +
            srv.scores.A +
            '</b> - <b>' +
            srv.scores.B +
            '</b> ' +
            (B ? B.name : '?') +
            '</div><div class="bp-srvline">' +
            (DUEL_MAP_LABEL[srv.map] || srv.map) +
            ' / ラウンド' +
            srv.roundNo +
            ' / ' +
            stateJa +
            '</div>' +
            '<div class="bp-row"><button class="bp-watch bp-spec">観戦する</button><button class="bp-stop bp-spec">サーバーを止める</button></div>';
        tapBind(st.querySelector('.bp-watch'), () => {
            hideBotPodPanel();
            srvAttachViewer();
        });
        tapBind(st.querySelector('.bp-stop'), () => {
            srvStop();
            renderBotPodPanel();
        });
    }
}

function tapBind(target, fn) {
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
}

function updateBotPodPanelState() {
    if (botPodState.shown) renderBotPodPanel();
}
setInterval(() => {
    if (botPodState.shown && srv.on) renderBotPodPanel();
}, 1000);

function showBotPodPanel() {
    if (duel.active || (botMatch.bots.length && !srv.on)) return;
    const el = ensureBotPodPanel();
    botPodState.shown = true;
    botPodState.countdownAt = 0;
    botPodState.lastTxt = null;
    renderBotPodPanel();
    el.classList.add('show');
    blExitLock();
}
window.addEventListener('keydown', (e) => {
    if (e.repeat || e.code !== 'KeyB' || gameMode !== 'lobby' || isChatTyping() || isLoadoutScreenOpen()) return;
    if (botPodState.shown) hideBotPodPanel();
    else showBotPodPanel();
});

function hideBotPodPanel() {
    if (!botPodState.el) return;
    botPodState.shown = false;
    botPodState.countdownAt = 0;
    botPodState.el.classList.remove('show');
}
