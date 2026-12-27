const CHAINSAW_POSES = {
    ready: {
        main: [-2.234, -0.046, 1.777, 0.631, 0.925, 0.459],
        off: [-1.888, 0.531, 0.221, -0.957, 0.674, -0.039],
        tilt: [0, 0, 0],
    },
    ul: {
        main: [-2.23, 0.091, 1.64, 0.44, 0.85, 0.672],
        off: [-1.818, 0.572, 0.418, -1.879, 0.007, -0.044],
        tilt: [-0.6, 0.2, 0.2],
    },
    ur: {
        main: [-2.015, 0.034, 1.428, 0.758, 0.348, 0.777],
        off: [-2.152, 0.14, 0.664, -1.117, 0.944, 0.246],
        tilt: [-0.6, -0.2, 0.45],
    },
    dr: {
        main: [-1.873, -0.477, 1.158, 0.294, 0.709, 0.534],
        off: [-1.706, -0.107, 0.825, -0.515, 0.63, 0.055],
        tilt: [0.75, -0.6, 0.4],
    },
    dl: {
        main: [-2.188, -0.153, 1.748, 0.441, 0.869, 0.676],
        off: [-1.524, 0.583, -0.018, -0.945, 0.077, -0.144],
        tilt: [0.5, 0.15, 0.35],
    },
    pullA: {
        main: [-2.002, -0.003, 1.508, 0.693, 0.876, 0.099],
        off: [-1.548, 0.17, 0.79, -1.071, 0.611, 0.054],
        tilt: [1.0, 0, 0],
    },
    pullB: {
        main: [-1.904, 0.076, 1.501, 0.742, 0.981, 0.536],
        off: [-2.466, -0.298, 1.407, -0.805, 0.998, -0.026],
        tilt: [1.0, 0, 0],
    },
    boost: {
        main: [-2.211, -0.046, 1.777, 0.631, 0.813, 0.4],
        off: [-1.671, 0.608, 0.047, -0.937, 0.117, -0.03],
        tilt: [0.3, 0, 0],
    },
};

const CHAINSAW_SWING_KEYS = [
    [
        [0, 'ready'],
        [0.14, 'ul'],
        [0.3, 'dr'],
        [0.5, 'ready'],
    ],
    [
        [0, 'ready'],
        [0.14, 'ur'],
        [0.3, 'dl'],
        [0.5, 'ready'],
    ],
];

const CHAINSAW_START_KEYS = [
    [0, 'ready'],
    [0.3, 'pullA'],
    [0.42, 'pullA'],
    [0.62, 'pullB'],
    [0.8, 'pullA'],
    [1.15, 'boost'],
];
const CHAINSAW_STOP_KEYS = [
    [0, 'boost'],
    [CHAINSAW.stopDuration, 'ready'],
];
const CHAINSAW_PULL = { from: 0.42, peak: 0.62, back: 0.8 };
function chainsawSample(keys, t) {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
    const [t0, a] = keys[i],
        [t1, b] = keys[Math.min(i + 1, keys.length - 1)];
    const u = Math.max(0, Math.min(1, (t - t0) / Math.max(1e-6, t1 - t0)));
    const e = u * u * (3 - 2 * u);
    const A = CHAINSAW_POSES[a],
        B = CHAINSAW_POSES[b];
    const mix = (x, y) => x.map((v, k) => v + (y[k] - v) * e);
    return { main: mix(A.main, B.main), off: mix(A.off, B.off), tilt: mix(A.tilt, B.tilt) };
}
function newChainsawAnimState() {
    return { mode: 'idle', t: 0, stage: 0 };
}

const chainsawState = Object.assign(newChainsawAnimState(), {
    fuel: CHAINSAW.fuelMax,
    cooldownLeft: 0,
    regenT: 0,
    swingCooldown: 0,
    nextStage: 0,
    sweep: null,
    boostTickT: 0,
    shownFuel: -1,
});
function isChainsawHeldNow() {
    return isHolding('chainsaw');
}
function chainsawAnimOf(mesh) {
    if (mesh === player) return isChainsawHeldNow() ? chainsawState : null;
    const entry = findRemoteEntryByMesh(mesh);
    if (!entry || entry.weaponKey !== 'chainsaw') return null;
    return entry.chainsaw || (entry.chainsaw = newChainsawAnimState());
}

