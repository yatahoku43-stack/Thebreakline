function lobbyBuildNewEnvironment() {
    lobbyNewBuffer('lobby/lobby_hf.bin', 'BL_LOBBY_HF_B64')
        .then((buf) => {
            const dv = new DataView(buf);
            lobbyHF.w = dv.getUint16(0, true);
            lobbyHF.h = dv.getUint16(2, true);
            lobbyHF.x0 = dv.getFloat32(4, true);
            lobbyHF.z0 = dv.getFloat32(8, true);
            lobbyHF.res = dv.getFloat32(12, true);
            lobbyHF.y0 = dv.getFloat32(16, true);
            lobbyHF.data = new Uint8Array(buf, 20, lobbyHF.w * lobbyHF.h);
            lobbyHF.ready = true;
            lobbyBuildNewPods();
            lobbyBuildRangeGate();
            lobbyBuildXmas();
            if (lobbyNewPortalRing)
                lobbyNewPortalRing.position.y = lobbyHFFloor(LOBBY_TO_ARENA_PORTAL.x, LOBBY_TO_ARENA_PORTAL.z) + 0.1;
            if (
                gameMode === 'lobby' &&
                Math.abs(player.position.x - NLT.spawnX) < 0.5 &&
                Math.abs(player.position.z - NLT.spawnZ) < 0.5
            )
                player.position.y = lobbyHFFloor(NLT.spawnX, NLT.spawnZ) + 0.05;
        })
        .catch((e) => console.error('[新ロビー] 歩ける高さの地図の読み込みに失敗', e));
    lobbyNewBuffer('lobby/lobby_new.bin', 'BL_LOBBY_BIN_B64')
        .then((buf) => {
            // 材質は今のロビーと同じ値(壁 r0.6/m0.5、床 r0.8 など)。色は頂点色で持つ
            const mats = [
                new THREE.MeshStandardMaterial({
                    vertexColors: true,
                    flatShading: true,
                    roughness: 0.6,
                    metalness: 0.5,
                    side: THREE.DoubleSide,
                    polygonOffset: true,
                    polygonOffsetFactor: 1,
                    polygonOffsetUnits: 1,
                }),
                new THREE.MeshStandardMaterial({
                    vertexColors: true,
                    flatShading: true,
                    roughness: 0.85,
                    metalness: 0.05,
                    side: THREE.DoubleSide,
                    polygonOffset: true,
                    polygonOffsetFactor: 1,
                    polygonOffsetUnits: 1,
                }),
                new THREE.MeshBasicMaterial({
                    vertexColors: true,
                    side: THREE.DoubleSide,
                    toneMapped: false,
                    polygonOffset: true,
                    polygonOffsetFactor: -1,
                    polygonOffsetUnits: -1,
                }),
                new THREE.MeshStandardMaterial({
                    vertexColors: true,
                    roughness: 0.15,
                    metalness: 0.3,
                    transparent: true,
                    opacity: 0.28,
                    depthWrite: false,
                    side: THREE.DoubleSide,
                }),
            ];
            for (const { kind, geo } of lobbyParseBin(buf)) {
                const m = new THREE.Mesh(geo, mats[kind] || mats[0]);
                m.matrixAutoUpdate = false;
                m.frustumCulled = false;
                if (kind === 1) m.receiveShadow = true;
                lobbyGroup.add(m);
            }
            lobbyShadowBakePending = true;
        })
        .catch((e) => console.error('[新ロビー] 形の読み込みに失敗', e));
    // アリーナへの入口(つきあたりの円形の広間)を示す光る輪
    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(LOBBY_TO_ARENA_PORTAL.radius, 0.12, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0x00d9ff, toneMapped: false })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(LOBBY_TO_ARENA_PORTAL.x, NLT.floorY + 0.1, LOBBY_TO_ARENA_PORTAL.z);
    lobbyGroup.add(ring);
    lobbyNewPortalRing = ring;

    // 光: 今のロビーと同じ、通路の左にシアン・右にオレンジ
    const cyanLight = new THREE.PointLight(NL_XMAS ? 0xff2233 : 0x00d9ff, 3, 25);
    cyanLight.position.set(nlX(-6), NLT.floorY + 2.5, nlZ(-40));
    lobbyGroup.add(cyanLight);
    const orangeLight = new THREE.PointLight(NL_XMAS ? 0x22e04a : 0xff8800, 3, 25);
    orangeLight.position.set(nlX(2), NLT.floorY + 2.5, nlZ(-40));
    lobbyGroup.add(orangeLight);
    lobbyNeonLights.cyan = cyanLight;
    lobbyNeonLights.orange = orangeLight;

    // 休憩所(旧ロビーの座標そのまま。新ロビーの方を合わせてある)とデュエルTV
    lobbyBuildBreakRoom();
    lobbyBuildBreakEntrance();
    lobbyBuildDuelTv();

    // 元モデルの置物(木・水風船・おもちゃのパトカー)。人の置物はスキンの定義の後で作る(lobbyBuildNewNpcs)
    lobbyBuildNewProps();
}
let lobbyNewPortalRing = null;

