// ポッド: 1区画に2基ずつ。左=1v1の列+FFA、右=チーム戦の列
function hgrPadTex(ring, ring2) {
    return lobbyCreateTextureFromCanvas(
        (c, w, h) => {
            c.fillStyle = '#5c617a';
            c.fillRect(0, 0, w, h);
            c.strokeStyle = 'rgba(40,50,90,0.4)';
            c.lineWidth = 6;
            c.strokeRect(8, 8, w - 16, h - 16);
            c.lineWidth = 30;
            c.strokeStyle = 'rgba(255,255,255,0.18)';
            c.beginPath();
            c.arc(w / 2, h / 2, 196, 0, 7);
            c.stroke();
            c.lineWidth = 20;
            c.strokeStyle = '#ffffff';
            c.beginPath();
            c.arc(w / 2, h / 2, 196, 0, 7);
            c.stroke();
            if (ring) {
                c.lineWidth = 12;
                c.strokeStyle = ring;
                c.beginPath();
                c.arc(w / 2, h / 2, 166, 0, 7);
                c.stroke();
            }
            if (ring2) {
                c.strokeStyle = ring2;
                c.beginPath();
                c.arc(w / 2, h / 2, 166, -Math.PI / 2, Math.PI / 2);
                c.stroke();
            }
        },
        512,
        512
    );
}

function lobbyBuildHangarPods() {
    const H = HGR,
        T = {
            A: hgrPadTex('#19d3ff'),
            B: hgrPadTex('#ff8a1f'),
            F: hgrPadTex('#19d3ff', '#ff8a1f'),
            C: hgrPadTex('#6b7280'),
        }; // 輪の色 = どちらの側か
    const L = [];
    for (let i = 0; i < 5; i++)
        L.push([
            [T.A, '0/1', false, undefined, undefined, i, 'A'],
            [T.B, '0/1', false, undefined, undefined, i, 'B'],
        ]);
    L.push([[T.F, '0/6', true, 'ffa', null]]);
    const R = [
        [
            [T.A, '0/2', true, undefined, undefined, undefined, 'A'],
            [T.B, '0/2', true, undefined, undefined, undefined, 'B'],
        ],
        [
            [T.A, '0/2', true, undefined, undefined, undefined, 'A'],
            [T.B, '0/2', true, undefined, undefined, undefined, 'B'],
        ],
        [
            [T.A, '0/3', true, '3v3', 'A'],
            [T.B, '0/3', true, '3v3', 'B'],
        ],
        [
            [T.A, '0/2', true, '2v1', 'A'],
            [T.B, '0/1', true, '2v1', 'B'],
        ],
        [
            [T.A, '0/2', true, '2v2v2', 'A'],
            [T.B, '0/2', true, '2v2v2', 'B'],
            [T.C, '0/2', true, '2v2v2', 'C'],
        ],
        [
            [T.A, '0/3', true, '3v2', 'A'],
            [T.B, '0/2', true, '3v2', 'B'],
        ],
    ];

    // スポーンから見て左は +x 側(通路は +z へ伸びる)
    for (const [side, col] of [
        [1, L],
        [-1, R],
    ])
        col.forEach((b, i) => {
            const c = H.bay0 + H.bay * (i + 0.5),
                n = b.length,
                sp = n === 3 ? 3.2 : 4.3,
                d = n === 3 ? 3.0 : 3.7;
            b.forEach(([tex, cap, ranked, variant, slot, grp, sd], k) => {
                const z = c + (k - (n - 1) / 2) * sp;
                lobbyCreatePodStation(1, z, tex, cap, !!ranked, variant, slot, {
                    cx: side * 7.5,
                    padW: 3.7,
                    padD: d,
                    flat: true,
                    light: true,
                    radius: n === 3 ? 1.5 : 1.7,
                    yOff: H.podY + 0.1,
                    wall: true,
                    wallX: side * (H.podX - 0.2),
                    wallYaw: (-side * Math.PI) / 2,
                    panelScale: n === 3 ? 0.62 : 0.8,
                    kiosk: [side * 5.75, z + d * 0.42],
                    duelGroup: grp,
                    side2: sd,
                });
            });
        });
    lobbyPods
        .filter((p) => p.is2v2)
        .sort((a, b) => a.zPos - b.zPos)
        .forEach((p, i) => {
            p.groupId = Math.floor(i / 2);
            p.teamSlot = i % 2 ? 'B' : 'A';
        });
}

