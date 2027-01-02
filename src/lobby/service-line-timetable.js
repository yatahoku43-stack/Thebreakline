function trnS(t) {
    const a = 12,
        v = ST.S / (ST.ride - a),
        T = ST.ride;
    return t <= 0
        ? 0
        : t >= T
          ? ST.S
          : t < a
            ? (v * t * t) / (2 * a)
            : t > T - a
              ? ST.S - (v * (T - t) * (T - t)) / (2 * a)
              : v * (t - a / 2);
}

function trnV(t) {
    const a = 12,
        v = ST.S / (ST.ride - a);
    return t <= 0 || t >= ST.ride ? 0 : v * Math.min(1, t / a, (ST.ride - t) / a);
}

function trnT(l) {
    const c = ST.cyc;
    return trnHold(l, (((fsvNow() / 1000 + (window.__trnDt || 0) - (l * c) / 2) % c) + c) % c);
}

function trnAtO(t) {
    const c = ST.cyc;
    return t < ST.ride ? trnS(t) : t >= c - 30 ? 0 : t >= c - 42 ? trnS(ST.ride - (c - 30 - t)) - ST.S : null;
}

function trnAtD(t) {
    return t < ST.ride ? trnS(t) - ST.S : t < ST.ride + 22 ? 0 : t < ST.ride + 34 ? trnS(t - ST.ride - 22) : null;
}

function trnDo(t, a, b) {
    const k = Math.max(0, Math.min(1, (t - a) / 1.1, (b - t) / 1.1));
    return k * k * (3 - 2 * k);
}

function trnDoorO(t) {
    return trnDo(t, ST.cyc - 28.6, ST.cyc - 1.6);
}

function trnDoorD(t) {
    return trnDo(t, ST.ride + 1.2, ST.ride + 20);
}

function trnOrg(l) {
    return l ? 'B' : 'A';
}

function trnDst(l) {
    return l ? 'A' : 'B';
}

function trnOpen(l, st) {
    return st === trnOrg(l) ? trnDoorO(trn.t[l]) : trnDoorD(trn.t[l]);
}

function trnIn(p, k) {
    if (p.y > -46) return null;
    const dx = p.x - AK.x,
        l = dx > 0 ? 0 : 1;
    if (Math.abs(Math.abs(dx) - ST.tx) > 1.62 + (k || 0)) return null;
    for (const st of ['A', 'B'])
        if (Math.abs(p.y - AK.y1 - ST[st].h - 0.3) < 1.3 && Math.abs(p.z - ST[st].zc) < 26) return { l: l, st: st };
    return null;
}

function trnZone(p) {
    return p.y > -46 ? '' : p.y > -54.5 ? 'A' : p.z < 24.2 ? 'B' : 'H';
}

function trnWalk(a, z, h) {
    const q = Math.abs(a),
        l = a > 0 ? 0 : 1;
    if (q < ST.hw - 0.5 || q > ST.tx + 1.4) return false;
    for (const st of ['A', 'B']) {
        const S = ST[st],
            d = h - S.h,
            u = z - S.zc;
        if (d < -0.5 || d > 3 || Math.abs(u) > 25.6) continue;
        if (q > ST.tx - 1.36 && q < ST.tx + 1.36) return true;
        if (q <= ST.tx - 1.3 && trnOpen(l, st) > 0.7)
            for (const k of trnDoorZ(0)) if (Math.abs(u - k) < 0.78) return true;
    }
    return false;
}

function trnFloorY(x, z, h) {
    const st = h > 11 ? 'A' : h > 5.5 && z < ST.esc[0] ? 'B' : null;
    return st ? ST[st].h : null;
}

function trnCeil(p) {
    const Y = AK.y1,
        h = p.y - Y;
    if (trnIn(p)) return Y + (h > 11 ? 14 : 8) + 0.58;
    if (h > 9.6 && p.z > 30) return Y + 14 + 1.9;
    if (p.z < ST.esc[0]) return Y + 8 + 1.9;
    if (p.z < 24.4) return Y + 8 * (1 - (p.z - ST.esc[0]) / (ST.esc[1] - ST.esc[0])) + 1.5;
    if (p.z < 36.9) return Y + 2.7;
    return p.z < 40.2 && Math.abs(p.x - AK.x) > 1.5 ? Y + 0.75 : null;
}

