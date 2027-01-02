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
    if (player.position.y < -46 && !(extra && extra.ins)) crwScare(player.position, state.yaw);
    if (!extra || !extra.ins) gmoHit();
    if (state.isRunning) state.runHoldTime = Math.min(state.runHoldTime, RUN_POSE_DELAY - RUN_CARRY_FIRE_HOLD);
    broadcastEvent('fire', weaponKind, extra);
}

function broadcastReloadEvent(weaponKind, chamberWasLive) {
    broadcastEvent('reload', weaponKind, Object.assign({ chamberWasLive: !!chamberWasLive }, magzNow()));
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
    if (data.type === 'dn') {
        dnRemote(data);
        return;
    }
    if (data.type === 'bx') {
        bxHear(data);
        return;
    }
    if (data.type === 'em') {
        emoHear(data);
        return;
    }
    if (data.type === 'wsl') {
        const e = remotePlayers[data.from];
        if (e && e.mesh) wskLevStart(e.mesh);
        return;
    }
    if (data.type === 'ksnd') {
        killSndRemote(data);
        return;
    }
    if (data.type === 'sig') {
        sigHear(data);
        return;
    }
    if (data.type === 'kc' || data.type === 'cam') {
        secRemote(data);
        return;
    }
    if (gameMode === 'lobby' && !lbaFrom(data.from)) return; // ロビーで武器を使えるのは本物の管理者だけ
    if (data.type === 'fire' && !data.ins && player.position.y < -46) {
        const e = remotePlayers[data.from];
        if (e && e.mesh) crwScare(e.mesh.position, e.mesh.rotation.y);
    }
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
    if (data.ins && HD[entry.weaponKey] && HD[entry.weaponKey].step) {
        hdPlay(
            entry.mesh,
            entry.weaponKey === 'fist' && data.ins > 1 && lbaFrom(data.from)
                ? data.ins === 3
                    ? 'clapOff'
                    : 'clapOn'
                : 'inspect'
        );
        return;
    }
    snxAs(entry, () => {
        // この間に鳴る音は、相手の場所から
        if (gmoRemoteEvent(entry, data)) return;
        const handler = REMOTE_WEAPON_EVENT_HANDLERS[data.weaponKind] || handleRemoteGunEvent;
        handler(entry, gunData, data);
    });
}

const REMOTE_WEAPON_EVENT_HANDLERS = {
    briefcase(entry, gunData, data) {
        if (data.type !== 'fire') return;
        startRemoteBriefcase(entry, gunData, data);
    },

    gunblade(entry, gunData, data) {
        if (data.type !== 'fire' || hdOf(entry.mesh) !== 'gunblade') return;
        const st = hdState(entry.mesh);
        if (data.ins) hdPlay(entry.mesh, 'inspect');
        else if (data.dashStart) {
            hdPlay(entry.mesh, 'dash');
            playGunbladeSwingSound(entry.mesh.position, 0.7);
        } else if (data.g) {
            gbShotMotion(entry.mesh, true);
            st.blT = 1;
            playGunbladeShotSound(entry.mesh.position);
            spawnRemoteBulletsFromEvent(data);
        } else hdPlay(entry.mesh, 's' + (data.stage === 1 ? 1 : data.stage === 2 ? 2 : 0));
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
        if (data.ins) {
            hdPlay(entry.mesh, 'inspect');
            return;
        }
        const st = entry.chainsaw || (entry.chainsaw = newChainsawAnimState());
        if (st.mode === 'start' || st.mode === 'boost') return;
        st.mode = 'swing';
        st.t = 0;
        st.stage = (data.stage || 0) & 1;
        if (entry.mesh) playChainsawSwingRev(chainsawVolAt(entry.mesh.position));
    },

    knife(entry, gunData, data) {
        if (data.type !== 'fire') return;
        gunAudio.playFistWhoosh();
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
        if (data.type === 'fire' && data.detonateSwitch) {
            entry.satchelDetonateAnim.active = true;
            entry.satchelDetonateAnim.t = 0;
            entry.satchelDetonateAnim.progress = 0;
            if (entry.mesh) setSatchelDetonatorVisible(entry.mesh, true, entry);
        }
    },

    katana(entry, gunData, data) {
        if (data.type !== 'fire') return;
        if (data.ins) {
            hdPlay(entry.mesh, 'inspect');
            return;
        }
        if (data.parry) {
            if (entry.katanaParry) {
                entry.katanaParry.active = true;
                entry.katanaParry.t = 0;
            }
        } else {
            gunAudio.playFistWhoosh();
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
        gunAudio.playFistWhoosh();
        entry.fistAttack.punching = true;
        entry.fistAttack.t = 0;
        entry.fistAttack.progress = 0;
        entry.fistAttack.stage = typeof data.stage === 'number' ? data.stage : 0;
    },

    shield(entry, gunData, data) {
        if (data.type !== 'fire') return;
        gunAudio.playFistWhoosh();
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
            if (entry.mesh) playSickleDashSound(entry.mesh.position);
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
            /* リロードは gmoRemoteEvent が受け取る */
        }
    },
    wildcat(entry, gunData, data) {
        if (data.type === 'fire') {
            gunAudio.playGunshot();
            triggerMuzzleFlashFX(gunData);
            runWildcatFireAnimation(gunData);
            spawnRemoteBulletsFromEvent(data);
        } else if (data.type === 'reload') {
            /* リロードは gmoRemoteEvent が受け取る */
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
        handleRemoteGunEvent(entry, gunData, data);
    },

    revolver(entry, gunData, data) {
        if (data.type === 'fire' && data.ins) {
            startRemoteRevolverInspect(entry, gunData);
            return;
        }

        revStop(entry.mesh);
        if (data.type === 'fire') {
            const rg = gunData.gun;

            rg.currentChamber = (rg.currentChamber + 1) % REVOLVER_CHAMBERS;
            rg.fanning = !!data.fan;
            rg.lastFireTime = performance.now() / 1000;
            if (data.dry) {
                gunAudio.playDryClick();
                revFireMotion(entry.mesh, gunData, !!data.fan, true);
            } else {
                gunAudio.playGunshot();
                triggerMuzzleFlashFX(gunData);
                rg.chambers[rg.currentChamber] = 'SPENT';
                revFireMotion(entry.mesh, gunData, !!data.fan, false);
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
        a.stage = Math.max(0, data.stage | 0) % 3;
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
        if (data.type === 'fire' && data.ins) hdPlay(entry.mesh, 'inspect');
        else if (data.type === 'fire') {
            playFlareShotSound();
            triggerMuzzleFlashFX(gunData);
            gunData.gun.chamber = 'SPENT';
            flareFireMotion(entry.mesh, gunData);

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
            hdPlay(entry.mesh, 'reload');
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
