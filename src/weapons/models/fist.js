const FIST_ARM_STRETCH = 1.0;
const FIST_CONFIG = {
    range: 1.9,
    cooldown: 0.3,
    comboResetTime: 1.0,
    damageBody: 25,
    damageHead: 25,
    swingDuration: 0.3,
    stages: 4,
    airJumps: 1,
};

const FIST_HELD_MOVE_SPEED_MULT = 1.12;

const FIST_FP_RIG = { lift: 0.13, forward: 0.19 };
const TROWEL_FP_RIG = { lift: 0.22, forward: 0.22 };

const CHAINSAW_FP_RIG = { x: -0.5, lift: 0.14, forward: 0.1, yaw: 0.75, pitch: -0.3 };

function buildFistModel() {
    const wrapper = new THREE.Group();
    wrapper.userData = {
        isFist: true,
        isKnife: false,
        isSickle: false,
        isKatana: false,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        oneHanded: false,
        rightHanded: true,
    };
    return wrapper;
}

function buildFistDisplayModel() {
    const group = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.5 });
    const limbMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.6 });

    for (const side of [-1, 1]) {
        const pair = new THREE.Group();
        const hand = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.095, 0.15), skinMat);
        hand.castShadow = true;
        pair.add(hand);
        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.046, 0.16, 6), limbMat);
        forearm.rotation.x = Math.PI / 2;
        forearm.position.z = -0.145;
        forearm.castShadow = true;
        pair.add(forearm);
        pair.position.x = side * 0.085;
        group.add(pair);
    }
    return group;
}

function createShotgunShellMesh(redMat, brassMat) {
    const shellGroup = new THREE.Group();

    const bodyGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.26, 8);
    const body = new THREE.Mesh(bodyGeo, redMat);
    body.position.y = 0.04;
    body.castShadow = true;
    shellGroup.add(body);
    shellGroup.userData.body = body;

    const brassGeo = new THREE.CylinderGeometry(0.053, 0.053, 0.1, 8);
    const brass = new THREE.Mesh(brassGeo, brassMat);
    brass.position.y = -0.11;
    brass.castShadow = true;
    shellGroup.add(brass);

    const primerGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.01, 12);
    const primer = new THREE.Mesh(primerGeo, redMat);
    primer.position.y = -0.16;
    shellGroup.add(primer);

    return shellGroup;
}
