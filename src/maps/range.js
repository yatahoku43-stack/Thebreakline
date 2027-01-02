const colliders = [];
const duelColliders = [];

function registerColliderInto(list, x, y, z, w, h, d) {
    list.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y,
        maxY: y + h,
        minZ: z - d / 2,
        maxZ: z + d / 2,
    });
}

function registerCollider(x, y, z, w, h, d) {
    registerColliderInto(colliders, x, y, z, w, h, d);
}

function spawnBlock(x, y, z, w, h, d) {
    addBlock(x, y, z, w, h, d, arenaGroup);
    registerCollider(x, y, z, w, h, d);
}

function spawnDuelBlock(x, y, z, w, h, d) {
    addBlock(x, y, z, w, h, d, duelArenaGroup);
    registerColliderInto(duelColliders, x, y, z, w, h, d);
}

function spawnGateStructure(cx, cz, scale) {
    const legW = 1.0 * scale,
        legH = 2.2 * scale,
        legD = 1.0 * scale;
    const gap = 2.4 * scale;
    spawnBlock(cx - gap / 2, 0, cz, legW, legH, legD);
    spawnBlock(cx + gap / 2, 0, cz, legW, legH, legD);
    const topW = gap + legW * 1.6,
        topH = 1.1 * scale,
        topD = legD * 1.6;
    spawnBlock(cx, legH, cz, topW, topH, topD);
}

function spawnPillar(x, z, w, h, d) {
    spawnBlock(x, 0, z, w, h, d);
}

function spawnSlab(x, z, w, h, d) {
    spawnBlock(x, 0, z, w, h, d);
}

const rng = (() => {
    let seed = 42;
    return () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    };
})();

const DUMMY_MAX_HEALTH = 150;
const dummyTargets = [];
const dummyHitMeshes = [];
const DPS_WINDOW = 4.0;
const dpsLabels = [];

const RANGE_OUTER_HALF_X = 34;
const RANGE_OUTER_MIN_Z = -26;
const RANGE_OUTER_MAX_Z = 26;
const RANGE_UNDER_Y = -6;
const RANGE_MID_Z = (RANGE_OUTER_MIN_Z + RANGE_OUTER_MAX_Z) / 2;
const RANGE_SPAN_Z = RANGE_OUTER_MAX_Z - RANGE_OUTER_MIN_Z;

const RANGE_JUMP_PADS = [];
const rangeMovingDummies = [];

const RANGE_BOT_SPOTS = {
    ar: { x: 20, z: 22.5, yaw: Math.PI, y: -6 },
    grenade: { x: 7, z: 22.5, yaw: Math.PI, y: -6 },
};

const RANGE_TILE_TEX = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256; // 1ます128px。細くうすい線と、交わる所の太い十字
    const g = c.getContext('2d');
    for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
            const x = i * 128,
                y = j * 128,
                grd = g.createLinearGradient(x, y, x + 128, y + 128);
            grd.addColorStop(0, '#fbfcfe');
            grd.addColorStop(1, '#f1f3f7');
            g.fillStyle = grd;
            g.fillRect(x, y, 128, 128);
        }
    g.fillStyle = '#d3d6df';
    for (const p of [0, 128, 256]) {
        g.fillRect(p - 2, 0, 4, 256);
        g.fillRect(0, p - 2, 256, 4);
    }
    g.fillStyle = '#a9adba';
    for (const px of [0, 128, 256])
        for (const py of [0, 128, 256]) {
            g.fillRect(px - 14, py - 4, 28, 8);
            g.fillRect(px - 4, py - 14, 8, 28);
        }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
})();
const rangeTileMat = new THREE.MeshStandardMaterial({
    map: RANGE_TILE_TEX,
    color: 0xecedf4,
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.0,
});

