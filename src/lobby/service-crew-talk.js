function crwSay(a, text, life, why) {
    if (!a) return;
    const d = a.vis ? a.d : 99;
    if (d < 26) {
        const sp = saySprite(text, CRW_DEP[a.c.d]);
        crw.g.add(sp);
        while (a.L.length) {
            const q = a.L.pop();
            crw.g.remove(q.sp);
            q.sp.material.map.dispose();
            q.sp.material.dispose();
        }
        a.L.push({ sp: sp, t: 0, life: life || Math.max(2.6, 1.6 + text.length * 0.13) });
        a.spT = 1.2 + text.length * 0.07;
    }
    if (why && crwStaffZone()) crwLog(crwNo(a.c.n) + '番', text, CRW_DEP[a.c.d]);
}

function crwSayTick(a, dt) {
    a.spT = Math.max(0, (a.spT || 0) - dt);
    a.spk = a.spT > 0;
    for (let i = a.L.length - 1; i >= 0; i--) {
        const o = a.L[i];
        o.t += dt;
        if (o.t > o.life) {
            crw.g.remove(o.sp);
            o.sp.material.map.dispose();
            o.sp.material.dispose();
            a.L.splice(i, 1);
            continue;
        }
        o.sp.visible = a.vis && a.d < 26;
        if (!o.sp.visible) continue;
        const u = o.sp.userData,
            k = Math.min(SAY.max, Math.max(1, a.d / SAY.near)) * (1 + 0.25 * Math.pow(1 - Math.min(1, o.t / 0.2), 2)),
            low = a.arr && /^(type|sit|ride|craft|eat|sleep|duck)$/.test(a.ov || a.ps);
        o.sp.position.set(a.wx, a.wy + (low ? 1.78 : 1.84), a.wz);
        o.sp.scale.set(u.w * k, u.h * k, 1);
        o.sp.material.opacity = Math.min(1, (o.life - o.t) / 0.4);
    }
}
const CRW_CONV = [
    {
        p: 0,
        L: [
            [0, '今の試合、見ましたか'],
            [1, 'ええ。最後の位置取りが効いていました'],
            [0, 'あそこで飛ぶとは思いませんでしたよ!'],
            [1, '私は、少し思っていました'],
        ],
    },
    {
        p: 0,
        L: [
            [0, '好きな武器、何ですか?'],
            [1, '……スナイパーですね。静かなので'],
            [0, 'らしいですねえ'],
            [1, 'どういう意味ですか'],
        ],
    },
    {
        p: 1,
        L: [
            [0, '電車、今日も時刻どおりです'],
            [1, 'では、放送も予定どおりに'],
            [0, 'はい。よろしくお願いいたします'],
            [1, '……のど、大丈夫かな'],
        ],
    },
    {
        p: 2,
        L: [
            [1, '計器が、少しゆれた気がして'],
            [0, '気のせいだ'],
            [1, '気のせい、ですよね'],
            [0, '……一応、見ておけ'],
        ],
    },
    {
        p: 3,
        L: [
            [1, '4番機、今日はよく動きます'],
            [0, '関節の計算を直したからね。理屈は簡単で――'],
            [1, '長くなりますか?'],
            [0, '……3分だけ'],
        ],
    },
    {
        p: 4,
        L: [
            [1, '新しい名前、思いつきました'],
            [0, '失敗作にか'],
            [1, '「もうひといき号」です'],
            [0, '……悪くない'],
        ],
    },
    {
        p: 5,
        L: [
            [0, '今日の来客は、何名でしたか'],
            [1, '皆さん、楽しそうに帰られましたよ'],
            [0, '人数を、聞いています'],
            [1, 'ふふ、あとで表にしますね'],
        ],
    },
    {
        p: 6,
        L: [
            [1, 'あの、倉庫ってどっちでしたっけ'],
            [0, '右! いや、左!'],
            [1, 'どっちですか!'],
            [0, 'ついておいで!'],
        ],
    },
    {
        p: 7,
        L: [
            [1, 'この床も、もう長いつき合いだ'],
            [0, '機械も、そう言ってますよ'],
            [1, '機械がしゃべるか'],
            [0, '耳をすませば、少しだけ'],
        ],
    },
    {
        p: 7,
        L: [
            [0, '奥の区画、掃除はどうしてるんです?'],
            [1, '……'],
            [0, '51番さん?'],
            [1, 'さて、次の床だ'],
        ],
    },
    {
        p: 8,
        L: [
            [1, '備品の予算ですが'],
            [0, 'すぐに手配します'],
            [1, 'いえ、減らす話です'],
            [0, '……承知しました'],
        ],
    },
    {
        p: 9,
        L: [
            [0, '夜の格納庫、行ったことあります?'],
            [1, '仕事でなければ、行きません'],
            [0, '昨日、腕が動いたんです'],
            [1, '……電源は?'],
            [0, '切ってました'],
        ],
    },
    {
        p: 10,
        L: [
            [0, '聞きました? 今日の献立の話'],
            [1, 'から揚げ、ですよね'],
            [0, '早い!'],
            [1, '大事なことですから'],
        ],
    },
    {
        L: [
            [0, 'モデレーターさん、今日も見回りだそうです'],
            [1, '頼もしいですね'],
            [0, '席に、お茶を用意しておきましょう'],
        ],
    },
    {
        L: [
            [0, '平和なのは、モデレーターさんのおかげですね'],
            [1, '見えない所で、働いてくださっています'],
            [0, '今度、お礼を言います'],
        ],
    },
    {
        L: [
            [0, 'お昼、何にします?'],
            [1, '今日は、定食の気分です'],
            [0, '大盛りにされますよ'],
            [1, '毎回です'],
        ],
    },
    {
        L: [
            [0, '今日は静かですね'],
            [1, '静かな日ほど、気を抜かないように'],
            [0, 'はい'],
        ],
    },
    {
        L: [
            [0, '管理者の方、今日はいらっしゃるでしょうか'],
            [1, 'いつ来られてもいいように、ですよ'],
            [0, '……机、片付けてきます'],
        ],
    },
    {
        L: [
            [0, '自販機、新しいの入ってましたよ'],
            [1, 'もう3本飲みました'],
            [0, '早すぎませんか'],
        ],
    },
    {
        L: [
            [0, () => '今、試合が' + crwGames() + '件ですね'],
            [1, () => (crwGames() ? '画面から目が離せませんね' : '準備の時間です')],
            [0, 'がんばってほしいですね'],
        ],
    },
    {
        L: [
            [0, () => '今日は、' + presenceCount + '人も来ていますよ'],
            [1, 'にぎやかなのは、いいことです'],
            [0, 'こちらは、静かに見守りましょう'],
        ],
    },
    {
        L: [
            [0, '外のお天気、ご存じですか?'],
            [
                1,
                () => {
                    const c = (nws.wx || []).find((q) => q.n === '東京');
                    return c
                        ? '東京は' + nwsWxText(c.c) + '、' + Math.round(c.t) + '度だそうです'
                        : 'ここにいると、分からなくなりますね';
                },
            ],
            [0, 'たまには、外の空気も吸いたいです'],
        ],
    },
    {
        L: [
            [
                0,
                () => {
                    const r = nws.ev.match;
                    return r ? '先ほどの試合、' + r.score + 'でしたね' : '次の試合、楽しみですね';
                },
            ],
            [
                1,
                () => {
                    const r = nws.ev.match;
                    return r ? '勝ったのは' + r.win + '。見事でした' : '記録の準備はできています';
                },
            ],
            [0, '何度も見返したくなります'],
        ],
    },
    {
        L: [
            [
                0,
                () => {
                    const c = nwsWxBest(-1);
                    return c ? 'いちばん寒い所は、' + c.n + 'だそうです' : '今日は、少し冷えますね';
                },
            ],
            [
                1,
                () => {
                    const c = nwsWxBest(-1);
                    return c
                        ? Math.round(c.t) + '度ですか。温かい物が飲みたくなりますね'
                        : '温かい物でも飲みましょうか';
                },
            ],
        ],
    },
];
function crwGames() {
    return lobbyTv && lobbyTv.list ? Object.keys(lobbyTv.list).length : 0;
}

