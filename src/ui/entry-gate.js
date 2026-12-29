// ===== 読み込みの画面と、入口(接頭辞 gate*) =====
//   読み込みが終わったら「ゲストとして続行 / アカウントにログイン」を選ぶ。前にログインした人は、選ばずにそのまま入る
//   ロビーに出るのは、ログイン・名前・部屋への接続が全部終わってから。通信は、読み込んでいる間に先に始めておく
const LOAD_ICONS = {
    file: '<path d="M12 4v10m0 0l-4-4m4 4l4-4M5 19h14"/>',
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6L7 7m10 10l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    lobby: '<path d="M4 20V10l8-6 8 6v10M4 20h16M9 20v-6h6v6"/>',
    map: '<path d="M9 5L4 7v12l5-2 6 2 5-2V5l-5 2-6-2zm0 0v12m6-10v12"/>',
    photo: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.4"/>',
    sound: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    done: '<path d="M5 13l4.5 4.5L19 7"/>',
};
const loadHop = { key: '', gun: 0, t: 0 };
function loadIconKey(s) {
    return /完了/.test(s)
        ? 'done'
        : /武器/.test(s)
          ? 'gun'
          : /ライ/.test(s)
            ? 'light'
            : /ロビー/.test(s)
              ? 'lobby'
              : /音/.test(s)
                ? 'sound'
                : /投票/.test(s)
                  ? 'photo'
                  : /マップ|読み込み中 ?\(/.test(s)
                    ? 'map'
                    : 'file';
}
function loadIconSet(k) {
    const el = document.getElementById('load-icon');
    if (!el) return;
    const guns = Object.keys(WEAPON_SLOT_ICONS),
        body = k === 'gun' ? WEAPON_SLOT_ICONS[guns[loadHop.gun++ % guns.length]] : LOAD_ICONS[k];
    el.innerHTML =
        k === 'gun' && /<svg/.test(body)
            ? body
            : '<svg viewBox="0 0 24 24" class="' + (k === 'gun' ? 'gun' : 'ln') + '">' + body + '</svg>';
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
}
// 1歩ごとに、武器を準備している間は次の武器に替わる
loadHop.t = setInterval(() => {
    if (loadHop.key === 'gun') loadIconSet('gun');
}, 680);

const gate = { on: true, peek: null, auth: null, note: '', reveal: null, done: false };
const gateEl = document.getElementById('gate');
// 前のログインが残っているか
function gatePrepare() {
    if (fullyOffline) return;
    gate.peek = withTimeout(
        new Promise((res) => {
            const un = accAuth().onAuthStateChanged(
                (u) => {
                    un();
                    res(u && !u.isAnonymous ? u.displayName || accLs('breakline_acc_name_v1') || '' : null);
                },
                () => res(null)
            );
        }),
        5000
    ).catch(() => null);
    gateAuth().then(
        () => {
            gateEl.querySelector('.gate-name').textContent = localPlayerName;
        },
        () => {}
    ); // 名前が使えなくて替わっていたら、表示も合わせる
}
function gateAuth() {
    return (
        gate.auth ||
        (gate.auth = ensureFirebaseAuth().catch((e) => {
            gate.auth = null;
            throw e;
        }))
    );
}
function gateView(v, text) {
    // choose=選ぶ / wait=通信中 / fail=つながらない
    gateEl.className = 'show ' + v;
    const t = gateEl.querySelector('.gate-msg');
    if (t) t.textContent = text || '';
}
function gateOpen() {
    clearInterval(loadHop.t);
    if (!IS_IOS_DEVICE) vwWarm(); // iOSは、ロードアウトを開いた時に作る
    try {
        skipHiddenMapMatrices();
    } catch (e) {
        console.warn(e);
    }
    if (fullyOffline) {
        gateEnter();
        return;
    }
    setTimeout(() => {
        loadingBarWrap.classList.add('out');
        startOverlay.classList.add('gate');
    }, 350);
    (gate.peek || Promise.resolve(null)).then((nm) => {
        if (nm === null) {
            gateChoose('');
            return;
        }
        gateGo((nm ? nm + ' で' : '') + 'ログインしています', true);
    });
}
function gateChoose(msg) {
    gateEl.querySelector('.gate-name').textContent = localPlayerName;
    gateView('choose', msg);
}
// つなぎ終わるのを待って、部屋に入り、在室の一覧が届いたらロビーへ
function gateGo(text, member) {
    const run = (gate.run = {});
    gateView('wait', text);
    const live = () => gate.run === run && gate.on && !ban.on;
    const slow = setTimeout(() => {
        if (live())
            gateView('fail', fsv.full ? 'サーバーが満員です。空いたら自動で入ります' : '通信に時間がかかっています');
    }, 14000);
    gateAuth().then(
        () => {
            if (!live()) return;
            if (member && !acc.aid) {
                clearTimeout(slow);
                gate.run = null;
                gateChoose('もう一度ログインしてください');
                return;
            }
            if (accMigNeed()) {
                clearTimeout(slow);
                gate.run = null;
                gateChoose('');
                accOpen('mig');
                return;
            }
            gateView('wait', 'ロビーに入っています');
            if (!currentRoomId) connectToRoom(MAIN_LOBBY_ID);
            const wait = () => {
                if (!live()) {
                    clearTimeout(slow);
                    return;
                }
                if (currentRoomId && presenceCount > 0) {
                    clearTimeout(slow);
                    gateEnter();
                } else setTimeout(wait, 80);
            };
            wait();
        },
        () => {
            clearTimeout(slow);
            if (live()) {
                gateView('fail', '通信できませんでした。自動でもう一度試します');
                setTimeout(() => {
                    if (live()) gateGo(text, member);
                }, 6000);
            }
        }
    );
}
function gateEnter() {
    if (gate.done) return;
    gate.done = true;
    gate.on = false;
    gate.run = null;
    accCloseForce();
    for (const k in keys) keys[k] = false;
    gateEl.classList.remove('show');
    finishLoadingAndEnterGame();
    setTimeout(() => {
        gateEl.remove();
        if (gate.reveal) gate.reveal();
        if (gate.note) {
            lobbyDrinkToast(gate.note);
            appendChatLine('', gate.note, 'system');
        }
    }, 1000);
}
// ログインの画面で入り終わったら、そのまま進む。BANの画面からつなぎ直した時は、もう部屋にいるのでそのまま出る
setInterval(() => {
    if (gate.on && !gate.run && !ban.on && currentRoomId && presenceCount > 0) {
        gateEnter();
        return;
    }
    if (gate.on && !gate.run && acc.aid && !acc.formBusy && !accMigNeed() && gateEl.classList.contains('choose')) {
        accCloseForce();
        gateGo('おかえりなさい、' + acc.name + 'さん');
    }
}, 150);
gateEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gate]');
    if (!b || !gate.on) return;
    const a = b.dataset.gate;
    if (a === 'guest') gateGo('ゲストで入っています');
    else if (a === 'login' || a === 'reg') {
        // 通信の用意ができてから開く
        const run = (gate.run = {});
        gateView('wait', '準備しています');
        withTimeout(gateAuth(), 14000).then(
            () => {
                if (gate.run !== run) return;
                gate.run = null;
                gateChoose('');
                if (!acc.aid) {
                    accOpen(a);
                    const f = acc.el.querySelector('.acc-form input');
                    if (f && !isMobileDevice()) f.focus();
                }
            },
            () => {
                if (gate.run === run) gateView('fail', '通信できませんでした');
            }
        );
    } else if (a === 'retry') {
        if (currentRoomId && !presenceCount) {
            try {
                leaveCurrentRoom();
            } catch (x) {}
            currentRoomId = null;
        }
        gateGo('もう一度つないでいます');
    } else if (a === 'back') {
        gate.run = null;
        gateChoose('');
    } else if (a === 'force') gateEnter(); // つながったら、後から自動で部屋に入る
});
for (const t of ['mousedown', 'pointerdown', 'touchstart', 'touchmove'])
    gateEl.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
// 入口にいる間は、キーをゲームへ渡さない(ボタンと入力欄はそのまま使える)
window.addEventListener(
    'keydown',
    (e) => {
        if (gate.on && !(e.target.closest && e.target.closest('#acc-overlay'))) {
            if (e.key === 'Escape') accClose();
            e.stopImmediatePropagation();
        }
    },
    true
);

runStartupWarmup(() => waitForInitialAssets(gateOpen));
setTimeout(gatePrepare, 0); // このファイルの残りを読み終わってから

function hudU() {
    return Math.max(1, Math.min(1.5, Math.min(innerWidth, innerHeight) * 0.00183));
} // style.css の --u と同じ
