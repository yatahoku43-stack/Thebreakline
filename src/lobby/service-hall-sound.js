function arkSnd(kind, pos, range, vol) {
    const p = player.position,
        k = (vol || 1) * Math.max(0, 1 - Math.hypot(p.x - pos.x, (p.y - pos.y) * 1.4, p.z - pos.z) / (range || 30));
    if (k <= 0.02) return;
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime,
            out = gunAudio.destination;
        const env = (g, t0, a, d, v) => {
            g.gain.setValueAtTime(0.0001, now + t0);
            g.gain.linearRampToValueAtTime(v * k, now + t0 + a);
            g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + d);
        };
        const tone = (type, f0, f1, t0, d, v, lp) => {
            const o = ctx.createOscillator(),
                g = ctx.createGain();
            o.type = type;
            o.frequency.setValueAtTime(f0, now + t0);
            o.frequency.exponentialRampToValueAtTime(f1, now + t0 + d);
            env(g, t0, 0.006, d, v);
            if (lp) {
                const f = ctx.createBiquadFilter();
                f.type = 'lowpass';
                f.frequency.value = lp;
                o.connect(f);
                f.connect(g);
            } else o.connect(g);
            g.connect(out);
            o.start(now + t0);
            o.stop(now + t0 + d + 0.05);
        };
        const noise = (type, f0, f1, q, t0, a, d, v) => {
            const n = Math.floor(ctx.sampleRate * d),
                b = ctx.createBuffer(1, n, ctx.sampleRate),
                c = b.getChannelData(0);
            for (let i = 0; i < n; i++) c[i] = Math.random() * 2 - 1;
            const s = ctx.createBufferSource(),
                f = ctx.createBiquadFilter(),
                g = ctx.createGain();
            s.buffer = b;
            f.type = type;
            f.Q.value = q;
            f.frequency.setValueAtTime(f0, now + t0);
            f.frequency.exponentialRampToValueAtTime(f1, now + t0 + d);
            env(g, t0, a, d, v);
            s.connect(f);
            f.connect(g);
            g.connect(out);
            s.start(now + t0);
        };
        if (kind === 'clap') {
            noise('bandpass', 1500, 1050, 0.9, 0, 0.001, 0.085, 2.6);
            noise('bandpass', 2900, 2200, 1.4, 0, 0.001, 0.035, 1.3);
            tone('sine', 310, 190, 0, 0.05, 0.35);
            for (const [t, v, f] of [
                [0.115, 0.3, 1200],
                [0.205, 0.22, 1000],
                [0.335, 0.17, 850],
                [0.52, 0.11, 700],
                [0.78, 0.065, 560],
            ])
                noise('bandpass', f, f * 0.8, 0.8, t, 0.006, 0.16, v * 1.6);
            noise('lowpass', 1500, 500, 0.6, 0.05, 0.03, 1.5, 0.12);
        } else if (kind === 'unlock') {
            noise('bandpass', 1900, 900, 1.2, 0, 0.002, 0.07, 1.0);
            tone('triangle', 170, 62, 0.01, 0.2, 0.5);
            for (const f of [231, 377, 611]) tone('triangle', f, f * 0.95, 0.02, 0.5, 0.09);
            noise('bandpass', 900, 600, 1, 0.34, 0.002, 0.1, 0.9);
            tone('sine', 88, 40, 0.34, 0.35, 0.7);
        } else if (kind === 'sink') {
            const d = 5.2;
            noise('lowpass', 130, 180, 1.1, 0, 0.5, d, 1.1);
            noise('bandpass', 520, 380, 2, 0, 0.8, d, 0.15);
            tone('sawtooth', 43, 47, 0, d, 0.16, 210);
            for (let i = 0; i < 12; i++) tone('triangle', 300 + (i % 3) * 40, 180, 0.25 + i * 0.4, 0.06, 0.05);
        } else if (kind === 'thud') {
            tone('sine', 78, 28, 0, 0.8, 0.9);
            noise('lowpass', 480, 80, 0.7, 0, 0.003, 0.7, 0.9);
        } else if (kind === 'lift') {
            const d = AK.sec;
            noise('lowpass', 190, 240, 0.8, 0, 1.0, d, 0.22);
            tone('sine', 58, 66, 0, d * 0.98, 0.16);
            tone('sawtooth', 116, 132, 0, d * 0.98, 0.022, 420);
        } else if (kind === 'door') {
            noise('bandpass', 760, 520, 0.8, 0, 0.08, 1.15, 0.13);
            tone('sine', 104, 52, 1.05, 0.16, 0.18);
        } else if (kind === 'chime') {
            tone('sine', 987, 987, 0, 1.3, 0.12);
            tone('sine', 1480, 1480, 0.02, 0.9, 0.04);
            tone('sine', 740, 740, 0.28, 1.6, 0.12);
        } else if (kind === 'gate') {
            noise('lowpass', 120, 210, 1.2, 0, 0.35, 2.7, 1.2);
            noise('bandpass', 380, 300, 2, 0, 0.5, 2.6, 0.22);
            tone('sawtooth', 36, 42, 0, 2.6, 0.24, 170);
            tone('sine', 70, 26, 2.45, 0.8, 0.7);
        }
    } catch (e) {}
}

