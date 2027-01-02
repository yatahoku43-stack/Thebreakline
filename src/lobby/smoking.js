var cigShopOpen = false;
var cigBanActive = false;
const CIG_ZONE = { x0: -15.5, x1: -11.9, z0: 14.4, z1: 19.0 };
const CIG_SHELF = { x: -12.27, z0: 14.66, z1: 18.96, h: 2.2, dep: 0.22 };
const CIG_BURN_SEC = 12;
const CIG_IDLE_BURN_SEC = 180; // 吸わずに放っておいた時に燃え尽きるまでの秒数
const CIG_TAKE_SEC = 1.0,
    CIG_LIGHT_SEC = 1.8;
// 吸いすぎるとむせる: 吸っている時間が肺にたまって、離している間にだんだん抜ける
const CIG_LUNG_MAX = 5.0,
    CIG_LUNG_WARN = 3.6,
    CIG_LUNG_RECOVER = 0.5,
    CIG_COUGH_SEC = 2.0;
const CIG_BAN_MS = 60000,
    CIG_BAN_KEY = 'cigBanUntil_v1';
const CIG_HOLE_R = 1.05;
const CIG_LEN = 0.084,
    CIG_SCALE = 1.6,
    CIG_FILTER = 0.027,
    CIG_PAPER = 0.057;
const CIG_BRANDS = [
    {
        id: 'moy',
        name: 'メビウス・オプション・イエロー',
        count: 20,
        mark: 'mevius',
        sub: 'YELLOW',
        base: '#eef0ea',
        band: '#f1d52c',
        ink: '#22313f',
        ink2: '#8e9aa4',
        bandInk: '#22313f',
    },
    {
        id: 'mop',
        name: 'メビウス・オプション・パープル',
        count: 20,
        mark: 'mevius',
        sub: 'PURPLE',
        base: '#eef0ea',
        band: '#8a55c4',
        ink: '#22313f',
        ink2: '#8e9aa4',
        bandInk: '#ffffff',
    },
    {
        id: 'wk',
        name: 'わかば',
        count: 10,
        mark: 'wakaba',
        sub: 'WAKABA',
        base: '#1f6b3a',
        band: '#e9dcae',
        ink: '#f6edcf',
        ink2: '#bfe0c4',
        bandInk: '#1c4a2a',
    },
    {
        id: 'cm',
        name: 'キャメル',
        count: 20,
        mark: 'camel',
        sub: 'FILTERS',
        base: '#dcb85e',
        band: '#7c4a22',
        ink: '#5b3513',
        ink2: '#8a6428',
        bandInk: '#f7e9c4',
    },
];

