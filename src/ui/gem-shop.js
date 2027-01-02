// ショップの画面
// 上の絵つきタブでページを替える。ジェムは全部「注文 → 管理者の承認 → 配送 → 受け取り」。本物のお金もカードの番号も、どこにも出てこない
// 3Dの商品は、いつもの canvas へ直接描く(その間ロビーは描かない)。枠や字は上に重ねた DOM で、枠の中だけ透けている
var gms = {
    on: false,
    el: null,
    tab: '',
    say: '',
    t: 0,
    hov: -1,
    hid: [],
    sc: null,
    cel: null,
    num: 0,
    log: null,
    d: {},
    busy: false,
};

function gemTyping() {
    const a = document.activeElement;
    return !!(a && gms.el && gms.el.contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName));
}

function gemSync() {
    const b = document.getElementById('gem-btn');
    if (b) {
        b.querySelector('span').textContent = 'ショップ';
        b.classList.toggle('dm-new', (adminReal() && gem.adm.n > 0) || gem.gotN > 0);
    }
    for (const e of document.querySelectorAll('.g-purse')) {
        const h = gemPurse();
        if (e._h !== h) e.innerHTML = e._h = h;
    }
    if (gms.on && !gms.cel) {
        gms.num = gemBal();
        gmsPaint();
    }
}

function gemToast(n, why) {
    lobbyDrinkToast('ジェム +' + gemFmt(n) + '(' + why + ')');
    if (gameMode === 'lobby') gemSnd('claim');
}

function gemSnd(k) {
    // 鈴のような音。倍音をずらして、石が光る感じにする
    if (!gunAudio.ctx || !gunAudio.dry) return;
    const c = gunAudio.ctx,
        t0 = c.currentTime + 0.01;
    const bell = (f, at, v, d) => {
        for (const [m, a] of [
            [1, 1],
            [2.76, 0.35],
            [5.4, 0.14],
        ]) {
            const o = c.createOscillator(),
                g = c.createGain();
            o.frequency.value = f * m;
            g.gain.setValueAtTime(0, t0 + at);
            g.gain.linearRampToValueAtTime(v * a, t0 + at + 0.004);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + d / m);
            o.connect(g);
            g.connect(gunAudio.dry);
            o.start(t0 + at);
            o.stop(t0 + at + d + 0.05);
        }
    };
    if (k === 'tap') bell(1318, 0, 0.05, 0.25);
    else if (k === 'no') {
        bell(330, 0, 0.06, 0.3);
        bell(262, 0.09, 0.06, 0.35);
    } else if (k === 'get') bell(1760 + Math.random() * 900, 0, 0.035, 0.22);
    else if (k === 'claim') [988, 1319, 1661, 1976].forEach((f, i) => bell(f, i * 0.07, 0.07, 0.9));
    else if (k === 'open') [523, 784, 1047, 1319, 1568, 2093].forEach((f, i) => bell(f, i * 0.045, 0.08, 1.5));
}

function gmsBuild() {
    if (gms.el) return;
    const e = (gms.el = document.createElement('div'));
    e.id = 'gms';
    document.body.appendChild(e);
    const I = '<img alt="" src="' + GEM_ICON + '">';
    const T = (k, t, d) =>
        '<button type="button" data-g="tab:' +
        k +
        '" data-t="' +
        k +
        '"><svg viewBox="0 0 32 32">' +
        d +
        '</svg><span>' +
        t +
        '</span><i></i></button>';
    e.innerHTML =
        '<div class="g-top"><h2>ショップ</h2><div class="g-tabs">' +
        T(
            '',
            'ホーム',
            '<path fill="#ff8a3d" d="M16 4L3 15h4v12h18V15h4z"/><path fill="#ffd9a8" d="M7 15L16 7l9 8v12H7z"/><path fill="#b5531a" d="M13 18h6v9h-6z"/>'
        ) +
        T(
            'gem',
            'ジェム',
            '<path fill="#7ff0ff" d="M16 3l10 6v14l-10 6-10-6V9z"/><path fill="#fff" opacity=".75" d="M16 3l10 6-10 6-10-6z"/><path fill="#3a86ff" d="M16 15l10-6v14l-10 6z"/>'
        ) +
        T(
            'inv',
            '持ち物',
            '<path fill="#4a78ff" d="M6 12q0-8 10-8t10 8v15H6z"/><path fill="#7ea2ff" d="M6 12q0-8 10-8t10 8v3H6z"/><path fill="#ffd24a" d="M9 17h14v8H9z"/><path fill="#a86f00" d="M14 16h4v5h-4z"/><path fill="none" stroke="#2a49b0" stroke-width="2.400" d="M12 5q0-3 4-3t4 3"/>'
        ) +
        T(
            'ord',
            '注文',
            '<path fill="#d9a05b" d="M4 10l12-5 12 5v13l-12 5-12-5z"/><path fill="#f3c98b" d="M4 10l12-5 12 5-12 5z"/><path fill="#a8703a" d="M16 15l12-5v13l-12 5z"/><path fill="#fff" opacity=".85" d="M9 8l12 5v4l3-1.200v-4L12 6.700z"/>'
        ) +
        T(
            'code',
            'コード',
            '<path fill="#ff7fb0" d="M3 9h26v5a2.500 2.500 0 000 5v5H3v-5a2.500 2.500 0 000-5z"/><path stroke="#fff" stroke-width="2" stroke-dasharray="2.500 2.500" d="M20 10v13"/><path fill="#fff" d="M8 13h8v2.200H8zM8 18h6v2.200H8z"/>'
        ) +
        T(
            'log',
            '履歴',
            '<circle cx="16" cy="16" r="12" fill="#ffd66b"/><circle cx="16" cy="16" r="8.500" fill="#fff6dc"/><path stroke="#7a5200" stroke-width="2.400" stroke-linecap="round" fill="none" d="M16 10.500V16l4 2.500"/>'
        ) +
        T(
            'adm',
            '管理',
            '<path fill="#9d8bff" d="M16 3l11 4v9c0 7-5 11-11 13C10 27 5 23 5 16V7z"/><path stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" d="M10.500 16l4 4 7-8"/>'
        ) +
        '</div><div class="g-bal">' +
        I +
        '<b></b></div><button type="button" class="g-x" data-g="close" aria-label="閉じる">×</button></div><div class="g-main"><div class="g-scr"><div class="g-sec">ボックス</div><div class="g-grid four">' +
        BOX_KIND.map(
            (K, i) =>
                '<div class="g-card" data-i="' +
                (i + 6) +
                '"><div class="g-win"></div><div class="g-txt"><small class="big">' +
                K.n +
                '</small></div><button type="button" class="g-buy" data-g="buy" data-i="' +
                (i + 6) +
                '">' +
                I +
                K.g +
                '</button></div>'
        ).join('') +
        '</div><div class="g-sec" id="g-gem">' +
        I +
        'ジェム</div><div class="g-grid">' +
        GEM_PACKS.map(
            (P, i) =>
                '<div class="g-card g-' +
                P.k +
                '" data-i="' +
                i +
                '">' +
                (P.tag ? '<em>' + P.tag + '</em>' : '') +
                '<div class="g-win"></div><div class="g-txt"><strong>' +
                I +
                gemFmt(P.g) +
                '</strong><small>' +
                P.n +
                '</small></div><button type="button" class="g-buy" data-g="buy" data-i="' +
                i +
                '">注文する</button></div>'
        ).join('') +
        '</div></div><div class="g-sheet"><div class="g-in"></div></div></div><div class="g-plus"></div>';
    e.addEventListener('click', (x) => {
        if (gms.cel) {
            if (gms.cel.t > 0.4) gms.cel.skip = true;
            return;
        }
        const b = x.target.closest('[data-g]');
        if (b) {
            x.preventDefault();
            gmsAct(b.getAttribute('data-g'), b);
        } else if (gms.tab === 'buy' && x.target.classList.contains('g-sheet')) gmsAct('tab:');
    });
    e.querySelector('.g-scr').addEventListener(
        'scroll',
        (x) => {
            const q = x.target,
                v =
                    q.scrollTop > 4 && q.scrollTop + q.clientHeight * 0.45 > e.querySelector('#g-gem').offsetTop
                        ? 'gem'
                        : '';
            if (v !== gms.sec) {
                gms.sec = v;
                gmsPaint();
            }
        },
        { passive: true }
    );
    e.addEventListener(
        'pointermove',
        (x) => {
            const c = x.target.closest('.g-card');
            gms.hov = c ? +c.getAttribute('data-i') : -1;
        },
        { passive: true }
    );
    e.addEventListener('input', (x) => {
        if (x.target.name) gms.d[x.target.name] = x.target.value;
    });
    for (const n of ['keydown', 'keyup'])
        e.addEventListener(n, (x) => {
            x.stopPropagation();
            if (n === 'keydown' && x.key === 'Enter' && !x.isComposing && x.target.dataset && x.target.dataset.enter)
                gmsAct(x.target.dataset.enter, x.target);
        });
    for (const n of ['mousedown', 'pointerdown', 'touchstart', 'touchmove', 'wheel'])
        e.addEventListener(n, (x) => x.stopPropagation(), { passive: true });
    window.addEventListener(
        'keydown',
        (x) => {
            if (!gms.on) return;
            if (x.key === 'Escape') {
                x.stopImmediatePropagation();
                if (gms.tab) gmsAct('tab:');
                else gmsClose();
            } else if (!e.contains(x.target)) x.stopImmediatePropagation();
        },
        true
    ); // 開いている間は、移動や E がロビーへ届かない
}