function chainsawPoseOf(mesh) {
    const st = chainsawAnimOf(mesh);
    if (!st || st.mode === 'idle') return null;
    if (st.mode === 'swing') return chainsawSample(CHAINSAW_SWING_KEYS[st.stage & 1], st.t);
    if (st.mode === 'start') return chainsawSample(CHAINSAW_START_KEYS, st.t);
    if (st.mode === 'stop') return chainsawSample(CHAINSAW_STOP_KEYS, st.t);
    return CHAINSAW_POSES.boost;
}

class ChainsawEngineVoice {
    constructor() {
        gunAudio.init();
        const ctx = gunAudio.ctx;
        this.ctx = ctx;
        this.osc = ctx.createOscillator();
        this.osc.type = 'sawtooth';
        this.osc2 = ctx.createOscillator();
        this.osc2.type = 'square';
        this.filter = ctx.createBiquadFilter();
        this.filter.type = 'lowpass';
        this.gain = ctx.createGain();
        this.gain.gain.value = 0.0001;
        const g2 = ctx.createGain();
        g2.gain.value = 0.35;
        this.osc.connect(this.filter);
        this.osc2.connect(g2);
        g2.connect(this.filter);
        this.filter.connect(this.gain);
        this.gain.connect(gunAudio.masterGain);
        this.osc.start();
        this.osc2.start();
        this.set(0.2, 0);
    }
    set(rev, vol) {
        const now = this.ctx.currentTime;
        const f = 62 + 110 * rev + Math.random() * 6;
        this.osc.frequency.setTargetAtTime(f, now, 0.05);
        this.osc2.frequency.setTargetAtTime(f * 2.01, now, 0.05);
        this.filter.frequency.setTargetAtTime(600 + 2200 * rev, now, 0.05);
        this.gain.gain.setTargetAtTime(Math.max(0.0001, 0.16 * vol), now, 0.06);
    }
    stop() {
        const now = this.ctx.currentTime;
        this.gain.gain.setTargetAtTime(0.0001, now, 0.08);
        this.osc.stop(now + 0.5);
        this.osc2.stop(now + 0.5);
    }
}
function playChainsawPull(vol) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;

    for (let i = 0; i < 7; i++) {
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.value = 900 + i * 120;
        const g = ctx.createGain();
        const t0 = now + i * 0.028;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.05 * vol, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.02);
        o.connect(g);
        g.connect(gunAudio.masterGain);
        o.start(t0);
        o.stop(t0 + 0.03);
    }
}

function playChainsawSwingRev(vol) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(95, now);
    o.frequency.exponentialRampToValueAtTime(170, now + 0.12);
    o.frequency.exponentialRampToValueAtTime(90, now + 0.38);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.15 * vol, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    o.connect(f);
    f.connect(g);
    g.connect(gunAudio.masterGain);
    o.start(now);
    o.stop(now + 0.42);
    gunAudio.playFistWhoosh();
}
function chainsawVolAt(pos) {
    return Math.max(0, 1 - pos.distanceTo(player.position) / 40);
}

const _csV = new THREE.Vector3(),
    _csV2 = new THREE.Vector3();
const _csRigQ = new THREE.Quaternion(),
    _csRigE = new THREE.Euler();
