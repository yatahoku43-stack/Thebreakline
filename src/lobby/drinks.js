const LOBBY_KIND_NAME = { can: '缶', pet: 'ペットボトル', glass: 'ビン' };
const LOBBY_KIND_BIN = { can: 'can', pet: 'plastic', glass: 'bottle' };
const LOBBY_BIN_NAME = { can: 'カン', plastic: 'プラスチック', bottle: 'ビン', paper: '紙' };
const LOBBY_VEND_RANGE = 1.3,
    LOBBY_BIN_RANGE = 1.25;
const LOBBY_SIP_SEC = 1.3,
    LOBBY_TOSS_SEC = 0.42;
const lobbyDrink = {
    item: null,
    mesh: null,
    left: 0,
    empty: false,
    sipT: -1,
    gulped: false,
    tossP: -1,
    tossFrom: null,
    tossTo: null,
    tossBin: null,
    modeE: '',
    modeG: '',
    promptE: null,
    promptG: null,
    toast: null,
    toastT: 0,
    ui: null,
};

function lobbyDrinkSfx(kind) {
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime;
        const tone = (type, f0, f1, t0, dur, vol) => {
            const o = ctx.createOscillator(),
                g = ctx.createGain();
            o.type = type;
            o.frequency.setValueAtTime(f0, now + t0);
            o.frequency.exponentialRampToValueAtTime(f1, now + t0 + dur);
            g.gain.setValueAtTime(0.0001, now + t0);
            g.gain.exponentialRampToValueAtTime(vol, now + t0 + 0.012);
            g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
            o.connect(g);
            g.connect(gunAudio.destination);
            o.start(now + t0);
            o.stop(now + t0 + dur + 0.02);
        };
        if (kind === 'buy') {
            tone('square', 700, 900, 0, 0.06, 0.07);
            tone('triangle', 150, 55, 0.18, 0.22, 0.32);
            tone('square', 900, 420, 0.42, 0.07, 0.08);
        } else if (kind === 'gulp') {
            tone('sine', 240, 110, 0, 0.13, 0.16);
            tone('sine', 220, 100, 0.2, 0.13, 0.14);
        } else if (kind === 'trash') {
            tone('square', 1300, 800, 0, 0.05, 0.07);
            tone('triangle', 520, 300, 0.03, 0.14, 0.12);
            tone('square', 980, 640, 0.17, 0.05, 0.05);
        } else if (kind === 'bottle') {
            tone('sine', 2200, 1900, 0, 0.16, 0.08);
            tone('sine', 3300, 3000, 0.01, 0.12, 0.05);
            tone('triangle', 420, 260, 0.02, 0.12, 0.09);
        }
    } catch (e) {}
}

function lobbyDrinkBuildMesh(it) {
    const g = new THREE.Group();
    const mt = (c, r, m, extra) =>
        new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, extra || {}));
    const cyl = (rt, rb, h, mat, y) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 18), mat);
        m.position.y = y;
        g.add(m);
        return m;
    };
    const silver = mt(0xc8ccd2, 0.3, 0.9);
    let H;
    if (it.kind === 'can') {
        H = 0.15;
        const r = 0.033;
        cyl(r, r, H, mt(it.body, 0.35, 0.45), 0);
        cyl(r + 0.0008, r + 0.0008, H * 0.42, mt(it.band, 0.5, 0.2), 0);
        cyl(r * 0.88, r * 0.88, 0.007, silver, H / 2 + 0.0035);
        cyl(r * 0.92, r * 0.92, 0.005, silver, -H / 2 - 0.0025);
        cyl(0.011, 0.011, 0.002, mt(0x8a8f96, 0.4, 0.8), H / 2 + 0.008);
    } else if (it.kind === 'pet') {
        H = it.big ? 0.225 : 0.19;
        const r = it.big ? 0.036 : 0.029;
        cyl(r, r, H * 0.78, mt(it.body, 0.15, 0.05, { transparent: true, opacity: 0.8 }), -H * 0.11);
        cyl(r * 0.55, r, H * 0.16, mt(it.body, 0.15, 0.05, { transparent: true, opacity: 0.8 }), H * 0.36);
        cyl(r * 1.01, r * 1.01, H * 0.34, mt(it.band, 0.5, 0.05), -H * 0.14);
        cyl(r * 0.36, r * 0.36, H * 0.07, mt(it.cap, 0.4, 0.1), H * 0.47);
    } else {
        H = 0.2;
        const r = 0.03;
        cyl(r, r, 0.12, mt(it.body, 0.1, 0.1, { transparent: true, opacity: 0.78 }), -0.05);
        cyl(0.012, r, 0.03, mt(it.body, 0.1, 0.1, { transparent: true, opacity: 0.78 }), 0.025);
        cyl(0.012, 0.012, 0.055, mt(it.body, 0.1, 0.1, { transparent: true, opacity: 0.78 }), 0.0675);
        cyl(0.015, 0.015, 0.012, mt(it.cap, 0.35, 0.8), 0.098);
        cyl(r * 1.01, r * 1.01, 0.05, mt(it.band, 0.5, 0.05), -0.055);
    }
    g.userData.h = H;
    g.scale.setScalar(1.25);
    g.traverse((o) => {
        if (o.isMesh) {
            o.userData.noMerge = true;
            o.raycast = () => {};
            o.frustumCulled = false;
        }
    });
    return g;
}
function lobbyDrinkToast(msg) {
    const D = lobbyDrink;
    if (!D.toast) {
        lobbyDrinkEnsureUi();
        const t = document.createElement('div');
        t.id = 'drink-toast';
        document.body.appendChild(t);
        D.toast = t;
    }
    D.toast.textContent = msg;
    D.toast.style.opacity = '1';
    D.toastT = 2.6;
}

