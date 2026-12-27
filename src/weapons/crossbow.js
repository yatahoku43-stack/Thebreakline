const CROSSBOW_RELOAD_YAW = 0;
const CROSSBOW_RELOAD_POSES = {
    grip: [-1.506, 0.125, 1.097, -1.75, 0.794, 0.848],
    string_grab: [-1.646, 0.124, 0.521, -1.682, 0.153, 0.571],
    string_pull: [-1.746, -0.224, 1.445, -1.66, 0.573, 0.838],
    pouch: [-1.935, -1.2, 2.481, -0.006, 0.852, 0.955],
    pouch_up: [-2.61, -1.2, 2.488, -0.56, 1.0, 0.93],
    place: [-1.75, -0.22, 1.383, -1.623, 0.104, 0.692],
};

const CROSSBOW_RELOAD_KEYS = [
    [0.0, 'grip'],
    [0.14, 'string_grab'],
    [0.2, 'string_grab'],
    [0.46, 'string_pull'],
    [0.52, 'string_pull'],
    [0.64, 'pouch'],
    [0.68, 'pouch'],
    [0.76, 'pouch_up'],
    [0.85, 'place'],
    [0.9, 'place'],
    [1.05, 'grip'],
];
const CROSSBOW_RELOAD_T = { pullStart: 0.2, pullEnd: 0.46, takeBolt: 0.66, placeBolt: 0.88, yawIn: 0.14, yawOut: 0.9 };
function crossbowReloadHandPose(t) {
    const K = CROSSBOW_RELOAD_KEYS;
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const [t0, a] = K[i],
        [t1, b] = K[i + 1];
    let u = t1 > t0 ? Math.max(0, Math.min(1, (t - t0) / (t1 - t0))) : 1;
    u = u * u * (3 - 2 * u);
    const A = CROSSBOW_RELOAD_POSES[a],
        B = CROSSBOW_RELOAD_POSES[b];
    return A.map((v, k) => v + (B[k] - v) * u);
}

function crossbowReloadStateOf(mesh) {
    if (mesh === player) return crossbowReload.active && isCrossbowHeldNow() ? crossbowReload : null;
    const entry = typeof findRemoteEntryByMesh === 'function' ? findRemoteEntryByMesh(mesh) : null;
    return entry && entry.crossbowReload && entry.crossbowReload.active && entry.weaponKey === 'crossbow'
        ? entry.crossbowReload
        : null;
}

function removeCrossbowHandBolt(st) {
    if (st.handBolt && st.handBolt.parent) st.handBolt.parent.remove(st.handBolt);
    st.handBolt = null;
}
const _xbQ = new THREE.Quaternion(),
    _xbP = new THREE.Vector3();
