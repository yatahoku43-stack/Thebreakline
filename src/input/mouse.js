// ===== マウス固定と、その代わり =====
// GASの枠の中ではマウス固定がブラウザに断られる(枠の sandbox に allow-pointer-lock が無く、こちらからは足せない)。
// その時は「代わりの動き」にする: カーソルを消して普通のマウス移動で視点を動かし、画面の端に着いたら、その向きへ回り続ける。
// 新しいタブは枠の制限の外で開けるので、そこで同じゲームを開けば本物の固定が使える
var pointerSoftLock = false;
var BL_SOFT_ONLY = false;
var BL_IN_FRAME = (function () {
    try {
        return window.self !== window.top;
    } catch (e) {
        return true;
    }
})();
const BL_STAY_KEY = 'breakline_mouse_stay_v1';
const blSoft = { x: null, y: null, re: true, out: 0, promise: false, card: null };
function blIsLocked() {
    if (pointerSoftLock) return true;
    try {
        return !!document.pointerLockElement && document.pointerLockElement === renderer.domElement;
    } catch (e) {
        return false;
    }
}
function blSyncLock() {
    document.dispatchEvent(new Event('pointerlockchange'));
}
function blEnterSoftLock() {
    if (pointerSoftLock) return;
    pointerSoftLock = true;
    blSoft.x = blSoft.y = null;
    blSoft.re = true;
    blSoft.out = 0;
    document.body.classList.add('bl-soft');
    blSyncLock();
}
function blExitLock() {
    if (document.pointerLockElement) document.exitPointerLock();
    if (blSoft.card) {
        blSoft.card.remove();
        blSoft.card = null;
    }
    if (pointerSoftLock) {
        pointerSoftLock = false;
        document.body.classList.remove('bl-soft');
        blSyncLock();
    }
}
// 固定を断られた時。「この場所では絶対にできない」と分かった時だけ、代わりの動きに切り替える。
// Esc の直後や、まだクリックしていない時に断られただけなら、次のクリックで本物をもう一度試す
function blLockFailed(err) {
    if (blIsLocked()) return;
    const el = renderer.domElement,
        act = navigator.userActivation;
    const never =
        typeof el.requestPointerLock !== 'function' ||
        (BL_IN_FRAME && (err ? /sandbox/i.test(err.message || '') : !act || act.isActive));
    if (never) {
        BL_SOFT_ONLY = true;
        blSoftStart();
        return;
    }
    pointerLocked = false;
    if (!isMobileDevice() && startOverlay.style.display === 'none') {
        resumeOverlay.style.display = 'flex';
        document.body.classList.add('bl-resume');
    }
}
function blRequestLock() {
    if (blIsLocked()) return;
    if (BL_SOFT_ONLY) {
        blSoftStart();
        return;
    }
    try {
        const r = renderer.domElement.requestPointerLock();
        blSoft.promise = !!(r && typeof r.catch === 'function');
        if (blSoft.promise) r.catch(blLockFailed);
    } catch (e) {
        blLockFailed(e);
    }
}
// 新しいタブで開けるのは、入口だけのページ(GAS)から来た時で、試合の外にいる時だけ
function blCanPopOut() {
    return BL_IN_FRAME && !!document.querySelector('script[src*="js/boot.js"]') && gameMode === 'lobby' && !duel.active;
}
function blPopOut() {
    const w = window.open('', '_blank');
    if (!w) return false;
    try {
        // 端末に覚えた設定は、枠の中と新しいタブで置き場が分かれることがあるので、無い物だけ写す
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (w.localStorage.getItem(k) === null) w.localStorage.setItem(k, localStorage.getItem(k));
            }
        } catch (e) {}
        w.document.open();
        w.document.write(
            '<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"><title>ブレイクライン</title></head><body></body></html>'
        );
        w.document.close();
        const sc = w.document.createElement('script');
        sc.src = document.querySelector('script[src*="js/boot.js"]').src;
        // こちら側は閉じる(同じ人が2人いる形になるのと、通信が2倍になるのを防ぐ)。先に閉じると新しいタブの読み込みが止まるので、始まってから
        sc.onload = blLeftPage;
        w.document.body.appendChild(sc);
    } catch (e) {
        try {
            w.close();
        } catch (e2) {}
        return false;
    }
    return true;
}
// 画面の上の「新しいタブで開く」。入口だけのページ(GAS)は blPopOut、ふつうのページは同じアドレスを開く。どちらも、こちら側は閉じる(同じ人が2人にならないように)
function blTabOpen() {
    if (gameMode !== 'lobby') return;
    let ok = false;
    if ((BL_IN_FRAME || !/^http/.test(location.href)) && document.querySelector('script[src*="js/boot.js"]'))
        ok = blPopOut();
    else if (/^(https?|file|blob):/.test(location.href)) {
        const w = window.open(location.href, '_blank');
        ok = !!w;
        if (w) {
            try {
                w.opener = null;
            } catch (e) {}
            setTimeout(blLeftPage, 300);
        }
    }
    if (!ok) showAdminToast('開けませんでした。ブラウザの設定で、ポップアップを許可してください', '新しいタブ');
}
function blLeftPage() {
    try {
        location.replace(
            URL.createObjectURL(
                new Blob(
                    [
                        '<!DOCTYPE html><html lang="ja"><meta charset="UTF-8"><body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0f16;color:#e8e8e8;font:600 15px/1.8 system-ui,sans-serif;text-align:center">新しいタブで開きました。<br>ここで遊ぶ時は、このページを開き直してください。</body></html>',
                    ],
                    { type: 'text/html' }
                )
            )
        );
    } catch (e) {}
}
// 上のボタンの帯。横に開け閉めする。閉じている間に届いたお知らせは、つまみの赤い点で知らせる
const TOPBAR_KEY = 'breakline_topbar_v1';
function topBarSet(open, save) {
    const b = document.getElementById('tb'),
        t = document.getElementById('tb-toggle');
    b.classList.toggle('shut', !open);
    t.setAttribute('aria-expanded', String(open));
    t.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    if (save)
        try {
            localStorage.setItem(TOPBAR_KEY, open ? '1' : '0');
        } catch (e) {}
}
{
    let open = true;
    try {
        open = localStorage.getItem(TOPBAR_KEY) !== '0';
    } catch (e) {}
    topBarSet(open);
    const b = document.getElementById('tb');
    document.getElementById('tb-toggle').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        topBarSet(b.classList.contains('shut'), true);
    });
    document.getElementById('tab-btn').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        blTabOpen();
    }); // 新しいタブは「押し終わり」でしか開けないので、touchstart では受けない
    const dot = () => {
        const n = [...document.querySelectorAll('#tb-items > .dm-new')].some((x) => x.style.display !== 'none');
        if (b.classList.contains('new') !== n) b.classList.toggle('new', n);
    };
    new MutationObserver(dot).observe(document.getElementById('tb-items'), {
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style'],
    });
    dot();
}
function blPopBtn() {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'bl-pop';
    b.textContent = '新しいタブで開く';
    b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!blPopOut()) b.textContent = '開けませんでした(ポップアップを許可してください)';
    });
    return b;
}
function blSoftStart() {
    if (pointerSoftLock || blSoft.card) return;
    let stay = false;
    try {
        stay = localStorage.getItem(BL_STAY_KEY) === '1';
    } catch (e) {}
    if (stay || isMobileDevice() || !blCanPopOut()) {
        blEnterSoftLock();
        return;
    }
    const c = (blSoft.card = document.createElement('div'));
    c.id = 'bl-mouse-card';
    c.innerHTML =
        '<div><b>マウスの動かし方を選んでください</b><p>このページの中では、マウスを画面に固定できません。新しいタブで開くと固定できます。</p><p>このまま遊ぶ時は、カーソルを画面の端に置くと、その向きへ回り続けます。</p><span></span></div>';
    const s = document.createElement('button');
    s.type = 'button';
    s.className = 'bl-stay';
    s.textContent = 'このまま遊ぶ';
    s.addEventListener('click', () => {
        try {
            localStorage.setItem(BL_STAY_KEY, '1');
        } catch (e) {}
        c.remove();
        blSoft.card = null;
        blEnterSoftLock();
    });
    c.querySelector('span').append(blPopBtn(), s);
    document.body.appendChild(c);
    resumeOverlay.style.display = 'none';
    document.body.classList.remove('bl-resume');
}
// 代わりの動きの間は、ボタンや表示の上を押しても、画面(canvas)を押したことにする(本物の固定と同じ)
for (const t of ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'dragstart'])
    window.addEventListener(
        t,
        (e) => {
            if (!pointerSoftLock || !e.isTrusted || e.defaultPrevented || e.target === renderer.domElement) return;
            e.stopImmediatePropagation();
            if (t !== 'mousedown') e.preventDefault();
            if (t === 'mousedown' || t === 'mouseup')
                renderer.domElement.dispatchEvent(
                    new MouseEvent(t, {
                        bubbles: true,
                        cancelable: true,
                        button: e.button,
                        buttons: e.buttons,
                        clientX: e.clientX,
                        clientY: e.clientY,
                    })
                );
        },
        true
    );
