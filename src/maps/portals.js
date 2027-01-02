function activeArenaReturnPortal() {
    return ARENA_RETURN_PORTAL_POS;
}

const ARENA_RETURN_PORTAL_SCALE = 0.5;
const ARENA_RETURN_PORTAL_POS = { x: 0, z: 12, radius: 2.6 * ARENA_RETURN_PORTAL_SCALE };
{
    const S = ARENA_RETURN_PORTAL_SCALE;
    const gateGeo = new THREE.BoxGeometry(8 * S, 7 * S, 1.2 * S);
    const gateMat = new THREE.MeshBasicMaterial({ color: 0x030406 });
    const gateMesh = new THREE.Mesh(gateGeo, gateMat);
    gateMesh.position.set(ARENA_RETURN_PORTAL_POS.x, 3.5 * S, ARENA_RETURN_PORTAL_POS.z);
    arenaGroup.add(gateMesh);

    const ringGeo = new THREE.TorusGeometry(2.4 * S, 0.13 * S, 16, 50);

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff8800 });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(ARENA_RETURN_PORTAL_POS.x, 2.6 * S, ARENA_RETURN_PORTAL_POS.z - 0.5 * S);
    arenaGroup.add(ringMesh);
}

const PORTAL_MARK_COLORS = { range: 0xff8800 };
const portalMarkFx = [];
function portalHomeIconTexture(colorHex) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d'),
        col = '#' + colorHex.toString(16).padStart(6, '0');
    g.fillStyle = 'rgba(8,10,16,0.82)';
    g.beginPath();
    g.arc(64, 64, 58, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 7;
    g.strokeStyle = col;
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.moveTo(64, 26);
    g.lineTo(100, 58);
    g.lineTo(90, 58);
    g.lineTo(90, 96);
    g.lineTo(38, 96);
    g.lineTo(38, 58);
    g.lineTo(28, 58);
    g.closePath();
    g.fill();
    g.fillStyle = col;
    g.fillRect(55, 70, 18, 26);
    return new THREE.CanvasTexture(c);
}

function buildPortalMark(parent, x, gy, z, colorHex, tag) {
    const noRay = (o) => {
        o.raycast = () => {};
        o.userData.noMerge = true;
        o.frustumCulled = false;
        return o;
    };
    const beam = noRay(
        new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.45, 70, 16, 1, true),
            new THREE.MeshBasicMaterial({
                color: colorHex,
                transparent: true,
                opacity: 0.3,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.DoubleSide,
                fog: false,
            })
        )
    );
    beam.position.set(x, gy + 35, z - 0.5);
    parent.add(beam);
    const ringMat = () =>
        new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.6,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
        });
    const mk = () => {
        const r = noRay(new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), ringMat()));
        r.rotation.x = -Math.PI / 2;
        r.position.set(x, gy + 0.06, z - 0.5);
        parent.add(r);
        return r;
    };
    const ring = mk(),
        ring2 = mk();
    const icon = noRay(
        new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: portalHomeIconTexture(colorHex),
                transparent: true,
                depthWrite: false,
                fog: false,
            })
        )
    );
    icon.scale.set(1.5, 1.5, 1);
    icon.position.set(x, gy + 5.0, z - 0.5);
    parent.add(icon);
    portalMarkFx.push({ tag, ring, ring2, beam, icon, baseY: gy + 5.0 });
}
buildPortalMark(arenaGroup, ARENA_RETURN_PORTAL_POS.x, 0, ARENA_RETURN_PORTAL_POS.z, PORTAL_MARK_COLORS.range, 'range');
let portalMarkerEl = null,
    portalMarkerLabel = '',
    portalMarkerWas = false;
