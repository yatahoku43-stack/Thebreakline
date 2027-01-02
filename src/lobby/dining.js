// 飲み物と食べ物(ロビーだけ)
// 両手に1つずつ持てる: dn.h[0]=右手(画面の右) / dn.h[1]=左手。番号は、自販機の並びが 1〜、食堂の3つが 29〜31(相手へは5ビットで送る)
// 残りの量 amt(1→0)がそのまま中身の見た目になる。水面は、入れ物をどう傾けても水平で、かさも変わらない(dnLiqSet)
const DN_SHOP = [
    {
        id: 'b',
        name: 'AZAHi スーパーウェット',
        kind: 'beer',
        sips: 7,
        alc: 0.1,
        pr: 20,
        desc: '生ビール 350ml。ふたが全部開く缶',
    },
    { id: 'y', name: '焼き鳥(3本入り)', kind: 'yaki', sips: 12, pr: 20, desc: 'もも・ねぎま・つくね。タレ味' },
    { id: 'k', name: '柿ピー', kind: 'kaki', sips: 10, pr: 10, desc: '柿の種とピーナッツ。小袋' },
];
const DN_BASE = 29,
    DN_KEY = 'breakline_dine_v1',
    DN_WAIT = 8 * 60000;
const DN_KIND = {
    can: '空き缶',
    beer: '空き缶',
    pet: '空のペットボトル',
    glass: '空きビン',
    yaki: '空きパック',
    kaki: '空き袋',
};
const DN_BIN = { can: 'can', beer: 'can', pet: 'plastic', glass: 'bottle', yaki: 'plastic', kaki: 'plastic' };
const DN_OPEN = { can: 0.95, beer: 1.75, pet: 1.35, glass: 1.15, yaki: 1.9, kaki: 1.4 };
const DN_USE = { can: 1.5, beer: 1.5, pet: 1.5, glass: 1.5, yaki: 1.6, kaki: 1.45 };
const DN_CNT = { x0: -14.95, x1: -14.05, z0: 9.9, z1: 13.1, hx: -15.28, hz: 12.28 }; // 食堂のカウンターの前と、受け渡しの場所
const DN_ACT = { use: 1, open: 2, give: 3 };
const dn = {
    cigLong: true,
    h: [null, null],
    rig: null,
    arm: [],
    dip: [0, 0],
    hold: -1,
    dock: null,
    shop: null,
    ready: false,
    modeE: '',
    near: null,
    giveTo: null,
    uiT: 0,
    clerk: null,
    slosh: new THREE.Vector3(),
    last: new THREE.Vector3(),
    vel: new THREE.Vector3(),
};

function dnItem(n) {
    return n >= DN_BASE ? DN_SHOP[n - DN_BASE] : LOBBY_VEND_MENU[n - 1];
}

function dnFood(it) {
    return it.kind === 'yaki' || it.kind === 'kaki';
}
const dnS = (t, a, b) => {
    const k = Math.max(0, Math.min(1, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
};
const dnMix = (a, b, k) => a + (b - a) * k;
const dnMat = (c, r, m, o) =>
    new THREE.MeshStandardMaterial(
        Object.assign({ color: c, roughness: r === undefined ? 0.6 : r, metalness: m || 0 }, o || {})
    );
const _dnA = new THREE.Vector3(),
    _dnB = new THREE.Vector3(),
    _dnC = new THREE.Vector3(),
    _dnD = new THREE.Vector3(),
    _dnE = new THREE.Vector3(),
    _dnQ = new THREE.Quaternion(),
    _dnQ2 = new THREE.Quaternion(),
    _dnEu = new THREE.Euler(),
    _dnM = new THREE.Matrix4(),
    _dnY = new THREE.Vector3(0, 1, 0),
    _dnX = new THREE.Vector3(1, 0, 0);

// 音
function dnSfx(kind) {
    try {
        gunAudio.init();
        const ctx = gunAudio.ctx,
            now = ctx.currentTime,
            out = gunAudio.destination;
        if (!dn.noise) {
            const b = (dn.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)),
                d = b.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        const n = (type, f0, f1, q, t0, dur, vol, at) => {
            const s = ctx.createBufferSource(),
                f = ctx.createBiquadFilter(),
                g = ctx.createGain();
            s.buffer = dn.noise;
            s.loop = true;
            f.type = type;
            f.Q.value = q;
            f.frequency.setValueAtTime(f0, now + t0);
            f.frequency.exponentialRampToValueAtTime(f1, now + t0 + dur);
            g.gain.setValueAtTime(0.0001, now + t0);
            g.gain.exponentialRampToValueAtTime(vol, now + t0 + (at || 0.004));
            g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
            s.connect(f);
            f.connect(g);
            g.connect(out);
            s.start(now + t0, Math.random() * 0.5);
            s.stop(now + t0 + dur + 0.02);
        };
        const o = (type, f0, f1, t0, dur, vol) => {
            const s = ctx.createOscillator(),
                g = ctx.createGain();
            s.type = type;
            s.frequency.setValueAtTime(f0, now + t0);
            s.frequency.exponentialRampToValueAtTime(f1, now + t0 + dur);
            g.gain.setValueAtTime(0.0001, now + t0);
            g.gain.exponentialRampToValueAtTime(vol, now + t0 + 0.004);
            g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
            s.connect(g);
            g.connect(out);
            s.start(now + t0);
            s.stop(now + t0 + dur + 0.02);
        };
        if (kind === 'tab') {
            o('square', 2600, 1500, 0, 0.03, 0.05);
            n('highpass', 3500, 6500, 0.7, 0.01, 0.34, 0.22);
            o('triangle', 900, 500, 0.02, 0.05, 0.08);
        } else if (kind === 'lid') {
            n('bandpass', 2600, 1300, 2, 0, 0.22, 0.12);
            o('square', 1900, 900, 0.16, 0.05, 0.05);
        } else if (kind === 'foam') {
            n('highpass', 5200, 7800, 0.5, 0, 1.9, 0.045, 0.25);
            n('bandpass', 2400, 3600, 0.8, 0.05, 1.2, 0.02, 0.2);
        } else if (kind === 'cap') {
            for (let i = 0; i < 5; i++) o('square', 2100 + i * 90, 1500, i * 0.035, 0.018, 0.035);
        } else if (kind === 'pop') {
            o('sine', 620, 180, 0, 0.08, 0.24);
            n('highpass', 3000, 5000, 0.7, 0.01, 0.12, 0.08);
        } else if (kind === 'band') {
            o('sawtooth', 420, 130, 0, 0.09, 0.1);
            n('bandpass', 1500, 900, 3, 0, 0.05, 0.14);
        } else if (kind === 'pack') {
            for (let i = 0; i < 4; i++)
                n('bandpass', 2600 + Math.random() * 2400, 1900, 3, i * 0.045 + Math.random() * 0.02, 0.05, 0.1);
        } else if (kind === 'tear') {
            n('bandpass', 1900, 5600, 1.4, 0, 0.24, 0.26, 0.05);
            for (let i = 0; i < 5; i++) n('highpass', 3800, 5200, 1, 0.05 + i * 0.035, 0.03, 0.12);
        } else if (kind === 'rustle') {
            for (let i = 0; i < 6; i++)
                n('highpass', 2800 + Math.random() * 3000, 3800, 1, Math.random() * 0.22, 0.04, 0.05);
        } else if (kind === 'crunch') {
            for (let i = 0; i < 5; i++) {
                const t = i * 0.15 + Math.random() * 0.03;
                n('bandpass', 1500 + Math.random() * 1300, 700, 2.2, t, 0.055, 0.17 * (1 - i * 0.14));
                n('highpass', 4200, 2600, 1, t, 0.02, 0.07);
            }
        } else if (kind === 'bite') {
            n('lowpass', 900, 300, 1, 0, 0.09, 0.2);
            for (let i = 1; i < 4; i++) n('lowpass', 520, 230, 1.5, i * 0.2, 0.1, 0.09);
        } else if (kind === 'set') {
            o('triangle', 260, 120, 0, 0.07, 0.16);
            n('lowpass', 1200, 500, 1, 0, 0.04, 0.1);
        }
    } catch (e) {}
}

// 中身(液体と泡)
const DN_N = 18,
    _dnH = new Float32Array(DN_N),
    _dnCos = [],
    _dnSin = [];
for (let i = 0; i < DN_N; i++) {
    _dnCos.push(Math.cos((i / DN_N) * Math.PI * 2));
    _dnSin.push(Math.sin((i / DN_N) * Math.PI * 2));
}

function dnLiq(r, y0, H, side, top, foam) {
    const mk = (rings, cols, order) => {
        const n = rings * DN_N + 1,
            g = new THREE.BufferGeometry(),
            c = new Float32Array(n * 3),
            ix = [],
            t = new THREE.Color();
        for (let i = 0; i < n; i++) {
            t.setHex(cols[Math.min(cols.length - 1, (i / DN_N) | 0)]);
            const v = foam && rings > 3 ? 0.93 + Math.random() * 0.07 : 1;
            c[i * 3] = t.r * v;
            c[i * 3 + 1] = t.g * v;
            c[i * 3 + 2] = t.b * v;
        }
        const wall = (a, b) => {
            for (let i = 0; i < DN_N; i++) {
                const j = (i + 1) % DN_N;
                ix.push(a + i, b + i, b + j, a + i, b + j, a + j);
            }
        };
        wall(0, DN_N);
        if (rings > 3) {
            wall(DN_N, 2 * DN_N);
            wall(2 * DN_N, 3 * DN_N);
        }
        const s = (rings - 1) * DN_N;
        for (let i = 0; i < DN_N; i++) ix.push(s + i, n - 1, s + ((i + 1) % DN_N));
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        g.setIndex(ix);
        const m = new THREE.Mesh(
            g,
            new THREE.MeshBasicMaterial({
                vertexColors: true,
                side: THREE.DoubleSide,
                polygonOffset: rings === 3,
                polygonOffsetFactor: 3,
                polygonOffsetUnits: 12,
            })
        );
        m.frustumCulled = false;
        m.userData.noMerge = true;
        m.raycast = () => {};
        m.renderOrder = order;
        return m;
    };
    const o = new THREE.Group();
    o.userData = {
        r,
        y0,
        H,
        liq: mk(3, [side, side, top, top], 0),
        foam: foam ? mk(4, [0xf3e4b8, 0xfdf5dd, 0xfdf5dd, 0xfffaec, 0xffffff], 0) : null,
        bump: Array.from({ length: DN_N * 2 + 1 }, () => Math.random()),
    };
    o.add(o.userData.liq);
    if (o.userData.foam) o.add(o.userData.foam);
    return o;
}

// frac=中身の割合 / up=入れ物から見た真上 / fm=泡の厚み(m)。口から出る高さまで来たら、そこで止まる
function dnLiqSet(o, frac, up, fm) {
    const u = o.userData,
        r = u.r,
        H = u.H,
        uy = Math.max(0.07, up.y),
        sx = Math.max(-14, Math.min(14, -up.x / uy)) * r,
        sz = Math.max(-14, Math.min(14, -up.z / uy)) * r,
        S = Math.hypot(sx, sz);
    let lo = -S,
        hi = H + S;
    const want = Math.max(0, Math.min(1, frac)) * H,
        cl = (v) => (v < 0 ? 0 : v > H ? H : v);
    for (let k = 0; k < 14; k++) {
        const m = (lo + hi) / 2;
        let a = cl(m) * 0.12;
        for (let i = 0; i < DN_N; i++) {
            const s = sx * _dnCos[i] + sz * _dnSin[i];
            a += (cl(m + s * 0.92) * 0.42 + cl(m + s * 0.55) * 0.46) / DN_N;
        }
        if (a < want) lo = m;
        else hi = m;
    }
    const l = (lo + hi) / 2;
    u.liq.visible = frac > 0.004;
    let p = u.liq.geometry.attributes.position.array;
    for (let i = 0; i < DN_N; i++) {
        const h = (_dnH[i] = cl(l + sx * _dnCos[i] + sz * _dnSin[i])),
            x = r * _dnCos[i],
            z = r * _dnSin[i];
        for (let k = 0; k < 3; k++) {
            const q = (k * DN_N + i) * 3;
            p[q] = x;
            p[q + 1] = u.y0 + (k ? h : 0);
            p[q + 2] = z;
        }
    }
    const c = DN_N * 9;
    p[c] = p[c + 2] = 0;
    p[c + 1] = u.y0 + cl(l);
    u.liq.geometry.attributes.position.needsUpdate = true;
    if (!u.foam) return;
    u.foam.visible = fm > 0.0006 && frac > 0.004;
    if (!u.foam.visible) return;
    fm *= Math.min(3, Math.hypot(1, S / r));
    p = u.foam.geometry.attributes.position.array;
    const top = H + 0.0135,
        B = u.bump;
    const put = (q, x, y, z) => {
        p[q * 3] = x;
        p[q * 3 + 1] = u.y0 + y;
        p[q * 3 + 2] = z;
    };
    for (let i = 0; i < DN_N; i++) {
        const h = _dnH[i],
            f = fm * (0.85 + 0.3 * B[i]),
            y = Math.min(top - 0.004, h + f),
            over = Math.max(0, y - H),
            R = r * (1 + Math.min(0.16, over * 16));
        const x = _dnCos[i],
            z = _dnSin[i];
        put(i, x * r * 0.995, h - 0.0008, z * r * 0.995);
        put(DN_N + i, x * R, h + (y - h) * 0.62, z * R);
        put(DN_N * 2 + i, x * R * 0.86, y, z * R * 0.86);
        put(
            DN_N * 3 + i,
            x * r * 0.56,
            Math.min(top, cl(l + (sx * x + sz * z) * 0.56) + f + 0.0022 * B[DN_N + i] + over * 0.5),
            z * r * 0.56
        );
    }
    put(DN_N * 4, 0, Math.min(top + 0.002, cl(l) + fm * 1.08 + 0.002), 0);
    u.foam.geometry.attributes.position.needsUpdate = true;
}

// 水面が口に届く傾き。少ないほど深く傾ける
function dnTilt(v, H, r) {
    v = Math.max(0.03, v);
    return Math.max(
        0.42,
        Math.min(1.78, Math.atan(v >= 0.5 ? (H * (1 - v)) / r : H / (4 * r * v)) + 0.1 + (v < 0.12 ? 0.22 : 0))
    );
}

// 形
function dnFinish(g) {
    g.userData.noCull = g.userData.hqKeep = true;
    g.traverse((o) => {
        if (o.isMesh || o.isSprite) {
            o.userData.noMerge = true;
            o.raycast = () => {};
            o.frustumCulled = false;
        }
    });
    return g;
}
const _dnTex = {};
function dnTex(k, w, h, fn) {
    return (
        _dnTex[k] ||
        (_dnTex[k] = (() => {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            fn(c.getContext('2d'), w, h);
            const t = new THREE.CanvasTexture(c);
            t.anisotropy = 4;
            return t;
        })())
    );
}

function dnBeerLabel(k, W, H) {
    const g = k.createLinearGradient(0, 0, W, 0);
    for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, i & 1 ? '#f4f6f8' : '#c3c8cf');
    k.fillStyle = g;
    k.fillRect(0, 0, W, H);
    k.globalAlpha = 0.12;
    for (let i = 0; i < 240; i++) {
        k.fillStyle = i & 1 ? '#fff' : '#6b727c';
        k.fillRect(0, Math.random() * H, W, 1);
    }
    k.globalAlpha = 1;
    k.fillStyle = '#12181f';
    k.fillRect(0, H * 0.86, W, H * 0.045);
    k.fillStyle = '#0c6fb8';
    k.fillRect(0, H * 0.905, W, H * 0.02);
    k.fillStyle = '#12181f';
    k.fillRect(0, H * 0.1, W, H * 0.012);
    for (const cx of [W * 0.25, W * 0.75]) {
        k.textAlign = 'center';
        k.textBaseline = 'middle';
        k.fillStyle = '#0c6fb8';
        k.beginPath();
        k.moveTo(cx, H * 0.15);
        k.bezierCurveTo(cx + 34, H * 0.22, cx + 40, H * 0.29, cx, H * 0.3);
        k.bezierCurveTo(cx - 40, H * 0.29, cx - 34, H * 0.22, cx, H * 0.15);
        k.fill();
        k.fillStyle = 'rgba(255,255,255,0.8)';
        k.beginPath();
        k.ellipse(cx - 11, H * 0.255, 5, 13, 0.4, 0, 7);
        k.fill(); // しずくの印
        k.fillStyle = '#12181f';
        k.font = 'italic 900 104px "Arial Black",Impact,sans-serif';
        k.fillText('AZAHi', cx, H * 0.415, W * 0.4);
        k.fillStyle = '#c8161e';
        k.font = '900 60px "Arial Black",Impact,sans-serif';
        k.fillText('SUPER WET', cx, H * 0.55, W * 0.38);
        k.fillStyle = '#12181f';
        k.font = 'bold 38px "Hiragino Sans","Noto Sans JP",sans-serif';
        k.fillText('スーパーウェット', cx, H * 0.655, W * 0.36);
        k.font = 'bold 26px "Hiragino Sans","Noto Sans JP",sans-serif';
        k.fillText('生ビール  350ml', cx, H * 0.735);
        k.fillText('お酒', cx, H * 0.8);
    }
}

function dnKakiArt(k, W, H) {
    const g = k.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#ff9a1f');
    g.addColorStop(1, '#e2570c');
    k.fillStyle = g;
    k.fillRect(0, 0, W, H);
    k.fillStyle = '#7a1c08';
    k.fillRect(0, 0, W, H * 0.07);
    k.fillRect(0, H * 0.95, W, H * 0.05);
    k.fillStyle = 'rgba(255,240,190,0.25)';
    for (let i = 0; i < 12; i++) {
        k.save();
        k.translate(W / 2, H * 0.42);
        k.rotate((i / 12) * Math.PI * 2);
        k.beginPath();
        k.moveTo(0, 0);
        k.lineTo(-24, -H);
        k.lineTo(24, -H);
        k.fill();
        k.restore();
    }
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.lineJoin = 'round';
    k.font = '900 104px "Hiragino Sans","Noto Sans JP",sans-serif';
    k.lineWidth = 18;
    k.strokeStyle = '#7a1c08';
    k.strokeText('柿ピー', W / 2, H * 0.3, W * 0.88);
    k.fillStyle = '#fff6d8';
    k.fillText('柿ピー', W / 2, H * 0.3, W * 0.88);
    k.font = 'bold 28px "Hiragino Sans","Noto Sans JP",sans-serif';
    k.fillStyle = '#7a1c08';
    k.fillText('ピリ辛しょうゆ味', W / 2, H * 0.46);
    for (let i = 0; i < 26; i++) {
        const x = W * (0.12 + Math.random() * 0.76),
            y = H * (0.6 + Math.random() * 0.28);
        k.save();
        k.translate(x, y);
        k.rotate(Math.random() * 6.3);
        if (i % 3) {
            k.strokeStyle = '#a3380c';
            k.lineWidth = 17;
            k.lineCap = 'round';
            k.beginPath();
            k.arc(0, 0, 22, 0.4, 2.5);
            k.stroke();
            k.strokeStyle = '#d9601c';
            k.lineWidth = 9;
            k.stroke();
        } else {
            k.fillStyle = '#c99a56';
            k.beginPath();
            k.ellipse(0, 0, 19, 12, 0, 0, 7);
            k.fill();
            k.fillStyle = '#efcf92';
            k.beginPath();
            k.ellipse(-3, -3, 13, 7, 0, 0, 7);
            k.fill();
        }
        k.restore();
    }
}

function dnSkewer(kind) {
    // 串1本。+x が先。0=もも 1=ねぎま 2=つくね
    const g = new THREE.Group(),
        st = new THREE.Mesh(new THREE.CylinderGeometry(0.0017, 0.0013, 0.168, 6), dnMat(0xe2c38c, 0.8));
    st.rotation.z = -Math.PI / 2;
    st.position.x = -0.008;
    g.add(st);
    g.userData.pc = [];
    const glaze = dnTex('glaze', 64, 64, (k) => {
        k.fillStyle = '#8a4215';
        k.fillRect(0, 0, 64, 64);
        for (let i = 0; i < 90; i++) {
            k.fillStyle = ['rgba(60,22,6,0.5)', 'rgba(196,106,36,0.5)', 'rgba(30,12,4,0.55)'][i % 3];
            k.beginPath();
            k.arc(Math.random() * 64, Math.random() * 64, 1 + Math.random() * 5, 0, 7);
            k.fill();
        }
    });
    for (let i = 0; i < 4; i++) {
        const p = new THREE.Group(),
            negi = kind === 1 && i & 1;
        p.position.x = 0.06 - i * 0.0262;
        if (negi) {
            for (const [y, c] of [
                [0.0058, 0xe8efc4],
                [-0.0058, 0x9fbf5a],
            ]) {
                const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0062, 0.022, 10), dnMat(c, 0.35));
                m.rotation.x = Math.PI / 2;
                m.position.y = y;
                p.add(m);
            }
        } else {
            const m = new THREE.Mesh(
                kind === 2 ? new THREE.SphereGeometry(0.0128, 12, 9) : new THREE.DodecahedronGeometry(0.0138, 1),
                dnMat(0xffffff, 0.24, 0.05, { map: glaze })
            );
            if (kind !== 2) {
                const a = m.geometry.attributes.position;
                for (let q = 0; q < a.count; q++) {
                    const s = 1 + 0.16 * Math.sin(a.getX(q) * 700 + i * 2) * Math.cos(a.getZ(q) * 620 + i);
                    a.setXYZ(q, a.getX(q) * 0.9, a.getY(q) * s * 0.86, a.getZ(q) * s * 1.12);
                }
                m.geometry.computeVertexNormals();
                m.rotation.x = i * 1.3;
            }
            p.add(m);
        }
        g.add(p);
        g.userData.pc.push(p);
    }
    return dnFinish(g);
}

