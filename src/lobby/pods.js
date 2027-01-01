const lobbyPods = [];

const POD_VS_W = 1024,
    POD_VS_H = 512;
const POD_VS_FONT = '"Segoe UI", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", system-ui, sans-serif';
// ゲームの色: シアン(A)対オレンジ(B)。ロゴ・試合のサイドと同じ色
const POD_VS_TEAM = {
    A: { main: '#19d3ff', dark: '#03161f', mid: '#007f9c', light: '#c8f6ff', hex: 0x19d3ff },
    B: { main: '#ff8a1f', dark: '#1f0d02', mid: '#b9500a', light: '#ffe2c4', hex: 0xff8a1f },
    C: { main: '#c4cbd6', dark: '#101216', mid: '#454b56', light: '#f0f3f7', hex: 0xc4cbd6 },
    F: { main: '#e8f4ff', dark: '#05080d', mid: '#1a2633', light: '#e8f4ff', hex: 0xe8f4ff },
};
const POD_VS_FFA_MAX = 8;
const FFA_MAX_PLAYERS = 6; // duelと揃える
let podVsWarned = false;

function podVsModeText(p) {
    return p.variant === '3v2'
        ? '3v2'
        : p.variant === '2v1'
          ? '2v1'
          : p.variant === '2v2v2'
            ? '2v2v2'
            : p.variant === '3v3'
              ? '3v3'
              : p.variant === 'ffa'
                ? 'FREE FOR ALL'
                : p.variant === 'bot'
                  ? 'BOT MATCH'
                  : p.isRanked
                    ? '2v2'
                    : '1v1';
}

function podVsFit(ctx, text, maxW, startPx, minPx, weight) {
    let px = startPx;
    for (;;) {
        ctx.font = (weight || 'bold') + ' ' + px + 'px ' + POD_VS_FONT;
        if (px <= minPx || ctx.measureText(text).width <= maxW) break;
        px -= 2;
    }
    return px;
}

function podVsClip(ctx, text, maxW) {
    if (ctx.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
}

let podPhotoRig = null;
const podPhotoCache = {};
function podPhotoSetup() {
    if (podPhotoRig !== null) return podPhotoRig;
    try {
        const SS = 2,
            OW = 240,
            OH = 300;
        const W = OW * SS,
            H = OH * SS;
        const target = new THREE.WebGLRenderTarget(W, H, {
            format: THREE.RGBAFormat,
            type: THREE.UnsignedByteType,
            depthBuffer: true,
        });
        target.texture.encoding = renderer.outputEncoding;
        const sc = new THREE.Scene();
        sc.add(new THREE.AmbientLight(0xffffff, 0.75));
        const key = new THREE.DirectionalLight(0xffffff, 0.9);
        key.position.set(-1.5, 2.2, 3);
        sc.add(key);
        const rim = new THREE.DirectionalLight(0xbcd8ff, 0.45);
        rim.position.set(2, 1.2, -2);
        sc.add(rim);
        const figure = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, 0xf0f0f0);
        sc.add(figure);
        const cam = new THREE.PerspectiveCamera(24, W / H, 0.1, 30);
        cam.position.set(0, 1.12, 3.5);
        cam.lookAt(0, 1.12, 0);
        const big = document.createElement('canvas');
        big.width = W;
        big.height = H;
        podPhotoRig = {
            SS,
            OW,
            OH,
            W,
            H,
            target,
            sc,
            cam,
            figure,
            big,
            bigCtx: big.getContext('2d'),
            pixels: new Uint8Array(W * H * 4),
        };
    } catch (e) {
        console.warn('[pod-photo] 写真の撮影準備に失敗しました', e);
        podPhotoRig = false;
    }
    return podPhotoRig;
}
function podPhotoRender(colorHex, isAdmin) {
    const rig = podPhotoSetup();
    if (!rig) return null;
    try {
        rig.figure.userData.head.material.color.setHex(colorHex);
        if (typeof setModelAdminBadge === 'function') setModelAdminBadge(rig.figure, isAdmin);
        const prevTarget = renderer.getRenderTarget();
        const prevColor = renderer.getClearColor(new THREE.Color()),
            prevAlpha = renderer.getClearAlpha();
        renderer.setRenderTarget(rig.target);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, true);
        renderer.render(rig.sc, rig.cam);
        renderer.readRenderTargetPixels(rig.target, 0, 0, rig.W, rig.H, rig.pixels);
        renderer.setRenderTarget(prevTarget);
        renderer.setClearColor(prevColor, prevAlpha);

        const img = rig.bigCtx.createImageData(rig.W, rig.H);
        const rowBytes = rig.W * 4;
        for (let y = 0; y < rig.H; y++)
            img.data.set(rig.pixels.subarray((rig.H - 1 - y) * rowBytes, (rig.H - y) * rowBytes), y * rowBytes);
        rig.bigCtx.putImageData(img, 0, 0);
        const out = document.createElement('canvas');
        out.width = rig.OW;
        out.height = rig.OH;
        const octx = out.getContext('2d');
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(rig.big, 0, 0, rig.OW, rig.OH);
        return out;
    } catch (e) {
        console.warn('[pod-photo] 写真を撮れませんでした', e);
        return null;
    }
}
function podPhotoGet(colorHex, isAdmin) {
    const key = (colorHex >>> 0) + '|' + (isAdmin ? 1 : 0);
    if (podPhotoCache[key]) return podPhotoCache[key];
    const c = podPhotoRender(colorHex, isAdmin);
    if (c) podPhotoCache[key] = c;
    return c;
}

