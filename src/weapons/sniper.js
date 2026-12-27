function ejectRifleCasing(gunData) {
    player.updateMatrixWorld(true);

    const localPos = new THREE.Vector3(0.09, 0.34, -0.12);
    const worldPos = gunData.rifleGroup.localToWorld(localPos.clone());

    const casingGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.16, 12);
    const mesh = new THREE.Mesh(casingGeo, gunData.brassMat);
    mesh.rotation.x = Math.PI / 2;

    gunData.rifleGroup.getWorldQuaternion(mesh.quaternion);
    const worldScale = new THREE.Vector3();
    gunData.rifleGroup.getWorldScale(worldScale);
    mesh.scale.copy(worldScale);
    mesh.position.copy(worldPos);
    scene.add(mesh);

    const rightDir = new THREE.Vector3(1, 0, 0).applyQuaternion(
        gunData.rifleGroup.getWorldQuaternion(new THREE.Quaternion())
    );
    const upDir = new THREE.Vector3(0, 1, 0);
    const vel = rightDir.multiplyScalar(1.1 + Math.random() * 0.5).add(upDir.multiplyScalar(1.6 + Math.random() * 0.5));
    const rotVel = new THREE.Vector3((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);

    activeCasings.push({ mesh, vel, rotVel, bounces: 0 });
    gunAudio.playShellBounce();
}

function triggerRifleMuzzleFlashFX(gunData) {
    if (!MUZZLE_FLASH_ENABLED) return;
    if (!MUZZLE_FLASH_LEGACY) {
        spawnMuzzleFlashSprite(gunData);
        return;
    }
    gunData.muzzleFlashMesh.visible = true;
    gunData.muzzleFlashMesh.rotation.z = Math.random() * Math.PI;
    gunData.muzzleLightHost.updateMatrixWorld(true);
    const worldPos = gunData.muzzleLightHost.localToWorld(gunData.muzzleLightLocalPos.clone());
    fireMuzzleLightFX(worldPos, 0xffaa22, 8, 45);
    gunData.smokeParticles.forEach((p) => {
        p.visible = true;
        p.material.opacity = 0.9;
        p.scale.setScalar(0.6 + Math.random() * 0.7);
        p.position.set((Math.random() - 0.5) * 0.2, 0.28 + (Math.random() - 0.5) * 0.2, 2.0 + Math.random() * 0.3);
    });
    setTimeout(() => {
        gunData.muzzleFlashMesh.visible = false;
        gunData.smokeParticles.forEach((p) => {
            p.material.opacity = 0;
            p.visible = false;
        });
    }, 45);
}

function runRifleFireRecoil(gunData) {
    const g = gunData.gun;
    g.firing = true;
    let start = performance.now();
    const duration = 130;

    function step(now) {
        let p = (now - start) / duration;
        if (p < 1.0) {
            const kick = Math.sin(Math.min(1, p) * Math.PI);
            // 銃身は動かさない(撃つたびにブレて見えていた)
            gunData.barrelGroup.rotation.x = 0;
            requestAnimationFrame(step);
        } else {
            gunData.barrelGroup.rotation.x = 0;
            g.firing = false;
        }
    }
    requestAnimationFrame(step);
}

function sniperNeedsAutoBolt() {
    if (!isHolding('sniper')) return false;
    const g = heldRifleModel.userData.gun;
    return !g.chambered && (g.casingInChamber || (g.isMagIn && g.magAmmo > 0));
}

function updateSniperAutoBolt() {
    if (!sniperNeedsAutoBolt()) return;
    const g = heldRifleModel.userData.gun;
    if (g.isBolting || g.firing || reloadAnim.active) return;
    if (equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement) return;
    triggerRifleBoltCycle();
}
function tryFireRifle() {
    if (pvp.isDown || duelFreezeMovement) return;
    const gunData = heldRifleModel.userData;
    const g = gunData.gun;

    if (g.firing || g.isBolting) return;
    if (reloadAnim.active) return;
    if (equipAnim.state !== 'idle') return;

    if (!g.chambered) {
        gunAudio.playDryClick();
        return;
    }

    gunAudio.playGunshot();
    triggerRifleMuzzleFlashFX(gunData);
    runRifleFireRecoil(gunData);
    crosshairKick = 12;
    addWeaponBloom('sniper');

    const sniperShot = fireBulletShot(gunData, 'sniper', state.adsActive ? 0 : SNIPER_HIP_SPREAD_ANGLE);
    broadcastFireEvent('sniper', bulletShotPayload(sniperShot));

    g.chambered = false;
    g.casingInChamber = true;
    updateAmmoUI();

    if (!state.thirdPerson) {
        fpRecoilOffset.y += 0.05;
        fpRecoilOffset.z += 0.09;
        fpRecoilPitch -= 0.13;
    }
}

