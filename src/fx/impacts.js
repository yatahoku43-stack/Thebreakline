// 壁や地面に弾が当たった時の弾け
// 閃光・火花の筋・飛び散る破片・土ぼこり・弾の跡。全部1回の描画にまとめた使い回しの入れ物で、数には上限がある
// 弾の跡は「掛け算の合成」、光は「足し算の合成」で描く(透明つきの絵にすると、iOS Safari で色のノイズが出るため)
const IMP = { holes: 90, holeLife: 14, glows: 220, chips: 160 };
const imp = { hole: null, glow: null, chip: null, frame: 0, budget: 0, acc: 0 };
const _im = {
    m: new THREE.Matrix4(),
    p: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    s: new THREE.Vector3(),
    n: new THREE.Vector3(),
    a: new THREE.Vector3(),
    b: new THREE.Vector3(),
    c: new THREE.Vector3(),
    col: new THREE.Color(),
    z: new THREE.Vector3(0, 0, 1),
    cam: new THREE.Vector3(),
};

function impPool(cap, geo, mat, attrs) {
    const mesh = new THREE.InstancedMesh(geo, mat, cap);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.raycast = () => {};
    mesh.userData.noMerge = true;
    const A = {};
    for (const k in attrs) {
        A[k] = new THREE.InstancedBufferAttribute(new Float32Array(cap * attrs[k]), attrs[k]);
        A[k].setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute(k, A[k]);
    }
    scene.add(mesh);
    return { mesh, A, cap, list: [] };
}
const IMP_VS =
    'attribute vec4 iA; attribute vec3 iC; varying vec2 vP; varying vec4 vA; varying vec3 vC; void main() { vP = position.xy * 2.0; vA = iA; vC = iC; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }';
function impInit() {
    if (imp.hole) return;

    // 弾の跡: 真ん中の黒い穴+欠けた明るい縁+放射状のひび+すすけた輪。形は種(iA.y)で1つずつ変わる
    imp.hole = impPool(
        IMP.holes,
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.MultiplyBlending,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            polygonOffsetUnits: -4,
            vertexShader: IMP_VS,
            fragmentShader:
                'varying vec2 vP; varying vec4 vA; varying vec3 vC; float h(float x) { return fract(sin(x * 91.7 + vA.y * 13.1) * 4375.5); } void main() { float r = length(vP), a = atan(vP.y, vP.x) / 6.28318 + 0.5, k = a * 9.0, i = floor(k), f = fract(k); float j = mix(h(i), h(mod(i + 1.0, 9.0)), smoothstep(0.0, 1.0, f)); float hole = smoothstep(0.17 + j * 0.05, 0.13 + j * 0.05, r); float chip = smoothstep(0.34 + j * 0.16, 0.30 + j * 0.16, r); float c = a * 7.0, ci = floor(c), cf = abs(fract(c) - 0.5 + (h(ci + 40.0) - 0.5) * 0.5 + sin(r * 21.0 + ci) * 0.035); float crack = smoothstep(0.055, 0.015, cf * r * 1.3) * step(r, 0.45 + h(ci + 20.0) * 0.5) * step(0.25, r); float soot = smoothstep(1.0, 0.15, r) * 0.30; vec3 col = vec3(1.0 - soot); col = mix(col, vec3(0.62), chip * 0.8); col = mix(col, vec3(0.38), crack * 0.8); col = mix(col, vec3(0.05), hole); col = mix(vec3(1.0), col, vA.x); gl_FragColor = vec4(col, 1.0); }',
        }),
        { iA: 4, iC: 3 }
    );
    imp.hole.mesh.renderOrder = 1;

    // 光: iA.z=0 は火花の筋、1 は当たった瞬間の星形の閃光、2 は広がる輪
    imp.glow = impPool(
        IMP.glows,
        new THREE.PlaneGeometry(1, 1),
        new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            vertexShader: IMP_VS,
            fragmentShader:
                'varying vec2 vP; varying vec4 vA; varying vec3 vC; void main() { float r = length(vP), v; if (vA.z < 0.5) { float t = vP.x * 0.5 + 0.5; v = pow(max(0.0, 1.0 - abs(vP.y)), 2.0) * smoothstep(0.0, 0.85, t) * smoothstep(1.0, 0.93, t); } else if (vA.z < 1.5) { float a = atan(vP.y, vP.x) + vA.y; float s = pow(abs(cos(a * 2.5)), 18.0) + 0.7 * pow(abs(cos(a * 3.5 + 1.0)), 30.0); v = max(0.0, 1.0 - r) * (s * 0.9 + 0.25) + pow(max(0.0, 1.0 - r * 2.4), 1.5) * 1.8; } else { v = smoothstep(0.62, 0.86, r) * smoothstep(1.0, 0.90, r) * 0.5; } vec3 c = mix(vC, vec3(1.0, 0.97, 0.88), clamp(v - 0.55, 0.0, 1.0)); gl_FragColor = vec4(c * v * vA.x, 1.0); }',
        }),
        { iA: 4, iC: 3 }
    );
    imp.glow.mesh.renderOrder = 3;
    imp.chip = impPool(
        IMP.chips,
        new THREE.TetrahedronGeometry(1, 0),
        new THREE.MeshLambertMaterial({ color: 0xffffff }),
        {}
    );
    imp.chip.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(IMP.chips * 3), 3);
    imp.chip.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
}

