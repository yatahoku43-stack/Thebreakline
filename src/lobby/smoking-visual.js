const CIG_POSE = {
    fp: {
        packRest: { p: [0.27, -0.27, 0.5], n: [-0.45, 0.1, -0.88], u: [0.12, 1, 0.05] },
        packTake: { p: [0.15, -0.13, 0.4], n: [-0.3, 0.45, -0.84], u: [-0.28, 1, 0.12] },
        cigMouth: { p: [0.02, -0.12, 0.28], d: [0.25, 0.3, 0.92] },
        cigHold: { p: [0.2, -0.2, 0.4], d: [-0.3, 0.9, 0.25] },
        lighterAway: [-0.3, -0.38, 0.42],
        mouthOut: [0.0, -0.1, 0.2],
    },
    tp: {
        packRest: { p: [0.22, 1.02, 0.28], n: [-0.3, 0.1, -1], u: [0.1, 1, 0] },
        packTake: { p: [0.14, 1.34, 0.3], n: [-0.3, 0.3, -1], u: [-0.2, 1, 0.1] },
        cigMouth: { p: [0.0, 1.5, 0.14], d: [0.15, 0.15, 1] },
        cigHold: { p: [0.24, 1.08, 0.3], d: [0.0, 1.0, 0.25] },
        lighterAway: [0.1, 0.95, 0.3],
        mouthOut: [0.0, 1.5, 0.22],
    },
};
const _cvO = new THREE.Vector3(),
    _cvR = new THREE.Vector3(),
    _cvU = new THREE.Vector3(),
    _cvF = new THREE.Vector3();
const _cvA = new THREE.Vector3(),
    _cvB = new THREE.Vector3(),
    _cvC = new THREE.Vector3(),
    _cvD = new THREE.Vector3(),
    _cvE = new THREE.Vector3();
const _cqM = new THREE.Matrix4(),
    _cqX = new THREE.Vector3(),
    _cqY = new THREE.Vector3(),
    _cqZ = new THREE.Vector3(),
    _cqY0 = new THREE.Vector3(0, 1, 0);
function cigW(out, v) {
    return out.copy(_cvO).addScaledVector(_cvR, v[0]).addScaledVector(_cvU, v[1]).addScaledVector(_cvF, v[2]);
}
function cigDirW(out, d) {
    return out
        .set(0, 0, 0)
        .addScaledVector(_cvR, d[0])
        .addScaledVector(_cvU, d[1])
        .addScaledVector(_cvF, d[2])
        .normalize();
}
function cigLerpA(a, b, k) {
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}
function cigQuatFrom(out, n, up) {
    cigDirW(_cqZ, n);
    cigDirW(_cqY, up);
    _cqY.addScaledVector(_cqZ, -_cqY.dot(_cqZ)).normalize();
    _cqX.crossVectors(_cqY, _cqZ);
    _cqM.makeBasis(_cqX, _cqY, _cqZ);
    out.setFromRotationMatrix(_cqM);
    return out;
}
function cigSmokeInit() {
    const S = cigSt;
    if (S.smoke.length) return;
    for (let i = 0; i < 96; i++) {
        const sp = new THREE.Sprite(
            new THREE.SpriteMaterial({
                color: 0xe4e4e4,
                alphaMap: cigSmokeTex(),
                transparent: true,
                depthWrite: false,
                opacity: 0,
            })
        );
        sp.visible = false;
        sp.renderOrder = 4;
        cigFinishMesh(sp);
        lobbyGroup.add(sp);
        S.smoke.push({ sp: sp, v: new THREE.Vector3(), t: 0, life: 1, size: 0.05, alpha: 0.3, on: false });
    }
}
function cigEmit(pos, vx, vy, vz, size, life, alpha) {
    const S = cigSt;
    cigSmokeInit();
    const p = S.smoke[S.smokeNext];
    S.smokeNext = (S.smokeNext + 1) % S.smoke.length;
    p.on = true;
    p.t = 0;
    p.life = life;
    p.size = size;
    p.alpha = alpha;
    p.v.set(vx, vy, vz);
    p.sp.position.copy(pos);
    p.sp.visible = true;
    p.sp.scale.setScalar(size);
    p.sp.material.opacity = 0;
}
const _cqPos = new THREE.Vector3(),
    _cqQ = new THREE.Quaternion(),
    _cqQ2 = new THREE.Quaternion();
