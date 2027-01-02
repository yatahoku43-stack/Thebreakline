const SPEC_MODES = ['auto', 'tpA', 'tpB', 'shA', 'shB', 'fpA', 'fpB', 'over'];
const SPEC_MODE_JA = {
    engage: '交戦',
    cover: '遮蔽',
    hunt: '追跡',
    search: '探索',
    evade: '回避',
    hold: '籠城',
    retreat: '退避',
    idle: '待機',
};
const SPEC_MODE_LABEL = {
    auto: 'おまかせ',
    tpA: 'A 後ろ',
    tpB: 'B 後ろ',
    shA: 'A 肩越し',
    shB: 'B 肩越し',
    fpA: 'A 1人称',
    fpB: 'B 1人称',
    over: '俯瞰',
};
const specState = {
    hiddenHead: null,
    hiddenParts: [],
    mode: 0,
    el: null,
    focus: 0,
    focusT: 0,
    lastTxt: '',
    camReady: false,
    lookAt: new THREE.Vector3(),
};

function ensureSpectatorHud() {
    if (specState.el) return specState.el;
    const el = document.createElement('div');
    el.id = 'spec-hud';
    el.innerHTML =
        '<div class="sp-top"><span class="sp-badge">SPECTATOR</span><button class="sp-btn sp-view">視点: おまかせ</button><button class="sp-btn sp-exit">ロビーへ</button></div>' +
        '<div class="sp-bars"><div class="sp-p sp-a"><div class="sp-name"></div><div class="sp-hp"><i></i></div><div class="sp-wp"></div></div>' +
        '<div class="sp-p sp-b"><div class="sp-name"></div><div class="sp-hp"><i></i></div><div class="sp-wp"></div></div></div>' +
        '<div class="sp-hint">Vキー / 画面タップで視点切り替え(1人称にもなれる)</div>';
    const tap = (t, fn) => {
        t.addEventListener('click', (e) => {
            e.stopPropagation();
            fn();
        });
        t.addEventListener(
            'touchend',
            (e) => {
                e.preventDefault();
                e.stopPropagation();
                fn();
            },
            { passive: false }
        );
    };
    tap(el.querySelector('.sp-view'), () => cycleSpectatorMode());
    tap(el.querySelector('.sp-exit'), () => {
        exitDuelToLobby();
    });
    ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
        el.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
    );
    document.body.appendChild(el);
    specState.el = el;
    return el;
}

function cycleSpectatorMode() {
    specState.mode = (specState.mode + 1) % SPEC_MODES.length;
    specState.camReady = false;
    specState.lastTxt = '';
}

function specRestoreHidden() {
    for (const p of specState.hiddenParts) p.visible = true;
    specState.hiddenParts = [];
    if (specState.hiddenHead) {
        specState.hiddenHead.visible = true;
        specState.hiddenHead = null;
    }
}

function setSpectatorUi(on) {
    specRestoreHidden();
    document.body.classList.toggle('spectating', !!on);
    const el = ensureSpectatorHud();
    el.style.display = on ? 'block' : 'none';
    if (on) {
        specState.mode = 0;
        specState.camReady = false;
        specState.lastTxt = '';
    }
}
window.addEventListener('keydown', (e) => {
    if (!duel.spectator || !duel.active) return;
    if (e.code === 'KeyV' || e.code === 'Tab') {
        e.preventDefault();
        cycleSpectatorMode();
    }
});

window.addEventListener('pointerdown', (e) => {
    if (!duel.spectator || !duel.active || duelResultShow.active) return;
    if (e.target && e.target.tagName && e.target.tagName.toLowerCase() === 'canvas') cycleSpectatorMode();
});

function specBotShortName(b) {
    return (b && b.name) || '?';
}

function updateSpectatorHud() {
    const el = ensureSpectatorHud();
    const [A, B] = botMatch.bots;
    if (!A || !B) return;
    const mode = SPEC_MODES[specState.mode];
    const txt =
        mode +
        '|' +
        A.name +
        B.name +
        A.mode +
        B.mode +
        '|' +
        Math.round(A.hp) +
        '|' +
        Math.round(B.hp) +
        '|' +
        A.weapon +
        '|' +
        B.weapon +
        '|' +
        specState.focus;
    if (txt === specState.lastTxt) return;
    specState.lastTxt = txt;
    el.querySelector('.sp-view').textContent =
        '視点: ' + SPEC_MODE_LABEL[mode] + (mode === 'auto' ? '(' + (specState.focus ? 'B' : 'A') + ')' : '');
    [
        [A, '.sp-a', 'A'],
        [B, '.sp-b', 'B'],
    ].forEach(([b, sel, tag]) => {
        const p = el.querySelector(sel);
        p.querySelector('.sp-name').textContent =
            tag +
            ' ' +
            b.name +
            '(' +
            BOT_EFFORT[b.effortKey].label +
            '・' +
            (b.persona ? b.persona.ja : '') +
            (b.tilt > 0.5 ? '・興奮中' : '') +
            ')';
        p.querySelector('.sp-hp i').style.width = Math.max(0, Math.min(100, (b.hp / pvp.maxHp) * 100)) + '%';
        p.querySelector('.sp-wp').textContent =
            (WEAPON_DISPLAY_NAME[b.weapon] || b.weapon) + ' / ' + (SPEC_MODE_JA[b.mode] || b.mode);
    });
}

