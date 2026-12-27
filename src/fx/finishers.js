const FINISHER_STORAGE_KEY = 'breakline_finisher_v1';
const FINISHERS = [
    { id: 'none', code: 0, name: 'ノーマル', ja: '倒れて、その場に死体が残る(いつもの)' },
    { id: 'freeze', code: 1, name: '凍結', ja: '死体にならず、その場で全身が凍りつき、立ったまま固まる' },
    { id: 'fall', code: 2, name: '落下', ja: '立ったまま足元に穴が開いて、真っ逆さまに落ちていく' },
    { id: 'burn', code: 3, name: '焼却', ja: '全身が炎に包まれ、黒焦げになって灰になり崩れ落ちる' },
    { id: 'ascend', code: 4, name: '昇天', ja: '体が透けて光に包まれ、光の粒をまとって天へ昇っていく' },
    { id: 'shock', code: 5, name: '感電', ja: '雷が直撃して全身が白く光り、黒焦げで煙を上げて倒れる' },
    { id: 'burst', code: 6, name: '爆散', ja: '一瞬でバラバラの破片になって、四方へ弾け飛ぶ' },
    { id: 'glitch', code: 7, name: 'グリッチ', ja: '体が乱れて走査線が走り、デジタルの粒になって散っていく' },
    {
        id: 'drone',
        code: 8,
        name: 'ドローン',
        ja: '水色のホログラムになって倒れ、ドローンに吸い取られる。装備品がこぼれ落ちる',
    },
    { id: 'ragdoll', code: 9, name: 'ラグドール', ja: '撃たれた方向へ体がふにゃふにゃのまま吹っ飛び、物理で転がる' },
    { id: 'truck', code: 10, name: 'トラック', ja: '軽トラックが猛スピードで突っ込んできて、跳ね飛ばされて宙を舞う' },
];
const FINISHER = {
    freezeIn: 0.45,
    freezeHold: 2.6,
    freezeMelt: 0.8,
    holeOpen: 0.3,
    fallStart: 0.5,
    fallG: 17,
    holeKeep: 1.9,
    holeClose: 0.4,
    holeR: 1.0,
};
let finisherChoice = (() => {
    try {
        const v = localStorage.getItem(FINISHER_STORAGE_KEY);
        return FINISHERS.some((f) => f.id === v) ? v : 'none';
    } catch (e) {
        return 'none';
    }
})();
let localDeathFinisher = 0;
function finisherCodeOf(id) {
    const f = FINISHERS.find((x) => x.id === id);
    return f ? f.code : 0;
}
function localFinisherCode() {
    return finisherCodeOf(finisherChoice);
}
function finisherCodeForKiller(killerId) {
    if (!killerId) return 0;
    if (killerId === localPlayerId) return localFinisherCode();
    const m = remoteMeta[killerId];
    return m ? (m.fn | 0) & 15 : 0;
}
function setFinisherChoice(id) {
    if (!FINISHERS.some((f) => f.id === id)) return;
    finisherChoice = id;
    try {
        localStorage.setItem(FINISHER_STORAGE_KEY, id);
    } catch (e) {}
    if (typeof publishPresenceMeta === 'function') publishPresenceMeta();
    finPreviewRestart();
    finHoloRedraw(true);
    renderFinisherPanel();
}

let _finHoleParts = null;
function getFinisherHoleParts() {
    if (_finHoleParts) return _finHoleParts;
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const poly = (r0, amp) => {
        g.beginPath();
        const N = 36;
        for (let i = 0; i < N; i++) {
            const a = (i / N) * Math.PI * 2;
            const r = r0 + amp * Math.sin(i * 2.7) * Math.cos(i * 1.3 + 0.4) + (i % 2 ? -amp * 0.5 : amp * 0.4);
            const x = 128 + Math.cos(a) * r,
                y = 128 + Math.sin(a) * r;
            if (i === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
        }
        g.closePath();
    };
    poly(122, 5);
    g.fillStyle = '#3a2a55';
    g.fill();
    poly(112, 5);
    g.fillStyle = '#120a22';
    g.fill();
    const grd = g.createRadialGradient(128, 128, 6, 128, 128, 104);
    grd.addColorStop(0, '#000');
    grd.addColorStop(0.55, '#020005');
    grd.addColorStop(1, '#1a0f30');
    poly(100, 5);
    g.fillStyle = grd;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(150,110,255,0.65)';
    poly(113, 5);
    g.stroke();
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.MeshBasicMaterial({
        map: tex,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
    });
    const geo = new THREE.PlaneGeometry(2, 2);
    geo.rotateX(-Math.PI / 2);
    _finHoleParts = { tex, mat, geo };
    return _finHoleParts;
}
function markSharedGfx(obj) {
    obj.traverse((o) => {
        o.userData.sharedGfx = true;
    });
}

function playFinisherFallSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.2, Math.min(1, 1.25 - d / 35));
    const out = gunAudio.destination;
    {
        const src = ctx.createBufferSource();
        src.buffer = getSfxNoise(ctx, 'finHoleRumble', 0.7, sfxDecay(0.45));
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420, now);
        lp.frequency.exponentialRampToValueAtTime(90, now + 0.6);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.9 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
        src.connect(lp);
        lp.connect(g);
        g.connect(out);
        src.start(now);
    }
    {
        const t0 = now + FINISHER.fallStart;
        const o = ctx.createOscillator(),
            g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(980, t0);
        o.frequency.exponentialRampToValueAtTime(120, t0 + 0.95);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.22 * vol, t0 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.0);
        o.connect(g);
        g.connect(out);
        o.start(t0);
        o.stop(t0 + 1.05);
    }
    {
        const t0 = now + FINISHER.fallStart + 1.0;
        const o = ctx.createOscillator(),
            g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(95, t0);
        o.frequency.exponentialRampToValueAtTime(38, t0 + 0.3);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.setValueAtTime(0.35 * vol, t0);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.4);
        o.connect(g);
        g.connect(out);
        o.start(t0);
        o.stop(t0 + 0.45);
    }
}

