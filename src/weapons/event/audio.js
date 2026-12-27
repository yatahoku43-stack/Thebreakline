// ---------- 音 ----------
// 部品: { t:始まり, d:長さ, n:雑音か, f0→f1:高さ, q, g:大きさ, w:波形 }
function chtSynth(parts, vol) {
    if (!(vol > 0.02)) return;
    gunAudio.init();
    const ctx = gunAudio.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const p of parts) {
        const at = now + (p.t || 0),
            g = ctx.createGain();
        let s;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(p.g * vol, at + (p.a || 0.001));
        g.gain.exponentialRampToValueAtTime(0.0006, at + p.d);
        if (p.n) {
            s = ctx.createBufferSource();
            s.buffer = getSfxNoise(
                ctx,
                p.d > 0.6 ? 'chtL' : 'chtS',
                p.d > 0.6 ? 1.6 : 0.6,
                () => Math.random() * 2 - 1
            );
            const f = ctx.createBiquadFilter();
            f.type = p.n;
            f.Q.value = p.q || 0.7;
            f.frequency.setValueAtTime(p.f0, at);
            f.frequency.exponentialRampToValueAtTime(Math.max(30, p.f1 || p.f0), at + p.d);
            s.connect(f);
            f.connect(g);
        } else {
            s = ctx.createOscillator();
            s.type = p.w || 'sine';
            s.frequency.setValueAtTime(p.f0, at);
            s.frequency.exponentialRampToValueAtTime(Math.max(20, p.f1 || p.f0), at + p.d);
            s.connect(g);
        }
        g.connect(gunAudio.destination);
        s.start(at);
        s.stop(at + p.d + 0.02);
    }
}
const CHT_SND = {
    laserOn: [
        { w: 'sawtooth', f0: 1900, f1: 420, d: 0.16, g: 0.2 },
        { n: 'highpass', f0: 4200, f1: 2500, d: 0.09, g: 0.4 },
    ],
    laser: [
        { w: 'sawtooth', f0: 312, f1: 300, d: 0.17, g: 0.1, a: 0.02 },
        { w: 'square', f0: 618, f1: 606, d: 0.17, g: 0.045, a: 0.02 },
        { n: 'bandpass', f0: 3200, f1: 2800, q: 2, d: 0.15, g: 0.1, a: 0.02 },
    ],
    mini: [
        { n: 'highpass', f0: 2400, f1: 1500, d: 0.035, g: 0.75 },
        { n: 'lowpass', f0: 3000, f1: 260, d: 0.1, g: 0.95 },
        { f0: 150, f1: 46, d: 0.085, g: 0.8 },
    ],
    spin: [
        { w: 'triangle', f0: 210, f1: 250, d: 0.14, g: 0.14, a: 0.03 },
        { n: 'bandpass', f0: 1500, f1: 1700, q: 5, d: 0.13, g: 0.16, a: 0.03 },
    ],
    flame: [
        { n: 'lowpass', f0: 900, f1: 620, d: 0.26, g: 0.55, a: 0.05 },
        { n: 'bandpass', f0: 2300, f1: 1500, q: 0.8, d: 0.22, g: 0.16, a: 0.04 },
    ],
    death: [
        { n: 'highpass', f0: 2500, f1: 1500, d: 0.06, g: 1.4 },
        { n: 'lowpass', f0: 6000, f1: 160, d: 0.45, g: 2.0 },
        { f0: 190, f1: 28, d: 0.55, g: 2.4 },
        { w: 'sawtooth', f0: 880, f1: 55, d: 0.6, g: 0.3, t: 0.02 },
        { n: 'lowpass', f0: 1300, f1: 140, d: 1.4, g: 0.45, a: 0.06, t: 0.04 },
    ],
    aim: [
        { n: 'highpass', f0: 3000, f1: 2000, d: 0.03, g: 0.7 },
        { n: 'lowpass', f0: 3600, f1: 400, d: 0.09, g: 0.9 },
        { w: 'square', f0: 1300, f1: 700, d: 0.05, g: 0.12 },
    ],
    lock: [
        { w: 'square', f0: 1760, f1: 1760, d: 0.05, g: 0.1 },
        { w: 'square', f0: 2349, f1: 2349, d: 0.07, g: 0.1, t: 0.06 },
    ],
    magOut: [{ n: 'bandpass', f0: 2100, f1: 900, q: 2, d: 0.08, g: 0.7 }],
    magIn: [
        { n: 'bandpass', f0: 1500, f1: 500, q: 1.5, d: 0.09, g: 1.0 },
        { f0: 220, f1: 90, d: 0.06, g: 0.5 },
    ],
    dry: [{ n: 'bandpass', f0: 2600, f1: 1800, q: 3, d: 0.04, g: 0.6 }],
    over: [
        { n: 'highpass', f0: 5200, f1: 2600, d: 0.7, g: 0.42, a: 0.02 },
        { w: 'square', f0: 520, f1: 260, d: 0.22, g: 0.1 },
    ],
    whoosh: [{ n: 'bandpass', f0: 420, f1: 1100, q: 0.9, d: 0.3, g: 0.9, a: 0.14 }],
    slam: [
        { f0: 120, f1: 26, d: 0.55, g: 2.6 },
        { n: 'lowpass', f0: 1800, f1: 120, d: 0.45, g: 1.6 },
        { n: 'bandpass', f0: 760, f1: 420, q: 3, d: 0.3, g: 0.5 },
    ],
    ban: [
        { w: 'square', f0: 392, f1: 392, d: 0.14, g: 0.16 },
        { w: 'square', f0: 311, f1: 311, d: 0.14, g: 0.16, t: 0.15 },
        { w: 'square', f0: 196, f1: 185, d: 0.5, g: 0.2, t: 0.3 },
    ],
    slash: [
        { n: 'bandpass', f0: 1200, f1: 4200, q: 1.1, d: 0.16, g: 0.8, a: 0.05 },
        { w: 'sawtooth', f0: 180, f1: 420, d: 0.17, g: 0.16, a: 0.04 },
    ],
    blink: [
        { w: 'square', f0: 220, f1: 2400, d: 0.13, g: 0.16 },
        { w: 'square', f0: 2100, f1: 160, d: 0.18, g: 0.12, t: 0.1 },
    ],
    wall: [
        { f0: 700, f1: 1400, d: 0.35, g: 0.35 },
        { f0: 1400, f1: 1400, d: 0.5, g: 0.16, t: 0.22 },
    ],
    god: [
        { w: 'triangle', f0: 523, f1: 523, d: 0.7, g: 0.3 },
        { w: 'triangle', f0: 659, f1: 659, d: 0.65, g: 0.3, t: 0.07 },
        { w: 'triangle', f0: 784, f1: 784, d: 0.8, g: 0.3, t: 0.14 },
    ],
};
function chtSound(name, mesh, vol) {
    // mesh: 鳴らしている人(自分なら省略)
    const v =
        (vol === undefined ? 1 : vol) *
        (mesh && mesh !== player ? Math.max(0, 1 - mesh.position.distanceTo(player.position) / 42) * 0.8 : 1);
    try {
        chtSynth(CHT_SND[name], v);
    } catch (e) {}
}

