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
const KATANA_SCALE = 0.8;
const KATANA_ARM_STRETCH = 1.0;
const KATANA_GRIP_Y = 0.15;
const KATANA_COLORS = {
    bladeSpine: 0x8c81aa,
    bladeShinogi: 0xc4bdda,
    bladeEdge: 0xefebf7,
    tsubaDark: 0x131722,
    tsukaDark: 0x131722,
    tsukamakiWhite: 0xf2f0f7,
    habakiMetal: 0xaaa2be,
};

function createKatanaBladeGeometry() {
    const geom = new THREE.BufferGeometry();
    const numSegments = 90;
    const kCurve = 0.17;
    const length = 0.88;
    const kissakiStart = 0.74;
    const baseWidth = 0.076;
    const baseThickness = 0.022;

    const positions = [],
        normals = [],
        colors = [];
    const colSpine = new THREE.Color(KATANA_COLORS.bladeSpine);
    const colShinogi = new THREE.Color(KATANA_COLORS.bladeShinogi);
    const colEdge = new THREE.Color(KATANA_COLORS.bladeEdge);

    function getCurveInfo(y) {
        const x = kCurve * y * y;
        const dxdy = 2 * kCurve * y;
        const ty = 1 / Math.sqrt(1 + dxdy * dxdy);
        const tx = dxdy * ty;
        return { pos: new THREE.Vector3(x, y, 0), normal: new THREE.Vector3(ty, -tx, 0) };
    }

    const rings = [];
    for (let i = 0; i <= numSegments; i++) {
        const progress = i / numSegments;
        const y = progress * length;
        const info = getCurveInfo(y);
        let w = baseWidth * (1 - 0.22 * progress);
        let t = baseThickness * (1 - 0.38 * progress);
        let edgeShift = 0;
        if (y > kissakiStart) {
            const kProgress = (y - kissakiStart) / (length - kissakiStart);
            edgeShift = kProgress * w * 0.96;
            w = w * (1 - kProgress * 0.18);
            t = t * (1 - kProgress * 0.92);
        }
        const profile = [
            { L: -w * 0.5 + edgeShift, Z: 0, color: colEdge },
            { L: -w * 0.05 + edgeShift * 0.5, Z: t * 0.5, color: colShinogi },
            { L: w * 0.44, Z: t * 0.25, color: colSpine },
            { L: w * 0.5, Z: 0, color: colSpine },
            { L: w * 0.44, Z: -t * 0.25, color: colSpine },
            { L: -w * 0.05 + edgeShift * 0.5, Z: -t * 0.5, color: colShinogi },
        ];
        rings.push(
            profile.map((pf) => {
                const pt = info.pos.clone().addScaledVector(info.normal, pf.L);
                pt.z = pf.Z;
                return { pos: pt, color: pf.color };
            })
        );
    }

    const ringNormals = [];
    for (let i = 0; i <= numSegments; i++) {
        const stripNorms = [];
        for (let j = 0; j < 6; j++) {
            const jNext = (j + 1) % 6;
            const vProf = new THREE.Vector3().subVectors(rings[i][jNext].pos, rings[i][j].pos);
            let vLen;
            if (i === 0) vLen = new THREE.Vector3().subVectors(rings[1][j].pos, rings[0][j].pos);
            else if (i === numSegments)
                vLen = new THREE.Vector3().subVectors(rings[numSegments][j].pos, rings[numSegments - 1][j].pos);
            else vLen = new THREE.Vector3().subVectors(rings[i + 1][j].pos, rings[i - 1][j].pos);
            stripNorms.push(new THREE.Vector3().crossVectors(vLen, vProf).normalize());
        }
        ringNormals.push(stripNorms);
    }

    for (let i = 0; i < numSegments; i++) {
        for (let j = 0; j < 6; j++) {
            const jNext = (j + 1) % 6;
            const pA1 = rings[i][j].pos,
                pA2 = rings[i][jNext].pos;
            const pB1 = rings[i + 1][j].pos,
                pB2 = rings[i + 1][jNext].pos;
            const cA1 = rings[i][j].color,
                cA2 = rings[i][jNext].color;
            const cB1 = rings[i + 1][j].color,
                cB2 = rings[i + 1][jNext].color;
            const nA = ringNormals[i][j],
                nB = ringNormals[i + 1][j];
            positions.push(pA1.x, pA1.y, pA1.z, pA2.x, pA2.y, pA2.z, pB1.x, pB1.y, pB1.z);
            normals.push(nA.x, nA.y, nA.z, nA.x, nA.y, nA.z, nB.x, nB.y, nB.z);
            colors.push(cA1.r, cA1.g, cA1.b, cA2.r, cA2.g, cA2.b, cB1.r, cB1.g, cB1.b);
            positions.push(pA2.x, pA2.y, pA2.z, pB2.x, pB2.y, pB2.z, pB1.x, pB1.y, pB1.z);
            normals.push(nA.x, nA.y, nA.z, nB.x, nB.y, nB.z, nB.x, nB.y, nB.z);
            colors.push(cA2.r, cA2.g, cA2.b, cB2.r, cB2.g, cB2.b, cB1.r, cB1.g, cB1.b);
        }
    }

    const baseCenter = rings[0][3].pos.clone().add(rings[0][0].pos).multiplyScalar(0.5);
    for (let j = 0; j < 6; j++) {
        const jNext = (j + 1) % 6;
        const p1 = rings[0][j].pos,
            p2 = rings[0][jNext].pos;
        positions.push(baseCenter.x, baseCenter.y, baseCenter.z, p2.x, p2.y, p2.z, p1.x, p1.y, p1.z);
        normals.push(0, -1, 0, 0, -1, 0, 0, -1, 0);
        colors.push(
            rings[0][j].color.r,
            rings[0][j].color.g,
            rings[0][j].color.b,
            rings[0][jNext].color.r,
            rings[0][jNext].color.g,
            rings[0][jNext].color.b,
            rings[0][j].color.r,
            rings[0][j].color.g,
            rings[0][j].color.b
        );
    }

    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return geom;
}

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

