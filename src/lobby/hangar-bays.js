// ---- B1: 通路の先の大きな武器庫。初めて降りる時に作る ----
// 広間は東西に6つに分け、灯りも6つの列。スイッチを入れると手前から順番につく。形は区切りごとに1つにまとめ、暗さは材質の色で決める
function hqBuildDeep() {
    if (hq.deep) return;
    const g = new THREE.Group();
    g.userData.hqKeep = true;
    g.visible = false;
    lobbyGroup.add(g);
    hq.deep = g;
    const Y = HQ.by,
        A = HQ,
        E = LF,
        F = lobbyHF,
        keep = F.data;
    F.data = new Uint8Array(F.w * F.h).fill(254);
    try {
        // 通路(灯りは弱いまま、いつもついている)
        const cs = [];
        for (let x = 28.4; x < 46; x += 4.4) cs.push([x, Y + 2.9, E.cz, 0.62, 60, 1.2]);
        g.add(
            hqCap(
                () => {
                    const S = { seg: 0.9 },
                        T = 3.0,
                        W = 0x4a5166,
                        a = 26.2,
                        b = A.bx;
                    hgrBox(a, Y - 0.2, A.cz0, b, Y, A.cz1, 0x3c4254, { seg: 0.9, skip: 'y-' });
                    hgrBox(a, Y + T, A.cz0, b, Y + T + 0.1, A.cz1, 0x2c3140, { seg: 0.9, skip: 'y+' });
                    hgrBox(a, Y, A.cz0 - 0.1, b, Y + T, A.cz0, W, S);
                    hgrBox(a, Y, A.cz1, b, Y + T, A.cz1 + 0.1, W, S);
                    hgrBox(a, Y, 14.1, a + 0.02, Y + T, A.cz0, W);
                    hgrBox(a, Y, A.cz1, a + 0.02, Y + T, 17.5, W);
                    for (let x = 28.4, i = 0; x < 46; x += 4.4, i++) {
                        for (const [z, s] of [
                            [A.cz0, 1],
                            [A.cz1, -1],
                        ]) {
                            hgrBox(x - 0.16, Y, z, x + 0.16, Y + T, z + s * 0.14, 0x343a4c);
                            hgrBox(x + 0.6, Y + 0.35, z, x + 3.7, Y + 0.41, z + s * 0.012, 0xff7a2a, { glow: true });
                        }
                        hgrBox(x - 0.16, Y + T - 0.18, A.cz0, x + 0.16, Y + T, A.cz1, 0x343a4c);
                        hgrBox(x - 0.35, Y + T - 0.24, E.cz - 0.08, x + 0.35, Y + T - 0.18, E.cz + 0.08, 0xffe9c4, {
                            glow: true,
                        });
                        hgrHalo(x, Y + T - 0.25, E.cz, 0.9, 0.5, 0.2);
                    }
                    for (const [y, z, r, c] of [
                        [2.62, A.cz0 + 0.12, 0.07, 0xb9502c],
                        [2.45, A.cz0 + 0.1, 0.045, 0x8a92a6],
                        [2.66, A.cz1 - 0.12, 0.09, 0x59627a],
                    ])
                        hgrBeam([26.3, Y + y, z], [b, Y + y, z], r * 1.6, r * 1.6, c);
                    for (let i = 0; i < 30; i++)
                        hgrQuad(
                            [26.6 + i * 0.64, Y + 0.012, A.cz0 + 0.1],
                            [26.92 + i * 0.64, Y + 0.012, A.cz0 + 0.1],
                            [27.1 + i * 0.64, Y + 0.012, A.cz0 + 0.26],
                            [26.78 + i * 0.64, Y + 0.012, A.cz0 + 0.26],
                            0xffc21e,
                            0,
                            true
                        );
                    // 突き当たりの分厚い扉の枠
                    for (const z of [A.cz0 - 0.02, A.cz1 - 0.3])
                        hgrBox(b - 0.6, Y, z, b + 0.12, Y + T, z + 0.32, 0x59627a, { seg: 0.6 });
                    hgrBox(b - 0.6, Y + T - 0.3, A.cz0, b + 0.12, Y + T, A.cz1, 0x59627a, { seg: 0.6 });
                    for (let i = 0; i < 9; i++)
                        hgrQuad(
                            [b - 0.61, Y + T - 0.26, A.cz0 + 0.1 + i * 0.28],
                            [b - 0.61, Y + T - 0.26, A.cz0 + 0.24 + i * 0.28],
                            [b - 0.61, Y + T - 0.06, A.cz0 + 0.34 + i * 0.28],
                            [b - 0.61, Y + T - 0.06, A.cz0 + 0.2 + i * 0.28],
                            0xffc21e,
                            0,
                            true
                        );
                },
                { spots: cs, unlit: false, floorY: Y }
            )
        );
        {
            const f = hqCap(() => elvFront(Y, Y + 3.0, 0x4a5166), {});
            f.position.set(E.x0 - ELV.x0, 0, E.cz - ELV.cz);
            g.add(f);
        }
        hqReader(g, 4);
        lft.mkDoors(0, g);
        hqLabel(g, '← 照明スイッチ', 0.95, 0.2, '#ffb03a', '#10141e', 44.3, Y + 1.7, A.cz1 - 0.012, Math.PI);
        hqLabel(g, 'B1  ARMORY', 1.5, 0.24, '#10141e', '#ffb03a', 38, Y + 2.05, A.cz1 - 0.012, Math.PI);
        // 武器の区画の割り当て
        hqMakeBays();
        const len = (A.bx1 - A.bx) / A.seg,
            zs = [5.2, 15.8, 26.4],
            H = A.bh,
            HX = (i) => A.bx + len * i,
            all = [];
        for (let i = 0; i < A.seg; i++)
            for (const z of zs)
                for (const dx of [-1.6, 1.6]) all.push([HX(i) + len / 2 + dx, Y + H - 1.0, z, 1.95, 120, 0]);
        for (let i = 0; i < A.seg; i++) {
            const x0 = HX(i),
                x1 = HX(i + 1),
                xc = (x0 + x1) / 2,
                S = { seg: 1.5 },
                near = all.filter((s) => Math.abs(s[0] - xc) < len * 1.2);
            const q = hqCap(
                () => {
                    hgrBox(x0, Y - 0.2, A.bz0, x1, Y, A.bz1, i % 2 ? 0x5a6076 : 0x535970, { seg: 1.5, skip: 'y-x-x+' });
                    hgrBox(x0, Y + H, A.bz0, x1, Y + H + 0.1, A.bz1, 0x2a3040, { seg: 3, skip: 'y+x-x+' });
                    hgrBox(x0, Y, A.bz0 - 0.2, x1, Y + H, A.bz0, 0x6a7288, S);
                    if (hq.bays.some((b) => b.seg === i && b.z === A.bz1 && b.w.includes('orbital'))) {
                        hgrBox(x0, Y, A.bz1, AK.x - AK.hw, Y + H, A.bz1 + 0.2, 0x6a7288, S);
                        hgrBox(AK.x + AK.hw, Y, A.bz1, x1, Y + H, A.bz1 + 0.2, 0x6a7288, S);
                        hgrBox(AK.x - AK.hw, Y + AK.ph, A.bz1, AK.x + AK.hw, Y + H, A.bz1 + 0.2, 0x6a7288, S);
                    } else hgrBox(x0, Y, A.bz1, x1, Y + H, A.bz1 + 0.2, 0x6a7288, S);
                    for (const z of [A.bz0, A.bz1]) {
                        const s = z < 0 ? 1 : -1;
                        hgrBox(x0 - 0.3, Y, z, x0 + 0.3, Y + H, z + s * 0.55, 0x474e63, { seg: 1 });
                        hgrBox(x0, Y + 4.7, z, x1, Y + 5.0, z + s * 0.3, 0x474e63, { seg: 1.5 });
                        hgrBeam([x0, Y + 5.7, z + s * 0.35], [x1, Y + 5.7, z + s * 0.35], 0.3, 0.3, 0xb9502c);
                        hgrBeam([x0, Y + 6.3, z + s * 0.3], [x1, Y + 6.3, z + s * 0.3], 0.18, 0.18, 0x8a92a6);
                    }
                    // 天井の鉄骨と、吊った灯り
                    hgrBox(x0 - 0.14, Y + H - 0.55, A.bz0, x0 + 0.14, Y + H - 0.1, A.bz1, 0x3d4458, { seg: 3 });
                    for (const z of zs) {
                        hgrBox(xc - 2.4, Y + H - 0.95, z - 0.26, xc + 2.4, Y + H - 0.82, z + 0.26, 0x2a3040);
                        hgrBox(xc - 2.3, Y + H - 0.98, z - 0.18, xc + 2.3, Y + H - 0.95, z + 0.18, 0xffffff, {
                            glow: true,
                        });
                        for (const k of [-2, 2])
                            hgrBeam([xc + k, Y + H - 0.82, z], [xc + k, Y + H, z], 0.03, 0.03, 0x8a92a6);
                        hgrHalo(xc, Y + H - 1.0, z, 3.4, 1.3, 0.3);
                    }
                    // 床の線
                    for (const z of [E.cz - 1.6, E.cz + 1.6])
                        hgrBox(x0, Y, z - 0.05, x1, Y + 0.012, z + 0.05, 0xffc21e, { skip: 'y-' });
                    for (const z of [A.bz0 + 2.3, A.bz1 - 2.3])
                        hgrBox(x0, Y, z - 0.03, x1, Y + 0.012, z + 0.03, 0xe8ecf5, { skip: 'y-' });
                    for (const b of hq.bays)
                        if (b.seg === i && !(b.w.includes('orbital') && b.z === A.bz1)) hqBayShape(b);
                    // 真ん中の島: 弾薬の箱と作業台
                    if (i && i < 5)
                        for (const z of [9.4, 22.2]) {
                            hgrBox(xc - 1.9, Y, z - 0.6, xc + 1.9, Y + 0.82, z + 0.6, 0x39415a, { seg: 0.8 });
                            hgrBox(xc - 2.0, Y + 0.82, z - 0.7, xc + 2.0, Y + 0.9, z + 0.7, 0x8a93a8, { seg: 0.8 });
                            hq.obsB.push([xc - 2.0, z - 0.7, xc + 2.0, z + 0.7]);
                            hgrToolbox(
                                xc - 1.2,
                                Y + 0.9,
                                z,
                                0.9,
                                0.42,
                                0.6,
                                [0x3f5a37, 0x6b3a24, 0x2f4a78, 0x5a5a62][i - 1]
                            );
                            hgrToolbox(xc + 0.2, Y + 0.9, z + 0.1, 1.0, 0.36, 0.6, 0x3f5a37);
                            for (let k = 0; k < 5; k++)
                                hgrCyl(
                                    xc + 1.1 + (k % 3) * 0.16,
                                    Y + 0.9,
                                    z - 0.2 + (k >> 1) * 0.17,
                                    0.045,
                                    0.045,
                                    0.2,
                                    0xd8ab4a,
                                    8
                                );
                        }
                    if (i === 0) {
                        hgrBox(x0 - 0.2, Y, A.bz0, x0, Y + H, A.cz0, 0x6a7288, S);
                        hgrBox(x0 - 0.2, Y, A.cz1, x0, Y + H, A.bz1, 0x6a7288, S);
                        hgrBox(x0 - 0.2, Y + 3.0, A.cz0, x0, Y + H, A.cz1, 0x6a7288, S);
                        for (const z of [3, 27]) {
                            hgrCrate(x0 + 1.0, Y, z, 1.5, 1.2, 1.5, 0x4a5a3a);
                            hgrCrate(x0 + 0.95, Y + 1.2, z + 0.1, 1.2, 1.0, 1.2, 0x5a6a46);
                            hq.obsB.push([x0, z - 0.8, x0 + 1.8, z + 0.8]);
                        }
                    }
                    if (i === 5) {
                        const a = DP.cz - DP.hw,
                            b = DP.cz + DP.hw;
                        hgrBox(x1, Y, A.bz0, x1 + 0.2, Y + H, a, 0x6a7288, S);
                        hgrBox(x1, Y, b, x1 + 0.2, Y + H, A.bz1, 0x6a7288, S);
                        hgrBox(x1, Y + DP.ph, a, x1 + 0.2, Y + H, b, 0x6a7288, S);
                        hgrCrate(79.7, Y, 29.25, 1.4, 1.5, 1.5, 0x4a5a3a);
                        hgrCrate(79.7, Y + 1.5, 29.25, 1.3, 1.3, 1.4, 0x5a6a46);
                        hq.obsB.push([79, 28.5, 80.4, 30.0]);
                        hgrBox(x1 - 0.5, Y, 10.2, x1, Y + H, 10.7, 0x474e63, { seg: 1 });
                        hgrBox(x1 - 0.5, Y, 20.9, x1, Y + H, 21.4, 0x474e63, { seg: 1 });
                    }
                },
                { spots: near, unlit: false, floorY: Y }
            );
            g.add(q);
            hq.bank[i] = { v: 0, g: q, mats: q.children.map((m) => m.material), fired: false, x: xc };
        }
        arkRackBuild(g);
        for (const b of hq.bays) {
            const m = hqAdd(g, b.headGeo, hqMat({ map: hq.headTex }), 0, 0, 0);
            m.position.copy(b.head);
            m.rotation.y = b.yaw;
            hq.bank[b.seg].mats.push(m.material);
            if (b === ark.rack.bay) ark.rack.head = m;
        }
        {
            const m = hqAdd(
                g,
                new THREE.PlaneGeometry(9, 1.7),
                hqMat({
                    map: hqTex(1024, 194, (k, W, Hh) => {
                        k.fillStyle = '#6a7288';
                        k.fillRect(0, 0, W, Hh);
                        k.fillStyle = '#ffffff';
                        k.textAlign = 'center';
                        k.textBaseline = 'middle';
                        k.font = 'italic 900 150px sans-serif';
                        k.fillText('BREAKLINE', W / 2, Hh * 0.54, W * 0.96);
                    }),
                }),
                A.bx1 - 0.02,
                Y + 5.9,
                E.cz
            );
            m.rotation.y = -Math.PI / 2;
            hq.bank[5].mats.push(m.material);
        }
        // 照明のスイッチ(入ってすぐ右の壁)。暗い中でもランプだけ見える
        const sx = A.bx,
            sz = 18.3;
        g.add(
            hqCap(() => {
                hgrBox(sx, Y + 0.95, sz - 0.24, sx + 0.1, Y + 1.65, sz + 0.24, 0xd8ab4a);
                hgrBox(sx + 0.1, Y + 1.0, sz - 0.2, sx + 0.12, Y + 1.6, sz + 0.2, 0x1a2030);
                for (const z of [-0.09, 0.09])
                    hgrBox(sx + 0.12, Y + 1.12, sz + z - 0.025, sx + 0.15, Y + 1.4, sz + z + 0.025, 0x39435c);
            })
        );
        const lv = new THREE.Group();
        lv.position.set(sx + 0.14, Y + 1.26, sz);
        g.add(lv);
        lv.add(
            hqCap(() => {
                for (const z of [-0.09, 0.09]) hgrBeam([0, 0, z], [0.02, 0.22, z], 0.03, 0.03, 0xc9cede);
                hgrBeam([0.02, 0.22, -0.13], [0.02, 0.22, 0.13], 0.05, 0.05, 0xe0242f);
            })
        );
        hq.lever = lv;
        hq.lamp = hqMat({ color: 0x35ff78 });
        hqAdd(g, new THREE.SphereGeometry(0.03, 10, 8), hq.lamp, sx + 0.13, Y + 1.54, sz);
        hqLabel(g, '照明', 0.3, 0.12, '#10141e', '#ffffff', sx + 0.012, Y + 1.78, sz, Math.PI / 2);
        {
            const cv = new THREE.MeshBasicMaterial({
                color: 0xbfe0ff,
                transparent: true,
                opacity: 0.2,
                depthWrite: false,
            });
            hqAdd(g, new THREE.BoxGeometry(0.3, 0.62, 0.44), cv, sx + 0.27, Y + 1.3, sz);
            g.add(
                hqCap(() => {
                    const D = 0xaab4c6,
                        a = sx + 0.12,
                        b = sx + 0.425;
                    for (const z of [-0.225, 0.225])
                        for (const y of [0.985, 1.615])
                            hgrBeam([a, Y + y, sz + z], [b, Y + y, sz + z], 0.014, 0.014, D);
                    for (const y of [0.985, 1.615])
                        hgrBeam([b, Y + y, sz - 0.23], [b, Y + y, sz + 0.23], 0.014, 0.014, D);
                    for (const z of [-0.225, 0.225])
                        hgrBeam([b, Y + 0.98, sz + z], [b, Y + 1.62, sz + z], 0.014, 0.014, D);
                    hgrBox(b - 0.01, Y + 1.24, sz - 0.21, b + 0.03, Y + 1.36, sz - 0.12, 0xd8ab4a);
                    hgrBox(b + 0.03, Y + 1.275, sz - 0.173, b + 0.032, Y + 1.325, sz - 0.157, 0x14161e);
                })
            );
        }
        const hb = hqAdd(
            g,
            new THREE.CircleGeometry(0.2, 6),
            new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
            sx + 0.16,
            Y + 1.3,
            sz
        );
        hb.rotation.y = Math.PI / 2;
        elv.btns.push({ mesh: hb, op: 'lt', f: -1, inCab: false, lit: 0, ok: () => hq.inDeep, fn: hqLightKey });
    } finally {
        F.data = keep;
    }
    hqLightTick(0);
}
const HQ_BAY_W = 5.4;
function hqMakeBays() {
    const of = (id) =>
            (LOADOUT_CATEGORIES.find((c) => c.id === id) || { weapons: [] }).weapons.filter(
                (w) => WEAPON_REGISTRY[w] && !/^(cheat|lime|vote)$/.test(WEAPON_RARITY[w] || '')
            ),
        sp = (r) =>
            LOADOUT_CATEGORIES.reduce(
                (a, c) => a.concat(c.weapons.filter((w) => WEAPON_REGISTRY[w] && WEAPON_RARITY[w] === r)),
                []
            );
    const P = [];
    for (const [t, col, L] of [
        ['プライマリ', '#35c8ff', of('primary')],
        ['セカンダリ', '#7fe08a', of('secondary')],
        ['メレー', '#ffb03a', of('melee')],
        ['ユーティリティ', '#c79bff', of('utility')],
        ['ライム', '#b6ff3a', sp('lime')],
        ['武器投票', '#ff8fd0', sp('vote')],
    ])
        for (let i = 0; i < L.length; i += 6) P.push([t, col, L.slice(i, i + 6)]);
    const red = sp('cheat'),
        R = [];
    for (let i = 0; i < red.length; i += 6) R.push(['チート', '#ff4a4a', red.slice(i, i + 6)]);
    const place = (e, seg, x, z, yaw) => {
        const s = Math.sin(yaw),
            c = Math.cos(yaw);
        hq.bays.push({
            t: e[0],
            col: e[1],
            w: e[2],
            low: e[2].includes('orbital') && e[2].length < 4,
            seg: seg,
            x: x,
            z: z,
            yaw: yaw,
            n: [s, c],
            on: false,
            mesh: null,
            job: null,
            plate: null,
            head: new THREE.Vector3(x + s * 0.3, HQ.by + 3.92, z + c * 0.3),
        });
    };
    const len = (HQ.bx1 - HQ.bx) / HQ.seg;
    arkBay(P);
    P.slice(0, 12).forEach((e, i) => {
        const s = i >> 1,
            x = HQ.bx + len * (s + 0.5);
        if (i % 2) place(e, s, x, HQ.bz1, Math.PI);
        else place(e, s, x, HQ.bz0, 0);
    });
    const ez = [5.0, 26.6, 15.8];
    R.slice(0, 3).forEach((e, i) => place(e, 5, HQ.bx1, ez[i], -Math.PI / 2));
    // 見出しは1枚の絵にまとめる
    const N = hq.bays.length;
    hq.headTex = hqTex(1024, 64 * 16, (k) => {
        hq.bays.forEach((b, i) => {
            k.fillStyle = '#141926';
            k.fillRect(0, i * 64, 1024, 64);
            k.fillStyle = b.col;
            k.fillRect(0, i * 64 + 56, 1024, 8);
            k.fillRect(0, i * 64, 18, 64);
            k.font = 'bold 40px sans-serif';
            k.textBaseline = 'middle';
            k.fillStyle = '#ffffff';
            k.textAlign = 'left';
            k.fillText(b.t, 44, i * 64 + 29);
            k.textAlign = 'right';
            k.font = 'bold 26px monospace';
            k.fillStyle = b.col;
            k.fillText('RACK ' + String(i + 1).padStart(2, '0'), 1000, i * 64 + 30);
        });
    });
    hq.bays.forEach((b, i) => {
        const q = new THREE.PlaneGeometry(HQ_BAY_W - 0.2, 0.33),
            uv = q.attributes.uv;
        for (let j = 0; j < 4; j++) uv.setY(j, 1 - (i + (uv.getY(j) > 0.5 ? 0 : 1)) / 16);
        b.headGeo = q;
    });
}
function hqBayShape(b) {
    // 棚: 下の引き出し・有孔ボード・柱・上の灯り
    const Y = HQ.by,
        w = HQ_BAY_W / 2,
        B = (a, y0, p, e, y1, q, c, o) => {
            const P = (u, v) => [b.x + u * b.n[1] + v * b.n[0], b.z - u * b.n[0] + v * b.n[1]],
                m = P(a, p),
                n = P(e, q);
            hgrBox(m[0], Y + y0, m[1], n[0], Y + y1, n[1], c, o);
        };
    B(-w, 0, 0, w, 0.72, 0.62, 0x3a4260, { seg: 0.8 });
    B(-w - 0.05, 0.72, 0, w + 0.05, 0.78, 0.68, 0x8a93a8, { seg: 0.8 });
    for (let i = 0; i < 6; i++) {
        const u = -w + 0.1 + (i * (HQ_BAY_W - 0.2)) / 6;
        B(u + 0.03, 0.1, 0.62, u + 0.82, 0.38, 0.64, 0x4b5478);
        B(u + 0.03, 0.42, 0.62, u + 0.82, 0.66, 0.64, 0x4b5478);
        B(u + 0.3, 0.27, 0.64, u + 0.55, 0.3, 0.66, 0xc9cede);
        B(u + 0.3, 0.57, 0.64, u + 0.55, 0.6, 0.66, 0xc9cede);
    }
    B(-w, 0.78, 0, w, 3.7, 0.12, 0xdfe4ee, { seg: 0.7 });
    for (let i = 0; i < 35; i++)
        for (let j = 0; j < 9; j++)
            B(-w + 0.19 + i * 0.148, 0.95 + j * 0.32, 0.12, -w + 0.215 + i * 0.148, 0.975 + j * 0.32, 0.122, 0x8f98ae, {
                skip: 'z-x-x+y-y+',
            });
    for (const u of [-w, w - 0.12]) B(u, 0.78, 0, u + 0.12, 4.15, 0.32, 0x39415a, { seg: 0.8 });
    B(-w, 3.7, 0, w, 4.15, 0.28, 0x39415a, { seg: 0.8 });
    B(-w + 0.15, 3.62, 0.3, w - 0.15, 3.68, 0.36, 0xffffff, { glow: true });
    B(-w, 3.68, 0.12, w, 3.74, 0.4, 0x39415a);
    const p = [b.x + w * b.n[1] + 0.7 * b.n[0], b.z - w * b.n[0] + 0.7 * b.n[1]],
        q = [b.x - w * b.n[1], b.z + w * b.n[0]];
    hq.obsB.push([Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])]);
}
// 武器1つを、光の当たり方まで頂点の色に焼いた軽い形にする(元の材質は使わない)
const _hqMapC = new WeakMap();
function hqMapColor(t) {
    // 絵の付いた材質は、絵の平均の色で塗る
    let c = _hqMapC.get(t);
    if (c) return c;
    c = [0.7, 0.7, 0.72];
    try {
        const im = t.image;
        if (im && im.width) {
            const v = document.createElement('canvas');
            v.width = v.height = 1;
            const k = v.getContext('2d');
            k.drawImage(im, 0, 0, 1, 1);
            const d = k.getImageData(0, 0, 1, 1).data;
            if (d[3] > 20) c = [d[0] / 255, d[1] / 255, d[2] / 255];
        }
    } catch (e) {}
    _hqMapC.set(t, c);
    return c;
}
function hqBakeWeapon(key) {
    const h = lobbyCreateDisplayWeapon(key, 1);
    if (!h) return null;
    const base = new THREE.Group();
    base.add(h);
    h.rotation.y = Math.PI / 2;
    const W = LOADOUT_CATEGORIES.find((c) => c.weapons.includes(key)),
        cat = W ? W.id : 'utility';
    base.updateMatrixWorld(true);
    const bx = new THREE.Box3().setFromObject(h),
        sz = bx.getSize(new THREE.Vector3()),
        tall = sz.y > sz.x * 1.5 && cat !== 'utility' && key !== 'shield',
        deep = sz.z > Math.max(sz.x, sz.y) * 1.3;
    if (tall) {
        base.rotation.z = -Math.PI / 2 + 0.12;
    } else if (deep) h.rotation.y = 0;
    base.updateMatrixWorld(true);
    bx.setFromObject(h);
    bx.getSize(sz);
    const max = { primary: [1.44, 0.86], secondary: [0.95, 0.72], melee: [1.45, 0.9], utility: [0.66, 0.66] }[cat];
    const pos = [],
        col = [],
        idx = [],
        v = new THREE.Vector3(),
        n = new THREE.Vector3(),
        N = new THREE.Matrix3(),
        L = new THREE.Vector3(0.28, 0.72, 0.64).normalize(),
        Hv = new THREE.Vector3(0.14, 0.38, 0.92).normalize();
    h.traverseVisible((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position) return;
        const gm = o.geometry,
            ms = Array.isArray(o.material) ? o.material : [o.material],
            P = gm.attributes.position,
            Q = gm.attributes.normal,
            C = gm.attributes.color;
        N.getNormalMatrix(o.matrixWorld);
        const m = ms[0];
        if (
            !m ||
            m.side === THREE.BackSide ||
            m.visible === false ||
            (m.transparent && m.opacity < 0.3) ||
            m.colorWrite === false ||
            m.blending === THREE.AdditiveBlending
        )
            return;
        const mc = m.color || { r: 0.8, g: 0.8, b: 0.8 },
            mp = m.map ? hqMapColor(m.map) : [1, 1, 1],
            em = m.emissive
                ? [
                      m.emissive.r * (m.emissiveIntensity === undefined ? 1 : m.emissiveIntensity),
                      m.emissive.g * m.emissiveIntensity,
                      m.emissive.b * m.emissiveIntensity,
                  ]
                : [0, 0, 0],
            flat = m.isMeshBasicMaterial,
            gl = m.isMeshStandardMaterial ? Math.max(0, 1 - m.roughness) * 0.5 + m.metalness * 0.18 : 0.1,
            b0 = pos.length / 3;
        for (let i = 0; i < P.count; i++) {
            v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
            pos.push(v.x, v.y, v.z);
            let s = 1,
                sp = 0;
            if (!flat && Q) {
                n.fromBufferAttribute(Q, i).applyMatrix3(N).normalize();
                s = 0.42 + 0.14 * n.y + 0.62 * Math.max(0, n.dot(L));
                const q = Math.max(0, n.dot(Hv));
                sp = gl * Math.pow(q, 14);
            }
            const vc = m.vertexColors && C ? [C.getX(i), C.getY(i), C.getZ(i)] : [1, 1, 1];
            col.push(
                Math.min(1, mc.r * mp[0] * vc[0] * s + em[0] + sp),
                Math.min(1, mc.g * mp[1] * vc[1] * s + em[1] + sp),
                Math.min(1, mc.b * mp[2] * vc[2] * s + em[2] + sp)
            );
        }
        const I = gm.index,
            dr = gm.drawRange,
            a = Math.max(0, dr.start || 0),
            e = Math.min(I ? I.count : P.count, dr.count === Infinity ? 1e9 : a + dr.count);
        if (I) for (let i = a; i < e; i++) idx.push(b0 + I.getX(i));
        else for (let i = a; i < e; i++) idx.push(b0 + i);
    });
    const a = [1e9, 1e9, 1e9],
        e = [-1e9, -1e9, -1e9];
    for (let i = 0; i < pos.length; i++) {
        const j = i % 3;
        if (pos[i] < a[j]) a[j] = pos[i];
        if (pos[i] > e[j]) e[j] = pos[i];
    }
    const k = Math.min(max[0] / (e[0] - a[0]), max[1] / (e[1] - a[1]), 0.95 / Math.max(0.05, e[2] - a[2]));
    for (let i = 0; i < pos.length; i++) {
        const j = i % 3;
        pos[i] = j < 2 ? (pos[i] - (a[j] + e[j]) / 2) * k : (pos[i] - a[2]) * k;
    }
    return { pos: pos, col: col, idx: idx };
}
function hqBayTick() {
    // 近い区画だけ作る。1コマに1つずつ。離れたら捨てる
    const p = player.position;
    let work = null,
        wd = 1e9;
    for (const b of hq.bays) {
        const d = Math.hypot(p.x - b.x - b.n[0] * 2, p.z - b.z - b.n[1] * 2);
        if (b.on && (d > 15 || !hq.inDeep)) {
            b.on = false;
            b.job = null;
            for (const m of [b.mesh, b.plate])
                if (m) {
                    hq.deep.remove(m);
                    m.geometry.dispose();
                    if (m.material.map) m.material.map.dispose();
                    m.material.dispose();
                }
            b.mesh = b.plate = null;
            arkUntake(b);
        } else if (!b.on && d < 9.5 && hq.inDeep) {
            b.on = true;
            b.job = { i: 0, pos: [], col: [], idx: [] };
            hqBayPlate(b);
        }
        if (b.job && d < wd) {
            wd = d;
            work = b;
        }
        if (b.mesh) b.mesh.material.color.setScalar(hqDimOf(b.seg));
        if (b.plate) b.plate.material.color.setScalar(hqDimOf(b.seg));
    }
    if (!work) return;
    const J = work.job,
        k = work.w[J.i];
    let q = null;
    try {
        q = hqBakeWeapon(k);
    } catch (e) {
        console.warn('B1 の武器を作れない', k, e);
    }
    if (q) {
        const c = J.i % 3,
            r = J.i < 3 && !work.low ? 0 : 1,
            ox = -1.75 + c * 1.75,
            oy = r ? 1.45 : 2.82,
            off = J.pos.length / 3;
        if (!arkTakes(work, k, q, ox, oy)) {
            for (let i = 0; i < q.pos.length; i += 3) J.pos.push(q.pos[i] + ox, q.pos[i + 1] + oy, q.pos[i + 2] + 0.2);
            for (const x of q.col) J.col.push(x);
            for (const x of q.idx) J.idx.push(x + off);
        }
    }
    if (++J.i < work.w.length) return;
    work.job = null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(J.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(J.col, 3));
    g.setIndex(J.idx);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })
    );
    m.userData.noMerge = true;
    m.raycast = () => {};
    m.position.set(work.x, HQ.by, work.z);
    m.rotation.y = work.yaw;
    m.material.color.setScalar(hqDimOf(work.seg));
    hq.deep.add(m);
    work.mesh = m;
}
function hqBayPlate(b) {
    // 名札6枚+掛ける金具を1つの形に
    const t = hqTex(768, 128, (k) => {
            b.w.forEach((w, i) => {
                const x = (i % 3) * 256,
                    y = ((i / 3) | 0) * 64;
                k.fillStyle = '#1b2233';
                k.fillRect(x, y, 256, 64);
                k.fillStyle = b.col;
                k.fillRect(x, y + 57, 256, 7);
                k.fillStyle = '#ffffff';
                k.textAlign = 'center';
                k.textBaseline = 'middle';
                let s = 32;
                do {
                    k.font = 'bold ' + s + 'px sans-serif';
                    s -= 2;
                } while (k.measureText(WEAPON_DISPLAY_NAME[w] || w).width > 236 && s > 12);
                k.fillText(WEAPON_DISPLAY_NAME[w] || w, x + 128, y + 30);
            });
        }),
        pos = [],
        uv = [],
        idx = [];
    b.w.forEach((w, i) => {
        const c = i % 3,
            r = (i / 3) | 0,
            ox = -1.75 + c * 1.75,
            oy = r || b.low ? 0.9 : 2.24,
            n = pos.length / 3;
        for (const [a, e] of [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
        ]) {
            pos.push(ox + a * 0.44, oy + e * 0.11, 0.16);
            uv.push((c * 256 + (a > 0 ? 255 : 1)) / 768, 1 - (r * 64 + (e > 0 ? 1 : 63)) / 128);
        }
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = hqAdd(hq.deep, g, hqMat({ map: t }), b.x, HQ.by, b.z);
    m.rotation.y = b.yaw;
    b.plate = m;
}
// ---- B1の照明 ----
function hqDimOf(i) {
    const b = hq.bank[i];
    return b ? 0.035 + 0.965 * b.v : 1;
}
function hqLightSet(on, quiet) {
    if (hq.lt.on === (on ? 1 : 0)) return;
    hq.lt.on = on ? 1 : 0;
    hq.lt.t = quiet ? 99 : 0;
    for (const b of hq.bank) b.fired = !!quiet;
    if (!quiet) hqSnd('lever', { x: HQ.bx, y: HQ.by + 1.3, z: 18.3 });
}
function hqLightKey() {
    hq.eCd = 0.6;
    hqSnd('deny', { x: HQ.bx, y: HQ.by + 1.3, z: 18.3 });
    lobbyDrinkToast('カバーに鍵がかかっています');
} // スイッチには触れない
function hqLightTick(delta) {
    const L = hq.lt;
    L.t += delta;
    hq.bank.forEach((b, i) => {
        const t = L.t - (L.on ? 0.55 + i * 0.62 : 0.05 + i * 0.05);
        let v = 0;
        if (L.on)
            v =
                t < 0
                    ? 0
                    : t < 0.05
                      ? 0.7
                      : t < 0.14
                        ? 0.08
                        : t < 0.19
                          ? 0.5
                          : t < 0.27
                            ? 0.12
                            : Math.min(1, 0.7 + (t - 0.27) * 0.7);
        else v = t < 0 ? b.v : Math.max(0, b.v - delta * 7);
        if (t >= 0 && !b.fired) {
            b.fired = true;
            if (L.on) hqSnd('bank', { x: b.x, y: HQ.by + 5, z: 15.8 }, 1.5);
        }
        b.v = v;
        const c = 0.035 + 0.965 * v;
        for (const m of b.mats) m.color.setRGB(c, c, Math.min(1, c * (v < 0.3 ? 1.35 : 1)));
    });
    if (hq.lever) {
        hq.lever.rotation.x = 0;
        hq.lever.rotation.z += ((L.on ? 0 : -2.4) - hq.lever.rotation.z) * Math.min(1, (delta || 1) * 14);
        hq.lamp.color.setHex(L.on ? 0x35ff78 : hq.t % 1.2 < 0.6 ? 0xff5a2a : 0x7a2410);
    }
}
// ---- アーケード2台(自作のゲーム)。だれも遊んでいない時は、見本の動きが機械の画面に流れる ----
const ARC_KEY = 'breakline_arcade_v1',
    ARC_W = 240,
    ARC_H = 320;
