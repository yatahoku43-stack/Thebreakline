function crwGreet(id, t, m, ent) {
    crw.greet = { id: id, t: t, m: CRW_GM[m] ? m : 'nod', ent: !!ent, n: 0, d: CRW_GM[m] ? CRW_GM[m].d : 2 };
    if (m === 'quiet') crw.hush = t + 180;
}

function crwGmIn(a, p, ent, r) {
    if (
        !a.on ||
        !a.w ||
        a.w.tr !== undefined ||
        /^(sleep|ride|eat|craft)$/.test(a.ps) ||
        (a.q.length && !(a.arr && a.q[0].hold))
    )
        return false;
    const Z = crwZ(a);
    if (Z !== crwZ(p)) return false;
    const hall = (q) => q.z > 124 && Math.abs(q.x) < 35,
        d = crwDist(a, p);
    return r ? d < r : (Z === 'H' && hall(a) && (ent || hall(p))) || d < 26;
}

function crwGmList(p) {
    return crw.a
        .filter((a) => crwGmIn(a, p))
        .sort((a, b) => crwDist(a, p) - crwDist(b, p))
        .map((a) => a.c.n);
}

function crwGreetPose(a, T) {
    const G = crw.greet;
    if (!G) return null;
    const M = CRW_GM[G.m],
        p = crwWho(G.id),
        u = T - G.t - ((a.c.i * 7) % 25) * (G.m === 'nod' ? 0.05 : G.m === 'wave' ? 0 : 0.016);
    if (!p || u < 0 || u > G.d || !crwGmIn(a, p, G.ent, M.r)) return null;
    const s = M.p(u, a);
    if (!s) return null;
    a.face = Math.atan2(p.x - a.x, p.z - a.z);
    if (!a.arr && a.leg) {
        a.leg.t0 += _crwDt;
        a.mv = 0;
    }
    return s;
}
let _crwDt = 0;
function crwGreetTick(T, dt) {
    _crwDt = dt;
    const G = crw.greet;
    if (!G) return;
    const u = T - G.t,
        p = crwWho(G.id),
        M = CRW_GM[G.m];
    if (u > G.d + 0.6 || !p) {
        crw.greet = null;
        return;
    }
    const H = () =>
        crw.a.filter((a) => a.vis && crwGmIn(a, p, G.ent, M.r)).sort((a, b) => crwDist(a, p) - crwDist(b, p));
    while (G.n < M.s.length && u >= M.s[G.n][0]) {
        const [t, tx, k] = M.s[G.n++],
            L = H(),
            nm = G.id === localPlayerId ? shownName() : String((remotePlayers[G.id] || {}).name || '');
        if (u > t + 2) continue;
        const cap = L.find((q) => q.c.n === 24 && q.d < 22) || L.find((q) => q.c.n === 1 && q.d < 22) || L[0];
        if (k === 1) crwSay(cap, G.ent && t === 0 && G.m === 'rei' ? '司令、入られます! 総員、起立!' : tx, 2.4, 1);
        else
            L.slice(0, k).forEach((a, i) =>
                setTimeout(() => crwSay(a, tx === '@' ? crwHello() + '、' + nm + 'さん!' : tx, 2.8, i === 0), i * 130)
            );
    }
    if (G.m === 'clap' && u > 0.7 && u < 6 && (G.sn = (G.sn || 0) - dt) < 0) {
        G.sn = 0.05 + Math.random() * 0.06;
        const L = H(),
            a = L[Math.floor(Math.random() * Math.min(12, L.length))];
        if (a) arkSnd('clap', { x: a.wx, y: a.wy + 1.2, z: a.wz }, 40, 0.3);
    }
    if (G.m === 'roll') {
        if (!G.L) {
            G.L = H()
                .map((a) => a.c.n)
                .sort((a, b) => a - b);
            G.k = 0;
            G.d = 4.6 + G.L.length * 0.42;
        }
        while (G.k < G.L.length && u > 1.8 + G.k * 0.42) {
            const a = crw.a.find((q) => q.c.n === G.L[G.k]);
            G.k++;
            if (a) crwSay(a, crwNo(a.c.n) + '番!', 1.3);
        }
        if (!G.end && G.k >= G.L.length && u > 2.6 + G.L.length * 0.42) {
            G.end = 1;
            const a = H()[0];
            if (a) crwSay(a, '総員' + G.L.length + '名、異常ありません!', 3.2, 1);
        }
    }
}

function crwScare(pos, yaw) {
    if (!crw.a.length || pos.y > -46) return;
    const T = crwT();
    for (const a of crw.a) {
        if (!a.vis) continue;
        const dx = a.wx - pos.x,
            dz = a.wz - pos.z,
            d = Math.hypot(dx, dz),
            on = d > 0.1 ? (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / d : 1;
        if (Math.abs(a.wy - pos.y) > 5 || d > 26 || (d > 6 && on < 0.965)) continue;
        const was = a.fear > T;
        a.fear = T + 4.2;
        a.hit = d < 20 && on > 0.985;
        if (!was)
            crwSay(
                a,
                a.c.d === 2
                    ? 'お、おやめください!'
                    : d > 6
                      ? 'ひゃっ!'
                      : ['わっ!', 'な、なんですか!', 'うわあ!'][a.c.i % 3],
                1.8
            );
        a.joke = 1;
    }
}
