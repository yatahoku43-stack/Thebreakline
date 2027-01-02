const NAMETAG_HEIGHT_OFFSET = 0.4;
const NAMETAG_WORLD_HEIGHT = 0.26;
const nametagTextureCache = {};
const nametagAllyTextureCache = {};
function getNametagTexture(name, ally) {
    const cache = ally ? nametagAllyTextureCache : nametagTextureCache;
    const cached = cache[name];
    if (cached) return cached;
    const fontPx = 44;
    const padX = 22,
        padY = 10;
    const font = 'bold ' + fontPx + 'px -apple-system, BlinkMacSystemFont, "Hiragino Sans", sans-serif';

    const measure = document.createElement('canvas').getContext('2d');
    measure.font = font;
    const textW = Math.ceil(measure.measureText(name).width);
    const w = textW + padX * 2;
    const h = fontPx + padY * 2;
    const cnv = document.createElement('canvas');
    cnv.width = w;
    cnv.height = h;
    const ctx = cnv.getContext('2d');

    const r = h / 2;
    ctx.fillStyle = ally ? 'rgba(4, 40, 58, 0.78)' : 'rgba(12, 14, 20, 0.62)';
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0);
    ctx.arc(w - r, r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(r, h);
    ctx.arc(r, r, r, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    if (ally) {
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#4fe0ff';
        ctx.stroke();
    }
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText(name, w / 2, h / 2 + 2);
    ctx.fillStyle = ally ? '#7df0ff' : '#ffffff';
    ctx.fillText(name, w / 2, h / 2 + 2);
    const texture = new THREE.CanvasTexture(cnv);
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    const entry = { texture, aspect: w / h };
    cache[name] = entry;
    return entry;
}

function createNametagSprite(name) {
    const mat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 998;
    sprite.userData.nametagName = null;
    setNametagName(sprite, name);
    return sprite;
}

function setNametagName(sprite, name, ally) {
    const safe = (name || '').slice(0, PLAYER_NAME_MAX_LENGTH) || '?';
    const allyFlag = !!ally;
    if (sprite.userData.nametagName === safe && sprite.userData.nametagAlly === allyFlag) return;
    const t = getNametagTexture(safe, allyFlag);
    sprite.material.map = t.texture;

    sprite.material.depthTest = !allyFlag;
    sprite.material.needsUpdate = true;
    sprite.userData.nametagName = safe;
    sprite.userData.nametagAlly = allyFlag;
    sprite.userData.nametagAspect = t.aspect;

    const h = allyFlag ? NAMETAG_WORLD_HEIGHT * NAMETAG_ALLY_SCALE : NAMETAG_WORLD_HEIGHT;
    sprite.scale.set(h * t.aspect, h, 1);
}

const NAMETAG_ALLY_SCALE = 2.2;
const NAMETAG_ALLY_COMP_NEAR = 6;
const NAMETAG_ALLY_COMP_MAX = 3.0;
const _allyTagWorldPos = new THREE.Vector3();
function updateAllyNametagScale(sprite) {
    if (!sprite.userData.nametagAlly) return;
    sprite.getWorldPosition(_allyTagWorldPos);
    const dist = _allyTagWorldPos.distanceTo(camera.position);
    const comp = Math.min(NAMETAG_ALLY_COMP_MAX, Math.max(1, dist / NAMETAG_ALLY_COMP_NEAR));
    const h = NAMETAG_WORLD_HEIGHT * NAMETAG_ALLY_SCALE * comp;
    sprite.scale.set(h * sprite.userData.nametagAspect, h, 1);
}

let aimAssistIconTexture = null;
function getAimAssistIconTexture() {
    if (aimAssistIconTexture) return aimAssistIconTexture;
    const s = 64;
    const cnv = document.createElement('canvas');
    cnv.width = s;
    cnv.height = s;
    const ctx = cnv.getContext('2d');
    const cx = s / 2,
        cy = s / 2,
        r = s * 0.34;
    ctx.strokeStyle = '#7dffb0';
    ctx.fillStyle = 'rgba(10, 20, 16, 0.55)';
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.46, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const inner = r + 3,
        outer = r + 12;
    ctx.beginPath();
    ctx.moveTo(cx, cy - inner);
    ctx.lineTo(cx, cy - outer);
    ctx.moveTo(cx, cy + inner);
    ctx.lineTo(cx, cy + outer);
    ctx.moveTo(cx - inner, cy);
    ctx.lineTo(cx - outer, cy);
    ctx.moveTo(cx + inner, cy);
    ctx.lineTo(cx + outer, cy);
    ctx.stroke();
    const texture = new THREE.CanvasTexture(cnv);
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    aimAssistIconTexture = texture;
    return texture;
}

function createAimAssistIconSprite() {
    const mat = new THREE.SpriteMaterial({ map: getAimAssistIconTexture(), transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 998;
    const h = 0.16;
    sprite.scale.set(h, h, 1);
    return sprite;
}
