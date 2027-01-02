// 開封の演出
// 1つ分 = bxUnit(種類, 中身)。見た目は全部 pose(秒) だけで決まるので、自分の画面も、ほかの人の画面も同じ動きになる
// 0〜0.45 出てくる / 〜1.5 ロックを外す・テープを切る・破る・ひねる / 〜2.5 ゆらゆら / 〜2.9 開く / 〜3.5 カードが出る
const BX_T = { act: 0.45, wob: 1.5, open: 2.5, card: 2.68, end: 3.5 };
var bx = { R: [], m: null, geo: {} };
function bxMats() {
    if (bx.m) return bx.m;
    const e = revolverStudioEnvMap(),
        M = (c, r, m, k) =>
            new THREE.MeshStandardMaterial({
                color: c,
                roughness: r,
                metalness: m,
                envMap: e,
                envMapIntensity: k === undefined ? 0.7 : k,
            }),
        T = (w, h, f) => {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            f(c.getContext('2d'), w, h);
            const t = new THREE.CanvasTexture(c);
            t.encoding = THREE.sRGBEncoding;
            t.anisotropy = 4;
            return t;
        };
    const pack = T(256, 360, (k, w, h) => {
        const g = k.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#ff5aa8');
        g.addColorStop(0.5, '#8a3df0');
        g.addColorStop(1, '#2f7bff');
        k.fillStyle = g;
        k.fillRect(0, 0, w, h);
        k.globalAlpha = 0.16;
        k.fillStyle = '#fff';
        for (let i = -6; i < 8; i += 2) {
            k.beginPath();
            k.moveTo(i * 40, 0);
            k.lineTo(i * 40 + 34, 0);
            k.lineTo(i * 40 + 174, h);
            k.lineTo(i * 40 + 140, h);
            k.fill();
        }
        k.globalAlpha = 1;
        k.textAlign = 'center';
        k.fillStyle = '#fff';
        k.font = '900 42px system-ui, sans-serif';
        k.fillText('EMOTE', w / 2, 74);
        k.font = '800 20px system-ui, sans-serif';
        k.fillText('CARD PACK', w / 2, 102);
        k.strokeStyle = '#fff';
        k.lineCap = 'round';
        k.lineWidth = 15;
        k.beginPath();
        k.arc(w / 2, 160, 20, 0, 7);
        k.fill();
        k.beginPath();
        k.moveTo(w / 2, 190);
        k.lineTo(w / 2, 250);
        k.moveTo(w / 2, 200);
        k.lineTo(w / 2 - 44, 166);
        k.lineTo(w / 2 - 50, 130);
        k.moveTo(w / 2, 200);
        k.lineTo(w / 2 + 44, 166);
        k.lineTo(w / 2 + 50, 130);
        k.moveTo(w / 2, 250);
        k.lineTo(w / 2 - 30, 306);
        k.moveTo(w / 2, 250);
        k.lineTo(w / 2 + 30, 306);
        k.stroke();
    });
    const wrap = T(512, 300, (k, w, h) => {
        k.fillStyle = '#c99358';
        k.fillRect(0, 0, w, h);
        k.fillStyle = 'rgba(90,50,15,0.10)';
        for (let i = 0; i < w; i += 7) k.fillRect(i, 0, 2, h);
        const C = ['c1', 'r4', 'l3', 'm1'];
        C.forEach((c, i) => {
            k.save();
            k.translate(74 + i * 122, 118);
            k.rotate((i - 1.5) * 0.09);
            k.fillStyle = '#fff';
            k.fillRect(-50, -50, 100, 100);
            k.drawImage(boxWrapCanvas(c), -44, -44, 88, 88);
            k.restore();
        });
        k.fillStyle = '#4a2a0c';
        k.font = '900 54px system-ui, sans-serif';
        k.textAlign = 'center';
        k.fillText('WRAP BOX', w / 2, 246);
    });
    return (bx.m = {
        dark: M(0x283042, 0.42, 0.55, 0.9),
        rib: M(0x3a465e, 0.38, 0.6, 0.9),
        steel: M(0xb7c2d4, 0.25, 0.85, 1),
        gold: M(0xffc65a, 0.24, 0.85, 1.15),
        foam: M(0x14171f, 0.95, 0, 0.1),
        cyan: new THREE.MeshBasicMaterial({ color: 0x4fe3ff, toneMapped: false }),
        red: new THREE.MeshBasicMaterial({ color: 0xff3b46, toneMapped: false }),
        green: new THREE.MeshBasicMaterial({ color: 0x5dff8a, toneMapped: false }),
        card: M(0xc99358, 0.9, 0, 0.3),
        cardIn: M(0x9d6c38, 0.95, 0, 0.2),
        wrap: new THREE.MeshStandardMaterial({
            map: wrap,
            roughness: 0.9,
            metalness: 0,
            envMap: e,
            envMapIntensity: 0.3,
        }),
        tape: M(0xe9dcae, 0.35, 0, 0.8),
        slit: new THREE.MeshBasicMaterial({ color: 0x1c0f04 }),
        yel: M(0xffc21a, 0.45, 0, 0.6),
        blk: M(0x1a1c22, 0.6, 0.1, 0.5),
        foil: new THREE.MeshStandardMaterial({
            map: pack,
            roughness: 0.28,
            metalness: 0.35,
            envMap: e,
            envMapIntensity: 0.9,
            side: THREE.DoubleSide,
        }),
        foilB: M(0xcfd6e6, 0.25, 0.8, 1),
        capA: M(0x29c46a, 0.22, 0.05, 0.9),
        capB: new THREE.MeshStandardMaterial({
            color: 0xe9fbff,
            roughness: 0.08,
            metalness: 0,
            envMap: e,
            envMapIntensity: 1.2,
            transparent: true,
            opacity: 0.38,
            depthWrite: false,
            side: THREE.DoubleSide,
        }),
        capR: M(0xf4f7fb, 0.3, 0.1, 0.9),
        capI: M(0x12301f, 0.9, 0, 0.1),
    });
}

function bxGeo(k, f) {
    return bx.geo[k] || (bx.geo[k] = f());
}

function bxBar(w, h, d, r) {
    return bxGeo('b' + [w, h, d, r], () => {
        const s = new THREE.Shape(),
            x = w / 2 - r,
            y = d / 2 - r;
        s.absarc(x, y, r, 0, Math.PI / 2);
        s.absarc(-x, y, r, Math.PI / 2, Math.PI);
        s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
        s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
        const b = Math.min(0.035, h * 0.3),
            g = new THREE.ExtrudeGeometry(s, {
                depth: h - b * 2,
                bevelEnabled: true,
                bevelThickness: b,
                bevelSize: b,
                bevelOffset: -b,
                bevelSegments: 3,
                curveSegments: 6,
            });
        g.rotateX(-Math.PI / 2);
        g.translate(0, b, 0);
        return g;
    });
} // 角の丸い箱(底が y=0)

function bxS(t, a, b) {
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
}

