let eventSeq = 0;

const EVENT_TYPE_NET_CODES = ['fire', 'reload', 'bolt', 'throw', 'detonate', 'place'];
function encodeEventType(type) {
    const i = EVENT_TYPE_NET_CODES.indexOf(type);
    return i < 0 ? type : i + 1;
}
function decodeEventType(v) {
    if (typeof v !== 'number') return v;
    return EVENT_TYPE_NET_CODES[v - 1] || null;
}

function encodeEventWeapon(kind) {
    if (!kind) return null;
    const code = encodeWeaponKey(kind);
    return code > 0 ? code : kind;
}
function decodeEventWeapon(v) {
    if (typeof v !== 'number') return v || null;
    return decodeWeaponKey(v);
}

const EVENT_SCALAR_KEYS = [
    ['chamberWasLive', 'c'],
    ['parry', 'pr'],
    ['thrust', 'th'],
    ['stage', 'sg'],
    ['dashStart', 'ds'],
    ['dashEnd', 'de'],
];

const EVENT_VEC3_KEYS = [
    [['bx', 'by', 'bz'], 'b'],
    [['px', 'py', 'pz'], 'p'],
    [['vx', 'vy', 'vz'], 'v'],
];
const EVENT_VEC2_KEYS = [[['yw', 'pt'], 'd']];

function compactEventExtra(extra) {
    const out = {};
    if (!extra) return out;
    const consumed = {};
    for (const [keys, short] of EVENT_VEC3_KEYS) {
        if (typeof extra[keys[0]] === 'number') {
            out[short] = [extra[keys[0]], extra[keys[1]], extra[keys[2]]];
            for (const k of keys) consumed[k] = true;
        }
    }
    for (const [keys, short] of EVENT_VEC2_KEYS) {
        if (typeof extra[keys[0]] === 'number') {
            out[short] = [extra[keys[0]], extra[keys[1]]];
            for (const k of keys) consumed[k] = true;
        }
    }
    for (const [long, short] of EVENT_SCALAR_KEYS) {
        if (long in extra) {
            const v = extra[long];
            consumed[long] = true;
            if (v === false || v === null || v === undefined) continue;
            out[short] = v === true ? 1 : v;
        }
    }
    for (const k in extra) {
        if (!consumed[k] && extra[k] !== undefined) out[k] = extra[k];
    }
    return out;
}

function expandRemoteEvent(raw, senderId) {
    const data = Object.assign({}, raw);
    data.from = raw.from || senderId;
    if ('t' in raw) data.type = decodeEventType(raw.t);
    if ('k' in raw) data.weaponKind = decodeEventWeapon(raw.k);
    if ('q' in raw) data.seq = raw.q;
    if ('s' in raw) data.ts = raw.s;
    for (const [keys, short] of EVENT_VEC3_KEYS) {
        const v = raw[short];
        if (Array.isArray(v) && v.length >= 3) {
            data[keys[0]] = v[0];
            data[keys[1]] = v[1];
            data[keys[2]] = v[2];
        }
    }
    for (const [keys, short] of EVENT_VEC2_KEYS) {
        const v = raw[short];
        if (Array.isArray(v) && v.length >= 2) {
            data[keys[0]] = v[0];
            data[keys[1]] = v[1];
        }
    }
    for (const [long, short] of EVENT_SCALAR_KEYS) {
        if (short in raw) data[long] = raw[short];
    }
    return data;
}

function broadcastEvent(type, weaponKind, extra) {
    if (!onlineEnabled || !eventsRef) return;
    eventSeq++;
    const packet = compactEventExtra(extra);
    packet.t = encodeEventType(type);
    const k = encodeEventWeapon(weaponKind);
    if (k !== null) packet.k = k;
    packet.q = eventSeq;
    packet.s = Date.now();

    eventsRef.child(localPlayerId).set(packet);
}
function broadcastFireEvent(weaponKind, extra) {
    crpShot(weaponKind, extra);
    if (state.isRunning) state.runHoldTime = Math.min(state.runHoldTime, RUN_POSE_DELAY - RUN_CARRY_FIRE_HOLD);
    broadcastEvent('fire', weaponKind, extra);
}

function broadcastReloadEvent(weaponKind, chamberWasLive) {
    broadcastEvent('reload', weaponKind, { chamberWasLive: !!chamberWasLive });
}
function broadcastBoltEvent() {
    broadcastEvent('bolt', 'sniper');
}

