const ERIFLE = {
    dmgBody: 15,
    dmgHead: 20,
    fireInterval: 0.3,
    bounces: 2,
    range: 160,
    equipDuration: 1.05,
    beamLife: 0.22,
    coreR: 0.05,
    glowR: 0.15,
};
const erifleState = { lastFire: -10 };
function isErifleHeldNow() {
    return isHolding('erifle');
}
// ---------- エネルギーライフルのモデル ----------
// 前へ行くほど太い、薄い紫がかった白の胴。横に大きな光る窓、後ろに丸い目盛り。上の背と前床は黒、肩当てはグリップと一体で穴が空いている
const ERF_GEO = { boreY: 0.375, muzzleZ: 1.34, sightY: 0.615, rearZ: -0.075, frontZ: 1.08, hw: 0.122 };
const ERF_COLORS = {
    white: 0xe4e1f6,
    pale: 0xcfcdea,
    nose: 0xa6bbdd,
    dark: 0x1c242b,
    deep: 0x12171d,
    line: 0x0b0f14,
    teal: 0x1c6f70,
};
let _erfHalo = null;
function erfHaloMat() {
    // 窓のまわりのにじみ。黒地に明るさを描いて、足し算で重ねる
    if (_erfHalo) return _erfHalo;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    const x = c.getContext('2d'),
        im = x.createImageData(256, 96),
        A = [58, 42],
        B = [198, 50];
    for (let j = 0; j < 96; j++)
        for (let i = 0; i < 256; i++) {
            const t = Math.max(
                    0,
                    Math.min(
                        1,
                        ((i - A[0]) * (B[0] - A[0]) + (j - A[1]) * (B[1] - A[1])) /
                            ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2)
                    )
                ),
                d = Math.hypot(i - A[0] - (B[0] - A[0]) * t, j - A[1] - (B[1] - A[1]) * t),
                k = Math.max(0, 1 - d / 41),
                v = k * k * (3 - 2 * k),
                n = (j * 256 + i) * 4;
            im.data[n] = 54 * v;
            im.data[n + 1] = 150 * v;
            im.data[n + 2] = 156 * v;
            im.data[n + 3] = 255;
        }
    x.putImageData(im, 0, 0);
    return (_erfHalo = new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(c),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
    }));
}
function buildEnergyRifleModel() {
    const G = ERF_GEO,
        K = ERF_COLORS,
        T = (color, r) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: 0.05 }),
        Y = G.boreY,
        SY = G.sightY,
        W = G.hw;
    const M = {
        white: T(K.white, 0.5),
        pale: T(K.pale, 0.55),
        nose: T(K.nose, 0.5),
        dark: T(K.dark, 0.66),
        deep: T(K.deep, 0.7),
        teal: T(K.teal, 0.45),
        line: new THREE.MeshBasicMaterial({ color: K.line }),
        hole: new THREE.MeshBasicMaterial({ color: 0x030406, side: THREE.DoubleSide }),
    };
    const glow = new THREE.MeshStandardMaterial({
        color: 0x3fa6ac,
        emissive: 0x42b8bc,
        emissiveIntensity: 1.5,
        roughness: 0.25,
        metalness: 0.05,
    });
    const wrapper = new THREE.Group(),
        kickGroup = new THREE.Group(),
        body = new THREE.Group();
    wrapper.add(kickGroup);
    kickGroup.add(body);
    const B = revBaker(),
        both = (f) => {
            f(-1);
            f(1);
        };
    const seam = (pts, r) => {
        for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1],
                b = pts[i],
                dz = b[0] - a[0],
                dy = b[1] - a[1],
                l = Math.hypot(dz, dy);
            both((s) =>
                B.add(
                    M.line,
                    new THREE.BoxGeometry(0.006, r || 0.011, l + 0.006),
                    [s * W, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2],
                    [-Math.atan2(dy, dz), 0, 0]
                )
            );
        }
    }; // 面の細い溝
    // --- 白い胴: 前が太いくさび形。後ろは肩当ての上まで続く
    B.add(
        M.white,
        revSlab(
            [
                [0.96, 0.44],
                [0.8, 0.49],
                [-0.06, 0.404],
                [-0.3, 0.386],
                [-0.7, 0.33],
                [-0.7, 0.165],
                [-0.56, 0.13],
                [-0.3, 0.14],
                [-0.12, 0.098],
                [0.06, 0.09],
                [0.3, 0.052],
                [0.345, 0.106],
                [0.9, 0.006],
                [0.985, 0.09],
                [0.985, 0.2],
                [0.93, 0.235],
                [0.93, 0.31],
                [0.985, 0.34],
            ],
            W * 2,
            0.018
        )
    );
    B.add(
        M.nose,
        revSlab(
            [
                [1.03, 0.452],
                [0.88, 0.484],
                [0.86, 0.3],
                [0.86, 0.05],
                [1.01, 0.045],
                [1.05, 0.11],
                [1.05, 0.39],
            ],
            0.172,
            0.022
        )
    );
    // --- 上の黒い背: 前から後ろへ下がる
    B.add(
        M.dark,
        revSlab(
            [
                [0.93, 0.47],
                [0.86, 0.548],
                [0.7, 0.58],
                [0.02, 0.492],
                [-0.03, 0.446],
                [-0.03, 0.395],
                [0.8, 0.47],
            ],
            0.15,
            0.014
        )
    );
    B.add(
        M.dark,
        revSlab(
            [
                [-0.3, 0.38],
                [-0.31, 0.398],
                [-0.64, 0.352],
                [-0.64, 0.32],
            ],
            0.15,
            0
        )
    );
    // --- 前床の黒
    B.add(
        M.dark,
        revSlab(
            [
                [0.345, 0.115],
                [0.33, 0.09],
                [0.298, 0.034],
                [0.3, 0.018],
                [0.9, -0.12],
                [1.03, -0.1],
                [1.055, 0.0],
                [0.985, 0.075],
                [0.9, 0.03],
            ],
            0.206,
            0.016
        )
    );
    // --- 溝
    seam([
        [0.965, 0.352],
        [0.76, 0.326],
        [0.7, 0.3],
        [0.64, 0.3],
        [-0.14, 0.268],
    ]);
    seam(
        [
            [0.64, 0.3],
            [0.6, 0.462],
        ],
        0.009
    );
    seam([
        [0.965, 0.186],
        [0.8, 0.166],
        [0.755, 0.18],
    ]);
    seam(
        [
            [-0.285, 0.205],
            [-0.4, 0.18],
            [-0.44, 0.205],
            [-0.69, 0.18],
        ],
        0.01
    );
    // --- 前の2本: 上が銃口、下は飾りの棒
    B.add(
        M.dark,
        revLathe([
            [0.9, 0.066],
            [1.12, 0.066],
            [1.13, 0.058],
            [G.muzzleZ - 0.01, 0.058],
            [G.muzzleZ, 0.052],
            [G.muzzleZ, 0.034],
            [G.muzzleZ - 0.12, 0.034],
        ]),
        [0, Y, 0]
    );
    {
        const g = new THREE.CircleGeometry(0.036, 8);
        g.rotateZ(Math.PI / 8);
        B.add(M.hole, g, [0, Y, G.muzzleZ - 0.09]);
    }
    B.add(
        M.dark,
        revLathe([
            [0.9, 0.0001],
            [0.9, 0.06],
            [1.21, 0.06],
            [1.222, 0.05],
            [1.222, 0.0001],
        ]),
        [0, 0.165, 0]
    );
    // --- 前の照準: 筒から立ち上がる、二股の台と真ん中の柱
    B.add(
        M.dark,
        revSlab(
            [
                [1.19, 0.42],
                [1.15, 0.47],
                [1.12, 0.56],
                [1.03, 0.56],
                [1.01, 0.47],
                [0.96, 0.43],
            ],
            0.092,
            0.01
        )
    );
    both((s) =>
        B.add(
            M.dark,
            revSlab(
                [
                    [1.126, 0.545],
                    [1.15, 0.64],
                    [1.118, 0.66],
                    [1.04, 0.64],
                    [1.026, 0.545],
                ],
                0.022,
                0
            ),
            [s * 0.044, 0, 0]
        )
    );
    B.add(
        M.deep,
        revSlab(
            [
                [1.088, 0.55],
                [1.084, SY],
                [1.076, SY],
                [1.072, 0.55],
            ],
            0.012,
            0
        )
    );
    both((s) =>
        B.add(M.deep, new THREE.CylinderGeometry(0.02, 0.02, 0.012, 8), [s * 0.056, 0.596, 1.085], [0, 0, Math.PI / 2])
    );
    // --- 後ろの照準: 四角い枠(上が空いている)
    B.add(
        M.dark,
        revSlab(
            [
                [0.02, 0.47],
                [0.0, 0.545],
                [-0.15, 0.545],
                [-0.18, 0.39],
                [-0.02, 0.41],
            ],
            0.11,
            0.01
        )
    );
    both((s) =>
        B.add(
            M.dark,
            revSlab(
                [
                    [-0.01, 0.53],
                    [-0.03, 0.62],
                    [-0.05, 0.64],
                    [-0.11, 0.64],
                    [-0.13, 0.53],
                ],
                0.024,
                0
            ),
            [s * 0.05, 0, 0]
        )
    );
    // --- 丸い目盛りと、下の白い突起、後ろの白い羽根
    both((s) => {
        const cyl = (m, r, h, x) =>
            B.add(m, new THREE.CylinderGeometry(r, r, h, 10), [s * x, 0.262, -0.215], [0, 0, Math.PI / 2]);
        cyl(M.dark, 0.106, 0.04, W + 0.008);
        cyl(M.teal, 0.082, 0.01, W + 0.03);
        B.add(
            M.pale,
            revSlab(
                [
                    [-0.15, 0.15],
                    [-0.18, 0.112],
                    [-0.215, 0.1],
                    [-0.25, 0.112],
                    [-0.28, 0.15],
                ],
                0.02,
                0.004
            ),
            [s * (W + 0.002), 0, 0]
        );
    });
    // --- グリップと肩当て: 穴の空いた1つの黒い枠。穴の上と後ろに白い縁
    B.add(
        M.dark,
        revSlab(
            [
                [0.02, 0.115],
                [0.012, -0.02],
                [-0.01, -0.2],
                [-0.045, -0.29],
                [-0.19, -0.345],
                [-0.7, -0.33],
                [-0.7, 0.18],
                [-0.2, 0.18],
            ],
            0.138,
            0.018,
            [
                [-0.186, 0.06],
                [-0.196, -0.17],
                [-0.25, -0.232],
                [-0.56, -0.222],
                [-0.596, -0.06],
                [-0.5, 0.06],
            ]
        )
    );
    B.add(
        M.white,
        revSlab(
            [
                [-0.18, 0.076],
                [-0.206, 0.02],
                [-0.232, 0.066],
                [-0.496, 0.066],
                [-0.6, -0.058],
                [-0.566, -0.226],
                [-0.596, -0.236],
                [-0.634, -0.05],
                [-0.52, 0.1],
                [-0.18, 0.112],
            ],
            0.152,
            0.004
        )
    );
    B.add(
        M.dark,
        revSlab(
            [
                [-0.69, 0.372],
                [-0.69, -0.36],
                [-0.752, -0.372],
                [-0.752, 0.384],
            ],
            0.186,
            0.012
        )
    );
    B.add(
        M.deep,
        revSlab(
            [
                [0.082, 0.1],
                [0.07, 0.0],
                [0.05, -0.012],
                [0.05, 0.1],
            ],
            0.03,
            0
        )
    ); // 引き金
    B.to(body);
    // --- 光る所: 大きな窓・目盛りの輪・後ろの角
    const N = revBaker();
    both((s) => {
        N.add(
            glow,
            revSlab(
                [
                    [0.735, 0.268],
                    [0.762, 0.24],
                    [0.754, 0.158],
                    [0.716, 0.13],
                    [0.11, 0.148],
                    [0.082, 0.172],
                    [0.086, 0.214],
                    [0.112, 0.238],
                ],
                0.012,
                0
            ),
            [s * W, 0, 0]
        );
        {
            const g = new THREE.RingGeometry(0.03, 0.05, 8);
            g.rotateY((s * Math.PI) / 2);
            N.add(glow, g, [s * (W + 0.0365), 0.262, -0.215]);
        }
        N.add(
            glow,
            revSlab(
                [
                    [-0.6, 0.292],
                    [-0.584, 0.268],
                    [-0.6, 0.24],
                    [-0.648, 0.236],
                    [-0.662, 0.26],
                    [-0.648, 0.286],
                ],
                0.01,
                0
            ),
            [s * W, 0, 0]
        );
    });
    N.to(body);
    both((s) => {
        const g = new THREE.PlaneGeometry(1.02, 0.36);
        g.rotateY((s * Math.PI) / 2);
        if (s > 0) {
            const u = g.attributes.uv;
            for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i));
        }
        const m = new THREE.Mesh(g, erfHaloMat());
        m.position.set(s * (W + 0.0035), 0.204, 0.42);
        body.add(m);
    });
    const dot = (z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), M.line);
        m.position.set(0, SY, z);
        m.visible = false;
        body.add(m);
        return m;
    };
    wrapper.scale.setScalar(AR_SCALE);
    wrapper.userData = {
        isErifle: true,
        isRifle: true,
        isAR: false,
        isShotgun: false,
        isKnife: false,
        rightHanded: false,
        kickGroup,
        bodyGroup: body,
        muzzleLocal: new THREE.Vector3(0, Y, G.muzzleZ + 0.02),
        glowMat: glow,
        adsRearSight: dot(G.rearZ),
        adsFrontSight: dot(G.frontZ),
        gun: { lastFireTime: 0, magAmmo: Infinity, maxAmmo: Infinity, reserve: Infinity, reloading: false },
        kickT: 0,
    };
    return wrapper;
}
const heldErifleModel = buildEnergyRifleModel();
WEAPON_REGISTRY.erifle = Object.assign({}, WEAPON_REGISTRY.ar, {
    key: 'erifle',
    buildModel: buildEnergyRifleModel,
    refillAmmo: () => {},
    duelReserve: false,
    drawPoseConfig: BURST_DRAW_POSE_CONFIG,
});
function erifleMuzzleWorld(model, out) {
    const ud = model.userData;
    ud.bodyGroup.updateMatrixWorld(true);
    return ud.bodyGroup.localToWorld((out || new THREE.Vector3()).copy(ud.muzzleLocal));
}

