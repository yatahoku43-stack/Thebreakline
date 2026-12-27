// ---------- 盾のモデル ----------
const SHIELD_SCALE = 1.0;
const SHIELD_ARM_STRETCH = 1.0;

const SHIELD_W = 0.78,
    SHIELD_H = 1.16,
    SHIELD_T = 0.075;
const SHIELD_CURVE = 0.1;

const SHIELD_CONFIG = {
    durability: 500,
    moveSpeedMult: 0.9,
    drawDuration: 1.05,
    blockHalfAngle: 1.22,
    backHalfAngle: 1.05,
    bashDamage: 25,
    bashRange: 2.2,
    bashDuration: 0.55,
    bashHitTime: 0.2,
    bashCooldown: 0.75,

    bashOpenFrom: 0.1,
    bashOpenTo: 0.42,
};

// 原点は盾の中心、+Z=相手の側。横方向の反りは shdZ(サッチェルを貼る計算と同じ式)。中の透ける窓は、構えた時に照準が通る高さ
const SHD_WIN = { x: 0.235, y0: 0.055, y1: 0.305 },
    SHD_GRIP = { r: [-0.115, -0.15, -0.142], l: [0.15, -0.11, -0.142] };
function shdZ(x) {
    const t = x / SHIELD_W;
    return -SHIELD_CURVE * t * t * 4;
}
function shdHi(x) {
    const a = Math.abs(x);
    return a < 0.31 ? 0.58 : a < 0.355 ? 0.58 - ((a - 0.31) / 0.045) * 0.022 : 0.558 - ((a - 0.355) / 0.035) * 0.058;
}
function shdLo(x) {
    const a = Math.abs(x);
    return a < 0.27 ? -0.58 : a < 0.325 ? -0.58 + ((a - 0.27) / 0.055) * 0.04 : -0.54 + ((a - 0.325) / 0.065) * 0.64;
}
function shdPlate(xs, lo, hi, zb, zf) {
    // 反りに沿った板。zb〜zf は、反りの面からの厚み
    const o = [],
        q = (a, b, c, d) => o.push([a, b, c], [a, c, d]),
        N = xs.length - 1,
        p = (i, k, z) => {
            const x = xs[i];
            return [x, k ? hi(x) : lo(x), shdZ(x) + z];
        };
    for (let i = 0; i < N; i++) {
        q(p(i, 0, zf), p(i + 1, 0, zf), p(i + 1, 1, zf), p(i, 1, zf));
        q(p(i + 1, 0, zb), p(i, 0, zb), p(i, 1, zb), p(i + 1, 1, zb));
        q(p(i, 1, zf), p(i + 1, 1, zf), p(i + 1, 1, zb), p(i, 1, zb));
        q(p(i, 0, zb), p(i + 1, 0, zb), p(i + 1, 0, zf), p(i, 0, zf));
    }
    q(p(N, 0, zf), p(N, 0, zb), p(N, 1, zb), p(N, 1, zf));
    q(p(0, 0, zb), p(0, 0, zf), p(0, 1, zf), p(0, 1, zb));
    return triGeo(o);
}
function shdRing(pts, w, zb, zf, bv) {
    // 輪郭(左回り)に沿った、一段高い縁。角は面取り
    const n = pts.length,
        o = [],
        q = (a, b, c, d) => o.push([a, b, c], [a, c, d]),
        off = (i, k) => {
            const A = pts[(i + n - 1) % n],
                P = pts[i],
                C = pts[(i + 1) % n],
                u = Math.hypot(P[0] - A[0], P[1] - A[1]),
                v = Math.hypot(C[0] - P[0], C[1] - P[1]),
                n1 = [-(P[1] - A[1]) / u, (P[0] - A[0]) / u],
                n2 = [-(C[1] - P[1]) / v, (C[0] - P[0]) / v],
                m = [n1[0] + n2[0], n1[1] + n2[1]],
                d = 1 + n1[0] * n2[0] + n1[1] * n2[1];
            return [P[0] + (m[0] / d) * k, P[1] + (m[1] / d) * k];
        },
        V = (p, z) => [p[0], p[1], shdZ(p[0]) + z];
    for (let i = 0; i < n; i++) {
        const j = (i + 1) % n,
            a = pts[i],
            b = pts[j],
            a1 = off(i, bv),
            b1 = off(j, bv),
            a2 = off(i, w - bv),
            b2 = off(j, w - bv),
            a3 = off(i, w),
            b3 = off(j, w);
        q(V(a, zb), V(b, zb), V(b, zf - bv), V(a, zf - bv));
        q(V(a, zf - bv), V(b, zf - bv), V(b1, zf), V(a1, zf));
        q(V(a1, zf), V(b1, zf), V(b2, zf), V(a2, zf));
        q(V(a2, zf), V(b2, zf), V(b3, zf - bv), V(a3, zf - bv));
        q(V(a3, zf - bv), V(b3, zf - bv), V(b3, zb), V(a3, zb));
        q(V(a3, zb), V(b3, zb), V(b, zb), V(a, zb));
    }
    return triGeo(o);
}
function buildShieldModel() {
    const wrapper = new THREE.Group(),
        shield = new THREE.Group(),
        B = revBaker(),
        H = SHIELD_T / 2,
        W = SHD_WIN;
    wrapper.add(shield);
    const face = kcMat(0x1f232c, 0.6, 0.1, 0.2),
        rim = kcMat(0x2b303b, 0.52, 0.14, 0.28),
        frame = kcMat(0x15181f, 0.5, 0.14, 0.24),
        slab = kcMat(0x161920, 0.72, 0.06, 0.1),
        bolt = kcMat(0x7d8bab, 0.38, 0.35, 0.6),
        inner = kcMat(0x2b303a, 0.78, 0.05, 0.1),
        rib = kcMat(0x3a404d, 0.66, 0.08, 0.16),
        pad = kcMat(0x20242c, 0.9, 0.02, 0.04),
        grip = kcMat(0x14161b, 0.82, 0.04, 0.08);
    const span = (a, b, n) => {
            const o = [];
            for (let i = 0; i <= n; i++) o.push(a + ((b - a) * i) / n);
            return o;
        },
        c = (v) => () => v;
    // --- 板(窓の所だけ抜く)。裏は明るめの内張り
    const side = [0.235, 0.27, 0.31, 0.325, 0.355, 0.39],
        L = side
            .slice()
            .reverse()
            .map((x) => -x);
    for (const [xs, lo, hi] of [
        [L, shdLo, shdHi],
        [side, shdLo, shdHi],
        [span(-W.x, W.x, 8), shdLo, c(W.y0)],
        [span(-W.x, W.x, 8), c(W.y1), shdHi],
    ]) {
        B.add(face, shdPlate(xs, lo, hi, -H * 0.55, H));
        B.add(
            inner,
            shdPlate(
                xs,
                (x) => lo(x) + 0.012,
                (x) => hi(x) - 0.012,
                -H,
                -H * 0.5
            )
        );
    }
    // --- 太い縁
    const loop = [];
    for (const x of [0, 0.1, 0.2, 0.27, 0.325]) loop.push([x, shdLo(x)]);
    loop.push([0.39, shdLo(0.39)], [0.39, shdHi(0.39)]);
    for (const x of [0.355, 0.31, 0.2, 0.1, 0]) loop.push([x, shdHi(x)]);
    const all = loop.concat(
        loop
            .slice(1, -1)
            .reverse()
            .map((p) => [-p[0], p[1]])
    );
    B.add(rim, shdRing(all, 0.052, -H - 0.01, H + 0.026, 0.01));
    // --- 窓の枠(表と裏)・ガラス
    const box = (x, y0, y1, k) => [
            [-x + k, y0],
            [-x / 2, y0],
            [0, y0],
            [x / 2, y0],
            [x - k, y0],
            [x, y0 + k],
            [x, y1 - k],
            [x - k, y1],
            [x / 2, y1],
            [0, y1],
            [-x / 2, y1],
            [-x + k, y1],
            [-x, y1 - k],
            [-x, y0 + k],
        ],
        g = 0.046;
    B.add(frame, shdRing(box(W.x + g, W.y0 - g, W.y1 + g, 0.026), g + 0.008, H - 0.002, H + 0.036, 0.009));
    B.add(rib, shdRing(box(W.x + 0.03, W.y0 - 0.03, W.y1 + 0.03, 0.018), 0.036, -H - 0.016, -H + 0.004, 0.004));
    // --- 横帯と六角ボルト(上下3個ずつ)・窓の下の板
    for (const y of [W.y1 + g + 0.052, W.y0 - g - 0.052]) {
        B.add(frame, shdPlate(span(-0.3, 0.3, 8), c(y - 0.03), c(y + 0.03), H - 0.002, H + 0.016));
        for (const x of [-0.205, 0, 0.205]) {
            const h = new THREE.CylinderGeometry(0.0195, 0.0225, 0.02, 6);
            B.add(bolt, h, [x, y, shdZ(x) + H + 0.025], [Math.PI / 2, 0, 0]);
            const d = new THREE.CylinderGeometry(0.009, 0.009, 0.006, 6);
            B.add(frame, d, [x, y, shdZ(x) + H + 0.036], [Math.PI / 2, 0, 0]);
        }
    }
    B.add(slab, shdPlate(span(-0.255, 0.255, 8), c(-0.4), c(-0.165), H - 0.002, H + 0.007));
    // --- 裏: 縦の補強・腕を当てる板・右手の縦の握り・左手の握り
    for (const x of [-0.3, 0.3]) B.add(rib, shdPlate([x - 0.02, x + 0.02], c(-0.44), c(0.42), -H - 0.016, -H + 0.002));
    for (const y of [-0.3, -0.425])
        B.add(rib, shdPlate(span(-0.285, 0.285, 8), c(y - 0.018), c(y + 0.018), -H - 0.014, -H + 0.002));
    B.add(pad, shdPlate(span(-0.215, 0.215, 6), c(-0.262), c(-0.04), -H - 0.026, -H + 0.002));
    for (const p of [SHD_GRIP.r, SHD_GRIP.l]) {
        const z = shdZ(p[0]) - H;
        B.add(grip, new THREE.CylinderGeometry(0.0165, 0.0165, 0.15, 8), p);
        for (const s of [-1, 1]) {
            B.add(rib, new THREE.BoxGeometry(0.036, 0.022, z - p[2] + 0.03), [
                p[0],
                p[1] + s * 0.082,
                (z + p[2]) / 2 - 0.006,
            ]);
            B.add(
                bolt,
                new THREE.CylinderGeometry(0.009, 0.009, 0.006, 6),
                [p[0], p[1] + s * 0.082, p[2] - 0.024],
                [Math.PI / 2, 0, 0]
            );
        }
    }
    B.to(shield);
    const glass = new THREE.Mesh(
        shdPlate(span(-W.x - 0.004, W.x + 0.004, 8), c(W.y0 - 0.004), c(W.y1 + 0.004), -0.006, 0.01),
        new THREE.MeshStandardMaterial({
            color: 0x8b95b8,
            roughness: 0.1,
            metalness: 0.0,
            transparent: true,
            opacity: 0.24,
            depthWrite: false,
        })
    );
    glass.geometry.computeVertexNormals();
    shield.add(glass);
    wrapper.userData = {
        isShield: true,
        isHd: 'shield',
        rightHanded: true,
        ownViewRig: true,
        isKnife: false,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        body: shield,
        gun: { swinging: false, swingT: 0, hitDone: false, cooldownLeft: 0 },
        shieldGroup: shield,
        glassMesh: glass,
    };
    return wrapper;
}

