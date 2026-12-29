const duelRespawn = { at: 0, token: 0 };
function ensureDuelRespawnOverlay() {
    let el = document.getElementById('duel-respawn-overlay');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'duel-respawn-overlay';
    el.innerHTML =
        '<div class="down-title"></div><div class="down-sub">リスポーンまで… <span class="rs-sec"></span></div>';
    document.body.appendChild(el);
    return el;
}
function showDuelRespawnScreen(fromId, weaponKind) {
    const el = ensureDuelRespawnOverlay();
    el.querySelector('.down-title').textContent = kvText(fromId, weaponKind);
    el.classList.add('show');
    const deathOverlay = document.getElementById('duel-death-overlay');
    if (deathOverlay) deathOverlay.style.display = 'none';
    duelRespawn.at = Date.now() + DUEL_RESPAWN_DELAY_MS;
    const token = ++duelRespawn.token;
    const sec = el.querySelector('.rs-sec');
    const tick = () => {
        if (token !== duelRespawn.token) return;
        if (!duel.active || duel.phase === 'matchEnd') {
            hideDuelRespawnScreen();
            return;
        }
        const remain = Math.max(0, duelRespawn.at - Date.now());
        if (sec) sec.textContent = (remain / 1000).toFixed(1) + '秒';
        if (remain <= 0) {
            respawnDuelLocal();
            return;
        }
        requestAnimationFrame(tick);
    };
    tick();
}
function hideDuelRespawnScreen() {
    duelRespawn.token++;
    const el = document.getElementById('duel-respawn-overlay');
    if (el) el.classList.remove('show');
}

function pickDuelRespawnPoint() {
    const pts = duelRespawnPointsOf(duel.map);
    const foes = [];
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (!e || e.isDown || !duel.teams[id] || isTeammate(id)) continue;
        foes.push(e.mesh.position);
    }
    const scored = pts
        .map((p) => {
            let d = 1e9;
            for (const f of foes) d = Math.min(d, Math.hypot(f.x - p.x, f.z - p.z));
            return { p, d };
        })
        .sort((a, b) => b.d - a.d);
    const top = scored.slice(0, Math.min(3, scored.length));
    return top.length ? top[Math.floor(Math.random() * top.length)].p : duel.mySpawn || { x: 0, z: 0 };
}
function respawnDuelLocal() {
    hideDuelRespawnScreen();
    if (!duel.active || duel.phase === 'matchEnd') return;
    if (duelSpectateTimer) {
        clearInterval(duelSpectateTimer);
        duelSpectateTimer = null;
    }
    duelSpectateTarget = null;
    pvp.isDown = false;
    pvp.hp = pvp.maxHp;
    duel.downed[localPlayerId] = false;
    duelLifeDamagers = {};
    if (typeof resetThrowables === 'function') resetThrowables();
    resetHeldWeaponAfterLoadoutChange();
    refillAllGunAmmo();
    applyLoadoutToHotbar();
    renderSlotBarIcons();
    updateHpUI();
    const pt = pickDuelRespawnPoint();
    player.position.set(pt.x, duelGroundAt(pt.x, pt.z), pt.z);
    state.velocityY = 0;
    state.yaw = Math.atan2(-pt.x, -pt.z);
    player.visible = true;
    state.thirdPersonForcedByDeath = false;

    const now = Date.now();
    duelRespawnProt.until = now + DUEL_RESPAWN_PROT_MS;
    duelRespawnEdit.until = now + DUEL_RESPAWN_EDIT_MS;
    duelRespawnEdit.x = pt.x;
    duelRespawnEdit.z = pt.z;
    updateDuelLoadoutButton();
}

