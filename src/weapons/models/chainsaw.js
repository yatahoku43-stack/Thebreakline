const CHAINSAW = {
    damage: 60,
    cooldown: 0.6,
    swingDuration: 0.5,
    moveSpeedMul: 0.9,
    fuelMax: 150,
    fuelPerSec: 15,
    boostSpeedMul: 1.85,
    boostDps: 180,
    boostTick: 0.2,
    cooldownAfter: 8,
    regenEvery: 5,
    regenAmount: 75,
    startDuration: 1.15,
    stopDuration: 0.25,
    equipDuration: 0.7,
    boostReach: 0.55,
};
const CHAINSAW_ARM_STRETCH = 1.2;
const CHAINSAW_GEO = {
    frontGrip: new THREE.Vector3(0, 0.205, 0.215),
    starter: new THREE.Vector3(-0.085, 0.085, 0.1),
    barStart: 0.31,
    barEnd: 0.8,
    barHalfH: 0.062,
    barY: 0.0,
};
function buildChainsawModel() {
    const wrapper = new THREE.Group();
    const tiltGroup = new THREE.Group();
    const shakeGroup = new THREE.Group();
    const body = new THREE.Group();
    wrapper.add(tiltGroup);
    tiltGroup.add(shakeGroup);
    shakeGroup.add(body);
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf07818, roughness: 0.5, metalness: 0.1 });
    const orangeDarkMat = new THREE.MeshStandardMaterial({ color: 0xc85a0c, roughness: 0.55, metalness: 0.1 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1c2230, roughness: 0.6, metalness: 0.1 });
    const barMat = new THREE.MeshStandardMaterial({ color: 0x6f7aa0, roughness: 0.45, metalness: 0.2 });
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x4b5578, roughness: 0.5, metalness: 0.2 });
    const toothMat = new THREE.MeshStandardMaterial({ color: 0x53607f, roughness: 0.4, metalness: 0.3 });
    const G = CHAINSAW_GEO;
    const box = (w, h, d, mat, x, y, z, parent) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        (parent || body).add(m);
        return m;
    };

    box(0.13, 0.16, 0.25, orangeMat, 0, 0.03, 0.18);
    box(0.118, 0.03, 0.23, orangeDarkMat, 0, 0.125, 0.175);
    box(0.12, 0.05, 0.06, orangeDarkMat, 0, -0.03, 0.08);
    for (const sx of [-1, 1]) {
        for (let i = 0; i < 4; i++) box(0.006, 0.014, 0.05, plateMat, sx * 0.067, 0.07 - i * 0.026, 0.11);
        for (const [y, z] of [
            [0.09, 0.28],
            [-0.03, 0.28],
            [0.09, 0.07],
        ]) {
            const b = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 8), plateMat);
            b.rotation.z = Math.PI / 2;
            b.position.set(sx * 0.067, y, z);
            body.add(b);
        }
    }

    box(0.024, 0.09, 0.11, plateMat, -0.02, 0.0, 0.3);

    box(0.034, 0.036, 0.13, blackMat, 0, 0, -0.015);
    box(0.03, 0.09, 0.03, blackMat, 0, -0.035, -0.08);
    box(0.03, 0.03, 0.15, blackMat, 0, -0.08, -0.005);
    box(0.03, 0.05, 0.03, blackMat, 0, -0.06, 0.065);

    for (const sx of [-1, 1]) box(0.024, 0.1, 0.028, blackMat, sx * 0.06, 0.16, G.frontGrip.z);
    box(0.144, 0.028, 0.03, blackMat, 0, G.frontGrip.y, G.frontGrip.z);
    box(0.024, 0.024, 0.09, blackMat, -0.06, 0.145, G.frontGrip.z + 0.05);

    const starter = new THREE.Group();
    starter.position.copy(G.starter);
    body.add(starter);
    box(0.016, 0.016, 0.06, blackMat, 0, 0, 0, starter);
    const cordMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 5), cordMat);
    cord.visible = false;
    body.add(cord);

    const barLen = G.barEnd - G.barStart;
    box(0.016, G.barHalfH * 2, barLen, barMat, 0, G.barY, G.barStart + barLen / 2);
    const tipGeo = new THREE.CylinderGeometry(G.barHalfH, G.barHalfH, 0.016, 16, 1, false, 0, Math.PI);
    tipGeo.rotateZ(Math.PI / 2);
    const tip = new THREE.Mesh(tipGeo, barMat);
    tip.position.set(0, G.barY, G.barEnd);
    body.add(tip);

    const teeth = [];
    const toothGeo = new THREE.ConeGeometry(0.014, 0.034, 4);
    const chainGroup = new THREE.Group();
    body.add(chainGroup);
    const perim = 2 * barLen + Math.PI * G.barHalfH;
    const N = 26;
    for (let i = 0; i < N; i++) {
        const t = new THREE.Mesh(toothGeo, toothMat);
        chainGroup.add(t);
        teeth.push(t);
    }
    wrapper.userData = {
        isChainsaw: true,
        tiltGroup,
        shakeGroup,
        body,
        teeth,
        starter,
        cord,
        chainPerim: perim,
        chain: { phase: 0 },
        gun: { chainPhase: 0 },
    };
    applyChainsawChain(wrapper.userData);
    return applyPlasticFinish(wrapper);
}

function applyChainsawChain(gd) {
    const G = CHAINSAW_GEO;
    const barLen = G.barEnd - G.barStart,
        r = G.barHalfH,
        P = gd.chainPerim,
        N = gd.teeth.length;
    for (let i = 0; i < N; i++) {
        let s = ((i / N) * P + gd.gun.chainPhase) % P;
        if (s < 0) s += P;
        const t = gd.teeth[i];
        if (s < barLen) {
            t.position.set(0, G.barY + r + 0.012, G.barStart + s);
            t.rotation.set(0, 0, 0);
        } else if (s < barLen + Math.PI * r) {
            const a = (s - barLen) / r;
            t.position.set(0, G.barY + Math.cos(a) * (r + 0.012), G.barEnd + Math.sin(a) * (r + 0.012));
            t.rotation.set(a, 0, 0);
        } else {
            const u = s - barLen - Math.PI * r;
            t.position.set(0, G.barY - r - 0.012, G.barEnd - u);
            t.rotation.set(Math.PI, 0, 0);
        }
    }
}

const CHAINSAW_AIM_POSE_CONFIG = Object.assign({}, AIM_POSE_CONFIG, {
    shoulderAngle: -2.234,
    shoulderYaw: -0.046,
    elbowAngle: 1.777,
    elbowYaw: 0.631,
    wristAngle: 0.925,
    wristYaw: 0.459,
    offShoulderAngle: -1.888,
    offShoulderYaw: 0.531,
    offElbowAngle: 0.221,
    offElbowYaw: -0.957,
    offWristAngle: 0.674,
    offWristYaw: -0.039,
});

const CHAINSAW_DRAW_POSE_CONFIG = Object.assign({}, AR_DRAW_POSE_CONFIG, {
    shoulderAngle: -1.0,
    shoulderYaw: 0.4,
    elbowAngle: 0.8,
    elbowYaw: 0.3,
    offShoulderAngle: -1.0,
    offShoulderYaw: -0.4,
    offElbowAngle: 0.6,
    offElbowYaw: -0.5,
});
const heldChainsawModel = buildChainsawModel();
