// Q&A  qa/<uid>/<id> = { n, q, ts, a, an, at }  本人と管理者だけ読める(従来どおり)
// 公開用 qa_pub/<id> = { n, q, ts, a, an, at }  回答済みだけの写し。ログインしていれば誰でも読めて、書けるのは管理者だけ
// <id> は qa/<uid>/<id> の <id> と同じ(pushIdなので全体で重ならない。UIDは公開しない)
const QA_PATH = 'qa';
const QA_PUB_PATH = 'qa_pub';
const QA_TEXT_MAX = 300,
    QA_ANSWER_MAX = 500;
const QA_COOLDOWN_MS = 31000; // ルール側は30s
const qa = {
    mine: {},
    all: {},
    pub: {},
    mineRef: null,
    allRef: null,
    pubRef: null,
    mineReady: false,
    allReady: false,
    pubReady: false,
    lastSentAt: 0,
    mirrored: {},
    tab: 'pub',
};
const qaInputEl = document.getElementById('settings-qa-input');
const qaSendBtnEl = document.getElementById('settings-qa-send-btn');
const qaStatusEl = document.getElementById('settings-qa-status');
const qaListEl = document.getElementById('settings-qa-list');
const qaPubListEl = document.getElementById('qa-pub-list');
const qaOverlayEl = document.getElementById('qa-overlay');

function qaClean(s) {
    return String(s || '')
        .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
        .trim();
}

function qaTimeLabel(ts) {
    if (typeof ts !== 'number') return '';
    const d = new Date(ts);
    return (
        d.getMonth() +
        1 +
        '/' +
        d.getDate() +
        ' ' +
        ('0' + d.getHours()).slice(-2) +
        ':' +
        ('0' + d.getMinutes()).slice(-2)
    );
}

function qaEntriesOf(obj, uid) {
    return Object.keys(obj || {})
        .filter((k) => obj[k] && typeof obj[k] === 'object')
        .map((k) => ({ uid, id: k, v: obj[k] }));
}

function qaAdminEntries() {
    let list = [];
    for (const uid in qa.all) list = list.concat(qaEntriesOf(qa.all[uid], uid));

    // 未回答を上に、その中は新しい順
    return list.sort((x, y) => (x.v.a ? 1 : 0) - (y.v.a ? 1 : 0) || (y.v.ts || 0) - (x.v.ts || 0));
}

function qaItemHtml(v, showName) {
    return (
        '<div class="qa-item"><div class="qa-meta">' +
        (showName ? '<span class="qa-who">' + adminEsc(v.n || '名無し') + '</span> ・ ' : '') +
        adminEsc(qaTimeLabel(v.ts)) +
        '</div>' +
        '<div class="qa-q">' +
        adminEsc(v.q || '') +
        '</div>' +
        (v.a
            ? '<div class="qa-a">' +
              adminEsc(v.a) +
              '<div class="qa-meta">' +
              adminEsc((v.an || '管理者') + ' ・ ' + qaTimeLabel(v.at)) +
              '</div></div>'
            : '<div class="qa-wait">回答待ち</div>') +
        '</div>'
    );
}

function renderQaPub() {
    if (!qaPubListEl) return;
    const list = qaEntriesOf(qa.pub, '')
        .filter((e) => e.v.q && e.v.a)
        .sort((x, y) => (y.v.at || y.v.ts || 0) - (x.v.at || x.v.ts || 0));
    qaPubListEl.setAttribute(
        'data-empty',
        qa.pubReady
            ? 'まだ公開されたQ&Aは無い'
            : fbAuthUid
              ? qa.fails >= 3
                  ? 'つなぎ直しています…'
                  : '読み込み中…'
              : 'オンラインに繋がると見られる'
    );
    qaPubListEl.innerHTML = list.map((e) => qaItemHtml(e.v, true)).join('');
}

function qaSetTab(tab) {
    qa.tab = tab === 'mine' ? 'mine' : 'pub';
    document
        .querySelectorAll('#qa-tabs .qa-tab')
        .forEach((b) => b.classList.toggle('active', b.getAttribute('data-qa-tab') === qa.tab));
    if (qaPubListEl) qaPubListEl.style.display = qa.tab === 'pub' ? '' : 'none';
    if (qaListEl) qaListEl.style.display = qa.tab === 'mine' ? '' : 'none';
}

