// 保存
function accDirty() {
    const now = accCollect(),
        d = {};
    let n = 0;
    for (const k in now)
        if (now[k] !== acc.saved[k]) {
            d['set/' + k] = now[k];
            n++;
        }
    return n ? { d, now } : null;
}

function accSaveNow() {
    if (!acc.ready) return Promise.resolve();
    const x = accDirty(),
        upd = x ? x.d : {};
    if (acc.playT >= 60) {
        const t = Math.floor(acc.playT);
        acc.playT -= t;
        acc.st.pt = (acc.st.pt || 0) + t;
        upd['st/pt'] = acc.st.pt;
    }
    if (!Object.keys(upd).length) return Promise.resolve();
    const before = acc.saved;
    if (x) {
        acc.saved = x.now;
        Object.assign(acc.set, x.now);
    }
    return accReq('PATCH', accPath('accounts', acc.aid), upd).catch((e) => {
        acc.saved = before;
        throw e;
    });
}

function updateAccount(delta) {
    if (!acc.ready) return;
    acc.playT += delta;
    acc.saveT += delta;
    if (acc.saveT < 4) return;
    acc.saveT = 0;
    crpFlush();
    if (acc.busy || duel.active) return; // 試合中は書かない
    if (accDirty() || acc.playT >= 300) {
        acc.busy = true;
        accSaveNow()
            .catch(() => {})
            .then(() => {
                acc.busy = false;
            });
    }
}

// 戦績(参考記録)。対人のデュエル全部。ボット戦・射撃場・観戦は入れない
function accIsPvp() {
    return (
        duel.active && !!duel.roomId && !isBotRoomId(duel.roomId) && !botMatch.active && !duel.spectator && !srv.viewer
    );
}
var accLastMatch = '';
function accRecordMatch(won, left) {
    if (!accIsPvp()) return;
    gemReport(won, left);
    const id = duel.roomId + '|' + (duel.matchId || '');
    if (accLastMatch === id || !accMatchT0) return; // 同じ試合を2回数えない・始まる前に終わったものは数えない
    accLastMatch = id;
    accLsSet(ACC_LIVE_KEY, null);
    if (!acc.ready) return;
    const S = duelStatOf(localPlayerId),
        sc = duel.scores || {},
        mode = rankNow.on ? RANK_MODE : duel.mode;
    const others = Object.keys(duel.teams || {})
        .filter((x) => duel.teams[x] !== duel.myTeam)
        .map((x) => (remoteMeta[x] && remoteMeta[x].name) || (remotePlayers[x] && remotePlayers[x].name) || '')
        .filter(Boolean);
    accCountMatch({
        w: !!won,
        left: !!left,
        md: mode,
        mp: duel.map || '',
        sc: isDuelFfa()
            ? ''
            : (sc[duel.myTeam] || 0) +
              '-' +
              Math.max(
                  0,
                  ...Object.keys(sc)
                      .filter((t) => t !== duel.myTeam)
                      .map((t) => sc[t] || 0)
              ),
        op: (others.length ? others : [duel.opponentName || '']).join('、').slice(0, 60),
        k: S.k,
        d: S.d,
        a: S.a,
        sec: accMatchT0 ? Math.round((Date.now() - accMatchT0) / 1000) : 0,
    });
}
var accMatchT0 = 0;
function accCountMatch(r) {
    const st = acc.st,
        aid = acc.aid;
    st.m++;
    if (r.w) {
        st.w++;
        st.s++;
        st.b = Math.max(st.b, st.s);
    } else {
        st.l++;
        st.s = 0;
    }
    st.k += r.k | 0;
    st.d += r.d | 0;
    st.a += r.a | 0;
    st.t += r.sec | 0;
    const key = r.md.replace(/[^\w]/g, '_'),
        md = st.md || (st.md = {}),
        M = md[key] || (md[key] = { w: 0, l: 0 });
    M[r.w ? 'w' : 'l']++;
    const mp = st.mp || (st.mp = {});
    if (r.mp) {
        const P = mp[r.mp] || (mp[r.mp] = { w: 0, l: 0 });
        P[r.w ? 'w' : 'l']++;
    }
    const t = Date.now(),
        upd = {},
        h = { t, r: r.left ? 'x' : r.w ? 'w' : 'l', md: r.md, mp: r.mp, sc: r.sc, op: r.op, k: r.k | 0, d: r.d | 0 };
    acc.hist[t] = h;
    upd['hist/' + t] = h;
    upd.st = st;
    const ks = Object.keys(acc.hist).sort();
    while (ks.length > ACC_HIST_MAX) {
        const o = ks.shift();
        delete acc.hist[o];
        upd['hist/' + o] = null;
    }
    const send = (n) =>
        accReq('PATCH', accPath('accounts', aid), upd).catch((e) => {
            if (n < 5 && acc.aid === aid) setTimeout(() => send(n + 1), 8000 * (n + 1));
        });
    send(0);
    accSyncUi();
}

