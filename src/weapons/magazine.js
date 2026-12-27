const RELOAD_PHASE_DURATIONS = {
    tilt_in: 0.15,
    mag_reach: 0.3,
    mag_out: 0.3,
    mag_swap: 0.3,
    mag_in: 0.5,
    slide_rack: 0.55,
    tilt_out: 0.18,
};

const RIFLE_RELOAD_PHASE_DURATIONS = {
    tilt_in: 0.24,
    mag_reach: 0.45,

    mag_release: 0.2,

    mag_out: 0.45,
    mag_swap: 0.3,

    mag_in: 0.76,
    mag_seat: 0.28,
    tilt_out: 0.24,
};

const AR_RELOAD_PHASE_DURATIONS = {
    tilt_in: 0.08,
    mag_reach: 0.1,
    mag_out: 0.55,
    mag_swap: 0.26,
    mag_in: 0.7,
    slide_rack: 1.3,
    tilt_out: 0.2,
};

const MAG_PULL_DISTANCE = { rifle: 0.52, glock: 1.1, ar: 0.95 };

// ---- マガジン交換の動き ----
// 外したマガジンは手から落とし、手がいったん腰のほうへ下がって新しいマガジンを出し、
// 銃のマガジン穴の真下で位置を合わせてから、ぐっと押し込む。
// (前は予備マガジンを手に持ったまま穴から離れた所で揺らして、最後に銃のマガジンが一瞬で現れてくっついて見えていた。
//  今は外した時と同じ銃のマガジンを、外した時の道筋を逆にたどって差し込むので、手とマガジンがずっと一緒に動く)
function reloadMagInTime(pr) {
    if (pr < 0.58) return 0.86 * easeInOutQuad(pr / 0.58); // 穴の下まで運ぶ
    if (pr < 0.72) return 0.86 + 0.02 * ((pr - 0.58) / 0.14); // 位置を合わせる(ちょっと止まる)
    const q = (pr - 0.72) / 0.28;
    return 0.88 + 0.12 * q * q * q; // 一気に押し込む
}
function reloadMagInFraction(pr, isSniper) {
    // 0 = 外した位置 / 1 = 差し込み終わり(手の動きと同じ割合)
    if (!isSniper) return reloadMagInTime(pr);
    if (pr < RIFLE_MAG_IN_ALIGN_END) return 0.7 * poseMixEase(pr / RIFLE_MAG_IN_ALIGN_END);
    const q = (pr - RIFLE_MAG_IN_ALIGN_END) / (1 - RIFLE_MAG_IN_ALIGN_END);
    return 0.7 + 0.3 * poseMixEase(q * q);
}
const _reloadSwapDipCache = new WeakMap();
function reloadSwapDipPose(P) {
    let d = _reloadSwapDipCache.get(P);
    if (!d) {
        const m = P.mag_pulled;
        d = Object.assign({}, m, {
            shoulderAngle: m.shoulderAngle + 0.32,
            elbowAngle: m.elbowAngle + 0.3,
            wristAngle: m.wristAngle - 0.15,
        });
        _reloadSwapDipCache.set(P, d);
    }
    return d;
}
function setMagScaleK(mag, k) {
    if (!mag) return;
    if (!mag.userData._origScale) mag.userData._origScale = mag.scale.clone();
    mag.scale.copy(mag.userData._origScale).multiplyScalar(k);
}
// 外した古いマガジンを手から離して落とす(見た目だけ。しばらくして消える)
const _droppedMags = [];
const _dmP = new THREE.Vector3(),
    _dmQ = new THREE.Quaternion(),
    _dmS = new THREE.Vector3();
