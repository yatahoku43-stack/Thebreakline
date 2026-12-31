const FAC_NAME = {
    al: '警報',
    dk: '消灯',
    st: 'エレベーター停止',
    sp: 'スプリンクラー',
    lg: '低重力',
    bg: '音楽停止',
    lk: 'ポッド停止',
};
const FAC_LIGHT = [
    ['通常', 1, 1, 1],
    ['夕焼け', 1, 0.7, 0.48],
    ['ブルー', 0.5, 0.7, 1],
    ['ピンク', 1, 0.56, 0.9],
    ['グリーン', 0.55, 1, 0.66],
    ['虹色', 0, 0, 0],
];
const FAC_BOX = [-10.8, 14.6, -12, 94]; // 雨と紙吹雪が見える所(広間とポッド通路)。x0, x1, z0, z1
const FAC_SAY = [
    'まもなくイベントを始めます。広間に集合してください。',
    'ただいまから館内の点検を行います。しばらくお待ちください。',
    '対戦ポッドの受付を一時停止しています。再開までお待ちください。',
    '本日はご来場ありがとうございました。またのお越しをお待ちしております。',
];
const FAC_BX = [24.6, 25.0, 26.35, 27.2, 27.6, 28.0, 28.4]; // 操作卓の手前の列(x)
const fac = { cfT: 99, cf: null, sp: null, snd: null, el: null, txt: '', cdDone: 0, pod: false };
function facOn(k) {
    return gameMode === 'lobby' && !!sec.ctl[k];
}
function facGravity() {
    return facOn('lg') ? FAC_GRAV : 1;
}
function facTint(t) {
    // 照明の色
    const L = FAC_LIGHT[sec.ctl.lc] || FAC_LIGHT[0];
    if (sec.ctl.lc !== 5) return L.slice(1);
    const h = (k) => 0.68 + 0.32 * Math.sin(t * 0.8 + k * 2.094);
    return [h(0), h(1), h(2)];
}
function facIn(p) {
    return p.x > FAC_BOX[0] && p.x < FAC_BOX[1] && p.z > FAC_BOX[2] && p.z < FAC_BOX[3] && p.y > -6 && p.y < 12;
}
function facFloor(p) {
    return p.z > 24 ? HGR.podY : 0;
}
function facInst(geo, n) {
    const m = new THREE.InstancedMesh(
        geo,
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }),
        n
    );
    m.frustumCulled = false;
    m.visible = false;
    m.userData.noMerge = true;
    m.raycast = () => {};
    lobbyGroup.add(m);
    return m;
}
const _facM = new THREE.Matrix4(),
    _facQ = new THREE.Quaternion(),
    _facE = new THREE.Euler(),
    _facP = new THREE.Vector3(),
    _facS = new THREE.Vector3();
