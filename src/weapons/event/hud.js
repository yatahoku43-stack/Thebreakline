function chtAmmoUi() {
    // updateAmmoUI の頭で呼ぶ。チート武器なら全部ここで出す
    const k = chtHeld();
    if (!k) return false;
    const kb = chtBase(k),
        $ = (id) => document.getElementById(id),
        mob = isMobileDevice(),
        el = $('ammo-counter'),
        D = (id, on) => {
            const e = $(id);
            if (e) e.style.display = on && mob ? 'flex' : 'none';
        };
    updateShieldUI();
    D('fire-btn', true);
    D('reload-btn', !!CHT[k].mag || k === 'holoproj');
    D('bolt-btn', false);
    D('ads-btn', kb === 'glitchblade' || k === 'holoproj');
    if (state.adsActive) setAdsActive(false);
    const f = $('fire-btn');
    if (f)
        f.classList.toggle(
            'cooling',
            cht.over ||
                (k === 'boomerang' && vtB.n <= 0) ||
                (CHT[k].use && cht.cd[k] > 0) ||
                (kb === 'banhammer' && cht.cd[k] > 0)
        );
    if (adsBtnEl) {
        adsBtnEl.classList.remove('active');
        adsBtnEl.classList.toggle('cooling', kb === 'glitchblade' && cht.cd[k] > 0);
    }
    if (el) {
        if (currentHotbarSlot >= 0) {
            const s = document.querySelector('#slot-bar .slot[data-slot="' + (currentHotbarSlot + 1) + '"]');
            if (s && el.parentElement !== s) s.appendChild(el);
        }
        el.style.display = 'block';
        el.classList.toggle(
            'reserve-empty',
            cht.over ||
                (k === 'boomerang' && vtB.n <= 0) ||
                (CHT[k].mag && player.userData.heldGun.userData.gun.magAmmo <= 0) ||
                (CHT[k].use && cht.cd[k] > 0)
        );
        el.textContent = chtAmmoText(k);
    }
    return true;
}
const _chtS = new THREE.Vector3();
let _chtLockEl = null,
    _chtStatEl = null,
    _chtStatT = '';
function chtLockUi() {
    const L = cht.lock;
    if (!L) {
        if (_chtLockEl) _chtLockEl.style.display = 'none';
        return;
    }
    if (!_chtLockEl) {
        _chtLockEl = document.createElement('div');
        _chtLockEl.id = 'cht-lock';
        _chtLockEl.innerHTML = '<i></i><b>LOCK</b>';
        document.body.appendChild(_chtLockEl);
    }
    _chtLockEl.className = isLiteCheat(chtHeld()) ? 'lite' : '';
    _chtS.copy(L.pos).project(camera);
    if (_chtS.z > 1) {
        _chtLockEl.style.display = 'none';
        return;
    }
    const s = Math.max(34, Math.min(150, 620 / Math.max(2, L.dist)));
    _chtLockEl.style.cssText =
        'display:block;left:' +
        ((_chtS.x * 0.5 + 0.5) * innerWidth).toFixed(1) +
        'px;top:' +
        ((-_chtS.y * 0.5 + 0.5) * innerHeight).toFixed(1) +
        'px;width:' +
        s.toFixed(0) +
        'px;height:' +
        s.toFixed(0) +
        'px';
}

function chtStatusUi() {
    const n = performance.now(),
        g = chtGodOn(),
        w = chtWallOn(),
        t =
            (g ? 'ゴッドモード ' + ((cht.godUntil - n) / 1000).toFixed(1) + 's' : '') +
            (g && w ? '　' : '') +
            (w ? 'ウォールハック ' + ((cht.wallUntil - n) / 1000).toFixed(0) + 's' : '');
    if (t === _chtStatT) return;
    _chtStatT = t;
    if (!_chtStatEl) {
        _chtStatEl = document.createElement('div');
        _chtStatEl.id = 'cht-status';
        document.body.appendChild(_chtStatEl);
    }
    _chtStatEl.className =
        (g ? 'god ' : '') + (w ? 'wall' : '') + (isLiteCheat(g ? cht.godKey : cht.wallKey) ? ' lite' : '');
    _chtStatEl.innerHTML = t ? '<b>' + t + '</b>' : '';
}

