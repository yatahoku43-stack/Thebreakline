const HUD_LAYOUT_STORAGE_KEY = 'hudLayout';
const HUD_SCALE_MIN = 0.6,
    HUD_SCALE_MAX = 1.8;
const HUD_CONTROLS = [
    { id: 'joystick', name: '移動スティック', moveEl: 'joystick-zone', scaleEl: 'joystick-base' },
    { id: 'fire', name: '発射', moveEl: 'fire-btn' },
    { id: 'ads', name: '覗き込み(ADS)', moveEl: 'ads-btn' },
    { id: 'reload', name: 'リロード', moveEl: 'reload-btn' },
    { id: 'jump', name: 'ジャンプ', moveEl: 'jump-btn' },
    { id: 'slide', name: 'スライド/しゃがみ', moveEl: 'slide-btn' },
    { id: 'view', name: '視点切替', moveEl: 'view-toggle-btn' },
    { id: 'slots', name: 'ホットバー(武器の枠)', moveEl: 'slot-bar' }, // 4つまとめて動く。クイックの2つは別々に動かす
    { id: 'quickUtility', name: 'クイックユーティリティ', moveEl: 'quick-utility-btn' },
    { id: 'quickMelee', name: 'クイックメレー', moveEl: 'quick-melee-btn' },
    { id: 'inspect', name: '武器を眺める', moveEl: 'inspect-btn' },
];
for (const c of HUD_CONTROLS) {
    c.move = document.getElementById(c.moveEl);
    c.scaleTarget = document.getElementById(c.scaleEl || c.moveEl);
}

function sanitizeHudLayout(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const c of HUD_CONTROLS) {
        const v = raw[c.id];
        if (!v || typeof v !== 'object') continue;
        const x = Number(v.x),
            y = Number(v.y),
            sc = Number(v.s);
        out[c.id] = {
            x: isFinite(x) ? x : 0,
            y: isFinite(y) ? y : 0,
            s: isFinite(sc) ? Math.max(HUD_SCALE_MIN, Math.min(HUD_SCALE_MAX, sc)) : 1,
        };
    }
    return out;
}

// 初期配置は2回変えた
// 今の場所と大きさは最初の版と同じで、のぞき込みだけがチャットの右横に移った
const HUD_V3 = {
    fire: [190, 146, 80],
    ads: [107, 188, 80],
    reload: [274, 122, 58],
    jump: [107, 75, 92],
    slide: [220, 57, 80],
}; // [真ん中の右から, 下から, 大きさ]。hudU を掛ける前

function padK() {
    return document.body.classList.contains('lba') ? 1 : Math.min(1, innerHeight / 458);
} // 背の低い画面で、全体を縮める割合。style.css の --p と同じ

function hudDefault(k, one) {
    // 今の初期配置の [真ん中の右から, 下から, 大きさ]。style.css と同じ値
    const v = {
            fire: [155, 155, 98],
            ads: [249, 243, 82],
            reload: [249, 71, 82],
            jump: [75, 75, 98],
            slide: [69, 175, 86],
        }[k],
        n = one ? 1 : padK();
    return v ? v.map((x) => x * n) : k === 'view' ? [innerWidth - 53, innerHeight - 53, 66] : undefined;
}

function hudBars(old, was) {
    // 右上の枠・クイック・虫眼鏡の [右から, 下から, 大きさ]
    const W = innerWidth,
        H = innerHeight,
        u = hudU(),
        n = old || was ? 1 : padK(),
        z = old ? Math.max(52, 45 * u) : (W <= 520 ? 59 : 86) * n,
        g = old ? 9 * u : (W <= 520 ? 6 : 12) * n,
        r = old ? 25 * u : 14,
        t = old ? 14 * u : 58 * n;
    const q = old ? Math.max(40, 34 * u) : 78 * n,
        qg = old ? 9 * u + z - q : 16 * n,
        qr = old ? r + (z - q) / 2 : was === 5 && H <= 460 ? 216 : 14,
        qt = t + z + (old ? 8 * u : 14 * n),
        i = old ? Math.max(48, 45 * u) : 47 * n;
    return {
        slots: [r + 2 * z + 1.5 * g, H - t - z / 2, z],
        quickMelee: [qr + q / 2, H - qt - q / 2, q],
        quickUtility: [qr + q * 1.5 + qg, H - qt - q / 2, q],
        inspect: old ? [W - 20 - i * 1.5 - 15 * u, H - 20 - i / 2, i] : [16 + i / 2, H - 8 * n - i / 2, i],
    };
}