function poseChainsaw(mesh, delta) {
    const model = mesh.userData.heldGun;
    if (!model || !model.userData.isChainsaw) {
        const e0 = mesh === player ? null : findRemoteEntryByMesh(mesh);
        if (e0 && e0.chainsawEngine) {
            e0.chainsawEngine.stop();
            e0.chainsawEngine = null;
        }
        return;
    }
    const gd = model.userData;
    const st = chainsawAnimOf(mesh) || newChainsawAnimState();
    const entry = mesh === player ? null : findRemoteEntryByMesh(mesh);

    if (entry) {
        const rev = !!entry.chainsawRev;
        if (rev && (st.mode === 'idle' || st.mode === 'swing' || st.mode === 'stop')) {
            st.mode = 'start';
            st.t = 0;
            st.pulled = false;
        } else if (!rev && (st.mode === 'start' || st.mode === 'boost')) {
            st.mode = 'stop';
            st.t = 0;
        }
        st.t += delta;
        if (st.mode === 'swing' && st.t >= CHAINSAW.swingDuration) {
            st.mode = 'idle';
            st.t = 0;
        }
        if (st.mode === 'start' && st.t >= CHAINSAW.startDuration) {
            st.mode = 'boost';
            st.t = 0;
        }
        if (st.mode === 'stop' && st.t >= CHAINSAW.stopDuration) {
            st.mode = 'idle';
            st.t = 0;
        }
        if (st.mode === 'start' && !st.pulled && st.t >= CHAINSAW_PULL.from) {
            st.pulled = true;
            playChainsawPull(chainsawVolAt(mesh.position));
        }

        const running = st.mode === 'boost' || (st.mode === 'start' && st.t >= CHAINSAW_PULL.peak);
        if (running && !entry.chainsawEngine) entry.chainsawEngine = new ChainsawEngineVoice();
        if (entry.chainsawEngine) {
            if (!running) {
                entry.chainsawEngine.stop();
                entry.chainsawEngine = null;
            } else entry.chainsawEngine.set(st.mode === 'boost' ? 1 : 0.5, chainsawVolAt(mesh.position) * 0.8);
        }
    }

    const pose = chainsawPoseOf(mesh);
    const tl = pose ? pose.tilt : CHAINSAW_POSES.ready.tilt;
    gd.tiltGroup.rotation.set(tl[0], tl[1], tl[2], 'YXZ');

    if (mesh === player && !state.thirdPerson) {
        _csRigQ.setFromEuler(_csRigE.set(CHAINSAW_FP_RIG.pitch, CHAINSAW_FP_RIG.yaw, 0, 'XYZ'));
        gd.tiltGroup.quaternion.premultiply(_csRigQ);
    }
    const shaking = st.mode === 'boost' || (st.mode === 'start' && st.t >= CHAINSAW_PULL.peak);
    const amp = shaking ? (st.mode === 'boost' ? 0.012 : 0.006) : 0;
    gd.shakeGroup.position.set((Math.random() - 0.5) * amp, (Math.random() - 0.5) * amp, 0);
    gd.shakeGroup.rotation.z = (Math.random() - 0.5) * amp * 2;

    const chainSpeed = st.mode === 'boost' ? 3.2 : st.mode === 'swing' ? 2.4 : shaking ? 1.5 : 0;
    if (chainSpeed > 0) {
        gd.gun.chainPhase = (gd.gun.chainPhase + chainSpeed * delta) % gd.chainPerim;
        applyChainsawChain(gd);
    }

    const pulling = st.mode === 'start' && st.t >= CHAINSAW_PULL.from && st.t <= CHAINSAW_PULL.back;
    gd.cord.visible = pulling && mesh.visible !== false;
    if (pulling) {
        mesh.updateMatrixWorld(true);
        const a = gd.body.localToWorld(_csV.copy(CHAINSAW_GEO.starter));
        const b = mesh.userData.gunAttachPoints[1 - weaponHandIndex(model)].getWorldPosition(_csV2);
        const aL = gd.body.worldToLocal(a.clone()),
            bL = gd.body.worldToLocal(b.clone());
        const len = aL.distanceTo(bL);
        gd.cord.position.copy(aL).add(bL).multiplyScalar(0.5);
        gd.cord.scale.set(1, Math.max(0.001, len), 1);
        gd.cord.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bL.sub(aL).normalize());

        gd.starter.position.copy(gd.body.worldToLocal(b.clone()));
    } else {
        gd.starter.position.copy(CHAINSAW_GEO.starter);
    }
}