function lobbyDrinkEnsureUi() {
    const D = lobbyDrink;
    if (D.ui) return D.ui;
    const ov = document.createElement('div');
    ov.id = 'vend-overlay';
    const hex = (c) => '#' + ('000000' + c.toString(16)).slice(-6);
    ov.innerHTML =
        '<div id="vend-panel"><h3><span>AZAHi 自販機</span><button type="button" aria-label="閉じる">×</button></h3><p>好きな飲み物を選んでください(ゲーム内に通貨は無いので無料です)</p><div id="vend-grid"></div></div>';
    const grid = ov.querySelector('#vend-grid');
    for (const it of LOBBY_VEND_MENU) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'vend-item';
        b.innerHTML =
            '<i class="' +
            it.kind +
            '" style="background: linear-gradient(180deg,' +
            hex(it.body) +
            ' 0 30%,' +
            hex(it.band) +
            ' 30% 70%,' +
            hex(it.body) +
            ' 70%)"></i><span>' +
            it.name +
            '<small>' +
            LOBBY_KIND_NAME[it.kind] +
            (it.alc ? '・お酒' : '') +
            '</small></span>';
        b.addEventListener('click', (e) => {
            e.stopPropagation();
            lobbyVendBuy(it);
        });
        grid.appendChild(b);
    }
    ov.addEventListener('click', (e) => {
        if (e.target === ov) lobbyVendClose();
    });
    ov.querySelector('h3 button').addEventListener('click', lobbyVendClose);
    ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
        ov.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
    );
    document.body.appendChild(ov);
    window.addEventListener('keydown', (e) => {
        if (lobbyVendOpen && e.code === 'Escape') lobbyVendClose();
    });
    D.ui = { ov };
    return D.ui;
}
function lobbyVendOpenUi() {
    if (lobbyVendOpen || gameMode !== 'lobby') return;
    const ui = lobbyDrinkEnsureUi();
    lobbyVendOpen = true;
    blExitLock();
    for (const k in keys) keys[k] = false;
    state.moveForward = 0;
    state.moveRight = 0;
    cokuSkin(ui.ov);
    ui.ov.classList.add('show');
}
function lobbyVendClose() {
    if (!lobbyVendOpen) return;
    lobbyVendOpen = false;
    if (lobbyDrink.ui) lobbyDrink.ui.ov.classList.remove('show');
    for (const k in keys) keys[k] = false;
}
function lobbyVendBuy(it) {
    const D = lobbyDrink;
    if (D.item) return;
    lobbyVendClose();
    D.item = it;
    D.left = it.sips;
    D.empty = false;
    D.sipT = -1;
    D.tossP = -1;
    D.mesh = lobbyDrinkBuildMesh(it);
    lobbyGroup.add(D.mesh);
    lobbyDrinkSfx('buy');
    lobbyDrinkToast(it.name + ' を買いました');
}

