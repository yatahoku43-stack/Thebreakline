const HQ = {
    Y: 5.2,
    T: 9.1,
    x0: 23.4,
    x1: 34,
    z0: 14,
    z1: 22,
    dx0: 27.7,
    dx1: 29.1,
    rx0: 27.2,
    rx1: 28.5,
    by: -28,
    bx: 46,
    bx1: 82,
    bz0: -0.2,
    bz1: 31.8,
    bh: 8,
    seg: 6,
    cz0: 14.5,
    cz1: 17.1,
};
// カードの読み取り機・差し口: [x, 高さ, z, 手前の向き, 名前]。6番はかごの中なので、高さはかごの床から
const HQ_SPOT = [
    [25.925, 6.4, 11.2, [-1, 0, 0]],
    null,
    [25.65, 6.21, -2.3, [0, 1, 0]],
    [26.225, 6.35, 17.0, [1, 0, 0]],
    [26.225, -26.85, 17.0, [1, 0, 0]],
    [26.225, 11.15, 17.0, [1, 0, 0]],
    [25.68, 1.72, 16.885, [-1, 0, 0]],
    [28.74, 11.2, 13.79, [0, 0, -1]],
];
const hq = {
    built: false,
    room: null,
    top: null,
    deep: null,
    shaft: null,
    inDeep: false,
    visitor: false,
    slot: null,
    slotCard: null,
    acts: [],
    led: [],
    door: { o: 0, hold: 0, p: [] },
    rd: { o: 0, hold: 0, p: null },
    seen: {},
    hiT: 0,
    alone: 0,
    hint: null,
    el: null,
    obs: [],
    obsB: [],
    arc: [],
    arcOn: null,
    lt: { on: 0, t: 0 },
    bank: [],
    bays: [],
    q: null,
    dim: null,
    lone: 0,
    t: 0,
    cards: [],
    cardM: {},
    pop: null,
    vend: 0,
};
function hqDeepAt(p) {
    return p.y < 3.5 && p.x > 22.9 && p.z > -1 && p.z < 33 && (p.y < -6 || lftIn(p));
}
function hqRoomAt(p) {
    return p.x > 22.9 && p.z > 13.95 && p.z < 22.5 && p.y > 4.9 && p.y < 8.6;
}
function lftIn(p) {
    return p.x > 23.4 && p.x < 25.85 && Math.abs(p.z - LF.cz) < 1.3 && Math.abs(p.y - lft.y) < 1.2;
}
function hqPass() {
    return isStaff() || hq.visitor;
} // コントロールセンターの扉を通れるか
function hqSlotOn() {
    return !!hq.slot;
} // 操作盤に管理者のカードが差さっているか
function hqMyCard() {
    return localIsAdmin ? 1 : localMod ? 3 : hq.visitor ? 2 : 0;
} // 1=管理者(ミニも同じ) 2=ビジター 3=モデレーター(扉と、屋上へのエレベーター)

