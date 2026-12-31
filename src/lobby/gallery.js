// ===== 広間の上の通路(張り出し)と、そこへ上がるガラス張りのエレベーター3号機(接頭辞 gal*) =====
// 位置: 橙の机の左の壁ぎわ。1階(0)・2階(4.7)・3階(9.2)。扉は広間の側(+x)。上の階は、かごの前を回り込む踊り場で通路の奥までつながる
// 歩ける所は床の表(lobbyHF)ではなく GAL_FLOOR の四角で決める(1階と重なるため)。手すりは越えられない
// 知らせは 'hq' イベントの 'g3,動き,階,今の階'。かごは押した合図から各自の画面で同じ動きをする。操作盤の「エレベーター停止」でも止まる
const G3L = {
    x0: -11.6,
    x1: -8.8,
    z0: 17.3,
    z1: 20.7,
    cz: 19,
    bx: -11.3,
    fx: -9.24,
    hw: 1.2,
    dh: 0.82,
    doorH: 2.35,
    bz: 20.2,
    y: [0, 4.7, 9.2],
    name: ['1', '2', '3'],
    holdSec: 6,
    top: 12.4,
    lx: -7.2,
    lz: 15,
};
const GAL_FLOOR = [
    [-11.6, -10.7, -9.62, 17.3],
    [-9.8, 15.1, -7.24, 17.3],
    [-8.8, 15.1, -7.24, 21.95],
    [13.02, -10.7, 15, 21.3],
]; // 西の通路・踊り場・かごの前・東の通路 [x0, z0, x1, z1]
const gal = {
    built: false,
    y: 0,
    floor: 0,
    moving: false,
    from: 0,
    to: 0,
    t: 0,
    sec: 5,
    open: 0,
    want: 0,
    hold: 0,
    wait: 0,
    go: null,
    calls: [],
    cab: null,
    dc: [],
    dl: [],
    face: '',
    fc: null,
    ft: null,
};
function galIn(p) {
    return p.x > -11.4 && p.x < -9.15 && Math.abs(p.z - G3L.cz) < 1.3 && Math.abs(p.y - gal.y) < 1.2;
}
function galLevel(y) {
    return y > 8.7 ? 2 : y > 4.2 ? 1 : 0;
}
function galOn(x, z, k) {
    k = k || 0;
    for (const q of GAL_FLOOR) if (x >= q[0] - k && x <= q[2] + k && z >= q[1] - k && z <= q[3] + k) return true;
    return false;
}
// true=ふさがる / false=通れる / null=このあたりではない
function galBlocked(x, z, y) {
    if (x > 15.4 || z > 22.4) return null;
    const r = PLAYER_RADIUS * 0.9,
        dz = Math.abs(z - G3L.cz);
    if (x < G3L.x1 + r && dz < 1.7 + r && y < 13) {
        const pass = !gal.moving && Math.abs(y - gal.y) < 1.2 && gal.open > 0.75 && dz <= G3L.dh - r;
        if (x > G3L.fx - r) {
            if (!pass) return true;
        } else return !(Math.abs(y - gal.y) < 1.0 && x >= G3L.bx + r && dz <= G3L.hw - r);
        return false;
    }
    if (y < 4.2 || y > 12.4 || !galOn(x, z, 0.35)) return null;
    for (const o of LHF_OFF) {
        const a = x + o[0] * r,
            b = z + o[1] * r;
        if (!galOn(a, b) && !(a < G3L.x1 && Math.abs(b - G3L.cz) < G3L.dh)) return true;
    }
    return false;
}
function galGround(x, z, y) {
    if (x > 15.4 || z > 22.4) return null;
    if (x < -8.95 && Math.abs(z - G3L.cz) < 1.35 && Math.abs(y - gal.y) < 1.5) return gal.y;
    return y > 4.2 && (galOn(x, z) || (x < G3L.x1 && x > -9.3 && Math.abs(z - G3L.cz) < 0.9))
        ? G3L.y[galLevel(y)]
        : null;
}
// ---- 動かない形(本体の頂点に混ぜる) ----
function galBuildStatic() {
    const E = G3L,
        S = HC.steel,
        D = HC.steelD,
        G = HC.grey,
        s = { seg: 0.9 };
    // 上の通路: 机の手前までは手すりつき。踊り場につながる所は手すりなし
    const fW = hgrFrame('x+', E.x0);
    for (const f of [1, 2]) {
        const y = E.y[f],
            X = E.lx,
            slab = (a, b, c, d) => hgrBox(a, y - 0.36, b, c, y, d, G, { seg: 1.0 });
        hgrBalcony(fW, HGR.z0 + 0.6, E.lz, y, 2.0, G);
        slab(E.x0, E.lz, -9.6, E.z0);
        slab(-9.6, E.lz, X, E.z0);
        slab(E.x1, E.z0, X, HGR.z1);
        const edge = (a, b, c, d) => {
            hgrBox(a, y - 0.5, b, c, y - 0.42, d, G);
            hgrBox(a, y - 0.02, b, c, y + 0.08, d, G);
        };
        edge(X - 0.02, E.lz - 0.14, X + 0.14, HGR.z1);
        edge(-9.6, E.lz - 0.14, X, E.lz + 0.02);
        edge(E.x1 - 0.14, E.z1, E.x1 + 0.02, HGR.z1);
        hgrRail(hgrFrame('x+', X), E.lz, HGR.z1 - 0.1, y + 0.08, 0.04, G);
        hgrRail(hgrFrame('z+', E.lz), -9.55, X, y + 0.08, -0.04, G);
        hgrRail(hgrFrame('x+', E.x1), E.z1 + 0.05, HGR.z1 - 0.1, y + 0.08, -0.06, G);
        hgrBox(E.x0 + 0.02, y + 0.004, HGR.z0 + 0.7, -9.75, y + 0.012, E.z0, 0x8f91a6, { seg: 1.2, skip: 'y-' });
        hgrBox(E.x1 + 0.1, y + 0.004, E.lz + 0.1, X - 0.1, y + 0.012, HGR.z1 - 0.1, 0x8f91a6, { seg: 1.2, skip: 'y-' });
        for (const [a, b] of [
            [
                [X - 0.1, E.lz + 0.15],
                [X - 0.1, E.lz + 1.6],
            ],
            [
                [X - 0.1, HGR.z1 - 0.35],
                [X - 0.1, HGR.z1 - 1.8],
            ],
        ])
            hgrBeam([a[0], y - 1.4, a[1]], [b[0], y - 0.4, b[1]], 0.1, 0.12, S);
    }
    // 踊り場を支える柱
    for (const z of [E.lz + 0.08, HGR.z1 - 0.3]) {
        hgrBox(E.lx - 0.2, 0, z - 0.1, E.lx, E.y[2] - 0.36, z + 0.1, S, { seg: 1.2 });
        hgrBox(E.lx - 0.28, 0, z - 0.18, E.lx + 0.08, 0.12, z + 0.18, D);
        hgrHf(E.lx - 0.25, z - 0.12, E.lx, z + 0.13, null);
    }
    // かごの通り道: 青い鉄骨の柱と横の帯。面はガラス(galBuild)
    for (const z of [E.z0, E.z1])
        for (const x of [E.x0 + 0.08, E.x1 - 0.12])
            hgrBox(x - 0.08, 0, z - 0.1, x + 0.12, E.top, z + 0.1, S, { seg: 1.2 });
    hgrBox(E.x0, E.top, E.z0 - 0.1, E.x1, E.top + 0.3, E.z1 + 0.1, D, { seg: 1 });
    for (const y of [0, 2.45, 4.34, 7.15, 8.84, 11.65])
        for (const z of [E.z0, E.z1])
            hgrBox(E.x0, y, z - 0.07, E.x1, y + (y === 4.34 || y === 8.84 ? 0.36 : 0.16), z + 0.07, D);
    for (const z of [E.cz - 0.95, E.cz + 0.95]) hgrBeam([E.x0 + 0.06, 0, z], [E.x0 + 0.06, E.top, z], 0.08, 0.1, D); // 壁のレール
    for (const f of [0, 1, 2]) {
        // 乗り口の枠
        const b = E.y[f],
            a = E.cz - E.dh,
            c = E.cz + E.dh,
            h = b + E.doorH,
            x0 = E.x1 - 0.22;
        for (const z of [a - 0.14, c]) hgrBox(x0, b, z, E.x1 + 0.02, h + 0.14, z + 0.14, S);
        hgrBox(x0, h, a - 0.14, E.x1 + 0.02, h + 0.62, c + 0.14, D);
        hgrBox(x0 - 0.1, b - 0.05, a, E.x1 + 0.02, b + 0.012, c, 0x8a90a0);
        hgrBox(x0, b + 2.35, E.z0, E.x1, b + 2.5, E.z1, D);
        hgrBox(E.x1 - 0.06, b + 0.84, E.bz - 0.13, E.x1 + 0.025, b + 1.4, E.bz + 0.13, 0xd3d8e2);
        hgrBox(E.x1, h + 0.14, E.cz - 0.36, E.x1 + 0.05, h + 0.5, E.cz + 0.36, 0x10141e);
    }
    for (const y of [E.y[1], E.y[2]]) hgrBox(E.x1 - 0.22, y - 0.5, E.z0, E.x1, y - 0.03, E.z1, D);
    hgrHf(E.x0, E.z0 - 0.1, E.x1, E.z1 + 0.1, 0);
}
// ---- 動く形 ----
function galBuild() {
    const E = G3L,
        cx = (E.bx + E.fx) / 2,
        z0 = E.cz - E.hw,
        z1 = E.cz + E.hw,
        T = 2.5,
        C = 0xe4e8f0,
        glass = new THREE.MeshBasicMaterial({
            color: 0xa8dcff,
            transparent: true,
            opacity: 0.17,
            depthWrite: false,
            side: THREE.DoubleSide,
        });
    gal.cab = hgrCapture(
        () => {
            const s = { seg: 0.4 };
            hgrBox(E.bx - 0.06, -0.14, z0 - 0.06, E.fx + 0.06, 0.02, z1 + 0.06, 0x4a5a80, s);
            hgrBox(E.bx - 0.06, T, z0 - 0.06, E.fx + 0.06, T + 0.1, z1 + 0.06, C, s);
            hgrBox(E.bx - 0.06, 0, z0, E.bx, T, z1, C, s);
            for (const z of [z0, z1])
                for (const x of [E.bx, E.fx - 0.06]) hgrBox(x, 0, z - 0.04, x + 0.06, T, z + 0.04, 0xc3c9d6);
            for (const z of [z0, z1]) {
                hgrBox(E.bx, 0.02, z - 0.03, E.fx, 0.22, z + 0.03, 0x8a92a6);
                hgrBeam(
                    [E.bx, 1.0, z + (z < E.cz ? 0.08 : -0.08)],
                    [E.fx, 1.0, z + (z < E.cz ? 0.08 : -0.08)],
                    0.045,
                    0.045,
                    0xf2f4f8
                );
            }
            for (const [a, b] of [
                [z0, E.cz - E.dh],
                [E.cz + E.dh, z1],
            ])
                hgrBox(E.fx - 0.05, 0, a, E.fx, T, b, 0xc3c9d6, s);
            hgrBox(E.fx - 0.05, E.doorH, E.cz - E.dh, E.fx, T, E.cz + E.dh, 0xc3c9d6, s);
            hgrBox(cx - 0.55, T - 0.03, E.cz - 0.75, cx + 0.55, T - 0.01, E.cz + 0.75, 0xffffff, { glow: true });
            hgrBox(E.fx - 0.075, 0.86, E.cz + E.dh + 0.06, E.fx - 0.05, 1.72, E.cz + E.dh + 0.3, 0xeef0f5);
        },
        { spots: [[cx, 2.45, E.cz, 0.95, 60, 1]], floorY: 0, unlit: false }
    );
    gal.cab.traverse((m) => {
        m.raycast = () => {};
    });
    lobbyGroup.add(gal.cab);
    const pane = (par, w, h, x, y, z, ry) => {
        const m = hqAdd(par, new THREE.PlaneGeometry(w, h), glass, x, y, z);
        m.rotation.y = ry || 0;
        m.renderOrder = 4;
        return m;
    };
    for (const z of [z0, z1]) pane(gal.cab, E.fx - E.bx, T - 0.22, cx, (T + 0.22) / 2, z);
    for (const z of [E.z0, E.z1]) pane(lobbyGroup, E.x1 - E.x0 - 0.3, E.top, (E.x0 + E.x1) / 2, E.top / 2, z);
    const sw = E.cz - E.dh - 0.14 - E.z0 - 0.1;
    for (const f of [0, 1, 2])
        for (const s of [-1, 1])
            pane(lobbyGroup, sw, 2.35, E.x1 - 0.1, E.y[f] + 1.18, E.cz + s * (E.dh + 0.14 + sw / 2), Math.PI / 2);
    for (const [a, b] of [
        [2.97, 4.2],
        [7.67, 8.7],
    ])
        pane(lobbyGroup, E.z1 - E.z0 - 0.2, b - a, E.x1 - 0.1, (a + b) / 2, E.cz, Math.PI / 2);
    const door = (s) => {
        const g = hgrCapture(
            () => {
                const w = E.dh;
                for (const [a, b, c, d] of [
                    [0.006, 0.07, 0.02, E.doorH],
                    [w - 0.05, w + 0.02, 0.02, E.doorH],
                    [0.07, w - 0.05, 0.02, 0.2],
                    [0.07, w - 0.05, E.doorH - 0.12, E.doorH],
                ])
                    hgrBox(-0.025, c, s * a, 0.025, d, s * b, 0xaab4c8);
            },
            { spots: [], floorY: 0, unlit: true }
        );
        g.traverse((m) => {
            m.raycast = () => {};
        });
        pane(g, E.dh - 0.1, E.doorH - 0.3, 0, 1.22, (s * E.dh) / 2, Math.PI / 2);
        return g;
    };
    for (const s of [-1, 1]) {
        const d = door(s);
        d.position.x = E.fx + 0.06;
        gal.cab.add(d);
        gal.dc.push(d);
    }
    for (const f of [0, 1, 2])
        gal.dl.push(
            [-1, 1].map((s) => {
                const d = door(s);
                d.position.set(E.x1 - 0.3, E.y[f], 0);
                lobbyGroup.add(d);
                return d;
            })
        );
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 64;
    gal.fc = cv.getContext('2d');
    gal.ft = new THREE.CanvasTexture(cv);
    const fm = hqMat({ map: gal.ft });
    for (const f of [0, 1, 2])
        hqAdd(
            lobbyGroup,
            new THREE.PlaneGeometry(0.6, 0.3),
            fm,
            E.x1 + 0.056,
            E.y[f] + E.doorH + 0.32,
            E.cz
        ).rotation.y = Math.PI / 2;
    hqAdd(gal.cab, new THREE.PlaneGeometry(0.3, 0.12), fm, E.fx - 0.056, 2.42, E.cz).rotation.y = -Math.PI / 2;
    const ic = (k) =>
        hqTex(96, 96, (x) => {
            x.fillStyle = '#f7f8fb';
            x.fillRect(0, 0, 96, 96);
            x.strokeStyle = '#8a92a6';
            x.lineWidth = 7;
            x.beginPath();
            x.arc(48, 48, 43, 0, 7);
            x.stroke();
            x.fillStyle = '#2a3142';
            const t = (a) => {
                x.beginPath();
                for (let i = 0; i < 6; i += 2) x[i ? 'lineTo' : 'moveTo'](a[i], a[i + 1]);
                x.fill();
            };
            if (k === 'up') t([48, 24, 72, 66, 24, 66]);
            else if (k === 'dn') t([48, 72, 72, 30, 24, 30]);
            else if (k === 'ud') {
                t([48, 14, 68, 42, 28, 42]);
                t([48, 82, 68, 54, 28, 54]);
            } else if (k === 'open') {
                t([42, 28, 42, 68, 16, 48]);
                t([54, 28, 54, 68, 80, 48]);
            } else if (k === 'close') {
                t([18, 28, 18, 68, 44, 48]);
                t([78, 28, 78, 68, 52, 48]);
            } else {
                x.font = 'bold 52px sans-serif';
                x.textAlign = 'center';
                x.textBaseline = 'middle';
                x.fillText(k, 48, 51);
            }
        });
    const bg = new THREE.CircleGeometry(0.066, 20),
        pz = E.cz + E.dh + 0.18,
        lit = (op, f) => () =>
            (op === 'go' || op === 'call') &&
            ((gal.moving && gal.to === f) || gal.go === f || gal.calls.indexOf(f) >= 0);
    for (const [k, op, f, y] of [
        ['3', 'go', 2, 1.6],
        ['2', 'go', 1, 1.45],
        ['1', 'go', 0, 1.3],
        ['open', 'open', 0, 1.13],
        ['close', 'close', 0, 0.98],
    ]) {
        const m = hqAdd(gal.cab, bg, hqMat({ map: ic(k) }), E.fx - 0.08, y, pz);
        m.rotation.y = -Math.PI / 2;
        elv.btns.push({
            mesh: m,
            op: 'g' + op,
            f: f,
            inCab: false,
            lit: 0,
            ok: () => galIn(player.position),
            on: lit(op, f),
            fn: () => galBtn(op, f),
        });
    }
    for (const [k, f] of [
        ['up', 0],
        ['ud', 1],
        ['dn', 2],
    ]) {
        const m = hqAdd(lobbyGroup, bg, hqMat({ map: ic(k) }), E.x1 + 0.032, E.y[f] + 1.12, E.bz);
        m.rotation.y = Math.PI / 2;
        elv.btns.push({
            mesh: m,
            op: 'gcall',
            f: f,
            inCab: false,
            lit: 0,
            ok: () => !galIn(player.position) && galLevel(player.position.y) === f,
            on: lit('call', f),
            fn: () => galBtn('call', f),
        });
    }
    hqLabel(lobbyGroup, '展望通路  2F・3F', 1.5, 0.2, '#1c2740', '#dff2ff', E.x1 + 0.03, 2.98, E.cz, Math.PI / 2, 40);
    gal.built = true;
    galPose();
    galFace();
}
function galPose() {
    gal.cab.position.y = gal.y;
    const o = gal.open * gal.open * (3 - 2 * gal.open) * G3L.dh * 0.93;
    for (const i of [0, 1]) {
        const s = i ? 1 : -1;
        gal.dc[i].position.z = G3L.cz + s * o;
        for (let f = 0; f < 3; f++) gal.dl[f][i].position.z = G3L.cz + s * (f === gal.floor && !gal.moving ? o : 0);
    }
}
function galFace() {
    const up = gal.to > gal.from,
        n = G3L.name[gal.moving ? (gal.y > 6.95 ? 2 : gal.y > 2.35 ? 1 : 0) : gal.floor],
        a = gal.moving ? (up ? 'u' : 'd') + (Math.floor(sec.t * 2.5) % 3) : '',
        k = n + a;
    if (k === gal.face) return;
    gal.face = k;
    const c = gal.fc;
    c.fillStyle = '#10141e';
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = '#5fe0ff';
    c.font = 'bold 50px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(n, 86, 34);
    if (a) {
        const s = Number(a[1]) * 5 - 5,
            y = up ? 34 - s : 34 + s,
            h = up ? -13 : 13;
        c.beginPath();
        c.moveTo(36, y + h);
        c.lineTo(54, y - h * 0.8);
        c.lineTo(18, y - h * 0.8);
        c.fill();
    }
    gal.ft.needsUpdate = true;
}
// ---- 操作 ----
function galPos() {
    return { x: -10, y: gal.y + 1, z: G3L.cz };
}
function galBtn(op, f) {
    if (sec.ctl.st && (op === 'go' || (op === 'call' && (gal.moving || f !== gal.floor)))) {
        hqSnd('deny', galPos());
        lobbyDrinkToast('エレベーターは停止中です');
        return;
    } // 操作盤で止めている間は、扉だけ開けられる
    hqSnd('btn', galPos());
    const at = gal.moving ? gal.to : gal.floor;
    galPress(op, f);
    broadcastEvent('hq', null, { hq: ['g3', op, f, at].join(',') });
}
function galPress(op, f) {
    const g = gal;
    if (op === 'open') {
        if (!g.moving) {
            g.want = 1;
            g.hold = 0;
            g.go = null;
        }
    } else if (op === 'close') {
        if (!g.moving) g.want = 0;
    } else if (g.moving) {
        if (f !== g.to && g.calls.indexOf(f) < 0) g.calls.push(f);
    } else if (f === g.floor) {
        g.want = 1;
        g.hold = 0;
        g.go = null;
    } else if ((op === 'call' && g.open > 0.02) || (g.go !== null && g.go !== f)) {
        if (g.calls.indexOf(f) < 0) g.calls.push(f);
    } else {
        g.go = f;
        g.want = 0;
    }
}
function galRemote(a) {
    // 途中から来てかごの階がずれていたら、乗っていない時だけ相手の階に合わせる
    const f = parseInt(a[2], 10),
        at = parseInt(a[3], 10);
    if (!gal.built || ['open', 'close', 'go', 'call'].indexOf(a[1]) < 0 || G3L.y[f] === undefined) return;
    if (!gal.moving && G3L.y[at] !== undefined && at !== gal.floor && !galIn(player.position)) {
        gal.floor = gal.to = at;
        gal.y = G3L.y[at];
        gal.open = 0;
        gal.want = 0;
        gal.go = null;
    }
    galPress(a[1], f);
}
function galHint() {
    // E(スマホはタップ)の案内
    const p = player.position;
    if (!gal.built || gal.moving || p.x > -6.9 || p.z < 17 || p.z > 21 || !elvUsable()) return null;
    if (elv.aim && elv.aim.op[0] === 'g') return null;
    if (galIn(p)) {
        const f = gal.floor === 2 ? 0 : gal.floor + 1;
        return { h: '<b>E</b> ' + (f + 1) + '階へ<small>(ほかの階はボタンで)</small>', f: () => galBtn('go', f) };
    }
    const f = galLevel(p.y);
    if (p.x < G3L.x1 || Math.abs(p.y - G3L.y[f]) > 1.5 || (gal.floor === f && gal.open > 0.3)) return null;
    return { h: '<b>E</b> エレベーターを呼ぶ', f: () => galBtn('call', f) };
}
function galBusy() {
    const b = (p) => p.x > -9.6 && p.x < -8.4 && Math.abs(p.z - G3L.cz) < 0.95 && Math.abs(p.y - gal.y) < 1.2;
    if (b(player.position)) return true;
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (m && m.visible && b(m.position)) return true;
    }
    return false;
}
// ---- 毎フレーム ----
function galTick(delta) {
    if (!gal.built || gameMode !== 'lobby') return;
    const g = gal,
        E = G3L,
        p = player.position,
        ride = galIn(p),
        S = galPos();
    if (g.moving) {
        g.t = Math.min(1, g.t + delta / g.sec);
        const ny = E.y[g.from] + (E.y[g.to] - E.y[g.from]) * elvEase(g.t),
            dy = ny - g.y;
        g.y = ny;
        if (ride) {
            p.y += dy;
            if (cameraStepPrevY !== null) cameraStepPrevY += dy;
        }
        if (g.t >= 1) {
            g.moving = false;
            g.floor = g.to;
            g.go = null;
            g.want = 1;
            g.hold = 0;
            g.wait = 0.4;
            g.calls = g.calls.filter((c) => c !== g.floor);
            hqSnd('ding', S);
            if (ride) cameraStepLag += 0.03;
        }
    } else {
        g.wait = Math.max(0, g.wait - delta);
        if (!g.want && g.open > 0 && galBusy()) {
            g.want = 1;
            g.hold = E.holdSec - 1.5;
        }
        if (g.want && g.open >= 1) {
            g.hold += delta;
            if (g.hold > E.holdSec || ((g.go !== null || g.calls.length) && g.hold > E.holdSec - 1.5)) {
                if (galBusy()) g.hold = E.holdSec - 1.5;
                else g.want = 0;
            }
        }
        const was = g.open;
        if (!g.wait) g.open = Math.max(0, Math.min(1, g.open + ((g.want ? 1 : -1) * delta) / 1.0));
        if ((g.want && was === 0 && g.open > 0) || (!g.want && was === 1 && g.open < 1)) hqSnd('door', S);
        if (!g.want && g.open <= 0) {
            if (was > 0) g.wait = 0.35;
            if (g.go === null && g.calls.length) g.go = g.calls.shift();
            if (g.go !== null && !g.wait) {
                if (g.go === g.floor) {
                    g.go = null;
                    g.want = 1;
                    g.hold = 0;
                } else {
                    g.from = g.floor;
                    g.to = g.go;
                    g.go = null;
                    g.t = 0;
                    g.moving = true;
                    g.sec = 2.2 + Math.abs(E.y[g.to] - E.y[g.from]) * 0.4;
                }
            }
        }
    }
    const cap = (y) => {
        if (p.y > y) {
            p.y = y;
            state.velocityY = Math.min(0, state.velocityY);
        }
    };
    if (ride) cap(g.y + 0.5);
    else if (galOn(p.x, p.z)) {
        const k = galLevel(p.y);
        if (k < 2) cap(E.y[k + 1] - 0.5 - PLAYER_HEIGHT);
    } // かごの天井と、通路の裏
    galPose();
    galFace();
}
function galFixRemotes() {
    if (!gal.built || !gal.moving || gameMode !== 'lobby') return;
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (!m) continue;
        const q = m.position;
        if (q.x > -11.4 && q.x < -9.15 && Math.abs(q.z - G3L.cz) < 1.3 && Math.abs(q.y - gal.y) < 2.2) q.y = gal.y;
    }
}

