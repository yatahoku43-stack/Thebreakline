const LOBBY_XR_Z_MIN = -40,
    LOBBY_XR_Z_MAX = -28;
const LOBBY_XR_Z_MID = (LOBBY_XR_Z_MIN + LOBBY_XR_Z_MAX) / 2;
const LOBBY_CORRIDOR_X = 11.6;

const ARMOURY = {
    xNear: -LOBBY_CORRIDOR_X,
    xFar: -31,
    zMin: -43,
    zMax: -25,
    height: 9,
};

const LOBBY_CEILING_Y = 9.6;
const LOBBY_CEILING_PANEL_Y = 9.42;

function lobbyFitFont(ctx, text, maxW, startPx, family) {
    let px = startPx;
    for (;;) {
        ctx.font = 'bold ' + px + 'px ' + family;
        if (px <= 12 || ctx.measureText(text).width <= maxW) break;
        px -= 2;
    }
    return px;
}

function lobbyCreateCeilingSignTexture(mainText, subText, accent) {
    return lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = '#05070b';
            ctx.fillRect(0, 0, w, h);

            ctx.fillStyle = accent;
            ctx.fillRect(0, 12, w, 7);
            ctx.fillRect(0, h - 19, w, 7);
            const pad = 56;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            ctx.fillStyle = '#ffffff';
            lobbyFitFont(ctx, mainText, w - pad * 2, 118, 'Arial, sans-serif');
            ctx.fillText(mainText, w / 2, h / 2 - 26);

            ctx.fillStyle = accent;
            lobbyFitFont(ctx, subText, w - pad * 2, 50, 'sans-serif');
            ctx.fillText(subText, w / 2, h / 2 + 70);
        },
        640,
        284
    );
}

function lobbyCreateHangingSign(x, z, mainText, subText, accent, faceYaw) {
    const tex = lobbyCreateCeilingSignTexture(mainText, subText, accent);
    const signW = 5.4,
        signH = 2.4,
        signT = 0.18;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0d0f14, roughness: 0.65, metalness: 0.4 });
    const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.55,
    });

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(signW, signH, signT), [
        frameMat,
        frameMat,
        frameMat,
        frameMat,
        faceMat,
        faceMat,
    ]);
    const signY = LOBBY_CEILING_Y - 2.3;
    mesh.position.set(x, signY, z);
    mesh.rotation.y = faceYaw || 0;
    lobbyGroup.add(mesh);

    const rodMat = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.5, metalness: 0.8 });
    const rodLen = LOBBY_CEILING_Y - (signY + signH / 2);
    for (const side of [-1, 1]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, rodLen, 8), rodMat);
        const ox = Math.cos(faceYaw || 0) * side * (signW * 0.38);
        const oz = -Math.sin(faceYaw || 0) * side * (signW * 0.38);
        rod.position.set(x + ox, signY + signH / 2 + rodLen / 2, z + oz);
        lobbyGroup.add(rod);
    }
}

