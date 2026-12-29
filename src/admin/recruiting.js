// ===== モデレーターの募集ページ(接頭辞 rec*) =====
//   共通の置き場の modRec/: cfg={on,m}(募集中か・ひとこと) / app/<名前>=応募の内容 / msg/<名前>/<番号>=1対1の質疑応答 / idx/<名前>={n,ts,by,t,ru,ra,st,dt}
//   st: なし=質問だけ new=応募中 ok=受理 ng=見送り out=任期終了。読めるのは本人と本物の管理者だけ。返事と受理は本物の管理者だけ(ルールでも断る)
const REC_Q = [
        ['a1', 'よく遊ぶ曜日と時間帯', 100, '例: 平日の夜、土日の昼すぎ'],
        ['a2', '暴言や荒らしを見かけたら、どうしますか', 300, ''],
        ['a3', '応募した理由', 300, ''],
    ],
    REC_WAIT = 7 * 86400000;
const REC_ST = { new: '確認待ち', ok: '受理', ng: '見送り', out: '任期終了' };
const rec = {
    on: false,
    el: null,
    cfg: null,
    cfgAt: 0,
    idx: undefined,
    app: null,
    msgs: null,
    gotTs: 0,
    at: 0,
    busy: false,
    wait: 0,
    say: '',
    send: false,
    sentAt: 0,
    d: {},
    ok: false,
    tab: 'info',
    toast: 0,
    sig: '',
};
const recA = {
    list: {},
    max: 0,
    first: true,
    sel: null,
    app: null,
    msgs: null,
    gotTs: 0,
    at: 0,
    busy: false,
    wait: 0,
    say: '',
    send: false,
    d: '',
    arm: '',
    f: 'new',
    cm: null,
};
function recUnread() {
    return !!(rec.idx && rec.idx.by === 'a' && rec.idx.ts > (rec.idx.ru || 0));
}
function recACount() {
    let n = 0;
    for (const k in recA.list) if (dmaUnread(recA.list[k])) n++;
    return n;
}
function recBtn() {
    const b = document.getElementById('rec-btn');
    if (!b) return;
    const adm = adminReal(),
        un = adm ? recACount() : recUnread();
    b.style.display =
        gameMode === 'lobby' &&
        !duel.active &&
        ((rec.cfg && rec.cfg.on) || (rec.idx && (rec.idx.st === 'new' || recUnread())) || (adm && un))
            ? 'flex'
            : 'none';
    b.classList.toggle('dm-new', !!un);
}
function recCfgLoad() {
    rec.cfgAt = Date.now();
    return dmHubReq('GET', 'modRec/cfg')
        .then(
            (c) => {
                rec.cfg = c || { on: false };
            },
            () => {
                if (!rec.cfg) rec.cfg = { on: false };
            }
        )
        .then(() => {
            recBtn();
            recSoft();
        });
}
function recReset() {
    Object.assign(rec, {
        idx: undefined,
        app: null,
        msgs: null,
        gotTs: 0,
        at: 0,
        wait: 0,
        say: '',
        d: {},
        ok: false,
        toast: 0,
    });
    recBtn();
}
function recTyping() {
    const a = document.activeElement;
    return !!(a && rec.el && rec.el.contains(a) && /INPUT|TEXTAREA/.test(a.tagName));
}

// ----- 通信 -----
function recPut(req, aid, name, from, who, text, extra) {
    const I = 'modRec/idx/' + aid + '/';
    return req(
        'PATCH',
        '',
        Object.assign(
            {
                ['modRec/msg/' + aid + '/' + recId()]: { f: from, n: who, t: text, ts: DM_SV },
                [I + 'n']: name,
                [I + 'ts']: DM_SV,
                [I + 'by']: from,
                [I + 't']: text.slice(0, 60),
                [I + (from === 'a' ? 'ra' : 'ru')]: DM_SV,
            },
            extra
        )
    );
}
function recThread(req, aid) {
    return Promise.all([
        req('GET', accPath('modRec/msg', aid), undefined, 'orderBy=%22%24key%22&limitToLast=80'),
        req('GET', accPath('modRec/app', aid)),
    ]);
}
function recPoll() {
    // 本人の側。応募も質問もしていない人は、入った時の1回だけで、その後は見に行かない
    const aid = acc.aid;
    if (rec.busy || !aid) return;
    rec.busy = true;
    rec.at = Date.now();
    accReq('GET', accPath('modRec/idx', aid))
        .then((x) => {
            if (acc.aid !== aid) return;
            const was = rec.idx;
            rec.idx = x || null;
            if (x && x.st === 'ok' && !acc.mod && !acc.admin && !acc.mini && (!was || was.st !== 'ok'))
                accAdmCheck().catch(() => {}); // 受理されたら、開き直さなくてもモデレーターになる
            const see = rec.on && rec.tab === 'talk';
            if (recUnread() && !see && rec.toast !== x.ts) {
                rec.toast = x.ts;
                showAdminToast(x.t || '', 'モデレーター募集の返事が届きました');
            }
            const ts = x ? x.ts : 0;
            if (!rec.on || (rec.msgs && rec.gotTs === ts)) {
                if (see && recUnread()) recSeen(aid);
                return;
            }
            return (x ? recThread(accReq, aid) : Promise.resolve([{}, null])).then(([m, a]) => {
                if (acc.aid !== aid) return;
                rec.msgs = m || {};
                rec.app = a;
                rec.gotTs = ts;
                recLogPaint();
                if (rec.tab === 'talk' && recUnread()) recSeen(aid);
            });
        })
        .catch((e) => {
            if (dmDenied(e)) {
                rec.wait = Date.now() + 600000;
                if (rec.idx === undefined) rec.idx = null;
            }
        })
        .then(() => {
            rec.busy = false;
            recBtn();
            recSoft();
        });
}
function recSeen(aid) {
    rec.idx.ru = rec.idx.ts;
    recBtn();
    return accReq('PUT', accPath('modRec/idx', aid, 'ru'), DM_SV).catch(() => {});
}
function recAPoll() {
    if (recA.busy) return;
    recA.busy = true;
    recA.at = Date.now();
    dmHubReq(
        'GET',
        'modRec/idx',
        undefined,
        'orderBy=%22ts%22&' + (recA.max ? 'startAt=' + recA.max : 'limitToLast=100')
    )
        .then((v) => {
            if (!adminReal()) return;
            const news = [];
            for (const k in v || {}) {
                const x = v[k],
                    old = recA.list[k];
                if (!x || typeof x.ts !== 'number') continue;
                recA.list[k] = x;
                recA.max = Math.max(recA.max, x.ts);
                if (!recA.first && dmaUnread(x) && !(old && old.ts >= x.ts) && !(rec.on && recA.sel === k))
                    news.push(x);
            }
            if (recA.first) {
                recA.first = false;
                const n = recACount();
                if (n) showAdminToast('未読の応募・質問が' + n + '件あります', 'モデレーター募集');
            }
            for (const x of news.slice(0, 3)) showAdminToast(x.n + ': ' + x.t, 'モデレーター募集');
            const k = recA.sel;
            if (!k || !rec.on) return;
            const x = recA.list[k],
                ts = x ? x.ts : 0;
            if (recA.msgs && recA.gotTs === ts) return;
            return recThread(dmHubReq, k).then(([m, a]) => {
                if (recA.sel !== k) return;
                recA.msgs = m || {};
                recA.app = a;
                recA.gotTs = ts;
                recLogPaint();
                if (x && dmaUnread(x)) {
                    x.ra = x.ts;
                    return dmHubReq('PUT', accPath('modRec/idx', k, 'ra'), DM_SV);
                }
            });
        })
        .catch((e) => {
            if (dmDenied(e)) {
                recA.wait = Date.now() + 600000;
                recA.say = 'サーバーに断られました(ルールが新しい版か確かめてください)';
            }
        })
        .then(() => {
            recA.busy = false;
            recBtn();
            recSoft();
        });
}
setInterval(() => {
    if (document.hidden || fullyOffline || !hubUid() || duel.active) return;
    const now = Date.now();
    if (now - rec.cfgAt > (rec.cfg ? 600000 : 20000)) recCfgLoad();
    if (
        acc.aid &&
        acc.user &&
        acc.ready &&
        !adminReal() &&
        now > rec.wait &&
        (rec.idx === undefined || rec.on || rec.idx) &&
        now - rec.at > (rec.on ? 3500 : rec.idx === undefined ? 8000 : 60000)
    )
        recPoll();
    if (adminReal() && now > recA.wait && now - recA.at > (rec.on ? 3500 : 45000)) recAPoll();
    recBtn();
}, 1000);

