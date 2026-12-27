function lobbyCreateTextureFromCanvas(drawFn, width = 512, height = 512) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, width, height);
    return leanCanvasTexture(canvas, drawFn);
}

function lobbyCreateArrowTexture() {
    return lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = '#08090c';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 36;
            ctx.lineCap = 'square';
            ctx.lineJoin = 'miter';
            const drawChevron = (centerY) => {
                ctx.beginPath();
                ctx.moveTo(w * 0.2, centerY + 60);
                ctx.lineTo(w * 0.5, centerY - 40);
                ctx.lineTo(w * 0.8, centerY + 60);
                ctx.stroke();
            };
            drawChevron(h * 0.35);
            drawChevron(h * 0.8);
        },
        512,
        1024
    );
}

const LOBBY_SCREEN_PALETTES = {
    orange: {
        bg: '#130803',
        grid: 'rgba(255, 140, 50, 0.15)',
        border: '#ff8a2a',
        header: 'rgba(255, 130, 40, 0.3)',
        accent: '#ffb87a',
        frame: 'rgba(255, 150, 60, 0.5)',
        corner: '#ff9a3c',
        dim: 'rgba(20, 8, 2, 0.6)',
        big: '#ffa552',
        small: '#ffe4cc',
    },
    blue: {
        bg: '#020712',
        grid: 'rgba(0, 150, 255, 0.15)',
        header: 'rgba(0, 180, 255, 0.3)',
        accent: '#00e1ff',
        frame: 'rgba(0, 220, 255, 0.5)',
        corner: '#00ffff',
        dim: 'rgba(0, 10, 20, 0.6)',
        big: '#3fe6ff',
        small: '#cdf6ff',
    },
    red: {
        bg: '#12040a',
        grid: 'rgba(255, 60, 70, 0.15)',
        border: '#ff3b4a',
        header: 'rgba(255, 50, 60, 0.3)',
        accent: '#ff7a84',
        frame: 'rgba(255, 70, 80, 0.5)',
        corner: '#ff4d5a',
        dim: 'rgba(20, 0, 6, 0.6)',
        big: '#ff5a66',
        small: '#ffd0d4',
    },
    gray: {
        bg: '#0b0c0f',
        grid: 'rgba(180, 190, 205, 0.13)',
        border: '#a9b1bd',
        header: 'rgba(170, 180, 195, 0.28)',
        accent: '#d6dce5',
        frame: 'rgba(200, 208, 220, 0.5)',
        corner: '#e4e9f0',
        dim: 'rgba(10, 11, 14, 0.6)',
        big: '#dfe4ec',
        small: '#f0f3f7',
    },

    amber: {
        bg: '#140d02',
        grid: 'rgba(255, 190, 40, 0.14)',
        border: '#ffc21a',
        header: 'rgba(255, 180, 30, 0.3)',
        accent: '#ffe08a',
        frame: 'rgba(255, 200, 60, 0.5)',
        corner: '#ffd23a',
        dim: 'rgba(20, 12, 2, 0.6)',
        big: '#ffd54a',
        small: '#fff1c8',
    },

    green: {
        bg: '#03110a',
        grid: 'rgba(40, 220, 120, 0.15)',
        border: '#22e07a',
        header: 'rgba(30, 200, 110, 0.3)',
        accent: '#86f7b8',
        frame: 'rgba(50, 230, 130, 0.5)',
        corner: '#3cff96',
        dim: 'rgba(2, 16, 8, 0.6)',
        big: '#4dff9e',
        small: '#d6ffe7',
    },

    purple: {
        bg: '#0d0616',
        grid: 'rgba(170, 90, 255, 0.15)',
        border: '#b06bff',
        header: 'rgba(160, 80, 255, 0.3)',
        accent: '#cf9dff',
        frame: 'rgba(180, 110, 255, 0.5)',
        corner: '#c48bff',
        dim: 'rgba(12, 4, 22, 0.6)',
        big: '#c07cff',
        small: '#ecdcff',
    },
};
const podScreenCache = new Map();
function podScreenTexture(...a) {
    const key = JSON.stringify(a);
    let t = podScreenCache.get(key);
    if (!t) {
        t = lobbyCreateScreenTexture(...a);
        t.leanFree();
        t.podKey = key;
        t.podUsers = 0;
        podScreenCache.set(key, t);
    }
    t.podUsers++;
    return t;
}
function podScreenRelease(t) {
    if (!t || !t.podKey) return;
    if (--t.podUsers <= 0) {
        podScreenCache.delete(t.podKey);
        t.dispose();
    }
}
function lobbyCreateScreenTexture(capacityText, isRanked, countdownText, variant, slotLabel) {
    const pal =
        variant === '3v2'
            ? LOBBY_SCREEN_PALETTES.orange
            : variant === '2v1'
              ? LOBBY_SCREEN_PALETTES.red
              : variant === '3v3'
                ? LOBBY_SCREEN_PALETTES.purple
                : variant === 'ffa'
                  ? LOBBY_SCREEN_PALETTES.green
                  : variant === 'bot'
                    ? LOBBY_SCREEN_PALETTES.amber
                    : slotLabel && slotLabel.gray
                      ? LOBBY_SCREEN_PALETTES.gray
                      : LOBBY_SCREEN_PALETTES.blue;
    const modeText =
        variant === '3v2'
            ? '3v2'
            : variant === '2v1'
              ? '2v1'
              : variant === '2v2v2'
                ? '2v2v2'
                : variant === '3v3'
                  ? '3v3'
                  : variant === 'ffa'
                    ? 'FREE FOR ALL'
                    : variant === 'bot'
                      ? 'BOT MATCH'
                      : isRanked
                        ? '2v2'
                        : '1v1';
    return lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = pal.bg;
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = pal.grid;
            ctx.lineWidth = 2;
            for (let i = 0; i < w; i += 32) {
                ctx.beginPath();
                ctx.moveTo(i, 0);
                ctx.lineTo(i, h);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, i);
                ctx.lineTo(w, i);
                ctx.stroke();
            }
            ctx.strokeStyle = pal.border || (isRanked ? '#00bfff' : '#0088ff');
            ctx.lineWidth = 16;
            ctx.strokeRect(12, 12, w - 24, h - 24);
            ctx.fillStyle = pal === LOBBY_SCREEN_PALETTES.blue && !isRanked ? 'rgba(0, 100, 220, 0.3)' : pal.header;
            ctx.fillRect(20, 20, w - 40, 70);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 54px Arial, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(capacityText, 40, 75);
            ctx.fillStyle = pal.accent;
            ctx.font = 'bold 24px Arial, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(modeText, w - 40, 65);
            ctx.strokeStyle = pal.frame;
            ctx.lineWidth = 4;
            ctx.strokeRect(80, 140, w - 160, h - 200);
            ctx.beginPath();
            ctx.moveTo(w / 2, 140);
            ctx.lineTo(w / 2, h - 60);
            ctx.moveTo(80, (140 + h - 60) / 2);
            ctx.lineTo(w - 80, (140 + h - 60) / 2);
            ctx.stroke();
            ctx.fillStyle = pal.corner;
            ctx.fillRect(75, 135, 20, 20);
            ctx.fillRect(w - 95, 135, 20, 20);
            ctx.fillRect(75, h - 75, 20, 20);
            ctx.fillRect(w - 95, h - 75, 20, 20);
            if (!countdownText && slotLabel) {
                ctx.fillStyle = pal.dim;
                ctx.fillRect(80, 140, w - 160, h - 200);
                ctx.fillStyle = pal.big;
                ctx.font = 'bold 150px Arial, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(slotLabel.big, w / 2, (140 + h - 60) / 2 - 18);
                ctx.fillStyle = pal.small;
                ctx.font = 'bold 34px Arial, sans-serif';
                ctx.fillText(slotLabel.small, w / 2, (140 + h - 60) / 2 + 92);
                ctx.textBaseline = 'alphabetic';
            }
            if (countdownText) {
                ctx.fillStyle = pal.dim;
                ctx.fillRect(80, 140, w - 160, h - 200);
                ctx.fillStyle = pal.corner;
                ctx.font = 'bold 220px Arial, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(countdownText, w / 2, (140 + h - 60) / 2 + 10);
                ctx.textBaseline = 'alphabetic';
            }
        },
        512,
        512
    );
}