function handleRemoteEvent(data) {
    if (data.type === 'elv') {
        elvRemote(data);
        return;
    }
    if (data.type === 'hq') {
        hqRemote(data);
        return;
    }
    if (data.type === 'kc' || data.type === 'cam') {
        secRemote(data);
        return;
    }
    if (gameMode === 'lobby' && !lbaFrom(data.from)) return; // ロビーで武器を使えるのは本物の管理者だけ
    if (data.type === 'detonate') {
        handleRemoteDetonateEvent(data);
        return;
    }

    if (data.type === 'place') {
        handleRemotePlaceEvent(data);
        return;
    }

    if (data.type === 'fire' && data.weaponKind === 'jumppad') {
        handleRemoteJumpPadEvent(data);
        return;
    }

    if (data.type === 'fire' && data.weaponKind === 'trowel' && (data.wl || data.wc)) {
        handleRemoteBrickEvent(data);
        return;
    }
    if (data.type === 'satchelDetonate') {
        handleRemoteSatchelDetonateEvent(data);
        return;
    }
    const entry = remotePlayers[data.from];
    if (entry && data.type === 'fire' && data.weaponKind === 'lance' && (data.k === 'st' || data.k === 'rt')) {
        handleRemoteLanceStick(entry, data);
        return;
    }
    if (!entry || !entry.weaponModel) return;
    if (data.type === 'throw') {
        handleRemoteThrowEvent(data);
        return;
    }

    if (data.weaponKind && entry.weaponKey && data.weaponKind !== entry.weaponKey) return;
    const gunData = entry.weaponModel.userData;

    if (data.type === 'fire' && entry.localState && entry.localState.isRunning)
        entry.localState.runHoldTime = Math.min(entry.localState.runHoldTime, RUN_POSE_DELAY - RUN_CARRY_FIRE_HOLD);
    const handler = REMOTE_WEAPON_EVENT_HANDLERS[data.weaponKind] || handleRemoteGunEvent;
    handler(entry, gunData, data);
}

