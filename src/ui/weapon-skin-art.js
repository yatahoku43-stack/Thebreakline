// 武器スキンの絵(WSK_ART)
// 1枚 1024×512。横が銃の長さ(右が銃口)、縦の真ん中が銃の真ん中。k.scale で、小さい写真用の絵にも同じ描き方を使う
// 1つの書き方: [絵を描く関数, 2番目の部品の色, 細かい部品の色, 光る所を描く関数(レジェンドとミスティックだけ), そのほか { m:[1番目,2番目,細かい部品に絵を混ぜる割合], f:[横に流れる速さ, 縦, 明滅の速さ] }]
function wskPen(k, id) {
    let s = 11;
    for (const c of id) s = (s * 31 + c.charCodeAt(0)) | 0;
    const R = () => {
            s = (s + 0x6d2b79f5) | 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        },
        W = 1024,
        H = 512,
        T = 6.28319,
        pick = (a) => a[(R() * a.length) | 0];
    const P = {
        k,
        R,
        W,
        H,
        pick,
        f(c) {
            k.fillStyle = c;
            k.fillRect(0, 0, W, H);
        },
        g(x0, y0, x1, y1, ...C) {
            const g = k.createLinearGradient(x0, y0, x1, y1);
            C.forEach((c, i) => g.addColorStop(i / (C.length - 1), c));
            k.fillStyle = g;
            k.fillRect(0, 0, W, H);
        },
        poly(L, c) {
            k.fillStyle = c;
            k.beginPath();
            L.forEach((p, i) => (i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])));
            k.closePath();
            k.fill();
        },
        ln(L, c, w) {
            k.strokeStyle = c;
            k.lineWidth = w;
            k.lineCap = k.lineJoin = 'round';
            k.beginPath();
            L.forEach((p, i) => (i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])));
            k.stroke();
        },
        o(x, y, r, c, ry) {
            k.fillStyle = c;
            k.beginPath();
            k.ellipse(x, y, r, ry || r, 0, 0, T);
            k.fill();
        },
        ring(x, y, r, c, w, a, b) {
            k.strokeStyle = c;
            k.lineWidth = w;
            k.beginPath();
            k.arc(x, y, r, a || 0, b === undefined ? T : b);
            k.stroke();
        },
        bl(x, y, r, c, a) {
            const g = k.createRadialGradient(x, y, 0, x, y, r),
                q = (v) =>
                    c +
                    Math.round(v * 255)
                        .toString(16)
                        .padStart(2, '0');
            a = a || 1;
            g.addColorStop(0, q(a));
            g.addColorStop(0.5, q(a * 0.45));
            g.addColorStop(1, q(0));
            k.fillStyle = g;
            k.fillRect(x - r, y - r, r * 2, r * 2);
        },
        // くり返しの模様
        st(a, p, w, c) {
            k.save();
            k.translate(W / 2, H / 2);
            k.rotate(a);
            k.fillStyle = c;
            for (let x = -700; x < 700; x += p) k.fillRect(x, -700, w, 1400);
            k.restore();
        },
        grid(p, c, w) {
            k.fillStyle = c;
            for (let x = 0; x < W; x += p) k.fillRect(x, 0, w, H);
            for (let y = 0; y < H; y += p) k.fillRect(0, y, W, w);
        },
        dots(p, r, c) {
            k.fillStyle = c;
            for (let j = 0, y = 0; y <= H + p; y += p, j++)
                for (let x = (j % 2) * p; x <= W + p; x += p * 2) {
                    k.beginPath();
                    k.arc(x, y, r, 0, T);
                    k.fill();
                }
        },
        half(p, c, back) {
            k.fillStyle = c;
            for (let j = 0, y = 0; y <= H + p; y += p, j++)
                for (let x = (j % 2) * p; x <= W + p; x += p * 2) {
                    const t = back ? 1 - x / W : x / W;
                    if (t > 0.02) {
                        k.beginPath();
                        k.arc(x, y, p * 1.05 * t, 0, T);
                        k.fill();
                    }
                }
        },
        sp(n, a, b, C) {
            for (let i = 0; i < n; i++) P.o(R() * W, R() * H, a + R() * R() * (b - a), pick(C));
        },
        camo(C, n, z) {
            for (const c of C)
                for (let i = 0; i < n; i++) {
                    const x = R() * W,
                        y = R() * H;
                    for (let j = 0; j < 5; j++) {
                        k.fillStyle = c;
                        k.beginPath();
                        k.ellipse(
                            x + (R() - 0.5) * z * 2.4,
                            y + (R() - 0.5) * z,
                            z * (0.5 + R() * 0.6),
                            z * (0.25 + R() * 0.35),
                            (R() - 0.5) * 0.8,
                            0,
                            T
                        );
                        k.fill();
                    }
                }
        },
        sharp(C, n, z) {
            for (let i = 0; i < n; i++) {
                const x = R() * W,
                    y = R() * H,
                    a = R() * T;
                P.poly(
                    [0, 1, 2, 3].map((j) => {
                        const q = a + j * 1.57 + (R() - 0.5),
                            r = z * (0.4 + R());
                        return [x + Math.cos(q) * r * 1.5, y + Math.sin(q) * r * 0.8];
                    }),
                    pick(C)
                );
            }
        },
        tri(z, C) {
            const nx = Math.ceil(W / z),
                ny = Math.ceil(H / z),
                J = [];
            for (let i = 0; i <= nx; i++)
                for (let j = 0; j <= ny; j++)
                    J[i * 99 + j] = [i * z + (R() - 0.5) * z * 0.7, j * z + (R() - 0.5) * z * 0.7];
            for (let i = 0; i < nx; i++)
                for (let j = 0; j < ny; j++) {
                    const a = J[i * 99 + j],
                        b = J[i * 99 + 99 + j],
                        c = J[i * 99 + j + 1],
                        d = J[i * 99 + 100 + j];
                    for (const L of [
                        [a, b, c],
                        [b, d, c],
                    ]) {
                        const q = pick(C);
                        P.poly(L, q);
                        P.ln([...L, L[0]], q, 1.5);
                    }
                }
        },
        hex(r, c, w, fill) {
            const h = r * 0.866;
            for (let i = 0, x = 0; x < W + r; x += r * 1.5, i++)
                for (let y = (i % 2) * h; y < H + r; y += h * 2) {
                    const L = [0, 1, 2, 3, 4, 5, 6].map((a) => [
                        x + Math.cos((a * T) / 6) * r,
                        y + Math.sin((a * T) / 6) * r,
                    ]);
                    if (fill && R() < 0.3) P.poly(L, pick(fill));
                    P.ln(L, c, w);
                }
        },
        brick(w, h, c, j, C) {
            k.fillStyle = c;
            k.fillRect(0, 0, W, H);
            for (let n = 0, y = 0; y < H; y += h, n++)
                for (let x = (-(n % 2) * w) / 2; x < W; x += w) {
                    k.fillStyle = pick(C);
                    k.fillRect(x + j, y + j, w - j * 2, h - j * 2);
                }
        },
        sea(r, A, B) {
            for (let j = 0, y = -r; y < H + r * 2; y += r / 2, j++)
                for (let x = (j % 2) * r - r; x < W + r; x += r * 2)
                    for (let q = 0; q < 5; q++) {
                        k.fillStyle = q % 2 ? A : B;
                        k.beginPath();
                        k.arc(x, y + r, r * (1 - q * 0.2), 0, T);
                        k.fill();
                    }
        },
        scale(r, C, e) {
            for (let j = 0, y = H + r; y > -r; y -= r * 0.7, j++)
                for (let x = (j % 2) * r; x < W + r; x += r * 2) {
                    k.fillStyle = pick(C);
                    k.beginPath();
                    k.ellipse(x, y, r, r * 1.15, 0, 0, T);
                    k.fill();
                    k.strokeStyle = e;
                    k.lineWidth = r * 0.12;
                    k.stroke();
                }
        },
        chk(z, A, B) {
            for (let x = 0; x < W; x += z)
                for (let y = 0; y < H; y += z) {
                    k.fillStyle = (x / z + y / z) % 2 ? A : B;
                    k.fillRect(x, y, z, z);
                }
        },
        wv(y, a, n, c, w, ph) {
            const L = [];
            for (let x = -10; x <= W + 10; x += 12) L.push([x, y + Math.sin((x / W) * T * n + (ph || 0)) * a]);
            P.ln(L, c, w);
        },
        wf(y, a, n, c, ph) {
            const L = [
                [W + 10, H + 10],
                [-10, H + 10],
            ];
            for (let x = -10; x <= W + 10; x += 12) L.push([x, y + Math.sin((x / W) * T * n + (ph || 0)) * a]);
            P.poly(L, c);
        },
        wood(C, n) {
            for (let i = 0; i < n; i++) {
                const y = R() * H,
                    c = pick(C);
                P.wv(y, 4 + R() * 9, 1 + R() * 2, c, 1.5 + R() * 5, R() * 6);
            }
            for (let i = 0; i < 4; i++) {
                const x = R() * W,
                    y = R() * H;
                for (let j = 4; j > 0; j--) {
                    k.strokeStyle = C[j % C.length];
                    k.lineWidth = 3;
                    k.beginPath();
                    k.ellipse(x, y, j * 9, j * 5, 0, 0, T);
                    k.stroke();
                }
            }
        },
        scr(n, c, w) {
            for (let i = 0; i < n; i++) {
                const x = R() * W,
                    y = R() * H,
                    a = R() * T,
                    l = 15 + R() * 80;
                P.ln(
                    [
                        [x, y],
                        [x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5],
                    ],
                    c,
                    w || 1.5
                );
            }
        },
        riv(y, c) {
            for (let x = 24; x < W; x += 48) {
                P.o(x, y, 6, c);
                P.o(x - 1.5, y - 1.5, 2.5, 'rgba(255,255,255,.45)');
            }
        },
        hz(y, h, A, B) {
            k.save();
            k.beginPath();
            k.rect(0, y, W, h);
            k.clip();
            k.fillStyle = A;
            k.fillRect(0, y, W, h);
            for (let x = -h; x < W; x += 72)
                P.poly(
                    [
                        [x, y + h],
                        [x + 36, y + h],
                        [x + 36 + h, y],
                        [x + h, y],
                    ],
                    B
                );
            k.restore();
        },
        // 自然の物
        bolt(x0, y0, x1, y1, c, w, z, br) {
            const L = [[x0, y0]],
                n = 9,
                dx = (x1 - x0) / n,
                dy = (y1 - y0) / n;
            for (let i = 1; i < n; i++) L.push([x0 + dx * i + (R() - 0.5) * z, y0 + dy * i + (R() - 0.5) * z]);
            L.push([x1, y1]);
            P.ln(L, c, w);
            if (br)
                for (let i = 2; i < n; i += 2)
                    P.bolt(
                        L[i][0],
                        L[i][1],
                        L[i][0] + dx * 1.6 + (R() - 0.5) * z * 2,
                        L[i][1] + (R() - 0.5) * 260,
                        c,
                        w * 0.5,
                        z * 0.6,
                        br - 1
                    );
        },
        crk(n, c, w) {
            for (let i = 0; i < n; i++) {
                const x = ((i + R()) * W) / n,
                    y = R() * H;
                for (let j = 0; j < 3; j++) {
                    const a = j * 2.1 + R();
                    P.bolt(x, y, x + Math.cos(a) * 210, y + Math.sin(a) * 190, c, w, 36, 1);
                }
            }
        },
        cell(n, C, e, w) {
            const q = [],
                X = 256,
                Y = 128;
            for (let i = 0; i < n; i++) q.push([R() * X, R() * Y, pick(C)]);
            const c = document.createElement('canvas');
            c.width = X;
            c.height = Y;
            const x = c.getContext('2d'),
                m = x.createImageData(X, Y),
                D = m.data,
                E = e && P.rgb(e),
                V = q.map((p) => P.rgb(p[2]));
            for (let j = 0; j < Y; j++)
                for (let i = 0; i < X; i++) {
                    let a = 1e9,
                        b = 1e9,
                        z = 0;
                    for (let u = 0; u < n; u++) {
                        const d = (q[u][0] - i) ** 2 + (q[u][1] - j) ** 2;
                        if (d < a) {
                            b = a;
                            a = d;
                            z = u;
                        } else if (d < b) b = d;
                    }
                    const t = E ? Math.max(0, Math.min(1, 1.5 - (Math.sqrt(b) - Math.sqrt(a)) / w)) : 0,
                        o = (j * X + i) * 4;
                    for (let u = 0; u < 3; u++) D[o + u] = V[z][u] * (1 - t) + (E ? E[u] * t : 0);
                    D[o + 3] = 255;
                }
            x.putImageData(m, 0, 0);
            k.drawImage(c, 0, 0, W, H);
        },
        rgb(h) {
            const n = parseInt(h.slice(1), 16);
            return [n >> 16, (n >> 8) & 255, n & 255];
        },
        fl(C, h, n) {
            C.forEach((c, j) => {
                const L = [
                        [W + 20, H + 20],
                        [-20, H + 20],
                    ],
                    z = W / n;
                for (let i = 0; i <= n * 2; i++) {
                    const x = (i * z) / 2,
                        top = i % 2;
                    L.push([x + (top ? 26 : 0), H - (top ? h * (0.55 + R() * 0.6) : h * 0.18) * (1 - j * 0.24)]);
                }
                k.fillStyle = c;
                k.beginPath();
                k.moveTo(L[0][0], L[0][1]);
                k.lineTo(L[1][0], L[1][1]);
                for (let i = 2; i < L.length; i++) {
                    const a = L[i - 1],
                        b = L[i];
                    if (i === 2) k.lineTo(b[0], b[1]);
                    else
                        k.bezierCurveTo(
                            a[0] + z * 0.25,
                            a[1],
                            b[0] - z * 0.25,
                            b[1] + (b[1] < a[1] ? 60 : 0),
                            b[0],
                            b[1]
                        );
                }
                k.closePath();
                k.fill();
            });
        },
        neb(C, n, a, b, z) {
            for (let i = 0; i < n; i++) P.bl(R() * W, R() * H, a + R() * (b - a), pick(C), z || 0.7);
        },
        stars(n, m, c) {
            for (let i = 0; i < n; i++) P.o(R() * W, R() * H, 0.8 + R() * R() * m, c || '#ffffff');
        },
        twk(x, y, r, c) {
            k.fillStyle = c;
            k.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = (i * T) / 8,
                    q = i % 2 ? r * 0.16 : r;
                k.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
            }
            k.closePath();
            k.fill();
        },
        tig(c, n) {
            for (let i = 0; i < n; i++) {
                const x = ((i + 0.2 + R() * 0.6) * W) / n,
                    up = i % 2,
                    y = up ? -10 : H + 10,
                    l = (up ? 1 : -1) * (150 + R() * 170),
                    w = 15 + R() * 15,
                    b = (R() - 0.3) * 90;
                k.fillStyle = c;
                k.beginPath();
                k.moveTo(x - w, y);
                k.quadraticCurveTo(x - w * 0.6 + b * 0.3, y + l * 0.5, x + b, y + l);
                k.quadraticCurveTo(x + w + b * 0.5, y + l * 0.5, x + w, y);
                k.fill();
            }
        },
        leo(c, d, n) {
            for (let i = 0; i < n; i++) {
                const x = (((i % 16) + R() * 0.8) * W) / 16,
                    y = ((((i / 16) | 0) + R() * 0.8) * H) / (n / 16),
                    r = 13 + R() * 11;
                P.o(x, y, r, d, r * 0.8);
                for (let j = 0; j < 3; j++) {
                    const a = j * 2.1 + R();
                    P.ring(x, y, r, c, 8, a, a + 1.25);
                }
            }
        },
        leaf(x, y, l, a, c, v) {
            k.save();
            k.translate(x, y);
            k.rotate(a);
            k.fillStyle = c;
            k.beginPath();
            k.moveTo(0, 0);
            k.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0);
            k.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0);
            k.fill();
            if (v) {
                k.strokeStyle = v;
                k.lineWidth = Math.max(1.5, l * 0.04);
                k.beginPath();
                k.moveTo(0, 0);
                k.lineTo(l * 0.9, 0);
                k.stroke();
            }
            k.restore();
        },
        lvs(n, a, b, C, v, ang, sp) {
            for (let i = 0; i < n; i++)
                P.leaf(R() * W, R() * H, a + R() * (b - a), (ang || 0) + (R() - 0.5) * (sp || T), pick(C), v);
        },
        mpl(x, y, r, a, c) {
            k.save();
            k.translate(x, y);
            k.rotate(a);
            k.fillStyle = c;
            for (let i = -3; i <= 3; i++) {
                k.save();
                k.rotate(i * 0.62);
                const l = r * (1 - Math.abs(i) * 0.13);
                k.beginPath();
                k.moveTo(-r * 0.11, 0);
                k.quadraticCurveTo(-r * 0.2, -l * 0.5, 0, -l);
                k.quadraticCurveTo(r * 0.2, -l * 0.5, r * 0.11, 0);
                k.fill();
                k.restore();
            }
            k.fillRect(-r * 0.03, 0, r * 0.06, r * 0.5);
            k.restore();
        },
        fth(r, C, e) {
            for (let j = 0, y = -r; y < H + r; y += r * 0.55, j++)
                for (let x = W + r * 2; x > -r * 2; x -= r * 1.5)
                    P.leaf(x + (j % 2) * r * 0.75, y, r * 2.1, Math.PI - 0.25, pick(C), e);
        },
        cld(x, y, s, c) {
            for (const [a, b, r] of [
                [0, 0, 1],
                [-1.1, 0.25, 0.7],
                [1.15, 0.2, 0.75],
                [0.5, -0.35, 0.7],
                [-0.5, -0.2, 0.65],
                [2, 0.42, 0.42],
                [-1.95, 0.45, 0.4],
            ])
                P.o(x + a * s, y + b * s, r * s, c);
        },
        fuji(y, h, n, A, B) {
            for (let i = 0; i < n; i++) {
                const x = ((i + 0.5) * W) / n,
                    w = (W / n) * 0.75,
                    t = y - h * (0.7 + R() * 0.4);
                P.poly(
                    [
                        [x - w, y],
                        [x, t],
                        [x + w, y],
                    ],
                    A
                );
                P.poly(
                    [
                        [x - w * 0.34, t + (y - t) * 0.34],
                        [x, t],
                        [x + w * 0.34, t + (y - t) * 0.34],
                        [x + w * 0.16, t + (y - t) * 0.26],
                        [x, t + (y - t) * 0.42],
                        [x - w * 0.16, t + (y - t) * 0.26],
                    ],
                    B
                );
            }
        },
        // 道具と顔
        gear(x, y, r, c, d, n) {
            k.fillStyle = c;
            k.beginPath();
            n = n || 12;
            for (let i = 0; i < n * 4; i++) {
                const a = (i / (n * 4)) * T,
                    q = i % 4 < 2 ? r : r * 0.82;
                k.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
            }
            k.closePath();
            k.fill();
            P.o(x, y, r * 0.6, d);
            for (let i = 0; i < 4; i++) {
                const a = (i * T) / 4 + r;
                P.ln(
                    [
                        [x, y],
                        [x + Math.cos(a) * r * 0.68, y + Math.sin(a) * r * 0.68],
                    ],
                    c,
                    r * 0.15
                );
            }
            P.o(x, y, r * 0.2, c);
        },
        clk(x, y, r, A, B, h, m) {
            P.o(x, y, r, B);
            P.o(x, y, r * 0.9, A);
            for (let i = 0; i < 12; i++) {
                const a = (i * T) / 12,
                    q = i % 3 ? 0.78 : 0.68;
                P.ln(
                    [
                        [x + Math.cos(a) * r * q, y + Math.sin(a) * r * q],
                        [x + Math.cos(a) * r * 0.84, y + Math.sin(a) * r * 0.84],
                    ],
                    B,
                    r * (i % 3 ? 0.03 : 0.06)
                );
            }
            P.ln(
                [
                    [x, y],
                    [x + Math.sin(h) * r * 0.46, y - Math.cos(h) * r * 0.46],
                ],
                B,
                r * 0.08
            );
            P.ln(
                [
                    [x, y],
                    [x + Math.sin(m) * r * 0.7, y - Math.cos(m) * r * 0.7],
                ],
                B,
                r * 0.05
            );
            P.o(x, y, r * 0.07, B);
        },
        cir(n, c, d) {
            for (let i = 0; i < n; i++) {
                let x = ((R() * 42) | 0) * 24,
                    y = ((R() * 21) | 0) * 24;
                const L = [[x, y]],
                    v = R() < 0.5 ? 1 : -1;
                x += ((2 + R() * 6) | 0) * 24;
                L.push([x, y]);
                const q = ((1 + R() * 3) | 0) * 24;
                x += q;
                y += q * v;
                L.push([x, y]);
                x += ((1 + R() * 4) | 0) * 24;
                L.push([x, y]);
                P.ln(L, c, 5);
                for (const e of [L[0], L[3]]) {
                    P.o(e[0], e[1], 9, d);
                    P.o(e[0], e[1], 4, '#04121a');
                }
            }
        },
        con(n, c, d) {
            const L = [];
            for (let i = 0; i < n; i++) L.push([((i + 0.2 + R() * 0.6) * W) / n, 110 + R() * 300]);
            for (let i = 1; i < n; i++) if (i % 6) P.ln([L[i - 1], L[i]], c, 2.5);
            for (let i = 3; i < n; i += 4) {
                const b = [L[i][0] + 60, L[i][1] + (R() - 0.5) * 200];
                P.ln([L[i], b], c, 2.5);
                P.twk(b[0], b[1], 13, d);
            }
            for (const p of L) P.twk(p[0], p[1], 20, d);
        },
        claw(x, y, l, w, c, n) {
            for (let i = 0; i < (n || 3); i++) {
                const a = x + i * w * 2.3,
                    q = l * (1 - Math.abs(i - 1) * 0.14);
                k.fillStyle = c;
                k.beginPath();
                k.moveTo(a + q * 0.42, y - q / 2);
                k.quadraticCurveTo(a + w * 1.2 + q * 0.06, y, a - q * 0.3, y + q / 2);
                k.quadraticCurveTo(a - w * 0.5, y, a + q * 0.42, y - q / 2);
                k.fill();
            }
        },
        eye(x, y, r, c, p, w) {
            P.leaf(x - r * 1.5, y, r * 3, 0, w || '#fff');
            P.o(x, y, r * 0.48, c);
            P.o(x, y, r * (p ? 0.12 : 0.24), '#0a0508', r * (p ? 0.44 : 0.24));
            P.o(x - r * 0.15, y - r * 0.16, r * 0.09, '#fff');
        },
        oni(x, y, r, c) {
            P.leaf(x - r * 0.55, y - r * 0.6, r * 0.9, -2, '#f3e3b0');
            P.leaf(x + r * 0.55, y - r * 0.6, r * 0.9, -1.1, '#f3e3b0');
            P.o(x, y, r, c, r * 0.95);
            for (const s of [-1, 1]) {
                P.ln(
                    [
                        [x + s * r * 0.15, y - r * 0.28],
                        [x + s * r * 0.66, y - r * 0.52],
                    ],
                    '#1a0506',
                    r * 0.16
                );
                P.o(x + s * r * 0.4, y - r * 0.12, r * 0.2, '#ffe27a', r * 0.15);
                P.o(x + s * r * 0.36, y - r * 0.1, r * 0.08, '#1a0506');
            }
            P.o(x, y + r * 0.16, r * 0.17, '#7d0d10', r * 0.13);
            P.o(x, y + r * 0.54, r * 0.52, '#1a0506', r * 0.2);
            for (const s of [-1, 1]) {
                P.poly(
                    [
                        [x + s * r * 0.46, y + r * 0.68],
                        [x + s * r * 0.24, y + r * 0.68],
                        [x + s * r * 0.34, y + r * 0.2],
                    ],
                    '#fff8e2'
                );
            }
            for (let i = -1; i < 2; i++) {
                k.fillStyle = '#fff8e2';
                k.fillRect(x + i * r * 0.16 - r * 0.07, y + r * 0.38, r * 0.14, r * 0.13);
            }
        },
        dar(x, y, r) {
            P.o(x, y, r, '#d21f24', r * 1.02);
            P.o(x, y - r * 0.08, r * 0.62, '#f7e6cc', r * 0.5);
            for (const s of [-1, 1]) {
                P.o(x + s * r * 0.27, y - r * 0.14, r * 0.19, '#fff');
                P.o(x + s * r * 0.27, y - r * 0.14, r * 0.1, '#140a08');
                P.ln(
                    [
                        [x + s * r * 0.08, y - r * 0.42],
                        [x + s * r * 0.3, y - r * 0.5],
                        [x + s * r * 0.54, y - r * 0.34],
                    ],
                    '#140a08',
                    r * 0.1
                );
                P.ln(
                    [
                        [x + s * r * 0.1, y + r * 0.13],
                        [x + s * r * 0.4, y + r * 0.16],
                        [x + s * r * 0.46, y + r * 0.02],
                    ],
                    '#140a08',
                    r * 0.06
                );
            }
            P.ln(
                [
                    [x - r * 0.12, y + r * 0.27],
                    [x + r * 0.12, y + r * 0.27],
                ],
                '#a8161a',
                r * 0.06
            );
            for (const s of [-1, 1])
                for (let i = 0; i < 2; i++)
                    P.ring(x + s * r * 0.3, y + r * 0.8 + i * 5, r * (0.28 - i * 0.1), '#f2c14b', r * 0.05, 3.3, 6.1);
        },
        lion(x, y, r) {
            for (let i = 0; i < 16; i++) {
                const a = (i * T) / 16;
                P.ring(x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r, r * 0.24, '#f5f0e0', r * 0.1, a, a + 4.6);
            }
            P.o(x, y, r * 0.92, '#c8141c');
            for (const s of [-1, 1]) {
                P.o(x + s * r * 0.36, y - r * 0.2, r * 0.27, '#f2c14b');
                P.o(x + s * r * 0.36, y - r * 0.2, r * 0.18, '#fff');
                P.o(x + s * r * 0.34, y - r * 0.18, r * 0.09, '#111');
                P.ln(
                    [
                        [x + s * r * 0.08, y - r * 0.5],
                        [x + s * r * 0.4, y - r * 0.64],
                        [x + s * r * 0.7, y - r * 0.44],
                    ],
                    '#111',
                    r * 0.1
                );
            }
            P.o(x, y + r * 0.12, r * 0.24, '#f2c14b', r * 0.14);
            k.fillStyle = '#1a0506';
            k.fillRect(x - r * 0.52, y + r * 0.34, r * 1.04, r * 0.34);
            k.fillStyle = '#f2c14b';
            for (let i = 0; i < 6; i++) {
                k.fillRect(x - r * 0.5 + i * r * 0.17, y + r * 0.34, r * 0.14, r * 0.12);
                k.fillRect(x - r * 0.5 + i * r * 0.17, y + r * 0.56, r * 0.14, r * 0.12);
            }
        },
        cat(x, y, r, c, e) {
            P.poly(
                [
                    [x - r * 0.9, y - r * 1.15],
                    [x - r * 0.85, y - r * 0.1],
                    [x - r * 0.2, y - r * 0.75],
                ],
                c
            );
            P.poly(
                [
                    [x + r * 0.9, y - r * 1.15],
                    [x + r * 0.85, y - r * 0.1],
                    [x + r * 0.2, y - r * 0.75],
                ],
                c
            );
            P.o(x, y, r, c, r * 0.84);
            for (const s of [-1, 1]) {
                P.o(x + s * r * 0.4, y - r * 0.1, r * 0.22, e, r * 0.27);
                P.o(x + s * r * 0.4, y - r * 0.1, r * 0.06, '#08040c', r * 0.24);
            }
        },
        fish(x, y, l, c, d) {
            P.o(x, y, l * 0.5, c, l * 0.24);
            P.poly(
                [
                    [x - l * 0.42, y],
                    [x - l * 0.78, y - l * 0.24],
                    [x - l * 0.7, y],
                    [x - l * 0.78, y + l * 0.24],
                ],
                c
            );
            P.o(x + l * 0.3, y - l * 0.05, l * 0.04, d);
        },
        whale(x, y, l, A, B) {
            k.fillStyle = A;
            k.beginPath();
            k.moveTo(x + l * 0.5, y);
            k.bezierCurveTo(x + l * 0.46, y - l * 0.3, x + l * 0.05, y - l * 0.26, x - l * 0.34, y - l * 0.02);
            k.lineTo(x - l * 0.6, y - l * 0.24);
            k.lineTo(x - l * 0.53, y - l * 0.03);
            k.lineTo(x - l * 0.64, y + l * 0.13);
            k.lineTo(x - l * 0.34, y + l * 0.07);
            k.bezierCurveTo(x - l * 0.1, y + l * 0.24, x + l * 0.46, y + l * 0.26, x + l * 0.5, y);
            k.fill();
            k.fillStyle = B;
            k.beginPath();
            k.moveTo(x + l * 0.49, y + l * 0.03);
            k.bezierCurveTo(x + l * 0.3, y + l * 0.1, x, y + l * 0.07, x - l * 0.16, y + l * 0.12);
            k.bezierCurveTo(x + l * 0.06, y + l * 0.25, x + l * 0.44, y + l * 0.24, x + l * 0.49, y + l * 0.03);
            k.fill();
            for (let i = 0; i < 4; i++)
                P.ln(
                    [
                        [x + l * (0.38 - i * 0.1), y + l * 0.09],
                        [x + l * (0.32 - i * 0.1), y + l * 0.17],
                    ],
                    A,
                    3
                );
            P.o(x + l * 0.3, y - l * 0.03, l * 0.022, '#fff');
            P.leaf(x + l * 0.08, y + l * 0.08, l * 0.24, 2.2, A);
        },
        bird(x, y, l, c, d) {
            P.leaf(x - l * 0.5, y + l * 0.05, l, -0.08, c);
            P.leaf(x, y, l * 0.72, -2.25, c);
            P.leaf(x + l * 0.06, y, l * 0.62, -1.85, d);
            P.poly(
                [
                    [x - l * 0.4, y],
                    [x - l * 0.85, y - l * 0.08],
                    [x - l * 0.76, y + l * 0.05],
                    [x - l * 0.88, y + l * 0.16],
                ],
                c
            );
            P.poly(
                [
                    [x + l * 0.4, y - l * 0.1],
                    [x + l * 0.64, y - l * 0.03],
                    [x + l * 0.42, y + l * 0.04],
                ],
                '#ffb52e'
            );
            P.o(x + l * 0.36, y - l * 0.05, l * 0.03, '#fff');
        },
        oct(x, y, r, c, d) {
            for (let i = 0; i < 6; i++) {
                const a = (i - 2.5) * 0.44;
                k.strokeStyle = c;
                k.lineCap = 'round';
                k.lineWidth = r * 0.3;
                k.beginPath();
                k.moveTo(x + Math.sin(a) * r * 0.5, y + r * 0.5);
                k.bezierCurveTo(
                    x + Math.sin(a) * r * 1.4,
                    y + r * 1.1,
                    x + Math.sin(a) * r * 1.2,
                    y + r * 1.7,
                    x + Math.sin(a) * r * 2.5,
                    y + r * (1.4 + (i % 2) * 0.5)
                );
                k.stroke();
                for (let j = 0; j < 3; j++)
                    P.o(x + Math.sin(a) * r * (1.15 + j * 0.3), y + r * (1.05 + j * 0.22), r * 0.07, d);
            }
            P.o(x, y, r, c, r * 0.95);
            for (const s of [-1, 1]) {
                P.o(x + s * r * 0.36, y + r * 0.1, r * 0.2, '#fff');
                P.o(x + s * r * 0.36, y + r * 0.13, r * 0.1, '#111');
            }
        },
        rose(x, y, r, c, d) {
            for (let i = 0; i < 7; i++) {
                const a = (i * T) / 7;
                P.o(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.56, i % 2 ? c : d);
            }
            for (let i = 0; i < 5; i++) {
                const a = (i * T) / 5 + 0.5;
                P.ring(
                    x + Math.cos(a) * r * 0.16,
                    y + Math.sin(a) * r * 0.16,
                    r * (0.5 - i * 0.07),
                    i % 2 ? d : c,
                    r * 0.14,
                    a,
                    a + 3.4
                );
            }
            P.o(x, y, r * 0.16, d);
        },
        moon(x, y, r, c, d) {
            P.o(x, y, r, c);
            P.o(x + r * 0.42, y - r * 0.1, r * 0.86, d);
        },
        rib(c, d) {
            for (let i = 0; i < 15; i++) {
                const x = 30 + i * 68;
                P.o(x, 190, 30, c, 24);
                P.o(x, 190, 13, d, 9);
                P.poly(
                    [
                        [x - 14, 172],
                        [x - 30, 110],
                        [x + 12, 170],
                    ],
                    c
                );
                k.strokeStyle = c;
                k.lineWidth = 15;
                k.lineCap = 'round';
                k.beginPath();
                k.moveTo(x, 210);
                k.bezierCurveTo(x + 34, 280, x + 20, 360, x - 46, 410);
                k.stroke();
            }
        },
        fw(x, y, r, C) {
            for (let j = 0; j < 3; j++)
                for (let i = 0; i < 16; i++) {
                    const a = (i * T) / 16 + j * 0.2,
                        q = r * (0.4 + j * 0.3);
                    P.ln(
                        [
                            [x + Math.cos(a) * q * 0.72, y + Math.sin(a) * q * 0.72],
                            [x + Math.cos(a) * q, y + Math.sin(a) * q],
                        ],
                        C[j % C.length],
                        r * 0.045
                    );
                    P.o(x + Math.cos(a) * q, y + Math.sin(a) * q, r * 0.045, '#fff');
                }
            P.o(x, y, r * 0.1, '#fff');
        },
        aur(C, z) {
            for (let b = 0; b < 3; b++)
                for (let i = 0; i < 128; i++) {
                    const x = i * 8,
                        t = (i / 128) * T,
                        y = 130 + b * 100 + Math.sin(t * (1 + b) + b) * 60,
                        g = k.createLinearGradient(0, y - 120, 0, y + 150),
                        a = Math.round((0.35 + 0.3 * Math.sin(t * 7 + b * 2)) * (z || 1) * 255)
                            .toString(16)
                            .padStart(2, '0');
                    g.addColorStop(0, C[0] + '00');
                    g.addColorStop(0.45, C[b % C.length] + a);
                    g.addColorStop(0.7, C[(b + 1) % C.length] + a);
                    g.addColorStop(1, C[(b + 1) % C.length] + '00');
                    k.fillStyle = g;
                    k.fillRect(x, 0, 9, H);
                }
        },
        pla(x, y, r, A, B, rg) {
            const g = k.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
            g.addColorStop(0, A);
            g.addColorStop(1, B);
            P.o(x, y, r, g);
            if (rg) {
                k.save();
                k.translate(x, y);
                k.rotate(-0.35);
                k.strokeStyle = rg;
                k.lineWidth = r * 0.16;
                k.beginPath();
                k.ellipse(0, 0, r * 1.75, r * 0.42, 0, -0.35, Math.PI + 0.35);
                k.stroke();
                k.restore();
            }
        },
        spiral(x, y, r, C, n) {
            for (let i = 0; i < n; i++) {
                const t = R(),
                    a = t * 9 + (R() < 0.5 ? 0 : Math.PI) + (R() - 0.5) * 0.7,
                    q = r * Math.pow(t, 0.8);
                P.o(x + Math.cos(a) * q * 1.5, y + Math.sin(a) * q * 0.75, 1 + R() * 2.6, pick(C));
            }
            P.bl(x, y, r * 0.5, C[0], 0.9);
        },
        tree(x, y, l, a, w, c, n) {
            const x1 = x + Math.cos(a) * l,
                y1 = y + Math.sin(a) * l;
            P.ln(
                [
                    [x, y],
                    [x1, y1],
                ],
                c,
                w
            );
            if (n)
                for (const d of [-0.45, 0.4])
                    P.tree(x1, y1, l * (0.68 + R() * 0.16), a + d + (R() - 0.5) * 0.3, w * 0.66, c, n - 1);
        },
        pipe(y, h, c, hi, lo) {
            const g = k.createLinearGradient(0, y, 0, y + h);
            g.addColorStop(0, lo);
            g.addColorStop(0.3, hi);
            g.addColorStop(0.55, c);
            g.addColorStop(1, lo);
            k.fillStyle = g;
            k.fillRect(0, y, W, h);
        },
        box(x, y, w, h, c) {
            k.fillStyle = c;
            k.fillRect(x, y, w, h);
        },
    };
    return P;
}
const WSK_ART = {
    // アサルトライフル
    'ar-c1': [
        (p) => {
            p.f('#dfe8c4');
            p.lvs(70, 60, 120, ['#8cc63f', '#b4de6a', '#6aa52c'], '#eef7d8', -1.2, 1.6);
        },
        '#4d7a24',
        '#2a3a1c',
    ],
    'ar-c2': [
        (p) => {
            p.f('#d9bf8c');
            p.camo(['#c4a56c', '#ecd9ae', '#a88752'], 9, 74);
            for (let i = 0; i < 7; i++) p.wv(40 + i * 72, 12, 3, '#f4e6c4', 5, i);
        },
        '#6d5636',
        '#2e281f',
    ],
    'ar-r1': [
        (p) => {
            p.sea(44, '#f1f7ff', '#1a4e9c');
        },
        '#123463',
        '#0d1a2c',
        null,
        { m: [1, 0, 0] },
    ],
    'ar-r2': [
        (p) => {
            p.f('#0b1424');
            p.grid(32, '#123250', 2);
            for (let i = 0; i < 9; i++) {
                const y = 40 + i * 54;
                p.ln(
                    [
                        [0, y],
                        [300 + i * 30, y],
                        [360 + i * 30, y - 46],
                        [1024, y - 46],
                    ],
                    i % 2 ? '#1fd6ff' : '#2a72ff',
                    i % 2 ? 9 : 4
                );
            }
        },
        '#0f2f4d',
        '#0a1018',
        (p) => {
            for (let i = 1; i < 9; i += 2) {
                const y = 40 + i * 54;
                p.ln(
                    [
                        [0, y],
                        [300 + i * 30, y],
                        [360 + i * 30, y - 46],
                        [1024, y - 46],
                    ],
                    '#0f7fa0',
                    8
                );
            }
        },
    ],
    'ar-l1': [
        (p) => {
            p.g(0, 0, 1024, 0, '#2a0508', '#8c0c14', '#e0261c');
            p.fl(['#b3121a', '#ff4a1c', '#ffb02e'], 420, 9);
            p.sp(60, 2, 7, ['#ffd27a', '#ff6a2a']);
        },
        '#3a0a0e',
        '#16090a',
        (p) => {
            p.f('#000');
            p.fl(['#3a0804', '#a02808', '#e08020'], 420, 9);
        },
        { m: [1, 0.55, 0], f: [0, 0, 3] },
    ],
    'ar-l2': [
        (p) => {
            p.f('#1b0d10');
            p.scale(30, ['#2c1216', '#3a161a', '#240d11'], '#0e0507');
            p.rib('#efe3c8', '#5a1418');
        },
        '#7a1418',
        '#120a0b',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 15; i++) p.bl(30 + i * 68, 190, 42, '#ff2a1a', 0.8);
        },
        { m: [1, 0.3, 0], f: [0, 0, 2] },
    ],
    'ar-m1': [
        (p) => {
            p.f('#0b0628');
            p.neb(['#5b1fd0', '#1c55e0', '#c42aa8', '#2ab0e0'], 26, 90, 230, 0.75);
            p.stars(420, 3.2);
        },
        '#3a1a86',
        '#0c0a1c',
        (p) => {
            p.f('#000');
            p.neb(['#5a18c0', '#1048c0', '#a01888'], 12, 80, 170, 0.5);
            p.stars(160, 3.5);
            for (let i = 0; i < 9; i++) p.twk(p.R() * 1024, p.R() * 512, 22, '#ffffff');
        },
        { m: [1, 0.8, 0], f: [0.02, 0, 1.6] },
    ],
    'ar-m2': [
        (p) => {
            p.g(0, 0, 1024, 512, '#05030c', '#150a30', '#05030c');
            p.sharp(['#1d1040', '#0d0722', '#2a1660'], 60, 70);
            p.claw(330, 250, 430, 26, '#b48cff', 3);
            p.claw(780, 260, 360, 18, '#7a48ff', 3);
        },
        '#1b0f3a',
        '#07060d',
        (p) => {
            p.f('#000');
            p.claw(330, 250, 430, 26, '#9a5cff', 3);
            p.claw(780, 260, 360, 18, '#6a30ff', 3);
            p.stars(60, 2.5, '#c9b0ff');
        },
        { m: [1, 0.6, 0], f: [0, 0, 3.4] },
    ],
    // バースト
    'burst-c1': [
        (p) => {
            p.f('#c9f2df');
            p.st(0.6, 90, 36, '#8fdcb8');
            p.st(0.6, 90, 9, '#ffffff');
        },
        '#3f9c78',
        '#22443a',
    ],
    'burst-c2': [
        (p) => {
            p.f('#c89a60');
            p.st(0, 9, 3, '#bb8c52');
            p.box(0, 150, 1024, 64, '#e3c48c');
            p.scr(40, '#a87a42', 3);
            for (const x of [180, 560, 860]) {
                p.box(x, 290, 96, 70, '#4a3018');
                p.poly(
                    [
                        [x + 20, 350],
                        [x + 48, 302],
                        [x + 76, 350],
                    ],
                    '#c89a60'
                );
            }
        },
        '#8c6334',
        '#3a2a18',
    ],
    'burst-r1': [
        (p) => {
            p.g(0, 0, 0, 512, '#eafaff', '#5fbde8', '#1d5fa8');
            for (let i = 0; i < 26; i++) {
                const x = i * 41,
                    h = 130 + p.R() * 280;
                p.poly(
                    [
                        [x, 0],
                        [x + 46, 0],
                        [x + 22 + p.R() * 8, h],
                    ],
                    i % 2 ? '#ffffff' : '#a9e4fb'
                );
                p.ln(
                    [
                        [x + 14, 6],
                        [x + 20, h * 0.7],
                    ],
                    '#dff6ff',
                    4
                );
            }
        },
        '#1e5a96',
        '#12283e',
    ],
    'burst-r2': [
        (p) => {
            p.f('#06221c');
            p.cir(44, '#27c98a', '#eaffd0');
        },
        '#0e4a38',
        '#08120f',
        (p) => {
            p.f('#000');
            p.cir(44, '#0c5a3c', '#50a060');
        },
    ],
    'burst-l1': [
        (p) => {
            p.cell(34, ['#1c1012', '#2a1614', '#150b0d'], '#ff6a14', 5);
        },
        '#3a1210',
        '#130b0c',
        (p) => {
            p.cell(34, ['#000000', '#000000', '#000000'], '#ff5a0c', 5);
        },
        { m: [1, 0.7, 0], f: [0, 0, 2.2] },
    ],
    'burst-l2': [
        (p) => {
            p.g(0, 0, 0, 512, '#5b2a16', '#8c4a22', '#3c1a10');
            for (const [x, y, r] of [
                [120, 180, 120],
                [330, 330, 96],
                [520, 170, 110],
                [700, 320, 120],
                [900, 180, 110],
            ])
                p.gear(x, y, r, '#d9a24a', '#5a2c18', 14);
            for (const [x, y, r] of [
                [230, 120, 48],
                [620, 80, 44],
                [430, 410, 52],
                [810, 70, 50],
            ])
                p.gear(x, y, r, '#b8482a', '#3c1a10', 10);
        },
        '#6a3018',
        '#1c120e',
        (p) => {
            p.f('#000');
            for (const [x, y, r] of [
                [120, 180, 120],
                [330, 330, 96],
                [520, 170, 110],
                [700, 320, 120],
                [900, 180, 110],
            ])
                p.ring(x, y, r * 0.66, '#c04010', 9);
        },
        { m: [1, 0.2, 0], f: [0, 0, 2.6] },
    ],
    'burst-m1': [
        (p) => {
            p.g(0, 0, 0, 512, '#0b3a78', '#0a1c52', '#05072a');
            for (let i = 0; i < 6; i++) {
                const x = 90 + i * 175,
                    y = 150 + p.R() * 130,
                    r = 34 + p.R() * 24;
                p.o(x, y, r, '#b07aff', r * 0.7);
                p.box(x - r, y, r * 2, r * 0.5, '#0a1f58');
                for (let j = -2; j < 3; j++)
                    p.ln(
                        [
                            [x + j * r * 0.35, y],
                            [x + j * r * 0.45 + 9, y + 60],
                            [x + j * r * 0.3, y + 130],
                        ],
                        '#7a5cff',
                        4
                    );
            }
            p.sp(60, 2, 8, ['#4fd8ff', '#9ff0ff']);
        },
        '#0a2a66',
        '#060a1c',
        (p) => {
            p.f('#000');
            p.sp(50, 3, 9, ['#18a8ff', '#40e0ff', '#8a50ff']);
            p.neb(['#1030a0', '#5a20c0'], 9, 90, 170, 0.6);
        },
        { m: [1, 0.7, 0], f: [0, 0.03, 1.5] },
    ],
    'burst-m2': [
        (p) => {
            p.g(0, 0, 0, 512, '#2a1458', '#4a2a8c', '#1a0c3a');
            p.brick(64, 32, '#1c0e3e', 2, ['#33206a', '#3c2678', '#2c1a5c']);
            p.clk(260, 230, 170, '#f4e9ff', '#4a2490', 5.8, 0.4);
            p.clk(740, 240, 190, '#f4e9ff', '#4a2490', 1.2, 3.2);
        },
        '#3a2070',
        '#140c26',
        (p) => {
            p.f('#000');
            p.o(260, 230, 150, '#4a2a90');
            p.o(740, 240, 170, '#4a2a90');
            for (let i = 0; i < 12; i++) p.bl(500 + Math.cos(i) * 30, i * 46, 30, '#b070ff', 0.6);
        },
        { m: [1, 0.5, 0], f: [0, 0, 6.2] },
    ],
    // ワイルドキャット
    'wildcat-c1': [
        (p) => {
            p.f('#fbf6ec');
            p.camo(['#e8913a', '#2b2523'], 7, 92);
        },
        '#e8913a',
        '#2b2523',
    ],
    'wildcat-c2': [
        (p) => {
            p.f('#f6f4ee');
            const C = ['#2f7de0', '#e8433f', '#3bb54a', '#f0b429', '#333333'];
            for (let i = 0; i < 46; i++) {
                const x = p.R() * 1024,
                    y = p.R() * 512,
                    c = p.pick(C),
                    q = i % 5;
                if (q === 0) p.ring(x, y, 26, c, 6);
                else if (q === 1)
                    p.ln(
                        [0, 1, 2, 3, 4, 5].map((j) => [x + j * 16, y + (j % 2) * 24]),
                        c,
                        6
                    );
                else if (q === 2) {
                    p.twk(x, y, 34, c);
                } else if (q === 3)
                    p.ln(
                        Array.from({ length: 24 }, (_, j) => [
                            x + Math.cos(j * 0.8) * j * 1.5,
                            y + Math.sin(j * 0.8) * j * 1.5,
                        ]),
                        c,
                        5
                    );
                else {
                    p.ring(x, y, 24, c, 5);
                    p.o(x - 8, y - 6, 3, c);
                    p.o(x + 8, y - 6, 3, c);
                    p.ring(x, y, 13, c, 4, 0.3, 2.8);
                }
            }
        },
        '#3b3f4a',
        '#22242b',
    ],
    'wildcat-r1': [
        (p) => {
            p.g(0, 0, 0, 512, '#ffffff', '#dcefff', '#9cc8ec');
            p.tig('#1d3a5c', 17);
        },
        '#1d3a5c',
        '#10202f',
    ],
    'wildcat-r2': [
        (p) => {
            p.g(0, 0, 0, 512, '#dffaff', '#7fe0f4', '#36b4dc');
            for (let i = 0; i < 90; i++) {
                const r = 5 + p.R() * 24,
                    x = p.R() * 1024,
                    y = p.R() * 512;
                p.ring(x, y, r, '#ffffff', 3);
                p.o(x - r * 0.35, y - r * 0.35, r * 0.2, '#ffffff');
            }
        },
        '#1f8ec0',
        '#15455c',
    ],
    'wildcat-l1': [
        (p) => {
            p.g(0, 0, 0, 512, '#ff9a2e', '#ee5a1c', '#a81c12');
            p.leo('#1f0a08', '#c8340f', 112);
        },
        '#7a130c',
        '#170a0a',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 9; i++) p.bl(i * 128, 260, 130, '#ff4a10', 0.35);
        },
        { m: [1, 0.5, 0], f: [0, 0, 2.4] },
    ],
    'wildcat-l2': [
        (p) => {
            p.f('#140a0c');
            p.fth(34, ['#1f1013', '#28151a', '#190c0f'], '#3a2026');
            p.claw(150, 250, 420, 30, '#ff2f2c', 3);
            p.claw(520, 260, 420, 30, '#ff2f2c', 3);
            p.claw(860, 250, 420, 30, '#ff2f2c', 3);
        },
        '#4a0c10',
        '#120a0b',
        (p) => {
            p.f('#000');
            for (const x of [150, 520, 860]) p.claw(x, 255, 420, 26, '#e01818', 3);
        },
        { m: [1, 0.3, 0], f: [0, 0, 3.6] },
    ],
    'wildcat-m1': [
        (p) => {
            p.g(0, 0, 1024, 0, '#150a30', '#3a1470', '#150a30');
            p.neb(['#8a2ae0', '#3a1ab0'], 12, 90, 190, 0.7);
            p.cat(210, 260, 120, '#0c0618', '#7dffd0');
            p.cat(560, 250, 140, '#0c0618', '#ff7de0');
            p.cat(890, 260, 110, '#0c0618', '#ffe27a');
        },
        '#2a1060',
        '#0c0716',
        (p) => {
            p.f('#000');
            for (const [x, y, r, c] of [
                [210, 260, 120, '#40ffb0'],
                [560, 250, 140, '#ff40d0'],
                [890, 260, 110, '#ffc830'],
            ])
                for (const s of [-1, 1]) {
                    p.bl(x + s * r * 0.4, y - r * 0.1, r * 0.6, c, 0.5);
                    p.o(x + s * r * 0.4, y - r * 0.1, r * 0.22, c, r * 0.27);
                    p.o(x + s * r * 0.4, y - r * 0.1, r * 0.06, '#000', r * 0.24);
                }
        },
        { m: [1, 0.5, 0], f: [0, 0, 2.6] },
    ],
    'wildcat-m2': [
        (p) => {
            p.g(0, 0, 1024, 512, '#f0d8ff', '#b47aff', '#5a24c0');
            for (let i = 0; i < 9; i++) {
                const x = 60 + i * 113,
                    y = i % 2 ? 190 : 310,
                    r = 42;
                p.o(x, y + 10, r, '#2a0e5c', r * 0.82);
                for (let j = 0; j < 4; j++) p.o(x + (j - 1.5) * 26, y - 44 + Math.abs(j - 1.5) * 10, 15, '#2a0e5c', 19);
            }
            p.stars(160, 3);
        },
        '#4a1ca0',
        '#140a28',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 9; i++) {
                const x = 60 + i * 113,
                    y = i % 2 ? 190 : 310;
                p.ring(x, y + 4, 66, '#a040ff', 7);
            }
            p.stars(70, 3);
        },
        { m: [1, 0.5, 0], f: [0, 0, 4.2] },
    ],
    // スナイパー
    'sniper-c1': [
        (p) => {
            p.f('#6c8a3c');
            for (let i = 0; i < 420; i++) {
                const x = p.R() * 1024,
                    y = p.R() * 512,
                    a = -0.5 + (p.R() - 0.5) * 0.7;
                p.ln(
                    [
                        [x, y],
                        [x + Math.cos(a) * 54, y + Math.sin(a) * 54],
                    ],
                    p.pick(['#40602a', '#8fb04e', '#2c4620', '#a9c468']),
                    4
                );
            }
        },
        '#3b2c1c',
        '#1f1a14',
    ],
    'sniper-c2': [
        (p) => {
            p.f('#f2ead6');
            p.grid(24, '#c9d8cc', 2);
            p.grid(120, '#86a898', 3);
            for (let i = 0; i < 6; i++) p.wv(70 + i * 76, 24, 1.5, '#c05a3a', 4, i * 0.5);
            for (const x of [200, 540, 860]) {
                p.ring(x, 250, 44, '#26384a', 5);
                p.ln(
                    [
                        [x - 62, 250],
                        [x + 62, 250],
                    ],
                    '#26384a',
                    4
                );
                p.ln(
                    [
                        [x, 188],
                        [x, 312],
                    ],
                    '#26384a',
                    4
                );
            }
        },
        '#3e5a50',
        '#232c2a',
    ],
    'sniper-r1': [
        (p) => {
            p.g(0, 0, 1024, 0, '#eef8ff', '#a8d4ee', '#dff1fb');
            p.cell(70, ['#e4f4fd', '#c3e2f4', '#a4d0ea'], '#ffffff', 2);
            p.scr(120, '#ffffff', 2);
        },
        '#4a86ac',
        '#1f3646',
    ],
    'sniper-r2': [
        (p) => {
            p.g(0, 0, 0, 512, '#0a1e50', '#16489c', '#0a1e50');
            p.stars(200, 2.5);
            for (let i = 0; i < 9; i++) {
                const x = 120 + i * 108,
                    y = 90 + p.R() * 320,
                    l = 130 + p.R() * 130;
                p.poly(
                    [
                        [x - l, y + l * 0.45],
                        [x - 4, y - 8],
                        [x + 4, y + 8],
                    ],
                    '#7fd6ff'
                );
                p.twk(x, y, 26, '#ffffff');
            }
        },
        '#122c66',
        '#0a1122',
    ],
    'sniper-l1': [
        (p) => {
            p.g(0, 0, 1024, 0, '#170508', '#5a0c14', '#170508');
            p.bl(560, 250, 300, '#ff3a2a', 0.5);
            p.o(560, 250, 138, '#e8281e');
            p.o(520, 210, 26, '#b81a14');
            p.o(600, 290, 38, '#b81a14');
            p.o(580, 190, 16, '#b81a14');
            for (let i = 0; i < 9; i++) p.cld(i * 130, 120 + ((i * 97) % 300), 26, 'rgba(18,5,8,.82)');
        },
        '#3c0a10',
        '#100709',
        (p) => {
            p.f('#000');
            p.bl(560, 250, 280, '#c01810', 0.6);
            p.o(560, 250, 132, '#a01810');
        },
        { m: [1, 0.5, 0], f: [0, 0, 1.6] },
    ],
    'sniper-l2': [
        (p) => {
            p.g(0, 0, 0, 512, '#a81c1c', '#5a0c10', '#1a0608');
            p.fth(44, ['#15090c', '#201014', '#0e0608'], '#3c1a20');
            for (const [x, y, l] of [
                [250, 200, 210],
                [610, 300, 230],
                [900, 190, 180],
            ]) {
                p.bird(x, y, l, '#050203', '#16080a');
                p.o(x + l * 0.36, y - l * 0.05, 7, '#ff3a2a');
            }
        },
        '#4a0c10',
        '#0e0708',
        (p) => {
            p.f('#000');
            for (const [x, y, l] of [
                [250, 200, 210],
                [610, 300, 230],
                [900, 190, 180],
            ])
                p.bl(x + l * 0.36, y - l * 0.05, 30, '#ff2010', 1);
        },
        { m: [1, 0.4, 0], f: [0, 0, 2] },
    ],
    'sniper-m1': [
        (p) => {
            p.g(0, 0, 0, 512, '#060a2a', '#101450', '#060a2a');
            for (let i = 0; i < 46; i++)
                p.bl(
                    i * 23,
                    256 + Math.sin(i / 7) * 60,
                    60 + p.R() * 50,
                    p.pick(['#5a4ad8', '#8a5ae8', '#3a80e0', '#c890ff']),
                    0.5
                );
            for (let i = 0; i < 620; i++) {
                const x = p.R() * 1024,
                    y = 256 + Math.sin(x / 161) * 60 + (p.R() + p.R() - 1) * 120;
                p.o(x, y, 0.8 + p.R() * p.R() * 3, '#ffffff');
            }
        },
        '#1c1a66',
        '#080a1c',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 30; i++)
                p.bl(i * 35, 256 + Math.sin((i * 35) / 161) * 60, 70, p.pick(['#2a20a0', '#5a28b0', '#1850a0']), 0.5);
            for (let i = 0; i < 220; i++) {
                const x = p.R() * 1024;
                p.o(x, 256 + Math.sin(x / 161) * 60 + (p.R() + p.R() - 1) * 110, 1 + p.R() * 2.6, '#ffffff');
            }
        },
        { m: [1, 0.85, 0], f: [0.03, 0, 1.4] },
    ],
    'sniper-m2': [
        (p) => {
            p.g(0, 0, 1024, 0, '#f4f0fa', '#cfc4e4', '#191226', '#050308');
            for (let i = 0; i < 90; i++) {
                const x = 380 + p.R() * 520,
                    r = 4 + p.R() * 22;
                p.poly(
                    [
                        [x, p.R() * 512],
                        [x + r, p.R() * 512],
                        [x + r * 0.5, p.R() * 512],
                    ],
                    p.R() < 0.5 ? 'rgba(244,240,250,.5)' : 'rgba(10,6,18,.5)'
                );
            }
            p.ln(
                [
                    [0, 256],
                    [1024, 256],
                ],
                '#8a50e0',
                4
            );
        },
        '#1c1430',
        '#08060c',
        (p) => {
            p.f('#000');
            p.ln(
                [
                    [0, 256],
                    [1024, 256],
                ],
                '#a060ff',
                9
            );
            for (let i = 0; i < 24; i++) p.bl(p.R() * 1024, 200 + p.R() * 112, 26, '#7a30ff', 0.7);
        },
        { m: [1, 0.8, 0], f: [0.06, 0, 1.1] },
    ],
    // ショットガン
    'shotgun-c1': [
        (p) => {
            p.f('#d8432e');
            p.box(0, 0, 1024, 210, '#e85a40');
            p.riv(226, '#9c2a1c');
            p.riv(380, '#9c2a1c');
            p.scr(70, '#f0a08c', 2);
            for (const x of [330, 730]) {
                p.box(x, 250, 120, 56, '#d8dbe0');
                p.box(x + 42, 238, 36, 20, '#8a9099');
            }
        },
        '#7a8089',
        '#34383e',
    ],
    'shotgun-c2': [
        (p) => {
            p.f('#9a6a3c');
            p.wood(['#7c5028', '#b98750', '#6a4220', '#c99a62'], 60);
        },
        '#5c3a1e',
        '#2a1c12',
    ],
    'shotgun-r1': [
        (p) => {
            p.g(0, 0, 0, 512, '#bfe9ff', '#3aa0e0', '#0e4a90');
            for (let j = 0; j < 4; j++) {
                p.wf(190 + j * 74, 30, 4 - j * 0.5, ['#5cc0f0', '#2a8cd4', '#1868b0', '#0e4a90'][j], j);
                p.wv(190 + j * 74, 30, 4 - j * 0.5, '#ffffff', 9, j);
            }
            p.sp(120, 2, 9, ['#ffffff', '#dff4ff']);
        },
        '#124a86',
        '#0c2036',
    ],
    'shotgun-r2': [
        (p) => {
            p.g(0, 0, 0, 512, '#7fd4f4', '#2a84c4', '#0e3c78');
            p.whale(290, 250, 400, '#173a66', '#e6f2fb');
            p.whale(780, 270, 360, '#173a66', '#e6f2fb');
            for (let i = 0; i < 40; i++) p.ring(p.R() * 1024, p.R() * 512, 4 + p.R() * 10, '#dff4ff', 2.5);
        },
        '#123460',
        '#0b1a2c',
    ],
    'shotgun-l1': [
        (p) => {
            p.g(0, 0, 0, 512, '#2a1310', '#3a1a14', '#170a09');
            p.riv(90, '#5a3026');
            for (let i = 0; i < 9; i++) {
                const x = 40 + i * 120;
                p.box(x, 180, 66, 150, '#120707');
                p.box(x + 7, 190, 52, 132, i % 2 ? '#ff7a1a' : '#ffb02e');
                p.box(x + 7, 260, 52, 62, '#ffd86a');
            }
            p.riv(420, '#5a3026');
        },
        '#4a1a12',
        '#140b0a',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 9; i++) {
                const x = 40 + i * 120;
                p.bl(x + 33, 256, 110, '#c03a08', 0.5);
                p.box(x + 7, 190, 52, 132, '#e06010');
            }
        },
        { m: [1, 0.3, 0], f: [0, 0, 5] },
    ],
    'shotgun-l2': [
        (p) => {
            p.f('#0f7a4a');
            for (let i = 0; i < 90; i++)
                p.ring(p.R() * 1024, p.R() * 512, 22, '#e9f4e0', 6, p.R() * 6, p.R() * 6 + 4.4);
            p.lion(250, 255, 148);
            p.lion(700, 255, 160);
        },
        '#a8141c',
        '#1c0c0c',
        (p) => {
            p.f('#000');
            for (const [x, r] of [
                [250, 148],
                [700, 160],
            ])
                for (const s of [-1, 1]) p.bl(x + s * r * 0.36, 255 - r * 0.2, r * 0.3, '#ffb020', 0.9);
        },
        { m: [1, 0.15, 0], f: [0, 0, 2.2] },
    ],
    'shotgun-m1': [
        (p) => {
            p.g(0, 0, 0, 512, '#1a1038', '#372470', '#120a28');
            for (let i = 0; i < 20; i++)
                p.cld(
                    p.R() * 1024,
                    p.R() * 512,
                    40 + p.R() * 30,
                    p.pick(['rgba(70,50,130,.7)', 'rgba(34,20,74,.8)', 'rgba(110,84,180,.5)'])
                );
            for (let i = 0; i < 5; i++) {
                const x = i * 220;
                p.bolt(x, 0, x + 110, 512, '#d8c0ff', 7, 90, 1);
            }
        },
        '#2a1a5c',
        '#0d0a18',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 20; i++) {
                p.R();
                p.R();
                p.R();
                p.R();
            }
            for (let i = 0; i < 5; i++) {
                const x = i * 220;
                p.bolt(x, 0, x + 110, 512, '#a070ff', 10, 90, 1);
            }
        },
        { m: [1, 0.6, 0], f: [0.11, 0, 9] },
    ],
    'shotgun-m2': [
        (p) => {
            p.brick(96, 56, '#150c26', 3, ['#2c1e46', '#352652', '#251839']);
            for (const x of [180, 510, 840]) {
                p.box(x - 74, 130, 148, 300, '#0b0616');
                p.o(x, 140, 74, '#0b0616');
                p.box(x - 56, 150, 112, 280, '#6a34d0');
                p.o(x, 156, 56, '#6a34d0');
                for (let j = -2; j < 3; j++) p.box(x + j * 24 - 4, 96, 8, 340, '#0b0616');
            }
        },
        '#2c1a50',
        '#0c0814',
        (p) => {
            p.f('#000');
            for (const x of [180, 510, 840]) {
                p.bl(x, 270, 200, '#5a18d0', 0.6);
                p.box(x - 56, 150, 112, 280, '#8a40ff');
                p.o(x, 156, 56, '#8a40ff');
                for (let j = -2; j < 3; j++) p.box(x + j * 24 - 4, 96, 8, 340, '#000');
            }
        },
        { m: [1, 0.3, 0], f: [0, 0, 2] },
    ],
    // RPG-7
    'rpg-c1': [
        (p) => {
            p.g(0, 0, 1024, 0, '#ff9a2e', '#f57a18', '#ffb050');
            for (let i = 0; i < 46; i++) {
                const x = p.R() * 1024,
                    y = p.R() * 512;
                p.ln(
                    [
                        [x, y],
                        [x + 3, y + 40 + p.R() * 50],
                    ],
                    '#d85e0c',
                    5
                );
            }
        },
        '#3f9a34',
        '#245a20',
    ],
    'rpg-c2': [
        (p) => {
            for (let j = 0; j < 4; j++) p.pipe(j * 128, 128, '#4a9a5c', '#a4dcae', '#1e5a30');
            for (const x of [150, 470, 790]) {
                p.box(x, 0, 54, 512, '#c9a13a');
                p.box(x + 8, 0, 9, 512, '#f0d488');
            }
        },
        '#2c6a3c',
        '#26302a',
    ],
    'rpg-r1': [
        (p) => {
            p.g(0, 0, 0, 512, '#d4f0ff', '#8cccf0', '#1c5c9c');
            for (let i = 0; i < 12; i++) {
                const x = i * 92,
                    h = 130 + p.R() * 150;
                p.poly(
                    [
                        [x - 70, 270],
                        [x - 10, 270 - h],
                        [x + 40, 300 - h * 0.7],
                        [x + 80, 270],
                    ],
                    '#ffffff'
                );
                p.poly(
                    [
                        [x - 10, 270 - h],
                        [x + 40, 300 - h * 0.7],
                        [x + 80, 270],
                        [x, 270],
                    ],
                    '#b4def4'
                );
                p.poly(
                    [
                        [x - 70, 276],
                        [x + 80, 276],
                        [x + 30, 276 + h],
                        [x - 20, 276 + h * 0.8],
                    ],
                    '#3a86c0'
                );
            }
            p.box(0, 268, 1024, 8, '#ffffff');
        },
        '#1a4c80',
        '#10263a',
    ],
    'rpg-r2': [
        (p) => {
            p.g(0, 0, 0, 512, '#0c1a4a', '#163a86', '#0a1236');
            p.fw(150, 180, 130, ['#4fd0ff', '#ffffff', '#ffd23a']);
            p.fw(430, 320, 150, ['#ff6fa8', '#ffd0e4', '#4fd0ff']);
            p.fw(720, 180, 140, ['#7dff9a', '#ffffff', '#4fd0ff']);
            p.fw(950, 330, 120, ['#ffd23a', '#fff4c0', '#ff6fa8']);
            p.stars(80, 2);
        },
        '#d8332e',
        '#1a1c2c',
    ],
    'rpg-l1': [
        (p) => {
            p.g(0, 0, 0, 512, '#1a0808', '#5a1410', '#1a0808');
            for (const x of [180, 540, 900]) {
                p.poly(
                    [
                        [x - 190, 430],
                        [x - 44, 190],
                        [x + 44, 190],
                        [x + 190, 430],
                    ],
                    '#241012'
                );
                p.poly(
                    [
                        [x - 44, 190],
                        [x + 44, 190],
                        [x + 66, 260],
                        [x + 16, 340],
                        [x + 2, 250],
                        [x - 34, 380],
                        [x - 60, 260],
                    ],
                    '#ff6a14'
                );
                p.bl(x, 150, 120, '#ff7a20', 0.9);
                for (let i = 0; i < 12; i++) p.o(x + (p.R() - 0.5) * 200, 150 - p.R() * 130, 3 + p.R() * 7, '#ffc040');
            }
            p.box(0, 430, 1024, 82, '#ff5a10');
            p.wv(432, 8, 9, '#ffc850', 9);
        },
        '#40100c',
        '#140a0a',
        (p) => {
            p.f('#000');
            for (const x of [180, 540, 900]) {
                p.bl(x, 150, 130, '#e04a08', 0.9);
                p.poly(
                    [
                        [x - 44, 190],
                        [x + 44, 190],
                        [x + 66, 260],
                        [x + 16, 340],
                        [x + 2, 250],
                        [x - 34, 380],
                        [x - 60, 260],
                    ],
                    '#d04808'
                );
            }
            p.box(0, 430, 1024, 82, '#c03c08');
        },
        { m: [1, 0.2, 0], f: [0, 0, 3] },
    ],
    'rpg-l2': [
        (p) => {
            p.g(0, 0, 1024, 0, '#c8181c', '#e83a2a', '#a01014');
            p.st(0.5, 64, 6, '#8c0c10');
            for (const x of [170, 510, 850]) p.oni(x, 270, 130, '#d8201e');
        },
        '#3a2410',
        '#1c0e0a',
        (p) => {
            p.f('#000');
            for (const x of [170, 510, 850]) for (const s of [-1, 1]) p.bl(x + s * 52, 255, 44, '#ffb010', 1);
        },
        { m: [1, 0, 0], f: [0, 0, 2.4] },
    ],
    'rpg-m1': [
        (p) => {
            p.g(0, 0, 0, 512, '#080828', '#1a1460', '#080828');
            p.stars(260, 2.4);
            for (let i = 0; i < 40; i++) {
                const t = i / 40;
                p.bl(
                    80 + t * 780,
                    256 + Math.sin(t * 9) * 12,
                    24 + t * 90,
                    t > 0.7 ? '#e0f4ff' : t > 0.4 ? '#6aa8ff' : '#7a3aff',
                    0.4
                );
            }
            p.o(880, 256, 74, '#ffffff');
        },
        '#1c1660',
        '#08081a',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 40; i++) {
                const t = i / 40;
                p.bl(80 + t * 780, 256 + Math.sin(t * 9) * 12, 24 + t * 90, t > 0.6 ? '#70b0ff' : '#5a20e0', 0.22);
            }
            p.o(880, 256, 70, '#c0e4ff');
        },
        { m: [1, 0.5, 0], f: [0, 0, 2.6] },
    ],
    'rpg-m2': [
        (p) => {
            p.g(0, 0, 1024, 0, '#140a24', '#3a1a5c', '#140a24');
            p.crk(4, '#8a3ae0', 5);
            p.clk(300, 256, 190, '#e8dcf8', '#1c0c34', 5.95, 5.8);
            p.clk(780, 256, 190, '#e8dcf8', '#1c0c34', 5.95, 6.1);
            p.sharp(['#1c0c34'], 9, 40);
        },
        '#2c1448',
        '#0c0814',
        (p) => {
            p.f('#000');
            p.crk(4, '#8a30ff', 7);
            p.ring(300, 256, 180, '#a050ff', 12);
            p.ring(780, 256, 180, '#a050ff', 12);
        },
        { m: [1, 0.4, 0], f: [0, 0, 6.28] },
    ],
    // クロスボウ
    'crossbow-c1': [
        (p) => {
            for (let j = 0; j < 5; j++) {
                p.pipe(j * 103, 100, '#7cb342', '#c5e88c', '#4c7a24');
                for (let x = 60 + j * 70; x < 1024; x += 250) {
                    p.box(x, j * 103, 14, 100, '#3e661c');
                    p.box(x + 14, j * 103, 7, 100, '#d9f0b0');
                }
            }
        },
        '#4c7a24',
        '#26341a',
    ],
    'crossbow-c2': [
        (p) => {
            p.brick(256, 74, '#6a4522', 2, ['#c4925a', '#b5834c', '#d2a36a']);
            for (let i = 0; i < 60; i++) {
                const y = p.R() * 512,
                    x = p.R() * 1024;
                p.ln(
                    [
                        [x, y],
                        [x + 90 + p.R() * 90, y + 2],
                    ],
                    '#9a6a38',
                    2.5
                );
            }
            for (let x = 20; x < 1024; x += 128) for (let y = 37; y < 512; y += 148) p.o(x, y, 7, '#5c5f66');
        },
        '#6a4522',
        '#2c231a',
    ],
    'crossbow-r1': [
        (p) => {
            p.g(0, 0, 1024, 0, '#d2f2ff', '#5ab4e4', '#d2f2ff');
            p.tri(74, ['#e9faff', '#a8def6', '#6cc0ea', '#c8ecfb']);
            for (let i = 0; i < 8; i++) {
                const x = 60 + i * 130,
                    y = 100 + p.R() * 310;
                for (let j = 0; j < 6; j++) {
                    const a = j * 1.047;
                    p.ln(
                        [
                            [x, y],
                            [x + Math.cos(a) * 46, y + Math.sin(a) * 46],
                        ],
                        '#ffffff',
                        6
                    );
                }
            }
        },
        '#2a78b0',
        '#15324a',
    ],
    'crossbow-r2': [
        (p) => {
            p.g(0, 0, 1024, 512, '#1f9a78', '#56d8a8', '#0f6a54');
            p.camo(['#34b88c', '#8cf0c8', '#16785e'], 6, 80);
            for (let i = 0; i < 5; i++) {
                p.ring(110 + i * 205, 256, 62, '#e3fff2', 7);
                p.ring(110 + i * 205, 256, 38, '#0c5a46', 9);
            }
        },
        '#0c5a46',
        '#d0a848',
    ],
    'crossbow-l1': [
        (p) => {
            p.g(0, 0, 1024, 0, '#4a0a0a', '#c8281a', '#ffb02e');
            p.fth(54, ['#e8381c', '#ff7a1c', '#ffb02e', '#c01c18'], '#ffe08a');
            p.sp(70, 2, 7, ['#ffe08a']);
        },
        '#7a1410',
        '#1a0c0a',
        (p) => {
            p.f('#000');
            p.neb(['#e04808', '#c02008', '#e08010'], 16, 60, 130, 0.6);
            p.sp(60, 2, 6, ['#ffd060']);
        },
        { m: [1, 0.6, 0], f: [0.05, 0, 3] },
    ],
    'crossbow-l2': [
        (p) => {
            p.f('#16120f');
            for (let i = 0; i < 5; i++) {
                p.wv(60 + i * 100, 36, 2.4, '#3c5a24', 13, i * 1.7);
                for (let j = 0; j < 20; j++) {
                    const x = j * 52 + i * 9,
                        y = 60 + i * 100 + Math.sin((x / 1024) * 15.08 + i * 1.7) * 36;
                    p.poly(
                        [
                            [x - 8, y],
                            [x + 8, y],
                            [x + 14, y + (j % 2 ? 28 : -28)],
                        ],
                        '#5c7a34'
                    );
                }
            }
            for (const [x, y, r] of [
                [120, 170, 74],
                [360, 350, 80],
                [600, 160, 78],
                [820, 340, 84],
                [980, 130, 60],
            ])
                p.rose(x, y, r, '#e01c34', '#8c0c1c');
        },
        '#5a0c18',
        '#120e0c',
        (p) => {
            p.f('#000');
            for (const [x, y, r] of [
                [120, 170, 74],
                [360, 350, 80],
                [600, 160, 78],
                [820, 340, 84],
                [980, 130, 60],
            ])
                p.bl(x, y, r, '#d01028', 0.7);
        },
        { m: [1, 0.25, 0], f: [0, 0, 1.8] },
    ],
    'crossbow-m1': [
        (p) => {
            p.g(0, 0, 0, 512, '#1a1450', '#4a3aa0', '#14103c');
            p.stars(200, 2.5);
            for (const [x, r] of [
                [190, 130],
                [540, 150],
                [880, 120],
            ]) {
                p.bl(x, 256, r * 1.9, '#cdbcff', 0.6);
                p.moon(x, 256, r, '#fff6d8', '#3a2c8c');
            }
        },
        '#2c2078',
        '#0c0a20',
        (p) => {
            p.f('#000');
            for (const [x, r] of [
                [190, 130],
                [540, 150],
                [880, 120],
            ]) {
                p.moon(x, 256, r, '#c8b890', '#000000');
                p.bl(x - r * 0.5, 256, r * 1.2, '#7a5ae0', 0.5);
            }
            p.stars(50, 3);
        },
        { m: [1, 0.4, 0], f: [0, 0, 1.5] },
    ],
    'crossbow-m2': [
        (p) => {
            p.g(0, 0, 0, 512, '#0c2a30', '#14505a', '#0a1c2c');
            for (const x of [170, 510, 850]) {
                p.tree(x, 512, 130, -1.57, 30, '#e6dcff', 5);
            }
            p.sp(140, 2, 10, ['#9affd8', '#c89aff', '#ffffff']);
        },
        '#2a1c60',
        '#0c1218',
        (p) => {
            p.f('#000');
            for (const x of [170, 510, 850]) p.tree(x, 512, 130, -1.57, 16, '#5a34c0', 5);
            for (let i = 0; i < 90; i++)
                p.bl(p.R() * 1024, p.R() * 400, 9 + p.R() * 16, p.pick(['#40ffb8', '#b060ff']), 0.9);
        },
        { m: [1, 0.3, 0], f: [0, 0, 2.2] },
    ],
    // グレネードランチャー
    'launcher-c1': [
        (p) => {
            p.f('#a4d45c');
            for (let i = 0; i < 46; i++) {
                const x = p.R() * 1024,
                    y = p.R() * 512;
                p.ln(
                    [0, 1, 2, 3, 4].map((j) => [x + j * 34, y + (p.R() - 0.5) * 44]),
                    '#e6f2c0',
                    5
                );
            }
            for (let i = 0; i < 8; i++) p.wv(i * 74, 9, 2, '#76a838', 10, i);
        },
        '#4c8428',
        '#2a3c1c',
    ],
    'launcher-c2': [
        (p) => {
            p.f('#d9dde2');
            p.g(0, 0, 0, 512, '#f4f6f8', '#b9c0c8', '#8c949e');
            const C = ['#e8433f', '#2f7de0', '#f0b429', '#3bb54a', '#a04ae0'];
            for (let i = 0; i < 16; i++) {
                const x = i * 66,
                    c = C[i % 5],
                    h = 130 + p.R() * 230;
                p.box(x, 0, 67, h, c);
                p.o(x + 33, h, 33, c);
            }
        },
        '#5c646e',
        '#2e333a',
    ],
    'launcher-r1': [
        (p) => {
            p.g(0, 0, 0, 512, '#4fe0d8', '#1aa8c8', '#0e70a8');
            for (let i = 0; i < 130; i++) {
                const r = 3 + p.R() * 16;
                p.ring(p.R() * 1024, p.R() * 512, r, 'rgba(255,255,255,.85)', 2.5);
            }
            p.box(0, 196, 1024, 110, '#ffffff');
            p.wv(196, 9, 9, '#ffffff', 16);
            p.wv(306, 9, 9, '#ffffff', 16);
            p.st(0.5, 76, 16, 'rgba(30,150,200,.35)');
        },
        '#0e5c8c',
        '#12303e',
    ],
    'launcher-r2': [
        (p) => {
            p.g(0, 0, 0, 512, '#a8e8ff', '#3aa8dc', '#14608c');
            for (const [x, y, r] of [
                [150, 170, 76],
                [470, 190, 88],
                [800, 170, 80],
            ])
                p.oct(x, y, r, '#ef5a78', '#ffd0d8');
            for (let i = 0; i < 30; i++) p.ring(p.R() * 1024, p.R() * 512, 5 + p.R() * 9, '#ffffff', 2.5);
        },
        '#b83450',
        '#1a3444',
    ],
    'launcher-l1': [
        (p) => {
            p.f('#1a0c14');
            p.hz(0, 84, '#d8201e', '#f7e6cc');
            p.hz(428, 84, '#d8201e', '#f7e6cc');
            p.fw(160, 256, 150, ['#ff4a2a', '#ffd23a', '#ffffff']);
            p.fw(500, 256, 160, ['#ffd23a', '#ff4a2a', '#ffffff']);
            p.fw(850, 256, 150, ['#ff4a2a', '#ffb0a0', '#ffd23a']);
        },
        '#8c1418',
        '#1a0e10',
        (p) => {
            p.f('#000');
            p.fw(160, 256, 150, ['#d03010', '#c08010', '#808080']);
            p.fw(500, 256, 160, ['#c08010', '#d03010', '#808080']);
            p.fw(850, 256, 150, ['#d03010', '#a04030', '#c08010']);
        },
        { m: [1, 0, 0], f: [0, 0, 5] },
    ],
    'launcher-l2': [
        (p) => {
            p.g(0, 0, 0, 512, '#f6d67a', '#e0a83a', '#a8701c');
            p.st(0.8, 54, 12, 'rgba(255,255,255,.28)');
            for (const x of [130, 385, 640, 895]) p.dar(x, 256, 116);
        },
        '#a8141a',
        '#241410',
        (p) => {
            p.f('#000');
            for (const x of [130, 385, 640, 895]) for (const s of [-1, 1]) p.bl(x + s * 31, 240, 24, '#ffa020', 0.9);
        },
        { m: [1, 0, 0], f: [0, 0, 2] },
    ],
    'launcher-m1': [
        (p) => {
            p.g(0, 0, 1024, 512, '#0a0824', '#281458', '#0a0824');
            p.stars(260, 2.6);
            p.pla(170, 230, 96, '#ffd9a0', '#c8642a', '#e8d4ff');
            p.pla(470, 320, 62, '#8cf0e0', '#1a6a9c');
            p.pla(740, 220, 110, '#e0b0ff', '#5a1cb0', '#8cf0ff');
            p.pla(970, 340, 56, '#ff9ab0', '#a01c50');
        },
        '#2c1660',
        '#0c0a1c',
        (p) => {
            p.f('#000');
            for (const [x, y, r, c] of [
                [170, 230, 96, '#c06020'],
                [470, 320, 62, '#20a0a0'],
                [740, 220, 110, '#8030ff'],
                [970, 340, 56, '#d02060'],
            ]) {
                p.bl(x, y, r * 1.6, c, 0.6);
            }
            p.stars(90, 3);
        },
        { m: [1, 0.6, 0], f: [0, 0, 1.6] },
    ],
    'launcher-m2': [
        (p) => {
            p.chk(64, '#7a2ae0', '#1c0a40');
            for (let i = 0; i < 5; i++) {
                const x = 110 + i * 205;
                p.o(x, 256, 84, '#ffe14a');
                for (const s of [-1, 1]) {
                    p.twk(x + s * 32, 236, 30, '#1c0a40');
                }
                p.ring(x, 256, 54, '#1c0a40', 12, 0.25, 2.9);
                p.poly(
                    [
                        [x - 84, 190],
                        [x - 30, 96],
                        [x, 176],
                    ],
                    '#ff4ab0'
                );
                p.poly(
                    [
                        [x + 84, 190],
                        [x + 30, 96],
                        [x, 176],
                    ],
                    '#3ad0ff'
                );
                p.o(x - 30, 96, 13, '#ffffff');
                p.o(x + 30, 96, 13, '#ffffff');
            }
        },
        '#4a14a0',
        '#140a24',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 5; i++) {
                const x = 110 + i * 205;
                for (const s of [-1, 1]) p.bl(x + s * 32, 236, 44, '#ff30c0', 0.9);
                p.ring(x, 256, 54, '#d030ff', 12, 0.25, 2.9);
            }
            p.sp(50, 3, 8, ['#40d0ff', '#ffe040', '#ff40b0']);
        },
        { m: [1, 0.4, 0], f: [0, 0, 5.5] },
    ],
    // ガンブレード
    'gunblade-c1': [
        (p) => {
            p.g(0, 0, 1024, 0, '#eaf6d0', '#b4dc7c', '#8cc24a');
            for (let i = 0; i < 9; i++)
                p.leaf(
                    60 + i * 110,
                    300 - (i % 3) * 60,
                    190,
                    -0.35 + (i % 2) * 0.5,
                    i % 2 ? '#5c9a2c' : '#7cb83c',
                    '#e0f2c0'
                );
        },
        '#3e6a20',
        '#222e18',
    ],
    'gunblade-c2': [
        (p) => {
            p.f('#8a8078');
            p.camo(['#a8643a', '#7a4428', '#6e6a68', '#b0a89e'], 9, 52);
            p.scr(160, '#c4bcb2', 2);
            p.riv(256, '#5a524c');
        },
        '#4a3a30',
        '#241f1c',
    ],
    'gunblade-r1': [
        (p) => {
            p.g(0, 0, 0, 512, '#f4faff', '#a8c8f0', '#4a78c0');
            for (const x of [180, 520, 860]) {
                p.bl(x, 240, 170, '#ffffff', 0.9);
                p.moon(x, 240, 84, '#ffffff', '#9cc0ec');
            }
            p.wv(400, 10, 5, '#eaf4ff', 7);
        },
        '#24406c',
        '#121e30',
    ],
    'gunblade-r2': [
        (p) => {
            p.g(0, 0, 0, 512, '#e0fbff', '#70d4f4', '#1e84c0');
            p.sharp(['#ffffff', '#b8f0ff', '#48b8e4', '#8ce0f8'], 90, 60);
        },
        '#12507c',
        '#0e2030',
    ],
    'gunblade-l1': [
        (p) => {
            p.g(0, 0, 0, 512, '#ffb0a0', '#e01c24', '#5a060c');
            p.st(0.35, 150, 44, 'rgba(255,220,210,.5)');
            p.st(0.35, 150, 8, '#fff0ec');
            p.crk(3, '#3a0408', 4);
        },
        '#3a0a10',
        '#120a0c',
        (p) => {
            p.f('#000');
            p.st(0.35, 150, 20, '#c01018');
        },
        { m: [1, 0.2, 0], f: [0.12, 0, 0] },
    ],
    'gunblade-l2': [
        (p) => {
            p.g(0, 0, 1024, 0, '#fff0d8', '#f4c884', '#d8702a');
            for (let i = 0; i < 34; i++)
                p.mpl(
                    p.R() * 1024,
                    p.R() * 512,
                    36 + p.R() * 42,
                    p.R() * 6,
                    p.pick(['#d8201c', '#f0501c', '#b0101c', '#f08a20'])
                );
        },
        '#5a1c10',
        '#1c100c',
        (p) => {
            p.f('#000');
            p.neb(['#d03808', '#b01810'], 12, 50, 110, 0.6);
        },
        { m: [1, 0.3, 0], f: [0.05, 0, 2] },
    ],
    'gunblade-m1': [
        (p) => {
            p.g(0, 0, 0, 512, '#d4b8ff', '#7a30e0', '#1e0850');
            for (let i = 0; i < 4; i++) p.bolt(0, 120 + i * 90, 1024, 130 + i * 80, '#ffffff', 6, 110, 1);
        },
        '#2a1060',
        '#0e0a18',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 4; i++) p.bolt(0, 120 + i * 90, 1024, 130 + i * 80, '#b070ff', 11, 110, 1);
        },
        { m: [1, 0.5, 0], f: [0.35, 0, 8] },
    ],
    'gunblade-m2': [
        (p) => {
            p.f('#f6f2ff');
            p.box(0, 256, 1024, 256, '#12081e');
            for (let i = 0; i < 16; i++) {
                const x = i * 68;
                p.poly(
                    [
                        [x, 256],
                        [x + 34, 200 - (i % 3) * 20],
                        [x + 68, 256],
                    ],
                    '#12081e'
                );
                p.poly(
                    [
                        [x + 34, 256],
                        [x + 68, 312 + (i % 3) * 20],
                        [x + 102, 256],
                    ],
                    '#f6f2ff'
                );
            }
            for (const x of [170, 510, 850]) {
                p.eye(x, 140, 60, '#3a9aff', 1);
                p.eye(x + 100, 390, 60, '#ff3a8c', 1, '#f2c8ff');
            }
        },
        '#5a2ab0',
        '#100a1a',
        (p) => {
            p.f('#000');
            for (const x of [170, 510, 850]) {
                p.bl(x, 140, 60, '#1070ff', 1);
                p.bl(x + 100, 390, 60, '#ff1070', 1);
            }
            p.ln(
                [
                    [0, 256],
                    [1024, 256],
                ],
                '#8030ff',
                10
            );
        },
        { m: [1, 0.3, 0], f: [0, 0, 2.8] },
    ],
    // エネルギーライフル
    'erifle-c1': [
        (p) => {
            p.f('#2c2e33');
            p.box(0, 0, 420, 512, '#d8a03a');
            p.box(400, 0, 24, 512, '#f6dc98');
            for (const [x, y] of [[680, 256]]) {
                p.box(x - 62, y - 16, 124, 32, '#f2f2f2');
                p.box(x - 16, y - 62, 32, 124, '#f2f2f2');
            }
            p.box(130, 240, 124, 32, '#2c2e33');
            p.scr(40, '#45484f', 2);
        },
        '#8c6a24',
        '#1e1f23',
    ],
    'erifle-c2': [
        (p) => {
            p.f('#f4f7f4');
            p.grid(40, '#d4e4da', 3);
            for (const [x, c] of [
                [120, '#7cc83c'],
                [370, '#3aa8dc'],
                [620, '#f0a030'],
                [870, '#7cc83c'],
            ]) {
                p.poly(
                    [
                        [x - 20, 130],
                        [x + 20, 130],
                        [x + 20, 210],
                        [x + 84, 360],
                        [x - 84, 360],
                        [x - 20, 210],
                    ],
                    '#c4d4d0'
                );
                p.poly(
                    [
                        [x - 38, 262],
                        [x + 38, 262],
                        [x + 74, 350],
                        [x - 74, 350],
                    ],
                    c
                );
                p.o(x - 12, 310, 10, '#ffffff');
                p.o(x + 22, 290, 7, '#ffffff');
            }
        },
        '#4c6a60',
        '#2a3432',
    ],
    'erifle-r1': [
        (p) => {
            p.g(0, 0, 0, 512, '#ffffff', '#bce8fa', '#4cb0e0');
            for (let i = 0; i < 30; i++)
                p.cld(p.R() * 1024, 300 + p.R() * 220, 30 + p.R() * 30, 'rgba(255,255,255,.6)');
            p.hz(20, 54, '#1a5c94', '#e8f8ff');
        },
        '#1a5c94',
        '#122a3c',
    ],
    'erifle-r2': [
        (p) => {
            p.g(0, 0, 0, 512, '#061a30', '#0c3a50', '#061a30');
            p.aur(['#40ffc0', '#40b0ff', '#a070ff'], 1.3);
            p.stars(120, 2.2);
        },
        '#0e4a5c',
        '#08141e',
        (p) => {
            p.f('#000');
            p.aur(['#107858', '#105080', '#402880'], 1);
        },
    ],
    'erifle-l1': [
        (p) => {
            p.f('#1c1416');
            p.hz(0, 90, '#ffc020', '#1c1416');
            p.hz(422, 90, '#ffc020', '#1c1416');
            for (const x of [180, 512, 844]) {
                p.o(x, 256, 124, '#3a1414');
                p.o(x, 256, 100, '#ff4a1a');
                p.o(x, 256, 56, '#ffd060');
                for (let i = 0; i < 6; i++) {
                    const a = i * 1.047;
                    p.ln(
                        [
                            [x + Math.cos(a) * 62, 256 + Math.sin(a) * 62],
                            [x + Math.cos(a) * 118, 256 + Math.sin(a) * 118],
                        ],
                        '#1c1416',
                        20
                    );
                }
            }
        },
        '#5a1410',
        '#140e0f',
        (p) => {
            p.f('#000');
            for (const x of [180, 512, 844]) {
                p.o(x, 256, 100, '#d03008');
                p.o(x, 256, 56, '#ffb030');
                for (let i = 0; i < 6; i++) {
                    const a = i * 1.047;
                    p.ln(
                        [
                            [x + Math.cos(a) * 62, 256 + Math.sin(a) * 62],
                            [x + Math.cos(a) * 118, 256 + Math.sin(a) * 118],
                        ],
                        '#000',
                        20
                    );
                }
            }
        },
        { m: [1, 0.2, 0], f: [0, 0, 7] },
    ],
    'erifle-l2': [
        (p) => {
            p.g(0, 0, 1024, 0, '#12060c', '#40101a', '#12060c');
            p.stars(150, 2.4);
            p.bl(520, 270, 420, '#ff4a1a', 0.7);
            p.o(520, 270, 210, '#ff5a24');
            for (let i = 0; i < 24; i++)
                p.bl(520 + (p.R() - 0.5) * 300, 270 + (p.R() - 0.5) * 300, 50, p.pick(['#ffc050', '#d02010']), 0.6);
        },
        '#4a0e14',
        '#12090c',
        (p) => {
            p.f('#000');
            p.bl(520, 270, 380, '#d02a08', 0.7);
            p.o(520, 270, 190, '#c03a10');
            for (let i = 0; i < 14; i++) p.bl(520 + (p.R() - 0.5) * 260, 270 + (p.R() - 0.5) * 260, 46, '#ffb040', 0.5);
        },
        { m: [1, 0.4, 0], f: [0, 0, 1.5] },
    ],
    'erifle-m1': [
        (p) => {
            p.tri(92, ['#ff8ad0', '#ffd98a', '#9affd0', '#8ad0ff', '#c89aff', '#ffffff']);
        },
        '#8a5ae0',
        '#1a1428',
        (p) => {
            p.tri(92, ['#601848', '#584010', '#105840', '#104868', '#401870', '#000000', '#000000']);
        },
        { m: [1, 0.55, 0], f: [0.05, 0, 2] },
    ],
    'erifle-m2': [
        (p) => {
            p.f('#050308');
            p.hex(46, '#34165c', 5, ['#12081e', '#1c0c30']);
            for (const x of [190, 540, 880]) {
                p.bl(x, 256, 190, '#8a30ff', 0.9);
                p.o(x, 256, 78, '#000000');
                p.ring(x, 256, 84, '#e0b8ff', 7);
            }
        },
        '#1c0c34',
        '#060409',
        (p) => {
            p.f('#000');
            for (const x of [190, 540, 880]) {
                p.bl(x, 256, 180, '#6a18e0', 0.9);
                p.o(x, 256, 78, '#000000');
                p.ring(x, 256, 84, '#d090ff', 10);
            }
            p.hex(46, '#1c0838', 4);
        },
        { m: [1, 0.5, 0], f: [0, 0, 4.4] },
    ],
    // DMR-34
    'dmr-c1': [
        (p) => {
            p.g(0, 0, 0, 512, '#c8dc7c', '#7ca03c', '#4a6a24');
            for (let i = 0; i < 260; i++) {
                const x = p.R() * 1024,
                    h = 130 + p.R() * 330,
                    b = (p.R() - 0.5) * 110;
                p.poly(
                    [
                        [x - 7, 520],
                        [x + 7, 520],
                        [x + b, 520 - h],
                    ],
                    p.pick(['#5c8a2c', '#82b03c', '#3e6420', '#a4cc54'])
                );
            }
        },
        '#3e5a20',
        '#22301a',
    ],
    'dmr-c2': [
        (p) => {
            p.f('#2f5f94');
            p.grid(20, '#3d6fa6', 1.5);
            p.grid(100, '#5c8cc0', 2.5);
            p.ring(260, 250, 120, '#eaf3ff', 5);
            p.ring(260, 250, 60, '#eaf3ff', 4);
            p.ln(
                [
                    [120, 250],
                    [400, 250],
                ],
                '#eaf3ff',
                3
            );
            p.ln(
                [
                    [260, 110],
                    [260, 390],
                ],
                '#eaf3ff',
                3
            );
            p.ln(
                [
                    [480, 140],
                    [900, 140],
                    [960, 260],
                    [900, 370],
                    [480, 370],
                    [480, 140],
                ],
                '#eaf3ff',
                5
            );
            p.ln(
                [
                    [480, 410],
                    [960, 410],
                ],
                '#eaf3ff',
                3
            );
            for (const x of [480, 960])
                p.ln(
                    [
                        [x, 395],
                        [x, 425],
                    ],
                    '#eaf3ff',
                    3
                );
        },
        '#1c3c62',
        '#1a2430',
    ],
    'dmr-r1': [
        (p) => {
            p.g(0, 0, 0, 512, '#d8f4f8', '#7cc8dc', '#1c6c94');
            for (let i = 0; i < 9; i++) {
                const x = p.R() * 1024,
                    y = 130 + p.R() * 320;
                for (let j = 1; j < 5; j++) {
                    p.k.strokeStyle = 'rgba(255,255,255,' + (0.95 - j * 0.17) + ')';
                    p.k.lineWidth = 5;
                    p.k.beginPath();
                    p.k.ellipse(x, y, j * 32, j * 13, 0, 0, 6.3);
                    p.k.stroke();
                }
            }
            p.lvs(9, 50, 74, ['#3c9a6c', '#57b884'], '#c8f0d8', 0, 0.5);
        },
        '#16506e',
        '#10262f',
    ],
    'dmr-r2': [
        (p) => {
            p.g(0, 0, 0, 512, '#eafaff', '#a4dcf8', '#5cb4ec');
            for (let i = 0; i < 7; i++) p.cld(p.R() * 1024, p.R() * 512, 40, '#ffffff');
            p.bird(190, 260, 200, '#1c6cd8', '#4c9cf4');
            p.bird(520, 230, 220, '#1c6cd8', '#4c9cf4');
            p.bird(860, 280, 200, '#1c6cd8', '#4c9cf4');
        },
        '#164c9c',
        '#12233c',
    ],
    'dmr-l1': [
        (p) => {
            p.g(0, 0, 0, 512, '#3a1040', '#c0302c', '#ff8a2c', '#ffd060');
            p.o(540, 330, 120, '#fff0b0');
            for (let i = 0; i < 8; i++) p.box(0, 290 + i * 26, 1024, 7 + i, 'rgba(150,30,30,.55)');
            p.fuji(512, 190, 5, '#2a0c1c', '#5a1a28');
        },
        '#5a1420',
        '#180c12',
        (p) => {
            p.f('#000');
            p.bl(540, 330, 230, '#e06010', 0.6);
            p.o(540, 330, 115, '#ffb040');
            p.fuji(512, 190, 5, '#000', '#000');
        },
        { m: [1, 0.3, 0], f: [0, 0, 1.3] },
    ],
    'dmr-l2': [
        (p) => {
            p.f('#3c1410');
            p.camo(['#5c1c14', '#2a0e0c', '#7c2c1c'], 10, 70);
            p.ln(
                [
                    [0, 256],
                    [1024, 256],
                ],
                '#f0d8a8',
                5
            );
            for (let i = 0; i < 9; i++) {
                const x = 40 + i * 118;
                p.poly(
                    [
                        [x - 20, 262],
                        [x + 20, 262],
                        [x + 6, 350],
                        [x - 6, 350],
                    ],
                    '#f4e8cc'
                );
                p.leaf(x + 58, 260, 130, 1.5, i % 2 ? '#e02c1c' : '#f0a030', '#2a0e0c');
            }
        },
        '#7c1c14',
        '#1a0d0b',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 9; i++) p.bl(98 + i * 118, 330, 62, '#d02008', 0.7);
        },
        { m: [1, 0.3, 0], f: [0, 0, 2.2] },
    ],
    'dmr-m1': [
        (p) => {
            p.g(0, 0, 0, 512, '#0a1040', '#1c1c78', '#0a0c34');
            for (let i = 1; i < 7; i++) p.ring(512, 256, i * 84, 'rgba(140,140,255,.35)', 2.5);
            p.stars(220, 2.2);
            p.con(15, '#a8b8ff', '#ffffff');
        },
        '#1c1a6a',
        '#0a0a1e',
        (p) => {
            p.f('#000');
            p.con(15, '#4a50d0', '#ffffff');
        },
        { m: [1, 0.6, 0], f: [0, 0, 2] },
    ],
    'dmr-m2': [
        (p) => {
            p.g(0, 0, 1024, 0, '#1a0a34', '#4a1c90', '#1a0a34');
            for (let i = 0; i < 30; i++) {
                const x = (i % 10) * 108 + (((i / 10) | 0) % 2) * 54,
                    y = 90 + ((i / 10) | 0) * 165;
                p.eye(x, y, 30 + ((i * 7) % 15), i % 3 ? '#b050ff' : '#40e0ff', 1, '#f0e4ff');
            }
        },
        '#34146c',
        '#0e0818',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 30; i++) {
                const x = (i % 10) * 108 + (((i / 10) | 0) % 2) * 54,
                    y = 90 + ((i / 10) | 0) * 165;
                p.bl(x, y, 34, i % 3 ? '#a030ff' : '#20c8ff', 1);
            }
        },
        { m: [1, 0.5, 0], f: [0, 0, 3.2] },
    ],
    // ヘビーマシンガン
    'hmg-c1': [
        (p) => {
            p.f('#cf3a28');
            p.box(0, 300, 1024, 212, '#2f6a34');
            p.box(0, 288, 1024, 20, '#f2ead0');
            p.scr(80, '#e8846c', 2.5);
            p.camo(['#6a4a2c'], 9, 30);
            p.riv(210, '#8c2014');
        },
        '#3e3a34',
        '#201e1b',
    ],
    'hmg-c2': [
        (p) => {
            p.f('#f2b41c');
            p.scr(60, '#d89a10', 3);
            p.hz(330, 100, '#f2b41c', '#201d18');
            p.riv(200, '#b07c0c');
            p.box(110, 90, 230, 60, '#201d18');
            p.box(620, 90, 130, 60, '#201d18');
        },
        '#3a3833',
        '#1e1d1b',
    ],
    'hmg-r1': [
        (p) => {
            p.g(0, 0, 0, 512, '#2a8cd8', '#1c64a8', '#eef8ff');
            for (let i = 0; i < 24; i++) p.cld(i * 46, 440 + p.R() * 50, 40 + p.R() * 26, '#ffffff');
            p.sp(150, 2, 9, ['#ffffff']);
            p.hz(40, 56, '#ffffff', '#12477c');
        },
        '#144474',
        '#101f2e',
    ],
    'hmg-r2': [
        (p) => {
            p.g(0, 0, 0, 512, '#4a90a8', '#265c74', '#10303e');
            p.riv(70, '#16404f');
            p.riv(440, '#16404f');
            p.scr(50, '#6cb0c4', 2);
            for (let i = 0; i < 6; i++) {
                const x = 90 + i * 172;
                p.o(x, 256, 58, '#c8a24a');
                p.o(x, 256, 42, '#bff4ff');
                p.o(x - 12, 242, 12, '#ffffff');
                for (let j = 0; j < 8; j++)
                    p.o(x + Math.cos(j * 0.785) * 50, 256 + Math.sin(j * 0.785) * 50, 4, '#6a5018');
            }
        },
        '#16404f',
        '#0e1c22',
    ],
    'hmg-l1': [
        (p) => {
            p.g(0, 0, 0, 512, '#c87a34', '#8c4a1c', '#4a2410');
            p.riv(50, '#f0c070');
            p.pipe(90, 70, '#d89a4a', '#ffe0a0', '#6a3a14');
            p.pipe(390, 54, '#a8482a', '#f0a080', '#4a1a10');
            for (const [x, r] of [
                [140, 88],
                [380, 70],
                [620, 92],
                [880, 78],
            ]) {
                p.gear(x, 270, r, '#5a2c14', '#e0a850', 12);
                p.clk(x, 270, r * 0.5, '#fff4d8', '#3a1a0c', x % 6, x % 5);
            }
        },
        '#5a2814',
        '#1c130e',
        (p) => {
            p.f('#000');
            for (const [x, r] of [
                [140, 88],
                [380, 70],
                [620, 92],
                [880, 78],
            ])
                p.bl(x, 270, r * 0.8, '#e06a10', 0.7);
            p.box(0, 404, 1024, 12, '#a03008');
        },
        { m: [1, 0.15, 0], f: [0, 0, 2.8] },
    ],
    'hmg-l2': [
        (p) => {
            p.g(0, 0, 1024, 0, '#1c1418', '#4a1416', '#e0321a', '#ffc04a');
            p.st(0, 44, 14, 'rgba(20,10,12,.55)');
            p.sp(90, 2, 6, ['#ffd060', '#ff8030']);
            p.scr(50, '#2a1214', 2.5);
        },
        '#3a1014',
        '#120c0e',
        (p) => {
            p.g(0, 0, 1024, 0, '#000', '#2a0402', '#b02408', '#ffa030');
            p.st(0, 44, 14, 'rgba(0,0,0,.75)');
        },
        { m: [1, 0.6, 0], f: [0, 0, 3.4] },
    ],
    'hmg-m1': [
        (p) => {
            p.g(0, 0, 0, 512, '#2a1c60', '#4a34a0', '#140c38');
            for (const x of [150, 420, 690, 960]) {
                p.ring(x, 256, 100, '#f2c14b', 15);
                for (let j = 0; j < 3; j++) {
                    const a = j * 2.094;
                    p.o(x + Math.cos(a) * 46, 256 + Math.sin(a) * 46, 42, '#f2c14b');
                    p.ring(
                        x + Math.cos(a + 0.5) * 30,
                        256 + Math.sin(a + 0.5) * 30,
                        62,
                        '#f2c14b',
                        16,
                        a - 1.5,
                        a + 0.2
                    );
                }
            }
            for (let i = 0; i < 4; i++) p.bolt(20 + i * 270, 0, 60 + i * 270, 512, '#e8dcff', 7, 90, 1);
        },
        '#2a1a68',
        '#0e0a1c',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 6; i++) p.bolt(20 + i * 180, 0, 60 + i * 180, 512, '#a080ff', 12, 110, 1);
        },
        { m: [1, 0.3, 0], f: [0.1, 0, 9] },
    ],
    'hmg-m2': [
        (p) => {
            p.g(0, 0, 0, 512, '#1c1040', '#5a3aa8', '#2a1658');
            p.stars(90, 2.4);
            for (let i = 0; i < 4; i++) {
                const x = 20 + i * 256;
                p.box(x, 220, 216, 200, '#cfc4ea');
                for (let j = 0; j < 5; j++) p.box(x + j * 46, 196, 30, 30, '#cfc4ea');
                p.box(x + 60, 130, 92, 110, '#e4dcf6');
                p.poly(
                    [
                        [x + 46, 134],
                        [x + 106, 50],
                        [x + 166, 134],
                    ],
                    '#6a30d0'
                );
                p.o(x + 106, 360, 36, '#1c1040');
                p.box(x + 70, 360, 72, 62, '#1c1040');
                for (const q of [26, 166]) p.box(x + q, 270, 20, 44, '#ffd86a');
                p.box(x + 96, 164, 20, 40, '#ffd86a');
                p.gear(x + 60, 450, 44, '#8a7ab8', '#2a1658', 10);
                p.gear(x + 160, 450, 44, '#8a7ab8', '#2a1658', 10);
            }
        },
        '#3a2080',
        '#100a20',
        (p) => {
            p.f('#000');
            for (let i = 0; i < 4; i++) {
                const x = 20 + i * 256;
                for (const q of [26, 166]) {
                    p.bl(x + q + 10, 292, 50, '#c08020', 0.6);
                    p.box(x + q, 270, 20, 44, '#ffc040');
                }
                p.box(x + 96, 164, 20, 40, '#ffc040');
                p.ring(x + 60, 450, 40, '#8030ff', 8);
                p.ring(x + 160, 450, 40, '#8030ff', 8);
            }
        },
        { m: [1, 0.3, 0], f: [0, 0, 2.4] },
    ],
};

// ラップの光る所
const WSK_WRAP_GLOW = {
    l1: [0.9, 0, 0, 2],
    l2: [0.55, 0, 0, 3],
    l4: [0.9, 0, 0, 5],
    m1: [0.45, 0.02, 0.01, 1.4],
    m2: [0.7, 0.04, 0, 1.6],
    m3: [0.22, 0.05, 0.05, 0],
    m4: [0.28, 0, 0, 2.4],
};
