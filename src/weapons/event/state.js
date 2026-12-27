// ---------- 状態 ----------
const cht = {
    hold: false,
    acc: 0,
    spin: 0,
    heat: 0,
    over: false,
    pend: {},
    flushT: 0,
    burn: {},
    cd: {},
    wallUntil: 0,
    wallKey: '',
    godKey: '',
    godUntil: 0,
    lock: null,
    lockT: 0,
    last: 0,
    rel: -1,
    evT: 0,
    sndT: 0,
    uiT: '',
    shot: 0,
    blinkT: 0,
};
function chtHeld() {
    const g = player.userData.heldGun;
    return (g && g.userData.isCheat) || null;
}
function chtGunKind() {
    const k = chtHeld();
    return k && WEAPON_SPREAD[k] ? k : null;
}
function chtSpeedMult() {
    const k = chtHeld(),
        n = performance.now() < vtS.slowUntil ? VT_NAIL.slowMul : 1;
    return n * (k ? CHT[k].speed * (chtBase(k) === 'minigun' && cht.spin > 0.3 ? 0.8 : 1) : 1);
} // n: 釘を踏んだ