// 使った武器ごとのキル数
function accCountWeapon(data) {
    if (!acc.ready || !accIsPvp() || data.killer !== localPlayerId || data.victim === localPlayerId || !data.weaponKind)
        return;
    const wk = acc.st.wk || (acc.st.wk = {}),
        k = String(data.weaponKind).replace(/[^\w]/g, '_').slice(0, 24);
    wk[k] = (wk[k] || 0) + 1;
}

// 試合の途中でページを閉じても負けになるように、始まったら印を置いておく
function accMatchStarted() {
    if (!accIsPvp()) return;
    accMatchT0 = Date.now();
    if (acc.ready)
        accLsSet(
            ACC_LIVE_KEY,
            JSON.stringify({
                a: acc.aid,
                md: rankNow.on ? RANK_MODE : duel.mode,
                mp: duel.map || '',
                op: String(duel.opponentName || (remoteMeta[duel.opponentId] || {}).name || '').slice(0, 60),
                t: Date.now(),
            })
        );
}

function accFlushLive() {
    let o = null;
    try {
        o = JSON.parse(accLs(ACC_LIVE_KEY) || 'null');
    } catch (e) {}
    if (!o || duel.active) return;
    accLsSet(ACC_LIVE_KEY, null);
    if (o.a === acc.aid)
        accCountMatch({
            w: false,
            left: true,
            md: o.md || '1v1',
            mp: o.mp || '',
            sc: '',
            op: o.op || '',
            k: 0,
            d: 0,
            a: 0,
            sec: 0,
        });
}

// 途中で抜けた(相手がまだいて、試合が始まっていた)なら負け
function accOnExitDuel() {
    if (!accIsPvp() || duel.phase === 'matchEnd') return;
    if (!Object.keys(remotePlayers).some((id) => duel.teams[id] && duel.teams[id] !== duel.myTeam)) return;
    if (accMatchT0 && duel.phase !== 'none') accRecordMatch(false, true);
    rankOnLeave();
}

function accFetchRank() {
    if (!acc.aid) return Promise.resolve();
    return accReq('GET', accPath('rank', acc.aid)).then(
        (v) => {
            acc.rank = v;
        },
        () => {
            acc.rank = null;
        }
    );
}

// IDカードの画面
const ACC_MODE_NAMES = {
    '1v1': '1v1',
    '2v2': '2v2',
    '3v3': '3v3',
    '2v1': '2v1',
    '3v2': '3v2',
    '2v2v2': '2v2v2',
    ffa: 'FFA',
    r1v1: 'ランク 1v1',
    ch1v1: 'チートランブル 1v1',
    ch2v2: 'チートランブル 2v2',
};
const ACC_MAP_NAMES = {};
function accFmtDate(t) {
    if (!t) return '--';
    const d = new Date(t);
    return (
        d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0')
    );
}

function accFmtDur(s) {
    s = s | 0;
    const h = Math.floor(s / 3600),
        m = Math.floor((s % 3600) / 60);
    return h ? h + '時間' + m + '分' : m + '分';
}

function accPhoto() {
    // 今のスキンで写真を撮る
    if (acc.photo) return acc.photo;
    const rig = podPhotoSetup();
    if (!rig) return '';
    try {
        applySkinToModel(rig.figure, localSkinPack());
        const c = podPhotoRender(0xf0f0f0, localBadgeOn());
        applySkinToModel(rig.figure, 0);
        acc.photo = c ? c.toDataURL('image/png') : '';
    } catch (e) {
        acc.photo = '';
    }
    return acc.photo;
}

