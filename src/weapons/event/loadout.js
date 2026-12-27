function chtSaveLoadout() {
    // 普通の武器とチート武器を、別々の場所へ覚える
    const o = (chtLo.normal = chtLo.normal || {});
    for (const c in currentLoadout) {
        const w = currentLoadout[c];
        if (isCheatWeapon(w)) chtLo.pick[c] = w;
        else {
            o[c] = w;
            if (chtLo.pick[c] && chtMine(chtLo.pick[c])) delete chtLo.pick[c];
        }
        if (!o[c] || isCheatWeapon(o[c])) o[c] = DEFAULT_LOADOUT[c];
    }
    try {
        localStorage.setItem(CHT_PICK_KEY, JSON.stringify(chtLo.pick));
    } catch (e) {}
    return o;
}
try {
    const p = JSON.parse(localStorage.getItem(CHT_PICK_KEY) || 'null');
    if (p) for (const c in CHT_WEAPONS) if (CHT_WEAPONS[c].includes(p[c])) chtLo.pick[c] = p[c];
} catch (e) {}
chtLo.normal = Object.assign({}, currentLoadout);

// ---------- 開催(管理者パネル) ----------
//   共通の置き場の1か所。書けるのは本物の管理者だけ(ルールの ghosts と同じ)。読み方は禁止ワード(ngWatch)と同じ
const CHT_PATH = 'rooms/_global/ghosts/cheat';
function chtApply(v) {
    const on = !!(v && v.on),
        was = chtEv.on;
    chtEv.on = on;
    if (on !== was) {
        chtSync(true);
        if (adminState.open && !isAdminPanelTyping()) renderAdminPanel();
    }
    if (on && !chtEv.told && gameMode === 'lobby' && !duel.active) {
        chtEv.told = true;
        lobbyDrinkToast('期間限定「チートランブル」開催中です');
    }
    if (!on) chtEv.told = false;
}
function chtWatch() {
    if (fullyOffline || (fbDb && fbDb.isBotLocalDb)) return;
    if (fsv.cur === 0) {
        if (chtEv.ref) return;
        try {
            chtEv.ref = fsvDb(0).ref(CHT_PATH);
            chtEv.ref.on(
                'value',
                (s) => chtApply(s.val()),
                () => {
                    chtEv.ref = null;
                }
            );
        } catch (e) {
            chtEv.ref = null;
        }
        return;
    }
    if (chtEv.ref) {
        try {
            chtEv.ref.off();
        } catch (e) {}
        chtEv.ref = null;
    }
    chtRead();
    if (!chtEv.t)
        chtEv.t = setInterval(() => {
            if (fsv.cur !== 0 && chatRef && !document.hidden) {
                chtRead();
                wvWatch();
            }
        }, 60000);
}
function chtRead() {
    if (Date.now() - chtEv.last < 20000) return;
    chtEv.last = Date.now();
    fsvRest(0, CHT_PATH)
        .then(chtApply)
        .catch(() => {});
}
function chtPanelHtml(act, sec) {
    return (
        sec('event', 'イベント', chtEv.on ? '開催中' : '開催していません') +
        '<div class="ap-hint">「チートランブル」: チート武器で戦う 1v1 と 2v2。開催すると、プレイ画面にモードが出て、みんながライム色のチート武器を使えます(射撃場でも)。赤いチート武器は管理者だけで、開催していなくても、どこでも使えます(ランク戦でも)。止めても、始まっている試合は最後まで続きます。</div>' +
        (chtEv.msg ? '<div class="ap-empty">' + adminEsc(chtEv.msg) + '</div>' : '') +
        act(
            'cht-set',
            chtEv.on ? '0' : '1',
            chtEv.on ? 'チートランブルを終了する' : 'チートランブルを開催する',
            'wide' + (chtEv.on ? ' red' : ' gold')
        ) +
        wvPanelHtml(act)
    );
}
function chtPanelAction(a, id) {
    if (a !== 'cht-set' || !adminReal()) return;
    const on = id === '1';
    if (fullyOffline || !fbAuthUid) {
        chtEv.msg = 'オンラインにつながっていません';
        return;
    }
    chtEv.msg = '保存しています…';
    fsvAuth(0)
        .then(() => hubDb().ref(CHT_PATH).set({ on, t: Date.now() }))
        .then(
            () => {
                chtEv.msg = '';
                chtApply({ on });
                adminLogPush('チートランブル: ' + (on ? '開催' : '終了'));
            },
            (e) => {
                chtEv.msg = /permission/i.test(String(e && (e.code || e.message)))
                    ? 'サーバーに断られました(管理者として認識されていません。管理者のアカウントでログインしてください)'
                    : '保存できませんでした';
                showAdminToast(chtEv.msg, 'チートランブル');
            }
        )
        .then(() => {
            if (adminState.open) renderAdminPanel();
        });
}
// プレイ画面の一番上に、開催中だけ出す段
function qmCheatRow() {
    const e = document.getElementById('pm-cheat');
    if (e) {
        e.style.display = chtEv.on ? '' : 'none';
        e.parentElement.classList.toggle('ev', !!chtEv.on);
    }
}
