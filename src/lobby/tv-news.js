// ===== 休憩室のテレビのニュース(接頭辞 nws*) =====
//   だれも試合をしていない間に流す。1本 NWS.sec 秒。どれを出すかはサーバーの時計だけで決まるので、全員が同じ番組を見る
//   4本に1本は「今の情勢」(NWS_LIVE。材料が無ければ null を返して次の種類へ)、残りは意味のないニュース(NWS_ODD)
//   画面は3枚重ね: 映像(試合中継) / 絵(ニュースと試合の文字) / 下を流れる天気の帯。絵は切り替わる時だけ描く
//   天気は、47都道府県の県庁所在地の本当の今の天気(Open-Meteo。鍵は要らない)。テレビを見ている間だけ、30分に1回読む
const NWS = { sec: 12, wx: 1024, h: 576, band: 74, cell: 256, wxMs: 1800000, key: 'breakline_wx_v1' };
const nws = {
    slot: -1,
    item: null,
    t: 0,
    anim: 9,
    prev: null,
    imgs: {},
    ev: {},
    known: {},
    wx: null,
    wxAt: 0,
    wxTry: 0,
    set: 0,
    x: 0,
    tick: null,
    tex: null,
    txt: '',
    now: 0,
};
// [見出し, 本文, 絵, 背景のマップの番号, 飾り(t=規制線 g=グラフ w=武器の写真)]
const NWS_ODD = [
    [
        '屋上の自販機、無言で3年',
        '最も無口な社員に、3年連続で屋上の自販機が選ばれました。受賞の感想は「ガタン」でした。',
        '🥤',
        6,
        '',
    ],
    [
        '弾は当たると痛いと判明',
        '専門家が10年かけて調べた結果です。来年からは、当たらない場合についても調べるとしています。',
        '🔬',
        0,
        'g',
    ],
    [
        '気球の運転手、降り方を忘れる',
        '離陸から4日が過ぎました。本人は「景色が良いので急いでいない」と話しています。',
        '🎈',
        5,
        '',
    ],
    ['床、また踏まれる', '広間の床が、今日だけで8千回踏まれました。床は取材に対し、何も答えていません。', '👟', 0, 't'],
    [
        'グレネード、投げた人に戻る',
        '「帰巣本能がある」とする説が出ています。投げる時は、別れのあいさつを済ませてください。',
        '💣',
        1,
        't',
    ],
    [
        'うどん、伸びすぎて2階へ',
        '食堂のうどんが階段を上っているのが見つかりました。つゆは現在も1階に残っています。',
        '🍜',
        4,
        't',
    ],
    [
        '空、今日も上にあった',
        '観測班によると、空は昨日とほぼ同じ場所にありました。明日も上にある見込みです。',
        '☁️',
        5,
        '',
    ],
    [
        '盾、盾に守られたいと語る',
        '長年守る側にいた盾が、初めて弱音を口にしました。後任の盾は見つかっていません。',
        '🛡️',
        2,
        '',
    ],
    [
        'ドラム缶協会、丸さを再確認',
        '定例の会議で、全員一致で「丸い」と決まりました。次回は「重い」について話し合います。',
        '🛢️',
        3,
        'g',
    ],
    [
        '迷子のリロード、保護される',
        '「途中でやめられて行き場がなくなった」と話しています。心当たりのある方はお知らせください。',
        '🔄',
        7,
        '',
    ],
    ['スナイパー、砂だと思われる', '砂浜で3時間伏せていた選手が、砂の城の一部として表彰されました。', '🏖️', 8, ''],
    [
        '木箱の中身は木箱でした',
        '倉庫の木箱を開けたところ、中から木箱が出てきました。現在、14個目を開けています。',
        '📦',
        3,
        't',
    ],
    ['ジャンプ、着地を拒否', '跳んだ選手が「まだ早い」と主張しています。重力との話し合いは平行線です。', '🦘', 8, ''],
    ['鎌、草を刈って怒られる', '花壇の草をきれいに刈ったところ、花だったことが分かりました。', '🌷', 1, ''],
    [
        '消火器、火に会いたがる',
        '「一度も会ったことがない」と寂しそうに話しました。係の人は会わせない方針です。',
        '🧯',
        4,
        '',
    ],
    [
        'ナイフとフォーク、和解',
        '長く続いた対立が終わりました。スプーンは「最初から争っていない」と話しています。',
        '🍴',
        4,
        '',
    ],
    [
        '壁、最後まで壁を貫く',
        '30発を受けてもなお、壁であり続けました。関係者は「まさに壁」と称えています。',
        '🧱',
        2,
        '',
    ],
    [
        '影、本人より先に帰宅',
        '定時になると影だけが帰ってしまう問題が起きています。残業代は影には出ません。',
        '👤',
        7,
        't',
    ],
    [
        'バックルーム、また広がる',
        '昨日より2部屋増えていました。増えた部屋にも、特に何もありませんでした。',
        '🚪',
        7,
        't',
    ],
    [
        '時計、時間を気にし始める',
        '休憩室の時計が、しきりに自分を見ています。会議に遅れているとみられます。',
        '🕰️',
        0,
        '',
    ],
    [
        'ポッド、座り心地を否定',
        '「立って乗る物です」と、公式に発表しました。座っていた3人は立ち上がりました。',
        '🛸',
        0,
        '',
    ],
    [
        '予備弾、出番なく引退へ',
        '一度も使われないまま現役を終えます。送別会には、同期の30発が集まりました。',
        '🎖️',
        5,
        'g',
    ],
    [
        '缶コーヒー、温かい人と判明',
        '「見た目は缶だが、中身は温かい」と近所で評判です。夏には冷たくなるとの声もあります。',
        '☕',
        6,
        '',
    ],
    ['カモメ、電車で移動', '「飛ぶと疲れる」と話しています。運賃は払っていませんでした。', '🕊️', 4, ''],
    [
        'ブーメラン、反抗期に入る',
        '投げても戻ってこない日が続いています。夕飯の時間には戻るとのことです。',
        '🪃',
        1,
        't',
    ],
    [
        '足音、足より先に到着',
        '静かに歩く選手の足音だけが、2秒早く届きました。音の側に、焦りがあったとみられます。',
        '🦶',
        0,
        'g',
    ],
    [
        'エレベーター、階段に憧れる',
        '「一段ずつ進む生き方もいい」と語りました。階段は「たまには動きたい」と話しています。',
        '🛗',
        2,
        '',
    ],
    ['水、濡れている疑い', 'スプラッシュの水を調べたところ、かなり濡れていることが分かりました。', '💧', 8, 'g'],
    [
        '人類の9割、残りが1割',
        '最新の調査で明らかになりました。残りの1割については、9割が知らないと答えています。',
        '📊',
        5,
        'g',
    ],
    [
        '橋、渡られることに慣れる',
        '「最初は驚いたが、今は何も感じない」と語りました。下をくぐられるのは今も苦手です。',
        '🌉',
        6,
        '',
    ],
    [
        'フラッシュ、まぶしさで表彰',
        '授賞式では、だれも本人を見ることができませんでした。写真はすべて真っ白です。',
        '📸',
        0,
        '',
    ],
    [
        '拳、グーをやめてパーへ',
        '「開いてみたら楽になった」と話しています。チョキへの転向は考えていません。',
        '✊',
        1,
        '',
    ],
    [
        'カラーコーン、昇進する',
        '10年間立ち続けた功績が認められました。新しい役職は「大きいカラーコーン」です。',
        '🚧',
        2,
        't',
    ],
    ['のり弁、のりに乗る', '売れ行きが好調です。ご飯は「のっているのは、のりの方です」と訂正しました。', '🍱', 4, 'g'],
    [
        '霧、前が見えず引き返す',
        'フォレストに向かった霧が、霧のため引き返しました。再開のめどは立っていません。',
        '🌫️',
        1,
        '',
    ],
    [
        '電車、線路の上で発見',
        '「いつもここにいる」と駅員は話しています。明日も同じ場所で見つかる見込みです。',
        '🚃',
        4,
        't',
    ],
    [
        'チェーンソー、静かに話す',
        '普段の声が大きいことを気にしていました。静かに話すと、だれも内容を聞き取れません。',
        '🪚',
        1,
        '',
    ],
    ['ネコ、試合に勝手に参加', '結果は無敗でした。だれも撃てなかったことが勝因とみられています。', '🐈', 5, ''],
    [
        '貨物、荷物を自称',
        '「貨物と荷物の違いを説明してほしい」と訴えています。港は返事を見合わせています。',
        '🚢',
        3,
        '',
    ],
    [
        'メディキット、自分は治せず',
        '角がへこんだまま働いています。同僚の包帯は「巻けばいいのに」と話しました。',
        '🩹',
        0,
        '',
    ],
    [
        'レティクル、中心を見失う',
        '「自分がどこを向いているのか分からない」と休暇を取りました。代わりに点が出勤しています。',
        '🎯',
        5,
        '',
    ],
    [
        'クレーン、高い所が苦手',
        '働き始めて12年目の告白です。下を見ないようにしていたため、だれも気付きませんでした。',
        '🏗️',
        2,
        't',
    ],
    [
        'バナナ、皮だけで就職',
        '転ばせる仕事に就きました。中身は「自分は食べ物でいたい」と、別の道を選びました。',
        '🍌',
        6,
        '',
    ],
    ['明日の昨日は今日と発表', '暦の専門家が会見で明らかにしました。明日も同じ発表をする予定です。', '📅', 0, 'g'],
    ['雪だるま、夏の予定を聞かれる', '少し黙った後、「水辺で過ごすと思います」と答えました。', '⛄', 1, ''],
    [
        '椅子、座られ疲れで休職',
        '赤い椅子が休みに入りました。医師は、背もたれを使わない生活をすすめています。',
        '🪑',
        0,
        '',
    ],
    ['ロケット、忘れ物で戻る', '発射された直後に戻ってきました。忘れたのは、行き先を書いた紙でした。', '🚀', 5, 't'],
    ['煙、壁に当たって謝る', '「見えていなかった」と話しています。壁は「お互いさまです」と答えました。', '💨', 3, ''],
    [
        'カメ、試合に遅刻して優勝',
        '着いた時には、全員が帰っていました。大会側は「ゆっくりは強い」とコメントしました。',
        '🐢',
        8,
        'g',
    ],
    ['双子のドア、どちらが先か', '開いた順番をめぐる争いが続いています。蝶番は中立の立場です。', '🚪', 2, ''],
    ['ペンギン、寒さを訴える', '「みんな平気だと思っている」と話しました。取材班は上着を貸しました。', '🐧', 8, ''],
    [
        '信号、赤が好きと告白',
        '青と黄色は「うすうす気付いていた」と話しています。交通への影響はありません。',
        '🚦',
        6,
        '',
    ],
    ['階段、上りと下りが同じ物', '長年の調査で確かめられました。段の数も一致しています。', '🪜', 2, 'g'],
    [
        'タコ、8丁の銃を申請',
        '「手が余っている」と理由を述べました。審査の担当者は、予備弾の数を計算しています。',
        '🐙',
        8,
        '',
    ],
    ['ゴミ箱、ゴミではないと主張', '「箱の方です」と話しています。分別の案内を直すことになりました。', '🗑️', 4, ''],
    ['風、行き先を言わず出発', '東から来た風が、そのまま西へ向かいました。書き置きは飛ばされていました。', '🍃', 5, ''],
    ['おにぎり、三角関係を否定', '「形の話です」と強く訴えました。具の梅干しは取材を断っています。', '🍙', 4, ''],
    ['鏡、右と左で意見が割れる', '「右手を上げた」「いや左手だ」と、朝から言い争っています。', '🪞', 7, ''],
    [
        'UFO、駐車場で切符を切られる',
        '枠からはみ出していました。運転手は「枠の意味が分からない」と話しています。',
        '🛸',
        3,
        't',
    ],
    [
        'このニュース、特に意味なし',
        '放送局が発表しました。視聴者からは「知っていた」との声が多く届いています。',
        '📺',
        0,
        'g',
    ],
];
function nwsTime() {
    return Date.now() + (nameServerOffset || 0);
}
function nwsPeople() {
    // ロビーで見えている人(姿を消した管理者は数えない)
    const L = [];
    for (const id in remotePlayers) {
        const e = remotePlayers[id],
            m = remoteMeta[id];
        if (e && m && m.name && e.remoteGameMode === 'lobby' && !e.adminInvis && !e.tvData && e.mesh.position.y > -6)
            L.push(id);
    }
    return L.sort();
}
function nwsFace(id) {
    if (id === localPlayerId)
        return {
            color: (player.userData && player.userData.bodyColorHex) || 0xf0f0f0,
            badge: localBadgeOn(),
            sk: localSkinPack(),
            name: shownName(),
        };
    const e = remotePlayers[id],
        m = remoteMeta[id] || {};
    return {
        color: (e && e.mesh.userData.bodyColorHex) || 0xf0f0f0,
        badge: metaBadge(m),
        sk: m.sk | 0,
        name: m.name || (e && e.name) || 'Player',
    };
}
function nwsSkinName(sk) {
    const s = skinUnpack(sk),
        L = [];
    for (const k of ['head', 'torso', 'shoes']) if (s[k]) L.push(SKINS[k][s[k]].name);
    return L.join('・');
}
// 在室の情報が届くたびに、ニュースになる出来事を拾う(今いるサーバーのロビーだけ)
function nwsPresence(val) {
    if (gameMode !== 'lobby' || duel.active) {
        nws.known = {};
        return;
    }
    const first = !Object.keys(nws.known).length,
        seen = {};
    for (const id in val) {
        const m = remoteMeta[id];
        if (id === localPlayerId || !m || !m.name || (remotePlayers[id] && remotePlayers[id].adminInvis)) continue;
        const o = nws.known[id];
        seen[id] = { sk: m.sk | 0 };
        if (!o) {
            if (!first) nws.ev.join = { id, name: m.name, at: Date.now() };
        } else if (o.sk !== seen[id].sk && seen[id].sk)
            nws.ev.skin = { id, name: m.name, sk: seen[id].sk, at: Date.now() };
    }
    seen[localPlayerId] = { sk: 0 };
    nws.known = seen;
}
function nwsWxBest(sign) {
    let b = null;
    for (const c of nws.wx || []) if (!b || (c.t - b.t) * sign > 0) b = c;
    return b;
}
const _nwsS = new THREE.Vector3(),
    _nwsM = new THREE.Vector3();