for (const t of ['pointerdown', 'pointerup'])
    window.addEventListener(
        t,
        (e) => {
            if (pointerSoftLock && e.pointerType === 'mouse' && e.target !== renderer.domElement)
                e.stopImmediatePropagation();
        },
        true
    );
// 枠の外へ出たら、出た側の端にいることにして少しの間だけ回し続ける。戻ってきた1回目は動いた量に入れない(飛ぶので)
document.documentElement.addEventListener('mouseleave', (e) => {
    if (!pointerSoftLock) return;
    blSoft.x = Math.max(0, Math.min(innerWidth, e.clientX));
    blSoft.y = Math.max(0, Math.min(innerHeight, e.clientY));
    blSoft.re = true;
    blSoft.out = performance.now();
});
window.addEventListener('blur', () => {
    blSoft.x = blSoft.y = null;
    blSoft.re = true;
});
function blSoftMove(e) {
    const d = blSoft.re || blSoft.x === null ? [0, 0] : [e.clientX - blSoft.x, e.clientY - blSoft.y];
    blSoft.x = e.clientX;
    blSoft.y = e.clientY;
    blSoft.re = false;
    blSoft.out = 0;
    return d;
}
const BL_EDGE_YAW = 2.8,
    BL_EDGE_PITCH = 1.3,
    BL_EDGE_OUT_MS = 2500; // 端での速さ(rad/秒)と、枠の外へ出てから回し続ける時間
