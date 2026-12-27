function applyFlashBlindFrom(pos) {
    camera.updateMatrixWorld(true);
    const eye = camera.getWorldPosition(new THREE.Vector3());
    const toFlash = pos
        .clone()
        .add(new THREE.Vector3(0, 0.15, 0))
        .sub(eye);
    const d = toFlash.length();
    if (d > FLASH.radius) return;
    toFlash.divideScalar(Math.max(d, 0.001));

    raycaster.set(eye, toFlash);
    raycaster.far = d;
    const hits = raycaster.intersectObjects(collidableMeshes, false);
    raycaster.far = Infinity;
    if (hits.length > 0 && hits[0].distance < d - 0.3) return;

    const distK = d <= FLASH.fullRange ? 1 : Math.max(0, 1 - (d - FLASH.fullRange) / (FLASH.radius - FLASH.fullRange));

    const fwd = camera.getWorldDirection(new THREE.Vector3());
    const dot = fwd.dot(toFlash);
    const faceK = dot >= 0.6 ? 1 : dot >= -0.2 ? 0.3 + (0.7 * (dot + 0.2)) / 0.8 : 0.15;
    let k = distK * faceK;
    if (typeof isBlockedBySmoke === 'function' && isBlockedBySmoke(eye, pos)) k *= 0.35;
    if (k < 0.05) return;
    flashBlind.peak = Math.max(flashBlind.hold > 0 || flashBlind.fade > 0 ? flashBlind.peak : 0, Math.min(1, 0.5 + k));
    flashBlind.hold = Math.max(flashBlind.hold, FLASH.blindMax * k);
    flashBlind.fadeTotal = Math.max(flashBlind.fade, FLASH.fadeMax * k + 0.35);
    flashBlind.fade = flashBlind.fadeTotal;
    playFlashRinging(k, FLASH.blindMax * k + FLASH.fadeMax * k + 0.8);
}

const flashBlind = { hold: 0, fade: 0, fadeTotal: 1, peak: 0 };
const flashBlindEl = document.getElementById('flash-blind');
function updateFlashBlind(delta) {
    if (!flashBlindEl) return;
    let op = 0;
    if (flashBlind.hold > 0) {
        flashBlind.hold = Math.max(0, flashBlind.hold - delta);
        op = flashBlind.peak;
    } else if (flashBlind.fade > 0) {
        flashBlind.fade = Math.max(0, flashBlind.fade - delta);
        op = flashBlind.peak * Math.pow(flashBlind.fade / flashBlind.fadeTotal, 1.4);
    }
    if (op > 0.002) {
        flashBlindEl.style.display = 'block';
        flashBlindEl.style.opacity = op.toFixed(3);
    } else if (flashBlindEl.style.display !== 'none') {
        flashBlindEl.style.display = 'none';
        flashBlindEl.style.opacity = '0';
    }
}
function clearFlashBlind() {
    flashBlind.hold = 0;
    flashBlind.fade = 0;
    flashBlind.peak = 0;
    updateFlashBlind(0);
    clearVisionFx();
}

const visionFx = { inSmoke: false, smokeLevel: 0, smokeAfter: 0, blurPx: -1, t: 0 };
const smokeHazeEl = document.getElementById('smoke-haze');
function eyeInSmoke() {
    if (!smokeZones.length) return false;
    const eye = camera.getWorldPosition(new THREE.Vector3());
    for (const z of smokeZones) {
        if (z.age < SMOKE.growTime * 0.4) continue;
        const fade = Math.min(1, z.life / SMOKE.fadeTime);
        if (fade < 0.3) continue;
        const flat = Math.hypot(eye.x - z.pos.x, eye.z - z.pos.z);
        if (flat < z.radius * 0.95 && eye.y - z.pos.y < z.radius * 1.1 + 0.6) return true;
    }
    return false;
}
function setVisionEl(el, op, tf) {
    if (!el) return;
    if (op > 0.003) {
        if (el.style.display !== 'block') el.style.display = 'block';
        el.style.opacity = op.toFixed(3);
        if (tf !== undefined) el.style.transform = tf;
    } else if (el.style.display !== 'none') {
        el.style.display = 'none';
        el.style.opacity = '0';
    }
}

