const AR_RPM = 600;
function stopAutoFireHold() {
    cht.hold = false;
    if (typeof burstState !== 'undefined') burstState.hold = false;
    if (arAutoFireActive) {
        if (arAutoFireActive.rafId !== null) cancelAnimationFrame(arAutoFireActive.rafId);
        arAutoFireActive = null;
    }
}

function startSickleFireHold() {}

function stopSickleFireHold() {}

const rifleBoltAnim = {
    active: false,
    progress: 0,
};

const RIFLE_BOLT_CYCLE_DURATION = 1.08;

function applyGunTransforms(gunData) {
    const g = gunData.gun;
    gunData.slideGroup.position.z = -g.slidePos * 0.52;
    gunData.barrelGroup.rotation.x = -g.barrelTilt * 0.35; // 後ろへ下がる間、銃身の先が少しだけ上を向く
    gunData.barrelGroup.position.y = -g.barrelTilt * 0.1;
    gunData.strikerGroup.position.z = g.isCocked ? -0.08 : 0;
    if (gunData.extractorMesh) {
        gunData.extractorMesh.position.x = g.chamber === 'LIVE' ? 0.184 : 0.176;
    }
    if (gunData.chamberRound) {
        gunData.chamberRound.visible = g.chamber === 'LIVE';

        gunData.chamberRound.position.z = GLOCK_CHAMBER_ROUND_Z - Math.min(g.slidePos * 0.52, 0.05);
    }
}

function ejectRoundPhysics(gunData, isLive) {
    player.updateMatrixWorld(true);
    const localPos = new THREE.Vector3(0.14, 0.38, -0.08);
    const worldPos = gunData.glockGroup.localToWorld(localPos.clone());

    let mesh;
    if (isLive) {
        mesh = build9mmRoundForGun(gunData.brassMat, gunData.tipMat);
    } else {
        const casingGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.28, 16);
        mesh = new THREE.Mesh(casingGeo, gunData.brassMat);
        mesh.rotation.x = Math.PI / 2;
    }

    gunData.glockGroup.getWorldQuaternion(mesh.quaternion);
    const worldScale = new THREE.Vector3();
    gunData.glockGroup.getWorldScale(worldScale);
    mesh.scale.copy(worldScale);
    mesh.position.copy(worldPos);
    scene.add(mesh);

    const rightDir = new THREE.Vector3(1, 0, 0).applyQuaternion(
        gunData.glockGroup.getWorldQuaternion(new THREE.Quaternion())
    );
    const upDir = new THREE.Vector3(0, 1, 0);
    const vel = rightDir.multiplyScalar(1.6 + Math.random() * 0.6).add(upDir.multiplyScalar(2.2 + Math.random() * 0.6));
    const rotVel = new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
    );

    activeCasings.push({ mesh, vel, rotVel, bounces: 0 });
    gunAudio.playShellBounce();
}

const MUZZLE_FLASH_ENABLED = true;
const MUZZLE_FLASH_LEGACY = false;
const MUZZLE_FLASH_DURATION = 0.055;
let _muzzleFlashTex = null,
    _muzzleCoreTex = null;