function updateCigaretteVisual(delta) {
    const S = cigSt;
    if (gameMode !== 'lobby') {
        if (S.packMesh) S.packMesh.visible = false;
        if (S.cigMesh) S.cigMesh.visible = false;
        if (S.lighter) S.lighter.visible = false;
        for (const p of S.smoke) {
            p.on = false;
            p.sp.visible = false;
        }
        for (const b of S.butts) lobbyGroup.remove(b.mesh);
        S.butts.length = 0;
        return;
    }

    for (const p of S.smoke) {
        if (!p.on) continue;
        p.t += delta;
        if (p.t >= p.life) {
            p.on = false;
            p.sp.visible = false;
            continue;
        }
        const k = p.t / p.life;
        p.v.y += 0.04 * delta;
        if (p.sp.position.y > 9.6) {
            p.v.x += 0.34 * delta;
            p.v.z += 0.16 * delta;
        } // 屋上は風がある
        p.v.multiplyScalar(1 - Math.min(1, delta * 0.9));
        p.sp.position.addScaledVector(p.v, delta);
        p.sp.scale.setScalar(p.size * (1 + 2.4 * k));
        p.sp.material.opacity = p.alpha * Math.pow(1 - k, 1.2) * Math.min(1, p.t * 6);
    }

    for (let i = S.butts.length - 1; i >= 0; i--) {
        const b = S.butts[i];
        if (b.stub) {
            b.t += delta;
            const k = cigEase(Math.min(1, b.t / 0.55));
            if (b.t < 0.55) {
                b.mesh.position.lerpVectors(b.from, b.to, k);
                b.mesh.quaternion.copy(b.q0).slerp(b.q1, k);
            } else {
                b.mesh.position.copy(b.to);
                b.mesh.quaternion.copy(b.q1);
            }
            if (b.t > 0.55 + b.hold) {
                lobbyGroup.remove(b.mesh);
                S.butts.splice(i, 1);
            }
            continue;
        }
        b.t += delta;
        b.vy -= 9.8 * delta;
        b.mesh.position.y += b.vy * delta;
        b.mesh.rotateX(5 * delta);
        if (b.t > 1.0 || b.mesh.position.y < (b.fy || 0) + 0.03) {
            lobbyGroup.remove(b.mesh);
            S.butts.splice(i, 1);
        }
    }
    const show = !cigPen.active && !cigBanActive && !pvp.isDown && !lobbyVendOpen;
    cigPackFlyTick(delta);
    if (S.packMesh) S.packMesh.visible = show && !!S.brand;
    if (S.cigMesh) S.cigMesh.visible = show;
    if (S.lighter) S.lighter.visible = show && S.phase === 'light' && !S.borrow;
    if (!show || !S.brand) return;
    // 三人称は体のモーション側(updateActProps)で手に持たせる
    if (state.thirdPerson) {
        if (S.packMesh) S.packMesh.visible = false;
        if (S.cigMesh) S.cigMesh.visible = false;
        if (S.lighter) S.lighter.visible = false;
        return;
    }
    if (S.cigMesh) S.cigMesh.scale.setScalar(CIG_SCALE);

    const fp = !state.thirdPerson,
        P = fp ? CIG_POSE.fp : CIG_POSE.tp;
    if (fp) {
        _cvO.copy(camera.position);
        _cvR.set(1, 0, 0).applyQuaternion(camera.quaternion);
        _cvU.set(0, 1, 0).applyQuaternion(camera.quaternion);
        _cvF.set(0, 0, -1).applyQuaternion(camera.quaternion);
    } else {
        const yaw = state.yaw;
        _cvO.copy(player.position);
        _cvF.set(Math.sin(yaw), 0, Math.cos(yaw));
        _cvR.set(-Math.cos(yaw), 0, Math.sin(yaw));
        _cvU.set(0, 1, 0);
    }

    const t = S.t;
    let packK = 0;
    if (S.phase === 'take') packK = t < 0.5 ? cigEase(t / 0.5) : 1 - cigEase((t - 0.5) / 0.5);
    else if (S.offer) packK = cigEase(cigClamp(S.offerT / 0.4, 0, 1)) * 0.85;
    const posPack = (k, outPos, outQuat) => {
        cigW(outPos, cigLerpA(P.packRest.p, P.packTake.p, k));
        cigQuatFrom(outQuat, cigLerpA(P.packRest.n, P.packTake.n, k), cigLerpA(P.packRest.u, P.packTake.u, k));
    };
    posPack(packK, _cvA, _cqQ);
    if (S.packMesh) {
        S.packMesh.position.copy(_cvA);
        S.packMesh.quaternion.copy(_cqQ);
    }

    let tipW = null;
    if (S.cigMesh && S.phase !== 'none') {
        const mouthP = cigW(_cvB, P.cigMouth.p).clone(),
            mouthD = cigDirW(_cvC, P.cigMouth.d).clone();
        const holdP = cigW(_cvB, P.cigHold.p).clone(),
            holdD = cigDirW(_cvC, P.cigHold.d).clone();
        const cp = _cvD,
            cd = _cvE;
        if (S.phase === 'take') {
            const upNow = _cvC.set(0, 1, 0).applyQuaternion(_cqQ).clone();
            if (t < 0.5) {
                const s = cigEase(cigClamp((t - 0.12) / 0.36, 0, 1));
                cp.copy(_cvA).addScaledVector(upNow, -0.12 + 0.205 * s);
                cd.copy(upNow);
            } else {
                posPack(1, _cvB, _cqQ2);
                const up1 = _cvC.set(0, 1, 0).applyQuaternion(_cqQ2).clone(),
                    start = _cvB.clone().addScaledVector(up1, 0.085);
                const u = cigEase((t - 0.5) / 0.5);
                cp.copy(start).lerp(mouthP, u);
                cd.copy(up1).lerp(mouthD, u).normalize();
            }
        } else {
            const k = S.mouthK;
            cp.copy(holdP).lerp(mouthP, k);
            cd.copy(holdD).lerp(mouthD, k).normalize();
        }
        S.cigMesh.position.copy(cp);
        S.cigMesh.quaternion.setFromUnitVectors(_cqY0, cd);
        const tipY = cigUpdateCigParts(S.cigMesh, S.burn, S.lit, S.glow);
        tipW = cp.clone().addScaledVector(cd, tipY * CIG_SCALE);

        if (S.phase === 'light' && S.lighter && !S.borrow) {
            const kin = cigEase(cigClamp(t / 0.45, 0, 1)),
                kout = cigEase(cigClamp((t - 1.35) / 0.45, 0, 1)),
                k = kin * (1 - kout);
            const away = cigW(_cvB, P.lighterAway).clone();
            S.lighter.position.copy(away).lerp(tipW.clone().addScaledVector(_cvU, -0.006), k);
            cigQuatFrom(S.lighter.quaternion, [-0.2, 0, -1], [0.18 * (1 - k), 1, 0]);
            const fl = S.lighter.userData.flame;
            fl.visible = S.flicked && t < 1.3;
            if (fl.visible) {
                const f = 1 + 0.12 * Math.sin(performance.now() * 0.05) + 0.1 * Math.random();
                fl.scale.set(1 + 0.1 * Math.random(), f, 1);
            }
        }

        if (S.lit) {
            S.wispT -= delta;
            if (S.wispT <= 0) {
                S.wispT = S.phase === 'puff' ? 0.22 : 0.13;
                cigEmit(
                    tipW,
                    (Math.random() - 0.5) * 0.02,
                    0.1 + Math.random() * 0.05,
                    (Math.random() - 0.5) * 0.02,
                    0.03,
                    1.7,
                    0.22
                );
            }
        }
        // 煙を吐くのは口を離した時(cigHKey)とむせた時だけ。吸っている間は吐かない
        if (S.exhaleLeft > 0) {
            S.exhaleLeft -= delta;
            S.exAcc += delta;
            const o = P.mouthOut,
                strong = S.phase === 'cough' ? 1.6 : 1;
            while (S.exAcc > 0.045) {
                S.exAcc -= 0.045;
                cigW(_cvB, o);
                cigEmit(
                    _cvB,
                    _cvF.x * (0.5 + Math.random() * 0.2) * strong + _cvR.x * (Math.random() - 0.5) * 0.12 * strong,
                    0.12 + Math.random() * 0.08,
                    _cvF.z * (0.5 + Math.random() * 0.2) * strong + _cvR.z * (Math.random() - 0.5) * 0.12 * strong,
                    0.07 * strong,
                    2.2,
                    0.34
                );
            }
        } else S.exAcc = 0;
    }
}

