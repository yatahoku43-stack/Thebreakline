const DEV_STAFF_CYCLE_MS = 60 * 60 * 1000,
    DEV_STAFF_PRESENT_MS = 30 * 60 * 1000;
const DEV_STAFF = [
    { id: 'kamu', label: 'kamu(開発者/管理者)', color: 0x7fd3ff, admin: true },
    { id: 'kanata', label: 'かなた(開発者)', color: 0xffb3d1 },
    { id: 'kykk', label: 'KYKK(開発者)', color: 0xc9ff7f },
    { id: 'kaoru', label: '薫薫薫(開発者)', color: 0xd9b3ff },
    { id: 'molmol', label: 'MOLMOL(開発者)', color: 0xffd27f },
];

const DEV_STAFF_ARMOURY_STOPS = LOBBY_HANGAR
    ? [
          // 格納庫: 武器庫の東の壁(有孔ボード)の前を見て回る
          [27.6, -1.6, -Math.PI / 2, 7],
          [27.6, 3.4, -Math.PI / 2, 8],
          [27.6, 8.4, -Math.PI / 2, 7],
          [27.6, 11.4, -Math.PI / 2, 8],
          [27.6, 6.0, -Math.PI / 2, 7],
      ]
    : NEW_LOBBY
      ? [
            // 新ロビー: ホールの右の壁のラックの前を順に見て回る(壁から2m、ラックの方を向く)。[x, z, 向き, 見る秒数] F座標
            [nlX(12.5), nlZ(19.4), -Math.PI / 2, 7],
            [nlX(12.5), nlZ(27.44), -Math.PI / 2, 8],
            [nlX(12.5), nlZ(36.4), -Math.PI / 2, 7],
            [nlX(12.5), nlZ(45.36), -Math.PI / 2, 8],
            [nlX(12.5), nlZ(54.32), -Math.PI / 2, 7],
            [nlX(12.5), nlZ(36.4), -Math.PI / 2, 6],
        ]
      : [
            [-28.8, -36.5, -Math.PI / 2, 8],
            [-28.8, -31.4, -Math.PI / 2, 7],
            [-25.3, -40.6, Math.PI, 8],
            [-17.4, -40.6, Math.PI, 8],
            [-22.9, -26.9, 0, 7],
            [-16.5, -26.9, 0, 8],
        ];
const devStaff = { list: [], built: false, broken: false, laptop: null, seat: null };
function devStaffForced() {
    try {
        if (typeof window.devStaffForce === 'boolean') return window.devStaffForce;
        const q = new URLSearchParams(location.search).get('devstaff');
        if (q === '1') return true;
        if (q === '0') return false;
    } catch (e) {}
    return null;
}

function devStaffPresentNow() {
    const f = devStaffForced();
    if (f !== null) return f;
    return Date.now() % DEV_STAFF_CYCLE_MS < DEV_STAFF_PRESENT_MS;
}

function devStaffTag(label) {
    const font = 'bold 44px -apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif';
    const m = document.createElement('canvas').getContext('2d');
    m.font = font;
    const w = Math.ceil(m.measureText(label).width) + 48,
        h = 64,
        cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c = cv.getContext('2d'),
        r = h / 2;
    c.fillStyle = 'rgba(30, 22, 4, 0.82)';
    c.beginPath();
    c.moveTo(r, 0);
    c.lineTo(w - r, 0);
    c.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2);
    c.lineTo(r, h);
    c.arc(r, r, r, Math.PI / 2, Math.PI * 1.5);
    c.closePath();
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = '#ffd54f';
    c.stroke();
    c.font = font;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 5;
    c.strokeStyle = 'rgba(0,0,0,0.85)';
    c.strokeText(label, w / 2, h / 2 + 2);
    c.fillStyle = '#ffe28a';
    c.fillText(label, w / 2, h / 2 + 2);
    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.renderOrder = 998;
    const hh = 0.22;
    sp.scale.set((hh * w) / h, hh, 1);
    return sp;
}

const KAMU_PC_IMG =
    'data:image/webp;base64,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';
