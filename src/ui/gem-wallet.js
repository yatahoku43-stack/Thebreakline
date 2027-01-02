// ジェムのデータ
// d / w  今日と今週の進み具合(Apps Script だけが書く)
// 注文は、名前ごとに10個の置き場を使い回す(ルールでは数を数えられないので、置き場の数で上限を決める)
const GEM_PACKS = [
    { k: 'hand', n: 'ひとつかみのジェム', g: 50 },
    { k: 'pouch', n: '小袋のジェム', g: 120 },
    { k: 'bag', n: '袋いっぱいのジェム', g: 300, tag: '人気 No.1' },
    { k: 'chest', n: '宝箱のジェム', g: 800 },
    { k: 'hill', n: 'ジェムの山', g: 2000, tag: '一番お得' },
    { k: 'vault', n: 'ジェムの大金庫', g: 10000, tag: '伝説' },
];
const GEM_ORD_MAX = 10,
    GEM_SHIP = 60000; // 1回に頼める個数 / 承認されてから届くまで
const GEM_STEP = ['受付', '確認中', '承認', '配送中', 'お届け'];
var gem = {
    rec: null,
    at: 0,
    busy: false,
    log: null,
    shown: null,
    wait: 0,
    ord: null,
    ordAt: 0,
    pay: false,
    adm: { on: false, apps: null, codes: null, who: null, say: '', n: 0, at: 0 },
};

function gemDay() {
    return Math.floor((fsvNow() + 32400000) / 86400000);
}

function gemWeek() {
    return Math.floor((fsvNow() + 32400000 + 259200000) / 604800000);
} // 月曜の0時(日本時間)で替わる

function gemSum(r) {
    if (!r) return 0;
    let n = (r.i | 0) + (r.a | 0) + (r.q | 0) - (r.o | 0);
    for (const k of GEM_PACKS) {
        const p = r.p && r.p[k.k];
        if (p) n += (p.n | 0) * k.g;
    }
    for (const k in r.b || {}) n += r.b[k] | 0;
    return Math.max(0, n);
}

function gemHeld() {
    let n = 0;
    for (const o of Object.values(gem.ord || {})) if (o.st === 'ok' && !o.d) n += o.g | 0;
    return n;
} // 承認されたが、まだ受け取っていない分

function gemBal() {
    return adminReal() ? Infinity : Math.max(0, gemSum(gem.rec) - gemHeld());
}

function gemFmt(n) {
    return n === Infinity ? '∞' : Math.round(n).toLocaleString('en-US');
}

function gemLoad() {
    if (!acc.aid || !acc.user || !acc.ready || gem.busy) return Promise.resolve();
    const aid = acc.aid;
    gem.busy = true;
    gem.at = Date.now();
    return Promise.all([accReq('GET', accPath('gem', aid)), gemOrdLoad(aid), boxLoad(aid)])
        .then(
            ([v]) => {
                if (acc.aid !== aid) return;
                gem.rec = v || {};
                gem.wait = 0;
                gemSync();
            },
            (e) => {
                gem.wait = Date.now() + (dmDenied(e) ? 600000 : 20000);
                if (dmDenied(e)) gem.off = true;
            }
        )
        .then(() => {
            gem.busy = false;
            if (Object.values(boxInv().b || {}).length) boxAsk();
        });
}

function gemReset() {
    Object.assign(gem, {
        rec: null,
        at: 0,
        inv: null,
        invOff: false,
        ord: null,
        ordAt: 0,
        log: null,
        shown: null,
        wait: 0,
        off: false,
        who: acc.aid,
    });
    gemSync();
}