// ---- 当たり判定(true=ふさがる / false=通れる / null=このあたりではない) ----
function hqBlocked(x, z, y) {
    if (hq.built && y < -6 && ark) {
        const a = arkBlocked(x, z, y);
        if (a !== null) return a;
    }
    if (!hq.built || x < 22.9 || y > 14) return null;
    const r = PLAYER_RADIUS * 0.9,
        inR = (a, b, c, d) => x >= a + r && x <= c - r && z >= b + r && z <= d - r,
        hit = (L) => L.some((o) => x > o[0] - r && x < o[2] + r && z > o[1] - r && z < o[3] + r);
    if (x < LF.x1 + r && z > 13.9 && z < LF.z1 + r) {
        const dz = Math.abs(z - LF.cz);
        if (x > LF.fx - r) return !(!lft.moving && Math.abs(y - lft.y) < 1.2 && lft.open > 0.75 && dz <= LF.dh - r);
        return !(Math.abs(y - lft.y) < 1.0 && x >= LF.bx + r && dz <= LF.hw - r);
    }
    if (y < -6) {
        const q = dpBlocked(x, z, y);
        if (q !== null) return q;
    }
    if (y < -6)
        return !(inR(LF.x1 - 1, HQ.cz0, HQ.bx + 1, HQ.cz1) || (inR(HQ.bx, HQ.bz0, HQ.bx1, HQ.bz1) && !hit(hq.obsB)));
    if (y < 4.9 || z < 13.0) return null;
    const top = y > 8.6,
        d = top ? hq.rd : hq.door,
        a = top ? HQ.rx0 : HQ.dx0,
        b = top ? HQ.rx1 : HQ.dx1;
    if (z < 13.49) return x >= a + r && x <= b - r ? false : null; // 床の表は壁の手前までふさいでいるので、扉の前だけはこちらで通す
    if (z < 14.1 + r) return !(d.o > 0.7 && x >= a + r && x <= b - r);
    return top ? !inR(LF.x1, 14.1, 29, 17.5) : !inR(HQ.x0, 14.1, HQ.x1, HQ.z1) || hit(hq.obs);
}
function hqGround(x, z, y) {
    if (hq.built && y < -6 && ark && arkAt({ x: x, y: y, z: z })) return arkGround(x, z, y);
    if (!hq.built || x < 22.9) return null;
    if (x < 26.0 && Math.abs(z - LF.cz) < 1.35 && Math.abs(y - lft.y) < 1.5) return lft.y;
    if (y < -6) return x > 81 ? dpGround(x, z, y) : HQ.by;
    if (y < 4.9 || y > 14 || z < (Math.abs(x - 28.4) < 1.3 ? 13.0 : 13.8)) return null;
    return y > 8.6 ? LF.y[2] : HQ.Y;
}

// ---- キーカード: 管理者とミニ管理者は同じ見た目。ビジターは白と緑 ----
function hqCardCanvas(kind) {
    if (kind === 3) return modCardCanvas();
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 486;
    const k = c.getContext('2d'),
        W = 768,
        H = 486,
        vis = kind === 2;
    const g = k.createLinearGradient(0, 0, W, H);
    if (vis) {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(1, '#dfe9e4');
    } else {
        g.addColorStop(0, '#0c0f18');
        g.addColorStop(0.55, '#1a2133');
        g.addColorStop(1, '#0a0c14');
    }
    k.fillStyle = g;
    k.fillRect(0, 0, W, H);
    k.save();
    k.globalAlpha = vis ? 0.07 : 0.1;
    k.strokeStyle = vis ? '#0d8f5a' : '#8fb4ff';
    k.lineWidth = 2;
    for (let i = -8; i < 26; i++)
        for (let j = 0; j < 7; j++) {
            const x = i * 46 + (j % 2) * 23,
                y = j * 80;
            k.beginPath();
            for (let q = 0; q < 7; q++) {
                const a = (q * Math.PI) / 3 + Math.PI / 6;
                k[q ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 27, y + Math.sin(a) * 27);
            }
            k.stroke();
        }
    k.restore();
    // 左の帯: 管理者は虹色のホログラム、ビジターは緑
    if (vis) {
        k.fillStyle = '#12a066';
        k.fillRect(0, 0, 118, H);
        k.fillStyle = '#0c7d4f';
        k.fillRect(118, 0, 10, H);
    } else {
        const h = k.createLinearGradient(0, 0, 60, H);
        ['#35e0ff', '#7a7bff', '#ff5fd2', '#ffb347', '#6dffb0', '#35e0ff'].forEach((q, i) => h.addColorStop(i / 5, q));
        k.fillStyle = h;
        k.fillRect(0, 0, 96, H);
        k.globalAlpha = 0.35;
        k.fillStyle = '#ffffff';
        for (let i = 0; i < 14; i++) {
            k.beginPath();
            k.moveTo(0, i * 40 - 20);
            k.lineTo(96, i * 40 - 70);
            k.lineTo(96, i * 40 - 58);
            k.lineTo(0, i * 40 - 8);
            k.fill();
        }
        k.globalAlpha = 1;
        k.fillStyle = '#f1c84a';
        k.fillRect(96, 0, 6, H);
    }
    // 首ひもの穴
    k.fillStyle = vis ? '#b8c6bf' : '#04060b';
    k.beginPath();
    k.ellipse(W / 2, 30, 46, 11, 0, 0, 7);
    k.fill();
    // ICチップ
    const cx = 160,
        cy = 170;
    const cg = k.createLinearGradient(cx, cy, cx + 104, cy + 80);
    cg.addColorStop(0, '#fff0b8');
    cg.addColorStop(0.5, '#e0ae3c');
    cg.addColorStop(1, '#9a701c');
    k.fillStyle = cg;
    k.fillRect(cx, cy, 104, 80);
    k.strokeStyle = 'rgba(70,45,5,0.7)';
    k.lineWidth = 4;
    k.strokeRect(cx + 32, cy + 20, 40, 40);
    for (const [a, b, d, e] of [
        [0, 27, 32, 27],
        [0, 54, 32, 54],
        [72, 27, 104, 27],
        [72, 54, 104, 54],
        [52, 0, 52, 20],
        [52, 60, 52, 80],
    ]) {
        k.beginPath();
        k.moveTo(cx + a, cy + b);
        k.lineTo(cx + d, cy + e);
        k.stroke();
    }
    // 紋章(六角+B)
    const ex = 640,
        ey = 210;
    k.fillStyle = vis ? '#12a066' : '#f1c84a';
    k.beginPath();
    for (let q = 0; q < 6; q++) {
        const a = (q * Math.PI) / 3 + Math.PI / 6;
        k[q ? 'lineTo' : 'moveTo'](ex + Math.cos(a) * 78, ey + Math.sin(a) * 78);
    }
    k.fill();
    k.fillStyle = vis ? '#ffffff' : '#10141f';
    k.font = '900 italic 96px sans-serif';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.fillText('B', ex - 4, ey + 4);
    k.textAlign = 'left';
    k.fillStyle = vis ? '#1c2b24' : '#eef3ff';
    k.font = '900 italic 58px sans-serif';
    k.fillText('BREAKLINE', 156, 104, 400);
    if (vis) {
        k.font = '900 92px sans-serif';
        k.fillStyle = '#0c7d4f';
        k.fillText('VISITOR', 156, 330, 560);
        k.font = '700 32px sans-serif';
        k.fillStyle = '#3d5148';
        k.fillText('コントロールセンター 入室用', 158, 404, 560);
    } else {
        k.font = '900 74px sans-serif';
        k.fillStyle = '#f1c84a';
        k.fillText('ADMIN KEY', 156, 326, 440);
        k.font = '700 30px monospace';
        k.fillStyle = '#8fb4ff';
        k.fillText('ALL ACCESS  /  LEVEL B', 158, 386, 420);
    }
    k.fillStyle = vis ? '#1c2b24' : '#dfe6f7';
    let bx = 156;
    for (let i = 0; bx < 700; i++) {
        const w = 2 + ((i * 7) % 5) * 2;
        k.fillRect(bx, 436, w, 34);
        bx += w + 3 + ((i * 5) % 4) * 2;
    }
    return c;
}
const HQ_CW = 0.15,
    HQ_CH = 0.095;
