function arkStair(x0, x1, za, ya, zb, yb) {
    const n = Math.max(2, Math.round(Math.abs(yb - ya) / 0.2)),
        d = Math.abs(zb - za) / n,
        at = (t) => [za + (zb - za) * t, ya + (yb - ya) * t],
        X = AK.x,
        Y = AK.y1;
    for (let i = 0; i < n; i++) {
        const [z, y] = at((i + 0.5) / n);
        arkB(x0 + 0.05, y - 0.05, z - d / 2 - 0.02, x1 - 0.05, y, z + d / 2 + 0.02, 0x6a665c);
        arkB(
            x0 + 0.05,
            y - 0.012,
            z + (zb > za ? -1 : 1) * (d / 2 - 0.03) - 0.03,
            x1 - 0.05,
            y + 0.004,
            z + (zb > za ? -1 : 1) * (d / 2 - 0.03) + 0.03,
            AKC.or
        );
    }
    for (const x of [x0, x1]) {
        const [a, b] = [at(0), at(1)],
            q = (h, r, c) => hgrBeam([X + x, Y + a[1] + h, a[0]], [X + x, Y + b[1] + h, b[0]], r, r, c);
        hgrBeam([X + x, Y + a[1] - 0.14, a[0]], [X + x, Y + b[1] - 0.14, b[0]], 0.07, 0.3, AKC.orD);
        q(1.02, 0.05, AKC.steel);
        q(0.55, 0.035, AKC.steel);
        for (let i = 0; i <= 6; i++) {
            const [z, y] = at(i / 6);
            arkTube(x, y - 0.1, z, x, y + 1.02, z, 0.024, AKC.steel, 6);
        }
    }
}

function arkLed(a, y, z, w, h, c, r) {
    ark.leds.push([
        [
            [a + w, y, z],
            [a, y, z],
            [a, y + h, z],
            [a + w, y + h, z],
        ].map(hgr.xf),
        hgrRgb(c),
        r,
    ]);
}

function arkRack(x, z, yaw, n) {
    arkPut(x, z, yaw, () => {
        for (let i = 0; i < n; i++) {
            const a = i * 0.64;
            hgrBox(a, 0, 0, a + 0.62, 2.16, 0.88, 0x33363b, { seg: 0.9 });
            hgrBox(a + 0.03, 0.06, -0.01, a + 0.59, 2.1, 0, 0x101215);
            for (let j = 0; j < 13; j++) {
                const y = 0.12 + j * 0.15,
                    r = arkRnd(i + Math.round(x * 9), j, Math.round(z * 7));
                if (r < 0.08) continue;
                hgrBox(
                    a + 0.05,
                    y,
                    -0.026,
                    a + 0.57,
                    y + 0.115,
                    -0.01,
                    [0x4a4e55, 0x3a3d43, 0x565a61, 0x2c2f34][Math.floor(r * 40) % 4],
                    { skip: 'z+' }
                );
                const c = r > 0.93 ? 0xff6a2a : r > 0.8 ? 0xffc24a : r > 0.42 ? 0x4affa0 : 0x46b8ff;
                for (let k = 0; k < 3; k++)
                    arkLed(
                        a + 0.09 + k * 0.05,
                        y + 0.045,
                        -0.032,
                        0.026,
                        0.026,
                        c,
                        arkRnd(i * 3 + k, j, Math.round(x * 5 + z))
                    );
                if (r > 0.55) arkLed(a + 0.34, y + 0.04, -0.032, 0.17 * r, 0.032, c, 2 + r);
            }
        }
        const e = n * 0.64 - 0.02;
        for (const [a, b] of [
            [-0.012, 0],
            [e, e + 0.012],
        ]) {
            hgrBox(a, 0.1, 0.06, b, 2.06, 0.82, 0x24272d, { seg: 0.7 });
            const q = a < 0 ? a - 0.01 : b,
                t = q + 0.01;
            hgrBox(q, 1.72, 0.1, t, 1.9, 0.78, AKC.or);
            hgrBox(q, 0.1, 0.1, t, 0.16, 0.78, AKC.or);
            for (let j = 0; j < 9; j++) hgrBox(q, 0.36 + j * 0.13, 0.16, t, 0.42 + j * 0.13, 0.72, 0x3d424a);
        }
    });
    arkObsAt(x, z, yaw, 0, -0.03, n * 0.64, 0.88);
}

function arkLow(x, z, yaw, w, k) {
    arkPut(x, z, yaw, () => {
        const h = w / 2;
        hgrBox(-h, 0.7, 0, h, 0.76, 0.85, 0x3a3834, { seg: 0.7 });
        hgrBox(-h, 0.62, -0.02, h, 0.72, 0.03, AKC.or);
        for (const a of [-h, h]) hgrBox(a - 0.04, 0, 0.05, a + 0.04, 0.72, 0.82, AKC.metal);
        hgrBox(-h, 0.12, 0.74, h, 0.7, 0.8, 0x2a2926, { seg: 0.7 });
        const n = Math.max(1, Math.round(w / 1.15));
        for (let i = 0; i < n; i++) {
            const c = -h + (w * (i + 0.5)) / n,
                m = 0.4;
            hgrQuad(
                [c + m + 0.03, 0.77, 0.36],
                [c - m - 0.03, 0.77, 0.36],
                [c - m - 0.03, 1.1, 0.7],
                [c + m + 0.03, 1.1, 0.7],
                0x14130f
            );
            hgrBox(c - 0.05, 0.76, 0.6, c + 0.05, 1.0, 0.66, 0x24231f);
            ark.pane.push([
                [
                    [c + m, 0.795, 0.372],
                    [c - m, 0.795, 0.372],
                    [c - m, 1.085, 0.671],
                    [c + m, 1.085, 0.671],
                ].map(hgr.xf),
                (k + i) % 8,
            ]);
            for (let j = 0; j < 9; j++) {
                const q = arkRnd(j, i + k, Math.round(x * 5));
                hgrBox(
                    c - 0.38 + j * 0.086,
                    0.76,
                    0.1,
                    c - 0.32 + j * 0.086,
                    0.775 + q * 0.03,
                    0.2,
                    q > 0.7 ? AKC.or : q > 0.4 ? 0xb8ae98 : 0x15140f
                );
                if (q > 0.6) arkLed(c - 0.37 + j * 0.086, 0.78, 0.235, 0.035, 0.018, q > 0.8 ? 0xff6a2a : 0xffd27a, q);
            }
        }
    });
    arkObsAt(x, z, yaw, -w / 2 - 0.04, 0, w / 2 + 0.04, 0.85);
}

function arkFiles(x, z, yaw, w) {
    arkPut(x, z, yaw, () => {
        hgrBox(0, 0, 0.6, w, 2.85, 0.64, 0x2b2a27, { seg: 0.9 });
        for (let a = 0; a <= w + 0.01; a += w / Math.round(w / 1.2))
            hgrBox(a - 0.025, 0, 0, a + 0.025, 2.9, 0.62, 0x3a3833, { seg: 0.9 });
        for (let j = 0; j < 7; j++) {
            const y = 0.1 + j * 0.405;
            hgrBox(0, y - 0.03, 0, w, y, 0.62, 0x4c4a45, { seg: 0.9 });
            for (let a = 0.05, k = 0; a < w - 0.12; k++) {
                const r = arkRnd(k, j, Math.round(x * 7 + z * 3)),
                    b = r > 0.72 ? 0.34 : 0.055 + r * 0.05,
                    h = r > 0.72 ? 0.27 : 0.25 + ((r * 7) % 1) * 0.08;
                if (a + b > w - 0.04) break;
                if (r > 0.06) {
                    hgrBox(
                        a,
                        y,
                        0.06,
                        a + b - 0.008,
                        y + h,
                        0.5,
                        r > 0.72
                            ? [0x7a6a4c, 0x6a5c44, 0x84765a][k % 3]
                            : [0x5e2a1c, 0x2f4238, 0x38405a, 0x8a7a58, 0x47433c, 0x6e3412][Math.floor(r * 80) % 6],
                        { skip: 'z+y-' }
                    );
                    hgrBox(a + b * 0.22, y + h * 0.5, 0.052, a + b * 0.74, y + h * 0.78, 0.06, 0xd8d2c2, {
                        skip: 'z+y-',
                    });
                }
                a += b;
            }
        }
    });
    arkObsAt(x, z, yaw, -0.03, 0, w + 0.03, 0.64);
}