function lobbyBuildCeiling(frontZ, backZ, outerX) {
    const spanZ = frontZ - backZ;
    const centerZ = (frontZ + backZ) / 2;
    const width = outerX * 2;

    const slabOverhang = 1.4;

    const slabMat = new THREE.MeshStandardMaterial({ color: 0x06070a, roughness: 0.92, metalness: 0.1 });
    const slab = new THREE.Mesh(
        new THREE.BoxGeometry(width + slabOverhang * 2, 0.5, spanZ + slabOverhang * 2),
        slabMat
    );
    slab.position.set(0, LOBBY_CEILING_Y + 0.25, centerZ);
    slab.receiveShadow = true;
    lobbyGroup.add(slab);

    const beamMat = new THREE.MeshStandardMaterial({ color: 0x191d25, roughness: 0.6, metalness: 0.55 });
    for (let z = frontZ - 2; z > backZ; z -= 5.5) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(width, 0.45, 0.55), beamMat);
        beam.position.set(0, LOBBY_CEILING_Y - 0.22, z);
        lobbyGroup.add(beam);
    }

    for (const bx of [-6.2, 6.2]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, spanZ), beamMat);
        beam.position.set(bx, LOBBY_CEILING_Y - 0.2, centerZ);
        lobbyGroup.add(beam);
    }

    const panelMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff });
    const panelHousingMat = new THREE.MeshStandardMaterial({ color: 0x11141a, roughness: 0.5, metalness: 0.6 });
    for (let z = frontZ - 4.5; z > backZ + 2; z -= 5.5) {
        for (const px of [-3.1, 3.1]) {
            const housing = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 3.4), panelHousingMat);
            housing.position.set(px, LOBBY_CEILING_Y - 0.11, z);
            lobbyGroup.add(housing);
            const panel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 3.1), panelMat);
            panel.position.set(px, LOBBY_CEILING_PANEL_Y - 0.14, z);
            lobbyGroup.add(panel);
        }
    }

    lobbyCreateHangingSign(0, 14, 'BREAKLINE', 'lobby', '#00d9ff', 0);
    lobbyCreateHangingSign(0, -9, 'PODS', 'SELECT A STATION', '#ff8800', 0);
}

function lobbyCreateDoorFrame(x, faceSign, accentHex) {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1b1f28, roughness: 0.55, metalness: 0.6 });
    const neonMat = new THREE.MeshBasicMaterial({ color: accentHex });
    const gapSpan = LOBBY_XR_Z_MAX - LOBBY_XR_Z_MIN;
    const h = 9;

    for (const z of [LOBBY_XR_Z_MIN, LOBBY_XR_Z_MAX]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(1.4, h, 0.9), frameMat);
        post.position.set(x + faceSign * 0.4, h / 2, z);
        post.castShadow = true;
        lobbyGroup.add(post);

        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.12, h * 0.8, 0.16), neonMat);
        strip.position.set(x + faceSign * 1.06, h / 2, z + (z === LOBBY_XR_Z_MIN ? 0.5 : -0.5));
        lobbyGroup.add(strip);
    }

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, gapSpan + 1.4), frameMat);
    lintel.position.set(x + faceSign * 0.4, h - 0.55, LOBBY_XR_Z_MID);
    lintel.castShadow = true;
    lobbyGroup.add(lintel);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, gapSpan), frameMat);
    sill.position.set(x + faceSign * 0.4, 0.06, LOBBY_XR_Z_MID);
    lobbyGroup.add(sill);
}

const MARKET = {
    xNear: LOBBY_CORRIDOR_X,
    xFar: 31,
    zMin: -43,
    zMax: -25,
    height: 9,
};
const MARKET_NEON = '#ffd21a';
const MARKET_NEON_HEX = 0xffd21a;

function lobbyCreateMarketNeonTexture() {
    return lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.clearRect(0, 0, w, h);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';
            lobbyFitFont(ctx, 'Market', w - 120, 170, 'Arial, sans-serif');
            const cx = w / 2,
                cy = h / 2 + 6;
            ctx.shadowColor = MARKET_NEON;
            ctx.shadowBlur = 28;
            ctx.strokeStyle = 'rgba(255,210,26,0.55)';
            ctx.lineWidth = 20;
            ctx.strokeText('Market', cx, cy);
            ctx.shadowBlur = 14;
            ctx.strokeStyle = MARKET_NEON;
            ctx.lineWidth = 9;
            ctx.strokeText('Market', cx, cy);
            ctx.shadowBlur = 0;
            ctx.strokeStyle = '#fff6c2';
            ctx.lineWidth = 3.5;
            ctx.strokeText('Market', cx, cy);
        },
        1024,
        256
    );
}

function fillAdditiveCanvasBlack(ctx, w, h) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
}