function buildLobbyEnvironment() {
    if (LOBBY_HANGAR) {
        lobbyBuildHangar();
        return;
    }
    if (NEW_LOBBY) {
        lobbyBuildNewEnvironment();
        return;
    }
    const arrowTex = lobbyCreateArrowTexture();
    arrowTex.wrapS = THREE.RepeatWrapping;
    arrowTex.wrapT = THREE.RepeatWrapping;
    arrowTex.repeat.set(1, 14);
    const padTex = lobbyCreatePodPadTexture();

    const runwayWidth = 6.5;

    const runwayFrontZ = 25,
        runwayBackZ = LOBBY_TO_ARENA_PORTAL.z - 3;
    const runwayLength = runwayFrontZ - runwayBackZ;
    const runwayCenterZ = (runwayFrontZ + runwayBackZ) / 2;
    const runwayGeo = new THREE.PlaneGeometry(runwayWidth, runwayLength);
    const runwayMat = new THREE.MeshStandardMaterial({ map: arrowTex, roughness: 0.3, metalness: 0.2 });
    const runway = new THREE.Mesh(runwayGeo, runwayMat);
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(0, 0, runwayCenterZ);
    runway.receiveShadow = true;
    lobbyGroup.add(runway);

    const borderGeo = new THREE.BoxGeometry(0.2, 0.15, runwayLength);
    const cyanNeonMat = new THREE.MeshBasicMaterial({ color: 0x00d9ff });
    const leftNeon = new THREE.Mesh(borderGeo, cyanNeonMat);
    leftNeon.position.set(-runwayWidth / 2, 0.08, runwayCenterZ);
    lobbyGroup.add(leftNeon);

    const orangeNeonMat = new THREE.MeshBasicMaterial({ color: 0xff8800 });
    const rightNeon = new THREE.Mesh(borderGeo, orangeNeonMat);
    rightNeon.position.set(runwayWidth / 2, 0.08, runwayCenterZ);
    lobbyGroup.add(rightNeon);

    const podSpacing = 11;
    const podCount = 4;
    for (let i = 0; i < podCount; i++) {
        const zPos = 10 - i * podSpacing;
        lobbyCreatePodStation(-1, zPos, padTex, '0/1', false);
        lobbyCreatePodStation(1, zPos, padTex, '0/2', true);
    }

    const pods2v2 = lobbyPods.filter((p) => p.is2v2).sort((a, b) => b.zPos - a.zPos);
    pods2v2.forEach((p, idx) => {
        p.groupId = Math.floor(idx / 2);
        p.teamSlot = idx % 2 === 0 ? 'A' : 'B';
    });

    const pad2v1 = lobbyCreatePodPadTexture(true);
    lobbyCreatePodStation(-1, LOBBY_2V1_Z, pad2v1, '0/2', true, '2v1', 'A');
    lobbyCreatePodStation(1, LOBBY_2V1_Z, pad2v1, '0/1', true, '2v1', 'B');
    lobbyCreateOverheadSign(-4.3, 6.2, LOBBY_2V1_Z + 4.5, '2v1', -0.15);
    lobbyCreateOverheadSign(4.3, 6.2, LOBBY_2V1_Z + 4.5, '2v1', 0.15);

    lobbyCreatePodStation(-1, LOBBY_2V2V2_Z, padTex, '0/2', true, '2v2v2', 'A');
    lobbyCreatePodStation(1, LOBBY_2V2V2_Z, padTex, '0/2', true, '2v2v2', 'B');
    lobbyCreatePodStation(-1, LOBBY_2V2V2_C_Z, lobbyCreatePodPadTexture(false, true), '0/2', true, '2v2v2', 'C');
    lobbyCreateOverheadSign(-4.3, 6.2, LOBBY_2V2V2_Z + 4.5, '2v2v2', -0.15);
    lobbyCreateOverheadSign(4.3, 6.2, LOBBY_2V2V2_Z + 4.5, '2v2v2', 0.15);

    const pad3v3 = lobbyCreatePodPadTexture(false, false, true);

    lobbyCreatePodStation(
        1,
        LOBBY_2V2V2_C_Z,
        lobbyCreatePodPadTexture(false, false, false, true),
        '0/6',
        true,
        'ffa',
        null
    );
    lobbyCreatePodStation(-1, LOBBY_3V3_Z, pad3v3, '0/3', true, '3v3', 'A');
    lobbyCreatePodStation(1, LOBBY_3V3_Z, pad3v3, '0/3', true, '3v3', 'B');
    lobbyCreateOverheadSign(-4.3, 6.2, LOBBY_3V3_Z + 4.5, '3v3', -0.15);
    lobbyCreateOverheadSign(4.3, 6.2, LOBBY_3V3_Z + 4.5, '3v3', 0.15);

    lobbyBuildCorridorStructure(runwayLength, runwayCenterZ);

    lobbyCreateOverheadSign(-3.5, 6.2, 5, '1v1', -0.15);
    lobbyCreateOverheadSign(3.5, 6.2, 5, '2v2', 0.15);
    lobbyCreateOverheadSign(-3.5, 6.2, -18, '1v1', -0.15);
    lobbyCreateOverheadSign(3.5, 6.2, -18, '2v2', 0.15);

    const endGateGeo = new THREE.BoxGeometry(16, 12, 2);
    const endGateMat = new THREE.MeshBasicMaterial({ color: 0x030406 });
    const endGate = new THREE.Mesh(endGateGeo, endGateMat);
    endGate.position.set(LOBBY_TO_ARENA_PORTAL.x, 6, LOBBY_TO_ARENA_PORTAL.z - 1.2);
    lobbyGroup.add(endGate);

    const cyanLight = new THREE.PointLight(0x00d9ff, 3, 25);
    cyanLight.position.set(-8, 3, 0);
    lobbyGroup.add(cyanLight);
    const orangeLight = new THREE.PointLight(0xff8800, 3, 25);
    orangeLight.position.set(8, 3, 0);
    lobbyGroup.add(orangeLight);
    lobbyNeonLights.cyan = cyanLight;
    lobbyNeonLights.orange = orangeLight;
}