function trnSnd(kind, pos, range, vol) {
    const p = player.position,
        k = (vol || 1) * Math.max(0, 1 - Math.hypot(p.x - pos.x, p.y - pos.y, p.z - pos.z) / (range || 40));
    if (k <= 0.02) return;
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime,
            out = gunAudio.destination,
            E = (g, t, a, d, v) => {
                g.gain.setValueAtTime(0.0001, now + t);
                g.gain.linearRampToValueAtTime(v * k, now + t + a);
                g.gain.exponentialRampToValueAtTime(0.0001, now + t + d);
            };
        const tone = (ty, f0, f1, t, d, v, a) => {
            const o = ctx.createOscillator(),
                g = ctx.createGain();
            o.type = ty;
            o.frequency.setValueAtTime(f0, now + t);
            if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, now + t + d);
            E(g, t, a || 0.006, d, v);
            o.connect(g);
            g.connect(out);
            o.start(now + t);
            o.stop(now + t + d + 0.05);
        };
        const noise = (ty, f0, f1, q, t, a, d, v) => {
            const n = Math.floor(ctx.sampleRate * d),
                b = ctx.createBuffer(1, n, ctx.sampleRate),
                c = b.getChannelData(0);
            for (let i = 0; i < n; i++) c[i] = Math.random() * 2 - 1;
            const s = ctx.createBufferSource(),
                f = ctx.createBiquadFilter(),
                g = ctx.createGain();
            s.buffer = b;
            f.type = ty;
            f.Q.value = q;
            f.frequency.setValueAtTime(f0, now + t);
            f.frequency.exponentialRampToValueAtTime(f1, now + t + d);
            E(g, t, a, d, v);
            s.connect(f);
            f.connect(g);
            g.connect(out);
            s.start(now + t);
        };
        if (kind === 'say') {
            [
                [784, 0],
                [988, 0.22],
                [1175, 0.44],
                [1568, 0.7],
            ].forEach(([f, t]) => {
                tone('sine', f, f, t, 1.3, 0.1);
                tone('sine', f * 2, f * 2, t, 0.6, 0.025);
            });
        } else if (kind === 'mel') {
            const N = [
                [659, 0],
                [784, 0.2],
                [988, 0.4],
                [880, 0.6],
                [784, 0.8],
                [988, 1.0],
                [1175, 1.2],
                [1319, 1.5],
                [1175, 1.8],
                [988, 2.0],
                [1319, 2.25],
            ];
            for (const [f, t] of N) {
                tone('triangle', f, f, t, 0.9, 0.11);
                tone('sine', f * 2, f * 2, t, 0.5, 0.04);
                tone('sine', f / 2, f / 2, t, 0.7, 0.05);
            }
        } else if (kind === 'chime') {
            for (const t of [0, 0.42, 0.84]) {
                tone('sine', 1319, 1319, t, 0.34, 0.11);
                tone('sine', 1047, 1047, t + 0.18, 0.4, 0.11);
            }
        } else if (kind === 'open') {
            noise('bandpass', 3800, 1800, 0.8, 0, 0.01, 0.55, 0.34);
            noise('lowpass', 420, 260, 0.9, 0.15, 0.06, 0.95, 0.42);
            tone('sine', 92, 48, 1.02, 0.16, 0.34);
            noise('bandpass', 950, 700, 1.2, 1.02, 0.002, 0.08, 0.5);
        } else if (kind === 'shut') {
            noise('lowpass', 380, 300, 0.9, 0, 0.06, 1.0, 0.4);
            tone('sine', 110, 42, 1.0, 0.24, 0.55);
            noise('bandpass', 1100, 600, 1, 1.0, 0.002, 0.13, 0.9);
            noise('highpass', 4200, 2600, 0.7, 1.1, 0.01, 0.5, 0.18);
        } else if (kind === 'joint') {
            for (const t of [0, 0.085]) {
                noise('lowpass', 520, 130, 1, t, 0.002, 0.13, 0.55);
                tone('sine', 88, 46, t, 0.11, 0.3);
            }
        } else if (kind === 'brake') {
            noise('bandpass', 2700, 1900, 9, 0, 0.9, 3.4, 0.16);
            tone('sine', 2350, 1750, 0.6, 2.6, 0.012, 0.8);
            noise('lowpass', 300, 90, 0.8, 0, 0.3, 4.2, 0.35);
        } else if (kind === 'psh') {
            noise('highpass', 3200, 1700, 0.6, 0, 0.01, 1.1, 0.26);
        } else if (kind === 'blast') {
            noise('lowpass', 170, 260, 1.2, 0, 0.3, 3.6, 1.1);
            tone('sawtooth', 41, 47, 0, 3.2, 0.14, 0.3);
            tone('sine', 66, 27, 3.1, 0.9, 0.6);
            for (let i = 0; i < 5; i++) {
                tone('square', 620, 620, i * 0.62, 0.28, 0.035);
                tone('square', 470, 470, i * 0.62 + 0.31, 0.28, 0.035);
            }
        } else if (kind === 'horn') {
            for (const f of [277, 349, 415]) {
                tone('sawtooth', f, f * 0.995, 0, 1.3, 0.045, 0.05);
            }
        } else if (kind === 'flap') {
            tone('sine', 1760, 1760, 0, 0.13, 0.12);
            tone('sine', 2217, 2217, 0.1, 0.2, 0.12);
            noise('bandpass', 900, 500, 1, 0.12, 0.005, 0.18, 0.5);
        }
    } catch (e) {}
}

function trnHum(v, s) {
    let H = trn.hum;
    if (v < 0.01) {
        if (H) {
            try {
                const t = gunAudio.ctx.currentTime;
                H.g.gain.setTargetAtTime(0, t, 0.15);
                for (const o of H.src) o.stop(t + 0.9);
            } catch (e) {}
            trn.hum = null;
        }
        return;
    }
    try {
        gunAudio.init();
        const c = gunAudio.ctx,
            t = c.currentTime;
        if (c.state !== 'running') return;
        if (!H) {
            const n = c.sampleRate * 3,
                b = c.createBuffer(1, n, c.sampleRate),
                d = b.getChannelData(0);
            let w = 0;
            for (let i = 0; i < n; i++) {
                w = w * 0.94 + (Math.random() * 2 - 1) * 0.3;
                d[i] = w * Math.min(1, i / 9000, (n - i) / 9000) + (i < 9000 || n - i < 9000 ? 0 : 0);
            }
            const s1 = c.createBufferSource(),
                f = c.createBiquadFilter(),
                g = c.createGain(),
                o = c.createOscillator(),
                og = c.createGain(),
                o2 = c.createOscillator(),
                of = c.createBiquadFilter();
            s1.buffer = b;
            s1.loop = true;
            f.type = 'lowpass';
            o.type = 'sawtooth';
            o2.type = 'sine';
            of.type = 'lowpass';
            of.frequency.value = 900;
            g.gain.value = 0;
            og.gain.value = 0;
            s1.connect(f);
            f.connect(g);
            o.connect(of);
            o2.connect(of);
            of.connect(og);
            og.connect(g);
            g.connect(gunAudio.destination);
            s1.start();
            o.start();
            o2.start();
            H = trn.hum = { g: g, f: f, og: og, o: o, o2: o2, src: [s1, o, o2] };
        }
        H.g.gain.setTargetAtTime(v, t, 0.12);
        H.f.frequency.setTargetAtTime(160 + s * 34, t, 0.15);
        const m = s < 9 ? 190 + (s % 3) * 95 : 90 + s * 13;
        H.o.frequency.setTargetAtTime(m, t, 0.05);
        H.o2.frequency.setTargetAtTime(m * 2.01, t, 0.05);
        H.og.gain.setTargetAtTime(s < 0.3 ? 0 : s < 9 ? 0.07 : 0.028, t, 0.1);
    } catch (e) {}
}