function createCloudAlphaTexture(rnd, count, y0, yr, r0, rr) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 128;
    const g = cv.getContext('2d');
    fillAdditiveCanvasBlack(g, 256, 128);
    for (let k = 0; k < count; k++) {
        const x = 40 + rnd() * 176,
            y = y0 + rnd() * yr,
            r = r0 + rnd() * rr;
        const grd = g.createRadialGradient(x, y, 0, x, y, r);
        grd.addColorStop(0, 'rgba(255,255,255,0.95)');
        grd.addColorStop(0.6, 'rgba(255,255,255,0.7)');
        grd.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grd;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
    }
    return new THREE.CanvasTexture(cv);
}

function createCloudMaterial(alphaTex, opacity) {
    return new THREE.SpriteMaterial({
        color: 0xf7f9ff,
        alphaMap: alphaTex,
        transparent: true,
        depthWrite: false,
        fog: false,
        opacity,
    });
}

function lobbyCreateNeonHaloTexture(rgb) {
    return lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            fillAdditiveCanvasBlack(ctx, w, h);
            ctx.save();
            ctx.translate(w / 2, h / 2);
            ctx.scale(1, h / w);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w / 2);
            g.addColorStop(0, 'rgba(' + rgb + ',0.55)');
            g.addColorStop(0.45, 'rgba(' + rgb + ',0.2)');
            g.addColorStop(1, 'rgba(' + rgb + ',0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        },
        512,
        256
    );
}

function lobbyCreateGlowPlane(tex, w, h, opacity) {
    const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

const _lobbyHaloTexCache = {};
function lobbyAddFakeLight(kind, rgb, x, y, z, w, h, opacity) {
    const tex = _lobbyHaloTexCache[rgb] || (_lobbyHaloTexCache[rgb] = lobbyCreateNeonHaloTexture(rgb));
    const plane = lobbyCreateGlowPlane(tex, w, h, opacity);
    if (kind === 'floor' || kind === 'ceiling') plane.rotation.x = -Math.PI / 2;
    else if (kind === 'wallX') plane.rotation.y = Math.PI / 2;
    plane.position.set(x, y, z);
    plane.raycast = () => {};
    lobbyGroup.add(plane);
    return plane;
}

function lobbyCreateMarketSign() {
    const signX = MARKET.xNear - 0.55;
    const signY = 8.2,
        signW = 7.0,
        signH = 1.6;

    const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, signH, signW),
        new THREE.MeshStandardMaterial({ color: 0x0a0c11, roughness: 0.7, metalness: 0.3 })
    );
    board.position.set(signX + 0.1, signY, LOBBY_XR_Z_MID);
    lobbyGroup.add(board);

    const edgeMat = new THREE.MeshBasicMaterial({ color: MARKET_NEON_HEX });
    for (const dy of [-signH / 2 + 0.06, signH / 2 - 0.06]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, signW - 0.3), edgeMat);
        edge.position.set(signX - 0.01, signY + dy, LOBBY_XR_Z_MID);
        lobbyGroup.add(edge);
    }

    const faceYaw = -Math.PI / 2;

    const halo = lobbyCreateGlowPlane(lobbyCreateNeonHaloTexture('255,200,40'), signW * 1.45, signH * 2.4, 0.85);
    halo.position.set(signX - 0.03, signY, LOBBY_XR_Z_MID);
    halo.rotation.y = faceYaw;
    lobbyGroup.add(halo);

    const text = new THREE.Mesh(
        new THREE.PlaneGeometry(signW - 0.2, (signW - 0.2) / 4),
        new THREE.MeshBasicMaterial({ map: lobbyCreateMarketNeonTexture(), transparent: true, depthWrite: false })
    );
    text.position.set(signX - 0.06, signY, LOBBY_XR_Z_MID);
    text.rotation.y = faceYaw;
    lobbyGroup.add(text);

    const floorGlow = lobbyCreateGlowPlane(lobbyCreateNeonHaloTexture('255,200,40'), 6.0, 13.0, 0.35);
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.rotation.z = Math.PI / 2;
    floorGlow.position.set(MARKET.xNear - 2.6, 0.035, LOBBY_XR_Z_MID);
    lobbyGroup.add(floorGlow);
}

