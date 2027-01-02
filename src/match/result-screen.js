// 勝利の演出
// 勝ったチーム全員が、試合で一番使った武器を片手に奥から歩いてくる → MVP が肩をすくめる → カメラが引いて、すぐ寄る
// → 武器の種類ごとの決めポーズ → 画面(シアンサイド・戦績・リマッチ)。仲間は近くの壁にもたれるか、銃を構える
const VIC = {
    speed: 1.7,
    shrugAt: 0.3,
    shrug: 1.45,
    pull: 0.44,
    punch: 0.2,
    ui: 0.55,
    buttons: 0.75,
    camH: 0.5,
    lookH: 1.12,
};
const duelResultShow = {
    active: false,
    t: 0,
    actors: [],
    T: null,
    dir: new THREE.Vector3(),
    anchor: new THREE.Vector3(),
    camFinal: new THREE.Vector3(),
    look: new THREE.Vector3(),
    hit: false,
    cardsShown: false,
    buttonsShown: false,
};
const _drRay = new THREE.Raycaster();
const _drV = new THREE.Vector3();

function sortDuelMvpOrder(ids) {
    return ids.slice().sort((x, y) => {
        const a = duelStatOf(x),
            b = duelStatOf(y);
        if (a.k !== b.k) return b.k - a.k;
        if (a.d !== b.d) return a.d - b.d;
        if (a.a !== b.a) return b.a - a.a;
        return x < y ? -1 : x > y ? 1 : 0;
    });
}

function duelResultNameOf(id) {
    if (id === localPlayerId) return shownName();
    const e = remotePlayers[id];
    return (e && e.name) || (id === duel.opponentId && duel.opponentName) || 'Player';
}

function duelResultWeaponOf(id) {
    // 一番倒した武器 → 一番長く持っていた武器 → 今の武器
    const st = duelStatOf(id),
        e = remotePlayers[id];
    let best = null,
        bv = 0;
    for (const k of new Set(Object.keys(st.w).concat(Object.keys(st.h)))) {
        const v = (st.w[k] || 0) * 1e5 + (st.h[k] || 0);
        if (WEAPON_REGISTRY[k] && v > bv) {
            bv = v;
            best = k;
        }
    }
    return (
        best ||
        (id === localPlayerId
            ? vicKeyOf(currentHotbarSlot >= 0 ? HOTBAR_ITEMS[currentHotbarSlot] : null) || currentLoadout.primary
            : e && vicKeyOf(e.weaponKey)) ||
        'ar'
    );
}

function duelResultColorOf(id) {
    if (id === localPlayerId) return player.userData.bodyColorHex;
    const e = remotePlayers[id];
    return (e && e.mesh && e.mesh.userData.bodyColorHex) || 0xf0f0f0;
}

// 武器の種類。決めポーズと歩く時の持ち方が変わる
const VIC_KIND = {
    ar: 'rifle',
    burst: 'rifle',
    wildcat: 'rifle',
    erifle: 'rifle',
    nailgun: 'rifle',
    aimbot: 'rifle',
    sniper: 'sniper',
    kar98k: 'sniper',
    dmr: 'sniper',
    shotgun: 'shotgun',
    rpg: 'heavy',
    launcher: 'heavy',
    crossbow: 'heavy',
    hmg: 'heavy',
    minigun: 'heavy',
    flamer: 'heavy',
    orbital: 'heavy',
    grappler: 'heavy',
    cooler: 'heavy',
    glock: 'pistol',
    revolver: 'pistol',
    flaregun: 'pistol',
    uzi: 'pistol',
    epistol: 'pistol',
    exogun: 'pistol',
    redpistol: 'pistol',
    knife: 'blade',
    dagger: 'blade',
    katana: 'blade',
    gunblade: 'blade',
    glitchblade: 'blade',
    trowel: 'blade',
    boomerang: 'blade',
    chainsaw: 'blade',
    sickle: 'pole',
    candycane: 'pole',
    lance: 'pole',
    banhammer: 'pole',
    ipbanhammer: 'pole',
    kickhammer: 'pole',
    shield: 'shield',
    fist: 'fist',
    eyelaser: 'fist',
};

function vicKind(key) {
    return VIC_KIND[key] || VIC_KIND[chtBase(key)] || 'item';
}

// 姿勢の表。座標は両肩の真ん中から [外側, 上, 前](武器を持つ手の側が外側の+)。左右どちらの手の武器でも同じ表を使う
// g=握る手の場所 f=武器の先の向き u=武器の上の向き(f が無ければ、いつもの構えの向き) / o=空いた手の場所 d=指先の向き z=手の幅の向き(空いた手の側が外側の+)
// b=[体のひねり, 前傾, 傾き, 首の左右, 首の上下, 首の傾き, 肩の上がり] / l=脚 [武器側の股の前後, 股の開き, ひざ, 反対側の股の前後, 開き, ひざ]
const VIC_HIP = { o: [0.4, -0.4, 0.02], d: [-0.75, -0.45, 0.45], z: [0.3, 0.5, 0.8], el: 0.9 },
    VIC_HANG = { o: [0.37, -0.5, 0.06], d: [0, -0.95, 0.3], z: [0, 0.3, 0.95] },
    VIC_UP = { o: [0.56, 0.56, 0.1], d: [0.12, 0.98, 0.1], z: [0.2, 0, 0.98], el: 0.5 };
