// お裾分け(J)と火のリレー(K)
// 他の人の状態は位置パケットの a に乗っている。bit15 差し出し中 / bit16 受け取った直後 / bit17 火を借りている最中
const CIG_SHARE_RANGE = 2.6,
    CIG_FIRE_RANGE = 1.9;
function cigPeers(range, test) {
    if (gameMode !== 'lobby') return null;
    const p = player.position;
    let best = null,
        bd = range;
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (!e || !e.mesh || e.tvData || e.isDown || e.remoteGameMode !== 'lobby' || !e.mesh.visible) continue;
        if (Math.abs(e.mesh.position.y - p.y) > 1.3) continue;
        const code = e.act | 0;
        if (test && !test(code)) continue;
        const d = Math.hypot(e.mesh.position.x - p.x, e.mesh.position.z - p.z);
        if (d < bd) {
            bd = d;
            best = { id: id, e: e, code: code, d: d };
        }
    }
    return best;
}

function cigPeerName(pr) {
    return (pr && pr.e && pr.e.name) || '誰か';
}

function cigCanUseKeys() {
    return (
        gameMode === 'lobby' &&
        !lbaArmed() &&
        !cigShopOpen &&
        !cigBanActive &&
        !cigPen.active &&
        !lobbyVendOpen &&
        !isLoadoutScreenOpen()
    );
}

function cigJKey() {
    if (!cigCanUseKeys()) return false;
    const S = cigSt;
    if (S.phase !== 'none') return false;
    if (S.offer) {
        S.offer = false;
        cigToast('お裾分けをやめた');
        return true;
    }
    const giver = cigPeers(CIG_SHARE_RANGE, (c) => !!((c >> 15) & 1));
    if (giver) {
        if (S.brand && S.left >= S.brand.count) {
            cigToast('箱がいっぱいでもらえない');
            return true;
        }
        const b = CIG_BRANDS[((giver.code >> 12) & 7) - 1] || CIG_BRANDS[0];
        if (!S.brand) {
            cigSetPack(b);
            S.left = 1;
            cigPackShow(S.packMesh, S.left);
        } else S.left = Math.min(S.brand.count, S.left + 1);
        cigPackShow(S.packMesh, S.left);
        S.acceptT = 2.5;
        lobbyDrinkSfx('buy');
        cigToast(cigPeerName(giver) + ' からたばこをもらった');
        return true;
    }
    if (S.brand && S.left > 0 && cigPeers(CIG_SHARE_RANGE, null)) {
        if (dn.h[0] && dn.h[1]) {
            cigToast('両手がふさがっています');
            return true;
        }
        S.offer = true;
        S.offerT = 0;
        cigToast('たばこを差し出した(もらってくれるのを待っています)');
        cigSfx('pack');
        return true;
    }
    return false;
}

function cigKKey() {
    if (!cigCanUseKeys()) return false;
    const S = cigSt;
    if (S.phase !== 'none' || !S.brand || S.left <= 0) return false;
    const lender = cigPeers(CIG_FIRE_RANGE, (c) => (c & 7) >= 3);
    if (!lender) return false;
    cigStartTake(true);
    return true;
}

function cigShareTick(delta) {
    const S = cigSt;
    if (S.acceptT > 0) S.acceptT -= delta;
    if (S.lendCd > 0) S.lendCd -= delta;
    if (S.offer) {
        S.offerT += delta;
        if (S.phase !== 'none' || !S.brand || S.left <= 0 || S.offerT > 12) {
            S.offer = false;
            if (S.offerT > 12) cigToast('お裾分けの受け取り手がいなかった');
        } else if (S.offerT > 0.4) {
            const taker = cigPeers(CIG_SHARE_RANGE + 0.4, (c) => !!((c >> 16) & 1));
            if (taker) {
                S.offer = false;
                S.left--;
                cigPackShow(S.packMesh, S.left);
                cigToast(cigPeerName(taker) + ' にたばこをあげた');
                if (S.brand && S.left <= 0) cigDiscardPack();
            }
        }
    }

    // 火を貸した時の通知
    if (S.lit && (S.phase === 'hold' || S.phase === 'puff') && S.lendCd <= 0) {
        const b = cigPeers(CIG_FIRE_RANGE + 0.7, (c) => !!((c >> 17) & 1));
        if (b) {
            S.lendCd = 6;
            cigToast(cigPeerName(b) + ' に火を貸した');
        }
    }
}

