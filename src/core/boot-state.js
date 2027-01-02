// 写真キャッシュ
// 武器とマップのサムネをlocalStorageに保存しておく。BL_BUILD_IDが変わったら作り直し
const BL_BUILD_ID = '__BL_BUILD_ID__';
const BL_PHOTO_CACHE_KEY = 'breakline_photo_cache_v1';
let blPhotoCache = null,
    blPhotoSaveTimer = 0;
function blPhotoCacheOn() {
    return BL_BUILD_ID.indexOf('__') !== 0;
}

function blPhotoCacheLoad() {
    if (blPhotoCache) return blPhotoCache;
    blPhotoCache = { id: BL_BUILD_ID, v: {} };
    if (!blPhotoCacheOn()) return blPhotoCache;
    try {
        const raw = localStorage.getItem(BL_PHOTO_CACHE_KEY);
        if (raw) {
            const o = JSON.parse(raw);
            if (o && o.id === BL_BUILD_ID && o.v && typeof o.v === 'object') blPhotoCache.v = o.v;
        }
    } catch (e) {}
    return blPhotoCache;
}

function blPhotoCacheGet(k) {
    const u = blPhotoCacheLoad().v[k];
    return typeof u === 'string' && u.indexOf('data:image/') === 0 ? u : null;
}

function blPhotoCachePut(k, url) {
    if (!url || !blPhotoCacheOn()) return;
    blPhotoCacheLoad().v[k] = url;
    clearTimeout(blPhotoSaveTimer);
    blPhotoSaveTimer = setTimeout(() => {
        try {
            localStorage.setItem(BL_PHOTO_CACHE_KEY, JSON.stringify(blPhotoCache));
        } catch (e) {}
    }, 1500);
}

// 撮影済みの画像(weaponimg/<武器>.png と mapimg/<マップ>.jpg)
// 置いてあれば起動時に撮影しない。無いものだけ今まで通りその場で撮る
// 作り直す時は tools/make-photos.js を実行する(武器やマップの見た目を変えた時)
const BL_STATIC_WEAPON_DIR = 'weaponimg/',
    BL_STATIC_MAP_DIR = 'mapimg/';
var blStaticWeapon = {},
    blStaticMap = {};
function blStaticUrl(dir, name, ext) {
    return (
        (typeof window !== 'undefined' && window.BL_BASE ? window.BL_BASE : './') +
        dir +
        encodeURIComponent(name) +
        '.' +
        ext
    );
}

function blStaticLoad(url) {
    return new Promise((resolve) => {
        const im = new Image();
        const t = setTimeout(() => resolve(false), 8000);
        im.onload = () => {
            clearTimeout(t);
            resolve(im.naturalWidth > 0);
        };
        im.onerror = () => {
            clearTimeout(t);
            resolve(false);
        };
        im.src = url;
    });
}

function blStaticPreload(weaponKeys, mapKeys) {
    const jobs = [];
    for (const k of weaponKeys) {
        const u = blStaticUrl(BL_STATIC_WEAPON_DIR, k, 'png');
        jobs.push(
            blStaticLoad(u).then((ok) => {
                if (ok) blStaticWeapon[k] = u;
            })
        );
    }
    for (const m of mapKeys) {
        const u = blStaticUrl(BL_STATIC_MAP_DIR, m, 'jpg');
        jobs.push(
            blStaticLoad(u).then((ok) => {
                if (ok) blStaticMap[m] = u;
            })
        );
    }
    return Promise.all(jobs);
}

const DEFAULT_PLAYER_MODEL_CONFIG = { bodyHeight: 1.8, bodyWidth: 0.6 };
const WALK_ANIM_CONFIG = {
    stepsPerSecond: 1.15,
    legSwingAngle: 0.62,
    kneeBendAngle: 0.85,
    armSwingAngle: 0.42,
    bounceHeight: 0.035,
    bodyRollAngle: 0.05,
    forwardLean: 0.04,
    returnSpeed: 8,
};

const JUMP_ANIM_CONFIG = {
    poseSpeed: 10,
    riseHipAngle: -0.18,
    riseKneeAngle: 0.55,
    riseArmAngle: 0.35,
    riseLean: 0.06,
    fallHipAngle: 0.22,
    fallKneeAngle: 0.3,
    fallArmAngle: -0.15,
    fallLean: 0.08,
    landDuration: 0.22,
    landSquatDepth: 0.09,
    landKneeAngle: 0.5,
};

