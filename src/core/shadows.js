let lobbyShadowBakePending = false;
let lobbyShadowBakeTarget = null;

function updateShadowMapCadence() {
    if (gameMode === 'lobby') return;
    shadowFrameOdd = !shadowFrameOdd;
    const t = performance.now();
    if (shadowFrameOdd || shadowForceUpdate || t - shadowLastUpdateMs > 1000 / 30 - 1) {
        renderer.shadowMap.needsUpdate = true;
        shadowLastUpdateMs = t;
        shadowForceUpdate = false;
    }
}

function bakeLobbyShadows() {
    lobbyShadowBakePending = false;
    if (!lobbyShadowBakeTarget) lobbyShadowBakeTarget = new THREE.WebGLRenderTarget(1, 1);
    const hidden = [];
    const hide = (o) => {
        if (o && o.visible) {
            o.visible = false;
            hidden.push(o);
        }
    };
    hide(player);
    for (const id in remotePlayers) hide(remotePlayers[id].mesh);
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(lobbyShadowBakeTarget);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    for (const o of hidden) o.visible = true;
}

function getCollidableMeshes() {
    const duelGroup = duelMapGroupOf(activeDuelMap);
    const arenaMapGroup = arenaGroup;
    const g = gameMode === 'lobby' ? lobbyGroup : gameMode === 'duelArena' ? duelGroup : arenaMapGroup;
    const list = g.children.filter((o) => o.isMesh);
    return list;
}
