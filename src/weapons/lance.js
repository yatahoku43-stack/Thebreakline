const LANCE = {
    thrustDur: 0.15,
    thrustCount: 3,
    recover: 0.06,
    thrustRange: 2.3,
    thrustConeDeg: 22, // 1回の合図で3回突く。押しっぱなしで切れ目なく続く(0.51秒ごとに3回)
    throwCooldown: 1.0,
    pullTime: 0.5,
    retrieveRange: 2.4,
    spinHoldSec: 0.18,
    spinSpeed: 15,
    spinMoveMult: 0.1,
    deflectRadius: 1.15,
    spinSureSec: 1.5,
    spinDeflectChance: 0.9,
    spinStopSec: 0.5,
    bounceSpeed: 13.5,
    stickDepth: 0.22,
    equipDuration: 0.7,
};

const lanceState = {
    hasLance: true,
    throwCd: 0,
    comboCd: 0,
    adsDown: false,
    adsT: 0,
    spinning: false,
    hitIdx: -1,
    anim: { thrustT: -1, spinW: 0, spinAng: 0, thrown: false },
    pull: null,
    bounceCd: 0,
};
function isLanceHeldNow() {
    return isHolding('lance');
}

function lanceWindingDown() {
    const a = lanceState.anim;
    return !lanceState.spinning && (!!a.stop || a.spinW > 0.03);
}
function lanceSpeedMult() {
    return isLanceHeldNow() && (lanceState.spinning || lanceWindingDown()) ? LANCE.spinMoveMult : 1.0;
}
function lanceAnimOf(mesh) {
    if (mesh === player) return lanceState.anim;
    const entry = findRemoteEntryByMesh(mesh);
    if (!entry) return null;
    if (!entry.lanceAnim) entry.lanceAnim = { thrustT: -1, spinW: 0, spinAng: 0, thrown: false };
    return entry.lanceAnim;
}
function playLanceThrustSound(pos, i) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0,
        vol = Math.max(0.15, Math.min(1, 1.2 - d / 30));
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'lanceWhoosh', 0.2, sfxDecay(0.35));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900 + (i || 0) * 250, now);
    bp.frequency.exponentialRampToValueAtTime(2600, now + 0.12);
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}
function playLanceThrowSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0,
        vol = Math.max(0.2, Math.min(1, 1.25 - d / 40));
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'lanceThrow', 0.45, sfxDecay(0.4));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(500, now);
    bp.frequency.exponentialRampToValueAtTime(1800, now + 0.35);
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.7 * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(bp);
    bp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now);
}
function playLanceStickSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0,
        vol = Math.max(0.15, Math.min(1, 1.25 - d / 40));

    const o = ctx.createOscillator(),
        og = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(160, now);
    o.frequency.exponentialRampToValueAtTime(55, now + 0.12);
    og.gain.setValueAtTime(0.8 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    o.connect(og);
    og.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + 0.16);
    const t = ctx.createOscillator(),
        tg = ctx.createGain(),
        lfo = ctx.createOscillator(),
        lg = ctx.createGain();
    t.type = 'triangle';
    t.frequency.value = 220;
    lfo.frequency.value = 28;
    lg.gain.value = 0.12 * vol;
    lfo.connect(lg);
    lg.connect(tg.gain);
    tg.gain.setValueAtTime(0.12 * vol, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    t.connect(tg);
    tg.connect(gunAudio.destination);
    t.start(now);
    lfo.start(now);
    t.stop(now + 0.52);
    lfo.stop(now + 0.52);
}
function playLancePullSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0,
        vol = Math.max(0.15, Math.min(1, 1.2 - d / 30));
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'lancePull', 0.3, sfxDecay(0.5));
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1400;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.45 * vol, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    src.connect(hp);
    hp.connect(g);
    g.connect(gunAudio.destination);
    src.start(now + 0.12);
    gunAudio.playMechanicalSnap(false);
}
function playLanceBounceSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const o = ctx.createOscillator(),
        og = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(140, now);
    o.frequency.exponentialRampToValueAtTime(420, now + 0.18);
    og.gain.setValueAtTime(0.5, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    o.connect(og);
    og.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + 0.31);
}
function playLanceDeflectSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0,
        vol = Math.max(0.15, Math.min(1, 1.2 - d / 35));
    const o = ctx.createOscillator(),
        og = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1900 + Math.random() * 600, now);
    o.frequency.exponentialRampToValueAtTime(700, now + 0.07);
    og.gain.setValueAtTime(0.16 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    o.connect(og);
    og.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + 0.1);
}

