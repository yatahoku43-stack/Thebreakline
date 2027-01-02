const IRON_SIGHT_CONFIG = {
    glock: { fov: 54, eyeDist: 0.55, speed: 13 },
    ar: { fov: 50, eyeDist: 0.27, speed: 11 }, // 輪の照準なので、目を近づける
    burst: { fov: 48, eyeDist: 0.6, speed: 11 },
    dmr: { fov: 32, eyeDist: 0.24, speed: 10 }, // 低倍率2.4倍(標準70)。スコープの筒をそのまま覗く(筒は中空で、HUDは出さない)
    shotgun: { fov: 58, eyeDist: 0.5, speed: 11 },
    wildcat: { fov: 52, eyeDist: 0.24, speed: 14 }, // 輪の照準なので、目を近づける
    exogun: { fov: 54, eyeDist: 0.55, speed: 12 },
    erifle: { fov: 50, eyeDist: 0.44, speed: 11 },
    uzi: { fov: 54, eyeDist: 0.25, speed: 14 }, // 輪の照準なので、目を近づける
    // hip: 覗かずに寄るだけ。銃の構えもレティクルもそのまま
    epistol: { fov: 52, speed: 14, hip: true },
    rpg: { fov: 48, speed: 11, hip: true },
};

function ironSightConfigOf(kind) {
    return IRON_SIGHT_CONFIG[kind] || null;
}

function hipAdsNow() {
    return isHolding('epistol') || isHolding('rpg');
}

function sightK() {
    return adsBlend > 0 && hipAdsNow() ? 0 : adsBlend;
} // 銃を目の前へ持ってくる割合(寄るだけの銃では0のまま)

function adsCapableKind() {
    const kind = isHolding('rpg') ? 'rpg' : equippedGunKind();
    if (!kind) return null;
    if (kind === 'sniper' || kind === 'crossbow' || IRON_SIGHT_CONFIG[kind]) return kind;
    return null;
}

function isIronSightAdsNow() {
    return state.adsActive && !hipAdsNow() && !!ironSightConfigOf(equippedGunKind());
}

function canStartAds() {
    if (!adsCapableKind()) return false;
    if (equipAnim.state !== 'idle') return false;
    if (pvp.isDown || duelFreezeMovement) return false;
    if (adsReloadLock()) return false;
    return true;
}

function adsReloadLock() {
    return runCarryIsReloading(player);
}

const scopeOverlayEl = document.getElementById('scope-overlay');
const adsBtnEl = document.getElementById('ads-btn');

function setAdsActive(active) {
    if (active && shotgunAction.active && shotgunAction.kind === 'inspect') abortLocalShotgunAction();
    const next = !!active && canStartAds();
    if (state.adsActive === next) return;
    state.adsActive = next;

    const xbowScope = next && isHolding('crossbow');
    const scoped = next && (isSniperHeldNow() || xbowScope);
    if (scopeOverlayEl) {
        scopeOverlayEl.classList.toggle('active', scoped);
        scopeOverlayEl.classList.toggle('wide', xbowScope);
    }
    if (adsBtnEl) adsBtnEl.classList.toggle('active', next);

    if (player.userData.heldGun) {
        player.userData.heldGun.visible = !scoped;
    }
    if (crosshairEl && next && !hipAdsNow() && !cfg.chAds) crosshairEl.style.display = 'none';

    if (shotgunCrosshairEl && next) shotgunCrosshairEl.style.display = 'none';
    if (!next) resetAdsRig();
}

const adsSightLineCache = new WeakMap();

function sightTipLocal(gunModel, sightMesh) {
    if (sightMesh.geometry && !sightMesh.geometry.boundingBox) sightMesh.geometry.computeBoundingBox();
    const topY = sightMesh.geometry && sightMesh.geometry.boundingBox ? sightMesh.geometry.boundingBox.max.y : 0;
    return gunModel.worldToLocal(sightMesh.localToWorld(new THREE.Vector3(0, topY, 0)));
}

function getAdsSightLine(gunModel) {
    if (!gunModel) return null;
    if (adsSightLineCache.has(gunModel)) return adsSightLineCache.get(gunModel);
    const ud = gunModel.userData;
    let line = null;
    if (ud && ud.adsRearSight && ud.adsFrontSight) {
        const uk = ud.isUzi ? ud.kickGroup.rotation : null,
            ux = uk ? uk.x : 0;
        if (uk) uk.x = 0; // 撃っている最中に初めてのぞいても、跳ねていない時の線を覚える
        gunModel.updateMatrixWorld(true);
        const rear = sightTipLocal(gunModel, ud.adsRearSight);
        const front = sightTipLocal(gunModel, ud.adsFrontSight);
        const dir = front.clone().sub(rear).normalize();
        line = {
            rear,
            front,
            dir,

            fix: new THREE.Quaternion().setFromUnitVectors(dir, new THREE.Vector3(0, 0, 1)),
        };
        if (uk) uk.x = ux;
    }
    adsSightLineCache.set(gunModel, line);
    return line;
}

const FP_CAMERA_BACK = 0.18;
const FP_CAMERA_DROP = 0.28;

