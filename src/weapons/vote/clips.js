function vtSnd(n, mesh, local, v) {
    chtSound(n, local ? null : mesh, v);
}

// ---------- 構えと台本 ----------
//   hands: 手の置き場所。o=部品の名前(その部品に付いて動く)。carry: 部品が手に付いて動く時間 / p: 部品の動き / ev: 音と衝撃
Object.assign(CHT_POSE, {
    hmg: {
        fp: [-0.165, -0.235, 0.35, 0.02, 0.055, -0.03],
        tp: [-0.175, -0.165, 0.27, 0, 0.05, 0],
        run: [0.05, -0.08, 0.02, 0.26, 0.66, 0.16],
        R: Object.assign({}, CHT_G, { p: [0, -0.066, -0.02] }),
        L: { p: [0, -0.05, 0.322], ax: [0, 1, 0.1] },
    },
    nailgun: {
        fp: [-0.15, -0.15, 0.48, 0.03, 0.2, -0.07],
        tp: [-0.12, -0.05, 0.42, 0, 0.04, 0],
        run: [0.02, -0.1, -0.06, 0.5, 0.5, 0.12],
        R: Object.assign({}, CHT_G, { p: [0, -0.056, -0.022] }),
        L: { p: [0.02, -0.128, -0.022], d: [-0.72, 0.42, 0.55], z: [0.3, -0.3, 0.9] },
    },
    boomerang: {
        fp: [-0.225, -0.215, 0.47, 0.02, 0.1, 0],
        tp: [-0.29, -0.19, 0.34, 0.1, 0.1, 0],
        run: [0.02, -0.1, -0.08, -0.3, 0.2, 0.3],
        R: { p: [0, 0, 0], d: [0.18, 0.55, 0.8], z: [0.55, -0.7, 0.4] },
        L: CHT_REST_L,
    },
});
const VT_AWAY = { rig: 1, fp: [0.3, -0.76, 0.18], tp: [0.3, -0.56, 0.04], d: [0, -0.8, 0.6], z: [1, 0, 0] };
const VT_HMG_UP = [0.075, 0.055, 0.05, -0.1, 0.1, -0.3],
    VT_HMG_UP2 = [0.09, 0.06, 0.045, -0.13, 0.12, -0.36];
