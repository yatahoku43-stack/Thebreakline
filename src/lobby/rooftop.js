const CIG_ROOF_ASH = [
    [18.75, 7.55],
    [25.75, 0.95],
    [22.05, 0.95],
    [29.15, 8.6],
];
for (const [x, z] of CIG_ROOF_ASH) CIG_ASH.push({ x, z, y: ELV.y[2] + 0.83 });
// 屋上の形の中で呼ぶ: 立てる灰皿4つ
function cigRoofAsh() {
    const Y = ELV.y[2];
    for (const [x, z] of CIG_ROOF_ASH) {
        hgrCyl(x, Y, z, 0.17, 0.17, 0.03, HC.steelD, 16);
        hgrCyl(x, Y + 0.03, z, 0.125, 0.125, 0.74, 0x8a91a1, 16);
        hgrCyl(x, Y + 0.6, z, 0.128, 0.128, 0.05, HC.orange, 16);
        hgrCyl(x, Y + 0.77, z, 0.155, 0.155, 0.06, HC.steelD, 16);
        hgrCyl(x, Y + 0.83, z, 0.13, 0.13, 0.006, 0x3d3f44, 16);
        for (let i = 0; i < 4; i++) {
            const a = i * 1.7 + x;
            hgrBeam(
                [x + Math.cos(a) * 0.07, Y + 0.84, z + Math.sin(a) * 0.07],
                [x + Math.cos(a) * 0.09, Y + 0.875, z + Math.sin(a) * 0.09],
                0.012,
                0.012,
                i % 2 ? 0xf2efe6 : 0xd9a566
            );
        }
        hgrHf(x - 0.17, z - 0.17, x + 0.17, z + 0.17, null);
    }
}

// 乗り口の左の壁の案内板
function cigRoofSign(roof) {
    const t = hqTex(384, 448, (k, W, H) => {
        k.fillStyle = '#f4f7fb';
        k.fillRect(0, 0, W, H);
        k.fillStyle = '#1f6fd0';
        k.fillRect(0, 0, W, 250);
        k.fillStyle = '#ffffff';
        k.fillRect(70, 158, 176, 32);
        k.fillStyle = '#ffb25a';
        k.fillRect(252, 158, 46, 32);
        k.strokeStyle = '#ffffff';
        k.lineWidth = 11;
        k.lineCap = 'round';
        for (const x of [268, 296]) {
            k.beginPath();
            k.moveTo(x, 138);
            k.bezierCurveTo(x - 26, 112, x + 24, 88, x - 2, 58);
            k.stroke();
        }
        k.textAlign = 'center';
        k.fillStyle = '#14202e';
        k.font = 'bold 46px sans-serif';
        k.fillText('喫煙できます', W / 2, 318);
        k.font = 'bold 25px sans-serif';
        k.fillStyle = '#c0272d';
        k.fillText('20歳未満の方の喫煙は', W / 2, 376);
        k.fillText('法律で禁止されています', W / 2, 412);
    });
    const m = hqAdd(roof, new THREE.PlaneGeometry(0.6, 0.7), hqMat({ map: t }), ELV.x1 + 0.012, ELV.y[2] + 1.62, 8.74);
    m.rotation.y = Math.PI / 2;
}

// たばこの箱を捨てる所(箱ごと)と、屋上の AZAHi の自販機
const CIG_BOXBIN = [
    { x: -17.18, z: 10.5, y: 0 },
    { x: 18.2, z: 7.55, y: 10 },
    { x: 25.1, z: 0.95, y: 10 },
]; // 喫煙所と、屋上の灰皿のとなり2か所(屋上の高さは ELV.y[2])
function cigNearBoxBin() {
    const p = player.position;
    let b = null,
        bd = 1.25;
    for (const a of CIG_BOXBIN) {
        if (Math.abs(p.y - a.y) > 1.2) continue;
        const d = Math.hypot(a.x - p.x, a.z - p.z);
        if (d < bd) {
            bd = d;
            b = a;
        }
    }
    return b;
}