function spawnFreezeFinisher(x, y, z, yaw, colorHex, byMe, isPreview) {
    const mesh = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, colorHex || 0xf0f0f0);
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = yaw;
    holder.add(mesh);
    const shell = buildIceShell();
    markSharedGfx(shell);
    shell.scale.setScalar(0.25);
    holder.add(shell);
    scene.add(holder);
    const mats = [];
    mesh.traverse((o) => {
        if (!o.material) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            if (m.color && m.type !== 'MeshBasicMaterial' && !mats.some((e) => e.m === m))
                mats.push({ m, c0: m.color.clone(), e0: m.emissive ? m.emissive.clone() : null });
        }
    });
    const ICE = new THREE.Color(0xbfe9ff),
        ICE_E = new THREE.Color(0x2a8fc8);
    const base = new THREE.Vector3(x, y, z);
    playIceShatterSound(base, 0.8);
    const rp = base.clone();
    rp.y += 0.08;
    fxSpawn('ring', rp, new THREE.Vector3(), 0.5, 1.0, 0xcff6ff, { grow: 6, fade: 0.8 });
    const cc = base.clone();
    cc.y += 1.0;
    for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2,
            sp = 1 + Math.random() * 3;
        fxSpawn(
            'spark',
            cc,
            new THREE.Vector3(Math.cos(a) * sp, 0.5 + Math.random() * 2.5, Math.sin(a) * sp),
            0.5 + Math.random() * 0.4,
            0.07 + Math.random() * 0.06,
            i % 2 ? 0xffffff : 0x9fe8ff,
            { gravity: -6, drag: 1.4, fade: 1 }
        );
    }
    const c = {
        mesh: holder,
        born: Date.now(),
        expireAt: Date.now() + (FINISHER.freezeHold + FINISHER.freezeMelt + 1.5) * 1000,
        mode: gameMode,
        preview: !!isPreview,
        step(self, age) {
            const t = Math.min(1, age / FINISHER.freezeIn);
            const e = 1 - Math.pow(1 - t, 3);
            shell.scale.setScalar(0.25 + 0.75 * e * (1 + 0.06 * Math.sin(t * Math.PI)));
            for (const o of mats) {
                o.m.color.copy(o.c0).lerp(ICE, 0.65 * e);
                if (o.m.emissive) {
                    o.m.emissive.copy(o.e0).lerp(ICE_E, 0.5 * e);
                }
            }
            mesh.position.x = t < 1 ? Math.sin(age * 90) * 0.02 * (1 - t) : 0;
            if (age >= FINISHER.freezeHold) {
                const m = (age - FINISHER.freezeHold) / FINISHER.freezeMelt;
                holder.scale.set(1 + 0.08 * m, Math.max(0.001, 1 - m), 1 + 0.08 * m);
                return m >= 1;
            }
            return false;
        },
    };
    corpses.push(c);
    return c;
}