const VT_HMG_RELOAD = (short) => ({
    dur: short ? 4.0 : 4.6,
    gun: [
        [0, CHT_Z],
        [0.42, VT_HMG_UP],
        [1.1, VT_HMG_UP],
        [1.5, [0.075, 0.075, 0.05, -0.05, 0.1, -0.2]],
        [2.1, VT_HMG_UP],
        [2.6, VT_HMG_UP2],
        [3.2, VT_HMG_UP2],
        [3.42, [0.075, 0.075, 0.05, -0.06, 0.1, -0.28]],
        [3.52, [0.075, 0.03, 0.05, -0.16, 0.1, -0.26], 'I'],
    ].concat(
        short
            ? [
                  [3.66, VT_HMG_UP, 'O'],
                  [4.0, CHT_Z],
              ]
            : [
                  [3.7, [0.05, 0.045, 0.045, 0.02, 0.02, 0.1], 'S'],
                  [4.0, [0.05, 0.045, 0.03, 0.05, 0.0, 0.14]],
                  [4.22, [0.05, 0.045, 0.05, 0.0, 0.0, 0.12]],
                  [4.6, CHT_Z],
              ]
    ),
    L: [
        [0, 'L'],
        [0.16, 'L'],
        [0.48, 'latch'],
        [0.58, 'latch'],
        [0.92, 'latch'],
        [1.22, 'box'],
        [1.34, 'box'],
        [1.62, 'away', 'I'],
        [1.74, 'away'],
        [2.12, 'box', 'O'],
        [2.22, 'box'],
        [2.44, 'beltL'],
        [3.02, 'beltL'],
        [3.26, 'latch'],
        [3.56, 'latch'],
        [3.9, 'L'],
    ],
    R: [
        [0, 'R'],
        [2.14, 'R'],
        [2.46, 'beltR'],
        [3.02, 'beltR'],
        [3.36, 'R'],
    ].concat(
        short
            ? []
            : [
                  [3.6, 'R'],
                  [3.8, 'chg'],
                  [4.16, 'chg'],
                  [4.42, 'R'],
              ]
    ),
    p: {
        cover: [
            [0, 0],
            [0.58, 0],
            [0.9, 1.22, 'O'],
            [3.3, 1.22],
            [3.52, 0, 'I'],
        ],
        lay: [
            [0, 1],
            [1.3, 1],
            [1.301, 0],
            [2.42, 0],
            [2.98, 1, 'S'],
        ],
        chg: short
            ? [[0, 0]]
            : [
                  [0, 0],
                  [3.82, 0],
                  [4.02, 1, 'O'],
                  [4.1, 1],
                  [4.17, 0, 'I'],
              ],
        flap: [
            [0, 1],
            [1.26, 1],
            [1.38, 0],
            [2.3, 0],
            [2.31, 1],
        ],
    },
    carry: { part: 'box', rest: 'boxRest', hand: 1, from: 1.34, to: 2.12, at: 'box' },
    ev: [
        [0.05, 'cloth'],
        [0.58, 'coverUp'],
        [1.34, 'boxOut'],
        [1.7, 'swap'],
        [2.12, 'boxIn'],
        [2.52, 'link'],
        [2.72, 'link'],
        [2.92, 'link'],
        [3.52, 'coverShut'],
    ].concat(
        short
            ? []
            : [
                  [3.9, 'chgBack'],
                  [4.16, 'chgFwd'],
              ]
    ),
});
const VT = {
    hmg: {
        hands: {
            latch: { o: 'cover', p: [0.004, 0.052, -0.205], d: [-0.3, -0.22, 0.93], z: [0.93, 0.05, 0.3] },
            box: { p: [0.146, -0.05, 0.1], d: [-0.2, 0.12, 0.97], z: [0.1, 0.97, -0.1] },
            away: VT_AWAY,
            beltL: { o: 'beltTip', p: [0.03, 0.038, -0.02], d: [-0.62, -0.42, 0.66], z: [0.66, 0.05, 0.62] },
            beltR: { o: 'beltTip', p: [-0.044, 0.04, -0.026], d: [0.5, -0.42, 0.76], z: [0.8, 0.05, -0.52] },
            chg: { o: 'charger', p: [-0.036, 0.0, -0.03], d: [0.24, 0.05, 0.97], z: [0.1, 0.99, 0.0] },
            under: { p: [0.07, 0.02, 0.23], d: [-0.6, 0.3, 0.74], z: [0.2, 0.9, -0.2] },
        },
        clips: {
            reload: VT_HMG_RELOAD(false),
            reloadS: VT_HMG_RELOAD(true),
            // 左の面(弾の帯) → ふたを少し開けて中を見る → 右の面 → 肩へ戻す
            inspect: {
                dur: 5.0,
                gun: [
                    [0, CHT_Z],
                    [0.55, [0.06, 0.1, 0.08, 0.1, -0.62, -0.2]],
                    [1.35, [0.065, 0.105, 0.08, 0.12, -0.68, -0.24]],
                    [1.85, [0.085, 0.075, 0.06, -0.12, 0.05, -0.34]],
                    [2.75, [0.085, 0.08, 0.06, -0.14, 0.08, -0.36]],
                    [3.02, [0.08, 0.05, 0.06, -0.1, 0.1, -0.3], 'I'],
                    [3.55, [0.11, 0.1, 0.09, 0.12, 0.8, 0.24]],
                    [4.35, [0.11, 0.105, 0.09, 0.14, 0.86, 0.28]],
                    [5.0, CHT_Z],
                ],
                L: [
                    [0, 'L'],
                    [1.4, 'L'],
                    [1.78, 'latch'],
                    [3.06, 'latch'],
                    [3.45, 'L'],
                ],
                R: [
                    [0, 'R'],
                    [5, 'R'],
                ],
                p: {
                    cover: [
                        [0, 0],
                        [1.88, 0],
                        [2.2, 0.95, 'O'],
                        [2.78, 0.95],
                        [3.0, 0, 'I'],
                    ],
                },
                ev: [
                    [0.1, 'cloth'],
                    [1.88, 'coverUp'],
                    [3.0, 'coverShut2'],
                    [3.3, 'cloth'],
                    [4.55, 'cloth'],
                ],
            },
        },
    },
    nailgun: {
        hands: {
            mag: { p: [0.014, -0.118, 0.04], d: [-0.4, 0.7, 0.58], z: [0.85, 0.1, -0.35] },
            away: VT_AWAY,
            side: { p: [0.056, 0.03, 0.06], d: [-0.7, 0.1, 0.7], z: [0.05, 0.98, 0.05] },
        },
        clips: {
            reload: {
                dur: 1.7,
                gun: [
                    [0, CHT_Z],
                    [0.24, [0.05, 0.095, 0.01, 0.24, 0.62, 0.2]],
                    [0.95, [0.055, 0.09, 0.01, 0.2, 0.68, 0.24]],
                    [1.1, [0.05, 0.12, 0.01, 0.3, 0.62, 0.18], 'I'],
                    [1.34, [0.03, 0.065, 0.0, 0.16, 0.28, 0.08]],
                    [1.7, CHT_Z],
                ],
                L: [
                    [0, 'L'],
                    [0.24, 'mag'],
                    [0.34, 'mag'],
                    [0.58, 'away', 'I'],
                    [0.7, 'away'],
                    [1.0, 'mag', 'O'],
                    [1.18, 'mag'],
                    [1.5, 'L'],
                ],
                R: [
                    [0, 'R'],
                    [1.7, 'R'],
                ],
                p: {
                    nose: [
                        [0, 0],
                        [1.28, 0],
                        [1.33, 1],
                        [1.45, 0],
                    ],
                    full: [
                        [0, 0],
                        [0.64, 0],
                        [0.641, 1],
                    ],
                },
                carry: { part: 'mag', rest: 'magRest', hand: 1, from: 0.34, to: 1.08, at: 'mag' },
                ev: [
                    [0.02, 'cloth'],
                    [0.32, 'magOutN'],
                    [1.08, 'magInN'],
                    [1.3, 'air'],
                ],
            },
            // 圧力計の側を見る → 先端を上へ向けて空打ち(プシュッ) → くるっと回して戻す
            inspect: {
                dur: 3.6,
                gun: [
                    [0, CHT_Z],
                    [0.45, [0.045, 0.08, -0.04, 0.1, -1.05, -0.12]],
                    [1.35, [0.045, 0.085, -0.04, 0.14, -1.12, -0.16]],
                    [1.75, [0.03, 0.075, -0.04, 0.95, -0.15, 0.1]],
                    [2.02, [0.03, 0.075, -0.04, 0.95, -0.15, 0.1]],
                    [2.1, [0.03, 0.05, -0.055, 1.05, -0.15, 0.1], 'O'],
                    [2.45, [0.04, 0.085, -0.04, 0.1, 0.85, 0.2]],
                    [3.05, [0.04, 0.085, -0.04, 0.12, 0.92, 0.24]],
                    [3.6, CHT_Z],
                ],
                L: [
                    [0, 'L'],
                    [0.3, 'away'],
                    [2.95, 'away'],
                    [3.45, 'L'],
                ],
                R: [
                    [0, 'R'],
                    [3.6, 'R'],
                ],
                p: {
                    nose: [
                        [0, 0],
                        [2.03, 0],
                        [2.06, 1],
                        [2.2, 0],
                    ],
                },
                ev: [
                    [0.05, 'cloth'],
                    [2.04, 'air'],
                    [2.25, 'cloth'],
                ],
            },
        },
    },
    boomerang: {
        hands: { away: VT_AWAY },
        clips: {
            // 面を見せる → 手首でくるくる回す → 軽く放り上げてつかむ
            inspect: {
                dur: 3.9,
                gun: [
                    [0, CHT_Z],
                    [0.45, [0.09, 0.06, 0.02, 0.1, -0.75, -0.2]],
                    [1.3, [0.095, 0.065, 0.02, 0.12, -0.55, 0.15]],
                    [1.7, [0.08, 0.03, 0.03, 0.05, 0.2, 0]],
                    [2.05, [0.08, -0.03, 0.03, 0, 0.2, 0]],
                    [2.18, [0.08, 0.06, 0.03, 0.1, 0.2, 0], 'I'],
                    [2.95, [0.08, 0.05, 0.03, 0.05, 0.2, 0]],
                    [3.05, [0.08, 0.005, 0.03, 0, 0.2, 0], 'O'],
                    [3.9, CHT_Z],
                ],
                p: {
                    spin: [
                        [0, 0],
                        [0.55, 0],
                        [1.6, 1],
                        [2.16, 1],
                        [2.98, 3, 'L'],
                    ],
                    toss: [
                        [0, 0],
                        [2.16, 0],
                        [2.57, 0.3, 'O2'],
                        [2.98, 0, 'I2'],
                    ],
                },
                L: [
                    [0, 'L'],
                    [3.9, 'L'],
                ],
                R: [
                    [0, 'R'],
                    [3.9, 'R'],
                ],
                ev: [
                    [0.05, 'cloth'],
                    [0.7, 'spin'],
                    [1.1, 'spin'],
                    [2.16, 'toss'],
                    [2.45, 'spin'],
                    [2.98, 'catch0'],
                ],
            },
        },
    },
};
const VT_THROW = [
    [0, CHT_Z],
    [0.13, [-0.05, 0.11, -0.06, 0.45, -0.6, 0.35], 'O'],
    [0.22, [0.26, 0.05, 0.17, -0.3, 0.75, -0.55], 'I'],
    [0.3, [0.26, 0.0, 0.12, -0.4, 0.85, -0.55], 'O'],
    [0.42, [0.02, -0.06, -0.02, 0, 0, 0]],
];
function vtEase(u, e) {
    if (e === 'O2') return 1 - (1 - u) * (1 - u);
    if (e === 'I2') return u * u;
    return chtEase(u, e);
}
function vtVal(K, t) {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++)
        if (t < K[i][0]) {
            const A = K[i - 1],
                C = K[i];
            return A[1] + (C[1] - A[1]) * vtEase((t - A[0]) / (C[0] - A[0]), C[2]);
        }
    return K[K.length - 1][1];
}
function vtPart(st, kb, n, def, dt) {
    // 部品の今の値。台本が途中で止まった時は、なめらかに元へ戻す
    const C = st.clip && VT[kb].clips[st.clip],
        pv = st.pv || (st.pv = {});
    if (pv[n] === undefined) pv[n] = def;
    if (C && C.p && C.p[n]) pv[n] = vtVal(C.p[n], st.t);
    else pv[n] += (def - pv[n]) * smoothK(dt, 16);
    return pv[n];
}
function vtPlay(st, name) {
    st.clip = name;
    st.t = 0;
    st.evi = 0;
    st.pv = {};
}
function vtStop(st, kb) {
    // 途中でやめる: 今の姿勢をばねへ預けて、飛ばないようにする
    if (!st.clip) return;
    const o = [0, 0, 0, 0, 0, 0];
    if (VT[kb]) chtTrack(VT[kb].clips[st.clip].gun, st.t, o);
    for (let i = 0; i < 6; i++) st.sp[i] += o[i];
    st.clip = null;
    st.mix = 1;
    const u = st.u;
    if (u) {
        u.beltFull = false;
    }
}
function vtLoading(st) {
    return !!st.clip && st.clip !== 'inspect';
}
function vtHeldState() {
    const k = chtHeld();
    return k && VT[k] ? chtState(player) : null;
}
function vtReloading() {
    const st = vtHeldState();
    return !!st && vtLoading(st);
}
function vtEvent(n, mesh, st, u, local) {
    const s = (a, v) => vtSnd(a, mesh, local, v),
        K = (...v) => chtKick(st, v);
    if (n === 'cloth') s('pat', 0.25);
    else if (n === 'coverUp') {
        s('hmgOpen');
        K(0, 0.2, 0, 0.3, 0, 0.1);
    } else if (n === 'boxOut') {
        s('hmgBox', 0.8);
        K(-0.05, 0.25, 0, 0.2, 0, 0.5);
    } else if (n === 'swap') u.beltFull = true;
    else if (n === 'boxIn') {
        s('hmgBox');
        K(-0.2, -0.3, 0, -0.1, 0, -0.75);
    } else if (n === 'link') {
        s('link');
        K(0, -0.06, 0, -0.05, 0, 0.05);
    } else if (n === 'coverShut') {
        s('hmgShut');
        K(0, -0.7, 0, -0.9, 0, 0.2);
        if (local) triggerCameraShake(0.03);
        vtLoad(u, local);
    } else if (n === 'coverShut2') {
        s('hmgShut', 0.8);
        K(0, -0.5, 0, -0.7, 0, 0.2);
    } else if (n === 'chgBack') {
        s('chgBack');
        K(0, 0, -0.35, 0.1, 0, 0);
    } else if (n === 'chgFwd') {
        s('chgFwd');
        K(0, 0, 0.55, -0.25, 0, 0);
    } else if (n === 'magOutN') {
        s('magOut');
        K(0, -0.15, 0, 0, 0, 0.2);
    } else if (n === 'magInN') {
        s('magIn');
        K(0, 0.45, 0, 0.7, 0, 0);
        vtLoad(u, local);
    } else if (n === 'air') {
        s('air');
        vtAirPuff(u, local);
        K(0, 0, -0.25, 0.3, 0, 0);
    } else if (n === 'spin') s('boomSpin', 0.5);
    else if (n === 'toss') {
        s('boomOut', 0.45);
        K(0, 0.35, 0, 0, 0, 0);
    } else if (n === 'catch0') {
        s('pat');
        K(0, -0.5, 0, -0.3, 0, 0);
    }
}
function vtLoad(u, local) {
    const g = u.gun,
        need = g.maxAmmo - g.magAmmo;
    u.beltFull = false;
    if (!local) {
        g.magAmmo = g.maxAmmo;
        return;
    }
    const can = duelReserveGrantable(g, need);
    g.magAmmo += can;
    duelReserveConsume(g, can);
    updateAmmoUI();
}
function vtAirPuff(u, local) {
    const p = computeMuzzleWorldPos(u);
    for (let i = 0; i < 5; i++)
        fxSpawn(
            'dust',
            p,
            new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.35 + Math.random() * 0.5, (Math.random() - 0.5) * 0.7),
            0.35,
            0.05,
            0xdfe6ea,
            { grow: 2.4, drag: 3, fade: 0.4, opacity: 0.4 }
        );
}
function vtAdvance(mesh, st, u, dt, local) {
    st.u = u;
    if (!st.clip) return;
    const C = VT[u.isCheat].clips[st.clip];
    if (!C) {
        st.clip = null;
        return;
    }
    st.t += dt;
    while (st.evi < C.ev.length && C.ev[st.evi][0] <= st.t) vtEvent(C.ev[st.evi++][1], mesh, st, u, local);
    if (st.t >= C.dur) {
        st.clip = null;
        if (local) updateAmmoUI();
    }
}
function vtPoseAdd(kb, st, P, dt, local) {
    if (st.clip) chtTrack(VT[kb].clips[st.clip].gun, st.t, P);
    if (kb !== 'boomerang') return;
    if (st.use >= 0) chtTrack(VT_THROW, st.use, P);
    const away = local ? vtB.on : !!st.boomOut;
    st.wait = (st.wait || 0) + ((away && st.use < 0 ? 1 : 0) - (st.wait || 0)) * smoothK(dt, 9);
    const near = local && vtB.ph === 'back' ? Math.max(0, 1 - vtB.dist / 6) : 0; // 飛んでいる間は手を下げて待ち、戻ってくると構える
    P[1] += st.wait * (-0.1 + 0.16 * near);
    P[2] += st.wait * (-0.03 + 0.08 * near);
    P[3] += st.wait * near * 0.4;
}
const _vtH = [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }));
function vtHandAt(name, kb, u, fp, out) {
    const W = CHT_POSE[kb],
        D = name === 'L' ? W.L : name === 'R' ? W.R : VT[kb].hands[name],
        k = _chtK;
    if (!D.o) return chtHand(D, fp, out);
    let o = u[D.o];
    _vtM2.identity();
    while (o && o !== u.body) {
        o.updateMatrix();
        _vtM2.premultiply(o.matrix);
        o = o.parent;
    }
    _vtG.copy(k.G);
    k.G.multiply(_vtM2);
    chtHand(D, fp, out);
    k.G.copy(_vtG);
    return out;
}
function vtHandTrack(K, t, kb, u, fp, out) {
    let i = 1;
    while (i < K.length && t >= K[i][0]) i++;
    if (i >= K.length) return vtHandAt(K[K.length - 1][1], kb, u, fp, out);
    const A = K[i - 1],
        C = K[i];
    if (A[1] === C[1]) return vtHandAt(A[1], kb, u, fp, out);
    const w = chtEase(Math.max(0, Math.min(1, (t - A[0]) / (C[0] - A[0]))), C[2]),
        a = vtHandAt(A[1], kb, u, fp, _vtH[0]),
        b = vtHandAt(C[1], kb, u, fp, _vtH[1]),
        arc = Math.sin(w * Math.PI) * Math.min(0.05, a.p.distanceTo(b.p) * 0.16);
    out.p.lerpVectors(a.p, b.p, w);
    out.q.copy(a.q).slerp(b.q, w);
    out.p.x += arc * (out === _chtK.H[1] ? 0.8 : -0.8);
    out.p.y += arc * 0.25;
    return out;
}
function vtHands(kb, st, u, fp, H, dt) {
    const C = st.clip && VT[kb].clips[st.clip];
    if (C) {
        vtHandTrack(C.R, st.t, kb, u, fp, H[0]);
        vtHandTrack(C.L, st.t, kb, u, fp, H[1]);
    } else {
        vtHandAt('R', kb, u, fp, H[0]);
        vtHandAt('L', kb, u, fp, H[1]);
    }
    const L =
        st.lastH || (st.lastH = [0, 1].map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), fp: null })));
    if (st.mix > 0) {
        st.mix = Math.max(0, st.mix - dt / 0.2);
        const w = chtEase(st.mix);
        for (let i = 0; i < 2; i++)
            if (L[i].fp === fp) {
                H[i].p.lerp(L[i].p, w);
                H[i].q.slerp(L[i].q, w);
            }
    }
    if (!(st.mix > 0))
        for (let i = 0; i < 2; i++) {
            L[i].p.copy(H[i].p);
            L[i].q.copy(H[i].q);
            L[i].fp = fp;
        }
    // 手に付いて動く部品(弾の箱・釘の束)
    for (const [part, rest] of u.box ? [['box', 'boxRest']] : u.mag ? [['mag', 'magRest']] : []) {
        const c = C && C.carry;
        if (c && c.part === part && st.t >= c.from && st.t < c.to) {
            const at = VT[kb].hands[c.at].p;
            u[part].position.copy(H[c.hand].p).applyMatrix4(_vtM.copy(_chtK.G).invert());
            u[part].position.x += u[rest].x - at[0];
            u[part].position.y += u[rest].y - at[1];
            u[part].position.z += u[rest].z - at[2];
        } else u[part].position.copy(u[rest]);
    }
}
function vtParts(u, kb, st, local, dt, mesh) {
    if (kb === 'hmg') {
        u.beltFeed = Math.max(0, u.beltFeed - dt / 0.055);
        u.cover.rotation.x = vtPart(st, kb, 'cover', 0, dt) + Math.max(0, st.fire) * 0.1 * Math.random();
        u.charger.position.z = 0.03 - vtPart(st, kb, 'chg', 0, dt) * 0.085;
        vtBeltDraw(
            u,
            vtPart(st, kb, 'lay', 1, dt),
            vtPart(st, kb, 'flap', 1, dt) < 0.5 ? 0 : u.beltFull ? VT_BELT_N : Math.min(VT_BELT_N, u.gun.magAmmo)
        );
        u.vtHeat = Math.max(0, u.vtHeat - dt * 0.16);
        const h = Math.max(0, u.vtHeat - 0.25) / 0.75;
        u.heatMat.emissive.setRGB(h * h * 0.95, h * h * h * 0.22, 0);
    } else if (kb === 'nailgun') {
        u.noseK = Math.max(0, u.noseK - dt / 0.07);
        u.nose.position.z = -0.022 * Math.max(u.noseK, vtPart(st, kb, 'nose', 0, dt));
        const f = st.clip === 'reload' && st.t > 0.64,
            n = f ? 24 : u.gun.magAmmo;
        vtNailStrip(u, Math.min(12, Math.ceil(n / 2)));
        const want = 2.2 - 4.4 * (n / 24);
        u.needle.rotation.x += (want - u.needle.rotation.x) * smoothK(dt, 7);
    } else if (kb === 'boomerang') {
        const away = local ? vtB.on : !!st.boomOut;
        u.boom.visible = !away;
        const s = vtPart(st, kb, 'spin', 0, dt),
            h = vtPart(st, kb, 'toss', 0, dt);
        u.boomIn.rotation.z = (s % 1) * Math.PI * 2;
        u.boom.position.y = h;
        const c = Math.cos(u.boomIn.rotation.z),
            sn = Math.sin(u.boomIn.rotation.z),
            k = Math.max(0, 1 - h * 12);
        u.boomIn.position.set((0.186 * c - 0.07 * sn) * k, (0.186 * sn + 0.07 * c) * k + 0.05 * (1 - k), 0); // 握った所を中心に回り、放り上げた時は真ん中で回る
    }
}

