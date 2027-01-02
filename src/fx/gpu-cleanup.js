// いなくなった人・持ち替えた武器の形をGPUから下ろす
// scene から外すだけだとGPUに残り続ける(1人抜けるごとに約70個)。今も使っている形は残す。
// 材質は下ろさない(シェーダーまで捨てられて、次の人が来た時に作り直しで固まる)
const gfxRetired = { list: [], at: 0 };
function gfxRetire(...roots) {
    for (const o of roots) if (o && o.traverse) gfxRetired.list.push(o);
    if (gfxRetired.list.length && !gfxRetired.at) gfxRetired.at = performance.now() + 1000;
}

function gfxRetireFlush() {
    if (!gfxRetired.at || performance.now() < gfxRetired.at) return; // 一度に大勢が抜けても、使っている形を調べるのは1回で済むように少し待つ
    gfxRetired.at = 0;
    const live = new Set(),
        mark = (o) => {
            if (o.geometry) live.add(o.geometry);
        },
        drop = new Set();
    scene.traverse(mark);
    for (const k in HELD_WEAPON_MODELS) if (HELD_WEAPON_MODELS[k]) HELD_WEAPON_MODELS[k].traverse(mark);
    for (const set of [remotePlayers, lobbyTvRp])
        for (const id in set) {
            const e = set[id];
            e.mesh.traverse(mark);
            for (const k in e) if (e[k] && e[k].isObject3D) e[k].traverse(mark);
        }
    for (const q of gfxRetired.list)
        q.traverse((o) => {
            if (o.geometry && !o.isSprite && !(o.userData && o.userData.sharedGfx) && !live.has(o.geometry))
                drop.add(o.geometry);
        });
    gfxRetired.list.length = 0;
    for (const g of drop) g.dispose();
}

function disposeCorpse(c) {
    scene.remove(c.mesh);
    c.mesh.traverse((o) => {
        if (o.userData && o.userData.sharedGfx) return;
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
            else o.material.dispose();
        }
    });
}

function updateCorpses() {
    if (corpses.length === 0) return;
    const now = Date.now();
    for (let i = corpses.length - 1; i >= 0; i--) {
        const c = corpses[i];
        if (now >= c.expireAt) {
            disposeCorpse(c);
            corpses.splice(i, 1);
            continue;
        }
        c.mesh.visible = c.mode === gameMode && !c.tv;
        cfgFinK = c.sndK === undefined ? 1 : c.sndK;
        let end = false;
        try {
            end = !!(c.step && c.mode === gameMode && c.step(c, (now - c.born) / 1000));
        } finally {
            cfgFinK = 1;
        }
        if (end) {
            disposeCorpse(c);
            corpses.splice(i, 1);
        }
    }
}

function clearAllCorpses() {
    finPreviewClear();
    for (const c of corpses) disposeCorpse(c);
    corpses.length = 0;
}
