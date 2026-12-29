// ================= レティクルの右下の待ち時間の表示(接頭辞 cdr*) =================
//   ammo : リロードで弾が入るまで(弾倉を差した瞬間に消える)
//   busy : 弾が入った後、次に動けるまで(ammo が消えた所から、同じ場所に出る)。投げた後・ボルト操作・取り出しも、ここ
//   skill: 能力のクールダウン(ナイフの突き・鎌のダッシュ・刀の受け流し・ガンブレード・盾・道具など)。こういう特殊な武器は、これだけを出す(cdrOwn)
// どれも「あと何秒か」だけを返す。全体の長さは、残りが増えた瞬間の値を覚えて決める(cdrStep)
const CDR_MIN = 0.42; // これより短い待ちは、チカチカするだけなので出さない
const CDR_ICON = {
    ammo: '<path d="M33 55 A23 23 0 1 0 10 31" fill="none" stroke="currentColor" stroke-width="7.5"/><path d="M0 29.5 H20 L10 44Z" fill="currentColor"/><path d="M22 43 V31 Q23 23 26.5 20 Q30 23 31 31 V43Z M35 43 V31 Q36 23 39.5 20 Q43 23 44 31 V43Z" fill="currentColor"/>',
    busy: '<path fill-rule="evenodd" d="M32 13 A24 24 0 1 1 31.9 13Z M32 21 A16 16 0 1 0 32.1 21Z" fill="currentColor"/><path d="M32 24 V37 L41 46 A13 13 0 0 0 32 24Z M25 1 H39 V7 H35.5 V13 H28.5 V7 H25Z M50 9.5 L58 17 L54.5 20.5 L46.5 13Z M14 9.5 L6 17 L9.5 20.5 L17.5 13Z" fill="currentColor"/>',
    knife: '<path d="M61 3 L58 21 L32 45 L21 34 L46 9Z M17 31 L36 50 L31.5 54.5 L12.5 35.5Z M19 42 L25 48 L11 61 Q6 63 4 60 Q2 57 5 54Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    sickle: '<path d="M4 23 H28 A8.5 8.5 0 1 0 19.5 14.5 M4 35 H52 A9 9 0 1 0 43 26 M12 47 H36 A7.5 7.5 0 1 1 28.5 54.5" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',
    katana: '<path d="M46 3 Q61 31 46 61" fill="none" stroke="currentColor" stroke-width="7.5" stroke-linecap="round"/><path d="M5 10 L43 32 L19 46" fill="none" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/><path d="M4 55 L13.5 37 L24.5 55.5Z" fill="currentColor"/>',
    dash: '<path d="M8 10 H21 L39 32 L21 54 H8 L26 32Z M31 10 H44 L62 32 L44 54 H31 L49 32Z" fill="currentColor"/>',
    shield: '<path d="M32 3 L57 12 V30 Q56 50 32 61 Q8 50 7 30 V12Z" fill="currentColor"/>',
};
CDR_ICON.candycane = CDR_ICON.sickle;
CDR_ICON.gunblade = CDR_ICON.glitchblade = CDR_ICON.lt_glitchblade = CDR_ICON.dash;
const cdr = { el: null, W: null, off: 0 };