function lobbyCreatePodPadTexture(red, gray, purple, green, amber) {
    return lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = red
                ? '#1c0c10'
                : gray
                  ? '#17181b'
                  : purple
                    ? '#150c20'
                    : green
                      ? '#0a1a10'
                      : amber
                        ? '#1a1204'
                        : '#12151c';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = red
                ? '#e0263a'
                : gray
                  ? '#9aa2ae'
                  : purple
                    ? '#a855f7'
                    : green
                      ? '#22e07a'
                      : amber
                        ? '#ffc21a'
                        : '#e6a100';
            ctx.fillRect(0, 0, w, 30);
            ctx.fillRect(0, h - 30, w, 30);
            ctx.fillStyle = '#111111';
            for (let x = -50; x < w + 50; x += 40) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x + 20, 0);
                ctx.lineTo(x - 10, 30);
                ctx.lineTo(x - 30, 30);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(x, h - 30);
                ctx.lineTo(x + 20, h - 30);
                ctx.lineTo(x - 10, h);
                ctx.lineTo(x - 30, h);
                ctx.fill();
            }
            const cx = w / 2,
                cy = h / 2;
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 18;
            ctx.beginPath();
            ctx.arc(cx, cy, 150, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.arc(cx, cy, 100, 0, Math.PI * 2);
            ctx.stroke();
            ctx.lineWidth = 24;
            ctx.beginPath();
            ctx.arc(cx, cy, 180, Math.PI * 0.65, Math.PI * 1.35);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx, cy, 180, Math.PI * 1.65, Math.PI * 0.35);
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(cx, cy, 40, 0, Math.PI * 2);
            ctx.fill();
        },
        512,
        512
    );
}

