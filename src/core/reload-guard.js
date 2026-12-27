// ----- 読み込みのやり直し(接頭辞 rl*) -----
const rlWait = (ms) => new Promise((r) => setTimeout(r, ms));
// ファイルを読む。通信が切れた・サーバーが混んでいる時は、少し待って3回まで試す
function rlFile(url) {
    const go = (n) =>
        fetch(url, n ? { cache: 'reload' } : undefined)
            .then((r) => {
                if (!r.ok) {
                    const e = new Error('http ' + r.status);
                    e.status = r.status;
                    throw e;
                }
                return r.arrayBuffer();
            })
            .catch((e) => {
                if (n >= 3 || e.status === 404) throw e;
                return rlWait(800 * (n + 1) * (n + 1)).then(() => go(n + 1));
            });
    return go(0);
}
// ログインの合い言葉を作り直す(1分に1回まで。本当に許可が無い時に、何度も作らない)
const rlFreshing = {};
function rlFresh(user) {
    if (!user) return Promise.resolve(false);
    const o = rlFreshing[user.uid],
        now = Date.now();
    if (o && now - o.at < 60000) return now - o.at < 10000 ? o.p : Promise.resolve(false); // 同時に断られた分は、同じ1回を待つ
    return (rlFreshing[user.uid] = {
        at: now,
        p: user.getIdToken(true).then(
            () => true,
            () => false
        ),
    }).p;
}
// 合い言葉つきの通信。401 は合い言葉を新しくして1回だけ、読むだけの時は通信の失敗も2回まで(時間切れは1回)やり直す
function rlAuth(user, run, read) {
    const go = (n, fresh) =>
        user
            .getIdToken()
            .then(run)
            .catch((e) => {
                const c = (e && e.status) || 0;
                if (c === 401 && !fresh)
                    return rlFresh(user).then((ok) => {
                        if (!ok) throw e;
                        return go(n, true);
                    });
                if (!read || n >= 2 || (c >= 400 && c < 500) || (e && e.message === 'timeout' && n >= 1)) throw e;
                return rlWait(700 * (n + 1)).then(() => go(n + 1, fresh));
            });
    return user ? go(0, false) : Promise.reject(new Error('no user'));
}
function rlUser(i) {
    try {
        return fsvApp(i).auth().currentUser;
    } catch (e) {
        return null;
    }
}
// 打ち切られた読み取りをつなぎ直すまでの時間(2秒 → 4 → 8 … 30秒まで)
function rlNext(o) {
    o.fails = (o.fails || 0) + 1;
    o.retryAt = performance.now() + Math.min(30000, 1000 * Math.pow(2, o.fails));
}

// ヘッドショット音(sfx/headshot.wav)。撃った側が頭に当てた時に鳴らす。読めなかった時は何も鳴らさない
const headshotSfx = { buf: null, state: 0, last: 0, streak: 0 };
// 連続ヘッドショットで音が少しずつ高くなる。胴体に当てる・3秒空く・マップが変わるとリセット
const HEADSHOT_PITCH = { stepSemi: 0.7, maxSteps: 8, resetMs: 3000 };
function headshotSfxLoad() {
    if (headshotSfx.state) return;
    headshotSfx.state = 1;
    try {
        gunAudio.init();
        const url = (typeof window !== 'undefined' && window.BL_BASE ? window.BL_BASE : './') + 'sfx/headshot.wav';
        const emb = typeof window !== 'undefined' ? window.BL_HEADSHOT_WAV : null;
        const getAb = emb
            ? Promise.resolve().then(() => {
                  const bin = atob(emb),
                      u = new Uint8Array(bin.length);
                  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
                  return u.buffer;
              })
            : rlFile(url);
        getAb
            .then(
                (ab) =>
                    new Promise((res, rej) => {
                        const p = gunAudio.ctx.decodeAudioData(ab, res, rej);
                        if (p && p.then) p.then(res, rej);
                    })
            )
            .then((b) => {
                headshotSfx.buf = b;
                headshotSfx.state = 2;
            })
            .catch(() => {
                headshotSfx.state = 3;
            });
    } catch (e) {
        headshotSfx.state = 3;
    }
}
function playHeadshotSound() {
    if (headshotSfx.state === 0) {
        headshotSfxLoad();
        return;
    }
    if (!headshotSfx.buf) return;
    const nowMs = performance.now();
    if (nowMs - headshotSfx.last < 60) return; // ショットガンの全ペレットで重ならないように
    if (nowMs - headshotSfx.last > HEADSHOT_PITCH.resetMs) headshotSfx.streak = 0;
    const pitchSteps = headshotSfx.streak; // これまでに続けて当てた回数(1発目は0=元の高さ)
    headshotSfx.streak = Math.min(HEADSHOT_PITCH.maxSteps, headshotSfx.streak + 1);
    headshotSfx.last = nowMs;
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx;
        if (!ctx || ctx.state !== 'running') return;
        const src = ctx.createBufferSource();
        src.buffer = headshotSfx.buf;
        src.playbackRate.value = Math.pow(2, (pitchSteps * HEADSHOT_PITCH.stepSemi) / 12);
        const g = ctx.createGain();
        g.gain.value = 1;
        src.connect(g);
        g.connect(gunAudio.destination);
        src.start(ctx.currentTime);
    } catch (e) {}
}
