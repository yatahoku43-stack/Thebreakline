const GRAPPLER = {
    range: 28,
    hookSpeed: 73.5,
    pullSpeed: 6.0 * 1.5 * 4,
    retractSpeed: 45,
    cooldown: 8.0,
    missCooldown: 1.0,
    moveSpeedMult: 0.95,
    selfStopDist: 1.1,
    enemyStopDist: 1.5,
    stunAfter: 0.5,
    maxPullTime: 2.2,
    hookHitRadius: 0.7,
};
const GRAPPLER_SCALE = 0.26;
const GRAPPLER_ARM_STRETCH = 1.0;

function buildGrapplerClaw() {
    const bladeMat = new THREE.MeshStandardMaterial({
        color: 0x3b4158,
        roughness: 0.5,
        metalness: 0.3,
        flatShading: true,
    });
    const darkMat = new THREE.MeshStandardMaterial({
        color: 0x15161b,
        roughness: 0.55,
        metalness: 0.3,
        flatShading: true,
    });
    const boltMat = new THREE.MeshStandardMaterial({
        color: 0x6b6e78,
        roughness: 0.4,
        metalness: 0.4,
        flatShading: true,
    });
    const claw = new THREE.Group();

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8), darkMat);
    hub.rotation.x = Math.PI / 2;
    claw.add(hub);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 8), darkMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.z = 0.2;
    claw.add(cap);

    const PTS = [
        [0.14, 0.02],
        [0.4, 0.08],
        [0.62, 0.0],
        [0.78, -0.18],
        [0.84, -0.4],
        [0.78, -0.6],
    ];
    const WID = [0.2, 0.18, 0.15, 0.12, 0.09, 0.05];
    for (let k = 0; k < 4; k++) {
        const prong = new THREE.Group();
        prong.rotation.z = Math.PI / 4 + (k * Math.PI) / 2;
        for (let i = 0; i < PTS.length - 1; i++) {
            const [r0, z0] = PTS[i],
                [r1, z1] = PTS[i + 1];
            const dx = r1 - r0,
                dz = z1 - z0,
                len = Math.hypot(dx, dz);
            const seg = new THREE.Mesh(new THREE.BoxGeometry((WID[i] + WID[i + 1]) / 2, 0.06, len + 0.03), bladeMat);
            seg.position.set((r0 + r1) / 2, 0, (z0 + z1) / 2);
            seg.rotation.y = Math.atan2(dx, dz);
            prong.add(seg);
        }

        const plate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.22), darkMat);
        plate.position.set(0.2, 0, 0.0);
        prong.add(plate);
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 6), boltMat);
        bolt.position.set(0.2, 0.07, 0.0);
        prong.add(bolt);
        claw.add(prong);
    }
    return claw;
}

function buildGrapplerModel() {
    const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x1b1c21,
        roughness: 0.5,
        metalness: 0.3,
        flatShading: true,
    });
    const ridgeMat = new THREE.MeshStandardMaterial({
        color: 0x2a2c33,
        roughness: 0.45,
        metalness: 0.3,
        flatShading: true,
    });
    const ringMat = new THREE.MeshStandardMaterial({
        color: 0x5d606a,
        roughness: 0.4,
        metalness: 0.4,
        flatShading: true,
    });
    const wrapper = new THREE.Group();
    const g = new THREE.Group();

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.9, 8), bodyMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.06, -0.02);
    g.add(barrel);
    const rearCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 8), ridgeMat);
    rearCap.rotation.x = Math.PI / 2;
    rearCap.position.set(0, 0.06, -0.5);
    g.add(rearCap);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.065, 6, 8), ringMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0.27, -0.02, -0.32);
    g.add(ring);
    const ringHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 8), bodyMat);
    ringHub.rotation.z = Math.PI / 2;
    ringHub.position.set(0.25, -0.02, -0.32);
    g.add(ringHub);

    for (const hz of [-0.28, 0.14]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.09), bodyMat);
        post.position.set(0, 0.4, hz);
        g.add(post);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.51), bodyMat);
    bar.position.set(0, 0.53, -0.07);
    g.add(bar);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.26), bodyMat);
    grip.position.set(0, -0.36, -0.28);
    grip.rotation.x = 0.28;
    g.add(grip);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.14, 8), ridgeMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.06, 0.48);
    g.add(collar);
    const collar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.1, 8), bodyMat);
    collar2.rotation.x = Math.PI / 2;
    collar2.position.set(0, 0.06, 0.6);
    g.add(collar2);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 8), ringMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0.06, 0.74);
    g.add(shaft);
    const clawGroup = buildGrapplerClaw();
    clawGroup.position.set(0, 0.06, 0.95);
    g.add(clawGroup);

    g.position.set(0, 0.3, 0.26);
    wrapper.add(g);
    wrapper.scale.setScalar(GRAPPLER_SCALE);
    wrapper.userData = {
        isGrappler: true,
        isHd: 'grappler',
        body: g,
        rightHanded: true,
        ownViewRig: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        clawGroup,
    };
    return applyPlasticFinish(wrapper);
}
const heldGrapplerModel = buildGrapplerModel();
function isGrapplerHeldNow() {
    return isHolding('grappler');
}
WEAPON_REGISTRY.grappler = {
    key: 'grappler',
    isRifle: false,
    buildModel: buildGrapplerModel,
    scale: GRAPPLER_SCALE,
    armStretch: 1.0,
    drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
    aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
};