function blSoftEdge(delta) {
    if (!pointerSoftLock || blSoft.x === null || (blSoft.out && performance.now() - blSoft.out > BL_EDGE_OUT_MS))
        return;
    const edge = (v, size) => {
        const b = Math.max(20, Math.min(80, size * 0.06));
        return v < b ? (v - b) / b : v > size - b ? (v - size + b) / b : 0;
    };
    const k = delta * LOOK_SENSITIVITY * scopeLookMult(),
        ex = edge(blSoft.x, innerWidth),
        ey = edge(blSoft.y, innerHeight);
    state.yaw -= ex * BL_EDGE_YAW * k;
    if (ey) state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch - ey * BL_EDGE_PITCH * k));
}
window.addEventListener('keydown', (e) => {
    if (!pointerSoftLock || e.key !== 'Escape') return;
    const t = document.activeElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    blExitLock();
});
let pointerLocked = false;
const resumeOverlay = document.getElementById('resume-overlay');

function requestLock() {
    if (isMobileDevice()) return;
    blRequestLock();
}

renderer.domElement.addEventListener('click', () => {
    if (!pointerLocked) requestLock();
});

renderer.domElement.addEventListener('mousedown', (e) => {
    if (e.button === 2) {
        if (!pointerLocked) return;
        toggleAds();
        return;
    }
    if (e.button !== 0) return;
    if (!pointerLocked) return;
    tryFireGun();
    startAutoFireHold();
    startSickleFireHold();
});
renderer.domElement.addEventListener('mouseup', (e) => {
    if (e.button === 2) {
        releaseSatchelDetonate();
        releaseBriefcaseAds();
        releaseLanceAds();
        return;
    }
    if (e.button !== 0) return;
    stopAutoFireHold();
    stopSickleFireHold();
    releaseGrenadeCook();
});

renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('blur', () => {
    stopAutoFireHold();
    stopSickleFireHold();
    stopRevolverFanning();
    releaseGrenadeCook();

    for (const k in keys) keys[k] = false;
});

resumeOverlay.addEventListener('click', () => {
    requestLock();
});
const blResumePop = blPopBtn();
resumeOverlay.appendChild(blResumePop);

document.addEventListener('pointerlockchange', () => {
    pointerLocked = blIsLocked();
    resumeOverlay.style.display =
        !pointerLocked && !isMobileDevice() && startOverlay.style.display === 'none' ? 'flex' : 'none';
    document.body.classList.toggle('bl-resume', resumeOverlay.style.display === 'flex');
    blResumePop.style.display = BL_SOFT_ONLY && blCanPopOut() ? '' : 'none';
    if (!pointerLocked) {
        stopAutoFireHold();
        stopSickleFireHold();
        stopRevolverFanning();
        releaseGrenadeCook();
        setAdsActive(false);
    }
});

document.addEventListener('pointerlockerror', () => {
    if (!blSoft.promise) blLockFailed(null);
}); // 新しいブラウザは理由つきで断るので、そちら(blRequestLock)で見る

