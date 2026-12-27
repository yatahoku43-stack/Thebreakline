function updateRemoteThrowAnims(delta) {
    for (const rid in remotePlayers) {
        const ta = remotePlayers[rid].throwAnim;
        if (!ta || !ta.active) continue;
        ta.t += delta;
        ta.progress = Math.min(1, ta.t / THROW_ANIM.duration);
        if (ta.progress >= 1) {
            ta.active = false;
            ta.progress = 0;
        }
    }
}
function updateRemotePlayers(delta) {
    updateRemoteThrowAnims(delta);

    for (const kid in remotePlayers) {
        const ks = remotePlayers[kid].knifeSwing;
        if (ks.active) {
            ks.t += delta;
            ks.progress = Math.min(1, ks.t / KNIFE_CONFIG.swingDuration);
            if (ks.progress >= 1) {
                ks.active = false;
                ks.progress = 0;
            }
        }

        const kt = remotePlayers[kid].knifeThrust;
        if (kt && kt.active) {
            kt.t += delta;
            kt.progress = Math.min(1, kt.t / KNIFE_CONFIG.thrustDuration);
            if (kt.progress >= 1) {
                kt.active = false;
                kt.progress = 0;
            }
        }

        const sd = remotePlayers[kid].satchelDetonateAnim;
        if (sd && sd.active) {
            sd.t += delta;
            sd.progress = Math.min(1, sd.t / SATCHEL_DETONATE_ANIM.duration);
            if (remotePlayers[kid].satchelDetonatorModel)
                poseSatchelDetonatorInHand(
                    remotePlayers[kid].mesh,
                    remotePlayers[kid].satchelDetonatorModel,
                    sd.progress
                );
            if (sd.progress >= 1) {
                sd.active = false;
                sd.progress = 0;
                setSatchelDetonatorVisible(remotePlayers[kid].mesh, false, remotePlayers[kid]);
            }
        }
    }

    for (const fid in remotePlayers) {
        const fa = remotePlayers[fid].fistAttack;
        if (!fa || !fa.punching) continue;
        fa.t += delta;
        fa.progress = Math.min(1, fa.t / FIST_CONFIG.swingDuration);
        if (fa.progress >= 1) {
            fa.punching = false;
            fa.progress = 0;
        }
    }

    for (const skid in remotePlayers) {
        const sk = remotePlayers[skid].sickleAttack;
        if (!sk) continue;
        if (sk.dashing) sk.dashT = (sk.dashT || 0) + delta;
        if (!sk.swinging) continue;
        sk.t += delta;
        sk.progress = Math.min(1, sk.t / SICKLE_CONFIG.swingDuration);
        if (sk.progress >= 1) {
            sk.swinging = false;
            sk.progress = 0;
        }
    }

    for (const eqid in remotePlayers) {
        const entry = remotePlayers[eqid];
        const anim = entry.equipAnim;
        if (!anim || anim.state !== 'draw') continue;
        const model = entry.weaponModel;

        if (entry.tvData) anim.knifeToss = anim.flareSpin = false; // 中継の人: 投げ上げたナイフや音はロビーに出てしまうので、普通に取り出すだけ
        if (anim.knifeToss && model) {
            updateKnifeTossFor(entry.mesh, model, anim, entry.knifeTossState, entry.mesh.rotation.y);
        }
        if (anim.flareSpin && model && model.userData && model.userData.gun) {
            updateFlareDrawSpinFor(model.userData, anim);
        }
        if (stepEquipDraw(anim, delta)) {
            if (anim.knifeToss) {
                if (model) endKnifeTossAirborneFor(entry.mesh, model, entry.knifeTossState);
                anim.knifeToss = false;
            }
            anim.sickleSpin = false;
            if (anim.flareSpin) {
                anim.flareSpin = false;
                if (model && model.userData && model.userData.gun) {
                    model.userData.gun.spinAngle = 0;
                    model.userData.gun.spinYaw = 0;
                    applyFlareTransforms(model.userData);
                }
            }
        }
    }

    for (const ktid in remotePlayers) {
        const entry = remotePlayers[ktid];
        const kt = entry.katanaAttack,
            kp = entry.katanaParry;
        if (kt && kt.swinging) {
            kt.t += delta;
            kt.progress = Math.min(1, kt.t / KATANA_CONFIG.swingDuration);
            if (kt.progress >= 1) {
                kt.swinging = false;
                kt.progress = 0;
            }
        }
        if (kp) {
            const target = kp.active ? 1 : 0;
            kp.blend += (target - kp.blend) * smoothK(delta, KATANA_CONFIG.parryBlendSpeed);
            if (Math.abs(target - kp.blend) < 0.001) kp.blend = target;

            if (kp.active) kp.t += delta;
            if (entry.weaponModel) updateKatanaEdgeGlow(entry.weaponModel, kp);
        }
    }

    for (const sbid in remotePlayers) {
        const sb = remotePlayers[sbid].shieldBash;
        if (!sb || !sb.bashing) continue;
        sb.bashT += delta;
        sb.bashProgress = Math.min(1, sb.bashT / SHIELD_CONFIG.bashDuration);
        if (sb.bashProgress >= 1) {
            sb.bashing = false;
            sb.bashProgress = 0;
            sb.bashT = 0;
        }
    }

    for (const whid in remotePlayers) {
        const wb = remotePlayers[whid].warhornBlow;
        if (!wb || !wb.blowing) continue;
        wb.t += delta;
        wb.progress = Math.min(1, wb.t / WARHORN.motionDuration);
        if (wb.progress >= 1) {
            wb.blowing = false;
            wb.progress = 0;
            wb.t = 0;
        }
    }

    updateRemoteReloadAnimations(delta);
    const crowdMany = gameMode === 'lobby' && Object.keys(remotePlayers).length > 8;
    crowdFrame++;
    if (crowdMany) camera.getWorldDirection(_crowdF);
    let crowdI = 0;
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        const mesh = entry.mesh;

        mesh.visible =
            !entry.isDown &&
            entry.remoteGameMode === gameMode &&
            !duelResultShow.active &&
            !(entry.adminInvis && !adminReal());
        updateRemoteSpawnProtBubble(entry, delta);
        updateRemoteFrozenShell(entry);
        if (entry.weaponKey === 'trowel' && entry.trowelAnim && entry.trowelAnim.active) {
            entry.trowelAnim.t += delta;
            if (entry.trowelAnim.t >= trowelAnimDur(entry.trowelAnim)) entry.trowelAnim.active = false;
        }
        if (entry.weaponKey === 'orbital') {
            if (entry.isDown) entry.orbGone = 0;
            if (advanceOrbSwing(entry.orbSwing, delta)) {
                entry.orbGone = ORB.regenSec;
                breakOrbRod(entry.weaponModel);
            }
            if (entry.orbGone > 0) entry.orbGone = Math.max(0, entry.orbGone - delta);
            updateOrbitalModelFx(entry.weaponModel, entry.orbSwing, entry.orbGone <= 0);
        }
        if (entry.weaponKey === 'exogun') updateExoModelFx(entry.weaponModel, entry.exoReload, delta);
        if (entry.weaponKey === 'erifle') updateErifleModelFx(entry.weaponModel, delta);
        if (entry.weaponKey === 'cooler') {
            if (entry.isDown && entry.weaponModel && entry.weaponModel.userData)
                entry.weaponModel.userData.iceTarget = 1;
            updateCoolerModelFx(entry.weaponModel, delta);
        }

        if (entry.nametag) {
            const isAlly2v2 = gameMode === 'duelArena' && duel.active && isDuelTeamMode(duel.mode) && isTeammate(id);
            setNametagName(entry.nametag, entry.name, isAlly2v2);
            entry.nametag.visible = isAlly2v2 || gameMode === 'lobby' || gameMode === 'arena';

            entry.nametag.renderOrder = isAlly2v2 ? 1000 : 998;
            if (isAlly2v2) updateAllyNametagScale(entry.nametag);

            if (entry.aimAssistIcon) {
                entry.aimAssistIcon.visible =
                    !!entry.aimAssistOn && (isAlly2v2 || gameMode === 'lobby' || gameMode === 'arena');
                entry.aimAssistIcon.renderOrder = isAlly2v2 ? 1000 : 998;
            }
        }

        const snapNow = !!(entry.snapTo && entry.targetPos.distanceTo(entry.snapTo) < 1.0);
        if (snapNow) entry.snapTo = null;
        const nbuf = entry.netBuf;
        if (snapNow || !nbuf || nbuf.length === 0) {
            // 復帰地点などへ即移動(バッファも捨てる)
            mesh.position.copy(entry.targetPos);
            mesh.rotation.y = entry.targetYaw;
            if (nbuf) {
                nbuf.length = 0;
                nbuf.push({
                    t: performance.now() - 1000,
                    x: entry.targetPos.x,
                    y: entry.targetPos.y,
                    z: entry.targetPos.z,
                    yaw: entry.targetYaw,
                });
            }
        } else {
            const nowMs2 = performance.now();
            // 表示を遅らせる秒数: 平均の間隔の1.5倍+ゆらぎの3倍(0.07〜0.2秒)
            const delaySec = Math.min(
                gameMode === 'lobby' ? 0.5 : NET_DELAY_MAX,
                Math.max(NET_DELAY_MIN, (entry.netGap || 0.05) * 1.5 + (entry.netJit || 0) * 3)
            );
            entry.netDelay = entry.netDelay
                ? entry.netDelay + (delaySec - entry.netDelay) * Math.min(1, delta * 2)
                : delaySec; // 遅れ自体はゆっくり変えて、急に伸び縮みさせない
            const rt = nowMs2 - entry.netDelay * 1000;
            // rtより前で一番新しい点を探す
            let i1 = nbuf.length - 1;
            while (i1 > 0 && nbuf[i1 - 1].t > rt) i1--; // nbuf[i1-1].t <= rt < nbuf[i1].t になる位置
            let px, py, pz, pyaw;
            if (nbuf[0].t >= rt) {
                // まだ最初の点より前: そこに置く
                const f = nbuf[0];
                px = f.x;
                py = f.y;
                pz = f.z;
                pyaw = f.yaw;
            } else if (i1 < nbuf.length && nbuf[i1].t > rt) {
                // 2点の間: 補間
                const A = nbuf[i1 - 1],
                    B = nbuf[i1],
                    k = (rt - A.t) / Math.max(1, B.t - A.t);
                px = A.x + (B.x - A.x) * k;
                py = A.y + (B.y - A.y) * k;
                pz = A.z + (B.z - A.z) * k;
                let yd = B.yaw - A.yaw;
                yd = Math.atan2(Math.sin(yd), Math.cos(yd));
                pyaw = A.yaw + yd * k;
            } else {
                // 最新の点より先: 少しだけ先読み(止まる・曲がる時に行き過ぎないよう短く)
                const L = nbuf[nbuf.length - 1];
                px = L.x;
                py = L.y;
                pz = L.z;
                pyaw = L.yaw;
                const P = nbuf.length > 1 ? nbuf[nbuf.length - 2] : null;
                if (P && !entry.isDown && L.t - P.t > 8) {
                    const over = Math.min(NET_EXTRAP_MAX, Math.max(0, (rt - L.t) / 1000));
                    const vx = (L.x - P.x) / ((L.t - P.t) / 1000),
                        vz = (L.z - P.z) / ((L.t - P.t) / 1000);
                    if (vx * vx + vz * vz < 30 * 30) {
                        px += vx * over;
                        pz += vz * over;
                    }
                }
            }
            // 古い点を捨てる(rtの手前の1点は残す)
            let drop = 0;
            while (drop < nbuf.length - 2 && nbuf[drop + 1].t < rt - 300) drop++;
            if (drop > 0) nbuf.splice(0, drop);
            mesh.position.set(px, py, pz);
            let yd2 = pyaw - mesh.rotation.y;
            yd2 = Math.atan2(Math.sin(yd2), Math.cos(yd2));
            mesh.rotation.y += yd2 * Math.min(1, delta * 30);
        }

        const movedDist = mesh.position.distanceTo(entry.prevPos);

        if (!entry.smoothVel) entry.smoothVel = new THREE.Vector3();
        if (delta > 1e-4) {
            _xlVelSample.copy(mesh.position).sub(entry.prevPos).divideScalar(delta);
            entry.smoothVel.lerp(_xlVelSample, Math.min(1, delta * 8));
        }
        entry.prevPos.copy(mesh.position);

        if (entry.localState.isRunning) {
            entry.localState.runHoldTime += delta;
        } else {
            entry.localState.runHoldTime = 0;
        }

        entry.cwD = (entry.cwD || 0) + delta;
        entry.cwM = (entry.cwM || 0) + movedDist;
        const drawing = entry.equipAnim && entry.equipAnim.state === 'draw';
        if (!drawing && mesh.visible && (crowdFrame + crowdI++) % crowdStride(mesh, crowdMany) !== 0) continue;
        const wDelta = entry.cwD,
            wDist = entry.cwM;
        entry.cwD = entry.cwM = 0;
        updatePlayerWalkAnimation(mesh, wDist, wDelta, {
            onGround: entry.localState.onGround,
            velocityY: 0,
            justLanded: false,
            sliding: entry.localState.sliding,
            isRunning: entry.localState.isRunning,
            runHoldTime: entry.localState.runHoldTime,
            crouching: entry.localState.crouching,
            sitting: !!entry.localState.sitting,
        });

        updateStowedShieldFor(mesh, !!entry.shieldOnBack);

        const isXbowGlint = entry.weaponKey === 'crossbow';
        const lensMesh =
            entry.weaponModel && entry.weaponKey === 'sniper'
                ? entry.weaponModel.userData.scopeFrontLensMesh
                : entry.weaponModel && isXbowGlint
                  ? entry.weaponModel.userData.lensMesh
                  : null;
        if (entry.adsActive && lensMesh && mesh.visible) {
            entry.glintTime += delta;
            lensMesh.updateMatrixWorld(true);
            lensMesh.getWorldPosition(entry.glintSprite.position);
            updateScopeGlintDistanceScale(entry.glintSprite);
            if (isXbowGlint) entry.glintSprite.scale.multiplyScalar(CROSSBOW.glintScale);
            const intensity = computeScopeGlintIntensity(entry.glintTime) * (isXbowGlint ? 0.7 : 1);
            entry.glintSprite.material.opacity = intensity;
            entry.glintSprite.visible = intensity > 0.02;
        } else {
            entry.glintTime = 0;
            entry.glintSprite.visible = false;
        }
    }
}
