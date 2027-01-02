const scene = new THREE.Scene();

const SKY_COLOR = 0xcdecff; // 空の地平線の色(ロビーの窓の外と同じ)

const LOBBY_FOG_COLOR = 0x05070b;
const OUTDOOR_FOG_NEAR = 18,
    OUTDOOR_FOG_FAR = 65;
const CONSTRUCTION_FOG_NEAR = 40,
    CONSTRUCTION_FOG_FAR = 140;
const DOCK_FOG_NEAR = 70,
    DOCK_FOG_FAR = 320;

const STATION_FOG_NEAR = 28,
    STATION_FOG_FAR = 175,
    STATION_SKY_COLOR = 0xe9a27e;

const RANGE_SKY_COLOR = 0xcdecff,
    RANGE_FOG_NEAR = 110,
    RANGE_FOG_FAR = 460;

const GROUND_FOG_NEAR = 45,
    GROUND_FOG_FAR = 190;

const BRIDGE_FOG_NEAR = 70,
    BRIDGE_FOG_FAR = 470,
    BRIDGE_SKY_COLOR = 0xcdecff;
const STATION_SUN_OFFSET = { x: -40, y: 19, z: 27 };
const LOBBY_FOG_NEAR = 30,
    LOBBY_FOG_FAR = 95;
scene.background = new THREE.Color(SKY_COLOR);
scene.fog = new THREE.Fog(SKY_COLOR, OUTDOOR_FOG_NEAR, OUTDOOR_FOG_FAR);

function applySceneAtmosphere(inLobby) {
    if (inLobby) {
        scene.background.setHex(LOBBY_FOG_COLOR);
        scene.fog.color.setHex(LOBBY_FOG_COLOR);
        scene.fog.near = LOBBY_FOG_NEAR;
        scene.fog.far = LOBBY_FOG_FAR;
        if (LOBBY_HANGAR) {
            scene.background.setHex(0xcdecff);
            scene.fog.color.setHex(0xcdecff);
            scene.fog.near = 45;
            scene.fog.far = 260;
        } // 窓の外が昼の街
    } else {
        scene.background.setHex(SKY_COLOR);
        scene.fog.color.setHex(SKY_COLOR);

        const openSky =
            gameMode === 'duelArena' && typeof activeDuelMap !== 'undefined' && activeDuelMap === 'construction';

        const dockSky = gameMode === 'duelArena' && typeof activeDuelMap !== 'undefined' && activeDuelMap === 'dock';
        scene.fog.near = dockSky ? DOCK_FOG_NEAR : openSky ? CONSTRUCTION_FOG_NEAR : OUTDOOR_FOG_NEAR;
        scene.fog.far = dockSky ? DOCK_FOG_FAR : openSky ? CONSTRUCTION_FOG_FAR : OUTDOOR_FOG_FAR;
        if (gameMode === 'duelArena' && typeof activeDuelMap !== 'undefined' && activeDuelMap === 'ground') {
            scene.fog.near = GROUND_FOG_NEAR;
            scene.fog.far = GROUND_FOG_FAR;
        }

        if (gameMode === 'arena' && typeof activeArenaMap !== 'undefined' && activeArenaMap === 'range') {
            scene.background.setHex(RANGE_SKY_COLOR);
            scene.fog.color.setHex(RANGE_SKY_COLOR);
            scene.fog.near = RANGE_FOG_NEAR;
            scene.fog.far = RANGE_FOG_FAR;
        }

        if (gameMode === 'duelArena' && typeof activeDuelMap !== 'undefined' && activeDuelMap === 'classic') {
            scene.background.setHex(RANGE_SKY_COLOR);
            scene.fog.color.setHex(RANGE_SKY_COLOR);
            scene.fog.near = RANGE_FOG_NEAR;
            scene.fog.far = RANGE_FOG_FAR;
        }

        if (gameMode === 'duelArena' && typeof activeDuelMap !== 'undefined' && activeDuelMap === 'bridge') {
            scene.background.setHex(BRIDGE_SKY_COLOR);
            scene.fog.color.setHex(BRIDGE_SKY_COLOR);
            scene.fog.near = BRIDGE_FOG_NEAR;
            scene.fog.far = BRIDGE_FOG_FAR;
        }

        if (gameMode === 'duelArena' && typeof activeDuelMap !== 'undefined' && activeDuelMap === 'station') {
            scene.background.setHex(STATION_SKY_COLOR);
            scene.fog.color.setHex(STATION_SKY_COLOR);
            scene.fog.near = STATION_FOG_NEAR;
            scene.fog.far = STATION_FOG_FAR;
        }
        if (typeof activeDuelMap !== 'undefined') mapSkyFog(mapSkyKey());
    }
}

