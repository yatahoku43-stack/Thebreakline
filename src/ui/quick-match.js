// ===== クイックマッチ(ロビー下のプレイボタン → プレイ画面 → モードを押すとマッチング) =====
// 待っているモードは在室情報(presence)の qm / qt に載せる。同じモードで待ってる人が揃ったら
// 待ち始めが早い順に人数分を選び、その中でIDが一番小さい人がホストになって今までの招待(duelInvites)で全員を呼ぶ
const QM_MODES = [
    { id: '1v1', name: '1v1', desc: 'タイマンのデュエル', need: 2, fb: 'classic' },
    { id: '2v2', name: '2v2', desc: '2人チームで対戦', need: 4, fb: 'station' },
    { id: '3v3', name: '3v3', desc: '3人チームで対戦', need: 6, fb: 'dock' },
    { id: '2v2v2', name: '2v2v2', desc: '3チームの乱戦', need: 6, fb: 'construction' },
    { id: 'ffa', name: 'FFA', desc: 'フリーフォーオール・全員が敵', min: 2, max: FFA_MAX_PLAYERS, fb: 'ground' },
    { id: '3v2', name: '3v2', desc: '3人 対 2人(2人側は体力アップ)', need: 5, fb: 'bridge' },
    { id: '2v1', name: '2v1', desc: '2人 対 1人', need: 3, fb: 'forest' },
];
QM_MODES.unshift({
    id: RANK_MODE,
    name: 'ランク 1v1',
    desc: 'ベータ・点数の近い相手と真剣勝負',
    need: 2,
    fb: 'station',
});
QM_MODES.push(
    {
        id: 'ch1v1',
        ev: 1,
        name: 'チートランブル 1v1',
        desc: 'チート武器でタイマン・普通の武器も使える',
        need: 2,
        fb: 'classic',
    },
    {
        id: 'ch2v2',
        ev: 1,
        name: 'チートランブル 2v2',
        desc: 'チート武器で2人チーム・普通の武器も使える',
        need: 4,
        fb: 'station',
    }
); // 管理者が開催している間だけ出る
const QM_OFFLINE = [
    { id: 'range', name: '射撃場', desc: '的当てと武器の試し撃ち', fb: 'bridge' },
    { id: 'bot', name: 'ボット対戦', desc: 'ボットとデュエル', fb: 'forest' },
];
const QM_MODE_BY_ID = {};
for (const m of QM_MODES) QM_MODE_BY_ID[m.id] = m;
const QM_SETTLE_MS = 600; // 顔ぶれがこの時間変わらなかったらホストが呼ぶ(すれ違い防止)
const QM_ICON_HEIGHT = 0.62; // 名前タグよりさらに上
const QM_ICON_SIZE = 0.62;
const QM_ICON_SELF_HEIGHT = 0.5;
const BL_STATIC_MODE_DIR = 'modeimg/';
var qm = {
    mode: null,
    since: 0,
    rosterKey: null,
    rosterAt: 0,
    ffaAt: 0,
    firedKey: null,
    go: false,
    can: false,
    t: 0,
    globeRot: 0,
    cards: {},
    shownTxt: null,
};
var qmLobbyIds = null; // 今いるルームの在室ID(いなくなった人の待ち情報を数えないため)

function qmCountLabel(m) {
    return m.id === 'ffa' ? m.min + '〜' + m.max + '人' : m.need + '人';
}
function qmModeName(id) {
    const m = QM_MODE_BY_ID[id];
    return m ? m.name : id;
}