function crwWho(id) {
    const m = id === localPlayerId || id === 'me' ? player : remotePlayers[id] && remotePlayers[id].mesh;
    if (!m || m.position.y > -46) return null;
    return {
        x: m.position.x - AK.x,
        z: m.position.z,
        h: arkFloorY(m.position.x - AK.x, m.position.z, m.position.y - AK.y1 + 0.3),
        yaw: id === localPlayerId || id === 'me' ? state.yaw : m.rotation.y,
    };
}

function crwFront(p, d, side) {
    for (const [a, k] of [
        [0, 1],
        [0.5, 1],
        [-0.5, 1],
        [1.2, 1],
        [-1.2, 1],
        [0, 0.7],
        [Math.PI, 1],
        [2.1, 1],
        [-2.1, 1],
    ]) {
        const y = p.yaw + a + (side || 0),
            q = { x: p.x + Math.sin(y) * d * k, z: p.z + Math.cos(y) * d * k, h: p.h };
        if (!arkWalk(AK.x + q.x, q.z, 0.25, AK.y1 + p.h + 0.02) && crwClear(p, q))
            return [q.x, q.z, p.h, Math.atan2(p.x - q.x, p.z - q.z), 'attn'];
    }
    const y = p.yaw + (side || 0),
        r = side ? d : 0.8;
    return [p.x + Math.sin(y) * r, p.z + Math.cos(y) * r, p.h, y + Math.PI, 'attn'];
}
let crwSeq = 1;
function crwQ(a, T, dt) {
    while (a.q.length) {
        const s = a.q[0];
        if (!s.on) {
            s.on = T;
            s.k = 'q' + crwSeq++;
            if (s.carry !== undefined) a.carry = s.carry;
            if (s.at) s.pt = s.at;
            if (s.by) {
                const p = crwWho(s.by);
                s.pt = p ? crwFront(p, s.gap || 1.5, s.side) : [a.x, a.z, a.h, a.yw, 'stand'];
            }
            if (!s.pt) s.pt = [a.x, a.z, a.h, a.yw, s.pose || 'stand'];
            if (s.pose) {
                s.pt = s.pt.slice();
                s.pt[4] = s.pose;
            }
            s.arr = 0;
            if (s.go) crwSay(a, s.go, 0, 1);
        }
        if (s.follow) {
            const p = crwWho(s.follow);
            if (!p || T - s.on > 1500) {
                a.q.shift();
                a.carry = undefined;
                continue;
            }
            const d = Math.hypot(p.x - a.x, p.z - a.z) + Math.abs(p.h - a.h);
            const gy = p.yaw + (s.sd || 0),
                gd = s.sd ? Math.hypot(p.x + Math.sin(gy) * 1.5 - a.x, p.z + Math.cos(gy) * 1.5 - a.z) : 0;
            if ((d > 2.7 || gd > 1.6) && T > (s.nx || 0)) {
                s.nx = T + 0.7;
                const y = s.sd ? gy : Math.atan2(a.x - p.x, a.z - p.z),
                    q = { x: p.x + Math.sin(y) * 1.5, z: p.z + Math.cos(y) * 1.5, h: p.h };
                s.pt = crwClear(p, q) ? [q.x, q.z, q.h, y + Math.PI, 'stand'] : [p.x, p.z, p.h, y + Math.PI, 'stand'];
                s.k = 'q' + crwSeq++;
                s.run = d > 6;
            }
            if (a.arr) {
                s.pt[3] = s.sd ? p.yaw : Math.atan2(p.x - a.x, p.z - a.z);
                if (s.sd) s.pt[4] = 'guard';
            }
            return { k: s.k, at: s.pt, t0: T, run: s.run };
        }
        let pause = false;
        if (s.lead && !a.arr) {
            const p = crwWho(s.lead);
            if (p) pause = Math.hypot(p.x - a.x, p.z - a.z) > 6.5;
            s.wt = pause ? (s.wt || 0) + dt : 0;
            if (s.wt > 40) {
                a.q.length = 0;
                a.carry = undefined;
                break;
            }
            if (pause) {
                if (!(a.nag > T)) {
                    a.nag = T + 9;
                    crwSay(a, 'こちらです');
                }
            }
        }
        if (a.k === s.k && a.arr && !s.arr) {
            s.arr = T;
            if (s.say) crwSay(a, typeof s.say === 'function' ? s.say() : s.say, s.life, 1);
            if (s.fn) s.fn(a);
        }
        if (s.by && a.arr && s.arr) {
            const p = crwWho(s.by);
            if (p) s.pt[3] = Math.atan2(p.x - a.x, p.z - a.z);
        }
        if (s.arr && !s.hold && T > s.arr + (s.dur || 0)) {
            a.q.shift();
            if (!a.q.length) a.carry = undefined;
            continue;
        }
        if (s.arr && s.hold && T > s.arr + s.hold) {
            a.q.shift();
            continue;
        }
        return { k: s.k, at: s.pt, t0: s.on, run: s.run || cmr.al === 2, pause: pause };
    }
    return null;
}
const CRW_ROOM = [
    [/食堂|ごはん|ご飯|食事/, '食堂', [-37.5, 148, -4.2, -CRW_H, 'stand']],
    [/仮眠|ベッド|ロッカー/, '仮眠室', [38, 148.3, -4.2, CRW_H, 'stand']],
    [/通信|監視室/, '通信室', [-39, 160.6, -8.4, -CRW_H, 'stand']],
    [/開発|試作|兵器|実験/, '開発棟', [38, 160.4, -8.4, CRW_H, 'stand']],
    [/格納庫|BOT|ボット|ロボ/i, '格納庫', [-44, 184, -12.6, -CRW_H, 'stand']],
    [/封鎖|危険/, '封鎖区画', [38.5, 179.4, -12.6, CRW_H, 'stand']],
    [/司令席/, '司令席', [-4.9, 131, 0, 0, 'stand']],
    [/司令室|画面|床/, '司令室の1階', [0, 186, -12.6, Math.PI, 'stand']],
    [/執務/, '執務室', [24, 96.4, 0, CRW_H, 'stand']],
    [/改札|受付/, '改札', [0, 34.4, 0, Math.PI, 'stand']],
    [/駅|ホーム|電車|帰り|出口/, '電車のホーム', [-3.4, -16, 8, -CRW_H, 'stand']],
    [/広間|門/, '大広間', [0, 80, 0, 0, 'stand']],
];
const CRW_STORE = [
    [-32.4, 131, 0, -CRW_H, 'work'],
    [32.4, 131, 0, CRW_H, 'work'],
    [-38.6, 184.5, -12.6, -CRW_H, 'work'],
    [45.5, 150.9, -4.2, CRW_H, 'work'],
    [0, 90.2, 0, 0, 'work'],
    [-5.6, 35.2, 0, -CRW_H, 'work'],
    [-4.4, 6.5, 8, -CRW_H, 'work'],
];
function crwDist(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.h - b.h) * 2.2;
}