const GRAPPLE_ROPE_MAT = new THREE.MeshStandardMaterial({ color: 0x23252c, roughness: 0.7, metalness: 0.2 });
function makeGrappleVisual() {
    const hook = buildGrapplerClaw();
    hook.scale.setScalar(GRAPPLER_SCALE);
    applyPlasticFinish(hook);

    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6, 1, true), GRAPPLE_ROPE_MAT);
    return { hook, rope, inScene: false };
}
const _grUp = new THREE.Vector3(0, 1, 0),
    _grTmp = new THREE.Vector3(),
    _grTmp2 = new THREE.Vector3();
function showGrappleVisual(vis, on) {
    if (on === vis.inScene) return;
    vis.inScene = on;
    if (on) {
        scene.add(vis.hook);
        scene.add(vis.rope);
    } else {
        scene.remove(vis.hook);
        scene.remove(vis.rope);
    }
}

function placeGrappleVisual(vis, from, pos, dir) {
    vis.hook.position.copy(pos);
    if (dir && dir.lengthSq() > 1e-6) {
        _grTmp.copy(pos).add(dir);
        vis.hook.lookAt(_grTmp);
    }
    const len = from.distanceTo(pos);
    vis.rope.visible = len > 0.05;
    if (len > 0.05) {
        vis.rope.position.copy(from).add(pos).multiplyScalar(0.5);
        _grTmp2.copy(pos).sub(from).normalize();
        vis.rope.quaternion.setFromUnitVectors(_grUp, _grTmp2);
        vis.rope.scale.set(1, len, 1);
    }
}

function grappleMuzzleOf(model, out) {
    const ud = model && model.userData;
    if (!ud || !ud.clawGroup) return out.set(0, 0, 0);
    return ud.clawGroup.getWorldPosition(out);
}

function playGrappleFireSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'grappleShot', 0.3, sfxDecay(0.25));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1800, now);
    bp.frequency.exponentialRampToValueAtTime(600, now + 0.25);
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
    gunAudio.playMechanicalSnap(false);
}

function playGrappleHitSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.2, Math.min(1, 1.2 - d / 25));

    const osc = ctx.createOscillator(),
        og = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(900, now);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.08);
    og.gain.setValueAtTime(0.25 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(og);
    og.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.13);
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'snap', 0.08, sfxDecay(0.2));
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.7 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    src.connect(hp);
    hp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}

