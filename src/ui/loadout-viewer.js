// 陳列の画面(ロビーのロードアウト)
const vw = {
    on: false,
    sel: false,
    cat: 'primary',
    key: '',
    t: 0,
    o: 0,
    q: 0,
    sw: 0,
    zoom: 1,
    zoomTo: 1,
    vx: 0,
    vy: 0,
    cx: 0,
    cy: 0,
    fit: 1,
    rig: null,
    el: null,
    ptr: new Map(),
    pinch: 0,
    hid: [],
    models: {},
    backT: 0,
};
const VW_Z = 6,
    VW_FOV = 40,
    VW_H = 2 * Math.tan((VW_FOV * Math.PI) / 360) * VW_Z; // 武器の置いてある奥行きで、画面の縦に入る長さ
const VW_ICON = {
    exit: '<path d="M14 14 50 50M50 14 14 50" stroke="#ff4a3d" stroke-width="13" stroke-linecap="round"/>',
    swap: '<path d="M10 22h36l-9-10M54 42H18l9 10" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    skin: '<path d="M22 10 8 20l7 11 5-3v26h24V28l5 3 7-11-14-10c-3 6-17 6-20 0z" fill="currentColor"/>',
    paint: '<path d="M48 6c6 0 10 5 8 10L38 40l-10-9L44 9c1-2 2-3 4-3zM25 34l10 9c1 9-7 15-17 15-5 0-10-2-13-5 6 0 8-3 9-8 1-6 5-11 11-11z" fill="currentColor"/>',
    fin: '<path d="M32 5l6 17 18-6-10 16 13 13-18-1-3 16-9-14-15 9 5-17L4 29l17-4-3-17z" fill="currentColor"/>',
    primary: '<path d="M3 30h9l3-5h26v3h20v4H41l-3 6h-8l-3 12h-8l3-12h-6L6 48H2z" fill="currentColor"/>',
    secondary: '<path d="M8 20h46v11H33l-3 6h-6l-4 17H8l5-22z" fill="currentColor"/>',
    melee: '<path d="M54 8 26 36l6 6L56 14zM22 36l10 10-4 4-4-4-9 11-6-6 11-9-4-4z" fill="currentColor"/>',
    utility: '<path d="M26 8h14v5h8l5 11-4 2-4-8h-5v5a18 18 0 1 1-14 0z" fill="currentColor"/>',
};
const vwIco = (k) => '<svg viewBox="0 0 64 64" aria-hidden="true">' + VW_ICON[k] + '</svg>';
const vwEase = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3),
    vwInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function vwEsc(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

function vwDotTex(star) {
    // iOS Safari の色ノイズ対策: 透明つきの画像にすると薄い所の色がつぶれるので、黒地に明るさを直接描く(加算なので黒=何も足さない)
    const n = 128,
        c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d', { alpha: false }),
        im = x.createImageData(n, n),
        D = im.data;
    const mix = (a, b, u) => {
        u = Math.min(1, Math.max(0, u));
        return a + (b - a) * u * u * (3 - 2 * u);
    };
    for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
            const X = Math.abs(((i + 0.5) / n) * 2 - 1),
                Y = Math.abs(((j + 0.5) / n) * 2 - 1),
                r = Math.hypot(X, Y);
            let v;
            if (star) {
                const g = Math.max(0, 1 - r),
                    k = Math.sqrt(X) + Math.sqrt(Y);
                v = g * g * 0.45 + mix(1, 0, (k - 0.72) / 0.2);
            } // 4つ角の星+まわりの光
            else v = r < 0.72 ? 0.55 + (0.2 * r) / 0.72 : mix(0.75, 0, (r - 0.72) / 0.24);
            const q = Math.min(255, v * 255),
                o = (j * n + i) * 4,
                e = q > 2 ? q + (Math.random() - 0.5) * 2 : 0;
            D[o] = D[o + 1] = D[o + 2] = Math.max(0, Math.round(e));
            D[o + 3] = 255;
        }
    x.putImageData(im, 0, 0);
    const T = new THREE.CanvasTexture(c);
    T.format = THREE.RGBFormat;
    T.generateMipmaps = false;
    T.minFilter = THREE.LinearFilter;
    return T;
}