function crwFree(a, soft) {
    const w = a.w;
    if (!a.on || !w || w.tr !== undefined || /^[io]/.test(w.k) || crwZ(a) === 'A') return false;
    if (
        !soft &&
        ((a.q.length && !(crw.line && a.arr && [600, 301, 151, 121].includes(a.q[0].hold))) ||
            [22, 23].includes(a.c.n) ||
            w.at === CRW_BOOTH ||
            w.at[4] === 'sleep')
    )
        return false;
    return true;
}

function crwPick(p, k, not) {
    return crw.a
        .filter((a) => crwFree(a) && !(not || []).includes(a.c.n))
        .sort((a, b) => crwDist(a, p) - crwDist(b, p))
        .slice(0, k || 1);
}

function crwReport() {
    const on = crw.a.filter((a) => a.on).length,
        rest = crw.a.filter((a) => a.on && ['smoke', 'eat', 'sleep'].includes(a.ps)).length,
        t = trn.t[0];
    return [
        'ご報告します。現在、職員は' + on + '名が勤務中、うち休憩が' + rest + '名です',
        'サーバーには' + presenceCount + '人。進行中の試合は' + crwGames() + '件です',
        '警戒レベルは「' + CMR_AL[cmr.al][0] + '」。主電源は' + (cmr.dark ? '停止しています' : '正常です'),
        '次の電車は、' +
            (cmr.al === 2
                ? '運転を見合わせています'
                : t < ST.ride
                  ? '走行中で、あと' + Math.round(ST.ride - t) + '秒で着きます'
                  : Math.round(ST.cyc - t) + '秒後に発車します') +
            '。以上です',
    ];
}

