// 形はここまで
// 選んだ物は breakline_wskin_v1(アカウントに同期)。ほかの人へは在室情報の ws(4つの枠の順、点で区切る)
const WSK_KEY = 'breakline_wskin_v1';
const WSK_ZONE = {
    // 1番目(絵)と、2番目(絵の色に合わせた無地)の、もとの色。書いていない色は細かい部品
    sniper: ['2e581c', '232936 171b24'],
    ar: ['f2a262 e98b49', '1e2632'],
    burst: ['2b3240 343c4c', '1d222d'],
    wildcat: ['f0a445 dc8f36', '10141c 1a212c 25262f'],
    shotgun: ['262c38', '1a1e27'],
    rpg: ['3e6b2b 2f5421', '282e3c 8c3f1f b4552a'],
    crossbow: ['262b39 5c616d', '171a23'],
    launcher: ['b89a68 957a50', '191b24 55613a'],
    gunblade: ['d6d3ea a6a6c6', '1d2731 36434f'],
    erifle: ['e4e1f6 cfcdea', '1c242b'],
    dmr: ['313945 3f4855', '1a1e26'],
    hmg: ['5d6748 3b4230', '3a3f46 1c1e22'],
};
const WSK_LOOK = {
    // 粗さ・金属感・映り込み・光の強さ・虹の強さ・きらめき
    c: [0.52, 0, 0.16, 0, 0, 0],
    r: [0.34, 0.12, 0.3, 0.8, 0, 0],
    l: [0.3, 0.18, 0.4, 1.25, 0, 0.35],
    m: [0.2, 0.2, 0.55, 1.3, 0.16, 1],
};
var wsk = {
    pick: {},
    prep: {},
    tex: new Map(),
    cv: {},
    half: null,
    q: [],
    qt: 0,
    black: null,
    time: { value: 0 },
    photo: {},
    pq: [],
    ui: false,
    show: null,
    wait: null,
    me: '',
};

function wskRead() {
    let o = {};
    try {
        o = JSON.parse(localStorage.getItem(WSK_KEY)) || {};
    } catch (e) {}
    wsk.pick = {};
    for (const k in o) if (WEAPON_CATEGORY_OF[k] && wskFits(k, o[k])) wsk.pick[k] = o[k];
}

function wskCan(w) {
    return !!WEAPON_CATEGORY_OF[w] && w !== 'fist' && w !== 'orbital' && !isCheatWeapon(w);
} // 見た目を替えられる武器

function wskFits(w, id) {
    const it = boxItem(id);
    return !!it && wskCan(w) && (it.k === 'w' || (it.k === 's' && it.w === w));
}

function wskOwns(id) {
    if (adminReal()) return true;
    const g = boxInv().g;
    for (const k in g) if (g[k] === id) return true;
    return false;
} // 管理者は全部使える(残高が∞なのと同じ)

function wskOf(w) {
    const id = wsk.pick[w];
    return id && wskFits(w, id) && wskOwns(id) ? id : '';
}

function wskSend() {
    return LOADOUT_CATEGORIES.map((c) => wskOf(currentLoadout[c.id] || '')).join('.');
} // 在室情報に書く文字

function wskHear(v) {
    return typeof v === 'string' && v.length <= 80 ? v.split('.').slice(0, 4) : [];
}

function wskOfRemote(id, w) {
    const m = remoteMeta[id],
        i = LOADOUT_CATEGORIES.findIndex((c) => c.id === WEAPON_CATEGORY_OF[w]),
        s = m && m.ws && m.ws[i];
    return s && wskFits(w, s) ? s : '';
}

function wskOfAny(id, w) {
    return id === localPlayerId ? wskOf(w) : wskOfRemote(id, w);
}

function wskSet(L) {
    // L = { 武器: 番号 or '' }
    for (const w in L) {
        if (L[w]) wsk.pick[w] = L[w];
        else delete wsk.pick[w];
    }
    try {
        localStorage.setItem(WSK_KEY, JSON.stringify(wsk.pick));
    } catch (e) {}
}

// 頂点に場所を足す(武器ごとに1回。形は写しどうしで共有なので、全員の分が1度で済む)
function wskPrep(w) {
    if (wsk.prep[w]) return wsk.prep[w];
    const reg = WEAPON_REGISTRY[w],
        out = (wsk.prep[w] = { ids: new Set(), c: new THREE.Vector3(), L: 1, n: 1 });
    if (!reg || !reg.buildModel) return out;
    wskPrepOf(w, reg.buildModel(), out);
    if (typeof CHT_BUILD !== 'undefined' && CHT_BUILD[w]) wskPrepOf(w, CHT_BUILD[w](w), out);
    return out; // ヘビーマシンガンは、手に持つ物と相手・写真用で型が2つある
}

