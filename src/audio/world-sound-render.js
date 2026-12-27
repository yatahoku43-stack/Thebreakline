// ---------- 作り置き ----------
function snxNoise(ctx) {
    const L = Math.floor(ctx.sampleRate * 2),
        b = ctx.createBuffer(1, L, ctx.sampleRate),
        d = b.getChannelData(0);
    for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
    return b;
}
function snxPart(ctx, out, p, nz, at, kf, kg, side) {
    if (p.wd && !side && ctx.destination.channelCount > 1) {
        const m = ctx.createChannelMerger(2);
        m.connect(out);
        for (const c of [0, 1]) {
            const g = ctx.createGain();
            g.connect(m, 0, c);
            snxPart(ctx, g, p, nz, at + Math.random() * 0.004, kf, kg * (0.8 + Math.random() * 0.4), 1);
        }
        return;
    }
    const g = ctx.createGain(),
        v = p.g * kg,
        end = at + p.d;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(v, at + (p.a || 0.0008));
    g.gain.exponentialRampToValueAtTime(Math.max(0.0004, v * 0.022), at + p.d * 0.86);
    g.gain.linearRampToValueAtTime(0, end);
    g.connect(out);
    if (p.m) {
        p.m.forEach((f, i) => {
            const o = ctx.createOscillator(),
                q = ctx.createGain(),
                e = at + p.d * (1 - (i * 0.55) / p.m.length);
            o.frequency.value = f * kf * (0.985 + Math.random() * 0.03);
            q.gain.setValueAtTime(1 / (1 + i * 0.35), at);
            q.gain.exponentialRampToValueAtTime(0.001, e);
            o.connect(q);
            q.connect(g);
            o.start(at);
            o.stop(end);
        });
        return;
    }
    let s;
    const f0 = p.f0 * kf,
        f1 = Math.max(20, (p.f1 || p.f0) * kf);
    if (p.n) {
        s = ctx.createBufferSource();
        s.buffer = nz;
        s.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = p.n;
        f.Q.value = p.q || 0.7;
        f.frequency.setValueAtTime(Math.min(18000, f0), at);
        f.frequency.exponentialRampToValueAtTime(Math.min(18000, f1), end);
        s.connect(f);
        f.connect(g);
        s.start(at, Math.random() * 1.8);
    } else {
        s = ctx.createOscillator();
        s.type = p.w || 'sine';
        s.frequency.setValueAtTime(f0, at);
        s.frequency.exponentialRampToValueAtTime(f1, end);
        s.connect(g);
        s.start(at);
    }
    s.stop(end + 0.005);
}
function snxOffline(sec, fill, ch, half) {
    // half: こもった音は、半分の細かさ(24kHz)で作ってメモリを減らす
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext,
        full = gunAudio.ctx.sampleRate;
    if (!C) return Promise.reject(new Error('OfflineAudioContext なし'));
    const mk = (sr) => new C(ch || 1, Math.ceil(sec * sr), sr);
    let c;
    if (half)
        try {
            c = mk(half > 1 ? half : 24000);
        } catch (e) {}
    if (!c) c = mk(full);
    fill(c);
    return new Promise((ok, ng) => {
        c.oncomplete = (e) => ok(e.renderedBuffer);
        const r = c.startRendering();
        if (r && r.then) r.then(ok, ng);
    });
}
function snxRender(name) {
    const D = SNX_DEF[name];
    return snxOffline(
        D.dur,
        (c) => {
            const nz = SNX.nz || (SNX.nz = snxNoise(c)),
                inp = c.createGain();
            let tail = inp;
            if (D.drv) {
                const sh = c.createWaveShaper(),
                    n = 1024,
                    cv = new Float32Array(n);
                for (let i = 0; i < n; i++) cv[i] = Math.tanh(((i / (n - 1)) * 2 - 1) * 2.2);
                sh.curve = cv;
                inp.gain.value = D.drv * 0.34;
                inp.connect(sh);
                tail = sh;
            }
            tail.connect(c.destination);
            const vf = 0.96 + Math.random() * 0.08;
            for (const p of D.parts) {
                const N = p.gr || 1;
                for (let i = 0; i < N; i++) {
                    const u = p.gr ? Math.random() : 0,
                        jf = p.gr ? 1 + (Math.random() - 0.5) * 2 * (p.jf || 0.25) : 0.98 + Math.random() * 0.04;
                    snxPart(
                        c,
                        inp,
                        p,
                        nz,
                        0.001 + (p.t || 0) * (p.gr ? 1 : 0.94 + Math.random() * 0.12) + u * (p.s || 0),
                        vf * jf,
                        p.gr ? (0.4 + Math.random() * 0.6) * (p.fade ? 1 - u * 0.75 : 1) : 0.92 + Math.random() * 0.16
                    );
                }
            }
            if (D.bird) {
                const b = 2600 + Math.random() * 1800,
                    n = 3 + ((Math.random() * 4) | 0);
                for (let i = 0; i < n; i++)
                    snxPart(
                        c,
                        inp,
                        {
                            f0: b * (0.9 + Math.random() * 0.4),
                            f1: b * (0.8 + Math.random() * 0.7),
                            a: 0.015,
                            d: 0.05 + Math.random() * 0.07,
                            g: 0.6,
                        },
                        nz,
                        0.01 + i * (0.09 + Math.random() * 0.03),
                        1,
                        1
                    );
            }
        },
        D.st ? 2 : 1,
        D.lo
    ).then((b) => {
        let pk = 1e-5;
        const E = [];
        for (let c = 0; c < b.numberOfChannels; c++) E.push(b.getChannelData(c));
        for (const d of E)
            for (let i = 0; i < d.length; i++) {
                const a = Math.abs(d[i]);
                if (a > pk) pk = a;
            }
        const k = 0.92 / pk;
        for (const d of E) {
            const F = Math.min(d.length, 220);
            for (let i = 0; i < d.length; i++) d[i] *= k;
            for (let i = 0; i < F; i++) d[d.length - 1 - i] *= i / F;
        }
        (SNX.buf[name] = SNX.buf[name] || []).push(b);
    });
}
function snxRenderBed(name) {
    // 12秒。つなぎ目が分からないように、終わりを始まりへ重ねる
    const L = 12,
        X = 1.5;
    return snxOffline(
        L + X,
        (c) => {
            const nz = SNX.nz || (SNX.nz = snxNoise(c)),
                W = (Math.PI * 2) / L;
            for (const [type, f, q, g, dep] of SNX_BED[name]) {
                const s = c.createBufferSource(),
                    fl = c.createBiquadFilter(),
                    a = c.createGain();
                s.buffer = nz;
                s.loop = true;
                fl.type = type;
                fl.Q.value = q;
                const N = 90,
                    cv = new Float32Array(N + 1),
                    cf = new Float32Array(N + 1);
                for (let i = 0; i <= N; i++) {
                    const t = (i / N) * (L + X),
                        w = 0.5 + 0.28 * Math.sin(W * 2 * t + f) + 0.22 * Math.sin(W * 3 * t + f * 2);
                    cv[i] = g * (1 - dep + dep * w);
                    cf[i] = f * (0.8 + 0.45 * w);
                }
                a.gain.setValueCurveAtTime(cv, 0, L + X);
                fl.frequency.setValueCurveAtTime(cf, 0, L + X);
                s.connect(fl);
                fl.connect(a);
                a.connect(c.destination);
                s.start(0);
            }
            if (name === 'hum')
                for (const [f, g, w] of [
                    [100, 0.3, 'sawtooth'],
                    [200, 0.16, 'sine'],
                    [300, 0.07, 'sine'],
                    [1200, 0.012, 'sawtooth'],
                    [4000, 0.01, 'sine'],
                ]) {
                    const o = c.createOscillator(),
                        a = c.createGain();
                    o.type = w;
                    o.frequency.value = f;
                    a.gain.value = g;
                    o.connect(a);
                    a.connect(c.destination);
                    o.start(0);
                }
        },
        1,
        name !== 'leaves'
    ).then((b) => {
        const sr = b.sampleRate,
            n = (L * sr) | 0,
            x = (X * sr) | 0,
            d = b.getChannelData(0),
            o = gunAudio.ctx.createBuffer(1, n, sr),
            e = o.getChannelData(0);
        let pk = 1e-5;
        for (let i = 0; i < n; i++) {
            const u = i / x;
            e[i] = i < x ? d[i] * Math.sin((u * Math.PI) / 2) + d[n + i] * Math.cos((u * Math.PI) / 2) : d[i];
            pk = Math.max(pk, Math.abs(e[i]));
        }
        for (let i = 0; i < n; i++) e[i] /= pk;
        SNX.buf['bed_' + name] = [o];
    });
}
function snxBuildAll() {
    // 1つずつ順番に(まとめて作ると、始まりが重くなる)
    if (SNX.on) return;
    SNX.on = true;
    const few = blHasTouch();
    if (few)
        for (const n in SNX_DEF) {
            const D = SNX_DEF[n];
            D.k = Math.min(D.k || 2, /^s_/.test(n) ? 3 : 2);
            if (/^g_/.test(n)) D.lo = 32000;
        } // スマホは種類と細かさを減らす
    const names = Object.keys(SNX_DEF).filter((n) => !/^[at]_/.test(n) || n === 'a_buzz'),
        jobs = []; // 場所ごとの物(t_・a_)は snxPlaceLoad が、その場所の分だけ作る
    for (let r = 0; r < 5; r++) for (const n of names) if (r < (SNX_DEF[n].k || 2)) jobs.push(n);
    const next = () => {
        const n = jobs.shift();
        if (!n) {
            SNX.ready = (SNX.ready || 0) + 1;
            return;
        }
        snxRender(n)
            .catch((e) => {
                if (!SNX.err) {
                    SNX.err = String(e);
                    console.warn('効果音の作り置き', n, e);
                }
            })
            .then(() => setTimeout(next, 4));
    };
    next();
    next(); // 2列
}

