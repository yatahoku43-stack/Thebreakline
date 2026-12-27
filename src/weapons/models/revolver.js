const REVOLVER_SCALE = 0.2;
const REVOLVER_CHAMBERS = 6;
const REVOLVER_CHAMBER_RADIUS = 0.195;

let _revolverEnvMapCache = null;
function revolverStudioEnvMap() {
    if (_revolverEnvMapCache) return _revolverEnvMapCache;
    const SIZE = 64;

    const faces = [];
    for (let i = 0; i < 6; i++) {
        const c = document.createElement('canvas');
        c.width = c.height = SIZE;
        const ctx = c.getContext('2d');
        if (i === 2) {
            const g = ctx.createRadialGradient(SIZE * 0.5, SIZE * 0.45, 2, SIZE * 0.5, SIZE * 0.45, SIZE * 0.75);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.55, '#d7dee8');
            g.addColorStop(1, '#8b95a3');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, SIZE, SIZE);
        } else if (i === 3) {
            ctx.fillStyle = '#20242b';
            ctx.fillRect(0, 0, SIZE, SIZE);
        } else {
            const g = ctx.createLinearGradient(0, 0, 0, SIZE);
            g.addColorStop(0, '#c9d3e0');
            g.addColorStop(0.5, '#6d7683');
            g.addColorStop(1, '#2b3038');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, SIZE, SIZE);
            if (i === 0) {
                const s = ctx.createLinearGradient(SIZE * 0.3, 0, SIZE * 0.62, 0);
                s.addColorStop(0, 'rgba(255,255,255,0)');
                s.addColorStop(0.5, 'rgba(255,255,255,0.95)');
                s.addColorStop(1, 'rgba(255,255,255,0)');
                ctx.fillStyle = s;
                ctx.fillRect(SIZE * 0.3, 0, SIZE * 0.32, SIZE);
            }
        }
        faces.push(c);
    }
    const tex = new THREE.CubeTexture(faces);
    tex.format = THREE.RGBAFormat;
    tex.needsUpdate = true;
    _revolverEnvMapCache = tex;
    return tex;
}

