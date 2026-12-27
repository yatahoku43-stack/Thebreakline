const lobbyPods = [];

const POD_VS_W = 1024,
    POD_VS_H = 512;
const POD_VS_FONT = '"Segoe UI", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", system-ui, sans-serif';
const POD_VS_TEAM = {
    A: { main: '#2a8cff', dark: '#06183a', mid: '#0f4aa6', light: '#c4e1ff' },
    B: { main: '#ff3b4a', dark: '#3a060e', mid: '#a31527', light: '#ffd0d4' },
    C: { main: '#c4cbd6', dark: '#14161a', mid: '#454b56', light: '#f0f3f7' },
    F: { main: '#22e07a', dark: '#03200f', mid: '#0d6a38', light: '#d6ffe7' },
};
const POD_VS_FFA_MAX = 8;
const FFA_MAX_PLAYERS = 6; // duelと揃える
let podVsWarned = false;

function podVsPalette(p) {
    const P = LOBBY_SCREEN_PALETTES;
    return p.variant === '3v2'
        ? P.orange
        : p.variant === '2v1'
          ? P.red
          : p.variant === '3v3'
            ? P.purple
            : p.variant === 'ffa'
              ? P.green
              : p.variant === 'bot'
                ? P.amber
                : p.slotLabel && p.slotLabel.gray
                  ? P.gray
                  : P.blue;
}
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

    const neonMat = new THREE.MeshBasicMaterial({ color: neonHex });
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
    const key = [
        p.variant || '',
        p.isRanked ? 1 : 0,
        (p.slotLabel && p.slotLabel.small) || '',
        p.slotLabel && p.slotLabel.gray ? 1 : 0,
    ].join('|');
    let t = podVsLogoCache.get(key);
    if (!t) {
        const q = { variant: p.variant, isRanked: p.isRanked, slotLabel: p.slotLabel };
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

function podVsDrawBackdrop(ctx, pal) {
    const W = POD_VS_W,
        H = POD_VS_H;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 2;
    for (let i = 0; i < W; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, H);
        ctx.stroke();
    }
    for (let j = 0; j < H; j += 32) {
        ctx.beginPath();
        ctx.moveTo(0, j);
        ctx.lineTo(W, j);
        ctx.stroke();
    }
}
function podVsDrawLogo(ctx, p) {
    const W = POD_VS_W,
        H = POD_VS_H;
    const pal = podVsPalette(p);
    podVsDrawBackdrop(ctx, pal);

    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.fillStyle = pal.accent;
    for (const [x0, w] of [
        [W * 0.06, 70],
        [W * 0.82, 120],
    ]) {
        ctx.beginPath();
        ctx.moveTo(x0 + 120, 0);
        ctx.lineTo(x0 + 120 + w, 0);
        ctx.lineTo(x0 + w, H);
        ctx.lineTo(x0, H);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = pal.border || '#00bfff';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, W - 20, H - 20);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const px = podVsFit(ctx, 'BREAKLINE', W - 220, 168, 60, 'italic 900');
    const g = ctx.createLinearGradient(0, H * 0.28, 0, H * 0.6);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#00d9ff');
    ctx.save();
    ctx.shadowColor = '#00d9ff';
    ctx.shadowBlur = 38;
    ctx.fillStyle = g;
    ctx.fillText('BREAKLINE', W / 2, H * 0.42);
    ctx.restore();

    ctx.fillStyle = '#00d9ff';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 250, H * 0.42 + px * 0.55);
    ctx.lineTo(W / 2 + 270, H * 0.42 + px * 0.55);
    ctx.lineTo(W / 2 + 250, H * 0.42 + px * 0.55 + 10);
    ctx.lineTo(W / 2 - 270, H * 0.42 + px * 0.55 + 10);
    ctx.closePath();
    ctx.fill();

    const sub = podVsModeText(p) + (p.slotLabel && p.slotLabel.small ? '   ' + p.slotLabel.small : '');
    ctx.fillStyle = pal.big;
    podVsFit(ctx, sub, W - 160, 46, 22, 'bold');
    ctx.fillText(sub, W / 2, H * 0.82);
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
    const plateH = 46;
    const photoH = Math.min(slotW / 0.8, blockH - plateH - 8);
    const photoW = photoH * 0.8;
    const px = cx - photoW / 2;
    if (!e) {
        ctx.save();
        ctx.setLineDash([12, 10]);
        ctx.strokeStyle = team.light;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 4;
        ctx.strokeRect(px, top, photoW, photoH);
        ctx.restore();
        podVsDrawSilhouette(ctx, cx, top, photoW, photoH, team.light);
        ctx.fillStyle = team.light;
        ctx.globalAlpha = 0.5;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        podVsFit(ctx, '---', photoW, 28, 14, 'bold');
        ctx.fillText('---', cx, top + photoH + 8 + plateH / 2);
        ctx.globalAlpha = 1;
        return;
    }

    const bg = ctx.createLinearGradient(0, top, 0, top + photoH);
    bg.addColorStop(0, team.mid);
    bg.addColorStop(1, team.dark);
    ctx.fillStyle = bg;
    ctx.fillRect(px, top, photoW, photoH);
    const photo = podPhotoRig === false ? null : podPhotoGet(e.color, e.admin);
    if (photo) ctx.drawImage(photo, px, top, photoW, photoH);
    else podVsDrawSilhouette(ctx, cx, top, photoW, photoH, team.light);
    ctx.strokeStyle = team.main;
    ctx.lineWidth = 5;
    ctx.strokeRect(px, top, photoW, photoH);
    if (e.me) {
        const tw = Math.max(52, photoW * 0.34),
            th = 26;
        ctx.fillStyle = '#ffd23a';
        ctx.fillRect(px, top, tw, th);
        ctx.fillStyle = '#2a1a00';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        podVsFit(ctx, 'YOU', tw - 6, 20, 12, 'bold');
        ctx.fillText('YOU', px + tw / 2, top + th / 2 + 1);
    }

    const plateW = Math.max(photoW, Math.min(slotW, 280));
    const plateY = top + photoH + 8;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
    ctx.fillRect(cx - plateW / 2, plateY, plateW, plateH);
    ctx.fillStyle = team.main;
    ctx.fillRect(cx - plateW / 2, plateY + plateH - 4, plateW, 4);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    podVsFit(ctx, e.name, plateW - 14, 38, 16, 'bold');
    ctx.fillText(podVsClip(ctx, e.name, plateW - 14), cx, plateY + plateH / 2 - 1);
}
function podVsDrawCard(ctx, st, countdown) {
    const W = POD_VS_W,
        H = POD_VS_H;
    const n = st.sections.length;
    const sk = 46;
    const bx = (i, y) => (i <= 0 ? 0 : i >= n ? W : (W * i) / n + sk * (1 - (2 * y) / H));
    ctx.fillStyle = '#05070b';
    ctx.fillRect(0, 0, W, H);
    const inset = n === 2 ? 76 : 62;
    const showMid = !!countdown && n === 2;

    st.sections.forEach((sec, i) => {
        const team = POD_VS_TEAM[sec.team] || POD_VS_TEAM.A;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(bx(i, 0), 0);
        ctx.lineTo(bx(i + 1, 0), 0);
        ctx.lineTo(bx(i + 1, H), H);
        ctx.lineTo(bx(i, H), H);
        ctx.closePath();
        ctx.clip();
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, team.mid);
        g.addColorStop(1, team.dark);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        ctx.globalAlpha = 0.07;
        ctx.fillStyle = '#ffffff';
        for (let x = -H; x < W; x += 56) {
            ctx.beginPath();
            ctx.moveTo(x + H, 0);
            ctx.lineTo(x + H + 18, 0);
            ctx.lineTo(x + 18, H);
            ctx.lineTo(x, H);
            ctx.closePath();
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        const left = (W * i) / n,
            right = (W * (i + 1)) / n;
        const areaL = i === 0 ? 26 : left + inset;
        const areaR = i === n - 1 ? W - 26 : right - inset;
        const areaW = areaR - areaL;
        const midX = (areaL + areaR) / 2;

        if (sec.team !== 'F') {
            ctx.globalAlpha = 0.07;
            ctx.fillStyle = '#ffffff';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = 'italic 900 380px ' + POD_VS_FONT;
            ctx.fillText(sec.team, midX, H * 0.55);
            ctx.globalAlpha = 1;
        }

        const finite = isFinite(sec.cap);
        let label = sec.label || '';
        if (label && finite && sec.cap > 1) label += '   ' + sec.entries.length + '/' + sec.cap;
        const hideLabel = !!countdown && n >= 3 && i === 1;
        if (label && !hideLabel) {
            ctx.fillStyle = team.light;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            podVsFit(ctx, label, areaW, 28, 16, 'bold');
            ctx.fillText(label, midX, 34);
        }

        const yTop = 64,
            yBot = H - 22;
        let entries = sec.entries;
        let extra = 0;
        if (sec.team === 'F' && entries.length > POD_VS_FFA_MAX) {
            extra = entries.length - POD_VS_FFA_MAX;
            entries = entries.slice(0, POD_VS_FFA_MAX);
        }
        if (entries.length === 0) {
            const word = sec.bot ? 'BOT' : 'WAITING';
            podVsDrawSilhouette(ctx, midX, yTop + 6, Math.min(areaW * 0.55, 230), 220, team.light);
            ctx.fillStyle = team.light;
            ctx.globalAlpha = 0.92;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            podVsFit(ctx, word, areaW * 0.94, 76, 28, 'italic 900');
            ctx.fillText(word, midX, yTop + 270);
            if (finite && sec.cap > 1) {
                ctx.globalAlpha = 0.7;
                podVsFit(ctx, 'あと' + sec.cap + '人', areaW * 0.9, 30, 16, 'bold');
                ctx.fillText('あと' + sec.cap + '人', midX, yTop + 330);
            }
            ctx.globalAlpha = 1;
        } else {
            const slots = Math.max(entries.length, finite ? sec.cap : 2);
            const gap = 12;
            const slotW = (areaW - gap * (slots - 1)) / slots;
            const zoneH = yBot - yTop;
            const maxPhotoH = zoneH - 46 - 8;
            const photoH = Math.min(slotW / 0.8, maxPhotoH);
            const blockH = photoH + 8 + 46;
            const top = yTop + (zoneH - blockH) / 2;
            for (let s = 0; s < slots; s++) {
                const cx = areaL + slotW / 2 + s * (slotW + gap);
                podVsDrawSlot(ctx, entries[s] || null, team, cx, top, slotW, blockH);
            }
            if (extra > 0) {
                ctx.fillStyle = team.light;
                ctx.textAlign = 'right';
                ctx.textBaseline = 'middle';
                ctx.font = 'bold 28px ' + POD_VS_FONT;
                ctx.fillText('+' + extra, areaR, 34);
            }
        }
        ctx.restore();
    });

    for (let i = 1; i < n; i++) {
        ctx.save();
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 18;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(bx(i, 0), 0);
        ctx.lineTo(bx(i, H), H);
        ctx.stroke();
        ctx.restore();
        if (showMid) continue;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'italic 900 ' + (n === 2 ? 120 : 70) + 'px ' + POD_VS_FONT;
        ctx.lineJoin = 'round';
        ctx.shadowColor = '#ff9a00';
        ctx.shadowBlur = 30;
        ctx.strokeStyle = '#3a0a00';
        ctx.lineWidth = n === 2 ? 14 : 9;
        ctx.strokeText('VS', (W * i) / n, H * 0.47);
        ctx.fillStyle = '#ffe27a';
        ctx.fillText('VS', (W * i) / n, H * 0.47);
        ctx.restore();
    }

    if (countdown) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (showMid) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
            ctx.beginPath();
            ctx.arc(W / 2, H / 2, 82, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ffd23a';
            ctx.lineWidth = 8;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'italic 900 118px ' + POD_VS_FONT;
            ctx.fillText(countdown, W / 2, H / 2 + 6);
        } else {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
            ctx.fillRect(W / 2 - 150, 4, 300, 62);
            ctx.strokeStyle = '#ffd23a';
            ctx.lineWidth = 4;
            ctx.strokeRect(W / 2 - 150, 4, 300, 62);
            ctx.fillStyle = '#ffd23a';
            ctx.font = 'bold 26px ' + POD_VS_FONT;
            ctx.fillText('MATCH', W / 2 - 78, 36);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'italic 900 56px ' + POD_VS_FONT;
            ctx.fillText(countdown, W / 2 + 70, 38);
        }
        ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, W - 6, H - 6);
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
            name: String(localPlayerName || 'Player'),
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
    if (pod.isBot) {
        const me = podVsPrimaryId(pod);
        if (!me) return null;
        return {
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
        return {
            sections: [
                { team: 'A', label: '', cap: 1, entries: [podVsEntry(me)] },
                { team: 'B', label: '', cap: 1, entries: opp ? [podVsEntry(opp)] : [] },
            ],
        };
    }
    const own = podVsOccupantIds(pod);
    if (own.length === 0) return null;
    if (pod.isFfa)
        return {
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
        sections: [pod].concat(others).map((p) => ({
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
