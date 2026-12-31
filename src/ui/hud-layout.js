function layoutUnderSlotBar() {
    const bar = document.getElementById('slot-bar');
    if (!bar) return;
    let top = bar.offsetTop,
        h = bar.offsetHeight;
    if (!h) {
        const prev = bar.style.display;
        bar.style.setProperty('display', 'flex', 'important');
        top = bar.offsetTop;
        h = bar.offsetHeight;
        bar.style.removeProperty('display');
        bar.style.display = prev;
    }
    const quickBar = document.getElementById('quick-bar');
    if (quickBar && h) {
        const t = Math.round(top + h + (document.body.classList.contains('pad') ? 14 * padK() : 14)) + 'px';
        if (quickBar.style.top !== t) {
            quickBar.style.top = t;
            if (typeof applyHudLayout === 'function') applyHudLayout();
        }
    }
}
layoutUnderSlotBar();

requestAnimationFrame(layoutUnderSlotBar);
setTimeout(layoutUnderSlotBar, 300);
window.addEventListener('resize', layoutUnderSlotBar);

// 6文字(先頭は英字)。位置が届くたびに毎回ついてくるので短くしてある。約470億通りあるので、同じ場所の人とは実質かぶらない
const localPlayerId = (() => {
    const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let s = c[(Math.random() * 52) | 0];
    while (s.length < 6) s += c[(Math.random() * 62) | 0];
    return s;
})();
