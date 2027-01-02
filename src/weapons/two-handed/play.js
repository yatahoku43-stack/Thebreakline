const _gk = {
    body: new THREE.Matrix4(),
    iB: new THREE.Matrix4(),
    G: new THREE.Matrix4(),
    G0: new THREE.Matrix4(),
    iG: new THREE.Matrix4(),
    iP: new THREE.Matrix4(),
    M: new THREE.Matrix4(),
    N: new THREE.Matrix4(),
    one: new THREE.Vector3(1, 1, 1),
    p: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    v: new THREE.Vector3(),
    v2: new THREE.Vector3(),
    s: new THREE.Vector3(),
    e: new THREE.Euler(),
    rq: new THREE.Quaternion(),
    dq: new THREE.Quaternion(),
    dp: new THREE.Vector3(),
    off: new Float64Array(6),
    h: [0, 1, 2, 3].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() })),
    sv: { on: false },
};

function gmoState(mesh) {
    const d = mesh.userData;
    return (
        d.gmo ||
        (d.gmo = {
            key: null,
            clip: null,
            t: 0,
            evi: 0,
            w: 0,
            mix: 1,
            from: new Float64Array(6),
            cur: new Float64Array(6),
            hand: null,
            fromHand: null,
            sp: new Float64Array(12),
            base: null,
            eq: '',
            saved: null,
        })
    );
}

function gmoClip(st) {
    return st.clip ? GMO[st.key].clips[st.clip] : null;
}

function gmoPartsRest(st, u) {
    try {
        gmoPartsRest0(st, u);
    } catch (e) {
        st.base = null;
        console.warn('gmo', e);
    }
} // 「撃つ」処理の途中でも呼ばれる。ここで止まると弾が減らなくなるので、必ず戻る

function gmoPartsRest0(st, u) {
    // 部品を元の場所へ
    if (!st.base) return;
    const W = GMO[st.key];
    for (const n in st.base) {
        const b = st.base[n];
        if (n === '$mag') {
            const o = W.mag(u);
            o.position.copy(b.p);
            o.quaternion.copy(b.q);
            o.scale.copy(b.s);
            o.visible = true;
        } else {
            const P = W.parts[n];
            if (P.fn) P.fn(u, 0, b);
            else {
                const o = P.get(u);
                o.position.copy(b.p);
                o.quaternion.copy(b.q);
            }
        }
    }
    st.base = null;
}

function gmoPlay(mesh, key, clip) {
    const st = gmoState(mesh),
        gun = mesh.userData.heldGun,
        W = GMO[key];
    if (!gun || !W || !W.clips[clip]) return false;
    if (st.key && st.key !== key) {
        st.w = 0;
        st.cur.fill(0);
        st.hand = null;
    }
    gmoPartsRest(st, st.u || gun.userData);
    st.key = key;
    st.u = gun.userData;
    st.clip = clip;
    st.t = 0;
    st.evi = 0;
    st.mix = 0;
    st.from.set(st.cur);
    st.fromHand = st.hand ? { p: st.hand.p.clone(), q: st.hand.q.clone() } : null;
    st.base = {};
    const u = st.u,
        C = W.clips[clip];
    if (C.carry) {
        const o = W.mag(u);
        st.base.$mag = { p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() };
    }
    for (const n in C.p || {}) {
        const P = W.parts[n];
        if (P.fn) st.base[n] = P.base ? P.base(u) : 0;
        else {
            const o = P.get(u);
            st.base[n] = { p: o.position.clone(), q: o.quaternion.clone() };
        }
    }
    return true;
}

function gmoLooking(st) {
    return !!st && (st.clip === 'inspect' || st.clip === 'inspectE');
} // 眺めている途中か

function gmoLookClip(k, u) {
    const g = u.gun;
    return GMO[k].clips.inspectE && g && g.magAmmo <= 0 && !g.chambered && !(k === 'glock' && g.chamber === 'LIVE')
        ? 'inspectE'
        : 'inspect';
} // 弾が無い時は、弾なし用の眺め

function gmoStop(mesh) {
    // 途中でやめる。銃と手は今の場所から、すばやく構えへ戻る
    const st = mesh.userData.gmo;
    if (!st || !st.clip) return;
    gmoPartsRest(st, st.u);
    st.clip = null;
    st.mix = 0;
    st.ab = st.abN || null;
    st.abN = null;
    st.from.set(st.cur);
    st.fromHand = st.hand ? { p: st.hand.p.clone(), q: st.hand.q.clone() } : null;
}

function gmoClear(mesh) {
    const st = mesh.userData.gmo;
    if (!st) return;
    if (st.u) gmoPartsRest(st, st.u);
    st.clip = null;
    st.mix = 1;
    st.w = 0;
    st.cur.fill(0);
    st.sp.fill(0);
    st.hand = null;
    st.ab = st.abN = null;
}

function gmoToss(st, mesh) {
    // 空の弾倉を捨てる
    const o = GMO[st.key].mag(st.u),
        c = o.clone();
    o.updateWorldMatrix(true, false);
    o.matrixWorld.decompose(c.position, c.quaternion, c.scale);
    c.visible = true;
    scene.add(c);
    const v = new THREE.Vector3(...(GMO[st.key].toss || [-1.3, 0.25, 0.5])).applyQuaternion(mesh.quaternion);
    activeCasings.push({
        mesh: c,
        vel: v,
        rotVel: new THREE.Vector3(3 + Math.random() * 3, 2, -5 - Math.random() * 3),
        bounces: 0,
    });
    setTimeout(() => revSound('drop', mesh, 0.8), 470);
}