function getMuzzleFlashTexture() {
    if (_muzzleFlashTex) return _muzzleFlashTex;
    const size = 128,
        c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d'),
        m = size / 2;
    fillAdditiveCanvasBlack(ctx, size, size);
    const rg = ctx.createRadialGradient(m, m, 0, m, m, m * 0.55);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.35, 'rgba(255,255,255,0.6)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, size, size);

    ctx.globalCompositeOperation = 'lighter';
    const spikes = [
        [0, 1.0],
        [0.42, 0.5],
        [0.9, 0.78],
        [1.3, 0.45],
        [1.57, 0.95],
        [2.05, 0.55],
        [2.4, 0.7],
        [2.9, 0.48],
        [3.3, 1.0],
        [3.9, 0.66],
        [4.3, 0.5],
        [4.71, 0.92],
        [5.2, 0.56],
        [5.6, 0.8],
    ];
    for (const [a, len] of spikes) {
        ctx.save();
        ctx.translate(m, m);
        ctx.rotate(a);
        const L = m * len,
            W = 3.4;
        const lg = ctx.createLinearGradient(0, 0, L, 0);
        lg.addColorStop(0, 'rgba(255,255,255,0.95)');
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.moveTo(0, -W);
        ctx.lineTo(L, 0);
        ctx.lineTo(0, W);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    _muzzleFlashTex = new THREE.CanvasTexture(c);
    return _muzzleFlashTex;
}

function getMuzzleCoreTexture() {
    if (_muzzleCoreTex) return _muzzleCoreTex;
    const size = 64,
        c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d'),
        m = size / 2;
    fillAdditiveCanvasBlack(ctx, size, size);
    const rg = ctx.createRadialGradient(m, m, 0, m, m, m);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.4, 'rgba(255,255,255,0.7)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, size, size);
    _muzzleCoreTex = new THREE.CanvasTexture(c);
    return _muzzleCoreTex;
}

function muzzleFlashWorldSize(gunData) {
    if (gunData.isShotgun) return 0.46;
    if (gunData.isRifle && !gunData.isAR) return 0.5;
    if (gunData.isAR) return 0.36;
    if (gunData.isRevolver) return 0.38;
    if (gunData.isWildcat) return 0.3;
    if (gunData.isUzi) return 0.24;
    return 0.28;
}

function getMuzzleLocalPoint(gunData) {
    if (gunData._muzzleLocal) return gunData._muzzleLocal;
    const host = gunData.muzzleLightHost;
    const hint = gunData.muzzleLightLocalPos;
    const dir = hint.z >= 0 ? 1 : -1;
    host.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(host.matrixWorld).invert();
    const pts = [];
    const v = new THREE.Vector3();
    host.traverse((o) => {
        if (!o.isMesh || !o.visible || !o.geometry || !o.geometry.attributes.position) return;
        const mat = o.material;
        if (mat && !Array.isArray(mat) && mat.transparent && mat.opacity <= 0.01) return;
        const m = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
        wltEach(o, m, (pos, pm) => {
            for (let i = 0; i < pos.count; i++) {
                v.fromBufferAttribute(pos, i).applyMatrix4(pm);
                pts.push(v.x, v.y, v.z * dir);
            }
        });
    });
    if (!pts.length) {
        gunData._muzzleLocal = hint.clone();
        return gunData._muzzleLocal;
    }
    let maxZ = -Infinity,
        minZ = Infinity;
    for (let i = 2; i < pts.length; i += 3) {
        maxZ = Math.max(maxZ, pts[i]);
        minZ = Math.min(minZ, pts[i]);
    }
    const band = Math.max(0.02, (maxZ - minZ) * 0.03);
    let sx = 0,
        sy = 0,
        n = 0;
    for (let i = 0; i < pts.length; i += 3)
        if (pts[i + 2] >= maxZ - band) {
            sx += pts[i];
            sy += pts[i + 1];
            n++;
        }
    gunData._muzzleLocal = new THREE.Vector3(sx / n, sy / n, (maxZ + band) * dir);
    return gunData._muzzleLocal;
}
const activeMuzzleFlashes = new Set(),
    _mzA = new THREE.Vector3();
function currentMuzzleAhead(host) {
    host.getWorldPosition(_mzA).sub(player.position);
    _mzA.y = 0;
    return _mzA.normalize();
} // 自分から銃口への水平の向き

function spawnMuzzleFlashSprite(gunData) {
    const host = gunData.muzzleLightHost;
    if (!host) return;
    let mf = gunData._muzzleFlash;
    if (!mf) {
        const outer = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: getMuzzleFlashTexture(),
                color: 0xff9440,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
                fog: false,
            })
        );
        const core = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: getMuzzleCoreTexture(),
                color: 0xfff4d0,
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
                fog: false,
            })
        );
        outer.renderOrder = 998;
        core.renderOrder = 999;
        mf = gunData._muzzleFlash = { outer, core, life: 0, frames: 0 };
    }
    if (mf.outer.parent !== host) {
        host.add(mf.outer);
        host.add(mf.core);
    }
    const p = getMuzzleLocalPoint(gunData);
    mf.outer.position.copy(p);
    mf.core.position.copy(p);

    const ws = new THREE.Vector3();
    host.getWorldScale(ws);
    const size = muzzleFlashWorldSize(gunData) / (ws.x || 1);
    const s = size * (1.25 + Math.random() * 0.4);
    mf.outer.scale.set(s, s, 1);
    mf.core.scale.set(s * 0.36, s * 0.36, 1);
    mf.outer.material.rotation = Math.random() * Math.PI * 2;
    mf.outer.material.opacity = 1;
    mf.core.material.opacity = 1;
    mf.outer.visible = mf.core.visible = true;
    mf.life = MUZZLE_FLASH_DURATION;
    mf.frames = 0;
    activeMuzzleFlashes.add(mf);
    if (
        muzzleLightPool.some((l) => !l.userData.inUse) &&
        host.localToWorld(ws.copy(p)).distanceTo(player.position) < 14
    ) {
        const l = acquireMuzzleLight();
        ws.addScaledVector(currentMuzzleAhead(host), 1.6);
        fireMuzzleLightFX(ws, 0xff6a55, 10, 50);
        l.intensity = 1.1;
    } // まわりの壁と床が、うすく赤く照らされる。銃そのものは光らないように、少し前に置く
}

