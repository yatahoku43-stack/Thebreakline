function arkBuildPass() {
    const A = AK,
        X = A.x,
        Y = A.y0,
        F = lobbyHF,
        keep = F.data;
    F.data = new Uint8Array(F.w * F.h).fill(254);
    const g = (ark.pass = new THREE.Group());
    g.userData.hqKeep = true;
    lobbyGroup.add(g);
    try {
        const z0 = HQ.bz1 + 0.2,
            z1 = A.p1,
            T = Y + A.ph,
            sp = [];
        for (const z of [33.2, 35.6]) sp.push([X, T - 0.05, z, 0.95, 60, 1.3]);
        g.add(
            hqCap(
                () => {
                    const S = { seg: 0.6 },
                        W = 0x555c70,
                        h = A.hw;
                    hgrBox(X - h, Y - 0.1, z0 - 0.2, X + h, Y, z1 + 0.2, 0x3a3f4e, S);
                    hgrBox(X - h, T, z0, X + h, T + 0.1, z1, 0x2a2f3d, S);
                    for (const s of [-1, 1]) {
                        hgrBox(X + s * h, Y, z0 - 0.2, X + s * (h + 0.1), T, z1, W, S);
                        hgrBox(X + s * h, Y, z0, X + s * (h - 0.03), Y + 0.14, z1, 0x20242f);
                        hgrBox(X + s * h, Y + 1.0, z0, X + s * (h - 0.012), Y + 1.03, z1, 0xd8842a);
                        for (const z of [33.4, 35.4])
                            hgrBox(X + s * h, Y, z - 0.012, X + s * (h - 0.006), T, z + 0.012, 0x2a2f3d);
                    }
                    for (const z of [33.2, 35.6]) {
                        hgrBox(X - 0.55, T - 0.03, z - 0.5, X + 0.55, T, z + 0.5, 0x20242f);
                        hgrBox(X - 0.48, T - 0.036, z - 0.43, X + 0.48, T - 0.03, z + 0.43, 0xf4f8ff, { glow: true });
                    }
                    for (const s of [-1, 1]) {
                        hgrBox(X + s * A.dh, Y, z1 - 0.02, X + s * h, T, z1 + 0.1, 0x2b3040, S);
                        hgrBox(
                            X + s * A.dh,
                            Y,
                            z1 - 0.05,
                            X + s * (A.dh + 0.09),
                            Y + A.doorH + 0.09,
                            z1 + 0.12,
                            0xaab1bf
                        );
                    }
                    hgrBox(X - A.dh, Y + A.doorH, z1 - 0.02, X + A.dh, T, z1 + 0.1, 0x2b3040, S);
                    hgrBox(X - A.dh, Y + A.doorH, z1 - 0.05, X + A.dh, Y + A.doorH + 0.09, z1 + 0.12, 0xaab1bf);
                    hgrBox(X - A.dh, Y - 0.01, z1 - 0.05, X + A.dh, Y + 0.008, A.c0 + 0.05, 0x9aa1b0);
                },
                { spots: sp, unlit: false, floorY: Y }
            )
        );
        hqReader(g, 13);
        const c = (ark.car = new THREE.Group());
        c.userData.hqKeep = true;
        lobbyGroup.add(c);
        const x0 = X - A.cw,
            x1 = X + A.cw,
            a = A.c0,
            b = A.c1,
            H = 2.42,
            cz = (a + b) / 2;
        c.add(
            hqCap(
                () => {
                    const S = { seg: 0.35 };
                    hgrBox(x0 - 0.05, -0.1, a - 0.04, x1 + 0.05, 0, b + 0.04, 0x1c1f28, S);
                    hgrBox(x0, H, a, x1, H + 0.08, b, 0xb8bdc8, S);
                    for (const s of [x0, x1]) hgrBox(s - 0.05, 0, a, s + 0.05 * 0, H, b, 0x8b909c, S);
                    for (const z of [a, b]) {
                        for (const s of [-1, 1])
                            hgrBox(X + s * A.dh, 0, z - 0.02, X + s * A.cw, H, z + 0.02, 0xa4a9b5, S);
                        hgrBox(X - A.dh, A.doorH, z - 0.02, X + A.dh, H, z + 0.02, 0xa4a9b5, S);
                    }
                    for (const s of [-1, 1]) {
                        const x = X + s * (A.cw - 0.085);
                        hgrBox(X + s * A.cw, 0, a, X + s * (A.cw - 0.015), 0.12, b, 0x2a2d37);
                        dpTube([x, 0.96, a + 0.18], [x, 0.96, b - 0.18], 0.021, 0.021, 0xdfe3ea, 12);
                        for (const z of [a + 0.35, b - 0.35])
                            dpTube([X + s * A.cw, 0.96, z], [x, 0.96, z], 0.013, 0.013, 0xb9bec9, 8);
                    }
                    hgrBox(X - 0.8, H - 0.05, a + 0.3, X + 0.8, H, b - 0.3, 0x3a3f4c);
                    hgrBox(X - 0.74, H - 0.056, a + 0.36, X + 0.74, H - 0.05, b - 0.36, 0xf6f8fc, { glow: true });
                    hgrBox(X - 1.22, 0.78, b - 0.06, X - 0.78, 1.98, b - 0.02, 0x15181f);
                    hgrBox(X - 0.3, 2.24, b - 0.05, X + 0.3, 2.4, b - 0.02, 0x0c0e13);
                },
                {
                    spots: [
                        [X, H - 0.05, cz, 0.95, 60, 1],
                        [X, H - 0.05, a + 0.4, 0.6, 60, 1],
                        [X, H - 0.05, b - 0.4, 0.6, 60, 1],
                    ],
                    unlit: false,
                    floorY: 0,
                }
            )
        );
        const wall = hqMat({
            map: arkBrushed(512, 512, 0, (k, w, h) => {
                k.strokeStyle = 'rgba(20,24,32,.55)';
                k.lineWidth = 3;
                for (const x of [w / 3, (w * 2) / 3]) {
                    k.beginPath();
                    k.moveTo(x, 0);
                    k.lineTo(x, h);
                    k.stroke();
                }
                k.fillStyle = 'rgba(10,12,18,.18)';
                k.fillRect(0, h * 0.93, w, h * 0.07);
                arkMark(k, w / 2, h * 0.32, 118, 'rgba(38,42,54,.55)');
                arkLogo(k, 'word', w / 2, h * 0.49, 26, 'rgba(38,42,54,.60)');
            }),
        });
        for (const s of [-1, 1]) {
            const m = hqAdd(
                c,
                new THREE.PlaneGeometry(b - a - 0.04, H - 0.14),
                wall,
                X + s * (A.cw - 0.004),
                0.12 + (H - 0.14) / 2,
                cz
            );
            m.rotation.y = (-s * Math.PI) / 2;
        }
        const fl = hqMat({
            map: hqTex(512, 512, (k, w, h) => {
                k.fillStyle = '#14161c';
                k.fillRect(0, 0, w, h);
                for (let i = 0; i < 46; i++) {
                    k.strokeStyle = 'rgba(190,200,220,' + (0.03 + Math.random() * 0.09) + ')';
                    k.lineWidth = 0.6 + Math.random() * 1.6;
                    let x = Math.random() * w,
                        y = Math.random() * h;
                    k.beginPath();
                    k.moveTo(x, y);
                    for (let j = 0; j < 7; j++) {
                        x += (Math.random() - 0.3) * 80;
                        y += (Math.random() - 0.5) * 80;
                        k.lineTo(x, y);
                    }
                    k.stroke();
                }
                const q = k.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.5);
                q.addColorStop(0, 'rgba(210,222,245,.30)');
                q.addColorStop(1, 'rgba(210,222,245,0)');
                k.fillStyle = q;
                k.fillRect(0, 0, w, h);
                k.strokeStyle = '#8a8f9c';
                k.lineWidth = 5;
                k.strokeRect(34, 34, w - 68, h - 68);
            }),
        });
        {
            const m = hqAdd(c, new THREE.PlaneGeometry(A.cw * 2 - 0.03, b - a - 0.03), fl, X, 0.004, cz);
            m.rotation.x = -Math.PI / 2;
        }
        const dt = hqMat({
                map: arkBrushed(256, 512, 0, (k, w, h) => {
                    k.fillStyle = 'rgba(16,19,27,.5)';
                    k.fillRect(0, h * 0.955, w, 5);
                }),
            }),
            leaf = () => {
                const m = new THREE.Group();
                for (const s of [-1, 1]) {
                    const q = hqAdd(m, new THREE.PlaneGeometry(A.dh, A.doorH - 0.01), dt, 0, A.doorH / 2, s * 0.018);
                    q.rotation.y = s < 0 ? Math.PI : 0;
                }
                hqAdd(m, new THREE.BoxGeometry(A.dh, A.doorH, 0.034), hqMat({ color: 0x4d525e }), 0, A.doorH / 2, 0);
                m.userData.hqKeep = true;
                return m;
            };
        ark.mkDoors = (y, z, par) =>
            [-1, 1].map((s) => {
                const m = leaf();
                m.position.set(0, y, z);
                par.add(m);
                return m;
            });
        ark.cd = [ark.mkDoors(0, a - 0.045, c), ark.mkDoors(0, b + 0.045, c)];
        ark.ld[0] = ark.mkDoors(Y, z1 + 0.13, g);
        const cv = document.createElement('canvas');
        cv.width = 256;
        cv.height = 64;
        ark.fc = cv.getContext('2d');
        ark.fx = new THREE.CanvasTexture(cv);
        const fm = (ark.fm = hqMat({ map: ark.fx }));
        hqAdd(c, new THREE.PlaneGeometry(0.56, 0.14), fm, X, 2.32, b - 0.055).rotation.y = Math.PI;
        hqAdd(c, new THREE.PlaneGeometry(0.4, 0.1), fm, X - 1.0, 1.86, b - 0.066).rotation.y = Math.PI;
        hqAdd(g, new THREE.PlaneGeometry(0.56, 0.14), fm, X, Y + A.doorH + 0.25, z1 - 0.03).rotation.y = Math.PI;
        ark.bt = ['B1', '駅', 'B4'].map((t, i) => {
            const m = hqMat({
                map: hqTex(96, 96, (k) => {
                    k.fillStyle = '#15181f';
                    k.fillRect(0, 0, 96, 96);
                    k.fillStyle = '#c9cdd6';
                    k.beginPath();
                    k.arc(48, 48, 44, 0, 7);
                    k.fill();
                    k.fillStyle = '#23262f';
                    k.beginPath();
                    k.arc(48, 48, 37, 0, 7);
                    k.fill();
                    k.fillStyle = '#ffffff';
                    k.font = '700 36px sans-serif';
                    k.textAlign = 'center';
                    k.textBaseline = 'middle';
                    k.fillText(t, 48, 50);
                }),
            });
            hqAdd(c, new THREE.CircleGeometry(0.052, 24), m, X - 1.0, 1.66 - i * 0.14, b - 0.066).rotation.y = Math.PI;
            return m;
        });
        hqReader(c, 15).scale.setScalar(0.78);
        hqAdd(c, new THREE.BoxGeometry(0.34, 0.4, 0.03), hqMat({ color: 0x15181f }), X + 1.0, 1.34, b - 0.04);
        hqLabel(c, '非常用・直通', 0.28, 0.05, '#15181f', '#ff9a55', X + 1.0, 1.48, b - 0.058, Math.PI);
        arkBtn(
            c,
            'B4',
            '#b3261c',
            [X + 1.0, 1.32, b - 0.062],
            [0, 0, -1],
            'em',
            () => {
                if (!localIsAdmin) {
                    secSfx('deny');
                    return;
                }
                hqDo('tap', 15, 2);
            },
            null,
            0.075
        );
        elv.btns[elv.btns.length - 1].ok = () => arkIn(player.position) && !ark.lift.moving && ark.lift.at !== 2;
        hqLabel(c, '定員 12名   900kg', 0.34, 0.05, '#15181f', '#8f95a3', X - 1.0, 0.9, b - 0.066, Math.PI);
    } finally {
        F.data = keep;
    }
    arkLiftPose();
    arkFace();
}