function poseCrossbowHandBolt(st, mesh, gd) {
    const pts = mesh.userData.gunAttachPoints;
    if (!st.handBolt || !pts || !pts[HAND_IDX_RIGHT]) return;
    pts[HAND_IDX_RIGHT].getWorldPosition(_xbP);
    gd.body.getWorldQuaternion(_xbQ);

    const off = new THREE.Vector3(0.45, -0.04, -0.67).multiplyScalar(CROSSBOW_SCALE).applyQuaternion(_xbQ);
    st.handBolt.position.copy(_xbP).add(off);
    st.handBolt.quaternion.copy(_xbQ);
}
function stepCrossbowReload(st, mesh, gd, delta, isLocal) {
    const prevT = st.t;
    st.t += delta;
    const t = st.t,
        T = CROSSBOW_RELOAD_T;
    const ease = (u) => {
        u = Math.max(0, Math.min(1, u));
        return u * u * (3 - 2 * u);
    };

    const yawK =
        t < T.yawIn
            ? ease(t / T.yawIn)
            : t < T.yawOut
              ? 1
              : 1 - ease((t - T.yawOut) / (CROSSBOW.reloadDuration - T.yawOut));
    if (gd.body) gd.body.rotation.set(0, CROSSBOW_RELOAD_YAW * yawK, 0, 'YXZ');

    gd.drawK = t < T.pullStart ? 0 : Math.min(1, ease((t - T.pullStart) / (T.pullEnd - T.pullStart)));
    applyCrossbowTransforms(gd);
    if (isLocal && prevT < T.pullEnd && t >= T.pullEnd) gunAudio.playMechanicalSnap(true);

    if (!st.handBolt && !st.loaded && t >= T.takeBolt && gd.boltMats) {
        const hb = buildCrossbowBolt(gd.boltMats.lime, gd.boltMats.metal);
        hb.scale.setScalar(CROSSBOW_SCALE);
        scene.add(hb);
        st.handBolt = hb;
        if (isLocal) gunAudio.playMechanicalSnap(false);
    }
    if (st.handBolt) {
        mesh.updateMatrixWorld(true);
        poseCrossbowHandBolt(st, mesh, gd);
    }

    if (!st.loaded && t >= T.placeBolt) {
        st.loaded = true;
        removeCrossbowHandBolt(st);
        if (gd.boltGroup) gd.boltGroup.visible = true;
        if (isLocal) {
            gd.gun.magAmmo = CROSSBOW.magSize;
            gd.gun.reserve = Math.max(0, gd.gun.reserve - 1);
            gunAudio.playMechanicalSnap(false);
            updateAmmoUI();
        }
    }
    if (t >= CROSSBOW.reloadDuration) {
        st.active = false;
        removeCrossbowHandBolt(st);
        if (gd.body) gd.body.rotation.set(0, 0, 0, 'YXZ');
    }
}
function cancelCrossbowReload() {
    crossbowReload.active = false;
    removeCrossbowHandBolt(crossbowReload);
    const gd = heldCrossbowModel.userData;
    if (gd.body) gd.body.rotation.set(0, 0, 0, 'YXZ');

    if (gd.gun.magAmmo <= 0) {
        gd.drawK = 0;
        if (gd.boltGroup) gd.boltGroup.visible = false;
        applyCrossbowTransforms(gd);
    }
}
function updateCrossbow(delta) {
    const gd = heldCrossbowModel.userData;
    if (!isCrossbowHeldNow() || pvp.isDown) {
        if (crossbowReload.active) cancelCrossbowReload();
        return;
    }
    if (crossbowReload.active) {
        stepCrossbowReload(crossbowReload, player, gd, delta, true);
        return;
    }

    const g = gd.gun;
    if (g.magAmmo <= 0 && (g.reserve > 0 || !duel.active) && performance.now() / 1000 - g.lastFireTime > 0.3)
        triggerCrossbowReload();
}

function crossbowRevealAt(point) {
    revealEnemiesAround(point, CROSSBOW.revealRadius, CROSSBOW.revealDuration);

    fxSpawn('ring', point.clone().add(new THREE.Vector3(0, 0.05, 0)), new THREE.Vector3(0, 0, 0), 0.5, 0.6, 0x9fe23a, {
        grow: CROSSBOW.revealRadius * 1.6,
        fade: 0.8,
    });
}

const XBOW_LOCK = {
    lockTime: 3.0,
    coneDeg: 1.4,
    bodyRadius: 0.42,
    aimHeight: 1.0,
    lockHoldTime: 20.0,
};
const xbowLock = {
    progress: new Map(),
    locked: new Map(),
    currentKey: null,
    hexT: 0,
};
const xbowHudEl = document.getElementById('xbow-hud');
const xbowLockLayerEl = document.getElementById('xbow-lock-layer');
function xbowTargetKeyOfDummy(d) {
    return 'd:' + d.uuid;
}

function xbowLockCandidates() {
    const out = [];
    if (lbaNo()) return out;
    for (const rid in remotePlayers) {
        const e = remotePlayers[rid];
        if (!e || e.isDown || e.remoteGameMode !== gameMode || !e.mesh || !e.mesh.visible) continue;
        if (!isEnemyTarget(rid)) continue;
        out.push({ key: 'p:' + rid, mesh: e.mesh, rid });
    }
    for (const d of dummyTargets) {
        if (d.userData.respawnTimer > 0 || !d.parent || !arenaGroup.visible) continue;
        out.push({ key: xbowTargetKeyOfDummy(d), mesh: d, dummy: d });
    }
    return out;
}
function xbowFindCandidate(key, list) {
    for (const c of list) if (c.key === key) return c;
    return null;
}
const _xlP = new THREE.Vector3(),
    _xlCam = new THREE.Vector3(),
    _xlFwd = new THREE.Vector3(),
    _xlD = new THREE.Vector3();
