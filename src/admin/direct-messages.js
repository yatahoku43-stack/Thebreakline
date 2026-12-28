// ===== 管理者とのDM =====
//   アカウントを持っている人と、本物の管理者だけのやりとり(ミニ管理者は読めない)。共通の置き場に、名前(アカウント)ごとに1つ
//     dm/<名前>/<番号> = { f: 'u'本人 / 'a'管理者, n: 名前, t: 本文, ts }
//     dmIdx/<名前> = { n, ts, by, t: 最後の文の頭, ru: 本人が読んだ時刻, ra: 管理者が読んだ時刻 }
//   つなぎっぱなしにせず REST で見に行く(同時接続の枠を使わない)。ふだんは dmIdx だけを見て、変わった時だけ本文を読む
const DM_MAX = 300,
    DM_SHOW = 50,
    DM_GAP_MS = 5200; // ルール側は5秒
const dm = {
    idx: null,
    msgs: null,
    gotTs: 0,
    draft: '',
    msg: '',
    at: 0,
    busy: false,
    sending: false,
    sentAt: 0,
    toastTs: 0,
    wait: 0,
};
const dmA = {
    list: {},
    max: 0,
    first: true,
    sel: null,
    selN: '',
    msgs: null,
    gotTs: 0,
    draft: '',
    msg: '',
    at: 0,
    busy: false,
    sending: false,
    del: false,
    wait: 0,
};
const DM_SV = { '.sv': 'timestamp' };
function dmHubReq(method, path, body, query) {
    return fsvAuth(0).then(() => rlAuth(rlUser(0), (t) => accFetch(method, path, body, t, query), method === 'GET'));
}
function dmUnread() {
    return !!(dm.idx && dm.idx.by === 'a' && dm.idx.ts > (dm.idx.ru || 0));
}
function dmaUnread(x) {
    return x.by === 'u' && x.ts > (x.ra || 0);
}
function dmaCount() {
    let n = 0;
    for (const k in dmA.list) if (dmaUnread(dmA.list[k])) n++;
    return n;
}
function dmViewOpen() {
    return accOpenNow && acc.view === 'dm' && !!acc.aid;
}
function dmDots() {
    const a = document.getElementById('acc-btn'),
        b = document.getElementById('admin-panel-btn');
    if (a) a.classList.toggle('dm-new', dmUnread());
    if (b) b.classList.toggle('dm-new', (adminReal() && dmaCount() > 0) || stfUnread() > 0);
}
function dmLogHtml(msgs, me) {
    if (!msgs) return '<p class="dm-none">読み込み中…</p>';
    const l = Object.values(msgs)
        .filter((m) => m && m.t)
        .sort((x, y) => x.ts - y.ts);
    return (
        l
            .map(
                (m) =>
                    '<div class="dm-m' +
                    (m.f === me ? ' me' : '') +
                    '"><div class="dm-t">' +
                    adminEsc(m.t) +
                    '</div><small>' +
                    adminEsc(
                        (m.f === 'a' && m.n !== '管理者' ? '管理者 ' : '') + (m.n || '') + ' ・ ' + qaTimeLabel(m.ts)
                    ) +
                    '</small></div>'
            )
            .join('') || '<p class="dm-none">まだやりとりはありません</p>'
    );
}
// 入力中でも、やりとりの欄だけを描き直す
function dmPaint() {
    for (const [id, D, me] of [
        ['dm-log', dm, 'u'],
        ['dma-log', dmA, 'a'],
    ]) {
        const el = document.getElementById(id);
        if (el) {
            el.innerHTML = dmLogHtml(D.msgs, me);
            el.scrollTop = el.scrollHeight;
        }
    }
    for (const [id, D] of [
        ['dm-say', dm],
        ['dma-say', dmA],
    ]) {
        const el = document.getElementById(id);
        if (el) el.textContent = D.msg;
    }
}
function dmWrite(req, aid, from, name, accName, text, extra) {
    const id =
            Math.round(fsvNow()).toString(36).padStart(9, '0') + Math.random().toString(36).slice(2, 8).padEnd(6, '0'),
        I = 'dmIdx/' + aid + '/';
    return req(
        'PATCH',
        '',
        Object.assign(
            {
                ['dm/' + aid + '/' + id]: { f: from, n: name, t: text, ts: DM_SV },
                [I + 'n']: accName,
                [I + 'ts']: DM_SV,
                [I + 'by']: from,
                [I + 't']: text.slice(0, 60),
                [I + (from === 'a' ? 'ra' : 'ru')]: DM_SV,
            },
            extra
        )
    );
}
function dmDenied(e) {
    return e && (e.status === 401 || e.status === 403);
}
function dmThread(req, aid) {
    return req('GET', accPath('dm', aid), undefined, 'orderBy=%22%24key%22&limitToLast=' + DM_SHOW).then(
        (v) => v || {}
    );
}
function dmClean(s) {
    return String(s || '')
        .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
        .trim()
        .slice(0, DM_MAX);
}

