const RIFLE_SCALE = 0.58;

const RIFLE_ARM_STRETCH = 1.38;

const AR_SCALE = 0.5;
const AR_ARM_STRETCH = 1.22;

function buildArBaseModel() {
    // バーストと DMR の土台(前の AR の形)
    const upperMat = new THREE.MeshStandardMaterial({ color: 0xb5925e, metalness: 0.65, roughness: 0.35 });
    const lowerPolymerMat = new THREE.MeshStandardMaterial({ color: 0x9e8667, metalness: 0.1, roughness: 0.65 });
    const stockTanMat = new THREE.MeshStandardMaterial({ color: 0x8f785a, metalness: 0.08, roughness: 0.7 });
    const cheekTanMat = new THREE.MeshStandardMaterial({ color: 0x826d52, metalness: 0.08, roughness: 0.6 });
    const rubberBlackMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.05, roughness: 0.9 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x222428, metalness: 0.85, roughness: 0.35 });
    const barrelSteelMat = new THREE.MeshStandardMaterial({ color: 0x36393e, metalness: 0.88, roughness: 0.28 });
    const brightSteelMat = new THREE.MeshStandardMaterial({ color: 0x8a9099, metalness: 0.9, roughness: 0.2 });
    const magTanMat = new THREE.MeshStandardMaterial({ color: 0x87765b, metalness: 0.55, roughness: 0.38 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, metalness: 0.9, roughness: 0.2 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb85d38, metalness: 0.85, roughness: 0.3 });

    const arGroup = new THREE.Group();

    const upperGroup = new THREE.Group();
    const upperMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1.5), upperMat);
    upperMesh.position.set(0, 0.22, 0.05);
    upperMesh.castShadow = true;
    upperGroup.add(upperMesh);

    const topChamfer = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 1.5), upperMat);
    topChamfer.position.set(0, 0.32, 0.05);
    upperGroup.add(topChamfer);

    const topRailBase = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 1.55), darkSteelMat);
    topRailBase.position.set(0, 0.37, 0.05);
    upperGroup.add(topRailBase);
    for (let z = -0.65; z <= 0.7; z += 0.06) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.02, 0.03), darkSteelMat);
        tooth.position.set(0, 0.395, z);
        upperGroup.add(tooth);
    }

    [-0.12, 0.12].forEach((x) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.5), darkSteelMat);
        rail.position.set(x, 0.22, 0.4);
        upperGroup.add(rail);
    });

    const deflector = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.12), lowerPolymerMat);
    deflector.position.set(0.12, 0.23, -0.14);
    deflector.rotation.y = -0.2;
    upperGroup.add(deflector);
    arGroup.add(upperGroup);

    const barrelGroup = new THREE.Group();
    const barrelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 1.15, 16), barrelSteelMat);
    barrelMesh.rotation.x = Math.PI / 2;
    barrelMesh.position.set(0, 0.16, 0.85);
    barrelMesh.castShadow = true;
    barrelGroup.add(barrelMesh);

    const gasBlock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.18), darkSteelMat);
    gasBlock.position.set(0, 0.22, 0.9);
    gasBlock.castShadow = true;
    barrelGroup.add(gasBlock);

    const gasDial = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 12), brightSteelMat);
    gasDial.rotation.x = Math.PI / 2;
    gasDial.position.set(0, 0.31, 0.9);
    barrelGroup.add(gasDial);

    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.22, 12), darkSteelMat);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.16, 1.53);
    barrelGroup.add(flashHider);

    const muzzleFlashGeo = new THREE.ConeGeometry(0.22, 0.5, 8);
    muzzleFlashGeo.rotateX(Math.PI / 2);
    const muzzleFlashMat = new THREE.MeshBasicMaterial({
        color: 0xffaa33,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
    });
    const muzzleFlashMesh = new THREE.Mesh(muzzleFlashGeo, muzzleFlashMat);
    muzzleFlashMesh.position.set(0, 0.16, 1.78);
    muzzleFlashMesh.visible = false;
    barrelGroup.add(muzzleFlashMesh);
    arGroup.add(barrelGroup);

    const sightsGroup = new THREE.Group();
    const rearSightBase = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.12), darkSteelMat);
    rearSightBase.position.set(0, 0.42, -0.55);
    sightsGroup.add(rearSightBase);
    const rearSightPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.02), darkSteelMat);
    rearSightPost.position.set(0, 0.5, -0.55);
    sightsGroup.add(rearSightPost);
    const frontSightPost = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.02), darkSteelMat);
    frontSightPost.position.set(0, 0.41, 0.9);
    sightsGroup.add(frontSightPost);
    arGroup.add(sightsGroup);

    const lowerGroup = new THREE.Group();
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.18, 0.7), lowerPolymerMat);
    lowerBody.position.set(0, 0.03, -0.05);
    lowerBody.castShadow = true;
    lowerGroup.add(lowerBody);

    const magWell = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.26, 0.3), lowerPolymerMat);
    magWell.position.set(0, -0.06, 0.18);
    magWell.rotation.x = 0.15;
    magWell.castShadow = true;
    lowerGroup.add(magWell);

    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 16, Math.PI), lowerPolymerMat);
    guard.rotation.z = Math.PI / 2;
    guard.rotation.y = Math.PI / 2;
    guard.position.set(0, -0.15, -0.15);
    lowerGroup.add(guard);

    const trigger = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.1, 8), darkSteelMat);
    trigger.rotation.z = -0.4;
    trigger.position.set(0, -0.12, -0.14);
    lowerGroup.add(trigger);

    const selectorLever = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 0.12), darkSteelMat);
    selectorLever.position.set(-0.115, 0.06, -0.24);
    selectorLever.name = 'arSelectorLever';
    lowerGroup.add(selectorLever);

    const gripGroup = new THREE.Group();
    const gripMain = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.18), lowerPolymerMat);
    gripMain.position.set(0, -0.22, 0);
    gripGroup.add(gripMain);
    const gripNub = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.05), lowerPolymerMat);
    gripNub.position.set(0, -0.18, 0.1);
    gripGroup.add(gripNub);
    gripGroup.position.set(0, -0.05, -0.34);
    gripGroup.rotation.x = 0.32;
    gripGroup.castShadow = true;
    lowerGroup.add(gripGroup);
    arGroup.add(lowerGroup);

    const stockGroup = new THREE.Group();
    const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.15), lowerPolymerMat);
    hinge.position.set(0, 0.15, -0.72);
    stockGroup.add(hinge);
    const stockMain = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.32, 0.26), stockTanMat);
    stockMain.position.set(0, 0.06, -0.854);
    stockMain.castShadow = true;
    stockGroup.add(stockMain);
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.15), cheekTanMat);
    cheek.position.set(0, 0.23, -0.859);
    stockGroup.add(cheek);
    const buttpad = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, 0.05), rubberBlackMat);
    buttpad.position.set(0, 0.04, -1.001);
    stockGroup.add(buttpad);
    arGroup.add(stockGroup);

    const magazineGroup = new THREE.Group();
    const magBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.26), magTanMat);
    magBody.position.set(0, -0.36, 0.24);
    magBody.rotation.x = 0.15;
    magBody.castShadow = true;
    magazineGroup.add(magBody);
    for (let y = -0.16; y >= -0.55; y -= 0.1) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.02, 0.24), magTanMat);
        rib.position.set(0, y, 0.24);
        rib.rotation.x = 0.15;
        magazineGroup.add(rib);
    }
    const bulletCasing = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 12), brassMat);
    bulletCasing.rotation.x = Math.PI / 2;
    bulletCasing.position.set(0, -0.08, 0.19);
    magazineGroup.add(bulletCasing);
    const bulletTip = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.08, 12), copperMat);
    bulletTip.rotation.x = Math.PI / 2;
    bulletTip.position.set(0, -0.08, 0.3);
    magazineGroup.add(bulletTip);
    arGroup.add(magazineGroup);

    const boltGroup = new THREE.Group();
    const boltCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.4), darkSteelMat);
    boltCarrier.position.set(0, 0.22, -0.05);
    boltGroup.add(boltCarrier);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.05), darkSteelMat);
    handle.position.set(-0.16, 0.25, 0.08);
    boltGroup.add(handle);
    arGroup.add(boltGroup);

    const wrapper = new THREE.Group();
    wrapper.add(arGroup);
    wrapper.scale.setScalar(AR_SCALE);

    const GRIP_LOCAL = { y: -0.05, z: -0.34 };
    wrapper.position.set(0, -GRIP_LOCAL.y * AR_SCALE, -GRIP_LOCAL.z * AR_SCALE);

    const muzzleLightLocalPos = new THREE.Vector3(0, 0.16, 1.78);
    const smokeParticles = [];
    for (let i = 0; i < 10; i++) {
        const pGeo = new THREE.DodecahedronGeometry(0.08, 1);
        const pMat = new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 });
        const p = new THREE.Mesh(pGeo, pMat);
        p.visible = false;
        barrelGroup.add(p);
        smokeParticles.push(p);
    }

    wrapper.userData = {
        isRifle: true,
        isAR: true,
        arGroup,
        upperGroup,
        lowerGroup,
        barrelGroup,
        stockGroup,
        magazineGroup,
        boltGroup,
        sightsGroup,

        adsRearSight: rearSightPost,
        adsFrontSight: frontSightPost,
        muzzleFlashMesh,
        muzzleLightLocalPos,
        muzzleLightHost: barrelGroup,
        smokeParticles,
        brassMat,
        tipMat: copperMat,
        selectorLever,

        gun: {
            slidePos: 0,
            barrelTilt: 0,
            magAmmo: 20,
            maxAmmo: 20,
            isMagIn: true,
            isSlideLocked: false,
            firing: false,
            fireSelector: 1,
        },
    };

    return applyPlasticFinish(wrapper);
}

// ---------- ハンドガンのモデル ----------
// 青みの濃い灰色の角ばったスライド(左右に縦の板が3本、上から左右へ抜けた大きな切り欠き)、前へ突き出た太い八角の銃口、
// 前の下を斜めに落とした黒いフレーム、ゆるく波打つグリップ、下に少しはみ出す弾倉の底板
const GLK_GEO = {
    boreY: 0.235,
    muzzleZ: 1.22,
    slideF: 1.06,
    slideR: -0.56,
    slideB: 0.045,
    slideT: 0.42,
    portF: 0.12,
    portR: -0.26,
    sightY: 0.512,
    rearZ: -0.44,
    frontZ: 0.86,
    rake: 0.1,
};
const GLK_COLORS = {
    slide: 0x303a47,
    side: 0x2c3744,
    frame: 0x1f232b,
    grip: 0x1c2028,
    plate: 0x15181e,
    black: 0x101216,
    pin: 0x5e678f,
};
