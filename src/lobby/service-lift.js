// エレベーター2号機(B1・2階・R)。かごの動きは、押した合図から各自の画面で同じ手順を再生する
function lftBuild() {
    const E = LF,
        C = 0x59627c,
        gold = 0xd8ab4a,
        cx = (E.bx + E.fx) / 2,
        z0 = E.cz - E.hw,
        z1 = E.cz + E.hw,
        T = 2.6;
    lft.cab = hqCap(
        () => {
            const s = { seg: 0.4 };
            hgrBox(E.bx - 0.06, -0.12, z0 - 0.06, E.fx + 0.06, 0.02, z1 + 0.06, 0x232838, s);
            hgrBox(E.bx + 0.25, 0.02, z0 + 0.25, E.fx - 0.25, 0.026, z1 - 0.25, 0x7a1f2a, s);
            hgrBox(E.bx - 0.06, T, z0 - 0.06, E.fx + 0.06, T + 0.08, z1 + 0.06, 0x39425a, s);
            hgrBox(E.bx - 0.06, 0, z0, E.bx, T, z1, C, s);
            hgrBox(E.bx, 0, z0 - 0.06, E.fx, T, z0, C, s);
            hgrBox(E.bx, 0, z1, E.fx, T, z1 + 0.06, C, s);
            for (const [a, b] of [
                [z0, E.cz - E.dh],
                [E.cz + E.dh, z1],
            ])
                hgrBox(E.fx - 0.05, 0, a, E.fx, T, b, 0x4c556e, s);
            hgrBox(E.fx - 0.05, E.doorH, E.cz - E.dh, E.fx, T, E.cz + E.dh, 0x4c556e, s);
            for (const y of [0.02, 0.88, 1.9]) {
                hgrBox(E.bx, y, z0, E.bx + 0.02, y + 0.05, z1, gold);
                hgrBox(E.bx, y, z0, E.fx - 0.05, y + 0.05, z0 + 0.02, gold);
                hgrBox(E.bx, y, z1 - 0.02, E.fx - 0.05, y + 0.05, z1, gold);
            }
            for (let i = 1; i < 4; i++) {
                const z = z0 + ((z1 - z0) * i) / 4;
                hgrBox(E.bx, 0.07, z - 0.012, E.bx + 0.012, T, z + 0.012, 0x3a4359);
            }
            hgrBeam([E.bx + 0.09, 1.02, z0 + 0.15], [E.bx + 0.09, 1.02, z1 - 0.15], 0.045, 0.045, gold);
            for (const z of [z0 + 0.3, z1 - 0.3]) hgrBeam([E.bx, 1.02, z], [E.bx + 0.09, 1.02, z], 0.03, 0.03, gold);
            hgrBox(cx - 0.7, T - 0.03, E.cz - 0.95, cx + 0.7, T - 0.01, E.cz - 0.88, 0xfff1d2, { glow: true });
            hgrBox(cx - 0.7, T - 0.03, E.cz + 0.88, cx + 0.7, T - 0.01, E.cz + 0.95, 0xfff1d2, { glow: true });
            hgrBox(cx - 0.7, T - 0.03, E.cz - 0.95, cx - 0.63, T - 0.01, E.cz + 0.95, 0xfff1d2, { glow: true });
            hgrBox(cx + 0.63, T - 0.03, E.cz - 0.95, cx + 0.7, T - 0.01, E.cz + 0.95, 0xfff1d2, { glow: true });
            hgrBox(E.fx - 0.075, 0.84, E.bz - 0.22, E.fx - 0.05, 1.92, E.bz - 0.01, 0x1a2030);
            hgrBox(E.fx - 0.08, 2.38, E.cz - 0.36, E.fx - 0.05, 2.58, E.cz + 0.36, 0x10141e);
        },
        { spots: [[cx, 2.55, E.cz, 0.95, 60, 1]], unlit: false, floorY: 0 }
    );
    lobbyGroup.add(lft.cab);
    const glassG = new THREE.PlaneGeometry(0.24, 0.9);
    glassG.rotateY(Math.PI / 2);
    const glassM = new THREE.MeshBasicMaterial({
        color: 0x9fd0ff,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        side: THREE.DoubleSide,
    });
    const door = (s, c) => {
        const g = hqCap(() => {
            const w = E.dh,
                a = (p, q, y0, y1) => hgrBox(-0.025, y0, s * p, 0.025, y1, s * q, c, { seg: 0.5 });
            a(0.006, 0.18, 0.02, E.doorH);
            a(0.42, w + 0.02, 0.02, E.doorH);
            a(0.18, 0.42, 0.02, 1.05);
            a(0.18, 0.42, 1.95, E.doorH);
            hgrBox(-0.036, 0.9, s * 0.012, 0.036, 0.94, s * (w + 0.03), gold);
            hgrBox(-0.046, 0.01, s * 0.002, 0.046, E.doorH, s * 0.018, 0x1a2030);
        });
        hqAdd(g, glassG, glassM, 0, 1.5, s * 0.3);
        return g;
    };
    for (const s of [-1, 1]) {
        const d = door(s, 0x59627c);
        d.position.x = E.fx + 0.06;
        lft.cab.add(d);
        lft.dc.push(d);
    }

    // 乗り口の扉: 階ごとの部屋に付ける(B1は、B1を作った時)
    lft.mkDoors = (f, par) => {
        lft.dl[f] = [-1, 1].map((s) => {
            const d = door(s, f ? 0x4c5670 : 0x3b4356);
            d.position.set(E.fx + 0.17, E.y[f], 0);
            par.add(d);
            return d;
        });
        const m = hqAdd(par, new THREE.PlaneGeometry(0.6, 0.3), lft.fm, E.x1 + 0.056, E.y[f] + E.doorH + 0.38, E.cz);
        m.rotation.y = Math.PI / 2;
    };
    const cv = document.createElement('canvas');
    cv.width = 192;
    cv.height = 96;
    lft.fc = cv.getContext('2d');
    lft.ft = new THREE.CanvasTexture(cv);
    lft.fm = hqMat({ map: lft.ft });
    lft.mkDoors(1, hq.room);
    lft.mkDoors(2, hq.top);
    hqAdd(lft.cab, new THREE.PlaneGeometry(0.36, 0.18), lft.fm, E.fx - 0.086, 2.48, E.cz).rotation.y = -Math.PI / 2;

    // かごの中のボタンと読み取り機
    hqReader(lft.cab, 6).scale.setScalar(0.72);
    const ic = (k) =>
            hqTex(96, 96, (x) => {
                x.fillStyle = '#0f1420';
                x.fillRect(0, 0, 96, 96);
                x.strokeStyle = '#d8ab4a';
                x.lineWidth = 7;
                x.beginPath();
                x.arc(48, 48, 43, 0, 7);
                x.stroke();
                x.fillStyle = '#ffffff';
                const tri = (a) => {
                    x.beginPath();
                    for (let i = 0; i < 6; i += 2) x[i ? 'lineTo' : 'moveTo'](a[i], a[i + 1]);
                    x.fill();
                };
                if (k === 'open') {
                    tri([42, 28, 42, 68, 16, 48]);
                    tri([54, 28, 54, 68, 80, 48]);
                } else if (k === 'close') {
                    tri([18, 28, 18, 68, 44, 48]);
                    tri([78, 28, 78, 68, 52, 48]);
                } else {
                    x.font = 'bold ' + (k.length > 1 ? 42 : 52) + 'px sans-serif';
                    x.textAlign = 'center';
                    x.textBaseline = 'middle';
                    x.fillText(k, 48, 51);
                }
            }),
        bg = new THREE.CircleGeometry(0.058, 20),
        pz = E.bz - 0.115;
    for (const [k, op, f, y] of [
        ['R', 'go', 2, 1.5],
        ['2', 'go', 1, 1.36],
        ['B1', 'go', 0, 1.22],
        ['open', 'open', 0, 1.06],
        ['close', 'close', 0, 0.92],
    ]) {
        const m = hqAdd(lft.cab, bg, hqMat({ map: ic(k) }), E.fx - 0.08, y, pz);
        m.rotation.y = -Math.PI / 2;
        elv.btns.push({
            mesh: m,
            op: 'l' + op,
            f: f,
            inCab: false,
            lit: 0,
            ok: () => lftIn(player.position),
            on: () => op === 'go' && (lft.go === f || (lft.moving && lft.to === f) || lft.calls.indexOf(f) >= 0),
            fn: () => lftBtn(op, f),
        });
    }
    {
        const m = hqAdd(
            lft.cab,
            new THREE.CircleGeometry(0.08, 6),
            new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
            E.fx - 0.1,
            1.72,
            16.885
        );
        m.rotation.y = -Math.PI / 2;
        elv.btns.push({
            mesh: m,
            op: 'lr',
            f: -1,
            inCab: false,
            lit: 0,
            ok: () => lftIn(player.position),
            fn: () => hqDo('tap', 6),
        });
    }

    // 外の読み取り機(3階分)
    for (const [i, f] of [
        [3, 1],
        [4, 0],
        [5, 2],
    ]) {
        const s = HQ_SPOT[i],
            m = hqAdd(
                lobbyGroup,
                new THREE.CircleGeometry(0.1, 6),
                new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
                s[0] + 0.03,
                s[1],
                s[2]
            );
        m.rotation.y = Math.PI / 2;
        elv.btns.push({
            mesh: m,
            op: 'lc',
            f: f,
            inCab: false,
            lit: 0,
            ok: () => !lftIn(player.position) && player.position.x > LF.x1 && Math.abs(player.position.y - LF.y[f]) < 2,
            fn: () => hqDo('tap', i),
        });
    }
    {
        const s = HQ_SPOT[7],
            m = hqAdd(
                lobbyGroup,
                new THREE.CircleGeometry(0.1, 6),
                new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
                s[0],
                s[1],
                s[2] - 0.03
            );
        m.rotation.y = Math.PI;
        elv.btns.push({
            mesh: m,
            op: 'rd',
            f: -1,
            inCab: false,
            lit: 0,
            ok: () => player.position.y > 9 && player.position.z < 14,
            fn: () => hqDo('tap', 7),
        });
    }

    // 縦穴の壁: 下るほど灯りの色が変わる
    hq.shaft = hqCap(() => {
        const X = 26.0;
        hgrBox(X, -24.35, E.z0, X + 0.1, E.y[1], E.z1, 0x2b3040, { seg: 2 });
        hgrBox(X, HQ.T, E.z0, X + 0.1, E.y[2], E.z1, 0x4a5268, { seg: 1 });
        for (let i = 0; i < 12; i++) {
            const y = 3.2 - i * 2.45,
                c = i < 4 ? 0xfff1cf : i < 8 ? 0xffa23a : 0xff4a3a;
            hgrBox(X - 0.02, y, E.cz - 0.75, X, y + 0.07, E.cz + 0.75, c, { glow: true });
            hgrBox(X - 0.04, y - 0.9, E.z0 + 0.1, X, y - 0.7, E.z1 - 0.1, 0x181c28);
            hgrBeam([X - 0.03, y - 0.75, E.cz - 0.6], [X - 0.03, y - 2.4, E.cz + 0.6], 0.05, 0.05, 0x3a4256);
        }
        hgrBox(X - 0.02, HQ.T + 0.35, E.cz - 0.7, X, HQ.T + 0.42, E.cz + 0.7, 0xfff1cf, { glow: true });
    });
    hq.shaft.visible = false;
    lobbyGroup.add(hq.shaft);
    lftPose();
    lftFace();
}