function vwSlab(w, h, d, r, mat, y) {
    // 角を丸めた箱
    const s = new THREE.Shape(),
        a = w / 2 - r,
        b = d / 2 - r;
    s.absarc(a, b, r, 0, Math.PI / 2);
    s.absarc(-a, b, r, Math.PI / 2, Math.PI);
    s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5);
    s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
    const bv = Math.min(0.06, h / 4),
        g = new THREE.ExtrudeGeometry(s, {
            depth: h - bv * 2,
            bevelEnabled: true,
            bevelThickness: bv,
            bevelSize: bv,
            bevelSegments: 2,
            curveSegments: 5,
        });
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.y = y - h + bv;
    return m;
}

function vwBuild() {
    if (vw.rig) return vw.rig;
    const sc = new THREE.Scene(),
        cam = new THREE.PerspectiveCamera(VW_FOV, 1, 0.1, 60);
    sc.background = new THREE.Color(0x0b0a12);

    // 灯りの数は武器の写真と同じ(環境光1+平行光2)。同じ材質の組み直しが起きず、開いた時に固まらない
    sc.add(new THREE.AmbientLight(0xfff0e0, 0.8));
    const k = new THREE.DirectionalLight(0xffe2b8, 1.0);
    k.position.set(-2.5, 4, 5);
    sc.add(k);
    const rim = new THREE.DirectionalLight(0x9db8ff, 0.5);
    rim.position.set(3, 2, -4);
    sc.add(rim);
    const mk = (n) => {
        const t = new THREE.WebGLRenderTarget(640, 400, { depthBuffer: n === 0 });
        t.texture.encoding = renderer.outputEncoding;
        return t;
    };
    const rt = [mk(0), mk(1)];
    const back = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 1),
        new THREE.MeshBasicMaterial({
            map: rt[0].texture,
            color: 0x8f86a0,
            depthWrite: false,
            toneMapped: false,
            dithering: true,
        })
    );
    back.position.z = -6;
    back.renderOrder = -5;
    sc.add(back);
    const bm = new THREE.ShaderMaterial({
        uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } },
        depthTest: false,
        depthWrite: false,
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:
            'uniform sampler2D t;uniform vec2 d;varying vec2 u;void main(){vec4 c=vec4(0.);float w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)*.045);c+=texture2D(t,u+d*float(i))*k;w+=k;}c/=w;float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));gl_FragColor=vec4(c.rgb+(n-.5)/255.,1.);}',
    });
    const bs = new THREE.Scene(),
        bq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bm);
    bq.frustumCulled = false;
    bs.add(bq);

    // 台と贈り物
    const tb = new THREE.Group();
    sc.add(tb);
    const P = (c, s, n) => new THREE.MeshPhongMaterial({ color: c, specular: s || 0x222222, shininess: n || 30 });
    const gold = NL_XMAS ? P(0x8f6418, 0xd9a850, 40) : P(0x34425e, 0x7f97c0, 40),
        gold2 = NL_XMAS ? P(0x5e4012, 0x8a6428, 26) : P(0x1f2739, 0x3c4a6a, 26),
        dark = P(0x1d1b22, 0x333340, 20),
        red = P(0xa51620, 0xff8a80, 60),
        wht = P(0xd9dbe2, 0xffffff, 40),
        grn = P(0x1c5a34, 0x88cc99, 30);
    tb.add(
        vwSlab(3.5, 0.42, 1.5, 0.12, gold, 0),
        vwSlab(3.3, 0.12, 1.34, 0.08, dark, -0.42),
        vwSlab(3.42, 1.5, 1.44, 0.1, gold2, -0.54)
    );
    for (const x of [-1.15, 1.15]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.52, 1.68), dark);
        b.position.set(x, -1.3, 0);
        tb.add(b);
    }
    const cyl = (r, h, m, x, y, z) => {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), m);
        c.position.set(x, y, z);
        tb.add(c);
        return c;
    };
    if (NL_XMAS) {
        // ここから贈り物
        cyl(0.44, 0.2, red, -2.05, 0.3, -0.5);
        cyl(0.4, 0.62, wht, -2.05, -0.1, -0.5);
        cyl(0.44, 0.5, red, -2.05, -0.65, -0.5);
        const bow = (x, y, z, s, m) => {
            for (const d of [-1, 1]) {
                const l = new THREE.Mesh(new THREE.SphereGeometry(0.17 * s, 10, 8), m);
                l.scale.set(1.25, 0.8, 0.45);
                l.rotation.z = d * 0.5;
                l.position.set(x + d * 0.17 * s, y + 0.03 * s, z);
                tb.add(l);
                const t = new THREE.Mesh(new THREE.BoxGeometry(0.09 * s, 0.34 * s, 0.03), m);
                t.rotation.z = d * 0.45;
                t.position.set(x + d * 0.1 * s, y - 0.2 * s, z);
                tb.add(t);
            }
            const c = new THREE.Mesh(new THREE.SphereGeometry(0.07 * s, 8, 6), m);
            c.position.set(x, y, z + 0.05);
            tb.add(c);
        };
        bow(-2.05, 0.22, -0.04, 1, red);
        const box = (w, h, d, m, x, y, z, ry) => {
            const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
            b.position.set(x, y, z);
            b.rotation.y = ry;
            tb.add(b);
            const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h * 1.03, d * 1.03), m === grn ? red : gold);
            r1.position.copy(b.position);
            r1.rotation.y = ry;
            tb.add(r1);
        };
        box(0.8, 0.8, 0.8, grn, 2.25, -0.35, -0.7, 0.4);
        box(0.55, 0.45, 0.55, red, 2.35, 0.27, -0.75, 0.1);
    }

    // ぼけた電球と、またたく星
    const dot = vwDotTex(false),
        star = vwDotTex(true),
        sp = [],
        C = [0xffc46a, 0xff6a5a, 0x7dffb0, 0x8ab8ff, 0xffe9a8, 0xd58aff];
    for (let i = 0; i < (NL_XMAS ? 30 : 0); i++) {
        const st = i >= 14,
            h = (n) => {
                const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
                return v - Math.floor(v);
            };
        const s = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: st ? star : dot,
                color: C[i % C.length],
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
                opacity: 0.3,
                toneMapped: false,
            })
        );
        s.userData = {
            x: h(1) - 0.5,
            y: h(2) - 0.5,
            z: st ? -1.6 - h(3) : -4.5,
            p: h(4) * 6.3,
            w: 0.8 + h(5) * 1.8,
            a: st ? 0.95 : 0.3,
            s: st ? 0.12 + h(6) * 0.17 : 0.3 + h(6) * 0.5,
        };
        s.renderOrder = -4;
        sc.add(s);
        sp.push(s);
    }
    const piv = new THREE.Group(),
        spin = new THREE.Group(),
        base = new THREE.Group();
    piv.add(spin);
    spin.add(base);
    sc.add(piv);
    return (vw.rig = { sc, cam, rt, back, bs, bm, tb, sp, piv, spin, base });
}