function tryLanceThrust() {
    if (
        !isLanceHeldNow() ||
        !lanceState.hasLance ||
        lanceState.spinning ||
        lanceState.adsDown ||
        lanceWindingDown() ||
        lanceState.pull
    )
        return false;
    if (equipAnim.state !== 'idle' || pvp.isDown || lanceState.anim.thrustT >= 0 || lanceState.comboCd > 0)
        return false;
    lanceState.anim.thrustT = 0;
    lanceState.hitIdx = -1;
    broadcastFireEvent('lance', { k: 'tr' });
    return true;
}
const _lnE = new THREE.Vector3(),
    _lnV = new THREE.Vector3();

function lanceThrustHit() {
    const eye = _lnE.copy(player.position);
    eye.y += EYE_HEIGHT;
    const fwd = currentAimForward();
    const fx = fwd.x,
        fz = fwd.z,
        fl = Math.hypot(fx, fz) || 1;
    const cosMax = Math.cos((LANCE.thrustConeDeg * Math.PI) / 180);
    const blocked = (p) => {
        const d = p.clone().sub(eye),
            len = d.length();
        if (len < 0.05) return false;
        raycaster.set(eye, d.multiplyScalar(1 / len));
        raycaster.far = len;
        const hit = raycaster.intersectObjects(collidableMeshes, false).length > 0;
        raycaster.far = Infinity;
        return hit;
    };
    const partOf = (headP) => {
        const d = headP.clone().sub(eye).normalize();
        return d.dot(fwd) > Math.cos(0.14) ? 'head' : 'body';
    };
    const test = (bodyP) => {
        const dx = bodyP.x - player.position.x,
            dz = bodyP.z - player.position.z,
            dist = Math.hypot(dx, dz);
        if (dist > LANCE.thrustRange || Math.abs(bodyP.y - (player.position.y + 1.0)) > 1.5) return -1;
        if (dist > 0.3 && (dx * fx + dz * fz) / (dist * fl) < cosMax) return -1;
        return dist;
    };
    let best = null;
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (!e.mesh || e.isDown || e.remoteGameMode !== gameMode || isTeammate(id)) continue;
        const bp = e.mesh.userData.torso.getWorldPosition(_lnV).clone();
        const dist = test(bp);
        if (dist < 0 || blocked(bp) || (best && best.dist <= dist)) continue;
        best = { dist, bp, remoteId: id, headP: e.mesh.userData.head.getWorldPosition(new THREE.Vector3()) };
    }
    for (const dm of dummyTargets) {
        if (!dm.visible || dm.userData.respawnTimer > 0 || !dm.userData.bodyHit) continue;
        const bp = dm.userData.bodyHit.getWorldPosition(_lnV).clone();
        const dist = test(bp);
        if (dist < 0 || blocked(bp) || (best && best.dist <= dist)) continue;
        best = { dist, bp, dummy: dm, headP: dm.userData.headHit.getWorldPosition(new THREE.Vector3()) };
    }
    if (!best) return false;
    const part = partOf(best.headP);
    if (best.remoteId) applyDamageToRemotePlayer(best.remoteId, part, 'lance', best.dist);
    else applyDamageToDummy(best.dummy, part, 'lance', best.dist);
    spawnBulletFleshImpact(best.bp);
    return true;
}

