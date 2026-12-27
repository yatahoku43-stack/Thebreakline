const KATANA_CONFIG = {
    range: 3.0,
    cooldown: 0.46,
    comboResetTime: 1.0,
    damageBody: 40,
    damageHead: 40,
    hitTime: 0.31,
    swingDuration: 0.6,
    stages: 4,

    parryDuration: 1.5,
    parryCooldown: 5.0,
    parryBlendSpeed: 22,
    parryBulletRadius: 2.6,
    parryProjectileRadius: 3.6,
};
const KATANA_SCALE = 1.0;
const KATANA_ARM_STRETCH = 1.0;

const katanaEdgeGlowTexture = (() => {
    const size = 256;
    const cnv = document.createElement('canvas');
    cnv.width = size;
    cnv.height = size;
    const ctx = cnv.getContext('2d');
    const cx = size / 2,
        cy = size / 2;
    fillAdditiveCanvasBlack(ctx, size, size);
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size / 2);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.12, 'rgba(255,255,255,1)');
    glow.addColorStop(0.3, 'rgba(255,255,255,0.85)');
    glow.addColorStop(0.6, 'rgba(255,255,255,0.35)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'lighter';
    function ray(angle, len, width, alpha) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        const g = ctx.createLinearGradient(-len, 0, len, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,' + alpha + ')');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(0, -width);
        ctx.lineTo(len, 0);
        ctx.lineTo(0, width);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    ray(0, size * 0.5, 7, 1.0);
    ray(Math.PI / 2, size * 0.5, 7, 1.0);
    ray(Math.PI / 4, size * 0.34, 4, 0.7);
    ray(-Math.PI / 4, size * 0.34, 4, 0.7);
    const tex = new THREE.CanvasTexture(cnv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
})();

function KATANA_BLADE_EDGE_CURVE(u) {
    const G = KTN_GEO,
        p = ktnPoint(G.z0 + (G.tip - 0.12 - G.z0) * u, (G.w[0] + (G.w[1] - G.w[0]) * u) * 0.98);
    return new THREE.Vector3(0, p[1], p[0]);
}