function dnSkewerSet(g, left, bite) {
    g.userData.pc.forEach((p, i) => {
        p.visible = i >= 4 - left;
        const b = i === 4 - left && bite ? 1 - bite * 0.5 : 1;
        p.scale.set(b, 1, 1);
    });
}

function dnNuts(n, seed) {
    // 柿の種とピーナッツを n 粒
    const g = new THREE.Group(),
        c = new THREE.TorusGeometry(0.0062, 0.0026, 6, 8, 2.1),
        a = new THREE.SphereGeometry(0.0046, 8, 6),
        m1 = dnMat(0xb8480f, 0.32),
        m2 = dnMat(0xd06a1c, 0.35),
        m3 = dnMat(0xd9b06c, 0.55);
    let s = seed || 1;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
        const nut = i % 3 === 2,
            m = new THREE.Mesh(nut ? a : c, nut ? m3 : i & 1 ? m1 : m2);
        if (nut) m.scale.set(1.45, 0.95, 0.95);
        m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
        m.userData.r = [rnd(), rnd(), rnd()];
        g.add(m);
    }
    return g;
}

function dnBuild(n) {
    const it = dnItem(n),
        g = new THREE.Group(),
        u = g.userData;
    u.n = n;
    u.kind = it.kind;
    const cyl = (rt, rb, h, mat, y, par, seg, open) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20, 1, !!open), mat);
        m.position.y = y;
        (par || g).add(m);
        return m;
    };
    const silver = dnMat(0xc8ccd2, 0.3, 0.85);
    if (it.kind === 'beer') {
        const H = (u.H = 0.135),
            R = 0.0335,
            r = (u.r = 0.0288),
            P = [
                [0.024, 0],
                [0.0275, 0.003],
                [R, 0.011],
                [R, 0.115],
                [0.0305, 0.127],
                [0.0302, 0.1345],
                [0.0312, H],
                [r, H],
                [r, 0.125],
                [r + 0.0014, 0.112],
                [r + 0.0014, 0.006],
                [0.001, 0.005],
            ];
        const geo = new THREE.LatheGeometry(
                P.map((p) => new THREE.Vector2(p[0], p[1] - H / 2)),
                32
            ),
            uv = geo.attributes.uv,
            po = geo.attributes.position;
        for (let i = 0; i < uv.count; i++) uv.setY(i, (po.getY(i) + H / 2) / H);
        const ix = Array.from(geo.index.array),
            rows = P.length - 1,
            out = [],
            inn = [];
        for (let t = 0; t < ix.length; t += 3) {
            const row = Math.min(ix[t] % P.length, ix[t + 1] % P.length, ix[t + 2] % P.length);
            (row < 6 ? out : inn).push(ix[t], ix[t + 1], ix[t + 2]);
        }
        geo.setIndex(out.concat(inn));
        geo.addGroup(0, out.length, 0);
        geo.addGroup(out.length, inn.length, 1);
        const lace = dnTex('lace', 128, 128, (k, W, h) => {
            k.fillStyle = '#c9b27a';
            k.fillRect(0, 0, W, h);
            for (let i = 0; i < 260; i++) {
                k.fillStyle = 'rgba(255,250,232,' + (0.25 + Math.random() * 0.6).toFixed(2) + ')';
                k.beginPath();
                k.arc(Math.random() * W, Math.random() * h, 0.8 + Math.random() * 4.5, 0, 7);
                k.fill();
            }
        });
        g.add(
            new THREE.Mesh(geo, [
                dnMat(0xffffff, 0.34, 0.42, { map: dnTex('beer', 1024, 512, dnBeerLabel), side: THREE.DoubleSide }),
                (u.inner = dnMat(0xb9a36c, 0.5, 0.1, { map: lace, side: THREE.DoubleSide })),
            ])
        );
        const bt = cyl(0.024, 0.024, 0.002, silver, -H / 2 + 0.001);
        u.liq = dnLiq(r + 0.0004, -H / 2 + 0.006, H - 0.0062, 0xe89a12, 0xf4b52c, true);
        g.add(u.liq);
        const lid = (u.lid = new THREE.Group());
        lid.position.set(0, H / 2 + 0.0002, -r);
        g.add(lid);
        const L = new THREE.Group();
        L.position.z = r;
        lid.add(L);
        cyl(r, r, 0.0012, silver, 0, L, 28);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r - 0.004, 0.0009, 6, 28), silver);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.0008;
        L.add(ring);
        const tab = (u.tab = new THREE.Group());
        tab.position.set(0, 0.0014, r * 0.62);
        L.add(tab);
        const tr = new THREE.Mesh(new THREE.TorusGeometry(0.0072, 0.0017, 6, 18), dnMat(0x9aa0a8, 0.3, 0.8));
        tr.rotation.x = Math.PI / 2;
        tr.position.z = -0.009;
        tr.scale.set(0.85, 1.25, 1);
        tab.add(tr);
        u.drip = [0.9, 2.3, 4.4].map((a) => {
            const m = new THREE.Mesh(
                new THREE.SphereGeometry(0.0027, 8, 6),
                new THREE.MeshBasicMaterial({ color: 0xfff6dc })
            );
            m.userData.a = a;
            m.visible = false;
            g.add(m);
            return m;
        });
        u.cond = null;
    } else if (it.kind === 'can') {
        const H = (u.H = 0.15),
            r = 0.033;
        u.r = 0.028;
        cyl(r, r, H * 0.9, dnMat(it.body, 0.35, 0.45), 0);
        cyl(r + 0.0008, r + 0.0008, H * 0.42, dnMat(it.band, 0.5, 0.2), 0);
        cyl(r * 0.86, r, H * 0.05, silver, H * 0.475);
        cyl(r, r * 0.8, H * 0.05, silver, -H * 0.475);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.85, 0.0014, 6, 24), silver);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = H / 2;
        g.add(ring);
        const hole = (u.hole = new THREE.Mesh(
            new THREE.CircleGeometry(0.0098, 18),
            new THREE.MeshBasicMaterial({ color: 0x090909 })
        ));
        hole.rotation.x = -Math.PI / 2;
        hole.scale.set(1, 1.15, 1);
        hole.position.set(0, H / 2 + 0.0004, 0.0135);
        hole.visible = false;
        g.add(hole);
        const tab = (u.tab = new THREE.Group());
        tab.position.set(0, H / 2 + 0.0015, 0.002);
        g.add(tab);
        const tm = new THREE.Mesh(new THREE.TorusGeometry(0.0068, 0.0019, 6, 16), dnMat(0x9aa0a8, 0.35, 0.8));
        tm.rotation.x = Math.PI / 2;
        tm.scale.set(0.9, 1.3, 1);
        tm.position.z = -0.008;
        tab.add(tm);
    } else if (it.kind === 'pet' || it.kind === 'glass') {
        const pet = it.kind === 'pet',
            H = (u.H = pet ? (it.big ? 0.225 : 0.19) : 0.2),
            r = pet ? (it.big ? 0.036 : 0.029) : 0.03,
            clear = dnMat(pet ? 0xeef6fb : 0xd6eef4, 0.08, 0.05, {
                transparent: true,
                opacity: 0.24,
                depthWrite: false,
                side: THREE.DoubleSide,
            });
        u.r = r * 0.9;
        const P = pet
            ? [
                  [0.001, 0],
                  [r * 0.9, 0.001],
                  [r, 0.008],
                  [r, H * 0.72],
                  [r * 0.8, H * 0.82],
                  [r * 0.4, H * 0.92],
                  [r * 0.38, H],
              ]
            : [
                  [0.001, 0],
                  [r * 0.92, 0.001],
                  [r, 0.008],
                  [r, H * 0.6],
                  [r * 0.7, H * 0.7],
                  [0.0125, H * 0.79],
                  [0.0125, H],
              ];
        const body = new THREE.Mesh(
            new THREE.LatheGeometry(
                P.map((p) => new THREE.Vector2(p[0], p[1] - H / 2)),
                24
            ),
            clear
        );
        body.renderOrder = 3;
        g.add(body);
        const band = cyl(
            r * 1.012,
            r * 1.012,
            H * (pet ? 0.3 : 0.25),
            dnMat(it.band, 0.5, 0.05),
            pet ? H * 0.02 : -H * 0.2,
            null,
            24,
            true
        );
        band.material.side = THREE.DoubleSide;
        const c = new THREE.Color(it.body);
        u.liq = dnLiq(
            r * 0.93,
            -H / 2 + 0.003,
            H * (pet ? 0.78 : 0.64),
            c.getHex(),
            c.clone().lerp(new THREE.Color(0xffffff), 0.3).getHex(),
            false
        );
        g.add(u.liq);
        const cap = (u.cap = new THREE.Group());
        cap.position.y = H / 2;
        g.add(cap);
        cyl(r * 0.44, r * 0.44, 0.014, dnMat(it.cap || 0xf4f4ee, 0.45, pet ? 0.05 : 0.6), -0.003, cap, 14);
        if (pet)
            for (let i = 0; i < 12; i++) {
                const b = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.012, 0.0012), dnMat(it.cap || 0xf4f4ee, 0.5));
                b.position.set(Math.cos((i / 12) * 6.283) * r * 0.45, -0.003, Math.sin((i / 12) * 6.283) * r * 0.45);
                cap.add(b);
            }
    } else if (it.kind === 'yaki') {
        u.H = 0.045;
        const W = 0.196,
            D = 0.105,
            h = 0.03,
            cl = dnMat(0xf4fafc, 0.1, 0.05, {
                transparent: true,
                opacity: 0.3,
                depthWrite: false,
                side: THREE.DoubleSide,
            }),
            tray = (par, y, up) => {
                const p = [];
                const bx = (w, hh, d, x, yy, z) => {
                    const m = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), cl);
                    m.position.set(x, yy, z);
                    m.renderOrder = 4;
                    par.add(m);
                };
                bx(W, 0.0012, D, 0, up ? y + h * 0.55 : y, 0);
                for (const s of [-1, 1]) {
                    bx(0.0012, up ? h * 0.55 : h, D, (s * W) / 2, y + (up ? h * 0.275 : h / 2), 0);
                    bx(W, up ? h * 0.55 : h, 0.0012, 0, y + (up ? h * 0.275 : h / 2), (s * D) / 2);
                    bx(W + 0.008, 0.0012, 0.005, 0, up ? y : y + h, (s * D) / 2);
                }
            };
        tray(g, -h / 2, false);
        const sauce = new THREE.Mesh(new THREE.BoxGeometry(W * 0.95, 0.0014, D * 0.92), dnMat(0x5a2608, 0.16, 0.1));
        sauce.position.y = -h / 2 + 0.0016;
        g.add(sauce);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.001), dnMat(0x4f9a3a, 0.7));
        leaf.position.set(0.07, -0.004, -D * 0.44);
        g.add(leaf);
        const lid = (u.lid = new THREE.Group());
        lid.position.set(0, h / 2, -D / 2);
        g.add(lid);
        const L = new THREE.Group();
        L.position.z = D / 2;
        lid.add(L);
        tray(L, 0, true);
        {
            const m = new THREE.Mesh(
                new THREE.PlaneGeometry(0.07, 0.034),
                new THREE.MeshBasicMaterial({
                    map: dnTex('yaki', 256, 128, (k, w, q) => {
                        k.fillStyle = '#c8161e';
                        k.fillRect(0, 0, w, q);
                        k.strokeStyle = '#ffe9b0';
                        k.lineWidth = 6;
                        k.strokeRect(6, 6, w - 12, q - 12);
                        k.fillStyle = '#fff';
                        k.textAlign = 'center';
                        k.textBaseline = 'middle';
                        k.font = '900 62px "Hiragino Sans","Noto Sans JP",sans-serif';
                        k.fillText('焼き鳥', w / 2, q * 0.44);
                        k.font = 'bold 24px "Hiragino Sans","Noto Sans JP",sans-serif';
                        k.fillText('タレ 3本入り', w / 2, q * 0.8);
                    }),
                    side: THREE.DoubleSide,
                })
            );
            m.rotation.x = -Math.PI / 2;
            m.position.set(0.045, h * 0.55 + 0.0014, 0.028);
            m.renderOrder = 5;
            L.add(m);
        }
        const band = (u.band = new THREE.Group());
        band.position.x = -0.055;
        g.add(band);
        const bm = dnMat(0xd9822b, 0.6);
        for (const s of [-1, 1]) {
            const a = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 0.0014, D + 0.012), bm);
            a.position.y = s < 0 ? -h / 2 - 0.001 : h * 1.06;
            band.add(a);
            const b = new THREE.Mesh(new THREE.BoxGeometry(0.0026, h * 1.58, 0.0014), bm);
            b.position.set(0, h * 0.28, s * (D / 2 + 0.005));
            band.add(b);
        }
        u.sk = [0, 1, 2].map((k) => {
            const s = dnSkewer(k);
            s.position.set(0, -0.0005, (k - 1) * 0.031);
            g.add(s);
            return s;
        });
    } else {
        u.H = 0.16;
        const W = 0.112,
            H = 0.16,
            NX = 10,
            NY = 12,
            tex = dnTex('kaki', 512, 730, dnKakiArt),
            foil = dnMat(0xcfd3d8, 0.3, 0.6, { side: THREE.BackSide });
        u.sheet = [];
        for (const s of [1, -1]) {
            const geo = new THREE.PlaneGeometry(W, H, NX, NY);
            if (s < 0) {
                const uv = geo.attributes.uv;
                for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
                const ix = geo.index.array;
                for (let t = 0; t < ix.length; t += 3) {
                    const q = ix[t];
                    ix[t] = ix[t + 1];
                    ix[t + 1] = q;
                }
            }
            g.add(new THREE.Mesh(geo, dnMat(0xffffff, 0.38, 0.12, { map: tex })));
            g.add(new THREE.Mesh(geo, foil));
            u.sheet.push({ geo, s });
        }
        u.strip = new THREE.Mesh(new THREE.BoxGeometry(W, 0.012, 0.0016), dnMat(0x7a1c08, 0.4, 0.2));
        u.strip.position.y = H / 2 + 0.005;
        g.add(u.strip);
        u.nuts = dnNuts(30, 77);
        g.add(u.nuts);
        u.bagK = -1;
        u.nutK = -1;
    }
    return dnFinish(g);
}

