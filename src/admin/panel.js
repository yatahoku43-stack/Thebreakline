const ADMIN_GENRES = [
    { id: 'staff', label: '連絡' },
    { id: 'combat', label: '戦闘' },
    { id: 'move', label: '移動' },
    { id: 'view', label: '視覚' },
    { id: 'self', label: '自分' },
    { id: 'notice', label: '告知' },
    { id: 'all', label: '全員' },
    { id: 'players', label: '個人' },
    { id: 'match', label: '試合' },
    { id: 'event', label: 'イベント' },
    { id: 'ban', label: 'BAN' },
    { id: 'ng', label: '禁止語' },
    { id: 'crp', label: '死体撃ち' },
    { id: 'sweep', label: '掃除' },
    { id: 'gem', label: 'ジェム' },
    { id: 'mod', label: 'モデ' },
    { id: 'blog', label: '担当' },
    { id: 'dm', label: 'DM' },
    { id: 'qa', label: 'Q&amp;A' },
    { id: 'log', label: '記録' },
];
let adminPanelBuilt = false;
let adminDmTarget = null;
let adminPanelPressing = false;
function buildAdminPanel() {
    if (adminPanelBuilt) return;
    adminPanelBuilt = true;
    getAdminBadgeMaterial();
    const btn = document.createElement('div');
    btn.id = 'admin-panel-btn';
    btn.title = '管理者パネル';
    btn.innerHTML = '<img alt="">';
    btn.querySelector('img').src = adminBadgeDataUrl;
    document.body.appendChild(btn);
    const panel = document.createElement('div');
    panel.id = 'admin-panel';
    panel.innerHTML =
        '<div class="ap-head"><img alt="" src="' +
        adminBadgeDataUrl +
        '"><span>ADMIN</span>' +
        '<button class="ap-close" data-act="close" title="閉じる">&lsaquo;</button></div>' +
        '<div class="ap-nav">' +
        ADMIN_GENRES.map((g) => '<button data-act="jump" data-id="' + g.id + '">' + g.label + '</button>').join('') +
        '</div>' +
        '<div id="ap-body"></div>';
    document.body.appendChild(panel);
    const toggle = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setAdminPanelOpen(!adminState.open);
    };
    btn.addEventListener('click', toggle);

    panel.addEventListener('click', (e) => {
        const t = e.target.closest('[data-act]');
        if (!t) return;
        e.preventDefault();
        onAdminPanelAction(t.getAttribute('data-act'), t.getAttribute('data-id'));
    });
    panel.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && e.target.classList.contains('admin-input')) {
            onAdminPanelAction(e.target.getAttribute('data-send') || 'dm-send', e.target.getAttribute('data-id'));
        }
        e.stopPropagation();
    });
    panel.addEventListener('pointerdown', () => {
        adminPanelPressing = true;
    });
    window.addEventListener('pointerup', () => {
        adminPanelPressing = false;
    });

    const body = panel.querySelector('#ap-body');
    body.addEventListener('scroll', updateAdminNavActive, { passive: true });
    setInterval(() => {
        if (adminState.open && !isAdminPanelTyping() && !adminPanelPressing) renderAdminPanel();
    }, 1000);
}

function updateAdminNavActive() {
    const body = document.getElementById('ap-body');
    if (!body) return;
    let cur = ADMIN_GENRES[0].id;
    for (const g of ADMIN_GENRES) {
        const sec = body.querySelector('[data-genre="' + g.id + '"]');
        if (sec && sec.offsetTop - body.offsetTop <= body.scrollTop + 8) cur = g.id;
    }
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4) cur = ADMIN_GENRES[ADMIN_GENRES.length - 1].id;
    document
        .querySelectorAll('#admin-panel .ap-nav button')
        .forEach((b) => b.classList.toggle('on', b.getAttribute('data-id') === cur));
}

function isAdminPanelTyping() {
    const a = document.activeElement;
    return !!(a && a.classList && a.classList.contains('admin-input'));
}

function setAdminPanelOpen(open) {
    adminState.open = !!open && isStaff();
    const panel = document.getElementById('admin-panel');
    const btn = document.getElementById('admin-panel-btn');
    if (panel) panel.classList.toggle('open', adminState.open);
    if (btn) btn.classList.toggle('open', adminState.open);
    document.body.classList.toggle('admin-panel-open', adminState.open);
    if (adminState.open) {
        renderAdminPanel();
        blExitLock();
    }
}