function arkLedMesh(list) {
    const pos = [],
        col = [],
        ph = [],
        idx = [];
    list.forEach(([c, k, r], i) => {
        for (const p of c) {
            pos.push(...p);
            col.push(...k);
            ph.push(r);
        }
        const n = i * 4;
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    G.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1));
    G.setIndex(idx);
    const M =
            ark.ledMat ||
            (ark.ledMat = new THREE.ShaderMaterial({
                side: THREE.DoubleSide,
                uniforms: { t: { value: 0 } },
                vertexShader:
                    'attribute vec3 color; attribute float ph; uniform float t; varying vec3 c; void main() { float f = fract(ph * 7.13), b = ph > 1.5 ? 0.55 + 0.45 * sin(t * (1.0 + f * 3.0) + ph * 40.0) : step(0.38, fract(t * (0.35 + f * 1.9) + ph * 13.0)); c = color * (0.14 + 0.86 * b); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
                fragmentShader: 'varying vec3 c; void main() { gl_FragColor = vec4(c, 1.0); }',
            })),
        m = new THREE.Mesh(G, M);
    m.userData.noMerge = true;
    m.raycast = () => {};
    return m;
}

function arkBtn(g, txt, col, p, n, op, fn, on, s) {
    const m = hqAdd(
        g,
        new THREE.CircleGeometry(s || 0.095, 26),
        hqMat({
            map: hqTex(160, 160, (k) => {
                k.fillStyle = '#17150f';
                k.fillRect(0, 0, 160, 160);
                k.fillStyle = col;
                k.beginPath();
                k.arc(80, 80, 70, 0, 7);
                k.fill();
                k.strokeStyle = 'rgba(255,240,205,.75)';
                k.lineWidth = 6;
                k.stroke();
                k.fillStyle = '#fff';
                k.textAlign = 'center';
                k.textBaseline = 'middle';
                k.font =
                    'bold ' + (txt.length > 3 ? 32 : txt.length > 2 ? 40 : txt.length > 1 ? 54 : 74) + 'px sans-serif';
                k.fillText(txt, 80, 83, 128);
            }),
        }),
        p[0],
        p[1],
        p[2]
    );
    m.up.set(0, 1, 0.001);
    m.lookAt(p[0] + n[0], p[1] + n[1], p[2] + n[2]);
    elv.btns.push({
        mesh: m,
        op: 'ak' + op,
        f: -1,
        inCab: false,
        lit: 0,
        fn: fn,
        on: on,
        ok: () => player.position.y < -46,
    });
    return m;
}
const AK_MAP = { z: 100.2, y: 1.16, s: 0.074, cx: 11.4, cz: 9.5, R: 25.5 };
function arkMapBuild(g) {
    const F = lobbyHF,
        pos = [],
        col = [],
        K = AK_MAP,
        put = (x, y, z, c) => {
            if (Math.hypot(x - K.cx, z - K.cz) > K.R) return;
            pos.push((x - K.cx) * K.s, y * K.s, (z - K.cz) * K.s);
            col.push(...c);
        },
        A = [0.16, 0.42, 0.52],
        B = [0.3, 0.78, 0.95],
        C = [0.95, 0.56, 0.18];
    const lay = (D, y0, x0, wall) => {
        if (!D) return;
        const at = (i, j) => (i < 0 || j < 0 || i >= F.w || j >= F.h ? 254 : D[j * F.w + i]);
        for (let j = 0; j < F.h; j++)
            for (let i = 0; i < F.w; i++) {
                const x = F.x0 + (i + 0.5) * F.res,
                    z = F.z0 + (j + 0.5) * F.res;
                if (x < x0 || x > 35 || z > 35 || z < -13) continue;
                const v = at(i, j);
                if (v >= 250) {
                    if (at(i + 1, j) < 250 || at(i - 1, j) < 250 || at(i, j + 1) < 250 || at(i, j - 1) < 250)
                        for (let h = 0; h <= wall; h += 0.55) put(x, y0 + h, z, h === 0 ? B : A);
                } else {
                    const h = lobbyHFH(v);
                    if (h > y0 + 0.2) put(x, h, z, C);
                    else if (!(i % 3) && !(j % 3)) put(x, Math.max(h, y0), z, A);
                }
            }
    };
    if (F.ready) {
        lay(ark.hf || F.data, 0, -99, 3.4);
        lay(F.mid, 5.2, 15, 2.2);
        lay(F.up, 9.3, 15, 0.6);
    }
    const m = (ark.map = new THREE.Group());
    m.position.set(AK.x, AK.y1 + K.y, K.z);
    m.rotation.y = Math.PI;
    g.add(m);
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const pt = new THREE.Points(
        G,
        new THREE.PointsMaterial({
            size: 0.021,
            vertexColors: true,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
        })
    );
    pt.userData.noMerge = true;
    pt.raycast = () => {};
    m.add(pt);
    const M = hqMat({ color: 0xffffff }),
        I = (ark.mapP = new THREE.InstancedMesh(new THREE.ConeGeometry(0.034, 0.11, 8), M, 32));
    for (let i = 0; i < 32; i++) I.setColorAt(i, new THREE.Color(1, 1, 1));
    I.count = 0;
    I.frustumCulled = false;
    I.userData.noMerge = true;
    I.raycast = () => {};
    m.add(I);
    ark.mapL = [0, 1, 2].map(() =>
        hqAdd(m, new THREE.BoxGeometry(0.17, 0.17, 0.17), hqMat({ color: 0xffb347 }), 0, 0, 0)
    );
    const c = hqAdd(
        g,
        new THREE.CylinderGeometry(1.95, 1.55, 0.95, 40, 1, true),
        hqMat({
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
            map: hqTex(4, 64, (k) => {
                const q = k.createLinearGradient(0, 0, 0, 64);
                q.addColorStop(0, '#000');
                q.addColorStop(1, '#0d3540');
                k.fillStyle = q;
                k.fillRect(0, 0, 4, 64);
            }),
        }),
        AK.x,
        AK.y1 + 1.45,
        K.z
    );
    c.renderOrder = 5;
}
const _akM = new THREE.Matrix4(),
    _akC = new THREE.Color();
function arkMapTick() {
    if (!ark.map) return;
    const K = AK_MAP,
        P = arkPeople(),
        I = ark.mapP;
    let n = 0;
    for (const q of P) {
        const p = q[0];
        if (p.y < -6 || n > 31 || Math.hypot(p.x - K.cx, p.z - K.cz) > K.R) continue;
        I.setMatrixAt(
            n,
            _akM
                .makeRotationX(Math.PI)
                .setPosition((p.x - K.cx) * K.s, p.y * K.s + 0.19 + 0.012 * Math.sin(ark.t * 4 + n), (p.z - K.cz) * K.s)
        );
        I.setColorAt(n, _akC.setHex(q[2] ? 0xff5a2a : 0xfff0b8));
        n++;
    }
    I.count = n;
    I.instanceMatrix.needsUpdate = true;
    if (I.instanceColor) I.instanceColor.needsUpdate = true;
    [
        [ELV.cx || (ELV.x0 + ELV.x1) / 2 || 20, elv.y, ELV.cz],
        [24.6, lft.y, LF.cz],
        [-8.1, gal.y, 19.3],
    ].forEach((q, i) =>
        ark.mapL[i].position.set((q[0] - K.cx) * K.s, Math.max(0, q[1]) * K.s + 0.09, (q[2] - K.cz) * K.s)
    );
}

function arkSet(k, v) {
    if (k === 'red') ark.red = v;
    else if (k === 'hold') ark.gate.keep = v;
    else return;
    arkSnd('unlock', { x: AK.x + 9, y: AK.y1 - 3, z: 99 }, 60);
}

function arkPull(k) {
    if (!localIsAdmin) {
        secSfx('deny');
        return;
    }
    if (k === 'b1') {
        if (!adminReal()) {
            secSfx('deny');
            return;
        }
        hqLightSet(!hq.lt.on, true);
        broadcastEvent('hq', null, { hq: 'lt,' + hq.lt.on });
        arkSnd('unlock', player.position, 20);
        lobbyDrinkToast('地下1階の照明 ' + (hq.lt.on ? 'オン' : 'オフ'));
        return;
    }
    const v = (k === 'red' ? ark.red : ark.gate.keep) ? 0 : 1;
    arkSet(k, v);
    broadcastEvent('hq', null, { hq: 'ak,' + k + ',' + v });
    lobbyDrinkToast((k === 'red' ? '非常灯 ' : '門の開放 ') + (v ? 'オン' : 'オフ'));
}

