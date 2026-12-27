// 近接武器の届く長さ(extend は、突き出した分だけ届く)。左右と上下は MELEE_TRACK
const MELEE_SWEEP_CONFIG = {
    knife: { reach: 2.0 },
    knifeThrust: { reach: 2.4, extend: true },
    sickle: { reach: 2.8, base: 0.45, pivotSide: -0.3, pivotUp: -0.2 },
    katana: { reach: 3.0 },
    chainsaw: { reach: 2.3 },
    fist: { reach: 1.9, extend: true },
    trowel: { reach: 2.3 },
};
for (const k in MELEE_SWEEP_CONFIG) MELEE_SWEEP_CONFIG[k].key = k;

const _mzAxisZ = new THREE.Vector3(0, 0, 1);
const _mFwd = new THREE.Vector3(),
    _mSide = new THREE.Vector3(),
    _mUp = new THREE.Vector3();
const _mDir = new THREE.Vector3(),
    _mPivot = new THREE.Vector3();

function meleeBasis(yaw, pitch) {
    _mFwd.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));

    _mSide.set(Math.cos(yaw), 0, -Math.sin(yaw));

    _mUp.crossVectors(_mFwd, _mSide).normalize();

    _mSide.crossVectors(_mUp, _mFwd).normalize();
}

function meleeBladeDir(th, tilt) {
    const c = Math.cos(th),
        s = Math.sin(th);

    _mDir.set(0, 0, 0).addScaledVector(_mFwd, c).addScaledVector(_mSide, s);

    const ct = Math.cos(tilt),
        st = Math.sin(tilt);

    _mDir
        .set(0, 0, 0)
        .addScaledVector(_mFwd, c)
        .addScaledVector(_mSide, s * ct)
        .addScaledVector(_mUp, -s * st);

    _mDir.addScaledVector(_mUp, -Math.sin(tilt) * 0.55 * Math.cos(th));
    return _mDir.normalize();
}

function meleePivot(yaw, pitch, cfg, outVec) {
    outVec.set(player.position.x, player.position.y + EYE_HEIGHT, player.position.z);
    outVec.addScaledVector(_mSide, -cfg.pivotSide);
    outVec.addScaledVector(_mUp, cfg.pivotUp);
    return outVec;
}

function meleeSweepStep(st, cfg, stage, curP, onHit) {
    const T = MELEE_TRACK[cfg.key][stage % MELEE_TRACK[cfg.key].length],
        from = st.prevP;
    st.prevP = curP;
    return meleeTrackSweep(
        st,
        T,
        from,
        curP,
        cfg.extend ? cfg.reach * Math.min(1, Math.max(0.25, (curP - 0.2) / 0.3)) : cfg.reach,
        onHit
    );
}

const _mTmpPos = new THREE.Vector3();
function meleeAnyTargetNear(radius) {
    const ex = player.position.x,
        ey = player.position.y + EYE_HEIGHT,
        ez = player.position.z;
    const r2 = (radius + 0.6) * (radius + 0.6);
    for (const arr of [dummyHitMeshes, remoteHitMeshes]) {
        for (let i = 0; i < arr.length; i++) {
            arr[i].getWorldPosition(_mTmpPos);
            const dx = _mTmpPos.x - ex,
                dy = _mTmpPos.y - ey,
                dz = _mTmpPos.z - ez;
            if (dx * dx + dy * dy + dz * dz <= r2) return true;
        }
    }
    return false;
}

const _mSegD = new THREE.Vector3(),
    _mSegP = new THREE.Vector3();
