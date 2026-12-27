const BURST = {
    shots: 3,
    shotInterval: 0.065,
    burstDelay: 0.32,
    magSize: 24,
    equipDuration: 0.9,
};
const BURST_FALLOFF = { start: 6, end: 25, minDamage: 7 };
const BURST_GRIP_BACK_TRIM = 0.06;
const BURST_GRIP_CUT = 0.22;

const BURST_GEO = {
    rearZ: -0.42,
    boreY: 0.17,
    muzzleZ: 1.42,
    rearSightZ: -0.2,
    frontSightZ: 0.9,
};

const BURST_MAG_SEG = { len: 0.13, angles: [0.05, 0.13, 0.21, 0.29, 0.37] };
const BURST_COLORS = { body: 0x1c2436, panel: 0x131824, edge: 0x252e40, rivet: 0x7384a3, hole: 0x05070b };
function isArFamilyKey(k) {
    return k === 'ar' || k === 'burst' || k === 'dmr';
}

function addBurstMagazineParts(group, bodyMat, grooveMat, edgeMat) {
    const L = BURST_MAG_SEG.len;
    let y = 0,
        z = 0;
    let last = null;
    for (const a of BURST_MAG_SEG.angles) {
        const dy = -Math.cos(a) * L,
            dz = Math.sin(a) * L;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(0.17, L + 0.012, 0.27), bodyMat);
        seg.position.set(0, y + dy / 2, z + dz / 2);
        seg.rotation.x = -a;
        seg.castShadow = true;
        group.add(seg);

        for (const sx of [-1, 1])
            for (const oz of [-0.055, 0.055]) {
                const gr = new THREE.Mesh(new THREE.BoxGeometry(0.006, L + 0.012, 0.022), grooveMat);
                gr.position.set(sx * 0.086, 0, oz);
                seg.add(gr);
            }
        y += dy;
        z += dz;
        last = seg;
    }

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.035, 0.3), edgeMat);
    base.position.set(0, -L / 2 - 0.012, 0.005);
    last.add(base);
    return group;
}