const DEFAULT_CAMERA_FOV = 70;
const camera = new THREE.PerspectiveCamera(DEFAULT_CAMERA_FOV, window.innerWidth / window.innerHeight, 0.1, 500);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);

const IS_IOS_DEVICE =
    /iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const RENDER_QUALITY_KEY = 'breakline_quality_v1';
const RENDER_QUALITY_LEVELS = {
    max: { label: '最高', pr: 1.0, shadow: 2048 },
    high: { label: '高', pr: 0.8, shadow: 1536 },
    mid: { label: '標準', pr: 0.6, shadow: 1024 },
    low: { label: '低', pr: 0.45, shadow: 512 },
};
let renderQuality = (() => {
    try {
        const v = localStorage.getItem(RENDER_QUALITY_KEY);
        if (RENDER_QUALITY_LEVELS[v]) return v;
    } catch (e) {}
    return 'max';
})();
const RENDER_PR_MAX = Math.min(IS_IOS_DEVICE ? 1.5 : 2, window.devicePixelRatio || 1);
function qualityPixelRatio() {
    return Math.max(0.5, RENDER_PR_MAX * RENDER_QUALITY_LEVELS[renderQuality].pr);
}
renderer.setPixelRatio(qualityPixelRatio());

var glContextLost = { n: 0, at: 0, restored: 0 };
renderer.domElement.addEventListener(
    'webglcontextlost',
    (e) => {
        e.preventDefault();
        glContextLost.n++;
        glContextLost.at = Date.now();
        try {
            const o = JSON.parse(localStorage.getItem('breakline_gl_lost_v1') || '{}');
            localStorage.setItem(
                'breakline_gl_lost_v1',
                JSON.stringify({ n: (o.n | 0) + 1, last: new Date().toISOString() })
            );
        } catch (err) {}
        console.warn('[WebGL] コンテキストロスト');
    },
    false
);
renderer.domElement.addEventListener(
    'webglcontextrestored',
    () => {
        glContextLost.restored++;
        console.warn('[WebGL] コンテキストが戻った → 作り直す');
        setTimeout(recoverAfterGlContextRestore, 0);
    },
    false
);
function recoverAfterGlContextRestore() {
    const seen = new Set();
    const touchTex = (t) => {
        if (!t || !t.isTexture || seen.has(t)) return;
        seen.add(t);
        if (t.leanFree) {
            t.leanFree();
            t.version++;
            return;
        }
        const im = t.image;

        const ok =
            t.isDataTexture ||
            t.isDataTexture3D ||
            t.isCompressedTexture ||
            (Array.isArray(im) && im.length) ||
            (im &&
                (im instanceof HTMLCanvasElement ||
                    im instanceof HTMLImageElement ||
                    im instanceof HTMLVideoElement ||
                    (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) ||
                    (typeof OffscreenCanvas !== 'undefined' && im instanceof OffscreenCanvas)));
        if (ok) t.needsUpdate = true;
    };
    const touchMat = (m) => {
        if (!m || seen.has(m)) return;
        seen.add(m);
        m.needsUpdate = true;
        for (const k in m) {
            const v = m[k];
            if (v && v.isTexture) touchTex(v);
        }
        if (m.uniforms)
            for (const k in m.uniforms) {
                const v = m.uniforms[k] && m.uniforms[k].value;
                if (v && v.isTexture) touchTex(v);
            }
    };
    const walk = (root) => {
        if (!root || !root.traverse) return;
        root.traverse((o) => {
            if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(touchMat);
            const g = o.geometry;
            if (g && g.attributes && !seen.has(g)) {
                seen.add(g);
                for (const k in g.attributes) g.attributes[k].needsUpdate = true;
                if (g.index) g.index.needsUpdate = true;
            }
        });
    };
    try {
        walk(scene);
        if (typeof HELD_WEAPON_MODELS !== 'undefined') for (const k in HELD_WEAPON_MODELS) walk(HELD_WEAPON_MODELS[k]);
        if (scene.background && scene.background.isTexture) touchTex(scene.background);
        if (sun.shadow.map) {
            sun.shadow.map.dispose();
            sun.shadow.map = null;
        }
        shadowForceUpdate = true;
        if (gameMode === 'lobby') lobbyShadowBakePending = true;
        if (typeof duelVote !== 'undefined' && duelVote) {
            duelVote.thumbs = {};
            duelVote.thumbTries = {};
        }
    } catch (err) {
        console.error('[WebGL] 作り直しで例外', err);
    }
}

var gpuHealth = {
    oom: 0,
    fbBad: 0,
    recovers: 0,
    lastMs: 0,
    lastRecoverMs: -1e9,
    shadowCap: 2048,
    prCap: 0,
    lastReason: '',
};