function crwDo(o) {
    const A = o.w.map((n) => crw.a.find((a) => a.c.n === n)).filter(Boolean),
        by = o.id,
        T = crwT(),
        adm = crwAdm(by),
        set = (a, L) => {
            a.q = L;
            a.carry = undefined;
            a.ov = null;
            a.bo = adm;
        },
        L0 = A[0],
        who = crwWho(by);
    crw.lis = null;
    const listen = {
            by: by,
            hold: 45,
            fn: (a) => {
                crw.lis = { n: a.c.n, id: by, t: crwT() };
                if (by === localPlayerId && o.c === 'come' && a === L0 && !crw.open) {
                    if (isMobileDevice() && !state.moveForward && !state.moveRight && crw.ui) crwOpen(true);
                    else if (!isMobileDevice()) lobbyDrinkToast('X: 話す・頼む  /  M: 指示のメモ');
                }
            },
            pose: 'attn',
        },
        near = L0 && who && crwDist(L0, who) < 3.4 ? {} : { by: by, gap: 1.6 };
    if (o.c === 'come')
        A.forEach((a, i) =>
            set(a, [
                Object.assign({}, listen, {
                    run: !o.a,
                    side: (i - (A.length - 1) / 2) * 0.75,
                    gap: 1.6 + (A.length > 3 ? 0.9 : 0),
                    say: o.a
                        ? i
                            ? null
                            : A.length > 1
                              ? 'お待たせしました。' + crwNo(a.c.n) + '番ほか、集まりました'
                              : 'お待たせしました。' + crwNo(a.c.n) + '番です'
                        : '何かお申し付けですか',
                    go: i ? null : o.a ? 'はい、すぐに伺います' : 'はい!',
                }),
            ])
        );
    else if (o.c === 'chair' && L0 && who) {
        const s = CRW_STORE.slice().sort((a, b) => crwDist(crwP(a), L0) - crwDist(crwP(b), L0))[0],
            f = crwFront(who, 1.7),
            at = [f[0], f[1], f[2], f[3], 'give'],
            back = [f[0] - Math.sin(f[3]) * 0.55, f[1] - Math.cos(f[3]) * 0.55, f[2], f[3], 'give'],
            ch = { x: f[0], z: f[1], h: f[2], yaw: f[3] + Math.PI };
        set(L0, [
            { at: s, go: 'はい、ただいま!', run: 1, dur: 1.6 },
            { at: back, carry: 'chair', pose: 'give', dur: 0.9 },
            {
                carry: undefined,
                pose: 'bow',
                dur: 1.8,
                say: 'どうぞ、おかけください',
                fn: (a) => {
                    a.carry = undefined;
                    crwChair(ch);
                },
            },
            { pose: 'attn', dur: 1.2 },
        ]);
    } else if ((o.c === 'drink' || o.c === 'food') && L0) {
        const it = Math.max(1, Math.min(31, parseInt(o.a, 10) || 1)),
            D0 = dnItem(it),
            hot = it === 1 || it === 2 || it === 3,
            nm = D0 ? D0.name.replace(/^\S+\s/, '') : 'コーヒー',
            tea = String(o.a).endsWith('t');
        if (!D0) return;
        set(L0, [
            {
                at: [-49.4, 145.4, -4.2, -CRW_H, 'work'],
                go: tea ? '何か、お持ちしますね' : 'かしこまりました。' + nm + 'ですね',
                run: 1,
                dur: 2.6,
                say: nm + 'を、ひとつお願いします',
                fn: () => {
                    const c = crw.a.find((q) => q.c.n === 52);
                    if (c && c.on && c.arr && !c.q.length)
                        setTimeout(() => crwSay(c, hot ? 'はいよ、熱いから気をつけてね' : 'はいよ、お待たせ'), 1100);
                },
            },
            {
                by: by,
                gap: 1.1,
                carry: o.c === 'food' ? 'pad' : 'cup',
                pose: 'give',
                dur: 1.3,
                say: 'お待たせしました。どうぞ',
                fn: () => {
                    if (by === localPlayerId) {
                        if (dnFree() < 0 || !dnCan()) lobbyDrinkToast('両手がふさがっているので、受け取れませんでした');
                        else dnGet(it, hot ? { amt: 1, open: 1, foam: 0.004 } : undefined);
                    }
                },
            },
            {
                carry: undefined,
                pose: 'bow',
                dur: 1.5,
                fn: (a) => {
                    a.carry = undefined;
                },
            },
        ]);
    } else if (o.c === 'line') {
        const k = [0, 0, 0, 0, 0, 0];
        A.forEach((a) => {
            const d = a.c.d,
                i = k[d]++;
            set(a, [
                {
                    at: [-15 + d * 6 + ((i % 3) - 1) * 1.25, 188.2 + Math.floor(i / 3) * 1.25, -12.6, Math.PI, 'guard'],
                    run: 1,
                    hold: 600,
                    go: a === L0 ? '総員、整列!' : null,
                },
            ]);
        });
        crw.line = { t: T, n: A.map((a) => a.c.n), done: 0 };
    } else if (o.c === 'off') {
        A.forEach((a) => set(a, a.on ? [{ pose: 'bow', dur: 1.4 }] : []));
        if (L0) crwSay(L0, '解散。各自、持ち場へ', 0, 1);
        crw.line = null;
    } else if (o.c === 'free') {
        A.forEach((a, i) => set(a, [{ pose: 'bow', dur: 1.5 + i * 0.1, go: i ? null : '失礼いたします' }]));
        crw.greet = null;
    } else if (o.c === 'wait')
        A.forEach((a, i) => set(a, [{ pose: 'guard', hold: 300, go: i ? null : 'ここで、お待ちします' }]));
    else if (o.c === 'follow') A.forEach((a, i) => set(a, [{ follow: by, go: i ? null : 'お供します' }]));
    else if (o.c === 'guide' && L0) {
        const r = CRW_ROOM[+o.a] || CRW_ROOM[0];
        set(L0, [
            { at: r[2], lead: by, go: r[1] + 'ですね。こちらへどうぞ' },
            { by: by, pose: 'point', gap: 1.5, dur: 2.2, say: '到着しました。' + r[1] + 'です' },
            Object.assign({}, listen, { hold: 14 }),
        ]);
    } else if (o.c === 'rep' && L0) {
        const R = crwReport();
        set(
            L0,
            [{ by: by, gap: 1.6, pose: 'attn', dur: 0.4 }]
                .concat(R.map((t) => ({ pose: 'note', dur: 3.4, say: t, life: 3.6 })))
                .concat([Object.assign({}, listen, { hold: 12 })])
        );
    } else if (o.c === 'pv') {
        const P = [
            [[-32.6, 133.6, 0, -CRW_H, 'work'], '照明、落とします'],
            [[9.5, 184.5, -12.6, 0, 'work'], '映写、準備できました'],
            [[-4.9, 131.4, 0, 0, 'attn'], '流します。正面の画面をご覧ください'],
        ];
        A.forEach((a, i) =>
            set(a, [
                {
                    at: P[i % 3][0],
                    run: 1,
                    go: i === 0 ? '承知しました。上映の準備をします' : null,
                    say: P[i % 3][1],
                    dur: 2,
                },
                { pose: 'guard', hold: 44 },
                { pose: 'bow', dur: 1.5, say: i === 2 ? '以上です。ありがとうございました' : null },
            ])
        );
        cmr.pvT = Math.max(o.t, T - 60) + 20;
        cmr.pvAt = 1;
    } else if (o.c === 'gm') crwGreet(by, o.t, String(o.a));
    else if (o.c === 'op' && L0) {
        const [k, v] = String(o.a).split('.'),
            i = +v,
            S = [
                [-32.4, 131, 0, -CRW_H, 'work'],
                [32.4, 131, 0, CRW_H, 'work'],
            ].sort((a, b) => crwDist(crwP(a), L0) - crwDist(crwP(b), L0))[0],
            N = {
                lt: [
                    '照明を、普段に戻しました',
                    'オレンジの照明、つけました',
                    '青の照明、つけました',
                    '紫の照明、つけました',
                    '照明、全部つけました',
                    '照明を、落としました',
                    'お祝いの照明です!',
                ],
                ms: ['曲を、止めました', '曲を、流します'],
                cf: ['', 'それでは、どうぞ!'],
                sc: [
                    '画面を、いつもの映像に戻しました',
                    'ロゴを、映しました',
                    '時計を、映しました',
                    '歓迎の画面、出しました',
                ],
                cr: ['クレーン、動かします', 'クレーン、動かします', 'クレーン、動かします'],
            }[k];
        if (!N) return;
        set(L0, [
            {
                at: S,
                run: 1,
                go: k === 'lt' && i && i !== 5 ? 'はい、今つけます!' : '承知しました!',
                dur: 1.5,
                say: N[i] || '',
                fn: () => {
                    if (by === localPlayerId) cmrAsk(k, i);
                },
            },
        ]);
    } else if (o.c === 'say' && L0) {
        const m = ngMask(String(o.a || '')).slice(0, 50);
        set(L0, [
            { pose: 'attn', dur: 0.8, go: '承知しました。放送します' },
            { pose: 'talk', dur: 5, fn: () => cmrSay(m) },
            { pose: 'bow', dur: 1.2 },
        ]);
    } else if (o.c === 'tx' && L0) {
        const m = ngMask(String(o.a || '')).slice(0, 80);
        set(L0, [
            Object.assign({ pose: 'attn', dur: 0.5 }, near),
            { pose: 'note', dur: 1.2 + m.length * 0.09, say: m, life: 2.4 + m.length * 0.11 },
            { pose: 'attn', hold: 14, fn: listen.fn },
        ]);
    } else if (o.c === 'memo' && L0)
        set(L0, [
            {
                by: by,
                gap: 1.1,
                carry: 'pad',
                pose: 'give',
                dur: 1.5,
                go: 'はい、お持ちします',
                say: 'ご指示の一覧です。どうぞ',
                fn: () => {
                    if (by === localPlayerId) {
                        memoOpen(true);
                        lobbyDrinkToast(
                            isMobileDevice() ? '左の「メモ」で、いつでも見られます' : 'M で、いつでも見られます'
                        );
                    }
                },
            },
            {
                carry: undefined,
                pose: 'bow',
                dur: 1.5,
                fn: (a) => {
                    a.carry = undefined;
                },
            },
        ]);
    else if (o.c === 'massage' && L0)
        set(L0, [
            { by: by, gap: 0.62, side: Math.PI, pose: 'attn', dur: 1, go: '失礼いたします', say: 'では、始めますね' },
            { pose: 'massage', dur: 5, say: 'だいぶ、こっていますね……' },
            { pose: 'massage', dur: 5, say: 'ここですね。……はい' },
            { pose: 'bow', dur: 1.6, say: '終わりました。お疲れ様です' },
        ]);
    else if (o.c === 'mop' && who)
        A.forEach((a, i) => {
            const f = crwFront(who, 2.3 + i * 0.3, (i - (A.length - 1) / 2) * 0.6),
                s = CRW_STORE.slice().sort((x, y) => crwDist(crwP(x), a) - crwDist(crwP(y), a))[0];
            f[4] = 'mop';
            set(a, [
                { at: s, run: 1, dur: 0.8, go: i ? null : 'はい、すぐにきれいにします' },
                { at: f, carry: 'mop', dur: 16 },
                {
                    pose: 'bow',
                    carry: undefined,
                    dur: 1.6,
                    say: i ? null : 'ぴかぴかになりました!',
                    fn: (a) => {
                        a.carry = undefined;
                    },
                },
            ]);
        });
    else if (o.c === 'photo' && who) {
        const k = Math.min(5, Math.ceil(A.length / 2));
        A.forEach((a, i) => {
            const r = i < k ? 0 : 1,
                n = r ? A.length - k : k,
                j = r ? i - k : i,
                x = (j - (n - 1) / 2) * 0.78,
                d = 2.7 + r * 0.85,
                y = who.yaw,
                q = {
                    x: who.x + Math.sin(y) * d + Math.cos(y) * x,
                    z: who.z + Math.cos(y) * d - Math.sin(y) * x,
                    h: who.h,
                },
                ok = crwClear(who, q),
                f = ok ? [q.x, q.z, q.h, y + Math.PI, 'attn'] : crwFront(who, d, x * 0.3);
            set(a, [{ at: f, run: 1, hold: 30, go: i ? null : '記念写真ですね。皆さん、並んでください' }]);
        });
        crw.photo = { t: T, n: A.map((a) => a.c.n), k: 0, by: by };
    } else if (o.c === 'guard')
        A.forEach((a, i) => set(a, [{ follow: by, sd: i ? -2.0 : 2.0, go: i ? null : '護衛に入ります' }]));
    else if (o.c === 'watch')
        A.forEach((a, i) =>
            set(a, [
                Object.assign({ pose: 'attn', dur: 0.6 }, near),
                { pose: 'guard', hold: 900, say: i ? null : 'ここを、見張ります' },
            ])
        );
    else if (o.c === 'rest')
        A.forEach((a) =>
            set(a, [
                {
                    at: a.c.sm ? CRW_SMK[6 + (a.c.i % 6)] : CRW_EAT[(a.c.i * 7) % CRW_EAT.length],
                    dur: 150,
                    go: 'ありがとうございます! 少し、休んできます',
                },
            ])
        );
    else if (o.c === 'patrol')
        A.forEach((a, i) => {
            const L = (i % 2 ? [1, 3, 7] : [0, 2, 7]).map((j) => ({
                at: CRW_ROOM[j][2].slice(0, 4).concat('note'),
                dur: 3,
                run: 1,
            }));
            L[0].go = i ? null : '巡回に出ます';
            set(a, L.concat([Object.assign({}, listen, { hold: 10, say: '巡回、終わりました。異常ありません' })]));
        });
    else if (o.c === 'gather' && who) {
        A.sort((a, b) => crwDist(a, who) - crwDist(b, who)).forEach((a, i) => {
            const r = i < 7 ? 0 : i < 16 ? 1 : 2,
                j = i - [0, 7, 16][r],
                n = [7, 9, 11][r];
            set(a, [
                {
                    at: crwFront(who, 2.2 + r * 0.95, (j - (Math.min(n, A.length - [0, 7, 16][r]) - 1) / 2) * 0.36),
                    run: 1,
                    hold: 121,
                    go: i ? null : '総員、集合!',
                },
            ]);
        });
        crw.line = { t: T, n: A.map((a) => a.c.n), done: 0, say: '名、集まりました' };
    } else if (o.c === 'aisle') {
        A.forEach((a, i) => {
            const s = i % 2 ? 1 : -1,
                k = i >> 1;
            set(a, [
                {
                    at: [s * 2.5, 85 - k * 1.75, 0, -s * CRW_H, 'guard'],
                    run: 1,
                    hold: 301,
                    go: i ? null : '大広間に、花道を作ります',
                },
            ]);
            a.q[0].aisle = 1;
        });
        crw.line = { t: T, n: A.map((a) => a.c.n), done: 0, say: '名、花道の用意ができました' };
    } else if (o.c === 'evac') {
        cmrSay('避難訓練です。職員は、落ち着いて大広間へ移動してください。');
        arkSnd('chime', { x: AK.x, y: AK.y1, z: 150 }, 300);
        A.forEach((a, i) =>
            set(a, [
                {
                    at: [-4.5 + (i % 5) * 2.25, 70 + Math.floor(i / 5) * 1.6, 0, Math.PI, 'attn'],
                    run: 1,
                    hold: 151,
                    go: i ? null : '避難します! 走らず、急いで!',
                },
            ])
        );
        crw.line = { t: T, n: A.map((a) => a.c.n), done: 0, say: '名、避難を確認しました。異常ありません!' };
    } else if (o.c === 'clean' && L0) {
        const L = crw.ch.slice(),
            Q = [];
        if (!L.length) {
            set(L0, [{ pose: 'attn', dur: 2, go: '片付ける物は、ありませんでした' }]);
            return;
        }
        L.forEach((c, i) =>
            Q.push({
                at: [c.x, c.z, c.h, c.yaw, 'work'],
                go: i ? null : 'はい、片付けます',
                dur: 0.8,
                fn: (a) => {
                    crwChairOff(c);
                    a.carry = 'chair';
                },
            })
        );
        const s = CRW_STORE.slice().sort(
            (a, b) =>
                crwDist(crwP(a), crwP([L[0].x, L[0].z, L[0].h])) - crwDist(crwP(b), crwP([L[0].x, L[0].z, L[0].h]))
        )[0];
        Q.push({
            at: s,
            carry: 'chair',
            dur: 1.2,
            fn: (a) => {
                a.carry = undefined;
            },
            say: '片付け、終わりました',
        });
        set(L0, Q);
    }
}