const VIC_POSE = {
    low: Object.assign(
        { g: [0.4, -0.49, 0.1], f: [0.05, -0.62, 0.78], u: [0, 0.78, 0.62], b: [0, 0.02, 0, 0, 0, 0, 0] },
        VIC_HANG
    ),
    shoulder: Object.assign(
        { g: [0.4, -0.2, 0.27], f: [0.16, 0.66, -0.73], u: [0, 0.73, 0.66], b: [0, 0, 0, 0, 0, 0, 0] },
        VIC_HANG
    ),
    bladelow: Object.assign(
        { g: [0.42, -0.46, 0.08], f: [0.22, -0.52, 0.82], u: [0, 0.8, 0.5], b: [0, 0.02, 0, 0, 0, 0, 0] },
        VIC_HANG
    ),
    shrug: {
        g: [0.56, -0.19, 0.24],
        f: [0.7, 0.2, 0.68],
        u: [-0.45, 0.88, 0],
        o: [0.56, -0.17, 0.26],
        d: [0.78, 0.12, 0.6],
        z: [-0.55, 0.15, 0.8],
        b: [0, -0.05, 0.05, 0.16, 0.1, 0.24, 0.06],
        l: [0.02, 0.09, 0.02, -0.03, 0.09, 0.02],
    },

    // 決めポーズ(w=その前の溜め)
    rifle: Object.assign(
        {
            g: [0.45, 0.04, 0.22],
            f: [0.22, 0.97, -0.1],
            u: [0, 0.1, -1],
            b: [0.3, -0.04, -0.03, -0.22, -0.1, 0, 0],
            l: [0.2, 0.2, 0.06, -0.28, 0.2, 0.16],
        },
        VIC_HIP
    ),
    sniper: {
        g: [0.39, -0.22, 0.27],
        f: [0.18, 0.62, -0.76],
        u: [0, 0.76, 0.62],
        o: [0.27, 0.5, 0.25],
        d: [-0.8, 0.5, -0.25],
        z: [0.3, 0.2, 0.9],
        el: 0.7,
        b: [-0.22, -0.05, 0, 0.18, -0.06, -0.1, 0],
        l: [0.06, 0.1, 0, -0.1, 0.1, 0.05],
    },
    shotgun: Object.assign(
        {
            g: [0.38, -0.36, 0.14],
            f: [0.42, 0.62, 0.66],
            u: [0, 0.75, -0.66],
            b: [0.25, -0.06, 0.04, -0.18, -0.1, 0, 0],
            l: [0.16, 0.22, 0.08, -0.3, 0.2, 0.22],
        },
        VIC_UP
    ),
    heavy: Object.assign(
        {
            g: [0.36, -0.04, 0.26],
            f: [0.22, 0.36, 0.9],
            u: [0, 0.93, -0.36],
            b: [0.2, -0.06, 0.03, -0.12, -0.1, 0, 0],
            l: [0.14, 0.24, 0.1, -0.24, 0.24, 0.2],
        },
        VIC_UP
    ),
    pistol: Object.assign(
        {
            g: [0.46, 0.06, 0.46],
            f: [0.46, 0.1, 0.88],
            u: [-0.25, 0.97, 0],
            b: [0.42, -0.04, 0.03, -0.34, -0.02, 0, 0],
            l: [0.26, 0.16, 0.1, -0.26, 0.18, 0.14],
            spin: 2,
        },
        VIC_HIP
    ),
    blade: {
        g: [0.6, -0.26, 0.16],
        f: [0.78, -0.3, 0.55],
        u: [0.3, 0.9, 0],
        o: [0.12, -0.08, 0.5],
        d: [-0.35, 0.85, 0.35],
        z: [0.9, 0.3, 0],
        b: [0.38, 0.16, 0.05, -0.32, -0.12, 0, 0],
        l: [0.62, 0.26, 0.34, -0.72, 0.24, 0.8],
        wind: { g: [-0.1, 0.12, 0.4], f: [-0.75, 0.55, 0.2], b: [-0.55, 0.06, 0, 0.35, 0, 0, 0] },
    },
    pole: Object.assign(
        {
            g: [0.48, -0.1, 0.25],
            f: [0.1, 1, 0.05],
            u: [0.9, 0, 0.45],
            b: [0.16, -0.05, 0, -0.12, -0.08, 0, 0],
            l: [0.1, 0.22, 0.03, -0.14, 0.22, 0.06],
            wind: { g: [-0.02, -0.02, 0.44], f: [-0.9, 0.2, 0.4], b: [-0.45, 0.06, 0, 0.3, 0, 0, 0] },
        },
        VIC_HIP
    ),
    shield: Object.assign(
        { g: [0.36, -0.14, 0.36], b: [0.2, 0.04, 0, -0.16, -0.05, 0, 0], l: [0.3, 0.2, 0.2, -0.4, 0.22, 0.42] },
        VIC_UP
    ),
    item: Object.assign(
        {
            g: [0.5, 0.12, 0.42],
            b: [0.25, -0.05, 0.03, -0.2, -0.06, 0.06, 0],
            l: [0.12, 0.16, 0.04, -0.2, 0.16, 0.1],
            toss: 1,
        },
        VIC_HIP
    ),
    fist: Object.assign(
        {
            g: [0.55, 0.6, 0.1],
            b: [0.15, -0.07, 0.04, -0.1, -0.14, 0, 0],
            l: [0.12, 0.22, 0.06, -0.2, 0.22, 0.14],
            raise: 1,
        },
        VIC_HIP
    ),
    // 仲間
    lean: {
        g: [0.36, -0.5, 0.14],
        f: [0.1, -0.66, 0.75],
        u: [0, 0.75, 0.66],
        o: [-0.1, -0.25, 0.25],
        d: [-0.95, 0.1, 0.1],
        z: [0, -0.6, 0.8],
        b: [0, 0.12, 0, 0, 0.05, 0, 0],
        l: [-0.1, 0.06, 0, -0.72, 0.03, 1.42],
        tilt: 0.19,
    },
    ready: { ready: 1, b: [0, 0.05, 0, 0, 0, 0, 0], l: [0.3, 0.12, 0.1, -0.32, 0.12, 0.24] },
};
const _vicM = new THREE.Matrix4(),
    _vicN = new THREE.Matrix4(),
    _vicX = new THREE.Vector3(),
    _vicY = new THREE.Vector3(),
    _vicZ = new THREE.Vector3(),
    _vicS = new THREE.Vector3(),
    _vicQ = new THREE.Quaternion();
function vicBasis(f, u, out) {
    // f を前(z)、u を上(y)にした向き
    const z = _vicZ.copy(f).normalize(),
        y = _vicY.copy(u);
    y.addScaledVector(z, -y.dot(z));
    if (y.lengthSq() < 1e-5) {
        y.set(0, 1, 0).addScaledVector(z, -z.y);
        if (y.lengthSq() < 1e-5) y.set(0, 0, 1);
    }
    y.normalize();
    return out.setFromRotationMatrix(_vicN.makeBasis(_vicX.crossVectors(y, z), y, z));
}

// いつもの構えを1度作って、武器が手のどこにどう付いているかを測る。これで、どの武器も同じ表の姿勢で持てる
function vicCapture(key) {
    const kind = vicKind(key),
        model = kind === 'fist' ? null : createRemoteWeaponModel(key),
        W = WEAPON_REGISTRY[key];
    if (!model) return { key, kind: 'fist', gun: null, mi: 0 };
    const m = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, 0xffffff),
        d = m.userData,
        mi = weaponHandIndex(model),
        base = d.aimPitchPivot.position.y,
        hand = d.gunAttachPoints[mi];
    scene.add(m);
    hand.add(model);
    d.heldGun = model;
    d.isAiming = true;
    if (W.aimPoseConfig) snapToAimPose(model, W.aimPoseConfig, hand, W.armStretch, m);
    for (let f = 0; f < 60; f++)
        updatePlayerWalkAnimation(m, 0, 1 / 60, {
            onGround: true,
            velocityY: 0,
            justLanded: false,
            sliding: false,
            isRunning: false,
            runHoldTime: 0,
            crouching: false,
        });
    m.updateMatrixWorld(true);
    const C = {
        key,
        kind,
        gun: model,
        mi,
        p: new THREE.Vector3(),
        q: new THREE.Quaternion(),
        s: new THREE.Vector3(),
        H: [],
        ax: new THREE.Vector3(0, 0, 1),
        up: new THREE.Vector3(0, 1, 0),
    };
    _vicM.copy(hand.matrixWorld).invert().multiply(model.matrixWorld).decompose(C.p, C.q, C.s);
    for (let i = 0; i < 2; i++) {
        const h = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
        _vicM
            .copy(d.upperBody.matrixWorld)
            .invert()
            .multiply(d.gunAttachPoints[i].matrixWorld)
            .decompose(h.p, h.q, _vicS);
        h.p.y -= base;
        C.H.push(h);
    }

    // 手から見た武器の頂点: 先の向き・長さ・反対側の長さ
    const pts = [],
        inv = new THREE.Matrix4().copy(hand.matrixWorld).invert(),
        iq = C.q.clone().invert();
    let far = 0;
    model.traverse((o) => {
        if (!o.isMesh || !o.visible || !o.geometry.attributes.position || (o.material && o.material.transparent))
            return;
        const a = o.geometry.attributes.position,
            st = Math.max(1, (a.count / 160) | 0);
        _vicM.copy(inv).multiply(o.matrixWorld);
        for (let i = 0; i < a.count; i += st)
            pts.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(_vicM).applyQuaternion(iq));
    });
    if (kind === 'blade' || kind === 'pole') {
        for (const v of pts)
            if (v.lengthSq() > far) {
                far = v.lengthSq();
                C.ax.copy(v).normalize();
            }
        let w = 0;
        for (const v of pts) {
            const t = v.dot(C.ax);
            _vicS.copy(v).addScaledVector(C.ax, -t);
            if (_vicS.lengthSq() > w) {
                w = _vicS.lengthSq();
                C.up.copy(_vicS).normalize();
            }
        }
    }
    C.len = 0.05;
    C.tail = 0;
    for (const v of pts) {
        const t = v.dot(C.ax);
        if (t > C.len) C.len = t;
        if (-t > C.tail) C.tail = -t;
    }
    C.b = vicBasis(C.ax, C.up, new THREE.Quaternion()).clone();
    hand.remove(model);
    d.heldGun = null;
    scene.remove(m);
    m.traverse((o) => {
        if (o.userData.sharedGfx || !o.isMesh) return;
        if (o.geometry) o.geometry.dispose();
    });
    return C;
}