function triggerRifleBoltCycle() {
    if (pvp.isDown || duelFreezeMovement) return;
    if (!player.userData.heldGun || !isHolding('sniper')) return;
    const gunData = heldRifleModel.userData;
    const g = gunData.gun;
    if (g.isBolting || reloadAnim.active || g.firing) return;
    if (equipAnim.state !== 'idle') return;

    g.isBolting = true;
    rifleBoltAnim.active = true;
    rifleBoltAnim.progress = 0;
    let step = 0;
    let slideBackPlayed = false;
    let slideFwdPlayed = false;
    gunAudio.playMechanicalSnap(true);
    broadcastBoltEvent();

    const startTime = performance.now();
    const durationMs = RIFLE_BOLT_CYCLE_DURATION * 1000;

    function tick(now) {
        step = Math.min(1, (now - startTime) / durationMs);
        rifleBoltAnim.progress = step;

        if (step < 0.15) {
            g.handleRot = 0;
            g.boltProgress = 0;
        } else if (step < 0.3) {
            g.handleRot = ((step - 0.15) / 0.15) * (Math.PI / 3);
        } else if (step < 0.56) {
            if (!slideBackPlayed) {
                slideBackPlayed = true;
                gunAudio.playMechanicalSnap(true);
            }
            g.handleRot = Math.PI / 3;
            const backProgress = (step - 0.3) / 0.26;
            g.boltProgress = backProgress;
            if (g.casingInChamber && backProgress > 0.5) {
                g.casingInChamber = false;
                ejectRifleCasing(gunData);
            }
        } else if (step < 0.64) {
            g.handleRot = Math.PI / 3;
            g.boltProgress = 1;
        } else if (step < 0.8) {
            if (!slideFwdPlayed) {
                slideFwdPlayed = true;
                gunAudio.playMechanicalSnap(false);
            }
            g.handleRot = Math.PI / 3;
            g.boltProgress = Math.max(0, 1.0 - (step - 0.64) / 0.16);
        } else if (step < 0.9) {
            g.boltProgress = 0;
            g.handleRot = Math.max(0, 1.0 - (step - 0.8) / 0.1) * (Math.PI / 3);
        } else {
            g.boltProgress = 0;
            g.handleRot = 0;
        }

        applyRifleTransforms(gunData);

        if (step >= 1) {
            g.boltProgress = 0;
            g.handleRot = 0;
            applyRifleTransforms(gunData);
            g.isBolting = false;
            rifleBoltAnim.active = false;
            rifleBoltAnim.progress = 0;

            if (!g.chambered && g.isMagIn && g.magAmmo > 0) {
                g.magAmmo--;
                g.chambered = true;
            }
            gunAudio.playMechanicalSnap(false);
            updateAmmoUI();
            return;
        }
        requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}

function reloadRifle() {
    if (pvp.isDown || duelFreezeMovement) return;
    const gunData = heldRifleModel.userData;
    const g = gunData.gun;
    if (g.firing || g.isBolting || reloadAnim.active) return;
    if (equipAnim.state !== 'idle') return;
    if (g.isMagIn && g.magAmmo === g.maxAmmo && g.chambered) return;

    if (!canReloadWithReserve(g, g.maxAmmo - g.magAmmo)) return;

    reloadAnim.active = true;
    reloadAnim.phase = 'tilt_in';
    reloadAnim.t = 0;
    reloadAnim.gunData = gunData;
    reloadAnim.isRifle = true;
    reloadAnim.isAR = false;
    reloadAnim.releaseClicked = false;
    reloadAnim.seatClicked = false;
    gunAudio.playMechanicalSnap(false);
    broadcastReloadEvent('sniper', g.chambered);
}

function easeInOutQuad(p) {
    return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
}

function easeOutCubic(p) {
    return 1 - Math.pow(1 - p, 3);
}

function easeInCubic(p) {
    return p * p * p;
}

function completeReloadRackInstantly(gunData, isSniperRifle, isAR) {
    const g = gunData.gun;
    const hasRoundToChamber = g.magAmmo > 0;
    if (isSniperRifle) {
        g.boltProgress = 0;
        g.handleRot = 0;
        if (hasRoundToChamber && !g.chambered) {
            g.magAmmo = Math.max(0, g.magAmmo - 1);
            g.chambered = true;
        }
        applyRifleTransforms(gunData);
    } else {
        g.slidePos = 0;
        g.barrelTilt = 0;

        if (!isAR && hasRoundToChamber && g.chamber !== 'LIVE') {
            g.magAmmo = Math.max(0, g.magAmmo - 1);
            g.chamber = 'LIVE';
            g.isCocked = true;
            g.isSlideLocked = false;
        }
        if (isAR) applyARTransforms(gunData);
        else applyGunTransforms(gunData);
    }
    updateAmmoUI();
}
// 銃ごとのリロードの速さ。アニメの時間は AR と共通なので、DMR だけ時間の進みを変えて 空 DMR.reloadEmpty 秒 / 残りあり DMR.reloadPart 秒 にする
function reloadSpeedOf(gunData, rack) {
    if (!gunData || !gunData.isDmr) return 1;
    const D = AR_RELOAD_PHASE_DURATIONS;
    const base = D.tilt_in + D.mag_reach + D.mag_out + D.mag_swap + D.mag_in + D.tilt_out + (rack ? D.slide_rack : 0);
    return base / (rack ? DMR.reloadEmpty : DMR.reloadPart);
}

function updateReloadAnimation(delta) {
    if (!reloadAnim.active) return;
    const gunData = reloadAnim.gunData;
    const g = gunData.gun;
    const isRifle = !!reloadAnim.isRifle;
    const isAR = !!reloadAnim.isAR;
    const isSniperRifle = isRifle && !isAR;

    const magGroupRef = isAR ? gunData.magazineGroup : isRifle ? gunData.magGroup : gunData.magazineGroup;

    const DUR = isAR
        ? AR_RELOAD_PHASE_DURATIONS
        : isSniperRifle
          ? RIFLE_RELOAD_PHASE_DURATIONS
          : RELOAD_PHASE_DURATIONS;

    const activeSpareMag = isAR
        ? gunData.isBurst
            ? burstSpareMagModel
            : gunData.isDmr
              ? dmrSpareMagModel
              : arSpareMagModel
        : isSniperRifle
          ? rifleSpareMagModel
          : spareMagModel;
    reloadAnim.t += delta * reloadSpeedOf(gunData, reloadAnim.arRack);

    if (reloadAnim.phase === 'tilt_in') {
        const dur = DUR.tilt_in;
        const p = Math.min(1, reloadAnim.t / dur);
        reloadAnim.progress = p;
        reloadGunTilt =
            easeInOutQuad(p) *
            (isSniperRifle ? RELOAD_GUN_TILT_MAX_RIFLE : isAR ? RELOAD_GUN_TILT_MAX_RIFLE : RELOAD_GUN_TILT_MAX);
        if (p >= 1) {
            reloadAnim.phase = 'mag_reach';
            reloadAnim.t = 0;
        }
    } else if (reloadAnim.phase === 'mag_reach') {
        const dur = DUR.mag_reach;
        const p = Math.min(1, reloadAnim.t / dur);
        reloadAnim.progress = p;
        if (p >= 1) {
            reloadAnim.phase = isSniperRifle ? 'mag_release' : 'mag_out';
            reloadAnim.t = 0;
        }
    } else if (reloadAnim.phase === 'mag_release') {
        const dur = DUR.mag_release;
        const p = Math.min(1, reloadAnim.t / dur);
        reloadAnim.progress = p;
        if (!reloadAnim.releaseClicked && p >= RIFLE_MAG_RELEASE_CLICK_P) {
            reloadAnim.releaseClicked = true;
            gunAudio.playMechanicalSnap(true);
        }
        magGroupRef.position.y = -getRifleMagReleaseDrop(p);
        syncFpMagazinePosition(gunData);
        if (p >= 1) {
            reloadAnim.phase = 'mag_out';
            reloadAnim.t = 0;
            reloadAnim.releaseClicked = false;
        }
    } else if (reloadAnim.phase === 'mag_out') {
        const dur = DUR.mag_out;
        const p = Math.min(1, reloadAnim.t / dur);
        reloadAnim.progress = p;

        const pullDist = isAR
            ? MAG_PULL_DISTANCE.ar
            : isSniperRifle
              ? MAG_PULL_DISTANCE.rifle
              : MAG_PULL_DISTANCE.glock;
        const startDrop = isSniperRifle ? RIFLE_MAG_RELEASE_DROP : 0;
        magGroupRef.position.y = -(startDrop + easeInOutQuad(p) * (pullDist - startDrop));
        syncFpMagazinePosition(gunData);
        if (p >= 1) {
            reloadAnim.phase = 'mag_swap';
            reloadAnim.t = 0;

            spawnDroppedMag(magGroupRef); // 古いマガジンは手から落とす
            gunAudio.playMechanicalSnap(false);
            magGroupRef.visible = false;
        }
    } else if (reloadAnim.phase === 'mag_swap') {
        const dur = DUR.mag_swap;
        const p = Math.min(1, reloadAnim.t / dur);
        reloadAnim.progress = p;
        // 手が戻ってくる頃に、新しいマガジンが手元に出てくる
        {
            const pullDistS = isAR
                ? MAG_PULL_DISTANCE.ar
                : isSniperRifle
                  ? MAG_PULL_DISTANCE.rifle
                  : MAG_PULL_DISTANCE.glock;
            if (p >= 0.62) {
                magGroupRef.visible = true;
                magGroupRef.position.y = -pullDistS;
                setMagScaleK(magGroupRef, 0.25 + 0.75 * poseMixEase((p - 0.62) / 0.3));
            } else magGroupRef.visible = false;
        }
        if (p >= 1) {
            setMagScaleK(magGroupRef, 1);
            reloadAnim.phase = 'mag_in';
            reloadAnim.t = 0;
        }
    } else if (reloadAnim.phase === 'mag_in') {
        const dur = DUR.mag_in;
        const p = Math.min(1, reloadAnim.t / dur);
        reloadAnim.progress = p;
        {
            const pullDistI = isAR
                ? MAG_PULL_DISTANCE.ar
                : isSniperRifle
                  ? MAG_PULL_DISTANCE.rifle
                  : MAG_PULL_DISTANCE.glock;
            magGroupRef.visible = true;
            setMagScaleK(magGroupRef, 1);
            magGroupRef.position.y = -(pullDistI * (1 - reloadMagInFraction(p, isSniperRifle)));
        }
        if (p >= 1) {
            if (isSniperRifle) {
                if (activeSpareMag.parent) activeSpareMag.parent.remove(activeSpareMag);
                magGroupRef.visible = true;

                magGroupRef.position.y = RIFLE_MAG_SEAT_OVERSHOOT;
                syncFpMagazinePosition(gunData);
                gunAudio.playMechanicalSnap(false);
                reloadAnim.phase = 'mag_seat';
                reloadAnim.t = 0;
                reloadAnim.seatClicked = false;
            } else {
                if (activeSpareMag.parent) activeSpareMag.parent.remove(activeSpareMag);
                magGroupRef.visible = true;
                magGroupRef.position.y = 0;
                syncFpMagazinePosition(gunData);
                g.isMagIn = true;

                {
                    const need = g.maxAmmo - g.magAmmo;
                    const granted = duelReserveGrantable(g, need);
                    g.magAmmo += granted;
                    duelReserveConsume(g, granted);
                }
                gunAudio.playMechanicalSnap(false);

                const chamberIsLive = isAR ? !reloadAnim.arRack : g.chamber === 'LIVE';
                if (!chamberIsLive) {
                    reloadAnim.phase = 'slide_rack';
                    reloadAnim.t = 0;
                } else {
                    reloadAnim.phase = 'tilt_out';
                    reloadAnim.t = 0;
                }
            }
        }
    } else if (reloadAnim.phase === 'mag_seat') {
        const dur = DUR.mag_seat;
        const p = Math.min(1, reloadAnim.t / dur);
        reloadAnim.progress = p;
        magGroupRef.position.y = getRifleMagSeatY(p);
        syncFpMagazinePosition(gunData);
        if (!reloadAnim.seatClicked && p >= RIFLE_MAG_SEAT_CLICK_P) {
            reloadAnim.seatClicked = true;
            gunAudio.playMechanicalSnap(true);
        }
        if (p >= 1) {
            magGroupRef.position.y = 0;
            syncFpMagazinePosition(gunData);
            g.isMagIn = true;
            {
                const need = g.maxAmmo - g.magAmmo;
                const granted = duelReserveGrantable(g, need);
                g.magAmmo += granted;
                duelReserveConsume(g, granted);
            }
            if (!g.chambered) {
                reloadAnim.phase = 'slide_rack';
                reloadAnim.t = 0;
            } else {
                reloadAnim.phase = 'tilt_out';
                reloadAnim.t = 0;
            }
        }
    } else if (reloadAnim.phase === 'slide_rack') {
        const dur = isSniperRifle
            ? RIFLE_BOLT_CYCLE_DURATION
            : isAR
              ? DUR.slide_rack
              : RELOAD_PHASE_DURATIONS.slide_rack;
        const p = Math.min(1, reloadAnim.t / dur);
        reloadAnim.progress = p;
        if (isSniperRifle) {
            if (p < 0.15) {
                g.handleRot = 0;
                g.boltProgress = 0;
            } else if (p < 0.3) {
                g.handleRot = ((p - 0.15) / 0.15) * (Math.PI / 3);
            } else if (p < 0.56) {
                g.handleRot = Math.PI / 3;
                g.boltProgress = (p - 0.3) / 0.26;
            } else if (p < 0.64) {
                g.handleRot = Math.PI / 3;
                g.boltProgress = 1;
            } else if (p < 0.8) {
                g.handleRot = Math.PI / 3;
                g.boltProgress = Math.max(0, 1 - (p - 0.64) / 0.16);
            } else if (p < 0.9) {
                g.boltProgress = 0;
                g.handleRot = Math.max(0, 1 - (p - 0.8) / 0.1) * (Math.PI / 3);
            } else {
                g.boltProgress = 0;
                g.handleRot = 0;
            }
            applyRifleTransforms(gunData);
        } else if (isAR) {
            if (p < 0.55) {
                g.slidePos = easeInOutQuad(Math.min(1, p / 0.45));
            } else {
                g.slidePos = Math.max(0, 1 - easeInOutQuad((p - 0.55) / 0.45));
            }
            applyARTransforms(gunData);
        } else {
            const rackAmount = p < 0.5 ? easeInOutQuad(p * 2) : 1 - easeInOutQuad((p - 0.5) * 2);
            g.slidePos = rackAmount;
            applyGunTransforms(gunData);
        }
        if (p >= 1) {
            const hasRoundToChamber = g.magAmmo > 0;
            if (isSniperRifle) {
                g.boltProgress = 0;
                g.handleRot = 0;
                if (hasRoundToChamber) {
                    g.magAmmo = Math.max(0, g.magAmmo - 1);
                    g.chambered = true;
                }
                applyRifleTransforms(gunData);
            } else if (isAR) {
                g.slidePos = 0;
                g.barrelTilt = 0;
                applyARTransforms(gunData);
            } else {
                g.slidePos = 0;
                g.barrelTilt = 0;
                if (hasRoundToChamber) {
                    g.magAmmo = Math.max(0, g.magAmmo - 1);
                    g.chamber = 'LIVE';
                    g.isCocked = true;
                    g.isSlideLocked = false;
                }
                applyGunTransforms(gunData);
            }
            reloadAnim.phase = 'tilt_out';
            reloadAnim.t = 0;
            updateAmmoUI();
        }
    } else if (reloadAnim.phase === 'tilt_out') {
        const dur = DUR.tilt_out;
        const p = Math.min(1, reloadAnim.t / dur);
        reloadAnim.progress = p;
        reloadGunTilt =
            (1 - easeInOutQuad(p)) *
            (isSniperRifle ? RELOAD_GUN_TILT_MAX_RIFLE : isAR ? RELOAD_GUN_TILT_MAX_RIFLE : RELOAD_GUN_TILT_MAX);
        if (p >= 1) {
            reloadGunTilt = 0;
            reloadAnim.active = false;
            reloadAnim.phase = 'idle';
            reloadAnim.isRifle = false;
            reloadAnim.isAR = false;
            updateAmmoUI();
        }
    }
}
