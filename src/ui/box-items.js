// ボックスと持ち物
// 中身はサーバー側で先に決まっていて、開けた後でないと読めない
// キーは 種類1文字 + 5けたの番号。印は番号の順にしか付けられず、買った数をこえられない
const BOX_KIND = [
    { k: 's', n: 'スキンケース', g: 150, d: '武器のスキンが1つ入っています', col: 0x2f9be8 },
    { k: 'w', n: 'ラップボックス', g: 120, d: 'どの武器にも貼れるラップが1つ入っています', col: 0xe0903a },
    { k: 'e', n: 'カードパック', g: 100, d: 'エモートが1つ入っています', col: 0xe0468c },
    { k: 'h', n: 'カプセル', g: 80, d: '武器に付けるチャームが1つ入っています', col: 0x36c47c },
];
const BOX_RAR = {
    c: { n: 'コモン', c: '#a6ee3c', d: '#4f9a12', x: 0x9be832 },
    r: { n: 'レア', c: '#5fdcff', d: '#1583c8', x: 0x3ac8ff },
    l: { n: 'レジェンド', c: '#ff6a5e', d: '#b3121f', x: 0xff3a34 },
    m: { n: 'ミスティック', c: '#cf8bff', d: '#6a1fd0', x: 0xa64dff },
};
const BOX_TYPE = { s: 'スキン', w: 'ラップ', e: 'エモート', h: 'チャーム' };
// 武器ごとに コモン2・レア2・レジェンド2・ミスティック2。並びを変えるとサーバー側とずれるので注意
const BOX_SKIN = {
    ar: 'わかば,サンドライン,青海波,ネオンブルー,紅蓮,龍の骨,星雲,夜を裂く者',
    burst: 'ミント,段ボール,氷柱,サーキット,溶岩流,機械仕掛け,深海の灯,時計塔',
    wildcat: '三毛,落書き,白虎,ラムネ,豹変,赤い爪,化け猫,九つの命',
    sniper: '松葉,測量士,霧氷,流星,紅月,鴉,天の川,静かな終わり',
    shotgun: '工具箱,丸太,波しぶき,クジラ,溶鉱炉,獅子舞,雷雲,門番',
    rpg: 'にんじん,配管工,氷山,ロケット花火,火山,赤鬼,彗星,終末時計',
    crossbow: '竹,木工所,凍てつく弦,翡翠,火の鳥,薔薇の棘,月の弓,精霊樹',
    launcher: 'メロン,ペンキ缶,ソーダ,タコ,花火師,だるま,惑星,びっくり箱',
    gunblade: '若竹,鉄くず,月光,氷刃,紅鏡,紅葉,紫電,二つの顔',
    erifle: '乾電池,理科室,液体窒素,オーロラ,暴走炉,赤色巨星,プリズム,反物質',
    dmr: '草むら,製図,湖面,青い鳥,夕焼け,狩人,星図,千里眼',
    hmg: '農機具,重機,除雪車,潜水艦,蒸気機関,赤熱,雷神,動く城',
};
const BOX_WRAP = {
    c: 'ライムチェック,水玉,しま模様,草原迷彩',
    r: '波紋,雪の結晶,回路,水面',
    l: '溶岩,炎,市松,赤い稲妻',
    m: '銀河,オーロラ,ホログラム,宝石',
};
const BOX_EMOTE = {
    c: '手を振る,拍手,おじぎ',
    r: 'ガッツポーズ,敬礼,ひと休み',
    l: '空手の型,ロボットダンス,片手逆立ち',
    m: '空中浮遊,竜巻スピン,王の構え',
};
const BOX_CHARM = {
    c: '星,ハート,サイコロ,おにぎり',
    r: '雪だるま,イカリ,カエル,ドーナツ',
    l: '炎,王冠,ドクロ,さくらんぼ',
    m: '土星,稲妻,ジェム,月',
};

function boxSize(k) {
    return k === 's' ? 96 : k === 'e' ? 12 : 16;
}
var _boxIt = {};
function boxItem(id) {
    // 's-ar-c1' / 'w-c1' / 'e-c1' / 'h-c1' → 名前など。無い物は null
    if (_boxIt[id] !== undefined) return _boxIt[id];
    const m = /^(?:s-([a-z]+)|([weh]))-([crlm])([1-9])$/.exec(id || '');
    let r = null;
    if (m) {
        const k = m[2] || 's',
            q = +m[4] - 1,
            L =
                k === 's'
                    ? (BOX_SKIN[m[1]] || '').split(',').slice('crlm'.indexOf(m[3]) * 2, 'crlm'.indexOf(m[3]) * 2 + 2)
                    : { w: BOX_WRAP, e: BOX_EMOTE, h: BOX_CHARM }[k][m[3]].split(',');
        if (L[q]) r = { id, k, w: m[1] || '', rar: m[3], i: q, n: L[q] };
    }
    return Object.keys(_boxIt).length < 400 ? (_boxIt[id] = r) : r;
}
var box = { ask: 0, busy: false };
function boxInv() {
    return gem.inv || {};
}

