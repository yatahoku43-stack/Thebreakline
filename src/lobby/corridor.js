function lobbyBuildCorridorStructure(length, centerZ) {
    const pillarGeo = new THREE.BoxGeometry(1.2, 9, 1.5);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x20242e, roughness: 0.6, metalness: 0.5 });
    const lightStripMat = new THREE.MeshBasicMaterial({ color: 0xe0f7ff });

    for (let z = 18; z > LOBBY_TO_ARENA_PORTAL.z + 3; z -= 11) {
        if (z > LOBBY_XR_Z_MIN - 1.5 && z < LOBBY_XR_Z_MAX + 1.5) continue;
        const leftPillar = new THREE.Mesh(pillarGeo, wallMat);
        leftPillar.position.set(-11.5, 4.5, z);
        leftPillar.castShadow = true;
        lobbyGroup.add(leftPillar);

        const lightStripL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4, 0.3), lightStripMat);
        lightStripL.position.set(-10.85, 4.5, z);
        lobbyGroup.add(lightStripL);

        const rightPillar = new THREE.Mesh(pillarGeo, wallMat);
        rightPillar.position.set(11.5, 4.5, z);
        rightPillar.castShadow = true;
        lobbyGroup.add(rightPillar);

        const lightStripR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4, 0.3), lightStripMat);
        lightStripR.position.set(10.85, 4.5, z);
        lobbyGroup.add(lightStripR);

        const archGeo = new THREE.BoxGeometry(24, 1.2, 1.2);
        const arch = new THREE.Mesh(archGeo, wallMat);
        arch.position.set(0, 9, z);
        lobbyGroup.add(arch);
    }

    const sideFloorGeo = new THREE.PlaneGeometry(8, length);
    const sideFloorMat = new THREE.MeshStandardMaterial({ color: 0x14171f, roughness: 0.8 });
    const leftFloor = new THREE.Mesh(sideFloorGeo, sideFloorMat);
    leftFloor.rotation.x = -Math.PI / 2;
    leftFloor.position.set(-7.25, -0.02, centerZ);
    leftFloor.receiveShadow = true;
    lobbyGroup.add(leftFloor);

    const rightFloor = new THREE.Mesh(sideFloorGeo, sideFloorMat);
    rightFloor.rotation.x = -Math.PI / 2;
    rightFloor.position.set(7.25, -0.02, centerZ);
    rightFloor.receiveShadow = true;
    lobbyGroup.add(rightFloor);

    const wallHeight = 9;
    const wallThickness = 0.6;
    const wallOuterX = 11.6;
    const frontZ = 20;
    const backZ = LOBBY_TO_ARENA_PORTAL.z - 3;
    const lobbyWallMat = new THREE.MeshStandardMaterial({ color: 0x181b22, roughness: 0.7, metalness: 0.4 });

    function addLobbyWall(x, z, w, d) {
        const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, d), lobbyWallMat);
        wallMesh.position.set(x, wallHeight / 2, z);
        wallMesh.castShadow = true;
        wallMesh.receiveShadow = true;
        lobbyGroup.add(wallMesh);
        lobbyColliders.push({
            minX: x - w / 2,
            maxX: x + w / 2,
            minY: 0,
            maxY: wallHeight,
            minZ: z - d / 2,
            maxZ: z + d / 2,
        });
    }

    function addSideWallWithCrossing(x) {
        const frontSpan = frontZ - LOBBY_XR_Z_MAX;
        if (frontSpan > 0 && x < 0) {
            const gz0 = BREAK.doorZ - BREAK.doorW / 2,
                gz1 = BREAK.doorZ + BREAK.doorW / 2;
            addLobbyWall(x, (frontZ + gz1) / 2, wallThickness, frontZ - gz1);
            addLobbyWall(x, (gz0 + LOBBY_XR_Z_MAX) / 2, wallThickness, gz0 - LOBBY_XR_Z_MAX);
            const lintelH = wallHeight - BREAK.doorH;
            const lintel = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, lintelH, BREAK.doorW), lobbyWallMat);
            lintel.position.set(x, BREAK.doorH + lintelH / 2, BREAK.doorZ);
            lintel.castShadow = true;
            lintel.receiveShadow = true;
            lobbyGroup.add(lintel);
            lobbyColliders.push({
                minX: x - wallThickness / 2,
                maxX: x + wallThickness / 2,
                minY: BREAK.doorH,
                maxY: wallHeight,
                minZ: gz0,
                maxZ: gz1,
            });
        } else if (frontSpan > 0) addLobbyWall(x, (frontZ + LOBBY_XR_Z_MAX) / 2, wallThickness, frontSpan);
        const backSpan = LOBBY_XR_Z_MIN - backZ;
        if (backSpan > 0) addLobbyWall(x, (LOBBY_XR_Z_MIN + backZ) / 2, wallThickness, backSpan);
    }
    addSideWallWithCrossing(-wallOuterX);
    addSideWallWithCrossing(wallOuterX);

    addLobbyWall(0, frontZ, wallOuterX * 2, wallThickness);

    const portalGapHalf = LOBBY_TO_ARENA_PORTAL.radius + 0.5;
    const backLeftW = wallOuterX - portalGapHalf;
    const backRightW = wallOuterX - portalGapHalf;
    if (backLeftW > 0) {
        addLobbyWall(-(portalGapHalf + backLeftW / 2), backZ, backLeftW, wallThickness);
    }
    if (backRightW > 0) {
        addLobbyWall(portalGapHalf + backRightW / 2, backZ, backRightW, wallThickness);
    }

    lobbyBuildCeiling(frontZ, backZ, wallOuterX);

    lobbyBuildArmouryRoom();
    lobbyBuildMarketRoom();
    lobbyBuildDuelTv();
    lobbyBuildBreakRoom();
}