function tryLanceThrow() {
    if (!isLanceHeldNow() || !lanceState.hasLance || lanceState.spinning || lanceWindingDown() || lanceState.pull)
        return false;
    if (equipAnim.state !== 'idle' || pvp.isDown || lanceState.throwCd > 0 || lanceState.anim.thrustT >= 0)
        return false;
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const aimPoint = resolveAimPoint(eye, currentAimForward());

    const right = new THREE.Vector3(Math.sin(state.yaw - Math.PI / 2), 0, Math.cos(state.yaw - Math.PI / 2));
    let origin = eye
        .clone()
        .addScaledVector(currentAimForward(), 0.5)
        .addScaledVector(right, 0.12)
        .add(new THREE.Vector3(0, -0.12, 0));
    const toO = origin.clone().sub(eye),
        od = toO.length();
    raycaster.set(eye, toO.clone().multiplyScalar(1 / od));
    raycaster.far = od;
    if (raycaster.intersectObjects(collidableMeshes, false).length > 0) origin = eye.clone();
    raycaster.far = Infinity;
    const dir = aimPoint.sub(origin).normalize();
    spawnBullet(origin, dir, 'lanceThrow', true, localPlayerId, 1);
    broadcastFireEvent('lance', Object.assign(bulletShotPayload({ origin, dir }), { k: 'th' }));
    lanceState.hasLance = false;
    lanceState.anim.thrown = true;
    lanceState.throwCd = LANCE.throwCooldown;
    playLanceThrowSound(null);
    crosshairKick = Math.max(crosshairKick, 6);
    updateAmmoUI();
    return true;
}

function buildLanceTracer() {
    const root = new THREE.Group();
    const inner = buildLanceModel();
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = -(LANCE_GEO.butt + LANCE_GEO.tip) / 2;
    root.add(inner);
    root.userData.tracerLen = LANCE_GEO.tip - LANCE_GEO.butt;
    root.traverse((o) => {
        o.castShadow = false;
        o.raycast = () => {};
    });
    return root;
}

let lanceMyStuck = null;
const lanceRemoteStuck = {};
function makeStuckLance(tip, dir, ownerId) {
    const m = buildLanceModel();
    m.userData.spinGroup.visible = true;

    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    m.position.copy(tip).addScaledVector(dir, -LANCE_GEO.tip);
    m.traverse((o) => {
        o.raycast = () => {};
    });
    scene.add(m);

    const face = tip.clone().addScaledVector(dir, -LANCE.stickDepth);
    const butt = tip.clone().addScaledVector(dir, -(LANCE_GEO.tip - LANCE_GEO.butt));
    return { mesh: m, tip: tip.clone(), dir: dir.clone(), face, butt, owner: ownerId, mode: gameMode, wobble: 0.45 };
}
function removeStuckLance(s) {
    if (!s) return;
    scene.remove(s.mesh);
    s.mesh.traverse((o) => {
        if (o.isMesh) {
            o.geometry.dispose();
        }
    });
}

function lanceLandLocal(point, vel, onFloor) {
    let tip, dir;
    if (onFloor) {
        const gy = groundHeightAt(point.x, point.z, point.y + 0.3);
        if (point.y - gy > 40) {
            lanceReturnToHand();
            return;
        }
        dir = new THREE.Vector3(vel.x, -Math.max(2, Math.abs(vel.y) * 3), vel.z).normalize();
        tip = new THREE.Vector3(point.x, gy, point.z).addScaledVector(dir, LANCE.stickDepth);
    } else {
        dir = vel.clone().normalize();
        tip = point.clone().addScaledVector(dir, LANCE.stickDepth);
    }
    if (lanceMyStuck) removeStuckLance(lanceMyStuck);
    lanceMyStuck = makeStuckLance(tip, dir, localPlayerId);
    playLanceStickSound(tip);
    broadcastFireEvent('lance', {
        k: 'st',
        px: +tip.x.toFixed(3),
        py: +tip.y.toFixed(3),
        pz: +tip.z.toFixed(3),
        dx: +dir.x.toFixed(3),
        dy: +dir.y.toFixed(3),
        dz: +dir.z.toFixed(3),
    });
}
function lanceReturnToHand() {
    lanceState.hasLance = true;
    lanceState.anim.thrown = false;
    lanceState.pull = null;
    updateAmmoUI();
}

function resetLanceLocal() {
    if (lanceMyStuck) {
        removeStuckLance(lanceMyStuck);
        lanceMyStuck = null;
        broadcastFireEvent('lance', { k: 'rt', q: 1 });
    }
    lanceState.spinning = false;
    lanceState.adsDown = false;
    lanceState.adsT = 0;
    lanceState.anim.thrustT = -1;
    lanceState.anim.spinW = 0;
    lanceState.anim.spinAng = 0;
    lanceState.anim.stop = null;
    lanceState.throwCd = 0;
    lanceState.comboCd = 0;
    lanceReturnToHand();
}

