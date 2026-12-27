const MELEE_SWEEP_CONFIG = {
    knife: {
        reach: 2.0,
        base: 0.35,
        samples: 4,
        pivotSide: -0.3,
        pivotUp: -0.35,

        arcs: [
            [
                { p: 0.0, th: 0.0, tilt: -1.35 },
                { p: 0.3, th: -0.1, tilt: -1.45 },
                { p: 0.6, th: 0.1, tilt: 1.35 },
                { p: 1.0, th: 0.0, tilt: 1.35 },
            ],
        ],
        activeFrom: 0.3,
        activeTo: 0.72,
    },
    knifeThrust: {
        reach: 2.4,
        base: 0.3,
        samples: 3,
        pivotSide: -0.28,
        pivotUp: -0.3,

        arcs: [
            [
                { p: 0.0, th: 0.0, tilt: 0.0 },
                { p: 1.0, th: 0.0, tilt: 0.0 },
            ],
        ],

        activeFrom: 0.15,
        activeTo: 0.85,
        extend: true,
    },
    sickle: {
        reach: 2.8,
        base: 0.45,
        samples: 5,
        pivotSide: -0.3,
        pivotUp: -0.2,

        arcs: [
            [
                { p: 0.0, th: 0.0, tilt: 0.04 },
                { p: 0.28, th: -1.05, tilt: 0.1 },
                { p: 0.42, th: -0.25, tilt: 0.05 },
                { p: 0.54, th: 0.95, tilt: 0.02 },
                { p: 0.68, th: 1.3, tilt: 0.02 },
                { p: 1.0, th: 0.0, tilt: 0.04 },
            ],
            [
                { p: 0.0, th: 0.0, tilt: 0.04 },
                { p: 0.28, th: 1.05, tilt: 0.1 },
                { p: 0.42, th: 0.25, tilt: 0.05 },
                { p: 0.54, th: -0.95, tilt: 0.02 },
                { p: 0.68, th: -1.3, tilt: 0.02 },
                { p: 1.0, th: 0.0, tilt: 0.04 },
            ],
            [
                { p: 0.0, th: 0.0, tilt: 0.04 },
                { p: 0.28, th: -1.25, tilt: 0.12 },
                { p: 0.42, th: -0.3, tilt: 0.05 },
                { p: 0.54, th: 1.1, tilt: 0.02 },
                { p: 0.68, th: 1.45, tilt: 0.02 },
                { p: 1.0, th: 0.0, tilt: 0.04 },
            ],
        ],

        activeFrom: 0.3,
        activeTo: 0.8,
    },
    katana: {
        reach: 3.0,
        base: 0.4,
        samples: 5,
        pivotSide: -0.3,
        pivotUp: -0.15,
        arcs: [
            [
                { p: 0.0, th: -0.1, tilt: -0.6 },
                { p: 0.34, th: -0.75, tilt: -0.95 },
                { p: 0.52, th: 0.3, tilt: 0.35 },
                { p: 0.72, th: 0.85, tilt: 0.85 },
                { p: 1.0, th: -0.1, tilt: -0.6 },
            ],
            [
                { p: 0.0, th: -0.1, tilt: -0.1 },
                { p: 0.34, th: 1.1, tilt: -0.05 },
                { p: 0.52, th: 0.05, tilt: 0.0 },
                { p: 0.72, th: -0.95, tilt: 0.05 },
                { p: 1.0, th: -0.1, tilt: -0.1 },
            ],
            [
                { p: 0.0, th: -0.1, tilt: 0.6 },
                { p: 0.34, th: -0.75, tilt: 0.95 },
                { p: 0.52, th: 0.2, tilt: -0.35 },
                { p: 0.72, th: 0.85, tilt: -0.9 },
                { p: 1.0, th: -0.1, tilt: 0.6 },
            ],
            [
                { p: 0.0, th: -0.1, tilt: -0.6 },
                { p: 0.34, th: 0.95, tilt: -0.95 },
                { p: 0.52, th: -0.2, tilt: 0.4 },
                { p: 0.72, th: -0.9, tilt: 0.9 },
                { p: 1.0, th: -0.1, tilt: -0.6 },
            ],
        ],
        activeFrom: 0.36,
        activeTo: 0.78,
    },
    chainsaw: {
        reach: 2.3,
        base: 0.4,
        samples: 5,
        pivotSide: 0.08,
        pivotUp: -0.45,
        arcs: [
            [
                { p: 0.0, th: 0.0, tilt: 0.0 },
                { p: 0.28, th: 0.45, tilt: -0.85 },
                { p: 0.6, th: -0.6, tilt: 0.85 },
                { p: 1.0, th: 0.0, tilt: 0.0 },
            ],
            [
                { p: 0.0, th: 0.0, tilt: 0.0 },
                { p: 0.28, th: -0.45, tilt: -0.85 },
                { p: 0.6, th: 0.6, tilt: 0.85 },
                { p: 1.0, th: 0.0, tilt: 0.0 },
            ],
        ],
        activeFrom: 0.26,
        activeTo: 0.64,
    },
    fist: {
        reach: 1.9,
        base: 0.25,
        samples: 3,
        pivotSide: 0,
        pivotUp: -0.22,
        arcs: [
            [
                { p: 0.0, th: -0.26, tilt: 0.0 },
                { p: 1.0, th: -0.04, tilt: 0.0 },
            ],
            [
                { p: 0.0, th: 0.26, tilt: 0.0 },
                { p: 1.0, th: 0.04, tilt: 0.0 },
            ],
            [
                { p: 0.0, th: -0.26, tilt: 0.0 },
                { p: 1.0, th: -0.04, tilt: 0.0 },
            ],
            [
                { p: 0.0, th: 0.26, tilt: 0.0 },
                { p: 1.0, th: 0.04, tilt: 0.0 },
            ],
        ],

        activeFrom: 0.26,
        activeTo: 0.64,
        extend: true,
    },
};