function qaSubscribePub() {
    if (qa.pubRef || typeof firebase === 'undefined' || fullyOffline) {
        renderQaPub();
        return;
    }
    const again = () => {
        clearTimeout(qa.pubT);
        rlNext(qa);
        qa.pubT = setTimeout(
            () => {
                if (localIsAdmin || (qaOverlayEl && qaOverlayEl.classList.contains('active'))) qaSubscribePub();
            },
            Math.max(0, qa.retryAt - performance.now())
        );
    };
    if (!hubUid()) {
        renderQaPub();
        fsvAuth(0).then(() => qaSubscribePub(), again);
        return;
    } // 共通の置き場にまだログインできていない時は、ログインから
    qa.pubReady = false;
    qa.pubRef = hubDb().ref(QA_PUB_PATH);
    qa.pubRef.on(
        'value',
        (snap) => {
            qa.pub = snap.val() || {};
            qa.pubReady = true;
            qa.fails = 0;
            renderQaPub();
            qaMirrorAnswered();
        },
        () => {
            qa.pubRef = null;
            renderQaPub();
            rlFresh(rlUser(0)).then(again);
        }
    );
    renderQaPub();
}

function qaUnsubscribePub() {
    clearTimeout(qa.pubT);
    qa.fails = 0;
    if (qa.pubRef) {
        qa.pubRef.off();
        qa.pubRef = null;
    }
    qa.pub = {};
    qa.pubReady = false;
}

// パッチノート(縦長パネル。記事データは patchnotes/articles.json、画像・動画は patchnotes/ 以下)
const patchNotes = { cbs: [], loaded: false, loading: false, articles: [], openId: null };
const patchOverlayEl = document.getElementById('patch-overlay');
const patchBodyEl = document.getElementById('patch-body');
const patchTitleEl = document.getElementById('patch-title');
const patchBackBtnEl = document.getElementById('patch-back-btn');
function pnBase() {
    return (typeof window !== 'undefined' && window.BL_BASE ? window.BL_BASE : './') + 'patchnotes/';
}

function pnEsc(t) {
    return String(t == null ? '' : t)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// 本文は <b> と <br> だけ使える
function pnRich(t) {
    return pnEsc(t)
        .replace(/&lt;(\/?)b&gt;/g, '<$1b>')
        .replace(/&lt;br\s*\/?&gt;/g, '<br>');
}

function pnAsset(path) {
    return /^(https?:)?\/\//.test(path)
        ? path
        : pnBase() +
              String(path || '')
                  .split('/')
                  .map(encodeURIComponent)
                  .join('/');
}

function pnLoad(cb) {
    if (patchNotes.loaded) {
        cb();
        return;
    }
    const done = (list) => {
        patchNotes.articles = Array.isArray(list) ? list : [];
        patchNotes.loaded = true;
        patchNotes.loading = false;
        for (const f of patchNotes.cbs.splice(0)) f();
    };
    patchNotes.cbs.push(cb);
    if (window.BL_PATCHNOTES && window.BL_PATCHNOTES.articles) {
        done(window.BL_PATCHNOTES.articles);
        return;
    }
    if (patchNotes.loading) return;
    patchNotes.loading = true;
    rlFile(pnBase() + 'articles.json?t=' + Date.now())
        .then((ab) => JSON.parse(new TextDecoder().decode(ab)))
        .then((j) => done(j && j.articles))
        .catch(() => {
            patchNotes.loading = false;
            patchNotes.cbs.length = 0;
            if (!patchBodyEl) return;
            patchBodyEl.innerHTML =
                '<div class="patch-empty">通信が切れています<br><button type="button" style="margin-top:12px;padding:10px 22px;border:0;border-radius:8px;background:#2f6df6;color:#fff;font:600 15px sans-serif">もう一度読み込む</button></div>';
            patchBodyEl.querySelector('button').addEventListener('click', () => openPatchOverlay());
        });
}

function pnMissing(el, label) {
    const d = document.createElement('div');
    d.className = 'pn-missing';
    d.textContent = label;
    el.replaceWith(d);
}

function pnRenderList() {
    patchNotes.openId = null;
    if (patchTitleEl) patchTitleEl.textContent = 'パッチノート';
    if (patchBackBtnEl) patchBackBtnEl.style.display = 'none';
    if (!patchBodyEl) return;
    patchBodyEl.innerHTML = '';
    if (!patchNotes.articles.length) {
        patchBodyEl.innerHTML = '<div class="patch-empty">まだ記事がありません</div>';
        return;
    }
    for (const a of patchNotes.articles) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'patch-card';
        const cover = a.cover ? '<img class="patch-card-cover" alt="" src="' + pnEsc(pnAsset(a.cover)) + '">' : '';
        card.innerHTML =
            cover +
            '<div class="patch-card-info"><span class="patch-card-ver">' +
            pnEsc(a.version || '') +
            '</span>' +
            '<div class="patch-card-title">' +
            pnEsc(a.title || '') +
            '</div><div class="patch-card-date">' +
            pnEsc(a.date || '') +
            '</div></div>';
        const im = card.querySelector('img');
        if (im)
            im.addEventListener('error', () => {
                im.style.display = 'none';
            });
        card.addEventListener('click', () => pnRenderArticle(a.id));
        patchBodyEl.appendChild(card);
    }
    patchBodyEl.scrollTop = 0;
}

