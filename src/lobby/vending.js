// ---- コクコラーの自販機 ----
const COKU_MENU = [
    { id: 'k1', name: 'コクコラー', kind: 'can', body: 0xd01624, band: 0xf8f4ee, sips: 3, cc: 1 },
    { id: 'k2', name: 'コクコラー ゼロ', kind: 'can', body: 0x17181c, band: 0xd01624, sips: 3, cc: 1 },
    { id: 'k3', name: 'コクコラー チェリー', kind: 'can', body: 0x8c1236, band: 0xffb3c6, sips: 3, cc: 1 },
    { id: 'k4', name: 'コクコラー レモン', kind: 'can', body: 0xd01624, band: 0xf6e03a, sips: 3, cc: 1 },
    {
        id: 'k5',
        name: 'コクコラー バニラ',
        kind: 'glass',
        body: 0x4a1e14,
        band: 0xf6e8c8,
        cap: 0xc8ccd2,
        sips: 3,
        cc: 1,
    },
    {
        id: 'k6',
        name: 'メガコクコラー',
        kind: 'pet',
        body: 0x3a1610,
        band: 0xd01624,
        cap: 0xd01624,
        sips: 6,
        big: 1,
        cc: 1,
    },
    { id: 'k7', name: 'クリアコクコラー', kind: 'pet', body: 0xe4f2ff, band: 0xd01624, cap: 0xf4f4ee, sips: 4, cc: 1 },
];
LOBBY_VEND_MENU.push(...COKU_MENU); // 必ず最後に足す(相手へは番号で伝わる)
function cokuNear(p) {
    return hq.built && hqRoomAt(p) && Math.hypot(p.x - 30.6, p.z - 15.4) < 1.1;
}
function cokuSkin(ov) {
    // 同じ画面を、近くの機械の品ぞろえに変える
    const c = cokuNear(player.position);
    ov.classList.toggle('coku', c);
    ov.querySelector('h3 span').textContent = c ? 'コクコラー 自販機' : 'AZAHi 自販機';
    const B = ov.querySelectorAll('.vend-item');
    LOBBY_VEND_MENU.forEach((it, i) => {
        if (B[i]) B[i].style.display = !!it.cc === c ? '' : 'none';
    });
}
