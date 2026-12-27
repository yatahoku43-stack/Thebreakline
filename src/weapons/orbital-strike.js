const ORB = {
    breakAt: 0.24,
    swingSec: 0.5,
    fuseSec: 2.0,
    radius: GRENADE.radius * 2,
    damageMax: 120,
    damageMin: 30,
    coreRadius: 2.5,
    regenSec: 55,
    aimRange: 45,
    equipDuration: 0.5,
    tntFallSec: 1.0,
};
const rodGlint = { value: 0 };
const orbState = { hasRod: true, regen: 0, swing: { t: -1 } };
const orbStrikes = [];
const orbShards = [];
function isOrbHeldNow() {
    return isHolding('orbital');
}

const ROD_PIXELS = (() => {
    const g = [];
    for (let y = 0; y < 16; y++) g.push(new Array(16).fill('.'));
    const put = (x, y, c) => {
        if (x >= 0 && x < 16 && y >= 0 && y < 16) g[y][x] = c;
    };

    for (let i = 0; i <= 12; i++) {
        const x = 1 + i,
            y = 14 - i;
        const handle = i <= 2,
            tip = i >= 11;
        put(x, y, handle ? 'd' : tip ? 'L' : 'm');
        put(x + 1, y, handle ? 'D' : tip ? 'M' : 'D');
        if (!handle && i % 3 === 1) put(x, y, 'L');
        if (i >= 1) put(x, y + 1, 'k');
    }

    put(6, 10, 'W');
    put(7, 10, 'w');
    put(6, 11, 'w');
    put(7, 11, 'W');
    put(5, 11, 'k');

    [
        [14, 3],
        [14, 4],
        [14, 5],
        [13, 6],
        [13, 7],
        [12, 8],
    ].forEach(([x, y]) => put(x, y, 'g'));
    put(9, 15, 'g');
    return g;
})();
const ROD_PALETTE = {
    d: 0x2e1650,
    D: 0x4a2480,
    m: 0x7b3fc4,
    M: 0x9a63e0,
    L: 0xb98af0,
    k: 0x241040,
    W: 0xefe2ff,
    w: 0xc9a8f5,
    g: 0x8a8d99,
};
const ROD_VOXEL = 0.046;
let _rodGlintMat = null;
function getRodGlintMaterial() {
    if (_rodGlintMat) return _rodGlintMat;
    _rodGlintMat = new THREE.ShaderMaterial({
        vertexColors: true,
        uniforms: { uTime: rodGlint },
        vertexShader: `
            varying vec3 vCol; varying vec3 vP; varying float vShade;
            void main() {
                vCol = color; vP = position;
                vec3 n = normalize(normalMatrix * normal);
                vShade = 0.6 + 0.4 * max(dot(n, normalize(vec3(0.35, 0.8, 0.5))), 0.0);
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
        fragmentShader: `
            uniform float uTime; varying vec3 vCol; varying vec3 vP; varying float vShade;
            void main() {
                
                float d = (vP.z + vP.y) * 26.0;
                float warp = sin(vP.x * 38.0 + vP.y * 17.0 + uTime * 1.3) * 1.6 + sin(vP.z * 23.0 - uTime * 0.9) * 1.1;
                float a = sin(d - uTime * 3.2 + warp);
                float b = sin(d * 2.1 + uTime * 2.2 - warp * 1.4);
                float band = smoothstep(0.35, 0.95, a * 0.6 + b * 0.4);
                float sheen = 0.5 + 0.5 * sin(d * 0.7 - uTime * 1.5 + warp * 0.5);
                vec3 glint = mix(vec3(0.45, 0.2, 0.95), vec3(0.85, 0.55, 1.0), sheen) * band;
                vec3 c = vCol * vShade + glint * 0.9 + vec3(0.22, 0.06, 0.38) * (0.35 + 0.65 * sheen) * 0.28;
                gl_FragColor = vec4(c, 1.0);
            }`,
    });
    return _rodGlintMat;
}
function buildOrbitalRodModel() {
    const wrapper = new THREE.Group();
    const rodGroup = new THREE.Group();
    wrapper.add(rodGroup);
    const V = ROD_VOXEL,
        GX = 2,
        GY = 13;
    const pos = [],
        nor = [],
        col = [],
        idx = [];
    const c = new THREE.Color();
    const F = [
        [
            [1, 0, 0],
            [
                [1, -1, -1],
                [1, 1, -1],
                [1, 1, 1],
                [1, -1, 1],
            ],
        ],
        [
            [-1, 0, 0],
            [
                [-1, -1, 1],
                [-1, 1, 1],
                [-1, 1, -1],
                [-1, -1, -1],
            ],
        ],
        [
            [0, 1, 0],
            [
                [-1, 1, -1],
                [-1, 1, 1],
                [1, 1, 1],
                [1, 1, -1],
            ],
        ],
        [
            [0, -1, 0],
            [
                [-1, -1, 1],
                [-1, -1, -1],
                [1, -1, -1],
                [1, -1, 1],
            ],
        ],
        [
            [0, 0, 1],
            [
                [-1, -1, 1],
                [1, -1, 1],
                [1, 1, 1],
                [-1, 1, 1],
            ],
        ],
        [
            [0, 0, -1],
            [
                [1, -1, -1],
                [-1, -1, -1],
                [-1, 1, -1],
                [1, 1, -1],
            ],
        ],
    ];
    for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
            const k = ROD_PIXELS[y][x];
            if (k === '.') continue;
            c.setHex(ROD_PALETTE[k]);

            const cx = 0,
                cy = (GY - y) * V,
                cz = (x - GX) * V,
                hx = V,
                hy = V / 2,
                hz = V / 2;
            for (const [n, vs] of F) {
                const base = pos.length / 3;
                for (const v of vs) {
                    pos.push(cx + v[0] * hx, cy + v[1] * hy, cz + v[2] * hz);
                    nor.push(n[0], n[1], n[2]);
                    col.push(c.r, c.g, c.b);
                }
                idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
            }
        }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, getRodGlintMaterial());
    mesh.castShadow = false;
    rodGroup.add(mesh);
    wrapper.userData = {
        isOrbital: true,
        rodGroup,
        rodMesh: mesh,
        rodTip: new THREE.Vector3(0, (GY - 1) * V, (14 - GX) * V),
    };
    return wrapper;
}
const heldOrbModel = buildOrbitalRodModel();

const ORB_DRAW_POSE_CONFIG = Object.assign({}, KNIFE_DRAW_POSE_CONFIG, {
    shoulderYaw: 0.32,
    offShoulderYaw: -0.7,
    offShoulderAngle: -0.5,
});
const ORB_AIM_POSE_CONFIG = Object.assign({}, KNIFE_AIM_POSE_CONFIG, {
    shoulderAngle: -1.45,
    shoulderYaw: 0.22,
    elbowAngle: 0.7,
    elbowYaw: 0.35,
    offShoulderYaw: -0.45,
    offElbowYaw: 0.0,
});
function refillOrbital() {
    orbState.hasRod = true;
    orbState.regen = 0;
    orbState.swing.t = -1;
}
WEAPON_REGISTRY.orbital = {
    key: 'orbital',
    isRifle: false,
    buildModel: buildOrbitalRodModel,
    scale: 1,

    armStretch: 1.0,
    drawPoseConfig: ORB_DRAW_POSE_CONFIG,
    aimPoseConfig: ORB_AIM_POSE_CONFIG,
    refillAmmo: refillOrbital,
    duelReserve: false,
};

let _orbTntMats = null;
function getOrbTntMaterials() {
    if (_orbTntMats) return _orbTntMats;
    const side = document.createElement('canvas');
    side.width = side.height = 64;
    let g = side.getContext('2d');
    g.fillStyle = '#c0392b';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#a02d22';
    for (let i = 0; i < 64; i += 8) {
        g.fillRect(i, 0, 3, 64);
    }
    g.fillStyle = '#e8e8e8';
    g.fillRect(0, 22, 64, 20);
    g.fillStyle = '#7a7a7a';
    g.fillRect(0, 22, 64, 2);
    g.fillRect(0, 40, 64, 2);
    g.fillStyle = '#3a3a3a';
    g.font = 'bold 15px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('TNT', 17, 32);
    g.fillText('TNT', 47, 32);
    const top = document.createElement('canvas');
    top.width = top.height = 64;
    g = top.getContext('2d');
    g.fillStyle = '#c0392b';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#9a9a9a';
    g.fillRect(14, 14, 36, 36);
    g.fillStyle = '#4a4a4a';
    g.fillRect(22, 22, 20, 20);
    g.fillStyle = '#111';
    g.fillRect(29, 29, 6, 6);
    const bot = document.createElement('canvas');
    bot.width = bot.height = 64;
    g = bot.getContext('2d');
    g.fillStyle = '#b13226';
    g.fillRect(0, 0, 64, 64);
    const tex = (cv) => {
        const t = new THREE.CanvasTexture(cv);
        t.magFilter = THREE.NearestFilter;
        t.minFilter = THREE.NearestFilter;
        return t;
    };
    const sT = tex(side),
        tT = tex(top),
        bT = tex(bot);
    const mk = (t) =>
        new THREE.MeshStandardMaterial({
            map: t,
            roughness: 0.8,
            emissive: 0xffffff,
            emissiveIntensity: 0,
            emissiveMap: t,
        });
    _orbTntMats = [mk(sT), mk(sT), mk(tT), mk(bT), mk(sT), mk(sT)];
    return _orbTntMats;
}
function buildOrbTnt() {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), getOrbTntMaterials());
    m.castShadow = true;
    m.userData.noMerge = true;
    m.traverse((o) => {
        o.raycast = () => {};
    });
    return m;
}
function buildOrbMark(radius) {
    const g = new THREE.Group();
    const M = (c, o) =>
        new THREE.MeshBasicMaterial(
            Object.assign(
                {
                    color: c,
                    transparent: true,
                    opacity: 0.7,
                    depthWrite: false,
                    side: THREE.DoubleSide,
                    polygonOffset: true,
                    polygonOffsetFactor: -2,
                    polygonOffsetUnits: -2,
                },
                o || {}
            )
        );
    const flat = (geo, mat, y) => {
        const m = new THREE.Mesh(geo, mat);
        m.rotation.x = -Math.PI / 2;
        m.position.y = y || 0;
        m.renderOrder = 5;
        g.add(m);
        return m;
    };
    g.userData.fill = flat(new THREE.CircleGeometry(radius, 40), M(0xff3b2e, { opacity: 0.12 }), 0.05);
    flat(new THREE.RingGeometry(radius - 0.3, radius, 48), M(0xff3b2e, { opacity: 0.85 }), 0.07);
    flat(new THREE.RingGeometry(1.1, 1.45, 24), M(0xffd27a, { opacity: 0.95 }), 0.09);
    for (let i = 0; i < 4; i++) {
        const bar = flat(new THREE.PlaneGeometry(0.28, 1.9), M(0xffd27a, { opacity: 0.95 }), 0.09);
        bar.rotation.z = (i * Math.PI) / 4 + Math.PI / 4;
    }
    g.userData.shrink = flat(new THREE.RingGeometry(0.94, 1.0, 48), M(0xffffff, { opacity: 0.9 }), 0.11);
    const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 60, 8, 1, true),
        M(0xff5a3b, { opacity: 0.22, blending: THREE.AdditiveBlending })
    );
    beam.position.y = 30;
    beam.renderOrder = 5;
    g.add(beam);
    g.userData.beam = beam;
    g.traverse((o) => {
        o.raycast = () => {};
    });
    return g;
}
function createOrbStrike(markPos, ownerId, isOwner, t0) {
    const mark = buildOrbMark(ORB.radius),
        tnt = buildOrbTnt();
    mark.position.copy(markPos);
    mark.visible = false;
    tnt.visible = false;
    scene.add(mark);
    scene.add(tnt);
    const st = { pos: markPos.clone(), t: t0 || 0, ownerId, isOwner, mark, tnt, mode: gameMode, whistled: false };
    orbStrikes.push(st);
    return st;
}
function removeOrbStrike(st) {
    scene.remove(st.mark);
    scene.remove(st.tnt);
    st.mark.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
    });
    st.tnt.geometry.dispose();
    const i = orbStrikes.indexOf(st);
    if (i >= 0) orbStrikes.splice(i, 1);
}

function playOrbWhistleSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0;
    const vol = Math.max(0.15, Math.min(1, 1.2 - d / 50));
    const o = ctx.createOscillator(),
        og = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(2200, now);
    o.frequency.exponentialRampToValueAtTime(380, now + ORB.tntFallSec);
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.28 * vol, now + 0.15);
    og.gain.linearRampToValueAtTime(0.4 * vol, now + ORB.tntFallSec);
    og.gain.exponentialRampToValueAtTime(0.001, now + ORB.tntFallSec + 0.08);
    o.connect(og);
    og.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + ORB.tntFallSec + 0.1);
}

const _orbShardGeo = new THREE.BoxGeometry(0.03, 0.03, 0.03);
function breakOrbRod(model) {
    playGlassShatterSound();
    const ud = model && model.userData;
    const origin =
        ud && ud.rodGroup
            ? ud.rodGroup.localToWorld(ud.rodTip.clone().multiplyScalar(0.5))
            : player.position.clone().add(new THREE.Vector3(0, 1.3, 0));
    for (let i = 0; i < 22; i++) {
        const k = ['d', 'D', 'm', 'M', 'L', 'W', 'g'][i % 7];
        const m = new THREE.Mesh(_orbShardGeo, new THREE.MeshBasicMaterial({ color: ROD_PALETTE[k] }));
        m.position
            .copy(origin)
            .add(
                new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3)
            );
        m.scale.setScalar(0.7 + Math.random() * 1.6);
        m.userData.vel = new THREE.Vector3(
            (Math.random() - 0.5) * 3.5,
            1 + Math.random() * 3,
            (Math.random() - 0.5) * 3.5
        );
        m.userData.spin = new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12);
        m.userData.life = 1.1 + Math.random() * 0.5;
        m.raycast = () => {};
        scene.add(m);
        orbShards.push(m);
    }
    spawnSoftGlowFlash(origin, 0xb98af0, 2.0, 160);
    for (let i = 0; i < 10; i++)
        fxSpawn(
            'spark',
            origin,
            new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4),
            0.5,
            0.05,
            i % 2 ? 0xb98af0 : 0xefe2ff,
            { gravity: -8, drag: 1.4, fade: 1 }
        );
}

const ORB_BLAST = {
    life: 6.0,
    fire: 90,
    smoke: 130,
    debris: 60,
    sparks: 260,
    maxActive: 3,
    maxScorch: 4,
    scorchLife: 14,
};
const orbBlasts = [],
    orbScorches = [];
const ORB_NOISE_GLSL = `
    float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float vnoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
    vec3 fireRamp(float h){
        vec3 c = mix(vec3(0.25, 0.02, 0.0), vec3(1.0, 0.25, 0.02), smoothstep(0.0, 0.4, h));
        c = mix(c, vec3(1.0, 0.7, 0.15), smoothstep(0.35, 0.75, h));
        return mix(c, vec3(1.0, 0.97, 0.8), smoothstep(0.75, 1.0, h)); }`;
let _orbBlastGeo = null,
    _orbGlowTex = null,
    _orbScorchTex = null;
function getOrbBlastGeo() {
    if (_orbBlastGeo) return _orbBlastGeo;
    _orbBlastGeo = {
        sphere: new THREE.IcosahedronGeometry(1, 3),
        puff: new THREE.IcosahedronGeometry(1, 1),
        box: new THREE.BoxGeometry(1, 1, 1),
        ring: new THREE.RingGeometry(0.86, 1.0, 64, 1),
        disc: new THREE.CircleGeometry(1, 40),
        beam: new THREE.CylinderGeometry(1, 1, 1, 14, 1, true),
    };
    const mk = (stops) => {
        const c = document.createElement('canvas');
        c.width = c.height = 128;
        const g = c.getContext('2d');
        const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        stops.forEach(([o, col]) => gr.addColorStop(o, col));
        g.fillStyle = gr;
        g.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    };
    _orbGlowTex = mk([
        [0, 'rgba(255,220,140,1)'],
        [0.35, 'rgba(255,140,40,0.7)'],
        [0.7, 'rgba(255,80,10,0.25)'],
        [1, 'rgba(255,60,0,0)'],
    ]);
    _orbScorchTex = mk([
        [0, 'rgba(8,6,5,0.95)'],
        [0.55, 'rgba(14,10,8,0.75)'],
        [0.85, 'rgba(30,22,16,0.3)'],
        [1, 'rgba(30,22,16,0)'],
    ]);
    return _orbBlastGeo;
}
function orbFireballMat(uniforms, alpha, intensity) {
    return new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vV;
            void main() { vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader:
            ORB_NOISE_GLSL +
            `
            uniform float uAge; uniform float uLife; uniform float uSeed;
            varying vec3 vN; varying vec3 vP; varying vec3 vV;
            void main() {
                float k = clamp(uAge / uLife, 0.0, 1.0);
                float n = fbm(vP * 2.4 + vec3(uSeed, -uAge * 1.8, uAge * 0.6));
                float rim = 1.0 - abs(dot(normalize(vN), vV));
                float heat = clamp(n * 1.2 + (1.0 - k) * 0.8 - rim * 0.3 - k * 0.35, 0.0, 1.0);
                float a = smoothstep(0.08, 0.5, heat) * (1.0 - smoothstep(0.5, 1.0, k)) * ${alpha.toFixed(2)};
                gl_FragColor = vec4(fireRamp(heat) * ${intensity.toFixed(2)}, a);
            }`,
    });
}
function spawnOrbBlast(pos) {
    const G = getOrbBlastGeo(),
        R = ORB.radius;
    while (orbBlasts.length >= ORB_BLAST.maxActive) disposeOrbBlast(orbBlasts[0]);
    const b = { t: 0, pos: pos.clone(), mode: gameMode, objs: [], mats: [] };
    const root = new THREE.Group();
    root.position.copy(pos);
    scene.add(root);
    b.root = root;
    const u = (life, seed) => ({ uAge: { value: 0 }, uLife: { value: life }, uSeed: { value: seed || 0 } });
    const add = (mesh) => {
        mesh.frustumCulled = false;
        mesh.renderOrder = 6;
        mesh.traverse((o) => {
            o.raycast = () => {};
        });
        root.add(mesh);
        b.objs.push(mesh);
        return mesh;
    };

    b.coreU = u(1.3, 0);
    b.shellU = u(1.1, 7.3);
    b.coreMat = orbFireballMat(b.coreU, 1.0, 1.05);
    b.shellMat = orbFireballMat(b.shellU, 0.85, 0.9);
    b.core = add(new THREE.Mesh(G.sphere, b.coreMat));
    b.shell = add(new THREE.Mesh(G.sphere, b.shellMat));

    b.domeU = { uAge: { value: 0 }, uLife: { value: 0.9 } };
    b.domeMat = new THREE.ShaderMaterial({
        uniforms: b.domeU,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        vertexShader: `varying vec3 vN; varying vec3 vV; void main() { vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float uAge; uniform float uLife; varying vec3 vN; varying vec3 vV;
            void main() { float k = clamp(uAge / uLife, 0.0, 1.0); float rim = pow(1.0 - abs(dot(normalize(vN), vV)), 2.6);
                gl_FragColor = vec4(vec3(1.0, 0.9, 0.72) * (0.5 + rim), rim * (1.0 - k) * (1.0 - k) * 0.7); }`,
    });
    b.dome = add(new THREE.Mesh(G.sphere, b.domeMat));

    b.ringU = { uAge: { value: 0 }, uLife: { value: 0.9 } };
    b.ringMat = new THREE.ShaderMaterial({
        uniforms: b.ringU,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
        vertexShader: `varying vec2 vXY; void main() { vXY = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `uniform float uAge; uniform float uLife; varying vec2 vXY;
            void main() { float k = clamp(uAge / uLife, 0.0, 1.0); float r = length(vXY); float e = smoothstep(0.86, 1.0, r);
                gl_FragColor = vec4(mix(vec3(1.0, 0.45, 0.1), vec3(1.0, 0.95, 0.75), e), e * (1.0 - k) * 1.2); }`,
    });
    b.ring = add(new THREE.Mesh(G.ring, b.ringMat));
    b.ring.rotation.x = -Math.PI / 2;
    b.ring.position.y = 0.12;
    b.glowMat = new THREE.MeshBasicMaterial({
        map: _orbGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
    });
    b.glow = add(new THREE.Mesh(G.disc, b.glowMat));
    b.glow.rotation.x = -Math.PI / 2;
    b.glow.position.y = 0.1;
    b.glow.scale.setScalar(R * 1.35);
    b.beamMat = new THREE.MeshBasicMaterial({
        color: 0xff8a3a,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
    });
    b.beam = add(new THREE.Mesh(G.beam, b.beamMat));
    b.mats.push(b.coreMat, b.shellMat, b.domeMat, b.ringMat, b.glowMat, b.beamMat);

    const rnd = (a, c) => a + Math.random() * (c - a);
    b.fireMat = new THREE.MeshBasicMaterial({ fog: false });
    b.smokeMat = new THREE.MeshLambertMaterial({ flatShading: true });
    b.debrisMat = new THREE.MeshLambertMaterial({ flatShading: true });
    b.mats.push(b.fireMat, b.smokeMat, b.debrisMat);
    b.fireIM = add(new THREE.InstancedMesh(G.puff, b.fireMat, ORB_BLAST.fire));
    b.smokeIM = add(new THREE.InstancedMesh(G.puff, b.smokeMat, ORB_BLAST.smoke));
    b.debrisIM = add(new THREE.InstancedMesh(G.box, b.debrisMat, ORB_BLAST.debris));
    for (const im of [b.fireIM, b.smokeIM, b.debrisIM]) {
        im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(im.count * 3), 3);
        im.castShadow = false;
    }
    b.fire = [];
    for (let i = 0; i < ORB_BLAST.fire; i++) {
        const a = Math.random() * Math.PI * 2,
            el = Math.acos(rnd(0.15, 1)),
            sp = rnd(7, 24) * (0.5 + Math.random());
        b.fire.push({
            p0: new THREE.Vector3(Math.cos(a) * rnd(0, 2.5), rnd(0.3, 1.5), Math.sin(a) * rnd(0, 2.5)),
            v: new THREE.Vector3(
                Math.sin(el) * Math.cos(a),
                Math.cos(el) * 0.9 + 0.1,
                Math.sin(el) * Math.sin(a)
            ).multiplyScalar(sp),
            life: rnd(0.9, 1.8),
            size: rnd(1.6, 4.0),
            delay: Math.random() * 0.18,
        });
    }
    b.smoke = [];
    for (let i = 0; i < ORB_BLAST.smoke; i++) {
        const a = Math.random() * Math.PI * 2;
        let kind, p0, v, delay, size, life;
        if (i < 70) {
            kind = 'stem';
            p0 = new THREE.Vector3(Math.cos(a) * rnd(0, 2.8), rnd(0.5, 2), Math.sin(a) * rnd(0, 2.8));
            v = new THREE.Vector3(Math.cos(a) * rnd(0, 2), rnd(9, 16), Math.sin(a) * rnd(0, 2));
            delay = rnd(0.1, 1.5);
            size = rnd(2.4, 4.6);
            life = rnd(3.6, 5.6);
        } else if (i < 110) {
            kind = 'cap';
            p0 = new THREE.Vector3(Math.cos(a) * rnd(0, 3), rnd(11, 15), Math.sin(a) * rnd(0, 3));
            v = new THREE.Vector3(Math.cos(a) * rnd(5, 11), rnd(0.5, 3.2), Math.sin(a) * rnd(5, 11));
            delay = rnd(0.9, 1.8);
            size = rnd(3.2, 5.8);
            life = rnd(3.2, 4.8);
        } else {
            kind = 'dust';
            p0 = new THREE.Vector3(Math.cos(a) * rnd(1.5, 4), rnd(0.4, 1.2), Math.sin(a) * rnd(1.5, 4));
            v = new THREE.Vector3(Math.cos(a) * rnd(11, 20), rnd(0.2, 1.4), Math.sin(a) * rnd(11, 20));
            delay = rnd(0.05, 0.25);
            size = rnd(1.8, 3.6);
            life = rnd(1.8, 3.0);
        }
        b.smoke.push({ kind, p0, v, delay, size, life, k: kind === 'stem' ? 1.2 : kind === 'cap' ? 1.6 : 2.4 });
    }
    b.debris = [];
    const dcol = [0xdfe6ee, 0xb9c4d0, 0x6c7684, 0x2d2a28, 0xe8ebf0];
    for (let i = 0; i < ORB_BLAST.debris; i++) {
        const a = Math.random() * Math.PI * 2,
            sp = rnd(9, 30);
        b.debris.push({
            p0: new THREE.Vector3(Math.cos(a) * rnd(0, 4), rnd(0.2, 1), Math.sin(a) * rnd(0, 4)),
            v: new THREE.Vector3(Math.cos(a) * sp * 0.7, rnd(9, 26), Math.sin(a) * sp * 0.7),
            size: rnd(0.22, 0.85),
            spin: new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)),
            rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
            life: rnd(2.6, 4.2),
        });
        b.debrisIM.setColorAt(i, new THREE.Color(dcol[i % dcol.length]));
    }

    const N = ORB_BLAST.sparks,
        pa = new Float32Array(N * 3),
        va = new Float32Array(N * 3),
        sa = new Float32Array(N);
    for (let i = 0; i < N; i++) {
        const a = Math.random() * Math.PI * 2,
            el = Math.random() * 1.25,
            sp = rnd(8, 34);
        pa[i * 3] = Math.cos(a) * rnd(0, 3);
        pa[i * 3 + 1] = rnd(0.3, 1.5);
        pa[i * 3 + 2] = Math.sin(a) * rnd(0, 3);
        va[i * 3] = Math.cos(a) * Math.cos(el) * sp;
        va[i * 3 + 1] = Math.sin(el) * sp + 4;
        va[i * 3 + 2] = Math.sin(a) * Math.cos(el) * sp;
        sa[i] = Math.random();
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
    sg.setAttribute('aVel', new THREE.BufferAttribute(va, 3));
    sg.setAttribute('aSeed', new THREE.BufferAttribute(sa, 1));
    b.sparkU = { uT: { value: 0 }, uG: { value: 24 }, uScale: { value: 300 } };
    b.sparkMat = new THREE.ShaderMaterial({
        uniforms: b.sparkU,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
        vertexShader: `attribute vec3 aVel; attribute float aSeed; uniform float uT; uniform float uG; uniform float uScale; varying float vA; varying float vH;
            void main() { float life = 0.9 + aSeed * 1.3; float t = min(uT, life); vec3 p = position + aVel * t; p.y -= 0.5 * uG * t * t; p.y = max(p.y, 0.1);
                vA = 1.0 - smoothstep(0.55 * life, life, uT); vH = 1.0 - clamp(uT / life, 0.0, 1.0);
                vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (0.22 + aSeed * 0.3) * uScale / max(0.5, -mv.z) * 1.7; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `varying float vA; varying float vH; void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
            gl_FragColor = vec4(mix(vec3(1.0, 0.3, 0.04), vec3(1.0, 0.92, 0.55), vH), vA * (1.0 - d * 2.0)); }`,
    });
    b.sparks = add(new THREE.Points(sg, b.sparkMat));
    b.sparkGeo = sg;
    b.mats.push(b.sparkMat);
    orbBlasts.push(b);

    while (orbScorches.length >= ORB_BLAST.maxScorch) disposeOrbScorch(orbScorches[0]);
    const sm = new THREE.MeshBasicMaterial({
        map: _orbScorchTex,
        transparent: true,
        depthWrite: false,
        fog: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
    });
    const sc = new THREE.Mesh(G.disc, sm);
    sc.rotation.x = -Math.PI / 2;
    sc.position.set(pos.x, pos.y + 0.05, pos.z);
    sc.scale.setScalar(R * 0.62);
    sc.renderOrder = 4;
    sc.raycast = () => {};
    scene.add(sc);
    orbScorches.push({ mesh: sc, mat: sm, t: 0, mode: gameMode });
    return b;
}
function disposeOrbBlast(b) {
    scene.remove(b.root);
    for (const o of b.objs) {
        if (o.isInstancedMesh) o.dispose();
    }
    if (b.sparkGeo) b.sparkGeo.dispose();
    for (const m of b.mats) m.dispose();
    const i = orbBlasts.indexOf(b);
    if (i >= 0) orbBlasts.splice(i, 1);
}
function disposeOrbScorch(sc) {
    scene.remove(sc.mesh);
    sc.mat.dispose();
    const i = orbScorches.indexOf(sc);
    if (i >= 0) orbScorches.splice(i, 1);
}
const _obDummy = new THREE.Object3D(),
    _obCol = new THREE.Color();
const _obC0 = new THREE.Color(0xffe9a0),
    _obC1 = new THREE.Color(0xff7a1a),
    _obC2 = new THREE.Color(0x5a1408);
const _obS0 = new THREE.Color(0x3a3532),
    _obS1 = new THREE.Color(0x77716a),
    _obS2 = new THREE.Color(0xa49e94);
function updateOrbBlast(b, delta) {
    const t = (b.t += delta),
        R = ORB.radius;
    const eo = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);

    b.coreU.uAge.value = t;
    b.shellU.uAge.value = t;
    b.domeU.uAge.value = t;
    b.ringU.uAge.value = t;
    const cs = R * 0.62 * eo(t / 0.45) * (1 + 0.12 * Math.min(1, t));
    b.core.visible = t < 1.3;
    b.core.scale.setScalar(Math.max(0.001, cs));
    b.core.position.y = cs * 0.55;
    const ss = R * 1.0 * eo(t / 0.6);
    b.shell.visible = t < 1.1;
    b.shell.scale.setScalar(Math.max(0.001, ss));
    b.shell.position.y = ss * 0.25;
    const ds = R * 1.5 * eo(t / 0.7);
    b.dome.visible = t < 0.9;
    b.dome.scale.setScalar(Math.max(0.001, ds));
    const rs = R * 1.3 * eo(t / 0.75);
    b.ring.visible = t < 0.9;
    b.ring.scale.setScalar(Math.max(0.001, rs));
    const gk = Math.max(0, 1 - t / 2.2);
    b.glow.visible = gk > 0;
    b.glowMat.opacity = gk * gk * 1.1;
    const bk = Math.max(0, 1 - t / 0.9);
    b.beam.visible = bk > 0;
    b.beamMat.opacity = bk * bk * 0.3;
    const bh = 18 + 40 * eo(t / 0.3);
    b.beam.scale.set(R * 0.13 * (0.4 + 0.6 * bk), bh, R * 0.13 * (0.4 + 0.6 * bk));
    b.beam.position.y = bh / 2;

    const fi = b.fireIM;
    for (let i = 0; i < b.fire.length; i++) {
        const f = b.fire[i],
            a = t - f.delay;
        if (a < 0 || a > f.life) {
            _obDummy.position.set(0, -999, 0);
            _obDummy.scale.setScalar(0.0001);
            _obDummy.updateMatrix();
            fi.setMatrixAt(i, _obDummy.matrix);
            continue;
        }
        const k = a / f.life,
            d = 1 - Math.exp(-2.2 * a);
        _obDummy.position.set(
            f.p0.x + (f.v.x * d) / 2.2,
            f.p0.y + (f.v.y * d) / 2.2 + 3.5 * a * k,
            f.p0.z + (f.v.z * d) / 2.2
        );
        _obDummy.scale.setScalar(
            f.size * (0.35 + 0.9 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5)) * (1 - k * k * 0.85)
        );
        _obDummy.rotation.set(a * 2, a * 1.3, 0);
        _obDummy.updateMatrix();
        fi.setMatrixAt(i, _obDummy.matrix);
        if (k < 0.5) _obCol.copy(_obC0).lerp(_obC1, k * 2);
        else _obCol.copy(_obC1).lerp(_obC2, (k - 0.5) * 2);
        fi.setColorAt(i, _obCol);
    }
    fi.instanceMatrix.needsUpdate = true;
    fi.instanceColor.needsUpdate = true;

    const si = b.smokeIM;
    for (let i = 0; i < b.smoke.length; i++) {
        const m = b.smoke[i],
            a = t - m.delay;
        if (a < 0 || a > m.life) {
            _obDummy.position.set(0, -999, 0);
            _obDummy.scale.setScalar(0.0001);
            _obDummy.updateMatrix();
            si.setMatrixAt(i, _obDummy.matrix);
            continue;
        }
        const k = a / m.life,
            d = (1 - Math.exp(-m.k * a)) / m.k;
        _obDummy.position.set(m.p0.x + m.v.x * d, m.p0.y + m.v.y * d, m.p0.z + m.v.z * d);
        if (m.kind === 'dust') _obDummy.position.y = Math.max(0.6, _obDummy.position.y);
        _obDummy.scale.setScalar(m.size * (0.5 + 1.1 * Math.sqrt(k)) * (1 - Math.pow(Math.max(0, k - 0.7) / 0.3, 2)));
        _obDummy.rotation.set(a * 0.3, a * 0.2, 0);
        _obDummy.updateMatrix();
        si.setMatrixAt(i, _obDummy.matrix);
        _obCol
            .copy(_obS0)
            .lerp(_obS1, Math.min(1, k * 2.2))
            .lerp(_obS2, Math.max(0, k - 0.5));
        si.setColorAt(i, _obCol);
    }
    si.instanceMatrix.needsUpdate = true;
    si.instanceColor.needsUpdate = true;

    const di = b.debrisIM,
        floorLocal = 0;
    for (let i = 0; i < b.debris.length; i++) {
        const e = b.debris[i];
        if (t > e.life) {
            _obDummy.position.set(0, -999, 0);
            _obDummy.scale.setScalar(0.0001);
            _obDummy.updateMatrix();
            di.setMatrixAt(i, _obDummy.matrix);
            continue;
        }
        let y = e.p0.y + e.v.y * t - 11 * t * t,
            grounded = false;
        if (y < floorLocal + e.size * 0.5) {
            y = floorLocal + e.size * 0.5;
            grounded = true;
        }
        const tt = grounded ? Math.min(t, (e.v.y + Math.sqrt(e.v.y * e.v.y + 22 * e.p0.y)) / 22) : t;
        _obDummy.position.set(e.p0.x + e.v.x * tt, y, e.p0.z + e.v.z * tt);
        _obDummy.rotation.set(
            e.rot.x + (grounded ? 0 : e.spin.x * t),
            e.rot.y + (grounded ? 0 : e.spin.y * t),
            e.rot.z + (grounded ? 0 : e.spin.z * t)
        );
        _obDummy.scale.setScalar(e.size * (1 - Math.pow(Math.max(0, t / e.life - 0.8) / 0.2, 2)));
        _obDummy.updateMatrix();
        di.setMatrixAt(i, _obDummy.matrix);
    }
    di.instanceMatrix.needsUpdate = true;
    b.sparkU.uT.value = t;
}

let _orbFlashEl = null;
const orbFlash = { a: 0, t: 99, last: -1 };
function orbBlastFlash(pos) {
    const d = player.position.distanceTo(pos),
        R = ORB.radius;
    const a = d < R ? 1 : Math.max(0, 1 - (d - R) / (R * 2.4));
    if (a <= 0.02) return;
    if (!_orbFlashEl) {
        _orbFlashEl = document.createElement('div');
        _orbFlashEl.style.cssText =
            'position:fixed;inset:0;z-index:89;pointer-events:none;opacity:0;display:none;background:radial-gradient(ellipse at center, rgba(255,247,225,1) 0%, rgba(255,205,120,0.92) 45%, rgba(255,130,40,0.75) 100%);';
        document.body.appendChild(_orbFlashEl);
    }
    orbFlash.a = Math.max(orbFlash.a * Math.exp(-orbFlash.t * 2.4), Math.pow(a, 1.3));
    orbFlash.t = 0;
    orbFlash.last = -1;
}
function updateOrbFlash(delta) {
    if (!_orbFlashEl || orbFlash.t > 3) return;
    orbFlash.t += delta;
    const o = orbFlash.a * Math.exp(-orbFlash.t * 2.4) * (orbFlash.t < 0.06 ? 1 : 0.92);
    const v = o < 0.01 ? 0 : Math.round(o * 100) / 100;
    if (v !== orbFlash.last) {
        orbFlash.last = v;
        _orbFlashEl.style.opacity = String(v);
        _orbFlashEl.style.display = v ? 'block' : 'none';
    }
}
function playOrbBlastSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = player.position.distanceTo(pos);
    const vol = Math.max(0.18, Math.min(1, 1.25 - d / 90));
    const out = gunAudio.destination;
    const noise = (key, sec, k) => {
        const s = ctx.createBufferSource();
        s.buffer = getSfxNoise(ctx, key, sec, sfxDecay(k));
        return s;
    };

    const o = ctx.createOscillator(),
        og = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(78, now);
    o.frequency.exponentialRampToValueAtTime(26, now + 1.5);
    og.gain.setValueAtTime(1.0 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 1.7);
    o.connect(og);
    og.connect(out);
    o.start(now);
    o.stop(now + 1.75);

    const r = noise('orbRumble', 2.6, 0.5),
        rf = ctx.createBiquadFilter(),
        rg = ctx.createGain();
    rf.type = 'lowpass';
    rf.frequency.setValueAtTime(900, now);
    rf.frequency.exponentialRampToValueAtTime(140, now + 2.2);
    rg.gain.setValueAtTime(0.95 * vol, now);
    rg.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
    r.connect(rf);
    rf.connect(rg);
    rg.connect(out);
    r.start(now);

    const c = noise('orbCrack', 0.35, 0.25),
        cf = ctx.createBiquadFilter(),
        cg = ctx.createGain();
    cf.type = 'highpass';
    cf.frequency.value = 1800;
    cg.gain.setValueAtTime(0.8 * vol, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    c.connect(cf);
    cf.connect(cg);
    cg.connect(out);
    c.start(now);

    const dbs = noise('orbDebris', 1.6, 0.8),
        df = ctx.createBiquadFilter(),
        dg = ctx.createGain();
    df.type = 'bandpass';
    df.frequency.value = 1900;
    df.Q.value = 0.7;
    dg.gain.setValueAtTime(0.0001, now);
    dg.gain.linearRampToValueAtTime(0.3 * vol, now + 0.6);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
    dbs.connect(df);
    df.connect(dg);
    dg.connect(out);
    dbs.start(now + 0.35);
}
function explodeOrbTnt(pos, ownerId) {
    const ground = pos.clone();
    ground.y -= 0.3;
    spawnOrbBlast(ground);
    playOrbBlastSound(ground);
    orbBlastFlash(ground);
    const dPl = player.position.distanceTo(pos);
    if (dPl < ORB.radius * 3.4) triggerCameraShake(Math.max(0.12, 1 - dPl / (ORB.radius * 3.4)));
    applyBlastKnockback(pos, BLAST_KNOCKBACK.tnt);
}

function computeOrbMark() {
    camera.updateMatrixWorld(true);
    const eye = camera.getWorldPosition(new THREE.Vector3());
    const fwd = camera.getWorldDirection(new THREE.Vector3()).normalize();
    raycaster.set(eye, fwd);
    raycaster.far = ORB.aimRange;
    const hits = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.far = Infinity;
    let p;
    if (hits.length) {
        p = hits[0].point.clone();
        const n = hits[0].face
            ? hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld)
            : new THREE.Vector3(0, 1, 0);
        if (Math.abs(n.y) < 0.6) p.addScaledVector(n, 0.8);
    } else {
        p = eye.clone().addScaledVector(new THREE.Vector3(fwd.x, 0, fwd.z).normalize(), 30);
    }

    raycaster.set(new THREE.Vector3(p.x, p.y + 1.5, p.z), new THREE.Vector3(0, -1, 0));
    raycaster.far = 80;
    const dh = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.far = Infinity;
    p.y = dh.length ? dh[0].point.y : floorBaseAt(p.x, p.z);
    return p;
}
function tryFireOrbital() {
    if (!isOrbHeldNow() || equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement || grappledStunned())
        return false;
    if (!orbState.hasRod || orbState.swing.t >= 0) return false;
    const mark = computeOrbMark();
    orbState.swing.t = 0;
    gunAudio.playFistWhoosh();
    createOrbStrike(mark, localPlayerId, true, 0);
    broadcastFireEvent('orbital', { px: +mark.x.toFixed(2), py: +mark.y.toFixed(2), pz: +mark.z.toFixed(2) });
    updateAmmoUI();
    return true;
}

function advanceOrbSwing(sw, delta) {
    if (sw.t < 0) return false;
    const before = sw.t;
    sw.t += delta;
    const crossed = before < ORB.breakAt && sw.t >= ORB.breakAt;
    if (sw.t >= ORB.swingSec) sw.t = -1;
    return crossed;
}

function orbSwingAngles(t) {
    if (t < 0) return { rod: 0, sh: 0, el: 0 };
    const wind = 0.1,
        B = ORB.breakAt;
    if (t < wind) {
        const k = easeOutCubic(t / wind);
        return { rod: -0.5 * k, sh: -0.2 * k, el: 0.05 * k };
    }
    if (t < B) {
        const k = Math.pow((t - wind) / (B - wind), 2);
        return { rod: -0.5 + 2.1 * k, sh: -0.2 + 0.7 * k, el: 0.05 - 0.25 * k };
    }
    const k = easeOutCubic(Math.min(1, (t - B) / (ORB.swingSec - B)));
    return { rod: 1.6, sh: 0.5 * (1 - k), el: -0.2 * (1 - k) };
}
function updateOrbitalModelFx(model, sw, hasRod) {
    const ud = model && model.userData;
    if (!ud || !ud.isOrbital) return;
    const a = orbSwingAngles(sw.t);
    ud.rodGroup.rotation.x = a.rod;
    ud.rodGroup.visible = hasRod && !(sw.t >= ORB.breakAt);
}

function unposeOrbitalArms(mesh) {
    const o = mesh.userData.orbArmOfs;
    if (!o) return;
    addArm(mesh.userData, o.idx, o.arr, 1, -1);
    mesh.userData.orbArmOfs = null;
}
function poseOrbitalArms(mesh) {
    const gun = mesh.userData.heldGun;
    if (!gun || weaponKeyOfModel(gun) !== 'orbital') return;
    const sw = mesh === player ? orbState.swing : (findRemoteEntryByMesh(mesh) || {}).orbSwing;
    if (!sw || sw.t < 0) return;
    const ea = mesh === player ? equipAnim : (findRemoteEntryByMesh(mesh) || {}).equipAnim;
    if (ea && ea.state !== 'idle') return;
    const a = orbSwingAngles(sw.t),
        idx = weaponHandIndex(gun);
    const arr = [a.sh, 0, a.el, 0, 0, 0];
    addArm(mesh.userData, idx, arr, 1, 1);
    mesh.userData.orbArmOfs = { idx, arr };
}
function updateOrbital(delta) {
    rodGlint.value += delta;

    if (advanceOrbSwing(orbState.swing, delta)) {
        orbState.hasRod = false;
        orbState.regen = 0;
        if (isOrbHeldNow()) {
            breakOrbRod(heldOrbModel);
        }
        updateAmmoUI();
    }
    if (!orbState.hasRod) {
        orbState.regen += delta;
        if (orbState.regen >= ORB.regenSec) {
            orbState.hasRod = true;
            orbState.regen = 0;
            updateAmmoUI();
        }
    }
    if (!isOrbHeldNow() && orbState.swing.t >= 0) {
        orbState.swing.t = -1;
        orbState.hasRod = false;
    }
    updateOrbitalModelFx(heldOrbModel, orbState.swing, orbState.hasRod);

    for (let i = orbBlasts.length - 1; i >= 0; i--) {
        const b = orbBlasts[i];
        if (b.mode !== gameMode || b.t >= ORB_BLAST.life) {
            disposeOrbBlast(b);
            continue;
        }
        updateOrbBlast(b, delta);
    }
    for (let i = orbScorches.length - 1; i >= 0; i--) {
        const sc = orbScorches[i];
        sc.t += delta;
        if (sc.mode !== gameMode || sc.t >= ORB_BLAST.scorchLife) {
            disposeOrbScorch(sc);
            continue;
        }
        sc.mat.opacity =
            Math.min(1, sc.t / 0.25) *
            (1 - Math.max(0, sc.t - ORB_BLAST.scorchLife * 0.45) / (ORB_BLAST.scorchLife * 0.55));
    }
    updateOrbFlash(delta);

    for (let i = orbShards.length - 1; i >= 0; i--) {
        const m = orbShards[i],
            u = m.userData;
        u.life -= delta;
        u.vel.y -= 14 * delta;
        m.position.addScaledVector(u.vel, delta);
        m.rotation.x += u.spin.x * delta;
        m.rotation.y += u.spin.y * delta;
        if (u.life <= 0 || m.position.y < floorBaseAt(m.position.x, m.position.z)) {
            scene.remove(m);
            m.material.dispose();
            orbShards.splice(i, 1);
        }
    }

    for (let i = orbStrikes.length - 1; i >= 0; i--) {
        const st = orbStrikes[i];
        if (st.mode !== gameMode) {
            removeOrbStrike(st);
            continue;
        }
        st.t += delta;
        const tBoom = ORB.breakAt + ORB.fuseSec;
        const show = st.t >= ORB.breakAt;
        st.mark.visible = show;
        if (show) {
            const u = Math.min(1, (st.t - ORB.breakAt) / ORB.fuseSec);
            const pulse = 0.5 + 0.5 * Math.sin(st.t * 10);
            st.mark.userData.shrink.scale.setScalar(Math.max(0.001, ORB.radius * (1 - u)));
            st.mark.userData.fill.material.opacity = 0.1 + 0.12 * pulse + 0.15 * u;
            st.mark.userData.beam.material.opacity = 0.15 + 0.2 * pulse;
        }
        const tFall = tBoom - ORB.tntFallSec;
        if (st.t >= tFall && st.t < tBoom) {
            const u = (st.t - tFall) / ORB.tntFallSec;
            st.tnt.visible = true;
            st.tnt.position.set(st.pos.x, st.pos.y + 0.55 + 70 * (1 - u) * (1 - u), st.pos.z);
            st.tnt.rotation.y = u * 3.0;
            st.tnt.rotation.x = Math.sin(u * 4) * 0.2;
            const flash = Math.sin(st.t * 22) > 0 ? 0.9 : 0;
            for (const m of st.tnt.material) m.emissiveIntensity = flash;
            if (!st.whistled) {
                st.whistled = true;
                playOrbWhistleSound(st.pos);
            }
        }
        if (st.isOwner && st.t >= tBoom) {
            const c = st.pos.clone().add(new THREE.Vector3(0, 0.3, 0));
            explodeOrbTnt(c, st.ownerId);
            applyAreaDamage(c, ORB.radius, ORB.damageMax, ORB.damageMin, ORB.coreRadius, 'orbital', st.ownerId, true, {
                noSelf: true,
            });
            broadcastEvent('detonate', 'orbital', { px: +c.x.toFixed(3), py: +c.y.toFixed(3), pz: +c.z.toFixed(3) });
            removeOrbStrike(st);
        } else if (!st.isOwner && st.t >= tBoom + 1.0) {
            explodeOrbTnt(st.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), st.ownerId);
            removeOrbStrike(st);
        }
    }
}

function handleRemoteOrbDetonate(data) {
    const pos = new THREE.Vector3(data.px, data.py, data.pz);
    let best = null,
        bd = 1e9;
    for (const st of orbStrikes) {
        if (st.isOwner || st.ownerId !== data.from) continue;
        const d = st.pos.distanceTo(pos);
        if (d < bd) {
            bd = d;
            best = st;
        }
    }
    if (best) removeOrbStrike(best);
    explodeOrbTnt(pos, data.from);
}