function playGrappleReelSound(seconds) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const osc = ctx.createOscillator(),
        g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.linearRampToValueAtTime(220, now + seconds);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.07, now + 0.05);
    g.gain.setValueAtTime(0.07, now + Math.max(0.06, seconds - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(lp);
    lp.connect(g);
    g.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
}

const grapple = {
    phase: 'idle',
    vis: null,
    pos: new THREE.Vector3(),
    dir: new THREE.Vector3(),
    startOff: new THREE.Vector3(),
    travelled: 0,
    t: 0,
    stuckT: 0,
    target: new THREE.Vector3(),
    reelId: null,
    reelDummy: null,
    cooldownLeft: 0,
    cooldownTotal: GRAPPLER.cooldown,
};

function grappleSelfMoving() {
    return grapple.phase === 'pull';
}

function grapplerSpeedMult() {
    return isGrapplerHeldNow() ? GRAPPLER.moveSpeedMult : 1.0;
}

function setGrappleCooldown(sec) {
    grapple.cooldownLeft = sec;
    grapple.cooldownTotal = sec;
}

function tryGrapple() {
    if (!isGrapplerHeldNow() || grapple.phase !== 'idle' || grapple.cooldownLeft > 0) return false;
    if (equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement || grappledStun.active) return false;
    camera.updateMatrixWorld(true);
    const eye = camera.getWorldPosition(new THREE.Vector3());
    grapple.dir.copy(camera.getWorldDirection(new THREE.Vector3())).normalize();
    grapple.pos.copy(eye);
    const muzzle = grappleMuzzleOf(heldGrapplerModel, new THREE.Vector3());
    grapple.startOff.copy(muzzle).sub(eye);
    grapple.travelled = 0;
    grapple.t = 0;
    grapple.reelId = null;
    grapple.reelDummy = null;
    grapple.phase = 'fly';
    if (!grapple.vis) grapple.vis = makeGrappleVisual();
    showGrappleVisual(grapple.vis, true);
    heldGrapplerModel.userData.clawGroup.visible = false;
    placeGrappleVisual(grapple.vis, muzzle, muzzle, grapple.dir);
    playGrappleFireSound();
    crosshairKick = 6;
    updateAmmoUI();
    return true;
}

function grappleSweep(from, dir, len) {
    let best = null;
    raycaster.set(from, dir);
    raycaster.far = len;
    const hits = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.far = Infinity;
    if (hits.length > 0) best = { kind: 'wall', dist: hits[0].distance, point: hits[0].point.clone() };

    const test = (center, kind, ref) => {
        _grTmp.copy(center).sub(from);
        const along = Math.max(0, Math.min(len, _grTmp.dot(dir)));
        _grTmp2.copy(from).addScaledVector(dir, along);
        if (_grTmp2.distanceTo(center) > GRAPPLER.hookHitRadius) return;
        if (!best || along < best.dist) best = { kind, dist: along, point: center.clone(), ref };
    };
    for (const rid in remotePlayers) {
        const entry = remotePlayers[rid];
        if (!entry || entry.isDown || entry.remoteGameMode !== gameMode || !isEnemyTarget(rid)) continue;
        test(entry.mesh.userData.torso.getWorldPosition(new THREE.Vector3()), 'player', rid);
    }
    for (const dummy of dummyTargets) {
        if (dummy.userData.respawnTimer > 0 || !dummy.userData.bodyHit) continue;
        test(dummy.userData.bodyHit.getWorldPosition(new THREE.Vector3()), 'dummy', dummy);
    }
    return best;
}

function grappleArrivalJump() {
    state.velocityY = JUMP_SPEED;
    state.onGround = false;
    gunAudio.playFistWhoosh();
}

function startGrappleRetract() {
    grapple.phase = 'retract';
    grapple.reelId = null;
    grapple.reelDummy = null;
}

function finishGrapple() {
    grapple.phase = 'idle';
    if (grapple.vis) showGrappleVisual(grapple.vis, false);
    heldGrapplerModel.userData.clawGroup.visible = true;
    updateAmmoUI();
}

function cancelGrapple() {
    if (grapple.phase === 'idle') return;
    if (grapple.phase === 'pull') state.velocityY = 0;
    finishGrapple();
}
let grappleCdShown = -1;
function updateGrapple(delta) {
    if (grapple.cooldownLeft > 0) grapple.cooldownLeft = Math.max(0, grapple.cooldownLeft - delta);

    const cdShow = Math.ceil(grapple.cooldownLeft);
    if (cdShow !== grappleCdShown) {
        grappleCdShown = cdShow;
        if (isGrapplerHeldNow()) updateAmmoUI();
    }
    updateGrappledStun(delta);
    if (grapple.phase === 'idle') return;
    if (!isGrapplerHeldNow() || pvp.isDown) {
        cancelGrapple();
        return;
    }
    grapple.t += delta;
    const muzzle = grappleMuzzleOf(heldGrapplerModel, new THREE.Vector3());
    const vis = grapple.vis;
    if (grapple.phase === 'fly') {
        let want = Math.min(GRAPPLER.hookSpeed * delta, GRAPPLER.range - grapple.travelled);
        let hit = null;
        while (want > 0.0001 && !hit) {
            const stepLen = Math.min(0.35, want);
            hit = grappleSweep(grapple.pos, grapple.dir, stepLen);
            const adv = hit ? hit.dist : stepLen;
            grapple.pos.addScaledVector(grapple.dir, adv);
            grapple.travelled += adv;
            want -= stepLen;
        }

        const k = Math.max(0, 1 - grapple.travelled / 3);
        const shown = _grTmp.copy(grapple.pos).addScaledVector(grapple.startOff, k).clone();
        placeGrappleVisual(vis, muzzle, shown, grapple.dir);
        if (hit) {
            playGrappleHitSound(hit.point);
            spawnBulletImpact(hit.point.clone(), 0xc8ccd8, hit.kind === 'wall' ? hit : null);
            setGrappleCooldown(GRAPPLER.cooldown);
            if (hit.kind === 'wall') {
                grapple.phase = 'pull';
                grapple.t = 0;
                grapple.stuckT = 0;

                grapple.target.copy(hit.point).addScaledVector(grapple.dir, -0.35);
                vis.hook.position.copy(hit.point);
                state.sliding = false;
                playGrappleReelSound(
                    Math.min(GRAPPLER.maxPullTime, hit.point.distanceTo(player.position) / GRAPPLER.pullSpeed + 0.1)
                );
                broadcastFireEvent('grappler', {
                    k: 1,
                    tx: +hit.point.x.toFixed(2),
                    ty: +hit.point.y.toFixed(2),
                    tz: +hit.point.z.toFixed(2),
                });
            } else {
                grapple.phase = 'reel';
                grapple.t = 0;
                if (hit.kind === 'player') {
                    grapple.reelId = hit.ref;
                    sendGrappleHit(hit.ref);
                } else {
                    grapple.reelDummy = hit.ref;
                }
                playGrappleReelSound(
                    Math.min(GRAPPLER.maxPullTime, hit.point.distanceTo(player.position) / GRAPPLER.pullSpeed + 0.1)
                );
                broadcastFireEvent('grappler', {
                    k: 2,
                    tx: +hit.point.x.toFixed(2),
                    ty: +hit.point.y.toFixed(2),
                    tz: +hit.point.z.toFixed(2),
                    p: hit.kind === 'player' ? hit.ref : '',
                });
            }
            updateAmmoUI();
        } else if (grapple.travelled >= GRAPPLER.range - 0.0001) {
            setGrappleCooldown(GRAPPLER.missCooldown);
            const end = grapple.pos.clone();
            broadcastFireEvent('grappler', {
                k: 0,
                tx: +end.x.toFixed(2),
                ty: +end.y.toFixed(2),
                tz: +end.z.toFixed(2),
            });
            startGrappleRetract();
        }
        return;
    }
    if (grapple.phase === 'pull') {
        const center = _grTmp.set(player.position.x, player.position.y + PLAYER_HEIGHT * 0.5, player.position.z);
        const toT = grapple.target.clone().sub(center);
        const dist = toT.length();
        placeGrappleVisual(vis, muzzle, vis.hook.position, toT.clone().normalize());
        if (dist <= GRAPPLER.selfStopDist) {
            grappleArrivalJump();
            startGrappleRetract();
            return;
        }
        if (grapple.t >= GRAPPLER.maxPullTime) {
            state.velocityY = Math.min(2.5, Math.max(0, toT.y * 2));
            startGrappleRetract();
            return;
        }
        toT.divideScalar(dist);
        let want = Math.min(GRAPPLER.pullSpeed * delta, dist - GRAPPLER.selfStopDist);
        let stuck = false;
        while (want > 0.0001) {
            const stepLen = Math.min(0.3, want);
            const hx = toT.x * stepLen,
                hz = toT.z * stepLen;
            const bx = player.position.x,
                bz = player.position.z;
            const hlen = Math.hypot(hx, hz);
            tryMove(hx, hz);
            let movedH = Math.hypot(player.position.x - bx, player.position.z - bz);

            if (hlen > 0.05 && movedH < hlen * 0.3) {
                const lifts = [0.4, 0.8, 1.2, 1.6, 2.0, 2.6];
                for (const lift of lifts) {
                    const y2 = player.position.y + lift;
                    if (y2 + PLAYER_HEIGHT * 0.5 > grapple.target.y + 0.8) break;
                    if (!resolveCollision(bx + hx, bz, y2) || !resolveCollision(bx, bz + hz, y2)) {
                        player.position.y = y2;
                        tryMove(hx, hz);
                        movedH = Math.hypot(player.position.x - bx, player.position.z - bz);
                        break;
                    }
                }
                if (movedH < hlen * 0.3) {
                    stuck = true;
                }
            }
            const ny = player.position.y + toT.y * stepLen;
            const gy = groundHeightAt(player.position.x, player.position.z, ny);
            player.position.y = Math.max(gy, ny);
            want -= stepLen;
            if (stuck) break;
        }
        state.velocityY = 0;
        state.onGround = false;

        grapple.stuckT = stuck ? grapple.stuckT + delta : 0;
        if (grapple.stuckT > 0.12 && grapple.t > 0.15) {
            grappleArrivalJump();
            startGrappleRetract();
        }
        return;
    }
    if (grapple.phase === 'reel') {
        let tp = null;
        if (grapple.reelId) {
            const entry = remotePlayers[grapple.reelId];
            if (entry && !entry.isDown) tp = entry.mesh.userData.torso.getWorldPosition(new THREE.Vector3());
        } else if (grapple.reelDummy) {
            const dm = grapple.reelDummy;
            const toMe = new THREE.Vector3(player.position.x - dm.position.x, 0, player.position.z - dm.position.z);
            const d = toMe.length();
            if (d > GRAPPLER.enemyStopDist)
                dm.position.addScaledVector(
                    toMe.normalize(),
                    Math.min(GRAPPLER.pullSpeed * delta, d - GRAPPLER.enemyStopDist)
                );
            if (dm.userData.bodyHit) tp = dm.userData.bodyHit.getWorldPosition(new THREE.Vector3());
        }
        if (!tp) {
            startGrappleRetract();
            return;
        }
        placeGrappleVisual(vis, muzzle, tp, tp.clone().sub(muzzle).normalize());
        const flat = Math.hypot(tp.x - player.position.x, tp.z - player.position.z);
        if (flat <= GRAPPLER.enemyStopDist + 0.25 || grapple.t >= GRAPPLER.maxPullTime) startGrappleRetract();
        return;
    }
    if (grapple.phase === 'retract') {
        const toM = muzzle.clone().sub(vis.hook.position);
        const d = toM.length();
        const step = GRAPPLER.retractSpeed * delta;
        if (d <= step || d < 0.05) {
            finishGrapple();
            return;
        }
        const np = vis.hook.position.clone().addScaledVector(toM.divideScalar(d), step);
        placeGrappleVisual(vis, muzzle, np, muzzle.clone().sub(np).negate());
    }
}

function sendGrappleHit(remoteId) {
    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(remoteId)).push();
    hitRef.set({
        from: localPlayerId,
        part: 'body',
        weaponKind: 'grappler',
        amount: 0,
        ts: Date.now(),
        px: +player.position.x.toFixed(2),
        py: +player.position.y.toFixed(2),
        pz: +player.position.z.toFixed(2),
    });
}