function cigTossPack() {
    const S = cigSt,
        a = cigNearBoxBin();
    if (!a || !S.brand || S.phase !== 'none') return false;
    const m = S.packMesh,
        n = S.left;
    S.packMesh = null;
    S.offer = false;
    cigSetPack(null);
    if (m) {
        m.visible = true;
        if (state.thirdPerson) m.position.set(player.position.x, player.position.y + 1.1, player.position.z);
        S.packFly = { m, t: 0, from: m.position.clone(), to: new THREE.Vector3(a.x, a.y + 0.9, a.z) };
    }
    cigToast(n > 0 ? '箱ごと捨てました(残っていた' + n + '本も一緒に)' : '空き箱を捨てました');
    return true;
}

function cigPackFlyTick(dt) {
    const f = cigSt.packFly;
    if (!f) return;
    f.t += dt / 0.45;
    const t = Math.min(1, f.t);
    f.m.position.lerpVectors(f.from, f.to, t);
    f.m.position.y += Math.sin(t * Math.PI) * 0.35;
    f.m.rotateX(dt * 9);
    if (f.t >= 1 || gameMode !== 'lobby') {
        lobbyGroup.remove(f.m);
        cigSt.packFly = null;
        if (gameMode === 'lobby') lobbyDrinkSfx('trash');
    }
}

function cigBoxBinMesh(par, a, ry, basic) {
    const parts = [
        [binBox(0.34, 0.8, 0.3, 0, 0.42, 0), 0x3a404b],
        [binBox(0.36, 0.04, 0.32, 0, 0.02, 0), 0x1d2027],
        [binBox(0.37, 0.05, 0.33, 0, 0.845, 0), 0xe0601c],
        [binBox(0.2, 0.006, 0.09, 0, 0.873, 0), 0x0c0d10],
        [binBox(0.345, 0.03, 0.305, 0, 0.22, 0), 0xe0601c],
    ];
    const mt = basic
        ? new THREE.MeshBasicMaterial({ vertexColors: true })
        : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 });
    if (basic) skyOutdoor(mt, true);
    const g = new THREE.Group();
    g.position.set(a.x, a.y, a.z);
    g.rotation.y = ry;
    par.add(g);
    hqAdd(g, binMerge(parts, basic), mt, 0, 0, 0);
    const t = hqTex(256, 256, (k) => {
        k.fillStyle = '#f4f7fb';
        k.fillRect(0, 0, 256, 256);
        k.strokeStyle = '#1f2836';
        k.lineWidth = 7;
        k.strokeRect(92, 60, 72, 84);
        k.fillStyle = '#e0601c';
        k.fillRect(92, 60, 72, 26);
        k.fillStyle = '#ffffff';
        k.strokeStyle = '#1f2836';
        k.lineWidth = 4;
        for (const x of [104, 122, 140]) {
            k.fillRect(x, 32, 13, 28);
            k.strokeRect(x, 32, 13, 28);
        }
        k.fillStyle = '#14202e';
        k.textAlign = 'center';
        k.font = 'bold 35px sans-serif';
        k.fillText('たばこの箱', 128, 190, 236);
        k.font = 'bold 24px sans-serif';
        k.fillText('箱ごとどうぞ', 128, 226, 236);
    });
    hqAdd(
        g,
        new THREE.PlaneGeometry(0.27, 0.27),
        hqMat({ map: t, color: basic ? 0xffffff : 0xd0d0d0 }),
        0,
        0.53,
        0.1535
    );
    return g;
}
const RVD = {
    dx: 34.43,
    dz: 3.15,
    x: 16.34,
    z: 4.6,
    bins: [
        [3.45, 'can', 'カン', 0x9aa0a8],
        [2.98, 'bottle', 'ビン', 0x2f9a58],
        [2.51, 'plastic', 'プラ', 0xe9c32a],
    ],
}; // 休憩所からのずれと、機械の正面

function roofVendHf() {
    hgrHf(15.5, 4.0, 16.5, 5.25, null);
    hgrHf(15.5, 2.25, 16.25, 3.75, null);
    for (const a of CIG_BOXBIN) if (a.y) hgrHf(a.x - 0.17, a.z - 0.17, a.x + 0.17, a.z + 0.17, null);
}