// 注文
function gemOrdLoad(aid) {
    return accReq('GET', 'gemO', undefined, 'orderBy=%22a%22&equalTo=' + encodeURIComponent(JSON.stringify(aid))).then(
        (v) => {
            if (acc.aid !== aid) return;
            const old = gem.ord,
                O = v || {};
            gem.ord = O;
            gem.ordAt = Date.now();
            if (!old) return;
            for (const k in O) {
                const o = O[k],
                    b = old[k];
                if (b && b.ts === o.ts && b.st === 'new' && o.st !== 'new')
                    lobbyDrinkToast(o.st === 'ok' ? 'ご注文のジェムを発送しました' : 'ご注文が見送りになりました');
            }
        },
        (e) => {
            if (!dmDenied(e)) throw e;
            if (!gem.ord) gem.ord = {};
            gem.ordOff = true;
        }
    ); // ルールが前のままのサーバーでも、残高は出す
}

function gemOrdList() {
    return Object.entries(gem.ord || {}).sort((a, b) => b[1].ts - a[1].ts);
}

// 注文の今の様子: k = GEM_STEP の番号(見送りは -1)、f = 棒の長さ(0〜1)
function gemOrdNow(o) {
    const now = fsvNow();
    if (o.st === 'no') return { k: -1, f: 0.25, h: 'この注文は見送りになりました', s: '別の商品を注文できます' };
    if (o.d) return { k: 4, f: 1, h: '受け取り済み', s: gemFmt(o.g | 0) + 'ジェムを受け取りました' };
    if (o.st !== 'ok')
        return now - o.ts < 6000
            ? { k: 0, f: 0.03, h: 'ご注文を受け付けました', s: 'このあと、管理者が内容を確認します' }
            : { k: 1, f: 0.25, h: '管理者が確認しています', s: '承認されると発送します。画面を閉じても大丈夫です' };
    const u = Math.max(0, now - (o.at || 0));
    if (u >= GEM_SHIP) return { k: 4, f: 1, h: 'お届けしました', s: '「受け取る」を押すと、ジェムが入ります', got: 1 };
    if (u < 5000) return { k: 2, f: 0.5, h: '承認されました', s: '発送の準備をしています' };
    return {
        k: 3,
        f: 0.5 + (0.5 * u) / GEM_SHIP,
        h: '配送中です',
        s: 'あと' + Math.ceil((GEM_SHIP - u) / 1000) + '秒でお届けします',
    };
}

function gemOrdNo(o) {
    return 'BL-' + Math.round(o.ts).toString(36).toUpperCase().slice(-7);
}

function gemOrdSend(P, c, t) {
    const aid = acc.aid,
        O = gem.ord || {};
    let sl = -1,
        bt = Infinity;
    for (let i = 0; i < 10; i++) {
        const o = O[aid + '~' + i];
        if (!o) {
            sl = i;
            break;
        }
        if ((o.st === 'no' || o.d) && o.ts < bt) {
            bt = o.ts;
            sl = i;
        }
    }
    if (sl < 0) return Promise.reject(new Error('say:進んでいる注文が10件あります。届いてから注文してください'));
    const k = aid + '~' + sl,
        v = {
            a: aid,
            s: String(sl),
            n: acc.name,
            k: P.k,
            c,
            t: dmClean(t).slice(0, 200),
            st: 'new',
            ts: { '.sv': 'timestamp' },
        };
    return accReq('PUT', accPath('gemO', k), v).then((r) => {
        if (acc.aid !== aid) return;
        (gem.ord || (gem.ord = {}))[k] = Object.assign({}, v, { ts: r && r.ts > 0 ? r.ts : fsvNow() });
        gemSync();
    });
}

function gemOrdCancel(k) {
    return accReq('DELETE', accPath('gemO', k)).then(() => {
        if (gem.ord) delete gem.ord[k];
        gemSync();
    });
}

function gemOrdGet(k) {
    return accReq('PUT', accPath('gemO', k, 'd'), true).then(() => {
        const o = gem.ord && gem.ord[k];
        if (o) o.d = true;
    });
}