function boxKey(k, n) {
    return k + String(n).padStart(5, '0');
}

function boxDone(k) {
    let n = 0;
    for (const q in boxInv().o || {}) if (q[0] === k) n++;
    return n;
}

function boxHave(k) {
    return Math.max(0, ((boxInv().b || {})[k] | 0) - boxDone(k));
}

function boxOwn() {
    return new Set(Object.values(boxInv().g || {}));
}

// 残りが少なくなったら、作り足してもらう
function boxAsk() {
    const I = boxInv(),
        now = Date.now();
    if (!acc.aid || !gem.inv || gem.off || now - box.ask < 50000) return;
    if (!BOX_KIND.some((K) => ((I.s || {})[K.k] | 0) - ((I.b || {})[K.k] | 0) < 10)) return;
    box.ask = now;
    accReq('PUT', accPath('sealQ', acc.aid), true).catch(() => {});
}

function boxLoad(aid) {
    return accReq('GET', accPath('inv', aid)).then(
        (v) => {
            if (acc.aid !== aid) return;
            gem.inv = v || {};
            boxHeal();
        },
        (e) => {
            if (!dmDenied(e)) throw e;
            gem.inv = null;
            gem.invOff = true;
        }
    );
}

// 途中で通信が切れて、受け取れていない分を拾う
function boxHeal() {
    const I = boxInv(),
        L = Object.keys(I.o || {})
            .filter((k) => !(I.g || {})[k])
            .sort()
            .slice(0, 20);
    if (L.length && !box.busy) {
        box.busy = true;
        boxTake(L)
            .catch(() => {})
            .then(() => {
                box.busy = false;
                gemSync();
            });
    }
}

function boxTake(L) {
    // 開けた印の付いたキーの中身を読んで、持ち物に書く
    const aid = acc.aid;
    return Promise.all(L.map((k) => accReq('GET', accPath('seal', aid, k)))).then((S) => {
        const U = {},
            I = boxInv(),
            R = gem.rec || (gem.rec = {}),
            last = {},
            out = [];
        S.forEach((x, i) => {
            if (!x) return;
            const k = L[i];
            U['inv/' + aid + '/g/' + k] = x.i;
            const t0 = last[x.k] ? last[x.k].t : (R.b || {})[x.k] | 0;
            out.push({ id: x.i, dup: Math.max(0, x.t - t0) });
            if (!last[x.k] || x.t >= last[x.k].t) last[x.k] = { t: x.t, k };
        });
        for (const t in last)
            if (last[t].t > ((R.b || {})[t] | 0)) {
                U['gem/' + aid + '/b/' + t] = last[t].t;
                U['gem/' + aid + '/bk/' + t] = last[t].k;
            }
        if (!out.length) throw new Error('say:中身を読めませんでした。少し待ってから、もう一度押してください');
        const keep = () => {
            if (acc.aid !== aid) return;
            I.g = I.g || {};
            S.forEach((x, i) => {
                if (x) I.g[L[i]] = x.i;
            });
            for (const t in last) if (last[t].t > ((R.b || {})[t] | 0)) (R.b || (R.b = {}))[t] = last[t].t;
        };
        return accReq('PATCH', '', U)
            .then(keep, () => {
                S.forEach((x, i) => {
                    if (x) {
                        I.g = I.g || {};
                        I.g[L[i]] = x.i;
                    }
                });
                setTimeout(gemLoad, 4000);
            })
            .then(() => out); // 書けなくても中身は見せる。次に読んだ時に boxHeal が書き直す
    });
}

function boxBuy(K, c) {
    const aid = acc.aid,
        n = K.g * c,
        U = {};
    if (gem.invOff) return Promise.reject(new Error('say:準備中です'));
    if (gemBal() < n) return Promise.reject(new Error('say:ジェムが足りません(あと' + gemFmt(n - gemBal()) + ')'));
    U['inv/' + aid + '/b/' + K.k] = { '.sv': { increment: c } };
    U['inv/' + aid + '/lk'] = K.k;
    if (!adminReal()) U['gem/' + aid + '/o'] = { '.sv': { increment: n } };
    return accReq('PATCH', '', U).then(() => {
        if (acc.aid !== aid) return;
        const I = gem.inv || (gem.inv = {});
        (I.b || (I.b = {}))[K.k] = (I.b[K.k] | 0) + c;
        if (!adminReal() && gem.rec) gem.rec.o = (gem.rec.o | 0) + n;
        gemSync();
        boxAsk();
    });
}

