function arkGate(g) {
    const L = ARK_ROOM[1].lamps(),
        A = ARK_ROOM[1].amb;
    ark.gate.leaf = [-1, 1].map((s) => {
        const m = arkCap(
            () => {
                const S = { seg: 0.9 },
                    B = (a, y0, z0, b, y1, z1, c, o) => arkB(s * a, y0, z0, s * b, y1, z1, c, o || S);
                B(0.02, 0, 92.5, 2.6, 5.2, 93.1, 0x4a4843);
                B(0.02, 0, 92.38, 0.26, 5.2, 92.5, AKC.or);
                B(0.5, 0.35, 92.4, 2.35, 2.2, 92.5, 0x5d5a53);
                B(0.5, 2.9, 92.4, 2.35, 4.8, 92.5, 0x5d5a53);
                B(0.3, 2.35, 92.36, 2.6, 2.75, 92.5, AKC.orD);
                for (let i = 0; i < 6; i++)
                    B(
                        -0.12 + 0,
                        0.2 + i * 0.86 + (s > 0 ? 0.43 : 0),
                        92.6,
                        0.03,
                        0.6 + i * 0.86 + (s > 0 ? 0.43 : 0),
                        93.0,
                        0x36342f
                    );
                for (const [a, y] of [
                    [0.7, 0.55],
                    [2.15, 0.55],
                    [0.7, 2.0],
                    [2.15, 2.0],
                    [0.7, 3.1],
                    [2.15, 3.1],
                    [0.7, 4.6],
                    [2.15, 4.6],
                ])
                    dpTube([AK.x + s * a, AK.y1 + y, 92.4], [AK.x + s * a, AK.y1 + y, 92.35], 0.06, 0.05, AKC.steel, 8);
                B(0.5, 0.35, 93.1, 2.35, 4.8, 93.2, 0x5d5a53);
            },
            L,
            A
        );
        lobbyGroup.add(m);
        m.userData.s = s;
        return m;
    });
}
function arkWindow(g) {
    const t = hqTex(1024, 512, (k, W, H) => {
        const D = k.createImageData(W, H);
        for (let y = 0; y < H; y++)
            for (let x = 0; x < W; x++) {
                const u = (x / W) * 9,
                    v = (y / H) * 6;
                let n = 0,
                    a = 0.5,
                    f = 1;
                for (let o = 0; o < 5; o++) {
                    n += a * arkNoise(u * f + 9, v * f * 1.5 + o * 3, 4.2);
                    a *= 0.5;
                    f *= 2.03;
                }
                const h = 1 - y / H,
                    c = Math.pow(Math.max(0, n * 1.5 - 0.22), 1.5),
                    g2 = Math.exp(-Math.pow((x / W - 0.5) * 2.4, 2) - Math.pow((h - 0.4) * 2.6, 2)),
                    i = (y * W + x) * 4;
                D.data[i] = 255 * Math.min(1, 0.03 + c * 0.24 + g2 * (0.18 + 0.36 * c));
                D.data[i + 1] = 255 * Math.min(1, 0.06 + c * 0.38 + g2 * (0.3 + 0.48 * c));
                D.data[i + 2] = 255 * Math.min(1, 0.11 + c * 0.55 + g2 * (0.42 + 0.6 * c));
                D.data[i + 3] = 255;
            }
        k.putImageData(D, 0, 0);
        const B = 'rgb(9,13,19)';
        k.fillStyle = B;
        k.beginPath();
        k.moveTo(0, H);
        for (let x = 0; x <= W; x += 8)
            k.lineTo(x, H * (0.86 - 0.1 * arkNoise(x * 0.011, 3, 8) - 0.05 * arkNoise(x * 0.05, 1, 2)));
        k.lineTo(W, H);
        k.fill();
        const tower = (x, b, h, w) => {
            k.strokeStyle = B;
            k.lineWidth = Math.max(1.4, w * 0.06);
            const n = 13,
                P = (i, s) => {
                    const q = i / n;
                    return [x + s * w * (0.5 - 0.42 * Math.pow(q, 0.7)), b - h * q];
                };
            k.beginPath();
            for (let i = 0; i < n; i++)
                for (const s of [-1, 1]) {
                    k.moveTo(...P(i, s));
                    k.lineTo(...P(i + 1, s));
                    k.moveTo(...P(i, s));
                    k.lineTo(...P(i + 1, -s));
                    k.moveTo(...P(i, -1));
                    k.lineTo(...P(i, 1));
                }
            k.moveTo(x, b - h);
            k.lineTo(x, b - h * 1.16);
            for (const q of [0.72, 0.86]) {
                k.moveTo(x - w * 0.6, b - h * q);
                k.lineTo(x + w * 0.6, b - h * q);
            }
            k.stroke();
            k.fillStyle = '#ff5a3a';
            for (const q of [1.16, 0.72]) {
                k.beginPath();
                k.arc(x, b - h * q, w * 0.05 + 1.5, 0, 7);
                k.fill();
            }
        };
        tower(W * 0.5, H * 0.84, H * 0.56, 74);
        tower(W * 0.33, H * 0.82, H * 0.26, 34);
        tower(W * 0.69, H * 0.82, H * 0.32, 42);
    });
    const pos = [],
        uv = [],
        idx = [],
        N = 28,
        M = 1.36;
    for (let i = 0; i <= N; i++)
        for (let j = 0; j < 2; j++) {
            const a = -M + (2 * M * i) / N;
            pos.push(AK.x + Math.sin(a) * 18.6, AK.y1 - 5 + j * 18, 110 + Math.cos(a) * 18.6);
            uv.push(1 - i / N, j);
        }
    for (let i = 0; i < N; i++) {
        const q = i * 2;
        idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    G.setIndex(idx);
    ark.win = hqMat({ map: t, side: THREE.DoubleSide, fog: false });
    hqAdd(g, G, ark.win, 0, 0, 0).frustumCulled = false;
}
function arkHolo(g) {
    const L = [],
        B = (x0, y0, z0, x1, y1, z1) => {
            const c = [
                [x0, y0, z0],
                [x1, y0, z0],
                [x1, y0, z1],
                [x0, y0, z1],
                [x0, y1, z0],
                [x1, y1, z0],
                [x1, y1, z1],
                [x0, y1, z1],
            ];
            for (const [a, b] of [
                [0, 1],
                [1, 2],
                [2, 3],
                [3, 0],
                [4, 5],
                [5, 6],
                [6, 7],
                [7, 4],
                [0, 4],
                [1, 5],
                [2, 6],
                [3, 7],
            ])
                L.push(...c[a], ...c[b]);
        };
    B(-0.45, 0.88, -0.35, 0.35, 1.12, 0.35);
    B(-0.45, 1.12, -0.35, 0.35, 1.2, 0.35);
    B(-0.1, 0.62, -0.3, 0.75, 0.74, 0.3);
    B(0.15, 0.1, 0.28, 0.2, 0.62, 0.34);
    B(0.12, 0.06, 0.36, 0.24, 0.12, 0.66);
    B(-0.1, 0.04, 0.6, 0.46, 0.3, 0.95);
    B(-0.62, 0.06, 0.66, -0.12, 0.16, 0.95);
    B(0.48, 0.06, 0.66, 0.95, 0.14, 0.95);
    B(-0.15, 0.74, 0.02, -0.1, 0.88, 0.07);
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(L, 3));
    const m = (ark.holo = new THREE.LineSegments(
        G,
        new THREE.LineBasicMaterial({
            color: 0x5fe0ff,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
        })
    ));
    m.position.set(AK.x - 31.5, AK.y1 + 0.98, 104);
    m.userData.noMerge = true;
    m.raycast = () => {};
    g.add(m);
}
function arkHaloMesh(list) {
    const pos = [],
        off = [],
        col = [],
        idx = [];
    list.forEach((h, i) => {
        for (const [a, b] of [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
        ]) {
            pos.push(h[0], h[1], h[2]);
            off.push(a, b, h[3] / 2);
            col.push(...h[4]);
        }
        const n = i * 4;
        idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute('off', new THREE.Float32BufferAttribute(off, 3));
    G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    G.setIndex(idx);
    const M =
        ark.haloMat ||
        (ark.haloMat = new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { k: { value: 1 } },
            vertexShader:
                'attribute vec3 off; attribute vec3 color; varying vec2 u; varying vec3 c; void main() { u = off.xy; c = color; vec4 m = modelViewMatrix * vec4(position, 1.0); float d = max(0.01, length(m.xyz)), n = min(0.45, off.z * 0.35 / d); c *= smoothstep(0.15, 0.9, d / off.z); m.xyz *= 1.0 - n; m.xy += off.xy * off.z * (1.0 - n); gl_Position = projectionMatrix * m; }',
            fragmentShader:
                'uniform float k; varying vec2 u; varying vec3 c; void main() { float a = max(0.0, 1.0 - length(u)); gl_FragColor = vec4(c * a * a * k, 1.0); }',
        }));
    const m = new THREE.Mesh(G, M);
    m.frustumCulled = false;
    m.renderOrder = 4;
    m.userData.noMerge = true;
    m.raycast = () => {};
    return m;
}
function arkPaneMesh(list) {
    const pos = [],
        uv = [],
        idx = [];
    list.forEach(([c, i], n) => {
        const u = (i % 4) / 4,
            v = 1 - ((i >> 2) + 1) / 2,
            q = [
                [0.004, 0.006],
                [0.246, 0.006],
                [0.246, 0.494],
                [0.004, 0.494],
            ];
        c.forEach((p, j) => {
            pos.push(...p);
            uv.push(u + q[j][0], v + q[j][1]);
        });
        const b = n * 4;
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    G.setIndex(idx);
    const m = new THREE.Mesh(G, arkScreen().mat);
    m.userData.noMerge = true;
    m.raycast = () => {};
    return m;
}