// ----- 画面 -----
function recOpen() {
    if (duel.active || gameMode !== 'lobby') return;
    if (!rec.el) recBuild();
    if (adminState.open) setAdminPanelOpen(false);
    if (typeof closeQaOverlay === 'function') closeQaOverlay();
    closeSettingsOverlay();
    rec.on = true;
    rec.say = recA.say = '';
    rec.wait = recA.wait = 0;
    rec.at = recA.at = 0;
    rec.tab = recUnread() ? 'talk' : 'info';
    for (const k in keys) keys[k] = false;
    state.moveForward = state.moveRight = 0;
    rec.el.classList.add('show');
    blExitLock();
    recCfgLoad();
    recRender();
}
function recClose() {
    if (!rec.on) return;
    rec.on = false;
    recKeep();
    rec.el.classList.remove('show');
    recA.arm = '';
    recBtn();
    if (!isMobileDevice() && startOverlay.style.display === 'none') blRequestLock();
}
function recBuild() {
    const e = (rec.el = document.createElement('div'));
    e.id = 'rec';
    document.body.appendChild(e);
    e.addEventListener('click', (x) => {
        const b = x.target.closest('[data-r]');
        if (b) {
            x.preventDefault();
            recAct(b.getAttribute('data-r'), b.getAttribute('data-x'));
        }
    });
    for (const n of ['keydown', 'keyup'])
        e.addEventListener(n, (x) => {
            x.stopPropagation();
            if (n === 'keydown' && x.key === 'Escape') recClose();
            if (n === 'keydown' && x.key === 'Enter' && !x.isComposing && x.target.id === 'rec-say') recAct('send');
        });
    for (const n of ['mousedown', 'pointerdown', 'touchstart', 'touchmove', 'wheel'])
        e.addEventListener(n, (x) => x.stopPropagation(), { passive: true });
    e.addEventListener('input', recKeep);
}
function recKeep() {
    // 書きかけを覚える
    if (!rec.el) return;
    rec.el.querySelectorAll('[data-d]').forEach((i) => {
        rec.d[i.getAttribute('data-d')] = i.type === 'checkbox' ? i.checked : i.value;
        const c = i.parentElement.querySelector('.cnt');
        if (c) c.textContent = i.value.length + ' / ' + i.maxLength;
    });
}
function recSig() {
    const a = adminReal();
    return JSON.stringify(
        a
            ? [
                  'A',
                  rec.cfg,
                  recA.sel,
                  recA.f,
                  recA.arm,
                  recA.say,
                  recA.app,
                  recA.sel ? [recA.list[recA.sel] && recA.list[recA.sel].st, !!recA.msgs] : recA.list,
              ]
            : [
                  'U',
                  rec.cfg,
                  acc.aid,
                  rec.tab,
                  rec.idx === undefined,
                  rec.idx && [rec.idx.st, rec.idx.dt],
                  recUnread(),
                  rec.app,
                  rec.say,
                  localMod,
                  localMini,
                  !!rec.msgs,
              ]
    );
}
function recSoft() {
    if (rec.on && !recTyping() && recSig() !== rec.sig) recRender();
} // 変わった時だけ、入力していない時に描き直す
function recLogPaint() {
    const l = document.getElementById('rec-log');
    if (!l) return;
    const a = adminReal();
    l.innerHTML = dmLogHtml(a ? recA.msgs : rec.msgs, a ? 'a' : 'u');
    l.scrollTop = l.scrollHeight;
}
function recSay(t) {
    if (adminReal()) recA.say = t;
    else rec.say = t;
    const e = document.getElementById('rec-msg');
    if (e) e.textContent = t;
}
function recTalkHtml(ph) {
    return (
        '<div id="rec-log" class="dm-log"></div><div class="rec-send"><input id="rec-say" data-d="' +
        (adminReal() ? 'at' : 't') +
        '" maxlength="' +
        DM_MAX +
        '" placeholder="' +
        ph +
        '" autocomplete="off" value="' +
        adminEsc(rec.d[adminReal() ? 'at' : 't'] || '') +
        '"><button data-r="send">送信</button></div>'
    );
}
function recRender() {
    if (!rec.el) return;
    const E = adminEsc,
        A = adminReal(),
        c = rec.cfg || {},
        old = rec.el.querySelector('.rec-body'),
        top = old ? old.scrollTop : 0;
    const head =
        '<div class="rec-head"><img alt="" src="' +
        modIconUrl() +
        '"><div><b>モデレーター募集</b><small class="' +
        (c.on ? 'on' : '') +
        '">' +
        (rec.cfg ? (c.on ? '募集中' : '募集していません') : '確認中…') +
        '</small></div><button data-r="close" aria-label="閉じる">×</button></div>';
    rec.el.innerHTML =
        '<div class="rec-win">' +
        head +
        '<div class="rec-body">' +
        (A ? recAdminHtml(E, c) : recUserHtml(E, c)) +
        '</div><div id="rec-msg">' +
        E(A ? recA.say : rec.say) +
        '</div></div>';
    rec.sig = recSig();
    recLogPaint();
    rec.el.querySelector('.rec-body').scrollTop = top;
    recKeep();
}
function recUserHtml(E, c) {
    const x = rec.idx,
        st = x && x.st,
        tab = rec.tab,
        b = (k, t, n) =>
            '<button data-r="tab" data-x="' +
            k +
            '" class="' +
            (tab === k ? 'on' : '') +
            '">' +
            t +
            (n ? '<i></i>' : '') +
            '</button>';
    const tabs =
        '<div class="rec-tabs">' +
        b('info', '仕事の内容') +
        b('app', st === 'new' || st === 'ok' ? '応募の状況' : '応募する') +
        b('talk', '管理者に質問', recUnread()) +
        '</div>';
    if (tab === 'info')
        return (
            tabs +
            (c.m ? '<p class="rec-note">' + E(c.m) + '</p>' : '') +
            '<p>ロビーや試合で、暴言や荒らしを見つけた時に対応する役です。みんなが気持ちよく遊べる場所を、一緒に守ってくれる人を募集しています。</p>' +
            '<div class="rec-two"><div><h3>できること</h3><ul><li>理由を付けて、最長1日のBANをする</li><li>自分がしたBANを解除する</li><li>Q&amp;Aの質問に答える</li><li>青いお知らせのバーを出す</li><li>スタッフ専用のチャットで話す</li><li>コントロールセンターに入る</li><li>シアンの盾のバッジとキーカードを使う</li></ul></div><div class="no"><h3>できないこと</h3><ul><li>無期限のBANやIP BAN</li><li>管理者やモデレーターのBAN</li><li>館内の操作盤や放送</li><li>チート武器や飛行</li></ul></div></div>' +
            '<h3>お願いしたいこと</h3><ul><li>BANは、理由がはっきりしている時だけにする</li><li>けんかの仕返しや、試合の勝ち負けのために使わない</li><li>迷った時は、止める前に管理者へ相談する</li></ul><p class="rec-dim">いつ・だれを・なぜ止めたかは記録され、管理者が確認します。守れない時は、役から外れることがあります。</p>' +
            '<div class="rec-act"><button class="main" data-r="tab" data-x="app">' +
            (st === 'new' || st === 'ok' ? '応募の状況を見る' : '応募へ進む') +
            '</button></div>'
        );
    if (!acc.aid)
        return (
            tabs +
            '<p>応募と質問には、アカウントの登録が必要です。登録は無料で、メールアドレスはいりません。</p><div class="rec-act"><button class="main" data-r="acc">アカウントを開く</button></div>'
        );
    if (tab === 'talk')
        return (
            tabs +
            '<p class="rec-dim">管理者と1対1で話せます。やりとりは、あなたと管理者にしか見えません。応募する前の質問もできます。本名・住所・連絡先・パスワードは書かないでください。</p>' +
            recTalkHtml('質問を書く')
        );
    if (x === undefined) return tabs + '<p>読み込み中…</p>';
    const ans = rec.app
        ? '<h3>送った内容</h3>' +
          REC_Q.map(([k, t]) => '<div class="rec-qa"><small>' + t + '</small>' + E(rec.app[k] || '') + '</div>').join(
              ''
          )
        : '';
    if (localMod || st === 'ok')
        return (
            tabs +
            '<div class="rec-st ok"><b>受理されました</b>' +
            (localMod
                ? 'あなたはモデレーターです。左のシアンの盾のボタンから、パネルを開けます。'
                : 'もうすぐモデレーターになります。1分ほどたっても変わらない時は、ゲームを開き直してください。') +
            '</div>' +
            ans
        );
    if (st === 'new')
        return (
            tabs +
            '<div class="rec-st"><b>確認待ち</b>管理者が内容を確認しています。質問が届くことがあるので、「管理者に質問」も見てください。</div>' +
            ans +
            '<div class="rec-act"><button data-r="undo">' +
            (rec.ok ? '本当に取り消す' : '応募を取り消す') +
            '</button></div>'
        );
    const left = st && x.dt ? x.dt + REC_WAIT - fsvNow() : 0,
        res =
            st === 'ng'
                ? '<div class="rec-st ng"><b>今回は見送りとなりました</b>応募してくれてありがとうございました。' +
                  (left > 0
                      ? 'あと' + Math.ceil(left / 86400000) + '日たつと、もう一度応募できます。'
                      : 'もう一度応募できます。') +
                  '</div>'
                : st === 'out'
                  ? '<div class="rec-st"><b>モデレーターの任期が終わりました</b>ありがとうございました。</div>'
                  : '';
    if (left > 0) return tabs + res;
    if (!c.on)
        return (
            tabs + res + '<p>いまは募集していません。始まると、ロビーの右上に「モデレーター募集」のボタンが出ます。</p>'
        );
    return (
        tabs +
        res +
        '<p class="rec-dim">「' +
        E(acc.name) +
        '」として応募します。本名・住所・連絡先は書かないでください。</p>' +
        REC_Q.map(
            ([k, t, n, ph]) =>
                '<label class="rec-f"><span>' +
                t +
                '<em class="cnt"></em></span>' +
                (n > 100
                    ? '<textarea data-d="' + k + '" rows="3" maxlength="' + n + '">' + E(rec.d[k] || '') + '</textarea>'
                    : '<input data-d="' +
                      k +
                      '" maxlength="' +
                      n +
                      '" placeholder="' +
                      ph +
                      '" autocomplete="off" value="' +
                      E(rec.d[k] || '') +
                      '">') +
                '</label>'
        ).join('') +
        '<label class="rec-ck"><input type="checkbox" data-d="ck"' +
        (rec.d.ck ? ' checked' : '') +
        '><span>「お願いしたいこと」を読みました。守って活動します。</span></label><div class="rec-act"><button class="main" data-r="apply">応募する</button></div>'
    );
}
function recAdminHtml(E, c) {
    const k = recA.sel,
        x = k && recA.list[k];
    if (k && x) {
        const a = recA.app,
            b = (r, t, cl) =>
                '<button data-r="' +
                r +
                '" class="' +
                (cl || '') +
                '">' +
                (recA.arm === r ? '本当に' + t : t) +
                '</button>';
        return (
            '<button class="rec-back" data-r="back">‹ 一覧</button><div class="rec-who"><b>' +
            E(x.n) +
            '</b><span class="tag ' +
            (x.st || 'q') +
            '">' +
            (REC_ST[x.st] || '質問') +
            '</span>' +
            (a ? '<small>応募 ' + E(qaTimeLabel(a.ts)) + '</small>' : '') +
            '</div>' +
            (a
                ? REC_Q.map(([q, t]) => '<div class="rec-qa"><small>' + t + '</small>' + E(a[q] || '') + '</div>').join(
                      ''
                  )
                : '<p class="rec-dim">' +
                  (recA.msgs ? 'まだ応募はしていません(質問だけです)。' : '読み込み中…') +
                  '</p>') +
            '<div class="rec-act">' +
            (x.st === 'new' ? b('yes', '受理する', 'main') + b('no', '見送る', 'red') : '') +
            b('del', '記録を消す') +
            '</div><h3>質疑応答</h3><p class="rec-dim">' +
            E(x.n) +
            'さんと、管理者だけが見られます。</p>' +
            recTalkHtml('返事を書く')
        );
    }
    const l = Object.entries(recA.list).sort((p, q) => q[1].ts - p[1].ts),
        F = [
            ['new', '確認待ち', (y) => y.st === 'new'],
            ['q', '質問', (y) => !y.st],
            ['ok', '受理', (y) => y.st === 'ok'],
            ['ng', '見送り・終了', (y) => y.st === 'ng' || y.st === 'out'],
        ],
        f = F.find((y) => y[0] === recA.f);
    return (
        '<div class="rec-sw"><label class="rec-ck"><input type="checkbox" data-r="on"' +
        (c.on ? ' checked' : '') +
        '><span>募集する(オンの間、ロビーの右上にボタンが出ます)</span></label><div class="rec-send"><input data-d="cm" maxlength="200" autocomplete="off" placeholder="募集のひとこと(例: 夜に遊べる人を3人募集します)" value="' +
        E(rec.d.cm === undefined ? c.m || '' : rec.d.cm) +
        '"><button data-r="cm">保存</button></div></div>' +
        '<div class="rec-tabs">' +
        F.map((y) => {
            const n = l.filter((z) => y[2](z[1]));
            return (
                '<button data-r="f" data-x="' +
                y[0] +
                '" class="' +
                (recA.f === y[0] ? 'on' : '') +
                '">' +
                y[1] +
                ' ' +
                n.length +
                (n.some((z) => dmaUnread(z[1])) ? '<i></i>' : '') +
                '</button>'
            );
        }).join('') +
        '</div>' +
        (l
            .filter((y) => f[2](y[1]))
            .map(
                ([q, y]) =>
                    '<button class="rec-row" data-r="open" data-x="' +
                    E(q) +
                    '"><b>' +
                    E(y.n) +
                    (dmaUnread(y) ? ' <em>未読</em>' : '') +
                    '</b><small>' +
                    E(qaTimeLabel(y.ts)) +
                    '</small><span>' +
                    E((y.by === 'a' ? '返信: ' : '') + y.t) +
                    '</span></button>'
            )
            .join('') || '<p class="rec-dim">ここには誰もいません。</p>')
    );
}
// ----- 押した時 -----
function recAct(r, x) {
    recKeep();
    const A = adminReal(),
        S = A ? recA : rec;
    if (r === 'close') {
        recClose();
        return;
    }
    if (r === 'acc') {
        recClose();
        accOpen();
        return;
    }
    if (r === 'tab') {
        rec.tab = x;
        rec.say = '';
        rec.ok = false;
        rec.at = 0;
        recRender();
        if (x === 'talk' && recUnread() && acc.aid) recSeen(acc.aid);
        return;
    }
    if (S.send) return;
    const run = (p, okMsg, then) => {
        S.send = true;
        recSay('送っています…');
        p.then(
            () => {
                S.say = okMsg;
                if (then) then();
            },
            (e) => {
                S.say = dmDenied(e)
                    ? A
                        ? 'サーバーに断られました(ルールが新しい版か確かめてください)'
                        : '送れませんでした(続けて送りすぎか、いまは受け付けていません)'
                    : '送れませんでした。もう一度押してください';
            }
        ).then(() => {
            S.send = false;
            S.at = 0;
            if (!recTyping()) recRender();
            else recSay(S.say);
            if (A) recAPoll();
            else recPoll();
        });
    };
    const gap = () => {
            const l = DM_GAP_MS - (Date.now() - rec.sentAt);
            if (l > 0) {
                recSay('続けては送れません。あと' + Math.ceil(l / 1000) + '秒');
                return true;
            }
            return false;
        },
        rl = () => ({ ['rl/dm/' + acc.user.uid]: DM_SV });
    if (r === 'send') {
        const t = dmClean(rec.d[A ? 'at' : 't']);
        if (!t) return;
        const clr = () => {
            rec.d[A ? 'at' : 't'] = '';
            const i = document.getElementById('rec-say');
            if (i) i.value = '';
        };
        if (A) {
            if (recA.sel) run(recPut(dmHubReq, recA.sel, recA.list[recA.sel].n, 'a', '管理者', t), '', clr);
        } else if (acc.aid && !gap())
            run(recPut(accReq, acc.aid, acc.name, 'u', acc.name, t, rl()), '', () => {
                rec.sentAt = Date.now();
                clr();
            });
        return;
    }
    if (!A) {
        if (!acc.aid) return;
        if (r === 'apply') {
            const v = {};
            for (const [k, t] of REC_Q) {
                v[k] = dmClean(rec.d[k]);
                if (!v[k]) {
                    recSay('「' + t + '」を書いてください');
                    return;
                }
            }
            if (!rec.d.ck) {
                recSay('「お願いしたいこと」を読んで、チェックを入れてください');
                return;
            }
            if (gap()) return;
            run(
                recPut(
                    accReq,
                    acc.aid,
                    acc.name,
                    'u',
                    acc.name,
                    'モデレーターに応募しました。',
                    Object.assign(rl(), {
                        ['modRec/app/' + acc.aid]: Object.assign(v, { n: acc.name, ts: DM_SV }),
                        ['modRec/idx/' + acc.aid + '/st']: 'new',
                    })
                ),
                '応募しました。返事をお待ちください',
                () => {
                    rec.sentAt = Date.now();
                    rec.idx = Object.assign({}, rec.idx, { st: 'new', by: 'u' });
                    rec.d = {};
                }
            );
        } else if (r === 'undo') {
            if (!rec.ok) {
                rec.ok = true;
                recRender();
                return;
            }
            rec.ok = false;
            if (gap()) return;
            run(
                recPut(
                    accReq,
                    acc.aid,
                    acc.name,
                    'u',
                    acc.name,
                    '応募を取り消しました。',
                    Object.assign(rl(), { ['modRec/app/' + acc.aid]: null, ['modRec/idx/' + acc.aid + '/st']: null })
                ),
                '応募を取り消しました',
                () => {
                    rec.sentAt = Date.now();
                    if (rec.idx) delete rec.idx.st;
                    rec.app = null;
                }
            );
        }
        return;
    }
    const k = recA.sel,
        X = k && recA.list[k],
        I = 'modRec/idx/' + k + '/';
    if (r === 'on') {
        const on = !(rec.cfg && rec.cfg.on);
        run(dmHubReq('PATCH', 'modRec/cfg', { on, ts: DM_SV }), on ? '募集を始めました' : '募集を止めました', () => {
            rec.cfg = Object.assign({}, rec.cfg, { on });
            adminLogPush('モデレーター募集 ' + (on ? 'ON' : 'OFF'));
        });
    } else if (r === 'cm') {
        const m = dmClean(rec.d.cm).slice(0, 200);
        run(dmHubReq('PATCH', 'modRec/cfg', { m, ts: DM_SV }), '保存しました', () => {
            rec.cfg = Object.assign({}, rec.cfg, { m });
        });
    } else if (r === 'f') {
        recA.f = x;
        recA.say = '';
        recRender();
    } else if (r === 'back') {
        Object.assign(recA, { sel: null, app: null, msgs: null, arm: '', say: '' });
        rec.d.at = '';
        recRender();
    } else if (r === 'open') {
        Object.assign(recA, { sel: x, app: null, msgs: null, gotTs: 0, arm: '', say: '' });
        rec.d.at = '';
        recRender();
        recAPoll();
    } else if (X && (r === 'yes' || r === 'no' || r === 'del')) {
        if (recA.arm !== r) {
            recA.arm = r;
            recRender();
            return;
        }
        recA.arm = '';
        if (r === 'del') {
            run(
                dmHubReq('PATCH', '', {
                    ['modRec/idx/' + k]: null,
                    ['modRec/app/' + k]: null,
                    ['modRec/msg/' + k]: null,
                }),
                X.n + 'さんの記録を消しました',
                () => {
                    delete recA.list[k];
                    recA.sel = null;
                }
            );
            return;
        }
        const done = () => {
            X.st = r === 'yes' ? 'ok' : 'ng';
            adminLogPush(X.n + ' の応募を' + (r === 'yes' ? '受理' : '見送り'));
            modAdm.list = null;
        };
        if (r === 'no') {
            run(
                recPut(
                    dmHubReq,
                    k,
                    X.n,
                    'a',
                    '管理者',
                    '今回は見送りとさせていただきます。応募してくれてありがとうございました。',
                    { [I + 'st']: 'ng', [I + 'dt']: DM_SV }
                ),
                '見送りにしました',
                done
            );
            return;
        }
        run(
            dmHubReq('GET', accPath('accNames', k)).then((n) => {
                if (!n || !n.u) throw new Error('no account');
                return recPut(dmHubReq, k, X.n, 'a', '管理者', '応募を受理しました。これからよろしくお願いします。', {
                    [I + 'st']: 'ok',
                    [I + 'dt']: DM_SV,
                    ['mods/' + n.u]: String(n.n).slice(0, 16),
                });
            }),
            X.n + 'さんを受理して、モデレーターにしました',
            done
        );
    }
}
// 役から外した時に、募集ページの表示も「受理」のままにしない
function recOut(name) {
    const k = nameKeyOf(name);
    return dmHubReq('GET', accPath('modRec/idx', k, 'st'))
        .then((s) =>
            s === 'ok'
                ? dmHubReq('PATCH', '', {
                      ['modRec/idx/' + k + '/st']: 'out',
                      ['modRec/idx/' + k + '/dt']: DM_SV,
                      ['modRec/idx/' + k + '/ts']: DM_SV,
                  })
                : null
        )
        .catch(() => {});
}