const EXD = { y: 4.7, z: 5 }; // シャッターの1枚分(z3〜7)に置く
const exd = { g: null, chain: null, glass: null, t: 9, cd: 0, acc: 9 };
function exdChain(L, geos) {
    // 折れ線に沿って、輪を1つおきに90度ひねって並べる
    const link = new THREE.TorusGeometry(0.04, 0.0145, 6, 10).toNonIndexed(),
        M = new THREE.Matrix4(),
        q = new THREE.Quaternion(),
        tw = new THREE.Quaternion(),
        X = new THREE.Vector3(1, 0, 0),
        step = 0.084;
    let n = 0;
    for (let i = 1; i < L.length; i++) {
        const a = new THREE.Vector3(...L[i - 1]),
            b = new THREE.Vector3(...L[i]),
            d = b.clone().sub(a),
            len = d.length(),
            k = Math.max(1, Math.round(len / step));
        d.normalize();
        q.setFromUnitVectors(X, d);
        for (let j = 0; j < k; j++, n++) {
            const g = link.clone();
            g.scale(1.42, 1, 1);
            g.applyMatrix4(
                M.compose(
                    a.clone().addScaledVector(d, (len * (j + 0.5)) / k),
                    q.clone().multiply(tw.setFromAxisAngle(X, n % 2 ? Math.PI / 2 : 0)),
                    new THREE.Vector3(1, 1, 1)
                )
            );
            geos.push(g);
        }
    }
}
function exdSag(a, b, sag) {
    const o = [];
    for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        o.push([
            a[0] + (b[0] - a[0]) * t + Math.sin(t * Math.PI) * 0.03,
            a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag,
            a[2] + (b[2] - a[2]) * t,
        ]);
    }
    return o;
}
function exdBuild() {
    const X = HGR.x0,
        Y = EXD.y,
        Z = EXD.z,
        f = hgrFrame('x+', X),
        g = (exd.g = new THREE.Group()),
        W = 1.12,
        T = Y + 2.56;
    g.userData.noMerge = true;
    lobbyGroup.add(g);
    g.add(
        hgrCapture(
            () => {
                const D = 0x39435c,
                    S = 0x8d96aa,
                    b = (u0, y0, v0, u1, y1, v1, c, o) => f.box(Z + u0, y0, v0, Z + u1, y1, v1, c, o);
                // 壁の囲い(シャッターと同じ枠)と、扉の枠
                b(-2.16, Y, 0, -2, Y + 3.26, 0.12, HC.grey);
                b(2, Y, 0, 2.16, Y + 3.26, 0.12, HC.grey);
                b(-2, Y + 3.1, 0, 2, Y + 3.26, 0.12, HC.grey);
                b(-2, Y, 0, -W - 0.16, Y + 3.1, 0.05, 0x59627c, { seg: 0.6 });
                b(W + 0.16, Y, 0, 2, Y + 3.1, 0.05, 0x59627c, { seg: 0.6 });
                b(-W - 0.16, T + 0.12, 0, W + 0.16, Y + 3.1, 0.05, 0x59627c, { seg: 0.6 });
                b(-W - 0.16, Y, 0, -W, T + 0.12, 0.15, D, { seg: 0.5 });
                b(W, Y, 0, W + 0.16, T + 0.12, 0.15, D, { seg: 0.5 });
                b(-W, T, 0, W, T + 0.12, 0.15, D, { seg: 0.5 });
                b(-W, Y, 0, W, Y + 0.03, 0.2, 0x8a90a0);
                // ガラスの扉2枚の縁と、押し棒
                for (const s of [-1, 1]) {
                    const q = (a, c) => [Math.min(s * a, s * c), Math.max(s * a, s * c)],
                        e = (a, y0, c, y1, v0, v1, col) => {
                            const [u0, u1] = q(a, c);
                            b(u0, y0, v0, u1, y1, v1, col, { seg: 0.5 });
                        };
                    e(0.012, Y + 0.03, 0.11, T, 0.02, 0.09, S);
                    e(W - 0.1, Y + 0.03, W, T, 0.02, 0.09, S);
                    e(0.11, Y + 0.03, W - 0.1, Y + 0.3, 0.02, 0.09, S);
                    e(0.11, T - 0.12, W - 0.1, T, 0.02, 0.09, S);
                    e(0.16, Y + 1.0, W - 0.16, Y + 1.07, 0.12, 0.17, 0xd9dee8);
                    e(0.18, Y + 0.98, 0.24, Y + 1.09, 0.08, 0.16, D);
                    e(W - 0.24, Y + 0.98, W - 0.18, Y + 1.09, 0.08, 0.16, D);
                    for (const y of [0.5, 1.3, 2.2]) e(W - 0.02, Y + y, W + 0.03, Y + y + 0.16, 0.08, 0.12, D);
                }
                // 横に渡した太い鉄の棒と、受け金
                b(-W - 0.3, Y + 1.44, 0.18, W + 0.3, Y + 1.58, 0.25, 0xd8842a, { seg: 0.4 });
                for (let i = 0; i < 12; i++) {
                    const u = Z - W - 0.2 + i * 0.215;
                    f.beam([u, Y + 1.445, 0.253], [u + 0.09, Y + 1.575, 0.253], 0.006, 0.055, 0x1c2230);
                }
                for (const s of [-1, 1]) {
                    b(s * (W + 0.18) - 0.07, Y + 1.36, 0.05, s * (W + 0.18) + 0.07, Y + 1.66, 0.29, D);
                    for (const y of [1.4, 1.62])
                        b(s * (W + 0.18) - 0.02, Y + y - 0.02, 0.29, s * (W + 0.18) + 0.02, Y + y + 0.02, 0.305, S);
                }
                for (const [u, y] of [
                    [-W - 0.08, 0.42],
                    [W + 0.08, 0.42],
                    [-W - 0.08, 2.3],
                    [W + 0.08, 2.3],
                    [-W - 0.08, 1.95],
                    [W + 0.08, 0.75],
                ]) {
                    b(u - 0.055, Y + y - 0.055, 0.15, u + 0.055, Y + y + 0.055, 0.17, S);
                    b(u - 0.02, Y + y - 0.02, 0.17, u + 0.02, Y + y + 0.02, 0.24, D);
                }
                // 床の黄色と黒のしま、看板の箱
                for (let i = 0; i < 16; i++)
                    hgrQuad(
                        [X + 0.3, Y + 0.02, Z - 1.6 + i * 0.2],
                        [X + 0.3, Y + 0.02, Z - 1.5 + i * 0.2],
                        [X + 0.52, Y + 0.02, Z - 1.4 + i * 0.2],
                        [X + 0.52, Y + 0.02, Z - 1.5 + i * 0.2],
                        0xffc21e,
                        0,
                        true
                    );
                b(-0.52, Y + 2.76, 0.05, 0.52, Y + 3.06, 0.19, 0x20242f);
            },
            { spots: [[X + 1.3, Y + 3.3, Z, 0.95, 60, 1]], unlit: false, floorY: Y }
        )
    );
    // 曇りガラス: 外の光がにじむだけで、形は分からない。昼夜の明るさは exdTick
    const gt = hqTex(256, 512, (k, w, h) => {
        const q = k.createLinearGradient(0, 0, 0, h);
        q.addColorStop(0, '#e9f3fb');
        q.addColorStop(0.55, '#cfdfec');
        q.addColorStop(1, '#8fa3b6');
        k.fillStyle = q;
        k.fillRect(0, 0, w, h);
        let r = 7;
        const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 26; i++) {
            const x = R() * w,
                y = h * (0.35 + R() * 0.6),
                s = 26 + R() * 70,
                a = k.createRadialGradient(x, y, 0, x, y, s),
                c = R() < 0.4 ? '255,236,196' : R() < 0.5 ? '120,146,172' : '236,246,255';
            a.addColorStop(0, 'rgba(' + c + ',0.34)');
            a.addColorStop(1, 'rgba(' + c + ',0)');
            k.fillStyle = a;
            k.fillRect(0, 0, w, h);
        }
        for (let i = 0; i < 5200; i++) {
            k.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(40,60,84,0.06)';
            k.fillRect(R() * w, R() * h, 1.6, 1.6);
        }
    });
    exd.glass = hqMat({ map: gt });
    for (const s of [-1, 1])
        hqAdd(
            g,
            new THREE.PlaneGeometry(W - 0.2, 2.16),
            exd.glass,
            X + 0.045,
            Y + 1.37,
            Z + (s * (0.11 + W - 0.1)) / 2
        ).rotation.y = Math.PI / 2;
    // 看板と張り紙
    const sg = hqTex(512, 148, (k, w, h) => {
        k.fillStyle = '#0a8a4c';
        k.fillRect(0, 0, w, h);
        k.strokeStyle = '#eafff3';
        k.lineWidth = 6;
        k.strokeRect(9, 9, w - 18, h - 18);
        k.fillStyle = '#f4fff9';
        k.textBaseline = 'middle';
        k.textAlign = 'center';
        k.font = '900 80px sans-serif';
        k.fillText('出口', 165, h * 0.53);
        k.font = '800 56px sans-serif';
        k.fillText('EXIT', 330, h * 0.53);
        k.beginPath();
        k.moveTo(478, h / 2);
        k.lineTo(436, h / 2 - 30);
        k.lineTo(436, h / 2 + 30);
        k.fill();
    });
    hqAdd(g, new THREE.PlaneGeometry(1.0, 0.288), hqMat({ map: sg }), X + 0.196, Y + 2.91, Z).rotation.y = Math.PI / 2;
    hqLabel(g, '準備中  立入禁止', 0.62, 0.17, '#f4c21c', '#1a1d26', X + 0.056, Y + 1.98, Z + 1.64, Math.PI / 2);
    hqLabel(g, '開放の日をお待ちください', 0.62, 0.1, '#f7f8fb', '#2a3142', X + 0.056, Y + 1.83, Z + 1.64, Math.PI / 2);
    // 鎖と南京錠: 調べた時に揺れるので、別の形
    const C = (exd.chain = new THREE.Group());
    C.position.set(X, Y, Z);
    g.add(C);
    const geos = [],
        v = 0.215;
    exdChain(exdSag([v, 2.3, -W - 0.08], [v, 0.42, W + 0.08], 0.1), geos);
    exdChain(exdSag([v, 2.3, W + 0.08], [v, 0.42, -W - 0.08], 0.1), geos);
    exdChain(
        exdSag([v + 0.05, 1.95, -W - 0.08], [v + 0.05, 1.98, 0], 0.16).concat(
            exdSag([v + 0.05, 1.98, 0], [v + 0.05, 0.75, W + 0.08], 0.13)
        ),
        geos
    );
    exdChain(exdSag([v + 0.02, 0.42, -W - 0.08], [v + 0.02, 0.42, W + 0.08], 0.16), geos);
    exdChain(exdSag([v + 0.02, 2.3, -W - 0.08], [v + 0.02, 2.3, W + 0.08], 0.22), geos);
    exdChain(
        [
            [0.17, 1.1, -0.2],
            [0.25, 1.17, -0.08],
            [0.26, 1.18, 0.08],
            [0.17, 1.1, 0.2],
            [0.12, 0.96, 0.18],
            [0.24, 0.92, 0.05],
            [0.24, 0.92, -0.05],
            [0.12, 0.96, -0.18],
            [0.17, 1.1, -0.2],
        ],
        geos
    ); // 押し棒どうしを巻く
    const cm = new THREE.Mesh(
            mergeSimpleGeometries(geos),
            new THREE.MeshStandardMaterial({ color: 0xa2a9b5, roughness: 0.42, metalness: 0.35 })
        ),
        lk = (y, z, s, c, r) => {
            const o = new THREE.Group();
            o.position.set(v + 0.075, y, z);
            o.rotation.x = r;
            o.scale.setScalar(s);
            const bm = new THREE.MeshStandardMaterial({ color: c, roughness: 0.38, metalness: 0.35 }),
                sm = new THREE.MeshStandardMaterial({ color: 0xc8ced8, roughness: 0.3, metalness: 0.4 });
            for (const [q, m, y2, x2] of [
                [new THREE.BoxGeometry(0.075, 0.17, 0.2), bm, -0.1, 0],
                [new THREE.TorusGeometry(0.066, 0.017, 7, 14, Math.PI), sm, 0.025, 0],
                [new THREE.CylinderGeometry(0.017, 0.017, 0.05, 7).translate(0, 0, 0.066), sm, 0.005, 0],
                [new THREE.CylinderGeometry(0.017, 0.017, 0.05, 7).translate(0, 0, -0.066), sm, 0.005, 0],
                [
                    new THREE.BoxGeometry(0.006, 0.055, 0.02),
                    new THREE.MeshBasicMaterial({ color: 0x14171f }),
                    -0.12,
                    0.039,
                ],
                [
                    new THREE.CylinderGeometry(0.02, 0.02, 0.006, 12),
                    new THREE.MeshBasicMaterial({ color: 0x14171f }),
                    -0.095,
                    0.039,
                ],
            ]) {
                const m2 = new THREE.Mesh(q, m);
                m2.position.set(x2, y2, 0);
                if (q.type === 'TorusGeometry') m2.rotation.y = Math.PI / 2;
                if (y2 === -0.095) m2.rotation.z = Math.PI / 2;
                m2.userData.noMerge = true;
                o.add(m2);
            }
            C.add(o);
        };
    cm.userData.noMerge = true;
    C.add(cm);
    lk(1.24, 0, 1.25, 0xc99a36, 0.06);
    lk(0.9, 0.02, 0.95, 0x3f6fb0, -0.1);
    lk(1.9, -0.03, 0.85, 0xb23a34, 0.12);
    lk(0.66, 0.86, 0.75, 0xc99a36, -0.15);
    g.traverse((m) => {
        m.raycast = () => {};
    });
    exdTick(9);
}
function exdHint() {
    const p = player.position;
    if (
        !exd.g ||
        pvp.isDown ||
        lobbySeat.active ||
        p.x > -9.7 ||
        Math.abs(p.z - EXD.z) > 1.4 ||
        Math.abs(p.y - EXD.y) > 1.2 ||
        !elvUsable()
    )
        return null;
    return { h: '<b>E</b> 扉を調べる', f: exdTry };
}
function exdTry() {
    if (exd.cd > 0) return;
    exd.cd = 1.4;
    exdShake();
    broadcastEvent('hq', null, { hq: 'ex' });
    lobbyDrinkToast('鎖と鍵で、しっかり閉じられています');
}
function exdShake() {
    if (!exd.g) return;
    exd.t = 0;
    hqSnd('chain', { x: HGR.x0, y: EXD.y + 1.2, z: EXD.z });
}
function exdTick(delta) {
    if (!exd.g || (gameMode !== 'lobby' && delta < 5)) return;
    exd.cd = Math.max(0, exd.cd - delta);
    if (exd.t < 1.6) {
        exd.t += delta;
        const k = Math.exp(-exd.t * 3.4);
        exd.chain.rotation.x = Math.sin(exd.t * 34) * 0.012 * k;
        exd.chain.rotation.z = -Math.abs(Math.sin(exd.t * 21)) * 0.03 * k;
        exd.chain.position.y = EXD.y + Math.sin(exd.t * 47) * 0.01 * k;
    }
    exd.acc += delta;
    if (exd.acc < 2) return;
    exd.acc = 0;
    const n = skyOut && skyOut.night ? skyOut.night.value : 0,
        T = skyOut && skyOut.tint ? skyOut.tint.value : null,
        a = T
            ? [T.x === undefined ? T.r : T.x, T.y === undefined ? T.g : T.y, T.z === undefined ? T.b : T.z]
            : [1, 1, 1];
    exd.glass.color.setRGB(...a.map((q, i) => Math.min(1.05, q * (1 - n) + [0.2, 0.23, 0.33][i] * n))); // 夜は、街明かりがうっすら
}

