function crwAdm(id) {
    return isPlayerAdmin(id);
}

function crwMay(p) {
    return p === 2 ? adminReal() : p === 1 ? localIsAdmin || (localMod && !!cmr.md) : isStaff();
}

function crwMayBy(id, p) {
    return p === 2
        ? lbaFrom(id)
        : p === 1
          ? isPlayerAdmin(id) || (isPlayerMod(id) && !!cmr.md)
          : isPlayerAdmin(id) || isPlayerMod(id);
}

function crwAlone() {
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (e && e.mesh && e.remoteGameMode === 'lobby' && e.mesh.position.y < -20) return false;
    }
    return true;
}

function crwIsOrd(t, f, num, dep) {
    const T = crwT(),
        L = crw.lis && crw.lis.id === localPlayerId && T - crw.lis.t < 45;
    if (!f) return L ? /(して|ください|下さい|お願い|頼む|教えて|[?])$/.test(t) : false;
    if (L || num || (dep && /呼|来|集/.test(t)) || /誰か|だれか|職員|総員|[「『].+[」』].*放送/.test(t)) return true;
    if (f[9] && !crwAlone()) return false;
    if (t === f[2] || t === f[5].replace(/\s/g, '').replace(/\uFF1F/g, '?') || t.length <= 5) return true;
    return /(て|ください|下さい|お願い|おねがい|お願いします|頼む|頼みます|ちょうだい|頂戴|なさい|せよ|しろ|しよう|撮ろう|開始|[!?])$/.test(
        t
    );
}

function crwItem(t, food) {
    const V = LOBBY_VEND_MENU.map((q, i) => [q.name.replace(/^\S+\s/, ''), i + 1]),
        S = [
            ['ビール', DN_BASE],
            ['焼き鳥', DN_BASE + 1],
            ['やきとり', DN_BASE + 1],
            ['柿ピー', DN_BASE + 2],
        ];
    if (food) {
        const s = S.slice(1).find((q) => t.includes(q[0]));
        return s ? s[1] : DN_BASE + 1 + Math.floor(Math.random() * 2);
    }
    const v = V.find((q) => t.includes(q[0])) || S.slice(0, 1).find((q) => t.includes(q[0]));
    if (v) return v[1];
    const K = [
            [/お茶/, '緑茶'],
            [/水/, '天然水'],
            [/ジュース/, 'オレンジジュース'],
            [/ソーダ/, 'メロンソーダ'],
            [/スカッシュ/, 'レモンスカッシュ'],
            [/牛乳/, 'コーヒー牛乳'],
            [/ドリンク/, 'スポーツドリンク'],
        ].find((q) => q[0].test(t)),
        n = K ? K[1] : 'ブラック',
        i = V.find((q) => q[0] === n);
    return i ? i[1] : 1;
}

