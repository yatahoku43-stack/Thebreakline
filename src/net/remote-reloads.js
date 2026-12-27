function playRemoteBoltCycleVisual(entry, gunData) {
    const g = gunData.gun;
    if (g.isBolting) return;
    g.isBolting = true;
    if (entry) {
        entry.boltAnim.active = true;
        entry.boltAnim.progress = 0;
    }
    let slideBackPlayed = false,
        slideFwdPlayed = false;
    const startTime = performance.now();
    const durationMs = RIFLE_BOLT_CYCLE_DURATION * 1000;
    function tick(now) {
        const step = Math.min(1, (now - startTime) / durationMs);
        if (entry) entry.boltAnim.progress = step;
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
        if (step < 1) {
            requestAnimationFrame(tick);
        } else {
            g.chambered = true;
            g.casingInChamber = true;
            g.isBolting = false;
            if (entry) {
                entry.boltAnim.active = false;
                entry.boltAnim.progress = 0;
            }
        }
    }
    requestAnimationFrame(tick);
}

function playRemoteSlideRackVisual(gunData) {
    const g = gunData.gun;
    const startTime = performance.now();
    const durationMs = RELOAD_PHASE_DURATIONS.slide_rack * 1000;
    function tick(now) {
        const p = Math.min(1, (now - startTime) / durationMs);
        const rackAmount = p < 0.5 ? easeInOutQuad(p * 2) : 1 - easeInOutQuad((p - 0.5) * 2);
        g.slidePos = rackAmount;
        applyGunTransforms(gunData);
        if (p < 1) {
            requestAnimationFrame(tick);
        } else {
            g.slidePos = 0;
            g.chamber = 'LIVE';
            g.isCocked = true;
            applyGunTransforms(gunData);
        }
    }
    requestAnimationFrame(tick);
}

function playRemoteReloadVisual(gunData, isRifle) {
    const magGroupRef = isRifle ? gunData.magGroup : gunData.magazineGroup;
    const MAG_SWAP_VISUAL_MS = 900;
    gunAudio.playMechanicalSnap(false);
    if (magGroupRef) magGroupRef.visible = false;
    setTimeout(() => {
        if (magGroupRef) {
            magGroupRef.visible = true;
            magGroupRef.position.y = 0;
        }
        gunAudio.playMechanicalSnap(false);
        if (isRifle) {
            playRemoteBoltCycleVisual(null, gunData);
        } else {
            playRemoteSlideRackVisual(gunData);
        }
    }, MAG_SWAP_VISUAL_MS);
}

function getRemoteSpareMagModel(entry, isRifle, isAR, isBurst, isDmr) {
    if (isAR && isDmr) {
        if (!entry.dmrSpareMagModel) entry.dmrSpareMagModel = buildDmrSpareMagazineModel();
        return entry.dmrSpareMagModel;
    }
    if (isAR && isBurst) {
        if (!entry.burstSpareMagModel) entry.burstSpareMagModel = buildBurstSpareMagazineModel();
        return entry.burstSpareMagModel;
    }
    if (isAR) {
        if (!entry.arSpareMagModel) entry.arSpareMagModel = buildARSpareMagazineModel();
        return entry.arSpareMagModel;
    }
    if (isRifle) {
        if (!entry.rifleSpareMagModel) entry.rifleSpareMagModel = buildRifleSpareMagazineModel();
        return entry.rifleSpareMagModel;
    }
    if (!entry.spareMagModel) entry.spareMagModel = buildSpareMagazineModel();
    return entry.spareMagModel;
}

function startRemoteReload(entry, isRifle, chamberWasLive, isAR) {
    if (!entry.weaponModel) return;

    const gd = entry.weaponModel.userData || {};
    if ((isRifle || isAR) && !gd.boltGroup) return;
    if (isAR && !(gd.magazineGroup && gd.barrelGroup)) return;
    if (!isRifle && !isAR && !gd.magazineGroup) return;
    if (isAR) startBarrelSmoke(gd);
    const ra = entry.reloadAnim;

    if (ra.active) return;
    ra.active = true;
    ra.phase = 'tilt_in';
    ra.releaseClicked = false;
    ra.seatClicked = false;
    ra.t = 0;
    ra.progress = 0;
    ra.isRifle = isRifle || !!isAR;
    ra.isAR = !!isAR;
    ra.chamberWasLive = !!chamberWasLive;
    gunAudio.playMechanicalSnap(false);
}

function updateRemoteReloadAnimations(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        if (entry.reloadAnim.active) updateRemoteReloadAnimation(entry, delta);
    }
}