function dnBag(u, open, amt) {
    // 袋のふくらみと口の開き、中身の高さ
    const k = Math.round(open * 40),
        a = Math.round(amt * 40);
    if (u.bagK !== k * 100 + a) {
        u.bagK = k * 100 + a;
        for (const { geo, s } of u.sheet) {
            const p = geo.attributes.position;
            for (let i = 0; i < p.count; i++) {
                const x = p.getX(i) / 0.056,
                    y = p.getY(i) / 0.08,
                    edge = 1 - x * x,
                    bul = Math.pow(Math.max(0, 1 - y * y), 0.6) * (0.4 + 0.6 * amt) * 0.018,
                    mouth = y > 0 ? open * y * y * 0.024 : 0;
                p.setZ(
                    i,
                    s * (0.0006 + Math.pow(Math.max(0, edge), 0.55) * Math.max(bul, mouth) + 0.0008 * Math.sin(i * 2.7))
                );
            }
            p.needsUpdate = true;
            geo.computeVertexNormals();
        }
        u.nuts.children.forEach((m, i) => {
            const q = m.userData.r,
                on = i / 30 < 0.2 + amt * 0.8 && amt > 0.01;
            m.visible = on && open > 0.05;
            const top = -0.05 + 0.112 * amt;
            m.position.set(
                (q[0] - 0.5) * 0.074,
                top - q[1] * 0.022 * Math.min(1, amt * 3),
                (q[2] - 0.5) * 0.013 * (1 - Math.pow(q[0] * 1.6 - 0.8, 2))
            );
        });
    }
    u.strip.visible = open < 0.02;
}

// 開ける動き(t秒)と残りを、形へ反映する。up=入れ物から見た真上
function dnShow(g, s, up) {
    const u = g.userData,
        t = s.act === 'open' ? s.t : s.open ? 99 : 0;
    if (u.kind === 'beer') {
        const tab = dnS(t, 0.42, 0.62),
            peel = dnS(t, 0.66, 1.05);
        u.tab.rotation.x = -1.25 * tab;
        u.lid.rotation.x = -2.15 * peel;
        u.lid.visible = t < 1.12;
        u.inner.color.setHex(s.open || t > 0.7 ? 0xffffff : 0xb9a36c);
        dnLiqSet(u.liq, 0.93 * s.amt, up, s.foam || 0);
        u.liq.visible = t > 0.6 && s.amt > 0;
        const f = s.drip || 0;
        u.drip.forEach((m, i) => {
            const k = f - 0.12 * i,
                on = f > 0 && k > 0 && k < 1;
            m.visible = on;
            if (on) {
                const a = m.userData.a;
                m.position.set(Math.cos(a) * 0.0335, u.H / 2 - 0.004 - k * (0.06 + i * 0.018), Math.sin(a) * 0.0335);
                m.scale.set(1, 1.7 - k, 0.7).multiplyScalar(Math.min(1, (1 - k) * 3));
            }
        });
    } else if (u.kind === 'can') {
        u.tab.rotation.x = -1.35 * dnS(t, 0.36, 0.52) * (1 - 0.96 * dnS(t, 0.58, 0.74));
        u.hole.visible = t > 0.5;
    } else if (u.cap) {
        const pet = u.kind === 'pet',
            tw = dnS(t, 0.32, pet ? 0.82 : 0.5),
            off = dnS(t, pet ? 0.8 : 0.5, pet ? 1.1 : 0.8);
        u.cap.rotation.y = pet ? tw * 9 : 0;
        u.cap.position.y = u.H / 2 + tw * 0.006 + off * 0.02;
        u.cap.visible = t < (pet ? 0.86 : 0.56);
        dnLiqSet(u.liq, 0.96 * s.amt, up, 0);
        u.liq.visible = s.amt > 0;
    } else if (u.kind === 'yaki') {
        const pull = dnS(t, 0.42, 0.66);
        u.band.visible = t < 0.7;
        u.band.scale.y = 1 + pull * 0.9;
        u.lid.rotation.x = -2.0 * dnS(t, 1.0, 1.45);
        const n = Math.round(s.amt * 12),
            cur = n > 0 ? 3 - Math.ceil(n / 4) : 3;
        u.sk.forEach((k, i) => {
            const l = i < cur ? 0 : i > cur ? 4 : n - (2 - cur) * 4;
            dnSkewerSet(k, l, 0);
            k.visible = !(s.skOut && i === (s.skI === undefined ? cur : s.skI));
            k.rotation.y = (s.side || 1) > 0 ? 0 : Math.PI;
            k.rotation.x = l ? 0 : i * 0.3;
        });
        u.cur = cur;
        u.curLeft = n > 0 ? n - (2 - cur) * 4 : 0;
    } else dnBag(u, dnS(t, 0.5, 0.8), s.amt);
}

// 泡: 開けると口まで上がって少しこぼれ、だんだん落ち着く。飲むたびに少し立つ
function dnStep(s, dt) {
    if (s.kind !== 'beer') return;
    if (s.act === 'open' && s.t > 0.78) {
        const k = dnS(s.t, 0.78, 1.5);
        s.foam = Math.max(s.foam || 0, 0.031 * k);
        if (k > 0.75 && !s.drip) s.drip = 0.001;
    } else if (s.open) {
        const f = s.foam || 0;
        s.foam = Math.max(0.0022, f - dt * (f > 0.016 ? 0.0032 : f > 0.007 ? 0.0007 : 0.00012));
    }
    if (s.drip) s.drip = Math.min(9, s.drip + dt * 0.42);
}

function lobbyDrinkToast(msg) {
    if (!dn.toast) {
        const t = document.createElement('div');
        t.id = 'drink-toast';
        document.body.appendChild(t);
        dn.toast = t;
    }
    dn.toast.textContent = msg;
    dn.toast.style.opacity = '1';
    dn.toastT = 2.6;
}