function accEnsureUi() {
    if (acc.el) return acc.el;
    const ov = document.createElement('div');
    ov.id = 'acc-overlay';
    ov.innerHTML = '<div id="acc-card" role="dialog" aria-label="Breaklineアカウント"></div>';
    document.body.appendChild(ov);
    acc.el = ov;
    ov.addEventListener('click', (e) => {
        if (e.target === ov) {
            accClose();
            return;
        }
        const b = e.target.closest('[data-acc]');
        if (b) accDo(b.dataset.acc, b);
    });
    ov.addEventListener('submit', (e) => {
        e.preventDefault();
        accSubmit(e.target);
    });
    for (const t of ['keydown', 'keyup', 'keypress'])
        ov.addEventListener(t, (e) => {
            e.stopPropagation();
            if (t === 'keydown' && e.key === 'Escape') accClose();
        });
    for (const t of ['mousedown', 'pointerdown', 'touchstart', 'touchmove'])
        ov.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
    return ov;
}
var accOpenNow = false;
function accOpen(view) {
    if (duel.active || gameMode !== 'lobby') return;
    if (accMigNeed()) view = 'mig';
    accEnsureUi();
    accOpenNow = true;
    acc.view = view || 'card';
    acc.msg = '';
    acc.photo = null;
    blExitLock();
    for (const k in keys) keys[k] = false;
    state.moveForward = state.moveRight = 0;
    acc.el.classList.add('show');
    accRender();
    if (acc.aid)
        accFetchRank().then(() => {
            if (accOpenNow) accRender();
        });
}

function accCloseForce() {
    if (accOpenNow) {
        accOpenNow = false;
        acc.el.classList.remove('show');
    }
}

function accClose() {
    if (!accOpenNow || accMigNeed()) return; // 名前を決め直すか、ログアウトするまで閉じない
    accOpenNow = false;
    acc.el.classList.remove('show');
    if (!loadoutScreenOpen && !isMobileDevice() && startOverlay.style.display === 'none') blRequestLock();
}

function accSyncUi() {
    const l = document.querySelector('#acc-btn .acc-btn-label');
    if (l) l.textContent = acc.aid ? acc.name : 'アカウント';
    const b = document.getElementById('acc-btn');
    if (b) b.classList.toggle('in', !!acc.aid);
    const inp = document.getElementById('settings-username-input'),
        sv = document.getElementById('settings-username-save-btn');
    if (inp) {
        inp.disabled = !!acc.aid;
        inp.value = localPlayerName;
    }
    if (sv) {
        sv.disabled = !!acc.aid;
        sv.style.opacity = acc.aid ? 0.4 : '';
    }
    if (accOpenNow) accRender();
}