// 表の姿勢を、この人の体と武器の数字にする
function vicPose(a, P) {
    const C = a.cap,
        s = C.mi === 0 ? -1 : 1,
        out = {
            p: new THREE.Vector3(),
            q: new THREE.Quaternion(),
            p2: new THREE.Vector3(),
            q2: new THREE.Quaternion(),
            b: P.b.slice(),
            l: P.l || null,
            el: P.el || 0,
            tilt: P.tilt || 0,
        };
    const v = (k, q) => new THREE.Vector3(k[0] * q, k[1], k[2]),
        free = (D, q, p, qq) => {
            const r = chtHand(
                { rig: 1, fp: D.o, tp: D.o, d: [D.d[0] * q, D.d[1], D.d[2]], z: [D.z[0] * q, D.z[1], D.z[2]] },
                false,
                { p: new THREE.Vector3(), q: new THREE.Quaternion() }
            );
            p.copy(r.p);
            p.x *= q;
            qq.copy(r.q);
        };
    out.b[0] *= s;
    out.b[2] *= s;
    out.b[3] *= s;
    out.b[5] *= s;
    if (P.ready && C.gun) {
        out.p.copy(C.H[C.mi].p);
        out.q.copy(C.H[C.mi].q);
        out.p2.copy(C.H[1 - C.mi].p);
        out.q2.copy(C.H[1 - C.mi].q);
        return out;
    }
    const Q = P.ready ? VIC_POSE.low : P;
    if (!C.gun)
        free(
            Q.raise || Q === VIC_POSE.shrug
                ? { o: Q.g, d: Q.raise ? VIC_UP.d : Q.d, z: Q.raise ? VIC_UP.z : Q.z }
                : VIC_HANG,
            s,
            out.p,
            out.q
        );
    else {
        out.p.copy(v(Q.g, s));
        if (Q.f) {
            const f = v(Q.f, s).normalize();
            if (f.y < -0.05) {
                const lim = Math.max(0.04, (a.shY + out.p.y - 0.07) / C.len);
                if (-f.y > lim) {
                    const h = Math.hypot(f.x, f.z) || 1,
                        k = Math.sqrt(Math.max(0, 1 - lim * lim)) / h;
                    f.set(f.x * k, -lim, f.z * k);
                }
            } // 先が床に刺さらない
            if (f.y > 0.5) out.p.y = Math.max(out.p.y, Math.min(0.15, C.tail * f.y - a.shY + 0.03));
            vicBasis(f, v(Q.u || [0, 1, 0], s), out.q)
                .multiply(_vicQ.copy(C.b).invert())
                .multiply(_vicQ.copy(C.q).invert());
        } else out.q.copy(C.H[C.mi].q);
    }
    free(Q, -s, out.p2, out.q2);
    return out;
}

function vicMix(A, B, k, out) {
    out.p.lerpVectors(A.p, B.p, k);
    out.q.copy(A.q).slerp(B.q, k);
    out.p2.lerpVectors(A.p2, B.p2, k);
    out.q2.copy(A.q2).slerp(B.q2, k);
    out.b = A.b.map((x, i) => x + (B.b[i] - x) * k);
    out.lw = (A.l ? 1 : 0) + ((B.l ? 1 : 0) - (A.l ? 1 : 0)) * k;
    const a = A.l || B.l,
        b = B.l || A.l;
    out.l = a ? a.map((x, i) => x + (b[i] - x) * k) : null;
    out.el = A.el + (B.el - A.el) * k;
    out.tilt = A.tilt + (B.tilt - A.tilt) * k;
    return out;
}

function createDuelResultActor(id) {
    const mesh = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, duelResultColorOf(id)),
        d = mesh.userData,
        cap = vicCapture(duelResultWeaponOf(id)),
        a = {
            id,
            mesh,
            cap,
            sk: cap.gun && wskApply(cap.gun, cap.key, wskOfAny(id, cap.key), true),
            shY: d.aimPitchPivot.position.y,
            hipY: d.legHips[0].position.y,
        };
    applySkinToModel(mesh, id === localPlayerId ? localSkinPack() : (remoteMeta[id] || {}).sk | 0);
    setModelAdminBadge(mesh, playerBadgeOn(id));

    // 首: 頭と頭のスキンを1つにまとめて、うなずけるようにする
    const neck = new THREE.Group(),
        ny = d.skinDims.headY - d.skinDims.headR * 0.9;
    neck.position.set(0, ny, 0);
    for (const o of [d.firstPersonHiddenParts[0], d.head, d.skin && d.skin.head])
        if (o) {
            neck.add(o);
            o.position.y -= ny;
        }
    d.upperBody.add(neck);
    a.neck = neck;
    d.emoNeck = neck;
    if (cap.gun) {
        cap.gun.visible = true;
        d.gunAttachPoints[cap.mi].add(cap.gun);
        d.vicGun = cap.gun;
        cap.gun.scale.copy(cap.s);
        cap.gun.position.copy(cap.p);
        cap.gun.quaternion.copy(cap.q);
    }
    scene.add(mesh);
    a.cur = vicPose(a, VIC_POSE.low);
    a.save = null;
    a.P = (n) =>
        (a.pc || (a.pc = {}))[n] ||
        (a.pc[n] = vicPose(a, typeof VIC_POSE[n].g === 'object' || VIC_POSE[n].ready ? VIC_POSE[n] : VIC_POSE.low));
    const K = cap.kind;
    a.carry = a.P(K === 'heavy' || K === 'pole' ? 'shoulder' : K === 'blade' ? 'bladelow' : 'low');
    const W = VIC_POSE[K].wind;
    if (W) a.wind = vicPose(a, Object.assign({}, VIC_POSE[K], W));
    return a;
}