function cigDrawPack(ctx, b, x, y, w, h) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = b.base;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = b.band;
    ctx.fillRect(0, h * 0.56, w, h * 0.3);
    ctx.fillStyle = '#f4f4f0';
    ctx.fillRect(0, h * 0.86, w, h * 0.14);
    ctx.fillStyle = 'rgba(30,30,30,0.55)';
    for (let k = 0; k < 3; k++)
        ctx.fillRect(w * 0.08, h * (0.885 + k * 0.035), w * (0.84 - k * 0.1), Math.max(1, h * 0.012));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (b.mark === 'mevius') {
        ctx.fillStyle = b.ink;
        ctx.font = 'bold ' + Math.round(w * 0.2) + 'px sans-serif';
        ctx.fillText('MEVIUS', w / 2, h * 0.2);
        ctx.fillStyle = b.ink2;
        ctx.fillRect(w * 0.18, h * 0.3, w * 0.64, Math.max(1, h * 0.01));
        ctx.font = 'bold ' + Math.round(w * 0.15) + 'px sans-serif';
        ctx.fillText('OPTION', w / 2, h * 0.42);
    } else if (b.mark === 'wakaba') {
        ctx.fillStyle = '#7fcf8a';
        for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(w / 2 + s * w * 0.1, h * 0.13, w * 0.1, h * 0.04, s * -0.6, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = b.ink;
        ctx.font = 'bold ' + Math.round(w * 0.27) + 'px sans-serif';
        ctx.fillText('わかば', w / 2, h * 0.34);
        ctx.fillStyle = b.ink2;
        ctx.font = 'bold ' + Math.round(w * 0.1) + 'px sans-serif';
        ctx.fillText('10', w / 2, h * 0.49);
    } else {
        ctx.fillStyle = b.ink;
        ctx.font = 'bold ' + Math.round(w * 0.21) + 'px sans-serif';
        ctx.fillText('CAMEL', w / 2, h * 0.17);
        ctx.fillStyle = '#4a2a10';
        ctx.strokeStyle = '#4a2a10';
        ctx.lineWidth = Math.max(1, w * 0.03);
        ctx.beginPath();
        ctx.ellipse(w * 0.48, h * 0.42, w * 0.2, h * 0.04, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(w * 0.44, h * 0.37, w * 0.07, h * 0.04, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w * 0.64, h * 0.42);
        ctx.lineTo(w * 0.7, h * 0.34);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(w * 0.73, h * 0.335, w * 0.05, h * 0.02, -0.3, 0, Math.PI * 2);
        ctx.fill();
        for (const lx of [0.34, 0.41, 0.56, 0.62]) {
            ctx.beginPath();
            ctx.moveTo(w * lx, h * 0.44);
            ctx.lineTo(w * lx, h * 0.53);
            ctx.stroke();
        }
    }
    ctx.fillStyle = b.bandInk;
    ctx.font = 'bold ' + Math.round(w * 0.15) + 'px sans-serif';
    ctx.fillText(b.sub, w / 2, h * 0.71);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = Math.max(1, w * 0.025);
    ctx.strokeRect(0, 0, w, h);
    ctx.restore();
}

function cigDrawShelf(ctx, w, h) {
    ctx.fillStyle = '#23272e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, w, 140);
    ctx.fillStyle = '#e8c04a';
    ctx.fillRect(0, 140, w, 6);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('たばこ', 50, 72);
    ctx.fillStyle = '#e8c04a';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('TOBACCO', 330, 84);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#f0e2b0';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('20歳未満の方の喫煙は法律で禁止されています', w - 50, 72);
    const PAD = 30,
        SEC = 3,
        COLS = 4,
        ROWS = 6,
        top = 168,
        bottom = 22;
    const secW = (w - PAD * (SEC + 1)) / SEC,
        rowH = (h - top - bottom) / ROWS,
        cellW = (secW - 18) / COLS;
    for (let s = 0; s < SEC; s++) {
        const sx = PAD + s * (secW + PAD);
        ctx.fillStyle = '#2f343c';
        ctx.fillRect(sx, top - 8, secW, h - top - bottom + 8);
        for (let r = 0; r < ROWS; r++) {
            const ry = top + r * rowH;
            ctx.fillStyle = '#5a616b';
            ctx.fillRect(sx, ry + rowH - 7, secW, 7);
            for (let c = 0; c < COLS; c++) {
                const cx = sx + 9 + c * cellW,
                    b = CIG_BRANDS[(c + s) % CIG_BRANDS.length];
                const pw = 46,
                    ph = 78,
                    gap = 6,
                    total = pw * 3 + gap * 2,
                    px0 = cx + (cellW - total) / 2,
                    by = ry + rowH - 7 - 34 - ph;
                for (let k = 0; k < 3; k++) cigDrawPack(ctx, b, px0 + k * (pw + gap), by - 16, pw, ph);
                for (let k = 0; k < 3; k++) cigDrawPack(ctx, b, px0 + k * (pw + gap), by, pw, ph);
                ctx.fillStyle = '#f4f4f0';
                ctx.fillRect(cx + cellW * 0.22, ry + rowH - 7 - 28, cellW * 0.56, 22);
                ctx.fillStyle = '#1b1f26';
                ctx.font = 'bold 19px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(String((ROWS - r) * 100 + s * COLS + c + 1), cx + cellW / 2, ry + rowH - 7 - 17);
            }
        }
    }
}

function cigBuildShelf(bx, col, M, plane) {
    const S = CIG_SHELF,
        W = S.z1 - S.z0,
        cz = (S.z0 + S.z1) / 2;
    const backX = S.x + S.dep / 2,
        frontX = S.x - S.dep / 2;
    col(S.x, cz, S.dep, W, S.h);
    const dark = M(0x23272e, 0.6, 0.3),
        mid = M(0x2f343c, 0.6, 0.3),
        boardM = M(0x5a616b, 0.5, 0.5),
        top = M(0x14171c, 0.5, 0.3);
    const BANNER = 0.3,
        PAD = 0.04,
        SEC = 3,
        COLS = 4,
        ROWS = 6,
        BOT = 0.04,
        BT = 0.02;
    const areaH = S.h - BANNER - BOT,
        rowH = areaH / ROWS;
    const secW = (W - PAD * (SEC + 1)) / SEC,
        cellW = secW / COLS,
        z0 = S.z0 + PAD;

    bx(0.03, S.h, W, dark, backX - 0.015, S.h / 2, cz);
    bx(S.dep + 0.04, BANNER, W, top, S.x - 0.02, S.h - BANNER / 2, cz);
    plane(
        lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                ctx.fillStyle = '#14171c';
                ctx.fillRect(0, 0, w, h);
                ctx.fillStyle = '#e8c04a';
                ctx.fillRect(0, h - 8, w, 8);
                ctx.textBaseline = 'middle';
                ctx.textAlign = 'left';
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 84px sans-serif';
                ctx.fillText('たばこ', 40, h / 2 - 4);
                ctx.fillStyle = '#e8c04a';
                ctx.font = 'bold 40px sans-serif';
                ctx.fillText('TOBACCO', 330, h / 2 + 8);
                ctx.textAlign = 'right';
                ctx.fillStyle = '#f0e2b0';
                ctx.font = 'bold 34px sans-serif';
                ctx.fillText('20歳未満の方の喫煙は法律で禁止されています', w - 40, h / 2 - 4);
            },
            2150,
            150
        ),
        W,
        BANNER - 0.012,
        frontX - 0.0415,
        S.h - BANNER / 2,
        cz,
        -Math.PI / 2
    );

    for (let k = 0; k <= SEC; k++) bx(S.dep, areaH, PAD, mid, S.x, BOT + areaH / 2, S.z0 + k * (secW + PAD) + PAD / 2);
    bx(S.dep, BOT, W, dark, S.x, BOT / 2, cz);

    const pw = 0.09,
        ph = 0.144,
        pd = 0.03,
        gapZ = 0.012;
    const bd = S.dep - 0.03,
        bcx = backX - 0.03 - bd / 2;
    const xF = frontX + 0.03 + pd / 2,
        xB = xF + 0.04,
        RISE = 0.03;
    const list = CIG_BRANDS.map(() => []),
        tags = [];
    for (let s2 = 0; s2 < SEC; s2++) {
        const sz0 = z0 + s2 * (secW + PAD),
            scz = sz0 + secW / 2;
        for (let r = 0; r < ROWS; r++) {
            const by = BOT + r * rowH,
                boardTop = by + BT;
            bx(bd, BT, secW, boardM, bcx, by + BT / 2, scz);
            bx(0.012, 0.06, secW, mid, frontX + 0.006, by + BT - 0.02, scz);
            bx(bd - 0.1, RISE, secW, boardM, backX - 0.03 - (bd - 0.1) / 2, boardTop + RISE / 2, scz);
            for (let c = 0; c < COLS; c++) {
                const zc = sz0 + c * cellW + cellW / 2,
                    bi = (c + s2) % CIG_BRANDS.length;
                for (let k = -1; k <= 1; k++) {
                    const zz = zc + k * (pw + gapZ);
                    list[bi].push([xB, boardTop + RISE + ph / 2, zz]);
                    list[bi].push([xF, boardTop + ph / 2, zz]);
                }
                tags.push({ z: zc, y: by + BT - 0.02, n: (r + 1) * 100 + s2 * COLS + c + 1 });
            }
        }
    }
    const mkMat = (b) => {
        const sideC = new THREE.Color(b.base).multiplyScalar(0.8),
            sd = new THREE.MeshBasicMaterial({ color: sideC });
        return [sd, new THREE.MeshBasicMaterial({ map: cigPackTexture(b) }), sd, sd, sd, sd];
    };
    const mtx = new THREE.Matrix4();
    CIG_BRANDS.forEach((b, i) => {
        const im = new THREE.InstancedMesh(new THREE.BoxGeometry(pd, ph, pw), mkMat(b), list[i].length);
        list[i].forEach((p, j) => {
            mtx.makeTranslation(p[0], p[1], p[2]);
            im.setMatrixAt(j, mtx);
        });
        im.instanceMatrix.needsUpdate = true;
        lobbyGroup.add(cigFinishMesh(im));
    });

    const AC = 12,
        AR = Math.ceil(tags.length / AC),
        CW = 128,
        CH = 64;
    const atlas = lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = '#f4f4f0';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#1b1f26';
            ctx.font = 'bold 44px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            tags.forEach((t, i) => {
                ctx.fillText(String(t.n), (i % AC) * CW + CW / 2, Math.floor(i / AC) * CH + CH / 2 + 2);
            });
            ctx.strokeStyle = 'rgba(0,0,0,0.25)';
            ctx.lineWidth = 2;
            tags.forEach((t, i) => {
                ctx.strokeRect((i % AC) * CW + 1, Math.floor(i / AC) * CH + 1, CW - 2, CH - 2);
            });
        },
        AC * CW,
        AR * CH
    );
    const pos = [],
        uv = [],
        idx = [],
        tw = cellW * 0.62,
        th = 0.038,
        tx = frontX - 0.0005;
    tags.forEach((t, i) => {
        const u0 = (i % AC) / AC,
            u1 = u0 + 1 / AC,
            v1 = 1 - Math.floor(i / AC) / AR,
            v0 = v1 - 1 / AR,
            o = i * 4;
        pos.push(
            tx,
            t.y - th / 2,
            t.z - tw / 2,
            tx,
            t.y - th / 2,
            t.z + tw / 2,
            tx,
            t.y + th / 2,
            t.z + tw / 2,
            tx,
            t.y + th / 2,
            t.z - tw / 2
        );
        uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    tg.setIndex(idx);
    tg.computeBoundingSphere();
    lobbyGroup.add(
        cigFinishMesh(new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: atlas, side: THREE.DoubleSide })))
    );
}