let chainsawEngineLocal = null;
function tryChainsawSwing() {
    const st = chainsawState;
    if (!isChainsawHeldNow() || pvp.isDown || duelFreezeMovement) return;
    if (equipAnim.state !== 'idle') return;
    if (st.mode !== 'idle' || st.swingCooldown > 0) return;
    st.mode = 'swing';
    st.t = 0;
    st.stage = st.nextStage;
    st.nextStage = (st.nextStage + 1) & 1;
    st.swingCooldown = CHAINSAW.cooldown;
    st.sweep = meleeSweepNew();
    playChainsawSwingRev(1);
    broadcastFireEvent('chainsaw', { stage: st.stage });
}

function toggleChainsawRev() {
    const st = chainsawState;
    if (!isChainsawHeldNow() || pvp.isDown) return;
    if (st.mode === 'start' || st.mode === 'boost') {
        stopChainsawRev();
        return;
    }
    if (duelFreezeMovement || equipAnim.state !== 'idle') return;
    if (st.cooldownLeft > 0 || st.fuel <= 0) {
        gunAudio.playDryClick();
        return;
    }
    if (st.mode === 'swing') return;
    st.mode = 'start';
    st.t = 0;
    st.pulled = false;
    st.boostTickT = 0;
    updateAmmoUI();
}
function stopChainsawRev() {
    const st = chainsawState;
    if (st.mode !== 'start' && st.mode !== 'boost') return;
    st.mode = 'stop';
    st.t = 0;
    st.cooldownLeft = CHAINSAW.cooldownAfter;
    st.regenT = 0;
    if (chainsawEngineLocal) {
        chainsawEngineLocal.stop();
        chainsawEngineLocal = null;
    }
    updateAmmoUI();
}
function isChainsawRevving() {
    return isChainsawHeldNow() && (chainsawState.mode === 'start' || chainsawState.mode === 'boost');
}
function chainsawSpeedMult() {
    if (!isChainsawHeldNow()) return 1.0;
    if (chainsawState.mode === 'boost') return CHAINSAW.boostSpeedMul;
    if (chainsawState.mode === 'start') return 0.4;
    return CHAINSAW.moveSpeedMul;
}

const _csA = new THREE.Vector3(),
    _csB = new THREE.Vector3(),
    _csP = new THREE.Vector3();