// 1人分の姿勢を付ける。walk=歩きの割合 / spin=手の中で回す角度 / toss=投げ上げる高さ
function vicApply(a, pose, moved, dt, walk, spin, toss) {
    const d = a.mesh.userData,
        C = a.cap,
        i = C.mi,
        s = i === 0 ? -1 : 1,
        B = pose.b,
        lw = pose.lw === undefined ? (pose.l ? 1 : 0) : pose.lw;
    unposeEmo(a.mesh);
    if (a.save) {
        const v = a.save;
        for (let n = 0; n < 2; n++) {
            d.legHips[n].rotation.set(v[n * 3], 0, v[n * 3 + 1]);
            d.legKnees[n].rotation.x = v[n * 3 + 2];
        }
        d.upperBody.position.y = v[6];
        d.upperBody.rotation.set(v[7], v[8], v[9]);
    } // 歩きの計算は、前の歩きの続きからやらせる
    d.heldGun = null;
    d.isAiming = false;
    updatePlayerWalkAnimation(a.mesh, moved, dt, {
        onGround: true,
        velocityY: 0,
        justLanded: false,
        sliding: false,
        isRunning: false,
        runHoldTime: 0,
        crouching: false,
    });
    a.save = [
        d.legHips[0].rotation.x,
        d.legHips[0].rotation.z,
        d.legKnees[0].rotation.x,
        d.legHips[1].rotation.x,
        d.legHips[1].rotation.z,
        d.legKnees[1].rotation.x,
        d.upperBody.position.y,
        d.upperBody.rotation.x,
        d.upperBody.rotation.y,
        d.upperBody.rotation.z,
    ];
    a.br = (a.br || Math.random() * 6) + dt;
    const br = Math.sin(a.br * 1.9),
        sw = Math.sin(d.walkPhase || 0) * walk;
    // 脚。一番低い足が床に付くように、体ごと上げ下げする
    let drop = 0;
    if (lw > 0) {
        const L1 = a.hipY * 0.52,
            L2 = a.hipY - L1;
        let low = 1e9;
        for (let n = 0; n < 2; n++) {
            const o = n === i ? 0 : 3,
                sd = n === 0 ? -1 : 1,
                h = d.legHips[n].rotation,
                k = d.legKnees[n].rotation;
            h.x += (pose.l[o] - h.x) * lw;
            h.z += (sd * pose.l[o + 1] - h.z) * lw;
            k.x += (pose.l[o + 2] - k.x) * lw;
            low = Math.min(low, a.hipY - (L1 * Math.cos(h.x) + L2 * Math.cos(h.x + k.x)) * Math.cos(h.z));
        }
        drop = -low * lw;
    }
    const wy = a.save[6] * (1 - lw);
    d.upperBody.position.set(0, wy + br * 0.004, 0);
    d.upperBody.rotation.set(B[1] + a.save[7] * (1 - lw), B[0] + a.save[8] * (1 - lw), B[2] + a.save[9] * (1 - lw));
    a.neck.rotation.set(B[4] + br * 0.008, B[3] + (a.look || 0), B[5]);
    d.aimPitchPivot.position.set(0, a.shY + B[6] + br * 0.003, 0);
    d.aimPitchPivot.quaternion.identity();
    a.mesh.position.y = a.gy + drop;
    a.mesh.rotation.set(-pose.tilt, a.yaw, 0, 'YXZ');

    // 両手。歩く間は、足と逆に振る
    const H = _chtK.H,
        M = H[i],
        O = H[1 - i],
        f = i === 0 ? 1 : -1;
    M.p.copy(pose.p);
    M.q.copy(pose.q);
    O.p.copy(pose.p2);
    O.q.copy(pose.q2);
    M.el = 0;
    O.el = pose.el;
    M.p.z += sw * f * 0.07;
    M.p.y += Math.abs(sw) * 0.012;
    O.p.z -= sw * f * 0.17;
    O.p.y += Math.abs(sw) * 0.035;
    chtArm(d, i, M);
    chtArm(d, 1 - i, O);
    O.el = 0;
    if (C.gun) {
        C.gun.position.copy(C.p);
        C.gun.quaternion.copy(C.q);
        if (spin || toss) {
            _vicX.crossVectors(C.up, C.ax).normalize().applyQuaternion(C.q);
            _vicQ.setFromAxisAngle(_vicX, -(spin || 0));
            C.gun.position.applyQuaternion(_vicQ);
            C.gun.quaternion.premultiply(_vicQ);
            if (toss) C.gun.position.add(_vicY.set(0, toss, 0).applyQuaternion(_vicQ.copy(pose.q).invert()));
        }
    }
    if (d.emo) {
        poseEmo(a.mesh, dt);
        const e = d.emo;
        if (e) {
            a.mesh.position.y = a.gy + drop * (1 - e.w);
            a.mesh.rotation.x *= 1 - e.w;
        }
    }
    a.mesh.updateMatrixWorld(true);
}

function disposeDuelResultActor(mesh) {
    emoClear(mesh);

    const gun = mesh.userData.vicGun || mesh.userData.heldGun; // 武器の形は全員で共用なので、捨てない
    if (gun && gun.parent) gun.parent.remove(gun);
    if (mesh.userData.skin) applySkinToModel(mesh, 0);
    scene.remove(mesh);
    mesh.traverse((o) => {
        if (o.userData.sharedGfx) return;
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
            else o.material.dispose();
        }
    });
}

function duelResultFreeDist(origin, dir, maxDist) {
    let best = maxDist;
    for (const h of [0.5, 1.3]) {
        _drV.set(origin.x, origin.y + h, origin.z);
        _drRay.set(_drV, dir);
        _drRay.far = maxDist;
        const hits = _drRay.intersectObjects(collidableMeshes, false);
        if (hits.length && hits[0].distance < best) best = hits[0].distance;
    }
    return best;
}

function duelResultLineClear(from, target) {
    _drV.copy(target).sub(from);
    const dist = _drV.length();
    _drRay.set(from, _drV.normalize());
    _drRay.far = dist;
    const hits = _drRay.intersectObjects(collidableMeshes, false);
    return !(hits.length && hits[0].distance < dist - 0.3);
}

function vicBlocked(x, z, y, r) {
    for (const c of activeCollidersNow())
        if (
            x > c.minX - r &&
            x < c.maxX + r &&
            z > c.minZ - r &&
            z < c.maxZ + r &&
            y + 0.15 < c.maxY &&
            y + 1.9 > c.minY
        )
            return true;
    return false;
}

function vicWalkable(a, b, y0, r) {
    // a から b まで、ぶつからず、段差も大きくない
    const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.3));
    for (let i = 0; i <= n; i++) {
        const u = i / n,
            x = a.x + (b.x - a.x) * u,
            z = a.z + (b.z - a.z) * u,
            y = duelGroundAt(x, z);
        if (!(Math.abs(y - y0) < 0.45) || vicBlocked(x, z, y, r || PLAYER_RADIUS + 0.06)) return false;
    }
    return true;
}

