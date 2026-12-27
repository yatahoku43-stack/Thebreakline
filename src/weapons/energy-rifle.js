const ERIFLE = {
    dmgBody: 15,
    dmgHead: 20,
    fireInterval: 0.38,
    bounces: 2,
    range: 160,
    equipDuration: 1.05,
    beamLife: 0.22,
    coreR: 0.05,
    glowR: 0.15,
};
const erifleState = { lastFire: -10 };
function isErifleHeldNow() {
    return isHolding('erifle');
}
function buildEnergyRifleModel() {
    const wrapper = new THREE.Group();
    const kickGroup = new THREE.Group(),
        body = new THREE.Group();
    wrapper.add(kickGroup);
    kickGroup.add(body);
    const mat = (c, o) =>
        new THREE.MeshStandardMaterial(
            Object.assign({ color: c, roughness: 0.42, metalness: 0.05, flatShading: true }, o || {})
        );
    const white = mat(0xe8ebf6),
        lilac = mat(0xd3d6ea),
        dark = mat(0x1a2230, { roughness: 0.6 }),
        dark2 = mat(0x26303f, { roughness: 0.55 });
    const glow = mat(0x9ff8ff, { emissive: 0x3fe6ff, emissiveIntensity: 1.5, roughness: 0.25 });
    const add = (geo, m, x, y, z, rx, ry, rz) => {
        const o = new THREE.Mesh(geo, m);
        o.position.set(x, y, z);
        if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0);
        o.castShadow = true;
        body.add(o);
        return o;
    };
    const box = (m, w, h, d, x, y, z, rx) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, rx);

    const prism = (m, pts, w) => {
        const sh = new THREE.Shape();
        sh.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
        const g = new THREE.ExtrudeGeometry(sh, { depth: w, bevelEnabled: false });
        g.rotateY(-Math.PI / 2);
        g.translate(w / 2, 0, 0);
        return add(g, m, 0, 0, 0);
    };

    prism(
        white,
        [
            [-0.42, 0.1],
            [-0.42, 0.33],
            [0.3, 0.4],
            [0.96, 0.37],
            [1.06, 0.26],
            [0.96, 0.12],
            [0.3, 0.08],
        ],
        0.2
    );

    prism(
        dark,
        [
            [-0.02, 0.385],
            [0.95, 0.36],
            [1.02, 0.43],
            [-0.02, 0.455],
        ],
        0.12
    );
    for (const sx of [-1, 1]) {
        box(dark, 0.006, 0.012, 0.74, sx * 0.101, 0.315, 0.34);
        box(dark, 0.006, 0.12, 0.012, sx * 0.101, 0.22, 0.78);
        box(dark, 0.006, 0.012, 0.32, sx * 0.101, 0.135, -0.12);

        box(dark, 0.008, 0.13, 0.66, sx * 0.102, 0.22, 0.42);
        box(glow, 0.01, 0.09, 0.6, sx * 0.104, 0.22, 0.42);

        const disk = add(
            new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10),
            dark,
            sx * 0.108,
            0.22,
            -0.18,
            0,
            0,
            Math.PI / 2
        );
        disk.castShadow = false;
        add(new THREE.TorusGeometry(0.05, 0.012, 6, 14), glow, sx * 0.124, 0.22, -0.18, 0, Math.PI / 2, 0);
    }

    for (const [y, len] of [
        [0.33, 0.32],
        [0.17, 0.26],
    ]) {
        box(dark, 0.14, 0.11, len, 0, y, 1.02 + len / 2);
        add(
            new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10),
            mat(0x06080c, { roughness: 0.9 }),
            0,
            y,
            1.02 + len + 0.002,
            Math.PI / 2,
            0,
            0
        );
        add(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 10), glow, 0, y, 1.02 + len - 0.004, Math.PI / 2, 0, 0);
    }

    box(dark, 0.12, 0.08, 0.12, 0, 0.47, 1.0);
    const frontPost = box(dark2, 0.03, 0.04, 0.03, 0, 0.53, 1.0);
    box(dark, 0.12, 0.04, 0.1, 0, 0.47, -0.08);
    for (const sx of [-1, 1]) box(dark, 0.03, 0.05, 0.08, sx * 0.045, 0.515, -0.08);
    const rearNotch = box(dark2, 0.02, 0.06, 0.02, 0, 0.52, -0.08);
    rearNotch.visible = false;

    prism(
        dark,
        [
            [0.05, 0.09],
            [0.86, 0.09],
            [0.96, 0.02],
            [0.7, -0.13],
            [0.12, -0.13],
            [0.05, -0.05],
        ],
        0.17
    );

    box(dark, 0.14, 0.22, 0.14, 0, -0.06, -0.08, 0.32);
    box(dark2, 0.145, 0.03, 0.15, 0, -0.165, -0.115, 0.32);
    const guard = add(
        new THREE.TorusGeometry(0.07, 0.018, 6, 12, Math.PI),
        dark,
        0,
        0.02,
        0.0,
        0,
        Math.PI / 2,
        Math.PI
    );
    guard.scale.set(1, 1.05, 1);

    box(glow, 0.06, 0.03, 0.01, 0, 0.25, -0.405);

    const muzzleLocal = new THREE.Vector3(0, 0.33, 1.37);
    wrapper.scale.setScalar(AR_SCALE);
    wrapper.userData = {
        isErifle: true,
        isRifle: true,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        rightHanded: false,
        kickGroup,
        bodyGroup: body,
        muzzleLocal,
        glowMat: glow,
        adsRearSight: rearNotch,
        adsFrontSight: frontPost,
        gun: { lastFireTime: 0, magAmmo: Infinity, maxAmmo: Infinity, reserve: Infinity, reloading: false },
        kickT: 0,
    };
    return wrapper;
}
const heldErifleModel = buildEnergyRifleModel();
WEAPON_REGISTRY.erifle = Object.assign({}, WEAPON_REGISTRY.ar, {
    key: 'erifle',
    buildModel: buildEnergyRifleModel,
    refillAmmo: () => {},
    duelReserve: false,
    drawPoseConfig: BURST_DRAW_POSE_CONFIG,
});
function erifleMuzzleWorld(model, out) {
    const ud = model.userData;
    ud.bodyGroup.updateMatrixWorld(true);
    return ud.bodyGroup.localToWorld((out || new THREE.Vector3()).copy(ud.muzzleLocal));
}