function meleeSegmentNearAnyTarget(a, b) {
    _mSegD.copy(b).sub(a);
    const len2 = _mSegD.lengthSq();
    const list = _mHitList();
    for (let i = 0; i < list.length; i++) {
        const m = list[i];
        m.getWorldPosition(_mTmpPos);

        let u =
            len2 < 1e-9
                ? 0
                : ((_mTmpPos.x - a.x) * _mSegD.x + (_mTmpPos.y - a.y) * _mSegD.y + (_mTmpPos.z - a.z) * _mSegD.z) /
                  len2;
        u = u < 0 ? 0 : u > 1 ? 1 : u;
        _mSegP.set(a.x + _mSegD.x * u, a.y + _mSegD.y * u, a.z + _mSegD.z * u);
        const r = m.userData.hitPart === 'head' ? 0.45 : 0.48;
        const dx = _mSegP.x - _mTmpPos.x,
            dy = _mSegP.y - _mTmpPos.y,
            dz = _mSegP.z - _mTmpPos.z;
        if (dx * dx + dy * dy + dz * dz <= r * r) return true;
    }
    return false;
}

function meleeSegmentTarget(a, b) {
    if (!meleeSegmentNearAnyTarget(a, b)) return null;
    const seg = _mSegTmp.copy(b).sub(a);
    const dist = seg.length();
    if (dist < 1e-6) return null;
    raycaster.set(a, seg.multiplyScalar(1 / dist));
    raycaster.far = dist;
    const targetHits = raycaster.intersectObjects(_mHitList(), false);
    raycaster.far = Infinity;
    for (const hit of targetHits) {
        let res = null;
        if (hit.object.userData.remoteId) {
            const entry = remotePlayers[hit.object.userData.remoteId];
            if (!entry || entry.isDown) continue;
            if (entry.remoteGameMode !== gameMode) continue;
            if (isTeammate(hit.object.userData.remoteId)) continue;
            res = {
                kind: 'player',
                remoteId: hit.object.userData.remoteId,
                part: hit.object.userData.hitPart,
                distance: hit.distance,
                point: hit.point,
            };
        } else {
            const dummy = hit.object.userData.dummyRoot;
            if (!dummy || dummy.userData.respawnTimer > 0) continue;
            res = { kind: 'dummy', dummy, part: hit.object.userData.hitPart, distance: hit.distance, point: hit.point };
        }

        if (meleeBlockedByWall(hit.point)) continue;
        return res;
    }
    return null;
}
const _mSegTmp = new THREE.Vector3();

let _mHitListCache = null;
function _mHitList() {
    const dN = dummyHitMeshes.length,
        rN = remoteHitMeshes.length;
    let stale = !_mHitListCache || _mHitListCache.length !== dN + rN;
    if (!stale) {
        for (let i = 0; i < dN; i++)
            if (_mHitListCache[i] !== dummyHitMeshes[i]) {
                stale = true;
                break;
            }
        if (!stale)
            for (let i = 0; i < rN; i++)
                if (_mHitListCache[dN + i] !== remoteHitMeshes[i]) {
                    stale = true;
                    break;
                }
    }
    if (stale) _mHitListCache = dummyHitMeshes.concat(remoteHitMeshes);
    return _mHitListCache;
}

const _mEye = new THREE.Vector3(),
    _mToPt = new THREE.Vector3();
function meleeBlockedByWall(point) {
    _mEye.set(player.position.x, player.position.y + EYE_HEIGHT, player.position.z);
    _mToPt.copy(point).sub(_mEye);
    const d = _mToPt.length();
    if (d < 0.05) return false;
    raycaster.set(_mEye, _mToPt.multiplyScalar(1 / d));
    raycaster.far = d - 0.05;
    const wallHits = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.far = Infinity;
    return wallHits.length > 0;
}

