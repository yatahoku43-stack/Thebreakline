// ===== 空(接頭辞 sky*): 時刻で変わる空・太陽・月・星・立体の雲 =====
// 軽くする仕組み: 重い雲の計算は、裏の絵(空ぜんぶを1枚に広げた物)へ、1コマに数行ずつ描き足す。1枚できたら、前の1枚からなめらかに移る。
// 画面に描く空は、その絵を風の分だけずらして貼り、色・太陽・星を足すだけ。どの端末でも、同じ時刻なら同じ空になる(サーバーの時刻から決める)
const SKY = {
    day: 1440,
    wind: [0.0105, 0.0045],
    H: 2.0,
    col: null,
    rt: [],
    tm: [0, 0, 0],
    row: 0,
    fill: true,
    have: 0,
    key: null,
    cov: 0.5,
    seen: 0,
    noise: null,
    mats: {},
    u: null,
    at: 0,
    off: 0,
    sea: [],
};
// 太陽の高さ(度) → 上・中ほど・地平線・太陽の側の地平線・雲の日なた・雲の影・太陽の光
const SKY_PAL = [
    [-18, 0x040a1e, 0x0b1738, 0x1b2c56, 0x20325e, 0x7f93c4, 0x111a36, 0x000000],
    [-10, 0x0a1740, 0x1c3070, 0x4a4f8c, 0x9a5668, 0x7a80b4, 0x1b2450, 0x100400],
    [-4, 0x1b3a80, 0x4c64aa, 0xb48cae, 0xff8a52, 0xff9c8c, 0x50528a, 0x602008],
    [1, 0x2a5cae, 0x7996cc, 0xecb8a4, 0xffa552, 0xffbe8c, 0x857ca8, 0xc06020],
    [8, 0x2672cc, 0x74b0e6, 0xf4dcbc, 0xffdc9c, 0xfff0d6, 0xa2a8ca, 0xffc070],
    [24, 0x1766cc, 0x559fe8, 0xcce5f7, 0xe9f3f8, 0xffffff, 0xaac0de, 0xfff0d0],
    [60, 0x0f55bc, 0x3f92e6, 0xbfdff8, 0xd4eaf9, 0xffffff, 0xb4c8e4, 0xfff8ea],
];
// マップごとの時刻と天気。cyc=東京の今の空(ロビーと射撃場だけ) / alt=太陽の高さ(試合のマップは時刻を止める。動くのは雲だけ) / az=太陽の向き(影と同じ側) / cov=雲の量 / haze=もや
const SKY_AZ = Math.atan2(12, 20),
    SKY_MAP = {
        day: { cyc: 1, cov: 0.5, haze: 0 },
        classic: { alt: 50, cov: 0.5, haze: 0 },
        range: { cyc: 1, cov: 0.5, haze: 0 },
        forest: { alt: 17, cov: 0.42, haze: 0.12 },
        construction: { alt: 50, cov: 0.34, haze: 0 },
        dock: { alt: 21, cov: 0.74, haze: 0.5 },
        station: { alt: 6, az: Math.atan2(27, -40), cov: 0.5, haze: 0.05 },
        ground: { alt: -3, cov: 0.52, haze: 0 },
        bridge: { alt: 6, cov: 0.46, haze: 0.05 },
        splash: { alt: 48, cov: 0.55, haze: 0.18 },
    };
function skyClock() {
    const o = window.__skyT;
    return o !== undefined ? o : (Date.now() + SKY.off) / 1000;
}
// 本当の空: 東京の今の太陽と月の位置(t は1970年からの秒)。東は(-0.6, -0.8)、南は(0.8, -0.6)。南を向くと左から右へ動く
const SKY_LAT = (35.68 * Math.PI) / 180,
    SKY_LON = 139.77;
function skyReal(t, sunOut, moonOut) {
    const R = Math.PI / 180,
        d = t / 86400 - 10957.5,
        si = (a) => Math.sin(a * R),
        eq = 23.439 * R;
    const put = (lon, lat, out) => {
        // 黄道の向き → 東京から見た向き
        const l = lon * R,
            b = lat * R,
            ra = Math.atan2(Math.sin(l) * Math.cos(eq) - Math.tan(b) * Math.sin(eq), Math.cos(l)),
            de = Math.asin(Math.sin(b) * Math.cos(eq) + Math.cos(b) * Math.sin(eq) * Math.sin(l));
        const H = ((280.46062 + 360.98564737 * d + SKY_LON) % 360) * R - ra,
            E = -Math.cos(de) * Math.sin(H),
            S = Math.cos(de) * Math.cos(H) * Math.sin(SKY_LAT) - Math.sin(de) * Math.cos(SKY_LAT),
            U = Math.sin(de) * Math.sin(SKY_LAT) + Math.cos(de) * Math.cos(SKY_LAT) * Math.cos(H);
        out.set(S * 0.8 - E * 0.6, U, -S * 0.6 - E * 0.8).normalize();
    };
    const g = 357.529 + 0.98560028 * d;
    put(280.459 + 0.98564736 * d + 1.915 * si(g) + 0.02 * si(2 * g), 0, sunOut);
    put(218.316 + 13.176396 * d + 6.289 * si(134.963 + 13.064993 * d), 5.128 * si(93.272 + 13.22935 * d), moonOut);
}
const _skC = [new THREE.Color(), new THREE.Color()];
function skyState(key) {
    // その空の、今の太陽・月・色
    const q = SKY_MAP[key] || SKY_MAP.classic,
        t = skyClock(),
        S =
            q.st ||
            (q.st = {
                sun: new THREE.Vector3(),
                moon: new THREE.Vector3(),
                c: SKY_PAL[0].slice(1).map(() => new THREE.Color()),
                at: -1,
            });
    if (Math.abs(t - S.at) < 0.2) return S;
    S.at = t;
    if (q.cyc) skyReal(t, S.sun, S.moon);
    else {
        const a = (q.alt * Math.PI) / 180,
            z = q.az === undefined ? SKY_AZ : q.az;
        S.sun.set(Math.cos(z) * Math.cos(a), Math.sin(a), Math.sin(z) * Math.cos(a));
        S.moon.set(-Math.cos(z) * 0.8, 0.6, -Math.sin(z) * 0.8);
    }
    const alt = Math.asin(S.sun.y) * 57.2958;
    let i = 0;
    while (i < SKY_PAL.length - 2 && alt > SKY_PAL[i + 1][0]) i++;
    const a = SKY_PAL[i],
        b = SKY_PAL[i + 1],
        f = Math.min(1, Math.max(0, (alt - a[0]) / (b[0] - a[0])));
    S.c.forEach((c, k) => {
        c.setHex(a[k + 1]).lerp(_skC[0].setHex(b[k + 1]), f);
        if (q.haze && k < 4) {
            const g = ((c.r + c.g + c.b) / 3) * 0.55 + ((S.c[2].r + S.c[2].g + S.c[2].b) / 3) * 0.45;
            c.lerp(_skC[1].setRGB(g * 0.97, g * 1.0, g * 1.03), q.haze);
        }
    });
    S.alt = alt;
    S.night = Math.min(1, Math.max(0, (-3 - alt) / 9));
    S.day = Math.min(1, Math.max(0, (alt + 7) / 14));
    return S;
}
const SKY_VS =
    'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p; gl_Position.z = p.w * 0.999999; }';
