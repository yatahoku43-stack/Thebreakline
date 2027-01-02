// 風を切る音。段ごとに高さを変え、3段目は低く重く
function playSickleSwingSound(stage, pos) {
    const vol = pos ? Math.max(0, 1 - pos.distanceTo(player.position) / 35) : 1;
    if (vol <= 0.03) return;
    gunAudio.init();
    const c = gunAudio.ctx,
        at = c.currentTime + 0.07,
        H = [
            [700, 2300, 0.26, 0.5],
            [820, 2700, 0.24, 0.46],
            [420, 1500, 0.34, 0.75],
        ][Math.max(0, Math.min(2, stage | 0))];
    const n = c.createBufferSource(),
        f = c.createBiquadFilter(),
        g = c.createGain();
    n.buffer = getSfxNoise(c, 'sickleSwing', 0.4, sfxHump(0.1));
    f.type = 'bandpass';
    f.Q.value = 1.1;
    f.frequency.setValueAtTime(H[0], at);
    f.frequency.exponentialRampToValueAtTime(H[1], at + H[2] * 0.45);
    f.frequency.exponentialRampToValueAtTime(H[0] * 0.8, at + H[2]);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(H[3] * vol, at + H[2] * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, at + H[2]);
    n.connect(f);
    f.connect(g);
    g.connect(gunAudio.destination);
    n.start(at);
    n.stop(at + H[2] + 0.02);
    const o = c.createOscillator(),
        og = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(stage === 2 ? 150 : 230, at);
    o.frequency.exponentialRampToValueAtTime(stage === 2 ? 62 : 110, at + H[2]); // 刃の重み
    og.gain.setValueAtTime(0.0001, at);
    og.gain.exponentialRampToValueAtTime((stage === 2 ? 0.2 : 0.09) * vol, at + H[2] * 0.4);
    og.gain.exponentialRampToValueAtTime(0.0001, at + H[2]);
    o.connect(og);
    og.connect(gunAudio.destination);
    o.start(at);
    o.stop(at + H[2] + 0.02);
}

function playSickleDashSound(pos) {
    const vol = pos ? Math.max(0, 1 - pos.distanceTo(player.position) / 35) : 1;
    if (vol <= 0.03) return;
    gunAudio.init();
    const ctx = gunAudio.ctx;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = getSfxNoise(ctx, 'sickleDash', 0.22, sfxHump(0.2));
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.22);
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.34 * vol, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(gunAudio.destination);
    noise.start(now);
    noise.stop(now + 0.23);
    const osc = ctx.createOscillator(),
        og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2600, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(1800, now + 0.28);
    og.gain.setValueAtTime(0.0001, now + 0.05);
    og.gain.exponentialRampToValueAtTime(0.05 * vol, now + 0.07);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    osc.connect(og);
    og.connect(gunAudio.destination);
    osc.start(now + 0.05);
    osc.stop(now + 0.3);
}

function trySickleSwing() {
    if (sickleAttack.dashing) return;
    if (sickleAttack.swinging || sickleAttack.cooldownLeft > 0) return;
    sickleAttack.swinging = true;
    sickleAttack.t = 0;
    sickleAttack.progress = 0;
    sickleAttack.hitDone = false;
    sickleAttack.sweep = meleeSweepNew();
    sickleAttack.cooldownLeft = SICKLE_CONFIG.cooldown;
    sickleAttack.comboIdleTime = 0;
    playSickleSwingSound(sickleAttack.stage);
    broadcastFireEvent(sickleKeyNow(), { stage: sickleAttack.stage });
}

function sickleKeyNow() {
    return heldWeaponKey() === 'candycane' ? 'candycane' : 'sickle';
}

function isSickleHeldNow() {
    return isHolding('sickle');
}

