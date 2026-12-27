const LOBBY_HANGAR = NEW_LOBBY && window.BL_NEW_LOBBY !== true;
const LOBBY_TO_ARENA_PORTAL = { x: 0, z: -81.8, radius: 3.5 };
// 新ロビーの座標: 設計はD座標(ハブ中心が原点、ポッド通路が-z)。ゲーム内は休憩所の旧座標に合わせて180°回して平行移動してある
const NLT = { tx: 5.6, tz: 45.4, floorY: -1.68, spawnX: 7.6, spawnZ: 54.4 }; // スポーンはD(-2,-9): ハブの池とポッド通路の間
if (LOBBY_HANGAR) {
    NLT.floorY = 0;
    NLT.spawnX = 0;
    NLT.spawnZ = 11;
}
function nlX(x) {
    return -x + NLT.tx;
}
function nlZ(z) {
    return -z + NLT.tz;
}
function nlYaw(yaw) {
    return yaw + Math.PI;
}
if (NEW_LOBBY) {
    LOBBY_TO_ARENA_PORTAL.x = nlX(-2.2);
    LOBBY_TO_ARENA_PORTAL.z = nlZ(-73);
}
const LOBBY_2V1_Z = -50.5;
const LOBBY_2V2V2_Z = -61.5;
const LOBBY_2V2V2_C_Z = -68.5;
const LOBBY_3V3_Z = -75.5;

// ---- キャンバスを持ちっぱなしにしないテクスチャ ----
// 普通の CanvasTexture は、GPUへ送った後も元のキャンバスが同じ大きさで残り、二重にメモリを使う。
// これは送り終わったら中身を手放し、three.js が絵を取りに来た時(作り直し・GPUの復帰)だけ、その場で描き直す。
// draw(ctx, 幅, 高さ) は何度呼んでも同じ絵になること。opts.lazy=最初に映る時まで描かない / opts.solid=全面を塗る絵(描けたかを確かめる)
const leanTextures = new Set();
function leanCanvasTexture(canvas, draw, opts) {
    const W = canvas.width,
        H = canvas.height,
        o = opts || {},
        tex = new THREE.CanvasTexture(canvas);
    let empty = false,
        pinned = false,
        bad = 0;
    const free = () => {
        if (!empty && !pinned) {
            empty = true;
            canvas.width = canvas.height = 0;
        }
    };
    const fill = () => {
        if (!empty) return;
        empty = false;
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (ctx) draw(ctx, W, H);
        if (!o.solid || bad >= 5) return;
        let ok = false;
        try {
            ok = !!ctx && ctx.getImageData(W >> 1, H >> 1, 1, 1).data[3] > 0;
        } catch (e) {}
        if (ok) bad = 0;
        else {
            bad++;
            canvasFail.n++;
            setTimeout(() => {
                free();
                tex.version++;
            }, 1500 * bad);
        } // メモリ不足で描けていない: 少し待って描き直す
    };
    Object.defineProperty(tex, 'image', {
        configurable: true,
        enumerable: true,
        get() {
            fill();
            return canvas;
        },
        set() {},
    });
    tex.onUpdate = free;
    tex.clone = function () {
        fill();
        pinned = true;
        return new THREE.CanvasTexture(canvas).copy(tex);
    };
    tex.leanFree = free;
    leanTextures.add(tex);
    tex.addEventListener('dispose', () => {
        free();
        leanTextures.delete(tex);
    });
    if (o.lazy) free();
    return tex;
}
const canvasFail = { n: 0 }; // 描けなかった回数(?gpudebug で見える)
function leanTexturesTrim() {
    for (const t of leanTextures) t.leanFree();
} // まだ一度も映っていない分も手放す(読み込みが終わった時)