function hudFromOld(raw) {
    const out = sanitizeHudLayout(raw);
    if (!raw || raw.v === 6 || !Object.keys(out).length) return out;
    if (raw.v === 2) return {};
    const put = (k, r, b, z) => {
        const n = hudDefault(k) || hudBars()[k],
            v = out[k] || { x: 0, y: 0, s: 1 };
        out[k] = {
            x: v.x + n[0] - r,
            y: v.y + n[1] - b,
            s: Math.max(HUD_SCALE_MIN, Math.min(HUD_SCALE_MAX, (v.s * z) / n[2])),
        };
        if (Math.abs(out[k].x) < 1.5 && Math.abs(out[k].y) < 1.5 && Math.abs(out[k].s - 1) < 0.02) delete out[k];
    };
    const same = (bars) => {
        for (const k of Object.keys(out)) {
            const o = hudDefault(k, true) || (bars && bars[k]);
            if (o && k !== 'view' && !(raw.v === 5 && k === 'ads')) put(k, o[0], o[1], o[2]);
        }
    }; // 縮める前の場所から数え直す
    if (raw.v === 5) {
        const q = innerWidth <= 700;
        if (out.ads) put('ads', innerWidth - (q ? 285 : 339), innerHeight - (q ? 173 : 151), 82);
        same(hudBars(false, 5));
        return out;
    } // のぞき込みはチャットの右横だった
    if (raw.v !== 3 && raw.v !== 4) {
        delete out.inspect;
        same(hudBars(false, 1));
        return out;
    }
    {
        const o = hudBars(true);
        for (const k in o) if (out[k]) put(k, o[k][0], o[k][1], o[k][2]);
    }
    if (raw.v === 4) {
        same();
        return out;
    } // 動かした物だけ、見えていた場所と大きさに置き直す
    if (!out.view && !Object.keys(HUD_V3).some((k) => out[k])) return out; // 操作ボタンに触っていなければ、今の初期配置にする
    const ps = innerWidth <= 740 ? 16 : 0,
        pu = innerWidth <= 500 ? 150 : Math.max(0, Math.min(110, (innerHeight - 390) * 0.22)),
        u = hudU(),
        vz = Math.max(48, 45 * u);
    for (const k in HUD_V3) {
        const o = HUD_V3[k];
        put(k, o[0] * u - ps, o[1] * u + pu, o[2] * u);
    }
    put('view', innerWidth - 20 - vz / 2, innerHeight - 20 - vz / 2, vz);
    return out;
}

function hudLoad() {
    try {
        const old = localStorage.getItem('breakline_oldpad_v1') === '1' && localStorage.getItem('hudLayoutOld'); // 短い間だけあった「前の操作画面」で並べ替えた配置
        return hudFromOld(JSON.parse(old || localStorage.getItem(HUD_LAYOUT_STORAGE_KEY) || '{}'));
    } catch (e) {
        return {};
    }
}
let hudLayout = hudLoad();
let hudEditDraft = null;
function currentHudLayout() {
    return hudEditDraft || hudLayout;
}

function getHudScale(id) {
    const v = currentHudLayout()[id];
    return v ? v.s : 1;
}

function applyHudControl(c) {
    if (!c.move || !c.scaleTarget) return;
    const v = currentHudLayout()[c.id] || { x: 0, y: 0, s: 1 };
    c.scaleTarget.style.scale = v.s === 1 ? '' : String(v.s);
    const play = !hudEditDraft,
        e = play ? +cfg.hudPad : 0,
        left = ['joystick', 'view', 'inspect'].includes(c.id),
        up = ['view', 'inspect', 'slots', 'quickUtility', 'quickMelee'].includes(c.id),
        lefty = play && cfg.lefty && !['view', 'inspect', 'slots', 'quickUtility', 'quickMelee'].includes(c.id); // 並べ替えている間は、余白も左利きも付けない
    const bx = lefty && c.id === 'joystick' ? -v.x : v.x,
        ex = (left ? e : -e) * (lefty ? -1 : 1),
        ey = up ? e : -e;
    const at = (x, y) => {
        c.move.style.translate = x || y ? `${x}px ${y}px` : '';
    };
    at(bx, v.y);
    let r = c.scaleTarget.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    const W = window.innerWidth,
        H = window.innerHeight;
    let px = bx + ex;
    if (lefty && c.id !== 'joystick') px += W - r.left - r.right;
    if (px !== bx || ey) {
        at(px, v.y + ey);
        r = c.scaleTarget.getBoundingClientRect();
    }
    let fx = 0,
        fy = 0;
    if (r.left < 0) fx = -r.left;
    else if (r.right > W) fx = W - r.right;
    if (r.top < 0) fy = -r.top;
    else if (r.bottom > H) fy = H - r.bottom;
    if (fx || fy) at(px + fx, v.y + ey + fy);
}