function recoverGpuMemory(reason) {
    const now = performance.now();
    if (now - gpuHealth.lastRecoverMs < 10000 || gpuHealth.recovers >= 4) return;
    gpuHealth.lastRecoverMs = now;
    gpuHealth.recovers++;
    gpuHealth.lastReason = reason;
    console.warn('[GPU] 異常を検知(' + reason + ') → 作り直す', JSON.stringify(gpuHealth));
    try {
        if (sun.shadow.mapSize.x > 1024) gpuHealth.shadowCap = 1024;
        else if (renderer.getPixelRatio() > 1) gpuHealth.prCap = 1;
        applyRenderQuality();
        if (sun.shadow.map) {
            sun.shadow.map.dispose();
            sun.shadow.map = null;
        }
    } catch (e) {}
    recoverAfterGlContextRestore();
}

function gpuHealthCheck() {
    const now = performance.now();
    if (now - gpuHealth.lastMs < 2000) return;
    gpuHealth.lastMs = now;
    let bad = '';
    try {
        const gl = renderer.getContext();
        if (!gl || gl.isContextLost()) return;
        for (let i = 0; i < 8; i++) {
            const e = gl.getError();
            if (e === gl.NO_ERROR) break;
            if (e === gl.OUT_OF_MEMORY) {
                gpuHealth.oom++;
                bad = 'oom';
            }
        }
        const sm = sun.shadow.map;
        const pr = sm && renderer.properties.get(sm);
        if (
            pr &&
            pr.__webglFramebuffer &&
            !Array.isArray(pr.__webglFramebuffer) &&
            renderer.getRenderTarget() === null
        ) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, pr.__webglFramebuffer);
            const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            if (st !== gl.FRAMEBUFFER_COMPLETE) {
                gpuHealth.fbBad++;
                bad = bad || 'shadowFB';
            }
        }
    } catch (e) {
        return;
    }
    if (bad) recoverGpuMemory(bad);
    if (gpuDebugEl)
        gpuDebugEl.textContent =
            'GPU oom:' +
            gpuHealth.oom +
            ' 2d:' +
            canvasFail.n +
            ' fb:' +
            gpuHealth.fbBad +
            ' recover:' +
            gpuHealth.recovers +
            ' lost:' +
            glContextLost.n +
            '/' +
            glContextLost.restored +
            ' shadow:' +
            sun.shadow.mapSize.x +
            ' pr:' +
            renderer.getPixelRatio() +
            ' ' +
            gpuHealth.lastReason;
}

function applyRenderQuality() {
    const lv = RENDER_QUALITY_LEVELS[renderQuality];
    let pr = qualityPixelRatio();
    let sh = Math.min(SHADOW_MAP_DEFAULT, lv.shadow, gpuHealth.shadowCap);
    if (gpuHealth.prCap) pr = Math.min(pr, gpuHealth.prCap);
    if (renderer.getPixelRatio() !== pr) renderer.setPixelRatio(pr);
    setShadowMapSize(sh);
    if (gameMode === 'lobby') lobbyShadowBakePending = true;
}

function setShadowMapSize(n) {
    if (sun.shadow.mapSize.x === n) return;
    sun.shadow.mapSize.set(n, n);
    if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
    }
    shadowForceUpdate = true;
}

function setRenderQuality(key) {
    if (!RENDER_QUALITY_LEVELS[key]) return;
    renderQuality = key;
    try {
        localStorage.setItem(RENDER_QUALITY_KEY, key);
    } catch (e) {}
    applyRenderQuality();
}
var gpuDebugEl = null;
if (/[?&]gpudebug/.test(location.search)) {
    gpuDebugEl = document.createElement('div');
    gpuDebugEl.style.cssText =
        'position:fixed;left:4px;top:4px;z-index:99999;font:11px monospace;color:#0f0;background:rgba(0,0,0,.6);padding:2px 4px;pointer-events:none';
    document.body.appendChild(gpuDebugEl);
}

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    try {
        if (sun.shadow.map) {
            sun.shadow.map.dispose();
            sun.shadow.map = null;
        }
        shadowForceUpdate = true;
        if (gameMode === 'lobby') lobbyShadowBakePending = true;
    } catch (e) {}
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xb9d8ea, 0x464b52, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 0.95);
sun.position.set(20, 30, 12);
sun.castShadow = true;

const SHADOW_MAP_DEFAULT = IS_IOS_DEVICE ? 1024 : 2048;
sun.shadow.mapSize.set(
    Math.min(SHADOW_MAP_DEFAULT, RENDER_QUALITY_LEVELS[renderQuality].shadow),
    Math.min(SHADOW_MAP_DEFAULT, RENDER_QUALITY_LEVELS[renderQuality].shadow)
);
sun.shadow.camera.left = -35;
sun.shadow.camera.right = 35;
sun.shadow.camera.top = 35;
sun.shadow.camera.bottom = -35;

