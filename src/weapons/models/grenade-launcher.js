const GL = {
    directDamage: 80,
    splashDamage: 30,
    splashMin: 15,
    splashRadius: 2.8,
    fireCooldown: 0.6,
    moveSpeedMul: 0.55,
    equipDuration: 1.1,
    magSize: 6,
    reserve: 24,
    reloadDuration: 5.0,
    shellSpeed: 21,
    shellGravityScale: 0.55,
    shellMaxLife: 5.0,
    directHitRadius: 0.5,
};
const GL_CHAMBERS = 6;
const GL_ARM_STRETCH = 1.38;
const GL_GEO = {
    boreY: 0.135,
    barrelY: 0.105,
    cylAxisY: 0.075,
    chamberR: 0.06,
    cylBack: 0.035,
    cylFront: 0.235,
    hinge: { y: -0.03, z: 0.038 },
    frontGrip: { y: 0.0, z: 0.29 },
    roundLen: 0.12,
    roundR: 0.02,
};
const GL_SCALE = 1.15;

const GL_FRONT_HOLD = new THREE.Vector3(0, -0.035, 0.3);
const GL_BREAK_ANGLE = 1.0;

function buildGlRoundModel(mats) {
    const g = new THREE.Group();
    const G = GL_GEO;
    const cyl = (r0, r1, z0, z1, mat, seg) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, z1 - z0, seg || 12), mat);
        m.rotation.x = Math.PI / 2;
        m.position.z = (z0 + z1) / 2;
        g.add(m);
        return m;
    };
    cyl(G.roundR * 1.12, G.roundR * 1.12, 0, 0.006, mats.brass);
    cyl(G.roundR, G.roundR, 0.006, 0.05, mats.brass);
    cyl(G.roundR * 0.98, G.roundR * 0.98, 0.05, 0.085, mats.olive);
    cyl(G.roundR * 0.99, G.roundR * 0.99, 0.063, 0.069, mats.yellow);
    cyl(G.roundR * 0.98, G.roundR * 0.35, 0.085, G.roundLen, mats.olive);
    const primer = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.002, 10), mats.primer);
    primer.rotation.x = Math.PI / 2;
    primer.position.z = -0.0005;
    g.add(primer);
    return g;
}

function buildGlMoonClip(mat) {
    const g = new THREE.Group();
    const G = GL_GEO;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.006, 12), mat);
    hub.rotation.x = Math.PI / 2;
    g.add(hub);
    for (let i = 0; i < GL_CHAMBERS; i++) {
        const a = (i / GL_CHAMBERS) * Math.PI * 2;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.018, G.chamberR, 0.006), mat);
        arm.position.set((Math.sin(a) * G.chamberR) / 2, (Math.cos(a) * G.chamberR) / 2, 0);
        arm.rotation.z = -a;
        g.add(arm);

        const claw = new THREE.Mesh(new THREE.TorusGeometry(G.roundR * 1.05, 0.004, 5, 12, Math.PI * 1.4), mat);
        claw.position.set(Math.sin(a) * G.chamberR, Math.cos(a) * G.chamberR, 0);
        claw.rotation.z = -a + Math.PI * 0.8;
        g.add(claw);
    }

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.04), mat);
    handle.position.z = -0.022;
    g.add(handle);
    return g;
}