function bxModel(k) {
    const g = new THREE.Group(),
        M = bxMats(),
        A = (geo, m, x, y, z, p) => {
            const q = new THREE.Mesh(geo, m);
            q.position.set(x || 0, y || 0, z || 0);
            (p || g).add(q);
            return q;
        },
        B = (w, h, d, m, x, y, z, p) =>
            A(
                bxGeo('q' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)),
                m,
                x,
                y,
                z,
                p
            ),
        G = (x, y, z, p) => {
            const q = new THREE.Group();
            q.position.set(x, y, z);
            (p || g).add(q);
            return q;
        };
    let act,
        op,
        top = 0.4;
    if (k === 's') {
        // 銃のケース。南京錠と留め金
        A(bxBar(1.36, 0.27, 0.82, 0.09), M.dark);
        A(bxBar(1.24, 0.02, 0.7, 0.06), M.foam, 0, 0.262, 0);
        const L = G(0, 0.28, -0.39);
        A(bxBar(1.36, 0.19, 0.82, 0.09), M.dark, 0, 0, 0.39, L);
        for (const x of [-0.42, 0.42]) {
            A(bxBar(0.16, 0.285, 0.86, 0.05), M.rib, x, -0.008, 0);
            A(bxBar(0.16, 0.205, 0.86, 0.05), M.rib, x, 0, 0.39, L);
        }
        for (const x of [-0.62, 0.62])
            for (const z of [-0.35, 0.35]) {
                A(bxBar(0.17, 0.1, 0.17, 0.05), M.steel, x, -0.012, z);
                A(bxBar(0.17, 0.1, 0.17, 0.05), M.steel, x, 0.105, z + 0.39, L);
            }
        B(0.5, 0.018, 0.012, M.cyan, 0, 0.05, 0.415);
        B(0.7, 0.012, 0.03, M.cyan, 0, 0.196, 0.39, L);
        const hd = A(
            bxGeo('hd', () => new THREE.TorusGeometry(0.13, 0.026, 10, 24, Math.PI)),
            M.blk,
            0,
            0.12,
            0.42
        );
        hd.rotation.x = Math.PI * 0.62;
        hd.scale.x = 1.3;
        const la = [-1, 1].map((s) => {
                const q = G(s * 0.42, 0.33, 0.445);
                B(0.11, 0.17, 0.03, M.steel, 0, -0.07, 0, q);
                return q;
            }),
            lk = G(0, 0.26, 0.475),
            bd = A(bxBar(0.17, 0.14, 0.07, 0.03), M.gold, 0, -0.1, 0, lk),
            led = A(
                bxGeo('led', () => new THREE.SphereGeometry(0.018, 12, 8)),
                M.red,
                0,
                -0.03,
                0.045,
                lk
            ),
            sh = A(
                bxGeo('sh', () => new THREE.TorusGeometry(0.05, 0.014, 10, 20, Math.PI)),
                M.steel,
                0,
                0.035,
                0,
                lk
            );
        void bd;
        act = (t) => {
            const a = bxS(t, 0.15, 0.35),
                b = bxS(t, 0.4, 0.55),
                f = Math.max(0, t - 0.6);
            led.material = a > 0.5 ? M.green : M.red;
            sh.position.y = 0.035 + b * 0.05;
            sh.rotation.y = b * 0.9;
            lk.position.set(f * 0.25, 0.26 - f * f * 5.2 + f * 0.3, 0.475 + f * 0.9);
            lk.rotation.set(f * 4, 0, -f * 5);
            lk.visible = f < 0.6;
            la.forEach((q, i) => {
                q.rotation.x = -2.5 * bxS(t, 0.55 + i * 0.16, 0.72 + i * 0.16);
            });
        };
        op = (o) => {
            L.rotation.x = -1.85 * o;
        };
    } else if (k === 'w') {
        // 段ボール。カッターでテープを切る
        const W = 1.0,
            H = 0.56,
            D = 0.72,
            t = 0.02;
        B(W, t, D, M.card, 0, t / 2, 0);
        A(
            bxGeo('wf', () => new THREE.BoxGeometry(W, H, t)),
            [M.card, M.card, M.card, M.card, M.wrap, M.cardIn],
            0,
            H / 2,
            D / 2
        );
        A(
            bxGeo('wf', () => 0),
            [M.card, M.card, M.card, M.card, M.cardIn, M.card],
            0,
            H / 2,
            -D / 2
        );
        for (const s of [-1, 1]) B(t, H, D, M.card, (s * W) / 2, H / 2, 0);
        const sf = [-1, 1].map((s) => {
                const q = G((s * W) / 2, H - 0.012, 0);
                B(0.34, 0.012, D - 0.02, M.cardIn, -s * 0.17, 0, 0, q);
                return q;
            }),
            lf = [-1, 1].map((s) => {
                const q = G(0, H, (s * D) / 2);
                B(W, 0.014, D / 2, M.card, 0, 0.004, (-s * D) / 4, q);
                B(W, 0.006, 0.07, M.tape, 0, 0.015, -s * (D / 2 - 0.035), q);
                return q;
            });
        for (const s of [-1, 1]) B(0.006, 0.12, 0.14, M.tape, s * (W / 2 + 0.013), H - 0.05, 0);
        const sl = B(1, 0.004, 0.016, M.slit, 0, H + 0.02, 0),
            ct = G(0, H, 0),
            h = G(0, 0, 0, ct);
        h.rotation.z = -0.75;
        A(bxBar(0.36, 0.05, 0.075, 0.03), M.yel, 0.3, 0, 0, h);
        A(bxBar(0.16, 0.056, 0.06, 0.02), M.blk, 0.3, -0.002, 0, h);
        B(0.16, 0.012, 0.05, M.steel, 0.07, 0.026, 0, h);
        act = (t) => {
            const c = bxS(t, 0.22, 0.85),
                i = bxS(t, 0, 0.2),
                o = bxS(t, 0.88, 1.05);
            sl.visible = c > 0.001;
            sl.scale.x = Math.max(0.001, c);
            sl.position.x = -0.5 + c / 2;
            ct.visible = t > 0.001 && t < 1.05;
            ct.position.set(-0.5 + c, H + (1 - i) * 0.55 + o * 0.6, o * 0.2);
        };
        op = (o) => {
            const a = bxS(o, 0, 0.75),
                b = bxS(o, 0.25, 1);
            lf.forEach((q, i) => {
                q.rotation.x = (i ? 1 : -1) * 2.35 * a;
            });
            sf.forEach((q, i) => {
                q.rotation.z = (i ? -1 : 1) * 2.2 * b;
            });
            sl.visible = sl.visible && o < 0.05;
        };
        top = 0.35;
    } else if (k === 'e') {
        // アルミの袋。上を破る
        const W = 0.66,
            H = 0.92,
            geo = (s) =>
                bxGeo('pk' + s, () => {
                    const q = new THREE.PlaneGeometry(W, H, 20, 26),
                        p = q.attributes.position;
                    for (let i = 0; i < p.count; i++) {
                        const u = (p.getX(i) / W) * 2,
                            v = (p.getY(i) / H) * 2;
                        p.setZ(
                            i,
                            s *
                                0.075 *
                                (1 - Math.pow(u, 4)) *
                                (1 - Math.pow(v, 6)) *
                                (1 + 0.06 * Math.sin(u * 9 + v * 4))
                        );
                    }
                    q.computeVertexNormals();
                    return q;
                });
        A(geo(1), M.foil, 0, H / 2 + 0.06, 0);
        A(geo(-1), M.foilB, 0, H / 2 + 0.06, 0).material = M.foil;
        const zig = bxGeo('zig', () => {
                const s = new THREE.Shape(),
                    n = 16;
                s.moveTo(-W / 2, 0);
                s.lineTo(W / 2, 0);
                s.lineTo(W / 2, 0.06);
                for (let i = 0; i <= n; i++) s.lineTo(W / 2 - (W * i) / n, 0.06 + (i % 2 ? 0.022 : 0));
                return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false });
            }),
            bt = A(zig, M.foilB, 0, 0.065, -0.004);
        bt.rotation.z = Math.PI;
        const tp = G(W / 2, H + 0.055, 0);
        A(zig, M.foilB, -W / 2, 0, -0.004, tp);
        act = (t) => {
            const a = bxS(t, 0.25, 0.75),
                f = Math.max(0, t - 0.75);
            tp.rotation.z = -a * 1.9 - f * 4;
            tp.position.set(W / 2 + f * 0.9, H + 0.055 + f * 0.5 - f * f * 4, a * 0.05 + f * 0.4);
            tp.visible = f < 0.8;
        };
        op = (o) => {
            g.userData.drop = o;
        };
        top = 0.55;
    } else {
        // カプセル。ひねって割る
        const r = 0.4,
            hemi = (s) =>
                bxGeo(
                    'he' + s,
                    () => new THREE.SphereGeometry(r, 40, 18, 0, 6.2832, s > 0 ? 0 : Math.PI / 2, Math.PI / 2)
                ),
            c = G(0, r + 0.02, 0);
        A(hemi(-1), M.capA, 0, 0, 0, c);
        const inn = A(
            bxGeo('ci', () => new THREE.CircleGeometry(r * 0.96, 40)),
            M.capI,
            0,
            -0.01,
            0,
            c
        );
        inn.rotation.x = -Math.PI / 2;
        const u = G(0, 0, 0, c),
            d = A(hemi(1), M.capB, 0, 0, 0, u);
        d.renderOrder = 3;
        const rg = (y, p, m) => {
            const q = A(
                bxGeo('cr', () => new THREE.TorusGeometry(r + 0.005, 0.022, 10, 48)),
                m,
                0,
                y,
                0,
                p
            );
            q.rotation.x = Math.PI / 2;
            return q;
        };
        rg(0.018, u, M.capR);
        rg(-0.022, c, M.capR);
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 6.2832;
            B(0.05, 0.035, 0.02, M.capR, Math.sin(a) * (r + 0.02), 0.02, Math.cos(a) * (r + 0.02), u).rotation.y = a;
        }
        const ball = A(
            bxGeo('cb', () => new THREE.DodecahedronGeometry(0.14, 0)),
            M.gold,
            0,
            0.1,
            0,
            c
        );
        act = (t) => {
            u.rotation.y = bxS(t, 0.2, 0.55) * 1.3 + bxS(t, 0.6, 0.95) * 1.6;
            u.position.y = bxS(t, 0.2, 0.95) * 0.03;
            ball.rotation.set(t * 2, t * 3, 0);
        };
        op = (o) => {
            u.position.set(-0.12 * o, 0.03 + Math.sin(o * 2.2) * 0.45, -0.5 * o);
            u.rotation.x = -1.9 * o;
            ball.scale.setScalar(Math.max(0.001, 1 - o));
            ball.visible = o < 0.95;
        };
        top = 0.45;
    }
    act(0);
    op(0);
    g.userData.act = act;
    g.userData.op = op;
    g.userData.top = top;
    g.userData.noCull = true;
    return g;
}