const _xlVelSample = new THREE.Vector3();
function xbowAimPointOf(c, out) {
    c.mesh.getWorldPosition(out);
    out.y += XBOW_LOCK.aimHeight;
    return out;
}

const _xlLeadVel = new THREE.Vector3(),
    _xlLeadFuture = new THREE.Vector3(),
    _xlLeadDir = new THREE.Vector3();
function xbowSolveLeadPoint(c, camPos, out) {
    const cfg = bulletConfigOf('crossbow');
    const speed = cfg.speed,
        g = cfg.gravity;
    xbowAimPointOf(c, _xlLeadFuture);
    const vel = c.dummy
        ? _xlLeadVel.set(0, 0, 0)
        : c.rid
          ? remotePlayers[c.rid].smoothVel || _xlLeadVel.set(0, 0, 0)
          : _xlLeadVel.set(0, 0, 0);
    let t = camPos.distanceTo(_xlLeadFuture) / speed;
    for (let i = 0; i < 4; i++) {
        xbowAimPointOf(c, out);
        out.addScaledVector(vel, t);
        t = camPos.distanceTo(out) / speed;
    }
    return out;
}

function xbowSolveElevationAngle(d, dy, speed, g) {
    if (d < 1e-4) return dy >= 0 ? Math.PI / 2 : -Math.PI / 2;
    const a = (g * d * d) / (2 * speed * speed);
    const b = d;
    const cC = a - dy;
    const disc = b * b - 4 * a * cC;
    if (disc < 0) return null;
    const sq = Math.sqrt(disc);
    const t1 = (-b + sq) / (2 * a),
        t2 = (-b - sq) / (2 * a);

    const cand = [t1, t2].filter((v) => isFinite(v));
    if (!cand.length) return null;
    cand.sort((p, q) => Math.abs(p) - Math.abs(q));
    return Math.atan(cand[0]);
}

function xbowLeadAngleFor(c, camPos, camFwd) {
    xbowSolveLeadPoint(c, camPos, _xlLeadFuture);
    const cfg = bulletConfigOf('crossbow');
    _xlD.copy(_xlLeadFuture).sub(camPos);
    const dy = _xlD.y;
    _xlD.y = 0;
    const horiz = _xlD.length();
    const elev = xbowSolveElevationAngle(horiz, dy, cfg.speed, cfg.gravity);
    if (elev === null) return null;

    const targetYaw = Math.atan2(_xlD.x, _xlD.z);
    const camYawFlat = Math.atan2(camFwd.x, camFwd.z);
    let yawDiff = targetYaw - camYawFlat;
    yawDiff = Math.atan2(Math.sin(yawDiff), Math.cos(yawDiff));

    const camPitch = Math.atan2(camFwd.y, Math.hypot(camFwd.x, camFwd.z));
    const pitchDiff = elev - camPitch;
    return { yaw: yawDiff, pitch: pitchDiff, aimPoint: _xlLeadFuture.clone() };
}

function xbowBlocked(from, to) {
    _xlD.copy(to).sub(from);
    const dist = _xlD.length();
    raycaster.set(from, _xlD.normalize());
    raycaster.far = dist - 0.3;
    const hits = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.far = Infinity;
    return hits.length > 0;
}
function xbowLockScoping() {
    return state.adsActive && isHolding('crossbow') && adsBlend > 0.85 && !pvp.isDown;
}