function vicSegClear(a, b, m) {
    // 箱だけで見る、速い見通し
    for (const c of activeCollidersNow()) {
        let t0 = 0,
            t1 = 1,
            ok = true;
        for (const [p, q, lo, hi] of [
            [a.x, b.x, c.minX - m, c.maxX + m],
            [a.y, b.y, c.minY - m, c.maxY + m],
            [a.z, b.z, c.minZ - m, c.maxZ + m],
        ]) {
            const d = q - p;
            if (Math.abs(d) < 1e-6) {
                if (p < lo || p > hi) {
                    ok = false;
                    break;
                }
                continue;
            }
            let u = (lo - p) / d,
                v = (hi - p) / d;
            if (u > v) [u, v] = [v, u];
            if (u > t0) t0 = u;
            if (v < t1) t1 = v;
            if (t0 > t1) {
                ok = false;
                break;
            }
        }
        if (ok) return false;
    }
    return true;
}

// 仲間の立つ場所 [横, MVP より後ろ]。広い並び → 狭い並び
const VIC_SLOTS = [
    [
        [1.5, 0.75],
        [-1.5, 0.85],
        [2.3, 1.5],
        [-2.3, 1.6],
    ],
    [
        [1.05, 0.8],
        [-1.05, 0.9],
        [1.8, 1.5],
        [-1.8, 1.6],
    ],
    [
        [0.85, 0.75],
        [-0.85, 0.85],
        [0.45, 1.7],
        [-0.45, 1.8],
    ],
];
function vicTanH() {
    return Math.tan(((camera.fov || 75) * Math.PI) / 360) * camera.aspect;
}

// 舞台を探す: MVP の止まる所・歩いてくる向き・カメラの距離。全員が画面に入り、見通せる所
function vicPlan(spots, mates, center) {
    const tan = vicTanH() * 0.8,
        V = (p, d, sd, k, sx) => new THREE.Vector3(p.x - d.x * k + sd.x * sx, 0, p.z - d.z * k + sd.z * sx);
    let spare = null;
    for (let si = 0; si < (mates ? VIC_SLOTS.length : 1); si++) {
        const cand = [],
            slots = VIC_SLOTS[si].slice(0, mates);
        let need = 2.3;
        for (const [x, k] of slots) need = Math.max(need, (Math.abs(x) + 0.42) / tan - k);
        for (let pi = 0; pi < spots.length; pi++)
            for (const k of [0, 2, 4, 6, 8]) {
                const sp = spots[pi],
                    tc = new THREE.Vector3(center.x - sp.x, 0, center.z - sp.z);
                if (tc.lengthSq() < 1e-3) tc.set(0, 0, 1);
                const len = tc.length();
                if (k > len + 1) continue;
                tc.normalize();
                const A = new THREE.Vector3(sp.x + tc.x * k, 0, sp.z + tc.z * k);
                A.y = duelGroundAt(A.x, A.z);
                if (!isFinite(A.y) || vicBlocked(A.x, A.z, A.y, PLAYER_RADIUS + 0.1)) continue;
                for (let i = 0; i < 16; i++) {
                    const ang = (i * Math.PI) / 8,
                        d = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)),
                        sd = new THREE.Vector3(d.z, 0, -d.x);
                    const cam = A.clone().addScaledVector(d, need);
                    cam.y = A.y + VIC.camH;
                    const chest = A.clone();
                    chest.y += 1.1;
                    const back = cam.clone().addScaledVector(d, 0.9);
                    if (!vicSegClear(back, chest, 0.22)) continue;
                    const ends = slots.map(([x, kk]) => {
                        const e = V(A, d, sd, kk, x);
                        e.y = duelGroundAt(e.x, e.z);
                        return e;
                    });
                    if (
                        ends.some(
                            (e) =>
                                !(Math.abs(e.y - A.y) < 0.45) ||
                                vicBlocked(e.x, e.z, e.y, PLAYER_RADIUS) ||
                                !vicSegClear(cam, e.clone().setY(e.y + 1.2), 0.02)
                        )
                    )
                        continue;
                    let walk = 0;
                    for (const w of [5.6, 4.4, 3.4, 2.4, 1.6])
                        if (
                            vicWalkable(V(A, d, sd, w, 0), A, A.y) &&
                            slots.every(([x, kk], n) => vicWalkable(V(A, d, sd, kk + w, x * 0.6), ends[n], A.y))
                        ) {
                            walk = w;
                            break;
                        }
                    if (walk)
                        cand.push({
                            A,
                            d,
                            sd,
                            need,
                            walk,
                            ends,
                            cam,
                            score: walk * 1.5 - pi * 0.3 - k * 0.1 - si * 1.2,
                        });
                }
            }
        // 上から順に本物の壁で確かめ、もたれる壁が近くにある所を優先する
        cand.sort((a, b) => b.score - a.score);
        let best = null,
            seen = 0;
        for (const c of cand.slice(0, 60))
            if (
                duelResultLineClear(c.cam, c.A.clone().setY(c.A.y + 1.2)) &&
                duelResultFreeDist(c.A, c.d, c.need + 0.7) > c.need + 0.6 &&
                c.ends.every((e) => duelResultLineClear(c.cam, e.clone().setY(e.y + 1.2)))
            ) {
                c.starts = slots.map(([x, kk]) => V(c.A, c.d, c.sd, kk + c.walk, x * 0.6));
                c.leans = [];
                for (let n = 0; n < Math.ceil(mates / 2); n++) {
                    const L = vicLeanSpot(
                        c,
                        c.starts[n],
                        c.leans.map((q) => q.e)
                    );
                    if (L) c.leans.push(L);
                }
                c.score += c.leans.length * 2.6;
                if (!best || c.score > best.score) best = c;
                if (!mates || ++seen >= 9) break;
            }
        if (best && (best.walk >= 2.4 || si === VIC_SLOTS.length - 1 || !mates)) return best;
        if (best && !spare) spare = best;
    }
    return spare;
}

// もたれる壁: カメラから見えて、MVP の近くで、正面がだいたいカメラを向く面
function vicLeanSpot(P, start, taken) {
    const tan = vicTanH() * 0.78;
    let best = null;
    for (const c of activeCollidersNow()) {
        if (c.maxY < P.A.y + 1.15 || c.minY > P.A.y + 0.35) continue;
        for (const [nx, nz] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ]) {
            if (nx * P.d.x + nz * P.d.z < -0.15) continue;
            const lo = nx ? c.minZ : c.minX,
                hi = nx ? c.maxZ : c.maxX;
            if (hi - lo < 0.5) continue;
            const face = nx > 0 ? c.maxX : nx < 0 ? c.minX : nz > 0 ? c.maxZ : c.minZ,
                mid = nx ? P.A.z : P.A.x;
            for (const o of [-2.8, -2.1, -1.4, -0.7, 0, 0.7, 1.4, 2.1, 2.8]) {
                const t = Math.max(lo + 0.3, Math.min(hi - 0.3, mid + o)),
                    g = 0.345,
                    e = nx ? new THREE.Vector3(face + nx * g, 0, t) : new THREE.Vector3(t, 0, face + nz * g);
                e.y = duelGroundAt(e.x, e.z);
                if (!(Math.abs(e.y - P.A.y) < 0.25)) continue;
                const rx = e.x - P.cam.x,
                    rz = e.z - P.cam.z,
                    dep = -(rx * P.d.x + rz * P.d.z),
                    lat = rx * P.sd.x + rz * P.sd.z,
                    dA = Math.hypot(e.x - P.A.x, e.z - P.A.z);
                if (
                    dep < 1.7 ||
                    Math.abs(lat) + 0.35 > dep * tan ||
                    dA < 0.95 ||
                    dA > 3.8 ||
                    taken.some((q) => Math.hypot(q.x - e.x, q.z - e.z) < 0.95)
                )
                    continue;
                if (Math.abs(lat / dep) < 0.5 / P.need && dep > P.need) continue; // MVP の真後ろに隠れない
                if (vicBlocked(e.x, e.z, e.y, 0.2)) continue;
                const score = dA + Math.abs(dep - P.need) * 0.3;
                if (best && best.score <= score) continue;
                const out = e.clone();
                out.x += nx * 0.35;
                out.z += nz * 0.35;
                if (
                    !vicWalkable(start, out, P.A.y, PLAYER_RADIUS - 0.02) ||
                    !duelResultLineClear(P.cam, e.clone().setY(e.y + 1.25)) ||
                    !duelResultLineClear(P.cam, e.clone().setY(e.y + 0.6))
                )
                    continue;
                _drRay.set(_drV.set(e.x, e.y + 0.95, e.z), _vicS.set(-nx, 0, -nz));
                _drRay.far = 0.6;
                const hit = _drRay.intersectObjects(collidableMeshes, false)[0];
                if (!hit || Math.abs(hit.distance - g) > 0.09) continue; // 見た目の壁が本当にそこにあるか
                best = { score, e, yaw: Math.atan2(nx, nz) };
            }
        }
    }
    return best;
}