function handleDuelLocalDeath(fromId, weaponKind) {
    const killerEntry = fromId ? remotePlayers[fromId] : null;
    if (duelKillsRef) {
        const killer = ((!fromId || fromId === localPlayerId) && duelRecentDamagerId()) || fromId || duel.opponentId;
        duelKillsRef.push({
            killer,
            victim: localPlayerId,
            victimName: shownName(),
            weaponKind: weaponKind || null,

            assisters: Object.keys(duelLifeDamagers).filter((id) => id !== killer),
            match: duel.matchId || null,
            ts: Date.now(),
        });
    }
    duelLifeDamagers = {};

    if (fbDb && duel.roomId) {
        fbDb.ref('rooms/' + duel.roomId + '/deathReport').push({
            victim: localPlayerId,
            roundStartAt: duel.currentRoundStartAt || 0,
            ts: Date.now(),
            killer: fromId || null,
            wk: weaponKind || null,
            credit: duelRecentDamagerId() || null,
        });
    }

    duel.downed[localPlayerId] = true;
    if (isDuelRespawnMode()) {
        duelSpectateTarget = killerEntry && killerEntry.mesh ? killerEntry.mesh : null;
        showDuelRespawnScreen(fromId, weaponKind);
        return;
    }

    const textEl = document.getElementById('duel-death-text');
    if (textEl) textEl.textContent = kvText(fromId, weaponKind);
    const overlay = document.getElementById('duel-death-overlay');
    if (overlay) overlay.style.display = 'flex';

    duelSpectateTarget = pickDuelSpectateTarget(killerEntry);
    startDuelSpectateRefresh(killerEntry);
}

function pickDuelSpectateTarget(killerEntry) {
    for (const id in remotePlayers) {
        if (!isTeammate(id)) continue;
        const e = remotePlayers[id];
        if (e && !e.isDown) return e.mesh;
    }
    if (killerEntry && killerEntry.mesh) return killerEntry.mesh;
    for (const id in remotePlayers) {
        if (!isTeammate(id) && remotePlayers[id]) return remotePlayers[id].mesh;
    }
    return null;
}

let duelSpectateTimer = null;
function startDuelSpectateRefresh(killerEntry) {
    if (duelSpectateTimer) clearInterval(duelSpectateTimer);
    duelSpectateTimer = setInterval(() => {
        if (!duel.active || !pvp.isDown) {
            clearInterval(duelSpectateTimer);
            duelSpectateTimer = null;
            return;
        }
        duelSpectateTarget = pickDuelSpectateTarget(killerEntry);
    }, 400);
}

const duelLeftHandled = {}; // 1=確かめている間 2=抜けた
// 試合を抜けて、今もいない人。勝ち負けでは、もう倒れている人と同じに扱う(戻ってくれば、また数える)
function duelGone(id) {
    return duelLeftHandled[duel.roomId + ':' + id] === 2 && id !== localPlayerId && !remotePlayers[id];
}
const DUEL_LEFT_CONFIRM_MS = 900;
function handleDuelParticipantLeft(id) {
    if (!fbDb || !duel.roomId) return;
    const roomId = duel.roomId;
    const key = roomId + ':' + id;
    if (duelLeftHandled[key] === 1) return;
    duelLeftHandled[key] = 1;

    setTimeout(() => {
        if (!duel.active || duel.roomId !== roomId || duel.phase === 'matchEnd') return;
        // 一瞬消えただけならやり直せるように戻す
        if (remotePlayers[id]) {
            delete duelLeftHandled[key];
            return;
        }
        duelLeftHandled[key] = 2;
        const stillHere = Object.keys(remotePlayers).filter((rid) => duel.teams[rid]);
        const enemyStill = stillHere.filter((rid) => !isTeammate(rid));

        if (enemyStill.length === 0) {
            winDuelByOpponentDisconnect();
            return;
        }

        // ホストが落ちても続行(引き継いだ側がここでホストになってる)
        if (duel.isHost && fbDb) {
            fbDb.ref('rooms/' + roomId + '/deathReport').push({
                victim: id,
                roundStartAt: duel.currentRoundStartAt || 0,
                ts: Date.now(),
                left: true,
            });
        }
    }, DUEL_LEFT_CONFIRM_MS);
}

function winDuelByOpponentDisconnect() {
    if (!duel.active || duel.phase === 'matchEnd') return;

    duelVote.decided = true;
    if (duelVote.hostTimer) {
        clearInterval(duelVote.hostTimer);
        duelVote.hostTimer = null;
    }
    hideDuelVoteOverlay();
    const hostHere = duel.isHost || !!remotePlayers[duel.hostId];
    if (duel.isHost && duelRoundRef) {
        const sc = duel.scores || duelScoresOf(null);
        duelRoundRef.set(
            buildDuelRoundData({
                scoreA: sc.A,
                scoreB: sc.B,
                scoreC: sc.C,
                ffa: duelFfaScoresOf(sc),
                phase: 'matchEnd',
                winnerTeam: duel.myTeam,
            })
        );
    } else if (!hostHere) {
        duel.phase = 'matchEnd';
        showDuelVictory(true);
    }

    const br = document.getElementById('duel-btn-rematch');
    if (br) {
        br.textContent = '相手が退出しました';
        br.disabled = true;
    }
}