function pressLanceAds() {
    if (pvp.isDown) return;
    if (!lanceState.hasLance) {
        const s = lanceMyStuck;
        if (!s || lanceState.pull) return;
        const c = new THREE.Vector3(player.position.x, player.position.y + 1.0, player.position.z);
        const seg = s.butt.clone().sub(s.face),
            L = seg.length();
        const t = Math.max(0, Math.min(1, c.clone().sub(s.face).dot(seg) / (L * L)));
        if (c.distanceTo(s.face.clone().addScaledVector(seg, t)) > LANCE.retrieveRange) {
            gunAudio.playDryClick();
            return;
        }
        lanceState.pull = { t: 0, stuck: s, from: s.mesh.position.clone(), q: s.mesh.quaternion.clone() };
        lanceMyStuck = null;
        playLancePullSound(s.face);
        broadcastFireEvent('lance', { k: 'rt' });
        return;
    }
    if (lanceWindingDown()) return;
    lanceState.adsDown = true;
    lanceState.adsT = 0;
}
function releaseLanceAds() {
    if (!lanceState.adsDown) return;
    lanceState.adsDown = false;
    if (lanceState.spinning) {
        lanceState.spinning = false;
        return;
    }
    tryLanceThrow();
}

function updateLance(delta) {
    if (lanceState.throwCd > 0) lanceState.throwCd = Math.max(0, lanceState.throwCd - delta);
    if (lanceState.comboCd > 0) lanceState.comboCd = Math.max(0, lanceState.comboCd - delta);
    if (lanceState.bounceCd > 0) lanceState.bounceCd -= delta;
    const held = isLanceHeldNow() && !pvp.isDown;
    const a = lanceState.anim;

    if (lanceState.adsDown) {
        if (!held || !lanceState.hasLance) {
            lanceState.adsDown = false;
            lanceState.spinning = false;
        } else {
            lanceState.adsT += delta;
            if (!lanceState.spinning && lanceState.adsT >= LANCE.spinHoldSec) {
                a.thrustT = -1;
                lanceState.spinning = true;
                lanceState.spinSince = performance.now();
            }
        }
    }
    if (!held) {
        lanceState.spinning = false;
        a.stop = null;
        a.spinW = 0;
        a.spinAng = 0;
    }

    if (held && adsBtnEl) {
        const on = lanceState.spinning,
            cool = lanceState.hasLance && (lanceState.throwCd > 0 || lanceWindingDown());
        if (adsBtnEl.classList.contains('active') !== on) adsBtnEl.classList.toggle('active', on);
        if (adsBtnEl.classList.contains('cooling') !== cool) adsBtnEl.classList.toggle('cooling', cool);
    }

    if (a.thrustT >= 0) {
        if (!held || !lanceState.hasLance) a.thrustT = -1;
        else {
            const D = LANCE.thrustDur,
                prev = a.thrustT;
            a.thrustT += delta;
            const idx = Math.floor(a.thrustT / D);
            if (Math.floor(prev / D) !== idx || prev === 0) {
                if (idx < LANCE.thrustCount) playLanceThrustSound(null, idx);
            }

            for (let k = 0; k < LANCE.thrustCount; k++) {
                if (lanceState.hitIdx < k && a.thrustT >= D * (k + 0.5)) {
                    lanceState.hitIdx = k;
                    lanceThrustHit();
                }
            }
            if (a.thrustT >= D * LANCE.thrustCount) {
                a.thrustT = -1;
                lanceState.comboCd = LANCE.recover;
            }
        }
    }
    a.thrown = !lanceState.hasLance;

    const pl = lanceState.pull;
    if (pl) {
        pl.t += delta;
        const s = pl.stuck,
            u = Math.min(1, pl.t / LANCE.pullTime);
        if (u < 0.6) {
            const k = u / 0.6;
            s.mesh.position.copy(pl.from).addScaledVector(s.dir, -0.45 * k * k);
            s.mesh.rotation.z += Math.sin(pl.t * 60) * 0.01;
        } else {
            const k = (u - 0.6) / 0.4;
            const hand = player.position.clone().add(new THREE.Vector3(0, 1.0, 0));
            const start = pl.from.clone().addScaledVector(s.dir, -0.45);
            s.mesh.position.lerpVectors(start, hand, k * k);
            s.mesh.scale.setScalar(1 - 0.5 * k);
        }
        if (u >= 1 || pvp.isDown) {
            removeStuckLance(s);
            lanceState.pull = null;
            lanceReturnToHand();
        }
    }

    for (const s of allStuckLances()) {
        if (s.wobble > 0) {
            s.wobble = Math.max(0, s.wobble - delta);
            const w = Math.sin(s.wobble * 70) * s.wobble * 0.06;
            s.mesh.quaternion
                .setFromUnitVectors(new THREE.Vector3(0, 0, 1), s.dir)
                .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(w, w * 0.7, 0)));
        }
        if (s.mode !== gameMode) s.mesh.visible = false;
        else s.mesh.visible = true;
    }

    if (!pvp.isDown && state.velocityY <= 0 && lanceState.bounceCd <= 0) {
        const p = player.position;
        for (const s of allStuckLances()) {
            if (s.mode !== gameMode) continue;
            const seg = s.butt.clone().sub(s.face),
                L2 = seg.lengthSq();
            const t = Math.max(0, Math.min(1, p.clone().sub(s.face).dot(seg) / L2));
            const q = s.face.clone().addScaledVector(seg, t);
            if (Math.hypot(p.x - q.x, p.z - q.z) < 0.42 && p.y - q.y > -0.2 && p.y - q.y < 0.4) {
                state.velocityY = LANCE.bounceSpeed;
                state.onGround = false;
                lanceState.bounceCd = 0.35;
                s.wobble = 0.5;
                playLanceBounceSound(q);
                for (let k = 0; k < 10; k++)
                    fxSpawn(
                        'dust',
                        q,
                        new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3),
                        0.4,
                        0.12,
                        0xd9c7a0,
                        { drag: 3, fade: 0.8 }
                    );
                break;
            }
        }
    }
}
function allStuckLances() {
    const out = [];
    if (lanceMyStuck) out.push(lanceMyStuck);
    if (lanceState.pull) out.push(lanceState.pull.stuck);
    for (const id in lanceRemoteStuck) if (lanceRemoteStuck[id]) out.push(lanceRemoteStuck[id]);
    return out;
}