function arkLiftPose() {
    const L = ark.lift;
    if (!ark.car) return;
    ark.car.position.y = L.y;
    const o = L.open * L.open * (3 - 2 * L.open),
        set = (p, k) => {
            if (p)
                p.forEach((m, i) => {
                    const s = i ? 1 : -1;
                    m.scale.x = 1 - 0.42 * k;
                    m.position.x = AK.x + s * (AK.dh * (0.5 + 0.71 * k));
                });
        };
    for (let i = 0; i < 3; i++) set(ark.ld[i], !L.moving && L.at === i ? o : 0);
    set(ark.cd[0], !L.moving && !L.at ? o : 0);
    set(ark.cd[1], !L.moving && L.at ? o : 0);
}

function arkFace() {
    const L = ark.lift,
        dn = L.to > L.from,
        a = L.moving ? (dn ? 'd' : 'u') + (Math.floor(hq.t * 2.4) % 3) : '',
        n = L.moving ? '-' + Math.round(-L.y) + ' m' : ['B1', '駅', 'B4'][L.at],
        k = n + a;
    if (k === ark.ft || !ark.fc) return;
    ark.ft = k;
    const c = ark.fc;
    c.fillStyle = '#0c0e13';
    c.fillRect(0, 0, 256, 64);
    c.fillStyle = '#ffb765';
    c.font = '700 44px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(n, 142, 34);
    if (a) {
        const s = +a[1] * 6 - 6,
            y = dn ? 32 + s : 32 - s,
            h = dn ? 11 : -11;
        c.beginPath();
        c.moveTo(44, y + h);
        c.lineTo(60, y - h * 0.8);
        c.lineTo(28, y - h * 0.8);
        c.fill();
    }
    ark.fx.needsUpdate = true;
    if (ark.bt) ark.bt.forEach((m, i) => m.color.setHex((L.moving ? L.to : L.at) === i ? 0xffc48a : 0x9a9ea8));
}