function buildBurstRifleModel() {
    const w = buildARModel();
    const ud = w.userData;
    const G = BURST_GEO;
    const C = BURST_COLORS;
    const bodyMat = new THREE.MeshStandardMaterial({ color: C.body, roughness: 0.62, metalness: 0.15 });
    const panelMat = new THREE.MeshStandardMaterial({ color: C.panel, roughness: 0.7, metalness: 0.1 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: C.edge, roughness: 0.55, metalness: 0.2 });
    const rivetMat = new THREE.MeshStandardMaterial({ color: C.rivet, roughness: 0.4, metalness: 0.3 });
    const holeMat = new THREE.MeshBasicMaterial({ color: C.hole });
    const add = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        parent.add(m);
        return m;
    };
    const box = (parent, mat, wx, hy, dz, x, y, z) => add(parent, new THREE.BoxGeometry(wx, hy, dz), mat, x, y, z);

    const rivetGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6);
    rivetGeo.rotateZ(Math.PI / 2);
    const rivet = (parent, x, y, z) => add(parent, rivetGeo, rivetMat, x, y, z);
    const rivetPair = (parent, halfW, y, z) => {
        rivet(parent, halfW + 0.005, y, z);
        rivet(parent, -halfW - 0.005, y, z);
    };

    const sidePanel = (parent, mat, halfW, z0, z1, y0, y1, slant) => {
        const sh = new THREE.Shape();
        sh.moveTo(z0, y0);
        sh.lineTo(z1 - slant, y0);
        sh.lineTo(z1, (y0 + y1) / 2);
        sh.lineTo(z1 - slant, y1);
        sh.lineTo(z0, y1);
        sh.lineTo(z0 + slant, (y0 + y1) / 2);
        sh.lineTo(z0, y0);
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false });
        geo.rotateY(-Math.PI / 2);
        add(parent, geo, mat, halfW + 0.012, 0, 0);
        const geo2 = geo.clone();
        geo2.translate(0.012, 0, 0);
        add(parent, geo2, mat, -halfW - 0.012, 0, 0);
    };

    const keep = new Set([ud.muzzleFlashMesh, ...ud.smokeParticles]);
    for (const grp of [ud.upperGroup, ud.barrelGroup, ud.sightsGroup]) {
        for (const m of grp.children.slice()) if (!keep.has(m)) grp.remove(m);
    }
    for (const m of ud.magazineGroup.children.slice()) {
        if (m.material !== ud.brassMat && m.material !== ud.tipMat) ud.magazineGroup.remove(m);
    }
    ud.stockGroup.visible = false;

    ud.lowerGroup.traverse((m) => {
        if (m.isMesh) m.material = m === ud.selectorLever ? edgeMat : bodyMat;
    });
    ud.boltGroup.traverse((m) => {
        if (m.isMesh) m.material = panelMat;
    });

    const gripMeshes = [];
    ud.lowerGroup.traverse((m) => {
        if (!m.isMesh || m.geometry.type !== 'BoxGeometry') return;
        const P = m.geometry.parameters;
        if (Math.abs(P.height - 0.42) < 0.001 && Math.abs(P.width - 0.16) < 0.001) gripMeshes.push(m);
    });
    for (const m of gripMeshes) {
        const P = m.geometry.parameters;
        const g2 = new THREE.BoxGeometry(P.width, P.height - BURST_GRIP_CUT, P.depth - BURST_GRIP_BACK_TRIM);
        g2.translate(0, BURST_GRIP_CUT / 2, BURST_GRIP_BACK_TRIM / 2);
        m.geometry = g2;
    }
    const U = ud.upperGroup;

    box(U, bodyMat, 0.2, 0.28, 0.12, 0, 0.14, G.rearZ + 0.08);
    box(U, panelMat, 0.21, 0.3, 0.03, 0, 0.14, G.rearZ + 0.015);
    rivetPair(U, 0.1, 0.22, G.rearZ + 0.08);
    rivetPair(U, 0.1, 0.06, G.rearZ + 0.08);

    box(U, bodyMat, 0.22, 0.24, 0.66, 0, 0.21, 0.0);
    box(U, edgeMat, 0.18, 0.04, 0.62, 0, 0.35, 0.0);
    sidePanel(U, panelMat, 0.11, -0.31, -0.1, 0.14, 0.3, 0.04);
    sidePanel(U, panelMat, 0.11, -0.07, 0.13, 0.14, 0.3, 0.04);
    sidePanel(U, panelMat, 0.11, 0.16, 0.33, 0.14, 0.3, 0.04);
    for (const z of [-0.28, 0.02, 0.29]) rivetPair(U, 0.123, 0.12, z);

    const S = ud.sightsGroup;
    box(S, bodyMat, 0.09, 0.1, 0.04, 0, 0.42, G.rearSightZ - 0.02);
    box(S, bodyMat, 0.09, 0.1, 0.04, 0, 0.42, 0.04);
    box(S, edgeMat, 0.1, 0.035, 0.3, 0, 0.4875, -0.07);
    for (const sx of [-1, 1]) box(S, bodyMat, 0.025, 0.035, 0.05, sx * 0.035, 0.52, G.rearSightZ);
    const rearSight = box(S, panelMat, 0.02, 0.03, 0.03, 0, 0.5175, G.rearSightZ);
    rivetPair(S, 0.045, 0.42, G.rearSightZ - 0.02);
    rivetPair(S, 0.045, 0.42, 0.04);

    box(U, bodyMat, 0.24, 0.23, 0.56, 0, 0.215, 0.62);
    box(U, edgeMat, 0.19, 0.03, 0.54, 0, 0.345, 0.62);
    box(U, panelMat, 0.19, 0.03, 0.54, 0, 0.09, 0.62);
    sidePanel(U, panelMat, 0.12, 0.36, 0.6, 0.13, 0.31, 0.05);
    sidePanel(U, panelMat, 0.12, 0.63, 0.88, 0.13, 0.31, 0.05);
    for (const sx of [-1, 1])
        for (let i = 0; i < 3; i++) box(U, holeMat, 0.004, 0.02, 0.16, sx * 0.1335, 0.17 + i * 0.05, 0.48);
    for (const z of [0.4, 0.84]) {
        rivetPair(U, 0.133, 0.29, z);
        rivetPair(U, 0.133, 0.15, z);
    }

    box(S, bodyMat, 0.12, 0.14, 0.05, 0, 0.43, G.frontSightZ - 0.075);
    box(S, bodyMat, 0.12, 0.14, 0.05, 0, 0.43, G.frontSightZ + 0.075);
    box(S, bodyMat, 0.12, 0.03, 0.2, 0, 0.515, G.frontSightZ);
    for (const sx of [-1, 1]) box(S, edgeMat, 0.035, 0.05, 0.2, sx * 0.0425, 0.555, G.frontSightZ);
    const frontSight = box(S, panelMat, 0.018, 0.04, 0.02, 0, 0.55, G.frontSightZ);
    for (const dz of [-0.075, 0.075]) rivetPair(S, 0.06, 0.4, G.frontSightZ + dz);

    const B = ud.barrelGroup;
    const barrelGeo = new THREE.CylinderGeometry(0.062, 0.062, G.muzzleZ - 0.14 - 0.88, 8);
    barrelGeo.rotateX(Math.PI / 2);
    add(B, barrelGeo, edgeMat, 0, G.boreY, (0.88 + G.muzzleZ - 0.14) / 2);
    const collarGeo = new THREE.CylinderGeometry(0.078, 0.078, 0.04, 8);
    collarGeo.rotateX(Math.PI / 2);
    add(B, collarGeo, panelMat, 0, G.boreY, G.muzzleZ - 0.16);
    const muzzleGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.14, 8);
    muzzleGeo.rotateY(Math.PI / 8);
    muzzleGeo.rotateX(Math.PI / 2);
    add(B, muzzleGeo, bodyMat, 0, G.boreY, G.muzzleZ - 0.07);
    const boreGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.01, 8);
    boreGeo.rotateY(Math.PI / 8);
    boreGeo.rotateX(Math.PI / 2);
    add(B, boreGeo, holeMat, 0, G.boreY, G.muzzleZ + 0.001);
    ud.muzzleFlashMesh.position.set(0, G.boreY, G.muzzleZ + 0.16);
    ud.muzzleLightLocalPos.set(0, G.boreY, G.muzzleZ + 0.16);

    const magParts = addBurstMagazineParts(new THREE.Group(), bodyMat, holeMat, edgeMat);
    magParts.position.set(0, -0.04, 0.21);
    ud.magazineGroup.add(magParts);

    ud.adsRearSight = rearSight;
    ud.adsFrontSight = frontSight;
    ud.isBurst = true;
    ud.gun.magAmmo = BURST.magSize;
    ud.gun.maxAmmo = BURST.magSize;
    ud.gun.fireSelector = 1;
    return applyPlasticFinish(w);
}

