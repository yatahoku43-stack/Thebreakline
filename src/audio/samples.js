// 用意した効果音(sfx/<名前>.mp3)
// 最初に画面を押した時に全部読む。playSfx は鳴らせなければ null を返すので、合成音がある所は「|| 前の音」で予備に残せる
const SFX_VOL = {
    pa_chime: 1.1,
    countdown: 0.9,
    elimination: 1,
    queue_attempt: 1,
    number_countdown: 1.6,
    match_point: 0.6,
    sudden_death: 0.6,
    explosion: 1.2,
    rank_placement: 0.8,
    draw: 0.9,
    frozen: 1.4,
    unfrozen: 1.1,
    ui_click: 0.45,
    heal: 1.6,
    medkit_short: 1.4,
    medkit_long: 1.3,
    kill_boom: 0.35,
    kill_fail: 0.5,
    kill_cat: 0.16,
    kill_pipe: 0.15,
    kill_faaah: 0.5,
}; // キルサウンド。元の大きさがばらばらなので、聞こえる大きさが -18LUFS くらいにそろう値
const sfxBuf = {};
let sfxAsked = false;
function sfxLoadAll() {
    if (sfxAsked) return;
    sfxAsked = true;
    try {
        gunAudio.init();
    } catch (e) {
        return;
    }
    for (const k in SFX_VOL) if (!k.startsWith('kill_')) sfxLoad(k);
    killSndLoad();
}
const sfxWait = {};
function sfxLoad(k) {
    // 1つ読む。読めなかった時は、次に頼まれた時にもう一度読む
    if (sfxBuf[k]) return Promise.resolve(sfxBuf[k]);
    if (sfxWait[k]) return sfxWait[k];
    const base = (typeof window !== 'undefined' && window.BL_BASE ? window.BL_BASE : './') + 'sfx/',
        emb = window.BL_SFX || {};
    return (sfxWait[k] = rlFile(emb[k] ? 'data:audio/mpeg;base64,' + emb[k] : base + k + '.mp3')
        .then(
            (ab) =>
                new Promise((res, rej) => {
                    const p = gunAudio.ctx.decodeAudioData(ab, res, rej);
                    if (p && p.then) p.then(res, rej);
                })
        )
        .then((b) => {
            sfxBuf[k] = b;
            return b;
        })
        .catch((e) => {
            sfxWait[k] = null;
            console.warn('効果音を読めませんでした', k, e);
            return null;
        }));
}

// opts: pos=鳴る場所(遠いほど小さい) / from=途中から(秒) / vol=音量の倍率
function playSfx(name, opts) {
    const b = sfxBuf[name],
        o = opts || {};
    if (!b) return null;
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            from = o.from || 0;
        if (ctx.state !== 'running' || from >= b.duration) return null;
        const far = o.pos ? Math.max(0.12, Math.min(1, 1.2 - player.position.distanceTo(o.pos) / 40)) : 1;
        const src = ctx.createBufferSource(),
            g = ctx.createGain();
        src.buffer = b;
        g.gain.value = SFX_VOL[name] * far * (o.vol || 1) * cfgFinK;
        src.connect(g);
        g.connect(o.pos ? gunAudio.destination : gunAudio.dry);
        src.start(ctx.currentTime, from);
        const h = {
            name,
            t0: ctx.currentTime - from,
            on: true,
            stop() {
                if (!h.on) return;
                h.on = false;
                g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
                src.stop(ctx.currentTime + 0.2);
            },
        };
        src.onended = () => {
            h.on = false;
        };
        window.__sfxLog && window.__sfxLog.push([name, from]);
        return h;
    } catch (e) {
        return null;
    }
}

// 試合の残り10秒: 1秒ごとの音が10個入った1本なので、残り時間に合わせた位置から鳴らす。決着したら止める
let sfxLast10 = null;
function sfxMatchLeft(ms) {
    if (!(ms > 0 && ms <= 10000)) {
        if (sfxLast10 && ms !== 0) sfxLast10.stop();
        sfxLast10 = null;
        return;
    }
    const at = 10 - ms / 1000;
    if (sfxLast10 && Math.abs(gunAudio.ctx.currentTime - sfxLast10.t0 - at) < 0.3) return;
    if (sfxLast10) sfxLast10.stop();
    sfxLast10 = playSfx('countdown', { from: at });
}

// 「3・2・1」の数字が変わるたびに1回
let sfxNumLast = '';
function sfxNumber(txt) {
    if (txt === sfxNumLast) return;
    sfxNumLast = txt;
    if (/^[123]$/.test(txt)) playSfx('number_countdown');
}