// たばこ・飲み物の体モーション(三人称の自分と他プレイヤー)
// 状態はロビーの位置パケットの a に詰めて送る
//   bit0-2 たばこ段階(1取り出す 2火をつける 3持つ 4吸う) / bit3-5 燃え具合 / bit6-9 飲み物(番号+1) / bit10 空 / bit11 飲んでる / bit12-14 銘柄(番号+1)
var ACT_READY = false;
var ACT_POSE = {
    low: [-0.3, 0.25, -1.7, 0],
    chest: [-1.0, 0.35, -1.3, 0],
    mouth: [-1.35, 0.33, -1.2, 0],
    dLow: [-0.35, 0.22, -1.5, 0],
    sip: [-1.45, 0.4, -0.9, 0],
    offer: [-1.15, 0.12, -0.35, 0],
};
var ACT_SC = { cig: 2.6, pack: 2.2, lighter: 2.6, drink: 2.0 };
var ACT_PH = { take: 1, light: 2, hold: 3, puff: 4, cough: 5 };
var actOwners = new Set();
var actFlights = [];
var _acV = new THREE.Vector3(),
    _acF = new THREE.Vector3(),
    _acR = new THREE.Vector3(),
    _acU = new THREE.Vector3(0, 1, 0),
    _acO = new THREE.Vector3();