// 今のロビーを1枚だけ撮って、ぼかして後ろに置く
function vwShootBack() {
    const g = vw.rig,
        c = new THREE.PerspectiveCamera(52, 1.6, 0.1, 400),
        pv = player.visible,
        pt = renderer.getRenderTarget();
    c.position.set(-3.5, 2.6, 0);
    c.lookAt(6.5, 3.6, 11);
    c.updateMatrixWorld();
    player.visible = false;
    try {
        renderer.setRenderTarget(g.rt[0]);
        renderer.render(scene, c);
        for (const [a, b, x, y] of [
            [0, 1, 1.5 / 640, 0],
            [1, 0, 0, 1.5 / 400],
        ]) {
            g.bm.uniforms.t.value = g.rt[a].texture;
            g.bm.uniforms.d.value.set(x, y);
            renderer.setRenderTarget(g.rt[b]);
            renderer.render(g.bs, g.cam);
        }
    } finally {
        renderer.setRenderTarget(pt);
        player.visible = pv;
    }
}
const _vwM = new THREE.Matrix4(),
    _vwV = new THREE.Vector3(),
    _vwQ = new THREE.Quaternion(),
    _vwX = new THREE.Vector3(1, 0, 0),
    _vwY = new THREE.Vector3(0, 1, 0),
    _vwB = new THREE.Box3();