// ---------- 撃つ ----------
const vtS = { loose: 1, slowUntil: 0, climb: 0 };
function vtReload() {
    const k = chtHeld(),
        st = chtState(player),
        g = player.userData.heldGun.userData.gun;
    if (!g || !chtCanAct() || vtLoading(st) || g.magAmmo >= g.maxAmmo) return;
    if (!canReloadWithReserve(g, g.maxAmmo - g.magAmmo)) {
        chtSound('dry');
        return;
    }
    if (st.clip) vtStop(st, k);
    vtPlay(st, k === 'hmg' && g.magAmmo > 0 ? 'reloadS' : 'reload');
    broadcastReloadEvent(k, g.magAmmo > 0);
    updateAmmoUI();
}
function vtInspect() {
    const k = chtHeld(),
        st = chtState(player);
    if (st.clip || st.use >= 0 || (k === 'boomerang' && vtB.on)) return;
    vtPlay(st, 'inspect');
    broadcastFireEvent(k, { ins: 1 });
}
for (const k in VT)
    INSP_OF[k] = {
        on: () => {
            const s = vtHeldState();
            return !!s && s.clip === 'inspect';
        },
        stop: () => vtStop(chtState(player), k),
        start: vtInspect,
    };
function vtTick(k, c, st) {
    // 押している間の1発
    const gd = player.userData.heldGun.userData,
        g = gd.gun,
        R = () => Math.random() - 0.5;
    if (vtLoading(st)) return;
    if (st.clip) vtStop(st, k);
    if (g.magAmmo <= 0) {
        const n = performance.now() / 1000;
        if (n - cht.last > 0.35) {
            cht.last = n;
            chtSound('dry');
        }
        return;
    }
    if (!adminState.infAmmo) g.magAmmo--;
    cht.last = performance.now() / 1000;
    st.fire = 0.13;
    const shot = fireBulletShot(gd, k);
    broadcastFireEvent(k, bulletShotPayload(shot));
    if (k === 'hmg') {
        const a = 0.35 + 0.65 * vtS.loose,
            cr = state.crouching && state.onGround ? 0.5 : 1;
        triggerMuzzleFlashFX(gd);
        chtSound('hmg', null, 0.72);
        gd.beltFeed = 1;
        gd.vtHeat = Math.min(1, gd.vtHeat + 0.016);
        vtShell(gd, player);
        chtKick(st, [R() * 0.16, R() * 0.14, -0.55, 0.42 * a * cr, R() * 0.24, R() * 0.5]);
        state.pitch = Math.min(1.3, state.pitch + 0.0052 * a * cr);
        state.yaw += R() * 0.006 * a * cr;
        crosshairKick = Math.max(crosshairKick, 4);
        triggerCameraShake(0.03 * cr);
        if (gd.vtHeat > 0.3) startBarrelSmoke(gd);
    } else {
        gd.noseK = 1;
        chtSound('nail', null, 0.8);
        vtAirPuff(gd, true);
        chtKick(st, [R() * 0.08, 0.1, -0.62, 0.85, R() * 0.25, R() * 0.3]);
        state.pitch = Math.min(1.3, state.pitch + 0.0022);
        state.yaw += R() * 0.003;
        crosshairKick = Math.max(crosshairKick, 4);
        triggerCameraShake(0.014);
    }
    updateAmmoUI();
}
// 飛び出す薬きょう(1回の描画にまとめる)
const vtShells = { m: null, L: [] };
function vtShell(u, mesh) {
    if (!vtShells.m) {
        const g = new THREE.CylinderGeometry(0.0055, 0.0055, 0.046, 8);
        vtShells.m = vtInst(g, vtMats().brass, 48);
        scene.add(vtShells.m);
    }
    u.body.updateWorldMatrix(true, false);
    u.body.getWorldQuaternion(_vtQ);
    const p = u.body.localToWorld(new THREE.Vector3(-0.045, 0.05, 0.07)),
        v = new THREE.Vector3(
            -1.7 - Math.random() * 0.8,
            1.3 + Math.random() * 0.8,
            -0.4 + Math.random() * 0.5
        ).applyQuaternion(_vtQ);
    if (vtShells.L.length >= 48) vtShells.L.shift();
    vtShells.L.push({
        p,
        v,
        r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        w: new THREE.Vector3((Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24),
        t: 1.7,
        y: mesh.position.y + 0.01,
        n: 0,
    });
}
function vtShellStep(dt) {
    const S = vtShells;
    if (!S.m || (!S.L.length && !S.m.count)) return;
    let n = 0;
    for (let i = S.L.length - 1; i >= 0; i--) {
        const o = S.L[i];
        o.t -= dt;
        if (o.t <= 0) {
            S.L.splice(i, 1);
            continue;
        }
        o.v.y -= 13 * dt;
        o.p.addScaledVector(o.v, dt);
        o.r.addScaledVector(o.w, dt);
        if (o.p.y < o.y && o.v.y < 0) {
            o.p.y = o.y;
            o.v.y *= -0.32;
            o.v.x *= 0.5;
            o.v.z *= 0.5;
            o.w.multiplyScalar(0.4);
            if (!o.n++ && Math.random() < 0.35) chtSound('link', null, 0.12);
        }
    }
    for (const o of S.L) {
        _vtQ.setFromEuler(_vtE.set(o.r.x, o.r.y, o.r.z));
        S.m.setMatrixAt(n++, _vtM.compose(o.p, _vtQ, _vtOne));
    }
    S.m.count = n;
    S.m.instanceMatrix.needsUpdate = true;
}