function qmBuildMenu() {
    const mk = (m, online) => {
        const el = document.createElement('div');
        el.className = 'pm-card';
        const bg = document.createElement('div');
        bg.className = 'pm-bg';
        // 撮り下ろしの絵。読めなかった時はマップの写真が見える
        bg.style.backgroundImage =
            'url("' +
            blStaticUrl(BL_STATIC_MODE_DIR, m.id, 'jpg') +
            '"), url("' +
            blStaticUrl(BL_STATIC_MAP_DIR, m.fb, 'jpg') +
            '")';
        el.appendChild(bg);
        el.insertAdjacentHTML(
            'beforeend',
            (online
                ? '<div class="pm-count">' + qmCountLabel(m) + '</div><div class="pm-state">押すとキャンセル</div>'
                : '') +
                '<div class="pm-name">' +
                m.name +
                '</div><div class="pm-desc">' +
                m.desc +
                '</div>'
        );
        const go = (e) => {
            e.preventDefault();
            e.stopPropagation();
            qmOnCard(m.id);
        };
        el.addEventListener('click', go);
        qm.cards[m.id] = el;
        return el;
    };
    const on = document.getElementById('pm-online'),
        off = document.getElementById('pm-offline');
    if (!on || !off) return;
    const ev = document.getElementById('pm-cheat-cards') || on;
    for (const m of QM_MODES) {
        const c = mk(m, true);
        if (m.ev) c.classList.add('cheat');
        (m.ev ? ev : on).appendChild(c);
    }
    qmCheatRow();
    for (const m of QM_OFFLINE) off.appendChild(mk(m, false));
}

function isPlayMenuOpen() {
    const el = document.getElementById('play-menu');
    return !!(el && el.classList.contains('show'));
}
function openPlayMenu() {
    if (duel.active || gameMode !== 'lobby') return;
    if (typeof hideBotPodPanel === 'function') hideBotPodPanel();
    const el = document.getElementById('play-menu');
    if (!el) return;
    el.classList.add('show');
    document.body.classList.add('play-menu-open');
    blExitLock();
    for (const k in keys) keys[k] = false;
    qmRefreshUi(true);
}
function closePlayMenu() {
    const el = document.getElementById('play-menu');
    if (el) el.classList.remove('show');
    document.body.classList.remove('play-menu-open');
    qmRefreshUi(true);
}

function qmOnCard(id) {
    if (id === 'range') {
        qmCancel();
        closePlayMenu();
        goToArenaShortcut();
        return;
    }
    if (id === 'bot') {
        qmCancel();
        closePlayMenu();
        showBotPodPanel();
        return;
    }
    if (qm.mode === id) {
        qmCancel();
        return;
    }
    if (id === RANK_MODE) {
        const why = rankWhyNot();
        if (why) {
            lobbyDrinkToast(why);
            if (!acc.aid) {
                closePlayMenu();
                accOpen('login');
            }
            return;
        }
        accFetchRank().then(() => {
            const w = rankWhyNot();
            if (w) lobbyDrinkToast(w);
            else qmStart(id);
        });
        return;
    }
    qmStart(id);
}

function qmStart(id) {
    if (isCheatMode(id) && !chtEv.on) {
        lobbyDrinkToast('チートランブルは、今は開催していません');
        return;
    }
    if (!QM_MODE_BY_ID[id] || duel.active || gameMode !== 'lobby') return;
    if (!onlineEnabled || !myPresenceRef) {
        lobbyDrinkToast('オンラインに接続されていないため、マッチングできません');
        return;
    }
    qm.mode = id;
    qm.since = Date.now();
    qm.rosterKey = null;
    qm.rosterAt = 0;
    qm.ffaAt = 0;
    qm.firedKey = null;
    qm.shownTxt = null;
    qm.go = qm.can = false;
    mmEnter(id, id === RANK_MODE ? rankQueueExtra() : null);
    playSfx('queue_attempt');
    publishPresenceMeta();
    qmRefreshUi(true);
}
function qmCancel() {
    mmLeave();
    if (!qm.mode) return;
    qm.mode = null;
    qm.since = 0;
    qm.rosterKey = null;
    qm.ffaAt = 0;
    qm.firedKey = null;
    qm.shownTxt = null;
    qm.go = qm.can = false;
    publishPresenceMeta();
    qmRefreshUi(true);
}