function lobbyCreateSignBoardTexture(text) {
    return lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.fillStyle = '#0a0d14';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = text.includes('2v1')
                ? '#b3121f'
                : text.includes('2v2v2')
                  ? '#4b5260'
                  : text.includes('3v3')
                    ? '#6d28d9'
                    : text.includes('Ranked') || text.includes('2v2')
                      ? '#1e40af'
                      : '#2563eb';
            ctx.fillRect(10, 10, w - 20, h - 20);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 8;
            ctx.strokeRect(16, 16, w - 32, h - 32);
            ctx.fillStyle = '#ffffff';
            ctx.font = 'italic bold ' + (text.length > 4 ? 80 : 90) + 'px Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, w / 2, h / 2);
        },
        512,
        256
    );
}

function lobbyCreateOverheadSign(x, y, z, text, tiltAngle) {
    const signTex = lobbyCreateSignBoardTexture(text);
    const geo = new THREE.BoxGeometry(4.2, 1.8, 0.2);
    const mat = [
        new THREE.MeshStandardMaterial({ color: 0x111111 }),
        new THREE.MeshStandardMaterial({ color: 0x111111 }),
        new THREE.MeshStandardMaterial({ color: 0x111111 }),
        new THREE.MeshStandardMaterial({ color: 0x111111 }),
        new THREE.MeshStandardMaterial({
            map: signTex,
            emissive: text.includes('2v1')
                ? 0x331015
                : text.includes('2v2v2')
                  ? 0x1c1f26
                  : text.includes('3v3')
                    ? 0x220c3a
                    : 0x112244,
            emissiveIntensity: 0.8,
        }),
        new THREE.MeshStandardMaterial({ color: 0x111111 }),
    ];
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = tiltAngle;
    mesh.rotation.x = 0.15;
    lobbyGroup.add(mesh);
}

