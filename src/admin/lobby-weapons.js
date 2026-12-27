// ---------- ロビーの武器(本物の管理者だけ。接頭辞 lba*) ----------
//   持てるのも、相手が受け付けるのも、本物の管理者(ad で mi でない)からの物だけ。ふつうの人とミニ管理者の武器は、ロビーでは今まで通り出ない
const LBA_BAN_MS = 3 * 60000,
    LBA_HEAL_WAIT = 6,
    LBA_HEAL = 25;
var lba = { ui: null, hurt: 0, hp: 150, sent: {} };
function lbaMe() {
    return gameMode === 'lobby' && !duel.active && adminReal();
}
function lbaNo() {
    return gameMode === 'lobby' && !lbaMe();
}
function lbaFrom(id) {
    if (id === localPlayerId) return adminReal();
    const m = remoteMeta[id];
    return !!(m && m.ad && !m.mi);
}
function lbaArmed() {
    return gameMode === 'lobby' && currentHotbarSlot >= 0;
}
function lbaCanDraw() {
    // 座っている時・たばこを吸っている時は、先に片づける
    if (!lbaMe()) return false;
    if (cigPen.active || cigBanActive || cigShopOpen || lobbyVendOpen || pvp.isDown) return false;
    if (lobbySeat.active) lobbySeatStand();
    if (cigSt.phase !== 'none') cigEnd('火を消しました', 'out');
    return true;
}
function lbaUi() {
    // スロットを出す・しまう
    const on = lbaMe();
    if (on === lba.ui) return;
    lba.ui = on;
    document.body.classList.toggle('lba', on);
    if (gameMode !== 'lobby') return;
    if (!on && (currentHotbarSlot >= 0 || player.userData.heldGun)) resetHeldWeaponAfterLoadoutChange();
    for (const id of ['slot-bar', 'quick-bar']) {
        const e = document.getElementById(id);
        if (e) e.style.display = on ? '' : 'none';
    }
    if (on) {
        applyLoadoutToHotbar();
        renderSlotBarIcons();
        refillAllGunAmmo();
        requestAnimationFrame(layoutUnderSlotBar);
    }
    updateSlotBarUI();
    updateAmmoUI();
}
function lbaTick(delta) {
    lbaUi();
    if (gameMode !== 'lobby') return;
    // ロビーには回復する場所が無いので、撃たれてしばらくたったら自然に戻す
    if (pvp.isDown || pvp.hp >= pvp.maxHp) {
        lba.hurt = 0;
        lba.hp = pvp.hp;
        return;
    }
    if (pvp.hp < lba.hp) lba.hurt = 0;
    else lba.hurt += delta;
    if (lba.hurt > LBA_HEAL_WAIT) {
        pvp.hp = Math.min(pvp.maxHp, pvp.hp + LBA_HEAL * delta);
        updateHpUI();
    }
    lba.hp = pvp.hp;
}
function lbaSpawn() {
    player.position.set(
        NEW_LOBBY ? NLT.spawnX : 0,
        NEW_LOBBY ? (lobbyHF.ready ? lobbyHFFloor(NLT.spawnX, NLT.spawnZ) : NLT.floorY) + 0.05 : 0,
        NEW_LOBBY ? NLT.spawnZ : 12
    );
}
// 投げ物の床と壁。床の高さの表を見る(壁・棚など、今の高さより高い所は壁として跳ね返す)
function lbaFloor(x, z, y) {
    if (!NEW_LOBBY || !lobbyHF.ready) return 0;
    const h = hqGround(x, z, y === undefined ? player.position.y : y);
    if (h !== null) return h;
    const g = galGround(x, z, y === undefined ? player.position.y : y);
    if (g !== null) return g;
    const v = lobbyHFRaw(x, z, lobbyHFLayer(x, y === undefined ? player.position.y : y));
    return v < 250 ? lobbyHFH(v) : NLT.floorY;
}
function lbaWall(x, z, y) {
    if (!NEW_LOBBY || !lobbyHF.ready) return false;
    const h = hqBlocked(x, z, y);
    if (h !== null) return h;
    const g = galBlocked(x, z, y);
    if (g !== null) return g;
    const v = lobbyHFRaw(x, z, lobbyHFLayer(x, y));
    return v >= 250 || lobbyHFH(v) > y + 0.25;
}
// 本物の管理者の赤いハンマーが当たった(ロビー・試合・射撃場のどこでも)。バンハンマー=端末とアカウントを3分間BAN、IP BANハンマー=IP・端末・アカウントを無期限BAN、キックハンマー=60秒キック。
// アカウントは、登録名で遊んでいる本人の時だけ。解除は管理者パネルの「BAN」から
function lbaBan(id, w) {
    const h = HAM[w],
        m = remoteMeta[id] || {},
        n = (remotePlayers[id] && remotePlayers[id].name) || m.name || id,
        i = fsv.cur,
        u = m.u,
        t0 = Date.now(),
        old = lba.sent[u],
        label = WEAPON_DISPLAY_NAME[w];
    if (!h || !adminReal() || !u || fullyOffline || (old && old.rank >= h.rank && t0 < old.t)) return;
    if (m.ad && h.k !== 'kick') {
        showAdminToast('管理者はBANできません', 'BAN');
        return;
    }
    lba.sent[u] = { rank: h.rank, t: t0 + (h.k === 'kick' ? 8000 : LBA_BAN_MS) };
    const until = h.ms ? Math.round(fsvNow()) + h.ms : BAN_FOREVER,
        r = label + 'に当たりました';
    const find =
        h.k === 'kick'
            ? Promise.resolve(null)
            : banFind(m.raw || n)
                  .then((f) => (f && f.acc && f.on.some((o) => o.i === i && o.u === u) ? f.acc : null))
                  .catch(() => null);
    const ipOf =
        h.k === 'ip'
            ? banRest(i, 'GET', 'ips/' + u).then(
                  (v) => Object.keys(v || {}).filter((x) => x.length === 64),
                  () => []
              )
            : Promise.resolve([]);
    // 先にアカウントを調べる(BANされた人の名前はすぐ空くので、後からだと本人か確かめられない)
    Promise.all([Promise.race([find, new Promise((ok) => setTimeout(() => ok(null), 5000))]), ipOf])
        .then(([a, ips]) => {
            const rec = (s) => ({
                k: h.k,
                r,
                n: String(n).slice(0, 16),
                t: until,
                m: fsv.st[s].uid,
                ts: { '.sv': 'timestamp' },
                a,
            });
            const jobs = [
                banRest(i, 'PATCH', '', {
                    ['bans/' + u]: until,
                    ['banInfo/' + u]: Object.assign(rec(i), ips.length ? { ip: ips.join(',') } : {}),
                }),
            ];
            if (a) jobs.push(fsvAuth(0).then(() => banRest(0, 'PATCH', '', { ['accBan/' + a]: rec(0) })));
            ips.forEach((x) =>
                jobs.push(
                    fsvAuth(0).then(() =>
                        banRest(0, 'PATCH', '', { ['banIp/' + x]: { t: until, r, ts: { '.sv': 'timestamp' } } })
                    )
                )
            );
            return Promise.all(jobs).then(() => [a, ips]);
        })
        .then(
            ([a, ips]) => {
                const what = a ? '端末とアカウント' : '端末',
                    s =
                        '「' +
                        n +
                        '」を' +
                        (h.k === 'kick'
                            ? 'キックしました'
                            : h.k === 'ip'
                              ? 'IP BANにしました' +
                                (ips.length ? '' : '。IPが取れない回線なので、' + what + 'だけ止めました')
                              : '3分間BANしました(' + what + ')');
                showAdminToast(s, 'BAN');
                adminLogPush(s + '(' + label + ')');
                modLogPut(n, h.k, r, until);
            },
            () => {
                delete lba.sent[u];
                showAdminToast('「' + n + '」の' + BAN_LABEL[h.k] + 'を送れませんでした', 'BAN');
            }
        );
}

