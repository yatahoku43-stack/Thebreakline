// エクソガン: 追尾はなし。その代わり弾がとても速く(旧34)、炸裂範囲が広い(旧1.76)。
// maxLife は弾が飛ぶ距離が前と同じくらい(約100m)になるように縮めた(旧3.0)
const EXO = {
    speed: 140,
    maxLife: 0.75,
    fireInterval: 0.28,
    reloadSec: 0.65,
    magSize: 6,
    reserve: 12,
    spreadDeg: 0.628,
    dmgBody: 9,
    dmgHead: 15,
    falloffStart: 17,
    falloffEnd: 78,
    minMult: 0.2,
    splashRadius: 2.625,
    splashMult: 0.6,
    directRadius: 0.9,
    equipDuration: 0.7,

    sling: { yaw: 0.75, roll: 1.25, pitch: 0.1, inEnd: 0.36, holdEnd: 0.46 },
};
const exoState = { rel: { t: -1 } };
function isExoHeldNow() {
    return isHolding('exogun');
}

function buildExogunModel() {
    const wrapper = new THREE.Group();
    const tiltGroup = new THREE.Group(),
        kickGroup = new THREE.Group(),
        bodyGroup = new THREE.Group();
    wrapper.add(tiltGroup);
    tiltGroup.add(kickGroup);
    kickGroup.add(bodyGroup);
    bodyGroup.scale.setScalar(0.85);
    const mat = (c, o) =>
        new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.5, flatShading: true }, o || {}));
    const red = mat(0xd21f1c),
        darkRed = mat(0x7e1210),
        yellow = mat(0xf0c419),
        navy = mat(0x3d4663);
    const lime = mat(0xb8ff4a, { emissive: 0x7fe01a, emissiveIntensity: 1.1 }),
        white = mat(0xf2ffe8, { emissive: 0xcaffb0, emissiveIntensity: 0.9 });
    const add = (g, m, x, y, z, rx, ry, rz) => {
        const o = new THREE.Mesh(g, m);
        o.position.set(x, y, z);
        if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0);
        o.castShadow = true;
        bodyGroup.add(o);
        return o;
    };
    const octZ = (rTop, rBot, len) => {
        const g = new THREE.CylinderGeometry(rTop, rBot, len, 8, 1);
        g.rotateY(Math.PI / 8);
        g.rotateX(Math.PI / 2);
        return g;
    };
    const octX = (r, len) => {
        const g = new THREE.CylinderGeometry(r, r, len, 8, 1);
        g.rotateY(Math.PI / 8);
        g.rotateZ(Math.PI / 2);
        return g;
    };
    const BY = 0.125;

    add(new THREE.BoxGeometry(0.062, 0.2, 0.08), red, 0, -0.035, -0.015, 0.2, 0, 0);
    add(new THREE.BoxGeometry(0.012, 0.15, 0.012), navy, 0, -0.035, 0.075);
    add(new THREE.BoxGeometry(0.012, 0.012, 0.09), navy, 0, -0.11, 0.03);
    add(new THREE.BoxGeometry(0.014, 0.03, 0.014), navy, 0, -0.01, 0.05);

    add(octX(0.103, 0.11), red, 0, BY, 0.035);
    for (const sx of [-1, 1]) {
        add(octX(0.062, 0.012), yellow, sx * 0.054, BY, 0.035);
        add(octX(0.046, 0.016), lime, sx * 0.058, BY, 0.035);
        add(octX(0.03, 0.018), white, sx * 0.06, BY, 0.035);
    }
    add(new THREE.BoxGeometry(0.075, 0.03, 0.11), yellow, 0, 0.215, 0.0, 0.18, 0, 0);

    add(octZ(0.05, 0.05, 0.12), red, 0, BY, 0.145);
    [0.108, 0.13, 0.152].forEach((z, i) => add(octZ(0.058, 0.058, 0.016), i === 1 ? white : lime, 0, BY, z));
    add(new THREE.BoxGeometry(0.1, 0.02, 0.1), yellow, 0, 0.068, 0.12);

    add(octZ(0.028, 0.028, 0.17), navy, 0, BY, 0.285);
    for (const z of [0.25, 0.29]) add(new THREE.TorusGeometry(0.056, 0.011, 4, 8), yellow, 0, BY, z, 0, 0, Math.PI / 8);
    add(octZ(0.1, 0.034, 0.12), red, 0, BY, 0.43);
    add(octZ(0.084, 0.084, 0.004), darkRed, 0, BY, 0.488);
    add(octZ(0.006, 0.006, 0.16), navy, 0, BY, 0.5);
    add(new THREE.SphereGeometry(0.018, 8, 6), red, 0, BY, 0.585);

    add(new THREE.BoxGeometry(0.008, 0.008, 0.15), red, 0, 0.235, 0.235, -1.06, 0, 0);
    add(new THREE.TorusGeometry(0.042, 0.009, 4, 8), yellow, 0, 0.31, 0.28, 0, 0, Math.PI / 8);
    add(new THREE.BoxGeometry(0.07, 0.005, 0.005), yellow, 0, 0.31, 0.28);
    add(new THREE.BoxGeometry(0.005, 0.07, 0.005), yellow, 0, 0.31, 0.28);

    const rearPost = add(new THREE.BoxGeometry(0.01, 0.09, 0.01), yellow, 0, 0.267, 0.0);
    const ringCenter = add(new THREE.BoxGeometry(0.006, 0.006, 0.006), yellow, 0, 0.309, 0.28);
    ringCenter.visible = false;
    wrapper.userData = {
        isExogun: true,
        isHd: 'exogun',
        body: bodyGroup,
        rightHanded: true,
        ownViewRig: true,
        tiltGroup,
        kickGroup,
        bodyGroup,
        glowMats: [lime, white],
        adsRearSight: rearPost,
        adsFrontSight: ringCenter,
        muzzleLocal: new THREE.Vector3(0, BY, 0.49),
        kickT: 0,
        gun: {
            magAmmo: EXO.magSize,
            maxAmmo: EXO.magSize,
            reserve: EXO.reserve,
            reserveCap: EXO.reserve,
            isMagIn: true,
            chamber: 'EMPTY',
            magOut: 0,
            knobPull: 0,
            kick: 0,
            firing: false,
            reloading: false,
            lastFireTime: -999,
        },
    };
    return applyPlasticFinish(wrapper);
}
const heldExoModel = buildExogunModel();
function roundRefillExo() {
    const g = heldExoModel.userData.gun;
    g.magAmmo = g.maxAmmo;
    g.reserve = g.reserveCap;
    g.reloading = false;
    exoState.rel.t = -1;
}
WEAPON_REGISTRY.exogun = {
    key: 'exogun',
    isRifle: false,
    buildModel: buildExogunModel,
    scale: 1,

    armStretch: 1.0,
    drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
    aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
    refillAmmo: roundRefillExo,
    duelReserve: false,
};