function lobbyCreatePodStation(side, zPos, padTex, capacityText, isRanked, variant, teamSlot, opts) {
    const cx = opts && typeof opts.cx === 'number' ? opts.cx : null;
    const xOffset = cx !== null ? cx : side * 6.2;
    const screenBehind = !!(opts && typeof opts.screenDz === 'number'); // 新ロビー: 画面をポッドの奥(−z側)に立てる
    const screenX = screenBehind ? cx : cx !== null ? cx + side * 3.0 : side * 9.2;
    const screenZ = zPos + (screenBehind ? opts.screenDz : 0);
    const childStart = lobbyGroup.children.length;
    const kioskX = cx !== null ? cx - side * 2.0 : side * 4.2;
    const isBot = variant === 'bot';
    const is2v1 = variant === '2v1';
    const is3v2 = variant === '3v2';
    const is2v2v2 = variant === '2v2v2';
    const is3v3 = variant === '3v3';
    const isFfa = variant === 'ffa';
    const isGray = is2v2v2 && teamSlot === 'C';
    const slotLabel = is3v2
        ? teamSlot === 'A'
            ? { big: '3', small: '3人側' }
            : { big: '2', small: '2人側(体力アップ)' }
        : is2v1
          ? teamSlot === 'A'
              ? { big: '2', small: '2人側' }
              : { big: '1', small: '1人側(ソロ)' }
          : is2v2v2
            ? { big: teamSlot, small: isGray ? 'グレーチーム' : 'チーム' + teamSlot, gray: isGray }
            : is3v3
              ? { big: teamSlot, small: 'チーム' + teamSlot + '(3人)' }
              : isFfa
                ? { big: 'FFA', small: '最大6人・2人から' }
                : isBot
                  ? { big: 'BOT', small: 'ボット戦・オフラインOK' }
                  : null;

    const maxCapacity = isFfa ? FFA_MAX_PLAYERS : parseInt(capacityText.split('/')[1], 10) || 1;

    const padW = (opts && opts.padW) || 4.8,
        padD = (opts && opts.padD) || 4.8,
        flat = !!(opts && opts.flat);
    const baseH = flat ? 0.06 : 0.25;
    const baseGeo = new THREE.BoxGeometry(padW, baseH, padD);
    const baseMat = new THREE.MeshStandardMaterial({
        color: is2v1 ? 0x3a1418 : isGray ? 0x34373e : is3v3 ? 0x2a1d3d : isFfa ? 0x14301f : isBot ? 0x30240c : 0x222630,
        roughness: 0.5,
        metalness: 0.8,
    });
    if (opts && opts.light) {
        baseMat.color.setHex(0x6d7390);
        baseMat.metalness = 0.1;
    } // 格納庫: 明るい灰色の台
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.set(xOffset, baseH / 2 - 0.005, zPos);
    baseMesh.receiveShadow = true;
    baseMesh.castShadow = true;
    lobbyGroup.add(baseMesh);

    const padGeo = new THREE.PlaneGeometry(padW - 0.4, padD - 0.4);
    const padMat = new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.4 });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.set(xOffset, baseH + 0.01, zPos);
    lobbyGroup.add(padMesh);

    const screenTex = podScreenTexture(capacityText, !!isRanked, null, variant, slotLabel);
    const screenGeo = new THREE.BoxGeometry(3.6, 4.2, 0.2);
    const screenMat = [
        new THREE.MeshStandardMaterial({ color: 0x151820 }),
        new THREE.MeshStandardMaterial({ color: 0x151820 }),
        new THREE.MeshStandardMaterial({ color: 0x151820 }),
        new THREE.MeshStandardMaterial({ color: 0x151820 }),
        new THREE.MeshStandardMaterial({
            map: screenTex,
            emissive: is2v1
                ? 0x220008
                : isGray
                  ? 0x16181c
                  : is3v3
                    ? 0x1a0a33
                    : isFfa
                      ? 0x02200e
                      : isBot
                        ? 0x221600
                        : 0x002244,
            emissiveIntensity: 0.6,
        }),
        new THREE.MeshStandardMaterial({ color: 0x151820 }),
    ];
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    const angle = screenBehind ? 0 : side > 0 ? -Math.PI * 0.08 : Math.PI * 0.08;
    screenMesh.rotation.y = angle;
    screenMesh.position.set(screenX, 2.8, screenZ);
    screenMesh.castShadow = true;
    lobbyGroup.add(screenMesh);

    const vsPanel = podVsCreatePanel(
        xOffset,
        zPos,
        side,
        { variant, slotLabel, isRanked: !!isRanked },
        is3v2
            ? 0xff8a2a
            : is2v1
              ? 0xff2a3a
              : isGray
                ? 0xc4cbd6
                : is3v3
                  ? 0xa855f7
                  : isFfa
                    ? 0x22e07a
                    : isBot
                      ? 0xffc21a
                      : 0x2a8cff
    );
    lobbyGroup.add(vsPanel.group);
    if (opts && opts.wall) {
        // 原作どおり: 壁際に通路向きの画面を立てる(プレイヤーの姿・名前・カウントダウンを出す)
        vsPanel.group.position.set(opts.wallX, 2.0, zPos);
        vsPanel.group.rotation.set(0, opts.wallYaw, 0);
        vsPanel.group.scale.setScalar(opts.panelScale || 0.72);
        screenMesh.visible = false;
        screenMesh.userData.noMerge = true; // 結合の時に側面だけ見える部品へ分けられるのを防ぐ
    } else if (screenBehind) {
        // 新ロビー: 宙に浮かぶパネルはやめて、ポッドの後ろの画面にプレイヤーの姿・名前・カウントダウンを出す
        vsPanel.group.position.set(screenX, 2.75, screenZ + 0.16);
        vsPanel.group.rotation.set(0, 0, 0);
        screenMesh.visible = false;
    }

    const previewScreenMesh = null;

    const standGeo = new THREE.CylinderGeometry(0.12, 0.15, 2.8, 8);
    const standMat = new THREE.MeshStandardMaterial({ color: 0x333842, metalness: 0.9 });
    const standMesh = new THREE.Mesh(standGeo, standMat);
    standMesh.position.set(screenX, 1.4, screenZ);
    if (opts && opts.wall) standMesh.visible = false;
    lobbyGroup.add(standMesh);

    const kioskGeo = new THREE.BoxGeometry(0.6, 1.2, 0.6);
    const kioskMat = new THREE.MeshStandardMaterial({ color: 0x2a2e38, metalness: 0.8 });
    if (opts && opts.light) {
        kioskMat.color.setHex(0x4a6aa6);
        kioskMat.metalness = 0.1;
    }
    const kiosk = new THREE.Mesh(kioskGeo, kioskMat);
    kiosk.position.set(kioskX, 0.6, zPos + 1.8);
    if (opts && opts.wall) {
        kiosk.scale.set(0.5, 0.45, 0.5);
        kiosk.position.set(opts.kiosk[0], 0.27, opts.kiosk[1]);
    } // 原作の小さなタブレット台
    lobbyGroup.add(kiosk);

    if ((is2v1 || is2v2v2 || is3v3 || isFfa || isBot) && !(opts && opts.light)) {
        const neonMat = new THREE.MeshBasicMaterial({
            color: is2v1
                ? 0xff2a3a
                : isGray
                  ? 0xc4cbd6
                  : is3v3
                    ? 0xa855f7
                    : isFfa
                      ? 0x22e07a
                      : isBot
                        ? 0xffc21a
                        : 0x2a8cff,
        });
        for (const [w, d, dx, dz] of [
            [padW + 0.1, 0.08, 0, padD / 2 + 0.03],
            [padW + 0.1, 0.08, 0, -padD / 2 - 0.03],
            [0.08, padD + 0.1, padW / 2 + 0.03, 0],
            [0.08, padD + 0.1, -padW / 2 - 0.03, 0],
        ]) {
            const n = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), neonMat);
            n.position.set(xOffset + dx, 0.27, zPos + dz);
            lobbyGroup.add(n);
        }
    }
    lobbyPods.push({
        podId: lobbyPods.length,
        side,
        zPos,
        x: xOffset,
        z: zPos,
        radius: (opts && opts.radius) || 2.2,
        maxCapacity,
        isRanked: !!isRanked,

        is2v2: !!isRanked && !is2v1 && !is3v2 && !is2v2v2 && !is3v3 && !isFfa,

        is2v1,
        is3v2,
        is2v2v2,
        is3v3,
        isFfa,
        isBot,
        variant: variant || null,
        slotLabel,
        groupId: is2v1 || is3v2 || is2v2v2 || is3v3 || isFfa ? variant : null,
        teamSlot: is2v1 || is3v2 || is2v2v2 || is3v3 ? teamSlot : null,
        occupied: false,
        remoteOccupied: false,
        remoteOccupantIds: [],
        duelGroup: opts && opts.duelGroup !== undefined ? opts.duelGroup : null, // 新ロビー: 隣り合った1v1ポッドの組
        screenMesh,
        vsPanel,
        vsCountdown: null,
        previewScreenMesh,
    });
    if (opts && typeof opts.yOff === 'number' && opts.yOff !== 0) {
        for (let i = childStart; i < lobbyGroup.children.length; i++) lobbyGroup.children[i].position.y += opts.yOff;
    }
}