function arkLv() {
    return player.position.y - AK.y1;
}

function arkLooks(x, y, z, far) {
    const c = camera.getWorldPosition(_tvP),
        d = camera.getWorldDirection(_elvD),
        a = AK.x + x - c.x,
        b = AK.y1 + y - c.y,
        e = z - c.z,
        L = Math.hypot(a, b, e);
    return L < far && (a * d.x + b * d.y + e * d.z) / (L || 1) > 0.35;
}

function arkCamSeen() {
    if (!ark || !arkHere() || player.position.y > -54.5 || player.position.z < 93) return 0;
    const h = arkLv();
    return h > 3 && arkLooks(-18.6, 6.4, 99.2, 24) ? 2 : h > -1 && arkLooks(-9.4, 4, 94, 30) ? 1 : 0;
}

function arkTvSeen() {
    if (!ark || !arkHere() || player.position.y > -57 || player.position.z < 93) return false;
    const h = arkLv(),
        X = player.position.x - AK.x,
        Z = player.position.z;
    if (Z > 118 && Math.abs(X) < 34.5) {
        if (arkLooks(0, -1.5, 199, 90)) return true;
    }
    if (Z > 133)
        return X < -34 ? (h > -6 ? arkLooks(-43, -1.9, 154, 22) : h > -10 && arkLooks(-54, -6.4, 162.9, 24)) : false;
    return h < -1.5
        ? player.position.x < AK.x + 1 && player.position.z < 107 && arkLooks(-9, -2.2, 94, 22)
        : arkLooks(9.4, 4, 94, 30);
}

function arkCamDeep(fn) {
    if (!hq.inDeep) return fn();
    const D = hq.dim,
        h = hemi.intensity,
        s = sun.intensity,
        off = [ark.sky, ark.car, ark.pass, hq.deep]
            .concat(ark.g, ark.gate.leaf, trnGroups())
            .filter((o) => o && o.visible);
    off.forEach((o) => {
        o.visible = false;
    });
    hq.inDeep = false;
    if (D) {
        hemi.intensity = D.h;
        sun.intensity = D.s;
    }
    try {
        fn();
    } finally {
        hq.inDeep = true;
        hemi.intensity = h;
        sun.intensity = s;
        off.forEach((o) => {
            o.visible = true;
        });
    }
}

function arkLogTick(dt) {
    if ((ark.logT = (ark.logT || 0) - dt) > 0 || !localIsAdmin) return;
    ark.logT = 2;
    const now = {},
        d = new Date(fsvNow() + 9 * 3600e3),
        t = String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
    for (const q of arkPeople().slice(1)) if (q[1]) now[q[1]] = 1;
    const L = ark.log;
    if (ark.inn) {
        for (const k in now) if (!ark.inn[k]) L.unshift([t, k, 1]);
        for (const k in ark.inn) if (!now[k]) L.unshift([t, k, 0]);
    }
    ark.inn = now;
    if (L.length > 30) L.length = 30;
}
var arm = { kind: '', src: null, g: null, buf: {}, wait: null, retry: 0, idle: 0 };
const ARM = { ark_wait: [8.3, 20.3, 0.5], ark_open: [6.4, 54.4, 0.5] };
function armLoad() {
    if (arm.wait || (arm.buf.ark_wait && arm.buf.ark_open) || performance.now() < arm.retry) return;
    const base = (window.BL_BASE ? window.BL_BASE : './') + 'sfx/';
    const one = (k) =>
        arm.buf[k]
            ? Promise.resolve()
            : rlFile(base + k + '.mp3')
                  .then(
                      (ab) =>
                          new Promise((ok, ng) => {
                              let c = lobbyAudioListener.context;
                              try {
                                  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
                                  c = new O(2, 1, 44100);
                              } catch (e) {}
                              const p = c.decodeAudioData(ab, ok, ng);
                              if (p && p.then) p.then(ok, ng);
                          })
                  )
                  .then((b) => {
                      arm.buf[k] = b;
                  });
    arm.wait = one('ark_wait')
        .then(() => one('ark_open'))
        .catch((e) => {
            arm.retry = performance.now() + 15000;
            console.warn('曲を読めませんでした', e);
        })
        .then(() => {
            arm.wait = null;
        });
}

function armStop(sec) {
    const s = arm.src,
        g = arm.g,
        c = lobbyAudioListener.context;
    arm.src = arm.g = null;
    arm.kind = '';
    if (!s) return;
    try {
        g.gain.cancelScheduledValues(c.currentTime);
        g.gain.setTargetAtTime(0, c.currentTime, sec / 4);
        s.stop(c.currentTime + sec * 1.6);
    } catch (e) {}
}

function armPlay(k) {
    const b = arm.buf[k],
        c = lobbyAudioListener.context;
    if (!b || c.state !== 'running') return false;
    armStop(k === 'ark_open' ? 0.1 : 0.5);
    const s = (arm.src = c.createBufferSource()),
        g = (arm.g = c.createGain());
    s.buffer = b;
    s.loop = true;
    s.loopStart = ARM[k][0];
    s.loopEnd = ARM[k][1];
    g.gain.value = armVol(k);
    s.connect(g);
    g.connect(lobbyAudioListener.getInput());
    s.start();
    arm.kind = k;
    return true;
}

function armVol(k) {
    return paBgmHush || facBgmOff || cmr.mute ? 0 : ARM[k][2] * getBgmVolumeGain() * trn.duck;
}

function armTick(dt) {
    if (!ark || !arm) return;
    const p = player.position,
        L = ark.lift,
        lob = gameMode === 'lobby',
        in2 = lob && arkIn(p),
        on = lob && (in2 && (L.moving || L.next !== null) ? (L.next !== null ? L.next : L.to) >= 1 : p.y < -46);
    if (lob && (arkAt(p) || (p.y < -6 && ark.rack.want))) {
        arm.idle = 0;
        if (getBgmVolumeGain() > 0) armLoad();
    } else if (!arm.src && (arm.idle += dt) > 60) arm.buf = {};
    if (!on) {
        if (arm.src) armStop(3.2);
        arm.open = false;
        return;
    }
    if (p.y < -57 && p.z > 36 && ((ark.gate.o > 0 && p.z > 66) || p.z > 93.4)) arm.open = true;
    const k = arm.open ? 'ark_open' : 'ark_wait';
    if (arm.kind !== k) armPlay(k);
    if (arm.g) arm.g.gain.setTargetAtTime(armVol(arm.kind), lobbyAudioListener.context.currentTime, 0.08);
}