function updateMuzzleFlashes(delta) {
    for (const mf of activeMuzzleFlashes) {
        mf.life -= delta;
        mf.frames++;
        if (mf.life <= 0 && mf.frames >= 2) {
            mf.outer.visible = mf.core.visible = false;
            activeMuzzleFlashes.delete(mf);
            continue;
        }
        const k = Math.max(0.35, mf.life / MUZZLE_FLASH_DURATION);
        mf.outer.material.opacity = k;
        mf.core.material.opacity = Math.min(1, k * 1.2);
    }
}

const BARREL_SMOKE = { duration: 1.3, rate: 22, color: 0xbdbdbd };
const barrelSmokeEmitters = [];
function startBarrelSmoke(gunData) {
    if (!gunData || !gunData.muzzleLightHost) return;
    for (const e of barrelSmokeEmitters)
        if (e.gunData === gunData) {
            e.t = 0;
            return;
        }
    barrelSmokeEmitters.push({ gunData, t: 0, acc: 0 });
}

function updateBarrelSmoke(delta) {
    const wp = new THREE.Vector3();
    for (let i = barrelSmokeEmitters.length - 1; i >= 0; i--) {
        const e = barrelSmokeEmitters[i];
        e.t += delta;
        const host = e.gunData.muzzleLightHost;
        if (e.t >= BARREL_SMOKE.duration || !isObjectInScene(host)) {
            barrelSmokeEmitters.splice(i, 1);
            continue;
        }
        const k = 1 - e.t / BARREL_SMOKE.duration;
        e.acc += delta * BARREL_SMOKE.rate * (0.35 + 0.65 * k);
        host.updateMatrixWorld(true);
        wp.copy(getMuzzleLocalPoint(e.gunData));
        host.localToWorld(wp);
        while (e.acc >= 1) {
            e.acc -= 1;
            fxSpawn(
                'smoke',
                wp.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.01, 0, (Math.random() - 0.5) * 0.01)),
                new THREE.Vector3(
                    (Math.random() - 0.5) * 0.06,
                    0.32 + Math.random() * 0.22,
                    (Math.random() - 0.5) * 0.06
                ),
                1.1 + Math.random() * 0.5,
                0.012 + Math.random() * 0.008,
                BARREL_SMOKE.color,
                { grow: 4.2, drag: 0.6, gravity: 0.12, fade: 0.36 + 0.24 * k }
            );
        }
    }
}