const _pmV = new THREE.Vector3();
function updatePortalMarker() {
    const tNow = performance.now() / 1000;
    for (const fx of portalMarkFx) {
        const k = (tNow * 0.55) % 1,
            k2 = (tNow * 0.55 + 0.5) % 1;
        fx.ring.scale.setScalar(0.6 + k * 3.2);
        fx.ring.material.opacity = 0.6 * (1 - k);
        fx.ring2.scale.setScalar(0.6 + k2 * 3.2);
        fx.ring2.material.opacity = 0.6 * (1 - k2);
        fx.icon.position.y = fx.baseY + Math.sin(tNow * 2.2) * 0.12;
    }
    const on = gameMode === 'arena' && !duel.active;
    if (!on) {
        if (portalMarkerEl && portalMarkerWas) {
            portalMarkerEl.style.display = 'none';
            portalMarkerWas = false;
        }
        return;
    }
    if (!portalMarkerEl) {
        portalMarkerEl = document.createElement('div');
        portalMarkerEl.id = 'portal-marker';
        portalMarkerEl.innerHTML =
            '<svg class="pm-pin" viewBox="0 0 44 54"><path d="M22 52 C22 52 3 33 3 20 A19 19 0 0 1 41 20 C41 33 22 52 22 52 Z" fill="rgba(8,10,16,0.86)" stroke="currentColor" stroke-width="3"/>' +
            '<path d="M22 8 L36 20 L32 20 L32 33 L12 33 L12 20 L8 20 Z" fill="#fff"/><rect x="19" y="24" width="6" height="9" fill="currentColor"/></svg>' +
            '<svg class="pm-arrow" viewBox="0 0 18 18"><path d="M2 9 L16 2 L12 9 L16 16 Z" fill="currentColor" stroke="rgba(8,10,16,0.8)" stroke-width="1.5"/></svg>' +
            '<div class="pm-label">ロビー<b></b></div>';
        document.body.appendChild(portalMarkerEl);
    }
    const P = activeArenaReturnPortal();
    if (!P) {
        if (portalMarkerWas) {
            portalMarkerEl.style.display = 'none';
            portalMarkerWas = false;
        }
        return;
    }
    const gy = 0;
    const dist = Math.hypot(player.position.x - P.x, player.position.z - P.z);
    const col = '#' + (PORTAL_MARK_COLORS[activeArenaMap] || PORTAL_MARK_COLORS.range).toString(16).padStart(6, '0');
    if (portalMarkerEl.dataset.col !== col) {
        portalMarkerEl.dataset.col = col;
        portalMarkerEl.style.setProperty('--pm', col);
        portalMarkerEl.style.color = col;
    }
    if (dist < 3.2) {
        portalMarkerEl.style.display = 'none';
        portalMarkerWas = false;
        return;
    }
    portalMarkerEl.style.display = 'block';
    portalMarkerWas = true;
    camera.updateMatrixWorld(true);
    _pmV.set(P.x, gy + 5.4, P.z).project(camera);
    const W = window.innerWidth,
        H = window.innerHeight;
    let nx = _pmV.x,
        ny = _pmV.y;
    const behind = _pmV.z > 1;
    if (behind) {
        nx = -nx;
        ny = -1;
    }
    let sx = (nx * 0.5 + 0.5) * W,
        sy = (-ny * 0.5 + 0.5) * H;
    const mX = 46,
        mTop = 96,
        mBot = 120;
    const off = behind || sx < mX || sx > W - mX || sy < mTop || sy > H - mBot;
    let ang = 0;
    if (off) {
        const cx = W / 2,
            cy = H / 2;
        let dx = sx - cx,
            dy = sy - cy;
        if (behind && Math.abs(dx) < 1 && Math.abs(dy) < 1) dy = 1;
        ang = Math.atan2(dy, dx);
        const kx = (W / 2 - mX) / Math.max(1e-3, Math.abs(dx)),
            ky = Math.min(H / 2 - mTop, H / 2 - mBot) / Math.max(1e-3, Math.abs(dy));
        const k = Math.min(kx, ky, 1e6);
        sx = cx + dx * k;
        sy = cy + dy * k;
        sx = Math.max(mX, Math.min(W - mX, sx));
        sy = Math.max(mTop, Math.min(H - mBot, sy));
    }
    portalMarkerEl.classList.toggle('off', off);
    portalMarkerEl.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px)';
    const arrow = portalMarkerEl.querySelector('.pm-arrow');
    if (off)
        arrow.style.transform =
            'translate(' +
            (Math.cos(ang) * 34).toFixed(1) +
            'px,' +
            (Math.sin(ang) * 34 + 28).toFixed(1) +
            'px) rotate(' +
            ang.toFixed(3) +
            'rad)';
    const label = Math.round(dist) + 'm';
    if (label !== portalMarkerLabel) {
        portalMarkerLabel = label;
        portalMarkerEl.querySelector('.pm-label b').textContent = label;
    }
}

const player = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, 0xf0f0f0);
player.position.set(0, 0, 3);
scene.add(player);

let localIsAdmin = false;
// 管理者バッジを見せるか(管理者・ミニ管理者が自分で選ぶ。端末に保存)。隠すのは見た目だけで、権限(presence の ad)はそのまま
const ADMIN_BADGE_HIDE_KEY = 'breakline_admin_badge_hide';
let adminBadgeHide = false;
try {
    adminBadgeHide = localStorage.getItem(ADMIN_BADGE_HIDE_KEY) === '1';
} catch (e) {}

function localBadgeOn() {
    return localIsAdmin ? !adminBadgeHide : typeof localMod !== 'undefined' && localMod ? 2 : false;
} // 2 = モデレーターの盾

function metaBadge(m) {
    return !m ? false : m.ad ? !m.hb : m.mo ? 2 : false;
}

function playerBadgeOn(id) {
    return id === localPlayerId
        ? localBadgeOn()
        : isPlayerAdmin(id)
          ? !(remoteMeta[id] && remoteMeta[id].hb)
          : metaBadge(remoteMeta[id]);
}

function setAdminBadgeHide(hide) {
    adminBadgeHide = !!hide;
    try {
        if (adminBadgeHide) localStorage.setItem(ADMIN_BADGE_HIDE_KEY, '1');
        else localStorage.removeItem(ADMIN_BADGE_HIDE_KEY);
    } catch (e) {}
    setModelAdminBadge(player, localBadgeOn());
    acc.photo = null; // IDカードの写真を撮り直す
    publishPresenceMeta();
    if (accOpenNow) accRender();
}
