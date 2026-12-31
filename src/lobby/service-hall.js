// 位置はどれも x82 より東。床は -28(通路)と -38(扉の前と、その奥)。歩く判定は dpBlocked / dpGround、知らせは 'hq' イベントに乗せる(場所の番号 8〜12)
// 扉を動かせて、奥へ入れるのは本物の管理者だけ。扉の動きは dp.door.t(0〜DP.sec 秒)だけで決まるので、閉じる時は逆に進めるだけ
const DP = {
    y0: -28,
    y1: -38,
    x0: 82,
    x1: 88.6,
    cz: 30.2,
    hw: 0.7,
    ph: 2.15,
    lx0: 88.9,
    lx1: 91.1,
    lh: 1.1,
    dh: 0.62,
    doorH: 2.05,
    ax0: 91.4,
    ax1: 104,
    az0: 21.2,
    az1: 39.2,
    ah: 9.4,
    gw: 4.4,
    gh: 7.6,
    bx0: 106.2,
    bx1: 134,
    bz0: 15.2,
    bz1: 45.2,
    bh: 16,
    mx: 121.5,
    sec: 17.5,
    slide: 9.2,
};
HQ_SPOT.push(
    [87.9, -26.7, 30.88, [0, 0, -1]],
    [91.43, -36.7, 31.35, [1, 0, 0]],
    [90.0, 1.3, 31.27, [0, 0, -1]],
    [103.96, -36.65, 36.5, [-1, 0, 0]],
    [106.24, -36.65, 36.5, [1, 0, 0]]
);
const dp = {
    a: null,
    b: null,
    c: null,
    car: null,
    cd: [],
    ld: [],
    lift: { y: DP.y0, at: 0, from: 0, to: 0, moving: false, t: 0, open: 0, want: 0, hold: 0, next: null },
    door: { t: 0, want: 0, idle: 0, was: 0 },
    leaf: [],
    clamp: [],
    bar: [],
    wheel: null,
    beacon: [],
    dim: [],
    v: 0.05,
    lit: 0,
    eye: null,
    core: [],
    head: null,
    puff: null,
    t: 0,
    horn: 0,
    deny: 0,
    net: null,
};
function dpGap() {
    const u = Math.max(0, Math.min(1, (dp.door.t - DP.slide) / (DP.sec - DP.slide)));
    return DP.gw * u * u * (3 - 2 * u);
} // 扉が片側どれだけ開いているか
function dpIn(p) {
    return (
        p.x > DP.lx0 - 0.05 && p.x < DP.lx1 + 0.05 && Math.abs(p.z - DP.cz) < 1.15 && Math.abs(p.y - dp.lift.y) < 1.2
    );
}
function dpBlocked(x, z, y) {
    const r = PLAYER_RADIUS * 0.9,
        dz = Math.abs(z - DP.cz),
        L = dp.lift,
        up = y > -33;
    if (x < 81 || (x < 82.05 && dz > DP.hw - r)) return null;
    if (x > DP.lx0 + r - 0.001 && x < DP.lx1 - r + 0.001 && Math.abs(y - L.y) < 1.2) return dz > DP.lh - r;
    const door = !L.moving && L.open > 0.75 && dz <= DP.dh - r;
    if (up) return x < DP.x1 - r ? dz > DP.hw - r : !(L.at === 0 && door && x < DP.lx0 + r + 0.001);
    if (x < DP.ax0 + r) return !(L.at === 1 && door && x > DP.lx1 - r - 0.001);
    if (x < DP.ax1 - r)
        return !(z > DP.az0 + r && z < DP.az1 - r) || (x < 96.2 + r && (z < 25.4 + r || z > 35.4 - r) && x > 92.2 - r);
    if (!adminReal()) return true;
    if (x < DP.bx0 + r) return dz > dpGap() - r;
    return !(x < DP.bx1 - r && z > DP.bz0 + r && z < DP.bz1 - r) || Math.hypot(x - DP.mx, z - DP.cz) < 3.75 + r;
}
function dpGround(x, z, y) {
    return x > DP.x1 && x < DP.ax0 && Math.abs(y - dp.lift.y) < 1.5 ? dp.lift.y : y > -33 ? DP.y0 : DP.y1;
}
function dpCeil(p) {
    return dpIn(p)
        ? dp.lift.y + 0.5
        : p.y > -33
          ? DP.y0 + 0.28
          : p.x < DP.ax1
            ? DP.y1 + 7.4
            : p.x < DP.bx0
              ? DP.y1 + 5.6
              : DP.y1 + 14;
}
function dpLit(p) {
    return p.y > -33 ? 0.3 : p.x < DP.ax1 ? 0.55 : 0.12 + 0.7 * dp.v;
}
function dpOk(spot, cd) {
    if (spot >= 13) return arkOk(spot, cd);
    return spot === 0 || (spot >= 11 ? adminReal() : cd === 1 || spot === 9 || (spot === 10 && dp.lift.at === 1));
}
function dpRemoteOk(id, spot, ad) {
    if (spot >= 13) return arkRemoteOk(id, spot, ad);
    return spot >= 11 ? lbaFrom(id) : ad || spot === 0 || spot === 9 || (spot === 10 && dp.lift.at === 1);
}
function dpFire(spot, go) {
    if (spot >= 13) {
        arkFire(spot, go);
        return;
    }
    if (spot >= 11) {
        dp.door.want = go === 1 ? 1 : 0;
        dp.door.idle = 0;
        return;
    }
    const L = dp.lift,
        f = spot === 8 ? 0 : spot === 9 ? 1 : go === 1 ? 1 : 0;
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
function dpHint(p) {
    const K = 'キーカード',
        L = dp.lift,
        near = (i, d) => {
            const s = hqSpotPos(i);
            return Math.hypot(p.x - s.x, p.z - s.z) < d;
        };
    if (dpIn(p)) {
        if (L.moving) return null;
        const f = L.at ? 0 : 1;
        return {
            h: '<b>E</b> ' + K + 'をかざす<small>(' + (f ? '下へ' : '上へ') + ')</small>',
            f: () => hqDo('tap', 10, f),
        };
    }
    if (L.moving || !(L.at === (p.y > -33 ? 0 : 1) && L.open > 0.3))
        for (const i of [8, 9])
            if ((i === 8) === p.y > -33 && near(i, 1.7))
                return { h: '<b>E</b> ' + K + 'をかざす<small>(エレベーター)</small>', f: () => hqDo('tap', i) };
    if (p.y < -33)
        for (const i of [11, 12])
            if ((i === 11) === p.x < 105 && near(i, 1.8)) {
                const w = dp.door.want ? 0 : 1;
                return {
                    h: '<b>E</b> ' + K + 'をかざす<small>(扉を' + (w ? '開ける' : '閉じる') + ')</small>',
                    f: () => hqDo('tap', i, w),
                };
            }
    return null;
}
function dpHi(f, o, from) {
    if (f !== 0 && f !== 1) return;
    const L = dp.lift;
    if (!L.moving && !dpIn(player.position)) {
        L.at = L.to = f;
        L.y = f ? DP.y1 : DP.y0;
        L.open = L.want = 0;
        L.next = null;
    }
    if (o === 1 && lbaFrom(from)) {
        dp.door.want = 1;
        if (player.position.x < DP.ax0) dp.door.t = dp.door.was = DP.sec;
    }
}

// ---- 音: 遠くまで聞こえる機械の音 ----
function dpSnd(kind, x, z, vol) {
    const p = player.position,
        k = (vol || 1) * Math.max(0, 1 - Math.hypot(p.x - x, (p.y - DP.y1) * 2, p.z - z) / 46);
    if (k <= 0.02) return;
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime,
            out = gunAudio.destination;
        const env = (g, t0, a, d, v) => {
            g.gain.setValueAtTime(0.0001, now + t0);
            g.gain.linearRampToValueAtTime(v * k, now + t0 + a);
            g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + d);
        };
        const tone = (type, f0, f1, t0, d, v, lp) => {
            const o = ctx.createOscillator(),
                g = ctx.createGain();
            o.type = type;
            o.frequency.setValueAtTime(f0, now + t0);
            o.frequency.exponentialRampToValueAtTime(f1, now + t0 + d);
            env(g, t0, 0.006, d, v);
            if (lp) {
                const f = ctx.createBiquadFilter();
                f.type = 'lowpass';
                f.frequency.value = lp;
                o.connect(f);
                f.connect(g);
            } else o.connect(g);
            g.connect(out);
            o.start(now + t0);
            o.stop(now + t0 + d + 0.05);
        };
        const noise = (type, f0, f1, q, t0, a, d, v) => {
            const n = Math.floor(ctx.sampleRate * d),
                b = ctx.createBuffer(1, n, ctx.sampleRate),
                c = b.getChannelData(0);
            for (let i = 0; i < n; i++) c[i] = Math.random() * 2 - 1;
            const s = ctx.createBufferSource(),
                f = ctx.createBiquadFilter(),
                g = ctx.createGain();
            s.buffer = b;
            f.type = type;
            f.Q.value = q;
            f.frequency.setValueAtTime(f0, now + t0);
            f.frequency.exponentialRampToValueAtTime(f1, now + t0 + d);
            env(g, t0, a, d, v);
            s.connect(f);
            f.connect(g);
            g.connect(out);
            s.start(now + t0);
        };
        if (kind === 'clank') {
            for (const [f, v] of [
                [213, 0.2],
                [347, 0.14],
                [561, 0.1],
                [907, 0.07],
                [1483, 0.05],
            ])
                tone('triangle', f * (0.96 + Math.random() * 0.08), f * 0.94, 0, 0.5 + 60 / f, v);
            tone('sine', 92, 40, 0, 0.28, 0.6);
            noise('bandpass', 2400, 900, 0.8, 0, 0.002, 0.1, 0.7);
        } else if (kind === 'horn') {
            tone('sawtooth', 392, 392, 0, 0.42, 0.15, 1300);
            tone('sawtooth', 294, 294, 0.44, 0.46, 0.15, 1300);
        } else if (kind === 'wheel') {
            for (let i = 0; i < 15; i++) {
                const t = 0.05 + i * 0.19;
                noise('bandpass', 1500 + (i % 3) * 300, 1000, 3, t, 0.002, 0.05, 0.55);
                tone('triangle', 240, 150, t, 0.07, 0.12);
            }
            noise('lowpass', 240, 320, 1, 0, 0.3, 3.0, 0.35);
        } else if (kind === 'steam') noise('highpass', 2600, 1200, 0.5, 0, 0.04, 1.9, 0.3);
        else if (kind === 'roll') {
            const d = DP.sec - DP.slide;
            noise('lowpass', 110, 170, 1.2, 0, 0.7, d, 1.5);
            noise('bandpass', 420, 300, 1.6, 0, 1.2, d, 0.28);
            tone('sawtooth', 31, 37, 0, d, 0.3, 150);
            for (let i = 0; i < 6; i++)
                tone('sawtooth', 150 + Math.random() * 90, 120, 0.8 + i * 1.2 + Math.random() * 0.5, 0.5, 0.05, 700);
        } else if (kind === 'boom') {
            tone('sine', 74, 24, 0, 1.6, 1.1);
            noise('lowpass', 420, 60, 0.7, 0, 0.004, 1.5, 1.2);
            tone('triangle', 171, 160, 0, 1.4, 0.12);
        } else if (kind === 'lamp') {
            noise('bandpass', 1200, 900, 0.8, 0, 0.002, 0.1, 0.9);
            tone('triangle', 110, 38, 0, 0.4, 0.6);
            tone('sawtooth', 120, 120, 0.02, 0.1, 0.05);
        } else if (kind === 'wake') {
            tone('sawtooth', 42, 128, 0, 2.4, 0.22, 420);
            tone('sine', 660, 1320, 1.7, 0.5, 0.07);
            tone('sine', 1320, 1320, 2.2, 0.7, 0.06);
        } else if (kind === 'lift') {
            tone('sawtooth', 40, 52, 0, 8.4, 0.1, 170);
            noise('lowpass', 150, 190, 1, 0, 0.6, 8.6, 0.3);
        } else if (kind === 'gate') {
            noise('bandpass', 620, 420, 0.9, 0, 0.05, 0.8, 0.22);
            tone('triangle', 120, 60, 0.74, 0.14, 0.18);
        }
    } catch (e) {}
}