// ---------- 使える所・使えない所(ロードアウトの入れ替え) ----------
function chtSync(force) {
    // 使えるチート武器が変わったら、普通の武器と入れ替える
    let ok = 0;
    const all = CHT_LIST.concat(VT_LIST);
    for (let i = 0; i < all.length; i++) if (chtMine(all[i])) ok |= 1 << i;
    if (ok === chtLo.ok && !force) return;
    chtLo.ok = ok;
    let ch = false;
    if (!chtLo.normal) chtLo.normal = Object.assign({}, currentLoadout);
    for (const cat of LOADOUT_CATEGORIES) {
        const c = cat.id,
            now = currentLoadout[c],
            p = chtLo.pick[c],
            n = chtLo.normal[c],
            w =
                p && chtMine(p)
                    ? p
                    : isCheatWeapon(now) && !chtMine(now)
                      ? !n || isCheatWeapon(n)
                          ? DEFAULT_LOADOUT[c]
                          : n
                      : now;
        if (w !== now) {
            currentLoadout[c] = w;
            ch = true;
        }
    }
    if (chtHeld() && !chtMine(chtHeld())) {
        chtResetRound();
        chtFlush();
    }
    if (ch) {
        const h = heldWeaponKey();
        if (h && !Object.values(currentLoadout).includes(h)) resetHeldWeaponAfterLoadoutChange();
        applyLoadoutToHotbar();
        renderSlotBarIcons();
        if (gameMode !== 'lobby' && currentHotbarSlot < 0 && !pvp.isDown && !loadoutScreenOpen) equipHotbarSlot(0);
    }
    if (loadoutScreenOpen) {
        if (vw.on && !vw.sel) vwShow(vw.cat);
        else renderLoadoutScreen();
    }
    if (!chtEv.on && qm.mode && isCheatMode(qm.mode)) qmCancel();
    qmCheatRow();
}