function wskPrepOf(w, m, out) {
    m.position.set(0, 0, 0);
    m.quaternion.identity();
    m.updateMatrixWorld(true);
    const inv = m.matrixWorld.clone().invert(),
        refs = new Set(),
        seen = new Set(),
        list = [],
        M = new THREE.Matrix4(),
        box = new THREE.Box3(),
        v = new THREE.Vector3(),
        n = new THREE.Vector3(),
        N = new THREE.Matrix3(),
        c = new THREE.Color();
    const walk = (q) => {
        if (!q || typeof q !== 'object' || seen.has(q)) return;
        seen.add(q);
        if (q.isMaterial) {
            refs.add(q);
            return;
        }
        if (q.isObject3D || q.isTexture || q.isBufferGeometry) return;
        const D = Object.getOwnPropertyDescriptors(q);
        for (const k in D) if ('value' in D[k]) walk(D[k].value);
    };
    m.traverse((o) => {
        if (!('isGhost' in o.userData)) walk(o.userData);
    }); // ジャンプパッドの板の材質は、途中で変わらない
    m.traverse((o) => {
        if (o.isMesh && o.visible && wskOk(o.material, refs) && o.geometry.attributes.normal) {
            let p = o,
                hid = false;
            while (p && p !== m) {
                if (!p.visible) hid = true;
                p = p.parent;
            }
            if (!hid) list.push(o);
        }
    });
    for (const o of list) {
        M.multiplyMatrices(inv, o.matrixWorld);
        const a = o.geometry.attributes.position;
        for (let i = 0; i < a.count; i++) box.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(M));
    }
    if (box.isEmpty()) return;
    const S = box.getSize(new THREE.Vector3()),
        L = Math.max(S.x, S.y, S.z);
    box.getCenter(out.c);
    out.L0 = L;
    out.L = L * m.scale.x;
    out.n = Math.max(1, Math.round(out.L / 0.3));
    const Z = WSK_ZONE[w] && WSK_ZONE[w].map((s) => s.split(' ')),
        ax = S.z >= S.y && S.z >= S.x ? 0 : S.y >= S.x ? 1 : 2; // 縦に長い武器(剣など)は、長い向きを絵の横に合わせる
    const zone = {},
        tone = (r, g, b) => {
            const h = c.setRGB(r, g, b).getHexString();
            if (zone[h]) return zone[h];
            const l = r * 0.3 + g * 0.55 + b * 0.15;
            let z;
            if (Z) {
                const near = (q) => {
                    const t = parseInt(q, 16);
                    return (
                        Math.abs((t >> 16) / 255 - r) +
                            Math.abs(((t >> 8) & 255) / 255 - g) +
                            Math.abs((t & 255) / 255 - b) <
                        0.02
                    );
                };
                z = Z[0].some(near) ? 0 : Z[1].some(near) ? 1 : 2;
            } else z = l < 0.085 ? 2 : 0;
            return (zone[h] = [z, l]);
        };
    for (const o of list) {
        const g = o.geometry;
        if (g.attributes.aSk) {
            out.ids.add(g.id);
            continue;
        }
        const a = g.attributes.position,
            b = g.attributes.normal,
            C = o.material.vertexColors && g.attributes.color,
            k = a.count,
            P = new Float32Array(k * 3),
            Q = new Float32Array(k * 3),
            T = new Float32Array(k * 2);
        M.multiplyMatrices(inv, o.matrixWorld);
        N.getNormalMatrix(M);
        for (let i = 0; i < k; i++) {
            v.fromBufferAttribute(a, i).applyMatrix4(M).sub(out.c).divideScalar(L);
            n.fromBufferAttribute(b, i).applyMatrix3(N).normalize();
            if (ax === 1) {
                v.set(v.x, v.z, v.y);
                n.set(n.x, n.z, n.y);
            } else if (ax === 2) {
                v.set(v.z, v.y, v.x);
                n.set(n.z, n.y, n.x);
            }
            P[i * 3] = v.x;
            P[i * 3 + 1] = v.y;
            P[i * 3 + 2] = v.z + 0.5;
            Q[i * 3] = n.x;
            Q[i * 3 + 1] = n.y;
            Q[i * 3 + 2] = n.z;
            const t = C
                ? tone(C.getX(i), C.getY(i), C.getZ(i))
                : tone(o.material.color.r, o.material.color.g, o.material.color.b);
            T[i * 2] = t[0];
            T[i * 2 + 1] = t[1];
        }
        const W = {};
        for (const h in zone) {
            const q = zone[h];
            (W[q[0]] = W[q[0]] || []).push(q[1]);
        }
        for (const h in W) W[h] = W[h].reduce((x, y) => x + y, 0) / W[h].length;
        for (let i = 0; i < k; i++) {
            const e = W[T[i * 2]];
            T[i * 2 + 1] = Math.max(0.82, Math.min(1.14, 1 + (T[i * 2 + 1] - e) * 0.9));
        } // 同じ種類の中の明るさの差だけを残す
        g.setAttribute('aSk', new THREE.BufferAttribute(P, 3));
        g.setAttribute('aSn', new THREE.BufferAttribute(Q, 3));
        g.setAttribute('aSz', new THREE.BufferAttribute(T, 2));
        out.ids.add(g.id);
    }
    if (WSF_F[w]) wsfPrep(w, m, out, inv);
}