// 今の情勢 20種類。{ h 見出し, b 本文, ic 絵 / face 人の写真 / wp 武器の写真, bg }
const NWS_LIVE = [
    () => {
        const e = nws.ev.skin;
        if (!e || Date.now() - e.at > 900000) return null;
        const f = nwsFace(e.id);
        f.sk = e.sk;
        f.name = e.name;
        return {
            h: '着替えを確認',
            b:
                e.name +
                'さんが、' +
                nwsSkinName(e.sk) +
                'に着替えました。スキンショップの鏡は「似合っている」と話しています。',
            face: f,
            bg: 0,
        };
    },
    () => {
        const L = nwsPeople().filter((id) => remoteMeta[id].sk);
        if (!L.length) return null;
        const id = L[(nws.slot >> 2) % L.length],
            f = nwsFace(id);
        return {
            h: '本日の服装',
            b: f.name + 'さんは、' + nwsSkinName(f.sk) + 'で登場しました。街ではまねをする人が増える見込みです。',
            face: f,
            bg: 6,
        };
    },
    () => {
        const e = nws.ev.join;
        if (!e || Date.now() - e.at > 600000 || !remoteMeta[e.id]) return null;
        return {
            h: 'ロビーに新しい顔',
            b: e.name + 'さんがロビーに到着しました。対戦相手を探しているかもしれません。',
            face: nwsFace(e.id),
            bg: 0,
        };
    },
    () => {
        const n = nwsPeople().length + 1;
        return {
            h: 'ロビーの人口は' + n + '人',
            b:
                n === 1
                    ? '今ロビーにいるのは、この放送を見ているあなただけです。放送は続けます。'
                    : 'ただいまロビーに' + n + '人がいます。専門家は「対戦ができる人数」と分析しています。',
            ic: '👥',
            dc: 'g',
            bg: 4,
        };
    },
    () => {
        const r = nws.ev.match;
        if (!r || Date.now() - r.at > 1800000) return null;
        return {
            h: '試合結果 ' + r.score,
            b: r.map + 'で行われた試合は、' + r.win + 'の勝利で終わりました。',
            face: r.face,
            ic: '🏆',
            bg: r.bg,
        };
    },
    () => {
        const g = pdiGroups()[0];
        if (!g) return null;
        const f = nwsFace(g.ids[0]);
        return {
            h: '対戦相手を募集中',
            b: f.name + 'さんが' + g.mode + 'のポッドで待っています。広間の奥の通路へお急ぎください。',
            face: f,
            bg: 0,
        };
    },
    () => {
        const n = {};
        for (const id of nwsPeople()) {
            const w = decodeWeaponKey(+String(remoteMeta[id].lo || '').split('.')[0]);
            if (w && !isCheatWeapon(w)) n[w] = (n[w] || 0) + 1;
        }
        const w = currentLoadout.primary;
        if (w && !isCheatWeapon(w)) n[w] = (n[w] || 0) + 1;
        const k = Object.keys(n).sort((a, b) => n[b] - n[a] || (a < b ? -1 : 1))[0];
        if (!k) return null;
        return {
            h: '人気のプライマリ',
            b:
                '今ロビーでいちばん選ばれているのは、' +
                (WEAPON_DISPLAY_NAME[k] || k) +
                'です。' +
                n[k] +
                '人が装備しています。',
            wp: k,
            bg: 3,
        };
    },
    () => {
        skyReal(nwsTime() / 1000, _nwsS, _nwsM);
        const up = _nwsS.y > 0,
            mo = _nwsM.y > 0;
        return {
            h: up ? '東京の空に太陽' : '東京は日没後',
            b: up
                ? '東京では太陽が出ています。高さは約' +
                  Math.round(Math.asin(_nwsS.y) * 57.3) +
                  '度です。屋上から直接見ないでください。'
                : mo
                  ? '太陽は沈み、月が出ています。屋上から見えるかもしれません。'
                  : '太陽も月も出ていません。屋上のたき火をご利用ください。',
            ic: up ? '☀️' : mo ? '🌙' : '🌌',
            bg: 5,
        };
    },
    () => {
        const c = nwsWxBest(1);
        return (
            c && {
                h: '全国でいちばん暖かい街',
                b:
                    '県庁所在地で今いちばん気温が高いのは' +
                    c.n +
                    'の' +
                    c.t.toFixed(1) +
                    '度です。上着の必要性について議論が続いています。',
                ic: '🌡️',
                dc: 'g',
                bg: 8,
            }
        );
    },
    () => {
        const c = nwsWxBest(-1);
        return (
            c && {
                h: '全国でいちばん寒い街',
                b:
                    '県庁所在地で今いちばん気温が低いのは' +
                    c.n +
                    'の' +
                    c.t.toFixed(1) +
                    '度です。温かい飲み物は自販機にあります。',
                ic: '🥶',
                dc: 'g',
                bg: 1,
            }
        );
    },
    () => {
        const c = (nws.wx || []).find((q) => q.n === '東京');
        return (
            c && {
                h: '東京は' + nwsWxText(c.c),
                b: '東京の気温は' + c.t.toFixed(1) + '度です。なお、ロビーの中には天気がありません。',
                ic: nwsWxIcon(c.c, c.d),
                bg: 4,
            }
        );
    },
    () =>
        wv.on
            ? {
                  h: '武器投票、受付中',
                  b: '次に入る武器を決める投票が開かれています。広間の掲示板から、1人1票を入れられます。',
                  ic: '🗳️',
                  bg: 0,
              }
            : null,
    () =>
        chtEv.on
            ? {
                  h: 'チートランブル開催中',
                  b: '期間限定のモードが開かれています。やりすぎな武器を、だれでも使えます。',
                  ic: '⚡',
                  dc: 't',
                  bg: 2,
              }
            : null,
    () => {
        const n = Object.keys(remoteMeta).filter((id) => remoteMeta[id].qm).length;
        return n
            ? {
                  h: 'マッチング待ち' + n + '人',
                  b: 'ただいま' + n + '人が対戦相手を待っています。「プレイ」から同じモードを選ぶと始まります。',
                  ic: '⏳',
                  bg: 6,
              }
            : null;
    },
    () => ({
        h: '重機関銃、正式配備',
        b: 'ヘビーマシンガンが正式な武器になりました。撃ち続けるほど当たります。プライマリから選べます。',
        wp: 'hmg',
        bg: 3,
    }),
    () => {
        const L = nwsPeople()
            .concat(localPlayerId)
            .filter((id) => {
                const p = id === localPlayerId ? player.position : remotePlayers[id].mesh.position;
                return Math.abs(p.y) < 2 && p.x < BREAK.xIn && p.z > BREAK.zMin && p.z < BREAK.zMax;
            });
        if (!L.length) return null;
        const f = nwsFace(L[(nws.slot >> 2) % L.length]);
        return {
            h: 'テレビの前で発見',
            b: f.name + 'さんが、休憩室でこの放送を見ているのが見つかりました。手を振ってみてください。',
            face: f,
            bg: 7,
        };
    },
    () => {
        const L = nwsPeople().filter((id) => {
            const p = remotePlayers[id].mesh.position;
            return p.x > 15 && p.y > 8.6;
        });
        if (!L.length) return null;
        const f = nwsFace(L[(nws.slot >> 2) % L.length]);
        return {
            h: '屋上に人影',
            b: f.name + 'さんが屋上で目撃されました。景色を見ているとみられます。',
            face: f,
            bg: 6,
        };
    },
    () => {
        const L = nwsPeople().filter((id) => {
            const s = remotePlayers[id].localState;
            return s && s.sitting;
        });
        if (!L.length) return null;
        return {
            h: '着席者は' + L.length + '人',
            b: nwsFace(L[0]).name + 'さんなど' + L.length + '人が座っています。椅子の側から苦情は出ていません。',
            ic: '🪑',
            dc: 'g',
            bg: 0,
        };
    },
    () => {
        const d = new Date(nwsTime() + 32400000),
            y = d.getUTCFullYear(),
            n = Math.ceil((Date.UTC(y + 1, 0, 1) - d.getTime()) / 86400000);
        return d.getUTCMonth() === 0 && d.getUTCDate() < 4
            ? {
                  h: 'あけましておめでとう',
                  b: y + '年になりました。今年もBREAK LINE NEWSをよろしくお願いします。',
                  ic: '🎍',
                  bg: 6,
              }
            : {
                  h: '来年まであと' + n + '日',
                  b: y + 1 + '年まで残り' + n + '日です。来年の担当者は、すでに準備を始めています。',
                  ic: '🗓️',
                  dc: 'g',
                  bg: 6,
              };
    },
    () => {
        const d = new Date(nwsTime() + 32400000),
            h = d.getUTCHours();
        return {
            h: '' + h + '時' + ('0' + d.getUTCMinutes()).slice(-2) + '分になりました',
            b:
                h < 5
                    ? '夜ふかし中のみなさん、こんばんは。明日の自分に、よろしくお伝えください。'
                    : h < 11
                      ? 'おはようございます。朝の1試合目は、だれでも手が冷えています。'
                      : h < 17
                        ? 'こんにちは。昼の休憩は、休憩室でどうぞ。'
                        : 'こんばんは。今夜もロビーの明かりはついています。',
            ic: '⏰',
            bg: 5,
        };
    },
];
// ---- 天気 ----
const NWS_CITY =
    '札幌,43.06,141.35|青森,40.82,140.74|盛岡,39.70,141.15|仙台,38.27,140.87|秋田,39.72,140.10|山形,38.24,140.36|福島,37.75,140.47|水戸,36.34,140.45|宇都宮,36.57,139.88|前橋,36.39,139.06|さいたま,35.86,139.65|千葉,35.61,140.12|東京,35.69,139.69|横浜,35.45,139.64|新潟,37.90,139.02|富山,36.70,137.21|金沢,36.59,136.63|福井,36.07,136.22|甲府,35.66,138.57|長野,36.65,138.18|岐阜,35.39,136.72|静岡,34.98,138.38|名古屋,35.18,136.91|津,34.73,136.51|大津,35.00,135.87|京都,35.02,135.76|大阪,34.69,135.52|神戸,34.69,135.18|奈良,34.69,135.83|和歌山,34.23,135.17|鳥取,35.50,134.24|松江,35.47,133.05|岡山,34.66,133.93|広島,34.40,132.46|山口,34.19,131.47|徳島,34.07,134.56|高松,34.34,134.04|松山,33.84,132.77|高知,33.56,133.53|福岡,33.61,130.42|佐賀,33.25,130.30|長崎,32.74,129.87|熊本,32.79,130.74|大分,33.24,131.61|宮崎,31.91,131.42|鹿児島,31.56,130.56|那覇,26.21,127.68'
        .split('|')
        .map((s) => s.split(','));