// 画面のボタン。スマホは click が来ない作りのボタンが多いので、指を離した時に見る(スクロールと、戦うためのボタンでは鳴らさない)
{
    let dx = 0,
        dy = 0;
    window.addEventListener(
        'pointerdown',
        (e) => {
            dx = e.clientX;
            dy = e.clientY;
        },
        true
    );
    window.addEventListener(
        'pointerup',
        (e) => {
            sfxLoadAll();
            const t = e.target;
            if (!t || !t.closest || Math.hypot(e.clientX - dx, e.clientY - dy) > 12) return;
            if (
                t.closest(
                    'canvas, #resume-overlay, #mobile-controls, #slot-bar, input[type=text], input[type=password], input[type=range]'
                )
            )
                return;
            const b = t.closest('button');
            if (b ? b.disabled : getComputedStyle(t).cursor !== 'pointer') return;
            playSfx('ui_click');
        },
        true
    );
    window.addEventListener('keydown', sfxLoadAll, true);
}

// 胴体ヒット音(sfx/hit_body.wav)。撃った側が胴体に当てた時に鳴らす。頭に当てた直後(ペレットが混ざる時)は鳴らさない
const bodyHitSfx = { buf: null, state: 0, last: 0 };
function bodyHitSfxLoad() {
    if (bodyHitSfx.state) return;
    bodyHitSfx.state = 1;
    try {
        gunAudio.init();
        const url = (typeof window !== 'undefined' && window.BL_BASE ? window.BL_BASE : './') + 'sfx/hit_body.wav';
        const emb = typeof window !== 'undefined' ? window.BL_HITBODY_WAV : null;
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
                bodyHitSfx.buf = b;
                bodyHitSfx.state = 2;
            })
            .catch(() => {
                bodyHitSfx.state = 3;
            });
    } catch (e) {
        bodyHitSfx.state = 3;
    }
}

function playBodyHitSound() {
    if (bodyHitSfx.state === 0) {
        bodyHitSfxLoad();
        return;
    }
    if (!bodyHitSfx.buf) return;
    const nowMs = performance.now();
    if (nowMs - headshotSfx.last < 120) return; // 同じ弾幕で頭に当たっていれば頭を優先(連続も切らない)
    headshotSfx.streak = 0;
    if (nowMs - bodyHitSfx.last < 60) return;
    bodyHitSfx.last = nowMs;
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx;
        if (!ctx || ctx.state !== 'running') return;
        const src = ctx.createBufferSource();
        src.buffer = bodyHitSfx.buf;
        const g = ctx.createGain();
        g.gain.value = 1;
        src.connect(g);
        g.connect(gunAudio.dry);
        src.start(ctx.currentTime);
    } catch (e) {}
}

// 用意した擦れ音(sfx/slide_loop.wav)。読めた時だけそれをループで鳴らし、読めなければ合成音のまま
const slideSample = { buf: null, state: 0 };
function slideSampleLoad() {
    if (slideSample.state) return;
    slideSample.state = 1;
    try {
        gunAudio.init();
        const url = (typeof window !== 'undefined' && window.BL_BASE ? window.BL_BASE : './') + 'sfx/slide_loop.wav';
        const emb = typeof window !== 'undefined' ? window.BL_SLIDE_WAV : null;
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
                slideSample.buf = b;
                slideSample.state = 2;
            })
            .catch(() => {
                slideSample.state = 3;
            });
    } catch (e) {
        slideSample.state = 3;
    }
}
const SLIDE_LOOP_TONE = { concrete: 1, tile: 1.08, wood: 0.9, metal: 1.12, grass: 0.88, glass: 1.1 };
function slideVoiceStop(v, fast) {
    if (!v || v.dead) return;
    v.dead = true;
    try {
        const t = v.ctx.currentTime;
        v.gain.gain.cancelScheduledValues(t);
        v.gain.gain.setValueAtTime(v.gain.gain.value, t);
        v.gain.gain.linearRampToValueAtTime(0.0001, t + (fast ? 0.05 : 0.14));
        v.src.stop(t + (fast ? 0.07 : 0.17));
    } catch (e) {}
    clearInterval(v.timer);
}