// 開ける。中身の用意が間に合っていない時は、できるまで待つ(長くて1分くらい)
function boxOpen(k, c, say) {
    const aid = acc.aid,
        t0 = Date.now();
    if (box.busy) return Promise.reject(new Error('say:少し待ってください'));
    box.busy = true;
    const go = () => {
        if (acc.aid !== aid) throw new Error('say:ログインし直してください');
        const d = boxDone(k);
        c = Math.min(c, boxHave(k), 10);
        if (c < 1) throw new Error('say:持っていません');
        if (((boxInv().s || {})[k] | 0) < d + c) {
            boxAsk();
            if (Date.now() - t0 > 100000)
                throw new Error('say:中身の用意に時間がかかっています。少し後で、もう一度開けてください');
            say('中身を用意しています(長くて1分くらい)');
            return new Promise((ok) => setTimeout(ok, 5000))
                .then(() => accReq('GET', accPath('inv', aid, 's')))
                .then((v) => {
                    if (gem.inv) gem.inv.s = v || {};
                    return go();
                });
        }
        const L = [],
            U = {};
        for (let i = 1; i <= c; i++) {
            const q = boxKey(k, d + i);
            L.push(q);
            U['inv/' + aid + '/o/' + q] = { '.sv': 'timestamp' };
        }
        return accReq('PATCH', '', U).then(() => {
            const o = boxInv().o || (boxInv().o = {});
            for (const q of L) o[q] = fsvNow();
            return boxTake(L);
        });
    };
    return Promise.resolve()
        .then(go)
        .then(
            (r) => {
                box.busy = false;
                boxAsk();
                gemSync();
                return r;
            },
            (e) => {
                box.busy = false;
                if (dmDenied(e)) gemLoad();
                throw e;
            }
        );
}

// 品物の絵。カードにも、持ち物の一覧にも使う(100×100 の SVG の中身)
// エモート = 棒の人。[体の傾き, 左上腕, 左前腕, 右上腕, 右前腕, 左もも, 左すね, 右もも, 右すね, 上下, 全体の回転](角度は真下が0、画面の右が正)
const BOX_POSE = {
    c1: [0, -25, -15, 150, 170],
    c2: [0, -60, 60, 60, -60],
    c3: [55, 20, 10, 30, 20, -4, -4, 6, 6, 4],
    r1: [0, -105, -178, 105, 178, -25, -5, 25, 5],
    r2: [0, -12, -8, 75, -140],
    r3: [-35, -70, -20, -60, -10, 70, 5, 85, 15, 22],
    l1: [6, -90, -90, 60, 130, -50, -8, 40, 65],
    l2: [0, -90, 180, 90, 0, -18, 0, 18, 0],
    l3: [0, 0, 0, -70, -30, -40, 20, 45, 80, 0, 180],
    m1: [0, -50, 50, 50, -50, -80, 60, 80, -60, -10],
    m2: [0, -95, -85, 95, 85, 4, 4, 30, -60, -4],
    m3: [0, -35, 40, 35, -40, -22, 0, 22, 0],
};