function trnSay(txt, who, quiet) {
    trn.sayH = false;
    let e = trn.say;
    if (!e) {
        e = trn.say = document.createElement('div');
        e.style.cssText =
            'position:fixed;left:50%;top:17%;transform:translateX(-50%);max-width:min(88vw,620px);padding:9px 16px 10px;background:rgba(10,15,21,.86);border-left:5px solid #d8742a;color:#eef4f8;font:600 15px/1.55 sans-serif;letter-spacing:.03em;pointer-events:none;z-index:40;transition:opacity .35s;opacity:0;border-radius:3px';
        document.body.appendChild(e);
    }
    e.textContent = '';
    const b = document.createElement('div');
    b.textContent = who;
    b.style.cssText = 'color:#ff9a55;font:800 11px sans-serif;letter-spacing:.14em;margin-bottom:2px';
    e.appendChild(b);
    e.appendChild(document.createTextNode(txt));
    e.style.opacity = '1';
    trn.sayT = Math.max(4.5, txt.length * 0.17);
    if (!quiet) trnSnd('say', player.position, 40, 0.8);
    trn.voiceAt = quiet ? 0.15 : 1.35;
    trn.voiceTx = txt;
}

function trnVoice(txt) {
    try {
        const S = window.speechSynthesis,
            v = getSfxVolumeGain();
        if (!S || !(v > 0)) return;
        const L = S.getVoices().filter((q) => /^ja/i.test(q.lang) && q.localService);
        if (!L.length) return;
        const u = new SpeechSynthesisUtterance(
            txt
                .replace(/連絡口/g, 'れんらくぐち')
                .replace(/管理局/g, 'かんりきょく')
                .replace(/行き/g, 'ゆき')
        );
        u.voice = L.find((q) => /kyoko|o-ren|haruka|nanami/i.test(q.name)) || L[0];
        u.lang = 'ja-JP';
        u.rate = 1.02;
        u.pitch = 1.05;
        u.volume = Math.min(1, v * 0.8);
        S.cancel();
        S.speak(u);
        trn.spk = true;
    } catch (e) {}
}

function trnHush() {
    trn.sayT = 0;
    trn.voiceTx = '';
    if (trn.say) trn.say.style.opacity = '0';
    if (trn.spk) {
        trn.spk = false;
        try {
            speechSynthesis.cancel();
        } catch (e) {}
    }
}

function trnEvents(l, me, zone) {
    const t = trn.t[l],
        p0 = trn.pt[l];
    trn.pt[l] = t;
    if (p0 === null) return;
    const hit = (k) => (t < p0 ? k > p0 || k <= t : p0 < k && k <= t);
    if (t < p0 ? t + ST.cyc - p0 > 3 : t - p0 > 3) return;
    const O = trnOrg(l),
        D = trnDst(l),
        N = l + 1 + '番線',
        to = ST[D].name,
        C = ST.cyc,
        X = trn.tr[l] && trn.tr[l].x,
        at = (st) => ({
            x: X,
            y: AK.y1 + ST[st].h + 1,
            z: Math.max(ST[st].zc - 20, Math.min(ST[st].zc + 20, player.position.z)),
        }),
        say = (a, q) => trnSay(a, '駅の放送', q),
        inn = (a, q) => trnSay(a, '車内放送', q),
        mine = me && me.l === l;
    if (zone === O && !(mine && t < ST.ride)) {
        if (hit(C - 55)) say('まもなく、' + N + 'に、' + to + '行きがまいります。黄色い線の内側で、お待ちください。');
        if (hit(C - 41)) trnSnd('horn', { x: X, y: AK.y1 + ST[O].h + 1, z: ST[O].zc }, 90, 0.9);
        if (hit(C - 34)) trnSnd('brake', at(O), 46);
        if (hit(C - 30)) trnSnd('psh', at(O), 24);
        if (hit(C - 28.6)) {
            trnSnd('chime', at(O), 22);
            trnSnd('open', at(O), 26);
        }
        if (hit(C - 26)) say(N + 'の電車は、' + to + '行きです。発車まで、しばらくお待ちください。', true);
        if (hit(C - 9)) trnSnd('mel', at(O), 50);
        if (hit(C - 5.6)) say('ドアが閉まります。ご注意ください。', true);
        if (hit(C - 3.6)) trnSnd('chime', at(O), 22);
        if (hit(C - 2.7)) trnSnd('shut', at(O), 26);
    }
    if (zone === D && !(mine && t < ST.ride - 2)) {
        if (hit(44) && !mine) say('まもなく、' + N + 'に、電車がまいります。黄色い線の内側へ、お下がりください。');
        if (hit(56)) trnSnd('brake', at(D), 46);
        if (hit(ST.ride)) trnSnd('psh', at(D), 24);
        if (hit(ST.ride + 1.2)) {
            trnSnd('chime', at(D), 22);
            trnSnd('open', at(D), 26);
        }
        if (hit(ST.ride + 2.6)) say(to + '、' + to + 'です。ご乗車、ありがとうございました。', true);
        if (hit(ST.ride + 12)) say('この電車は、回送です。ご乗車には、なれません。', true);
        if (hit(ST.ride + 18)) trnSnd('chime', at(D), 22);
        if (hit(ST.ride + 18.9)) trnSnd('shut', at(D), 26);
    }
    if (mine && t < ST.ride) {
        if (hit(4)) inn('ご乗車、ありがとうございます。この電車は、' + to + '行きです。');
        const tb = trnBlastT(l);
        if (!l && hit(tb - 7))
            inn('これより、管理区域に入ります。この先で見たものは、外では話さないでください。', true);
        if (hit(tb - 4.6)) {
            trnSnd('blast', player.position, 50, 0.9);
            trn.dim = 1.1;
        }
        if (hit(47)) inn('まもなく、' + to + 'です。お出口は、右側です。');
        if (hit(55)) trnSnd('brake', player.position, 40, 0.8);
    }
}