// 出てくるカード(正方形)。左上にレアリティ、右上にどの武器用か
function bxCard(id) {
    const W = 384,
        it = boxItem(id),
        R = BOX_RAR[it.rar],
        c = document.createElement('canvas');
    c.width = c.height = W;
    const k = c.getContext('2d'),
        t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    const F = (s) => '900 ' + s + 'px system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif',
        rr = (x, y, w, h, r) => {
            k.beginPath();
            k.moveTo(x + r, y);
            k.arcTo(x + w, y, x + w, y + h, r);
            k.arcTo(x + w, y + h, x, y + h, r);
            k.arcTo(x, y + h, x, y, r);
            k.arcTo(x, y, x + w, y, r);
            k.closePath();
        };
    const ph = it.k === 's' && weaponPhotoIcons && weaponPhotoIcons[it.w];
    const im = (src) => {
            const i = new Image();
            i.onload = () => {
                i.ok = true;
                draw();
            };
            i.src = src;
            return i;
        },
        svg = (s) =>
            im(
                'data:image/svg+xml;charset=utf-8,' +
                    encodeURIComponent(
                        '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 ' + s + '</svg>'
                    )
            ),
        ic = WEAPON_SLOT_ICONS[it.w],
        mark = it.k === 's' && ic ? svg('64 64">' + ic.replace(/currentColor/g, '#fff')) : null;
    var art = it.k === 's' ? (ph ? im(ph) : mark) : it.k === 'w' ? null : svg('100 100">' + boxSvg(it));
    if (it.k === 's')
        wskPhoto(id, (u) => {
            art = im(u);
        }); // 写真があるとすぐ呼ばれるので、im と art より後に置く
    function draw() {
        const g = k.createLinearGradient(0, 0, 0, W);
        g.addColorStop(0, R.c);
        g.addColorStop(1, R.d);
        k.fillStyle = '#fff';
        k.fillRect(0, 0, W, W);
        k.fillStyle = g;
        k.fillRect(11, 11, W - 22, W - 22);
        const q = k.createRadialGradient(W / 2, 168, 10, W / 2, 168, 190);
        q.addColorStop(0, 'rgba(255,255,255,0.55)');
        q.addColorStop(1, 'rgba(255,255,255,0)');
        k.fillStyle = q;
        k.fillRect(11, 11, W - 22, W - 22);
        if (it.k === 'w') {
            k.lineWidth = 8;
            k.strokeStyle = '#fff';
            rr(99, 70, 186, 186, 18);
            k.stroke();
            k.save();
            k.clip();
            k.drawImage(boxWrapCanvas(it.rar + (it.i + 1)), 99, 70, 186, 186);
            k.restore();
        } else if (art && art.ok) {
            if (ph) {
                const w = 318,
                    h = w / (art.width / art.height || 1.6);
                k.save();
                k.shadowColor = 'rgba(0,0,0,0.5)';
                k.shadowBlur = 14;
                k.shadowOffsetY = 6;
                k.drawImage(art, (W - w) / 2, 172 - h / 2, w, h);
                k.restore();
            } else k.drawImage(art, 92, 62, 200, 200);
        }
        k.textAlign = 'left';
        k.textBaseline = 'middle';
        k.font = F(25);
        k.fillStyle = 'rgba(0,0,0,0.5)';
        rr(24, 24, k.measureText(R.n).width + 26, 42, 12);
        k.fill();
        k.fillStyle = R.c;
        k.fillText(R.n, 37, 46);
        if (mark && mark.ok) {
            k.fillStyle = 'rgba(0,0,0,0.5)';
            rr(W - 96, 24, 72, 58, 12);
            k.fill();
            k.drawImage(mark, W - 88, 25, 56, 56);
        }
        k.fillStyle = 'rgba(6,8,24,0.74)';
        k.fillRect(11, 276, W - 22, W - 287);
        k.textAlign = 'center';
        k.fillStyle = '#fff';
        let s = 44;
        do {
            k.font = F(s);
        } while (k.measureText(it.n).width > W - 50 && --s > 18);
        k.fillText(it.n, W / 2, 308);
        k.font = F(22);
        k.fillStyle = 'rgba(255,255,255,0.85)';
        k.fillText(it.k === 's' ? WEAPON_DISPLAY_NAME[it.w] || '' : BOX_TYPE[it.k], W / 2, 347);
        t.needsUpdate = true;
    }
    draw();
    return t;
}

function bxGlowTex() {
    return (
        bx.glow ||
        (bx.glow = (() => {
            const S = 128,
                c = document.createElement('canvas');
            c.width = c.height = S;
            const k = c.getContext('2d');
            k.fillStyle = '#000';
            k.fillRect(0, 0, S, S);
            const g = k.createRadialGradient(64, 64, 0, 64, 64, 64);
            g.addColorStop(0, '#fff');
            g.addColorStop(0.25, '#777');
            g.addColorStop(0.6, '#1a1a1a');
            g.addColorStop(1, '#000');
            k.fillStyle = g;
            k.fillRect(0, 0, S, S);
            return new THREE.CanvasTexture(c);
        })())
    );
}

function bxRayTex() {
    return (
        bx.ray ||
        (bx.ray = (() => {
            const S = 256,
                c = document.createElement('canvas');
            c.width = c.height = S;
            const k = c.getContext('2d'),
                im = k.createImageData(S, S);
            for (let y = 0; y < S; y++)
                for (let x = 0; x < S; x++) {
                    const u = (x - 127.5) / 128,
                        v = (y - 127.5) / 128,
                        r = Math.hypot(u, v),
                        a = Math.atan2(v, u),
                        q =
                            Math.max(0, 1 - r) *
                            Math.pow(0.5 + 0.5 * Math.sin(a * 12) * Math.sin(a * 5 + 1), 3) *
                            230 *
                            Math.min(1, r * 5),
                        o = (y * S + x) * 4;
                    im.data[o] = im.data[o + 1] = im.data[o + 2] = q;
                    im.data[o + 3] = 255;
                }
            k.putImageData(im, 0, 0);
            return new THREE.CanvasTexture(c);
        })())
    );
}