function vwModel(key) {
    // 飾る用に別に作る(手に持っている物を借りない)。真横から見て、銃口が左上を向く
    if (vw.models[key]) return vw.models[key];
    const reg = WEAPON_REGISTRY[key],
        m = key === 'fist' ? buildFistPhotoModel() : reg && reg.buildModel ? reg.buildModel() : null;
    if (!m) return null;
    m.traverse((o) => {
        if (o.isSprite || o.isPoints || o.isLight) o.visible = false;
    });
    m.position.set(0, 0, 0);
    m.quaternion.identity();
    m.visible = true;
    const view = WEAPON_PHOTO_VIEWS[key],
        d = view ? new THREE.Vector3(...view.dir).normalize() : new THREE.Vector3(1, 0, 0);
    const h = new THREE.Group(),
        tilt = new THREE.Group(),
        out = new THREE.Group();
    h.add(m);
    tilt.add(h);
    out.add(tilt);
    h.quaternion
        .setFromRotationMatrix(
            _vwM.lookAt(d, _vwV.set(0, 0, 0), Math.abs(d.y) > 0.95 ? new THREE.Vector3(0, 0, -1) : _vwY)
        )
        .invert();
    if (!view) tilt.rotation.z = -0.42;
    else if (key === 'candycane') tilt.rotation.z = -2.45; // 杖は、曲がった方を上にして斜めに立てる
    out.updateMatrixWorld(true);
    _vwB.makeEmpty();
    m.traverse((o) => {
        if (o.isMesh && o.visible && o.geometry) _vwB.expandByObject(o);
    });
    const c = _vwB.getCenter(new THREE.Vector3()),
        z = _vwB.getSize(new THREE.Vector3());
    tilt.position.sub(c);
    out.userData.size = z;
    out.userData.m = m;
    return (vw.models[key] = out);
}

function vwShow(cat) {
    const key = currentLoadout[cat],
        ch = key !== vw.key;
    vw.cat = cat;
    vw.key = key;
    const b = vw.rig.base;
    while (b.children.length) b.remove(b.children[0]);
    let m = null;
    try {
        m = vwModel(key);
    } catch (e) {
        console.warn('[陳列] 模型を作れませんでした', key, e);
    }
    if (ch) wsk.try = chm.try = '';
    if (m) b.add(m);
    wskShowNow();
    if (ch) {
        if (vw.on && vw.cat === vw.lastCat) vwSnd('pick');
        vw.sw = 0;
        vw.zoomTo = 1;
        vw.vx = vw.vy = 0;
        vw.rig.spin.quaternion.setFromAxisAngle(_vwY, 0.22);
    }
    vw.lastCat = cat;
    vwList();
}

function vwList() {
    const el = vw.el,
        cat = LOADOUT_CATEGORIES.find((c) => c.id === vw.cat),
        L = el.querySelector('.vw-list'),
        top = L.dataset.cat === vw.cat ? L.scrollTop : -1;
    el.querySelector('.vw-cats').innerHTML = LOADOUT_CATEGORIES.map(
        (c) =>
            '<button type="button" data-vc="' +
            c.id +
            '" class="' +
            (c.id === vw.cat ? 'on' : '') +
            '" aria-label="' +
            c.name +
            '">' +
            vwIco(c.id) +
            '</button>'
    ).join('');
    el.querySelector('.vw-cat').textContent = cat.name;
    L.classList.toggle('sk', wsk.ui);
    if (wsk.ui) {
        wskList(L);
        return;
    }
    L.innerHTML = loadoutDisplayOrder(cat.weapons)
        .filter(weaponVisibleToMe)
        .map(
            (w) =>
                '<button type="button" data-vk="' +
                w +
                '" class="' +
                (w === vw.key ? 'on ' : '') +
                (WEAPON_RARITY[w] ? 'r-' + WEAPON_RARITY[w] : '') +
                '">' +
                weaponIconSvg(w, 'vw-wi') +
                '<span>' +
                vwEsc(WEAPON_DISPLAY_NAME[w] || w) +
                '</span></button>'
        )
        .join('');
    L.dataset.cat = vw.cat;
    if (top >= 0) L.scrollTop = top;
    else {
        const on = L.querySelector('.on');
        L.scrollTop = on ? on.offsetTop - L.clientHeight * 0.3 : 0;
    }
}

function vwCareer() {
    acc.photo = null;
    const st = acc.aid && acc.st,
        g = st ? st.w + st.l : 0;
    vw.el.querySelector('.vw-av').src = accPhoto();
    vw.el.querySelector('.vw-nm').textContent = shownName() || '名無し';
    vw.el.querySelector('.vw-st').textContent = st
        ? '勝率 ' + (g ? Math.round((st.w / g) * 100) + '%' : '--') + '  K/D ' + (st.k / Math.max(1, st.d)).toFixed(2)
        : 'ゲスト';
}