function gmsScene() {
    if (gms.sc) return gms.sc;
    const L = (s) => {
        s.add(new THREE.AmbientLight(0xffffff, 0.6));
        const a = new THREE.DirectionalLight(0xffffff, 1.1);
        a.position.set(-2, 5, 4);
        s.add(a);
        const b = new THREE.DirectionalLight(0x9db8ff, 0.6);
        b.position.set(4, 1, -2);
        s.add(b);
        return s;
    };
    const quad = (f, u, o) => {
            const s = new THREE.Scene(),
                m = new THREE.Mesh(
                    new THREE.PlaneGeometry(2, 2),
                    new THREE.ShaderMaterial(
                        Object.assign(
                            {
                                uniforms: u,
                                depthTest: false,
                                depthWrite: false,
                                toneMapped: false,
                                vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
                                fragmentShader: f,
                            },
                            o || {}
                        )
                    )
                );
            m.frustumCulled = false;
            s.add(m);
            return { s, u };
        },
        nz = 'float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))/255.;';
    const bg = quad(
        'uniform float t,a,k;varying vec2 u;void main(){vec2 p=(u-vec2(.5,1.08))*vec2(a,1.);float r=length(p),g=atan(p.x,-p.y);float b=.5+.5*sin(g*13.+t*.10)*sin(g*7.-t*.07);vec3 c=mix(vec3(.20,.13,.46),vec3(.045,.065,.20),smoothstep(0.,1.15,r));c+=vec3(.16,.18,.42)*pow(b,3.)*smoothstep(1.3,.1,r)*.75;c+=vec3(.03,.16,.24)*smoothstep(.55,0.,u.y);c*=1.-k*.55;' +
            nz +
            'gl_FragColor=vec4(c+n,1.);}',
        { t: { value: 0 }, a: { value: 1 }, k: { value: 0 } }
    );
    const gw = quad(
        'uniform vec3 c;uniform float v;varying vec2 u;void main(){vec2 p=u*2.-1.;float r=length(p*vec2(1.,1.05)+vec2(0.,.12));float e=smoothstep(1.,.72,abs(p.x))*smoothstep(1.,.72,abs(p.y));gl_FragColor=vec4(c*v*pow(max(0.,1.-r),1.5)*e,1.);}',
        { c: { value: new THREE.Color() }, v: { value: 1 } },
        { blending: THREE.AdditiveBlending, transparent: true }
    );
    const S = (gms.sc = { bg, gw, it: [], cam: new THREE.PerspectiveCamera(26, 1, 0.1, 60), s: L(new THREE.Scene()) });
    for (const P of GEM_PACKS) {
        const m = gemModel(P.k);
        m.visible = false;
        S.s.add(m);
        S.it.push(m);
    }
    for (const K of BOX_KIND) {
        const m = bxModel(K.k);
        m.userData.vs = { s: 1.42, w: 1.5, e: 1.45, h: 1.6 }[K.k];
        m.userData.y = { s: 0.5, w: 0.3, e: 0.2, h: 0.28 }[K.k];
        m.visible = false;
        S.s.add(m);
        S.it.push(m);
    }
    const o = new THREE.InstancedMesh(gemGeo(12), gemMat(), 44);
    o.frustumCulled = false;
    o.visible = false;
    o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    S.s.add(o);
    S.fly = o;
    return S;
}
const GMS_COL = [0x3f6fd8, 0x7a4fe0, 0x2f8fe8, 0xa04fe0, 0x35b6d8, 0xe0a63a, 0x2f8fe8, 0xd98a3a, 0xd8489a, 0x35c47a];
function gmsOpen() {
    if (gms.on || gameMode !== 'lobby' || duel.active) return;
    try {
        gmsBuild();
        gmsScene();
    } catch (e) {
        console.warn('[ジェム] 開けませんでした', e);
        return;
    }
    if (adminState.open) setAdminPanelOpen(false);
    if (loadoutScreenOpen) closeLoadoutScreen();
    gms.on = true;
    gms.t = 0;
    gms.tab = gms.say = '';
    gms.cel = null;
    gms.d = {};
    gms.num = gemBal();
    for (const k in keys) keys[k] = false;
    state.moveForward = state.moveRight = 0;
    gms.ht = 0;
    gmsHide();
    document.body.classList.add('gms-on');
    gms.el.className = 'on';
    gmsSheetOff();
    setLobbyBgmMuffled(true);
    blExitLock();
    gmsPaint();
    gemSnd('tap');
    if (acc.aid && acc.ready) gemLoad().then(boxAsk);
}