// 休憩所の自販機の部品を写して、屋上用に2つの形(外側・光る中身)へまとめる。絵の付いた板だけは別
function roofVendBuild(src) {
    const roof = elv.roof;
    if (!roof) return;
    const Y = ELV.y[2],
        out = [],
        lit = [],
        g = new THREE.Group(),
        v = new THREE.Vector3();
    g.position.set(RVD.dx, Y, RVD.dz);
    roof.add(g);
    RVD.g = g;
    for (const o of src) {
        if (!o.isMesh || !o.material) continue;
        o.updateMatrix();
        if (o.material.map || o.material.transparent) {
            const m =
                    o.material.transparent && !o.material.map
                        ? new THREE.MeshBasicMaterial({
                              color: 0xcfe6ff,
                              transparent: true,
                              opacity: 0.1,
                              depthWrite: false,
                          })
                        : new THREE.MeshBasicMaterial({
                              map: o.material.map,
                              transparent: o.material.transparent,
                              alphaTest: o.material.alphaTest,
                              color: 0xe8e8e8,
                          }),
                c = hqAdd(g, o.geometry, m, 0, 0, 0);
            c.position.copy(o.position);
            c.quaternion.copy(o.quaternion);
            continue;
        }
        const q = o.geometry.clone().applyMatrix4(o.matrix);
        q.computeBoundingBox();
        q.boundingBox.getCenter(v);
        const inside = v.y > 0.88 && v.y < 1.75 && v.x > -18.45 && v.x < -18.093 && v.z > 1.1 && v.z < 1.95; // 陳列の中
        (inside || o.material.isMeshBasicMaterial ? lit : out).push([q, o.material.color.getHex()]);
    }
    const mo = new THREE.MeshBasicMaterial({ vertexColors: true });
    skyOutdoor(mo, true);
    g.userData.mo = mo;
    hqAdd(g, binMerge(out, true), mo, 0, 0, 0);
    hqAdd(g, binMerge(lit, true), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), 0, 0, 0);
    for (const [z, kind, name, c] of RVD.bins) {
        const mt = new THREE.MeshBasicMaterial({ vertexColors: true });
        skyOutdoor(mt, true);
        hqAdd(
            roof,
            binMerge(
                [
                    [binBox(0.38, 0.78, 0.4, 0, 0.4, 0), c],
                    [binBox(0.41, 0.05, 0.43, 0, 0.815, 0), 0x4a505a],
                    [binBox(0.08, 0.006, 0.26, 0.05, 0.842, 0), 0x0c0d10],
                ],
                true
            ),
            mt,
            15.86,
            Y,
            z
        );
        hqLabel(roof, name, 0.26, 0.13, '#ffffff', '#1c2230', 16.053, Y + 0.52, z, Math.PI / 2);
        lobbyBins.push({ x: 15.9, z, kind, y: Y });
    }
    for (const a of CIG_BOXBIN) if (a.y) cigBoxBinMesh(roof, a, a.z > 5 ? Math.PI : 0, true);
}

function roofVendNear(p) {
    return (
        !!elv.roof &&
        Math.abs(p.y - ELV.y[2]) < 0.8 &&
        p.x > RVD.x - 0.2 &&
        Math.hypot(p.x - RVD.x - 0.5, p.z - RVD.z) < LOBBY_VEND_RANGE
    );
}