let duelDeathReportRef = null;

function watchDuelDeathReportsAsHost(duelRoomId, takeover) {
    duelDeathReportRef = fbDb.ref('rooms/' + duelRoomId + '/deathReport');
    const handled = {};
    let roundResolved = false;
    let tradePending = false;
    let lastRoundStartAt = 0;
    // 引き継ぎ時は処理済みの分をやり直さない
    if (takeover && p2pSession && p2pSession.roomId === duelRoomId) {
        const mm = p2pSession.mirror,
            base = ['rooms', duelRoomId];
        const ex = mm.get(base.concat(['deathReport'])) || {};
        const rd = mm.get(base.concat(['round'])) || {};
        const rr = mm.get(base.concat(['roundResult']));
        const cur = rd.phase === 'countdown' ? rd.startAt || 0 : 0;
        lastRoundStartAt = cur;
        duel.downed = {};
        for (const k in ex) {
            handled[k] = true;
            const d = ex[k];
            if (cur && d && d.victim && d.roundStartAt === cur) duel.downed[d.victim] = true;
        }
        if (cur && !isDuelRespawnMode() && rr && rr.roundStartAt === cur) {
            // 結果出た直後に前ホストが落ちたケース
            roundResolved = true;
            setTimeout(() => {
                if (duel.isHost) reportDuelRoundResult(rr.winnerTeam);
            }, 1500);
        }
    }
    const dD = duelDeathReportRef;
    healOn(
        dD,
        'child_added',
        (snap) => {
            const data = snap.val();
            if (!data || handled[snap.key]) return;
            handled[snap.key] = true;

            if (data.roundStartAt && data.roundStartAt !== lastRoundStartAt) {
                lastRoundStartAt = data.roundStartAt;
                roundResolved = false;
                duel.downed = {};
            }
            if (isDuelRespawnMode()) {
                if (!data.left) hostScoreRespawnDeath(data);
                return;
            }
            if (tradePending) {
                duel.downed[data.victim] = true;
                return;
            }
            if (roundResolved) return;
            duel.downed[data.victim] = true;

            const victimTeam = duel.teams[data.victim];
            const aliveNow = () =>
                duelTeamIds().filter((t) => duelTeamMembers(t).some((id) => !duel.downed[id] && !duelGone(id)));
            if (aliveNow().length > 1) return;

            const finalize = () => {
                tradePending = false;
                const aliveTeams = aliveNow();
                roundResolved = true;
                const teamIds = duelTeamIds();
                // 相打ち(全滅): 勝者なし。スコアは動かさず、もう一戦やり直す
                const draw = aliveTeams.length === 0;
                const winnerTeam = draw ? '' : aliveTeams[0];

                if (duelRoundRef) {
                    duelRoundRef.once('value', (rs) => {
                        const rd = rs.val();
                        if (!rd || rd.phase === 'matchEnd') return;
                        const roundNumber = (rd.scoreA || 0) + (rd.scoreB || 0) + (rd.scoreC || 0) + 1;
                        fbDb.ref('rooms/' + duelRoomId + '/roundResult').set({
                            roundNumber,
                            winnerTeam,
                            roundStartAt: lastRoundStartAt,
                            ts: Date.now(),
                            to: data.timeout ? 1 : 0,
                            draw: draw ? 1 : 0,
                        });
                    });
                }
                setTimeout(() => {
                    reportDuelRoundResult(winnerTeam);
                }, DUEL_ROUND_END_DELAY_MS);
            };
            // ほぼ同時のキルを拾うため、決着の確定を少しだけ待つ(タイムアップは即時)
            if (data.timeout) finalize();
            else {
                tradePending = true;
                setTimeout(finalize, DUEL_TRADE_WINDOW_MS);
            }
        },
        () => duelDeathReportRef === dD
    );
}