function gmsClose() {
    if (!gms.on) return;
    gms.on = false;
    gms.cel = null;
    gms.el.className = '';
    document.body.classList.remove('gms-on');
    for (const o of gms.hid) o.classList.remove('vw-h');
    gms.hid.length = 0;
    if (document.activeElement) document.activeElement.blur();
    setLobbyBgmMuffled(false);
    if (!isMobileDevice() && !duel.active && startOverlay.style.display === 'none') blRequestLock();
}

function gmsHide() {
    for (const o of document.body.children) {
        if (o === gms.el || o.tagName === 'CANVAS' || o.tagName === 'SCRIPT' || o.classList.contains('vw-h')) continue;
        const c = getComputedStyle(o);
        if (c.display !== 'none' && (+c.zIndex || 0) < 95) {
            o.classList.add('vw-h');
            gms.hid.push(o);
        }
    }
} // 後から出てきた案内も隠すので、ときどき見直す

function gmsPaint() {
    const e = gms.el;
    if (!e) return;
    e.querySelector('.g-bal b').textContent = acc.aid || adminReal() ? gemFmt(gms.num) : 'ゲスト';
    const n = { ord: gemOrdList().filter(([, o]) => gemOrdNow(o).got).length, adm: gem.adm.n };
    e.querySelectorAll('.g-tabs button').forEach((b) => {
        const k = b.dataset.t,
            c = n[k] || 0;
        b.classList.toggle('on', k === (gms.tab === 'buy' || !gms.tab ? gms.sec || '' : gms.tab));
        b.lastChild.textContent = c || '';
        b.lastChild.style.display = c ? '' : 'none';
        if (k === 'adm') b.style.display = adminReal() ? '' : 'none';
    });
    e.querySelector('.g-main').className = 'g-main' + (gms.tab && gms.tab !== 'buy' ? ' page' : '');
}