function impPush(P, o) {
    if (P.list.length >= P.cap) P.list.shift();
    P.list.push(o);
    return o;
}

// 当たった面の色(材質の色。頂点に色があればそこから)
function impSurface(hit, out) {
    out.setRGB(0.62, 0.62, 0.64);
    const o = hit && hit.object;
    if (!o || !o.material) return out;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (m.color) out.copy(m.color);
    const c = m.vertexColors && o.geometry && o.geometry.attributes.color,
        f = hit.face;
    if (c && f) {
        out.r *= c.getX(f.a);
        out.g *= c.getY(f.a);
        out.b *= c.getZ(f.a);
    }
    if (m.map) out.multiplyScalar(0.85);
    out.r = Math.max(out.r, 0.14);
    out.g = Math.max(out.g, 0.14);
    out.b = Math.max(out.b, 0.15);
    return out; // 真っ黒な壁でも破片が見えるように
}

function impBurst(point, color, hit, vel) {
    impInit();
    const lo = renderQuality === 'low' || cfg.liteFx,
        dist = camera.getWorldPosition(_im.cam).distanceTo(point);
    if (dist > 90) return;
    if (imp.frame !== fxFrameNo) {
        imp.frame = fxFrameNo;
        imp.budget = 0;
    }
    imp.budget++;
    const few = imp.budget > 3 ? 0.3 : imp.budget > 1 ? 0.6 : 1,
        K = few * (lo ? 0.5 : 1) * (dist > 45 ? 0.5 : 1); // 散弾のように一度に何発も当たる時は、1発ぶんを減らす
    const N = _im.n.set(0, 1, 0),
        has = !!(hit && hit.normal && hit.object);
    if (has) N.copy(hit.normal).transformDirection(hit.object.matrixWorld);
    if (vel && N.dot(vel) > 0) N.negate();
    const n = N.clone(),
        T = new THREE.Vector3(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize(),
        B = new THREE.Vector3().crossVectors(n, T),
        R = Math.random,
        surf = impSurface(hit, new THREE.Color()),
        at = point.clone().addScaledVector(n, 0.02);
    const refl = new THREE.Vector3();
    if (vel && vel.lengthSq() > 1) {
        refl.copy(vel).normalize();
        refl.addScaledVector(n, -2 * refl.dot(n));
    }
    const dir = (up, side) => {
        const a = R() * 6.2832,
            w = Math.sqrt(R()) * side;
        return new THREE.Vector3()
            .addScaledVector(n, up * (0.5 + R() * 0.7))
            .addScaledVector(T, Math.cos(a) * w)
            .addScaledVector(B, Math.sin(a) * w);
    };
    if (has) {
        const L = imp.hole.list;
        for (let i = L.length - 1; i >= 0; i--) if (L[i].p.distanceToSquared(point) < 0.0036) L.splice(i, 1); // 同じ所に当て続けても、真っ黒な塊にしない
        const s = (0.13 + R() * 0.05) * (dist > 20 ? 1.3 : 1);
        impPush(imp.hole, {
            p: point.clone().addScaledVector(n, 0.006 + R() * 0.004),
            n: n.clone(),
            a: R() * 6.28,
            s,
            t: 0,
            seed: R() * 10,
            obj: hit.object,
            gm: gameMode,
            vis: impShown(hit.object),
        });
    }
    const c = new THREE.Color(color === undefined ? 0xffc46a : color).lerp(new THREE.Color(0xffa838), 0.55);
    impPush(imp.glow, {
        k: 1,
        p: at.clone().addScaledVector(n, 0.03),
        t: 0,
        L: 0.075,
        s: 0.55 + R() * 0.2,
        c,
        seed: R() * 6,
    });
    if (few === 1)
        impPush(imp.glow, {
            k: 2,
            p: at.clone(),
            n: n.clone(),
            t: 0,
            L: 0.16,
            s: 0.55,
            c: surf.clone().lerp(new THREE.Color(1, 1, 1), 0.5),
            seed: 0,
        });
    for (let i = 0, m = Math.round(9 * K); i < m; i++) {
        const v = dir(1, 0.9)
            .addScaledVector(refl, 0.5 * R())
            .normalize()
            .multiplyScalar(3.5 + R() * 6.5);
        impPush(imp.glow, { k: 0, p: at.clone(), v, t: 0, L: 0.16 + R() * 0.22, s: 0.014 + R() * 0.01, c, seed: 0 });
    }
    for (let i = 0, m = Math.round(6 * K); i < m; i++) {
        const v = dir(1, 0.75).multiplyScalar(1.8 + R() * 2.6);
        impPush(imp.chip, {
            p: at.clone(),
            v,
            t: 0,
            L: 0.55 + R() * 0.45,
            s: 0.012 + R() * 0.02,
            c: surf.clone().multiplyScalar(0.7 + R() * 0.45),
            ax: new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize(),
            w: 10 + R() * 22,
            y0: has && n.y > 0.7 ? point.y : -1e9,
        });
    }
    const dust = surf
        .clone()
        .lerp(new THREE.Color(0.8, 0.77, 0.72), 0.55)
        .getHex();
    for (let i = 0, m = Math.max(1, Math.round(4 * K)); i < m; i++) {
        const v = dir(0.9, 0.28).multiplyScalar(0.7 + R() * 1.5);
        fxSpawn('smoke', at, v, 0.35 + R() * 0.35, 0.035 + R() * 0.035, dust, { grow: 3.2, fade: 0.24, drag: 3.2 });
    }
}
let fxFrameNo = 1;
function impShown(o) {
    while (o && o !== scene && o.visible) o = o.parent;
    return o === scene;
}

function updateImpacts(dt) {
    fxFrameNo++;
    if (!imp.hole) return;
    const H = imp.hole,
        G = imp.glow,
        C = imp.chip,
        cam = camera.getWorldPosition(_im.cam);
    imp.acc += dt;
    const chk = imp.acc > 0.25;
    if (chk) imp.acc = 0;
    const fill = (P, draw) => {
        let k = 0;
        for (let i = P.list.length - 1; i >= 0; i--) {
            const o = P.list[i];
            o.t += dt;
            if (o.t >= (o.L || IMP.holeLife) || o.dead) {
                P.list.splice(i, 1);
            }
        }
        for (const o of P.list) draw(o, k++);
        P.mesh.count = k;
        P.mesh.visible = k > 0;
        if (k) {
            P.mesh.instanceMatrix.needsUpdate = true;
            for (const a in P.A) P.A[a].needsUpdate = true;
        }
    };
    fill(H, (o, i) => {
        if (chk && (o.gm !== gameMode || impShown(o.obj) !== o.vis)) o.dead = true; // 壁が消えた・場所を移った時は、跡も消す(当たり判定だけの壁は初めから見えていないので、当たった時の状態と比べる)
        _im.q.setFromUnitVectors(_im.z, o.n);
        _im.m.compose(o.p, _im.q, _im.s.set(o.s, o.s, 1));
        _im.m.multiply(_imR.makeRotationZ(o.a));
        H.mesh.setMatrixAt(i, _im.m);
        H.A.iA.setXYZW(i, Math.min(1, (IMP.holeLife - o.t) / 2.5), o.seed, 0, 0);
    });
    fill(G, (o, i) => {
        const u = o.t / o.L;
        let a = 1 - u,
            s = o.s;
        if (o.k === 0) {
            o.v.y -= 11 * dt;
            o.v.multiplyScalar(Math.max(0, 1 - 2.2 * dt));
            o.p.addScaledVector(o.v, dt);
            const sp = o.v.length(),
                len = Math.min(0.55, 0.03 + sp * 0.034) * (1 - u * 0.5);
            _im.a.copy(o.v).multiplyScalar(1 / (sp || 1));
            _im.b.copy(cam).sub(o.p).normalize();
            _im.c.crossVectors(_im.b, _im.a).normalize();
            _im.b.crossVectors(_im.a, _im.c);
            _im.m
                .makeBasis(_im.a.multiplyScalar(len), _im.c.multiplyScalar(s * (1.2 - u * 0.7)), _im.b)
                .setPosition(o.p);
            a = Math.min(1, (1 - u) * 1.8) * 1.5;
        } else if (o.k === 1) {
            s *= 0.75 + u * 0.6;
            _im.m.compose(
                o.p,
                camera.quaternion.lengthSq() ? camera.getWorldQuaternion(_im.q) : _im.q,
                _im.s.set(s, s, 1)
            );
            a = (1 - u * u) * 1.2;
        } else {
            s *= 0.25 + 0.85 * Math.sqrt(u);
            _im.m.compose(o.p, _im.q.setFromUnitVectors(_im.z, o.n), _im.s.set(s, s, 1));
            a = (1 - u) * 0.4;
        }
        G.mesh.setMatrixAt(i, _im.m);
        G.A.iA.setXYZW(i, a, o.seed, o.k, 0);
        G.A.iC.setXYZ(i, o.c.r, o.c.g, o.c.b);
    });
    fill(C, (o, i) => {
        o.v.y -= 13 * dt;
        o.p.addScaledVector(o.v, dt);
        if (o.p.y < o.y0 + o.s && o.v.y < 0) {
            o.p.y = o.y0 + o.s;
            o.v.y *= -0.35;
            o.v.x *= 0.6;
            o.v.z *= 0.6;
            o.w *= 0.5;
        }
        const s = o.s * Math.min(1, (o.L - o.t) * 6);
        _im.m.compose(o.p, _im.q.setFromAxisAngle(o.ax, o.t * o.w), _im.s.set(s, s * 0.7, s * 1.2));
        C.mesh.setMatrixAt(i, _im.m);
        C.mesh.setColorAt(i, o.c);
    });
    if (C.mesh.count) C.mesh.instanceColor.needsUpdate = true;
}
const _imR = new THREE.Matrix4();

// 当てた時の数字
// 文字は大きめの解像度で絵に描いておき、縮めて見せる(前は文字の輪郭をCSSで太らせていて、拡大した時にぼやけていた)
// 1文字ずつ: 斜め下へ重ねた厚み → 黒いふち → 単色の面
const DMG_ST = {
    n: { face: '#ffffff', side: '#7d8493', rim: '#0b0f1a' }, // 胴体: 白
    h: { face: '#ff2a2a', side: '#8a0d0d', rim: '#210202' }, // 頭: 赤
};
const DMG_FONT = '900 {S}px "Avenir Next", "Segoe UI Black", "Arial Black", "Helvetica Neue", "Segoe UI", sans-serif',
    DMG_PX = 88,
    DMG_PAD = 16; // DMG_PX は絵の中の文字の大きさ。画面では24〜36pxなので、2〜3倍の細かさになる
const dmgGl = {};
function dmgGlyph(ch, k) {
    const id = k + ch;
    if (dmgGl[id]) return dmgGl[id];
    const S = DMG_ST[k],
        cv = document.createElement('canvas'),
        c = cv.getContext('2d'),
        f = DMG_FONT.replace('{S}', DMG_PX);
    c.font = f;
    const w = Math.ceil(c.measureText(ch).width);
    cv.width = w + DMG_PAD * 2 + 12;
    cv.height = Math.ceil(DMG_PX * 1.02) + DMG_PAD * 2 + 10;
    const x = DMG_PAD,
        y = DMG_PAD + DMG_PX * 0.84;
    c.font = f;
    c.lineJoin = 'round';
    c.textBaseline = 'alphabetic';
    const D = 9;
    c.lineWidth = 15;
    c.strokeStyle = S.rim;
    for (let i = 0; i <= D; i += 3) c.strokeText(ch, x + i * 0.45, y + i); // 厚みごと囲む黒いふち
    for (let i = D; i >= 1; i--) {
        c.fillStyle = S.side;
        c.strokeStyle = c.fillStyle;
        c.lineWidth = 3;
        c.strokeText(ch, x + i * 0.45, y + i);
        c.fillText(ch, x + i * 0.45, y + i);
    }
    c.strokeStyle = S.rim;
    c.lineWidth = 5;
    c.strokeText(ch, x, y);
    c.fillStyle = S.face;
    c.fillText(ch, x, y);
    return (dmgGl[id] = { cv, w });
}

function dmgPaint(p) {
    const s = formatDamageNumber(p.total),
        k = p.head ? 'h' : 'n',
        G = [...s].map((ch) => dmgGlyph(ch, k)),
        H = G[0].cv.height,
        W = G.reduce((a, g) => a + g.w - 2, 0) + DMG_PAD * 2 + 12,
        cv = p.cv,
        c = cv.getContext('2d');
    cv.width = W;
    cv.height = H;
    let x = 0;
    for (const g of G) {
        c.drawImage(g.cv, x, 0);
        x += g.w - 2;
    }
    const px = (p.head ? 34 : 27) + Math.min(9, p.total / 14),
        z = px / DMG_PX;
    cv.style.width = (W * z).toFixed(2) + 'px';
    cv.style.height = (H * z).toFixed(2) + 'px'; // 大きいダメージほど少し大きい
}
const damagePopups = [];
const DAMAGE_POPUP_LIFE = 0.9;
const DAMAGE_POPUP_RISE = 0.6;

const DAMAGE_POPUP_STACK_WINDOW = 1.0;
const DAMAGE_POPUP_FADE = 0.45;
const damagePopupStacks = new Map();
let damagePopupClock = 0;

function damagePopupStackKey(weaponKind, targetKey) {
    if (!weaponKind || !targetKey) return null;
    return weaponKind + '@' + targetKey;
}

function dummyPopupTargetKey(dummy) {
    return dummy ? 'd:' + dummy.uuid : null;
}

function remotePopupTargetKey(remoteId) {
    return remoteId ? 'p:' + remoteId : null;
}

function resetDamagePopupStacks() {
    damagePopupStacks.clear();
}

function formatDamageNumber(n) {
    if (Number.isInteger(n)) return String(n);
    return String(Math.round(n * 10) / 10);
}

function createDamagePopup(worldPos, amount, isHeadshot, stackKey) {
    const el = document.createElement('div');
    el.className = 'damage-popup' + (isHeadshot ? ' headshot' : '');
    const inner = document.createElement('span');
    inner.className = 'damage-popup-inner';
    const cv = document.createElement('canvas');
    inner.appendChild(cv);
    el.appendChild(inner);
    document.body.appendChild(el);
    const p = {
        el,
        inner,
        cv,
        head: !!isHeadshot,
        worldPos: worldPos.clone(),
        life: DAMAGE_POPUP_LIFE,
        phase: 'pop',
        rise: 0,
        total: amount,
        stackKey: stackKey || null,
    };
    dmgPaint(p);
    damagePopups.push(p);
    return p;
}

const hitmEl = document.getElementById('hitm');
let hitmAnim = null;
function hitMark(head) {
    // レティクルのまわりの4つのくさび
    if (!cfg.hm) return;
    const a = 1 - (head ? cfg.hmHAlpha : cfg.hmAlpha) / 100;
    hitmEl.style.fill = head ? cfg.hmHCol : cfg.hmCol;
    hitmEl.classList.toggle('head', !!head);
    if (hitmAnim) hitmAnim.cancel();
    hitmAnim = hitmEl.animate(
        [
            { opacity: a, scale: 1.25 },
            { opacity: a, scale: 1, offset: 0.3 },
            { opacity: a, scale: 1, offset: 0.6 },
            { opacity: 0, scale: 1 },
        ],
        { duration: 260, easing: 'ease-out' }
    );
}

function spawnDamagePopup(worldPos, amount, isHeadshot, stackKey) {
    if (!(stackKey && stackKey.endsWith('@self'))) hitMark(isHeadshot);
    if (!cfg.dmg) return;
    if (stackKey) {
        const st = damagePopupStacks.get(stackKey);
        if (st && damagePopupClock - st.lastAt <= DAMAGE_POPUP_STACK_WINDOW) {
            st.total += amount;
            st.lastAt = damagePopupClock;
            const p = st.popup;
            if (p && damagePopups.indexOf(p) >= 0) {
                p.worldPos.copy(worldPos);
                p.total = st.total;
                if (isHeadshot) {
                    p.head = true;
                    p.el.classList.add('headshot');
                }
                dmgPaint(p);
                p.phase = 'hold';
                p.life = DAMAGE_POPUP_STACK_WINDOW;
                p.inner.classList.remove('stack-out');
                p.inner.classList.remove('stack-bump');
                void p.inner.offsetWidth;
                p.inner.classList.add('stack-bump');
                return;
            }

            st.popup = createDamagePopup(worldPos, st.total, isHeadshot, stackKey);
            return;
        }
        damagePopupStacks.set(stackKey, {
            total: amount,
            lastAt: damagePopupClock,
            popup: createDamagePopup(worldPos, amount, isHeadshot, stackKey),
        });
        return;
    }
    createDamagePopup(worldPos, amount, isHeadshot, null);
}

function updateDamagePopups(delta) {
    damagePopupClock += delta;

    for (let i = damagePopups.length - 1; i >= 0; i--) {
        const p = damagePopups[i];
        p.life -= delta;
        if (p.life <= 0) {
            if (p.phase === 'hold') {
                p.phase = 'out';
                p.life = DAMAGE_POPUP_FADE;
                p.inner.classList.remove('stack-bump');
                void p.inner.offsetWidth;
                p.inner.classList.add('stack-out');
            } else {
                p.el.remove();
                damagePopups.splice(i, 1);
                continue;
            }
        }

        if (p.phase !== 'hold') {
            p.rise = Math.min(DAMAGE_POPUP_RISE, p.rise + delta * (DAMAGE_POPUP_RISE / DAMAGE_POPUP_LIFE));
        }
        const risenPos = p.worldPos.clone().add(new THREE.Vector3(0, p.rise, 0));
        const screen = risenPos.project(camera);
        if (screen.z > 1) {
            p.el.style.display = 'none';
            continue;
        }
        const sx = (screen.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (1 - (screen.y * 0.5 + 0.5)) * window.innerHeight;
        p.el.style.display = 'block';
        p.el.style.left = sx + 'px';
        p.el.style.top = sy + 'px';
    }

    for (const [key, st] of damagePopupStacks) {
        if (damagePopupClock - st.lastAt > DAMAGE_POPUP_STACK_WINDOW) damagePopupStacks.delete(key);
    }
}

const DUMMY_RESPAWN_DELAY = 2.0;

function dummyDownFinisher(dummy) {
    const code = typeof localFinisherCode === 'function' ? localFinisherCode() : 0;
    if (!code) return;
    const wp = new THREE.Vector3();
    dummy.getWorldPosition(wp);
    const q = dummy.getWorldQuaternion(new THREE.Quaternion());
    const yaw = new THREE.Euler().setFromQuaternion(q, 'YXZ').y;
    const c = spawnFinisherCorpse(
        code,
        wp.x,
        wp.y,
        wp.z,
        yaw,
        0xc9302a,
        true,
        false,
        finPushDir(wp.x, wp.z, player.position)
    );
    if (!c) return;
    const kids = dummy.userData.figureKids || [];
    dummy.userData.finHidden = kids.filter((k) => k.visible);
    for (const k of dummy.userData.finHidden) k.visible = false;

    dummy.userData.respawnTimer = Math.min(6.5, Math.max(DUMMY_RESPAWN_DELAY, (c.expireAt - Date.now()) / 1000 - 0.8));
}

function applyDamageToDummy(dummy, part, weaponKind, distance, pellets) {
    if (dummy.userData.respawnTimer > 0) return;

    const isHeadshot = part === 'head';

    const rawAmount = computeWeaponDamage(weaponKind, part, distance) * (pellets || 1) * (adminState.oneshot ? 100 : 1);
    if (isHeadshot) playHeadshotSound();
    else playBodyHitSound();

    const amount =
        weaponKind === 'epistol'
            ? Math.round(rawAmount * 1000) / 1000
            : weaponKind === 'dagger'
              ? Math.round(rawAmount * 10) / 10
              : Math.round(rawAmount);

    if (dummy.userData.isDpsDummy) {
        recordDpsHit(dummy, amount);
    } else {
        dummy.userData.health = Math.max(0, dummy.userData.health - amount);
    }

    const hitMesh = part === 'head' ? dummy.userData.headHit : dummy.userData.bodyHit;
    const worldPos = new THREE.Vector3();
    hitMesh.getWorldPosition(worldPos);

    spawnDamagePopup(worldPos, amount, isHeadshot, damagePopupStackKey(weaponKind, dummyPopupTargetKey(dummy)));
    cfgHitGlow(dummy);

    if (!dummy.userData.isDpsDummy && dummy.userData.health <= 0) {
        dummy.userData.respawnTimer = DUMMY_RESPAWN_DELAY;
        dummy.userData.headMesh.visible = false;
        dummy.userData.torsoMesh.visible = false;

        dummy.userData.headHit.visible = false;
        dummy.userData.bodyHit.visible = false;
        dummyDownFinisher(dummy);
        killSndPlay(true);
    }
}

function applyDamageToRemotePlayer(remoteId, part, weaponKind, distance, pellets) {
    const entry = remotePlayers[remoteId];
    if (!entry || entry.isDown) return;

    if (entry.remoteGameMode !== gameMode) return;
    if (isTeammate(remoteId)) return;

    const isHeadshot = part === 'head';
    const rawRemote = computeWeaponDamage(weaponKind, part, distance) * (pellets || 1);
    if (isHeadshot) playHeadshotSound();
    else playBodyHitSound();
    const amount =
        weaponKind === 'dagger' || weaponKind === 'epistol' ? Math.round(rawRemote * 10) / 10 : Math.round(rawRemote);

    const hitMesh = part === 'head' ? entry.mesh.userData.head : entry.mesh.userData.torso;
    const worldPos = new THREE.Vector3();
    cfgHitGlow(entry.mesh);
    hitMesh.getWorldPosition(worldPos);
    spawnDamagePopup(worldPos, amount, isHeadshot, damagePopupStackKey(weaponKind, remotePopupTargetKey(remoteId)));
    if (rankNow.on) rankNow.dd += amount;

    if (!onlineEnabled || !fbDb || !currentRoomId) return;
    const hitRef = fbDb.ref('rooms/' + currentRoomId + '/hits/' + noteMyHitOn(remoteId)).push();
    hitRef.set({ from: localPlayerId, part, weaponKind, amount, ts: Date.now() });
}