// 1つ分。g の下端が床、真ん中が x=0
function bxUnit(kind, id) {
    const g = new THREE.Group(),
        body = new THREE.Group(),
        m = bxModel(kind),
        it = boxItem(id),
        R = BOX_RAR[it.rar],
        hi = it.rar === 'l' || it.rar === 'm',
        own = [];
    body.add(m);
    g.add(body);
    const add = (w, h, map, o) => {
            const q = new THREE.Mesh(
                bxGeo('pl', () => new THREE.PlaneGeometry(1, 1)),
                new THREE.MeshBasicMaterial(Object.assign({ map, toneMapped: false }, o))
            );
            q.scale.set(w, h, 1);
            own.push(q.material);
            return q;
        },
        L = {
            blending: THREE.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            color: R.x,
        };
    const ray = add(2.4, 2.4, bxRayTex(), L),
        gl = add(1.6, 1.6, bxGlowTex(), L),
        in2 = add(1.3, 0.9, bxGlowTex(), L),
        tex = bxCard(id),
        cg = new THREE.Group(),
        cd = add(0.74, 0.74, tex, {}),
        bk = add(0.74, 0.74, tex, {});
    bk.rotation.y = Math.PI;
    bk.position.z = -0.006; // 裏からも、同じ絵が正しい向きで読める
    cg.add(cd, bk);
    g.add(ray, gl, cg);
    body.add(in2);
    in2.position.set(0, m.userData.top + 0.12, 0.05);
    const N = hi ? 46 : 22,
        sp = new THREE.InstancedMesh(
            bxGeo('sp', () => new THREE.PlaneGeometry(0.035, 0.05)),
            new THREE.MeshBasicMaterial({ color: R.x, side: THREE.DoubleSide, toneMapped: false }),
            N
        );
    own.push(sp.material);
    sp.frustumCulled = false;
    g.add(sp);
    const S = [];
    for (let i = 0; i < N; i++) {
        const a = Math.random() * 6.2832,
            v = 0.5 + Math.random() * 1.1;
        S.push([
            Math.cos(a) * v,
            1.5 + Math.random() * 1.7,
            Math.sin(a) * v * 0.7,
            Math.random() * 6,
            4 + Math.random() * 9,
        ]);
    }
    const ob = new THREE.Object3D();
    g.traverse((o) => {
        o.userData.noCull = true;
        o.raycast = () => {};
    });
    g.userData.pose = (t, multi, sd) => {
        // multi = まとめて開けた時。箱は消えて、カードだけが残る。sd = 見ている側(1 表 / -1 裏。光をいつもカードの後ろに置く)
        const p = Math.min(1, t / BX_T.act),
            bo = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2),
            a = t - BX_T.act,
            w = bxS(t, BX_T.wob, BX_T.wob + 0.2) * (1 - bxS(t, BX_T.open - 0.05, BX_T.open + 0.05)),
            wv = t - BX_T.wob,
            o = bxS(t, BX_T.open, BX_T.open + 0.4),
            c = Math.min(1, Math.max(0, (t - BX_T.card) / (BX_T.end - BX_T.card))),
            ce = 1 - Math.pow(1 - c, 3),
            out = multi ? bxS(t, BX_T.end - 0.3, BX_T.end + 0.3) : 0;
        m.userData.act(Math.max(0, a));
        m.userData.op(o);
        const dr = m.userData.drop || 0;
        body.visible = out < 1;
        body.scale.setScalar(Math.max(0.001, bo * (1 - out) * (multi ? 0.62 : 1)));
        body.rotation.set(
            0.1 * (1 - o) + 0,
            -0.35 + 0.3 * bxS(t, 0.3, 1.2) + (1 - p) * 1.5,
            Math.sin(wv * 11) * 0.11 * w * (0.6 + wv * 0.7)
        );
        body.position.set(
            Math.sin(wv * 11 + 0.6) * 0.03 * w,
            (1 - p) * 0.5 +
                Math.abs(Math.sin(wv * 11)) * 0.035 * w -
                ce * (multi ? 0.1 : 0.28) -
                dr * 0.1 +
                Math.sin(t * 1.8) * 0.012,
            -ce * 0.25
        );
        const leak = 0.25 * w * (0.6 + 0.4 * Math.sin(wv * 22)) + o * (1 - ce * 0.55);
        in2.visible = leak > 0.01;
        in2.material.color.setHex(R.x).multiplyScalar(Math.min(1, leak));
        cg.visible = c > 0;
        const y0 = m.userData.top * 0.6,
            y1 = multi ? 0.55 : 1.08,
            yy =
                y0 +
                (y1 - y0) * ce +
                Math.sin(ce * Math.PI) * 0.12 +
                (c >= 1 ? Math.sin((t - BX_T.end) * 1.7) * 0.02 : 0);
        const pk = kind === 'e',
            pc = bxS(c, 0.3, 1); // カードパックは、袋の中からまっすぐ上がってから回る
        cg.position.set(0, yy, pk ? pc * 0.37 : 0.12 + ce * 0.25);
        cg.scale.setScalar(pk ? 0.84 + 0.16 * pc : 0.15 + 0.85 * ce + Math.sin(Math.min(1, c) * Math.PI) * 0.15);
        cg.rotation.set(
            0,
            (1 - (pk ? pc : ce)) * (pk && pc <= 0 ? 0 : 1) * Math.PI * (hi ? 6 : 4) +
                (c >= 1 ? Math.sin((t - BX_T.end) * 1.1) * 0.16 : 0),
            0
        );
        {
            const z = cg.position.z - 0.07 * (sd || 1);
            ray.position.set(0, yy, z);
            gl.position.set(0, yy, z);
        }
        ray.rotation.z = t * 0.35;
        const e = ce * (hi ? 1 : 0.55);
        ray.visible = gl.visible = e > 0.01;
        ray.material.color.setHex(R.x).multiplyScalar(e * 0.9);
        gl.material.color.setHex(R.x).multiplyScalar(e * 0.8 + Math.max(0, 1 - Math.abs(t - BX_T.card - 0.12) * 5));
        const u = t - BX_T.open - 0.08;
        sp.visible = u > 0 && u < 2.2;
        if (sp.visible) {
            for (let i = 0; i < N; i++) {
                const q = S[i];
                ob.position.set(q[0] * u, 0.4 + q[1] * u - 2.1 * u * u, q[2] * u + 0.1);
                ob.rotation.set(q[3] + u * q[4], u * q[4] * 0.7, q[3]);
                ob.scale.setScalar(Math.max(0.001, 1 - u / 2.2));
                ob.updateMatrix();
                sp.setMatrixAt(i, ob.matrix);
            }
            sp.instanceMatrix.needsUpdate = true;
        }
    };
    g.userData.free = () => {
        tex.dispose();
        own.forEach((q) => q.dispose());
        sp.dispose && sp.dispose();
    };
    g.userData.hi = hi;
    g.userData.pose(0);
    return g;
}

// 音。k = 'pop' 'act' 'wob' 'open'、v = 大きさ(ほかの人の分は遠いほど小さい)
function bxSnd(k, kind, hi, v) {
    if (!gunAudio.ctx || !gunAudio.dry || v < 0.02) return;
    const c = gunAudio.ctx,
        t0 = c.currentTime + 0.01,
        tone = (ty, f0, f1, at, d, a) => {
            const o = c.createOscillator(),
                g = c.createGain();
            o.type = ty;
            o.frequency.setValueAtTime(f0, t0 + at);
            o.frequency.exponentialRampToValueAtTime(f1, t0 + at + d);
            g.gain.setValueAtTime(0.0001, t0 + at);
            g.gain.exponentialRampToValueAtTime(a * v, t0 + at + 0.006);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + d);
            o.connect(g);
            g.connect(gunAudio.dry);
            o.start(t0 + at);
            o.stop(t0 + at + d + 0.03);
        };
    if (!bx.nz || bx.nz.sampleRate !== c.sampleRate) {
        bx.nz = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const d = bx.nz.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const nz = (f0, f1, q, at, d, a) => {
        const s = c.createBufferSource(),
            b = c.createBiquadFilter(),
            g = c.createGain();
        s.buffer = bx.nz;
        b.type = 'bandpass';
        b.Q.value = q;
        b.frequency.setValueAtTime(f0, t0 + at);
        b.frequency.exponentialRampToValueAtTime(f1, t0 + at + d);
        g.gain.setValueAtTime(0.0001, t0 + at);
        g.gain.exponentialRampToValueAtTime(a * v, t0 + at + d * 0.15);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + d);
        s.connect(b);
        b.connect(g);
        g.connect(gunAudio.dry);
        s.start(t0 + at, Math.random() * 0.2);
        s.stop(t0 + at + d + 0.02);
    };
    if (k === 'pop') {
        tone('sine', 180, 420, 0, 0.16, 0.16);
        nz(500, 1600, 0.8, 0, 0.2, 0.08);
    } else if (k === 'act') {
        if (kind === 's') {
            tone('square', 1900, 1900, 0.15, 0.05, 0.03);
            tone('square', 2500, 2500, 0.24, 0.07, 0.03);
            for (const a of [0.42, 0.58, 0.74]) {
                nz(3200, 1700, 3, a, 0.05, 0.3);
                tone('triangle', 520, 170, a, 0.06, 0.14);
            }
        } else if (kind === 'w') {
            nz(900, 2600, 1.5, 0, 0.16, 0.1);
            nz(2600, 5200, 1.2, 0.22, 0.63, 0.24);
        } else if (kind === 'e') {
            nz(1800, 6500, 0.7, 0.25, 0.5, 0.34);
            nz(5200, 2600, 1, 0.5, 0.3, 0.2);
        } else {
            for (const a of [0.2, 0.3, 0.4, 0.6, 0.7, 0.8]) nz(1500, 1100, 5, a, 0.045, 0.26);
            tone('sine', 190, 260, 0.2, 0.7, 0.05);
        }
    } else if (k === 'wob')
        for (let i = 0; i < 7; i++) {
            nz(300 + i * 40, 180, 1.5, i * 0.143, 0.09, 0.14 + i * 0.025);
            tone('triangle', 130 + i * 14, 90, i * 0.143, 0.08, 0.08 + i * 0.012);
        }
    else if (k === 'open') {
        nz(700, 4200, 0.7, 0, 0.35, 0.22);
        tone('sine', 110, 55, 0, 0.3, 0.3);
        const L = hi ? [523, 659, 784, 1047, 1319, 1568, 2093] : [659, 880, 1109, 1319];
        L.forEach((f, i) => {
            tone('sine', f, f, 0.1 + i * 0.06, 1.1, 0.09);
            tone('triangle', f * 2, f * 2, 0.1 + i * 0.06, 0.5, 0.025);
        });
    }
}