const DMG_DIR = { holdSec: 3.0, fadeSec: 0.5, max: 6, popSec: 0.18 };
const dmgDirLayerEl = document.getElementById('dmg-dir-layer');
const dmgDirEntries = new Map();
const dmgDirFwd = new THREE.Vector3();
function makeDmgDirArc() {
    const el = document.createElement('div');
    el.className = 'dd-arc';

    const P = (r, deg) => {
        const a = ((deg - 90) * Math.PI) / 180;
        return (50 + 50 * r * Math.cos(a)).toFixed(2) + ' ' + (50 + 50 * r * Math.sin(a)).toFixed(2);
    };
    const gid = 'ddg' + Math.random().toString(36).slice(2, 8);
    el.innerHTML =
        '<svg viewBox="0 0 100 100"><defs><linearGradient id="' +
        gid +
        '" x1="0" x2="1" y1="0" y2="0">' +
        '<stop offset="0" stop-color="#ff2a2a" stop-opacity="0"/><stop offset="0.3" stop-color="#ff2a2a" stop-opacity="0.85"/>' +
        '<stop offset="0.5" stop-color="#ff4040" stop-opacity="1"/><stop offset="0.7" stop-color="#ff2a2a" stop-opacity="0.85"/>' +
        '<stop offset="1" stop-color="#ff2a2a" stop-opacity="0"/></linearGradient></defs>' +
        '<path d="M ' +
        P(1, -24) +
        ' A 50 50 0 0 1 ' +
        P(1, 24) +
        ' L ' +
        P(0.8, 24) +
        ' A 40 40 0 0 0 ' +
        P(0.8, -24) +
        ' Z" fill="url(#' +
        gid +
        ')"/>' +
        '<path d="M ' +
        P(0.8, -5) +
        ' L ' +
        P(0.72, 0) +
        ' L ' +
        P(0.8, 5) +
        ' Z" fill="#ff3434"/></svg>';
    dmgDirLayerEl.appendChild(el);
    return el;
}
function noteDamageDirection(fromId, srcPos) {
    if (!dmgDirLayerEl) return;
    if (fromId && fromId === localPlayerId) return;
    const remoteMesh = fromId && remotePlayers[fromId] && remotePlayers[fromId].mesh;
    if (!remoteMesh && !srcPos) return;
    const key = fromId || 'p' + Math.round(srcPos.x) + ',' + Math.round(srcPos.z);
    let e = dmgDirEntries.get(key);
    if (!e) {
        if (dmgDirEntries.size >= DMG_DIR.max) {
            let oldKey = null,
                oldT = Infinity;
            for (const [k, v] of dmgDirEntries)
                if (v.t < oldT) {
                    oldT = v.t;
                    oldKey = k;
                }
            e = dmgDirEntries.get(oldKey);
            dmgDirEntries.delete(oldKey);
        } else e = { el: makeDmgDirArc(), lastTf: '', lastOp: -1 };
        dmgDirEntries.set(key, e);
        e.el.style.display = 'block';
    }
    e.fromId = fromId || null;
    e.pos = { x: (srcPos || remoteMesh.position).x, z: (srcPos || remoteMesh.position).z };
    e.t = DMG_DIR.holdSec;
    e.pop = DMG_DIR.popSec;
}
function clearDamageDirections() {
    for (const e of dmgDirEntries.values()) {
        e.el.remove();
    }
    dmgDirEntries.clear();
}
function updateDamageDirections(delta) {
    if (!dmgDirEntries.size) return;
    if (pvp.isDown) {
        clearDamageDirections();
        return;
    }
    camera.getWorldDirection(dmgDirFwd);
    const fl = Math.hypot(dmgDirFwd.x, dmgDirFwd.z) || 1,
        fx = dmgDirFwd.x / fl,
        fz = dmgDirFwd.z / fl;
    const me = player.position;
    for (const [key, e] of dmgDirEntries) {
        e.t -= delta;
        e.pop = Math.max(0, e.pop - delta);
        if (e.t <= 0) {
            e.el.remove();
            dmgDirEntries.delete(key);
            continue;
        }

        const rm = e.fromId && remotePlayers[e.fromId] && remotePlayers[e.fromId].mesh;
        if (rm) {
            e.pos.x = rm.position.x;
            e.pos.z = rm.position.z;
        }
        const dx = e.pos.x - me.x,
            dz = e.pos.z - me.z;

        const ang = Math.atan2(dx * -fz + dz * fx, dx * fx + dz * fz);
        const sc = 1 + 0.12 * (e.pop / DMG_DIR.popSec);
        const tf = 'rotate(' + ((ang * 180) / Math.PI).toFixed(1) + 'deg) scale(' + sc.toFixed(3) + ')';
        const op = Math.min(1, e.t / DMG_DIR.fadeSec);
        if (tf !== e.lastTf) {
            e.el.style.transform = tf;
            e.lastTf = tf;
        }
        if (Math.abs(op - e.lastOp) > 0.01) {
            e.el.style.opacity = op.toFixed(2);
            e.lastOp = op;
        }
    }
}
function updateVisionFx(delta) {
    visionFx.t += delta;

    const inside = !pvp.isDown && eyeInSmoke();
    if (inside) {
        visionFx.smokeLevel = Math.min(1, visionFx.smokeLevel + delta * 4);
        visionFx.smokeAfter = SMOKE.afterSec;
    } else if (visionFx.smokeAfter > 0) {
        visionFx.smokeAfter = Math.max(0, visionFx.smokeAfter - delta);

        const r = visionFx.smokeAfter / SMOKE.afterSec;
        visionFx.smokeLevel = Math.min(visionFx.smokeLevel, r > 0.5 ? 1 : r * 2);
    } else visionFx.smokeLevel = Math.max(0, visionFx.smokeLevel - delta * 2);
    visionFx.inSmoke = inside;
    const sm = visionFx.smokeLevel;
    setVisionEl(
        smokeHazeEl,
        sm * 0.92,
        'translate(' +
            (Math.sin(visionFx.t * 0.7) * 2).toFixed(2) +
            '%,' +
            (Math.cos(visionFx.t * 0.5) * 1.5).toFixed(2) +
            '%) scale(' +
            (1.04 + Math.sin(visionFx.t * 0.9) * 0.03).toFixed(3) +
            ')'
    );

    const px = Math.round(sm * 7 * 2) / 2;
    if (px !== visionFx.blurPx) {
        visionFx.blurPx = px;
        renderer.domElement.style.filter = px > 0 ? 'blur(' + px + 'px)' : '';
    }
}
function clearVisionFx() {
    visionFx.smokeLevel = 0;
    visionFx.smokeAfter = 0;
    if (typeof updateVisionFx === 'function') updateVisionFx(0);
}

