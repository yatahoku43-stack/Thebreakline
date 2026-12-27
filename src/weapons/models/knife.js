const KNIFE_SCALE = 0.42;
const KNIFE_ARM_STRETCH = 1.0;
const KNIFE_CONFIG = {
    range: 2.0,
    cooldown: 0.55,
    damageBody: 40,
    damageHead: 65,
    damageBack: 150,

    backstabDotThreshold: -0.7,
    hitTime: 0.14,
    swingDuration: 0.42,

    thrustRange: 2.4,
    thrustCooldown: 1.0,

    thrustDuration: 0.95,
    thrustHitTime: 0.2,
};

const KNIFE_THRUST_KEYFRAMES = [
    { p: 0.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0, wRoll: 0.0 },
    { p: 0.11, sAng: -0.1, sYaw: 0.28, eAng: 0.6, wAng: -0.3, wRoll: -1.25 },
    { p: 0.17, sAng: -0.2, sYaw: 0.1, eAng: 0.3, wAng: -0.1, wRoll: -0.7 },
    { p: 0.29, sAng: -0.4, sYaw: -0.4, eAng: -0.75, wAng: 0.22, wRoll: 1.45 },
    { p: 0.45, sAng: -0.45, sYaw: -0.5, eAng: -0.88, wAng: 0.26, wRoll: 2.25 },
    { p: 0.85, sAng: -0.45, sYaw: -0.5, eAng: -0.88, wAng: 0.26, wRoll: 2.25 },
    { p: 0.93, sAng: -0.3, sYaw: -0.35, eAng: -0.6, wAng: 0.18, wRoll: -1.1 },
    { p: 1.0, sAng: 0.0, sYaw: 0.0, eAng: 0.0, wAng: 0.0, wRoll: -4.03 },
];
function sampleKnifeThrust(p) {
    return sampleKeysPchip(KNIFE_THRUST_KEYFRAMES, ['sAng', 'sYaw', 'eAng', 'wAng', 'wRoll'], p);
}
function buildKnifeModel() {
    const wrapper = new THREE.Group();

    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.12, metalness: 0.88 });
    const bladeDarkMat = new THREE.MeshStandardMaterial({ color: 0xc4ccd4, roughness: 0.2, metalness: 0.88 });

    const gripMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.85, metalness: 0.05 });
    const guardMat = gripMat;

    const knife = new THREE.Group();

    const gripGeo = new THREE.BoxGeometry(0.16, 0.2, 0.72);
    const grip = new THREE.Mesh(gripGeo, gripMat);
    grip.position.set(0, 0, -0.1);
    grip.castShadow = true;
    knife.add(grip);

    const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.23, 0.1), guardMat);
    pommel.position.set(0, 0, -0.5);
    pommel.castShadow = true;
    knife.add(pommel);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.08), guardMat);
    guard.position.set(0, 0, 0.3);
    guard.castShadow = true;
    knife.add(guard);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, 0.12);
    bladeShape.lineTo(1.05, 0.12);
    bladeShape.lineTo(1.42, 0.02);
    bladeShape.lineTo(1.5, -0.09);
    bladeShape.lineTo(1.02, -0.19);
    bladeShape.lineTo(0, -0.19);
    bladeShape.lineTo(0, 0.12);
    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: 0.045, bevelEnabled: false });

    bladeGeo.translate(0, 0, -0.0225);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.rotation.y = -Math.PI / 2;
    blade.position.set(0, 0, 0.34);
    blade.castShadow = true;
    knife.add(blade);

    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.018, 1.04), bladeMat);
    edge.position.set(0, -0.185, 0.86);
    knife.add(edge);
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.78), bladeDarkMat);
    spine.position.set(0, 0.125, 0.75);
    knife.add(spine);

    knife.scale.setScalar(KNIFE_SCALE);
    wrapper.add(knife);

    wrapper.userData = {
        isKnife: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        knifeGroup: knife,
        gun: {
            swinging: false,
            swingT: 0,
            hitDone: false,
            cooldownLeft: 0,
        },
    };
    return wrapper;
}