function devStaffBuildLaptop() {
    const g = new THREE.Group(),
        mt = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.014, 0.32), mt(0x9aa0a8, 0.4, 0.6));
    base.position.y = 0.007;
    g.add(base);
    const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.27), new THREE.MeshBasicMaterial({ color: 0x23272e }));
    kb.rotation.x = -Math.PI / 2;
    kb.position.set(-0.012, 0.0145, 0);
    g.add(kb);
    const hinge = new THREE.Group();
    hinge.position.set(0.105, 0.014, 0);
    hinge.rotation.z = -0.3;
    g.add(hinge);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.21, 0.32), mt(0x7d838c, 0.4, 0.6));
    lid.position.y = 0.105;
    hinge.add(lid);

    // 画面はドット絵の静止画(コード風のスクロールはやめた)。読み込み前は黒
    const tex = new THREE.Texture();
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    const img = new Image();
    img.onload = () => {
        tex.image = img;
        tex.needsUpdate = true;
    };
    img.src = KAMU_PC_IMG;
    const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.3, 0.19),
        new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    );
    scr.rotation.y = -Math.PI / 2;
    scr.position.set(-0.0071, 0.105, 0);
    hinge.add(scr);
    g.userData.tex = tex;
    g.visible = false;
    scene.add(g);
    return g;
}

function devStaffReset(n) {
    const m = n.mesh,
        d = n.def,
        S = BREAK.scale,
        FX = (x) => BREAK.xIn + (x - BREAK.xIn) * S;
    n.t = Math.random() * 10;
    n.arm = [
        [0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0],
    ];
    n.ovOn = false;
    n.glow = 0.4;
    n.wisp = 0;
    n.wp = 0;
    n.mode = 'look';
    n.timer = 6;
    if (d.id === 'kamu') {
        const seat = lobbySeats.filter((q) => q.backDir === -1).sort((a, b) => b.z - a.z)[0];
        devStaff.seat = seat;
        if (seat) {
            m.position.set(seat.x + 0.12, seat.y + SIT_HIP_ABOVE_SEAT - m.userData.legHips[0].position.y, seat.z);
            m.rotation.y = seat.yaw;
            if (!devStaff.laptop) devStaff.laptop = devStaffBuildLaptop();
            devStaff.laptop.position.set(FX(-16.5) + 0.13, 0.775 * S, seat.z);
        }
    } else if (d.id === 'kanata') {
        m.position.set(-21.35, 0, 11.95);
        m.rotation.y = 2.12;
    } else if (d.id === 'kykk') {
        m.position.set(breakBoard.x, 0, breakBoard.z - 0.46);
        m.rotation.y = 0;
    } else if (d.id === 'molmol') {
        // 新ロビー: ホールの左の壁(カタナとクロスボウの間)で鎌を持って立つ
        if (LOBBY_HANGAR) {
            m.position.set(23.6, 0, 11.6);
            n.baseYaw = Math.PI;
        } else if (NEW_LOBBY) {
            m.position.set(nlX(-16.3), 0, nlZ(33.3));
            n.baseYaw = -Math.PI / 2;
        } else {
            m.position.set(-21.3, 0, -38.2);
            n.baseYaw = Math.PI;
        }
        m.rotation.y = n.baseYaw;
    } else {
        const w = DEV_STAFF_ARMOURY_STOPS[0];
        m.position.set(w[0], 0, w[1]);
        m.rotation.y = w[2];
    }
}

function devStaffBuild() {
    if (devStaff.built || lobbySeats.length === 0 || !breakBoard.x) return;
    devStaff.built = true;
    for (const def of DEV_STAFF) {
        const mesh = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, def.color);
        if (def.admin) setModelAdminBadge(mesh, true);
        const tag = devStaffTag(def.label);
        tag.position.set(0, DEFAULT_PLAYER_MODEL_CONFIG.bodyHeight + NAMETAG_HEIGHT_OFFSET, 0);
        mesh.add(tag);
        mesh.visible = false;
        scene.add(mesh);
        const n = {
            def,
            mesh,
            tag,
            k: 0,
            was: false,
            air: {
                onGround: true,
                velocityY: 0,
                justLanded: false,
                sliding: false,
                isRunning: false,
                runHoldTime: 0,
                crouching: false,
                sitting: false,
            },
        };
        if (def.id === 'kanata') {
            n.cig = cigBuildCigMesh();
            n.cig.scale.setScalar(2.4);
            n.cig.position.set(0, -0.085, 0.07);
            n.cig.rotation.x = -Math.PI / 2;
            mesh.userData.armWrists[0].add(n.cig);
        }
        if (def.id === 'molmol') {
            const wcfg = WEAPON_REGISTRY.sickle,
                model = wcfg && createRemoteWeaponModel('sickle');
            if (model) {
                const hand = mesh.userData.gunAttachPoints[weaponHandIndex(model)];
                hand.add(model);
                mesh.userData.heldGun = model;
                mesh.userData.isAiming = true;
                snapToAimPose(model, wcfg.drawPoseConfig, hand, wcfg.armStretch, mesh);
            }
        }
        devStaff.list.push(n);
    }
}