const cigSt = {
    brand: null,
    left: 0,
    packMesh: null,
    packEmpty: false,
    phase: 'none',
    t: 0,
    lit: false,
    burn: 0,
    puffT: 0,
    flicked: false,
    ignited: false,
    mouthK: 0,
    glow: 0.3,
    cigMesh: null,
    lighter: null,
    butts: [],
    smoke: [],
    smokeNext: 0,
    wispT: 0,
    nextExhale: 1.4,
    exhaleLeft: 0,
    exAcc: 0,
    lung: 0,
    lungWarned: false,
    coughT: 0,
    offer: false,
    offerT: 0,
    acceptT: 0,
    borrow: false,
    lendCd: 0,
    modeJ: '',
    modeK: '',
    promptJ: null,
    promptK: null,
    modeE: '',
    modeH: '',
    modeU: '',
    promptE: null,
    promptH: null,
    promptU: null,
    toast: null,
    toastT: 0,
    ui: null,
    shopOv: null,
    fadeEl: null,
    banEl: null,
    banTimeEl: null,
};
const cigPen = { active: false, phase: '', t: 0, holeMesh: null };
const cigHole = { open: false, x: 0, z: 0, r: 0 };
let cigBanUntil = 0,
    cigBanTimer = null;
const cigEase = (t) => t * t * (3 - 2 * t),
    cigClamp = (v, a, b) => Math.max(a, Math.min(b, v));

