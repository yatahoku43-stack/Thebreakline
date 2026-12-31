// ===== エレベーター(1階 武器庫・2階 警備フロア・R 屋上) =====
// 武器庫の西の壁ぎわ(x15.4〜18.2, z8.3〜11.7)に立つシャフト。乗り口は東向き。案内の文字は出さず、ボタン・階数表示・音だけで動かす。
// 押したことだけを 'elv' イベントで部屋に流し、かごの動きは各自の画面で同じ手順を再生する
const ELV = {
    x0: 15.4,
    x1: 18.2,
    z0: 8.3,
    z1: 11.7,
    cz: 10,
    bx: 15.7,
    fx: 17.76,
    hw: 1.2,
    dh: 0.82,
    doorH: 2.35,
    y: [0, 5.2, 10],
    name: ['1', '2', 'R'],
    doorSec: 1.15,
    holdSec: 6,
    bz: 11.2,
};
const elv = {
    built: false,
    y: 0,
    floor: 0,
    moving: false,
    from: 0,
    to: 0,
    t: 0,
    open: 0,
    want: 0,
    hold: 0,
    go: null,
    calls: [],
    sec: 7,
    dir: 1,
    stop: false,
    cab: null,
    dc: [],
    dl: [[], [], []],
    btns: [],
    aim: null,
    hall: [],
    mats: [],
    face: '',
    faceCtx: null,
    faceTex: null,
    roof: null,
    snow: null,
    fire: null,
    hum: null,
    time: 0,
};
// hgr の組み立て関数で作った形を、本体に混ぜずに別のメッシュとして取り出す
function hgrCapture(fn, o) {
    const keep = ['pos', 'col', 'idx', 'gp', 'gc', 'gi', 'spots', 'unlit', 'floorY', 'ark'].map((k) => [k, hgr[k]]);
    hgr.pos = [];
    hgr.col = [];
    hgr.idx = [];
    hgr.gp = [];
    hgr.gc = [];
    hgr.gi = [];
    hgr.ark = null;
    Object.assign(hgr, o);
    fn();
    const g = new THREE.Group(),
        mk = (p, c, i, mat) => {
            if (!i.length) return null;
            const b = new THREE.BufferGeometry();
            b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
            b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
            b.setIndex(i);
            b.computeBoundingSphere();
            const m = new THREE.Mesh(b, mat);
            m.userData.noMerge = true;
            g.add(m);
            return m;
        };
    mk(hgr.pos, hgr.col, hgr.idx, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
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
    if (gl) {
        gl.renderOrder = 3;
        gl.raycast = () => {};
    }
    for (const [k, v] of keep) hgr[k] = v;
    return g;
}
// 乗り口のある前の壁と枠(b: その階の床, top: 壁の上端)
function elvLevel(y) {
    return y > 8.6 ? 2 : y > 4 ? 1 : 0;
}
function elvFront(b, top, color) {
    const E = ELV,
        a = E.cz - E.dh,
        c = E.cz + E.dh,
        h = b + E.doorH,
        s = { seg: 0.7 };
    hgrBox(18.0, b, E.z0, E.x1, top, a, color, s);
    hgrBox(18.0, b, c, E.x1, top, E.z1, color, s);
    hgrBox(18.0, h, a, E.x1, top, c, color, s);
    for (const z of [a, c]) hgrBox(17.98, b, z - 0.1, 18.27, h + 0.1, z + 0.1 * 0 + (z === a ? 0.02 : 0.1), HC.steel);
    hgrBox(17.98, h - 0.02, a - 0.1, 18.27, h + 0.12, c + 0.1, HC.steel);
    hgrBox(17.86, b - 0.05, a, 18.24, b + 0.025, c, 0x8a90a0); // 敷居
    hgrBox(E.x1, b + 0.88, E.bz - 0.11, E.x1 + 0.025, b + 1.36, E.bz + 0.11, 0xd3d8e2);
    hgrBox(E.x1, h + 0.2, E.cz - 0.36, E.x1 + 0.05, h + 0.56, E.cz + 0.36, 0x10141e);
}
// 武器庫側(本体の頂点に混ぜる)
function hgrBuildElevator() {
    const E = ELV,
        H = HGR.arH,
        W = 0xdfe3ee;
    elvFront(0, H, W);
    hgrBox(E.x0, 0, E.z0, 18.0, H, E.z0 + 0.1, W, { seg: 0.9 });
    hgrBox(E.x0, 0, E.z1 - 0.1, 18.0, H, E.z1, W, { seg: 0.9 });
    for (const z of [E.z0, E.z1]) hgrBox(E.x1 - 0.1, 0, z - 0.05, E.x1 + 0.05, H, z + 0.05, HC.steel);
    hgrBox(E.x0, 0, E.z0 - 0.04, E.x1 + 0.04, 0.3, E.z0, HC.grey);
    hgrBox(E.x0, 0, E.z1, E.x1 + 0.04, 0.3, E.z1 + 0.04, HC.grey);
    // かごの窓から見える、階と階のあいだの壁(横の帯と灯り)
    hgrBox(18.0, H, E.z0, E.x1, E.y[1], E.z1, 0x6d7488, { seg: 1 });
    hgrBox(18.0, 9.4, E.z0, E.x1, E.y[2], E.z1, 0x6d7488, { seg: 1 });
    for (const y of [2.75, 3.6, 4.45, 8.0, 8.8, 9.55]) {
        hgrBox(17.96, y, E.z0 + 0.1, 18.0, y + 0.16, E.z1 - 0.1, 0x3a4256);
        hgrBox(17.95, y + 0.5, E.cz - 0.7, 18.0, y + 0.55, E.cz + 0.7, 0xfff1cf, { glow: true });
    }
    for (const h of SEC_HORNS) if (!h[6]) hgrHorn(h[0], h[1], h[2], h[3], h[4], h[5]);
    if (NL_XMAS) {
        hgrWreath(hgrFrame('x+', E.x1), E.cz, 3.65, 0.02, 0.4);
        hgrGarland([18.33, E.doorH + 0.15, 9.0], [18.33, E.doorH + 0.15, 11.0], 0.12, 0.09, 0.3);
    }
}
// ---- 屋上でもたばこを吸えるように(エレベーターの小屋の中は除く) ----
function cigOnRoof(p) {
    return (
        p.y > ELV.y[2] - 0.6 &&
        p.y < 14 &&
        p.x > 15.2 &&
        p.x < 30.2 &&
        p.z > -4.2 &&
        p.z < 14 &&
        !(p.x < 18.3 && p.z > ELV.z0 - 0.1 && p.z < ELV.z1 + 0.1)
    );
}
