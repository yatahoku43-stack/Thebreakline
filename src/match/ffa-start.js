// ===== FFA の始め方 =====
// 人数が2〜6人なので、先頭の人(ポッドは最初に乗った人、マッチングは最初に待ち始めた人)が押した時に始める。
// 先頭の人が離席していても止まらないように、2人そろってから FFA_PASS_MS ごとに、次の順番の人も押せるようになる。満員なら自動で始まる
const FFA_COUNT_MS = 3000,
    FFA_FULL_MS = 5000,
    FFA_PASS_MS = 30000;
// at = 乗った時刻、go = 押した時刻(どちらもサーバーの時刻で、在室情報の pt / pg に載せる)、since = 2人そろった時刻、bad = 始まらなかった合図
var ffaPod = { at: 0, go: 0, since: 0, bad: {}, can: false, ui: null, sig: '' };
function ffaSeat(id) {
    if (id === localPlayerId) return { t: ffaPod.at || Infinity, go: ffaPod.go };
    const m = remoteMeta[id];
    return { t: (m && m.pt) || Infinity, go: (m && m.pg) || 0 };
}
function ffaOrder(ids) {
    // 乗った順。時刻がまだ届いていない人は最後
    const at = {};
    for (const id of ids) at[id] = ffaSeat(id).t;
    return ids.slice().sort((a, b) => (at[a] === at[b] ? (a < b ? -1 : 1) : at[a] - at[b]));
}
function computeFfaRoster(myPod) {
    const order = ffaOrder((myPod.remoteOccupantIds || []).concat(localPlayerId)).slice(0, FFA_MAX_PLAYERS);
    const teams = {};
    order.forEach((id) => {
        teams[id] = id;
    });
    const participants = order.slice().sort();
    return {
        order,
        teams,
        participants,
        key: participants.join('|'),
        full: order.length >= FFA_MAX_PLAYERS,
        partner: null,
        partners: null,
    };
}
function ffaPodSeat() {
    // 乗った・降りたを在室情報に載せる
    const on = !duel.active && gameMode === 'lobby' && !!(currentLobbyPod && currentLobbyPod.isFfa);
    if (on === !!ffaPod.at) return;
    ffaPod.at = on ? Date.now() + nameServerOffset : 0;
    ffaPod.go = 0;
    ffaPod.since = 0;
    ffaPod.bad = {};
    ffaPod.can = false;
    publishPresenceMeta();
    if (!on) ffaPodUi(null);
}
function ffaPodGo() {
    if (!ffaPod.can || !ffaPod.at) return false;
    ffaPod.go = Date.now() + nameServerOffset;
    ffaPod.can = false;
    publishPresenceMeta();
    return true;
}
function updateFfaMatchCountdown() {
    const pod = currentLobbyPod,
        r = computeFfaRoster(pod),
        now = Date.now(),
        idx = r.order.indexOf(localPlayerId);
    if (r.order.length < 2 || idx < 0) {
        if (duelMatchState) cancelDuelMatchCountdown();
        ffaPod.since = 0;
        ffaPod.can = false;
        if (ffaPod.go) {
            ffaPod.go = 0;
            publishPresenceMeta();
        }
        ffaPodUi(idx < 0 ? '満員です。次の試合をお待ちください' : 'あと1人で始められます');
        return;
    }
    if (!ffaPod.since) ffaPod.since = now;
    // 始める人: 押した人のうち、いちばん先に乗った人。だれも押していなくて満員なら、先頭の人
    let who = null,
        key = '',
        wait = FFA_COUNT_MS;
    for (const id of r.order) {
        const g = ffaSeat(id).go,
            k = id + '|' + g;
        if (g && !ffaPod.bad[k]) {
            who = id;
            key = k;
            break;
        }
    }
    if (!who && r.full && !ffaPod.bad['full|' + r.key]) {
        who = r.order[0];
        key = 'full|' + r.key;
        wait = FFA_FULL_MS;
    }
    ffaPod.can = (!who || key.startsWith('full|')) && now - ffaPod.since >= idx * FFA_PASS_MS;
    if (!who) {
        if (duelMatchState) cancelDuelMatchCountdown();
        const n = podVsEntry(r.order[0]).name;
        ffaPodUi(ffaPod.can ? r.order.length + ' / ' + FFA_MAX_PLAYERS + '人' : n + ' さんが始めるのを待っています');
        return;
    }
    if (!duelMatchState || duelMatchState.pod !== pod || duelMatchState.participantKey !== key) {
        cancelDuelMatchCountdown();
        duelMatchState = {
            pod,
            partnerPod: null,
            partnerPods: null,
            mode: 'ffa',
            participantKey: key,
            roster: r,
            countdownStartAt: now,
        };
    }
    duelMatchState.roster = r;
    const elapsed = now - duelMatchState.countdownStartAt,
        txt = String(Math.max(0, Math.ceil((wait - elapsed) / 1000)));
    if (duelMatchState.shownTxt !== txt) {
        duelMatchState.shownTxt = txt;
        updatePodScreen(pod, txt);
        sfxNumber(txt);
    }
    ffaPodUi('開始まで ' + txt);
    if (elapsed < wait) return;
    if (who === localPlayerId) {
        ffaPod.at = ffaPod.go = 0;
        ffaPodUi(null);
        cancelDuelMatchCountdown();
        startDuelMatchAsHost2v2(r, 'ffa');
    } else if (elapsed > wait + 5000) ffaPod.bad[key] = 1; // 押した人の画面が止まっているなど。待つのをやめて、また押せるようにする
}
function ffaPodUi(txt) {
    // 画面の下の案内と開始ボタン。txt が null なら消す
    const sig = txt === null ? '' : txt + (ffaPod.can ? '+' : '') + (isMobileDevice() ? 'm' : '');
    if (sig === ffaPod.sig) return;
    ffaPod.sig = sig;
    if (!ffaPod.ui) {
        if (!sig) return;
        const el = (ffaPod.ui = document.createElement('div'));
        el.id = 'ffa-bar';
        el.innerHTML = '<b>FFA</b><span></span><button type="button" class="ffa-go"></button>';
        document.body.appendChild(el);
        ffaGoBind(el.querySelector('button'), ffaPodGo);
    }
    ffaPod.ui.classList.toggle('show', !!sig);
    if (sig) {
        ffaPod.ui.children[1].textContent = txt;
        const b = ffaPod.ui.children[2];
        b.style.display = ffaPod.can ? '' : 'none';
        b.textContent = ffaGoText();
    }
}
function ffaGoText() {
    return '試合を始める' + (isMobileDevice() ? '' : ' [F]');
}
function ffaGoBind(b, fn) {
    b.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            e.stopPropagation();
            fn();
        },
        { passive: false }
    );
    b.addEventListener(
        'touchend',
        (e) => {
            e.preventDefault();
            e.stopPropagation();
        },
        { passive: false }
    ); // 下のカードの「押すとキャンセル」に渡さない
    b.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fn();
    });
}
window.addEventListener('keydown', (e) => {
    // マウスを固定している間はボタンを押せないので、キーでも始められる
    if (
        e.code !== 'KeyF' ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        gameMode !== 'lobby' ||
        duel.active ||
        isChatTyping()
    )
        return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (ffaPodGo() || qmGo() || pdiGo()) e.preventDefault();
});