const _erN = new THREE.Vector3(),
    _erNm = new THREE.Matrix3();
function erifleTrace(origin, dir) {
    const pts = [origin.clone()];
    let p = origin.clone(),
        d = dir.clone().normalize(),
        left = ERIFLE.range,
        hit = null;
    const hitMeshes = dummyHitMeshes.concat(remoteHitMeshes);
    for (let seg = 0; seg <= ERIFLE.bounces && left > 0.05; seg++) {
        raycaster.set(p, d);
        raycaster.far = left;
        const walls = raycaster.intersectObjects(collidableMeshes, false);
        const wallD = walls.length ? walls[0].distance : Infinity;

        const scaled = [];
        for (const m of hitMeshes)
            if (m.userData.hitPart === 'head' && HEAD_HITBOX_SCALE !== 1) {
                scaled.push([m, m.scale.clone()]);
                m.scale.multiplyScalar(HEAD_HITBOX_SCALE);
                m.updateMatrixWorld(true);
            }
        const targets = raycaster.intersectObjects(hitMeshes, false);
        for (const [m, s] of scaled) {
            m.scale.copy(s);
            m.updateMatrixWorld(true);
        }
        raycaster.far = Infinity;
        for (const t of targets) {
            if (t.distance >= wallD) break;
            const rid = t.object.userData.remoteId;
            if (rid) {
                const e = remotePlayers[rid];
                if (!e || e.isDown || e.remoteGameMode !== gameMode || isTeammate(rid)) continue;
                hit = {
                    kind: 'player',
                    remoteId: rid,
                    part: t.object.userData.hitPart,
                    point: t.point.clone(),
                    dist: ERIFLE.range - left + t.distance,
                };
                break;
            }
            const dummy = t.object.userData.dummyRoot;
            if (!dummy || dummy.userData.respawnTimer > 0) continue;
            hit = {
                kind: 'dummy',
                dummy,
                part: t.object.userData.hitPart,
                point: t.point.clone(),
                dist: ERIFLE.range - left + t.distance,
            };
            break;
        }
        if (hit) {
            pts.push(hit.point);
            break;
        }
        if (wallD === Infinity) {
            pts.push(p.clone().addScaledVector(d, left));
            break;
        }
        const w = walls[0];
        pts.push(w.point.clone());
        left -= wallD;

        if (w.face) {
            _erNm.getNormalMatrix(w.object.matrixWorld);
            _erN.copy(w.face.normal).applyMatrix3(_erNm).normalize();
        } else _erN.set(0, 1, 0);
        if (_erN.dot(d) > 0) _erN.negate();
        d.addScaledVector(_erN, -2 * d.dot(_erN)).normalize();
        p = w.point.clone().addScaledVector(_erN, 0.02);
    }
    return { pts, hit };
}