// 持つ・使う・捨てる・渡す
function dnFree() {
    const cig = cigSt.phase !== 'none';
    return !dn.h[1] ? 1 : !dn.h[0] && !cig ? 0 : -1;
}

function dnBusy() {
    return dn.h.some((s) => s && (s.act === 'open' || s.act === 'use'));
}

function dnGet(n, o) {
    // 空いている手に持つ
    const i = dnFree();
    if (i < 0) return false;
    const it = dnItem(n);
    if (!it) return false;
    dn.h[i] = Object.assign(
        { n, it, kind: it.kind, amt: 1, open: 0, act: '', t: 0, foam: 0, drip: 0, got: 0 },
        o || {}
    );
    dn.uiT = 0;
    return true;
}

function dnDrop(i) {
    const s = dn.h[i];
    if (s && s.mesh && s.mesh.parent) s.mesh.parent.remove(s.mesh);
    if (s && s.hold && s.hold.parent) s.hold.parent.remove(s.hold);
    dn.h[i] = null;
    if (dn.hold === i) dn.hold = -1;
    dn.uiT = 0;
}

function dnCan() {
    return (
        gameMode === 'lobby' &&
        !pvp.isDown &&
        !lbaArmed() &&
        !lobbyVendOpen &&
        !cigShopOpen &&
        !cigBanActive &&
        !cigPen.active &&
        !isLoadoutScreenOpen() &&
        !(finUi && finUi.open)
    );
}

function dnUse(i) {
    const s = dn.h[i];
    if (!s || !dnCan()) return false;
    if (dnBusy() || cigSt.phase === 'take' || cigSt.phase === 'light') return true;
    if (s.open && dnFood(s.it) && cigSt.phase !== 'none') {
        lobbyDrinkToast('たばこを吸い終わってから食べられます');
        return true;
    }
    if (s.open && cigSt.phase === 'puff') cigHKey();
    if (s.act === 'give') {
        s.act = '';
        dn.uiT = 0;
        return true;
    }
    if (s.open && s.amt <= 0) {
        const b = dnBinNow();
        if (b) dnToss(i, b);
        else lobbyDrinkToast(DN_KIND[s.kind] + 'です。ゴミ箱のそばで捨てられます');
        return true;
    }
    s.t = 0;
    s.ate = false;
    s.chug = false;
    s.snd = 0;
    s.act = s.open ? 'use' : 'open';
    return true;
}

function dnGiveKey() {
    if (!dnCan()) return false;
    const g = dn.near;
    if (g) {
        // 差し出されている物をもらう
        if (dnFree() < 0) {
            lobbyDrinkToast('両手がふさがっています');
            return true;
        }
        broadcastEvent('dn', null, { k: 'ask', to: g.id, h: g.h });
        dn.asked = { id: g.id, t: performance.now() };
        return true;
    }
    const on = dn.h.findIndex((s) => s && s.act === 'give');
    if (on >= 0) {
        dn.h[on].act = '';
        lobbyDrinkToast('差し出すのをやめました');
        dn.uiT = 0;
        return true;
    }
    const i = [1, 0].find((k) => dn.h[k] && !dn.h[k].act && dn.h[k].amt > 0);
    if (i === undefined || !dn.giveTo) return false;
    return dnOffer(i);
}

function dnOffer(i) {
    const s = dn.h[i];
    if (!s || s.act || !dnCan()) return false;
    s.act = 'give';
    s.t = 0;
    lobbyDrinkToast(s.it.name + 'を差し出しています');
    dn.uiT = 0;
    return true;
}

function dnRemote(data) {
    // 'dn' の知らせ: ask=ください / give=どうぞ
    if (gameMode !== 'lobby' || data.to !== localPlayerId) return;
    const e = remotePlayers[data.from];
    if (!e || !e.mesh || e.mesh.position.distanceTo(player.position) > 5) return;
    const nm = e.name || '誰か';
    if (data.k === 'ask') {
        const i = data.h ? 1 : 0,
            s = dn.h[i];
        if (!s || s.act !== 'give') return;
        broadcastEvent('dn', null, { k: 'give', to: data.from, n: s.n, a: Math.round(s.amt * 100), o: s.open ? 1 : 0 });
        lobbyDrinkToast(nm + 'さんに' + s.it.name + 'を渡しました');
        dnSfx('set');
        dnDrop(i);
    } else if (data.k === 'give' && dn.asked && dn.asked.id === data.from && performance.now() - dn.asked.t < 6000) {
        dn.asked = null;
        const n = data.n | 0;
        if (
            !dnItem(n) ||
            !dnGet(n, { amt: Math.max(0, Math.min(1, (+data.a || 0) / 100)), open: data.o ? 1 : 0, foam: 0.004 })
        )
            return;
        dnSfx('set');
        lobbyDrinkToast(nm + 'さんから' + dnItem(n).name + 'をもらいました');
    }
}

// 近くのゴミ箱。4種類が並んでいる所では、合う箱へ自動で入れる
function dnBinNow() {
    return lobbyDrinkNearestBin();
}

function dnToss(i, near) {
    const s = dn.h[i];
    if (!s || s.act) return false;
    let b = near,
        bd = 2.6;
    const want = DN_BIN[s.kind];
    for (const q of lobbyBins) {
        if (q.kind !== want || Math.abs((q.y || 0) - (near.y || 0)) > 1) continue;
        const d = Math.hypot(q.x - near.x, q.z - near.z);
        if (d < bd) {
            bd = d;
            b = q;
        }
    }
    if (dn.rig) {
        dn.rig.scale.setScalar(1);
        dn.rig.updateMatrixWorld(true);
    }
    const m = s.mesh || dnBuild(s.n);
    m.updateMatrixWorld(true);
    const p = new THREE.Vector3(),
        q = new THREE.Quaternion(),
        k = new THREE.Vector3();
    if (m.parent && m.visible) m.matrixWorld.decompose(p, q, k);
    else {
        p.copy(player.position);
        p.y += 1.1;
        k.setScalar(1.25);
    }
    if (m.parent) m.parent.remove(m);
    m.position.copy(p);
    m.quaternion.copy(q);
    m.scale.copy(k);
    lobbyGroup.add(m);
    actFlights.push({
        mesh: m,
        from: p.clone(),
        to: new THREE.Vector3(b.x, 0.95 + (b.y || 0), b.z),
        t: 0,
        snd: s.kind === 'glass' ? 'bottle' : 'trash',
    });
    s.mesh = null;
    const nm = LOBBY_BIN_NAME[b.kind];
    dnDrop(i);
    lobbyDrinkToast('「' + nm + '」のゴミ箱に捨てました');
    return true;
}

function dnTossKey() {
    const b = dnBinNow();
    if (!b) return false;
    let n = 0;
    for (const e of [true, false]) {
        for (const i of [1, 0]) {
            const s = dn.h[i];
            if (s && !s.act && s.open && s.amt <= 0 === e) {
                dnToss(i, b);
                n++;
            }
        }
        if (n) return true;
    }
    return false;
} // 空の物をまとめて。空が無ければ、残っている物を捨てる

function lobbyVendBuy(it) {
    if (dnFree() < 0) {
        lobbyVendClose();
        lobbyDrinkToast('両手がふさがっています');
        return;
    }
    gemPay(gemPrice(it)).then((ok) => {
        if (!ok) return;
        lobbyVendClose();
        if (!dnGet(LOBBY_VEND_MENU.indexOf(it) + 1)) {
            lobbyDrinkToast('両手がふさがっています');
            return;
        }
        lobbyDrinkSfx('buy');
        lobbyDrinkToast(it.name + ' を買いました');
    });
}

function dnTick(dt) {
    // 自分の動きの進み
    for (let i = 0; i < 2; i++) {
        const s = dn.h[i];
        if (!s) continue;
        dnStep(s, dt);
        s.got = Math.min(1, s.got + dt * 3);
        if (!s.act) continue;
        const p0 = s.t;
        s.t += dt;
        const at = (x) => p0 < x && s.t >= x,
            k = s.kind;
        if (s.act === 'open') {
            if (k === 'beer') {
                if (at(0.44)) dnSfx('tab');
                if (at(0.7)) dnSfx('lid');
                if (at(0.85)) dnSfx('foam');
            } else if (k === 'can') {
                if (at(0.42)) dnSfx('tab');
            } else if (k === 'pet') {
                if (at(0.34)) dnSfx('cap');
                if (at(0.58)) dnSfx('cap');
                if (at(0.62) && s.it.cc) dnSfx('foam');
            } else if (k === 'glass') {
                if (at(0.5)) dnSfx('pop');
            } else if (k === 'yaki') {
                if (at(0.68)) dnSfx('band');
                if (at(1.05)) dnSfx('pack');
            } else if (at(0.52)) dnSfx('tear');
            if (s.t >= DN_OPEN[k]) {
                s.open = 1;
                s.act = '';
                s.t = 0;
                dn.uiT = 0;
                if (dn.hold === i) dnUse(i);
            }
        } else if (s.act === 'use') {
            if (!dnFood(s.it)) {
                // 飲む。押し続けると一気飲み(お酒は1口ずつ)
                const w = s.chug ? 0.3 : 0.7,
                    sip = 1 / s.it.sips;
                if (s.t > 0.4 && s.t < 1.12 && s.sip !== 2) {
                    if (at(0.4) || (s.chug && p0 <= 0.4)) lobbyDrinkSfx('gulp');
                    const d = Math.min(s.amt, (sip * dt) / w, sip - (s.took || 0));
                    s.amt -= d;
                    s.took = (s.took || 0) + d;
                    if (s.foam) s.foam = Math.min(0.012, s.foam + dt * 0.004);
                }
                if (s.t > 0.4 + w && s.sip !== 2) {
                    s.took = 0;
                    if (s.amt < 0.02) s.amt = 0;
                    if (s.it.alc) {
                        drunk.k0 = Math.min(1, drunk.k + s.it.alc);
                        drunk.t = 0;
                    }
                    if (dn.hold === i && s.amt > 0 && !s.it.alc) {
                        s.t = 0.4;
                        s.chug = true;
                    } else {
                        s.sip = 2;
                        s.t = Math.max(s.t, 1.1);
                        dn.uiT = 0;
                        if (!s.amt)
                            lobbyDrinkToast(
                                (s.chug ? 'ぷはーっ! ' : '') +
                                    '飲み切りました。' +
                                    DN_KIND[k] +
                                    'は「' +
                                    LOBBY_BIN_NAME[DN_BIN[k]] +
                                    '」のゴミ箱へ'
                            );
                    }
                }
            } else {
                if (k === 'yaki') {
                    if (at(0.3)) dnSfx('pack');
                    if (at(1.0)) dnSfx('bite');
                } else {
                    if (at(0.32)) dnSfx('rustle');
                    if (at(0.98)) dnSfx('crunch');
                }
                const e = k === 'yaki' ? 1.06 : 0.98;
                if (at(e)) {
                    s.amt = Math.max(0, Math.round(s.amt * s.it.sips - 1) / s.it.sips);
                    s.ate = true;
                    dn.uiT = 0;
                    if (!s.amt)
                        lobbyDrinkToast(
                            '食べ終わりました。' + DN_KIND[k] + 'は「' + LOBBY_BIN_NAME[DN_BIN[k]] + '」のゴミ箱へ'
                        );
                }
                if (at(1.2) && dn.hold === i && s.amt > 0 && !(k === 'yaki' && Math.round(s.amt * 12) % 4 === 0)) {
                    s.t = k === 'yaki' ? 0.62 : 0.02;
                    s.ate = false;
                }
            }
            if (s.t >= DN_USE[k]) {
                s.act = '';
                s.t = 0;
                s.sip = 0;
                s.took = 0;
                s.ate = false;
                s.chug = false;
                dn.uiT = 0;
                if (dn.hold === i && s.amt > 0 && !s.it.alc) dnUse(i);
            }
        } else if (s.act === 'give' && s.t > 20) {
            s.act = '';
            lobbyDrinkToast('受け取る人がいなかったので、手元に戻しました');
            dn.uiT = 0;
        }
    }
}

// 一人称: カメラに付いた物と両手
function dnArmMesh() {
    const g = new THREE.Group(),
        sk = dnMat((player.userData && player.userData.bodyColorHex) || 0xf0f0f0, 0.5),
        lm = dnMat(0x0a0a0a, 0.6),
        h = new THREE.Mesh(new THREE.BoxGeometry(BODY.hand[0] * 0.62, BODY.hand[1] * 0.58, BODY.hand[2] * 0.62), sk),
        w = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 1, 10), lm);
    w.rotation.x = Math.PI / 2;
    g.add(h, w);
    g.userData = { h, w, sk };
    return dnFinish(g);
}

