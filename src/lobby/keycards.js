function hqActFire(a) {
    const me = a.id === localPlayerId,
        pos = hqSpotPos(a.spot);
    hqLed(a.spot, a.ok ? 1 : -1);
    if (a.spot === 0) {
        secCardShow(a.ok);
        if (me && !a.ok) lobbyDrinkToast('このカードでは入れません');
        return;
    }
    if (a.kind === 'rem') {
        hqSnd('pull', pos);
        if (hq.slot && hq.slot.by === a.id) hq.slot = null;
        if (me && sec.paOpen) secClosePa();
        return;
    }
    if (a.kind === 'pull') {
        if (a.ok) dpFire(a.spot, 0);
        return;
    }
    hqSnd(a.kind === 'ins' ? 'push' : '', pos);
    hqSnd(a.ok ? 'ok' : 'deny', pos);
    if (!a.ok) {
        if (me)
            lobbyDrinkToast(
                (a.cd === 1 ? 'ミニ管理者の' : a.cd === 3 ? 'モデレーター' : 'ビジター') + 'キーカードでは使えません'
            );
        return;
    }
    if (a.kind === 'ins') {
        hq.slot = { by: a.id, t: 0 };
        return;
    }
    if (a.spot >= 3 && a.spot <= 5) lftPress('call', a.spot === 3 ? 1 : a.spot === 4 ? 0 : 2);
    else if (a.spot === 6) {
        lft.unlock = 12;
        if (a.go >= 0) lftPress('go', a.go);
    } else if (a.spot === 7) hq.rd.hold = 4;
    else if (a.spot >= 8) dpFire(a.spot, a.go);
}
function hqActsTick(delta) {
    for (const a of hq.acts) {
        a.t += delta;
        const A = HQ_ACT[a.kind];
        if (!a.fired && a.t >= A.ev) {
            a.fired = true;
            hqActFire(a);
        }
    }
    if (hq.acts.length)
        hq.acts = hq.acts.filter((a) => {
            if (a.t < HQ_ACT[a.kind].d && a.mesh.parent) return true;
            hqActEnd(a);
            return false;
        });
}
function hqSpotPos(i) {
    const s = HQ_SPOT[i];
    return { x: s[0], y: s[1] + (i === 6 ? lft.y : i === 10 ? dp.lift.y : i === 15 ? ark.lift.y : 0), z: s[2] };
}
function hqLed(i, v) {
    const l = hq.led[i];
    if (l) {
        l.v = v;
        l.t = v > 0 ? 1.6 : 1.1;
    }
}
const _hqK = {
    M: new THREE.Matrix4(),
    I: new THREE.Matrix4(),
    T: new THREE.Matrix4(),
    T2: new THREE.Matrix4(),
    a: new THREE.Vector3(),
    b: new THREE.Vector3(),
    c: new THREE.Vector3(),
    d: new THREE.Vector3(),
    n: new THREE.Vector3(),
    s: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    q2: new THREE.Quaternion(),
    H: { p: new THREE.Vector3(), q: new THREE.Quaternion() },
};
function unposeHq(mesh) {
    // 前のコマで動かした腕を元へ戻す
    const o = mesh.userData.hqOld;
    if (!o) return;
    const d = mesh.userData,
        i = o.i;
    mesh.userData.hqOld = null;
    d.armPivots[i].quaternion.copy(o.q[0]);
    d.armElbows[i].quaternion.copy(o.q[1]);
    d.armWrists[i].quaternion.copy(o.q[2]);
    d.armElbows[i].position.y = o.y[0];
    d.armWrists[i].position.y = o.y[1];
    const ua = d.upperArmMeshes[i],
        la = d.lowerArmMeshes[i];
    ua.scale.y = o.y[2];
    la.scale.y = o.y[3];
    ua.position.y = o.y[4];
    la.position.y = o.y[5];
}
function poseHq(mesh) {
    // 腕1本を読み取り機・差し口へ伸ばす。元の姿勢から始めて、元の姿勢へ戻る
    const a = mesh.userData.hqA,
        d = mesh.userData;
    if (!a || !d.armPivots || !d.aimPitchPivot) return;
    const k = _hqK,
        A = HQ_ACT[a.kind],
        S = HQ_SPOT[a.spot],
        P = hqSpotPos(a.spot),
        t = a.t,
        ss = (u) => {
            u = Math.max(0, Math.min(1, u));
            return u * u * (3 - 2 * u);
        };
    const i = d.heldGun ? 1 - weaponHandIndex(d.heldGun) : 0,
        w = ss(t / A.a) * (1 - ss((t - A.b) / (A.d - A.b)));
    if (w <= 0.001) {
        a.card.visible = false;
        return;
    }
    const piv = d.armPivots[i],
        elb = d.armElbows[i],
        wr = d.armWrists[i],
        ua = d.upperArmMeshes[i],
        la = d.lowerArmMeshes[i];
    mesh.userData.hqOld = {
        i: i,
        q: [piv.quaternion.clone(), elb.quaternion.clone(), wr.quaternion.clone()],
        y: [elb.position.y, wr.position.y, ua.scale.y, la.scale.y, ua.position.y, la.position.y],
    };
    d.aimPitchPivot.updateWorldMatrix(true, false);
    piv.updateWorldMatrix(false, true);
    k.I.copy(d.aimPitchPivot.matrixWorld).invert();
    // 手とカードの場所(世界)
    let lift = 0,
        inHand = true;
    const n = k.n.set(S[3][0], S[3][1], S[3][2]),
        flat = a.kind !== 'tap',
        side = i === 0 ? -1 : 1;
    if (a.kind === 'ins') {
        lift = 0.17 * (1 - ss((t - 0.4) / 0.22));
        if (a.fired) {
            if (a.ok) {
                inHand = false;
                lift = 0.13 * ss((t - 0.7) / 0.25);
            } else lift = 0.17 * ss((t - 0.86) / 0.18);
        }
    } else if (a.kind === 'rem') {
        inHand = a.fired;
        lift = a.fired ? 0.2 * ss((t - 0.48) / 0.28) : 0.12 * (1 - ss((t - 0.2) / 0.22));
    }
    const cp = k.a.set(P.x, P.y, P.z),
        dir = k.d,
        wide = k.b; // cp=カードの真ん中
    if (flat) {
        cp.y += 0.028 + lift;
        dir.set(side * 0.72, -0.42, -0.55);
        wide.set(0, -0.8, 0.6);
        k.c.copy(cp);
        k.c.y += 0.045;
        k.c.z += 0.03;
        k.c.x -= side * 0.105;
    } else {
        const near =
            0.035 +
            0.05 * (1 - ss((t - 0.28) / 0.14)) +
            0.05 * ss((t - 0.62) / 0.12) +
            (t > 0.4 && t < 0.62 ? 0.004 * Math.sin(t * 60) : 0);
        cp.addScaledVector(n, near);
        dir.copy(n).multiplyScalar(-0.86);
        dir.y += 0.34;
        wide.set(0, 1, 0);
        k.c.copy(cp).addScaledVector(n, 0.065);
        k.c.y -= 0.075;
    }
    if (a.kind === 'pull') {
        inHand = false;
        k.c.set(P.x, P.y - 0.02, P.z).addScaledVector(n, 0.05 + 0.13 * ss((t - 0.7) / 0.26));
        dir.copy(n).multiplyScalar(-0.95);
        dir.y += 0.25;
        wide.set(side, 0.2, 0);
    } // 手を当てて、手前へ引く
    // 今の手の場所から、狙いの場所へ
    d.gunAttachPoints[i].getWorldPosition(k.s);
    const HP = k.H.p.copy(k.s).lerp(k.c, w);
    dir.normalize();
    const Y = dir.negate(),
        Z = wide.addScaledVector(Y, -wide.dot(Y)).normalize(),
        X = k.s.crossVectors(Y, Z);
    k.q.setFromRotationMatrix(k.T.makeBasis(X, Y, Z));
    d.gunAttachPoints[i].parent.getWorldQuaternion(k.q2);
    k.q2.slerp(k.q, w);
    k.H.q.copy(k.q2);
    const off = k.T2.compose(k.c, k.q, k.s.set(1, 1, 1)).invert(); // 手から見たカードの置き方
    // カード: 手に付いて動く
    const cq = flat ? k.q.set(0, 0, 0, 1) : k.q.setFromUnitVectors(k.s.set(0, 0, 1), n);
    if (flat) cq.setFromAxisAngle(k.s.set(0, 0, 1), Math.PI / 2);
    a.card.visible = inHand && mesh.visible !== false;
    if (inHand) {
        off.multiply(k.T.compose(cp, cq, k.s.set(1, 1, 1)));
        k.M.compose(HP, k.q2, k.s.set(1, 1, 1))
            .multiply(off)
            .decompose(a.card.position, a.card.quaternion, k.s);
    }
    // 肩から見た場所へ直してIK
    k.H.p.applyMatrix4(k.I);
    d.aimPitchPivot.getWorldQuaternion(k.q);
    k.H.q.premultiply(k.q.invert());
    chtArm(d, i, k.H);
}