let _erBeamGeo = null;
function erifleBeamGeo() {
    if (!_erBeamGeo) {
        _erBeamGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
        _erBeamGeo.translate(0, 0.5, 0);
    }
    return _erBeamGeo;
}
const erifleBeams = [];
const _erUp = new THREE.Vector3(0, 1, 0),
    _erD = new THREE.Vector3();
function spawnErifleBeam(pts, strong) {
    const meshes = [];
    for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i],
            b = pts[i + 1];
        _erD.copy(b).sub(a);
        const len = _erD.length();
        if (len < 0.02) continue;
        _erD.divideScalar(len);

        for (const [r, color, op, add] of [
            [ERIFLE.coreR * 0.62, 0xffffff, 1.0, false],
            [ERIFLE.coreR * 1.25, 0x00f4ff, 1.0, false],
            [ERIFLE.glowR, 0x19dcff, 0.5, false],
            [ERIFLE.glowR * 1.9, 0x00e6ff, 0.55, true],
        ]) {
            const m = new THREE.Mesh(
                erifleBeamGeo(),
                new THREE.MeshBasicMaterial({
                    color,
                    transparent: true,
                    opacity: op * (strong ? 1 : 0.9),
                    depthWrite: false,
                    fog: false,
                    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
                })
            );
            m.position.copy(a);
            m.quaternion.setFromUnitVectors(_erUp, _erD);
            m.scale.set(r, len, r);
            m.userData.r = r;
            m.userData.op0 = m.material.opacity;
            m.raycast = () => {};
            m.frustumCulled = false;
            m.renderOrder = 6;
            scene.add(m);
            meshes.push(m);
        }
        if (i + 1 < pts.length) spawnEpistolSpark(b);
    }
    erifleBeams.push({ meshes, life: 0, max: ERIFLE.beamLife });
}
function updateErifleBeams(delta) {
    for (let i = erifleBeams.length - 1; i >= 0; i--) {
        const bm = erifleBeams[i];
        bm.life += delta;
        const k = Math.max(0, 1 - bm.life / bm.max);
        for (const m of bm.meshes) {
            const r = m.userData.r * (0.35 + 0.65 * k) * (1 + (1 - k) * 0.6 * (m.userData.r > 0.05 ? 1 : 0));
            m.scale.x = m.scale.z = r;
            m.material.opacity = m.userData.op0 * k * k;
        }
        if (bm.life >= bm.max) {
            for (const m of bm.meshes) {
                scene.remove(m);
                m.material.dispose();
            }
            erifleBeams.splice(i, 1);
        }
    }
}