function gmoAdvance(mesh, delta, local) {
    const st = mesh.userData.gmo,
        C = gmoClip(st);
    if (!C) return;
    st.t += delta;
    while (st.evi < C.ev.length && C.ev[st.evi][0] <= st.t) {
        const E = C.ev[st.evi++];
        if (E[2]) chtKick(st, E[2]);
        if (E[1] === '@toss') gmoToss(st, mesh);
        else if (E[1] === '@stow')
            revSound('cloth', mesh); // stow: 抜いた弾倉を腰へしまう(ここから先は新しい弾倉)
        else if (E[1] === '@seat') {
            revSound('magIn', mesh);
            const g = st.u.gun;
            g.isMagIn = true;
            if (local) {
                const n = duelReserveGrantable(g, g.maxAmmo - g.magAmmo);
                g.magAmmo += n;
                duelReserveConsume(g, n);
                updateAmmoUI();
            } else g.magAmmo = g.maxAmmo;
        } else if (E[1]) revSound(E[1], mesh);
        if (GMO[st.key].on) GMO[st.key].on(st.u, E[1], st.clip);
    }
    const W = GMO[st.key],
        u = st.u;
    for (const n in C.p || {}) {
        const P = W.parts[n],
            v = revTrack(C.p[n], st.t),
            b = st.base[n];
        if (P.fn) P.fn(u, v, b);
        else {
            const o = P.get(u);
            if (P.pos) o.position.set(b.p.x + P.pos[0] * v, b.p.y + P.pos[1] * v, b.p.z + P.pos[2] * v);
            if (P.rot) {
                o.quaternion
                    .copy(b.q)
                    .multiply(_gk.rq.setFromEuler(_gk.e.set(P.rot[0] * v, P.rot[1] * v, P.rot[2] * v, 'XYZ')));
            }
        }
    }
    if (st.t >= C.dur) {
        gmoPartsRest(st, u);
        st.clip = null;
        st.mix = 1;
        st.from.fill(0);
    }
}

// 自分
function gmoLocalOn(clip) {
    const st = player.userData.gmo;
    return !!(st && st.clip && (!clip || st.clip === clip));
}

function gmoInspectStart(k) {
    if (isWeaponReloading() || isWeaponBusy() || rpgReloadAnim.active || crossbowReload.active) return;
    const g = player.userData.heldGun.userData.gun;
    if (g && g.firing) return;
    if (gmoPlay(player, k, gmoLookClip(k, player.userData.heldGun.userData)))
        broadcastFireEvent(
            k,
            Object.assign({ ins: 1 }, magzNow(), k === 'glock' && g.chamber === 'LIVE' ? { live: 1 } : {})
        );
}

// 自分の眺めを先に登録している武器(武器テスト版の作り直したスナイパーなど)は上書きしない。上書きすると、部品の無いモデルを動かそうとして毎フレームエラーになる
// 鎌とキャンディケインの眺め(両手で柄を持つ構えはそのまま。眺めている間だけ、体から見た場所と向きで動かす)
// pose: [時刻, [握る手の場所(目から), 柄の先の向き, 刃の向き] か null(いつもの構え), 動き方] / turn: 体から見た軸のまわりの回転(手ごと) / spin: 手の中で柄を回す
const GMO_ABS = {
    X: new THREE.Vector3(),
    Y: new THREE.Vector3(),
    Z: new THREE.Vector3(),
    M: new THREE.Matrix4(),
    a: { p: new THREE.Vector3(), q: new THREE.Quaternion() },
    b: { p: new THREE.Vector3(), q: new THREE.Quaternion() },
    n: { p: new THREE.Vector3(), q: new THREE.Quaternion() },
    q: new THREE.Quaternion(),
    d: new THREE.Vector3(),
};

function gmoAbsAt(P, W, fp, o) {
    const A = GMO_ABS;
    if (!P) {
        o.p.copy(A.n.p);
        o.q.copy(A.n.q);
        return o;
    }
    const X = A.X.set(-P[1][0], -P[1][1], -P[1][2]).normalize(),
        Z = A.Z.set(...P[2]);
    Z.addScaledVector(X, -Z.dot(X)).normalize();
    o.q.setFromRotationMatrix(A.M.makeBasis(X, A.Y.crossVectors(Z, X), Z));
    o.p.set(...P[0]);
    if (fp) {
        o.p.y += EYE_HEIGHT - FP_CAMERA_DROP - cameraSlideDrop - cameraCrouchDrop;
        o.p.z -= FP_CAMERA_BACK;
    } else {
        o.p.add(_gk.sh);
        o.p.x += W.tp[0];
        o.p.y += W.tp[1];
        o.p.z += W.tp[2];
    }
    return o;
}