function xbowIntelLines(c) {
    const dist = camera.getWorldPosition(_xlCam).distanceTo(xbowAimPointOf(c, _xlP));
    const leadRows = [];
    {
        camera.getWorldDirection(_xlFwd);
        const lead = xbowLeadAngleFor(c, _xlCam, _xlFwd);
        if (lead) {
            const yawDeg = (lead.yaw * 180) / Math.PI,
                pitchDeg = (lead.pitch * 180) / Math.PI;
            const yawTxt =
                Math.abs(yawDeg) < 0.3 ? '中央' : (yawDeg > 0 ? '右' : '左') + Math.abs(yawDeg).toFixed(1) + '°';
            const pitchTxt =
                Math.abs(pitchDeg) < 0.3 ? '中央' : (pitchDeg > 0 ? '上' : '下') + Math.abs(pitchDeg).toFixed(1) + '°';
            leadRows.push(['LEAD', yawTxt + ' / ' + pitchTxt]);
        } else {
            leadRows.push(['LEAD', 'OUT OF RANGE']);
        }
    }
    if (c.dummy) {
        const hp = c.dummy.userData.health;
        return [
            ['ID', 'TRAINING DUMMY'],
            ['HP', isFinite(hp) ? Math.ceil(hp) + ' / ' + c.dummy.userData.maxHealth : '∞'],
            ['STATUS', 'STATIC'],
            ['DIST', dist.toFixed(1) + 'm'],
            ...leadRows,
        ];
    }
    const e = remotePlayers[c.rid];
    const meta = remoteMeta[c.rid] || {};
    const wName = e.weaponKey ? WEAPON_DISPLAY_NAME[e.weaponKey] || e.weaponKey : '素手';
    const lo = (meta.lo || '')
        .split('.')
        .filter(Boolean)
        .map((n) => {
            const k = decodeWeaponKey(parseInt(n, 10));
            return k ? WEAPON_DISPLAY_NAME[k] || k : '-';
        });
    const ls = e.localState || {};
    let st = '待機';
    if (e.parrying) st = '受け流し';
    else if (e.adsActive) st = '照準中';
    else if (ls.sliding) st = 'スライディング';
    else if (!ls.onGround) st = '空中';
    else if (ls.crouching) st = 'しゃがみ';
    else if (ls.isRunning) st = '走行';
    else if (Math.abs(ls.moveForward || 0) > 0.05 || Math.abs(ls.moveRight || 0) > 0.05) st = '移動';
    return [
        ['ID', e.name || 'Player'],
        ['WEAPON', wName],
        ['AMMO', meta.am || '--'],
        ['LOADOUT', lo.length ? lo.join(' / ') : '--'],
        ['HP', typeof meta.hp === 'number' ? meta.hp + ' / ' + pvp.maxHp : '--'],
        ['STATUS', st],
        ['DIST', dist.toFixed(1) + 'm'],
        ...leadRows,
    ];
}
function xbowMakeLockEl() {
    const el = document.createElement('div');
    el.className = 'xbow-lock';
    el.innerHTML =
        '<div class="xbow-lock-mark"><i></i><i></i><i></i><i></i><b></b></div>' +
        '<div class="xbow-lock-card"><div class="xbow-lock-title">TARGET LOCKED</div><div class="xbow-lock-rows"></div></div>';
    xbowLockLayerEl.appendChild(el);
    const lead = document.createElement('div');
    lead.className = 'xbow-lead';
    lead.innerHTML = '<i></i><i></i>';
    xbowLockLayerEl.appendChild(lead);
    return { el, leadEl: lead };
}
function xbowUnlock(key) {
    const L = xbowLock.locked.get(key);
    if (L && L.el && L.el.parentNode) L.el.parentNode.removeChild(L.el);
    if (L && L.leadEl && L.leadEl.parentNode) L.leadEl.parentNode.removeChild(L.leadEl);
    xbowLock.locked.delete(key);
}
function clearXbowLocks() {
    for (const k of Array.from(xbowLock.locked.keys())) xbowUnlock(k);
    xbowLock.progress.clear();
    xbowLock.currentKey = null;
}
function playXbowLockSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    [880, 1320, 1760].forEach((f, i) => {
        const o = ctx.createOscillator(),
            g = ctx.createGain();
        o.type = 'square';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, now + i * 0.07);
        g.gain.exponentialRampToValueAtTime(0.12, now + i * 0.07 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.06);
        o.connect(g);
        g.connect(gunAudio.destination);
        o.start(now + i * 0.07);
        o.stop(now + i * 0.07 + 0.08);
    });
}
const _xlProj = new THREE.Vector3();
let _xbPrewarm = false,
    _xbRangeAt = 0,
    _xbRangeVal = null,
    _xbBlockAt = 0,
    _xbBlockVal = false,
    _xbBlockKey = null;