function qmGo() {
    // FFA の「試合を始める」
    if (qm.mode !== 'ffa' || !qm.can) return false;
    qm.go = true;
    qm.can = false;
    qm.shownTxt = null;
    return true;
}
function qmQueuedList() {
    qm.legacy = false;
    if (mm.on && mm.mode === qm.mode) {
        const l0 = mm.list,
            l = l0.some((e) => e.id === localPlayerId) ? l0 : l0.concat([{ id: localPlayerId, t: Infinity }]),
            def = QM_MODE_BY_ID[qm.mode];
        if (qm.mode === RANK_MODE || l.length >= (def.min || def.need)) return l;
        // 前の版の人は mm に札を置かず、在室情報だけで待っている。同じロビーに3秒以上そういう人がいたら、前と同じやり方で組む
        const seen = qm.oldSeen || (qm.oldSeen = {}),
            t = performance.now();
        let old = 0;
        for (const id in remoteMeta) {
            const m = remoteMeta[id];
            if (
                !(m && m.qm === qm.mode && m.gameMode === 'lobby') ||
                !remotePlayers[id] ||
                l.some((e) => e.id === id)
            ) {
                delete seen[id];
                continue;
            }
            if (!seen[id]) seen[id] = t;
            else if (t - seen[id] > 3000) old++;
        }
        if (!old) return l;
        qm.legacy = true;
    }
    const list = [{ id: localPlayerId, t: qm.since }];
    for (const id in remoteMeta) {
        if (id === localPlayerId) continue;
        if (qmLobbyIds && !qmLobbyIds.has(id)) continue;
        if (!remotePlayers[id]) continue; // 位置が届いていない人は、もういない(在室情報だけ消え残っている)ので、待っている人に数えない
        const m = remoteMeta[id];
        if (m && m.qm === qm.mode && m.gameMode === 'lobby') list.push({ id, t: +m.qt || 0 });
    }
    list.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    return list;
}
// 自分が入る組(待ち順に人数ずつ区切った組)に今何人いるか
function qmGroupCount(list, need) {
    const idx = Math.max(
        0,
        list.findIndex((e) => e.id === localPlayerId)
    );
    const start = Math.floor(idx / need) * need;
    return Math.min(need, list.length - start);
}
function qmComputeRoster(list) {
    const def = QM_MODE_BY_ID[qm.mode];
    if (!def) return null;
    if (def.id === RANK_MODE) return rankRoster(list);
    const isFfa = def.id === 'ffa';
    if (list.length < (isFfa ? def.min : def.need)) return null;
    const take = list.slice(0, isFfa ? def.max : def.need);
    if (!take.some((e) => e.id === localPlayerId)) return null;
    const teams = {};
    take.forEach((e, i) => {
        teams[e.id] = isFfa
            ? e.id
            : def.id === '2v2v2'
              ? 'ABC'[i % 3]
              : def.id === '3v2'
                ? i % 2
                    ? 'B'
                    : 'A'
                : def.id === '2v1'
                  ? i < 2
                      ? 'A'
                      : 'B'
                  : i % 2
                    ? 'B'
                    : 'A';
    });
    const participants = take.map((e) => e.id).sort();
    return { teams, participants, key: participants.join('|'), full: !isFfa || take.length >= def.max, order: take };
}
function qmLaunch(roster) {
    if (mm.on && !qm.legacy) {
        mmLaunch(roster);
        return;
    }
    if (qm.mode === RANK_MODE) return;
    if (qm.mode === '1v1') {
        const opp = roster.participants.find((id) => id !== localPlayerId);
        if (opp) startDuelMatchAsHost(opp);
        return;
    }
    startDuelMatchAsHost2v2(roster, qm.mode);
}