function lobbyDrinkSip() {
    const D = lobbyDrink;
    if (!D.item || D.empty || D.sipT >= 0 || D.tossP >= 0) return false;
    D.sipT = 0;
    D.gulped = false;
    D.chug = false;
    D.chugT = 0;
    return true;
}
function lobbyDrinkNearestBin() {
    const p = player.position;
    let best = null,
        bd = Infinity;
    for (const b of lobbyBins) {
        const d = Math.abs((b.y || 0) - p.y) > 2 ? 99 : Math.hypot(b.x - p.x, b.z - p.z);
        if (d < LOBBY_BIN_RANGE && d < bd) {
            bd = d;
            best = b;
        }
    }
    return best;
}
function lobbyDrinkThrow(bin) {
    const D = lobbyDrink;
    if (!D.item || !D.empty || !D.mesh || D.tossP >= 0) return false;
    D.tossBin = bin;
    D.tossP = 0;
    D.tossFrom = D.mesh.position.clone();
    D.tossTo = new THREE.Vector3(bin.x, 0.95 + (bin.y || 0), bin.z);
    return true;
}

function lobbyDrinkEKey() {
    if (gameMode !== 'lobby' || lobbyVendOpen || isLoadoutScreenOpen() || (typeof finUi !== 'undefined' && finUi.open))
        return false;
    const D = lobbyDrink;
    if (D.modeE === 'vend') {
        lobbyVendOpenUi();
        return true;
    }
    if (D.modeE === 'trash') {
        const b = lobbyDrinkNearestBin();
        if (b) return lobbyDrinkThrow(b) || true;
    }
    return false;
}

function lobbyDrinkGKey() {
    if (gameMode !== 'lobby' || lbaArmed() || lobbyVendOpen || isLoadoutScreenOpen()) return false;
    const ok = lobbyDrinkSip();
    if (ok) lobbyGHold = true;
    return ok;
}
function lobbyDrinkSetPrompt(which, mode, html) {
    const D = lobbyDrink;
    const key = which === 'E' ? 'promptE' : 'promptG';
    if (which === 'E') D.modeE = mode;
    else D.modeG = mode;
    let el = D[key];
    if (!el) {
        if (!mode) return;
        lobbyDrinkEnsureUi();
        el = document.createElement('div');
        el.id = which === 'E' ? 'drink-prompt' : 'drink-prompt-g';
        const fire = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (which === 'E') lobbyDrinkEKey();
            else lobbyDrinkGKey();
        };
        if (which === 'E') {
            el.addEventListener('click', fire);
            el.addEventListener('touchend', fire, { passive: false });
            ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
                el.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
            );
        } else {
            // Gは押した瞬間に飲み始めて、押している間は一気飲み
            el.addEventListener('mousedown', fire);
            el.addEventListener('touchstart', fire, { passive: false });
            ['touchend', 'touchcancel'].forEach((t) =>
                el.addEventListener(
                    t,
                    (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        lobbyDrinkGUp();
                    },
                    { passive: false }
                )
            );
            el.addEventListener('pointerdown', (e) => e.stopPropagation(), { passive: true });
        }
        document.body.appendChild(el);
        D[key] = el;
    }
    if (!mode) {
        el.style.display = 'none';
        el._html = '';
        return;
    }
    if (el._html !== html) {
        el.innerHTML = html;
        el._html = html;
    }
    el.classList.toggle('info', mode === 'wrong' || mode === 'hint');
    el.style.display = 'block';
}