function podVsCreatePanel(x, z, side, pseudoPod, neonHex) {
    const tex = podVsLogoTexture(pseudoPod);
    const panelW = 4.8,
        panelH = 2.4;
    const group = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0d0f14, roughness: 0.6, metalness: 0.5 });
    for (const k of [-1, 1]) {
        const a = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.16, 0.08, 0.14), frameMat);
        a.position.y = k * (panelH / 2 + 0.04);
        group.add(a);
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, panelH, 0.14), frameMat);
        b.position.x = k * (panelW / 2 + 0.04);
        group.add(b);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(panelW, panelH, 0.01), frameMat);
    back.position.z = -0.065;
    group.add(back); // 絵の裏の黒い板は14cm後ろ(近いと遠目で絵に勝って黒くなる)
    const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.9,
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(panelW, panelH), faceMat);
    face.position.z = 0.075;
    group.add(face);

    const neonMat = new THREE.MeshBasicMaterial({ color: neonHex }); // この席の側の色
    for (const sy of [-1, 1]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.3, 0.06, 0.18), neonMat);
        strip.position.y = sy * (panelH / 2 + 0.11);
        group.add(strip);
    }

    group.position.set(x, 7.4, z);
    group.rotation.set(0.2, side > 0 ? -0.1 : 0.1, 0);
    face.userData.noMerge = true; // 絵を共用しているので、結合されると人が乗った時に差し替えられない
    return { group, face, own: null, paint: null, sig: 'logo' };
}
const podVsLogoCache = new Map();
function podVsTexture(draw) {
    const canvas = document.createElement('canvas');
    canvas.width = POD_VS_W;
    canvas.height = POD_VS_H;
    const tex = leanCanvasTexture(canvas, draw, { lazy: true, solid: true });
    try {
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    } catch (e) {}
    return tex;
}
function podVsLogoTexture(p) {
    const sideKey = podVsSideOf(p),
        key = [p.variant || '', p.isRanked ? 1 : 0, p.teamSlot || '', sideKey].join('|');
    let t = podVsLogoCache.get(key);
    if (!t) {
        const q = { variant: p.variant, isRanked: p.isRanked, teamSlot: p.teamSlot, sideKey };
        t = podVsTexture((ctx) => podVsDrawLogo(ctx, q));
        podVsLogoCache.set(key, t);
    }
    return t;
}
// パネルに絵を映す。paint=null ならロゴ(共用)
function podVsShow(vp, pod, paint) {
    let t;
    if (!paint) {
        t = podVsLogoTexture(pod);
    } else {
        vp.paint = paint;
        if (!vp.own) vp.own = podVsTexture((ctx) => vp.paint(ctx));
        else {
            vp.own.leanFree();
            vp.own.version++;
        }
        t = vp.own;
    }
    const m = vp.face.material;
    m.map = t;
    m.emissiveMap = t;
    if (!paint && vp.own) {
        vp.own.dispose();
        vp.own = null;
        vp.paint = null;
    }
}