function applyHudLayout() {
    for (const c of HUD_CONTROLS) applyHudControl(c);
}

function saveHudLayout() {
    try {
        localStorage.setItem(HUD_LAYOUT_STORAGE_KEY, JSON.stringify(Object.assign({ v: 6 }, hudLayout)));
        localStorage.removeItem('breakline_oldpad_v1');
        localStorage.removeItem('hudLayoutOld');
    } catch (e) {}
}
applyHudLayout();
requestAnimationFrame(applyHudLayout);
window.addEventListener('resize', () => requestAnimationFrame(applyHudLayout));
window.addEventListener('orientationchange', () => setTimeout(applyHudLayout, 250));

const hudEditorOverlayEl = document.getElementById('hud-editor-overlay');
const hudEditorToolbarEl = document.getElementById('hud-editor-toolbar');
const hudEditorSelectedEl = document.getElementById('hud-editor-selected');
const hudEditorSizeEl = document.getElementById('hud-editor-size');
const hudEditorSizeValueEl = document.getElementById('hud-editor-size-value');
const hudEditorResetOneEl = document.getElementById('hud-editor-reset-one');
const hudEditorResetAllEl = document.getElementById('hud-editor-reset-all');
const hudEditorCancelEl = document.getElementById('hud-editor-cancel');
const hudEditorSaveEl = document.getElementById('hud-editor-save');
const hudEditorFlipEl = document.getElementById('hud-editor-flip');
let hudEditSelectedId = null;
let hudDrag = null;

const HUD_CODE_PREFIX = 'BLH6-'; // 前の初期配置で作ったコード(BLH1- と BLH3-〜BLH5-)も読める
function hudLayoutToCode(layout) {
    const rows = [];
    for (const c of HUD_CONTROLS) {
        const v = layout[c.id];
        if (!v) continue;
        rows.push([c.id, Math.round(v.x || 0), Math.round(v.y || 0), Math.round((v.s || 1) * 100)]);
    }
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(rows))))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    return HUD_CODE_PREFIX + b64;
}

function hudCodeToLayout(code) {
    code = String(code || '').replace(/\s+/g, '');
    const ver = +(/^BLH([13456])-/.exec(code) || [])[1];
    if (!ver) return null;
    try {
        let b64 = code.slice(HUD_CODE_PREFIX.length).replace(/-/g, '+').replace(/_/g, '/');
        while (b64.length % 4) b64 += '=';
        const rows = JSON.parse(decodeURIComponent(escape(atob(b64))));
        if (!Array.isArray(rows)) return null;
        const raw = {};
        for (const r of rows) {
            if (!Array.isArray(r) || !HUD_CONTROLS.some((c) => c.id === r[0])) continue;
            const clampPx = (n) => Math.max(-2000, Math.min(2000, Number(n) || 0));
            raw[r[0]] = { x: clampPx(r[1]), y: clampPx(r[2]), s: (Number(r[3]) || 100) / 100 };
        }
        if (ver > 1) raw.v = ver;
        return hudFromOld(raw);
    } catch (e) {
        return null;
    }
}
const hudCodePanelEl = document.getElementById('hud-code-panel');
const hudCodeTextEl = document.getElementById('hud-code-text');
const hudCodeMsgEl = document.getElementById('hud-code-msg');
const hudCodeGoEl = document.getElementById('hud-code-go');
let hudCodeMode = null;
function hudCodeMsg(t, ok) {
    if (hudCodeMsgEl) {
        hudCodeMsgEl.textContent = t || '';
        hudCodeMsgEl.style.color = ok === false ? '#ff8f8f' : '#7dffb0';
    }
}

function hudCodeClose() {
    hudCodeMode = null;
    if (hudCodePanelEl) hudCodePanelEl.style.display = 'none';
}