function computeRenderEyeWorld() {
    const dropY = cameraSlideDrop + cameraCrouchDrop + cameraStepLag;
    return player.localToWorld(new THREE.Vector3(0, EYE_HEIGHT - dropY - FP_CAMERA_DROP, -FP_CAMERA_BACK));
}

function computeLookDirWorld() {
    return new THREE.Vector3(
        Math.sin(state.yaw) * Math.cos(state.pitch),
        Math.sin(state.pitch),
        Math.cos(state.yaw) * Math.cos(state.pitch)
    );
}

function resetAdsRig() {
    const data = player.userData;
    if (!data || !data.aimPitchPivot) return;
    if (data.adsPivotBaseY === undefined) return;
    data.aimPitchPivot.rotation.x = 0;
    data.aimPitchPivot.position.set(0, data.adsPivotBaseY, 0);
    data.gunAimPitch = 0;
}

function computeAdsGunOriginTarget(gun, line, cfg, aimPitch, sightBlend) {
    const gunQuat = computeGunForwardWorldQuat(player.rotation.y, aimPitch);
    if (sightBlend > 0.0001) gunQuat.multiply(new THREE.Quaternion().slerp(line.fix, sightBlend));

    const rearOffset = line.rear.clone().multiplyScalar(gun.scale.x).applyQuaternion(gunQuat);
    const sightTarget = computeRenderEyeWorld().addScaledVector(
        new THREE.Vector3(Math.sin(state.yaw), 0, Math.cos(state.yaw)),
        cfg.eyeDist
    ); // 上下は applyFpViewRig がまとめて付ける
    sightTarget.y += cameraStepLag; // 段差の遅れは、最後に applyStepLagToArms が腕ごと付ける。ここでも引くと二重になり、登る間だけ銃がずれる
    return sightTarget.sub(rearOffset);
}

function applyAdsRigAlignment(mesh, blend) {
    const data = mesh.userData;
    const gun = data.heldGun;
    if (!gun || !data.aimPitchPivot) return;
    const pivot = data.aimPitchPivot;
    if (data.adsPivotBaseY === undefined) data.adsPivotBaseY = pivot.position.y;
    const resetRig = () => {
        pivot.rotation.x = 0;
        pivot.position.set(0, data.adsPivotBaseY, 0);
    };
    if (!(blend > 0.0001)) {
        resetRig();
        return;
    }
    const line = getAdsSightLine(gun);
    const cfg = ironSightConfigOf(equippedGunKind());
    const attach = data.gunAttachPoints && data.gunAttachPoints[weaponHandIndex(gun)];
    if (!line || !cfg || !attach) {
        resetRig();
        return;
    }

    const gunOriginAt = () => attach.localToWorld(new THREE.Vector3(fpGunBob.x, fpGunBob.y, fpGunBob.z));
    const want = computeAdsGunOriginTarget(gun, line, cfg, data.gunAimPitch || 0, blend);

    resetRig();
    mesh.updateMatrixWorld(true);
    const pivotPos = pivot.getWorldPosition(new THREE.Vector3());
    const pivotQuat = pivot.getWorldQuaternion(new THREE.Quaternion()).invert();
    const vNow = gunOriginAt().sub(pivotPos).applyQuaternion(pivotQuat);
    const vWant = want.clone().sub(pivotPos).applyQuaternion(pivotQuat);

    let lift = Math.atan2(vWant.z, vWant.y) - Math.atan2(vNow.z, vNow.y);
    while (lift > Math.PI) lift -= Math.PI * 2;
    while (lift < -Math.PI) lift += Math.PI * 2;
    pivot.rotation.x = lift * blend;

    mesh.updateMatrixWorld(true);
    const deltaWorld = want.sub(gunOriginAt());
    const upperQuat = new THREE.Quaternion();
    (data.upperBody || mesh).getWorldQuaternion(upperQuat);
    const deltaLocal = deltaWorld.applyQuaternion(upperQuat.invert()).multiplyScalar(blend);
    pivot.position.set(deltaLocal.x, data.adsPivotBaseY + deltaLocal.y, deltaLocal.z);
    mesh.updateMatrixWorld(true);
}

function toggleAds() {
    if (chtAds()) return;

    if (isKatanaHeldNow()) {
        tryKatanaParry();
        return;
    }

    if (isTrowelHeldNow()) {
        tryTrowelBuild();
        return;
    }

    if (isSickleHeldNow()) {
        startSickleDash();
        return;
    }

    if (isKnifeHeldNow()) {
        tryKnifeThrust();
        return;
    }

    if (isChainsawHeldNow()) {
        toggleChainsawRev();
        return;
    }

    if (heldThrowableKind() === 'satchel') {
        trySatchelDetonate();
        return;
    }
    if (grappledStunned()) return;
    if (isLanceHeldNow()) {
        pressLanceAds();
        return;
    }
    if (isMedkitHeldNow()) {
        tryMedkitQuickHeal();
        return;
    }
    if (isGrapplerHeldNow()) return;
    if (isBriefcaseHeldNow()) {
        pressBriefcaseAds();
        return;
    }
    if (isHolding('dagger')) return;
    if (isHolding('gunblade')) {
        startGunbladeDash();
        return;
    }

    if (isFistHeldNow()) return;

    if (isRevolverHeldNow()) {
        if (isRevolverFanning()) stopRevolverFanning();
        else startRevolverFanning();
        return;
    }
    setAdsActive(!state.adsActive);
}

