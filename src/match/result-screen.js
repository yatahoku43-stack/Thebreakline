const DUEL_RESULT_GUNS = [
    'ar',
    'burst',
    'wildcat',
    'sniper',
    'shotgun',
    'glock',
    'revolver',
    'flaregun',
    'uzi',
    'epistol',
];
const DUEL_RESULT = {
    walkSpeed: 1.45,
    walkDist: 3.4,
    camDist1: 2.5,
    camDist2: 3.5,
    camHeight: 0.5,
    lookHeight: 1.2,
    finalTurn: 0.42,
    turnTime: 0.45,
    partnerBack: 1.5,
    partnerSide: 1.15,
    camApproach: 1.1,
    cardsDelay: 0.15,
    buttonsDelay: 0.9,
};
const duelResultShow = {
    active: false,
    t: 0,
    actors: [],
    arriveT: 0,
    dir: new THREE.Vector3(),
    camFinal: new THREE.Vector3(),
    look: new THREE.Vector3(),
    cardsShown: false,
    buttonsShown: false,
};
const _drRay = new THREE.Raycaster();
const _drV = new THREE.Vector3();

function sortDuelMvpOrder(ids) {
    return ids.slice().sort((x, y) => {
        const a = duelStatOf(x),
            b = duelStatOf(y);
        if (a.k !== b.k) return b.k - a.k;
        if (a.d !== b.d) return a.d - b.d;
        if (a.a !== b.a) return b.a - a.a;
        return x < y ? -1 : x > y ? 1 : 0;
    });
}
function duelResultNameOf(id) {
    if (id === localPlayerId) return localPlayerName;
    const e = remotePlayers[id];
    return (e && e.name) || (id === duel.opponentId && duel.opponentName) || 'Player';
}

function duelResultWeaponOf(id) {
    if (id === localPlayerId) {
        const held = currentHotbarSlot >= 0 ? HOTBAR_ITEMS[currentHotbarSlot] : null;
        if (DUEL_RESULT_GUNS.indexOf(held) >= 0) return held;
        if (DUEL_RESULT_GUNS.indexOf(currentLoadout.primary) >= 0) return currentLoadout.primary;
        if (DUEL_RESULT_GUNS.indexOf(currentLoadout.secondary) >= 0) return currentLoadout.secondary;
        return 'ar';
    }
    const e = remotePlayers[id];
    return e && DUEL_RESULT_GUNS.indexOf(e.weaponKey) >= 0 ? e.weaponKey : 'ar';
}
function duelResultColorOf(id) {
    if (id === localPlayerId) return player.userData.bodyColorHex;
    const e = remotePlayers[id];
    return (e && e.mesh && e.mesh.userData.bodyColorHex) || 0xf0f0f0;
}

function createDuelResultActor(id) {
    const mesh = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, duelResultColorOf(id));
    setModelAdminBadge(mesh, playerBadgeOn(id));
    scene.add(mesh);
    const weaponKey = duelResultWeaponOf(id);
    const model = createRemoteWeaponModel(weaponKey);
    if (model) {
        const hand = mesh.userData.gunAttachPoints[weaponHandIndex(model)];
        hand.add(model);
        mesh.userData.heldGun = model;
        mesh.userData.isAiming = true;
        const wcfg = WEAPON_REGISTRY[weaponKey];
        snapToAimPose(model, wcfg.aimPoseConfig, hand, wcfg.armStretch, mesh);
    }
    return mesh;
}
function disposeDuelResultActor(mesh) {
    const gun = mesh.userData.heldGun;
    if (gun && gun.parent) gun.parent.remove(gun);
    scene.remove(mesh);
    mesh.traverse((o) => {
        if (o.userData.sharedGfx) return;
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
            else o.material.dispose();
        }
    });
}

function duelResultFreeDist(origin, dir, maxDist) {
    let best = maxDist;
    for (const h of [0.5, 1.3]) {
        _drV.set(origin.x, origin.y + h, origin.z);
        _drRay.set(_drV, dir);
        _drRay.far = maxDist;
        const hits = _drRay.intersectObjects(collidableMeshes, false);
        if (hits.length && hits[0].distance < best) best = hits[0].distance;
    }
    return best;
}