function nwsWxIcon(c, day) {
    return c < 2
        ? day
            ? '☀️'
            : '🌙'
        : c === 2
          ? day
              ? '⛅'
              : '☁️'
          : c === 3
            ? '☁️'
            : c < 50
              ? '🌫️'
              : c < 70 || (c > 79 && c < 83)
                ? '🌧️'
                : c < 80 || c === 85 || c === 86
                  ? '🌨️'
                  : '⛈️';
}
function nwsWxText(c) {
    return c < 2
        ? '晴れ'
        : c === 2
          ? '晴れ時々くもり'
          : c === 3
            ? 'くもり'
            : c < 50
              ? '霧'
              : c < 70 || (c > 79 && c < 83)
                ? '雨'
                : c < 80 || c === 85 || c === 86
                  ? '雪'
                  : '雷雨';
}
function nwsWxLoad() {
    const now = Date.now();
    if (now < nws.wxTry || (nws.wx && now - nws.wxAt < NWS.wxMs) || fullyOffline) return;
    nws.wxTry = now + 120000; // うまくいかない時は2分あけてやり直す
    if (!nws.wx)
        try {
            const o = JSON.parse(localStorage.getItem(NWS.key) || 'null');
            if (o && now - o.at < NWS.wxMs && o.v.length === NWS_CITY.length) {
                nws.wx = o.v;
                nws.wxAt = o.at;
                nwsBand(true);
                return;
            }
        } catch (e) {}
    fetch(
        'https://api.open-meteo.com/v1/forecast?latitude=' +
            NWS_CITY.map((c) => c[1]).join() +
            '&longitude=' +
            NWS_CITY.map((c) => c[2]).join() +
            '&current=temperature_2m,weather_code,is_day&timezone=Asia%2FTokyo',
        { credentials: 'omit', referrerPolicy: 'no-referrer' }
    )
        .then((r) => {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
        })
        .then((a) => {
            const v = a.map((o, i) => ({
                n: NWS_CITY[i][0],
                t: +o.current.temperature_2m,
                c: o.current.weather_code | 0,
                d: o.current.is_day ? 1 : 0,
            }));
            if (v.length !== NWS_CITY.length || v.some((o) => !isFinite(o.t))) throw new Error('中身が違う');
            nws.wx = v;
            nws.wxAt = Date.now();
            try {
                localStorage.setItem(NWS.key, JSON.stringify({ at: nws.wxAt, v }));
            } catch (e) {}
            nwsBand(true);
        })
        .catch((e) => console.warn('天気を読めませんでした', e));
}
// 流れる帯。16マス分の絵を横へずらすだけ。12マス進んだら、続きの絵に描き替える(端の4マスは前と同じなので、つなぎ目は見えない)
function nwsBand(reset) {
    const T = nws.tick;
    if (!T) return;
    if (reset) {
        nws.set = 0;
        nws.x = 0;
    }
    const x = T.image.getContext('2d'),
        W = 4096,
        H = 64,
        N = NWS_CITY.length + 1;
    x.fillStyle = '#7d7cc4';
    x.fillRect(0, 0, W, H);
    x.fillStyle = '#0d0d1c';
    x.textBaseline = 'middle';
    x.textAlign = 'left';
    for (let i = 0; i < 16; i++) {
        const k = (nws.set + i) % N,
            c = nws.wx && nws.wx[k],
            X = i * NWS.cell;
        if (!nws.wx) {
            if (i % 4 === 0) {
                x.font = 'bold 34px "Hiragino Sans","Noto Sans JP",sans-serif';
                x.fillText('BREAK LINE NEWS   天気は準備中です', X + 20, H / 2 + 2);
            }
            continue;
        }
        if (!c) {
            x.font = 'bold 24px "Hiragino Sans","Noto Sans JP",sans-serif';
            x.fillText('天気: Open-Meteo', X + 14, H / 2 + 2);
            continue;
        }
        x.font = '40px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        x.fillText(nwsWxIcon(c.c, c.d), X + 4, H / 2 + 3);
        x.font = 'bold 32px "Hiragino Sans","Noto Sans JP",sans-serif';
        const w = Math.min(96, x.measureText(c.n).width);
        x.fillText(c.n, X + 58, H / 2 + 2, 96);
        x.font = 'bold 30px Menlo,Consolas,"Courier New",monospace';
        x.fillText(c.t.toFixed(1) + '°C', X + 66 + w, H / 2 + 2, 184 - w);
    }
    T.needsUpdate = true;
}
// ---- 絵 ----
function nwsImg(url) {
    // 別の置き場の絵もあるので、必ず CORS で読む(読めなければ色だけで描く)
    if (!url) return null;
    let o = nws.imgs[url];
    if (!o) {
        o = nws.imgs[url] = { im: new Image(), ok: false };
        if (!/^data:/.test(url)) o.im.crossOrigin = 'anonymous';
        o.im.onload = () => {
            o.ok = o.im.naturalWidth > 0;
            nws.anim = Math.min(nws.anim, 0.95);
        };
        o.im.src = url;
    }
    return o.ok ? o.im : null;
}
const nwsPh = new Map();
function nwsPhoto(f) {
    // 人の写真(スキンも着せる)。撮るのは初めての1回だけ
    const key = [f.color, f.badge ? (f.badge === 2 ? 2 : 1) : 0, f.sk | 0].join('|');
    if (nwsPh.has(key)) return nwsPh.get(key);
    const rig = podPhotoSetup();
    if (!rig) return null;
    let c = null;
    try {
        applySkinToModel(rig.figure, f.sk | 0);
        c = podPhotoRender(f.color, f.badge);
    } finally {
        applySkinToModel(rig.figure, 0);
    }
    if (!c) return null;
    if (nwsPh.size > 40) nwsPh.delete(nwsPh.keys().next().value);
    nwsPh.set(key, c);
    return c;
}
function nwsWrap(x, s, w) {
    const L = [];
    let q = '';
    for (const c of s) {
        if (x.measureText(q + c).width > w && !/[。、」）)ー]/.test(c)) {
            L.push(q);
            q = c;
        } else q += c;
    }
    if (q) L.push(q);
    return L;
}
function nwsText(x, s, X, Y, lw) {
    x.lineJoin = 'round';
    x.lineWidth = lw;
    x.strokeStyle = '#6660b8';
    x.strokeText(s, X, Y);
    x.fillStyle = '#ffffff';
    x.fillText(s, X, Y);
}
function nwsPick(slot) {
    const S = nws,
        n = NWS_ODD.length;
    S.slot = slot;
    if (slot % 4 === 3)
        for (let i = 0; i < NWS_LIVE.length; i++) {
            const k = ((slot >> 2) + i) % NWS_LIVE.length;
            let q = null;
            try {
                q = NWS_LIVE[k]();
            } catch (e) {
                console.warn('ニュースを作れませんでした', k, e);
            }
            if (q) {
                q.k = k;
                return q;
            }
        }
    const o = slot - (slot >> 2),
        q = NWS_ODD[(o * 23 + Math.floor(o / n) * 7) % n];
    return { h: q[0], b: q[1], ic: q[2], bg: q[3], dc: q[4] }; // 23 は 60 と割り切れないので、60本が1回ずつ出る
}
function nwsPaint(x, q, W, H) {
    // 1本分を描く
    const im = nwsImg(getDuelMapThumbnail(DUEL_MAPS[q.bg]));
    {
        const g = x.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#2b6f9e');
        g.addColorStop(1, '#274063');
        x.fillStyle = g;
        x.fillRect(0, 0, W, H);
    }
    if (im) {
        const s = Math.max(W / im.naturalWidth, H / im.naturalHeight) * 1.12,
            w = im.naturalWidth * s,
            h = im.naturalHeight * s;
        x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
        x.fillStyle = 'rgba(28,40,92,0.30)';
        x.fillRect(0, 0, W, H);
    }
    // 左の写真(少しだけ傾ける)
    const P = 292;
    x.save();
    x.translate(52 + P / 2, 78 + P / 2);
    x.rotate(-0.012);
    x.shadowColor = 'rgba(0,0,0,0.5)';
    x.shadowBlur = 16;
    x.fillStyle = '#10131c';
    x.fillRect(-P / 2, -P / 2, P, P);
    x.shadowBlur = 0;
    x.beginPath();
    x.rect(-P / 2, -P / 2, P, P);
    x.clip();
    const hue = (q.h.charCodeAt(0) * 7 + q.h.length * 41) % 360,
        g = x.createRadialGradient(0, -20, 20, 0, 0, P * 0.75);
    g.addColorStop(0, 'hsl(' + hue + ',42%,46%)');
    g.addColorStop(1, 'hsl(' + ((hue + 30) % 360) + ',50%,11%)');
    x.fillStyle = g;
    x.fillRect(-P / 2, -P / 2, P, P);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const ph = q.face && nwsPhoto(q.face),
        wp = q.wp && nwsImg(weaponPhotoIcons[q.wp]);
    if (ph) x.drawImage(ph, 0, 0, 240, 300, -P * 0.47, -P * 0.52, P * 0.94, P * 1.175);
    else if (wp) {
        const s = Math.min((P * 0.92) / wp.naturalWidth, (P * 0.92) / wp.naturalHeight);
        x.drawImage(
            wp,
            (-wp.naturalWidth * s) / 2,
            (-wp.naturalHeight * s) / 2,
            wp.naturalWidth * s,
            wp.naturalHeight * s
        );
    } else {
        const E = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif',
            ic = q.ic || '📰';
        if (q.dc === 'g') {
            x.strokeStyle = 'rgba(255,255,255,0.22)';
            x.lineWidth = 2;
            x.beginPath();
            for (let i = 1; i < 6; i++) {
                x.moveTo(-P / 2, -P / 2 + (P * i) / 6);
                x.lineTo(P / 2, -P / 2 + (P * i) / 6);
            }
            x.stroke();
            x.strokeStyle = '#ff5a5a';
            x.lineWidth = 9;
            x.lineJoin = 'round';
            x.beginPath();
            [0.36, 0.2, 0.27, -0.02, 0.08, -0.34].forEach((v, i) =>
                x[i ? 'lineTo' : 'moveTo'](P * ((i / 5) * 0.92 - 0.46), P * v)
            );
            x.stroke();
        } else {
            x.globalAlpha = 0.22;
            x.font = '64px ' + E;
            for (const [a, b, r] of [
                [-0.36, -0.34, -0.3],
                [0.38, -0.3, 0.3],
                [0.36, 0.36, -0.2],
                [-0.38, 0.34, 0.25],
            ]) {
                x.save();
                x.translate(P * a, P * b);
                x.rotate(r);
                x.fillStyle = '#fff';
                x.fillText(ic, 0, 0);
                x.restore();
            }
            x.globalAlpha = 1;
        }
        x.shadowColor = 'rgba(0,0,0,0.6)';
        x.shadowBlur = 22;
        x.fillStyle = '#fff';
        x.font = '158px ' + E;
        x.fillText(ic, 0, 8);
        x.shadowBlur = 0;
        if (q.dc === 't') {
            x.rotate(0.06);
            x.fillStyle = '#f2b91d';
            x.fillRect(-P, 46, P * 2, 50);
            x.fillStyle = '#17140a';
            x.font = 'bold 32px Impact,"Arial Narrow","Hiragino Sans",sans-serif';
            x.fillText('立入禁止  KEEP OUT  立入禁止', 0, 72);
        }
    }
    x.restore();
    // 右の見出しと本文(斜めの字に紫の縁)
    const F = 'Menlo,Consolas,"Hiragino Sans","Noto Sans JP",monospace',
        X = 384,
        w = W - X - 34;
    let px = 66;
    x.textAlign = 'left';
    x.textBaseline = 'alphabetic';
    x.save();
    x.transform(1, 0, -0.16, 1, 0, 0);
    const sk = (y) => X + y * 0.16; // 日本語の字は斜めの形が無いので、紙ごと傾ける
    do {
        x.font = 'bold ' + px + 'px ' + F;
        px -= 2;
    } while (x.measureText(q.h).width > w && px > 30);
    nwsText(x, q.h, sk(150), 150, 11);
    x.font = 'bold 40px ' + F;
    nwsWrap(x, q.b, w - 8)
        .slice(0, 5)
        .forEach((s, i) => nwsText(x, s, sk(220 + i * 54), 220 + i * 54, 8));
    x.restore();
    x.font = 'bold 24px ' + F;
    x.textAlign = 'right';
    nwsText(x, 'BREAK LINE NEWS', W - 28, 46, 6);
    x.textAlign = 'left';
}
function nwsUpdate(dt) {
    // テレビが見えている間だけ、毎フレーム
    const x = lobbyTv.overlayCtx,
        W = NWS.wx,
        H = NWS.h,
        slot = window.__nwsSlot !== undefined ? window.__nwsSlot : Math.floor(nwsTime() / 1000 / NWS.sec);
    nwsWxLoad();
    if (slot !== nws.slot || !nws.item) {
        nws.prev = nws.item;
        nws.item = nwsPick(slot);
        nws.anim = 0;
    }
    nws.x += dt * 0.42;
    if (nws.x >= 12) {
        nws.x -= 12;
        nws.set = (nws.set + 12) % (NWS_CITY.length + 1);
        nwsBand();
    }
    if (nws.tick) nws.tick.offset.x = nws.x / 16;
    if (lobbyTv.overlayKey === 'news' && nws.anim > 1) return;
    if (lobbyTv.overlayKey !== 'news') {
        lobbyTv.overlayKey = 'news';
        nws.anim = Math.min(nws.anim, 0.95);
    }
    nws.anim += dt / 0.55;
    const k = Math.min(1, nws.anim),
        e = 1 - Math.pow(1 - k, 3);
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (!nws.pg) {
        nws.pg = document.createElement('canvas');
        nws.pg.width = W;
        nws.pg.height = H;
    }
    if (nws.painted !== nws.item || nws.anim >= 0.95) {
        nwsPaint(nws.pg.getContext('2d'), nws.item, W, H);
        nws.painted = nws.item;
    }
    if (k < 1 && !(nws.anim < 1 && nws.anim > 0.95)) {
        // 斜めのふき取りで次の1本へ
        x.save();
        const c = W * 1.3 * e;
        x.beginPath();
        x.moveTo(-200, 0);
        x.lineTo(c, 0);
        x.lineTo(c - 160, H);
        x.lineTo(-200, H);
        x.closePath();
        x.clip();
        x.drawImage(nws.pg, 0, 0);
        x.restore();
        x.fillStyle = '#8f8be0';
        x.beginPath();
        x.moveTo(c, 0);
        x.lineTo(c + 46, 0);
        x.lineTo(c - 114, H);
        x.lineTo(c - 160, H);
        x.fill();
    } else x.drawImage(nws.pg, 0, 0);
    lobbyTv.overlayTex.needsUpdate = true;
}