function vwUi() {
    if (vw.el) return;
    const el = (vw.el = document.createElement('div'));
    el.id = 'vw';
    const b = (a, t) =>
        '<button type="button" data-vb="' + a + '"><i>' + vwIco(a) + '</i><span>' + t + '</span></button>';
    el.innerHTML =
        '<div class="vw-stage"></div><div class="vw-side"><button type="button" class="vw-car" data-vb="card"><img class="vw-av" alt=""><div><small>キャリア</small><b class="vw-nm"></b><span class="vw-st"></span></div></button>' +
        '<div class="vw-box"><div class="vw-cats"></div><div class="vw-cat"></div><div class="vw-list"></div></div></div>' +
        '<div class="vw-hint">ドラッグで回す ・ ' +
        (isMobileDevice() ? 'ピンチ' : 'ホイール') +
        'で拡大</div><div class="vw-dock">' +
        b('exit', '退出する') +
        b('swap', '装備を変更') +
        b('paint', '武器の見た目') +
        b('skin', 'スキン') +
        b('fin', 'フィニッシャー') +
        '</div><div class="vw-wipe"></div>';
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t || vw.sel) return;
        const d = t.dataset;
        if (d.vc) {
            vwSnd('tick');
            vwShow(d.vc);
        } else if (d.vk) selectLoadoutWeapon(vw.cat, d.vk);
        else if (d.vb === 'exit') closeLoadoutScreen();
        else if (d.vb === 'swap') vwGoSelect();
        else if (d.sk) wskClick(d.sk);
        else if (d.vb === 'paint') {
            vwSnd('tick');
            wskPanel(!wsk.ui);
        } else if (d.vb === 'skin') openSkinPanel();
        else if (d.vb === 'fin') openFinisherPanel();
        else if (d.vb === 'card') accOpen('card');
    });
    for (const n of ['mousedown', 'touchstart', 'touchmove', 'pointerdown', 'wheel'])
        el.addEventListener(n, (e) => e.stopPropagation(), { passive: true });
    // 1本で回す、2本で拡大。離すと勢いが残って、だんだん止まる
    const S = el.querySelector('.vw-stage'),
        P = vw.ptr,
        gap = () => {
            const [a, c] = [...P.values()];
            return Math.hypot(a.x - c.x, a.y - c.y);
        };
    S.addEventListener('pointerdown', (e) => {
        try {
            S.setPointerCapture(e.pointerId);
        } catch (x) {}
        P.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (P.size === 2) vw.pinch = gap() / vw.zoomTo;
        vw.vx = vw.vy = 0;
        el.classList.add('used');
    });
    S.addEventListener('pointermove', (e) => {
        const p = P.get(e.pointerId);
        if (!p) return;
        const dx = e.clientX - p.x,
            dy = e.clientY - p.y;
        p.x = e.clientX;
        p.y = e.clientY;
        if (P.size === 1) {
            vwTurn(dx * 0.0085, dy * 0.0085);
            const n = performance.now(),
                dt = Math.max(0.008, (n - (vw.mt || 0)) / 1000);
            vw.mt = n;
            vw.vx = ((dx * 0.0085) / dt) * 0.5 + vw.vx * 0.5;
            vw.vy = ((dy * 0.0085) / dt) * 0.5 + vw.vy * 0.5;
        } else if (P.size === 2) vwZoom(gap() / vw.pinch);
    });
    const up = (e) => {
        if (!P.delete(e.pointerId)) return;
        if (P.size || performance.now() - (vw.mt || 0) > 90) vw.vx = vw.vy = 0;
    };
    for (const n of ['pointerup', 'pointercancel']) S.addEventListener(n, up);
    S.addEventListener(
        'wheel',
        (e) => {
            e.preventDefault();
            vwZoom(vw.zoomTo * Math.exp(-e.deltaY * 0.0015));
        },
        { passive: false }
    );
    S.addEventListener('dblclick', () => {
        vw.zoomTo = 1;
        vw.vx = vw.vy = 0;
        vw.home = 1;
    });
}

function vwZoom(z) {
    vw.zoomTo = Math.min(2.6, Math.max(0.6, z));
}

function vwTurn(ax, ay) {
    const q = vw.rig.spin.quaternion;
    vw.home = 0;
    q.premultiply(_vwQ.setFromAxisAngle(_vwY, ax)).premultiply(_vwQ.setFromAxisAngle(_vwX, ay)).normalize();
}