function buildBurstSpareMagazineModel() {
    const C = BURST_COLORS;
    const group = new THREE.Group();
    const inner = addBurstMagazineParts(
        new THREE.Group(),
        new THREE.MeshStandardMaterial({ color: C.body, roughness: 0.62, metalness: 0.15 }),
        new THREE.MeshBasicMaterial({ color: C.hole }),
        new THREE.MeshStandardMaterial({ color: C.edge, roughness: 0.55, metalness: 0.2 })
    );
    inner.rotation.y = Math.PI;
    inner.position.set(0, 0.31, 0.07);
    group.add(inner);
    group.scale.setScalar(0.27);
    return applyPlasticFinish(group);
}

const UZI_AIM_POSE_CONFIG = Object.assign({}, AIM_POSE_CONFIG, {
    shoulderAngle: -1.771,
    shoulderYaw: -0.132,
    elbowAngle: 0.861,
    elbowYaw: 0.878,
    wristAngle: 0.205,
    wristYaw: 0.478,
    offShoulderAngle: -1.331,
    offShoulderYaw: 0.274,
    offElbowAngle: -0.3,
    offElbowYaw: 1.415,
    offWristAngle: -0.972,
    offWristYaw: -0.065,
});

const UZI_DRAW_POSE_CONFIG = Object.assign({}, PISTOL_DRAW_POSE_CONFIG, {
    shoulderAngle: -1.2,
    offShoulderAngle: -1.4,
    offShoulderYaw: 0.35,
});
const heldUziModel = buildUziModel();
WEAPON_REGISTRY.uzi = {
    key: 'uzi',
    refillAmmo: roundRefillUzi,
    duelReserve: true,
    isRifle: false,
    buildModel: buildUziModel,
    scale: 1,
    armStretch: UZI_ARM_STRETCH,

    drawPoseConfig: UZI_DRAW_POSE_CONFIG,
    aimPoseConfig: UZI_AIM_POSE_CONFIG,
};
const heldBurstModel = buildBurstRifleModel();

const BURST_DRAW_POSE_CONFIG = Object.assign({}, AR_DRAW_POSE_CONFIG, {
    shoulderAngle: -1.6,
    shoulderYaw: 0.6,
    elbowAngle: 0.5,
    offShoulderAngle: -1.4,
    offShoulderYaw: 0.2,
});
WEAPON_REGISTRY.burst = Object.assign({}, WEAPON_REGISTRY.ar, {
    key: 'burst',
    buildModel: buildBurstRifleModel,
    drawPoseConfig: BURST_DRAW_POSE_CONFIG,
});
