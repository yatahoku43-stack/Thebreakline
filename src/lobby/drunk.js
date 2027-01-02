function drunkReset() {
    drunk.k0 = drunk.k = drunk.t = 0;
}

function drunkTick(delta) {
    if (drunk.k0 <= 0) return;
    if (gameMode !== 'lobby') {
        drunkReset();
        return;
    } // 試合や射撃場に入ったらすぐさめる
    drunk.t += delta;
    drunk.ph += delta;
    const u = Math.min(1, drunk.t / DRUNK_SEC);
    drunk.k = drunk.k0 * (1 - u * u * (3 - 2 * u));
    if (u >= 1) {
        drunkReset();
        lobbyDrinkToast('酔いがさめました');
    }
}

// 画面がゆらっとする(カメラの向きを決めた後に少しだけ傾ける。狙いの向きstate.yaw/pitchは触らない)
function drunkCamera(delta) {
    drunkTick(delta);
    const k = drunk.k;
    if (k < 0.01) return;
    const p = drunk.ph;
    camera.rotateZ((Math.sin(p * 0.9) * 0.075 + Math.sin(p * 1.7 + 1) * 0.03) * k);
    camera.rotateY(Math.sin(p * 0.62 + 2) * 0.045 * k);
    camera.rotateX(Math.sin(p * 0.78) * 0.028 * k);
}

// 歩く向きが左右にふらつく
function drunkSway() {
    return drunk.k < 0.01 ? 0 : (Math.sin(drunk.ph * 1.25) * 0.42 + Math.sin(drunk.ph * 2.3 + 0.7) * 0.18) * drunk.k;
}