// ---- 形の道具: 面の表が必ず外を向くように、中心から見て並べ直す ----
function dpQ(a, b, c, d, cen, col, glow) {
    const n = [
            (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
            (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
            (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
        ],
        m = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4 - cen[i]);
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) hgrQuad(a, b, c, d, col, 0, glow);
    else hgrQuad(d, c, b, a, col, 0, glow);
}
function dpTube(p, q, r0, r1, col, n, glow) {
    // 好きな向きの円柱
    const a = new THREE.Vector3(...p),
        b = new THREE.Vector3(...q),
        d = b.clone().sub(a).normalize(),
        u = new THREE.Vector3()
            .crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0))
            .normalize(),
        v = new THREE.Vector3().crossVectors(d, u),
        N = n || 12,
        cen = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    const at = (o, r, i) => {
        const t = (i / N) * Math.PI * 2,
            c = Math.cos(t) * r,
            s = Math.sin(t) * r;
        return [o.x + u.x * c + v.x * s, o.y + u.y * c + v.y * s, o.z + u.z * c + v.z * s];
    };
    for (let i = 0; i < N; i++) {
        dpQ(at(a, r0, i), at(a, r0, i + 1), at(b, r1, i + 1), at(b, r1, i), cen, col, glow);
        dpQ(p, p, at(a, r0, i + 1), at(a, r0, i), cen, col, glow);
        dpQ(q, at(b, r1, i), at(b, r1, i + 1), q, cen, col, glow);
    }
}
// 横から見た形(前後f・高さu の並び)を、左右 s0〜s1 に伸ばした板。k で上の方を細くできる。O = 足元の中心。前は -x
function dpSlab(O, pts, s0, s1, col, inset, glow) {
    const k = inset || 0,
        sm = (s0 + s1) / 2,
        N = pts.length,
        U = pts.map((p) => p[1]),
        lo = Math.min(...U),
        hi = Math.max(...U),
        w = (u) => 1 - (k * (u - lo)) / Math.max(1e-6, hi - lo),
        P = (p, s) => [O[0] - p[0], O[1] + p[1], O[2] + sm + (s - sm) * w(p[1])],
        c = [0, 0];
    for (const p of pts) {
        c[0] += p[0] / N;
        c[1] += p[1] / N;
    }
    const cen = P(c, sm);
    for (let i = 0; i < N; i++) {
        const a = pts[i],
            b = pts[(i + 1) % N];
        dpQ(P(a, s0), P(b, s0), P(b, s1), P(a, s1), cen, col, glow);
        for (const s of [s0, s1]) dpQ(P(c, s), P(a, s), P(b, s), P(c, s), cen, col, glow);
    }
}

