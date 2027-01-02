const finHolo = {
    built: false,
    x: 0,
    z: 0,
    group: null,
    panel: null,
    panelMat: null,
    tex: null,
    canvas: null,
    ctx: null,
    beams: [],
    stripes: null,
    motes: null,
    motePh: null,
    ring: null,
    t: 0,
    drawT: 0,
    lastDraw: '',
    yaw: 0,
};
const FIN_HOLO_Z = -38.6;
const FIN_PANEL_Y = LOBBY_HANGAR ? 4.1 : 6.6,
    FIN_PANEL_W = LOBBY_HANGAR ? 5.76 : 7.2,
    FIN_PANEL_H = LOBBY_HANGAR ? 3.24 : 4.05; // 格納庫は近づいて見るので低めで小さめ
function lobbyBuildFinisherHolo(cx, cz, cy) {
    if (finHolo.built) return;
    cy = cy || 0;
    finHolo.built = true;
    finHolo.x = cx;
    finHolo.z = cz;
    finHolo.y = cy;
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    lobbyGroup.add(g);
    finHolo.group = g;
    const metal = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.45, metalness: 0.7 });
    const glow = new THREE.MeshBasicMaterial({ color: 0x6fe6ff });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.5, 40), metal);
    base.position.y = 0.25;
    g.add(base);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.05, 8, 64), glow);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.51;
    rim.userData.noMerge = true;
    g.add(rim);
    finHolo.ring = rim;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.8, 0.12, 32), glow);
    lens.position.y = 0.56;
    lens.userData.noMerge = true;
    g.add(lens);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.25, 16), metal);
    post.position.y = 0.38;
    g.add(post);
    const cr = LOBBY_HANGAR ? 0.75 : 1.5;
    lobbyColliders.push({ minX: cx - cr, maxX: cx + cr, minY: cy, maxY: cy + 1.2, minZ: cz - cr, maxZ: cz + cr });
    if (LOBBY_HANGAR) {
        for (const o of [base, rim, lens, post]) o.visible = false;
        hgrBuildGlobe(g);
    } // 格納庫: 台の代わりに地球儀

    const sc = document.createElement('canvas');
    sc.width = 8;
    sc.height = 128;
    const sg = sc.getContext('2d');
    for (let y = 0; y < 128; y++) {
        const v = y % 16 < 3 ? 230 : 56;
        sg.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
        sg.fillRect(0, y, 8, 1);
    }
    const stripes = new THREE.CanvasTexture(sc);
    stripes.wrapS = stripes.wrapT = THREE.RepeatWrapping;
    stripes.repeat.set(1, 6);
    finHolo.stripes = stripes;
    const beamH = FIN_PANEL_Y - 1.5;
    for (const [rt, rb, op, tex] of [
        [1.7, 0.7, 0.2, stripes],
        [1.55, 0.62, 0.1, null],
    ]) {
        const m = new THREE.Mesh(
            new THREE.CylinderGeometry(rt, rb, beamH, 40, 1, true),
            new THREE.MeshBasicMaterial({
                color: 0x3fd9ff,
                map: tex,
                transparent: true,
                opacity: op,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.DoubleSide,
                fog: false,
            })
        );
        m.position.y = 0.6 + beamH / 2;
        m.userData.noMerge = true;
        m.raycast = () => {};
        g.add(m);
        finHolo.beams.push(m);
    }

    const N = 56,
        pos = new Float32Array(N * 3),
        ph = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
        ph[i * 3] = Math.random();
        ph[i * 3 + 1] = Math.random() * Math.PI * 2;
        ph[i * 3 + 2] = 0.25 + Math.random() * 0.75;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const motes = new THREE.Points(
        pg,
        new THREE.PointsMaterial({
            color: 0xbff4ff,
            size: 0.09,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
        })
    );
    motes.frustumCulled = false;
    motes.userData.noMerge = true;
    motes.raycast = () => {};
    g.add(motes);
    finHolo.motes = motes;
    finHolo.motePh = ph;

    const cv = document.createElement('canvas');
    cv.width = 1152;
    cv.height = 648;
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    const pm = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
        fog: false,
    });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(FIN_PANEL_W, FIN_PANEL_H), pm);
    panel.position.y = FIN_PANEL_Y;
    panel.userData.noMerge = true;
    panel.raycast = () => {};
    panel.renderOrder = 6;
    g.add(panel);
    finHolo.panel = panel;
    finHolo.panelMat = pm;
    finHolo.tex = tex;
    finHolo.canvas = cv;
    finHolo.ctx = cv.getContext('2d');

    const dx = 4.0;
    const dbase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.14, 32), metal);
    dbase.position.set(dx, 0.07, 0);
    g.add(dbase);
    const dring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.035, 8, 48), glow);
    dring.rotation.x = Math.PI / 2;
    dring.position.set(dx, 0.15, 0);
    dring.userData.noMerge = true;
    g.add(dring);
    finPreview.x = cx + dx;
    finPreview.z = cz;
    if (LOBBY_HANGAR) HGR_GLOBE.far = [dbase, dring];
    finHoloRedraw(true);
}