const DUEL_TIME_LIMIT_MS = 90000;
function duelHpOf(id) {
    if (id === localPlayerId) return Math.max(0, pvp.hp);
    const bot = botMatch.bots.find((b) => b.id === id);
    if (bot) return Math.max(0, bot.hp);
    const m = remoteMeta[id];
    return m && typeof m.hp === 'number' ? m.hp : hpMaxOf(id);
}
function duelTeamHp(team) {
    let sum = 0;
    for (const id of duelTeamMembers(team)) {
        if (!duel.downed[id] && !duelGone(id)) sum += duelHpOf(id);
    }
    return sum;
}
function duelTimeLimitApplies() {
    return (
        duel.active &&
        !isDuelRespawnMode() &&
        String(duel.phase).indexOf('countdown-') === 0 &&
        duel.battleStartMs > 0 &&
        !duelCountdownActive &&
        !duel.roundDecided
    );
}
function duelTimeLeftMs() {
    return duel.battleStartMs > 0 ? DUEL_TIME_LIMIT_MS - (Date.now() - duel.battleStartMs) : DUEL_TIME_LIMIT_MS;
}
function updateDuelTimeLimit() {
    const el = document.getElementById('duel-timer');
    if (!el) return;
    if (!duelTimeLimitApplies()) {
        sfxMatchLeft(-1);
        if (!duel.timeUp) el.style.display = 'none';
        return;
    }
    const remain = duelTimeLeftMs();
    sfxMatchLeft(Math.max(0, remain));
    const sec = Math.max(0, Math.ceil(remain / 1000));
    const txt = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    if (el.textContent !== txt) el.textContent = txt;
    el.style.display = 'block';
    el.classList.toggle('low', sec <= 10);
    el.classList.remove('up');
    if (remain <= 0 && duel.isHost && !duel.timeoutFired) {
        duel.timeoutFired = true;
        hostResolveDuelTimeout();
    }
}

function clearDuelTimeUp() {
    duel.timeUp = false;
    duel.timeoutFired = false;
    const te = document.getElementById('duel-timer');
    if (te) {
        te.style.display = 'none';
        te.className = '';
    }
}

function hostResolveDuelTimeout() {
    if (!fbDb || !duel.roomId) return;
    const teams = duelTeamIds();
    if (teams.length < 2) return;
    const hp = {};
    let best = -1;
    for (const t of teams) {
        hp[t] = duelTeamHp(t);
        if (hp[t] > best) best = hp[t];
    }
    const tops = teams.filter((t) => hp[t] === best);
    const winner = tops[Math.floor(Math.random() * tops.length)];
    for (const t of teams) {
        if (t === winner) continue;
        for (const id of duelTeamMembers(t)) {
            if (duel.downed[id]) continue;
            fbDb.ref('rooms/' + duel.roomId + '/deathReport').push({
                victim: id,
                roundStartAt: duel.currentRoundStartAt || 0,
                ts: Date.now(),
                timeout: true,
            });
        }
    }
}

function hostScoreRespawnDeath(data) {
    if (!duelRoundRef) return;
    const victimTeam = duel.teams[data.victim];
    if (!victimTeam) return;
    const killerTeam = data.killer ? duel.teams[data.killer] : null;
    const env = !data.killer || data.killer === data.victim || data.wk === 'fall' || data.wk === 'train';
    const ffa = isDuelFfa();
    let gain = [];
    if (!env && killerTeam && killerTeam !== victimTeam) gain = [killerTeam];
    else if (env && ffa) {
        const ct = data.credit ? duel.teams[data.credit] : null;
        if (ct && ct !== victimTeam) gain = [ct];
    } else if (env) gain = duelTeamIds().filter((t) => t !== victimTeam);
    if (!gain.length) return;
    const winScore = duelWinScore();
    duelRoundRef.transaction((rd) => {
        if (!rd) return rd;
        if (rd.phase !== 'countdown' || (data.roundStartAt && rd.startAt !== data.roundStartAt)) return;
        const key = { A: 'scoreA', B: 'scoreB', C: 'scoreC' };

        const get = (t) => (ffa ? (rd.ffa && rd.ffa[t]) || 0 : rd[key[t]] || 0);
        for (const t of gain) {
            if (ffa) {
                rd.ffa = rd.ffa || {};
                rd.ffa[t] = get(t) + 1;
            } else rd[key[t]] = get(t) + 1;
        }
        let best = null;
        for (const t of duelTeamIds()) if (get(t) >= winScore && (!best || get(t) > get(best))) best = t;
        if (best) {
            rd.phase = 'matchEnd';
            rd.winnerTeam = best;
            rd.startAt = null;
        }
        rd.ts = Date.now();
        return rd;
    });
}