function dnArmSet(a, x, y, z, s, on) {
    // 手の場所。前腕は画面の下の外から来る
    a.visible = on;
    if (!on) return;
    _dnA.set(x, y, z);
    _dnB.set(s * 0.4, -0.66, -0.1);
    _dnC.subVectors(_dnA, _dnB);
    const L = _dnC.length();
    _dnC.normalize();
    a.position.copy(_dnA);
    _dnD.crossVectors(_dnY, _dnC).normalize();
    _dnE.crossVectors(_dnC, _dnD);
    a.quaternion.setFromRotationMatrix(_dnM.makeBasis(_dnD, _dnE, _dnC));
    a.userData.w.scale.y = L;
    a.userData.w.position.z = -L / 2 - 0.03;
}
const DN_REST = {
    can: [0.235, -0.215, -0.47, 0.16],
    beer: [0.225, -0.195, -0.44, 0.34],
    pet: [0.24, -0.235, -0.5, 0.14],
    glass: [0.24, -0.235, -0.5, 0.14],
    yaki: [0.19, -0.235, -0.46, 0.62],
    kaki: [0.215, -0.205, -0.44, 0.55],
};
const DN_FS = 1.25;
function dnFp(dt) {
    if (!dn.rig) {
        dn.rig = new THREE.Group();
        dn.rig.userData.noMerge = dn.rig.userData.noCull = dn.rig.userData.hqKeep = true;
        lobbyGroup.add(dn.rig);
        for (let i = 0; i < 2; i++) {
            const a = dnArmMesh();
            dn.arm.push(a);
            dn.rig.add(a);
        }
    }
    const R = dn.rig;
    R.position.copy(camera.position);
    R.quaternion.copy(camera.quaternion);
    R.visible = true;

    // 目を中心に縮めると、見え方は同じまま物が手前に来る。壁や机にめり込んで隠れない(飲む時は顔に近く、描ける一番手前より近くなるので元の大きさ)
    {
        let k = 0;
        for (const s of dn.h)
            if (s && s.act === 'use')
                k = Math.max(k, dnS(s.t, 0, 0.3) * (1 - dnS(s.t, DN_USE[s.kind] - 0.3, DN_USE[s.kind])));
        R.scale.setScalar(dnMix(0.54, 1, k));
    }
    const need = [false, false],
        hp = [null, null],
        hc = (player.userData && player.userData.bodyColorHex) || 0xf0f0f0;
    for (const a of dn.arm) a.userData.sk.color.setHex(hc);

    // 歩きで中身が少し揺れる
    dn.vel.subVectors(player.position, dn.last).multiplyScalar(dt > 0 ? Math.min(1, 1 / dt / 9) : 0);
    dn.last.copy(player.position);
    if (dn.vel.length() > 2) dn.vel.set(0, 0, 0);
    const T = performance.now() / 1000,
        mv = Math.min(1, dn.vel.length());
    dn.slosh.lerp(
        _dnA.set(dn.vel.x * 0.12 + Math.sin(T * 9) * 0.05 * mv, 0, dn.vel.z * 0.12 + Math.cos(T * 7.3) * 0.05 * mv),
        Math.min(1, dt * 6)
    );
    for (let i = 0; i < 2; i++) {
        const o = dn.h[1 - i],
            w = o && (o.act === 'open' || (o.act === 'use' && dnFood(o.it))) ? 1 : 0;
        dn.dip[i] += (w - dn.dip[i]) * Math.min(1, dt * 11);
    }
    for (let i = 0; i < 2; i++) {
        const s = dn.h[i],
            sd = i === 0 ? 1 : -1;
        if (!s) continue;
        s.side = sd;
        if (!s.mesh || s.mesh.parent !== R) {
            if (!s.mesh) s.mesh = dnBuild(s.n);
            R.add(s.mesh);
        }
        const m = s.mesh,
            u = m.userData,
            B = DN_REST[s.kind],
            t = s.t;
        m.visible = true;
        m.scale.setScalar(DN_FS * (0.6 + 0.4 * dnS(s.got, 0, 1)));
        const bob = Math.sin(T * 8.5 + i) * 0.006 * mv;
        let x = B[0] * sd,
            y = B[1] + bob - 0.36 * dn.dip[i] - 0.3 * (1 - dnS(s.got, 0, 1)),
            z = B[2],
            rx = B[3],
            rz = -0.07 * sd,
            ry = 0,
            f = null;
        const O = [-sd * 0.33, -0.56, -0.28];
        const to = (k, a, b, c, r) => {
            x = dnMix(x, a, k);
            y = dnMix(y, b, k);
            z = dnMix(z, c, k);
            rx = dnMix(rx, r, k);
            rz = dnMix(rz, 0, k);
        };
        const pt = (lx, ly, lz) => {
                _dnQ.setFromEuler(_dnEu.set(rx, ry, rz));
                return _dnE
                    .set(lx, ly, lz)
                    .multiplyScalar(DN_FS)
                    .applyQuaternion(_dnQ)
                    .add(_dnD.set(x, y, z))
                    .clone();
            },
            go = (k, a, b) => a.map((v, q) => dnMix(v, b[q], k));
        const V = (v) => [v.x, v.y, v.z];
        if (s.act === 'open') {
            const D = DN_OPEN[s.kind],
                k = dnS(t, 0, 0.32) * (1 - dnS(t, D - 0.34, D));
            if (s.kind === 'yaki') to(k, 0.02 * sd, -0.155, -0.4, 0.78);
            else if (s.kind === 'kaki') to(k, 0, -0.135, -0.37, 0.3);
            else
                to(
                    k,
                    0.03 * sd,
                    -0.125 - (s.kind === 'pet' || s.kind === 'glass' ? 0.05 : 0),
                    -0.36,
                    s.kind === 'beer' ? 0.66 : 0.52
                );
            if (s.kind === 'beer') {
                const a = dnS(t, 0.62, 1.05),
                    g = pt(0, u.H / 2 + 0.012 + Math.sin(a * 2.0) * 0.045, 0.02 - a * 0.055);
                f = go(dnS(t, 0.1, 0.36), O, V(g));
                f = go(dnS(t, 1.02, 1.32), f, O);
            } else if (s.kind === 'can') {
                f = go(dnS(t, 0.08, 0.32), O, V(pt(-0.014 * sd, u.H / 2 + 0.022, 0.012)));
                f = go(dnS(t, 0.66, 0.9), f, O);
            } else if (s.kind === 'pet' || s.kind === 'glass') {
                f = go(
                    dnS(t, 0.08, 0.3),
                    O,
                    V(pt(Math.sin(t * 26) * (s.kind === 'pet' && t > 0.3 && t < 0.82 ? 0.006 : 0), u.H / 2 + 0.014, 0))
                );
                f = go(dnS(t, s.kind === 'pet' ? 0.86 : 0.56, s.kind === 'pet' ? 1.15 : 0.86), f, O);
            } else if (s.kind === 'yaki') {
                const g = pt(-0.055, 0.045 + dnS(t, 0.42, 0.66) * 0.03, 0.03),
                    l = pt(0, 0.032 + Math.sin(dnS(t, 1.0, 1.45) * 2) * 0.06, 0.052 - dnS(t, 1.0, 1.45) * 0.09);
                f = go(dnS(t, 0.12, 0.38), O, V(g));
                f = go(dnS(t, 0.7, 0.86), f, [-sd * 0.2, -0.34, -0.34]);
                f = go(dnS(t, 0.86, 1.0), f, V(l));
                f = go(dnS(t, 1.45, 1.75), f, O);
            } else {
                const p = dnS(t, 0.5, 0.62),
                    g = pt(-sd * (0.034 + p * 0.03), 0.086 + p * 0.012, 0.01);
                f = go(dnS(t, 0.1, 0.36), O, V(g));
                f = go(dnS(t, 0.78, 1.05), f, O);
            }
        } else if (s.act === 'use' && !dnFood(s.it)) {
            const k = dnS(t, 0, 0.36) * (1 - dnS(t, 1.12, 1.5)),
                a = dnTilt(s.amt * 0.93, u.H, u.r),
                rr = u.r * DN_FS,
                hh = (u.H / 2) * DN_FS,
                ty = -0.118 - (hh * Math.cos(a) - rr * Math.sin(a)),
                tz = -0.175 - (hh * Math.sin(a) + rr * Math.cos(a));
            to(k, 0.004 * sd, ty, tz, a);
        } else if (s.act === 'use' && s.kind === 'yaki') {
            to(dnS(t, 0, 0.3) * (1 - dnS(t, 1.3, 1.6)), 0.075 * sd, -0.205, -0.41, 0.72);
            if (!s.hold) {
                s.hold = dnSkewer(0);
            }
            const cur = Math.min(2, u.cur === undefined ? 0 : u.cur),
                out = t > 0.36 && t < 1.5;
            // かじった直後は、次の串の番に変わっていることがあるので、出した時の串を覚えておく
            if (t < 0.36 || s.skI === undefined || (s.chain && t < 0.7)) {
                const nn = Math.round(s.amt * 12);
                s.skI = 3 - Math.ceil(nn / 4);
                s.skL = nn - (2 - s.skI) * 4;
                if (s.hold.userData.k !== s.skI) {
                    R.remove(s.hold);
                    s.hold = dnSkewer(s.skI);
                    s.hold.userData.k = s.skI;
                }
            }
            const h = s.hold;
            if (h.parent !== R) R.add(h);
            h.scale.setScalar(DN_FS);
            const L0 = Math.round(s.amt * 12) - (2 - s.skI) * 4,
                left = Math.max(0, L0),
                bite = t > 0.97 && !s.ate ? 1 : 0;
            dnSkewerSet(h, left, bite);
            const eat = s.ate ? 4 - left - 1 : 4 - left,
                px = 0.06 - eat * 0.0262;
            _dnQ.setFromEuler(_dnEu.set(rx, 0, rz));
            const p0 = pt(0, -0.0005, (s.skI - 1) * 0.031),
                q0 = _dnQ.clone().multiply(_dnQ2.setFromAxisAngle(_dnY, sd > 0 ? 0 : Math.PI)),
                dir = _dnB.set(sd * 0.6, 0.1, 0.79).normalize(),
                q1 = new THREE.Quaternion().setFromUnitVectors(_dnX, dir),
                tear = dnS(t, 0.98, 1.1) * 0.022,
                p1 = new THREE.Vector3(-0.004 * sd, -0.098, -0.165).addScaledVector(dir, -px * DN_FS - tear);
            const l1 = dnS(t, 0.36, 0.56),
                l2 = dnS(t, 0.5, 0.92),
                bk = dnS(t, 1.18, 1.5),
                kk = l2 * (1 - bk),
                P = p0.clone().lerp(p1, kk);
            P.y += Math.sin(Math.min(1, l1) * Math.PI * 0.5) * 0.05 * (1 - kk) * (1 - dnS(t, 1.42, 1.5));
            h.position.copy(P);
            h.quaternion.copy(q0).slerp(q1, kk);
            h.visible = out;
            s.skOut = out;
            const e = _dnE.set(-0.082, 0, 0).multiplyScalar(DN_FS).applyQuaternion(h.quaternion).add(h.position);
            f = go(dnS(t, 0.04, 0.34), O, [e.x, e.y - 0.006, e.z]);
            f = go(dnS(t, 1.46, 1.6), f, O);
        } else if (s.act === 'use') {
            to(dnS(t, 0, 0.3) * (1 - dnS(t, 1.15, 1.45)), 0.07 * sd, -0.185, -0.39, 0.86);
            if (!s.hold) {
                s.hold = dnNuts(4, 5);
                s.hold.children.forEach((c, q) =>
                    c.position.set(((q % 2) - 0.5) * 0.012, (q >> 1) * 0.008, (q - 1.5) * 0.004)
                );
                dnFinish(s.hold);
            }
            const h = s.hold;
            if (h.parent !== R) R.add(h);
            h.scale.setScalar(DN_FS);
            const top = V(pt(0, 0.092, 0)),
                deep = V(pt(0, 0.045, 0)),
                mo = [-0.02 * sd, -0.108, -0.17];
            f = go(dnS(t, 0.02, 0.26), O, top);
            f = go(dnS(t, 0.26, 0.42), f, deep);
            f = go(dnS(t, 0.46, 0.58), f, top);
            f = go(dnS(t, 0.56, 0.9), f, [mo[0] - sd * 0.03, mo[1] - 0.02, mo[2] - 0.03]);
            f = go(dnS(t, 1.05, 1.4), f, O);
            h.visible = t > 0.44 && t < 0.99;
            h.position.set(f[0] + sd * 0.022, f[1] + 0.03, f[2] + 0.028);
        } else if (s.act === 'give')
            to(dnS(t, 0, 0.35), 0.11 * sd, -0.115 + Math.sin(T * 2) * 0.003, -0.6, s.kind === 'yaki' ? 0.35 : 0.08);
        if (s.act !== 'use') {
            s.skOut = false;
            if (s.hold) s.hold.visible = false;
        }
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        _dnQ.setFromEuler(_dnEu.set(rx, ry, rz))
            .premultiply(R.quaternion)
            .invert();
        _dnC.set(dn.slosh.x, 1, dn.slosh.z).normalize().applyQuaternion(_dnQ);
        dnShow(m, s, _dnC);
        // 持つ手
        const g =
            s.kind === 'yaki'
                ? pt(0.088 * sd, -0.014, 0.012)
                : s.kind === 'kaki'
                  ? pt(0.052 * sd, -0.03, 0.004)
                  : pt(
                        sd * ((u.kind === 'beer' || u.kind === 'can' ? 0.055 : 0.052) + (s.act === 'use' ? 0.01 : 0)),
                        u.kind === 'pet' || u.kind === 'glass' ? -0.02 : -0.006,
                        0.004
                    );
        need[i] = true;
        hp[i] = V(g);
        if (f) {
            need[1 - i] = true;
            hp[1 - i] = f;
        }
        if (s.kind === 'yaki' && s.open && s.amt > 0 && (s.steam = (s.steam || 0) - dt) <= 0) {
            s.steam = 0.34;
            s.hot = (s.hot || 0) + 1;
            if (s.hot < 90) {
                m.getWorldPosition(_dnA);
                cigEmit(
                    _dnA,
                    (Math.random() - 0.5) * 0.03,
                    0.09 + Math.random() * 0.05,
                    (Math.random() - 0.5) * 0.03,
                    0.03,
                    1.5,
                    0.09
                );
            }
        }
    }
    for (let i = 0; i < 2; i++)
        dnArmSet(
            dn.arm[i],
            hp[i] ? hp[i][0] : 0,
            hp[i] ? hp[i][1] : 0,
            hp[i] ? hp[i][2] : 0,
            i === 0 ? 1 : -1,
            need[i]
        );
}

function updateLobbyDrinkVisual(dt) {
    const on =
        gameMode === 'lobby' &&
        !lbaArmed() &&
        !pvp.isDown &&
        !cigPen.active &&
        !cigBanActive &&
        !state.thirdPerson &&
        !isLoadoutScreenOpen();
    if (on && (dn.h[0] || dn.h[1])) dnFp(dt || 0.016);
    else if (dn.rig) dn.rig.visible = false;
}