function lftPose() {
    lft.cab.position.y = lft.y;
    const o = lft.open * lft.open * (3 - 2 * lft.open) * LF.dh * 0.97;
    for (const i of [0, 1]) {
        const s = i ? 1 : -1;
        lft.dc[i].position.z = LF.cz + s * o;
        for (let f = 0; f < 3; f++)
            if (lft.dl[f]) lft.dl[f][i].position.z = LF.cz + s * (f === lft.floor && !lft.moving ? o : 0);
    }
}

function lftFace() {
    // 動いている間は、深さも出す
    const up = lft.to > lft.from,
        a = lft.moving ? (up ? 'u' : 'd') + (Math.floor(hq.t * 2.5) % 3) : '',
        n = lft.moving
            ? lft.y < 4
                ? Math.round(lft.y - 5.2) + 'm'
                : LF.name[lft.y > 7.6 ? 2 : 1]
            : LF.name[lft.floor],
        k = n + a;
    if (k === lft.face) return;
    lft.face = k;
    const c = lft.fc;
    c.fillStyle = '#10141e';
    c.fillRect(0, 0, 192, 96);
    c.fillStyle = lft.y < -8 ? '#ff5a4a' : '#ffb03a';
    c.font = 'bold ' + (n.length > 2 ? 50 : 70) + 'px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(n, 122, 51, 128);
    if (a) {
        const s = Number(a[1]) * 7 - 7,
            y = up ? 50 - s : 50 + s,
            h = up ? -17 : 17;
        c.beginPath();
        c.moveTo(32, y + h);
        c.lineTo(52, y - h * 0.8);
        c.lineTo(12, y - h * 0.8);
        c.fill();
    }
    lft.ft.needsUpdate = true;
}