const _xbHudCache = { lock: '', range: '', locks: '' };
// ADSした瞬間のカクつき対策: クロスボウを持っている間、スコープ画面を(ほぼ透明・アニメ停止で)先に用意しておく
function xbowPrewarmScope() {
    if (!scopeOverlayEl) return;
    const hold = !state.adsActive && !pvp.isDown && isHolding('crossbow');
    if (hold === _xbPrewarm) return;
    _xbPrewarm = hold;
    scopeOverlayEl.classList.toggle('xb-prewarm', hold);
    if (hold) scopeOverlayEl.classList.add('wide');
    else if (!state.adsActive) scopeOverlayEl.classList.remove('wide');
}
function updateXbowLock(delta) {
    xbowPrewarmScope();
    const list = xbowLockCandidates();

    for (const k of Array.from(xbowLock.locked.keys())) if (!xbowFindCandidate(k, list)) xbowUnlock(k);
    for (const k of Array.from(xbowLock.progress.keys())) if (!xbowFindCandidate(k, list)) xbowLock.progress.delete(k);

    const _now = performance.now();
    for (const [k, L] of Array.from(xbowLock.locked)) {
        if (_now - L.born >= XBOW_LOCK.lockHoldTime * 1000) {
            xbowUnlock(k);
            xbowLock.progress.delete(k);
        }
    }

    const scoping = xbowLockScoping();
    xbowLock.currentKey = null;
    let range = null;
    if (scoping) {
        camera.getWorldPosition(_xlCam);
        camera.getWorldDirection(_xlFwd);

        let best = null,
            bestAng = Infinity;
        for (const c of list) {
            xbowAimPointOf(c, _xlP);
            _xlD.copy(_xlP).sub(_xlCam);
            const dist = _xlD.length();
            if (dist < 0.5) continue;
            const ang = _xlFwd.angleTo(_xlD);
            const allow = Math.max((XBOW_LOCK.coneDeg * Math.PI) / 180, Math.atan(XBOW_LOCK.bodyRadius / dist));
            if (ang > allow || ang >= bestAng) continue;
            best = c;
            bestAng = ang;
        }
        let blocked = true;
        if (best) {
            const nowB = performance.now();
            if (_xbBlockKey !== best.key || nowB - _xbBlockAt >= 50) {
                _xbBlockKey = best.key;
                _xbBlockAt = nowB;
                _xbBlockVal = xbowBlocked(_xlCam, xbowAimPointOf(best, _xlP));
            }
            blocked = _xbBlockVal;
        }
        if (best && !blocked) {
            xbowLock.currentKey = best.key;
            if (!xbowLock.locked.has(best.key)) {
                const t = (xbowLock.progress.get(best.key) || 0) + delta;
                xbowLock.progress.set(best.key, t);
                if (t >= XBOW_LOCK.lockTime) {
                    xbowLock.progress.delete(best.key);
                    xbowLock.locked.set(best.key, { ...xbowMakeLockEl(), born: performance.now() });
                    playXbowLockSound();
                }
            }
        }

        const nowR = performance.now();
        if (nowR - _xbRangeAt >= 50) {
            _xbRangeAt = nowR;
            raycaster.set(_xlCam, _xlFwd);
            raycaster.far = 300;
            const hits = raycaster.intersectObjects(collidableMeshes, false);
            raycaster.far = Infinity;
            _xbRangeVal = hits.length ? hits[0].distance : null;
        }
        range = _xbRangeVal;
    }
    updateXbowHud(delta, scoping, range);
    updateXbowLockMarks(list);
}
function updateXbowHud(delta, scoping, range) {
    if (!xbowHudEl) return;
    if (!scoping) return;
    const key = xbowLock.currentKey;
    const locked = key && xbowLock.locked.has(key);
    const p = key ? (locked ? 1 : Math.min(1, (xbowLock.progress.get(key) || 0) / XBOW_LOCK.lockTime)) : 0;
    const lpTxt = p.toFixed(3);
    if (xbowHudEl._lp !== lpTxt) {
        xbowHudEl._lp = lpTxt;
        xbowHudEl.style.setProperty('--lock-p', lpTxt);
    }
    xbowHudEl.classList.toggle('tracking', !!key && !locked);
    xbowHudEl.classList.toggle('locked', !!locked);
    const st = document.getElementById('xbow-hud-lock');
    const lockTxt = locked ? 'LOCKED' : key ? 'ACQUIRING ' + Math.round(p * 100) + '%' : 'SCANNING';
    if (st && _xbHudCache.lock !== lockTxt) {
        _xbHudCache.lock = lockTxt;
        st.textContent = lockTxt;
    }
    const rg = document.getElementById('xbow-hud-range');
    const rgTxt = range === null ? '---.-m' : range.toFixed(1).padStart(5, '0') + 'm';
    if (rg && _xbHudCache.range !== rgTxt) {
        _xbHudCache.range = rgTxt;
        rg.textContent = rgTxt;
    }
    const lc = document.getElementById('xbow-hud-locks');
    const lcTxt = String(xbowLock.locked.size).padStart(2, '0');
    if (lc && _xbHudCache.locks !== lcTxt) {
        _xbHudCache.locks = lcTxt;
        lc.textContent = lcTxt;
    }
    xbowLock.hexT += delta;
    if (xbowLock.hexT > 0.12) {
        xbowLock.hexT = 0;
        const hx = document.getElementById('xbow-hud-hex');
        if (hx) {
            let s = '';
            for (let r = 0; r < 6; r++) {
                let line = '0x' + ((Math.random() * 0xffff) | 0).toString(16).padStart(4, '0').toUpperCase() + ' ';
                for (let i = 0; i < 4; i++)
                    line += ((Math.random() * 256) | 0).toString(16).padStart(2, '0').toUpperCase() + ' ';
                s += line + '\n';
            }
            hx.textContent = s;
        }
    }
}

