// 弾の速さ(m/秒)。基本的な銃(爆発系・クロスボウ・投げ物以外)は旧値の約1.6倍
// (旧: glock95 ar125 burst140 sniper300 shotgun72 uzi90 gunblade300)。
// revolver・wildcat はここに無いので glock の値を使う
const BULLET_CONFIG = {
    glock: { speed: 150, gravity: -3.6, range: 110, tracerLen: 1.5, tracerRadius: 0.022, color: 0xffa62b },
    ar: { speed: 200, gravity: -3.0, range: 150, tracerLen: 2.1, tracerRadius: 0.024, color: 0xffb733 },
    burst: { speed: 225, gravity: -2.6, range: 170, tracerLen: 2.2, tracerRadius: 0.024, color: 0xff7a33 },
    dmr: { speed: 300, gravity: -2.2, range: 240, tracerLen: 3.0, tracerRadius: 0.026, color: 0xffc94d },
    sniper: {
        speed: 3000,
        gravity: -1.8,
        range: 320,
        tracerLen: 4.2,
        tracerRadius: 0.03,
        color: 0xffd24a,
        streak: 0.16,
    }, // ほぼ即着(100mで約0.03秒)。1コマで50m進むので、線は bulletStreak が残す
    shotgun: { speed: 115, gravity: -5.2, range: 55, tracerLen: 0.9, tracerRadius: 0.018, color: 0xff8c1f },
    crossbow: {
        speed: 84,
        gravity: -4.5,
        range: 220,
        tracerLen: 0.9,
        tracerRadius: 0.03,
        color: 0x9fe23a,
        boltModel: true,
    },
    uzi: { speed: 145, gravity: -3.6, range: 100, tracerLen: 1.3, tracerRadius: 0.02, color: 0xffa62b },

    gunblade: { speed: 480, gravity: -1.8, range: 320, tracerLen: 4.2, tracerRadius: 0.03, color: 0xffd24a },
    gunbladeShot: { speed: 480, gravity: -1.8, range: 320, tracerLen: 4.2, tracerRadius: 0.03, color: 0xffd24a },
    lanceThrow: {
        speed: 34,
        gravity: -8,
        range: 70,
        tracerLen: 1.76,
        tracerRadius: 0.02,
        color: 0xc58a52,
        lanceModel: true,
    },
    dagger: {
        speed: 24,
        gravity: -7.5,
        range: 70,
        tracerLen: 0.46,
        tracerRadius: 0.02,
        color: 0xc9d0de,
        daggerModel: true,
    },
};
const BULLET_FALLBACK = BULLET_CONFIG.glock;
function bulletConfigOf(weaponKind) {
    return BULLET_CONFIG[weaponKind] || BULLET_FALLBACK;
}

