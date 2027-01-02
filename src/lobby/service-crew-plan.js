const CRW_DEP = ['#e4572e', '#3f9be8', '#d8b02a', '#4fb36a', '#a678d8', '#e88fb0'],
    CRW_SH = { a: [6, 15], d: [11, 21], l: [15, 25], n: [20, 30] };
const CRW = [
    [1, 'd', 0, 41, '承知しました。すぐに手配します', '管理者の予定を、確認しておきます'],
    [2, 'n', 1, 23, '異常なし。……今のところは', '夜は、音がよく響くんです'],
    [3, 'd', 0, 42, '記録しました', '今日の数字は、きれいにそろいました'],
    [11, 'd', 0, 12, '今の見ましたか、今の!', 'ここから逆転しますよ、きっと'],
    [12, 'l', 1, 11, '腕ではなく、位置取りですね', '高い所を取った方が勝ちます'],
    [13, 'd', 0, 16, 'はい、こちら通信です', '電車は、時刻どおりです'],
    [14, 'a', 1, 51, 'あいつ、今日は機嫌がいいですよ', '蛍光灯、そろそろ替えどきですね'],
    [15, 'n', 0, 2, '大丈夫です。たぶん大丈夫です', '予備電源も、見ておこうかな……'],
    [16, 'l', 0, 13, 'あー、あー。……失礼しました', 'のど飴、切らしてたかな'],
    [21, 'd', 0, 1, '……問題ありません', '……'],
    [22, 'd', 0, 52, 'おはようございます、カードをお願いします', 'お足元、お気をつけて'],
    [23, 'n', 1, 2, 'はい、どうぞ。……お気をつけて', 'ふぁ……。失礼しました'],
    [24, 'l', 0, 22, '異常ありません!', '靴は、毎朝みがいています'],
    [25, 'a', 1, 51, 'こっちは見てきました、次行きます', 'さっき、おもしろい話を聞きまして'],
    [31, 'd', 0, 32, '理屈は簡単でして、まず――', 'おかしいな、計算が合わない'],
    [32, 'd', 0, 33, 'よし、いい子だ', '今日は、関節の音がいいね'],
    [33, 'n', 1, 32, '今、こっちを見ませんでした?', '電源、切ってありますよね……?'],
    [34, 'd', 1, 35, '軽い。作り直しだ', '……悪くない'],
    [35, 'l', 0, 34, '爆発は、しませんでした。今回は', 'この子の名前、何にしようかな'],
    [41, 'd', 0, 1, '領収書、お願いしますね', '備品の数が、ひとつ合いませんね'],
    [42, 'd', 0, 3, 'こちらへどうぞ。足元にお気をつけください', 'お客様は、いつでも歓迎ですよ'],
    [43, 'd', 1, 44, 'まとめて持ってきました!', '腰が……いえ、平気です!'],
    [44, 'l', 0, 43, 'はい、ただいま! ……あれ、どこでしたっけ', 'この廊下、さっきも通ったような'],
    [51, 'a', 1, 14, 'ここができた頃はなあ', '床は、毎日みがくもんだ'],
    [52, 'd', 0, 22, 'ちゃんと食べてる? 大盛りにしとくから', '残さず食べてくれると、うれしいねえ'],
].map((q, i) => ({ n: q[0], i: i, sh: CRW_SH[q[1]], sm: q[2], pal: q[3], say: q.slice(4), d: Math.floor(q[0] / 10) }));
const CRW_OF = {};
CRW.forEach((c) => {
    CRW_OF[c.n] = c;
});
var crw = {
    a: [],
    g: null,
    t: 0,
    all: 0,
    allT: 0,
    endT: 0,
    ch: [],
    greet: null,
    seen: {},
    in: 0,
    lis: null,
    ui: null,
    log: [],
    say: [],
    full: 0,
};

function crwT() {
    return fsvNow() / 1000 + (window.__trnDt || 0);
}

