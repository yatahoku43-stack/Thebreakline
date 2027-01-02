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