const _erN = new THREE.Vector3(),
    _erNm = new THREE.Matrix3();
function erifleTrace(origin, dir) {
    const pts = [origin.clone()];
    let p = origin.clone(),
        d = dir.clone().normalize(),
        left = ERIFLE.range,
        hit = null;
    const hitMeshes = dummyHitMeshes.concat(remoteHitMeshes);
    for (let seg = 0; seg <= ERIFLE.bounces && left > 0.05; seg++) {
        raycaster.set(p, d);
        raycaster.far = left;
        const walls = raycaster.intersectObjects(collidableMeshes, false);
        const wallD = walls.length ? walls[0].distance : Infinity;

        const scaled = [];
        for (const m of hitMeshes)
            if (m.userData.hitPart === 'head' && HEAD_HITBOX_SCALE !== 1) {
                scaled.push([m, m.scale.clone()]);
                m.scale.multiplyScalar(HEAD_HITBOX_SCALE);
                m.updateMatrixWorld(true);
            }
        const targets = raycaster.intersectObjects(hitMeshes, false);
        for (const [m, s] of scaled) {
            m.scale.copy(s);
            m.updateMatrixWorld(true);
        }
        raycaster.far = Infinity;
        for (const t of targets) {
            if (t.distance >= wallD) break;
            const rid = t.object.userData.remoteId;
            if (rid) {
                const e = remotePlayers[rid];
                if (!e || e.isDown || e.remoteGameMode !== gameMode || isTeammate(rid)) continue;
                hit = {
                    kind: 'player',
                    remoteId: rid,
                    part: t.object.userData.hitPart,
                    point: t.point.clone(),
                    dist: ERIFLE.range - left + t.distance,
                };
                break;
            }
            const dummy = t.object.userData.dummyRoot;
            if (!dummy || dummy.userData.respawnTimer > 0) continue;
            hit = {
                kind: 'dummy',
                dummy,
                part: t.object.userData.hitPart,
                point: t.point.clone(),
                dist: ERIFLE.range - left + t.distance,
            };
            break;
        }
        if (hit) {
            pts.push(hit.point);
            break;
        }
        if (wallD === Infinity) {
            pts.push(p.clone().addScaledVector(d, left));
            break;
        }
        const w = walls[0];
        pts.push(w.point.clone());
        left -= wallD;

        if (w.face) {
            _erNm.getNormalMatrix(w.object.matrixWorld);
            _erN.copy(w.face.normal).applyMatrix3(_erNm).normalize();
        } else _erN.set(0, 1, 0);
        if (_erN.dot(d) > 0) _erN.negate();
        d.addScaledVector(_erN, -2 * d.dot(_erN)).normalize();
        p = w.point.clone().addScaledVector(_erN, 0.02);
    }
    return { pts, hit };
}

let _erBeamGeo = null;
function erifleBeamGeo() {
    if (!_erBeamGeo) {
        _erBeamGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
        _erBeamGeo.translate(0, 0.5, 0);
    }
    return _erBeamGeo;
}
const erifleBeams = [];
const _erUp = new THREE.Vector3(0, 1, 0),
    _erD = new THREE.Vector3();