document.addEventListener('mousemove', (e) => {
    if (!pointerLocked) return;
    const [mx, my] = pointerSoftLock ? blSoftMove(e) : [e.movementX, e.movementY];
    state.yaw -= mx * 0.0022 * LOOK_SENSITIVITY * scopeLookMult();
    state.pitch -= my * 0.0022 * LOOK_SENSITIVITY * scopeLookMult();
    state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch));
});

// ===== エレベーターの中は、いつも3人称(接頭辞 ride*) =====
//   乗った時に3人称へ替え、降りたら元の視点へ戻す。かごは2.3m四方なので、普段の4.2m後ろではなく、かごの中の天井近くから肩越しに見る
var ride = {
    on: false,
    was: false,
    off: new THREE.Vector3(),
    side: 1,
    cab: { x0: 0, x1: 0, z0: 0, z1: 0, y: 0, h: 0 },
};
function rideCab() {
    // 今乗っているかごの内側。乗っていなければ null
    if (gameMode !== 'lobby' || duel.active) return null;
    const p = player.position,
        C = ride.cab,
        set = (x0, x1, cz, hw, y, h) => {
            C.x0 = x0;
            C.x1 = x1;
            C.z0 = cz - hw;
            C.z1 = cz + hw;
            C.y = y;
            C.h = h;
            return C;
        };
    if (elv.built && elvInCab(p)) return set(ELV.bx, ELV.fx, ELV.cz, ELV.hw, elv.y, 2.6);
    if (hq.built && lftIn(p)) return set(LF.bx, LF.fx, LF.cz, LF.hw, lft.y, 2.6);
    if (gal.built && galIn(p)) return set(G3L.bx, G3L.fx, G3L.cz, G3L.hw, gal.y, 2.6);
    if (dp.car && dpIn(p)) return set(DP.lx0, DP.lx1, DP.cz, DP.lh, dp.lift.y, 2.35);
    return null;
}
function rideStep() {
    // 姿勢を作る前に、毎フレーム
    const C = rideCab();
    if (C) {
        if (!ride.on) {
            ride.on = true;
            ride.was = state.thirdPerson;
            ride.off.set(0, 0, 0);
        }
        state.thirdPerson = true;
    } else if (ride.on) {
        ride.on = false;
        if (!duel.active) state.thirdPerson = ride.was;
    }
}
const _rideA = new THREE.Vector3();
function rideCamera(delta) {
    // カメラを置く。乗っていなければ false(普段の3人称)
    const C = ride.on && rideCab();
    if (!C) return false;
    const p = player.position,
        fx = Math.sin(state.yaw),
        fz = Math.cos(state.yaw),
        m = 0.15,
        cl = (v, a, b) => Math.max(a, Math.min(b, v)),
        cx = (v) => cl(v, C.x0 + m, C.x1 - m),
        cz = (v) => cl(v, C.z0 + m, C.z1 - m);
    let x = cx(p.x - fx * 1.7),
        z = cz(p.z - fz * 1.7);
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < 1.4) {
        // 壁を背にしている時は、広い方の肩の横へよける
        const k = ((C.x0 + C.x1) / 2 - p.x) * fz - ((C.z0 + C.z1) / 2 - p.z) * fx;
        if (Math.abs(k) > 0.15) ride.side = k > 0 ? 1 : -1;
        const s = Math.sqrt(1.96 - d * d) * ride.side;
        x = cx(x + fz * s);
        z = cz(z - fx * s);
    }
    const first = ride.off.lengthSq() === 0,
        T = _rideA.set(x - p.x, C.y + C.h - 0.3 - p.y, z - p.z);
    if (first) ride.off.copy(T);
    else ride.off.lerp(T, smoothK(delta, 9));
    camera.position.copy(p).add(ride.off);
    const f = Math.cos(state.pitch) * 0.7;
    camera.lookAt(_rideA.set(p.x + fx * f, p.y + 1.02 + Math.sin(state.pitch) * 1.8, p.z + fz * f));
    return true;
}
function toggleView() {
    if (duel.active || ride.on) return;
    state.thirdPerson = !state.thirdPerson;
}