function lobbyCreateOpenShutter() {
    const x = MARKET.xNear + 0.4;
    const gapSpan = LOBBY_XR_Z_MAX - LOBBY_XR_Z_MIN;
    const slatMat = new THREE.MeshStandardMaterial({ color: 0x8b9099, roughness: 0.45, metalness: 0.85 });
    const slatDarkMat = new THREE.MeshStandardMaterial({ color: 0x5f666f, roughness: 0.5, metalness: 0.8 });

    const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.8, gapSpan),
        new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.55, metalness: 0.7 })
    );
    box.position.set(x, 7.5, LOBBY_XR_Z_MID);
    box.castShadow = true;
    lobbyGroup.add(box);

    const slatH = 0.36;
    for (let i = 0; i < 2; i++) {
        const slat = new THREE.Mesh(
            new THREE.BoxGeometry(0.22, slatH * 0.92, gapSpan - 0.1),
            i % 2 ? slatDarkMat : slatMat
        );
        slat.position.set(x, 7.1 - slatH / 2 - i * slatH, LOBBY_XR_Z_MID);
        lobbyGroup.add(slat);
    }
    const bottomBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.16, gapSpan),
        new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.9 })
    );
    bottomBar.position.set(x, 7.1 - slatH * 2 - 0.08, LOBBY_XR_Z_MID);
    lobbyGroup.add(bottomBar);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x3a404b, roughness: 0.45, metalness: 0.85 });
    for (const z of [LOBBY_XR_Z_MIN + 0.5, LOBBY_XR_Z_MAX - 0.5]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 7.1, 0.14), railMat);
        rail.position.set(x, 3.55, z);
        lobbyGroup.add(rail);
    }
}

function lobbyBuildMarketRoom() {
    const { xNear, xFar, zMin, zMax, height } = MARKET;
    const roomW = xFar - xNear;
    const roomD = zMax - zMin;
    const midX = (xNear + xFar) / 2;
    const midZ = (zMin + zMax) / 2;
    const t = 0.6;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x151921, roughness: 0.72, metalness: 0.35 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x0e1117, roughness: 0.55, metalness: 0.3 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x06070a, roughness: 0.92, metalness: 0.1 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.2, roomD), floorMat);
    floor.position.set(midX, -0.1, midZ);
    floor.receiveShadow = true;
    lobbyGroup.add(floor);

    const ceil = new THREE.Mesh(new THREE.BoxGeometry(roomW + 1.2, 0.5, roomD + 1.2), ceilMat);
    ceil.position.set(midX, LOBBY_CEILING_Y + 0.25, midZ);
    lobbyGroup.add(ceil);

    function addWall(cx, cz, w, d) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), wallMat);
        m.position.set(cx, height / 2, cz);
        m.castShadow = true;
        m.receiveShadow = true;
        lobbyGroup.add(m);
        lobbyColliders.push({
            minX: cx - w / 2,
            maxX: cx + w / 2,
            minY: 0,
            maxY: height,
            minZ: cz - d / 2,
            maxZ: cz + d / 2,
        });
    }
    addWall(xFar + t / 2, midZ, t, roomD + t * 2);
    addWall(midX, zMin - t / 2, roomW + t, t);
    addWall(midX, zMax + t / 2, roomW + t, t);
    const nearFillFront = LOBBY_XR_Z_MIN - zMin;
    const nearFillBack = zMax - LOBBY_XR_Z_MAX;
    if (nearFillFront > 0.01) addWall(xNear - t / 2, (zMin + LOBBY_XR_Z_MIN) / 2, t, nearFillFront);
    if (nearFillBack > 0.01) addWall(xNear - t / 2, (LOBBY_XR_Z_MAX + zMax) / 2, t, nearFillBack);

    const beamMat = new THREE.MeshStandardMaterial({ color: 0x191d25, roughness: 0.6, metalness: 0.55 });
    for (let z = zMin + 3; z < zMax; z += 4.5) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.4, 0.5), beamMat);
        beam.position.set(midX, LOBBY_CEILING_Y - 0.2, z);
        lobbyGroup.add(beam);
    }
    const panelMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff });
    for (let z = zMin + 3.2; z < zMax - 1; z += 4.5) {
        for (const px of [midX - 5, midX + 5]) {
            const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 1.1), panelMat);
            panel.position.set(px, LOBBY_CEILING_Y - 0.26, z);
            lobbyGroup.add(panel);
        }
    }

    lobbyCreateDoorFrame(xNear, 1, MARKET_NEON_HEX);
    lobbyCreateOpenShutter();
    lobbyCreateMarketSign();
}