function crwChair(c) {
    if (crw.ch.length >= 12) crwChairOff(crw.ch[0]);
    const y = AK.y1 + c.h,
        s = {
            cx: AK.x + c.x,
            x: AK.x + c.x,
            z: c.z,
            y: y + 0.47,
            yaw: c.yaw + Math.PI,
            backDir: 0,
            range: 1.1,
            base: y,
            front: [Math.sin(c.yaw + Math.PI) * 0.9, Math.cos(c.yaw + Math.PI) * 0.9],
        };
    c.seat = s;
    crw.ch.push(c);
    lobbySeats.push(s);
    arkSnd('unlock', { x: s.x, y: y, z: s.z }, 9, 0.4);
}

function crwChairOff(c) {
    const i = crw.ch.indexOf(c);
    if (i < 0) return;
    crw.ch.splice(i, 1);
    const j = lobbySeats.indexOf(c.seat);
    if (j >= 0) lobbySeats.splice(j, 1);
    if (lobbySeat.active && lobbySeat.seat === c.seat) lobbySeatClear();
}

function crwSend(c, w, a) {
    if (!isStaff() || !crw.a.length) return;
    if (a !== undefined) a = String(a).slice(0, 90);
    if (!w.length) {
        crwLog('司令室', '手の空いている職員がいません', '#ffb347');
        return;
    }
    const t = Math.floor(crwT());
    crwDo({ c: c, w: w, t: t, id: localPlayerId, a: a });
    broadcastEvent('hq', null, { hq: ['od', c, w.join('.'), t, a === undefined ? '' : a].join(',') });
}