function pnRenderArticle(id) {
    const a = patchNotes.articles.find((x) => x.id === id);
    if (!a || !patchBodyEl) return;
    patchNotes.openId = id;
    if (patchTitleEl) patchTitleEl.textContent = a.title || a.version || '';
    if (patchBackBtnEl) patchBackBtnEl.style.display = '';
    patchBodyEl.innerHTML = '';
    if (a.cover) {
        const cv = document.createElement('img');
        cv.alt = '';
        cv.src = pnAsset(a.cover);
        cv.style.cssText = 'display:block;width:100%;height:auto;border-radius:10px;margin:0 0 12px;background:#000';
        cv.addEventListener('error', () => {
            cv.style.display = 'none';
        });
        patchBodyEl.appendChild(cv);
    }
    const ARROW = { up: '▲', down: '▼', flat: '●' };
    for (const b of a.blocks || []) {
        if (b.type === 'heading') {
            const h = document.createElement('div');
            h.className = 'pn-h';
            h.textContent = b.text || '';
            patchBodyEl.appendChild(h);
        } else if (b.type === 'text') {
            const p = document.createElement('div');
            p.className = 'pn-p';
            p.innerHTML = pnRich(b.text);
            patchBodyEl.appendChild(p);
        } else if (b.type === 'image' || b.type === 'video') {
            const fig = document.createElement('figure');
            fig.className = 'pn-fig';
            fig.style.margin = '10px 0';
            let m;
            if (b.type === 'image') {
                m = document.createElement('img');
                m.alt = b.caption || '';
                m.loading = 'lazy';
                m.src = pnAsset(b.src);
                m.addEventListener('error', () => pnMissing(m, '画像を準備中'));
            } else {
                m = document.createElement('video');
                m.controls = true;
                m.playsInline = true;
                m.setAttribute('playsinline', '');
                m.preload = 'metadata';
                if (b.poster) m.poster = pnAsset(b.poster);
                m.src = pnAsset(b.src);
                m.addEventListener('error', () => pnMissing(m, '動画を準備中'));
            }
            fig.appendChild(m);
            if (b.caption) {
                const c = document.createElement('figcaption');
                c.textContent = b.caption;
                fig.appendChild(c);
            }
            patchBodyEl.appendChild(fig);
        } else if (b.type === 'changes') {
            const ul = document.createElement('ul');
            ul.className = 'pn-list';
            for (const it of b.items || []) {
                const dir = it.dir === 'up' ? 'up' : it.dir === 'down' ? 'down' : 'flat';
                const li = document.createElement('li');
                li.className = 'pn-item ' + dir;
                li.innerHTML =
                    '<span class="pn-arrow">' +
                    ARROW[dir] +
                    '</span><div class="pn-item-main"><div class="pn-item-name">' +
                    pnEsc(it.name) +
                    '</div><div class="pn-item-text">' +
                    pnRich(it.text) +
                    '</div></div>';
                ul.appendChild(li);
            }
            patchBodyEl.appendChild(ul);
        }
    }
    patchBodyEl.scrollTop = 0;
}

function openPatchOverlay() {
    if (!patchOverlayEl) return;
    patchOverlayEl.classList.add('active');
    if (typeof blExitLock === 'function') blExitLock();
    if (patchBodyEl && !patchNotes.loaded) patchBodyEl.innerHTML = '<div class="patch-empty">読み込み中…</div>';
    pnLoad(() => {
        if (patchNotes.openId) pnRenderArticle(patchNotes.openId);
        else if (patchNotes.articles.length === 1) pnRenderArticle(patchNotes.articles[0].id);
        else pnRenderList();
    });
}

function closePatchOverlay() {
    if (patchOverlayEl) patchOverlayEl.classList.remove('active');
}
{
    const bind = (el, fn) => {
        if (!el) return;
        el.addEventListener('click', (e) => {
            e.preventDefault();
            fn();
        });
    };
    bind(document.getElementById('patch-btn'), openPatchOverlay);
    bind(document.getElementById('patch-close-btn'), closePatchOverlay);
    bind(patchBackBtnEl, pnRenderList);
    if (patchOverlayEl)
        patchOverlayEl.addEventListener('click', (e) => {
            if (e.target === patchOverlayEl) closePatchOverlay();
        });
}