function cigAshKey() {
    const S = cigSt;
    if (S.phase !== 'hold' && S.phase !== 'puff') return false;
    const a = cigNearAsh();
    if (!a) return false;
    cigEnd('灰皿に入れました', 'out', a);
    return true;
}

function cigShopEKey() {
    if (
        gameMode !== 'lobby' ||
        cigShopOpen ||
        cigBanActive ||
        cigPen.active ||
        lobbyVendOpen ||
        isLoadoutScreenOpen() ||
        (typeof finUi !== 'undefined' && finUi.open)
    )
        return false;
    if (cigSt.modeE === 'ash') return cigAshKey();
    if (cigSt.modeE === 'box') return cigTossPack();
    if (cigSt.modeE !== 'shop') return false;
    cigShopOpenUi();
    return true;
}

function cigBuildHoleMesh() {
    const tex = lobbyCreateTextureFromCanvas(
        (ctx, w, h) => {
            ctx.clearRect(0, 0, w, h);
            const c = w / 2,
                g = ctx.createRadialGradient(c, c, 0, c, c, c * 0.8);
            g.addColorStop(0, '#000000');
            g.addColorStop(0.82, '#000000');
            g.addColorStop(1, '#241a12');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(c, c, c * 0.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(90,80,70,0.9)';
            ctx.lineWidth = 3;
            for (let k = 0; k < 16; k++) {
                const a = (k / 16) * Math.PI * 2 + Math.random() * 0.2;
                let r = c * 0.78;
                ctx.beginPath();
                ctx.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
                for (let j = 0; j < 4; j++) {
                    r += c * (0.04 + Math.random() * 0.05);
                    const aa = a + (Math.random() - 0.5) * 0.18;
                    ctx.lineTo(c + Math.cos(aa) * r, c + Math.sin(aa) * r);
                }
                ctx.stroke();
            }
        },
        256,
        256
    );
    const m = new THREE.Mesh(
        new THREE.CircleGeometry(1, 48),
        new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -2,
        })
    );
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 6;
    m.scale.setScalar(0.001);
    return cigFinishMesh(m);
}

function cigPenaltyStart() {
    const P = cigPen;
    if (P.active) return;
    if (lobbySeat.active) lobbySeatToggle();
    cigEnsureUi();
    cigShopClose();
    P.active = true;
    P.phase = 'hole';
    P.t = 0;
    cigHole.x = player.position.x;
    cigHole.z = player.position.z;
    cigHole.r = 0;
    cigHole.open = false;
    P.holeMesh = cigBuildHoleMesh();
    P.holeMesh.position.set(cigHole.x, player.position.y + 0.06, cigHole.z);
    lobbyGroup.add(P.holeMesh);
    cigEnd(null, null);
    for (const k in keys) keys[k] = false;
    state.moveForward = 0;
    state.moveRight = 0;
    state.slideVelX = 0;
    state.slideVelZ = 0;
    cigHidePrompts();
    cigSfx('rumble');
}

function cigPenTick(delta) {
    const P = cigPen,
        S = cigSt;
    P.t += delta;
    state.moveForward = 0;
    state.moveRight = 0;
    state.slideVelX = 0;
    state.slideVelZ = 0;
    if (P.phase === 'hole') {
        const k = cigEase(Math.min(1, P.t / 0.6));
        cigHole.r = k * CIG_HOLE_R;
        if (P.holeMesh) P.holeMesh.scale.setScalar(Math.max(0.001, cigHole.r));
        if (P.t < 0.6) {
            player.position.x += (Math.random() - 0.5) * 0.004;
        }
        if (P.t >= 0.65) {
            cigHole.open = true;
            P.phase = 'fall';
            cigSfx('whoosh');
        }
    } else if (P.phase === 'fall') {
        const y = player.position.y;
        if (S.fadeEl) S.fadeEl.style.opacity = String(cigClamp((-y - 0.8) / 5, 0, 1));
        if (y < -16 || P.t > 8) cigBanStart();
    } else if (P.phase === 'ban') {
        player.position.y = -80;
        state.velocityY = 0;
        state.onGround = false;
    }
}

function cigBanShow() {
    cigEnsureUi();
    cigBanActive = true;
    for (const k in keys) keys[k] = false;
    blExitLock();
    cigSt.banEl.classList.add('show');
    cigBanTick();
    if (!cigBanTimer) cigBanTimer = setInterval(cigBanTick, 250);
}

