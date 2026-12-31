function arkRock(z0, z1, hw, top, seed, open) {
    const N = 12,
        st = 1.15,
        M = Math.round((z1 - z0) / st),
        P = (i, j) => {
            const z = z0 + ((z1 - z0) * i) / M,
                t = j / N,
                a = Math.PI * t,
                e = i === 0 || i === M ? 0.25 : 1,
                n = (arkNoise(i * 0.42 + seed, j * 0.62, 3.1) - 0.5) * 2.4 * e,
                k = Math.pow(Math.abs(Math.sin(a)), 0.55),
                c = Math.cos(a),
                w = hw + 0.6 + n * 0.62;
            return [
                AK.x - Math.sign(c) * Math.pow(Math.abs(c), 0.5) * w,
                AK.y1 + Math.max(-0.05, k * (top + n * 0.55) - (j === 0 || j === N ? 0.05 : 0)),
                z + n * 0.18,
            ];
        };
    for (let i = 0; i < M; i++)
        for (let j = 0; j < N; j++) {
            const a = P(i, j),
                b = P(i, j + 1),
                c = P(i + 1, j + 1),
                d = P(i + 1, j);
            if (open && Math.max(a[1], b[1]) < AK.y1 + open) continue;
            arkQ(a, b, c, d, [AK.x, AK.y1 + 1.8, a[2]], [AKC.rock, 0x7d7262, 0x968a76][(i * 7 + j * 3) % 3], 0.8);
        }
}
function arkLocker(x, z, yaw, n) {
    arkPut(x, z, yaw, () => {
        for (let i = 0; i < n; i++) {
            const a = i * 0.62;
            hgrBox(a, 0, 0, a + 0.6, 2.05, 0.55, AKC.metal, { seg: 0.7 });
            hgrBox(a + 0.04, 0.08, -0.012, a + 0.56, 1.98, 0, 0x5a5750);
            for (let k = 0; k < 4; k++)
                hgrBox(a + 0.14, 1.6 + k * 0.07, -0.02, a + 0.46, 1.625 + k * 0.07, -0.01, 0x1c1b19);
            hgrBox(a + 0.48, 0.95, -0.03, a + 0.51, 1.12, -0.01, AKC.steel);
        }
    });
    arkObsAt(x, z, yaw, 0, 0, n * 0.62, 0.55);
}
function arkShelf(x, z, yaw, w) {
    arkPut(x, z, yaw, () => {
        for (const a of [0, w])
            for (const b of [0, 0.7]) hgrBox(a - 0.03, 0, b - 0.03, a + 0.03, 2.3, b + 0.03, 0x2b2a27);
        for (const y of [0.3, 0.95, 1.6, 2.25]) hgrBox(0, y, 0, w, y + 0.05, 0.7, 0x3a3833, { seg: 0.8 });
        hgrBeam([0, 0.3, 0.7], [w, 1.6, 0.7], 0.03, 0.03, 0x2b2a27);
        hgrBeam([w, 0.3, 0.7], [0, 1.6, 0.7], 0.03, 0.03, 0x2b2a27);
        let q = 0;
        for (const y of [0.35, 1.0, 1.65])
            for (let a = 0.12; a < w - 0.5; a += 0.62) {
                if (++q % 3 === 0) continue;
                const h = 0.22 + (q % 4) * 0.07;
                hgrBox(a, y, 0.1, a + 0.46, y + h, 0.58, [0x6a4a2c, 0x4a4f45, 0x7a4a20, 0x55524a][q % 4]);
            }
    });
    arkObsAt(x, z, yaw, -0.05, 0, w + 0.05, 0.72);
}
function arkDesk(x, z, yaw, w, o) {
    const S = o || {};
    arkPut(x, z, yaw, () => {
        const h = w / 2,
            Q = (a, b, c, d, col, gl) => hgrQuad(a, b, c, d, col, 0.7, gl),
            D = 0x3a3834;
        hgrBox(-h, 0, 0.22, h, 0.74, 1.25, D, { seg: 0.7 });
        hgrBox(-h, 0.06, 0.2, h, 0.14, 0.22, 0x1a1917);
        Q([-h, 0.74, 0.0], [h, 0.74, 0.0], [h, 0.66, 0.24], [-h, 0.66, 0.24], 0x24231f);
        hgrBox(-h, 0.72, -0.02, h, 0.82, 0.03, AKC.or);
        for (let i = 0, n = Math.max(1, Math.round(w / 1.3)); i < n; i++) {
            const a = -h + (w * i) / n + 0.09,
                b = -h + (w * (i + 1)) / n - 0.09;
            hgrBox(a, 0.26, 0.19, b, 0.6, 0.22, AKC.or, { seg: 0.5 });
            hgrBox(a + 0.05, 0.31, 0.175, b - 0.05, 0.55, 0.19, AKC.orD, { seg: 0.5 });
        }
        const y = (v) => 0.82 + v * 0.3,
            zz = (v) => 0.02 + v * 0.72;
        Q([h, y(0), zz(0)], [-h, y(0), zz(0)], [-h, y(1), zz(1)], [h, y(1), zz(1)], 0x2a2926);
        const nx = Math.floor((w - 0.16) / 0.118);
        for (let j = 0; j < 5; j++)
            for (let i = 0; i < nx; i++) {
                const r = arkRnd(i + Math.round(x * 7), j + 3, Math.round(z * 5)),
                    a = -h + 0.1 + i * 0.118,
                    v0 = 0.08 + j * 0.18;
                if (r < 0.1 || i % 9 === 8) continue;
                const lit = r > 0.955,
                    col = lit
                        ? r > 0.975
                            ? 0xff5a30
                            : 0xfff0c0
                        : r > 0.86
                          ? AKC.or
                          : r > 0.62
                            ? 0xb8ae98
                            : r > 0.4
                              ? 0x6a665c
                              : 0x15140f,
                    e = 0.012 + (r > 0.62 && r < 0.72 ? 0.03 : 0);
                Q(
                    [a + 0.085, y(v0) + e, zz(v0)],
                    [a, y(v0) + e, zz(v0)],
                    [a, y(v0 + 0.13) + e, zz(v0 + 0.13)],
                    [a + 0.085, y(v0 + 0.13) + e, zz(v0 + 0.13)],
                    col,
                    lit
                );
            }
        hgrBox(-h, 0.74, 0.74, h, 1.14, 1.25, D, { seg: 0.7 });
        Q([h, 1.14, 0.76], [-h, 1.14, 0.76], [-h, 1.62, 0.92], [h, 1.62, 0.92], 0x24231f);
        hgrBox(-h, 1.14, 0.95, h, 1.64, 1.25, D, { seg: 0.7 });
        hgrBox(-h, 1.62, 0.9, h, 1.68, 1.27, AKC.or);
        for (const a of [-h, h]) hgrBox(a - 0.04, 0, 0.0, a + 0.04, 1.7, 1.27, AKC.metal, { seg: 0.7 });
        const n = Math.max(1, Math.round(w / 1.0));
        for (let i = 0; i < n; i++) {
            const c = -h + (w * (i + 0.5)) / n,
                m = Math.min(0.42, (w / n) * 0.42);
            ark.pane.push([
                [
                    [c + m, 1.18, 0.768],
                    [c - m, 1.18, 0.768],
                    [c - m, 1.58, 0.901],
                    [c + m, 1.58, 0.901],
                ].map(hgr.xf),
                (S.s === undefined ? i : S.s + i) % 8,
            ]);
        }
        if (!S.nb)
            for (const s of S.b || [-1]) {
                dpTube([s * (h - 0.16), 1.68, 1.08], [s * (h - 0.16), 1.74, 1.08], 0.1, 0.1, 0x24231f, 10);
                dpTube([s * (h - 0.16), 1.74, 1.08], [s * (h - 0.16), 1.86, 1.08], 0.075, 0.06, 0xff7a5a, 10, true);
                const g = hgr.xf([s * (h - 0.16), 1.8, 1.08]);
                ark.halo.push([g[0], g[1], g[2], 0.75, [0.85, 0.16, 0.08]]);
            }
    });
    arkObsAt(x, z, yaw, -w / 2 - 0.04, 0, w / 2 + 0.04, 1.27);
}
function arkChair(x, z, yaw, soft) {
    arkPut(x, z, yaw, () => {
        if (soft) {
            hgrBox(-0.34, 0.2, -0.3, 0.34, 0.44, 0.34, AKC.cloth);
            hgrBox(-0.34, 0.44, 0.24, 0.34, 0.98, 0.38, AKC.cloth);
            for (const s of [-0.36, 0.3]) {
                hgrBox(s, 0.56, -0.32, s + 0.07, 0.62, 0.34, AKC.wood);
                for (const b of [-0.3, 0.3]) hgrBox(s, 0, b - 0.03, s + 0.06, 0.58, b + 0.04, AKC.wood);
            }
        } else {
            hgrBox(-0.26, 0.44, -0.26, 0.26, 0.54, 0.26, 0x2b2a28);
            hgrBox(-0.24, 0.62, 0.24, 0.24, 1.12, 0.31, 0x2b2a28);
            hgrBox(-0.03, 0.1, -0.03, 0.03, 0.46, 0.03, AKC.steel);
            for (let i = 0; i < 5; i++) {
                const a = (i / 5) * 6.283;
                hgrBeam([0, 0.1, 0], [Math.sin(a) * 0.3, 0.05, Math.cos(a) * 0.3], 0.05, 0.04, AKC.steel);
            }
        }
    });
    arkObsAt(x, z, yaw, -0.26, -0.22, 0.26, 0.3);
}
function arkRing(x, y, z, R) {
    const X = AK.x + x,
        Y = AK.y1 + y,
        N = 32,
        P = (a, r, h) => [X + Math.sin(a) * r, Y + h, z + Math.cos(a) * r],
        k = R * 0.3,
        cen = [X, Y + 0.1, z];
    for (let i = 0; i < N; i++) {
        const a = (i / N) * 6.2832,
            b = ((i + 1) / N) * 6.2832,
            on = i % 8 > 0 && i % 8 < 7;
        dpQ(
            P(a, R * 1.04, k + 0.04),
            P(b, R * 1.04, k + 0.04),
            P(b, R * 0.62, k + 0.3),
            P(a, R * 0.62, k + 0.3),
            cen,
            0x2b2a27
        );
        dpQ(
            P(a, R * 0.62, -0.05),
            P(b, R * 0.62, -0.05),
            P(b, R * 0.62, k + 0.3),
            P(a, R * 0.62, k + 0.3),
            [X, Y + k, z + 50],
            0x24231f
        );
        const g = on ? 0.012 : 0;
        dpQ(P(a, R * 0.86, -0.06), P(b, R * 0.86, -0.06), P(b, R, k), P(a, R, k), cen, on ? AKC.glow : 0x2b2a27, on);
        dpQ(
            P(a, R * 0.62, -0.05),
            P(b, R * 0.62, -0.05),
            P(b, R * 0.86, -0.06),
            P(a, R * 0.86, -0.06),
            cen,
            on ? 0xffe9a0 : 0x24231f,
            on
        );
        if (on && i % 2) {
            const q = (r, h) => P(a, r + 0.015, h);
            hgrBeam(q(R * 0.86, -0.06), q(R, k), 0.03, 0.03, 0x4a4334);
        }
    }
    for (const h of [0.5])
        for (let i = 0; i < N; i++) {
            const a = (i / N) * 6.2832,
                b = ((i + 1) / N) * 6.2832,
                r = R * 0.93,
                on = i % 8 > 0 && i % 8 < 7;
            if (on)
                hgrBeam(
                    [X + Math.sin(a) * (r + 0.02), Y + k * h - 0.03, z + Math.cos(a) * (r + 0.02)],
                    [X + Math.sin(b) * (r + 0.02), Y + k * h - 0.03, z + Math.cos(b) * (r + 0.02)],
                    0.03,
                    0.03,
                    0x4a4334
                );
        }
    dpTube([X, Y + k + 0.1, z], [X, Y + k + 0.7, z], R * 0.5, R * 0.22, 0x24231f, 14);
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * 6.28;
        hgrBeam(
            [X + Math.sin(a) * R * 0.5, Y + k + 0.2, z + Math.cos(a) * R * 0.5],
            [X + Math.sin(a) * R * 1.3, Y + k + 2.6, z + Math.cos(a) * R * 1.3],
            0.06,
            0.06,
            0x24231f
        );
    }
    for (let i = 0; i < 4; i++) {
        const a = ((i + 0.5) / 4) * 6.2832;
        ark.halo.push([X + Math.sin(a) * R, Y + k * 0.4, z + Math.cos(a) * R, R * 2.3, [0.42, 0.34, 0.12]]);
    }
    ark.halo.push([X, Y, z, R * 5.2, [0.2, 0.15, 0.05]]);
}
function arkTruss(p, q, s, col) {
    const A = new THREE.Vector3(AK.x + p[0], AK.y1 + p[1], p[2]),
        B = new THREE.Vector3(AK.x + q[0], AK.y1 + q[1], q[2]),
        d = B.clone().sub(A),
        L = d.length(),
        n = Math.max(2, Math.round(L / (s * 1.1))),
        u = d.clone().normalize(),
        v = new THREE.Vector3()
            .crossVectors(u, new THREE.Vector3(0, 1, 0))
            .normalize()
            .multiplyScalar(s / 2),
        w = new THREE.Vector3()
            .crossVectors(v, u)
            .normalize()
            .multiplyScalar(s / 2),
        P = (t, a, b) => A.clone().addScaledVector(d, t).addScaledVector(v, a).addScaledVector(w, b).toArray(),
        C = [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
        ];
    for (const [a, b] of C) hgrBeam(P(0, a, b), P(1, a, b), 0.07, 0.07, col);
    for (let i = 0; i < n; i++)
        for (let j = 0; j < 4; j++) {
            const a = C[j],
                b = C[(j + 1) % 4],
                f = i % 2;
            hgrBeam(P(i / n, ...(f ? a : b)), P((i + 1) / n, ...(f ? b : a)), 0.045, 0.045, col);
        }
}
function arkRail(pts) {
    for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1],
            b = pts[i],
            L = Math.hypot(b[0] - a[0], b[1] - a[1]),
            n = Math.max(1, Math.round(L / 1.6)),
            at = (t, y) => [AK.x + a[0] + (b[0] - a[0]) * t, AK.y1 + y, a[1] + (b[1] - a[1]) * t];
        for (const y of [0.55, 1.02]) dpTube(at(0, y), at(1, y), 0.028, 0.028, AKC.steel, 6);
        for (let k = 0; k <= n; k++) dpTube(at(k / n, 0), at(k / n, 1.02), 0.026, 0.026, AKC.steel, 6);
    }
}
function arkSconce(x, y, z, nx, nz, c) {
    const X = AK.x + x,
        Y = AK.y1 + y,
        t = [nz, -nx],
        g = c || 0xffeea0,
        b = (u, v, w, h, d, col, gl) =>
            hgrBox(
                X + nx * d - t[0] * u - Math.abs(nx) * 0.0,
                Y + v,
                z + nz * d - t[1] * u,
                X + nx * (d + 0.06) + t[0] * u,
                Y + v + h,
                z + nz * (d + 0.06) + t[1] * u,
                col,
                { glow: gl }
            );
    b(0.14, -0.24, 0, 0.48, 0, 0x2b2a27);
    b(0.09, -0.18, 0, 0.36, 0.06, g, true);
    b(0.1, -0.02, 0, 0.04, 0.075, 0x2b2a27);
    const q = hgrRgb(g);
    ark.halo.push([X + nx * 0.2, Y, z + nz * 0.2, 1.5, [q[0] * 0.5, q[1] * 0.42, q[2] * 0.3]]);
}