function updateQuickMatch(delta) {
    qm.t += delta;
    {
        const el = document.getElementById('lobby-bar');
        const want = gameMode === 'lobby' && !duel.active ? 'flex' : 'none';
        if (el && el.style.display !== want) qmSetLobbyBarVisible(want === 'flex');
    }
    if (qm.mode && (duel.active || gameMode !== 'lobby' || !onlineEnabled)) qmCancel();
    let status = null,
        count = 0,
        need = 0;
    if (qm.mode) {
        const def = QM_MODE_BY_ID[qm.mode];
        const list = qmQueuedList();
        const roster = qmComputeRoster(list);
        const now = Date.now();
        need = def.id === 'ffa' ? def.max : def.need;
        count = qmGroupCount(list, need);
        if (roster) {
            if (roster.key !== qm.rosterKey) {
                qm.rosterKey = roster.key;
                qm.rosterAt = now;
            }
            if (!qm.ffaAt) qm.ffaAt = now;
            let ready;
            const settled = now - qm.rosterAt >= QM_SETTLE_MS;
            let mine = roster.participants[0] === localPlayerId; // 呼ぶ人
            if (def.id === 'ffa') {
                // 先頭(最初に待ち始めた人)が押したら始まる。30秒ごとに、次の順番の人も押せるようになる
                const idx = roster.order.findIndex((e) => e.id === localPlayerId),
                    first = roster.order[0];
                qm.can =
                    !qm.go && now - qm.ffaAt >= idx * FFA_PASS_MS && !(roster.full && now - qm.rosterAt < FFA_FULL_MS);
                ready = settled && (roster.full || qm.go);
                mine = qm.go || (roster.full && mine);
                status =
                    roster.full || qm.go
                        ? 'マッチ成立!'
                        : qm.can
                          ? '開始できます'
                          : (ngMask(first.n || '') || (remoteMeta[first.id] || {}).name || '最初の人') +
                            ' さんの開始待ち';
            } else {
                ready = settled;
                status = 'マッチ成立!';
            }
            if (ready && mine && qm.firedKey !== roster.key) {
                qm.firedKey = roster.key;
                qmLaunch(roster);
            }
        } else {
            qm.rosterKey = null;
            qm.ffaAt = 0;
            qm.go = qm.can = false;
        }
    }
    qmUpdateIcons(delta);
    if (qm.mode) {
        const sec = Math.floor((Date.now() - qm.since) / 1000);
        const txt = qm.mode + '|' + sec + '|' + count + '|' + (status || '') + (qm.can ? '+' : '');
        if (txt !== qm.shownTxt) {
            qm.shownTxt = txt;
            qmRefreshUi(false, sec, count, need, status);
        }
    }
}

function qmRefreshUi(force, sec, count, need, status) {
    if (!qm) return;
    const def = qm.mode ? QM_MODE_BY_ID[qm.mode] : null;
    if (sec === undefined) {
        sec = qm.mode ? Math.floor((Date.now() - qm.since) / 1000) : 0;
        need = def ? (def.id === 'ffa' ? def.max : def.need) : 0;
        count = qm.mode ? qmGroupCount(qmQueuedList(), need) : 0;
        status = null;
    }
    const tm = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    const ppl = count + ' / ' + need + '人';
    for (const id in qm.cards) {
        const el = qm.cards[id];
        const on = qm.mode === id;
        el.classList.toggle('matching', on);
        const d = el.querySelector('.pm-desc');
        const m = QM_MODE_BY_ID[id] || QM_OFFLINE.find((x) => x.id === id);
        if (d && m) d.textContent = on ? (status || 'マッチング中') + ' ' + tm + ' ・ ' + ppl : m.desc;
    }
    for (const b of qm.goBtns || []) {
        b.style.display = qm.mode === 'ffa' && qm.can ? '' : 'none';
        b.textContent = b.parentElement.id === 'qm-bar' ? ffaGoText() : '始める';
    }
    const bar = document.getElementById('qm-bar');
    if (bar) {
        bar.classList.toggle('show', !!qm.mode && !isPlayMenuOpen() && gameMode === 'lobby' && !duel.active);
        if (qm.mode) {
            document.getElementById('qm-bar-mode').textContent = qmModeName(qm.mode) + ' ' + (status || 'マッチング中');
            document.getElementById('qm-bar-time').textContent = tm;
            document.getElementById('qm-bar-ppl').textContent = ppl;
        }
    }
}