// メインロゴ(img/logo.svg と同じ形)を canvas に直接描く。中心 (cx, cy)・幅 w
const BL_LOGO_D =
    'M160.78 149.69Q160.78 157 155.3 161Q149.81 165 140.06 165H113.21V111.34H137.78Q147.6 111.34 152.65 114.75Q157.7 118.15 157.7 124.82Q157.7 129.39 155.16 132.53Q152.63 135.67 147.45 136.78Q153.96 137.54 157.37 140.87Q160.78 144.21 160.78 149.69ZM146.38 126.34Q146.38 122.72 144.08 121.2Q141.78 119.68 137.24 119.68H124.45V132.97H137.32Q142.08 132.97 144.23 131.31Q146.38 129.66 146.38 126.34ZM149.51 148.81Q149.51 141.27 138.69 141.27H124.45V156.66H139.11Q144.52 156.66 147.01 154.7Q149.51 152.74 149.51 148.81ZM207.41 165 194.95 144.62H181.78V165H170.54V111.34H197.35Q206.95 111.34 212.17 115.47Q217.39 119.6 217.39 127.33Q217.39 132.97 214.19 137.06Q210.99 141.16 205.54 142.45L220.05 165ZM206.07 127.79Q206.07 120.06 196.17 120.06H181.78V135.9H196.48Q201.2 135.9 203.64 133.77Q206.07 131.64 206.07 127.79ZM227.87 165V111.34H270.07V120.02H239.1V133.5H267.75V142.19H239.1V156.32H271.63V165ZM318.83 165 314.07 151.29H293.62L288.85 165H277.62L297.2 111.34H310.45L329.95 165ZM303.82 119.6 303.59 120.44Q303.21 121.81 302.68 123.56Q302.15 125.31 296.13 142.83H311.55L306.26 127.41L304.62 122.23ZM375.36 165 356.09 140.36 349.46 145.42V165H338.22V111.34H349.46V135.67L373.64 111.34H386.75L363.82 134.04L388.61 165ZM395.55 165V111.34H406.79V156.32H435.58V165ZM444.2 165V111.34H455.43V165ZM499.55 165 476.16 123.68Q476.85 129.69 476.85 133.35V165H466.87V111.34H479.7L503.43 153Q502.75 147.25 502.75 142.53V111.34H512.73V165ZM524.2 165V111.34H566.4V120.02H535.43V133.5H564.07V142.19H535.43V156.32H567.96V165Z';