function lftBtn(op, f) {
    // かごの中のボタン。階のボタンは、カードをかざした後の12秒だけ効く(まだなら先にかざす)
    if (op === 'go' && !lft.moving && f === lft.floor) op = 'open';
    if (op === 'go' && lft.unlock <= 0) {
        hqDo('tap', 6, f);
        return;
    }
    if (op === 'go' && !localIsAdmin && !(localMod && f !== 0)) {
        hqLed(6, -1);
        hqSnd('deny', hqSpotPos(6));
        return;
    }
    hqSnd('btn', hqSpotPos(6));
    lftPress(op, f);
    broadcastEvent('hq', null, { hq: ['lf', op, f, lft.moving ? lft.to : lft.floor].join(',') });
}

function lftPress(op, f) {
    if (op === 'open') {
        if (!lft.moving) {
            lft.want = 1;
            lft.hold = 0;
            lft.go = null;
        }
    } else if (op === 'close') {
        if (!lft.moving) lft.want = 0;
    } else if (lft.moving) {
        if (f !== lft.to && lft.calls.indexOf(f) < 0) lft.calls.push(f);
    } else if (f === lft.floor) {
        lft.want = 1;
        lft.hold = 0;
        lft.go = null;
    } else if ((op === 'call' && lft.open > 0.02) || (lft.go !== null && lft.go !== f)) {
        if (lft.calls.indexOf(f) < 0) lft.calls.push(f);
    } else {
        lft.go = f;
        lft.want = 0;
    }
}

