const LOBBY_KIND_NAME = { can: '缶', pet: 'ペットボトル', glass: 'ビン' };
const LOBBY_BIN_NAME = { can: 'カン', plastic: 'プラスチック', bottle: 'ビン', paper: '紙' };
const LOBBY_VEND_RANGE = 1.3,
    LOBBY_BIN_RANGE = 1.25;
const LOBBY_TOSS_SEC = 0.42;
const DRUNK_SEC = 60; // お酒は、最後の1口からこの秒数で酔いがさめる
var drunk = { k0: 0, t: 0, k: 0, ph: 0 };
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

function lobbyDrinkEnsureUi() {
    const D = dn;
    if (D.ui) return D.ui;
    const ov = document.createElement('div');
    ov.id = 'vend-overlay';
    const hex = (c) => '#' + ('000000' + c.toString(16)).slice(-6);
    ov.innerHTML =
        '<div id="vend-panel"><h3><span>AZAHi 自販機</span><button type="button" aria-label="閉じる">×</button></h3><p>好きな飲み物を選んでください。両手に1本ずつ、2本まで持てます<b class="g-purse"></b></p><div id="vend-grid"></div></div>';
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
            '</small><em>' +
            gemTag(gemPrice(it)) +
            '</em></span>';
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
    gemSync();
    ui.ov.classList.add('show');
}

function lobbyVendClose() {
    if (!lobbyVendOpen) return;
    lobbyVendOpen = false;
    if (dn.ui) dn.ui.ov.classList.remove('show');
    if (dn.shop) dn.shop.classList.remove('show');
    for (const k in keys) keys[k] = false;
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