function duelResultBodyBlocked(x, z) {
    const y = duelGroundAt(x, z);
    const r = PLAYER_RADIUS + 0.08;
    for (const c of activeCollidersNow()) {
        if (
            x > c.minX - r &&
            x < c.maxX + r &&
            z > c.minZ - r &&
            z < c.maxZ + r &&
            y + 0.15 < c.maxY &&
            y + 1.9 > c.minY
        )
            return true;
    }
    return false;
}

function duelResultPathClear(start, end) {
    const n = Math.max(1, Math.ceil(start.distanceTo(end) / 0.25));
    for (let i = 0; i <= n; i++) {
        const u = i / n;
        if (duelResultBodyBlocked(start.x + (end.x - start.x) * u, start.z + (end.z - start.z) * u)) return false;
    }
    return true;
}

function duelResultCamBlocked(p) {
    const m = 0.25;
    for (const c of activeCollidersNow()) {
        if (
            p.x > c.minX - m &&
            p.x < c.maxX + m &&
            p.z > c.minZ - m &&
            p.z < c.maxZ + m &&
            p.y > c.minY - m &&
            p.y < c.maxY + m
        )
            return true;
    }
    return false;
}

function duelResultLineClear(from, target) {
    _drV.copy(target).sub(from);
    const dist = _drV.length();
    _drRay.set(from, _drV.normalize());
    _drRay.far = dist;
    const hits = _drRay.intersectObjects(collidableMeshes, false);
    return !(hits.length && hits[0].distance < dist - 0.3);
}

function planDuelResultStage(spawn, towardCenter, camDist, withPartner) {
    const awayAng = Math.atan2(-towardCenter.x, -towardCenter.z);
    let best = null;
    for (const k of [0, 1.5, 3, 4.5, 6, 7.5]) {
        const ax = spawn.x + towardCenter.x * k,
            az = spawn.z + towardCenter.z * k;
        const anchor = new THREE.Vector3(ax, duelGroundAt(ax, az), az);
        if (duelResultBodyBlocked(ax, az)) continue;
        for (let i = 0; i < 13; i++) {
            const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12);
            const ang = awayAng + off;
            const d = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));

            const camFinal = anchor.clone().addScaledVector(d, camDist);
            camFinal.y = duelGroundAt(camFinal.x, camFinal.z) + DUEL_RESULT.camHeight;
            const camStart = camFinal.clone().addScaledVector(d, DUEL_RESULT.camApproach);
            if (duelResultCamBlocked(camFinal) || duelResultCamBlocked(camStart)) continue;
            if (
                duelResultFreeDist(anchor, d, camDist + DUEL_RESULT.camApproach + 0.3) <
                camDist + DUEL_RESULT.camApproach + 0.2
            )
                continue;
            for (const walk of [DUEL_RESULT.walkDist, 2.6, 1.8]) {
                const mvpStart = anchor.clone().addScaledVector(d, -walk);
                if (!duelResultPathClear(mvpStart, anchor)) continue;
                const score0 = walk * 2 - Math.abs(off) * 0.5 - k * 0.25;
                if (best && score0 <= best.score) continue;
                if (!duelResultLineClear(camFinal, anchor.clone().setY(anchor.y + 1.2))) continue;
                if (!withPartner) {
                    best = { score: score0, anchor, d, walk, sideSign: 1, camDist };
                    continue;
                }

                const side = new THREE.Vector3(d.z, 0, -d.x);
                for (const sign of [1, -1]) {
                    const pEnd = anchor
                        .clone()
                        .addScaledVector(d, -DUEL_RESULT.partnerBack)
                        .addScaledVector(side, DUEL_RESULT.partnerSide * sign);
                    pEnd.y = duelGroundAt(pEnd.x, pEnd.z);
                    const pStart = pEnd.clone().addScaledVector(d, -walk);
                    if (!duelResultPathClear(pStart, pEnd)) continue;
                    if (!duelResultLineClear(camFinal, pEnd.clone().setY(pEnd.y + 1.2))) continue;
                    best = { score: score0, anchor, d, walk, sideSign: sign, camDist };
                    break;
                }
            }
        }
    }
    return best;
}