buildLobbyEnvironment();

function forceEmptyHands() {
    if (player.userData.heldGun && player.userData.heldGun.parent) {
        player.userData.heldGun.parent.remove(player.userData.heldGun);
    }

    if (heldKnifeModel.parent) heldKnifeModel.parent.remove(heldKnifeModel);
    knifeSwing.active = false;
    knifeSwing.progress = 0;
    fistAttack.punching = false;
    fistAttack.progress = 0;
    fistAttack.stage = 0;
    state.airJumpsUsed = 0;

    if (heldGrenadeModel.parent) heldGrenadeModel.parent.remove(heldGrenadeModel);
    if (heldMolotovModel.parent) heldMolotovModel.parent.remove(heldMolotovModel);
    if (heldSmokeModel.parent) heldSmokeModel.parent.remove(heldSmokeModel);
    if (heldFlashModel.parent) heldFlashModel.parent.remove(heldFlashModel);
    heldGrenadeModel.visible = true;
    heldMolotovModel.visible = true;
    heldSmokeModel.visible = true;
    heldFlashModel.visible = true;
    resetThrowables();
    player.userData.heldGun = null;
    player.userData.isAiming = false;
    currentHotbarSlot = -1;
    equipAnim.state = 'idle';
    equipAnim.blend = 1;
    equipAnim.pendingSlot = -1;
    equipAnim.onDrawComplete = null;

    quickAction.active = false;
    quickAction.kind = null;
    quickAction.returnSlot = -1;
    quickAction.stage = null;
    quickActionWatchActive = null;
    if (typeof updateSlotBarUI === 'function') updateSlotBarUI();
    if (typeof updateAmmoUI === 'function') updateAmmoUI();
}

