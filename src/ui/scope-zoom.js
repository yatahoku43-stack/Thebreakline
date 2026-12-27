// ===== スナイパーの倍率(ロードアウト画面で選ぶ)。覗く速さと威力は同じ =====
const SCOPE_ZOOMS = [4, 7, 10];
const SCOPE_ZOOM_KEY = 'breakline_scope_zoom_v1';
var scopeZoom = (() => {
    try {
        const v = +localStorage.getItem(SCOPE_ZOOM_KEY);
        return SCOPE_ZOOMS.includes(v) ? v : 10;
    } catch (e) {
        return 10;
    }
})();
function scopeFovNow() {
    if (scopeZoom === 10) return SCOPE_FOV;
    return THREE.MathUtils.radToDeg(
        2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(DEFAULT_CAMERA_FOV) / 2) / scopeZoom)
    );
}
function setScopeZoom(z) {
    if (!SCOPE_ZOOMS.includes(+z)) return;
    scopeZoom = +z;
    try {
        localStorage.setItem(SCOPE_ZOOM_KEY, String(scopeZoom));
    } catch (e) {}
    updateScopeMagText();
}
function updateScopeMagText() {
    const el = document.querySelector('#sniper-scope .ss-mag');
    if (el) el.textContent = scopeZoom.toFixed(1) + '×';
}
// 倍率が低いほど画面の中の動きは遅く見えるので、その分だけ視点を速くする(10倍=今までのまま)
function scopeLookMult() {
    if (scopeZoom === 10 || !state.adsActive || !isSniperHeldNow()) return 1;
    return Math.pow(10 / scopeZoom, 0.35);
}