const CIG_ASH = [
    { x: -17.5, z: 12.4, y: 0.99 },
    { x: -22.0, z: 12.4, y: 0.99 },
    { x: -22.0, z: 9.7, y: 0.99 },
    { x: -19.7, z: 10.95, y: 1.103 },
];
const CIG_ASH_RANGE = 1.3;
function cigNearAsh() {
    const p = player.position;
    let best = null,
        bd = CIG_ASH_RANGE;
    for (const a of CIG_ASH) {
        if (Math.abs(p.y - (a.y > 5 ? ELV.y[2] : 0)) > 1) continue;
        const d = Math.hypot(a.x - p.x, a.z - p.z);
        if (d < bd) {
            bd = d;
            best = a;
        }
    }
    return best;
}

function cigInSmokeRoom() {
    const p = player.position;
    return (
        cigOnRoof(p) ||
        (p.y < 3 && p.x < SMOKE_ROOM.x1 && p.x > SMOKE_ROOM.x0 && p.z >= BREAK.zMax && p.z < SMOKE_ROOM.z1)
    );
}

function cigInShopZone() {
    const p = player.position;
    return p.y < 0.6 && p.x > CIG_ZONE.x0 && p.x < CIG_ZONE.x1 && p.z > CIG_ZONE.z0 && p.z < CIG_ZONE.z1;
}