function buildGrenadeLauncherModel() {
    const G = GL_GEO;
    const tan = new THREE.MeshStandardMaterial({
        color: 0xb89a68,
        roughness: 0.62,
        metalness: 0.05,
        flatShading: true,
    });
    const tanDark = new THREE.MeshStandardMaterial({
        color: 0x957a50,
        roughness: 0.65,
        metalness: 0.05,
        flatShading: true,
    });
    const black = new THREE.MeshStandardMaterial({
        color: 0x191b24,
        roughness: 0.6,
        metalness: 0.2,
        flatShading: true,
    });
    const hole = new THREE.MeshBasicMaterial({ color: 0x050507 });
    const pin = new THREE.MeshStandardMaterial({ color: 0x2c3a6a, roughness: 0.4, metalness: 0.3 });
    const roundMats = {
        brass: new THREE.MeshStandardMaterial({ color: 0xd2d6dc, emissive: 0x3a3c40, roughness: 0.3, metalness: 0.4 }),
        olive: new THREE.MeshStandardMaterial({ color: 0x55613a, roughness: 0.6, metalness: 0.1 }),
        yellow: new THREE.MeshStandardMaterial({ color: 0xe0c02a, roughness: 0.5, metalness: 0.1 }),
        primer: new THREE.MeshStandardMaterial({ color: 0x9a8a70, roughness: 0.4, metalness: 0.5 }),
    };
    const clipMat = new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.4, metalness: 0.5 });

    const wrapper = new THREE.Group();
    const tiltGroup = new THREE.Group();
    const kickGroup = new THREE.Group();
    const body = new THREE.Group();
    wrapper.add(tiltGroup);
    tiltGroup.add(kickGroup);
    kickGroup.add(body);
    const add = (parent, geo, mat, x, y, z, rx) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (rx) m.rotation.x = rx;
        m.castShadow = true;
        parent.add(m);
        return m;
    };
    const box = (parent, w, h, d, mat, x, y, z, rx) => add(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx);
    const octZ = (parent, r0, r1, z0, z1, y, mat) => {
        const geo = new THREE.CylinderGeometry(r1, r0, z1 - z0, 8);
        geo.rotateX(Math.PI / 2);
        const m = add(parent, geo, mat, 0, y, (z0 + z1) / 2);
        m.rotation.z = Math.PI / 8;
        return m;
    };

    octZ(body, 0.104, 0.104, G.cylBack - 0.03, G.cylBack, G.cylAxisY, tanDark);
    box(body, 0.06, 0.05, 0.1, tanDark, 0, 0.03, -0.01);
    box(body, 0.012, 0.03, 0.01, black, 0, -0.005, 0.028);
    box(body, 0.03, 0.01, 0.06, tan, 0, -0.03, 0.03);
    box(body, 0.03, 0.04, 0.01, tan, 0, -0.012, 0.058);

    box(body, 0.034, 0.12, 0.05, black, 0, -0.02, -0.005, 0.22);

    box(body, 0.05, 0.05, 0.12, tan, 0, 0.1, -0.06);
    box(body, 0.045, 0.06, 0.07, tanDark, 0, 0.055, -0.085, -0.5);
    box(body, 0.055, 0.11, 0.022, black, 0, 0.08, -0.128);

    box(body, 0.06, 0.03, 0.04, tanDark, 0, G.hinge.y, G.hinge.z - 0.02);
    const pinGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.066, 10);
    pinGeo.rotateZ(Math.PI / 2);
    add(body, pinGeo, pin, 0, G.hinge.y, G.hinge.z);

    const latch = box(body, 0.03, 0.02, 0.035, black, 0, G.cylAxisY + 0.105, G.cylBack - 0.018);

    const breakGroup = new THREE.Group();
    breakGroup.position.set(0, G.hinge.y, G.hinge.z);
    body.add(breakGroup);
    const bx = (w, h, d, mat, x, y, z, rx) => box(breakGroup, w, h, d, mat, x, y - G.hinge.y, z - G.hinge.z, rx);

    bx(0.06, 0.022, 0.29, tanDark, 0, G.hinge.y + 0.01, 0.19);
    const pin1 = new THREE.Mesh(pinGeo, pin);
    pin1.position.set(0, 0.012, 0.21 - G.hinge.z);
    breakGroup.add(pin1);

    const cylGroup = new THREE.Group();
    cylGroup.position.set(0, G.cylAxisY - G.hinge.y, (G.cylBack + G.cylFront) / 2 - G.hinge.z);
    breakGroup.add(cylGroup);
    const cylLen = G.cylFront - G.cylBack;
    const cylGeo = new THREE.CylinderGeometry(0.1, 0.1, cylLen, 8);
    cylGeo.rotateX(Math.PI / 2);
    const cylMesh = new THREE.Mesh(cylGeo, tan);
    cylMesh.rotation.z = Math.PI / 8;
    cylMesh.castShadow = true;
    cylGroup.add(cylMesh);

    const rounds = [];
    const holeGeo = new THREE.CylinderGeometry(G.roundR * 1.15, G.roundR * 1.15, 0.002, 14);
    holeGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < GL_CHAMBERS; i++) {
        const a = (i / GL_CHAMBERS) * Math.PI * 2;
        const cx = Math.sin(a) * G.chamberR,
            cy = Math.cos(a) * G.chamberR;
        const h = new THREE.Mesh(holeGeo, hole);
        h.position.set(cx, cy, -cylLen / 2 - 0.0012);
        cylGroup.add(h);
        const r = buildGlRoundModel(roundMats);
        r.position.set(cx, cy, -cylLen / 2 - 0.008);
        r.userData.seatZ = r.position.z;
        cylGroup.add(r);
        rounds.push(r);
    }

    octZ(breakGroup, 0.07, 0.07, G.cylFront - G.hinge.z, 0.4 - G.hinge.z, G.barrelY - G.hinge.y, tan);
    octZ(breakGroup, 0.047, 0.051, 0.37 - G.hinge.z, 0.62 - G.hinge.z, G.barrelY - G.hinge.y, black);
    const muzzleHole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.004, 8), hole);
    muzzleHole.rotation.x = Math.PI / 2;
    muzzleHole.rotation.y = Math.PI / 8;
    muzzleHole.position.set(0, G.barrelY - G.hinge.y, 0.621 - G.hinge.z);
    breakGroup.add(muzzleHole);

    octZ(
        breakGroup,
        0.095,
        0.095,
        G.cylFront - G.hinge.z,
        G.cylFront + 0.02 - G.hinge.z,
        G.cylAxisY - G.hinge.y,
        tanDark
    );
    for (const sx of [-1, 1]) bx(0.016, 0.016, 0.24, tanDark, sx * 0.036, G.cylAxisY + 0.1, G.cylBack + 0.12);

    bx(0.05, 0.03, 0.06, tanDark, 0, G.frontGrip.y + 0.035, G.frontGrip.z);
    bx(0.034, 0.12, 0.045, black, 0, G.frontGrip.y - 0.035, G.frontGrip.z + 0.01, -0.18);

    const pin2 = new THREE.Mesh(pinGeo, pin);
    pin2.position.set(0, G.frontGrip.y + 0.035 - G.hinge.y, G.frontGrip.z - 0.02 - G.hinge.z);
    breakGroup.add(pin2);

    const moonClip = buildGlMoonClip(clipMat);
    moonClip.visible = false;
    cylGroup.add(moonClip);

    const muzzleLocalPos = new THREE.Vector3(0, G.barrelY, 0.63);
    wrapper.userData = {
        isGrenadeLauncher: true,
        tiltGroup,
        kickGroup,
        body,
        breakGroup,
        cylGroup,
        rounds,
        moonClip,
        latch,
        roundMats,
        clipMat,
        muzzleLocalPos,
        muzzleLightLocalPos: muzzleLocalPos.clone(),
        muzzleLightHost: body,
        gun: {
            magAmmo: GL.magSize,
            maxAmmo: GL.magSize,
            reserve: GL.reserve,
            chambers: Array(GL_CHAMBERS).fill(true),
            cur: 0,
            cylAngle: 0,
            breakOpen: 0,
            frontHold: 0,
            kick: 0,
            lastFireTime: -999,
            firing: false,
            reloading: false,
        },
    };
    wrapper.scale.setScalar(GL_SCALE);
    applyGlTransforms(wrapper.userData);
    return applyPlasticFinish(wrapper);
}

const _glHinge = new THREE.Vector3(),
    _glRot = new THREE.Quaternion(),
    _glAxX = new THREE.Vector3(1, 0, 0);
function applyGlTransforms(gd) {
    const g = gd.gun;
    const th = g.breakOpen * GL_BREAK_ANGLE;
    gd.breakGroup.rotation.x = th;

    const a = g.frontHold || 0;
    _glHinge.set(0, GL_GEO.hinge.y, GL_GEO.hinge.z);
    _glRot.setFromAxisAngle(_glAxX, -th * a);
    gd.body.quaternion.copy(_glRot);
    gd.body.position.copy(_glHinge).sub(_glHinge.clone().applyQuaternion(_glRot));
    gd.kickGroup.position.copy(GL_FRONT_HOLD).multiplyScalar(-a);
    gd.cylGroup.rotation.z = g.cylAngle;
    gd.kickGroup.rotation.x = -g.kick;
    for (let i = 0; i < GL_CHAMBERS; i++) gd.rounds[i].visible = !!g.chambers[i];
}