const cdrEv = (C, n) => {
    const e = C.ev.find((x) => x[1] === n);
    return e ? e[0] : 0;
};
// リロード中なら [弾が入るまで, 動きが終わるまで]。弾が入った後の1つ目は0以下
function cdrReload(k) {
    if (reloadAnim.active) {
        if (reloadAnim.gmo) {
            const st = player.userData.gmo,
                C = gmoClip(st);
            return C && C.lock ? [cdrEv(C, '@seat') - st.t, C.lock - st.t] : null;
        }
        return null;
    }
    const ch = chtHeld();
    if (ch && cht.rel >= 0) {
        const d = (CHT[ch].reload || CHT[ch].rangeRefill) - cht.rel;
        return [d, d];
    }
    if (ch && vtReloading()) {
        const st = chtState(player),
            C = VT[ch].clips[st.clip];
        return [(cdrEv(C, 'coverShut') || cdrEv(C, 'magInN')) - st.t, C.dur - st.t];
    }
    if (k === 'shotgun' && shotgunAction.active && shotgunAction.kind === 'reload') {
        let t = -shotgunAction.t,
            a = 0;
        for (let i = shotgunAction.idx; i < shotgunAction.steps.length; i++) {
            const s = shotgunAction.steps[i];
            t += s.dur;
            if (s.end === 'gateIn' || s.end === 'portIn') a = t;
        }
        return [a, t];
    }
    if (k === 'flaregun' && flareReloadAnim.active) {
        const st = hdState(player),
            C = HD.flaregun.clips.reload;
        return [cdrEv(C, '@seat') - st.t, C.lock - st.t];
    }
    if (k === 'revolver' && revolverReloadAnim.active) {
        const st = revState(player),
            C = REV_CLIPS[st.clip];
        return C ? [cdrEv(C, 'seat') - st.t, C.lock - st.t] : null;
    }
    if (k === 'rpg' && rpgReloadAnim.active)
        return [RPG_RELOAD_SEAT_T - rpgReloadAnim.t, RPG7_CONFIG.reloadDuration - rpgReloadAnim.t];
    if (k === 'crossbow' && crossbowReload.active)
        return [CROSSBOW_RELOAD_T.placeBolt - crossbowReload.t, CROSSBOW.reloadDuration - crossbowReload.t];
    if (k === 'launcher' && glReload.active) {
        // 弾が空の時は、途中の動きを飛ばす
        const t = glReload.t + (glReload.skipClip ? GL_SKIP_TO - GL_SKIP_FROM : 0);
        return [
            GL_LOAD_START + (glReload.loadCount - 1) * GL_LOAD_STEP + GL_RELOAD_T.roundSeat - t,
            GL.reloadDuration - t,
        ];
    }
    if (k === 'exogun' && exoState.rel.t >= 0) {
        const d = EXO.reloadSec - exoState.rel.t;
        return [d, d];
    }
    if (k === 'dagger' && daggerState.anim.rel >= 0)
        return [DAGGER.reloadReveal - daggerState.anim.rel, DAGGER.reloadDuration - daggerState.anim.rel];
    if (k === 'sniper' && awmReloading()) {
        const st = k98State(player, 'awm'),
            C = AWM_CLIPS[st.clip];
        const g = player.userData.heldGun.userData.gun;
        return [cdrEv(C, 'seat') - st.t, C.dur - st.t + (st.clip === 'mag' && !g.chambered ? AWM_CLIPS.bolt.dur : 0)];
    } // 薬室が空なら、続けてボルトも引く
    if (k === 'kar98k' && k98Reloading()) {
        const st = k98State(player),
            C = K98_CLIPS[st.clip],
            left = C.dur - st.t;
        if (st.clip === 'clip') return [cdrEv(C, 'loaded') - st.t, left];
        if (st.clip === 'close') return [0, left];
        const R = K98_CLIPS.round,
            inT = cdrEv(R, 'roundIn'),
            stop = st.stop;
        let n = stop ? 0 : st.need,
            a = left + (n - 1) * R.dur + inT; // 1発ずつ: 最後の1発が入るまで
        if (st.clip === 'round' && st.t < inT) {
            n = stop ? 1 : n;
            a = inT - st.t + (n - 1) * R.dur;
            return [a, left + (n - 1) * R.dur + K98_CLIPS.close.dur];
        }
        return [n > 0 ? a : 0, left + n * R.dur + K98_CLIPS.close.dur];
    }
    return null;
}
// 自分の能力の表示だけを出す武器(近接・ガンブレード・投げ物でない道具など)。busy は出さない
function cdrOwn(k) {
    return (
        WEAPON_CATEGORY_OF[k] === 'melee' ||
        k === 'gunblade' ||
        k === 'orbital' ||
        /glitchblade|banhammer/.test(k) ||
        (WEAPON_CATEGORY_OF[k] === 'utility' && !heldThrowableKind())
    );
}
// リロード以外で、次に動けるまでの秒
function cdrLock(k) {
    if (cdrOwn(k)) return 0;
    if (equipAnim.state === 'draw') return equipAnim.drawDuration - equipAnim.t;
    if (heldThrowableKind()) {
        if (k === 'satchel' && satchelDetonateAnim.cooldownLeft > 0) return satchelDetonateAnim.cooldownLeft;
        return throwAnim.active && throwAnim.cooking ? 0 : throwAnim.cooldownLeft; // 握っている間は出さない。手を離してから数える
    }
    const b = chtBase(k),
        g = player.userData.heldGun.userData.gun,
        now = performance.now() / 1000,
        shot = (sec) => (g.magAmmo > 0 ? sec - (now - g.lastFireTime) : 0);
    switch (b) {
        case 'launcher':
            return shot(GL.fireCooldown);
        case 'redpistol':
            return g.magAmmo > 0 ? CHT[k].tick - (now - cht.last) : 0;
        case 'shotgun':
            return shotgunAction.active && shotgunAction.kind === 'pump' ? cdrSteps(shotgunAction) : 0;
        case 'sniper': {
            const st = k98State(player, 'awm');
            return st.boltIn >= 0
                ? st.boltIn + AWM_CLIPS.bolt.dur
                : st.clip === 'bolt' || st.clip === 'boltOpen'
                  ? AWM_CLIPS[st.clip].dur - st.t
                  : !st.clip && !g.chambered && (g.casingInChamber || g.magAmmo > 0)
                    ? AWM_CLIPS.bolt.dur
                    : 0;
        } // 最後: リロードが終わって、ボルトを引き始めるまでの1コマ
        case 'kar98k': {
            const st = k98State(player);
            if (st.boltIn < 0 && st.clip !== 'bolt') return 0;
            return (st.boltIn >= 0 ? st.boltIn : 0) + (K98.fireReadyAt - (st.boltIn >= 0 ? 0 : st.t)) / K98.boltRate;
        }
    }
    return 0;
}
function cdrSteps(a) {
    let t = -a.t;
    for (let i = a.idx; a.steps && i < a.steps.length; i++) t += a.steps[i].dur || 0;
    return t;
}
// 能力: [残り, 全体] か null。持っていない武器の分も、4つの枠ぜんぶを見る。投げ物は、使い切った時だけ
function cdrSkill(w) {
    if (!w) return null;
    if (w === 'gunblade')
        return [gunbladeState.dash.active ? 0 : gunbladeState.dash.cooldownLeft, GUNBLADE.dashCooldown];
    if (w === 'shield') return [shieldState.bashCooldownLeft, SHIELD_CONFIG.bashCooldown];
    if (w === 'lance') return [lanceState.throwCd, 0];
    if (chtBase(w) === 'banhammer') return [cht.cd[w] || 0, 0];
    const c = slotAbilityCooldown(w);
    return c && !c[2] && (w !== 'briefcase' || briefcaseState.cooldownLeft > 0) ? c : null; // c[2]: まだ使える分が残っている
}