let _exoOrbParts = null;
function buildExoOrbModel() {
    if (!_exoOrbParts)
        _exoOrbParts = {
            core: new THREE.IcosahedronGeometry(0.2, 0),
            shell: new THREE.IcosahedronGeometry(0.29, 0),
            inner: new THREE.OctahedronGeometry(0.11, 0),
            coreMat: new THREE.MeshStandardMaterial({
                color: 0xb8ff4a,
                emissive: 0x7fe01a,
                emissiveIntensity: 1.5,
                roughness: 0.3,
                flatShading: true,
            }),
            shellMat: new THREE.MeshStandardMaterial({
                color: 0xd8ff9a,
                emissive: 0x9dff3a,
                emissiveIntensity: 0.6,
                roughness: 0.2,
                transparent: true,
                opacity: 0.45,
                depthWrite: false,
                flatShading: true,
            }),
            innerMat: new THREE.MeshStandardMaterial({
                color: 0xf6ffe8,
                emissive: 0xeaffd0,
                emissiveIntensity: 1.2,
                flatShading: true,
            }),
        };
    const P = _exoOrbParts,
        g = new THREE.Group();
    g.add(new THREE.Mesh(P.core, P.coreMat));
    const sh = new THREE.Mesh(P.shell, P.shellMat);
    sh.renderOrder = 3;
    g.add(sh);
    const inner = new THREE.Mesh(P.inner, P.innerMat);
    g.add(inner);
    g.userData.inner = inner;
    g.traverse((o) => {
        if (o.isMesh) o.raycast = () => {};
    });
    return g;
}

function playExoShotSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.15, Math.min(1, 1.2 - d / 45));

    const o = ctx.createOscillator(),
        og = ctx.createGain(),
        f = ctx.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(1500, now);
    o.frequency.exponentialRampToValueAtTime(380, now + 0.16);
    f.type = 'lowpass';
    f.frequency.value = 3200;
    og.gain.setValueAtTime(0.26 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    o.connect(f);
    f.connect(og);
    og.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + 0.22);
    const o2 = ctx.createOscillator(),
        g2 = ctx.createGain();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(260, now);
    o2.frequency.exponentialRampToValueAtTime(90, now + 0.14);
    g2.gain.setValueAtTime(0.4 * vol, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    o2.connect(g2);
    g2.connect(gunAudio.destination);
    o2.start(now);
    o2.stop(now + 0.18);
}

function playExoBurstSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.12, Math.min(1, 1.2 - d / 40));
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'exoBurst', 0.3, sfxDecay(0.2));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.frequency.exponentialRampToValueAtTime(700, now + 0.2);
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.55 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
    const o = ctx.createOscillator(),
        og = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(520, now);
    o.frequency.exponentialRampToValueAtTime(110, now + 0.18);
    og.gain.setValueAtTime(0.4 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    o.connect(og);
    og.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + 0.22);
}

function playExoSlingSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.1, Math.min(1, 1.1 - d / 30));
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'exoSling', 0.5, sfxDecay(0.45));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(500, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.16);
    bp.frequency.exponentialRampToValueAtTime(600, now + 0.55);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.4 * vol, now + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}

function exoMuzzleWorld(model, out) {
    const ud = model.userData;
    ud.bodyGroup.updateMatrixWorld(true);
    return ud.bodyGroup.localToWorld((out || new THREE.Vector3()).copy(ud.muzzleLocal));
}

function computeExoLaunch() {
    camera.updateMatrixWorld(true);
    const eye = camera.getWorldPosition(new THREE.Vector3());
    const fwd = camera.getWorldDirection(new THREE.Vector3()).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize(),
        up = new THREE.Vector3().crossVectors(right, fwd).normalize();
    const ang = Math.random() * Math.PI * 2,
        rad = Math.sqrt(Math.random()) * Math.tan((EXO.spreadDeg * Math.PI) / 180);
    const dir = fwd
        .clone()
        .addScaledVector(right, Math.cos(ang) * rad)
        .addScaledVector(up, Math.sin(ang) * rad)
        .normalize();
    const startDist = state.thirdPerson
        ? eye.distanceTo(player.position.clone().setY(player.position.y + EYE_HEIGHT)) + 0.6
        : 0.7;
    let pos = eye.clone().addScaledVector(fwd, startDist);
    raycaster.set(eye, fwd);
    const wallHits = raycaster.intersectObjects(collidableMeshes, false);
    if (wallHits.length > 0 && wallHits[0].distance < startDist)
        pos = eye.clone().addScaledVector(fwd, Math.max(0.05, wallHits[0].distance - 0.2));
    return { pos, vel: dir.multiplyScalar(EXO.speed) };
}

function tryFireExo(due) {
    // due: 押しっぱなしの時の、撃つはずだった時刻(秒)
    if (!isExoHeldNow() || equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement || grappledStunned())
        return false;
    if (exoState.rel.t >= 0) return false;
    const g = heldExoModel.userData.gun;
    const now = performance.now() / 1000;
    if (now - g.lastFireTime < EXO.fireInterval - 0.002) return false;
    if (g.magAmmo <= 0) {
        if (now - g.lastFireTime > 0.3) {
            gunAudio.playDryClick();
            g.lastFireTime = now;
        }
        return false;
    }
    g.lastFireTime = due || now;
    g.magAmmo--;
    const start = computeExoLaunch();
    const pr = spawnProjectile('exo', start.pos, start.vel, localPlayerId, true);
    pr.originPos = start.pos.clone();
    broadcastFireEvent('exogun', {
        px: +start.pos.x.toFixed(3),
        py: +start.pos.y.toFixed(3),
        pz: +start.pos.z.toFixed(3),
        vx: +start.vel.x.toFixed(3),
        vy: +start.vel.y.toFixed(3),
        vz: +start.vel.z.toFixed(3),
    });
    playExoShotSound(null);
    exoMuzzleFx(heldExoModel);
    crosshairKick = 7;
    if (!state.thirdPerson) {
        fpRecoilOffset.z += 0.022;
        fpRecoilPitch -= 0.03;
    }
    updateAmmoUI();
    return true;
}

