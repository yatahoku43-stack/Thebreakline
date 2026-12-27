// ===== 足音 =====
// 歩行アニメの接地(歩行位相がπの倍数を跨ぐ瞬間)で鳴らす。自分も他プレイヤーも同じ歩行アニメを使うので、
// オンラインでは受信した位置から作られた歩きがそのまま足音になる(通信量は増えない)。
const FOOTSTEP = {
    maxDist: 26,
    minVolDist: 2.5,
    walkVol: 0.5,
    runVol: 0.75,
    crouchVol: 0,
    landVol: 0.9,
    selfScale: 0.85,
};
const _fsRay = new THREE.Raycaster();
const _fsDown = new THREE.Vector3(0, -1, 0);
const _fsOrigin = new THREE.Vector3();
const _fsTmp = new THREE.Vector3();
const _fsCol = { h: 0, s: 0, l: 0 };
const _fsCache = new Map();
let _fsLastPlay = 0;

// マテリアルの色や質感から素材を決める。マップごとに床の貼り方が違うので、色相・彩度・明るさ・金属感で判定する
function footstepSurfaceOfMaterial(m) {
    if (!m) return null;
    if (_fsCache.has(m)) return _fsCache.get(m);
    let out = 'concrete';
    try {
        if (m.color && m.color.getHSL) {
            m.color.getHSL(_fsCol);
            const hue = _fsCol.h * 360,
                sat = _fsCol.s,
                lig = _fsCol.l;
            const metal = (m.metalness || 0) >= 0.5;
            const hasTex = !!m.map;
            if (sat > 0.18 && hue >= 65 && hue <= 170) out = 'grass';
            else if (sat > 0.22 && hue >= 12 && hue <= 48 && lig > 0.14 && lig < 0.7) out = 'wood';
            else if (metal || (sat < 0.2 && lig < 0.5 && (m.roughness === undefined || m.roughness <= 0.66)))
                out = 'metal';
            else if (sat > 0.18 && hue >= 175 && hue <= 260) out = 'metal';
            else if (hasTex && sat < 0.12 && lig > 0.5) out = 'tile';
            else out = 'concrete';
            if (m.transparent && m.opacity < 0.9) out = 'glass';
        }
    } catch (e) {}
    _fsCache.set(m, out);
    return out;
}

function footstepMapDefault(x, z) {
    if (gameMode === 'lobby') {
        // マーケットの屋内はタイル、それ以外のロビーはコンクリ
        if (x > 11.6 && x < 31 && z > -43 && z < -25) return 'tile';
        return 'concrete';
    }
    if (gameMode === 'duelArena') {
        if (activeDuelMap === 'forest') return 'grass';
        if (activeDuelMap === 'dock') return 'concrete';
        if (activeDuelMap === 'station') return 'concrete';
        if (activeDuelMap === 'bridge') return 'metal';
        if (activeDuelMap === 'rooms') return 'carpet';
        if (activeDuelMap === 'splash') return 'carpet';
        if (activeDuelMap === 'construction') return 'concrete';
        if (activeDuelMap === 'classic') return 'tile';
        return 'concrete';
    }
    return 'concrete';
}

// 足元の素材を調べる。足元から真下へレイを飛ばし、当たったメッシュの材質で決める(当たらなければマップの標準素材)
function footstepSurfaceAt(pos) {
    const def = footstepMapDefault(pos.x, pos.z);
    // ロビーの地面は大きな床が1枚ずつ別の材質なので、段差の上に乗っていない限り場所ごとの標準素材で決める
    if (gameMode === 'lobby' && pos.y < 0.15) return def;
    if (snxWet(pos)) return 'water';
    if (isRoomsActive() || isSplashActive()) return def;
    try {
        _fsOrigin.set(pos.x, pos.y + 0.45, pos.z);
        _fsRay.set(_fsOrigin, _fsDown);
        _fsRay.far = 1.3;
        const list = collidableMeshes;
        if (!list || !list.length) return def;
        const hits = _fsRay.intersectObjects(list, false);
        for (let i = 0; i < hits.length; i++) {
            const h = hits[i];
            if (h.object.userData && h.object.userData.noFootstep) continue;
            let m = h.object.material;
            if (Array.isArray(m)) m = m[(h.face && h.face.materialIndex) || 0] || m[0];
            if (m && m.transparent && m.opacity < 0.5) continue;
            const sf = footstepSurfaceOfMaterial(m);
            if (sf) return sf;
        }
    } catch (e) {}
    return def;
}