var _acH = new THREE.Vector3(),
    _acM = new THREE.Vector3(),
    _acP = new THREE.Vector3(),
    _acD = new THREE.Vector3(),
    _acT = new THREE.Vector3(),
    _acX = new THREE.Vector3();
var _acQ = new THREE.Quaternion(),
    _acY0 = new THREE.Vector3(0, 1, 0);

function localActCode() {
    if (gameMode !== 'lobby' || pvp.isDown || lbaArmed()) return 0;
    let a = 0;
    const S = cigSt,
        ph = ACT_PH[S.phase] || 0;
    if (S.brand && ph && !cigPen.active && !cigBanActive) {
        a |= ph | (Math.round(cigClamp(S.burn, 0, 1) * 7) << 3);
        const bi = CIG_BRANDS.indexOf(S.brand);
        if (bi >= 0) a |= (bi + 1) << 12;
        if (S.borrow && S.phase === 'light') a |= 1 << 17;
    } else if (S.brand && S.offer && S.phase === 'none' && !cigPen.active && !cigBanActive) {
        const bi = CIG_BRANDS.indexOf(S.brand);
        a |= 1 << 15;
        if (bi >= 0) a |= (bi + 1) << 12;
    }
    if (S.acceptT > 0) a |= 1 << 16;
    const D = lobbyDrink;
    if (D.item) {
        const di = LOBBY_VEND_MENU.indexOf(D.item);
        if (di >= 0) {
            a |= (((di + 1) & 15) << 6) | (((di + 1) >> 4) << 18);
            if (D.chug) a |= 1 << 19;
            if (D.empty) a |= 1 << 10;
            if (D.sipT >= 0) a |= 1 << 11;
        }
    }
    return a;
}

function actSipK(t) {
    if (t < 0) return 0;
    const s = Math.sin(Math.min(1, t / LOBBY_SIP_SEC) * Math.PI);
    return s * s * (3 - 2 * s);
}