function lobbyCreateArmouryNeonTexture() {
    return lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = '#04060a';
            ctx.fillRect(0, 0, w, h);
            const neon = '#ff2f8e';
            const glow = 'rgba(255,47,142,0.55)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            ctx.font = 'bold 150px Arial, sans-serif';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = glow;
            ctx.lineWidth = 26;
            ctx.strokeText('armoury', w / 2, h / 2);
            ctx.strokeStyle = neon;
            ctx.lineWidth = 9;
            ctx.strokeText('armoury', w / 2, h / 2);
            ctx.fillStyle = '#ffd9ec';
            ctx.fillText('armoury', w / 2, h / 2);
        },
        1024,
        320
    );
}

function lobbyCreateExcavatorNeonTexture() {
    return lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = '#04060a';
            ctx.fillRect(0, 0, w, h);
            const draw = (color, width) => {
                ctx.strokeStyle = color;
                ctx.lineWidth = width;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';

                ctx.beginPath();
                ctx.moveTo(60, 300);
                ctx.lineTo(250, 300);
                ctx.arc(250, 278, 22, Math.PI / 2, -Math.PI / 2, true);
                ctx.lineTo(60, 256);
                ctx.arc(60, 278, 22, -Math.PI / 2, Math.PI / 2, true);
                ctx.closePath();
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(95, 250);
                ctx.lineTo(95, 175);
                ctx.lineTo(175, 175);
                ctx.lineTo(175, 250);
                ctx.closePath();
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(175, 205);
                ctx.lineTo(268, 120);
                ctx.lineTo(330, 196);
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(330, 196);
                ctx.lineTo(318, 246);
                ctx.lineTo(372, 258);
                ctx.lineTo(378, 206);
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(322, 252);
                ctx.lineTo(318, 268);
                ctx.moveTo(346, 256);
                ctx.lineTo(342, 272);
                ctx.moveTo(368, 260);
                ctx.lineTo(364, 276);
                ctx.stroke();
            };
            draw('rgba(0,229,255,0.5)', 22);
            draw('#00e5ff', 8);
            draw('#d8fbff', 3);
        },
        440,
        340
    );
}

function lobbyCreateNeonPanel(tex, w, h, x, y, z, rotY, intensity) {
    const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: intensity || 1.0,
    });
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x0a0c11, roughness: 0.7, metalness: 0.3 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, w), [
        faceMat,
        faceMat,
        sideMat,
        sideMat,
        sideMat,
        sideMat,
    ]);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY || 0;
    lobbyGroup.add(mesh);
    return mesh;
}