function cigSfx(kind) {
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime;
        const tone = (type, f0, f1, t0, dur, vol) => {
            const o = ctx.createOscillator(),
                g = ctx.createGain();
            o.type = type;
            o.frequency.setValueAtTime(f0, now + t0);
            o.frequency.exponentialRampToValueAtTime(f1, now + t0 + dur);
            g.gain.setValueAtTime(0.0001, now + t0);
            g.gain.exponentialRampToValueAtTime(vol, now + t0 + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
            o.connect(g);
            g.connect(gunAudio.destination);
            o.start(now + t0);
            o.stop(now + t0 + dur + 0.02);
        };
        const noise = (t0, dur, vol, f0, f1) => {
            const len = Math.max(1, Math.floor(ctx.sampleRate * dur)),
                buf = ctx.createBuffer(1, len, ctx.sampleRate),
                d = buf.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
            const src = ctx.createBufferSource(),
                bp = ctx.createBiquadFilter(),
                g = ctx.createGain();
            src.buffer = buf;
            bp.type = 'bandpass';
            bp.Q.value = 0.9;
            bp.frequency.setValueAtTime(f0, now + t0);
            bp.frequency.exponentialRampToValueAtTime(f1, now + t0 + dur);
            g.gain.setValueAtTime(0.0001, now + t0);
            g.gain.exponentialRampToValueAtTime(vol, now + t0 + Math.min(0.04, dur / 3));
            g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
            src.connect(bp);
            bp.connect(g);
            g.connect(gunAudio.destination);
            src.start(now + t0);
            src.stop(now + t0 + dur + 0.02);
        };
        if (kind === 'pack') {
            noise(0, 0.18, 0.12, 2400, 1200);
            tone('square', 1500, 900, 0.02, 0.03, 0.04);
        } else if (kind === 'flick') {
            tone('square', 3200, 2200, 0, 0.025, 0.1);
            tone('square', 2600, 1800, 0.04, 0.02, 0.07);
            noise(0.05, 0.22, 0.1, 5200, 2400);
        } else if (kind === 'inhale') {
            noise(0, 0.9, 0.1, 700, 2600);
        } else if (kind === 'exhale') {
            noise(0, 0.9, 0.08, 2200, 800);
        } else if (kind === 'rumble') {
            tone('sawtooth', 70, 38, 0, 0.8, 0.28);
            noise(0, 0.8, 0.22, 300, 90);
            tone('square', 120, 60, 0.15, 0.4, 0.1);
        } else if (kind === 'whoosh') {
            noise(0, 2.2, 0.25, 1800, 160);
            tone('sine', 520, 70, 0, 2.0, 0.12);
        } else if (kind === 'out') {
            noise(0, 0.25, 0.1, 3000, 1500);
        } else if (kind === 'cough') {
            for (let i = 0; i < 4; i++) {
                noise(i * 0.2, 0.13, 0.26, 1400 - i * 150, 420);
                tone('sawtooth', 210 - i * 18, 105, i * 0.2, 0.11, 0.1);
            }
        }
    } catch (e) {}
}

let _cigGlowTex = null,
    _cigSmokeTex = null;
function cigGlowTex() {
    return (
        _cigGlowTex ||
        (_cigGlowTex = lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                fillAdditiveCanvasBlack(ctx, w, h);
                const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
                g.addColorStop(0, 'rgba(255,255,255,1)');
                g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
                g.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);
            },
            64,
            64
        ))
    );
}

function cigSmokeTex() {
    return (
        _cigSmokeTex ||
        (_cigSmokeTex = lobbyCreateTextureFromCanvas(
            (ctx, w, h) => {
                fillAdditiveCanvasBlack(ctx, w, h);
                const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
                g.addColorStop(0, 'rgba(255,255,255,0.75)');
                g.addColorStop(0.55, 'rgba(255,255,255,0.35)');
                g.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = g;
                ctx.fillRect(0, 0, w, h);
            },
            64,
            64
        ))
    );
}

function cigFinishMesh(g) {
    g.userData.noCull = true;
    g.traverse((o) => {
        if (o.isMesh || o.isSprite) {
            o.userData.noMerge = true;
            o.raycast = () => {};
            o.frustumCulled = false;
        }
    });
    return g;
}
const _cigPackTex = {};
function cigPackTexture(b) {
    if (_cigPackTex[b.id]) return _cigPackTex[b.id];
    const t = lobbyCreateTextureFromCanvas((ctx, w, h) => cigDrawPack(ctx, b, 0, 0, w, h), 220, 352);
    t.anisotropy = 4;
    _cigPackTex[b.id] = t;
    return t;
}

function cigBuildPackMesh(b) {
    const g = new THREE.Group();
    const mt = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const side = mt(0xe8e8e2, 0.6, 0.05),
        plain = mt(new THREE.Color(b.base).getHex(), 0.6, 0.05);
    const front = new THREE.MeshStandardMaterial({ map: cigPackTexture(b), roughness: 0.55, metalness: 0.05 });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.088, 0.022), [side, side, side, side, front, plain]));
    const foil = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.003, 0.018), mt(0xc9ccd2, 0.35, 0.9));
    foil.position.y = 0.0445;
    g.add(foil);
    const fm = mt(0xe2b472, 0.7, 0);

    const rows =
        b.count > 10
            ? [
                  [-0.0068, 7, 0],
                  [0, 6, 0.5],
                  [0.0068, 7, 0],
              ]
            : [
                  [-0.0034, 5, 0],
                  [0.0034, 5, 0],
              ];
    const fg = new THREE.CylinderGeometry(0.0033, 0.0033, 0.014, 8);
    g.userData.slots = [];
    for (const [zz, n, off] of rows)
        for (let i = 0; i < n; i++) {
            const f = new THREE.Mesh(fg, fm);
            f.position.set((i - (n - 1) / 2) * 0.0068, 0.051, zz);
            g.add(f);
            g.userData.slots.push(f);
        }
    g.scale.setScalar(1.5);
    return cigFinishMesh(g);
}