function crwH(a, b, c) {
    let h = (a * 374761393 + b * 668265263 + (c || 0) * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
}
const CRW_N = {};
function crwN(k, x, z, h, ...to) {
    CRW_N[k] = { k: k, x: x, z: z, h: h, to: [] };
    for (const q of to) crwL(k, q);
}

function crwL(a, b) {
    const A = CRW_N[a],
        B = CRW_N[b];
    if (!A || !B) return;
    const d = Math.hypot(A.x - B.x, A.z - B.z, A.h - B.h);
    A.to.push([b, d]);
    B.to.push([a, d]);
}
{
    crwN('ad', 0, 111.2, 14);
    for (const s of [-1, 1]) {
        let p = 'ad';
        for (const z of [106, 95, 82.5, 69, 57]) {
            const k = 'a' + s + z;
            crwN(k, s * 3.4, z, 14, p);
            p = k;
        }
    }
    crwL('a-1106', 'a1106');
    crwL('a-182.5', 'a182.5');
    crwL('a-157', 'a157');
    {
        let p = null;
        for (const z of [-47, -38, -28, -20, -11, -2, 8.2]) {
            const k = 'b' + z;
            crwN(k, 0, z, 8, ...(p ? [p] : []));
            p = k;
        }
    }
    for (const s of [-1, 1]) {
        const q = s > 0 ? 'r' : 'l';
        crwN('e' + q, s * 1.72, 10.3, 8, 'b8.2');
        crwN('f' + q, s * 1.72, 23.8, 0, 'e' + q);
        crwN('g' + q, s * 1.8, 27.6, 0, 'f' + q);
        crwN('h' + q, s * 1.8, 32.6, 0, 'g' + q);
        crwN('i' + q, s * 2.9, 36.2, 0, 'h' + q);
        crwN('j' + q, s * 2.9, 41.6, 0, 'i' + q);
    }
    crwL('hr', 'hl');
    crwL('gr', 'gl');
    crwN('r1', 0.9, 49.5, 0, 'jr', 'jl');
    crwN('r2', 0.9, 57.5, 0, 'r1');
    crwN('r3', 0, 61.6, 0, 'r2');
    crwN('r4', 0, 66, 0, 'r3');
    crwN('r5', 0, 88, 0, 'r4');
    crwN('d0', 0, 95.2, 0, 'r5');
    crwN('d1', -5.6, 96.3, 0, 'd0');
    crwN('d2', -5.6, 103, 0, 'd1');
    crwN('d3', -3, 105, 0, 'd2');
    crwN('d4', -3, 117.3, 0, 'd3');
    crwN('d5', -4.5, 121.5, 0, 'd4');
    crwN('d6', -4, 123.6, 0, 'd5');
    crwN('d7', 0, 125.4, 0, 'd6');
    crwN('d8', 0, 130.3, 0, 'd7');
    crwN('dw', -12, 99, 0, 'd1', 'd2');
    crwN('ow', -24, 99, 0, 'dw');
    crwN('de', 8, 96, 0, 'd0');
    crwN('dx', 19, 99, 0, 'de');
    crwN('oe', 22.2, 96.4, 0, 'dx');
    crwN('of', 31, 96.2, 0, 'oe');
    for (const s of [-1, 1])
        for (const x of [9, 30]) {
            const k = (q) => 't' + q + '_' + s * x;
            crwN(k(0), s * x, 132.6, 0);
            for (let i = 1; i <= 6; i++) {
                const e = CR.zt + 6 * (i - 1),
                    h = -2.1 * (i - 1);
                crwN('s' + k(i), s * x, e, h, k(i - 1));
                crwN(k(i), s * x, e + 3.3, h - 2.1, 's' + k(i));
            }
        }
    for (let i = 0; i <= 6; i++) {
        crwL('t' + i + '_-30', 't' + i + '_-9');
        crwL('t' + i + '_-9', 't' + i + '_9');
        crwL('t' + i + '_9', 't' + i + '_30');
    }
    crwL('d8', 't0_-9');
    crwL('d8', 't0_9');
    for (const x of [-30, -9, 9, 30]) {
        crwN('u' + x, x, 184.6, -12.6, 't6_' + x);
    }
    crwL('u-30', 'u-9');
    crwL('u-9', 'u9');
    crwL('u9', 'u30');
    crwN('v-', -15, 194.4, -12.6, 'u-9', 'u-30');
    crwN('v+', 12, 194.4, -12.6, 'u9', 'u30', 'v-');
    crwN('c0', -36.6, 146.4, -4.2, 't2_-30');
    crwN('c1', -43, 146.4, -4.2, 'c0');
    crwN('c2', -49.3, 146.4, -4.2, 'c1');
    crwN('c3', -49.3, 152.9, -4.2, 'c2');
    crwN('c4', -52.4, 152.7, -4.2, 'c3');
    crwN('c5', -52.4, 146.5, -4.2, 'c4');
    crwN('q0', 36.8, 146.4, -4.2, 't2_30');
    crwN('q1', 42.5, 144.2, -4.2, 'q0');
    crwN('m0', -36.8, 158.4, -8.4, 't4_-30');
    crwN('m1', -42.5, 160.8, -8.4, 'm0');
    crwN('m2', -42.5, 167.4, -8.4, 'm1');
    crwN('m3', -38, 167.1, -8.4, 'm2');
    crwN('w0', 36.8, 158.4, -8.4, 't4_30');
    crwN('w1', 45, 159.6, -8.4, 'w0');
    crwN('w2', 55.5, 159.6, -8.4, 'w1');
    crwN('w3', 45, 168.5, -8.4, 'w1');
    crwN('x0', -37, 181.4, -12.6, 'u-30', 't6_-30');
    crwN('x1', -50, 183, -12.6, 'x0');
    crwN('x2', -62, 183, -12.6, 'x1');
    crwN('x3', -75, 183, -12.6, 'x2');
    crwN('y0', 36.8, 179, -12.6, 'u30', 't6_30');
    crwN('y1', 48, 179, -12.6, 'y0');
    crwN('y2', 59, 179, -12.6, 'y1');
}

function crwZ(p) {
    return p.h > 11.5 ? 'A' : p.z < 24 && p.h > -1 ? 'B' : 'H';
}

function crwClear(a, b) {
    const d = Math.hypot(a.x - b.x, a.z - b.z),
        n = Math.ceil(d / 0.7);
    for (let i = 1; i < n; i++) {
        const t = i / n;
        if (arkWalk(AK.x + a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, 0.12, AK.y1 + a.h + (b.h - a.h) * t + 0.02))
            return false;
    }
    return true;
}

function crwNear(p) {
    const k = 'N' + Math.round(p.x * 2) + '_' + Math.round(p.z * 2) + '_' + Math.round(p.h);
    if (crw.nc && crw.nc[k]) return crw.nc[k];
    const L = Object.values(CRW_N)
        .filter((n) => Math.abs(n.h - p.h) < 0.8)
        .map((n) => [Math.hypot(n.x - p.x, n.z - p.z), n])
        .sort((a, b) => a[0] - b[0])
        .slice(0, 6);
    let r = L.length ? L[0][1] : CRW_N.d8;
    for (const [, n] of L)
        if (crwClear(p, n)) {
            r = n;
            break;
        }
    if (!crw.nc || Object.keys(crw.nc).length > 600) crw.nc = {};
    return (crw.nc[k] = r);
}

function crwPath(a, b) {
    if (Math.abs(a.h - b.h) < 0.3 && Math.hypot(a.x - b.x, a.z - b.z) < 9 && crwClear(a, b)) return [a, b];
    const s = crwNear(a),
        e = crwNear(b),
        D = {},
        P = {},
        Q = new Set([s.k]);
    D[s.k] = 0;
    while (Q.size) {
        let u = null;
        for (const k of Q) if (u === null || D[k] < D[u]) u = k;
        Q.delete(u);
        if (u === e.k) break;
        for (const [v, d] of CRW_N[u].to) {
            const w = D[u] + d;
            if (D[v] === undefined || w < D[v] - 1e-6) {
                D[v] = w;
                P[v] = u;
                Q.add(v);
            }
        }
    }
    const o = [b];
    for (let k = e.k; k; k = P[k]) {
        o.unshift(CRW_N[k]);
        if (k === s.k) break;
    }
    o.unshift(a);
    while (
        o.length > 3 &&
        Math.abs(o[0].h - o[2].h) < 0.3 &&
        Math.hypot(o[0].x - o[2].x, o[0].z - o[2].z) < 14 &&
        crwClear(o[0], o[2])
    )
        o.splice(1, 1);
    while (o.length > 3) {
        const n = o.length;
        if (Math.abs(o[n - 1].h - o[n - 3].h) < 0.3 && crwClear(o[n - 1], o[n - 3])) o.splice(n - 2, 1);
        else break;
    }
    return o;
}
const crwDk = (k, i, d) => [CMR_DESK[i] + d, CR.zt + 6 * k - 1.7, -2.1 * k, 0, 'type'],
    CRW_H = Math.PI / 2,
    CRW_BOOTH = [5.05, 32.75, 0, -CRW_H, 'stand'];
const CRW_POST = {
    1: [[-5.8, 133.2, 0, 0, 'guard'], crwDk(1, 5, -1)],
    2: [[-5.8, 133.2, 0, 0, 'guard'], crwDk(1, 5, 1)],
    3: [crwDk(1, 4, -1), crwDk(1, 4, 1)],
    11: [crwDk(2, 5, -1)],
    12: [crwDk(2, 5, 1)],
    13: [[-45.6, 158.6, -8.4, -CRW_H, 'type'], crwDk(4, 4, 1)],
    14: [crwDk(3, 3, -1), [-41.8, 168.4, -8.4, 0, 'work'], [14, 172.6, -12.6, 0, 'work']],
    15: [crwDk(3, 7, 1), crwDk(3, 7, -1), [48, 177.3, -12.6, Math.PI, 'work']],
    16: [[-36.3, 167.85, -8.4, 0, 'type'], crwDk(4, 6, -1)],
    21: [
        [5.8, 133.2, 0, 0, 'guard'],
        [0, 185.5, -12.6, Math.PI, 'guard'],
    ],
    22: [CRW_BOOTH],
    23: [CRW_BOOTH],
    24: [[2.9, 130.9, 0, Math.PI, 'guard']],
    25: [
        [-20, 132, 0, 0, 'guard'],
        [0, 72, 0, 0, 'guard'],
        [48, 179.3, -12.6, CRW_H, 'guard'],
        [-58, 186, -12.6, 0, 'guard'],
        [0, -28, 8, 0, 'guard'],
    ],
    31: [
        [40.5, 154.05, -8.4, 0, 'craft'],
        [45, 169, -8.4, 0, 'note'],
        [47.5, 154.05, -8.4, 0, 'craft'],
    ],
    32: [
        [-49.3, 195.3, -12.6, 0, 'work'],
        [-58.5, 177.1, -12.6, Math.PI, 'work'],
        [-74.5, 195.3, -12.6, 0, 'note'],
    ],
    33: [
        [-61.2, 195.3, -12.6, 0, 'work'],
        [-50.5, 177.1, -12.6, Math.PI, 'work'],
    ],
    34: [
        [40.5, 162.25, -8.4, 0, 'craft'],
        [51.1, 154.15, -8.4, Math.PI, 'work'],
    ],
    35: [
        [49.1, 162.25, -8.4, 0, 'craft'],
        [59.5, 157.8, -8.4, CRW_H, 'note'],
    ],
    41: [[31, 96.3, 0, 0, 'note'], crwDk(1, 6, -1)],
    42: [
        [-4.9, 32.9, 0, CRW_H, 'guard'],
        [-7, 95.6, 0, CRW_H, 'note'],
    ],
    43: [
        [-42.6, 175.6, -12.6, Math.PI, 'work'],
        [-36.4, 199, -12.6, 0, 'note'],
        [31.6, 131, 0, CRW_H, 'work'],
    ],
    44: [
        [-31.8, 131, 0, -CRW_H, 'work'],
        [-43, 144.6, -4.2, Math.PI, 'work'],
        [43, 171.5, -8.4, 0, 'work'],
    ],
    51: [
        [-12, 131.4, 0, CRW_H, 'mop'],
        [0.9, 52, 0, 0, 'mop'],
        [0, -8, 8, 0, 'mop'],
        [-20, 187, -12.6, CRW_H, 'mop'],
        [-43, 147.4, -4.2, CRW_H, 'mop'],
        [44, 146, -4.2, CRW_H, 'mop'],
    ],
    52: [
        [-52.2, 146.5, -4.2, CRW_H, 'cook'],
        [-52.6, 143, -4.2, -CRW_H, 'cook'],
    ],
};
const CRW_EAT = [];
for (const x of [-38.4, -42.8, -47.2])
    for (const z of [142.2, 150.8])
        for (const d of [-0.95, 0, 0.95])
            for (const s of [-1, 1]) CRW_EAT.push([x + d, z + s * 0.82, -4.2, s > 0 ? Math.PI : 0, 'eat']);
const CRW_SMK = [-3.6, -2.2, -0.8, 0.8, 2.2, 3.6]
    .map((x) => [x, -47.6, 8, 0, 'smoke'])
    .concat([0, 1, 2, 3, 4, 5].map((i) => [-77, 180.6 + i * 1.1, -12.6, CRW_H, 'smoke']));
const CRW_TALK = [
    [-20, 133.4, 0],
    [20, 133.4, 0],
    [-30.5, 151, -4.2],
    [-36.5, 184, -12.6],
    [30, 163, -8.4],
    [0, 79, 0],
    [-43, 145.8, -4.2],
    [20, 187.5, -12.6],
    [45, 166.8, -8.4],
    [0, -20, 8],
];
const CRW_PAIR = [
    [11, 12],
    [13, 16],
    [2, 15],
    [32, 31],
    [34, 35],
    [3, 42],
    [43, 44],
    [14, 51],
    [1, 41],
    [33, 12],
    [25, 14],
];
function crwSpan(c, T) {
    const day = 86400,
        J = 9 * 3600,
        d0 = Math.floor((T + J) / day) * day - J,
        j = CRW.filter((q) => q.sh === c.sh).indexOf(c);
    let L = [-1, 0, 1].map((k) => {
        const a = d0 + k * day + c.sh[0] * 3600,
            b = d0 + k * day + c.sh[1] * 3600;
        return { a: a, b: b, D: a - 120 * (1 + (j % 3)), E: b + 60 * (5 + 2 * (j % 3)) };
    });
    const at = (t) => L.find((s) => t > s.D - 130 && t < s.b),
        A = crw.allT,
        B = crw.all ? Infinity : crw.endT;
    if (A && T > A && T < B + 900) {
        const s = at(A);
        let D = s ? s.D : 0;
        if (!s) {
            const o = CRW.filter((q) => q !== c && q.i < c.i).length % 6;
            D = Math.ceil((A + 50) / 120) * 120 + 120 * Math.floor((c.i + o) / 12);
        }
        if (B === Infinity) return { a: s ? s.a : D + 62, b: Infinity, D: D, E: Infinity };
        const e = at(B);
        if (e) return { a: e.a, b: e.b, D: D, E: e.E };
        const E = Math.ceil((B + 200) / 120) * 120 + 60 + 120 * (c.i % 3);
        if (T < E + 400) return { a: D, b: B, D: D, E: E };
    }
    return L.find((s) => T > s.D - 130 && T < s.E + 200) || null;
}

function crwTrain(c, l) {
    const s = l ? -1 : 1,
        k = c.i,
        car = [0, -1, 1][Math.floor(k / 6) % 3],
        dz = car * 17 + (k < 18 ? [-1.1, 1.1, -3.3, 3.3, -2.2, 2.2] : [-4.4, 4.4, -5.5, 5.5, -6.6, 6.6])[k % 6],
        dr = car * 17 + (dz - car * 17 < 0 ? -4.25 : 4.25);
    return { s: s, dz: dz, dr: dr, lx: s * 8.2, yaw: -s * CRW_H };
}

function crwSeatAt(c, l, st) {
    const q = crwTrain(c, l),
        z = ST[st].zc,
        h = ST[st].h;
    return {
        seat: { x: q.lx, z: z + q.dz, h: h },
        aisle: { x: q.s * 7.3, z: z + q.dz, h: h },
        in: { x: q.s * 7.3, z: z + q.dr, h: h },
        out: { x: q.s * 4.5, z: z + q.dr, h: h },
        yaw: q.yaw,
    };
}

function crwPlan(c, T) {
    const S = crwSpan(c, T);
    if (!S) return null;
    if (cmr.al === 2 && cmr.alT && (T < S.D + 62 || T > S.b) && T > cmr.alT && cmr.alT > S.D - 130)
        T = cmr.alT + 0.001 * 0;
    if (T < S.D - 27) {
        const q = crwSeatAt(c, 0, 'A'),
            w = [q.out.x - 0.6 - (c.i % 3) * 0.5, q.out.z + (c.i % 2 ? 0.5 : -0.5), 14, CRW_H, 'wait'];
        return { k: 'i0' + S.D, at: w, t0: S.D - 130, from: CRW_N.ad };
    }
    if (T < S.D + 62) {
        const q = crwSeatAt(c, 0, 'A');
        return {
            k: 'i1' + S.D,
            at: [q.seat.x, q.seat.z, 14, q.yaw, 'ride'],
            t0: S.D - 27 + (c.i % 6) * 0.9,
            via: [q.out, q.in, q.aisle, q.seat],
            tr: 0,
            D: S.D,
        };
    }
    if (T > S.E + 62) {
        const q = crwSeatAt(c, 1, 'A');
        return T > S.E + 62 + 90
            ? null
            : {
                  k: 'o3' + S.E,
                  at: [0, 111.3, 14, 0, 'gone'],
                  t0: S.E + 62 + (c.i % 6) * 0.9,
                  pre: [q.seat, q.aisle, q.in, q.out],
              };
    }
    if (T > S.E - 27) {
        const q = crwSeatAt(c, 1, 'B');
        return {
            k: 'o2' + S.E,
            at: [q.seat.x, q.seat.z, 8, q.yaw, 'ride'],
            t0: S.E - 27 + (c.i % 6) * 0.9,
            via: [q.out, q.in, q.aisle, q.seat],
            tr: 1,
            D: S.E,
        };
    }
    if (T > S.b) {
        const q = crwSeatAt(c, 1, 'B');
        return {
            k: 'o1' + S.E,
            at: [q.out.x + 0.6 + (c.i % 3) * 0.5, q.out.z + (c.i % 2 ? 0.5 : -0.5), 8, -CRW_H, 'wait'],
            t0: S.b,
        };
    }
    const t1 = S.D + 62 + (c.i % 6) * 0.9,
        q = crwSeatAt(c, 0, 'B'),
        pre = T < t1 + 300 ? { pre: [q.seat, q.aisle, q.in, q.out] } : null,
        n = c.n,
        P = CRW_POST[n],
        hr = (((T / 3600 + 9) % 24) + 24) % 24,
        W = (k, at, t0) => {
            const o = { k: k, at: at, t0: Math.max(t0, t1) };
            if (pre && t0 <= t1) o.pre = pre.pre;
            return o;
        };
    if (cmr.al === 2) {
        const G = {
            21: [0, 184.8, -12.6, Math.PI, 'guard'],
            22: CRW_BOOTH,
            23: CRW_BOOTH,
            24: [2.9, 130.9, 0, Math.PI, 'guard'],
            25: [-31, 177.5, -12.6, -CRW_H, 'guard'],
        };
        return Object.assign(W('e', G[n] || P[0], cmr.alT), { run: 1 });
    }
    if (cmr.al === 1) return W('y', P[0], cmr.alT || t1);
    if (n === 22 || n === 23 || (n === 25 && hr >= 6 && hr < 11))
        return W('p0', P === CRW_POST[25] ? CRW_BOOTH : P[0], t1);
    const K = Math.floor(T / 360),
        K0 = K * 360;
    let after = 0;
    for (const [i, p] of CRW_PAIR.entries()) {
        if (!p.includes(n) || crwH(i, K, 5) > 0.3) continue;
        const o = CRW_OF[p[0] === n ? p[1] : p[0]],
            s2 = crwSpan(o, T);
        if (
            !s2 ||
            K0 < s2.D + 300 ||
            K0 + 210 > s2.b ||
            K0 < t1 + 240 ||
            (o.n === 25 && hr < 11) ||
            CRW_PAIR.some((q, j) => j < i && (q.includes(n) || q.includes(o.n)) && crwH(j, K, 5) <= 0.3)
        )
            continue;
        if (T < K0 + 210) {
            const e = CRW_TALK[Math.floor(crwH(i, K, 9) * CRW_TALK.length)],
                s = p[0] === n ? -1 : 1;
            return Object.assign(W('c' + i + '_' + K, [e[0] + s * 0.62, e[1], e[2], -s * CRW_H, 'talk'], K0), {
                chat: [i, K, K0, p[0] === n ? 0 : 1],
            });
        }
        after = K0 + 210;
        break;
    }
    const L = (n === 25 ? 110 : 250) + ((n * 37) % 5) * 30,
        k = Math.floor((T + n * 97) / L),
        t0 = Math.max(after, k * L - n * 97),
        r = crwH(n, k, 1),
        r2 = crwH(n, k, 2);
    if (T > t1 + 120 && n !== 52 && n !== 24) {
        if (c.sm && r < 0.13) {
            const j = CRW.filter((q) => q.sm).indexOf(c);
            return W('s' + k, CRW_SMK[(r2 < 0.5 ? 0 : 6) + (j % 6)], t0);
        }
        if (r > 0.88) return W('m' + k, CRW_EAT[(c.i * 7) % CRW_EAT.length], t0);
        if (c.sh === CRW_SH.n && r > 0.78) return W('z' + k, [37 + 2.7 * (c.i % 5), 140.05, -4.2, 0, 'sleep'], t0);
    }
    return W('p' + k, P[Math.floor(r2 * P.length)], t0);
}

function crwLeg(a, pts, t0, v) {
    const c = [0];
    for (let i = 1; i < pts.length; i++)
        c.push(c[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z, pts[i].h - pts[i - 1].h));
    a.leg = { p: pts, c: c, t0: t0, v: v, n: c[c.length - 1] };
}
const crwP = (q) => ({ x: q[0], z: q[1], h: q[2] });
function crwStep(a, T, dt) {
    const c = a.c;
    let w = null;
    if (a.q.length) w = crwQ(a, T, dt);
    if (!w) w = crwPlan(c, T);
    if (!w) {
        a.on = false;
        a.k = '';
        a.q.length = 0;
        return;
    }
    if (w.k !== a.k) {
        let from = { x: a.x, z: a.z, h: a.h },
            t0 = T,
            cold = !a.on;
        if (cold) {
            t0 = w.t0;
            const p = w.pre
                ? null
                : w.from ||
                  (() => {
                      const q = crwPlan(c, w.t0 - 1);
                      return q ? crwP(q.at) : null;
                  })();
            from = p || (w.pre ? w.pre[w.pre.length - 1] : crwP(w.at));
        } else if (Math.abs(T - w.t0) < 3) t0 = w.t0;
        const to = crwP(w.at),
            N =
                w.pre && (cold || T - w.t0 < 4)
                    ? w.pre.concat(crwPath(w.pre[w.pre.length - 1], to))
                    : w.via && Math.hypot(from.x - w.via[0].x, from.z - w.via[0].z) < 14
                      ? [from].concat(w.via)
                      : w.via
                        ? [w.via[w.via.length - 1]]
                        : crwPath(from, to);
        crwLeg(a, N, t0, w.run ? 4.4 : 1.55 + crwH(c.n, 3) * 0.3);
        a.k = w.k;
        a.on = true;
    }
    a.w = w;
    const g = a.leg;
    if (w.pause) g.t0 += dt;
    const d = Math.max(0, (T - g.t0) * g.v),
        at = w.at;
    a.mv = 0;
    a.ly = null;
    if (d >= g.n) {
        a.x = at[0];
        a.z = at[1];
        a.h = at[2];
        a.arr = true;
        a.yw = at[3];
        a.ps = at[4];
        if (w.tr !== undefined && T > w.D + 30) {
            const q = crwSeatAt(c, w.tr, trnDst(w.tr));
            a.x = q.seat.x;
            a.z = q.seat.z;
            a.h = q.seat.h;
        }
        if (at[4] === 'gone') a.on = false;
    } else {
        let i = 1;
        while (g.c[i] < d) i++;
        const p = g.p[i - 1],
            q = g.p[i],
            u = (d - g.c[i - 1]) / Math.max(1e-6, g.c[i] - g.c[i - 1]);
        a.x = p.x + (q.x - p.x) * u;
        a.z = p.z + (q.z - p.z) * u;
        a.h = p.h + (q.h - p.h) * u;
        a.arr = false;
        if (Math.hypot(q.x - p.x, q.z - p.z) > 0.02) a.yw = Math.atan2(q.x - p.x, q.z - p.z);
        a.ps = w.pause ? 'stand' : 'walk';
        a.mv = w.pause ? 0 : g.v;
        a.ph = (a.ph || 0) + (w.pause ? 0 : g.v * dt);
    }
}
const _cwZ = new Float32Array(20);