function devArmSet(n, i, tgt, dt, rate) {
    const d = n.mesh.userData,
        a = n.arm[i],
        k = 1 - Math.exp(-dt * (rate || 8));
    for (let j = 0; j < 5; j++) a[j] += (tgt[j] - a[j]) * k;
    d.armPivots[i].rotation.set(a[0], a[1], a[2]);
    d.armElbows[i].rotation.set(a[3], 0, 0);
    d.armWrists[i].rotation.set(a[4], 0, 0);
}

function devArmSync(n) {
    const d = n.mesh.userData;
    for (let i = 0; i < 2; i++) {
        const p = d.armPivots[i].rotation,
            e = d.armElbows[i].rotation,
            w = d.armWrists[i].rotation;
        n.arm[i] = [p.x, p.y, p.z, e.x, w.x];
    }
}

const _dsV = new THREE.Vector3(),
    _dsMouth = new THREE.Vector3();
function devStaffTick(delta) {
    const inLobby = gameMode === 'lobby';
    devStaffBuild();
    if (!devStaff.built) return;
    const present = devStaffPresentNow();
    const want = inLobby && present;
    if (devStaff.seat) devStaff.seat.devTaken = want;
    let anyVisible = false;
    for (const n of devStaff.list) {
        n.k += ((want ? 1 : 0) - n.k) * Math.min(1, delta * 4);
        if (!want && n.k < 0.02) {
            n.k = 0;
            n.mesh.visible = false;
            n.was = false;
            continue;
        }
        if (!n.was) {
            n.was = true;
            devStaffReset(n);
        }
        anyVisible = true;
        n.mesh.visible = true;
        n.mesh.scale.setScalar(Math.max(0.01, n.k));
        n.t += delta;
        devStaffAnimate(n, delta);
        const dist = camera.position.distanceTo(n.mesh.position);
        n.tag.visible = dist < 28 && n.k > 0.9;
    }
    if (devStaff.laptop) {
        const kam = devStaff.list.find((q) => q.def.id === 'kamu');
        devStaff.laptop.visible = !!(kam && kam.mesh.visible);
    }
}