function wskOk(t, refs) {
    return (
        !!t &&
        !Array.isArray(t) &&
        t.isMeshStandardMaterial &&
        !t.isMeshPhysicalMaterial &&
        !t.transparent &&
        !(t.map && !(t.map.userData && t.map.userData.wsk)) &&
        !(t.emissive && Math.max(t.emissive.r, t.emissive.g, t.emissive.b) > 0.3) &&
        !(refs && refs.has(t)) &&
        !(t.color && !t.vertexColors && t.color.r > t.color.b * 2.2 && t.metalness > 0.5)
    );
} // 最後は真ちゅう(弾)

// 絵
function wskDraw(id, W, glow) {
    // 透明にすると iOS で色が乱れる
    const it = boxItem(id),
        wrap = it.k === 'w',
        H = wrap ? W : W / 2,
        c = wsk.cv[W + '-' + H] || (wsk.cv[W + '-' + H] = document.createElement('canvas'));
    c.width = W;
    c.height = H;
    const k = c.getContext('2d', { alpha: false });
    k.fillStyle = '#000';
    k.fillRect(0, 0, W, W);
    const no = it.rar + (it.i + 1);
    if (wrap) boxWrapPaint(k, W, no);
    else {
        const A = WSK_ART[it.w + '-' + no];
        k.scale(W / 1024, W / 1024);
        (glow ? A[3] : A[0])(wskPen(k, id));
    }
    return c;
}

function wskTex(id, W, glow) {
    // 元の絵は持たない。GPUへ送る時(始め・捨てた後・描画が一度切れた後)に、1枚の作業用の canvas へ描く
    const t = new THREE.Texture();
    let c = null;
    Object.defineProperty(t, 'image', {
        get: () => {
            if (!c || c._own !== t) {
                c = wskDraw(id, W, glow);
                c._own = t;
            }
            return c;
        },
        set() {},
    });
    t.onUpdate = () => {
        c = null;
    };
    t.leanFree = () => {};
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.format = THREE.RGBFormat;
    t.needsUpdate = true;
    return t;
}

function wskLoad(id, now) {
    // 絵ができていれば返す。まだなら順番に並べる(now なら、その場で描く)
    const had = wsk.tex.get(id);
    if (had) {
        had.at = performance.now();
        return had;
    }
    if (!now) {
        if (!wsk.q.includes(id)) wsk.q.push(id);
        return null;
    }
    let e = wsk.half && wsk.half.id === id ? wsk.half : null;
    wsk.half = null;
    if (!e) e = wskBase(id);
    if (e.A && e.A[3]) e.g = wskUp(wskTex(id, 512, true));
    e.at = performance.now();
    wsk.tex.set(id, e);
    return e;
}

function wskUp(t) {
    t.anisotropy = 4;
    try {
        renderer.initTexture(t);
    } catch (e) {}
    return t;
}

function wskBase(id) {
    const it = boxItem(id),
        wrap = it.k === 'w',
        big = blHasTouch() && renderQuality === 'low' ? 512 : 1024;
    return {
        id,
        at: 0,
        t: wskUp(wskTex(id, wrap ? 512 : big)),
        g: null,
        it,
        A: wrap ? null : WSK_ART[it.w + '-' + it.rar + (it.i + 1)],
        mats: new WeakMap(),
    };
}

function wskStep() {
    // 並んでいる絵を1段だけ進める: 武器の下準備 → 絵 → 光る所
    const id = wsk.q[0],
        it = boxItem(id);
    if (wsk.tex.has(id)) {
        wsk.q.shift();
        return;
    }
    if (it.k === 's' && !wsk.prep[it.w]) {
        wskPrep(it.w);
        return;
    }
    if (!(wsk.half && wsk.half.id === id)) {
        const e = wskBase(id);
        if (e.A && e.A[3]) {
            wsk.half = e;
            return;
        }
        wsk.half = e;
    }
    wsk.q.shift();
    wskLoad(id, true);
}