function bxStep(o, v) {
    const T = [0.02, BX_T.act, BX_T.wob, BX_T.open + 0.05];
    while (o.snd < 4 && o.t >= T[o.snd]) {
        bxSnd(['pop', 'act', 'wob', 'open'][o.snd], o.k, o.hi, v);
        o.snd++;
    }
}

// 置く・進める(自分も、ほかの人も同じ)
var _bxV = new THREE.Vector3();
function bxPut(from, k, L, P) {
    // P = [x, 床の高さ, z, 向き, 列の数](まとめて開けた時、横に長い画面は5列・縦に長い画面は3列)
    bxDrop(from);
    if (bx.R.length >= 4) {
        const o = bx.R.find((r) => r.from !== 'me');
        if (o) bxDrop(o.from);
    }
    const g = new THREE.Group(),
        u = L.map((x) => {
            const o = bxUnit(k, x);
            g.add(o);
            return o;
        }),
        n = u.length,
        c = P[4] === 3 ? 3 : 5,
        rw = Math.ceil(n / c),
        dx = c === 3 ? 0.46 : 0.56,
        dy = c === 3 ? 0.46 : 0.62,
        s = n > 1 ? (c === 3 ? 0.52 : 0.62) : 0.8;
    g.userData.noCull = true;
    g.position.set(P[0], P[1] + (n > 1 ? Math.max(0.12, 1.0 - ((rw - 1) * dy) / 2 - 0.25) : 0.62), P[2]);
    g.rotation.y = P[3];
    u.forEach((o, j) => {
        const w = (j / c) | 0,
            q = Math.min(c, n - w * c),
            x = (j % c) - (q - 1) / 2;
        o.position.set(x * dx, (rw - 1 - w) * dy, n > 1 ? Math.abs(x) * Math.abs(x) * 0.07 : 0);
        o.rotation.y = n > 1 ? -x * 0.16 : 0;
    });
    lobbyGroup.add(g);
    bx.R.push({ from, g, u, k, s, n, t: 0, snd: 0, hi: u.some((o) => o.userData.hi) });
}

function bxSpot(n) {
    // 自分の目の前で、壁にめり込まない所
    const p = player.position,
        y = p.y,
        D = n > 1 ? (camera.aspect < 1 ? [2.6, 2.1, 1.5] : [2.1, 1.7, 1.2]) : [1.7, 1.3, 0.95];
    camera.getWorldDirection(_bxV);
    let a = Math.atan2(_bxV.x, _bxV.z);
    if (state.thirdPerson) a = player.rotation.y;
    let f = D[2];
    const ok = (r, b) => {
        const x = p.x + Math.sin(b) * r,
            z = p.z + Math.cos(b) * r,
            w = n > 1 ? Math.min(camera.aspect < 1 ? 3 : 5, n) * 0.28 : 0.6;
        for (const e of [-w, 0, w]) if (lbaWall(x + Math.cos(b) * e, z - Math.sin(b) * e, y + 0.9)) return false;
        return !lbaWall(p.x + Math.sin(b) * r * 0.5, p.z + Math.cos(b) * r * 0.5, y + 0.9);
    };
    out: for (const r of D)
        for (const q of [0, 0.35, -0.35])
            if (ok(r, a + q)) {
                a += q;
                f = r;
                break out;
            }
    return [p.x + Math.sin(a) * f, y, p.z + Math.cos(a) * f, a + Math.PI, camera.aspect < 1 ? 3 : 5];
}

function bxShow(kind, L) {
    // L = [{ id, dup }]
    L = L.filter((x) => boxItem(x.id));
    if (!L.length) return;
    if (gms.on) gmsClose();
    if (gameMode !== 'lobby' || duel.active) return;
    const P = bxSpot(L.length).map((v) => +v.toFixed(2)),
        d = L.reduce((a, x) => a + x.dup, 0);
    bxPut(
        'me',
        kind,
        L.map((x) => x.id),
        P
    );
    broadcastEvent('bx', null, { v: kind + ',' + L.map((x) => x.id).join(','), q: P.join(',') });
    if (d)
        setTimeout(
            () => lobbyDrinkToast('持っている物が出たので、' + gemFmt(d) + 'ジェムに替えました'),
            BX_T.end * 1000
        );
}

function bxHear(d) {
    const e = remotePlayers[d.from];
    if (!e || !e.mesh || gameMode !== 'lobby' || typeof d.v !== 'string' || d.v.length > 200) return;
    const a = d.v.split(','),
        k = a.shift(),
        L = a
            .filter((x) => {
                const i = boxItem(x);
                return i && i.k === k;
            })
            .slice(0, 10);
    if (!L.length || camera.position.distanceTo(e.mesh.position) > 30) return;
    const m = e.mesh,
        y = m.rotation.y;
    let P = String(d.q || '')
        .split(',')
        .map(Number);
    if (
        P.length !== 5 ||
        !P.every(Number.isFinite) ||
        Math.hypot(P[0] - m.position.x, P[2] - m.position.z) > 6 ||
        Math.abs(P[1] - m.position.y) > 3
    )
        P = [m.position.x + Math.sin(y) * 1.5, m.position.y, m.position.z + Math.cos(y) * 1.5, y + Math.PI, 5];
    bxPut(d.from, k, L, P);
}

function bxDrop(id) {
    const i = bx.R.findIndex((r) => r.from === id);
    if (i < 0) return;
    const r = bx.R.splice(i, 1)[0];
    lobbyGroup.remove(r.g);
    r.u.forEach((o) => o.userData.free());
}

function bxTick(dt) {
    for (let i = bx.R.length - 1; i >= 0; i--) {
        const r = bx.R[i],
            me = r.from === 'me',
            q = r.g.position;
        r.t += Math.min(dt, 0.1);
        if (gameMode !== 'lobby' || duel.active || r.t > 11 || (!me && !remotePlayers[r.from])) {
            bxDrop(r.from);
            continue;
        }
        const dx = camera.position.x - q.x,
            dz = camera.position.z - q.z,
            sd = Math.sin(r.g.rotation.y) * dx + Math.cos(r.g.rotation.y) * dz < 0 ? -1 : 1,
            s = Math.max(0.001, r.s * (1 - bxS(r.t, 10.5, 11)));
        bxStep(r, me ? 1 : 0.55 * Math.max(0, 1 - Math.hypot(dx, dz) / 14));
        r.u.forEach((o) => {
            o.scale.setScalar(s);
            o.userData.pose(r.t, r.n > 1, sd);
        });
    }
}

