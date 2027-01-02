var AK = {
    x: 55,
    y0: -28,
    y1: -64,
    hw: 1.15,
    ph: 2.7,
    p1: 37.4,
    c0: 37.6,
    c1: 40.0,
    cw: 1.25,
    dh: 0.72,
    doorH: 2.2,
    z1: 62.4,
    z2: 92,
    g1: 93.4,
    z3: 116,
    sec: 15,
    sink: 4.24,
    lv: [-28, -50, -64],
};
var ark = {
    g: [],
    built: 0,
    pass: null,
    car: null,
    cd: [],
    ld: [],
    lift: { y: AK.y0, at: 0, from: 0, to: 0, moving: false, t: 0, open: 0, want: 0, hold: 0, next: null },
    rack: { d: 0, want: 0, idle: 0, bay: null, obs: null, parts: [], w: null, seg: 1, pull: 0 },
    gate: { o: 0, was: 0, leaf: [] },
    obs: [],
    glow: null,
    face: null,
    ft: '',
    scr: null,
    sc: 0,
    core: [],
    win: null,
    tv: null,
    cd2: 0,
    floor: null,
    t: 0,
    spark: 9,
    leds: [],
    log: [],
    red: 0,
};
HQ_SPOT.push(
    [AK.x + 0.93, -26.72, AK.p1 - 0.03, [0, 0, -1]],
    [AK.x + 1.02, AK.y1 + 1.28, AK.c1 + 0.24, [0, 0, 1]],
    [AK.x - 1.0, 1.22, AK.c1 - 0.075, [0, 0, -1]],
    [AK.x, -26.55, 31.5, [0, 0, -1]]
);
function arkAt(p) {
    return p.y < -46 || (p.y < -6 && p.z > 31.3 && Math.abs(p.x - AK.x) < 3);
}

function arkHere() {
    return gameMode === 'lobby' && !!ark && player.position.y < -46 && ark.built > 0;
}

function arkIn(p) {
    return (
        p.z > AK.c0 - 0.05 &&
        p.z < AK.c1 + 0.05 &&
        Math.abs(p.x - AK.x) < AK.cw + 0.05 &&
        Math.abs(p.y - ark.lift.y) < 1.2
    );
}

function arkDown() {
    return ark.rack.d > 3.7;
}
const AK_WALK = [
    [-4.2, 40.2, 4.2, 61.6],
    [-1.15, 60, 1.15, 64],
    [-3.1, 62.6, 3.1, 86],
    [-9, 85, 9, 91.7],
    [-18.4, 94, 18.4, 104.2],
    [-6.9, 103, 6.9, 117],
    [-10.6, 116.4, 10.6, 119.5],
    [-9.6, 119, 9.6, 122.5],
    [-7.2, 122, 7.2, 125.6],
    [-21, 97.9, -17, 100.1],
    [-44, 94.4, -20.5, 113.6],
    [17, 97.9, 21, 100.1],
    [20.5, 94.4, 43.5, 113.6],
];
function arkFy(q, z) {
    return q[5] === undefined ? q[4] || 0 : q[4] + (q[5] - q[4]) * Math.max(0, Math.min(1, (z - q[1]) / (q[3] - q[1])));
}

function arkWalk(x, z, r, y) {
    const lx = x - AK.x,
        h = y - AK.y1;
    for (const o of LHF_OFF) {
        const a = lx + o[0] * r,
            b = z + o[1] * r;
        let ok = false;
        for (const q of AK_WALK)
            if (a >= q[0] && a <= q[2] && b >= q[1] && b <= q[3]) {
                const d = h - arkFy(q, b);
                if (d >= -0.5 && d < 3.2) ok = true;
                else if (d < -0.5 && d > -1.7) return true;
            }
        if (!ok && trnWalk(a, b, h)) ok = true;
        if (!ok && h > -1 && h < 3 && b > 91 && b < 94.8 && Math.abs(a) < 2.5 * ark.gate.o * ark.gate.o - 0.1)
            ok = true;
        if (!ok) return true;
    }
    for (const o of ark.obs)
        if (lx > o[0] - r && lx < o[2] + r && z > o[1] - r && z < o[3] + r && h > o[4] && h < o[5]) return true;
    return false;
}