function refillFlareGunAmmo() {
    const gunData = heldFlareGunModel.userData;
    const g = gunData.gun;
    if (flareReloadAnim.active) abortFlareReload();
    g.chamber = 'LIVE';
    g.magAmmo = g.maxAmmo - 1;
    g.breakOpen = 0;
    g.spinAngle = 0;
    g.spinYaw = 0;
    g.barrelTilt = 0;
    g.firing = false;
    g.reloading = false;
    g.lastFireTime = -999;

    if (gunData.loadedShell && gunData.loadedShell.parent) gunData.loadedShell.parent.remove(gunData.loadedShell);
    const shell = gunData.createFlareShell(false);
    shell.position.set(0, 0.35, 0.01);
    gunData.barrelContent.add(shell);
    gunData.loadedShell = shell;
    applyFlareTransforms(gunData);
    if (typeof updateAmmoUI === 'function') updateAmmoUI();
}

function resetThrowables() {
    for (let i = projectiles.length - 1; i >= 0; i--) {
        scene.remove(projectiles[i].mesh);

        if (projectiles[i].light) {
            releasePoolLight(projectiles[i].light);
            projectiles[i].light = null;
        }
    }
    projectiles.length = 0;
    for (let i = fireZones.length - 1; i >= 0; i--) removeFireZone(i);
    for (let i = smokeZones.length - 1; i >= 0; i--) removeSmokeZone(i);

    if (typeof clearAllFlareEffects === 'function') clearAllFlareEffects();
    if (typeof clearAllBullets === 'function') clearAllBullets();
    if (typeof clearIceChunks === 'function') clearIceChunks();
    if (typeof refillFlareGunAmmo === 'function') refillFlareGunAmmo();
    clearAllFxParticles();
    throwAnim.active = false;
    throwAnim.progress = 0;
    throwAnim.phase = 'throw';
    throwAnim.cooldownLeft = 0;
    throwAnim.released = false;
    camShake.power = 0;
    refillThrowables();
}