function lobbyBuildArmouryRoom() {
    const { xNear, xFar, zMin, zMax, height } = ARMOURY;
    const roomW = xNear - xFar;
    const roomD = zMax - zMin;
    const midX = (xNear + xFar) / 2;
    const midZ = (zMin + zMax) / 2;
    const t = 0.6;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x151921, roughness: 0.72, metalness: 0.35 });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x0e1117, roughness: 0.55, metalness: 0.3 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x06070a, roughness: 0.92, metalness: 0.1 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.2, roomD), floorMat);
    floor.position.set(midX, -0.1, midZ);
    floor.receiveShadow = true;
    lobbyGroup.add(floor);

    const ceil = new THREE.Mesh(new THREE.BoxGeometry(roomW + 1.2, 0.5, roomD + 1.2), ceilMat);
    ceil.position.set(midX, LOBBY_CEILING_Y + 0.25, midZ);
    lobbyGroup.add(ceil);

    function addWall(cx, cz, w, d) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), wallMat);
        m.position.set(cx, height / 2, cz);
        m.castShadow = true;
        m.receiveShadow = true;
        lobbyGroup.add(m);
        lobbyColliders.push({
            minX: cx - w / 2,
            maxX: cx + w / 2,
            minY: 0,
            maxY: height,
            minZ: cz - d / 2,
            maxZ: cz + d / 2,
        });
    }

    addWall(xFar - t / 2, midZ, t, roomD + t * 2);
    addWall(midX, zMin - t / 2, roomW + t, t);
    addWall(midX, zMax + t / 2, roomW + t, t);

    const nearFillFront = LOBBY_XR_Z_MIN - zMin;
    const nearFillBack = zMax - LOBBY_XR_Z_MAX;
    if (nearFillFront > 0.01) addWall(xNear + t / 2, (zMin + LOBBY_XR_Z_MIN) / 2, t, nearFillFront);
    if (nearFillBack > 0.01) addWall(xNear + t / 2, (LOBBY_XR_Z_MAX + zMax) / 2, t, nearFillBack);

    const beamMat = new THREE.MeshStandardMaterial({ color: 0x191d25, roughness: 0.6, metalness: 0.55 });
    for (let z = zMin + 3; z < zMax; z += 4.5) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(roomW, 0.4, 0.5), beamMat);
        beam.position.set(midX, LOBBY_CEILING_Y - 0.2, z);
        lobbyGroup.add(beam);
    }
    const panelMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff });
    for (let z = zMin + 3.2; z < zMax - 1; z += 4.5) {
        for (const px of [midX - 5, midX + 5]) {
            const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 1.1), panelMat);
            panel.position.set(px, LOBBY_CEILING_Y - 0.26, z);
            lobbyGroup.add(panel);
        }
    }

    for (let z = zMin + 3.2; z < zMax - 1; z += 4.5) {
        for (const px of [midX - 5, midX + 5]) {
            lobbyAddFakeLight('ceiling', '210,235,255', px, LOBBY_CEILING_Y - 0.32, z, 5.0, 2.8, 0.55);
        }
    }
    lobbyAddFakeLight('floor', '200,225,255', midX, 0.035, midZ, roomW * 0.92, roomD * 0.92, 0.32);

    lobbyCreateDoorFrame(xNear, -1, 0xff2f8e);
    const signX = xNear + 0.55;
    lobbyCreateNeonPanel(lobbyCreateArmouryNeonTexture(), 6.4, 2.0, signX, 6.6, LOBBY_XR_Z_MID, 0, 1.25);
    lobbyCreateNeonPanel(lobbyCreateExcavatorNeonTexture(), 2.6, 2.0, signX, 4.3, LOBBY_XR_Z_MID + 3.6, 0, 1.15);
    lobbyCreateNeonPanel(lobbyCreateExcavatorNeonTexture(), 2.6, 2.0, signX, 4.3, LOBBY_XR_Z_MID - 3.6, 0, 1.15);

    lobbyAddFakeLight('wallX', '255,47,142', signX - 0.1, 6.6, LOBBY_XR_Z_MID, 6.4 * 1.5, 2.0 * 2.4, 0.8);
    for (const dz of [3.6, -3.6]) {
        lobbyAddFakeLight('wallX', '255,47,142', signX - 0.1, 4.3, LOBBY_XR_Z_MID + dz, 2.6 * 1.6, 2.0 * 2.2, 0.7);
    }

    lobbyAddFakeLight('floor', '255,47,142', xNear + 2.6, 0.035, LOBBY_XR_Z_MID, 13.0, 6.0, 0.35);

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xff2f8e });
    for (const lz of [LOBBY_XR_Z_MID - 3.0, LOBBY_XR_Z_MID + 3.0]) {
        const line = new THREE.Mesh(new THREE.BoxGeometry(roomW - 1.5, 0.06, 0.16), lineMat);
        line.position.set(midX - 0.5, 0.03, lz);
        lobbyGroup.add(line);
    }

    const backLine = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.06, roomD - 2.0),
        new THREE.MeshBasicMaterial({ color: 0x35c8ff })
    );
    backLine.position.set(xFar + 1.5, 0.03, midZ);
    lobbyGroup.add(backLine);
}