function arkBlocked(x, z, y) {
    const r = PLAYER_RADIUS * 0.9,
        dx = Math.abs(x - AK.x),
        L = ark.lift,
        up = y > -46;
    if (up && (z < HQ.bz1 - r || dx > 3)) return null;
    if (z > AK.c0 + r - 0.001 && z < AK.c1 - r + 0.001 && Math.abs(y - L.y) < 1.2) return dx > AK.cw - r;
    const door = !L.moving && L.open > 0.75 && dx <= AK.dh - r,
        k = y > -54.5 ? 1 : 2;
    if (up)
        return z < HQ.bz1 + 0.6
            ? !arkDown() || dx > AK.hw - r
            : z < AK.p1 - r
              ? dx > AK.hw - r
              : !(L.at === 0 && door && z < AK.c0 + r + 0.001);
    if (z < AK.c1 + 0.2 + r && (k === 1 || (z > 36.9 && dx < 1.72)))
        return !(L.at === k && door && z > AK.c1 - r - 0.001);
    return arkWalk(x, z, r, y);
}

function arkGround(x, z, y) {
    return z > AK.p1 && z < AK.c1 + 0.2 && Math.abs(x - AK.x) < 1.6 && Math.abs(y - ark.lift.y) < 1.5
        ? ark.lift.y
        : y > -46
          ? AK.y0
          : arkFloorY(x - AK.x, z, y - AK.y1) + AK.y1;
}

function arkFloorY(x, z, h) {
    const t = trnFloorY(x, z, h);
    if (t !== null) return t;
    if (z > 36 && z < 93) return 0;
    let b = -99;
    for (const q of AK_WALK)
        if (x >= q[0] - 0.05 && x <= q[2] + 0.05 && z >= q[1] - 0.05 && z <= q[3] + 0.05) {
            const f = arkFy(q, z);
            if (f <= h + 0.55 && f > b) b = f;
        }
    return b < -90
        ? z > 128.5
            ? Math.abs(x) < 34
                ? cmrH(z)
                : h > -6.5
                  ? -4.2
                  : h > -10.5
                    ? -8.4
                    : CR.f
            : h < -2
              ? -4.2
              : h > 3.5
                ? 4.4
                : 0
        : b;
}

function arkCeil(p) {
    if (arkIn(p)) return ark.lift.y + 0.5;
    if (p.y > -46) return AK.y0 + 0.85;
    if (p.y > -54.5 || p.z < 40.2) {
        const t = trnCeil(p);
        if (t !== null) return t;
    }
    const h = p.y - AK.y1,
        x = p.x - AK.x,
        Y = AK.y1;
    if (p.z > 128.5) return Y + cmrCeil(h, x, p.z);
    if (p.z < AK.z1) return Y + 2.8;
    if (p.z < 93) return Y + 5;
    if (h < -1.2 && (p.z < 104.5 || Math.abs(x) < 7.2)) return Y - 2.05;
    if (x > 19.5) return Y + (h > 2.6 ? 5.9 : 1.9);
    return Y + 8.5;
}

function arkLit(p) {
    if (p.y > -46) return 0.55;
    if (trn.on) return 0.62;
    if (trnZone(p) !== 'H') return 0.34;
    const h = p.y - AK.y1,
        x = p.x - AK.x;
    if (p.z > 128.5)
        return Math.abs(x) < 34
            ? 0.3 * (1 + cmr.lq * 1.6)
            : h > -6.5
              ? 0.42
              : h > -11
                ? x > 0
                    ? 0.5
                    : 0.34
                : x > 0
                  ? 0.22
                  : 0.36;
    return h < -1.5 ? 0.34 : x > 19.5 ? 0.3 : p.z > 62 && p.z < 93 ? 0.24 : 0.42;
}

function arkOk(spot, cd) {
    if (spot === 16) return adminReal() && hq.lt.on === 1 && !ark.rack.want && ark.rack.d === 0;
    return cd === 1 || (spot === 18 && cd === 3);
}

function arkRemoteOk(id, spot, ad) {
    return spot === 16 ? lbaFrom(id) : ad || spot === 18;
}

function arkFire(spot, go) {
    if (spot === 16) {
        ark.rack.want = 1;
        ark.rack.idle = 0;
        return;
    }
    if (spot === 18) {
        trn.gate.hold = 5;
        return;
    }
    const L = ark.lift,
        f = spot === 13 ? 0 : spot === 14 ? 2 : spot === 17 ? 1 : go === 1 || go === 2 ? go : 0;
    if (L.moving) {
        if (f !== L.to) L.next = f;
    } else if (f === L.at) {
        L.want = 1;
        L.hold = 0;
    } else {
        L.next = f;
        L.want = 0;
    }
}