const _xlLeadProj = new THREE.Vector3();
function updateXbowLockMarks(list) {
    if (!xbowLockLayerEl) return;
    const W = window.innerWidth,
        H = window.innerHeight;
    const hidden = document.body.classList.contains('duel-result-active');
    camera.getWorldPosition(_xlCam);
    camera.getWorldDirection(_xlFwd);
    for (const [key, L] of xbowLock.locked) {
        const c = xbowFindCandidate(key, list);
        if (!c) continue;
        xbowAimPointOf(c, _xlProj).y += 0.35;
        _xlProj.project(camera);
        const onScreen = _xlProj.z < 1 && Math.abs(_xlProj.x) < 1.2 && Math.abs(_xlProj.y) < 1.2;
        L.el.style.display = onScreen && !hidden ? 'block' : 'none';
        if (onScreen) {
            const x = (_xlProj.x * 0.5 + 0.5) * W,
                y = (-_xlProj.y * 0.5 + 0.5) * H;
            L.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        }

        const now = performance.now();
        if (!L.nextText || now >= L.nextText) {
            L.nextText = now + 250;
            const rows = xbowIntelLines(c);
            L.el.querySelector('.xbow-lock-rows').innerHTML = rows
                .map(
                    ([k, v]) =>
                        '<div class="xbow-lock-row"><span>' +
                        k +
                        '</span><em>' +
                        String(v).replace(/</g, '&lt;') +
                        '</em></div>'
                )
                .join('');
        }

        if (L.leadEl) {
            let leadShow = false;
            const lead = xbowLeadAngleFor(c, _xlCam, _xlFwd);
            if (lead) {
                _xlLeadProj.copy(lead.aimPoint).project(camera);
                if (_xlLeadProj.z < 1 && Math.abs(_xlLeadProj.x) < 1.2 && Math.abs(_xlLeadProj.y) < 1.2) {
                    const lx = (_xlLeadProj.x * 0.5 + 0.5) * W,
                        ly = (-_xlLeadProj.y * 0.5 + 0.5) * H;
                    L.leadEl.style.transform = 'translate(' + lx.toFixed(1) + 'px,' + ly.toFixed(1) + 'px)';
                    leadShow = true;
                }
            }
            L.leadEl.style.display = leadShow && !hidden ? 'block' : 'none';
        }
    }
}

function startRemoteCrossbowReload(entry, gunData) {
    if (!entry.crossbowReload) entry.crossbowReload = { active: false, t: 0, loaded: false };
    const st = entry.crossbowReload;
    removeCrossbowHandBolt(st);
    st.active = true;
    st.t = 0;
    st.loaded = false;
    crossbowFiredVisual(gunData);
}
function updateRemoteCrossbowReloads(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        const st = entry && entry.crossbowReload;
        if (!st || !st.active) continue;
        const model = entry.weaponModel;
        if (entry.weaponKey !== 'crossbow' || !model || !model.userData.isCrossbow) {
            st.active = false;
            removeCrossbowHandBolt(st);
            continue;
        }
        stepCrossbowReload(st, entry.mesh, model.userData, delta, false);
    }
}