const grappledStun = { active: false, pulling: false, t: 0, stunLeft: 0, to: new THREE.Vector3() };
function startGrappledByEnemy(data) {
    if (pvp.isDown) return;
    grappledStun.active = true;
    grappledStun.pulling = true;
    grappledStun.t = 0;
    grappledStun.stunLeft = GRAPPLER.stunAfter;
    grappledStun.to.set(+data.px || 0, +data.py || 0, +data.pz || 0);
    state.sliding = false;
    if (state.adsActive && typeof setAdsActive === 'function') setAdsActive(false);
    playGrappleHitSound(player.position);
    triggerCameraShake(0.45);
    flashHitOverlay();
}

function grappledStunned() {
    return grappledStun.active || isFrozenSelf();
}

function updateGrappledStun(delta) {
    if (!grappledStun.active) return;
    if (pvp.isDown) {
        grappledStun.active = false;
        grappledStun.pulling = false;
        return;
    }
    grappledStun.t += delta;
    if (grappledStun.pulling) {
        const to = grappledStun.to;
        const dx = to.x - player.position.x,
            dz = to.z - player.position.z,
            dy = to.y - player.position.y;
        const flat = Math.hypot(dx, dz);
        if (flat <= GRAPPLER.enemyStopDist || grappledStun.t >= GRAPPLER.maxPullTime) {
            grappledStun.pulling = false;
            state.velocityY = 0;
        } else {
            const d3 = Math.hypot(dx, dy, dz);
            const want = Math.min(GRAPPLER.pullSpeed * delta, flat - GRAPPLER.enemyStopDist);
            const k = want / Math.max(flat, 0.001);
            tryMove(dx * k, dz * k);

            const ny = player.position.y + dy * (want / Math.max(d3, 0.001));
            player.position.y = Math.max(groundHeightAt(player.position.x, player.position.z, ny), ny);
            state.velocityY = 0;
        }
        return;
    }
    grappledStun.stunLeft -= delta;
    if (grappledStun.stunLeft <= 0) grappledStun.active = false;
}