function wskShade(sh, u) {
    Object.assign(sh.uniforms, u);
    sh.vertexShader =
        'attribute vec3 aSk;attribute vec3 aSn;attribute vec2 aSz;varying vec3 vSk;varying vec3 vSn;varying vec2 vSz;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSk=aSk;vSn=aSn;vSz=aSz;');
    sh.fragmentShader =
        'varying vec3 vSk;varying vec3 vSn;varying vec2 vSz;uniform sampler2D tSk;uniform sampler2D tSg;uniform vec4 uSr;uniform vec3 uS1;uniform vec3 uS2;uniform vec4 uSm;uniform vec4 uSf;uniform vec3 uSx;uniform float uSt;\n' +
        'vec3 skW;vec3 skT(sampler2D t,vec2 o,vec2 r){vec2 h=vec2(0.,.5)+o;vec3 c=texture2D(t,vec2(vSk.z,vSk.y)*r+h).rgb*skW.x+texture2D(t,vec2(vSk.z,vSk.x)*r+h).rgb*skW.y+texture2D(t,vec2(vSk.x+.5,vSk.y)*r+h).rgb*skW.z;return c*sqrt(c);}\n' +
        sh.fragmentShader
            .replace(
                '#include <color_fragment>',
                'skW=vSn*vSn;skW=skW*skW*skW;skW/=skW.x+skW.y+skW.z+1e-4;vec3 skA=skT(tSk,vec2(0.),uSr.xy);diffuseColor.rgb=(vSz.x<.5?mix(uS1,skA,uSm.x):vSz.x<1.5?mix(uS1,skA,uSm.y):vSz.x<2.5?mix(uS2,skA,uSm.z):vSk)*vSz.y;'
            )
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vSz.x<1.5?uSr.z:.5;')
            .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vSz.x<1.5?uSr.w:.1;')
            .replace(
                '#include <emissivemap_fragment>',
                'if(vSz.x>3.5)totalEmissiveRadiance+=vSk*(.8+.2*sin(uSt*2.2));if(vSz.x<1.5){vec3 skV=normalize(vViewPosition);float skF=1.-abs(dot(skV,normal));float skP=uSf.w>0.?.7+.3*sin(uSt*uSf.w+vSk.z*9.):1.;float skZ=vSz.x<.5?1.:uSm.y*.7;' +
                    'if(uSf.z>0.)totalEmissiveRadiance+=(uSx.z>0.?skA:skT(tSg,uSt*uSf.xy,uSr.xy))*uSf.z*skP*skZ;' +
                    'if(uSx.x>0.){vec3 h=.5+.5*cos(6.283*(skF*1.2+vSk.z*1.4+uSt*.07+vec3(0.,.33,.67)));totalEmissiveRadiance+=h*uSx.x*(.2+skF);}' +
                    'if(uSx.y>0.){vec2 q=(vSk.zy+vSk.xx*vec2(.7,.3))*64.,i=floor(q);float h=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);float w=pow(max(0.,sin(uSt*(.8+h*2.6)+h*40.)),20.);float d=length(fract(q)-.5);totalEmissiveRadiance+=vec3(step(.9,h)*w*smoothstep(.38,0.,d)*uSx.y);}}'
            );
}

function wskMatKey() {
    return 'wsk';
}

function wskMat(org, w, E) {
    // 元の材質ごとに1つ(まとめると、重なった面の描く順番が変わる)。絵と一緒に捨てられる
    let by = E.mats.get(org);
    if (!by) E.mats.set(org, (by = {}));
    if (by[w]) return by[w];
    const it = E.it,
        K = WSK_LOOK[it.rar],
        wrap = it.k === 'w',
        A = E.A,
        X = wrap ? { m: [1, 1, 0] } : A[4] || {},
        mix = X.m || [1, 0, 0],
        F = wrap ? WSK_WRAP_GLOW[it.rar + (it.i + 1)] || [0, 0, 0, 0] : [E.g ? K[3] : 0, ...(X.f || [0, 0, 0])],
        n = wrap ? wskPrep(w).n : 1,
        col = (c) => {
            const q = new THREE.Color(c);
            return q.setRGB(Math.pow(q.r, 1.35), Math.pow(q.g, 1.35), Math.pow(q.b, 1.35));
        };
    if (!wsk.black) {
        const c = document.createElement('canvas');
        c.width = c.height = 2;
        const k = c.getContext('2d', { alpha: false });
        k.fillRect(0, 0, 2, 2);
        wsk.black = new THREE.CanvasTexture(c);
    }
    const u = {
        tSk: { value: E.t },
        tSg: { value: wrap ? E.t : E.g || wsk.black },
        uSr: { value: new THREE.Vector4(n, wrap ? n : 2, K[0], K[1]) },
        uS1: { value: col(wrap ? '#2a2e36' : A[1]) },
        uS2: { value: col(wrap ? '#15181e' : A[2]) },
        uSm: { value: new THREE.Vector4(mix[0], mix[1], mix[2], 0) },
        uSf: { value: new THREE.Vector4(F[1], F[2], F[0], F[3]) },
        uSx: { value: new THREE.Vector3(K[4], K[5], wrap && !F[1] && !F[2] ? 1 : 0) },
        uSt: wsk.time,
    };
    const m = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1,
        metalness: 0,
        flatShading: org.flatShading,
        side: org.side,
        envMap: revolverStudioEnvMap(),
        envMapIntensity: K[2],
    });
    m.userData = { plasticFinished: true, wsk: true };
    m.onBeforeCompile = (sh) => wskShade(sh, u);
    m.customProgramCacheKey = wskMatKey;
    by[w] = m;
    return m;
}