function updateLanceDeflection() {
    const centers = [];
    if (lanceState.spinning && lanceState.anim.spinW > 0.6 && isLanceHeldNow() && !pvp.isDown) {
        const f = new THREE.Vector3(Math.sin(state.yaw), 0, Math.cos(state.yaw));
        centers.push({
            pos: player.position
                .clone()
                .add(new THREE.Vector3(0, 1.1, 0))
                .addScaledVector(f, 0.6),
            back: f.clone().negate(),
            isSelf: true,
            key: 'self',
            since: lanceState.spinSince || 0,
        });
    }
    for (const rid in remotePlayers) {
        const e = remotePlayers[rid];
        if (!e || !e.lanceSpin || e.isDown || e.remoteGameMode !== gameMode || e.weaponKey !== 'lance') continue;
        const yaw = e.mesh.rotation.y,
            f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
        centers.push({
            pos: e.mesh.position
                .clone()
                .add(new THREE.Vector3(0, 1.1, 0))
                .addScaledVector(f, 0.6),
            back: f.clone().negate(),
            id: rid,
            key: rid,
            since: e.lanceSpinSince || 0,
        });
    }
    if (!centers.length) return;
    const R = LANCE.deflectRadius,
        nowMs = performance.now();
    for (const b of bullets) {
        if (b.deflected || b.weaponKind === 'lanceThrow') continue;
        for (const c of centers) {
            if ((c.isSelf && b.isLocalOwner) || (!c.isSelf && b.ownerId === c.id)) continue;
            if (b.pos.distanceTo(c.pos) > R) continue;

            if (nowMs - c.since > LANCE.spinSureSec * 1000) {
                const rolls = b.lanceRolls || (b.lanceRolls = {});
                if (rolls[c.key] === undefined) rolls[c.key] = Math.random() < LANCE.spinDeflectChance;
                if (!rolls[c.key]) continue;
            }

            const sp = b.vel.length();
            const side = new THREE.Vector3(-c.back.z, 0, c.back.x).multiplyScalar((Math.random() - 0.5) * 0.8);
            b.vel
                .copy(c.back)
                .add(side)
                .add(new THREE.Vector3(0, 0.25 + Math.random() * 0.2, 0))
                .normalize()
                .multiplyScalar(sp);
            b.deflected = true;
            b.isLocalOwner = false;
            spawnBulletImpact(b.pos.clone(), 0xffe2a8);
            playLanceDeflectSound(b.pos);
            break;
        }
    }
    for (const pr of projectiles) {
        if (pr.deflected) continue;
        for (const c of centers) {
            if ((c.isSelf && pr.isLocalOwner) || (!c.isSelf && pr.ownerId === c.id)) continue;
            if (pr.pos.distanceTo(c.pos) > R + 0.2) continue;
            pr.vel
                .copy(c.back)
                .multiplyScalar(16)
                .add(new THREE.Vector3(0, 6, 0));
            pr.deflected = true;
            spawnBulletImpact(pr.pos.clone(), 0xffe2a8);
            playLanceDeflectSound(pr.pos);
            break;
        }
    }
}

