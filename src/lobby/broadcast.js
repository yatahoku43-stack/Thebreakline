// ---- 音 ----
function secSfx(kind) {
    const p = player.position,
        k =
            Math.abs(p.y - SEC.y) < 3 && p.x > 15
                ? Math.max(0, 1 - Math.hypot(p.x - 25, p.z - 9) / 16)
                : kind === 'deny' && elvInCab(p)
                  ? 1
                  : 0;
    if (k <= 0.02) return;
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime,
            tone = (type, f0, f1, t0, dur, v) => {
                const o = ctx.createOscillator(),
                    g = ctx.createGain();
                o.type = type;
                o.frequency.setValueAtTime(f0, now + t0);
                o.frequency.linearRampToValueAtTime(f1, now + t0 + dur);
                g.gain.setValueAtTime(0.0001, now + t0);
                g.gain.linearRampToValueAtTime(v * k, now + t0 + 0.01);
                g.gain.setValueAtTime(v * k, now + t0 + dur - 0.02);
                g.gain.linearRampToValueAtTime(0.0001, now + t0 + dur);
                o.connect(g);
                g.connect(gunAudio.destination);
                o.start(now + t0);
                o.stop(now + t0 + dur + 0.02);
            };
        if (kind === 'ok') {
            tone('sine', 1568, 1568, 0, 0.09, 0.1);
            tone('sine', 2093, 2093, 0.11, 0.16, 0.1);
        } else if (kind === 'deny') {
            tone('square', 190, 180, 0, 0.16, 0.07);
            tone('square', 190, 170, 0.22, 0.26, 0.07);
        } else if (kind === 'gate') {
            tone('triangle', 70, 120, 0.25, 0.55, 0.16);
            tone('sawtooth', 48, 60, 0.25, 0.6, 0.05);
            tone('triangle', 90, 45, 0.85, 0.12, 0.2);
        } else if (kind === 'cam') tone('square', 900, 1100, 0, 0.03, 0.03);
    } catch (e) {}
}
// 館内放送のスピーカー: 声を聞き取りやすい音量にそろえ → 小さな胴の鳴りと少しの割れ → 天井の2台(左右でわずかにずれて届く)+ 広い建物の響き
function secHornIn() {
    if (sec.horn && sec.horn.context === gunAudio.ctx) return sec.horn;
    const c = gunAudio.ctx,
        end = gunAudio.dry || gunAudio.destination,
        amp = (v) => {
            const g = c.createGain();
            g.gain.value = v;
            return g;
        };
    const fl = (type, f, q, db) => {
        const b = c.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        b.Q.value = q;
        b.gain.value = db || 0;
        return b;
    };
    const inn = c.createGain(),
        cp = c.createDynamicsCompressor(),
        sh = c.createWaveShaper(),
        cv = new Float32Array(1025);
    inn.gain.value = 1.15;
    cp.threshold.value = -26;
    cp.knee.value = 14;
    cp.ratio.value = 4;
    cp.attack.value = 0.004;
    cp.release.value = 0.16;
    for (let k = 0; k < 1025; k++) {
        const x = k / 512 - 1;
        cv[k] = Math.tanh((x + 0.06) * 1.5) - Math.tanh(0.09);
    }
    sh.curve = cv;
    sh.oversample = '2x'; // 上下でわずかに違う割れ方(小さなスピーカーの膜)
    const out = amp(0.85);
    [
        inn,
        fl('highpass', 210, 0.7),
        fl('highpass', 260, 0.8),
        cp,
        sh,
        fl('peaking', 820, 1.1, 2.5),
        fl('peaking', 2600, 0.9, 4.5),
        fl('lowpass', 5600, 0.8),
        fl('lowpass', 7000, 0.6),
        out,
    ].reduce((a, b) => {
        a.connect(b);
        return b;
    });
    for (const [side, t, v] of [
        [0, 0, 0.8],
        [1, 0.013, 0.8],
        [1, 0.071, 0.16],
        [0, 0.094, 0.14],
    ]) {
        const d = c.createDelay(0.2),
            g = amp(v),
            m = c.createChannelMerger(2);
        d.delayTime.value = t;
        out.connect(d);
        d.connect(g);
        g.connect(m, 0, side);
        m.connect(end);
    }
    const n = Math.floor(c.sampleRate * 1.5),
        ir = c.createBuffer(2, n, c.sampleRate),
        cvv = c.createConvolver(),
        pre = c.createDelay(0.2),
        lp = fl('lowpass', 2600, 0.5);
    pre.delayTime.value = 0.045;
    for (let k = 0; k < 2; k++) {
        const y = ir.getChannelData(k);
        for (let i = 0; i < n; i++) y[i] = (Math.random() * 2 - 1) * Math.exp((-6.2 * i) / n) * Math.min(1, i / 400);
    }
    cvv.buffer = ir;
    const wet = amp(0.3);
    out.connect(pre);
    pre.connect(lp);
    lp.connect(cvv);
    cvv.connect(wet);
    wet.connect(end);
    sec.horn = inn;
    return inn;
}
// 音の細かさを変える時の、なめらかな取り出し方(前は隣の平均と直線だったので、こもって細かい雑音が乗っていた)。cut=残す高さ(元の細かさに対する割合)
function paTake(at, len, pos, cut, half) {
    let v = 0,
        w = 0;
    for (let j = Math.max(0, Math.ceil(pos - half)), e = Math.min(len - 1, Math.floor(pos + half)); j <= e; j++) {
        const d = j - pos,
            x = Math.PI * d * cut,
            k = (Math.abs(x) < 1e-6 ? 1 : Math.sin(x) / x) * (0.54 + 0.46 * Math.cos((Math.PI * d) / half));
        v += at(j) * k;
        w += k;
    }
    return w ? v / w : 0;
}
function secChime(at, down) {
    const c = gunAudio.ctx,
        N = down ? [1047, 784, 659, 523] : [523, 659, 784, 1047];
    N.forEach((f, i) => {
        for (const [m, v] of [
            [1, 0.3],
            [2, 0.06],
        ]) {
            const o = c.createOscillator(),
                g = c.createGain(),
                t = at + i * 0.42;
            o.frequency.value = f * m;
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(v, t + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
            o.connect(g);
            g.connect(secHornIn());
            o.start(t);
            o.stop(t + 1.15);
        }
    });
}
// ---- 館内放送: 音声は12kHzの1バイト/サンプル(μ-law)に縮めて送る。30秒で約0.5MB ----
function secEncode(buf) {
    const r = SEC.rate,
        sec_ = Math.min(SEC.maxSec, buf.duration),
        n = Math.floor(sec_ * r),
        k = buf.sampleRate / r,
        ch = [];
    for (let c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c));
    const f = new Float32Array(n);
    let peak = 0.001;
    for (let i = 0; i < n; i++) {
        let v = 0;
        for (const c of ch)
            v +=
                k > 1
                    ? paTake((q) => c[q], c.length, i * k, 0.92 / k, 8 * k)
                    : c[Math.min(c.length - 1, Math.round(i * k))];
        f[i] = v / ch.length;
        peak = Math.max(peak, Math.abs(f[i]));
    }
    let s = '';
    const u = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
        const x = (f[i] / peak) * 0.95;
        u[i] = Math.round(((Math.sign(x) * Math.log(1 + 255 * Math.abs(x))) / Math.log(256) + 1) * 127.5);
    }
    for (let i = 0; i < n; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return { a: btoa(s), s: Math.round(sec_ * 100) / 100, cut: buf.duration > SEC.maxSec + 0.05 };
}
function secDecode(b64) {
    const s = atob(b64),
        n = s.length,
        c = gunAudio.ctx,
        b = c.createBuffer(1, n * 2, SEC.rate * 2),
        o = b.getChannelData(0),
        d = (i) => {
            const y = s.charCodeAt(Math.min(n - 1, i)) / 127.5 - 1;
            return (Math.sign(y) * (Math.pow(256, Math.abs(y)) - 1)) / 255;
        };
    const x = new Float32Array(n);
    for (let i = 0; i < n; i++) x[i] = d(i);
    for (let i = 0; i < n; i++) {
        o[i * 2] = x[i];
        o[i * 2 + 1] = paTake((q) => x[q], n, i + 0.5, 1, 6);
    }
    return b;
}
// ---- リンクの放送: 配るのはURLだけで、音は各自がその場所から直接流す。長さの制限は無い ----
//   途中からロビーに来た人は、今流れている所から聞く。終わるか、管理者が止めるまで続く
function secLinkFix(u) {
    // 共有ページのURLを、音声そのもののURLに直す(分かる物だけ)
    u = String(u || '').trim();
    let x;
    try {
        x = new URL(u);
    } catch (e) {
        return { e: 'リンクの形が正しくありません' };
    }
    if (x.protocol !== 'https:') return { e: 'https:// で始まるリンクだけ使えます' };
    if (u.length > 1000) return { e: 'リンクが長すぎます' };
    const h = x.hostname.replace(/^www\./, '');
    if (/(^|\.)(youtube\.com|youtu\.be|spotify\.com|soundcloud\.com|nicovideo\.jp|music\.apple\.com)$/.test(h))
        return { e: 'このサイトのページは流せません。音声ファイルの直リンクを入れてください' };
    if (h === 'dropbox.com') {
        x.searchParams.delete('dl');
        x.searchParams.set('raw', '1');
    }
    if (h === 'github.com' && /^\/[^/]+\/[^/]+\/blob\//.test(x.pathname))
        return { u: 'https://raw.githubusercontent.com' + x.pathname.replace('/blob/', '/') };
    return { u: x.href };
}
function secLinkEl(url, cors) {
    const a = new Audio();
    if (cors) a.crossOrigin = 'anonymous';
    a.preload = 'auto';
    a.src = url;
    return a;
}
// 流せるリンクか先に確かめて、長さ(秒。生放送のように終わりが無ければ0)を返す
function secLinkProbe(url) {
    const one = (cors) =>
        new Promise((ok, ng) => {
            const a = secLinkEl(url, cors),
                end = (f, v) => {
                    clearTimeout(t);
                    a.onloadedmetadata = a.onerror = null;
                    a.removeAttribute('src');
                    try {
                        a.load();
                    } catch (e) {}
                    f(v);
                },
                t = setTimeout(() => end(ng, 'time'), 12000);
            a.preload = 'metadata';
            a.onloadedmetadata = () => end(ok, isFinite(a.duration) ? a.duration : 0);
            a.onerror = () => end(ng, 'err');
            a.load();
        });
    return one(true).catch((e) => {
        if (e === 'time') throw e;
        return one(false);
    });
}
function secLinkStart(P, cors) {
    const a = (P.el = secLinkEl(P.link, cors)),
        mine = () => sec.pa === P && P.el === a;
    P.node = null;
    P.el.loop = false;
    if (cors) {
        try {
            const c = gunAudio.ctx,
                g = c.createGain();
            g.gain.value = 0.85;
            P.node = c.createMediaElementSource(a);
            P.node.connect(g);
            g.connect(secHornIn());
            P.nodeG = g;
        } catch (e) {
            P.node = null;
        }
    }
    a.onloadedmetadata = () => {
        if (mine() && isFinite(a.duration)) {
            P.dur = a.duration;
            const at = P.t0 + P.t - P.lead;
            if (at > 1.5) {
                if (at >= a.duration - 0.3) secStopPa();
                else
                    try {
                        a.currentTime = at;
                    } catch (e) {}
            }
        }
    };
    a.onended = () => {
        if (mine()) {
            P.end = P.t;
            secLinkOver(P);
        }
    };
    // 置き場所が他のサイトからの加工を許していない時は、スピーカーの響きを付けずにそのまま流す
    a.onerror = () => {
        if (!mine()) return;
        if (cors) {
            secLinkFree(P);
            secLinkStart(P, false);
            if (P.started) secLinkGo(P);
        } else {
            secStopPa();
            if (localIsAdmin) showAdminToast('リンクの音声を流せませんでした', '館内放送');
        }
    };
}
function secLinkFree(P) {
    const a = P.el;
    P.el = null;
    if (a) {
        a.onended = a.onerror = a.onloadedmetadata = null;
        try {
            a.pause();
            a.removeAttribute('src');
            a.load();
        } catch (e) {}
    }
    try {
        if (P.node) {
            P.node.disconnect();
            P.nodeG.disconnect();
        }
    } catch (e) {}
    P.node = null;
}
function secLinkGo(P) {
    // 音の許可がまだの端末では失敗するので、次の操作でもう一度(その時は今の位置から)
    const a = P.el;
    P.started = true;
    if (!a) return;
    a.volume = P.node ? 1 : Math.min(1, getSfxVolumeGain() * 0.8);
    const p = a.play();
    if (p && p.then)
        p.then(
            () => {
                P.block = false;
            },
            (e) => {
                if (e && e.name === 'NotAllowedError' && sec.pa === P) P.block = true;
            }
        );
}
function secLinkRetry() {
    const P = sec.pa;
    if (P && P.link && gunAudio.ctx && gunAudio.ctx.state !== 'running') gunAudio.init();
    if (!P || !P.block || !P.el) return;
    P.block = false;
    gunAudio.init();
    const at = P.t0 + P.t - P.lead;
    if (P.dur && at > 1.5 && at < P.dur - 0.3)
        try {
            P.el.currentTime = at;
        } catch (e) {}
    secLinkGo(P);
}
for (const n of ['touchend', 'pointerup', 'click', 'keydown'])
    window.addEventListener(n, secLinkRetry, { capture: true, passive: true });
function secLinkOver(P) {
    if (!localIsAdmin || !P.ts) return;
    const db = secDb();
    if (db) secDropPa(db.ref(SEC.path + '/pa'), P.ts);
} // 終わった記録は、その場にいる管理者の端末が片付ける
function secDropPa(ref, ts) {
    ref.once('value', (s) => {
        const v = s.val();
        if (v && v.ts === ts) ref.remove();
    });
}
function secPlayLink(d, from) {
    // from: 始まってから何秒たっているか
    const late = from > 4,
        P = {
            t: 0,
            s0: performance.now(),
            t0: late ? from : 0,
            lead: 2.3,
            end: Infinity,
            link: d.l,
            ts: d.ts,
            el: null,
            src: null,
            list: [],
            i: -2,
            out: false,
            dur: +d.s || 0,
        };
    let at = late ? 0.2 : P.lead;
    for (const s of (
        String(d.m || '')
            .slice(0, 400)
            .match(/[^。!?！？\n]+[。!?！？]*/g) || []
    )
        .map((q) => q.trim())
        .filter(Boolean)) {
        P.list.push({ s: s, t: at });
        at += Math.max(2.5, s.length * 0.17);
    }
    P.subEnd = at + (P.list.length ? 0.6 : 3); // 字幕は読める長さだけ出して消す
    sec.pa = P;
    try {
        gunAudio.init();
        if (!late) paChime(gunAudio.ctx.currentTime + 0.05, false);
    } catch (e) {}
    secLinkStart(P, true);
    paHushBgm(true);
}
var paBgmHush = false; // 放送が流れている間は、ロビーBGMを止めておく
function paHushBgm(on) {
    if (paBgmHush === on) return;
    paBgmHush = on;
    try {
        applyLobbyBgmState();
    } catch (e) {}
}
function secStopAll() {
    // 管理者: 全員の放送を止める(自分だけの試聴も止まる)
    if (!localIsAdmin) return;
    secStopPa();
    const db = secDb();
    if (!db) return;
    const ref = db.ref(SEC.path + '/pa');
    try {
        Promise.resolve(ref.remove()).catch(secFail);
    } catch (e) {
        secFail(e);
    }
}
function secPlayPa(d, from) {
    secStopPa();
    if (d && typeof d.l === 'string' && gameMode === 'lobby') {
        const f = secLinkFix(d.l);
        if (f.u) {
            secPlayLink(Object.assign({}, d, { l: f.u }), Math.max(0, from || 0));
            return;
        }
    }
    if (!d || gameMode !== 'lobby') return;
    const text = String(d.m || '').slice(0, 400),
        has = typeof d.a === 'string' && d.a.length > 40 && d.a.length < 700000;
    let dur = Math.max(3.5, text.length * 0.17),
        src = null;
    const LEAD = 2.3;
    try {
        gunAudio.init();
        const c = gunAudio.ctx,
            t = c.currentTime + 0.05;
        if (has) {
            const b = secDecode(d.a);
            dur = b.duration;
            src = c.createBufferSource();
            src.buffer = b;
            const g = c.createGain();
            g.gain.value = 0.85;
            src.connect(g);
            g.connect(secHornIn());
            src.start(t + LEAD);
        }
        paChime(t, false);
    } catch (e) {
        src = null;
    }
    // 字幕: 文の切れ目で分けて、長さに合わせて順に出す
    const seg = (text.match(/[^。!?！？\n]+[。!?！？]*/g) || []).map((s) => s.trim()).filter(Boolean),
        tot = seg.reduce((a, s) => a + s.length, 0) || 1;
    let at = LEAD;
    const list = seg.map((s) => {
        const q = { s: s, t: at };
        at += (dur * s.length) / tot;
        return q;
    });
    sec.pa = {
        t: 0,
        end: LEAD + dur,
        src: src,
        list: list,
        i: -1,
        nm: String(d.nm || '').slice(0, 24),
        out: false,
        ts: d.ts,
        k: d.k,
    };
    paHushBgm(true);
}
function secStopPa() {
    if (sec.pa) {
        try {
            if (sec.pa.src) sec.pa.src.stop();
        } catch (e) {}
        const P = sec.pa;
        sec.pa = null;
        if (P.link) secLinkFree(P);
        paHushBgm(false);
    }
    if (sec.sub) sec.sub.style.display = 'none';
}
function secUpdatePa(delta) {
    const P = sec.pa;
    if (!P) return;
    if (P.link) P.t = (performance.now() - P.s0) / 1000;
    else P.t += delta;
    if (!sec.sub) {
        const e = document.createElement('div');
        e.id = 'pa-sub';
        e.innerHTML = '<div class="h">館内放送</div><div class="b"></div>';
        document.body.appendChild(e);
        sec.sub = e;
    }
    if (P.link) {
        if (!P.started && P.t >= P.lead) secLinkGo(P);
        if (P.el && !P.node) P.el.volume = Math.min(1, getSfxVolumeGain() * 0.8);
    }
    let i = -1;
    P.list.forEach((q, k) => {
        if (P.t >= q.t) i = k;
    });
    if (i !== P.i || P.t - delta <= 0) {
        P.i = i;
        sec.sub.style.display = i < 0 ? 'none' : 'block';
        if (i >= 0) sec.sub.querySelector('.b').textContent = P.list[i].s;
    }
    if (P.link) sec.sub.style.display = i >= 0 && P.t < P.subEnd ? 'block' : 'none';
    if (P.t > P.end + 0.4 && !P.out) {
        P.out = true;
        try {
            paChime(gunAudio.ctx.currentTime + 0.02, true);
        } catch (e) {}
    }
    if (P.t > P.end + 2.7) secStopPa();
}
function secDb() {
    return (typeof fullyOffline !== 'undefined' && fullyOffline) || !fbDb || fbDb.isBotLocalDb ? null : fbDb;
}
function secFail(e) {
    const w = String((e && (e.code || e.message)) || e || '');
    showAdminToast(
        /permission/i.test(w) ? 'サーバーに断られた(管理者として認識されていないかも)' : '理由: ' + w.slice(0, 80),
        '送れなかった'
    );
}
function secSendLink(url, dur, text) {
    if (!localIsAdmin) return;
    const d = {
            ts: Math.round(fsvNow()),
            nm: localPlayerName,
            m: text.slice(0, 400),
            l: url,
            s: Math.round(dur * 10) / 10,
            k: 1,
        },
        db = secDb();
    if (!db) {
        d.ts = 0;
        secPlayPa(d);
        return;
    }
    const ref = db.ref(SEC.path + '/pa'),
        od = ref.onDisconnect();
    try {
        if (dur > 0) od.cancel();
        else od.remove();
        Promise.resolve(ref.set(d)).catch(secFail);
    } catch (e) {
        secFail(e);
    } // 終わりの無いリンクだけは、流した人が抜けたら止める
}
function secSendPa(text) {
    if (!localIsAdmin) return;
    const c = sec.clip,
        d = { ts: Date.now(), nm: localPlayerName, m: text.slice(0, 400), k: 1 };
    if (c) {
        d.a = c.a;
        d.s = c.s;
    }
    const db = secDb();
    if (!db) {
        secPlayPa(d);
        return;
    }
    const ref = db.ref(SEC.path + '/pa');
    try {
        ref.onDisconnect().remove();
        Promise.resolve(ref.set(d))
            .then(() => {
                setTimeout(() => secDropPa(ref, d.ts), 45000);
            })
            .catch(secFail);
    } catch (e) {
        secFail(e);
    } // 流し終わったら音声は消す
}
// ===== コントロールセンターの管内操作(接頭辞 fac*) =====
//   操作盤(secCtl)で変えた状態は rooms/_global/ghosts/ctl に1つにまとめて入り、ロビーにいる全員に同じように効く
//     切り替え: al 警報 / dk 消灯 / st エレベーター停止 / sp スプリンクラー / lg 低重力 / bg 音楽停止 / lk ポッド停止
//     1回だけ: fw 花火 / cf 紙吹雪(押した時刻) 順番: lc 照明の色(FAC_LIGHT の番号) cd カウントダウンの終わる時刻(0=なし)
//   操作した管理者がいなくなると、全部ふだんの状態に戻る(ctl の onDisconnect)
var facBgmOff = false; // 操作盤の音楽停止
const FAC_SW = ['al', 'dk', 'st', 'sp', 'lg', 'bg', 'lk'],
    FAC_GRAV = 0.45;