window.addEventListener(
    'input',
    (e) => {
        if (e.target.id === 'dm-input') dm.draft = e.target.value;
        else if (e.target.id === 'dma-input') dmA.draft = e.target.value;
    },
    true
);

function showAdminToast(text, title) {
    let wrap = document.getElementById('admin-toasts');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'admin-toasts';
        document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = 'admin-toast';
    if (title) {
        const t = document.createElement('div');
        t.className = 'at-title';
        t.textContent = title;
        el.appendChild(t);
    }
    const b = document.createElement('div');
    b.textContent = text;
    el.appendChild(b);
    wrap.appendChild(el);
    setTimeout(
        () => {
            el.classList.add('out');
            setTimeout(() => el.remove(), 400);
        },
        title ? 7000 : 3500
    );
}

// ===== スタッフチャット(接頭辞 stf*) =====
//   管理者・ミニ管理者・モデレーターだけの部屋。共通の置き場に全部残る(自動では消えない。消せるのは本物の管理者だけ)
//     staff/msg/<番号> = { m: 書いた端末のUID, w: 名前, wk: a管理者 / iミニ / oモデレーター, t: 本文, ts }   番号は時刻の順(recId)
//   DMと同じで、つなぎっぱなしにせず REST で見に行く。毎回「最後に見た時刻の2分前から」だけを読む(時計のずれた人の分を落とさない)
const STF_PAGE = 50,
    STF_SEEN_KEY = 'breakline_staff_seen_v1',
    STF_Q = 'orderBy=%22%24key%22&';