let _blLogoPath = null;
function drawBreaklineLogo(ctx, cx, cy, w) {
    const k = w / 660,
        g = (a, b, c) => {
            const q = ctx.createLinearGradient(0, 60, 0, 230);
            q.addColorStop(0, a);
            q.addColorStop(0.55, b);
            q.addColorStop(1, c);
            return q;
        };
    const poly = (pts) => {
        ctx.beginPath();
        pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
        ctx.closePath();
    };
    if (!_blLogoPath) _blLogoPath = new Path2D(BL_LOGO_D);
    ctx.save();
    ctx.translate(cx - 330 * k, cy - 145 * k);
    ctx.scale(k, k);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 10;
    poly([
        [20, 60],
        [345, 60],
        [325, 230],
        [0, 230],
    ]);
    ctx.fillStyle = g('#4fe0ff', '#00b8dc', '#007f9c');
    ctx.fill();
    ctx.stroke();
    poly([
        [335, 60],
        [660, 60],
        [640, 230],
        [315, 230],
    ]);
    ctx.fillStyle = g('#ffb066', '#ff7a1a', '#c8550a');
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, 66);
    ctx.lineTo(655, 66);
    ctx.stroke();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(345, 60);
    ctx.lineTo(325, 230);
    ctx.stroke();
    ctx.lineWidth = 14;
    ctx.stroke(_blLogoPath);
    const f = ctx.createLinearGradient(0, 111, 0, 165);
    f.addColorStop(0, '#ffffff');
    f.addColorStop(0.55, '#ffffff');
    f.addColorStop(1, '#c9ccd4');
    ctx.fillStyle = f;
    ctx.fill(_blLogoPath);
    ctx.restore();
}
function podVsSlant(ctx, x, y, w, h, sk) {
    ctx.beginPath();
    ctx.moveTo(x + sk, y);
    ctx.lineTo(x + w + sk, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
}
// このポッドは、どちらの色の側か(1v1 は隣り合う2つの若い方がシアン)
function podVsSideOf(p) {
    if (p.variant === 'ffa' || p.isFfa) return 'F';
    if (p.teamSlot) return p.teamSlot;
    if (p.variant === 'bot' || p.isBot) return 'A';
    if (p.duelGroup === null || p.duelGroup === undefined || p.podId === undefined) return p.side2 || 'A';
    const q = podCasualMate(p);
    return q && q.podId < p.podId ? 'B' : 'A';
}
function podVsDrawBackdrop(ctx) {
    // 左からシアン、右からオレンジの光が差す黒い盤
    const W = POD_VS_W,
        H = POD_VS_H,
        A = POD_VS_TEAM.A,
        B = POD_VS_TEAM.B;
    ctx.fillStyle = '#05080d';
    ctx.fillRect(0, 0, W, H);
    for (const [t, x0, x1] of [
        [A, 0, W * 0.56],
        [B, W, W * 0.44],
    ]) {
        const g = ctx.createLinearGradient(x0, 0, x1, 0);
        g.addColorStop(0, t.mid);
        g.addColorStop(1, 'rgba(5,8,13,0)');
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = '#ffffff';
    for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
    for (const [t, x, w, al] of [
        [A, -60, 46, 0.55],
        [A, 10, 14, 0.8],
        [A, 48, 90, 0.16],
        [B, W - 46, 46, 0.55],
        [B, W - 86, 14, 0.8],
        [B, W - 200, 90, 0.16],
    ]) {
        ctx.globalAlpha = al;
        ctx.fillStyle = t.main;
        podVsSlant(ctx, x, 0, w, H, 60);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}
function podVsEdge(ctx) {
    // ふち: 上下の線と、四すみのかぎ
    const W = POD_VS_W,
        H = POD_VS_H,
        g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, POD_VS_TEAM.A.main);
    g.addColorStop(0.46, POD_VS_TEAM.A.main);
    g.addColorStop(0.54, POD_VS_TEAM.B.main);
    g.addColorStop(1, POD_VS_TEAM.B.main);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 7);
    ctx.fillRect(0, H - 7, W, 7);
    for (const [x, s, t] of [
        [0, 1, 'A'],
        [W, -1, 'B'],
    ]) {
        ctx.fillStyle = POD_VS_TEAM[t].main;
        for (const y of [0, H - 74]) ctx.fillRect(s > 0 ? x : x - 12, y, 12, 74);
    }
}
function podVsDrawLogo(ctx, p) {
    const W = POD_VS_W,
        H = POD_VS_H,
        side = POD_VS_TEAM[p.sideKey] || POD_VS_TEAM.A;
    podVsDrawBackdrop(ctx);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    podVsSlant(ctx, 190, 96, 620, 180, 24);
    ctx.fill();
    ctx.restore();
    drawBreaklineLogo(ctx, W / 2, H * 0.37, 700);
    // 下の札: 左に形式、右にどちらの側か
    ctx.textBaseline = 'middle';
    const y = 372,
        h = 86,
        sub =
            p.sideKey === 'F'
                ? '最大6人'
                : p.variant === 'bot'
                  ? 'オフラインOK'
                  : p.teamSlot
                    ? podVsTeamLabel({ is3v2: p.variant === '3v2', is2v1: p.variant === '2v1', teamSlot: p.teamSlot })
                    : p.sideKey === 'B'
                      ? 'オレンジ'
                      : 'シアン';
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    podVsSlant(ctx, 176, y, 400, h, 20);
    ctx.fill();
    ctx.fillStyle = side.main;
    podVsSlant(ctx, 588, y, 240, h, 20);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    podVsFit(ctx, podVsModeText(p), 350, 70, 30, 'italic 900');
    ctx.fillText(podVsModeText(p), 386, y + h / 2 + 3);
    ctx.fillStyle = '#05080d';
    podVsFit(ctx, sub, 200, 44, 20, 'italic 900');
    ctx.fillText(sub, 718, y + h / 2 + 2);
    podVsEdge(ctx);
    ctx.textBaseline = 'alphabetic';
}

function podVsDrawSilhouette(ctx, cx, top, w, h, color) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, top + h * 0.36, w * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.34, top + h);
    ctx.lineTo(cx - w * 0.3, top + h * 0.7);
    ctx.quadraticCurveTo(cx, top + h * 0.5, cx + w * 0.3, top + h * 0.7);
    ctx.lineTo(cx + w * 0.34, top + h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function podVsDrawSlot(ctx, e, team, cx, top, slotW, blockH) {
    const plateH = 46,
        photoH = Math.min(slotW / 0.8, blockH - plateH - 8),
        photoW = photoH * 0.8,
        px = cx - photoW / 2,
        sk = photoW * 0.07,
        plateW = Math.max(photoW, Math.min(slotW, 280)) - 10,
        plateY = top + photoH + 8;
    const box = () => podVsSlant(ctx, px - sk / 2, top, photoW, photoH, sk);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (!e) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        box();
        ctx.fill();
        ctx.setLineDash([14, 10]);
        ctx.strokeStyle = team.main;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 4;
        box();
        ctx.stroke();
        ctx.restore();
        podVsDrawSilhouette(ctx, cx, top, photoW, photoH, team.main);
        ctx.fillStyle = team.light;
        ctx.globalAlpha = 0.6;
        podVsFit(ctx, 'WAITING', photoW, 28, 12, 'italic 900');
        ctx.fillText('WAITING', cx, plateY + plateH / 2);
        ctx.globalAlpha = 1;
        return;
    }
    ctx.save();
    box();
    ctx.clip();
    const bg = ctx.createLinearGradient(0, top, 0, top + photoH);
    bg.addColorStop(0, team.main);
    bg.addColorStop(0.5, team.mid);
    bg.addColorStop(1, team.dark);
    ctx.fillStyle = bg;
    ctx.fillRect(px - sk, top, photoW + sk * 2, photoH);
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#ffffff';
    podVsSlant(ctx, px + photoW * 0.08, top, photoW * 0.14, photoH, photoW * 0.4);
    ctx.fill();
    podVsSlant(ctx, px + photoW * 0.3, top, photoW * 0.05, photoH, photoW * 0.4);
    ctx.fill();
    ctx.globalAlpha = 1;
    const photo = podPhotoRig === false ? null : podPhotoGet(e.color, e.admin);
    if (photo) ctx.drawImage(photo, px, top, photoW, photoH);
    else podVsDrawSilhouette(ctx, cx, top, photoW, photoH, team.light);
    ctx.restore();
    ctx.strokeStyle = e.me ? '#ffffff' : team.main;
    ctx.lineWidth = 5;
    box();
    ctx.stroke();
    if (e.me) {
        const tw = Math.max(56, photoW * 0.34),
            th = 28;
        ctx.fillStyle = '#ffffff';
        podVsSlant(ctx, px + sk / 2 - 2, top - 4, tw, th, 6);
        ctx.fill();
        ctx.fillStyle = '#05080d';
        podVsFit(ctx, 'YOU', tw - 6, 21, 12, 'italic 900');
        ctx.fillText('YOU', px + sk / 2 + tw / 2 + 1, top + th / 2 - 3);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    podVsSlant(ctx, cx - plateW / 2 - 5, plateY, plateW, plateH, 10);
    ctx.fill();
    ctx.fillStyle = team.main;
    podVsSlant(ctx, cx - plateW / 2 - 5, plateY, 9, plateH, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    podVsFit(ctx, e.name, plateW - 34, 36, 15, 'bold');
    ctx.fillText(podVsClip(ctx, e.name, plateW - 34), cx + 4, plateY + plateH / 2 + 1);
}
function podVsDrawCard(ctx, st, countdown) {
    const W = POD_VS_W,
        H = POD_VS_H,
        n = st.sections.length,
        barH = 64,
        F = H - barH,
        sk = 46;
    const bx = (i, y) => (i <= 0 ? 0 : i >= n ? W : (W * i) / n + sk * (1 - (2 * y) / F)),
        inset = n === 2 ? 84 : 58,
        showMid = !!countdown && n === 2;
    ctx.fillStyle = '#05080d';
    ctx.fillRect(0, 0, W, H);
    st.sections.forEach((sec, i) => {
        const team = POD_VS_TEAM[sec.team] || POD_VS_TEAM.A,
            left = (W * i) / n,
            right = (W * (i + 1)) / n,
            areaL = i === 0 ? 30 : left + inset,
            areaR = i === n - 1 ? W - 30 : right - inset,
            areaW = areaR - areaL,
            midX = (areaL + areaR) / 2;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(bx(i, 0), 0);
        ctx.lineTo(bx(i + 1, 0), 0);
        ctx.lineTo(bx(i + 1, F), F);
        ctx.lineTo(bx(i, F), F);
        ctx.closePath();
        ctx.clip();
        if (sec.team === 'F') podVsDrawBackdrop(ctx);
        else {
            const g = ctx.createLinearGradient(left, 0, right, F);
            g.addColorStop(0, team.mid);
            g.addColorStop(1, team.dark);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, F);
            ctx.globalAlpha = 0.16;
            ctx.fillStyle = team.main;
            for (const [x, w] of [
                [left - 40, 70],
                [left + 60, 16],
                [right - 190, 120],
                [right - 50, 20],
            ]) {
                podVsSlant(ctx, x, 0, w, F, 120);
                ctx.fill();
            }
            ctx.globalAlpha = 0.07;
            ctx.fillStyle = '#ffffff';
            for (let y = 0; y < F; y += 6) ctx.fillRect(0, y, W, 2);
            ctx.globalAlpha = 1;
        }
        const finite = isFinite(sec.cap),
            name = sec.team === 'F' ? 'FREE FOR ALL' : sec.label || (sec.team === 'B' ? 'ORANGE' : 'CYAN');
        const label = name + (finite && sec.cap > 1 ? '  ' + sec.entries.length + '/' + sec.cap : '');
        if (!(countdown && n >= 3 && i === 1) && !(countdown && n === 1)) {
            // 上の札
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            podVsFit(ctx, label, areaW - 30, 28, 14, 'italic 900');
            const tw = ctx.measureText(label).width + 40;
            ctx.fillStyle = team.main;
            podVsSlant(ctx, midX - tw / 2 - 5, 18, tw, 38, 10);
            ctx.fill();
            ctx.fillStyle = '#05080d';
            ctx.fillText(label, midX, 38);
        }
        const yTop = 70,
            yBot = F - 12;
        let entries = sec.entries;
        if (sec.team === 'F' && entries.length > POD_VS_FFA_MAX) entries = entries.slice(0, POD_VS_FFA_MAX);
        if (entries.length === 0) {
            const word = sec.bot ? 'BOT' : 'WAITING';
            podVsDrawSilhouette(ctx, midX, yTop, Math.min(areaW * 0.55, 230), 230, team.main);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#ffffff';
            podVsFit(ctx, word, areaW * 0.94, 72, 26, 'italic 900');
            ctx.fillText(word, midX, yTop + 262);
            if (finite && sec.cap > 1) {
                ctx.fillStyle = team.light;
                podVsFit(ctx, 'あと' + sec.cap + '人', areaW * 0.9, 30, 16, 'bold');
                ctx.fillText('あと' + sec.cap + '人', midX, yTop + 322);
            }
        } else {
            const slots = Math.max(entries.length, finite ? sec.cap : 2),
                gap = 14,
                slotW = (areaW - gap * (slots - 1)) / slots,
                photoH = Math.min(slotW / 0.8, yBot - yTop - 54),
                blockH = photoH + 54,
                top = yTop + (yBot - yTop - blockH) / 2;
            for (let s = 0; s < slots; s++) {
                const e = entries[s] || null;
                podVsDrawSlot(
                    ctx,
                    e,
                    sec.team === 'F' ? (e && e.me ? POD_VS_TEAM.A : POD_VS_TEAM.B) : team,
                    areaL + slotW / 2 + s * (slotW + gap),
                    top,
                    slotW,
                    blockH
                );
            }
        }
        ctx.restore();
    });
    for (let i = 1; i < n; i++) {
        // 境目: 黒い帯に白い芯
        ctx.lineCap = 'butt';
        ctx.strokeStyle = '#05080d';
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(bx(i, 0), 0);
        ctx.lineTo(bx(i, F), F);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (n >= 2)
        for (let i = 1; i < n; i++) {
            // 真ん中の札: 左半分シアン・右半分オレンジ。数える間は数字
            const big = n === 2,
                solo = big && st.sections.every((q) => q.cap === 1),
                w = solo ? 150 : big ? 104 : 84,
                h = solo ? 112 : big ? 84 : 62,
                x = (W * i) / n,
                y = F * 0.5,
                s2 = h * 0.24,
                L = POD_VS_TEAM[st.sections[i - 1].team] || POD_VS_TEAM.A,
                R = POD_VS_TEAM[st.sections[i].team] || POD_VS_TEAM.B;
            ctx.save();
            ctx.shadowColor = '#000000';
            ctx.shadowBlur = 24;
            ctx.fillStyle = '#05080d';
            podVsSlant(ctx, x - w / 2 - s2 / 2 - 8, y - h / 2 - 8, w + 16, h + 16, s2);
            ctx.fill();
            ctx.restore();
            ctx.fillStyle = L.main;
            podVsSlant(ctx, x - w / 2 - s2 / 2, y - h / 2, w / 2, h, s2);
            ctx.fill();
            ctx.fillStyle = R.main;
            podVsSlant(ctx, x - s2 / 2, y - h / 2, w / 2, h, s2);
            ctx.fill();
            const t = showMid ? countdown : 'VS';
            ctx.font = 'italic 900 ' + (showMid ? (solo ? 112 : 84) : solo ? 84 : big ? 58 : 44) + 'px ' + POD_VS_FONT;
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#05080d';
            ctx.lineWidth = big ? 16 : 10;
            ctx.strokeText(t, x - 4, y + 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillText(t, x - 4, y + 4);
        }
    if (countdown && !showMid) {
        ctx.fillStyle = '#05080d';
        podVsSlant(ctx, W / 2 - 160, 8, 310, 58, 14);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'italic 900 28px ' + POD_VS_FONT;
        ctx.fillText('MATCH', W / 2 - 66, 39);
        ctx.font = 'italic 900 54px ' + POD_VS_FONT;
        ctx.fillText(countdown, W / 2 + 76, 40);
    }
    // 下の帯: 形式・ロゴ・様子
    ctx.fillStyle = '#05080d';
    ctx.fillRect(0, F, W, barH);
    const g = ctx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, POD_VS_TEAM.A.main);
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(1, POD_VS_TEAM.B.main);
    ctx.fillStyle = g;
    ctx.fillRect(0, F, W, 4);
    drawBreaklineLogo(ctx, W / 2, F + barH / 2 - 2, 212);
    const full = st.sections.every(
            (q) => q.bot || q.entries.length >= (isFinite(q.cap) ? (q.team === 'F' ? 2 : q.cap) : 1)
        ),
        msg = countdown ? 'まもなく開始' : full ? 'READY' : '対戦相手を待っています';
    ctx.font = 'italic 900 32px ' + POD_VS_FONT;
    ctx.textAlign = 'left';
    ctx.fillStyle = POD_VS_TEAM.A.main;
    ctx.fillText(st.mode || '', 32, F + 35);
    ctx.textAlign = 'right';
    ctx.fillStyle = POD_VS_TEAM.B.main;
    podVsFit(ctx, msg, 330, 28, 16, 'bold');
    ctx.fillText(msg, W - 32, F + 35);
    podVsEdge(ctx);
    ctx.textAlign = 'center';
}

function podVsOccupantIds(p) {
    const ids = (p.remoteOccupantIds || []).slice();
    if (p.occupied) ids.push(localPlayerId);
    ids.sort();
    return ids;
}

function podVsPrimaryId(p) {
    if (p.occupied) return localPlayerId;
    return p.remoteOccupantIds && p.remoteOccupantIds.length ? p.remoteOccupantIds[0] : null;
}

// 新ロビー: 1v1(カジュアル)は、隣り合ったポッド(duelGroup)の人と戦う
function podCasualMate(pod) {
    if (!NEW_LOBBY || !pod || pod.duelGroup === null || pod.duelGroup === undefined) return null;
    return lobbyPods.find((q) => q !== pod && q.duelGroup === pod.duelGroup) || null;
}
function podVsCasualPairs() {
    if (NEW_LOBBY) {
        const m = {};
        for (const p of lobbyPods) {
            if (isTeamPod(p) || p.isBot) continue;
            if (!podVsPrimaryId(p)) continue;
            const q = podCasualMate(p);
            m[p.podId] = q ? podVsPrimaryId(q) : null;
        }
        return m;
    }
    const occ = [];
    for (const p of lobbyPods) {
        if (isTeamPod(p) || p.isBot) continue;
        const id = podVsPrimaryId(p);
        if (id) occ.push({ id, pod: p });
    }
    occ.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const map = {};
    for (let i = 0; i < occ.length; i++) {
        const j = i % 2 === 0 ? i + 1 : i - 1;
        map[occ[i].pod.podId] = j >= 0 && j < occ.length ? occ[j].id : null;
    }
    return map;
}
function podVsEntry(id) {
    if (id === localPlayerId) {
        return {
            id,
            name: String(shownName() || 'Player'),
            color: (player.userData && player.userData.bodyColorHex) || 0xf0f0f0,
            admin: localBadgeOn(),
            me: true,
        };
    }
    const re = remotePlayers[id],
        m = remoteMeta[id];
    return {
        id,
        name: String((m && m.name) || (re && re.name) || 'Player'),
        color: (re && re.mesh && re.mesh.userData && re.mesh.userData.bodyColorHex) || 0xf0f0f0,
        admin: metaBadge(m),
        me: false,
    };
}
function podVsTeamLabel(p) {
    return p.is3v2
        ? p.teamSlot === 'A'
            ? 'TRIO'
            : 'DUO'
        : p.is2v1
          ? p.teamSlot === 'A'
              ? 'DUO'
              : 'SOLO'
          : 'TEAM ' + p.teamSlot;
}

function podVsBuildState(pod, pairs) {
    const mode = podVsModeText(pod);
    if (pod.isBot) {
        const me = podVsPrimaryId(pod);
        if (!me) return null;
        return {
            mode,
            sections: [
                { team: 'A', label: '', cap: 1, entries: [podVsEntry(me)] },
                { team: 'B', label: '', cap: 1, entries: [], bot: true },
            ],
        };
    }
    if (!isTeamPod(pod)) {
        const me = podVsPrimaryId(pod);
        if (!me) return null;
        const opp = pairs[pod.podId] || null;
        const mine = { team: podVsSideOf(pod), label: '', cap: 1, entries: [podVsEntry(me)] },
            foe = { team: mine.team === 'A' ? 'B' : 'A', label: '', cap: 1, entries: opp ? [podVsEntry(opp)] : [] };
        return { mode, sections: mine.team === 'A' ? [mine, foe] : [foe, mine] }; // いつも左がシアン
    }
    const own = podVsOccupantIds(pod);
    if (own.length === 0) return null;
    if (pod.isFfa)
        return {
            mode,
            sections: [
                { team: 'F', label: 'FREE FOR ALL', cap: FFA_MAX_PLAYERS, entries: ffaOrder(own).map(podVsEntry) },
            ],
        }; // 左から乗った順(左端が始める人)
    const sameKind = (a, b) =>
        a.is2v2 === b.is2v2 &&
        a.is2v1 === b.is2v1 &&
        a.is3v2 === b.is3v2 &&
        a.is2v2v2 === b.is2v2v2 &&
        a.is3v3 === b.is3v3 &&
        a.groupId === b.groupId;
    const others = lobbyPods
        .filter((p) => p !== pod && sameKind(p, pod))
        .sort((a, b) => (a.teamSlot < b.teamSlot ? -1 : a.teamSlot > b.teamSlot ? 1 : 0));
    return {
        mode,
        sections: [pod]
            .concat(others)
            .sort((a, b) => ((a.teamSlot || 'A') < (b.teamSlot || 'A') ? -1 : 1))
            .map((p) => ({
                team: p.teamSlot || 'A',
                label: podVsTeamLabel(p),
                cap: p.maxCapacity,
                entries: podVsOccupantIds(p).map(podVsEntry),
            })),
    };
}
function podVsSig(st, countdown) {
    if (!st) return 'logo';
    let s = (countdown || '') + '#';
    for (const sec of st.sections) {
        s += sec.team + ':' + sec.cap + ':' + (sec.bot ? 'b' : '') + '[';
        for (const e of sec.entries)
            s += e.id + ',' + e.name + ',' + e.color + ',' + (e.admin ? 1 : 0) + ',' + (e.me ? 1 : 0) + ';';
        s += ']';
    }
    return s;
}

function podVsRefresh(pod, pairs) {
    const vp = pod && pod.vsPanel;
    if (!vp) return;
    try {
        const st = podVsBuildState(pod, pairs || podVsCasualPairs());
        const cd = pod.vsCountdown || null;
        const sig = podVsSig(st, cd);
        if (sig === vp.sig) return;
        podVsShow(vp, pod, st ? (ctx) => podVsDrawCard(ctx, st, cd) : null);
        vp.sig = sig;
    } catch (e) {
        if (!podVsWarned) {
            podVsWarned = true;
            console.warn('[pod-vs] 頭上パネルの更新に失敗しました', e);
        }
    }
}
function updateAllPodVsPanels() {
    const pairs = podVsCasualPairs();
    for (const pod of lobbyPods) podVsRefresh(pod, pairs);
}

const lobbyColliders = [];

// ロビー: 標準は「格納庫」。?newlobby=0 で開いた時だけ前のロビー。window.BL_NEW_LOBBY = true のビルドだけパターン1(変換データを埋め込んだテスト版)
const NEW_LOBBY = (() => {
    try {
        return new URLSearchParams(location.search).get('newlobby') !== '0';
    } catch (e) {
        return true;
    }
})();