function chainsawBoostHits() {
    const gd = heldChainsawModel.userData;
    player.updateMatrixWorld(true);
    gd.body.localToWorld(_csA.set(0, CHAINSAW_GEO.barY, CHAINSAW_GEO.barStart - 0.1));
    gd.body.localToWorld(_csB.set(0, CHAINSAW_GEO.barY, CHAINSAW_GEO.barEnd + CHAINSAW_GEO.barHalfH));
    const seg = new THREE.Line3(_csA, _csB);
    const amount = CHAINSAW.boostDps * CHAINSAW.boostTick;
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (!e || e.isDown || e.remoteGameMode !== gameMode || isTeammate(id)) continue;
        const tc = e.mesh.userData.torso.getWorldPosition(new THREE.Vector3());
        seg.closestPointToPoint(tc, true, _csP);
        if (_csP.distanceTo(tc) > CHAINSAW.boostReach) continue;
        applyChainsawDamageToRemotePlayer(id, 'body', amount);
    }
    for (const dm of dummyTargets) {
        if (!dm.userData || dm.userData.respawnTimer > 0 || !dm.userData.bodyHit) continue;
        let vis = true;
        for (let p = dm; p; p = p.parent)
            if (!p.visible) {
                vis = false;
                break;
            }
        if (!vis) continue;
        const tc = dm.userData.bodyHit.getWorldPosition(new THREE.Vector3());
        seg.closestPointToPoint(tc, true, _csP);
        if (_csP.distanceTo(tc) > CHAINSAW.boostReach) continue;
        applyDirectDamageToDummy(dm, amount, tc, 'chainsaw');
    }
}
function applyChainsawDamageToRemotePlayer(remoteId, part, amount) {
    const entry = remotePlayers[remoteId];
    if (!entry || entry.isDown || entry.remoteGameMode !== gameMode || isTeammate(remoteId)) return;
    const isHead = part === 'head';
    const hitMesh = isHead ? entry.mesh.userData.head : entry.mesh.userData.torso;
    spawnDamagePopup(
        hitMesh.getWorldPosition(new THREE.Vector3()),
        amount,
        isHead,
        damagePopupStackKey('chainsaw', remotePopupTargetKey(remoteId))
    );
    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(remoteId))
        .push()
        .set({ from: localPlayerId, part, weaponKind: 'chainsaw', amount, ts: Date.now() });
}
function resolveChainsawSweepHit(hit) {
    crosshairKick = 9;
    if (hit.kind === 'player') applyChainsawDamageToRemotePlayer(hit.remoteId, hit.part, CHAINSAW.damage);
    else applyDamageToDummy(hit.dummy, hit.part, 'chainsaw', hit.distance);
}
function updateChainsaw(delta) {
    const st = chainsawState;
    if (st.swingCooldown > 0) st.swingCooldown = Math.max(0, st.swingCooldown - delta);

    if (st.mode !== 'start' && st.mode !== 'boost') {
        if (st.cooldownLeft > 0) st.cooldownLeft = Math.max(0, st.cooldownLeft - delta);
        else if (st.fuel < CHAINSAW.fuelMax) {
            st.regenT += delta;
            if (st.regenT >= CHAINSAW.regenEvery) {
                st.regenT -= CHAINSAW.regenEvery;
                st.fuel = Math.min(CHAINSAW.fuelMax, st.fuel + CHAINSAW.regenAmount);
            }
        } else st.regenT = 0;
    }
    const held = isChainsawHeldNow();
    if (!held || pvp.isDown) {
        if (st.mode === 'start' || st.mode === 'boost') stopChainsawRev();
        st.mode = 'idle';
        st.t = 0;
        if (chainsawEngineLocal) {
            chainsawEngineLocal.stop();
            chainsawEngineLocal = null;
        }
        return;
    }
    st.t += delta;
    if (st.mode === 'swing') {
        const p = Math.min(1, st.t / CHAINSAW.swingDuration);
        if (st.sweep) {
            meleeBasis(state.yaw, state.pitch);
            meleeSweepStep(st.sweep, MELEE_SWEEP_CONFIG.chainsaw, st.stage, p, resolveChainsawSweepHit);
        }
        if (p >= 1) {
            st.mode = 'idle';
            st.t = 0;
        }
    } else if (st.mode === 'start' || st.mode === 'boost') {
        st.fuel = Math.max(0, st.fuel - CHAINSAW.fuelPerSec * delta);
        if (st.mode === 'start') {
            if (!st.pulled && st.t >= CHAINSAW_PULL.from) {
                st.pulled = true;
                playChainsawPull(1);
            }
            if (st.t >= CHAINSAW_PULL.peak && !chainsawEngineLocal) chainsawEngineLocal = new ChainsawEngineVoice();
            if (st.t >= CHAINSAW.startDuration) {
                st.mode = 'boost';
                st.t = 0;
                st.boostTickT = 0;
            }
        } else {
            st.boostTickT += delta;
            while (st.boostTickT >= CHAINSAW.boostTick) {
                st.boostTickT -= CHAINSAW.boostTick;
                chainsawBoostHits();
            }
        }
        if (chainsawEngineLocal) chainsawEngineLocal.set(st.mode === 'boost' ? 1 : 0.5, 1);
        if (st.fuel <= 0) stopChainsawRev();
    } else if (st.mode === 'stop') {
        if (st.t >= CHAINSAW.stopDuration) {
            st.mode = 'idle';
            st.t = 0;
        }
    }

    const shown = Math.ceil(st.fuel) * 100 + Math.ceil(st.cooldownLeft);
    if (shown !== st.shownFuel) {
        st.shownFuel = shown;
        updateAmmoUI();
    }
}