// 使う(飲み物と食べ物)。払えたら true
// 管理者・オフライン・ルールがまだ無いサーバーでは、0で買える
function gemPay(n, what) {
    if (!(n > 0) || adminReal() || fullyOffline || gem.off) return Promise.resolve(true);
    const no = (t) => {
        lobbyDrinkToast(t);
        gemSnd('no');
        return false;
    };
    if (!acc.aid) return Promise.resolve(no('ログインすると、ジェムで買えます(天然水は無料です)'));
    if (gem.pay) return Promise.resolve(false);
    const aid = acc.aid;
    gem.pay = true;
    const go = () =>
        gemBal() < n
            ? no('ジェムが足りません(' + gemFmt(n) + '必要・残り' + gemFmt(gemBal()) + ')')
            : accReq('PUT', accPath('gem', aid, 'o'), { '.sv': { increment: n } }).then(
                  () => {
                      if (acc.aid === aid && gem.rec) gem.rec.o = (gem.rec.o | 0) + n;
                      gemSync();
                      return true;
                  },
                  (e) => {
                      if (!dmDenied(e)) throw e;
                      return gemLoad().then(() =>
                          gemBal() < n ? no('ジェムが足りません(残り' + gemFmt(gemBal()) + ')') : true
                      ); // 残高はあるのに断られた = ルールが前のまま
                  }
              );
    return (gem.rec ? Promise.resolve() : gemLoad())
        .then(() => (gem.rec ? go() : gem.off ? true : no('通信できませんでした。もう一度押してください')))
        .catch(() => no('通信できませんでした。もう一度押してください'))
        .then((r) => {
            gem.pay = false;
            return r;
        });
}

function gemPrice(it) {
    return it.id === 'p3' ? 0 : it.pr || (it.alc ? 15 : it.kind === 'can' ? 8 : it.kind === 'pet' ? 10 : 12);
}

function gemTag(n) {
    return n ? '<img alt="" src="' + GEM_ICON + '">' + n : '無料';
}

function gemPurse() {
    return fullyOffline || gem.off
        ? ''
        : adminReal() || acc.aid
          ? '残り <img alt="" src="' + GEM_ICON + '">' + gemFmt(gemBal())
          : 'ログインすると、ジェムで買えます';
}

// 対人戦の報告。全員が自分の見た結果を1回だけ書き、Apps Script が照らし合わせる
var gemSent = '';
function gemReport(won, left, win) {
    if (!accIsPvp() || !accMatchT0 || fullyOffline || !duel.matchId) return;
    const id = String(duel.roomId + '_' + duel.matchId)
        .replace(/[^\w-]/g, '_')
        .slice(0, 90);
    if (gemSent === id) return;
    gemSent = id;
    const t = Math.round((Date.now() - accMatchT0) / 1000),
        n = Object.keys(duel.teams || {}).length,
        b = {
            w: won ? 1 : 0,
            x: left ? 1 : 0,
            tm: String(duel.myTeam || '').slice(0, 40),
            t,
            n,
            ts: { '.sv': 'timestamp' },
        };
    fsvAuth(0).then(
        () => {
            const uid = hubUid();
            if (!uid) return;
            if (acc.aid && acc.linked) b.a = acc.aid;
            const go = (k) =>
                accAnonReq('PUT', 'gemR/' + id + '/' + uid, b).then(
                    () => {
                        if (b.a && !left) gemWatch();
                    },
                    (e) => {
                        if (k < 4 && !dmDenied(e)) setTimeout(() => go(k + 1), 5000 * (k + 1));
                    }
                );
            go(0);
        },
        () => {}
    );
}

// 試合の後、入るまで少しの間だけ見に行く
function gemWatch() {
    const aid = acc.aid,
        old = gem.rec ? gem.rec.i | 0 : null;
    let k = 0;
    const look = () => {
        if (acc.aid !== aid || ++k > 7) return;
        if (gem.busy) {
            setTimeout(look, 3000);
            return;
        }
        gemLoad().then(() => {
            const r = gem.rec;
            if (old !== null && r && (r.i | 0) > old) {
                gemToast((r.i | 0) - old, '対人戦');
                return;
            }
            setTimeout(look, 25000);
        });
    };
    (old === null ? gemLoad() : Promise.resolve()).then(() => setTimeout(look, 70000));
}

