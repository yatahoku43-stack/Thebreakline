// ジェム
// 見た目用の通貨。武器は買えないし、お金でも買えない
// ここは形と材質だけ。残高の方は gem-wallet.js
const GEM_K = 75; // 大きいほど角がとがる
var gem3 = { geo: {}, mat: null, icon: '', mats: null };
function gemPlanes() {
    // [nx, ny, nz, d]: n・p <= d の内側が石
    const L = [],
        A = (a, tilt, r, y) => {
            const h = Math.sin(tilt),
                v = Math.cos(tilt);
            L.push([h * Math.cos(a), v, h * Math.sin(a), h * r + v * y]);
        },
        Q = Math.PI / 4,
        R = Math.PI / 180;
    L.push([0, 1, 0, 0.4]); // 上の平らな面
    for (let i = 0; i < 8; i++) {
        A(i * Q, 40 * R, 1, 0.07);
        A((i + 0.5) * Q, 25 * R, 0.6, 0.4);
        A((i + 0.5) * Q, 50 * R, 0.985, 0.07);
        A(i * Q, 138 * R, 1, -0.06);
        A((i + 0.5) * Q, 128 * R, 0.985, -0.06);
    } // 上の大きな面・星の面・上のふち・下の大きな面・下のふち
    for (let i = 0; i < 16; i++) A((i * Q) / 2, 90 * R, 0.985, 0);
    return L;
}

function gemGeo(d) {
    // d = 細かさ(大きく映す時 18、山積み 8)
    if (gem3.geo[d]) return gem3.geo[d];
    const P = gemPlanes(),
        g = new THREE.IcosahedronGeometry(1, d),
        p = g.attributes.position,
        n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
        let x = p.getX(i),
            y = p.getY(i),
            z = p.getZ(i),
            lo = 9;
        const l = Math.hypot(x, y, z);
        x /= l;
        y /= l;
        z /= l;
        for (const q of P) {
            const k = q[0] * x + q[1] * y + q[2] * z;
            if (k > 0.01) lo = Math.min(lo, q[3] / k);
        }
        for (let k = 0; k < 4; k++) {
            let v = 0,
                w = 0;
            for (const q of P) {
                const e = q[0] * x + q[1] * y + q[2] * z,
                    h = GEM_K * (lo * e - q[3]);
                if (h < -9) continue;
                const u = Math.exp(h);
                v += u;
                w += u * e;
            }
            lo -= Math.log(v) / GEM_K / (w / v);
        }
        const X = x * lo,
            Y = y * lo,
            Z = z * lo;
        let a = 0,
            b = 0,
            c = 0;
        for (const q of P) {
            const w = Math.exp(GEM_K * (q[0] * X + q[1] * Y + q[2] * Z - q[3]));
            a += q[0] * w;
            b += q[1] * w;
            c += q[2] * w;
        }
        const s = Math.hypot(a, b, c);
        p.setXYZ(i, X, Y, Z);
        n.setXYZ(i, a / s, b / s, c / s);
    }
    g.deleteAttribute('uv');
    g.computeBoundingSphere();
    return (gem3.geo[d] = g);
}