function handleRemoteThrowEvent(data) {
    const entry = remotePlayers[data.from];
    if (!entry) return;
    if (entry.remoteGameMode !== gameMode) return;
    entry.throwAnim.active = true;
    entry.throwAnim.t = 0;
    entry.throwAnim.progress = 0;

    const pos = new THREE.Vector3(data.px, data.py, data.pz);
    const vel = new THREE.Vector3(data.vx, data.vy, data.vz);
    const kind = data.weaponKind;
    setTimeout(
        () => {
            if (!remotePlayers[data.from]) return;
            const pr = spawnProjectile(kind, pos, vel, data.from, false);
            if (kind === 'grenade' && data.ck > 0) pr.life = data.ck;
        },
        Math.max(0, THROW_ANIM.releaseTime - 0.06) * 1000
    );
}

function handleRemoteDetonateEvent(data) {
    const pos = new THREE.Vector3(data.px, data.py, data.pz);

    let bestI = -1,
        bestD = 1e9;
    for (let i = 0; i < projectiles.length; i++) {
        const p = projectiles[i];
        const matchKind =
            data.weaponKind === 'flaregun'
                ? 'flare'
                : data.weaponKind === 'cooler'
                  ? 'freeze'
                  : data.weaponKind === 'exogun'
                    ? 'exo'
                    : data.weaponKind;
        if (p.isLocalOwner || p.ownerId !== data.from || p.kind !== matchKind) continue;
        const d = p.pos.distanceTo(pos);
        if (d < bestD) {
            bestD = d;
            bestI = i;
        }
    }
    if (bestI >= 0) {
        scene.remove(projectiles[bestI].mesh);
        if (projectiles[bestI].light) {
            releasePoolLight(projectiles[bestI].light);
            projectiles[bestI].light = null;
        }
        projectiles.splice(bestI, 1);
    }
    if (data.weaponKind === 'flaregun') igniteFlareZone(pos, data.from, false);
    else if (data.weaponKind === 'rpg') explodeRpg(pos, data.from, false, null);
    else if (data.weaponKind === 'launcher') explodeGl(pos, data.from, false, null);
    else if (data.weaponKind === 'cooler') shatterCoolerOrb(pos, data.from, false, null);
    else if (data.weaponKind === 'exogun') burstExoOrb(pos, data.from, false, null, null);
    else if (data.weaponKind === 'orbital') handleRemoteOrbDetonate(data);
    else if (data.weaponKind === 'warpstone') handleRemoteWarpArrive(data);
    else if (data.weaponKind === 'molotov') shatterMolotov(pos, data.from, false);
    else if (data.weaponKind === 'smoke') popSmokeGrenade(pos, data.from, false);
    else if (data.weaponKind === 'flash') popFlashbang(pos, data.from, false);
    else explodeGrenade(pos, data.from, false);
}