function updateRemoteReloadAnimation(entry, delta) {
    const ra = entry.reloadAnim;
    const gunData = entry.weaponModel ? entry.weaponModel.userData : null;
    if (!gunData) {
        ra.active = false;
        ra.phase = 'idle';
        entry.reloadGunTilt = 0;
        return;
    }
    const isRifle = !!ra.isRifle;
    const isAR = !!ra.isAR;
    const isSniperRifle = isRifle && !isAR;
    const g = gunData.gun;
    const magGroupRef = isAR ? gunData.magazineGroup : isRifle ? gunData.magGroup : gunData.magazineGroup;
    const DUR = isAR
        ? AR_RELOAD_PHASE_DURATIONS
        : isSniperRifle
          ? RIFLE_RELOAD_PHASE_DURATIONS
          : RELOAD_PHASE_DURATIONS;
    const activeSpareMag = getRemoteSpareMagModel(entry, isSniperRifle, isAR, !!gunData.isBurst, !!gunData.isDmr);
    ra.t += delta * reloadSpeedOf(gunData, !ra.chamberWasLive);

    if (ra.phase === 'tilt_in') {
        const p = Math.min(1, ra.t / DUR.tilt_in);
        ra.progress = p;
        entry.reloadGunTilt =
            easeInOutQuad(p) *
            (isSniperRifle ? RELOAD_GUN_TILT_MAX_RIFLE : isAR ? RELOAD_GUN_TILT_MAX_RIFLE : RELOAD_GUN_TILT_MAX);
        if (p >= 1) {
            ra.phase = 'mag_reach';
            ra.t = 0;
        }
    } else if (ra.phase === 'mag_reach') {
        const p = Math.min(1, ra.t / DUR.mag_reach);
        ra.progress = p;
        if (p >= 1) {
            ra.phase = isSniperRifle ? 'mag_release' : 'mag_out';
            ra.t = 0;
        }
    } else if (ra.phase === 'mag_release') {
        const p = Math.min(1, ra.t / DUR.mag_release);
        ra.progress = p;
        if (!ra.releaseClicked && p >= RIFLE_MAG_RELEASE_CLICK_P) {
            ra.releaseClicked = true;
            gunAudio.playMechanicalSnap(true);
        }
        if (magGroupRef) magGroupRef.position.y = -getRifleMagReleaseDrop(p);
        if (p >= 1) {
            ra.phase = 'mag_out';
            ra.t = 0;
            ra.releaseClicked = false;
        }
    } else if (ra.phase === 'mag_out') {
        const p = Math.min(1, ra.t / DUR.mag_out);
        ra.progress = p;
        const pullDist = isAR
            ? MAG_PULL_DISTANCE.ar
            : isSniperRifle
              ? MAG_PULL_DISTANCE.rifle
              : MAG_PULL_DISTANCE.glock;
        const startDrop = isSniperRifle ? RIFLE_MAG_RELEASE_DROP : 0;
        if (magGroupRef) magGroupRef.position.y = -(startDrop + easeInOutQuad(p) * (pullDist - startDrop));
        if (p >= 1) {
            ra.phase = 'mag_swap';
            ra.t = 0;
            if (magGroupRef) {
                spawnDroppedMag(magGroupRef);
                magGroupRef.visible = false;
            }
        }
    } else if (ra.phase === 'mag_swap') {
        const p = Math.min(1, ra.t / DUR.mag_swap);
        ra.progress = p;
        if (magGroupRef) {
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
            if (magGroupRef) setMagScaleK(magGroupRef, 1);
            ra.phase = 'mag_in';
            ra.t = 0;
        }
    } else if (ra.phase === 'mag_in') {
        const p = Math.min(1, ra.t / DUR.mag_in);
        ra.progress = p;
        if (magGroupRef) {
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
            if (activeSpareMag.parent) activeSpareMag.parent.remove(activeSpareMag);
            if (isSniperRifle) {
                if (magGroupRef) {
                    magGroupRef.visible = true;
                    magGroupRef.position.y = RIFLE_MAG_SEAT_OVERSHOOT;
                }
                gunAudio.playMechanicalSnap(false);
                ra.phase = 'mag_seat';
                ra.t = 0;
                ra.seatClicked = false;
            } else {
                if (magGroupRef) {
                    magGroupRef.visible = true;
                    magGroupRef.position.y = 0;
                }
                gunAudio.playMechanicalSnap(false);

                if (ra.chamberWasLive) {
                    ra.phase = 'tilt_out';
                    ra.t = 0;
                } else {
                    ra.phase = 'slide_rack';
                    ra.t = 0;
                }
            }
        }
    } else if (ra.phase === 'mag_seat') {
        const p = Math.min(1, ra.t / DUR.mag_seat);
        ra.progress = p;
        if (magGroupRef) magGroupRef.position.y = getRifleMagSeatY(p);
        if (!ra.seatClicked && p >= RIFLE_MAG_SEAT_CLICK_P) {
            ra.seatClicked = true;
            gunAudio.playMechanicalSnap(true);
        }
        if (p >= 1) {
            if (magGroupRef) magGroupRef.position.y = 0;

            if (ra.chamberWasLive) {
                ra.phase = 'tilt_out';
                ra.t = 0;
            } else {
                ra.phase = 'slide_rack';
                ra.t = 0;
            }
        }
    } else if (ra.phase === 'slide_rack') {
        const dur = isSniperRifle
            ? RIFLE_BOLT_CYCLE_DURATION
            : isAR
              ? DUR.slide_rack
              : RELOAD_PHASE_DURATIONS.slide_rack;
        const p = Math.min(1, ra.t / dur);
        ra.progress = p;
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
            if (isSniperRifle) {
                g.boltProgress = 0;
                g.handleRot = 0;
                applyRifleTransforms(gunData);
            } else if (isAR) {
                g.slidePos = 0;
                g.barrelTilt = 0;
                applyARTransforms(gunData);
            } else {
                g.slidePos = 0;
                g.barrelTilt = 0;
                applyGunTransforms(gunData);
            }
            ra.phase = 'tilt_out';
            ra.t = 0;
        }
    } else if (ra.phase === 'tilt_out') {
        const p = Math.min(1, ra.t / DUR.tilt_out);
        ra.progress = p;
        entry.reloadGunTilt =
            (1 - easeInOutQuad(p)) *
            (isSniperRifle ? RELOAD_GUN_TILT_MAX_RIFLE : isAR ? RELOAD_GUN_TILT_MAX_RIFLE : RELOAD_GUN_TILT_MAX);
        if (p >= 1) {
            entry.reloadGunTilt = 0;
            ra.active = false;
            ra.phase = 'idle';
            ra.isRifle = false;
            ra.isAR = false;
            ra.chamberWasLive = false;
        }
    }
}