const ARMOURY_RACK_Y = 2.45;

function lobbyCreateRackPlateTexture(name) {
    return lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = '#0a0d13';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#3d4756';
            ctx.lineWidth = 6;
            ctx.strokeRect(8, 8, w - 16, h - 16);
            ctx.fillStyle = '#cfe6ff';
            ctx.font = 'bold 64px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(name, w / 2, h / 2);
        },
        512,
        128
    );
}

function lobbyCreateDisplayWeapon(weaponKey, targetLength) {
    const reg = WEAPON_REGISTRY[weaponKey];

    const build = reg && (reg.buildDisplayModel || reg.buildModel);
    if (typeof build !== 'function') return null;
    const model = build();
    const holder = new THREE.Group();
    holder.add(model);

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    if (longest > 0.0001) {
        const k = targetLength / longest;
        model.scale.multiplyScalar(k);
    }

    const box2 = new THREE.Box3().setFromObject(model);
    const c = box2.getCenter(new THREE.Vector3());
    model.position.sub(c);

    return holder;
}

function lobbyCreateWeaponRack(x, z, faceYaw, weaponKey, label, opts) {
    const o = opts || {};
    const boardMat = new THREE.MeshStandardMaterial({ color: 0x11151c, roughness: 0.7, metalness: 0.45 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x39404c, roughness: 0.4, metalness: 0.9 });
    const rack = new THREE.Group();
    rack.position.set(x, 0, z);
    rack.rotation.y = faceYaw;
    lobbyGroup.add(rack);

    const board = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.0, 0.18), boardMat);
    board.position.set(0, ARMOURY_RACK_Y, 0.09);
    board.receiveShadow = true;
    rack.add(board);

    const edgeMat = new THREE.MeshBasicMaterial({ color: 0x35c8ff });
    for (const ex of [-1.26, 1.26]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.8, 0.06), edgeMat);
        edge.position.set(ex, ARMOURY_RACK_Y, 0.2);
        rack.add(edge);
    }

    if (o.stand) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.8), metalMat);
        shelf.position.set(0, ARMOURY_RACK_Y - 0.55, 0.52);
        shelf.castShadow = true;
        rack.add(shelf);
        for (const bx of [-0.9, 0.9]) {
            const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), metalMat);
            bracket.position.set(bx, ARMOURY_RACK_Y - 0.82, 0.3);
            rack.add(bracket);
        }
    } else {
        for (const hx of [-0.85, 0.85]) {
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.52), metalMat);
            arm.position.set(hx, ARMOURY_RACK_Y - 0.3, 0.32);
            rack.add(arm);
            const lip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.1), metalMat);
            lip.position.set(hx, ARMOURY_RACK_Y - 0.18, 0.55);
            rack.add(lip);
        }
    }

    const disp = lobbyCreateDisplayWeapon(weaponKey, o.length || 2.1);
    if (disp) {
        disp.rotation.y = o.stand ? o.yaw || 0 : o.alongX ? 0 : Math.PI / 2;
        if (o.tilt) disp.rotation.x = o.tilt;
        if (o.roll) disp.rotation.z = o.roll;
        disp.position.set(0, ARMOURY_RACK_Y - (o.stand ? 0.28 : 0.12), o.stand ? 0.52 : 0.42);
        rack.add(disp);
    }

    const plateTex = lobbyCreateRackPlateTexture(label);
    const plateMat = new THREE.MeshStandardMaterial({
        map: plateTex,
        emissive: 0xffffff,
        emissiveMap: plateTex,
        emissiveIntensity: 0.5,
    });
    const plateSide = new THREE.MeshStandardMaterial({ color: 0x0a0d13, roughness: 0.8 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 0.08), [
        plateSide,
        plateSide,
        plateSide,
        plateSide,
        plateMat,
        plateMat,
    ]);
    plate.position.set(0, ARMOURY_RACK_Y - 1.35, 0.24);
    rack.add(plate);

    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff2d0 });
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.22), lampMat);
    lamp.position.set(0, ARMOURY_RACK_Y + 1.35, 0.45);
    rack.add(lamp);
}