// ---- 1号機の当たり判定 ----
function elvBlocked(x, z, y) {
    const sb = secBlocked(x, z, y);
    if (sb !== null) return sb;
    const E = ELV,
        r = PLAYER_RADIUS * 0.9,
        dz = Math.abs(z - E.cz);
    if (x < 15 || x > E.x1 + r || dz > (E.z1 - E.z0) / 2 + r || y > 14) return null;
    const pass = !elv.moving && Math.abs(y - elv.y) < 1.2 && elv.open > 0.75 && dz <= E.dh - r;
    if (x > E.fx - r) return !pass;
    return !(Math.abs(y - elv.y) < 1.0 && x >= E.bx + r && dz <= E.hw - r);
}
function elvGround(x, z, y) {
    return x > 15 && x < 17.9 && Math.abs(z - ELV.cz) < 1.35 && Math.abs(y - elv.y) < 1.5 ? elv.y : null;
}
function elvInCab(p) {
    return p.x > 15.4 && p.x < 17.85 && Math.abs(p.z - ELV.cz) < 1.3 && Math.abs(p.y - elv.y) < 1.2;
}
function elvDoorBusy() {
    // 戸口に人がいたら閉めない
    const b = (p) => p.x > 17.4 && p.x < 18.6 && Math.abs(p.z - ELV.cz) < 0.95 && Math.abs(p.y - elv.y) < 1.2;
    if (b(player.position)) return true;
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (m && m.visible && b(m.position)) return true;
    }
    return false;
}
// ---- 操作 ----
function elvQueue(f) {
    if (elv.calls.indexOf(f) < 0) elv.calls.push(f);
}
function elvPress(op, f, remote) {
    if (elv.stop && (op === 'go' || op === 'call') && !(op === 'call' && !elv.moving && f === elv.floor)) {
        if (!remote) secSfx('deny');
        return;
    } // 管理者が止めている間は、扉だけ開けられる
    elv.btns.forEach((b) => {
        if (b.op === op && (op === 'open' || op === 'close' || b.f === f)) b.lit = 1;
    });
    if (op === 'open') {
        if (!elv.moving) {
            elv.want = 1;
            elv.hold = 0;
            elv.go = null;
        }
    } else if (op === 'close') {
        if (!elv.moving) elv.want = 0;
    } else if (elv.moving) {
        if (f !== elv.to) elvQueue(f);
    } else if (f === elv.floor) {
        elv.want = 1;
        elv.hold = 0;
        elv.go = null;
    } else if (op === 'call' && (elv.open > 0.02 || elv.go !== null))
        elvQueue(f); // 誰かが使っている間は、閉まってから呼ばれる
    else if (elv.go !== null && elv.go !== f)
        elvQueue(f); // 続けて押した階には、順番に止まる
    else {
        elv.go = f;
        elv.want = 0;
    }
    if (!remote) {
        elvSfx('btn');
        broadcastEvent('elv', null, { o: op, f: f, c: elv.moving ? elv.to : elv.floor });
    }
}
function elvRemote(d) {
    if (!elv.built || ['open', 'close', 'go', 'call'].indexOf(d.o) < 0 || ELV.y[d.f] === undefined) return;
    // 途中から来た人はかごの階がずれている事がある。自分が乗っていなければ相手の階に合わせる
    if (!elv.moving && ELV.y[d.c] !== undefined && d.c !== elv.floor && !elvInCab(player.position)) {
        elv.floor = d.c;
        elv.y = ELV.y[d.c];
        elv.open = 0;
        elv.want = 0;
        elv.go = null;
    }
    elvPress(d.o, d.f, true);
}
const _elvP = new THREE.Vector3(),
    _elvD = new THREE.Vector3(),
    _elvO = new THREE.Vector3();