function lobbyBuildHangar() {
    const H = HGR,
        fW = hgrFrame('x+', H.x0),
        fE = hgrFrame('x-', H.x1),
        fS = hgrFrame('z+', H.z0),
        fN = hgrFrame('z-', H.z1);
    const pW = hgrFrame('x+', -H.podX),
        pE = hgrFrame('x-', H.podX),
        pN = hgrFrame('z-', H.podZ1),
        pS = hgrFrame('z+', H.podZ0);
    const lv = [4.7, 9.2],
        dp = 2.0,
        py = H.podY,
        plv = [py + 5.0, py + 9.3],
        bayZ = (i) => H.bay0 + H.bay * i;
    // 1. 灯りを先に全部登録(頂点の明るさの計算に使う)
    for (const y of lv) {
        hgrBalconyLights(fW, H.z0 + 0.6, 17, y, dp);
        for (const z of [16.2, 20.9]) hgrSpot(-8, y - 0.38, z);
        hgrBalconyLights(fE, H.z0 + 0.6, H.z1 - 0.6, y, dp);
    }
    for (let i = 0; i < H.bays; i++)
        for (const f of [pW, pE])
            for (const y of plv)
                for (const s of [0.3, 0.7]) {
                    const p = f.xz(bayZ(i) + H.bay * s, 1.5);
                    hgrSpot(p[0], y - 0.42, p[1], 1.0);
                }
    hgrBalconyLights(fN, 7.2, 13, lv[1], dp);
    for (const [x, z] of [
        [-9.2, 19.6],
        [8, 19.6],
        [12.5, 19.6],
    ])
        hgr.spots.push([x, 6, z, 0.7, 60, 0]); // 入口の両脇の壁を照らす
    for (const y of plv) hgrBalconyLights(pN, -H.podX + 0.4, H.podX - 0.4, y, dp);
    for (const x of [17.6, 21, 24.4, 27.8])
        for (const z of [-2.2, 1.8, 5.8, 9.8, 12.6]) if (x > 18 || z !== 9.8) hgrSpot(x, H.arH - 0.02, z, 0.8, 1.3);
    for (const x of [7.8, 12.2]) hgrSpot(x, 4.1, -14.5, 0.8, 1.3);

    // 天井の棒灯(cone 0 = 円盤と筋は作らない)
    const strips = [];
    for (let z = H.bay0 + 2; z < H.podZ1 - 1; z += 3.73)
        for (const x of [-3.3, 0, 3.3]) strips.push([x - 1.35, 12.2, z, x + 1.35]);
    for (let z = H.z0 + 3; z < H.z1 - 1; z += 4.2)
        for (const x of [-5.2, 1.7, 8.6]) strips.push([x - 2, H.h - 0.6, z, x + 2]);
    for (const [a, y, z, b] of strips) hgr.spots.push([(a + b) / 2, y, z, 0.85, 150, 0]);
    const hangs = [];
    for (let i = 0; i < H.bays; i++)
        for (const s of [-1, 1]) {
            hangs.push([s * 5.9, py + 4.35, bayZ(i) + 1.8, bayZ(i + 1) - 1.8]);
            hgr.spots.push(
                [s * 5.9, py + 4.25, bayZ(i) + 3.6, 0.6, 60, 0],
                [s * 5.9, py + 4.25, bayZ(i) + 7.6, 0.6, 60, 0]
            );
        }

    hgrHfInit();

    // 2. 広間
    hgr.floorY = 0;
    hgrBox(H.x0, -0.4, H.z0 - 0.4, H.x1, 0, H.z1, HC.floor, { seg: 1.1, skip: 'x-x+y-' });
    hgrHf(H.x0, H.z0, H.x1, H.z1 + 0.4, 0);
    hgrBox(H.x0, H.h, H.z0, H.x1, H.h + 0.3, H.z1, 0x7f86a6, { seg: 2.4, skip: 'y+' });
    const B = BREAK,
        WIN = [-9.6, 4.4, 0, 12.4],
        GATE = [6.6, 13.4, 0, 4.2],
        POD = [-5.6, 5.6, 0, 11.6],
        AR = [1.6, 7.6, 0, 4.0];
    hgrWall(fW, H.z0, H.z1, 0, H.h, 0.3, [[B.doorZ - B.doorW / 2, B.doorZ + B.doorW / 2, 0, B.doorH]], HC.wall);
    hgrWall(fE, H.z0, H.z1, 0, H.h, 0.4, [AR], HC.wall);
    hgrWall(fS, H.x0, H.x1, 0, H.h, 0.4, [WIN, GATE], HC.wall);
    hgrWall(fN, H.x0, H.x1, 0, H.h, 0.4, [POD], HC.wall);

    // 巾木と、入口の枠
    fW.box(H.z0, 0, 0, B.doorZ - 1.05, 0.34, 0.07, HC.grey);
    fW.box(B.doorZ + 1.05, 0, 0, H.z1, 0.34, 0.07, HC.grey);
    fE.box(H.z0, 0, 0, AR[0], 0.34, 0.07, HC.grey);
    fE.box(AR[1], 0, 0, H.z1, 0.34, 0.07, HC.grey);
    const frame = (f, h, w, d, c) => {
        const e = 0.03;
        f.box(h[0] - w, h[2], -0.44, h[0] + e, h[3] + w, d, c);
        f.box(h[1] - e, h[2], -0.44, h[1] + w, h[3] + w, d, c);
        f.box(h[0] + e, h[3] - e, -0.44, h[1] - e, h[3] + w, d, c);
    };
    frame(fW, [B.doorZ - 1, B.doorZ + 1, 0, B.doorH], 0.16, 0.1, HC.steel);
    frame(fE, AR, 0.35, 0.16, HC.grey);
    frame(fS, GATE, 0.35, 0.16, HC.steel);
    frame(fS, WIN, 0.7, 0.35, 0xb9c8e6);
    frame(fN, POD, 0.45, 0.3, HC.steel);
    for (const y of lv) {
        // 窓の柱の横の継ぎ目
        for (const u of WIN.slice(0, 2))
            fS.box(u - (u < 0 ? 0.85 : 0.18), y - 0.6, -0.5, u + (u < 0 ? 0.18 : 0.85), y + 0.5, 0.5, 0x7f90b6);
    }
    galBuildStatic();
    for (const y of lv) {
        hgrBalcony(fE, H.z0 + 0.6, H.z1 - 0.6, y, dp, HC.grey);
    }
    hgrBalcony(fN, 7.2, 13, lv[1], dp, HC.grey);

    // 通路の入口の両脇の壁: 青い板と案内の帯
    for (const [a, b] of [
        [-10.2, -7.3],
        [7.4, 13.6],
    ]) {
        fN.box(a, 5.2, 0, b, 7.9, 0.06, 0x46517c, { seg: 1 });
        frame(fN, [a, b, 5.2, 7.9], 0.14, 0.12, HC.grey);
    }

    // 2階・3階の壁の暗い開口(シャッター)
    for (const f of [fW, fE])
        for (const y of lv)
            for (const u of [-5.5, 5, 15]) {
                if (f === fW && u === EXD.z && y === EXD.y) continue;
                f.box(u - 2, y + 0.08, 0, u + 2, y + 3.1, 0.05, 0x46517c, { seg: 1 });
                frame(f, [u - 2, u + 2, y + 0.08, y + 3.1], 0.16, 0.12, HC.grey);
            }
    for (const [f, us] of [
        [fW, [-11.3, 21.3]],
        [fE, [-11.3, 21.3]],
        [fS, [-10.95, 5.75, 14.3]],
        [fN, [-10.9, 14.3]],
    ])
        for (const u of us) hgrPillar(f, u, 0, H.h, 1.2, 0.5);
    for (const u of [-6.6, 6.6]) hgrPillar(fN, u, 0, H.h, 1.1, 0.5);
    for (const z of [-7, 1, 9, 17]) {
        hgrBox(H.x0, H.h - 0.7, z - 0.2, H.x1, H.h, z + 0.2, HC.steel, { seg: 2.4, skip: 'y+' });
        hgrBeam([H.x0 + 0.1, H.h - 2.4, z], [H.x0 + 2.4, H.h - 0.4, z], 0.4, 0.4, HC.steel);
        hgrBeam([H.x1 - 0.1, H.h - 2.4, z], [H.x1 - 2.4, H.h - 0.4, z], 0.4, 0.4, HC.steel);
    }

    // 大窓の手すり
    hgrRail(fS, WIN[0], WIN[1], 0, 0.12, 0x6f80a6);
    hgrHf(H.x0, H.z0 - 0.5, H.x1, H.z0 + 0.25, null);

    // 窓の外のひさし
    hgrBox(WIN[0] - 1, -0.6, H.z0 - 1.6, WIN[1] + 1, -0.15, H.z0 - 0.4, HC.grey);

    // 射撃場の入口(窓の横の奥まった部屋)
    hgrBox(6.0, -0.4, -18, 14, 0, H.z0, HC.deck, { seg: 1.1, skip: 'x-x+y-' });
    hgrHf(6.6, -17.6, 13.4, H.z0 + 0.4, 0);
    hgrBox(6.0, 4.2, -18, 14, 4.4, H.z0 - 0.4, HC.greyD, { seg: 1.5, skip: 'y+' });
    hgrBox(6.2, 0, -18, 6.6, 4.2, H.z0 - 0.4, HC.wall, { seg: 1.1 });
    hgrBox(13.4, 0, -18, 13.8, 4.2, H.z0 - 0.4, HC.wall, { seg: 1.1 });
    hgrBox(6.2, 0, -18.4, 13.8, 4.2, -18, HC.carpet, { seg: 1.1 });
    for (const [x, y] of [
        [8.1, 1.9],
        [10, 2.3],
        [11.9, 1.9],
    ])
        for (const [r, c, o] of [
            [0.72, 0xf4f4f8, 0],
            [0.5, HC.orange, 0.02],
            [0.28, 0xf4f4f8, 0.04],
            [0.12, HC.red, 0.06],
        ]) {
            for (let i = 0; i < 20; i++) {
                const a = (i / 20) * Math.PI * 2,
                    b = ((i + 1) / 20) * Math.PI * 2;
                hgrQuad(
                    [x, y, -17.95 + o],
                    [x, y, -17.95 + o],
                    [x + Math.cos(b) * r, y + Math.sin(b) * r, -17.95 + o],
                    [x + Math.cos(a) * r, y + Math.sin(a) * r, -17.95 + o].slice(),
                    c,
                    0,
                    true
                );
            }
        }
    hgrBox(6.6, 0, -16.4, 13.4, 0.9, -16.1, HC.orange, { seg: 1 });
    hgrBox(6.6, 0.9, -16.5, 13.4, 1.0, -16.0, HC.grey);
    hgrHf(6.6, -18, 13.4, -16, null);

    // 広間の置物
    hgrCounter(-10.9, 9.5, -9.7, 16.5);
    hgrBarrel(-10.6, 8.2);
    hgrCounter(13.0, -8.6, 14.2, -2.6);
    hgrBarrel(13.7, -1.4);
    hgrChair(-8.0, -9.4, Math.PI + 0.25);
    hgrChair(-5.2, -10.0, Math.PI + 0.1);
    hgrChair(-2.4, -10.0, Math.PI - 0.1);
    hgrChair(0.4, -9.6, Math.PI - 0.3);
    hgrCrate(-10.4, 0, -6.2, 1.5, 1.25, 1.5, HC.brown);
    hgrCrate(-10.55, 0, -4.7, 1.1, 0.8, 1.1, HC.brown);
    hgrCrate(-10.5, 1.25, -6.3, 1.0, 0.8, 1.0, HC.brown);
    hgrCrate(-9.2, 0, -6.9, 1.0, 0.75, 1.0, HC.brown);
    hgrToolbox(13.9, 0, 9.4, 1.0, 0.7, 1.5, HC.black);
    hgrToolbox(14.1, 0.75, 9.4, 0.7, 0.6, 1.4, HC.black);
    hgrHf(13.3, 8.6, 14.5, 10.2, 0.8);

    // 3. ポッド通路
    hgr.floorY = py;
    for (let i = 0; i < 6; i++) {
        const y = -0.2 * (i + 1);
        hgrBox(-5.6, py - 0.2, H.z1 + 0.4 * i, 5.6, y, H.z1 + 0.4 * (i + 1), HC.wallLo, { seg: 1.5, skip: 'y-x-x+z-' });
        hgrHf(-5.6, H.z1 + 0.4 * i, 5.6, H.z1 + 0.4 * (i + 1), y);
    }
    for (const s of [-1, 1]) {
        hgrBeam([s * 5.85, 0.35, H.z1 - 0.9], [s * 5.85, -0.8, H.z1 + 3.2], 0.5, 0.95, HC.navy);
        hgrHf(s * 5.6, H.z1, s * 6.2, H.z1 + 3.2, null);
    }
    const z0 = H.podZ0,
        z1 = H.podZ1;
    hgrBox(-H.podX, py - 0.3, H.z1 + 0.4, H.podX, py, z1, HC.deck, { seg: 1.2, skip: 'x-x+y-z-z+' });
    hgrHf(-H.podX, H.z1 + 2.4, H.podX, z1, py);
    hgrHf(-H.podX, H.z1, -5.6, H.z1 + 2.5, null);
    hgrHf(5.6, H.z1, H.podX, H.z1 + 2.5, null);
    hgrBox(-4.3, py, H.z1 + 2.4, 4.3, py + 0.015, z1 - 1.2, HC.carpet, { seg: 1.1, skip: 'x-x+y-z-z+' });
    hgrWall(pW, z0, z1, py - 0.3, H.h, 0.3, null, HC.wall);
    hgrWall(pE, z0, z1, py - 0.3, H.h, 0.3, null, HC.wall);
    hgrWall(pN, -H.podX, H.podX, py - 0.3, H.h, 0.3, null, HC.wall);
    pS.box(-H.podX, py - 0.3, 0, -5.6, H.h, -0.02, HC.wall, { seg: 1.2 });
    pS.box(5.6, py - 0.3, 0, H.podX, H.h, -0.02, HC.wall, { seg: 1.2 });
    pS.box(-5.6, 11.6, 0, 5.6, H.h, -0.02, HC.wall, { seg: 1.2 });
    hgrBox(-H.podX, H.h - 0.4, z0, H.podX, H.h - 0.1, z1, 0x44639f, { seg: 2.4, skip: 'y+' });
    for (let i = 0; i <= H.bays; i++) {
        const z = bayZ(i);
        for (const [f, s] of [
            [pW, -1],
            [pE, 1],
        ]) {
            hgrPillar(f, z, py, 11.2, 1.3, 2.3);
            hgrHf(s * H.podX, z - 0.65, s * (H.podX - 2.35), z + 0.65, null);
            for (const o of [-0.42, 0, 0.42]) {
                hgrBeam([s * (H.podX - 2.2), 11.0, z + o], [s * (H.podX - 4.3), 13.2, z + o], 0.24, 0.4, HC.steel);
            }
        }
        for (const o of [-0.42, 0, 0.42])
            hgrBox(-5.8, 13.0, z + o - 0.12, 5.8, 13.4, z + o + 0.12, HC.steel, { seg: 2, skip: 'y+' });
    }
    for (let i = 0; i < H.bays; i++) {
        const a = bayZ(i) + 0.65,
            b = bayZ(i + 1) - 0.65,
            c = (a + b) / 2;
        for (const [f, s] of [
            [pW, -1],
            [pE, 1],
        ]) {
            for (const y of plv) hgrBalcony(f, a, b, y, 2.1, HC.steel);
            // 奥の壁のよろい戸(この前にポッドの画面が掛かる)
            frame(f, [a + 0.35, b - 0.35, py + 0.75, py + 3.4], 0.16, 0.18, HC.grey);
            f.box(a + 0.35, py + 0.6, 0, b - 0.35, py + 0.75, 0.2, HC.grey);
            for (let y = py + 0.75; y < py + 3.35; y += 0.24)
                f.beam(
                    [a + 0.35, y + 0.12, 0.05],
                    [b - 0.35, y + 0.12, 0.05],
                    0.1,
                    0.2,
                    Math.round((y - py) / 0.24) % 2 ? HC.slat : 0x788688
                );
            // ポッドの台(一段高い)と通路側の淡い青のマット
            f.box(a, py, 0, b, py + 0.1, 4.55, HC.deck, { seg: 1.1, skip: 'y-' });
            hgrHf(s * H.podX, a, s * (H.podX - 4.55), b, py + 0.1);
            f.box(c - 3.1, py, 4.55, c + 3.1, py + 0.02, 5.75, HC.mat, { seg: 1.1, skip: 'y-' });
            // 区画の両端の手すり
            for (const u of [a + 0.12, b - 0.12]) {
                for (const v of [2.5, 3.7, 4.9])
                    f.box(u - 0.045, py, v - 0.045, u + 0.045, py + 1.0, v + 0.045, HC.greyD);
                f.box(u - 0.05, py + 0.96, 2.4, u + 0.05, py + 1.05, 4.95, HC.greyD);
                f.box(u - 0.03, py + 0.62, 2.4, u + 0.03, py + 0.68, 4.95, HC.greyD);
                f.box(u - 0.03, py + 0.34, 2.4, u + 0.03, py + 0.4, 4.95, HC.greyD);
                const p = f.xz(u, 2.3),
                    q = f.xz(u, 5.0);
                hgrHf(p[0], p[1] - 0.125, q[0], q[1] + 0.125, py + 1.05);
            }
        }
    }
    for (const y of plv) hgrBalcony(pN, -H.podX + 0.4, H.podX - 0.4, y, dp, HC.steel);
    for (const [x, y, z, a, b] of hangs) {
        hgrBox(x - 0.16, y, z, x + 0.16, y + 0.26, a, HC.steel, { seg: 3 });
        hgrBox(x - 0.09, y - 0.05, z + 0.08, x + 0.09, y, a - 0.08, 0xffffff, { glow: true, skip: 'y+' });
        hgrHalo(x, y - 0.06, (z + a) / 2, 0.55, (a - z) / 2 + 0.3, 0.22);
        for (const w of [z + 0.4, a - 0.4])
            hgrBox(x - 0.05, y + 0.26, w - 0.05, x + 0.05, y + 0.65, w + 0.05, HC.steelD);
    }
    for (const [a, y, z, b] of strips) {
        hgrBox(a, y, z - 0.14, b, y + 0.1, z + 0.14, 0xffffff, { glow: true, skip: 'y+' });
        hgrBox(a - 0.05, y + 0.1, z - 0.2, b + 0.05, y + 0.22, z + 0.2, HC.steelD);
        hgrHalo((a + b) / 2, y - 0.02, z, (b - a) / 2 + 0.7, 0.75, 0.38);
    }

    // つきあたりの両隅の木箱(茶と紺)
    for (const s of [-1, 1]) {
        hgrCrate(s * 8.7, py, 92.8, 1.5, 1.3, 1.5, 0xc0622c);
        hgrCrate(s * 8.7, py + 1.3, 92.9, 1.3, 1.1, 1.3, 0xc0622c);
        hgrCrate(s * 7.2, py, 93, 1.2, 0.95, 1.2, 0x34425f);
        hgrCrate(s * 5.4, py, 92.7, 1.1, 0.8, 1.1, 0x34425f);
    }

    // 4. 武器庫
    hgr.floorY = 0;
    const ax0 = H.arX0,
        ax1 = H.arX1,
        az0 = H.arZ0,
        az1 = H.arZ1,
        ah = H.arH,
        aE = hgrFrame('x-', ax1),
        aN = hgrFrame('z-', az1),
        aS = hgrFrame('z+', az0),
        aW = hgrFrame('x+', ax0),
        GW = [18.2, 24.2, 2.0, 3.9];
    hgrBox(H.x1, -0.4, az0, ax1, 0, az1, 0xa2a0b4, { seg: 1.1, skip: 'x-x+y-' });
    hgrHf(ax0, az0, ax1, az1, 0);
    hgrHf(H.x1 - 0.3, AR[0], ax0 + 0.3, AR[1], 0);

    // 天井。エレベーターの縦穴(x18.2まで・z8.3〜11.7)は空ける。張るとかごの中を床が降りてくるように見える
    for (const [a, b, c, d] of [
        [ax0, az0, ax1, 8.3],
        [18.2, 8.3, ax1, 11.7],
        [ax0, 11.7, ax1, az1],
    ])
        hgrBox(a, ah, b, c, ah + 0.2, d, 0x8d8ba0, { seg: 1.4, skip: 'y+' });
    hgrWall(aE, az0, az1, 0, ah, 0.3, null, HC.wall);
    hgrWall(aN, ax0, ax1, 0, ah, 0.3, null, HC.wall);
    hgrWall(aS, ax0, ax1, 0, ah, 0.3, [GW], HC.wall);
    hgrWall(aW, az0, az1, 0, ah, 0.02, [AR], HC.wall);
    for (const [f, a, b] of [
        [aE, az0, az1],
        [aN, ax0, ax1],
        [aS, ax0, ax1],
        [aW, az0, az1],
    ]) {
        for (const [p, q] of f === aW
            ? [
                  [az0, 8.3],
                  [11.7, az1],
              ]
            : [[a, b]]) {
            f.box(p, ah - 0.62, 0, q, ah - 0.1, 0.26, HC.steel, { seg: 2 });
            f.box(p, ah - 0.72, 0, q, ah - 0.62, 0.34, HC.grey, { seg: 2 });
        }
        if (f !== aW) {
            f.box(a, 0, 0, b, 0.3, 0.1, HC.grey, { seg: 2 });
            f.box(a, 0, 0.1, b, 0.012, 0.18, 0xffffff, { glow: true, skip: 'y-' });
        } else
            for (const [p, q] of [
                [az0, AR[0]],
                [AR[1], az1],
            ]) {
                f.box(p, 0, 0, q, 0.3, 0.1, HC.grey, { seg: 2 });
                f.box(p, 0, 0.1, q, 0.012, 0.18, 0xffffff, { glow: true, skip: 'y-' });
            }
    }
    frame(aS, GW, 0.2, 0.2, HC.grey);
    aS.box(GW[0], GW[2] - 0.2, -0.35, GW[1], GW[2], 0.22, HC.grey);
    for (let i = 1; i < 12; i++) {
        const u = GW[0] + ((GW[1] - GW[0]) * i) / 12;
        aS.box(u - 0.05, GW[2], -0.25, u + 0.05, GW[3], -0.05, HC.grey);
    }
    for (let i = 1; i < 4; i++) {
        const y = GW[2] + ((GW[3] - GW[2]) * i) / 4;
        aS.box(GW[0], y - 0.05, -0.27, GW[1], y + 0.05, -0.03, HC.grey);
    }

    // 有孔ボード(東の壁に6列、北の壁に5列)
    hgrPegboard(aE, az0 + 0.7, az1 - 0.7);
    hgrPegboard(aN, ax0 + 1.2, ax1 - 1.4);

    // 棚・工具箱・カウンター
    hgrShelf(16.0, -3.8, 17.6, -2.7, 1.9, 2);
    hgrShelf(24.8, -3.8, 28.0, -2.8, 2.1, 2);
    hgrToolbox(16.8, 1.9, -3.25, 1.2, 0.55, 0.8, HC.navy);
    hgrToolbox(16.8, 0.95, -3.25, 1.2, 0.6, 0.8, HC.navy);
    hgrToolbox(25.7, 2.1, -3.3, 1.2, 0.55, 0.75, HC.navy);
    hgrToolbox(27.1, 2.1, -3.3, 1.1, 0.5, 0.75, HC.navy);
    hgrToolbox(26.2, 1.05, -3.3, 1.4, 0.65, 0.75, HC.navy);
    hgrToolbox(19.4, 0, -2.9, 1.5, 0.85, 1.1, HC.navy);
    hgrToolbox(19.3, 0.88, -2.95, 1.4, 0.8, 1.0, HC.navy);
    hgrToolbox(21.0, 0, -2.9, 1.3, 0.75, 1.0, HC.navy);
    hgrToolbox(20.2, 0, -1.75, 1.4, 0.8, 1.0, HC.navy);
    hgrHf(18.6, -3.6, 21.7, -1.2, 0.9);
    hgrHf(18.6, -3.6, 20.1, -2.4, 1.7);
    hgrToolbox(16.4, 0, 12.9, 1.2, 0.5, 0.9, HC.navy);
    hgrBox(15.9, 0.55, 12.5, 16.9, 0.85, 13.3, 0xe01b2c);
    hgrHf(15.6, 12.3, 17.1, 13.5, 0.8);
    hgrCounter(20.4, 4.2, 25.0, 5.3);

    // 5. 街と空、ダウンライトの形
    hgrBuildElevator();
    hgrBuildRoof();
    elvBuildMoving();
    hgrBuildSec();
    hqBuild();
    galBuild();
    exdBuild();
    hgrBuildXmas();
    hgrBuildCity();
    hgrBuildSpotMeshes();
    const mk = (pos, col, idx, mat) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.setIndex(idx);
        g.computeBoundingSphere();
        const m = new THREE.Mesh(g, mat);
        m.userData.noMerge = true;
        m.matrixAutoUpdate = false;
        m.frustumCulled = false;
        lobbyGroup.add(m);
        return m;
    };

    // 視界の外を捨てられるように、本体は z で4つに分ける
    {
        const cuts = [-19, 14, 48, 71, 1e9],
            bins = cuts.map(() => ({ p: [], c: [], i: [], map: new Map() }));
        for (let t = 0; t < hgr.idx.length; t += 3) {
            const zc = hgr.pos[hgr.idx[t] * 3 + 2],
                b = bins[cuts.findIndex((c) => zc < c)];
            for (let k = 0; k < 3; k++) {
                const v = hgr.idx[t + k];
                let n = b.map.get(v);
                if (n === undefined) {
                    n = b.p.length / 3;
                    b.map.set(v, n);
                    b.p.push(hgr.pos[v * 3], hgr.pos[v * 3 + 1], hgr.pos[v * 3 + 2]);
                    b.c.push(hgr.col[v * 3], hgr.col[v * 3 + 1], hgr.col[v * 3 + 2]);
                }
                b.i.push(n);
            }
        }
        const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
        elv.mats.push(mat); // 消灯・警報で明るさを変える(窓の外の街は別)
        bins.forEach((b, k) => {
            if (!b.i.length) return;
            const mc = k ? mat : mat.clone();
            if (!k) skyOutdoor(mc, false);
            const m = mk(b.p, b.c, b.i, mc);
            m.frustumCulled = true;
            hgrRuns(m);
            if (k > 2) elv.hall.push(m);
        }); // z48より奥は、屋上にいる間は隠す
    }
    const gl = mk(
        hgr.gp,
        hgr.gc,
        hgr.gi,
        new THREE.MeshBasicMaterial({
            vertexColors: true,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
        })
    );
    gl.renderOrder = 3;
    gl.raycast = () => {};
    hgrRuns(gl);
    elv.mats.push(gl.material[0]);
    for (const m of sec.group.children) if (m.material && m.material.vertexColors) elv.mats.push(m.material);
    hgr.tris = hgr.idx.length / 3 + hgr.gi.length / 3;
    hgrFloorPaint();
    hgrBuildXmasLive();
    hgr.pos = hgr.col = hgr.idx = hgr.gp = hgr.gc = hgr.gi = null;

    lobbyHF.ready = true;
    lobbyBuildHangarPods();
    lobbyBuildRangeGate();
    lobbyBuildBreakRoom();
    lobbyBuildDuelTv();
    hgrHf(-26, -1, H.x0 - 0.3, 21, 0);
    hgrHf(H.x0 - 0.5, B.doorZ - 0.99, H.x0 + 0.25, B.doorZ + 0.99, 0); // 休憩所の中は当たり判定が別にある
}