function cigBanStart() {
    cigBanUntil = Date.now() + CIG_BAN_MS;
    try {
        localStorage.setItem(CIG_BAN_KEY, String(cigBanUntil));
    } catch (e) {}
    cigPen.phase = 'ban';
    cigPen.t = 0;
    cigSetPack(null);
    cigSt.fadeEl.style.opacity = '1';
    cigBanShow();
}

function cigBanTick() {
    if (!cigBanActive) return;
    const rest = cigBanUntil - Date.now();
    if (rest <= 0) {
        cigBanEnd();
        return;
    }
    const sec = Math.ceil(rest / 1000);
    if (cigSt.banTimeEl) cigSt.banTimeEl.textContent = Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2);
}

function cigBanEnd() {
    cigBanActive = false;
    try {
        localStorage.removeItem(CIG_BAN_KEY);
    } catch (e) {}
    if (cigBanTimer) {
        clearInterval(cigBanTimer);
        cigBanTimer = null;
    }
    if (cigSt.banEl) cigSt.banEl.classList.remove('show');
    if (cigPen.active) {
        player.position.set(0, 0, 12);
        state.velocityY = 0;
        state.onGround = true;
        cigHole.open = false;
        cigHole.r = 0;
        if (cigPen.holeMesh) {
            lobbyGroup.remove(cigPen.holeMesh);
            cigPen.holeMesh = null;
        }
        cigPen.active = false;
        cigPen.phase = '';
        if (cigSt.fadeEl) cigSt.fadeEl.style.opacity = '0';
    }
}

function cigBanInit() {
    let until = 0;
    try {
        until = Number(localStorage.getItem(CIG_BAN_KEY)) || 0;
    } catch (e) {}
    if (until > Date.now()) {
        cigBanUntil = until;
        cigBanShow();
    } else if (until) {
        try {
            localStorage.removeItem(CIG_BAN_KEY);
        } catch (e) {}
    }
}