function devStaffAnimate(n, dt) {
    const m = n.mesh,
        d = m.userData,
        t = n.t,
        id = n.def.id;
    if (id === 'kamu') {
        n.air.sitting = true;
        updatePlayerWalkAnimation(m, 0, dt, n.air);
        const busy = Math.sin(t * 0.9) > -0.35;
        const bob = (ph) => (busy ? Math.sin(t * 15 + ph) * 0.13 : 0);
        devArmSet(n, 0, [-1.35, 0, 0.2, -0.22, 0.55 + bob(0)], dt);
        devArmSet(n, 1, [-1.35, 0, -0.2, -0.22, 0.55 + bob(2.1)], dt);
        d.upperBody.rotation.x = 0.16 + 0.015 * Math.sin(t * 1.3);
    } else if (id === 'kanata') {
        n.air.sitting = false;
        updatePlayerWalkAnimation(m, 0, dt, n.air);
        const ph = t % 13,
            up = ph >= 5 && ph < 7.6,
            puff = ph >= 6.0 && ph < 7.6;
        devArmSet(n, 0, up ? [-1.55, 0, 0.05, -1.0, 0] : [-0.45, 0, 0.1, -0.55, 0], dt, 6);
        devArmSet(n, 1, [-0.6, 0, -0.35, -1.3, 0], dt);
        n.glow += ((puff ? 1 : 0.35) - n.glow) * Math.min(1, dt * 6);
        const tipY = cigUpdateCigParts(n.cig, 0.05 + 0.75 * ((t / 120) % 1), true, n.glow);
        n.wisp -= dt;
        if (n.wisp <= 0) {
            n.wisp = 0.22;
            _dsV.set(0, tipY, 0);
            n.cig.localToWorld(_dsV);
            cigEmit(
                _dsV,
                (Math.random() - 0.5) * 0.02,
                0.1 + Math.random() * 0.05,
                (Math.random() - 0.5) * 0.02,
                0.04,
                2.2,
                0.22
            );
        }
        if (ph >= 8.8 && ph < 10.4) {
            n.exh = (n.exh || 0) - dt;
            if (n.exh <= 0) {
                n.exh = 0.05;
                _dsMouth.set(0, BODY.headY - 0.08, 0.3);
                m.localToWorld(_dsMouth);
                const fx = Math.sin(m.rotation.y),
                    fz = Math.cos(m.rotation.y);
                cigEmit(
                    _dsMouth,
                    fx * (0.45 + Math.random() * 0.2) + (Math.random() - 0.5) * 0.1,
                    0.12 + Math.random() * 0.08,
                    fz * (0.45 + Math.random() * 0.2) + (Math.random() - 0.5) * 0.1,
                    0.09,
                    2.6,
                    0.32
                );
            }
        }
    } else if (id === 'kykk') {
        n.air.sitting = false;
        updatePlayerWalkAnimation(m, 0, dt, n.air);
        const think = t % 9 > 6.8;
        if (!think)
            devArmSet(
                n,
                0,
                [
                    -2.25 + 0.04 * Math.sin(t * 9),
                    0.22 * Math.sin(t * 1.7) + 0.06 * Math.sin(t * 8),
                    0.08,
                    -0.15,
                    -0.2 + 0.15 * Math.sin(t * 11),
                ],
                dt,
                10
            );
        else devArmSet(n, 0, [-1.2, 0, 0.15, -2.1, 0], dt, 6);
        devArmSet(n, 1, [-0.25, 0, -0.12, -0.5, 0], dt);
        m.rotation.y = 0.04 * Math.sin(t * 0.5);
    } else if (id === 'molmol') {
        n.air.sitting = false;
        updatePlayerWalkAnimation(m, 0, dt, n.air);
        m.rotation.y = (n.baseYaw != null ? n.baseYaw : Math.PI) + 0.55 * Math.sin(t * 0.4);
    } else {
        const stops = DEV_STAFF_ARMOURY_STOPS,
            w = stops[n.wp % stops.length];
        let moved = 0;
        const turn = (target) => {
            let df = target - m.rotation.y;
            df = Math.atan2(Math.sin(df), Math.cos(df));
            m.rotation.y += df * (1 - Math.exp(-dt * 5));
        };
        if (n.mode === 'walk') {
            const dx = w[0] - m.position.x,
                dz = w[1] - m.position.z,
                dist = Math.hypot(dx, dz);
            if (dist < 0.06) {
                n.mode = 'look';
                n.timer = w[3];
            } else {
                moved = Math.min(dist, 1.5 * dt);
                m.position.x += (dx / dist) * moved;
                m.position.z += (dz / dist) * moved;
                turn(Math.atan2(dx, dz));
            }
        } else {
            turn(w[2] + 0.3 * Math.sin(t * 0.7));
            n.timer -= dt;
            if (n.timer <= 0) {
                n.wp = (n.wp + 1) % stops.length;
                n.mode = 'walk';
            }
        }
        n.air.sitting = false;
        updatePlayerWalkAnimation(m, moved, dt, n.air);
        if (n.mode === 'look' && n.timer < w[3] * 0.5) {
            devArmSet(n, 0, [-1.1, 0, 0.2, -2.0, 0], dt, 5);
            n.ovOn = true;
            d.upperBody.rotation.x = 0.1;
        } else {
            devArmSync(n);
            n.ovOn = false;
        }
    }
}

function updateDevStaff(delta) {
    if (devStaff.broken) return;
    try {
        devStaffTick(delta);
    } catch (e) {
        devStaff.broken = true;
        try {
            console.error('devStaff', e);
        } catch (e2) {}
    }
}