// 三人称とほかの人
const DN_POSE = {
    low: [-0.35, 0.22, -1.5],
    pack: [-0.55, 0.34, -1.15],
    sip: [-1.45, 0.4, -0.9],
    work: [-0.85, 0.5, -1.35],
    bite: [-1.4, 0.42, -1.15],
    give: [-1.2, 0.1, -0.3],
};

function dnCode() {
    let b = 0;
    if (gameMode !== 'lobby' || pvp.isDown || lbaArmed()) return 0;
    for (let i = 0; i < 2; i++) {
        const s = dn.h[i];
        if (s) b |= (s.n | (s.open ? 32 : 0) | ((DN_ACT[s.act] || 0) << 6) | (Math.ceil(s.amt * 15) << 8)) << (i * 12);
    }
    return b;
}

function dnRead(A, code, dt) {
    // 相手の分: 届いた番号から組み立てて、時間を進める
    const L = A.dn || (A.dn = [null, null]);
    for (let i = 0; i < 2; i++) {
        const c = (code >> (i * 12)) & 4095,
            n = c & 31,
            it = n && dnItem(n);
        if (!it) {
            L[i] = null;
            continue;
        }
        let s = L[i];
        const a = (c >> 6) & 3,
            amt = (c >> 8) / 15;
        if (!s || s.n !== n)
            s = L[i] = { n, it, kind: it.kind, amt, open: 0, act: '', t: 0, foam: 0.004, side: i ? -1 : 1, code: 0 };
        if (a !== s.code) {
            s.code = a;
            if (a) {
                s.act = a === 1 ? 'use' : a === 2 ? 'open' : 'give';
                s.t = 0;
            } else if (s.act === 'give') s.act = '';
        }
        s.amt += (amt - s.amt) * Math.min(1, dt * 5);
        if (Math.abs(amt - s.amt) < 0.01) s.amt = amt;
        dnStep(s, dt);
        if (s.act) {
            s.t += dt;
            if (s.act === 'use' && a === 1 && s.t > 1.05) s.t = 0.62;
            if (s.act !== 'give' && s.t > (s.act === 'open' ? DN_OPEN : DN_USE)[s.kind]) {
                s.act = '';
                s.t = 0;
            }
        }
        if (!(s.act === 'open')) s.open = (c >> 5) & 1;
    }
    return L;
}

function dnArms(L, tg) {
    // 腕の目標。空いている手も、開ける時と食べる時に使う
    if (!L) return;
    const P = DN_POSE,
        mix = (a, b, k) => [dnMix(a[0], b[0], k), dnMix(a[1], b[1], k), dnMix(a[2], b[2], k), 0];
    for (let i = 0; i < 2; i++) {
        const s = L[i];
        if (!s) continue;
        const base = dnFood(s.it) ? P.pack : P.low,
            t = s.t;
        if (s.act === 'use' && !dnFood(s.it)) {
            tg[i] = mix(base, P.sip, dnS(t, 0, 0.36) * (1 - dnS(t, 1.12, 1.5)));
            continue;
        }
        if (s.act === 'give') {
            tg[i] = mix(base, P.give, dnS(t, 0, 0.35));
            continue;
        }
        if (!s.act) {
            if (!tg[i]) tg[i] = mix(base, base, 0);
            continue;
        }
        const D = s.act === 'open' ? DN_OPEN[s.kind] : DN_USE[s.kind],
            k = dnS(t, 0, 0.3) * (1 - dnS(t, D - 0.3, D));
        tg[i] = mix(base, s.act === 'open' ? P.work : P.pack, k);
        const o = L[1 - i] ? P.low : [-0.1, 0.1, -0.5];
        tg[1 - i] =
            s.act === 'open'
                ? mix(o, P.work, k)
                : mix(mix(o, P.work, k), P.bite, dnS(t, 0.5, 0.9) * (1 - dnS(t, 1.15, 1.5)));
    }
}

function dnBody(mesh, P, A, isLocal, show, dt) {
    const d = mesh.userData,
        L = A && A.dn,
        M = P.dn || (P.dn = [null, null]);
    for (let i = 0; i < 2; i++) {
        const s = show && L ? L[i] : null,
            o = M[i];
        if (o && (!s || o.n !== s.n)) {
            if (!isLocal && show && o.last && o.last.amt <= 0) {
                let b = null,
                    bd = 3;
                for (const q of lobbyBins) {
                    if (Math.abs((q.y || 0) - mesh.position.y) > 2) continue;
                    const dd =
                        Math.hypot(q.x - mesh.position.x, q.z - mesh.position.z) +
                        (q.kind === DN_BIN[o.last.kind] ? 0 : 1);
                    if (dd < bd) {
                        bd = dd;
                        b = q;
                    }
                }
                if (b) {
                    actFlights.push({
                        mesh: o.m,
                        from: o.m.position.clone(),
                        to: new THREE.Vector3(b.x, 0.95 + (b.y || 0), b.z),
                        t: 0,
                    });
                    o.m = null;
                }
            }
            if (o.m) lobbyGroup.remove(o.m);
            if (o.sk) lobbyGroup.remove(o.sk);
            M[i] = null;
        }
        if (!s) continue;
        let q = M[i];
        if (!q) {
            q = M[i] = { n: s.n, m: dnBuild(s.n), sk: null };
            lobbyGroup.add(q.m);
        }
        q.last = { amt: s.amt, kind: s.kind };
        const m = q.m,
            k0 = s.kind === 'yaki' ? 1.35 : s.kind === 'kaki' ? 1.7 : 2.0,
            H = m.userData.H * k0,
            t = s.t;
        m.visible = true;
        m.scale.setScalar(k0);
        d.gunAttachPoints[i].getWorldPosition(_acH);
        s.side = i ? -1 : 1;
        const k = s.act === 'use' && !dnFood(s.it) ? dnS(t, 0, 0.36) * (1 - dnS(t, 1.12, 1.5)) : 0,
            a = k * dnTilt(s.amt * 0.93, m.userData.H, m.userData.r || 0.03);
        _acP.copy(_acH)
            .addScaledVector(_acU, s.kind === 'yaki' ? 0.05 : H * 0.28)
            .addScaledVector(_acF, s.kind === 'yaki' ? 0.09 : 0.02);
        if (s.kind === 'yaki') _acP.addScaledVector(_acR, i ? 0.05 : -0.05);
        _acD.copy(_acU).multiplyScalar(Math.cos(a)).addScaledVector(_acF, -Math.sin(a)).normalize();
        actMouthPoint(d, i, 0.47, _acM)
            .addScaledVector(_acF, 0.03)
            .addScaledVector(_acD, -H * 0.5);
        _acP.lerp(_acM, k);
        m.position.copy(_acP);
        _dnQ2.setFromAxisAngle(_dnY, Math.atan2(_acF.x, _acF.z) + Math.PI);
        m.quaternion.setFromUnitVectors(_acY0, _acD).multiply(_dnQ2);
        s.skOut = false;
        if (dnFood(s.it) && s.act === 'use' && t > 0.4 && t < 1.2) {
            if (s.kind === 'yaki') {
                if (!q.sk) {
                    q.sk = dnSkewer(0);
                    lobbyGroup.add(q.sk);
                }
                s.skOut = true;
                const n = Math.round(s.amt * 12),
                    l = n ? ((n - 1) % 4) + 1 : 0;
                dnSkewerSet(q.sk, l, 0);
                q.sk.visible = true;
                q.sk.scale.setScalar(1.6);
                d.gunAttachPoints[1 - i].getWorldPosition(_acX);
                actMouthPoint(d, 1 - i, 0.42, _acM);
                _acT.subVectors(_acM, _acX).normalize();
                q.sk.position.copy(_acX).addScaledVector(_acT, 0.12);
                q.sk.quaternion.setFromUnitVectors(_dnX, _acT);
            }
        } else if (q.sk) q.sk.visible = false;
        if (camera.position.distanceToSquared(m.position) < 200) {
            _dnQ.copy(m.quaternion).invert();
            _dnC.copy(_dnY).applyQuaternion(_dnQ);
            dnShow(m, s, _dnC);
        }
        if (isLocal && s.mesh && s.mesh.parent) s.mesh.parent.remove(s.mesh);
    }
}

function dnBodyClear(P) {
    for (const o of P.dn || [])
        if (o) {
            if (o.m) lobbyGroup.remove(o.m);
            if (o.sk) lobbyGroup.remove(o.sk);
        }
    P.dn = null;
}

// 食堂の店員と注文
function dnNow() {
    return Date.now() + nameServerOffset;
}

function dnBought() {
    try {
        return JSON.parse(accLs(DN_KEY) || '{}') || {};
    } catch (e) {
        return {};
    }
}

function dnLeft(it) {
    const v = +dnBought()[it.id] || 0,
        l = v + DN_WAIT - dnNow();
    return l > DN_WAIT ? 0 : Math.max(0, l);
}

function dnFmt(ms) {
    const s = Math.ceil(ms / 1000);
    return ((s / 60) | 0) + ':' + ('0' + (s % 60)).slice(-2);
}

function dnClerkBuild() {
    const m = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, 0xf0f0f0),
        D = BODY,
        tY = D.headY - D.headR - 0.02 - D.th / 2,
        red = dnMat(0xb3202a, 0.8),
        bx = (w, h, d, c, x, y, z) => {
            const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), c);
            o.position.set(x, y, z);
            m.userData.upperBody ? 0 : 0;
            ad.add(o);
            return o;
        },
        ad = new THREE.Group();
    (m.userData.upperBody || m).add(ad);
    const off = m.userData.upperBody ? -m.userData.upperBody.position.y : 0;
    ad.position.y = off;
    bx(D.tw * 0.92, D.th * 1.3, 0.02, red, 0, tY - 0.09, D.td * 0.6);
    bx(0.04, D.th * 0.5, 0.02, red, -0.13, tY + 0.2, D.td * 0.6);
    bx(0.04, D.th * 0.5, 0.02, red, 0.13, tY + 0.2, D.td * 0.6);
    bx(D.tw * 1.2, 0.04, D.td * 1.24, red, 0, tY - 0.1, 0);
    {
        const t = new THREE.Mesh(
            new THREE.PlaneGeometry(0.15, 0.06),
            new THREE.MeshBasicMaterial({
                map: dnTex('tag', 128, 50, (k, w, h) => {
                    k.fillStyle = '#fff';
                    k.fillRect(0, 0, w, h);
                    k.fillStyle = '#b3202a';
                    k.fillRect(0, 0, w, 9);
                    k.fillStyle = '#222';
                    k.font = 'bold 28px sans-serif';
                    k.textAlign = 'center';
                    k.textBaseline = 'middle';
                    k.fillText('店員', w / 2, 31);
                }),
            })
        );
        t.position.set(0.12, tY + 0.1, D.td * 0.6 + 0.013);
        ad.add(t);
    }

    // 顔はプレイヤーと同じ。ピクセルサングラスを掛ける
    applySkinToModel(m, skinPack({ head: SKINS.head.findIndex((q) => q.id === 'pixelglass'), torso: 0, shoes: 0 }));
    m.traverse((o) => {
        o.raycast = () => {};
        o.userData.noMerge = true;
    });
    m.position.set(-16.12, 0, DN_CNT.hz);
    m.rotation.y = Math.PI / 2;
    lobbyGroup.add(m);

    // カウンターの見本と札
    const demo = new THREE.Group();
    demo.position.set(-15.36, 1.0, 11.5);
    lobbyGroup.add(demo);
    const a = dnBuild(29),
        b = dnBuild(30),
        c = dnBuild(31),
        S = { amt: 1, open: 0, act: '', t: 0, foam: 0 };
    a.position.set(0, 0.0675 * 1.3, -0.3);
    b.position.set(0, 0.022, 0.02);
    b.rotation.y = Math.PI / 2;
    c.position.set(0, 0.1, 0.27);
    c.rotation.set(0, Math.PI / 2, 0);
    a.rotation.y = Math.PI / 2;
    for (const q of [a, b, c]) {
        q.scale.setScalar(1.3);
        dnShow(q, S, _dnY);
        demo.add(q);
    }
    const pl = new THREE.Mesh(
        new THREE.PlaneGeometry(0.62, 0.26),
        new THREE.MeshBasicMaterial({
            map: dnTex('board', 620, 260, (k, w, h) => {
                k.fillStyle = '#23180f';
                k.fillRect(0, 0, w, h);
                k.strokeStyle = '#d9a441';
                k.lineWidth = 8;
                k.strokeRect(8, 8, w - 16, h - 16);
                k.textAlign = 'center';
                k.textBaseline = 'middle';
                k.fillStyle = '#ffd98a';
                k.font = 'bold 50px "Hiragino Sans","Noto Sans JP",sans-serif';
                k.fillText('おつまみ・生ビール', w / 2, 62, w - 50);
                k.fillStyle = '#fff';
                k.font = 'bold 34px "Hiragino Sans","Noto Sans JP",sans-serif';
                k.fillText('スーパーウェット / 焼き鳥 / 柿ピー', w / 2, 134, w - 50);
                k.fillStyle = '#e8d3a8';
                k.fillText('1つずつ・おかわりは8分後', w / 2, 200, w - 50);
            }),
            toneMapped: false,
        })
    );
    pl.position.set(-14.938, 0.6, 12.2);
    pl.rotation.y = Math.PI / 2;
    dnFinish(pl);
    lobbyGroup.add(pl);
    return {
        m,
        demo,
        t: 0,
        say: null,
        near: false,
        bow: 9,
        serve: null,
        arm: [
            [0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0],
        ],
        air: {
            onGround: true,
            velocityY: 0,
            justLanded: false,
            sliding: false,
            isRunning: false,
            runHoldTime: 0,
            crouching: false,
            sitting: false,
        },
    };
}

function dnClerkSay(c, text) {
    if (c.say) {
        c.m.remove(c.say.sp);
        c.say.sp.material.map.dispose();
        c.say.sp.material.dispose();
    }
    const sp = saySprite(text, '#d9a441');
    c.m.add(sp);
    c.say = { sp, t: 0 };
}

