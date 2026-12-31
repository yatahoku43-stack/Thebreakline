// ===== 新ロビー パターン2「格納庫」(?newlobby=2) =====
// 明るい白壁+青い鉄骨の3部屋: 広間(街が見える大窓)・吹き抜けのポッド通路・武器庫。形は全部ここで組む(外部データなし)。
// 座標はF座標そのまま。広間の床が y=0、ポッド通路は階段で1.2m下がる。休憩所は広間の西の壁(x=-11.6)の奥に旧座標のまま埋め込み。
// 光は頂点色に焼き込み(MeshBasic)。灯りの下が明るく、天井ぎわと床ぎわが暗くなる。描画は 本体1+光の筋1+床の色1+空1 だけ
const HGR = {
    x0: -11.6,
    x1: 15,
    z0: -12,
    z1: 22,
    h: 14,
    podX: 10,
    podZ0: 22.4,
    podZ1: 94,
    podY: -1.2,
    bay0: 25.2,
    bay: 11.2,
    bays: 6,
    arX0: 15.4,
    arX1: 30,
    arZ0: -4,
    arZ1: 14,
    arH: 4.8,
};
const hgr = { spots: [], pos: [], nor: [], col: [], idx: [], gp: [], gc: [], gi: [], floorY: 0, unlit: false };
const HC = {
    wall: 0xf4f1f3,
    wallLo: 0xc0bcc8,
    steel: 0x5672a4,
    steelD: 0x344f80,
    grey: 0xaeabb9,
    greyD: 0x807f90,
    floor: 0xa9abbc,
    deck: 0x9a9cb0,
    carpet: 0x3d5891,
    mat: 0x89a2d3,
    navy: 0x17406f,
    navyD: 0x0f2c50,
    orange: 0xe0601c,
    orangeD: 0x8c3f1c,
    red: 0xb81f30,
    white: 0xffffff,
    brown: 0xa5622f,
    slat: 0x8c9a9c,
    black: 0x1c2230,
};
function hgrRgb(h) {
    return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
}
// 1点の明るさ: 面の向きの明るさ + 上の灯り + 床ぎわの暗がり
function hgrShade(x, y, z, nx, ny, nz, c, out) {
    if (hgr.ark) {
        arkShade(x, y, z, nx, ny, nz, c, out);
        return;
    }
    let amb = ny > 0.5 ? 0.64 : ny < -0.5 ? 0.5 : 0.57 + 0.05 * Math.abs(nx) + 0.03 * nx - 0.02 * nz;
    let lit = 0;
    if (!hgr.unlit) {
        for (const s of hgr.spots) {
            const dx = s[0] - x,
                dz = s[2] - z,
                hh = dx * dx + dz * dz;
            if (hh > s[4]) continue;
            const dy = s[1] - y;
            if (dy < 0.02) continue;
            const len = Math.sqrt(hh + dy * dy),
                ca = dy / len;
            let k = (ca - 0.3) / 0.65;
            if (k <= 0) continue;
            if (k > 1) k = 1;
            const nl = Math.max(0.3, (nx * dx + ny * dy + nz * dz) / len);
            lit += (s[3] * k * k * nl) / (1 + len * len * 0.05);
        }
        if (Math.abs(ny) < 0.5) amb *= 1 - 0.2 * Math.exp(-Math.max(0, y - hgr.floorY) / 0.5);
    } else amb += 0.4;
    if (hgr.unlit) {
        out.push(Math.min(1, c[0] * amb), Math.min(1, c[1] * amb * 1.03), Math.min(1, c[2] * amb * 1.03));
        return;
    } // 外の街は紫がからない素の色
    const t = Math.min(1, lit),
        b = amb + t * 0.52;
    out.push(
        Math.min(1, c[0] * b * (0.95 + 0.09 * t)),
        Math.min(1, c[1] * b * (0.94 + 0.08 * t)),
        Math.min(1, c[2] * b * (1.06 - 0.05 * t))
    );
}
// 四角い面(a→b→c→dの順)。segごとに分割して灯りのムラを出す
function hgrQuad(a, b, c, d, color, seg, glow) {
    if (hgr.xf) {
        a = hgr.xf(a);
        b = hgr.xf(b);
        c = hgr.xf(c);
        d = hgr.xf(d);
    }
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const nl = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / nl, n[1] / nl, n[2] / nl];
    const lu = Math.hypot(...u),
        lv = Math.hypot(...v);
    const nu = seg ? Math.max(1, Math.round(lu / seg)) : 1,
        nv = seg ? Math.max(1, Math.round(lv / seg)) : 1;
    const rgb = hgrRgb(color),
        base = hgr.pos.length / 3;
    for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
            const s = i / nu,
                t = j / nv;
            const p = [0, 1, 2].map(
                (k) => a[k] * (1 - s) * (1 - t) + b[k] * s * (1 - t) + c[k] * s * t + d[k] * (1 - s) * t
            );
            hgr.pos.push(p[0], p[1], p[2]);
            if (glow) hgr.col.push(rgb[0], rgb[1], rgb[2]);
            else hgrShade(p[0], p[1], p[2], n[0], n[1], n[2], rgb, hgr.col);
        }
    for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
            const q = base + j * (nu + 1) + i;
            hgr.idx.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1);
        }
}
// 直方体。skip: 描かない面('x-','x+','y-','y+','z-','z+'をつなげた文字)
function hgrBox(x0, y0, z0, x1, y1, z1, color, o) {
    if (x0 > x1) {
        const t = x0;
        x0 = x1;
        x1 = t;
    }
    if (y0 > y1) {
        const t = y0;
        y0 = y1;
        y1 = t;
    }
    if (z0 > z1) {
        const t = z0;
        z0 = z1;
        z1 = t;
    }
    const s = (o && o.seg) || 0,
        g = !!(o && o.glow),
        k = (o && o.skip) || '';
    if (k.indexOf('x+') < 0) hgrQuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color, s, g);
    if (k.indexOf('x-') < 0) hgrQuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color, s, g);
    if (k.indexOf('y+') < 0) hgrQuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], color, s, g);
    if (k.indexOf('y-') < 0) hgrQuad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color, s, g);
    if (k.indexOf('z+') < 0) hgrQuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color, s, g);
    if (k.indexOf('z-') < 0) hgrQuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color, s, g);
}
// 斜めの角材: p→q、幅w・厚みh
function hgrBeam(p, q, w, h, color, glow) {
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const L = d.length();
    if (L < 0.001) return;
    d.multiplyScalar(1 / L);
    const up = Math.abs(d.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const s = new THREE.Vector3().crossVectors(d, up).normalize(),
        t = new THREE.Vector3().crossVectors(s, d);
    const P = (e, a, b) => [
        e[0] + (s.x * a * w) / 2 + (t.x * b * h) / 2,
        e[1] + (s.y * a * w) / 2 + (t.y * b * h) / 2,
        e[2] + (s.z * a * w) / 2 + (t.z * b * h) / 2,
    ];
    const c = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
    ];
    for (let i = 0; i < 4; i++) {
        const m = c[i],
            n = c[(i + 1) % 4];
        hgrQuad(P(p, m[0], m[1]), P(q, m[0], m[1]), P(q, n[0], n[1]), P(p, n[0], n[1]), color, 0, glow);
    }
    hgrQuad(P(p, -1, -1), P(p, 1, -1), P(p, 1, 1), P(p, -1, 1), color, 0, glow);
    hgrQuad(P(q, 1, -1), P(q, -1, -1), P(q, -1, 1), P(q, 1, 1), color, 0, glow);
}
function hgrCyl(x, y0, z, r0, r1, h, color, seg, glow) {
    const n = seg || 14;
    for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2,
            b = ((i + 1) / n) * Math.PI * 2,
            ca = Math.cos(a),
            sa = Math.sin(a),
            cb = Math.cos(b),
            sb = Math.sin(b);
        hgrQuad(
            [x + cb * r0, y0, z + sb * r0],
            [x + ca * r0, y0, z + sa * r0],
            [x + ca * r1, y0 + h, z + sa * r1],
            [x + cb * r1, y0 + h, z + sb * r1],
            color,
            0,
            glow
        );
        hgrQuad(
            [x, y0 + h, z],
            [x, y0 + h, z],
            [x + cb * r1, y0 + h, z + sb * r1],
            [x + ca * r1, y0 + h, z + sa * r1],
            color,
            0,
            true
        );
    }
}
// 光の筋(加算合成): 頂点色が黒へ消えていく三角形
function hgrGlowTri(a, b, c, ca, cb, cc) {
    const n = hgr.gp.length / 3;
    hgr.gp.push(...a, ...b, ...c);
    hgr.gc.push(...ca, ...cb, ...cc);
    hgr.gi.push(n, n + 1, n + 2);
}
function hgrHalo(x, y, z, rx, rz, k) {
    const N = 14,
        c = [k, k, k * 1.05],
        o = [0, 0, 0];
    for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2,
            b = ((i + 1) / N) * Math.PI * 2;
        hgrGlowTri(
            [x, y, z],
            [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz],
            [x + Math.cos(b) * rx, y, z + Math.sin(b) * rz],
            c,
            o,
            o
        );
    }
}
// ダウンライト: 白い円盤+にじみ+下へ広がる光の筋。先に hgrSpot で登録しておき、形はあとで作る
function hgrSpot(x, y, z, k, cone) {
    hgr.spots.push([x, y - 0.05, z, k === undefined ? 0.95 : k, 60, cone === undefined ? 1.5 : cone]);
}
function hgrBuildSpotMeshes() {
    for (const [x, y, z, , , cone] of hgr.spots) {
        if (!cone) continue;
        const N = 10,
            r = 0.2;
        for (let i = 0; i < N; i++) {
            const a = (i / N) * Math.PI * 2,
                b = ((i + 1) / N) * Math.PI * 2,
                ca = Math.cos(a),
                sa = Math.sin(a),
                cb = Math.cos(b),
                sb = Math.sin(b);
            hgrQuad(
                [x, y + 0.02, z],
                [x, y + 0.02, z],
                [x + ca * r, y + 0.02, z + sa * r],
                [x + cb * r, y + 0.02, z + sb * r],
                0xffffff,
                0,
                true
            );
            const R = 0.2 + cone * 0.55,
                t = [0.13, 0.13, 0.145],
                o = [0, 0, 0];
            const p0 = [x + ca * r, y, z + sa * r],
                p1 = [x + cb * r, y, z + sb * r],
                q0 = [x + ca * R, y - cone, z + sa * R],
                q1 = [x + cb * R, y - cone, z + sb * R];
            hgrGlowTri(p0, p1, q1, t, t, o);
            hgrGlowTri(p0, q1, q0, t, o, o);
        }
        hgrHalo(x, y - 0.01, z, 0.75, 0.75, 0.3);
    }
}
// 壁の枠: 壁から見た座標(u=壁に沿う, v=部屋の内側へ)を世界座標へ。dir: 部屋の内側の向き
function hgrFrame(dir, at) {
    const m = {
        'x+': (u, v) => [at + v, u],
        'x-': (u, v) => [at - v, u],
        'z+': (u, v) => [u, at + v],
        'z-': (u, v) => [u, at - v],
    }[dir];
    return {
        box(u0, y0, v0, u1, y1, v1, c, o) {
            const a = m(u0, v0),
                b = m(u1, v1);
            hgrBox(a[0], y0, a[1], b[0], y1, b[1], c, o);
        },
        beam(p, q, w, h, c, g) {
            const a = m(p[0], p[2]),
                b = m(q[0], q[2]);
            hgrBeam([a[0], p[1], a[1]], [b[0], q[1], b[1]], w, h, c, g);
        },
        xz: m,
    };
}
// 壁(穴あき)。holes: [u0,u1,y0,y1]。vは壁の厚み(部屋の外側へ)
function hgrWall(f, u0, u1, y0, y1, th, holes, color) {
    const o = { seg: 1.15 },
        hs = (holes || []).slice().sort((a, b) => a[0] - b[0]);
    let u = u0;
    for (const h of hs) {
        if (h[0] > u) f.box(u, y0, 0, h[0], y1, -th, color, o);
        if (h[2] > y0) f.box(h[0], y0, 0, h[1], h[2], -th, color, o);
        if (h[3] < y1) f.box(h[0], h[3], 0, h[1], y1, -th, color, o);
        u = h[1];
    }
    if (u < u1) f.box(u, y0, 0, u1, y1, -th, color, o);
}
const HGR_RAIL_H = 1.1;
function hgrRail(f, u0, u1, y, v, color) {
    const n = Math.max(1, Math.round((u1 - u0) / 2.6));
    for (let i = 0; i <= n; i++) {
        const u = u0 + ((u1 - u0) * i) / n;
        f.box(u - 0.05, y, v - 0.05, u + 0.05, y + HGR_RAIL_H, v + 0.05, color, { skip: 'y-' });
    }
    f.box(u0, y + HGR_RAIL_H, v - 0.06, u1, y + HGR_RAIL_H + 0.09, v + 0.06, color);
    for (const h of [0.4, 0.74]) f.box(u0, y + h, v - 0.03, u1, y + h + 0.06, v + 0.03, color);
}
// 2階・3階の張り出し: 床版+青い鉄骨のふち+手すり+下の三角の腕木とダウンライト
function hgrBalconyLights(f, u0, u1, y, depth) {
    const n = Math.max(1, Math.round((u1 - u0) / 3.7));
    for (let i = 0; i < n; i++) {
        const p = f.xz(u0 + ((u1 - u0) * (i + 0.5)) / n, depth * 0.55);
        hgrSpot(p[0], y - 0.42, p[1]);
    }
}
function hgrBalcony(f, u0, u1, y, depth, edge) {
    f.box(u0, y - 0.36, 0, u1, y, depth, HC.grey, { seg: 1.2 });
    f.box(u0, y - 0.5, depth, u1, y - 0.42, depth + 0.16, edge);
    f.box(u0, y - 0.42, depth + 0.03, u1, y - 0.02, depth + 0.1, edge);
    f.box(u0, y - 0.02, depth, u1, y + 0.08, depth + 0.16, edge);
    hgrRail(f, u0 + 0.1, u1 - 0.1, y + 0.08, depth + 0.02, edge);
    const n = Math.max(1, Math.round((u1 - u0) / 2.8));
    for (let i = 0; i <= n; i++) {
        const u = Math.min(u1 - 0.1, Math.max(u0 + 0.1, u0 + ((u1 - u0) * i) / n));
        f.beam([u, y - 1.35, 0.05], [u, y - 0.45, depth - 0.1], 0.12, 0.14, HC.grey);
        f.box(u - 0.06, y - 1.5, 0, u + 0.06, y - 0.36, 0.14, HC.grey);
        if (i < n) {
            const w = (u1 - u0) / n;
            f.beam([u, y - 0.42, 0.12], [u + w / 2, y - 1.0, 0.12], 0.08, 0.1, HC.greyD);
            f.beam([u + w / 2, y - 1.0, 0.12], [u + w, y - 0.42, 0.12], 0.08, 0.1, HC.greyD);
        }
    }
}
// 縦のひだの柱(細い角材を並べた形)
function hgrPillar(f, u, y0, y1, w, d) {
    const n = 4,
        s = w / n;
    for (let i = 0; i < n; i++) {
        const blue = i === 0 || i === n - 1,
            a = u - w / 2 + s * i;
        f.box(a + 0.03, y0, 0, a + s - 0.03, y1, d + (i % 2 ? 0.0 : 0.1), blue ? HC.steel : HC.grey, {
            seg: 1.4,
            skip: 'y-y+',
        });
    }
    f.box(u - w / 2, y0, 0, u + w / 2, y1, d - 0.12, HC.steelD, { skip: 'y-y+' });
}
// ---- 歩ける高さの地図(コードで塗る) ----
function hgrHfInit() {
    const F = lobbyHF;
    F.res = 0.25;
    F.x0 = -26;
    F.z0 = -20;
    F.w = 232;
    F.h = 464;
    F.y0 = -3;
    F.data = new Uint8Array(F.w * F.h).fill(254);
}
function hgrHf(x0, z0, x1, z1, y) {
    const F = lobbyHF,
        v = y === null ? 254 : Math.round((y - F.y0) * 10);
    const i0 = Math.max(0, Math.round((Math.min(x0, x1) - F.x0) / F.res)),
        i1 = Math.min(F.w, Math.round((Math.max(x0, x1) - F.x0) / F.res));
    const j0 = Math.max(0, Math.round((Math.min(z0, z1) - F.z0) / F.res)),
        j1 = Math.min(F.h, Math.round((Math.max(z0, z1) - F.z0) / F.res));
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) F.data[j * F.w + i] = v;
}
// ---- 置物 ----
function hgrToolbox(x, y, z, w, h, d, c) {
    // 紺の工具箱: 本体+ふた+縦のリブ+取っ手
    hgrBox(x - w / 2, y, z - d / 2, x + w / 2, y + h * 0.62, z + d / 2, c);
    hgrBox(x - w / 2 - 0.04, y + h * 0.66, z - d / 2 - 0.04, x + w / 2 + 0.04, y + h, z + d / 2 + 0.04, c);
    hgrBox(x - w / 2 + 0.03, y + h * 0.6, z - d / 2 + 0.03, x + w / 2 - 0.03, y + h * 0.68, z + d / 2 - 0.03, HC.navyD);
    for (const s of [-0.34, 0.34])
        hgrBox(
            x + w * s - w * 0.07,
            y - 0.0,
            z - d / 2 - 0.07,
            x + w * s + w * 0.07,
            y + h + 0.05,
            z + d / 2 + 0.07,
            c
        );
    hgrBox(x - w * 0.14, y + h * 0.42, z - d / 2 - 0.09, x + w * 0.14, y + h * 0.7, z + d / 2 + 0.09, HC.navyD);
}
function hgrCrate(x, y, z, w, h, d, c, solid) {
    hgrBox(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, c);
    const e = 0.07;
    for (const sx of [-1, 1])
        for (const sz of [-1, 1])
            hgrBox(
                x + sx * (w / 2 - e) - e,
                y,
                z + sz * (d / 2 - e) - e,
                x + sx * (w / 2 - e) + e + sx * 0.02,
                y + h + 0.02,
                z + sz * (d / 2 - e) + e + sz * 0.02,
                0x5b3a24
            );
    if (solid !== false) hgrHf(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y + h);
}
function hgrChair(x, z, yaw, base) {
    // 赤い丸ソファ(足は橙)
    const ca = Math.cos(yaw),
        sa = Math.sin(yaw),
        P = (a, b) => [x + a * ca + b * sa, z - a * sa + b * ca],
        v0 = hgr.pos.length,
        by = base || 0;
    const N = 9,
        r = 0.62,
        t = 0.17;
    for (let i = 0; i < N; i++) {
        // 背もたれは後ろ(−b側)を囲む半円
        const a0 = Math.PI * (1 + i / N) - 0.0,
            a1 = Math.PI * (1 + (i + 1) / N),
            h = 1.0;
        const o0 = P(Math.cos(a0) * r, Math.sin(a0) * r),
            o1 = P(Math.cos(a1) * r, Math.sin(a1) * r),
            n0 = P(Math.cos(a0) * (r - t), Math.sin(a0) * (r - t)),
            n1 = P(Math.cos(a1) * (r - t), Math.sin(a1) * (r - t));
        hgrQuad([o0[0], 0.18, o0[1]], [o1[0], 0.18, o1[1]], [o1[0], h, o1[1]], [o0[0], h, o0[1]], HC.red);
        hgrQuad([n0[0], 0.18, n0[1]], [n1[0], 0.18, n1[1]], [n1[0], h, n1[1]], [n0[0], h, n0[1]], 0x941726);
        hgrQuad([o0[0], h, o0[1]], [o1[0], h, o1[1]], [n1[0], h, n1[1]], [n0[0], h, n0[1]], 0xcf2c3d);
    }
    const c = [P(-0.6, 0), P(0.6, 0), P(0.6, 0.45), P(-0.6, 0.45)],
        bk = [P(-0.44, -0.42), P(0.44, -0.42)];
    hgrQuad(
        [c[0][0], 0.5, c[0][1]],
        [c[3][0], 0.5, c[3][1]],
        [c[2][0], 0.5, c[2][1]],
        [c[1][0], 0.5, c[1][1]],
        0xcf2c3d
    );
    hgrQuad(
        [bk[0][0], 0.5, bk[0][1]],
        [c[0][0], 0.5, c[0][1]],
        [c[1][0], 0.5, c[1][1]],
        [bk[1][0], 0.5, bk[1][1]],
        0xcf2c3d
    );
    for (let i = 1; i < 4; i++) {
        const a = c[i],
            b = c[(i + 1) % 4];
        hgrQuad([a[0], 0.18, a[1]], [b[0], 0.18, b[1]], [b[0], 0.5, b[1]], [a[0], 0.5, a[1]], HC.red);
    }
    for (const [a, b] of [
        [-0.42, 0.34],
        [0.42, 0.34],
        [-0.36, -0.34],
        [0.36, -0.34],
    ]) {
        const p = P(a, b);
        hgrBox(p[0] - 0.06, 0, p[1] - 0.06, p[0] + 0.06, 0.2, p[1] + 0.06, HC.orange);
    }
    for (let i = v0 + 1; by && i < hgr.pos.length; i += 3) hgr.pos[i] += by;
    hgrHf(x - 0.5, z - 0.5, x + 0.5, z + 0.5, by + 1.0);
    // 座れる椅子に登録(休憩所の椅子と同じ仕組み)。座ると窓の方を向き、立つ時は椅子の前へ出る
    const st = P(0, 0.27);
    lobbySeats.push({
        cx: x,
        x: st[0],
        z: st[1],
        y: by + 0.5,
        yaw: yaw,
        backDir: 0,
        backDirZ: Math.cos(yaw) < 0 ? -1 : 1,
        range: 1.3,
        base: by,
        front: by ? [sa, ca] : null,
    });
}
function hgrCounter(x0, z0, x1, z1) {
    // 橙のカウンター(天板は灰色)
    hgrBox(x0, 0, z0, x1, 0.98, z1, HC.orange, { seg: 1 });
    hgrBox(x0 - 0.12, 0.98, z0 - 0.12, x1 + 0.12, 1.14, z1 + 0.12, HC.grey, { seg: 1 });
    hgrBox(x0 - 0.03, 0, z0 - 0.03, x1 + 0.03, 0.12, z1 + 0.03, HC.orangeD);
    const alongZ = z1 - z0 > x1 - x0,
        L = alongZ ? z1 - z0 : x1 - x0,
        n = Math.round(L / 1.5);
    for (let i = 0; i <= n; i++) {
        const s = i / n;
        if (alongZ)
            hgrBox(x0 - 0.04, 0.12, z0 - 0.02 + (L - 0.04) * s, x1 + 0.04, 0.98, z0 + 0.06 + (L - 0.04) * s, 0xc24f14);
        else hgrBox(x0 - 0.02 + (L - 0.04) * s, 0.12, z0 - 0.04, x0 + 0.06 + (L - 0.04) * s, 0.98, z1 + 0.04, 0xc24f14);
    }
    hgrHf(x0 - 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, 1.1);
}
function hgrShelf(x0, z0, x1, z1, h, n) {
    const dx = x1 - x0,
        dz = z1 - z0;
    for (const a of [0, 1])
        for (const b of [0, 1])
            hgrBox(
                x0 + a * (dx - 0.1),
                0,
                z0 + b * (dz - 0.1),
                x0 + a * (dx - 0.1) + 0.1,
                h,
                z0 + b * (dz - 0.1) + 0.1,
                HC.grey
            );
    for (let i = 1; i <= n; i++)
        hgrBox(x0 - 0.03, (h * i) / n - 0.08, z0 - 0.03, x1 + 0.03, (h * i) / n, z1 + 0.03, HC.wallLo);
    hgrHf(x0, z0, x1, z1, h);
}
function hgrBarrel(x, z) {
    hgrCyl(x, 0, z, 0.42, 0.42, 1.05, HC.grey, 16);
    for (const y of [0.02, 0.5, 0.98]) hgrCyl(x, y, z, 0.45, 0.45, 0.07, HC.wallLo, 16);
    hgrHf(x - 0.4, z - 0.4, x + 0.4, z + 0.4, 1.0);
}