const MUZZLE_LIGHT_POOL_SIZE = 2;
const muzzleLightPool = [];
for (let i = 0; i < MUZZLE_LIGHT_POOL_SIZE; i++) {
    const light = new THREE.PointLight(0xffaa22, 0, 8);
    light.userData.inUse = false;
    scene.add(light);
    muzzleLightPool.push(light);
}

function acquireMuzzleLight() {
    for (const light of muzzleLightPool) {
        if (!light.userData.inUse) return light;
    }
    return muzzleLightPool[0];
}

function releasePoolLight(L) {
    if (!L || muzzleLightPool.indexOf(L) < 0) {
        if (L && L.parent) L.parent.remove(L);
        return;
    }
    L.intensity = 0;
    L.userData.inUse = false;
    L.userData.held = false;
    L.decay = 1;
}

function fireMuzzleLightFX(worldPos, color, distance, durationMs) {
    const light = acquireMuzzleLight();
    light.userData.inUse = true;
    light.position.copy(worldPos);
    light.color.setHex(color);
    light.distance = distance;
    light.decay = 1;
    light.intensity = 9;

    if (light.userData.timeoutId) clearTimeout(light.userData.timeoutId);
    light.userData.timeoutId = setTimeout(() => {
        light.intensity = 0;
        light.userData.inUse = false;
        light.userData.timeoutId = null;
    }, durationMs);
}

sun.shadow.camera.far = 80;
scene.add(sun);
scene.add(sun.target);

let shadowFrameOdd = false,
    shadowLastUpdateMs = -1e9,
    shadowForceUpdate = true;

function createGridTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#c2c7cc';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(50,54,58,0.45)';
    ctx.lineWidth = 2;
    const cell = size / 4;
    for (let i = 0; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cell, 0);
        ctx.lineTo(i * cell, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cell);
        ctx.lineTo(size, i * cell);
        ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(35,38,42,0.65)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 4; i++) {
        for (let j = 0; j <= 4; j++) {
            const x = i * cell,
                y = j * cell,
                r = 6;
            ctx.beginPath();
            ctx.moveTo(x - r, y);
            ctx.lineTo(x + r, y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, y - r);
            ctx.lineTo(x, y + r);
            ctx.stroke();
        }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}
const gridTexture = createGridTexture();

const BLOCK_FACE_SHADES = [0xa8adb2, 0xa8adb2, 0xd6dade, 0x82878c, 0x9ea3a8, 0x9ea3a8];
const blockMaterial = new THREE.MeshStandardMaterial({
    map: gridTexture,
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.02,
});

function makeBlockGeometry(w, h, d) {
    const geo = new THREE.BoxGeometry(w, h, d);

    const reps = [
        [d, h],
        [d, h],
        [w, d],
        [w, d],
        [w, h],
        [w, h],
    ];
    const uv = geo.attributes.uv;
    const col = new Float32Array(uv.count * 3);
    const c = new THREE.Color();
    for (let f = 0; f < 6; f++) {
        c.setHex(BLOCK_FACE_SHADES[f]);
        for (let k = 0; k < 4; k++) {
            const i = f * 4 + k;
            uv.setXY(i, uv.getX(i) * reps[f][0], uv.getY(i) * reps[f][1]);
            col[i * 3] = c.r;
            col[i * 3 + 1] = c.g;
            col[i * 3 + 2] = c.b;
        }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.clearGroups();
    return geo;
}

let gameMode = 'lobby';

const arenaGroup = new THREE.Group();
arenaGroup.visible = false;
scene.add(arenaGroup);

const duelArenaGroup = new THREE.Group();
duelArenaGroup.visible = false;
scene.add(duelArenaGroup);

function addBlock(x, y, z, w, h, d, targetGroup) {
    const mesh = new THREE.Mesh(makeBlockGeometry(w, h, d), blockMaterial);
    mesh.userData.gridBlock = true;
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    (targetGroup || arenaGroup).add(mesh);
    return mesh;
}

const groundSize = 100;
const groundTex = gridTexture.clone();
groundTex.needsUpdate = true;
groundTex.repeat.set(groundSize / 4, groundSize / 4);
const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(groundSize, groundSize),
    new THREE.MeshStandardMaterial({ map: groundTex, color: 0xb0b5ba, roughness: 0.95 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
arenaGroup.add(ground);

const lobbyGroup = new THREE.Group();
scene.add(lobbyGroup);

const lobbyAudioListener = new THREE.AudioListener();
camera.add(lobbyAudioListener);