function updateDuelMatchCountdown() {
    ffaPodSeat();
    if (duel.active || !currentLobbyPod) {
        cancelDuelMatchCountdown();
        return;
    }
    if (currentLobbyPod.isFfa) {
        updateFfaMatchCountdown();
        return;
    }

    if (isTeamPod(currentLobbyPod)) {
        const teamMode = currentLobbyPod.is3v2
            ? '3v2'
            : currentLobbyPod.is2v1
              ? '2v1'
              : currentLobbyPod.is2v2v2
                ? '2v2v2'
                : currentLobbyPod.is3v3
                  ? '3v3'
                  : '2v2';
        const roster = currentLobbyPod.is3v2
            ? compute3v2Roster(currentLobbyPod)
            : currentLobbyPod.is2v1
              ? compute2v1Roster(currentLobbyPod)
              : currentLobbyPod.is2v2v2
                ? compute2v2v2Roster(currentLobbyPod)
                : currentLobbyPod.is3v3
                  ? compute3v3Roster(currentLobbyPod)
                  : compute2v2Roster(currentLobbyPod);
        if (!roster) {
            cancelDuelMatchCountdown();
            return;
        }

        if (!duelMatchState || duelMatchState.pod !== currentLobbyPod || duelMatchState.participantKey !== roster.key) {
            cancelDuelMatchCountdown();
            duelMatchState = {
                pod: currentLobbyPod,
                partnerPod: roster.partner,
                partnerPods: roster.partners || null,
                mode: teamMode,
                participantKey: roster.key,
                roster,
                countdownStartAt: Date.now(),
            };
        }
        const elapsedMs2 = Date.now() - duelMatchState.countdownStartAt;
        const remain2 = Math.max(0, Math.ceil((3000 - elapsedMs2) / 1000));
        const txt2 = remain2 > 0 ? String(remain2) : '0';
        updatePodScreen(currentLobbyPod, txt2);
        sfxNumber(txt2);
        for (const pp of roster.partners || [roster.partner]) updatePodScreen(pp, txt2);
        if (elapsedMs2 >= 3000) {
            const hostId2 = roster.participants[0];
            if (localPlayerId === hostId2) startDuelMatchAsHost2v2(roster, teamMode);

            cancelDuelMatchCountdown();
        }
        return;
    }

    const opponent = computeCasualOpponent();
    if (!opponent) {
        cancelDuelMatchCountdown();
        return;
    }
    const opponentId = opponent.id;

    if (!duelMatchState || duelMatchState.pod !== currentLobbyPod || duelMatchState.opponentId !== opponentId) {
        cancelDuelMatchCountdown();
        duelMatchState = {
            pod: currentLobbyPod,
            opponentPod: opponent.pod,
            opponentId,
            mode: '1v1',
            countdownStartAt: Date.now(),
        };
    }

    const elapsedMs = Date.now() - duelMatchState.countdownStartAt;
    const remainSec = Math.max(0, Math.ceil((3000 - elapsedMs) / 1000));
    const txt = remainSec > 0 ? String(remainSec) : '0';
    updatePodScreen(currentLobbyPod, txt);
    sfxNumber(txt);
    if (duelMatchState.opponentPod) updatePodScreen(duelMatchState.opponentPod, txt);

    if (elapsedMs >= 3000) {
        const myId = localPlayerId;
        const oppId = duelMatchState.opponentId;

        if (myId < oppId) {
            startDuelMatchAsHost(oppId);
        }

        cancelDuelMatchCountdown();
    }
}

function cancelDuelMatchCountdown() {
    if (duelMatchState && duelMatchState.pod) {
        updatePodScreen(duelMatchState.pod, null);
        if (duelMatchState.partnerPod) updatePodScreen(duelMatchState.partnerPod, null);
        for (const pp of duelMatchState.partnerPods || []) updatePodScreen(pp, null);
        if (duelMatchState.opponentPod) updatePodScreen(duelMatchState.opponentPod, null);
    }
    duelMatchState = null;
    sfxNumLast = '';
}

function checkPortalCollisions() {
    if (duel.active) return;
    if (gameMode === 'arena') {
        const portal = activeArenaReturnPortal();
        if (!portal) return;
        const dx = player.position.x - portal.x;
        const dz = player.position.z - portal.z;
        if (Math.hypot(dx, dz) < portal.radius) {
            returnFromArenaToLobby();
        }
    }
}
