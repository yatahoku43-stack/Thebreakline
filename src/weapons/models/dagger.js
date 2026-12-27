const DAGGER = {
    magSize: 2,
    reserve: 60,
    burstGap: 0.13,
    release: 0.07,
    throwDur: 0.32,
    reloadDelay: 0.18,
    reloadDuration: 0.95,
    reloadReveal: 0.45,
    equipDuration: 0.45,
    moveSpeedMul: 1.1,
    stickLife: 6,
};
const DAGGER_BLADE_MID = new THREE.Vector3(0, 0, 0.19);
const DAGGER_SCALE = 1.2;
const DAGGER_LEN = 0.38 * DAGGER_SCALE;
const DAGGER_TIP_UP = 0.5;

const DAGGER_PARTS = (() => {
    const steel = new THREE.MeshStandardMaterial({
        color: 0xc9d0de,
        roughness: 0.28,
        metalness: 0.35,
        side: THREE.DoubleSide,
    });
    const fuller = new THREE.MeshStandardMaterial({
        color: 0x15181f,
        roughness: 0.45,
        metalness: 0.25,
        side: THREE.DoubleSide,
    });
    const grip = new THREE.MeshStandardMaterial({ color: 0x16181e, roughness: 0.6, metalness: 0.1 });
    const wrap = new THREE.MeshStandardMaterial({ color: 0x0c0d11, roughness: 0.75 });

    const t = 0.0048;
    const stations = [
        [0.072, 0.017],
        [0.1, 0.0225],
        [0.2, 0.024],
        [0.268, 0.015],
        [0.305, 0],
    ];
    const sec = (w) => [
        [0, w],
        [t, 0.42 * w],
        [t, -0.42 * w],
        [0, -w],
        [-t, -0.42 * w],
        [-t, 0.42 * w],
    ];
    const pos = [],
        groups = [];
    const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    const faceMat = [0, 1, 0, 0, 1, 0];
    const byMat = [[], []];
    for (let i = 0; i < stations.length - 1; i++) {
        const [z0, w0] = stations[i],
            [z1, w1] = stations[i + 1];
        const A = sec(w0),
            B = sec(w1);
        for (let k = 0; k < 6; k++) {
            const k2 = (k + 1) % 6;
            byMat[faceMat[k]].push([
                [A[k][0], A[k][1], z0],
                [A[k2][0], A[k2][1], z0],
                [B[k2][0], B[k2][1], z1],
                [B[k][0], B[k][1], z1],
            ]);
        }
    }
    let start = 0;
    for (let m = 0; m < 2; m++) {
        for (const [a, b, c, d] of byMat[m]) quad(a, d, c, b);
        const n = byMat[m].length * 6;
        groups.push([start, n, m]);
        start += n;
    }
    const blade = new THREE.BufferGeometry();
    blade.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    for (const [s, n, m] of groups) blade.addGroup(s, n, m);
    blade.computeVertexNormals();

    const shape = new THREE.Shape();
    const L0 = -0.078,
        L1 = 0.056;
    shape.moveTo(L0 + 0.012, -0.0165);
    shape.lineTo(L1, -0.0125);
    shape.lineTo(L1, 0.0125);
    shape.lineTo(L0 + 0.012, 0.0165);
    shape.quadraticCurveTo(L0, 0.0165, L0, 0.004);
    shape.lineTo(L0, -0.004);
    shape.quadraticCurveTo(L0, -0.0165, L0 + 0.012, -0.0165);
    for (const cx of [-0.058, -0.031, -0.004, 0.023]) {
        const h = new THREE.Path();
        for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const x = cx + Math.cos(a) * 0.0095,
                y = Math.sin(a) * 0.0068;
            if (k === 0) h.moveTo(x, y);
            else h.lineTo(x, y);
        }
        h.closePath();
        shape.holes.push(h);
    }
    const gripGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.011,
        bevelEnabled: true,
        bevelThickness: 0.002,
        bevelSize: 0.0018,
        bevelSegments: 1,
        curveSegments: 4,
    });
    gripGeo.translate(0, 0, -0.0055);
    gripGeo.rotateY(-Math.PI / 2);

    const wrapGeo = new THREE.CylinderGeometry(0.0125, 0.0135, 0.0055, 8);
    wrapGeo.rotateX(Math.PI / 2);
    wrapGeo.scale(0.75, 1.25, 1);
    return { steel, fuller, grip, wrap, blade, gripGeo, wrapGeo };
})();

function addDaggerMeshes(parent) {
    const P = DAGGER_PARTS;
    parent.add(new THREE.Mesh(P.blade, [P.steel, P.fuller]));
    parent.add(new THREE.Mesh(P.gripGeo, P.grip));
    for (let i = 0; i < 4; i++) {
        const w = new THREE.Mesh(P.wrapGeo, P.wrap);
        w.position.z = 0.056 + i * 0.005;
        w.rotation.z = i * 0.35;
        parent.add(w);
    }
    return parent;
}
function buildDaggerModel() {
    const wrapper = new THREE.Group();
    const spinGroup = new THREE.Group();
    const kickGroup = new THREE.Group();
    const body = new THREE.Group();
    wrapper.add(spinGroup);
    spinGroup.add(kickGroup);
    kickGroup.add(body);
    addDaggerMeshes(body);
    body.scale.setScalar(DAGGER_SCALE);
    kickGroup.rotation.x = -DAGGER_TIP_UP;
    wrapper.userData = {
        isDagger: true,
        isHd: 'dagger',
        body: body,
        rightHanded: true,
        ownViewRig: true,
        spinGroup,
        kickGroup,
        gun: {
            magAmmo: DAGGER.magSize,
            maxAmmo: DAGGER.magSize,
            reserve: DAGGER.reserve,
            chamber: 'EMPTY',
            isMagIn: true,
            lastFireTime: -999,
            reloading: false,
        },
    };
    return applyPlasticFinish(wrapper);
}

function buildDaggerTracer() {
    const root = new THREE.Group();
    const spin = new THREE.Group();
    const inner = addDaggerMeshes(new THREE.Group());
    inner.rotation.x = -Math.PI / 2;
    inner.scale.setScalar(DAGGER_SCALE);
    inner.position.y = -0.114 * DAGGER_SCALE;
    spin.add(inner);
    root.add(spin);
    root.userData.tracerLen = DAGGER_LEN;
    root.userData.spin = spin;
    root.traverse((o) => {
        o.castShadow = false;
        o.raycast = () => {};
    });
    return root;
}
function roundRefillDagger(gunData) {
    const g = gunData.gun;
    g.magAmmo = DAGGER.magSize;
    g.reserve = DAGGER.reserve;
    if (gunData === heldDaggerModel.userData) resetDaggerLocalState();
}
const heldDaggerModel = buildDaggerModel();
WEAPON_REGISTRY.dagger = {
    key: 'dagger',
    refillAmmo: roundRefillDagger,
    duelReserve: false,
    isRifle: false,
    buildModel: buildDaggerModel,
    scale: 1,
    armStretch: 1.0,
    drawPoseConfig: REVOLVER_DRAW_POSE_CONFIG,
    aimPoseConfig: REVOLVER_AIM_POSE_CONFIG,
};
