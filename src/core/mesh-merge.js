function lobbyMaterialSignature(m, quant, allowTransparent) {
    if (
        !m ||
        Array.isArray(m) ||
        (m.transparent && !allowTransparent) ||
        m.blending !== THREE.NormalBlending ||
        m.onBeforeCompile.toString() !== THREE.Material.prototype.onBeforeCompile.toString()
    )
        return null;
    const hex = (c) => (c && c.isColor ? c.getHexString() : '');
    const tex = (t) => (t ? t.uuid : '');

    const rg = quant && m.roughness !== undefined ? Math.round(m.roughness * 10) / 10 : m.roughness;
    const mt = quant && m.metalness !== undefined ? Math.round(m.metalness * 5) / 5 : m.metalness;
    return [
        m.type,
        hex(m.color),
        hex(m.emissive),
        m.emissiveIntensity,
        rg,
        mt,
        m.shininess,
        hex(m.specular),
        tex(m.map),
        tex(m.emissiveMap),
        tex(m.normalMap),
        tex(m.roughnessMap),
        tex(m.metalnessMap),
        tex(m.envMap),
        tex(m.alphaMap),
        tex(m.aoMap),
        m.side,
        m.flatShading,
        m.vertexColors,
        m.fog,
        m.depthWrite,
        m.depthTest,
        m.alphaTest,
        m.wireframe,
        m.toneMapped,
        m.opacity,
    ].join('|');
}

function splitMultiMaterialFaces(root, filter) {
    const list = [];
    root.traverse((o) => {
        if (!o.isMesh || !Array.isArray(o.material) || (o.userData && o.userData.noMerge)) return;
        if (filter && !filter(o)) return;
        const g = o.geometry;
        if (!g || !g.index || !g.groups || !g.groups.length) return;
        list.push(o);
    });
    for (const o of list) {
        const g = o.geometry,
            idx = g.index.array;

        const isPlain = (m) =>
            m && !m.map && !m.emissiveMap && !m.alphaMap && !m.transparent && !(m.userData && m.userData.dynamicFace);
        const plainGroups = g.groups.filter((gr) => isPlain(o.material[gr.materialIndex]));
        if (!plainGroups.length) continue;
        const keepGroups = g.groups.filter((gr) => !isPlain(o.material[gr.materialIndex]));

        const subGeo = (groups) => {
            const ng = new THREE.BufferGeometry();
            for (const n in g.attributes) ng.setAttribute(n, g.attributes[n]);
            const arr = [];
            for (const gr of groups) for (let i = gr.start; i < gr.start + gr.count; i++) arr.push(idx[i]);
            ng.setIndex(arr);
            return ng;
        };

        const byMat = new Map();
        for (const gr of plainGroups) {
            const m = o.material[gr.materialIndex];
            if (!byMat.has(m)) byMat.set(m, []);
            byMat.get(m).push(gr);
        }
        for (const [m, groups] of byMat) {
            const part = new THREE.Mesh(subGeo(groups), m);
            part.position.copy(o.position);
            part.quaternion.copy(o.quaternion);
            part.scale.copy(o.scale);
            part.castShadow = o.castShadow;
            part.receiveShadow = o.receiveShadow;
            o.parent.add(part);
        }

        if (keepGroups.length) {
            const ng = subGeo(keepGroups);
            let start = 0;
            for (const gr of keepGroups) {
                ng.addGroup(start, gr.count, gr.materialIndex);
                start += gr.count;
            }
            o.geometry = ng;
        } else {
            o.parent.remove(o);
        }
    }
}

function mergeStaticMeshes(root, opts) {
    hiddenMatrixSkipPaused++;
    try {
        mergeStaticMeshesImpl(root, opts);
    } finally {
        hiddenMatrixSkipPaused--;
    }
}