// ---- 通路とかご ----
function dpBuildA() {
    const F = lobbyHF,
        keep = F.data;
    F.data = new Uint8Array(F.w * F.h).fill(254);
    const g = (dp.a = new THREE.Group());
    g.userData.hqKeep = true;
    lobbyGroup.add(g);
    const Y = DP.y0,
        Z = DP.cz,
        D = DP,
        C = 0x3a4054,
        S = { seg: 0.6 };
    try {
        g.add(
            hqCap(
                () => {
                    // 通路: 灯りは奥の1つだけ。入口は壁と同じ色で、枠も印も無い
                    const a = D.x0,
                        b = D.x1,
                        z0 = Z - D.hw,
                        z1 = Z + D.hw,
                        T = Y + D.ph;
                    hgrBox(a, Y - 0.1, z0, b, Y, z1, 0x2f3445, S);
                    hgrBox(a, T, z0, b, T + 0.1, z1, 0x232838, S);
                    hgrBox(a, Y, z0 - 0.1, b, T, z0, C, S);
                    hgrBox(a, Y, z1, b, T, z1 + 0.1, C, S);
                    for (const [y, r, c] of [
                        [1.95, 0.05, 0x6d7894],
                        [1.82, 0.03, 0x8a4a2c],
                    ])
                        hgrBeam([a + 0.1, Y + y, z0 + 0.06], [b, Y + y, z0 + 0.06], r * 1.6, r * 1.6, c);
                    for (const x of [84.2, 86.4]) {
                        hgrBox(x - 0.05, Y, z0, x + 0.05, T, z0 + 0.05, 0x232838);
                        hgrBox(x - 0.05, Y, z1 - 0.05, x + 0.05, T, z1, 0x232838);
                    }
                    for (const s of [-1, 1]) hgrBox(b, Y, Z + s * D.dh, b + 0.12, T, Z + s * D.hw, 0x4c5670);
                    hgrBox(b, Y + D.doorH, z0, b + 0.12, T, z1, 0x4c5670);
                    hgrBox(b - 0.35, T - 0.05, Z - 0.3, b - 0.27, T - 0.01, Z + 0.3, 0xffb45a, { glow: true });
                },
                { spots: [[87.9, Y + 2.1, Z, 0.5, 60, 1.2]], unlit: false, floorY: Y }
            )
        );
        const X0 = D.lx0,
            X1 = D.lx1,
            z0 = Z - D.lh,
            z1 = Z + D.lh,
            W = 0x4a5268;
        dp.car = hqCap(
            () => {
                const q = { seg: 0.4 };
                hgrBox(X0 - 0.12, -0.1, z0 - 0.05, X1 + 0.12, 0.0, z1 + 0.05, 0x232838, q);
                hgrBox(X0, 2.35, z0, X1, 2.42, z1, 0x2c3244, q);
                hgrBox(X0, 0, z0 - 0.05, X1, 2.4, z0, W, q);
                hgrBox(X0, 0, z1, X1, 2.4, z1 + 0.05, W, q);
                for (const x of [X0 - 0.05, X1]) {
                    for (const s of [-1, 1]) hgrBox(x, 0, Z + s * D.dh, x + 0.05, 2.4, Z + s * D.lh, 0x59627c, q);
                    hgrBox(x, D.doorH, Z - D.dh, x + 0.05, 2.4, Z + D.dh, 0x59627c, q);
                }
                for (const z of [z0 + 0.02, z1 - 0.05])
                    for (const y of [0.12, 0.95]) hgrBox(X0, y, z, X1, y + 0.06, z + 0.03, 0xd8ab4a);
                for (let i = 0; i < 9; i++)
                    hgrQuad(
                        [X0 + 0.05 + i * 0.24, 0.006, z0 + 0.05],
                        [X0 + 0.17 + i * 0.24, 0.006, z0 + 0.05],
                        [X0 + 0.27 + i * 0.24, 0.006, z0 + 0.2],
                        [X0 + 0.15 + i * 0.24, 0.006, z0 + 0.2],
                        0xffc21e,
                        0,
                        true
                    );
                hgrBox(90 - 0.5, 2.31, Z - 0.5, 90 + 0.5, 2.35, Z + 0.5, 0xffe2b4, { glow: true });
            },
            { spots: [[90, 2.3, Z, 0.9, 60, 1]], unlit: false, floorY: 0 }
        );
        dp.car.userData.hqKeep = true;
        lobbyGroup.add(dp.car);
        hqReader(dp.car, 10).scale.setScalar(0.8);
        hqReader(g, 8).scale.setScalar(0.7);
        const leaf = (s) =>
            hqCap(() => {
                hgrBox(-0.03, 0.01, Math.min(0, s * D.dh), 0.03, D.doorH, Math.max(0, s * D.dh), 0x6d7894, {
                    seg: 0.5,
                });
                hgrBox(-0.036, 0.9, Math.min(0, s * D.dh), 0.036, 1.02, Math.max(0, s * D.dh), 0xd8842a);
                hgrBox(-0.04, 0.01, s > 0 ? 0 : -0.02, 0.04, D.doorH, s > 0 ? 0.02 : 0, 0x1a2030);
            });
        dp.mk = (x, y, par) =>
            [-1, 1].map((s) => {
                const m = leaf(s);
                m.position.set(x, y, Z);
                par.add(m);
                return m;
            });
        dp.cd = [dp.mk(X0 - 0.02, 0, dp.car), dp.mk(X1 + 0.02, 0, dp.car)];
        dp.ld[0] = dp.mk(D.x1 + 0.09, Y, g);
    } finally {
        F.data = keep;
    }
    dpLiftPose();
}
// ---- 扉の前の広間と、扉 ----
function dpBuildB() {
    const F = lobbyHF,
        keep = F.data;
    F.data = new Uint8Array(F.w * F.h).fill(254);
    const g = (dp.b = new THREE.Group());
    g.userData.hqKeep = true;
    lobbyGroup.add(g);
    const D = DP,
        Y = D.y1,
        Z = D.cz,
        T = Y + D.ah,
        S = { seg: 1.2 },
        W = 0x4c5469,
        X = D.ax1,
        haz = (x, y0, y1, za, zb) => {
            const n = Math.round(Math.abs(zb - za) / 0.5),
                h = (zb - za) / n;
            for (let i = 0; i < n; i++)
                hgrQuad(
                    [x, y0, za + h * i],
                    [x, y0, za + h * (i + 0.5)],
                    [x, y1, za + h * (i + 1)],
                    [x, y1, za + h * (i + 0.5)],
                    0xffc21e,
                    0,
                    true
                );
        };
    try {
        const sp = [
            [97.5, T - 0.3, Z, 0.75, 60, 1.6],
            [101.5, T - 0.3, Z - 5, 0.8, 60, 1.6],
            [101.5, T - 0.3, Z + 5, 0.8, 60, 1.6],
            [93.5, Y + 4.4, Z, 0.5, 60, 1.2],
        ];
        g.add(
            hqCap(
                () => {
                    hgrBox(D.ax0, Y - 0.2, D.az0, X + 2.2, Y, D.az1, 0x3b4153, S);
                    hgrBox(D.ax0, T, D.az0, X, T + 0.2, D.az1, 0x242938, S);
                    hgrBox(D.ax0, Y, D.az0 - 0.2, X, T, D.az0, W, S);
                    hgrBox(D.ax0, Y, D.az1, X, T, D.az1 + 0.2, W, S);
                    for (const s of [-1, 1])
                        hgrBox(D.ax0 - 0.2, Y, Z + s * D.dh, D.ax0, T, s < 0 ? D.az0 : D.az1, W, S);
                    hgrBox(D.ax0 - 0.2, Y + D.doorH, Z - D.dh, D.ax0, T, Z + D.dh, W, S);
                    // 壁の柱・配管・床の格子
                    for (const x of [94.6, 98.0, 101.4])
                        for (const [z, s] of [
                            [D.az0, 1],
                            [D.az1, -1],
                        ]) {
                            hgrBox(x - 0.28, Y, z, x + 0.28, T, z + s * 0.45, 0x343a4c, { seg: 1 });
                            hgrBox(x - 0.03, Y + 0.6, z + s * 0.45, x + 0.03, Y + 5.8, z + s * 0.465, 0xff4a2a, {
                                glow: true,
                            });
                        }
                    for (const [y, r, c] of [
                        [6.6, 0.17, 0x8a4a2c],
                        [7.1, 0.11, 0x7a849c],
                        [7.45, 0.11, 0x7a849c],
                    ])
                        for (const [z, s] of [
                            [D.az0, 1],
                            [D.az1, -1],
                        ])
                            dpTube([D.ax0, Y + y, z + s * 0.62], [X, Y + y, z + s * 0.62], r, r, c, 10);
                    for (const z of [Z - D.gw, Z + D.gw])
                        hgrBox(92, Y, z - 0.05, X, Y + 0.012, z + 0.05, 0xffc21e, { skip: 'y-' });
                    for (let x = 92.6; x < 103.4; x += 0.7)
                        hgrBox(x, Y, Z - 0.9, x + 0.35, Y + 0.008, Z + 0.9, 0x2b3040, { skip: 'y-' });
                    for (const z of [23.4, 37.0]) {
                        hgrCrate(94.2, Y, z, 3.6, 1.5, 3.0, 0x3f465c);
                        hgrCrate(93.6, Y + 1.5, z + 0.2, 1.8, 1.2, 1.8, 0x4d3a2c);
                    }
                    for (const [x, z] of [
                        [97.5, Z],
                        [101.5, Z - 5],
                        [101.5, Z + 5],
                    ]) {
                        hgrBox(x - 0.7, T - 0.16, z - 0.7, x + 0.7, T - 0.02, z + 0.7, 0x2a3040);
                        hgrBox(x - 0.55, T - 0.2, z - 0.55, x + 0.55, T - 0.16, z + 0.55, 0xffdfae, { glow: true });
                        hgrHalo(x, T - 0.24, z, 1.6, 1.6, 0.2);
                    }
                    // 扉の枠: 前の壁(厚い壁の中へ扉が入る)
                    const zl = Z - D.gw,
                        zr = Z + D.gw,
                        h = Y + D.gh;
                    hgrBox(X, Y, D.az0, X + 0.35, T, zl, W, S);
                    hgrBox(X, Y, zr, X + 0.35, T, D.az1, W, S);
                    hgrBox(X, h, zl, X + 0.35, T, zr, W, S);
                    for (const s of [-1, 1]) {
                        const a = Z + s * D.gw,
                            b = Z + s * (D.gw + 0.85);
                        hgrBox(X - 0.35, Y, Math.min(a, b), X + 0.35, h + 0.85, Math.max(a, b), 0x59627a, { seg: 0.9 });
                        hgrBox(
                            X - 0.42,
                            Y,
                            Math.min(a, a + s * 0.12),
                            X - 0.35,
                            h,
                            Math.max(a, a + s * 0.12),
                            0xd8842a
                        );
                    }
                    hgrBox(X - 0.35, h, zl - 0.85, X + 0.35, h + 0.85, zr + 0.85, 0x59627a, { seg: 0.9 });
                    haz(X - 0.365, h + 0.2, h + 0.65, zl, zr);
                    for (const s of [-1, 1])
                        for (let i = 0; i < 4; i++) {
                            const y = Y + 0.95 + i * 1.75,
                                z = Z + s * (D.gw + 0.45);
                            hgrBox(X - 0.72, y - 0.26, z - 0.42, X - 0.3, y + 0.26, z + 0.42, 0x2f3648);
                            dpTube([X - 0.52, y, z + s * 0.42], [X - 0.52, y, z + s * 1.0], 0.17, 0.17, 0x7a849c, 12);
                        }
                    hgrBox(X + 0.35, Y - 0.01, zl, X + 2.2, Y + 0.012, zr, 0x20242f);
                    for (const x of [X + 0.62, X + 1.72])
                        hgrBox(x - 0.05, Y, D.az0, x + 0.05, Y + 0.02, D.az1, 0x8a93a8);
                    for (const z of [zl, zr]) {
                        const s = z < Z ? -1 : 1;
                        hgrBox(X + 0.35, Y, z + s * 5.5, X + 1.95, h, z + s * 5.6, 0x1a2030);
                    }
                    hgrBox(X + 0.35, h, zl - 5.5, X + 1.95, h + 0.1, zr + 5.5, 0x2a3040);
                    hgrBox(X - 0.35, Y + 0.9, 36.1, X, Y + 1.85, 36.9, 0x2f3648);
                    hgrBox(X - 0.03, Y + 1.05, 36.25, X - 0.36, Y + 1.7, 36.75, 0x1a2030);
                },
                { spots: sp, unlit: false, floorY: Y }
            )
        );
        HQ_SPOT[11][0] = X - 0.37;
        {
            const r = hqReader(g, 11);
            r.scale.setScalar(1.25);
        }
        hqReader(g, 9);
        dp.ld[1] = dp.mk(D.ax0 - 0.09, Y, g);
        const lb = (t, w, h, bg, fg, x, y, z, ry) => hqLabel(g, t, w, h, bg, fg, x, y, z, ry);
        lb('管理者以外 立入禁止', 4.6, 0.55, '#c0241c', '#ffffff', X - 0.43, Y + D.gh + 1.32, Z, -Math.PI / 2);
        lb('B2', 1.7, 1.1, '#4c5469', '#ffb03a', D.ax0 + 0.02, Y + 3.4, Z, Math.PI / 2);
        lb('SECTOR 0', 1.6, 0.26, '#10141e', '#ff5a4a', D.ax0 + 0.02, Y + 2.55, Z, Math.PI / 2);
        // 扉の板2枚: 厚み0.9m。左の板に、真ん中の大きなハンドルが付く
        for (const s of [-1, 1]) {
            const m = hqCap(
                () => {
                    const q = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)],
                        bx = (x0, y0, a, x1, y1, b, c, o) => {
                            const [z0, z1] = q(a, b);
                            hgrBox(x0, y0, Z + z0, x1, y1, Z + z1, c, o);
                        },
                        x = X + 0.75,
                        h = Y + D.gh;
                    bx(x, Y, 0.0, x + 0.9, h, D.gw + 0.95, 0x6a7288, { seg: 0.9 });
                    for (const [a, b] of [
                        [0.25, 2.1],
                        [2.35, 4.2],
                    ])
                        for (const [y0, y1] of [
                            [0.35, 2.2],
                            [2.5, 5.0],
                            [5.3, 7.2],
                        ]) {
                            bx(x - 0.1, Y + y0, a, x, Y + y1, b, 0x59627a, { seg: 0.9 });
                            bx(x - 0.13, Y + y0 + 0.14, a + 0.14, x - 0.1, Y + y1 - 0.14, b - 0.14, 0x464e63, {
                                seg: 0.9,
                            });
                            bx(x + 0.9, Y + y0, a, x + 1.0, Y + y1, b, 0x59627a, { seg: 0.9 });
                            for (const yy of [y0 + 0.08, y1 - 0.08])
                                for (const zz of [a + 0.08, b - 0.08])
                                    bx(
                                        x - 0.15,
                                        Y + yy - 0.035,
                                        zz - 0.035,
                                        x - 0.1,
                                        Y + yy + 0.035,
                                        zz + 0.035,
                                        0xb8c0d2
                                    );
                        }
                    bx(x - 0.16, Y, 0, x, h, 0.16, 0x2a3040);
                    for (let i = 0; i < 19; i++) {
                        const y = Y + i * 0.4;
                        hgrQuad(
                            [x - 0.165, y, Z],
                            [x - 0.165, y, Z + s * 0.16],
                            [x - 0.165, y + 0.2, Z + s * 0.16],
                            [x - 0.165, y + 0.2, Z],
                            0xffc21e,
                            0,
                            true
                        );
                    }
                    bx(x - 0.14, Y + 2.28, 0.2, x - 0.1, Y + 2.42, 4.3, 0xd8842a);
                    bx(x - 0.14, Y + 5.08, 0.2, x - 0.1, Y + 5.22, 4.3, 0xd8842a);
                },
                {
                    spots: [
                        [99.5, T - 0.4, Z - 3, 0.8, 60, 0],
                        [99.5, T - 0.4, Z + 3, 0.8, 60, 0],
                    ],
                    unlit: false,
                    floorY: Y,
                }
            );
            g.add(m);
            dp.leaf.push(m);
        }
        // 留め金5つ: 合わせ目をまたぐ太い腕。根元を軸に起き上がる
        [0.75, 1.75, 5.55, 6.3, 7.05].forEach((y, i) => {
            const s = i % 2 ? 1 : -1,
                m = hqCap(
                    () => {
                        hgrBox(-0.34, -0.17, Math.min(0, -s * 1.5), -0.16, 0.17, Math.max(0, -s * 1.5), 0xa8b0c2, {
                            seg: 0.5,
                        });
                        hgrBox(
                            -0.36,
                            -0.1,
                            Math.min(-s * 0.3, -s * 1.2),
                            -0.34,
                            0.1,
                            Math.max(-s * 0.3, -s * 1.2),
                            0xd8842a
                        );
                        dpTube([-0.38, 0, 0], [-0.1, 0, 0], 0.25, 0.25, 0x39425a, 14);
                        hgrBox(-0.36, -0.24, -s * 1.5 - 0.12, -0.1, 0.24, -s * 1.5 + 0.12, 0x39425a);
                    },
                    { spots: [[-4, 6, 0, 0.8, 60, 0]], unlit: false, floorY: -4 }
                );
            m.position.set(X + 0.75, Y + y, s * 0.75);
            dp.leaf[s < 0 ? 0 : 1].add(m);
            m.position.z += Z;
            dp.clamp.push({ m: m, s: s });
        });
        {
            const m = (dp.wheel = hqCap(
                () => {
                    const N = 28;
                    for (let i = 0; i < N; i++) {
                        const a = (i / N) * 6.2832,
                            b = ((i + 1) / N) * 6.2832;
                        dpTube(
                            [-0.3, Math.sin(a) * 1.0, Math.cos(a) * 1.0],
                            [-0.3, Math.sin(b) * 1.0, Math.cos(b) * 1.0],
                            0.085,
                            0.085,
                            i % 7 < 2 ? 0xd8842a : 0xb8c0d2,
                            8
                        );
                    }
                    for (let i = 0; i < 6; i++) {
                        const a = (i / 6) * 6.2832;
                        dpTube([-0.26, 0, 0], [-0.3, Math.sin(a), Math.cos(a)], 0.07, 0.05, 0x8a93a8, 8);
                    }
                    dpTube([-0.36, 0, 0], [-0.05, 0, 0], 0.28, 0.42, 0x39425a, 18);
                    dpTube([-0.39, 0, 0], [-0.36, 0, 0], 0.13, 0.13, 0xff5a2a, 14, true);
                },
                { spots: [[-4, 6, 0, 0.9, 60, 0]], unlit: false, floorY: -4 }
            ));
            m.position.set(X + 0.72, Y + 3.72, Z);
            dp.leaf[0].add(m);
        }
        // 左右の太い棒8本
        for (const s of [-1, 1])
            for (let i = 0; i < 4; i++) {
                const m = hqCap(
                    () => {
                        dpTube([0, 0, s * 0.5], [0, 0, -s * 1.0], 0.12, 0.12, 0xd2d8e6, 14);
                        dpTube([0, 0, -s * 0.86], [0, 0, -s * 1.02], 0.17, 0.17, 0xd8842a, 14);
                    },
                    { spots: [[-4, 6, 0, 0.9, 60, 0]], unlit: false, floorY: -4 }
                );
                m.position.set(X - 0.52, Y + 0.95 + i * 1.75, Z + s * (D.gw + 0.1));
                g.add(m);
                dp.bar.push({ m: m, s: s, z: m.position.z, i: i });
            }
        // 回る警告灯と、管理者でない人に見える赤い線
        for (const s of [-1, 1]) {
            const m = hqMat({ color: 0x3a1408 }),
                b = hqAdd(g, new THREE.CylinderGeometry(0.16, 0.2, 0.3, 14), m, X - 0.45, Y + D.gh + 1.05, Z + s * 5.0),
                h = hqAdd(
                    g,
                    new THREE.PlaneGeometry(4.5, 4.5),
                    new THREE.MeshBasicMaterial({
                        map: dpSoft(),
                        color: 0x000000,
                        blending: THREE.AdditiveBlending,
                        transparent: true,
                        depthWrite: false,
                        fog: false,
                    }),
                    X - 0.55,
                    Y + D.gh + 1.05,
                    Z + s * 5.0
                );
            h.rotation.y = -Math.PI / 2;
            dp.beacon.push([m, h]);
        }
        const n = (dp.net = new THREE.Group());
        n.visible = false;
        g.add(n);
        for (let i = 0; i < 13; i++)
            hqAdd(
                n,
                new THREE.BoxGeometry(0.02, 0.025, D.gw * 2),
                new THREE.MeshBasicMaterial({
                    color: 0xff2a1a,
                    blending: THREE.AdditiveBlending,
                    transparent: true,
                    depthWrite: false,
                    toneMapped: false,
                }),
                X - 0.1,
                Y + 0.25 + i * 0.58,
                Z
            );
        dpPuffBuild();
        g.add(dp.puff.m);
    } finally {
        F.data = keep;
    }
    dpDoorPose();
    dpLiftPose();
}
let _dpSoft = null;
function dpSoft() {
    return (
        _dpSoft ||
        (_dpSoft = hqTex(64, 64, (k) => {
            k.fillStyle = '#000';
            k.fillRect(0, 0, 64, 64);
            const g = k.createRadialGradient(32, 32, 0, 32, 32, 32);
            g.addColorStop(0, '#fff');
            g.addColorStop(0.35, '#6a6a6a');
            g.addColorStop(1, '#000');
            k.fillStyle = g;
            k.fillRect(0, 0, 64, 64);
        }))
    );
}