function meleeSampleArc(keys, p) {
    if (p <= keys[0].p) return { th: keys[0].th, tilt: keys[0].tilt };
    for (let i = 1; i < keys.length; i++) {
        if (p <= keys[i].p) {
            const a = keys[i - 1],
                b = keys[i];
            const u = (p - a.p) / Math.max(1e-6, b.p - a.p);
            return { th: a.th + (b.th - a.th) * u, tilt: a.tilt + (b.tilt - a.tilt) * u };
        }
    }
    const l = keys[keys.length - 1];
    return { th: l.th, tilt: l.tilt };
}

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

const _mPtsA = [],
    _mPtsB = [];
function meleeBladePoints(cfg, arcKeys, p, extendT, out) {
    const a = meleeSampleArc(arcKeys, p);
    meleeBladeDir(a.th, a.tilt);
    meleePivot(state.yaw, state.pitch, cfg, _mPivot);
    const reach = cfg.extend ? cfg.reach * extendT : cfg.reach;
    for (let i = 0; i < cfg.samples; i++) {
        const u = cfg.samples === 1 ? 1 : i / (cfg.samples - 1);
        const dist = cfg.base + (reach - cfg.base) * u;
        if (!out[i]) out[i] = new THREE.Vector3();
        out[i].copy(_mPivot).addScaledVector(_mDir, Math.max(0, dist));
    }
}

function meleeSweepStep(st, cfg, stage, curP, onHit) {
    const arcKeys = cfg.arcs[Math.max(0, Math.min(cfg.arcs.length - 1, stage))];
    let from = Math.max(st.prevP, cfg.activeFrom);
    let to = Math.min(curP, cfg.activeTo);
    st.prevP = curP;
    if (to <= from) return false;

    if (!meleeAnyTargetNear(cfg.reach + 1.0)) return false;

    const steps = Math.max(1, Math.ceil((to - from) / 0.03));
    let any = false;
    const ext = (p) => (cfg.extend ? Math.min(1, Math.max(0.25, (p - 0.2) / 0.3)) : 1);
    meleeBladePoints(cfg, arcKeys, from, ext(from), _mPtsA);
    for (let s = 1; s <= steps; s++) {
        const p = from + (to - from) * (s / steps);
        meleeBladePoints(cfg, arcKeys, p, ext(p), _mPtsB);
        for (let i = 0; i < cfg.samples; i++) {
            const hit = meleeSegmentTarget(_mPtsA[i], _mPtsB[i]);
            if (hit) any = meleeRegisterHit(st, hit, onHit) || any;
        }

        const hb = meleeSegmentTarget(_mPtsB[0], _mPtsB[cfg.samples - 1]);
        if (hb) any = meleeRegisterHit(st, hb, onHit) || any;

        for (let i = 0; i < cfg.samples; i++) {
            if (!_mPtsA[i]) _mPtsA[i] = new THREE.Vector3();
            _mPtsA[i].copy(_mPtsB[i]);
        }
    }
    return any;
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