function updateLobbyDrink(delta) {
    const D = lobbyDrink;
    if (gameMode !== 'lobby' || pvp.isDown || isLoadoutScreenOpen()) {
        lobbyDrinkSetPrompt('E', '', '');
        lobbyDrinkSetPrompt('G', '', '');
        if (lobbyVendOpen) lobbyVendClose();
        return;
    }
    if (D.toast && D.toastT > 0) {
        D.toastT -= delta;
        if (D.toastT <= 0) D.toast.style.opacity = '0';
    }
    if (lobbyVendOpen) {
        state.moveForward = 0;
        state.moveRight = 0;
        lobbyDrinkSetPrompt('E', '', '');
        lobbyDrinkSetPrompt('G', '', '');
        return;
    }

    lobbyDrinkSipTick(delta);

    if (D.tossP >= 0) {
        D.tossP += delta / LOBBY_TOSS_SEC;
        if (D.tossP >= 1) {
            const k = D.item.kind;
            lobbyDrinkSfx(k === 'glass' ? 'bottle' : 'trash');
            if (D.mesh) lobbyGroup.remove(D.mesh);
            D.mesh = null;
            D.item = null;
            D.empty = false;
            D.tossP = -1;
            D.sipT = -1;
            lobbyDrinkToast('捨てました');
        }
        lobbyDrinkSetPrompt('E', '', '');
        lobbyDrinkSetPrompt('G', '', '');
        return;
    }
    const p = player.position;
    let modeE = '',
        htmlE = '',
        modeG = '',
        htmlG = '';
    if (D.item) {
        const rightBin = LOBBY_KIND_BIN[D.item.kind],
            rightName = LOBBY_BIN_NAME[rightBin],
            kn = LOBBY_KIND_NAME[D.item.kind];
        if (D.empty) {
            const b = lobbyDrinkNearestBin();
            if (b && b.kind === rightBin) {
                modeE = 'trash';
                htmlE = '<b>E</b> 捨てる<small>(' + rightName + ')</small>';
            } else if (b) {
                modeE = 'wrong';
                htmlE =
                    'ここは「' +
                    LOBBY_BIN_NAME[b.kind] +
                    '」のゴミ箱です<small>空き' +
                    kn +
                    'は「' +
                    rightName +
                    '」へ</small>';
            } else {
                modeE = 'hint';
                htmlE = '空き' + kn + 'を持っています<small>「' + rightName + '」のゴミ箱へ</small>';
            }
        } else if (D.sipT < 0) {
            modeG = 'drink';
            htmlG =
                '<b>G</b> 飲む<small>(残り' + D.left + '口' + (D.item.alc ? '' : '・長押しで一気飲み') + ')</small>';
        } else {
            modeG = 'sip';
            htmlG = '<b>G</b> ' + (D.chug ? '一気飲み中' : '飲んでいます') + '<small>(残り' + D.left + '口)</small>';
        }
    } else if (roofVendNear(p)) {
        modeE = 'vend';
        htmlE = '<b>E</b> 自販機で飲み物を買う';
    } else if (cokuNear(p)) {
        modeE = 'vend';
        htmlE = '<b>E</b> コクコラーの自販機で買う';
    } else if (lobbyVend.fx !== 0 && p.y < 0.6) {
        const dx = p.x - lobbyVend.fx,
            dz = p.z - lobbyVend.z;
        if (dx > -0.2 && Math.hypot(dx - 0.5, dz) < LOBBY_VEND_RANGE) {
            modeE = 'vend';
            htmlE = '<b>E</b> 自販機で飲み物を買う';
        }
    }
    lobbyDrinkSetPrompt('E', modeE, htmlE);
    lobbyDrinkSetPrompt('G', modeG, htmlG);
}

const _ldR = new THREE.Vector3(),
    _ldU = new THREE.Vector3(),
    _ldF = new THREE.Vector3(),
    _ldP = new THREE.Vector3(),
    _ldQ = new THREE.Quaternion(),
    _ldE = new THREE.Euler(),
    _ldA = new THREE.Vector3();
function updateLobbyDrinkVisual() {
    const D = lobbyDrink;
    if (!D.item || !D.mesh) return;
    if (gameMode !== 'lobby' || lbaArmed() || pvp.isDown) {
        D.mesh.visible = false;
        return;
    }
    D.mesh.visible = true;
    if (state.thirdPerson && D.tossP < 0) {
        D.mesh.visible = false;
        return;
    }
    const s = D.sipT >= 0 ? Math.sin(Math.min(1, D.sipT / LOBBY_SIP_SEC) * Math.PI) : 0;
    const k = s * s * (3 - 2 * s);
    let tilt = k * 1.5;
    if (!state.thirdPerson) {
        D.mesh.scale.setScalar(1.25);
        _ldR.set(1, 0, 0).applyQuaternion(camera.quaternion);
        _ldU.set(0, 1, 0).applyQuaternion(camera.quaternion);
        _ldF.set(0, 0, -1).applyQuaternion(camera.quaternion);
        const r = -0.25 + (-0.02 + 0.25) * k,
            u = -0.24 + (-0.12 + 0.24) * k,
            f = 0.52 + (0.3 - 0.52) * k;
        _ldP.copy(camera.position).addScaledVector(_ldR, r).addScaledVector(_ldU, u).addScaledVector(_ldF, f);
        _ldE.set(tilt, 0, -0.12 * (1 - k));
        D.mesh.quaternion.copy(camera.quaternion).multiply(_ldQ.setFromEuler(_ldE));
    } else {
        const yaw = state.yaw;
        const fx = Math.sin(yaw),
            fz = Math.cos(yaw),
            rx = -Math.cos(yaw),
            rz = Math.sin(yaw);
        const f = 0.3 + (0.12 - 0.3) * k,
            r = 0.22 + (0.05 - 0.22) * k,
            y = 1.05 + (1.55 - 1.05) * k;
        _ldP.set(player.position.x + fx * f + rx * r, player.position.y + y, player.position.z + fz * f + rz * r);
        D.mesh.quaternion.setFromAxisAngle(_ldA.set(rx, 0, rz), tilt);
    }
    if (D.tossP >= 0 && D.tossFrom) {
        const t = Math.min(1, D.tossP),
            e = t * t * (3 - 2 * t);
        _ldP.copy(D.tossFrom).lerp(D.tossTo, e);
        _ldP.y += Math.sin(t * Math.PI) * 0.35;
        D.mesh.rotation.x += t * 0.4;
    }
    D.mesh.position.copy(_ldP);
}

