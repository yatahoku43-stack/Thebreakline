const FX_POOL_CAPACITY = 3000;
const FX_RENDER_ORDER = { ring: 0, fire: 1, flame: 1, spark: 1, smoke: 2 };
const fxParticles = [];
const fxSharedGeo = new THREE.SphereGeometry(1, 8, 6);
const fxPools = {};
function getFxPool(kind) {
    let pool = fxPools[kind];
    if (pool) return pool;
    const geo = fxSharedGeo.clone();
    const opacityAttr = new THREE.InstancedBufferAttribute(new Float32Array(FX_POOL_CAPACITY), 1);
    opacityAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('instanceOpacity', opacityAttr);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false });
    mat.onBeforeCompile = (shader) => {
        shader.vertexShader =
            'attribute float instanceOpacity;\nvarying float vInstanceOpacity;\n' +
            shader.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\n\tvInstanceOpacity = instanceOpacity;'
            );
        shader.fragmentShader =
            'varying float vInstanceOpacity;\n' +
            shader.fragmentShader.replace(
                'vec4 diffuseColor = vec4( diffuse, opacity );',
                'vec4 diffuseColor = vec4( diffuse, opacity * vInstanceOpacity );'
            );
    };
    const mesh = new THREE.InstancedMesh(geo, mat, FX_POOL_CAPACITY);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, new THREE.Color(0xffffff));
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;

    mesh.renderOrder = FX_RENDER_ORDER[kind] !== undefined ? FX_RENDER_ORDER[kind] : 1;
    scene.add(mesh);
    pool = fxPools[kind] = { mesh, opacityAttr, items: [] };
    return pool;
}

function fxSpawn(kind, pos, vel, life, size, color, opts) {
    const pool = getFxPool(kind);
    if (pool.items.length >= FX_POOL_CAPACITY) {
        const oldest = pool.items.shift();
        const gi = fxParticles.indexOf(oldest);
        if (gi >= 0) fxParticles.splice(gi, 1);
    }
    const f = Object.assign(
        {
            kind,
            pos: pos.clone(),
            vel: vel.clone(),
            life,
            maxLife: life,
            size,
            color: new THREE.Color(color),
            grow: 1,
            drag: 0,
            gravity: 0,
            fade: 1,
            opacity: 0.95,
        },
        opts || {}
    );
    pool.items.push(f);
    fxParticles.push(f);
}
const _fxMat = new THREE.Matrix4(),
    _fxScale = new THREE.Vector3(),
    _fxQuat = new THREE.Quaternion(),
    _fxCamPos = new THREE.Vector3();
function updateFxParticles(delta) {
    for (let i = fxParticles.length - 1; i >= 0; i--) {
        const f = fxParticles[i];
        f.life -= delta;
        if (f.life <= 0) {
            f.dead = true;
            fxParticles.splice(i, 1);
            continue;
        }
        const t = 1 - f.life / f.maxLife;
        f.vel.multiplyScalar(Math.max(0, 1 - f.drag * delta));
        f.vel.y += f.gravity * delta;
        f.pos.addScaledVector(f.vel, delta);
        f.opacity = Math.max(0, (1 - t) * f.fade);
        f.t = t;
    }

    camera.getWorldPosition(_fxCamPos);
    for (const kind in fxPools) {
        const pool = fxPools[kind];
        if (pool.items.some((f) => f.dead)) pool.items = pool.items.filter((f) => !f.dead);
        const items = pool.items;

        if (kind === 'smoke' && items.length > 1) {
            for (const f of items) f._d = f.pos.distanceToSquared(_fxCamPos);
            items.sort((a, b) => b._d - a._d);
        }
        const mesh = pool.mesh,
            op = pool.opacityAttr.array;
        for (let i = 0; i < items.length; i++) {
            const f = items[i];
            const k = f.size * (1 + (f.grow - 1) * (f.t || 0));
            if (f.kind === 'ring') _fxScale.set(k, f.size * 0.08, k);
            else _fxScale.set(k, k, k);
            _fxMat.compose(f.pos, _fxQuat, _fxScale);
            mesh.setMatrixAt(i, _fxMat);
            mesh.setColorAt(i, f.color);
            op[i] = f.opacity;
        }
        mesh.count = items.length;
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
        pool.opacityAttr.needsUpdate = true;
    }
}

function clearAllFxParticles() {
    fxParticles.length = 0;
    for (const kind in fxPools) {
        fxPools[kind].items = [];
        fxPools[kind].mesh.count = 0;
    }
}