function mergeStaticMeshesImpl(root, opts) {
    const CELL = opts.cell;
    const targetOf = opts.targetOf || (() => root);
    if (opts.splitMulti) splitMultiMaterialFaces(root, opts.filter);
    root.updateMatrixWorld(true);
    const buckets = new Map();
    const targetInv = new Map();
    const isChainVisible = (o) => {
        for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return false;
        return true;
    };
    root.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || (o.userData && o.userData.noMerge)) return;
        if (opts.filter && !opts.filter(o)) return;
        if (!isChainVisible(o)) return;
        const geo = o.geometry;
        if (!geo || !geo.isBufferGeometry || !geo.attributes.position || geo.morphAttributes.position) return;
        let sig = lobbyMaterialSignature(o.material, opts.quantize, opts.allowTransparent);
        if (!sig) return;

        const bake = !!(opts.bakeColors && o.material.color && o.material.color.isColor);
        if (bake)
            sig = 'bake|' + sig.replace(o.material.color.getHexString(), '') + '|' + (o.material.vertexColors ? 1 : 0);
        const target = targetOf(o);
        // targetごとに1回だけ更新
        let inv = targetInv.get(target);
        if (!inv) {
            target.updateMatrixWorld(true);
            inv = new THREE.Matrix4().copy(target.matrixWorld).invert();
            targetInv.set(target, inv);
        }
        const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        if (m.determinant() <= 0) return;
        const center = new THREE.Vector3().setFromMatrixPosition(m);
        let attrNames = Object.keys(geo.attributes).filter((n) => !bake || n !== 'color');
        if (bake) attrNames.push('color');
        const attrs = attrNames.sort().join(',');
        const cell = opts.cellOf ? opts.cellOf(o) || CELL : CELL;
        const layer = opts.layerOf ? opts.layerOf(o) || '' : '';
        const key =
            target.uuid +
            '#' +
            sig +
            '#' +
            attrs +
            '#' +
            (o.castShadow ? 1 : 0) +
            (o.receiveShadow ? 1 : 0) +
            '#' +
            cell +
            '#' +
            Math.floor(center.x / cell) +
            ',' +
            Math.floor(center.z / cell) +
            '#L' +
            layer;
        if (!buckets.has(key))
            buckets.set(key, {
                target,
                material: o.material,
                cast: o.castShadow,
                recv: o.receiveShadow,
                bake,
                names: attrNames,
                items: [],
                layer,
            });
        buckets.get(key).items.push({ mesh: o, matrix: m });
    });
    let before = 0,
        after = 0;
    let groups = [...buckets.values()];
    if (opts.splitOf)
        groups = [].concat(
            ...groups.map((b) => {
                if (b.items.length < 2) return [b];
                const by = new Map();
                for (const it of b.items) {
                    const k = opts.splitOf(it.mesh);
                    if (!by.has(k)) by.set(k, []);
                    by.get(k).push(it);
                }
                return [...by.values()].map((items) => Object.assign({}, b, { items, force: true }));
            })
        );
    for (const b of groups) {
        if (b.items.length < 2 && !b.force) continue;
        const names = b.names;
        const out = {};
        for (const n of names) out[n] = [];
        const index = [];
        let vbase = 0;
        const nm = new THREE.Matrix3(),
            v = new THREE.Vector3();
        for (const it of b.items) {
            const g = it.mesh.geometry;
            const mat = it.mesh.material;
            nm.getNormalMatrix(it.matrix);
            const cnt = g.attributes.position.count;
            for (const n of names) {
                const a = g.attributes[n];
                if (b.bake && n === 'color') {
                    const c = mat.color,
                        useV = mat.vertexColors && a;
                    for (let i = 0; i < cnt; i++) {
                        out[n].push(
                            c.r * (useV ? a.getX(i) : 1),
                            c.g * (useV ? a.getY(i) : 1),
                            c.b * (useV ? a.getZ(i) : 1)
                        );
                    }
                    continue;
                }
                for (let i = 0; i < cnt; i++) {
                    if (n === 'position') {
                        v.fromBufferAttribute(a, i).applyMatrix4(it.matrix);
                        out[n].push(v.x, v.y, v.z);
                    } else if (n === 'normal') {
                        v.fromBufferAttribute(a, i).applyMatrix3(nm).normalize();
                        out[n].push(v.x, v.y, v.z);
                    } else {
                        for (let k = 0; k < a.itemSize; k++) out[n].push(a.array[i * a.itemSize + k]);
                    }
                }
            }
            if (g.index) {
                for (let i = 0; i < g.index.count; i++) index.push(g.index.getX(i) + vbase);
            } else {
                for (let i = 0; i < cnt; i++) index.push(i + vbase);
            }
            vbase += cnt;
        }
        const merged = new THREE.BufferGeometry();
        for (const n of names) {
            const size = b.bake && n === 'color' ? 3 : b.items[0].mesh.geometry.attributes[n].itemSize;
            merged.setAttribute(n, new THREE.Float32BufferAttribute(out[n], size));
        }
        merged.setIndex(index);
        merged.computeBoundingSphere();
        merged.computeBoundingBox();

        const material = b.material.clone();
        if (b.bake) {
            material.color.setRGB(1, 1, 1);
            material.vertexColors = true;
        }
        const mesh = new THREE.Mesh(merged, material);
        mesh.castShadow = b.cast;
        mesh.receiveShadow = b.recv;
        mesh.userData.mergedStatic = true;
        if (b.layer) mesh.userData.mergedLayer = b.layer;
        b.target.add(mesh);
        for (const it of b.items) {
            it.mesh.parent.remove(it.mesh);
            it.mesh.geometry.dispose();
        }
        before += b.items.length;
        after++;
    }
    if (!opts.quiet)
        console.log('[' + opts.label + '軽量化] 動かない部品 ' + before + ' 個を ' + after + ' 個にまとめました');
}

if (NEW_LOBBY && !LOBBY_HANGAR) {
    try {
        lobbyBuildNewNpcs();
    } catch (e) {
        console.error('[新ロビー] 人の置物', e);
    }
}
mergeStaticMeshes(lobbyGroup, {
    cell: 60,
    splitOf: hgrRoomOf,
    label: 'ロビー',
    bakeColors: true,
    splitMulti: true,
    quantize: true,
});