const SKY_CLOUD_FS = `precision highp float;
uniform sampler2D nz; uniform vec3 L; uniform vec2 wind, size; uniform float cov; varying vec2 vUv;
const float B = 1.5, T = 4.3, R = 420.0;
float n3(vec3 p) { vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); vec2 q = texture2D(nz, (i.xy + vec2(37.0, 239.0) * i.z + f.xy + 0.5) / 256.0).yx; return mix(q.x, q.y, f.z); }
float fb(vec3 p, int o) { float a = 0.5, s = 0.0; for (int k = 0; k < 6; k++) { if (k >= o) break; s += a * n3(p); p = p.yzx * 2.03 + vec3(3.1, 1.7, 5.3); a *= 0.5; } return s; }
float shape(vec3 p, int o) {
    float h = (length(p + vec3(0.0, R, 0.0)) - R - B) / (T - B); if (h < 0.0 || h > 1.0) return 0.0;
    vec3 q = vec3(p.x - wind.x, p.y, p.z - wind.y);
    float w = n3(vec3(q.xz * 0.16, 1.5)) * 0.62 + n3(vec3(q.xz * 0.41 + 9.0, 7.5)) * 0.38;
    float top = 0.22 + 0.78 * smoothstep(0.44, 0.74, w);
    float pr = smoothstep(0.0, 0.10, h) * (1.0 - smoothstep(top * 0.45, top, h));
    float d = (w - (0.98 - cov)) * 2.6 + 0.12; d = clamp(d, 0.0, 1.0) * pr; if (d <= 0.0) return 0.0;
    float n = fb(q * vec3(2.1, 2.3, 2.1), o);
    return clamp((d - n * mix(0.66, 0.60, h) * 1.08) * 4.6, 0.0, 1.0);
}
void main() {
    float az = (gl_FragCoord.x - 0.5) / (size.x - 1.0) * 6.2831853, el = pow((gl_FragCoord.y - 0.5) / (size.y - 1.0), 1.5385) * 1.5707963;
    vec3 d = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el));
    float b = R * d.y, t0 = -b + sqrt(b * b + 2.0 * R * B + B * B), t1 = -b + sqrt(b * b + 2.0 * R * T + T * T);
    t1 = min(t1, t0 + 9.0); float dt = (t1 - t0) / 52.0, t = t0 + dt * 0.4 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))));
    float tr = 1.0, sun = 0.0, amb = 0.0, c = dot(d, L), ph = 0.72 + 0.55 * pow(max(c, 0.0), 6.0) + 0.10 * c;
    if (t0 < 46.0) for (int i = 0; i < 52; i++) {
        vec3 p = d * t; float s = shape(p, 5);
        if (s > 0.003) {
            float o = 0.0, q = 0.10; for (int j = 0; j < 5; j++) { o += shape(p + L * q, 3) * q; q *= 1.75; }
            float e = max(exp(-o * 4.2), 0.32 * exp(-o * 1.1)), a = 1.0 - exp(-s * dt * 9.0), h = clamp((length(p + vec3(0.0, R, 0.0)) - R - B) / (T - B), 0.0, 1.0);
            sun += tr * a * e * ph * (0.55 + 0.45 * (1.0 - exp(-s * 5.0))); amb += tr * a * (0.35 + 0.65 * h); tr *= 1.0 - a; if (tr < 0.02) break;
        }
        t += dt;
    }
    // 高い所のうすい筋雲
    vec2 ci = d.xz / (d.y + 0.12) * 1.1 - wind * 0.35; float wa = n3(vec3(ci * 0.7, 3.0)); vec3 cp = vec3(ci.x * 0.55 + ci.y * 0.5 + wa * 1.3, (ci.y - ci.x * 0.6) * 3.4 + wa * 1.5, 11.0);
    float cr = smoothstep(0.66, 1.10, fb(cp, 6) * 0.72 + fb(vec3(ci * 0.33, 21.0), 3) * 0.80);
    float al = 1.0 - tr; al = smoothstep(0.02, 0.98, al); gl_FragColor = vec4(min(sun, 1.0), min(amb, 1.0), cr, al);
}`;
const SKY_FS = `precision highp float;
uniform sampler2D ta, tb, nz; uniform float mx, have, night, time, haze, sunUp; uniform vec2 oa, ob; uniform vec3 sun, moon, cT, cM, cH, cG, cL, cS, cR; varying vec3 vD;
vec4 cl(sampler2D t, vec3 d, vec2 o) {   // 風の分だけずらして引く(ずれ0なら元の向きのまま)
    vec2 r = d.xz / (d.y + 0.04), q = r - o * 0.5; float e = asin(clamp(d.y, 0.0, 1.0)) + atan(1.0 / max(length(q), 1e-4)) - atan(1.0 / max(length(r), 1e-4)), a = atan(q.y, q.x) / 6.2831853; a = a < 0.0 ? a + 1.0 : a;
    return texture2D(t, vec2(a, pow(clamp(e / 1.5707963, 0.0, 1.0), 0.65)));
}
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float star(vec3 d, float n, float th) {
    vec3 a = abs(d); vec2 u = a.y >= a.x && a.y >= a.z ? d.xz / a.y + 7.0 : a.x >= a.z ? d.yz / a.x + vec2(3.0, 11.0) : d.xy / a.z + vec2(15.0, 3.0);
    u *= n; vec2 i = floor(u), f = u - i - 0.5; float r = h2(i); if (r < th) return 0.0;
    vec2 o = vec2(h2(i + 5.1), h2(i + 9.7)) * 0.6 - 0.3; float m = (r - th) / (1.0 - th); return smoothstep(0.17, 0.0, length(f - o)) * (0.25 + 0.75 * m * m) * (0.75 + 0.25 * sin(time * (1.5 + 3.0 * m) + r * 900.0));
}
void main() {
    vec3 d = normalize(vD); float h = max(d.y, 0.0), s = dot(d, sun);
    vec3 col = mix(cH, cM, 1.0 - exp(-h * 6.0)); col = mix(col, cT, 1.0 - exp(-h * h * 3.2 - h * 0.35));
    vec2 az = normalize(d.xz + 1e-5), sz = normalize(sun.xz + 1e-5); float k = dot(az, sz) * 0.5 + 0.5, low = 1.0 - smoothstep(0.10, 0.55, sun.y);
    col = mix(col, cG, k * k * k * exp(-h * 4.6) * low * (1.0 - 0.75 * night) * 0.92);
    float sp = max(s, 0.0); col += cR * (pow(sp, 6.0) * 0.10 + pow(sp, 40.0) * 0.16 + pow(sp, 420.0) * 0.32) * (1.0 - haze * 0.6);
    vec4 c = vec4(0.0); float up = smoothstep(-0.004, 0.03, d.y);
    if (d.y > -0.004) { vec3 e = vec3(d.x, h, d.z); c = mix(cl(ta, e, oa), cl(tb, e, ob), mx) * have; }
    float cov = c.a, thin = 1.0 - cov;
    if (night > 0.01 && d.y > 0.0) {
        float g = dot(d, normalize(vec3(0.55, 0.45, 0.70))), band = exp(-g * g * 9.0), dust = texture2D(nz, d.xz * 0.013 + d.y * 0.011).r * 0.6 + texture2D(nz, d.xz * 0.05 - d.y * 0.04).r * 0.4;
        vec3 st = vec3(0.90, 0.95, 1.0) * star(d, 46.0, 0.90) + vec3(1.0, 0.90, 0.78) * star(d.yzx, 34.0, 0.95) * 1.3 + vec3(0.8, 0.88, 1.0) * star(d.zxy, 110.0, 1.0 - 0.10 - 0.22 * band) * 0.5;
        st += vec3(0.30, 0.34, 0.52) * band * smoothstep(0.30, 0.78, dust) * 0.55;
        float sh = floor(time / 7.0), sr = h2(vec2(sh, 3.0)), sf = fract(time / 7.0) * 7.0 / 0.7;   // ときどき流れ星
        if (sr > 0.35 && sf < 1.0) { float an = h2(vec2(sh, 8.0)) * 6.283; vec3 a0 = normalize(vec3(cos(an), 0.55 + 0.5 * h2(vec2(sh, 5.0)), sin(an))), v = normalize(cross(a0, vec3(0.3, 1.0, 0.2))); vec3 b0 = normalize(a0 + v * sf * 0.5 - vec3(0.0, sf * 0.16, 0.0)); vec3 r = d - b0; float al = clamp(-dot(r, v), 0.0, 0.16); st += vec3(1.0) * smoothstep(0.0035, 0.0, length(r + v * al)) * (1.0 - al / 0.16) * sin(sf * 3.1416); }
        col += st * night * thin * smoothstep(0.0, 0.22, d.y);
        float m = dot(d, moon); if (m > 0.9) {   // 月: 丸みと海のもよう
            vec3 mx3 = normalize(cross(vec3(0.0, 1.0, 0.0), moon)), my = cross(moon, mx3); vec2 mp = vec2(dot(d, mx3), dot(d, my)) / 0.034; float r = length(mp);
            col += vec3(0.45, 0.55, 0.85) * (pow(m, 60.0) * 0.10 + pow(m, 700.0) * 0.22) * (0.5 - 0.5 * dot(sun, moon)) * night * (1.0 - cov * 0.5);
            if (r < 1.0) { float z = sqrt(1.0 - r * r), ph = smoothstep(-0.12, 0.35, dot(vec3(mp, z), vec3(dot(sun, mx3), dot(sun, my), -dot(sun, moon)))); float sea = texture2D(nz, mp * 0.006 + 0.31).r * 0.6 + texture2D(nz, mp * 0.017 + 0.7).r * 0.4; vec3 mc = mix(vec3(0.62, 0.65, 0.72), vec3(1.0, 0.98, 0.93), smoothstep(0.32, 0.62, sea)) * (0.05 + ph); col = mix(col, mc, smoothstep(1.0, 0.93, r) * night * thin); }
        }
    }
    float disc = smoothstep(0.99972, 0.99988, s) * sunUp; col = mix(col, vec3(1.0, 0.985, 0.94) * mix(vec3(1.0), vec3(1.0, 0.82, 0.55), low * low), disc * thin);
    col = mix(col, mix(cL, cH, 0.25), c.b * 0.62 * up * (1.0 - 0.6 * night) * (0.4 + 0.6 * smoothstep(0.02, 0.3, h)));
    // 雲: 縁に細かいもようを足す(絵を大きく伸ばしても、ぼけて見えない)
    if (cov > 0.004) {
        vec2 p = d.xz / (h + 0.06); float dn = texture2D(nz, (p - ob * 0.5) * 0.11).r * 0.6 + texture2D(nz, (p - ob * 0.5) * 0.27).g * 0.4;
        float a = clamp(cov + (dn - 0.5) * 1.5 * cov * (1.0 - cov), 0.0, 1.0), li = clamp(c.r / max(cov, 0.02), 0.0, 1.0), am = clamp(c.g / max(cov, 0.02), 0.0, 1.0);
        vec3 cc = mix(cS * (0.80 + 0.34 * am), cL, clamp(li * 1.12, 0.0, 1.0)); cc += cR * pow(sp, 14.0) * (1.0 - cov * 0.8) * 0.45;
        float far = exp(-h * 7.0); cc = mix(cc, mix(cH, col, 0.5), far * 0.72 + haze * 0.25); col = mix(col, cc, a * smoothstep(0.0, 0.05, h));
    }
    col = mix(cH, col, smoothstep(-0.005, 0.045, d.y + 0.01)); col += (h2(gl_FragCoord.xy) - 0.5) / 170.0;
    gl_FragColor = vec4(min(col, 1.0), 1.0);
}`;
function skyInit() {
    if (SKY.u) return;
    const N = 256,
        D = new Uint8Array(N * N * 4),
        v = new Uint8Array(N * N);
    let sd = 4711;
    for (let i = 0; i < v.length; i++) {
        sd = (sd * 16807) % 2147483647;
        v[i] = (sd / 2147483647) * 255.99;
    }
    for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
            const i = y * N + x;
            D[i * 4] = v[i];
            D[i * 4 + 1] = v[((y - 239) & 255) * N + ((x - 37) & 255)];
            D[i * 4 + 2] = v[(i * 7) & 65535];
            D[i * 4 + 3] = 255;
        }
    const nz = (SKY.noise = new THREE.DataTexture(D, N, N, THREE.RGBAFormat));
    nz.wrapS = nz.wrapT = THREE.RepeatWrapping;
    nz.magFilter = nz.minFilter = THREE.LinearFilter;
    nz.needsUpdate = true;
    const low = renderQuality === 'low',
        mob = isMobileDevice();
    SKY.W = low ? 1024 : mob ? 1536 : 2048;
    SKY.HH = low ? 384 : mob ? 576 : 768;
    SKY.step = low ? 1 : 2;
    for (let i = 0; i < 3; i++)
        SKY.rt.push(
            new THREE.WebGLRenderTarget(SKY.W, SKY.HH, {
                depthBuffer: false,
                stencilBuffer: false,
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter,
                generateMipmaps: false,
            })
        );
    SKY.u = {
        ta: { value: null },
        tb: { value: null },
        nz: { value: nz },
        mx: { value: 0 },
        have: { value: 0 },
        time: { value: 0 },
        oa: { value: new THREE.Vector2() },
        ob: { value: new THREE.Vector2() },
    };
    const m = new THREE.ShaderMaterial({
        uniforms: {
            nz: { value: nz },
            L: { value: new THREE.Vector3(0, 1, 0) },
            wind: { value: new THREE.Vector2() },
            size: { value: new THREE.Vector2(SKY.W, SKY.HH) },
            cov: { value: 0.5 },
        },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: SKY_CLOUD_FS,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    q.frustumCulled = false;
    SKY.sc = new THREE.Scene();
    SKY.sc.add(q);
    SKY.cam = new THREE.Camera();
    SKY.cm = m;
}
// 空の玉。どのマップの空かは key で決まる
function skyDome(key) {
    skyInit();
    const U = SKY.u,
        S = skyState(key),
        q = SKY_MAP[key] || SKY_MAP.classic,
        C = S.c;
    const u = {
        ta: U.ta,
        tb: U.tb,
        nz: U.nz,
        mx: U.mx,
        have: U.have,
        time: U.time,
        oa: U.oa,
        ob: U.ob,
        night: { value: 0 },
        haze: { value: q.haze },
        sunUp: { value: 1 },
        sun: { value: S.sun },
        moon: { value: S.moon },
        cT: { value: C[0] },
        cM: { value: C[1] },
        cH: { value: C[2] },
        cG: { value: C[3] },
        cL: { value: C[4] },
        cS: { value: C[5] },
        cR: { value: C[6] },
    };
    const m = new THREE.Mesh(
        new THREE.SphereGeometry(300, 24, 16),
        new THREE.ShaderMaterial({
            uniforms: u,
            vertexShader: SKY_VS,
            fragmentShader: SKY_FS,
            side: THREE.BackSide,
            depthWrite: false,
            toneMapped: false,
        })
    );
    m.renderOrder = 2;
    m.frustumCulled = false;
    m.raycast = () => {};
    m.userData.noMerge = true;
    m.userData.mapSky = true;
    m.userData.hqKeep = false;
    m.matrixAutoUpdate = false;
    m.onBeforeRender = (rd, sc, cam) => {
        const st = skyState(key),
            e = cam.matrixWorld.elements;
        u.night.value = st.night;
        u.sunUp.value = st.sun.y > -0.03 ? 1 : 0;
        m.matrixWorld.makeTranslation(e[12], e[13], e[14]);
        m.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, m.matrixWorld);
        m.material.uniformsNeedUpdate = true;
        SKY.seen = 3;
    };
    return m;
}
function skyWind(t) {
    t %= 86400;
    return [t * SKY.wind[0], t * SKY.wind[1]];
}
// 毎フレーム: 空が見えている間だけ、雲の絵を数行描き足す
function skyTick() {
    if (!SKY.u || (SKY.seen <= 0 && SKY.have >= 1)) return;
    SKY.seen--;
    const key = mapSkyKey();
    if (key === 'rooms') return;
    const q = SKY_MAP[key] || SKY_MAP.classic,
        t = skyClock(),
        U = SKY.u,
        rt = SKY.rt,
        cu = SKY.cm.uniforms;
    if (SKY.key !== key) {
        if (!SKY.key || SKY.cov !== q.cov || !q.cyc) SKY.fill = true;
        SKY.key = key;
        SKY.cov = q.cov;
        if (SKY.fill) SKY.row = 0;
    }
    if (SKY.row === 0) {
        const st = skyState(key),
            w = skyWind(t),
            L = cu.L.value.copy(st.sun.y > -0.1 ? st.sun : st.moon);
        L.y = Math.max(L.y, 0.1);
        L.normalize();
        cu.wind.value.set(w[0], w[1]);
        cu.cov.value = q.cov;
        SKY.tm[2] = t;
    }
    const n = Math.min(SKY.HH - SKY.row, SKY.fill ? Math.ceil(SKY.HH / 16) : SKY.step),
        T = rt[2],
        old = renderer.getRenderTarget(),
        ac = renderer.autoClear;
    T.scissor.set(0, SKY.row, SKY.W, n);
    T.scissorTest = true;
    renderer.autoClear = false;
    renderer.setRenderTarget(T);
    renderer.render(SKY.sc, SKY.cam);
    renderer.setRenderTarget(old);
    renderer.autoClear = ac;
    SKY.row += n;
    if (SKY.row >= SKY.HH) {
        SKY.row = 0;
        const a = rt.shift();
        rt.push(a);
        const x = SKY.tm.shift();
        SKY.tm.push(x);
        if (SKY.fill) {
            SKY.fill = false;
            SKY.tm[0] = SKY.tm[1];
            SKY.solo = true;
        } else SKY.solo = false;
        SKY.ready = true;
    }
    // rt[0]=1つ前 rt[1]=今 rt[2]=描いている途中。入ったばかりの時は、今の1枚だけを見せる
    if (SKY.ready) {
        U.tb.value = rt[1].texture;
        U.ta.value = SKY.solo ? rt[1].texture : rt[0].texture;
        U.mx.value = SKY.solo ? 1 : SKY.row / SKY.HH;
        SKY.have = Math.min(1, SKY.have + 0.05);
        U.have.value = SKY.have;
    }
    const off = (o, tm) => o.value.set((t - tm) * SKY.wind[0], (t - tm) * SKY.wind[1]);
    off(U.ob, SKY.tm[1]);
    off(U.oa, SKY.solo ? SKY.tm[1] : SKY.tm[0]);
    U.time.value = t % 3600;
}

