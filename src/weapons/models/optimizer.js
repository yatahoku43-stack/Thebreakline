// ===== 武器の軽量化(wlt*) =====
// 1. 同じグループの中で一緒にしか動かない部品を、1つの形にまとめて1回で描く。色・粗さ・金属感・映り込みの強さは頂点に持たせ、
//    光の計算はもとの MeshStandardMaterial のまま(見た目は変わらない)。userData から指されている部品・透明な部品・絵を貼った部品は、まとめない
// 2. 1度作った武器を型として取っておき、2つ目からは写す。形は全員で共有する(人が増えた時・持ち替えた時に固まらない)
const WLT_NUM = ['color', 'roughness', 'metalness', 'envMapIntensity'];
const _wltMat = new Map(); // 同じ設定の材質は、武器が違っても1つを使い回す
function wltShade(sh) {
    sh.vertexShader =
        'attribute vec3 aPbr;\nvarying vec3 vPbr;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPbr = aPbr;');
    sh.fragmentShader =
        'varying vec3 vPbr;\n' +
        sh.fragmentShader
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPbr.x;')
            .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPbr.y;')
            .replace(
                '#include <envmap_common_pars_fragment>',
                '#include <envmap_common_pars_fragment>\n#define envMapIntensity vPbr.z'
            );
}
function wltKey() {
    return 'wlt';
}
function wltSig(m) {
    // 色などの数字を除いた設定が全部同じ材質だけを、まとめる
    if (
        !(m.isMeshStandardMaterial || m.isMeshBasicMaterial) ||
        m.isMeshPhysicalMaterial ||
        m.transparent ||
        m.vertexColors ||
        m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile
    )
        return null;
    const o = [];
    for (const k of Object.keys(m).sort()) {
        if (WLT_NUM.includes(k) || k === 'uuid' || k === 'name' || k === 'userData' || k === 'version' || k === 'id')
            continue;
        const v = m[k];
        if (v === undefined || v === null || typeof v === 'function') continue;
        if (v.isTexture) {
            if (k !== 'envMap') return null;
            o.push(k + ':' + v.uuid);
        } else if (v.isColor) o.push(k + ':' + v.r + ',' + v.g + ',' + v.b);
        else o.push(k + ':' + (typeof v === 'object' ? JSON.stringify(v) : v));
    }
    return m.type + '|' + o.join(',');
}
function wltMaterial(sig, src) {
    let m = _wltMat.get(sig);
    if (m) return m;
    m = src.clone();
    m.color.setRGB(1, 1, 1);
    m.vertexColors = true;
    m.userData = { plasticFinished: true };
    if (m.isMeshStandardMaterial) {
        m.onBeforeCompile = wltShade;
        m.customProgramCacheKey = wltKey;
    }
    _wltMat.set(sig, m);
    return m;
}
// 色の違う部品どうしで、同じ向きの面がぴったり重なっている物を探す。重なった所のチラつきの模様は、座標の丸めで決まる。まとめると模様が変わるので、もとのまま描く
function wltFights(root) {
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(),
        P = [],
        bad = new Set(),
        M = new THREE.Matrix4(),
        a = new THREE.Vector3(),
        b = new THREE.Vector3(),
        c = new THREE.Vector3(),
        n = new THREE.Vector3(),
        e = new THREE.Vector3();
    root.traverse((o) => {
        if (
            !o.isMesh ||
            !o.visible ||
            Array.isArray(o.material) ||
            (o.material.transparent && o.material.opacity <= 0.01)
        )
            return;
        const pos = o.geometry.attributes.position,
            ix = o.geometry.index,
            N = ix ? ix.count : pos.count,
            planes = [],
            box = new THREE.Box3(),
            at = (v, i) => v.fromBufferAttribute(pos, ix ? ix.getX(i) : i).applyMatrix4(M);
        M.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < N; i += 3) {
            at(a, i);
            at(b, i + 1);
            at(c, i + 2);
            n.subVectors(b, a).cross(e.subVectors(c, a));
            const l = n.length();
            if (l < 1e-9) continue;
            n.multiplyScalar(1 / l);
            const d = n.dot(a),
                t = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z];
            box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
            const q = planes.find((w) => w.x * n.x + w.y * n.y + w.z * n.z > 0.999995 && Math.abs(w.d - d) < 1e-5);
            if (q) q.t.push(t);
            else planes.push({ x: n.x, y: n.y, z: n.z, d, t: [t] });
        }
        P.push({ o, planes, box: box.expandByScalar(1e-4) });
    });
    const cut = (A, B, wa, wb) => {
        // 同じ面の上の2つの三角形が、広さを持って重なるか
        for (const [T, U, w] of [
            [A, B, wa],
            [B, A, wb],
        ])
            for (let i = 0; i < 3; i++) {
                const j = (i + 1) % 3,
                    ex = T[j * 3] - T[i * 3],
                    ey = T[j * 3 + 1] - T[i * 3 + 1],
                    ez = T[j * 3 + 2] - T[i * 3 + 2],
                    l = Math.hypot(ex, ey, ez) || 1;
                const x = (w.y * ez - w.z * ey) / l,
                    y = (w.z * ex - w.x * ez) / l,
                    z = (w.x * ey - w.y * ex) / l,
                    o = x * T[i * 3] + y * T[i * 3 + 1] + z * T[i * 3 + 2];
                if ([0, 3, 6].every((k) => x * U[k] + y * U[k + 1] + z * U[k + 2] - o < 1e-4)) return false;
            }
        return true;
    };
    for (let i = 0; i < P.length; i++)
        for (let j = i + 1; j < P.length; j++) {
            const p = P[i],
                q = P[j];
            if (p.o.material === q.o.material || (bad.has(p.o) && bad.has(q.o)) || !p.box.intersectsBox(q.box))
                continue;
            const both = p.o.material.side !== THREE.FrontSide || q.o.material.side !== THREE.FrontSide; // 裏も描く材質は、反対向きの面とも重なる
            const same = (u, v) => {
                const t = u.x * v.x + u.y * v.y + u.z * v.z;
                return (
                    (t > 0.9999 && Math.abs(u.d - v.d) < 2e-4) || (both && t < -0.9999 && Math.abs(u.d + v.d) < 2e-4)
                );
            };
            if (
                p.planes.some((u) =>
                    q.planes.some((v) => same(u, v) && u.t.some((A) => v.t.some((B) => cut(A, B, u, v))))
                )
            ) {
                bad.add(p.o);
                bad.add(q.o);
            }
        }
    return bad;
}
const wltNoRay = (o) =>
    !Object.prototype.hasOwnProperty.call(o, 'raycast') || /^\(\)\s*=>\s*\{\s*\}$/.test(String(o.raycast)); // 弾に当たらない印だけの物は、まとめてよい
