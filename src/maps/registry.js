const DUEL_MAPS = ['classic', 'forest', 'construction', 'dock', 'station', 'ground', 'bridge', 'rooms', 'splash'];
const DUEL_MAP_LABEL = {
    classic: 'アリーナ',
    forest: 'フォレスト',
    construction: '建設現場',
    dock: 'ドック',
    station: 'ステーション',
    ground: 'バトルグラウンド',
    bridge: 'ブリッジ',
    rooms: 'バックルーム',
    splash: 'スプラッシュ',
};

const DUEL_2V2_ONLY_MAPS = [];

const DUEL_2V2V2_MAPS = ['forest', 'construction', 'dock', 'station', 'ground', 'bridge', 'rooms', 'splash'];
function duelMapsForMode(mode) {
    if (mode === '2v2v2' || mode === '3v3' || mode === '3v2' || mode === 'ffa') return DUEL_2V2V2_MAPS.slice();
    return isDuelTeamMode(mode) ? DUEL_MAPS.slice() : DUEL_MAPS.filter((m) => DUEL_2V2_ONLY_MAPS.indexOf(m) < 0);
}

function duelMapGroupOf(map) {
    if (map === 'forest') return duelForestGroup;
    if (map === 'construction') return duelConstructionGroup;
    if (map === 'dock') return duelDockGroup;
    if (map === 'station') return duelStationGroup;
    if (map === 'ground') return duelGroundMapGroup;
    if (map === 'bridge') return duelBridgeGroup;
    if (map === 'rooms') return duelRoomsGroup;
    if (map === 'splash') return duelSplashGroup;
    return duelArenaGroup;
}

function setDuelMapGroupsVisible(show, map) {
    duelArenaGroup.visible = show && duelMapGroupOf(map) === duelArenaGroup;
    duelForestGroup.visible = show && map === 'forest';
    duelConstructionGroup.visible = show && map === 'construction';
    duelDockGroup.visible = show && map === 'dock';
    duelStationGroup.visible = show && map === 'station';
    duelGroundMapGroup.visible = show && map === 'ground';
    duelBridgeGroup.visible = show && map === 'bridge';
    duelRoomsGroup.visible = show && map === 'rooms';
    duelSplashGroup.visible = show && map === 'splash';
}

function duelSpawnTableOf(map) {
    return map === 'forest'
        ? FOREST_TEAM_SPAWNS
        : map === 'construction'
          ? CONSTRUCTION_TEAM_SPAWNS
          : map === 'dock'
            ? DOCK_TEAM_SPAWNS
            : map === 'station'
              ? STATION_TEAM_SPAWNS
              : map === 'ground'
                ? GROUND_TEAM_SPAWNS
                : map === 'bridge'
                  ? BRIDGE_TEAM_SPAWNS
                  : map === 'rooms'
                    ? ROOMS_TEAM_SPAWNS
                    : map === 'splash'
                      ? SPLASH_TEAM_SPAWNS
                      : DUEL_TEAM_SPAWNS;
}
function duelTeamSpawnsOf(map, mode) {
    if (map === 'classic' && (mode === '1v1' || mode === 'ch1v1')) return DUEL_TEAM_SPAWNS_1V1;
    const t = duelSpawnTableOf(map);
    return mode === '2v2v2' && t.tri ? t.tri : t;
}

function duelRespawnPointsOf(map) {
    return allTeamSpawnPoints(duelSpawnTableOf(map));
}
let activeDuelMap = 'classic';

const classicDuelColliders = duelColliders.slice();
function setActiveDuelMap(name) {
    if (DUEL_MAPS.indexOf(name) < 0) name = 'classic';
    activeDuelMap = name;
    duelColliders.length = 0;
    for (const c of duelCollidersFor(name)) duelColliders.push(c);
    const inDuel = gameMode === 'duelArena';
    setDuelMapGroupsVisible(inDuel, name);
    if (typeof getCollidableMeshes === 'function') collidableMeshes = getCollidableMeshes();
    applySceneAtmosphere(gameMode === 'lobby');
}

function isDockActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'dock';
}

let dockSunAt = null,
    mapLightingNow = 'day';