// 操作の音(その場で合成): pick=金具がはまる音 / tick=切り替え / go・back=風を切る音
function vwSnd(kind) {
    try {
        gunAudio.init();
        const x = gunAudio.ctx;
        if (!x || x.state !== 'running') return;
        const t = x.currentTime,
            out = gunAudio.destination;
        const noise = (at, len, type, f0, f1, q, v, att) => {
            const s = x.createBufferSource(),
                f = x.createBiquadFilter(),
                g = x.createGain();
            s.buffer = getSfxNoise(x, 'vwNoise', 0.6, sfxFlat);
            f.type = type;
            f.Q.value = q;
            f.frequency.setValueAtTime(f0, t + at);
            f.frequency.exponentialRampToValueAtTime(f1, t + at + len);
            g.gain.setValueAtTime(0.0001, t + at);
            g.gain.exponentialRampToValueAtTime(v, t + at + att);
            g.gain.exponentialRampToValueAtTime(0.0001, t + at + len);
            s.connect(f);
            f.connect(g);
            g.connect(out);
            s.start(t + at);
            s.stop(t + at + len + 0.02);
        };
        const tone = (at, len, f0, f1, v) => {
            const o = x.createOscillator(),
                g = x.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(f0, t + at);
            o.frequency.exponentialRampToValueAtTime(f1, t + at + len);
            g.gain.setValueAtTime(v, t + at);
            g.gain.exponentialRampToValueAtTime(0.0001, t + at + len);
            o.connect(g);
            g.connect(out);
            o.start(t + at);
            o.stop(t + at + len + 0.02);
        };
        if (kind === 'pick') {
            noise(0, 0.05, 'bandpass', 3200, 2200, 2.5, 0.3, 0.003);
            tone(0, 0.09, 210, 95, 0.22);
            noise(0.085, 0.07, 'bandpass', 2000, 1200, 3, 0.36, 0.003);
            tone(0.085, 0.12, 150, 65, 0.28);
        } else if (kind === 'tick') {
            noise(0, 0.035, 'bandpass', 3800, 3000, 3, 0.2, 0.002);
            tone(0, 0.05, 620, 480, 0.07);
        } else {
            const g = kind === 'go';
            noise(0, 0.5, 'bandpass', g ? 320 : 1700, g ? 2300 : 300, 1.1, 0.34, g ? 0.24 : 0.12);
            if (g) tone(0.4, 0.16, 120, 55, 0.24);
        }
    } catch (e) {}
}

function vwKey(e) {
    // 上下で武器、左右で種類
    const d = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -2, ArrowRight: 2 }[e.code];
    if (!d) return false;
    const C = LOADOUT_CATEGORIES,
        i = C.findIndex((c) => c.id === vw.cat);
    if (Math.abs(d) === 2) {
        vwSnd('tick');
        vwShow(C[(i + d / 2 + C.length) % C.length].id);
    } else {
        const L = loadoutDisplayOrder(C[i].weapons).filter(weaponVisibleToMe);
        selectLoadoutWeapon(vw.cat, L[(L.indexOf(vw.key) + d + L.length) % L.length]);
        const on = vw.el.querySelector('.vw-list .on');
        if (on) on.scrollIntoView({ block: 'nearest' });
    }
    return true;
}

function vwWarm() {
    if (!LOBBY_HANGAR) return;
    const pt = renderer.getRenderTarget();
    try {
        vwBuild();
        vwShootBack();
        const g = vw.rig,
            m = vwModel(currentLoadout.primary);
        if (m) g.base.add(m);
        g.cam.position.z = VW_Z;
        renderer.setRenderTarget(g.rt[1]);
        renderer.render(g.sc, g.cam);
        if (m) g.base.remove(m);
    } catch (e) {
        console.warn('[陳列] 下準備に失敗しました', e);
    }
    renderer.setRenderTarget(pt);
}