function hqCardMesh(kind) {
    // 角の丸い板。原点が真ん中、表が+z、上が+y(紋章の側が上)
    let P = hq.cardM[kind];
    if (!P) {
        const cv = hqCardCanvas(kind),
            t = new THREE.CanvasTexture(cv);
        t.anisotropy = 4;
        const w = HQ_CW / 2,
            h = HQ_CH / 2,
            r = 0.012,
            s = new THREE.Shape();
        s.moveTo(-w + r, -h);
        s.lineTo(w - r, -h);
        s.quadraticCurveTo(w, -h, w, -h + r);
        s.lineTo(w, h - r);
        s.quadraticCurveTo(w, h, w - r, h);
        s.lineTo(-w + r, h);
        s.quadraticCurveTo(-w, h, -w, h - r);
        s.lineTo(-w, -h + r);
        s.quadraticCurveTo(-w, -h, -w + r, -h);
        const f = new THREE.ShapeGeometry(s, 4),
            uv = f.attributes.uv,
            po = f.attributes.position;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / HQ_CW + 0.5, po.getY(i) / HQ_CH + 0.5);
        f.translate(0, 0, 0.0026);
        const b = f.clone();
        b.rotateY(Math.PI);
        P = hq.cardM[kind] = {
            cv: cv,
            f: f,
            b: b,
            e: new THREE.ExtrudeGeometry(s, { depth: 0.005, bevelEnabled: false, curveSegments: 4 }).translate(
                0,
                0,
                -0.0025
            ),
            m: new THREE.MeshBasicMaterial({ map: t, toneMapped: false }),
            em: new THREE.MeshBasicMaterial({ color: kind === 3 ? 0x1fc4de : kind === 2 ? 0xc3d2ca : 0xb8923a }),
        };
    }
    const g = new THREE.Group();
    for (const [a, m] of [
        [P.f, P.m],
        [P.b, P.m],
        [P.e, P.em],
    ]) {
        const q = new THREE.Mesh(a, m);
        q.userData.noMerge = true;
        q.raycast = () => {};
        g.add(q);
    }
    g.userData.hqKeep = true;
    return g;
}
// 受け取った時: 画面の下からカードの絵が出る
function hqCardPop(kind, title) {
    if (hq.pop) hq.pop.remove();
    const e = document.createElement('div');
    e.className = 'hq-pop';
    const c = document.createElement('canvas'),
        s = (hqCardMesh(kind), hq.cardM[kind].cv);
    c.width = s.width;
    c.height = s.height;
    c.getContext('2d').drawImage(s, 0, 0);
    e.appendChild(c);
    const t = document.createElement('div');
    t.textContent = title;
    e.appendChild(t);
    document.body.appendChild(e);
    hq.pop = e;
    setTimeout(() => {
        if (hq.pop === e) hq.pop = null;
        e.remove();
    }, 3800);
}
function hqGive(on, from) {
    // 管理者からの合図(管理者だけが書ける通り道で届く)。覚えるのはこのページを閉じるまで
    const was = hq.visitor;
    hq.visitor = !!on;
    if (on) {
        hqCardPop(2, 'ビジターキーカードを受け取りました');
        showAdminToast('コントロールセンターの扉でかざすと入れます', from + ' から ビジターキーカード');
    } else if (was) showAdminToast('ビジターキーカードを返しました', from + ' より');
}