function dnClerkTick(dt) {
    const p = player.position,
        vis = gameMode === 'lobby' && p.y > -3 && p.y < 13 && p.x < 15 && p.z > -12 && p.z < 23; // 入口の枠越しにも見える。見えない時は hgrCull が飛ばす
    if (!dn.clerk) {
        if (!vis || !lobbySeats.length) return;
        dn.clerk = dnClerkBuild();
    }
    const c = dn.clerk;
    c.m.visible = c.demo.visible = vis;
    if (!vis) {
        c.serve = c.serve && gameMode === 'lobby' ? c.serve : null;
        return;
    }
    const m = c.m,
        d = m.userData,
        dx = p.x - m.position.x,
        dz = p.z - m.position.z,
        D = Math.hypot(dx, dz);
    c.t += dt;
    c.bow += dt;
    updatePlayerWalkAnimation(m, 0, dt, c.air);
    const near = D < 3.1 && p.x > -15.5;
    if (near && !c.near && !c.serve && c.bow > 6) {
        c.bow = 0;
        dnClerkSay(c, 'いらっしゃいませ!');
    }
    c.near = near || (c.near && D < 4.2);
    let want = Math.PI / 2;
    if (D < 6 && p.x > -15.8) want = Math.max(Math.PI / 2 - 0.7, Math.min(Math.PI / 2 + 0.7, Math.atan2(dx, dz)));
    const S = c.serve;
    if (S) want = Math.PI / 2;
    m.rotation.y += Math.atan2(Math.sin(want - m.rotation.y), Math.cos(want - m.rotation.y)) * Math.min(1, dt * 5);
    let lean = 0.02 * Math.sin(c.t * 1.4) + Math.sin(Math.min(1, c.bow / 1.1) * Math.PI) * 0.32,
        L = [-0.32, 0.42, 0, -1.0, 0],
        R = [-0.32, -0.42, 0, -1.0, 0];
    if (S) {
        // 下から出して、カウンターへ置き、手前へ差し出す
        S.t += dt;
        const t = S.t,
            dig = dnS(t, 0, 0.35) * (1 - dnS(t, 0.65, 1.0)),
            put = dnS(t, 0.7, 1.15) * (1 - dnS(t, 1.75, 2.1));
        lean += dig * 0.75 + put * 0.22;
        L = [-0.3 - put * 0.75, 0.25, 0, -0.5 + put * 0.1, 0];
        R = [-0.3 - put * 0.75, -0.25, 0, -0.5 + put * 0.1, 0];
        const g = S.mesh;
        g.visible = t > 0.5;
        const up = dnS(t, 0.5, 1.0),
            out = dnS(t, 0.95, 1.4),
            H = g.userData.H * 0.5 * 1.3 + 0.002;
        g.position.set(
            dnMix(-15.75, DN_CNT.hx, up * 0.45 + out * 0.55),
            dnMix(0.7, 1.0 + H, up) + Math.sin(up * Math.PI) * 0.12,
            DN_CNT.hz
        );
        if (t >= 1.4 && !S.set) {
            S.set = true;
            dnSfx('set');
            dnClerkSay(
                c,
                S.it.alc
                    ? 'スーパーウェット、お待たせしました!'
                    : S.it.id === 'y'
                      ? '焼き鳥、焼きたてです!'
                      : '柿ピー、お待たせしました!'
            );
        }
        if (t >= 1.75) {
            const k = dnS(t, 1.75, 2.05);
            _dnA.set(p.x, p.y + 1.15, p.z);
            g.position.lerp(_dnA, k);
            if (t >= 2.05) {
                lobbyGroup.remove(g);
                c.serve = null;
                c.bow = 0.15;
                if (!dnGet(S.n)) lobbyDrinkToast('両手がふさがっています');
                else {
                    lobbyDrinkToast(S.it.name + ' を受け取りました');
                }
            }
        }
    }
    for (const [i, q] of [
        [0, R],
        [1, L],
    ]) {
        const a = c.arm[i],
            k = 1 - Math.exp(-dt * 10);
        for (let j = 0; j < 5; j++) a[j] += ((j === 1 ? -q[1] : q[j]) - a[j]) * k;
        d.armPivots[i].rotation.set(a[0], a[1], a[2]);
        d.armElbows[i].rotation.set(a[3], 0, 0);
        d.armWrists[i].rotation.set(a[4], 0, 0);
    }
    if (d.upperBody) d.upperBody.rotation.x = lean;
    if (c.say) {
        c.say.t += dt;
        const u = c.say.sp.userData,
            k = Math.min(1, c.say.t / 0.2);
        c.say.sp.visible = true;
        c.say.sp.position.y = 1.85;
        c.say.sp.scale.set(u.w * 0.85 * k, u.h * 0.85 * k, 1);
        c.say.sp.material.opacity = Math.min(1, (3.2 - c.say.t) / 0.4);
        if (c.say.t > 3.2) {
            m.remove(c.say.sp);
            c.say.sp.material.map.dispose();
            c.say.sp.material.dispose();
            c.say = null;
        }
    }
}

function dnAtCounter() {
    const p = player.position,
        Q = DN_CNT;
    return (
        p.y < 0.6 &&
        !lobbySeat.active &&
        p.x > Q.x0 &&
        p.x < Q.x1 &&
        p.z > Q.z0 &&
        p.z < Q.z1 &&
        Math.sin(state.yaw) < -0.35
    );
}

// 商品の写真(3Dの形をそのまま小さく撮る)
const _dnPic = {};
function dnPhoto(n) {
    if (_dnPic[n]) return _dnPic[n];
    const W = 256;
    try {
        if (!dn.ph) {
            const s = new THREE.Scene();
            s.add(new THREE.AmbientLight(0xffffff, 0.75));
            const l = new THREE.DirectionalLight(0xffffff, 0.9);
            l.position.set(0.5, 1, 1);
            s.add(l);
            dn.ph = { s, c: new THREE.PerspectiveCamera(24, 1, 0.01, 5), rt: new THREE.WebGLRenderTarget(W, W) };
            dn.ph.rt.texture.encoding = renderer.outputEncoding;
        }
        const P = dn.ph,
            m = dnBuild(n),
            it = dnItem(n),
            st = {
                amt: 1,
                open: it.kind === 'beer' || it.kind === 'yaki' ? 1 : 0,
                act: '',
                t: 0,
                foam: 0.017,
                side: 1,
            };
        dnShow(m, st, _dnY);
        m.rotation.set(it.kind === 'yaki' ? 0.75 : 0.42, it.kind === 'yaki' ? -0.35 : -0.25, 0);
        P.s.add(m);
        P.c.position.set(0, 0, it.kind === 'yaki' ? 0.76 : it.kind === 'pet' || it.kind === 'glass' ? 0.6 : 0.46);
        P.c.lookAt(0, 0, 0);
        const px = new Uint8Array(W * W * 4),
            old = renderer.getRenderTarget(),
            cc = renderer.getClearColor(new THREE.Color()),
            ca = renderer.getClearAlpha(),
            tm = renderer.toneMapping;
        renderer.toneMapping = THREE.NoToneMapping;
        renderer.setRenderTarget(P.rt);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.render(P.s, P.c);
        renderer.readRenderTargetPixels(P.rt, 0, 0, W, W, px);
        renderer.setRenderTarget(old);
        renderer.setClearColor(cc, ca);
        renderer.toneMapping = tm;
        P.s.remove(m);
        const c = document.createElement('canvas');
        c.width = c.height = W;
        const k = c.getContext('2d'),
            im = k.createImageData(W, W);
        for (let y = 0; y < W; y++) im.data.set(px.subarray((W - 1 - y) * W * 4, (W - y) * W * 4), y * W * 4);
        k.putImageData(im, 0, 0);
        return (_dnPic[n] = c.toDataURL());
    } catch (e) {
        return '';
    }
}

function dnShopUi() {
    if (dn.shop) return dn.shop;
    const ov = (dn.shop = document.createElement('div'));
    ov.id = 'dn-shop';
    ov.innerHTML =
        '<div class="dn-p"><h3><span>食堂のカウンター</span><button type="button" class="dn-x" aria-label="閉じる">×</button></h3><p>同じ物は、買ってから8分後にまた買えます。<b class="g-purse"></b></p><div class="dn-g"></div></div>';
    const g = ov.querySelector('.dn-g');
    DN_SHOP.forEach((it, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'dn-i';
        b.innerHTML = '<img alt=""><b></b><small></small><u>' + gemTag(gemPrice(it)) + '</u><em></em>';
        b.querySelector('b').textContent = it.name;
        b.querySelector('small').textContent = it.desc;
        b.addEventListener('click', (e) => {
            e.stopPropagation();
            dnBuy(i);
        });
        g.appendChild(b);
    });
    ov.addEventListener('click', (e) => {
        if (e.target === ov) lobbyVendClose();
    });
    ov.querySelector('.dn-x').addEventListener('click', lobbyVendClose);
    for (const t of ['mousedown', 'touchstart', 'pointerdown'])
        ov.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
    document.body.appendChild(ov);
    window.addEventListener('keydown', (e) => {
        if (lobbyVendOpen && e.code === 'Escape') lobbyVendClose();
    });
    return ov;
}

function dnShopOpen() {
    if (lobbyVendOpen || gameMode !== 'lobby') return;
    const ov = dnShopUi();
    lobbyVendOpen = true;
    blExitLock();
    for (const k in keys) keys[k] = false;
    state.moveForward = 0;
    state.moveRight = 0;
    ov.querySelectorAll('.dn-i > img').forEach((e, i) => {
        const s = dnPhoto(DN_BASE + i);
        if (s) e.src = s;
    });
    dn.shopT = 0;
    dnShopDraw();
    gemSync();
    ov.classList.add('show');
}

function dnShopDraw() {
    const full = dnFree() < 0;
    dn.shop.querySelectorAll('.dn-i').forEach((b, i) => {
        const l = dnLeft(DN_SHOP[i]),
            s =
                l > 0
                    ? 'あと ' + dnFmt(l)
                    : dn.clerk && dn.clerk.serve
                      ? '用意しています'
                      : full
                        ? '両手がふさがっています'
                        : '買う';
        b.disabled = s !== '買う';
        const e = b.querySelector('em');
        if (e.textContent !== s) e.textContent = s;
    });
}

function dnBuy(i) {
    const it = DN_SHOP[i],
        c = dn.clerk;
    if (!c || c.serve || dnLeft(it) > 0 || dnFree() < 0) return;
    gemPay(gemPrice(it)).then((ok) => {
        if (ok && !c.serve) dnServe(i);
    });
}

function dnServe(i) {
    const it = DN_SHOP[i],
        c = dn.clerk,
        o = dnBought();
    o[it.id] = Math.round(dnNow());
    accLsSet(DN_KEY, JSON.stringify(o));
    try {
        accSaveNow();
    } catch (e) {}
    lobbyVendClose();
    const m = dnBuild(DN_BASE + i);
    m.scale.setScalar(1.3);
    m.rotation.y = Math.PI / 2;
    dnShow(m, { amt: 1, open: 0, act: '', t: 0, foam: 0 }, _dnY);
    m.visible = false;
    lobbyGroup.add(m);
    c.serve = { n: DN_BASE + i, it, mesh: m, t: 0 };
    dnClerkSay(c, 'かしこまりました!');
    lobbyDrinkSfx('buy');
}

// 手元のボタン(右手・左手・たばこ)。空いている所を探して置く
function dnBtn(key, down, up) {
    const b = document.createElement('div');
    b.className = 'dnb';
    b.innerHTML =
        '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27"/><circle class="r" cx="30" cy="30" r="27"/></svg><img alt=""><span></span><kbd>' +
        key +
        '</kbd>';
    let on = false;
    const d = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (on) return;
            on = true;
            b.classList.add('dn');
            down();
        },
        u = (e) => {
            if (!on) return;
            if (e) {
                e.stopPropagation();
                if (e.cancelable) e.preventDefault();
            }
            on = false;
            b.classList.remove('dn');
            up();
        };
    b.addEventListener('touchstart', d, { passive: false });
    b.addEventListener('touchend', u, { passive: false });
    b.addEventListener('touchcancel', u, { passive: false });
    b.addEventListener('mousedown', d);
    window.addEventListener('mouseup', () => u());
    window.addEventListener('blur', () => u());
    b.addEventListener('pointerdown', (e) => e.stopPropagation(), { passive: true });
    b.addEventListener('click', (e) => e.stopPropagation());
    return b;
}

function dnRing(b, v) {
    b.querySelector('.r').style.strokeDashoffset = (169.6 * (1 - v)).toFixed(1);
}

function dnDown(i) {
    dn.hold = i;
    if (!dnUse(i)) dn.hold = -1;
}

function dnUp() {
    dn.hold = -1;
}

function dnDockInit() {
    const D = (dn.dock = document.createElement('div'));
    D.id = 'dn-dock';
    const pill = (dn.pill = document.createElement('button'));
    pill.type = 'button';
    pill.className = 'dn-pill';
    ffaGoBind(pill, () => dnGiveKey());
    for (const t of ['mousedown', 'pointerdown']) pill.addEventListener(t, (e) => e.stopPropagation());
    D.appendChild(pill);
    const row = document.createElement('div');
    row.className = 'dn-row';
    D.appendChild(row);
    dn.b = [null, null];
    for (const i of [1, 0]) {
        const b = (dn.b[i] = dnBtn(i ? 'G' : 'Y', () => dnDown(i), dnUp));
        row.appendChild(b);
    }
    dn.cb = dnBtn('H', cigDown, cigUp);
    dn.cb.classList.add('cig');
    dn.cb.querySelector('img').src =
        'data:image/svg+xml,' +
        encodeURIComponent(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M8 27h9v8H8z" fill="#d99a4e"/><path d="M17 27h20v8H17z" fill="#fff"/><path d="M37 27h4v8h-4z" fill="#ff6a2a"/><path d="M36 22c0-5-5-4-5-8s4-3 4-7M42 22c0-6-5-5-5-9" stroke="#cfd8e3" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>'
        );
    row.appendChild(dn.cb);
    const m = (dn.menu = document.createElement('div'));
    m.id = 'cig-menu';
    for (const t of ['mousedown', 'touchstart', 'pointerdown'])
        m.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
    document.body.appendChild(m);
    document.body.appendChild(D);
    window.addEventListener('pointerdown', () => cigMenu(false));
    D.addEventListener('pointerdown', (e) => e.stopPropagation());
}

