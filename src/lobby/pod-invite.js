// ===== 対戦相手の募集のトースト(接頭辞 pdi*) =====
//   だれかが 1v1・2v1・2v2 のポッドで待っていると、右上からカードが滑り込む。「バトル」(PCは F)で空いているポッドへ移る
//   在室の情報は増やさず、もうある「だれがどのポッドに乗っているか」(remoteOccupantIds)だけで決める
const PDI = { dwell: 900, again: 4500, max: 2 };
const pdi = { box: null, cards: {}, seen: {}, hide: {}, at: 0 };
function pdiGroups() {
    // 空きがあって、だれかが待っている組
    const G = {},
        out = [];
    for (const p of lobbyPods) {
        if (p.isBot || p.isFfa) continue;
        const k = p.is2v2
            ? 't' + p.groupId
            : p.is2v1
              ? '2v1'
              : !isTeamPod(p) && p.duelGroup !== null
                ? 's' + p.duelGroup
                : '';
        if (k) (G[k] || (G[k] = [])).push(p);
    }
    for (const k in G) {
        const P = G[k].sort((a, b) =>
            (a.teamSlot || '') < (b.teamSlot || '') ? -1 : a.teamSlot === b.teamSlot ? a.podId - b.podId : 1
        );
        if (P.length < 2 || P.some((p) => p.occupied)) continue;
        const side = P.map((p) =>
                (p.remoteOccupantIds || [])
                    .filter((id) => {
                        const e = remotePlayers[id];
                        return e && !e.adminInvis && remoteMeta[id];
                    })
                    .slice(0, p.maxCapacity)
            ),
            n = side[0].length + side[1].length,
            cap = P[0].maxCapacity + P[1].maxCapacity;
        if (!n || n >= cap) continue;
        // 行き先: 埋まり具合の低い方(同じなら後ろの組)。1v1は、必ず空いている方になる
        const r = P.map((p, i) => side[i].length / p.maxCapacity),
            i = r[1] <= r[0] ? 1 : 0;
        out.push({
            k,
            P,
            side,
            ids: side[0].concat(side[1]),
            go: P[i],
            mode: P[0].is2v2 ? '2v2' : P[0].is2v1 ? '2v1' : '1v1',
        });
    }
    return out;
}
function pdiOk() {
    return (
        gameMode === 'lobby' &&
        !duel.active &&
        !botMatch.active &&
        !pvp.isDown &&
        !currentLobbyPod &&
        !gate.on &&
        !(sec.built && facOn('lk'))
    );
}
function pdiGo(k) {
    if (!pdiOk()) return false;
    const g = pdiGroups().find((q) => pdi.cards[q.k] && !pdi.cards[q.k].out && (!k || q.k === k));
    if (!g) return false;
    const p = g.go,
        side = p.x < 0 ? -1 : 1;
    lobbySeatClear();
    const n = (p.remoteOccupantIds || []).length;
    player.position.set(
        p.x,
        (LOBBY_HANGAR ? HGR.podY + 0.1 : lobbyHF.ready ? lobbyHFFloor(p.x, p.z) : 0) + 0.06,
        p.z + (n ? 0.7 : 0)
    );
    state.velocityY = 0;
    state.onGround = true;
    state.yaw = (side * Math.PI) / 2;
    state.pitch = 0;
    try {
        playWarpArriveSound(player.position);
    } catch (e) {}
    pdiDrop(g.k);
    return true;
}
function pdiDrop(k) {
    const c = pdi.cards[k];
    if (!c || c.out) return;
    c.out = true;
    c.el.classList.remove('on');
    setTimeout(() => {
        c.el.remove();
        if (pdi.cards[k] === c) delete pdi.cards[k];
    }, 420);
}
function pdiFill(c, g) {
    // カードの中身。人が増えたら描き直す
    const sig = g.ids.join() + '|' + g.ids.map((id) => remoteMeta[id].sk | 0).join();
    if (c.sig === sig) return;
    c.sig = sig;
    const row = c.el.querySelector('.pdi-vs');
    row.textContent = '';
    c.el.classList.toggle('many', g.mode !== '1v1');
    g.P.forEach((p, i) => {
        if (i) {
            const v = document.createElement('b');
            v.textContent = 'VS';
            row.appendChild(v);
        }
        const t = document.createElement('div');
        t.className = 'pdi-t t' + i;
        row.appendChild(t);
        for (let s = 0; s < p.maxCapacity; s++) {
            const id = g.side[i][s],
                d = document.createElement('div');
            d.className = 'pdi-f' + (id ? '' : ' q');
            t.appendChild(d);
            if (!id) {
                d.textContent = '?';
                continue;
            }
            const cv = document.createElement('canvas');
            cv.width = cv.height = 120;
            const ph = nwsPhoto(nwsFace(id));
            if (ph) cv.getContext('2d').drawImage(ph, 24, 14, 192, 192, 0, 0, 120, 120);
            d.appendChild(cv);
        }
    });
    c.el.querySelector('.pdi-n').textContent =
        g.ids.map((id) => nwsFace(id).name).join('・') + 'さんが対戦相手を募集中';
    c.el.querySelector('.pdi-m').textContent = g.mode;
}
function pdiShow(g) {
    if (!pdi.box) {
        pdi.box = document.createElement('div');
        pdi.box.id = 'pdi';
        document.body.appendChild(pdi.box);
    }
    const el = document.createElement('div');
    el.className = 'pdi-c';
    el.innerHTML =
        '<div class="pdi-h"><i class="pdi-m"></i><span class="pdi-n"></span><button type="button" class="pdi-x" aria-label="閉じる">×</button></div><div class="pdi-vs"></div><button type="button" class="pdi-go"></button>';
    const c = (pdi.cards[g.k] = { el, sig: '', out: false });
    pdiFill(c, g);
    ffaGoBind(el.querySelector('.pdi-go'), () => pdiGo(g.k));
    ffaGoBind(el.querySelector('.pdi-x'), () => {
        pdi.hide[g.k] = g.ids.slice();
        pdiDrop(g.k);
    });
    for (const t of ['mousedown', 'pointerdown']) el.addEventListener(t, (e) => e.stopPropagation());
    pdi.box.appendChild(el);
    void el.offsetWidth;
    el.classList.add('on');
}
function updatePdi() {
    const now = performance.now();
    if (now - pdi.at < 200) return;
    pdi.at = now;
    const L = pdiOk() ? pdiGroups() : [],
        on = {},
        ids = {};
    for (const g of L) for (const id of g.ids) ids[id] = 1;
    for (const id in ids) {
        const s = pdi.seen[id];
        if (!s) pdi.seen[id] = { t: now, need: PDI.dwell, off: 0 };
        else if (s.off) {
            s.need = now - s.off < 15000 ? PDI.again : PDI.dwell;
            s.t = now;
            s.off = 0;
        }
    } // 降りてすぐ乗り直した人は、長めに待ってから出す
    if (pdiOk())
        for (const id in pdi.seen)
            if (!ids[id]) {
                const s = pdi.seen[id];
                if (!s.off) s.off = now;
                else if (now - s.off > 15000) delete pdi.seen[id];
            }
    for (const k in pdi.hide) {
        const g = L.find((q) => q.k === k);
        if (!g || g.ids.some((id) => !pdi.hide[k].includes(id))) delete pdi.hide[k];
    }
    for (const g of L) {
        if (pdi.hide[g.k] || !g.ids.some((id) => now - pdi.seen[id].t > pdi.seen[id].need)) continue;
        if (Object.keys(on).length >= PDI.max) break;
        on[g.k] = 1;
        const c = pdi.cards[g.k];
        if (!c) pdiShow(g);
        else if (!c.out) pdiFill(c, g);
    }
    for (const k in pdi.cards) if (!on[k]) pdiDrop(k);
    let f = isMobileDevice();
    for (const g of L) {
        const c = pdi.cards[g.k];
        if (!c || c.out) continue;
        const s = 'バトル' + (f ? '' : ' [F]'),
            b = c.el.querySelector('.pdi-go');
        f = true;
        if (b.textContent !== s) b.textContent = s;
    } // F で入るのは、いちばん上の1枚
}