// ---- カードを使う動き(差す ins / 抜く rem / かざす tap) ----
const HQ_ACT = {
    tap: { d: 1.15, ev: 0.44, a: 0.38, b: 0.74 },
    ins: { d: 1.45, ev: 0.66, a: 0.4, b: 1.0 },
    rem: { d: 1.25, ev: 0.46, a: 0.4, b: 0.82 },
    pull: { d: 1.7, ev: 0.74, a: 0.44, b: 1.15 },
};
function hqBusy() {
    return hq.acts.some((a) => a.mesh === player);
}
function hqModOk(spot, go) {
    return (spot === 3 || spot === 5 || spot === 6 || spot === 7) && go !== 0;
} // モデレーターのカードが使える所(2階と屋上の行き来だけ)
function hqDo(kind, spot, go) {
    if (hqBusy() || pvp.isDown) return;
    const cd = hqMyCard() || ((spot === 9 || spot === 10) && dpOk(spot, 0) ? 2 : 0);
    if (!cd) {
        hqLed(spot, -1);
        hqSnd('deny', hqSpotPos(spot));
        lobbyDrinkToast('キーカードを持っていません');
        return;
    }
    const ok = spot >= 8 ? dpOk(spot, cd) : cd === 1 || spot === 0 || (cd === 3 && kind === 'tap' && hqModOk(spot, go));
    hqActAdd(player, localPlayerId, kind, spot, ok, cd, go === undefined ? -1 : go);
    broadcastEvent('hq', null, { hq: [kind, spot, ok ? 1 : 0, cd, go === undefined ? -1 : go].join(',') });
}
function hqActAdd(mesh, id, kind, spot, ok, cd, go) {
    hq.acts = hq.acts.filter((a) => {
        if (a.mesh !== mesh) return true;
        hqActEnd(a);
        return false;
    });
    const a = {
        mesh: mesh,
        id: id,
        kind: kind,
        spot: spot,
        ok: ok,
        cd: cd,
        go: go,
        t: 0,
        fired: false,
        card: hqCardMesh(cd),
    };
    a.card.visible = false;
    lobbyGroup.add(a.card);
    hq.acts.push(a);
    mesh.userData.hqA = a;
}
function hqActEnd(a) {
    lobbyGroup.remove(a.card);
    if (a.mesh.userData.hqA === a) a.mesh.userData.hqA = null;
}