// ===== 近接武器の当たり: 目に見える刃の通り道 =====
// 刃の真ん中と先が、目から見てどちらにあるか(振っている間だけ)。1行 = [進み具合0〜1, 真ん中の左右, 上下, 先の左右, 上下](ラジアン。左が正・上が正)。
// 実際の動き(台本)を60コマで測った値なので、振りの動きを変えたら測り直す
const MELEE_TRACK = {
    knife: [
        [
            [0.36, -0.82, -0.29, -0.72, 0.12],
            [0.4, -0.69, -0.35, -0.59, 0.04],
            [0.44, -0.48, -0.43, -0.39, -0.09],
            [0.48, -0.19, -0.52, -0.1, -0.27],
            [0.52, 0.2, -0.68, 0.31, -0.47],
            [0.56, 0.5, -0.77, 0.61, -0.59],
            [0.6, 0.64, -0.8, 0.75, -0.64],
            [0.63, 0.68, -0.81, 0.79, -0.66],
        ],
        [
            [0.36, 0.87, -0.75, 1.03, -0.48],
            [0.4, 0.71, -0.73, 0.86, -0.47],
            [0.44, 0.46, -0.69, 0.6, -0.45],
            [0.48, 0.13, -0.61, 0.23, -0.4],
            [0.52, -0.31, -0.55, -0.25, -0.36],
            [0.56, -0.62, -0.52, -0.59, -0.32],
            [0.6, -0.76, -0.5, -0.74, -0.3],
            [0.63, -0.8, -0.49, -0.79, -0.3],
        ],
    ],
    katana: [
        [
            [0.39, -1.07, 0.2, -1.1, 0.89],
            [0.42, -0.98, 0.17, -0.99, 0.83],
            [0.44, -0.85, 0.11, -0.83, 0.71],
            [0.47, -0.68, 0, -0.64, 0.52],
            [0.5, -0.47, -0.14, -0.44, 0.26],
            [0.53, -0.26, -0.33, -0.23, -0.05],
            [0.56, 0.07, -0.51, 0.11, -0.29],
            [0.58, 0.33, -0.61, 0.38, -0.42],
            [0.61, 0.48, -0.66, 0.53, -0.49],
        ],
        [
            [0.42, 1.02, -0.6, 1.15, -0.31],
            [0.44, 0.9, -0.6, 1.03, -0.32],
            [0.47, 0.71, -0.59, 0.84, -0.33],
            [0.5, 0.46, -0.57, 0.58, -0.33],
            [0.53, 0.15, -0.54, 0.24, -0.34],
            [0.56, -0.25, -0.49, -0.19, -0.3],
            [0.58, -0.54, -0.45, -0.49, -0.26],
            [0.61, -0.7, -0.43, -0.66, -0.23],
            [0.64, -0.77, -0.42, -0.74, -0.22],
        ],
        [
            [0.44, -0.72, -0.64, -0.71, -0.5],
            [0.47, -0.61, -0.63, -0.6, -0.48],
            [0.5, -0.45, -0.61, -0.44, -0.46],
            [0.53, -0.25, -0.58, -0.23, -0.42],
            [0.56, 0.03, -0.44, 0.06, -0.22],
            [0.58, 0.23, -0.28, 0.26, -0.01],
            [0.61, 0.35, -0.18, 0.37, 0.12],
            [0.64, 0.39, -0.13, 0.42, 0.18],
        ],
        [
            [0.42, 0.43, 0.96, 0.43, 1.35],
            [0.44, 0.34, 0.61, 0.34, 1.35],
            [0.47, 0.26, 0.27, 0.4, 1],
            [0.5, 0.17, 0, 0.26, 0.54],
            [0.53, 0.04, -0.26, 0.11, 0.06],
            [0.56, -0.14, -0.44, -0.09, -0.22],
            [0.58, -0.28, -0.53, -0.23, -0.34],
        ],
    ],
    sickle: [
        [
            [0.33, -1.4, -1.01, -1.3, -0.75],
            [0.37, -0.98, -0.97, -0.97, -0.7],
            [0.42, -0.6, -0.88, -0.64, -0.64],
            [0.46, -0.28, -0.84, -0.32, -0.62],
            [0.5, 0.08, -0.94, 0.06, -0.68],
            [0.54, 0.39, -0.99, 0.36, -0.72],
            [0.58, 0.58, -1.01, 0.53, -0.74],
            [0.62, 0.76, -1.04, 0.68, -0.76],
            [0.67, 0.88, -1.05, 0.78, -0.77],
        ],
        [
            [0.33, 0.64, -1.05, 0.52, -0.71],
            [0.37, 0.29, -0.96, 0.24, -0.66],
            [0.42, 0.02, -0.87, -0.02, -0.62],
            [0.46, -0.26, -0.86, -0.32, -0.63],
            [0.5, -0.71, -0.96, -0.76, -0.72],
            [0.54, -1.06, -1, -1.08, -0.76],
            [0.58, -1.27, -1.02, -1.26, -0.77],
            [0.62, -1.47, -1.03, -1.43, -0.78],
            [0.67, -1.59, -1.03, -1.53, -0.79],
        ],
        [
            [0.33, -1.76, -1.02, -1.59, -0.79],
            [0.37, -1.2, -1, -1.16, -0.74],
            [0.42, -0.68, -0.9, -0.73, -0.66],
            [0.46, -0.29, -0.83, -0.33, -0.61],
            [0.5, 0.14, -0.93, 0.12, -0.68],
            [0.54, 0.5, -0.98, 0.48, -0.72],
            [0.58, 0.75, -1.01, 0.71, -0.74],
            [0.62, 0.98, -1.04, 0.91, -0.76],
            [0.67, 1.13, -1.05, 1.04, -0.76],
        ],
    ],
    trowel: [
        [
            [0.4, -0.89, -0.55, -0.84, -0.35],
            [0.43, -0.77, -0.57, -0.72, -0.37],
            [0.47, -0.59, -0.6, -0.53, -0.39],
            [0.5, -0.34, -0.61, -0.28, -0.42],
            [0.53, 0.01, -0.65, 0.1, -0.47],
            [0.57, 0.42, -0.72, 0.52, -0.55],
            [0.6, 0.66, -0.74, 0.77, -0.58],
            [0.63, 0.78, -0.75, 0.9, -0.6],
            [0.67, 0.83, -0.75, 0.95, -0.6],
        ],
        [
            [0.4, 0.83, -0.72, 0.9, -0.51],
            [0.43, 0.67, -0.72, 0.74, -0.5],
            [0.47, 0.42, -0.7, 0.48, -0.48],
            [0.5, 0.08, -0.65, 0.13, -0.43],
            [0.53, -0.31, -0.6, -0.29, -0.4],
            [0.57, -0.66, -0.59, -0.66, -0.41],
            [0.6, -0.86, -0.58, -0.87, -0.41],
            [0.63, -0.96, -0.56, -0.98, -0.41],
            [0.67, -0.99, -0.56, -1.02, -0.41],
        ],
        [
            [0.4, -0.92, -0.38, -0.86, -0.13],
            [0.43, -0.81, -0.42, -0.75, -0.17],
            [0.47, -0.63, -0.47, -0.57, -0.23],
            [0.5, -0.38, -0.53, -0.31, -0.32],
            [0.53, -0.02, -0.62, 0.07, -0.44],
            [0.57, 0.39, -0.73, 0.5, -0.57],
            [0.6, 0.66, -0.78, 0.78, -0.64],
            [0.63, 0.8, -0.8, 0.94, -0.67],
            [0.67, 0.87, -0.81, 1, -0.68],
        ],
    ],
    chainsaw: [
        [
            [0.33, 0.28, -0.31, 0.43, 0.22],
            [0.37, 0.24, -0.35, 0.39, 0.14],
            [0.4, 0.17, -0.39, 0.31, 0.03],
            [0.43, 0.06, -0.46, 0.19, -0.14],
            [0.47, -0.08, -0.55, 0.02, -0.33],
            [0.5, -0.25, -0.62, -0.16, -0.44],
            [0.53, -0.36, -0.67, -0.27, -0.51],
            [0.57, -0.42, -0.69, -0.33, -0.54],
        ],
        [
            [0.33, -0.72, -0.26, -0.53, 0.26],
            [0.37, -0.63, -0.29, -0.45, 0.19],
            [0.4, -0.49, -0.35, -0.33, 0.06],
            [0.43, -0.3, -0.45, -0.16, -0.12],
            [0.47, -0.09, -0.57, 0.04, -0.33],
            [0.5, 0.08, -0.67, 0.22, -0.46],
            [0.53, 0.2, -0.73, 0.34, -0.53],
            [0.57, 0.26, -0.77, 0.41, -0.58],
        ],
    ],
    gunblade: [
        [
            [0.29, -0.98, 0.16, -0.95, 0.76],
            [0.33, -0.89, 0.11, -0.85, 0.67],
            [0.36, -0.71, 0, -0.66, 0.49],
            [0.4, -0.47, -0.18, -0.42, 0.2],
            [0.43, -0.16, -0.42, -0.13, -0.18],
            [0.47, 0.26, -0.59, 0.31, -0.39],
            [0.51, 0.48, -0.67, 0.54, -0.48],
            [0.54, 0.56, -0.69, 0.62, -0.52],
        ],
        [
            [0.29, 0.96, -0.64, 1.1, -0.35],
            [0.33, 0.87, -0.63, 1, -0.35],
            [0.36, 0.68, -0.62, 0.81, -0.35],
            [0.4, 0.39, -0.58, 0.51, -0.35],
            [0.43, 0, -0.53, 0.08, -0.34],
            [0.47, -0.5, -0.45, -0.45, -0.24],
            [0.51, -0.75, -0.4, -0.72, -0.19],
            [0.54, -0.84, -0.38, -0.81, -0.17],
        ],
        [
            [0.29, -2.07, 0.82, -2.82, 1.08],
            [0.33, -1.43, 0.92, -2.65, 1.24],
            [0.36, -0.46, 0.54, -0.46, 1.35],
            [0.4, -0.17, 0.07, -0.13, 0.67],
            [0.43, -0.08, -0.34, -0.05, -0.05],
            [0.47, -0.09, -0.6, -0.05, -0.39],
            [0.51, -0.09, -0.71, -0.05, -0.54],
            [0.54, -0.09, -0.74, -0.05, -0.59],
        ],
    ],
    fist: [
        [
            [0.33, -0.75, -0.6, -0.75, -0.45],
            [0.39, -0.52, -0.6, -0.52, -0.45],
            [0.44, -0.16, -0.6, -0.16, -0.45],
            [0.5, -0.03, -0.6, -0.03, -0.45],
            [0.64, 0, -0.6, 0, -0.45],
        ],
        [
            [0.33, 0.75, -0.6, 0.75, -0.45],
            [0.39, 0.52, -0.6, 0.52, -0.45],
            [0.44, 0.16, -0.6, 0.16, -0.45],
            [0.5, 0.03, -0.6, 0.03, -0.45],
            [0.64, 0, -0.6, 0, -0.45],
        ],
        [
            [0.33, -0.75, -0.6, -0.75, -0.45],
            [0.39, -0.52, -0.6, -0.52, -0.45],
            [0.44, -0.16, -0.6, -0.16, -0.45],
            [0.5, -0.03, -0.6, -0.03, -0.45],
            [0.64, 0, -0.6, 0, -0.45],
        ],
        [
            [0.33, 0.75, -0.6, 0.75, -0.45],
            [0.39, 0.52, -0.6, 0.52, -0.45],
            [0.44, 0.16, -0.6, 0.16, -0.45],
            [0.5, 0.03, -0.6, 0.03, -0.45],
            [0.64, 0, -0.6, 0, -0.45],
        ],
    ],
    knifeThrust: [
        [
            [0.19, -0.05, -0.5, 0, -0.32],
            [0.65, -0.05, -0.5, 0, -0.32],
        ],
    ],
    lance: [
        [
            [0, -0.05, -0.34, 0, -0.2],
            [1, -0.05, -0.34, 0, -0.2],
        ],
    ],
};
const _mtD = new THREE.Vector3(),
    _mtA = new THREE.Vector3(),
    _mtB = new THREE.Vector3(),
    _mtE = new THREE.Vector3(),
    _mtO = [0, 0, 0, 0];