function spawnErifleBeam(pts, strong) {
    const meshes = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i],
            b = pts[i + 1];
        _erD.copy(b).sub(a);
        const len = _erD.length();
        if (len < 0.02) continue;
        _erD.divideScalar(len);

        for (const [r, color, op, add] of [
            [ERIFLE.coreR * 0.62, 0xffffff, 1.0, false],
            [ERIFLE.coreR * 1.25, 0x00f4ff, 1.0, false],
            [ERIFLE.glowR, 0x19dcff, 0.5, false],
            [ERIFLE.glowR * 1.9, 0x00e6ff, 0.55, true],
        ]) {
            const m = new THREE.Mesh(
                erifleBeamGeo(),
                new THREE.MeshBasicMaterial({
                    color,
                    transparent: true,
                    opacity: op * (strong ? 1 : 0.9),
                    depthWrite: false,
                    fog: false,
                    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
                })
            );
            m.position.copy(a);
            m.quaternion.setFromUnitVectors(_erUp, _erD);
            m.scale.set(r, len, r);
            m.userData.r = r;
            m.userData.op0 = m.material.opacity;
            m.raycast = () => {};
            m.frustumCulled = false;
            m.renderOrder = 6;
            scene.add(m);
            meshes.push(m);
        }
        if (i + 1 < pts.length) spawnEpistolSpark(b);
    }
    erifleBeams.push({ meshes, life: 0, max: ERIFLE.beamLife });
}
function updateErifleBeams(delta) {
    for (let i = erifleBeams.length - 1; i >= 0; i--) {
        const bm = erifleBeams[i];
        bm.life += delta;
        const k = Math.max(0, 1 - bm.life / bm.max);
        for (const m of bm.meshes) {
            const r = m.userData.r * (0.35 + 0.65 * k) * (1 + (1 - k) * 0.6 * (m.userData.r > 0.05 ? 1 : 0));
            m.scale.x = m.scale.z = r;
            m.material.opacity = m.userData.op0 * k * k;
        }
        if (bm.life >= bm.max) {
            for (const m of bm.meshes) {
                scene.remove(m);
                m.material.dispose();
            }
            erifleBeams.splice(i, 1);
        }
    }
}

function playErifleShotSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0,
        vol = Math.max(0, Math.min(1, 1.15 - d / 55));
    if (vol <= 0.02) return;
    const o = ctx.createOscillator(),
        og = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(980, now);
    o.frequency.exponentialRampToValueAtTime(140, now + 0.16);
    og.gain.setValueAtTime(0.28 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3200;
    o.connect(lp);
    lp.connect(og);
    og.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + 0.22);
    const s = ctx.createOscillator(),
        sg = ctx.createGain();
    s.type = 'sine';
    s.frequency.setValueAtTime(2400, now);
    s.frequency.exponentialRampToValueAtTime(600, now + 0.09);
    sg.gain.setValueAtTime(0.18 * vol, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    s.connect(sg);
    sg.connect(gunAudio.destination);
    s.start(now);
    s.stop(now + 0.11);
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'erifleCrack', 0.12, sfxDecay(0.25));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.35 * vol, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(gunAudio.destination);
    src.start(now);
}

function tryFireErifle() {
    if (!isErifleHeldNow() || equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement || grappledStunned())
        return false;
    const now = performance.now() / 1000;
    if (now - erifleState.lastFire < ERIFLE.fireInterval - 0.005) return false;
    erifleState.lastFire = now;
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const dir = currentAimForward();
    const tr = erifleTrace(eye, dir);

    const vis = tr.pts.slice();
    vis[0] = erifleMuzzleWorld(heldErifleModel);
    spawnErifleBeam(vis, true);
    playErifleShotSound(null);
    heldErifleModel.userData.kickT = 0.12;
    crosshairKick = Math.max(crosshairKick, 4);
    if (!state.thirdPerson) {
        fpRecoilOffset.z += 0.012;
        fpRecoilPitch -= 0.008;
    }

    const h = tr.hit;
    if (h && h.kind === 'dummy') applyDamageToDummy(h.dummy, h.part, 'erifle', h.dist);
    else if (h && h.kind === 'player') {
        const isHead = h.part === 'head';
        const amount = isHead ? ERIFLE.dmgHead : ERIFLE.dmgBody;
        const e = remotePlayers[h.remoteId];
        const hm = isHead ? e.mesh.userData.head : e.mesh.userData.torso;
        spawnDamagePopup(
            hm.getWorldPosition(new THREE.Vector3()),
            amount,
            isHead,
            damagePopupStackKey('erifle', remotePopupTargetKey(h.remoteId))
        );
        if (onlineEnabled && fbDb && currentRoomId) {
            fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(h.remoteId))
                .push()
                .set({
                    from: localPlayerId,
                    part: isHead ? 'head' : 'body',
                    weaponKind: 'erifle',
                    amount,
                    ts: Date.now(),
                });
        }
    }

    const flat = [];
    for (const q of tr.pts) flat.push(+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2));
    broadcastFireEvent('erifle', { pts: flat });
    return true;
}

function updateErifleModelFx(model, delta) {
    const ud = model && model.userData;
    if (!ud || !ud.isErifle) return;
    if (ud.kickT > 0) ud.kickT = Math.max(0, ud.kickT - delta);
    const k = ud.kickT / 0.12;
    ud.kickGroup.rotation.x = -0.1 * k;
    ud.kickGroup.position.z = -0.01 * k;
    ud.glowMat.emissiveIntensity = 1.3 + 2.2 * k;
}
function updateErifle(delta) {
    updateErifleModelFx(heldErifleModel, delta);
    updateErifleBeams(delta);
}