function syncAdminPanelVisibility() {
    if (isStaff()) buildAdminPanel();
    const btn = document.getElementById('admin-panel-btn');
    if (btn) {
        btn.style.display = isStaff() ? 'flex' : 'none';
        btn.classList.toggle('mod', localMod);
        btn.title = localMod ? 'モデレーターパネル' : '管理者パネル';
        btn.querySelector('img').src = localMod ? modIconUrl() : adminBadgeDataUrl;
    }
    const pn = document.getElementById('admin-panel');
    if (pn) {
        pn.classList.toggle('mod', localMod);
        pn.querySelector('.ap-head img').src = localMod ? modIconUrl() : adminBadgeDataUrl;
        pn.querySelector('.ap-head span').textContent = localMod ? 'MODERATOR' : 'ADMIN';
        document.getElementById('ap-body').innerHTML = '';
    }
    if (!isStaff()) setAdminPanelOpen(false);
}

function adminEsc(s) {
    return String(s).replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
}

// Q&A。モデレーターは、まだ答えの無い質問に答えるのと、自分の回答の書き直しだけ(消せない)
function qaMayAnswer(v) {
    return !localMod || !v.a || v.an === localPlayerName;
}

function qaPanelHtml(act, sec, input) {
    const qaList = qaAdminEntries();
    const qaOpen = qaList.filter((e) => !e.v.a).length;
    let h = sec('qa', 'Q&amp;A', qaList.length ? '未回答 ' + qaOpen + ' / 全' + qaList.length + '件' : '');
    if (!qaList.length) h += '<div class="ap-empty">質問はまだ届いていない</div>';
    for (const e of qaList) {
        const key = e.uid + '/' + e.id;
        h +=
            '<div class="ap-row"><span class="ap-name">' +
            adminEsc(e.v.n || '名無し') +
            ' <small>' +
            adminEsc(qaTimeLabel(e.v.ts)) +
            '</small></span>' +
            '<div class="ap-qa-q">' +
            adminEsc(e.v.q || '') +
            '</div>' +
            (e.v.a
                ? '<div class="ap-qa-a">' +
                  adminEsc(e.v.a) +
                  ' <small>' +
                  adminEsc((e.v.an || '') + ' ' + qaTimeLabel(e.v.at)) +
                  '</small></div>'
                : '') +
            (qaMayAnswer(e.v)
                ? input(
                      key,
                      'qa-answer',
                      e.v.a ? '回答を書き直す(Enterで送信)' : '回答を書く(Enterで送信)',
                      QA_ANSWER_MAX
                  )
                : '') +
            (localMod ? '' : act('qa-del', key, '質問を消す', 'wide red')) +
            '</div>';
    }
    return h;
}