function showDuelVictory(iWon, winTeam) {
    accRecordMatch(iWon, false);
    if (rankNow.on)
        rankReport(
            iWon,
            Object.keys(remotePlayers).some((id) => duel.teams[id] && duel.teams[id] !== duel.myTeam) ? 0 : 2
        );
    hideDuelRespawnScreen();
    hideDuelRoundResult();
    {
        const te = document.getElementById('duel-timer');
        if (te) {
            te.style.display = 'none';
            te.className = '';
        }
    }
    const countdownEl = document.getElementById('duel-round-countdown');
    if (countdownEl) countdownEl.style.display = 'none';
    const deathOverlay = document.getElementById('duel-death-overlay');
    if (deathOverlay) deathOverlay.style.display = 'none';
    blExitLock();
    if (duelSpectateTimer) {
        clearInterval(duelSpectateTimer);
        duelSpectateTimer = null;
    }
    duelSpectateTarget = null;
    duelFreezeMovement = true;
    if (state.adsActive) setAdsActive(false);
    clearAllCorpses();
    startDuelResultShow(winTeam || (iWon ? duel.myTeam : duelEnemyTeamId()));
}

function startDuelResultShow(winTeam) {
    endDuelResultShow();
    const winners = sortDuelMvpOrder(duelTeamMembers(winTeam));
    if (winners.length === 0) winners.push(winTeam === duel.myTeam ? localPlayerId : duel.opponentId || localPlayerId);
    const mvpId = winners[0];
    const partnerId = isDuelTeamMode(duel.mode) && winners.length > 1 ? winners[1] : null;

    const spawns = buildDuelSpawnMap();
    const sp =
        spawns[mvpId] || (duelTeamSpawnsOf(duel.map, duel.mode)[winTeam] || duelTeamSpawnsOf(duel.map, duel.mode).A)[0];
    const list = duelTeamSpawnsOf(duel.map, duel.mode);
    const cx = (list.A[0].x + list.B[0].x) / 2,
        cz = (list.A[0].z + list.B[0].z) / 2;
    const toCenter = new THREE.Vector3(cx - sp.x, 0, cz - sp.z);
    if (toCenter.lengthSq() < 1e-4) toCenter.set(0, 0, 1);
    toCenter.normalize();
    const camWant = partnerId ? DUEL_RESULT.camDist2 : DUEL_RESULT.camDist1;
    let plan = planDuelResultStage(sp, toCenter, camWant, !!partnerId);
    if (!plan) plan = planDuelResultStage(sp, toCenter, 1.9, !!partnerId);

    if (!plan)
        plan = {
            anchor: new THREE.Vector3(sp.x, duelGroundAt(sp.x, sp.z), sp.z),
            d: toCenter.clone().negate(),
            walk: 1.2,
            sideSign: 1,
            camDist: 1.9,
        };
    const anchor = plan.anchor;
    const d = plan.d;
    const walkDist = plan.walk;
    const camDist = plan.camDist;
    const side = new THREE.Vector3(d.z, 0, -d.x).multiplyScalar(plan.sideSign);
    const makePath = (end) => ({
        start: end.clone().addScaledVector(d, -walkDist),
        end: end.clone(),
    });
    const actors = [];
    const mvpMesh = createDuelResultActor(mvpId);
    actors.push({ id: mvpId, mesh: mvpMesh, partner: false, ...makePath(anchor) });
    if (partnerId) {
        const pEnd = anchor
            .clone()
            .addScaledVector(d, -DUEL_RESULT.partnerBack)
            .addScaledVector(side, DUEL_RESULT.partnerSide);
        actors.push({ id: partnerId, mesh: createDuelResultActor(partnerId), partner: true, ...makePath(pEnd) });
    }
    const walkYaw = Math.atan2(d.x, d.z);
    for (const a of actors) {
        a.mesh.position.set(a.start.x, duelGroundAt(a.start.x, a.start.z), a.start.z);
        a.prev = a.mesh.position.clone();
        a.walkYaw = walkYaw;

        a.finalYaw = walkYaw + (a.partner ? 0.5 : -1) * DUEL_RESULT.finalTurn * plan.sideSign;
        a.mesh.rotation.y = walkYaw + (a.finalYaw - walkYaw) * 0.55;

        for (let f = 0; f < 60; f++) {
            updatePlayerWalkAnimation(a.mesh, 0, 1 / 60, {
                onGround: true,
                velocityY: 0,
                justLanded: false,
                sliding: false,
                isRunning: false,
                runHoldTime: 0,
                crouching: false,
            });
        }
    }

    const lookBase = partnerId ? anchor.clone().lerp(actors[1].end, 0.3) : anchor.clone();
    duelResultShow.look.set(lookBase.x, duelGroundAt(lookBase.x, lookBase.z) + DUEL_RESULT.lookHeight, lookBase.z);
    duelResultShow.camFinal.copy(anchor).addScaledVector(d, camDist);
    duelResultShow.camFinal.y =
        duelGroundAt(duelResultShow.camFinal.x, duelResultShow.camFinal.z) + DUEL_RESULT.camHeight;
    duelResultShow.dir.copy(d);
    duelResultShow.actors = actors;
    duelResultShow.arriveT = walkDist / DUEL_RESULT.walkSpeed;
    duelResultShow.t = 0;
    duelResultShow.cardsShown = false;
    duelResultShow.buttonsShown = false;
    duelResultShow.active = true;
    camera.position.copy(duelResultShow.camFinal).addScaledVector(d, DUEL_RESULT.camApproach);
    camera.lookAt(duelResultShow.look);
    document.body.classList.add('duel-result-active');

    const winSide = duelSideOfTeam(winTeam);
    const sideEl = document.getElementById('duel-result-side');
    if (sideEl) {
        sideEl.textContent = isDuelFfa() ? 'FREE FOR ALL 優勝' : DUEL_SIDE_LABEL[winSide];
        sideEl.classList.toggle('cyan', winSide === 'cyan');
        sideEl.classList.toggle('orange', winSide === 'orange');
    }
    const cardsEl = document.getElementById('duel-result-cards');
    if (cardsEl) {
        cardsEl.innerHTML = '';
        for (const a of actors) {
            const card = document.createElement('div');
            card.className = 'dr-card' + (a.partner ? ' partner' : '');
            card.innerHTML =
                '<div class="dr-name"></div>' +
                '<div class="dr-stats">' +
                '<div class="dr-stat"><div class="dr-num" data-k="k">0</div><div class="dr-lbl">Eliminations</div></div>' +
                '<div class="dr-stat"><div class="dr-num" data-k="d">0</div><div class="dr-lbl">Deaths</div></div>' +
                '<div class="dr-stat assist"><div class="dr-num" data-k="a">0</div><div class="dr-lbl">Assists</div></div>' +
                '</div>';
            card.querySelector('.dr-name').textContent = duelResultNameOf(a.id);
            cardsEl.appendChild(card);
            a.card = card;
        }
        fillDuelResultStats();
    }
    const btns = document.getElementById('duel-result-buttons');
    if (btns) btns.classList.remove('show');
    const overlay = document.getElementById('duel-victory-overlay');
    if (overlay) {
        const top = overlay.querySelector('.dr-top');
        if (top) {
            top.style.animation = 'none';
            void top.offsetWidth;
            top.style.animation = '';
        }
        overlay.style.display = 'block';
    }
    updateDuelResultCards();
}