// ---------- 道 ----------
function snxIR(ctx, E) {
    const sr = ctx.sampleRate,
        n = Math.ceil(E.sec * sr),
        b = ctx.createBuffer(2, n, sr),
        k = 1 - Math.exp((-2 * Math.PI * E.lp) / sr),
        pre = Math.floor(E.taps[0][0] * 0.6 * sr);
    for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c);
        let y = 0,
            z = 0;
        for (let i = pre; i < n; i++) {
            const t = i / n;
            d[i] =
                (Math.random() * 2 - 1) * Math.exp(-E.dec * t) * E.tail * 0.35 * Math.min(1, (i - pre) / (0.02 * sr));
        }
        for (const [t, g] of E.taps) {
            const s = Math.floor(t * (c ? 1.07 : 1) * sr),
                L = Math.floor(0.01 * sr);
            for (let i = 0; i < L && s + i < n; i++)
                d[s + i] += (Math.random() * 2 - 1) * g * Math.exp((-4 * i) / L) * 2.2;
        }
        for (let i = 0; i < n; i++) {
            y += (d[i] - y) * k * (1 - (0.6 * i) / n);
            z += (y - z) * 0.7;
            d[i] = z;
        } // 後ろほどこもる
    }
    return b;
}
function snxInit(A) {
    const c = A.ctx,
        bus = (A.bus = c.createGain()),
        dry = (A.dry = c.createGain()),
        comp = c.createDynamicsCompressor(),
        post = c.createGain(),
        hp = c.createBiquadFilter(),
        conv = c.createConvolver(),
        wet = c.createGain(),
        pre = c.createGain(),
        lim = c.createWaveShaper();
    comp.threshold.value = -9;
    comp.knee.value = 8;
    comp.ratio.value = 9;
    comp.attack.value = 0.002;
    comp.release.value = 0.14;
    post.gain.value = 0.92;
    {
        const n = 2048,
            cv = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const x = ((i / (n - 1)) * 2 - 1) * 2,
                a = Math.abs(x);
            cv[i] = a < 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28));
        }
        lim.curve = cv;
    }
    pre.gain.value = 0.5; // 0.7を超えた分だけ丸める(音割れしない)
    hp.type = 'highpass';
    hp.frequency.value = 160;
    wet.gain.value = 0;
    bus.connect(comp);
    dry.connect(comp);
    SNX.muf = c.createBiquadFilter();
    SNX.muf.type = 'lowpass';
    SNX.muf.Q.value = 0.3;
    SNX.muf.frequency.value = Math.min(20000, c.sampleRate * 0.45);
    comp.connect(SNX.muf);
    SNX.muf.connect(post);
    post.connect(pre);
    pre.connect(lim);
    lim.connect(A.masterGain);
    bus.connect(hp);
    hp.connect(conv);
    conv.connect(wet);
    wet.connect(comp);
    Object.assign(SNX, { send: hp, conv, wet, comp });
}
