// ===== 弾倉と薬室の中身(接頭辞 magz) =====
// 残りの弾に合わせて、弾倉の口に見える弾(2発・1発・なし)と、排莢口から見える薬室の弾を出し入れする。空の弾倉は、弾を押し上げる板だけが見える
//   mags=弾倉の部品(ワイルドキャットは2本)。at/rx/top=弾倉の筒の位置・傾き・口の高さ、w/d=口の幅と奥行き、r/len=弾の太さと長さ、flip=銃口が -Z のモデル
//   port=排莢口 [親, 横, 高さ, 前後, 縦, 長さ]。ふたは bolt の部品に付けるので、引いている間だけ中が見える
//   sep=薬室の弾を別に数えている銃(ほかは「残弾 = 薬室の1発 + 弾倉」)
const MAGZ = {
    ar: {
        mags: (u) => [u.magazineGroup.children[0]],
        at: [0, 0, 0],
        rx: 0,
        top: 0.045,
        w: 0.12,
        d: 0.195,
        r: 0.024,
        len: 0.18,
        port: { on: (u) => u.upperGroup, bolt: (u) => u.boltGroup, x: 0.127, y: 0.18, z: -0.14, h: 0.082, l: 0.18 },
    },
    dmr: {
        mags: (u) => [u.magazineGroup],
        at: [0, -0.3, 0.23],
        rx: 0.1,
        top: 0.23,
        w: 0.078,
        d: 0.18,
        r: 0.02,
        len: 0.17,
        port: { on: (u) => u.upperGroup, bolt: (u) => u.boltGroup, x: 0.089, y: 0.25, z: 0.08, h: 0.07, l: 0.18 },
    },
    burst: {
        mags: (u) => [u.magazineGroup.children[0]],
        at: [0, 0, 0],
        rx: 0,
        top: 0.045,
        w: 0.12,
        d: 0.195,
        r: 0.024,
        len: 0.18,
        port: { on: (u) => u.upperGroup, bolt: (u) => u.boltGroup, x: 0.152, y: 0.225, z: -0.14, h: 0.078, l: 0.17 },
    },
    glock: {
        sep: 1,
        mags: (u) => [u.magazineGroup],
        at: [0, -0.62, -0.195],
        rx: 0.1,
        top: 0.632,
        w: 0.215,
        d: 0.39,
        r: 0.062,
        len: 0.34,
    },
    wildcat: {
        mags: (u) => u.mags,
        at: [0, 0, 0],
        rx: 0,
        top: 0.018,
        w: 0.08,
        d: 0.13,
        r: 0.019,
        len: 0.118,
        port: { on: (u) => u.upperGroup, bolt: (u) => u.boltHandle, x: -0.121, y: 0.356, z: 0.385, h: 0.056, l: 0.116 },
    },
    uzi: { mags: (u) => [u.magGroup], at: [0, 0, 0], rx: 0, top: 0, w: 0.034, d: 0.047, r: 0.0082, len: 0.043 },
};
const MAGZ_MAT = {
    brass: new THREE.MeshStandardMaterial({ color: 0xd9a845, roughness: 0.35, metalness: 0.06 }),
    tip: new THREE.MeshStandardMaterial({ color: 0xb8643a, roughness: 0.4, metalness: 0.06 }),
    hole: new THREE.MeshBasicMaterial({ color: 0x050608 }),
    plate: new THREE.MeshStandardMaterial({ color: 0x8b93a1, roughness: 0.5, metalness: 0.06 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x4a505c, roughness: 0.45, metalness: 0.06 }),
};
function magzRound(D) {
    // 弾1発。+Z が弾の先
    const g = new THREE.Group(),
        r = D.r,
        L = D.len,
        seg = 8,
        c = new THREE.CylinderGeometry(r, r, L * 0.66, seg),
        t = new THREE.CylinderGeometry(r * 0.25, r * 0.8, L * 0.34, seg);
    c.rotateX(Math.PI / 2);
    c.translate(0, 0, -L * 0.17);
    t.rotateX(Math.PI / 2);
    t.translate(0, 0, L * 0.33);
    g.add(new THREE.Mesh(c, MAGZ_MAT.brass), new THREE.Mesh(t, MAGZ_MAT.tip));
    if (D.flip) g.rotation.y = Math.PI;
    return g;
}
function magzMouth(D) {
    // 弾倉の口: 黒い穴・弾を押し上げる板・弾2発
    const g = new THREE.Group(),
        box = (w, h, d, m, x, y, z) => {
            const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
            o.position.set(x, y, z);
            g.add(o);
            return o;
        };
    box(D.w, D.r * 0.5, D.d, MAGZ_MAT.hole, 0, D.top, 0);
    const plate = box(D.w * 0.62, D.r * 0.5, D.d * 0.8, MAGZ_MAT.plate, 0, D.top + D.r * 0.32, 0),
        sx = Math.min(D.r * 0.85, D.w / 2 - D.r * 0.6);
    const a = magzRound(D),
        b = magzRound(D);
    a.position.set(sx * 0.5, D.top + D.r * 1.15, 0);
    b.position.set(-sx, D.top + D.r * 0.3, 0);
    g.add(a, b);
    g.position.set(...D.at);
    g.rotation.x = D.rx;
    g.userData.set = (n) => {
        if (n === g.userData.n) return;
        g.userData.n = n;
        a.visible = n >= 1;
        b.visible = n >= 2;
        plate.visible = n < 2;
    };
    g.userData.set(2);
    return g;
}
function magzOf(u, k) {
    if (u.magz) return u.magz;
    const D = MAGZ[k],
        mags = D.mags(u),
        Z = (u.magz = { D, m: [], ch: null, left: 0, side: 0 });
    for (const M of mags) {
        if (!M) continue;
        for (const c of M.children)
            if (c.isMesh && (c.material === u.brassMat || c.material === u.tipMat)) c.visible = false;
        const g = magzMouth(D);
        M.add(g);
        Z.m.push(g);
    }
    if (u.burstRounds) u.burstRounds.visible = false;
    const P = D.port;
    if (P) {
        const s = Math.sign(P.x),
            on = P.on(u),
            bolt = P.bolt(u);
        if (on && bolt) {
            const hole = new THREE.Mesh(new THREE.BoxGeometry(0.006, P.h, P.l), MAGZ_MAT.hole);
            hole.position.set(P.x + s * 0.002, P.y, P.z);
            on.add(hole);
            Z.ch = magzRound(D);
            Z.ch.position.set(P.x - s * D.r * 0.45, P.y, P.z + 0.01);
            on.add(Z.ch);
            const T = Math.max(0.01, D.r * 0.7);
            const lid = new THREE.Mesh(new THREE.BoxGeometry(T, P.h * 0.92, P.l * 0.98), MAGZ_MAT.steel);
            lid.position
                .set(P.x + (s * T) / 2, P.y, P.z)
                .sub(
                    k === 'wildcat'
                        ? new THREE.Vector3(bolt.position.x, bolt.position.y, bolt.userData.baseZ)
                        : new THREE.Vector3()
                );
            bolt.add(lid);
        }
    }
    return Z;
}
// 1丁分を今の状態に合わせる。R=リロードの状態(自分は reloadAnim など、相手は entry の中)、st=gmo の状態
function magzSync(u, k, n, live, R, st, grant) {
    const Z = magzOf(u, k),
        g = u.gun,
        sep = Z.D.sep,
        full = g.maxAmmo;
    let inMag = sep ? n : Math.max(0, n - 1),
        ch = sep ? live : n > 0;
    if (R && R.active && !R.gmo) {
        if (R.phase === 'mag_swap' || R.phase === 'mag_in' || (R.phase === 'mag_seat' && R.progress < 1)) inMag = grant;
        if (!live && (R.phase !== 'slide_rack' || R.progress < 0.5)) ch = false;
    }
    if (st && st.key === k && (st.clip === 'part' || st.clip === 'empty')) {
        const E = GMO[k].clips[st.clip],
            at = (e) => {
                const x = E.ev.find((v) => v[1] === e);
                return x ? x[0] : 9;
            };
        if (st.t >= Math.min(at('@toss'), at('@stow')) && st.t < at('@seat')) inMag = grant;
        if (st.clip === 'empty') ch = st.t >= at('boltFwd');
    }
    let done = false;
    if (k === 'wildcat' && Z.m.length === 2) {
        // 2本をくくった束。ひっくり返す時は、使いかけと新しいのが両方見える
        const c = st && st.key === k && (st.clip === 'part' || st.clip === 'empty') ? st.clip : '',
            T = (e) => GMO.wildcat.clips[c].ev.find((v) => v[1] === e)[0];
        if (!c) Z.was = 0;
        else if (!Z.was) {
            Z.was = 1;
            Z.live = n > 0;
            if (c === 'part') Z.left = inMag;
        }
        let other = g.reloadCount % 2 === 0 ? full : Z.left;
        if (c) done = st.t >= T('@seat');
        if (c === 'part') ch = n > 0;
        else if (c) {
            ch = st.t < T('boltBack') ? Z.live : st.t >= T('boltFwd');
            if (!done && st.t >= T('@toss')) other = full;
        }
        const cur = g.magSide ? 1 : 0;
        Z.m[cur].userData.set(Math.min(2, inMag));
        Z.m[1 - cur].userData.set(Math.min(2, other));
    } else for (const m of Z.m) m.userData.set(Math.min(2, inMag));
    if (Z.ch) Z.ch.visible = !!ch;
    return done || inMag === grant;
}
function updateMagz() {
    const k = heldWeaponKey(player),
        gun = player.userData.heldGun;
    if (gun && MAGZ[k] && gun.userData.gun && MAGZ[k].mags(gun.userData)[0]) {
        const u = gun.userData,
            g = u.gun,
            sep = MAGZ[k].sep,
            R = reloadAnim.active && reloadAnim.gunData === u ? reloadAnim : null,
            live = k === 'glock' ? g.chamber === 'LIVE' : !(R && R.arRack);
        magzSync(
            u,
            k,
            g.magAmmo,
            live,
            reloadAnim.gmo ? null : R,
            player.userData.gmo,
            g.magAmmo + duelReserveGrantable(g, g.maxAmmo - g.magAmmo)
        );
    }
    for (const id in remotePlayers) {
        // 相手の残弾は、リロードと眺めの合図に付いてくる m で分かる。リロードが終わったら満タンに戻す
        const e = remotePlayers[id],
            w = e && e.weaponModel,
            q = e && e.weaponKey;
        if (!w || !MAGZ[q] || !w.userData.gun || !e.mesh.visible || !MAGZ[q].mags(w.userData)[0]) continue;
        const u = w.userData,
            g = u.gun,
            Rr = e.reloadAnim,
            busy = Rr.active;
        if (u.magzBusy && !busy) u.magzN = g.maxAmmo;
        u.magzBusy = busy;
        const n = u.magzN === undefined ? g.maxAmmo : u.magzN;
        const fresh = magzSync(
            u,
            q,
            n,
            u.magzLive === undefined || !busy ? n > 0 : u.magzLive,
            Rr.active && !Rr.gmo ? Rr : null,
            e.mesh.userData.gmo,
            g.maxAmmo
        );
        if (fresh && busy) u.magzN = g.maxAmmo; // 新しい弾倉を差した後も、弾は入ったまま
    }
}
function magzNow() {
    const w = player.userData.heldGun,
        g = w && w.userData.gun;
    return g && typeof g.magAmmo === 'number' ? { m: g.magAmmo } : {};
} // 合図に付ける残弾
function magzHear(entry, data) {
    const u = entry.weaponModel && entry.weaponModel.userData;
    if (!u || typeof data.m !== 'number') return;
    u.magzN = Math.max(0, Math.min(200, data.m | 0));
    if (data.type === 'reload') u.magzLive = data.weaponKind === 'wildcat' ? data.m > 0 : !!data.chamberWasLive;
}