function crwRemote(id, a) {
    if (a[0] === 'sc') {
        const e = remotePlayers[id],
            t = sanitizeChatText(a.slice(1).join(',')).slice(0, 60),
            n = performance.now();
        if (!t || !e || !e.mesh || e.mesh.position.y > -20 || !crwChatZone() || n - (e.scAt || -1e4) < 350) return;
        e.scAt = n;
        const nm = String(e.name || ''),
            m = ngMask(t);
        crwLog(nm, m, sayColor(nm));
        sayPut(id, nm, m);
        return;
    }
    if (a[0] === 'gr') {
        const t = parseInt(a[1], 10),
            ad = isPlayerAdmin(id);
        if ((ad || isPlayerMod(id)) && Math.abs(t - crwT()) < 20 && crw.g)
            crwGreet(id, t, !ad ? 'mod' : a[2] === '1' ? 'rei' : 'nod', 1);
        return;
    }
    if (!isPlayerAdmin(id) && !isPlayerMod(id)) return;
    const w = String(a[2] || '')
            .split('.')
            .map((n) => parseInt(n, 10))
            .filter((n) => CRW_OF[n])
            .slice(0, 25),
        t = parseInt(a[3], 10);
    const f = CRW_ORD.find((o) => o[0] === a[1]);
    if (!f || !crwMayBy(id, f[4]) || !w.length || !(Math.abs(t - crwT()) < 60) || !crw.g) return;
    const v = isPlayerAdmin(id)
        ? w
        : w.filter((n) => {
              const q = crw.a.find((b) => b.c.n === n);
              return !(q && q.q.length && q.bo);
          });
    if (v.length) crwDo({ c: a[1], w: v, t: t, id: id, a: a.slice(4).join(',') });
}
const CRW_CAT = ['号令', '動き', '照明・設備', '身の回り', '聞く', '案内', '管理'],
    CRW_LT = ['普段', 'オレンジ', '青', '紫', '明るい', '暗め', 'お祝い'];