function updateSpectatorCamera(delta) {
    const [A, B] = botMatch.bots;
    if (!A || !B) return;
    updateSpectatorHud();
    let mode = SPEC_MODES[specState.mode];
    if (mode === 'auto') {
        specState.focusT -= delta;
        if (specState.focusT <= 0) {
            const sA = A.down ? -1 : (A.perceived ? 1 : 0) + (A.fireCd > 0 ? 1 : 0),
                sB = B.down ? -1 : (B.perceived ? 1 : 0) + (B.fireCd > 0 ? 1 : 0);
            const want = sB > sA ? 1 : sA > sB ? 0 : specState.focus;
            if (want !== specState.focus) {
                specState.focus = want;
                specState.focusT = 2.5;
            } else specState.focusT = 0.4;
        }
        mode = specState.focus ? 'tpB' : 'tpA';
    }
    const me = mode === 'tpA' || mode === 'shA' || mode === 'fpA' ? A : B,
        other = me === A ? B : A;

    const meEntry = remotePlayers[me.id];
    const wantParts =
        (mode === 'fpA' || mode === 'fpB') && meEntry && meEntry.mesh
            ? meEntry.mesh.userData.firstPersonHiddenParts || [meEntry.mesh.userData.head]
            : null;
    if (specState.hiddenParts.length && (!wantParts || specState.hiddenParts[0] !== wantParts[0])) specRestoreHidden();
    if (wantParts && !specState.hiddenParts.length) {
        for (const p of wantParts) {
            p.visible = false;
            specState.hiddenParts.push(p);
        }
    }
    const target = _camTmp.a,
        want = _camTmp.b;
    let lookAt = specState.lookAt;
    if (mode === 'over') {
        const mx = (A.pos.x + B.pos.x) / 2,
            mz = (A.pos.z + B.pos.z) / 2,
            my = (A.pos.y + B.pos.y) / 2;
        const d = Math.hypot(A.pos.x - B.pos.x, A.pos.z - B.pos.z);
        const h = Math.max(14, Math.min(46, 10 + d * 0.9));
        const ang = Date.now() * 0.00012;
        want.set(mx + Math.sin(ang) * h * 0.55, my + h, mz + Math.cos(ang) * h * 0.55);
        target.set(mx, my + 1, mz);
    } else if (mode === 'fp' + (me === A ? 'A' : 'B')) {
        const cy = Math.cos(me.pitch),
            fx = Math.sin(me.yaw) * cy,
            fy = Math.sin(me.pitch),
            fz = Math.cos(me.yaw) * cy;
        want.set(
            me.pos.x + fx * 0.12,
            me.pos.y + EYE_HEIGHT - (me.slide ? CAMERA_SLIDE_DROP_TARGET : 0) + 0.02,
            me.pos.z + fz * 0.12
        );
        target.set(want.x + fx * 20, want.y + fy * 20, want.z + fz * 20);
    } else if (mode === 'sh' + (me === A ? 'A' : 'B')) {
        const cy = Math.cos(me.pitch),
            fx = Math.sin(me.yaw) * cy,
            fy = Math.sin(me.pitch),
            fz = Math.cos(me.yaw) * cy;
        const rx = Math.cos(me.yaw),
            rz = -Math.sin(me.yaw);
        want.set(
            me.pos.x - fx * 1.25 + rx * 0.42,
            me.pos.y + EYE_HEIGHT + 0.3 - fy * 0.6,
            me.pos.z - fz * 1.25 + rz * 0.42
        );
        target.set(me.pos.x + fx * 20 + rx * 0.2, me.pos.y + EYE_HEIGHT + fy * 20, me.pos.z + fz * 20 + rz * 0.2);
    } else {
        const fx = Math.sin(me.yaw),
            fz = Math.cos(me.yaw);
        const eye = _camTmp.c.set(me.pos.x, me.pos.y + EYE_HEIGHT, me.pos.z);
        want.set(me.pos.x - fx * 4.2, me.pos.y + EYE_HEIGHT + 1.5, me.pos.z - fz * 4.2);
        const dir = _camTmp.d.copy(want).sub(eye);
        const dist = dir.length();
        dir.normalize();
        raycaster.set(eye, dir);
        const hits = raycaster.intersectObjects(collidableMeshes, false);
        if (hits.length > 0 && hits[0].distance < dist)
            want.copy(eye).addScaledVector(dir, Math.max(0.6, hits[0].distance - 0.2));

        const dxo = other.pos.x - me.pos.x,
            dzo = other.pos.z - me.pos.z;
        if (!other.down && Math.hypot(dxo, dzo) < 45)
            target.set(
                (me.pos.x + other.pos.x) / 2 + fx * 0.5,
                me.pos.y + 1.3,
                (me.pos.z + other.pos.z) / 2 + fz * 0.5
            );
        else target.set(me.pos.x + fx * 6, me.pos.y + 1.4, me.pos.z + fz * 6);
    }
    if (mode === 'fpA' || mode === 'fpB') {
        camera.position.copy(want);
        lookAt.copy(target);
        specState.camReady = true;
    } else if (!specState.camReady) {
        camera.position.copy(want);
        lookAt.copy(target);
        specState.camReady = true;
    } else {
        camera.position.lerp(want, smoothK(delta, mode === 'over' ? 3 : 9));
        lookAt.lerp(target, smoothK(delta, 7));
    }
    camera.lookAt(lookAt);
}