// 屋上: 焚き火を囲む椅子・板張りの床・電飾・ツリー・雪だるま。上がる時だけ描く
function hgrBuildRoof() {
    const E = ELV,
        Y = E.y[2],
        F = lobbyHF,
        down = F.data,
        H = HGR,
        X0 = 15.2,
        X1 = 30,
        Z0 = -4,
        Z1 = 14;
    F.up = F.data = new Uint8Array(F.w * F.h).fill(254);
    hgrHf(15.75, Z0 + 0.35, X1 - 0.35, Z1 - 0.2, Y);
    let sd = 77;
    const R = () => {
        sd = (sd * 16807) % 2147483647;
        return sd / 2147483647;
    };
    const roof = hgrCapture(
        () => {
            hgrBox(X0, Y - 0.4, Z0, X1, Y, E.z0, 0xcdd6e8, { seg: 3 });
            hgrBox(X0, Y - 0.4, E.z1, X1, Y, Z1, 0xcdd6e8, { seg: 3 });
            hgrBox(18.2, Y - 0.4, E.z0, X1, Y, E.z1, 0xcdd6e8, { seg: 3 });
            hgrBox(19.6, Y, -1.3, 28.2, Y + 0.012, 7.77, 0x6b4527, { skip: 'y-' });
            for (let i = 0; i < 26; i++)
                hgrBox(
                    19.6,
                    Y,
                    -1.3 + i * 0.35,
                    28.2,
                    Y + 0.03,
                    -1.3 + i * 0.35 + 0.32,
                    [0xb57a45, 0xa86f3d, 0xbf854f][(R() * 3) | 0],
                    { skip: 'y-' }
                ); // 板張り
            // 塔屋(乗り口)
            elvFront(Y, Y + 3.3, 0xeef2fb);
            hgrBox(E.x0, Y, E.z0, 18.0, Y + 3.3, E.z0 + 0.1, 0xe3e9f6);
            hgrBox(E.x0, Y, E.z1 - 0.1, 18.0, Y + 3.3, E.z1, 0xe3e9f6);
            hgrBox(E.x0 - 0.1, Y + 3.3, E.z0 - 0.2, E.x1 + 0.7, Y + 3.5, E.z1 + 0.2, HC.steel);
            hgrBox(18.25, Y, 9.0, 19.5, Y + 0.02, 11.0, 0x59627a);
            // 西: 広間の外壁 / 北: 高い壁と花壇
            hgrBox(X0, Y - 0.4, -12.1, X0 + 0.22, 14.7, 22, 0xe4eaf7, { seg: 4 });
            hgrBox(X0 - 0.3, 14.5, -12.15, X0 + 0.36, 14.9, 22, HC.steel);
            for (const z of [-3.6, 1.2, 6.0, 13.4]) hgrBox(X0 + 0.22, Y, z - 0.12, X0 + 0.34, 14.5, z + 0.12, HC.steel);
            hgrBox(X0, Y, Z1 - 0.2, HQ.rx0, Y + 3.0, Z1, 0xe8edf8, { seg: 3 });
            hgrBox(HQ.rx1, Y, Z1 - 0.2, X1, Y + 3.0, Z1, 0xe8edf8, { seg: 3 });
            hgrBox(HQ.rx0, Y + 2.35, Z1 - 0.2, HQ.rx1, Y + 3.0, Z1, 0xe8edf8, { seg: 3 });
            hgrBox(X0, Y + 3.0, Z1 - 0.3, X1 + 0.1, Y + 3.15, Z1 + 0.05, HC.steel);
            for (const [x, w] of [
                [21.2, 3.4],
                [25.2, 3.0],
            ]) {
                hgrBox(x - w / 2, Y, 12.9, x + w / 2, Y + 0.6, 13.7, HC.orange);
                hgrBox(x - w / 2 - 0.05, Y + 0.6, 12.85, x + w / 2 + 0.05, Y + 0.68, 13.75, HC.grey);
                for (let k = 0; k < 3; k++) hgrBush(x + (k - 1) * w * 0.3, Y + 0.85, 13.3, 0.55, R);
                hgrHf(x - w / 2, 12.9, x + w / 2, 13.7, null);
            }
            // 東と南: 腰の低い立ち上がりと手すり
            const fE = hgrFrame('x-', X1),
                fS = hgrFrame('z+', Z0);
            fE.box(Z0, Y, 0, Z1, Y + 0.28, 0.3, 0xdde5f5);
            fS.box(X0, Y, 0, X1, Y + 0.28, 0.3, 0xdde5f5);
            hgrRail(fE, Z0 + 0.15, Z1 - 0.2, Y + 0.1, 0.15, HC.steelD);
            hgrRail(fS, X0 + 0.1, X1 - 0.15, Y + 0.1, 0.15, HC.steelD);
            // 焚き火台
            const fx = 23.9,
                fz = 3.1;
            hgrCyl(fx, Y, fz, 0.78, 0.86, 0.42, 0x5f6675, 18);
            hgrCyl(fx, Y + 0.42, fz, 0.92, 0.92, 0.07, 0x8a91a1, 18);
            hgrCyl(fx, Y + 0.49, fz, 0.68, 0.68, 0.01, 0x2a1a16, 18);
            for (let i = 0; i < 5; i++) {
                const a = i * 1.257;
                hgrBeam(
                    [fx + Math.cos(a) * 0.5, Y + 0.54, fz + Math.sin(a) * 0.5],
                    [fx - Math.cos(a) * 0.12, Y + 0.86, fz - Math.sin(a) * 0.12],
                    0.13,
                    0.13,
                    0x6b3f22
                );
            }
            hgrHalo(fx, Y + 0.06, fz, 3.4, 3.4, 0.2);
            hgrHf(fx - 0.9, fz - 0.9, fx + 0.9, fz + 0.9, Y + 1);
            for (const a of [-0.25, 0.65, 1.57, 2.49, 3.39]) {
                const x = fx + Math.cos(a) * 2.5,
                    z = fz + Math.sin(a) * 2.5;
                hgrChair(x, z, Math.atan2(fx - x, fz - z), Y);
            }
            cigRoofAsh();
            roofVendHf();
            // 東の端の木の机(上にミニテレビ。lobbyTvMini)
            {
                const M = LOBBY_TV_MINI,
                    x = M.x,
                    z = M.z,
                    t = Y + M.desk,
                    D = 0.36,
                    L = 0.82,
                    W1 = 0x9a6236,
                    W2 = 0x7a4a28;
                for (let i = 0; i < 4; i++)
                    hgrBox(
                        x - D + i * 0.18 + 0.004,
                        t - 0.045,
                        z - L,
                        x - D + (i + 1) * 0.18 - 0.004,
                        t,
                        z + L,
                        i & 1 ? W1 : 0xa66b3d
                    );
                hgrBox(x - D + 0.05, t - 0.13, z - L + 0.05, x + D - 0.05, t - 0.045, z + L - 0.05, W2);
                for (const a of [-1, 1])
                    for (const b of [-1, 1])
                        hgrBox(
                            x + a * (D - 0.09) - 0.035,
                            Y,
                            z + b * (L - 0.1) - 0.035,
                            x + a * (D - 0.09) + 0.035,
                            t - 0.045,
                            z + b * (L - 0.1) + 0.035,
                            W2
                        );
                hgrBox(x - 0.03, Y + 0.16, z - L + 0.1, x + 0.03, Y + 0.22, z + L - 0.1, W2);
                hgrHalo(x, Y + 0.02, z, 0.9, 1.2, 0.05);
                hgrHf(x - D, z - L, x + D, z + L, null);
            }
            // 電飾の柱
            const P = [
                [20, -0.9],
                [27.8, -0.9],
                [27.8, 7.4],
                [20, 7.4],
            ];
            for (const [x, z] of P) {
                hgrBox(x - 0.07, Y, z - 0.07, x + 0.07, Y + 3.4, z + 0.07, HC.steelD);
                hgrHf(x - 0.125, z - 0.125, x + 0.125, z + 0.125, null);
            }
            for (let i = 0; i < 4; i++) {
                const p = P[i],
                    q = P[(i + 1) % 4];
                hgrBeam([p[0], Y + 3.4, p[1]], [q[0], Y + 3.4, q[1]], 0.09, 0.09, HC.steelD);
            }
            if (NL_XMAS) {
                hgrCord([20, Y + 3.35, -0.9], [27.8, Y + 3.35, 7.4], 0.6, 0.45);
                hgrCord([27.8, Y + 3.35, -0.9], [20, Y + 3.35, 7.4], 0.6, 0.45);
                hgrTree(28.1, Y, 9.9, 4.9, 1.45);
                for (let i = 0; i < 4; i++)
                    hgrGarland([19 + i * 2.7, Y + 2.8, 13.6], [21.7 + i * 2.7, Y + 2.8, 13.6], 0.4, 0.13, 0.45);
                hgrWreath(hgrFrame('x+', E.x1), E.cz, Y + 3.02 + 0.12, 0.42, 0.3);
                hgrBox(X0, Y + 0.28, Z0, X1, Y + 0.36, Z0 + 0.26, 0xffffff);
                hgrBox(X1 - 0.26, Y + 0.28, Z0, X1, Y + 0.36, Z1, 0xffffff);
                hgrBox(E.x0 - 0.05, Y + 3.5, E.z0 - 0.15, E.x1 + 0.65, Y + 3.62, E.z1 + 0.15, 0xffffff);
                hgrBox(X0, Y + 3.15, Z1 - 0.28, X1, Y + 3.24, Z1, 0xffffff);
                for (const [x, z, r] of [
                    [17.0, 0.6, 1.3],
                    [29.0, 6.0, 0.9],
                    [17.3, 6.6, 1.0],
                    [22.6, 10.6, 1.4],
                    [28.6, -2.6, 1.0],
                ])
                    for (let i = 0; i < 14; i++) {
                        const p = (j, q) => {
                            const a = (j / 14) * 6.2832;
                            const k = q * (0.85 + 0.15 * Math.sin((j % 14) * 2.4));
                            return [x + Math.cos(a) * k, Y + (q === r ? 0.012 : 0.09), z + Math.sin(a) * k];
                        };
                        hgrQuad(p(i, r), p(i + 1, r), p(i + 1, r * 0.7), p(i, r * 0.7), 0xe6eefc, 0, true);
                        hgrQuad([x, Y + 0.1, z], [x, Y + 0.1, z], p(i, r * 0.7), p(i + 1, r * 0.7), 0xf6faff, 0, true);
                    }
                elvSnowman(17.4, Y, -1.9);
            }
            for (const h of SEC_HORNS) if (h[6] === 2) hgrHorn(h[0], h[1], h[2], h[3], h[4], h[5]);
            // 南の街までの地面
            hgrQuad([X0, -30, 90], [260, -30, 90], [260, -30, -25], [X0, -30, -25], 0xa9c4ea, 60);
        },
        { unlit: true }
    );

    // 東の街並み: 正面(+z)向きに組んで、西を向くように回す
    const east = hgrCapture(
        () => {
            for (const [x, z, w, b, f] of [
                [-26, -50, 13, -9, 6],
                [-9, -44, 11, -13, 5],
                [7, -52, 15, -8, 5],
                [24, -46, 12, -12, 6],
                [40, -56, 14, -8, 6],
                [-40, -78, 18, -6, 7],
                [-14, -84, 20, -7, 6],
                [14, -88, 19, -5, 7],
                [38, -90, 20, -6, 6],
                [60, -76, 18, -8, 7],
            ])
                hgrTerrace(x, z, w, 9, b, f, R, { k: (x + 80) % 3, dir: x > 0 ? 1 : -1 });
        },
        { unlit: true }
    );
    east.rotation.y = -Math.PI / 2;
    elv.east = east;
    roof.add(east);
    F.data = down;

    // 炎と、屋上に降る雪
    const fl = new THREE.Group();
    for (let i = 0; i < 5; i++) {
        const m = new THREE.Mesh(
            new THREE.ConeGeometry([0.3, 0.22, 0.2, 0.17, 0.13][i], [0.95, 0.75, 0.65, 0.6, 0.7][i], 7, 1, true),
            new THREE.MeshBasicMaterial({
                color: [0xff5a14, 0xff8a1e, 0xff7a18, 0xffb52e, 0xfff0a0][i],
                transparent: true,
                opacity: 0.88,
                depthWrite: false,
                side: THREE.DoubleSide,
                toneMapped: false,
            })
        );
        const a = i * 2.1,
            q = i && i < 4 ? 0.22 : 0;
        m.position.set(Math.cos(a) * q, 0.4, Math.sin(a) * q);
        m.userData.noMerge = true;
        m.userData.s = i;
        fl.add(m);
    }
    fl.position.set(23.9, Y + 0.5, 3.1);
    roof.add(fl);
    elv.fire = fl;
    if (NL_XMAS) {
        const N = 260,
            p = new Float32Array(N * 3);
        for (let i = 0; i < N; i++) {
            p[i * 3] = 18.4 + Math.random() * 24;
            p[i * 3 + 1] = Y + Math.random() * 9;
            p[i * 3 + 2] = -16 + Math.random() * 29;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(p, 3));
        elv.snow = new THREE.Points(
            g,
            new THREE.PointsMaterial({
                color: 0xffffff,
                size: 0.1,
                transparent: true,
                opacity: 0.95,
                depthWrite: false,
                fog: false,
            })
        );
        elv.snow.frustumCulled = false;
        elv.snow.userData.noMerge = true;
        roof.add(elv.snow);
    }
    east.traverse((m) => {
        if (m.material && !m.material.transparent) skyOutdoor(m.material, false);
    });
    roof.traverse((m) => {
        if (m.isMesh && m.parent === roof && m.material.vertexColors && !m.material.transparent)
            skyOutdoor(m.material, true);
    });
    cigRoofSign(roof);
    roof.traverse((m) => {
        m.raycast = () => {};
    });
    roof.visible = false;
    lobbyGroup.add(roof);
    elv.roof = roof;
}