function trnRoute(l, t) {
    return l ? ST.S - trnS(t) : trnS(t);
}

function trnModZ(k) {
    return ST.A.z1 + k * ST.mod;
}

function trnBlastT(l) {
    const r = trnModZ(ST.blast) - ST.A.zc,
        d = l ? ST.S - r : r;
    return d / (ST.S / (ST.ride - 12)) + 6;
}

function trnBoards(g, st, L) {
    for (const l of [0, 1]) {
        const c = document.createElement('canvas');
        c.width = 640;
        c.height = 192;
        const b = (trn.bd[st + l] = { c: c.getContext('2d'), t: new THREE.CanvasTexture(c), k: '' });
        b.t.anisotropy = 4;
        const M = hqMat({ map: b.t });
        for (const [z, ry] of L)
            hqAdd(g, new THREE.PlaneGeometry(2.5, 0.75), M, AK.x + (l ? -1.5 : 1.5), AK.y1 + 2.85, z).rotation.y = ry;
        for (let i = 0; i < L.length; i += 2) {
            const x = AK.x + (l ? -1.5 : 1.5),
                z = (L[i][0] + L[i + 1][0]) / 2;
            hqAdd(g, new THREE.BoxGeometry(2.62, 0.86, 0.016), hqMat({ color: 0x1b2128 }), x, AK.y1 + 2.85, z);
            for (const q of [-0.9, 0.9])
                hqAdd(g, new THREE.BoxGeometry(0.03, 2.4, 0.03), hqMat({ color: 0x252a31 }), x + q, AK.y1 + 4.45, z);
        }
    }
}

function trnHm(ms) {
    const d = new Date(ms + 9 * 3600e3);
    return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
}

function trnBoardDraw(st, l) {
    const b = trn.bd[st + l];
    if (!b) return;
    const t = trn.t[l],
        now = fsvNow() + (window.__trnDt || 0) * 1000,
        C = ST.cyc,
        org = trnOrg(l) === st,
        next = now + (C - t) * 1000,
        bl = Math.floor(now / 600) % 2,
        rows = [];
    if (org) {
        const s =
            t >= C - 5.6
                ? bl
                    ? '発車します'
                    : ''
                : t >= C - 30
                  ? '停車中'
                  : t >= C - 55
                    ? bl
                        ? 'まもなく'
                        : ''
                    : 'あと' + Math.ceil((C - t) / 10) * 10 + '秒';
        rows.push(
            [trnHm(next + 500), s, t >= C - 55 ? '#ff7a3a' : '#7dff9a'],
            [trnHm(next + C * 1000 + 500), '', '#7dff9a']
        );
    } else {
        const a = t < ST.ride ? now + (ST.ride - t) * 1000 : next + ST.ride * 1000,
            s = t >= ST.ride && t < ST.ride + 21 ? '到着' : t > 44 && t < ST.ride ? (bl ? 'まもなく' : '') : '';
        rows.push([trnHm(a + 500), s, '#ffc24a'], [trnHm(a + C * 1000 + 500), '', '#ffc24a']);
    }
    const k = JSON.stringify(rows);
    if (k === b.k) return;
    b.k = k;
    const c = b.c;
    c.fillStyle = '#07090c';
    c.fillRect(0, 0, 640, 192);
    c.fillStyle = '#d8742a';
    c.fillRect(0, 0, 640, 50);
    c.fillStyle = '#fff';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = '800 32px sans-serif';
    c.fillText(l + 1 + '番線', 16, 27);
    c.textAlign = 'right';
    c.font = '700 24px sans-serif';
    c.fillText(org ? '発車のご案内' : '到着のご案内', 624, 27);
    rows.forEach((r, i) => {
        const y = 88 + i * 66;
        c.textAlign = 'left';
        c.fillStyle = r[2];
        c.font = '700 46px monospace';
        c.fillText(r[0], 16, y);
        c.fillStyle = '#ffb765';
        c.font = '700 40px sans-serif';
        c.fillText(org ? ST[trnDst(l)].name : '到着専用', 194, y);
        c.textAlign = 'right';
        c.fillStyle = r[2];
        c.font = '700 34px sans-serif';
        c.fillText(r[1], 624, y);
    });
    c.fillStyle = 'rgba(0,0,0,.28)';
    for (let y = 50; y < 192; y += 4) c.fillRect(0, y, 640, 1);
    b.t.needsUpdate = true;
}

function trnClock(g, x, y, z) {
    if (!trn.ck) {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        trn.ck = { c: c.getContext('2d'), t: new THREE.CanvasTexture(c), k: '' };
    }
    const M = hqMat({ map: trn.ck.t });
    for (const s of [-1, 1])
        hqAdd(g, new THREE.CircleGeometry(0.4, 36), M, x, y, z + s * 0.075).rotation.y = s < 0 ? Math.PI : 0;
    const r = hqAdd(g, new THREE.CylinderGeometry(0.44, 0.44, 0.14, 32), hqMat({ color: 0x1b2128 }), x, y, z);
    r.rotation.x = Math.PI / 2;
    hqAdd(g, new THREE.BoxGeometry(0.05, 2.2, 0.05), hqMat({ color: 0x252a31 }), x, y + 1.5, z);
}