function wltMerge(root, dyn, own, skip, keep) {
    // own = 途中で色が変わる・材質で見分けられる物(その材質のまま、同じ材質どうしだけをまとめる)。skip = 中の順番で部品を探されるグループ
    const ref = new Set(dyn),
        seen = new Set();
    const walk = (v) => {
        if (!v || typeof v !== 'object' || seen.has(v)) return;
        seen.add(v);
        if (v.isObject3D) {
            ref.add(v);
            return;
        }
        if (v.isTexture || v.isMaterial || v.isBufferGeometry) return;
        const D = Object.getOwnPropertyDescriptors(v);
        for (const k in D) if ('value' in D[k]) walk(D[k].value); // 読むと計算される物(ik)は触らない
    };
    root.traverse((o) => walk(o.userData));
    const groups = [];
    root.traverse((p) => {
        if (skip && skip.includes(p)) return;
        const by = new Map();
        for (const o of p.children) {
            if (
                !o.isMesh ||
                o.isInstancedMesh ||
                o.isSkinnedMesh ||
                o.children.length ||
                !o.visible ||
                ref.has(o) ||
                (keep && keep.has(o)) ||
                Array.isArray(o.material) ||
                Object.keys(o.userData).length ||
                !wltNoRay(o)
            )
                continue;
            const self = !!own && own.has(o.material) && !o.material.transparent;
            if (ref.has(o.material) && !self) continue;
            const g = o.geometry,
                s = wltSig(o.material) && (self ? 'own' + o.material.uuid : wltSig(o.material));
            if (
                !s ||
                !g.attributes.normal ||
                Object.keys(g.morphAttributes).length ||
                g.drawRange.start ||
                g.drawRange.count !== Infinity
            )
                continue;
            const key = [
                s,
                o.castShadow,
                o.receiveShadow,
                o.renderOrder,
                o.layers.mask,
                o.frustumCulled,
                Object.prototype.hasOwnProperty.call(o, 'raycast'),
            ].join('#');
            if (!by.has(key)) by.set(key, { s, list: [] });
            by.get(key).list.push(o);
        }
        for (const q of by.values()) if (q.list.length > 1) groups.push([p, q.s, q.list]);
    });
    for (const [p, s, list] of groups) {
        list.sort((a, b) => a.material.id - b.material.id || a.id - b.id); // もとの描く順番(重なった面の見え方が変わらないように)
        const geos = [],
            self = s.startsWith('own'),
            std = !self && !!list[0].material.isMeshStandardMaterial;
        for (const o of list) {
            o.updateMatrix();
            const flip = o.matrix.determinant() < 0;
            const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
            g.applyMatrix4(o.matrix);
            const n = g.attributes.position.count,
                m = o.material,
                c = new Float32Array(n * 3),
                r = new Float32Array(n * 3);
            for (let i = 0; i < n; i++) {
                c[i * 3] = m.color.r;
                c[i * 3 + 1] = m.color.g;
                c[i * 3 + 2] = m.color.b;
                if (std) {
                    r[i * 3] = m.roughness;
                    r[i * 3 + 1] = m.metalness;
                    r[i * 3 + 2] = m.envMapIntensity;
                }
            }
            if (flip)
                for (const k of ['position', 'normal']) {
                    const a = g.attributes[k];
                    for (let i = 0; i < n; i += 3)
                        for (const f of ['X', 'Y', 'Z']) {
                            const t = a['get' + f](i + 1);
                            a['set' + f](i + 1, a['get' + f](i + 2));
                            a['set' + f](i + 2, t);
                        }
                }
            geos.push([g, c, r]);
        }
        const out = new THREE.BufferGeometry(),
            total = geos.reduce((t, q) => t + q[0].attributes.position.count, 0);
        const cat = (name, f) => {
            const a = new Float32Array(total * 3);
            let i = 0;
            for (const q of geos) {
                const v = f(q);
                a.set(v, i);
                i += v.length;
            }
            out.setAttribute(name, new THREE.BufferAttribute(a, 3));
        };
        cat('position', (q) => q[0].attributes.position.array);
        cat('normal', (q) => q[0].attributes.normal.array);
        if (!self) cat('color', (q) => q[1]);
        if (std) cat('aPbr', (q) => q[2]);
        out.computeBoundingSphere();
        out.computeBoundingBox();
        out.userData.wltParts = list.map((o) => {
            if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
            return [o.geometry.boundingBox.clone(), o.matrix.clone(), o.geometry];
        }); // 大きさと銃口の位置は、まとめる前の部品ごとに測る(下の wltBox / wltEach)
        out.userData.wltId = list[0].material.id;
        const mesh = new THREE.Mesh(out, self ? list[0].material : wltMaterial(s, list[0].material)),
            first = list[0];
        if (Object.prototype.hasOwnProperty.call(first, 'raycast')) mesh.raycast = first.raycast;
        mesh.castShadow = first.castShadow;
        mesh.receiveShadow = first.receiveShadow;
        mesh.renderOrder = first.renderOrder;
        mesh.layers.mask = first.layers.mask;
        mesh.frustumCulled = first.frustumCulled;
        p.children.splice(p.children.indexOf(first), 0, mesh);
        mesh.parent = p;
        for (const o of list) p.remove(o);
    }
    return root;
}
// 飾る時や写真の時の大きさ。まとめた形の箱で測ると、傾けた時に少し大きく出て、飾る位置がずれる
const _wltB = new THREE.Box3(),
    _wltM = new THREE.Matrix4();