// 貼る・はがす
function wskApply(model, w, id, now, E0) {
    // 貼れた時は true。絵がまだの時は、できるまで前のまま
    const ud = model && model.userData;
    if (!ud) return false;
    if ((ud.skId || '') === id) return true;
    let E = null;
    if (id) {
        E = E0 || wskLoad(id, now);
        if (!E) return false;
    }
    const ids = id ? wskPrep(w).ids : null;
    wsfOff(model);
    model.traverse((o) => {
        if (!o.isMesh) return;
        const org = o.userData.skOrg || o.material;
        if (o.userData.skOrg) {
            o.material = org;
            delete o.userData.skOrg;
        }
        if (id && ids.has(o.geometry.id) && wskOk(org)) {
            o.userData.skOrg = org;
            o.material = wskMat(org, w, E);
        }
    });
    if (id && id[0] === 's') wsfOn(model, w, id, E);
    ud.skId = id;
    return true;
}

function wskOff(data) {
    return [data.epistolOff, data.daggerOff];
}

function wskTick(dt) {
    wsk.time.value = (wsk.time.value + Math.min(dt, 0.1)) % 3600;
    const d = player.userData,
        g = d.heldGun,
        gw = weaponKeyOfModel(g);
    if (g && gw) wskApply(g, gw, wskCan(gw) ? wskOf(gw) : '');
    for (const o of wskOff(d))
        if (o && o.visible) {
            const w = weaponKeyOfModel(o);
            wskApply(o, w, wskOf(w));
        }
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (e.weaponModel && e.weaponKey) wskApply(e.weaponModel, e.weaponKey, wskOfRemote(id, e.weaponKey));
        if (e.mesh)
            for (const o of wskOff(e.mesh.userData))
                if (o && o.visible) {
                    const w = weaponKeyOfModel(o);
                    wskApply(o, w, wskOfRemote(id, w));
                }
    }
    for (const o of (vw.on && vw.rig && vw.rig.base.children) || [])
        if (wsk.show && o.userData.m) wskApply(o.userData.m, wsk.show[0], wsk.show[1]);
    wsk.qt -= dt;
    if (wsk.qt > 0) return;
    wsk.qt = wsk.q.length ? 0.04 : 0.12; // 一気に作ると固まるので少しずつ
    if (wsk.q.length) {
        const id = wsk.q[0];
        try {
            wskStep();
        } catch (e) {
            wsk.q.shift();
            wsk.half = null;
            console.warn('[スキン] 絵を作れませんでした', id, e);
        }
        return;
    }
    if (wsk.pq.length && (gms.on || vw.on || bx.R.length || gameMode === 'lobby')) {
        const q = wsk.pq.shift();
        wskShoot(q);
        return;
    }
    const me = wskSend();
    if (me !== wsk.me) {
        wsk.me = me;
        for (const s of me.split('.')) if (s) wskLoad(s);
        if (typeof publishPresenceMeta === 'function') publishPresenceMeta();
        return;
    }
    if (wsk.tex.size > (blHasTouch() ? 12 : 24)) {
        let old = null;
        for (const [k, e] of wsk.tex) if (!old || e.at < old[1].at) old = [k, e];
        const use = new Set(me.split('.'));
        for (const id in remoteMeta) for (const s of remoteMeta[id].ws || []) use.add(s);
        if (wsk.show) use.add(wsk.show[1]);
        if (!use.has(old[0])) {
            old[1].t.dispose();
            if (old[1].g) old[1].g.dispose();
            wsk.tex.delete(old[0]);
        } else old[1].at = performance.now();
    }
}

// 貼った武器の写真(カード・一覧)
function wskPhoto(id, cb) {
    // できていれば絵のURL。まだなら後で cb と、data-wsk の付いた img に入る
    const it = boxItem(id);
    if (wsk.photo[id]) {
        if (cb) cb(wsk.photo[id]);
        return wsk.photo[id];
    }
    const q = wsk.pq.find((x) => x.id === id);
    if (q) {
        if (cb) q.cb.push(cb);
    } else if (cb) wsk.pq.unshift({ id, cb: [cb] });
    else wsk.pq.push({ id, cb: [] });
    return weaponPhotoIcons[it.w] || '';
}