function arkHint(p) {
    const K = 'キーカード',
        L = ark.lift,
        near = (i, d) => {
            const s = hqSpotPos(i);
            return Math.hypot(p.x - s.x, p.z - s.z) < d;
        },
        ad = localIsAdmin;
    if (p.y > -46 && p.z < HQ.bz1) {
        if (
            adminReal() &&
            hq.lt.on &&
            hq.bank[ark.rack.seg] &&
            hq.bank[ark.rack.seg].v > 0.9 &&
            !ark.rack.want &&
            ark.rack.d === 0 &&
            ark.rack.w &&
            near(16, 1.55)
        )
            return { h: '<b>E</b> 軌道爆撃砲に手をかける', f: () => hqDo('pull', 16) };
        return null;
    }
    if (!ad) return trnHint(p);
    if (arkIn(p)) {
        if (L.moving) return null;
        const f = L.at ? 0 : 1;
        if (elv.aim && elv.aim.op === 'akem') return null;
        return {
            h: '<b>E</b> ' + K + 'をかざす<small>(' + (f ? '駅へ' : '上へ') + ')</small>',
            f: () => hqDo('tap', 15, f),
        };
    }
    const th = trnHint(p);
    if (th) return th;
    for (const [i, k] of [
        [13, 0],
        [17, 1],
        [14, 2],
    ])
        if (Math.abs(p.y - AK.lv[k]) < 2 && near(i, 1.9) && !(!L.moving && L.at === k && L.open > 0.3))
            return { h: '<b>E</b> ' + K + 'をかざす<small>(エレベーター)</small>', f: () => hqDo('tap', i) };
    if (arkPaOk()) return { h: '<b>E</b> 施設の操作盤', f: secOpenPa };
    if (
        p.y > AK.y1 - 1 &&
        p.y < AK.y1 + 2 &&
        Math.abs(p.x - AK.x - 40.9) < 1.9 &&
        Math.abs(p.z - 99.4) < 2.2 &&
        !adminState.open
    )
        return { h: '<b>E</b> 管理者パネル', f: () => setAdminPanelOpen(true) };
    return null;
}

function arkPaOk() {
    const p = player.position,
        h = p.y - AK.y1;
    if (!localIsAdmin || !arkHere()) return false;
    for (const q of [
        [0, 121.2, 0, 2.4],
        [0, AK_MAP.z, 0, 4.4],
        [0, 103.4, 4.4, 2.6],
    ])
        if (Math.abs(h - q[2]) < 1.6 && Math.hypot(p.x - AK.x - q[0], p.z - q[1]) < q[3]) return true;
    return false;
}

function arkHi(rack, f) {
    const L = ark.lift;
    if (!L.moving && !arkIn(player.position) && (f === 0 || f === 1 || f === 2)) {
        L.at = L.to = f;
        L.y = AK.lv[f];
        L.open = L.want = 0;
        L.next = null;
    }
    if (rack === 1) {
        ark.rack.want = 1;
        ark.rack.idle = 0;
        if (Math.abs(player.position.x - AK.x) > 9) ark.rack.d = AK.sink;
    }
}

function crwClapOk() {
    return lbaMe() && arkHere() && crw.a.length > 0;
}

function crwAt(fn) {
    return !!crw.g && crw.g.visible && crw.a.some((a) => a.on && fn({ x: AK.x + a.x, y: AK.y1 + a.h, z: a.z }));
}