function finDrawIcon(ctx, id, cx, cy, s, t) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (id === 'none') {
        ctx.strokeStyle = '#ffd0c0';
        ctx.fillStyle = '#ffd0c0';
        ctx.lineWidth = s * 0.06;
        ctx.beginPath();
        ctx.moveTo(-s * 0.6, s * 0.32);
        ctx.lineTo(s * 0.6, s * 0.32);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-s * 0.42, s * 0.18, s * 0.1, 0, 7);
        ctx.fill();
        ctx.fillRect(-s * 0.3, s * 0.1, s * 0.5, s * 0.16);
        ctx.fillRect(s * 0.2, s * 0.1, s * 0.3, s * 0.07);
        ctx.fillRect(s * 0.2, s * 0.19, s * 0.3, s * 0.07);
    } else if (id === 'freeze') {
        const rot = Math.sin(t * 0.8) * 0.15;
        ctx.rotate(rot);
        ctx.strokeStyle = '#bff4ff';
        ctx.shadowColor = '#5fd6ff';
        ctx.shadowBlur = s * 0.12;
        ctx.lineWidth = s * 0.055;
        for (let i = 0; i < 6; i++) {
            ctx.save();
            ctx.rotate((i * Math.PI) / 3);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -s * 0.5);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, -s * 0.28);
            ctx.lineTo(-s * 0.13, -s * 0.4);
            ctx.moveTo(0, -s * 0.28);
            ctx.lineTo(s * 0.13, -s * 0.4);
            ctx.stroke();
            ctx.restore();
        }
    } else if (id === 'burn') {
        const w = Math.sin(t * 9) * 0.04;
        ctx.fillStyle = '#ff8a1a';
        ctx.shadowColor = '#ff6a00';
        ctx.shadowBlur = s * 0.12;
        ctx.beginPath();
        ctx.moveTo(0, -s * (0.5 + w));
        ctx.bezierCurveTo(s * 0.2, -s * 0.2, s * 0.42, -s * 0.1, s * 0.34, s * 0.14);
        ctx.bezierCurveTo(s * 0.3, s * 0.36, s * 0.14, s * 0.46, 0, s * 0.46);
        ctx.bezierCurveTo(-s * 0.14, s * 0.46, -s * 0.3, s * 0.36, -s * 0.34, s * 0.14);
        ctx.bezierCurveTo(-s * 0.4, -s * 0.1, -s * 0.12, -s * 0.2, 0, -s * (0.5 + w));
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffd34a';
        ctx.beginPath();
        ctx.moveTo(0, -s * 0.12);
        ctx.bezierCurveTo(s * 0.14, s * 0.06, s * 0.2, s * 0.14, s * 0.14, s * 0.3);
        ctx.bezierCurveTo(s * 0.1, s * 0.4, -s * 0.1, s * 0.4, -s * 0.14, s * 0.3);
        ctx.bezierCurveTo(-s * 0.2, s * 0.14, -s * 0.06, s * 0.06, 0, -s * 0.12);
        ctx.fill();
    } else if (id === 'ascend') {
        ctx.fillStyle = 'rgba(255,241,184,0.18)';
        ctx.fillRect(-s * 0.2, -s * 0.5, s * 0.4, s);
        const rise = (t * 0.5) % 1;
        ctx.fillStyle = 'rgba(255,241,184,' + (0.95 - rise * 0.9) + ')';
        const fy = s * 0.28 - rise * s * 0.7;
        ctx.beginPath();
        ctx.arc(0, fy - s * 0.12, s * 0.09, 0, 7);
        ctx.fill();
        ctx.fillRect(-s * 0.08, fy - s * 0.02, s * 0.16, s * 0.28);
        ctx.fillStyle = '#fff6d0';
        for (let i = 0; i < 5; i++) {
            const ph = (t * 0.6 + i * 0.2) % 1;
            ctx.beginPath();
            ctx.arc((i - 2) * s * 0.12, s * 0.4 - ph * s * 0.9, s * 0.025, 0, 7);
            ctx.fill();
        }
    } else if (id === 'shock') {
        ctx.fillStyle = Math.floor(t * 8) % 2 ? '#e9fbff' : '#8fe3ff';
        ctx.shadowColor = '#6fd8ff';
        ctx.shadowBlur = s * 0.16;
        ctx.beginPath();
        ctx.moveTo(s * 0.1, -s * 0.5);
        ctx.lineTo(-s * 0.26, s * 0.06);
        ctx.lineTo(-s * 0.02, s * 0.06);
        ctx.lineTo(-s * 0.14, s * 0.5);
        ctx.lineTo(s * 0.3, -s * 0.12);
        ctx.lineTo(s * 0.06, -s * 0.12);
        ctx.lineTo(s * 0.22, -s * 0.5);
        ctx.closePath();
        ctx.fill();
    } else if (id === 'burst') {
        const k = (t * 0.9) % 1.5,
            e = Math.min(1, k / 0.6);
        ctx.fillStyle = '#ff8a6a';
        for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4 + 0.3;
            const r = s * (0.08 + 0.34 * e);
            ctx.save();
            ctx.translate(Math.cos(a) * r, Math.sin(a) * r * 0.9);
            ctx.rotate(a + t * 2 * e);
            ctx.fillRect(-s * 0.05, -s * 0.05, s * 0.1, s * 0.1);
            ctx.restore();
        }
        ctx.strokeStyle = '#ffd27a';
        ctx.lineWidth = s * 0.03;
        ctx.globalAlpha = 1 - e * 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, s * (0.1 + 0.4 * e), 0, 7);
        ctx.stroke();
        ctx.globalAlpha = 1;
    } else if (id === 'drone') {
        const bob = Math.sin(t * 3) * s * 0.02;
        ctx.fillStyle = '#3a56a8';
        ctx.fillRect(-s * 0.2, -s * 0.42 + bob, s * 0.4, s * 0.1);
        ctx.fillStyle = '#cfe6ff';
        ctx.fillRect(-s * 0.34, -s * 0.47 + bob, s * 0.68, s * 0.04);
        ctx.fillStyle = 'rgba(120,230,255,0.28)';
        ctx.beginPath();
        ctx.moveTo(-s * 0.06, -s * 0.31 + bob);
        ctx.lineTo(s * 0.06, -s * 0.31 + bob);
        ctx.lineTo(s * 0.34, s * 0.36);
        ctx.lineTo(-s * 0.34, s * 0.36);
        ctx.fill();
        ctx.strokeStyle = '#cff6ff';
        ctx.lineWidth = s * 0.025;
        for (let i = 0; i < 3; i++) {
            const ph = (t * 0.7 + i / 3) % 1;
            ctx.beginPath();
            ctx.ellipse(0, s * 0.32 - ph * s * 0.6, s * (0.32 - ph * 0.2), s * 0.05, 0, 0, 7);
            ctx.stroke();
        }
    } else if (id === 'ragdoll') {
        const k = (t * 0.8) % 1.4,
            e = Math.min(1, k / 0.7),
            fl = Math.sin(k * 9) * 0.12 * (1 - e * 0.5);
        ctx.fillStyle = '#ff9a7a';
        ctx.strokeStyle = '#ff9a7a';
        ctx.lineWidth = s * 0.1;
        const hx = -s * 0.4 + e * s * 0.7,
            hy = -s * 0.2 + e * s * 0.34;
        ctx.beginPath();
        ctx.arc(hx, hy, s * 0.1, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(hx - s * 0.08, hy + s * 0.1);
        ctx.lineTo(hx - s * (0.2 + 0.1 * e), hy + s * (0.2 - 0.08 * e));
        ctx.stroke();
        ctx.lineWidth = s * 0.045;
        for (const [dx, dy] of [
            [-0.3, -0.1],
            [-0.22, 0.2],
            [-0.14, 0.14],
        ]) {
            ctx.beginPath();
            ctx.moveTo(hx - s * (0.16 + 0.1 * e), hy + s * (0.14 - 0.06 * e));
            ctx.quadraticCurveTo(
                hx + s * (dx - 0.2),
                hy + s * (dy + fl),
                hx + s * (dx - 0.35 + fl),
                hy + s * (dy + 0.3)
            );
            ctx.stroke();
        }
        ctx.strokeStyle = '#ffd27a';
        ctx.lineWidth = s * 0.03;
        ctx.globalAlpha = 1 - e * 0.7;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(-s * 0.55, -s * 0.2 + i * s * 0.14);
            ctx.lineTo(-s * 0.3, -s * 0.2 + i * s * 0.14);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    } else if (id === 'truck') {
        const k = (t * 0.8) % 1.6,
            e = Math.min(1, k / 0.8),
            post = Math.max(0, Math.min(1, (k - 0.8) / 0.6));
        const tx = -s * 0.7 + e * s * 0.8 + post * s * 0.05;
        ctx.fillStyle = '#eeeeea';
        ctx.fillRect(tx - s * 0.36, -s * 0.02, s * 0.36, s * 0.26);
        ctx.fillRect(tx, -s * 0.1, s * 0.2, s * 0.34);
        ctx.fillStyle = '#8fc4e8';
        ctx.fillRect(tx + s * 0.05, -s * 0.05, s * 0.1, s * 0.12);
        ctx.fillStyle = '#b98b55';
        ctx.fillRect(tx - s * 0.3, -s * 0.12, s * 0.14, s * 0.1);
        ctx.fillStyle = '#10151b';
        ctx.beginPath();
        ctx.arc(tx - s * 0.22, s * 0.26, s * 0.07, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(tx + s * 0.1, s * 0.26, s * 0.07, 0, 7);
        ctx.fill();
        ctx.strokeStyle = '#ffd27a';
        ctx.lineWidth = s * 0.025;
        ctx.globalAlpha = 1 - post;
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(tx - s * 0.5, s * (0.0 + i * 0.1));
            ctx.lineTo(tx - s * 0.4, s * (0.0 + i * 0.1));
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const fx = s * 0.3 + post * s * 0.34,
            fy = -s * 0.05 - Math.sin(post * Math.PI) * s * 0.3 + post * s * 0.28;
        ctx.fillStyle = '#ff9a7a';
        ctx.strokeStyle = '#ff9a7a';
        ctx.lineWidth = s * 0.05;
        if (e < 1 || post > 0) {
            ctx.beginPath();
            ctx.arc(fx, fy - s * 0.12, s * 0.07, 0, 7);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(fx, fy - s * 0.05);
            ctx.lineTo(fx + s * 0.02 * post, fy + s * 0.14);
            ctx.moveTo(fx, fy);
            ctx.lineTo(fx + s * 0.12, fy + s * 0.04 - post * s * 0.08);
            ctx.stroke();
        }
    } else if (id === 'glitch') {
        const j = ((Math.floor(t * 10) % 3) - 1) * s * 0.03;
        for (const [cx2, col] of [
            [-s * 0.05 + j, '#38f0ff'],
            [s * 0.05 - j, '#ff3df2'],
        ]) {
            ctx.fillStyle = col;
            ctx.globalAlpha = 0.8;
            ctx.beginPath();
            ctx.arc(cx2, -s * 0.28, s * 0.09, 0, 7);
            ctx.fill();
            ctx.fillRect(cx2 - s * 0.09, -s * 0.16, s * 0.18, s * 0.34);
            ctx.fillRect(cx2 - s * 0.08, s * 0.16, s * 0.06, s * 0.26);
            ctx.fillRect(cx2 + s * 0.02, s * 0.16, s * 0.06, s * 0.26);
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff';
        ctx.fillRect(-s * 0.32, ((t * 0.9) % 1) * s * 0.8 - s * 0.4, s * 0.64, s * 0.03);
    } else {
        ctx.fillStyle = '#05020a';
        ctx.strokeStyle = '#a98cff';
        ctx.lineWidth = s * 0.045;
        ctx.beginPath();
        ctx.ellipse(0, s * 0.3, s * 0.5, s * 0.13, 0, 0, 7);
        ctx.fill();
        ctx.stroke();
        const k = (t * 0.9) % 1.6,
            fy = -s * 0.32 + Math.min(k, 1.2) * s * 0.5;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-s, -s, s * 2, s * 1.3);
        ctx.clip();
        ctx.fillStyle = '#ff9a7a';
        ctx.beginPath();
        ctx.arc(0, fy, s * 0.09, 0, 7);
        ctx.fill();
        ctx.fillRect(-s * 0.08, fy + s * 0.1, s * 0.16, s * 0.28);
        ctx.restore();
    }
    ctx.restore();
}

function finHoloRedraw(force) {
    if (!finHolo.ctx) return;
    const t = finHolo.t;
    const key = finisherChoice + '|' + Math.floor(t * 12);
    if (!force && key === finHolo.lastDraw) return;
    finHolo.lastDraw = key;
    const ctx = finHolo.ctx,
        W = 1152,
        H = 648;
    ctx.clearRect(0, 0, W, H);

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, 'rgba(4,22,40,0.86)');
    bg.addColorStop(1, 'rgba(3,12,26,0.9)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(8, 8, W - 16, H - 16, 26) : ctx.rect(8, 8, W - 16, H - 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,220,255,0.18)';
    ctx.lineWidth = 1;
    const off = (t * 40) % 8;
    for (let y = 12 + off; y < H - 12; y += 8) {
        ctx.beginPath();
        ctx.moveTo(14, y);
        ctx.lineTo(W - 14, y);
        ctx.stroke();
    }
    ctx.shadowColor = '#46e0ff';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#6fe6ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(8, 8, W - 16, H - 16, 26) : ctx.rect(8, 8, W - 16, H - 16);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d8fbff';
    ctx.shadowColor = '#46e0ff';
    ctx.shadowBlur = 16;
    ctx.font = 'italic 900 78px system-ui, sans-serif';
    ctx.fillText('FINISHER PANEL', 50, 112);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#8fd8ee';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('フィニッシャー — 倒した敵の最期を選べ', 54, 160);

    const cols = 6,
        cw = 170,
        ch = 180,
        gapX = 14,
        gapY = 20,
        x0 = (W - (cw * cols + gapX * (cols - 1))) / 2,
        y00 = 190;
    FINISHERS.forEach((f, i) => {
        const x = x0 + (i % cols) * (cw + gapX),
            y0 = y00 + Math.floor(i / cols) * (ch + gapY),
            on = f.id === finisherChoice;
        ctx.fillStyle = on ? 'rgba(40,150,200,0.38)' : 'rgba(20,50,80,0.5)';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y0, cw, ch, 18) : ctx.rect(x, y0, cw, ch);
        ctx.fill();
        ctx.lineWidth = on ? 5 : 2;
        ctx.strokeStyle = on ? 'rgba(140,240,255,' + (0.75 + 0.25 * Math.sin(t * 4)) + ')' : 'rgba(90,160,200,0.6)';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y0, cw, ch, 18) : ctx.rect(x, y0, cw, ch);
        ctx.stroke();
        finDrawIcon(ctx, f.id, x + cw / 2, y0 + 66, 112, t);
        ctx.textAlign = 'center';
        ctx.fillStyle = on ? '#ffffff' : '#bfe4f4';
        let nfs = 38;
        ctx.font = '900 ' + nfs + 'px system-ui, sans-serif';
        while (nfs > 22 && ctx.measureText(f.name).width > cw - 14) {
            nfs -= 2;
            ctx.font = '900 ' + nfs + 'px system-ui, sans-serif';
        }
        ctx.fillText(f.name, x + cw / 2, y0 + 142);
        ctx.font = 'bold 18px system-ui, sans-serif';
        ctx.fillStyle = on ? '#8ff0ff' : '#6e9db4';
        ctx.fillText(on ? '▶ 装備中' : f.id.toUpperCase(), x + cw / 2, y0 + 172);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6fb6cc';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('投影機に近づいて  E / ボタン  で変更(キルサウンドも)', W / 2, H - 38);
    finHolo.tex.needsUpdate = true;
}
const finPreview = { x: 0, z: 0, t: 0, stand: null, corpse: null, spawned: false };
const FIN_PREVIEW_COLOR = 0xff7a66,
    FIN_PREVIEW_YAW = -Math.PI / 2,
    FIN_PREVIEW_CYCLE = 6.0,
    FIN_PREVIEW_STAND = 1.1;
function finPreviewClear() {
    if (finPreview.corpse) {
        const i = corpses.indexOf(finPreview.corpse);
        if (i >= 0) {
            disposeCorpse(corpses[i]);
            corpses.splice(i, 1);
        }
        finPreview.corpse = null;
    }
    finPreview.spawned = false;
}

function finPreviewRestart() {
    finPreviewClear();
    finPreview.t = 0;
    if (finPreview.stand) finPreview.stand.visible = false;
}

function updateFinisherHolo(delta) {
    if (gameMode === 'lobby' && !finHolo.built) {
        // 新ロビー: ハブの真ん中の池の上(D座標の原点の少し左)
        if (LOBBY_HANGAR) lobbyBuildFinisherHolo(HGR_GLOBE.x, HGR_GLOBE.z, 0);
        else if (NEW_LOBBY) {
            if (lobbyHF.ready) lobbyBuildFinisherHolo(nlX(-2), nlZ(0), lobbyHFFloor(nlX(-2), nlZ(0)));
        } else lobbyBuildFinisherHolo((MARKET.xNear + MARKET.xFar) / 2, FIN_HOLO_Z);
    }
    const lobby = gameMode === 'lobby' && finHolo.built;
    if (!lobby) {
        if (finPreview.stand) finPreview.stand.visible = false;
        if (finUi.promptEl) finUi.promptEl.style.display = 'none';
        if (finUi.open) closeFinisherPanel();
        finUi.near = false;
        if (finPreview.corpse) finPreviewClear();
        return;
    }
    const dx = player.position.x - finHolo.x,
        dz = player.position.z - finHolo.z;
    const d2 = dx * dx + dz * dz;

    // 格納庫: 地球儀の近くに赤い椅子があるので、椅子に手が届く時・座っている時は E を椅子に譲る
    const seatFirst = LOBBY_HANGAR && (lobbySeat.active || !!lobbyFindNearSeat());
    finUi.near = d2 < 6.5 * 6.5 && !skinShop.near && !seatFirst;
    ensureFinisherUi();
    finUi.promptEl.style.display = finUi.near && !finUi.open && !isLoadoutScreenOpen() ? 'block' : 'none';
    if (finUi.open && d2 > 12 * 12 && !vw.on) closeFinisherPanel();
    if (d2 > 45 * 45) {
        if (finPreview.corpse) finPreviewClear();
        return;
    }
    finHolo.t += delta;
    const t = finHolo.t;

    finHolo.panel.position.y = FIN_PANEL_Y + Math.sin(t * 1.3) * 0.14;
    const want = Math.atan2(dx, dz);
    let da = want - finHolo.yaw;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    finHolo.yaw += da * Math.min(1, delta * 3);
    finHolo.panel.rotation.y = finHolo.yaw;
    finHolo.panelMat.opacity = 0.93 + Math.sin(t * 7) * 0.03 + (Math.random() < 0.01 ? -0.12 : 0);
    finHolo.stripes.offset.y = -t * 0.35;
    finHolo.beams[0].material.opacity = 0.18 + Math.sin(t * 5) * 0.03;
    finHolo.ring.rotation.z = t * 0.6;
    const pa = finHolo.motes.geometry.attributes.position.array,
        ph = finHolo.motePh,
        H = FIN_PANEL_Y - 1.5;
    for (let i = 0; i < ph.length / 3; i++) {
        const k = (ph[i * 3] + t * 0.12 * ph[i * 3 + 2]) % 1;
        const r = (0.6 + 1.0 * k) * 0.9 * ph[i * 3 + 2];
        pa[i * 3] = Math.cos(ph[i * 3 + 1] + t * 0.5) * r;
        pa[i * 3 + 1] = 0.65 + k * H;
        pa[i * 3 + 2] = Math.sin(ph[i * 3 + 1] + t * 0.5) * r;
    }
    finHolo.motes.geometry.attributes.position.needsUpdate = true;
    if (LOBBY_HANGAR) {
        const open = hgrGlobeUpdate(delta, Math.sqrt(d2));
        if (open < 0.6) {
            // 地球儀のあいだは、パネルの描き直しも実演もしない
            finUi.near = false;
            finUi.promptEl.style.display = 'none';
            if (finPreview.stand) finPreview.stand.visible = false;
            if (finPreview.corpse) finPreviewClear();
            finPreview.t = 0;
            finPreview.spawned = false;
            if (open > 0) finHoloRedraw(false);
            return;
        }
    }
    finHoloRedraw(false);

    if (!finPreview.stand) {
        const m = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, FIN_PREVIEW_COLOR);
        m.position.set(finPreview.x, (finHolo.y || 0) + 0.14, finPreview.z);
        m.rotation.y = FIN_PREVIEW_YAW;
        m.traverse((o) => {
            o.raycast = () => {};
        });
        scene.add(m);
        finPreview.stand = m;
    }
    finPreview.t += delta;
    if (finPreview.t >= FIN_PREVIEW_CYCLE) {
        finPreviewClear();
        finPreview.t = 0;
    }
    const pc = finPreview.corpse;
    if (finPreview.corpse && corpses.indexOf(pc) < 0) finPreview.corpse = null;
    finPreview.stand.visible = !finPreview.spawned;
    if (!finPreview.spawned && finPreview.t >= FIN_PREVIEW_STAND) {
        finPreview.spawned = true;
        finPreview.stand.visible = false;
        const code = localFinisherCode();
        const c = spawnFinisherCorpse(
            code,
            finPreview.x,
            (finHolo.y || 0) + 0.14,
            finPreview.z,
            FIN_PREVIEW_YAW,
            FIN_PREVIEW_COLOR,
            false,
            true
        );
        if (c) finPreview.corpse = c;
        else {
            spawnCorpse(finPreview.x, (finHolo.y || 0) + 0.14, finPreview.z, FIN_PREVIEW_YAW, FIN_PREVIEW_COLOR);
            finPreview.corpse = corpses[corpses.length - 1];
            finPreview.corpse.preview = true;
        }
    }
}

