function hqMat(o) {
    return new THREE.MeshBasicMaterial(Object.assign({ toneMapped: false }, o));
}
function hqTex(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
}
function hqLabel(par, txt, w, h, bg, fg, x, y, z, ry, px) {
    const t = hqTex(512, Math.round((512 * h) / w), (k, W, H) => {
            k.fillStyle = bg;
            k.fillRect(0, 0, W, H);
            k.fillStyle = fg;
            k.textAlign = 'center';
            k.textBaseline = 'middle';
            k.font = 'bold ' + (px || Math.round(H * 0.56)) + 'px sans-serif';
            k.fillText(txt, W / 2, H * 0.53, W * 0.94);
        }),
        m = hqAdd(par, new THREE.PlaneGeometry(w, h), hqMat({ map: t }), x, y, z);
    m.rotation.y = ry;
    return m;
}
function hqCap(fn, o) {
    const g = hgrCapture(fn, Object.assign({ spots: [], unlit: true, floorY: 0 }, o));
    g.traverse((m) => {
        m.raycast = () => {};
    });
    g.userData.hqKeep = true;
    return g;
}
function hqReader(par, i) {
    // カードをかざす機械: 黒い板+光る帯+カードの絵
    const s = HQ_SPOT[i],
        n = s[3],
        ry = Math.atan2(n[0], n[2]),
        g = new THREE.Group();
    g.position.set(s[0], s[1], s[2]);
    g.rotation.y = ry;
    par.add(g);
    hqAdd(g, new THREE.BoxGeometry(0.17, 0.27, 0.03), hqMat({ color: 0x11151f }), 0, 0, 0);
    hqAdd(g, new THREE.BoxGeometry(0.19, 0.29, 0.015), hqMat({ color: 0x6d7894 }), 0, 0, -0.012);
    const t =
        hq.readTex ||
        (hq.readTex = hqTex(128, 128, (k) => {
            k.fillStyle = '#11151f';
            k.fillRect(0, 0, 128, 128);
            k.strokeStyle = '#cfe3ff';
            k.lineWidth = 6;
            k.strokeRect(20, 52, 60, 40);
            k.fillStyle = '#cfe3ff';
            k.fillRect(28, 62, 16, 12);
            for (const r of [20, 32, 44]) {
                k.beginPath();
                k.arc(74, 52, r, -1.25, -0.25);
                k.stroke();
            }
        }));
    hqAdd(g, new THREE.PlaneGeometry(0.125, 0.125), hqMat({ map: t }), 0, -0.035, 0.0155);
    const m = hqMat({ color: 0x2f8bff });
    hqAdd(g, new THREE.BoxGeometry(0.13, 0.03, 0.012), m, 0, 0.095, 0.015);
    hq.led[i] = { m: m, v: 0, t: 0 };
    return g;
}
function hqBuild() {
    const F = lobbyHF,
        keep = F.data;
    F.data = new Uint8Array(F.w * F.h).fill(254); // 椅子などの部品が、よその床の表に書き込まないように
    try {
        hqBuildRoom();
        hqBuildTop();
        lftBuild();
    } finally {
        F.data = keep;
    }
    // 操作盤の差し口
    const G = sec.group,
        s = HQ_SPOT[2],
        Y = s[1];
    const slot = hqCap(() => {
        hgrBox(s[0] - 0.085, Y - 0.12, s[2] - 0.075, s[0] + 0.085, Y - 0.035, s[2] + 0.075, 0x1b2130);
        hgrBox(s[0] - 0.075, Y - 0.035, s[2] - 0.065, s[0] + 0.075, Y - 0.012, s[2] - 0.01, 0x39435c);
        hgrBox(s[0] - 0.075, Y - 0.035, s[2] + 0.01, s[0] + 0.075, Y - 0.012, s[2] + 0.065, 0x39435c);
        for (const k of [-1, 1])
            hgrBox(s[0] + k * 0.075, Y - 0.035, s[2] - 0.065, s[0] + k * 0.054, Y - 0.012, s[2] + 0.065, 0x39435c);
        hgrBox(s[0] - 0.054, Y - 0.05, s[2] - 0.012, s[0] + 0.054, Y - 0.034, s[2] + 0.012, 0x05070c);
    });
    G.add(slot);
    const lm = hqMat({ color: 0xff3a3a });
    hqAdd(G, new THREE.BoxGeometry(0.13, 0.014, 0.012), lm, s[0], Y - 0.055, s[2] + 0.078);
    hqAdd(G, new THREE.BoxGeometry(0.13, 0.006, 0.02), lm, s[0], Y - 0.01, s[2] + 0.05);
    hq.led[2] = { m: lm, v: 0, t: 0 };
    hqLabel(G, 'KEYCARD', 0.17, 0.034, '#1b2130', '#ffd76a', s[0], Y - 0.092, s[2] + 0.077, 0);
    hq.slotCard = hqCardMesh(1);
    hq.slotCard.position.set(s[0], Y + 0.028, s[2]);
    hq.slotCard.rotation.z = Math.PI / 2;
    hq.slotCard.visible = false;
    G.add(hq.slotCard);
    const hit = hqAdd(
        G,
        new THREE.CircleGeometry(0.07, 6),
        new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
        s[0],
        Y + 0.01,
        s[2] + 0.04
    );
    elv.btns.push({
        mesh: hit,
        op: 'slot',
        f: -1,
        inCab: false,
        lit: 0,
        fn: hqSlotKey,
        ok: () => secInCtl(player.position),
    });
    hqReader(G, 0).scale.setScalar(1.0);
    {
        const m = hqAdd(
            G,
            new THREE.CircleGeometry(0.1, 6),
            new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
            25.9,
            HQ_SPOT[0][1],
            11.2
        );
        m.rotation.y = -Math.PI / 2;
        elv.btns.push({
            mesh: m,
            op: 'card',
            f: -1,
            inCab: false,
            lit: 0,
            fn: secCard,
            ok: () => secHere(player.position) && player.position.x < 26,
        });
    }
    hq.built = true;
}
// 奥の部屋: 木の床・大きな窓・アーケード2台・デスクとパソコン・コクコラーの自販機・窓ぎわのソファ
function hqBuildRoom() {
    const Y = HQ.Y,
        T = HQ.T,
        A = HQ,
        g = new THREE.Group();
    g.userData.hqKeep = true;
    g.visible = false;
    lobbyGroup.add(g);
    hq.room = g;
    const spots = [
            [28.4, T, 16, 0.95, 60, 1.5],
            [28.4, T, 19.8, 0.95, 60, 1.5],
            [32, T, 16, 0.95, 60, 1.5],
            [32, T, 19.8, 0.9, 60, 1.5],
            [24.9, T, 19.8, 0.7, 60, 1.5],
        ],
        CW = 0x465273,
        DW = 0x2c3550,
        WD = [0x7a5638, 0x835d3d, 0x714f33];
    const sh = hqCap(
        () => {
            const S = { seg: 0.9 },
                w = (x0, z0, x1, z1, c, y0, y1) =>
                    hgrBox(x0, Y + (y0 || 0), z0, x1, y1 === undefined ? T : Y + y1, z1, c, S);
            for (let i = 0; i < 20; i++) {
                const z = 14 + i * 0.4;
                hgrBox(z < 17.4 ? 26.2 : A.x0, Y - 0.2, z, A.x1, Y, z + 0.392, WD[i % 3], { seg: 1.1, skip: 'y-' });
            }
            hgrBox(23.4, Y - 0.22, 14, A.x1, Y - 0.02, A.z1, 0x2a1c12, { skip: 'y-' });
            hgrBox(26.2, T, 14, A.x1, T + 0.1, 17.5, DW, { seg: 1.2, skip: 'y+' });
            hgrBox(A.x0, T, 17.5, A.x1, T + 0.1, A.z1, DW, { seg: 1.2, skip: 'y+' });
            // 壁。北と東に窓
            w(A.x0 - 0.1, 17.5, A.x0, A.z1, CW);
            w(26.2, 14, A.dx0, 14.1, CW);
            w(A.dx1, 14, A.x1, 14.1, CW);
            w(A.dx0, 14, A.dx1, 14.1, CW, 2.4);
            w(A.x0 - 0.1, A.z1, 26.0, A.z1 + 0.12, CW);
            w(33.5, A.z1, A.x1 + 0.12, A.z1 + 0.12, CW);
            w(26.0, A.z1, 33.5, A.z1 + 0.12, CW, 0, 0.62);
            w(26.0, A.z1, 33.5, A.z1 + 0.12, CW, 3.35);
            w(A.x1, 14, A.x1 + 0.12, 17.8, CW);
            w(A.x1, 21.5, A.x1 + 0.12, A.z1, CW);
            w(A.x1, 17.8, A.x1 + 0.12, 21.5, CW, 0, 0.62);
            w(A.x1, 17.8, A.x1 + 0.12, 21.5, CW, 3.35);
            for (const x of [26.0, 27.875, 29.75, 31.625, 33.5])
                w(x - 0.045, A.z1 - 0.05, x + 0.045, A.z1 + 0.14, HC.steelD, 0.6, 3.4);
            for (const y of [0.58, 3.33]) w(25.95, A.z1 - 0.07, 33.55, A.z1 + 0.14, HC.steelD, y, y + 0.08);
            for (const z of [17.8, 19.65, 21.5]) w(A.x1 - 0.05, z - 0.045, A.x1 + 0.14, z + 0.045, HC.steelD, 0.6, 3.4);
            for (const y of [0.58, 3.33]) w(A.x1 - 0.07, 17.75, A.x1 + 0.14, 21.55, HC.steelD, y, y + 0.08);
            // 腰板と足元の光、扉の枠
            for (const [a, b, c, d] of [
                [A.x0, 17.5, A.x0 + 0.03, A.z1],
                [26.2, 14.1, A.dx0 - 0.08, 14.13],
                [A.dx1 + 0.08, 14.1, A.x1, 14.13],
                [A.x0, A.z1 - 0.03, A.x1, A.z1],
                [A.x1 - 0.03, 14.1, A.x1, A.z1],
            ])
                w(a, b, c, d, 0x343f5e, 0, 0.5);
            hgrBox(A.x0 + 0.03, Y + 0.02, A.z1 - 0.06, A.x1 - 0.03, Y + 0.05, A.z1 - 0.03, 0xff9d3c, { glow: true });
            hgrBox(A.x1 - 0.06, Y + 0.02, 14.15, A.x1 - 0.03, Y + 0.05, A.z1, 0xff9d3c, { glow: true });
            for (const x of [A.dx0 - 0.1, A.dx1]) w(x, 13.86, x + 0.1, 14.16, 0x2a3147, 0, 2.5);
            w(A.dx0 - 0.1, 13.86, A.dx1 + 0.1, 14.16, 0x2a3147, 2.4, 2.52);
            // 縦穴の外側(この部屋に見える面)
            hgrBox(LF.x0, Y, LF.z1 - 0.1, 26.0, T, LF.z1, 0x39435f, S);
            hgrBox(LF.x0, Y, LF.z1, 26.2, Y + 0.12, LF.z1 + 0.03, HC.steelD);
            for (const [x, z, a, b] of [
                [28.4, 16, 0.9, 0.1],
                [28.4, 19.8, 0.9, 0.1],
                [32, 16, 0.9, 0.1],
                [32, 19.8, 0.9, 0.1],
            ]) {
                hgrBox(x - a, T - 0.05, z - b, x + a, T - 0.01, z + b, 0xfff3dc, { glow: true });
                hgrHalo(x, T - 0.07, z, a + 0.5, b + 0.5, 0.22);
            }
            // 敷物・ソファ(窓の外を向く)・低い机・観葉植物
            hgrBox(28.0, Y, 18.0, 32.0, Y + 0.018, 21.4, 0x25365e, { seg: 0.9, skip: 'y-' });
            hgrBox(28.12, Y + 0.018, 18.12, 31.88, Y + 0.022, 21.28, 0x33497c, { seg: 0.9, skip: 'y-' });
            const RD = 0xb3323c;
            hgrBox(28.7, Y + 0.1, 19.2, 31.3, Y + 0.42, 20.05, RD, { seg: 0.5 });
            hgrBox(28.7, Y + 0.1, 18.95, 31.3, Y + 0.95, 19.22, 0x9c2832, { seg: 0.5 });
            for (const x of [28.62, 31.18]) hgrBox(x, Y + 0.1, 18.98, x + 0.2, Y + 0.62, 20.05, 0x9c2832);
            for (const x of [28.95, 30.05]) hgrBox(x, Y + 0.42, 19.24, x + 1.0, Y + 0.5, 20.02, 0xc43f49, { seg: 0.4 });
            for (const x of [28.75, 31.2])
                for (const z of [19.05, 19.95]) hgrBox(x, Y, z, x + 0.06, Y + 0.1, z + 0.06, 0x2a1c12);
            hq.obs.push([28.6, 18.93, 31.4, 20.05]);
            let sd = 5;
            const R = () => {
                sd = (sd * 16807) % 2147483647;
                return sd / 2147483647;
            };
            for (const [x, z] of [
                [33.45, 21.45],
                [26.6, 21.45],
            ]) {
                hgrCyl(x, Y, z, 0.2, 0.27, 0.45, 0xd9dde7, 12);
                hgrBush(x, Y + 0.95, z, 0.5, R);
                hq.obs.push([x - 0.27, z - 0.27, x + 0.27, z + 0.27]);
            }
            // デスクとパソコン
            hgrBox(33.0, Y + 0.72, 14.45, 33.96, Y + 0.77, 17.0, 0x9b6f47, { seg: 0.6 });
            for (const z of [14.5, 16.9]) hgrBox(33.05, Y, z, 33.93, Y + 0.72, z + 0.06, 0x2a3044);
            hgrBox(33.88, Y + 0.3, 14.55, 33.92, Y + 0.72, 16.9, 0x2a3044);
            hq.obs.push([32.98, 14.3, 34, 17.05]);
            hgrBox(33.76, Y + 1.0, 15.12, 33.81, Y + 1.72, 16.18, 0x10141e);
            hgrBox(33.8, Y + 0.85, 15.55, 33.84, Y + 1.3, 15.75, 0x2a3044);
            hgrBox(33.62, Y + 0.77, 15.45, 33.9, Y + 0.785, 15.85, 0x2a3044);
            hgrBox(33.28, Y + 0.77, 15.36, 33.44, Y + 0.79, 15.86, 0x20263a);
            for (let i = 0; i < 12; i++)
                for (let j = 0; j < 4; j++)
                    hgrBox(
                        33.295 + j * 0.036,
                        Y + 0.79,
                        15.375 + i * 0.0395,
                        33.322 + j * 0.036,
                        Y + 0.797,
                        15.405 + i * 0.0395,
                        (i * 5 + j) % 11 ? 0xc9cede : 0xff9d3c,
                        { skip: 'y-' }
                    );
            hgrBox(33.32, Y + 0.77, 16.0, 33.41, Y + 0.795, 16.06, 0xe8ebf2);
            hgrBox(33.24, Y + 0.77, 15.92, 33.5, Y + 0.774, 16.2, 0x1a2030);
            hgrBox(33.5, Y + 0.04, 14.62, 33.9, Y + 0.5, 14.84, 0x181d2a);
            for (const y of [0.14, 0.27, 0.4])
                hgrBox(
                    33.49,
                    Y + y,
                    14.66,
                    33.5,
                    Y + y + 0.08,
                    14.8,
                    [0x35c8ff, 0x9a6bff, 0xff5fd2][Math.round((y - 0.14) / 0.13)],
                    { glow: true }
                );
            hgrCyl(33.4, Y + 0.77, 14.95, 0.04, 0.045, 0.1, 0xb3323c, 12);
            hgrBox(33.35, Y + 0.77, 16.45, 33.6, Y + 0.8, 16.8, 0xf1efe6);
            hgrBox(33.36, Y + 0.8, 16.46, 33.59, Y + 0.82, 16.79, 0x2f62b8);
            hgrCyl(33.75, Y + 0.77, 16.6, 0.07, 0.07, 0.015, 0x2a3044, 12);
            hgrBeam([33.75, Y + 0.78, 16.6], [33.7, Y + 1.12, 16.5], 0.02, 0.02, 0x2a3044);
            hgrBeam([33.7, Y + 1.12, 16.5], [33.5, Y + 1.16, 16.4], 0.07, 0.04, 0xff9d3c);
            // 事務椅子
            hgrCyl(32.45, Y + 0.42, 15.65, 0.3, 0.32, 0.09, 0x2f3850, 12);
            hgrCyl(32.45, Y + 0.08, 15.65, 0.035, 0.035, 0.36, 0x8a92a6, 8);
            for (let i = 0; i < 5; i++) {
                const a = i * 1.2566;
                hgrBeam(
                    [32.45, Y + 0.09, 15.65],
                    [32.45 + Math.cos(a) * 0.3, Y + 0.05, 15.65 + Math.sin(a) * 0.3],
                    0.05,
                    0.04,
                    0x1c2230
                );
            }
            hgrBox(32.08, Y + 0.62, 15.41, 32.18, Y + 1.25, 15.89, 0x2f3850);
            hq.obs.push([32.15, 15.35, 32.75, 15.95]);
            // 自販機の体とゴミ箱
            hgrBox(30.02, Y, 14.12, 31.18, Y + 2.06, 14.86, 0xc4141f, { seg: 0.6 });
            hgrBox(30.0, Y, 14.12, 31.2, Y + 0.1, 14.88, 0x2a0a0e);
            hgrBox(30.0, Y + 2.0, 14.12, 31.2, Y + 2.08, 14.9, 0x8f0c15);
            hq.obs.push([29.98, 14, 31.22, 14.92]);
            for (const [x, c] of [
                [31.62, 0x3f8ff0],
                [32.08, 0xf1c84a],
                [32.54, 0x35b36a],
            ]) {
                hgrBox(x - 0.2, Y, 14.14, x + 0.2, Y + 0.72, 14.52, 0xd9dde7);
                hgrBox(x - 0.21, Y + 0.72, 14.13, x + 0.21, Y + 0.8, 14.54, c);
                hgrCyl(x, Y + 0.795, 14.33, 0.09, 0.09, 0.01, 0x10141e, 14, false);
            }
            hq.obs.push([31.4, 14, 32.75, 14.55]);
            // アーケードの筐体(西の壁を背に、東向き)
            for (const [z, c, d] of [
                [18.65, 0x1f58c8, 0x3ad0ff],
                [20.45, 0xc8321f, 0xffc23a],
            ])
                hqCabinet(23.42, z, c, d);
            hgrBox(23.42, Y, 17.9, 25.6, Y + 0.012, 21.3, 0x20143a, { seg: 0.8, skip: 'y-' });
            for (let i = 0; i < 22; i++) {
                const x = 23.7 + ((i * 0.83) % 1.8),
                    z = 18.0 + ((i * 0.47) % 3.2),
                    c = [0xff5fd2, 0x35e0ff, 0xffd84a][i % 3];
                hgrBox(x, Y + 0.012, z, x + 0.1, Y + 0.014, z + 0.1, c, { glow: true, skip: 'y-' });
            }
            for (const y of [2.95, 3.1])
                hgrBox(23.42, Y + y, 17.7, 23.45, Y + y + 0.045, 21.6, y < 3 ? 0xff4fc8 : 0x35e0ff, { glow: true });
            if (NL_XMAS) {
                hgrGarland([26.0, Y + 3.42, 21.9], [29.75, Y + 3.42, 21.9], 0.3, 0.1, 0.4);
                hgrGarland([29.75, Y + 3.42, 21.9], [33.5, Y + 3.42, 21.9], 0.3, 0.1, 0.4);
            }
        },
        { spots: spots, unlit: false, floorY: Y }
    );
    g.add(sh);
    for (const m of sh.children) elv.mats.push(m.material);
    {
        const f = hqCap(() => elvFront(Y, T, 0x39435f), {});
        f.position.set(LF.x0 - ELV.x0, 0, LF.cz - ELV.cz);
        g.add(f);
    }
    const glass = new THREE.MeshBasicMaterial({
        color: 0x9fd6ff,
        transparent: true,
        opacity: 0.1,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    hqAdd(g, new THREE.PlaneGeometry(7.5, 2.75), glass, 29.75, Y + 1.98, A.z1 + 0.04);
    hqAdd(g, new THREE.PlaneGeometry(3.7, 2.75), glass, A.x1 + 0.04, Y + 1.98, 19.65).rotation.y = Math.PI / 2;
    // 窓の外: 地面・ポッド通路の外の壁・東と北の街(屋上の街の形を使い回す)
    const out = hqCap(() => {
        const G = -30;
        hgrQuad([12, G, 200], [260, G, 200], [260, G, -60], [12, G, -60], 0xa9c4ea, 60);
        hgrBox(10.2, G, 21, 12, 13.6, 96, 0xd6e0f2, { seg: 9, skip: 'x-y-' });
        for (let i = 0; i < 12; i++) hgrBox(12, 1, 25 + i * 6, 12.05, 9.5, 28.6 + i * 6, 0x6f8fc6, { skip: 'x-' });
        hgrBox(10, 13.6, 21, 12.4, 14.2, 96, HC.steel);
    });
    g.add(out);
    if (elv.east) {
        const a = elv.east.clone();
        a.rotation.y = -Math.PI / 2;
        g.add(a);
        const b = elv.east.clone();
        b.rotation.y = Math.PI;
        b.position.set(34, 0, 18);
        g.add(b);
    }
    // パソコンの画面(kamuのノートパソコンと同じ絵)
    const tex = new THREE.Texture(),
        img = new Image();
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    img.onload = () => {
        tex.image = img;
        tex.needsUpdate = true;
    };
    img.src = KAMU_PC_IMG;
    {
        const m = hqAdd(g, new THREE.PlaneGeometry(1.0, 0.666), hqMat({ map: tex }), 33.757, Y + 1.36, 15.65);
        m.rotation.y = -Math.PI / 2;
    }
    hqLabel(g, 'STAFF LOUNGE', 1.5, 0.2, '#1c2740', '#ffe2a8', 28.4, Y + 2.72, 14.11, 0);
    // 自販機の正面と看板
    const vt = hqTex(560, 960, (k, W, H) => {
        k.fillStyle = '#c4141f';
        k.fillRect(0, 0, W, H);
        const lg = (x, y, w, h, px) => {
            k.fillStyle = '#e01b28';
            k.fillRect(x, y, w, h);
            k.strokeStyle = 'rgba(255,255,255,0.9)';
            k.lineWidth = 7;
            k.beginPath();
            k.moveTo(x, y + h * 0.8);
            k.bezierCurveTo(x + w * 0.3, y + h * 0.62, x + w * 0.55, y + h * 1.02, x + w, y + h * 0.74);
            k.stroke();
            k.fillStyle = '#ffffff';
            k.textAlign = 'center';
            k.textBaseline = 'middle';
            k.font = 'italic 900 ' + px + 'px sans-serif';
            k.fillText('コクコラー', x + w / 2, y + h * 0.44, w * 0.94);
        };
        lg(14, 14, W - 28, 130, 88);
        k.fillStyle = '#fdfdfd';
        k.fillRect(24, 158, W - 48, 392);
        COKU_MENU.forEach((it, i) => {
            const c = i % 4,
                r = i >> 2,
                x = 58 + c * 126,
                y = 176 + r * 186,
                hx = (v) => '#' + ('000000' + v.toString(16)).slice(-6),
                n = r ? 3 : 4;
            const X = r ? 90 + c * 146 : x;
            k.fillStyle = '#e8eef4';
            k.fillRect(X - 26, y - 6, 118, 178);
            const pet = it.kind === 'pet',
                w = pet ? 50 : 58,
                h = pet ? 126 : 104,
                y0 = y + 126 - h;
            if (pet) {
                k.fillStyle = hx(it.cap);
                k.fillRect(X + 24, y0 - 10, 20, 12);
            }
            k.fillStyle = hx(it.body);
            k.fillRect(X + 34 - w / 2, y0, w, h);
            k.fillStyle = hx(it.band);
            k.fillRect(X + 34 - w / 2, y0 + h * 0.3, w, h * 0.36);
            k.fillStyle = 'rgba(255,255,255,0.35)';
            k.fillRect(X + 34 - w / 2 + 6, y0, 7, h);
            k.fillStyle = '#c4141f';
            k.fillRect(X - 14, y + 140, 96, 22);
            k.fillStyle = '#ffffff';
            k.font = 'bold 15px sans-serif';
            k.textAlign = 'center';
            k.textBaseline = 'middle';
            k.fillText('つめた〜い', X + 34, y + 152, 90);
        });
        k.fillStyle = '#8f0c15';
        k.fillRect(24, 570, W - 48, 10);
        lg(30, 600, 330, 170, 62);
        k.fillStyle = '#1b1f2b';
        k.fillRect(390, 600, 140, 170);
        k.fillStyle = '#37ff8a';
        k.font = 'bold 38px monospace';
        k.fillText('FREE', 460, 636);
        k.fillStyle = '#5b6272';
        k.fillRect(420, 672, 80, 12);
        k.fillStyle = '#c9ced9';
        k.fillRect(420, 704, 80, 46);
        k.fillStyle = '#12060a';
        k.fillRect(70, 806, W - 140, 110);
        k.fillStyle = '#5b1118';
        k.fillRect(70, 806, W - 140, 16);
        k.strokeStyle = '#7a1720';
        k.lineWidth = 6;
        k.strokeRect(70, 806, W - 140, 110);
    });
    hqAdd(g, new THREE.PlaneGeometry(1.1, 1.88), hqMat({ map: vt }), 30.6, Y + 1.04, 14.868);
    hqLabel(g, 'コクコラー', 1.1, 0.26, '#e01b28', '#ffffff', 30.6, Y + 2.26, 14.3, 0, 84);
    for (const [x, t] of [
        [31.62, 'カン'],
        [32.08, 'ビン'],
        [32.54, 'プラ'],
    ])
        hqLabel(g, t, 0.22, 0.1, '#ffffff', '#1c2230', x, Y + 0.45, 14.523, 0);
    for (const [x, k] of [
        [31.62, 'can'],
        [32.08, 'bottle'],
        [32.54, 'plastic'],
    ])
        lobbyBins.push({ x: x, z: 14.45, kind: k, y: Y });
    // 座る所
    for (const x of [29.45, 30.55])
        lobbySeats.push({
            cx: x,
            x: x,
            z: 19.62,
            y: Y + 0.5,
            yaw: 0,
            backDir: 0,
            backDirZ: 1,
            range: 1.15,
            base: Y,
            front: [0, 1],
        });
    lobbySeats.push({
        cx: 32.45,
        x: 32.48,
        z: 15.65,
        y: Y + 0.5,
        yaw: Math.PI / 2,
        backDir: 0,
        backDirZ: 1,
        range: 1.1,
        base: Y,
        front: [-1, 0],
    });
    // 扉(2枚が横へ)。コントロールセンターからも見えるので、部屋とは別に置く
    for (const s of [-1, 1]) {
        const q = hqCap(() => {
            hgrBox(0, 0.01, -0.045, s * 0.7, 2.4, 0.045, 0x6f7a96, { seg: 0.5 });
            hgrBox(s * 0.1, 1.15, -0.055, s * 0.6, 2.05, 0.055, 0x16203a);
            hgrBox(s * 0.08, 0.35, -0.055, s * 0.7, 0.45, 0.055, 0xff9d3c);
            hgrBox(0, 0.01, -0.06, s * 0.05, 2.4, 0.06, 0x2a3147);
        });
        q.position.set((A.dx0 + A.dx1) / 2, Y, 14.0);
        lobbyGroup.add(q);
        hq.door.p.push(q);
    }
    hqArcBuild(g);
    hqReader(g, 3);
}
function hqCabinet(x, z, c, d) {
    // 筐体1台: 横板・台・操作パネル・画面の枠・上の看板。x=背中, 東向き
    const Y = HQ.Y,
        b = (a, y0, p, e, y1, q, k, o) => hgrBox(x + a, Y + y0, z + p, x + e, Y + y1, z + q, k, o),
        K = 0x151924;
    for (const s of [-1, 1]) {
        const p = s * 0.4,
            q = s * 0.45;
        b(0, 0, p, 0.82, 0.92, q, c, { seg: 0.5 });
        b(0, 0.92, p, 0.46, 2.1, q, c, { seg: 0.5 });
        hgrQuad(
            [x + 0.82, Y + 0.92, z + q],
            [x + 0.46, Y + 1.12, z + q],
            [x + 0.46, Y + 0.92, z + q],
            [x + 0.46, Y + 0.92, z + q],
            c
        );
        hgrQuad(
            [x + 0.46, Y + 1.75, z + q],
            [x + 0.7, Y + 2.1, z + q],
            [x + 0.46, Y + 2.1, z + q],
            [x + 0.46, Y + 2.1, z + q],
            c
        );
        hgrQuad(
            [x + 0.46, Y + 1.75, z + p],
            [x + 0.7, Y + 2.1, z + p],
            [x + 0.46, Y + 2.1, z + p],
            [x + 0.46, Y + 2.1, z + p],
            c
        );
        hgrBox(x + 0.1, Y + 0.3, z + s * 0.452, x + 0.7, Y + 0.42, z + s * 0.45, d, { glow: true });
        hgrBox(x + 0.1, Y + 0.5, z + s * 0.452, x + 0.55, Y + 0.56, z + s * 0.45, 0xffffff, { glow: true });
    }
    b(0, 0.06, -0.4, 0.76, 0.86, 0.4, K);
    b(0, 0, -0.4, 0.7, 0.06, 0.4, 0x07090f);
    b(0, 2.06, -0.45, 0.72, 2.12, 0.45, c);
    b(0, 0.9, -0.4, 0.05, 2.06, 0.4, K);
    b(0.4, 1.74, -0.4, 0.46, 1.8, 0.4, 0x07090f);
    hgrQuad(
        [x + 0.8, Y + 0.9, z + 0.4],
        [x + 0.8, Y + 0.9, z - 0.4],
        [x + 0.42, Y + 1.0, z - 0.4],
        [x + 0.42, Y + 1.0, z + 0.4],
        0x2a3147
    );
    b(0.76, 0.8, -0.4, 0.82, 0.92, 0.4, 0x20263a);
    hgrBox(x + 0.818, Y + 0.84, z - 0.38, x + 0.824, Y + 0.87, z + 0.38, d, { glow: true });
    hgrCyl(x + 0.62, Y + 0.945, z + 0.2, 0.05, 0.05, 0.015, 0x07090f, 12);
    hgrCyl(x + 0.62, Y + 0.95, z + 0.2, 0.011, 0.011, 0.09, 0xb9c0cf, 8);
    hgrCyl(x + 0.62, Y + 1.03, z + 0.2, 0.032, 0.026, 0.045, 0xe0242f, 10);
    for (const [a, e, k] of [
        [0.64, -0.08, 0xe0242f],
        [0.6, -0.18, 0xf1c84a],
        [0.64, -0.28, 0x2f8bff],
    ])
        hgrCyl(x + a, Y + 0.945 + (0.62 - a) * 0.26, z + e, 0.034, 0.03, 0.022, k, 12);
    b(0.765, 0.42, -0.14, 0.775, 0.66, 0.14, 0x39435c);
    b(0.775, 0.5, -0.09, 0.78, 0.58, -0.05, 0x07090f);
    b(0.775, 0.5, 0.05, 0.78, 0.58, 0.09, 0x07090f);
    hq.obs.push([x, z - 0.46, x + 0.84, z + 0.46]);
}
// 屋上の裏口: 高い壁の裏の小部屋
function hqBuildTop() {
    const Y = LF.y[2],
        T = Y + 2.98,
        g = new THREE.Group();
    g.userData.hqKeep = true;
    g.visible = false;
    lobbyGroup.add(g);
    hq.top = g;
    const W = 0x7c869e;
    const s = hqCap(
        () => {
            const S = { seg: 0.8 };
            hgrBox(26.2, Y - 0.2, 14, 29, Y, 17.5, 0x4a5268, S);
            hgrBox(26.0, T, 13.98, 29.1, T + 0.1, 17.6, 0x39435c, S);
            hgrBox(29, Y, 14, 29.1, T, 17.6, W, S);
            hgrBox(26.2, Y, 17.5, 29.1, T, 17.6, W, S);
            hgrBox(26.2, Y, 14.0, HQ.rx0, T, 14.1, W, S);
            hgrBox(HQ.rx1, Y, 14.0, 29, T, 14.1, W, S);
            hgrBox(HQ.rx0, Y + 2.35, 14.0, HQ.rx1, T, 14.1, W, S);
            hgrBox(27.1, T - 0.05, 15.2, 28.1, T - 0.01, 15.4, 0xffffff, { glow: true });
            hgrHalo(27.6, T - 0.07, 15.3, 1.2, 0.7, 0.22);
            for (let i = 0; i < 7; i++)
                hgrQuad(
                    [26.25 + i * 0.4, Y + 0.32, 17.49],
                    [26.45 + i * 0.4, Y + 0.32, 17.49],
                    [26.6 + i * 0.4, Y + 0.5, 17.49],
                    [26.4 + i * 0.4, Y + 0.5, 17.49],
                    0xffc21e,
                    0,
                    true
                );
            hgrBeam([28.92, Y, 16.9], [28.92, T, 16.9], 0.09, 0.09, 0xb9502c);
            hgrBeam([28.92, Y, 17.15], [28.92, T, 17.15], 0.06, 0.06, 0x8a92a6);
        },
        { spots: [[27.6, T, 15.3, 0.95, 60, 1.2]], unlit: false, floorY: Y }
    );
    g.add(s);
    const f = hqCap(() => elvFront(Y, T, W));
    f.position.set(LF.x0 - ELV.x0, 0, LF.cz - ELV.cz);
    g.add(f);
    hqLabel(g, '屋上', 0.6, 0.2, '#1c2740', '#dff2ff', (HQ.rx0 + HQ.rx1) / 2, Y + 2.5, 14.11, 0);
    const d = hqCap(() => {
        hgrBox(0, 0.01, -0.05, HQ.rx1 - HQ.rx0, 2.35, 0.05, 0x5f6f92, { seg: 0.5 });
        hgrBox(0.12, 0.2, -0.06, 1.18, 1.1, 0.06, 0x55658a);
        hgrBox(0.12, 1.25, -0.06, 1.18, 2.2, 0.06, 0x55658a);
        hgrBox(0.06, 1.0, -0.09, 0.12, 1.3, 0.09, 0xd9dde7);
    });
    d.position.set(HQ.rx0, Y, 13.93);
    lobbyGroup.add(d);
    hq.rd.p = d;
    const r = elv.roof;
    const fr = hqCap(() => {
        for (const x of [HQ.rx0 - 0.1, HQ.rx1]) hgrBox(x, Y, 13.74, x + 0.1, Y + 2.45, 14.02, HC.steelD);
        hgrBox(HQ.rx0 - 0.1, Y + 2.35, 13.74, HQ.rx1 + 0.1, Y + 2.47, 14.02, HC.steelD);
        hgrBox(HQ.rx0, Y, 13.4, HQ.rx1, Y + 0.02, 13.8, 0x59627a);
        hgrBox(27.75, Y + 2.56, 13.72, 27.95, Y + 2.66, 13.8, 0xffb03a, { glow: true });
    });
    r.add(fr);
    hqReader(r, 7);
    hqLabel(r, '関係者専用', 0.5, 0.12, '#2a0f16', '#ffd9d9', 27.85, Y + 1.72, 13.86, Math.PI).userData.rd = 1;
    hqReader(g, 5);
}