function accRender() {
    if (!acc.el) return;
    const card = acc.el.querySelector('#acc-card'),
        E = adminEsc,
        inn = !!acc.aid,
        st = acc.st || ACC_ST0,
        top = card.scrollTop;
    const btn = (a, t, c) =>
        '<button type="button" class="acc-b ' + (c || '') + '" data-acc="' + a + '">' + t + '</button>';
    let h =
        '<div class="acc-head"><b>BREAKLINE <i>ID</i></b><span>' +
        (inn ? 'アカウント' : 'ゲスト') +
        '</span><button type="button" class="acc-x" data-acc="close" aria-label="閉じる">×</button></div>';
    if (acc.view === 'card' || acc.view === 'stats') {
        h +=
            '<div class="acc-main"><div class="acc-photo"><img alt="" src="' +
            accPhoto() +
            '"></div><div class="acc-who"><small>NAME</small><h3>' +
            E(inn ? acc.name : localPlayerName) +
            (localBadgeOn() ? '<em>ADMIN</em>' : '') +
            '</h3>' +
            (inn
                ? '<dl><dt>登録日</dt><dd>' +
                  accFmtDate(acc.info.ts) +
                  '</dd><dt>会員番号</dt><dd>' +
                  accMemberNo() +
                  '</dd></dl>'
                : '<dl><dt>種類</dt><dd>GUEST</dd><dt>会員番号</dt><dd>----</dd></dl>') +
            '</div></div>';
    }
    if (acc.view === 'card') {
        if (inn) {
            const g = st.w + st.l,
                wr = g ? Math.round((st.w / g) * 100) + '%' : '--';
            h +=
                '<div class="acc-rank">' +
                rankCardHtml() +
                '</div><div class="acc-nums"><div><small>勝率</small><b>' +
                wr +
                '</b></div><div><small>勝敗</small><b>' +
                st.w +
                '勝' +
                st.l +
                '敗</b></div><div><small>連勝</small><b>' +
                st.s +
                '</b></div><div><small>最高連勝</small><b>' +
                st.b +
                '</b></div></div>';
        } else
            h +=
                '<div class="acc-guest">ログインすると、戦績・ランク・設定が残ります。<br>どの端末からでも、同じ名前で続きから遊べます。</div>';
        const sk =
            SKIN_SLOT_IDS.map((k) => SKINS[k][skinChoice[k]] || SKINS[k][0])
                .filter((x) => x.id !== 'none')
                .map((x) => E(x.name))
                .join('・') || 'なし';
        h +=
            '<div class="acc-gear"><small>ロードアウト</small><div class="acc-lo">' +
            LOADOUT_CATEGORIES.map(
                (c) =>
                    '<div>' +
                    weaponIconSvg(currentLoadout[c.id], 'acc-wi') +
                    '<span>' +
                    E(WEAPON_DISPLAY_NAME[currentLoadout[c.id]] || '') +
                    '</span></div>'
            ).join('') +
            '</div>' +
            '<div class="acc-line"><small>スキン</small><span>' +
            sk +
            '</span><small>フィニッシャー</small><span>' +
            E((FINISHERS.find((f) => f.id === finisherChoice) || FINISHERS[0]).name) +
            '</span><small>キルサウンド</small><span>' +
            E(killSndOf(killSnd.id).name) +
            '</span></div></div>';
        h +=
            '<div class="acc-btns">' +
            (inn
                ? btn('stats', '詳しい戦績') +
                  (adminReal() ? '' : btn('dm', '管理者へのDM' + (dmUnread() ? '<i class="dm-un">未読</i>' : ''))) +
                  btn('pass', 'パスワード変更') +
                  btn('logout', 'ログアウト', 'red')
                : btn('login', 'ログイン', 'main') +
                  btn('reg', '新規登録', 'main2') +
                  btn('recover', 'パスワードを忘れた')) +
            '</div>';
        if (adminReal())
            h +=
                '<form class="acc-form admin" data-form="issue"><label>管理者: 復旧コードを出す(1回だけ・24時間有効)<input name="n" maxlength="16" placeholder="本人のユーザーネーム" autocomplete="off"></label><button class="acc-b" type="submit">コードを出す</button></form><div class="acc-btns">' +
                btn('holds', 'ランク戦の保留を見る') +
                '</div>';
    } else if (acc.view === 'stats' && inn) {
        const row = (o, names) =>
            Object.keys(o || {})
                .sort((a, b) => o[b].w + o[b].l - (o[a].w + o[a].l))
                .map((k) => {
                    const v = o[k],
                        n = v.w + v.l;
                    return (
                        '<tr><td>' +
                        E(names[k] || k) +
                        '</td><td>' +
                        n +
                        '試合</td><td>' +
                        v.w +
                        '勝' +
                        v.l +
                        '敗</td><td>' +
                        (n ? Math.round((v.w / n) * 100) : 0) +
                        '%</td></tr>'
                    );
                })
                .join('') || '<tr><td>まだありません</td></tr>';
        const wk = Object.entries(st.wk || {})
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6);
        h +=
            '<div class="acc-nums"><div><small>キル</small><b>' +
            st.k +
            '</b></div><div><small>デス</small><b>' +
            st.d +
            '</b></div><div><small>K/D</small><b>' +
            (st.d ? (st.k / st.d).toFixed(2) : st.k.toFixed(2)) +
            '</b></div><div><small>遊んだ時間</small><b>' +
            accFmtDur(st.pt || 0) +
            '</b></div></div>' +
            '<h4>モード別</h4><table>' +
            row(st.md, ACC_MODE_NAMES) +
            '</table><h4>マップ別</h4><table>' +
            row(st.mp, DUEL_MAP_LABELS_SAFE()) +
            '</table>' +
            '<h4>よく倒した武器</h4><table>' +
            (wk
                .map(([k, n]) => '<tr><td>' + E(WEAPON_DISPLAY_NAME[k] || k) + '</td><td>' + n + 'キル</td></tr>')
                .join('') || '<tr><td>まだありません</td></tr>') +
            '</table>' +
            '<h4>最近の試合</h4><table class="hist">' +
            (Object.values(acc.hist)
                .sort((a, b) => b.t - a.t)
                .slice(0, 15)
                .map(
                    (x) =>
                        '<tr class="' +
                        E(x.r) +
                        '"><td>' +
                        ({ w: '勝ち', l: '負け', x: '途中抜け' }[x.r] || '') +
                        '</td><td>' +
                        E(ACC_MODE_NAMES[x.md] || x.md) +
                        '</td><td>' +
                        E(x.sc || '') +
                        '</td><td>' +
                        E(x.op || '') +
                        '</td></tr>'
                )
                .join('') || '<tr><td>まだありません</td></tr>') +
            '</table>' +
            '<p class="acc-note">この戦績は参考記録です。ランク戦のポイントは、別に照合してから付きます。</p><div class="acc-btns">' +
            btn('card', '戻る') +
            '</div>';
    } else if (acc.view === 'dm' && inn) {
        h +=
            '<div class="acc-form"><h3>管理者へのDM</h3></div><p class="acc-note">ここの内容を読めるのは、あなたと管理者だけです。パスワードは書かないでください(管理者が聞くこともありません)。</p><div id="dm-log" class="dm-log">' +
            dmLogHtml(dm.msgs, 'u') +
            '</div>' +
            '<form class="acc-form dm-form" data-form="dm"><input id="dm-input" name="t" type="text" maxlength="' +
            DM_MAX +
            '" autocomplete="off" placeholder="メッセージ(' +
            DM_MAX +
            '文字まで)" value="' +
            E(dm.draft) +
            '"><button class="acc-b main" type="submit">送る</button></form><p id="dm-say" class="acc-note">' +
            E(dm.msg) +
            '</p><div class="acc-btns">' +
            btn('card', '戻る') +
            '</div>';
    } else if (acc.view === 'holds') {
        const H = acc.holds,
            rep = (n, x) =>
                '<tr><td>' +
                E(decodeURIComponent(n)) +
                '</td><td>' +
                (x
                    ? (x.w ? '勝ち' : '負け') +
                      ['', '(自分が抜けた)', '(相手が抜けた)'][x.x | 0] +
                      '</td><td>' +
                      (x.ms | 0) +
                      '-' +
                      (x.os | 0) +
                      '</td><td>' +
                      (x.t | 0) +
                      '秒</td><td>与' +
                      (x.dd | 0) +
                      '/受' +
                      (x.dt | 0)
                    : '報告なし') +
                '</td></tr>';
        h +=
            '<div class="acc-form"><h3>ランク戦の保留</h3></div>' +
            (!H
                ? '<p class="acc-note">読み込み中…</p>'
                : Object.keys(H).length
                  ? Object.keys(H)
                        .map(
                            (k) =>
                                '<div class="acc-gear"><b>' +
                                E((H[k].why || []).join(' / ')) +
                                '</b><table>' +
                                rep(H[k].m.a, H[k].a) +
                                rep(H[k].m.b, H[k].b) +
                                '</table><div class="acc-btns" data-room="' +
                                E(k) +
                                '">' +
                                btn('v:a', E(decodeURIComponent(H[k].m.a)) + 'の勝ち') +
                                btn('v:b', E(decodeURIComponent(H[k].m.b)) + 'の勝ち') +
                                btn('v:void', '無効にする', 'red') +
                                '</div></div>'
                        )
                        .join('')
                  : '<p class="acc-note">保留はありません</p>') +
            '<div class="acc-btns">' +
            btn('card', '戻る') +
            '</div>';
    } else {
        const F = {
            login: [
                'ログイン',
                [
                    ['n', 'ユーザーネーム', 'text', 'username'],
                    ['p', 'パスワード', 'password', 'current-password'],
                ],
                'ログインする',
            ],
            reg: [
                '新規登録',
                [
                    ['n', 'ユーザーネーム(16文字まで)', 'text', 'username'],
                    ['p', 'パスワード(' + ACC_MIN_PASS + '文字以上)', 'password', 'new-password'],
                    ['p2', 'パスワード(もう一度)', 'password', 'new-password'],
                ],
                '登録する',
            ],
            recover: [
                'パスワードを忘れた',
                [
                    ['n', 'ユーザーネーム', 'text', 'username'],
                    ['c', '復旧コード(8文字)', 'text', 'one-time-code'],
                    ['p', '新しいパスワード(' + ACC_MIN_PASS + '文字以上)', 'password', 'new-password'],
                    ['p2', '新しいパスワード(もう一度)', 'password', 'new-password'],
                ],
                '復旧する',
            ],
            mig: [
                '新しい名前とパスワードを決める',
                (acc.oldOk ? [] : [['o', '今のパスワード', 'password', 'current-password']]).concat([
                    ['n', '新しいユーザーネーム(16文字まで)', 'text', 'username'],
                    ['p', '新しいパスワード(' + ACC_MIN_PASS + '文字以上)', 'password', 'new-password'],
                    ['p2', '新しいパスワード(もう一度)', 'password', 'new-password'],
                ]),
                '決める',
            ],
            pass: [
                'パスワード変更',
                [
                    ['o', '今のパスワード', 'password', 'current-password'],
                    ['p', '新しいパスワード(' + ACC_MIN_PASS + '文字以上)', 'password', 'new-password'],
                    ['p2', '新しいパスワード(もう一度)', 'password', 'new-password'],
                ],
                '変更する',
            ],
        }[acc.view];
        const note = {
            reg: '名前は登録したあなた専用になります。あとから変えられません。今の設定はそのままアカウントに入り、戦績は0から始まります。<br>メールアドレスは登録しないので、パスワードを忘れると管理者にしか戻せません。',
            recover:
                '管理者に、自分のユーザーネームを伝えて「復旧コード」をもらってください。コードは1回だけ、24時間使えます。',
            login: '',
            pass: '',
            mig:
                '「' +
                E(ngMask(acc.name)) +
                '」は、禁止ワードが入っているため無期限BANされました。この名前はもう使えません。<br>戦績・ランク・設定は、そのまま新しい名前に引き継がれます。',
        }[acc.view];
        h +=
            '<form class="acc-form" data-form="' +
            acc.view +
            '"><h3>' +
            F[0] +
            '</h3>' +
            F[1]
                .map(
                    (f) =>
                        '<label>' +
                        f[1] +
                        '<input name="' +
                        f[0] +
                        '" type="' +
                        f[2] +
                        '" autocomplete="' +
                        f[3] +
                        '" maxlength="' +
                        (f[0] === 'n' ? 16 : 64) +
                        '" autocapitalize="off" spellcheck="false"></label>'
                )
                .join('') +
            (note ? '<p class="acc-note">' + note + '</p>' : '') +
            '<button class="acc-b main" type="submit"' +
            (acc.formBusy ? ' disabled' : '') +
            '>' +
            (acc.formBusy ? '通信中…' : F[2]) +
            '</button></form><div class="acc-btns">' +
            (acc.view === 'mig' ? btn('logout', 'ログアウトしてゲストで遊ぶ') : btn('card', '戻る')) +
            '</div>';
    }
    h += '<div class="acc-msg">' + E(acc.msg || '') + '</div>';
    const typing = document.activeElement && document.activeElement.id === 'dm-input';
    card.innerHTML = h;
    card.scrollTop = top;
    if (acc.view === 'dm') {
        const l = document.getElementById('dm-log'),
            i = document.getElementById('dm-input');
        if (l) l.scrollTop = l.scrollHeight;
        if (typing && i) {
            i.focus();
            i.setSelectionRange(i.value.length, i.value.length);
        }
    }
}