function blHasTouch() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}
// スマホの操作にするか。タッチつきのPC(Chromebook など)は、マウスが主ならPCの操作で始め、画面を触ったらスマホの操作、マウスを押したらPCの操作に替える
var blInput;
function isMobileDevice() {
    if (!blInput) {
        const phone =
            /Android|iPhone|iPad|iPod/.test(navigator.userAgent || '') ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        blInput =
            blHasTouch() && (phone || !window.matchMedia('(hover: hover) and (pointer: fine)').matches)
                ? 'touch'
                : 'mouse';
    }
    return blInput === 'touch';
}
document.body.classList.toggle('pad', isMobileDevice()); // 操作ボタンの見た目(スマホの操作の間だけ)
// ===== 前の操作画面(接頭辞 oldPad*) =====  設定でオンの間だけ body.oldpad。見た目は style.css の一番下。並べ替えた配置は、新しい形と別に覚える
const OLD_PAD_KEY = 'breakline_oldpad_v1',
    HUD_OLD_LAYOUT_KEY = 'hudLayoutOld';
const OLD_PAD_ICON = {
    'jump-btn':
        '<svg class="old-i" viewBox="0 0 24 24"><path d="M12 20 L12 5 M12 5 L6.5 10.5 M12 5 L17.5 10.5" /></svg>',
    'fire-btn':
        '<svg class="old-i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="1.4" fill="#f0f0f0" stroke="none" /></svg>',
    'reload-btn':
        '<svg class="old-i" viewBox="0 0 24 24"><path d="M4.5 12 A7.5 7.5 0 1 1 7.2 17.6" /><path d="M4.5 12 L3.8 8.2 M4.5 12 L8.2 11" /></svg>',
    'ads-btn':
        '<svg class="old-i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" /><path d="M12 2.5 L12 6 M12 18 L12 21.5 M2.5 12 L6 12 M18 12 L21.5 12" /><circle cx="12" cy="12" r="1.6" fill="#f0f0f0" stroke="none" /></svg>',
    'slide-btn':
        '<svg class="old-i old-slide" viewBox="0 0 24 24"><path d="M4 20 L13 11 M13 11 L9.5 10.3 M13 11 L13.7 14.5" /><path d="M13 11 L20 6 L17.5 5.3 M20 6 L19.2 8.4" /></svg><svg class="old-i old-crouch" viewBox="0 0 24 24"><path d="M7 3 L7 8" /><path d="M4.5 5.5 L7 8 L9.5 5.5" /><circle cx="15.2" cy="4.3" r="1.9" fill="#f0f0f0" stroke="none" /><path d="M15.2 7.2 C12.6 7.2 11.2 9 11.4 11.2 C11.5 12.2 12.2 12.7 13 12.4 L14.3 11.9 L13.6 17.5 L10.8 20.6" /><path d="M14.3 11.9 L15.6 17.2 L18.6 19.4" /></svg>',
    'view-toggle-btn': '<span class="old-i">視点<br>切替</span>',
};
function hudOld() {
    return document.body.classList.contains('oldpad');
}
function oldPadClass(on) {
    if (on && !document.querySelector('.old-i'))
        for (const id in OLD_PAD_ICON) document.getElementById(id).insertAdjacentHTML('beforeend', OLD_PAD_ICON[id]);
    document.body.classList.toggle('oldpad', !!on);
}
function setOldPad(on, save) {
    oldPadClass(on);
    if (save)
        try {
            localStorage.setItem(OLD_PAD_KEY, on ? '1' : '0');
        } catch (e) {}
    const t = document.getElementById('settings-oldpad-toggle');
    if (t) t.checked = !!on;
    hudLayout = hudLoad();
    layoutUnderSlotBar();
    applyHudLayout();
}
{
    let on = false;
    try {
        on = localStorage.getItem(OLD_PAD_KEY) === '1';
    } catch (e) {}
    oldPadClass(on);
    const t = document.getElementById('settings-oldpad-toggle');
    if (t) {
        t.checked = on;
        t.addEventListener('change', () => setOldPad(t.checked, true));
    }
}
function blSetInput(v) {
    if (isMobileDevice() === (v === 'touch')) return;
    blInput = v;
    const m = v === 'touch';
    if (m) {
        blExitLock();
        resumeOverlay.style.display = 'none';
        document.body.classList.remove('bl-resume');
    } else joyReset();
    if (startOverlay.style.display === 'none')
        document.getElementById('mobile-controls').style.display = m ? 'block' : 'none';
    document.body.classList.toggle('pad', m);
    const row = document.getElementById('settings-hud-layout-row');
    if (row) row.style.display = m ? '' : 'none';
    layoutUnderSlotBar();
}
window.addEventListener(
    'pointerdown',
    (e) => {
        if (e.pointerType === 'touch') blSetInput('touch');
        else if (e.pointerType === 'mouse' && isMobileDevice()) {
            const play = e.target === renderer.domElement || e.target === lookZone || e.target === joystickZone;
            blSetInput('mouse');
            if (play && startOverlay.style.display === 'none') blRequestLock();
        }
    },
    true
);
