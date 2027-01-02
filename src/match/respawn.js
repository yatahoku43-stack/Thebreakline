function respawnLocalPlayer() {
    pvp.isDown = false;

    if (typeof heldWildcatModel !== 'undefined' && heldWildcatModel) {
        heldWildcatModel.userData.gun.reloadCount = 0;
        heldWildcatModel.userData.gun.magSide = 0;
        applyWildcatTransforms(heldWildcatModel.userData);
    }
    if (typeof resetWildcatRecoil === 'function') resetWildcatRecoil();
    pvp.hp = pvp.maxHp;
    if (typeof resetThrowables === 'function') resetThrowables();
    resetAllUtilityCooldowns();
    refillAllGunAmmo();
    if (typeof heldRpgModel !== 'undefined') {
        cancelRpgReload();
        roundRefillRpg(heldRpgModel.userData);
    }
    if (typeof heldCrossbowModel !== 'undefined') {
        cancelCrossbowReload();
        roundRefillCrossbow(heldCrossbowModel.userData);
    }
    if (typeof heldGlModel !== 'undefined') roundRefillGl(heldGlModel.userData);
    updateHpUI();
    const overlay = document.getElementById('down-overlay');
    if (overlay) overlay.style.display = 'none';
    player.visible = true;

    const pts = RESPAWN_POINTS;
    const pt = pts[Math.floor(Math.random() * pts.length)];
    if (gameMode === 'lobby') lbaSpawn();
    else player.position.set(pt.x, arenaSurfaceFloorAt(pt.x, pt.z), pt.z);
    state.velocityY = 0;
    const dt0 = document.querySelector('#down-overlay .down-title');
    if (dt0) dt0.textContent = 'やられました';
}

function updateDummyTargets(delta) {
    for (const dummy of dummyTargets) {
        if (dummy.userData.isDpsDummy) continue;
        if (dummy.userData.respawnTimer > 0) {
            dummy.userData.respawnTimer -= delta;
            if (dummy.userData.respawnTimer <= 0) {
                dummy.userData.respawnTimer = 0;
                dummy.userData.health = dummy.userData.maxHealth;
                dummy.userData.headMesh.visible = true;
                dummy.userData.torsoMesh.visible = true;
                if (dummy.userData.finHidden) {
                    for (const k of dummy.userData.finHidden) k.visible = true;
                    dummy.userData.finHidden = null;
                }
            }
        }
    }
}

function recordDpsHit(dummy, amount) {
    dummy.userData.dpsTotal += amount;
    dummy.userData.dpsHits.push({ t: damagePopupClock, amount });
}

function spawnDpsLabel(dummy) {
    const el = document.createElement('div');
    el.className = 'dps-label';
    const totalEl = document.createElement('span');
    totalEl.className = 'dps-total';
    totalEl.textContent = '累計 0';
    const rateEl = document.createElement('span');
    rateEl.className = 'dps-rate';
    rateEl.textContent = 'DPS 0';
    el.appendChild(totalEl);
    el.appendChild(rateEl);
    document.body.appendChild(el);
    dpsLabels.push({ dummy, el, totalEl, rateEl });
}

function isDummyShownInScene(obj) {
    for (let o = obj; o; o = o.parent) {
        if (!o.visible) return false;
        if (o === scene) return true;
    }
    return false;
}

function updateDpsLabels() {
    const inRange = gameMode === 'arena' && activeArenaMap === 'range';
    for (const label of dpsLabels) {
        if (!inRange || !isDummyShownInScene(label.dummy)) {
            if (label.el.style.display !== 'none') label.el.style.display = 'none';
            continue;
        }
        const hits = label.dummy.userData.dpsHits;

        while (hits.length && damagePopupClock - hits[0].t > DPS_WINDOW) hits.shift();
        const windowSum = hits.reduce((s, h) => s + h.amount, 0);
        const dps = windowSum / DPS_WINDOW;

        const headMesh = label.dummy.userData.headMesh;
        const worldPos = new THREE.Vector3();
        headMesh.getWorldPosition(worldPos);
        worldPos.y += 0.55;
        const screen = worldPos.project(camera);
        if (screen.z > 1) {
            label.el.style.display = 'none';
            continue;
        }
        label.el.style.display = 'block';
        label.el.style.left = (screen.x * 0.5 + 0.5) * window.innerWidth + 'px';
        label.el.style.top = (1 - (screen.y * 0.5 + 0.5)) * window.innerHeight + 'px';
        label.totalEl.textContent = '累計 ' + Math.round(label.dummy.userData.dpsTotal);
        label.rateEl.textContent = 'DPS ' + dps.toFixed(1);
    }
}

const HEAD_HITBOX_SCALE = 0.92;
const AIM_LENIENCY_BY_WEAPON = {
    shotgun: 1.35,
    glock: 1.18,
    knife: 1.3,
    katana: 1.25,
};

function findAimTarget(dirOverride, weaponKind) {
    const eyeBase = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const dir =
        dirOverride ||
        new THREE.Vector3(
            Math.sin(state.yaw) * Math.cos(state.pitch),
            Math.sin(state.pitch),
            Math.cos(state.yaw) * Math.cos(state.pitch)
        );
    raycaster.set(eyeBase, dir);

    const leniency = (weaponKind ? AIM_LENIENCY_BY_WEAPON[weaponKind] : undefined) || 1.0;
    const hitMeshesForRay = dummyHitMeshes.concat(remoteHitMeshes);

    const scaledMeshes = [];
    for (const m of hitMeshesForRay) {
        const factor = leniency * (m.userData.hitPart === 'head' ? HEAD_HITBOX_SCALE : 1.0);
        if (factor === 1.0) continue;
        scaledMeshes.push({ mesh: m, prevScale: m.scale.clone() });
        m.scale.multiplyScalar(factor);
        m.updateMatrixWorld(true);
    }

    const targetHits = raycaster.intersectObjects(hitMeshesForRay, false);

    let nearestWallDist = Infinity;
    if (targetHits.length > 0) {
        const prevFar = raycaster.far;
        raycaster.far = Math.min(prevFar, targetHits[targetHits.length - 1].distance + 0.01);
        const wallHits = raycaster.intersectObjects(collidableMeshes, false);
        raycaster.far = prevFar;
        nearestWallDist = wallHits.length > 0 ? wallHits[0].distance : Infinity;
    }

    for (const { mesh, prevScale } of scaledMeshes) {
        mesh.scale.copy(prevScale);
        mesh.updateMatrixWorld(true);
    }

    for (const hit of targetHits) {
        if (hit.distance >= nearestWallDist) break;

        if (hit.object.userData.remoteId) {
            const entry = remotePlayers[hit.object.userData.remoteId];
            if (!entry || entry.isDown) continue;

            if (entry.remoteGameMode !== gameMode) continue;

            if (isTeammate(hit.object.userData.remoteId)) continue;
            return {
                kind: 'player',
                remoteId: hit.object.userData.remoteId,
                part: hit.object.userData.hitPart,
                distance: hit.distance,
            };
        }

        const dummy = hit.object.userData.dummyRoot;
        if (!dummy || dummy.userData.respawnTimer > 0) continue;
        return { kind: 'dummy', dummy, part: hit.object.userData.hitPart, distance: hit.distance };
    }

    return null;
}