function cdrBuild() {
    const el = (cdr.el = document.createElement('div'));
    el.id = 'cdr';
    cdr.W = {};
    for (const n of ['ammo', 'busy', 0, 1, 2, 3]) {
        const w = document.createElement('div');
        w.className = 'cdr-w';
        w.innerHTML =
            '<div class="cdr-i"><svg viewBox="0 0 64 64"></svg><div class="cdr-c"><svg viewBox="0 0 64 64"></svg></div></div><div class="cdr-b"><i></i></div>';
        el.appendChild(w);
        cdr.W[n] = {
            w,
            svg: w.querySelectorAll('svg'),
            clip: w.querySelector('.cdr-c'),
            bar: w.querySelector('.cdr-b i'),
            key: '',
            icon: '',
            left: 0,
            total: 0,
            px: -1,
            on: false,
        };
        if (CDR_ICON[n]) cdrIcon(cdr.W[n], CDR_ICON[n]);
    }
    crosshairEl.parentNode.insertBefore(el, crosshairEl.nextSibling);
}
function cdrIcon(W, svg) {
    if (W.icon === svg) return;
    W.icon = svg;
    for (const s of W.svg) s.innerHTML = svg;
}
function cdrStep(W, key, left, total, min) {
    // total が無ければ、残りが増えた瞬間を始まりとみなす
    const fresh = key !== W.key || left > W.left + 0.03;
    if (left > 0.001) {
        if (total) W.total = total;
        else if (fresh || !(W.left > 0)) W.total = left;
    }
    W.key = key;
    W.left = Math.max(0, left);
    const on = left > 0.001 && W.total >= min;
    if (on !== W.on) {
        W.on = on;
        W.w.classList.toggle('on', on);
    }
    if (!on) return;
    const p = Math.round(Math.max(0, Math.min(1, 1 - left / W.total)) * 200) / 2;
    if (p === W.px) return;
    W.px = p;
    W.clip.style.width = p + '%';
    W.bar.style.width = p + '%';
}
// ===== 枠の残弾・右下の武器の名前・のぞいた時の四隅 =====
const hudLook = { am: ['', '', '', ''], name: '', vig: false, hp: true };
const AM_BUL =
    '<svg viewBox="0 0 22 18"><path d="M0 18 V8 Q0 3 3 0 Q6 3 6 8 V18 Z M8 18 V8 Q8 3 11 0 Q14 3 14 8 V18 Z M16 18 V8 Q16 3 19 0 Q22 3 22 8 V18 Z"/></svg>';