// 1歩ぶんの音。素材ごとに「ノイズの帯域・長さ・低い胴鳴り・高い擦れ」を変える
const FOOTSTEP_SURF = {
    concrete: { f: 1500, q: 0.9, len: 0.075, body: 135, bodyV: 0.5, hi: 3600, hiV: 0.3, gain: 1.0 },
    tile: { f: 2300, q: 1.1, len: 0.09, body: 170, bodyV: 0.3, hi: 5200, hiV: 0.5, gain: 0.95 },
    wood: { f: 700, q: 1.3, len: 0.12, body: 105, bodyV: 0.9, hi: 1900, hiV: 0.18, gain: 1.05 },
    metal: { f: 2600, q: 2.4, len: 0.2, body: 230, bodyV: 0.35, hi: 6200, hiV: 0.55, gain: 0.95, ring: 880 },
    grass: { f: 3600, q: 0.5, len: 0.15, body: 85, bodyV: 0.2, hi: 7000, hiV: 0.12, gain: 0.55, soft: true },
    carpet: { f: 1100, q: 0.6, len: 0.09, body: 95, bodyV: 0.45, hi: 2600, hiV: 0.08, gain: 0.7, soft: true }, // じゅうたんと、ふくらんだマット
    water: { f: 1300, q: 0.7, len: 0.16, body: 120, bodyV: 0.3, hi: 3800, hiV: 0.2, gain: 0.8, soft: true },
    glass: { f: 3000, q: 1.6, len: 0.1, body: 220, bodyV: 0.25, hi: 6500, hiV: 0.4, gain: 0.7 },
};

function playFootstepSound(surface, vol, pos, opts) {
    if (!(vol > 0.003)) return;
    const sf = FOOTSTEP_SURF[surface] || FOOTSTEP_SURF.concrete;
    let ctx;
    try {
        gunAudio.init();
        ctx = gunAudio.ctx;
    } catch (e) {
        return;
    }
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const heavy = !!(opts && opts.heavy);
    const lenK = heavy ? 1.5 : 1;

    // 距離と左右。自分の足音は真ん中で少し小さめ
    let pan = 0,
        dv = 1;
    if (pos) {
        _fsTmp.copy(pos).sub(camera.position);
        const d = _fsTmp.length();
        if (d > FOOTSTEP.maxDist) return;
        dv =
            d <= FOOTSTEP.minVolDist
                ? 1
                : Math.pow(1 - (d - FOOTSTEP.minVolDist) / (FOOTSTEP.maxDist - FOOTSTEP.minVolDist), 1.6);
        if (d > 0.6) {
            const e = camera.matrixWorld.elements;
            const rx = e[0],
                rz = e[2];
            pan = Math.max(-1, Math.min(1, (_fsTmp.x * rx + _fsTmp.z * rz) / d)) * 0.85;
        }
    } else dv = (FOOTSTEP.selfScale * VOLUME_SETTINGS.step) / 100;
    const v = vol * dv * sf.gain * (0.9 + Math.random() * 0.2);
    if (v < 0.004) return;

    const out = ctx.createGain();
    out.gain.value = 1;
    let tail = out;
    if (ctx.createStereoPanner && pan !== 0) {
        const sp = ctx.createStereoPanner();
        sp.pan.value = pan;
        out.connect(sp);
        tail = sp;
    }
    // 遠いほど高音が落ちる
    const farLp = ctx.createBiquadFilter();
    farLp.type = 'lowpass';
    farLp.frequency.value = 900 + 12000 * Math.pow(dv, 0.8);
    tail.connect(farLp);
    farLp.connect(gunAudio.destination);

    const jit = 0.88 + Math.random() * 0.26;
    const len = sf.len * lenK * (0.9 + Math.random() * 0.25);

    // 本体のノイズ(接地の音)
    const nz = ctx.createBufferSource();
    nz.buffer = getSfxNoise(
        ctx,
        'step_' + surface,
        0.3,
        sf.soft
            ? (i, n) => {
                  const u = i / n;
                  return (Math.random() * 2 - 1) * Math.sin((Math.min(1, u * 6) * Math.PI) / 2) * Math.exp(-u * 5);
              }
            : sfxDecay(0.18)
    );
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(sf.f * jit * (heavy ? 0.8 : 1), now);
    bp.frequency.exponentialRampToValueAtTime(Math.max(120, sf.f * jit * 0.45), now + len);
    bp.Q.value = sf.q;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.exponentialRampToValueAtTime(v * 1.7, now + (sf.soft ? 0.025 : 0.004));
    ng.gain.exponentialRampToValueAtTime(0.0001, now + len);
    nz.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    nz.start(now, Math.random() * 0.05);
    nz.stop(now + len + 0.02);

    // 低い胴鳴り(重さ)
    const bo = ctx.createOscillator();
    bo.type = 'sine';
    bo.frequency.setValueAtTime(sf.body * jit * (heavy ? 0.8 : 1), now);
    bo.frequency.exponentialRampToValueAtTime(Math.max(40, sf.body * 0.45), now + 0.09);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(v * sf.bodyV * 2.2, now);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.1 * lenK);
    bo.connect(bg);
    bg.connect(out);
    bo.start(now);
    bo.stop(now + 0.12 * lenK);

    // 高い擦れ(靴底のコツ・ザッ)
    const hn = ctx.createBufferSource();
    hn.buffer = getSfxNoise(ctx, 'step_hi', 0.1, sfxDecay(0.12));
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = sf.hi * jit;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(v * sf.hiV * 1.5, now);
    hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    hn.connect(hp);
    hp.connect(hg);
    hg.connect(out);
    hn.start(now);
    hn.stop(now + 0.05);

    snxStep(surface, v, out, heavy);
    // 金属は少し響く
    if (sf.ring) {
        const ro = ctx.createOscillator();
        ro.type = 'triangle';
        ro.frequency.value = sf.ring * (0.85 + Math.random() * 0.4);
        const rg = ctx.createGain();
        rg.gain.setValueAtTime(v * 0.1, now);
        rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        ro.connect(rg);
        rg.connect(out);
        ro.start(now);
        ro.stop(now + 0.18);
    }
}