function gmoAbs(st, C, W, fp, V, mx, rg) {
    // k.p / k.q(いつもの銃の場所)を、台本の場所へ置き換える
    const A = GMO_ABS,
        k = _gk;
    A.n.p.copy(k.p);
    A.n.q.copy(k.q);
    st.aw = 0;
    if (C && C.pose) {
        const K = C.pose;
        let i = 1;
        while (i < K.length - 1 && st.t >= K[i][0]) i++;
        const a = K[i - 1],
            b = K[i],
            u = chtEase(Math.max(0, Math.min(1, (st.t - a[0]) / (b[0] - a[0]))), b[2]);
        gmoAbsAt(a[1], W, fp, A.a);
        gmoAbsAt(b[1], W, fp, A.b);
        k.p.lerpVectors(A.a.p, A.b.p, u);
        k.q.copy(A.a.q).slerp(A.b.q, u);
        st.aw = (a[1] ? 1 : 0) * (1 - u) + (b[1] ? 1 : 0) * u;
        k.p.x += V[0] * st.aw;
        k.p.y += V[1] * st.aw;
        k.p.z += V[2] * st.aw;
        k.q.premultiply(A.q.setFromEuler(k.e.set(-V[3] * st.aw, V[4] * st.aw, V[5] * st.aw, 'YXZ')));
        if (C.turn)
            k.q.premultiply(
                A.q.setFromAxisAngle(A.d.set(...C.turnAx).normalize(), revTrack(C.turn, st.t) * Math.PI * 2)
            );
    }
    if (rg > 0.001 && W.run) {
        // 走り
        gmoAbsAt(W.run, W, fp, A.b);
        A.b.p.x += V[0];
        A.b.p.y += V[1];
        A.b.p.z += V[2];
        A.b.q.premultiply(A.q.setFromEuler(k.e.set(-V[3], V[4], V[5], 'YXZ')));
        k.p.lerp(A.b.p, rg);
        k.q.slerp(A.b.q, rg);
        st.aw = rg;
    }
    if (st.mix < 1 && st.ab) {
        k.p.lerp(st.ab.p, 1 - mx);
        k.q.slerp(st.ab.q, 1 - mx);
        st.aw = Math.max(st.aw, st.ab.w * (1 - mx));
    } // 途中で止めた時は、今の場所からすばやく戻る
    if (C) {
        if (!st.abN) st.abN = { p: new THREE.Vector3(), q: new THREE.Quaternion(), w: 0 };
        st.abN.p.copy(k.p);
        st.abN.q.copy(k.q);
        st.abN.w = st.aw;
    } else if (st.mix >= 1) st.ab = null;
}

function gmoAbsGrip(st, gh, G) {
    // 柄を握る手: 手首の向きを、肩から来る腕に合わせる
    if (!st.aw) return;
    const A = GMO_ABS,
        k = _gk,
        Z = A.Z.set(1, 0, 0).applyQuaternion(k.q);
    if (Z.dot(A.X.set(0, 0, 1).applyQuaternion(G.q)) < 0) Z.negate();
    const d = A.d.copy(G.p).sub(k.sh);
    d.x -= gh === HAND_IDX_RIGHT ? -0.33 : 0.33;
    d.y += 0.1;
    d.addScaledVector(Z, -d.dot(Z));
    if (d.lengthSq() < 0.004) return;
    const Y = A.Y.copy(d).normalize().negate();
    G.q.slerp(A.q.setFromRotationMatrix(A.M.makeBasis(A.X.crossVectors(Y, Z), Y, Z)), st.aw);
}
GMO.sickle = {
    abs: 1,
    run: [
        [0.2, -0.4, 0.46],
        [-0.7, 0.62, 0.3],
        [-0.05, 0.25, 0.97],
    ],
    piv: [0, 0, 0],
    tp: [0, 0.02, -0.1],
    spinPiv: [0, 0, 0],
    parts: {},
    hands: {
        rest: { rig: 1, fp: [-0.3, -0.62, 0.24], tp: [-0.3, -0.56, 0.06], d: [0, -0.85, 0.5], z: [1, 0, 0] },
        near: { rig: 1, fp: [-0.24, -0.33, 0.42], tp: [-0.24, -0.24, 0.3], d: [0.3, 0.55, 0.78], z: [0.3, -0.8, 0.45] },
        // 刃の面(柄の先から伸びる板)に指をそえる
        edge0: { p: [-0.85, -0.056, 0.18], d: [-0.94, 0.1, -0.3], z: [0, 0, 1] },
        edge1: { p: [-0.775, -0.056, 0.58], d: [-0.94, 0.1, -0.3], z: [0, 0, 1] },
        flick0: { p: [-0.64, -0.05, 0.7], d: [-0.94, 0.1, -0.3], z: [0, 0, 1] },
        flick1: { p: [-0.7, -0.05, 0.69], d: [-0.94, 0.1, -0.3], z: [0, 0, 1] },
    },
    clips: {
        // 柄を立てて刃を見上げる → 風車のように1回転 → 刃を引き寄せて、面を指でなでて先をはじく → 手の中で柄を2回転 → 両手で握り直す
        inspect: {
            dur: 5.6,
            gun: [
                [0, GMO_Z],
                [5.6, GMO_Z],
            ],
            pose: [
                [0, null],
                [
                    0.5,
                    [
                        [0.2, -0.44, 0.6],
                        [0.06, 0.86, 0.62],
                        [-1, 0.1, 0.1],
                    ],
                ],
                [
                    0.8,
                    [
                        [0.16, -0.3, 0.68],
                        [0.1, 0.86, 0.62],
                        [-1, 0.1, 0.1],
                    ],
                ],
                [
                    1.18,
                    [
                        [0.06, -0.08, 0.8],
                        [0.1, 0.86, 0.62],
                        [-1, 0.1, 0.1],
                    ],
                    'S',
                ],
                [
                    1.55,
                    [
                        [0.16, -0.33, 0.68],
                        [0.1, 0.86, 0.62],
                        [-1, 0.1, 0.1],
                    ],
                    'S',
                ],
                [
                    2.1,
                    [
                        [0.26, -0.48, 0.26],
                        [0.1, 0.62, 0.78],
                        [-1, 0.15, 0],
                    ],
                ],
                [
                    3.35,
                    [
                        [0.26, -0.47, 0.25],
                        [0.1, 0.66, 0.74],
                        [-1, 0.22, 0],
                    ],
                ],
                [
                    3.8,
                    [
                        [0.18, -0.34, 0.56],
                        [-0.35, 0.8, 0.45],
                        [-0.8, -0.2, 0.5],
                    ],
                ],
                [
                    4.75,
                    [
                        [0.18, -0.33, 0.56],
                        [-0.35, 0.8, 0.45],
                        [-0.8, -0.2, 0.5],
                    ],
                ],
                [5.6, null],
            ],
            turnAx: [0, 0, 1],
            turn: [
                [0.8, 0],
                [1.55, 1, 'S'],
            ],
            spin: [
                [3.8, 0],
                [4.65, 2, 'S'],
            ],
            off: [
                [0, 'hold'],
                [0.1, 'hold'],
                [0.45, 'rest'],
                [1.8, 'rest'],
                [2.2, 'edge0'],
                [2.8, 'edge1'],
                [2.95, 'flick0'],
                [3.03, 'flick1', 'I'],
                [3.12, 'flick0', 'O'],
                [3.45, 'rest'],
                [4.75, 'rest'],
                [5.1, 'near'],
                [5.45, 'hold'],
            ],
            ev: [
                [0.05, 'cloth'],
                [0.82, 'whirl'],
                [1.1, 'whirl'],
                [1.54, 'grip', [0, -0.3, 0, -0.5, 0, 0]],
                [1.75, 'cloth'],
                [2.22, 'rub'],
                [3.03, 'ring', [0, 0, 0.1, 0.2, 0.3, 0]],
                [3.4, 'cloth'],
                [3.84, 'whirl'],
                [4.2, 'whirl'],
                [4.66, 'grip', [0, -0.25, 0, -0.6, 0, 0]],
                [5.45, 'grip', [0, -0.2, 0.1, -0.4, 0, 0]],
            ],
        },
    },
};
GMO.candycane = Object.assign({}, GMO.sickle, {
    hands: Object.assign({}, GMO.sickle.hands, {
        // 持ち方も形の向きも鎌と同じ。なでる所だけ、丸く曲がった形に合わせる
        edge0: { p: [-1.02, -0.062, 0.11], d: [-0.94, 0.1, -0.3], z: [0, 0, 1] },
        edge1: { p: [-1.02, -0.062, 0.37], d: [-0.94, 0.1, -0.3], z: [0, 0, 1] },
        flick0: { p: [-0.58, -0.055, 0.5], d: [-0.94, 0.1, -0.3], z: [0, 0, 1] },
        flick1: { p: [-0.635, -0.055, 0.49], d: [-0.94, 0.1, -0.3], z: [0, 0, 1] },
    }),
});
for (const k of ['sickle', 'candycane'])
    INSP_OF[k] = {
        on: () => gmoLooking(player.userData.gmo) && player.userData.gmo.key === k,
        stop: () => gmoStop(player),
        start: () => {
            if (!sickleAttack.swinging && !sickleAttack.dashing) gmoInspectStart(k);
        },
    };