const stf = {
    on: false,
    el: null,
    list: {},
    got: false,
    more: false,
    max: 0,
    seen: 0,
    busy: false,
    sending: false,
    at: 0,
    wait: 0,
    say: '',
    arm: '',
    drawn: '',
};
try {
    stf.seen = +localStorage.getItem(STF_SEEN_KEY) || 0;
} catch (e) {}
function stfMe() {
    return {
        w: String((acc.aid && acc.name) || localPlayerName || '').slice(0, 16) || '管理者',
        wk: localMod ? 'o' : localMini ? 'i' : 'a',
    };
}
function stfMine(x) {
    const m = stfMe();
    return x.m === hubUid() || (x.w === m.w && x.wk === m.wk);
}
function stfUnread() {
    let n = 0;
    if (isStaff()) for (const k in stf.list) if (stf.list[k].ts > stf.seen && !stfMine(stf.list[k])) n++;
    return n;
}
function stfSeen() {
    if (stf.max <= stf.seen) return;
    stf.seen = stf.max;
    try {
        localStorage.setItem(STF_SEEN_KEY, String(stf.seen));
    } catch (e) {}
    dmDots();
}
function stfPanelHtml(act, sec) {
    const n = stfUnread();
    return (
        sec('staff', 'スタッフ', '管理者とモデレーターだけ') +
        act('stf-open', '', 'スタッフチャットを開く' + (n ? '(未読' + n + ')' : ''), 'wide ' + (n ? 'gold' : 'blue'))
    );
}
function stfPoll() {
    if (stf.busy) return;
    stf.busy = true;
    stf.at = Date.now();
    const first = !stf.got,
        from = first
            ? ''
            : Math.max(0, Math.round(stf.max - 120000))
                  .toString(36)
                  .padStart(9, '0');
    dmHubReq(
        'GET',
        'staff/msg',
        undefined,
        STF_Q + (first ? 'startAt=%220a%22&limitToLast=' + STF_PAGE : 'startAt=%22' + from + '%22&limitToLast=100')
    )
        .then((v) => {
            if (!isStaff()) return;
            v = v || {};
            const n = Object.keys(v).length,
                old = stf.list;
            if (first || n >= 100) {
                stf.list = v;
                stf.more = n >= (first ? STF_PAGE : 100);
            } // しばらく見ていなくてたまりすぎた時は、新しい分だけにする
            else {
                for (const k in old) if (k >= from && !v[k]) delete old[k];
                Object.assign(old, v);
            }
            const was = stf.max;
            for (const k in v) stf.max = Math.max(stf.max, v[k].ts || 0);
            stf.got = true;
            stf.say = stf.say === '読み込めませんでした。もう一度試しています' ? '' : stf.say;
            if (stf.on) stfSeen();
            else if (first) {
                const u = stfUnread();
                if (u)
                    showAdminToast('未読が' + u + '件あります。パネルの「スタッフ」から読めます', 'スタッフチャット');
            } else
                for (const x of Object.values(v)
                    .filter((y) => y.ts > was && !stfMine(y))
                    .slice(-3))
                    showAdminToast(x.w + ': ' + String(x.t).slice(0, 100), 'スタッフチャット');
            dmDots();
            stfPaint();
        })
        .catch((e) => {
            if (dmDenied(e)) {
                stf.wait = Date.now() + 120000;
                stf.say = 'サーバーに断られました(ルールが新しい版か確かめてください)';
            } else stf.say = '読み込めませんでした。もう一度試しています';
            stfSay();
        })
        .then(() => {
            stf.busy = false;
        });
}
function stfOlder() {
    const id = Object.keys(stf.list).sort()[0];
    if (!id || stf.busy) return;
    stf.busy = true;
    dmHubReq(
        'GET',
        'staff/msg',
        undefined,
        STF_Q + 'startAt=%220a%22&endAt=%22' + id + '%22&limitToLast=' + (STF_PAGE + 1)
    )
        .then(
            (v) => {
                v = v || {};
                stf.more = Object.keys(v).length > STF_PAGE;
                Object.assign(stf.list, v);
                const l = stf.el.querySelector('.stf-log'),
                    b = l.scrollHeight - l.scrollTop;
                stfPaint();
                l.scrollTop = l.scrollHeight - b;
            },
            () => {
                stf.say = '前の分を読めませんでした。もう一度押してください';
                stfSay();
            }
        )
        .then(() => {
            stf.busy = false;
        });
}
function stfSend() {
    const i = stf.el.querySelector('input'),
        t = dmClean(i.value);
    if (!t || stf.sending || !isStaff()) return;
    stf.sending = true;
    stf.say = '送信中…';
    stfSay();
    const id = recId();
    dmHubReq('PUT', 'staff/msg/' + id, Object.assign({ m: hubUid(), t, ts: DM_SV }, stfMe()))
        .then(
            (x) => {
                stf.list[id] = Object.assign(stfMe(), { m: hubUid(), t, ts: x && x.ts > 0 ? x.ts : fsvNow() });
                stf.say = '';
                if (dmClean(i.value) === t) i.value = '';
                stf.wait = 0;
                stfPaint(true);
            },
            (e) => {
                stf.say = dmDenied(e)
                    ? 'サーバーに断られました(ルールが新しい版か確かめてください)'
                    : '送れませんでした。もう一度押してください';
            }
        )
        .then(() => {
            stf.sending = false;
            stfSay();
        });
}
function stfDel(id) {
    if (!adminReal() || !stf.list[id]) return;
    if (stf.arm !== id) {
        stf.arm = id;
        stfPaint();
        return;
    }
    stf.arm = '';
    dmHubReq('DELETE', 'staff/msg/' + id).then(
        () => {
            delete stf.list[id];
            stfPaint();
        },
        () => {
            stf.say = '消せませんでした';
            stfSay();
        }
    );
}
function stfSay() {
    if (stf.el) stf.el.querySelector('.stf-say').textContent = stf.say;
}
function stfPaint(down) {
    if (!stf.on) return;
    const l = stf.el.querySelector('.stf-log'),
        E = adminEsc,
        ids = Object.keys(stf.list).sort((a, b) => stf.list[a].ts - stf.list[b].ts || (a < b ? -1 : 1)),
        end = down || l.scrollHeight - l.scrollTop - l.clientHeight < 60,
        W = '日月火水木金土',
        real = adminReal();
    let h = stf.more ? '<button type="button" class="stf-more" data-s="older">前の分を読む</button>' : '',
        day = '',
        prev = null;
    for (const k of ids) {
        const x = stf.list[k],
            d = new Date(x.ts),
            ds = d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + '(' + W[d.getDay()] + ')',
            me = stfMine(x);
        if (ds !== day) {
            h += '<div class="stf-day"><span>' + ds + '</span></div>';
            day = ds;
            prev = null;
        }
        const cont = prev && prev.w === x.w && prev.wk === x.wk && x.ts - prev.ts < 300000;
        prev = x;
        h +=
            '<div class="stf-m stf-' +
            E(x.wk) +
            (me ? ' me' : '') +
            (cont ? ' cont' : '') +
            '">' +
            (cont ? '' : '<div class="stf-w"><b>' + E(x.w) + '</b><i>' + (MOD_ROLE[x.wk] || '') + '</i></div>') +
            '<div class="stf-b"><p>' +
            E(x.t) +
            '</p><small>' +
            ('0' + d.getHours()).slice(-2) +
            ':' +
            ('0' + d.getMinutes()).slice(-2) +
            '</small>' +
            (real
                ? '<button type="button" class="stf-x' +
                  (stf.arm === k ? ' arm' : '') +
                  '" data-s="del" data-x="' +
                  E(k) +
                  '" aria-label="消す">' +
                  (stf.arm === k ? '本当に消す' : '×') +
                  '</button>'
                : '') +
            '</div></div>';
    }
    if (!ids.length) h = '<p class="stf-none">' + (stf.got ? 'まだ何も書かれていません' : '読み込み中…') + '</p>';
    if (h !== stf.drawn) {
        stf.drawn = h;
        l.innerHTML = h;
        if (end) l.scrollTop = l.scrollHeight;
    } else if (down) l.scrollTop = l.scrollHeight;
}
function stfOpen() {
    if (!isStaff() || duel.active) {
        if (duel.active) showAdminToast('試合中は開けません', 'スタッフチャット');
        return;
    }
    if (!stf.el) {
        const e = (stf.el = document.createElement('div'));
        e.id = 'stf';
        document.body.appendChild(e);
        e.innerHTML =
            '<div class="stf-win" role="dialog" aria-label="スタッフチャット"><div class="stf-head"><div><b>スタッフチャット</b><small>管理者とモデレーターだけが読めます。書いた内容は残ります</small></div><button type="button" data-s="close" aria-label="閉じる">×</button></div><div class="stf-log"></div><div class="stf-say"></div><div class="stf-send"><input maxlength="' +
            DM_MAX +
            '" placeholder="メッセージ" autocomplete="off" enterkeyhint="send"><button type="button" data-s="send">送信</button></div></div>';
        e.addEventListener('click', (x) => {
            const b = x.target.closest('[data-s]'),
                a = b && b.getAttribute('data-s');
            if (!b) return;
            x.preventDefault();
            if (a === 'close') stfClose();
            else if (a === 'send') stfSend();
            else if (a === 'older') stfOlder();
            else stfDel(b.getAttribute('data-x'));
        });
        for (const n of ['keydown', 'keyup'])
            e.addEventListener(n, (x) => {
                x.stopPropagation();
                if (n !== 'keydown') return;
                if (x.key === 'Escape') stfClose();
                else if (x.key === 'Enter' && !x.isComposing && x.target.tagName === 'INPUT') {
                    x.preventDefault();
                    stfSend();
                }
            });
        for (const n of ['mousedown', 'pointerdown', 'touchstart', 'touchmove', 'wheel'])
            e.addEventListener(n, (x) => x.stopPropagation(), { passive: true });
    }
    setAdminPanelOpen(false);
    for (const k in keys) keys[k] = false;
    state.moveForward = state.moveRight = 0;
    stf.on = true;
    stf.say = stf.arm = stf.drawn = '';
    stf.wait = 0;
    stf.got = false;
    stf.el.classList.add('show');
    blExitLock();
    stfSay();
    stfPaint(true);
    stfSeen();
    stfPoll(); // 開くたびに読み直す(ほかの人が消した分を残さない)
}
function stfClose() {
    if (!stf.on) return;
    stf.on = false;
    stfSeen();
    stf.el.classList.remove('show');
    if (document.activeElement) document.activeElement.blur();
    if (!isMobileDevice() && !duel.active && startOverlay.style.display === 'none') blRequestLock();
}
setInterval(() => {
    if (stf.on && (duel.active || ban.on || !isStaff())) stfClose();
    if (!isStaff() && bnl.list) Object.assign(bnl, { list: null, at: 0, msg: '', all: false });
    if (!isStaff()) {
        if (stf.got || stf.max) {
            Object.assign(stf, { list: {}, got: false, more: false, max: 0, at: 0, wait: 0 });
            dmDots();
        }
        return;
    }
    if (fullyOffline || document.hidden || duel.active || ban.on || !hubUid() || typeof firebase === 'undefined')
        return;
    const now = Date.now();
    if (now > stf.wait && now - stf.at > (stf.on ? 3000 : 45000)) stfPoll();
}, 1000);