function arkLive(dt) {
    if (ark.ledMat) ark.ledMat.uniforms.t.value = ark.t % 1000;
    arkMapTick();
    if (ark.rings)
        ark.rings.forEach((m, i) => {
            m.rotation.z = ark.t * (0.5 + i * 0.35) * (i % 2 ? -1 : 1);
            m.position.y = m.userData.y + Math.sin(ark.t * 0.9 + i * 2.1) * 0.16;
        });
    if (ark.coreM) {
        const k = 0.86 + 0.14 * Math.sin(ark.t * 2.3);
        ark.coreM.color.setRGB(k, k, k);
    }
    if (ark.cars)
        ark.cars.forEach((m, i) => {
            const q = (ark.t * (0.035 + i * 0.012) + i * 0.37) % 2,
                u = q < 1 ? q : 2 - q;
            m.position.y = AK.y1 - 11 + 27 * (u * u * (3 - 2 * u));
        });
    const al = ark.red || sec.ctl.al || cmr.al === 2,
        w = al ? 0.5 + 0.5 * Math.sin(ark.t * 4.2) : 0;
    ark.rk = (ark.rk || 0) + ((al ? 1 : 0) - (ark.rk || 0)) * Math.min(1, dt * 4);
    const r = ark.rk;
    arkMat().color.setRGB(1 - r * 0.25 * (1 - w), 1 - r * (0.78 - 0.1 * w), 1 - r * (0.84 - 0.08 * w));
    cmrTint();
    if (ark.air) {
        const on = lobbyTv.live;
        ark.air.color.setHex(on ? 0xffffff : 0x3a3a3a);
    }
}
AK_WALK.push(
    ...[-1, 1].flatMap((s) => {
        const R = (a, z0, b, z1, ...y) => [Math.min(s * a, s * b), z0, Math.max(s * a, s * b), z1, ...y];
        return [
            R(12.6, 96, 14.2, 102.8, 4.4, 0),
            R(12.6, 94.2, 14.4, 96.1, 4.4),
            R(14.2, 94.2, 18.4, 104.2, 4.4),
            R(14.6, 103.6, 16.2, 104.65, 0),
            R(14.6, 104.6, 16.2, 111.5, 0, -4.2),
            R(0, 104.9, 16.4, 113.6, -4.2),
            R(0, 113, 14.3, 117.1, -4.2),
            R(0, 117, 10.2, 121.6, -4.2),
            R(8, 103.8, 10, 105.4, -4.2),
            R(1.4, 94.4, 16.6, 104.0, -4.2),
        ];
    }),
    [-14.3, 102.7, 14.3, 104.2, 4.4],
    [-3.2, 101.6, 3.2, 105.6, 4.4],
    [18, 97.95, 21.2, 100.05, 4.4],
    [20.9, 94.6, 37.8, 109.8, 4.4]
);
ARK_ROOM.push(
    {
        lv: 4.4,
        see: (z) => z > 84 && z < 137,
        lamps: () => {
            const L = [arkL(0, 2.6, 103.2, 0.8, 8, 'y'), arkL(0, 1.6, 99, 0.6, 14, 'y')];
            for (const s of [-1, 1])
                L.push(arkL(s * 16.4, 3.4, 96.6, 0.85, 8, 'y'), arkL(s * 16.4, 3.4, 101.6, 0.85, 8, 'y'));
            L.push(arkL(-17.4, 1.8, 99.2, 0.5, 5, 'c'), arkL(0, 5, 114, 0.6, 18, 'b'));
            return L;
        },
        amb: [0.12, 0.108, 0.094],
        fn: () => {
            const S = { seg: 0.9 },
                slab = (a, z0, b, z1) => {
                    arkB(a, -0.16, z0, b, 0, z1, 0x77715f, S);
                    arkB(a, -0.34, z0, b, -0.16, z0 + 0.16, AKC.orD, S);
                    arkB(a, -0.34, z1 - 0.16, b, -0.16, z1, AKC.orD, S);
                };
            for (const s of [-1, 1]) {
                slab(s * 14.2, 94, s * 18.7, 104.5);
                slab(s * 12.6, 94, s * 14.2, 96);
                arkStair(s * 12.6, s * 14.2, 102.8, -4.4, 96, 0);
                for (let z = 95; z < 104; z += 1.5) arkB(s * 14.2, -0.02, z, s * 18.7, 0.006, z + 0.03, 0x24231f);
                arkRail([
                    [s * 12.6, 96],
                    [s * 12.6, 94.1],
                ]);
                arkRail([
                    [s * 14.25, 96.1],
                    [s * 14.25, 102.6],
                ]);
                arkRail([
                    [s * 18.6, 104.4],
                    [s * 3.4, 104.4],
                    [s * 3.4, 105.7],
                    [0, 105.7],
                ]);
                arkRail([
                    [s * 14.25, 102.6],
                    [s * 3.4, 102.6],
                    [s * 3.4, 101.5],
                    [0, 101.5],
                ]);
                ark.obs.push([s * 14.25 - 0.06, 96.2, s * 14.25 + 0.06, 102.6]);
                for (const z of [94.4, 104.2]) arkTube(s * 14.4, -4.4, z, s * 14.4, 0, z, 0.14, 0x3a3833, 10);
                for (const z of [97.5, 101.5]) {
                    arkTube(s * 14.3, 0, z, s * 14.3, 6.4, z, 0.022, 0x24231f, 5);
                    hgrBeam([AK.x + s * 18.7, AK.y1 - 1.5, z], [AK.x + s * 15.6, AK.y1 - 0.2, z], 0.12, 0.12, AKC.orD);
                }
                arkB(s * 15.2, -0.36, 95, s * 15.4, -0.34, 103.6, 0xffe9b0, { glow: true });
                arkB(s * 18.68, 3.2, 95, s * 18.5, 3.3, 103.4, 0x2b2a27);
                arkB(s * 18.5, 3.2, 95.1, s * 18.46, 3.26, 103.3, 0xffe9b0, { glow: true });
                for (let z = 96; z < 103.5; z += 1.5)
                    ark.halo.push(
                        [AK.x + s * 18.3, AK.y1 + 3.2, z, 2.2, [0.2, 0.16, 0.07]],
                        [AK.x + s * 15.3, AK.y1 - 0.42, z, 1.8, [0.18, 0.14, 0.06]]
                    );
            }
            slab(-14.2, 102.6, 14.2, 104.5);
            slab(-3.4, 101.4, 3.4, 105.8);
            for (const x of [-9, 9]) {
                arkTube(x, 0, 103.55, x, 6.2, 103.55, 0.05, 0x24231f, 6);
            }
            arkTruss([-14, -0.62, 103.55], [14, -0.62, 103.55], 0.5, AKC.or);
            arkB(-1.5, 0, 102.4, 1.5, 0.14, 103.9, AKC.orD, S);
            arkLow(0, 104.5, 0, 4.6, 1);
            for (const s of [-1, 1]) arkLow(s * 2.75, 103.35, -s * 1.15, 1.5, 4 + s);
            arkChair(0, 103.7, Math.PI);
            for (const z of [97.3, 101.1]) {
                arkDesk(-17.0, z, -Math.PI / 2, 3.3, { s: z < 99 ? 2 : 5, b: [1] });
                arkChair(-16.15, z + 0.3, Math.PI / 2);
            }
            arkB(-18.72, 1.05, 94.4, -18.6, 3.12, 104.0, 0x14130f, S);
            arkLocker(18.1, 97.2, Math.PI / 2, 4);
            arkLocker(18.1, 103.9, Math.PI / 2, 5);
            for (const z of [97.9, 100.1]) arkB(18.65, 0, z - 0.1, 20.7, 2.6, z + 0.1, AKC.or, S);
            arkB(18.65, 2.5, 97.8, 20.7, 2.7, 100.2, AKC.or, S);
            arkB(18.6, -0.2, 97.9, 20.7, 0, 100.1, 0x77715f, S);
            for (const s of [-1, 1]) ark.halo.push([AK.x + s * 2, AK.y1 + 1.5, 105.2, 2.6, [0.16, 0.1, 0.03]]);
        },
        lab: (g) => {
            const X = AK.x - 18.58,
                Y = AK.y1;
            if (sec.built) {
                const scr = (t, w, h, y, z) => {
                    const m = hqAdd(g, new THREE.PlaneGeometry(w, h), hqMat({ map: t }), X, Y + y, z);
                    m.rotation.y = Math.PI / 2;
                    return m;
                };
                scr(sec.big.texture, 3.5, 1.97, 2.08, 99.2);
                const o = scr(sec.ov.t, 3.5, 1.97, 2.08, 99.2);
                o.position.x += 0.006;
                o.material.transparent = true;
                o.material.depthWrite = false;
                o.renderOrder = 4;
                SEC_CAMS.forEach((c, i) => {
                    const k = i % 4,
                        z = 99.2 + (i < 4 ? 1 : -1) * (2.52 + (k % 2) * 1.44),
                        y = 2.58 - (k >> 1) * 0.96;
                    scr(sec.rts[i].texture, 1.36, 0.765, y, z);
                    hqLabel(g, c[0], 0.9, 0.12, '#0b0e16', '#ffcf8a', X + 0.004, Y + y - 0.44, z, Math.PI / 2);
                });
                arkBtn(g, '◀', '#6e3412', [AK.x - 17.0, Y + 0.9, 99.42], [0.5, 1, 0], 'k1', () => secCamStep(-1));
                arkBtn(g, '▶', '#6e3412', [AK.x - 17.0, Y + 0.9, 98.98], [0.5, 1, 0], 'k2', () => secCamStep(1));
                arkCap2(g, () => arkB(-17.12, 0.0, 98.95 - 0.12, -16.88, 0.86, 99.45 + 0.12, 0x35332f));
            }
            hqLabel(g, '記録保管庫', 1.5, 0.26, '#6e3412', '#ffe9c4', AK.x + 18.63, Y + 2.88, 99, -Math.PI / 2);
            hqLabel(g, '館内監視', 1.5, 0.26, '#6e3412', '#ffe9c4', X, Y + 3.36, 99.2, Math.PI / 2);
            hqLabel(g, '司令席', 1.1, 0.2, '#6e3412', '#ffe9c4', AK.x, Y - 0.26, 101.39, Math.PI);
        },
    },
    {
        lv: -4.2,
        see: (z) => z > 93 && z < 128,
        lamps: () => {
            const L = [];
            for (const z of [107, 111, 115.5, 119.5])
                for (const x of [0, -6.7, 6.7]) L.push(arkL(x, 3.0, z, x ? 0.75 : 0.9, 7.5, 'c'));
            for (const s of [-1, 1])
                L.push(
                    arkL(s * 9, 2.9, 105.6, 0.9, 6, 'y'),
                    arkL(s * 14.8, 3.4, 109, 0.75, 8, 'y'),
                    arkL(s * 11.4, 2.6, 114, 0.7, 7, 'c')
                );
            return L;
        },
        amb: [0.075, 0.095, 0.115],
        fn: () => {
            const S = { seg: 0.9 },
                W = 0x6c6a66;
            for (const [a, b, c, d] of [
                [-16.6, 104.6, 16.6, 114.2],
                [-14.6, 114.2, 14.6, 117.4],
                [-10.5, 117.4, 10.5, 121.9],
            ]) {
                arkB(a, -0.4, b, c, -0.01, d, 0x23252a, { seg: 1.2 });
                for (let x = a; x < c - 0.01; x += 1.2)
                    for (let z = b; z < d - 0.01; z += 1.2)
                        arkB(
                            x + 0.015,
                            -0.02,
                            z + 0.015,
                            Math.min(c, x + 1.2) - 0.015,
                            0,
                            Math.min(d, z + 1.2) - 0.015,
                            arkRnd(Math.round(x * 9), 2, Math.round(z * 9)) > 0.5 ? 0x7f838a : 0x757a82,
                            { skip: 'y-' }
                        );
            }
            const wall = (a, b, y0) => arkB(a, y0 || 0, 104.4, b, 3.78, 104.62, W, S);
            wall(-18.9, -10.1);
            wall(-7.9, 7.9);
            wall(10.1, 18.9);
            for (const s of [-1, 1]) {
                wall(s * 9 - 1.1, s * 9 + 1.1, 2.5);
                for (const e of [-1, 1]) arkB(s * 9 + e * 1.1, 0, 104.1, s * 9 + e * 1.24, 2.62, 104.72, AKC.or, S);
                arkB(s * 9 - 1.24, 2.5, 104.1, s * 9 + 1.24, 2.64, 104.72, AKC.or, S);
                arkStair(s * 14.6, s * 16.2, 104.6, 4.2, 111.5, 0);
                arkSconce(s * 6.9, 2.1, 104.62, 0, 1);
                arkSconce(s * 11.1, 2.1, 104.62, 0, 1);
            }
            for (const z of [107, 112.9, 118.6]) {
                for (const s of [-1, 1]) {
                    arkB(s * 6.55, 0, z - 0.3, s * 7.15, 3.8, z + 0.3, 0x55534e, S);
                    arkB(s * 6.5, 0, z - 0.35, s * 7.2, 0.5, z + 0.35, AKC.or);
                    ark.obs.push([s > 0 ? 6.5 : -7.2, z - 0.35, s > 0 ? 7.2 : -6.5, z + 0.35]);
                }
                arkB(-7.2, 3.3, z - 0.22, 7.2, 3.82, z + 0.22, 0x55534e, S);
            }
            for (const x of [-4.4, 4.4, -9.2, 9.2, -12.8, 12.8]) {
                const y = Math.abs(x) < 7 ? 2.72 : 2.55;
                arkB(x - 0.3, y, 104.7, x + 0.3, y + 0.05, 117, 0x3a3d43, S);
                for (let i = 0; i < 5; i++)
                    arkTube(
                        x - 0.2 + i * 0.1,
                        y + 0.09,
                        104.7,
                        x - 0.2 + i * 0.1,
                        y + 0.09,
                        117,
                        0.035,
                        [0x1b4a7a, 0xa8521e, 0x24272d, 0x2d6a4a, 0x24272d][i],
                        6
                    );
                for (let z = 107.4; z < 117; z += 1.6) arkTube(x, 2.16, z, x, y, z, 0.05, 0x24272d, 6);
            }
            for (const s of [-1, 1]) arkTube(s * 2.1, 3.25, 104.6, s * 2.1, 3.25, 121.5, 0.2, 0x5a6068, 12);
            for (const s of [-1, 1])
                for (const [z, n] of [
                    [107.6, 7],
                    [113.5, 5],
                ]) {
                    const L = n * 0.64,
                        a = s > 0;
                    arkRack(s * 3.5, a ? z + L : z, a ? Math.PI / 2 : -Math.PI / 2, n);
                    arkRack(s * 5.3, a ? z : z + L, a ? -Math.PI / 2 : Math.PI / 2, n);
                    arkRack(s * 8.35, a ? z + L : z, a ? Math.PI / 2 : -Math.PI / 2, n);
                    arkRack(s * 10.15, a ? z : z + L, a ? -Math.PI / 2 : Math.PI / 2, n);
                    if (n > 5) arkRack(s * 12.4, a ? z + L : z, a ? Math.PI / 2 : -Math.PI / 2, n);
                }
            for (const z of [107, 111, 115.5, 119.5])
                for (const x of [0, -6.7, 6.7]) {
                    if (x) continue;
                    arkB(x - 0.7, 3.42, z - 0.12, x + 0.7, 3.5, z + 0.12, 0x24272d);
                    arkB(x - 0.64, 3.4, z - 0.08, x + 0.64, 3.42, z + 0.08, 0xd8f0ff, { glow: true });
                    ark.halo.push([AK.x + x, AK.y1 + 3.35, z, 3.2, [0.12, 0.2, 0.26]]);
                }
            for (const [a, b, i] of [
                [-5.6, -2.0, 4],
                [-1.8, 1.8, 0],
                [2.0, 5.6, 3],
            ]) {
                arkB(a - 0.06, 0.94, 104.62, b + 0.06, 3.02, 104.7, 0x101215);
                arkPane(
                    [
                        [AK.x + a, AK.y1 + 1.0, 104.715],
                        [AK.x + b, AK.y1 + 1.0, 104.715],
                        [AK.x + b, AK.y1 + 2.96, 104.715],
                        [AK.x + a, AK.y1 + 2.96, 104.715],
                    ],
                    i
                );
            }
            arkDesk(0, 118.9, 0, 4.2, { s: 4, b: [-1, 1] });
            arkChair(0, 118.0, Math.PI);
            for (const [x, z] of [
                [-8.6, 119.6],
                [8.6, 119.6],
                [-7.4, 120.4],
            ]) {
                dpTube([AK.x + x, AK.y1, z], [AK.x + x, AK.y1 + 1.5, z], 0.42, 0.42, 0x8a9098, 16);
                dpTube([AK.x + x, AK.y1 + 1.5, z], [AK.x + x, AK.y1 + 1.7, z], 0.42, 0.16, 0x8a9098, 16);
                ark.obs.push([x - 0.45, z - 0.45, x + 0.45, z + 0.45]);
            }
        },
        lab: (g) => {
            for (const [x, t] of [
                [-9, '中継室'],
                [9, '動力室'],
            ])
                hqLabel(g, t, 1.4, 0.24, '#6e3412', '#ffe9c4', AK.x + x, AK.y1 + 2.86, 104.64, 0);
        },
    },
    {
        lv: -4.2,
        see: (z, x, y) => z > 93 && z < 128 && y < AK.y1 - 1.2,
        lamps: () => [
            arkL(-9, 2.0, 95.4, 0.95, 9, 'c'),
            arkL(-13.5, 3.3, 100.5, 0.75, 7, 'y'),
            arkL(-4.5, 3.3, 100.5, 0.75, 7, 'y'),
            arkL(-9, 3.3, 103, 0.6, 6, 'y'),
        ],
        amb: [0.075, 0.08, 0.09],
        fn: () => {
            const S = { seg: 0.8 },
                x0 = -17,
                x1 = -1,
                a = 94,
                b = 104.4,
                H = 3.78;
            arkB(x0, -0.3, a, x1, 0, b, 0x4a4c56, S);
            arkB(x0, H, a, x1, H + 0.1, b, 0x1c1c20, S);
            arkB(x0 - 0.2, 0, a, x0, H, b, 0x4c4a48, S);
            arkB(x1, 0, a, x1 + 0.2, H, b, 0x4c4a48, S);
            arkB(x0, 0, a - 0.2, x1, H, a, 0x35343a, S);
            arkB(x0, 0, b - 0.02, -10.1, H, b, 0x4c4a48, S);
            arkB(-7.9, 0, b - 0.02, x1, H, b, 0x4c4a48, S);
            arkB(-10.1, 2.5, b - 0.02, -7.9, H, b, 0x4c4a48, S);
            for (const x of [x0 + 0.02, x1 - 0.02]) {
                const n = x < -9 ? 1 : -1;
                for (let z = a + 0.7; z < b - 0.9; z += 0.95)
                    for (let y = 0.5; y < 3.2; y += 0.95)
                        arkB(
                            x,
                            y,
                            z,
                            x + n * (0.06 + 0.07 * ((Math.round(z * 10) + Math.round(y * 10)) % 2 ? 1 : 0)),
                            y + 0.86,
                            z + 0.86,
                            (Math.round(z * 10) + Math.round(y * 10)) % 2 ? 0x5a4236 : 0x3e4048
                        );
            }
            arkB(-12.55, 0.28, a, -5.45, 3.62, a + 0.12, 0x0c0d11, S);
            for (const s of [-1, 1])
                for (let i = 0; i < 3; i++) {
                    const c = -9 + s * 5.35,
                        y = 0.42 + i * 1.08;
                    arkB(c - 1.2, y - 0.05, a, c + 1.2, y + 0.97, a + 0.1, 0x0c0d11);
                    arkPane(
                        [
                            [AK.x + c - 1.13, AK.y1 + y, a + 0.11],
                            [AK.x + c + 1.13, AK.y1 + y, a + 0.11],
                            [AK.x + c + 1.13, AK.y1 + y + 0.92, a + 0.11],
                            [AK.x + c - 1.13, AK.y1 + y + 0.92, a + 0.11],
                        ],
                        s < 0 ? [6, 1, 0][i] : [2, 3, 7][i]
                    );
                }
            for (const [x, z, w, k] of [
                [-12.4, 98.6, 3.6, 3],
                [-5.6, 98.6, 3.6, 2],
                [-9, 98.6, 2.6, 1],
            ]) {
                arkLow(x, z, Math.PI, w, k);
                for (const d of w > 3 ? [-0.8, 0.9] : [0.1]) arkChair(x + d, z + 0.85, 0.1 * d);
            }
            for (const [x, w] of [
                [-13.6, 3.4],
                [-4.4, 3.4],
            ]) {
                arkLow(x, 101.8, Math.PI, w, 5);
                arkChair(x - 0.7, 102.6, 0);
                arkChair(x + 0.8, 102.6, 0.2);
            }
            for (const x of [-13.5, -9, -4.5]) {
                arkB(x - 0.9, H - 0.08, 100.2, x + 0.9, H, 100.5, 0x24272d);
                arkB(x - 0.84, H - 0.1, 100.24, x + 0.84, H - 0.08, 100.46, 0xffe2a8, { glow: true });
                ark.halo.push([AK.x + x, AK.y1 + H - 0.2, 100.35, 2.4, [0.2, 0.16, 0.08]]);
            }
            arkTruss([-16.6, 3.3, 96.4], [-1.4, 3.3, 96.4], 0.35, 0x2b2a27);
            for (const x of [-14, -11.4, -6.6, -4]) {
                dpTube([AK.x + x, AK.y1 + 3.1, 96.4], [AK.x + x, AK.y1 + 2.78, 96.7], 0.12, 0.16, 0x1c1b19, 12);
                dpTube(
                    [AK.x + x, AK.y1 + 2.782, 96.698],
                    [AK.x + x, AK.y1 + 2.776, 96.704],
                    0.13,
                    0.13,
                    0xffe9b0,
                    12,
                    true
                );
                ark.halo.push([AK.x + x, AK.y1 + 2.7, 96.8, 0.9, [0.4, 0.3, 0.14]]);
            }
            ark.halo.push([AK.x - 9, AK.y1 + 2, 94.6, 9, [0.05, 0.075, 0.11]]);
        },
        lab: (g) => {
            const T = new THREE.Group();
            T.position.set(AK.x - 9, AK.y1 + 1.95, 94.14);
            g.add(T);
            if (lobbyTv.screenMat) lobbyTvFace(T, 5.6, 3.15, 0);
            ark.air = hqLabel(
                g,
                'ON AIR',
                1.1,
                0.3,
                '#a01a14',
                '#ffffff',
                AK.x - 9,
                AK.y1 + 2.92,
                104.36,
                Math.PI
            ).material;
        },
    },
    {
        lv: -4.2,
        see: (z, x, y) => z > 93 && z < 128 && y < AK.y1 - 1.2,
        lamps: () => [
            arkL(9, 1.9, 98.8, 2.0, 11, 'y'),
            arkL(3.5, 3.2, 102, 0.6, 6, 'y'),
            arkL(14.8, 3.2, 102, 0.6, 6, 'y'),
            arkL(15.6, 2.4, 97.4, 0.8, 4.5, 'c'),
            arkL(9, 0.3, 98.8, 0.8, 5, 'r'),
        ],
        amb: [0.085, 0.074, 0.062],
        fn: () => {
            const S = { seg: 0.7 },
                x0 = 1,
                x1 = 17,
                a = 94,
                b = 104.4,
                H = 3.78,
                W = 0x6e685e,
                X = AK.x + 9,
                Y = AK.y1,
                Z = 98.8,
                C = (y0, y1, r0, r1, c, gl) => dpTube([X, Y + y0, Z], [X, Y + y1, Z], r0, r1, c, 28, gl);
            arkFloor(x0, a, x1, b, 1.6);
            arkB(x0, H, a, x1, H + 0.1, b, 0x24231f, S);
            arkB(x0 - 0.2, 0, a, x0, H, b, W, S);
            arkB(x1, 0, a, x1 + 0.2, H, b, W, S);
            arkB(x0, 0, a - 0.2, x1, H, a, W, S);
            arkB(x0, 0, b - 0.02, 7.9, H, b, W, S);
            arkB(10.1, 0, b - 0.02, x1, H, b, W, S);
            arkB(7.9, 2.5, b - 0.02, 10.1, H, b, W, S);
            C(0, 0.34, 1.75, 1.75, 0x3a3833);
            C(0.34, 0.42, 1.75, 1.55, AKC.or);
            C(0.42, 0.8, 1.05, 0.95, 0x4c4a45);
            C(0.8, 0.9, 1.0, 1.0, AKC.orD);
            C(3.05, 3.2, 1.0, 1.0, AKC.orD);
            C(3.2, H, 0.95, 1.5, 0x4c4a45);
            for (let i = 0; i < 6; i++) {
                const q = (i / 6) * 6.283 + 0.26,
                    u = Math.sin(q),
                    v = Math.cos(q);
                hgrBeam(
                    [X + u * 0.92, Y + 0.85, Z + v * 0.92],
                    [X + u * 0.92, Y + 3.1, Z + v * 0.92],
                    0.09,
                    0.09,
                    0x2b2a27
                );
                hgrBeam(
                    [X + u * 1.7, Y + 0.3, Z + v * 1.7],
                    [X + u * 0.98, Y + 0.95, Z + v * 0.98],
                    0.16,
                    0.16,
                    0x55534e
                );
            }
            for (let i = 0; i < 24; i++) {
                const q = (i / 24) * 6.283,
                    e = ((i + 0.5) / 24) * 6.283,
                    P = (r, t) => [X + Math.sin(t) * r, Y + 0.012, Z + Math.cos(t) * r];
                hgrQuad(P(2.1, q), P(2.1, e), P(2.4, e), P(2.4, q), i % 2 ? 0x1c1b19 : 0xe0a020);
                hgrQuad(P(2.1, e), P(2.1, ((i + 1) / 24) * 6.283), P(2.4, ((i + 1) / 24) * 6.283), P(2.4, e), 0xe0a020);
            }
            ark.obs.push(
                [9 - 1.75, Z - 1.0, 9 + 1.75, Z + 1.0],
                [9 - 1.0, Z - 1.75, 9 + 1.0, Z + 1.75],
                [9 - 1.4, Z - 1.4, 9 + 1.4, Z + 1.4]
            );
            ark.halo.push([X, Y + 1.95, Z, 3.6, [0.85, 0.52, 0.16]], [X, Y + 1.95, Z, 8.5, [0.2, 0.12, 0.035]]);
            for (const [z, r, c] of [
                [94.8, 0.22, 0x5a5751],
                [95.4, 0.13, AKC.orD],
                [103.4, 0.18, 0x5a5751],
                [102.9, 0.09, AKC.steel],
            ]) {
                arkTube(1, 3.3, z, 17, 3.3, z, r, c, 12);
                for (let x = 2.4; x < 17; x += 3) arkTube(x, 3.3, z, x + 0.12, 3.3, z, r + 0.04, 0x2b2a27, 12);
            }
            for (const s of [-1, 1]) arkTube(9 + s * 1.2, 3.45, Z, 9 + s * 7.9, 3.45, Z, 0.16, AKC.or, 12);
            for (const z of [95.2, 97.4, 99.6, 101.8]) {
                arkB(1.1, 0, z - 0.8, 2.3, 2.0, z + 0.8, 0x4a5148, S);
                for (let i = 0; i < 9; i++)
                    arkB(2.3, 0.3, z - 0.66 + i * 0.16, 2.42, 1.7, z - 0.61 + i * 0.16, 0x363b35);
                for (const d of [-0.45, 0, 0.45]) {
                    dpTube([AK.x + 1.7, Y + 2.0, z + d], [AK.x + 1.7, Y + 2.35, z + d], 0.09, 0.05, 0xb8ae98, 10);
                    arkTube(1.7, 2.35, z + d, 1.7, 3.3, z + d, 0.02, 0x1c1b19, 5);
                }
            }
            ark.obs.push([1, 94.3, 2.45, 102.7]);
            arkB(16.55, 0.25, 96.0, 17, 2.75, 101.6, 0x3b3f45, S);
            arkB(16.5, 2.6, 95.95, 17, 2.75, 101.65, AKC.or, S);
            for (let i = 0; i < 3; i++) {
                const z = 97.0 + i * 1.8;
                arkB(16.5, 0.5, z - 0.75, 16.55, 2.45, z + 0.75, 0x565a61, S);
                arkB(16.46, 0.75, z - 0.3, 16.5, 1.05, z + 0.3, 0x14130f);
                for (let k = 0; k < 7; k++)
                    arkLedAt(16.45, 0.84, z - 0.24 + k * 0.075, k < 5 ? 0x4affa0 : 0xffc24a, 0.2 + k * 0.1);
                for (const d of [-0.62, 0.62])
                    for (const y of [0.6, 2.35])
                        dpTube([AK.x + 16.5, Y + y, z + d], [AK.x + 16.47, Y + y, z + d], 0.03, 0.03, AKC.steel, 8);
            }
            arkDesk(14.0, 95.3, Math.PI, 3.0, { s: 4, b: [1] });
            arkRack(5.2, 95.1, Math.PI, 3);
            arkSconce(5.6, 2.1, 104.38, 0, -1);
            arkSconce(12.4, 2.1, 104.38, 0, -1);
        },
        lab: (g) => {
            const X = AK.x + 9,
                Y = AK.y1,
                Z = 98.8;
            ark.coreM = hqMat({
                map: hqTex(256, 256, (k) => {
                    const D = k.createImageData(256, 256);
                    for (let y = 0; y < 256; y++)
                        for (let x = 0; x < 256; x++) {
                            const n =
                                    arkNoise(
                                        Math.sin((x / 256) * 6.283) * 2 + 9,
                                        y * 0.035,
                                        Math.cos((x / 256) * 6.283) * 2 + 9
                                    ) *
                                        0.6 +
                                    arkNoise(
                                        Math.sin((x / 256) * 6.283) * 5 + 20,
                                        y * 0.09,
                                        Math.cos((x / 256) * 6.283) * 5
                                    ) *
                                        0.4,
                                v = Math.pow(n, 1.6) * 1.7,
                                i = (y * 256 + x) * 4;
                            D.data[i] = Math.min(255, 150 + v * 190);
                            D.data[i + 1] = Math.min(255, 62 + v * 230);
                            D.data[i + 2] = Math.min(255, 10 + v * v * 210);
                            D.data[i + 3] = 255;
                        }
                    k.putImageData(D, 0, 0);
                }),
                fog: false,
            });
            hqAdd(g, new THREE.CylinderGeometry(0.6, 0.6, 2.2, 32, 1, true), ark.coreM, X, Y + 1.98, Z);
            ark.core = [ark.coreM];
            ark.rings = [0, 1, 2].map((i) => {
                const m = hqAdd(
                    g,
                    new THREE.TorusGeometry(1.18 + i * 0.05, 0.045, 8, 48, 4.6),
                    hqMat({ color: [0xffb347, 0x9fe6ff, 0xffd98a][i], fog: false }),
                    X,
                    Y + 1.4 + i * 0.55,
                    Z
                );
                m.rotation.x = Math.PI / 2;
                m.rotation.order = 'YXZ';
                m.userData.y = Y + 1.4 + i * 0.55;
                return m;
            });
            cmrBreaker(g, 0, [AK.x + 16.97, Y + 1.5, 103.1], [-1, 0, 0]);
            [
                ['地下1階 照明', '照明', '#2f7bd0', 'b1', () => hq.lt.on],
                ['この階の非常灯', '非常灯', '#b3261e', 'red', () => ark.red],
                ['門を開けたままにする', '門', '#8a5a1c', 'hold', () => ark.gate.keep],
            ].forEach(([t, s, c, k, on], i) => {
                const z = 97.0 + i * 1.8;
                arkBtn(g, s, c, [AK.x + 16.485, Y + 1.55, z], [-1, 0, 0], k, () => arkPull(k), on, 0.17);
                hqLabel(g, t, 1.3, 0.17, '#14130f', '#ffcf8a', AK.x + 16.49, Y + 2.12, z, -Math.PI / 2);
            });
        },
    },
    {
        lv: 4.4,
        see: (z, x, y) => z > 93 && z < 128 && x > AK.x + 8 && y > AK.y1 + 2,
        lamps: () => {
            const L = [
                arkL(23, 2.7, 98.8, 0.95, 7, 'y'),
                arkL(23, 2.7, 105.6, 0.85, 7, 'y'),
                arkL(22.9, 1.1, 104.4, 0.5, 3.5, 'w'),
            ];
            for (const x of [27.9, 31.5, 35.1])
                for (const z of [97.4, 102.2, 107]) L.push(arkL(x, 2.8, z, 0.8, 5.5, 'y'));
            return L;
        },
        amb: [0.09, 0.08, 0.064],
        fn: () => {
            const S = { seg: 0.9 },
                x0 = 20.7,
                x1 = 38,
                a = 94.4,
                b = 110,
                H = 3.3,
                W = 0x75695a;
            arkB(x0, -0.3, a, x1, 0, b, 0x57483a, S);
            for (let x = x0; x < x1; x += 0.9) arkB(x, -0.005, a, x + 0.02, 0.004, b, 0x2e251c);
            arkB(x0, H, a, x1, H + 0.1, b, 0x2b2620, S);
            arkB(x0 - 0.3, 0, a, x0, H, 97.9, W, S);
            arkB(x0 - 0.3, 0, 100.1, x0, H, b, W, S);
            arkB(x0 - 0.3, 2.6, 97.9, x0, H, 100.1, W, S);
            arkB(x1, 0, a, x1 + 0.2, H, b, W, S);
            arkB(x0, 0, a - 0.2, x1, H, a, W, S);
            arkB(x0, 0, b, x1, H, b + 0.2, W, S);
            for (let z = 96; z < 110; z += 3.4) arkB(x0, H - 0.26, z, x1, H, z + 0.22, 0x4a3522, S);
            for (const x of [26.1, 29.7, 33.3])
                for (const [z, w] of [
                    [95.0, 6.0],
                    [103.4, 6.0],
                ]) {
                    arkFiles(x, z + w, Math.PI / 2, w);
                    arkFiles(x + 1.28, z, -Math.PI / 2, w);
                }
            arkFiles(37.36, 109.6, Math.PI / 2, 15);
            for (const x of [27.9, 31.5, 35.1])
                for (const z of [97.4, 102.2, 107]) {
                    dpTube(
                        [AK.x + x + 0.35, AK.y1 + 2.72, z],
                        [AK.x + x + 0.35, AK.y1 + 2.9, z],
                        0.2,
                        0.06,
                        0x24403a,
                        14
                    );
                    dpTube(
                        [AK.x + x + 0.35, AK.y1 + 2.712, z],
                        [AK.x + x + 0.35, AK.y1 + 2.72, z],
                        0.16,
                        0.16,
                        0xfff0bc,
                        14,
                        true
                    );
                    arkTube(x + 0.35, 2.9, z, x + 0.35, H, z, 0.012, 0x1c1b19, 5);
                    ark.halo.push([AK.x + x + 0.35, AK.y1 + 2.66, z, 1.4, [0.4, 0.31, 0.14]]);
                }
            arkB(21.9, 0.72, 103.0, 23.7, 0.78, 107.0, AKC.wood, S);
            for (const x of [22.0, 23.5])
                for (const z of [103.1, 106.8]) arkB(x, 0, z, x + 0.1, 0.72, z + 0.1, 0x3b2a1b);
            ark.obs.push([21.85, 102.95, 23.75, 107.05]);
            for (const z of [104.1, 106.0]) {
                arkTube(22.9, 0.78, z, 22.9, 1.12, z, 0.02, 0xb08a3a, 8);
                arkB(22.72, 1.1, z - 0.22, 23.08, 1.2, z + 0.22, 0x1f6a4a);
                arkB(22.75, 1.09, z - 0.19, 23.05, 1.1, z + 0.19, 0xfff0bc, { glow: true });
                ark.halo.push([AK.x + 22.9, AK.y1 + 1.05, z, 1.0, [0.4, 0.33, 0.16]]);
                arkB(22.3, 0.785, z - 0.2, 22.6, 0.8, z + 0.22, 0xe8e2d0);
            }
            for (const z of [103.9, 105.9]) {
                arkChair(21.3, z, -Math.PI / 2, true);
                arkChair(24.4, z, Math.PI / 2, true);
            }
            for (const d of [0, 0.5])
                hgrBeam([AK.x + 25.2, AK.y1, 99.0 + d], [AK.x + 26.0, AK.y1 + 2.8, 99.0 + d], 0.05, 0.05, AKC.wood);
            for (let i = 1; i < 9; i++)
                arkB(25.2 + i * 0.089 - 0.03, i * 0.31, 99.0, 25.2 + i * 0.089 + 0.03, i * 0.31 + 0.03, 99.5, AKC.wood);
            arkB(21.6, 0.95, 109.9, 25.2, 2.75, 110, 0x14130f);
            arkPane(
                [
                    [AK.x + 25.1, AK.y1 + 1.0, 109.89],
                    [AK.x + 21.7, AK.y1 + 1.0, 109.89],
                    [AK.x + 21.7, AK.y1 + 2.7, 109.89],
                    [AK.x + 25.1, AK.y1 + 2.7, 109.89],
                ],
                7
            );
            arkPut(22.6, 94.5, Math.PI, () => {
                for (let i = 0; i < 1; i++) {
                    hgrBox(-1.4, 0, -0.55, 1.4, 1.3, 0, 0x4c4a45, { seg: 0.6 });
                    for (let k = 0; k < 4; k++)
                        for (let j = 0; j < 4; j++) {
                            hgrBox(
                                -1.36 + k * 0.69,
                                0.06 + j * 0.31,
                                -0.565,
                                -0.71 + k * 0.69,
                                0.33 + j * 0.31,
                                -0.55,
                                0x5d5a53
                            );
                            hgrBox(
                                -1.13 + k * 0.69,
                                0.2 + j * 0.31,
                                -0.585,
                                -0.94 + k * 0.69,
                                0.23 + j * 0.31,
                                -0.565,
                                AKC.steel
                            );
                        }
                }
            });
            ark.obs.push([21.2, 94.4, 24.0, 95.1]);
        },
    }
);
function arkLedAt(x, y, z, c, r) {
    const X = AK.x + x,
        Y = AK.y1 + y;
    ark.leds.push([
        [
            [X, Y, z],
            [X, Y, z + 0.045],
            [X, Y + 0.11, z + 0.045],
            [X, Y + 0.11, z],
        ],
        hgrRgb(c),
        r,
    ]);
}

