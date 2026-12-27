// ===== DMR(セミオートのマークスマンライフル) =====
//   ダメージ・間隔などの数字はここだけで調整できる(WEAPON_DAMAGE の dmr と BOT_ARMORY の dmr は同じ値を直接書いてあるので、変えたら揃える)
const DMR = {
    magSize: 10,
    fireInterval: 0.33,
    equipDuration: 0.9,
    damageBody: 30,
    damageHead: 40,
    reloadEmpty: 2.6,
    reloadPart: 2.0,
};
const DMR_FALLOFF = { start: 20, end: 70, minBody: 18, minHead: 24 }; // 胴と頭で別の最小値(頭の優位を遠距離でも残す)
// DMR(マークスマンライフル): ARを土台に、細身の長い銃身・固定ストック・中倍率スコープ・10発の細いマガジンへ作り替える
//   バーストと同じやり方(ARの部品を消して作り直す)なので、ARのリロード・構えのアニメがそのまま使える
const DMR_GEO = { boreY: 0.16, muzzleZ: 1.97, scopeY: 0.47 };
const DMR_COLORS = {
    poly: 0x16181c,
    metal: 0x2c3037,
    accent: 0x4a505a,
    steel: 0x9aa3b0,
    glass: 0x0d6f8c,
    rubber: 0x0c0d0f,
};
function buildDmrModel() {
    const w = buildARModel();
    const ud = w.userData;
    const G = DMR_GEO,
        C = DMR_COLORS;
    const polyMat = new THREE.MeshStandardMaterial({ color: C.poly, roughness: 0.7, metalness: 0.1 });
    const metalMat = new THREE.MeshStandardMaterial({ color: C.metal, roughness: 0.4, metalness: 0.7 });
    const accentMat = new THREE.MeshStandardMaterial({ color: C.accent, roughness: 0.5, metalness: 0.5 });
    const steelMat = new THREE.MeshStandardMaterial({ color: C.steel, roughness: 0.25, metalness: 0.85 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: C.rubber, roughness: 0.9, metalness: 0.0 });
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x030405 });
    const glassMat = new THREE.MeshStandardMaterial({
        color: C.glass,
        roughness: 0.05,
        metalness: 0.2,
        emissive: 0x06303d,
        emissiveIntensity: 0.5,
    });
    const add = (parent, geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = true;
        parent.add(m);
        return m;
    };
    const box = (parent, mat, wx, hy, dz, x, y, z) => add(parent, new THREE.BoxGeometry(wx, hy, dz), mat, x, y, z);
    // 銃口側(+Z)が radiusTop
    const cyl = (parent, mat, rTop, rBot, len, x, y, z) => {
        const g = new THREE.CylinderGeometry(rTop, rBot, len, 16);
        g.rotateX(Math.PI / 2);
        return add(parent, g, mat, x, y, z);
    };

    const keep = new Set([ud.muzzleFlashMesh, ...ud.smokeParticles]);
    for (const grp of [ud.upperGroup, ud.barrelGroup, ud.sightsGroup]) {
        for (const m of grp.children.slice()) if (!keep.has(m)) grp.remove(m);
    }
    for (const m of ud.magazineGroup.children.slice()) {
        if (m.material !== ud.brassMat && m.material !== ud.tipMat) ud.magazineGroup.remove(m);
    }
    for (const m of ud.stockGroup.children.slice()) ud.stockGroup.remove(m);

    ud.lowerGroup.traverse((m) => {
        if (!m.isMesh) return;
        m.material = m === ud.selectorLever ? accentMat : m.geometry.type === 'CylinderGeometry' ? metalMat : polyMat;
    });
    ud.boltGroup.traverse((m) => {
        if (m.isMesh) m.material = metalMat;
    });

    // レシーバー(細身)とトップレール
    const U = ud.upperGroup;
    box(U, metalMat, 0.17, 0.2, 0.98, 0, 0.22, 0.02);
    box(U, polyMat, 0.18, 0.22, 0.1, 0, 0.22, -0.5);
    box(U, accentMat, 0.085, 0.025, 1.5, 0, 0.3425, 0.2);
    for (let z = -0.5; z <= 0.96; z += 0.06) box(U, accentMat, 0.095, 0.014, 0.03, 0, 0.362, z);
    box(U, holeMat, 0.004, 0.07, 0.18, 0.087, 0.25, 0.08);
    for (const sx of [-1, 1]) box(U, steelMat, 0.004, 0.012, 0.9, sx * 0.087, 0.3, 0.02);

    // フリーフロートのハンドガード(M-lokの溝つき)
    cyl(U, polyMat, 0.058, 0.058, 0.9, 0, 0.17, 0.95);
    box(U, accentMat, 0.05, 0.015, 0.9, 0, 0.235, 0.95);
    for (let z = 0.62; z <= 1.3; z += 0.1) {
        for (const sx of [-1, 1]) box(U, holeMat, 0.006, 0.025, 0.06, sx * 0.058, 0.17, z);
        box(U, holeMat, 0.025, 0.006, 0.06, 0, 0.112, z);
    }
    cyl(U, metalMat, 0.062, 0.062, 0.03, 0, 0.17, 1.415);

    // 長い銃身とマズルブレーキ
    const B = ud.barrelGroup;
    cyl(B, accentMat, 0.022, 0.024, 0.5, 0, G.boreY, 1.675);
    cyl(B, metalMat, 0.034, 0.034, 0.17, 0, G.boreY, 1.885);
    for (let i = 0; i < 3; i++) {
        box(B, holeMat, 0.09, 0.012, 0.025, 0, G.boreY, 1.83 + i * 0.05);
        box(B, holeMat, 0.012, 0.09, 0.025, 0, G.boreY, 1.83 + i * 0.05);
    }
    cyl(B, holeMat, 0.016, 0.016, 0.01, 0, G.boreY, G.muzzleZ + 0.001);
    ud.muzzleFlashMesh.position.set(0, G.boreY, G.muzzleZ + 0.16);
    ud.muzzleLightLocalPos.set(0, G.boreY, G.muzzleZ + 0.16);

    // 中倍率スコープ
    const S = ud.sightsGroup,
        Y0 = G.scopeY;
    // 本物の筒: 両端があいた中空にして、ADSで覗くと筒の内側ごしに向こうが見える(レンズの板は置かない)
    const inMat = new THREE.MeshStandardMaterial({
        color: 0x0b0c0e,
        roughness: 0.8,
        metalness: 0.2,
        side: THREE.DoubleSide,
    });
    const tube = (parent, mat, rTop, rBot, len, x, y, z) => {
        const g = new THREE.CylinderGeometry(rTop, rBot, len, 20, 1, true);
        g.rotateX(Math.PI / 2);
        return add(parent, g, mat, x, y, z);
    };
    const dbl = (m) => {
        const c = m.clone();
        c.side = THREE.DoubleSide;
        return c;
    };
    const metalD = dbl(metalMat),
        accentD = dbl(accentMat),
        polyD = dbl(polyMat);
    for (const z of [-0.02, 0.38]) {
        box(S, metalMat, 0.05, 0.05, 0.09, 0, 0.39, z);
        tube(S, accentD, 0.064, 0.064, 0.07, 0, Y0, z);
    }
    tube(S, metalD, 0.044, 0.044, 0.62, 0, Y0, 0.18);
    tube(S, metalD, 0.07, 0.046, 0.2, 0, Y0, 0.58);
    tube(S, polyD, 0.046, 0.056, 0.14, 0, Y0, -0.19);
    tube(S, inMat, 0.04, 0.04, 0.9, 0, Y0, 0.2);
    tube(S, accentD, 0.05, 0.05, 0.05, 0, Y0, 0.46);
    // 前後の縁のリング(筒の口がふちどられて見える)
    for (const z of [-0.262, 0.682]) {
        const r = add(S, new THREE.TorusGeometry(z < 0 ? 0.046 : 0.068, 0.006, 8, 24), accentMat, 0, Y0, z);
    }
    const scopeLens = add(S, new THREE.BoxGeometry(0.001, 0.001, 0.001), holeMat, 0, Y0, 0.682);
    scopeLens.visible = false;
    add(S, new THREE.CylinderGeometry(0.02, 0.02, 0.05, 12), accentMat, 0, Y0 + 0.06, 0.2);
    const windage = add(S, new THREE.CylinderGeometry(0.02, 0.02, 0.05, 12), accentMat, 0.06, Y0, 0.2);
    windage.rotation.z = Math.PI / 2;
    // ADSの狙い線用(見えない目印)
    const rearSight = box(S, holeMat, 0.01, 0.01, 0.01, 0, Y0, -0.263);
    rearSight.visible = false;
    const frontSight = box(S, holeMat, 0.01, 0.01, 0.01, 0, Y0, 0.682);
    frontSight.visible = false;

    // 固定ストック(チークライザーつき)
    const St = ud.stockGroup;
    box(St, polyMat, 0.1, 0.14, 0.26, 0, 0.16, -0.62);
    box(St, polyMat, 0.11, 0.2, 0.5, 0, 0.12, -0.85);
    box(St, accentMat, 0.12, 0.06, 0.34, 0, 0.245, -0.82);
    box(St, polyMat, 0.05, 0.18, 0.06, 0, -0.02, -1.04);
    box(St, rubberMat, 0.12, 0.3, 0.05, 0, 0.1, -1.13);

    // 10発の細いマガジン
    const M = ud.magazineGroup;
    const magBody = box(M, metalMat, 0.1, 0.46, 0.2, 0, -0.3, 0.23);
    magBody.rotation.x = 0.1;
    for (let y = -0.14; y >= -0.48; y -= 0.09) {
        const rib = box(M, accentMat, 0.105, 0.012, 0.205, 0, y, 0.23);
        rib.rotation.x = 0.1;
    }
    const plate = box(M, polyMat, 0.11, 0.03, 0.22, 0, -0.545, 0.255);
    plate.rotation.x = 0.1;

    ud.adsRearSight = rearSight;
    ud.adsFrontSight = frontSight;
    ud.scopeLensFront = scopeLens;
    ud.isDmr = true;
    ud.gun.magAmmo = DMR.magSize;
    ud.gun.maxAmmo = DMR.magSize;
    ud.gun.fireSelector = 1;
    return applyPlasticFinish(w);
}

