// 動く部分: かご・かごの扉・乗り口の扉・ボタン・階数表示
function elvBuildMoving() {
    const E = ELV,
        C = 0xd9dde7,
        cx = (E.bx + E.fx) / 2,
        spots = [[cx, 2.55, E.cz, 0.95, 60, 1]],
        add = (g, m) => {
            m.userData.noMerge = true;
            m.raycast = () => {};
            g.add(m);
            return m;
        };
    elv.cab = hgrCapture(
        () => {
            const s = { seg: 0.4 },
                z0 = E.cz - E.hw,
                z1 = E.cz + E.hw,
                T = 2.6;
            hgrBox(E.bx - 0.06, -0.12, z0 - 0.06, E.fx + 0.06, 0.02, z1 + 0.06, 0x596073, s);
            hgrBox(E.bx - 0.06, T, z0 - 0.06, E.fx + 0.06, T + 0.08, z1 + 0.06, 0xe8ebf2, s);
            hgrBox(E.bx - 0.06, 0, z0, E.bx, T, z1, C, s);
            hgrBox(E.bx, 0, z0 - 0.06, E.fx, T, z0, C, s);
            hgrBox(E.bx, 0, z1, E.fx, T, z1 + 0.06, C, s);
            for (const [a, b] of [
                [z0, E.cz - E.dh],
                [E.cz + E.dh, z1],
            ])
                hgrBox(E.fx - 0.05, 0, a, E.fx, T, b, 0xc3c9d6, s);
            hgrBox(E.fx - 0.05, E.doorH, E.cz - E.dh, E.fx, T, E.cz + E.dh, 0xc3c9d6, s);
            for (const y of [0.02, 0.86]) {
                hgrBox(E.bx, y, z0, E.bx + 0.02, y + 0.1, z1, 0x8a92a6);
                hgrBox(E.bx, y, z0, E.fx - 0.05, y + 0.1, z0 + 0.02, 0x8a92a6);
                hgrBox(E.bx, y, z1 - 0.02, E.fx - 0.05, y + 0.1, z1, 0x8a92a6);
            }
            hgrBeam([E.bx + 0.09, 1.0, z0 + 0.15], [E.bx + 0.09, 1.0, z1 - 0.15], 0.045, 0.045, 0xf2f4f8);
            for (const z of [z0 + 0.3, z1 - 0.3]) hgrBeam([E.bx, 1.0, z], [E.bx + 0.09, 1.0, z], 0.03, 0.03, 0x8a92a6);
            hgrBox(cx - 0.55, T - 0.03, E.cz - 0.75, cx + 0.55, T - 0.01, E.cz + 0.75, 0xffffff, { glow: true });
            hgrBox(E.fx - 0.075, 0.95, E.bz - 0.21, E.fx - 0.05, 1.78, E.bz - 0.02 - 0.0, 0xeef0f5);
            hgrBox(E.fx - 0.08, 1.8 + 0.6, E.cz - 0.3, E.fx - 0.05, 2.58, E.cz + 0.3, 0x10141e);
        },
        { spots: spots, floorY: 0, unlit: false }
    );
    const glassG = new THREE.PlaneGeometry(0.24, 0.9);
    glassG.rotateY(Math.PI / 2);
    const glassM = new THREE.MeshBasicMaterial({
        color: 0x9fd0ff,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const door = (s, c) => {
        const g = hgrCapture(
            () => {
                // 縦長の窓つきの扉。s=-1/+1 で左右
                const w = E.dh,
                    a = (p, q, y0, y1, k) => hgrBox(-0.025, y0, s * p, 0.025, y1, s * q, k || c, { seg: 0.5 });
                a(0.006, 0.18, 0.02, E.doorH);
                a(0.42, w + 0.02, 0.02, E.doorH);
                a(0.18, 0.42, 0.02, 1.05);
                a(0.18, 0.42, 1.95, E.doorH);
                hgrBox(-0.036, 0.015, s * 0.012, 0.036, 0.3, s * (w + 0.03), 0x8a92a6);
                hgrBox(-0.046, 0.01, s * 0.002, 0.046, E.doorH, s * 0.018, 0x3a4256);
            },
            { spots: [], floorY: 0, unlit: true }
        );
        const gl = add(g, new THREE.Mesh(glassG, glassM));
        gl.position.set(0, 1.5, s * 0.3);
        return g;
    };
    for (const s of [-1, 1]) {
        const d = door(s, 0xbfc6d4);
        d.position.x = E.fx + 0.06;
        elv.cab.add(d);
        elv.dc.push(d);
    }
    for (const f of [0, 1, 2])
        for (const s of [-1, 1]) {
            const d = door(s, 0xaab4c8);
            d.position.set(17.93, E.y[f], 0);
            elv.dl[f].push(d);
            lobbyGroup.add(d);
        }
    lobbyGroup.add(elv.cab);
    // 階数表示(乗り口2つとかごの中で共用)
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 64;
    elv.faceCtx = cv.getContext('2d');
    elv.faceTex = new THREE.CanvasTexture(cv);
    const fm = new THREE.MeshBasicMaterial({ map: elv.faceTex, toneMapped: false }),
        fg = new THREE.PlaneGeometry(0.6, 0.3),
        fs = new THREE.PlaneGeometry(0.34, 0.17);
    for (const f of [0, 1, 2]) {
        const m = add(lobbyGroup, new THREE.Mesh(fg, fm));
        m.position.set(E.x1 + 0.056, E.y[f] + E.doorH + 0.38, E.cz);
        m.rotation.y = Math.PI / 2;
    }
    {
        const m = add(elv.cab, new THREE.Mesh(fs, fm));
        m.position.set(E.fx - 0.086, 2.49, E.cz);
        m.rotation.y = -Math.PI / 2;
    }
    // ボタン: [記号, 動作, 階, かごの中か, 高さ, z]
    const bg = new THREE.CircleGeometry(0.062, 20),
        icon = (k) => {
            const c = document.createElement('canvas');
            c.width = c.height = 96;
            const x = c.getContext('2d');
            x.fillStyle = '#f7f8fb';
            x.fillRect(0, 0, 96, 96);
            x.strokeStyle = '#8a92a6';
            x.lineWidth = 7;
            x.beginPath();
            x.arc(48, 48, 43, 0, 7);
            x.stroke();
            x.fillStyle = '#2a3142';
            const tri = (a) => {
                x.beginPath();
                for (let i = 0; i < 6; i += 2) x[i ? 'lineTo' : 'moveTo'](a[i], a[i + 1]);
                x.fill();
            };
            if (k === 'up') tri([48, 24, 72, 66, 24, 66]);
            else if (k === 'dn') tri([48, 72, 72, 30, 24, 30]);
            else if (k === 'open') {
                tri([42, 28, 42, 68, 16, 48]);
                tri([54, 28, 54, 68, 80, 48]);
            } else if (k === 'close') {
                tri([18, 28, 18, 68, 44, 48]);
                tri([78, 28, 78, 68, 52, 48]);
            } else {
                x.font = 'bold 52px sans-serif';
                x.textAlign = 'center';
                x.textBaseline = 'middle';
                x.fillText(k, 48, 51);
            }
            return new THREE.CanvasTexture(c);
        };
    const pz = E.bz - 0.115;
    for (const [k, op, f, inCab, y, z] of [
        ['up', 'call', 0, false, 1.12, E.bz],
        ['up', 'call', 1, false, 1.21, E.bz],
        ['dn', 'call', 1, false, 1.03, E.bz],
        ['dn', 'call', 2, false, 1.12, E.bz],
        ['R', 'go', 2, true, 1.68, pz],
        ['2', 'go', 1, true, 1.53, pz],
        ['1', 'go', 0, true, 1.38, pz],
        ['open', 'open', 0, true, 1.2, pz],
        ['close', 'close', 0, true, 1.05, pz],
    ]) {
        const m = add(
            inCab ? elv.cab : lobbyGroup,
            new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ map: icon(k), toneMapped: false }))
        );
        m.position.set(inCab ? E.fx - 0.08 : E.x1 + 0.03, (inCab ? 0 : E.y[f]) + y, z);
        m.rotation.y = inCab ? -Math.PI / 2 : Math.PI / 2;
        elv.btns.push({ mesh: m, op: op, f: f, inCab: inCab, lit: 0 });
    }
    elv.built = true;
    elvPose();
    elvFace();
}
function elvPose() {
    elv.cab.position.y = elv.y;
    const o = elv.open * elv.open * (3 - 2 * elv.open) * ELV.dh * 0.97;
    for (const i of [0, 1]) {
        const s = i ? 1 : -1;
        elv.dc[i].position.z = ELV.cz + s * o;
        for (const f of [0, 1, 2]) elv.dl[f][i].position.z = ELV.cz + s * (f === elv.floor && !elv.moving ? o : 0);
    }
}
function elvFace() {
    const up = elv.to > elv.from,
        n =
            ELV.name[
                elv.moving
                    ? ELV.y.reduce((b, y, i) => (Math.abs(elv.y - y) < Math.abs(elv.y - ELV.y[b]) ? i : b), 0)
                    : elv.floor
            ],
        a = elv.moving ? (up ? 'u' : 'd') + (Math.floor(elv.time * 2.5) % 3) : '',
        k = n + a;
    if (k === elv.face) return;
    elv.face = k;
    const c = elv.faceCtx;
    c.fillStyle = '#10141e';
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = '#ffb03a';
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
    elv.faceTex.needsUpdate = true;
}
// ===== コントロールセンターの奥(接頭辞 hq* / エレベーター2号機 lft*): キーカード・奥の部屋・遊べるアーケード・コクコラーの自販機・B1・屋上の裏口 =====
// 位置: 奥の部屋 x23.4〜34・z14〜22(2階の高さ)。角の縦穴 x23.4〜26.2・z14.1〜17.5 が B1(-28)・2階(5.2)・R(10) をつなぐ。B1は x26.2〜82。
// 当たり判定はこの中の hqBlocked / hqGround が持つ(床の表は使わない)。描くのは近くにいる時だけで、B1にいる間は上のロビーを丸ごと描かない
// 部屋への知らせは 'hq' イベント1種類。中身は hq に「動き,場所,通ったか,カード,行き先」の文字で入れる
const LF = {
    x0: 23.4,
    x1: 26.2,
    bx: 23.7,
    fx: 25.76,
    cz: 15.8,
    z0: 14.1,
    z1: 17.5,
    hw: 1.2,
    dh: 0.82,
    doorH: 2.35,
    bz: 17.0,
    y: [-28, 5.2, 10],
    name: ['B1', '2', 'R'],
    holdSec: 6,
};
const lft = {
    y: 5.2,
    floor: 1,
    moving: false,
    from: 1,
    to: 1,
    t: 0,
    sec: 6,
    open: 0,
    want: 0,
    hold: 0,
    wait: 0,
    go: null,
    calls: [],
    unlock: 0,
    dir: -1,
    cab: null,
    dc: [],
    dl: [],
    face: '',
    fc: null,
    ft: null,
    hum: null,
};