// ---- ホコリと蒸気: 黒地の絵の足し算。1回の描画にまとめる ----
const DP_PUFF = 130,
    _dpM = new THREE.Matrix4(),
    _dpC = new THREE.Color(),
    _dpS = new THREE.Vector3(),
    _dpP = new THREE.Vector3();
function dpPuffBuild() {
    const m = new THREE.InstancedMesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
            map: dpSoft(),
            color: 0xffffff,
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            fog: false,
            side: THREE.DoubleSide,
        }),
        DP_PUFF
    );
    m.frustumCulled = false;
    m.raycast = () => {};
    m.userData.noMerge = true;
    m.renderOrder = 5;
    _dpM.makeScale(0, 0, 0);
    for (let i = 0; i < DP_PUFF; i++) {
        m.setMatrixAt(i, _dpM);
        m.setColorAt(i, _dpC.setRGB(0, 0, 0));
    }
    m.visible = false;
    dp.puff = { m: m, L: [], n: 0 };
}
function dpPuff(x, y, z, vx, vy, vz, life, r, grow, k, tint) {
    const P = dp.puff;
    if (!P) return;
    const o = {
        x: x,
        y: y,
        z: z,
        vx: vx,
        vy: vy,
        vz: vz,
        t: 0,
        life: life,
        r: r,
        g: grow,
        k: k,
        c: tint || [1, 0.84, 0.66],
    };
    if (P.L.length < DP_PUFF) P.L.push(o);
    else P.L[P.n++ % DP_PUFF] = o;
}
function dpPuffTick(dt) {
    const P = dp.puff;
    if (!P || (!P.L.length && !P.m.visible)) return;
    P.L = P.L.filter((o) => (o.t += dt) < o.life);
    P.m.visible = P.L.length > 0;
    const q = camera.quaternion;
    for (let i = 0; i < DP_PUFF; i++) {
        const o = P.L[i];
        if (!o) {
            _dpM.makeScale(0, 0, 0);
            P.m.setMatrixAt(i, _dpM);
            continue;
        }
        const d = Math.exp(-1.5 * dt);
        o.vx *= d;
        o.vz *= d;
        o.vy *= d;
        o.x += o.vx * dt;
        o.y = Math.max(DP.y1 + 0.1, o.y + o.vy * dt);
        o.z += o.vz * dt;
        const u = o.t / o.life,
            a = Math.min(1, u * 6) * (1 - u) * (1 - u) * o.k,
            r = o.r + o.g * Math.sqrt(u);
        P.m.setMatrixAt(i, _dpM.compose(_dpP.set(o.x, o.y, o.z), q, _dpS.set(r, r, r)));
        P.m.setColorAt(i, _dpC.setRGB(a * o.c[0], a * o.c[1], a * o.c[2]));
    }
    P.m.instanceMatrix.needsUpdate = true;
    P.m.instanceColor.needsUpdate = true;
}