function meleeTrackAt(T, p) {
    let i = 1;
    while (i < T.length - 1 && T[i][0] < p) i++;
    const a = T[i - 1],
        b = T[i],
        u = Math.max(0, Math.min(1, (p - a[0]) / Math.max(1e-6, b[0] - a[0])));
    for (let j = 0; j < 4; j++) _mtO[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * u;
    return _mtO;
}
// 頭に当たったことにするのは、頭を狙っている時だけ(刃が頭のそばを通っただけでは体)
function meleeAimPart(hit) {
    const h = hit.kind === 'player' ? remotePlayers[hit.remoteId].mesh.userData.head : hit.dummy.userData.headHit;
    if (!h) return 'body';
    h.getWorldPosition(_mtD).sub(_mtE).normalize();
    return _mtD.dot(_mFwd) > Math.cos(0.15) ? 'head' : 'body';
}
// from〜to の間に刃が通った所を、目から扇のように調べる。reach = 届く長さ
function meleeTrackSweep(st, T, from, to, reach, onHit) {
    from = Math.max(from, T[0][0]);
    to = Math.min(to, T[T.length - 1][0]);
    if (to < from || !meleeAnyTargetNear(reach + 1.0)) return false;
    _mtE.set(player.position.x, player.position.y + EYE_HEIGHT, player.position.z);
    let any = false;
    const a = meleeTrackAt(T, from),
        a0 = a[2],
        a1 = a[3],
        b = meleeTrackAt(T, to),
        n = Math.max(1, Math.min(40, Math.ceil((Math.abs(b[2] - a0) + Math.abs(b[3] - a1)) / 0.07)));
    for (let s = 0; s <= n; s++) {
        const o = meleeTrackAt(T, from + ((to - from) * s) / n),
            ma = o[0],
            me = o[1],
            ta = o[2],
            te = o[3],
            low = Math.abs(te) < 0.8;
        // 刃そのもの(真ん中と先)と、刃の先から狙いの高さまで(武器は画面の下寄りに持つので、同じ向きの相手には届く)
        for (let k = 0; k < (low ? 5 : 2); k++) {
            const az = k === 0 ? ma : ta,
                el = k === 0 ? me : te * (1 - (k - 1) / 3),
                c = Math.cos(el);
            _mtD.set(0, 0, 0)
                .addScaledVector(_mFwd, Math.cos(az) * c)
                .addScaledVector(_mSide, Math.sin(az) * c)
                .addScaledVector(_mUp, Math.sin(el));
            _mtA.copy(_mtE).addScaledVector(_mtD, 0.12);
            _mtB.copy(_mtE).addScaledVector(_mtD, reach);
            const hit = meleeSegmentTarget(_mtA, _mtB);
            if (hit) {
                hit.part = meleeAimPart(hit);
                hit.distance += 0.12;
                any = meleeRegisterHit(st, hit, onHit) || any;
            }
        }
    }
    return any;
}
function meleeRegisterHit(st, hit, onHit) {
    const key = hit.kind === 'player' ? 'p:' + hit.remoteId : 'd:' + (hit.dummy.id || hit.dummy.uuid);
    if (st.hitSet.has(key)) return false;
    st.hitSet.add(key);
    onHit(hit);
    return true;
}
function meleeSweepNew() {
    return { prevP: 0, hitSet: new Set() };
}