const REMOTE_WEAPON_EVENT_HANDLERS = {
    briefcase(entry, gunData, data) {
        if (data.type !== 'fire') return;
        startRemoteBriefcase(entry, gunData, data);
    },

    gunblade(entry, gunData, data) {
        const a = entry.gunbladeAnim || (entry.gunbladeAnim = newGunbladeAnim());
        if (data.type === 'fire') {
            a.reloadT = -1;
            if (data.dashStart) {
                playGunbladeSwingSound(entry.mesh.position, 0.7);
            } else if (data.g) {
                a.kick = 1;
                a.flashT = 0.05;
                playGunbladeShotSound(entry.mesh.position);
                spawnRemoteBulletsFromEvent(data);
            } else {
                a.side = data.stage === 1 ? -1 : 1;
                a.swingT = 0;
                playGunbladeSwingSound(entry.mesh.position, 0.8);
            }
        } else if (data.type === 'reload') {
            a.reloadT = 0;
        }
    },

    dagger(entry, gunData, data) {
        const a = entry.daggerAnim || (entry.daggerAnim = newDaggerAnim());
        if (data.type === 'fire') {
            const arm = data.h === 0 || data.h === 1 ? data.h : 1;
            a.rel = -1;
            a.h[arm] = DAGGER.release;
            a.vis[arm] = false;
            playDaggerThrowSound(entry.mesh.position, 0.8);
            spawnRemoteBulletsFromEvent(data);
        } else if (data.type === 'reload') {
            a.rel = 0;
            a.vis[0] = a.vis[1] = false;
        }
    },

    chainsaw(entry, gunData, data) {
        if (data.type !== 'fire') return;
        const st = entry.chainsaw || (entry.chainsaw = newChainsawAnimState());
        if (st.mode === 'start' || st.mode === 'boost') return;
        st.mode = 'swing';
        st.t = 0;
        st.stage = (data.stage || 0) & 1;
        if (entry.mesh) playChainsawSwingRev(chainsawVolAt(entry.mesh.position));
    },

    knife(entry, gunData, data) {
        if (data.type !== 'fire') return;
        if (data.thrust) {
            entry.knifeThrust.active = true;
            entry.knifeThrust.t = 0;
            entry.knifeThrust.progress = 0;
        } else {
            entry.knifeSwing.active = true;
            entry.knifeSwing.t = 0;
            entry.knifeSwing.progress = 0;
        }
    },

    satchel(entry, gunData, data) {
        if (data.type === 'fire' && data.ins) {
            startRemoteSatchelInspect(entry);
            return;
        }
        if (entry.satchelInspect && entry.satchelInspect.active)
            resetSatchelInspectState(entry.satchelInspect, entry.mesh, entry);
        if (data.type === 'fire' && data.detonateSwitch) {
            entry.satchelDetonateAnim.active = true;
            entry.satchelDetonateAnim.t = 0;
            entry.satchelDetonateAnim.progress = 0;
            if (entry.mesh) setSatchelDetonatorVisible(entry.mesh, true, entry);
        }
    },

    katana(entry, gunData, data) {
        if (data.type !== 'fire') return;
        if (data.parry) {
            if (entry.katanaParry) {
                entry.katanaParry.active = true;
                entry.katanaParry.t = 0;
            }
        } else {
            entry.katanaAttack.swinging = true;
            entry.katanaAttack.t = 0;
            entry.katanaAttack.progress = 0;
            entry.katanaAttack.stage = typeof data.stage === 'number' ? data.stage : 0;
        }
    },

    fist(entry, gunData, data) {
        if (data.type === 'fire' && data.ins) {
            startRemoteFistInspect(entry);
            return;
        }
        cancelRemoteFistInspect(entry);
        if (data.type !== 'fire') return;
        entry.fistAttack.punching = true;
        entry.fistAttack.t = 0;
        entry.fistAttack.progress = 0;
        entry.fistAttack.stage = typeof data.stage === 'number' ? data.stage : 0;
    },

    shield(entry, gunData, data) {
        if (data.type !== 'fire') return;
        entry.shieldBash.bashing = true;
        entry.shieldBash.bashT = 0;
        entry.shieldBash.bashProgress = 0;
    },

    grappler(entry, gunData, data) {
        if (data.type !== 'fire') return;
        startRemoteGrapple(entry, gunData, data);
    },
    medkit(entry, gunData, data) {
        if (data.type !== 'fire' || !data.heal) return;
        startRemoteMedkit(entry, gunData, data.heal === 1 ? 'long' : 'quick');
    },

    warhorn(entry, gunData, data) {
        if (data.type === 'fire' && data.ins) {
            startRemoteWarHornInspect(entry, gunData);
            return;
        }
        if (entry.warhornInspect && entry.warhornInspect.active)
            resetWarHornInspectState(entry.warhornInspect, entry.mesh, entry.weaponModel);
        if (data.type !== 'fire') return;
        entry.warhornBlow.blowing = true;
        entry.warhornBlow.t = 0;
        entry.warhornBlow.progress = 0;
        playWarHornSound(entry.mesh ? entry.mesh.position : player.position, false);
        scheduleAllyWarHornBoost(data.from);
    },

    sickle(entry, gunData, data) {
        if (data.type !== 'fire') return;
        if (data.dashStart) {
            entry.sickleAttack.dashing = true;
            entry.sickleAttack.dashT = 0;
        } else if (data.dashEnd) {
            entry.sickleAttack.dashing = false;
        } else {
            entry.sickleAttack.swinging = true;
            entry.sickleAttack.t = 0;
            entry.sickleAttack.progress = 0;
            entry.sickleAttack.stage = typeof data.stage === 'number' ? data.stage : 0;
            if (entry.mesh) playSickleSwingSound(entry.sickleAttack.stage, entry.mesh.position);
        }
    },

    uzi(entry, gunData, data) {
        if (data.type === 'fire') {
            gunAudio.playGunshot();
            triggerMuzzleFlashFX(gunData);
            runUziFireAnimation(gunData);
            spawnRemoteBulletsFromEvent(data);
        } else if (data.type === 'reload') {
            startRemoteUziReload(entry, gunData);
        }
    },
    wildcat(entry, gunData, data) {
        if (data.type === 'fire') {
            gunAudio.playGunshot();
            triggerMuzzleFlashFX(gunData);
            runWildcatFireAnimation(gunData);
            spawnRemoteBulletsFromEvent(data);
        } else if (data.type === 'reload') {
            startRemoteWildcatReload(entry, gunData, !!data.chamberWasLive);
        }
    },

    shotgun(entry, gunData, data) {
        if (data.type === 'fire' && data.ins) {
            startRemoteShotgunAction(entry, gunData, 'inspect', buildShotgunInspectSteps(!!data.live));
            return;
        }
        handleRemoteGunEvent(entry, gunData, data);
    },

    glock(entry, gunData, data) {
        if (data.type === 'fire' && data.ins) {
            startRemoteGlockInspect(entry, gunData);
            return;
        }
        cancelRemoteGlockInspect(entry, gunData);
        handleRemoteGunEvent(entry, gunData, data);
    },

    revolver(entry, gunData, data) {
        if (data.type === 'fire' && data.ins) {
            startRemoteRevolverInspect(entry, gunData);
            return;
        }

        cancelRemoteRevolverInspect(entry, gunData);
        if (data.type === 'fire') {
            const rg = gunData.gun;

            rg.currentChamber = (rg.currentChamber + 1) % REVOLVER_CHAMBERS;
            rg.fanning = !!data.fan;
            if (data.dry) {
                gunAudio.playDryClick();
                runRevolverFireAnimation(gunData, !!data.fan, true);
            } else {
                gunAudio.playGunshot();
                triggerMuzzleFlashFX(gunData);
                rg.chambers[rg.currentChamber] = 'SPENT';
                runRevolverFireAnimation(gunData, !!data.fan, false);
                spawnRemoteBulletsFromEvent(data);
            }
        } else if (data.type === 'reload') {
            startRemoteRevolverReload(entry, gunData, !!data.chamberWasLive);
        }
    },

    crossbow(entry, gunData, data) {
        if (data.type === 'fire') {
            playCrossbowShotSound(entry.mesh.position);
            if (entry.crossbowReload) {
                entry.crossbowReload.active = false;
                removeCrossbowHandBolt(entry.crossbowReload);
            }
            crossbowFiredVisual(gunData);
            spawnRemoteBulletsFromEvent(data);
        } else if (data.type === 'reload') {
            startRemoteCrossbowReload(entry, gunData);
        }
    },

    lance(entry, gunData, data) {
        if (data.type !== 'fire') return;
        if (!entry.lanceAnim) entry.lanceAnim = { thrustT: -1, spinW: 0, spinAng: 0, thrown: false };
        if (data.k === 'tr') {
            entry.lanceAnim.thrustT = 0;
            for (let i = 0; i < LANCE.thrustCount; i++)
                setTimeout(() => playLanceThrustSound(entry.mesh.position, i), i * LANCE.thrustDur * 1000);
        } else if (data.k === 'th') {
            spawnRemoteBulletsFromEvent(Object.assign({}, data, { weaponKind: 'lanceThrow' }));
            entry.lanceAnim.thrown = true;
            playLanceThrowSound(entry.mesh.position);
        }
    },
    trowel(entry, gunData, data) {
        if (data.type !== 'fire' || !entry.trowelAnim) return;
        const a = entry.trowelAnim;
        a.active = true;
        a.t = 0;
        a.kind = 'swing';
        a.stage = (data.stage | 0) & 1;
        gunAudio.playFistWhoosh();
    },
    orbital(entry, gunData, data) {
        if (data.type !== 'fire') return;
        if (entry.orbSwing) entry.orbSwing.t = 0;
        gunAudio.playFistWhoosh();
        if (typeof data.px === 'number')
            createOrbStrike(new THREE.Vector3(data.px, data.py, data.pz), data.from, false, 0);
    },

    erifle(entry, gunData, data) {
        if (data.type !== 'fire') return;
        playErifleShotSound(entry.mesh.position);
        if (entry.weaponModel && entry.weaponModel.userData.isErifle) entry.weaponModel.userData.kickT = 0.12;
        const f = data.pts;
        if (!Array.isArray(f) || f.length < 6) return;
        const pts = [];
        for (let i = 0; i + 2 < f.length; i += 3) pts.push(new THREE.Vector3(f[i], f[i + 1], f[i + 2]));
        if (entry.weaponModel && entry.weaponModel.userData.isErifle) pts[0] = erifleMuzzleWorld(entry.weaponModel);
        spawnErifleBeam(pts, false);
    },
    exogun(entry, gunData, data) {
        if (data.type === 'reload') {
            entry.exoReload.t = 0;
            playExoSlingSound(entry.mesh.position);
            return;
        }
        if (data.type !== 'fire') return;
        playExoShotSound(entry.mesh.position);
        exoMuzzleFx(entry.weaponModel);
        if (typeof data.px === 'number' && typeof data.vx === 'number') {
            spawnProjectile(
                'exo',
                new THREE.Vector3(data.px, data.py, data.pz),
                new THREE.Vector3(data.vx, data.vy, data.vz),
                data.from,
                false
            );
        }
    },
    cooler(entry, gunData, data) {
        if (data.type !== 'fire') return;
        playCoolerShotSound(entry.mesh.position);
        coolerKick(entry.weaponModel);
        if (typeof data.px === 'number' && typeof data.vx === 'number') {
            spawnProjectile(
                'freeze',
                new THREE.Vector3(data.px, data.py, data.pz),
                new THREE.Vector3(data.vx, data.vy, data.vz),
                data.from,
                false
            );
        }
    },
    launcher(entry, gunData, data) {
        if (data.type === 'fire') {
            if (entry.glReload && entry.glReload.active) {
                finishGlReload(entry.glReload, gunData);
            }
            playGlShotSound(entry.mesh.position);
            triggerMuzzleFlashFX(gunData);
            const g = gunData.gun;
            g.chambers[g.cur] = false;
            if (typeof data.c === 'number') g.cur = data.c;
            else glAdvanceAfterShot(g);
            runGlFireAnimation(gunData);
            if (typeof data.px === 'number' && typeof data.vx === 'number') {
                spawnProjectile(
                    'launcher',
                    new THREE.Vector3(data.px, data.py, data.pz),
                    new THREE.Vector3(data.vx, data.vy, data.vz),
                    data.from,
                    false
                );
            }
        } else if (data.type === 'reload') {
            startRemoteGlReload(entry, gunData);
        }
    },
    rpg(entry, gunData, data) {
        if (data.type === 'fire') {
            playRpgLaunchSound(null);
            if (gunData.warheadGroup) gunData.warheadGroup.visible = false;
            spawnRpgBackblastFX(gunData);
            if (typeof data.px === 'number' && typeof data.vx === 'number') {
                spawnProjectile(
                    'rpg',
                    new THREE.Vector3(data.px, data.py, data.pz),
                    new THREE.Vector3(data.vx, data.vy, data.vz),
                    data.from,
                    false
                );
            }
        } else if (data.type === 'reload') {
            startRemoteRpgReload(entry, gunData);
        }
    },
    flaregun(entry, gunData, data) {
        if (data.type === 'fire') {
            playFlareShotSound();
            triggerMuzzleFlashFX(gunData);
            runFlareRecoilAnimation(gunData);
            gunData.gun.chamber = 'SPENT';

            if (typeof data.px === 'number' && typeof data.vx === 'number') {
                spawnProjectile(
                    'flare',
                    new THREE.Vector3(data.px, data.py, data.pz),
                    new THREE.Vector3(data.vx, data.vy, data.vz),
                    data.from,
                    false
                );
            }
        } else if (data.type === 'reload') {
            startRemoteFlareReload(entry, gunData);
        }
    },
};
REMOTE_WEAPON_EVENT_HANDLERS.candycane = REMOTE_WEAPON_EVENT_HANDLERS.sickle;

