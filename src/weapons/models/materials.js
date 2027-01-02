const PLASTIC_FINISH = {
    metalness: 0.06,
    roughnessMin: 0.2,

    roughnessMax: 0.32,
};

function plasticRoughness(r) {
    return Math.min(PLASTIC_FINISH.roughnessMax, Math.max(PLASTIC_FINISH.roughnessMin, r));
}

function applyPlasticFinish(root) {
    root.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
            if (m.userData && m.userData.plasticFinished) continue;
            m.userData = m.userData || {};
            m.userData.plasticFinished = true;

            if (!m.isMeshStandardMaterial) continue;

            const isTransparent = !!m.transparent && m.opacity < 1;
            if (m.transmission || isTransparent) continue;
            m.roughness = plasticRoughness(m.roughness);
            m.metalness = Math.min(m.metalness, PLASTIC_FINISH.metalness);
            m.needsUpdate = true;
        }
    });
    return root;
}

const SPARE_MAG_POLYMER_MAT = new THREE.MeshStandardMaterial({ color: 0x11151b, roughness: 0.6, metalness: 0.1 });
const SPARE_MAG_METAL_MAT = new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.35, metalness: 0.85 });
const SPARE_MAG_BRASS_MAT = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.18, metalness: 0.96 });
const SPARE_MAG_TIP_MAT = new THREE.MeshStandardMaterial({ color: 0xc87d32, roughness: 0.25, metalness: 0.88 });
function buildSpareMagazineModel() {
    const group = new THREE.Group();
    const magBodyGeo = new THREE.BoxGeometry(0.29, 1.3, 0.5);
    const magBody = new THREE.Mesh(magBodyGeo, SPARE_MAG_METAL_MAT);
    magBody.castShadow = true;
    group.add(magBody);

    const magBaseGeo = new THREE.BoxGeometry(0.4, 0.1, 0.66);
    const magBase = new THREE.Mesh(magBaseGeo, SPARE_MAG_POLYMER_MAT);
    magBase.position.set(0, -0.62, -0.11);
    magBase.castShadow = true;
    group.add(magBase);

    for (let i = 0; i < 5; i++) {
        const round = build9mmRoundForGun(SPARE_MAG_BRASS_MAT, SPARE_MAG_TIP_MAT);
        round.position.set(0, 0.5 - i * 0.18, 0.1 - i * 0.035);
        group.add(round);
    }

    group.scale.setScalar(GLOCK_SCALE);
    return applyPlasticFinish(group);
}

