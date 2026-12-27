// ===== 2階 警備フロア(廊下・警備ロボの格納庫・爆発物処理室・没収品の保管庫・コントロールセンター。監視モニターは管理者だけが入れるコントロールセンターにある)と館内放送 =====
// 床の高さ5.2・天井9.4。放送と設備の状態は、サーバーのルールで管理者しか書けない rooms/_global/ghosts/{pa,ctl} を通す(ルールの変更は不要)
const SEC = { y: 5.2, top: 9.4, wx: 26, dz: 10, path: 'rooms/_global/ghosts', maxSec: 30, rate: 12000 };
// [名前, 位置, 見る先, 描く時に出す階(1=2階, 2=屋上)]
const SEC_CAMS = [
    ['広間', [-9.9, 8.72, -10.4], [3.5, 0.5, 9], 0],
    ['スポーン', [-7.6, 4.22, 21.2], [5, 0.9, 6], 0],
    ['ポッド通路 手前', [-8.2, 7.62, 27], [3, -1, 44], 0],
    ['ポッド通路 奥', [8.2, 7.62, 90], [-2.5, -1, 72], 0],
    ['武器庫', [29.1, 4.7, 12.6], [19.5, 0.6, 3], 0],
    ['射撃場前・大窓', [13.3, 4.24, -3.6], [3, 0.6, -11.5], 0],
    ['2階 廊下', [25.5, 9.32, 8.9], [18.6, 5.9, 10.6], 1],
    ['屋上', [18.6, 13.22, 11.5], [25, 10.2, 1], 2],
];
// ホーン型スピーカー: [x, y, z, 向きx, 向きy, 向きz, 階]
const SEC_HORNS = [
    [-11.2, 12.5, -11.5, 0.75, -0.45, 0.65, 0],
    [14.6, 12.5, 21.5, -0.75, -0.45, -0.65, 0],
    [14.6, 12.5, -11.5, -0.7, -0.45, 0.7, 0],
    [-9.6, 11.2, 24.6, 0.6, -0.4, 0.8, 0],
    [9.6, 11.2, 58.8, -0.8, -0.4, 0.45, 0],
    [-9.6, 11.2, 92.6, 0.6, -0.4, -0.8, 0],
    [15.8, 3.75, -3.6, 0.75, -0.35, 0.65, 0],
    [29.5, 3.75, 13.4, -0.75, -0.35, -0.65, 0],
    [25.6, 8.9, 11.3, -0.85, -0.4, -0.4, 1],
    [15.9, 8.9, -3.5, 0.6, -0.4, 0.75, 1],
    [29.5, 8.9, 13.5, -0.5, -0.4, -0.8, 1],
    [18.35, 12.7, 8.7, 0.85, -0.3, -0.45, 2],
];
const SEC_BOTS = [
    [16.45, 3.75, 1],
    [16.45, 5.45, 1],
    [16.45, 7.15, 1],
    [21.5, 3.75, -1],
    [21.5, 5.45, -1],
];
const sec = {
    built: false,
    group: null,
    doorPart: null,
    open: 0,
    hold: 0,
    led: 0,
    ledT: 0,
    card: null,
    cardT: 0,
    lampMat: null,
    cam: 0,
    camCd: 0,
    watch: {},
    camSent: 0,
    rts: [],
    big: null,
    bigMat: null,
    pc: null,
    acc: 0,
    bigAcc: 0,
    next: 0,
    ov: null,
    ovKey: '',
    stat: null,
    statT: 0,
    domeLed: null,
    t: 0,
    mats: [],
    paOpen: false,
    el: null,
    clip: null,
    clipName: '',
    ref: null,
    refT: 0,
    firstPa: true,
    paId: 0,
    pa: null,
    sub: null,
    horn: null,
    ctl: { al: 0, dk: 0, st: 0, sp: 0, lg: 0, bg: 0, lk: 0, fw: 0, cf: 0, cd: 0, lc: 0 },
    siren: 0,
    fw: null,
    fwT: 99,
    beacon: null,
    tint: '',
};
// ---- ホーン型スピーカー: 四角く広がるラッパ+中の芯+後ろの丸い胴+コの字の金具 ----
function hgrHorn(x, y, z, dx, dy, dz) {
    const d = new THREE.Vector3(dx, dy, dz).normalize(),
        s = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(),
        u = new THREE.Vector3().crossVectors(s, d),
        C = 0xe4e5dc,
        D = 0xb9bbb2;
    const P = (a, b, c) => [
            x + d.x * a + s.x * b + u.x * c,
            y + d.y * a + s.y * b + u.y * c,
            z + d.z * a + s.z * b + u.z * c,
        ],
        R = [
            [0.12, 0.075, 0.075],
            [0.24, 0.12, 0.1],
            [0.36, 0.2, 0.145],
            [0.47, 0.31, 0.205],
        ],
        K = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
        ];
    for (let i = 0; i < 3; i++)
        for (let k = 0; k < 4; k++) {
            const a = R[i],
                b = R[i + 1],
                m = K[k],
                n = K[(k + 1) % 4];
            hgrQuad(
                P(a[0], m[0] * a[1], m[1] * a[2]),
                P(a[0], n[0] * a[1], n[1] * a[2]),
                P(b[0], n[0] * b[1], n[1] * b[2]),
                P(b[0], m[0] * b[1], m[1] * b[2]),
                [C, 0xd2d4ca, 0xeceee6, 0xd2d4ca][k]
            );
        }
    for (let k = 0; k < 4; k++) {
        const a = R[3],
            m = K[k],
            n = K[(k + 1) % 4],
            o = 1.09;
        hgrQuad(
            P(a[0], m[0] * a[1], m[1] * a[2]),
            P(a[0], n[0] * a[1], n[1] * a[2]),
            P(a[0] - 0.015, n[0] * a[1] * o, n[1] * a[2] * o),
            P(a[0] - 0.015, m[0] * a[1] * o, m[1] * a[2] * o),
            0xf4f5ef
        );
    } // 口のふち
    const ring = (a, r, b, q, c) => {
        for (let i = 0; i < 12; i++) {
            const g = (i / 12) * 6.2832,
                h = ((i + 1) / 12) * 6.2832;
            hgrQuad(
                P(a, Math.cos(g) * r, Math.sin(g) * r),
                P(a, Math.cos(h) * r, Math.sin(h) * r),
                P(b, Math.cos(h) * q, Math.sin(h) * q),
                P(b, Math.cos(g) * q, Math.sin(g) * q),
                c
            );
        }
    };
    ring(-0.2, 0.1, 0.14, 0.115, C);
    ring(-0.2, 0, -0.2, 0.1, D);
    ring(-0.03, 0.122, 0.0, 0.122, D);
    ring(0.1, 0.07, 0.34, 0.05, 0xd8dad0);
    ring(0.34, 0.05, 0.36, 0.0, 0x2a3040);
    for (const k of [-1, 1]) hgrBeam(P(-0.02, k * 0.13, 0), P(-0.12, k * 0.13, -0.2), 0.02, 0.05, 0x9a9c96);
    hgrBeam(P(-0.12, -0.14, -0.2), P(-0.12, 0.14, -0.2), 0.05, 0.02, 0x9a9c96);
    hgrBeam(P(-0.12, 0, -0.2), P(-0.34, 0, -0.12), 0.05, 0.05, 0x9a9c96);
    hgrBeam(P(-0.2, 0.05, 0.02), P(-0.4, 0.08, 0.16), 0.02, 0.02, 0x5c5f66);
}
// ---- 部屋の形 ----
function hgrBuildSec() {
    const Y = SEC.y,
        T = SEC.top,
        F = lobbyHF,
        down = F.data;
    F.mid = F.data = new Uint8Array(F.w * F.h).fill(254);
    for (const [a, b, c, d] of [
        [15.55, 2.75, 22.4, 8.2],
        [18.2, 8.4, 26, 11.6],
        [19.25, 8, 20.75, 8.75],
        [22.75, -3.8, 26.5, 8.1],
        [26.25, -3.8, 29.8, 13.8],
        [25.75, 9.25, 26.5, 10.75],
    ])
        hgrHf(a, b, c, d, Y);
    const spots = [
        [20.4, T, 10, 0.9, 60, 1.5],
        [24, T, 10, 0.9, 60, 1.5],
        [19, T, 5.4, 0.8, 60, 1.5],
        [18.9, T, -0.7, 0.95, 60, 1.5],
        [24.6, T, 5, 0.85, 60, 1.5],
        [28, T, 11, 0.85, 60, 1.5],
        [28, T, 5, 0.85, 60, 1.5],
        [26.2, T, 0, 0.85, 60, 1.5],
        [22.2, T, 12.8, 0.4, 60, 1.5],
    ];
    const g = hgrCapture(
        () => {
            const S = { seg: 0.9 },
                w = (x0, z0, x1, z1, c, y0, y1) =>
                    hgrBox(x0, Y + (y0 || 0), z0, x1, y1 === undefined ? T : Y + y1, z1, c, S),
                LW = 0xe3e7f1,
                CW = 0x55617f,
                DW = 0x3a4460;
            elvFront(Y, T, 0xdfe3ee);
            // 床と天井
            for (const [a, b, c, d, f, k] of [
                [15.3, -4, 22.6, 8.3, 0x363e55, 0x2d3448],
                [18.2, 8.3, 26.1, 11.7, 0x8f95aa, 0xb9bfd0],
                [18.2, 11.7, 26.1, 14, 0x5d6479, 0x596178],
                [22.6, -4, 26.1, 8.3, 0x4c5874, 0x3d4760],
                [26.1, -4, 30, 14, 0x4c5874, 0x3d4760],
            ]) {
                hgrBox(a, Y - 0.2, b, c, Y, d, f, { seg: 1, skip: 'y-' });
                hgrBox(a, T, b, c, T + 0.1, d, k, { seg: 1.2, skip: 'y+' });
            }
            // 廊下と格納庫・コントロールセンターの間の壁
            w(15.4, 8.24, 19.3, 8.4, LW);
            w(20.7, 8.24, 22.9, 8.4, LW);
            w(19.3, 8.24, 20.7, 8.4, LW, 2.45);
            w(22.9, 8.24, 25.7, 8.4, LW, 0, 0.95);
            w(22.9, 8.24, 25.7, 8.4, LW, 2.85);
            w(25.7, 8.24, 26, 8.4, LW);
            for (const [a, b, c, d, y0, y1] of [
                [19.2, 8.15, 19.32, 8.45, 0, 2.55],
                [20.68, 8.15, 20.8, 8.45, 0, 2.55],
                [19.2, 8.15, 20.8, 8.45, 2.43, 2.55],
                [22.85, 8.2, 25.75, 8.44, 0.9, 0.98],
                [22.85, 8.2, 25.75, 8.44, 2.82, 2.9],
                [22.85, 8.2, 22.93, 8.44, 0.9, 2.9],
                [24.27, 8.22, 24.33, 8.42, 0.9, 2.9],
                [25.67, 8.2, 25.75, 8.44, 0.9, 2.9],
            ])
                w(a, b, c, d, HC.steelD, y0, y1);
            w(15.4, 8.18, 19.3, 8.25, DW);
            w(20.7, 8.18, 22.45, 8.25, DW);
            w(19.3, 8.18, 20.7, 8.25, DW, 2.45); // 格納庫側の内張り。入口の穴は空ける
            hgrBox(18.2, Y, 8.4, 19.2, Y + 0.12, 8.43, HC.steelD);
            hgrBox(20.8, Y, 8.4, 26, Y + 0.12, 8.43, HC.steelD);
            // つきあたりの壁と、管理者の扉の枠
            w(26, 8.24, 26.16, 9.2, CW);
            w(26, 10.8, 26.16, 14, CW);
            w(26, 9.2, 26.16, 10.8, CW, 2.45);
            for (const z of [9.08, 10.78]) w(25.93, z, 26.22, z + 0.14, 0x2a3147, 0, 2.57);
            w(25.93, 9.08, 26.22, 10.92, 0x2a3147, 2.43, 2.57);
            for (let i = 0; i < 10; i++)
                hgrQuad(
                    [25.925, Y + 2.6, 9.1 + i * 0.18],
                    [25.925, Y + 2.6, 9.19 + i * 0.18],
                    [25.925, Y + 2.72, 9.27 + i * 0.18],
                    [25.925, Y + 2.72, 9.18 + i * 0.18],
                    0xffc21e,
                    0,
                    true
                );
            hgrBox(18.4, Y, 9.94, 25.9, Y + 0.012, 10.06, 0x35c8ff, { glow: true });
            w(22.44, -4, 22.6, 8.24, DW); // 格納庫・処理室とコントロールセンターの間
            // 外まわり
            w(15.4, -4, 15.5, 8.24, DW);
            w(15.5, -4, 22.44, -3.9, DW);
            w(29.9, -4, 30, 14, CW);
            w(26.16, 13.9, HQ.dx0, 14, CW);
            w(HQ.dx1, 13.9, 30, 14, CW);
            hgrBox(HQ.dx0, Y + 2.45, 13.9, HQ.dx1, T, 14, CW, { seg: 0.9 });
            w(18.2, 13.9, 26, 14, 0x767e95);
            w(18.1, 11.7, 18.2, 14, 0x767e95);
            w(22.6, -4, 23.3, -3.9, CW);
            w(29.5, -4, 30, -3.9, CW);
            w(23.3, -4, 29.5, -3.9, CW, 0, 0.95);
            w(23.3, -4, 29.5, -3.9, CW, 3.35);
            for (const x of [23.3, 25.35, 27.4, 29.45]) w(x - 0.05, -4.02, x + 0.05, -3.84, HC.steelD, 0.9, 3.4);
            w(23.25, -4.02, 29.55, -3.84, HC.steelD, 0.9, 0.98);
            w(23.25, -4.02, 29.55, -3.84, HC.steelD, 3.32, 3.4);
            // 灯り
            for (const [x, z, a, b] of [
                [20.4, 10, 1.1, 0.16],
                [24, 10, 1.1, 0.16],
                [28, 11, 0.16, 1.0],
                [28, 5, 0.16, 1.2],
                [26.2, 0, 1.4, 0.16],
            ]) {
                hgrBox(x - a, T - 0.05, z - b, x + a, T - 0.01, z + b, 0xffffff, { glow: true });
                hgrHalo(x, T - 0.07, z, a + 0.6, b + 0.6, 0.25);
            }
            for (const [x0, z0, x1, z1] of [
                [15.52, 2.68, 15.56, 8.16],
                [22.62, -3.86, 22.66, 8.2],
                [29.84, -3.86, 29.88, 13.88],
            ])
                hgrBox(x0, Y + 0.02, z0, x1, Y + 0.06, z1, 0x2fd6ff, { glow: true });
            // 警備ロボの格納庫(手前): 充電台に5台。頭と目は別に作って動かす
            for (const q of SEC_BOTS) secBot(q[0], q[1], q[2]);
            for (const x of [16.75, 21.2]) hgrBox(x - 0.03, Y, 2.9, x + 0.03, Y + 0.012, 8.1, 0xffc21e, { glow: true });
            hgrToolbox(21.85, Y, 7.5, 0.9, 0.5, 0.7, HC.navy);
            hgrHf(21.3, 7.0, 22.4, 8.1, null);
            // 爆発物処理室(奥): 分厚い壁と防爆ガラスの向こう。入れない
            hgrBox(15.5, Y, 2.3, 22.44, Y + 0.9, 2.64, 0x4a546e, { seg: 0.8 });
            w(15.5, 2.3, 22.44, 2.64, 0x4a546e, 2.95);
            hgrBox(15.5, Y + 0.86, 2.26, 22.44, Y + 0.96, 2.68, HC.steelD);
            hgrBox(15.5, Y + 2.89, 2.26, 22.44, Y + 2.99, 2.68, HC.steelD);
            for (const x of [15.6, 17.8, 20.1, 22.34])
                hgrBox(x - 0.09, Y + 0.9, 2.24, x + 0.09, Y + 2.95, 2.7, HC.steelD);
            for (let i = 0; i < 23; i++) {
                const x = 15.55 + i * 0.3;
                hgrQuad(
                    [x, Y + 0.62, 2.655],
                    [x + 0.15, Y + 0.62, 2.655],
                    [x + 0.27, Y + 0.8, 2.655],
                    [x + 0.12, Y + 0.8, 2.655],
                    0xffc21e,
                    0,
                    true
                );
            }
            for (let i = 0; i < 28; i++) {
                const a = (i / 28) * 6.2832,
                    b = ((i + 1) / 28) * 6.2832,
                    k = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
                hgrQuad(
                    [19 + k[0] * 1.25, Y + 0.013, -0.6 + k[1] * 1.25],
                    [19 + k[2] * 1.25, Y + 0.013, -0.6 + k[3] * 1.25],
                    [19 + k[2] * 1.45, Y + 0.013, -0.6 + k[3] * 1.45],
                    [19 + k[0] * 1.45, Y + 0.013, -0.6 + k[1] * 1.45],
                    i % 2 ? 0xffc21e : 0x1a1f2c,
                    0,
                    i % 2 === 1
                );
            }
            hgrCyl(19, Y, -0.6, 0.85, 0.78, 0.72, 0x5c6780, 20);
            hgrCyl(19, Y + 0.72, -0.6, 0.9, 0.9, 0.08, 0x2f384e, 20);
            hgrBox(18.62, Y + 0.8, -0.86, 19.38, Y + 0.84, -0.34, 0x8a92a6);
            for (const [z, y] of [
                [-0.74, 0.91],
                [-0.6, 0.91],
                [-0.46, 0.91],
                [-0.67, 1.03],
                [-0.53, 1.03],
            ]) {
                hgrBeam([18.72, Y + y, z], [19.28, Y + y, z], 0.12, 0.12, 0xc8262f);
                for (const x of [18.7, 19.3])
                    hgrBeam([x - 0.015, Y + y, z], [x + 0.015, Y + y, z], 0.09, 0.09, 0xe9d8b0);
            }
            for (const x of [18.82, 19.18]) hgrBox(x - 0.025, Y + 0.84, -0.82, x + 0.025, Y + 1.1, -0.38, 0x1a1d26);
            hgrBox(18.84, Y + 1.09, -0.72, 19.16, Y + 1.14, -0.42, 0x232836);
            hgrBox(18.84, Y + 0.9, -0.39, 19.16, Y + 1.1, -0.33, 0x232836);
            hgrBeam([18.84, Y + 1.13, -0.6], [18.66, Y + 1.0, -0.6], 0.02, 0.02, 0xffc21e);
            hgrBeam([19.16, Y + 1.13, -0.55], [19.34, Y + 1.0, -0.62], 0.02, 0.02, 0x35c8ff);
            hgrBeam([19.16, Y + 1.13, -0.66], [19.34, Y + 0.95, -0.72], 0.02, 0.02, 0x2ee86a);
            hgrCyl(17.3, Y, -1.0, 0.42, 0.36, 0.2, 0x2f384e, 14);
            hgrCyl(17.3, Y + 0.2, -1.0, 0.24, 0.2, 0.62, 0xe8862a, 14); // アームの台
            hgrBox(17.0, Y, 0.6, 18.0, Y + 0.74, 1.3, 0x6d7488, { seg: 0.6 });
            hgrBox(16.95, Y + 0.74, 0.55, 18.05, Y + 0.8, 1.35, 0x9aa2b6);
            for (const [x, c] of [
                [17.2, 0xc8262f],
                [17.4, 0xc8262f],
                [17.8, 0x35c8ff],
            ])
                hgrBox(x - 0.07, Y + 0.8, 0.8, x + 0.07, Y + 0.92, 1.1, c);
            hgrCyl(21.4, Y, -2.7, 0.62, 0.62, 1.0, 0x39455f, 18);
            hgrCyl(21.4, Y + 1.0, -2.7, 0.66, 0.5, 0.22, 0x6d7488, 18);
            hgrCyl(21.4, Y + 1.22, -2.7, 0.12, 0.12, 0.1, 0xffc21e, 10);
            hgrCrate(16.2, Y, -3.2, 0.9, 0.7, 0.8, 0x34425f, false);
            hgrCrate(16.25, Y + 0.7, -3.2, 0.6, 0.5, 0.6, 0xc0622c, false);
            for (let z = 0; z < 5; z++) hgrBox(21.5, Y + 0.1 + z * 0.5, 0.2, 22.4, Y + 0.14 + z * 0.5, 1.9, 0x6d7488);
            for (const z of [0.2, 1.84]) hgrBox(21.5, Y, z, 21.56, Y + 2.16, z + 0.06, 0x4a546e);
            for (const [y, z, c] of [
                [0.64, 0.6, 0x2f7bff],
                [0.64, 1.3, 0xffc21e],
                [1.14, 0.9, 0xc0622c],
                [1.64, 0.6, 0x34425f],
                [1.64, 1.4, 0xb9c2d8],
            ])
                hgrBox(21.65, Y + y, z - 0.2, 22.2, Y + y + 0.28, z + 0.2, c);
            // 没収品の保管庫: 金網の向こうは、今は空っぽ
            hgrBox(18.2, Y, 11.66, 26, Y + 0.45, 11.74, 0x6d7488);
            hgrBox(18.2, Y + 3.0, 11.66, 26, Y + 3.1, 11.76, HC.steelD);
            w(18.2, 11.66, 26, 11.76, 0x6d7488, 3.1);
            for (let x = 18.2; x <= 26.01; x += 1.56)
                hgrBox(x - 0.04, Y + 0.45, 11.66, x + 0.04, Y + 3.0, 11.74, HC.steelD);
            for (let i = 0; i < 52; i++) {
                const x = 18.2 + i * 0.156;
                hgrQuad(
                    [x - 0.007, Y + 0.45, 11.7],
                    [x + 0.007, Y + 0.45, 11.7],
                    [x + 0.007, Y + 3.0, 11.7],
                    [x - 0.007, Y + 3.0, 11.7],
                    0xaab2c6,
                    0,
                    true
                );
            }
            for (let i = 1; i < 17; i++)
                hgrQuad(
                    [18.2, Y + 0.45 + i * 0.156, 11.7],
                    [26, Y + 0.45 + i * 0.156, 11.7],
                    [26, Y + 0.464 + i * 0.156, 11.7],
                    [18.2, Y + 0.464 + i * 0.156, 11.7],
                    0xaab2c6,
                    0,
                    true
                );
            // 監視モニターの机(東の壁に向く)と椅子
            hgrBox(26.75, Y + 0.7, 1.6, 27.65, Y + 0.76, 7.6, 0x7d8698, { seg: 0.8 });
            hgrBox(27.45, Y, 1.7, 27.6, Y + 0.7, 7.5, 0x2a3044);
            for (const z of [1.7, 4.55, 7.4]) hgrBox(26.85, Y, z, 27.45, Y + 0.7, z + 0.1, 0x2a3044);
            hgrHf(26.7, 1.6, 27.7, 7.6, Y + 0.8);
            for (const z of [2.7, 4.6, 6.5]) {
                hgrBox(27.0, Y + 0.765, z - 0.26, 27.2, Y + 0.785, z + 0.26, 0x20263a);
                for (let i = 0; i < 9; i++)
                    for (let j = 0; j < 3; j++)
                        hgrBox(
                            27.02 + j * 0.06,
                            Y + 0.785,
                            z - 0.24 + i * 0.055,
                            27.06 + j * 0.06,
                            Y + 0.795,
                            z - 0.2 + i * 0.055,
                            0xc9cede,
                            { skip: 'y-' }
                        );
                secStool(25.65, z, 1);
            }
            // コントロールセンター: 窓に向いた操作卓・椅子・機械の棚
            hgrBox(23.5, Y + 0.72, -2.7, 29.2, Y + 0.78, -1.5, 0x8a93a8, { seg: 0.8 });
            hgrBox(23.6, Y, -2.6, 29.1, Y + 0.72, -2.1, 0x2a3044);
            hgrQuad(
                [23.5, Y + 0.78, -2.1],
                [29.2, Y + 0.78, -2.1],
                [29.2, Y + 1.12, -2.55],
                [23.5, Y + 1.12, -2.55],
                0x39435c
            );
            hgrBox(23.5, Y + 0.78, -2.7, 29.2, Y + 1.12, -2.55, 0x39435c);
            hgrBox(23.5, Y + 0.7, -1.52, 29.2, Y + 0.74, -1.48, 0x2fd6ff, { glow: true });
            hgrHf(23.4, -2.8, 29.3, -1.4, Y + 0.9);
            secStool(26.35, -0.65, 0, -1);
            hgrBeam([26.75, Y + 0.78, -1.8], [26.7, Y + 1.12, -1.75], 0.025, 0.025, 0x1c2230);
            hgrBeam([26.71, Y + 1.1, -1.76], [26.62, Y + 1.2, -1.6], 0.055, 0.055, 0x1c2230);
            hgrBox(26.62, Y + 0.78, -1.9, 26.88, Y + 0.81, -1.7, 0x1c2230); // マイク
            for (const z of [1.2, 3.4, 5.6]) {
                hgrBox(22.62, Y, z - 0.9, 23.47, Y + 2.3, z + 0.9, 0x232a3d, { seg: 0.8 });
                for (let i = 0; i < 7; i++)
                    for (let j = 0; j < 5; j++)
                        hgrBox(
                            23.47,
                            Y + 0.25 + i * 0.28,
                            z - 0.7 + j * 0.3,
                            23.49,
                            Y + 0.29 + i * 0.28,
                            z - 0.6 + j * 0.3,
                            [0x2ee86a, 0x35c8ff, 0x35c8ff, 0xff5a5a][(i * 5 + j * 3 + (z | 0)) % 4],
                            { glow: true }
                        );
                hgrHf(22.5, z - 1, 23.6, z + 1, null);
            }
            for (const h of SEC_HORNS) if (h[6] === 1) hgrHorn(h[0], h[1], h[2], h[3], h[4], h[5]);
            if (NL_XMAS) {
                hgrGarland([18.4, T - 0.35, 8.55], [22.2, T - 0.35, 8.55], 0.35, 0.11, 0.4);
                hgrGarland([22.2, T - 0.35, 8.55], [24.4, T - 0.35, 8.55], 0.35, 0.11, 0.4);
                hgrWreath(hgrFrame('x+', 18.2), 10, Y + 3.45, 0.02, 0.34);
                hgrTree(26.8, Y, 13.25, 1.8, 0.5);
            }
        },
        { spots: spots, unlit: false, floorY: Y }
    );
    F.data = down;
    g.visible = false;
    lobbyGroup.add(g);
    sec.group = g;
    const add = (geo, mat, x, y, z, par) => {
            const m = new THREE.Mesh(geo, mat);
            m.position.set(x, y, z);
            m.userData.noMerge = true;
            m.raycast = () => {};
            (par || g).add(m);
            return m;
        },
        basic = (o) => new THREE.MeshBasicMaterial(Object.assign({ toneMapped: false }, o));
    // ガラス
    const glass = new THREE.MeshBasicMaterial({
        color: 0x8fd4ff,
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    // コントロールセンターの窓は曇りガラス(中の光と人影がぼんやり分かるくらい)
    const fc = document.createElement('canvas');
    fc.width = 256;
    fc.height = 128;
    {
        const k = fc.getContext('2d');
        k.fillStyle = 'rgba(176,196,220,0.84)';
        k.fillRect(0, 0, 256, 128);
        for (let i = 0; i < 90; i++) {
            const x = (i * 97) % 256,
                y = (i * 61) % 128,
                R = 14 + ((i * 13) % 26),
                q = k.createRadialGradient(x, y, 0, x, y, R);
            q.addColorStop(0, i % 2 ? 'rgba(235,243,252,0.16)' : 'rgba(128,150,182,0.16)');
            q.addColorStop(1, 'rgba(180,200,222,0)');
            k.fillStyle = q;
            k.fillRect(0, 0, 256, 128);
        }
    }
    const frost = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(fc),
        color: 0xb4bccb,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    add(new THREE.PlaneGeometry(2.8, 1.9), frost, 24.3, Y + 1.9, 8.32);
    for (const [x, l] of [
        [16.7, 2.02],
        [18.95, 2.12],
        [21.22, 2.06],
    ])
        add(new THREE.PlaneGeometry(l, 1.95), glass, x, Y + 1.92, 2.47);
    add(new THREE.PlaneGeometry(6.2, 2.4), glass, 26.4, Y + 2.15, -3.95);
    // 文字の札
    const label = (txt, w, h, bg, fg, x, y, z, ry, sz) => {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = Math.round((512 * h) / w);
        const k = c.getContext('2d');
        k.fillStyle = bg;
        k.fillRect(0, 0, 512, c.height);
        k.fillStyle = fg;
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        k.font = 'bold ' + (sz || Math.round(c.height * 0.56)) + 'px sans-serif';
        k.fillText(txt, 256, c.height * 0.53, 490);
        add(new THREE.PlaneGeometry(w, h), basic({ map: new THREE.CanvasTexture(c) }), x, y, z).rotation.y = ry;
    };
    label('警備ロボ格納庫 / 爆発物処理室', 1.9, 0.26, '#1c2740', '#dff2ff', 20, Y + 2.74, 8.46, 0, 34);
    label('爆発物処理室  立入禁止', 2.2, 0.3, '#2a2410', '#ffe28a', 18.95, Y + 3.3, 2.66, 0, 40);
    SEC_BOTS.forEach((q, i) =>
        label(
            'SR-0' + (i + 1),
            0.42,
            0.14,
            '#0c111d',
            '#7fe0ff',
            q[2] > 0 ? 15.52 : 22.42,
            Y + 2.02,
            q[1],
            (q[2] * Math.PI) / 2
        )
    );
    secBuildLive(g, add, basic);
    label('CONTROL CENTER  関係者以外立入禁止', 2.3, 0.3, '#2a0f16', '#ffd9d9', 25.915, Y + 2.95, 10, -Math.PI / 2, 27);
    label('没収品 保管庫', 1.7, 0.3, '#2a2410', '#ffe28a', 22.1, Y + 3.32, 11.64, Math.PI);
    // 管理者の扉(上下でなく横へ2枚)とカードの読み取り機
    const leaf = (s) => {
        const q = hgrCapture(
            () => {
                hgrBox(-0.05, 0.01, 0, 0.05, 2.45, s * 0.8, 0x7f89a0, { seg: 0.5 });
                hgrBox(-0.07, 0.5, s * 0.08, 0.07, 0.62, s * 0.8, 0x3a4460);
                hgrBox(-0.07, 1.75, s * 0.08, 0.07, 1.87, s * 0.8, 0x3a4460);
                hgrBox(-0.065, 0.01, s * 0.001, 0.065, 2.45, s * 0.07, 0x2a3147);
                hgrBox(-0.06, 1.1, s * 0.25, 0.06, 1.2, s * 0.62, 0xffc21e);
            },
            { spots: [], unlit: true, floorY: 0 }
        );
        q.position.set(26.08, Y, 10);
        g.add(q);
        return q;
    };
    sec.doorPart = [leaf(-1), leaf(1)];
    add(new THREE.BoxGeometry(0.06, 0.34, 0.22), basic({ color: 0x141a28 }), 25.96, Y + 1.2, 11.2);
    add(new THREE.BoxGeometry(0.06, 0.34, 0.22), basic({ color: 0x141a28 }), 26.2, Y + 1.2, 11.2);
    sec.ledMat = basic({ color: 0xff2a2a });
    add(new THREE.BoxGeometry(0.02, 0.035, 0.14), sec.ledMat, 25.925, Y + 1.32, 11.2);
    add(new THREE.BoxGeometry(0.02, 0.035, 0.14), sec.ledMat, 26.235, Y + 1.32, 11.2);
    add(new THREE.BoxGeometry(0.03, 0.05, 1.5), sec.ledMat, 25.92, Y + 2.51, 10);
    sec.card = add(new THREE.BoxGeometry(0.012, 0.16, 0.1), basic({ color: 0xf4f7ff }), 25.88, Y + 1.15, 11.2);
    add(new THREE.BoxGeometry(0.014, 0.045, 0.1), basic({ color: 0x2f7bff }), 0, 0.04, 0, sec.card);
    sec.card.visible = false;
    const btn = (txt, col, x, y, z, op, fn, on, face) => {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const k = c.getContext('2d');
        k.fillStyle = col;
        k.fillRect(0, 0, 128, 128);
        k.strokeStyle = 'rgba(0,0,0,0.35)';
        k.lineWidth = 8;
        k.beginPath();
        k.arc(64, 64, 59, 0, 7);
        k.stroke();
        k.fillStyle = '#ffffff';
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        k.font = 'bold ' + (txt.length > 1 ? (txt.length > 2 ? 32 : 46) : 64) + 'px sans-serif';
        k.fillText(txt, 64, 67, 104);
        const m = add(
            new THREE.CircleGeometry(face ? 0.07 : 0.085, 24),
            basic({ map: new THREE.CanvasTexture(c) }),
            x,
            y,
            z
        );
        if (face) m.rotation.y = -Math.PI / 2;
        else m.rotation.x = -0.93;
        elv.btns.push({ mesh: m, op: op, f: -1, inCab: false, lit: 0, fn: fn, on: on });
        return m;
    };
    // 操作卓のボタン(管理者だけ効く)
    const cy = Y + 0.95,
        cz = -2.29;
    btn('放送', '#c9202f', 26.35, cy, cz, 'c1', secOpenPa);
    btn(
        '警報',
        '#b3541a',
        24.6,
        cy,
        cz,
        'c2',
        () => secCtl('al'),
        () => sec.ctl.al
    );
    btn(
        '消灯',
        '#34406a',
        25.0,
        cy,
        cz,
        'c3',
        () => secCtl('dk'),
        () => sec.ctl.dk
    );
    btn('花火', '#7a35b0', 27.7, cy, cz, 'c4', () => secCtl('fw'));
    btn(
        '昇降',
        '#4c5568',
        28.1,
        cy,
        cz,
        'c5',
        () => secCtl('st'),
        () => sec.ctl.st
    );
    // 手前の列: 館内の演出と設備
    [
        ['照明', '#2f7bd0', 'lc'],
        ['音楽', '#2b8a6a', 'bg'],
        ['ポッド', '#8a5a1c', 'lk'],
        ['散水', '#1f8fb8', 'sp'],
        ['低重力', '#5a3fb8', 'lg'],
        ['紙吹雪', '#c2458c', 'cf'],
        ['復旧', '#5b2230', 'rs'],
    ].forEach(([t, c, k], i) =>
        btn(
            t,
            c,
            FAC_BX[i],
            cy - 0.115,
            cz + 0.155,
            'f' + i,
            () => secCtl(k),
            k === 'lc' ? () => sec.ctl.lc : FAC_NAME[k] ? () => sec.ctl[k] : undefined
        )
    );
    // 監視モニター: 真ん中に大きいの1枚、両側に4枚ずつ
    const small = isMobileDevice(),
        rt = (w, h) =>
            new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }),
        bez = basic({ color: 0x0b0e16 });
    sec.big = small ? rt(480, 270) : rt(800, 450);
    add(new THREE.BoxGeometry(0.08, 2.4, 4.16), bez, 29.84, Y + 2.05, 4.6);
    const scr = new THREE.Group();
    g.add(scr);
    sec.screens = scr;
    const bm = add(new THREE.PlaneGeometry(4, 2.25), basic({ map: sec.big.texture }), 29.78, Y + 2.05, 4.6, scr);
    bm.rotation.y = -Math.PI / 2;
    const oc = document.createElement('canvas');
    oc.width = 800;
    oc.height = 450;
    sec.ov = { c: oc.getContext('2d'), t: new THREE.CanvasTexture(oc) };
    const om = add(
        new THREE.PlaneGeometry(4, 2.25),
        basic({ map: sec.ov.t, transparent: true, depthWrite: false }),
        29.77,
        Y + 2.05,
        4.6
    );
    om.rotation.y = -Math.PI / 2;
    om.renderOrder = 4;
    SEC_CAMS.forEach((c, i) => {
        const side = i < 4 ? 0 : 1,
            k = i % 4,
            z = 4.6 + (side ? 3.08 : -4.94) + (k % 2) * 1.86,
            y = Y + 2.62 - (k >> 1) * 1.22;
        const t = small ? rt(192, 108) : rt(288, 162);
        sec.rts.push(t);
        add(new THREE.BoxGeometry(0.06, 1.06, 1.8), bez, 29.85, y, z);
        add(new THREE.PlaneGeometry(1.7, 0.96), basic({ map: t.texture }), 29.81, y, z, scr).rotation.y = -Math.PI / 2;
        label('CAM' + (i + 1) + ' ' + c[0], 0.95, 0.13, '#0b0e16', '#bfe6ff', 29.78, y - 0.4, z - 0.36, -Math.PI / 2);
    });
    sec.pc = new THREE.PerspectiveCamera(74, 16 / 9, 0.32, 420);
    btn('◀', '#31508c', 26.92, Y + 0.79, 4.08, 'k1', () => secCamStep(-1)).rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    btn('▶', '#31508c', 26.92, Y + 0.79, 5.12, 'k2', () => secCamStep(1)).rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    for (const z of [2.7, 4.6, 6.5])
        lobbySeats.push({
            cx: 25.65,
            x: 25.68,
            z: z,
            y: Y + 0.5,
            yaw: Math.PI / 2,
            backDir: 0,
            backDirZ: 1,
            range: 1.2,
            base: Y,
            front: [-1, 0],
            cam: true,
        });
    // 操作卓の画面(今のロビーの様子)
    const sc = document.createElement('canvas');
    sc.width = 512;
    sc.height = 256;
    sec.stat = { c: sc.getContext('2d'), t: new THREE.CanvasTexture(sc) };
    for (const x of [24.2, 28.5]) {
        add(new THREE.BoxGeometry(1.3, 0.72, 0.05), bez, x, Y + 1.5, -2.66).rotation.x = -0.12;
        add(new THREE.PlaneGeometry(1.22, 0.61), basic({ map: sec.stat.t }), x, Y + 1.5, -2.62).rotation.x = -0.12;
    }
    // 丸型カメラ: 白い台座+黒い半球。ランプは1台ずつ色を変える
    const n = SEC_CAMS.length,
        inst = (geo, mat) => {
            const m = new THREE.InstancedMesh(geo, mat, n);
            m.frustumCulled = false;
            m.userData.noMerge = true;
            m.raycast = () => {};
            lobbyGroup.add(m);
            return m;
        },
        M4 = new THREE.Matrix4();
    const dome = inst(
            new THREE.SphereGeometry(0.11, 14, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0x20242f })
        ),
        base = inst(
            new THREE.CylinderGeometry(0.14, 0.135, 0.05, 18),
            new THREE.MeshBasicMaterial({ color: 0xc9ccd6 })
        ),
        led = inst(
            new THREE.SphereGeometry(0.021, 8, 6),
            new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
        );
    SEC_CAMS.forEach((c, i) => {
        const p = c[1],
            q = c[2],
            L = Math.hypot(q[0] - p[0], q[2] - p[2]);
        dome.setMatrixAt(i, M4.makeTranslation(p[0], p[1] + 0.03, p[2]));
        base.setMatrixAt(i, M4.makeTranslation(p[0], p[1] + 0.055, p[2]));
        led.setMatrixAt(
            i,
            M4.makeTranslation(p[0] + ((q[0] - p[0]) / L) * 0.125, p[1] + 0.022, p[2] + ((q[2] - p[2]) / L) * 0.125)
        );
        led.setColorAt(i, new THREE.Color(0x2a0c0c));
    });
    sec.domeLed = led;
    // 警報の赤い回転灯(ふだんは消えている)
    const bc = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.13, 10, 8),
        basic({ color: 0xff2020 }),
        SEC_HORNS.length
    );
    SEC_HORNS.forEach((h, i) => bc.setMatrixAt(i, M4.makeTranslation(h[0], h[1] - 0.45, h[2])));
    bc.frustumCulled = false;
    bc.visible = false;
    bc.userData.noMerge = true;
    bc.raycast = () => {};
    lobbyGroup.add(bc);
    sec.beacon = bc;
    // 花火(窓の外と屋上から見える)。空が明るいので、加算ではなく濃い色をそのまま塗る
    const fN = 6 * 80,
        fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fN * 3), 3));
    fg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(fN * 4), 4));
    sec.fw = new THREE.Points(
        fg,
        new THREE.PointsMaterial({
            size: 0.85,
            vertexColors: true,
            transparent: true,
            depthWrite: false,
            fog: false,
            toneMapped: false,
        })
    );
    sec.fw.frustumCulled = false;
    sec.fw.visible = false;
    sec.fw.userData.noMerge = true;
    sec.fw.raycast = () => {};
    lobbyGroup.add(sec.fw);
    sec.built = true;
}
function secStool(x, z, fx, fz) {
    // 事務椅子。fx/fz: 前の向き
    const Y = SEC.y,
        bx = -(fx || 0),
        bz = -(fz || 0);
    hgrCyl(x, Y + 0.42, z, 0.3, 0.32, 0.09, 0x2f3850, 12);
    hgrCyl(x, Y + 0.08, z, 0.035, 0.035, 0.36, 0x8a92a6, 8);
    for (let i = 0; i < 5; i++) {
        const a = i * 1.2566;
        hgrBeam([x, Y + 0.09, z], [x + Math.cos(a) * 0.3, Y + 0.05, z + Math.sin(a) * 0.3], 0.05, 0.04, 0x1c2230);
    }
    const px = x + bx * 0.32,
        pz = z + bz * 0.32;
    hgrBox(
        px - (bx ? 0.05 : 0.24),
        Y + 0.62,
        pz - (bz ? 0.05 : 0.24),
        px + (bx ? 0.05 : 0.24),
        Y + 1.2,
        pz + (bz ? 0.05 : 0.24),
        0x2f3850
    );
    hgrHf(x - 0.3, z - 0.3, x + 0.3, z + 0.3, Y + 1);
}
// ---- 警備ロボ: [x, z, 向き(+1=東 / -1=西)]。体は動かず、近くの1台だけ目が光って頭がこっちを向く ----
function secBot(x, z, d) {
    const Y = SEC.y,
        bx = (a, y0, c, b, y1, e, k, o) =>
            hgrBox(Math.min(x + a * d, x + b * d), Y + y0, z + c, Math.max(x + a * d, x + b * d), Y + y1, z + e, k, o),
        A = 0xdfe4ee,
        B = 0x3a4766,
        D = 0x1b2130;
    hgrCyl(x, Y, z, 0.62, 0.58, 0.07, 0x2f384e, 18);
    hgrCyl(x, Y + 0.07, z, 0.5, 0.5, 0.012, 0x35c8ff, 18, true);
    hgrCyl(x, Y + 0.075, z, 0.45, 0.45, 0.015, 0x4a546e, 18);
    bx(-0.82, 0, -0.3, -0.58, 1.86, 0.3, 0x2f384e);
    bx(-0.58, 0.3, -0.05, -0.565, 1.5, 0.05, 0x2ee86a, { glow: true });
    bx(-0.6, 0.95, -0.12, -0.3, 1.05, 0.12, D); // 充電の柱
    for (const k of [-1, 1]) {
        const c = k * 0.27;
        bx(-0.36, 0.09, c - 0.08, 0.36, 0.3, c + 0.08, D);
        bx(-0.26, 0.3, c - 0.075, 0.26, 0.4, c + 0.075, B);
        for (const a of [-0.24, 0, 0.24])
            bx(a - 0.06, 0.13, c + k * 0.08 - 0.012, a + 0.06, 0.26, c + k * 0.08 + 0.012, 0x7d879d);
    } // 足まわり
    bx(-0.2, 0.24, -0.19, 0.2, 0.5, 0.19, B);
    hgrCyl(x, Y + 0.5, z, 0.2, 0.33, 0.42, A, 14);
    hgrCyl(x, Y + 0.92, z, 0.33, 0.26, 0.2, A, 14);
    hgrCyl(x, Y + 0.86, z, 0.338, 0.338, 0.05, 0xffb03a, 14);
    hgrCyl(x, Y + 1.12, z, 0.12, 0.1, 0.1, D, 10);
    bx(0.27, 0.66, -0.13, 0.35, 0.84, 0.13, B);
    bx(0.35, 0.72, -0.09, 0.362, 0.78, 0.02, 0x35c8ff, { glow: true });
    for (const k of [-1, 1]) {
        hgrBox(x - 0.1, Y + 0.86, z + k * 0.4 - 0.08, x + 0.1, Y + 1.08, z + k * 0.4 + 0.08, B);
        hgrBeam([x, Y + 0.88, z + k * 0.42], [x + 0.06 * d, Y + 0.62, z + k * 0.45], 0.09, 0.09, A);
        hgrBeam([x + 0.06 * d, Y + 0.63, z + k * 0.45], [x + 0.3 * d, Y + 0.55, z + k * 0.42], 0.08, 0.08, A);
        hgrBox(x + 0.3 * d - 0.06, Y + 0.49, z + k * 0.42 - 0.06, x + 0.3 * d + 0.06, Y + 0.61, z + k * 0.42 + 0.06, D);
    }
    hgrHf(d > 0 ? 15.5 : x - 0.62, z - 0.62, d > 0 ? x + 0.62 : 22.44, z + 0.62, null);
}