function slotAmmoHtml(i) {
    const w = HOTBAR_ITEMS[i];
    if (!w) return '';
    const held = i === currentHotbarSlot && !!player.userData.heldGun;
    const d = Object.getOwnPropertyDescriptor(HELD_WEAPON_MODELS, w),
        m = d && (!d.get || CHT_MADE[w]) ? HELD_WEAPON_MODELS[w] : null,
        g = m && m.userData.gun; // 遅れて作る武器は、ここでは作らない
    if (g && g.maxAmmo > 0 && typeof g.magAmmo === 'number' && WEAPON_CATEGORY_OF[w] !== 'melee') {
        if (!Number.isFinite(g.magAmmo)) return '<b>∞</b>'; // 弾を使わない銃(エネルギーピストル・エネルギーライフル)
        const n =
                g.magAmmo +
                ((w === 'sniper' || w === 'kar98k') && g.chambered ? 1 : 0) +
                (g.chamber === 'LIVE' ? 1 : 0),
            q = typeof g.reserve === 'number' ? g.reserve : isReserveLimited() ? duelReserve[w] : Infinity,
            r = Number.isFinite(q) ? q : '∞'; // 無限は Infinity で入っている銃がある
        if (w === 'gunblade') return '<b' + (n > 0 ? '' : ' class="no"') + '>' + n + '</b>' + AM_BUL; // 予備の弾が無い武器
        return (
            '<b' +
            (n > 0 ? '' : ' class="no"') +
            '>' +
            n +
            '</b><span' +
            (r === 0 ? ' class="no"' : '') +
            '>' +
            r +
            '</span>' +
            AM_BUL
        );
    }
    if (!held || THROWABLE_CONFIG[w]) return '';
    const el = document.getElementById('ammo-counter');
    if (!el || el.style.display === 'none') return ''; // 投げ物は、丸の数で分かる
    const t = /^(\d+)\s*\//.exec(el.textContent.replace(WEAPON_DISPLAY_NAME[w] || '', '').trim());
    return t ? '|' + t[1] : ''; // 出すのは残りの数だけ。「構え」「READY」などの言葉は、枠からはみ出るので出さない
}
function updateHudLook() {
    const k = heldWeaponKey(player),
        ok = !!(k && player.userData.heldGun && !pvp.isDown && (gameMode !== 'lobby' || lbaArmed())),
        L = hudLook;
    const nm = ok ? WEAPON_DISPLAY_NAME[k] || '' : '';
    if (nm !== L.name) {
        L.name = nm;
        document.getElementById('wname').textContent = nm;
    }
    const v = ok && !!state.adsActive && !document.getElementById('scope-overlay').classList.contains('active');
    if (v !== L.vig) {
        L.vig = v;
        document.getElementById('ads-vig').classList.toggle('on', v);
    }
    const hp = gameMode !== 'lobby' || pvp.hp < pvp.maxHp || lbaArmed();
    if (hp !== L.hp) {
        L.hp = hp;
        document.getElementById('hp-bar-wrap').style.visibility = hp ? '' : 'hidden';
    } // ロビーでは、減っている時だけ
    if (gameMode === 'lobby' && !ok) return;
    for (let i = 0; i < 4; i++) {
        const h = slotAmmoHtml(i);
        if (h === L.am[i]) continue;
        L.am[i] = h;
        const s = document.querySelector('#slot-bar .slot[data-slot="' + (i + 1) + '"]');
        let e = s.querySelector('.slot-am');
        if (!e) {
            e = document.createElement('span');
            e.className = 'slot-am';
            s.appendChild(e);
        }
        const txt = h[0] === '|';
        e.classList.toggle('txt', txt);
        if (txt) e.textContent = h.slice(1);
        else e.innerHTML = h;
    }
}
function updateCdr() {
    updateHudLook();
    if (!cdr.el) cdrBuild();
    const W = cdr.W,
        k = heldWeaponKey(player),
        ok = !!(k && player.userData.heldGun && !pvp.isDown && (gameMode !== 'lobby' || lbaArmed()));
    const r = ok ? cdrReload(k) : null,
        busy = r ? (r[0] > 0.001 ? 0 : r[1]) : ok ? cdrLock(k) : 0; // リロードは、弾が入ってから残りの動きを数える
    cdrStep(W.ammo, k + (r ? 'r' : ''), r ? r[0] : 0, 0, 0.2);
    cdrStep(W.busy, k, busy, 0, r ? 0.12 : CDR_MIN);
    for (let i = 0; i < 4; i++) {
        // 能力は、枠の順に並べる
        const w = HOTBAR_ITEMS[i],
            s = ok ? cdrSkill(w) : null,
            on = !!s && s[0] > 0;
        if (on) cdrIcon(W[i], CDR_ICON[w] || WEAPON_SLOT_ICONS[w] || CDR_ICON.busy);
        cdrStep(W[i], w || '', on ? s[0] : 0, on ? s[1] : 0, CDR_MIN);
    }
    const off =
        shotgunCrosshairEl.style.display === 'block'
            ? Math.max(0, parseFloat(shotgunCrosshairEl.style.getPropertyValue('--sqch-size')) / 2 - 18)
            : 0; // ショットガンの四角の外へ
    if (Math.abs(off - cdr.off) > 1) {
        cdr.off = off;
        cdr.el.style.setProperty('--cdr-off', off.toFixed(0) + 'px');
    }
}