function gmsAct(a, b) {
    if (gms.busy) return;
    if (a === 'close') {
        gmsClose();
        return;
    }
    if (a === 'tab:gem' || a === 'tab:') {
        const q = gms.el.querySelector('.g-scr'),
            buy = gms.tab === 'buy';
        gms.tab = '';
        gms.say = '';
        gemSnd('tap');
        gmsPaint();
        gemSheet();
        if (!buy) {
            q.scrollTop = a === 'tab:' ? 0 : gms.el.querySelector('#g-gem').offsetTop - 4;
            gms.sec = a === 'tab:' ? '' : 'gem';
            gmsPaint();
        }
        return;
    }
    if (a.startsWith('tab:')) {
        gms.tab = a.slice(4);
        gms.say = '';
        gemSnd('tap');
        if (gms.tab === 'log') {
            gms.log = null;
            if (acc.aid)
                gemLogLoad(acc.aid).then(
                    (v) => {
                        gms.log = v;
                        if (gms.tab === 'log') gemSheet();
                    },
                    () => {
                        gms.log = [];
                        if (gms.tab === 'log') gemSheet();
                    }
                );
        }
        if (gms.tab === 'ord' && acc.aid)
            gemLoad().then(() => {
                if (gms.tab === 'ord') gemSheet();
            });
        if (gms.tab === 'adm') {
            gem.adm.at = 0;
            gem.adm.codes = null;
            gmsCodes();
            dmHubReq('GET', 'boxOdds').then(
                (v) => {
                    gem.adm.odds = v || {};
                    if (gms.tab === 'adm' && !gemTyping()) gemSheet();
                },
                () => {}
            );
        }
        if (gms.tab === 'inv' && acc.aid) {
            boxAsk();
            gemLoad().then(() => {
                if (gms.tab === 'inv' && !gms.busy) gemSheet();
            });
        }
        gmsPaint();
        gemSheet();
        return;
    }
    const run = (p, ok) => {
        gms.busy = true;
        gms.say = '通信中…';
        gmsSay();
        return p.then(
            (r) => {
                gms.busy = false;
                gms.say = '';
                return ok(r);
            },
            (e) => {
                gms.busy = false;
                const t = String((e && e.message) || '');
                gms.say = t.startsWith('say:')
                    ? t.slice(4)
                    : dmDenied(e)
                      ? 'サーバーに断られました。少し待ってから、もう一度押してください'
                      : '通信できませんでした。もう一度押してください';
                gemSnd('no');
                gmsSay();
                gmsPaint();
            }
        );
    };
    if (a === 'in') {
        gmsClose();
        accOpen('login');
        return;
    }
    if (!acc.aid && !adminReal()) {
        gmsAct('in');
        return;
    }
    const F = (n) => {
            const i = gms.el.querySelector('.g-in [name="' + n + '"]');
            return i ? i.value : '';
        },
        A = gem.adm;
    if (a === 'buy') {
        if (!acc.aid) {
            gmsAct('in');
            return;
        }
        gms.pick = +b.getAttribute('data-i');
        gms.cnt = 1;
        gms.d.txt = '';
        gms.say = '';
        gms.tab = 'buy';
        gemSnd('tap');
        gemSheet();
    } else if (a === '+1' || a === '-1') {
        gms.cnt = Math.max(1, Math.min(GEM_ORD_MAX, gms.cnt + +a));
        gemSnd('tap');
        gemSheet();
    } else if (a === 'go' && gms.pick > 5)
        run(boxBuy(BOX_KIND[gms.pick - 6], gms.cnt), () => {
            gemSnd('claim');
            gms.tab = 'inv';
            gmsPaint();
            gemSheet();
            gms.el.querySelector('.g-in').scrollTop = 0;
        });
    else if (a === 'open') {
        const k = b.getAttribute('data-x'),
            c = +b.getAttribute('data-c') || 1;
        run(
            boxOpen(k, c, (t) => {
                gms.say = t;
                gmsSay();
            }),
            (L) => bxShow(k, L)
        );
    } else if (a === 'odds') {
        const v = {};
        let t = 0;
        for (const r in BOX_RAR) t += v[r] = Math.max(0, +F('od' + r) || 0);
        if (!(t > 0)) {
            gms.say = '4つの数を入れてください';
            gmsSay();
            return;
        }
        run(dmHubReq('PUT', 'boxOdds', v), () => {
            A.odds = v;
            gms.say = '保存しました。次に用意する中身から変わります';
            gemSheet();
        });
    } else if (a === 'go')
        run(gemOrdSend(GEM_PACKS[gms.pick], gms.cnt, F('txt')), () => {
            gemSnd('claim');
            gms.tab = 'ord';
            gmsPaint();
            gemSheet();
            gms.el.querySelector('.g-in').scrollTop = 0;
        });
    else if (a === 'can') {
        const k = b.getAttribute('data-x');
        if (gms.arm !== k) {
            gms.arm = k;
            gemSheet();
            return;
        }
        gms.arm = '';
        run(gemOrdCancel(k), () => gemSheet());
    } else if (a === 'get') {
        const k = b.getAttribute('data-x'),
            o = gem.ord && gem.ord[k];
        if (!o || !gemOrdNow(o).got) return;
        run(gemOrdGet(k), () => {
            gem.gotN = Math.max(0, (gem.gotN | 0) - 1);
            gmsCel(
                Math.max(
                    0,
                    GEM_PACKS.findIndex((P) => P.k === o.k)
                ),
                o.g | 0
            );
            gemSheet();
        });
    } else if (a === 'all') {
        const L = Object.entries(A.apps || {});
        if (!L.length) return;
        if (A.arm !== '*') {
            A.arm = '*';
            gemSheet();
            return;
        }
        A.arm = '';
        run(
            gemAdmAns(
                L.map(([k, x]) => [k, Math.round(+F('g:' + k)) || gemOrdSum(x), F('r:' + k)]),
                true
            ),
            (n) => {
                gemSnd('claim');
                gms.say = n + '件を承認しました';
                gemSheet();
                gmsPaint();
            }
        );
    } else if (a === 'code')
        run(gemRedeem(F('code')), (n) => {
            gms.d.code = '';
            gmsCel(n >= 5000 ? 5 : n >= 1000 ? 3 : n >= 300 ? 2 : n >= 100 ? 1 : 0, n);
        });
    else if (a === 'ok' || a === 'ng') {
        const k = b.getAttribute('data-x'),
            g = Math.round(+F('g:' + k)) || 0;
        if (a === 'ok' && !(g > 0)) {
            gms.say = 'ジェムの数を入れてください';
            gmsSay();
            return;
        }
        run(gemAdmAns([[k, g, F('r:' + k)]], a === 'ok'), () => {
            gemSnd('tap');
            gemSync();
            gemSheet();
        });
    } else if (a === 'mk')
        run(gemAdmCode(F('cc'), +F('cn'), +F('cm'), +F('cd')), (c) => {
            for (const k of ['cc']) gms.d[k] = '';
            adminLogPush('プロモコード ' + c + ' を作成');
            gms.say = 'コード ' + c + ' を作りました';
            gmsCodes();
            gemSheet();
        });
    else if (a === 'rm') {
        const c = b.getAttribute('data-x');
        if (A.arm !== c) {
            A.arm = c;
            gemSheet();
            return;
        }
        A.arm = '';
        run(dmHubReq('DELETE', 'gemP/' + c), () => {
            gmsCodes();
            gemSheet();
        });
    } else if (a === 'who') gmsWho(F('un'), run);
    else if (a === 'give' || a === 'take') {
        const n = Math.round(Math.abs(+F('un2')));
        if (!A.who || !n) {
            gms.say = 'ジェムの数を入れてください';
            gmsSay();
            return;
        }
        const g = a === 'give' ? n : -Math.min(n, gemSum(A.who.r)),
            w = A.who;
        run(gemGive(w.k, g, dmClean(F('un3')) || '管理者から'), () => {
            adminLogPush('ジェム ' + w.n + ': ' + (g > 0 ? '+' : '') + g);
            gms.d.un2 = '';
            gmsWho(w.n, run);
            if (w.k === acc.aid) gemLoad();
        });
    }
}

function gmsWho(v, run) {
    const k = nameKeyOf(String(v || '').trim());
    if (!k) return;
    run(
        Promise.all([
            accFetch('GET', accPath('accNames', k, 'n')),
            dmHubReq('GET', accPath('gem', k)),
            gemLogLoad(k, dmHubReq),
        ]).then(([n, r, l]) => {
            if (!n) throw new Error('say:その名前のアカウントはありません');
            gem.adm.who = { k, n, r: r || {}, l };
        }),
        () => gemSheet()
    );
}

function gmsCodes() {
    dmHubReq('GET', 'gemP').then(
        (v) => {
            gem.adm.codes = v || {};
            if (gms.tab === 'adm' && !gemTyping()) gemSheet();
        },
        () => {
            gem.adm.codes = {};
        }
    );
}

function gmsSay() {
    const m = gms.el && gms.el.querySelector('.g-say');
    if (m) m.textContent = gms.say;
}

function gmsToast(t) {
    const p = gms.el.querySelector('.g-plus');
    p.textContent = t;
    p.className = 'g-plus msg';
    clearTimeout(gms.tt);
    gms.tt = setTimeout(() => {
        if (p.className === 'g-plus msg') p.className = 'g-plus';
    }, 2600);
}

function gmsSheetOff() {
    if (gms.el) gms.el.querySelector('.g-sheet').classList.remove('show');
}

