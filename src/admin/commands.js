const adminState = {
    god: false,
    fly: false,
    aimbot: false,
    hitbox: false,
    open: false,
    infAmmo: false,
    oneshot: false,
    speed: false,
    jump: false,
    noclip: false,
    invis: false,
    esp: false,
    clickTp: false,
    nospread: false,
    lowgrav: false,
    airJump: false,
    regen: false,
    coords: false,
};

const adminFx = { frozen: false, disarmUntil: 0, spinUntil: 0, kickedUntil: 0, slowUntil: 0, invertUntil: 0 };
const ADMIN_LOWGRAV_MUL = 0.3;
const ADMIN_REGEN_PER_SEC = 25;
const ADMIN_SLOW_SEC = 10,
    ADMIN_SLOW_MUL = 0.4;
const ADMIN_INVERT_SEC = 10;

const ADMIN_BANNER_PATH = 'rooms/_global/banners';
const ADMIN_BANNER_COLORS = { red: '赤', blue: '青', green: '緑' };
const adminBanners = { red: null, blue: null, green: null };
const adminBannerCollapsed = {};
let adminBannerRef = null;
const adminWaypoints = {};
const adminLog = [];
const ADMIN_FLY_SPEED = 9;
const ADMIN_FLY_MOVE_MUL = 1.8;
const ADMIN_SPEED_MUL = 2.0;
const ADMIN_JUMP_MUL = 2.2;
const ADMIN_HP_STEP = 50;
const ADMIN_DISARM_SEC = 10;
const ADMIN_SPIN_SEC = 3;
const ADMIN_SPIN_SPEED = 9;
const ADMIN_KICK_SEC = 60; // 管理者パネルのキック
const KICK_CUT_MS = 4000; // キックハンマー(切るだけ)
const ADMIN_TP_RANGE = 200;

const adminSent = {};
function adminSentOf(id) {
    return adminSent[id] || (adminSent[id] = {});
}
let adminCmdRef = null;

const adminGhost = { active: false, roomId: null, refs: [], ref: null, visible: false, pubT: 0, lastPub: '' };

const remoteAdminGhosts = {};
let adminGhostsRef = null;
let adminExpanded = null;

function subscribeAdminCommands(roomId) {
    unsubscribeAdminCommands();
    adminCmdRef = fbDb.ref('rooms/' + roomId + '/admin/' + localPlayerId);
    adminCmdRef.remove();
    const cmdR = adminCmdRef;
    healOn(
        cmdR,
        'child_added',
        (snap) => {
            const d = snap.val();
            snap.ref.remove();
            if (!d || !d.from) return;
            if (!isPlayerAdmin(d.from)) return;
            applyAdminCommand(d, adminNameOf(d.from));
        },
        () => adminCmdRef === cmdR
    );
    adminGhostsRef = fbDb.ref('rooms/' + roomId + '/ghosts');
    const ghR = adminGhostsRef;
    healOn(
        ghR,
        'value',
        (snap) => {
            const v = snap.val() || {};
            for (const id in v) {
                const g = v[id];
                if (!g || typeof g !== 'object' || id === localPlayerId) continue;
                const e =
                    remoteAdminGhosts[id] ||
                    (remoteAdminGhosts[id] = {
                        mesh: null,
                        tag: null,
                        pos: new THREE.Vector3(),
                        yaw: 0,
                        bob: Math.random() * 6,
                    });
                e.nm = String(g.nm || '').slice(0, 24);
                e.ad = g.ad === 1;
                e.v = g.v === 1;
                if (typeof g.x === 'number') e.tx = g.x;
                if (typeof g.y === 'number') e.ty = g.y;
                if (typeof g.z === 'number') e.tz = g.z;
                if (typeof g.yaw === 'number') e.tyaw = g.yaw;
            }
            for (const id in remoteAdminGhosts) if (!(id in v)) removeRemoteAdminGhost(id);
        },
        () => adminGhostsRef === ghR
    );
}

function unsubscribeAdminCommands() {
    if (adminCmdRef) {
        adminCmdRef.off();
        adminCmdRef = null;
    }
    if (adminGhostsRef) {
        adminGhostsRef.off();
        adminGhostsRef = null;
    }
    for (const id in remoteAdminGhosts) removeRemoteAdminGhost(id);
}