function arkCap2(g, fn) {
    const m = arkCap(fn, [arkL(-16, 2, 99.2, 1, 6, 'y')], [0.2, 0.18, 0.15]);
    g.add(m);
}

function arkTable() {
    const X = AK.x,
        Y = AK.y1,
        Z = AK_MAP.z,
        C = (y0, y1, r0, r1, c, gl) => dpTube([X, Y + y0, Z], [X, Y + y1, Z], r0, r1, c, 40, gl);
    C(0, 0.12, 1.9, 1.9, 0x2b2a27);
    C(0.12, 0.8, 1.15, 1.35, 0x3a3834);
    C(0.8, 1.0, 2.05, 1.95, 0x35332f);
    C(1.0, 1.03, 1.95, 1.9, AKC.or);
    C(1.03, 1.05, 1.86, 1.86, 0x0b2026);
    for (let i = 0; i < 40; i++) {
        const a = (i / 40) * 6.2832,
            b = ((i + 1) / 40) * 6.2832,
            P = (r, y, t) => [X + Math.sin(t) * r, Y + y, Z + Math.cos(t) * r];
        dpQ(
            P(1.97, 1.02, a),
            P(1.97, 1.02, b),
            P(2.32, 0.84, b),
            P(2.32, 0.84, a),
            [X, Y - 5, Z],
            i % 10 ? 0x2a2926 : AKC.or
        );
        dpQ(P(2.32, 0.84, a), P(2.32, 0.84, b), P(2.05, 0.7, b), P(2.05, 0.7, a), [X, Y + 0.9, Z], AKC.orD);
        dpQ(P(1.28, 0.3, a), P(1.28, 0.3, b), P(1.28, 0.36, b), P(1.28, 0.36, a), [X, Y + 0.33, Z], 0x7fe6ff, true);
    }
    ark.halo.push([X, Y + 1.5, Z, 5.2, [0.05, 0.16, 0.2]]);
    ark.obs.push([-2.3, Z - 0.95, 2.3, Z + 0.95], [-0.95, Z - 2.3, 0.95, Z + 2.3], [-1.65, Z - 1.65, 1.65, Z + 1.65]);
}