function isTeamPod(pod) {
    return !!(pod && (pod.is2v2 || pod.is2v1 || pod.is3v2 || pod.is2v2v2 || pod.is3v3 || pod.isFfa));
}

function podHeadcount(pod) {
    return (pod.occupied ? 1 : 0) + (pod.remoteOccupantIds ? pod.remoteOccupantIds.length : 0);
}

function find2v2PartnerPod(pod) {
    if (!pod || !pod.is2v2 || pod.groupId === null) return null;
    for (const other of lobbyPods) {
        if (other !== pod && other.is2v2 && other.groupId === pod.groupId) return other;
    }
    return null;
}

function updatePodScreen(pod, countdownText) {
    const joined = isTeamPod(pod) ? podHeadcount(pod) : pod.occupied ? 1 : 0;
    const capacityText = `${joined}/${pod.maxCapacity === Infinity ? '∞' : pod.maxCapacity}`;
    const newTex = podScreenTexture(capacityText, !!pod.isRanked, countdownText || null, pod.variant, pod.slotLabel);
    const frontMat = pod.screenMesh.material[4],
        oldTex = frontMat.map;
    frontMat.map = newTex;
    podScreenRelease(oldTex); // 前のやつ捨てる(ほかのポッドが使っていれば残る)

    pod.vsCountdown = countdownText || null;
    podVsRefresh(pod);
}