function trnClockDraw() {
    const K = trn.ck;
    if (!K) return;
    const s = Math.floor((fsvNow() + (window.__trnDt || 0) * 1000) / 1000);
    if (K.k === s) return;
    K.k = s;
    const c = K.c,
        d = new Date(s * 1000 + 9 * 3600e3),
        a = d.getUTCSeconds(),
        m = d.getUTCMinutes() + a / 60,
        h = (d.getUTCHours() % 12) + m / 60,
        R = (v, n, l0, l1, w, col) => {
            const q = (v / n) * Math.PI * 2;
            c.strokeStyle = col;
            c.lineWidth = w;
            c.beginPath();
            c.moveTo(128 + Math.sin(q) * l0, 128 - Math.cos(q) * l0);
            c.lineTo(128 + Math.sin(q) * l1, 128 - Math.cos(q) * l1);
            c.stroke();
        };
    c.fillStyle = '#eaf2f8';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 60; i++) R(i, 60, i % 5 ? 112 : 98, 118, i % 5 ? 2.5 : 7, '#16202b');
    arkLogo(c, 'mark', 128, 82, 20, '#8b98a4');
    R(h, 12, -16, 62, 12, '#16202b');
    R(m, 60, -20, 94, 8, '#16202b');
    R(a, 60, -24, 100, 3, '#d8342a');
    c.fillStyle = '#16202b';
    c.beginPath();
    c.arc(128, 128, 8, 0, 7);
    c.fill();
    K.t.needsUpdate = true;
}

function trnLcd(l, st) {
    const K = trn.lcd,
        t = trn.t[l],
        run = t < ST.ride,
        to = ST[trnDst(l)].name,
        u = run ? trnS(t) / ST.S : t < ST.ride + 30 ? 1 : 0,
        k = l + (run ? 'r' : st) + Math.round(u * 60) + (t < ST.ride + 30 ? 'd' : 'o') + (run && t > 47 ? 'm' : '');
    if (k === K.k) return;
    K.k = k;
    const c = K.c;
    c.fillStyle = '#0d151d';
    c.fillRect(0, 0, 512, 96);
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillStyle = '#ff9a55';
    c.font = '700 20px sans-serif';
    c.fillText(run ? (t > 47 ? 'まもなく' : '次は') : t < ST.ride + 30 ? 'ただいま' : '行き先', 16, 24);
    c.fillStyle = '#eef4f8';
    c.font = '900 34px sans-serif';
    c.fillText(to, 110, 27);
    c.fillStyle = '#ff9a55';
    c.textAlign = 'right';
    c.font = '700 20px sans-serif';
    c.fillText('お出口 右側', 498, 26);
    c.fillStyle = '#33414d';
    c.fillRect(40, 66, 432, 8);
    c.fillStyle = '#d8742a';
    c.fillRect(40, 66, 432 * u, 8);
    for (const q of [0, 1]) {
        c.fillStyle = '#eef4f8';
        c.beginPath();
        c.arc(40 + 432 * q, 70, 9, 0, 7);
        c.fill();
    }
    c.fillStyle = '#ffd35a';
    c.beginPath();
    c.arc(40 + 432 * u, 70, 11, 0, 7);
    c.fill();
    K.t.needsUpdate = true;
}

const TRN_STEPS = [
    () => {
        trn.g.A = trnMake(ST.A.h, false, TRN_A);
        lobbyGroup.add(trn.g.A);
    },
    () => {
        for (const k of ['plain', 'steel']) trn.geo[k] = trnMake(0, true, TRN_MOD[k]);
    },
    () => {
        trn.g.B = trnMake(ST.B.h, false, TRN_B);
        lobbyGroup.add(trn.g.B);
    },
    () => trnBuildTrain(),
    () => {
        trn.g.G = trnMake(0, false, TRN_G);
        lobbyGroup.add(trn.g.G);
    },
    () => {
        for (const k of ['wide', 'bridge']) trn.geo[k] = trnMake(0, true, TRN_MOD[k]);
    },
    () => {
        const P = trn.pc;
        for (const k of ['blast', 'wcap']) P[k] = trnPiece(k);
        P.leaf = [-1, 1].map((s) => {
            const m = trnMake(0, true, {
                lamps: () => [arkL(-2, 3, -3, 0.9, 8, 'a'), arkL(2, 3, 3, 0.6, 8, 'a')],
                amb: [0.05, 0.05, 0.06],
                fn: () => {
                    arkB(0, -1.24, -0.45, s * 2.2, 3.7, 0.45, 0x59636d, { seg: 0.8 });
                    for (const f of [-1, 1]) {
                        arkB(0, -1.24, f * 0.45, s * 0.16, 3.7, f * 0.5, TC.or);
                        for (const y of [-0.9, 1.5])
                            arkB(s * 0.35, y, f * 0.45, s * 2.0, y + 1.9, f * 0.52, 0x4a535c, { seg: 0.8 });
                        arkB(s * 0.2, 1.05, f * 0.45, s * 2.2, 1.45, f * 0.54, TC.yel);
                    }
                },
            });
            m.userData.s = s;
            lobbyGroup.add(m);
            m.visible = false;
            return m;
        });
    },
    () => {
        trn.pc.cave = trnPiece('cave');
    },
    () => {
        for (let i = 0; i < 18; i++) trn.pool.push(trnSlot());
        for (const k of ['A0', 'A1', 'B0', 'B1']) {
            const s = [];
            for (let i = 0; i < 6; i++) s.push(trnSlot());
            trn['stub' + k] = s;
        }
    },
];
function trnPiece(k) {
    const g = trnMake(0, true, TRN_PIECE[k]);
    g.visible = false;
    lobbyGroup.add(g);
    return g;
}

function trnSlot() {
    const g = new THREE.Group();
    g.userData.hqKeep = g.userData.noCull = true;
    g.visible = false;
    lobbyGroup.add(g);
    return g;
}

function trnFill(g, type) {
    if (g.userData.ty === type) return;
    g.userData.ty = type;
    const L = [];
    trn.geo[type].traverse((m) => {
        if (m.isMesh) L.push(m);
    });
    while (g.children.length < L.length) {
        const q = new THREE.Mesh(L[0].geometry, L[0].material);
        q.raycast = () => {};
        q.userData.noMerge = true;
        g.add(q);
    }
    g.children.forEach((q, i) => {
        const m = L[i];
        q.visible = !!m;
        if (m) {
            q.geometry = m.geometry;
            q.material = m.material;
            q.renderOrder = m.renderOrder;
            q.frustumCulled = m.frustumCulled;
        }
    });
}