wskRead();
chmRead();

// 告知のバーの使用履歴
// だれが・いつ・どの色に・何を出したか(消したか)。告知の欄のすぐ下に出て、管理者・ミニ管理者・モデレーターが読める
// 置き場はスタッフチャットと同じ staff/msg で、番号の頭を '-' にして分ける(名前と役は、そのルールが確かめる)
const bnl = { list: null, at: 0, busy: false, msg: '', all: false };
const BNL_RE = /^【(赤|青|緑)のバー】(出した|消した): ([\s\S]*)$/;
function bnlPut(col, on, text) {
    const id = '-' + recId().slice(1),
        x = Object.assign(
            {
                m: hubUid(),
                t:
                    '【' +
                    ADMIN_BANNER_COLORS[col] +
                    'のバー】' +
                    (on ? '出した' : '消した') +
                    ': ' +
                    String(text || '').slice(0, 160),
                ts: DM_SV,
            },
            stfMe()
        );
    const go = (left) =>
        dmHubReq('PUT', 'staff/msg/' + id, x).then(
            () => bnlLoad(),
            (e) => {
                if (left && !dmDenied(e)) setTimeout(() => go(left - 1), 4000);
                else {
                    bnl.msg = '今の分を履歴に残せませんでした';
                    bnlPaint();
                }
            }
        );
    go(3);
}

function bnlPaint() {
    if (adminState.open && !isAdminPanelTyping()) renderAdminPanel();
}

function bnlLoad() {
    if (!isStaff() || bnl.busy || !hubUid()) return;
    bnl.busy = true;
    bnl.at = Date.now();
    dmHubReq('GET', 'staff/msg', undefined, STF_Q + 'startAt=%22-%22&endAt=%22-~%22&limitToLast=100')
        .then(
            (v) => {
                if (!isStaff()) return;
                bnl.msg = '';
                bnl.list = Object.values(v || {})
                    .map((x) => {
                        const r = BNL_RE.exec(x.t || '');
                        return r && { w: x.w, wk: x.wk, ts: x.ts, c: r[1], on: r[2] === '出した', t: r[3] };
                    })
                    .filter(Boolean)
                    .sort((a, b) => b.ts - a.ts);
            },
            (e) => {
                bnl.msg = dmDenied(e)
                    ? '履歴を読めませんでした(ルールが前の版かもしれません)'
                    : '履歴を読み込めませんでした';
            }
        )
        .then(() => {
            bnl.busy = false;
            bnlPaint();
        });
}

function bnlHtml(act) {
    if (!bnl.busy && Date.now() - bnl.at > 60000) bnlLoad();
    const E = adminEsc,
        l = bnl.list || [],
        C = { 赤: 'red', 青: 'blue', 緑: 'green' };
    return (
        '<div class="ap-bnl"><div class="ap-hint">バーの使用履歴' +
        (l.length ? '(新しい順)' : '') +
        '</div>' +
        (bnl.msg ? '<div class="ap-empty">' + E(bnl.msg) + '</div>' : '') +
        (l
            .slice(0, bnl.all ? 100 : 5)
            .map(
                (x) =>
                    '<div class="rec-log bnl-' +
                    C[x.c] +
                    (x.on ? '' : ' off') +
                    '"><b>' +
                    E(x.w) +
                    '</b> <small>' +
                    (MOD_ROLE[x.wk] || '') +
                    '・' +
                    E(qaTimeLabel(x.ts)) +
                    '</small><br>' +
                    x.c +
                    'のバー' +
                    (x.on ? 'に出した' : 'を消した') +
                    ': 「' +
                    E(x.t) +
                    '」</div>'
            )
            .join('') ||
            (bnl.msg
                ? ''
                : '<div class="ap-empty">' + (bnl.list ? 'まだ使われていません' : '読み込み中…') + '</div>')) +
        '<div class="ap-acts">' +
        (l.length > 5 ? act('bnl-more', '', bnl.all ? '5件だけにする' : '全部見る(' + l.length + '件)') : '') +
        act('bnl-load', '', '読み直す') +
        '</div></div>'
    );
}

function subscribeAdminBanners() {
    if (adminBannerRef || !fbDb || fbDb.isBotLocalDb || (typeof fullyOffline !== 'undefined' && fullyOffline)) return;
    adminBannerRef = fbDb.ref(ADMIN_BANNER_PATH);
    const bnR = adminBannerRef;
    healOn(
        bnR,
        'value',
        (snap) => {
            const v = snap.val() || {};
            for (const col in ADMIN_BANNER_COLORS) {
                const b = v[col];
                adminBanners[col] =
                    b && typeof b.m === 'string' && b.m
                        ? {
                              m: b.m.slice(0, 160),
                              from: b.from || '',
                              nm: String(b.nm || '').slice(0, 24),
                              ts: b.ts || 0,
                              ad: b.ad === 1,
                          }
                        : null;
            }
            renderAdminBanners();
        },
        () => adminBannerRef === bnR
    );
}

function unsubscribeAdminBanners(force) {
    if (!force) return;
    if (adminBannerRef) {
        adminBannerRef.off();
        adminBannerRef = null;
    }
    for (const col in ADMIN_BANNER_COLORS) adminBanners[col] = null;
    renderAdminBanners();
}

function setAdminBanner(col, msg) {
    if (!(localIsAdmin || (localMod && col === 'blue')) || !ADMIN_BANNER_COLORS[col]) return;
    const was = adminBanners[col];
    const val = msg ? { m: msg.slice(0, 160), from: localPlayerId, nm: localPlayerName, ts: Date.now(), ad: 1 } : null;
    if (fbDb && !(typeof fullyOffline !== 'undefined' && fullyOffline)) {
        const ref = fbDb.ref(ADMIN_BANNER_PATH + '/' + col);
        const fail = (e) => {
            const why = e && e.code ? String(e.code) : String((e && e.message) || e || '');
            console.warn('お知らせを書き込めませんでした', e);
            showAdminToast(
                /permission/i.test(why)
                    ? 'サーバーに断られた(管理者として認識されていないかも)'
                    : '理由: ' + why.slice(0, 80),
                'お知らせを' + (val ? '出せなかった' : '消せなかった')
            );
        };
        try {
            Promise.resolve(val ? ref.set(val) : ref.remove()).then(() => {
                if (val || was) bnlPut(col, !!val, val ? val.m : was.m);
            }, fail);
        } catch (e) {
            fail(e);
        }
    } else {
        adminBanners[col] = val;
        renderAdminBanners();
    }
}

function renderAdminBanners() {
    let wrap = document.getElementById('admin-banners');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'admin-banners';
        document.body.appendChild(wrap);

        wrap.addEventListener('click', (e) => {
            const t = e.target.closest('[data-banner]');
            if (!t) return;
            e.preventDefault();
            e.stopPropagation();
            const col = t.getAttribute('data-banner');
            const b = adminBanners[col];
            if (!b) return;
            if (adminBannerCollapsed[col] === b.ts) delete adminBannerCollapsed[col];
            else adminBannerCollapsed[col] = b.ts;
            renderAdminBanners();
        });
    }
    let h = '';
    for (const col in ADMIN_BANNER_COLORS) {
        const b = adminBanners[col];
        if (!b) continue;

        if (b.from !== localPlayerId && !b.ad && !isPlayerAdmin(b.from)) continue;
        if (adminBannerCollapsed[col] === b.ts) {
            h += '<div class="ab-bar ab-' + col + ' mini" data-banner="' + col + '" title="開く">お知らせ ▾</div>';
        } else {
            h +=
                '<div class="ab-bar ab-' +
                col +
                '"><span class="ab-from">' +
                adminEsc(b.nm || 'ADMIN') +
                '</span><span class="ab-msg">' +
                adminEsc(b.m) +
                '</span>' +
                '<button class="ab-min" data-banner="' +
                col +
                '" title="小さくする">−</button></div>';
        }
    }
    wrap.innerHTML = h;
}

