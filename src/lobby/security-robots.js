// ---- 動く物: ロボの頭と目・処理用アーム・爆弾の時計 ----
function secBuildLive(g, add, basic) {
    const Y = SEC.y,
        cap = (fn) => hgrCapture(fn, { spots: [], unlit: true, floorY: 0 });
    sec.bots = SEC_BOTS.map((q) => {
        const h = cap(() => {
            hgrCyl(0, 0, 0, 0.17, 0.215, 0.1, 0xc6cddb, 14);
            hgrCyl(0, 0.1, 0, 0.215, 0.2, 0.12, 0xb4bccd, 14);
            hgrCyl(0, 0.22, 0, 0.2, 0.09, 0.09, 0xc6cddb, 14);
            hgrCyl(0, 0.31, 0, 0.09, 0, 0.015, 0xc6cddb, 14);
            hgrBox(-0.17, 0.09, 0.1, 0.17, 0.2, 0.235, 0x0c101a);
            hgrBeam([0.14, 0.26, -0.05], [0.17, 0.46, -0.08], 0.015, 0.015, 0x3a4766);
        });
        const m = basic({ color: 0x15303f });
        add(new THREE.BoxGeometry(0.11, 0.05, 0.02), m, 0, 0.145, 0.24, h);
        h.position.set(q[0], Y + 1.22, q[1]);
        const y0 = (q[2] * Math.PI) / 2;
        h.rotation.y = y0;
        g.add(h);
        return { h: h, m: m, x: q[0], z: q[1], y0: y0, on: 0 };
    });
    const OR = 0xe8862a,
        GY = 0x39435c,
        base = new THREE.Group();
    base.position.set(17.3, Y + 0.95, -1.0);
    g.add(base);
    const seg = (L, w) =>
        cap(() => {
            hgrCyl(0, -w * 0.9, 0, w * 0.95, w * 0.95, w * 1.8, GY, 12);
            hgrBox(0, -w * 0.6, -w * 0.6, L, w * 0.6, w * 0.6, OR, { seg: 0.4 });
            hgrBox(L * 0.2, w * 0.6, -w * 0.25, L * 0.8, w * 0.8, w * 0.25, GY);
        });
    const u = seg(1.1, 0.12),
        f = seg(1.1, 0.09),
        c = cap(() => {
            hgrBox(-0.05, -0.05, -0.05, 0.12, 0.05, 0.05, GY);
            hgrBox(0.12, -0.03, -0.1, 0.16, 0.03, 0.1, 0x8a92a6);
            hgrBox(0.16, -0.02, -0.1, 0.3, 0.02, -0.07, 0xc9cede);
            hgrBox(0.16, -0.02, 0.07, 0.3, 0.02, 0.1, 0xc9cede);
        });
    f.position.x = 1.1;
    c.position.x = 1.1;
    base.add(u);
    u.add(f);
    f.add(c);
    sec.arm = { base: base, u: u, f: f, c: c };
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    sec.bomb = { c: cv.getContext('2d'), t: new THREE.CanvasTexture(cv), k: '' };
    add(new THREE.PlaneGeometry(0.29, 0.16), basic({ map: sec.bomb.t }), 19, Y + 1.0, -0.325);
    add(new THREE.PlaneGeometry(1.0, 0.5), basic({ map: sec.bomb.t }), 19, Y + 2.3, -3.88);
    sec.bombLed = basic({ color: 0xff2a2a });
    add(new THREE.SphereGeometry(0.03, 8, 6), sec.bombLed, 18.92, Y + 1.16, -0.57);
}
const SEC_ARM = [
    [18.2, 1.95, 0.1],
    [18.95, 1.75, -0.6],
    [18.95, 1.36, -0.6],
    [18.95, 1.36, -0.6],
    [18.95, 1.75, -0.6],
    [18.2, 1.95, 0.1],
    [17.75, 1.3, 0.95],
    [17.75, 1.3, 0.95],
]; // アームの先が順番に通る所(高さは床から)
function secUpdateLive(delta, p, here) {
    if (!here || !sec.arm) return;
    const near = secInBay(p),
        T = Date.now() / 1000;
    let best = null,
        bd = 2.6;
    if (near)
        for (const b of sec.bots) {
            const d = Math.hypot(b.x - p.x, b.z - p.z);
            if (d < bd) {
                bd = d;
                best = b;
            }
        }
    for (const b of sec.bots) {
        const want = b === best ? 1 : 0;
        b.on += (want - b.on) * Math.min(1, delta * 6);
        let a = b.y0;
        if (want) {
            a = Math.atan2(p.x - b.x, p.z - b.z);
            a = b.y0 + Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(a - b.y0), Math.cos(a - b.y0))));
        }
        b.h.rotation.y += (a - b.h.rotation.y) * Math.min(1, delta * 3.5);
        const al = sec.ctl.al,
            k = al ? 0.6 + 0.4 * Math.sin(sec.t * 6) : b.on;
        b.m.color.setRGB(al ? k : 0.08 + 0.12 * k, al ? 0.08 : 0.19 + 0.75 * k, al ? 0.06 : 0.25 + 0.75 * k); // 警報中は全部の目が赤
    }
    if (!near) return;
    // アーム: 時刻から位置を出すので、全員に同じ動きで見える。2.4秒ごとに次の点へ
    const u = (T / 2.4) % SEC_ARM.length,
        i = Math.floor(u),
        q = SEC_ARM[i],
        n = SEC_ARM[(i + 1) % SEC_ARM.length],
        e = Math.min(1, (u - i) * 1.5),
        s = e * e * (3 - 2 * e),
        A = sec.arm,
        dx = q[0] + (n[0] - q[0]) * s - 17.3,
        dy = q[1] + (n[1] - q[1]) * s + 0.3 - 0.95,
        dz = q[2] + (n[2] - q[2]) * s + 1.0;
    const R = Math.hypot(dx, dz),
        D = Math.max(0.3, Math.min(2.18, Math.hypot(R, dy))),
        up = Math.atan2(dy, R) + Math.acos(D / 2.2),
        el = Math.acos(Math.max(-1, Math.min(1, 1 - (D * D) / 2.42))) - Math.PI;
    A.base.rotation.y = Math.atan2(-dz, dx);
    A.u.rotation.z = up;
    A.f.rotation.z = el;
    A.c.rotation.z = -Math.PI / 2 - up - el;
    // 爆弾の時計: 10分で一回り。0になっても爆発せず「SAFE」が出て、また始まる
    const m = 600 - Math.floor(T % 610),
        k = m > 0 ? String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') : 'SAFE';
    sec.bombLed.color.setHex(m <= 0 ? 0x30ff6a : T % 2 < 0.5 ? 0xff2a2a : 0x3a0808);
    if (k !== sec.bomb.k) {
        sec.bomb.k = k;
        const c = sec.bomb.c;
        c.fillStyle = '#12060a';
        c.fillRect(0, 0, 256, 128);
        c.fillStyle = m > 0 ? '#ff3b30' : '#35ff78';
        c.font = 'bold 84px monospace';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(k, 128, 68, 236);
        sec.bomb.t.needsUpdate = true;
    }
}
// ---- 管理者の扉 ----
function secHere(p) {
    return p.x > 15.3 && p.z > -4.2 && p.z < 14.2 && p.y > 4.9 && p.y < 8.6;
}
function secAtCams(p) {
    return secInCtl(p) && p.z > 0.5;
} // モニターの前(窓ぎわの操作卓は含めない)
function secInBay(p) {
    return secHere(p) && p.x < 22.5 && p.z < 8.3;
}
function secInCtl(p) {
    return secHere(p) && (p.x > 26.1 || (p.x > 22.6 && p.z < 8.3));
}
function secBlocked(x, z, y) {
    // 扉が開いていても、管理者でない人は通れない(後ろについて入れない)
    if (!sec.built || y < 4.9 || y > 8.6 || Math.abs(x - 26.08) > 0.42 || Math.abs(z - SEC.dz) > 1.1) return null;
    return hqPass() && sec.open > 0.7 ? (Math.abs(z - SEC.dz) > 0.8 - PLAYER_RADIUS * 0.9 ? true : false) : true;
}
function secCardShow(ok) {
    sec.cardT = 0.55;
    sec.led = ok ? 1 : -1;
    sec.ledT = ok ? 3.2 : 1.1;
    if (ok) sec.hold = 3.2;
    secSfx(ok ? 'ok' : 'deny');
    if (ok) secSfx('gate');
}
function secCard() {
    hqDo('tap', 0);
}
function secEKey() {
    const p = player.position;
    if (!sec.built || !secHere(p)) return false;
    if (Math.abs(p.x - 26.08) < 1.7 && Math.abs(p.z - SEC.dz) < 1.5) {
        secCard();
        return true;
    }
    if (secInCtl(p) && Math.abs(p.x - 26.35) < 1.0 && p.z < -0.2) {
        secOpenPa();
        return true;
    }
    return false;
}
function secRemote(d) {
    // 他の人のカード・見ているカメラ
    if (!sec.built) return;
    if (d.type === 'kc') {
        if (d.o !== 1 || isPlayerAdmin(d.from)) secCardShow(d.o === 1);
    } else if (d.type === 'cam') sec.watch[d.from] = SEC_CAMS[d.o] ? d.o : 0;
}