function boxFigure(id) {
    const p = BOX_POSE[id] || [],
        A = (i) => ((p[i] || 0) * Math.PI) / 180,
        P = (o, a, l) => [o[0] + Math.sin(a) * l, o[1] + Math.cos(a) * l],
        hip = [50, 56 + (p[9] || 0)],
        neck = P(hip, Math.PI - A(0), 25),
        head = P(neck, Math.PI - A(0), 11),
        sh = P(neck, -A(0), 3),
        W = '#fff',
        f = (L, w) =>
            '<path d="M' +
            L.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L') +
            '" fill="none" stroke="' +
            W +
            '" stroke-width="' +
            w +
            '" stroke-linecap="round" stroke-linejoin="round"/>';
    const limb = (o, i, a, b) => {
        const q = P(o, A(i), a);
        return f([o, q, P(q, A(i + 1), b)], 6.5);
    };
    if (p.length < 6) {
        p[5] = -7;
        p[6] = -5;
        p[7] = 7;
        p[8] = 5;
    }
    const ex =
        id === 'm1'
            ? '<ellipse cx="50" cy="90" rx="24" ry="4" fill="#fff" opacity=".35"/>'
            : id === 'm2'
              ? '<path d="M18 70q32 16 64 0M24 84q26 12 52 0" fill="none" stroke="#fff" stroke-width="3" opacity=".55"/>'
              : id === 'm3'
                ? '<path d="M38 12l5 7 7-10 7 10 5-7-2 13H40z" fill="#ffd75e"/>'
                : '';
    return (
        '<g' +
        (p[10] ? ' transform="rotate(' + p[10] + ' 50 50)"' : '') +
        '>' +
        f([hip, sh], 9) +
        limb(sh, 1, 14, 13) +
        limb(sh, 3, 14, 13) +
        limb(hip, 5, 17, 17) +
        limb(hip, 7, 17, 17) +
        '<circle cx="' +
        head[0].toFixed(1) +
        '" cy="' +
        head[1].toFixed(1) +
        '" r="8.500" fill="' +
        W +
        '"/></g>' +
        ex
    );
}
const BOX_CH = {
    c1: '<path fill="#ffe14d" stroke="#b58300" stroke-width="3" stroke-linejoin="round" d="M50 14l11 23 25 3-18 18 4 26-22-12-22 12 4-26-18-18 25-3z"/>',
    c2: '<path fill="#ff5d8f" stroke="#a31549" stroke-width="3" d="M50 84C10 56 14 22 34 22c9 0 14 6 16 12 2-6 7-12 16-12 20 0 24 34-16 62z"/><ellipse cx="33" cy="36" rx="6" ry="8" fill="#fff" opacity=".6"/>',
    c3: '<path fill="#fff" d="M50 14l34 18v36L50 86 16 68V32z"/><path fill="#d6dbe4" d="M50 50l34-18v36L50 86z"/><path fill="#eef1f6" d="M16 32l34 18v36L16 68z"/><circle cx="50" cy="32" r="6" fill="#e0263a"/><g fill="#222"><circle cx="26" cy="49" r="4"/><circle cx="40" cy="69" r="4"/><circle cx="60" cy="56" r="4"/><circle cx="67" cy="61" r="4"/><circle cx="74" cy="67" r="4"/></g>',
    c4: '<path fill="#fff" stroke="#c9ced6" stroke-width="2" d="M50 16c8 0 12 7 18 18l16 29c6 11 0 19-10 19H26c-10 0-16-8-10-19l16-29c6-11 10-18 18-18z"/><path fill="#1f2a24" d="M36 54h28v28H36z"/>',
    r1: '<circle cx="50" cy="64" r="23" fill="#fff"/><circle cx="50" cy="33" r="16" fill="#fff"/><path fill="#e03a3a" d="M35 43q15 9 30 0v6q-15 9-30 0z"/><circle cx="44" cy="30" r="2.500"/><circle cx="56" cy="30" r="2.500"/><path fill="#ff8c1a" d="M50 34l12 3-12 3z"/><circle cx="50" cy="62" r="2.500"/><circle cx="50" cy="72" r="2.500"/>',
    r2: '<g fill="none" stroke="#dbe7f2" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="20" r="7"/><path d="M50 28v54M34 40h32M18 58c2 16 14 24 32 24s30-8 32-24M12 64l6-8 8 7M88 64l-6-8-8 7"/></g>',
    r3: '<ellipse cx="50" cy="58" rx="34" ry="26" fill="#53c84a"/><circle cx="31" cy="32" r="12" fill="#53c84a"/><circle cx="69" cy="32" r="12" fill="#53c84a"/><circle cx="31" cy="31" r="7" fill="#fff"/><circle cx="69" cy="31" r="7" fill="#fff"/><circle cx="31" cy="31" r="3.500"/><circle cx="69" cy="31" r="3.500"/><path d="M28 60q22 18 44 0" fill="none" stroke="#1d6b1c" stroke-width="4" stroke-linecap="round"/>',
    r4: '<circle cx="50" cy="50" r="27" fill="none" stroke="#d69a54" stroke-width="21"/><circle cx="50" cy="50" r="26" fill="none" stroke="#ff86b8" stroke-width="15"/><path d="M28 36l5 4M50 21v6M71 36l-4 5M76 56l-6-1M60 74l-3-5M36 73l3-5M24 55h6" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
    l1: '<path fill="#ff3d1f" d="M52 8c4 18 26 26 26 50 0 18-12 30-28 30S22 76 22 58c0-14 8-20 12-30 4 6 6 8 8 12 6-8 12-18 10-32z"/><path fill="#ffb52e" d="M52 42c2 10 12 14 12 26 0 10-6 16-14 16s-14-6-14-16c0-8 4-10 6-16 3 3 4 4 5 6 3-4 6-9 5-16z"/>',
    l2: '<path fill="#ffc933" stroke="#a66a00" stroke-width="3" stroke-linejoin="round" d="M14 30l19 18 17-28 17 28 19-18-8 46H22z"/><path fill="#a66a00" d="M22 76h56v7H22z"/><circle cx="50" cy="60" r="6" fill="#ff3d4f"/><circle cx="33" cy="63" r="4" fill="#44c8ff"/><circle cx="67" cy="63" r="4" fill="#44c8ff"/>',
    l3: '<path fill="#f4f1e8" d="M50 14c22 0 34 15 34 32 0 11-5 17-11 21v13c0 4-3 6-6 6H33c-3 0-6-2-6-6V67c-6-4-11-10-11-21 0-17 12-32 34-32z"/><ellipse cx="36" cy="48" rx="9" ry="10"/><ellipse cx="64" cy="48" rx="9" ry="10"/><path d="M50 58l5 10H45zM42 76v10M50 76v10M58 76v10" stroke="#000" stroke-width="3"/>',
    l4: '<path d="M34 62C36 40 46 24 64 14M66 64C66 44 66 28 64 14" fill="none" stroke="#4b8a2c" stroke-width="5" stroke-linecap="round"/><path fill="#5bbd3a" d="M64 14c10-8 22-4 26 4-10 6-20 6-26-4z"/><circle cx="32" cy="70" r="17" fill="#e8203a"/><circle cx="68" cy="72" r="17" fill="#e8203a"/><circle cx="26" cy="64" r="4.500" fill="#fff" opacity=".8"/><circle cx="62" cy="66" r="4.500" fill="#fff" opacity=".8"/>',
    m1: '<circle cx="50" cy="50" r="23" fill="#ffcf7a"/><path fill="#e09a4a" d="M28 45q22 8 44 0l1 6q-23 8-46 0z"/><path d="M28 58C8 72 4 76 8 80c6 6 40-10 60-26S96 26 92 21c-4-4-14 2-24 10" fill="none" stroke="#e7d5ff" stroke-width="6" stroke-linecap="round"/>',
    m2: '<path fill="#ffe94a" stroke="#7a2fe0" stroke-width="4" stroke-linejoin="round" d="M58 8L22 56h24l-8 36 40-52H52z"/>',
    m3: '<path fill="#8ff2ff" d="M50 88L10 42l16-24h48l16 24z"/><path fill="#d8c0ff" d="M26 18h48L64 42H36z"/><path fill="#fff" opacity=".8" d="M10 42l16-24 10 24z"/><path fill="#7b9cff" d="M50 88l14-46h26z"/><path fill="#b8f6ff" d="M36 42h28L50 88z"/>',
    m4: '<path fill="#ffe89a" d="M62 12a40 40 0 100 76 32 32 0 010-76z"/><path fill="#fff" d="M74 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>',
};