function fillDuelResultStats() {
    for (const a of duelResultShow.actors) {
        if (!a.card) continue;
        const st = duelStatOf(a.id);
        a.card.querySelectorAll('.dr-num').forEach((el) => {
            el.textContent = String(st[el.dataset.k] || 0);
        });
    }
}

function endDuelResultShow() {
    if (!duelResultShow.active && duelResultShow.actors.length === 0) return;
    for (const a of duelResultShow.actors) disposeDuelResultActor(a.mesh);
    duelResultShow.actors = [];
    duelResultShow.active = false;
    document.body.classList.remove('duel-result-active');
    const cardsEl = document.getElementById('duel-result-cards');
    if (cardsEl) cardsEl.innerHTML = '';
    const btns = document.getElementById('duel-result-buttons');
    if (btns) btns.classList.remove('show');
}

function updateDuelResultShow(delta) {
    const S = duelResultShow;
    S.t += delta;
    const walkU = Math.min(1, S.t / S.arriveT);
    for (const a of S.actors) {
        const u = walkU < 0.85 ? walkU : 0.85 + 0.15 * easeOutCubic((walkU - 0.85) / 0.15);
        const x = a.start.x + (a.end.x - a.start.x) * u;
        const z = a.start.z + (a.end.z - a.start.z) * u;
        a.mesh.position.set(x, duelGroundAt(x, z), z);
        const moved = a.mesh.position.distanceTo(a.prev);
        a.prev.copy(a.mesh.position);

        const tu = Math.max(0, Math.min(1, (S.t - S.arriveT) / DUEL_RESULT.turnTime));
        const turnK = 0.55 + 0.45 * easeInOutQuad(tu);
        a.mesh.rotation.y = a.walkYaw + (a.finalYaw - a.walkYaw) * turnK;
        updatePlayerWalkAnimation(a.mesh, moved, delta, {
            onGround: true,
            velocityY: 0,
            justLanded: false,
            sliding: false,
            isRunning: false,
            runHoldTime: 0,
            crouching: false,
        });
    }

    const approach = 1 - easeOutCubic(Math.min(1, S.t / (S.arriveT + 0.6)));
    const drift = Math.max(0, S.t - S.arriveT);
    const side = new THREE.Vector3(S.dir.z, 0, -S.dir.x);
    camera.position
        .copy(S.camFinal)
        .addScaledVector(S.dir, DUEL_RESULT.camApproach * approach)
        .addScaledVector(side, Math.sin(drift * 0.35) * 0.25);
    camera.lookAt(S.look);

    if (!S.cardsShown && S.t >= S.arriveT + DUEL_RESULT.cardsDelay) {
        S.cardsShown = true;
        fillDuelResultStats();
        S.actors.forEach((a, i) => {
            if (a.card) setTimeout(() => a.card && a.card.classList.add('show'), i * 120);
        });
    }
    if (!S.buttonsShown && S.t >= S.arriveT + DUEL_RESULT.buttonsDelay) {
        S.buttonsShown = true;
        const btns = document.getElementById('duel-result-buttons');
        if (btns) btns.classList.add('show');
    }
    updateDuelResultCards();
}