// ---- 音 ----
function hqSnd(kind, pos, vol) {
    if (!kind) return;
    const p = player.position,
        k = (vol || 1) * (pos ? Math.max(0, 1 - Math.hypot(p.x - pos.x, (p.y - pos.y) * 1.5, p.z - pos.z) / 15) : 1);
    if (k <= 0.02) return;
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime,
            out = gunAudio.destination;
        const tone = (type, f0, f1, t0, dur, v) => {
            const o = ctx.createOscillator(),
                g = ctx.createGain();
            o.type = type;
            o.frequency.setValueAtTime(f0, now + t0);
            o.frequency.exponentialRampToValueAtTime(f1, now + t0 + dur);
            g.gain.setValueAtTime(0.0001, now + t0);
            g.gain.linearRampToValueAtTime(v * k, now + t0 + 0.008);
            g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
            o.connect(g);
            g.connect(out);
            o.start(now + t0);
            o.stop(now + t0 + dur + 0.02);
        };
        const noise = (f, q, t0, dur, v, type) => {
            const n = Math.floor(ctx.sampleRate * dur),
                b = ctx.createBuffer(1, n, ctx.sampleRate),
                a = b.getChannelData(0);
            for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.6);
            const s = ctx.createBufferSource(),
                fl = ctx.createBiquadFilter(),
                g = ctx.createGain();
            s.buffer = b;
            fl.type = type || 'bandpass';
            fl.frequency.value = f;
            fl.Q.value = q;
            g.gain.value = v * k;
            s.connect(fl);
            fl.connect(g);
            g.connect(out);
            s.start(now + t0);
        };
        if (kind === 'ok') {
            tone('sine', 1568, 1568, 0, 0.1, 0.11);
            tone('sine', 2093, 2093, 0.1, 0.2, 0.11);
        } else if (kind === 'deny') {
            tone('square', 190, 180, 0, 0.17, 0.08);
            tone('square', 185, 165, 0.22, 0.27, 0.08);
        } else if (kind === 'push') {
            noise(2600, 1.2, 0, 0.09, 0.3);
            noise(900, 2, 0.05, 0.05, 0.5);
            tone('triangle', 260, 140, 0.05, 0.06, 0.2);
        } else if (kind === 'pull') {
            noise(3200, 1.2, 0, 0.12, 0.25);
            tone('triangle', 420, 700, 0.02, 0.07, 0.1);
        } else if (kind === 'btn') {
            tone('square', 1500, 1500, 0, 0.035, 0.04);
            tone('sine', 1046, 1046, 0.02, 0.12, 0.07);
        } else if (kind === 'ding') {
            tone('sine', 1318, 1318, 0, 0.9, 0.13);
            tone('sine', 2637, 2637, 0, 0.5, 0.035);
            tone('sine', 1046, 1046, 0.32, 1.2, 0.13);
        } else if (kind === 'door') {
            noise(520, 1.0, 0, 1.0, 0.16);
            tone('sine', 95, 45, 0.98, 0.18, 0.16);
        } else if (kind === 'slide') {
            noise(800, 0.8, 0, 0.42, 0.16);
            tone('triangle', 90, 48, 0.36, 0.12, 0.16);
        } else if (kind === 'lever') {
            noise(1500, 1.5, 0, 0.06, 0.7);
            tone('triangle', 180, 70, 0.02, 0.12, 0.35);
        } else if (kind === 'chain') {
            for (let i = 0; i < 9; i++) {
                const t = i * 0.055 + Math.random() * 0.03;
                noise(3800 + Math.random() * 2600, 5, t, 0.05, 0.42 * (1 - i / 12));
                tone('triangle', 1900 + Math.random() * 1500, 1500, t, 0.06, 0.035);
            }
            tone('triangle', 150, 82, 0, 0.13, 0.34);
            noise(420, 1.4, 0, 0.09, 0.7);
            tone('triangle', 140, 78, 0.19, 0.12, 0.24);
        } else if (kind === 'bank') {
            noise(1200, 0.8, 0, 0.1, 0.8);
            tone('triangle', 110, 38, 0, 0.35, 0.5);
            noise(300, 0.7, 0.05, 1.4, 0.16, 'lowpass');
            tone('sawtooth', 120, 120, 0.02, 0.1, 0.05);
            tone('sawtooth', 120, 120, 0.17, 0.05, 0.05);
        } else if (kind === 'hum') {
            const T = lft.sec,
                o = ctx.createOscillator(),
                o2 = ctx.createOscillator(),
                f = ctx.createBiquadFilter(),
                g = ctx.createGain();
            o.type = 'sawtooth';
            o2.type = 'sine';
            for (const [q, a, b] of [
                [o, 34, 55],
                [o2, 82, 131],
            ]) {
                q.frequency.setValueAtTime(a, now);
                q.frequency.linearRampToValueAtTime(b, now + T * 0.2);
                q.frequency.setValueAtTime(b, now + T * 0.8);
                q.frequency.linearRampToValueAtTime(a, now + T);
            }
            f.type = 'lowpass';
            f.frequency.value = 190;
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.13 * k, now + 0.9);
            g.gain.setValueAtTime(0.13 * k, now + T - 0.9);
            g.gain.linearRampToValueAtTime(0.0001, now + T);
            o.connect(f);
            o2.connect(f);
            f.connect(g);
            g.connect(out);
            for (const q of [o, o2]) {
                q.start(now);
                q.stop(now + T + 0.05);
            }
            lft.hum = g;
        } else if (kind === 'a1') tone('square', 880, 220, 0, 0.07, 0.03);
        else if (kind === 'a2') {
            noise(700, 0.7, 0, 0.2, 0.2);
            tone('square', 220, 60, 0, 0.18, 0.05);
        } else if (kind === 'a3') {
            tone('square', 660, 660, 0, 0.07, 0.04);
            tone('square', 990, 990, 0.07, 0.1, 0.04);
        } else if (kind === 'a4') tone('square', 440, 440, 0, 0.04, 0.03);
        else if (kind === 'a5') {
            tone('square', 392, 380, 0, 0.16, 0.05);
            tone('square', 311, 300, 0.17, 0.16, 0.05);
            tone('square', 233, 150, 0.34, 0.4, 0.05);
        }
    } catch (e) {}
}
// 放送のチャイム: 用意した音(始まり)と、その逆再生(終わり)。読めない時は今までの合成音
function paChime(at, down) {
    const b = sfxBuf.pa_chime;
    if (!b) {
        secChime(at, down);
        return;
    }
    try {
        const c = gunAudio.ctx,
            s = c.createBufferSource(),
            g = c.createGain();
        if (down) {
            if (!paChime.rev || paChime.src !== b) {
                const r = c.createBuffer(b.numberOfChannels, b.length, b.sampleRate);
                for (let k = 0; k < b.numberOfChannels; k++) {
                    const x = b.getChannelData(k),
                        y = r.getChannelData(k);
                    for (let i = 0, n = x.length; i < n; i++) y[i] = x[n - 1 - i];
                }
                paChime.rev = r;
                paChime.src = b;
            }
            s.buffer = paChime.rev;
        } else s.buffer = b;
        g.gain.value = SFX_VOL.pa_chime;
        s.connect(g);
        g.connect(secHornIn());
        s.start(at);
        window.__sfxLog && window.__sfxLog.push(['pa_chime', down ? 'rev' : 'fwd']);
    } catch (e) {
        secChime(at, down);
    }
}
// ---- 形を組み立てる ----
function hqAdd(par, geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.userData.noMerge = true;
    m.raycast = () => {};
    par.add(m);
    return m;
}
