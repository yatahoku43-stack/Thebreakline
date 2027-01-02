var ST = {
    cyc: 120,
    ride: 60,
    tx: 7.25,
    hw: 5.5,
    wall: 9.9,
    car: 17,
    n: 3,
    mod: 20,
    N: 59,
    door: [-4.25, 4.25],
    A: { h: 14, zc: 82.5, z0: 54, z1: 112, name: '連絡口' },
    B: { h: 8, zc: -20, z0: -49.5, z1: 10.2, name: '管理局' },
    esc: [10.5, 23.6],
    gz: 30,
    blast: 13,
    wide: [25, 34],
    cav: [34, 47],
};
ST.S = ST.A.z1 - ST.A.zc + ST.N * ST.mod + ST.B.zc - ST.B.z0;
var trn = {
    g: {},
    built: 0,
    tr: [],
    pool: [],
    geo: {},
    pc: {},
    t: [0, 0],
    pt: [null, null],
    on: null,
    obs: null,
    gate: { o: 0, hold: 0 },
    bd: {},
    say: null,
    sayT: 0,
    v: 0,
    jn: 0,
    duck: 1,
    clk: '',
};
AKL.f = [0.56, 0.78, 1.0];
AKL.a = [1.0, 0.56, 0.2];
AKL.g = [0.3, 0.85, 0.7];
const TC = {
    con: 0x8d949c,
    conD: 0x646b74,
    iron: 0x3b424b,
    ironD: 0x252a31,
    steel: 0x7c858f,
    yel: 0xd0a52c,
    tube: 0xe6f4ff,
    or: 0xd8742a,
    seat: 0x35597a,
};
const ARK_LOGO = {
    mark: 'M84.7 0L43.8 0L28.7 47.5L53.47 47.5L64.25 20L75.03 47.5L99.81 47.5ZM35.5 79L69 79L75 100L104.5 100L90.67 56.5L13.83 56.5L0 100L29.5 100Z',
    word: 'M84.7 0L43.8 0L28.7 47.5L53.47 47.5L64.25 20L75.03 47.5L99.81 47.5ZM35.5 79L69 79L75 100L104.5 100L90.67 56.5L13.83 56.5L0 100L29.5 100ZM212.5 17L193.5 0L127.5 0L127.5 47.5L154.5 47.5L154.5 22L181.5 22L185.5 26L185.5 47.5L212.5 47.5ZM142.5 100L142.5 77L157.5 77L173.5 100L205.5 100L183.5 72L197.5 56.5L115.5 56.5L115.5 100ZM321.5 0L287.5 0L258.5 33L258.5 0L231.5 0L231.5 47.5L279.94 47.5ZM219.5 100L246.5 100L246.5 71.5L250.5 67L278.5 100L312.5 100L274.86 56.5L219.5 56.5ZM364.5 0L337.5 0L337.5 47.5L364.5 47.5ZM325.5 100L399.5 100L399.5 78L352.5 78L352.5 56.5L325.5 56.5ZM451.5 0L424.5 0L424.5 47.5L451.5 47.5ZM412.5 100L439.5 100L439.5 56.5L412.5 56.5ZM496.5 0L468.5 0L468.5 47.5L534.5 47.5ZM561.5 0L534.5 0L534.5 47.5L561.5 47.5ZM521.5 100L549.5 100L549.5 56.5L483.5 56.5ZM456.5 100L483.5 100L483.5 56.5L456.5 56.5ZM650.5 33L605.5 33L605.5 20L656.5 20L656.5 0L578.5 0L578.5 47.5L605.5 47.5L650.5 47.5ZM566.5 100L644.5 100L644.5 78L593.5 78L593.5 56.5L566.5 56.5Z',
};

function arkLogo(k, name, x, y, h, c) {
    const s = h / 100,
        w = name === 'mark' ? 116.5 : 656.5;
    k.save();
    k.translate(x - (w * s) / 2, y - h / 2);
    k.scale(s, s);
    k.fillStyle = c;
    k.fill(new Path2D(ARK_LOGO[name]));
    k.restore();
}

function trnLogoAt(g, name, h, c, x, y, z, ry, add) {
    const r = name === 'mark' ? 1.165 : 6.565,
        H = 128,
        t = hqTex(Math.round(H * (r + 0.1)), H, (k, W) => {
            if (add) {
                k.fillStyle = '#000';
                k.fillRect(0, 0, W, H);
            }
            arkLogo(k, name, W / 2, H / 2, H * 0.94, c);
        }),
        m = hqAdd(
            g,
            new THREE.PlaneGeometry(h * (r + 0.1), h),
            hqMat(
                add
                    ? { map: t, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }
                    : { map: t, alphaTest: 0.5, fog: false }
            ),
            x,
            y,
            z
        );
    m.rotation.y = ry;
    return m;
}

function trnMake(lv, zero, R) {
    const F = lobbyHF,
        keep = F.data,
        kx = AK.x,
        ky = AK.y1,
        g = new THREE.Group(),
        hold = ['halo', 'pane', 'leds'].map((k) => [k, ark[k]]);
    F.data = new Uint8Array(F.w * F.h).fill(254);
    ark.halo = [];
    ark.leds = [];
    ark.pane = [];
    if (zero) {
        AK.x = 0;
        AK.y1 = 0;
    } else AK.y1 += lv;
    const o0 = ark.obs.length;
    trn.gl = [];
    try {
        const c = arkCap(R.fn, R.lamps(), R.amb);
        g.add(c);
        if (R.mat) for (const m of c.children) m.material = R.mat;
        if (R.lab) R.lab(g);
        if (ark.leds.length) g.add(arkLedMesh(ark.leds));
        if (ark.halo.length) g.add(arkHaloMesh(ark.halo));
        if (trn.gl.length) g.add(trnGlassMesh(trn.gl));
    } catch (e) {
        console.warn('駅の形を作れない', e);
    } finally {
        AK.x = kx;
        AK.y1 = ky;
        for (const [k, v] of hold) ark[k] = v;
        F.data = keep;
        hgr.xf = null;
        if (!zero)
            for (let k = o0; k < ark.obs.length; k++)
                if (ark.obs[k].length < 6) ark.obs[k] = ark.obs[k].slice(0, 4).concat(lv - 0.6, lv + 2.4);
    }
    g.userData.hqKeep = g.userData.noCull = true;
    return g;
}