for (const k in GMO)
    if (!INSP_OF[k])
        INSP_OF[k] = {
            on: () => gmoLooking(player.userData.gmo) && player.userData.gmo.key === k,
            stop: () => gmoStop(player),
            start: () => gmoInspectStart(k),
        };
// ミスティックのスキンは、眺めるボタンでまず浮かぶ。撃つ・のぞく・持ち替えるとすぐ手に戻る
for (const k of LOADOUT_CATEGORIES[0].weapons) {
    const o = INSP_OF[k];
    if (!o || !o.start) continue;
    const start = o.start,
        on = o.on,
        stop = o.stop;
    o.wsk = start;
    o.on = () => wskLev(player) || on();
    o.stop = () => {
        if (wskLev(player)) wskLevStop(player);
        else stop();
    };
    o.start = () => {
        if (!on() && wskMystic(player.userData.heldGun) && wskLevStart(player)) broadcastEvent('wsl', k);
        else start();
    };
}

function gmoHit(kind) {
    const st = player.userData.gmo;
    if (
        st &&
        st.clip &&
        st.clip !== 'part' &&
        st.clip !== 'empty' &&
        !(gmoClip(st).keep && st.t < gmoClip(st).lock - 0.05)
    )
        gmoStop(player);
} // 撃つ・リロードなどの合図を送る所で呼ぶ

function gmoFx(k) {
    return gmoRl(k) || !!(GMO[k] && GMO[k].fx);
} // 取り出しと反動も台本で動く銃

function gmoDone(st, mesh) {
    const C = gmoClip(st);
    return !!C && !!C.keep && st.t < C.lock - 0.05 && !GMO[st.key].live(mesh);
} // 元の動きが途中で止まったか

function gmoRl(k) {
    return !!(GMO[k] && GMO[k].clips.part);
} // リロードも台本で動く銃(AR・バースト・DMR など)

function gmoStartReload(k) {
    reloadAnim.gmo = true;
    reloadAnim.phase = 'tilt_in';
    reloadAnim.progress = 0;
    gmoPlay(player, k, reloadAnim.arRack ? 'empty' : 'part');
}