const CRW_LW = '(照明|灯り|あかり|明かり|電気|ライト|色)';
const CRW_ORD = [
    [
        'say',
        /[「『].+[」』].*(放送|流して|伝えて)|と放送/,
        null,
        2,
        0,
        '「〇〇」と放送して',
        '館内放送で読み上げます',
        'one',
    ],
    ['gm', /敬礼/, '敬礼', 0, 1, '総員、敬礼', '全員がこちらを向いて敬礼します', 'all', 'sal'],
    [
        'gm',
        /出迎え|起立|(^|[、。!])礼|一礼|(挨拶|あいさつ)(して|を)/,
        '礼',
        0,
        1,
        '出迎えの挨拶をして',
        '全員が立ち上がり、こちらを向いて礼をします',
        'all',
        'rei',
    ],
    ['gm', /見送/, '見送り', 0, 1, '見送って', '全員が手を振って見送ります', 'all', 'bye'],
    ['aisle', /花道/, '花道', 0, 1, '花道を作って', '大広間の両側に並び、通ると順に礼をします', 'all'],
    ['evac', /避難/, '避難訓練', 6, 2, '避難訓練を始めて', '全員が大広間へ避難し、人数を確かめます', 'all'],
    ['line', /整列|並んで|並べ/, '整列', 0, 1, '整列', '司令室の1階に、部署ごとに並びます', 'all'],
    [
        'gather',
        /(全員|みんな|総員).*(集|来て|こっち)|集合/,
        '集合',
        0,
        1,
        '全員、集まって',
        'あなたの周りに集まります',
        'all',
    ],
    ['off', /解散|持ち場|仕事に戻/, '解散', 0, 1, '解散', '整列・花道・集合をやめて、持ち場へ戻ります', '-'],
    ['gm', /点呼|番号!/, '点呼', 0, 1, '点呼', '番号の順に声を出して、人数を報告します', 'all', 'roll'],
    ['free', /楽にして|なおれ|直って/, '楽にして', 0, 0, '楽にして', '姿勢を戻して、仕事に戻ります', '-'],
    ['gm', /拍手/, '拍手', 1, 1, '拍手', 'みんなで拍手します', 'all', 'clap'],
    ['gm', /万歳|ばんざい|バンザイ/, '万歳', 1, 1, '万歳三唱', '万歳を3回します', 'all', 'banzai'],
    ['gm', /体操/, '体操', 1, 1, '体操の時間です', 'かけ声に合わせて体操します', 'all', 'gym'],
    ['gm', /ウェーブ|ウエーブ/, 'ウェーブ', 1, 1, 'ウェーブして', '端から順に手を上げます', 'all', 'wave'],
    ['gm', /踊|ダンス/, '踊り', 1, 1, '踊って', 'みんなで踊ります', 'all', 'dance'],
    ['gm', /静かに|静粛/, '静かに', 1, 1, '静かに', '3分間、雑談をやめます', 'all', 'quiet', 1],
    ['photo', /写真|記念撮影/, '記念写真', 1, 0, '記念写真を撮ろう', '目の前に並んで「はい、チーズ!」', 'ten'],
    [
        'op',
        new RegExp(CRW_LW + '.*(戻|普段|いつも|普通|通常)|普段の(灯|照)'),
        '普段の灯り',
        2,
        0,
        '照明を普段に戻して',
        '元の灯りに戻します',
        'pan',
        'lt.0',
    ],
    [
        'op',
        new RegExp('オレンジ(の|色|に).*|(橙|だいだい|夕焼け|暖かい|あたたかい)(色|の)?.*' + CRW_LW),
        'オレンジ',
        2,
        0,
        'オレンジの照明をつけて',
        '司令室を、暖かいオレンジで明るくします',
        'pan',
        'lt.1',
    ],
    [
        'op',
        new RegExp('青.*' + CRW_LW + '|' + CRW_LW + '.*青'),
        '青い灯り',
        2,
        0,
        '青い照明にして',
        '司令室を、青く照らします',
        'pan',
        'lt.2',
    ],
    [
        'op',
        new RegExp('紫.*' + CRW_LW + '|' + CRW_LW + '.*紫'),
        '紫の灯り',
        2,
        0,
        '紫の照明にして',
        '司令室を、紫に照らします',
        'pan',
        'lt.3',
    ],
    [
        'op',
        new RegExp('お祝い|カラフル|虹色|パーティー'),
        'お祝い',
        2,
        0,
        'お祝いの照明にして',
        '灯りの色が、ゆっくり変わり続けます',
        'pan',
        'lt.6',
    ],
    [
        'op',
        new RegExp('暗くして|' + CRW_LW + '.*(落と|暗|消)'),
        '暗め',
        2,
        0,
        '照明を暗くして',
        '灯りを落とします',
        'pan',
        'lt.5',
    ],
    [
        'op',
        new RegExp('明るく|' + CRW_LW + '.*(つけ|付け|点け|上げ)|暗い'),
        '明るく',
        2,
        0,
        '照明を明るくして',
        '白い灯りを、全部つけます',
        'pan',
        'lt.4',
    ],
    ['op', /(音楽|曲|BGM).*(止|消|切)/i, '曲を止める', 2, 0, '曲を止めて', '館内の曲を止めます', 'pan', 'ms.0'],
    [
        'op',
        /(音楽|曲|BGM).*(流|かけ|つけ|戻)/i,
        '曲を流す',
        2,
        0,
        '曲を流して',
        '館内の曲を、また流します',
        'pan',
        'ms.1',
    ],
    ['op', /紙吹雪|クラッカー/, '紙吹雪', 2, 0, '紙吹雪を降らせて', '司令室に紙吹雪が舞います', 'pan', 'cf.1'],
    ['op', /クレーン/, 'クレーン', 2, 0, 'クレーンを動かして', '格納庫のクレーンが、次の場所へ動きます', 'pan', 'cr.n'],
    [
        'op',
        /(画面|モニター|スクリーン).*(戻|普段|いつも|消)/,
        '画面を戻す',
        2,
        0,
        '画面を戻して',
        '正面の画面を、中継とニュースに戻します',
        'pan',
        'sc.0',
    ],
    ['op', /ロゴ/, '画面にロゴ', 2, 0, '画面にロゴを出して', '正面の画面に、ロゴを映します', 'pan', 'sc.1'],
    [
        'op',
        /(画面|モニター|大き).*時計|時計.*(出|映)/,
        '画面に時計',
        2,
        0,
        '画面に時計を出して',
        '正面の画面に、大きな時計を映します',
        'pan',
        'sc.2',
    ],
    [
        'op',
        /ようこそ|歓迎/,
        '画面に歓迎',
        2,
        0,
        '画面に歓迎の文字を出して',
        '今いる人の名前を、正面の画面に映します',
        'pan',
        'sc.3',
    ],
    [
        'pv',
        /PV|ピーブイ|上映|ムービー|動画/i,
        'PV',
        2,
        0,
        'PVを流して',
        '3人が準備して、正面の画面で上映します',
        'three',
    ],
    [
        '@al.0',
        /警戒.*(解除|平常|下げ|戻)|平常|安全確認/,
        '平常',
        6,
        2,
        '警戒を解除して',
        '警戒レベルを平常に戻します',
        '-',
    ],
    ['@al.2', /非常(事態|に|$)|緊急事態/, '非常', 6, 2, '非常事態', '扉を閉じ、全員が持ち場へ走ります', '-'],
    ['@al.1', /警戒.*(上げ|して|態勢|体制)|^警戒$/, '警戒', 6, 2, '警戒を上げて', '警戒レベルを「警戒」にします', '-'],
    ['@sh.1', /扉.*(閉|封鎖)|閉鎖/, '扉を閉鎖', 6, 2, '扉を閉鎖して', '司令室のまわりの扉を閉じます', '-'],
    ['@sh.0', /扉.*(開|解放|開放)/, '扉を開放', 6, 2, '扉を開けて', '閉じた扉を、開けます', '-'],
    ['@wk.1', /全員.*出勤|出勤させ/, '全員出勤', 6, 2, '全員を出勤させて', '25人全員が、電車で来ます', '-'],
    ['@wk.0', /通常(の)?勤務|通常に戻/, '通常勤務', 6, 2, '通常の勤務に戻して', 'いつもの交代に戻します', '-'],
    [
        '@dk.1',
        /停電|電源.*(落|切)/,
        '停電訓練',
        6,
        2,
        '停電の訓練をして',
        '主電源を落とします。遮断器3か所で戻ります',
        '-',
    ],
    [
        '@md.0',
        /モデ.*(取り消|なし|禁止|聞かな|やめ)/,
        'モデの号令×',
        6,
        2,
        'モデレーターの号令を取り消して',
        '下の許可を、取り消します',
        '-',
    ],
    [
        '@md.1',
        /モデ.*(指示|号令|命令|許可)/,
        'モデの号令○',
        6,
        2,
        'モデレーターの指示も聞いて',
        'モデレーターも、全員への号令を出せます',
        '-',
    ],
    ['memo', /メモ|できること|何ができる/, 'メモ', 4, 0, 'メモを持ってきて', 'この一覧を、手元まで持ってきます', 'one'],
    ['clean', /片付|片づけ|しまって/, '片付け', 3, 0, '片付けて', '出した椅子を、全部片付けます', 'one'],
    ['chair', /椅子|いす|イス|座れ/, '椅子', 3, 0, '椅子を出して', '目の前に椅子を置きます。座れます', 'one'],
    [
        'food',
        /焼き鳥|やきとり|柿ピー|食べ物|おつまみ|お腹|腹が/,
        '食べ物',
        3,
        0,
        '焼き鳥を持ってきて',
        '焼き鳥か柿ピーを、持ってきます',
        'one',
    ],
    [
        'drink',
        /飲み物|のみもの|コーヒー|珈琲|ブラック|微糖|カフェオレ|お茶|緑茶|麦茶|天然水|お水|水を|コーラ|スカッシュ|ソーダ|ジュース|ドリンク|ラムネ|牛乳|ビール|ハイボール|日本酒|何か飲/,
        '飲み物',
        3,
        0,
        'コーラを持ってきて',
        '食堂から飲み物を運びます。名前で選べます',
        'one',
    ],
    ['massage', /肩.*(もん|揉|たた)|マッサージ/, '肩もみ', 3, 0, '肩をもんで', '後ろに回って、肩をもみます', 'one'],
    ['mop', /掃除|拭いて|きれいにして/, '掃除', 3, 0, 'ここを掃除して', '目の前の床を、みがきます', 'one'],
    ['guard', /護衛|守って|警護/, '護衛', 3, 0, '護衛して', '2人が両わきについて歩きます', 'sec'],
    ['watch', /見張/, '見張り', 3, 0, 'ここを見張って', 'その場所に、15分立ちます', 'one'],
    ['patrol', /巡回|見回/, '巡回', 3, 0, '巡回してきて', '3か所を見て回り、戻って報告します', 'one'],
    ['rest', /休憩|休んで/, '休憩', 3, 0, '休憩していいよ', '少し休みに行きます', 'one', undefined, 1],
    ['rep', /報告|状況|どうなって/, '報告', 4, 0, '状況を報告して', '職員・試合・電源・電車の様子を伝えます', 'one'],
    ['tx', /電車|次の便/, '電車', 4, 0, '次の電車はいつ?', '次の発車か到着までの時間', 'one', 'train', 1],
    ['tx', /(\d+)番.*(どこ|居場所)/, null, 4, 0, '33番はどこ?', 'その職員の居場所', 'one', 'where'],
    [
        'guide',
        /案内|連れて行|行きたい|(は|って)どこ/,
        null,
        5,
        0,
        '食堂へ案内して',
        '先に立って、歩いて案内します',
        'one',
    ],
    ['tx', /何時|時刻|何日/, '時刻', 4, 0, '今何時?', '今の時刻', 'one', 'time', 1],
    ['tx', /天気|気温|何度/, '天気', 4, 0, '大阪の天気は?', '外の天気。町の名前でも聞けます', 'one', 'wx', 1],
    ['tx', /献立|メニュー|ご飯/, '献立', 4, 0, '今日の献立は?', '食堂の今日の献立', 'one', 'menu', 1],
    ['tx', /試合|誰が勝|どっちが勝/, '試合', 4, 0, '試合はどうなった?', '最後の試合の結果', 'one', 'match', 1],
    [
        'tx',
        /(誰|だれ|何人)(が|は)?(い|来てい|来てる)/,
        '今いる人',
        4,
        0,
        '誰がいる?',
        '今ここにいる人の名前',
        'one',
        'who',
        1,
    ],
    ['tx', /占|運勢/, '占い', 4, 0, '今日の運勢は?', '今日の運勢と、ひとこと', 'one', 'luck', 1],
    [
        'tx',
        /冗談|笑わせ|おもしろい話|面白い話/,
        '冗談',
        4,
        0,
        '冗談を言って',
        'とっておきの話をします',
        'one',
        'joke',
        1,
    ],
    ['tx', /ほめて|褒め/, 'ほめて', 4, 0, 'ほめて', 'ほめます', 'one', 'praise', 1],
    ['tx', /応援|励ま/, '応援', 4, 0, '応援して', '応援します', 'one', 'cheer', 1],
    ['tx', /自己紹介|あなたは(誰|だれ)/, '自己紹介', 4, 0, '自己紹介して', '番号と、仕事の話', 'one', 'intro'],
    [
        'follow',
        /ついてきて|付いてきて|ついて来て|お供|一緒に来/,
        'ついてきて',
        3,
        0,
        'ついてきて',
        '後ろをついて歩きます',
        'one',
        undefined,
        1,
    ],
    ['wait', /待って|待機|そこにいて/, '待って', 3, 0, '待って', 'その場で、5分待ちます', 'one', undefined, 1],
    [
        'free',
        /もういい|下がって|ありがとう|おつかれ|お疲れ|やめて/,
        'もういい',
        3,
        0,
        'もういいよ',
        '頼みごとをやめて、仕事に戻ります',
        '-',
        undefined,
        1,
    ],
    [
        'come',
        /来て|きて|誰か|だれか|すみません|おーい|呼|おいで/,
        '呼ぶ',
        3,
        0,
        '誰か来て / 警備を呼んで',
        '近くの人、または部署ごと呼びます',
        '-',
        undefined,
        1,
    ],
];