function chtEspTargets() {
    // ウォールハックで見える相手。射撃場では的も出す
    if (!chtWallOn() || !dummyTargets.length || gameMode !== 'arena') return remotePlayers;
    const o = Object.assign({}, remotePlayers);
    for (const d of dummyTargets)
        o['d' + d.id] = {
            mesh: d,
            name: '的',
            isDown: d.userData.respawnTimer > 0 || d.visible === false,
            remoteGameMode: gameMode,
        };
    return o;
}

function chtBanPopup(pos, txt) {
    const e = document.createElement('div');
    e.className = 'cht-ban-pop';
    e.textContent = txt || 'BAN!';
    camera.updateMatrixWorld(true);
    _chtS.copy(pos);
    _chtS.y += 0.7;
    _chtS.project(camera);
    e.style.left = (_chtS.x * 0.5 + 0.5) * innerWidth + 'px';
    e.style.top = (-_chtS.y * 0.5 + 0.5) * innerHeight + 'px';
    document.body.appendChild(e);
    setTimeout(() => e.remove(), 1300);
    chtSound('ban');
}

// 赤いハンマー3つの処分。k は BAN_LABEL と同じ種類、rank は重さ
const HAM = {
    banhammer: {
        k: 't',
        rank: 2,
        ms: 3 * 60000,
        pop: 'BAN!',
        big: 'BAN',
        ui: '当たると3分BAN',
        you: '3分間、ゲームに入れません',
    },
    ipbanhammer: {
        k: 'ip',
        rank: 3,
        ms: 0,
        pop: 'IP BAN!',
        big: 'IP BAN',
        ui: '当たるとIP BAN',
        you: 'IP BANされました',
    },
    kickhammer: {
        k: 'kick',
        rank: 1,
        ms: KICK_CUT_MS,
        pop: 'KICK!',
        big: 'KICK',
        ui: '当たるとキック',
        you: 'ゲームからキックされました。再読み込みするとすぐ戻れます',
    },
};

// 赤いハンマーで倒された。本物の管理者のハンマーなら、すぐ後にBAN・キックの知らせが届いて、試合中でもそのまま切断の画面になる(banHit)。
// 知らせが来ない時(ミニ管理者のハンマー・自分が管理者・通信の失敗)は、試合中なら試合だけを抜けてロビーへ戻る
function chtBanned(fromId, w) {
    const h = HAM[w] || HAM.banhammer,
        name = (remotePlayers[fromId] && remotePlayers[fromId].name) || '相手',
        real = duel.active && !duel.spectator,
        room = duel.roomId;
    const out = lbaFrom(fromId) && !(localIsAdmin && h.k !== 'kick');
    let e = document.getElementById('cht-ban');
    if (e) e.remove();
    e = document.createElement('div');
    e.id = 'cht-ban';
    e._t = performance.now();
    e.innerHTML = '<div class="st"></div><p></p><small></small>';
    const st = e.querySelector('.st');
    st.textContent = h.big;
    if (h.big.length > 4) st.style.fontSize = 'min(22vh, 15vw)';
    e.querySelector('p').textContent = name + ' の' + WEAPON_DISPLAY_NAME[HAM[w] ? w : 'banhammer'] + 'に当たりました';
    e.querySelector('small').textContent = out
        ? h.you
        : real
          ? 'この試合から追放されました。ロビーへ戻ります'
          : lbaFrom(fromId)
            ? '管理者なので、BANはされません'
            : '試合ではないので、追放はされません';
    document.body.appendChild(e);
    chtSound('ban');
    if (real && duel.phase !== 'matchEnd') rankReport(false, 0); // 途中で抜けたのではなく、ふつうの負けにする
    setTimeout(() => e.remove(), out ? 8000 : real ? 3400 : 1600);
    if (real)
        setTimeout(
            () => {
                if (!ban.on && duel.active && duel.roomId === room && duel.phase !== 'matchEnd') {
                    exitDuelToLobby();
                    lobbyDrinkToast('ハンマーで試合から追放されました');
                }
            },
            out ? 8000 : 3400
        );
}