function updateGmo(delta) {
    const st = gmoState(player),
        k = heldWeaponKey(player);
    if (st.key && k !== st.key) {
        gmoClear(player);
        st.key = null;
    }
    const es = equipAnim.state === 'draw' && gmoFx(k) ? 'draw' + k : '';
    if (es !== st.eq) {
        st.eq = es;
        if (es) gmoPlay(player, k, 'draw');
    }
    heldDmrModel.userData.scopeLens.visible = state.thirdPerson || adsBlend < 0.35; // のぞく時は、レンズを消して筒の向こうを見せる
    if ((k === 'ar' || k === 'dmr') && state.adsActive !== st.ads) {
        // のぞき込み: 頬へ引き寄せて止める / 下ろす
        st.ads = state.adsActive;
        if (equipAnim.state === 'idle' && !st.clip) {
            if (!st.key) {
                st.key = k;
                st.u = player.userData.heldGun.userData;
            }
            chtKick(st, st.ads ? [-0.05, 0.16, -0.5, -0.8, 0.3, -1.5] : [0.03, -0.14, 0.24, -0.5, -0.2, 0.9]);
            revSound(st.ads ? 'grip' : 'cloth', player, 0.6);
        }
    }
    if (reloadAnim.gmo && (!reloadAnim.active || !(st.clip === 'part' || st.clip === 'empty'))) {
        if (reloadAnim.active) reloadAnim.active = reloadAnim.isRifle = reloadAnim.isAR = false;
        reloadAnim.gmo = false;
        reloadAnim.phase = 'idle';
        if (st.clip === 'part' || st.clip === 'empty') gmoStop(player);
        updateAmmoUI();
    }
    if (st.clip && (pvp.isDown || gmoDone(st, player))) gmoStop(player);
    gmoForeKey(st, player);
    if (gmoLooking(st) && (inspBusy() || isWeaponReloading() || rpgReloadAnim.active || crossbowReload.active))
        gmoStop(player);
    if (st.clip === 'draw' && state.adsActive) gmoStop(player);
    if (st.clip) {
        const C = gmoClip(st);
        try {
            gmoAdvance(player, delta, true);
        } catch (e) {
            console.warn('gmo', e);
            st.clip = null;
            st.base = null;
        }
        if (reloadAnim.gmo && st.t >= C.lock) {
            reloadAnim.gmo = reloadAnim.active = reloadAnim.isRifle = reloadAnim.isAR = false;
            reloadAnim.phase = 'idle';
            updateAmmoUI();
        }
    }
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (e && e.mesh) gmoRemote(e, delta);
    }
    updateMagz();
}

// 腕の届きにくい前の部品(fore)を持つ銃は、台本が動いていない時も、空いた手をIKで付けておく
function gmoForeKey(st, mesh, k) {
    if (!st.key) {
        k = k || heldWeaponKey(mesh);
        if (GMO[k] && mesh.userData.heldGun) {
            st.key = k;
            st.u = mesh.userData.heldGun.userData;
        }
    }
}

// ほかの人
function gmoRemote(entry, delta) {
    const m = entry.mesh,
        st = m.userData.gmo,
        ra = entry.reloadAnim;
    if (gmoFx(entry.weaponKey) && entry.weaponModel && entry.equipAnim) {
        const s = gmoState(m),
            es = entry.equipAnim.state === 'draw' ? 'draw' + entry.weaponKey : '';
        if (es !== s.eq) {
            s.eq = es;
            if (es && m.userData.heldGun === entry.weaponModel) gmoPlay(m, entry.weaponKey, 'draw');
        }
        if (m.userData.heldGun === entry.weaponModel) gmoForeKey(s, m, entry.weaponKey);
    }
    if (
        !gmoFx(entry.weaponKey) &&
        GMO[entry.weaponKey] &&
        entry.weaponModel &&
        m.userData.heldGun === entry.weaponModel
    )
        gmoForeKey(gmoState(m), m, entry.weaponKey);
    if (!st) return;
    if (st.key && (entry.weaponKey !== st.key || !entry.weaponModel || entry.weaponModel.userData !== st.u)) {
        gmoClear(m);
        st.key = null;
        if (ra.gmo) {
            ra.gmo = false;
            ra.active = false;
        }
        return;
    }
    if (gmoDone(st, m)) gmoStop(m);
    if (!st.clip) return;
    const C = gmoClip(st);
    try {
        gmoAdvance(m, delta, false);
    } catch (e) {
        console.warn('gmo', e);
        st.clip = null;
        st.base = null;
    }
    if (ra.gmo && st.t >= C.lock) {
        ra.gmo = false;
        ra.active = false;
        ra.phase = 'idle';
    }
}

function gmoRemoteEvent(entry, data) {
    // 戻り値: ここで受け取ったか
    magzHear(entry, data);
    const k = data.weaponKind,
        m = entry.mesh;
    if (!GMO[k] || !m.userData.heldGun || m.userData.heldGun !== entry.weaponModel) return false;
    if (data.type === 'fire' && data.ins && !GMO[k].clips.inspect) return false; // ショットガンの眺めは段の仕組みが始める
    if (data.type === 'fire' && data.ins) {
        gmoPlay(m, k, data.m === 0 && !data.live && GMO[k].clips.inspectE ? 'inspectE' : 'inspect');
        return true;
    }
    if (gmoRl(k) && data.type === 'reload') {
        const ra = entry.reloadAnim;
        ra.active = ra.gmo = true;
        ra.phase = 'tilt_in';
        ra.progress = 0;
        entry.reloadGunTilt = 0;
        gmoPlay(m, k, data.chamberWasLive ? 'part' : 'empty');
        return true;
    }
    if (data.type === 'fire' || data.type === 'reload' || data.type === 'bolt') {
        const st = m.userData.gmo;
        if (st && st.clip) {
            gmoStop(m);
            if (entry.reloadAnim.gmo) {
                entry.reloadAnim.gmo = entry.reloadAnim.active = false;
            }
        }
        if (gmoFx(k) && (data.type === 'fire' || gmoRl(k))) gmoGunKick(m, k);
    }
    return false;
}