const KATANA_EDGE_GLOW_BASE_SIZE = 0.15;
function createKatanaEdgeGlowMesh() {
    const mat = new THREE.SpriteMaterial({
        map: katanaEdgeGlowTexture,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false,
        fog: false,
        blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(KATANA_EDGE_GLOW_BASE_SIZE, KATANA_EDGE_GLOW_BASE_SIZE, 1);
    sprite.renderOrder = 999;
    sprite.visible = false;
    return sprite;
}

function updateKatanaEdgeGlow(model, kp) {
    const sprite = model && model.userData && model.userData.edgeGlowMesh;
    if (!sprite) return;
    if (kp.active) {
        const progress = Math.min(1, kp.t / KATANA_CONFIG.parryDuration);
        sprite.position.copy(KATANA_BLADE_EDGE_CURVE(progress));
        sprite.material.opacity = 1;
        sprite.visible = true;
    } else if (kp.blend > 0.001) {
        sprite.material.opacity = kp.blend;
        sprite.visible = true;
    } else {
        sprite.visible = false;
    }
}

// ---------- カタナのモデル ----------
// 実寸(m)、+Z=刃先、-Y=刃、原点は右手で握る所(つばのすぐ後ろ)。背の側へ反った長い刃・八角のつば・白いひし形が並ぶ柄
const KTN_GEO = {
    z0: 0.052,
    tip: 0.945,
    bend: 0.205,
    w: [0.064, 0.092],
    bevel: [0.028, 0.042],
    T: 0.0065,
    butt: -0.178,
};
function ktnPoint(z, off) {
    // 背の線の上の点から、刃の方へ off だけ下がった所 [z, y]
    const G = KTN_GEO,
        d = z - G.z0,
        s = 2 * G.bend * d,
        l = Math.hypot(1, s);
    return [z + (s / l) * off, 0.03 + G.bend * d * d - off / l];
}
function kcMat(color, r, m, k) {
    const t = new THREE.MeshStandardMaterial({
        color,
        roughness: r,
        metalness: m,
        envMap: revolverStudioEnvMap(),
        envMapIntensity: k,
    });
    t.userData.plasticFinished = true;
    return t;
}
function buildKatanaModel() {
    const wrapper = new THREE.Group(),
        body = new THREE.Group(),
        B = revBaker(),
        G = KTN_GEO,
        T = G.T,
        N = 9;
    wrapper.add(body);
    const flat = kcMat(0xd0cde4, 0.46, 0.04, 0.42),
        bevel = kcMat(0xb4b2ca, 0.42, 0.06, 0.42),
        dark = kcMat(0x10141d, 0.66, 0.08, 0.14),
        wrap = kcMat(0x1b212e, 0.72, 0.05, 0.1),
        white = kcMat(0xf0eef6, 0.55, 0.02, 0.18),
        collar = kcMat(0xaaa6c4, 0.4, 0.25, 0.42);
    flat.emissive.setHex(0x2c2a38);
    bevel.emissive.setHex(0x1c1b25);
    // --- 刃: 背・しのぎ・刃先の3本の線をつないで面にする。先は斜めに落とす
    const line = (end, a, b) => {
            const o = [];
            for (let i = 0; i <= N; i++) {
                const z = G.z0 + ((end - G.z0) * i) / N;
                o.push(ktnPoint(z, a(i / N) - b(i / N)));
            }
            return o;
        },
        mix = (p) => (u) => p[0] + (p[1] - p[0]) * u,
        zero = () => 0;
    const S = line(G.tip - 0.04, zero, zero),
        I = line(G.tip - 0.15, mix(G.w), mix(G.bevel)),
        E = line(G.tip - 0.15, mix(G.w), zero),
        tip = ktnPoint(G.tip, -0.004);
    const face = (list) => {
        const v = [];
        for (const t of list) for (const p of t) v.push(...p);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2));
        return g;
    };
    const P = (x, p) => [x, p[1], p[0]],
        F = [],
        C = [],
        quad = (o, s, a, b, c, d) => {
            if (s > 0) o.push([a, c, b], [b, c, d]);
            else o.push([a, b, c], [b, d, c]);
        };
    for (const s of [1, -1]) {
        for (let i = 0; i < N; i++) {
            quad(F, s, P(s * T, S[i]), P(s * T, S[i + 1]), P(s * T, I[i]), P(s * T, I[i + 1]));
            quad(C, s, P(s * T, I[i]), P(s * T, I[i + 1]), P(0, E[i]), P(0, E[i + 1]));
        }
        quad(C, s, P(s * T, I[N]), P(s * T, S[N]), P(0, E[N]), P(0, tip));
    }
    for (let i = 0; i < N; i++) quad(F, 1, P(-T, S[i]), P(-T, S[i + 1]), P(T, S[i]), P(T, S[i + 1]));
    F.push([P(-T, S[N]), P(0, tip), P(T, S[N])]);
    B.add(flat, face(F));
    B.add(bevel, face(C));
    // --- はばき・つば・柄
    B.add(
        collar,
        revSlab(
            [
                [0.046, 0.032],
                [0.082, 0.032],
                [0.082, -0.036],
                [0.046, -0.036],
            ],
            0.019,
            0.002
        )
    );
    {
        const o = [];
        for (let i = 0; i < 12; i++) {
            const a = ((i + 0.5) / 12) * Math.PI * 2,
                r = i % 3 === 1 ? 0.064 : 0.059;
            o.push(new THREE.Vector2(Math.sin(a) * r * 0.9, Math.cos(a) * r));
        }
        const g = new THREE.ExtrudeGeometry(new THREE.Shape(o), {
            depth: 0.01,
            bevelEnabled: true,
            bevelThickness: 0.004,
            bevelSize: 0.004,
            bevelOffset: -0.004,
            bevelSegments: 1,
            curveSegments: 1,
        });
        g.translate(0, 0, 0.034);
        B.add(dark, g);
    }
    const half = [
            [0, 0.0235],
            [0.009, 0.0215],
            [0.0165, 0.012],
            [0.0165, -0.012],
            [0.009, -0.0215],
            [0, -0.0235],
        ],
        cap = half.map((p) => [p[0] * 1.1, p[1] * 1.1]);
    B.add(wrap, burstPrism(half, G.butt + 0.012, 0.03, 0));
    B.add(dark, burstPrism(cap, 0.02, 0.032, 0.002));
    B.add(dark, burstPrism(cap, G.butt, G.butt + 0.024, 0.006));
    for (let i = 0; i < 5; i++) {
        const z = 0.004 - i * 0.0345;
        for (const s of [-1, 1])
            B.add(
                white,
                revSlab(
                    [
                        [z + 0.0105, 0],
                        [z, 0.0135],
                        [z - 0.0105, 0],
                        [z, -0.0135],
                    ],
                    0.002,
                    0
                ),
                [s * 0.0166, 0, 0]
            );
        if (i < 4)
            for (const y of [-1, 1])
                B.add(dark, new THREE.BoxGeometry(0.02, 0.004, 0.016), [0, y * 0.0225, z - 0.017], [0, 0, 0]);
    }
    B.to(body);
    const edgeGlowMesh = createKatanaEdgeGlowMesh();
    body.add(edgeGlowMesh);
    wrapper.userData = {
        isKatana: true,
        isHd: 'katana',
        rightHanded: true,
        oneHanded: true,
        ownViewRig: true,
        isRifle: false,
        body,
        katanaGroup: body,
        edgeGlowMesh,
    };
    return wrapper;
}

const FIST_SCALE = 1.0;
