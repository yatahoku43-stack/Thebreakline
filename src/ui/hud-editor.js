const HUD_LAYOUT_STORAGE_KEY = 'hudLayout';
const HUD_SCALE_MIN = 0.6,
    HUD_SCALE_MAX = 1.8;
const HUD_CONTROLS = [
    { id: 'joystick', name: '移動スティック', moveEl: 'joystick-zone', scaleEl: 'joystick-base' },
    { id: 'fire', name: '発射', moveEl: 'fire-btn' },
    { id: 'ads', name: '覗き込み(ADS)', moveEl: 'ads-btn' },
    { id: 'reload', name: 'リロード', moveEl: 'reload-btn' },
    { id: 'selector', name: 'セミ/フルオート切替', moveEl: 'selector-btn' },
    { id: 'jump', name: 'ジャンプ', moveEl: 'jump-btn' },
    { id: 'slide', name: 'スライド/しゃがみ', moveEl: 'slide-btn' },
    { id: 'view', name: '視点切替', moveEl: 'view-toggle-btn' },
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
let hudLayout = (() => {
    try {
        return sanitizeHudLayout(JSON.parse(localStorage.getItem(HUD_LAYOUT_STORAGE_KEY) || '{}'));
    } catch (e) {
        return {};
    }
})();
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
    c.move.style.translate = v.x || v.y ? `${v.x}px ${v.y}px` : '';
    const r = c.scaleTarget.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    const W = window.innerWidth,
        H = window.innerHeight;
    let fx = 0,
        fy = 0;
    if (r.left < 0) fx = -r.left;
    else if (r.right > W) fx = W - r.right;
    if (r.top < 0) fy = -r.top;
    else if (r.bottom > H) fy = H - r.bottom;
    if (fx || fy) c.move.style.translate = `${v.x + fx}px ${v.y + fy}px`;
}
function applyHudLayout() {
    for (const c of HUD_CONTROLS) applyHudControl(c);
}
function saveHudLayout() {
    try {
        localStorage.setItem(HUD_LAYOUT_STORAGE_KEY, JSON.stringify(hudLayout));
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
const settingsHudLayoutRowEl = document.getElementById('settings-hud-layout-row');
const settingsHudLayoutBtnEl = document.getElementById('settings-hud-layout-btn');
let hudEditSelectedId = null;
let hudDrag = null;

const HUD_CODE_PREFIX = 'BLH1-';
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
    if (code.indexOf(HUD_CODE_PREFIX) !== 0) return null;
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
        return sanitizeHudLayout(raw);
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

if (settingsHudLayoutRowEl && !isMobileDevice()) settingsHudLayoutRowEl.style.display = 'none';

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

    state.moveForward = 0;
    state.moveRight = 0;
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
if (settingsHudLayoutBtnEl)
    settingsHudLayoutBtnEl.addEventListener('click', (e) => {
        e.preventDefault();
        openHudEditor();
    });