// ===== Gの長押し=一気飲み / お酒で酔う(ロビーだけ) =====
// Gを押した瞬間に1口が始まるのは今まで通り。口が真ん中まで来た時にまだ押していれば、そのまま飲み続ける
const LOBBY_CHUG_SEC = 0.3; // 一気飲み中、1口ごとの間隔
const DRUNK_SEC = 60; // 最後の1口から、この秒数で酔いがさめる
var lobbyGHold = false;
var drunk = { k0: 0, t: 0, k: 0, ph: 0 };
function lobbyDrinkGUp() {
    lobbyGHold = false;
}
window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyG') lobbyDrinkGUp();
});
window.addEventListener('blur', lobbyDrinkGUp);
window.addEventListener('mouseup', lobbyDrinkGUp);
// 1口ぶん減らす(普通の1口・一気飲みの両方)
function lobbyDrinkGulp() {
    const D = lobbyDrink;
    D.left = Math.max(0, D.left - 1);
    lobbyDrinkSfx('gulp');
    if (D.item.alc) {
        drunk.k0 = Math.min(1, drunk.k + D.item.alc);
        drunk.t = 0;
    }
    if (D.left === 0) {
        D.empty = true;
        lobbyDrinkToast(
            (D.chug ? 'ぷはーっ! ' : '') +
                '飲み切りました。空き' +
                LOBBY_KIND_NAME[D.item.kind] +
                'は「' +
                LOBBY_BIN_NAME[LOBBY_KIND_BIN[D.item.kind]] +
                '」のゴミ箱へ'
        );
    }
}
function lobbyDrinkSipTick(delta) {
    const D = lobbyDrink;
    if (D.sipT < 0) return;
    const mid = LOBBY_SIP_SEC * 0.5;
    if (D.chug) {
        D.sipT = mid;
        D.chugT += delta;
        if (D.chugT >= LOBBY_CHUG_SEC) {
            D.chugT -= LOBBY_CHUG_SEC;
            lobbyDrinkGulp();
        }
        if (D.left <= 0 || !lobbyGHold) D.chug = false;
        return;
    }
    D.sipT += delta;
    if (!D.gulped && D.sipT >= mid) {
        D.gulped = true;
        lobbyDrinkGulp();
        if (lobbyGHold && D.left > 0 && !D.item.alc) {
            D.chug = true;
            D.chugT = 0;
            D.sipT = mid;
        } // お酒は1口ずつだけ
    }
    if (D.sipT >= LOBBY_SIP_SEC) D.sipT = -1;
}
function drunkReset() {
    drunk.k0 = drunk.k = drunk.t = 0;
}
function drunkTick(delta) {
    if (drunk.k0 <= 0) return;
    if (gameMode !== 'lobby') {
        drunkReset();
        return;
    } // 試合や射撃場に入ったらすぐさめる
    drunk.t += delta;
    drunk.ph += delta;
    const u = Math.min(1, drunk.t / DRUNK_SEC);
    drunk.k = drunk.k0 * (1 - u * u * (3 - 2 * u));
    if (u >= 1) {
        drunkReset();
        lobbyDrinkToast('酔いがさめました');
    }
}
// 画面がゆらっとする(カメラの向きを決めた後に少しだけ傾ける。狙いの向きstate.yaw/pitchは触らない)
function drunkCamera(delta) {
    drunkTick(delta);
    const k = drunk.k;
    if (k < 0.01) return;
    const p = drunk.ph;
    camera.rotateZ((Math.sin(p * 0.9) * 0.075 + Math.sin(p * 1.7 + 1) * 0.03) * k);
    camera.rotateY(Math.sin(p * 0.62 + 2) * 0.045 * k);
    camera.rotateX(Math.sin(p * 0.78) * 0.028 * k);
}
// 歩く向きが左右にふらつく
function drunkSway() {
    return drunk.k < 0.01 ? 0 : (Math.sin(drunk.ph * 1.25) * 0.42 + Math.sin(drunk.ph * 2.3 + 0.7) * 0.18) * drunk.k;
}