let adsBlend = 0;
const WEAPON_SPREAD = {
    glock: {
        base: 0.007,
        move: 0.017,
        run: 0.026,
        air: 0.055,
        crouch: 0.65,
        ads: 0.22,
        bloom: 0.007,
        bloomMax: 0.048,
        recover: 0.13,
    },

    ar: {
        base: 0.004,
        move: 0.012,
        run: 0.018,
        air: 0.035,
        crouch: 0.6,
        ads: 0.2,
        bloom: 0.004,
        bloomMax: 0.04,
        recover: 0.25,
    },

    burst: {
        base: 0.0065,
        move: 0.02,
        run: 0.032,
        air: 0.06,
        crouch: 0.6,
        ads: 0.154,
        bloom: 0.004,
        bloomMax: 0.012,
        recover: 0.25,
    },
    dmr: {
        base: 0.0025,
        move: 0.022,
        run: 0.036,
        air: 0.07,
        crouch: 0.5,
        ads: 0.12,
        bloom: 0.012,
        bloomMax: 0.04,
        recover: 0.35,
    },

    sniper: {
        base: 0.004,
        move: 0.045,
        run: 0.07,
        air: 0.11,
        crouch: 0.45,
        ads: 0.15,
        bloom: 0.03,
        bloomMax: 0.09,
        recover: 0.55,
    },

    shotgun: {
        base: 0.01,
        move: 0.022,
        run: 0.03,
        air: 0.05,
        crouch: 0.7,
        ads: 0.35,
        bloom: 0.01,
        bloomMax: 0.04,
        recover: 0.35,
    },

    revolver: {
        base: 0.00873,
        move: 0.02,
        run: 0.03,
        air: 0.055,
        crouch: 0.7,
        ads: 1.0,
        bloom: 0,
        bloomMax: 0,
        recover: 1,
    },

    wildcat: {
        base: 0.03,
        move: 0.018,
        run: 0.028,
        air: 0.05,
        crouch: 0.75,
        ads: 0.5,
        bloom: 0.004,
        bloomMax: 0.02,
        recover: 0.2,
    },

    crossbow: {
        base: 0.004,
        move: 0.03,
        run: 0.05,
        air: 0.09,
        crouch: 0.6,
        ads: 0.15,
        bloom: 0,
        bloomMax: 0,
        recover: 1,
    },

    uzi: {
        base: 0.01222,
        move: 0.02,
        run: 0.03,
        air: 0.055,
        crouch: 0.7,
        ads: 0.5,
        bloom: 0.006,
        bloomMax: 0.045,
        recover: 0.25,
    },

    exogun: { base: 0.011, move: 0, run: 0, air: 0, crouch: 1, ads: 1.0, bloom: 0, bloomMax: 0, recover: 1 },
    erifle: { base: 0, move: 0, run: 0, air: 0, crouch: 1, ads: 1, bloom: 0, bloomMax: 0, recover: 1 },

    epistol: { base: 0, move: 0, run: 0, air: 0, crouch: 1, ads: 1, bloom: 0, bloomMax: 0, recover: 1 },

    gunbladeShot: {
        base: 0.004,
        move: 0.02,
        run: 0.032,
        air: 0.06,
        crouch: 0.6,
        ads: 1.0,
        bloom: 0,
        bloomMax: 0,
        recover: 1,
    },
    dagger: {
        base: 0.004,
        move: 0.014,
        run: 0.022,
        air: 0.04,
        crouch: 0.7,
        ads: 1.0,
        bloom: 0,
        bloomMax: 0,
        recover: 1,
    },
};
const SPREAD_FALLBACK = WEAPON_SPREAD.glock;
function spreadConfigOf(weaponKind) {
    return WEAPON_SPREAD[weaponKind] || SPREAD_FALLBACK;
}

const weaponBloom = {
    glock: 0,
    ar: 0,
    burst: 0,
    dmr: 0,
    sniper: 0,
    shotgun: 0,
    revolver: 0,
    wildcat: 0,
    crossbow: 0,
    uzi: 0,
    exogun: 0,
    erifle: 0,
};
function updateWeaponBloom(delta) {
    for (const k in weaponBloom) {
        if (weaponBloom[k] <= 0) continue;
        const cfg = spreadConfigOf(k);

        weaponBloom[k] = Math.max(0, weaponBloom[k] - (cfg.bloomMax / Math.max(0.01, cfg.recover)) * delta);
    }
}

function currentSpreadAngle(weaponKind) {
    if (adminState.nospread) return 0;
    const cfg = spreadConfigOf(weaponKind);
    let a = cfg.base;

    const moving = Math.abs(state.moveForward) > 0.01 || Math.abs(state.moveRight) > 0.01;
    if (moving) a += state.isRunning || state.sliding ? cfg.run : cfg.move;
    if (!state.onGround) a += cfg.air;
    a += weaponBloom[weaponKind] || 0;
    if (state.crouching) a *= cfg.crouch;

    if (adsBlend > 0) a *= 1 + (cfg.ads - 1) * adsBlend;
    return Math.max(0, a);
}

function addWeaponBloom(weaponKind) {
    const cfg = spreadConfigOf(weaponKind);
    weaponBloom[weaponKind] = Math.min(cfg.bloomMax, (weaponBloom[weaponKind] || 0) + cfg.bloom);
}