// 毎フレームの状態(自分は今の値をそのまま、他人はパケットから組み立てて時間を進める)
function actTick(mesh, delta) {
    const d = mesh.userData;
    const A =
        d.act ||
        (d.act = {
            ph: 0,
            phT: 0,
            burn: 0,
            lit: false,
            glow: 0.3,
            mouth: 0,
            brand: 0,
            di: 0,
            empty: false,
            sipT: -1,
            sipBit: false,
            toss: false,
            cigHand: 0,
            drinkHand: -1,
        });
    if (mesh === player) {
        const S = cigSt,
            D = lobbyDrink;
        const ok = gameMode === 'lobby' && !pvp.isDown && !cigPen.active && !cigBanActive;
        A.ph = ok && S.brand ? ACT_PH[S.phase] || 0 : 0;
        A.phT = S.t;
        A.burn = S.burn;
        A.lit = S.lit;
        A.glow = S.glow;
        A.mouth = S.mouthK;
        A.brand = S.brand ? CIG_BRANDS.indexOf(S.brand) + 1 : 0;
        A.offer = !!(ok && S.offer && S.phase === 'none');
        A.borrow = !!S.borrow;
        A.di = gameMode === 'lobby' && !pvp.isDown && !lbaArmed() && D.item ? LOBBY_VEND_MENU.indexOf(D.item) + 1 : 0;
        A.empty = !!D.empty;
        A.sipT = D.sipT;
        A.toss = D.tossP >= 0;
    } else {
        const e = findRemoteEntryByMesh(mesh);
        const code =
            e && !e.tvData && e.remoteGameMode === 'lobby' && gameMode === 'lobby' && !e.isDown ? e.act | 0 : 0;
        const ph = code & 7;
        if (ph !== A.ph) {
            A.ph = ph;
            A.phT = 0;
        } else A.phT += delta;
        A.burn = ((code >> 3) & 7) / 7;
        A.brand = (code >> 12) & 7;
        A.offer = !!((code >> 15) & 1);
        A.borrow = !!((code >> 17) & 1);
        A.lit = ph >= 3 || (ph === 2 && A.phT >= 0.95);
        A.glow += ((ph === 4 ? 1 : 0.3) - A.glow) * Math.min(1, delta * 6);
        A.mouth += ((ph === 1 || ph === 2 || ph === 4 ? 1 : 0) - A.mouth) * Math.min(1, delta * 7);
        A.di = ((code >> 6) & 15) | (((code >> 18) & 1) << 4);
        if (A.di > LOBBY_VEND_MENU.length) A.di = 0;
        A.empty = !!((code >> 10) & 1);
        const sipBit = !!((code >> 11) & 1);
        if (sipBit && !A.sipBit && A.sipT < 0) A.sipT = 0;
        A.sipBit = sipBit;
        if ((code >> 19) & 1 && A.sipT < 0) A.sipT = 0;
        if (A.sipT >= 0) {
            A.sipT += delta;
            if ((code >> 19) & 1) A.sipT = Math.min(A.sipT, LOBBY_SIP_SEC * 0.5);
            if (A.sipT >= LOBBY_SIP_SEC) A.sipT = -1;
        }
        if (!A.di) A.sipT = -1;
        A.toss = false;
    }
    const offIdx = 1 - weaponHandIndex(d.heldGun),
        mainIdx = 1 - offIdx;
    A.cigHand = offIdx;
    A.drinkHand = A.ph > 0 ? (d.heldGun ? -1 : mainIdx) : offIdx;
    return A;
}

function actCigPose(A) {
    const P = ACT_POSE;
    if (A.ph === 5) {
        const j = Math.sin(A.phT * 34) * 0.09;
        return [P.mouth[0] + j, P.mouth[1], P.mouth[2] - j * 0.6, 0];
    }
    if (A.ph === 1) {
        if (A.phT < 0.5) return P.chest;
        return cigLerpA(P.chest, P.mouth, cigEase(cigClamp((A.phT - 0.5) / 0.5, 0, 1))).concat([0]);
    }
    if (A.ph === 2) return P.mouth;
    return cigLerpA(P.low, P.mouth, cigClamp(A.mouth, 0, 1)).concat([0]);
}

function unposeActArms(mesh) {
    const d = mesh.userData,
        o = d.actArmOfs;
    if (!o) return;
    for (let i = 0; i < 2; i++) {
        const v = o[i];
        d.armPivots[i].rotation.x -= v[0];
        d.armPivots[i].rotation.y -= v[1];
        d.armElbows[i].rotation.x -= v[2];
        d.armWrists[i].rotation.x -= v[3];
        v[0] = v[1] = v[2] = v[3] = 0;
    }
}
function poseActArms(mesh, delta) {
    if (!ACT_READY) return;
    const d = mesh.userData;
    if (!d.armPivots || !d.gunAttachPoints) return;
    const A = actTick(mesh, delta);
    const o =
        d.actArmOfs ||
        (d.actArmOfs = [
            [0, 0, 0, 0],
            [0, 0, 0, 0],
        ]);
    const hw = d.actHW || (d.actHW = [0, 0]),
        last = d.actTgt || (d.actTgt = [null, null]);
    const fp = mesh === player && !state.thirdPerson;
    const tg = [null, null];
    if (!fp) {
        if (A.ph > 0) tg[A.cigHand] = actCigPose(A);
        else if (A.offer) tg[A.cigHand] = ACT_POSE.offer.slice();
        if (A.di > 0 && A.drinkHand >= 0 && !A.toss && !tg[A.drinkHand]) {
            const k = actSipK(A.sipT);
            tg[A.drinkHand] = cigLerpA(ACT_POSE.dLow, ACT_POSE.sip, k).concat([0]);
        }
    }
    const rw = 1 - Math.max(0, Math.min(1, d.reactW || 0));
    for (let i = 0; i < 2; i++) {
        hw[i] = Math.max(0, Math.min(1, hw[i] + (tg[i] ? 6 : -4) * delta));
        if (tg[i]) {
            const t = tg[i];
            last[i] = [t[0], i === HAND_IDX_RIGHT ? t[1] : -t[1], t[2], t[3] || 0];
        }
        if (hw[i] <= 0.001 || !last[i]) continue;
        const T = last[i],
            ww = hw[i] * hw[i] * (3 - 2 * hw[i]) * rw,
            v = o[i];
        const piv = d.armPivots[i],
            elb = d.armElbows[i],
            wr = d.armWrists[i];
        v[0] = (T[0] - piv.rotation.x) * ww;
        v[1] = (T[1] - piv.rotation.y) * ww;
        v[2] = (T[2] - elb.rotation.x) * ww;
        v[3] = (T[3] - wr.rotation.x) * ww;
        piv.rotation.x += v[0];
        piv.rotation.y += v[1];
        elb.rotation.x += v[2];
        wr.rotation.x += v[3];
    }
}