const KATANA_BLADE_EDGE_CURVE = (() => {
    const kCurve = 0.17,
        length = 0.88,
        kissakiStart = 0.74,
        baseWidth = 0.076;

    const LIFT = 0.14;
    return function bladeEdgePointAt(progress) {
        const y = progress * length;
        const x = kCurve * y * y;
        const dxdy = 2 * kCurve * y;
        const ty = 1 / Math.sqrt(1 + dxdy * dxdy);
        const tx = dxdy * ty;
        let w = baseWidth * (1 - 0.22 * progress);
        let edgeShift = 0;
        if (y > kissakiStart) {
            const kProgress = (y - kissakiStart) / (length - kissakiStart);
            edgeShift = kProgress * w * 0.96;
            w = w * (1 - kProgress * 0.18);
        }
        const L = -w * 0.5 + edgeShift - LIFT;
        return new THREE.Vector3(x + tx * L, y - ty * L, 0.002);
    };
})();

const KATANA_EDGE_GLOW_BASE_SIZE = 0.18;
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

function createKatanaTsubaMesh() {
    const shape = new THREE.Shape();
    const steps = 32;
    for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const x = Math.cos(theta) * 0.056,
            z = Math.sin(theta) * 0.046;
        if (i === 0) shape.moveTo(x, z);
        else shape.lineTo(x, z);
    }
    const geom = new THREE.ExtrudeGeometry(shape, {
        steps: 1,
        depth: 0.016,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.003,
        bevelOffset: 0,
        bevelSegments: 3,
    });
    geom.rotateX(Math.PI / 2);
    geom.center();
    const mesh = new THREE.Mesh(
        geom,
        new THREE.MeshStandardMaterial({
            color: KATANA_COLORS.tsubaDark,
            roughness: 0.55,
            metalness: 0.15,
        })
    );
    mesh.castShadow = true;
    return mesh;
}