function dpBuildC() {
    const F = lobbyHF,
        keep = F.data;
    F.data = new Uint8Array(F.w * F.h).fill(254);
    const g = (dp.c = new THREE.Group());
    g.userData.hqKeep = true;
    lobbyGroup.add(g);
    const D = DP,
        Y = D.y1,
        Z = D.cz,
        T = Y + D.bh,
        X = D.bx0,
        S = { seg: 1.8 },
        W = 0x555d74,
        M = D.mx,
        dim = (q) => {
            q.traverse((m) => {
                if (m.material) dp.dim.push(m.material);
            });
            return q;
        };
    try {
        const sp = [];
        for (const x of [111, 121.5, 130]) for (const z of [Z - 8, Z, Z + 8]) sp.push([x, Y + 11.5, z, 3.6, 150, 1.2]);
        g.add(
            dim(
                hqCap(
                    () => {
                        hgrBox(X, Y - 0.2, D.bz0, D.bx1, Y, D.bz1, 0x434a5e, S);
                        hgrBox(X, T, D.bz0, D.bx1, T + 0.2, D.bz1, 0x1c202c, S);
                        hgrBox(X, Y, D.bz0 - 0.2, D.bx1, T, D.bz0, W, S);
                        hgrBox(X, Y, D.bz1, D.bx1, T, D.bz1 + 0.2, W, S);
                        hgrBox(D.bx1, Y, D.bz0, D.bx1 + 0.2, T, D.bz1, W, S);
                        const a = Z - D.gw,
                            b = Z + D.gw;
                        hgrBox(X - 0.3, Y, D.bz0, X, T, a, W, S);
                        hgrBox(X - 0.3, Y, b, X, T, D.bz1, W, S);
                        hgrBox(X - 0.3, Y + D.gh, a, X, T, b, W, S);
                        hgrBox(X, Y + 0.9, 36.1, X + 0.03, Y + 1.85, 36.9, 0x2f3648);
                        for (const x of [110.5, 116, 127, 132])
                            for (const [z, s] of [
                                [D.bz0, 1],
                                [D.bz1, -1],
                            ]) {
                                hgrBox(x - 0.45, Y, z, x + 0.45, T, z + s * 0.8, 0x3a4153, { seg: 1.6 });
                                hgrBox(x - 0.05, Y + 0.8, z + s * 0.8, x + 0.05, Y + 9, z + s * 0.82, 0xff6a2a, {
                                    glow: true,
                                });
                            }
                        for (const z of [22.7, 30.2, 37.7]) {
                            hgrBox(D.bx1 - 0.7, Y, z - 0.45, D.bx1, T, z + 0.45, 0x3a4153, { seg: 1.6 });
                        }
                        // 2段目の足場と、横に並んだ配管
                        for (const [z, s] of [
                            [D.bz0, 1],
                            [D.bz1, -1],
                        ]) {
                            const q = [Math.min(z, z + s * 2.2), Math.max(z, z + s * 2.2)];
                            hgrBox(X, Y + 6.4, q[0], D.bx1, Y + 6.6, q[1], 0x2f3546, S);
                            for (const h of [7.1, 7.65])
                                hgrBeam([X, Y + h, z + s * 2.15], [D.bx1, Y + h, z + s * 2.15], 0.06, 0.06, 0xd8ab4a);
                            for (let x = X + 1; x < D.bx1; x += 2)
                                hgrBeam([x, Y + 6.6, z + s * 2.15], [x, Y + 7.65, z + s * 2.15], 0.05, 0.05, 0xd8ab4a);
                            dpTube([X, Y + 10.5, z + s * 0.9], [D.bx1, Y + 10.5, z + s * 0.9], 0.3, 0.3, 0x8a4a2c, 12);
                            dpTube(
                                [X, Y + 11.3, z + s * 0.8],
                                [D.bx1, Y + 11.3, z + s * 0.8],
                                0.18,
                                0.18,
                                0x7a849c,
                                10
                            );
                        }
                        for (const x of [111, 121.5, 130]) {
                            hgrBox(x - 0.25, T - 0.9, D.bz0, x + 0.25, T - 0.2, D.bz1, 0x2f3546, { seg: 3 });
                            for (const z of [Z - 8, Z, Z + 8]) {
                                hgrBox(x - 1.2, T - 1.3, z - 0.5, x + 1.2, T - 0.95, z + 0.5, 0x2a3040);
                                hgrBox(x - 1.1, T - 1.34, z - 0.4, x + 1.1, T - 1.3, z + 0.4, 0xfff0d2, { glow: true });
                            }
                        }
                        for (const z of [Z - D.gw, Z + D.gw])
                            hgrBox(X, Y, z - 0.06, 117, Y + 0.012, z + 0.06, 0xffc21e, { skip: 'y-' });
                        for (const [x, z, k] of [
                            [109, 18.5, 1],
                            [111.4, 18.2, 0],
                            [109, 42, 1],
                            [131, 41.5, 1],
                            [131, 19, 0],
                        ]) {
                            hgrCrate(x, Y, z, 2.0, 1.7, 2.0, 0x3f465c);
                            if (k) hgrCrate(x + 0.1, Y + 1.7, z, 1.5, 1.2, 1.5, 0x4d3a2c);
                        }
                        // 台と支え
                        dpTube([M, Y, Z], [M, Y + 0.22, Z], 3.75, 3.6, 0x39405a, 36);
                        dpTube([M, Y + 0.22, Z], [M, Y + 0.35, Z], 3.2, 3.2, 0x2a2f3e, 36);
                        for (let i = 0; i < 24; i++) {
                            const t = (i / 24) * 6.2832,
                                u = t + 0.13,
                                c = (r, q) => [M + Math.cos(q) * r, Y + 0.226, Z + Math.sin(q) * r];
                            hgrQuad(c(3.25, u), c(3.55, u), c(3.55, t), c(3.25, t), 0xffc21e, 0, true);
                        }
                        for (const s of [-1, 1]) {
                            hgrBox(M + 0.6, Y, Z + s * 5.6 - 0.45, M + 1.6, Y + 6.8, Z + s * 5.6 + 0.45, 0x4a5268, {
                                seg: 1.2,
                            });
                            dpTube(
                                [M + 1.1, Y + 5.6, Z + s * 5.6],
                                [M + 0.7, Y + 5.7, Z + s * 3.0],
                                0.24,
                                0.18,
                                0x7a849c,
                                12
                            );
                            dpTube(
                                [M + 0.7, Y + 5.7, Z + s * 3.1],
                                [M + 0.7, Y + 5.7, Z + s * 2.85],
                                0.42,
                                0.42,
                                0xd8842a,
                                14
                            );
                            for (const k of [0.5, 1.1])
                                dpTube(
                                    [M + 1.6, T - 1, Z + s * k * 2.4],
                                    [M + 1.15, Y + 6.0, Z + s * k],
                                    0.07,
                                    0.07,
                                    0x15181f,
                                    7
                                );
                        }
                        dpBotShape([M, Y + 0.35, Z]);
                    },
                    { spots: sp, unlit: false, floorY: Y }
                )
            )
        );
        const h = (dp.head = dim(
            hqCap(() => dpBotHead(), {
                spots: [
                    [-3, 6, 0, 2.6, 150, 0],
                    [0, 6, 0, 2.2, 150, 0],
                ],
                unlit: false,
                floorY: -4,
            })
        ));
        h.position.set(M - 0.35, Y + 6.42, Z);
        g.add(h);
        // 途切れた線の目(2本)と、胸の炉
        dp.eye = hqMat({ color: 0x000000 });
        for (const [a, b] of [
            [-0.4, 0.08],
            [0.17, 0.4],
        ])
            hqAdd(h, new THREE.BoxGeometry(0.04, 0.085, b - a), dp.eye, -0.735, 0.34, (a + b) / 2);
        const glow = (par, w, hh, x, y, z) => {
            const m = hqAdd(
                par,
                new THREE.PlaneGeometry(w, hh),
                new THREE.MeshBasicMaterial({
                    map: dpSoft(),
                    color: 0,
                    blending: THREE.AdditiveBlending,
                    transparent: true,
                    depthWrite: false,
                    fog: false,
                    side: THREE.DoubleSide,
                }),
                x,
                y,
                z
            );
            m.rotation.y = -Math.PI / 2;
            dp.core.push(m.material);
        };
        glow(h, 2.2, 0.9, -0.78, 0.34, 0);
        const c = hqAdd(g, new THREE.CircleGeometry(0.33, 28), hqMat({ color: 0 }), M - 1.475, Y + 5.02, Z);
        c.rotation.y = -Math.PI / 2;
        dp.heart = c.material;
        glow(g, 2.4, 2.4, M - 1.52, Y + 5.02, Z);
        hqLabel(g, 'BREAK LINE BOT', 3.0, 0.4, '#10141e', '#ffb03a', M - 3.9, Y + 0.62, Z, -Math.PI / 2);
        g.add(
            dim(
                hqCap(
                    () => {
                        hgrBox(M - 3.88, Y, Z - 1.6, M - 3.8, Y + 0.88, Z + 1.6, 0x2a2f3e);
                    },
                    { spots: sp, unlit: false, floorY: Y }
                )
            )
        );
        {
            const r = hqReader(g, 12);
            r.scale.setScalar(1.25);
        }
    } finally {
        F.data = keep;
    }
    dpLamp();
}
const DP_C = { a: 0xdfe3ec, b: 0xa9b1c2, d: 0x343a49, k: 0x1d212b, o: 0xe67a2c };
function dpBotShape(O) {
    // 前は -x。足元の中心が O。高さ約6.8m
    const C = DP_C,
        S = (p, a, b, c, k, gl) => dpSlab(O, p, Math.min(a, b), Math.max(a, b), c, k, gl),
        P = (f, u, s) => [O[0] - f, O[1] + u, O[2] + s],
        T = (a, b, r0, r1, c, n, gl) => dpTube(P(...a), P(...b), r0, r1, c, n, gl);
    for (const s of [-1, 1]) {
        // 足・すね・ひざ・もも
        S(
            [
                [-0.95, 0],
                [0.75, 0],
                [0.8, 0.28],
                [0.35, 0.6],
                [-0.6, 0.6],
                [-0.95, 0.35],
            ],
            s * 0.72,
            s * 1.62,
            C.d,
            0.12
        );
        for (const a of [0.74, 1.24])
            S(
                [
                    [0.55, 0],
                    [1.4, 0],
                    [1.42, 0.16],
                    [0.95, 0.42],
                    [0.55, 0.45],
                ],
                s * a,
                s * (a + 0.36),
                C.a,
                0.1
            );
        S(
            [
                [-1.35, 0],
                [-0.8, 0],
                [-0.8, 0.4],
                [-1.2, 0.3],
            ],
            s * 0.95,
            s * 1.4,
            C.b
        );
        S(
            [
                [0.1, 0.61],
                [0.62, 0.44],
                [0.62, 0.5],
                [0.1, 0.67],
            ],
            s * 0.8,
            s * 1.54,
            C.o
        );
        T([-0.15, 0.62, s * 0.8], [-0.15, 0.62, s * 1.54], 0.27, 0.27, C.k, 14);
        T([-0.15, 0.6, s * 1.17], [0.22, 2.1, s * 1.13], 0.24, 0.3, C.k, 12);
        S(
            [
                [0.0, 0.78],
                [0.42, 0.85],
                [0.78, 1.95],
                [0.62, 2.3],
                [0.1, 2.2],
            ],
            s * 0.78,
            s * 1.52,
            C.a,
            -0.12
        );
        S(
            [
                [-0.5, 0.85],
                [-0.1, 0.8],
                [0.05, 2.0],
                [-0.5, 1.9],
                [-0.72, 1.4],
            ],
            s * 0.86,
            s * 1.44,
            C.d
        );
        S(
            [
                [0.45, 1.05],
                [0.52, 1.05],
                [0.82, 1.92],
                [0.75, 1.92],
            ],
            s * 1.05,
            s * 1.25,
            C.o
        );
        T([-0.55, 0.9, s * 1.17], [-0.35, 2.15, s * 1.15], 0.08, 0.08, 0xc9d0de, 10);
        T([0.28, 2.28, s * 0.72], [0.28, 2.28, s * 1.56], 0.34, 0.34, C.d, 18);
        T([0.28, 2.28, s * 1.56], [0.28, 2.28, s * 1.62], 0.2, 0.2, C.o, 16);
        S(
            [
                [0.55, 2.02],
                [0.8, 2.2],
                [0.78, 2.62],
                [0.45, 2.62],
            ],
            s * 0.86,
            s * 1.42,
            C.a
        );
        T([0.28, 2.28, s * 1.13], [-0.1, 3.45, s * 0.95], 0.32, 0.34, C.k, 12);
        S(
            [
                [0.15, 2.55],
                [0.66, 2.6],
                [0.5, 3.55],
                [0.05, 3.7],
                [-0.35, 3.4],
                [-0.25, 2.8],
            ],
            s * 0.76,
            s * 1.46,
            C.a,
            -0.1
        );
        S(
            [
                [0.58, 2.75],
                [0.67, 2.75],
                [0.55, 3.35],
                [0.46, 3.35],
            ],
            s * 0.9,
            s * 1.02,
            C.o
        );
        T([-0.1, 3.5, s * 0.5], [-0.1, 3.5, s * 1.3], 0.36, 0.36, C.d, 18);
        // 胴の横・肩・肩のミサイル
        S(
            [
                [-0.75, 4.2],
                [0.7, 4.15],
                [1.2, 4.65],
                [1.05, 5.75],
                [0.2, 6.05],
                [-0.9, 5.85],
                [-1.1, 4.9],
            ],
            s * 0.62,
            s * 1.42,
            C.a,
            0.14
        );
        for (let i = 0; i < 4; i++)
            S(
                [
                    [-0.75, 4.75 + i * 0.2],
                    [-0.15, 4.75 + i * 0.2],
                    [-0.15, 4.85 + i * 0.2],
                    [-0.75, 4.85 + i * 0.2],
                ],
                s * 1.36,
                s * 1.44,
                C.k
            );
        S(
            [
                [0.2, 4.45],
                [0.95, 4.85],
                [0.93, 4.95],
                [0.2, 4.55],
            ],
            s * 1.33,
            s * 1.43,
            C.o
        );
        T([-0.05, 5.35, s * 1.3], [-0.05, 5.35, s * 1.9], 0.38, 0.38, C.k, 16);
        S(
            [
                [-0.75, 4.95],
                [0.6, 4.95],
                [0.85, 5.4],
                [0.62, 6.1],
                [-0.6, 6.15],
                [-0.95, 5.6],
            ],
            s * 1.72,
            s * 2.62,
            C.a,
            0.22
        );
        S(
            [
                [-0.6, 6.15],
                [0.62, 6.1],
                [0.6, 6.2],
                [-0.58, 6.25],
            ],
            s * 1.85,
            s * 2.4,
            C.o
        );
        S(
            [
                [0.7, 5.1],
                [0.76, 5.1],
                [0.9, 5.4],
                [0.84, 5.4],
            ],
            s * 1.9,
            s * 2.5,
            C.o
        );
        S(
            [
                [-0.85, 6.35],
                [0.35, 6.4],
                [0.35, 7.05],
                [-0.85, 7.0],
            ],
            s * 1.55,
            s * 2.45,
            C.d
        );
        for (let i = 0; i < 3; i++)
            for (let j = 0; j < 2; j++) {
                const u = 6.57 + j * 0.3,
                    z = s * (1.72 + i * 0.28);
                T([0.3, u, z], [0.4, u, z], 0.115, 0.115, C.b, 12);
                T([0.38, u, z], [0.43, u, z], 0.075, 0.05, 0xd8442a, 10);
            }
        T([-0.3, 5.9, s * 2.0], [-0.3, 6.45, s * 2.0], 0.17, 0.17, C.k, 10);
        // 背中の噴き出し口
        T([-1.0, 5.3, s * 0.75], [-1.55, 5.0, s * 0.85], 0.36, 0.3, C.d, 14);
        T([-1.5, 5.03, s * 0.84], [-1.85, 4.8, s * 0.9], 0.28, 0.42, C.b, 14);
        // 上腕
        T([-0.05, 5.0, s * 2.18], [0.1, 3.85, s * 2.3], 0.25, 0.25, C.k, 12);
        S(
            [
                [-0.28, 4.05],
                [0.32, 4.05],
                [0.3, 4.85],
                [-0.3, 4.85],
            ],
            s * 1.94,
            s * 2.48,
            C.b
        );
        T([0.1, 3.75, s * 1.9], [0.1, 3.75, s * 2.7], 0.33, 0.33, C.d, 18);
        T([0.1, 3.75, s * 2.68], [0.1, 3.75, s * 2.76], 0.19, 0.19, C.o, 14);
    }
    // 腰・腹・胸の真ん中・背中
    S(
        [
            [-0.6, 3.3],
            [0.5, 3.3],
            [0.62, 3.6],
            [0.4, 3.85],
            [-0.6, 3.85],
        ],
        -0.62,
        0.62,
        C.d
    );
    S(
        [
            [0.5, 3.0],
            [0.68, 3.1],
            [0.72, 3.75],
            [0.5, 3.8],
        ],
        -0.3,
        0.3,
        C.a,
        -0.3
    );
    T([-0.05, 3.8, 0], [0.05, 4.4, 0], 0.5, 0.62, C.k, 18);
    for (const s of [-1, 1]) T([0.25, 3.75, s * 0.4], [0.4, 4.4, s * 0.5], 0.08, 0.08, 0xc9d0de, 8);
    S(
        [
            [-0.9, 4.3],
            [0.9, 4.3],
            [1.36, 4.7],
            [1.25, 5.6],
            [0.6, 5.95],
            [-0.95, 5.95],
        ],
        -0.66,
        0.66,
        C.d
    );
    T([1.2, 4.67, 0], [1.42, 4.67, 0], 0.56, 0.5, C.b, 26);
    T([1.4, 4.67, 0], [1.46, 4.67, 0], 0.42, 0.42, C.o, 26);
    T([1.44, 4.67, 0], [1.47, 4.67, 0], 0.36, 0.36, C.k, 26);
    S(
        [
            [0.62, 5.35],
            [1.3, 5.3],
            [1.12, 5.75],
            [0.55, 5.98],
        ],
        -0.5,
        0.5,
        C.a,
        0.2
    );
    S(
        [
            [-1.35, 4.5],
            [-0.8, 4.4],
            [-0.8, 6.0],
            [-1.25, 5.9],
        ],
        -0.55,
        0.55,
        C.b
    );
    T([-0.2, 5.9, 0], [0.2, 6.15, 0], 0.4, 0.34, C.k, 16);
    // 右腕(画面では左): 6本の銃身
    {
        const z = -2.3,
            u = 3.62;
        S(
            [
                [-0.55, 3.2],
                [1.1, 3.2],
                [1.25, 3.62],
                [1.05, 4.05],
                [-0.4, 4.05],
                [-0.7, 3.6],
            ],
            z - 0.4,
            z + 0.4,
            C.a,
            0.1
        );
        S(
            [
                [-0.3, 4.05],
                [0.8, 4.05],
                [0.75, 4.18],
                [-0.25, 4.18],
            ],
            z - 0.25,
            z + 0.25,
            C.o
        );
        T([1.1, u, z], [1.42, u, z], 0.4, 0.4, C.d, 20);
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * 6.2832,
                du = Math.sin(a) * 0.23,
                dz = Math.cos(a) * 0.23;
            T([1.4, u + du, z + dz], [3.0, u + du, z + dz], 0.075, 0.075, C.b, 10);
            T([2.98, u + du, z + dz], [3.01, u + du, z + dz], 0.045, 0.045, 0x05060a, 8);
        }
        for (const f of [1.95, 2.7]) T([f, u, z], [f + 0.13, u, z], 0.36, 0.36, C.k, 20);
        T([0.2, 3.2, z], [0.2, 2.75, z], 0.42, 0.42, C.d, 18);
        T([0.2, 2.9, z], [0.2, 2.82, z], 0.44, 0.44, C.o, 18);
    }
    // 左腕: 3本の爪
    {
        const z = 2.3;
        T([0.1, 3.75, z], [0.75, 2.75, z], 0.26, 0.26, C.k, 12);
        S(
            [
                [0.0, 3.55],
                [0.45, 3.75],
                [1.25, 2.75],
                [0.95, 2.35],
                [0.45, 2.5],
            ],
            z - 0.42,
            z + 0.42,
            C.a,
            0.08
        );
        S(
            [
                [0.5, 3.72],
                [0.58, 3.7],
                [1.32, 2.78],
                [1.24, 2.74],
            ],
            z - 0.14,
            z + 0.14,
            C.o
        );
        T([0.95, 2.62, z - 0.36], [0.95, 2.62, z + 0.36], 0.3, 0.3, C.d, 16);
        for (const [dz, k] of [
            [-0.3, 1],
            [0.0, 1],
            [0.3, 1],
        ]) {
            S(
                [
                    [0.95, 2.62],
                    [1.3, 2.5],
                    [1.55, 2.05],
                    [1.42, 2.0],
                    [1.05, 2.3],
                ],
                z + dz - 0.1,
                z + dz + 0.1,
                C.d
            );
            S(
                [
                    [1.42, 2.1],
                    [1.58, 2.08],
                    [1.36, 1.42],
                ],
                z + dz - 0.08,
                z + dz + 0.08,
                C.b
            );
        }
        S(
            [
                [0.8, 2.5],
                [0.98, 2.35],
                [0.92, 1.95],
                [1.08, 1.5],
                [0.78, 1.85],
            ],
            z - 0.12,
            z + 0.12,
            C.b
        );
    }
}
function dpBotHead() {
    const C = DP_C,
        O = [0, 0, 0],
        S = (p, a, b, c, k, gl) => dpSlab(O, p, a, b, c, k, gl);
    dpTube([0, -0.12, 0], [0, 0.1, 0], 0.32, 0.32, C.k, 16);
    S(
        [
            [-0.55, 0.02],
            [0.45, 0.02],
            [0.66, 0.2],
            [0.68, 0.5],
            [0.42, 0.72],
            [-0.4, 0.75],
            [-0.68, 0.45],
        ],
        -0.46,
        0.46,
        C.d,
        0.1
    );
    S(
        [
            [-0.45, 0.62],
            [0.62, 0.5],
            [0.78, 0.52],
            [0.42, 0.86],
            [-0.35, 0.92],
            [-0.62, 0.7],
        ],
        -0.5,
        0.5,
        C.a,
        0.25
    );
    S(
        [
            [0.3, 0.0],
            [0.62, 0.02],
            [0.8, 0.14],
            [0.74, 0.24],
            [0.4, 0.2],
        ],
        -0.36,
        0.36,
        C.a,
        -0.1
    );
    for (const s of [-1, 1]) {
        const q = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
        S(
            [
                [-0.3, 0.05],
                [0.5, 0.1],
                [0.62, 0.3],
                [0.3, 0.62],
                [-0.45, 0.6],
            ],
            ...q(0.44, 0.58),
            C.a
        );
        dpTube([0.12, 0.34, s * 0.56], [0.12, 0.34, s * 0.68], 0.17, 0.13, C.o, 14);
        S(
            [
                [-0.05, 0.4],
                [-0.2, 0.36],
                [-0.75, 1.35],
                [-0.7, 1.36],
            ],
            ...q(0.6, 0.66),
            C.b
        );
    }
    S(
        [
            [0.35, 0.72],
            [0.5, 0.7],
            [0.1, 1.2],
            [-0.3, 1.02],
            [-0.3, 0.86],
        ],
        -0.05,
        0.05,
        C.o
    );
}