function slideVoiceUpdate(data, mesh, isSelf, surface) {
    let v = data._slideVoice;
    const ctx = gunAudio.ctx;
    if (!ctx || ctx.state !== 'running') return false;
    let dv = 1,
        pan = 0;
    if (!isSelf) {
        _fsTmp.copy(mesh.position).sub(camera.position);
        const d = _fsTmp.length();
        if (d > FOOTSTEP.maxDist) {
            if (v) slideVoiceStop(v, true);
            data._slideVoice = null;
            return true;
        }
        dv =
            d <= FOOTSTEP.minVolDist
                ? 1
                : Math.pow(1 - (d - FOOTSTEP.minVolDist) / (FOOTSTEP.maxDist - FOOTSTEP.minVolDist), 1.6);
        if (d > 0.6) {
            const e = camera.matrixWorld.elements;
            pan = Math.max(-1, Math.min(1, (_fsTmp.x * e[0] + _fsTmp.z * e[2]) / d)) * 0.85;
        }
    } else dv = (FOOTSTEP.selfScale * VOLUME_SETTINGS.slide) / 100;
    if (!v || v.dead) {
        const src = ctx.createBufferSource();
        src.buffer = slideSample.buf;
        src.loop = true;
        src.playbackRate.value = SLIDE_LOOP_TONE[surface] || 1;
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        let tail = gain;
        let sp = null;
        src.connect(gain);
        if (ctx.createStereoPanner) {
            sp = ctx.createStereoPanner();
            gain.connect(sp);
            tail = sp;
        }
        tail.connect(lp);
        lp.connect(gunAudio.destination);
        src.start(0, Math.random() * (slideSample.buf.duration - 0.1));
        v = data._slideVoice = { ctx, src, gain, sp, lp, last: performance.now(), dead: false, timer: 0 };
        // 呼ばれなくなったら(滑り終わり・相手が抜けた等)自動で止める
        v.timer = setInterval(() => {
            if (v.dead || performance.now() - v.last > 220) {
                slideVoiceStop(v);
                clearInterval(v.timer);
                if (data._slideVoice === v) data._slideVoice = null;
            }
        }, 120);
    }
    v.last = performance.now();
    const t = ctx.currentTime;
    v.gain.gain.setTargetAtTime(Math.max(0.0001, 1.1 * dv), t, 0.04);
    v.lp.frequency.setTargetAtTime(900 + 14000 * Math.pow(dv, 0.8), t, 0.05);
    if (v.sp) v.sp.pan.setTargetAtTime(pan, t, 0.05);
    return true;
}

function slideScrapeTick(mesh, data, delta) {
    const isSelf = mesh === player;
    const entry = isSelf ? null : findRemoteEntryByMesh(mesh);
    if (!isSelf && !entry) return;
    if (!isSelf && (!mesh.visible || entry.isDown || entry.tvData || entry.remoteGameMode !== gameMode)) return;
    if (isSelf && pvp.isDown) return;
    if (gameMode !== 'lobby' && gameMode !== 'duelArena' && gameMode !== 'arena') return;
    const first = !data._fsSliding;
    data._fsSliding = true;
    data._fsSlideT = (data._fsSlideT || 0) - delta;
    if (slideSample.state === 0) slideSampleLoad();
    const useSample = slideSample.state === 2 && slideSample.buf;
    if (!first && data._fsSlideT > 0 && !useSample) return;
    if (first || data._fsSlideT <= 0) {
        data._fsSlideT = useSample ? 0.3 : 0.11;
        data._fsSlideSurf = footstepSurfaceAt(mesh.position);
        // 用意した音を使う時も、滑り始めの踏み込み(ドッ)だけは合成で足す
        if (first && useSample) playSlideScrape(data._fsSlideSurf, 0.2, isSelf ? null : mesh.position, true, true);
        else if (!useSample) playSlideScrape(data._fsSlideSurf, 0.4, isSelf ? null : mesh.position, first);
    }
    if (useSample) slideVoiceUpdate(data, mesh, isSelf, data._fsSlideSurf || 'concrete');
}

// mesh=プレイヤー(自分 or 他人)。entry=他人なら remotePlayers の要素
function footstepFor(mesh, kind) {
    if (kind === 'crouch' && !(FOOTSTEP.crouchVol > 0)) return; // しゃがみ歩きは無音(忍び足)
    if (typeof gameMode === 'undefined') return;
    if (gameMode !== 'lobby' && gameMode !== 'duelArena' && gameMode !== 'arena') return;
    const isSelf = mesh === player;
    const entry = isSelf ? null : findRemoteEntryByMesh(mesh);
    if (!isSelf && !entry) return;
    if (!isSelf) {
        if (!mesh.visible || entry.isDown || entry.tvData || entry.remoteGameMode !== gameMode) return; // tvData: 試合中継テレビに映っているだけの人
    } else if (pvp.isDown || lobbySeat.active) return;
    const sf = footstepSurfaceAt(mesh.position);
    const base = kind === 'crouch' ? FOOTSTEP.crouchVol : kind === 'run' ? FOOTSTEP.runVol : FOOTSTEP.walkVol;
    playFootstepSound(sf, base, isSelf ? null : mesh.position, null);
}

function footstepLandFor(mesh) {
    const isSelf = mesh === player;
    const entry = isSelf ? null : findRemoteEntryByMesh(mesh);
    if (!isSelf && !entry) return;
    if (!isSelf && (!mesh.visible || entry.isDown || entry.tvData || entry.remoteGameMode !== gameMode)) return;
    if (isSelf && pvp.isDown) return;
    const sf = footstepSurfaceAt(mesh.position);
    playFootstepSound(sf, FOOTSTEP.landVol, isSelf ? null : mesh.position, { heavy: true });
}

// 歩行位相が接地点(πの倍数)を跨いだか
function footstepPhaseTick(mesh, data, kind) {
    const idx = Math.floor((data.walkPhase || 0) / Math.PI);
    if (data._fsIdx === undefined) {
        data._fsIdx = idx;
        return;
    }
    if (idx !== data._fsIdx) {
        const forward = idx > data._fsIdx;
        data._fsIdx = idx;
        if (forward) footstepFor(mesh, kind);
    }
}