// 有孔ボード: 灰色の枠+白い板+穴の点。武器は後で掛ける(lobbyBuildHangarArmoury)
function hgrPegboard(f, a, b) {
    f.box(a, 0.75, 0, b, 3.95, 0.1, 0xf3f4f8, { seg: 0.9 });
    for (const [u0, y0, u1, y1] of [
        [a - 0.15, 0.6, b + 0.15, 0.78],
        [a - 0.15, 3.92, b + 0.15, 4.1],
        [a - 0.15, 0.6, a + 0.03, 4.1],
        [b - 0.03, 0.6, b + 0.15, 4.1],
    ])
        f.box(u0, y0, 0, u1, y1, 0.24, HC.grey, { seg: 2 });
    f.box(a - 0.2, 0, 0, b + 0.2, 0.6, 0.45, HC.grey, { seg: 1.4 });
    f.box(a, 0.16, 0.45, b, 0.44, 0.47, HC.greyD, { skip: 'y-y+' });
    const p = f.xz(a - 0.2, 0),
        q = f.xz(b + 0.2, 0.5);
    hgrHf(p[0], p[1], q[0], q[1], 0.6);

    // 穴の点は繰り返し模様のテクスチャ1枚
    const t = lobbyCreateTextureFromCanvas(
        (c, w, h) => {
            c.clearRect(0, 0, w, h);
            c.fillStyle = 'rgba(120,128,150,0.75)';
            c.beginPath();
            c.arc(w / 2, h / 2, w * 0.17, 0, 7);
            c.fill();
        },
        32,
        32
    );
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set((b - a) / 0.14, 3.1 / 0.14);
    const m = new THREE.Mesh(
            new THREE.PlaneGeometry(b - a, 3.14),
            new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })
        ),
        c0 = f.xz((a + b) / 2, 0.112),
        c1 = f.xz((a + b) / 2, 1);
    m.position.set(c0[0], 2.35, c0[1]);
    m.rotation.y = Math.atan2(c1[0] - c0[0], c1[1] - c0[1]);
    m.raycast = () => {};
    lobbyGroup.add(m);
}