function updateCigarette(delta) {
    const S = cigSt;
    if (cigPen.active) {
        if (gameMode === 'lobby') cigPenTick(delta);
        cigHidePrompts();
        return;
    }
    if (cigBanActive) {
        state.moveForward = 0;
        state.moveRight = 0;
        cigHidePrompts();
        return;
    }
    if (gameMode !== 'lobby' || pvp.isDown || isLoadoutScreenOpen()) {
        cigHidePrompts();
        if (cigShopOpen) cigShopClose();
        if (S.phase !== 'none') cigEnd(null, null);
        S.offer = false;
        S.lung = 0;
        return;
    }
    if (S.lit && S.phase !== 'puff' && S.phase !== 'none') {
        S.burn += delta / CIG_IDLE_BURN_SEC;
        if (S.burn >= 1) {
            S.burn = 1;
            cigEnd('たばこが燃え尽きました', null);
        }
    }
    cigShareTick(delta);
    if (S.toast && S.toastT > 0) {
        S.toastT -= delta;
        if (S.toastT <= 0) S.toast.style.opacity = '0';
    }
    if (cigShopOpen) {
        state.moveForward = 0;
        state.moveRight = 0;
        cigHidePrompts();
        return;
    }

    if (S.phase === 'take') {
        S.t += delta;
        if (S.t >= CIG_TAKE_SEC) {
            S.phase = 'light';
            S.t = 0;
            S.flicked = false;
            S.ignited = false;
        }
    } else if (S.phase === 'light') {
        S.t += delta;
        const igAt = S.borrow ? 0.7 : 0.95,
            lightSec = S.borrow ? 1.2 : CIG_LIGHT_SEC;
        if (!S.flicked && S.t >= 0.45) {
            S.flicked = true;
            if (!S.borrow) cigSfx('flick');
        }
        if (!S.ignited && S.t >= igAt) {
            S.ignited = true;
            S.lit = true;
            cigSfx('inhale');
            if (!cigInSmokeRoom()) {
                cigPenaltyStart();
                return;
            }
        }
        if (S.t >= lightSec) {
            S.phase = 'hold';
            S.t = 0;
            S.borrow = false;
            cigToast('たばこのボタンで吸う・離す。長押しで火を消せます');
        }
    } else if (S.phase === 'puff') {
        if (!cigInSmokeRoom()) {
            cigPenaltyStart();
            return;
        }
        S.puffT += delta;
        S.burn += delta / CIG_BURN_SEC;
        S.lung += delta;
        if (S.lung >= CIG_LUNG_MAX) {
            cigCoughStart();
        } else if (S.lung >= CIG_LUNG_WARN && !S.lungWarned) {
            S.lungWarned = true;
            cigToast('息が苦しい…吸いすぎ注意');
        }
        if (S.burn >= 1) {
            S.burn = 1;
            cigEnd('吸い終わりました', null);
        }
    } else if (S.phase === 'cough') {
        S.coughT += delta;
        state.moveForward = 0;
        state.moveRight = 0;
        if (S.coughT >= CIG_COUGH_SEC) {
            S.phase = 'hold';
            S.t = 0;
            S.coughT = 0;
            S.lung = CIG_LUNG_MAX * 0.45;
            S.lungWarned = false;
        }
    }
    if (S.phase !== 'puff' && S.lung > 0) {
        S.lung = Math.max(0, S.lung - delta * (S.phase === 'cough' ? 0 : CIG_LUNG_RECOVER));
        if (S.lung < 1.5) S.lungWarned = false;
    }
    const goal = S.phase === 'take' || S.phase === 'light' || S.phase === 'puff' || dnBusy() ? 1 : 0; // 飲み物を開ける間は、くわえておく
    S.mouthK += (goal - S.mouthK) * Math.min(1, delta * 7);
    S.glow += ((S.phase === 'puff' ? 1 : 0.3) - S.glow) * Math.min(1, delta * 6);

    const inSmoke = cigInSmokeRoom();
    let htmlE = '',
        modeE = '',
        htmlH = '',
        modeH = '',
        htmlU = '',
        modeU = '';
    if (!lobbySeat.active && cigInShopZone()) {
        modeE = 'shop';
        htmlE = '<b>E</b> たばこを買う' + (S.phase !== 'none' ? '<small>(吸い終わってから)</small>' : '');
    } else if ((S.phase === 'hold' || S.phase === 'puff') && cigNearAsh()) {
        modeE = 'ash';
        htmlE = '<b>E</b> 灰皿に入れる';
    } else if (S.brand && S.phase === 'none' && !dn.modeE && cigNearBoxBin()) {
        modeE = 'box';
        htmlE = '<b>E</b> たばこを箱ごと捨てる<small>(残り' + S.left + '本)</small>';
    }
    if (S.brand) {
        if (S.phase === 'none') {
            modeH = 'take';
            htmlH = '<b>H</b> たばこを吸う<small>(残り' + S.left + '本' + ')</small>';
        } else if (S.phase === 'hold') {
            modeH = 'puff';
            htmlH =
                '<b>H</b> 吸う<small>(残り' +
                Math.max(0, Math.ceil((1 - S.burn) * CIG_BURN_SEC)) +
                '秒分' +
                ')</small>';
            modeU = 'out';
            htmlU = '<b>U</b> 火を消す';
        } else if (S.phase === 'puff') {
            modeH = 'hold';
            htmlH =
                '<b>H</b> 口から離す<small>(あと' +
                Math.max(0, Math.ceil((1 - S.burn) * CIG_BURN_SEC)) +
                '秒' +
                (S.lung >= CIG_LUNG_WARN ? ' 息が苦しい!' : '') +
                ')</small>';
            modeU = 'out';
            htmlU = '<b>U</b> 火を消す';
        }
    }

    // お裾分け(J)・火を借りる(K)
    let htmlJ = '',
        modeJ = '',
        htmlK = '',
        modeK = '';
    if (S.phase === 'none') {
        const giver = cigPeers(CIG_SHARE_RANGE, (c) => !!((c >> 15) & 1));
        if (S.offer) {
            modeJ = 'offer';
            htmlJ = '<b>J</b> 差し出すのをやめる';
        } else if (giver) {
            modeJ = 'take';
            htmlJ = '<b>J</b> ' + adminEsc(cigPeerName(giver)) + ' からたばこをもらう';
        } else if (S.brand && S.left > 0 && cigPeers(CIG_SHARE_RANGE, null)) {
            modeJ = 'give';
            htmlJ = '<b>J</b> たばこをお裾分け<small>(近くの人に差し出す)</small>';
        }
        if (S.brand && S.left > 0 && cigPeers(CIG_FIRE_RANGE, (c) => (c & 7) >= 3)) {
            modeK = 'fire';
            htmlK = '<b>K</b> 火をもらう<small>(近くの人のたばこから)</small>';
        }
    }
    cigSetPrompt('E', modeE, htmlE);
    cigSetPrompt('H', modeH, htmlH);
    cigSetPrompt('U', modeU, htmlU);
    cigSetPrompt('J', modeJ, htmlJ);
    cigSetPrompt('K', modeK, htmlK);
}