function exoMuzzleFx(model) {
    const ud = model && model.userData;
    if (!ud || !ud.isExogun) return;
    ud.kickT = 0.14;
    const mp = exoMuzzleWorld(model);
    spawnSoftGlowFlash(mp, 0xb8ff4a, 1.4, 120);
    for (let i = 0; i < 5; i++)
        fxSpawn(
            'spark',
            mp,
            new THREE.Vector3((Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 2.5),
            0.25,
            0.04,
            0xc8ff6a,
            { drag: 3 }
        );
}

function triggerExoReload() {
    if (!isExoHeldNow() || exoState.rel.t >= 0 || equipAnim.state !== 'idle' || pvp.isDown || grappledStunned()) return;
    const g = heldExoModel.userData.gun;
    if (g.magAmmo >= g.maxAmmo) return;

    if (g.reserve <= 0 && !duel.active) g.reserve = EXO.reserve;
    if (g.reserve <= 0) {
        updateAmmoUI();
        return;
    }
    stopAutoFireHold();
    if (state.adsActive) setAdsActive(false);
    g.reloading = true;
    exoState.rel.t = 0;
    playExoSlingSound(null);
    broadcastReloadEvent('exogun', false);
    updateAmmoUI();
}

function finishExoReload() {
    const g = heldExoModel.userData.gun;
    const take = Math.min(g.maxAmmo - g.magAmmo, g.reserve);
    g.magAmmo += take;
    g.reserve -= take;
    g.reloading = false;
    updateAmmoUI();
}

const _exoE = new THREE.Euler();
function updateExoModelFx(model, st, delta) {
    const ud = model && model.userData;
    if (!ud || !ud.isExogun) return;
    if (st && st.t >= 0) {
        st.t += delta;
        if (st.t >= EXO.reloadSec) st.t = -1;
    }
    const S = EXO.sling;
    let k = 0;
    if (st && st.t >= 0) {
        const p = st.t / EXO.reloadSec;
        if (p < S.inEnd) k = easeOutCubic(p / S.inEnd);
        else if (p < S.holdEnd) k = 1;
        else k = 1 - easeInOutQuad((p - S.holdEnd) / (1 - S.holdEnd));
    }
    if (ud.kickT > 0) ud.kickT = Math.max(0, ud.kickT - delta);
    const kk = ud.kickT / 0.14;
    ud.kickGroup.rotation.x = -0.12 * kk;
    ud.kickGroup.position.z = -0.018 * kk;
    const glow = 1.1 + 1.6 * kk + 0.8 * k;
    ud.glowMats[0].emissiveIntensity = glow;
    ud.glowMats[1].emissiveIntensity = 0.9 + 1.2 * kk;
}

function updateExoOrb(p, stepResult, delta) {
    const inner = p.mesh.userData.inner;
    if (inner) {
        inner.rotation.x += delta * 7;
        inner.rotation.y += delta * 5;
    }
    if (Math.random() < 0.7)
        fxSpawn(
            'spark',
            p.pos
                .clone()
                .add(
                    new THREE.Vector3(
                        (Math.random() - 0.5) * 0.3,
                        (Math.random() - 0.5) * 0.3,
                        (Math.random() - 0.5) * 0.3
                    )
                ),
            p.vel.clone().multiplyScalar(-0.04),
            0.3 + Math.random() * 0.2,
            0.06,
            Math.random() < 0.5 ? 0xb8ff4a : 0xeaffc0,
            { drag: 2.5, fade: 1 }
        );
    const from = p.prevPos || p.pos.clone();
    let best = null;
    const seg = p.pos.clone().sub(from),
        len = seg.length();
    if (len > 1e-4) {
        const dir = seg.clone().divideScalar(len);
        raycaster.set(from, dir);
        raycaster.far = len;
        const hits = raycaster.intersectObjects(collidableMeshes, false);
        raycaster.far = Infinity;
        if (hits.length > 0)
            best = { d: hits[0].distance, pos: hits[0].point.clone().addScaledVector(dir, -0.15), direct: null };
        if (p.isLocalOwner) {
            const hit = findRpgDirectHit(from, p.pos, EXO.directRadius);
            if (hit && (!best || hit.d < best.d)) best = hit;
        }
    }
    p.prevPos = p.pos.clone();
    if (best) return { pos: best.pos, direct: best.direct };
    if (stepResult.collided || p.life > EXO.maxLife) return { pos: p.pos.clone(), direct: null };
    return null;
}

function exoFalloffMult(dist) {
    if (dist <= EXO.falloffStart) return 1;
    if (dist >= EXO.falloffEnd) return EXO.minMult;
    return 1 - ((1 - EXO.minMult) * (dist - EXO.falloffStart)) / (EXO.falloffEnd - EXO.falloffStart);
}

function exoDirectIsHead(direct) {
    if (!direct) return false;
    if (direct.dummy)
        return direct.pos.distanceTo(direct.dummy.userData.headHit.getWorldPosition(new THREE.Vector3())) < 0.05;
    if (direct.remoteId && remotePlayers[direct.remoteId]) {
        const t = remotePlayers[direct.remoteId].mesh.userData.torso.getWorldPosition(new THREE.Vector3());
        return direct.pos.y > t.y + 0.3;
    }
    return false;
}

function burstExoOrb(pos, ownerId, isLocalOwner, direct, origin) {
    playExoBurstSound(pos);
    jumpPadBlast(pos, EXO.splashRadius, EXO.dmgBody, isLocalOwner);
    spawnSoftGlowFlash(pos, 0xb8ff4a, 3.2, 200);
    for (let i = 0; i < 18; i++) {
        const v = new THREE.Vector3((Math.random() - 0.5) * 8, Math.random() * 6, (Math.random() - 0.5) * 8);
        fxSpawn('spark', pos, v, 0.35 + Math.random() * 0.3, 0.06 + Math.random() * 0.04, i % 3 ? 0xb8ff4a : 0xf2ffd8, {
            gravity: -10,
            drag: 1.4,
            fade: 1,
        });
    }
    fxSpawn('ring', pos.clone().setY(pos.y + 0.05), new THREE.Vector3(), 0.35, EXO.splashRadius * 0.4, 0xb8ff4a, {
        grow: 2.6,
        fade: 0.8,
    });
    if (!isLocalOwner) return;
    const mult = exoFalloffMult(origin ? origin.distanceTo(pos) : 0);
    const r1 = (v) => Math.round(v * 10) / 10;
    const body = r1(EXO.dmgBody * mult),
        head = r1(EXO.dmgHead * mult);
    if (direct) {
        const isHead = exoDirectIsHead(direct),
            D = isHead ? head : body;
        if (direct.dummy) applyDirectDamageToDummy(direct.dummy, D, direct.pos, 'exogun');
        else if (direct.remoteId) {
            spawnDamagePopup(
                direct.pos,
                D,
                isHead,
                damagePopupStackKey('exogun', remotePopupTargetKey(direct.remoteId))
            );
            if (onlineEnabled && fbDb && currentRoomId) {
                fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(direct.remoteId))
                    .push()
                    .set({
                        from: localPlayerId,
                        part: isHead ? 'head' : 'body',
                        weaponKind: 'exogun',
                        amount: D,
                        ts: Date.now(),
                    });
            }
        }
    }

    const sp = r1(body * EXO.splashMult);
    applyAreaDamage(pos, EXO.splashRadius, sp, sp, 0, 'exogun', ownerId, true, {
        dummy: direct ? direct.dummy || null : null,
        remoteId: direct ? direct.remoteId || null : null,
        noSelf: true,
    });
}

function updateExo(delta) {
    const g = heldExoModel.userData.gun;
    if (!isExoHeldNow() || pvp.isDown) {
        if (exoState.rel.t >= 0 || g.reloading) {
            exoState.rel.t = -1;
            g.reloading = false;
        }
    }
    const was = exoState.rel.t >= 0;
    updateExoModelFx(heldExoModel, exoState.rel, delta);
    if (was && exoState.rel.t < 0 && g.reloading) finishExoReload();
}