function setGameMode(mode) {
    if (botMatch.rangeRoom && mode !== 'arena') stopRangeBotRoom();

    if (typeof clearAllFlareEffects === 'function') clearAllFlareEffects();
    if (typeof clearAllBullets === 'function') clearAllBullets();
    if (typeof clearAllJumpPads === 'function') clearAllJumpPads();
    if (typeof clearAllBrickWalls === 'function') clearAllBrickWalls();
    if (gameMode === 'lobby' && mode !== 'lobby' && (currentHotbarSlot >= 0 || player.userData.heldGun))
        resetHeldWeaponAfterLoadoutChange();
    if (gameMode !== mode && (mode === 'lobby' || gameMode === 'lobby') && !pvp.isDown) {
        pvp.hp = pvp.maxHp;
        updateHpUI();
    }
    const enteringArena = mode === 'arena' && gameMode !== 'arena';
    gameMode = mode;

    if (enteringArena) {
        resetAllUtilityCooldowns();
        refillAllGunAmmo();
    }

    if (typeof syncDummyActivation === 'function') syncDummyActivation();
    const inLobby = mode === 'lobby';
    const inDuelArena = mode === 'duelArena';
    lobbyGroup.visible = inLobby;

    arenaGroup.visible = mode === 'arena' && activeArenaMap === 'range';

    setDuelMapGroupsVisible(inDuelArena, activeDuelMap);
    applySceneAtmosphere(inLobby);

    for (const l of muzzleLightPool) l.visible = !inLobby;

    renderer.shadowMap.autoUpdate = false;
    if (inLobby) lobbyShadowBakePending = true;
    else shadowForceUpdate = true;
    if (typeof getCollidableMeshes === 'function') {
        collidableMeshes = getCollidableMeshes();
    }

    for (const rid in remotePlayers) {
        const rEntry = remotePlayers[rid];
        rEntry.mesh.visible = rEntry.remoteGameMode === mode;
    }

    if (typeof publishPresenceMeta === 'function') publishPresenceMeta();

    const noWeapons = inLobby && !lbaMe();
    lba.ui = null;
    const slotBarEl = document.getElementById('slot-bar');
    if (slotBarEl) slotBarEl.style.display = noWeapons ? 'none' : '';
    const quickBarEl = document.getElementById('quick-bar');
    if (quickBarEl) quickBarEl.style.display = noWeapons ? 'none' : '';

    if (!noWeapons && typeof layoutUnderSlotBar === 'function') {
        requestAnimationFrame(() => {
            layoutUnderSlotBar();
            applyHudLayout();
        }); // 隠れている間は、画面からはみ出ていないかを調べられない
    }

    // 射撃場・ボット対戦・ロードアウトはロビー下のプレイボタンの横/プレイ画面に移した
    const arenaShortcutEl = document.getElementById('arena-shortcut-btn');
    if (arenaShortcutEl) arenaShortcutEl.style.display = 'none';

    const botsShortcutEl = document.getElementById('bots-shortcut-btn');
    if (botsShortcutEl) botsShortcutEl.style.display = 'none';
    if (typeof qmSetLobbyBarVisible === 'function') qmSetLobbyBarVisible(inLobby && !duel.active);
    if (!inLobby && typeof botPodState !== 'undefined' && botPodState.shown) hideBotPodPanel();

    const loadoutBtnEl2 = document.getElementById('loadout-btn');
    if (loadoutBtnEl2) loadoutBtnEl2.style.display = 'none';

    const tbEl = document.getElementById('tb');
    if (tbEl) tbEl.dataset.m = inDuelArena ? 'duel' : inLobby ? 'lobby' : 'arena';
    const updateLogBtnEl2 = document.getElementById('update-log-btn');
    if (updateLogBtnEl2) updateLogBtnEl2.style.display = inLobby ? 'flex' : 'none';
    if (!inLobby && typeof closeUpdateInfoOverlay === 'function') closeUpdateInfoOverlay();

    const settingsBtnEl2 = document.getElementById('settings-btn');
    if (settingsBtnEl2) settingsBtnEl2.style.display = inLobby ? 'flex' : 'none';
    if (!inLobby && typeof closeSettingsOverlay === 'function') closeSettingsOverlay();

    const accBtnEl2 = document.getElementById('acc-btn');
    if (accBtnEl2) accBtnEl2.style.display = inLobby ? 'flex' : 'none';
    if (!inLobby && typeof accClose === 'function' && accOpenNow) accClose();

    const patchBtnEl2 = document.getElementById('patch-btn');
    if (patchBtnEl2) patchBtnEl2.style.display = inLobby ? 'flex' : 'none';
    if (!inLobby && typeof closePatchOverlay === 'function') closePatchOverlay();

    const qaBtnEl2 = document.getElementById('qa-btn');
    if (qaBtnEl2) qaBtnEl2.style.display = inLobby ? 'flex' : 'none';
    if (!inLobby && typeof closeQaOverlay === 'function') closeQaOverlay();
    for (const q of ['gem-btn', 'emo-btn']) {
        const e = document.getElementById(q);
        if (e) e.style.display = inLobby ? 'flex' : 'none';
    }
    if (typeof emo !== 'undefined' && emo && emo.open) emoToggle(false);
    if (typeof recBtn === 'function') {
        try {
            if (!inLobby) recClose();
            recBtn();
        } catch (e) {}
    } // 起動の途中は、まだ用意ができていない

    if (!inLobby && !inDuelArena && typeof loadoutScreenOpen !== 'undefined' && loadoutScreenOpen) {
        loadoutScreenOpen = false;
        document.getElementById('loadout-overlay').classList.remove('active');
        if (typeof setLobbyBgmMuffled === 'function') setLobbyBgmMuffled(false);
    }

    if (inLobby) {
        if (lobbyBgmLoaded) {
            unlockLobbyBgm();
            setLobbyBgmMuffled(typeof loadoutScreenOpen !== 'undefined' && loadoutScreenOpen);
        }

        forceEmptyHands();
        if (NEW_LOBBY) {
            player.position.set(
                NLT.spawnX,
                (lobbyHF.ready ? lobbyHFFloor(NLT.spawnX, NLT.spawnZ) : NLT.floorY) + 0.05,
                NLT.spawnZ
            );
            state.yaw = LOBBY_HANGAR && wvLive() ? Math.PI : nlYaw(Math.PI);
            state.pitch = -0.12;
        } // 十字路の真ん中、ポッド通路の方を向いて
        else player.position.set(0, 0, 12);

        for (const pod of lobbyPods) {
            if (pod.occupied) {
                pod.occupied = false;
                updatePodScreen(pod);
                updatePodPreviewScreen(pod);
            }
        }
        currentLobbyPod = null;
        if (typeof updateSlotBarUI === 'function') updateSlotBarUI();
        if (typeof updateAmmoUI === 'function') updateAmmoUI();
    } else if (inDuelArena) {
        if (lobbyBgm.isPlaying) lobbyBgm.pause();

        player.position.set(0, 0, 6.5);
    } else {
        if (lobbyBgm.isPlaying) lobbyBgm.pause();

        const portal = activeArenaReturnPortal();
        if (portal) {
            const ax = portal.x,
                az = portal.z - (portal.radius + 2);
            player.position.set(ax, arenaSurfaceFloorAt(ax, az), az);
        }
    }
}