// ===== 告知のバーの使用履歴(接頭辞 bnl*) =====
//   だれが・いつ・どの色に・何を出したか(消したか)。告知の欄のすぐ下に出て、管理者・ミニ管理者・モデレーターが読める
//   置き場はスタッフチャットと同じ staff/msg で、番号の頭を '-' にして分ける(名前と役は、そのルールが確かめる)。チャットの方は '0a' から後ろだけを読む('0' や '00' は数字のキーとみなされて、全部が後ろになる)
const bnl = { list: null, at: 0, busy: false, msg: '', all: false };
const BNL_RE = /^【(赤|青|緑)のバー】(出した|消した): ([\s\S]*)$/;
function bnlPut(col, on, text) {
    const id = '-' + recId().slice(1),
        x = Object.assign(
            {
                m: hubUid(),
                t:
                    '【' +
                    ADMIN_BANNER_COLORS[col] +
                    'のバー】' +
                    (on ? '出した' : '消した') +
                    ': ' +
                    String(text || '').slice(0, 160),
                ts: DM_SV,
            },
            stfMe()
        );
    const go = (left) =>
        dmHubReq('PUT', 'staff/msg/' + id, x).then(
            () => bnlLoad(),
            (e) => {
                if (left && !dmDenied(e)) setTimeout(() => go(left - 1), 4000);
                else {
                    bnl.msg = '今の分を履歴に残せませんでした';
                    bnlPaint();
                }
            }
        );
    go(3);
}
function bnlPaint() {
    if (adminState.open && !isAdminPanelTyping()) renderAdminPanel();
}
function bnlLoad() {
    if (!isStaff() || bnl.busy || !hubUid()) return;
    bnl.busy = true;
    bnl.at = Date.now();
    dmHubReq('GET', 'staff/msg', undefined, STF_Q + 'startAt=%22-%22&endAt=%22-~%22&limitToLast=100')
        .then(
            (v) => {
                if (!isStaff()) return;
                bnl.msg = '';
                bnl.list = Object.values(v || {})
                    .map((x) => {
                        const r = BNL_RE.exec(x.t || '');
                        return r && { w: x.w, wk: x.wk, ts: x.ts, c: r[1], on: r[2] === '出した', t: r[3] };
                    })
                    .filter(Boolean)
                    .sort((a, b) => b.ts - a.ts);
            },
            (e) => {
                bnl.msg = dmDenied(e)
                    ? '履歴を読めませんでした(ルールが前の版かもしれません)'
                    : '履歴を読み込めませんでした';
            }
        )
        .then(() => {
            bnl.busy = false;
            bnlPaint();
        });
}
function bnlHtml(act) {
    if (!bnl.busy && Date.now() - bnl.at > 60000) bnlLoad();
    const E = adminEsc,
        l = bnl.list || [],
        C = { 赤: 'red', 青: 'blue', 緑: 'green' };
    return (
        '<div class="ap-bnl"><div class="ap-hint">バーの使用履歴' +
        (l.length ? '(新しい順)' : '') +
        '</div>' +
        (bnl.msg ? '<div class="ap-empty">' + E(bnl.msg) + '</div>' : '') +
        (l
            .slice(0, bnl.all ? 100 : 5)
            .map(
                (x) =>
                    '<div class="rec-log bnl-' +
                    C[x.c] +
                    (x.on ? '' : ' off') +
                    '"><b>' +
                    E(x.w) +
                    '</b> <small>' +
                    (MOD_ROLE[x.wk] || '') +
                    '・' +
                    E(qaTimeLabel(x.ts)) +
                    '</small><br>' +
                    x.c +
                    'のバー' +
                    (x.on ? 'に出した' : 'を消した') +
                    ': 「' +
                    E(x.t) +
                    '」</div>'
            )
            .join('') ||
            (bnl.msg
                ? ''
                : '<div class="ap-empty">' + (bnl.list ? 'まだ使われていません' : '読み込み中…') + '</div>')) +
        '<div class="ap-acts">' +
        (l.length > 5 ? act('bnl-more', '', bnl.all ? '5件だけにする' : '全部見る(' + l.length + '件)') : '') +
        act('bnl-load', '', '読み直す') +
        '</div></div>'
    );
}