function applySpreadToDir(forward, spread) {
    if (!(spread > 0)) return forward.clone();
    const worldUp = Math.abs(forward.y) > 0.99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(forward, worldUp).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward).normalize();
    const a = Math.sqrt(Math.random()) * spread;
    const rot = Math.random() * Math.PI * 2;
    return forward
        .clone()
        .add(right.multiplyScalar(Math.sin(a) * Math.cos(rot)))
        .add(up.multiplyScalar(Math.sin(a) * Math.sin(rot)))
        .normalize();
}

function currentAimForward() {
    return new THREE.Vector3(
        Math.sin(state.yaw) * Math.cos(state.pitch),
        Math.sin(state.pitch),
        Math.cos(state.yaw) * Math.cos(state.pitch)
    );
}

const bullets = [];

const BULLET_TRACER_GEO = new THREE.CylinderGeometry(1, 0.22, 1, 6, 1, true);

const CROSSBOW_BOLT_LEN = 0.9;
const CROSSBOW_BOLT_PARTS = (() => {
    const green = new THREE.MeshStandardMaterial({
        color: 0x86c23a,
        emissive: 0x2c5a0c,
        emissiveIntensity: 0.7,
        roughness: 0.45,
        metalness: 0.2,
    });
    const orange = new THREE.MeshStandardMaterial({
        color: 0xe0892a,
        emissive: 0x6a3208,
        emissiveIntensity: 0.8,
        roughness: 0.5,
    });
    const black = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.5, metalness: 0.3 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x55595f, roughness: 0.4, metalness: 0.4 });
    const shaft = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.6 });
    const trail = new THREE.MeshBasicMaterial({
        color: 0x9fe23a,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
    });
    return { green, orange, black, steel, shaft, trail, bar: new THREE.BoxGeometry(1, 1, 1) };
})();
function buildCrossbowBoltTracer() {
    const P = CROSSBOW_BOLT_PARTS;
    const root = new THREE.Group();
    const half = CROSSBOW_BOLT_LEN / 2;

    const shaftLen = 0.55;
    const shaftMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, shaftLen, 8), P.shaft);
    shaftMesh.position.y = -half + shaftLen / 2;
    root.add(shaftMesh);

    let y = -half + shaftLen;
    const rings = [
        [0.02, 0.022, 0.035, P.black],
        [0.026, 0.026, 0.018, P.steel],
        [0.022, 0.018, 0.04, P.black],
        [0.012, 0.016, 0.02, P.black],
    ];
    for (const [rTop, rBot, h, m] of rings) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 10), m);
        c.position.y = y + h / 2;
        y += h;
        root.add(c);
    }

    const baseY = y - 0.005,
        L = half - baseY,
        W = 0.054,
        t = 0.009;
    const bar = (blade, ax, ay, bx, by, mat, thick) => {
        const dx = bx - ax,
            dy = by - ay,
            len = Math.hypot(dx, dy);
        const m = new THREE.Mesh(P.bar, mat);
        m.scale.set(thick || t, len + (thick || t) * 0.6, (thick || t) * 0.7);
        m.position.set((ax + bx) / 2, baseY + (ay + by) / 2, 0);
        m.rotation.z = Math.atan2(-dx, dy);
        blade.add(m);
    };
    for (const rotY of [0, Math.PI / 2]) {
        const blade = new THREE.Group();
        blade.rotation.y = rotY;
        for (const s of [-1, 1]) {
            bar(blade, 0, L, s * W, L * 0.24);
            bar(blade, s * W, L * 0.24, s * W * 1.08, L * 0.02);
            bar(blade, s * W * 0.95, L * 0.22, s * 0.012, 0.0);
            bar(blade, 0, L * 0.62, s * W * 0.55, L * 0.4);
            bar(blade, s * W * 0.55, L * 0.4, s * W * 0.72, L * 0.24);
            bar(blade, s * W * 0.72, L * 0.24, s * W * 0.1, L * 0.24);

            const tip = new THREE.Mesh(P.bar, P.orange);
            tip.scale.set(0.022, 0.016, 0.012);
            tip.position.set(s * W * 1.06, baseY + L * 0.03, 0);
            tip.rotation.z = s * 0.35;
            blade.add(tip);
        }
        bar(blade, 0, 0, 0, L * 0.92, P.green, 0.011);
        root.add(blade);
    }

    root.traverse((o) => {
        if (o.isMesh && o.geometry === P.bar && o.material !== P.orange) o.material = P.green;
    });

    const trail = new THREE.Mesh(BULLET_TRACER_GEO, P.trail);
    trail.scale.set(0.02, 0.8, 0.02);
    trail.position.y = -half - 0.4 + 0.1;
    root.add(trail);
    root.userData.tracerLen = CROSSBOW_BOLT_LEN;
    return root;
}