// ----- 本人の側 -----
function dmReset() {
    Object.assign(dm, { idx: null, msgs: null, gotTs: 0, draft: '', msg: '', at: 0, wait: 0, toastTs: 0 });
    dmDots();
}
function dmPoll() {
    const aid = acc.aid;
    if (dm.busy || !aid) return;
    dm.busy = true;
    dm.at = Date.now();
    accReq('GET', accPath('dmIdx', aid))
        .then((x) => {
            if (acc.aid !== aid) return;
            dm.idx = x;
            if (dmUnread() && !dmViewOpen() && dm.toastTs !== x.ts) {
                dm.toastTs = x.ts;
                showAdminToast(x.t || '', '管理者からDMが届きました(アカウントから読めます)');
            }
            if (!dmViewOpen()) return;
            const ts = x ? x.ts : 0;
            if (dm.msgs && dm.gotTs === ts) return;
            return (x ? dmThread(accReq, aid) : Promise.resolve({})).then((m) => {
                if (acc.aid !== aid) return;
                dm.msgs = m;
                dm.gotTs = ts;
                dmPaint();
                if (dmUnread() && dmViewOpen()) {
                    dm.idx.ru = dm.idx.ts;
                    return accReq('PUT', accPath('dmIdx', aid, 'ru'), DM_SV);
                }
            });
        })
        .catch((e) => {
            if (dmDenied(e)) dm.wait = Date.now() + 600000;
            if (dmViewOpen() && !dm.msgs) {
                dm.msg = dmDenied(e) ? 'いまはDMを使えません' : '読み込めませんでした。もう一度試しています';
                dmPaint();
            }
        })
        .then(() => {
            dm.busy = false;
            dmDots();
        });
}
function dmSend(text) {
    text = dmClean(text);
    if (!text || dm.sending || !acc.aid) return;
    const left = DM_GAP_MS - (Date.now() - dm.sentAt);
    if (left > 0) {
        dm.msg = '続けては送れません。あと' + Math.ceil(left / 1000) + '秒';
        dmPaint();
        return;
    }
    dm.sending = true;
    dm.msg = '送信中…';
    dmPaint();
    dmWrite(accReq, acc.aid, 'u', acc.name, acc.name, text, { ['rl/dm/' + acc.user.uid]: DM_SV })
        .then(
            () => {
                dm.sentAt = Date.now();
                dm.msg = '';
                dm.draft = '';
                dm.wait = 0;
                const i = document.getElementById('dm-input');
                if (i) i.value = '';
            },
            (e) => {
                dm.msg = dmDenied(e)
                    ? '送れませんでした(続けて送りすぎか、いまはDMを使えません)'
                    : '送れませんでした。もう一度押してください';
            }
        )
        .then(() => {
            dm.sending = false;
            dmPaint();
            dmPoll();
        });
}

