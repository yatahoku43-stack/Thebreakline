function arkScreen() {
    if (ark.scr) return ark.scr;
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 384;
    const k = c.getContext('2d');
    k.fillStyle = '#120c05';
    k.fillRect(0, 0, 1024, 384);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    ark.scr = { k: k, t: t, mat: hqMat({ map: t, side: THREE.DoubleSide, fog: false }), n: 0, at: 0 };
    for (let i = 0; i < 8; i++) arkDraw(i);
    return ark.scr;
}

function arkPeople() {
    const o = [[player.position, shownName(), 1]];
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (e && e.mesh && e.remoteGameMode === 'lobby')
            o.push([e.mesh.position, String(e.name || ''), isPlayerAdmin(id) ? 1 : 0]);
    }
    return o;
}

function arkDraw(i) {
    const S = ark.scr,
        k = S.k,
        X = (i % 4) * 256,
        Y = (i >> 2) * 192,
        A = '#ffb347',
        D = '#8a5a20',
        T = hq.t;
    k.save();
    k.beginPath();
    k.rect(X, Y, 256, 192);
    k.clip();
    k.translate(X, Y);
    const g = k.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#241605');
    g.addColorStop(1, '#0f0903');
    k.fillStyle = g;
    k.fillRect(0, 0, 256, 192);
    k.strokeStyle = 'rgba(255,170,70,.10)';
    k.lineWidth = 1;
    for (let x = 0; x < 256; x += 21) {
        k.beginPath();
        k.moveTo(x, 26);
        k.lineTo(x, 192);
        k.stroke();
    }
    for (let y = 26; y < 192; y += 21) {
        k.beginPath();
        k.moveTo(0, y);
        k.lineTo(256, y);
        k.stroke();
    }
    const P = arkPeople(),
        txt = (s, x, y, f, c, al) => {
            k.font = 'bold ' + (f || 15) + 'px sans-serif';
            k.fillStyle = c || A;
            k.textAlign = al || 'left';
            k.textBaseline = 'middle';
            k.fillText(s, x, y, 240);
        },
        bar = (x, y, w, h, v, c) => {
            k.fillStyle = 'rgba(255,170,70,.16)';
            k.fillRect(x, y, w, h);
            k.fillStyle = c || A;
            k.fillRect(x, y, w * Math.max(0, Math.min(1, v)), h);
        };
    k.fillStyle = A;
    k.fillRect(0, 0, 256, 24);
    txt(
        [
            '施設のようす',
            '広間の地図',
            '館内の人',
            '進行中の試合',
            '昇降機',
            '地下1階 照明',
            '空もよう',
            '入退館の記録',
        ][i],
        9,
        13,
        15,
        '#1a0f02'
    );
    txt(String(i + 1).padStart(2, '0'), 248, 13, 13, '#1a0f02', 'right');
    const d = new Date(fsvNow() + 9 * 3600e3),
        H2 = (n) => String(n).padStart(2, '0'),
        clock = H2(d.getUTCHours()) + ':' + H2(d.getUTCMinutes()) + ':' + H2(d.getUTCSeconds()),
        list = lobbyTv && lobbyTv.list ? Object.keys(lobbyTv.list) : [];
    if (i === 0) {
        txt(clock, 128, 58, 36, '#ffe0a8', 'center');
        txt('サーバーの人数', 12, 100, 14, D);
        txt(presenceCount + ' 人', 244, 100, 22, A, 'right');
        txt('ロビー', 12, 130, 14, D);
        txt(P.length + ' 人', 244, 130, 22, A, 'right');
        txt('この階', 12, 160, 14, D);
        txt(P.filter((q) => q[0].y < -46).length + ' 人', 244, 160, 22, A, 'right');
    } else if (i === 1) {
        const mx = (x) => 14 + ((x + 14) / 50) * 228,
            mz = (z) => 34 + ((z + 13) / 38) * 150;
        k.strokeStyle = A;
        k.lineWidth = 2;
        k.strokeRect(mx(-11.6), mz(-10.7), mx(15) - mx(-11.6), mz(22) - mz(-10.7));
        k.strokeRect(mx(18), mz(-4), mx(34) - mx(18), mz(22) - mz(-4));
        for (const q of P) {
            if (q[0].y < -6) continue;
            k.fillStyle = q[2] ? '#ff6a3a' : '#ffe0a8';
            k.beginPath();
            k.arc(Math.max(4, Math.min(252, mx(q[0].x))), Math.max(28, Math.min(188, mz(q[0].z))), 4.5, 0, 7);
            k.fill();
        }
    } else if (i === 2) {
        P.slice(0, 6).forEach((q, j) => {
            k.fillStyle = q[2] ? '#ff6a3a' : D;
            k.fillRect(12, 38 + j * 25, 8, 14);
            txt(q[1].slice(0, 14), 28, 45 + j * 25, 15, '#ffe0a8');
            const y = q[0].y;
            txt(
                y < -46 ? 'B4' : y < -33 ? 'B2' : y < -6 ? 'B1' : y > 8.6 ? '3F' : y > 4 ? '2F' : '1F',
                246,
                45 + j * 25,
                14,
                A,
                'right'
            );
        });
        if (P.length > 6) txt('ほか ' + (P.length - 6) + ' 人', 246, 182, 12, D, 'right');
    } else if (i === 3) {
        txt(String(list.length), 128, 92, 72, list.length ? '#ffe0a8' : D, 'center');
        txt(list.length ? '試合が進行中です' : '今は試合がありません', 128, 156, 16, A, 'center');
    } else if (i === 4) {
        const L = [
            ['1号機', elv.y, 0, 9.3],
            ['2号機', lft.y, HQ.by, LF.y[2]],
            ['3号機', gal.y, 0, 9.2],
            ['専用機', ark.lift.y, AK.y1, AK.y0],
        ];
        L.forEach((q, j) => {
            const x = 40 + j * 59;
            k.fillStyle = 'rgba(255,170,70,.16)';
            k.fillRect(x - 9, 38, 18, 118);
            const v = Math.max(0, Math.min(1, (q[1] - q[2]) / (q[3] - q[2])));
            k.fillStyle = A;
            k.fillRect(x - 13, 38 + (1 - v) * 100, 26, 18);
            txt(q[0], x, 173, 14, '#ffe0a8', 'center');
        });
    } else if (i === 5) {
        hq.bank.forEach((b, j) => {
            txt(j + 1 + '列', 12, 45 + j * 24, 14, D);
            bar(54, 38 + j * 24, 130, 14, b.v, b.v > 0.9 ? '#ffe0a8' : A);
            txt(b.v > 0.5 ? '点灯' : '消灯', 246, 45 + j * 24, 14, A, 'right');
        });
    } else if (i === 6) {
        const h = d.getUTCHours() + d.getUTCMinutes() / 60,
            a = ((h - 6) / 12) * Math.PI;
        k.strokeStyle = D;
        k.lineWidth = 2;
        k.beginPath();
        k.arc(128, 150, 92, Math.PI, 0);
        k.stroke();
        k.beginPath();
        k.moveTo(12, 150);
        k.lineTo(244, 150);
        k.stroke();
        const up = h > 6 && h < 18,
            q = up ? a : (((h + 6) % 12) / 12) * Math.PI;
        k.fillStyle = up ? '#ffd76a' : '#d8e6ff';
        k.beginPath();
        k.arc(128 - Math.cos(q) * 92, 150 - Math.sin(q) * 92, 12, 0, 7);
        k.fill();
        txt(up ? '日中' : '夜間', 128, 118, 22, '#ffe0a8', 'center');
        txt(d.getUTCMonth() + 1 + '月' + d.getUTCDate() + '日  ' + clock.slice(0, 5), 128, 174, 16, A, 'center');
    } else {
        if (!ark.log.length) {
            txt('まだ記録はありません', 128, 96, 15, D, 'center');
            txt('入退館があると、ここに残ります', 128, 122, 13, D, 'center');
        }
        ark.log.slice(0, 6).forEach((q, j) => {
            txt(q[0], 12, 45 + j * 25, 14, D);
            txt(q[1].slice(0, 12), 62, 45 + j * 25, 15, '#ffe0a8');
            txt(q[2] ? '入館' : '退館', 246, 45 + j * 25, 14, q[2] ? A : D, 'right');
        });
    }
    k.restore();
    S.t.needsUpdate = true;
}

