// ---- 禁止ワード(チャット) ----
// 送る時と表示する時の両方で、当たった所だけを同じ文字数の * にする(前の版から届いた発言も隠れる)。
// 最初から入っている言葉は下の表。管理者が足した言葉(a)・外した言葉(x)・全体のON/OFF(off)だけを、共通の置き場の rooms/_global/ghosts/ng に置く
// (管理者しか書けず、全員が読める所。ルールの変更は不要)
// 書き方: そのまま=どこにあっても(ひらがな・カタカナ・全角半角・大文字小文字は区別しない) / !=カタカナの言葉で、前がカタカナでない時だけ(フォーカス・ジャクソン対策)
//         |=文の頭か「お前・この・マジ」などの後だけ(「楽しいしね」「行くそうだ」対策) / ==英字で、前後が英字でない時だけ(class・grape 対策)
const NG_GROUPS = [
    [
        '暴言',
        '死ね 氏ね 市ね タヒね ﾀﾋね !シネ |しね |4ね 死んでくれ 死んどけ 死にさらせ 死に晒せ しんでくれ 自殺しろ 首吊れ 首つれ 飛び降りろ くたばれ 地獄に落ちろ 地獄へ落ちろ あの世行け 殺すぞ 殺してやる ぶっ殺 ぶっころ ころすぞ ' +
            '!カス |かす ゴミカス ごみかす クソカス くそかす !クズ |くず ゴミクズ ごみくず !ゴミ |ごみ 生ゴミ野郎 産業廃棄物 !クソ |くそ 糞 下手くそ へたくそ クソが くそやろう クソガキ くそがき クソゲー くそばばあ くそじじい くそったれ くそくらえ クソザコ くそざこ くそびっち うんこ野郎 ' +
            '!バカ |ばか ばーか 馬鹿 ばかやろう ばかじゃね ばかだろ !アホ |あほ 阿呆 あほくさ どあほ !ザコ |ざこ 雑魚 !ボケ |ぼけ ぼけなす ぼけかす まぬけ 間抜け のろま うすのろ とんま おたんこなす ろくでなし 人でなし 無能 低能 能無し 能なし 脳なし 脳無し 役立たず 負け犬 頭悪い 頭わるい 頭おかしい 頭いかれ 脳みそ腐 ' +
            '!キモ |きも |きもい |きもすぎ きしょい きっしょ !キショ !ウザ |うざ うざい うぜえ うざすぎ うっざ 黙れ |だまれ 失せろ うせろ 消えろ |きえろ しゃしゃるな 出しゃばるな 調子乗んな 調子のんな 調子に乗るな なめんな 舐めんな ふざけんな 目障り 吐き気がする 生きる価値 存在価値 産まれてくるな 生まれてくるな ざまあみろ ざまあw 雑魚乙 老害 乞食 こじき野郎 陰キャ チー牛 害悪 害児 親の顔が見たい 親なし 片親 てめえ 貴様 ぶっ飛ばすぞ ぶっとばすぞ しばくぞ 殴るぞ 泣かすぞ 潰すぞ',
    ],
    [
        '見た目',
        '!ブス |ぶす ブサイク 不細工 ぶさめん ブサメン !デブ |でぶ くそでぶ !ハゲ |はげ つるっぱげ 禿げ 奇形 ブタ野郎 豚野郎 メス豚 雌豚 くさい女 くそじじ ババア うるせえばばあ',
    ],
    [
        '性的',
        'まんこ おまんこ ま○こ ま◯こ ま〇こ まxこ まんk ま//こ まんげ まん毛 まん汁 まんかす おめこ マンコ臭 ちんこ ちんぽ ちんちん おちん ち○こ ち◯こ ち〇こ ち○ぽ ち◯ぽ ち〇ぽ ちんk ちんかす ちん毛 ちんげ でかちん 粗ちん 短小 包茎 ペニス 陰茎 陰部 陰毛 陰唇 膣 ヴァギナ クリトリス 金玉 きんたま キンタマ 睾丸 亀頭 肉棒 ' +
            'セックス せっくす セックル せくーす セフレ 性交 性行為 sexしよ エッチしよ エッチなこと エッチする !エッチ |えっち !エロ |えろ おっぱい おっぱお 乳首 ちくび 巨乳 爆乳 貧乳 ぱいずり パイズリ パンツ見せて 裸見せて 脱げよ ノーブラ ノーパン おなにー オナニー !オナホ !オナる オナって オナ禁 自慰 ' +
            '!シコる !シコって !シコい しこって しこしこ シコシコ 手コキ 手こき 足コキ 手マン フェラ しゃぶれ しゃぶって クンニリングス !クンニ 潮吹き ザーメン 精子 精液 射精 中出し 顔射 口内射精 勃起 ぼっき !アナル 肛門 騎乗位 正常位 後背位 種付け 孕ませ はらませ 孕め 近親相姦 ハメ撮り はめどり 寝取られ 絶倫 ' +
            'レイパー !レイプ れいぷ 青姦 青かん アオカン 強姦 輪姦 痴漢 痴女 盗撮 援交 援助交際 売春 買春 パパ活 風俗嬢 デリヘル ソープ嬢 ヤリマン やりまん ヤリチン やりちん !ビッチ |びっち 淫乱 淫売 売女 童貞 どうてい 処女 ロリコン ショタコン ペドフィリア 児童ポルノ ポルノ !AV女優 エロ動画 エロ画像 ディルド 変態 へんたい 裏垢 性奴隷 肉便器 便器女 公衆便所女',
    ],
    [
        '下品',
        'うんこ うんち う○こ う◯こ う〇こ うxこ うんk ウンコマン うんぴ 大便 小便 おしっこ しょんべん ションベン げり便 下痢便 脱糞 だっぷん 野糞 糞尿 寝糞 ゲロ吐 おなら臭',
    ],
    [
        '差別',
        'ガイジ がいじ 池沼 知恵遅れ ちえおくれ 知的障害 知障 キチガイ きちがい 気違い 基地外 きちげえ 発狂野郎 身障 びっこ つんぼ めくら |かたわ 片輪者 !アスペ |あすぺ ハッタショ 糖質野郎 メンヘラ 池沼乙 !チョン 朝鮮人 支那人 支那畜 シナ人 チャンコロ 三国人 土人 黒んぼ くろんぼ ニガー 白豚 !ホモ |ほも ホモ野郎 !オカマ |おかま !レズ 部落民 穢多 えた非人 非人 在日死 在日帰れ ナチス ヒトラー ハイルヒトラー',
    ],
    [
        '危ない物',
        '覚醒剤 覚せい剤 大麻 マリファナ コカイン ヘロイン !シャブ 脱法ハーブ 危険ドラッグ mdma !リスカ リストカット 練炭自殺 爆破予告 殺害予告 住所特定 住所晒 特定してやる 晒してやる',
    ],
    [
        'ローマ字',
        '=manko =mannko =omanko =omannko =chinko =chinnko =tinko =tinnko =chinpo =tinpo =chinchin =tintin =unko =unnko =unchi =kintama =oppai =paizuri =sekkusu =ecchi =etti =hentai =onani =shikoshiko =yariman =yarichin =bitti =baka =bakayaro =aho =kasu =kuso =kusoge =kusogaki =gomi =zako =kimoi =uzai =damare =kutabare =kisyo =busu =debu =hage =shine =sine =sinee =shineyo =sineyo =4ne =kichigai =gaiji =ks =kz',
    ],
    [
        '英語',
        'ファック ファッキン ファッキュー ファックユー マザーファッカー シット野郎 サノバビッチ =fuck =fucks =fucked =fucker =fuckers =fucking =fuckin =fuk =fck =fcking =fking =fuq =f*ck =f**k =motherfucker =mf =mofo =shit =shits =shitty =bullshit =sh1t =crap =bitch =bitches =b1tch =biatch =bastard =bastards =ass =asses =asshole =assholes =a55 =arsehole =dumbass =jackass =dick =dicks =dickhead =d1ck =cock =cocks =cocksucker =pussy =pussies =cunt =cunts =twat =wanker =wank =prick =penis =vagina =clit =boobs =boob =tits =titties =nipple =nipples =cum =cumshot =jizz =semen =sex =sexy =s3x =anal =anus =blowjob =handjob =dildo =masturbate =masturbation =orgasm =horny =porn =porno =pornhub =xvideos =hentai =milf =nude =nudes =rape =raped =rapist =whore =whores =slut =sluts =hoe =thot =nigger =niggers =nigga =niggas =n1gger =negro =chink =gook =jap =japs =spic =kike =faggot =faggots =fag =fags =tranny =dyke =retard =retards =retarded =kys =stfu =gtfo =wtf =loser =idiot =moron =stupid =nazi =hitler =pedo =pedophile =cocaine =heroin killyourself kill_yourself =go_die =suck_my =son_of_a_bitch',
    ],
];
// 当たっても隠さない言葉(ふつうの言葉の一部)
const NG_OK = (
    'シネマ シネコン しねま 死ねる 死ねない カスタ カステ カスケ カスミ カスピ カスト カスペ カスカ カスガ カスる カスり カスっ カスれ カスザメ かすか かすみ かすり かする かすれ かすた かすて かすが かすむ かすめ くずれ くずし くずす くず餅 くず湯 くずもち くずきり クズ鉄 クズ餅 クズリ ' +
    'ゴミ箱 ゴミばこ ゴミ袋 ゴミ捨 ゴミ拾 ゴミ収集 ゴミ出 ゴミの日 ゴミ処理 ゴミ分別 ごみ箱 ごみばこ ごみ袋 ごみ捨 ごみ拾 ごみ収集 ごみ出 ごみの日 くそう くその くそこ くそれ くそっち くそちら くそん くそろ くそち クソン 早くそ 遅くそ 近くそ 多くそ ' +
    'バカンス バカラ バカ売れ ばかり ばかす ばかし アホウドリ アホ毛 アホロートル あほうどり 雑魚寝 ザコ寝 ザコシ ボケット ボケ防止 時差ボケ ぼけっと ピンボケ キモノ キモチ キモリ きもち きもの きもん きもい時 きもだめし ウザク ブスッ ぶすっ ぶすぶす デブリ ハゲワシ ハゲタカ ハゲマ はげし はげま はげみ はげむ はげん はげたか ' +
    'うんちく うんこれ うんこっち うんこんど がまんこ まんこえ パチンコ カチンコ ちんこん ちんちん電車 おちんぎん ちんぽう ぷれいぷ プレイプ どれいぷ エッチング エロイカ エロス エロンガ えろん えろす 背中出し 田中出し 途中出し 山中出し 街中出し フェラーリ フェラガモ フェラーラ しこしこ麺 シコふ ビッチリ ビッチョリ びっちり びっちょり ' +
    'がいじん ガイジン わがいじ かいがいじ ないがいじ めくらない めくらな めくらず かたわら かたわれ びっこう アスペクト あすぺくと チョンマゲ ちょんまげ ホモサピエンス ホモ属 ホモジナイズ ほもの おかまい お構い レズリー レズビアン レズン 4ねん シャブシャブ てめえら達 げりべんと 精子細胞 朝鮮人参 高麗人参 大麻神社 四大麻 変態機動 どうていし どうていこう どうていねい 児童貞 新陰部 発射精度 射精度 顔射撃 無能力 低能力 非人道 土人形 処女作 処女航海 処女飛行 とんまで まんげつ まんげき まんげん ちんげん ちんげつ ちびっこ 行きちがい いきちがい すきちがい うんちが めくられ めくらま めくらん ポルノグラフィ チョンボ チョンチョン うちくび 編隊変態'
).split(' ');
const NG_PATH = 'rooms/_global/ghosts/ng',
    NG_CACHE_KEY = 'breakline_ng_v1',
    NG_MAX = 300,
    NG_LEN = 30;