// プロモコード
function gemCodeClean(s) {
    return String(s || '')
        .normalize('NFKC')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 24);
}

function gemRedeem(raw) {
    const c = gemCodeClean(raw),
        aid = acc.aid,
        say = (m) => {
            throw new Error('say:' + m);
        };
    if (c.length < 6) return Promise.reject(new Error('say:コードは6文字以上です'));
    const go = (k) =>
        Promise.all([accReq('GET', 'gemP/' + c), accReq('GET', accPath('gem', aid))]).then(([P, r]) => {
            r = r || {};
            if (!P) {
                gem.bad = (gem.bad || 0) + 1;
                if (gem.bad >= 5) {
                    gem.badT = Date.now() + 60000;
                    gem.bad = 0;
                }
                say('そのコードはありません');
            }
            if (P.exp && P.exp < fsvNow()) say('期限が切れています');
            if (P.u && P.u[aid]) say('もう使ったコードです');
            if ((P.c | 0) >= P.max) say('使える人数に達しました');
            const U = {};
            U['gemP/' + c + '/c'] = (P.c | 0) + 1;
            U['gemP/' + c + '/l'] = aid;
            U['gemP/' + c + '/u/' + aid] = { '.sv': 'timestamp' };
            U['gem/' + aid + '/q'] = (r.q | 0) + P.n;
            U['gem/' + aid + '/lc'] = c;
            return accReq('PATCH', '', U).then(
                () => {
                    gem.bad = 0;
                    r.q = (r.q | 0) + P.n;
                    if (acc.aid === aid) gem.rec = r;
                    return P.n;
                },
                (x) => {
                    if (k < 3 && dmDenied(x))
                        return new Promise((ok) => setTimeout(ok, 300 + Math.random() * 700)).then(() => go(k + 1));
                    throw x;
                }
            ); // 同じ瞬間にほかの人も使うと、片方だけ断られる
        });
    if (gem.badT > Date.now())
        return Promise.reject(
            new Error('say:間違いが続いたので、' + Math.ceil((gem.badT - Date.now()) / 1000) + '秒待ってください')
        );
    return go(0);
}

function gemLogLoad(aid, req) {
    return (req || accReq)('GET', accPath('gemL', aid), undefined, 'orderBy=%22%24key%22&limitToLast=20').then((v) =>
        Object.values(v || {}).sort((a, b) => b.ts - a.ts)
    );
}

// 管理(本物の管理者だけ)
function gemGive(aid, n, why) {
    const U = {};
    U['gem/' + aid + '/a'] = { '.sv': { increment: n } };
    U['gemL/' + aid + '/' + recId()] = { g: n, t: String(why || '管理者').slice(0, 60), ts: { '.sv': 'timestamp' } };
    return dmHubReq('PATCH', '', U);
}

function gemAdmApps() {
    return dmHubReq('GET', 'gemO', undefined, 'orderBy=%22st%22&equalTo=%22new%22').then((v) => {
        const A = gem.adm,
            n = Object.keys(v || {}).length;
        if (n && n > (A.apps ? Object.keys(A.apps).length : 0))
            showAdminToast('ジェムの注文が' + n + '件あります', 'ショップ');
        A.apps = v || {};
        A.n = n;
        gemSync();
    });
}

function gemOrdSum(o) {
    const P = GEM_PACKS.find((q) => q.k === o.k);
    return P ? P.g * (o.c | 0) : 0;
}