function resetGrappleState() {
    cancelGrapple();
    grapple.cooldownLeft = 0;
    grappledStun.active = false;
    grappledStun.pulling = false;
}

function makeRemoteGrappleState() {
    return { phase: 'idle', vis: null, target: new THREE.Vector3(), kind: 0, hold: 0, pid: '' };
}

function startRemoteGrapple(entry, gunData, data) {
    const st = entry.grapple || (entry.grapple = makeRemoteGrappleState());
    if (!st.vis) st.vis = makeGrappleVisual();
    const model = entry.weaponModel;
    if (!model || !model.userData || !model.userData.clawGroup) return;
    st.target.set(+data.tx || 0, +data.ty || 0, +data.tz || 0);
    st.kind = data.k | 0;
    st.pid = data.p || '';
    const muzzle = grappleMuzzleOf(model, new THREE.Vector3());
    st.hold =
        st.kind === 0 ? 0 : Math.min(GRAPPLER.maxPullTime, muzzle.distanceTo(st.target) / GRAPPLER.pullSpeed + 0.15);
    st.phase = 'fly';
    showGrappleVisual(st.vis, true);
    placeGrappleVisual(st.vis, muzzle, muzzle, st.target.clone().sub(muzzle));
    model.userData.clawGroup.visible = false;
    playGrappleFireSound();
    if (st.kind !== 0)
        setTimeout(
            () => playGrappleHitSound(st.target),
            Math.min(200, (muzzle.distanceTo(st.target) / GRAPPLER.hookSpeed) * 1000)
        );
}