function trnBuildOne() {
    const f = TRN_STEPS[trn.built];
    if (!f) return false;
    trn.built++;
    try {
        f();
    } catch (e) {
        console.warn('駅を作れない', trn.built, e);
    }
    if (ark.haloMat) ark.haloMat.side = THREE.DoubleSide;
    return true;
}

function trnGroups() {
    return [trn.g.A, trn.g.B, trn.g.G]
        .concat(
            trn.tr.map((t) => t.g),
            trn.pool,
            trn.stubA0 || [],
            trn.stubA1 || [],
            trn.stubB0 || [],
            trn.stubB1 || [],
            trn.pc.blast,
            trn.pc.wcap,
            trn.pc.cave,
            trn.pc.leaf || []
        )
        .filter(Boolean);
}

function trnMove(from, to) {
    const a = ST[from],
        b = ST[to],
        dy = b.h - a.h,
        dz = b.zc - a.zc,
        p = player.position;
    p.y += dy;
    p.z += dz;
    if (lobbySeat.active && lobbySeat.seat && lobbySeat.seat.twin) {
        lobbySeat.seat = lobbySeat.seat.twin;
        lobbySeat.fromY += dy;
        lobbySeat.fromZ += dz;
    }
}

function trnOut(me) {
    const p = player.position;
    if (lobbySeat.active) lobbySeatClear();
    const S = ST[me.st],
        L = trnDoorZ(S.zc);
    p.z = L.reduce((a, b) => (Math.abs(b - p.z) < Math.abs(a - p.z) ? b : a));
    p.x = AK.x + (me.l ? -1 : 1) * (ST.hw - 1.1);
    p.y = AK.y1 + S.h;
    state.velocityY = 0;
}