function renderAdminPanel() {
    const body = document.getElementById('ap-body');
    if (!body || !adminState.open) return;
    const tog = (key, label, desc) =>
        '<button class="ap-toggle' +
        (adminState[key] ? ' on' : '') +
        '" data-act="toggle-' +
        key +
        '"><span class="ap-dot"></span><span><b>' +
        label +
        '</b><small>' +
        desc +
        '</small></span></button>';
    const act = (a, id, label, cls) =>
        '<button class="ap-btn' +
        (cls ? ' ' + cls : '') +
        '" data-act="' +
        a +
        '" data-id="' +
        adminEsc(id) +
        '">' +
        label +
        '</button>';

    const sw = (a, id, label) => {
        const on = !!adminSentOf(id)[a];
        return act('sw-' + a, id, label + (on ? ' OFF' : ' ON'), on ? 'on' : '');
    };
    const sec = (genre, title, small) =>
        '<div class="ap-sec" data-genre="' +
        genre +
        '">' +
        title +
        (small ? ' <small>' + small + '</small>' : '') +
        '</div>';
    const input = (id, send, ph, max) =>
        '<div class="ap-dm"><input class="admin-input" data-id="' +
        adminEsc(id) +
        '" data-send="' +
        send +
        '" maxlength="' +
        (max || 200) +
        '" placeholder="' +
        ph +
        '">' +
        act(send, id, '送信', 'blue') +
        '</div>';
    const badgeTog =
        '<div class="ap-toggles"><button class="ap-toggle' +
        (adminBadgeHide ? '' : ' on') +
        '" data-act="badge"><span class="ap-dot"></span><span><b>管理者バッジ</b><small>' +
        (adminBadgeHide ? '隠している' : 'みんなに見えている') +
        '</small></span></button></div>';
    if (!localIsAdmin) {
        document.querySelectorAll('#admin-panel .ap-nav button').forEach((b) => {
            b.style.display = MOD_GENRES.includes(b.getAttribute('data-id')) ? '' : 'none';
        });
        const top = body.scrollTop;
        body.innerHTML = modPanelHtml(act, sec, input);
        body.scrollTop = top;
        updateAdminNavActive();
        return;
    }
    let h = stfPanelHtml(act, sec);

    h +=
        sec('combat', '戦闘') +
        '<div class="ap-toggles">' +
        tog('god', 'ゴッドモード', 'ダメージ・落下死なし') +
        tog('oneshot', 'ワンパン', '自分の攻撃が全部即死') +
        tog('aimbot', 'エイム超強化', 'PCでも効く・頭へ吸い付く') +
        tog('infAmmo', '無限弾', 'リロード不要・爆弾/燃料も') +
        tog('nospread', 'ノースプレッド', '弾が散らばらない') +
        tog('regen', '自動回復', 'HP+' + ADMIN_REGEN_PER_SEC + '/秒') +
        '</div>';

    h +=
        sec('move', '移動') +
        '<div class="ap-toggles">' +
        tog('fly', '飛行', 'Space上昇 / Shift下降') +
        tog('noclip', '壁抜け', '飛行中は壁をすり抜ける') +
        tog('speed', '高速移動', '移動速度×' + ADMIN_SPEED_MUL) +
        tog('jump', 'スーパージャンプ', 'ジャンプ力×' + ADMIN_JUMP_MUL) +
        tog('airJump', '空中ジャンプ', '空中で何回でも跳べる') +
        tog('lowgrav', '低重力', '重力×' + ADMIN_LOWGRAV_MUL) +
        tog('clickTp', '視線TP', 'Xキーで見ている所へ') +
        '</div>';
    const wp = adminWaypoints[gameMode];
    h +=
        '<div class="ap-acts">' +
        act('tp-aim', '', '視線の先へ', 'blue') +
        act('wp-save', '', '地点を保存') +
        act('wp-go', '', wp ? '保存地点へ' : '(未保存)', wp ? 'blue' : '') +
        act('launch', localPlayerId, '吹っ飛ぶ') +
        '</div>';

    h +=
        sec('view', '視覚') +
        '<div class="ap-toggles">' +
        tog('esp', 'ESP', '壁越しに名前・HP・距離') +
        tog('hitbox', '当たり判定表示', '頭=赤 / 胴=黄') +
        tog('invis', '透明', '他の人から見えない') +
        tog('coords', '座標表示', '位置と向きを画面に') +
        '</div>';

    h +=
        sec('self', '自分', 'HP ' + Math.round(pvp.hp) + ' / ' + pvp.maxHp) +
        badgeTog +
        '<div class="ap-acts">' +
        act('kill', localPlayerId, 'キル', 'red') +
        act('hp+', localPlayerId, 'HP+50') +
        act('hp-', localPlayerId, 'HP−50') +
        act('heal', localPlayerId, '全回復') +
        act('ammo', localPlayerId, '弾丸復活') +
        act('unfx', '', '効果を解除') +
        act('all-off', '', '全部OFF', 'red') +
        act('toast-test', '', '通知テスト') +
        '</div>';

    h += sec('notice', '告知', '画面上部のバー(他の人は縮められる)');
    for (const col in ADMIN_BANNER_COLORS) {
        const b = adminBanners[col];
        h +=
            '<div class="ap-banner-row ab-' +
            col +
            '"><span class="ap-bn">' +
            ADMIN_BANNER_COLORS[col] +
            '</span>' +
            (b
                ? '<span class="ap-bcur">' + adminEsc(b.m) + '</span>' + act('banner-clear', col, '消す', 'red')
                : '<span class="ap-bcur empty">(出していない)</span>') +
            '</div>' +
            input(col, 'banner-send', ADMIN_BANNER_COLORS[col] + 'のバーに出す文(Enterで表示)', 160);
    }
    h += bnlHtml(act);
    h += act('announce', '*', 'アナウンス(全員の画面の真ん中に大きく5秒)', 'wide gold');
    if (adminDmTarget === '*') h += input('*', 'dm-send', 'アナウンス(Enterで送信)');

    const ids = Object.keys(remotePlayers).sort();
    const here = ids.filter((id) => remotePlayers[id].remoteGameMode === gameMode);
    h += sec('all', '全員', '同じ場所の' + here.length + '人');
    {
        h +=
            '<div class="ap-acts">' +
            act('all-bring', '', '全員呼ぶ', 'blue') +
            act('all-kill', '', '全員キル', 'red') +
            act('all-heal', '', '全員回復') +
            act('all-ammo', '', '全員弾丸') +
            act('all-freeze', '', '全員停止') +
            act('all-unfreeze', '', '停止解除') +
            act('all-launch', '', '全員吹飛') +
            act('all-blind', '', '全員目潰') +
            act('all-disarm', '', '全員封印') +
            act('all-spin', '', '全員ぐるぐる') +
            act('all-slow', '', '全員鈍足') +
            act('all-invert', '', '全員反転') +
            act('all-drain', '', '全員弾切れ', 'red') +
            act('all-lowgrav', '', '全員低重力') +
            act('all-highgrav', '', '重力戻す') +
            act('all-nuke', '', '全員爆破', 'red') +
            '</div>';
    }

    h += sec('players', '個人', ids.length + '人');
    if (!ids.length)
        h +=
            '<div class="ap-empty">' +
            (adminGhost.active ? '試合にプレイヤーがいません' : '同じ場所に他のプレイヤーがいません') +
            '</div>';
    for (const id of ids) {
        const e = remotePlayers[id];
        const m = remoteMeta[id] || {};
        const where = { lobby: 'ロビー', arena: '射撃場', duelArena: 'デュエル' }[e.remoteGameMode] || '';
        const hp = typeof m.hp === 'number' ? ' HP ' + m.hp : '';
        const dist =
            e.mesh && e.remoteGameMode === gameMode
                ? ' ' + player.position.distanceTo(e.mesh.position).toFixed(0) + 'm'
                : '';
        h +=
            '<div class="ap-row"><span class="ap-name">' +
            adminEsc(e.name || id) +
            (m.ad ? ' <em>ADMIN</em>' : m.mo ? ' <em style="color:#3fe6ff">MOD</em>' : '') +
            ' <small>' +
            where +
            hp +
            dist +
            '</small></span>';
        {
            h +=
                '<div class="ap-acts">' +
                act('tp', id, 'TP') +
                act('bring', id, 'Bring') +
                act('kill', id, 'キル', 'red') +
                act('hp+', id, 'HP+50') +
                act('hp-', id, 'HP−50') +
                act('ammo', id, '弾丸') +
                sw('aim', id, 'AIM') +
                act('dm', id, 'DM') +
                '</div>';
            if (adminExpanded === id) {
                h +=
                    '<div class="ap-acts more">' +
                    sw('freeze', id, '停止') +
                    act('launch', id, '吹っ飛ばす') +
                    act('blind', id, '目潰し') +
                    act('disarm', id, '武器封印') +
                    act('spin', id, 'ぐるぐる') +
                    act('slow', id, '鈍足') +
                    act('invert', id, '操作反転') +
                    act('drain', id, '弾切れ') +
                    act('nuke', id, '爆破', 'red') +
                    act('heal', id, '全回復') +
                    act('kick', id, 'キック・BAN', 'red') +
                    sw('lowgrav', id, '低重力') +
                    sw('god', id, 'ゴッド') +
                    sw('fly', id, '飛行') +
                    sw('speed', id, '高速') +
                    (localMini ? '' : sw('vcard', id, 'ビジターカード')) +
                    act('more', id, '閉じる') +
                    '</div>';
            } else {
                h += act('more', id, 'その他の操作 ▼', 'wide');
            }
            if (adminDmTarget === id) h += input(id, 'dm-send', 'メッセージ(Enterで送信)');
        }
        h += '</div>';
    }

    h += sec('match', '試合');
    if (adminGhost.active) {
        h +=
            '<div class="ap-empty">ゴーストで観戦中(' +
            (adminGhost.visible ? 'おばけの姿が相手に見えています' : '相手からは見えません') +
            ')</div>' +
            act(
                'ghost-vis',
                '',
                adminGhost.visible ? '姿を隠す' : '姿を見せる(半透明のおばけ)',
                'wide ' + (adminGhost.visible ? 'gold' : 'blue')
            ) +
            act('ghost-stop', '', 'ゴーストをやめてロビーへ', 'wide red');
    } else {
        h += act('ghost-list', '', '進行中の試合を探す', 'wide') + '<div id="ap-ghost-list"></div>';
    }

    h += chtPanelHtml(act, sec) + banPanelHtml(act, sec) + ngPanelHtml(act, sec);

    h +=
        sec('sweep', '掃除', '両方のサーバー') +
        '<div class="ap-empty">' +
        adminEsc(
            adminSweep.msg ||
                '5分以上反応が無い人の残りもの(人数・名前・姿・古い試合の部屋)を消す。今いる人とアカウントは消えない'
        ) +
        '</div>' +
        '<div class="ap-empty">' +
        adminEsc(adminSweep.who || '') +
        '</div>' +
        act('who', '', '今だれを数えているか見る', 'wide') +
        act('sweep', '', adminSweep.on ? '掃除中…' : '今すぐ掃除する', 'wide' + (adminSweep.on ? '' : ' blue'));

    if (localMini) {
        h =
            stfPanelHtml(act, sec) +
            sec('move', '移動') +
            '<div class="ap-toggles">' +
            tog('fly', '飛行', 'Space上昇 / Shift下降') +
            '</div>' +
            sec('self', '自分') +
            badgeTog +
            sec('notice', '告知', '画面上部のバー(他の人は縮められる)');
        for (const col in ADMIN_BANNER_COLORS)
            h +=
                '<div class="ap-banner-row ab-' +
                col +
                '"><span class="ap-bn">' +
                ADMIN_BANNER_COLORS[col] +
                '</span>' +
                (adminBanners[col]
                    ? '<span class="ap-bcur">' +
                      adminEsc(adminBanners[col].m) +
                      '</span>' +
                      act('banner-clear', col, '消す', 'red')
                    : '<span class="ap-bcur empty">(出していない)</span>') +
                '</div>' +
                input(col, 'banner-send', ADMIN_BANNER_COLORS[col] + 'のバーに出す文(Enterで表示)', 160);
        h += bnlHtml(act) + banPanelHtml(act, sec);
    }
    document.querySelectorAll('#admin-panel .ap-nav button').forEach((b) => {
        b.style.display = localMini && !MINI_GENRES.includes(b.getAttribute('data-id')) ? 'none' : '';
    });
    if (!localMini)
        h +=
            sec('gem', 'ジェム', gem.adm.n ? '注文 ' + gem.adm.n + '件' : '') +
            act(
                'gem-open',
                '',
                'ショップの管理を開く(注文・渡す・プロモコード)' + (gem.adm.n ? ' 申請' + gem.adm.n : ''),
                'wide blue'
            ) +
            modAdmHtml(act, sec) +
            modLogHtml(act, sec) +
            crpPanelHtml(act, sec) +
            dmaPanelHtml(act, sec);
    h += qaPanelHtml(act, sec, input);

    h +=
        sec('log', '記録', '新しい順') +
        (adminLog.length
            ? '<div class="ap-log">' +
              adminLog.map((l) => '<div>' + adminEsc(l) + '</div>').join('') +
              '</div>' +
              act('log-clear', '', '記録を消す', 'wide')
            : '<div class="ap-empty">まだ何もしていません</div>');
    const keepScroll = body.scrollTop;
    const ghostList = document.getElementById('ap-ghost-list');
    const ghostHtml = ghostList ? ghostList.innerHTML : '';
    const dl = document.getElementById('dma-log'),
        dlTop = dl && dl.scrollHeight - dl.scrollTop - dl.clientHeight > 8 ? dl.scrollTop : 1e6;
    body.innerHTML = h;
    body.scrollTop = keepScroll;
    {
        const l = document.getElementById('dma-log');
        if (l) l.scrollTop = dlTop;
    }
    const gl = document.getElementById('ap-ghost-list');
    if (gl && ghostHtml) gl.innerHTML = ghostHtml;
    updateAdminNavActive();
    if (adminDmTarget) {
        const inp = body.querySelector('.admin-input[data-send="dm-send"]');
        if (inp) inp.focus();
    }
}
const adminSweep = { on: false, msg: '', who: '' };
function adminWhoRun() {
    if (fullyOffline || !fbAuthUid) {
        adminSweep.who = 'オンラインにつながっていません';
        return;
    }
    adminSweep.who = '調べています…';
    Promise.all(
        FSV_PLAY.map((i) => [FB_SERVERS[i], i]).map(([s, i]) =>
            fsvCount(i).then((n) =>
                n === null
                    ? s.name + ': 見られません'
                    : fsvRest(i, 'rooms/' + MAIN_LOBBY_ID + '/presence')
                          .catch(() => null)
                          .then((P) => {
                              const nm = {};
                              Object.values(P || {}).forEach((m) => {
                                  if (m && m.u) nm[m.u] = m.nm || '';
                              });
                              const st = fsv.st[i];
                              return (
                                  s.name +
                                  ': ' +
                                  n +
                                  '人' +
                                  (n
                                      ? '(' +
                                        st.who
                                            .slice(0, 40)
                                            .map(
                                                (u) =>
                                                    nm[u] ||
                                                    (u === st.uid ? localPlayerName : '試合中 ' + u.slice(0, 4))
                                            )
                                            .join('、') +
                                        ')'
                                      : '') +
                                  (st.idle ? ' / 数えていない放置・裏・前の版 ' + st.idle + '人' : '') +
                                  (st.by ? ' ※ルールが古いので名前で数えています' : '')
                              );
                          })
            )
        )
    )
        .then(
            (l) => {
                adminSweep.who = l.join('  ');
                syncServerSettingUi();
            },
            () => {
                adminSweep.who = '調べられませんでした';
            }
        )
        .then(() => {
            if (adminState.open) renderAdminPanel();
        });
}