function endRemoteGrapple(entry) {
    const st = entry.grapple;
    if (!st || st.phase === 'idle') return;
    st.phase = 'idle';
    if (st.vis) showGrappleVisual(st.vis, false);
    const model = entry.weaponModel;
    if (model && model.userData && model.userData.clawGroup) model.userData.clawGroup.visible = true;
}

function updateRemoteGrapples(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        const st = entry && entry.grapple;
        if (!st || st.phase === 'idle') continue;
        const model = entry.weaponModel;
        if (!model || !model.userData || !model.userData.clawGroup || entry.weaponKey !== 'grappler' || entry.isDown) {
            endRemoteGrapple(entry);
            continue;
        }
        const muzzle = grappleMuzzleOf(model, new THREE.Vector3());
        const hp = st.vis.hook.position;
        if (st.phase === 'fly') {
            const to = st.target.clone().sub(hp);
            const d = to.length(),
                step = GRAPPLER.hookSpeed * delta;
            if (d <= step) {
                placeGrappleVisual(st.vis, muzzle, st.target, to);
                st.phase = st.kind === 0 ? 'retract' : 'hold';
            } else {
                placeGrappleVisual(st.vis, muzzle, hp.clone().addScaledVector(to.divideScalar(d), step), to);
            }
        } else if (st.phase === 'hold') {
            let at = st.target;
            if (st.pid === localPlayerId)
                at = new THREE.Vector3(player.position.x, player.position.y + PLAYER_HEIGHT * 0.5, player.position.z);
            else if (st.pid && remotePlayers[st.pid])
                at = remotePlayers[st.pid].mesh.userData.torso.getWorldPosition(new THREE.Vector3());
            placeGrappleVisual(st.vis, muzzle, at, at.clone().sub(muzzle));
            st.hold -= delta;
            if (st.hold <= 0) st.phase = 'retract';
        } else {
            const to = muzzle.clone().sub(hp);
            const d = to.length(),
                step = GRAPPLER.retractSpeed * delta;
            if (d <= step || d < 0.05) {
                endRemoteGrapple(entry);
                continue;
            }
            placeGrappleVisual(
                st.vis,
                muzzle,
                hp.clone().addScaledVector(to.divideScalar(d), step),
                to.clone().negate()
            );
        }
    }
}