// ---------- リボルバーのモデル ----------
// 面をはっきり見せる角ばった作り。明るい青みの銀に、黒いグリップ。シリンダーは左へ振り出す
// 座標の単位は REVOLVER_SCALE 前。原点はシリンダーの軸の真ん中、+Z=銃口、+Y=上、+X=射手から見て左
const REV_GEO = {
    bore: 0.19,
    muzzleZ: 2.2,
    cylHalf: 0.4,
    cylR: 0.305,
    crane: [0.2, -0.36],
    craneAngle: -1.92, // シリンダーを支える腕の軸と、開いた時の角度
    grip: [0, -0.9, -0.7], // 握る所。モデルの原点になる
    trigger: [0, -0.53, -0.1],
    finger: [0, -0.66, -0.02], // 引き金と、指で回す時の中心
};
function revBaker() {
    // 面ごとに法線を持たせて、材質ごとに1つのメッシュへまとめる
    const by = new Map(),
        m4 = new THREE.Matrix4(),
        e = new THREE.Euler(),
        q = new THREE.Quaternion(),
        one = new THREE.Vector3(1, 1, 1);
    return {
        add(mat, geo, pos, rot) {
            const g = geo.index ? geo.toNonIndexed() : geo.clone();
            g.applyMatrix4(
                m4.compose(new THREE.Vector3(...(pos || [0, 0, 0])), q.setFromEuler(e.set(...(rot || [0, 0, 0]))), one)
            );
            g.computeVertexNormals();
            if (!by.has(mat)) by.set(mat, []);
            by.get(mat).push(g);
        },
        to(group) {
            let last = null;
            for (const [mat, l] of by) {
                last = new THREE.Mesh(mergeSimpleGeometries(l), mat);
                last.castShadow = true;
                group.add(last);
            }
            return last;
        },
    };
}
// 角ばった回転体。[z, 半径] の並び
function revLathe(pts, seg) {
    const n = seg || 8,
        g = new THREE.LatheGeometry(
            pts.map((p) => new THREE.Vector2(Math.max(0.0001, p[1]), p[0])),
            n
        );
    g.rotateX(Math.PI / 2);
    g.rotateZ(Math.PI / n);
    return g;
}
// 横から見た形 [z, y] を、幅 w の板にする(角は bv だけ落とす)
function revSlab(pts, w, bv, hole) {
    const V = (p) => new THREE.Vector2(p[0], p[1]),
        s = new THREE.Shape(pts.map(V));
    if (hole) s.holes.push(new THREE.Path(hole.map(V)));
    const g = new THREE.ExtrudeGeometry(s, {
        depth: w - bv * 2,
        bevelEnabled: bv > 0,
        bevelThickness: bv,
        bevelSize: bv,
        bevelOffset: -bv,
        bevelSegments: 1,
        curveSegments: 1,
    });
    g.translate(0, 0, -w / 2 + bv);
    g.rotateY(-Math.PI / 2);
    return g;
}
function revMaterials() {
    const env = revolverStudioEnvMap();
    const M = (color, metalness, roughness, k) => {
        const m = new THREE.MeshStandardMaterial({ color, metalness, roughness, envMap: env, envMapIntensity: k });
        m.userData.plasticFinished = true;
        return m;
    };
    return {
        silver: M(0xa7b2ca, 0.18, 0.52, 0.34),
        pin: M(0x55627f, 0.25, 0.5, 0.3),
        black: M(0x0c0e12, 0.1, 0.62, 0.16),
        dark: M(0x15181e, 0.1, 0.8, 0.06),
        brass: M(0xd9a63a, 0.8, 0.3, 1.0),
        copper: M(0xb8693a, 0.7, 0.36, 0.9),
    };
}
// 弾。底が原点、弾頭が+Z。head(弾頭)は撃つと消える
function buildRevolverCartridge(brassMat, copperMat) {
    const g = new THREE.Group(),
        b = revBaker(),
        h = revBaker();
    b.add(
        brassMat,
        revLathe([
            [-0.03, 0.0001],
            [-0.03, 0.092],
            [0.005, 0.092],
            [0.005, 0.078],
            [0.48, 0.076],
            [0.48, 0.06],
            [0.47, 0.0001],
        ])
    );
    b.to(g);
    h.add(
        copperMat,
        revLathe([
            [0.47, 0.07],
            [0.56, 0.068],
            [0.64, 0.042],
            [0.67, 0.0001],
        ])
    );
    const head = h.to(g);
    head.name = 'revBullet';
    g.userData.bulletHead = head;
    return g;
}
// 6発をまとめて入れる道具。原点は弾の底の面、つまみは-Z
function buildRevolverLoader(M) {
    const g = new THREE.Group(),
        b = revBaker();
    b.add(
        M.black,
        revLathe(
            [
                [-0.15, 0.0001],
                [-0.15, 0.25],
                [-0.11, 0.3],
                [-0.03, 0.3],
                [-0.03, 0.0001],
            ],
            12
        )
    );
    b.to(g);
    const knob = new THREE.Group(),
        k = revBaker();
    k.add(
        M.silver,
        revLathe(
            [
                [-0.4, 0.0001],
                [-0.4, 0.085],
                [-0.37, 0.12],
                [-0.23, 0.12],
                [-0.15, 0.08],
            ],
            6
        )
    );
    k.to(knob);
    g.add(knob);
    const rounds = [];
    for (let i = 0; i < REVOLVER_CHAMBERS; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 3,
            c = buildRevolverCartridge(M.brass, M.copper);
        c.position.set(Math.cos(a) * REVOLVER_CHAMBER_RADIUS, Math.sin(a) * REVOLVER_CHAMBER_RADIUS, 0);
        g.add(c);
        rounds.push(c);
    }
    g.userData = { knob, rounds };
    return g;
}
function buildRevolverModel() {
    const M = revMaterials(),
        G = REV_GEO,
        Y = G.bore,
        wrapper = new THREE.Group(),
        revolverGroup = new THREE.Group(),
        bodyGroup = new THREE.Group(),
        frameGroup = new THREE.Group(),
        B = revBaker();
    wrapper.add(revolverGroup);
    revolverGroup.add(bodyGroup);
    bodyGroup.add(frameGroup);
    bodyGroup.position.set(0, -G.grip[1], -G.grip[2]);
    // --- 銃身: 八角。先は一段太く、黒い穴
    B.add(
        M.silver,
        revLathe([
            [0.6, 0.215],
            [1.86, 0.215],
        ]),
        [0, Y, 0]
    );
    B.add(
        M.silver,
        revLathe([
            [1.86, 0.2],
            [1.86, 0.28],
            [G.muzzleZ, 0.28],
            [G.muzzleZ, 0.135],
            [2.02, 0.13],
        ]),
        [0, Y, 0]
    );
    B.add(
        M.dark,
        revLathe(
            [
                [G.muzzleZ - 0.008, 0.136],
                [2.04, 0.134],
                [2.03, 0.0001],
            ].reverse()
        ),
        [0, Y, 0]
    );
    {
        const g = new THREE.CircleGeometry(0.135, 8);
        g.rotateZ(Math.PI / 8);
        B.add(M.dark, g, [0, Y, 2.1]);
    }
    // --- 銃身の下: 箱型の覆いと、先の細い筒
    B.add(
        M.silver,
        revSlab(
            [
                [0.6, 0.02],
                [1.34, 0.02],
                [1.34, -0.24],
                [1.28, -0.29],
                [0.6, -0.29],
            ],
            0.3,
            0.025
        )
    );
    B.add(
        M.silver,
        revLathe([
            [1.3, 0.13],
            [1.74, 0.13],
            [1.82, 0.085],
            [1.82, 0.0001],
        ]),
        [0, -0.12, 0]
    );
    // --- フレーム(シリンダーの窓は左右へ抜けている)
    B.add(
        M.silver,
        revSlab(
            [
                [0.72, 0.43],
                [0.72, -0.14],
                [0.79, -0.5],
                [0.46, -0.6],
                [-0.32, -0.56],
                [-0.66, -0.36],
                [-0.8, -0.04],
                [-0.76, 0.16],
                [-0.56, 0.43],
            ].reverse(),
            0.5,
            0.045,
            [
                [0.5, -0.31],
                [0.5, 0.32],
                [-0.46, 0.32],
                [-0.46, -0.31],
            ]
        )
    );
    B.add(M.dark, new THREE.BoxGeometry(0.44, 0.66, 0.02), [0, 0, 0.5]);
    B.add(M.dark, new THREE.BoxGeometry(0.44, 0.66, 0.02), [0, 0, -0.46]);
    for (const s of [-1, 1]) {
        // 丸いピン
        B.add(M.pin, new THREE.CylinderGeometry(0.058, 0.058, 0.04, 8), [s * 0.258, -0.45, 0.56], [0, 0, Math.PI / 2]);
        B.add(M.pin, new THREE.CylinderGeometry(0.052, 0.052, 0.04, 8), [s * 0.206, -1.42, -0.66], [0, 0, Math.PI / 2]);
    }
    B.add(M.pin, new THREE.CylinderGeometry(0.058, 0.058, 0.04, 8), [-0.258, 0.02, -0.58], [0, 0, Math.PI / 2]);
    // --- 引き金を囲む輪
    B.add(
        M.silver,
        revSlab(
            [
                [0.22, -0.54],
                [0.18, -0.74],
                [0.04, -0.84],
                [-0.24, -0.82],
                [-0.36, -0.6],
                [-0.31, -0.56],
                [-0.21, -0.75],
                [0.02, -0.77],
                [0.12, -0.69],
                [0.15, -0.54],
            ].reverse(),
            0.12,
            0.012
        )
    );
    // --- 照準
    B.add(
        M.black,
        revSlab(
            [
                [2.15, Y + 0.24],
                [2.13, Y + 0.38],
                [2.02, Y + 0.38],
                [1.9, Y + 0.24],
            ],
            0.085,
            0.01
        )
    );
    B.add(M.black, new THREE.BoxGeometry(0.2, 0.075, 0.11), [0, 0.46, -0.47]);
    // --- グリップ: 角を大きく落とした黒い塊。真ん中で折れて、下が少し広い
    B.add(
        M.black,
        revSlab(
            [
                [-0.3, -0.52],
                [-0.45, -0.92],
                [-0.4, -1.52],
                [-0.88, -1.62],
                [-0.99, -1.02],
                [-0.84, -0.42],
                [-0.79, -0.06],
                [-0.62, -0.14],
            ].reverse(),
            0.4,
            0.085
        )
    );
    B.to(frameGroup);
    // --- 撃鉄・引き金・ラッチ
    const hammerGroup = new THREE.Group();
    hammerGroup.position.set(0, 0.02, -0.64);
    {
        const b = revBaker();
        b.add(
            M.black,
            revSlab(
                [
                    [-0.07, 0],
                    [0.05, 0],
                    [0.09, 0.36],
                    [0.02, 0.46],
                    [-0.2, 0.49],
                    [-0.22, 0.41],
                    [-0.08, 0.36],
                ],
                0.12,
                0.012
            )
        );
        b.to(hammerGroup);
    }
    frameGroup.add(hammerGroup);
    const triggerPivot = new THREE.Group();
    triggerPivot.position.set(...G.trigger);
    {
        const b = revBaker();
        b.add(
            M.pin,
            revSlab(
                [
                    [-0.045, 0],
                    [-0.025, -0.13],
                    [0.02, -0.22],
                    [0.06, -0.21],
                    [0.03, -0.11],
                    [0.04, 0],
                ],
                0.075,
                0.008
            )
        );
        b.to(triggerPivot);
    }
    frameGroup.add(triggerPivot);
    const latchMesh = new THREE.Group();
    {
        const b = revBaker();
        b.add(M.pin, new THREE.CylinderGeometry(0.062, 0.062, 0.05, 8), null, [0, 0, Math.PI / 2]);
        b.to(latchMesh);
    }
    latchMesh.position.set(0.262, 0.02, -0.58);
    latchMesh.userData.baseZ = -0.58;
    frameGroup.add(latchMesh);
    // --- シリンダー: 腕(crane)の軸で左へ倒れる
    const cranePivotGroup = new THREE.Group(),
        cylinderSpinGroup = new THREE.Group(),
        ejectorGroup = new THREE.Group(),
        cx = -G.crane[0],
        cy = -G.crane[1];
    cranePivotGroup.position.set(G.crane[0], G.crane[1], 0);
    bodyGroup.add(cranePivotGroup);
    {
        const b = revBaker(),
            a = Math.atan2(cy, cx);
        b.add(M.pin, new THREE.BoxGeometry(0.46, 0.15, 0.06), [cx * 0.5, cy * 0.5, 0.45], [0, 0, a]);
        b.add(
            M.pin,
            revLathe([
                [0.41, 0.0001],
                [0.41, 0.11],
                [0.485, 0.11],
                [0.485, 0.0001],
            ]),
            [cx, cy, 0]
        );
        b.add(
            M.pin,
            revLathe([
                [0.41, 0.0001],
                [0.41, 0.075],
                [0.9, 0.075],
                [0.9, 0.0001],
            ])
        );
        b.to(cranePivotGroup);
    }
    cylinderSpinGroup.position.set(cx, cy, 0);
    cranePivotGroup.add(cylinderSpinGroup);
    cylinderSpinGroup.add(ejectorGroup);
    {
        // 角を落とした六角の筒。角の所に弾が入る
        const s = new THREE.Shape(),
            b = revBaker();
        for (let i = 0; i < 6; i++)
            for (const d of [-13, 13]) {
                const a = ((90 + i * 60 + d) * Math.PI) / 180,
                    x = Math.cos(a) * G.cylR,
                    y = Math.sin(a) * G.cylR;
                i || d > 0 ? s.lineTo(x, y) : s.moveTo(x, y);
            }
        const g = new THREE.ExtrudeGeometry(s, {
            depth: G.cylHalf * 2 - 0.05,
            bevelEnabled: true,
            bevelThickness: 0.025,
            bevelSize: 0.025,
            bevelOffset: -0.025,
            bevelSegments: 1,
        });
        g.translate(0, 0, -G.cylHalf + 0.025);
        b.add(M.silver, g);
        for (let i = 0; i < REVOLVER_CHAMBERS; i++) {
            const a = Math.PI / 2 + (i * Math.PI) / 3,
                c = new THREE.CircleGeometry(0.08, 8),
                x = Math.cos(a) * REVOLVER_CHAMBER_RADIUS,
                y = Math.sin(a) * REVOLVER_CHAMBER_RADIUS;
            b.add(M.dark, c, [x, y, G.cylHalf + 0.002]);
            b.add(M.dark, c, [x, y, -G.cylHalf - 0.002], [0, Math.PI, 0]);
        }
        b.to(cylinderSpinGroup);
    }
    {
        const b = revBaker();
        b.add(
            M.pin,
            revLathe([
                [0.38, 0.0001],
                [0.38, 0.045],
                [1.12, 0.045],
                [1.12, 0.07],
                [1.24, 0.07],
                [1.24, 0.0001],
            ])
        );
        b.add(
            M.pin,
            revLathe(
                [
                    [-0.425, 0.0001],
                    [-0.425, 0.105],
                    [-0.395, 0.105],
                ],
                6
            )
        );
        b.to(ejectorGroup);
    }
    const moonClipGroup = new THREE.Group(),
        cartridgeMeshes = [];
    moonClipGroup.position.z = -G.cylHalf;
    ejectorGroup.add(moonClipGroup);
    for (let i = 0; i < REVOLVER_CHAMBERS; i++) {
        const a = Math.PI / 2 + (i * Math.PI) / 3,
            c = buildRevolverCartridge(M.brass, M.copper);
        c.position.set(Math.cos(a) * REVOLVER_CHAMBER_RADIUS, Math.sin(a) * REVOLVER_CHAMBER_RADIUS, 0);
        moonClipGroup.add(c);
        cartridgeMeshes.push(c);
    }

    wrapper.scale.setScalar(REVOLVER_SCALE);
    wrapper.rotation.y = Math.PI;
    wrapper.userData = {
        isRifle: false,
        isRevolver: true,
        rightHanded: true,
        oneHanded: true,
        ownViewRig: true,
        revolverGroup,
        bodyGroup,
        frameGroup,
        cranePivotGroup,
        cylinderSpinGroup,
        ejectorGroup,
        moonClipGroup,
        cartridgeMeshes,
        hammerGroup,
        triggerPivot,
        latchMesh,
        revMats: M,
        brassMat: M.brass,
        copperMat: M.copper,
        muzzleLightLocalPos: new THREE.Vector3(0, Y, G.muzzleZ + 0.06),
        _muzzleLocal: new THREE.Vector3(0, Y, G.muzzleZ + 0.1),
        muzzleLightHost: bodyGroup,
        smokeParticles: [],
        gun: {
            chambers: Array(REVOLVER_CHAMBERS).fill('LIVE'),
            currentChamber: 0,
            magAmmo: REVOLVER_CHAMBERS,
            maxAmmo: REVOLVER_CHAMBERS,
            reserveCap: 36,
            isMagIn: true,
            chamber: 'LIVE',
            clipIn: true,
            craneOpen: 0,
            cylinderAngle: 0,
            spin: 0,
            ejectPush: 0,
            latchPush: 0,
            hammerCock: 0,
            triggerPull: 0,
            firing: false,
            reloading: false,
            fanning: false,
            lastFireTime: -999,
        },
    };
    return wrapper;
}