const RANGE_FACE_SHADES = [0xd9dce3, 0xd4d7df, 0xb3b0b2, 0xa4a9b4, 0xe1e4ea, 0xcdd1d9];
function makeRangeBlockGeometry(w, h, d) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const reps = [
        [d, h],
        [d, h],
        [w, d],
        [w, d],
        [w, h],
        [w, h],
    ];
    const uv = geo.attributes.uv,
        col = new Float32Array(uv.count * 3),
        c = new THREE.Color();
    for (let f = 0; f < 6; f++) {
        c.setHex(RANGE_FACE_SHADES[f]);
        for (let k = 0; k < 4; k++) {
            const i = f * 4 + k;
            uv.setXY(i, (uv.getX(i) * reps[f][0]) / 2, (uv.getY(i) * reps[f][1]) / 2);
            col[i * 3] = c.r;
            col[i * 3 + 1] = c.g;
            col[i * 3 + 2] = c.b;
        }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
}

function rangeBlock(x, y, z, w, h, d, collide) {
    const m = new THREE.Mesh(makeRangeBlockGeometry(w, h, d), rangeTileMat);
    m.userData.gridBlock = true;
    m.position.set(x, y + h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    arenaGroup.add(m);
    if (collide !== false) registerCollider(x, y, z, w, h, d);
    return m;
}
{
    const HX = RANGE_OUTER_HALF_X,
        Z0 = RANGE_OUTER_MIN_Z,
        Z1 = RANGE_OUTER_MAX_Z,
        ZC = RANGE_MID_Z;
    const B = rangeBlock;

    function stairs(x0, z0, dx, dz, steps, width, run, rise, y0) {
        for (let i = 0; i < steps; i++) {
            const t = (i + 0.5) * run,
                h = rise * (i + 1);
            if (dx !== 0) B(x0 + dx * t, y0 || 0, z0, run + 0.01, h, width);
            else B(x0, y0 || 0, z0 + dz * t, width, h, run + 0.01);
        }
    }

    const latticeTex = (() => {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 128;
        const g = c.getContext('2d');
        g.clearRect(0, 0, 64, 128);
        g.strokeStyle = '#ffffff';
        g.lineWidth = 5;
        g.strokeRect(3, 0, 58, 128);
        for (let y = 0; y < 128; y += 32) {
            g.beginPath();
            g.moveTo(3, y);
            g.lineTo(61, y + 32);
            g.moveTo(61, y);
            g.lineTo(3, y + 32);
            g.moveTo(3, y);
            g.lineTo(61, y);
            g.stroke();
        }
        const t = new THREE.CanvasTexture(c);
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        return t;
    })();
    const latticeMat = new THREE.MeshStandardMaterial({
        color: 0x9aa1ad,
        map: latticeTex,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
        roughness: 0.5,
        metalness: 0.3,
    });
    function lattice(x, y, z, w, h, d) {
        const g = new THREE.BoxGeometry(w, h, d);
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * h) / Math.max(w, d) / 2);
        const m = new THREE.Mesh(g, latticeMat);
        m.position.set(x, y + h / 2, z);
        m.castShadow = true;
        m.userData.gridBlock = true;
        arenaGroup.add(m);
        registerCollider(x, y, z, w * 0.6, h, d * 0.6);
    }

    const wireMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.6 });
    const wireSegs = [];
    function wire(a, b) {
        wireSegs.push([a[0], a[2], b[0], b[2]]);
        const A = new THREE.Vector3(...a),
            Bv = new THREE.Vector3(...b);
        const len = A.distanceTo(Bv);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 5), wireMat);
        m.position.copy(A).add(Bv).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.clone().sub(A).normalize());
        m.userData.gridBlock = true;
        arenaGroup.add(m);

        const lo = a[1] < b[1] ? A : Bv;
        B(lo.x, Math.max(0, lo.y - 0.05), lo.z, 0.6, 0.3, 0.6);
    }

    function tower(x, z, s, h, wires) {
        B(x, 0, z, s, h, s);
        if (wires)
            for (const [dx, dz] of wires)
                wire([x + Math.sign(dx) * s * 0.3, h - 0.6, z + Math.sign(dz) * s * 0.3], [x + dx, 0.15, z + dz]);
    }

    const padBaseMat = new THREE.MeshStandardMaterial({ color: 0x5b616d, roughness: 0.4, metalness: 0.2 });
    const padGlowMat = new THREE.MeshStandardMaterial({
        color: 0xbff4ff,
        emissive: 0x38c8ff,
        emissiveIntensity: 1.4,
        roughness: 0.3,
    });
    const padArrowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9eeaff, emissiveIntensity: 1.0 });
    RANGE_JUMP_PADS.glowMat = padGlowMat;
    function jumpPad(x, y, z, to) {
        const top = y + 0.2;
        const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 2.6), padBaseMat);
        base.position.set(x, y + 0.1, z);
        base.castShadow = true;
        base.receiveShadow = true;
        base.userData.gridBlock = true;
        arenaGroup.add(base);
        registerCollider(x, y, z, 2.6, 0.2, 2.6);
        const glow = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.03, 2.0), padGlowMat);
        glow.position.set(x, top + 0.015, z);
        glow.userData.noMerge = true;
        arenaGroup.add(glow);

        const dir = Math.atan2(to.x - x, to.z - z);
        const sh = new THREE.Shape();
        sh.moveTo(0, 0.55);
        sh.lineTo(0.4, 0);
        sh.lineTo(0.15, 0);
        sh.lineTo(0.15, -0.5);
        sh.lineTo(-0.15, -0.5);
        sh.lineTo(-0.15, 0);
        sh.lineTo(-0.4, 0);
        sh.closePath();
        const arrow = new THREE.Mesh(new THREE.ShapeGeometry(sh), padArrowMat);
        arrow.rotation.set(-Math.PI / 2, dir + Math.PI, 0, 'YXZ');
        arrow.position.set(x, top + 0.04, z);
        arrow.userData.noMerge = true;
        arenaGroup.add(arrow);
        RANGE_JUMP_PADS.push({ x, z, top, half: 1.25, to, launch: null });
    }

    function sign(x, y, z, yaw, title, sub, base) {
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 160;
        const g = c.getContext('2d');
        g.fillStyle = '#f7f8fb';
        g.fillRect(0, 0, 512, 160);
        g.fillStyle = '#38c8ff';
        g.fillRect(0, 0, 512, 10);
        g.fillStyle = '#1d2433';
        g.font = 'bold 60px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(title, 256, 70);
        g.fillStyle = '#6b7385';
        g.font = 'bold 30px sans-serif';
        g.fillText(sub, 256, 128);
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        const m = new THREE.Mesh(
            new THREE.PlaneGeometry(3.2, 1.0),
            new THREE.MeshStandardMaterial({
                map: tex,
                roughness: 0.6,
                emissive: 0xffffff,
                emissiveMap: tex,
                emissiveIntensity: 0.25,
            })
        );
        m.position.set(x, y, z);
        m.rotation.y = yaw;
        m.userData.noMerge = true;
        arenaGroup.add(m);
        B(x - Math.sin(yaw) * 0.08, base || 0, z - Math.cos(yaw) * 0.08, 0.25, y - 0.5 - (base || 0), 0.25, false);
    }

    const U = RANGE_UNDER_Y,
        UH = -0.6 - U;
    {
        const W = HX * 2 + 6,
            D = RANGE_SPAN_Z + 6;

        ground.geometry.dispose();
        const gGeo = new THREE.PlaneGeometry(W, D);
        const gUv = gGeo.attributes.uv,
            gCol = new Float32Array(gUv.count * 3),
            top = new THREE.Color(RANGE_FACE_SHADES[2]);
        for (let i = 0; i < gUv.count; i++) {
            gUv.setXY(i, (gUv.getX(i) * W) / 2, (gUv.getY(i) * D) / 2);
            gCol[i * 3] = top.r;
            gCol[i * 3 + 1] = top.g;
            gCol[i * 3 + 2] = top.b;
        }
        gGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
        ground.geometry = gGeo;
        ground.material = rangeTileMat;
        ground.position.set(0, U, ZC);
        const shell = (m) => {
            m.userData.rangeLayer = 'x';
            return m;
        };

        shell(B(0, U - 6, ZC, W, 5.95, D, false));

        const DX = HX + 0.6,
            DZ = RANGE_OUTER_MAX_Z + 0.6;
        const deck = (x0, x1, z0, z1) => {
            const m = B((x0 + x1) / 2, -0.6, (z0 + z1) / 2, x1 - x0, 0.6, z1 - z0);
            m.userData.rangeLayer = 'd';
            return m;
        };
        deck(-DX, DX, 1.7, DZ);
        deck(-DX, DX, -DZ, -1.7);
        deck(-24, 24, -1.7, 1.7);

        B(0, 0, Z0 - 0.4, HX * 2 + 1.6, 1.0, 0.8);
        B(0, 0, Z1 + 0.4, HX * 2 + 1.6, 1.0, 0.8);
        B(-HX - 0.4, 0, ZC, 0.8, 1.0, RANGE_SPAN_Z);
        B(HX + 0.4, 0, ZC, 0.8, 1.0, RANGE_SPAN_Z);
        registerCollider(0, U, Z0 - 1.2, HX * 2 + 4, 50, 1);
        registerCollider(0, U, Z1 + 1.2, HX * 2 + 4, 50, 1);
        registerCollider(-HX - 1.2, U, ZC, 1, 50, RANGE_SPAN_Z + 4);
        registerCollider(HX + 1.2, U, ZC, 1, 50, RANGE_SPAN_Z + 4);

        shell(B(-HX - 0.3, U, ZC, 0.6, UH, RANGE_SPAN_Z + 1.2));
        shell(B(HX + 0.3, U, ZC, 0.6, UH, RANGE_SPAN_Z + 1.2));
        shell(B(0, U, Z0 - 0.3, HX * 2 + 1.2, UH, 0.6));
        shell(B(0, U, Z1 + 0.3, HX * 2 + 1.2, UH, 0.6));
    }

    {
        const R = 360;
        const geo = new THREE.SphereGeometry(R, 32, 16);
        const pos = geo.attributes.position,
            col = new Float32Array(pos.count * 3);
        const top = new THREE.Color(0x2d78d6),
            hor = new THREE.Color(0xbfe1f8),
            low = new THREE.Color(0xeef4fa),
            c = new THREE.Color();
        for (let i = 0; i < pos.count; i++) {
            const t = pos.getY(i) / R;
            if (t > 0) c.copy(hor).lerp(top, Math.pow(t, 0.55));
            else c.copy(hor).lerp(low, Math.min(1, -t * 3));
            col[i * 3] = c.r;
            col[i * 3 + 1] = c.g;
            col[i * 3 + 2] = c.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const dome = new THREE.Mesh(
            geo,
            new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })
        );
        dome.position.set(0, 0, ZC);
        dome.renderOrder = -1;
        dome.userData.noMerge = true;
        dome.raycast = () => {};
        arenaGroup.add(dome);

        let cs = 11;
        const cr = () => {
            cs = (cs * 16807) % 2147483647;
            return cs / 2147483647;
        };
        const cloudMat = createCloudMaterial(createCloudAlphaTexture(cr, 26, 50, 50, 18, 34), 0.95);
        let s = 5;
        const rnd = () => {
            s = (s * 16807) % 2147483647;
            return s / 2147483647;
        };
        for (let i = 0; i < 34; i++) {
            const a = rnd() * Math.PI * 2,
                d = 200 + rnd() * 120,
                y = -50 + rnd() * 70;
            const sp = new THREE.Sprite(cloudMat);
            sp.position.set(Math.cos(a) * d, y, ZC + Math.sin(a) * d);
            const sc = 70 + rnd() * 90;
            sp.scale.set(sc, sc * 0.5, 1);
            sp.raycast = () => {};
            arenaGroup.add(sp);
        }
        for (let i = 0; i < 14; i++) {
            const sp = new THREE.Sprite(cloudMat);
            sp.position.set((rnd() - 0.5) * 300, -35 - rnd() * 25, ZC + (rnd() - 0.5) * 300);
            const sc = 90 + rnd() * 80;
            sp.scale.set(sc, sc * 0.5, 1);
            sp.raycast = () => {};
            arenaGroup.add(sp);
        }
    }

    for (const sx of [-1, 1]) {
        for (let i = 1; i <= 19; i++) B(sx * (24 + 0.5 * (i - 0.5)), U, 0, 0.51, 6 - 0.3 * i, 3.4);
        B(sx * 29, 0, 1.9, 10, 1.0, 0.4);
        B(sx * 29, 0, -1.9, 10, 1.0, 0.4);
    }
    sign(-21, 2.4, -2.6, Math.PI, '地下エリアへ', 'UNDERGROUND →', 0);
    sign(21, 2.4, 2.6, 0, '地下エリアへ', '← UNDERGROUND', 0);

    {
        const UB = (x0, x1, z0, z1) => B((x0 + x1) / 2, U, (z0 + z1) / 2, x1 - x0, UH, z1 - z0);

        for (const zc of [3.3, -3.3]) {
            UB(-11, 11, zc - 0.3, zc + 0.3);
            UB(15, HX, zc - 0.3, zc + 0.3);
        }
        UB(-HX, -15, -3.6, -3.0);
        UB(-HX, -29, 3.0, 3.6);
        UB(-25, -15, 3.0, 3.6);
        UB(-0.3, 0.3, 3.6, Z1);
        UB(-0.3, 0.3, Z0, -3.6);
        UB(-20.6, -20.0, 3.6, Z1);

        const lampMat = new THREE.MeshBasicMaterial({ color: 0xeef6ff, fog: false });
        const lamp = (x, z, w, d) => {
            const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), lampMat);
            m.position.set(x, -0.62, z);
            m.userData.noMerge = true;
            m.raycast = () => {};
            arenaGroup.add(m);
        };
        for (const x of [-18, -6, 6, 18]) lamp(x, 0, 3, 0.6);
        for (const x of [-26, -13, -4]) {
            lamp(x, 15, 5, 0.6);
            lamp(x, -15, 5, 0.6);
        }
        for (const x of [6, 17, 28]) {
            lamp(x, 15, 5, 0.6);
            lamp(x, -15, 5, 0.6);
        }

        sign(-22.2, U + 3.0, 2.95, Math.PI, 'DPS測定', 'DPS TEST', U);
        sign(-8.5, U + 3.0, 2.95, Math.PI, 'ボット対戦', 'BOT ROOM / 本物のボットAI', U);
        sign(-8.5, U + 3.0, -2.95, 0, '屋内戦', 'CQB MAZE', U);
        sign(8.5, U + 3.0, -2.95, 0, '動く的', 'MOVING TARGETS', U);
        sign(8.5, U + 3.0, 2.95, Math.PI, '実戦エリア', '近づくと撃ってくる', U);

        B(-27, U, 10, 9, 1.1, 0.6);
        spawnDummyTarget(-31, 19.5, Math.PI, { isDps: true, y: U });
        spawnDummyTarget(-27, 22, Math.PI, { isDps: true, y: U });
        spawnDummyTarget(-23, 19.5, Math.PI, { isDps: true, y: U });

        B(-15, U, 10, 3, 1.1, 0.8);
        B(-6, U, 12, 3.4, 1.1, 0.8);
        B(-10, U, 15.5, 0.8, 2.2, 3);
        B(-17, U, 18.5, 2, 1.1, 2);
        B(-3, U, 18.5, 2, 2.2, 2);
        B(-16, U, 23, 1.2, 1.1, 1.2);

        {
            const MH = 3.4,
                mwx = (x0, x1, z) => B((x0 + x1) / 2, U, z, x1 - x0, MH, 0.6),
                mwz = (z0, z1, x) => B(x, U, (z0 + z1) / 2, 0.6, MH, z1 - z0);
            mwz(-26, -21, -18.3);
            mwz(-18.5, -8, -18.3);
            mwz(-5.5, -3.6, -18.3);
            mwx(-18, -9, -12.3);
            mwx(-6, -0.3, -12.3);
            mwx(-34, -27, -14.5);
            mwz(-26, -20, -27.3);
            B(-13, U, -8.5, 1.2, 1.1, 1.2);
            B(-8.5, U, -7, 1.2, 1.1, 1.2);
            B(-24, U, -18, 1.2, 1.1, 1.2);
            [
                [-4, -6.2, 0],
                [-16.3, -10.5, 0],
                [-4, -24, 0],
                [-14, -18, 0],
                [-31, -7, Math.PI * 0.5],
                [-23, -10, 0],
                [-31, -23, 0],
                [-22, -23.5, 0],
            ].forEach(([x, z, r]) => spawnDummyTarget(x, z, r, { y: U }));
        }

        B(17, U, -8.3, 33.4, 1.1, 0.6);
        [
            [-14, 9, 0.9],
            [-19.5, 11, 1.4],
            [-24, 12, 2.0],
        ].forEach(([z, amp, spd], i) => {
            B(17, U, z, amp * 2 + 3, 0.12, 0.6);
            spawnDummyTarget(17, z, 0, { y: U, move: { ax: 'x', amp, speed: spd, phase: i * 1.3 } });
        });

        B(10, U, 9, 3, 1.1, 0.8);
        B(22, U, 11, 3.4, 1.1, 0.8);
        B(16, U, 15, 0.8, 2.2, 3);
        B(5, U, 14, 2, 1.1, 2);
        B(28, U, 15, 2, 2.2, 2);
        B(30, U, 8, 3, 1.1, 0.8);
        B(RANGE_BOT_SPOTS.ar.x, U, RANGE_BOT_SPOTS.ar.z - 1.3, 2.4, 0.9, 0.6);
        B(RANGE_BOT_SPOTS.grenade.x, U, RANGE_BOT_SPOTS.grenade.z - 2.6, 3.4, 1.4, 0.6);
    }

    B(-2.1, 0, -9, 1.2, 3.0, 1.2);
    B(2.1, 0, -9, 1.2, 3.0, 1.2);
    B(0, 3.0, -9, 5.4, 1.2, 1.8);
    B(-8, 0, -2, 3.0, 1.1, 0.8);
    B(8, 0, -3, 3.0, 1.1, 0.8);
    B(8, 0, -12, 0.8, 1.6, 3.0);
    B(-10, 0, -7, 2.0, 2.0, 2.0);
    spawnDummyTarget(0, -14, Math.PI);
    spawnDummyTarget(-4, -12, Math.PI * 0.85);
    spawnDummyTarget(4, -12, Math.PI * 1.15);
    spawnDummyTarget(-12, 4, Math.PI * 0.5);
    spawnDummyTarget(12, 5, -Math.PI * 0.5);

    {
        const LZ = -23;
        B(-32.5, 0, LZ, 3, 0.3, 5);
        B(-30.8, 0.3, LZ, 0.4, 0.85, 5);
        B(-2, 0, -20.4, 62, 1.6, 0.6);
        [10, 20, 30, 40, 50, 55].forEach((dist) => {
            const x = -31 + dist;
            spawnDummyTarget(x, LZ, -Math.PI / 2, { y: 0.06 });
            B(x, 0, LZ, 1.6, 0.06, 1.6);
        });
        sign(-28, 2.6, -19.6, 0, '距離別レーン', 'DISTANCE 10–55m');
    }

    {
        stairs(-12, 16, -1, 0, 17, 5, 0.5, 0.3);
        B(-27.25, 0, 16, 13.5, 5.1, 12);
        B(-33.7, 5.1, 16, 0.4, 1.0, 12);
        B(-27.25, 5.1, 22.2, 13.5, 0.9, 0.4);

        [4, 10, 15].forEach((n) => {
            const x = -12 - 0.5 * (n - 0.5);
            B(x, 0, 20.2, 1.2, 0.3 * n, 1.4);
            spawnDummyTarget(x, 20.2, Math.PI * 0.5, { y: 0.3 * n });
        });
        spawnDummyTarget(-30, 12.5, Math.PI * 0.5, { y: 5.1 });
        spawnDummyTarget(-30, 19.5, Math.PI * 0.5, { y: 5.1 });

        B(-23, 0, 8, 10, 2.4, 5);
        stairs(-14, 8, -1, 0, 8, 3.2, 0.5, 0.3);
        spawnDummyTarget(-24, 8, Math.PI * 0.5, { y: 2.4 });
        sign(-11, 2.6, 21.5, Math.PI / 2, '段々の斜面', 'SLOPE / TERRACE');
    }

    {
        B(14, 0, 22.5, 5, 8, 5);
        B(22.5, 0, 22.5, 5, 12, 5);
        B(31, 0, 22.5, 5, 16, 5);
        jumpPad(9, 0, 17, { x: 13, y: 8, z: 21.2 });
        jumpPad(15.2, 8, 23.5, { x: 21.2, y: 12, z: 21.5 });
        jumpPad(23.7, 12, 23.5, { x: 29.6, y: 16, z: 21.5 });
        spawnDummyTarget(32.2, 23.8, Math.PI * 1.25, { y: 16 });
        spawnDummyTarget(24, 14, Math.PI, { y: 0 });
        sign(8, 2.6, 13.6, 0, 'パルクール', 'TOWER CLIMB');
    }

    {
        B(22, 7, 6, 8, 0.6, 8);
        B(30, 12, 10, 6, 0.6, 6);
        jumpPad(14, 0, 4, { x: 21, y: 7.6, z: 5.5 });
        jumpPad(24.5, 7.6, 8.3, { x: 29, y: 12.6, z: 9.5 });
        spawnDummyTarget(31.5, 11.5, -Math.PI / 2, { y: 12.6 });

        [
            [12, 3, -10],
            [18, 5, -15],
            [8, 8.5, 10],
            [22, 10, 16],
            [32, 5, 3],
        ].forEach(([x, y, z]) => {
            B(x, y, z, 4, 0.5, 4);
            spawnDummyTarget(x, z, -Math.PI / 2, { y: y + 0.5 });
        });
        sign(11, 2.6, 0.6, 0, '空中エリア', 'AIR / JUMP PADS');
    }

    {
        B(28, 0, -10, 6, 12, 6);
        B(28, 12, -6.7, 6, 1.0, 0.4);
        B(24.7, 12, -10, 0.4, 1.0, 6);
        B(31.3, 12, -10, 0.4, 1.0, 6);
        jumpPad(28, 0, -17.5, { x: 28, y: 12, z: -11.6 });

        B(-8, 0, 22, 2, 4, 2);
        B(-30, 0, -8, 2, 6, 2);
        B(2, 0, 24, 2, 5, 2);
        spawnDummyTarget(-8, 22, Math.PI * 0.5, { y: 4 });
        spawnDummyTarget(-30, -8, Math.PI * 0.5, { y: 6 });
        spawnDummyTarget(2, 24, Math.PI * 0.5, { y: 5 });
        sign(22, 2.6, -14, Math.PI / 2, '狙撃塔', 'SNIPER TOWER 40–60m');
    }

    {
        B(-24, 0, -10, 0.8, 4, 2.8);
        B(-24, 0, -6.4, 0.8, 4, 2.8);
        B(-24, 0, -8.2, 0.8, 1.2, 1.0);
        B(-24, 2.2, -8.2, 0.8, 1.8, 1.0);
        B(-29, 0, -14, 6, 3, 1);
        B(-26.5, 0, -11.5, 1, 3, 4);
        B(-32.5, 0, -11, 1.5, 6, 1.5);
        B(-28.5, 0, -9.5, 3, 1.2, 2);
        spawnDummyTarget(-19, -9, Math.PI * 0.5);
        spawnDummyTarget(-17, -15, Math.PI * 0.5);
        spawnDummyTarget(-30, -17, 0);
    }
}

const DUEL_ARENA_HALF_X = 11;
const DUEL_ARENA_HALF_Z = 8;