function DUEL_MAP_LABELS_SAFE() {
    return DUEL_MAP_LABEL;
}

function accDo(a, el) {
    if (acc.formBusy) return;
    if (a.startsWith('v:') && el) {
        const room = el.parentElement.dataset.room;
        accRun(
            rankVerdict(room, a.slice(2)).then(() => {
                if (acc.holds) delete acc.holds[room];
            }),
            '決めました(1分以内に反映されます)',
            'holds'
        );
        return;
    }
    if (a === 'holds') {
        acc.holds = null;
        rankLoadHolds().then(
            (v) => {
                acc.holds = v;
                accRender();
            },
            (e) => accSay(accErr(e))
        );
    }
    if (a === 'close') {
        accClose();
        return;
    }
    if (a === 'logout') {
        accRun(accLogout(), 'ログアウトしました', 'card');
        return;
    }
    if (accMigNeed()) a = 'mig';
    if (gate.on && a === 'card' && !acc.aid) {
        accClose();
        return;
    } // 入口の「戻る」は、選ぶ画面へ
    if (a === 'dm') {
        dm.msg = '';
        dm.msgs = null;
        dm.at = 0;
    }
    acc.view = a;
    acc.msg = '';
    accRender();
    acc.el.querySelector('#acc-card').scrollTop = 0;
    const f = acc.el.querySelector('.acc-form:not(.admin) input');
    if (f && !isMobileDevice()) f.focus();
}