function vwOpen() {
    try {
        vwBuild();
        vwUi();
        vwShootBack();
        vw.key = '';
        vw.sel = false;
        vw.o = vw.q = vw.t = 0;
        vw.zoom = 1;
        vw.cx = NaN;
        vw.ptr.clear();
        clearTimeout(vw.backT);
        vwCareer();
        vwShow(vw.cat);
    } catch (e) {
        console.warn('[陳列] 開けませんでした。今までの画面を出します', e);
        vw.on = false;
        return false;
    }
    vw.on = loadoutScreenOpen = true;
    for (const k in keys) keys[k] = false;
    state.moveForward = state.moveRight = 0;

    // ロビーの操作ボタンなど、下にある物だけ隠す(対戦の誘いなど、上に出る物は残す)
    for (const o of document.body.children) {
        if (o === vw.el || o === loadoutOverlayEl || o.tagName === 'CANVAS' || o.tagName === 'SCRIPT') continue;
        const z = +getComputedStyle(o).zIndex || 0;
        if (z < 61) {
            o.classList.add('vw-h');
            vw.hid.push(o);
        }
    }
    vw.el.className = 'on';
    vw.el.querySelector('.vw-list').dataset.cat = '';
    vwList();
    setLobbyBgmMuffled(true);
    blExitLock();
    return true;
}

function vwClose() {
    if (!vw.on) return;
    vw.on = vw.sel = false;
    clearTimeout(vw.backT);
    vw.el.className = '';
    wsk.ui = false;
    wsk.try = '';
    wsk.show = null;
    for (const o of vw.hid) o.classList.remove('vw-h');
    vw.hid.length = 0;
    loadoutOverlayEl.classList.remove('vw-in', 'vw-out');
    if (skinShop.open) closeSkinPanel();
    if (finUi.open) closeFinisherPanel();
}

function vwGoSelect() {
    if (vw.sel) return;
    clearTimeout(vw.backT);
    vw.sel = true;
    vwSnd('go');
    vw.vx = 0;
    vw.zoomTo = 1;
    vw.ptr.clear();
    renderLoadoutScreen();
    loadoutBodyEl.scrollTop = 0;
    vw.el.classList.add('go');
    loadoutOverlayEl.classList.remove('vw-out', 'vw-picked');
    loadoutOverlayEl.classList.add('active', 'vw-in');
}

function vwBack() {
    vw.sel = false;
    vwSnd('back');
    vw.el.classList.remove('go');
    loadoutOverlayEl.classList.remove('vw-in');
    loadoutOverlayEl.classList.add('vw-out');
    vwList();
    clearTimeout(vw.backT);
    vw.backT = setTimeout(() => loadoutOverlayEl.classList.remove('active', 'vw-out'), 340);
}