function arkClapOk() {
    return (
        lbaMe() &&
        hq.inDeep &&
        player.position.y < -6 &&
        player.position.y > -30 &&
        player.position.x > HQ.bx - 1 &&
        player.position.x < HQ.bx1 &&
        player.position.z < HQ.bz1 + 0.5
    );
}
Object.assign(HD.fist.hands, {
    cw0R: FS_R({ fp: [-0.205, -0.175, 0.43], tp: [-0.24, 0.01, 0.38], d: [0.34, 0.66, 0.67], z: [0.2, 0.55, -0.81] }),
    cw0L: FS_R({ fp: [0.205, -0.175, 0.43], tp: [0.24, 0.01, 0.38], d: [-0.34, 0.66, 0.67], z: [-0.2, 0.55, -0.81] }),
    cw1R: FS_R({
        fp: [-0.043, -0.135, 0.455],
        tp: [-0.043, 0.05, 0.42],
        d: [0.06, 0.72, 0.69],
        z: [0.02, 0.69, -0.72],
    }),
    cw1L: FS_R({
        fp: [0.043, -0.135, 0.455],
        tp: [0.043, 0.05, 0.42],
        d: [-0.06, 0.72, 0.69],
        z: [-0.02, 0.69, -0.72],
    }),
    cwUR: FS_R({ fp: [-0.235, -0.09, 0.44], tp: [-0.29, 0.11, 0.38], d: [0.3, 0.78, 0.55], z: [0.26, 0.48, -0.84] }),
    cwUL: FS_R({ fp: [0.235, -0.09, 0.44], tp: [0.29, 0.11, 0.38], d: [-0.3, 0.78, 0.55], z: [-0.26, 0.48, -0.84] }),
    cwSR: FS_R({ fp: [-0.33, -0.19, 0.42], tp: [-0.52, 0.06, 0.26], d: [-0.52, 0.42, 0.74], z: [-0.7, 0.22, -0.68] }),
    cwSL: FS_R({ fp: [0.33, -0.19, 0.42], tp: [0.52, 0.06, 0.26], d: [0.52, 0.42, 0.74], z: [0.7, 0.22, -0.68] }),
    cwFR: FS_R({ fp: [-0.215, -0.235, 0.4], tp: [-0.23, -0.09, 0.33], d: [0.05, 0.3, 0.95], z: [-0.92, 0.36, -0.06] }),
    cwFL: FS_R({ fp: [0.215, -0.235, 0.4], tp: [0.23, -0.09, 0.33], d: [-0.05, 0.3, 0.95], z: [-0.92, -0.36, 0.06] }),
});
Object.assign(HD.fist.clips, {
    clapOn: {
        dur: 5.1,
        gun: [
            [0, null],
            [5.1, null],
        ],
        R: [
            [0, '='],
            [0.3, 'cwFR'],
            [0.42, 'cw0R'],
            [0.52, 'cwFR'],
            [0.8, 'cw0R'],
            [0.9, 'cw1R', 'I'],
            [1.02, 'cw1R'],
            [1.32, 'cwUR', 'O'],
            [1.62, 'cwUR'],
            [1.73, 'cw1R', 'I'],
            [2.24, 'cw1R'],
            [3.15, 'cwSR', 'S'],
            [4.35, 'cwSR'],
            [5.02, 'grip'],
        ],
        L: [
            [0, '='],
            [0.32, 'cwFL'],
            [0.44, 'cw0L'],
            [0.54, 'cwFL'],
            [0.8, 'cw0L'],
            [0.9, 'cw1L', 'I'],
            [1.02, 'cw1L'],
            [1.32, 'cwUL', 'O'],
            [1.62, 'cwUL'],
            [1.73, 'cw1L', 'I'],
            [2.24, 'cw1L'],
            [3.15, 'cwSL', 'S'],
            [4.35, 'cwSL'],
            [5.02, 'left'],
        ],
        ev: [
            [0.03, 'cloth'],
            [0.4, 'cloth'],
            [0.9, '@clap', [0, 0.1, -0.55, 0, 0, 0]],
            [1.73, '@clap2', [0, 0.14, -0.8, 0, 0, 0]],
            [2.3, 'cloth'],
            [4.42, 'cloth'],
        ],
    },
    clapOff: {
        dur: 1.75,
        gun: [
            [0, null],
            [1.75, null],
        ],
        R: [
            [0, '='],
            [0.3, 'cw0R'],
            [0.39, 'cw1R', 'I'],
            [0.6, 'cw0R', 'O'],
            [0.7, 'cw1R', 'I'],
            [1.05, 'cw1R'],
            [1.68, 'grip'],
        ],
        L: [
            [0, '='],
            [0.3, 'cw0L'],
            [0.39, 'cw1L', 'I'],
            [0.6, 'cw0L', 'O'],
            [0.7, 'cw1L', 'I'],
            [1.05, 'cw1L'],
            [1.68, 'left'],
        ],
        ev: [
            [0.03, 'cloth'],
            [0.39, '@clap', [0, 0.08, -0.5, 0, 0, 0]],
            [0.7, '@clap2', [0, 0.12, -0.7, 0, 0, 0]],
        ],
    },
});
{
    const D = HD.fist,
        was = D.event;
    D.event = (n, st, mesh) => {
        if (n !== '@clap' && n !== '@clap2') return was(n, st, mesh);
        const p = mesh.position;
        arkSnd('clap', { x: p.x, y: p.y + 1.4, z: p.z }, 60, n === '@clap2' ? 1.1 : 0.9);
        if (n === '@clap2' && mesh === player && arkClapOk()) {
            hqLightSet(st.clip === 'clapOn');
            broadcastEvent('hq', null, { hq: 'lt,' + hq.lt.on });
        } else if (n === '@clap2' && mesh === player && crwClapOk()) crwClap();
        return true;
    };
    const F = INSP_OF.fist,
        start = F.start,
        on = F.on,
        look = () => hdOf(player) === 'fist' && /^clap/.test(hdState(player).clip || '');
    F.on = () => on() || look();
    F.start = () => {
        const cw = crwClapOk();
        if (!arkClapOk() && !cw) return start();
        const st = hdState(player);
        if (st.clip || hdBusy('fist')) return;
        const c = cw || hq.lt.on ? 'clapOff' : 'clapOn';
        hdPlay(player, c);
        broadcastFireEvent('fist', { ins: cw || hq.lt.on ? 3 : 2 });
    };
}