function trnTick(dt) {
    if (!trn.built) {
        if (trn.tr.length === 0) return;
    }
    const p = player.position,
        zone = trnZone(p),
        deep = zone !== '',
        G = trn.g;
    trn.t[0] = trnT(0);
    trn.t[1] = trnT(1);
    let me = deep && trn.tr.length ? trnIn(p) : null;
    if (trn.sayT > 0 && (trn.sayT -= dt) <= 0 && trn.say) trn.say.style.opacity = '0';
    if (trn.voiceTx && (trn.voiceAt -= dt) <= 0) {
        const v = trn.voiceTx;
        trn.voiceTx = '';
        trnVoice(v);
    }
    if (!deep || (zone === 'H' && !trn.sayH)) {
        if (trn.say && trn.say.style.opacity !== '0') trnHush();
    }
    if (me) {
        const t = trn.t[me.l],
            O = trnOrg(me.l),
            D = trnDst(me.l);
        if (me.st === O && t >= ST.ride / 2 && t < ST.cyc - 42) {
            trnMove(O, D);
            me = trnIn(p) || me;
        }
        if ((me.st === D && t > ST.ride + 20) || (me.st === O && t >= ST.cyc - 42 && t < ST.cyc - 30)) {
            trnOut(me);
            if (me.st === D) lobbyDrinkToast('終点なので、電車を降りました');
            me = null;
        } else {
            const q = Math.abs(p.x - AK.x),
                op = trnOpen(me.l, me.st);
            if (op <= 0.7 && q < ST.tx - 1.05) p.x = AK.x + (me.l ? -1 : 1) * (ST.tx - 1.04);
        }
    } else if (deep && zone !== 'H') {
        const q = Math.abs(p.x - AK.x);
        if (
            q > ST.hw - 0.34 &&
            q < ST.tx - 1.3 &&
            trnOpen(p.x > AK.x ? 0 : 1, zone) <= 0.7 &&
            (zone === 'A' ? p.z > ST.A.z0 : p.z < ST.B.z1)
        )
            p.x = AK.x + Math.sign(p.x - AK.x) * (ST.hw - 0.35);
    }
    trn.on = me;
    const rideNow = me && trn.t[me.l] < ST.ride ? me : null,
        r = rideNow ? trnRoute(me.l, trn.t[me.l]) : 0,
        fA = !rideNow || me.st === 'A';
    for (const l of [0, 1])
        if (deep && trn.tr[l]) trnEvents(l, me, zone);
        else trn.pt[l] = null;
    const oA = rideNow ? (fA ? -r : ST.B.zc - ST.A.zc - r) : 0,
        oB = rideNow ? (fA ? ST.A.zc - ST.B.zc + ST.S - r : ST.S - r) : 0,
        yA = rideNow && !fA ? ST.B.h - ST.A.h : 0,
        yB = rideNow && fA ? ST.A.h - ST.B.h : 0,
        sA = rideNow ? r < 170 : zone === 'A',
        sB = rideNow ? ST.S - r < 170 : zone === 'B' || (zone === 'H' && p.z < 40);
    if (G.A) {
        G.A.position.set(0, yA, oA);
        G.A.visible = sA;
    }
    if (G.B) {
        G.B.position.set(0, yB, oB);
        G.B.visible = sB;
    }
    if (G.G) G.G.visible = (zone === 'H' && p.z < 46) || (zone === 'B' && !rideNow && p.z > -12);
    for (const [st, vis, oz, oy] of [
        ['A', sA, oA, yA],
        ['B', sB, oB, yB],
    ])
        for (const e of [0, 1]) {
            const L = trn['stub' + st + e];
            if (!L) continue;
            L.forEach((g, i) => {
                const s = i % 2 ? -1 : 1,
                    n = i >> 1,
                    far = rideNow && (st === 'A') === (e === 1);
                g.visible = !!vis && !far;
                if (!g.visible) return;
                trnFill(g, 'plain');
                g.scale.x = s;
                g.position.set(
                    AK.x + s * ST.tx,
                    AK.y1 + ST[st].h + oy,
                    (e ? ST[st].z1 + n * 20 : ST[st].z0 - (n + 1) * 20) + oz
                );
            });
        }
    trn.tr.forEach((T, l) => {
        const t = trn.t[l],
            O = trnOrg(l),
            D = trnDst(l);
        let st = null,
            u = 0,
            op = 0;
        if (me && me.l === l) {
            st = me.st;
            op = trnOpen(l, st);
        } else if (!rideNow) {
            const z = zone === 'H' ? 'B' : zone;
            if (z === O || z === D) {
                const v = z === O ? trnAtO(t) : trnAtD(t);
                if (v !== null && Math.abs(v) < 135) {
                    st = z;
                    u = v * T.d;
                    op = trnOpen(l, z);
                }
            }
        }
        const vis = !!st && deep && !(zone === 'H' && p.z > 40);
        T.g.visible = vis;
        if (vis) {
            T.g.position.set(T.x, AK.y1 + ST[st].h, ST[st].zc + u);
            trnLeaves(T, op);
        }
        T.u = u;
        T.st = st;
        for (const q of ['A', 'B']) if (T['g' + q] && (q === 'A' ? sA : sB)) trnFence(T, q, trnOpen(l, q));
    });
    const P = trn.pc,
        mz = rideNow ? trnModZ(0) - r + (fA ? 0 : ST.B.zc - ST.A.zc) : 0,
        my = me ? AK.y1 + ST[me.st].h : 0,
        sd = me ? (me.l ? -1 : 1) : 1,
        mx = AK.x + sd * ST.tx;
    let n = 0;
    if (rideNow && trn.pool.length) {
        const c = (r - (ST.A.z1 - ST.A.zc)) / ST.mod,
            f = me.l ? -1 : 1;
        for (let i = -7; i <= 10; i++) {
            const k = Math.floor(c) + i * f;
            if (k < 0 || k >= ST.N) continue;
            const g = trn.pool[n++];
            if (!g) break;
            trnFill(g, trnModOf(k));
            g.visible = true;
            g.scale.set(sd, 1, k % 2 ? -1 : 1);
            g.position.set(mx, my, mz + (k + (k % 2 ? 1 : 0)) * ST.mod);
        }
    }
    for (; n < trn.pool.length; n++) trn.pool[n].visible = false;
    for (const k of ['blast', 'wcap', 'cave']) {
        const g = P[k];
        if (!g) continue;
        const z = mz + TRN_PIECE[k].k() * ST.mod,
            len = k === 'blast' ? 0 : k === 'wcap' ? (ST.wide[1] - ST.wide[0]) * 20 : 260;
        g.visible = !!rideNow && p.z > z - 230 && p.z < z + len + 230;
        if (g.visible) {
            g.position.set(mx, my, z);
            g.scale.x = sd;
            if (k === 'cave' && g.userData.sg === undefined)
                g.userData.sg = g.children.find((m) => m.renderOrder === 5) || null;
            if (k === 'cave' && g.userData.sg) g.userData.sg.scale.x = sd;
        }
    }
    if (P.leaf) {
        const z = mz + ST.blast * ST.mod,
            d = rideNow ? trnBlastT(me.l) - trn.t[me.l] : 99,
            o = Math.max(0, Math.min(1, d > 0 ? (4.6 - d) / 3.1 : (d + 5.5) / 2.5)),
            e = o * o * (3 - 2 * o);
        for (const m of P.leaf) {
            m.visible = !!rideNow && P.blast.visible;
            m.position.set(mx + sd * m.userData.s * 2.25 * e, my, z);
            m.scale.x = sd;
        }
    }
    trn.dim = Math.max(0, (trn.dim || 0) - dt);
    if (trn.mat) {
        const f = trn.dim > 0 && Math.sin(trn.dim * 46) > 0.1 ? 0.34 : 1,
            a = ark.mat ? ark.mat.color : null;
        trn.mat.color.setRGB(f * (a ? a.r : 1), f * (a ? a.g : 1), f * (a ? a.b : 1));
    }
    if (rideNow) {
        const v = trnV(trn.t[me.l]),
            s = trnS(trn.t[me.l]);
        trn.v = v;
        trnHum(Math.min(1, v / 14) * 0.52 + (v > 0.2 ? 0.06 : 0), v);
        const j = Math.floor(s / 20);
        if (j !== trn.jn) {
            trn.jn = j;
            if (v > 2) {
                trnSnd('joint', p, 30, Math.min(1, v / 16) * 0.55);
                cameraStepLag += 0.006 * Math.min(1, v / 20);
            }
        }
    } else {
        let b = 0,
            bv = 0;
        for (const T of trn.tr)
            if (T.g.visible && T.u) {
                const l = T.d > 0 ? 0 : 1,
                    t = trn.t[l],
                    v = Math.abs(
                        t < ST.ride
                            ? trnV(t)
                            : t > ST.ride + 34
                              ? trnV(ST.ride - (ST.cyc - 30 - t))
                              : trnV(t - ST.ride - 22)
                    ),
                    dz = Math.max(0, Math.abs(p.z - T.g.position.z) - 25),
                    k = Math.max(0, 1 - dz / 95) * Math.min(1, v / 8 + 0.15);
                if (k > b) {
                    b = k;
                    bv = v;
                }
            }
        trn.v = 0;
        trnHum(deep ? b * 0.62 : 0, bv);
        if (b > 0.5) cameraStepLag += (Math.random() - 0.5) * 0.003 * b;
    }
    trn.duck += ((me ? 0.35 : zone === 'A' || zone === 'B' ? 0.55 : 1) - trn.duck) * Math.min(1, dt * 2);
    if (deep) {
        trnClockDraw();
        for (const l of [0, 1]) for (const st of ['A', 'B']) if (st === 'A' ? sA : sB) trnBoardDraw(st, l);
        const L = me ? me.l : trn.tr.findIndex((T) => T.g.visible && Math.abs(T.u) < 40);
        if (L >= 0 && trn.lcd) trnLcd(L, trn.tr[L] && trn.tr[L].st);
    }
    const E0 = ST.esc[0],
        E1 = ST.esc[1],
        T = ((fsvNow() / 1000) * 0.62) % 0.42,
        w = (E1 - E0 + 0.8) / 34;
    if (trn.steps && sB && p.z > -14) {
        let i = 0;
        for (const s of [1, -1])
            for (let k = 0; k < 34; k++) {
                const q = (((k * w + ((s > 0 ? T : -T) * w) / 0.42) % (34 * w)) + 34 * w) % (34 * w),
                    z = E0 - 0.4 + q,
                    y = ST.B.h * (1 - Math.max(0, Math.min(1, (z - E0) / (E1 - E0))));
                trn.steps.setMatrixAt(i++, _trM.makeTranslation(AK.x + s * 1.72, AK.y1 + y - 0.13, z));
            }
        trn.steps.instanceMatrix.needsUpdate = true;
    }
    if (deep && !rideNow && state.onGround && p.z > E0 - 0.75 && p.z < E1 + 0.5 && p.y < AK.y1 + 8.6) {
        const x = p.x - AK.x;
        if (Math.abs(Math.abs(x) - 1.72) < 0.75) {
            const z = p.z + (x > 0 ? 1 : -1) * 0.95 * dt;
            if (!arkWalk(p.x, z, PLAYER_RADIUS * 0.9, p.y)) {
                p.z = z;
                p.y = arkGround(p.x, z, p.y);
            }
        }
    }
    const K = trn.gate,
        near = (q) => q.y < AK.y1 + 2 && q.y > AK.y1 - 1 && Math.abs(q.x - AK.x) < 2.6,
        o0 = K.o;
    if (deep || K.o > 0) {
        K.hold = Math.max(0, K.hold - dt);
        if (
            dpPeople((q) => near(q) && ((q.z > 30.1 && q.z < 32.2) || (K.o > 0.3 && Math.abs(q.z - 30) < 1.2))) ||
            crwAt((q) => near(q) && q.z > 28.2 && q.z < 32)
        )
            K.hold = Math.max(K.hold, 0.7);
        K.o = Math.max(0, Math.min(1, K.o + ((K.hold > 0 ? 1 : -1) * dt) / 0.28));
        if (o0 === 0 && K.o > 0) trnSnd('flap', { x: AK.x, y: AK.y1 + 1, z: 30 }, 16);
        if (trn.flap)
            for (const m of trn.flap) {
                const q = m.userData.s,
                    e = K.o;
                m.position.x = q[0] + q[1] * (0.38 + 0.36 * e);
                m.scale.x = 1 - 0.94 * e;
            }
        if (trn.gobs) {
            const h = K.o > 0.6 ? 1e9 : 0;
            trn.gobs[0] = h || -2.7;
            trn.gobs[2] = h || 2.7;
        }
    }
}