function handleRemoteGunEvent(entry, gunData, data) {
    const isSniperRifle = data.weaponKind === 'sniper';
    const isShotgun = data.weaponKind === 'shotgun';
    const isAR = isArFamilyKey(data.weaponKind);
    if (data.type === 'fire') {
        gunAudio.playGunshot();
        if (isSniperRifle) {
            triggerRifleMuzzleFlashFX(gunData);
            runRifleFireRecoil(gunData);
        } else if (isShotgun) {
            triggerMuzzleFlashFX(gunData);

            if (entry.shotgunAction && entry.shotgunAction.active) finishShotgunAction(entry.shotgunAction, gunData);
            gunData.gun.chamber = 'EMPTY';
            gunData.gun.spentInChamber = true;

            runShotgunRecoilAnimation(gunData, () => playRemoteShotgunPumpVisual(entry, gunData));
        } else if (isAR) {
            triggerMuzzleFlashFX(gunData);
            runARRecoilAnimation(gunData);
        } else {
            triggerMuzzleFlashFX(gunData);
            runGunRecoilAnimation(gunData);
        }

        spawnRemoteBulletsFromEvent(data);
    } else if (data.type === 'bolt') {
        if (isSniperRifle) playRemoteBoltCycleVisual(entry, gunData);
    } else if (data.type === 'reload') {
        if (isShotgun) {
            const portLoad = !data.chamberWasLive;
            const n = Math.max(0, Math.min(gunData.gun.maxAmmo, data.n | 0));
            startRemoteShotgunAction(entry, gunData, 'reload', buildShotgunReloadSteps(portLoad, n));
        } else {
            startRemoteReload(entry, isSniperRifle, !!data.chamberWasLive, isAR);
        }
    }
}