function cigPackShow(mesh, left) {
    if (!mesh || !mesh.userData.slots) return;
    mesh.userData.slots.forEach((f, i) => {
        f.visible = i < left;
    });
}

function cigBuildCigMesh() {
    const g = new THREE.Group(),
        u = g.userData;
    const unit = (r, c, rough) =>
        new THREE.Mesh(
            new THREE.CylinderGeometry(r, r, 1, 10),
            new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 })
        );
    u.filter = unit(0.0043, 0xdba660, 0.8);
    u.filter.scale.y = CIG_FILTER;
    u.filter.position.y = CIG_FILTER / 2;
    g.add(u.filter);
    u.paper = unit(0.0042, 0xf6f3ea, 0.9);
    g.add(u.paper);
    u.ash = unit(0.0041, 0x8f8d88, 1);
    u.ash.visible = false;
    g.add(u.ash);
    u.ember = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0038, 0.0038, 0.0025, 10),
        new THREE.MeshBasicMaterial({ color: 0xff5a14 })
    );
    u.ember.visible = false;
    g.add(u.ember);
    u.glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: cigGlowTex(),
            color: 0xff7a22,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
            fog: false,
        })
    );
    u.glow.visible = false;
    g.add(u.glow);
    g.scale.setScalar(CIG_SCALE);
    cigUpdateCigParts(g, 0, false, 0);
    return cigFinishMesh(g);
}

function cigUpdateCigParts(g, burn, lit, glow) {
    const u = g.userData,
        paperLen = Math.max(0.0005, CIG_PAPER * (1 - burn)),
        ashLen = 0.004 + 0.006 * burn;
    u.paper.scale.y = paperLen;
    u.paper.position.y = CIG_FILTER + paperLen / 2;
    u.ash.visible = lit;
    u.ash.scale.y = ashLen;
    u.ash.position.y = CIG_FILTER + paperLen + ashLen / 2;
    const tipY = CIG_FILTER + paperLen + (lit ? ashLen : 0);
    u.ember.visible = lit;
    u.ember.position.y = tipY + 0.0013;
    u.glow.visible = lit;
    u.glow.position.y = tipY + 0.002;
    u.glow.scale.setScalar(0.022 + 0.03 * glow);
    u.glow.material.opacity = 0.5 + 0.5 * glow;
    return tipY;
}

function cigBuildLighter() {
    const g = new THREE.Group();
    const mt = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.058, 0.011), mt(0xc8222a, 0.35, 0.3));
    body.position.y = -0.037;
    g.add(body);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.014, 0.011), mt(0xc9ccd2, 0.3, 0.9));
    cap.position.y = -0.007;
    g.add(cap);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 10), mt(0x8a8f96, 0.4, 0.8));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(-0.004, -0.0, 0);
    g.add(wheel);
    const flame = new THREE.Group();
    const outer = new THREE.Mesh(
        new THREE.ConeGeometry(0.0055, 0.026, 10),
        new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: 0.92 })
    );
    outer.position.y = 0.013;
    flame.add(outer);
    const inner = new THREE.Mesh(
        new THREE.ConeGeometry(0.0028, 0.014, 8),
        new THREE.MeshBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: 0.85 })
    );
    inner.position.y = 0.007;
    flame.add(inner);
    const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: cigGlowTex(),
            color: 0xffa040,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0.8,
            toneMapped: false,
            fog: false,
        })
    );
    glow.position.y = 0.012;
    glow.scale.setScalar(0.07);
    flame.add(glow);
    flame.visible = false;
    g.add(flame);
    g.userData.flame = flame;
    g.scale.setScalar(1.8);
    return cigFinishMesh(g);
}