function spawnFallFinisher(x, y, z, yaw, colorHex, byMe, isPreview) {
    const P = getFinisherHoleParts();
    const mesh = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, colorHex || 0xf0f0f0);
    const body = new THREE.Group();
    body.rotation.y = yaw;
    body.add(mesh);
    const hole = new THREE.Mesh(P.geo, P.mat);
    hole.position.y = 0.03;
    hole.scale.setScalar(0.01);
    hole.renderOrder = 2;
    hole.userData.sharedGfx = true;
    hole.raycast = () => {};
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.add(hole);
    grp.add(body);
    scene.add(grp);
    const base = new THREE.Vector3(x, y, z);
    playFinisherFallSound(base);
    const dist = player.position.distanceTo(base);
    if (!isPreview && dist < 14) triggerCameraShake(0.35 * (1 - dist / 14) + 0.05);
    const rp = base.clone();
    rp.y += 0.06;
    fxSpawn('ring', rp, new THREE.Vector3(), 0.5, 1.0, 0x9a7aff, { grow: 6.5, fade: 0.8 });
    for (let i = 0; i < 22; i++) {
        const a = Math.random() * Math.PI * 2,
            r = FINISHER.holeR * (0.6 + Math.random() * 0.5);
        const p = new THREE.Vector3(x + Math.cos(a) * r, y + 0.1, z + Math.sin(a) * r);
        fxSpawn(
            'spark',
            p,
            new THREE.Vector3(Math.cos(a) * 0.8, 1.2 + Math.random() * 1.8, Math.sin(a) * 0.8),
            0.6 + Math.random() * 0.5,
            0.12 + Math.random() * 0.1,
            i % 3 ? 0x7a6a8a : 0xc9b8ff,
            { gravity: -3, drag: 1.6, fade: 1, opacity: 0.5 }
        );
    }
    const tFall = FINISHER.fallStart;
    const endAt = tFall + 0.85;
    const closeAt = FINISHER.holeKeep,
        closeEnd = closeAt + FINISHER.holeClose;
    const c = {
        mesh: grp,
        born: Date.now(),
        expireAt: Date.now() + (closeEnd + 1) * 1000,
        mode: gameMode,
        preview: !!isPreview,
        step(self, age) {
            let r;
            if (age < FINISHER.holeOpen) {
                const t = age / FINISHER.holeOpen;
                r = 1 - Math.pow(1 - t, 3);
            } else if (age < closeAt) r = 1;
            else r = Math.max(0, 1 - (age - closeAt) / FINISHER.holeClose);
            hole.scale.setScalar(Math.max(0.001, r * FINISHER.holeR));
            hole.rotation.y = age * 0.4;
            if (age < tFall) {
                body.position.y = 0;
                mesh.rotation.x = 0;
                mesh.position.x = Math.sin(age * 70) * 0.015;
            } else {
                const s = age - tFall;
                body.position.y = -0.5 * FINISHER.fallG * s * s;
                mesh.rotation.x = -Math.min(0.5, s * 1.1);
                mesh.position.x = 0;
                body.visible = age < endAt;
            }
            return age >= closeEnd;
        },
    };
    corpses.push(c);
    return c;
}

function finBody(x, y, z, yaw, colorHex) {
    const mesh = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, colorHex || 0xf0f0f0);
    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = yaw;
    holder.add(mesh);
    scene.add(holder);
    const mats = [];
    mesh.traverse((o) => {
        o.raycast = () => {};
        if (!o.material) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            if (m.color && m.type !== 'MeshBasicMaterial' && !mats.some((e) => e.m === m))
                mats.push({ m, c0: m.color.clone(), e0: m.emissive ? m.emissive.clone() : null });
        }
    });
    return { mesh, holder, mats, base: new THREE.Vector3(x, y, z) };
}
const _finC = new THREE.Color();

function finTint(mats, color, k, emissive, ek) {
    _finC.set(color);
    for (const o of mats) {
        o.m.color.copy(o.c0).lerp(_finC, k);
        if (o.m.emissive && o.e0) {
            if (emissive !== undefined) {
                _finC.set(emissive);
                o.m.emissive.copy(o.e0).lerp(_finC, ek || 0);
                _finC.set(color);
            } else o.m.emissive.copy(o.e0);
        }
    }
}
function finSetOpacity(mats, op) {
    for (const o of mats) {
        o.m.transparent = true;
        o.m.opacity = op;
        o.m.depthWrite = op > 0.6;
    }
}

function finSfxNoise(key, dur, f0, f1, gain, delay, pos, type) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime + (delay || 0);
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.15, Math.min(1, 1.25 - d / 35)) * gain;
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, key, dur, sfxDecay(0.5));
    const fl = ctx.createBiquadFilter();
    fl.type = type || 'lowpass';
    fl.frequency.setValueAtTime(f0, now);
    fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(fl);
    fl.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}
function finSfxTone(f0, f1, dur, gain, delay, pos, type) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime + (delay || 0);
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.15, Math.min(1, 1.25 - d / 35)) * gain;
    const o = ctx.createOscillator(),
        g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, now);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    o.connect(g);
    g.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + dur + 0.05);
}
