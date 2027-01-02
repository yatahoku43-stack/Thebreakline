function cmrSay(t) {
    trnSay(t);
    trn.sayH = true;
}

function trnHold(l, t) {
    if (cmr.al !== 2 || !cmr.alT) return t;
    const c = ST.cyc,
        e = Math.max(0, fsvNow() / 1000 - cmr.alT),
        a = (((t - e) % c) + c) % c,
        lim = a < ST.ride + 10 ? ST.ride + 10 : a < c - 10 ? c - 10 : c + ST.ride + 10;
    return Math.min(a + e, lim) % c;
}

function cmrTint() {
    const C = cmr,
        t = ark.t,
        k = (n, v, s) => {
            C[n] = (C[n] || 0) + (v - (C[n] || 0)) * Math.min(1, C.dt * s);
            return C[n];
        },
        y = k('ky', C.al === 1 ? 1 : 0, 2.5),
        d = k('kd', C.dark ? 1 : 0, 6),
        p = k('kp', C.pvT ? 1 : 0, 1.4),
        c = arkMat().color;
    c.r *= 1 + 0.06 * y;
    c.g *= 1 - 0.2 * y;
    c.b *= 1 - 0.52 * y;
    const U = C.uL.value,
        Q = CMR_LT[C.lt] || CMR_LT[0],
        w = C.lt === 6,
        e = Math.min(1, C.dt * 2.2),
        f = (i) => (w ? 3.0 + 3.0 * Math.cos(t * 0.55 - i * 2.094) : Q[i]);
    U.x += (f(0) - U.x) * e;
    U.y += (f(1) - U.y) * e;
    U.z += (f(2) - U.z) * e;
    C.lq = Math.max(-0.5, Math.min(1, ((U.x + U.y + U.z) / 3 - 1) / 3.6));
    if (C.lamp) {
        const v = C.lt && C.lt !== 5 ? 1 - d : 0;
        C.lk = (C.lk || 0) + (v - (C.lk || 0)) * e;
        const k2 = C.lk / Math.max(U.x, U.y, U.z, 1);
        C.lamp.visible = C.lk > 0.02;
        C.lamp.material.color.setRGB(
            0.25 * C.lk + U.x * k2 * 0.75,
            0.25 * C.lk + U.y * k2 * 0.75,
            0.25 * C.lk + U.z * k2 * 0.75
        );
    }
    const m = (1 - 0.8 * d * (0.92 + 0.08 * Math.sin(t * 9))) * (1 - 0.55 * p);
    c.multiplyScalar(m);
    if (ark.haloMat) ark.haloMat.uniforms.k.value *= m;
}
const CMR_PV = 41;
function cmrSign(n) {
    const { k, c, t } = cmr.pv,
        W = c.width,
        H = c.height,
        d = new Date(fsvNow() + 9 * 3600e3),
        p2 = (v) => String(v).padStart(2, '0'),
        T = (s, y, f, col) => {
            k.font = '900 ' + f + 'px sans-serif';
            k.fillStyle = col;
            k.fillText(s, W / 2, y, W - 70);
        };
    k.globalAlpha = 1;
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    const g = k.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1524');
    g.addColorStop(1, '#050a12');
    k.fillStyle = g;
    k.fillRect(0, 0, W, H);
    k.fillStyle = '#ff8a3a';
    k.fillRect(0, 0, W, 8);
    k.fillRect(0, H - 8, W, 8);
    if (n === 1) arkLogo(k, 'word', W / 2, H / 2, 118, '#f2f7ff');
    else if (n === 2) {
        T(p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + ':' + p2(d.getUTCSeconds()), H * 0.5, 190, '#eaf4ff');
        T(d.getUTCFullYear() + '年 ' + (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日', H * 0.8, 46, '#ff9a55');
    } else {
        const P = arkPeople()
            .filter((q) => q[0].y < -20)
            .map((q) => q[1].slice(0, 14));
        arkLogo(k, 'word', W / 2, H * 0.16, 44, '#ff9a55');
        T('ようこそ', H * 0.38, 104, '#f2f7ff');
        P.slice(0, 4).forEach((q, i) => T(q + ' さん', H * (P.length > 2 ? 0.58 : 0.66) + i * 58, 52, '#bfe0ff'));
    }
    t.needsUpdate = true;
}

function cmrConf(dt, hall) {
    const u = cmr.cf ? fsvNow() / 1000 - cmr.cf : 99,
        on = hall && u >= 0 && u < 12;
    let m = cmr.cfM;
    if (!on) {
        if (m) m.visible = false;
        return;
    }
    const N = 420;
    if (!m) {
        const c = new THREE.Color(),
            q = new THREE.PlaneGeometry(0.09, 0.14);
        m = cmr.cfM = new THREE.InstancedMesh(q, hqMat({ side: THREE.DoubleSide, fog: false }), N);
        for (let i = 0; i < N; i++)
            m.setColorAt(i, c.set(['#ff8a3a', '#ffd24a', '#5fe0ff', '#ff5f8a', '#7ee08a', '#f4f4f4'][i % 6]));
        m.userData.noMerge = m.userData.noCull = m.userData.hqKeep = true;
        m.frustumCulled = false;
        m.raycast = () => {};
        lobbyGroup.add(m);
    }
    m.visible = true;
    for (let i = 0; i < N; i++) {
        const a = arkRnd(i, 1, 9),
            b = arkRnd(i, 2, 9),
            s = 1.5 + arkRnd(i, 3, 9) * 1.1,
            z = 130.5 + b * 46,
            f = cmrH(z),
            y = Math.max(f + 0.03, 11 + arkRnd(i, 4, 9) * 5 - Math.max(0, u - a * 2.5) * s);
        const r = y > f + 0.04 ? u * (2 + a * 3) + i : i;
        crwRT(
            _cA,
            AK.x - 24 + a * 48 + Math.sin(u * 1.4 + i) * 0.4,
            AK.y1 + y,
            z + Math.cos(u * 1.1 + i) * 0.3,
            y > f + 0.04 ? r : -CRW_H,
            r * 0.6,
            0
        );
        if (u > 11) _cA.scale(_cV.set(12 - u, 12 - u, 1));
        m.setMatrixAt(i, _cA);
    }
    m.instanceMatrix.needsUpdate = true;
}

function cmrPvDraw(t) {
    const { k, c } = cmr.pv,
        W = c.width,
        H = c.height,
        E = (a, b) => {
            const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
            return u * u * (3 - 2 * u);
        },
        F = (a, b) => E(a, a + 0.6) * (1 - E(b - 0.6, b)),
        T = (s, x, y, f, col, al) => {
            k.font = '900 ' + f + 'px sans-serif';
            k.fillStyle = col;
            k.textAlign = al || 'center';
            k.textBaseline = 'middle';
            k.fillText(s, x, y, W - 60);
        };
    k.globalAlpha = 1;
    k.fillStyle = '#04070c';
    k.fillRect(0, 0, W, H);
    const sc = (a, b, fn) => {
        if (t >= a && t < b) {
            k.save();
            k.globalAlpha = F(a, b);
            fn(t - a, (t - a) / (b - a));
            k.restore();
        }
    };
    sc(0, 5, (q) => {
        T('地上の、ずっと下。', W / 2, H / 2, 54, '#cfe2f6');
        k.fillStyle = '#ff8a3a';
        k.fillRect(W / 2 - 180 * E(1, 3), H / 2 + 56, 360 * E(1, 3), 4);
    });
    sc(5, 12, (q, u) => {
        for (let i = 0; i < 16; i++) {
            const z = (i / 16 + q * 0.22) % 1,
                s = Math.pow(z, 2.4) * 1.5 + 0.02;
            k.strokeStyle = 'rgba(120,200,255,' + (0.12 + z * 0.6) + ')';
            k.lineWidth = 1 + z * 9;
            k.strokeRect(W / 2 - (W * s) / 2, H / 2 - (H * s) / 2, W * s, H * s);
        }
        T('毎日、止まらない電車が', W / 2, H * 0.8, 40, '#fff');
    });
    sc(12, 19, (q) => {
        for (let i = 0; i < 60; i++) {
            const x = (i % 12) * 80 + 8,
                y = Math.floor(i / 12) * 84 + 24,
                n = arkRnd(i, 2, 5),
                on = q * 12 > i;
            k.fillStyle = on ? (n > 0.8 ? '#ff8a3a' : n > 0.4 ? '#2f6fa8' : '#1a3b5c') : '#0b1420';
            k.fillRect(x, y, 66, 62);
            if (on) {
                k.fillStyle = 'rgba(255,255,255,.35)';
                k.fillRect(x + 8, y + 46 - n * 26, 50 * ((q * 0.6 + n) % 1), 5);
            }
        }
        T('すべての試合を見守る', W / 2, H * 0.9, 44, '#fff');
    });
    sc(19, 26, (q) => {
        k.fillStyle = '#122338';
        k.fillRect(0, H * 0.7, W, H * 0.3);
        for (let i = 0; i < 11; i++) {
            const x = 90 + i * 78 + Math.sin(i) * 8,
                y = H * 0.7,
                s = 1 + (i % 3) * 0.12,
                b = i * 0.25 < q ? 1 : 0.2;
            k.fillStyle = 'rgba(200,222,244,' + b + ')';
            k.beginPath();
            k.arc(x, y - 92 * s, 24 * s, 0, 7);
            k.fill();
            k.fillRect(x - 17 * s, y - 66 * s, 34 * s, 34 * s);
            k.fillRect(x - 12 * s, y - 32 * s, 8 * s, 42 * s);
            k.fillRect(x + 4 * s, y - 32 * s, 8 * s, 42 * s);
            k.fillStyle = 'rgba(255,138,58,' + b + ')';
            k.fillRect(x - 22 * s, y - 100 * s, 44 * s, 7 * s);
        }
        T('25人の仲間がいる', W / 2, H * 0.24, 50, '#fff');
    });
    sc(26, 32, (q, u) => {
        const s = 1 + u * 0.12;
        k.translate(W / 2, H / 2);
        k.scale(s, s);
        const g = k.createRadialGradient(0, 0, 10, 0, 0, 330);
        g.addColorStop(0, '#7a3510');
        g.addColorStop(1, '#04070c');
        k.fillStyle = g;
        k.fillRect(-W, -H, W * 2, H * 2);
        k.fillStyle = '#0a0d12';
        k.fillRect(-120, -120, 240, 300);
        k.fillRect(-70, -210, 140, 100);
        k.fillRect(-200, -110, 70, 220);
        k.fillRect(130, -110, 70, 220);
        k.fillStyle = Math.sin(q * 9) > -0.6 ? '#ffb347' : '#3a2410';
        k.fillRect(-46, -170, 54, 9);
        k.fillRect(20, -170, 28, 9);
        k.setTransform(1, 0, 0, 1, 0, 0);
        T('備えは、眠らない。', W / 2, H * 0.88, 44, '#ffe2c0');
    });
    sc(32, 41, (q) => {
        const d = (1 - E(33.0, 33.5)) * 90;
        k.save();
        k.beginPath();
        k.rect(0, 0, W, H / 2 - 6);
        k.clip();
        arkLogo(k, 'word', W / 2 + d, H / 2, 92, '#f2f7ff');
        k.restore();
        k.save();
        k.beginPath();
        k.rect(0, H / 2 - 6, W, H);
        k.clip();
        arkLogo(k, 'word', W / 2 - d, H / 2, 92, '#f2f7ff');
        k.restore();
        k.globalAlpha *= E(34, 35);
        T('本番は、一度も来なくていい。', W / 2, H * 0.72, 32, '#ff9a55');
    });
    cmr.pv.t.needsUpdate = true;
}

function cmrReset() {
    cmr.lt = cmr.mute = cmr.sc = cmr.cf = cmr.shut = cmr.md = 0;
    cmr.al = 0;
    cmr.dark = 0;
    cmr.pvT = 0;
    cmr.bk = [0, 0, 0];
}

function cmrTick(dt) {
    const p = player.position,
        C = cmr;
    C.dt = dt;
    const deep = p.y < -46;
    if (!deep) {
        C.idle = (C.idle || 0) + dt;
        if (C.idle > 20 && (C.al || C.dark || C.pvT || C.lt || C.mute || C.sc || C.shut || C.md)) cmrReset();
    } else C.idle = 0;
    if (!C.scr || !ark.g[10]) return;
    const hall = deep && trnZone(p) === 'H' && p.z > 93;
    cmrShutTick(dt);
    cmrCraneTick(dt);
    if (hall) {
        const A = C.scr;
        if ((A.at += dt) > 0.34) {
            A.at = 0;
            cmrDraw((A.n = (A.n + 1) % 3));
        }
        if (C.holo) {
            C.holo.rotation.y = ark.t * 0.22;
            C.holo.material.color.setHex(CMR_AL[C.al][2]);
        }
    }
    const q = C.pvT ? fsvNow() / 1000 - C.pvT - 2.5 : -1,
        on = q >= 0 && q < CMR_PV;
    if (C.pvT && q >= CMR_PV) C.pvT = 0;
    C.pv.m.visible = on || C.sc > 0;
    if (!on && C.sc && hall && (C.scAt = (C.scAt || 0) - dt) <= 0) {
        C.scAt = C.sc === 2 ? 0.25 : 1;
        cmrSign(C.sc);
    }
    cmrConf(dt, hall);
    if (on && hall && (C.pv.at = (C.pv.at || 0) + dt) > 0.045) {
        C.pv.at = 0;
        cmrPvDraw(q);
    }
    if (on && hall) {
        const n = [0, 5, 12, 19, 26, 32, 33.3].filter((v) => q >= v).length;
        if (n !== C.pv.n) {
            C.pv.n = n;
            arkSnd(n === 7 ? 'unlock' : 'chime', { x: AK.x, y: AK.y1, z: 190 }, 130, 0.8);
        }
    } else C.pv.n = 0;
    if (C.al === 2 && deep && (C.sir = (C.sir || 0) - dt) < 0) {
        C.sir = 2.6;
        trnSnd('horn', { x: p.x, y: p.y + 8, z: p.z }, 40, 0.34);
    }
    if (C.proto)
        C.proto.forEach((m, i) => {
            m.rotation.y = ark.t * 0.5 + i;
        });
    if (C.cell)
        C.cell.forEach((m, i) => {
            m.rotation.x = ark.t * (1.1 + i * 0.5);
            m.rotation.y = ark.t * (0.8 - i * 0.45);
        });
    if (C.pil) {
        const v = 0.62 + 0.3 * Math.sin(ark.t * 1.3) + 0.08 * Math.sin(ark.t * 17);
        C.pil.material.color.setRGB(0.27 * v, v, 0.7 * v);
    }
    if (C.four) {
        const v = Math.sin(ark.t * 0.31) > 0.93 ? 0.55 : 0;
        C.four.material.color.setRGB(v, v * 0.1, v * 0.05);
    }
    if (C.heads)
        C.heads.forEach((h, i) => {
            let y = 0,
                b = 16;
            if (i)
                dpPeople((w) => {
                    const e = Math.hypot(w.x - h.position.x, w.z - h.position.z);
                    if (w.y < AK.y1 - 11 && w.z < h.position.z - 2 && e < b) {
                        b = e;
                        y = Math.max(-0.7, Math.min(0.7, Math.atan2(h.position.x - w.x, h.position.z - w.z)));
                    }
                    return false;
                });
            h.rotation.y += (h.userData.y + y - h.rotation.y) * Math.min(1, dt * 1.2);
            const on2 = C.dark ? 0 : i ? 1 : Math.sin(ark.t * 2) > 0 ? 0.6 : 0.15;
            h.userData.eye.color.setRGB(on2, on2 * 0.7, on2 * 0.28);
        });
    if (
        !localIsAdmin &&
        hall &&
        Math.abs(p.x - AK.x) < 4.5 &&
        p.z > 131.4 &&
        p.z < 135.9 &&
        p.y < AK.y1 + 2 &&
        p.y > AK.y1 - 0.5
    ) {
        if (lobbySeat.active) lobbySeatClear();
        p.z = 131.1;
        p.y = AK.y1;
        if (!(C.no > ark.t)) {
            C.no = ark.t + 3;
            secSfx('deny');
            lobbyDrinkToast('司令席は、管理者だけが使えます');
        }
    }
}

function cmrCeil(h, x, z) {
    if (x < -34.3 || x > 34.3) return z > 171 && x < 0 ? -1.2 : h > -6.5 ? -1.2 : h > -11 ? -5.2 : -9.8;
    return CR.top - 3;
}

function cmrBreaker(g, i, p, n) {
    const ry = Math.atan2(n[0], n[2]),
        b = new THREE.Group();
    b.position.set(p[0], p[1], p[2]);
    b.rotation.y = ry;
    g.add(b);
    hqAdd(b, new THREE.BoxGeometry(0.62, 0.92, 0.05), hqMat({ color: 0x3b3f45 }), 0, 0.05, -0.02);
    hqAdd(b, new THREE.BoxGeometry(0.66, 0.05, 0.07), hqMat({ color: 0xa8521e }), 0, 0.53, -0.01);
    hqLabel(b, '主電源 ' + (i + 1), 0.5, 0.11, '#14130f', '#ffcf8a', 0, 0.38, 0.01, 0);
    arkBtn(
        g,
        '復旧',
        '#2b8a5a',
        [p[0] + n[0] * 0.016, p[1], p[2] + n[2] * 0.016],
        n,
        'bk' + i,
        () => {
            if (!cmr.dark || cmr.bk[i]) {
                lobbyDrinkToast(cmr.dark ? 'この遮断器は、もう入っています' : '主電源は、正常に動いています');
                return;
            }
            const t = Math.floor(fsvNow() / 1000);
            cmrSet('bk', i, t, true);
            broadcastEvent('hq', null, { hq: ['cm', 'bk', i, t].join(',') });
            lobbyDrinkToast('遮断器を入れました(' + cmr.bk.filter(Boolean).length + ' / 3)');
        },
        () => !cmr.dark || !!(cmr.bk && cmr.bk[i]),
        0.15
    );
}

function cmrHiOut() {
    return [
        cmr.al,
        cmr.alT || 0,
        cmr.crane.to,
        cmr.dark ? 1 + (cmr.bk || []).reduce((a, v, i) => a + (v ? 2 << i : 0), 0) : 0,
        crw.all ? 1 : 0,
        crw.all ? crw.allT : crw.endT || 0,
        crw.ch.map((c) => [c.x, c.z, c.h, c.yaw].map((v) => Math.round(v * 20)).join(':')).join('/'),
        cmr.lt,
        cmr.mute,
        cmr.sc,
        cmr.shut,
        cmr.md,
    ];
}

function cmrHi(a) {
    const n = (i) => parseInt(a[i], 10) || 0;
    if (a.length < 14) return;
    cmr.al = Math.max(0, Math.min(2, n(8)));
    cmr.alT = n(9);
    cmr.crane.to = Math.max(0, Math.min(2, n(10)));
    const d = n(11);
    cmr.dark = d ? 1 : 0;
    cmr.bk = [0, 1, 2].map((i) => (d & (2 << i) ? 1 : 0));
    if (n(13) && n(12)) stfmAllSet(1, n(13));
    cmr.lt = Math.max(0, Math.min(6, n(15)));
    cmr.mute = n(16) ? 1 : 0;
    cmr.sc = Math.max(0, Math.min(3, n(17)));
    cmr.shut = n(18) ? 1 : 0;
    cmr.md = n(19) ? 1 : 0;
    if (a[14] && !crw.ch.length)
        for (const q of a[14].split('/').slice(0, 12)) {
            const v = q.split(':').map((e) => +e / 20);
            if (v.length === 4 && v.every(Number.isFinite)) crwChair({ x: v[0], z: v[1], h: v[2], yaw: v[3] });
        }
}