const DAY_LIGHTING = { hemiSky: 0xb9d8ea, hemiGround: 0x464b52, hemiI: 0.9, sunC: 0xffffff, sunI: 0.95 };
// マップごとの空・霧・光。top/mid/hor=空の上から地平線、lit/shd=雲の明るい所と影、cov=雲の量(0で標準)、rot=雲の向き、L=[空の光, 地面の光, 強さ, 日なたの色, 強さ]
// 影の側も明るく、日なたは白飛びしない強さにそろえる(敵の見えやすさを変えない)
const MAP_SKY = {
    classic: { hor: 0xcdecff, rot: 1.1, L: [0xe9eefc, 0x9ca3ba, 0.82, 0xfffdf8, 0.62] }, // ロビーの窓の外と同じ空
    range: { hor: 0xcdecff, rot: 1.1, L: [0xe9eefc, 0x9ca3ba, 0.82, 0xfffdf8, 0.62] },
    forest: {
        top: 0x3fa9dc,
        mid: 0x9fdcea,
        hor: 0xfff2c6,
        lit: 0xfffdf4,
        shd: 0xffe6b4,
        cov: -0.12,
        rot: 2.6,
        L: [0xfff7e6, 0x9aa88c, 0.82, 0xffefc4, 0.64],
    }, // 朝の光
    construction: {
        top: 0x0f56cf,
        mid: 0x3f93f0,
        hor: 0xc2e4ff,
        lit: 0xffffff,
        shd: 0xd4e8ff,
        cov: -0.34,
        rot: 4.0,
        L: [0xeef4ff, 0x9aa3c0, 0.8, 0xfffdf6, 0.62],
    }, // 高い所の快晴
    dock: {
        top: 0x7d9fc2,
        mid: 0xa9c1d8,
        hor: 0xe6edf4,
        lit: 0xf6f8fb,
        shd: 0xbccbdc,
        cov: 0.3,
        rot: 0.2,
        L: [0xeff3fa, 0xa0a6b8, 0.9, 0xfff8ee, 0.46],
    }, // 朝もやの港
    station: {
        top: 0x7a60c4,
        mid: 0xb878ac,
        hor: 0xffb29a,
        lit: 0xffdcba,
        shd: 0xffc4ba,
        cov: 0,
        rot: 1.1,
        L: [0xffd9cf, 0x8d6f98, 0.88, 0xffb98c, 0.8],
    }, // 夕焼け
    ground: {
        top: 0x4a55d2,
        mid: 0x9a7fe6,
        hor: 0xffc8ea,
        lit: 0xfff0fa,
        shd: 0xd9b2f4,
        cov: 0.02,
        rot: 5.1,
        L: [0xf8eeff, 0xa595c4, 0.84, 0xfff2f6, 0.56],
    }, // 青紫から桃色
    bridge: {
        top: 0x2f86df,
        mid: 0x86bfe6,
        hor: 0xffd79a,
        lit: 0xfff4de,
        shd: 0xffc48e,
        cov: 0.04,
        rot: 3.3,
        L: [0xfff4e8, 0xa39bb4, 0.82, 0xffe6b8, 0.62],
    }, // 金色の朝焼け
    rooms: {
        hor: 0x2e240d,
        rot: 0,
        fog: [ROOMS_FOG_NEAR, ROOMS_FOG_FAR],
        L: [0xfff0c8, 0xb89a5c, 0.86, 0xffe9b0, 0.3],
    }, // 窓の無い部屋。空は無い。人が見えるよう、光は暗くしすぎない
    splash: {
        top: 0x7fd3f2,
        mid: 0xb4e8f7,
        hor: 0xe4f7fb,
        lit: 0xffffff,
        shd: 0xdff3fa,
        cov: 0.1,
        rot: 1.9,
        fog: [SPLASH_FOG_NEAR, SPLASH_FOG_FAR],
        L: [0xf4fbff, 0x9ec4cf, 0.84, 0xfffaf0, 0.62],
    }, // 夏のもや
};
function mapSkyKey() {
    return gameMode === 'lobby'
        ? 'day'
        : gameMode === 'arena'
          ? 'range'
          : MAP_SKY[activeDuelMap]
            ? activeDuelMap
            : 'classic';
}
function mapSkyFog(key) {
    const q = LOBBY_HANGAR && MAP_SKY[key];
    if (q) {
        const h = skyHor(key, q.hor);
        scene.background.setHex(h);
        scene.fog.color.setHex(h);
        if (q.fog) {
            scene.fog.near = q.fog[0];
            scene.fog.far = q.fog[1];
        }
    }
}
function applyMapLighting(dusk) {
    // マップの名前。true=ステーション false/'day'=ロビー
    if (dusk === 'day') dusk = false;
    if (LOBBY_HANGAR && dusk) {
        const sk = dusk === true ? 'station' : dusk,
            L = skyLight(sk, MAP_SKY[sk].L);
        hemi.color.setHex(L[0]);
        hemi.groundColor.setHex(L[1]);
        hemi.intensity = L[2];
        sun.color.setHex(L[3]);
        sun.intensity = L[4];
    } else if (dusk === true) {
        hemi.color.setHex(0xffc4a2);
        hemi.groundColor.setHex(0x5a3a46);
        hemi.intensity = 0.82;
        sun.color.setHex(0xffb07c);
        sun.intensity = 1.1;
    } else {
        hemi.color.setHex(DAY_LIGHTING.hemiSky);
        hemi.groundColor.setHex(DAY_LIGHTING.hemiGround);
        hemi.intensity = DAY_LIGHTING.hemiI;
        sun.color.setHex(DAY_LIGHTING.sunC);
        sun.intensity = DAY_LIGHTING.sunI;
    }
    mapLightingNow = dusk === true ? 'station' : dusk || 'day';
}
function updateDockSun() {
    const station = isStationActive();
    const want = mapSkyKey();
    if (want !== mapLightingNow) applyMapLighting(want);
    skyFollow();
    skyTick();
    const so = skySunOff();
    const on =
        isDockActive() ||
        station ||
        isGroundMapActive() ||
        isBridgeActive() ||
        isRoomsActive() ||
        isSplashActive() ||
        (gameMode === 'arena' && activeArenaMap === 'range');
    const key =
        (on
            ? (station ? 's' : 'd') +
              Math.round(player.position.x / 8) * 8 +
              ',' +
              Math.round(player.position.z / 8) * 8
            : '') +
        '/' +
        so.k;
    if (key === dockSunAt) return;
    dockSunAt = key;
    shadowForceUpdate = true;
    const cx = on ? Math.round(player.position.x / 8) * 8 : 0,
        cz = on ? Math.round(player.position.z / 8) * 8 : 0;
    const o = station ? STATION_SUN_OFFSET : so;
    sun.position.set(cx + o.x, o.y, cz + o.z);
    sun.target.position.set(cx, 0, cz);
    sun.target.updateMatrixWorld();
}

function isForestTerrainActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'forest';
}
function isTerrainActive() {
    return isForestTerrainActive() || isStationActive();
}

function floorBaseAt(x, z) {
    if (gameMode === 'lobby') return lbaFloor(x, z);
    if (gameMode === 'arena' && activeArenaMap === 'range') return RANGE_UNDER_Y;
    if (isConstructionActive()) return CONSTRUCTION.voidY;
    if (isForestTerrainActive()) return forestGroundAt(x, z);
    if (isStationActive()) return stationGroundAt(x, z);
    if (isSplashActive()) return SPLASH.floorY;
    return 0;
}

function arenaSurfaceFloorAt(x, z) {
    return gameMode === 'arena' && activeArenaMap === 'range' ? 0 : floorBaseAt(x, z);
}

function pickDuelMap() {
    const maps = duelMapsForMode(duel.mode);
    return maps[Math.floor(Math.random() * maps.length)];
}

let activeArenaMap = 'range';

// ===== 射撃場の赤いゴミ箱(接頭辞 rbin*): そばで E(スマホは表示を押す)で、射撃場の中のまま武器を替えられる =====
const RBIN = {
    at: [
        [-3.4, 0, 9.4, Math.PI],
        [3.4, 0, 9.4, Math.PI],
        [-23.5, 0, -19.6, 0],
        [11.2, 0, 14.2, Math.PI],
        [0, -6, -2.65, 0],
        [17, -6, 2.65, Math.PI],
    ],
    r: 1.6,
    near: null,
    open: null,
    lids: [],
    el: null,
}; // x, 床, z, 向き
// 色つきの部品 [形, 色] を、頂点の色を持つ1つの形にまとめる
function binMerge(parts, shade) {
    const P = [],
        N = [],
        C = [],
        c = new THREE.Color();
    for (const [g0, hex] of parts) {
        const g = g0.index ? g0.toNonIndexed() : g0,
            p = g.attributes.position,
            n = g.attributes.normal;
        c.setHex(hex);
        for (let i = 0; i < p.count; i++) {
            const k = shade ? 0.8 + 0.2 * n.getY(i) + 0.1 * Math.abs(n.getX(i)) : 1;
            P.push(p.getX(i), p.getY(i), p.getZ(i));
            N.push(n.getX(i), n.getY(i), n.getZ(i));
            C.push(c.r * k, c.g * k, c.b * k);
        }
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    o.computeBoundingSphere();
    return o;
}
function binBox(w, h, d, x, y, z) {
    return new THREE.BoxGeometry(w, h, d).translate(x, y, z);
}
function rbinBuild() {
    const cyl = (a, b, h, y) => new THREE.CylinderGeometry(a, b, h, 20).translate(0, y, 0);
    const body = [
        [cyl(0.36, 0.3, 0.86, 0.47), 0xd21f26],
        [cyl(0.315, 0.325, 0.06, 0.03), 0x23262d],
        [cyl(0.352, 0.342, 0.05, 0.3), 0xf4f4f0],
        [cyl(0.375, 0.375, 0.05, 0.905), 0x8c1218],
        [cyl(0.31, 0.31, 0.004, 0.932), 0x14161a],
    ];
    for (const s of [-1, 1]) body.push([binBox(0.05, 0.05, 0.2, s * 0.385, 0.74, 0), 0x23262d]);
    const lid = [
        [new THREE.CylinderGeometry(0.3, 0.385, 0.12, 20).translate(0, 0.06, 0.36), 0xe0282f],
        [binBox(0.2, 0.035, 0.06, 0, 0.135, 0.36), 0x23262d],
    ];
    const gB = binMerge(body),
        gL = binMerge(lid),
        m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.08 });
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 256;
    const k = cv.getContext('2d');
    k.fillStyle = '#d21f26';
    k.fillRect(0, 0, 512, 256);
    k.fillStyle = '#ffffff';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.font = '900 92px sans-serif';
    k.fillText('武器チェンジ', 256, 104, 480);
    k.font = 'bold 42px sans-serif';
    k.fillText('CHANGE WEAPONS', 256, 192, 480);
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    const lb = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }),
        lg = new THREE.CylinderGeometry(0.361, 0.334, 0.36, 16, 1, true, -0.95, 1.9).translate(0, 0.6, 0);
    for (const [x, y, z, ry] of RBIN.at) {
        const add = (g, mt, dy) => {
            const o = new THREE.Mesh(g, mt);
            o.position.set(x, y + dy, z);
            o.rotation.y = ry;
            o.userData.noMerge = true;
            o.userData.rangeLayer = y < -1 ? 'u' : 's';
            o.castShadow = o.receiveShadow = true;
            arenaGroup.add(o);
            return o;
        };
        add(gB, m, 0);
        add(lg, lb, 0).castShadow = false;
        const l = add(gL, m, 0.93);
        l.rotation.order = 'YXZ';
        l.position.x -= Math.sin(ry) * 0.36;
        l.position.z -= Math.cos(ry) * 0.36;
        RBIN.lids.push(l); // 奥のふちを軸に開く
        registerCollider(x, y, z, 0.66, 1.0, 0.66);
    }
}
function rbinAt() {
    if (gameMode !== 'arena' || activeArenaMap !== 'range' || duel.active || pvp.isDown) return null;
    const p = player.position;
    let b = null,
        bd = RBIN.r;
    for (const q of RBIN.at) {
        if (Math.abs(p.y - q[1]) > 1.3) continue;
        const d = Math.hypot(p.x - q[0], p.z - q[2]);
        if (d < bd) {
            bd = d;
            b = q;
        }
    }
    return b;
}
function rbinSfx() {
    try {
        gunAudio.init();
        lobbyDrinkSfx('trash');
    } catch (e) {}
}
function rbinOpen() {
    const b = RBIN.near;
    if (!b || RBIN.open || loadoutScreenOpen) return false;
    RBIN.open = { b, was: JSON.stringify(currentLoadout), slot: currentHotbarSlot };
    if (typeof stopAutoFireHold === 'function') stopAutoFireHold();
    player.userData.isAiming = false;
    for (const k in keys) keys[k] = false;
    state.moveForward = state.moveRight = 0;
    openLoadoutScreen();
    if (!loadoutScreenOpen) {
        RBIN.open = null;
        return false;
    }
    rbinSfx();
    return true;
}
// 画面を閉じた後: 替えていたら、今の武器を片づけて、新しい武器を満タンで持つ
function rbinClosed() {
    const o = RBIN.open;
    if (!o) return;
    RBIN.open = null;
    rbinSfx();
    if (gameMode !== 'arena' || JSON.stringify(currentLoadout) === o.was) return;
    resetHeldWeaponAfterLoadoutChange();
    resetAllUtilityCooldowns();
    refillAllGunAmmo();
    if (!pvp.isDown) equipHotbarSlot(Math.max(0, o.slot));
}
function updateRbin(dt) {
    const b = (RBIN.near = RBIN.open ? RBIN.open.b : rbinAt()),
        show = !!b && !RBIN.open && !loadoutScreenOpen;
    if (RBIN.open && !loadoutScreenOpen) RBIN.open = null; // ロビーへ戻るなど、別の理由で画面が閉じた
    if (gameMode === 'arena')
        RBIN.lids.forEach((l, i) => {
            const to = RBIN.open && RBIN.open.b === RBIN.at[i] ? -1.25 : 0;
            l.rotation.x += (to - l.rotation.x) * Math.min(1, dt * 9);
        });
    if (show && !RBIN.el) {
        const el = (RBIN.el = document.createElement('div'));
        el.id = 'rbin-prompt';
        el.innerHTML = '<b>E</b> 武器を替える';
        const f = (e) => {
            e.preventDefault();
            e.stopPropagation();
            rbinOpen();
        };
        el.addEventListener('click', f);
        el.addEventListener('touchend', f, { passive: false });
        ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
            el.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
        );
        document.body.appendChild(el);
    }
    if (RBIN.el) {
        const d = show ? 'block' : 'none';
        if (RBIN.el.style.display !== d) RBIN.el.style.display = d;
    }
}
window.addEventListener(
    'keydown',
    (e) => {
        if (e.code !== 'KeyE' || e.repeat || !RBIN.near || isChatTyping() || loadoutScreenOpen) return;
        if (rbinOpen()) {
            e.preventDefault();
            e.stopImmediatePropagation();
        }
    },
    true
);

rbinBuild();
const rangeColliders = colliders.slice();

let stashedDummies = null;

function syncDummyActivation() {
    const wantActive = gameMode === 'arena' && activeArenaMap === 'range';
    if (!wantActive) {
        if (!stashedDummies) {
            stashedDummies = { targets: dummyTargets.slice(), hits: dummyHitMeshes.slice() };
            dummyTargets.length = 0;
            dummyHitMeshes.length = 0;
        }
    } else if (stashedDummies) {
        for (const d of stashedDummies.targets) dummyTargets.push(d);
        for (const m of stashedDummies.hits) dummyHitMeshes.push(m);
        stashedDummies = null;
    }
}
function setActiveArenaMap(name) {
    activeArenaMap = 'range';
    if (typeof clearAllBrickWalls === 'function') clearAllBrickWalls();
    colliders.length = 0;
    for (const c of rangeColliders) colliders.push(c);
    syncDummyActivation();
    const inArena = gameMode === 'arena';
    arenaGroup.visible = inArena && activeArenaMap === 'range';
    if (inArena) applySceneAtmosphere(false);
}