function buildDmrSpareMagazineModel() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: DMR_COLORS.metal, roughness: 0.4, metalness: 0.7 });
    const ridgeMat = new THREE.MeshStandardMaterial({ color: DMR_COLORS.accent, roughness: 0.5, metalness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.1, 0.42), bodyMat);
    body.rotation.x = -0.1;
    body.castShadow = true;
    group.add(body);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.48), ridgeMat);
    base.position.set(0, -0.54, -0.1);
    group.add(base);
    for (let y = -0.32; y <= 0.32; y += 0.2) {
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.44), ridgeMat);
        ridge.position.set(0, y, 0);
        ridge.rotation.x = -0.1;
        group.add(ridge);
    }
    const roundGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.36, 12);
    roundGeo.rotateX(Math.PI / 2);
    const round = new THREE.Mesh(roundGeo, AR_SPARE_MAG_BRASS_MAT);
    round.position.set(0, 0.55, 0.12);
    group.add(round);
    const tipGeo = new THREE.ConeGeometry(0.038, 0.16, 12);
    tipGeo.rotateX(Math.PI / 2);
    const tip = new THREE.Mesh(tipGeo, AR_SPARE_MAG_TIP_MAT);
    tip.position.set(0, 0.55, 0.3);
    group.add(tip);
    group.scale.setScalar(0.135);
    return applyPlasticFinish(group);
}

const heldDmrModel = buildDmrModel();
WEAPON_REGISTRY.dmr = Object.assign({}, WEAPON_REGISTRY.ar, {
    key: 'dmr',
    buildModel: buildDmrModel,
});

WEAPON_REGISTRY.chainsaw = {
    key: 'chainsaw',

    refillAmmo: () => {
        chainsawState.fuel = CHAINSAW.fuelMax;
        chainsawState.cooldownLeft = 0;
        chainsawState.regenT = 0;
    },
    isRifle: false,
    buildModel: buildChainsawModel,
    scale: 1,
    armStretch: CHAINSAW_ARM_STRETCH,
    drawPoseConfig: CHAINSAW_DRAW_POSE_CONFIG,
    aimPoseConfig: CHAINSAW_AIM_POSE_CONFIG,
};
WEAPON_REGISTRY.epistol = {
    key: 'epistol',
    refillAmmo: () => {},
    duelReserve: false,
    isRifle: false,
    buildModel: buildEnergyPistolModel,
    scale: 1,
    armStretch: 1.0,
    drawPoseConfig: EPISTOL_DRAW_POSE_CONFIG,
    aimPoseConfig: EPISTOL_AIM_POSE_CONFIG,
};
