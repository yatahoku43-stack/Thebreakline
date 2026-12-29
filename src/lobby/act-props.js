function updateActProps(delta) {
    if (!ACT_READY) return;
    const inLobby = gameMode === 'lobby';
    const alive = new Set();
    if (player) {
        alive.add(player);
        actPropsFor(
            player,
            inLobby && state.thirdPerson && !pvp.isDown && !cigPen.active && !cigBanActive,
            delta,
            true
        );
    }
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (!e || !e.mesh) continue;
        alive.add(e.mesh);
        actPropsFor(e.mesh, inLobby && e.mesh.visible && e.remoteGameMode === 'lobby' && !e.isDown, delta, false);
    }
    for (const m of actOwners) {
        if (!alive.has(m)) {
            actClearProps(m);
            actOwners.delete(m);
        }
    }
    for (let i = actFlights.length - 1; i >= 0; i--) {
        const f = actFlights[i];
        f.t += delta / LOBBY_TOSS_SEC;
        const t = Math.min(1, f.t),
            e = t * t * (3 - 2 * t);
        f.mesh.position.copy(f.from).lerp(f.to, e);
        f.mesh.position.y += Math.sin(t * Math.PI) * 0.35;
        f.mesh.rotation.x += delta * 6;
        f.mesh.visible = inLobby;
        if (f.t >= 1 && f.snd) lobbyDrinkSfx(f.snd);
        if (f.t >= 1 || !inLobby) {
            if (f.mesh.parent) f.mesh.parent.remove(f.mesh);
            actFlights.splice(i, 1);
        }
    }
}
ACT_READY = true;

setTimeout(function () {
    try {
        cigBanInit();
    } catch (e) {}
}, 0);