function wskShoot(q) {
    const it = boxItem(q.id);
    let url = '';
    try {
        const A = WSK_ART[it.w + '-' + it.rar + (it.i + 1)],
            E = { it, A, t: wskTex(q.id, 512), g: A[3] ? wskTex(q.id, 256, true) : null, mats: new WeakMap() };
        url = renderWeaponPhoto(it.w, (m) => wskApply(m, it.w, q.id, true, E));
        E.t.dispose();
        if (E.g) E.g.dispose();
    } catch (e) {
        console.warn('[スキン] 写真を撮れませんでした', q.id, e);
    }
    if (!url) return;
    wsk.photo[q.id] = url;
    for (const f of q.cb)
        try {
            f(url);
        } catch (e) {}
    for (const e of document.querySelectorAll('img[data-wsk="' + q.id + '"]')) e.src = url;
}

function wskImg(id, cls) {
    return (
        '<img class="' +
        cls +
        ' weapon-photo" data-wsk="' +
        id +
        '" src="' +
        wskPhoto(id) +
        '" alt="" draggable="false">'
    );
}

// ロードアウトの「見た目」
function wskPanel(on) {
    wsk.ui = on;
    wsk.try = chm.try = '';
    vw.el.classList.toggle('sk', on);
    vwShow(vw.cat);
    const L = vw.el.querySelector('.vw-list');
    L.scrollTop = 0;
}

function wskShowNow() {
    const w = vw.key;
    wsk.show = [w, wsk.ui && wsk.try ? wsk.try : wskCan(w) ? wskOf(w) : ''];
    if (wsk.show[1])
        try {
            wskLoad(wsk.show[1], true);
        } catch (e) {
            console.warn('[スキン]', e);
        }
    chm.show = [w, wsk.ui && chm.try ? chm.try : chmOf(w)];
    for (const o of vw.rig.base.children) if (o.userData.m) wskApply(o.userData.m, w, wsk.show[1]);
}

function wskList(L) {
    const w = vw.key,
        can = wskCan(w),
        now = wskOf(w),
        cur = wsk.try || now,
        S = [];
    L.dataset.cat = '';
    let h =
        '<div class="sk-top"><button type="button" class="sk-back" data-sk="back">‹ 戻る</button><b>' +
        vwEsc(WEAPON_DISPLAY_NAME[w] || w) +
        '</b></div><div class="sk-tab"><button type="button" data-sk="tab0" class="' +
        (chm.tab ? '' : 'on') +
        '">スキン・ラップ</button><button type="button" data-sk="tab1" class="' +
        (chm.tab ? 'on' : '') +
        '">チャーム</button></div>';
    if (chm.tab) {
        chmList(L, h);
        return;
    }
    if (!can) {
        L.innerHTML = h + '<p class="sk-no">この武器の見た目は変えられません</p>';
        return;
    }
    if (BOX_SKIN[w]) for (const r of 'mlrc') for (const i of [1, 2]) S.push('s-' + w + '-' + r + i);
    const W = [];
    for (const r of 'mlrc') for (let i = 1; i < 5; i++) W.push('w-' + r + i);
    const card = (id) => {
        const it = boxItem(id),
            R = BOX_RAR[it.rar],
            own = wskOwns(id);
        return (
            '<button type="button" data-sk="' +
            id +
            '" class="sk-i' +
            (id === cur ? ' on' : '') +
            (own ? '' : ' no') +
            '" style="--c:' +
            R.c +
            ';--d:' +
            R.d +
            '">' +
            (it.k === 's'
                ? wskImg(id, 'sk-w')
                : '<img class="sk-p" alt="" src="' + boxWrapUrl(it.rar + (it.i + 1)) + '">') +
            '<span>' +
            it.n +
            '</span>' +
            (id === now ? '<em>使用中</em>' : own ? '' : '<em class="lk">未所持</em>') +
            '</button>'
        );
    };
    const it = boxItem(cur),
        own = it && wskOwns(cur);
    h +=
        '<div class="sk-bar">' +
        (it
            ? '<small style="color:' +
              BOX_RAR[it.rar].c +
              '">' +
              BOX_RAR[it.rar].n +
              'の' +
              BOX_TYPE[it.k] +
              '</small><b>' +
              it.n +
              '</b>' +
              (!own
                  ? '<button type="button" data-sk="shop">ショップへ</button>'
                  : it.k === 'w'
                    ? '<button type="button" data-sk="all">全部の武器に貼る</button>'
                    : '')
            : '<small>標準の見た目</small>') +
        '</div>';
    const std =
        '<button type="button" data-sk="none" class="sk-i std' +
        (cur ? '' : ' on') +
        '">' +
        weaponIconSvg(w, 'sk-w') +
        '<span>標準</span>' +
        (now ? '' : '<em>使用中</em>') +
        '</button>';
    if (S.length) h += '<div class="sk-g">' + std + S.map(card).join('') + '</div><h5>ラップ</h5>';
    h += '<div class="sk-g">' + (S.length ? '' : std) + W.map(card).join('') + '</div>';
    const top = L.scrollTop;
    L.innerHTML = h;
    L.scrollTop = top;
}