function adminSweepRun() {
    if (adminSweep.on || !localIsAdmin) return;
    if (fullyOffline || !fbAuthUid || typeof firebase === 'undefined') {
        adminSweep.msg = 'オンラインにつながっていません';
        return;
    }
    adminSweep.on = true;
    adminSweep.msg = 'GASに頼みました。1分ほどかかります';
    let ref = null,
        t = null;
    const ts = Math.round(fsvNow()),
        keep = setInterval(hubTouch, 30000);
    const end = (m) => {
        clearTimeout(t);
        clearInterval(keep);
        if (ref) {
            ref.off('value', on);
            ref.remove().catch(() => {});
        }
        adminSweep.on = false;
        adminSweep.msg = m;
        showAdminToast(m, '掃除');
        adminLogPush('掃除: ' + m);
        if (adminState.open) renderAdminPanel();
    };
    const on = (s) => {
        const v = s.val();
        if (!v || v.ts !== ts || !v.done) return;
        end(
            (v.n
                ? 'もういない人 ' + (v.p || 0) + '人・残りもの ' + v.n + '件を消しました'
                : '消すものはありませんでした') + (v.e ? '(' + v.e + 'つのサーバーは失敗)' : '')
        );
        syncServerSettingUi();
    };
    t = setTimeout(
        () => end('GASから返事がありません。rank.gs が新しい版か、1分ごとのトリガーが動いているか確かめてください'),
        150000
    );
    fsvAuth(0)
        .then(() => {
            ref = hubDb().ref(SEC.path + '/sweep');
            return ref.set({ ts });
        })
        .then(() => {
            ref.on('value', on);
            rankPing();
        })
        .catch((e) =>
            end(
                /permission/i.test(String(e && (e.code || e.message)))
                    ? 'サーバーに断られました(管理者として認識されていないかも)'
                    : '頼めませんでした'
            )
        );
}
const MINI_GENRES = ['staff', 'move', 'self', 'notice', 'ban', 'qa', 'log'],
    MINI_ACTS = [
        'close',
        'jump',
        'badge',
        'toggle-fly',
        'banner-send',
        'banner-clear',
        'bnl-load',
        'bnl-more',
        'qa-answer',
        'qa-del',
        'log-clear',
    ];