function accSay(t) {
    acc.msg = t;
    const m = acc.el && acc.el.querySelector('.acc-msg');
    if (m) m.textContent = t;
}

function accRun(p, okMsg, next) {
    acc.formBusy = true;
    accSay('通信中…');
    const sb = acc.el && acc.el.querySelector('.acc-form button[type=submit]');
    if (sb) sb.disabled = true;
    return p.then(
        (r) => {
            acc.formBusy = false;
            if (next) acc.view = next;
            acc.msg = typeof okMsg === 'function' ? okMsg(r) : okMsg;
            accRender();
        },
        (e) => {
            acc.formBusy = false;
            if (sb) sb.disabled = false;
            const t = String((e && e.message) || '');
            accSay(t.startsWith('say:') ? t.slice(4) : accErr(e));
        }
    );
}

function accSubmit(f) {
    if (acc.formBusy) return;
    const v = {};
    f.querySelectorAll('input').forEach((i) => {
        v[i.name] = i.value;
    });
    if ('p2' in v && v.p !== v.p2) {
        accSay('パスワードが2つとも同じになるように入れてください');
        return;
    }
    if (fullyOffline) {
        accSay('オフラインモードです。設定で切ってからもう一度');
        return;
    }
    const k = f.dataset.form;
    if (k === 'dm') {
        dmSend(v.t);
        return;
    }
    if (k === 'mig')
        accRun(accMigrate(v.n, v.p, v.o), () => '「' + acc.name + '」に変わりました。データは引き継いでいます', 'card');
    else if (k === 'login')
        accRun(accLogin(v.n, v.p), () => (accMigNeed() ? '' : 'おかえりなさい、' + acc.name + 'さん'), 'card').then(
            accMigTick
        );
    else if (k === 'reg') accRun(accRegister(v.n, v.p), () => '登録しました。ようこそ、' + acc.name + 'さん', 'card');
    else if (k === 'recover')
        accRun(
            accRecover(v.n, v.c, v.p),
            () => (accMigNeed() ? '' : '復旧しました。新しいパスワードを忘れないように'),
            'card'
        ).then(accMigTick);
    else if (k === 'pass') accRun(accChangePass(v.o, v.p), 'パスワードを変えました', 'card');
    else if (k === 'issue') accIssueCode(v.n);
}

function accIssueCode(name) {
    const aid = nameKeyOf(accCleanName(name));
    if (!aid || !adminReal()) return;
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
        r = new Uint8Array(8);
    crypto.getRandomValues(r);
    const c = Array.from(r, (b) => A[b & 31]).join('');
    accRun(
        accFetch('GET', accPath('accNames', aid)).then((v) => {
            if (!v) throw new Error('say:その名前のアカウントはありません');
            return accAnonReq('PUT', accPath('accReset', aid), {
                c,
                exp: Date.now() + nameServerOffset + ACC_RESET_MS,
            }).then(() => v.n);
        }),
        (n) => n + 'さんの復旧コード: ' + c.slice(0, 4) + '-' + c.slice(4) + '(24時間・1回だけ)'
    );
}
window.addEventListener('pagehide', () => {
    if (acc.ready && !duel.active) accSaveNow().catch(() => {});
});