function gemMat() {
    if (gem3.mat) return gem3.mat;
    const P = gemPlanes(),
        I = [P[0]];
    for (let i = 0; i < 8; i++) I.push(P[1 + i * 5], P[4 + i * 5]); // 中で光が跳ね返る面(大きい17枚だけ)
    return (gem3.mat = new THREE.ShaderMaterial({
        uniforms: {
            nl: { value: P.map((q) => new THREE.Vector4(q[0], q[1], q[2], q[3])) },
            pl: { value: I.map((q) => new THREE.Vector4(q[0], q[1], q[2], q[3])) },
            gl: { value: 0 },
        },
        toneMapped: false,
        vertexShader:
            'varying vec3 vO,vN,vV,a0,a1,a2;void main(){mat4 M=modelMatrix;\n#ifdef USE_INSTANCING\nM=M*instanceMatrix;\n#endif\nvec4 w=M*vec4(position,1.);mat3 R=mat3(M);float s=length(R[0]);R/=s;a0=R[0];a1=R[1];a2=R[2];vO=position;vN=normal;vV=(cameraPosition-w.xyz)*R;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `uniform vec4 nl[${P.length}];uniform vec4 pl[17];uniform float gl;varying vec3 vO,vN,vV,a0,a1,a2;
float bx(vec3 d,vec3 c,vec3 u,vec2 s,float e){float k=dot(d,c);if(k<=0.)return 0.;vec3 q=d/k-c,v=cross(c,u);vec2 a=abs(vec2(dot(q,u),dot(q,v)))-s;return 1.-smoothstep(-e,e,max(a.x,a.y));}
float lit(vec3 d){return bx(d,normalize(vec3(-.35,.9,.45)),normalize(vec3(.93,.35,0.)),vec2(.55,.32),.07)*1.25+bx(d,normalize(vec3(.95,.25,.45)),vec3(0.,1.,0.),vec2(.9,.14),.05)*.9+bx(d,normalize(vec3(-.95,.1,.5)),vec3(0.,1.,0.),vec2(.7,.10),.05)*.7+bx(d,normalize(vec3(.15,-.55,.9)),vec3(1.,0.,0.),vec2(.5,.08),.06)*.35;}
vec3 inn(vec3 p,vec3 d){float br=0.;vec3 q=p;for(int k=0;k<3;k++){float t=9.;vec3 m=vec3(0.,1.,0.);for(int i=0;i<17;i++){float c=dot(pl[i].xyz,d);if(c>.001){float h=(pl[i].w-dot(pl[i].xyz,q))/c;if(h<t&&h>-.05){t=h;m=pl[i].xyz;}}}q+=d*max(t,0.);if(k<2)d=reflect(d,m);}return d;}
void main(){vec3 N=vec3(0.);for(int i=0;i<${P.length};i++)N+=nl[i].xyz*exp(${GEM_K}.*(dot(nl[i].xyz,vO)-nl[i].w));N=normalize(N+vN*1e-4);vec3 V=normalize(vV);mat3 R=mat3(a0,a1,a2);float c=max(dot(N,V),0.),F=.06+.94*pow(1.-c,4.);
vec3 T=refract(-V,N,.52),D=inn(vO,T),W=R*D;
vec3 ds=vec3(lit(normalize(W+vec3(.035,0.,0.))),lit(W),lit(normalize(W-vec3(.035,0.,0.))));
float up=clamp(W.y*.5+.5,0.,1.),h=clamp(vO.y*.62+.62+.16*D.y+.10*N.x,0.,1.);
vec3 A=mix(vec3(.38,.95,1.),vec3(.76,.50,1.),smoothstep(.22,.95,h)),B=mix(vec3(.04,.46,.92),vec3(.36,.12,.90),smoothstep(.25,.95,h));
vec3 C=mix(B,A,.18+.82*up*up*(3.-2.*up))+A*.16;C=mix(C,vec3(.93,.97,1.),.08);C+=ds*vec3(.55,.55,.6);
vec3 r=R*reflect(-V,N);float L=lit(r);vec3 S=mix(vec3(.55,.60,.95),vec3(.95,.93,1.),clamp(r.y*.5+.5,0.,1.));
C=mix(C,S,F*.5)+L*(.62+.6*F)*vec3(1.);C+=vec3(.55,.45,.8)*pow(1.-c,3.)*.35;C+=gl*vec3(.35,.4,.5);
C=1.-exp(-C*1.85);C=pow(C,vec3(1.25));gl_FragColor=vec4(C,1.);}`,
    }));
}

function gemOne(d, s) {
    const m = new THREE.Mesh(gemGeo(d), gemMat());
    m.scale.setScalar(s || 1);
    return m;
}

// 山積み: L = [[x, y, z, 大きさ, 回転x, y, z], …]
function gemPile(L, d) {
    const I = new THREE.InstancedMesh(gemGeo(d || 9), gemMat(), L.length),
        o = new THREE.Object3D();
    L.forEach((q, i) => {
        o.position.set(q[0], q[1], q[2]);
        o.scale.setScalar(q[3]);
        o.rotation.set(q[4] || 0, q[5] || 0, q[6] || 0);
        o.updateMatrix();
        I.setMatrixAt(i, o.matrix);
    });
    I.frustumCulled = false;
    return I;
}

function gemRnd(s) {
    return () => {
        s = (s * 16807) % 2147483647;
        return s / 2147483647;
    };
}

function gemHeap(n, r, h, s, seed, y0) {
    // 円すいの山。外の段から積む
    const R = gemRnd(seed),
        L = [];
    let y = 0,
        k = r;
    while (L.length < n && k > s * 0.4) {
        const c = Math.max(1, Math.floor((6.283 * k) / (s * 1.75))),
            a = R() * 6.28;
        for (let i = 0; i < c && L.length < n; i++) {
            const t = a + (i / c) * 6.283,
                q = k + (R() - 0.5) * s * 0.5;
            L.push([
                Math.cos(t) * q,
                (y0 || 0) + y + s * (0.55 + R() * 0.3),
                Math.sin(t) * q,
                s * (0.85 + R() * 0.35),
                (R() - 0.5) * 1.7,
                R() * 6.28,
                (R() - 0.5) * 1.7,
            ]);
        }
        k -= s * 1.05;
        y += h / (r / (s * 1.05));
    }
    L.push([0, (y0 || 0) + h + s * 0.5, 0, s * 1.25, 0.25, R(), -0.2]);
    return L;
}

function gemMats() {
    if (gem3.mats) return gem3.mats;
    const e = revolverStudioEnvMap(),
        M = (c, r, m, k) =>
            new THREE.MeshStandardMaterial({
                color: c,
                roughness: r,
                metalness: m,
                envMap: e,
                envMapIntensity: k === undefined ? 0.7 : k,
            });
    return (gem3.mats = {
        cloth: M(0x6a4cc4, 0.85, 0, 0.6),
        cloth2: M(0x2d6fc0, 0.85, 0, 0.35),
        rope: M(0xf2c65a, 0.5, 0.3),
        gold: M(0xffc65a, 0.24, 0.85, 1.15),
        wood: M(0x6b3fa0, 0.42, 0.05, 0.5),
        steel: M(0xaab6cc, 0.28, 0.8, 1.0),
        dark: M(0x39435c, 0.45, 0.6, 0.8),
        in: new THREE.MeshBasicMaterial({ color: 0x1a1236 }),
    });
}

function gemSack(mat, w, h, open, seed) {
    // 布の袋。ひだと、しぼった口
    const pr = [
            [0, 0],
            [0.55, 0],
            [0.86, 0.05],
            [1, 0.2],
            [1.02, 0.38],
            [0.93, 0.56],
            [0.72, 0.72],
            [0.45, 0.83],
            [0.36, 0.87],
            [0.44, 0.93],
            [0.52, 1.0],
        ],
        N = 72,
        U = 34,
        pos = [],
        idx = [],
        c = new THREE.CatmullRomCurve3(pr.map(([r, y]) => new THREE.Vector3(r, y, 0)));
    for (let j = 0; j <= U; j++) {
        const q = c.getPoint(j / U),
            y = q.y,
            up = Math.max(0, (y - 0.45) / 0.55);
        let r = q.x;
        if (open) r = Math.max(r, Math.min(r + 0.5 * up, 0.84));
        for (let i = 0; i < N; i++) {
            const a = (i / N) * 6.2832,
                f =
                    1 +
                    up * (open ? 0.06 : 0.16) * Math.sin(a * 9 + seed) +
                    0.02 * Math.sin(a * 4 + y * 7 + seed) * Math.min(1, y * 6);
            pos.push(
                Math.cos(a) * r * f * w,
                (y + (open ? up * 0.03 * Math.sin(a * 5 + seed) : 0)) * h,
                Math.sin(a) * r * f * w
            );
        }
    }
    for (let j = 0; j < U; j++)
        for (let i = 0; i < N; i++) {
            const a = j * N + i,
                b = j * N + ((i + 1) % N);
            idx.push(a, a + N, b, b, a + N, b + N);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    mat.side = THREE.DoubleSide;
    return m;
}

function gemBadge(s) {
    const M = gemMats(),
        g = new THREE.Group(),
        r = new THREE.Mesh(new THREE.TorusGeometry(0.3 * s, 0.045 * s, 12, 40), M.gold),
        b = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * s, 0.3 * s, 0.04 * s, 40), M.dark);
    b.rotation.x = Math.PI / 2;
    const q = gemOne(14, 0.2 * s);
    q.position.z = 0.05 * s;
    q.rotation.x = 0.35;
    q.scale.z *= 0.6;
    g.add(r, b, q);
    return g;
}

// 商品の模型。中身は userData.open(0〜1) で開く。大きさは、だいたい横2・高さ2に収まる
function gemModel(k) {
    const g = new THREE.Group(),
        M = gemMats(),
        B = (w, h, d, m, x, y, z, p) => {
            const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
            q.position.set(x, y, z);
            (p || g).add(q);
            return q;
        };
    let op = () => {};
    if (k === 'hand') {
        g.add(
            gemPile(
                [
                    [-0.52, 0.3, 0.1, 0.36, 0.5, 0.3, 0.5],
                    [0.5, 0.3, 0.16, 0.38, 0.4, 1.3, -0.6],
                    [0.02, 0.3, 0.52, 0.36, 0.9, 0.2, 0.15],
                    [-0.04, 0.34, -0.42, 0.38, -0.5, 2, 0.3],
                ],
                14
            )
        );
        const t = gemOne(18, 0.56);
        t.position.set(0, 0.92, 0.06);
        t.rotation.set(0.32, 0.3, -0.16);
        g.add(t);
        g.userData.spin = t;
    } else if (k === 'pouch') {
        const s = gemSack(M.cloth, 0.72, 1.55, false, 1),
            r = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.05, 10, 36), M.rope);
        r.rotation.x = Math.PI / 2;
        r.position.y = 1.35;
        const b = gemBadge(1.05);
        b.position.set(0, 0.62, 0.72);
        b.rotation.x = -0.08;
        g.add(s, r, b);
        for (const d of [-1, 1]) {
            const t = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 20), M.rope);
            t.position.set(d * 0.13, 1.33, 0.32);
            t.rotation.z = d * 0.5;
            g.add(t);
        }
        g.add(
            gemPile(
                [
                    [-0.78, 0.22, 0.42, 0.27, 0.6, 0.4, 0.5],
                    [0.8, 0.24, 0.36, 0.3, 0.5, 1.2, -0.5],
                    [0.5, 0.18, 0.8, 0.22, 0.9, 0.2, 0.3],
                ],
                14
            )
        );
        op = (o) => {
            s.scale.set(1 + o * 0.12, 1 - o * 0.1, 1 + o * 0.12);
            r.scale.setScalar(1 + o * 0.7);
        };
    } else if (k === 'bag') {
        const s = gemSack(M.cloth2, 0.82, 1.45, true, 2),
            b = gemBadge(1.25);
        b.position.set(0, 0.62, 0.83);
        b.rotation.x = -0.08;
        g.add(s, b, gemPile(gemHeap(30, 0.52, 0.42, 0.2, 77, 1.12), 11));
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.045, 10, 48), M.rope);
        r.rotation.x = Math.PI / 2;
        r.position.y = 1.2;
        g.add(r);
        g.add(
            gemPile(
                [
                    [-0.92, 0.2, 0.36, 0.24, 0.6, 0.4, 0.5],
                    [0.92, 0.22, 0.4, 0.27, 0.5, 1.2, -0.5],
                    [-0.55, 0.16, 0.84, 0.2, 0.9, 0.2, 0.3],
                    [0.48, 0.17, 0.9, 0.2, 0.8, 1, -0.2],
                ],
                12
            )
        );
    } else if (k === 'chest') {
        const W = 1.9,
            D = 1.15,
            H = 0.72;
        B(W, H, D, M.wood, 0, H / 2, 0);
        B(W - 0.14, 0.02, D - 0.14, M.in, 0, H + 0.003, 0);
        const L = new THREE.Group();
        L.position.set(0, H, -D / 2);
        g.add(L);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(D / 2, D / 2, W, 28, 1, false, 0, Math.PI), M.wood);
        lid.rotation.z = Math.PI / 2;
        lid.position.set(0, 0, D / 2);
        lid.scale.x = 0.72;
        M.wood.side = THREE.DoubleSide;
        L.add(lid);
        for (const x of [-0.72, 0, 0.72]) {
            B(0.15, H + 0.02, D + 0.06, M.gold, x, H / 2, 0);
            const t = new THREE.Mesh(
                new THREE.CylinderGeometry(D / 2 + 0.03, D / 2 + 0.03, 0.15, 28, 1, false, 0, Math.PI),
                M.gold
            );
            t.rotation.z = Math.PI / 2;
            t.position.set(x, 0, D / 2);
            t.scale.x = 0.74;
            L.add(t);
        }
        for (const y of [0.06, H - 0.05]) B(W + 0.05, 0.1, D + 0.05, M.gold, 0, y, 0);
        const b = gemBadge(1.0);
        b.position.set(0, 0.06, D + 0.08);
        L.add(b);
        const pl = gemPile(
            gemHeap(46, 0.6, 0.5, 0.19, 31, H - 0.06).map((q) => {
                q[0] *= 1.3;
                q[2] *= 0.72;
                return q;
            }),
            10
        );
        g.add(
            pl,
            gemPile(
                [
                    [-1.02, 0.2, 0.62, 0.24, 0.6, 0.4, 0.5],
                    [0.98, 0.2, 0.68, 0.26, 0.5, 1.2, -0.5],
                    [0.5, 0.15, 0.92, 0.18, 0.5, 1.2, -0.5],
                ],
                12
            )
        );
        op = (o) => {
            L.rotation.x = -0.95 - o * 0.95;
        };
    } else if (k === 'hill') {
        const L = gemHeap(150, 1.25, 1.25, 0.2, 9, 0);
        g.add(gemPile(L, 8));
        const t = gemOne(18, 0.42);
        t.position.set(0, 1.72, 0);
        t.rotation.set(0.25, 0.3, -0.15);
        g.add(t);
        g.userData.spin = t;
    } else if (k === 'vault') {
        const Z = 0.45,
            ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.13, 16, 56), M.steel);
        ring.position.set(0, 0.98, Z);
        g.add(ring);
        const sh = new THREE.Shape();
        sh.moveTo(-1.08, -0.98);
        sh.lineTo(1.08, -0.98);
        sh.lineTo(1.08, 1.0);
        sh.lineTo(-1.08, 1.0);
        sh.closePath();
        const ho = new THREE.Path();
        ho.absarc(0, 0, 0.78, 0, Math.PI * 2);
        sh.holes.push(ho);
        const f = new THREE.Mesh(
            new THREE.ExtrudeGeometry(sh, {
                depth: 0.2,
                bevelEnabled: true,
                bevelThickness: 0.04,
                bevelSize: 0.04,
                bevelSegments: 3,
                curveSegments: 40,
            }),
            M.dark
        );
        f.position.set(0, 0.98, Z - 0.24);
        g.add(f);
        B(2.16, 1.98, 0.06, M.in, 0, 0.99, -0.55);
        for (const s of [-1, 1]) {
            B(0.06, 1.98, 0.8, M.dark, s * 1.08, 0.99, -0.16);
            B(2.16, 0.06, 0.8, M.dark, 0, 0.98 + s * 0.98, -0.16);
        }
        for (const x of [-0.95, 0.95])
            for (const y of [0.13, 1.83]) {
                const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 18), M.gold);
                c.rotation.x = Math.PI / 2;
                c.position.set(x, y, Z + 0.02);
                g.add(c);
            }
        g.add(
            gemPile(
                gemHeap(90, 0.78, 1.15, 0.18, 55, 0.16).map((q) => {
                    q[2] = q[2] * 0.42 - 0.08;
                    return q;
                }),
                8
            )
        );
        const d = new THREE.Group();
        d.position.set(-0.84, 0.98, Z + 0.06);
        g.add(d);
        const C = (r, h, m, z, n) => {
            const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, n || 48), m);
            q.rotation.x = Math.PI / 2;
            q.position.set(0.84, 0, z);
            d.add(q);
            return q;
        };
        C(0.76, 0.2, M.steel, 0.02);
        C(0.62, 0.05, M.dark, 0.14);
        const rg = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.03, 10, 48), M.gold);
        rg.position.set(0.84, 0, 0.14);
        d.add(rg);
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 6.283,
                c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 12), M.gold);
            c.rotation.z = Math.PI / 2;
            c.rotation.order = 'ZYX';
            c.rotation.z = a + Math.PI / 2;
            c.position.set(0.84 + Math.cos(a) * 0.75, Math.sin(a) * 0.75, 0);
            d.add(c);
        }
        const w = new THREE.Group();
        w.position.set(0.84, 0, 0.27);
        d.add(w);
        const wr = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 10, 40), M.gold);
        w.add(wr);
        for (let i = 0; i < 3; i++) {
            const q = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10), M.gold);
            q.rotation.z = (i * Math.PI) / 3;
            w.add(q);
        }
        const hb = gemOne(12, 0.14);
        hb.rotation.x = 0.9;
        hb.position.z = 0.06;
        w.add(hb);
        const fl = gemPile(
            [
                [0.55, 0.17, 0.85, 0.22, 0.6, 0.4, 0.5],
                [0.95, 0.2, 0.78, 0.25, 0.5, 1.2, -0.5],
                [0.2, 0.14, 0.98, 0.17, 0.5, 1.2, -0.5],
            ],
            16
        );
        g.add(fl);
        op = (o) => {
            d.rotation.y = -0.95 - o * 1.1;
            w.rotation.z = -o * 7;
        };
    }
    g.userData.op = op;
    op(0);
    g.userData.vs = { hand: 1.15, pouch: 1.1, bag: 1, chest: 0.98, hill: 0.9, vault: 0.86 }[k];
    g.userData.k = k;
    g.traverse((o) => {
        o.userData.noCull = true;
    });
    return g;
}
const GEM_ICON =
    'data:image/webp;base64,UklGRj4QAABXRUJQVlA4WAoAAAAwAAAAfwAAWwAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZBTFBIFwQAAAGgRm17IUl7U9Uar23btm3btm3btm3btm3vdvfMbrOU5MOgpyo5Z39GxATAX1UhImuRivUHjJ02fcnq1atmTp82pEvzKmUKZk4WhNiHQjJUXfDSHvnb5fH5JUmWZVmSJL/P63b9jnT8er5zRKWcKazMEiIKznv9wyVhGnis+FyOLy+3tUkfjtgTUWzJfbtEqB6J4vr6cGvjVFaGIGumsZccMqF6Vn+/2N0xfRBigpi4wbrXfkL1j10vNrRIaTEasmXuej6KUKNi191RZSKQgYTQfCPe+KixVfumOslNBhHCCi39oVLjE9/VthmsSH9CWJYdkYQyEn/ontKK9IVsaQ5GEcpQ8q5vYjPSkZhk2k9MGUueNgoV9YIs5R5qlMHq6WJmpAuUcI6PMjpqXDDSgVjwOqbMVk9ljj9r42+YMlx7Vz6+wtq7MGW6Zm8kxkui5R5CGY+jOoiBQ8l2eSn7cVRXIVAo7Rk/5SGO7GUKDEp3SqJ8JJGdzIFA6c76KS/Jr4bmACQ9LVGOfihjjlPCnT7K1dfFLHEImeelnH2fxxwrobWHcvddRjE2qeyEP+RSajEWIyTKYXwqOYrB+oPwiGobwlB0ZSTKZ2lOUHRdZU5Rd08hmvEKr8i7QtGs13hF1fOh/zuBuUXdfQQAuMkx/CkDAHwg/KLSJjOAg3KcRBUFUHhGlUMhoHGNuivwTtmKOEdcSVS+UamSi3PKwNuYb+qStRrnlrWQOTc16A3hmjIMWvu4JjeAsOsqz/zZABV2En6RHyKAZbiHX+puAIBEV2Vu+Xv8D2V6jXnlLvY/MNX7ySnyI0E0EDzJzSdlL4oOEu2SueRtDTFnua3xKDJbLISyXzF/tCfWWIC5uhNzx1UZYm2uHoU5g98liR2Yq9gxX1ztIa5i/geYJ+pBW5wARcyS+EGupIAAIkvZR5gT+FJ6IRAAYsJxDsID5XR6EQJty3jGxz7X4oQiBF6IKP9KZtzPFmECxKsl7civGsPUuwVsEO/BhVdFElZFTktlAh0K4fWPuZmk3WkYjECfYpKBj2XmaN9WpBVAv+YUiz9qTFGdhytZQd/mXEd+YVYQxX6udAjo31LusRuzgPi/7y8SDMYMbfXdT4ymeX9Nz2AC46ac6FCIkVTvs84pERga5dno0YxCVP+eqjYwvqnSeZUYgWDnrCwCMBGFtH1iAPVS9wgBASORmGT8d33hd8uKWU3AUmRNu8mlG9+rHVUibCKwVgjJd0HWge/zlYGZEgabgMliwmovlfjQot7vbJ8lZbhVAHabUnX8qgRE/fP5yNAqeVOEWRCw3ppj5Ac5dtj9/dq81uUyJbAJwMmgXONf+sj/sNf+bOuIRnkSBwnAV1v2vrsfPLm6Z26XkilCReCyEJwsReIQEf7+AgBWUDggMAoAADAtAJ0BKoAAXAA+MRSIQqIhIRdZ1xAgAwSyAGNYGmGf5DzVK6/hfx7xC1T+Z0596mfzp7Av6Zecr69/Mp+1XrbejX/N+od/a+pB9ADy4/ZL/cj0bv/hmuH0V/pn6y/6Hpbvb6CNEsthb7pzH+x+gh8x5zaVzIZ/pvtu+XX/i80n1R7BH8o/sX+47Cf7Zexh+nan+OCRcBFU+Mo+Bg/zGMzQ3pZj003o3qMa7dxU+7Ez/9aHLcYne5ReA3684E3/Vs6LleInPM6+ws/MHtQbB//y39OrksofSgRTnx2NNumFERqZ6BdrooLZrhG8Zrmv0xewDi42vGirIgWm8/nYGhYjv5gaWprUPb33O1QSM+CotGuSUGUcOEeBfabLR3hT7+En7ZeuD/jOL9W37v2B2/9xgOEqn2W6RklXZyKpVgNpmjtQASxvRD16t79qWbOCi2fUQHEpnrT4En1D6B7nPUod9RxiShvkNU828Z9lak7ZPgAA/q09WbkDMoSKjFf9SCeREouXMNVeW9TYAJeakwqyIrt4XhVVMgqjwrLEfnVO9BsyopiEQOl4E2DQ6lkt6JaAx4KIG/SKFGPiYA+uy8hxENJ0d7TNGkIkxWpZypEDrnM3ly84bwZHHHErVZXdLHHAGyGUwBtFd6G28auXdXbZfIhLbNrioshM4ncgDchDVDH/9Wjs46v8aHZVXEgfGIMKNJglEzsun/OPOly1YhQ/oOqH4qbwQJEDeTbjIC+DJ8lv7A+kL1X7q5glSYPzPiP/VGtTLlDCqIO899Io3YF2fxFn+xqKhPia0uRUtRoZ10Lze3bsHKXMZrHKRvIdAd9TXa+mLqn/M8xin2OfcoM/5tLCd+EhpJtW9SZYhc4Qkr2vU1gjx+mD8XXB0yLorYuMhF+UKqHCGEtFetSO5k6d96UO5paDizPPpheJ2sQliniPpwdwkTsoMfcAxT0Cpcy+/zrQbizuKlq/5i+p/HKOQNddV/46kfgfovnv/7/tGv+Xh8if8j8L9UKrhrst2X2CPG5UzgFJku1mPkM8rPuLoX0vvxCE+1sy4EO+D4YEHPbaPa56UW7eEMs1aofIeXtXX4ZegvOfahxKiYKu+yjiGdOzT7po7PXgtoxAMtCWrpl27QuyZp77nBndWUiQ90WdnAXcct/jvQgQeEkO9iP/eQ6ZdZ1dSDXqg4sNcEMTHrglDMNhRF8BcR06MKriKxOb1vfR3x2q5eJBefTWsNu1+r+tBTCP3MIXdceOF7Vh34fRy2MLleU7ehtP+/mmhs0TCs2zKRXbE0I2V/N9Gxwm8U8iPVgAt6YqziEP1pQIiE4NnxrpQEkmKFx/DGSLlG2TGYeq86Sz47Z3BoaaQLEb1NJBoHMTkHKUN0zpkM/ibba2mZtbwrRE24i2Wbpb7LS7p2SQHj8KzjeChkKOGkbU6XBlakLi3+PDlU26u3AOhACkwoB6f7QDbmc2y/U1CzqKKGRUhEKBYqQASfMyw2V/Lg1aDiH3FiQXGw6dYVEPKx67h7iUve9ykLp8YNEJEHDj3Tyw2tpQEZBJBkckzgoLC36ujNndRoipOM2YATTJ4igMphgrCX22MMMBTpBUs5108FS3FEQs8uiqYaXXDVecn9PhNs16Pt+2IWP3GG0ks1Icn7bBG+KrG2tB6fwbQPRrB7fBfPgcsHb3m6MWEzu0uWMwygd4LMDX9dAkfnbpFidB575kkwdF0628Ib1j8Zs2FoKaOSFu47ewiPXvosK1MKqfL7YqGVQulRCLOofw3wqEkbX1P8B/fo1ydbqDL5kuoyv+AXgTGYuH5G6TC7iXyL/gHOqxRmvtQ1yyfkyu+rILlZy126NcazARbm7IN//AaHlEIwYhzWKrcHxr0R9L3zuG9E0hJcyoNu90LnXlsivpvHyXfMRaM0tMoKFUsZJ1O1ZxS0z5wxcb7CbVWGrsp7nI0MnhiUkxpq1z/gLa6svSA/Uc8XPl+0bXsECEAzHIdHW8nE2dJHTPRhc6VIFEWOFIpg+WpqX5NPpt1x8+cLhinmpeNYvmnm72EuFHYh95O3KpXbWct6Fw6YlBF6ubDhafaNYx7CiDYueIIgk2tHEs/hfrF6unUtjU2vrNaxhwnmrZNFSor9Ce+CaQqj62gR3HsHl+y9pZFxZP2V0NBo2x2YLTzZta9J3tWVhV/RUGcCkn2Jjr1/Q59sJWsXzSyMst6+4bM/Wz80bc995hxGo8qDGDFVSksTeMG/vHoIolIvK+3VwjE4m8Lhd+8pxCT7cuCW48PpvWMFcgq5H9kKmWedPOMp9labVBcf4a7GYj56lQNwDPtltUGphxHfDXWbINUdjtkoxcXkNMiep/kZGOFrTUvY69d1yMzWurQrzpsb3E4yRPVNAQO+cLGlBTnEbuXqG5tk7HS83S81LE1IsroLpeUzTQ8S33Hj7kk+ys3CMvx0fDKkIbZCmJKovYWuVNeK7CdrercIbYBrtGEMGloPymAbGDRtyWcj9n+xA7DstdfQ6lUI5siTtTUPSKY3MSEk5+vl4GyQP2gZUnpkBpGAsRNlQ0qXOGgeJ8I2GympiDeNgWAhhyOXSHVxKrL36Vdpvd7NT3Dey6DtSzrS6RVW8SfErHbLVpet6j7jSbST0xYlw26ot0+ZsrrLVsppAPyuiqgpM8hMH/BU/m20htFUJp7eazBY/+Z0neRORFpW7UpDQ+NUFECnR/f6eckuwEOuAYqh2nHxDbWZFmKHaQwmJMRSt8XmIbgvDG8mkrTjW5wLx/by0Q9/jzKyG/W3MZ3PHHGPtPALs6QaKvQb3bu0G/HJEqFuvBYNS0WLQWzHpDhO6v4/R7Kk71UoPReorHXGHkYJ8dy0ju2vZQoX6OqVgyoqnBJ9ET22OSl58kXcxToH4dK5qVitIT1ocLRoYnOME72f+twBJu+VCxR5oTcYmpv0uFcrEnRrZaDJn/+5kLOw1lw9fQT8E/E0UmHCuPk2itDHteEMT04bU8QpSLIjkq5rX9cq0bi+xQgtLhfwQQY23umyMO191jPDUbjQHvRW4eVpismT0MjMKdmVXM91K2RMhm4SWRh328APZkztD58g4bmJ6tW2ht+oGnwHwtcQ3wRsPO5K9u5GHGXYaGIRuxDJY+dZZ3J4DfmxBmGADiN1/JYfV/y8mkyWpxska87bCK1u2IGj1yw3NP5nkAAKX/qdOv60LfOCfQZRRG0zgPZEpZ7MEpehXl2bV6X8LN+kw/MX5XEqIehC9xmrHl2Svg1z8/ekmGiUzQzAuAM/52b2ByvZyTeS+Q+H8Ie3bKf/xY3evkVUSc/1RCzkTZy+lK0TQxKLN/SaTDRkaMQKv7Ng3Tf/b8hMTPmFarmQAFxLaTmrPQDmgTnZ9W7Dm4d6TzFD+veMfe2aG7Zj9fHSMVO3dVUKRiEkYQGddRL9cj0p617erBJ6Lv4lfLf+4Nl0UxULihoDjn/k5tmemVnRjYVnq87CfvggAAAAA=';
