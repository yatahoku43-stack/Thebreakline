function build9mmRoundForGun(brassMat, tipMat) {
    const group = new THREE.Group();
    const casingGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.28, 16);
    const casing = new THREE.Mesh(casingGeo, brassMat);
    casing.rotation.x = Math.PI / 2;
    group.add(casing);

    const tipGeo = new THREE.ConeGeometry(0.067, 0.15, 16);
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.rotation.x = -Math.PI / 2;
    tip.position.z = 0.21;
    group.add(tip);

    return group;
}

const GLOCK_SCALE = 0.22;

const GLOCK_CHAMBER_ROUND_Z = -0.3;