function showDuelRoundResult(data) {
    const el = document.getElementById('duel-round-result');
    const roundEl = document.getElementById('duel-rr-round');
    const resultEl = document.getElementById('duel-rr-result');
    if (!el || !roundEl || !resultEl) return;
    const isDraw = !!data.draw || !data.winnerTeam;
    const iWon = !isDraw && data.winnerTeam === duel.myTeam;
    duel.roundDecided = true;
    roundEl.textContent = data.to ? `ラウンド ${data.roundNumber}・TIME UP(体力判定)` : `ラウンド ${data.roundNumber}`;
    if (data.to) {
        duel.timeUp = true;
        duelFreezeMovement = true;
        const te = document.getElementById('duel-timer');
        if (te) {
            te.textContent = 'TIME UP';
            te.className = 'up';
            te.style.display = 'block';
        }
    }
    if (isDraw) playSfx('draw');
    resultEl.textContent = isDraw ? '相打ち・再戦' : iWon ? '勝利' : '敗北';
    el.classList.remove('win', 'lose', 'show');
    void el.offsetWidth;
    el.classList.add(isDraw ? 'lose' : iWon ? 'win' : 'lose', 'show');
    el.style.display = 'block';
    if (duelRoundResultHideTimer) clearTimeout(duelRoundResultHideTimer);
    duelRoundResultHideTimer = setTimeout(hideDuelRoundResult, DUEL_ROUND_END_DELAY_MS + 200);
}

function hideDuelRoundResult() {
    const el = document.getElementById('duel-round-result');
    if (el) el.style.display = 'none';
    if (duelRoundResultHideTimer) {
        clearTimeout(duelRoundResultHideTimer);
        duelRoundResultHideTimer = null;
    }
}