function wskClick(a) {
    const w = vw.key;
    if (a === 'back') {
        vwSnd('tick');
        wskPanel(false);
        return;
    }
    if (a === 'shop') {
        closeLoadoutScreen();
        gmsOpen();
        return;
    }
    if (a === 'tab0' || a === 'tab1') {
        chm.tab = a === 'tab1';
        wsk.try = chm.try = '';
        vwSnd('tick');
        vw.el.querySelector('.vw-list').scrollTop = 0;
        wskShowNow();
        vwList();
        return;
    }
    if (chm.tab) {
        chmClick(a);
        return;
    }
    if (a === 'all') {
        const id = wsk.try || wskOf(w),
            L = {};
        if (!wskOwns(id)) return;
        for (const c of LOADOUT_CATEGORIES) for (const k of c.weapons) if (wskCan(k)) L[k] = id;
        wskSet(L);
        wsk.try = '';
        vwSnd('pick');
        lobbyDrinkToast('「' + boxItem(id).n + '」を全部の武器に貼りました');
    } else if (a === 'none') {
        wsk.try = '';
        wskSet({ [w]: '' });
        vwSnd('pick');
    } else if (wskFits(w, a)) {
        if (wskOwns(a)) {
            wsk.try = '';
            wskSet({ [w]: a });
            vwSnd('pick');
        } else {
            wsk.try = a;
            vwSnd('tick');
        }
    } // 持っていない物は、見るだけ
    wskShowNow();
    vwList();
}

// ミスティックの眺め: 手の上に浮かんで、光の粒をまといながら回る。その後に、いつもの眺めが始まる
const WSK_LEV = { up: 0.34, t0: 0.26, t1: 1.62, end: 1.95 };
var _wl = {
    p: new THREE.Vector3(),
    q: new THREE.Quaternion(),
    c: new THREE.Vector3(),
    m: new THREE.Matrix4(),
    n: new THREE.Matrix4(),
    s: new THREE.Vector3(),
    f: new THREE.Vector3(),
    u: new THREE.Vector3(),
    r: new THREE.Vector3(),
    a: new THREE.Quaternion(),
    b: new THREE.Quaternion(),
};

function wskMystic(g) {
    const it = g && g.userData.skId && boxItem(g.userData.skId);
    return !!it && it.k === 's' && it.rar === 'm';
}

function wskLev(mesh) {
    const s = mesh.userData.wsl;
    return !!(s && s.gun);
}

function wskLevStart(mesh) {
    const g = mesh.userData.heldGun;
    if (!wskMystic(g)) return false;
    const s = mesh.userData.wsl || (mesh.userData.wsl = { gun: null, t: 0, fx: null });
    wskLevStop(mesh);
    s.gun = g;
    s.t = 0;
    snxPlay('wsk_mystic', mesh === player ? {} : { pos: mesh.position });
    return true;
}

function wskLevStop(mesh) {
    const s = mesh.userData.wsl;
    if (!s || !s.gun) return;
    wskUnpose(mesh);
    s.gun = null;
    if (s.fx) s.fx.visible = false;
}

function wskUnpose(mesh) {
    const s = mesh.userData.wsl;
    if (!s || !s.on) return;
    s.on = false;
    if (s.held && s.held === mesh.userData.heldGun) {
        s.held.position.copy(s.p);
        s.held.quaternion.copy(s.q);
        if (s.sync) s.held.updateMatrixWorld(true);
    }
}

function wskLevFx() {
    const n = 46,
        g = new THREE.BufferGeometry(),
        c = document.createElement('canvas');
    c.width = c.height = 32;
    const k = c.getContext('2d', { alpha: false }),
        q = k.createRadialGradient(16, 16, 0, 16, 16, 15);
    q.addColorStop(0, '#ffffff');
    q.addColorStop(0.3, '#b08aff');
    q.addColorStop(1, '#000000');
    k.fillStyle = q;
    k.fillRect(0, 0, 32, 32);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const p = new THREE.Points(
        g,
        new THREE.PointsMaterial({
            map: new THREE.CanvasTexture(c),
            size: 0.05,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
        })
    );
    p.frustumCulled = false;
    p.userData.noCull = true;
    return p;
}