// 床の色: 広間の真ん中の濃い青+白いふち線、窓からの日なた
function hgrFloorPaint() {
    const P = [
        [-8.2, -6.6],
        [2.6, -6.6],
        [4.6, -4.6],
        [9.4, -4.6],
        [11.6, -2.4],
        [11.6, 1.2],
        [9.8, 3.0],
        [9.8, 6.4],
        [11.6, 8.2],
        [11.6, 14.2],
        [7.4, 18.2],
        [-5.6, 18.2],
        [-8.4, 15.4],
        [-8.4, 9.0],
        [-7.0, 7.4],
        [-7.0, 1.6],
        [-8.8, -0.4],
        [-8.8, -6.0],
    ];
    const flat = (pts, y, mat, order) => {
        const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], -p[1]))));
        g.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(g, mat);
        m.position.y = y;
        m.renderOrder = order;
        m.raycast = () => {};
        m.userData.noMerge = true;
        lobbyGroup.add(m);
        return m;
    };
    const shade = new THREE.MeshBasicMaterial({ color: 0x3a4668, transparent: true, opacity: 0.6, depthWrite: false });
    flat(P, 0.008, shade, 1);
    const pos = [],
        idx = [];
    const n = P.length,
        w = 0.07;
    for (let i = 0; i < n; i++) {
        const a = P[i],
            b = P[(i + 1) % n],
            dx = b[0] - a[0],
            dz = b[1] - a[1],
            L = Math.hypot(dx, dz),
            ux = (dx / L) * w,
            uz = (dz / L) * w,
            k = pos.length / 3;
        pos.push(
            a[0] - ux - uz,
            0,
            a[1] - uz + ux,
            b[0] + ux - uz,
            0,
            b[1] + uz + ux,
            b[0] + ux + uz,
            0,
            b[1] + uz - ux,
            a[0] - ux + uz,
            0,
            a[1] - uz - ux
        );
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const ln = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    ln.position.y = 0.016;
    ln.userData.noMerge = true;
    ln.raycast = () => {};
    lobbyGroup.add(ln);
    const circ = new THREE.Mesh(
        new THREE.RingGeometry(4.3, 4.36, 64),
        new THREE.MeshBasicMaterial({ color: 0x24345f, transparent: true, opacity: 0.7, depthWrite: false })
    );
    circ.rotation.x = -Math.PI / 2;
    circ.position.set(1.4, 0.012, 3);
    circ.renderOrder = 2;
    circ.userData.noMerge = true;
    lobbyGroup.add(circ);
    const sun1 = new THREE.MeshBasicMaterial({
        color: 0xcfe0ff,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    });
    flat(
        [
            [-9.6, -11.6],
            [4.4, -11.6],
            [7.6, -4.2],
            [-6.4, -4.2],
        ],
        0.02,
        sun1,
        2
    );
    const sun2 = sun1.clone();
    sun2.opacity = 0.32; // 武器庫の格子窓の日なた(格子の影つき)
    SKY.beam = [sun1, sun2];
    for (const m of SKY.beam) m.userData.o0 = m.opacity; // 夜は日なたを消す
    for (let i = 0; i < 6; i++)
        for (let j = 0; j < 4; j++) {
            const x = 19.8 + i * 0.52 + j * 0.24,
                z = 0.2 + j * 0.62;
            flat(
                [
                    [x, z],
                    [x + 0.42, z],
                    [x + 0.6, z + 0.46],
                    [x + 0.18, z + 0.46],
                ],
                0.02,
                sun2,
                2
            );
        }
}