// たばこのボタン: 押す=今いちばん使う動き / 長押し=そのほか(火を消す・お裾分け・火をもらう)
function cigActs() {
    const S = cigSt,
        L = [];
    if (S.modeJ === 'take' && !S.brand) L.push(['J', 'もらう', cigJKey]);
    if (S.modeH === 'take') L.push(['H', 'たばこを吸う', cigHKey]);
    else if (S.modeH === 'puff') L.push(['H', '吸う', cigHKey]);
    else if (S.modeH === 'hold') L.push(['H', '口から離す', cigHKey]);
    if (S.modeU) L.push(['U', '火を消す', cigUKey]);
    if (S.modeJ === 'give') L.push(['J', 'お裾分けする', cigJKey]);
    else if (S.modeJ === 'offer') L.unshift(['J', 'お裾分けをやめる', cigJKey]);
    else if (S.modeJ === 'take' && S.brand) L.push(['J', '1本もらう', cigJKey]);
    if (S.modeK) L.push(['K', '火をもらう', cigKKey]);
    return L;
}

function cigDown() {
    clearTimeout(dn.cigT);
    dn.cigLong = false;
    if (dn.menuOn) {
        cigMenu(false);
        dn.cigLong = true;
        return;
    }
    dn.cigT = setTimeout(() => {
        dn.cigLong = true;
        cigMenu(true);
    }, 380);
}

function cigUp() {
    clearTimeout(dn.cigT);
    if (dn.cigLong) return;
    dn.cigLong = true;
    const a = cigActs()[0];
    if (a) a[2]();
}

function cigMenu(on) {
    if (!dn.menu || !!dn.menuOn === !!on) return;
    dn.menuOn = on;
    const m = dn.menu;
    if (!on) {
        m.classList.remove('show');
        return;
    }
    const L = cigActs();
    if (!L.length) {
        dn.menuOn = false;
        return;
    }
    m.textContent = '';
    for (const [k, t, f] of L) {
        const b = document.createElement('button');
        b.type = 'button';
        b.innerHTML = '<kbd></kbd><span></span>';
        b.firstChild.textContent = k;
        b.lastChild.textContent = t;
        ffaGoBind(b, () => {
            cigMenu(false);
            f();
        });
        m.appendChild(b);
    }
    m.classList.add('show');
    clearTimeout(dn.menuT);
    dn.menuT = setTimeout(() => cigMenu(false), 6000);
    const r = dn.cb.getBoundingClientRect(),
        w = m.offsetWidth,
        h = m.offsetHeight;
    m.style.left = Math.max(8, r.left - w - 10) + 'px';
    m.style.top = Math.max(8, Math.min(innerHeight - h - 8, r.bottom - h)) + 'px';
}

function dnPlace() {
    // ほかのボタンと重ならない所を、上から順に試す
    const D = dn.dock,
        mob = isMobileDevice();
    D.classList.toggle('pc', !mob);
    const W = innerWidth,
        H = innerHeight,
        ob = [];
    for (const q of [
        '#jump-btn',
        '#slide-btn',
        '#joystick-base',
        '#chat-panel',
        '#pdi',
        '#hp-bar-wrap',
        '#lobby-bar > *:not(.lobby-bar-spacer)',
        '#view-toggle-btn',
        '#drink-prompt',
        '#seat-prompt',
        '#admin-toasts',
        '#ammo-counter',
        '#fps-hud',
    ])
        for (const e of document.querySelectorAll(q)) {
            const r = e.getBoundingClientRect();
            if (r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden') ob.push(r);
        }
    const j = document.querySelector('#jump-btn'),
        jr = j && j.getBoundingClientRect(),
        jl =
            mob && jr && jr.width
                ? Math.min(jr.left, (document.querySelector('#slide-btn') || j).getBoundingClientRect().left || jr.left)
                : W - 10;
    const T = [];
    for (const col of [1, 0])
        for (const [x, y] of [
            [jl - 12, H - 14],
            [W - 14, H - 14],
            [jl - 12, H - 90],
            [W - 14, H * 0.62],
            [W * 0.5 - 130, H * 0.72],
            [W * 0.62, H * 0.56],
        ])
            T.push([x, y, col]);
    if (!mob) T.sort((a, b) => a[2] - b[2]);
    let best = null,
        bs = 1e9;
    for (const [x, y, col] of T) {
        D.classList.toggle('col', !!col);
        const w = D.offsetWidth,
            h = D.offsetHeight,
            r = { l: x - w, t: y - h, r: x, b: y };
        let s = r.l < 6 || r.t < 6 || r.b > H || r.r > W ? 1e5 : 0;
        for (const o of ob)
            s +=
                Math.max(0, Math.min(r.r + 5, o.right) - Math.max(r.l - 5, o.left)) *
                Math.max(0, Math.min(r.b + 5, o.bottom) - Math.max(r.t - 5, o.top));
        if (s < bs) {
            bs = s;
            best = [x, y, col];
            if (!s) break;
        }
    }
    D.classList.toggle('col', !!best[2]);
    D.style.right = Math.round(W - best[0]) + 'px';
    D.style.bottom = Math.round(H - best[1]) + 'px';
}

function dnDockTick(dt) {
    dn.uiT -= dt;
    const ok = dnCan(),
        ca = ok ? cigActs() : [],
        show = ok && (dn.h[0] || dn.h[1] || dn.near || ca.length);
    if (!dn.dock) {
        if (!show) return;
        dnDockInit();
    }
    if (!show) {
        if (dn.shown) {
            dn.dock.style.display = 'none';
            dn.shown = false;
            dn.hold = -1;
            cigMenu(false);
        }
        return;
    }
    for (let i = 0; i < 2; i++) {
        const s = dn.h[i];
        if (s) dnRing(dn.b[i], s.amt);
    }
    if (ca.length)
        dnRing(dn.cb, cigSt.phase === 'none' ? (cigSt.brand ? cigSt.left / cigSt.brand.count : 0) : 1 - cigSt.burn);
    if (dn.uiT > 0 && dn.shown) return;
    dn.uiT = 0.4;
    const mob = isMobileDevice();
    dn.dock.classList.toggle('pc', !mob);
    for (let i = 0; i < 2; i++) {
        const b = dn.b[i],
            s = dn.h[i];
        b.style.display = s ? '' : 'none';
        if (!s) continue;
        const src = dnPhoto(s.n),
            im = b.querySelector('img');
        if (im.src !== src) im.src = src;
        const f = dnFood(s.it),
            bin = s.amt <= 0 && dnBinNow();
        b.querySelector('span').textContent =
            s.act === 'give'
                ? 'やめる'
                : !s.open
                  ? '開ける'
                  : s.amt <= 0
                    ? bin
                        ? '捨てる'
                        : '空'
                    : f
                      ? '食べる'
                      : '飲む';
    }
    dn.cb.style.display = ca.length ? '' : 'none';
    if (ca.length) {
        dn.cb.querySelector('span').textContent =
            { たばこを吸う: '1本出す', 口から離す: '離す', お裾分けをやめる: 'やめる' }[ca[0][1]] || ca[0][1];
        dn.cb.classList.toggle('more', ca.length > 1);
        dn.cb.classList.toggle('hot', cigSt.phase === 'puff' && cigSt.lung >= CIG_LUNG_WARN);
    }
    const g = dn.near,
        gi = dn.h.find((s) => s && s.act === 'give'),
        any = dn.giveTo && dn.h.some((s) => s && !s.act && s.amt > 0),
        t = g
            ? dnItem(g.n).name + 'をもらう'
            : gi
              ? '差し出すのをやめる'
              : any
                ? cigPeerName(dn.giveTo) + 'さんに渡す'
                : '';
    dn.pill.style.display = t ? 'block' : 'none';
    if (t) dn.pill.textContent = t + (mob ? '' : ' [N]');
    dn.pill.classList.toggle('get', !!g);
    dn.dock.style.display = 'flex';
    dn.shown = true;
    dnPlace();
}

function dnPeers() {
    // 近くで差し出している人・渡せる人
    dn.near = null;
    dn.giveTo = null;
    if (!dnCan()) return;
    const g = cigPeers(CIG_SHARE_RANGE, null);
    if (g && !cigSt.offer) dn.giveTo = g;
    const p = player.position;
    let bd = CIG_SHARE_RANGE;
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (!e || !e.mesh || e.tvData || e.remoteGameMode !== 'lobby' || !e.mesh.visible || !e.act2) continue;
        const d = e.mesh.position.distanceTo(p);
        if (d >= bd) continue;
        for (let i = 0; i < 2; i++) {
            const c = (e.act2 >> (i * 12)) & 4095;
            if (((c >> 6) & 3) === 3 && dnItem(c & 31)) {
                bd = d;
                dn.near = { id, h: i, n: c & 31 };
            }
        }
    }
}

function updateLobbyDrink(delta) {
    if (dn.toastT > 0 && (dn.toastT -= delta) <= 0) dn.toast.style.opacity = '0';
    dnClerkTick(delta);
    if (gameMode !== 'lobby' || pvp.isDown || isLoadoutScreenOpen()) {
        lobbyDrinkPrompt('', '');
        if (lobbyVendOpen) lobbyVendClose();
        dnDockTick(delta);
        return;
    }
    if (lobbyVendOpen) {
        state.moveForward = 0;
        state.moveRight = 0;
        lobbyDrinkPrompt('', '');
        dnDockTick(delta);
        if (dn.shop && dn.shop.classList.contains('show') && (dn.shopT -= delta) <= 0) {
            dn.shopT = 0.25;
            dnShopDraw();
        }
        return;
    }
    if ((cigSt.phase !== 'none' || cigSt.offer) && dn.h[0] && !dn.h[1]) {
        dn.h[1] = dn.h[0];
        dn.h[0] = null;
        dn.uiT = 0;
    } // たばこは右手で持つので、飲み物を左手へ
    dnTick(delta);
    dnPeers();
    const p = player.position;
    let m = '',
        h = '';
    const bin = (dn.h[0] || dn.h[1]) && !dnBusy() ? dnBinNow() : null;
    if (bin && dn.h.some((s) => s && s.open && s.amt <= 0)) {
        m = 'trash';
        h = '<b>E</b> ゴミを捨てる';
    } else if (dnAtCounter()) {
        m = 'clerk';
        h = '<b>E</b> 店員に注文する';
    } else if (roofVendNear(p) || trnVendNear(p)) {
        m = 'vend';
        h = '<b>E</b> 自販機で飲み物を買う';
    } else if (cokuNear(p)) {
        m = 'vend';
        h = '<b>E</b> コクコラーの自販機で買う';
    } else if (lobbyVend.fx !== 0 && p.y < 0.6) {
        const dx = p.x - lobbyVend.fx,
            dz = p.z - lobbyVend.z;
        if (dx > -0.2 && Math.hypot(dx - 0.5, dz) < LOBBY_VEND_RANGE) {
            m = 'vend';
            h = '<b>E</b> 自販機で飲み物を買う';
        }
    }
    if (m === 'vend' && dnFree() < 0) m = h = '';
    if (!m && bin && dn.h.some((s) => s && s.open)) {
        m = 'trash';
        h = '<b>E</b> 残りごと捨てる';
    }
    if (lobbySeat.active) m = h = '';
    lobbyDrinkPrompt(m, h);
    dnDockTick(delta);
}

function lobbyDrinkEKey() {
    if (gameMode !== 'lobby' || lobbyVendOpen || isLoadoutScreenOpen() || (typeof finUi !== 'undefined' && finUi.open))
        return false;
    if (dn.modeE === 'vend') {
        lobbyVendOpenUi();
        return true;
    }
    if (dn.modeE === 'clerk') {
        dnShopOpen();
        return true;
    }
    if (dn.modeE === 'trash') return dnTossKey();
    return false;
}

function lobbyDrinkPrompt(mode, html) {
    dn.modeE = mode;
    let el = dn.pe;
    if (!el) {
        if (!mode) return;
        el = dn.pe = document.createElement('div');
        el.id = 'drink-prompt';
        const fire = (e) => {
            e.preventDefault();
            e.stopPropagation();
            lobbyDrinkEKey();
        };
        el.addEventListener('click', fire);
        el.addEventListener('touchend', fire, { passive: false });
        for (const t of ['mousedown', 'touchstart', 'pointerdown'])
            el.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
        document.body.appendChild(el);
    }
    if (!mode) {
        if (el._html !== '') {
            el.style.display = 'none';
            el._html = '';
        }
        return;
    }
    if (el._html !== html) {
        el.innerHTML = html;
        el._html = html;
    }
    el.style.display = 'block';
}
window.addEventListener('keydown', (e) => {
    if (e.repeat || isChatTyping() || gameMode !== 'lobby' || e.ctrlKey || e.metaKey) return;
    const c = e.code;
    if (c === 'KeyG' || c === 'KeyY') {
        const i = c === 'KeyG' ? (dn.h[1] ? 1 : 0) : 0;
        if (dn.h[i] && dnCan()) {
            e.preventDefault();
            dnDown(i);
        }
    } else if (c === 'KeyN') {
        if (dnGiveKey()) e.preventDefault();
    } else if (c === 'KeyH') {
        if (dnCan() && cigActs().length) {
            e.preventDefault();
            cigDown();
        }
    } else cigMenu(false);
});
window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyG' || e.code === 'KeyY') dnUp();
    else if (e.code === 'KeyH' && dn.dock) cigUp();
});