function hudCodeOpen(mode) {
    if (!hudCodePanelEl || !hudEditDraft) return;
    if (hudCodeMode === mode) {
        hudCodeClose();
        return;
    }
    hudCodeMode = mode;
    hudCodePanelEl.style.display = 'block';
    hudCodeMsg('');
    if (mode === 'export') {
        hudCodeTextEl.value = hudLayoutToCode(hudEditDraft);
        hudCodeTextEl.readOnly = true;
        hudCodeGoEl.textContent = 'コピー';
        hudCodeTextEl.focus();
        hudCodeTextEl.select();
    } else {
        hudCodeTextEl.value = '';
        hudCodeTextEl.readOnly = false;
        hudCodeTextEl.placeholder = 'セーブコードを貼り付け';
        hudCodeGoEl.textContent = '読み込む';
    }
}

function hudCodeGo() {
    if (hudCodeMode === 'export') {
        const text = hudCodeTextEl.value;
        const done = () => hudCodeMsg('コピーしました');
        const fallback = () => {
            hudCodeTextEl.focus();
            hudCodeTextEl.select();
            try {
                document.execCommand('copy');
                done();
            } catch (e) {
                hudCodeMsg('選択したコードを長押しでコピーしてください', false);
            }
        };
        if (navigator.clipboard && navigator.clipboard.writeText)
            navigator.clipboard.writeText(text).then(done, fallback);
        else fallback();
    } else if (hudCodeMode === 'import') {
        const layout = hudCodeToLayout(hudCodeTextEl.value);
        if (!layout) {
            hudCodeMsg('コードが正しくありません', false);
            return;
        }
        hudEditDraft = layout;
        applyHudLayout();
        refreshHudEditorUI();
        hudCodeMsg('読み込みました(「保存」で確定)');
    }
}
if (hudCodeGoEl) hudCodeGoEl.addEventListener('click', hudCodeGo);
const hudExportEl = document.getElementById('hud-editor-export'),
    hudImportEl = document.getElementById('hud-editor-import');
if (hudExportEl) hudExportEl.addEventListener('click', () => hudCodeOpen('export'));
if (hudImportEl) hudImportEl.addEventListener('click', () => hudCodeOpen('import'));

function hudDraftEntry(id) {
    if (!hudEditDraft[id]) hudEditDraft[id] = { x: 0, y: 0, s: 1 };
    return hudEditDraft[id];
}

function refreshHudEditorUI() {
    const c = HUD_CONTROLS.find((k) => k.id === hudEditSelectedId);
    for (const k of HUD_CONTROLS) {
        if (k.scaleTarget) k.scaleTarget.classList.toggle('hud-edit-selected', k === c);
    }
    if (!c) {
        hudEditorSelectedEl.textContent = '動かしたいボタンをドラッグしてください';
        hudEditorSelectedEl.classList.add('none');
        hudEditorSizeEl.disabled = true;
        hudEditorSizeValueEl.textContent = '—';
        hudEditorResetOneEl.disabled = true;
        return;
    }
    const s = getHudScale(c.id);
    hudEditorSelectedEl.textContent = c.name;
    hudEditorSelectedEl.classList.remove('none');
    hudEditorSizeEl.disabled = false;
    hudEditorSizeEl.value = String(s);
    hudEditorSizeValueEl.textContent = Math.round(s * 100) + '%';
    hudEditorResetOneEl.disabled = false;
}

function openHudEditor() {
    if (!hudEditorOverlayEl) return;

    joyReset();
    if (typeof joystickKnob !== 'undefined' && joystickKnob) {
        joystickKnob.style.left = '33px';
        joystickKnob.style.top = '33px';
    }
    if (settingsOverlayEl) settingsOverlayEl.classList.remove('active');
    hudEditDraft = JSON.parse(JSON.stringify(hudLayout));
    hudEditSelectedId = null;
    if (typeof layoutUnderSlotBar === 'function') layoutUnderSlotBar();
    hudCodeClose();
    document.body.classList.add('hud-editing');
    for (const c of HUD_CONTROLS) if (c.scaleTarget) c.scaleTarget.classList.add('hud-editable');
    hudEditorOverlayEl.classList.add('active');
    applyHudLayout();
    refreshHudEditorUI();
}

function closeHudEditor(save) {
    if (!hudEditorOverlayEl || !hudEditorOverlayEl.classList.contains('active')) return;
    if (save) {
        hudLayout = sanitizeHudLayout(hudEditDraft);
        saveHudLayout();
    }
    hudEditDraft = null;
    hudEditSelectedId = null;
    hudDrag = null;
    hudCodeClose();
    hudEditorOverlayEl.classList.remove('active', 'dragging');
    document.body.classList.remove('hud-editing');
    for (const c of HUD_CONTROLS)
        if (c.scaleTarget) c.scaleTarget.classList.remove('hud-editable', 'hud-edit-selected');
    applyHudLayout();
    if (settingsOverlayEl) settingsOverlayEl.classList.add('active');
}