function removeRemoteAdminGhost(id) {
    const e = remoteAdminGhosts[id];
    if (!e) return;
    if (e.mesh) scene.remove(e.mesh);
    delete remoteAdminGhosts[id];
}

const ADMIN_GHOST_OPACITY = 0.42;
function buildAdminGhostFigure(name) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
        color: 0xdff4ff,
        transparent: true,
        opacity: ADMIN_GHOST_OPACITY,
        depthWrite: false,
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 12), mat);
    head.position.y = 1.4;
    g.add(head);

    const pts = [];
    for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        pts.push(new THREE.Vector2(0.4 + 0.16 * t * t, 1.4 - 1.05 * t));
    }
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mat);
    const pos = body.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) > 0.4) continue;
        const a = Math.atan2(pos.getZ(i), pos.getX(i));
        pos.setY(i, pos.getY(i) + Math.cos(a * 6) * 0.08);
    }
    body.geometry.computeVertexNormals();
    g.add(body);
    const eyeMat = new THREE.MeshBasicMaterial({
        color: 0x0a1a2a,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
    });
    for (const sx of [-0.14, 0.14]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), eyeMat);
        eye.scale.set(1, 1.5, 0.6);
        eye.position.set(sx, 1.47, 0.37);
        g.add(eye);
    }
    const tag = createNametagSprite('GHOST ' + (name || ''));
    tag.position.set(0, 2.15, 0);
    g.add(tag);
    g.userData.tag = tag;

    g.traverse((o) => {
        o.raycast = () => {};
        o.castShadow = false;
        o.receiveShadow = false;
        o.userData.noMerge = true;
    });
    return g;
}

function updateRemoteAdminGhosts(delta) {
    const show = gameMode === 'duelArena' && !duelResultShow.active;
    for (const id in remoteAdminGhosts) {
        const e = remoteAdminGhosts[id];
        const vis = show && e.v && typeof e.tx === 'number';
        if (!vis) {
            if (e.mesh) e.mesh.visible = false;
            continue;
        }
        if (!e.mesh) {
            e.mesh = buildAdminGhostFigure(e.nm);
            e.pos.set(e.tx, e.ty, e.tz);
            e.yaw = e.tyaw || 0;
            scene.add(e.mesh);
        }
        setNametagName(e.mesh.userData.tag, 'GHOST ' + e.nm);
        const k = Math.min(1, delta * 10);
        e.pos.x += (e.tx - e.pos.x) * k;
        e.pos.y += (e.ty - e.pos.y) * k;
        e.pos.z += (e.tz - e.pos.z) * k;
        let dy = (e.tyaw || 0) - e.yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        e.yaw += dy * k;
        e.bob += delta * 2.2;
        e.mesh.position.set(e.pos.x, e.pos.y + 0.15 + Math.sin(e.bob) * 0.12, e.pos.z);
        e.mesh.rotation.set(0, e.yaw, Math.sin(e.bob * 0.7) * 0.06);
        e.mesh.visible = true;
    }
}

const ADMIN_GHOST_PUB_SEC = 0.1;
function updateAdminGhostPublish(delta) {
    if (!adminGhost.active || !adminGhost.ref) return;
    adminGhost.pubT += delta;
    if (adminGhost.pubT < ADMIN_GHOST_PUB_SEC) return;
    adminGhost.pubT = 0;
    if (!adminGhost.visible) return;
    const r = (v) => Math.round(v * 100) / 100;
    const d = { x: r(player.position.x), y: r(player.position.y), z: r(player.position.z), yaw: r(state.yaw) };
    const key = d.x + ',' + d.y + ',' + d.z + ',' + d.yaw;
    if (key === adminGhost.lastPub) return;
    adminGhost.lastPub = key;
    adminGhost.ref.update(d);
}

function setAdminGhostVisible(on) {
    if (!adminGhost.active || !adminGhost.ref) return;
    adminGhost.visible = !!on;
    adminGhost.lastPub = '';
    adminGhost.pubT = ADMIN_GHOST_PUB_SEC;
    adminGhost.ref.update({ v: on ? 1 : 0 });
    adminLogPush('ゴースト: 姿を' + (on ? '見せる' : '隠す'));
    showAdminToast(on ? '試合中の人におばけの姿が見えるようになりました' : '姿を隠しました(相手からは見えません)');
}

function adminTargetRoomId() {
    if (adminGhost.active) return adminGhost.roomId;
    return onlineEnabled && currentRoomId ? currentRoomId : null;
}