function gemSheet() {
    const sh = gms.el.querySelector('.g-sheet'),
        k = gms.tab;
    sh.classList.toggle('show', !!k);
    sh.classList.toggle('mod', k === 'buy');
    if (!k) {
        if (document.activeElement) document.activeElement.blur();
        return;
    }
    const E = adminEsc,
        D = gms.d,
        top = sh.firstChild.scrollTop,
        btn = (a, t, c, x) =>
            '<button type="button" data-g="' +
            a +
            '"' +
            (x ? ' data-x="' + E(x) + '"' : '') +
            ' class="' +
            (c || '') +
            '">' +
            t +
            '</button>',
        inp = (n, ph, ex, v) =>
            '<input name="' +
            n +
            '" placeholder="' +
            ph +
            '" autocomplete="off" value="' +
            E(D[n] !== undefined ? D[n] : v || '') +
            '" ' +
            (ex || '') +
            '>',
        dt = (t) => {
            const d = new Date(t);
            return (
                d.getMonth() +
                1 +
                '/' +
                d.getDate() +
                ' ' +
                d.getHours() +
                ':' +
                String(d.getMinutes()).padStart(2, '0')
            );
        };
    const log = (L) =>
        L && L.length
            ? '<ul class="g-log">' +
              L.map(
                  (x) =>
                      '<li><time>' +
                      dt(x.ts) +
                      '</time><span>' +
                      E(x.t) +
                      '</span><b class="' +
                      (x.g < 0 ? 'mi' : '') +
                      '">' +
                      (x.g > 0 ? '+' : '') +
                      gemFmt(x.g) +
                      '</b></li>'
              ).join('') +
              '</ul>'
            : '<p>' + (L ? 'まだありません' : '読み込み中…') + '</p>';
    let h =
        '<div class="g-h"><h3>' +
        {
            buy: gms.pick > 5 ? '購入' : '注文の内容',
            inv: '持ち物',
            ord: '注文',
            code: 'プロモコード',
            log: '履歴',
            adm: '管理',
        }[k] +
        '</h3>' +
        (k === 'buy' ? btn('tab:', '×', 'g-x') : '') +
        '</div>';
    if (k !== 'adm' && !acc.aid)
        h +=
            '<p>ジェムはアカウントに貯まります。ログインするか、新しく登録してください。</p>' +
            btn('in', 'ログイン・登録', 'main');
    else if (k === 'code')
        h +=
            '<p>もらったコードを入れると、ジェムが手に入ります。1つのコードは、1つのアカウントで1回だけ使えます。</p><div class="g-row">' +
            inp(
                'code',
                'コードを入力',
                'maxlength="30" autocapitalize="characters" spellcheck="false" data-enter="code"'
            ) +
            btn('code', '使う', 'main') +
            '</div>';
    else if (k === 'buy' && gms.pick > 5) {
        const K = BOX_KIND[gms.pick - 6],
            c = gms.cnt,
            n = K.g * c,
            I = '<img alt="" src="' + GEM_ICON + '">',
            lack = gemBal() < n;
        h +=
            '<div class="g-ask"><img alt="" src="' +
            gemPhoto(gms.pick) +
            '"><div><b>' +
            K.n +
            '</b><small>' +
            K.d +
            '</small><div class="g-cnt">' +
            btn('-1', '−', c <= 1 ? 'off' : '') +
            '<b>' +
            c +
            '</b>' +
            btn('+1', '+', c >= GEM_ORD_MAX ? 'off' : '') +
            '</div></div></div><div class="g-tot"><span>' +
            (lack ? 'ジェムが足りません(残り' + gemFmt(gemBal()) + ')' : '買った物は「持ち物」に入ります') +
            '</span><strong>' +
            I +
            gemFmt(n) +
            '</strong></div>' +
            (lack ? btn('tab:gem', 'ジェムを注文する', 'g-buy') : btn('go', '買う', 'g-buy'));
    } else if (k === 'inv') {
        const own = boxOwn(),
            by = { s: [], w: [], e: [], h: [] };
        for (const id of own) {
            const it = boxItem(id);
            if (it) by[it.k].push(it);
        }
        const od = 'mlrc';
        h += gem.invOff
            ? '<p>準備中です。</p>'
            : !gem.inv
              ? '<p>読み込み中…</p>'
              : '<div class="b-box">' +
                BOX_KIND.map((K, i) => {
                    const n = boxHave(K.k);
                    return (
                        '<div class="b-k' +
                        (n ? '' : ' no') +
                        '"><img alt="" src="' +
                        gemPhoto(i + 6) +
                        '"><b>' +
                        K.n +
                        '<i>×' +
                        n +
                        '</i></b>' +
                        (n
                            ? '<button type="button" class="g-buy" data-g="open" data-x="' +
                              K.k +
                              '" data-c="1">開ける</button>' +
                              (n > 1
                                  ? '<button type="button" data-g="open" data-x="' +
                                    K.k +
                                    '" data-c="' +
                                    Math.min(10, n) +
                                    '">' +
                                    Math.min(10, n) +
                                    '個まとめて</button>'
                                  : '')
                            : '<button type="button" data-g="buy" data-i="' + (i + 6) + '">買う</button>') +
                        '</div>'
                    );
                }).join('') +
                '</div><div class="g-say top">' +
                E(gms.say) +
                '</div>' +
                BOX_KIND.map(
                    (K) =>
                        '<h4>' +
                        BOX_TYPE[K.k] +
                        ' <small class="in">' +
                        by[K.k].length +
                        ' / ' +
                        boxSize(K.k) +
                        '</small></h4>' +
                        (by[K.k].length
                            ? '<div class="b-grid">' +
                              by[K.k]
                                  .sort((a, b) => od.indexOf(a.rar) - od.indexOf(b.rar) || (a.id < b.id ? -1 : 1))
                                  .map((it) => boxCardHtml(it.id))
                                  .join('') +
                              '</div>'
                            : '<p>まだありません。</p>')
                ).join('');
    } else if (k === 'buy') {
        const P = GEM_PACKS[gms.pick],
            c = gms.cnt;
        h +=
            '<div class="g-ask"><img alt="" src="' +
            gemPhoto(gms.pick) +
            '"><div><b>' +
            P.n +
            '</b><small>1個 ' +
            gemFmt(P.g) +
            'ジェム</small><div class="g-cnt">' +
            btn('-1', '−', c <= 1 ? 'off' : '') +
            '<b>' +
            c +
            '</b>' +
            btn('+1', '+', c >= GEM_ORD_MAX ? 'off' : '') +
            '</div></div></div><div class="g-tot"><span>届くジェム</span><strong><img alt="" src="' +
            GEM_ICON +
            '">' +
            gemFmt(P.g * c) +
            '</strong></div><input name="txt" maxlength="200" autocomplete="off" placeholder="管理者へのひとこと(なくてもよい)" value="' +
            E(D.txt || '') +
            '">' +
            btn('go', '注文を確定する', 'g-buy');
    } else if (k === 'ord') {
        const L = gemOrdList();
        h += !gem.ord
            ? '<p>読み込み中…</p>'
            : !L.length
              ? '<p>まだ注文はありません。「ジェム」から注文すると、ここで配送の様子が見られます。</p>'
              : L.map(([id, o]) => {
                    const P = GEM_PACKS.find((q) => q.k === o.k) || GEM_PACKS[0],
                        N = gemOrdNow(o);
                    return (
                        '<div class="g-ord' +
                        (N.k < 0 ? ' no' : o.d ? ' end' : '') +
                        '" data-k="' +
                        E(id) +
                        '" data-n="' +
                        gmsOrdSig(o) +
                        '"><div class="o-h"><span>注文日 ' +
                        dt(o.ts) +
                        '</span><span>注文番号 ' +
                        gemOrdNo(o) +
                        '</span></div><div class="o-m"><img alt="" src="' +
                        gemPhoto(GEM_PACKS.indexOf(P)) +
                        '"><div><b class="o-t">' +
                        N.h +
                        '</b><small class="o-s">' +
                        N.s +
                        '</small><p>' +
                        P.n +
                        (o.c > 1 ? ' × ' + o.c : '') +
                        ' / ' +
                        gemFmt(o.st === 'ok' ? o.g | 0 : gemOrdSum(o)) +
                        'ジェム</p>' +
                        (o.r ? '<p class="re">管理者から: ' + E(o.r) + '</p>' : '') +
                        '</div>' +
                        (N.got
                            ? btn('get', '受け取る', 'g-buy', id)
                            : o.st === 'new'
                              ? btn('can', gms.arm === id ? '本当に取り消す' : '注文を取り消す', 'o-c', id)
                              : '') +
                        '</div>' +
                        (N.k < 0
                            ? ''
                            : '<div class="o-b"><i style="width:' +
                              (N.f * 100).toFixed(1) +
                              '%"></i>' +
                              GEM_STEP.map(
                                  (t, i) =>
                                      '<u class="' +
                                      (i < N.k || N.k === 4 ? 'on' : i === N.k ? 'on now' : '') +
                                      '" style="left:' +
                                      i * 25 +
                                      '%"><s></s>' +
                                      t +
                                      '</u>'
                              ).join('') +
                              '</div>') +
                        '</div>'
                    );
                }).join('');
    } else if (k === 'log')
        h +=
            '<p>対人戦の勝ちは30、負けは15、その日の最初の1勝は+50です。1日の上限は300で、同じ相手とくり返すと減ります。ボット戦と途中抜けでは増えません。</p>' +
            (gem.rec && gem.rec.o ? '<p>これまでに使ったジェム: ' + gemFmt(gem.rec.o) + '</p>' : '') +
            log(gms.log);
    else if (k === 'adm' && adminReal()) {
        const A = gem.adm,
            L = Object.entries(A.apps || {}).sort((a, b) => a[1].ts - b[1].ts);
        h +=
            '<div class="g-h"><h4>注文(' +
            L.length +
            '件)</h4>' +
            (L.length > 1
                ? btn('all', A.arm === '*' ? '本当に' + L.length + '件を承認' : 'まとめて承認', 'main')
                : '') +
            '</div>' +
            (A.apps ? (L.length ? '' : '<p>確認待ちの注文はありません。</p>') : '<p>読み込み中…</p>') +
            L.map(([id, x]) => {
                const i = GEM_PACKS.findIndex((P) => P.k === x.k);
                return (
                    '<div class="g-box"><div class="g-ask s"><img alt="" src="' +
                    gemPhoto(Math.max(0, i)) +
                    '"><div><b>' +
                    E(x.n) +
                    '</b><small>' +
                    E((GEM_PACKS[i] || {}).n || '') +
                    ' × ' +
                    (x.c | 0) +
                    ' / ' +
                    dt(x.ts) +
                    '</small>' +
                    (x.t ? '<p>' + E(x.t) + '</p>' : '') +
                    '</div></div><div class="g-row">' +
                    inp('g:' + E(id), 'ジェム', 'type="number" inputmode="numeric" class="sm"', String(gemOrdSum(x))) +
                    inp('r:' + E(id), '返事(なくてもよい)', 'maxlength="120"') +
                    '</div><div class="g-row">' +
                    btn('ok', '承認する', 'main', id) +
                    btn('ng', '見送る', 'red', id) +
                    '</div></div>'
                );
            }).join('');
        h +=
            '<h4>ボックスの中身の割合</h4><p>4つの数の比で決まります。一般の人には見えません。入れるまで、ボックスは開けられません。</p><div class="g-row">' +
            Object.keys(BOX_RAR)
                .map(
                    (r) =>
                        '<label class="g-od">' +
                        BOX_RAR[r].n +
                        inp(
                            'od' + r,
                            '',
                            'type="number" inputmode="decimal" step="any"',
                            A.odds && A.odds[r] !== undefined ? String(A.odds[r]) : ''
                        ) +
                        '</label>'
                )
                .join('') +
            '</div><div class="g-row">' +
            btn('odds', '割合を保存', 'main') +
            '</div>';
        h +=
            '<h4>渡す・減らす</h4><div class="g-row">' +
            inp('un', 'ユーザーネーム', 'maxlength="16" data-enter="who"') +
            btn('who', '調べる') +
            '</div>';
        if (A.who) {
            const r = A.who.r,
                p = Object.entries(r.p || {})
                    .map(([q, v]) => {
                        const P = GEM_PACKS.find((z) => z.k === q);
                        return P ? (v.n | 0) * P.g : 0;
                    })
                    .reduce((a, b) => a + b, 0);
            h +=
                '<div class="g-box"><b>' +
                E(A.who.n) +
                ': ' +
                gemFmt(gemSum(r)) +
                ' ジェム</b><small>対人戦 ' +
                gemFmt(r.i | 0) +
                (p ? ' / 前の受け取り ' + gemFmt(p) : '') +
                ' / コード ' +
                gemFmt(r.q | 0) +
                ' / 管理者 ' +
                gemFmt(r.a | 0) +
                ' / 使った ' +
                gemFmt(r.o | 0) +
                '</small><div class="g-row">' +
                inp('un2', 'ジェム', 'type="number" inputmode="numeric" class="sm"') +
                inp('un3', '理由(履歴に残る)', 'maxlength="60"') +
                '</div><div class="g-row">' +
                btn('give', '渡す', 'main') +
                btn('take', '減らす', 'red') +
                '</div>' +
                log(A.who.l) +
                '</div>';
        }
        const C = Object.entries(A.codes || {}).sort((a, b) => b[1].ts - a[1].ts);
        h +=
            '<h4>プロモコード</h4><div class="g-row">' +
            inp('cc', 'コード(空なら自動)', 'maxlength="24"') +
            inp('cn', 'ジェム', 'type="number" inputmode="numeric" class="sm"') +
            '</div><div class="g-row">' +
            inp('cm', '人数', 'type="number" inputmode="numeric" class="sm"') +
            inp('cd', '日数', 'type="number" inputmode="numeric" class="sm"', '7') +
            btn('mk', '作る', 'main') +
            '</div><p>短い言葉や、ゲームの名前そのままのコードは、当てられやすいです。</p>' +
            C.map(
                ([c, x]) =>
                    '<div class="g-row g-code"><span><b>' +
                    E(c) +
                    '</b><small>' +
                    gemFmt(x.n) +
                    'ジェム / ' +
                    (x.c | 0) +
                    '/' +
                    x.max +
                    '人 / ' +
                    (x.exp < fsvNow() ? '期限切れ' : dt(x.exp) + 'まで') +
                    '</small></span>' +
                    btn('rm', A.arm === c ? '本当に消す' : '消す', 'red', c) +
                    '</div>'
            ).join('');
    }
    if (k !== 'inv') h += '<div class="g-say">' + E(gms.say) + '</div>';
    sh.firstChild.innerHTML = h;
    sh.firstChild.scrollTop = top;
}