function spawnDroppedMag(src) {
    if (!src) return;
    try {
        src.updateWorldMatrix(true, false);
        const c = src.clone(true);
        c.userData = {};
        c.visible = true;
        c.traverse((o) => {
            o.raycast = () => {};
            o.frustumCulled = false;
            if (o.userData) o.userData.noMerge = true;
        });
        src.matrixWorld.decompose(_dmP, _dmQ, _dmS);
        c.position.copy(_dmP);
        c.quaternion.copy(_dmQ);
        c.scale.copy(_dmS);
        scene.add(c);
        _droppedMags.push({
            m: c,
            v: new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.5, (Math.random() - 0.5) * 0.4),
            w: new THREE.Vector3(Math.random() * 6 - 3, Math.random() * 4 - 2, Math.random() * 6 - 3),
            t: 0,
            rest: 0,
            floor: player.position.y + 0.03,
        });
        if (_droppedMags.length === 1) requestAnimationFrame(tickDroppedMags);
    } catch (e) {}
}
let _dmLast = 0;
function tickDroppedMags(now) {
    const dt = Math.min(0.05, _dmLast ? (now - _dmLast) / 1000 : 0.016);
    _dmLast = now;
    for (let i = _droppedMags.length - 1; i >= 0; i--) {
        const d = _droppedMags[i];
        d.t += dt;
        if (d.t < 0.9 && d.rest === 0) {
            d.v.y -= 9.8 * dt;
            d.m.position.addScaledVector(d.v, dt);
            d.m.rotation.x += d.w.x * dt;
            d.m.rotation.y += d.w.y * dt;
            d.m.rotation.z += d.w.z * dt;
            if (d.m.position.y <= d.floor) {
                d.m.position.y = d.floor;
                d.rest = d.t;
            }
        } else if (d.rest === 0) d.rest = d.t;
        if (d.t > 1.6) {
            scene.remove(d.m);
            _droppedMags.splice(i, 1);
        }
    }
    if (_droppedMags.length) requestAnimationFrame(tickDroppedMags);
    else _dmLast = 0;
}

const RIFLE_MAG_RELEASE_CLICK_P = 0.55;
const RIFLE_MAG_RELEASE_DROP = 0.07;
const RIFLE_MAG_SEAT_OVERSHOOT = 0.045;
const RIFLE_MAG_SEAT_CLICK_P = 0.4;
const RIFLE_MAG_IN_ALIGN_END = 0.5;

function getRifleMagReleaseDrop(p) {
    if (p <= RIFLE_MAG_RELEASE_CLICK_P) return 0;
    const q = Math.min(1, (p - RIFLE_MAG_RELEASE_CLICK_P) / (1 - RIFLE_MAG_RELEASE_CLICK_P));

    return RIFLE_MAG_RELEASE_DROP * (1 - (1 - q) * (1 - q));
}

function getRifleMagSeatY(p) {
    if (p >= RIFLE_MAG_SEAT_CLICK_P) return 0;
    const q = p / RIFLE_MAG_SEAT_CLICK_P;

    return RIFLE_MAG_SEAT_OVERSHOOT * (1 - q) * (1 - q);
}

let reloadGunTilt = 0;
// 一人称のリロード中は、少し下を向く(見た目だけ)。銃が画面の下にはみ出して、マガジンも手も見えなくなるので
let reloadViewDip = 0;
function reloadViewDipTarget() {
    if (!reloadAnim.active) return 0;
    const full = reloadAnim.isRifle || reloadAnim.isAR ? 0.42 : 0.3;
    switch (reloadAnim.phase) {
        case 'tilt_in':
            return full * (reloadAnim.progress || 0);
        case 'mag_reach':
        case 'mag_release':
        case 'mag_out':
        case 'mag_swap':
        case 'mag_in':
        case 'mag_seat':
            return full;
        case 'slide_rack':
            return full * 0.4;
        default:
            return 0;
    }
}
const RELOAD_GUN_TILT_MAX = 0.75;

const RELOAD_GUN_TILT_MAX_RIFLE = 0.22;

const SLIDE_GUN_TILT_MAX = 0.35;
const SLIDE_GUN_TILT_MAX_RIFLE = 0.16;

const SLIDE_GUN_TILT_MAX_FLARE = 0.7;
const SLIDE_GUN_TILT_SPEED = 8;

const spareMagModel = buildSpareMagazineModel();

const rifleSpareMagModel = buildRifleSpareMagazineModel();

const arSpareMagModel = buildARSpareMagazineModel();

const burstSpareMagModel = buildBurstSpareMagazineModel();

const dmrSpareMagModel = buildDmrSpareMagazineModel();

let arAutoFireActive = null;