function arkTableLab(g) {
    arkMapBuild(g);
    const Z = AK_MAP.z;
    [
        ['放送', '#c9202f', 'pa'],
        ['警報', '#b3541a', 'al'],
        ['消灯', '#34406a', 'dk'],
        ['照明', '#2f7bd0', 'lc'],
        ['音楽', '#2b8a6a', 'bg'],
        ['ポッド', '#8a5a1c', 'lk'],
        ['昇降', '#4c5568', 'st'],
        ['散水', '#1f8fb8', 'sp'],
        ['低重力', '#5a3fb8', 'lg'],
        ['紙吹雪', '#c2458c', 'cf'],
        ['花火', '#7a35b0', 'fw'],
        ['復旧', '#5b2230', 'rs'],
    ].forEach(([t, c, k], i) => {
        const a = Math.PI + (5.5 - i) * 0.232,
            r = 2.145;
        arkBtn(
            g,
            t,
            c,
            [AK.x + Math.sin(a) * r, AK.y1 + 0.945, Z + Math.cos(a) * r],
            [Math.sin(a) * 0.52, 1, Math.cos(a) * 0.52],
            't' + i,
            k === 'pa' ? secOpenPa : () => secCtl(k),
            k === 'lc' ? () => sec.ctl.lc : FAC_NAME[k] ? () => sec.ctl[k] : undefined,
            0.115
        );
    });
    const Y = AK.y1 + 3.96;
    if (sec.built) {
        hqAdd(g, new THREE.PlaneGeometry(4.6, 2.59), hqMat({ map: sec.big.texture }), AK.x - 9.4, Y, 94.14);
        const o = hqAdd(
            g,
            new THREE.PlaneGeometry(4.6, 2.59),
            hqMat({ map: sec.ov.t, transparent: true, depthWrite: false }),
            AK.x - 9.4,
            Y,
            94.15
        );
        o.renderOrder = 4;
    }
    if (lobbyTv.screenMat) {
        const T = new THREE.Group();
        T.position.set(AK.x + 9.4, Y, 94.14);
        g.add(T);
        lobbyTvFace(T, 4.6, 2.59, 0);
    }
    hqLabel(g, '広間の監視', 1.5, 0.24, '#6e3412', '#ffe9c4', AK.x - 9.4, AK.y1 + 2.43, 94.22, 0);
    hqLabel(g, '試合の中継', 1.5, 0.24, '#6e3412', '#ffe9c4', AK.x + 9.4, AK.y1 + 2.43, 94.22, 0);
}

function arkFixRemotes() {
    if (!ark || !ark.lift.moving || gameMode !== 'lobby') return;
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (!m) continue;
        const q = m.position;
        if (q.z > AK.c0 && q.z < AK.c1 && Math.abs(q.x - AK.x) < AK.cw && Math.abs(q.y - ark.lift.y) < 5)
            q.y = ark.lift.y;
    }
}