// 注文のページの棒と文だけを動かす。段が替わった時だけ、ページを書き直す
function gmsOrdSig(o) {
    const N = gemOrdNow(o);
    return o.ts + '/' + N.k + '/' + (N.got || 0);
}

function gmsOrdTick() {
    if (gms.cel || gms.busy) return;
    const L = gms.el.querySelectorAll('.g-ord'),
        O = gem.ord || {};
    let re = L.length !== Object.keys(O).length;
    L.forEach((c) => {
        const o = O[c.dataset.k];
        if (!o || gmsOrdSig(o) !== c.dataset.n) {
            re = true;
            return;
        }
        const N = gemOrdNow(o),
            s = c.querySelector('.o-s'),
            b = c.querySelector('.o-b i');
        if (s.textContent !== N.s) s.textContent = N.s;
        if (b) b.style.width = (N.f * 100).toFixed(1) + '%';
    });
    if (re) gemSheet();
}

// 商品の写真(注文のページ用)。1回だけ撮る
var _gemPic = [];
function gemPhoto(i) {
    if (_gemPic[i]) return _gemPic[i];
    const W = 192;
    try {
        const S = gmsScene(),
            q = S.it[i],
            rt = new THREE.WebGLRenderTarget(W, W),
            px = new Uint8Array(W * W * 4),
            c = new THREE.PerspectiveCamera(26, 1, 0.1, 60),
            old = renderer.getRenderTarget(),
            cc = renderer.getClearColor(new THREE.Color()),
            ca = renderer.getClearAlpha();
        rt.texture.encoding = renderer.outputEncoding;
        c.position.set(0, 1.5, 5.7);
        c.lookAt(0, 0.92, 0);
        q.scale.setScalar(q.userData.vs);
        q.rotation.set(0, -0.22, 0);
        q.position.y = q.userData.y || 0;
        q.userData.op(0);
        q.visible = true;
        renderer.setRenderTarget(rt);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.render(S.s, c);
        q.visible = false;
        renderer.readRenderTargetPixels(rt, 0, 0, W, W, px);
        renderer.setRenderTarget(old);
        renderer.setClearColor(cc, ca);
        rt.dispose();
        const e = document.createElement('canvas');
        e.width = e.height = W;
        const k = e.getContext('2d'),
            im = k.createImageData(W, W);
        for (let y = 0; y < W; y++) im.data.set(px.subarray((W - 1 - y) * W * 4, (W - y) * W * 4), y * W * 4);
        k.putImageData(im, 0, 0);
        return (_gemPic[i] = e.toDataURL());
    } catch (e) {
        return GEM_ICON;
    }
}