// ----- 虫眼鏡の絵(白い虫眼鏡のレンズの中で地球が回る)。全員で1枚の絵を使い回す -----
const QM_LANDS = [
    [
        [-160, 65],
        [-140, 70],
        [-100, 72],
        [-80, 66],
        [-60, 55],
        [-75, 40],
        [-80, 28],
        [-97, 20],
        [-88, 14],
        [-105, 20],
        [-117, 32],
        [-125, 45],
        [-140, 58],
    ],
    [
        [-80, 10],
        [-60, 8],
        [-35, -6],
        [-40, -22],
        [-55, -35],
        [-68, -55],
        [-75, -45],
        [-72, -20],
        [-81, -5],
    ],
    [
        [-10, 36],
        [-9, 44],
        [0, 50],
        [10, 58],
        [25, 70],
        [60, 72],
        [100, 77],
        [140, 72],
        [170, 66],
        [160, 58],
        [140, 45],
        [122, 30],
        [110, 20],
        [100, 8],
        [90, 22],
        [78, 8],
        [70, 20],
        [57, 25],
        [50, 30],
        [35, 36],
        [28, 41],
        [15, 38],
        [5, 43],
    ],
    [
        [-17, 15],
        [-10, 30],
        [10, 37],
        [32, 31],
        [43, 12],
        [51, 11],
        [40, -15],
        [33, -27],
        [20, -35],
        [12, -18],
        [9, 4],
        [-8, 5],
    ],
    [
        [114, -22],
        [130, -12],
        [143, -11],
        [153, -27],
        [146, -39],
        [135, -35],
        [116, -35],
    ],
    [
        [-50, 60],
        [-20, 70],
        [-25, 82],
        [-60, 80],
        [-70, 76],
    ],
];
let qmIconCanvas = null,
    qmIconCtx = null,
    qmIconTexture = null;