// スライディングの擦れ音。短い擦れを細かく連続で鳴らす(常駐のノードを持たないので消し忘れが起きない)
const SLIDE_SCRAPE = {
    concrete: { f: 1900, q: 0.8, hi: 4200, g: 1.0 },
    tile: { f: 2600, q: 1.0, hi: 5600, g: 0.9 },
    wood: { f: 900, q: 1.1, hi: 2400, g: 1.0 },
    metal: { f: 3000, q: 1.6, hi: 6500, g: 1.0 },
    carpet: { f: 1500, q: 0.6, hi: 3200, g: 0.7 },
    grass: { f: 3800, q: 0.45, hi: 7500, g: 0.7 },
    glass: { f: 3200, q: 1.4, hi: 6500, g: 0.7 },
};
function slideThumpOnly(ctx, now, v, out) {
    const bo = ctx.createOscillator();
    bo.type = 'sine';
    bo.frequency.setValueAtTime(115, now);
    bo.frequency.exponentialRampToValueAtTime(55, now + 0.06);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(v * 1.1, now);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    bo.connect(bg);
    bg.connect(out);
    bo.start(now);
    bo.stop(now + 0.08);
}
function playSlideScrape(surface, vol, pos, first, thumpOnly) {
    const sc = SLIDE_SCRAPE[surface] || SLIDE_SCRAPE.concrete;
    let ctx;
    try {
        gunAudio.init();
        ctx = gunAudio.ctx;
    } catch (e) {
        return;
    }
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    let pan = 0,
        dv = 1;
    if (pos) {
        _fsTmp.copy(pos).sub(camera.position);
        const d = _fsTmp.length();
        if (d > FOOTSTEP.maxDist) return;
        dv =
            d <= FOOTSTEP.minVolDist
                ? 1
                : Math.pow(1 - (d - FOOTSTEP.minVolDist) / (FOOTSTEP.maxDist - FOOTSTEP.minVolDist), 1.6);
        if (d > 0.6) {
            const e = camera.matrixWorld.elements;
            pan = Math.max(-1, Math.min(1, (_fsTmp.x * e[0] + _fsTmp.z * e[2]) / d)) * 0.85;
        }
    } else dv = (FOOTSTEP.selfScale * VOLUME_SETTINGS.slide) / 100;
    const v = vol * dv * sc.g * (first ? 1.5 : 1) * (0.85 + Math.random() * 0.3);
    if (v < 0.004) return;
    const out = ctx.createGain();
    out.gain.value = 1;
    let tail = out;
    if (ctx.createStereoPanner && pan !== 0) {
        const sp = ctx.createStereoPanner();
        sp.pan.value = pan;
        out.connect(sp);
        tail = sp;
    }
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900 + 12000 * Math.pow(dv, 0.8);
    tail.connect(lp);
    lp.connect(gunAudio.destination);
    const len = first ? 0.11 : 0.16;
    if (thumpOnly) {
        slideThumpOnly(ctx, now, v, out);
        return;
    }
    const nz = ctx.createBufferSource();
    nz.buffer = getSfxNoise(ctx, 'slideScrape', 0.3, sfxFlat);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    const jit = 0.9 + Math.random() * 0.25;
    bp.frequency.setValueAtTime(sc.f * jit * 1.15, now);
    bp.frequency.linearRampToValueAtTime(sc.f * jit * 0.7, now + len);
    bp.Q.value = sc.q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(v * 1.5, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + len);
    nz.connect(bp);
    bp.connect(g);
    g.connect(out);
    nz.start(now, Math.random() * 0.1);
    nz.stop(now + len + 0.02);
    const hn = ctx.createBufferSource();
    hn.buffer = getSfxNoise(ctx, 'slideScrape', 0.3, sfxFlat);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = sc.hi * jit;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.0001, now);
    hg.gain.linearRampToValueAtTime(v * 0.45, now + 0.03);
    hg.gain.exponentialRampToValueAtTime(0.0001, now + len * 0.8);
    hn.connect(hp);
    hp.connect(hg);
    hg.connect(out);
    hn.start(now, Math.random() * 0.1);
    hn.stop(now + len);
    if (first) {
        const bo = ctx.createOscillator();
        bo.type = 'sine';
        bo.frequency.setValueAtTime(120, now);
        bo.frequency.exponentialRampToValueAtTime(55, now + 0.07);
        const bg = ctx.createGain();
        bg.gain.setValueAtTime(v * 0.9, now);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
        bo.connect(bg);
        bg.connect(out);
        bo.start(now);
        bo.stop(now + 0.09);
    }
}
