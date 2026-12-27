const REVOLVER_CONFIG = {
    fireCooldown: 0.4,
    fanCooldown: 0.15,
    reloadLoaded: 1.8,
    reloadEmpty: 1.16,
    moveSpeedMult: 0.95,
    reserveAmmo: 36,
};

function revEaseOutCubic(t) {
    const x = 1 - t;
    return 1 - x * x * x;
}
const REVOLVER_STEP_ANGLE = (Math.PI * 2) / REVOLVER_CHAMBERS;

function isRevolverHeldNow() {
    return isHolding('revolver');
}

// ---------- リボルバーの動き ----------
// 銃を先に置いて、両手をIKで銃の部品に付ける(チート武器の poseCheat と同じ道具を使う)。動きは時刻つきの台本 REV_CLIPS
const REV_SND = {
    latch: [
        { n: 'bandpass', f0: 3400, f1: 2500, q: 4, d: 0.03, g: 0.75 },
        { f0: 980, f1: 620, w: 'triangle', d: 0.035, g: 0.2 },
        { n: 'bandpass', f0: 5200, q: 6, d: 0.02, g: 0.3, t: 0.022 },
    ],
    open: [
        { n: 'bandpass', f0: 1500, f1: 2800, q: 1.5, d: 0.1, a: 0.03, g: 0.3 },
        { n: 'bandpass', f0: 2100, f1: 1300, q: 2.6, d: 0.06, g: 0.95, t: 0.085 },
        { f0: 460, f1: 260, w: 'triangle', d: 0.08, g: 0.34, t: 0.085 },
        { f0: 3150, f1: 3100, d: 0.14, g: 0.05, t: 0.088 },
    ],
    eject: [
        { n: 'bandpass', f0: 2600, f1: 1500, q: 2, d: 0.05, g: 0.8 },
        { f0: 520, f1: 300, w: 'triangle', d: 0.06, g: 0.28 },
        { n: 'highpass', f0: 4200, d: 0.1, g: 0.34, t: 0.02 },
        { f0: 3900, f1: 3840, d: 0.2, g: 0.05, t: 0.03 },
        { f0: 4700, f1: 4650, d: 0.17, g: 0.05, t: 0.055 },
        { f0: 3450, f1: 3400, d: 0.22, g: 0.05, t: 0.08 },
    ],
    fall: [
        { f0: 4300, f1: 4240, d: 0.16, g: 0.08 },
        { f0: 3700, f1: 3650, d: 0.18, g: 0.08, t: 0.05 },
        { f0: 5100, f1: 5040, d: 0.13, g: 0.07, t: 0.09 },
        { f0: 4000, f1: 3950, d: 0.15, g: 0.05, t: 0.17 },
        { n: 'highpass', f0: 5200, d: 0.03, g: 0.2 },
    ],
    seat: [
        { n: 'bandpass', f0: 2700, f1: 1700, q: 3, d: 0.05, g: 0.9 },
        { f0: 560, f1: 320, w: 'triangle', d: 0.06, g: 0.32 },
        { n: 'bandpass', f0: 4300, q: 6, d: 0.03, g: 0.38, t: 0.025 },
    ],
    twist: [
        { n: 'bandpass', f0: 3900, f1: 3000, q: 5, d: 0.028, g: 0.62 },
        { n: 'bandpass', f0: 2300, q: 4, d: 0.035, g: 0.5, t: 0.045 },
    ],
    close: [
        { n: 'bandpass', f0: 1700, f1: 1000, q: 2, d: 0.075, g: 1.25 },
        { f0: 360, f1: 185, w: 'triangle', d: 0.1, g: 0.55 },
        { n: 'bandpass', f0: 4800, q: 5, d: 0.03, g: 0.42, t: 0.01 },
        { f0: 2850, f1: 2800, d: 0.13, g: 0.05 },
    ],
    tick: [
        { n: 'bandpass', f0: 3300, f1: 2500, q: 5, d: 0.022, g: 0.42 },
        { f0: 1100, f1: 800, w: 'triangle', d: 0.02, g: 0.09 },
    ],
    cock: [
        { n: 'bandpass', f0: 2500, f1: 1800, q: 4, d: 0.03, g: 0.42 },
        { n: 'bandpass', f0: 3600, q: 5, d: 0.025, g: 0.38, t: 0.04 },
    ],
    whirl: [{ n: 'bandpass', f0: 700, f1: 1100, q: 1.3, d: 0.2, a: 0.08, g: 0.3 }],
    cloth: [{ n: 'lowpass', f0: 900, f1: 420, d: 0.18, a: 0.06, g: 0.3 }],
    grip: [{ n: 'bandpass', f0: 700, f1: 420, q: 1.2, d: 0.06, g: 0.42 }],
};
function revSound(name, mesh, vol) {
    let v = vol === undefined ? 1 : vol;
    if (mesh && mesh !== player) {
        v *= 0.4 * (1 - mesh.position.distanceTo(player.position) / 14);
        if (v < 0.02) return;
    }
    try {
        chtSynth(REV_SND[name], v);
    } catch (e) {}
}