// 自分の周りの筒の中に散らす。場所は番号と時刻だけで決めるので、歩いても一緒に付いてこない(格子の上でくり返す)
function facScatter(m, t, N, R, H, fall, put) {
    const p = player.position,
        fy = facFloor(p),
        W = R * 2,
        wrap = (v, c) => c - R + ((((v - c + R) % W) + W) % W),
        rnd = (i) => {
            const x = Math.sin(i * 91.7) * 43758.5453;
            return x - Math.floor(x);
        };
    for (let i = 0; i < N; i++) {
        const x = wrap(rnd(i) * W, p.x),
            z = wrap(rnd(i + 0.37) * W, p.z),
            u = (((rnd(i + 0.71) * H - t * fall * (0.8 + rnd(i + 0.13) * 0.4)) % H) + H) % H;
        if (x < FAC_BOX[0] || x > FAC_BOX[1] || z < FAC_BOX[2] || z > FAC_BOX[3]) {
            _facM.makeScale(0, 0, 0);
            m.setMatrixAt(i, _facM);
            continue;
        }
        put(i, x, fy + u, z, rnd(i + 0.5));
        m.setMatrixAt(i, _facM);
    }
    m.instanceMatrix.needsUpdate = true;
}
function facRainSound(v) {
    // 水の音: ざらざらの音を1本だけ鳴らし続け、大きさだけ変える
    try {
        if (v <= 0 && !fac.snd) return;
        const c = gunAudio.ctx;
        if (!c) {
            if (v > 0) gunAudio.init();
            return;
        }
        if (!fac.snd || fac.snd.c !== c) {
            const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
                d = b.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            const s = c.createBufferSource(),
                f = c.createBiquadFilter(),
                h = c.createBiquadFilter(),
                g = c.createGain();
            s.buffer = b;
            s.loop = true;
            f.type = 'lowpass';
            f.frequency.value = 5200;
            h.type = 'highpass';
            h.frequency.value = 900;
            g.gain.value = 0;
            s.connect(f);
            f.connect(h);
            h.connect(g);
            g.connect(gunAudio.destination);
            s.start();
            fac.snd = { c, s, g, off: 0 };
        }
        fac.snd.g.gain.setTargetAtTime(v, c.currentTime, 0.25);
    } catch (e) {}
}
function facUpdate(dt) {
    const p = player.position,
        here = gameMode === 'lobby' && facIn(p);
    fac.cfT += dt;
    const rain = facOn('sp') && here;
    if (rain && !fac.sp) {
        fac.sp = facInst(new THREE.PlaneGeometry(0.016, 0.5), 640);
        fac.sp.material.color.setHex(0xa9d8ff);
    }
    if (fac.sp) {
        fac.sp.visible = rain;
        if (rain) {
            const a = state.yaw;
            _facQ.setFromEuler(_facE.set(0, a, 0));
            facScatter(fac.sp, sec.t, 640, 7.5, 9, 11, (i, x, y, z) => {
                _facM.compose(_facP.set(x, y, z), _facQ, _facS.set(1, 1, 1));
            });
        }
    }
    facRainSound(rain ? 0.05 : 0);
    const conf = fac.cfT < 14 && here;
    if (conf && !fac.cf) {
        fac.cf = facInst(new THREE.PlaneGeometry(0.07, 0.11), 360);
        const C = [0xff3b4e, 0xffffff, 0x35c46a, 0xffcf3f, 0x4aa8ff, 0xff7fd0].map((h) => new THREE.Color(h));
        fac.cf.count = 360;
        for (let i = 0; i < 360; i++) fac.cf.setColorAt(i, C[i % 6]);
    }
    if (fac.cf) {
        fac.cf.visible = conf;
        if (conf) {
            const T = fac.cfT,
                k = Math.min(1, T * 2, (14 - T) / 2),
                fy = facFloor(p);
            facScatter(fac.cf, T, 360, 9, 9, 1.25, (i, x, y, z, r) => {
                const w = T * (2 + r * 4) + i,
                    on = y < fy + 9 - Math.max(0, 2.5 - T) * 2 ? k : 0;
                _facM.compose(
                    _facP.set(x + Math.sin(w * 0.7) * 0.25, y, z),
                    _facQ.setFromEuler(_facE.set(w, i, w * 0.6)),
                    _facS.set(on, on, on)
                );
            });
        }
    }
    facClock();
}
// カウントダウン: ロビーの全員の画面の上に出す。0になったらチャイムと紙吹雪
function facClock() {
    const end = gameMode === 'lobby' ? sec.ctl.cd : 0,
        left = end ? (end - fsvNow()) / 1000 : -99;
    let s = '';
    if (left > 0) s = 'イベント開始まで ' + secClock(Math.ceil(left));
    else if (left > -8) s = 'まもなく開始します';
    if (left <= 0 && left > -3 && fac.cdDone !== end) {
        fac.cdDone = end;
        fac.cfT = 0;
        try {
            gunAudio.init();
            secChime(gunAudio.ctx.currentTime + 0.05);
        } catch (e) {}
    }
    if (s === fac.txt) return;
    fac.txt = s;
    if (!fac.el) {
        fac.el = document.createElement('div');
        fac.el.id = 'fac-clock';
        document.body.appendChild(fac.el);
    }
    fac.el.textContent = s;
    fac.el.className = s ? 'on' + (left <= 10 ? ' last' : '') : '';
}
function facPodStop(pod) {
    // ポッドの受付停止。乗っても始まらない
    if (!facOn('lk')) {
        fac.pod = false;
        return pod;
    }
    if (pod && !fac.pod) lobbyDrinkToast('対戦ポッドは停止中です');
    fac.pod = !!pod;
    return null;
}
function facApply(v, first) {
    v = v || {};
    const o = sec.ctl,
        n = { fw: Number(v.fw) || 0, cf: Number(v.cf) || 0, cd: Number(v.cd) || 0, lc: FAC_LIGHT[v.lc] ? v.lc | 0 : 0 };
    for (const k of FAC_SW) n[k] = v[k] ? 1 : 0;
    if (n.fw && n.fw !== o.fw && !first) sec.fwT = 0;
    if (n.cf && n.cf !== o.cf && !first) fac.cfT = 0;
    sec.ctl = n;
    elv.stop = !!n.st;
    if (facBgmOff !== !!n.bg)
        try {
            facBgmOff = !!n.bg;
            applyLobbyBgmState();
        } catch (e) {}
    secRefreshPanel();
}
// 次の状態を作る。x はカウントダウンの分
function facNext(k, x) {
    const n = Object.assign({}, sec.ctl);
    if (k === 'rs') return { al: 0, dk: 0, st: 0, fw: 0 };
    if (k === 'fw' || k === 'cf') n[k] = Date.now();
    else if (k === 'lc') n.lc = ((n.lc | 0) + 1) % FAC_LIGHT.length;
    else if (k === 'cd') n.cd = x > 0 ? Math.round(fsvNow() + x * 60000) : 0;
    else n[k] = n[k] ? 0 : 1;
    return n;
}
function facSay(k, n) {
    lobbyDrinkToast(
        k === 'rs'
            ? '館内の設備を元に戻しました'
            : k === 'fw'
              ? '花火を打ち上げました'
              : k === 'cf'
                ? '紙吹雪を降らせました'
                : k === 'lc'
                  ? '照明の色: ' + FAC_LIGHT[n.lc][0]
                  : k === 'cd'
                    ? n.cd
                        ? 'カウントダウンを始めました'
                        : 'カウントダウンを止めました'
                    : FAC_NAME[k] + (n[k] ? ' オン' : ' オフ')
    );
}
const FAC_CSS =
    '#pa-panel .r.g3{display:grid;grid-template-columns:repeat(3,1fr)}#pa-panel .r.g3 button{padding:11px 4px;font-size:14px}#pa-panel .say{display:flex;flex-direction:column;gap:5px;margin-top:6px}#pa-panel .say button{padding:7px 10px;font-size:12px;font-weight:400;text-align:left;background:#1d2943}#pa-panel button.rs{background:#5b2230}#pa-panel *{touch-action:pan-y}' +
    '#fac-clock{display:none;position:fixed;left:50%;top:calc(env(safe-area-inset-top, 0px) + 70px);transform:translateX(-50%);padding:7px 20px;border-radius:999px;background:rgba(8,12,22,.82);border:2px solid #ffb03a;color:#fff;font:800 clamp(14px,2.2vw,20px) sans-serif;white-space:nowrap;z-index:59;pointer-events:none;font-variant-numeric:tabular-nums}#fac-clock.on{display:block}#fac-clock.last{border-color:#ff4a4a;color:#ffd9d9}body.play-menu-open #fac-clock{display:none}';