function arkL(x, y, z, k, r, c, dn) {
    return [AK.x + x, AK.y1 + y, z, k, r, AKL[c || 'y'], dn ? 1 : 0];
}

function arkQ(a, b, c, d, to, col, seg, glow) {
    const n = [
            (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
            (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
            (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
        ],
        m = [0, 1, 2].map((i) => to[i] - (a[i] + b[i] + c[i] + d[i]) / 4);
    if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) hgrQuad(a, b, c, d, col, seg, glow);
    else hgrQuad(d, c, b, a, col, seg, glow);
}

function arkB(x0, y0, z0, x1, y1, z1, c, o) {
    hgrBox(AK.x + x0, AK.y1 + y0, z0, AK.x + x1, AK.y1 + y1, z1, c, o);
}

function arkSheet(x0, z0, x1, z1, y, amp, st, seed, up, col) {
    const N = Math.ceil((x1 - x0) / st),
        M = Math.ceil((z1 - z0) / st),
        P = (i, j) => {
            const x = x0 + ((x1 - x0) * i) / N,
                z = z0 + ((z1 - z0) * j) / M,
                n = arkNoise(x * 0.23 + seed, 1.7, z * 0.23) * 0.7 + arkNoise(x * 0.8, seed, z * 0.8) * 0.3;
            return [AK.x + x, AK.y1 + y + (up ? 1 : -1) * n * amp, z];
        };
    for (let i = 0; i < N; i++)
        for (let j = 0; j < M; j++)
            arkQ(
                P(i, j),
                P(i + 1, j),
                P(i + 1, j + 1),
                P(i, j + 1),
                [AK.x + (x0 + x1) / 2, AK.y1 + y + (up ? 60 : -60), (z0 + z1) / 2],
                col || AKC.rock
            );
}

function arkFloor(x0, z0, x1, z1, st) {
    const S = st || 2.4;
    arkB(x0, -0.35, z0, x1, -0.012, z1, 0x2a2824, { seg: 3 });
    for (let x = x0; x < x1 - 0.01; x += S)
        for (let z = z0; z < z1 - 0.01; z += S) {
            const c = [0xa89c84, 0xb1a58d, 0x9f937b][Math.floor(arkRnd(Math.round(x * 9), 5, Math.round(z * 9)) * 3)];
            arkB(x + 0.012, -0.02, z + 0.012, Math.min(x1, x + S) - 0.012, 0, Math.min(z1, z + S) - 0.012, c, {
                seg: 0.8,
                skip: 'y-',
            });
        }
}

function arkPane(c, i) {
    ark.pane.push([c, i]);
}

function arkTube(x0, y0, z0, x1, y1, z1, r, col, n, gl) {
    dpTube([AK.x + x0, AK.y1 + y0, z0], [AK.x + x1, AK.y1 + y1, z1], r, r, col, n || 10, gl);
}

function arkLamp(x, y, z, up) {
    arkTube(x, y + 0.22, z, x, up, z, 0.018, 0x1c1b19, 5);
    dpTube([AK.x + x, AK.y1 + y, z], [AK.x + x, AK.y1 + y + 0.24, z], 0.3, 0.09, 0x2b2a27, 14);
    dpTube([AK.x + x, AK.y1 + y - 0.012, z], [AK.x + x, AK.y1 + y + 0.004, z], 0.24, 0.24, 0xfff0bc, 14, true);
    ark.halo.push([AK.x + x, AK.y1 + y - 0.08, z, 1.6, [0.62, 0.48, 0.22]]);
}