function adminLogPush(text) {
    const d = new Date();
    const t =
        ('0' + d.getHours()).slice(-2) +
        ':' +
        ('0' + d.getMinutes()).slice(-2) +
        ':' +
        ('0' + d.getSeconds()).slice(-2);
    adminLog.unshift(t + '  ' + text);
    if (adminLog.length > 40) adminLog.length = 40;
}
const ADMIN_CMD_LABELS = {
    kill: 'キル',
    hp: '体力',
    ammo: '弾丸',
    bring: '呼び寄せ',
    aim: 'エイム超強化',
    freeze: '停止',
    launch: '吹っ飛ばす',
    blind: '目潰し',
    disarm: '武器封印',
    spin: 'ぐるぐる',
    nuke: '爆破',
    god: 'ゴッド',
    fly: '飛行',
    speed: '高速',
    kick: 'キック',
    slow: '鈍足',
    vcard: 'ビジターカード',
    invert: '操作反転',
    drain: '弾切れ',
    lowgrav: '低重力',
    dm: 'DM',
    announce: 'アナウンス',
};

function adminCmdLabel(d) {
    let s = ADMIN_CMD_LABELS[d.c] || d.c;
    if (d.c === 'hp') s += d.v > 0 ? (d.v >= 999 ? ' 全回復' : ' +' + d.v) : ' ' + d.v;
    else if ('v' in d && d.c !== 'hp') s += d.v ? ' ON' : ' OFF';
    return s;
}

function adminTargetName(id) {
    if (id === localPlayerId) return '自分';
    if (id === '*') return '全員';
    return (remotePlayers[id] && remotePlayers[id].name) || (remoteMeta[id] && remoteMeta[id].name) || id;
}

function updateAdminCoords() {
    let el = document.getElementById('admin-coords');
    if (!(adminState.coords && localIsAdmin)) {
        if (el) el.style.display = 'none';
        return;
    }
    if (!el) {
        el = document.createElement('div');
        el.id = 'admin-coords';
        document.body.appendChild(el);
    }
    el.style.display = '';
    const deg = ((((state.yaw * 180) / Math.PI) % 360) + 360) % 360;
    el.textContent =
        'X ' +
        player.position.x.toFixed(1) +
        '  Y ' +
        player.position.y.toFixed(1) +
        '  Z ' +
        player.position.z.toFixed(1) +
        '  向き ' +
        deg.toFixed(0) +
        '°  ' +
        gameMode +
        (duel.active ? '/' + activeDuelMap : '');
}

let adminAnnounceTimer = null;
function showAdminAnnounce(text, fromName) {
    if (!text) return;
    let el = document.getElementById('admin-announce');
    if (!el) {
        el = document.createElement('div');
        el.id = 'admin-announce';
        document.body.appendChild(el);
    }
    el.innerHTML = '<div class="aa-title">ADMIN ' + adminEsc(fromName || '') + '</div>' + adminEsc(text);
    el.style.display = 'block';
    if (adminAnnounceTimer) clearTimeout(adminAnnounceTimer);
    adminAnnounceTimer = setTimeout(() => {
        el.style.display = 'none';
    }, 5000);
}

// チート武器(赤と ライム版)
// どの武器も「武器を先に置いて、両手をIKで持つ所に付ける」方式。updatePlayerBodyPose の分岐は使わない
// 武器の座標: 原点=持つ所の近く、+Z=前、+Y=上、-X=射手から見て右。単位はメートル
const CHT = {
    // cap: 1回に送れるダメージの上限(ホストの maxHitOf が見る) / speed: 持っている時の移動速度
    eyelaser: {
        cap: 60,
        speed: 1.0,
        equip: 0.45,
        auto: 1,
        tick: 0.1,
        body: 13,
        head: 18,
        range: 140,
        heatUp: 1 / 3.2,
        cool: 1 / 2.2,
    },
    minigun: {
        cap: 15,
        speed: 0.72,
        equip: 0.95,
        auto: 1,
        tick: 0.05,
        body: 10,
        head: 14,
        spinUp: 0.55,
        heatUp: 1 / 6.0,
        cool: 1 / 2.6,
    },
    flamer: {
        cap: 70,
        speed: 0.92,
        equip: 0.75,
        auto: 1,
        tick: 0.1,
        body: 12,
        head: 12,
        range: 9.5,
        cos: Math.cos(0.27),
        burn: 4,
        burnSec: 2.0,
        heatUp: 1 / 4.5,
        cool: 1 / 2.4,
    },
    redpistol: {
        cap: 200,
        speed: 1.0,
        equip: 0.55,
        mag: 2,
        perRound: 1,
        tick: 0.55,
        body: 200,
        head: 200,
        rangeRefill: 1.6,
    },
    aimbot: {
        cap: 14,
        speed: 1.05,
        equip: 0.45,
        auto: 1,
        tick: 0.115,
        body: 13,
        head: 13,
        mag: 28,
        reload: 1.35,
        range: 48,
        cos: Math.cos(0.36),
    },
    banhammer: {
        cap: 200,
        speed: 0.95,
        equip: 0.8,
        swing: 1.02,
        rest: 0.45,
        hitAt: 0.47,
        body: 200,
        head: 200,
        range: 3.3,
        cos: 0.55,
    },
    glitchblade: {
        cap: 60,
        speed: 1.22,
        equip: 0.35,
        swing: 0.36,
        hitAt: 0.13,
        body: 55,
        head: 55,
        range: 3.5,
        cos: 0.35,
        blink: 8.0,
        blinkCd: 3.0,
    },
    wallhack: { cap: 0, speed: 1.0, equip: 0.35, use: 0.42, sec: 8, cd: 20 },
    godmode: { cap: 0, speed: 1.0, equip: 0.35, use: 0.42, sec: 3, cd: 24 },
    holoproj: { cap: 0, speed: 1.0, equip: 0.35, use: 0.42 },
    // ライム版: みんな用。的に撃ち続けた時の毎秒ダメージ(冷却・リロード込み)は、赤のだいたい半分(ミニガン 182→99、グリッチブレード 138→84)。バンハンマーは追放しない
    lt_eyelaser: {
        cap: 40,
        speed: 0.96,
        equip: 0.5,
        auto: 1,
        tick: 0.1,
        body: 9,
        head: 12,
        range: 90,
        heatUp: 1 / 2.4,
        cool: 1 / 2.6,
    },
    lt_minigun: {
        cap: 10,
        speed: 0.68,
        equip: 1.05,
        auto: 1,
        tick: 0.05,
        body: 6.5,
        head: 9,
        spinUp: 0.8,
        heatUp: 1 / 4.5,
        cool: 1 / 3.0,
    },
    lt_flamer: {
        cap: 50,
        speed: 0.9,
        equip: 0.8,
        auto: 1,
        tick: 0.1,
        body: 9,
        head: 9,
        range: 7.5,
        cos: Math.cos(0.24),
        burn: 3,
        burnSec: 1.5,
        heatUp: 1 / 3.6,
        cool: 1 / 2.8,
    },
    lt_redpistol: { cap: 150, speed: 1.0, equip: 0.6, mag: 2, tick: 0.75, body: 70, head: 150, reload: 2.3 },
    lt_aimbot: {
        cap: 7,
        speed: 1.0,
        equip: 0.5,
        auto: 1,
        tick: 0.15,
        body: 6,
        head: 6,
        mag: 20,
        reload: 2.2,
        range: 20,
        cos: Math.cos(0.12),
        lockSec: 0.35,
    }, // lockSec: 狙いが付くまでの時間。必ず当たる武器なので、1つの弾倉(120)では倒し切れない強さにしてある
    lt_banhammer: {
        cap: 90,
        speed: 0.92,
        equip: 0.85,
        swing: 1.02,
        rest: 0.7,
        hitAt: 0.47,
        body: 90,
        head: 90,
        range: 2.9,
        cos: 0.65,
    },
    lt_glitchblade: {
        cap: 36,
        speed: 1.12,
        equip: 0.4,
        swing: 0.36,
        rest: 0.09,
        hitAt: 0.13,
        body: 36,
        head: 36,
        range: 3.0,
        cos: 0.45,
        blink: 5.5,
        blinkCd: 5.5,
    },

    // 武器投票の候補。Kar98k の本体は K98 の表
    kar98k: { cap: 100, vote: 1 },
    hmg: {
        cap: 12,
        speed: 0.82,
        equip: 1.05,
        auto: 1,
        tick: 0.09,
        body: 9,
        head: 12,
        mag: 100,
        reserve: 80,
        far: { start: 8, end: 35, body: 2, head: 3 },
    }, // far: 離れると下がる威力
    nailgun: { cap: 13, speed: 1.0, equip: 0.5, auto: 1, tick: 0.12, body: 10, head: 13, mag: 24, reserve: 72 },
    boomerang: {
        cap: 35,
        speed: 1.0,
        equip: 0.35,
        use: 0.42,
        cd: 12,
        body: 25,
        head: 25,
        out: 25,
        back: 35,
        stock: 3,
        regen: 8,
    }, // stock: 続けて投げられる回数。regen 秒ごとに1回戻る
    lt_wallhack: { cap: 0, speed: 1.0, equip: 0.35, use: 0.42, sec: 4, cd: 26 },
    lt_godmode: { cap: 0, speed: 1.0, equip: 0.35, use: 0.42, sec: 1.5, cd: 30 },
};
for (const k of CHT_HAM) CHT[k] = Object.assign({}, CHT.banhammer);
// 色: 赤の武器なら red、ライム版 ならライム。ライム版 のバンハンマーだけは無色(白)
function chtC(k, red, lime) {
    return !isLiteCheat(k) ? red : k === 'lt_banhammer' ? 0xe9edf0 : lime;
}
const CHT_FLUSH = 0.12;
const CHT_KIT = CHT_LIST.concat(VT_KIT); // この仕組みで動く武器(チート武器と、投票の候補)
for (const k of CHT_KIT) {
    const c = CHT[k];
    WEAPON_DAMAGE[k] = { body: c.body || 0, head: c.head || 0 };
    EQUIP_DRAW_DURATION_BY_ITEM[k] = c.equip;
}
BULLET_CONFIG.minigun = { speed: 210, gravity: -2.6, range: 130, tracerLen: 2.3, tracerRadius: 0.024, color: 0xff4a3a };
BULLET_CONFIG.redpistol = {
    speed: 260,
    gravity: -0.6,
    range: 220,
    tracerLen: 3.4,
    tracerRadius: 0.045,
    color: 0xff1430,
};
WEAPON_SPREAD.eyelaser =
    WEAPON_SPREAD.flamer =
    WEAPON_SPREAD.aimbot =
        { base: 0, move: 0, run: 0, air: 0, crouch: 1, ads: 1, bloom: 0, bloomMax: 0, recover: 1 };