const ngw = {
    cfg: { a: [], x: [], off: 0 },
    rules: null,
    ok: null,
    ref: null,
    t: null,
    lastRead: 0,
    msg: '',
    open: '',
    test: '',
};
const NG_LEAD =
    /(?:^|[^\p{L}\p{N}ー]|お前|おまえ|おめえ|てめえ|テメエ|こいつ|あいつ|そいつ|この|ほんと|本当|まじ|マジ|ガチ|がち|くそ|クソ|は|が|も|w)$/u;
// 1文字ずつ、比べる用の形(k=カタカナのまま f=ひらがなへ)と元の位置を作る
function ngFold(s) {
    const k = [],
        f = [],
        at = [],
        cs = Array.from(String(s));
    let p = 0;
    for (let i = 0; i < cs.length; i++) {
        const st = p;
        let c = cs[i];
        p += c.length;
        while (i + 1 < cs.length && /[ﾞﾟ\u3099\u309a]/.test(cs[i + 1])) {
            c += cs[++i] === 'ﾞ' ? '\u3099' : cs[i] === 'ﾟ' ? '\u309a' : cs[i];
            p += cs[i].length;
        }
        for (const q of c.normalize('NFKC').normalize('NFC').toLowerCase()) {
            const h = q >= 'ァ' && q <= 'ヶ' ? String.fromCharCode(q.charCodeAt(0) - 0x60) : q;
            k.push(q);
            f.push(
                'ぁぃぅぇぉ'.includes(h) ? String.fromCharCode(h.charCodeAt(0) + 1) : h === '〇' || h === '◯' ? '○' : h
            );
            at.push([st, p]);
        }
    }
    return { k, f, at };
}
function ngParse(w) {
    const m = '!|='.includes(w[0]) && w.length > 1 ? w[0] : '',
        t = m ? w.slice(1) : w,
        o = ngFold(t);
    return { w, m, key: o.f, raw: o.k, lat: /^[a-z0-9*]+$/.test(o.f.join('')) };
}
function ngWords(s) {
    return s
        .split(' ')
        .filter(Boolean)
        .map((w) => w.replace(/_/g, ' '));
}
const NG_DEFAULT = NG_GROUPS.map(([g, s]) => [g, [...new Set(ngWords(s))]]);
function ngLabel(w) {
    return '!|='.includes(w[0]) && w.length > 1 ? w.slice(1) : w;
}
function ngBuild() {
    const x = new Set(ngw.cfg.x),
        L = [];
    for (const [, ws] of NG_DEFAULT) for (const w of ws) if (!x.has(w)) L.push(ngParse(w));
    for (const w of ngw.cfg.a) {
        const q = ngParse(w);
        q.m = q.lat && q.key.length <= 3 ? '=' : '';
        q.key = ngFold(w).f;
        q.raw = ngFold(w).k;
        L.push(q);
    }
    const by = new Map();
    for (const q of L)
        if (q.key.length) {
            const c = (q.m === '!' ? '!' : '') + (q.m === '!' ? q.raw[0] : q.key[0]);
            if (!by.has(c)) by.set(c, []);
            by.get(c).push(q);
        }
    ngw.rules = by;
    if (!ngw.ok) ngw.ok = NG_OK.map((w) => ngFold(w).f.join(''));
    // 武器の名前(エクソガンの「クソが」、「リボルバーか」の「バーか」対策)。名前の途中から始まる当たりは、全部見のがす
    ngw.wpn = [
        ...new Set(
            Object.values(WEAPON_DISPLAY_NAME)
                .concat('エクソ')
                .map((w) => ngFold(w).f.join(''))
        ),
    ];
}
const NG_GAP = /[\s.,、。・･\-_*/|+~〜'"`^:;!?！？☆★♡♥]/u;
// i から key が当たるか。続けて書いてある / 全部の字の間に区切りがある(う・ん・こ) / 途中を伸ばしている(うーんこ) を見る。当たれば終わりの位置
function ngHit(T, key, i) {
    let p = i,
        gaps = 0,
        n = key.length;
    for (let j = 0; j < n; j++) {
        if (j) {
            let q = p;
            while (q < T.length && T[q] !== key[j] && NG_GAP.test(T[q])) q++;
            if (q > p) {
                gaps++;
                p = q;
            } else if (n >= 3) while (p < T.length && T[p] === 'ー' && key[j] !== 'ー') p++;
        }
        if (T[p] !== key[j]) return -1;
        p++;
    }
    return gaps === 0 || (n >= 2 && gaps === n - 1) ? p : -1;
}
function ngMask(text) {
    const s = String(text || '');
    if (!s || ngw.cfg.off) return s;
    if (!ngw.rules) ngBuild();
    const o = ngFold(s),
        F = o.f,
        K = o.k,
        n = F.length,
        hit = new Uint8Array(n),
        J = F.join(''),
        safe = [];
    let any = false;
    // 1文字が2コードになる字(絵文字など)があると J の位置がずれるので、位置の表で直す
    const pos = [],
        wpn = new Uint8Array(n);
    for (let i = 0; i < n; i++) for (let c = 0; c < F[i].length; c++) pos.push(i);
    for (const w of ngw.ok)
        for (let p = J.indexOf(w); p >= 0; p = J.indexOf(w, p + 1)) safe.push([pos[p], pos[p + w.length - 1] + 1]);
    for (const w of ngw.wpn)
        for (let p = J.indexOf(w); p >= 0; p = J.indexOf(w, p + 1))
            for (let z = pos[p]; z <= pos[p + w.length - 1]; z++) wpn[z] = 1;
    const al = (c) => c !== undefined && /[a-z]/.test(c),
        kt = (c) => c !== undefined && /[ァ-ヶー]/.test(c);
    for (let i = 0; i < n; i++)
        if (!wpn[i])
            for (const q of (ngw.rules.get(F[i]) || []).concat(ngw.rules.get('!' + K[i]) || [])) {
                const e = q.m === '!' ? ngHit(K, q.raw, i) : ngHit(F, q.key, i);
                if (e < 0) continue;
                if (q.m === '=' && (al(F[i - 1]) || al(F[e]))) continue;
                if (q.m === '!' && kt(K[i - 1])) continue;
                if (q.m === '|' && !NG_LEAD.test(K.slice(Math.max(0, i - 4), i).join(''))) continue;
                if (safe.some((z) => z[0] <= i && z[1] >= e)) continue;
                any = true;
                for (let z = i; z < e; z++) hit[z] = 1;
            }
    if (!any) return s;
    let out = '',
        last = -1;
    for (let i = 0; i < n; i++) {
        const a = o.at[i];
        if (a[0] === last) continue;
        last = a[0];
        let h = false;
        for (let z = i; z < n && o.at[z][0] === last; z++) if (hit[z]) h = true;
        out += h ? '*' : s.slice(a[0], a[1]);
    }
    return out;
}
// 名前に使えない言葉が入っているか(自動で付く名前 Player-xxxx は見ない)
function ngNameBad(name) {
    const s = String(name || '');
    return !/^Player-\w{1,4}$/.test(s) && ngMask(s) !== s;
}
function ngApply(v) {
    const L = (a) =>
        Object.values(a && typeof a === 'object' ? a : {})
            .filter((w) => typeof w === 'string' && w)
            .slice(0, 2000);
    ngw.cfg = { a: L(v && v.a).slice(0, NG_MAX), x: L(v && v.x), off: v && v.off ? 1 : 0 };
    ngw.rules = null;
    ngw.got = true;
    try {
        localStorage.setItem(NG_CACHE_KEY, JSON.stringify(ngw.cfg));
    } catch (e) {}
    if (fbAuthUid && !fullyOffline && ngNameBad(localPlayerName)) setTimeout(nameKeep, 500); // 今の名前が新しく禁止になった: 付け直してもらう
}
try {
    const c = JSON.parse(localStorage.getItem(NG_CACHE_KEY) || 'null');
    if (c) ngApply(c);
} catch (e) {}
// 部屋に入った時に読み始める。1分ごとに読み直す(共通の置き場がサーバー1を兼ねる時、そこにいる人は変わったらすぐ)
function ngWatch() {
    if (fullyOffline || (fbDb && fbDb.isBotLocalDb)) return;
    if (fsv.cur === 0) {
        if (ngw.ref) return;
        try {
            ngw.ref = fsvDb(0).ref(NG_PATH);
            ngw.ref.on(
                'value',
                (s) => {
                    ngApply(s.val());
                    if (adminState.open && !isAdminPanelTyping()) renderAdminPanel();
                },
                () => {
                    ngw.ref = null;
                }
            );
        } catch (e) {
            ngw.ref = null;
        }
        return;
    }
    if (ngw.ref) {
        try {
            ngw.ref.off();
        } catch (e) {}
        ngw.ref = null;
    }
    ngRead();
    if (!ngw.t)
        ngw.t = setInterval(() => {
            if (fsv.cur !== 0 && chatRef && !document.hidden) ngRead();
        }, 60000);
}
function ngRead() {
    if (Date.now() - ngw.lastRead < 20000) return;
    ngw.lastRead = Date.now();
    fsvRest(0, NG_PATH)
        .then(ngApply)
        .catch(() => {});
}
// 管理者: 今の中身を読んでから書き換える(2人が同時に足しても、片方が消えない)
function ngEdit(fn, done) {
    if (!adminReal()) return;
    if (fullyOffline || !fbAuthUid) {
        ngw.msg = 'オンラインにつながっていません';
        renderAdminPanel();
        return;
    }
    ngw.msg = '保存しています…';
    fsvAuth(0)
        .then(() =>
            hubDb()
                .ref(NG_PATH)
                .transaction((v) => {
                    const c = {
                        a: Object.values((v && v.a) || {}),
                        x: Object.values((v && v.x) || {}),
                        off: v && v.off ? 1 : 0,
                    };
                    fn(c);
                    return c;
                })
        )
        .then(
            (r) => {
                if (r && r.snapshot) ngApply(r.snapshot.val());
                ngw.msg = done;
                adminLogPush('禁止ワード: ' + done);
            },
            (e) => {
                ngw.msg = /permission/i.test(String(e && (e.code || e.message)))
                    ? 'サーバーに断られました(管理者として認識されていません。管理者のアカウントでログインしてください)'
                    : '保存できませんでした';
                showAdminToast(ngw.msg, '禁止ワード');
            }
        )
        .then(() => {
            if (adminState.open) renderAdminPanel();
        });
}
function ngAdd(str) {
    const ws = [
            ...new Set(
                String(str || '')
                    .split(/[、,，\n]+/)
                    .map((w) => sanitizeChatText(w).slice(0, NG_LEN))
                    .filter(Boolean)
            ),
        ],
        key = (w) => ngFold(w).f.join('');
    const bad = ws.filter((w) => /^[ぁ-んァ-ヶa-z0-9ー\s]$/i.test(w) || !ngFold(w).f.some((c) => !NG_GAP.test(c))),
        ok = ws.filter((w) => !bad.includes(w));
    if (!ok.length) {
        ngw.msg = ws.length
            ? 'ひらがな・カタカナ・英数字の1文字や、記号だけの言葉は登録できません(ふつうの会話まで隠れてしまうため)'
            : '';
        return;
    }
    const all = new Map();
    for (const [, l] of NG_DEFAULT) for (const w of l) if (!'!|='.includes(w[0])) all.set(key(w), w);
    let full = false;
    ngEdit(
        (c) => {
            full = false;
            for (const w of ok) {
                const d = all.get(key(w));
                if (d) {
                    c.x = c.x.filter((q) => q !== d);
                    continue;
                }
                if (c.a.some((q) => key(q) === key(w))) continue;
                if (c.a.length >= NG_MAX) {
                    full = true;
                    continue;
                }
                c.a.push(w);
            }
        },
        '「' + ok.join('」「').slice(0, 60) + '」を禁止にしました' + (bad.length ? '(1文字の言葉は除きました)' : '')
    );
}
function ngPanelHtml(act, sec) {
    const n = NG_DEFAULT.reduce((q, [, l]) => q + l.length, 0),
        x = new Set(ngw.cfg.x),
        on = !ngw.cfg.off;
    let h = sec('ng', '禁止ワード', on ? '使用中 ' + (n - ngw.cfg.x.length + ngw.cfg.a.length) + '語' : '止めています');
    h +=
        '<div class="ap-hint">チャットに書かれると、その言葉だけが * になります(例: お前うんこ → お前***)。ひらがな・カタカナ、全角・半角の違いは自動で見ます。</div>' +
        '<div class="ap-dm"><input class="admin-input" data-id="" data-send="ng-add" maxlength="200" placeholder="足す言葉(「、」で区切ると一度に何個も)">' +
        act('ng-add', '', '追加', 'blue') +
        '</div>' +
        '<div class="ap-dm"><input class="admin-input" data-id="" data-send="ng-test" maxlength="120" placeholder="ためしに文を入れて、どう見えるか確かめる">' +
        act('ng-test', '', '確認') +
        '</div>' +
        (ngw.test ? '<div class="ap-ng-test">' + adminEsc(ngw.test) + '</div>' : '') +
        (ngw.msg ? '<div class="ap-empty">' + adminEsc(ngw.msg) + '</div>' : '');
    h +=
        '<div class="ap-hint">足した言葉 ' +
        ngw.cfg.a.length +
        '語(押すと消えます)</div><div class="ap-ng">' +
        (ngw.cfg.a
            .map((w) => '<button data-act="ng-del" data-id="' + adminEsc(w) + '">' + adminEsc(w) + ' ×</button>')
            .join('') || '<span class="ap-empty">(まだありません)</span>') +
        '</div>';
    h +=
        '<div class="ap-hint">最初から入っている言葉(種類を押すと一覧。言葉を押すと外す・戻す)</div><div class="ap-acts">' +
        NG_DEFAULT.map(([g, l]) =>
            act('ng-open', g, g + ' ' + l.filter((w) => !x.has(w)).length, ngw.open === g ? 'on' : '')
        ).join('') +
        '</div>';
    const cur = NG_DEFAULT.find(([g]) => g === ngw.open);
    if (cur)
        h +=
            '<div class="ap-ng">' +
            cur[1]
                .map(
                    (w) =>
                        '<button class="' +
                        (x.has(w) ? 'off' : '') +
                        '" data-act="ng-tog" data-id="' +
                        adminEsc(w) +
                        '">' +
                        adminEsc(ngLabel(w)) +
                        '</button>'
                )
                .join('') +
            '</div>';
    return h + act('ng-off', '', on ? '禁止ワードを全部止める' : '禁止ワードを使う', 'wide' + (on ? ' red' : ' blue'));
}
function ngPanelAction(a, id) {
    const inp = document.querySelector('#admin-panel .admin-input[data-send="' + a + '"]');
    if (a === 'ng-open') ngw.open = ngw.open === id ? '' : id;
    else if (a === 'ng-test') {
        ngw.test = inp && inp.value.trim() ? '→ ' + ngMask(sanitizeChatText(inp.value)) : '';
        if (inp) {
            inp.value = '';
            inp.blur();
        }
    } else if (a === 'ng-add') {
        ngAdd(inp ? inp.value : '');
        if (inp) {
            inp.value = '';
            inp.blur();
        }
    } else if (a === 'ng-del')
        ngEdit(
            (c) => {
                c.a = c.a.filter((w) => w !== id);
            },
            '「' + id + '」を消しました'
        );
    else if (a === 'ng-tog') {
        const off = !ngw.cfg.x.includes(id);
        ngEdit(
            (c) => {
                c.x = c.x.filter((w) => w !== id);
                if (off) c.x.push(id);
            },
            '「' + ngLabel(id) + '」を' + (off ? '外しました' : '戻しました')
        );
    } else if (a === 'ng-off') {
        const off = ngw.cfg.off ? 0 : 1;
        ngEdit(
            (c) => {
                c.off = off;
            },
            off ? '全部止めました' : '使い始めました'
        );
    }
}

const CHAT_COOLDOWN_MS = 1500; // ルール側は1.2s
let chatLastSentAt = 0,
    chatLastText = '',
    chatRoomIdNow = null;
function sendChatMessage(quick) {
    const text = sanitizeChatText(quick || chatInputEl.value).slice(0, 120); // quick: 定型文(入力中の文字は残す)
    if (!text) {
        chatInputEl.value = '';
        return;
    }
    // 送れなかった時は入力欄の文字を残す
    if (!chatRef) {
        appendChatLine('', 'オンラインに繋がっていないため送信できません', 'system');
        return;
    }
    const now = Date.now();
    if (now - chatLastSentAt < CHAT_COOLDOWN_MS) {
        appendChatLine('', '連続では送れません。少し待ってからもう一度', 'system');
        return;
    }
    if (text === chatLastText && now - chatLastSentAt < 10000) {
        appendChatLine('', '同じ内容は続けて送れません', 'system');
        return;
    }
    if (!quick) {
        chatInputEl.value = '';
        if (sayUi.cnt) sayUi.cnt.textContent = '';
    }
    chatLastSentAt = now;
    chatLastText = text;
    const node = chatRef.push();
    const msg = {
        n: String(localPlayerName || '名無し').slice(0, PLAYER_NAME_MAX_LENGTH),
        m: ngMask(text),
        ts: now,
        f: localPlayerId,
    };
    msg.k = nameKeyOf(msg.n); // ルール側で「この名前を今使っている本人か」を names/<k> と照らす
    if (fbDb && fbDb.isBotLocalDb) {
        node.set(msg);
    } else {
        msg.u = fbAuthUid;
        const roomId = chatRoomIdNow;
        const write = () => {
            const upd = {};
            upd['rooms/' + roomId + '/chat/' + node.key] = msg;
            upd['rl/chat/' + fbAuthUid] = firebase.database.ServerValue.TIMESTAMP;
            return fbDatabase().ref().update(upd);
        };
        const here = () => chatRef && chatRoomIdNow === roomId,
            wait = (ms) => new Promise((res) => setTimeout(res, ms));
        const giveUp = (why) => {
            appendChatLine('', '送信できませんでした(' + why + ')', 'system');
            if (!quick && !chatInputEl.value) chatInputEl.value = text;
            chatLastText = '';
        };
        // 断られる理由はほとんどが「名前の登録」か「在室情報」が消えていること。両方を直してから、2回まで送り直す
        const repair = (n) => {
            const t0 = Date.now();
            publishPresenceMeta();
            return nameKeep().then((r) => {
                if (r === 'taken')
                    return giveUp(
                        acc.aid
                            ? 'あなたの名前が前の接続で使われたままです。最大3分で直ります'
                            : '名前「' + localPlayerName + '」が別の接続で使われています'
                    );
                return wait(Math.max(0, 1400 - (Date.now() - t0))).then(() => {
                    if (!here()) return giveUp('部屋を移動しました');
                    msg.n = String(localPlayerName || '名無し').slice(0, PLAYER_NAME_MAX_LENGTH);
                    msg.k = nameKeyOf(msg.n);
                    msg.u = fbAuthUid;
                    return write().catch(() =>
                        n < 2
                            ? repair(n + 1)
                            : fbDatabase()
                                  .ref('bans/' + fbAuthUid)
                                  .once('value')
                                  .then(
                                      (b) => +b.val() || 0,
                                      () => 0
                                  )
                                  .then((b) => {
                                      const left = Math.ceil((b - Date.now() - nameServerOffset) / 1000);
                                      giveUp(
                                          left > 0
                                              ? 'キックされているため、あと' + left + '秒は送れません'
                                              : r === 'ok'
                                                ? 'サーバーに断られました。少し待ってからもう一度'
                                                : '名前の確認ができませんでした。少し待ってからもう一度'
                                      );
                                  })
                    );
                });
            });
        };
        write().catch(() => repair(1));
    }
    setTimeout(() => {
        try {
            node.remove().catch(() => {});
        } catch (e) {}
    }, CHAT_MESSAGE_TTL_MS);
}

function subscribeRoomChat(roomId) {
    unsubscribeRoomChat();
    if (!fbDb || !roomId) return;
    chatRef = fbDb.ref('rooms/' + roomId + '/chat');
    chatRoomIdNow = roomId;
    ngWatch();
    chtWatch();
    wvWatch();
    chatJoinTime = Date.now();
    chatLogEl.innerHTML = '';
    sayUi.last = null;
    const shownKeys = new Set(),
        ref = chatRef;
    let live = false; // 入った時にまとめて届く昔の発言は、頭の上に出さない
    const goLive = () => {
        live = true;
    };
    setTimeout(goLive, 6000);
    chatPanelEl.classList.add('shown');
    setChatCollapsed(chatCollapsed);
    chatRef.limitToLast(30).on('child_added', (snap) => {
        const v = snap.val();
        if (!v || typeof v.m !== 'string') return;
        // 最新30件の窓から誰かの発言が消えると、窓の外にあった古い発言がchild_addedでもう一回届く。
        // 送った人が3分以内に抜けると発言が消されずに残るので、昔の発言が「今の発言」として何度も出てしまっていた
        if (shownKeys.has(snap.key)) return;
        if (!v.ts || v.ts < Math.max(chatJoinTime, Date.now()) - CHAT_MESSAGE_TTL_MS) return;
        shownKeys.add(snap.key);
        const nm = ngMask(String(v.n || '名無し').slice(0, 20)),
            tx = ngMask(v.m),
            r = appendChatLine(nm, tx, v.f === localPlayerId ? 'me' : null, v.ts);
        if (live && ref === chatRef) sayLive(v.f, nm, tx, r.hit);
    });
    try {
        const p = ref.limitToLast(30).once('value', goLive);
        if (p && p.catch) p.catch(() => {});
    } catch (e) {
        goLive();
    }
}
function unsubscribeRoomChat() {
    if (chatRef) {
        chatRef.off();
        chatRef = null;
    }
    chatPanelEl.classList.remove('shown');
}

chatToggleEl.addEventListener('click', (e) => {
    e.stopPropagation();
    setChatCollapsed(!chatCollapsed);
});
chatHeaderEl.addEventListener('click', () => setChatCollapsed(!chatCollapsed));
chatSendEl.addEventListener('click', (e) => {
    e.preventDefault();
    sendChatMessage();
    chatInputEl.focus();
});

for (const ev of ['mousedown', 'touchstart', 'pointerdown']) {
    chatPanelEl.addEventListener(
        ev,
        (e) => {
            e.stopPropagation();
        },
        { passive: true }
    );
}
chatInputEl.addEventListener('focus', () => {
    blExitLock();
    for (const k in keys) keys[k] = false;
    state.moveForward = 0;
    state.moveRight = 0;
});
chatInputEl.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
        // 日本語入力の変換確定のEnterでは送らない
        if (e.isComposing || e.keyCode === 229) return;
        e.preventDefault();
        sendChatMessage();
        chatInputEl.blur();
    } else if (e.key === 'Escape') {
        e.preventDefault();
        chatInputEl.value = '';
        chatInputEl.blur();
    }
});
chatInputEl.addEventListener('keyup', (e) => e.stopPropagation());

window.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.repeat) return;
    if (isChatTyping() || isLoadoutScreenOpen()) return;
    if (!chatPanelEl.classList.contains('shown')) return;
    e.preventDefault();
    if (chatCollapsed) setChatCollapsed(false);
    chatInputEl.focus();
});
sayInit();
setChatCollapsed(chatCollapsed);