// 受け取った時の演出: 商品が真ん中へ → ゆれる → 開いて飛び散る → 残高へ吸いこまれる
function gmsCel(i, n) {
    gms.cel = { i, n, t: 0, from: gms.num, to: gemBal(), f: [], got: 0 };
    const c = gms.cel,
        p = gms.el.querySelector('.g-plus');
    clearTimeout(gms.tt);
    p.className = 'g-plus';
    p.innerHTML = '<img alt="" src="' + GEM_ICON + '">+' + gemFmt(n);
    gms.el.classList.add('cel');
    for (let k = 0; k < 44; k++) {
        const a = Math.random() * 6.283,
            r = 0.5 + Math.random() * 1.5;
        c.f.push({
            x: 0,
            y: 0,
            z: 0,
            vx: Math.cos(a) * r,
            vy: 2.2 + Math.random() * 2.6,
            vz: Math.sin(a) * r * 0.6,
            s: 0.1 + Math.random() * 0.11,
            a: a,
            b: Math.random() * 6,
            w: 3 + Math.random() * 6,
            go: 2.05 + k * 0.016 + Math.random() * 0.12,
            d: 0,
        });
    }
    gemSnd('claim');
}
const _gmM = new THREE.Object3D(),
    _gmV = new THREE.Vector3();