function gmoGunKick(mesh, key) {
    const s = Math.random() < 0.5 ? -1 : 1,
        V = GMO[key].kick || [0.05, 0.16, -0.95, 1.5, 0.25, 0.7];
    chtKick(gmoState(mesh), [V[0] * s, V[1], V[2], V[3], V[4] * s, V[5] * s]);
    const st = mesh.userData.gmo;
    if (!st.key) {
        st.key = key;
        st.u = mesh.userData.heldGun.userData;
    }
}

// 姿勢
function unposeGmo(mesh) {
    // IKで動かした腕を、毎フレームの頭で元へ戻す(元の姿勢は前の値から少しずつ動かしているので)
    const st = mesh.userData.gmo,
        S = st && st.saved;
    if (!S || !S.on) return;
    S.on = false;
    const d = mesh.userData;
    for (let i = 0; i < 2; i++) {
        const J = [d.armPivots[i], d.armElbows[i], d.armWrists[i]];
        for (let j = 0; j < 3; j++) {
            const s = S.j[i * 3 + j];
            J[j].position.copy(s.p);
            J[j].rotation.set(s.e[0], s.e[1], s.e[2]);
        }
        const U = d.upperArmMeshes[i],
            L = d.lowerArmMeshes[i],
            a = S.a[i];
        U.scale.y = a[0];
        U.position.y = a[1];
        L.scale.y = a[2];
        L.position.y = a[3];
    }
    if (d.heldGun === S.gun) {
        S.gun.position.copy(S.gp);
        S.gun.quaternion.copy(S.gq);
    }
}

function gmoHandQ(D, sx) {
    const c = _chtK,
        Y = c.y.set(-D.d[0] * sx, -D.d[1], -D.d[2]).normalize(),
        Z = c.z.set(D.z[0] * sx, D.z[1], D.z[2]);
    Z.addScaledVector(Y, -Z.dot(Y)).normalize();
    return c.T.makeBasis(c.x.crossVectors(Y, Z), Y, Z);
} // 手の向き(指先と幅)から、回転の行列