function applyAdminCommand(d, fromName) {
    switch (d.c) {
        case 'kill':
            if (!pvp.isDown) {
                pvp.hp = 0;
                updateHpUI();
                handleLocalDeath(localPlayerId, 'admin');
            }
            break;
        case 'hp': {
            if (pvp.isDown) break;
            pvp.hp = Math.max(0, Math.min(pvp.maxHp, pvp.hp + (Number(d.v) || 0)));
            updateHpUI();
            if (pvp.hp <= 0) handleLocalDeath(localPlayerId, 'admin');
            break;
        }
        case 'ammo':
            refillAllGunAmmo();
            refillThrowablesKeepPlaced();
            break;
        case 'bring':
            if (typeof d.x === 'number' && typeof d.z === 'number' && d.g === gameMode) {
                player.position.set(d.x, typeof d.y === 'number' ? d.y : player.position.y, d.z);
                state.velocityY = 0;
                showAdminToast(fromName + ' に呼び寄せられました');
            }
            break;
        case 'aim':
            adminState.aimbot = !!d.v;
            showAdminToast('エイムアシスト超強化が' + (d.v ? 'ON' : 'OFF') + 'になりました');
            break;
        case 'dm':
            showAdminToast(String(d.m || '').slice(0, 200), '管理者 ' + fromName + ' からのDM');
            break;
        case 'announce':
            showAdminAnnounce(String(d.m || '').slice(0, 200), fromName);
            break;
        case 'freeze':
            adminFx.frozen = !!d.v;
            if (adminFx.frozen) {
                state.moveForward = 0;
                state.moveRight = 0;
                state.sliding = false;
            }
            showAdminToast(d.v ? fromName + ' にフリーズされました(動けません)' : 'フリーズが解除されました');
            break;
        case 'launch': {
            if (gameMode === 'lobby') {
                state.velocityY = 22;
                state.onGround = false;
                break;
            }
            const back = new THREE.Vector3(
                -Math.sin(player.rotation.y) * 0.6,
                -0.4,
                -Math.cos(player.rotation.y) * 0.6
            );
            applyBlastKnockback(player.position.clone().add(back), { radius: 3, max: 30, min: 30, boost: 1.6 });
            break;
        }
        case 'blind':
            flashBlind.peak = 1;
            flashBlind.hold = 3;
            flashBlind.fadeTotal = 2;
            flashBlind.fade = 2;
            break;
        case 'disarm':
            adminFx.disarmUntil = Date.now() + ADMIN_DISARM_SEC * 1000;
            if (currentHotbarSlot >= 0) equipHotbarSlot(currentHotbarSlot);
            showAdminToast(ADMIN_DISARM_SEC + '秒間、武器を封印されました');
            break;
        case 'spin':
            adminFx.spinUntil = Date.now() + ADMIN_SPIN_SEC * 1000;
            break;
        case 'nuke':
            explodeGrenade(player.position.clone(), d.from || null, false, true);
            if (!pvp.isDown) {
                pvp.hp = 0;
                updateHpUI();
                handleLocalDeath(localPlayerId, 'admin');
            }
            break;
        case 'vcard':
            hqGive(!!d.v, fromName || '管理者');
            break;
        case 'god':
            adminState.god = !!d.v;
            showAdminToast('ゴッドモードが' + (d.v ? 'ON' : 'OFF') + 'になりました');
            break;
        case 'fly':
            adminState.fly = !!d.v;
            state.velocityY = 0;
            showAdminToast('飛行が' + (d.v ? 'ON(Space上昇 / Shift下降)' : 'OFF') + 'になりました');
            break;
        case 'speed':
            adminState.speed = !!d.v;
            showAdminToast('高速移動が' + (d.v ? 'ON' : 'OFF') + 'になりました');
            break;
        case 'kick':
            adminKickSelf(fromName);
            break;
        case 'slow':
            adminFx.slowUntil = Date.now() + ADMIN_SLOW_SEC * 1000;
            showAdminToast(ADMIN_SLOW_SEC + '秒間、足が遅くなりました');
            break;
        case 'invert':
            adminFx.invertUntil = Date.now() + ADMIN_INVERT_SEC * 1000;
            showAdminToast(ADMIN_INVERT_SEC + '秒間、操作が逆になりました');
            break;
        case 'drain':
            for (const k in HELD_WEAPON_MODELS) {
                const g = HELD_WEAPON_MODELS[k].userData.gun;
                if (!g) continue;
                if (typeof g.magAmmo === 'number') g.magAmmo = 0;
                if (typeof g.reserve === 'number') g.reserve = 0;
            }
            if (typeof duelReserve === 'object' && duelReserve) for (const k in duelReserve) duelReserve[k] = 0;
            for (const k in THROWABLE_CONFIG) throwableAmmo[k] = 0;
            if (typeof renderSlotBarIcons === 'function') renderSlotBarIcons();
            updateAmmoUI();
            showAdminToast('弾を全部抜かれました');
            break;
        case 'lowgrav':
            adminState.lowgrav = !!d.v;
            showAdminToast('低重力が' + (d.v ? 'ON' : 'OFF') + 'になりました');
            break;
    }
    if (d.c !== 'dm' && d.c !== 'announce') adminLogPush('受信: ' + fromName + ' → ' + adminCmdLabel(d));
    renderAdminPanel();
}