function startRemoteFlareReload(entry, gunData) {
    const st = entry.flareReload;
    if (!st) return;
    st.active = true;
    st.phaseIndex = 0;
    st.phase = FLARE_RELOAD_PHASES[0].name;
    st.t = 0;
    st.progress = 0;
    st.ejected = false;
    st.newShell = null;
    st.ammoApplied = false;
    st.closedSound = false;
    st.spunSound = false;
    playFlareBreakOpenSound();
}

function updateRemoteFlareReloadAnimations(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        if (!entry || !entry.flareReload || !entry.flareReload.active) continue;
        updateRemoteFlareReload(entry, delta);
    }
}

function updateRemoteFlareReload(entry, delta) {
    const st = entry.flareReload;
    const model = entry.weaponModel;

    if (!model || !model.userData || !model.userData.gun || entry.weaponKey !== 'flaregun') {
        st.active = false;
        st.phase = 'idle';
        st.newShell = null;
        setFlareHandShellVisible(entry.mesh, entry, false);
        entry.reloadGunTilt = 0;
        return;
    }
    const gunData = model.userData;
    const g = gunData.gun;
    const phase = FLARE_RELOAD_PHASES[st.phaseIndex];
    st.t += delta;
    const p = Math.min(1, st.t / phase.dur);
    st.progress = p;

    if (phase.name === 'break_open') entry.reloadGunTilt = easeInOutQuad(p) * FLARE_RELOAD_TILT_MAX;
    else if (phase.name === 'eject' || phase.name === 'insert') entry.reloadGunTilt = FLARE_RELOAD_TILT_MAX;
    else if (phase.name === 'snap_close') entry.reloadGunTilt = (1 - easeInOutQuad(p)) * FLARE_RELOAD_TILT_MAX;
    else entry.reloadGunTilt = 0;

    if (phase.name === 'eject' && !st.ejected && p >= 0.35) {
        st.ejected = true;
        ejectFlareCasing(gunData);
    }
    if (phase.name === 'insert' && !st.newShell) {
        const shell = gunData.createFlareShell(false);
        shell.position.set(0, 0.35, -0.62);
        gunData.barrelContent.add(shell);
        st.newShell = shell;
        playFlareInsertSound();
    }
    if (phase.name === 'insert' && !st.ammoApplied && p >= 0.92) {
        st.ammoApplied = true;
        g.chamber = 'LIVE';
        gunData.loadedShell = st.newShell;
    }
    if (phase.name === 'snap_close' && p >= 0.86 && !st.closedSound) {
        st.closedSound = true;
        playFlareSnapCloseSound();
    }
    if (phase.name === 'spin' && !st.spunSound) {
        st.spunSound = true;
        playFlareSpinSound();
    }

    stepFlareReloadVisual(gunData, st, entry.mesh, entry);

    if (p >= 1) {
        st.phaseIndex++;
        st.t = 0;
        st.progress = 0;
        if (st.phaseIndex >= FLARE_RELOAD_PHASES.length) {
            st.active = false;
            st.phase = 'idle';
            st.newShell = null;
            setFlareHandShellVisible(entry.mesh, entry, false);
            st.closedSound = false;
            st.spunSound = false;
            g.spinAngle = 0;
            g.spinYaw = 0;
            g.breakOpen = 0;
            entry.reloadGunTilt = 0;
            applyFlareTransforms(gunData);
            return;
        }
        st.phase = FLARE_RELOAD_PHASES[st.phaseIndex].name;
    }
}
