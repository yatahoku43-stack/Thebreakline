const FLARE = {
    projectileSpeed: 36,
    projectileUp: 1.0,
    gravityScale: 0.3,
    maxLife: 6.0,

    radius: 3.2,
    duration: 15.0,
    tickInterval: 0.5,
    tickDamageCenter: 20,
    tickDamageOuter: 15,
    centerRadius: 1.5,

    revealRadius: 9.0,
    revealDuration: 6.0,

    fireCooldown: 0.25,
    reloadDuration: 2.0,
};

const FLARE_BREAK_ANGLE = -Math.PI * 0.3;

const FLARE_RELOAD_TILT_MAX = 0.55;

function playFlareShotSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = getSfxNoise(ctx, 'flareShot', 0.6, sfxDecay(0.18));
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(100, now + 0.5);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(1.0, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(gunAudio.destination);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.3);
    oscGain.gain.setValueAtTime(1.2, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(oscGain);
    oscGain.connect(gunAudio.destination);

    noise.start(now);
    osc.start(now);
    noise.stop(now + 0.6);
    osc.stop(now + 0.35);
}

function playFlareBreakOpenSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.08);
    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.09);
    osc.connect(gain);
    gain.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.1);
}

function playFlareInsertSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(350, now);
    osc.frequency.exponentialRampToValueAtTime(800, now + 0.12);
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.13);
    osc.connect(gain);
    gain.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.14);
}

function playFlareSnapCloseSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);
    gain.gain.setValueAtTime(0.65, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(gunAudio.destination);
    osc.start(now);
    osc.stop(now + 0.13);
}

function playFlareSpinSound() {
    gunAudio.init();
    const ctx = gunAudio.ctx;
    const now = ctx.currentTime;
    const dur = 0.9;
    const noise = ctx.createBufferSource();
    noise.buffer = getSfxNoise(ctx, 'flareSpin', dur, sfxFlat);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(700, now);
    filter.frequency.linearRampToValueAtTime(240, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(gunAudio.destination);
    noise.start(now);
    noise.stop(now + dur);
}

function playFlareIgniteSound(pos) {
    playFireIgniteSound();
}

function buildFlareProjectileModel() {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    g.add(core);
    const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xff4d16, transparent: true, opacity: 0.6, depthWrite: false })
    );
    g.add(halo);
    g.userData.core = core;
    g.userData.halo = halo;
    return g;
}

function updateFlareProjectileVisual(p, delta) {
    const ud = p.mesh.userData;
    if (ud.halo) {
        const k = 1 + Math.sin(p.life * 34) * 0.22;
        ud.halo.scale.setScalar(k);
    }

    for (let i = 0; i < 2; i++) {
        fxSpawn(
            'spark',
            p.pos
                .clone()
                .add(
                    new THREE.Vector3(
                        (Math.random() - 0.5) * 0.14,
                        (Math.random() - 0.5) * 0.14,
                        (Math.random() - 0.5) * 0.14
                    )
                ),
            new THREE.Vector3(
                (Math.random() - 0.5) * 1.2,
                (Math.random() - 0.5) * 1.2 + 0.3,
                (Math.random() - 0.5) * 1.2
            ),
            0.28 + Math.random() * 0.2,
            0.06 + Math.random() * 0.05,
            Math.random() < 0.5 ? 0xffd27a : 0xff6a1a,
            { grow: 0.4, drag: 2.0, fade: 1 }
        );
    }
    if (Math.random() < 0.5) {
        fxSpawn(
            'smoke',
            p.pos.clone(),
            new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.5 + Math.random() * 0.5, (Math.random() - 0.5) * 0.4),
            0.7 + Math.random() * 0.4,
            0.16,
            0x4a4340,
            { grow: 3.0, fade: 0.35 }
        );
    }
}

function findFlareDirectHit(p) {
    const hitR = 0.75;
    for (const dummy of dummyTargets) {
        if (dummy.userData.respawnTimer > 0) continue;
        const bodyPos = new THREE.Vector3();
        dummy.userData.bodyHit.getWorldPosition(bodyPos);
        if (bodyPos.distanceTo(p.pos) <= hitR) return true;
    }
    for (const rid in remotePlayers) {
        const entry = remotePlayers[rid];
        if (!entry || entry.isDown) continue;
        if (entry.remoteGameMode !== gameMode) continue;
        if (!isEnemyTarget(rid)) continue;
        const tp = new THREE.Vector3();
        entry.mesh.userData.torso.getWorldPosition(tp);
        if (tp.distanceTo(p.pos) <= hitR) return true;
    }
    return false;
}

function applyFlareTransforms(gunData) {
    const g = gunData.gun;
    gunData.barrelPivotGroup.rotation.x = g.breakOpen * FLARE_BREAK_ANGLE;

    if (Math.abs(g.spinAngle) > 0.0001 || Math.abs(g.spinYaw) > 0.0001) {
        _flareSpinQuatA.setFromAxisAngle(FLARE_SPIN_AXIS_Y, g.spinYaw);
        _flareSpinQuatB.setFromAxisAngle(FLARE_SPIN_AXIS_Z, g.spinAngle);
        gunData.spinPivot.quaternion.copy(_flareSpinQuatB).multiply(_flareSpinQuatA);
    } else {
        gunData.spinPivot.quaternion.identity();
    }
    gunData.flareGroup.rotation.x = g.barrelTilt;

    gunData.hammerGroup.rotation.x = g.chamber === 'LIVE' ? -0.4 : 0.1;
}

function runFlareRecoilAnimation(gunData) {
    const g = gunData.gun;
    g.firing = true;
    const start = performance.now();
    const duration = 220;
    function step(now) {
        const p = (now - start) / duration;
        if (p < 0.3) {
            g.barrelTilt = (p / 0.3) * 0.22;
        } else if (p <= 1.0) {
            g.barrelTilt = (1 - (p - 0.3) / 0.7) * 0.22;
        } else {
            g.barrelTilt = 0;
            g.firing = false;
            applyFlareTransforms(gunData);
            return;
        }
        applyFlareTransforms(gunData);
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function computeFlareMuzzleStart() {
    const fwd = new THREE.Vector3(
        Math.sin(state.yaw) * Math.cos(state.pitch),
        Math.sin(state.pitch),
        Math.cos(state.yaw) * Math.cos(state.pitch)
    );
    const right = new THREE.Vector3(Math.sin(state.yaw - Math.PI / 2), 0, Math.cos(state.yaw - Math.PI / 2));
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT - 0.1, 0));
    const pos = eye.clone().addScaledVector(fwd, 0.7).addScaledVector(right, -0.16);
    raycaster.set(eye, pos.clone().sub(eye).normalize());
    const wallHits = raycaster.intersectObjects(collidableMeshes, false);
    const dist = pos.distanceTo(eye);
    if (wallHits.length > 0 && wallHits[0].distance < dist) {
        pos.copy(eye).addScaledVector(pos.clone().sub(eye).normalize(), Math.max(0.1, wallHits[0].distance - 0.15));
    }
    const vel = fwd.clone().multiplyScalar(FLARE.projectileSpeed);
    vel.y += FLARE.projectileUp;
    return { pos, vel };
}