function cigEnsureUi() {
    const S = cigSt;
    if (S.ui) return S.ui;

    const ov = document.createElement('div');
    ov.id = 'cig-shop';
    ov.innerHTML =
        '<div id="cig-shop-panel"><h3><span>たばこ売り場</span><button type="button" aria-label="閉じる">×</button></h3><p>買うたばこを選んでください(無料です)。持っている箱は棚へ戻ります。</p><div id="cig-shop-grid"></div></div>';
    const grid = ov.querySelector('#cig-shop-grid');
    for (const b of CIG_BRANDS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cig-item';
        const cv = document.createElement('canvas');
        cv.width = 88;
        cv.height = 140;
        cigDrawPack(cv.getContext('2d'), b, 0, 0, 88, 140);
        const sp = document.createElement('span');
        sp.innerHTML = b.name + '<small>' + b.count + '本入り</small>';
        btn.appendChild(cv);
        btn.appendChild(sp);
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            cigBuy(b);
        });
        grid.appendChild(btn);
    }
    ov.addEventListener('click', (e) => {
        if (e.target === ov) cigShopClose();
    });
    ov.querySelector('h3 button').addEventListener('click', cigShopClose);
    ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
        ov.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
    );
    document.body.appendChild(ov);
    window.addEventListener('keydown', (e) => {
        if (cigShopOpen && e.code === 'Escape') cigShopClose();
    });

    const fade = document.createElement('div');
    fade.id = 'cig-fade';
    document.body.appendChild(fade);
    const ban = document.createElement('div');
    ban.id = 'cig-ban';
    ban.innerHTML =
        '<div><div class="cb-title">BAN</div><div class="cb-reason">喫煙所と屋上以外で喫煙したため、1分間BANされました</div><div class="cb-time">1:00</div><div class="cb-hint">たばこは喫煙所(休憩所の北の扉の奥)か、屋上で吸おう</div></div>';
    ['mousedown', 'touchstart', 'pointerdown', 'click', 'contextmenu'].forEach((t) =>
        ban.addEventListener(
            t,
            (e) => {
                e.stopPropagation();
            },
            { passive: true }
        )
    );
    document.body.appendChild(ban);
    S.shopOv = ov;
    S.fadeEl = fade;
    S.banEl = ban;
    S.banTimeEl = ban.querySelector('.cb-time');
    S.ui = { ov };
    return S.ui;
}

function cigToast(msg) {
    const S = cigSt;
    if (!S.toast) {
        cigEnsureUi();
        const t = document.createElement('div');
        t.id = 'cig-toast';
        document.body.appendChild(t);
        S.toast = t;
    }
    S.toast.textContent = msg;
    S.toast.style.opacity = '1';
    S.toastT = 2.8;
}

function cigSetPrompt(which, mode, html) {
    const S = cigSt,
        key = 'prompt' + which;
    S['mode' + which] = mode;
    if (which !== 'E') return; // 吸う・消す・渡す・火をもらうは、手元の1つのボタンにまとめてある(cigActs)
    let el = S[key];
    if (!el) {
        if (!mode) return;
        cigEnsureUi();
        el = document.createElement('div');
        el.id = 'cig-prompt-' + which.toLowerCase();
        const fire = (e) => {
            e.preventDefault();
            e.stopPropagation();
            cigShopEKey();
        };
        el.addEventListener('click', fire);
        el.addEventListener('touchend', fire, { passive: false });
        ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
            el.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
        );
        document.body.appendChild(el);
        S[key] = el;
    }
    if (!mode) {
        el.style.display = 'none';
        el._html = '';
        return;
    }
    if (el._html !== html) {
        el.innerHTML = html;
        el._html = html;
    }
    el.style.display = 'block';
}

function cigHidePrompts() {
    cigSetPrompt('E', '', '');
    cigSetPrompt('H', '', '');
    cigSetPrompt('U', '', '');
    cigSetPrompt('J', '', '');
    cigSetPrompt('K', '', '');
}

function cigShopOpenUi() {
    if (cigShopOpen || gameMode !== 'lobby') return;
    const ui = cigEnsureUi();
    cigShopOpen = true;
    blExitLock();
    for (const k in keys) keys[k] = false;
    state.moveForward = 0;
    state.moveRight = 0;
    ui.ov.classList.add('show');
}

function cigShopClose() {
    if (!cigShopOpen) return;
    cigShopOpen = false;
    if (cigSt.shopOv) cigSt.shopOv.classList.remove('show');
    for (const k in keys) keys[k] = false;
}

function cigSetPack(b) {
    const S = cigSt;
    if (S.packMesh) {
        lobbyGroup.remove(S.packMesh);
        S.packMesh = null;
    }
    S.brand = b;
    S.left = b ? b.count : 0;
    S.packEmpty = false;
    if (b) {
        S.packMesh = cigBuildPackMesh(b);
        cigPackShow(S.packMesh, S.left);
        lobbyGroup.add(S.packMesh);
    }
}

function cigBuy(b) {
    const S = cigSt;
    if (S.phase !== 'none') {
        cigToast('火のついたたばこを持っている間は買えません');
        cigShopClose();
        return;
    }
    cigShopClose();
    cigSetPack(b);
    lobbyDrinkSfx('buy');
    cigToast(b.name + ' を買いました(' + b.count + '本)。喫煙所か屋上で吸えます');
}