function crwHear(s, btn) {
    const me = crwWho('me');
    if (!me || !isStaff() || !crw.a.length || !crwStaffZone()) return false;
    const t = s
        .replace(/[\uFF10-\uFF19]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248))
        .replace(/\uFF01/g, '!')
        .replace(/\uFF1F/g, '?')
        .replace(/[\s。]+/g, '');
    let w = [];
    for (const m of t.matchAll(/(\d{1,2})(?:番|と|、|,|さん|$|を|は|に)/g))
        if (CRW_OF[+m[1]] && !w.includes(+m[1])) w.push(+m[1]);
    const dep = [/司令部/, /管制/, /警備/, /技術|技師/, /総務/, /清掃|食堂の人|生活/].findIndex((r) => r.test(t));
    const hasN = w.length > 0;
    let f = CRW_ORD.find((o) => o[1].test(t)) || null,
        room = CRW_ROOM.findIndex((r) => r[0].test(t));
    if (f && f[0] === 'guide' && room < 0 && /どこ/.test(t)) f = null;
    if (!f && (hasN || (dep >= 0 && /集/.test(t)))) f = CRW_ORD[CRW_ORD.length - 1];
    if (!btn && !crwIsOrd(t, f, hasN, dep >= 0)) return false;
    const T = crwT(),
        L = crw.lis && crw.lis.id === localPlayerId && T - crw.lis.t < 60 ? crw.lis.n : 0,
        mine = (a) => localIsAdmin || !a.q.length || !a.bo,
        onL = crw.a.filter((a) => crwFree(a, true) && mine(a)),
        near = (k, not) =>
            crwPick(me, k, not)
                .filter(mine)
                .map((a) => a.c.n),
        reply = (m) => {
            const a = L ? crw.a.find((q) => q.c.n === L) : crwPick(me)[0];
            if (a && a.vis && a.d < 24) crwSay(a, m, 0, 1);
            else crwLog('司令室', m, '#ffb347');
            return true;
        };
    if (!f)
        return /おはよう|こんにちは|こんばんは/.test(t)
            ? reply(crwHello() + '!')
            : reply('申し訳ありません、もう一度お願いできますか');
    const c = f[0];
    if (!crwMay(f[4]))
        return reply(
            f[4] === 1
                ? '申し訳ありません。全員への号令は、司令の許可が必要です'
                : '申し訳ありません。それは、司令にしかできない決まりでして'
        );
    if (c[0] === '@') {
        const [k, v] = c.slice(1).split('.');
        cmrAsk(k, +v);
        if (k === 'wk') reply(+v ? '承知しました。全員に、出勤の連絡を入れます' : '承知しました。通常の勤務に戻します');
        else if (k === 'md')
            reply(
                +v ? '承知しました。モデレーターの方の号令にも、従います' : '承知しました。号令は、司令だけにいたします'
            );
        else reply('承知しました');
        return true;
    }
    if (!onL.length) {
        crwLog('司令室', '動ける職員がいません', '#ffb347');
        return true;
    }
    if (dep >= 0 && !hasN && /呼|来|集/.test(t))
        w = onL.filter((a) => a.c.d === dep && a.w.at !== CRW_BOOTH).map((a) => a.c.n);
    const gone = w.filter((n) => {
            const a = crw.a.find((q) => q.c.n === n);
            return !a || !crwFree(a, true);
        }),
        held = w.filter((n) => {
            const a = crw.a.find((q) => q.c.n === n);
            return a && crwFree(a, true) && !mine(a);
        });
    if (f[8] !== 'where' && w.length) {
        if (gone.length === w.length)
            return reply(gone.map((n) => n + '番').join('と') + 'は、今は勤務の時間ではありません');
        if (held.length && held.length + gone.length === w.length)
            return reply(held.map((n) => n + '番').join('と') + 'は、司令のご用が先でして……。終わりましたら伺います');
    }
    const W = w.filter((n) => !gone.includes(n) && !held.includes(n)),
        one = f[8] !== 'where' && W.length ? W.slice(0, 1) : L && onL.some((a) => a.c.n === L) ? [L] : near(1),
        G = crwGmList(me),
        all = onL
            .filter((a) => ![22, 23].includes(a.c.n) && a.w.at !== CRW_BOOTH && a.w.at[4] !== 'sleep')
            .map((a) => a.c.n);
    const go = (w2, a) => {
        if (!w2.length) return reply('手の空いている者がいません');
        crwSend(c, w2, a);
        return true;
    };
    switch (c) {
        case 'say': {
            const m = t.match(/[「『](.+?)[」』]/) || t.match(/^(.+?)と放送/);
            return m
                ? go(onL.some((a) => a.c.n === 16 && !a.q.length) ? [16] : one, ngMask(m[1].slice(0, 50)))
                : reply('何と、放送しましょうか');
        }
        case 'gm':
            return go(G.length ? G : one, f[8]);
        case 'photo':
            return go((W.length ? W : near(10)).slice(0, 10));
        case 'op': {
            let a = f[8];
            if (a === 'cr.n') a = 'cr.' + ((cmr.crane.to + 1) % 3);
            const p = { x: 32.4 * (me.x < 0 ? -1 : 1), z: 131, h: 0 },
                q = W.length
                    ? W
                    : crw.a
                          .filter((b) => crwFree(b) && mine(b))
                          .sort(
                              (x, y) =>
                                  Math.min(crwDist(x, p), crwDist(x, { x: -p.x, z: 131, h: 0 })) -
                                  Math.min(crwDist(y, p), crwDist(y, { x: -p.x, z: 131, h: 0 }))
                          )
                          .slice(0, 1)
                          .map((b) => b.c.n);
            return go(q, a);
        }
        case 'line':
        case 'gather':
        case 'aisle':
        case 'evac':
            return go(W.length ? W : all);
        case 'off': {
            const q = onL.filter((a) => a.q.length).map((a) => a.c.n);
            return go(q.length ? q : one);
        }
        case 'free': {
            if (crw.greet) crw.greet = null;
            const q = onL
                .filter((a) => (a.q.length && crwDist(a, me) < 14) || (/楽|なお|直/.test(t) && a.ov))
                .map((a) => a.c.n);
            return go(W.length ? W : q.length ? q : one);
        }
        case 'pv':
            return go(W.concat(near(3, W)).slice(0, 3));
        case 'drink':
        case 'food':
            return go(one, crwItem(t, c === 'food'));
        case 'guard': {
            const q = W.length
                ? W.slice(0, 2)
                : onL
                      .filter((a) => a.c.d === 2 && ![22, 23].includes(a.c.n) && !a.q.length && a.w.at !== CRW_BOOTH)
                      .sort((a, b) => crwDist(a, me) - crwDist(b, me))
                      .map((a) => a.c.n);
            return go(q.concat(near(2, q)).slice(0, 2));
        }
        case 'tx': {
            const m = crwTell(f[8], t, one[0]);
            return go(one, ngMask(m).slice(0, 80));
        }
        case 'guide':
            return room < 0 ? reply('どちらへ、ご案内しましょうか') : go(one, room);
        case 'follow':
        case 'wait':
        case 'watch':
        case 'patrol':
        case 'rest':
        case 'mop':
            return go(W.length ? W.slice(0, 6) : one);
        case 'come':
            return W.length ? go(W.slice(0, 12), 1) : go(near(1));
        default:
            return go(one);
    }
}

