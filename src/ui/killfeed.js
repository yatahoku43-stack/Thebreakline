function showKillfeedEntry(victimName) {
    const feed = document.getElementById('duel-killfeed');
    if (!feed) return;
    const entry = document.createElement('div');
    entry.className = 'duel-killfeed-entry';
    entry.textContent = `エリミネート: ${victimName}`;
    feed.appendChild(entry);
    setTimeout(() => {
        if (entry.parentNode) entry.parentNode.removeChild(entry);
    }, 3100);
}

function scoreboardSelfName() {
    return duel.spectator && botMatch.bots[0] ? botMatch.bots[0].name : localPlayerName;
}
// 倒した数で競うモードはラウンドが無いので、点が入ってマッチポイントになった時に鳴らす
let duelPointWas = 0;
function duelPointSfx() {
    const n = duel.active && isDuelRespawnMode() ? duelMatchPointTeamCount() : 0;
    if (n > duelPointWas) playSfx(n >= 2 ? 'sudden_death' : 'match_point');
    duelPointWas = n;
}
function updateDuelScoreboard() {
    duelPointSfx();
    const board = document.getElementById('duel-scoreboard');
    if (board) {
        board.style.display = duel.active ? 'flex' : 'none';
        board.classList.toggle('mode-2v2', isDuelTeamMode(duel.mode));
        board.classList.toggle('mode-2v2v2', duel.mode === '2v2v2' || duel.mode === 'ffa');
    }

    const viewToggleBtn = document.getElementById('view-toggle-btn');
    if (viewToggleBtn) viewToggleBtn.style.display = duel.active ? 'none' : 'flex';

    const meSideEl = board && board.querySelector('.duel-side-me');
    const oppSideEl = board && board.querySelector('.duel-side-opp');
    const opp2SideEl = board && board.querySelector('.duel-side-opp2');
    let enemyTeams = duelEnemyTeamIds();

    if (isDuelFfa())
        enemyTeams = enemyTeams
            .slice()
            .sort(
                (a, b) =>
                    ((duel.scores && duel.scores[b]) || 0) - ((duel.scores && duel.scores[a]) || 0) || (a < b ? -1 : 1)
            );
    const setSide = (el, side) => {
        if (!el) return;
        for (const c of ['cyan', 'orange', 'gray']) el.classList.toggle('side-' + c, side === c);
    };
    setSide(meSideEl, duelSideOfTeam(duel.myTeam));
    setSide(oppSideEl, duelSideOfTeam(enemyTeams[0] || duelEnemyTeamId()));
    setSide(opp2SideEl, enemyTeams[1] ? duelSideOfTeam(enemyTeams[1]) : null);
    const myScoreEl = document.getElementById('duel-my-score');
    const oppScoreEl = document.getElementById('duel-opp-score');
    const myNameEl = document.getElementById('duel-my-name');
    const oppNameEl = document.getElementById('duel-opp-name');
    if (myScoreEl) myScoreEl.textContent = String(duel.myScore);
    if (oppScoreEl)
        oppScoreEl.textContent = String(
            isDuelFfa() ? (duel.scores && duel.scores[enemyTeams[0]]) || 0 : duel.opponentScore
        );

    const nameOf = (id) => {
        if (id === localPlayerId) return scoreboardSelfName();
        const e = remotePlayers[id];
        return (e && e.name) || '';
    };
    if (isDuelFfa()) {
        if (myNameEl) myNameEl.textContent = scoreboardSelfName();
        if (oppNameEl) oppNameEl.textContent = nameOf(enemyTeams[0]) || '相手';
        const n2 = document.getElementById('duel-opp2-name');
        const s2 = document.getElementById('duel-opp2-score');
        if (n2) n2.textContent = enemyTeams[1] ? nameOf(enemyTeams[1]) || '相手' : '—';
        if (s2) s2.textContent = enemyTeams[1] ? String((duel.scores && duel.scores[enemyTeams[1]]) || 0) : '0';
    } else if (isDuelTeamMode(duel.mode)) {
        const mates = duelTeamMembers(duel.myTeam).map(nameOf).filter(Boolean);
        const foes = duelTeamMembers(enemyTeams[0] || duelEnemyTeamId())
            .map(nameOf)
            .filter(Boolean);
        if (myNameEl) myNameEl.textContent = mates.join(' / ') || scoreboardSelfName();
        if (oppNameEl) oppNameEl.textContent = foes.join(' / ') || '敵チーム';

        if (enemyTeams[1]) {
            const foes2 = duelTeamMembers(enemyTeams[1]).map(nameOf).filter(Boolean);
            const n2 = document.getElementById('duel-opp2-name');
            const s2 = document.getElementById('duel-opp2-score');
            if (n2) n2.textContent = foes2.join(' / ') || '敵チーム';
            if (s2) s2.textContent = String((duel.scores && duel.scores[enemyTeams[1]]) || 0);
        }
    } else {
        if (myNameEl) myNameEl.textContent = scoreboardSelfName();
        if (oppNameEl) {
            const oppEntry = remotePlayers[duel.opponentId];
            oppNameEl.textContent = (oppEntry && oppEntry.name) || duel.opponentName || '対戦相手';
        }
    }
    const banner = document.getElementById('duel-match-banner');
    if (banner) {
        const mpCount = duelMatchPointTeamCount();
        if (mpCount >= 2) {
            banner.textContent = 'サドンデス！';
        } else if (mpCount >= 1) {
            banner.textContent = 'マッチポイント！';
        } else {
            banner.textContent = '';
        }
    }
}