function wltBox(box, o) {
    for (const [b, m] of o.geometry.userData.wltParts)
        box.union(_wltB.copy(b).applyMatrix4(_wltM.multiplyMatrices(o.matrixWorld, m)));
    return box;
}
// まとめる前の部品の形を順に渡す。銃口の位置は頂点の平均で決めるので、まとめた形の頂点で計算するとずれる
function wltEach(o, m, f) {
    const L = o.geometry.userData.wltParts;
    if (!L) f(o.geometry.attributes.position, m);
    else for (const [, pm, g] of L) f(g.attributes.position, new THREE.Matrix4().multiplyMatrices(m, pm));
}
{
    const base = THREE.Box3.prototype.expandByObject;
    THREE.Box3.prototype.expandByObject = function (o) {
        if (!(o.isMesh && o.geometry && o.geometry.userData && o.geometry.userData.wltParts)) return base.call(this, o);
        o.updateWorldMatrix(false, false);
        wltBox(this, o);
        for (const c of o.children) this.expandByObject(c);
        return this;
    };
}
// 型から写す。userData の中の部品・材質・数字も、写した側の物に付け替える
function wltCopy(src, dyn) {
    const map = new Map(),
        pairs = [],
        mats = new Map();
    const mat = (m) => {
        if (!dyn.has(m)) return m;
        if (!mats.has(m)) {
            const c = m.clone();
            c.userData = Object.assign({}, m.userData);
            if (m.onBeforeCompile === wltShade) {
                c.onBeforeCompile = wltShade;
                c.customProgramCacheKey = wltKey;
            }
            mats.set(m, c);
        }
        return mats.get(m);
    };
    for (const m of [...dyn].sort((a, b) => a.id - b.id)) mat(m); // 番号の順番(=描く順番)を、もとと同じにする
    const node = (o) => {
        const ud = o.userData;
        let n;
        o.userData = {};
        try {
            n = o.clone(false);
        } finally {
            o.userData = ud;
        }
        if (o.isMesh || o.isSprite || o.isLine || o.isPoints)
            n.material = Array.isArray(o.material) ? o.material.map(mat) : mat(o.material);
        if (Object.prototype.hasOwnProperty.call(o, 'raycast')) n.raycast = o.raycast;
        map.set(o, n);
        pairs.push([n, ud]);
        for (const c of o.children) n.add(node(c));
        return n;
    };
    const root = node(src);
    const val = (v) => {
        if (!v || typeof v !== 'object') return v;
        if (map.has(v)) return map.get(v);
        if (v.isMaterial) return mat(v);
        if (v.isObject3D || v.isTexture || v.isBufferGeometry) return v;
        if (Array.isArray(v)) {
            const a = [];
            map.set(v, a);
            for (const q of v) a.push(val(q));
            return a;
        }
        if (v.constructor === Object) return obj(v, {});
        return v.clone ? v.clone() : v;
    };
    const obj = (v, o) => {
        map.set(v, o);
        const D = Object.getOwnPropertyDescriptors(v);
        for (const k in D) {
            if ('value' in D[k]) D[k].value = val(D[k].value);
            Object.defineProperty(o, k, D[k]);
        }
        return o;
    };
    for (const [n, ud] of pairs) {
        n.userData = obj(ud, {});
        if (n.isMesh) n.userData.sharedGfx = true;
    }
    return root;
}
// ぴったり重なった面は、後に描いた方が見える。まとめる前の順番(なめらかでない材質 → なめらかな材質 → 光を受けない材質、その中は材質を作った順)を、武器の中で守る
function wltOrder(root, last) {
    const L = [],
        rank = (o) => (o.material.isMeshBasicMaterial ? 2 : o.material.flatShading ? 0 : 1),
        id = (o) => o.geometry.userData.wltId || o.material.id;
    root.traverse((o) => {
        if (
            o.isMesh &&
            !Array.isArray(o.material) &&
            !o.material.transparent &&
            !o.renderOrder &&
            !last.has(o.material)
        )
            L.push(o);
    });
    L.sort((a, b) => rank(a) - rank(b) || id(a) - id(b));
    L.forEach((o, i) => {
        o.renderOrder = (i - L.length) * 1e-4;
    });
}
// opt.own(ud) = 途中で色や光り方が変わる材質 / opt.skip(ud) = まとめないグループ / opt.solo = 全部の材質を1つずつ別にする(丸ごと光る物)
function wltBuilder(build, opt) {
    // 作る関数を、型から写す関数にする。引数ごとに型を分ける
    const made = new Map(),
        O = opt || {};
    return (key) => {
        let t = made.get(key);
        if (!t) {
            const root = build(key),
                dyn = new Set(),
                ud = root.userData,
                own = new Set([...(O.own ? O.own(ud) : []), ...(opt ? [ud.brassMat, ud.tipMat] : [])].filter(Boolean)); // 途中で変わる材質(光・煙・焼ける銃身)は、写すたびに別の物にする
            root.traverse((o) => {
                for (const m of [].concat(o.material || [])) {
                    if (m.userData.wltShared) own.add(m);
                    else if (m.transparent) dyn.add(m);
                }
                if (o.userData.heatMat) dyn.add(o.userData.heatMat);
            });
            for (const m of own) if (!m.userData.wltShared) dyn.add(m);
            wltMerge(root, dyn, own, O.skip ? O.skip(ud) : null, opt ? wltFights(root) : null);
            if (O.solo)
                root.traverse((o) => {
                    for (const m of [].concat(o.material || [])) if (!m.userData.wltShared) dyn.add(m);
                });
            if (opt) wltOrder(root, new Set([ud.iceMat, ud.cooler && ud.cooler.userData.iceMat])); // 途中で透ける氷は、透明な物の順番に混ざるので触らない
            made.set(key, (t = { root, dyn }));
        }
        return wltCopy(t.root, t.dyn);
    };
}
buildK98Round = wltBuilder(buildK98Round);
buildK98Clip = wltBuilder(buildK98Clip);
buildAwmRound = wltBuilder(buildAwmRound);
buildAwmMag = wltBuilder(buildAwmMag);
buildKar98kModel = wltBuilder(buildKar98kModel);
buildSniperRifleModel = wltBuilder(buildSniperRifleModel);
buildRevolverModel = wltBuilder(buildRevolverModel);
buildARModel = wltBuilder(buildARModel);
buildBurstRifleModel = wltBuilder(buildBurstRifleModel);
buildCandyCaneModel = wltBuilder(buildCandyCaneModel);
// 前からある武器
{
    const glow = { own: (u) => [u.glowMat, ...(u.glowMats || [])] },
        std = {};
    buildGlockModel = wltBuilder(buildGlockModel, std);
    buildUziModel = wltBuilder(buildUziModel, std);
    buildWildcatModel = wltBuilder(buildWildcatModel, std);
    buildDmrModel = wltBuilder(buildDmrModel, std);
    buildShotgunModel = wltBuilder(buildShotgunModel, std);
    buildRpg7Model = wltBuilder(buildRpg7Model, std);
    buildCrossbowModel = wltBuilder(buildCrossbowModel, std);
    buildGrenadeLauncherModel = wltBuilder(buildGrenadeLauncherModel, std);
    buildGunbladeModel = wltBuilder(buildGunbladeModel, std);
    buildFlareGunModel = wltBuilder(buildFlareGunModel, { skip: (u) => [u.loadedShell] }); // 弾は、3番目の部品の材質を撃った後に替える
    buildEnergyPistolModel = wltBuilder(buildEnergyPistolModel, glow);
    buildEnergyRifleModel = wltBuilder(buildEnergyRifleModel, glow);
    buildExogunModel = wltBuilder(buildExogunModel, glow);
    buildCoolerFreezeModel = wltBuilder(buildCoolerFreezeModel, {
        own: (u) => [u.glowMat, u.iceMat, u.cooler && u.cooler.userData.iceMat],
    });
    buildDaggerModel = wltBuilder(buildDaggerModel, std);
    buildKnifeModel = wltBuilder(buildKnifeModel, std);
    buildSickleModel = wltBuilder(buildSickleModel, std);
    buildKatanaModel = wltBuilder(buildKatanaModel, std);
    buildShieldModel = wltBuilder(buildShieldModel, std);
    buildChainsawModel = wltBuilder(buildChainsawModel, std);
    buildLanceModel = wltBuilder(buildLanceModel, std);
    buildTrowelModel = wltBuilder(buildTrowelModel, std);
    buildGrenadeModel = wltBuilder(buildGrenadeModel, { solo: true }); // 投げた後に、1つずつ赤く光る
    buildMolotovModel = wltBuilder(buildMolotovModel, std);
    buildSmokeGrenadeModel = wltBuilder(buildSmokeGrenadeModel, std);
    buildFlashbangModel = wltBuilder(buildFlashbangModel, std);
    buildSatchelModel = wltBuilder(buildSatchelModel, std);
    buildWarHornModel = wltBuilder(buildWarHornModel, std);
    buildMedkitModel = wltBuilder(buildMedkitModel, std);
    buildGrapplerModel = wltBuilder(buildGrapplerModel, std);
    buildBriefcaseModel = wltBuilder(buildBriefcaseModel, std);
}