function onAdminPanelAction(a, id) {
    if (a === 'stf-open') {
        stfOpen();
        return;
    }
    if (a.startsWith('ban-') && isStaff()) {
        banPanelAction(a, id);
        return;
    }
    if (!localIsAdmin && !(localMod && MOD_ACTS.includes(a))) return;
    if (localMini && !MINI_ACTS.includes(a)) return;
    if (a.startsWith('dmx-')) {
        dmaAction(a, id);
        return;
    }
    if (a === 'mod-page') {
        recOpen();
        return;
    }
    if (a === 'gem-open') {
        if (!adminReal()) return;
        if (duel.active || gameMode !== 'lobby') {
            showAdminToast('ロビーで開けます', 'ジェム');
            return;
        }
        gmsOpen();
        gmsAct('tab:adm');
        return;
    }
    if (a.startsWith('blog-')) {
        modLogAction(a, id);
        return;
    }
    if (a === 'bnl-load') {
        bnlLoad();
        return;
    }
    if (a === 'bnl-more') {
        bnl.all = !bnl.all;
        renderAdminPanel();
        return;
    }
    if (a.startsWith('mod-')) {
        modAdmAction(a, id);
        return;
    }
    if (a.startsWith('crp-')) {
        crpAction(a, id);
        return;
    }
    if (a === 'jump') {
        const body = document.getElementById('ap-body');
        const secEl = body && body.querySelector('[data-genre="' + id + '"]');
        if (secEl) body.scrollTop = secEl.offsetTop - body.offsetTop - 2;
        updateAdminNavActive();
        return;
    }
    if (a.indexOf('toggle-') === 0) {
        const key = a.slice(7);
        if (key in adminState && key !== 'open') {
            adminState[key] = !adminState[key];
            if (key === 'fly' || key === 'lowgrav') state.velocityY = Math.min(state.velocityY, 0);
            if (key === 'oneshot') publishPresenceMeta();
            adminLogPush('自分: ' + key + (adminState[key] ? ' ON' : ' OFF'));
        }
        renderAdminPanel();
        return;
    }
    if (a.indexOf('wv-') === 0) {
        wvPanelAction(a, id);
        renderAdminPanel();
        return;
    }
    if (a.indexOf('cht-') === 0) {
        chtPanelAction(a, id);
        renderAdminPanel();
        return;
    }
    if (a.indexOf('ng-') === 0) {
        ngPanelAction(a, id);
        renderAdminPanel();
        return;
    }
    if (a.indexOf('sw-') === 0) {
        const c = a.slice(3);
        const st = adminSentOf(id);
        st[c] = !st[c];
        sendAdminCommand(id, { c, v: st[c] ? 1 : 0 });
        adminLogPush(adminTargetName(id) + ' ← ' + adminCmdLabel({ c, v: st[c] }));
        renderAdminPanel();
        return;
    }

    const one = (cmd) => {
        sendAdminCommand(id, cmd);
        if (id !== localPlayerId) adminLogPush(adminTargetName(id) + ' ← ' + adminCmdLabel(cmd));
    };

    const all = (cmd) => {
        const n = sendAdminCommandToAll(cmd);
        adminLogPush('全員(' + n + '人) ← ' + adminCmdLabel(cmd));
        return n;
    };
    switch (a) {
        case 'close':
            setAdminPanelOpen(false);
            return;
        case 'badge':
            setAdminBadgeHide(!adminBadgeHide);
            adminLogPush('自分: バッジ ' + (adminBadgeHide ? '非表示' : '表示'));
            break;
        case 'kill':
            one({ c: 'kill' });
            break;
        case 'hp+':
            one({ c: 'hp', v: ADMIN_HP_STEP });
            break;
        case 'hp-':
            one({ c: 'hp', v: -ADMIN_HP_STEP });
            break;
        case 'heal':
            one({ c: 'hp', v: 9999 });
            break;
        case 'ammo':
            one({ c: 'ammo' });
            break;
        case 'tp':
            adminTeleportTo(id);
            adminLogPush(adminTargetName(id) + ' の所へTP');
            break;
        case 'tp-aim':
            adminTeleportToAim();
            break;
        case 'bring':
            adminBring(id);
            adminLogPush(adminTargetName(id) + ' を呼び寄せ');
            break;
        case 'launch':
        case 'blind':
        case 'disarm':
        case 'spin':
        case 'slow':
        case 'invert':
        case 'drain':
            one({ c: a });
            break;
        case 'nuke':
            if (remotePlayers[id] && remotePlayers[id].mesh)
                explodeGrenade(remotePlayers[id].mesh.position.clone(), localPlayerId, false, true);
            one({ c: 'nuke' });
            break;
        case 'kick':
            banPick(id);
            onAdminPanelAction('jump', 'ban');
            return;
        case 'unfx':
            adminFx.frozen = false;
            adminFx.disarmUntil = 0;
            adminFx.spinUntil = 0;
            adminFx.slowUntil = 0;
            adminFx.invertUntil = 0;
            flashBlind.hold = 0;
            flashBlind.fade = 0;
            break;
        case 'all-off':
            for (const k in adminState) if (k !== 'open') adminState[k] = false;
            publishPresenceMeta();
            adminLogPush('自分: 全部OFF');
            break;
        case 'toast-test':
            showAdminToast('通知のテストです', '管理者パネル');
            break;
        case 'wp-save':
            adminWaypoints[gameMode] = {
                x: player.position.x,
                y: player.position.y,
                z: player.position.z,
                yaw: state.yaw,
            };
            showAdminToast('今の地点を保存しました');
            break;
        case 'wp-go': {
            const w = adminWaypoints[gameMode];
            if (w) {
                player.position.set(w.x, w.y, w.z);
                state.yaw = w.yaw;
                state.velocityY = 0;
            }
            break;
        }
        case 'more':
            adminExpanded = adminExpanded === id ? null : id;
            break;
        case 'all-bring':
            showAdminToast(adminBringAll() + '人を呼び寄せました');
            adminLogPush('全員を呼び寄せ');
            break;
        case 'all-kill':
            all({ c: 'kill' });
            break;
        case 'all-heal':
            all({ c: 'hp', v: 9999 });
            break;
        case 'all-ammo':
            all({ c: 'ammo' });
            break;
        case 'all-freeze':
        case 'all-unfreeze': {
            const v = a === 'all-freeze';
            for (const pid in remotePlayers)
                if (remotePlayers[pid].remoteGameMode === gameMode) adminSentOf(pid).freeze = v;
            all({ c: 'freeze', v: v ? 1 : 0 });
            break;
        }
        case 'all-lowgrav':
        case 'all-highgrav': {
            const v = a === 'all-lowgrav';
            for (const pid in remotePlayers)
                if (remotePlayers[pid].remoteGameMode === gameMode) adminSentOf(pid).lowgrav = v;
            all({ c: 'lowgrav', v: v ? 1 : 0 });
            break;
        }
        case 'all-launch':
            all({ c: 'launch' });
            break;
        case 'all-blind':
            all({ c: 'blind' });
            break;
        case 'all-disarm':
            all({ c: 'disarm' });
            break;
        case 'all-spin':
            all({ c: 'spin' });
            break;
        case 'all-slow':
            all({ c: 'slow' });
            break;
        case 'all-invert':
            all({ c: 'invert' });
            break;
        case 'all-drain':
            all({ c: 'drain' });
            break;
        case 'all-nuke':
            for (const pid in remotePlayers) {
                const e = remotePlayers[pid];
                if (e.remoteGameMode === gameMode && e.mesh)
                    explodeGrenade(e.mesh.position.clone(), localPlayerId, false, true);
            }
            all({ c: 'nuke' });
            break;
        case 'banner-send': {
            const inp = document.querySelector('#admin-panel .admin-input[data-id="' + id + '"]');
            const msg = inp ? inp.value.trim() : '';
            if (msg) {
                setAdminBanner(id, msg);
                adminLogPush(ADMIN_BANNER_COLORS[id] + 'のお知らせ: ' + msg.slice(0, 30));
            }
            if (inp) {
                inp.value = '';
                inp.blur();
            }
            break;
        }
        case 'banner-clear':
            setAdminBanner(id, null);
            adminLogPush(ADMIN_BANNER_COLORS[id] + 'のお知らせを消した');
            break;
        case 'log-clear':
            adminLog.length = 0;
            break;
        case 'qa-answer': {
            const inp = document.querySelector(
                '#admin-panel .admin-input[data-send="qa-answer"][data-id="' + id + '"]'
            );
            const msg = inp ? qaClean(inp.value).slice(0, QA_ANSWER_MAX) : '';
            if (msg) qaAnswer(id, msg);
            if (inp) {
                inp.value = '';
                inp.blur();
            }
            break;
        }
        case 'sweep':
            adminSweepRun();
            break;
        case 'who':
            adminWhoRun();
            break;
        case 'qa-del':
            qaDelete(id);
            break;
        case 'announce':
        case 'dm':
            adminDmTarget = adminDmTarget === id ? null : id;
            break;
        case 'dm-send': {
            const inp = document.querySelector('#admin-panel .admin-input[data-send="dm-send"]');
            const msg = inp ? inp.value.trim() : '';
            if (msg && id === '*') {
                sendAdminCommandToAll({ c: 'announce', m: msg });
                showAdminAnnounce(msg, localPlayerName);
                adminLogPush('アナウンス: ' + msg.slice(0, 30));
            } else if (msg && sendAdminCommand(id, { c: 'dm', m: msg })) {
                showAdminToast('DMを送りました: ' + msg.slice(0, 40));
                adminLogPush(adminTargetName(id) + ' へDM: ' + msg.slice(0, 30));
            }
            adminDmTarget = null;
            if (inp) inp.blur();
            break;
        }
        case 'ghost-stop':
            stopAdminGhost();
            return;
        case 'ghost-list':
            listLiveDuelsOnce((list) => {
                const el = document.getElementById('ap-ghost-list');
                if (!el) return;
                el.innerHTML = list.length
                    ? list
                          .map(
                              (d, i) =>
                                  '<button class="ap-btn wide" data-act="ghost-join" data-id="' +
                                  adminEsc(d.id) +
                                  '">' +
                                  (i === 0 ? '最新: ' : '') +
                                  adminEsc(d.mode) +
                                  ' の試合にゴーストで入る</button>'
                          )
                          .join('')
                    : '<div class="ap-empty">いま進行中の試合はありません</div>';
            });
            return;
        case 'ghost-vis':
            setAdminGhostVisible(!adminGhost.visible);
            break;
        case 'ghost-join':
            if (duel.active) {
                showAdminToast('デュエル中はゴーストになれません');
                return;
            }
            startAdminGhost(id);
            return;
    }
    renderAdminPanel();
}

let adminBannerCheckT = 0;
function updateAdminPanel(delta) {
    if (adminState.hitbox || adminHitboxOverlays.size) updateAdminHitboxDebug();
    updateAdminEsp();
    updateAdminCoords();
    updateAdminInfiniteAmmo(delta);
    if (adminState.regen && !pvp.isDown && pvp.hp < pvp.maxHp) {
        pvp.hp = Math.min(pvp.maxHp, pvp.hp + ADMIN_REGEN_PER_SEC * delta);
        updateHpUI();
    }
    if (Date.now() < adminFx.spinUntil) state.yaw += ADMIN_SPIN_SPEED * delta;
    if (adminFx.frozen) {
        state.velocityY = Math.min(state.velocityY, 0);
        state.sliding = false;
    }

    adminBannerCheckT += delta;
    if (adminBannerCheckT > 1) {
        adminBannerCheckT = 0;
        if (adminBanners.red || adminBanners.blue || adminBanners.green) renderAdminBanners();
    }
}
syncAdminPanelVisibility();