function qmEnsureIcon() {
    if (qmIconCanvas) return;
    qmIconCanvas = document.createElement('canvas');
    qmIconCanvas.width = qmIconCanvas.height = 128;
    qmIconCtx = qmIconCanvas.getContext('2d');
    qmIconTexture = new THREE.CanvasTexture(qmIconCanvas);
    qmIconTexture.minFilter = THREE.LinearFilter;
    qmIconTexture.generateMipmaps = false;
}
function qmDrawIcon(rot) {
    qmEnsureIcon();
    const c = qmIconCtx,
        cx = 52,
        cy = 52,
        R = 37,
        G = 28;
    c.clearRect(0, 0, 128, 128);
    c.lineCap = 'round';
    // 持ち手(右下)。白い床でも見えるように薄い影の縁取り
    const hx0 = cx + Math.cos(Math.PI / 4) * (R + 4),
        hy0 = cy + Math.sin(Math.PI / 4) * (R + 4);
    c.strokeStyle = 'rgba(0,0,0,0.45)';
    c.lineWidth = 19;
    c.beginPath();
    c.moveTo(hx0, hy0);
    c.lineTo(114, 114);
    c.stroke();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 14;
    c.beginPath();
    c.moveTo(hx0, hy0);
    c.lineTo(114, 114);
    c.stroke();
    // レンズの枠
    c.strokeStyle = 'rgba(0,0,0,0.45)';
    c.lineWidth = 15;
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = 'rgba(20,24,30,0.55)';
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 10;
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.stroke();
    // 地球
    c.save();
    c.beginPath();
    c.arc(cx, cy, G, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = '#16191e';
    c.fillRect(cx - G, cy - G, G * 2, G * 2);
    const tilt = 0.38,
        ct = Math.cos(tilt),
        st = Math.sin(tilt),
        D = Math.PI / 180;
    c.fillStyle = '#ffffff';
    for (const poly of QM_LANDS) {
        let front = 0;
        const pts = poly.map(([lo, la]) => {
            const l = lo * D + rot,
                p = la * D;
            const x = Math.cos(p) * Math.sin(l),
                y = Math.sin(p),
                z = Math.cos(p) * Math.cos(l);
            const y2 = y * ct - z * st,
                z2 = y * st + z * ct;
            if (z2 > 0) front++;
            let px = x,
                py = y2;
            if (z2 <= 0) {
                const n = Math.hypot(px, py) || 1;
                px /= n;
                py /= n;
            }
            return [cx + px * G, cy - py * G];
        });
        if (!front) continue;
        c.beginPath();
        pts.forEach(([x, y], i) => {
            if (i) c.lineTo(x, y);
            else c.moveTo(x, y);
        });
        c.closePath();
        c.fill();
    }
    // 丸く見せる陰
    const g = c.createRadialGradient(cx - G * 0.35, cy - G * 0.35, G * 0.2, cx, cy, G);
    g.addColorStop(0, 'rgba(255,255,255,0.10)');
    g.addColorStop(0.7, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.fillStyle = g;
    c.fillRect(cx - G, cy - G, G * 2, G * 2);
    c.restore();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(cx, cy, G, 0, Math.PI * 2);
    c.stroke();
    qmIconTexture.needsUpdate = true;
}
function qmMakeIconSprite() {
    qmEnsureIcon();
    const mat = new THREE.SpriteMaterial({ map: qmIconTexture, transparent: true, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(QM_ICON_SIZE, QM_ICON_SIZE, 1);
    sp.renderOrder = 999;
    sp.userData.qmPhase = Math.random() * Math.PI * 2;
    sp.visible = false;
    return sp;
}
function qmPlaceIcon(sp, noTag) {
    const ph = sp.userData.qmPhase;
    // 他の人は名前タグの上、自分(名前タグが出ない)は頭のすぐ上
    const base =
        DEFAULT_PLAYER_MODEL_CONFIG.bodyHeight + (noTag ? QM_ICON_SELF_HEIGHT : NAMETAG_HEIGHT_OFFSET + QM_ICON_HEIGHT);
    sp.position.set(0, base + Math.sin(qm.t * 3.2 + ph) * 0.05, 0);
    sp.material.rotation = Math.sin(qm.t * 2.4 + ph) * 0.09;
}
let qmLocalIcon = null;
function qmUpdateIcons(delta) {
    let any = false;
    const inLobby = gameMode === 'lobby' && !duel.active;
    // 自分(三人称の時だけ見える)
    if (!qmLocalIcon) {
        qmLocalIcon = qmMakeIconSprite();
        player.add(qmLocalIcon);
    }
    qmLocalIcon.visible = inLobby && !!qm.mode && !!state.thirdPerson && player.visible;
    if (qmLocalIcon.visible) {
        qmPlaceIcon(qmLocalIcon, true);
        any = true;
    }
    // 他の人
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        const meta = remoteMeta[id];
        const on = inLobby && !!(meta && meta.qm && meta.gameMode === 'lobby') && entry.mesh.visible;
        if (!on && !entry.qmIcon) continue;
        if (!entry.qmIcon) {
            entry.qmIcon = qmMakeIconSprite();
            entry.mesh.add(entry.qmIcon);
        }
        entry.qmIcon.visible = on;
        if (on) {
            qmPlaceIcon(entry.qmIcon);
            any = true;
        }
    }
    const bar = document.getElementById('qm-bar');
    const barOn = !!(bar && bar.classList.contains('show'));
    if (!any && !barOn) return;
    qm.globeRot += delta * 1.5;
    qmDrawIcon(qm.globeRot);
    if (barOn) {
        const bc = document.getElementById('qm-bar-icon');
        const bctx = bc && bc.getContext('2d');
        if (bctx) {
            bctx.clearRect(0, 0, bc.width, bc.height);
            bctx.drawImage(qmIconCanvas, 0, 0, bc.width, bc.height);
        }
    }
}

function qmSetLobbyBarVisible(show) {
    const el = document.getElementById('lobby-bar');
    const want = show ? 'flex' : 'none';
    if (el && el.style.display !== want) el.style.display = want;
    if (!show && isPlayMenuOpen()) closePlayMenu();
    if (qm) qmRefreshUi(true);
}

(function qmInit() {
    qmBuildMenu();
    const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener(
            'touchstart',
            (e) => {
                e.preventDefault();
                e.stopPropagation();
                fn();
            },
            { passive: false }
        );
        el.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            fn();
        });
    };
    bind('play-btn', openPlayMenu);
    bind('play-menu-close', closePlayMenu);
    bind('lobby-loadout-btn', () => {
        closePlayMenu();
        openLoadoutScreen();
    });
    bind('qm-bar-cancel', qmCancel);
    qm.goBtns = [document.getElementById('qm-bar'), qm.cards.ffa].filter(Boolean).map((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ffa-go';
        b.style.display = 'none';
        ffaGoBind(b, qmGo);
        p.insertBefore(b, p.id === 'qm-bar' ? document.getElementById('qm-bar-cancel') : null);
        return b;
    });
    // スマホはタッチでカードを押す(clickだけだと遅れる時がある)
    for (const id in qm.cards) {
        qm.cards[id].addEventListener(
            'touchend',
            (e) => {
                e.preventDefault();
                e.stopPropagation();
                qmOnCard(id);
            },
            { passive: false }
        );
    }
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isPlayMenuOpen()) {
            closePlayMenu();
            e.stopPropagation();
        }
    });
})();