function gmoSpot(st, name, off, fp, mesh, hold, out) {
    // 手の場所 → 銃の座標 or 体の座標。戻り値は体の座標
    const k = _gk,
        c = _chtK;
    if (name === 'hold') {
        out.p.copy(hold.p).applyMatrix4(k.G);
        out.q.copy(k.q).multiply(hold.q);
        return out;
    }
    const D = GMO[st.key].hands[name],
        sx = off === HAND_IDX_RIGHT ? 1 : -1;
    if (D.hold) {
        out.p.set(hold.p.x + D.o[0] * sx, hold.p.y + D.o[1], hold.p.z + D.o[2]).applyMatrix4(k.G);
        out.q.copy(k.q).multiply(hold.q);
        return out;
    }
    out.q.setFromRotationMatrix(gmoHandQ(D, sx));
    if (D.rig) {
        const r = fp ? D.fp : D.tp;
        out.p.set(r[0] * sx, r[1], r[2]);
        if (fp) {
            out.p.y += EYE_HEIGHT - FP_CAMERA_DROP - cameraSlideDrop - cameraCrouchDrop;
            out.p.z -= FP_CAMERA_BACK;
        } else out.p.add(k.sh);
        return out;
    }
    out.p.set(D.p[0] * sx, D.p[1], D.p[2]).applyMatrix4(k.G);
    out.q.premultiply(k.q);
    return out;
}
_gk.sh = new THREE.Vector3();
function poseGmo(mesh, delta) {
    const d = mesh.userData,
        st = d.gmo;
    if (!st || !st.key) return;
    const gun = d.heldGun,
        local = mesh === player;
    if (!gun || !d.gunAttachPoints || (local && duelResultShow.active)) return;
    const gh = weaponHandIndex(gun),
        oh = 1 - gh,
        at = d.gunAttachPoints[gh];
    if (gun.parent !== at || gun.userData !== st.u) return;
    const C = gmoClip(st),
        dt = Math.min(0.05, delta || 0),
        k = _gk,
        fp = local && !state.thirdPerson,
        W = GMO[st.key];
    // 走り: 前からの持ち方がある武器は、その進み具合(runPoseEase)に合わせる。鎌はここで進める
    const ent = local ? null : findRemoteEntryByMesh(mesh) || {},
        ls = local ? state : ent.localState || {},
        eq = local ? equipAnim : ent.equipAnim,
        w = rgPhase(st, d.walkPhase || 0, dt),
        old = !W.abs,
        sk = W.abs ? (local ? sickleAttack : ent.sickleAttack) : null;
    st.walk = (st.walk || 0) + ((d.walkMoving ? 1 : 0) - (st.walk || 0)) * smoothK(dt, 8);
    const running =
            !!ls.isRunning &&
            ls.onGround !== false &&
            !ls.sliding &&
            (ls.runHoldTime || 0) >= RUN_POSE_DELAY &&
            !C &&
            (!eq || eq.state === 'idle') &&
            !(local && adsBlend > 0.01) &&
            !(d.runCarryWait > 0) &&
            !(sk && (sk.swinging || sk.dashing)),
        rk0 = rgStep(st, st.key, running, ls, dt),
        rk = old ? d.runPoseEase || 0 : rk0,
        rg = C ? 0 : rk;
    let en = 0;
    for (let i = 0; i < 12; i++) en += Math.abs(st.sp[i]);
    if (!C && st.mix >= 1 && en < 1e-3 && rg < 0.001 && !(st.w > 0.02) && !W.fore && !W.fx) {
        st.w = 0;
        st.hand = null;
        st.cur.fill(0);
        st.sp.fill(0);
        return;
    }
    chtSprings(st, dt);
    if (st.mix < 1) st.mix = Math.min(1, st.mix + dt / 0.18);
    const mx = chtEase(st.mix),
        V = k.off;
    V.fill(0);
    if (C) chtTrack(C.gun, st.t, V);
    for (let i = 0; i < 6; i++) {
        V[i] = st.from[i] + (V[i] - st.from[i]) * mx;
        st.cur[i] = V[i];
    }
    if (C && C.ads !== undefined && local) for (let i = 0; i < 6; i++) V[i] *= 1 - (1 - C.ads) * adsBlend;
    const ks = local ? 1 - 0.85 * adsBlend : 1,
        ts = fp ? 1 : 0.85;
    for (let i = 0; i < 6; i++) V[i] = V[i] * ts + st.sp[i] * ks;
    if (rg > 0.001) {
        const O = old && RG_OFS[st.key];
        if (O) for (let i = 0; i < 6; i++) V[i] += O[i] * rg;
        rgAdd(V, st.key, w, rg * st.walk, fp);
    }
    const wr = Math.min(1, Math.max(rg * 6, en * 5)); // 走りと揺れの間も、腕はIKで付いていく
    const wo = st.w > 0.02 && RUN_CARRY_KIND[st.key] === 'secondary' ? st.w - dt / 0.32 : 0; // 拳銃: IKを急に外すと、空いた手が大回りする
    st.w =
        C || W.fore || W.fx
            ? Math.min(1, st.w + dt / 0.1)
            : st.mix < 1
              ? Math.min(1, Math.max(0, (1 - st.mix) * 2.2))
              : 0;
    st.w = Math.max(st.w, wr, wo); // 腕をIKへ任せる割合
    // 今の姿勢を覚える
    const S =
        st.saved ||
        (st.saved = {
            on: false,
            j: Array.from({ length: 6 }, () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), e: [0, 0, 0] })),
            a: [
                [0, 0, 0, 0],
                [0, 0, 0, 0],
            ],
            gp: new THREE.Vector3(),
            gq: new THREE.Quaternion(),
            gun: null,
        });
    for (let i = 0; i < 2; i++) {
        const J = [d.armPivots[i], d.armElbows[i], d.armWrists[i]];
        for (let j = 0; j < 3; j++) {
            const s = S.j[i * 3 + j];
            s.p.copy(J[j].position);
            s.q.copy(J[j].quaternion);
            s.e[0] = J[j].rotation.x;
            s.e[1] = J[j].rotation.y;
            s.e[2] = J[j].rotation.z;
        }
        const U = d.upperArmMeshes[i],
            L = d.lowerArmMeshes[i],
            a = S.a[i];
        a[0] = U.scale.y;
        a[1] = U.position.y;
        a[2] = L.scale.y;
        a[3] = L.position.y;
    }
    S.gp.copy(gun.position);
    S.gq.copy(gun.quaternion);
    S.gun = gun;
    S.on = true;

    // 体の座標での、いつもの銃と手
    d.upperBody.updateWorldMatrix(true, true);
    k.iB.copy(mesh.matrixWorld).invert();
    k.sh.setFromMatrixPosition(d.aimPitchPivot.matrixWorld).applyMatrix4(k.iB);
    if (d.adsPivotBaseY === undefined) d.adsPivotBaseY = d.aimPitchPivot.position.y;
    k.M.compose(gun.position, gun.quaternion, k.one);
    k.G0.multiplyMatrices(k.iB, at.matrixWorld).multiply(k.M);
    k.iG.copy(k.G0).invert();
    k.G0.decompose(k.p, k.q, k.s);
    (st.q0 || (st.q0 = new THREE.Quaternion())).copy(k.q);
    const hold = [k.h[0], k.h[1]];
    for (let i = 0; i < 2; i++) {
        k.M.multiplyMatrices(k.iB, d.armWrists[i].matrixWorld).decompose(k.v, k.dq, k.s);
        k.v.sub(k.v2.set(0, CHT_WRIST, 0).applyQuaternion(k.dq));
        hold[i].p.copy(k.v).applyMatrix4(k.iG);
        hold[i].q.copy(k.q).invert().multiply(k.dq);
    }
    if (W.fore) {
        const D = W.hands[W.fore],
            sx = oh === HAND_IDX_RIGHT ? 1 : -1;
        st.fw = Math.max(0, Math.min(1, (st.fw === undefined ? 1 : st.fw) + (d.isAiming ? dt : -dt) / 0.15));
        gmoHandQ(D, sx);
        hold[oh].p.lerp(k.v.set(D.p[0] * sx, D.p[1], D.p[2]), st.fw);
        hold[oh].q.slerp(k.dq.setFromRotationMatrix(_chtK.T), st.fw);
    }

    // 銃を動かす(重さの中心あたりで回す)
    const pv = k.v.set(...W.piv),
        pw = k.v2.copy(pv).applyQuaternion(k.q);
    k.p.add(pw);
    k.p.x += V[0];
    k.p.y += V[1];
    k.p.z += V[2];
    k.q.multiply(k.rq.setFromEuler(k.e.set(-V[3], V[4], V[5], 'YXZ')));
    k.p.sub(pv.applyQuaternion(k.q));
    if (W.abs) gmoAbs(st, C, W, fp, V, mx, rg);
    k.G.compose(k.p, k.q, k.one);

    // 両手
    const H = _chtK.H,
        GH = gmoSpot(st, 'hold', gh, fp, mesh, hold[gh], H[gh]),
        OH = H[oh];
    if (W.abs) gmoAbsGrip(st, gh, GH);
    if (C) {
        const K = C.off;
        let i = 1;
        while (i < K.length && st.t >= K[i][0]) i++;
        if (i >= K.length) gmoSpot(st, K[K.length - 1][1], oh, fp, mesh, hold[oh], OH);
        else {
            const A = K[i - 1],
                B = K[i],
                u = chtEase(Math.max(0, Math.min(1, (st.t - A[0]) / (B[0] - A[0]))), B[2]),
                a = gmoSpot(st, A[1], oh, fp, mesh, hold[oh], k.h[2]),
                b = gmoSpot(st, B[1], oh, fp, mesh, hold[oh], k.h[3]),
                arc = A[1] === B[1] ? 0 : Math.sin(u * Math.PI) * Math.min(0.05, a.p.distanceTo(b.p) * 0.14);
            OH.p.lerpVectors(a.p, b.p, u);
            OH.q.copy(a.q).slerp(b.q, u);
            OH.p.x += (oh === HAND_IDX_RIGHT ? -1 : 1) * arc * 0.8;
            OH.p.y -= arc * 0.3;
        }
    } else gmoSpot(st, 'hold', oh, fp, mesh, hold[oh], OH);
    if (rg > 0.001 && RUN_CARRY_KIND[st.key] === 'secondary') {
        OH.p.lerp(_rgV.copy(hold[oh].p).applyMatrix4(k.G0), rg);
        OH.q.slerp(_rgQ.copy(st.q0).multiply(hold[oh].q), rg);
    } // 拳銃: 空いた手は銃に付けず、腕の振りのまま
    if (st.mix < 1) {
        const F = st.fromHand;
        if (F) {
            OH.p.lerp(F.p, 1 - mx);
            OH.q.slerp(F.q, 1 - mx);
        }
    }
    if (!st.hand) st.hand = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
    st.hand.p.copy(OH.p);
    st.hand.q.copy(OH.q);

    // 弾倉を手で運ぶ: 差さっている時の手の場所を基準に、手に付けて動かす
    let mag = null;
    if (C && C.carry) {
        mag = W.mag(st.u);
        const on = (L) => L && L.some((r) => st.t >= r[0] && st.t < r[1]);
        mag.visible = !on(C.hide);
        if (on(C.carry)) {
            const s = gmoSpot(st, 'mag', oh, fp, mesh, hold[oh], k.h[2]);
            k.N.compose(OH.p, OH.q, k.one).multiply(k.M.compose(s.p, s.q, k.one).invert());
        } else k.N.identity();
    }

    // 腕を付ける
    k.iP.copy(d.aimPitchPivot.matrixWorld).invert().multiply(mesh.matrixWorld);
    k.iP.decompose(k.dp, k.dq, k.s);
    for (const i of [gh, oh]) {
        const h = H[i];
        h.p.applyMatrix4(k.iP);
        h.q.premultiply(k.dq);
    }
    chtArm(d, 0, H[0]);
    chtArm(d, 1, H[1]);
    if (st.w < 1)
        for (let i = 0; i < 2; i++) {
            const J = [d.armPivots[i], d.armElbows[i], d.armWrists[i]],
                a = S.a[i],
                U = d.upperArmMeshes[i],
                L = d.lowerArmMeshes[i],
                m = 1 - st.w;
            for (let j = 0; j < 3; j++) {
                const s = S.j[i * 3 + j];
                J[j].quaternion.slerp(s.q, m);
                J[j].position.lerp(s.p, m);
            }
            U.scale.y += (a[0] - U.scale.y) * m;
            U.position.y += (a[1] - U.position.y) * m;
            L.scale.y += (a[2] - L.scale.y) * m;
            L.position.y += (a[3] - L.position.y) * m;
        }
    // 手から離れて回る・浮く
    if (C && (C.spin || C.lift)) {
        const a = C.spin ? revTrack(C.spin, st.t) * Math.PI * 2 : 0,
            n = k.v.set(...(W.spinPiv || W.piv));
        if (C.lift) k.p.y += revTrack(C.lift, st.t);
        k.rq.setFromAxisAngle(k.v2.set(1, 0, 0), -a);
        n.sub(k.s.copy(n).applyQuaternion(k.rq)).applyQuaternion(k.q);
        k.p.add(n);
        k.q.multiply(k.rq);
    }
    k.M.compose(k.p, k.q, k.one).premultiply(k.iP);
    k.N2 = k.N2 || new THREE.Matrix4();
    const T = k.N2.identity();
    for (const n of [d.armPivots[gh], d.armElbows[gh], d.armWrists[gh], at]) {
        n.updateMatrix();
        T.multiply(n.matrix);
    }
    T.invert().multiply(k.M).decompose(gun.position, gun.quaternion, k.s);
    d.gunDesiredWorldQuat = null;
    if (mag) {
        const b = st.base.$mag;
        mag.position.copy(b.p);
        mag.quaternion.copy(b.q);
        mag.scale.copy(b.s);
        mag.updateMatrix();
        mag.parent.updateWorldMatrix(true, false);
        const PW = k.M.copy(k.iB).multiply(mag.parent.matrixWorld); // 体の座標での、弾倉の親。N を左から掛けて手の分だけ動かす
        T.copy(PW)
            .invert()
            .multiply(k.N)
            .multiply(PW)
            .multiply(mag.matrix)
            .decompose(mag.position, mag.quaternion, mag.scale);
    }
}