WEAPON_SPREAD.minigun = {
    base: 0.013,
    move: 0.008,
    run: 0.014,
    air: 0.03,
    crouch: 0.7,
    ads: 1,
    bloom: 0.0016,
    bloomMax: 0.016,
    recover: 0.09,
};
BULLET_CONFIG.hmg = { speed: 230, gravity: -2.6, range: 160, tracerLen: 2.8, tracerRadius: 0.024, color: 0xffb648 };
BULLET_CONFIG.nailgun = { speed: 64, gravity: -8.5, range: 60, tracerLen: 0.42, tracerRadius: 0.012, color: 0xe6eef4 };
WEAPON_SPREAD.hmg = {
    base: 0.04,
    move: 0.012,
    run: 0.07,
    air: 0.08,
    crouch: 1,
    ads: 1,
    bloom: 0,
    bloomMax: 0,
    recover: 1,
}; // base は updateVt が毎フレーム決める(撃ち続けるほど小さくなる)
WEAPON_SPREAD.nailgun = {
    base: 0.007,
    move: 0.01,
    run: 0.018,
    air: 0.034,
    crouch: 0.65,
    ads: 1,
    bloom: 0.0022,
    bloomMax: 0.02,
    recover: 0.16,
};
weaponBloom.hmg = weaponBloom.nailgun = 0;
SHIELD_BLOCKABLE_WEAPONS.push('hmg', 'nailgun', 'boomerang');
WEAPON_SPREAD.redpistol = {
    base: 0.002,
    move: 0.006,
    run: 0.014,
    air: 0.02,
    crouch: 0.6,
    ads: 1,
    bloom: 0,
    bloomMax: 0,
    recover: 1,
};
for (const k of ['minigun', 'redpistol'])
    BULLET_CONFIG['lt_' + k] = Object.assign({}, BULLET_CONFIG[k], { color: 0xb4ff1e });
for (const k of ['eyelaser', 'flamer', 'aimbot', 'minigun', 'redpistol']) {
    WEAPON_SPREAD['lt_' + k] = WEAPON_SPREAD[k];
    weaponBloom[k] = weaponBloom['lt_' + k] = 0;
    SHIELD_BLOCKABLE_WEAPONS.push(k, 'lt_' + k);
} // メレーは盾を貫く(ほかのメレーと同じ)
Object.assign(WEAPON_SLOT_ICONS, {
    hmg: '<path d="M2 26 H12 V22 H40 V26 H62 V30 H40 V34 H30 V46 H18 V36 H12 V38 H2Z M42 32 H46 V44 H42Z" fill="currentColor"/><path d="M16 38 Q8 42 8 52" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="2.5 2"/>',
    nailgun:
        '<path d="M6 16 H40 V32 H26 L20 54 H8 L13 32 H6Z M42 21 H54 V27 H42Z M54 23 H62 V25 H54Z" fill="currentColor"/><path d="M46 30 L28 50" stroke="currentColor" stroke-width="6"/>',
    boomerang:
        '<path d="M8 50 Q32 -14 56 50" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round"/>',
    eyelaser:
        '<circle cx="18" cy="26" r="9" fill="currentColor"/><circle cx="46" cy="26" r="9" fill="currentColor"/><path d="M18 26 L8 58 M46 26 L56 58" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
    minigun:
        '<path d="M4 24 H22 V42 H4Z M22 24 H60 V28 H22Z M22 31 H60 V35 H22Z M22 38 H60 V42 H22Z M8 42 H16 V56 H8Z" fill="currentColor"/>',
    flamer: '<path d="M4 30 H42 V38 H4Z M10 38 H18 V54 H10Z M24 40 H40 V52 H24Z M44 34 Q50 20 62 22 Q56 32 62 44 Q50 48 44 34Z" fill="currentColor"/>',
    redpistol: '<path d="M6 18 H58 V26 H6Z M6 28 H58 V36 H6Z M8 36 H24 L18 58 H4Z" fill="currentColor"/>',
    aimbot: '<path d="M6 34 H44 V44 H6Z M10 44 H22 L18 60 H6Z" fill="currentColor"/><circle cx="44" cy="18" r="11" fill="none" stroke="currentColor" stroke-width="4"/><path d="M44 3 V12 M44 24 V33 M29 18 H38 M50 18 H59" stroke="currentColor" stroke-width="3"/>',
    banhammer:
        '<path d="M4 8 H14 V34 H4Z M50 8 H60 V34 H50Z M16 11 H48 V31 H16Z M28 33 H36 V62 H28Z" fill="currentColor"/>',
    glitchblade:
        '<path d="M30 4 H38 V14 H30Z M26 15 H34 V25 H26Z M31 26 H39 V36 H31Z M27 37 H35 V44 H27Z M20 45 H44 V50 H20Z M29 51 H35 V62 H29Z" fill="currentColor"/>',
    wallhack:
        '<path d="M18 4 H46 V60 H18Z" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="32" cy="22" r="5" fill="currentColor"/><path d="M24 46 Q24 30 32 30 Q40 30 40 46Z" fill="currentColor"/>',
    holoproj:
        '<path d="M20 46 H44 L48 56 H16Z" fill="currentColor"/><path d="M32 45 L10 32 V8 H54 V32Z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M27 14 L39 21 L27 28Z" fill="currentColor"/>',
    godmode:
        '<circle cx="32" cy="34" r="11" fill="currentColor"/><ellipse cx="32" cy="34" rx="27" ry="9" fill="none" stroke="currentColor" stroke-width="4"/><ellipse cx="32" cy="10" rx="13" ry="4" fill="none" stroke="currentColor" stroke-width="4"/>',
});
for (const k of CHT_FULL) WEAPON_SLOT_ICONS['lt_' + k] = WEAPON_SLOT_ICONS[k];
for (const k of CHT_HAM) WEAPON_SLOT_ICONS[k] = WEAPON_SLOT_ICONS.banhammer;
