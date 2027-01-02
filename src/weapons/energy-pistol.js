let epistolShotIdx = 0;
let epistolFiringUntil = 0;
const epistolPending = {};
let epistolFlushT = 0;

function poseEpistolOffGun(mesh, delta) {
    const d = mesh.userData;
    const main = d.heldGun;
    const on = !!(main && main.userData.isEnergyPistol);
    let off = d.epistolOff;
    if (!on) {
        if (off) off.visible = false;
        return;
    }
    if (!off) {
        off = buildEnergyPistolModel();
        off.userData.weaponKey = 'epistol';
        d.epistolOff = off;
    }
    const mainIdx = weaponHandIndex(main);
    const hand = d.gunAttachPoints[1 - mainIdx];
    if (off.parent !== hand) hand.add(off);
    off.visible = main.visible !== false;
    off.scale.copy(main.scale);
    if (mesh === player && duelResultShow.active) {
        // 結果の画面だけ、前の置き方
        off.position.copy(main.position);
        main.getWorldQuaternion(_epQ);
        hand.getWorldQuaternion(_epQ2);
        off.quaternion.copy(_epQ2.invert().multiply(_epQ));
    }

    const entry = mesh === player ? null : findRemoteEntryByMesh(mesh);
    const anim = mesh === player ? equipAnim : entry ? entry.equipAnim : null;
    const spin = 0; // 回すのは HD.epistol の台本

    if (entry) {
        if (entry.epistolFiring && anim && anim.state === 'idle') {
            entry.epFireT = (entry.epFireT || 0) + delta;
            while (entry.epFireT >= EPISTOL.fireInterval) {
                entry.epFireT -= EPISTOL.fireInterval;
                entry.epShot = (entry.epShot || 0) + 1;
                epistolShotFx(entry.epShot & 1 ? off.userData : main.userData);
                if ((entry.epShot & 1) === 0 && !entry.tvData) playEpistolZapAt(mesh.position, 0.5);
            }
        } else entry.epFireT = 0;
    }
    for (const gd of [main.userData, off.userData]) {
        const g = gd.gun;
        g.spin = spin;
        if (g.flashT > 0) g.flashT = Math.max(0, g.flashT - delta);
        if (g.kick > 0) g.kick = Math.max(0, g.kick - delta * 1.6);
        applyEpistolTransforms(gd);
    }
}

function epistolShotFx(gd) {
    const g = gd.gun;
    g.flashT = 0.035;
    g.flashRot = Math.random() * Math.PI;
    g.kick = 0.05;
}

function playEpistolZapAt(pos, vol) {
    const dist = pos ? pos.distanceTo(player.position) : 0;
    const v = vol * Math.max(0, 1 - dist / 45);
    if (v > 0.02) gunAudio.playEnergyZap(v);
}

const epistolSparks = [];
function spawnEpistolSpark(point) {
    let s = epistolSparks.find((x) => x.life <= 0);
    if (!s) {
        if (epistolSparks.length >= 12) s = epistolSparks[0];
        else {
            const m = new THREE.Mesh(
                new THREE.OctahedronGeometry(0.05, 0),
                new THREE.MeshBasicMaterial({
                    color: 0x7ff8ff,
                    transparent: true,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                })
            );
            m.raycast = () => {};
            scene.add(m);
            s = { mesh: m, life: 0 };
            epistolSparks.push(s);
        }
    }
    s.life = 0.12;
    s.mesh.position.copy(point);
    s.mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    s.mesh.visible = true;
}

function updateEpistolSparks(delta) {
    for (const s of epistolSparks) {
        if (s.life <= 0) continue;
        s.life -= delta;
        const k = Math.max(0, s.life / 0.12);
        s.mesh.scale.setScalar(0.4 + (1 - k) * 1.3);
        s.mesh.material.opacity = k;
        if (s.life <= 0) s.mesh.visible = false;
    }
}

function tryFireEpistol() {
    if (pvp.isDown || duelFreezeMovement) return;
    if (!isHolding('epistol') || equipAnim.state !== 'idle') return;
    const main = heldEpistolModel.userData;
    const now = performance.now() / 1000;
    if (now - main.gun.lastFireTime < EPISTOL.fireInterval - 0.002) return;
    main.gun.lastFireTime = now;
    const off = player.userData.epistolOff && player.userData.epistolOff.userData;
    const gd = epistolShotIdx++ & 1 && off ? off : main;
    epistolShotFx(gd);
    epistolFiringUntil = now + EPISTOL.firingHold;
    crpShot('epistol');

    // 走ったまま撃った時は、他の銃と同じく走りの持ち方を解いて構えに戻す(これが無くて、走りの構えのまま撃てていた)
    if (state.isRunning) state.runHoldTime = Math.min(state.runHoldTime, RUN_POSE_DELAY - RUN_CARRY_FIRE_HOLD);
    if ((epistolShotIdx & 1) === 0) gunAudio.playEnergyZap(0.55);
    crosshairKick = Math.max(crosshairKick, 3);

    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const dir = currentAimForward();
    const target = findAimTarget(dir, 'epistol');
    if (target && target.distance <= EPISTOL.range) {
        const hitPoint = eye.clone().addScaledVector(dir, target.distance);
        spawnEpistolSpark(hitPoint);
        if (target.kind === 'player') queueEpistolHit(target.remoteId, target.part, target.distance);
        else applyDamageToDummy(target.dummy, target.part, 'epistol', target.distance);
    } else {
        const end = resolveAimPoint(eye, dir),
            jp = jumpPadRay(eye, end);
        spawnEpistolSpark(jp ? jp.point : end);
        if (jp && jp.d <= EPISTOL.range)
            jumpPadHurt(jp.pad, computeWeaponDamage('epistol', 'body', jp.d), true, jp.point);
    }
    if (!state.thirdPerson) {
        fpRecoilOffset.z += 0.006;
        fpRecoilPitch -= 0.004;
    }
}

function queueEpistolHit(remoteId, part, distance) {
    const entry = remotePlayers[remoteId];
    if (!entry || entry.isDown || entry.remoteGameMode !== gameMode || isTeammate(remoteId)) return;
    const amount = computeWeaponDamage('epistol', part, distance);
    const isHead = part === 'head';
    const hitMesh = isHead ? entry.mesh.userData.head : entry.mesh.userData.torso;
    spawnDamagePopup(
        hitMesh.getWorldPosition(new THREE.Vector3()),
        amount,
        isHead,
        damagePopupStackKey('epistol', remotePopupTargetKey(remoteId))
    );
    const p = epistolPending[remoteId] || (epistolPending[remoteId] = { amount: 0, head: true });
    p.amount += amount;
    p.head = p.head && isHead;
}

function flushEpistolHits() {
    for (const id in epistolPending) {
        const p = epistolPending[id];
        delete epistolPending[id];
        if (!(p.amount > 0) || !onlineEnabled || !fbDb || !currentRoomId) continue;
        fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(id))
            .push()
            .set({
                from: localPlayerId,
                part: p.head ? 'head' : 'body',
                weaponKind: 'epistol',
                amount: Math.round(p.amount * 1000) / 1000,
                ts: Date.now(),
            });
    }
}

function updateEpistol(delta) {
    updateEpistolSparks(delta);
    epistolFlushT += delta;
    if (epistolFlushT >= EPISTOL.flushInterval) {
        epistolFlushT = 0;
        flushEpistolHits();
    }
}

function isEpistolFiringNow() {
    return isHolding('epistol') && performance.now() / 1000 < epistolFiringUntil;
}