function handleRemotePlaceEvent(data) {
    if (data.weaponKind !== 'satchel') return;
    const pos = new THREE.Vector3(data.px, data.py, data.pz);
    let bestI = -1,
        bestD = 1e9;
    for (let i = 0; i < projectiles.length; i++) {
        const p = projectiles[i];
        if (p.isLocalOwner || p.ownerId !== data.from || p.kind !== 'satchel') continue;
        const d = p.pos.distanceTo(pos);
        if (d < bestD) {
            bestD = d;
            bestI = i;
        }
    }
    if (bestI >= 0) {
        scene.remove(projectiles[bestI].mesh);
        projectiles.splice(bestI, 1);
    } else {
        let bestS = -1,
            bestSD = 1e9;
        for (let j = 0; j < placedSatchels.length; j++) {
            const ps = placedSatchels[j];
            if (!ps.provisional || ps.ownerId !== data.from) continue;
            const d = ps.pos.distanceTo(pos);
            if (d < bestSD) {
                bestSD = d;
                bestS = j;
            }
        }
        if (bestS >= 0) {
            const ps = placedSatchels[bestS];
            if (ps.mesh.parent) ps.mesh.parent.remove(ps.mesh);
            placedSatchels.splice(bestS, 1);
        }
    }

    if (data.sh && Array.isArray(data.sl) && data.sl.length >= 2) {
        const stuck = attachSatchelToShield(
            data.sh,
            data.ss === 'back' ? 'back' : 'held',
            new THREE.Vector3(data.sl[0], data.sl[1], 0),
            data.sf === -1 ? -1 : 1,
            data.from,
            false
        );
        if (stuck) return;
    }
    placeSatchel(pos, data.from, false);
}

function handleRemoteSatchelDetonateEvent(data) {
    const positions = Array.isArray(data.pts) ? data.pts : [];
    const pts = [];
    for (const arr of positions) {
        if (!Array.isArray(arr) || arr.length < 3) continue;
        pts.push(new THREE.Vector3(arr[0], arr[1], arr[2]));
    }
    explodeSatchelGroup(pts, data.from, false);
    applySatchelBlastKnockback(pts);
    removePlacedSatchelsMatching(data.from, pts);

    for (const pt of pts) {
        let bi = -1,
            bd = 4.0;
        for (let i = 0; i < projectiles.length; i++) {
            const pr = projectiles[i];
            if (pr.kind !== 'satchel' || pr.isLocalOwner || pr.ownerId !== data.from) continue;
            const d = pr.pos.distanceTo(pt);
            if (d < bd) {
                bd = d;
                bi = i;
            }
        }
        if (bi >= 0) {
            const pr = projectiles[bi];
            if (pr.light) {
                releasePoolLight(pr.light);
                pr.light = null;
            }
            if (pr.mesh.parent) pr.mesh.parent.remove(pr.mesh);
            projectiles.splice(bi, 1);
        }
    }

    if (typeof data.rn === 'number') {
        const rem = (Array.isArray(data.rem) ? data.rem : [])
            .filter((a) => Array.isArray(a) && a.length >= 3)
            .map((a) => new THREE.Vector3(a[0], a[1], a[2]));
        const wp = new THREE.Vector3();
        for (let i = placedSatchels.length - 1; i >= 0; i--) {
            const sc = placedSatchels[i];
            if (sc.ownerId !== data.from) continue;
            if (sc.host && sc.mesh.parent) sc.mesh.getWorldPosition(wp);
            else wp.copy(sc.pos);
            if (rem.some((r) => r.distanceTo(wp) < (sc.host ? 1.5 : 0.6))) continue;
            if (sc.mesh.parent) sc.mesh.parent.remove(sc.mesh);
            placedSatchels.splice(i, 1);
        }
    }
}