function computeScopeGlintIntensity(t) {
    const slow = 0.7 + 0.25 * Math.sin(t * 1.6);
    const glintPhase = (t % 1.8) / 1.8;
    const glint = glintPhase < 0.28 ? Math.sin((glintPhase / 0.28) * Math.PI) * 1.0 : 0;
    return Math.max(0, Math.min(1.6, slow + glint));
}

const SCOPE_GLINT_BASE_SIZE = 0.42;
function createScopeGlintSprite() {
    const mat = new THREE.SpriteMaterial({
        map: scopeGlintTexture,
        color: 0xf6ffd0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: true,
        fog: false,
        blending: THREE.AdditiveBlending,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(SCOPE_GLINT_BASE_SIZE, SCOPE_GLINT_BASE_SIZE, 1);
    sprite.userData.glintBaseSize = SCOPE_GLINT_BASE_SIZE;
    sprite.renderOrder = 999;
    return sprite;
}

function updateScopeGlintDistanceScale(sprite) {
    const base = sprite.userData.glintBaseSize || SCOPE_GLINT_BASE_SIZE;
    const d = sprite.position.distanceTo(camera.position);
    const boost = Math.min(2.5, Math.max(1, d / 12));
    const sz = base * boost;
    sprite.scale.set(sz, sz, 1);
}

const scopeGlintTexture = (() => {
    const size = 256;
    const cnv = document.createElement('canvas');
    cnv.width = size;
    cnv.height = size;
    const ctx = cnv.getContext('2d');
    const cx = size / 2,
        cy = size / 2;
    fillAdditiveCanvasBlack(ctx, size, size);

    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, size / 2);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.12, 'rgba(255,255,255,1)');
    glow.addColorStop(0.3, 'rgba(240,255,190,0.85)');
    glow.addColorStop(0.6, 'rgba(234,255,176,0.35)');
    glow.addColorStop(1, 'rgba(234,255,176,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    ctx.globalCompositeOperation = 'lighter';
    function ray(angle, len, width, alpha) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        const g = ctx.createLinearGradient(-len, 0, len, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,' + alpha + ')');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-len, 0);
        ctx.lineTo(0, -width);
        ctx.lineTo(len, 0);
        ctx.lineTo(0, width);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    ray(0, size * 0.5, 7, 1.0);
    ray(Math.PI / 2, size * 0.5, 7, 1.0);
    ray(Math.PI / 4, size * 0.34, 4, 0.7);
    ray(-Math.PI / 4, size * 0.34, 4, 0.7);
    const tex = new THREE.CanvasTexture(cnv);
    return tex;
})();

const LOCAL_GLINT_ONLY_LAYER = 31;
const localScopeGlintSprite = createScopeGlintSprite();
localScopeGlintSprite.layers.set(LOCAL_GLINT_ONLY_LAYER);
scene.add(localScopeGlintSprite);
localScopeGlintSprite.visible = false;
let localGlintTime = 0;

function updateLocalScopeGlint(delta) {
    const holdingSniper = isSniperHeldNow();
    const lensMesh = heldRifleModel.userData.scopeFrontLensMesh;
    if (!holdingSniper || !state.adsActive || !lensMesh) {
        localScopeGlintSprite.visible = false;
        return;
    }
    localGlintTime += delta;
    lensMesh.updateMatrixWorld(true);
    const worldPos = new THREE.Vector3();
    lensMesh.getWorldPosition(worldPos);
    localScopeGlintSprite.position.copy(worldPos);
    updateScopeGlintDistanceScale(localScopeGlintSprite);
    const intensity = computeScopeGlintIntensity(localGlintTime);
    localScopeGlintSprite.material.opacity = intensity;
    localScopeGlintSprite.visible = intensity > 0.02;
}

const activeCasings = [];

let fpArmBobPhase = 0;
const fpRecoilOffset = { y: 0, z: 0 };
let fpRecoilPitch = 0;
const fpGunBob = { x: 0, y: 0, z: 0 };

let cameraSlideDrop = 0;
const CAMERA_SLIDE_DROP_TARGET = 0.42;
const CAMERA_SLIDE_DROP_SPEED = 10;

let cameraCrouchDrop = 0;

let cameraStepLag = 0;
let cameraStepPrevY = null;
let cameraStepPrevTerrainY = 0;

const FOREST_SLOPE_SNAP = 0.35;
const CAMERA_STEP_LAG_SPEED = 14;
const CAMERA_STEP_LAG_MAX = 0.5;
const CAMERA_CROUCH_DROP_TARGET = 0.45;
const CAMERA_CROUCH_DROP_SPEED = 9;
const CROUCH_MOVE_SPEED_MULT = 0.5;

const reloadAnim = {
    active: false,
    phase: 'idle',
    t: 0,
    progress: 0,
    gunData: null,
    isRifle: false,
    isAR: false,
};