function updateDuelResultCards() {
    const S = duelResultShow;
    const W = window.innerWidth;
    const items = [];
    camera.updateMatrixWorld();
    for (const a of S.actors) {
        if (!a.card) continue;
        _drV.copy(a.mesh.position).project(camera);
        const w = a.card.offsetWidth || (a.partner ? 244 : 300);
        items.push({ a, x: (_drV.x * 0.5 + 0.5) * W, w });
    }
    if (items.length === 2) {
        const [p, q] = items[0].x <= items[1].x ? items : [items[1], items[0]];
        const need = (p.w + q.w) / 2 + 10;
        if (q.x - p.x < need) {
            const mid = (p.x + q.x) / 2;
            p.x = mid - need / 2;
            q.x = mid + need / 2;
        }
    }
    for (const it of items) {
        const half = it.w / 2 + 8;
        const x = Math.max(half, Math.min(W - half, it.x));
        it.a.card.style.left = x + 'px';
    }
}

document.getElementById('duel-btn-lobby').addEventListener('click', () => {
    exitDuelToLobby();
});
document.getElementById('duel-btn-rematch').addEventListener('click', () => {
    requestDuelRematch();
});

function requestDuelRematch() {
    const btnRematch = document.getElementById('duel-btn-rematch');
    if (btnRematch) {
        btnRematch.textContent = isDuelTeamMode(duel.mode) ? '全員を待っています…' : '相手を待っています…';
        btnRematch.disabled = true;
    }
    if (duelRematchRef) duelRematchRef.child(localPlayerId).set('yes');
}

function startNextDuelMatch() {
    if (duelRematchRef) duelRematchRef.set(null);
    const overlay = document.getElementById('duel-victory-overlay');
    if (overlay) overlay.style.display = 'none';
    endDuelResultShow();
    const btnRematch = document.getElementById('duel-btn-rematch');
    if (btnRematch) {
        btnRematch.textContent = 'リマッチ';
        btnRematch.disabled = false;
    }
    duel.phase = 'none';
    duel.downed = {};

    startDuelMapVote(0);
}

function buildDuelRoundData(o) {
    return {
        hostId: duel.hostId || localPlayerId,
        mode: duel.mode,
        map: duel.map || 'classic',
        sideA: duel.sideA || 'cyan',
        matchId: duel.matchId || null,
        teams: duel.teams,
        spawns: buildDuelSpawnMap(),
        phase: o.phase,

        startAt: o.startAt === undefined ? null : o.startAt,
        scoreA: o.scoreA,
        scoreB: o.scoreB,
        scoreC: o.scoreC || 0,
        ffa: o.ffa || null,
        winnerTeam: o.winnerTeam || null,

        voteStartAt: o.voteStartAt === undefined ? null : o.voteStartAt,
        voteEndsAt: o.voteEndsAt === undefined ? null : o.voteEndsAt,
        voteResult: o.voteResult || null,
        ts: Date.now(),
    };
}