function crwTell(k, t, n) {
    const P = (L) => L[Math.floor(Math.random() * L.length)],
        d = new Date(fsvNow() + 9 * 3600e3),
        day = Math.floor((fsvNow() + 9 * 3600e3) / 864e5),
        nm = shownName();
    if (k === 'time')
        return (
            'ただいま、' +
            (d.getUTCMonth() + 1) +
            '月' +
            d.getUTCDate() +
            '日の' +
            d.getUTCHours() +
            '時' +
            d.getUTCMinutes() +
            '分です'
        );
    if (k === 'train') return crwReport()[3].replace('。以上です', 'よ');
    if (k === 'wx') {
        const L = nws.wx || [],
            c = L.find((q) => t.includes(q.n)) || L.find((q) => q.n === '東京');
        return c
            ? c.n + 'は' + nwsWxText(c.c) + '、気温は' + Math.round(c.t) + '度だそうです'
            : '外の天気の記録が、まだ届いていません。少しお待ちください';
    }
    if (k === 'menu') {
        const A = [
                'から揚げ定食',
                'さばのみそ煮',
                'カツカレー',
                '肉じゃが',
                '醤油ラーメン',
                'しょうが焼き',
                'オムライス',
                'ちゃんこ鍋',
                '天ぷらうどん',
                'ハンバーグ',
                '麻婆豆腐',
            ],
            B = ['わかめの味噌汁', 'ポテトサラダ', 'ひじきの煮物', '冷ややっこ', '温泉卵', '杏仁豆腐', 'りんご'];
        return (
            '今日の献立は、' +
            A[day % A.length] +
            'と、' +
            B[day % B.length] +
            'です。' +
            P(['大盛りにできますよ', 'おすすめです', 'いい匂いがしていました'])
        );
    }
    if (k === 'match') {
        const r = nws.ev.match,
            g = crwGames();
        return (
            (r
                ? '先ほどの試合は' + r.score + 'で、' + r.win + 'の勝ちでした'
                : '終わった試合の記録は、まだありません') + (g ? '。今も' + g + '件、進行中です' : '')
        );
    }
    if (k === 'who') {
        const q = [nm];
        for (const id in remotePlayers) {
            const e = remotePlayers[id];
            if (e && e.mesh && e.remoteGameMode === 'lobby' && e.mesh.position.y < -20) q.push(String(e.name || ''));
        }
        return (
            '今いらっしゃるのは、' +
            q
                .slice(0, 4)
                .map((v) => v.slice(0, 12) + 'さん')
                .join('、') +
            (q.length > 4 ? 'など' + q.length + '名' : '') +
            '。職員は' +
            crw.a.filter((a) => a.on).length +
            '名です'
        );
    }
    if (k === 'where') {
        const m = t.match(/(\d{1,2})番/),
            i = crw.a.findIndex((a) => m && a.c.n === +m[1]),
            a = crw.a[i];
        if (!a) return 'その番号の職員は、おりません';
        if (!a.on) return crwNo(a.c.n) + '番は、今は勤務の時間ではありません';
        const r =
            crwZ(a) === 'H'
                ? CRW_ROOM.filter((q) => q[2][2] < 7).sort(
                      (x, y) => crwDist(crwP(x[2]), a) - crwDist(crwP(y[2]), a)
                  )[0][1]
                : '駅';
        return crwNo(a.c.n) + '番は、' + r + 'のあたりです。' + stfmAll()[i][1] + 'ですね';
    }
    if (k === 'luck') {
        const h = crwH(
            day,
            Array.from(nm).reduce((a, c) => a + c.codePointAt(0), 0),
            7
        );
        return (
            nm.slice(0, 12) +
            'さんの今日の運勢は……' +
            ['大吉', '吉', '中吉', '小吉', '末吉', '吉'][Math.floor(h * 6)] +
            'です。' +
            [
                '上から見ると、いいことがあります',
                '弾の残りを、こまめに見ましょう',
                '温かい飲み物が、幸運を呼びます',
                '後ろを、一度ふり返ってみてください',
                '今日は、思い切って前に出る日です',
            ][Math.floor(h * 997) % 5]
        );
    }
    if (k === 'joke')
        return P([
            '電車が遅れない理由、ご存じですか。……駅長が、いちばん乗り遅れるからです',
            '昨日、封鎖区画で足音がしました。……私の足音でした',
            '司令席の椅子、1回だけ座ったことがあります。……冗談です。本当に冗談です',
            '掃除の51番さんに、床で勝てる人はいません。……滑りますから',
            '機械に「休め」と言ったら、本当に止まりました。……直すのに3日かかりました',
            'カレーの日は、全員が時間どおりに来ます。……不思議ですね',
        ]);
    if (k === 'praise')
        return P([
            nm + 'さんがいらっしゃると、部屋の空気が引き締まります',
            '歩き方だけで、分かります。できる方だ、と',
            'いつも落ち着いていらっしゃるので、こちらも安心です',
            'その判断の早さ、みんなで見習っています',
            '今日も、とても頼もしいです',
        ]);
    if (k === 'cheer')
        return P([
            'フレー、フレー、' + nm.slice(0, 12) + 'さん!',
            '大丈夫です。私たちが、ついています!',
            '次は勝てます。データも、そう言っています',
            '深呼吸して、いつもどおりに。応援しています!',
        ]);
    const c = CRW_OF[n] || CRW[0];
    return (
        crwNo(c.n) +
        '番、' +
        CRW_DN[c.d] +
        'です。' +
        ({
            1: '司令のお手伝いをしています',
            2: '夜の番をしています',
            3: '記録をとっています',
            21: '……以上です',
            24: '靴は、毎朝みがいています!',
            33: '夜の格納庫は、少し苦手です',
            44: '道に迷うのが、得意です',
            51: 'ここの床は、全部知っています',
            52: '食堂にも、来てちょうだいね',
        }[c.n] || 'よろしくお願いします')
    );
}
const CRW_DN = ['司令部', '管制', '警備', '技術', '総務', '生活'];
function crwHello() {
    const h = new Date(fsvNow() + 9 * 3600e3).getUTCHours();
    return h >= 5 && h < 10 ? 'おはようございます' : h >= 10 && h < 17 ? 'お疲れ様です' : 'こんばんは';
}