function openQaOverlay() {
    if (!qaOverlayEl) return;
    if (typeof closeSettingsOverlay === 'function') closeSettingsOverlay();
    renderQaMine();
    qaSetTab(qa.tab);
    qaSubscribePub();
    qaOverlayEl.classList.add('active');
    blExitLock();
}

function closeQaOverlay() {
    if (!qaOverlayEl || !qaOverlayEl.classList.contains('active')) return;
    qaOverlayEl.classList.remove('active');
    if (!localIsAdmin) qaUnsubscribePub();
    if (!isMobileDevice() && startOverlay.style.display === 'none') blRequestLock();
}

// 管理者: すでに回答済みの質問(公開用ができる前のものも含む)を公開用に写す。1件ずつ、セッション中1回だけ
function qaMirrorAnswered() {
    if (!isStaff() || !qa.allReady || !qa.pubReady) return;
    for (const uid in qa.all) {
        for (const e of qaEntriesOf(qa.all[uid], uid)) {
            if (!e.v.a || !e.v.q || (localMod && e.v.an !== localPlayerName)) continue; // モデレーターが写せるのは自分の回答だけ
            const cur = qa.pub[e.id];
            if (cur && cur.a === e.v.a && cur.q === e.v.q) continue;
            const sig = e.id + '|' + e.v.a;
            if (qa.mirrored[sig]) continue;
            qa.mirrored[sig] = true;
            qaPublish(e.id, e.v);
        }
    }
}

function qaPublish(id, v) {
    const o = {
        n: String(v.n || '名無し').slice(0, PLAYER_NAME_MAX_LENGTH),
        q: String(v.q || '').slice(0, QA_TEXT_MAX),
        a: String(v.a || '').slice(0, QA_ANSWER_MAX),
    };
    if (typeof v.ts === 'number') o.ts = v.ts;
    if (v.an) o.an = String(v.an).slice(0, PLAYER_NAME_MAX_LENGTH);
    if (typeof v.at === 'number') o.at = v.at;
    return hubDb()
        .ref(QA_PUB_PATH + '/' + id)
        .set(o)
        .catch(() => {
            if (!qa.pubWarned) {
                qa.pubWarned = true;
                showAdminToast('公開用のQ&Aを書けなかった。サーバーの許可(qa_pub)を確認して', 'Q&A');
            }
        });
}

function renderQaMine() {
    if (!qaListEl) return;
    qaListEl.setAttribute('data-empty', '自分の質問はまだ無い');
    const list = qaEntriesOf(qa.mine, '').sort((x, y) => (y.v.ts || 0) - (x.v.ts || 0));
    qaListEl.innerHTML = list.map((e) => qaItemHtml(e.v, false)).join('');
}

function qaSay(msg) {
    if (qaStatusEl) qaStatusEl.textContent = msg;
}

function qaSubscribeMine(uid) {
    if (qa.mineRef) qa.mineRef.off();
    qa.mine = {};
    qa.mineReady = false;
    qa.mineRef = hubDb().ref(QA_PATH + '/' + uid);
    qa.mineRef.on(
        'value',
        (snap) => {
            const v = snap.val() || {};
            if (qa.mineReady) {
                for (const k in v) {
                    const prev = qa.mine[k];
                    if (v[k] && v[k].a && (!prev || prev.a !== v[k].a))
                        showAdminToast(String(v[k].a).slice(0, 120), 'Q&A 回答が届いた');
                }
            }
            qa.mine = v;
            qa.mineReady = true;
            renderQaMine();
        },
        () => {}
    );
}