// ---- 動き ----
function dpLiftPose() {
    const L = dp.lift;
    if (!dp.car) return;
    dp.car.position.y = L.y;
    const o = L.open * L.open * (3 - 2 * L.open),
        set = (p, k) => {
            if (p)
                p.forEach((m, i) => {
                    const s = i ? 1 : -1;
                    m.position.z = DP.cz + s * DP.dh * 0.97 * k;
                    m.scale.z = 1 - 0.6 * k;
                });
        };
    for (let i = 0; i < 2; i++) {
        const k = !L.moving && L.at === i ? o : 0;
        set(dp.cd[i], k);
        set(dp.ld[i], k);
    }
}
const DP_T = { clamp: (i) => 1.3 + i * 0.68, wheel: 4.9, bar: (i) => 7.7 + i * 0.16, steam: 8.5 };
function dpDoorPose() {
    if (!dp.b) return;
    const t = dp.door.t,
        k = (a, d) => {
            const u = Math.max(0, Math.min(1, (t - a) / d));
            return u * u * (3 - 2 * u);
        },
        gap = dpGap(),
        back = 0.16 * k(DP_T.steam, 0.55);
    dp.leaf.forEach((m, i) => {
        m.position.set(back, 0, (i ? 1 : -1) * gap);
        m.visible = gap < DP.gw - 0.01;
    });
    dp.clamp.forEach((c, i) => {
        const o = k(DP_T.clamp(i), 0.45);
        c.m.rotation.x = c.s * o * 1.5;
        c.m.position.x = DP.ax1 + 0.75 - 0.12 * o;
    });
    dp.wheel.rotation.x = -k(DP_T.wheel, 2.7) * 9.4;
    dp.wheel.position.x = DP.ax1 + 0.72 - 0.14 * k(DP_T.wheel + 2.5, 0.3);
    for (const b of dp.bar) b.m.position.z = b.z + b.s * 0.95 * k(DP_T.bar(b.i), 0.35);
}
function dpLamp() {
    const v = dp.v;
    for (const m of dp.dim) m.color.setRGB(v, v, v * 1.02);
    if (!dp.eye) return;
    const e = Math.max(0, Math.min(1, dp.lit - 3.4)),
        f = e * (0.86 + 0.14 * Math.sin(hq.t * 2.4)),
        h = Math.max(0, Math.min(1, dp.lit - 2.6)) * (0.75 + 0.25 * Math.sin(hq.t * 1.6));
    dp.eye.color.setRGB(0.12 + f, 0.03 + 0.24 * f, 0.02 + 0.06 * f);
    dp.heart.color.setRGB(0.1 + h, 0.05 + 0.52 * h, 0.03 + 0.16 * h);
    dp.core[0].color.setRGB(0.55 * f, 0.13 * f, 0.03 * f);
    dp.core[1].color.setRGB(0.5 * h, 0.22 * h, 0.05 * h);
}
function dpPeople(fn) {
    if (fn(player.position)) return true;
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (e && e.mesh && e.remoteGameMode === 'lobby' && fn(e.mesh.position)) return true;
    }
    return false;
}
function dpTick(dt) {
    const p = player.position,
        L = dp.lift,
        D = dp.door,
        deep = p.y < -6 && p.y > -46;
    if (deep && p.x > 60 && !dp.a) dpBuildA();
    if (deep && p.x > 83 && !dp.b) dpBuildB();
    if (deep && p.x > 87 && !dp.c) dpBuildC();
    // かご
    if (L.moving) {
        const was = dpIn(p);
        L.t += dt;
        const u = Math.min(1, L.t / 8.4),
            s = u * u * (3 - 2 * u),
            a = L.from ? DP.y1 : DP.y0,
            b = L.to ? DP.y1 : DP.y0;
        L.y = a + (b - a) * s;
        if (was) {
            p.y = L.y;
            state.velocityY = 0;
        }
        if (u >= 1) {
            L.moving = false;
            L.at = L.to;
            L.want = 1;
            L.hold = 0;
            hqSnd('ding', { x: 90, y: L.y, z: DP.cz }, 0.8);
            dpSnd('gate', 90, DP.cz, 1);
        }
    } else {
        const dx = L.at ? DP.lx1 : DP.lx0,
            stuck = dpPeople(
                (q) => Math.abs(q.x - dx) < 0.55 && Math.abs(q.z - DP.cz) < 0.7 && Math.abs(q.y - L.y) < 1.2
            );
        if (L.next !== null && L.next === L.at) {
            L.next = null;
            L.want = 1;
            L.hold = 0;
        }
        if (L.next !== null) L.want = 0;
        if (L.want && L.open >= 1 && !stuck) {
            L.hold += dt;
            if (L.hold > 6) {
                L.want = 0;
                dpSnd('gate', 90, DP.cz, 0.8);
            }
        }
        const w = L.want || (stuck && L.open > 0.05) ? 1 : 0;
        L.open = Math.max(0, Math.min(1, L.open + ((w ? 1 : -1) * dt) / 0.8));
        if (L.next !== null && L.open <= 0) {
            L.from = L.at;
            L.to = L.next;
            L.next = null;
            L.t = 0;
            L.moving = true;
            dpSnd('lift', 90, DP.cz, 1);
        }
    }
    dpLiftPose();
    const down = p.y < DP.y0 - 1.5 && p.y > -46,
        ride = dpIn(p);
    // 扉: 誰もいなくなったら閉じておく。戸口に人がいる間は閉じない
    const any = dpPeople((q) => q.y < -33 && q.y > -46);
    D.idle = any ? 0 : D.idle + dt;
    if (D.want && D.idle > 15) D.want = 0;
    if (!any && !D.want && !down) {
        D.t = D.was = 0;
        dp.lit = 0;
    }
    const hold =
            !D.want &&
            D.t > DP.slide &&
            dpPeople((q) => q.y < -33 && q.x > DP.ax1 - 0.3 && q.x < DP.bx0 + 0.3 && Math.abs(q.z - DP.cz) < DP.gw),
        t0 = D.t;
    if (!hold) D.t = Math.max(0, Math.min(DP.sec, D.t + (D.want ? dt : -dt)));
    const t = D.t,
        mv = t !== t0,
        up = t > t0,
        at = (T) => mv && (up ? t0 < T && t >= T : t0 >= T && t < T),
        X = DP.ax1,
        Z = DP.cz,
        Y = DP.y1;
    if (mv && dp.b) {
        dp.horn -= dt;
        if (dp.horn <= 0) {
            dp.horn = t < DP.slide ? 1.5 : 3;
            dpSnd('horn', X, Z, t < DP.slide ? 0.8 : 0.45);
        }
        const near = p.y < -33 ? Math.max(0, 1 - Math.abs(p.x - X) / 30) : 0,
            spark = (x, y, z, n) => {
                for (let i = 0; i < n; i++)
                    dpPuff(
                        x,
                        y,
                        z,
                        -1 - Math.random() * 3,
                        1 + Math.random() * 3 - 1,
                        (Math.random() - 0.5) * 6,
                        0.25 + Math.random() * 0.3,
                        0.05,
                        0.05,
                        1.2,
                        [1, 0.6, 0.2]
                    );
            };
        dp.clamp.forEach((c, i) => {
            if (at(DP_T.clamp(i) + (up ? 0 : 0.4))) {
                dpSnd('clank', X, Z, 1);
                triggerCameraShake(0.16 * near);
                spark(X + 0.3, c.m.position.y, Z, 12);
                dpPuff(X + 0.2, c.m.position.y, Z, -0.8, -0.3, 0, 1.4, 0.4, 1.4, 0.22);
            }
        });
        if (at(up ? DP_T.wheel : DP_T.wheel + 2.7)) dpSnd('wheel', X, Z, 1);
        for (let i = 0; i < 4; i++)
            if (at(DP_T.bar(i) + 0.1)) {
                dpSnd('clank', X, Z, 0.75);
                for (const s of [-1, 1]) spark(X - 0.52, Y + 0.95 + i * 1.75, Z + s * (DP.gw - 0.8), 5);
            }
        if (up && at(DP_T.steam)) {
            dpSnd('steam', X, Z, 1);
            for (let i = 0; i < 34; i++) {
                const s = i % 2 ? 1 : -1;
                dpPuff(
                    X - 0.2,
                    Y + 0.3 + Math.random() * 7,
                    Z + s * (0.05 + Math.random() * 0.2) + (i % 3 ? 0 : s * DP.gw),
                    -2.4 - Math.random() * 3,
                    0.5,
                    s * Math.random(),
                    1.6 + Math.random(),
                    0.4,
                    2.4,
                    0.26,
                    [0.9, 0.95, 1]
                );
            }
        }
        if (at(up ? DP.slide : DP.sec)) {
            dpSnd('roll', X, Z, 1);
            triggerCameraShake(0.35 * near);
        }
        if (at(up ? DP.sec : DP.slide)) {
            dpSnd('boom', X, Z, 1);
            triggerCameraShake(0.7 * near);
            for (let i = 0; i < 26; i++)
                dpPuff(
                    X + Math.random() * 1.5,
                    Y + 0.2,
                    Z + (up ? (i % 2 ? 1 : -1) * DP.gw : 0) + (Math.random() - 0.5) * 2,
                    -1.5 - Math.random() * 2.5,
                    0.6 + Math.random(),
                    (Math.random() - 0.5) * 3,
                    2.4 + Math.random() * 1.4,
                    0.5,
                    3.0,
                    0.2
                );
        }
        if (t > DP.slide && !hold) {
            triggerCameraShake(0.13 * near);
            dp.em = (dp.em || 0) + dt * 24;
            while (dp.em > 1) {
                dp.em--;
                const s = Math.random() < 0.5 ? -1 : 1,
                    g = dpGap(),
                    top = Math.random() < 0.35;
                dpPuff(
                    X + 0.3 + Math.random() * 1.4,
                    top ? Y + DP.gh - 0.1 : Y + 0.15,
                    Z + s * (g + Math.random() * (DP.gw - g)),
                    -0.5 - Math.random() * 1.5,
                    top ? -1.6 : 0.35 + Math.random() * 0.5,
                    (Math.random() - 0.5) * 1.2,
                    2.6 + Math.random() * 1.6,
                    0.35,
                    2.6,
                    0.2
                );
            }
        }
    } else dp.horn = 0;
    if (dp.b && dp.posed !== D.t) {
        dp.posed = D.t;
        dpDoorPose();
    }
    // 奥の灯り: 開き切ってから奥へ順に。最後に目がつく
    const l0 = dp.lit;
    dp.lit = t >= DP.sec ? Math.min(6, dp.lit + dt) : Math.max(0, dp.lit - dt * 2);
    for (const T of [0.7, 1.4, 2.1]) if (l0 < T && dp.lit >= T) dpSnd('lamp', DP.mx, Z, 1);
    if (l0 < 2.8 && dp.lit >= 2.8) dpSnd('wake', DP.mx, Z, 1);
    dp.in = (dp.in || 0) + ((p.x > DP.bx0 && down ? 1 : 0) - (dp.in || 0)) * Math.min(1, dt * 2);
    dp.v =
        Math.max(0.3 * dp.in, 0.07) +
        ((1 - Math.max(0.3 * dp.in, 0.07)) / 3) *
            [0.7, 1.4, 2.1].reduce((a, T) => a + Math.max(0, Math.min(1, (dp.lit - T) / 0.18)), 0);
    if (dp.c && dp.c.visible) dpLamp();
    if (dp.head && dp.c.visible) {
        let b = null,
            d = 15;
        dpPeople((q) => {
            const e = Math.hypot(q.x - DP.mx, q.z - Z);
            if (q.y < -33 && q.x < DP.mx - 1.5 && e < d) {
                d = e;
                b = q;
            }
            return false;
        });
        const k = Math.min(1, dt * 1.3) * (dp.lit > 4 ? 1 : 0),
            y = b ? Math.max(-0.75, Math.min(0.75, Math.atan2(b.z - Z, DP.mx - b.x))) : 0,
            z = b ? 0.24 : 0.02;
        dp.head.rotation.y += (y - dp.head.rotation.y) * k;
        dp.head.rotation.z += (z - dp.head.rotation.z) * k;
    }
    // 描く物と、警告灯・赤い線
    if (dp.a) {
        const on = deep && p.x > 60,
            k = p.x > 81.6 ? 1 : 0.06 + 0.94 * ((hq.bank[5] || {}).v || 0),
            c = (dp.aK = dp.aK === undefined ? k : dp.aK + (k - dp.aK) * Math.min(1, dt * 5));
        dp.a.children[0].children.forEach((m) => m.material.color.setScalar(c));
        dp.a.visible = on && (!down || ride);
        dp.car.visible = on && p.x > 78 && p.x < 104;
    }
    if (dp.b) dp.b.visible = deep && p.x > 88 && p.y < DP.y0 - 1.5;
    if (dp.c) dp.c.visible = !!dp.b && dp.b.visible && (dpGap() > 0 || p.x > DP.ax1);
    if (dp.b && dp.b.visible) {
        const w = mv ? 1 : 0;
        dp.beacon.forEach(([m, h], i) => {
            const f = w * Math.pow(Math.max(0, Math.sin(hq.t * 5.2 + i * Math.PI)), 3);
            m.color.setRGB(0.22 + 0.78 * f + 0.2 * w, 0.08 + 0.5 * f, 0.02 + 0.06 * f);
            h.material.color.setRGB(0.9 * f, 0.42 * f, 0.06 * f);
        });
        const n = !adminReal() && dpGap() > 0.4;
        dp.net.visible = n;
        if (n)
            dp.net.children.forEach((m, i) => {
                m.scale.z = dpGap() / DP.gw;
                m.material.color.setHex(0xff2a1a).multiplyScalar(0.55 + 0.3 * Math.sin(hq.t * 6 - i * 0.7));
            });
        dpPuffTick(dt);
    }
    dp.deny = Math.max(0, dp.deny - dt);
    if (down && !adminReal() && p.x > DP.ax1 - 0.9) {
        if (p.x > DP.ax1 - 0.2) {
            p.x = DP.ax1 - 1.2;
            p.y = Math.min(p.y, DP.y1 + 2);
        }
        if (dpGap() > 0.4 && Math.abs(p.z - DP.cz) < DP.gw && !dp.deny) {
            dp.deny = 3;
            hqSnd('deny', p);
            lobbyDrinkToast('この先は管理者だけが入れます');
        }
    }
    if (p.x > 81 && p.x < 140 && p.y < -39 && p.y > -46) {
        p.y = DP.y1;
        state.velocityY = 0;
    }
}
function dpFixRemotes() {
    if (!dp.lift.moving || gameMode !== 'lobby') return;
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (!m) continue;
        const q = m.position;
        if (q.x > DP.lx0 && q.x < DP.lx1 && Math.abs(q.z - DP.cz) < 1.15 && Math.abs(q.y - dp.lift.y) < 3.2)
            q.y = dp.lift.y;
    }
}