function arkBrushed(w, h, c0, lines) {
    return hqTex(w, h, (k) => {
        const g = k.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#e4e6ea');
        g.addColorStop(0.3, '#b9bdc6');
        g.addColorStop(0.62, '#9ba0ab');
        g.addColorStop(1, '#6c707b');
        k.fillStyle = g;
        k.fillRect(0, 0, w, h);
        for (let i = 0; i < w * 3; i++) {
            k.fillStyle =
                i % 2
                    ? 'rgba(255,255,255,' + (0.02 + Math.random() * 0.05) + ')'
                    : 'rgba(20,24,34,' + (0.02 + Math.random() * 0.05) + ')';
            k.fillRect(Math.random() * w, 0, 0.6 + Math.random(), h);
        }
        const r = k.createLinearGradient(0, 0, w, 0);
        r.addColorStop(0, 'rgba(0,0,0,.34)');
        r.addColorStop(0.18, 'rgba(255,255,255,.10)');
        r.addColorStop(0.55, 'rgba(255,255,255,.16)');
        r.addColorStop(1, 'rgba(0,0,0,.30)');
        k.fillStyle = r;
        k.fillRect(0, 0, w, h);
        if (lines) lines(k, w, h);
    });
}
function arkMark(k, x, y, s, c) {
    k.save();
    k.translate(x, y);
    k.strokeStyle = k.fillStyle = c;
    k.lineCap = 'butt';
    for (const [r, a, b, w] of [
        [0.46, 0.35, 2.55, 0.075],
        [0.46, 3.45, 5.95, 0.075],
        [0.33, -0.75, 1.55, 0.06],
        [0.33, 2.35, 4.75, 0.06],
        [0.205, 1.0, 3.1, 0.045],
        [0.205, 4.15, 6.25, 0.045],
    ]) {
        k.lineWidth = w * s;
        k.beginPath();
        k.arc(0, 0, r * s, a, b);
        k.stroke();
    }
    k.beginPath();
    k.moveTo(0, -0.6 * s);
    k.lineTo(0.052 * s, 0);
    k.lineTo(0, 0.6 * s);
    k.lineTo(-0.052 * s, 0);
    k.fill();
    k.restore();
}