// ---- 窓の外の街と空(参考画像の並び: 左=コンクリの塔、オレンジの格子のビル、丸いひさしの段々のビル、右=看板のビル) ----
// 角の丸い板(ひさし・建物の本体)
function hgrRound(x, z, w, d, r, y0, y1, side, top) {
    const P = [],
        n = 3;
    for (const [cx, cz, a0] of [
        [x + w / 2 - r, z + d / 2 - r, 0],
        [x - w / 2 + r, z + d / 2 - r, 1],
        [x - w / 2 + r, z - d / 2 + r, 2],
        [x + w / 2 - r, z - d / 2 + r, 3],
    ])
        for (let i = 0; i <= n; i++) {
            const a = ((a0 + i / n) * Math.PI) / 2;
            P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
        }
    for (let i = 0; i < P.length; i++) {
        const a = P[i],
            b = P[(i + 1) % P.length];
        if ((a[1] + b[1]) / 2 < z - d / 2 + 0.2) continue; // 裏側は見えない
        hgrQuad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], side);
        if (top !== undefined) {
            hgrQuad([x, y1, z], [x, y1, z], [b[0], y1, b[1]], [a[0], y1, a[1]], top);
            hgrQuad([x, y0, z], [x, y0, z], [a[0], y0, a[1]], [b[0], y0, b[1]], 0x7f99cc);
        }
    }
}
// 段々のビル: 階ごとに 本体+クリーム色の窓+丸い張り出しのひさし。上へ行くほど引っ込む
function hgrTerrace(x, z, w, d, base, floors, R, o) {
    o = o || {};
    let y = base,
        cw = w,
        cx = x,
        cz = z;
    const fh = o.fh || 3.3,
        body = o.body || 0xc3d6f6;
    hgrRound(cx, cz, cw, d, 0.9, -30, base, body);
    for (let f = 0; f < floors; f++) {
        hgrRound(cx, cz, cw, d, 1.0, y, y + fh, body);
        const n = Math.max(2, Math.floor((cw - 2.2) / 1.7)),
            zf = cz + d / 2,
            s = (cw - 2.2) / n;
        if ((f + (o.k || 0)) % 3 !== 2) {
            hgrBox(cx - cw / 2 + 1.0, y + 0.75, zf, cx + cw / 2 - 1.0, y + fh - 0.75, zf + 0.05, 0x8ea6d2, {
                skip: 'z-x-x+y-y+',
            });
            for (let i = 0; i < n; i++) {
                const a = cx - cw / 2 + 1.1 + s * i;
                hgrBox(
                    a + 0.09,
                    y + 0.85,
                    zf,
                    a + s - 0.09,
                    y + fh - 0.85,
                    zf + 0.1,
                    R() > 0.25 ? 0xf3ecd6 : 0xdfe6ee,
                    { skip: 'z-x-x+y-y+' }
                );
            }
        } else
            hgrBox(cx - cw / 2 + 0.8, y + fh * 0.45, zf, cx + cw / 2 - 0.8, y + fh * 0.55, zf + 0.12, 0x9fb6df, {
                skip: 'z-',
            });
        y += fh;
        hgrRound(cx, cz + 0.35, cw + 1.5, d + 1.2, 1.7, y - 0.55, y, 0x9db6e4, 0xd6e4fb);
        hgrRound(cx, cz + 0.35, cw + 1.7, d + 1.4, 1.8, y - 0.12, y + 0.08, 0x7d97c8);
        if (NL_XMAS) hgrRound(cx, cz + 0.35, cw + 1.3, d + 1.0, 1.6, y + 0.02, y + 0.3, 0xf4f9ff, 0xffffff); // 屋根の雪
        if (f < floors - 1 && (f + (o.k || 0)) % 2 === 1) {
            const c = cw * 0.18;
            cw -= c;
            cx += (o.dir || 1) * c * 0.45;
            cz -= 0.7;
        }
    }
    if (o.roof !== false) {
        hgrBox(cx - cw * 0.2, y, cz - 1.5, cx + cw * 0.12, y + 1.3, cz + 1, 0xb4c9ee, { skip: 'y-' });
        hgrBox(cx + cw * 0.24, y, cz, cx + cw * 0.26, y + 2.6, cz + 0.15, 0x6e88ba, { skip: 'y-' });
    }
    return { x: cx, z: cz + d / 2, y, w: cw };
}
function hgrBush(x, y, z, r, R) {
    // こんもりした茂み: 葉の小さな面を球に散らす
    const g = [0x1f8a63, 0x2a9d6d, 0x176f55, 0x3bb07c];
    for (let i = 0; i < 90; i++) {
        const a = R() * 6.283,
            b = Math.acos(1 - R() * 1.7),
            q = r * (0.72 + R() * 0.32),
            p = [x + Math.sin(b) * Math.cos(a) * q, y + Math.cos(b) * q * 0.85, z + Math.sin(b) * Math.sin(a) * q],
            s = r * (0.16 + R() * 0.14),
            t = R() * 3;
        const u = [Math.cos(t) * s, Math.sin(t) * s, (R() - 0.5) * s],
            v = [-Math.sin(t) * s, Math.cos(t) * s, (R() - 0.5) * s];
        hgrQuad(
            [p[0] - u[0], p[1] - u[1], p[2] - u[2]],
            [p[0] + v[0], p[1] + v[1], p[2] + v[2]],
            [p[0] + u[0], p[1] + u[1], p[2] + u[2]],
            [p[0] - v[0], p[1] - v[1], p[2] - v[2]],
            g[(R() * 4) | 0],
            0,
            true
        );
    }
}