function subscribeAdminBanners() {
    if (adminBannerRef || !fbDb || fbDb.isBotLocalDb || (typeof fullyOffline !== 'undefined' && fullyOffline)) return;
    adminBannerRef = fbDb.ref(ADMIN_BANNER_PATH);
    const bnR = adminBannerRef;
    healOn(
        bnR,
        'value',
        (snap) => {
            const v = snap.val() || {};
            for (const col in ADMIN_BANNER_COLORS) {
                const b = v[col];
                adminBanners[col] =
                    b && typeof b.m === 'string' && b.m
                        ? {
                              m: b.m.slice(0, 160),
                              from: b.from || '',
                              nm: String(b.nm || '').slice(0, 24),
                              ts: b.ts || 0,
                              ad: b.ad === 1,
                          }
                        : null;
            }
            renderAdminBanners();
        },
        () => adminBannerRef === bnR
    );
}

function unsubscribeAdminBanners(force) {
    if (!force) return;
    if (adminBannerRef) {
        adminBannerRef.off();
        adminBannerRef = null;
    }
    for (const col in ADMIN_BANNER_COLORS) adminBanners[col] = null;
    renderAdminBanners();
}

function setAdminBanner(col, msg) {
    if (!(localIsAdmin || (localMod && col === 'blue')) || !ADMIN_BANNER_COLORS[col]) return;
    const was = adminBanners[col];
    const val = msg ? { m: msg.slice(0, 160), from: localPlayerId, nm: localPlayerName, ts: Date.now(), ad: 1 } : null;
    if (fbDb && !(typeof fullyOffline !== 'undefined' && fullyOffline)) {
        const ref = fbDb.ref(ADMIN_BANNER_PATH + '/' + col);
        const fail = (e) => {
            const why = e && e.code ? String(e.code) : String((e && e.message) || e || '');
            console.warn('お知らせを書き込めませんでした', e);
            showAdminToast(
                /permission/i.test(why)
                    ? 'サーバーに断られた(管理者として認識されていないかも)'
                    : '理由: ' + why.slice(0, 80),
                'お知らせを' + (val ? '出せなかった' : '消せなかった')
            );
        };
        try {
            Promise.resolve(val ? ref.set(val) : ref.remove()).then(() => {
                if (val || was) bnlPut(col, !!val, val ? val.m : was.m);
            }, fail);
        } catch (e) {
            fail(e);
        }
    } else {
        adminBanners[col] = val;
        renderAdminBanners();
    }
}
function renderAdminBanners() {
    let wrap = document.getElementById('admin-banners');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'admin-banners';
        document.body.appendChild(wrap);

        wrap.addEventListener('click', (e) => {
            const t = e.target.closest('[data-banner]');
            if (!t) return;
            e.preventDefault();
            e.stopPropagation();
            const col = t.getAttribute('data-banner');
            const b = adminBanners[col];
            if (!b) return;
            if (adminBannerCollapsed[col] === b.ts) delete adminBannerCollapsed[col];
            else adminBannerCollapsed[col] = b.ts;
            renderAdminBanners();
        });
    }
    let h = '';
    for (const col in ADMIN_BANNER_COLORS) {
        const b = adminBanners[col];
        if (!b) continue;

        if (b.from !== localPlayerId && !b.ad && !isPlayerAdmin(b.from)) continue;
        if (adminBannerCollapsed[col] === b.ts) {
            h += '<div class="ab-bar ab-' + col + ' mini" data-banner="' + col + '" title="開く">お知らせ ▾</div>';
        } else {
            h +=
                '<div class="ab-bar ab-' +
                col +
                '"><span class="ab-from">' +
                adminEsc(b.nm || 'ADMIN') +
                '</span><span class="ab-msg">' +
                adminEsc(b.m) +
                '</span>' +
                '<button class="ab-min" data-banner="' +
                col +
                '" title="小さくする">−</button></div>';
        }
    }
    wrap.innerHTML = h;
}