function elvSnowman(x, y, z) {
    const ball = (cy, r) => {
        for (let j = 0; j < 7; j++)
            for (let i = 0; i < 12; i++) {
                const p = (a, b) => {
                    const u = (a / 12) * 6.2832,
                        v = (b / 7) * Math.PI;
                    return [x + Math.sin(v) * Math.cos(u) * r, cy - Math.cos(v) * r, z + Math.sin(v) * Math.sin(u) * r];
                };
                hgrQuad(
                    p(i, j),
                    p(i + 1, j),
                    p(i + 1, j + 1),
                    p(i, j + 1),
                    j < 2 ? 0xc3d2ee : j < 4 ? 0xe4ecfb : 0xffffff,
                    0,
                    true
                );
            }
    };
    ball(y + 0.42, 0.5);
    ball(y + 1.12, 0.36);
    const d = [0.8, 0.6],
        at = (s, h, f) => [x + d[0] * f + d[1] * s, y + h, z + d[1] * f - d[0] * s];
    const dot = (s, h, f, r, c) => {
        const p = at(s, h, f);
        hgrBox(p[0] - r, p[1] - r, p[2] - r, p[0] + r, p[1] + r, p[2] + r, c);
    };
    dot(-0.13, 1.2, 0.32, 0.035, 0x1c2230);
    dot(0.13, 1.2, 0.32, 0.035, 0x1c2230);
    for (const h of [0.4, 0.6]) dot(0, h, 0.47, 0.035, 0x1c2230);
    hgrBeam(at(0, 1.1, 0.33), at(0, 1.07, 0.62), 0.07, 0.07, 0xe0701c);
    hgrCyl(x, y + 0.79, z, 0.31, 0.31, 0.1, 0xd02334, 12);
    hgrBeam(at(0.12, 0.84, 0.3), at(0.2, 0.42, 0.5), 0.1, 0.05, 0xd02334);
    hgrCyl(x, y + 1.4, z, 0.36, 0.36, 0.04, 0x242a3a, 12);
    hgrCyl(x, y + 1.43, z, 0.23, 0.22, 0.28, 0x242a3a, 12);
    hgrCyl(x, y + 1.44, z, 0.235, 0.235, 0.07, 0xd02334, 12);
    for (const s of [-1, 1]) hgrBeam(at(s * 0.4, 0.7, 0), at(s * 0.85, 1.05, 0.1), 0.04, 0.04, 0x6a4326);
    hgrHf(x - 0.5, z - 0.5, x + 0.5, z + 0.5, null);
}