// ---------- モデル ----------
const _chtMat = {};
function chtMats(key) {
    // 'red' / 'lime' / 'none'(ライム版 のバンハンマー: 無色)
    const set = !isLiteCheat(key) ? 'red' : key === 'lt_banhammer' ? 'none' : 'lime';
    if (_chtMat[set]) return _chtMat[set];
    const env = revolverStudioEnvMap();
    const M = (color, metalness, roughness, k, o) => {
        const m = new THREE.MeshStandardMaterial(
            Object.assign({ color, metalness, roughness, envMap: env, envMapIntensity: k }, o)
        );
        m.userData.plasticFinished = true;
        return m;
    };
    const B = (color) => new THREE.MeshBasicMaterial({ color });
    if (set === 'none') {
        const w = M(0xd4d7da, 0.05, 0.5, 0.35, { flatShading: true });
        return (_chtMat.none = { ring: w, ball: w, blue: w, grip: w, stud: w });
    }
    const lime = set === 'lime',
        o = (_chtMat[set] = {
            red: M(0xb00d28, 0.35, 0.34, 0.55),
            deep: M(0x5c0717, 0.35, 0.42, 0.5),
            dark: M(0x17181d, 0.35, 0.46, 0.5),
            steel: M(0x6f757e, 0.85, 0.32, 0.9),
            rubber: M(0x101114, 0.0, 0.85, 0.1),
            gold: M(0xd9a53a, 0.9, 0.24, 1.1),
            glow: B(0xff2038),
            hot: B(0xffc2c4),
            off: M(0x2a0a10, 0.2, 0.5, 0.3),
            ring: M(0x7f848a, 0.25, 0.48, 0.3, { flatShading: true }),
            ball: M(0x5b5f63, 0.3, 0.44, 0.35, { flatShading: true }),
            blue: M(0x41658f, 0.2, 0.42, 0.35, { flatShading: true }),
            grip: M(0x1b1c1f, 0.1, 0.72, 0.25, { flatShading: true }),
            stud: M(0x141518, 0.2, 0.55, 0.3, { flatShading: true }),
        });
    if (lime)
        for (const [n, c] of [
            ['red', 0x78c214],
            ['deep', 0x35600a],
            ['gold', 0xd9ec7a],
            ['glow', 0xb4ff1e],
            ['hot', 0xf3ffd2],
            ['off', 0x18260a],
        ])
            o[n].color.setHex(c);
    return o;
}