function gmsFrame(dt) {
    if (gameMode !== 'lobby' || duel.active) {
        gmsClose();
        return false;
    }
    const S = gms.sc,
        W = window.innerWidth,
        H = window.innerHeight,
        c = S.cam,
        C = gms.cel,
        ac = renderer.autoClear;
    dt = Math.min(dt, 0.05);
    gms.t += dt;
    if ((gms.ht = (gms.ht || 0) + dt) > 0.25) {
        gms.ht = 0;
        gmsHide();
    }
    const T = gms.t,
        o = Math.min(1, T / 0.4),
        ez = 1 - Math.pow(1 - o, 3);
    S.bg.u.t.value = T;
    S.bg.u.a.value = W / H;
    S.bg.u.k.value = C ? Math.min(1, C.t * 2) : 0;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W, H);
    renderer.render(S.bg.s, c);
    renderer.autoClear = false;
    const put = (m, t, i, x) => {
        const on = gms.hov === i,
            u = m.userData;
        m.rotation.y = -0.22 + Math.sin(t * 0.8 + i * 1.3) * (on ? 0.5 : 0.24);
        m.scale.setScalar(u.vs * (x || 1) * (on && !C ? 1.05 : 1));
        m.position.y = u.y || 0;
        if (u.spin) {
            u.spin.rotation.y += dt * (on ? 2.4 : 0.9);
        }
    };
    try {
        if (!C) {
            const L = gms.el.querySelectorAll('.g-win'),
                F = gms.el.getBoundingClientRect(),
                B = gms.el.querySelector('.g-scr').getBoundingClientRect();
            S.fly.visible = false;
            c.position.set(0, 1.5, 5.7);
            c.lookAt(0, 0.92, 0);
            L.forEach((w) => {
                const i = +w.parentNode.dataset.i,
                    r = w.getBoundingClientRect(),
                    h = r.height,
                    y = H - (r.bottom - F.top),
                    q = S.it[i];
                if (r.width < 4 || h < 4) return;
                const y0 = Math.max(y, H - (B.bottom - F.top)),
                    y1 = Math.min(y + h, H - (B.top - F.top));
                if (y1 - y0 < 1) return;
                c.aspect = r.width / h;
                c.fov = c.aspect < 1 ? 2 * Math.atan(Math.tan(0.2269) / c.aspect) * 57.3 : 26;
                c.updateProjectionMatrix();
                renderer.setViewport(r.left, y, r.width, h);
                renderer.setScissor(r.left, y0, r.width, y1 - y0);
                renderer.setScissorTest(true);
                S.gw.u.c.value.setHex(GMS_COL[i]);
                S.gw.u.v.value = (gms.hov === i ? 1.3 : 0.95) * ez;
                renderer.render(S.gw.s, c);
                renderer.clearDepth();
                const k = Math.min(1, Math.max(0, (T - (i % 6) * 0.05) / 0.45)),
                    p = 1 - Math.pow(1 - k, 3);
                put(q, T, i, 0.55 + 0.45 * p);
                q.userData.op(0);
                q.visible = true;
                renderer.render(S.s, c);
                q.visible = false;
            });
        } else {
            C.t += dt * (C.skip ? 4 : 1);
            const t = C.t,
                q = S.it[C.i],
                k = Math.min(1, t / 0.5),
                e = 1 - Math.pow(1 - k, 3),
                op = Math.min(1, Math.max(0, (t - 1.05) / 0.4)),
                po = 1 - Math.pow(1 - op, 3);
            c.aspect = W / H;
            c.fov = c.aspect < 1 ? 48 : 34;
            c.position.set(0, 1.5, 6.6);
            c.lookAt(0, 1.1, 0);
            c.updateProjectionMatrix();
            c.updateMatrixWorld();
            renderer.setScissorTest(false);
            renderer.setViewport(0, 0, W, H);
            S.gw.u.c.value.setHex(GMS_COL[C.i]);
            S.gw.u.v.value = e * (1 + po * 1.6 * Math.max(0, 1 - (t - 1.05) * 0.5));
            renderer.render(S.gw.s, c);
            renderer.clearDepth();
            put(q, t, C.i, 0.5 + 0.5 * e);
            q.rotation.y *= 1 - po;
            q.rotation.z = t > 0.5 && t < 1.05 ? Math.sin(t * 55) * 0.05 * (t - 0.45) * 2 : 0;
            q.scale.multiplyScalar(1 + 0.14 * Math.sin(Math.min(1, op) * Math.PI));
            q.userData.op(po);
            q.visible = true;
            if (t > 1.05 && !C.o) {
                C.o = 1;
                gemSnd('open');
                gms.el.querySelector('.g-plus').classList.add('on');
            }
            if (C.o) {
                const b = gms.el.querySelector('.g-bal img').getBoundingClientRect();
                _gmV.set(((b.left + b.width / 2) / W) * 2 - 1, 1 - ((b.top + b.height / 2) / H) * 2, 0.5)
                    .unproject(c)
                    .sub(c.position)
                    .normalize()
                    .multiplyScalar(5.4)
                    .add(c.position);
                let n = 0;
                C.f.forEach((f, j) => {
                    const u = t - 1.05;
                    if (t < f.go) {
                        f.x = f.vx * u;
                        f.y = 0.95 + f.vy * u - 3.1 * u * u;
                        f.z = 0.5 + f.vz * u;
                        if (f.y < 0.1) f.y = 0.1;
                        _gmM.position.set(f.x, f.y, f.z);
                        _gmM.scale.setScalar(f.s * Math.min(1, u * 8));
                    } else {
                        const g = Math.min(1, (t - f.go) / 0.42),
                            h = g * g;
                        _gmM.position.set(
                            f.x + (_gmV.x - f.x) * h,
                            f.y + (_gmV.y - f.y) * h + Math.sin(g * 3.14) * 0.25,
                            f.z + (_gmV.z - f.z) * h
                        );
                        _gmM.scale.setScalar(f.s * (1 - h * 0.75) * (g < 1 ? 1 : 0.0001));
                        if (g >= 1) {
                            n++;
                            if (!f.d) {
                                f.d = 1;
                                if (j % 4 === 0) gemSnd('get');
                            }
                        }
                    }
                    _gmM.rotation.set(f.b + t * f.w * 0.4, f.a + t * f.w, 0.3);
                    _gmM.updateMatrix();
                    S.fly.setMatrixAt(j, _gmM.matrix);
                });
                S.fly.instanceMatrix.needsUpdate = true;
                S.fly.visible = true;
                if (n !== C.got) {
                    C.got = n;
                    gms.num = C.to === Infinity ? Infinity : Math.round(C.from + ((C.to - C.from) * n) / C.f.length);
                    gms.el.querySelector('.g-bal b').textContent = gemFmt(gms.num);
                    gms.el.querySelector('.g-bal').classList.toggle('hit', n % 2 === 1);
                }
            }
            renderer.render(S.s, c);
            q.visible = S.fly.visible = false;
            q.rotation.z = 0;
            if (t > 3.75) {
                q.userData.op(0);
                gms.cel = null;
                gms.t = 0.2;
                gms.el.classList.remove('cel');
                gms.el.querySelector('.g-plus').className = 'g-plus';
                gms.el.querySelector('.g-bal').classList.remove('hit');
                gemSync();
            }
        }
    } finally {
        renderer.setScissorTest(false);
        renderer.setViewport(0, 0, W, H);
        renderer.autoClear = ac;
    }
    return true;
}
document.getElementById('gem-btn').addEventListener('click', () => gmsOpen());