// L = [[注文のキー, 届ける数, 返事], …]。1人ずつ別々に送る(ほかの管理者が先に答えた1件のせいで、全部が断られないように)
function gemAdmAns(L, ok) {
    const A = gem.adm;
    let done = 0,
        sum = 0,
        bad = null;
    return Promise.all(
        L.map(([k, g, r]) => {
            const x = A.apps && A.apps[k];
            if (!x) return null;
            const U = {},
                o = 'gemO/' + k;
            U[o + '/st'] = ok ? 'ok' : 'no';
            U[o + '/at'] = { '.sv': 'timestamp' };
            U[o + '/g'] = ok ? g : 0;
            U[o + '/r'] = dmClean(r).slice(0, 120);
            if (ok) {
                const P = GEM_PACKS.find((q) => q.k === x.k);
                U['gem/' + x.a + '/a'] = { '.sv': { increment: g } };
                U['gemL/' + x.a + '/' + recId()] = {
                    g,
                    t: '注文: ' + (P ? P.n : '') + (x.c > 1 ? ' ×' + x.c : ''),
                    ts: { '.sv': 'timestamp' },
                };
            }
            return dmHubReq('PATCH', '', U).then(
                () => {
                    delete A.apps[k];
                    done++;
                    sum += g;
                },
                (e) => {
                    bad = e;
                    if (dmDenied(e)) delete A.apps[k];
                }
            );
        })
    ).then(() => {
        A.n = Object.keys(A.apps || {}).length;
        if (done) adminLogPush('ジェムの注文 ' + done + '件: ' + (ok ? '承認 +' + gemFmt(sum) : '見送り'));
        if (bad && !done) throw dmDenied(bad) ? new Error('say:ほかの管理者が先に答えています') : bad;
        return done;
    });
}

function gemAdmCode(c, n, max, days) {
    c = gemCodeClean(c);
    if (!c) {
        const a = new Uint8Array(10);
        crypto.getRandomValues(a);
        c = Array.from(a, (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b & 31]).join('');
    }
    if (c.length < 6) return Promise.reject(new Error('say:コードは6文字以上にしてください'));
    if (!(n > 0) || !(max > 0)) return Promise.reject(new Error('say:ジェムの数と人数を入れてください'));
    return dmHubReq('GET', 'gemP/' + c)
        .then((v) => {
            if (v) throw new Error('say:そのコードはもうあります');
            return dmHubReq('PUT', 'gemP/' + c, {
                n: Math.min(100000, Math.round(n)),
                max: Math.min(100000, Math.round(max)),
                c: 0,
                exp: Math.round(fsvNow() + Math.max(1, Math.min(365, days || 7)) * 86400000),
                ts: { '.sv': 'timestamp' },
            });
        })
        .then(() => c);
}
setInterval(() => {
    if (gem.who !== acc.aid && (acc.ready || !acc.aid)) gemReset();
    if (document.hidden || fullyOffline || duel.active || gameMode !== 'lobby') return;
    const now = Date.now();
    if (acc.aid && acc.ready && !gem.rec && now > gem.wait && now - gem.at > 8000) gemLoad();
    if (acc.aid && acc.ready && gem.rec && !gem.busy && now > gem.wait) {
        const wt = Object.values(gem.ord || {}).some((o) => o.st === 'new');
        if (wt && now - gem.at > (gms.on && gms.tab === 'ord' ? 8000 : 60000)) gemLoad();
    } // 返事待ちの注文がある時だけ見に行く
    if (gms.on && gms.tab === 'ord') gmsOrdTick();
    {
        const k = Object.values(gem.ord || {}).filter((o) => gemOrdNow(o).got).length;
        if (k !== gem.gotN) {
            if (k > (gem.gotN || 0)) lobbyDrinkToast('ジェムが届きました。ショップの「注文」で受け取れます');
            gem.gotN = k;
            gemSync();
        }
    }
    const A = gem.adm;
    if (adminReal() && hubUid() && now > (A.wait || 0) && now - A.at > (gms.on && gms.tab === 'adm' ? 8000 : 90000)) {
        A.at = now;
        gemAdmApps().then(
            () => {
                if (gms.on && gms.tab === 'adm' && !gemTyping()) gemSheet();
            },
            (e) => {
                A.wait = now + (dmDenied(e) ? 600000 : 60000);
            }
        );
    }
}, 1000);