function trnFixRemotes() {
    if (!trn.tr.length || gameMode !== 'lobby' || player.position.y > -46) return;
    const me = trn.on,
        ride = me && trn.t[me.l] < ST.ride,
        r = ride ? trnRoute(me.l, trn.t[me.l]) : 0;
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (!m || m.position.y > -46) continue;
        const q = m.position,
            w = trnIn(q, 0.1);
        if (ride) {
            if (w && w.l === me.l) {
                if (w.st !== me.st) {
                    q.y += ST[me.st].h - ST[w.st].h;
                    q.z += ST[me.st].zc - ST[w.st].zc;
                }
            } else {
                const z = trnZone(q);
                if (z === me.st) q.z += z === 'A' ? -r : ST.S - r;
                else if (z !== 'H') {
                    q.y += ST[me.st].h - ST[z].h;
                    q.z += ST[me.st].zc - ST[z].zc + (z === 'A' ? -r : ST.S - r);
                }
            }
        } else if (w && trn.tr[w.l].st === w.st) q.z += trn.tr[w.l].u;
        else if (w && trn.t[w.l] < ST.ride) q.y -= 300;
    }
}

function trnHint(p) {
    if (!localIsAdmin && !isStaff()) return null;
    const K = 'キーカード',
        L = ark.lift,
        near = (i, d) => {
            const s = hqSpotPos(i);
            return Math.abs(p.y - s.y + 1.2) < 1.4 && Math.hypot(p.x - s.x, p.z - s.z) < d;
        };
    if (trn.g.G && p.z < 30 && near(18, 2.3) && trn.gate.o < 0.3)
        return { h: '<b>E</b> ' + K + 'をかざす<small>(改札)</small>', f: () => hqDo('tap', 18) };
    return null;
}
HQ_SPOT.push(
    [AK.x + 1.02, AK.y1 + ST.A.h + 1.28, AK.c1 + 0.24, [0, 0, 1]],
    [AK.x + 0.9, AK.y1 + 1.18, 28.92, [0, 0, -1]]
);
AK_WALK.push(
    [-ST.hw + 0.02, 40.2, ST.hw - 0.02, ST.A.z1 - 0.05, 14],
    [-ST.hw + 0.02, ST.B.z0 + 0.05, ST.hw - 0.02, ST.B.z1, 8],
    [-3.3, 9.8, 3.3, ST.esc[0] + 0.05, 8],
    [-3.3, ST.esc[1] - 0.05, 3.3, 25.2, 0],
    [-6.9, 24.1, 6.9, 36.8, 0]
);
for (const [a, b] of [
    [-2.44, -1.0],
    [-0.8, 0.8],
    [1.0, 2.44],
])
    AK_WALK.push([a, ST.esc[0], b, ST.esc[1], 8, 0]);
for (const s of [-1, 1]) AK_WALK.push([Math.min(s * 1.9, s * 3.86), 36.5, Math.max(s * 1.9, s * 3.86), 41, 0]);