function lobbyBuildArmouryRacks() {
    const { xNear, xFar, zMin, zMax } = ARMOURY;
    const midX = (xNear + xFar) / 2;
    const inset = 0.45;

    const backZs = [];
    for (let i = 0; i < 7; i++) backZs.push(zMin + 1.6 + (zMax - zMin - 3.2) * (i / 6));
    const backGuns = [
        ['ar', 'アサルトライフル', 2.3],
        ['wildcat', 'ワイルドキャット', 2.0],
        ['sniper', 'スナイパーライフル', 2.5],
        ['shotgun', 'ショットガン', 2.2],
        ['glock', 'ハンドガン', 1.5],
        ['revolver', 'リボルバー', 1.9],
        ['flaregun', 'フレアガン', 0.2],
    ];
    backGuns.forEach(([key, label, len], i) => {
        lobbyCreateWeaponRack(xFar + inset, backZs[i], Math.PI / 2, key, label, { length: len });
    });

    const meleeXs = [midX - 7.9, midX - 3.95, midX, midX + 3.95, midX + 7.9];
    const melee = [
        ['knife', 'ナイフ', 1.5],
        ['katana', 'カタナ', 2.4],
        ['sickle', '鎌', 2.1],
        ['shield', '暴動シールド', 1.9],
        ['fist', '拳', 1.4],
    ];
    melee.forEach(([key, label, len], i) => {
        const tilt = key === 'katana' ? 0.42 : key === 'sickle' ? 0.18 : 0;

        if (key === 'fist') {
            lobbyCreateWeaponRack(meleeXs[i], zMin + inset, 0, key, label, { length: len, stand: true });
            return;
        }

        if (key === 'sickle') {
            lobbyCreateWeaponRack(meleeXs[i], zMin + inset, 0, key, label, {
                length: len,
                alongX: true,
                tilt: -Math.PI / 2,
            });
            return;
        }
        lobbyCreateWeaponRack(meleeXs[i], zMin + inset, 0, key, label, { length: len, roll: tilt });
    });

    const utilXs = [midX - 7.9, midX - 4.74, midX - 1.58, midX + 1.58, midX + 4.74, midX + 7.9];
    const util = [
        ['grenade', 'グレネード', 0.9],
        ['molotov', 'モロトフ', 0.9],
        ['smoke', 'スモークグレネード', 0.9],
        ['flash', 'フラッシュグレネード', 0.9],
        ['warhorn', '戦争の笛', 1.4],
        ['grappler', 'グラップラー', 1.0],
    ];
    util.forEach(([key, label, len], i) => {
        lobbyCreateWeaponRack(utilXs[i], zMax - inset, Math.PI, key, label, { length: len, stand: true });
    });
}