function crwClap() {
    const me = crwWho('me');
    if (!me) return;
    const a = crwPick(me).filter((q) => localIsAdmin || !q.bo || !q.q.length)[0];
    if (!a) {
        lobbyDrinkToast('近くに、手の空いている職員がいません');
        return;
    }
    crwSend('come', [a.c.n]);
}
const CRW_GM = {
    rei: {
        d: 8.0,
        p: (u) => (u > 2.7 && u < 4.5 ? 'bow' : 'attn'),
        s: [
            [0, '総員、起立!', 1],
            [2.3, '礼!', 1],
            [4.8, '@', 6],
            [7.1, '着席!', 1],
        ],
    },
    sal: {
        d: 6.0,
        p: (u) => (u > 1.0 && u < 4.9 ? 'salute' : 'attn'),
        s: [
            [0, '総員、敬礼!', 1],
            [4.8, '直れ!', 1],
        ],
    },
    clap: { d: 6.5, p: (u) => (u > 0.5 ? 'clap' : 'attn'), s: [[0.6, 'おめでとうございます!', 2]] },
    banzai: {
        d: 6.4,
        p: (u) => ((u > 1.2 && u < 2.2) || (u > 2.8 && u < 3.8) || (u > 4.4 && u < 5.4) ? 'banzai' : 'attn'),
        s: [
            [0, 'ご唱和ください!', 1],
            [1.2, 'ばんざーい!', 5],
            [2.8, 'ばんざーい!', 5],
            [4.4, 'ばんざーい!', 5],
        ],
    },
    gym: {
        d: 17,
        p: (u) => (u > 0.8 && u < 16 ? 'gym' : 'attn'),
        s: [
            [0, '体操、始めます!', 1],
            [1.4, 'いち、に、さん、し!', 2],
            [5.0, 'に、に、さん、し!', 2],
            [8.6, 'さん、に、さん、し!', 2],
            [12.4, '最後に、深呼吸です', 1],
            [16, '今日も一日、安全に!', 1],
        ],
    },
    wave: {
        d: 9,
        p: (u, a) => {
            const q = u - 1 - ((Math.max(-34, Math.min(34, a.x)) + 34) / 68) * 2.2;
            return q > 0 && q < 6.4 && q % 3.2 < 0.8 ? 'banzai' : 'attn';
        },
        s: [[0, 'それでは、こちらの端から!', 1]],
    },
    dance: {
        d: 15,
        p: (u) => (u > 0.7 && u < 14.2 ? 'dance' : 'attn'),
        s: [
            [0, '一曲、お付き合いください!', 1],
            [14.1, 'ありがとうございました!', 3],
        ],
    },
    bye: {
        d: 7,
        p: (u) => (u > 5 ? 'bow' : 'bye'),
        s: [
            [0.4, 'お気をつけて!', 3],
            [2.4, 'またのお越しを、お待ちしています', 2],
            [4.9, 'ありがとうございました!', 3],
        ],
    },
    quiet: { d: 2, p: (u) => (u < 1.4 ? 'nod' : null), s: [[0.3, '失礼しました。静かにします', 1]] },
    roll: { d: 30, p: () => 'attn', s: [[0, '点呼を始めます。番号!', 1]] },
    nod: { d: 2, p: () => 'nod', s: [], far: 1 },
    mod: {
        d: 5,
        r: 15,
        p: (u) => (u < 1.6 ? 'nod' : u < 3.4 ? 'attn' : null),
        s: [
            [0.5, 'モデレーターさん、お疲れ様です!', 2],
            [2.6, 'お席を、ご用意してあります', 1],
        ],
    },
};