function wskPose(mesh, dt) {
    const s = mesh.userData.wsl;
    if (!s || !s.gun) return;
    const g = s.gun,
        me = mesh === player;
    if (g !== mesh.userData.heldGun || !g.parent || (me && (inspBusy() || cdrReload(weaponKeyOfModel(g)) > 0))) {
        wskLevStop(mesh);
        return;
    }
    s.t += Math.min(dt, 0.05);
    const t = s.t,
        L = WSK_LEV,
        sm = (a, b) => {
            const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
            return x * x * (3 - 2 * x);
        };
    if (t >= L.end) {
        wskLevStop(mesh);
        if (me) {
            const k = inspKey();
            if (k && INSP_OF[k].wsk) INSP_OF[k].wsk();
        }
        return;
    }
    const e = sm(0, L.up) * (1 - sm(L.t1, L.end)),
        turn = sm(L.t0, L.t1),
        W = _wl,
        P = wskPrep(weaponKeyOfModel(g));
    s.held = g;
    s.p = (s.p || new THREE.Vector3()).copy(g.position);
    s.q = (s.q || new THREE.Quaternion()).copy(g.quaternion);
    s.on = true;
    mesh.updateMatrixWorld(true);
    g.matrixWorld.decompose(W.p, W.q, W.s);
    W.c.copy(P.c).applyMatrix4(g.matrixWorld);
    const fp = me && !state.thirdPerson;
    if (fp) {
        camera.getWorldDirection(W.f);
    } else W.f.set(Math.sin(mesh.rotation.y), 0, Math.cos(mesh.rotation.y));
    W.u.set(0, 1, 0);
    W.r.crossVectors(W.f, W.u).normalize();
    if (fp) W.u.crossVectors(W.r, W.f).normalize();

    // 横を向けて見せながら、銃身を軸に1回転
    W.a.setFromAxisAngle(W.u, e * (fp ? 1.32 : 1.1));
    W.b.setFromAxisAngle(W.f.clone().applyQuaternion(W.a), turn * Math.PI * 2);
    const off = W.p.clone().sub(W.c);
    W.b.multiply(W.a);
    off.applyQuaternion(W.b);
    W.q.premultiply(W.b);
    if (fp) {
        const to = camera.position
            .clone()
            .addScaledVector(W.f, Math.max(0.62, P.L * 0.78))
            .addScaledVector(W.u, -0.05 + Math.sin(t * 5) * 0.008);
        W.c.lerp(to, e);
    } else W.c.addScaledVector(W.u, e * 0.3).addScaledVector(W.f, e * 0.12);
    W.p.copy(W.c).add(off);
    W.m.compose(W.p, W.q, W.s);
    W.n.copy(g.parent.matrixWorld).invert().multiply(W.m).decompose(g.position, g.quaternion, W.s);
    g.updateMatrixWorld(true);
    if (!s.fx) s.fx = wskLevFx();
    if (s.fx.parent !== scene) scene.add(s.fx);
    s.fx.visible = mesh.visible;
    const A = s.fx.geometry.attributes.position,
        n = A.count,
        ax = W.f.clone().applyQuaternion(W.a);
    for (let i = 0; i < n; i++) {
        const a = i * 2.4 + t * (2.2 + (i % 5) * 0.5),
            z = (((i * 0.618 + t * 0.35) % 1) - 0.5) * P.L * 1.15,
            r = (0.09 + (i % 7) * 0.014) * (0.3 + 0.7 * e);
        A.setXYZ(
            i,
            W.c.x + ax.x * z + W.u.x * Math.sin(a) * r + W.r.x * 0 + (ax.y * W.u.z - ax.z * W.u.y) * Math.cos(a) * r,
            W.c.y + ax.y * z + W.u.y * Math.sin(a) * r + (ax.z * W.u.x - ax.x * W.u.z) * Math.cos(a) * r,
            W.c.z + ax.z * z + W.u.z * Math.sin(a) * r + (ax.x * W.u.y - ax.y * W.u.x) * Math.cos(a) * r
        );
    }
    A.needsUpdate = true;
    s.fx.material.size = 0.035 * (0.5 + e);
    s.fx.material.color.setScalar(e);
}
Object.assign(SNX_DEF, {
    wsk_mystic: {
        dur: 2.2,
        k: 2,
        v: 0.16,
        parts: [
            [523, 0],
            [784, 0.12],
            [1047, 0.24],
            [1319, 0.4],
            [1568, 0.62],
            [2093, 0.9],
            [1568, 1.25],
        ]
            .map(([f, t], i) => ({ f0: f, a: 0.03, d: 0.75, g: 0.34 - i * 0.02, t }))
            .concat([{ n: 'bandpass', f0: 900, f1: 5200, q: 1.2, a: 0.5, d: 1.3, g: 0.16 }]),
    },
});