function arkBuildRoom(i) {
    const R = ARK_ROOM[i],
        F = lobbyHF,
        keep = F.data,
        g = new THREE.Group();
    F.data = new Uint8Array(F.w * F.h).fill(254);
    ark.halo = [];
    ark.pane = [];
    ark.leds = [];
    ark.hf = keep;
    const lv = R.lv || 0,
        o0 = ark.obs.length;
    AK.y1 += lv;
    g.userData.hqKeep = true;
    g.visible = false;
    try {
        g.add(arkCap(R.fn, R.lamps(), R.amb));
        if (R.lab) R.lab(g);
        if (ark.pane.length) g.add(arkPaneMesh(ark.pane));
        if (ark.leds.length) g.add(arkLedMesh(ark.leds));
        if (ark.halo.length) g.add(arkHaloMesh(ark.halo));
        if (i === 0) {
            hqReader(g, 14);
            ark.ld[2] = ark.mkDoors(AK.y1, AK.c1 + 0.13, g);
            hqAdd(g, new THREE.PlaneGeometry(0.5, 0.125), ark.fm, AK.x, AK.y1 + AK.doorH + 0.62, 40.23);
            arkLiftPose();
        }
    } catch (e) {
        console.warn('下の部屋を作れない', i, e);
    } finally {
        AK.y1 -= lv;
        for (let k = o0; k < ark.obs.length; k++)
            if (ark.obs[k].length < 6) ark.obs[k] = ark.obs[k].slice(0, 4).concat(lv - 0.6, lv + 2.4);
        F.data = keep;
        hgr.xf = null;
    }
    lobbyGroup.add(g);
    ark.g[i] = g;
    ark.built = i + 1;
    if (!ark.sky) {
        const m = (ark.sky = hqAdd(
            lobbyGroup,
            new THREE.SphereGeometry(120, 12, 8),
            hqMat({ color: 0x050403, side: THREE.BackSide, fog: false, depthWrite: false }),
            0,
            0,
            0
        ));
        m.renderOrder = -5;
        m.frustumCulled = false;
        m.userData.hqKeep = true;
        m.visible = false;
    }
}