function arkRnd(x, y, z) {
    let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function arkNoise(x, y, z) {
    const X = Math.floor(x),
        Y = Math.floor(y),
        Z = Math.floor(z),
        s = (t) => t * t * (3 - 2 * t),
        a = s(x - X),
        b = s(y - Y),
        c = s(z - Z),
        m = (p, q, t) => p + (q - p) * t,
        L = (k) =>
            m(
                m(arkRnd(X, Y, Z + k), arkRnd(X + 1, Y, Z + k), a),
                m(arkRnd(X, Y + 1, Z + k), arkRnd(X + 1, Y + 1, Z + k), a),
                b
            );
    return m(L(0), L(1), c);
}

function arkShade(x, y, z, nx, ny, nz, c, out) {
    const A = hgr.ark;
    let r = A.amb[0],
        g = A.amb[1],
        b = A.amb[2];
    for (const L of A.lamps) {
        const dx = L[0] - x,
            dy = L[1] - y,
            dz = L[2] - z,
            d2 = dx * dx + dy * dy + dz * dz,
            R2 = L[4] * L[4];
        if (d2 > R2) continue;
        const d = Math.sqrt(d2) || 0.01,
            nl = (nx * dx + ny * dy + nz * dz) / d;
        let f = 1 - d2 / R2;
        f = (f * f * L[3] * (nl > 0 ? 0.1 + 0.9 * nl : 0.05)) / (1 + d2 * 0.012);
        if (L[6]) f *= Math.max(0.05, Math.min(1, dy / d + 0.12));
        r += f * L[5][0];
        g += f * L[5][1];
        b += f * L[5][2];
    }
    const m = 0.8 + 0.4 * arkNoise(x * 0.55, y * 0.55, z * 0.55);
    out.push(Math.min(1, c[0] * r * m), Math.min(1, c[1] * g * m), Math.min(1, c[2] * b * m));
}

function arkGrain() {
    if (ark.grain) return ark.grain;
    const S = 256,
        t = hqTex(S, S, (k) => {
            const D = k.createImageData(S, S),
                w = (v, n) => ((v % n) + n) % n,
                N = (x, y, n, s) => {
                    const X = Math.floor(x),
                        Y = Math.floor(y),
                        f = (q) => q * q * (3 - 2 * q),
                        a = f(x - X),
                        b = f(y - Y),
                        R = (i, j) => arkRnd(w(i, n), w(j, n), s);
                    return (
                        (R(X, Y) * (1 - a) + R(X + 1, Y) * a) * (1 - b) +
                        (R(X, Y + 1) * (1 - a) + R(X + 1, Y + 1) * a) * b
                    );
                };
            for (let y = 0; y < S; y++)
                for (let x = 0; x < S; x++) {
                    let v = 0;
                    for (const [n, a] of [
                        [4, 0.36],
                        [8, 0.26],
                        [24, 0.18],
                        [64, 0.12],
                        [256, 0.08],
                    ])
                        v += a * N((x / S) * n, (y / S) * n, n, n);
                    v = 255 * Math.max(0, Math.min(1, 0.5 + (v - 0.5) * 1.7));
                    const i = (y * S + x) * 4;
                    D.data[i] = D.data[i + 1] = D.data[i + 2] = v;
                    D.data[i + 3] = 255;
                }
            k.putImageData(D, 0, 0);
        });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return (ark.grain = t);
}

function arkMat() {
    if (ark.mat) return ark.mat;
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }),
        G = { value: arkGrain() };
    m.onBeforeCompile = (sh) => {
        sh.uniforms.akG = G;
        sh.uniforms.akL = cmr.uL;
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vAk;')
            .replace('#include <fog_vertex>', '#include <fog_vertex>\nvAk = position;');
        sh.fragmentShader = sh.fragmentShader
            .replace(
                '#include <common>',
                '#include <common>\nvarying vec3 vAk; uniform sampler2D akG; uniform vec3 akL;'
            )
            .replace(
                '#include <fog_fragment>',
                '#include <fog_fragment>\n{ vec2 q = vec2(vAk.x + vAk.z * 0.31, vAk.z - vAk.x * 0.31 + vAk.y * 1.07); if (gl_FragColor.r < 0.94 && vAk.z > 127.9 && abs(vAk.x - 55.0) < 34.7 && vAk.y < -47.5) { float lb = 0.72 + 0.40 * exp(-pow((mod(vAk.z, 8.6) - 4.3) / 2.6, 2.0)); gl_FragColor.rgb = min(gl_FragColor.rgb * akL * mix(1.0, lb, clamp((akL.x + akL.y + akL.z - 3.0) / 3.0, 0.0, 1.0)), vec3(0.93)); } if (gl_FragColor.r < 0.94) gl_FragColor.rgb *= 0.62 + 0.50 * texture2D(akG, q * 0.21).r + 0.26 * texture2D(akG, q.yx * 0.83).r; }'
            );
    };
    return (ark.mat = m);
}

