// ---- マップの絵をロビーに合わせる ----
const MAP_STYLE = [
    [duelArenaGroup, 0, 'classic'],
    [duelForestGroup, null, 'forest', 0.4],
    [duelConstructionGroup, 0, 'construction'],
    [duelDockGroup, 0, 'dock', 0.5],
    [duelStationGroup, null, 'station', 0.5],
    [duelGroundMapGroup, 0, 'ground'],
    [duelBridgeGroup, 0, 'bridge'],
    [duelSplashGroup, 0, 'splash', 0.35],
    [arenaGroup, 0, 'range'],
]; // [まとまり, 床の高さ(平らな所だけ), 空, 色を寄せる強さ]
// 灰色と黒を、ロビーの色(紺→青い鉄骨→ラベンダーの灰→白)へ寄せる。はっきり色の付いた物は変えない
const MAP_RAMP = [
    [0, 0x1b2540],
    [0.22, 0x3b5486],
    [0.42, 0x6681ae],
    [0.62, 0xa3a7bb],
    [0.82, 0xcfcdd9],
    [1, 0xe6e4ec],
].map((q) => [q[0], new THREE.Color(q[1])]);
function mapStyleColor(c, amt) {
    const hi = Math.max(c.r, c.g, c.b),
        lo = Math.min(c.r, c.g, c.b),
        sat = Math.max(hi - lo, c.r > c.b ? ((hi - lo) / Math.max(hi, 0.05)) * 0.6 : 0),
        L = (hi + lo) / 2; // 暗い茶色(木の幹)は色付きとして扱う
    const k = 1 - Math.min(1, Math.max(0, (sat - 0.1) / 0.12));
    if (k <= 0) return false;
    let i = 0;
    while (i < MAP_RAMP.length - 2 && L > MAP_RAMP[i + 1][0]) i++;
    const a = MAP_RAMP[i],
        b = MAP_RAMP[i + 1];
    c.lerp(new THREE.Color().copy(a[1]).lerp(b[1], Math.min(1, (L - a[0]) / (b[0] - a[0]))), k * amt);
    return true;
}
function mapStyleRecolor(root, amt) {
    // 材質はほかと共有している事があるので、写しを作って差し替える
    const done = new Map(),
        one = (m) => {
            if (
                !m ||
                !m.color ||
                !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) ||
                m.transparent ||
                m.vertexColors ||
                m.map ||
                (m.emissive && m.emissive.getHex())
            )
                return m;
            if (!done.has(m)) {
                const c = m.color.clone();
                if (!mapStyleColor(c, amt)) done.set(m, m);
                else {
                    const n = m.clone();
                    n.color.copy(c);
                    done.set(m, n);
                }
            }
            return done.get(m);
        };
    root.traverse((o) => {
        if (o.isMesh && o.material) o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
}
// 仕上げ: 壁の下をふわっと暗く、暗い所にラベンダーを足す(ロビーの頂点色の焼き込みと同じ見え方を、描く時に計算する)
function mapStyleShade(root, base) {
    const f = (sh) => {
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nvarying float vBlY;')
            .replace(
                '#include <fog_vertex>',
                '#include <fog_vertex>\n#ifdef USE_INSTANCING\nvBlY = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;\n#else\nvBlY = (modelMatrix * vec4(transformed, 1.0)).y;\n#endif'
            );
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vBlY;')
            .replace(
                '#include <tonemapping_fragment>',
                `
{ vec3 c = gl_FragColor.rgb; float L = dot(c, vec3(0.3, 0.59, 0.11));
#ifdef BL_FOOT
float up = dot(normal, viewMatrix[1].xyz);
if (vBlY > -0.2 && abs(up) < 0.6) { float k = max(0.0, 1.0 - max(0.0, vBlY) * 0.42); c *= 1.0 - 0.24 * k * k * k + 0.05 * smoothstep(1.0, 4.0, vBlY); }
#endif
float s = 1.0 - smoothstep(0.1, 0.7, L); c = c * mix(vec3(1.0), vec3(0.97, 0.98, 1.06), s) + vec3(0.022, 0.024, 0.042) * s; c = max(vec3(0.0), mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 1.0 + 0.22 * smoothstep(0.12, 0.32, max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)))));
c = min(c, 0.80 + (c - 0.80) * 0.45);   // 白い床が飛ばないように、明るい所だけなだらかに
gl_FragColor.rgb = c; }
#include <tonemapping_fragment>`
            );
    };
    const seen = new Set();
    root.traverse((o) => {
        if (o.isMesh && o.material)
            for (const m of [].concat(o.material)) {
                if (
                    !m ||
                    seen.has(m) ||
                    !(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) ||
                    m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile
                )
                    continue;
                seen.add(m);
                m.onBeforeCompile = f;
                if (base === 0 && !m.isMeshLambertMaterial) m.defines = Object.assign({}, m.defines, { BL_FOOT: '' });
                m.needsUpdate = true;
            }
    });
}
function mapStyleSky(root, key) {
    const old = [];
    root.traverse((o) => {
        if (
            o.isMesh &&
            o.material &&
            o.material.side === THREE.BackSide &&
            o.material.vertexColors &&
            o.material.fog === false
        )
            old.push(o);
    });
    for (const o of old) {
        o.parent.remove(o);
        o.geometry.dispose();
    }
    if (key === 'bridge')
        for (const o of bridgeDecorGroup.children.filter((o) => o.isSprite && o.scale.x >= 90))
            bridgeDecorGroup.remove(o); // 前の白い丸雲は、朝焼けの空と合わないので外す
    if (key === 'station')
        for (const o of stationDecorGroup.children.filter((o) => o.isSprite && o.scale.x === 90))
            stationDecorGroup.remove(o); // 前の太陽の絵
    // 浮き島の下の雲海は残して、空の色に合わせる。水平線より上に出ていた前の雲の絵は外す
    if (key === 'classic' || key === 'range')
        for (const o of root.children.filter((o) => o.isSprite && o.scale.x >= 60)) {
            if (o.position.y + o.scale.y * 0.4 > 2) root.remove(o);
            else if (SKY.sea.indexOf(o.material) < 0) SKY.sea.push(o.material);
        }
    root.add(skyDome(key));
}
if (LOBBY_HANGAR)
    for (const [g, , key, amt] of MAP_STYLE) {
        mapStyleRecolor(g, amt || 0.8);
        mapStyleSky(g, key);
    }

mergeStaticMeshes(duelForestGroup, {
    cell: 14,
    label: 'フォレスト',
    bakeColors: true,
    targetOf: (o) => (o.parent === forestDecorGroup ? forestDecorGroup : duelForestGroup),
});

mergeStaticMeshes(duelConstructionGroup, {
    cell: 30,
    label: '建設現場',
    bakeColors: true,
    targetOf: (o) => (o.parent === constructionDecorGroup ? constructionDecorGroup : duelConstructionGroup),
});

mergeStaticMeshes(arenaGroup, {
    cell: 20,
    label: '射撃場',
    filter: (o) => o.userData.gridBlock,
    layerOf: rangeLayerOf,
});
mergeStaticMeshes(duelArenaGroup, { cell: 20, label: 'アリーナ', filter: (o) => o.userData.gridBlock });

mergeStaticMeshes(duelBridgeGroup, {
    cell: 60,
    label: 'ブリッジ',
    bakeColors: true,
    targetOf: (o) => (o.parent === bridgeDecorGroup ? bridgeDecorGroup : duelBridgeGroup),
});
mergeStaticMeshes(duelSplashGroup, {
    cell: 24,
    label: 'スプラッシュ',
    bakeColors: true,
    targetOf: (o) => (o.parent === splashDecorGroup ? splashDecorGroup : duelSplashGroup),
    cellOf: (o) => (o.parent === splashDecorGroup ? 100000 : 0),
});
mergeStaticMeshes(duelGroundMapGroup, {
    cell: 45,
    label: 'バトルグラウンド',
    bakeColors: true,
    targetOf: (o) => (o.parent === groundDecorGroup ? groundDecorGroup : duelGroundMapGroup),
});
mergeStaticMeshes(duelStationGroup, {
    cell: 30,
    label: 'ステーション',
    bakeColors: true,
    targetOf: (o) => (o.parent === stationDecorGroup ? stationDecorGroup : duelStationGroup),
});
mergeStaticMeshes(duelDockGroup, {
    cell: 40,
    label: 'ドック',
    bakeColors: true,
    targetOf: (o) => (o.parent === dockDecorGroup ? dockDecorGroup : duelDockGroup),
    cellOf: (o) => (o.userData.farScenery ? 100000 : 0),
});
if (LOBBY_HANGAR) for (const [g, base] of MAP_STYLE) mapStyleShade(g, base);