function vwFrame(dt) {
    if (gameMode !== 'lobby' || duel.active) {
        closeLoadoutScreen();
        return false;
    } // 試合が始まった
    const g = vw.rig,
        W = window.innerWidth,
        H = window.innerHeight,
        tall = H > W,
        c = g.cam,
        u = VW_H / H;
    cfgVwBg();
    vw.t += dt;
    vw.o = Math.min(1, vw.o + dt / 0.75);
    vw.sw = Math.min(1, vw.sw + dt / 0.5);
    vw.q += Math.max(-dt / 0.55, Math.min(dt / 0.55, (vw.sel ? 1 : 0) - vw.q));
    const o = vwEase(vw.o),
        q = vwInOut(vw.q),
        sw = vwEase(vw.sw);
    // 空いている所の真ん中に置く(横持ち: 一覧の右、縦持ち: 一覧の上)
    const wide = W > 900,
        lw = Math.min(560, W * 0.92);
    let x0 = tall ? 0 : Math.min(290, W * 0.3) + 12,
        x1 = W,
        y0 = tall ? 70 : 0,
        y1 = tall ? H * 0.52 : H - 84;
    if (vw.sel) {
        x0 = 0;
        x1 = wide && !tall ? W - lw - 24 : W;
        y0 = 0;
        y1 = H;
    }
    const tx = ((x0 + x1) / 2 - W / 2) * u,
        ty = (H / 2 - (y0 + y1) / 2) * u,
        m = g.base.children[0],
        z = m ? m.userData.size : null;
    const fit = z ? Math.min(((x1 - x0) * u * 0.86) / (z.x + z.z * 0.35), ((y1 - y0) * u * 0.7) / z.y) : 1,
        k = Math.min(1, dt * 7);
    if (vw.cx !== vw.cx || vw.sw === 0) vw.fit = fit;
    if (vw.cx !== vw.cx) {
        vw.cx = tx;
        vw.cy = ty;
    }
    vw.cx += (tx - vw.cx) * k;
    vw.cy += (ty - vw.cy) * k;
    vw.fit += (fit - vw.fit) * (vw.sw < 0.1 ? 1 : k);
    vw.zoom += (vw.zoomTo - vw.zoom) * Math.min(1, dt * 12);
    if (vw.home) g.spin.quaternion.slerp(_vwQ.setFromAxisAngle(_vwY, 0.22), Math.min(1, dt * 9));
    if (!vw.ptr.size && (Math.abs(vw.vx) > 0.01 || Math.abs(vw.vy) > 0.01)) {
        const f = Math.exp(-dt * 3.2);
        vwTurn(vw.vx * dt, vw.vy * dt);
        vw.vx *= f;
        vw.vy *= f;
    }
    g.piv.position.set(vw.cx + (1 - sw) * 1.6, vw.cy + Math.sin(vw.t * 1.3) * 0.025 + (1 - sw) * 0.3, 0);
    g.piv.rotation.set(0, (1 - sw) * -1.9 + q * 0.5 + (1 - o) * -0.8 + Math.sin(vw.t * 0.5) * 0.03, q * 0.12);
    g.piv.scale.setScalar(vw.fit * vw.zoom * (0.7 + 0.3 * sw));
    const ts = Math.min(1.1, ((x1 - x0) * u) / 5);
    g.tb.scale.setScalar(tall ? Math.max(0.5, ts) : 1);
    g.tb.position.set(vw.cx + 0.1, vw.cy - (tall ? 0.62 : 0.98), -1.35);

    // カメラ: 開く時は引きから寄る。選択画面へ行く時は、途中でぐっと寄って傾き、流れる
    const mid = Math.sin(vw.q * Math.PI);
    c.aspect = W / H;
    c.fov = VW_FOV + mid * 16;
    c.position.set(mid * 0.9, 0.05 + (1 - o) * 0.5, VW_Z + (1 - o) * 2.4 - mid * 1.7);
    c.rotation.set((1 - o) * -0.05, mid * 0.1, (1 - o) * 0.1 - mid * 0.13);
    c.updateProjectionMatrix();
    const bh = Math.max(9.4, (9.4 * c.aspect) / 1.6) * (1.12 + q * 0.12);
    g.back.scale.set(bh, bh, 1);
    g.back.position.x = -vw.cx * 0.15 - q * 0.4;
    for (const s of g.sp) {
        const d = s.userData,
            a = 0.5 + 0.5 * Math.sin(vw.t * d.w + d.p),
            vh = (VW_H * (VW_Z - d.z)) / VW_Z;
        s.position.set(d.x * vh * c.aspect * 1.05, d.y * vh, d.z);
        s.material.opacity = d.a * (0.25 + 0.75 * a * a);
        s.scale.setScalar((d.s * (d.a > 0.5 ? 0.6 + 0.5 * a : 1) * (VW_Z - d.z)) / VW_Z);
    }
    renderer.render(g.sc, c);
    return true;
}

function goToArenaShortcut() {
    if (gameMode !== 'lobby') return;
    if (duel.active) return;
    enterShootingRange();
}

let rangeReconnectRoomId = null;
function enterShootingRange() {
    if (currentRoomId) {
        leaveCurrentRoom();
        despawnAllRemotePlayers();
        rangeReconnectRoomId = MAIN_LOBBY_ID;
        currentRoomId = null;
    }
    setActiveArenaMap('range');
    setGameMode('arena');
}

function returnFromArenaToLobby() {
    if (botMatch.rangeRoom) stopRangeBotRoom();
    if (activeArenaMap === 'range') {
        if (rangeReconnectRoomId && !currentRoomId) connectToRoom(rangeReconnectRoomId);
        rangeReconnectRoomId = null;
    } else {
        switchMainRoom(MAIN_LOBBY_ID);
    }
    setGameMode('lobby');
}
document.getElementById('arena-shortcut-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        goToArenaShortcut();
    },
    { passive: false }
);
document.getElementById('arena-shortcut-btn').addEventListener('click', (e) => {
    e.preventDefault();
    goToArenaShortcut();
});
document.getElementById('bots-shortcut-btn').addEventListener(
    'touchstart',
    (e) => {
        e.preventDefault();
        showBotPodPanel();
    },
    { passive: false }
);
document.getElementById('bots-shortcut-btn').addEventListener('click', (e) => {
    e.preventDefault();
    showBotPodPanel();
});

const MAIN_LOBBY_ID = 'main-lobby';

const startOverlay = document.getElementById('start-overlay');