function reportDuelRoundResult(winnerTeam) {
    if (!duelRoundRef) return; // もう試合を抜けている
    duelRoundRef.once('value', (snap) => {
        const data = snap.val();
        if (!data || data.phase === 'matchEnd') return;
        const sc = duelScoresOf(data);
        if (winnerTeam) sc[winnerTeam] = (sc[winnerTeam] || 0) + 1;

        const reachedWin = !!winnerTeam && sc[winnerTeam] >= DUEL_WIN_SCORE;
        if (reachedWin) {
            duelRoundRef.set(
                buildDuelRoundData({
                    scoreA: sc.A,
                    scoreB: sc.B,
                    scoreC: sc.C,
                    phase: 'matchEnd',
                    winnerTeam,
                })
            );
        } else {
            duel.downed = {};
            duelRoundRef.set(
                buildDuelRoundData({
                    scoreA: sc.A,
                    scoreB: sc.B,
                    scoreC: sc.C,
                    phase: 'countdown',
                    startAt: Date.now() + DUEL_ROUND_COUNTDOWN_MS,
                })
            );
        }
    });
}

const CORPSE_LIFETIME_MS = 3000;
const corpses = [];

function finPushDir(x, z, from) {
    if (!from) return null;
    const dx = x - from.x,
        dz = z - from.z,
        l = Math.hypot(dx, dz);
    return l > 0.05 ? { x: dx / l, z: dz / l } : null;
}

function finShooterGuess(x, z, byMe, exceptId) {
    if (byMe) return player.position;
    let best = null,
        bd = 80 * 80;
    for (const id in remotePlayers) {
        if (id === exceptId) continue;
        const e = remotePlayers[id];
        if (!e || !e.mesh) continue;
        const d2 = (e.mesh.position.x - x) ** 2 + (e.mesh.position.z - z) ** 2;
        if (d2 < bd) {
            bd = d2;
            best = e.mesh.position;
        }
    }
    if (!exceptId || exceptId !== localPlayerId) {
        const d2 = (player.position.x - x) ** 2 + (player.position.z - z) ** 2;
        if (d2 < bd) best = player.position;
    }
    return best;
}
function spawnCorpse(x, y, z, yaw, colorHex, finisherCode, byMe, fromPos) {
    if (
        finisherCode &&
        spawnFinisherCorpse(finisherCode, x, y, z, yaw, colorHex, !!byMe, false, finPushDir(x, z, fromPos))
    )
        return;
    const mesh = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, colorHex || 0xf0f0f0);

    const holder = new THREE.Group();
    holder.position.set(x, y, z);
    holder.rotation.y = yaw;
    mesh.rotation.x = -Math.PI / 2;

    mesh.position.y = 0.42;
    holder.add(mesh);

    scene.add(holder);
    corpses.push({ mesh: holder, expireAt: Date.now() + CORPSE_LIFETIME_MS, mode: gameMode });
}

// ロビーの試合中継テレビに映る人の死体。試合の場所の座標なので、ロビーでは隠し、テレビを描く間だけ見せる(renderLobbyTv)
function spawnTvCorpse(entry, colorHex) {
    const n = corpses.length,
        m = entry.mesh;
    spawnCorpse(m.position.x, m.position.y, m.position.z, m.rotation.y, colorHex, 0);
    for (let i = n; i < corpses.length; i++) {
        corpses[i].tv = true;
        corpses[i].mesh.visible = false;
    }
}
function clearTvCorpses() {
    for (let i = corpses.length - 1; i >= 0; i--)
        if (corpses[i].tv) {
            disposeCorpse(corpses[i]);
            corpses.splice(i, 1);
        }
}