function adminLogPush(text) {
    const d = new Date();
    const t =
        ('0' + d.getHours()).slice(-2) +
        ':' +
        ('0' + d.getMinutes()).slice(-2) +
        ':' +
        ('0' + d.getSeconds()).slice(-2);
    adminLog.unshift(t + '  ' + text);
    if (adminLog.length > 40) adminLog.length = 40;
}
const ADMIN_CMD_LABELS = {
    kill: 'キル',
    hp: '体力',
    ammo: '弾丸',
    bring: '呼び寄せ',
    aim: 'エイム超強化',
    freeze: '停止',
    launch: '吹っ飛ばす',
    blind: '目潰し',
    disarm: '武器封印',
    spin: 'ぐるぐる',
    nuke: '爆破',
    god: 'ゴッド',
    fly: '飛行',
    speed: '高速',
    kick: 'キック',
    slow: '鈍足',
    vcard: 'ビジターカード',
    invert: '操作反転',
    drain: '弾切れ',
    lowgrav: '低重力',
    dm: 'DM',
    announce: 'アナウンス',
};
function adminCmdLabel(d) {
    let s = ADMIN_CMD_LABELS[d.c] || d.c;
    if (d.c === 'hp') s += d.v > 0 ? (d.v >= 999 ? ' 全回復' : ' +' + d.v) : ' ' + d.v;
    else if ('v' in d && d.c !== 'hp') s += d.v ? ' ON' : ' OFF';
    return s;
}
function adminTargetName(id) {
    if (id === localPlayerId) return '自分';
    if (id === '*') return '全員';
    return (remotePlayers[id] && remotePlayers[id].name) || (remoteMeta[id] && remoteMeta[id].name) || id;
}

function updateAdminCoords() {
    let el = document.getElementById('admin-coords');
    if (!(adminState.coords && localIsAdmin)) {
        if (el) el.style.display = 'none';
        return;
    }
    if (!el) {
        el = document.createElement('div');
        el.id = 'admin-coords';
        document.body.appendChild(el);
    }
    el.style.display = '';
    const deg = ((((state.yaw * 180) / Math.PI) % 360) + 360) % 360;
    el.textContent =
        'X ' +
        player.position.x.toFixed(1) +
        '  Y ' +
        player.position.y.toFixed(1) +
        '  Z ' +
        player.position.z.toFixed(1) +
        '  向き ' +
        deg.toFixed(0) +
        '°  ' +
        gameMode +
        (duel.active ? '/' + activeDuelMap : '');
}

let adminAnnounceTimer = null;
function showAdminAnnounce(text, fromName) {
    if (!text) return;
    let el = document.getElementById('admin-announce');
    if (!el) {
        el = document.createElement('div');
        el.id = 'admin-announce';
        document.body.appendChild(el);
    }
    el.innerHTML = '<div class="aa-title">ADMIN ' + adminEsc(fromName || '') + '</div>' + adminEsc(text);
    el.style.display = 'block';
    if (adminAnnounceTimer) clearTimeout(adminAnnounceTimer);
    adminAnnounceTimer = setTimeout(() => {
        el.style.display = 'none';
    }, 5000);
}

// ============================================================
// チート武器(赤と ライム版)
//   どの武器も「武器を先に置いて、両手をIKで持つ所に付ける」方式。updatePlayerBodyPose の分岐は使わない
//   武器の座標: 原点=持つ所の近く、+Z=前、+Y=上、-X=射手から見て右。単位はメートル
//   当たりは撃った側が判定する。続けて当たる武器は、0.12秒ごとにまとめて送る(1回の上限は CHT[武器].cap)
// ============================================================
const CHT = {
    //  cap: 1回に送れるダメージの上限(ホストの maxHitOf が見る) / speed: 持っている時の移動速度
    eyelaser: {
        cap: 60,
        speed: 1.0,
        equip: 0.45,
        auto: 1,
        tick: 0.1,
        body: 13,
        head: 18,
        range: 140,
        heatUp: 1 / 3.2,
        cool: 1 / 2.2,
    },
    minigun: {
        cap: 15,
        speed: 0.72,
        equip: 0.95,
        auto: 1,
        tick: 0.05,
        body: 10,
        head: 14,
        spinUp: 0.55,
        heatUp: 1 / 6.0,
        cool: 1 / 2.6,
    },
    flamer: {
        cap: 70,
        speed: 0.92,
        equip: 0.75,
        auto: 1,
        tick: 0.1,
        body: 12,
        head: 12,
        range: 9.5,
        cos: Math.cos(0.27),
        burn: 4,
        burnSec: 2.0,
        heatUp: 1 / 4.5,
        cool: 1 / 2.4,
    },
    redpistol: {
        cap: 200,
        speed: 1.0,
        equip: 0.55,
        mag: 2,
        perRound: 1,
        tick: 0.55,
        body: 200,
        head: 200,
        rangeRefill: 1.6,
    },
    aimbot: {
        cap: 14,
        speed: 1.05,
        equip: 0.45,
        auto: 1,
        tick: 0.115,
        body: 13,
        head: 13,
        mag: 28,
        reload: 1.35,
        range: 48,
        cos: Math.cos(0.36),
    },
    banhammer: {
        cap: 200,
        speed: 0.95,
        equip: 0.8,
        swing: 1.02,
        rest: 0.45,
        hitAt: 0.47,
        body: 200,
        head: 200,
        range: 3.3,
        cos: 0.55,
    },
    glitchblade: {
        cap: 60,
        speed: 1.22,
        equip: 0.35,
        swing: 0.36,
        hitAt: 0.13,
        body: 55,
        head: 55,
        range: 3.5,
        cos: 0.35,
        blink: 8.0,
        blinkCd: 3.0,
    },
    wallhack: { cap: 0, speed: 1.0, equip: 0.35, use: 0.42, sec: 8, cd: 20 },
    godmode: { cap: 0, speed: 1.0, equip: 0.35, use: 0.42, sec: 3, cd: 24 },
    holoproj: { cap: 0, speed: 1.0, equip: 0.35, use: 0.42 },
    // ライム版: みんな用。的に撃ち続けた時の毎秒ダメージ(冷却・リロード込み)は、赤のだいたい半分(ミニガン 182→99、グリッチブレード 138→84)。バンハンマーは追放しない
    lt_eyelaser: {
        cap: 40,
        speed: 0.96,
        equip: 0.5,
        auto: 1,
        tick: 0.1,
        body: 9,
        head: 12,
        range: 90,
        heatUp: 1 / 2.4,
        cool: 1 / 2.6,
    },
    lt_minigun: {
        cap: 10,
        speed: 0.68,
        equip: 1.05,
        auto: 1,
        tick: 0.05,
        body: 6.5,
        head: 9,
        spinUp: 0.8,
        heatUp: 1 / 4.5,
        cool: 1 / 3.0,
    },
    lt_flamer: {
        cap: 50,
        speed: 0.9,
        equip: 0.8,
        auto: 1,
        tick: 0.1,
        body: 9,
        head: 9,
        range: 7.5,
        cos: Math.cos(0.24),
        burn: 3,
        burnSec: 1.5,
        heatUp: 1 / 3.6,
        cool: 1 / 2.8,
    },
    lt_redpistol: { cap: 150, speed: 1.0, equip: 0.6, mag: 2, tick: 0.75, body: 70, head: 150, reload: 2.3 },
    lt_aimbot: {
        cap: 7,
        speed: 1.0,
        equip: 0.5,
        auto: 1,
        tick: 0.15,
        body: 6,
        head: 6,
        mag: 20,
        reload: 2.2,
        range: 20,
        cos: Math.cos(0.12),
        lockSec: 0.35,
    }, // lockSec: 狙いが付くまでの時間。必ず当たる武器なので、1つの弾倉(120)では倒し切れない強さにしてある
    lt_banhammer: {
        cap: 90,
        speed: 0.92,
        equip: 0.85,
        swing: 1.02,
        rest: 0.7,
        hitAt: 0.47,
        body: 90,
        head: 90,
        range: 2.9,
        cos: 0.65,
    },
    lt_glitchblade: {
        cap: 36,
        speed: 1.12,
        equip: 0.4,
        swing: 0.36,
        rest: 0.09,
        hitAt: 0.13,
        body: 36,
        head: 36,
        range: 3.0,
        cos: 0.45,
        blink: 5.5,
        blinkCd: 5.5,
    },
    // 武器投票の候補(vt*)。Kar98k の本体は K98 の表
    kar98k: { cap: 100, vote: 1 },
    hmg: {
        cap: 12,
        speed: 0.82,
        equip: 1.05,
        auto: 1,
        tick: 0.09,
        body: 9,
        head: 12,
        mag: 100,
        reserve: 80,
        far: { start: 8, end: 35, body: 2, head: 3 },
    }, // far: 離れると下がる威力
    nailgun: { cap: 13, speed: 1.0, equip: 0.5, auto: 1, tick: 0.12, body: 10, head: 13, mag: 24, reserve: 72 },
    boomerang: {
        cap: 35,
        speed: 1.0,
        equip: 0.35,
        use: 0.42,
        cd: 12,
        body: 25,
        head: 25,
        out: 25,
        back: 35,
        stock: 3,
        regen: 8,
    }, // stock: 続けて投げられる回数。regen 秒ごとに1回戻る
    lt_wallhack: { cap: 0, speed: 1.0, equip: 0.35, use: 0.42, sec: 4, cd: 26 },
    lt_godmode: { cap: 0, speed: 1.0, equip: 0.35, use: 0.42, sec: 1.5, cd: 30 },
};
for (const k of CHT_HAM) CHT[k] = Object.assign({}, CHT.banhammer);
// 色: 赤の武器なら red、ライム版 ならライム。ライム版 のバンハンマーだけは無色(白)
function chtC(k, red, lime) {
    return !isLiteCheat(k) ? red : k === 'lt_banhammer' ? 0xe9edf0 : lime;
}
const CHT_FLUSH = 0.12;
const CHT_KIT = CHT_LIST.concat(VT_KIT); // この仕組みで動く武器(チート武器と、投票の候補)
for (const k of CHT_KIT) {
    const c = CHT[k];
    WEAPON_DAMAGE[k] = { body: c.body || 0, head: c.head || 0 };
    EQUIP_DRAW_DURATION_BY_ITEM[k] = c.equip;
}
BULLET_CONFIG.minigun = { speed: 210, gravity: -2.6, range: 130, tracerLen: 2.3, tracerRadius: 0.024, color: 0xff4a3a };
BULLET_CONFIG.redpistol = {
    speed: 260,
    gravity: -0.6,
    range: 220,
    tracerLen: 3.4,
    tracerRadius: 0.045,
    color: 0xff1430,
};
WEAPON_SPREAD.eyelaser =
    WEAPON_SPREAD.flamer =
    WEAPON_SPREAD.aimbot =
        { base: 0, move: 0, run: 0, air: 0, crouch: 1, ads: 1, bloom: 0, bloomMax: 0, recover: 1 };