function cigDiscardPack() {
    cigSetPack(null);
    cigToast('空き箱を捨てました');
}

function cigStartTake(borrow) {
    const S = cigSt;
    if (!S.brand || S.left <= 0 || S.phase !== 'none') return;
    if (dn.h[0] && dn.h[1]) {
        cigToast('両手がふさがっています');
        return;
    }
    if (dnBusy()) return;
    S.offer = false;
    S.borrow = !!borrow;
    S.left--;
    cigPackShow(S.packMesh, S.left);
    S.phase = 'take';
    S.t = 0;
    S.lit = false;
    S.burn = 0;
    S.puffT = 0;
    S.flicked = false;
    S.ignited = false;
    S.glow = 0.3;
    S.cigMesh = cigBuildCigMesh();
    lobbyGroup.add(S.cigMesh);
    if (!S.lighter) {
        S.lighter = cigBuildLighter();
        lobbyGroup.add(S.lighter);
    }
    cigSfx('pack');
}

function cigDropButt(ash) {
    const S = cigSt;
    if (!S.cigMesh) return;
    S.cigMesh.visible = true;
    if (ash) {
        const m = S.cigMesh,
            dn = new THREE.Vector3((Math.random() - 0.5) * 0.3, -1, (Math.random() - 0.5) * 0.3).normalize();
        cigUpdateCigParts(m, S.burn, false, 0);
        const ang = Math.random() * Math.PI * 2,
            rr = Math.random() * 0.045;
        S.butts.push({
            mesh: m,
            stub: true,
            t: 0,
            hold: 25,
            from: m.position.clone(),
            q0: m.quaternion.clone(),
            to: new THREE.Vector3(ash.x + Math.cos(ang) * rr, ash.y + 0.07, ash.z + Math.sin(ang) * rr),
            q1: new THREE.Quaternion().setFromUnitVectors(_cqY0, dn),
        });
        let n = 0;
        for (const b of S.butts) if (b.stub) n++;
        if (n > 14) {
            for (let i = 0; i < S.butts.length; i++)
                if (S.butts[i].stub) {
                    lobbyGroup.remove(S.butts[i].mesh);
                    S.butts.splice(i, 1);
                    break;
                }
        }
    } else {
        S.butts.push({ mesh: S.cigMesh, vy: 0.5, t: 0, fy: player.position.y });
    }
    S.cigMesh = null;
}

function cigEnd(msg, sfx, ash) {
    const S = cigSt;
    cigDropButt(ash);
    S.lit = false;
    S.phase = 'none';
    S.t = 0;
    S.burn = 0;
    S.puffT = 0;
    S.exhaleLeft = 0;
    S.borrow = false;
    S.coughT = 0;
    if (S.lighter) S.lighter.userData.flame.visible = false;
    if (sfx) cigSfx(sfx);
    if (S.brand && S.left <= 0) cigDiscardPack();
    else if (msg) cigToast(msg);
}

function cigCoughStart() {
    const S = cigSt;
    S.phase = 'cough';
    S.coughT = 0;
    S.puffT = 0;
    S.exhaleLeft = 1.3;
    S.exAcc = 0;
    cigSfx('cough');
    cigToast('げほっ！げほっ！吸いすぎた…');
}

function cigHKey() {
    if (
        gameMode !== 'lobby' ||
        lbaArmed() ||
        cigShopOpen ||
        cigBanActive ||
        cigPen.active ||
        lobbyVendOpen ||
        isLoadoutScreenOpen()
    )
        return false;
    const S = cigSt;
    if (!S.brand) return false;
    if (S.phase === 'none') {
        if (S.left <= 0) return false;
        cigStartTake();
        return true;
    }
    if (S.phase === 'hold') {
        S.phase = 'puff';
        S.puffT = 0;
        S.nextExhale = 1.4;
        S.exhaleLeft = 0;
        cigSfx('inhale');
        return true;
    }
    if (S.phase === 'puff') {
        // 煙は口を離した時に吐く(吸った長さに応じて量が増える)
        S.phase = 'hold';
        S.exhaleLeft = cigClamp(S.puffT * 0.45, 0.45, 1.6);
        S.exAcc = 0;
        cigSfx('exhale');
        return true;
    }
    return true;
}

function cigUKey() {
    if (gameMode !== 'lobby' || cigShopOpen || cigBanActive || cigPen.active) return false;
    const S = cigSt;
    if (S.phase !== 'hold' && S.phase !== 'puff') return false;
    cigEnd('火を消しました', 'out');
    return true;
}