function showDuelVictory(iWon, winTeam) {
    accRecordMatch(iWon, false);
    if (rankNow.on)
        rankReport(
            iWon,
            Object.keys(remotePlayers).some((id) => duel.teams[id] && duel.teams[id] !== duel.myTeam) ? 0 : 2
        );
    hideDuelRespawnScreen();
    hideDuelRoundResult();
    {
        const te = document.getElementById('duel-timer');
        if (te) {
            te.style.display = 'none';
            te.className = '';
        }
    }
    const countdownEl = document.getElementById('duel-round-countdown');
    if (countdownEl) countdownEl.style.display = 'none';
    const deathOverlay = document.getElementById('duel-death-overlay');
    if (deathOverlay) deathOverlay.style.display = 'none';
    blExitLock();
    if (duelSpectateTimer) {
        clearInterval(duelSpectateTimer);
        duelSpectateTimer = null;
    }
    duelSpectateTarget = null;
    duelFreezeMovement = true;
    if (state.adsActive) setAdsActive(false);
    clearAllCorpses();
    startDuelResultShow(winTeam || (iWon ? duel.myTeam : duelEnemyTeamId()));
}

function startDuelResultShow(winTeam) {
    endDuelResultShow();
    const winners = sortDuelMvpOrder(duelTeamMembers(winTeam));
    if (winners.length === 0) winners.push(winTeam === duel.myTeam ? localPlayerId : duel.opponentId || localPlayerId);
    const S = duelResultShow,
        mates = winners.length - 1,
        spawns = buildDuelSpawnMap(),
        list = duelTeamSpawnsOf(duel.map, duel.mode),
        center = { x: (list.A[0].x + list.B[0].x) / 2, z: (list.A[0].z + list.B[0].z) / 2 };
    const sp = spawns[winners[0]] || (list[winTeam] || list.A)[0],
        spots = [sp]
            .concat(list[winTeam] || [], list.A, list.B)
            .filter((p, i, L) => L.findIndex((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.5) === i);
    let P = vicPlan(spots, mates, center);
    if (!P || P.walk < 3) {
        const Q = vicPlan(duelRespawnPointsOf(duel.map).concat([center]), mates, center);
        if (Q && (!P || Q.walk > P.walk + 0.5)) P = Q;
    } // 狭い時は、ほかの場所も探す
    if (!P) {
        const d = new THREE.Vector3(center.x - sp.x, 0, center.z - sp.z);
        if (d.lengthSq() < 1e-3) d.set(0, 0, 1);
        d.normalize();
        const A = new THREE.Vector3(sp.x, duelGroundAt(sp.x, sp.z), sp.z),
            sd = new THREE.Vector3(d.z, 0, -d.x);
        P = {
            A,
            d,
            sd,
            need: 2.6,
            walk: 1.0,
            cam: A.clone()
                .addScaledVector(d, 2.6)
                .setY(A.y + VIC.camH),
            ends: VIC_SLOTS[1].slice(0, mates).map(([x, k]) =>
                A.clone()
                    .addScaledVector(d, -k * 0.4)
                    .addScaledVector(sd, x)
            ),
        };
    }
    const walkYaw = Math.atan2(P.d.x, P.d.z),
        tA = P.walk / VIC.speed,
        actors = [];
    const latOf = (e) => (e.x - P.A.x) * P.sd.x + (e.z - P.A.z) * P.sd.z,
        leans = P.leans || [],
        pool = P.ends.slice();
    for (const q of leans) {
        const s0 = Math.sign(latOf(q.e)),
            i = pool.findIndex((e) => Math.sign(latOf(e)) === s0);
        pool.splice(i < 0 ? 0 : i, 1);
    } // もたれる人がいる側は空けて、残りの人は反対側に立つ
    winners.forEach((id, n) => {
        const a = createDuelResultActor(id);
        a.partner = n > 0;
        actors.push(a);
        a.end = n ? (leans[n - 1] ? P.ends[n - 1] : pool[n - 1 - leans.length]).clone() : P.A.clone();
        a.start = (
            n && P.starts
                ? P.starts[P.ends.findIndex((e) => e.distanceToSquared(a.end) < 1e-6)]
                : a.end.clone().addScaledVector(P.d, -P.walk)
        ).clone();
        a.endYaw = walkYaw;
        a.stay = a.carry;
        if (n) {
            const lean = leans[n - 1];
            a.stay = a.P('ready');
            if (lean) {
                a.end = lean.e;
                a.endYaw = lean.yaw;
                a.stay = a.P('lean');
                a.lean = true;
            } else {
                a.endYaw = walkYaw + Math.sign(latOf(a.end)) * 0.55;
            } // 構える人は、少し外を見張る
        }
        const v = a.end.clone().sub(a.start);
        v.y = 0;
        a.dist = v.length();
        a.walkYaw = a.dist > 0.2 ? Math.atan2(v.x, v.z) : walkYaw;
        a.tA = n ? Math.max(tA * 0.9 + n * 0.12, a.dist / 2.3) : tA;
        a.gy = duelGroundAt(a.start.x, a.start.z);
        a.mesh.position.copy(a.start);
        a.prev = a.start.clone();
        a.yaw = a.walkYaw;
    });

    // カメラは、全員の真ん中を見る
    let lat = 0;
    for (const a of actors) lat += latOf(a.end) / actors.length;
    S.look.copy(P.A).addScaledVector(P.sd, lat * 0.5);
    S.look.y = P.A.y + VIC.lookH;
    S.camFinal.copy(P.cam);
    S.anchor.copy(P.A);
    S.dir.copy(P.d);
    S.side = P.sd;
    S.need = P.need;
    S.pull = Math.max(0, Math.min(1.5, duelResultFreeDist(P.A, P.d, P.need + 1.9) - P.need - 0.35));
    const s = tA + VIC.shrugAt,
        p = s + VIC.shrug,
        h = p + VIC.pull + VIC.punch;
    S.T = { arrive: tA, shrug: s, pull: p, hit: h, ui: h + VIC.ui, btn: h + VIC.ui + VIC.buttons };
    S.actors = actors;
    S.t = 0;
    S.hit = S.cardsShown = S.buttonsShown = false;
    S.active = true;
    updateDuelResultShow(0);
    document.body.classList.add('duel-result-active');

    const winSide = duelSideOfTeam(winTeam);
    const sideEl = document.getElementById('duel-result-side');
    if (sideEl) {
        sideEl.textContent = isDuelFfa() ? 'FREE FOR ALL 優勝' : DUEL_SIDE_LABEL[winSide];
        sideEl.classList.toggle('cyan', winSide === 'cyan');
        sideEl.classList.toggle('orange', winSide === 'orange');
    }
    const cardsEl = document.getElementById('duel-result-cards');
    if (cardsEl) {
        cardsEl.innerHTML = '';
        for (const a of actors) {
            const card = document.createElement('div');
            card.className = 'dr-card' + (a.partner ? ' partner' : '');
            card.innerHTML =
                '<div class="dr-name"></div>' +
                '<div class="dr-stats">' +
                '<div class="dr-stat"><div class="dr-num" data-k="k">0</div><div class="dr-lbl">Eliminations</div></div>' +
                '<div class="dr-stat"><div class="dr-num" data-k="d">0</div><div class="dr-lbl">Deaths</div></div>' +
                '<div class="dr-stat assist"><div class="dr-num" data-k="a">0</div><div class="dr-lbl">Assists</div></div>' +
                '</div>';
            card.querySelector('.dr-name').textContent = duelResultNameOf(a.id);
            cardsEl.appendChild(card);
            a.card = card;
        }
        fillDuelResultStats();
    }
    const btns = document.getElementById('duel-result-buttons');
    if (btns) btns.classList.remove('show');
    const overlay = document.getElementById('duel-victory-overlay');
    if (overlay) {
        const top = overlay.querySelector('.dr-top');
        if (top) top.style.animation = 'none';
        overlay.className = 'wait';
        overlay.style.display = 'block'; // 決めポーズの後に出す
    }
    updateDuelResultCards();
}

function fillDuelResultStats() {
    for (const a of duelResultShow.actors) {
        if (!a.card) continue;
        const st = duelStatOf(a.id);
        a.card.querySelectorAll('.dr-num').forEach((el) => {
            el.textContent = String(st[el.dataset.k] || 0);
        });
    }
}

function endDuelResultShow() {
    if (emo && emo.open) emoToggle(false);
    if (!duelResultShow.active && duelResultShow.actors.length === 0) return;
    for (const a of duelResultShow.actors) disposeDuelResultActor(a.mesh);
    duelResultShow.actors = [];
    duelResultShow.active = false;
    document.body.classList.remove('duel-result-active');
    const cardsEl = document.getElementById('duel-result-cards');
    if (cardsEl) cardsEl.innerHTML = '';
    const btns = document.getElementById('duel-result-buttons');
    if (btns) btns.classList.remove('show');
}

function vicShrugK(u) {
    return u < 0.24 ? easeOutCubic(u / 0.24) : u < 0.7 ? 1 : 1 - easeInOutQuad(Math.min(1, (u - 0.7) / 0.3));
}

function vicActorStep(a, n, delta) {
    const S = duelResultShow,
        T = S.T,
        t = S.t,
        d = a.mesh.userData,
        out = a.cur,
        mvp = !a.partner;
    const u = Math.min(1, t / a.tA),
        w = u < 0.8 ? u * 1.0667 : 0.8533 + 0.1467 * (1 - Math.pow(1 - (u - 0.8) / 0.2, 1.45)),
        x = a.start.x + (a.end.x - a.start.x) * w,
        z = a.start.z + (a.end.z - a.start.z) * w;
    a.gy = duelGroundAt(x, z);
    a.mesh.position.set(x, a.gy, z);
    const moved = Math.hypot(x - a.prev.x, z - a.prev.z);
    a.prev.set(x, a.gy, z);
    const walk = (a.wk = (a.wk || 0) + ((u < 0.97 ? 1 : 0) - (a.wk || 0)) * smoothK(delta, 9));
    const turn = easeInOutQuad(Math.max(0, Math.min(1, (t - a.tA * 0.93) / 0.5)));
    a.yaw = a.walkYaw + shortestAngleDiff(a.walkYaw, a.endYaw) * turn;
    let spin = 0,
        toss = 0;
    if (mvp) {
        const K = a.cap.kind,
            D = VIC_POSE[K],
            final = a.P(K),
            su = (t - T.shrug) / VIC.shrug;
        if (t < T.pull) {
            const k = su > 0 ? vicShrugK(su) : 0;
            vicMix(a.carry, a.P('shrug'), k, out);
            if (k > 0.98) out.b[6] += Math.sin(su * 22) * 0.008;
        } else {
            // 溜め → 決め。少し行き過ぎて止まる
            const wt = VIC.pull * 0.75,
                q = t - T.pull,
                W = a.wind || null,
                h = Math.max(0, Math.min(1, (q - wt) / (T.hit - T.pull - wt)));
            if (q < wt) {
                const k = easeInOutQuad(q / wt);
                vicMix(a.carry, W || final, W ? k : k * 0.35, out);
                if (!W) out.b[1] += 0.1 * Math.sin(k * Math.PI * 0.5);
            } else {
                const b =
                    t < T.hit
                        ? h * h * (3 - 2 * h) * 1.04
                        : 1 + 0.04 * Math.exp(-(t - T.hit) * 9) * Math.cos((t - T.hit) * 26);
                vicMix(W || vicMix(a.carry, final, 0.35, a.tmp || (a.tmp = vicPose(a, VIC_POSE.low))), final, b, out);
            }
            const r = Math.min(1, q / (T.hit - T.pull));
            if (D.spin) spin = (1 - Math.pow(1 - r, 1.6)) * Math.PI * 2 * D.spin;
            if (D.toss) {
                toss = Math.sin(r * Math.PI) * 0.55;
                spin = r * Math.PI * 4;
            }
            if (r >= 1) spin = 0;
        }
    } else {
        const k = easeInOutQuad(Math.max(0, Math.min(1, (t - a.tA * 0.94) / 0.55)));
        vicMix(a.carry, a.stay, k, out);
        const m = S.actors[0].mesh.position,
            yw = Math.atan2(camera.position.x - x, camera.position.z - z),
            ym = Math.atan2(m.x - x, m.z - z),
            g = t > T.shrug && t < T.pull + 0.1 ? ym : yw; // 肩をすくめる間は MVP を見て、決めポーズではカメラを見る
        const want = a.lean || t < T.pull ? Math.max(-0.95, Math.min(0.95, shortestAngleDiff(a.yaw, g))) * k : 0;
        a.look = (a.look || 0) + (want - (a.look || 0)) * smoothK(delta, 7);
    }
    vicApply(a, out, moved, delta, walk, spin, toss);
}

function updateDuelResultShow(delta) {
    const S = duelResultShow,
        T = S.T,
        was = S.t;
    S.t += delta;
    const t = S.t;
    S.actors.forEach((a, n) => vicActorStep(a, n, delta));

    // カメラ: 歩いてくるのを待つ → 肩をすくめる MVP へ寄る → 引く → 一気に寄って止まる
    const mv = S.actors[0].mesh.position,
        cam = camera.position,
        lk = _vicS,
        E = easeInOutQuad,
        c01 = (x) => Math.max(0, Math.min(1, x));
    const near = -S.need * 0.3,
        far = S.pull;
    let k, lookM;
    if (t < T.pull) {
        const q = E(c01((t - T.arrive * 0.75) / (T.pull - T.arrive * 0.75 - 0.25)));
        k = 0.35 * Math.min(1, far) + (near - 0.35 * Math.min(1, far)) * q;
        lookM = 0.55 + 0.35 * q;
    } else if (t < T.pull + VIC.pull) {
        const q = 1 - Math.pow(1 - (t - T.pull) / VIC.pull, 2.4);
        k = near + (far - near) * q;
        lookM = 0.9 * (1 - q);
    } else {
        const q = c01((t - T.pull - VIC.pull) / VIC.punch),
            a = t - T.hit;
        k = a < 0 ? far * (1 - q * q) - 0.22 * q * q : -0.22 * Math.exp(-a * 5);
        lookM = 0;
    }
    const dr = t < T.pull ? (1 - c01(t / T.pull)) * 0.35 : Math.sin(Math.max(0, t - T.ui) * 0.35) * 0.12;
    cam.copy(S.camFinal).addScaledVector(S.dir, k).addScaledVector(S.side, dr);
    cam.y += t < T.pull ? 0.16 * lookM : 0;
    lk.copy(S.look);
    lk.x += (mv.x - lk.x) * lookM;
    lk.z += (mv.z - lk.z) * lookM;
    lk.y += 0.1 * lookM;
    if (t > T.hit) {
        const e = Math.exp(-(t - T.hit) * 8) * 0.035;
        cam.y += Math.sin(t * 71) * e;
        cam.addScaledVector(S.side, Math.sin(t * 57) * e);
    }
    camera.lookAt(lk);

    const ov = document.getElementById('duel-victory-overlay');
    if (!S.hit && t >= T.hit) {
        S.hit = true;
        if (ov) ov.classList.add('hit');
        const K = S.actors[0].cap.kind,
            o = { pos: mv.clone(), ref: 8 };
        snxPlay(K === 'blade' || K === 'pole' ? 'eqBlade' : K === 'fist' ? 'whFist' : 'eqGun', o);
        snxPlay('boom', { pos: mv.clone(), ref: 8, vol: 0.22 });
    }
    if (was < T.pull && t >= T.pull) snxPlay('whBig', { pos: mv.clone(), ref: 8, vol: 0.6 });
    if (!S.cardsShown && t >= T.ui) {
        S.cardsShown = true;
        if (ov) {
            ov.classList.remove('wait');
            const top = ov.querySelector('.dr-top');
            if (top) {
                void top.offsetWidth;
                top.style.animation = '';
            }
        }
        fillDuelResultStats();
        S.actors.forEach((a, i) => {
            if (a.card) setTimeout(() => a.card && a.card.classList.add('show'), 180 + i * 120);
        });
    }
    if (!S.buttonsShown && t >= T.btn) {
        S.buttonsShown = true;
        document.getElementById('duel-btn-emote').style.display = emoVicMe() ? '' : 'none'; // エモートは、画面に出ている人(勝った側)だけ
        const btns = document.getElementById('duel-result-buttons');
        if (btns) btns.classList.add('show');
    }
    updateDuelResultCards();
}

// 押すと、決めポーズの所まで飛ばす
window.addEventListener('pointerdown', () => {
    const S = duelResultShow;
    if (S.active && S.T && S.t > 1.2 && S.t < S.T.pull) S.t = S.T.pull;
});

function updateDuelResultCards() {
    // 名前と戦績の札を、それぞれの足元へ。重なる時は横に並べ直す
    const W = window.innerWidth,
        items = [],
        n = duelResultShow.actors.length,
        small = W < 700 || window.innerHeight < 500,
        full = (small ? 180 : 300) + (n - 1) * (small ? 150 : 244) + (n + 1) * 8,
        k = Math.min(1, W / full);
    camera.updateMatrixWorld();
    for (const a of duelResultShow.actors) {
        if (!a.card) continue;
        _drV.copy(a.mesh.position).project(camera);
        const w = (a.partner ? (small ? 150 : 244) : small ? 180 : 300) * k;
        a.card.style.width = w + 'px';
        a.card.style.marginLeft = -w / 2 + 'px';
        a.card.classList.toggle('tight', k < 0.95);
        items.push({ a, x: (_drV.x * 0.5 + 0.5) * W, w });
    }
    items.sort((p, q) => p.x - q.x);
    for (let r = 0; r < 12; r++)
        for (let i = 0; i + 1 < items.length; i++) {
            const p = items[i],
                q = items[i + 1],
                over = (p.w + q.w) / 2 + 8 * k - (q.x - p.x);
            if (over > 0) {
                p.x -= over / 2;
                q.x += over / 2;
            }
        }
    let lo = 4;
    for (const it of items) {
        it.x = Math.max(lo + it.w / 2, it.x);
        lo = it.x + it.w / 2 + 6 * k;
    }
    let hi = W - 4;
    for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.x = Math.min(hi - it.w / 2, it.x);
        hi = it.x - it.w / 2 - 6 * k;
    }
    for (const it of items) it.a.card.style.left = it.x + 'px';
}