function elvPick(rad) {
    // _elvO から _elvD へのびる線にいちばん近い、手の届くボタン
    let best = null,
        bd = rad;
    const cab = elvInCab(player.position);
    for (const b of elv.btns) {
        if (b.inCab !== cab || (b.ok && !b.ok())) continue;
        b.mesh.getWorldPosition(_elvP).sub(_elvO);
        const t = _elvP.dot(_elvD);
        if (t < 0 || t > (state.thirdPerson ? 7 : 2.4)) continue;
        const p = player.position;
        b.mesh.getWorldPosition(_elvP);
        if (Math.hypot(_elvP.x - p.x, _elvP.z - p.z) > 2.3 || Math.abs(_elvP.y - p.y) > 2.4) continue;
        const d = _elvP.sub(_elvO).addScaledVector(_elvD, -t).length();
        if (d < bd) {
            bd = d;
            best = b;
        }
    }
    return best;
}
function elvUsable() {
    return (
        elv.built &&
        gameMode === 'lobby' &&
        !pvp.isDown &&
        !lobbySeat.active &&
        !isLoadoutScreenOpen() &&
        !finUi.open &&
        !sec.paOpen &&
        !hq.arcOn &&
        !hqBusy()
    );
}
function elvFire(b) {
    if (b.fn) {
        b.lit = 1;
        b.fn();
    } else elvPress(b.op, b.f);
}
function elvEKey() {
    // E: 見ているボタン。どれも見ていなければ、外なら呼ぶ・中なら進んでいる向きの次の階へ
    if (!elvUsable()) return false;
    const p = player.position,
        cab = elvInCab(p);
    if (elv.aim) {
        elvFire(elv.aim);
        return true;
    }
    if (hqEKey()) return true;
    if (cab) {
        if (elv.moving) return true;
        let d = elv.dir;
        if (ELV.y[elv.floor + d] === undefined) d = -d;
        elvPress('go', elv.floor + d);
        return true;
    }
    if (p.x > ELV.x1 && p.x < ELV.x1 + 1.7 && Math.abs(p.z - ELV.cz) < 1.8) {
        elvPress('call', elvLevel(p.y));
        return true;
    }
    return secEKey();
}
window.addEventListener(
    'mousedown',
    (e) => {
        if (e.button === 0 && pointerLocked && elv.aim && elvUsable()) {
            e.stopPropagation();
            e.preventDefault();
            elvFire(elv.aim);
        }
    },
    true
);
{
    // スマホ: 画面に見えているボタンをそのままタップ
    let sx = 0,
        sy = 0,
        st = 0;
    const zone = (t) => t === lookZone || t === joystickZone || t === renderer.domElement;
    window.addEventListener(
        'touchstart',
        (e) => {
            const t = e.changedTouches[0];
            sx = t.clientX;
            sy = t.clientY;
            st = zone(e.target) ? performance.now() : 0;
        },
        { capture: true, passive: true }
    );
    window.addEventListener(
        'touchend',
        (e) => {
            const t = e.changedTouches[0];
            if (!st || performance.now() - st > 400 || Math.hypot(t.clientX - sx, t.clientY - sy) > 14 || !elvUsable())
                return;
            const r = renderer.domElement.getBoundingClientRect();
            camera.getWorldPosition(_elvO);
            _elvD
                .set(((t.clientX - r.left) / r.width) * 2 - 1, 1 - ((t.clientY - r.top) / r.height) * 2, 0.5)
                .unproject(camera)
                .sub(_elvO)
                .normalize();
            const b = elvPick(0.13);
            if (b) elvFire(b);
        },
        { capture: true, passive: true }
    );
}
// ---- 音 ----
function elvSfx(kind) {
    const p = player.position,
        d = Math.hypot(p.x - 17, p.z - ELV.cz),
        far = elvInCab(p) ? 1 : Math.max(0, 1 - d / 9) * (Math.abs(p.y - elv.y) < 4 ? 1 : 0.35);
    if (far <= 0.02 && kind !== 'stop') return;
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime,
            out = gunAudio.destination;
        const tone = (type, f, t0, dur, vol) => {
            const o = ctx.createOscillator(),
                g = ctx.createGain();
            o.type = type;
            o.frequency.value = f;
            g.gain.setValueAtTime(0.0001, now + t0);
            g.gain.exponentialRampToValueAtTime(vol * far, now + t0 + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
            o.connect(g);
            g.connect(out);
            o.start(now + t0);
            o.stop(now + t0 + dur + 0.03);
        };
        if (kind === 'btn') {
            tone('square', 1500, 0, 0.035, 0.04);
            tone('sine', 1046, 0.02, 0.12, 0.07);
        } else if (kind === 'ding') {
            tone('sine', 1318, 0, 0.9, 0.13);
            tone('sine', 2637, 0, 0.5, 0.035);
            tone('sine', 1046, 0.32, 1.2, 0.13);
        } else if (kind === 'door') {
            const n = Math.floor(ctx.sampleRate * 1.1),
                b = ctx.createBuffer(1, n, ctx.sampleRate),
                a = b.getChannelData(0);
            for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
            const s = ctx.createBufferSource(),
                f = ctx.createBiquadFilter(),
                g = ctx.createGain();
            s.buffer = b;
            f.type = 'bandpass';
            f.frequency.setValueAtTime(420, now);
            f.frequency.linearRampToValueAtTime(700, now + 0.5);
            f.frequency.linearRampToValueAtTime(380, now + 1.05);
            f.Q.value = 1.1;
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.09 * far, now + 0.15);
            g.gain.setValueAtTime(0.09 * far, now + 0.85);
            g.gain.linearRampToValueAtTime(0.0001, now + 1.08);
            s.connect(f);
            f.connect(g);
            g.connect(out);
            s.start(now);
            const th = ctx.createOscillator(),
                tg = ctx.createGain();
            th.frequency.setValueAtTime(95, now + 1.02);
            th.frequency.exponentialRampToValueAtTime(45, now + 1.16);
            tg.gain.setValueAtTime(0.0001, now + 1.0);
            tg.gain.exponentialRampToValueAtTime(0.16 * far, now + 1.03);
            tg.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
            th.connect(tg);
            tg.connect(out);
            th.start(now + 1.0);
            th.stop(now + 1.22);
        } else if (kind === 'hum') {
            const o = ctx.createOscillator(),
                o2 = ctx.createOscillator(),
                f = ctx.createBiquadFilter(),
                g = ctx.createGain(),
                T = elv.sec;
            o.type = 'sawtooth';
            o2.type = 'sine';
            for (const [q, a, b] of [
                [o, 38, 62],
                [o2, 95, 148],
            ]) {
                q.frequency.setValueAtTime(a, now);
                q.frequency.linearRampToValueAtTime(b, now + T * 0.25);
                q.frequency.setValueAtTime(b, now + T * 0.75);
                q.frequency.linearRampToValueAtTime(a, now + T);
            }
            f.type = 'lowpass';
            f.frequency.value = 210;
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.11 * far, now + 0.8);
            g.gain.setValueAtTime(0.11 * far, now + T - 0.8);
            g.gain.linearRampToValueAtTime(0.0001, now + T);
            o.connect(f);
            o2.connect(f);
            f.connect(g);
            g.connect(out);
            for (const q of [o, o2]) {
                q.start(now);
                q.stop(now + T + 0.05);
            }
            elv.hum = g;
        } else if (kind === 'stop' && elv.hum) {
            elv.hum.disconnect();
            elv.hum = null;
        }
    } catch (e) {}
}
// ---- 毎フレーム ----
function elvEase(u) {
    const a = 0.26,
        k = 1 - a,
        s = (q) => a * (q * q * q - (q * q * q * q) / 2);
    return (u < a ? s(u / a) : u > 1 - a ? k - s((1 - u) / a) : a / 2 + u - a) / k;
} // なめらかに加速→一定→減速
function updateElevator(delta) {
    if (!elv.built) return;
    if (gameMode !== 'lobby') {
        if (elv.hum) elvSfx('stop');
        elv.aim = null;
        return;
    }
    const p = player.position,
        E = ELV;
    elv.time += delta;
    const ride = elvInCab(p);
    if (elv.moving) {
        elv.t = Math.min(1, elv.t + delta / elv.sec);
        const ny = E.y[elv.from] + (E.y[elv.to] - E.y[elv.from]) * elvEase(elv.t),
            dy = ny - elv.y;
        elv.y = ny;
        if (ride) {
            p.y += dy;
            if (cameraStepPrevY !== null) cameraStepPrevY += dy;
        }
        if (elv.t >= 1) {
            elv.moving = false;
            elv.floor = elv.to;
            elv.go = null;
            elv.want = 1;
            elv.hold = 0;
            elv.wait = 0.55;
            elv.calls = elv.calls.filter((c) => c !== elv.floor);
            elv.hum = null;
            elvSfx('ding');
            if (ride) cameraStepLag += 0.035;
        }
    } else {
        elv.wait = Math.max(0, (elv.wait || 0) - delta);
        if (!elv.want && elv.open > 0 && elvDoorBusy()) {
            elv.want = 1;
            elv.hold = E.holdSec - 1.5;
        }
        if (elv.want && elv.open >= 1) {
            elv.hold += delta;
            if (elv.hold > E.holdSec || ((elv.go !== null || elv.calls.length) && elv.hold > E.holdSec - 1.5)) {
                if (elvDoorBusy()) elv.hold = E.holdSec - 1.5;
                else elv.want = 0;
            }
        }
        const was = elv.open;
        if (!elv.wait) elv.open = Math.max(0, Math.min(1, elv.open + ((elv.want ? 1 : -1) * delta) / E.doorSec));
        if ((elv.want && was === 0 && elv.open > 0) || (!elv.want && was === 1 && elv.open < 1)) elvSfx('door');
        if (!elv.want && elv.open <= 0) {
            if (was > 0) elv.wait = 0.45;
            if (elv.go === null && elv.calls.length) {
                const c = elv.calls,
                    i = c.findIndex((f) => (f - elv.floor) * elv.dir > 0);
                elv.go = c.splice(Math.max(0, i), 1)[0];
            }
            if (elv.go !== null && !elv.wait) {
                if (elv.go === elv.floor) {
                    elv.go = null;
                    elv.want = 1;
                    elv.hold = 0;
                } else {
                    elv.from = elv.floor;
                    elv.to = elv.go;
                    elv.go = null;
                    elv.t = 0;
                    elv.moving = true;
                    elv.dir = elv.to > elv.from ? 1 : -1;
                    elv.sec = 2.6 + Math.abs(E.y[elv.to] - E.y[elv.from]) * 0.44;
                    elvSfx('hum');
                }
            }
        }
    }
    if (ride && p.y > elv.y + 0.55) {
        p.y = elv.y + 0.55;
        state.velocityY = Math.min(0, state.velocityY);
    } // かごの天井
    elvPose();
    elvFace();
    // 見ているボタンだけ、うっすら光る
    elv.aim = null;
    if (
        elvUsable() &&
        ((p.x > 15.2 && p.z > -4.5 && (p.z < 14.5 || p.x > 22.9)) || (p.x < -6.8 && p.z > 16.8 && p.z < 21.6))
    ) {
        camera.getWorldPosition(_elvO);
        camera.getWorldDirection(_elvD);
        elv.aim = elvPick(0.11);
    }
    const want = elv.moving ? elv.to : elv.go;
    for (const b of elv.btns) {
        b.lit = Math.max(0, b.lit - delta * 2.5);
        const on =
            b.lit > 0 ||
            (b.on && b.on()) ||
            (b.op === 'go' && b.f === want) ||
            (b.op === 'call' && (elv.calls.indexOf(b.f) >= 0 || b.f === want));
        b.mesh.material.color.setHex(on ? 0xffa632 : b === elv.aim ? 0xffffff : 0xc9cdd8);
        b.mesh.scale.setScalar(b === elv.aim ? 1.12 : 1);
    }
    // 屋上は、近づいてから描く。上の階にいる間は、壁の裏で見えないポッド通路を描かない
    const up = p.x > 15.1 && p.y > (ride && elv.moving ? 7.2 : 8.6);
    elv.roof.visible = up;
    for (const m of elv.hall) m.visible = p.y < 4.9 || p.x < 15.1;
    if (!up) return;
    elv.fire.children.forEach((m) => {
        const s = m.userData.s,
            k = 1 + Math.sin(elv.time * (9 + s * 2.3) + s * 2) * 0.16 + Math.sin(elv.time * (17 + s) + s) * 0.08;
        m.scale.set(1.08 - k * 0.08, k, 1.08 - k * 0.08);
        m.position.y = 0.4 * k;
        m.rotation.y = elv.time * (0.8 + s * 0.3);
    });
    if (elv.snow) {
        const a = elv.snow.geometry.attributes.position.array;
        for (let i = 0; i < a.length; i += 3) {
            a[i + 1] -= delta * (0.55 + (i % 7) * 0.05);
            a[i] += Math.sin(elv.time + i) * delta * 0.15;
            if (a[i + 1] < E.y[2]) a[i + 1] += 9;
        }
        elv.snow.geometry.attributes.position.needsUpdate = true;
    }
}
function elvFixRemotes() {
    // 一緒に乗っている人は、通信の遅れで床にめり込まないようにかごの床へ合わせる
    if (!elv.built || !elv.moving || gameMode !== 'lobby') return;
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (!m) continue;
        const q = m.position;
        if (q.x > 15.4 && q.x < 17.85 && Math.abs(q.z - ELV.cz) < 1.3 && Math.abs(q.y - elv.y) < 2) q.y = elv.y;
    }
}