const shieldState = {
    durability: SHIELD_CONFIG.durability,
    broken: false,
    bashing: false,
    bashT: 0,
    bashProgress: 0,
    bashHitDone: false,
    bashCooldownLeft: 0,
    lastBlockFlash: 0,
};
function isShieldHeldNow() {
    return isHolding('shield');
}

function hasShieldEquipped() {
    return currentLoadout && currentLoadout.melee === 'shield';
}

function isShieldGuardingFront() {
    if (!isShieldHeldNow() || shieldState.broken) return false;
    if (equipAnim.state !== 'idle') return false;
    if (shieldState.bashing) {
        const p = shieldState.bashProgress;
        if (p >= SHIELD_CONFIG.bashOpenFrom && p <= SHIELD_CONFIG.bashOpenTo) return false;
    }
    return true;
}

function isShieldGuardingBack() {
    return hasShieldEquipped() && !isShieldHeldNow() && !shieldState.broken;
}

function updateShieldUI() {
    const bar = document.getElementById('shield-bar');
    const label = document.getElementById('shield-bar-label');
    if (!bar || !label) return;
    const show = hasShieldEquipped();
    bar.classList.toggle('shown', show);
    label.classList.toggle('shown', show);
    if (!show) return;
    const ratio = Math.max(0, shieldState.durability / SHIELD_CONFIG.durability);
    const fill = document.getElementById('shield-bar-fill');
    if (fill) fill.style.width = (ratio * 100).toFixed(1) + '%';
    bar.classList.toggle('low', !shieldState.broken && ratio <= 0.3);
    bar.classList.toggle('broken', shieldState.broken);
    bar.classList.toggle('stowed', !isShieldHeldNow());
    const where = shieldState.broken ? '破損' : isShieldHeldNow() ? '構え' : '背負い';
    label.textContent = 'SHIELD ' + Math.ceil(shieldState.durability) + ' / ' + SHIELD_CONFIG.durability + '  ' + where;
}
function resetShieldState() {
    shieldState.durability = SHIELD_CONFIG.durability;
    shieldState.broken = false;
    shieldState.bashing = false;
    shieldState.bashT = 0;
    shieldState.bashProgress = 0;
    shieldState.bashHitDone = false;
    shieldState.bashCooldownLeft = 0;
    updateShieldUI();
}