function sendAdminCommand(targetId, cmd) {
    if (!localIsAdmin) return false;
    if (localMini) return false;
    if (targetId === localPlayerId) {
        applyAdminCommand(cmd, localPlayerName);
        return true;
    }
    const room = adminTargetRoomId();
    if (!fbDb || !room) return false;
    if (adminBy.srv !== 'a') {
        showAdminToast('このサーバーの準備中です。1分ほど待ってからもう一度押してください');
        return false;
    }
    fbDb.ref('rooms/' + room + '/admin/' + targetId).push(Object.assign({ from: localPlayerId, ts: Date.now() }, cmd));
    return true;
}

function sendAdminCommandToAll(cmd) {
    let n = 0;
    for (const id in remotePlayers) {
        if (remotePlayers[id].remoteGameMode !== gameMode) continue;
        if (sendAdminCommand(id, cmd)) n++;
    }
    return n;
}

function adminTeleportTo(id) {
    const e = remotePlayers[id];
    if (!e || !e.mesh) return;
    if (e.remoteGameMode !== gameMode) {
        showAdminToast('その人は別の場所(' + e.remoteGameMode + ')にいます');
        return;
    }

    const yaw = e.mesh.rotation.y;
    player.position.set(
        e.mesh.position.x - Math.sin(yaw) * 1.5,
        e.mesh.position.y + 0.05,
        e.mesh.position.z - Math.cos(yaw) * 1.5
    );
    state.velocityY = 0;
}

function adminBring(id, angle) {
    const a = typeof angle === 'number' ? state.yaw + angle : state.yaw;
    const r = typeof angle === 'number' ? 2.2 : 1.5;
    sendAdminCommand(id, {
        c: 'bring',
        x: player.position.x + Math.sin(a) * r,
        y: player.position.y + 0.05,
        z: player.position.z + Math.cos(a) * r,
        g: gameMode,
    });
}

function adminBringAll() {
    const ids = Object.keys(remotePlayers).filter((id) => remotePlayers[id].remoteGameMode === gameMode);
    ids.forEach((id, i) => adminBring(id, (i / Math.max(1, ids.length)) * Math.PI * 2));
    return ids.length;
}

function adminTeleportToAim() {
    const eye = player.position.clone().add(new THREE.Vector3(0, EYE_HEIGHT, 0));
    const dir = computeLookDirWorld();
    raycaster.set(eye, dir);
    raycaster.far = ADMIN_TP_RANGE;
    const hits = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.far = Infinity;
    let p;
    if (hits.length) p = hits[0].point.clone().sub(dir.clone().multiplyScalar(0.6));
    else p = eye.clone().add(dir.clone().multiplyScalar(40));
    const gy = groundHeightAt(p.x, p.z, p.y + 1.5);
    player.position.set(p.x, Math.max(gy, Math.min(p.y, gy + 60)), p.z);
    if (!adminState.fly) player.position.y = gy;
    state.velocityY = 0;
}

function refillThrowablesKeepPlaced() {
    for (const k in THROWABLE_CONFIG) throwableAmmo[k] = THROWABLE_CONFIG[k].maxCount;
    if (typeof throwRegen !== 'undefined') resetThrowRegen();
    if (typeof renderSlotBarIcons === 'function') renderSlotBarIcons();
}