// 体の寸法。肩の位置(shX)と高さは昔のまま(全部の武器の構えがこれに合わせてある)。胴を細くした分のすき間は、肩の玉でつなぐ
const BODY = {
    headR: 0.32,
    headY: 1.32,
    tw: 0.46,
    th: 0.42,
    td: 0.24,
    shX: 0.33,
    legX: 0.125,
    out: 1.16,
    outT: 1.14,
    hand: [0.084, 0.08, 0.126],
    joint: 0.074,
    ua: [0.055, 0.048],
    la: [0.045, 0.039],
    wr: [0.039, 0.036],
    ul: [0.066, 0.056],
    ll: [0.055, 0.045],
    headK: 0.8,
    shoeK: 0.9,
};

// 当たり判定は、黒い輪郭まで含めた大きさで見る(見えている所に当てれば当たる)
function bodyHitRaycast(geo) {
    const p = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()),
        tmp = [];
    return function (rc, out) {
        p.matrixWorld = this.matrixWorld;
        tmp.length = 0;
        p.raycast(rc, tmp);
        for (const h of tmp) {
            h.object = this;
            out.push(h);
        }
    };
}

function createPlayerModel(playerConfig, colorHex) {
    const group = new THREE.Group();
    const bodyColor = colorHex || 0xf0f0f0;
    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.BackSide });
    const skinMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.5 });
    const limbMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.6 });

    const headRadius = BODY.headR;
    const headY = BODY.headY;
    const headBottomY = headY - headRadius;

    const headOutline = new THREE.Mesh(new THREE.SphereGeometry(headRadius * BODY.out, 20, 16), outlineMat);
    headOutline.position.y = headY;
    const head = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 20, 16), skinMat);
    head.position.y = headY;
    head.castShadow = true;
    head.raycast = bodyHitRaycast(headOutline.geometry);
    head.userData.hitGeo = headOutline.geometry;
    group.add(headOutline, head);

    const torsoWidth = BODY.tw;
    const torsoHeight = BODY.th;
    const torsoDepth = BODY.td;
    const torsoY = headBottomY - 0.02 - torsoHeight / 2;
    const hipY = torsoY - torsoHeight / 2;

    const torsoOutline = new THREE.Mesh(
        new THREE.BoxGeometry(torsoWidth * BODY.outT, torsoHeight * BODY.outT, torsoDepth * BODY.outT),
        outlineMat
    );
    torsoOutline.position.y = torsoY;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(torsoWidth, torsoHeight, torsoDepth), skinMat);
    torso.position.y = torsoY;
    torso.castShadow = true;
    torso.raycast = bodyHitRaycast(torsoOutline.geometry);
    torso.userData.hitGeo = torsoOutline.geometry;
    group.add(torsoOutline, torso);

    const shoulderY = torsoY + torsoHeight * 0.35;

    const upperLegLen = hipY * 0.52;
    const lowerLegLen = hipY - upperLegLen;
    const upperLegGeo = new THREE.CylinderGeometry(BODY.ul[0], BODY.ul[1], upperLegLen, 6);
    const lowerLegGeo = new THREE.CylinderGeometry(BODY.ll[0], BODY.ll[1], lowerLegLen, 6);
    const legHips = [];
    const legKnees = [];
    [-1, 1].forEach((side) => {
        const hipPivot = new THREE.Group();
        hipPivot.position.set(side * BODY.legX, hipY, 0);
        const upperLeg = new THREE.Mesh(upperLegGeo, limbMat);
        upperLeg.position.y = -upperLegLen / 2;
        upperLeg.castShadow = true;
        hipPivot.add(upperLeg);

        const kneePivot = new THREE.Group();
        kneePivot.position.y = -upperLegLen;
        const lowerLeg = new THREE.Mesh(lowerLegGeo, limbMat);
        lowerLeg.position.y = -lowerLegLen / 2;
        lowerLeg.castShadow = true;
        kneePivot.add(lowerLeg);
        hipPivot.add(kneePivot);

        group.add(hipPivot);
        legHips.push(hipPivot);
        legKnees.push(kneePivot);
    });

    const armLength = torsoHeight * 1.35;
    const upperArmLen = armLength * 0.5;
    const lowerArmLen = (armLength - upperArmLen) * 0.86;
    const wristLen = (armLength - upperArmLen) * 0.14;
    const upperArmGeo = new THREE.CylinderGeometry(BODY.ua[0], BODY.ua[1], upperArmLen, 6);
    const lowerArmGeo = new THREE.CylinderGeometry(BODY.la[0], BODY.la[1], lowerArmLen, 6);
    const wristGeo = new THREE.CylinderGeometry(BODY.wr[0], BODY.wr[1], Math.max(0.001, wristLen), 6);
    const handGeo = new THREE.BoxGeometry(BODY.hand[0], BODY.hand[1], BODY.hand[2]);
    const jointGeo = new THREE.SphereGeometry(BODY.joint, 10, 8),
        shoulderJoints = [];
    const armShoulders = [];
    const armElbows = [];
    const armWrists = [];
    const handGroups = [];
    const gunAttachPoints = [];

    const upperArmMeshes = [];
    const lowerArmMeshes = [];

    const aimPitchPivot = new THREE.Group();
    aimPitchPivot.position.y = shoulderY;

    [-1, 1].forEach((side) => {
        const shoulderPivot = new THREE.Group();

        shoulderPivot.position.set(side * BODY.shX, 0, 0);

        shoulderPivot.rotation.order = 'YXZ';
        const upperArm = new THREE.Mesh(upperArmGeo, limbMat);
        upperArm.position.y = -upperArmLen / 2;
        upperArm.castShadow = true;
        shoulderPivot.add(upperArm);
        const joint = new THREE.Mesh(jointGeo, limbMat);
        shoulderPivot.add(joint);
        shoulderJoints.push(joint);
        upperArmMeshes.push(upperArm);

        const elbowPivot = new THREE.Group();
        elbowPivot.position.y = -upperArmLen;
        elbowPivot.rotation.order = 'YXZ';
        const lowerArm = new THREE.Mesh(lowerArmGeo, limbMat);
        lowerArm.position.y = -lowerArmLen / 2;
        lowerArm.castShadow = true;
        elbowPivot.add(lowerArm);
        lowerArmMeshes.push(lowerArm);

        const wristPivot = new THREE.Group();
        wristPivot.position.y = -lowerArmLen;
        wristPivot.rotation.order = 'YXZ';
        const wristMesh = new THREE.Mesh(wristGeo, limbMat);
        wristMesh.position.y = -wristLen / 2;
        wristMesh.castShadow = true;
        wristPivot.add(wristMesh);
        elbowPivot.add(wristPivot);

        const hand = new THREE.Mesh(handGeo, skinMat);
        hand.position.y = -wristLen - 0.045;
        hand.castShadow = true;
        wristPivot.add(hand);

        const gunAttach = new THREE.Group();
        gunAttach.position.copy(hand.position);
        wristPivot.add(gunAttach);

        shoulderPivot.add(elbowPivot);
        aimPitchPivot.add(shoulderPivot);
        armShoulders.push(shoulderPivot);
        armElbows.push(elbowPivot);
        armWrists.push(wristPivot);
        handGroups.push(hand);
        gunAttachPoints.push(gunAttach);
    });

    const upperBody = new THREE.Group();
    upperBody.add(headOutline, head, torsoOutline, torso, aimPitchPivot);
    group.add(upperBody);

    group.userData = {
        legHips,
        legKnees,
        armPivots: armShoulders,
        armElbows,
        armWrists,
        gunAttachPoints,
        upperBody,
        aimPitchPivot,

        head,
        torso,
        skinDims: {
            headY,
            headR: headRadius,
            torsoY,
            tw: torsoWidth,
            th: torsoHeight,
            td: torsoDepth,
            sx: BODY.shX,
            lowerLegLen,
        },

        upperArmMeshes,
        lowerArmMeshes,
        upperArmLen,
        lowerArmLen,
        armStretch: 1.0,
        bodyColorHex: bodyColor,

        firstPersonHiddenParts: [headOutline, head, torsoOutline, torso, ...shoulderJoints, ...legHips],
        walkPhase: 0,
        baseUpperBodyY: 0,
        heldGun: null,
        isAiming: false,
    };
    return group;
}