function hudControlAt(x, y) {
    const PAD = 10;
    let best = null,
        bestArea = Infinity;
    for (const c of HUD_CONTROLS) {
        if (!c.scaleTarget) continue;
        const r = c.scaleTarget.getBoundingClientRect();
        if (r.width === 0) continue;
        if (x < r.left - PAD || x > r.right + PAD || y < r.top - PAD || y > r.bottom + PAD) continue;
        const area = r.width * r.height;
        if (area < bestArea) {
            best = c;
            bestArea = area;
        }
    }
    return best;
}
if (hudEditorOverlayEl) {
    hudEditorOverlayEl.addEventListener('pointerdown', (e) => {
        if (hudEditorToolbarEl.contains(e.target)) return;
        e.preventDefault();
        const c = hudControlAt(e.clientX, e.clientY);
        if (!c) {
            hudEditSelectedId = null;
            refreshHudEditorUI();
            return;
        }
        hudEditSelectedId = c.id;
        const v = hudDraftEntry(c.id);
        hudDrag = { pointerId: e.pointerId, id: c.id, startX: e.clientX, startY: e.clientY, baseX: v.x, baseY: v.y };
        try {
            hudEditorOverlayEl.setPointerCapture(e.pointerId);
        } catch (err) {}
        refreshHudEditorUI();
    });
    hudEditorOverlayEl.addEventListener('pointermove', (e) => {
        if (!hudDrag || e.pointerId !== hudDrag.pointerId) return;
        e.preventDefault();
        const dx = e.clientX - hudDrag.startX,
            dy = e.clientY - hudDrag.startY;
        if (!hudEditorOverlayEl.classList.contains('dragging') && Math.hypot(dx, dy) > 4) {
            hudEditorOverlayEl.classList.add('dragging');
        }
        const v = hudDraftEntry(hudDrag.id);
        v.x = Math.round(hudDrag.baseX + dx);
        v.y = Math.round(hudDrag.baseY + dy);
        applyHudControl(HUD_CONTROLS.find((k) => k.id === hudDrag.id));
    });
    const endDrag = (e) => {
        if (!hudDrag || e.pointerId !== hudDrag.pointerId) return;

        const c = HUD_CONTROLS.find((k) => k.id === hudDrag.id);
        if (c && c.move && c.move.style.translate) {
            const parts = c.move.style.translate.split(' ').map(parseFloat);
            const v = hudDraftEntry(c.id);
            if (isFinite(parts[0])) v.x = Math.round(parts[0]);
            v.y = isFinite(parts[1]) ? Math.round(parts[1]) : 0;
        }
        hudDrag = null;
        hudEditorOverlayEl.classList.remove('dragging');
    };
    hudEditorOverlayEl.addEventListener('pointerup', endDrag);
    hudEditorOverlayEl.addEventListener('pointercancel', endDrag);
}
if (hudEditorSizeEl) {
    hudEditorSizeEl.addEventListener('input', () => {
        if (!hudEditSelectedId) return;
        const v = hudDraftEntry(hudEditSelectedId);
        v.s = Math.max(HUD_SCALE_MIN, Math.min(HUD_SCALE_MAX, parseFloat(hudEditorSizeEl.value) || 1));
        hudEditorSizeValueEl.textContent = Math.round(v.s * 100) + '%';
        applyHudControl(HUD_CONTROLS.find((k) => k.id === hudEditSelectedId));
    });
}
if (hudEditorResetOneEl)
    hudEditorResetOneEl.addEventListener('click', () => {
        if (!hudEditSelectedId) return;
        delete hudEditDraft[hudEditSelectedId];
        applyHudControl(HUD_CONTROLS.find((k) => k.id === hudEditSelectedId));
        refreshHudEditorUI();
    });
if (hudEditorResetAllEl)
    hudEditorResetAllEl.addEventListener('click', () => {
        hudEditDraft = {};
        applyHudLayout();
        refreshHudEditorUI();
    });
if (hudEditorCancelEl) hudEditorCancelEl.addEventListener('click', () => closeHudEditor(false));
if (hudEditorSaveEl) hudEditorSaveEl.addEventListener('click', () => closeHudEditor(true));
if (hudEditorFlipEl)
    hudEditorFlipEl.addEventListener('click', () => {
        const bottom = hudEditorToolbarEl.classList.toggle('at-bottom');
        hudEditorFlipEl.textContent = bottom ? 'パネルを上へ' : 'パネルを下へ';
    });