function createKatanaTsukaGroup() {
    const group = new THREE.Group();
    const handleLength = 0.28;
    const kCurve = 0.17;
    const segments = 40;
    const numRingPts = 20;
    const posArr = [],
        normArr = [];
    const rings = [];
    for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const y = -t * handleLength;
        const x = kCurve * y * y;
        const rx = 0.0215 * (1 - 0.1 * t),
            rz = 0.0155 * (1 - 0.1 * t);
        const angle = Math.atan(2 * kCurve * y);
        const ring = [];
        for (let j = 0; j < numRingPts; j++) {
            const phi = (j / numRingPts) * Math.PI * 2;
            const lx = Math.cos(phi) * rx,
                lz = Math.sin(phi) * rz;
            ring.push(new THREE.Vector3(x + lx * Math.cos(angle), y + lx * Math.sin(angle), lz));
        }
        rings.push(ring);
    }
    for (let i = 0; i < segments; i++) {
        for (let j = 0; j < numRingPts; j++) {
            const jN = (j + 1) % numRingPts;
            const p1 = rings[i][j],
                p2 = rings[i][jN],
                p3 = rings[i + 1][jN],
                p4 = rings[i + 1][j];
            const n1 = new THREE.Vector3().subVectors(p2, p1).cross(new THREE.Vector3().subVectors(p3, p1)).normalize();
            posArr.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z);
            normArr.push(n1.x, n1.y, n1.z, n1.x, n1.y, n1.z, n1.x, n1.y, n1.z);
            const n2 = new THREE.Vector3().subVectors(p3, p1).cross(new THREE.Vector3().subVectors(p4, p1)).normalize();
            posArr.push(p1.x, p1.y, p1.z, p3.x, p3.y, p3.z, p4.x, p4.y, p4.z);
            normArr.push(n2.x, n2.y, n2.z, n2.x, n2.y, n2.z, n2.x, n2.y, n2.z);
        }
    }
    const handleGeom = new THREE.BufferGeometry();
    handleGeom.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    handleGeom.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
    const handleMat = new THREE.MeshStandardMaterial({
        color: KATANA_COLORS.tsukaDark,
        roughness: 0.6,
        metalness: 0.1,
    });
    const handleMesh = new THREE.Mesh(handleGeom, handleMat);
    handleMesh.castShadow = true;
    group.add(handleMesh);

    const endY = -handleLength;
    const capGeom = new THREE.SphereGeometry(0.018, 20, 16);
    capGeom.scale(1.0, 0.7, 0.8);
    const capMesh = new THREE.Mesh(capGeom, handleMat);
    capMesh.position.set(kCurve * endY * endY, endY - 0.005, 0);
    capMesh.castShadow = true;
    group.add(capMesh);

    const diamondMat = new THREE.MeshStandardMaterial({
        color: KATANA_COLORS.tsukamakiWhite,
        roughness: 0.35,
        metalness: 0.05,
    });
    const dShape = new THREE.Shape();
    dShape.moveTo(0, 0.0115);
    dShape.lineTo(0.0065, 0);
    dShape.lineTo(0, -0.0115);
    dShape.lineTo(-0.0065, 0);
    dShape.closePath();
    const dExtrude = new THREE.ExtrudeGeometry(dShape, {
        depth: 0.003,
        bevelEnabled: true,
        bevelThickness: 0.001,
        bevelSize: 0.001,
        bevelSegments: 2,
    });
    dExtrude.center();
    for (let k = 0; k < 5; k++) {
        const dy = -((k + 0.82) / 5.5) * handleLength;
        const dx = kCurve * dy * dy;
        const rotAngle = Math.atan(2 * kCurve * dy);
        for (const side of [0.0142, -0.0142]) {
            const dia = new THREE.Mesh(dExtrude, diamondMat);
            dia.position.set(dx + 0.008, dy, side);
            dia.rotation.z = rotAngle;
            dia.castShadow = true;
            group.add(dia);
        }
    }
    return group;
}

function createKatanaHabakiMesh() {
    const shape = new THREE.Shape();
    shape.moveTo(-0.019, -0.011);
    shape.lineTo(0.019, -0.011);
    shape.lineTo(0.019, 0.011);
    shape.lineTo(-0.019, 0.011);
    shape.closePath();
    const geom = new THREE.ExtrudeGeometry(shape, {
        depth: 0.024,
        bevelEnabled: true,
        bevelThickness: 0.002,
        bevelSize: 0.002,
        bevelSegments: 2,
    });
    geom.center();
    const mesh = new THREE.Mesh(
        geom,
        new THREE.MeshStandardMaterial({
            color: KATANA_COLORS.habakiMetal,
            roughness: 0.35,
            metalness: 0.4,
        })
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(0.002, 0.012, 0);
    mesh.castShadow = true;
    return mesh;
}

function buildKatanaModel() {
    const wrapper = new THREE.Group();

    const katana = new THREE.Group();

    const bladeMesh = new THREE.Mesh(
        createKatanaBladeGeometry(),
        new THREE.MeshStandardMaterial({
            vertexColors: true,
            roughness: 0.3,
            metalness: 0.12,
            emissive: 0x3a3750,
            emissiveIntensity: 1.0,
        })
    );
    bladeMesh.castShadow = true;
    katana.add(bladeMesh);

    const edgeGlowMesh = createKatanaEdgeGlowMesh();
    katana.add(edgeGlowMesh);
    katana.add(createKatanaHabakiMesh());
    katana.add(createKatanaTsubaMesh());
    katana.add(createKatanaTsukaGroup());

    katana.position.y = KATANA_GRIP_Y;

    const tilt = new THREE.Group();
    tilt.add(katana);
    tilt.rotation.x = Math.PI / 2;
    tilt.rotation.z = 0;
    wrapper.add(tilt);
    wrapper.scale.setScalar(KATANA_SCALE);

    wrapper.userData = {
        isKnife: false,
        isSickle: false,
        isKatana: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        oneHanded: true,
        rightHanded: true,
        katanaGroup: katana,
        katanaTilt: tilt,
        bladeMesh,
        edgeGlowMesh,
    };
    return wrapper;
}

const FIST_SCALE = 1.0;