function trnGlassMesh(L) {
    const p = [],
        ix = [];
    L.forEach((q, i) => {
        for (const a of q) p.push(a[0] + AK.x, a[1] + AK.y1, a[2]);
        const n = i * 4;
        ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    G.setIndex(ix);
    const m = new THREE.Mesh(
        G,
        trn.glM ||
            (trn.glM = new THREE.MeshBasicMaterial({
                color: 0x24465c,
                transparent: true,
                blending: THREE.AdditiveBlending,
                opacity: 0.16,
                depthWrite: false,
                side: THREE.DoubleSide,
                fog: false,
            }))
    );
    m.renderOrder = 6;
    m.userData.noMerge = true;
    m.raycast = () => {};
    return m;
}

function trnGx(x, y0, z0, y1, z1) {
    trn.gl.push([
        [x, y0, z0],
        [x, y0, z1],
        [x, y1, z1],
        [x, y1, z0],
    ]);
}

function trnGz(z, x0, y0, x1, y1) {
    trn.gl.push([
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
    ]);
}

function trnTube(x, y, z, len, along, off) {
    const a = along ? [0.1, len / 2] : [len / 2, 0.1];
    arkB(x - a[0], y, z - a[1], x + a[0], y + 0.09, z + a[1], TC.ironD);
    arkB(
        x - a[0] * 0.45,
        y - 0.045,
        z - a[1] * 0.94,
        x + a[0] * 0.45,
        y,
        z + a[1] * 0.94,
        off ? 0x39424a : TC.tube,
        off ? undefined : { glow: true }
    );
    if (!off)
        for (const t of [-0.6, 0, 0.6])
            ark.halo.push([
                AK.x + x + (along ? 0 : t * a[0]),
                AK.y1 + y - 0.06,
                z + (along ? t * a[1] : 0),
                1.7,
                [0.16, 0.25, 0.34],
            ]);
}

function trnRails(z0, z1, x, y) {
    for (const s of [-0.72, 0.72]) {
        arkB(x + s - 0.035, y, z0, x + s + 0.035, y + 0.15, z1, 0x8a929b);
    }
    for (let z = z0 + 0.5; z < z1; z += 1)
        arkB(x - 1.2, y - 0.02, z - 0.13, x + 1.2, y + 0.05, z + 0.13, 0x3a3d40, { skip: 'y-' });
}

function trnFloor(x0, z0, x1, z1, c) {
    arkB(x0, -0.3, z0, x1, 0, z1, c || 0x7b828a, { seg: 0.9, skip: 'y-' });
    for (let z = Math.ceil(z0 / 1.2) * 1.2; z < z1; z += 1.2)
        arkB(x0, 0, z - 0.008, x1, 0.003, z + 0.008, 0x3c4249, { skip: 'y-' });
    for (let x = Math.ceil(x0 / 1.2) * 1.2; x < x1; x += 1.2)
        arkB(x - 0.008, 0, z0, x + 0.008, 0.003, z1, 0x3c4249, { skip: 'y-' });
}

function trnHall(za, zb, lampZ, K) {
    const S = { seg: 0.9 },
        W = ST.wall,
        H = 5.6,
        h = ST.hw;
    for (const s of [-1, 1]) {
        arkB(s * h, -1.25, za, s * W, -1.2, zb, 0x3f444a, S);
        arkB(s * (h - 0.02), -1.25, za, s * (h + 0.04), -0.02, zb, TC.conD, S);
        arkB(s * (h - 0.06), -0.16, za, s * (h + 0.12), 0, zb, 0x9aa1a8, S);
        arkB(s * W, -1.25, za, s * (W + 0.2), H, zb, TC.con, S);
        trnRails(za, zb, s * ST.tx, -1.18);
        arkB(s * (W - 0.03), 0.55, za, s * W, 0.63, zb, TC.or);
        arkB(s * (W - 0.02), -1.2, za, s * W, 0.55, zb, TC.conD, S);
        for (const [y, r] of [
            [3.5, 0.07],
            [3.72, 0.05],
            [3.95, 0.09],
        ])
            arkTube(
                s * (W - 0.14),
                y,
                za,
                s * (W - 0.14),
                y,
                zb,
                r,
                [0x4a525b, TC.or, 0x30363d][y > 3.9 ? 2 : y > 3.6 ? 1 : 0],
                7
            );
        arkB(s * (h - 0.72), 0, za + 0.1, s * (h - 0.42), 0.012, zb - 0.1, TC.yel, { seg: 2, skip: 'y-' });
        for (let z = za + 0.3; z < zb - 0.2; z += 0.3)
            arkB(s * (h - 0.66), 0.012, z - 0.05, s * (h - 0.48), 0.02, z + 0.05, 0xb58a1c, { skip: 'y-' });
    }
    arkB(-W, H, za, W, H + 0.2, zb, TC.conD, { seg: 1.4 });
    for (let z = za + 1.5; z < zb; z += 6) {
        for (const s of [-1, 1]) {
            arkB(s * (W - 0.16), -1.2, z - 0.2, s * W, H, z + 0.2, TC.iron, S);
            hgrBeam([AK.x + s * (W - 0.1), AK.y1 + 3.5, z], [AK.x + s * 6.4, AK.y1 + H - 0.1, z], 0.34, 0.2, TC.iron);
        }
        arkB(-W, H - 0.36, z - 0.16, W, H - 0.02, z + 0.16, TC.iron, S);
        if (K.col(z))
            for (const s of [-1, 1]) {
                const x = s * 2.7;
                arkB(x - 0.19, 0, z - 0.19, x + 0.19, 0.5, z + 0.19, TC.ironD, S);
                arkB(x - 0.17, 0.5, z - 0.17, x + 0.17, 0.56, z + 0.17, TC.or);
                for (const q of [-0.15, 0.11]) arkB(x + q, 0.5, z - 0.15, x + q + 0.04, H - 0.3, z + 0.15, TC.iron, S);
                arkB(x - 0.13, 0.5, z - 0.02, x + 0.13, H - 0.3, z + 0.02, TC.iron, S);
                ark.obs.push([x - 0.19, z - 0.19, x + 0.19, z + 0.19]);
            }
    }
    for (const [x, z, off] of lampZ) {
        trnTube(x, 3.9, z, 2.4, true, off);
        for (const d of [-0.9, 0.9]) arkTube(x, 3.98, z + d, x, H, z + d, 0.012, TC.ironD, 4);
    }
    for (const s of [-1, 1]) {
        const x = s * (h - 0.16),
            L = trnDoorZ(K.zc),
            cut = [za + 0.05];
        for (const z of L) cut.push(z - 0.95, z + 0.95);
        cut.push(zb - 0.05);
        for (let i = 0; i < cut.length; i += 2) {
            const a = cut[i],
                b = cut[i + 1];
            if (b - a < 0.05) continue;
            arkB(x - 0.07, 0, a, x + 0.07, 0.62, b, 0x59636d, S);
            arkB(x - 0.085, 0.6, a, x + 0.085, 0.66, b, TC.or);
            arkB(x - 0.06, 1.26, a, x + 0.06, 1.34, b, 0x8b959f, S);
            trnGx(x, 0.66, a, 1.26, b);
            for (const z of [a, b]) {
                const c = z === a ? z + 0.1 : z - 0.1;
                arkB(x - 0.11, 0, c - 0.1, x + 0.11, 1.38, c + 0.1, 0x49525b, S);
                arkB(x - 0.06, 1.38, c - 0.05, x + 0.06, 1.41, c + 0.05, 0xff7a30, { glow: true });
            }
        }
    }
}

function trnDoorZ(zc) {
    const o = [];
    for (let i = 0; i < ST.n; i++) for (const d of ST.door) o.push(zc + (i - (ST.n - 1) / 2) * ST.car + d);
    return o;
}

function trnPortal(s, z, dz) {
    const S = { seg: 0.9 },
        h = ST.hw,
        W = ST.wall,
        t = ST.tx,
        a = z,
        b = z + dz;
    arkB(s * (h - 0.1), 3.75, a, s * (W + 0.2), 5.6, b, TC.conD, S);
    arkB(s * (h - 0.1), -1.25, a, s * (t - 2.3), 3.75, b, TC.conD, S);
    arkB(s * (t + 2.3), -1.25, a, s * (W + 0.2), 3.75, b, TC.conD, S);
    const f = dz > 0 ? a - 0.06 : a + 0.06;
    for (const q of [-2.42, 2.3])
        arkB(s * (t + q), -1.2, Math.min(a, f), s * (t + q + 0.12), 3.87, Math.max(a, f), TC.or);
    arkB(s * (t - 2.42), 3.75, Math.min(a, f), s * (t + 2.42), 3.87, Math.max(a, f), TC.or);
    ark.halo.push([AK.x + s * (t + 1.7), AK.y1 + 3.2, f, 0.7, [0.5, 0.04, 0.02]]);
    arkB(s * (t + 1.6), 3.1, Math.min(a, f), s * (t + 1.8), 3.3, Math.max(a, f), 0xff3a22, { glow: true });
}

function trnNameSign(g, me, to, x, z, ry) {
    const t =
        trn.g['sg' + me] ||
        (trn.g['sg' + me] = hqTex(768, 256, (k, W, H) => {
            k.fillStyle = '#e9eef2';
            k.fillRect(0, 0, W, H);
            k.fillStyle = '#d8742a';
            k.fillRect(0, 176, W, 22);
            k.fillStyle = '#16202b';
            k.textAlign = 'center';
            k.textBaseline = 'middle';
            k.font = '900 92px sans-serif';
            k.fillText(me, W / 2, 74);
            k.font = '600 24px sans-serif';
            k.fillText(me === ST.A.name ? 'Renrakuguchi' : 'Kanrikyoku', W / 2, 146);
            k.font = '700 28px sans-serif';
            k.fillText(to, W / 2, 228);
            arkLogo(k, 'mark', 66, 62, 62, '#16202b');
        }));
    hqAdd(g, new THREE.PlaneGeometry(2.4, 0.8), hqMat({ map: t, color: 0xaab6c0 }), x, AK.y1 + 1.75, z).rotation.y = ry;
}

const TRN_A = {
    lamps: () => [
        arkL(0, 3.7, 44.5, 0.8, 11, 'f'),
        arkL(-3.8, 2.5, 49.5, 0.75, 5.5, 'f'),
        arkL(0, 3.7, 58, 0.8, 11, 'f'),
        arkL(-1.2, 3.7, 73, 0.72, 11, 'f'),
        arkL(1.2, 3.7, 88, 0.76, 11, 'f'),
        arkL(0, 3.7, 104, 0.66, 10, 'f'),
        arkL(-4.6, 1.6, 43.6, 0.42, 4, 'f'),
        arkL(8.6, 3.2, 110, 0.3, 6, 'r'),
        arkL(-8.6, 3.2, 110, 0.3, 6, 'r'),
    ],
    amb: [0.068, 0.084, 0.106],
    fn: () => {
        const S = { seg: 0.8 },
            A = ST.A,
            H = 5.6,
            h = ST.hw,
            D = AK.dh;
        trnFloor(-h, 40.0, h, A.z1);
        trnHall(
            A.z0,
            A.z1,
            [
                [0, 58],
                [-1.2, 73],
                [1.2, 88],
                [0, 104],
                [1.2, 66, 1],
                [-1.2, 96, 1],
            ],
            { zc: A.zc, col: (z) => z > 57 && z < 110 }
        );
        arkB(-h - 0.2, 0, 40.02, -D, H, 40.22, TC.con, S);
        arkB(D, 0, 40.02, h + 0.2, H, 40.22, TC.con, S);
        arkB(-D, AK.doorH, 40.02, D, H, 40.22, TC.con, S);
        for (const s of [-1, 1]) {
            arkB(s * D, 0, 40.0, s * (D + 0.1), AK.doorH + 0.1, 40.27, TC.steel);
            arkB(s * h, 0, 40.0, s * (h + 0.2), H, A.z0 + 0.3, TC.con, S);
            arkB(s * (h - 0.03), 0, 40.2, s * h, 0.9, A.z0, TC.conD, S);
            arkB(s * (h - 0.05), 0.9, 40.2, s * h, 0.97, A.z0, TC.or);
            for (const z of [43, 47, 51]) arkB(s * (h - 0.14), 0, z - 0.15, s * h, H, z + 0.15, TC.iron, S);
        }
        arkB(-D, AK.doorH, 40.0, D, AK.doorH + 0.1, 40.27, TC.steel);
        arkB(-h, H, 40, h, H + 0.2, A.z0, TC.conD, { seg: 1.2 });
        for (const z of [43, 47, 51]) arkB(-h, H - 0.34, z - 0.15, h, H, z + 0.15, TC.iron, S);
        trnTube(0, 3.9, 44.5, 2.4, false);
        arkTube(-0.9, 3.98, 44.5, -0.9, H, 44.5, 0.012, TC.ironD, 4);
        arkTube(0.9, 3.98, 44.5, 0.9, H, 44.5, 0.012, TC.ironD, 4);
        for (const s of [-1, 1]) {
            trnPortal(s, A.z0, -0.3);
            trnPortal(s, A.z1, 0.3);
        }
        arkB(-h - 0.1, 0, A.z1, h + 0.1, H, A.z1 + 0.3, TC.con, S);
        arkB(-h, 0, A.z1 - 0.03, h, 0.9, A.z1, TC.conD, S);
        arkB(-1.0, 0, A.z1 - 0.06, 1.0, 2.2, A.z1, TC.iron, S);
        arkB(-0.94, 0.02, A.z1 - 0.08, 0.94, 2.14, A.z1 - 0.06, 0x4a525b, S);
        arkB(0.66, 0.95, A.z1 - 0.12, 0.72, 1.25, A.z1 - 0.08, TC.steel);
        {
            const x0 = -5.45,
                x1 = -2.25,
                a = 46.2,
                b = 53.2,
                T = 2.7;
            arkB(x0, T, a, x1, T + 0.12, b, TC.iron, S);
            arkB(x0, 0, a - 0.05, x1, 0.42, a + 0.05, TC.iron, S);
            arkB(x0, 0, b - 0.05, x1, 0.42, b + 0.05, TC.iron, S);
            for (const z of [a, b]) {
                for (const x of [x0 + 0.05, (x0 + x1) / 2, x1])
                    arkB(x - 0.04, 0, z - 0.05, x + 0.04, T, z + 0.05, TC.iron, S);
                trnGz(z, x0, 0.42, x1, T);
                arkB(x0, 1.05, z - 0.03, x1, 1.1, z + 0.03, TC.iron);
            }
            for (const [p, q] of [
                [a, 49.0],
                [50.4, b],
            ]) {
                arkB(x1 - 0.05, 0, p, x1 + 0.05, 0.42, q, TC.iron, S);
                trnGx(x1, 0.42, p, T, q);
                arkB(x1 - 0.03, 1.05, p, x1 + 0.03, 1.1, q, TC.iron);
            }
            for (const z of [a, 47.6, 49.0, 50.4, 51.8, b])
                arkB(x1 - 0.05, 0, z - 0.04, x1 + 0.05, T, z + 0.04, TC.iron, S);
            arkB(x1 - 0.06, 2.2, 49.0, x1 + 0.06, 2.3, 50.4, TC.iron);
            arkB(-3.95, T - 0.06, 47.4, -3.65, T, 52.0, TC.ironD);
            arkB(-3.88, T - 0.09, 47.5, -3.72, T - 0.06, 51.9, TC.tube, { glow: true });
            for (const z of [48.3, 49.7, 51.1]) ark.halo.push([AK.x - 3.8, AK.y1 + T - 0.1, z, 1.5, [0.14, 0.22, 0.3]]);
            arkB(-5.4, 0.4, 46.7, -4.88, 0.48, 52.7, TC.seat, S);
            arkB(-5.44, 0.48, 46.7, -5.34, 0.98, 52.7, TC.seat, S);
            for (const z of [47.0, 49.0, 50.4, 52.4]) arkB(-5.35, 0, z - 0.04, -4.95, 0.4, z + 0.04, TC.steel);
            ark.obs.push(
                [-5.45, 46.6, -4.86, 52.8],
                [-5.5, a - 0.06, x1, a + 0.06],
                [-5.5, b - 0.06, x1, b + 0.06],
                [x1 - 0.06, a, x1 + 0.06, 49.05],
                [x1 - 0.06, 50.35, x1 + 0.06, b]
            );
            arkB(-5.42, 1.35, 49.1, -5.38, 2.05, 50.3, 0xd9dfe4);
        }
        for (const [z, c] of [
            [45.0, 0x9aa0a8],
            [45.42, 0x2f9a58],
        ]) {
            arkB(-5.38, 0, z - 0.18, -4.98, 0.8, z + 0.18, c, S);
            arkB(-5.4, 0.8, z - 0.19, -4.96, 0.84, z + 0.19, 0x4a505a);
        }
        ark.obs.push([-5.5, 42.9, -4.6, 45.65], [4.7, 44.4, 5.5, 46.2]);
        arkB(4.95, 0, 44.5, 5.45, 1.9, 46.1, 0x4d565f, S);
        for (const z of [45.3]) arkB(4.93, 0.1, z - 0.01, 4.95, 1.8, z + 0.01, 0x20252b);
        for (let i = 0; i < 5; i++) {
            ark.leds.push([
                [
                    [4.945, 1.5, 44.75 + i * 0.1],
                    [4.945, 1.5, 44.8 + i * 0.1],
                    [4.945, 1.55, 44.8 + i * 0.1],
                    [4.945, 1.55, 44.75 + i * 0.1],
                ].map((q) => [AK.x + q[0], AK.y1 + q[1], q[2]]),
                hgrRgb([0x4affa0, 0x4affa0, 0xffc24a, 0x4affa0, 0xff5a2a][i]),
                0.13 + i * 0.17,
            ]);
        }
        for (const z of [67.5, 97.5]) {
            arkTube(2.95, 0.5, z, 2.95, 0.9, z, 0.075, 0xb82a22, 10);
            arkTube(2.95, 0.9, z, 2.95, 1.0, z, 0.03, 0x20252b, 6);
        }
        for (const [x, z] of [
            [0, 70.0],
            [0, 91],
        ]) {
            arkB(x - 0.26, 0.4, z - 1.5, x + 0.26, 0.47, z + 1.5, TC.seat, S);
            arkB(x - 0.03, 0.47, z - 1.5, x + 0.03, 0.92, z + 1.5, TC.seat, S);
            for (const d of [-1.2, 1.2]) arkB(x - 0.2, 0, z + d - 0.04, x + 0.2, 0.4, z + d + 0.04, TC.steel);
            ark.obs.push([x - 0.28, z - 1.52, x + 0.28, z + 1.52]);
        }
    },
    lab: (g) => {
        const Y = AK.y1,
            X = AK.x;
        hqReader(g, 17);
        ark.ld[1] = ark.mkDoors(Y, AK.c1 + 0.13, g);
        hqAdd(g, new THREE.PlaneGeometry(0.5, 0.125), ark.fm, X, Y + AK.doorH + 0.28, 40.235);
        arkLiftPose();
        trnLogoAt(g, 'word', 0.46, '#dfe7ee', X, Y + 3.45, 40.24, 0);
        for (const s of [-1, 1])
            for (const z of [64, 79, 94])
                trnNameSign(
                    g,
                    ST.A.name,
                    s > 0 ? '1番線   管理局 方面' : '2番線   到着専用',
                    X + s * (ST.wall - 0.04),
                    z,
                    (-s * Math.PI) / 2
                );
        {
            const t = hqTex(1024, 192, (k, W, H) => {
                    k.fillStyle = '#10161d';
                    k.fillRect(0, 0, W, H);
                    k.fillStyle = '#d8742a';
                    k.fillRect(0, H - 12, W, 12);
                    k.fillRect(W / 2 - 3, 20, 6, H - 50);
                    k.fillStyle = '#eef4f8';
                    k.textBaseline = 'middle';
                    k.textAlign = 'left';
                    k.font = '900 84px sans-serif';
                    k.fillText('←', 28, 84);
                    k.fillText('1', 140, 88);
                    k.font = '700 46px sans-serif';
                    k.fillText('番線', 196, 98);
                    k.fillText('管理局', 322, 92);
                    k.textAlign = 'right';
                    k.font = '900 84px sans-serif';
                    k.fillText('→', W - 28, 84);
                    k.textAlign = 'left';
                    k.fillText('2', 546, 88);
                    k.font = '700 46px sans-serif';
                    k.fillText('番線', 602, 98);
                    k.fillText('到着専用', 716, 92);
                }),
                M = hqMat({ map: t, color: 0xc8d4de });
            hqAdd(g, new THREE.PlaneGeometry(4.6, 0.86), M, X, Y + 3.15, 54.2).rotation.y = Math.PI;
        }
        trnBoards(g, 'A', [
            [64, Math.PI],
            [64.02, 0],
            [82, Math.PI],
            [82.02, 0],
        ]);
        trnClock(g, X, Y + 3.15, 58.6);
        hqLabel(g, '待 合 室', 1.1, 0.24, '#10161d', '#e6f4ff', X - 2.18, Y + 2.48, 49.7, Math.PI / 2);
        {
            const t = hqTex(256, 160, (k, W, H) => {
                k.fillStyle = '#eef2f5';
                k.fillRect(0, 0, W, H);
                k.fillStyle = '#16202b';
                k.font = '900 23px sans-serif';
                k.textAlign = 'center';
                k.fillText('この先で見たものは', W / 2, 52);
                k.fillText('外で話さないこと', W / 2, 88);
                k.fillStyle = '#d8742a';
                k.fillRect(24, 108, W - 48, 5);
                arkLogo(k, 'word', W / 2, 134, 18, '#16202b');
            });
            hqAdd(
                g,
                new THREE.PlaneGeometry(1.16, 0.68),
                hqMat({ map: t, color: 0xb8c4ce }),
                X - 5.37,
                Y + 1.7,
                49.7
            ).rotation.y = Math.PI / 2;
        }
        for (const s of [-1, 1])
            hqLabel(
                g,
                '駆け込み乗車はおやめください',
                1.9,
                0.16,
                '#d8742a',
                '#10161d',
                X + s * (ST.hw - 0.24),
                Y + 0.34,
                82.5,
                (-s * Math.PI) / 2
            );
        if (RVD.g) {
            const v = new THREE.Group();
            RVD.g.children.forEach((o) => {
                const q = new THREE.Mesh(
                    o.geometry,
                    o.material === RVD.g.userData.mo ? hqMat({ vertexColors: true, color: 0x8794a2 }) : o.material
                );
                q.position.copy(o.position);
                q.quaternion.copy(o.quaternion);
                q.renderOrder = o.renderOrder;
                q.raycast = () => {};
                q.userData.noMerge = true;
                v.add(q);
            });
            v.position.copy(RVD.g.position);
            v.position.x += X - 5.42 - 15.5;
            v.position.y += Y - ELV.y[2];
            v.position.z += 39.0;
            g.add(v);
        }
    },
};

function trnVendNear(p) {
    return !!trn.g.A && Math.abs(p.y - AK.y1 - ST.A.h) < 0.8 && Math.hypot(p.x - AK.x + 4.1, p.z - 43.6) < 1.5;
}

const TRN_B = {
    lamps: () => [
        arkL(0, 3.7, -40, 0.85, 12, 'f'),
        arkL(0, 3.7, -26, 0.85, 12, 'f'),
        arkL(0, 3.7, -12, 0.85, 12, 'f'),
        arkL(0, 3.7, 3, 0.95, 12, 'f'),
        arkL(0, 1.2, 15, 0.7, 9, 'f'),
        arkL(0, -2.8, 21, 0.7, 9, 'f'),
        arkL(-9, 2, -49, 0.35, 7, 'r'),
        arkL(9, 2, -49, 0.35, 7, 'r'),
        arkL(0, 2.4, 9, 0.35, 6, 'a'),
    ],
    amb: [0.06, 0.072, 0.088],
    fn: () => {
        const S = { seg: 0.8 },
            B = ST.B,
            H = 5.6,
            h = ST.hw,
            W = ST.wall,
            e0 = ST.esc[0],
            e1 = ST.esc[1],
            X = AK.x,
            Y = AK.y1,
            w = 3.4;
        trnFloor(-h, B.z0, h, B.z1, 0x868e96);
        trnHall(
            B.z0,
            B.z1,
            [
                [0, -40],
                [0, -26],
                [0, -12],
                [0, 3],
            ],
            { zc: B.zc, col: (z) => z > -47 && z < 6 }
        );
        for (const s of [-1, 1]) {
            trnPortal(s, B.z0, -0.3);
            trnPortal(s, B.z1, 0.3);
            arkB(s * w, 0, B.z1, s * (h + 0.1), H, B.z1 + 0.3, TC.con, S);
            arkB(s * w, 0, B.z1 - 0.05, s * (w + 0.12), 3.4, B.z1, TC.or);
        }
        arkB(-h - 0.1, 0, B.z0 - 0.3, h + 0.1, H, B.z0, TC.con, S);
        arkB(-w, 3.4, B.z1, w, H, B.z1 + 0.3, TC.con, S);
        arkB(-w, 3.3, B.z1 - 0.05, w, 3.42, B.z1, TC.or);
        trnFloor(-w, B.z1, w, e0, 0x868e96);
        const q = (x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, c, gl) =>
                arkQ(
                    [X + x0, Y + y0, z0],
                    [X + x1, Y + y1, z1],
                    [X + x2, Y + y2, z2],
                    [X + x3, Y + y3, z3],
                    [X, Y + (y0 + y2) / 2 + (c === 0x555d66 ? 9 : -0.5), (z0 + z2) / 2],
                    c,
                    0.9,
                    gl
                ),
            dy = -B.h;
        for (const s of [-1, 1]) {
            q(
                s * w,
                -0.4,
                e0 - 0.3,
                s * w,
                dy - 0.4,
                e1 + 0.6,
                s * w,
                dy + 3.4,
                e1 + 0.6,
                s * w,
                3.4,
                e0 - 0.3,
                TC.con
            );
            q(
                s * (w - 0.02),
                1.15,
                e0 - 0.2,
                s * (w - 0.02),
                dy + 1.15,
                e1 + 0.5,
                s * (w - 0.02),
                dy + 1.22,
                e1 + 0.5,
                s * (w - 0.02),
                1.22,
                e0 - 0.2,
                TC.or
            );
            q(
                s * (w - 0.03),
                2.6,
                e0,
                s * (w - 0.03),
                dy + 2.6,
                e1,
                s * (w - 0.03),
                dy + 2.66,
                e1,
                s * (w - 0.03),
                2.66,
                e0,
                TC.tube,
                true
            );
        }
        q(-w, 3.4, e0 - 0.3, -w, dy + 3.4, e1 + 0.6, w, dy + 3.4, e1 + 0.6, w, 3.4, e0 - 0.3, TC.conD);
        q(-w, -0.55, e0, -w, dy - 0.55, e1, w, dy - 0.55, e1, w, -0.55, e0, 0x555d66);
        for (let i = 0; i < 8; i++) {
            const u = (i + 0.5) / 8,
                z = e0 + (e1 - e0) * u,
                y = dy * u + 3.36;
            hgrBeam([X - w, Y + y, z], [X + w, Y + y, z], 0.24, 0.16, TC.iron);
            for (const s of [-1, 1]) ark.halo.push([X + s * (w - 0.05), Y + dy * u + 2.63, z, 1.5, [0.1, 0.17, 0.24]]);
        }
        {
            const n = 40;
            for (let i = 0; i < n; i++) {
                const u = (i + 0.5) / n,
                    z = e0 + (e1 - e0) * u,
                    d = (e1 - e0) / n / 2,
                    y = (dy * (i + 1)) / n + 0.1;
                arkB(-0.72, y - 0.24, z - d, 0.72, y, z + d + 0.02, 0x858d95, { skip: 'y-' });
                arkB(-0.72, y, z + d - 0.05, 0.72, y + 0.005, z + d, TC.yel, { skip: 'y-' });
            }
        }
        for (const x of [-2.55, -0.9, 0.9, 2.55]) {
            const P = (o, z) => [X + x, Y + dy * Math.max(0, Math.min(1, (z - e0) / (e1 - e0))) + o, z];
            hgrBeam(P(0.1, e0), P(0.1, e1), 0.2, 0.66, 0x5d6771);
            hgrBeam(P(0.95, e0), P(0.95, e1), 0.1, 0.08, 0x16191d);
            for (const [a, b] of [
                [e0 - 0.75, e0],
                [e1, e1 + 0.75],
            ]) {
                hgrBeam(P(0.1, a), P(0.1, b), 0.2, 0.66, 0x5d6771);
                hgrBeam(P(0.95, a), P(0.95, b), 0.1, 0.08, 0x16191d);
            }
            trn.gl.push([
                [x, 0.42, e0],
                [x, dy + 0.42, e1],
                [x, dy + 0.92, e1],
                [x, 0.92, e0],
            ]);
            ark.obs.push([x - 0.11, e0 - 0.75, x + 0.11, e1 + 0.75, -0.8, 11]);
        }
    },
    lab: (g) => {
        const Y = AK.y1,
            X = AK.x;
        for (const s of [-1, 1])
            for (const z of [-38, -20, -3])
                trnNameSign(
                    g,
                    ST.B.name,
                    s > 0 ? '1番線   到着専用' : '2番線   連絡口 方面',
                    X + s * (ST.wall - 0.04),
                    z,
                    (-s * Math.PI) / 2
                );
        trnBoards(g, 'B', [
            [-30, Math.PI],
            [-29.98, 0],
            [-8, Math.PI],
            [-7.98, 0],
        ]);
        trnClock(g, X, Y + 3.15, -14);
        hqLabel(g, '↓  改札・管理局', 3.0, 0.42, '#10161d', '#eef4f8', X, Y + 3.02, ST.B.z1 - 0.07, Math.PI);
        const I = (trn.steps = new THREE.InstancedMesh(
            new THREE.BoxGeometry(1.34, 0.34, 0.42),
            hqMat({
                map: hqTex(64, 64, (k) => {
                    k.fillStyle = '#4a525a';
                    k.fillRect(0, 0, 64, 64);
                    for (let x = 0; x < 64; x += 4) {
                        k.fillStyle = x % 8 ? '#30363c' : '#6a737c';
                        k.fillRect(x, 0, 2, 64);
                    }
                    k.fillStyle = '#c99a22';
                    k.fillRect(0, 58, 64, 6);
                }),
            }),
            68
        ));
        I.frustumCulled = false;
        I.userData.noMerge = true;
        I.raycast = () => {};
        g.add(I);
    },
};

const TRN_G = {
    lamps: () => [
        arkL(0, 4.2, 27, 1.0, 11, 'f'),
        arkL(-4.6, 4.2, 33.4, 0.85, 10, 'f'),
        arkL(4.6, 4.2, 33.4, 0.85, 10, 'f'),
        arkL(5.5, 2.2, 33, 0.55, 4, 'a'),
        arkL(-2.9, 2.3, 38.6, 0.55, 4, 'y'),
        arkL(2.9, 2.3, 38.6, 0.55, 4, 'y'),
        arkL(0, 3.4, 35.6, 0.45, 5, 'a'),
    ],
    amb: [0.075, 0.085, 0.1],
    fn: () => {
        const S = { seg: 0.8 },
            H = 4.8,
            a = 24.0,
            b = 36.9,
            W = 7,
            w = 3.4;
        trnFloor(-W, a, W, b, 0x8b939b);
        for (const s of [-1, 1]) {
            arkB(s * W, 0, a, s * (W + 0.2), H, b, TC.con, S);
            arkB(s * (W - 0.03), 0, a, s * W, 1.0, b, TC.conD, S);
            arkB(s * (W - 0.05), 1.0, a, s * W, 1.07, b, TC.or);
            arkB(s * w, 0, a - 0.2, s * (W + 0.2), H, a, TC.con, S);
            arkB(s * 3.95, 0, b, s * (W + 0.2), H, b + 0.2, TC.con, S);
            arkB(s * 1.75, 2.6, b, s * 3.95, H, b + 0.2, TC.con, S);
            arkB(s * 1.75, -0.3, b, s * 3.95, 0, 40.3, 0x7b828a, S);
            arkB(s * 1.72, 0, b, s * 1.84, 2.6, 40.05, TC.conD, S);
            arkB(s * 3.9, 0, b, s * 4.02, 2.6, 40.05, TC.conD, S);
            arkB(s * 1.75, 2.6, b, s * 3.95, 2.75, 40.05, TC.conD, S);
            for (const x of [1.84, 3.86]) arkB(s * x, 0, b - 0.06, s * (x + 0.1), 2.66, b, TC.or);
            arkB(s * 1.84, 2.58, b - 0.06, s * 3.96, 2.68, b, TC.or);
            arkB(s * 2.6, 2.54, 38.1, s * 3.1, 2.6, 39.1, 0xffeec0, { glow: true });
            ark.halo.push([AK.x + s * 2.85, AK.y1 + 2.5, 38.6, 1.6, [0.3, 0.24, 0.12]]);
        }
        arkB(-w, 3.35, a - 0.2, w, H, a, TC.con, S);
        arkB(-W, H, a, W, H + 0.2, b, TC.conD, { seg: 1.2 });
        for (let z = a + 1.5; z < b; z += 3.6) arkB(-W, H - 0.3, z - 0.14, W, H, z + 0.14, TC.iron, S);
        arkB(-1.75, 0, b, 1.75, H, b + 0.2, TC.iron, S);
        for (const s of [-1, 1]) arkB(s * 1.62, 0, b - 0.05, s * 1.75, H, b, TC.or);
        trnTube(0, 4.25, 27, 3, false);
        trnTube(-4.6, 4.25, 33.4, 2.4, false);
        trnTube(4.6, 4.25, 33.4, 2.4, false);
        for (const x of [-2.7, -0.9, 0.9, 2.7]) {
            arkB(x - 0.15, 0, 29.0, x + 0.15, 0.98, 31.0, 0x59636d, S);
            arkB(x - 0.16, 0.98, 28.96, x + 0.16, 1.06, 31.04, 0x20262d, S);
            arkB(x - 0.155, 0.62, 29.0, x + 0.155, 0.68, 31.0, TC.or);
            arkB(x - 0.05, 1.06, 30.7, x + 0.05, 1.075, 30.95, 0x6affb0, { glow: true });
            ark.obs.push([x - 0.16, 28.95, x + 0.16, 31.05]);
        }
        for (const s of [-1, 1]) {
            arkB(s * 2.85, 0, 29.96, s * W, 0.14, 30.04, TC.iron, S);
            arkB(s * 2.85, 1.5, 29.97, s * W, 1.56, 30.03, TC.steel);
            for (const x of [2.9, 4.3, 5.7, 6.95]) arkB(s * (x - 0.03), 0, 29.96, s * (x + 0.03), 1.56, 30.04, TC.iron);
            trnGz(30, s * 2.85, 0.14, s * W, 1.5);
            ark.obs.push([Math.min(s * 2.85, s * W), 29.9, Math.max(s * 2.85, s * W), 30.1]);
        }
        {
            const x0 = 4.3,
                x1 = 6.95,
                p = 31.6,
                r = 35.0;
            arkB(x0 - 0.06, 0, p, x0 + 0.06, 1.0, r, TC.iron, S);
            arkB(x0, 0, p - 0.06, x1, 1.0, p + 0.06, TC.iron, S);
            arkB(x0, 0, r - 0.06, x1, 2.6, r + 0.06, TC.iron, S);
            arkB(x0 - 0.22, 1.0, p - 0.1, x0 + 0.34, 1.05, r, 0x8b959f);
            arkB(x0 - 0.1, 2.5, p - 0.1, x1, 2.66, r + 0.06, TC.iron, S);
            for (const z of [p, 33.3, r]) arkB(x0 - 0.05, 1.0, z - 0.04, x0 + 0.05, 2.5, z + 0.04, TC.iron);
            trnGx(x0, 1.05, p, 2.5, r);
            trnGz(p, x0, 1.0, x1, 2.5);
            arkB(5.0, 2.44, 32.2, 6.4, 2.5, 34.4, 0xffd9a0, { glow: true });
            ark.halo.push([AK.x + 5.7, AK.y1 + 2.4, 33.3, 2.0, [0.26, 0.17, 0.07]]);
            arkB(x0 + 0.1, 1.05, 32.3, x0 + 0.16, 1.42, 32.9, 0x14181d);
            arkB(x0 + 0.16, 1.09, 32.34, x0 + 0.17, 1.39, 32.86, 0x3fc8b8, { glow: true });
            arkB(5.5, 0.4, 32.9, 6.0, 0.48, 33.4, 0x2b2f34);
            arkB(5.95, 0.48, 32.9, 6.02, 1.0, 33.4, 0x2b2f34);
            arkB(5.7, 0, 33.1, 5.8, 0.4, 33.2, TC.steel);
            ark.obs.push([x0 - 0.24, p - 0.12, W, r + 0.08]);
        }
        for (const z of [32.2, 33.6]) {
            arkB(-6.9, 0.4, z - 0.6, -6.35, 0.48, z + 0.6, TC.seat, S);
            arkB(-6.95, 0.48, z - 0.6, -6.85, 0.95, z + 0.6, TC.seat, S);
            for (const d of [-0.45, 0.45]) arkB(-6.8, 0, z + d - 0.03, -6.45, 0.4, z + d + 0.03, TC.steel);
        }
        ark.obs.push([-7, 31.5, -6.33, 34.3]);
    },
    lab: (g) => {
        const X = AK.x,
            Y = AK.y1;
        trnLogoAt(g, 'mark', 1.05, '#e8eef3', X, Y + 2.75, 36.83, Math.PI);
        trnLogoAt(g, 'word', 0.34, '#e8eef3', X, Y + 1.85, 36.83, Math.PI);
        hqLabel(g, '管 理 局', 1.3, 0.24, '#3b424b', '#d8a070', X, Y + 1.45, 36.84, Math.PI);
        hqReader(g, 18);
        hqLabel(g, '関係者以外 立入禁止', 3.3, 0.34, '#10161d', '#ff9a55', X, Y + 3.15, 28.9, Math.PI);
        hqLabel(g, '↑  電車のりば', 2.4, 0.34, '#10161d', '#eef4f8', X, Y + 3.15, 28.92, 0);
        hqLabel(g, '受 付', 0.8, 0.2, '#10161d', '#ffd9a0', X + 4.18, Y + 2.58, 33.3, -Math.PI / 2);
        for (const s of [-1, 1])
            hqLabel(g, '非常用エレベーター', 1.2, 0.14, '#10161d', '#ff9a55', X + s * 2.9, Y + 2.84, 36.84, Math.PI);
        trn.flap = [];
        for (const x of [-1.8, 0, 1.8])
            for (const s of [-1, 1]) {
                const m = hqAdd(
                    g,
                    new THREE.BoxGeometry(0.72, 0.62, 0.05),
                    trn.flM ||
                        (trn.flM = hqMat({
                            color: 0xa9b3bc,
                            map: hqTex(96, 80, (k, W, H) => {
                                k.fillStyle = '#b5601f';
                                k.fillRect(0, 0, W, H);
                                k.fillStyle = '#20262d';
                                for (let x = -80; x < W; x += 32) {
                                    k.beginPath();
                                    k.moveTo(x, H);
                                    k.lineTo(x + 16, H);
                                    k.lineTo(x + 56, H - 40);
                                    k.lineTo(x + 40, H - 40);
                                    k.fill();
                                }
                                k.fillRect(0, 0, W, 6);
                            }),
                        })),
                    X + x + s * 0.38,
                    Y + 0.68,
                    30
                );
                m.userData.s = [X + x, s];
                trn.flap.push(m);
            }
        const o = (trn.gobs = [-2.7, 29.85, 2.7, 30.15, -0.6, 2.4]);
        ark.obs.push(o);
    },
};