// ---- 空に合わせて変わる物: 霧・マップの光・影の向き・窓の外の街・屋上 ----
const SKY_TINT = [
        [-14, 0x35426c],
        [-5, 0x7d76a4],
        [1, 0xe0b0a0],
        [8, 0xffe8d2],
        [20, 0xffffff],
    ],
    skyOut = {
        tint: { value: new THREE.Color(1, 1, 1) },
        hor: { value: new THREE.Color(0xcdecff) },
        night: { value: 0 },
    };
function skyHor(key, base) {
    return SKY_MAP[key] ? skyState(key).c[2].getHex() : base;
}
// 1日を回るマップは、光の色も時刻で変える。夜も敵が見えるように、明るさはあまり下げない
function skyLight(key, L) {
    const q = SKY_MAP[key];
    if (!q || !q.cyc) return L;
    const S = skyState(key),
        n = S.night,
        d = Math.max(0, 1 - Math.abs(S.alt - 1) / 9) * (1 - n),
        mix = (a, b, f) => _skC[0].setHex(a).lerp(_skC[1].setHex(b), f).getHex();
    return [
        mix(mix(L[0], 0xffdcd0, d * 0.7), 0xa9bcf0, n),
        mix(mix(L[1], 0xa08aa8, d * 0.6), 0x6c78ac, n),
        L[2] + 0.02 * d - 0.04 * n,
        mix(mix(L[3], 0xffb27a, d), 0xb4c8ff, n),
        L[4] - 0.14 * n,
    ];
}
function skySunOff() {
    // 影の向き。低い太陽では影が伸びすぎるので、高さはそろえる
    const q = SKY_MAP[mapSkyKey()],
        o = SKY.sunOff || (SKY.sunOff = { x: 20, y: 30, z: 12, k: 0 });
    if (!q || !q.cyc || gameMode === 'lobby') {
        o.x = 20;
        o.z = 12;
        o.k = 0;
        return o;
    }
    const S = skyState(mapSkyKey()),
        v = S.sun.y > -0.05 ? S.sun : S.moon,
        a = Math.round((Math.atan2(v.z, v.x) * 57.2958) / 6) * 6;
    o.k = a;
    o.x = Math.cos(a / 57.2958) * 23;
    o.z = Math.sin(a / 57.2958) * 23;
    return o;
}
// 窓の外の街と屋上: 焼き込みの色に、空の明るさを掛ける。夜は窓に明かりがつき、屋上は焚き火で照らされる
function skyOutdoor(m, roof) {
    m.onBeforeCompile = (sh) => {
        sh.uniforms.skT = skyOut.tint;
        sh.uniforms.skH = skyOut.hor;
        sh.uniforms.skN = skyOut.night;
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vSk;')
            .replace(
                '#include <fog_vertex>',
                '#include <fog_vertex>\nvSk = (modelMatrix * vec4(transformed, 1.0)).xyz;'
            );
        sh.fragmentShader = sh.fragmentShader
            .replace(
                '#include <common>',
                '#include <common>\nvarying vec3 vSk; uniform vec3 skT, skH; uniform float skN;'
            )
            .replace(
                '#include <fog_fragment>',
                '{ vec3 b = gl_FragColor.rgb, c = b * skT;\n' +
                    (roof
                        ? 'vec3 q = vSk - vec3(23.9, 10.9, 3.1); c += b * (vec3(1.0, 0.56, 0.26) * 1.5 / (1.0 + dot(q, q) * 0.16) + vec3(0.10, 0.11, 0.14)) * skN;'
                        : 'float w = step(0.86, b.r) * step(0.82, b.g) * step(b.b + 0.07, b.r); vec3 g = floor(vSk / vec3(1.7, 3.3, 9.0)); float r = fract(sin(dot(g, vec3(12.9, 78.2, 37.7))) * 43758.5); c = mix(c, vec3(1.0, 0.84, 0.55) * (0.72 + 0.28 * fract(r * 7.0)), w * step(0.38, r) * smoothstep(0.15, 0.75, skN));') +
                    ' gl_FragColor.rgb = c; }\n' +
                    THREE.ShaderChunk.fog_fragment.replace(/fogColor/g, 'skH')
            );
    };
    m.customProgramCacheKey = () => (roof ? 'skyRoof' : 'skyCity');
    m.needsUpdate = true;
}
function skyFollow() {
    const t = skyClock();
    if (Math.abs(t - SKY.at) < 0.35) return;
    SKY.at = t;
    SKY.off = nameServerOffset || 0;
    const key = mapSkyKey();
    if (gameMode === 'lobby') {
        const S = skyState('day');
        let i = 0;
        while (i < SKY_TINT.length - 2 && S.alt > SKY_TINT[i + 1][0]) i++;
        const a = SKY_TINT[i],
            b = SKY_TINT[i + 1];
        skyOut.tint.value
            .setHex(a[1])
            .lerp(_skC[0].setHex(b[1]), Math.min(1, Math.max(0, (S.alt - a[0]) / (b[0] - a[0]))));
        skyOut.hor.value.copy(S.c[2]);
        skyOut.night.value = S.night;
        if (SKY.beam) for (const m of SKY.beam) m.opacity = m.userData.o0 * S.day;
    } else if (SKY_MAP[key]) {
        applyMapLighting(key);
        mapSkyFog(key);
        if (SKY_MAP[key].cyc || key === 'classic') {
            const c = skyState(key).c;
            for (const m of SKY.sea)
                m.color
                    .copy(c[4])
                    .lerp(c[2], 0.35)
                    .lerp(c[5], 0.45 * skyState(key).night);
        }
    }
}
function hgrBuildCity() {
    let sd = 11;
    const R = () => {
        sd = (sd * 16807) % 2147483647;
        return sd / 2147483647;
    };
    hgr.unlit = true;
    const G = -30;
    hgrQuad([-220, G, -25], [220, G, -25], [220, G, -300], [-220, G, -300], 0xa9c4ea, 60);
    // 1. コンクリの塔(六角。左の面は影、右の面は日なた)。枠の内側が一段くぼんだ面で、上に丸い穴
    {
        const cx = -19.6,
            cz = -37,
            r = 7.4,
            top = 21.5,
            V = [];
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + 0.62;
            V.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
        }
        for (let i = 0; i < 6; i++) {
            const a = V[(i + 1) % 6],
                b = V[i],
                nx = (a[0] + b[0]) / 2 - cx,
                nz = (a[1] + b[1]) / 2 - cz;
            if (nz < -1) continue;
            const L = Math.hypot(nx, nz),
                ux = nx / L,
                uz = nz / L,
                sun = ux > 0.6,
                frameC = sun ? 0xe4eefd : 0x93addf,
                inC = sun ? [0xc0d0ec, 0xc5d4ee, 0xbccdea] : [0x6b89c6, 0x708dc9, 0x6785c2];
            const at = (s, y, o) => [a[0] + (b[0] - a[0]) * s + ux * o, y, a[1] + (b[1] - a[1]) * s + uz * o];
            hgrQuad(at(0, G, 0), at(1, G, 0), at(1, top, 0), at(0, top, 0), frameC);
            for (let y = top - 0.7, k = 0; y > G; y -= 8.1, k++) {
                // 1段=高さ7.4。細かい升目に色むら
                const NU = 9,
                    NV = 10,
                    y0 = y - 7.4;
                for (let p = 0; p < NU; p++)
                    for (let q = 0; q < NV; q++) {
                        const s0 = 0.09 + (0.82 * p) / NU,
                            s1 = 0.09 + (0.82 * (p + 1)) / NU,
                            h0 = y0 + (7.4 * q) / NV,
                            h1 = y0 + (7.4 * (q + 1)) / NV;
                        if (y < -12) {
                            if (p || q) continue;
                            hgrQuad(
                                at(0.09, y0, 0.04),
                                at(0.91, y0, 0.04),
                                at(0.91, y, 0.04),
                                at(0.09, y, 0.04),
                                inC[0]
                            );
                            continue;
                        }
                        hgrQuad(
                            at(s0, h0, 0.04),
                            at(s1, h0, 0.04),
                            at(s1, h1, 0.04),
                            at(s0, h1, 0.04),
                            inC[(R() * R() * 3) | 0]
                        );
                    }
                if (k === 0)
                    for (let j = 0; j < 24; j++) {
                        const t0 = (j / 24) * 6.2832,
                            t1 = ((j + 1) / 24) * 6.2832,
                            W = Math.hypot(a[0] - b[0], a[1] - b[1]),
                            c = (t, q, o) => at(0.5 + (Math.cos(t) * q) / W, y - 3.0 + Math.sin(t) * q, o);
                        hgrQuad(
                            c(0, 0, 0.08),
                            c(0, 0, 0.08),
                            c(t0, 1.45, 0.08),
                            c(t1, 1.45, 0.08),
                            sun ? 0x6f8ac2 : Math.sin((t0 + t1) / 2) < -0.2 ? 0xd8f4ff : 0x35dcff,
                            0,
                            true
                        );
                        hgrQuad(c(t0, 1.45, 0.09), c(t0, 1.65, 0.09), c(t1, 1.65, 0.09), c(t1, 1.45, 0.09), frameC);
                    }
            }
        }
        hgrRound(cx, cz, r * 1.7, r * 1.5, 3, top - 0.05, top + 0.0, 0xdbe7fb, 0xe8f0fd);
    }
    // 2. 白い壁+オレンジの木の格子のビル
    const lattice = (x0, x1, z, top, w2) => {
        hgrBox(x0 - 1.1, G, z - 7, x1 + w2, top + 0.7, z, 0xe0eafb, { skip: 'y-z-' });
        hgrBox(x0 - 0.2, G, z, x1 + 0.1, top, z + 0.05, 0x6f7f9e, { skip: 'z-' });
        const cols = 3,
            s = (x1 - x0) / cols;
        for (let i = 0; i < cols; i++)
            for (let y = top - 1.9; y > -14; y -= 2.3)
                hgrBox(x0 + s * i + 0.12, y, z + 0.05, x0 + s * (i + 1) - 0.12, y + 1.6, z + 0.1, 0xf6e7bd, {
                    skip: 'z-x-x+y-y+',
                });
        for (let y = top - 0.35; y > -14; y -= 0.62)
            hgrBox(x0 - 0.35, y, z + 0.45, x1 + 0.3, y + 0.26, z + 0.62, 0xc95f2b, { skip: 'z-' });
        for (let i = 0; i <= cols * 2; i++)
            hgrBox(x0 + (s * i) / 2 - 0.07, -14, z + 0.28, x0 + (s * i) / 2 + 0.07, top, z + 0.45, 0x8f3f1c, {
                skip: 'z-',
            });
    };
    lattice(-13.6, -9.9, -42, 10.2, 1.7);
    lattice(-9.2, -5.2, -72, 9.5, 0.6);
    // 3. 真ん中の段々のビル
    hgrTerrace(-7.5, -63, 9, 8, -2, 4, R, { k: 0, dir: -1 });
    const mid = hgrTerrace(4.5, -70, 19, 10, -8, 7, R, { k: 1, dir: -1 });
    hgrTerrace(-1.5, -50, 11, 7, -12, 3, R, { k: 1, dir: -1, roof: false });
    hgrRound(-1.5, -50, 11.6, 7.6, 2.4, -2.1, 0.6, 0xcfdffa, 0xe4edfc);
    hgrTerrace(9.5, -52, 13, 8, -14, 4, R, { k: 2, dir: 1, roof: false });
    // 4. 右の高いビル(看板つき)
    const rt = hgrTerrace(24.5, -62, 15, 10, -6, 6, R, { k: 0, dir: 1, fh: 3.6 });
    hgrTerrace(33, -54, 12, 9, -8, 6, R, { k: 1, dir: 1, fh: 3.4 });
    hgrTerrace(16.8, -58, 5.5, 6, -6, 5, R, { k: 1, dir: 1, fh: 3 });
    // 5. 奥と両脇のビル(武器庫の格子窓や端からも見える)
    for (let i = -6; i <= 6; i++) {
        const x = i * 21 + (R() - 0.5) * 8,
            z = -104 - R() * 22;
        hgrTerrace(x, z, 15 + R() * 6, 9, -6 + R() * 6, 4 + ((R() * 3) | 0), R, {
            k: i + 6,
            dir: R() > 0.5 ? 1 : -1,
            body: 0xcfe0fa,
        });
    }
    for (const [x, z, f] of [
        [-34, -58, 6],
        [-48, -66, 7],
        [-62, -56, 5],
        [48, -60, 6],
        [62, -68, 7],
        [78, -58, 5],
        [-78, -70, 6],
    ])
        hgrTerrace(x, z, 13, 9, -9, f, R, { k: (x + 80) & 3, dir: x > 0 ? 1 : -1 });
    // 6. 茂み・電柱と電線・鳥
    for (const [x, y, z, r] of [
        [1.2, 1.6, -52, 2.6],
        [3.0, 0.8, -53, 1.9],
        [14.4, 1.4, -51, 2.4],
        [16.2, 0.4, -51.5, 1.9],
        [18.5, 5.0, -58, 1.5],
        [-6.3, -0.8, -47, 1.6],
        [27, 3.5, -52, 2.1],
        [40, 2, -50, 2.4],
        [-30, 1, -50, 2.6],
    ])
        hgrBush(x, y, z, r, R);
    hgrBeam([-7.7, -20, -36], [-7.9, 9.2, -36], 0.16, 0.16, 0x23314f);
    hgrBeam([-7.9, 9.2, -36], [-7.2, -3, -36], 0.05, 0.05, 0x23314f);
    hgrBeam([-6.6, -20, -37], [-6.6, 1.7, -37], 0.22, 0.22, 0x3a4d78);
    hgrBeam([-7.6, 0.9, -37], [-1.6, 1.4, -37], 0.12, 0.12, 0x3a4d78);
    hgrBeam([-7.2, 0.4, -37], [-2.2, 0.8, -37], 0.09, 0.09, 0x3a4d78);
    for (const x of [-5, -3.6, -2.2]) {
        hgrBox(x - 0.3, 1.0, -37.3, x + 0.3, 1.5, -36.7, 0x4b5f8c);
        hgrBeam([x, 1.4, -37], [x + 6, 1.0, -52], 0.04, 0.04, 0x3a4d78);
    }
    for (const [x, y, z, s] of [
        [8.5, 8.6, -44, 0.5],
        [9.8, 9.2, -45, 0.42],
        [13, 5.9, -42, 0.5],
        [-3, 12.5, -48, 0.4],
    ])
        for (const k of [-1, 1])
            hgrQuad(
                [x, y, z],
                [x + k * s, y + s * 0.45, z],
                [x + k * s * 2, y + s * 0.2, z],
                [x + k * s, y + s * 0.2, z],
                0xffffff,
                0,
                true
            );
    hgrBox(5.86, -2, -18.4, 5.98, 4.6, -12.5, 0xc3d6f6);
    hgrBox(5.7, 4.4, -18.8, 6.4, 4.75, -12.45, 0x9db6e4);
    hgrBox(5.8, 1.2, -17.4, 5.88, 3.2, -13.6, 0x8ea6d2); // 射撃場の部屋の外壁
    hgr.unlit = false;
    // 7. 看板: 1枚の画像に4種類(紫・赤・シアンは羽の絵、もう1つは紅白の放射)
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 512;
    const c = cv.getContext('2d');
    const wing = (x, y, s, rot, col) => {
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        c.scale(s, s);
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(-46, 22);
        c.quadraticCurveTo(-30, -8, 6, -22);
        c.quadraticCurveTo(36, -36, 44, -26);
        c.quadraticCurveTo(50, -12, 34, -4);
        c.quadraticCurveTo(46, 0, 34, 10);
        c.quadraticCurveTo(38, 18, 20, 20);
        c.quadraticCurveTo(-12, 34, -46, 22);
        c.fill();
        c.restore();
    };
    const board = (ox, oy, bg0, bg1, col, fn) => {
        c.save();
        c.beginPath();
        c.rect(ox, oy, 512, 256);
        c.clip();
        const g = c.createLinearGradient(ox, oy, ox + 512, oy + 256);
        g.addColorStop(0, bg0);
        g.addColorStop(1, bg1);
        c.fillStyle = g;
        c.fillRect(ox, oy, 512, 256);
        fn(ox, oy, col);
        c.strokeStyle = 'rgba(30,20,70,0.55)';
        c.lineWidth = 10;
        c.strokeRect(ox + 4, oy + 4, 504, 248);
        c.restore();
    };
    const wings3 = (ox, oy, col) => {
        for (let i = 0; i < 3; i++) {
            wing(ox + 92 + i * 164, oy + 132, 1.35, i === 1 ? -0.55 : -0.12, col);
            if (i) {
                c.strokeStyle = 'rgba(255,255,255,0.35)';
                c.lineWidth = 3;
                c.beginPath();
                c.moveTo(ox + 10 + i * 164, oy + 14);
                c.lineTo(ox + 10 + i * 164, oy + 242);
                c.stroke();
            }
        }
    };
    board(0, 0, '#c317e6', '#a512cf', '#f58bea', wings3);
    board(512, 0, '#ff2118', '#ec1030', '#ff93a8', (x, y, col) => {
        wing(x + 92, y + 120, 1.6, 0.5, col);
        c.strokeStyle = 'rgba(255,255,255,0.35)';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x + 190, y + 10);
        c.lineTo(x + 190, y + 246);
        c.stroke();
        c.fillStyle = col;
        for (let i = 0; i < 9; i++) {
            const a = (i / 9) * 6.283;
            c.beginPath();
            c.ellipse(x + 350 + Math.cos(a) * 42, y + 128 + Math.sin(a) * 42, 34, 22, a, 0, 7);
            c.fill();
        }
        c.fillStyle = '#ffd0d8';
        c.beginPath();
        c.arc(x + 350, y + 128, 26, 0, 7);
        c.fill();
    });
    board(0, 256, '#12b9f2', '#0aa0e6', '#ffb3c4', wings3);
    if (NL_XMAS)
        board(512, 256, '#c9202f', '#8f1220', '#ffffff', (x, y) => {
            // クリスマスの間は紅白の看板をツリーの絵に差し替える
            c.fillStyle = '#1f8a48';
            for (const [a, b, w] of [
                [60, 110, 52],
                [100, 160, 74],
                [145, 212, 96],
            ]) {
                c.beginPath();
                c.moveTo(x + 130, y + a - 34);
                c.lineTo(x + 130 - w, y + b);
                c.lineTo(x + 130 + w, y + b);
                c.fill();
            }
            c.fillStyle = '#6a4326';
            c.fillRect(x + 118, y + 212, 24, 24);
            c.fillStyle = '#ffd84a';
            c.beginPath();
            c.arc(x + 130, y + 28, 13, 0, 7);
            c.fill();
            ['#ff5a66', '#ffd84a', '#ffffff', '#6fd0ff'].forEach((k, i) => {
                for (let n = 0; n < 4; n++) {
                    c.fillStyle = k;
                    c.beginPath();
                    c.arc(x + 82 + ((i * 41 + n * 29) % 100), y + 100 + ((i * 23 + n * 31) % 100), 7, 0, 7);
                    c.fill();
                }
            });
            c.fillStyle = '#ffffff';
            c.textAlign = 'center';
            c.font = 'bold 66px sans-serif';
            c.fillText('MERRY', x + 370, y + 112);
            c.fillText('XMAS', x + 370, y + 186);
        });
    else
        board(512, 256, '#ffffff', '#eef3ff', '#e8203a', (x, y, col) => {
            c.fillStyle = col;
            for (let i = 0; i < 12; i++) {
                const a = (i / 12) * 6.283;
                c.beginPath();
                c.moveTo(x + 200, y + 150);
                c.lineTo(x + 200 + Math.cos(a) * 600, y + 150 + Math.sin(a) * 600);
                c.lineTo(x + 200 + Math.cos(a + 0.26) * 600, y + 150 + Math.sin(a + 0.26) * 600);
                c.fill();
            }
            c.fillStyle = '#2d5bd0';
            for (let i = 0; i < 26; i++)
                c.fillRect(
                    x + 330 + (i % 5) * 34,
                    y + 18 + Math.floor(i / 5) * 40,
                    8 + ((i * 7) % 18),
                    12 + ((i * 5) % 20)
                );
        });
    const pos = [],
        uv = [],
        idx = [];
    const put = (x, y, z, w, h, b, yaw) => {
        const k = pos.length / 3,
            u0 = (b % 2) * 0.5,
            v1 = b < 2 ? 1 : 0.5,
            co = (Math.cos(yaw || 0) * w) / 2,
            si = (Math.sin(yaw || 0) * w) / 2;
        pos.push(
            x - co,
            y - h / 2,
            z + si,
            x + co,
            y - h / 2,
            z - si,
            x + co,
            y + h / 2,
            z - si,
            x - co,
            y + h / 2,
            z + si
        );
        uv.push(u0 + 0.002, v1 - 0.498, u0 + 0.498, v1 - 0.498, u0 + 0.498, v1 - 0.002, u0 + 0.002, v1 - 0.002);
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    put(20.6, 12.4, -55.5, 7.4, 3.7, 0, 0);
    put(26.6, 14.8, -55.0, 7.0, 5.4, 1, 0);
    put(4.4, 4.2, -47.2, 9.0, 4.2, 2, 0.05);
    put(-4.3, -1.4, -44.5, 5.2, 4.6, 3, 0.1);
    put(22.8, 0.2, -48, 3.4, 6.4, 2, 0);
    put(-48, 9, -61, 8, 4, 0, 0);
    put(49, 8, -55, 8, 4, 2, 0);
    put(62, 13, -63, 7, 4.5, 1, 0);
    put(-33, 6, -53, 6, 3.4, 3, 0);
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    bg.setIndex(idx);
    const bt = new THREE.CanvasTexture(cv);
    bt.anisotropy = 4;
    const bm = new THREE.Mesh(
        bg,
        new THREE.MeshBasicMaterial({ map: bt, fog: false, toneMapped: false, side: THREE.DoubleSide })
    );
    bm.userData.noMerge = true;
    bm.raycast = () => {};
    lobbyGroup.add(bm);
    // 8. 空
    lobbyGroup.add(skyDome('day'));
}