function qaSend() {
    if (!qaInputEl) return;
    const text = qaClean(qaInputEl.value).slice(0, QA_TEXT_MAX);
    if (!text) {
        qaSay('質問を入力して');
        return;
    }
    if (fullyOffline || !hubUid() || typeof firebase === 'undefined') {
        qaSay('オンラインに繋がっていないので送れない');
        return;
    }
    const wait = QA_COOLDOWN_MS - (Date.now() - qa.lastSentAt);
    if (wait > 0) {
        qaSay('続けては送れない。あと' + Math.ceil(wait / 1000) + '秒');
        return;
    }
    const db = hubDb();
    const key = db.ref(QA_PATH + '/' + hubUid()).push().key;
    const upd = {};
    upd[QA_PATH + '/' + hubUid() + '/' + key] = {
        n: String(localPlayerName || '名無し').slice(0, PLAYER_NAME_MAX_LENGTH),
        q: text,
        ts: firebase.database.ServerValue.TIMESTAMP,
    };

    // rl/qa も一緒に書かないとルールで弾かれる
    upd['rl/qa/' + hubUid()] = firebase.database.ServerValue.TIMESTAMP;
    if (qaSendBtnEl) qaSendBtnEl.disabled = true;
    qaSay('送信中…');
    db.ref()
        .update(upd)
        .then(
            () => {
                qa.lastSentAt = Date.now();
                qaInputEl.value = '';
                qaSay('管理者に送った。回答は「自分の質問」に出る');
            },
            () => {
                qaSay('送れなかった(連続送信の制限か、サーバーの許可が無い)');
            }
        )
        .then(() => {
            if (qaSendBtnEl) qaSendBtnEl.disabled = false;
        });
}
if (qaSendBtnEl) {
    qaSendBtnEl.addEventListener('click', (e) => {
        e.preventDefault();
        qaSend();
    });
    qaSendBtnEl.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            qaSend();
        },
        { passive: false }
    );
}
if (qaInputEl) {
    qaInputEl.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') {
            e.preventDefault();
            qaSend();
        }
    });
}

function qaSyncAdmin() {
    const want = isStaff() && !!hubUid() && typeof firebase !== 'undefined';
    if (want && !qa.allRef) {
        qa.all = {};
        qa.allReady = false;
        qa.allRef = hubDb().ref(QA_PATH);
        qaSubscribePub(); // 回答済みを公開用に写すため、管理者は常に見ておく
        qa.allRef.on(
            'value',
            (snap) => {
                const v = snap.val() || {};
                if (qa.allReady) {
                    for (const uid in v) {
                        for (const e of qaEntriesOf(v[uid], uid)) {
                            if (!(qa.all[uid] && qa.all[uid][e.id]) && !e.v.a)
                                showAdminToast(
                                    (e.v.n || '名無し') + ': ' + String(e.v.q || '').slice(0, 120),
                                    'Q&A 新しい質問'
                                );
                        }
                    }
                } else {
                    let open = 0;
                    for (const uid in v) open += qaEntriesOf(v[uid], uid).filter((e) => !e.v.a).length;
                    if (open)
                        showAdminToast(
                            '未回答の質問が' +
                                open +
                                '件ある。' +
                                (localMod ? 'モデレーター' : '管理者') +
                                'パネルのQ&Aから答えられる',
                            'Q&A'
                        );
                }
                qa.all = v;
                qa.allReady = true;
                qaMirrorAnswered();
                if (adminState.open && !isAdminPanelTyping()) renderAdminPanel();
            },
            () => {
                qa.allRef = null;
                setTimeout(qaSyncAdmin, 60000);
            }
        ); // 断られると二度と届かないので、つなぎ直す
    } else if (!want && qa.allRef) {
        qa.allRef.off();
        qa.allRef = null;
        qa.all = {};
        qa.allReady = false;
        if (!(qaOverlayEl && qaOverlayEl.classList.contains('active'))) qaUnsubscribePub();
    }
}

function qaAnswer(key, text) {
    const p = key.split('/');
    const e = p.length === 2 && qa.all[p[0]] && qa.all[p[0]][p[1]];
    if (!e || !qaMayAnswer(e)) return;
    const who = e.n || '名無し';
    hubDb()
        .ref(QA_PATH + '/' + key)
        .update({
            a: text,
            an: String(localPlayerName || '管理者').slice(0, PLAYER_NAME_MAX_LENGTH),
            at: firebase.database.ServerValue.TIMESTAMP,
        })
        .then(
            () => {
                // 公開用への写しは qa.all の更新で qaMirrorAnswered が自動でやる
                showAdminToast(who + ' に回答した(Q&A画面にも載る)');
                adminLogPush('Q&A ' + who + ' に回答: ' + text.slice(0, 30));
            },
            () => showAdminToast('回答を保存できなかった')
        );
}

function qaDelete(key) {
    const p = key.split('/');
    const e = p.length === 2 && qa.all[p[0]] && qa.all[p[0]][p[1]];
    if (!e) return;
    hubDb()
        .ref(QA_PUB_PATH + '/' + p[1])
        .remove()
        .catch(() => {});
    hubDb()
        .ref(QA_PATH + '/' + key)
        .remove()
        .then(
            () => {
                adminLogPush('Q&A ' + (e.n || '名無し') + ' の質問を消した');
            },
            () => showAdminToast('質問を消せなかった')
        );
}