function lftBusy() {
    const b = (p) => p.x > 25.4 && p.x < 26.6 && Math.abs(p.z - LF.cz) < 0.95 && Math.abs(p.y - lft.y) < 1.2;
    if (b(player.position)) return true;
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (m && m.visible && b(m.position)) return true;
    }
    return false;
}

function lftTick(delta) {
    const p = player.position,
        E = LF,
        ride = lftIn(p),
        S = { x: 25, y: lft.y + 1, z: E.cz };
    lft.unlock = Math.max(0, lft.unlock - delta);
    if (lft.moving) {
        lft.t = Math.min(1, lft.t + delta / lft.sec);
        const ny = E.y[lft.from] + (E.y[lft.to] - E.y[lft.from]) * elvEase(lft.t),
            dy = ny - lft.y;
        lft.y = ny;
        if (ride) {
            p.y += dy;
            if (cameraStepPrevY !== null) cameraStepPrevY += dy;
        }
        if (ride && lft.t > 0.03 && lft.t < 0.97 && lft.sec > 10 && Math.random() < delta * 0.5) cameraStepLag += 0.006; // 長い時は、たまに小さく揺れる
        if (lft.t >= 1) {
            lft.moving = false;
            lft.floor = lft.to;
            lft.go = null;
            lft.want = 1;
            lft.hold = 0;
            lft.wait = 0.55;
            lft.calls = lft.calls.filter((c) => c !== lft.floor);
            lft.hum = null;
            hqSnd('ding', S);
            if (ride) cameraStepLag += 0.035;
        }
    } else {
        lft.wait = Math.max(0, lft.wait - delta);
        if (!lft.want && lft.open > 0 && lftBusy()) {
            lft.want = 1;
            lft.hold = E.holdSec - 1.5;
        }
        if (lft.want && lft.open >= 1) {
            lft.hold += delta;
            if (lft.hold > E.holdSec || ((lft.go !== null || lft.calls.length) && lft.hold > E.holdSec - 1.5)) {
                if (lftBusy()) lft.hold = E.holdSec - 1.5;
                else lft.want = 0;
            }
        }
        const was = lft.open;
        if (!lft.wait) lft.open = Math.max(0, Math.min(1, lft.open + ((lft.want ? 1 : -1) * delta) / 1.15));
        if ((lft.want && was === 0 && lft.open > 0) || (!lft.want && was === 1 && lft.open < 1)) hqSnd('door', S);
        if (!lft.want && lft.open <= 0) {
            if (was > 0) lft.wait = 0.45;
            if (lft.go === null && lft.calls.length) lft.go = lft.calls.shift();
            if (lft.go !== null && !lft.wait) {
                if (lft.go === lft.floor) {
                    lft.go = null;
                    lft.want = 1;
                    lft.hold = 0;
                } else {
                    lft.from = lft.floor;
                    lft.to = lft.go;
                    lft.go = null;
                    lft.t = 0;
                    lft.moving = true;
                    const d = Math.abs(E.y[lft.to] - E.y[lft.from]);
                    lft.sec = d > 20 ? 12 + d * 0.38 : 2.8 + d * 0.46;
                    if (lft.to === 0) hqBuildDeep();
                    hqSnd('hum', S);
                }
            } // 2階→B1は約25秒
        }
    }
    if (ride && p.y > lft.y + 0.55) {
        p.y = lft.y + 0.55;
        state.velocityY = Math.min(0, state.velocityY);
    }
    lftPose();
    lftFace();
}

function lftFixRemotes() {
    if (!hq.built || !lft.moving || gameMode !== 'lobby') return;
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (!m) continue;
        const q = m.position;
        if (q.x > 23.4 && q.x < 25.85 && Math.abs(q.z - LF.cz) < 1.3 && Math.abs(q.y - lft.y) < 3.2) q.y = lft.y;
    }
}