function actRemoveProp(P, key) {
    if (P[key]) {
        if (P[key].parent) P[key].parent.remove(P[key]);
        P[key] = null;
    }
}
function actClearProps(mesh) {
    const P = mesh.userData.actProps;
    if (!P) return;
    actRemoveProp(P, 'cig');
    actRemoveProp(P, 'pack');
    actRemoveProp(P, 'lighter');
    actRemoveProp(P, 'drink');
    P.packBrand = 0;
    P.drinkId = 0;
    P.prevPh = 0;
    P.prevDi = 0;
    P.prevEmpty = false;
}
function actHideProps(P) {
    if (P.cig) P.cig.visible = false;
    if (P.pack) P.pack.visible = false;
    if (P.lighter) P.lighter.visible = false;
    if (P.drink) P.drink.visible = false;
}

// 口の位置(手の側に少し寄せる)
function actMouthPoint(d, hand, z, out) {
    return d.head.localToWorld(out.set(hand === HAND_IDX_RIGHT ? -0.06 : 0.06, -0.13, z));
}

function actPropsFor(mesh, show, delta, isLocal) {
    const d = mesh.userData;
    if (!d || !d.gunAttachPoints || !d.head) return;
    const P =
        d.actProps ||
        (d.actProps = {
            cig: null,
            pack: null,
            packBrand: 0,
            lighter: null,
            drink: null,
            drinkId: 0,
            prevPh: 0,
            prevDi: 0,
            prevEmpty: false,
            wisp: 0,
            puffT: 0,
            exNext: 1.4,
            exLeft: 0,
            exAcc: 0,
        });
    const A = d.act;
    actOwners.add(mesh);
    if (!show || !A) {
        actHideProps(P);
        P.prevPh = 0;
        P.prevDi = 0;
        P.prevEmpty = false;
        P.exLeft = 0;
        return;
    }
    mesh.updateMatrixWorld(true);
    mesh.getWorldQuaternion(_acQ);
    _acF.set(0, 0, 1).applyQuaternion(_acQ);
    _acF.y = 0;
    if (_acF.lengthSq() < 1e-6) _acF.set(0, 0, 1);
    _acF.normalize();
    _acR.set(-_acF.z, 0, _acF.x);

    // たばこ
    if (!isLocal && P.prevPh >= 2 && A.ph === 0 && P.cig) {
        cigSt.butts.push({ mesh: P.cig, vy: 0.5, t: 0 });
        P.cig = null;
    }
    if (A.ph > 0) {
        const hi = A.cigHand,
            out = hi === HAND_IDX_RIGHT ? 1 : -1;
        _acO.copy(_acR).multiplyScalar(out);
        d.gunAttachPoints[hi].getWorldPosition(_acH);
        if (!P.cig) {
            P.cig = cigBuildCigMesh();
            P.cig.scale.setScalar(ACT_SC.cig);
            lobbyGroup.add(P.cig);
        }
        const t = A.phT;
        // 箱
        const packOn = A.ph === 1 && t < 0.55 && A.brand > 0;
        if (packOn) {
            if (!P.pack || P.packBrand !== A.brand) {
                actRemoveProp(P, 'pack');
                const b = CIG_BRANDS[A.brand - 1];
                if (b) {
                    P.pack = cigBuildPackMesh(b);
                    P.pack.scale.setScalar(ACT_SC.pack);
                    lobbyGroup.add(P.pack);
                    P.packBrand = A.brand;
                }
            }
            if (P.pack) {
                P.pack.visible = true;
                P.pack.position.copy(_acH).addScaledVector(_acU, 0.06).addScaledVector(_acF, 0.03);
                P.pack.quaternion.copy(_acQ);
            }
        } else if (P.pack) P.pack.visible = false;

        let cigVis = true;
        if (A.ph === 1 && t < 0.5) {
            const s = cigEase(cigClamp((t - 0.12) / 0.36, 0, 1));
            cigVis = t >= 0.12;
            _acP.copy(_acH)
                .addScaledVector(_acU, 0.06 - 0.09 + 0.17 * s)
                .addScaledVector(_acF, 0.03);
            _acD.copy(_acU);
        } else {
            const m = A.ph === 1 ? cigEase(cigClamp((t - 0.5) / 0.5, 0, 1)) : A.ph === 2 ? 1 : cigClamp(A.mouth, 0, 1);
            _acP.copy(_acH).addScaledVector(_acF, 0.05).addScaledVector(_acU, 0.03);
            _acD.copy(_acF).multiplyScalar(0.75).addScaledVector(_acU, 0.55).addScaledVector(_acO, -0.25).normalize();
            actMouthPoint(d, hi, 0.45, _acM);
            _acT.copy(_acF).addScaledVector(_acU, -0.12).addScaledVector(_acO, 0.3).normalize();
            _acP.lerp(_acM, m);
            _acD.lerp(_acT, m).normalize();
        }
        P.cig.visible = cigVis;
        P.cig.position.copy(_acP);
        P.cig.quaternion.setFromUnitVectors(_acY0, _acD);
        const tipY = cigUpdateCigParts(P.cig, A.burn, A.lit, A.glow);
        _acX.copy(_acP).addScaledVector(_acD, tipY * ACT_SC.cig);

        // ライター(火を借りる時は出さない)
        if (A.ph === 2 && !A.borrow) {
            if (!P.lighter) {
                P.lighter = cigBuildLighter();
                P.lighter.scale.setScalar(ACT_SC.lighter);
                lobbyGroup.add(P.lighter);
            }
            const kin = cigEase(cigClamp(t / 0.45, 0, 1)),
                kout = cigEase(cigClamp((t - 1.35) / 0.45, 0, 1)),
                k = kin * (1 - kout);
            _acT.copy(_acM).addScaledVector(_acF, 0.2).addScaledVector(_acU, -0.4).addScaledVector(_acO, -0.15);
            P.lighter.visible = k > 0.02;
            P.lighter.position.copy(_acT).lerp(_acV.copy(_acX).addScaledVector(_acU, -0.015), k);
            P.lighter.quaternion.copy(_acQ);
            const fl = P.lighter.userData.flame;
            fl.visible = t >= 0.45 && t < 1.3;
            if (fl.visible) {
                const f = 1 + 0.12 * Math.sin(performance.now() * 0.05) + 0.1 * Math.random();
                fl.scale.set(1 + 0.1 * Math.random(), f, 1);
            }
        } else if (P.lighter) P.lighter.visible = false;

        // 煙(吐くのは口を離した時とむせた時だけ)
        const near = camera.position.distanceToSquared(_acX) < 30 * 30;
        if (P.prevPh === 4 && A.ph === 3) {
            P.exLeft = cigClamp(P.puffT * 0.45, 0.45, 1.6);
            P.exAcc = 0;
        } else if (P.prevPh !== 5 && A.ph === 5) {
            P.exLeft = 1.3;
            P.exAcc = 0;
        }
        if (A.lit && cigVis && near) {
            P.wisp -= delta;
            if (P.wisp <= 0) {
                P.wisp = A.ph === 4 ? 0.22 : 0.13;
                cigEmit(
                    _acX,
                    (Math.random() - 0.5) * 0.02,
                    0.1 + Math.random() * 0.05,
                    (Math.random() - 0.5) * 0.02,
                    0.04,
                    1.8,
                    0.22
                );
            }
        }
        if (A.ph === 4) P.puffT += delta;
        else P.puffT = 0;
        if (P.exLeft > 0) {
            P.exLeft -= delta;
            P.exAcc += delta;
            actMouthPoint(d, hi, 0.5, _acM);
            const st = A.ph === 5 ? 1.6 : 1;
            while (P.exAcc > 0.05) {
                P.exAcc -= 0.05;
                if (near)
                    cigEmit(
                        _acM,
                        (_acF.x * (0.5 + Math.random() * 0.2) + _acR.x * (Math.random() - 0.5) * 0.12) * st,
                        0.1 + Math.random() * 0.08,
                        (_acF.z * (0.5 + Math.random() * 0.2) + _acR.z * (Math.random() - 0.5) * 0.12) * st,
                        0.09 * st,
                        2.2,
                        0.34
                    );
            }
        } else P.exAcc = 0;

        // 自分の手元のたばこ(吸い殻を落とす処理用)を体の位置に合わせておく
        if (isLocal && cigSt.cigMesh) {
            cigSt.cigMesh.position.copy(P.cig.position);
            cigSt.cigMesh.quaternion.copy(P.cig.quaternion);
            cigSt.cigMesh.scale.setScalar(ACT_SC.cig);
            cigUpdateCigParts(cigSt.cigMesh, A.burn, A.lit, A.glow);
        }
    } else {
        if (P.cig) {
            if (isLocal) actRemoveProp(P, 'cig');
            else P.cig.visible = false;
        }
        if (A.offer && A.brand > 0) {
            // お裾分け: 箱を前に差し出す
            const hi = A.cigHand;
            d.gunAttachPoints[hi].getWorldPosition(_acH);
            if (!P.pack || P.packBrand !== A.brand) {
                actRemoveProp(P, 'pack');
                const b = CIG_BRANDS[A.brand - 1];
                if (b) {
                    P.pack = cigBuildPackMesh(b);
                    P.pack.scale.setScalar(ACT_SC.pack);
                    lobbyGroup.add(P.pack);
                    P.packBrand = A.brand;
                }
            }
            if (P.pack) {
                P.pack.visible = true;
                P.pack.position.copy(_acH).addScaledVector(_acU, 0.05).addScaledVector(_acF, 0.12);
                P.pack.quaternion.copy(_acQ);
            }
        } else if (P.pack) P.pack.visible = false;
        if (P.lighter) P.lighter.visible = false;
        P.exLeft = 0;
        P.puffT = 0;
        P.exNext = 1.4;
    }
    P.prevPh = A.ph;

    // 飲み物
    if (!isLocal && P.prevDi > 0 && A.di === 0 && P.drink) {
        let best = null,
            bd = 3.0;
        for (const b of lobbyBins) {
            if (b.y) continue;
            const dd = Math.hypot(b.x - mesh.position.x, b.z - mesh.position.z);
            if (dd < bd) {
                bd = dd;
                best = b;
            }
        }
        if (best && P.prevEmpty) {
            actFlights.push({
                mesh: P.drink,
                from: P.drink.position.clone(),
                to: new THREE.Vector3(best.x, 0.95, best.z),
                t: 0,
            });
            P.drink = null;
            P.drinkId = 0;
        } else actRemoveProp(P, 'drink');
    }
    if (A.di > 0 && A.drinkHand >= 0 && !A.toss) {
        if (!P.drink || P.drinkId !== A.di) {
            actRemoveProp(P, 'drink');
            const it = LOBBY_VEND_MENU[A.di - 1];
            if (it) {
                P.drink = lobbyDrinkBuildMesh(it);
                P.drink.scale.setScalar(ACT_SC.drink);
                lobbyGroup.add(P.drink);
                P.drinkId = A.di;
            }
        }
        if (P.drink) {
            const hi = A.drinkHand,
                H = (P.drink.userData.h || 0.18) * ACT_SC.drink;
            d.gunAttachPoints[hi].getWorldPosition(_acH);
            const k = actSipK(A.sipT),
                tilt = k * 1.45;
            _acP.copy(_acH)
                .addScaledVector(_acU, H * 0.28)
                .addScaledVector(_acF, 0.02);
            _acD.copy(_acU).multiplyScalar(Math.cos(tilt)).addScaledVector(_acF, -Math.sin(tilt)).normalize();
            actMouthPoint(d, hi, 0.47, _acM)
                .addScaledVector(_acF, 0.03)
                .addScaledVector(_acD, -H * 0.5);
            _acP.lerp(_acM, k);
            P.drink.visible = true;
            P.drink.position.copy(_acP);
            P.drink.quaternion.setFromUnitVectors(_acY0, _acD);
            if (isLocal && lobbyDrink.mesh) {
                lobbyDrink.mesh.position.copy(_acP);
                lobbyDrink.mesh.quaternion.copy(P.drink.quaternion);
                lobbyDrink.mesh.scale.setScalar(ACT_SC.drink);
            }
        }
    } else if (P.drink) {
        if (isLocal) {
            actRemoveProp(P, 'drink');
            P.drinkId = 0;
        } else P.drink.visible = false;
    }
    P.prevDi = A.di;
    P.prevEmpty = A.empty;
}