const RIFLE_SPARE_MAG_BODY_MAT = new THREE.MeshStandardMaterial({ color: 0x2a2f37, roughness: 0.4, metalness: 0.75 });
const RIFLE_SPARE_MAG_RIDGE_MAT = new THREE.MeshStandardMaterial({ color: 0x14171c, roughness: 0.55, metalness: 0.5 });
const RIFLE_SPARE_MAG_BRASS_MAT = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.2, metalness: 0.92 });
const RIFLE_SPARE_MAG_TIP_MAT = new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.3, metalness: 0.8 });
function buildRifleSpareMagazineModel() {
    const group = new THREE.Group();

    const SP_HALF_W = 0.15;
    const SP_HALF_D = 0.39;
    const SP_TOP_Y = 0.625;
    const SP_H = 0.625;
    const SP_CUT = 0.28;
    const spShape = new THREE.Shape();
    spShape.moveTo(-SP_HALF_D, SP_TOP_Y - SP_H);
    spShape.lineTo(SP_HALF_D, SP_TOP_Y - SP_H + SP_CUT);
    spShape.lineTo(SP_HALF_D, SP_TOP_Y);
    spShape.lineTo(-SP_HALF_D, SP_TOP_Y);
    spShape.closePath();
    const bodyGeo = new THREE.ExtrudeGeometry(spShape, { depth: SP_HALF_W * 2, bevelEnabled: false });
    bodyGeo.rotateY(-Math.PI / 2);
    bodyGeo.translate(SP_HALF_W, 0, 0);
    const body = new THREE.Mesh(bodyGeo, RIFLE_SPARE_MAG_BODY_MAT);
    body.rotation.x = -0.08;
    body.castShadow = true;
    group.add(body);

    for (const y of [0.22, 0.45]) {
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.315, 0.05, 0.76), RIFLE_SPARE_MAG_RIDGE_MAT);
        ridge.position.set(0, y, 0);
        ridge.rotation.x = -0.08;
        group.add(ridge);
    }

    const roundGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.55, 12);
    roundGeo.rotateX(Math.PI / 2);
    const round = new THREE.Mesh(roundGeo, RIFLE_SPARE_MAG_BRASS_MAT);
    round.position.set(0, 0.66, 0.22);
    round.rotation.x = -0.08;
    group.add(round);
    const tipGeo = new THREE.ConeGeometry(0.085, 0.22, 12);
    tipGeo.rotateX(Math.PI / 2);
    const tip = new THREE.Mesh(tipGeo, RIFLE_SPARE_MAG_TIP_MAT);
    tip.position.set(0, 0.7, 0.52);
    tip.rotation.x = -0.08;
    group.add(tip);

    const SP_CENTER_SHIFT = -(SP_TOP_Y - SP_H / 2);
    group.children.forEach((c) => {
        c.position.y += SP_CENTER_SHIFT;
    });

    group.scale.setScalar(0.107);
    return applyPlasticFinish(group);
}

const AR_SPARE_MAG_BODY_MAT = new THREE.MeshStandardMaterial({ color: 0x87765b, metalness: 0.55, roughness: 0.38 });
const AR_SPARE_MAG_RIDGE_MAT = new THREE.MeshStandardMaterial({ color: 0x6d5f49, metalness: 0.5, roughness: 0.42 });
const AR_SPARE_MAG_BRASS_MAT = new THREE.MeshStandardMaterial({ color: 0xd4a359, metalness: 0.9, roughness: 0.2 });
const AR_SPARE_MAG_TIP_MAT = new THREE.MeshStandardMaterial({ color: 0xb85d38, metalness: 0.85, roughness: 0.3 });
function buildARSpareMagazineModel() {
    const group = new THREE.Group();

    const bodyGeo = new THREE.BoxGeometry(0.32, 1.2, 0.52);
    const body = new THREE.Mesh(bodyGeo, AR_SPARE_MAG_BODY_MAT);
    body.rotation.x = -0.15;
    body.castShadow = true;
    group.add(body);

    const baseGeo = new THREE.BoxGeometry(0.36, 0.08, 0.58);
    const base = new THREE.Mesh(baseGeo, AR_SPARE_MAG_RIDGE_MAT);
    base.position.set(0, -0.58, -0.14);
    base.castShadow = true;
    group.add(base);

    for (let y = -0.32; y <= 0.32; y += 0.2) {
        const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.5), AR_SPARE_MAG_RIDGE_MAT);
        ridge.position.set(0, y, 0);
        ridge.rotation.x = -0.15;
        group.add(ridge);
    }

    const roundGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.4, 12);
    roundGeo.rotateX(Math.PI / 2);
    const round = new THREE.Mesh(roundGeo, AR_SPARE_MAG_BRASS_MAT);
    round.position.set(0, 0.58, 0.16);
    round.rotation.x = -0.15;
    group.add(round);
    const tipGeo = new THREE.ConeGeometry(0.043, 0.18, 12);
    tipGeo.rotateX(Math.PI / 2);
    const tip = new THREE.Mesh(tipGeo, AR_SPARE_MAG_TIP_MAT);
    tip.position.set(0, 0.61, 0.36);
    tip.rotation.x = -0.15;
    group.add(tip);

    group.scale.setScalar(0.135);
    return applyPlasticFinish(group);
}
