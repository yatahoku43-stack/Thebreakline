const LANCE_GEO = {
    butt: -0.1,
    shaftEnd: 1.06,
    collar: 1.1,
    headBase: 1.15,
    tip: 1.66,
    shaftR: 0.024,
    handAt: 0.32,
    offGrip: 0.56,
    center: 0.71,
};
function buildLanceModel() {
    const G = LANCE_GEO;
    const wood = new THREE.MeshStandardMaterial({
        color: 0xb98858,
        roughness: 0.62,
        metalness: 0.0,
        flatShading: true,
    });
    const wrap = new THREE.MeshStandardMaterial({ color: 0xcf9d6e, roughness: 0.66, flatShading: true });
    const black = new THREE.MeshStandardMaterial({
        color: 0x1c1d22,
        roughness: 0.5,
        metalness: 0.2,
        flatShading: true,
    });
    const iron = new THREE.MeshStandardMaterial({
        color: 0x4b4e57,
        roughness: 0.42,
        metalness: 0.25,
        flatShading: true,
    });
    const ironDark = new THREE.MeshStandardMaterial({
        color: 0x33363e,
        roughness: 0.45,
        metalness: 0.25,
        flatShading: true,
    });
    const wrapper = new THREE.Group();
    const spinGroup = new THREE.Group();
    const body = new THREE.Group();
    const zCyl = (r0, r1, z0, z1, mat, seg) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, z1 - z0, seg || 8), mat);
        m.rotation.x = Math.PI / 2;
        m.position.z = (z0 + z1) / 2;
        body.add(m);
        return m;
    };

    zCyl(G.shaftR, G.shaftR * 0.95, G.butt + 0.04, G.shaftEnd, wood, 8);
    zCyl(G.shaftR + 0.007, G.shaftR + 0.007, G.shaftEnd - 0.16, G.shaftEnd - 0.08, wrap, 8);
    zCyl(G.shaftR + 0.01, G.shaftR + 0.01, G.shaftEnd - 0.07, G.shaftEnd - 0.005, wrap, 8);
    zCyl(G.shaftR + 0.003, G.shaftR + 0.003, G.butt + 0.04, G.butt + 0.07, wrap, 8);
    zCyl(0.042, 0.046, G.shaftEnd, G.headBase, black, 8);
    zCyl(0.032, 0.026, G.butt, G.butt + 0.045, black, 8);

    const s = new THREE.Shape();
    const B = G.headBase,
        T = G.tip;
    const half = [
        [0.0, B],
        [0.068, B - 0.045],
        [0.098, B + 0.09],
        [0.062, B + 0.13],
        [0.088, B + 0.19],
        [0.0, T],
    ];
    s.moveTo(half[0][0], half[0][1]);
    for (let i = 1; i < half.length; i++) s.lineTo(half[i][0], half[i][1]);
    for (let i = half.length - 2; i >= 1; i--) s.lineTo(-half[i][0], half[i][1]);
    s.closePath();
    const th = 0.026;
    const bladeGeo = new THREE.ExtrudeGeometry(s, {
        depth: th,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.006,
        bevelSegments: 1,
    });
    bladeGeo.rotateX(Math.PI / 2);
    bladeGeo.translate(0, th / 2, 0);
    const blade = new THREE.Mesh(bladeGeo, iron);
    body.add(blade);
    const ridge = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), ironDark);
    ridge.scale.set(0.028, 0.036, (T - B) * 0.5);
    ridge.position.z = B + (T - B) * 0.45;
    body.add(ridge);
    spinGroup.add(body);
    wrapper.add(spinGroup);
    wrapper.userData = {
        isLance: true,
        isRifle: false,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        rightHanded: true,
        spinGroup,
        body,
        bladeMesh: blade,
    };
    return applyPlasticFinish(wrapper);
}
const heldLanceModel = buildLanceModel();
const LANCE_ARM_STRETCH = 1.38;

const LANCE_AIM_POSE_CONFIG = Object.assign({}, AIM_POSE_CONFIG, {
    shoulderAngle: -1.531,
    shoulderYaw: -1.619,
    elbowAngle: 2.398,
    elbowYaw: -1.23,
    wristAngle: 0.977,
    wristYaw: -0.238,
    offShoulderAngle: -1.529,
    offShoulderYaw: -0.782,
    offElbowAngle: 0.42,
    offElbowYaw: 1.501,
    offWristAngle: -0.023,
    offWristYaw: 0.204,
});
const LANCE_DRAW_POSE_CONFIG = LANCE_AIM_POSE_CONFIG;
WEAPON_REGISTRY.lance = {
    key: 'lance',
    isRifle: false,
    buildModel: buildLanceModel,
    scale: 1,
    armStretch: LANCE_ARM_STRETCH,
    drawPoseConfig: LANCE_DRAW_POSE_CONFIG,
    aimPoseConfig: LANCE_AIM_POSE_CONFIG,
};