function triggerMuzzleFlashFX(gunData) {
    if (!MUZZLE_FLASH_ENABLED || cfg.noMuzzle) return;
    if (!MUZZLE_FLASH_LEGACY) {
        spawnMuzzleFlashSprite(gunData);
        return;
    }
    gunData.muzzleLightHost.updateMatrixWorld(true);
    const worldPos = gunData.muzzleLightHost.localToWorld(gunData.muzzleLightLocalPos.clone());
    fireMuzzleLightFX(worldPos, 0xffaa22, 6, 45);
    gunData.smokeParticles.forEach((p) => {
        p.visible = true;
        p.material.opacity = 0.9;
        p.scale.setScalar(0.6 + Math.random() * 0.7);
        p.position.set((Math.random() - 0.5) * 0.25, 0.16 + (Math.random() - 0.5) * 0.25, 1.1 + Math.random() * 0.35);
    });
    setTimeout(() => {
        gunData.smokeParticles.forEach((p) => {
            p.material.opacity = 0;
            p.visible = false;
        });
    }, 45);
}

function forceClearStuckGunFiring(gunData) {
    const g = gunData.gun;
    if (!g.firing || !g.firingStartedAt) return;
    if (performance.now() - g.firingStartedAt < (g.firingDuration || 0)) return;
    g.slidePos = 0;
    g.barrelTilt = 0;
    if (!g.isCocked && g.chamber !== 'LIVE' && g.isMagIn && g.magAmmo > 0) {
        if (g.chamber === 'SPENT') ejectRoundPhysics(gunData, false);
        g.magAmmo--;
        g.chamber = 'LIVE';
        g.isCocked = true;
    }
    if (g.isMagIn && g.magAmmo === 0 && g.chamber !== 'LIVE') {
        g.chamber = 'EMPTY';
        g.slidePos = 1.0;
        g.isSlideLocked = true;
    }
    g.firing = false;
    applyGunTransforms(gunData);
    updateAmmoUI();
}

function runGunRecoilAnimation(gunData) {
    const g = gunData.gun;
    g.firing = true;
    let start = performance.now();
    const duration = 140;

    g.firingStartedAt = start;
    g.firingDuration = duration;

    function step(now) {
        let p = (now - start) / duration;

        if (p < 0.5) {
            g.slidePos = p * 2.0;
            if (g.slidePos > 0.15) {
                g.barrelTilt = Math.min((g.slidePos - 0.15) * 0.26, 0.12);
            }
            if (p > 0.3 && g.chamber === 'SPENT') {
                ejectRoundPhysics(gunData, false);
                g.chamber = 'EMPTY';
            }
        } else if (p <= 1.0) {
            g.slidePos = (1.0 - p) * 2.0;
            if (g.slidePos < 0.3) {
                g.barrelTilt = g.slidePos * 0.26;
            }
            if (p > 0.65 && g.chamber === 'EMPTY' && g.isMagIn && g.magAmmo > 0) {
                g.magAmmo--;
                g.chamber = 'LIVE';
                g.isCocked = true;
                updateAmmoUI();
            }
        } else {
            g.slidePos = 0;
            g.barrelTilt = 0;

            if (!g.isCocked && g.chamber !== 'LIVE' && g.isMagIn && g.magAmmo > 0) {
                if (g.chamber === 'SPENT') ejectRoundPhysics(gunData, false);
                g.magAmmo--;
                g.chamber = 'LIVE';
                g.isCocked = true;
                updateAmmoUI();
            }
            if (g.isMagIn && g.magAmmo === 0 && g.chamber !== 'LIVE') {
                g.chamber = 'EMPTY';
                g.slidePos = 1.0;
                g.isSlideLocked = true;
            }
            g.firing = false;
            applyGunTransforms(gunData);
            return;
        }

        applyGunTransforms(gunData);
        requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
}