function addArm(d, I, arr, k, sign) {
    d.armPivots[I].rotation.x += sign * arr[0] * k;
    d.armPivots[I].rotation.y += sign * arr[1] * k;
    d.armElbows[I].rotation.x += sign * arr[2] * k;
    d.armElbows[I].rotation.y += sign * arr[3] * k;
    d.armWrists[I].rotation.x += sign * arr[4] * k;
    d.armWrists[I].rotation.y += sign * arr[5] * k;
}

const lanceRemotePulls = [];
function handleRemoteLanceStick(entry, data) {
    const id = data.from;
    if (!entry.lanceAnim) entry.lanceAnim = { thrustT: -1, spinW: 0, spinAng: 0, thrown: false };
    if (data.k === 'st') {
        if (lanceRemoteStuck[id]) removeStuckLance(lanceRemoteStuck[id]);
        const tip = new THREE.Vector3(+data.px || 0, +data.py || 0, +data.pz || 0);
        const dir = new THREE.Vector3(+data.dx || 0, +data.dy || 0, +data.dz || 1).normalize();
        lanceRemoteStuck[id] = makeStuckLance(tip, dir, id);
        entry.lanceAnim.thrown = true;
        playLanceStickSound(tip);
    } else if (data.k === 'rt') {
        const s = lanceRemoteStuck[id];
        lanceRemoteStuck[id] = null;
        if (s && !data.q) {
            lanceRemotePulls.push({ s, entry, t: 0, from: s.mesh.position.clone() });
            playLancePullSound(s.face);
        } else {
            if (s) removeStuckLance(s);
            entry.lanceAnim.thrown = false;
        }
    }
}
function updateRemoteLancePulls(delta) {
    for (let i = lanceRemotePulls.length - 1; i >= 0; i--) {
        const r = lanceRemotePulls[i];
        r.t += delta;
        const u = Math.min(1, r.t / LANCE.pullTime);
        if (u < 0.6) r.s.mesh.position.copy(r.from).addScaledVector(r.s.dir, -0.45 * (u / 0.6) * (u / 0.6));
        else {
            const k = (u - 0.6) / 0.4;
            const hand = r.entry.mesh.position.clone().add(new THREE.Vector3(0, 1.0, 0));
            r.s.mesh.position.lerpVectors(r.from.clone().addScaledVector(r.s.dir, -0.45), hand, k * k);
            r.s.mesh.scale.setScalar(1 - 0.5 * k);
        }
        if (u >= 1) {
            removeStuckLance(r.s);
            if (r.entry.lanceAnim) r.entry.lanceAnim.thrown = false;
            lanceRemotePulls.splice(i, 1);
        }
    }
}
function removeRemoteLanceOf(id) {
    if (lanceRemoteStuck[id]) {
        removeStuckLance(lanceRemoteStuck[id]);
        lanceRemoteStuck[id] = null;
    }
}