function updatePodPreviewScreen(pod) {
    if (!pod.previewScreenMesh) return;
    const frontMat = pod.previewScreenMesh.material[4];
    if (pod.occupied && pod.previewTarget) {
        frontMat.map = pod.previewTarget.texture;
    } else {
        frontMat.map = null;
        frontMat.color.set(0x2a2e38);
    }
    frontMat.needsUpdate = true;
}

let currentLobbyPod = null;
function checkLobbyPodCollisions() {
    if (gameMode !== 'lobby') {
        ffaPodSeat();
        return;
    } // 試合や射撃場へ移った時に、案内を消す
    lobbyCheckRangeGate(1 / 60);

    for (const pod of lobbyPods) {
        const ids = [];
        for (const id in remotePlayers) {
            const entry = remotePlayers[id];
            if (entry.isDown) continue;
            if (entry.remoteGameMode !== 'lobby') continue;
            const dx = entry.mesh.position.x - pod.x;
            const dz = entry.mesh.position.z - pod.z;
            if (Math.hypot(dx, dz) < pod.radius) ids.push(id);
        }
        ids.sort();
        const prevKey = (pod.remoteOccupantIds || []).join(',');
        pod.remoteOccupantIds = ids;
        pod.remoteOccupied = ids.length > 0;
        pod.remoteOccupantId = ids.length > 0 ? ids[0] : null;

        if (isTeamPod(pod) && prevKey !== ids.join(',')) updatePodScreen(pod);
    }

    let nearestPod = null;
    for (const pod of lobbyPods) {
        const dx = player.position.x - pod.x;
        const dz = player.position.z - pod.z;
        if (Math.hypot(dx, dz) < pod.radius) {
            nearestPod = pod;
            break;
        }
    }
    nearestPod = facPodStop(nearestPod);
    if (nearestPod !== currentLobbyPod) {
        if (currentLobbyPod) {
            currentLobbyPod.occupied = false;
            cancelDuelMatchCountdown();
            updatePodScreen(currentLobbyPod);
            updatePodPreviewScreen(currentLobbyPod);
        }
        if (nearestPod) {
            nearestPod.occupied = true;
            updatePodScreen(nearestPod);
            updatePodPreviewScreen(nearestPod);
        }
        currentLobbyPod = nearestPod;
    }

    updateDuelMatchCountdown();

    updateAllPodVsPanels();
}