const FAC_HTML =
    '<label>設備</label><div class="r g3">' +
    [
        ['al', '警報'],
        ['dk', '消灯'],
        ['lc', '照明: 通常'],
        ['st', 'エレベーター停止'],
        ['lk', 'ポッド停止'],
        ['bg', '音楽停止'],
        ['sp', 'スプリンクラー'],
        ['lg', '低重力'],
        ['cf', '紙吹雪'],
        ['fw', '花火'],
    ]
        .map(([k, t]) => '<button data-a="' + k + '">' + t + '</button>')
        .join('') +
    '<button data-a="rs" class="rs">全部元に戻す</button></div><label>イベント開始のカウントダウン</label><div class="r">' +
    [1, 3, 5, 10].map((n) => '<button data-a="cd" data-x="' + n + '">' + n + '分</button>').join('') +
    '<button data-a="cd" data-x="0">止める</button></div>';
const FAC_SAY_HTML =
    '<div class="say">' +
    FAC_SAY.map((t, i) => '<button data-a="say" data-x="' + i + '">' + t + '</button>').join('') +
    '</div>';
function secCtl(k, x) {
    if (!localIsAdmin || (!hqSlotOn() && !arkPaOk())) {
        secSfx('deny');
        lobbyDrinkToast(localIsAdmin ? '先にキーカードを差してください' : '操作盤は管理者だけが使えます');
        return;
    }
    const n = facNext(k, x);
    secSfx('ok');
    facSay(k, n);
    const db = secDb();
    if (!db) {
        secApplyCtl(n, false);
        return;
    }
    const ref = db.ref(SEC.path + '/ctl');
    try {
        ref.onDisconnect().remove();
        Promise.resolve(ref.set(n)).catch(secFail);
    } catch (e) {
        secFail(e);
    }
}
function secApplyCtl(v, first) {
    facApply(v, first);
}
function secSync(delta) {
    // ロビーにいる間だけ放送と設備の状態を受け取る
    const db = secDb(),
        want = gameMode === 'lobby' && !!db && !!fbAuthUid;
    sec.refT -= delta;
    if (sec.ref && !want) {
        sec.ref.pa.off();
        sec.ref.ctl.off();
        sec.ref = null;
        secApplyCtl(null, true);
        return;
    }
    if (sec.ref || !want || sec.refT > 0) return;
    const pa = db.ref(SEC.path + '/pa'),
        ctl = db.ref(SEC.path + '/ctl');
    sec.ref = { pa: pa, ctl: ctl };
    let f1 = true,
        f2 = true;
    const bad = () => {
        sec.ref = null;
        sec.refT = 15;
    };
    pa.on(
        'value',
        (s) => {
            const v = s.val(),
                first = f1;
            f1 = false;
            if (!v) {
                const P = sec.pa;
                if (P && P.ts && (P.k || P.link) && !P.out && P.end > P.t) secStopPa();
                return;
            }
            const old = v.ts === sec.paId;
            sec.paId = v.ts;
            if (typeof v.l === 'string') {
                const at = Math.max(0, (fsvNow() - v.ts) / 1000);
                if ((first || !old) && !(sec.pa && sec.pa.ts === v.ts) && !(v.s > 0 && at > v.s + 1)) secPlayPa(v, at);
                return;
            } // リンクは途中からでも流す
            if (!first && !old) secPlayPa(v);
        },
        bad
    ); // 入った時に残っていた放送(ファイル)は鳴らさない
    ctl.on(
        'value',
        (s) => {
            secApplyCtl(s.val(), f2);
            f2 = false;
        },
        bad
    );
}
// ---- 放送の画面(管理者だけ) ----
function secBuildUi() {
    const st = document.createElement('style');
    st.textContent =
        '#pa-sub{display:none;position:fixed;left:50%;bottom:23%;transform:translateX(-50%);max-width:min(760px,86vw);padding:8px 20px 11px;background:rgba(8,12,22,.84);border-left:4px solid #ffb03a;border-radius:8px;color:#fff;z-index:60;pointer-events:none;text-align:center;font-family:sans-serif}#pa-sub .h{font-size:12px;color:#ffc766;letter-spacing:.2em;margin-bottom:3px}#pa-sub .b{font-size:clamp(15px,2.3vw,22px);font-weight:700;line-height:1.45;word-break:break-word}' +
        '#pa-panel{display:none;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(430px,92vw);max-height:88vh;overflow-y:auto;box-sizing:border-box;padding:16px;background:#121a2c;border:1px solid #3a4b74;border-radius:12px;color:#e8eefc;z-index:300;font-family:sans-serif;touch-action:pan-y}#pa-panel.on{display:block}#pa-panel h3{margin:0 0 10px;font-size:18px}#pa-panel label{display:block;font-size:13px;color:#a9b8dc;margin:10px 0 4px}#pa-panel textarea{width:100%;height:84px;box-sizing:border-box;border-radius:8px;border:1px solid #3a4b74;background:#0b1120;color:#fff;font-size:16px;padding:8px;resize:vertical}#pa-panel input[type=url]{width:100%;box-sizing:border-box;border-radius:8px;border:1px solid #3a4b74;background:#0b1120;color:#fff;font-size:16px;padding:9px 8px}#pa-panel .now{display:none;align-items:center;gap:8px;margin:0 0 6px;padding:9px 10px;border-radius:8px;background:#2a1520;border:1px solid #7a2636;font-size:14px}#pa-panel .now.on{display:flex}#pa-panel .now span{flex:1}#pa-panel .now button{background:#c9202f}#pa-panel button:disabled{opacity:.5}#pa-panel input[type=file]{width:100%;font-size:13px;color:#cfe}#pa-panel .i{font-size:12px;color:#ffc766;min-height:17px;margin-top:4px}#pa-panel button{border:0;border-radius:8px;padding:11px 12px;font-size:15px;font-weight:700;color:#fff;background:#33456f;cursor:pointer}#pa-panel button.on{background:#c9202f}#pa-panel .go{background:#c9202f;flex:2}#pa-panel .r{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}#pa-panel .r button{flex:1}#pa-panel .x{position:absolute;right:10px;top:10px;padding:6px 11px}' +
        FAC_CSS;
    document.head.appendChild(st);
    const e = document.createElement('div');
    e.id = 'pa-panel';
    e.innerHTML =
        '<button class="x" data-a="close">×</button><h3>館内放送</h3><div class="now"><span></span><button data-a="stop">■ 停止</button></div><label>音声の直リンク(長さの制限なし・ファイルより優先)</label><input type="url" inputmode="url" autocomplete="off" maxlength="1000" placeholder="https://…/music.mp3"><label>音声ファイル(30秒まで・無くてもOK)</label><input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg"><div class="i"></div><label>画面の下に出す文字</label><textarea maxlength="400" placeholder="例: 本日21時からイベントを始めます。広間に集合してください。"></textarea>' +
        FAC_SAY_HTML +
        '<div class="r"><button data-a="test">自分だけ試聴</button><button class="go" data-a="send">放送する</button></div>' +
        FAC_HTML;
    document.body.appendChild(e);
    sec.el = e;
    const info = e.querySelector('.i'),
        ta = e.querySelector('textarea'),
        url = e.querySelector('input[type=url]');
    let busy = false;
    for (const ev of ['keydown', 'keyup', 'keypress'])
        e.addEventListener(ev, (k) => {
            k.stopPropagation();
            if (ev === 'keydown' && k.key === 'Escape') secClosePa();
        });
    for (const ev of ['mousedown', 'touchstart', 'touchmove', 'touchend', 'pointerdown', 'wheel'])
        e.addEventListener(ev, (k) => k.stopPropagation(), { passive: true });
    e.querySelector('input[type=file]').addEventListener('change', (k) => {
        const f = k.target.files && k.target.files[0];
        sec.clip = null;
        info.textContent = '';
        if (!f) return;
        if (f.size > 25e6) {
            info.textContent = 'ファイルが大きすぎます(25MBまで)';
            return;
        }
        info.textContent = '読み込み中…';
        gunAudio.init();
        f.arrayBuffer()
            .then(
                (ab) =>
                    new Promise((ok, ng) => {
                        const p = gunAudio.ctx.decodeAudioData(ab, ok, ng);
                        if (p && p.then) p.then(ok, ng);
                    })
            )
            .then((b) => {
                sec.clip = secEncode(b);
                info.textContent =
                    f.name.slice(0, 30) +
                    ' ' +
                    sec.clip.s.toFixed(1) +
                    '秒' +
                    (sec.clip.cut ? '(30秒で切りました)' : '');
            })
            .catch(() => {
                info.textContent = 'この形式の音声は使えません。mp3 か m4a か wav にしてください';
            });
    });
    e.addEventListener('click', (k) => {
        const a = k.target.getAttribute && k.target.getAttribute('data-a');
        if (!a) return;
        if (a === 'close') {
            secClosePa();
            return;
        }
        if (a === 'say') {
            ta.value = FAC_SAY[+k.target.getAttribute('data-x')];
            return;
        }
        if (FAC_NAME[a] || a === 'lc' || a === 'fw' || a === 'cf' || a === 'cd' || a === 'rs') {
            secCtl(a, +k.target.getAttribute('data-x'));
            return;
        }
        if (a === 'stop') {
            secStopAll();
            return;
        }
        if (busy) return;
        const m = ta.value.trim();
        if (url.value.trim()) {
            const f = secLinkFix(url.value);
            if (f.e) {
                info.textContent = f.e;
                return;
            }
            busy = true;
            info.textContent = 'リンクを確認中…';
            const bs = e.querySelectorAll('[data-a=test],[data-a=send]');
            bs.forEach((b) => {
                b.disabled = true;
            });
            secLinkProbe(f.u)
                .then(
                    (du) => {
                        info.textContent = du ? '長さ ' + secClock(du) : '終わりの無い音声です(停止を押すまで流れます)';
                        if (a === 'test') secPlayPa({ m: m, l: f.u, s: du });
                        else {
                            secSendLink(f.u, du, m);
                            secClosePa();
                        }
                    },
                    (w) => {
                        info.textContent =
                            w === 'time'
                                ? 'リンクの返事がありません(12秒待ちました)'
                                : 'このリンクは流せません。音声ファイルそのもののリンクか確かめてください';
                    }
                )
                .then(() => {
                    busy = false;
                    bs.forEach((b) => {
                        b.disabled = false;
                    });
                });
            return;
        }
        if (!m && !sec.clip) {
            info.textContent = '音声か文字のどちらかを入れてください';
            return;
        }
        if (a === 'test') secPlayPa({ m: m, a: sec.clip && sec.clip.a, nm: localPlayerName });
        else {
            secSendPa(m);
            secClosePa();
        }
    });
}
function secClock(t) {
    t = Math.max(0, Math.floor(t));
    const h = Math.floor(t / 3600),
        m = Math.floor(t / 60) % 60,
        z = (n) => String(n).padStart(2, '0');
    return (h ? h + ':' + z(m) : m) + ':' + z(t % 60);
}
function secNowBar() {
    // 流れている間だけ、画面の上に経過と停止ボタンを出す
    const P = sec.pa,
        n = sec.el.querySelector('.now'),
        k = !P
            ? ''
            : (P.ts ? '放送中' : '試聴中') +
              (P.link ? ' ' + secClock(P.t0 + P.t - P.lead) + (P.dur ? ' / ' + secClock(P.dur) : '') : '');
    if (n._k === k) return;
    n._k = k;
    n.classList.toggle('on', !!P);
    n.firstChild.textContent = k;
}
function secRefreshPanel() {
    if (!sec.el) return;
    for (const k of FAC_SW) sec.el.querySelector('[data-a=' + k + ']').classList.toggle('on', !!sec.ctl[k]);
    sec.el.querySelector('[data-a=lc]').textContent = '照明: ' + FAC_LIGHT[sec.ctl.lc | 0][0];
}
function secOpenPa() {
    if (!localIsAdmin || (!hqSlotOn() && !arkPaOk())) {
        secSfx('deny');
        lobbyDrinkToast(localIsAdmin ? '先にキーカードを差してください' : '操作盤は管理者だけが使えます');
        return;
    }
    sec.paOpen = true;
    for (const k in keys) keys[k] = false;
    secRefreshPanel();
    sec.el.classList.add('on');
    blExitLock();
}
function secClosePa() {
    sec.paOpen = false;
    if (sec.el) {
        sec.el.classList.remove('on');
        if (document.activeElement && sec.el.contains(document.activeElement)) document.activeElement.blur();
    }
}
// ---- カメラ ----
function secCamStep(d) {
    if (sec.camCd > 0) return;
    sec.camCd = 0.28;
    sec.cam = (sec.cam + d + SEC_CAMS.length) % SEC_CAMS.length;
    sec.bigAcc = 9;
    sec.camSent = 0;
    secSfx('cam');
}
function secSeatInput() {
    if (Math.abs(state.moveRight) > 0.4) secCamStep(state.moveRight > 0 ? 1 : -1);
    state.moveRight = 0;
} // 座っている間は左右でカメラを切り替える
function secRender(i, target) {
    arkCamDeep(() => secRender1(i, target));
}
function secRender1(i, target) {
    const c = SEC_CAMS[i],
        v = [
            [sec.screens, false],
            [sec.group, c[3] === 1],
            [elv.roof, c[3] === 2],
        ].concat(elv.hall.map((m) => [m, true])),
        old = v.map((q) => q[0].visible);
    v.forEach((q) => {
        q[0].visible = q[1];
    });
    sec.pc.position.set(c[1][0], c[1][1] - 0.05, c[1][2]);
    sec.pc.lookAt(c[2][0], c[2][1], c[2][2]);
    const pt = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    renderer.render(scene, sec.pc);
    renderer.setRenderTarget(pt);
    v.forEach((q, k) => {
        q[0].visible = old[k];
    });
}
function secRenderCams(delta) {
    // 部屋に人がいる時だけ。小さい画面は1台ずつ順番に
    const deep = arkCamSeen();
    if (!sec.built || gameMode !== 'lobby' || (!deep && !secInCtl(player.position))) return;
    const m = isMobileDevice();
    sec.acc += delta;
    sec.bigAcc += delta;
    if (sec.bigAcc > 1 / (m ? 6 : 12)) {
        sec.bigAcc = 0;
        secRender(sec.cam, sec.big);
    } else if (deep !== 1 && sec.acc > (m ? 0.45 : 0.2)) {
        sec.acc = 0;
        secRender(sec.next, sec.rts[sec.next]);
        sec.next = (sec.next + 1) % SEC_CAMS.length;
    }
    const d = new Date(),
        k = sec.cam + ':' + d.getSeconds();
    if (k !== sec.ovKey) {
        sec.ovKey = k;
        const c = sec.ov.c,
            z = (n) => String(n).padStart(2, '0');
        c.clearRect(0, 0, 800, 450);
        c.font = 'bold 26px monospace';
        c.textBaseline = 'top';
        c.fillStyle = 'rgba(0,0,0,0.5)';
        c.fillRect(12, 12, 400, 40);
        c.fillRect(590, 12, 198, 40);
        c.fillStyle = '#fff';
        c.fillText('CAM' + (sec.cam + 1) + ' ' + SEC_CAMS[sec.cam][0], 22, 19);
        c.fillText(z(d.getHours()) + ':' + z(d.getMinutes()) + ':' + z(d.getSeconds()), 640, 19);
        if (d.getSeconds() % 2) {
            c.fillStyle = '#ff3030';
            c.beginPath();
            c.arc(613, 32, 8, 0, 7);
            c.fill();
        }
        sec.ov.t.needsUpdate = true;
    }
}
// ---- 毎フレーム ----
const _secC = new THREE.Color();
function updateSec(delta) {
    if (!sec.built) return;
    const p = player.position,
        lobby = gameMode === 'lobby';
    secSync(delta);
    if (!lobby) {
        if (sec.pa) secStopPa();
        if (sec.paOpen) secClosePa();
        return;
    }
    if (!sec.el) secBuildUi();
    sec.t += delta;
    sec.camCd = Math.max(0, sec.camCd - delta);
    secUpdatePa(delta);
    if (sec.paOpen) secNowBar();
    if (sec.paOpen && (!localIsAdmin || pvp.isDown)) secClosePa();
    const cab = elvInCab(p);
    if (!cab && p.x > 15.4 && p.y > -6 && !lftIn(p)) {
        const c = p.y < 4.9 ? 2.6 : p.y < 8.6 ? 7.3 : 99;
        if (p.y > c) {
            p.y = c;
            state.velocityY = Math.min(0, state.velocityY);
        }
    } // 1階と2階の天井
    const here = !cab && secHere(p);
    sec.group.visible = here || (cab && Math.abs(elv.y - SEC.y) < 3);
    // 扉: 管理者は中からなら近づくだけで開く。通っている間は閉めない
    if (hqPass() && here && Math.abs(p.z - SEC.dz) < 1.2 && p.x > 25.6 && p.x < 27.6) {
        if (sec.hold <= 0 && sec.open < 0.1) secSfx('gate');
        sec.hold = Math.max(sec.hold, 0.5);
    }
    if (here && !hqPass() && secInCtl(p)) p.set(24.8, SEC.y, 10);
    sec.hold = Math.max(0, sec.hold - delta);
    sec.open = Math.max(0, Math.min(1, sec.open + ((sec.hold > 0 && sec.cardT < 0.45 ? 1 : -1) * delta) / 0.7));
    const o = sec.open * sec.open * (3 - 2 * sec.open) * 0.76;
    sec.doorPart[0].position.z = SEC.dz - o;
    sec.doorPart[1].position.z = SEC.dz + o;
    sec.cardT = Math.max(0, sec.cardT - delta);
    sec.card.visible = false;
    sec.card.position.x = 25.9 - Math.abs(sec.cardT - 0.45) * 0.35;
    sec.ledT = Math.max(0, sec.ledT - delta);
    if (!sec.ledT) sec.led = 0;
    sec.ledMat.color.setHex(sec.led > 0 ? 0x30ff6a : sec.led < 0 && Math.sin(sec.t * 30) > 0 ? 0x3a0505 : 0xff2a2a);
    secUpdateLive(delta, p, here);
    // だれかが大きい画面で見ているカメラは、赤いランプが点滅
    const mine = secAtCams(p);
    sec.camSent -= delta;
    if (mine && sec.camSent <= 0) {
        sec.camSent = 5;
        broadcastEvent('cam', null, { o: sec.cam });
    }
    const on = {};
    if (mine) on[sec.cam] = 1;
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (m && secAtCams(m.position)) on[sec.watch[id] || 0] = 1;
        else delete sec.watch[id];
    }
    for (let i = 0; i < SEC_CAMS.length; i++)
        sec.domeLed.setColorAt(i, _secC.setHex(on[i] && sec.t % 0.9 < 0.45 ? 0xff1a1a : 0x2a0c0c));
    sec.domeLed.instanceColor.needsUpdate = true;
    sec.statT -= delta;
    if (here && sec.statT <= 0) {
        sec.statT = 1;
        const c = sec.stat.c,
            n = Object.keys(remotePlayers).length + 1,
            T = sec.ctl,
            L = [
                ['人数', n + '人'],
                ['昇降機', T.st ? '停止' : ELV.name[elv.floor] + '階'],
                ['警報', T.al ? '作動' : 'なし'],
                ['照明', T.dk ? '消灯' : FAC_LIGHT[T.lc][0]],
                ['ポッド', T.lk ? '停止' : '受付中'],
                ['音楽', T.bg ? '停止' : '再生'],
                ['散水', T.sp ? '作動' : 'なし'],
                ['重力', T.lg ? '低' : '通常'],
            ];
        c.fillStyle = '#07131f';
        c.fillRect(0, 0, 512, 256);
        c.fillStyle = '#16324a';
        c.fillRect(255, 14, 2, 228);
        c.font = 'bold 28px sans-serif';
        c.textBaseline = 'middle';
        L.forEach((q, i) => {
            const x = (i >> 2) * 256,
                y = 40 + (i % 4) * 58;
            c.fillStyle = '#5fc8ff';
            c.textAlign = 'left';
            c.fillText(q[0], x + 18, y);
            c.fillStyle = /停止|作動|消灯|低/.test(q[1]) ? '#ff7a6a' : '#eafff2';
            c.textAlign = 'right';
            c.fillText(q[1], x + 240, y, 140);
        });
        sec.stat.t.needsUpdate = true;
    }
    // 消灯・警報: 建物の明るさをまとめて変える
    const al = sec.ctl.al ? 0.5 + 0.5 * Math.sin(sec.t * 5) : 0,
        b = sec.ctl.dk ? 0.34 : 1,
        r = b + al * 0.3 * (sec.ctl.dk ? 1 : 0),
        g = b * (1 - al * 0.5),
        q = facTint(sec.t),
        key = r.toFixed(2) + g.toFixed(2) + q.map((v) => v.toFixed(2)).join();
    if (key !== sec.tint) {
        sec.tint = key;
        for (const m of elv.mats)
            m.color.setRGB(Math.min(1, r) * q[0], g * q[1], Math.min(1, g * (sec.ctl.dk ? 1.25 : 1)) * q[2]);
    }
    sec.beacon.visible = !!sec.ctl.al;
    if (sec.ctl.al) {
        sec.beacon.material.color.setRGB(0.35 + al * 0.65, 0.05, 0.05);
        sec.siren -= delta;
        if (sec.siren <= 0) {
            sec.siren = 1.1;
            try {
                gunAudio.init();
                const c = gunAudio.ctx,
                    t = c.currentTime,
                    q = c.createOscillator(),
                    v = c.createGain();
                q.type = 'sawtooth';
                q.frequency.setValueAtTime(620, t);
                q.frequency.linearRampToValueAtTime(980, t + 0.55);
                q.frequency.linearRampToValueAtTime(620, t + 1.05);
                v.gain.setValueAtTime(0.0001, t);
                v.gain.linearRampToValueAtTime(0.07, t + 0.05);
                v.gain.setValueAtTime(0.07, t + 0.95);
                v.gain.linearRampToValueAtTime(0.0001, t + 1.08);
                q.connect(v);
                v.connect(secHornIn());
                q.start(t);
                q.stop(t + 1.1);
            } catch (e) {}
        }
    }
    // 花火: 6発を順番に、15秒
    sec.fwT += delta;
    const F = sec.fw,
        act = sec.fwT < 15;
    F.visible = act;
    if (act) {
        const P = F.geometry.attributes.position.array,
            C = F.geometry.attributes.color.array,
            H = [
                [1, 0.1, 0.16],
                [1, 0.62, 0],
                [0, 0.72, 0.25],
                [0.32, 0.2, 1],
                [0.95, 0.1, 0.72],
                [1, 0.32, 0],
            ],
            rnd = (n) => {
                const x = Math.sin(n * 127.1) * 43758.5453;
                return x - Math.floor(x);
            };
        for (let i = 0; i < 6; i++) {
            const u = sec.fwT - i * 0.42,
                n = Math.floor(u / 2.5),
                a = u - n * 2.5,
                s = i * 17 + n * 5,
                cx = -12 + rnd(s) * 44,
                cy = 17 + rnd(s + 1) * 11,
                cz = -42 - rnd(s + 2) * 14,
                col = H[(i + n + 60) % 6],
                ok = u >= 0 && n * 2.5 + i * 0.42 < 12.6,
                k = 1 - Math.exp(-a * 2.6),
                fade = ok ? Math.max(0, 1 - a / 2.3) : 0;
            if (ok && a < delta && a >= 0) secBoom(i);
            for (let j = 0; j < 80; j++) {
                const q = (i * 80 + j) * 3,
                    h = 1 - (2 * (j + 0.5)) / 80,
                    w = Math.sqrt(1 - h * h),
                    g2 = j * 2.39996,
                    R = 6.2 * k * (0.86 + rnd(j) * 0.2);
                P[q] = cx + Math.cos(g2) * w * R;
                P[q + 1] = cy + h * R - a * a * 0.75;
                P[q + 2] = cz + Math.sin(g2) * w * R;
                const f = fade * (0.75 + 0.25 * Math.sin(a * 30 + j));
                const e = (i * 80 + j) * 4,
                    v = j % 4 ? 1 : 0;
                C[e] = Math.max(col[0], v ? 0 : 1);
                C[e + 1] = Math.max(col[1], v ? 0 : 0.9);
                C[e + 2] = Math.max(col[2], v ? 0 : 0.35);
                C[e + 3] = Math.min(1, f * 1.7);
            }
        }
        F.geometry.attributes.position.needsUpdate = true;
        F.geometry.attributes.color.needsUpdate = true;
    }
}
function secBoom(i) {
    try {
        gunAudio.init();
        const c = gunAudio.ctx,
            t = c.currentTime + 0.12,
            o = c.createOscillator(),
            g = c.createGain();
        o.frequency.setValueAtTime(120 + i * 8, t);
        o.frequency.exponentialRampToValueAtTime(38, t + 0.4);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
        o.connect(g);
        g.connect(gunAudio.destination);
        o.start(t);
        o.stop(t + 0.65);
    } catch (e) {}
}
// ---- 地球儀のホログラム = フィニッシャーパネル ----
// 離れている時は小さな地球儀。近づくと、浮き上がりながら球がほどけて世界地図になり、その地図がフィニッシャーパネルに変わる。離れると逆に戻る
const HGR_GLOBE = {
    x: 2.6,
    z: -7.6,
    on: false,
    k: 0,
    spin: 0,
    mesh: null,
    cone: null,
    flash: null,
    tex: null,
    far: [],
    NU: 36,
    NV: 18,
};