// ----- 管理者の側 -----
function dmaPoll() {
    if (dmA.busy) return;
    dmA.busy = true;
    dmA.at = Date.now();
    // 1回目は新しい50人、そのあとは前より新しい分だけを読む
    dmHubReq('GET', 'dmIdx', undefined, 'orderBy=%22ts%22&' + (dmA.max ? 'startAt=' + dmA.max : 'limitToLast=50'))
        .then((v) => {
            if (!adminReal()) return;
            const news = [];
            for (const k in v || {}) {
                const x = v[k],
                    old = dmA.list[k];
                if (!x || typeof x.ts !== 'number') continue;
                dmA.list[k] = x;
                dmA.max = Math.max(dmA.max, x.ts);
                if (!dmA.first && dmaUnread(x) && !(old && old.ts >= x.ts) && !(dmA.sel === k && adminState.open))
                    news.push(x);
            }
            if (dmA.first) {
                dmA.first = false;
                const n = dmaCount();
                if (n) showAdminToast('未読のDMが' + n + '件あります。管理者パネルのDMから返せます', 'DM');
            }
            for (const x of news.slice(0, 3)) showAdminToast(x.n + ': ' + x.t, 'DM');
            dmDots();
            const k = dmA.sel;
            if (!k || !adminState.open) return;
            const x = dmA.list[k],
                ts = x ? x.ts : 0;
            if (dmA.msgs && dmA.gotTs === ts) return;
            return (x ? dmThread(dmHubReq, k) : Promise.resolve({})).then((m) => {
                if (dmA.sel !== k) return;
                dmA.msgs = m;
                dmA.gotTs = ts;
                dmPaint();
                if (x && dmaUnread(x)) {
                    x.ra = x.ts;
                    dmDots();
                    return dmHubReq('PUT', accPath('dmIdx', k, 'ra'), DM_SV);
                }
            });
        })
        .catch((e) => {
            if (dmDenied(e)) {
                dmA.wait = Date.now() + 600000;
                dmA.msg = 'サーバーに断られました(ルールが新しい版か確かめてください)';
            }
        })
        .then(() => {
            dmA.busy = false;
            if (adminState.open && !isAdminPanelTyping() && !adminPanelPressing) renderAdminPanel();
        });
}
function dmaOpen(aid, name) {
    Object.assign(dmA, { sel: aid, selN: name, msgs: null, gotTs: 0, draft: '', msg: '', del: false });
    renderAdminPanel();
    dmaPoll();
}
function dmaPanelHtml(act, sec) {
    const E = adminEsc,
        n = dmaCount();
    let h = sec('dm', 'DM', n ? '未読 ' + n + '件' : 'アカウントを持っている人と1対1');
    if (dmA.sel) {
        h +=
            '<div class="ap-row"><span class="ap-name">' +
            E(dmA.selN) +
            '</span><div id="dma-log" class="dm-log">' +
            dmLogHtml(dmA.msgs, 'a') +
            '</div>' +
            '<div class="ap-dm"><input class="admin-input" id="dma-input" data-id="" data-send="dmx-send" maxlength="' +
            DM_MAX +
            '" placeholder="メッセージ(Enterで送信)" value="' +
            E(dmA.draft) +
            '">' +
            act('dmx-send', '', '送信', 'blue') +
            '</div>' +
            '<div id="dma-say" class="ap-hint">' +
            E(dmA.msg) +
            '</div><div class="ap-acts ap-ban2">' +
            act('dmx-back', '', '一覧に戻る') +
            act('dmx-del', '', dmA.del ? '本当に消す' : 'やりとりを消す', 'red') +
            '</div></div>';
        return h;
    }
    h +=
        '<div class="ap-dm"><input class="admin-input" id="dma-find" data-id="" data-send="dmx-find" maxlength="16" placeholder="ユーザーネームで探して送る">' +
        act('dmx-find', '', '探す', 'blue') +
        '</div>';
    if (dmA.msg) h += '<div class="ap-hint">' + E(dmA.msg) + '</div>';
    const l = Object.entries(dmA.list)
        .sort((x, y) => dmaUnread(y[1]) - dmaUnread(x[1]) || y[1].ts - x[1].ts)
        .slice(0, 50);
    return (
        h +
        (l
            .map(
                ([k, x]) =>
                    '<div class="ap-banner-row"><span class="ap-bcur">' +
                    (dmaUnread(x) ? '<b class="dm-un">未読</b> ' : '') +
                    E(x.n) +
                    ' <small>' +
                    E(qaTimeLabel(x.ts) + ' ' + (x.by === 'a' ? '返信: ' : '') + x.t) +
                    '</small></span>' +
                    act('dmx-open', k, '開く', dmaUnread(x) ? 'gold' : '') +
                    '</div>'
            )
            .join('') || '<div class="ap-empty">DMはまだ届いていません</div>')
    );
}
function dmaAction(a, id) {
    if (!adminReal()) return;
    if (a === 'dmx-open') {
        dmaOpen(id, (dmA.list[id] || {}).n || '');
        return;
    }
    if (a === 'dmx-back') {
        dmA.sel = null;
        dmA.msg = '';
    } else if (a === 'dmx-find') {
        const i = document.getElementById('dma-find'),
            k = nameKeyOf(i ? i.value : '');
        if (!k) return;
        i.blur();
        dmA.msg = '探しています…';
        accFetch('GET', accPath('accNames', k, 'n')).then(
            (n) => {
                if (n) dmaOpen(k, n);
                else {
                    dmA.msg = 'その名前のアカウントはありません(ゲストには送れません)';
                    renderAdminPanel();
                }
            },
            () => {
                dmA.msg = '探せませんでした。もう一度押してください';
                renderAdminPanel();
            }
        );
    } else if (a === 'dmx-send') {
        const i = document.getElementById('dma-input'),
            t = dmClean(i ? i.value : ''),
            k = dmA.sel;
        if (!t || !k || dmA.sending) return;
        dmA.sending = true;
        dmA.msg = '送信中…';
        dmPaint();
        dmWrite(
            dmHubReq,
            k,
            'a',
            localBadgeOn() ? String(localPlayerName || '管理者').slice(0, 16) : '管理者',
            dmA.selN,
            t
        )
            .then(
                () => {
                    if (dmA.sel === k) {
                        dmA.msg = '';
                        dmA.draft = '';
                        const j = document.getElementById('dma-input');
                        if (j) j.value = '';
                    }
                    adminLogPush('DM ' + dmA.selN + ' へ: ' + t.slice(0, 30));
                },
                (e) => {
                    dmA.msg = dmDenied(e) ? 'サーバーに断られました' : '送れませんでした。もう一度押してください';
                }
            )
            .then(() => {
                dmA.sending = false;
                dmPaint();
                dmaPoll();
            });
        return; // 続けて打てるように、入力欄はそのまま
    } else if (a === 'dmx-del') {
        if (!dmA.del) dmA.del = true;
        else {
            const k = dmA.sel,
                n = dmA.selN;
            dmA.del = false;
            dmHubReq('PATCH', '', { ['dm/' + k]: null, ['dmIdx/' + k]: null })
                .then(
                    () => {
                        delete dmA.list[k];
                        if (dmA.sel === k) dmA.sel = null;
                        dmA.msg = n + ' とのやりとりを消しました';
                        adminLogPush(dmA.msg);
                    },
                    () => {
                        dmA.msg = '消せませんでした';
                    }
                )
                .then(() => {
                    dmDots();
                    renderAdminPanel();
                });
        }
    }
    renderAdminPanel();
}
setInterval(() => {
    if (fullyOffline || document.hidden || duel.active || ban.on || typeof firebase === 'undefined') return;
    const now = Date.now();
    if (acc.aid && acc.user && acc.ready && now > dm.wait && now - dm.at > (dmViewOpen() ? 3000 : 60000)) dmPoll();
    if (adminReal() && hubUid()) {
        if (now > dmA.wait && now - dmA.at > (adminState.open && dmA.sel ? 3000 : 30000)) dmaPoll();
    } else if (!dmA.first || dmA.sel) {
        Object.assign(dmA, {
            list: {},
            max: 0,
            first: true,
            sel: null,
            msgs: null,
            gotTs: 0,
            draft: '',
            msg: '',
            at: 0,
            wait: 0,
        });
        dmDots();
    }
}, 1000);
// ===== BANの記録(だれが・だれを・なぜ) =====  共通の置き場の modLog。書くのは止めた本人の端末、読めるのは本物の管理者だけ
const MOD_ROLE = { a: '管理者', i: 'ミニ管理者', o: 'モデレーター' };
const modLg = { list: null, msg: '', by: '', who: {}, busy: 0 };
function recId() {
    return Math.round(fsvNow()).toString(36).padStart(9, '0') + Math.random().toString(36).slice(2, 8).padEnd(6, '0');
}
function modLogPut(n, k, r, t) {
    const wk = localMod ? 'o' : localMini ? 'i' : 'a',
        w = String((acc.aid && acc.name) || localPlayerName || '').slice(0, 16) || '管理者';
    const go = (left) =>
        dmHubReq('PUT', 'modLog/' + recId(), {
            m: hubUid(),
            w,
            wk,
            n: String(n || '').slice(0, 16),
            k,
            r: String(r || '').slice(0, 60),
            t: t || 0,
            ts: DM_SV,
        }).catch((e) => {
            if (left && !dmDenied(e)) setTimeout(() => go(left - 1), 4000);
        });
    go(2);
}
function modLogLoad() {
    if (!adminReal() || modLg.busy) return;
    modLg.busy = 1;
    dmHubReq('GET', 'modLog', undefined, 'orderBy=%22%24key%22&limitToLast=200')
        .then(
            (v) => {
                modLg.list = Object.entries(v || {})
                    .map(([id, x]) => Object.assign({ id }, x))
                    .sort((a, b) => b.ts - a.ts);
                modLg.msg = '';
            },
            (e) => {
                modLg.list = modLg.list || [];
                modLg.msg = dmDenied(e) ? '読めませんでした(ルールが前の版かもしれません)' : '読み込めませんでした';
            }
        )
        .then(() => {
            modLg.busy = 0;
            if (adminState.open && !isAdminPanelTyping()) renderAdminPanel();
        });
}
function modLogHtml(act, sec) {
    if (!modLg.list) {
        modLg.list = [];
        modLogLoad();
    }
    const E = adminEsc,
        cnt = {};
    modLg.list.forEach((x) => {
        const k = x.wk + '|' + x.w,
            c = cnt[k] || (cnt[k] = { n: 0, x });
        if (x.k !== 'x') c.n++;
    });
    const l = modLg.by ? modLg.list.filter((x) => x.wk + '|' + x.w === modLg.by) : modLg.list,
        now = fsvNow();
    return (
        sec('blog', 'BANの担当一覧', modLg.list.length ? '新しい' + modLg.list.length + '件' : '') +
        (modLg.msg ? '<div class="ap-empty">' + E(modLg.msg) + '</div>' : '') +
        '<div class="ap-acts rec-by">' +
        Object.keys(cnt)
            .map((k) =>
                act(
                    'blog-by',
                    k,
                    E(cnt[k].x.w) + ' <small>' + MOD_ROLE[cnt[k].x.wk] + '・' + cnt[k].n + '件</small>',
                    modLg.by === k ? 'gold' : ''
                )
            )
            .join('') +
        act('blog-load', '', '読み直す') +
        '</div>' +
        (l
            .slice(0, 60)
            .map(
                (x) =>
                    '<div class="rec-log rec-' +
                    x.wk +
                    '"><b>' +
                    E(x.w) +
                    '</b> <small>' +
                    MOD_ROLE[x.wk] +
                    '・' +
                    E(qaTimeLabel(x.ts)) +
                    '</small><br>「' +
                    E(x.n) +
                    '」を' +
                    (x.k === 'x'
                        ? 'BANから解除'
                        : E(BAN_LABEL[x.k] || 'BAN') +
                          (x.t && x.t < BAN_FOREVER
                              ? '(' + banLeft(Math.max(0, x.t - x.ts)) + (x.t < now ? '・終了' : '') + ')'
                              : '')) +
                    (x.r ? '<br><small>理由: ' + E(x.r) + '</small>' : '') +
                    '</div>'
            )
            .join('') || '<div class="ap-empty">まだ記録はありません</div>')
    );
}
function modLogAction(a, id) {
    if (a === 'blog-by') {
        modLg.by = modLg.by === id ? '' : id;
        renderAdminPanel();
    } else if (a === 'blog-load') modLogLoad();
}
// いま止めている人の担当。BANに付く m(止めた人の端末)はルールが確かめているので、記録を書かない細工をされても、ここには出る
function modWhoOf(x) {
    if (!adminReal()) return '';
    const w = modLg.who[x.i + '|' + x.m];
    return w ? ' / 担当: ' + w : '';
}
function modWhoLoad() {
    if (!adminReal() || !banUi.list) return;
    const W = modLg.who,
        need = {};
    banUi.list.forEach((x) => {
        const k = x.i + '|' + x.m;
        if (x.m && !W[k]) need[k] = x;
    });
    const ks = Object.keys(need).slice(0, 30);
    if (!ks.length) return;
    Promise.all(
        ks.map((k) => {
            const x = need[k];
            if (x.m === (fsv.st[x.i] || {}).uid) {
                W[k] = '自分';
                return;
            }
            return dmHubReq('GET', (x.i ? 'srvAdm/' : 'accOf/') + x.m + '/u')
                .then((u) =>
                    u
                        ? dmHubReq(
                              'GET',
                              'accNames',
                              undefined,
                              'orderBy=%22u%22&equalTo=%22' + encodeURIComponent(u) + '%22'
                          ).then((v) => {
                              const n = Object.values(v || {})[0];
                              W[k] = n && n.n ? n.n : '管理者';
                          })
                        : (W[k] = '管理者')
                )
                .catch(() => {});
        })
    ).then(() => {
        if (adminState.open && !isAdminPanelTyping()) renderAdminPanel();
    });
}