// ラップの柄(W×W の続き模様)。武器に貼る時も、この絵を使う
function boxWrapPaint(k, W, id) {
    let s = 7;
    for (const c of id) s = (s * 31 + c.charCodeAt(0)) | 0;
    const R = () => {
            s = Math.imul(s ^ (s >>> 15), 1 | s);
            s = (s + Math.imul(s ^ (s >>> 7), 61 | s)) ^ s;
            return ((s ^ (s >>> 14)) >>> 0) / 4294967296;
        },
        F = (c) => {
            k.fillStyle = c;
            k.fillRect(0, 0, W, W);
        },
        U = W / 256;
    const nine = (x, y, r, f) => {
            for (const a of [0, -W, W])
                for (const b of [0, -W, W])
                    if (x + a > -r && x + a < W + r && y + b > -r && y + b < W + r) f(x + a, y + b);
        },
        line = (L, c, w) => {
            k.strokeStyle = c;
            k.lineWidth = w;
            k.lineCap = k.lineJoin = 'round';
            k.beginPath();
            L.forEach((p, i) => (i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])));
            k.stroke();
        };
    const blob = (x, y, r, c) =>
        nine(x, y, r, (a, b) => {
            const g = k.createRadialGradient(a, b, 0, a, b, r);
            g.addColorStop(0, c + 'ff');
            g.addColorStop(1, c + '00');
            k.fillStyle = g;
            k.fillRect(a - r, b - r, r * 2, r * 2);
        });
    const bolt = (c, w, n) => {
        for (let i = 0; i < n; i++) {
            const x0 = R() * W;
            let x = x0;
            const L = [[x0, 0]];
            for (let j = 1; j < 9; j++) {
                x += (R() - 0.5) * 60 * U;
                L.push([x, (j * W) / 9]);
            }
            L.push([x0, W]);
            for (const a of [-W, 0, W])
                line(
                    L.map((p) => [p[0] + a, p[1]]),
                    c,
                    w
                );
        }
    };
    const q = W / 8;
    switch (id) {
        case 'c1':
            F('#1e2b12');
            for (let i = 0; i < 8; i++)
                for (let j = 0; j < 8; j++) {
                    k.fillStyle = (i + j) % 2 ? '#9be832' : i % 2 ? '#5c9a1c' : '#1e2b12';
                    k.fillRect(i * q, j * q, q, q);
                }
            break;
        case 'c2':
            F('#f5f2e6');
            k.fillStyle = '#3fa64a';
            for (let i = 0; i < 4; i++)
                for (let j = 0; j < 8; j++) {
                    k.beginPath();
                    nine((i + (j % 2) / 2) * q * 2 + q / 2, j * q + q / 2, q, (a, b) => {
                        k.moveTo(a + q * 0.3, b);
                        k.arc(a, b, q * 0.3, 0, 7);
                    });
                    k.fill();
                }
            break;
        case 'c3':
            F('#e9e4d2');
            k.fillStyle = '#26436b';
            for (let i = -8; i < 8; i += 2) {
                k.beginPath();
                k.moveTo(i * q, 0);
                k.lineTo((i + 1) * q, 0);
                k.lineTo((i + 9) * q, W);
                k.lineTo((i + 8) * q, W);
                k.fill();
            }
            break;
        case 'c4':
            F('#6f8a3e');
            for (const c of ['#4d6a2a', '#9aae5c', '#2f4420'])
                for (let i = 0; i < 11; i++) {
                    const x = R() * W,
                        y = R() * W,
                        r = (14 + R() * 24) * U;
                    k.fillStyle = c;
                    for (let j = 0; j < 4; j++) {
                        const a = x + (R() - 0.5) * r * 2,
                            b = y + (R() - 0.5) * r,
                            e = r * (0.5 + R() * 0.5);
                        nine(a, b, e * 1.5, (m, n) => {
                            k.beginPath();
                            k.ellipse(m, n, e * 1.4, e * 0.7, 0, 0, 7);
                            k.fill();
                        });
                    }
                }
            break;
        case 'r1':
            F('#0d3b66');
            for (let j = 9; j >= -1; j--)
                for (let i = -1; i < 6; i++) {
                    const x = ((i + (j & 1) / 2) * W) / 4,
                        y = ((9 - j) * W) / 8;
                    for (const [r, c] of [
                        [1, '#eaf6ff'],
                        [0.84, '#0d3b66'],
                        [0.62, '#eaf6ff'],
                        [0.46, '#0d3b66'],
                        [0.24, '#eaf6ff'],
                    ]) {
                        k.fillStyle = c;
                        k.beginPath();
                        k.arc(x, y, (r * W) / 8, 0, 7);
                        k.fill();
                    }
                }
            break;
        case 'r2':
            F('#1d6fb8');
            for (let i = 0; i < 9; i++) {
                const x = (((i % 3) + 0.3 + R() * 0.4) * W) / 3,
                    y = ((((i / 3) | 0) + 0.3 + R() * 0.4) * W) / 3,
                    r = (18 + R() * 20) * U;
                nine(x, y, r * 1.3, (a, b) => {
                    for (let j = 0; j < 6; j++) {
                        const t = (j * Math.PI) / 3,
                            c = Math.cos(t),
                            d = Math.sin(t);
                        line(
                            [
                                [a, b],
                                [a + c * r, b + d * r],
                            ],
                            '#e9f8ff',
                            3 * U
                        );
                        for (const z of [-1, 1])
                            line(
                                [
                                    [a + c * r * 0.6, b + d * r * 0.6],
                                    [
                                        a + c * r * 0.6 + Math.cos(t + z * 0.9) * r * 0.32,
                                        b + d * r * 0.6 + Math.sin(t + z * 0.9) * r * 0.32,
                                    ],
                                ],
                                '#e9f8ff',
                                3 * U
                            );
                    }
                });
            }
            break;
        case 'r3':
            F('#07222c');
            for (let i = 0; i < 26; i++) {
                const x = (((R() * 16) | 0) * q) / 2,
                    y = (((R() * 16) | 0) * q) / 2,
                    a = ((1 + ((R() * 5) | 0)) * q) / 2,
                    b = ((1 + ((R() * 3) | 0)) * q) / 2;
                for (const m of [0, -W])
                    for (const n of [0, -W]) {
                        line(
                            [
                                [x + m, y + n],
                                [x + a + m, y + n],
                                [x + a + b + m, y + b + n],
                            ],
                            '#1fd0e8',
                            3 * U
                        );
                        k.fillStyle = '#b6f8ff';
                        k.beginPath();
                        k.arc(x + m, y + n, 5 * U, 0, 7);
                        k.fill();
                    }
            }
            break;
        case 'r4':
            F('#1796c8');
            for (let i = 0; i < 26; i++) {
                const y = R() * W,
                    x = R() * W,
                    w = (30 + R() * 60) * U;
                nine(x, y, w, (a, b) =>
                    line(
                        [
                            [a - w / 2, b],
                            [a - w / 4, b - 5 * U],
                            [a, b],
                            [a + w / 4, b + 5 * U],
                            [a + w / 2, b],
                        ],
                        R() < 0.5 ? '#9ff0ff' : '#0b6fa0',
                        (2 + R() * 4) * U
                    )
                );
            }
            break;
        case 'l1':
            F('#1c0c0a');
            for (let i = 0; i < 9; i++) blob(R() * W, R() * W, 60 * U, '#7a1606');
            {
                const P = [];
                for (let i = 0; i < 14; i++) P.push([R() * W, R() * W]);
                const im = k.getImageData(0, 0, W, W),
                    d = im.data,
                    M = P.length,
                    sq = (c) => {
                        const o = new Float64Array(M * W);
                        for (let x = 0; x < W; x++)
                            for (let i = 0; i < M; i++) {
                                let u = Math.abs(x - P[i][c]);
                                u = Math.min(u, W - u);
                                o[x * M + i] = u * u;
                            }
                        return o;
                    },
                    X = sq(0),
                    Y = sq(1);
                for (let y = 0; y < W; y++)
                    for (let x = 0; x < W; x++) {
                        let a = 1e9,
                            b = 1e9;
                        for (let i = 0, m = x * M, n = y * M; i < M; i++) {
                            const e = X[m + i] + Y[n + i];
                            if (e < a) {
                                b = a;
                                a = e;
                            } else if (e < b) b = e;
                        }
                        const h = 1 - (Math.sqrt(b) - Math.sqrt(a)) / (13 * U),
                            o = (y * W + x) * 4;
                        if (h <= 0) continue;
                        d[o] = Math.min(255, d[o] + h * 255);
                        d[o + 1] = Math.min(255, d[o + 1] + h * h * 170);
                        d[o + 2] += h * h * h * 60;
                    }
                k.putImageData(im, 0, 0);
            }
            break;
        case 'l2':
            F('#2a0806');
            for (const [c, h] of [
                ['#a3170b', 0.95],
                ['#f0450f', 0.68],
                ['#ffc229', 0.4],
            ]) {
                k.fillStyle = c;
                k.beginPath();
                k.moveTo(0, W);
                for (let i = 0; i <= 64; i++) {
                    const t = i / 64,
                        f =
                            Math.abs(Math.sin(t * Math.PI * 4)) * 0.55 +
                            0.45 * Math.abs(Math.sin(t * Math.PI * 7 + 0.001));
                    k.lineTo(t * W, W - f * h * W);
                }
                k.lineTo(W, W);
                k.fill();
            }
            break;
        case 'l3':
            for (let i = 0; i < 4; i++)
                for (let j = 0; j < 4; j++) {
                    k.fillStyle = (i + j) % 2 ? '#c4141f' : '#160a0c';
                    k.fillRect((i * W) / 4, (j * W) / 4, W / 4, W / 4);
                    k.strokeStyle = (i + j) % 2 ? '#ff6a5e' : '#4a1216';
                    k.lineWidth = 2 * U;
                    k.strokeRect((i * W) / 4 + 6 * U, (j * W) / 4 + 6 * U, W / 4 - 12 * U, W / 4 - 12 * U);
                }
            break;
        case 'l4':
            F('#14060a');
            bolt('#7a0f1c', 11 * U, 4);
            bolt('#ff2d3c', 5 * U, 4);
            bolt('#ffd2cf', 2 * U, 3);
            break;
        case 'm1':
            F('#0a0620');
            for (let i = 0; i < 12; i++)
                blob(R() * W, R() * W, (40 + R() * 50) * U, ['#5a1fc0', '#1f4fd0', '#c02a9a'][i % 3]);
            k.fillStyle = '#fff';
            for (let i = 0; i < 150; i++) {
                const r = (0.5 + R() * R() * 2.4) * U;
                k.beginPath();
                k.arc(R() * W, R() * W, r, 0, 7);
                k.fill();
            }
            break;
        case 'm2':
            F('#07102c');
            for (let i = 0; i < 128; i++) {
                const x = (i * W) / 128,
                    t = (i / 128) * 6.2832,
                    y = W * (0.34 + 0.12 * Math.sin(t) + 0.06 * Math.sin(t * 3)),
                    g = k.createLinearGradient(0, y - W * 0.3, 0, y + W * 0.5),
                    a = 0.55 + 0.35 * Math.sin(t * 5);
                g.addColorStop(0, 'rgba(160,70,255,0)');
                g.addColorStop(0.35, 'rgba(150,80,255,' + a + ')');
                g.addColorStop(0.55, 'rgba(60,255,190,' + a + ')');
                g.addColorStop(1, 'rgba(40,200,255,0)');
                k.fillStyle = g;
                k.fillRect(x, 0, W / 128 + 1, W);
            }
            break;
        case 'm3': {
            const im = k.createImageData(W, W),
                d = im.data,
                X = new Float64Array(W),
                Y = new Float64Array(W),
                c1 = Math.cos(2.1),
                s1 = Math.sin(2.1),
                c2 = Math.cos(4.2),
                s2 = Math.sin(4.2);
            for (let x = 0; x < W; x++) {
                X[x] = (x / W) * 6.2832 * 2 + Math.sin((x / W) * 6.2832 * 2) * 1.2;
                Y[x] = (x / W) * 6.2832 * 2 + Math.sin((x / W) * 6.2832 * 3) * 0.9;
            }
            for (let y = 0, o = 0; y < W; y++)
                for (let x = 0; x < W; x++, o += 4) {
                    const t = X[x] + Y[y],
                        e = Math.sin(t),
                        f = Math.cos(t);
                    d[o] = 168 + 87 * e;
                    d[o + 1] = 168 + 87 * (e * c1 + f * s1);
                    d[o + 2] = 168 + 87 * (e * c2 + f * s2);
                    d[o + 3] = 255;
                }
            k.putImageData(im, 0, 0);
            break;
        }
        case 'm4': {
            const N = 6,
                e = W / N,
                C = ['#7a2fe0', '#a95cff', '#d9a8ff', '#4b1aa8', '#c37aff', '#8f45f0'],
                J = [];
            for (let i = 0; i <= N; i++)
                for (let j = 0; j <= N; j++)
                    J[i * 9 + j] = [
                        (i % N === 0 ? 0 : (R() - 0.5) * 0.6) * e,
                        (j % N === 0 ? 0 : (R() - 0.5) * 0.6) * e,
                    ];
            for (let j = 0; j <= N; j++) J[N * 9 + j] = J[j];
            for (let i = 0; i <= N; i++) J[i * 9 + N] = J[i * 9];
            const V = (i, j) => [i * e + J[i * 9 + j][0], j * e + J[i * 9 + j][1]];
            for (let i = 0; i < N; i++)
                for (let j = 0; j < N; j++)
                    for (const T of [
                        [V(i, j), V(i + 1, j), V(i, j + 1)],
                        [V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)],
                    ]) {
                        k.fillStyle = k.strokeStyle = C[(R() * 6) | 0];
                        k.lineWidth = 1;
                        k.beginPath();
                        T.forEach((p, n) => (n ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])));
                        k.closePath();
                        k.fill();
                        k.stroke();
                    }
        }
    }
}
var _boxWrap = {};
function boxWrapCanvas(id) {
    if (_boxWrap[id]) return _boxWrap[id];
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    boxWrapPaint(c.getContext('2d'), 256, id);
    return (_boxWrap[id] = c);
}
var _boxUrl = {};
function boxWrapUrl(id) {
    return _boxUrl[id] || (_boxUrl[id] = boxWrapCanvas(id).toDataURL('image/jpeg', 0.85));
}

function boxSvg(it) {
    return it.k === 'e' ? boxFigure(it.rar + (it.i + 1)) : it.k === 'h' ? BOX_CH[it.rar + (it.i + 1)] : '';
}

// 一覧に並べるカード(DOM)
function boxCardHtml(id, no) {
    const it = boxItem(id);
    if (!it) return '';
    const R = BOX_RAR[it.rar],
        art =
            it.k === 's'
                ? wskImg(id, 'b-w')
                : it.k === 'w'
                  ? '<img class="b-p" alt="" src="' + boxWrapUrl(it.rar + (it.i + 1)) + '">'
                  : '<svg viewBox="0 0 100 100">' + boxSvg(it) + '</svg>';
    return (
        '<div class="b-card' +
        (no ? ' no' : '') +
        '" style="--c:' +
        R.c +
        ';--d:' +
        R.d +
        '"><small>' +
        R.n +
        '</small><div class="b-a">' +
        art +
        '</div><b>' +
        it.n +
        '</b><span>' +
        (it.k === 's' ? WEAPON_DISPLAY_NAME[it.w] || '' : BOX_TYPE[it.k]) +
        '</span></div>'
    );
}