function arkCap(fn, lamps, amb) {
    const g = hgrCapture(fn, { ark: { lamps: lamps, amb: amb }, spots: [], unlit: false, floorY: AK.y1 });
    g.traverse((m) => {
        if (!m.isMesh) return;
        m.raycast = () => {};
        if (m.material.blending !== THREE.AdditiveBlending) {
            m.material.dispose();
            m.material = arkMat();
        }
    });
    g.userData.hqKeep = true;
    return g;
}

function arkPut(x, z, yaw, fn) {
    const c = Math.cos(yaw),
        s = Math.sin(yaw),
        X = AK.x + x;
    hgr.xf = (p) => [X + p[0] * c + p[2] * s, AK.y1 + p[1], z - p[0] * s + p[2] * c];
    try {
        fn();
    } finally {
        hgr.xf = null;
    }
}

function arkObsAt(x, z, yaw, x0, z0, x1, z1) {
    const c = Math.cos(yaw),
        s = Math.sin(yaw),
        P = [
            [x0, z0],
            [x1, z0],
            [x0, z1],
            [x1, z1],
        ].map((q) => [x + q[0] * c + q[1] * s, z - q[0] * s + q[1] * c]);
    ark.obs.push([
        Math.min(...P.map((q) => q[0])),
        Math.min(...P.map((q) => q[1])),
        Math.max(...P.map((q) => q[0])),
        Math.max(...P.map((q) => q[1])),
    ]);
}
const AKC = {
    floor: 0xc9b892,
    wall: 0x8a8276,
    rock: 0x8d8270,
    dark: 0x35332f,
    metal: 0x4c4a45,
    steel: 0x77736a,
    or: 0xa8521e,
    orD: 0x6e3412,
    glow: 0xfff2b0,
    wood: 0x6f5238,
    cloth: 0x4a4640,
    white: 0xd8d2c2,
};
const AKL = {
    y: [1.0, 0.83, 0.52],
    w: [1.0, 0.9, 0.7],
    c: [0.55, 0.8, 1.0],
    r: [1.0, 0.25, 0.12],
    b: [0.35, 0.6, 0.95],
};
