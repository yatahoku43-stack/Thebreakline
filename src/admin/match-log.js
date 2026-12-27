// ===== 死体撃ちの記録(接頭辞 crp*) =====
//   対人の試合で、倒れてから少したった敵の死体を狙って攻撃した回数を数える。本人には何も出さない(画面・音・通知・アカウントの画面のどこにも)
//   置き場は共通の置き場の cs/。読めるのは本物の管理者だけで、本人も読めない(だから accounts/ には入れない)
//     cs/s/<名前> = { n: 表示名, c: 合計の回数, m: した試合の数, ts: 最後にした時刻 }
//     cs/l/<名前>/<番号> = { c: 回数, v: 撃たれた人, w: 武器, md: モード, mp: マップ, ts }   1試合に1つ
//   倒した時の勢いで撃ちすぎた分(CRP.grace)と、死体の向こうの生きている敵を狙った分は数えない
const CRP = { grace: 700, far: 120, melee: 2.8, show: 50, keep: 40 };
const CRP_SKIP = new Set([
    'warhorn',
    'medkit',
    'briefcase',
    'grappler',
    'cooler',
    'jumppad',
    'trowel',
    'satchel',
    'shield',
    'orbital',
    'warpstone',
]);
const CRP_MELEE = new Set([
    'knife',
    'sickle',
    'candycane',
    'katana',
    'fist',
    'chainsaw',
    'banhammer',
    'ipbanhammer',
    'kickhammer',
]);
const crp = { n: 0, vic: {}, wep: {}, md: '', mp: '', key: '', send: [], busy: false, wait: 0 };
const _crpRay = new THREE.Raycaster();
// 倒れた相手の死体に、誰のものかを付ける(from = 作る前の corpses の数)
function crpTag(from, id) {
    if (!accIsPvp() || !duel.teams || !duel.teams[id] || duel.teams[id] === duel.myTeam) return;
    for (let i = from; i < corpses.length; i++) {
        corpses[i].crpId = id;
        corpses[i].crpAt = performance.now();
    }
}
// 攻撃した瞬間に呼ぶ。狙いの線が死体に当たっていれば1回
function crpShot(kind, x) {
    if (!corpses.length || !acc.ready || !accIsPvp() || CRP_SKIP.has(kind)) return;
    if (x && (x.ins || x.dry || x.dashEnd || x.parry || x.b || x.sl || x.k === 'st' || x.k === 'rt' || x.k === 'tr'))
        return;
    const now = performance.now(),
        L = corpses.filter((c) => c.crpId && now - c.crpAt > CRP.grace && c.mode === gameMode && c.mesh.visible);
    if (!L.length) return;
    const gunMode = x && x.yw !== undefined,
        near = CRP_MELEE.has(chtBase(kind)) || (kind === 'gunblade' && !gunMode) || (kind === 'lance' && !gunMode);
    const eye = new THREE.Vector3(player.position.x, player.position.y + EYE_HEIGHT, player.position.z),
        dir = currentAimForward().clone().normalize();
    _crpRay.set(eye, dir);
    _crpRay.far = near ? CRP.melee : CRP.far;
    let best = null;
    for (const c of L) {
        const M = [];
        c.mesh.updateMatrixWorld(true);
        c.mesh.traverseVisible((o) => {
            if (o.isMesh) M.push(o);
        });
        const h = _crpRay.intersectObjects(M, false)[0];
        if (h && (!best || h.distance < best.d)) best = { d: h.distance, id: c.crpId };
    }
    if (!best) return;
    // 生きている敵を狙った線の上に、たまたま死体があっただけの時は数えない
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (!e || !e.mesh || e.isDown || (duel.teams[id] && duel.teams[id] === duel.myTeam)) continue;
        const to = e.mesh.position
                .clone()
                .setY(e.mesh.position.y + 0.9)
                .sub(eye),
            al = to.dot(dir);
        if (al > 0 && al < CRP.far && to.addScaledVector(dir, -al).length() < 1.1 + al * 0.03) return;
    }
    _crpRay.far = best.d;
    if (_crpRay.intersectObjects(collidableMeshes, false).length) return; // 壁の向こう
    const key = duel.roomId + '|' + (duel.matchId || '');
    if (crp.key !== key) {
        crpClose();
        crp.key = key;
    }
    const vn =
        String(
            (remoteMeta[best.id] && remoteMeta[best.id].name) ||
                (remotePlayers[best.id] && remotePlayers[best.id].name) ||
                ''
        ).slice(0, 16) || '名無し';
    crp.n++;
    crp.vic[vn] = (crp.vic[vn] || 0) + 1;
    crp.wep[kind] = (crp.wep[kind] || 0) + 1;
    crp.md = rankNow.on ? RANK_MODE : duel.mode;
    crp.mp = duel.map || '';
}
// 1試合ぶんを締めて、送る列に入れる
function crpClose() {
    if (!crp.n) return;
    const top = (o) => Object.keys(o).sort((a, b) => o[b] - o[a]);
    crp.send.push({
        a: acc.aid,
        n: acc.name,
        c: Math.min(500, crp.n),
        v: top(crp.vic).join('、').slice(0, 60),
        w: top(crp.wep)[0].slice(0, 24),
        md: String(crp.md).slice(0, 16),
        mp: String(crp.mp).slice(0, 24),
    });
    crp.n = 0;
    crp.vic = {};
    crp.wep = {};
}
// 試合が終わった後に送る。失敗しても何も出さず、あとでもう一度送る
function crpFlush() {
    if (duel.active && duel.phase !== 'matchEnd') return;
    crpClose();
    const q = crp.send[0];
    if (!q || crp.busy || Date.now() < crp.wait) return;
    if (q.a !== acc.aid || !acc.ready) {
        crp.send = crp.send.filter((o) => o.a === acc.aid);
        return;
    }
    const id =
            Math.round(fsvNow()).toString(36).padStart(9, '0') + Math.random().toString(36).slice(2, 6).padEnd(4, '0'),
        inc = (n) => ({ '.sv': { increment: n } });
    crp.busy = true;
    accReq('PATCH', '', {
        ['cs/s/' + q.a]: { n: q.n, c: inc(q.c), m: inc(1), ts: DM_SV },
        ['cs/l/' + q.a + '/' + id]: { c: q.c, v: q.v, w: q.w, md: q.md, mp: q.mp, ts: DM_SV },
    })
        .then(
            () => {
                crp.send.shift();
            },
            () => {
                crp.wait = Date.now() + 120000;
            }
        )
        .then(() => {
            crp.busy = false;
        });
}