document.getElementById('duel-btn-lobby').addEventListener('click', () => {
    exitDuelToLobby();
});
document.getElementById('duel-btn-rematch').addEventListener('click', () => {
    requestDuelRematch();
});

function requestDuelRematch() {
    const btnRematch = document.getElementById('duel-btn-rematch');
    if (btnRematch) {
        btnRematch.textContent = isDuelTeamMode(duel.mode) ? '全員を待っています…' : '相手を待っています…';
        btnRematch.disabled = true;
    }
    if (duelRematchRef) duelRematchRef.child(localPlayerId).set('yes');
}

function startNextDuelMatch() {
    if (duelRematchRef) duelRematchRef.set(null);
    const overlay = document.getElementById('duel-victory-overlay');
    if (overlay) overlay.style.display = 'none';
    endDuelResultShow();
    const btnRematch = document.getElementById('duel-btn-rematch');
    if (btnRematch) {
        btnRematch.textContent = 'リマッチ';
        btnRematch.disabled = false;
    }
    duel.phase = 'none';
    duel.downed = {};

    startDuelMapVote(0);
}

function buildDuelRoundData(o) {
    return {
        hostId: duel.hostId || localPlayerId,
        mode: duel.mode,
        map: duel.map || 'classic',
        sideA: duel.sideA || 'cyan',
        matchId: duel.matchId || null,
        teams: duel.teams,
        spawns: buildDuelSpawnMap(),
        phase: o.phase,

        startAt: o.startAt === undefined ? null : o.startAt,
        scoreA: o.scoreA,
        scoreB: o.scoreB,
        scoreC: o.scoreC || 0,
        ffa: o.ffa || null,
        winnerTeam: o.winnerTeam || null,

        voteStartAt: o.voteStartAt === undefined ? null : o.voteStartAt,
        voteEndsAt: o.voteEndsAt === undefined ? null : o.voteEndsAt,
        voteResult: o.voteResult || null,
        ts: Date.now(),
    };
}