function createBulletTracer(cfg) {
    if (cfg.boltModel) return buildCrossbowBoltTracer();
    if (cfg.daggerModel) return buildDaggerTracer();
    if (cfg.lanceModel) return buildLanceTracer();
    const mat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity || 0.72,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: cfg.solid ? THREE.NormalBlending : THREE.AdditiveBlending,
        fog: !cfg.solid,
    });
    const mesh = new THREE.Mesh(BULLET_TRACER_GEO, mat);
    mesh.scale.set(cfg.tracerRadius, cfg.tracerLen, cfg.tracerRadius);
    return mesh;
}

function spawnBullet(origin, dir, weaponKind, isLocalOwner, ownerId, pellets, pelletGroup) {
    const cfg = bulletConfigOf(weaponKind);
    const tracer = createBulletTracer(cfg);
    tracer.position.copy(origin);
    tracer.visible = false; // 1コマ目は出さない(銃口を真ん中にして描かれるため)
    tracer.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    scene.add(tracer);
    bullets.push({
        pos: origin.clone(),
        prev: origin.clone(),
        org: origin.clone(),
        vel: dir.clone().multiplyScalar(cfg.speed),
        gravity: cfg.gravity,
        traveled: 0,
        range: cfg.range,
        weaponKind,
        isLocalOwner,
        ownerId,
        pellets: pellets || 1,
        pelletGroup: pelletGroup || null,
        tracer,
        mode: gameMode,
    });
}

function findBulletHit(from, to, weaponKind) {
    const seg = to.clone().sub(from);
    const dist = seg.length();
    if (dist < 1e-6) return null;
    const dir = seg.multiplyScalar(1 / dist);
    raycaster.set(from, dir);
    raycaster.far = dist;

    const hitMeshes = dummyHitMeshes.concat(remoteHitMeshes);
    const leniency = weaponKind ? AIM_LENIENCY_BY_WEAPON[weaponKind] : undefined;
    const scaled = [];
    if (leniency && leniency !== 1.0) {
        for (const m of hitMeshes) {
            scaled.push({ mesh: m, prevScale: m.scale.clone() });
            m.scale.multiplyScalar(leniency);
            m.updateMatrixWorld(true);
        }
    }
    const targetHits = raycaster.intersectObjects(hitMeshes, false);
    const wallHits = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.far = Infinity;
    for (const { mesh, prevScale } of scaled) {
        mesh.scale.copy(prevScale);
        mesh.updateMatrixWorld(true);
    }
    const wallDist = wallHits.length > 0 ? wallHits[0].distance : Infinity;

    for (const hit of targetHits) {
        if (hit.distance >= wallDist) break;
        if (hit.object.userData.remoteId) {
            const entry = remotePlayers[hit.object.userData.remoteId];
            if (!entry || entry.isDown) continue;
            if (entry.remoteGameMode !== gameMode) continue;
            if (isTeammate(hit.object.userData.remoteId)) continue;
            return {
                kind: 'player',
                remoteId: hit.object.userData.remoteId,
                part: hit.object.userData.hitPart,
                distance: hit.distance,
                point: hit.point,
            };
        }
        const dummy = hit.object.userData.dummyRoot;
        if (!dummy || dummy.userData.respawnTimer > 0) continue;
        return { kind: 'dummy', dummy, part: hit.object.userData.hitPart, distance: hit.distance, point: hit.point };
    }
    if (wallHits.length > 0) {
        return {
            kind: 'wall',
            distance: wallDist,
            point: wallHits[0].point,
            normal: wallHits[0].face ? wallHits[0].face.normal : null,
            face: wallHits[0].face,
            object: wallHits[0].object,
        };
    }
    return null;
}