WEAPON_SPREAD.minigun = {
    base: 0.013,
    move: 0.008,
    run: 0.014,
    air: 0.03,
    crouch: 0.7,
    ads: 1,
    bloom: 0.0016,
    bloomMax: 0.016,
    recover: 0.09,
};
BULLET_CONFIG.hmg = { speed: 230, gravity: -2.6, range: 160, tracerLen: 2.8, tracerRadius: 0.024, color: 0xffb648 };
BULLET_CONFIG.nailgun = { speed: 64, gravity: -8.5, range: 60, tracerLen: 0.42, tracerRadius: 0.012, color: 0xe6eef4 };
WEAPON_SPREAD.hmg = {
    base: 0.04,
    move: 0.012,
    run: 0.07,
    air: 0.08,
    crouch: 1,
    ads: 1,
    bloom: 0,
    bloomMax: 0,
    recover: 1,
}; // base は updateVt が毎フレーム決める(撃ち続けるほど小さくなる)
WEAPON_SPREAD.nailgun = {
    base: 0.007,
    move: 0.01,
    run: 0.018,
    air: 0.034,
    crouch: 0.65,
    ads: 1,
    bloom: 0.0022,
    bloomMax: 0.02,
    recover: 0.16,
};
weaponBloom.hmg = weaponBloom.nailgun = 0;
SHIELD_BLOCKABLE_WEAPONS.push('hmg', 'nailgun', 'boomerang');
WEAPON_SPREAD.redpistol = {
    base: 0.002,
    move: 0.006,
    run: 0.014,
    air: 0.02,
    crouch: 0.6,
    ads: 1,
    bloom: 0,
    bloomMax: 0,
    recover: 1,
};
for (const k of ['minigun', 'redpistol'])
    BULLET_CONFIG['lt_' + k] = Object.assign({}, BULLET_CONFIG[k], { color: 0xb4ff1e });
for (const k of ['eyelaser', 'flamer', 'aimbot', 'minigun', 'redpistol']) {
    WEAPON_SPREAD['lt_' + k] = WEAPON_SPREAD[k];
    weaponBloom[k] = weaponBloom['lt_' + k] = 0;
    SHIELD_BLOCKABLE_WEAPONS.push(k, 'lt_' + k);
} // メレーは盾を貫く(ほかのメレーと同じ)
Object.assign(WEAPON_SLOT_ICONS, {
    hmg: '<path d="M2 26 H12 V22 H40 V26 H62 V30 H40 V34 H30 V46 H18 V36 H12 V38 H2Z M42 32 H46 V44 H42Z" fill="currentColor"/><path d="M16 38 Q8 42 8 52" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="2.5 2"/>',
    nailgun:
        '<path d="M6 16 H40 V32 H26 L20 54 H8 L13 32 H6Z M42 21 H54 V27 H42Z M54 23 H62 V25 H54Z" fill="currentColor"/><path d="M46 30 L28 50" stroke="currentColor" stroke-width="6"/>',
    boomerang:
        '<path d="M8 50 Q32 -14 56 50" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/>',
    eyelaser:
        '<circle cx="18" cy="26" r="9" fill="currentColor"/><circle cx="46" cy="26" r="9" fill="currentColor"/><path d="M18 26 L8 58 M46 26 L56 58" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
    minigun:
        '<path d="M4 24 H22 V42 H4Z M22 24 H60 V28 H22Z M22 31 H60 V35 H22Z M22 38 H60 V42 H22Z M8 42 H16 V56 H8Z" fill="currentColor"/>',
    flamer: '<path d="M4 30 H42 V38 H4Z M10 38 H18 V54 H10Z M24 40 H40 V52 H24Z M44 34 Q50 20 62 22 Q56 32 62 44 Q50 48 44 34Z" fill="currentColor"/>',
    redpistol: '<path d="M6 18 H58 V26 H6Z M6 28 H58 V36 H6Z M8 36 H24 L18 58 H4Z" fill="currentColor"/>',
    aimbot: '<path d="M6 34 H44 V44 H6Z M10 44 H22 L18 60 H6Z" fill="currentColor"/><circle cx="44" cy="18" r="11" fill="none" stroke="currentColor" stroke-width="4"/><path d="M44 3 V12 M44 24 V33 M29 18 H38 M50 18 H59" stroke="currentColor" stroke-width="3"/>',
    banhammer:
        '<path d="M4 8 H14 V34 H4Z M50 8 H60 V34 H50Z M16 11 H48 V31 H16Z M28 33 H36 V62 H28Z" fill="currentColor"/>',
    glitchblade:
        '<path d="M30 4 H38 V14 H30Z M26 15 H34 V25 H26Z M31 26 H39 V36 H31Z M27 37 H35 V44 H27Z M20 45 H44 V50 H20Z M29 51 H35 V62 H29Z" fill="currentColor"/>',
    wallhack:
        '<path d="M18 4 H46 V60 H18Z" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="32" cy="22" r="5" fill="currentColor"/><path d="M24 46 Q24 30 32 30 Q40 30 40 46Z" fill="currentColor"/>',
    holoproj:
        '<path d="M20 46 H44 L48 56 H16Z" fill="currentColor"/><path d="M32 45 L10 32 V8 H54 V32Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M27 14 L39 21 L27 28Z" fill="currentColor"/>',
    godmode:
        '<circle cx="32" cy="34" r="11" fill="currentColor"/><ellipse cx="32" cy="34" rx="27" ry="9" fill="none" stroke="currentColor" stroke-width="4"/><ellipse cx="32" cy="10" rx="13" ry="4" fill="none" stroke="currentColor" stroke-width="4"/>',
});
for (const k of CHT_FULL) WEAPON_SLOT_ICONS['lt_' + k] = WEAPON_SLOT_ICONS[k];
for (const k of CHT_HAM) WEAPON_SLOT_ICONS[k] = WEAPON_SLOT_ICONS.banhammer;