// 白い集中線: ダッシュの間だけ、画面のふちから中心へ向かう白い線。進む向きに合わせて中心をずらす
var dashLines = { cv: null, k: 0, seed: 0, t: 0 };
function updateDashLines(delta) {
    const D = dashLines,
        on = sickleAttack.dashing && !pvp.isDown;
    D.k = on ? 1 : Math.max(0, D.k - delta / 0.18);
    if (!D.cv && !on) return;
    if (!D.cv) {
        D.cv = document.createElement('canvas');
        D.cv.id = 'dash-lines';
        document.body.appendChild(D.cv);
    }
    const c = D.cv,
        vis = D.k > 0;
    if (vis !== D.vis) {
        D.vis = vis;
        c.style.display = vis ? 'block' : 'none';
    }
    if (!vis) return;
    D.t -= delta;
    if (D.t <= 0) {
        D.t = 0.035;
        D.seed++;
    }
    c.style.opacity = D.k;
    if (D.seen === D.seed) return;
    D.seen = D.seed;
    const W = Math.round(innerWidth / 2),
        H = Math.round(innerHeight / 2);
    if (c.width !== W || c.height !== H) {
        c.width = W;
        c.height = H;
    }
    const x = c.getContext('2d'),
        R = Math.hypot(W, H) / 2 + 8,
        cx = W / 2 + (sickleAttack.dashDX || 0) * W * 0.16,
        cy = H / 2;
    x.clearRect(0, 0, W, H);
    x.fillStyle = '#fff';
    for (let i = 0; i < 64; i++) {
        const a = ((i + Math.random() * 0.9) / 64) * Math.PI * 2,
            w = 0.004 + Math.random() * 0.013,
            r = R * (0.46 + Math.random() * 0.34),
            ex = W / 2 + Math.cos(a) * R * 1.1,
            ey = H / 2 + Math.sin(a) * R * 1.1;
        const tx = cx + (Math.cos(a) * r * W) / Math.max(W, H),
            ty = cy + (Math.sin(a) * r * H) / Math.max(W, H);
        x.globalAlpha = 0.45 + Math.random() * 0.5;
        x.beginPath();
        x.moveTo(tx, ty);
        x.lineTo(ex + Math.cos(a + 1.57) * R * w * 2, ey + Math.sin(a + 1.57) * R * w * 2);
        x.lineTo(ex - Math.cos(a + 1.57) * R * w * 2, ey - Math.sin(a + 1.57) * R * w * 2);
        x.fill();
    }
}

function startSickleDash() {
    if (!isSickleHeldNow()) return;
    if (sickleAttack.dashing) return;
    if (sickleAttack.dashCooldownLeft > 0) return;
    if (sickleAttack.swinging) return;
    if (equipAnim.state !== 'idle') return;
    if (pvp.isDown || duelFreezeMovement) return;

    sickleAttack.dashYaw = state.yaw;
    sickleAttack.dashPitch = state.pitch;
    sickleAttack.dashHitGround = false;
    player.rotation.y = state.yaw;
    sickleAttack.dashing = true;
    sickleAttack.dashT = 0;
    sickleAttack.dashDX = 0;
    sickleAttack.dashDZ = 1;
    sickleAttack.dashDistLeft = SICKLE_CONFIG.dashDistance;

    sickleAttack.dashCooldownLeft = SICKLE_CONFIG.dashCooldown;
    playSickleDashSound();
    sickleAttack.key = sickleKeyNow();
    broadcastFireEvent(sickleAttack.key, { dashStart: true });
    updateSickleDashUI();
}

function stopSickleDash() {
    if (!sickleAttack.dashing) return;
    sickleAttack.dashing = false;
    sickleAttack.dashDistLeft = 0;

    if (sickleAttack.dashCooldownLeft <= 0) sickleAttack.dashCooldownLeft = SICKLE_CONFIG.dashCooldown;
    broadcastFireEvent(sickleAttack.key || 'sickle', { dashEnd: true });
    updateSickleDashUI();
}

function updateSickleDashUI() {
    if (!adsBtnEl || !isSickleHeldNow()) return;
    adsBtnEl.classList.toggle('active', sickleAttack.dashing);
    adsBtnEl.classList.toggle('cooling', !sickleAttack.dashing && sickleAttack.dashCooldownLeft > 0);
}
