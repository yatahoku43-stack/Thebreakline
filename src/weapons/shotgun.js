function runShotgunRecoilAnimation(gunData, onComplete) {
    const g = gunData.gun;
    g.firing = true;
    let start = performance.now();
    const duration = 160;
    function step(now) {
        let p = (now - start) / duration;
        if (p < 0.35) {
            g.barrelTilt = Math.min((p / 0.35) * 0.14, 0.14);
        } else if (p <= 1.0) {
            g.barrelTilt = (1 - (p - 0.35) / 0.65) * 0.14;
        } else {
            g.barrelTilt = 0;
            g.firing = false;
            applyShotgunTransforms(gunData);
            if (onComplete) onComplete();
            return;
        }
        applyShotgunTransforms(gunData);
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function makeShotgunActionState() {
    return {
        active: false,
        kind: null,
        steps: null,
        idx: 0,
        t: 0,
        stepStarted: false,
        handFrom: null,
        handTo: null,
        handMix: 0,
        fromSlide: 0,
        fromRoll: 0,
        roll: 0,
        fromRig: makeShotgunRig(),
        rig: makeShotgunRig(),
        carry: null,
        saddleNext: 0,
        usedSaddle: [],
    };
}
function makeShotgunRig() {
    return { x: 0, y: 0, z: 0, yaw: 0, roll: 0 };
}
function isShotgunRigZero(r) {
    return !r.x && !r.y && !r.z && !r.yaw && !r.roll;
}
const SHOTGUN_RIG_KEYS = ['x', 'y', 'z', 'yaw', 'roll'];
const shotgunAction = makeShotgunActionState();

const SHOTGUN_FP_RIG = {
    reload: { x: 0.0, y: 0.15, z: -0.03, yaw: 0, roll: 0 },

    inspectPort: { x: 0.0, y: 0.12, z: -0.1, yaw: 0, roll: 0 },

    inspectLook: { x: 0.2, y: 0.01, z: -0.23, yaw: 0, roll: 0 },
};

const SHOTGUN_PUMP_STEPS = [
    { dur: 0.13, hand: 'pump_pulled', slide: 1, ease: 'out', start: 'pumpBack', end: 'eject' },
    { dur: 0.06 },
    { dur: 0.17, hand: 'pump_grab', slide: 0, ease: 'in', end: 'chamber' },
    { dur: 0.08, hand: null },
];

function buildShotgunReloadSteps(portLoad, gateCount) {
    const steps = [];
    if (portLoad) {
        steps.push(
            { dur: 0.16, hand: 'pump_grab_r1', roll: SHOTGUN_ROLL_PORT, rig: SHOTGUN_FP_RIG.reload },
            { dur: 0.16, hand: 'pump_pulled_r1', slide: 1, ease: 'out', start: 'pumpBack', end: 'eject' },
            { dur: 0.2, hand: 'saddle_r1', end: 'grabSaddle' },
            { dur: 0.2, hand: 'port_above_r1' },
            { dur: 0.12, hand: 'port_in_r1', end: 'portIn' },
            { dur: 0.16, hand: 'pump_pulled_r1' },
            { dur: 0.12, hand: 'pump_grab_r1', slide: 0, ease: 'in', end: 'pumpFwd' }
        );
    }
    if (gateCount > 0) {
        steps.push({ dur: 0.4, hand: 'pump_grab_r2', roll: SHOTGUN_ROLL_GATE, rig: SHOTGUN_FP_RIG.reload });
    }
    for (let i = 0; i < gateCount; i++) {
        steps.push(
            { dur: 0.22, hand: 'saddle_r2', end: 'grabSaddle' },
            { dur: 0.22, hand: 'gate_below_r2' },
            { dur: 0.16, hand: 'gate_in_r2', ease: 'in', end: 'gateIn' }
        );
    }
    steps.push({ dur: 0.24, hand: null, roll: 0, slide: 0, rig: 0 });
    return steps;
}

function buildShotgunInspectSteps(chamberLive) {
    const steps = [
        { dur: 0.6, hand: 'pump_grab_r3', roll: SHOTGUN_ROLL_INSPECT, rig: SHOTGUN_FP_RIG.inspectPort },
        { dur: 0.3, hand: 'pump_pulled_r3', slide: 1, ease: 'out', start: 'pumpBack', end: 'eject' },
        { dur: chamberLive ? 0.25 : 1.0 },
    ];
    if (chamberLive) {
        steps.push(
            { dur: 0.3, hand: 'port_take_r3', end: 'takeChamber' },
            { dur: 0.45, hand: 'look', rig: SHOTGUN_FP_RIG.inspectLook, start: 'liftShell' },
            { dur: 0.12, hand: 'look_up', ease: 'out', end: 'tossUp' },
            { dur: 0.5, hand: 'look' },
            { dur: 2.0, start: 'lookStart', end: 'lookEnd' },
            { dur: 0.12, hand: 'look_up', ease: 'out', end: 'tossPort' },
            { dur: 0.5, hand: 'pump_pulled_r3', rig: SHOTGUN_FP_RIG.inspectPort }
        );
    }
    steps.push(
        { dur: 0.22, hand: 'pump_grab_r3', slide: 0, ease: 'in', end: 'pumpFwd' },
        { dur: 0.6, hand: null, roll: 0, rig: 0 }
    );
    return steps;
}
const SHOTGUN_INSPECT_IDLE_TIME = 5.0;
const shotgunInspectIdle = { t: 0, armed: true };

function getShotgunLooseShell(gunData) {
    if (!gunData.looseShell) {
        const shell = createShotgunShellMesh(gunData.shellRedMat, gunData.shellBrassMat);
        shell.visible = false;
        gunData.shotgunGroup.add(shell);
        gunData.looseShell = shell;
    }
    return gunData.looseShell;
}

function ejectShotgunHull(gunData) {
    const src = gunData.chamberShell;
    const worldPos = new THREE.Vector3(),
        worldQuat = new THREE.Quaternion(),
        worldScale = new THREE.Vector3();
    src.updateMatrixWorld(true);
    src.getWorldPosition(worldPos);
    src.getWorldQuaternion(worldQuat);
    src.getWorldScale(worldScale);
    const hull = createShotgunShellMesh(gunData.spentRedMat, gunData.shellBrassMat);
    hull.position.copy(worldPos);
    hull.quaternion.copy(worldQuat);
    hull.scale.copy(worldScale);
    scene.add(hull);
    const sideDir = new THREE.Vector3(1, 0, 0).applyQuaternion(
        gunData.shotgunGroup.getWorldQuaternion(new THREE.Quaternion())
    );
    const vel = sideDir
        .multiplyScalar(1.6 + Math.random() * 0.6)
        .add(new THREE.Vector3(0, 2.2 + Math.random() * 0.6, 0));
    const rotVel = new THREE.Vector3(
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12
    );
    activeCasings.push({ mesh: hull, vel, rotVel, bounces: 0 });
    gunAudio.playShellBounce();
}

const SHOTGUN_ACTION_EVENTS = {
    pumpBack(st, gunData) {
        gunAudio.playMechanicalSnap(true);
    },
    pumpFwd(st, gunData) {
        gunAudio.playMechanicalSnap(false);
    },

    eject(st, gunData) {
        const g = gunData.gun;
        if (g.spentInChamber) {
            ejectShotgunHull(gunData);
            g.spentInChamber = false;
        }
    },

    chamber(st, gunData, isLocal) {
        const g = gunData.gun;
        gunAudio.playMechanicalSnap(false);
        if (!isLocal) {
            g.chamber = 'LIVE';
            return;
        }
        if (g.chamber !== 'LIVE' && g.magAmmo > 0) {
            g.magAmmo--;
            g.chamber = 'LIVE';
            updateAmmoUI();
        }
    },

    grabSaddle(st, gunData) {
        const shells = gunData.saddleShells;
        const src = shells[st.saddleNext % shells.length];
        st.saddleNext++;
        src.visible = false;
        if (st.usedSaddle.indexOf(src) < 0) st.usedSaddle.push(src);
        const loose = getShotgunLooseShell(gunData);
        loose.visible = true;
        loose.scale.setScalar(1);
        st.carry = { mode: 'hand', t: 0, fromPos: src.position.clone(), fromRotX: src.rotation.x };
        loose.position.copy(src.position);
        loose.rotation.set(src.rotation.x, 0, 0);
    },

    portIn(st, gunData, isLocal) {
        const g = gunData.gun;
        if (gunData.looseShell) gunData.looseShell.visible = false;
        st.carry = null;
        gunAudio.playMechanicalSnap(false);
        g.chamber = 'LIVE';
        g.spentInChamber = false;
        if (isLocal) {
            duelReserveConsume(g, 1);
            updateAmmoUI();
        }
    },

    takeChamber(st, gunData) {
        const g = gunData.gun;
        if (g.chamber !== 'LIVE') return;
        g.chamberShellHidden = true;
        applyShotgunTransforms(gunData);
        const loose = getShotgunLooseShell(gunData);
        loose.visible = true;
        loose.scale.setScalar(gunData.chamberShell.scale.x);
        loose.position.copy(gunData.chamberShell.position);
        loose.rotation.set(Math.PI / 2, 0, 0);
        st.carry = {
            mode: 'hand',
            t: 0,
            fromPos: gunData.chamberShell.position.clone(),
            fromRotX: Math.PI / 2,
            lift: 0,
        };
        gunAudio.playMechanicalSnap(false);
    },

    tossUp(st, gunData, isLocal, mesh) {
        startShotgunShellFlight(st, gunData, mesh, 'palm', 0.55, 0.3, 2);
    },
    lookStart(st) {
        if (st.carry) st.carry.wobble = true;
    },

    liftShell(st, gunData) {
        if (!st.carry || !gunData.looseShell) return;
        st.carry.lift = 0.08;
        st.carry.fromPos = gunData.looseShell.position.clone();
        st.carry.t = 0;
    },
    lookEnd(st) {
        if (st.carry) st.carry.wobble = false;
    },

    tossPort(st, gunData, isLocal, mesh) {
        startShotgunShellFlight(st, gunData, mesh, 'port', 0.45, 0.18, 1);
    },

    gateIn(st, gunData, isLocal) {
        const g = gunData.gun;
        if (gunData.looseShell) gunData.looseShell.visible = false;
        st.carry = null;
        gunAudio.playMechanicalSnap(false);
        if (isLocal && g.magAmmo < g.maxAmmo - 1) {
            g.magAmmo++;
            duelReserveConsume(g, 1);
            updateAmmoUI();
        }
    },
};

const _sgCarryV = new THREE.Vector3();
function updateShotgunCarry(st, gunData, mesh, delta) {
    const c = st.carry;
    const loose = gunData.looseShell;
    if (!c || !loose || !mesh || !mesh.userData.gunAttachPoints) return;
    const offIdx = 1 - weaponHandIndex(mesh.userData.heldGun);
    mesh.updateMatrixWorld(true);
    mesh.userData.gunAttachPoints[offIdx].getWorldPosition(_sgCarryV);
    gunData.shotgunGroup.worldToLocal(_sgCarryV);
    if (c.mode === 'hand') {
        c.t += delta;
        const k = easeInOutQuad(Math.min(1, c.t / 0.1));
        if (c.lift) {
            gunData.shotgunGroup.localToWorld(_sgCarryV);
            _sgCarryV.y += c.lift;
            gunData.shotgunGroup.worldToLocal(_sgCarryV);
        }
        loose.position.lerpVectors(c.fromPos, _sgCarryV, k);

        if (c.wobble) c.look = (c.look || 0) + delta;
        const look = c.look || 0;
        loose.rotation.set(
            c.fromRotX + (Math.PI / 2 - c.fromRotX) * k + Math.sin(look * 1.7) * 0.25,
            Math.sin(look * 2.3) * 0.7,
            0
        );
    } else if (c.mode === 'fly') {
        c.t += delta;
        const u = Math.min(1, c.t / c.dur);
        if (c.target === 'port') {
            _sgCarryV.copy(gunData.chamberShell.position);
            gunData.shotgunGroup.localToWorld(_sgCarryV);
        } else {
            mesh.userData.gunAttachPoints[offIdx].getWorldPosition(_sgCarryV);
            _sgCarryV.y += c.lift || 0;
        }
        mesh.worldToLocal(_sgCarryV);
        _sgCarryV.lerpVectors(c.startM, _sgCarryV, u);
        _sgCarryV.y += (4 * c.h * u * (1 - u)) / (mesh.scale.y || 1);
        mesh.localToWorld(_sgCarryV);
        gunData.shotgunGroup.worldToLocal(_sgCarryV);
        loose.position.copy(_sgCarryV);
        loose.rotation.set(Math.PI / 2 + u * c.turns * Math.PI * 2, 0, 0);
        if (u >= 1) {
            if (c.target === 'port') {
                loose.visible = false;
                gunData.gun.chamberShellHidden = false;
                applyShotgunTransforms(gunData);
                st.carry = null;
                gunAudio.playMechanicalSnap(false);
            } else {
                st.carry = { mode: 'hand', t: 0, fromPos: loose.position.clone(), fromRotX: Math.PI / 2, lift: c.lift };
            }
        }
    }
}
function startShotgunShellFlight(st, gunData, mesh, target, dur, h, turns) {
    const loose = gunData.looseShell;
    if (!loose || !loose.visible || !mesh) return;
    mesh.updateMatrixWorld(true);
    const startM = loose.getWorldPosition(new THREE.Vector3());
    mesh.worldToLocal(startM);
    st.carry = { mode: 'fly', t: 0, dur, h, turns, target, startM, lift: st.carry ? st.carry.lift : 0 };
}

function beginShotgunAction(st, kind, steps) {
    st.active = true;
    st.kind = kind;
    st.steps = steps;
    st.idx = 0;
    st.t = 0;
    st.stepStarted = false;
    st.handFrom = null;
    st.handTo = null;
    st.handMix = 0;
    st.carry = null;
    st.saddleNext = 0;
}

function advanceShotgunAction(st, gunData, delta, isLocal, mesh) {
    const g = gunData.gun;
    const step = st.steps[st.idx];
    if (!st.stepStarted) {
        st.stepStarted = true;
        st.fromSlide = g.slidePos;
        st.fromRoll = st.roll;
        for (const k of SHOTGUN_RIG_KEYS) st.fromRig[k] = st.rig[k];
        st.handFrom = st.handTo;
        if (step.hand !== undefined) st.handTo = step.hand;
        if (step.start) SHOTGUN_ACTION_EVENTS[step.start](st, gunData, isLocal, mesh);
    }
    st.t += delta;
    const u = Math.min(1, st.t / step.dur);
    const e = step.ease === 'in' ? u * u * u : step.ease === 'out' ? 1 - (1 - u) * (1 - u) * (1 - u) : easeInOutQuad(u);
    st.handMix = st.handFrom === st.handTo ? 1 : e;
    if (step.slide !== undefined) g.slidePos = st.fromSlide + (step.slide - st.fromSlide) * e;
    if (step.roll !== undefined) st.roll = st.fromRoll + (step.roll - st.fromRoll) * e;
    if (step.rig !== undefined) {
        for (const k of SHOTGUN_RIG_KEYS)
            st.rig[k] = st.fromRig[k] + ((step.rig ? step.rig[k] : 0) - st.fromRig[k]) * e;
    }

    g.pumpTilt = g.slidePos * 0.05;
    applyShotgunTransforms(gunData);
    updateShotgunCarry(st, gunData, mesh, delta);
    if (u >= 1) {
        if (step.end) SHOTGUN_ACTION_EVENTS[step.end](st, gunData, isLocal, mesh);
        const leftover = st.t - step.dur;
        st.idx++;
        st.t = 0;
        st.stepStarted = false;
        st.handFrom = st.handTo;
        st.handMix = 1;
        if (st.idx >= st.steps.length) {
            finishShotgunAction(st, gunData);
            return false;
        }
        if (leftover > 1e-6) return advanceShotgunAction(st, gunData, leftover, isLocal, mesh);
    }
    return true;
}

function finishShotgunAction(st, gunData) {
    st.active = false;
    st.kind = null;
    st.carry = null;
    if (gunData) {
        const g = gunData.gun;
        st.usedSaddle.forEach((shell) => {
            shell.visible = true;
        });
        if (gunData.looseShell) gunData.looseShell.visible = false;
        g.slidePos = 0;
        g.pumpTilt = 0;
        g.pumping = false;
        g.reloading = false;
        g.chamberShellHidden = false;
        applyShotgunTransforms(gunData);
    }
    st.usedSaddle.length = 0;
}

function startLocalShotgunAction(kind, steps) {
    const gunData = heldShotgunModel.userData;
    beginShotgunAction(shotgunAction, kind, steps);
    gunData.gun.pumping = kind === 'pump';
    gunData.gun.reloading = kind === 'reload';
}

function abortLocalShotgunAction() {
    const st = shotgunAction;
    if (!st.active) return;
    const gunData = heldShotgunModel.userData;
    const g = gunData.gun;
    if (st.kind === 'pump' && g.chamber !== 'LIVE' && g.magAmmo > 0) {
        g.magAmmo--;
        g.chamber = 'LIVE';
        g.spentInChamber = false;
    }
    finishShotgunAction(st, gunData);
    updateAmmoUI();
}
function updateShotgunAction(delta) {
    const st = shotgunAction;
    if (!isHolding('shotgun')) {
        if (st.active) abortLocalShotgunAction();
        st.roll = 0;
        for (const k of SHOTGUN_RIG_KEYS) st.rig[k] = 0;
        return;
    }
    const gunData = heldShotgunModel.userData;
    if (
        st.active &&
        st.kind === 'inspect' &&
        (equipAnim.state !== 'idle' || state.adsActive || pvp.isDown || lbaNo())
    ) {
        abortLocalShotgunAction();
    }
    if (st.active) {
        advanceShotgunAction(st, gunData, delta, true, player);
    } else {
        if (st.roll !== 0) {
            st.roll += (0 - st.roll) * smoothK(delta, 12);
            if (Math.abs(st.roll) < 0.001) st.roll = 0;
        }
        if (!isShotgunRigZero(st.rig)) {
            const k12 = smoothK(delta, 12);
            for (const k of SHOTGUN_RIG_KEYS) {
                st.rig[k] -= st.rig[k] * k12;
                if (Math.abs(st.rig[k]) < 0.0005) st.rig[k] = 0;
            }
        }
    }
    reloadGunTilt = st.roll;

    const idle = shotgunInspectIdle;
    const busy =
        st.active ||
        lbaNo() ||
        equipAnim.state !== 'idle' ||
        quickAction.active ||
        gunData.gun.firing ||
        state.adsActive ||
        pvp.isDown ||
        duelFreezeMovement ||
        !state.onGround ||
        !!player.userData.walkMoving;
    if (busy) {
        if (!(st.active && st.kind === 'inspect')) {
            idle.t = 0;
            idle.armed = true;
        }
        return;
    }
    if (!idle.armed) return;
    idle.t += delta;
    if (idle.t >= SHOTGUN_INSPECT_IDLE_TIME) {
        idle.t = 0;
        startShotgunInspect();
    }
}
function startShotgunInspect() {
    const g = heldShotgunModel.userData.gun;
    if (shotgunAction.active) return;
    shotgunInspectIdle.armed = false;
    const live = g.chamber === 'LIVE';
    startLocalShotgunAction('inspect', buildShotgunInspectSteps(live));
    broadcastFireEvent('shotgun', { ins: 1, live: live ? 1 : 0 });
}

function triggerShotgunAutoCock() {
    const g = heldShotgunModel.userData.gun;
    if (!isHolding('shotgun') || shotgunAction.active || g.firing) return;
    if (g.chamber === 'LIVE') return;
    if (g.magAmmo <= 0) return;
    startLocalShotgunAction('pump', SHOTGUN_PUMP_STEPS);
}

function triggerShotgunFullReload() {
    const gunData = heldShotgunModel.userData;
    const g = gunData.gun;
    if (shotgunAction.active && shotgunAction.kind === 'inspect') abortLocalShotgunAction();
    if (shotgunAction.active || g.firing) return;
    const chamberLive = g.chamber === 'LIVE';
    const rawMissing = g.maxAmmo - ((chamberLive ? 1 : 0) + g.magAmmo);
    if (rawMissing <= 0) return;

    const grant = duelReserveGrantable(g, rawMissing);
    if (grant <= 0) return;
    const portLoad = !chamberLive;
    const gateCount = grant - (portLoad ? 1 : 0);
    startLocalShotgunAction('reload', buildShotgunReloadSteps(portLoad, gateCount));

    broadcastEvent('reload', 'shotgun', { chamberWasLive: chamberLive, n: gateCount });
}

function cancelShotgunReloadForFire() {
    if (shotgunAction.active && shotgunAction.kind !== 'pump') abortLocalShotgunAction();
}

function updateRemoteShotgunActions(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        if (!entry || !entry.shotgunAction) continue;
        const st = entry.shotgunAction;
        const model = entry.weaponModel;
        const ok = model && model.userData && model.userData.isShotgun && entry.weaponKey === 'shotgun';
        if (!ok) {
            if (st.active) finishShotgunAction(st, null);
            st.roll = 0;
            continue;
        }
        if (st.active) {
            advanceShotgunAction(st, model.userData, delta, false, entry.mesh);
        } else if (st.roll !== 0) {
            st.roll += (0 - st.roll) * smoothK(delta, 12);
            if (Math.abs(st.roll) < 0.001) st.roll = 0;
        }
        entry.reloadGunTilt = st.roll;
    }
}
function startRemoteShotgunAction(entry, gunData, kind, steps) {
    const st = entry.shotgunAction;
    if (!st || !gunData || !gunData.isShotgun) return;
    if (st.active) finishShotgunAction(st, gunData);
    beginShotgunAction(st, kind, steps);
}

function tryFireShotgun() {
    const gunData = heldShotgunModel.userData;
    const g = gunData.gun;

    cancelShotgunReloadForFire();
    if (shotgunAction.active || g.firing) return;
    if (reloadAnim.active) return;

    if (g.chamber !== 'LIVE') {
        gunAudio.playDryClick();
        return;
    }

    gunAudio.playGunshot();
    triggerMuzzleFlashFX(gunData);
    const sgShot = fireShotgunPellets(gunData);
    broadcastFireEvent('shotgun', {
        bx: +sgShot.origin.x.toFixed(2),
        by: +sgShot.origin.y.toFixed(2),
        bz: +sgShot.origin.z.toFixed(2),

        pd: sgShot.dirs.map((d) => {
            const yp = dirToYawPitch(d);
            return [yp.yaw, yp.pitch];
        }),
    });
    g.chamber = 'EMPTY';
    g.spentInChamber = true;
    g.recoilKick = 1.0;
    runShotgunRecoilAnimation(gunData, triggerShotgunAutoCock);
    updateAmmoUI();

    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.06;
        fpRecoilOffset.z += 0.1;
        fpRecoilPitch -= 0.15;
    }
}