function playErifleShotSound(pos) {
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const d = pos ? player.position.distanceTo(pos) : 0,
        vol = Math.max(0, Math.min(1, 1.15 - d / 55));
    if (vol <= 0.02) return;
    const o = ctx.createOscillator(),
        og = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(980, now);
    o.frequency.exponentialRampToValueAtTime(140, now + 0.16);
    og.gain.setValueAtTime(0.28 * vol, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3200;
    o.connect(lp);
    lp.connect(og);
    og.connect(gunAudio.destination);
    o.start(now);
    o.stop(now + 0.22);
    const s = ctx.createOscillator(),
        sg = ctx.createGain();
    s.type = 'sine';
    s.frequency.setValueAtTime(2400, now);
    s.frequency.exponentialRampToValueAtTime(600, now + 0.09);
    sg.gain.setValueAtTime(0.18 * vol, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    s.connect(sg);
    sg.connect(gunAudio.destination);
    s.start(now);
    s.stop(now + 0.11);
    const src = ctx.createBufferSource();
    src.buffer = getSfxNoise(ctx, 'erifleCrack', 0.12, sfxDecay(0.25));
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.35 * vol, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(gunAudio.destination);
    src.start(now);
}

function tryFireErifle(due) {
    // due: 押しっぱなしの時の、撃つはずだった時刻(秒)。今の時刻で数えると、コマの刻みで「まだ早い」と断られ、1発まるごと抜ける
    if (!isErifleHeldNow() || equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement || grappledStunned())
        return false;
    const now = performance.now() / 1000;
    if (now - erifleState.lastFire < ERIFLE.fireInterval - 0.005) return false;
    erifleState.lastFire = due || now;
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const dir = currentAimForward();
    const tr = erifleTrace(eye, dir);

    const vis = tr.pts.slice();
    vis[0] = erifleMuzzleWorld(heldErifleModel);
    spawnErifleBeam(vis, true);
    playErifleShotSound(null);
    heldErifleModel.userData.kickT = 0.12;
    crosshairKick = Math.max(crosshairKick, 4);
    if (!state.thirdPerson) {
        fpRecoilOffset.z += 0.012;
        fpRecoilPitch -= 0.008;
    }

    for (let q = 0; q < tr.pts.length - 1; q++) {
        const jp = jumpPadRay(tr.pts[q], tr.pts[q + 1]);
        if (jp) {
            jumpPadHurt(jp.pad, ERIFLE.dmgBody, true, jp.point);
            break;
        }
    }
    const h = tr.hit;
    if (h && h.kind === 'dummy') applyDamageToDummy(h.dummy, h.part, 'erifle', h.dist);
    else if (h && h.kind === 'player') {
        const isHead = h.part === 'head';
        const amount = isHead ? ERIFLE.dmgHead : ERIFLE.dmgBody;
        const e = remotePlayers[h.remoteId];
        const hm = isHead ? e.mesh.userData.head : e.mesh.userData.torso;
        spawnDamagePopup(
            hm.getWorldPosition(new THREE.Vector3()),
            amount,
            isHead,
            damagePopupStackKey('erifle', remotePopupTargetKey(h.remoteId))
        );
        if (onlineEnabled && fbDb && currentRoomId) {
            fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(h.remoteId))
                .push()
                .set({
                    from: localPlayerId,
                    part: isHead ? 'head' : 'body',
                    weaponKind: 'erifle',
                    amount,
                    ts: Date.now(),
                });
        }
    }

    const flat = [];
    for (const q of tr.pts) flat.push(+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2));
    broadcastFireEvent('erifle', { pts: flat });
    return true;
}

function updateErifleModelFx(model, delta) {
    const ud = model && model.userData;
    if (!ud || !ud.isErifle) return;
    if (ud.kickT > 0) ud.kickT = Math.max(0, ud.kickT - delta);
    const k = ud.kickT / 0.12;
    ud.kickGroup.rotation.x = -0.1 * k;
    ud.kickGroup.position.z = -0.01 * k;
    ud.glowMat.emissiveIntensity = 1.3 + 2.2 * k;
}
function updateErifle(delta) {
    updateErifleModelFx(heldErifleModel, delta);
    updateErifleBeams(delta);
}