// ----- 管理者パネル(本物の管理者だけ) -----
const crpA = { list: null, sel: null, log: null, msg: '', busy: false, del: false };
function crpLoad() {
    if (crpA.busy || !adminReal()) return;
    crpA.busy = true;
    crpA.msg = '読み込み中…';
    dmHubReq('GET', 'cs/s', undefined, 'orderBy=%22c%22&limitToLast=' + CRP.show)
        .then(
            (v) => {
                crpA.list = v || {};
                crpA.msg = '';
            },
            (e) => {
                crpA.msg = dmDenied(e)
                    ? 'サーバーに断られました(ルールが新しい版か確かめてください)'
                    : '読み込めませんでした。もう一度押してください';
            }
        )
        .then(() => {
            crpA.busy = false;
            renderAdminPanel();
        });
}
function crpOpen(k) {
    Object.assign(crpA, { sel: k, log: null, msg: '', del: false });
    dmHubReq('GET', accPath('cs/l', k)).then(
        (v) => {
            if (crpA.sel !== k) return;
            const ks = Object.keys(v || {}).sort(),
                old = ks.slice(0, Math.max(0, ks.length - CRP.keep));
            crpA.log = {};
            for (const i of ks.slice(-CRP.keep)) crpA.log[i] = v[i];
            if (old.length)
                dmHubReq('PATCH', '', Object.fromEntries(old.map((i) => ['cs/l/' + k + '/' + i, null]))).catch(
                    () => {}
                ); // 古い記録は、見た時に片付ける
            renderAdminPanel();
        },
        () => {
            if (crpA.sel === k) {
                crpA.msg = '読み込めませんでした';
                renderAdminPanel();
            }
        }
    );
}
function crpPanelHtml(act, sec) {
    const E = adminEsc;
    let h = sec('crp', '死体撃ち', '本人には何も出ない');
    if (crpA.msg) h += '<div class="ap-hint">' + E(crpA.msg) + '</div>';
    if (crpA.sel) {
        const x = (crpA.list || {})[crpA.sel] || {},
            l =
                crpA.log &&
                Object.keys(crpA.log)
                    .sort()
                    .reverse()
                    .map((i) => crpA.log[i]);
        return (
            h +
            '<div class="ap-row"><span class="ap-name">' +
            E(x.n || '') +
            ' <small>合計' +
            (x.c | 0) +
            '回 / ' +
            (x.m | 0) +
            '試合</small></span>' +
            (l
                ? '<div class="ap-log">' +
                  l
                      .map(
                          (r) =>
                              '<div>' +
                              E(
                                  qaTimeLabel(r.ts) +
                                      '  ' +
                                      r.v +
                                      ' に ' +
                                      (r.c | 0) +
                                      '回(' +
                                      (WEAPON_DISPLAY_NAME[r.w] || r.w) +
                                      ') ' +
                                      (ACC_MODE_NAMES[r.md] || r.md) +
                                      ' ' +
                                      (DUEL_MAP_LABEL[r.mp] || r.mp)
                              ) +
                              '</div>'
                      )
                      .join('') +
                  '</div>'
                : crpA.msg
                  ? ''
                  : '<div class="ap-empty">読み込み中…</div>') +
            '<div class="ap-acts ap-ban2">' +
            act('crp-back', '', '一覧に戻る') +
            act('crp-del', '', crpA.del ? '本当に消す' : 'この人の記録を消す', 'red') +
            '</div></div>'
        );
    }
    h += act('crp-load', '', crpA.list ? '読み直す' : '記録を見る', 'wide blue');
    if (!crpA.list) return h;
    const l = Object.entries(crpA.list).sort((a, b) => b[1].c - a[1].c);
    return (
        h +
        (l
            .map(
                ([k, x]) =>
                    '<div class="ap-banner-row"><span class="ap-bcur"><b>' +
                    E(x.n) +
                    '</b> <small>' +
                    E((x.c | 0) + '回 / ' + (x.m | 0) + '試合  最後: ' + qaTimeLabel(x.ts)) +
                    '</small></span>' +
                    act('crp-open', k, '開く') +
                    '</div>'
            )
            .join('') || '<div class="ap-empty">まだ記録はありません</div>')
    );
}
function crpAction(a, k) {
    if (!adminReal()) return;
    if (a === 'crp-load') crpLoad();
    else if (a === 'crp-open') crpOpen(k);
    else if (a === 'crp-back') Object.assign(crpA, { sel: null, log: null, msg: '', del: false });
    else if (a === 'crp-del') {
        if (!crpA.del) crpA.del = true;
        else {
            const s = crpA.sel,
                n = ((crpA.list || {})[s] || {}).n || '';
            crpA.del = false;
            dmHubReq('PATCH', '', { ['cs/s/' + s]: null, ['cs/l/' + s]: null })
                .then(
                    () => {
                        delete crpA.list[s];
                        if (crpA.sel === s) crpA.sel = null;
                        crpA.msg = '';
                        adminLogPush(n + ' の死体撃ちの記録を消した');
                    },
                    () => {
                        crpA.msg = '消せませんでした';
                    }
                )
                .then(() => renderAdminPanel());
        }
    }
    renderAdminPanel();
}
