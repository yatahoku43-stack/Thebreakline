const UZI = {
    fireInterval: 60 / (600 * 1.5),
    magSize: 27,
    reserve: 108,
    reloadDuration: 1.5,
    equipDuration: 0.35,
};
const UZI_ARM_STRETCH = 1.1;
const UZI_GRIP_RAKE = 0.14;
const UZI_MAG_PULL = 0.17;
const UZI_KNOB_PULL = 0.075;
function buildUziMagazine(magMat, plateMat) {
    const g = new THREE.Group();

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.3, 0.066), magMat);
    body.position.y = -0.15;
    g.add(body);

    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.07), plateMat);
    rib.position.y = -0.215;
    g.add(rib);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.022, 0.08), plateMat);
    base.position.set(0, -0.308, 0.004);
    g.add(base);
    return g;
}
function buildUziModel() {
    const wrapper = new THREE.Group();
    const tiltGroup = new THREE.Group();
    const kickGroup = new THREE.Group();
    const bodyGroup = new THREE.Group();
    wrapper.add(tiltGroup);
    tiltGroup.add(kickGroup);
    kickGroup.add(bodyGroup);

    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1b1e25, roughness: 0.55, metalness: 0.3 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x121419, roughness: 0.6, metalness: 0.3 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x4d5468, roughness: 0.4, metalness: 0.45 });
    const boltMat = new THREE.MeshStandardMaterial({ color: 0x5d6580, roughness: 0.35, metalness: 0.5 });
    const magMat = new THREE.MeshStandardMaterial({ color: 0x2c3342, roughness: 0.5, metalness: 0.3 });
    const box = (w, h, d, mat, x, y, z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        bodyGroup.add(m);
        return m;
    };
    const cylZ = (r, len, mat, x, y, z, seg) => {
        const geo = new THREE.CylinderGeometry(r, r, len, seg || 12);
        geo.rotateX(Math.PI / 2);
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        bodyGroup.add(m);
        return m;
    };

    box(0.074, 0.105, 0.33, blackMat, 0, 0.125, 0.03);
    box(0.064, 0.032, 0.3, blackMat, 0, 0.192, 0.035);
    box(0.08, 0.052, 0.13, darkMat, 0, 0.098, 0.13);
    box(0.068, 0.096, 0.03, darkMat, 0, 0.13, -0.147);

    for (const sx of [-1, 1]) {
        for (const [y, zc, len] of [
            [0.184, 0.06, 0.22],
            [0.166, 0.07, 0.2],
        ]) {
            box(0.006, 0.008, len, steelMat, sx * 0.0375, y, zc);
        }
    }

    box(0.05, 0.02, 0.035, blackMat, 0, 0.215, 0.165);
    for (const sx of [-1, 1]) box(0.013, 0.05, 0.03, blackMat, sx * 0.019, 0.24, 0.165);
    box(0.046, 0.034, 0.03, blackMat, 0, 0.222, -0.125);
    const rearRing = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.004, 6, 12), steelMat);
    rearRing.position.set(0, 0.236, -0.108);
    bodyGroup.add(rearRing);

    const knob = new THREE.Group();
    const knobStem = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.02), darkMat);
    knobStem.position.y = 0.009;
    knob.add(knobStem);
    const knobCapGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.018, 10);
    const knobCap = new THREE.Mesh(knobCapGeo, steelMat);
    knobCap.position.y = 0.024;
    knob.add(knobCap);
    const knobBaseZ = 0.03;
    knob.position.set(0, 0.207, knobBaseZ);
    bodyGroup.add(knob);

    cylZ(0.036, 0.05, darkMat, 0, 0.13, 0.22, 8);
    cylZ(0.029, 0.03, blackMat, 0, 0.13, 0.26, 8);
    cylZ(0.019, 0.09, blackMat, 0, 0.13, 0.315, 12);
    cylZ(0.021, 0.014, darkMat, 0, 0.13, 0.356, 12);
    cylZ(0.01, 0.004, new THREE.MeshBasicMaterial({ color: 0x050505 }), 0, 0.13, 0.364, 10);

    const boltGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.006, 6);
    boltGeo.rotateZ(Math.PI / 2);
    for (const sx of [-1, 1]) {
        for (const [y, z] of [
            [0.105, -0.095],
            [0.108, 0.055],
            [0.145, 0.165],
            [0.1, 0.165],
        ]) {
            const b = new THREE.Mesh(boltGeo, boltMat);
            b.position.set(sx * (z > 0.1 && y < 0.12 ? 0.041 : 0.038), y, z);
            bodyGroup.add(b);
        }
    }

    box(0.02, 0.012, 0.085, blackMat, 0, 0.005, 0.098);
    box(0.02, 0.07, 0.012, blackMat, 0, 0.04, 0.138);
    const trigger = box(0.008, 0.034, 0.01, steelMat, 0, 0.045, 0.078);

    const gripGroup = new THREE.Group();
    gripGroup.rotation.x = UZI_GRIP_RAKE;
    bodyGroup.add(gripGroup);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.175, 0.098), blackMat);
    grip.position.set(0, -0.005, 0);
    gripGroup.add(grip);

    const gripFront = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.12, 0.02), darkMat);
    gripFront.position.set(0, -0.02, 0.055);
    gripGroup.add(gripFront);

    for (const sx of [-1, 1]) {
        const b = new THREE.Mesh(boltGeo, boltMat);
        b.position.set(sx * 0.036, 0.04, -0.03);
        gripGroup.add(b);
    }

    const magGroup = buildUziMagazine(magMat, darkMat);
    const magBaseY = 0.06;
    magGroup.position.set(0, magBaseY, 0.004);
    gripGroup.add(magGroup);

    bodyGroup.position.set(0, 0, 0);

    const muzzleLightLocalPos = new THREE.Vector3(0, 0.13, 0.37);
    const smokeParticles = [];
    for (let i = 0; i < 8; i++) {
        const pm = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.03, 1),
            new THREE.MeshBasicMaterial({ color: 0xffaa22, transparent: true, opacity: 0 })
        );
        pm.visible = false;
        bodyGroup.add(pm);
        smokeParticles.push(pm);
    }

    wrapper.userData = {
        isUzi: true,
        tiltGroup,
        kickGroup,
        bodyGroup,
        gripGroup,
        magGroup,
        knob,
        trigger,
        magBaseY,
        knobBaseZ,
        magMats: { magMat, plateMat: darkMat },
        muzzleLightLocalPos,
        muzzleLightHost: bodyGroup,
        smokeParticles,
        gun: {
            magAmmo: 27,
            maxAmmo: 27,
            reserveCap: 108,
            isMagIn: true,
            chamber: 'EMPTY',
            magOut: 0,
            knobPull: 0,
            kick: 0,
            firing: false,
            reloading: false,
            lastFireTime: -999,
        },
    };
    return applyPlasticFinish(wrapper);
}

function applyUziTransforms(gd) {
    const g = gd.gun;
    gd.magGroup.position.y = gd.magBaseY - g.magOut * UZI_MAG_PULL;
    gd.magGroup.visible = g.isMagIn;
    gd.knob.position.z = gd.knobBaseZ - g.knobPull * UZI_KNOB_PULL;
    gd.kickGroup.rotation.x = -g.kick;
}
