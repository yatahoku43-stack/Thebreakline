// 案内(E で何ができるか)と操作
function hqSlotKey() {
    if (hq.slot) {
        if (hq.slot.by === localPlayerId) hqDo('rem', 2);
        else {
            hqSnd('deny', hqSpotPos(2));
            lobbyDrinkToast(((remotePlayers[hq.slot.by] || {}).name || '別の管理者') + ' のキーカードが差さっています');
        }
    } else hqDo('ins', 2);
}

function hqHintNow() {
    const gh = galHint() || exdHint();
    if (gh) return gh;
    if (
        player.position.y < -6 &&
        ark &&
        gameMode === 'lobby' &&
        !pvp.isDown &&
        !hqBusy() &&
        !sec.paOpen &&
        !dn.modeE &&
        !isLoadoutScreenOpen()
    ) {
        const a = arkHint(player.position);
        if (a || arkAt(player.position)) return a;
    }
    const p = player.position;
    if (
        !hq.built ||
        gameMode !== 'lobby' ||
        pvp.isDown ||
        lobbySeat.active ||
        hqBusy() ||
        hq.arcOn ||
        sec.paOpen ||
        lobbyVendOpen ||
        dn.modeE ||
        isLoadoutScreenOpen() ||
        p.x < 22.5
    )
        return null;
    const cd = hqMyCard(),
        K = 'キーカード';
    if (lftIn(p)) {
        if (lft.moving) return null;
        if (elv.aim && elv.aim.op[0] === 'l') return null;
        if (lft.unlock <= 0) return { h: '<b>E</b> ' + K + 'をかざす', f: () => hqDo('tap', 6) };
        const f = lft.floor === 1 ? (localIsAdmin ? 0 : 2) : 1;
        return {
            h:
                '<b>E</b> ' +
                ['B1', '2階', '屋上'][f] +
                'へ' +
                (localIsAdmin ? '<small>(ほかの階はボタンで)</small>' : ''),
            f: () => lftBtn('go', f),
        };
    }
    if (
        p.x > 26 &&
        p.x < 27.9 &&
        Math.abs(p.z - 16.2) < 1.5 &&
        Math.abs(p.y - LF.y[p.y < -6 ? 0 : p.y > 8.6 ? 2 : 1]) < 1.5
    ) {
        const i = p.y < -6 ? 4 : p.y > 8.6 ? 5 : 3,
            f = i === 4 ? 0 : i === 5 ? 2 : 1;
        if (!lft.moving && lft.floor === f && lft.open > 0.3) return null;
        return { h: '<b>E</b> ' + K + 'をかざす<small>(エレベーター)</small>', f: () => hqDo('tap', i) };
    }
    if (p.y > 9 && p.y < 12 && p.z < 13.9 && p.z > 12.3 && Math.abs(p.x - 28.0) < 1.2 && hq.rd.o < 0.3)
        return { h: '<b>E</b> ' + K + 'をかざす', f: () => hqDo('tap', 7) };
    if (p.y < -6 && p.x > 81) return dpHint(p);
    if (p.y < -6) {
        if (Math.hypot(p.x - 46.4, p.z - 18.3) < 1.7) return { h: '<b>E</b> 照明のスイッチ', f: hqLightKey };
        return null;
    }
    if (
        secHere(p) &&
        !secInCtl(p) &&
        cd &&
        Math.abs(p.x - 26.08) < 1.7 &&
        Math.abs(p.z - SEC.dz) < 1.5 &&
        sec.open < 0.3
    )
        return { h: '<b>E</b> ' + K + 'をかざす', f: secCard };
    if (secInCtl(p) && p.z < -0.2 && p.x > 24 && p.x < 29.2) {
        if (!hq.slot) return { h: '<b>E</b> ' + K + 'を差す<small>(操作盤が動きます)</small>', f: hqSlotKey };
        if (hq.slot.by === localPlayerId && Math.abs(p.x - 25.65) < 0.55)
            return { h: '<b>E</b> ' + K + 'を抜く', f: hqSlotKey };
        if (localIsAdmin) return { h: '<b>E</b> 館内放送<small>(ほかのボタンは見て押す)</small>', f: secOpenPa };
        return null;
    }
    if (hqRoomAt(p))
        for (const a of hq.arc)
            if (p.x < 25.5 && Math.abs(p.z - a.z) < 0.85)
                return { h: '<b>E</b> 「' + a.g.name + '」で遊ぶ', f: () => arcOpen(a) };
    return null;
}

function hqEKey() {
    if (hq.eCd > 0) return true;
    const h = hqHintNow();
    if (!h) return false;
    h.f();
    return true;
}

function hqHintDraw() {
    const h = hqHintNow();
    let e = hq.el;
    if (!e) {
        if (!h) return;
        e = hq.el = document.createElement('div');
        e.id = 'hq-prompt';
        const fire = (x) => {
            x.preventDefault();
            x.stopPropagation();
            hqEKey();
        };
        e.addEventListener('click', fire);
        e.addEventListener('touchend', fire, { passive: false });
        for (const n of ['mousedown', 'touchstart', 'pointerdown'])
            e.addEventListener(n, (x) => x.stopPropagation(), { passive: true });
        document.body.appendChild(e);
    }
    const t = h ? h.h : '';
    if (e._h !== t) {
        e._h = t;
        e.innerHTML = t;
        e.style.display = t ? 'block' : 'none';
    }
}

// 部屋の人への知らせ
function hqRemote(d) {
    if (!hq.built || gameMode !== 'lobby') return;
    const a = String(d.hq || '').split(','),
        r = remotePlayers[d.from],
        ad = isPlayerAdmin(d.from),
        n = (i) => parseInt(a[i], 10);
    if (HQ_ACT[a[0]]) {
        const s = n(1),
            ok =
                a[2] === '1' &&
                (s >= 8
                    ? dpRemoteOk(d.from, s, ad)
                    : ad || s === 0 || (a[0] === 'tap' && isPlayerMod(d.from) && hqModOk(s, n(4))));
        if (!HQ_SPOT[s] || !r || !r.mesh) return;
        hqActAdd(
            r.mesh,
            d.from,
            a[0],
            s,
            ok,
            ad ? 1 : isPlayerMod(d.from) ? 3 : 2,
            LF.y[n(4)] !== undefined ? n(4) : -1
        );
    } else if (a[0] === 'lf') {
        if (
            ['open', 'close', 'go'].indexOf(a[1]) < 0 ||
            LF.y[n(2)] === undefined ||
            (a[1] === 'go' && !ad && !(isPlayerMod(d.from) && n(2) !== 0))
        )
            return;
        if (!lft.moving && LF.y[n(3)] !== undefined && n(3) !== lft.floor && !lftIn(player.position)) hqLftAt(n(3));
        lftPress(a[1], n(2));
    } else if (a[0] === 'g3') galRemote(a);
    else if (a[0] === 'ex') exdShake();
    else if (a[0] === 'cm') cmrRemote(d.from, a);
    else if (a[0] === 'od' || a[0] === 'sc' || a[0] === 'gr') crwRemote(d.from, a);
    else if (a[0] === 'ak') ad && arkSet(a[1], n(2) ? 1 : 0);
    else if (a[0] === 'lt') lbaFrom(d.from) && hqLightSet(n(1) === 1, !hq.inDeep);
    else if (a[0] === 'hi') {
        if (hq.hiGot) return;
        hq.hiGot = true;
        if (!lft.moving && LF.y[n(1)] !== undefined && !lftIn(player.position)) hqLftAt(n(1));
        hqLightSet(n(2) === 1, !hq.inDeep);
        if (a[3] && isPlayerAdmin(a[3]) && remotePlayers[a[3]] && !hq.slot) hq.slot = { by: a[3], t: 0 };
        dpHi(n(4), n(5), d.from);
        arkHi(n(6), n(7));
        cmrHi(a);
    }
}

function hqLftAt(f) {
    lft.floor = lft.to = f;
    lft.y = LF.y[f];
    lft.open = 0;
    lft.want = 0;
    lft.go = null;
}

function hqGreet(delta) {
    // 後から近くに来た人へ、今の様子(かごの階・照明・差さっているカード)を1回だけ伝える。伝えるのは番号がいちばん若い人
    hq.hiT -= delta;
    if (hq.hiT > 0) return;
    hq.hiT = 1.2;
    const near = (q) => (q.x > 15 && q.y > 4.6) || q.y < -6,
        me = near(player.position);
    if (!me) {
        hq.seen = {};
        hq.hiGot = false;
        return;
    }
    let say = false,
        low = true;
    const now = {};
    for (const id in remotePlayers) {
        const m = remotePlayers[id] && remotePlayers[id].mesh;
        if (!m || remotePlayers[id].remoteGameMode !== 'lobby' || !near(m.position)) continue;
        now[id] = 1;
        if (!hq.seen[id]) say = true;
        else if (id < localPlayerId) low = false;
    }
    const had = hq.meT || 0;
    hq.meT = performance.now();
    if (say && low && had && hq.meT - had < 3000 && !hqBusy())
        broadcastEvent('hq', null, {
            hq: [
                'hi',
                lft.moving ? lft.to : lft.floor,
                hq.lt.on,
                hq.slot ? hq.slot.by : '',
                dp.lift.moving ? dp.lift.to : dp.lift.at,
                dp.door.want,
                ark.rack.want,
                ark.lift.moving ? ark.lift.to : ark.lift.at,
            ]
                .concat(cmrHiOut())
                .join(','),
        });
    hq.seen = now;
}

// 毎フレーム
function hqSetDeep(on) {
    if (hq.inDeep === on) return;
    hq.inDeep = on;
    if (on) {
        hq.dim = { h: hemi.intensity, s: sun.intensity, lh: hemi.intensity, ls: sun.intensity };
    } else {
        const d = hq.dim;
        hq.dim = null;
        if (d && hemi.intensity === d.lh && sun.intensity === d.ls) {
            hemi.intensity = d.h;
            sun.intensity = d.s;
        }
        if (hq.deep) hqBayTick();
    }
}

function updateHq(delta) {
    if (!hq.built) return;
    armTick(delta);
    hq.t += delta;
    if (gameMode !== 'lobby') {
        hqSetDeep(false);
        if (hq.arcOn) arcClose();
        if (hq.acts.length) {
            hq.acts.forEach(hqActEnd);
            hq.acts = [];
        }
        if (hq.slot && hq.slot.by === localPlayerId) hq.slot = null;
        if (hq.el && hq.el._h) {
            hq.el._h = '';
            hq.el.style.display = 'none';
        }
        return;
    }
    const p = player.position,
        ride = lftIn(p),
        room = hqRoomAt(p),
        here = secHere(p),
        top = p.y > 8.6;
    hq.eCd = Math.max(0, (hq.eCd || 0) - delta);
    lftTick(delta);
    hqActsTick(delta);
    if (hq.arcOn) {
        state.moveForward = 0;
        state.moveRight = 0;
        if (!room) arcClose();
    }
    const deep = p.y < 3.5 && (p.y < -6 || ride);
    if (deep) hqBuildDeep();
    hqSetDeep(deep);
    dpTick(delta);
    arkTick(delta);
    const dr = (d, near, w, set) => {
        if (near && d.hold < 0.5) {
            if (d.o < 0.05 && d.hold <= 0) hqSnd('slide', w);
            d.hold = Math.max(d.hold, 0.5);
        } else if (d.hold > 0.5 && d.o < 0.02) hqSnd('slide', w);
        d.hold = Math.max(0, d.hold - delta);
        d.o = Math.max(0, Math.min(1, d.o + ((d.hold > 0 ? 1 : -1) * delta) / 0.45));
        set(d.o * d.o * (3 - 2 * d.o));
    };
    const nearD = (y, x) => {
        const f = (q, only) =>
            Math.abs(q.y - y) < 1.4 && Math.abs(q.x - x) < 1.3 && Math.abs(q.z - 14) < 1.5 && (!only || q.z > 14.0);
        if (f(p, y > 8)) return true;
        for (const id in remotePlayers) {
            const m = remotePlayers[id] && remotePlayers[id].mesh;
            if (m && m.visible && f(m.position, y > 8)) return true;
        }
        return false;
    };
    dr(hq.door, nearD(HQ.Y, 28.4), { x: 28.4, y: HQ.Y, z: 14 }, (o) => {
        hq.door.p[0].position.x = 28.4 - o * 0.68;
        hq.door.p[1].position.x = 28.4 + o * 0.68;
    });
    dr(hq.rd, nearD(LF.y[2], 27.85), { x: 27.85, y: 10, z: 14 }, (o) => {
        hq.rd.p.position.x = HQ.rx0 - o * 1.25;
    });
    if (hq.rd.hold > 0 && hq.rd.o > 0.5 && Math.abs(p.z - 13.95) < 0.6 && Math.abs(p.x - 27.85) < 0.7 && top)
        hq.rd.hold = Math.max(hq.rd.hold, 0.4);
    // 描く物を選ぶ
    const inTop = top && p.x > 25 && p.z > 9,
        ctl = secInCtl(p);
    hq.room.visible = room || (ctl && (hq.door.o > 0.01 || p.z > 11)) || (ride && Math.abs(lft.y - HQ.Y) < 3.4);
    hq.top.visible = (top && (p.z > 13.9 || hq.rd.o > 0.01 || ride)) || (ride && lft.y > 7);
    hq.shaft.visible = ride;
    lft.cab.visible = room || inTop || deep || ride;
    for (const q of hq.door.p) q.visible = ctl || room;
    hq.rd.p.visible = top && p.x > 15;
    if (hq.deep) hq.deep.visible = deep && (p.y < -6 || lft.y < -8) && p.y > HQ.by - 1.5;
    if (room && hq.door.o > 0.01) sec.group.visible = true;
    if (p.y < -6 && !ride) {
        const c = arkAt(p) ? arkCeil(p) : p.x > 81.8 ? dpCeil(p) : p.x < HQ.bx ? HQ.by + 1.15 : HQ.by + 5.5;
        if (p.y > c) {
            p.y = c;
            state.velocityY = Math.min(0, state.velocityY);
        }
    } else if (top && p.z > 14 && p.x > 26 && p.y > 10.95) {
        p.y = 10.95;
        state.velocityY = Math.min(0, state.velocityY);
    }
    if (room) arcTick(delta);
    if (hq.deep) {
        hqLightTick(delta);
        hqBayTick();
        if (deep && hq.dim) {
            const f = ride
                    ? 0.75
                    : arkAt(p)
                      ? arkLit(p)
                      : p.x > HQ.bx1
                        ? dpLit(p)
                        : p.x < HQ.bx - 1
                          ? 0.6
                          : 0.26 +
                            0.74 * (hq.bank[Math.max(0, Math.min(5, Math.floor((p.x - HQ.bx) / 6)))] || { v: 0 }).v,
                D = hq.dim,
                k = Math.min(1, delta * 6);
            hemi.intensity = D.lh = D.lh + (D.h * f - D.lh) * k;
            sun.intensity = D.ls = D.ls + (D.s * f - D.ls) * k;
        }
    }

    // 読み取り機のランプ
    hq.led.forEach((l, i) => {
        if (!l) return;
        l.t = Math.max(0, l.t - delta);
        if (!l.t) l.v = 0;
        const idle = i === 2 ? (hq.slot ? 0x30ff6a : 0xff3a3a) : i === 6 && lft.unlock > 0 ? 0x30ff6a : 0x2f8bff;
        l.m.color.setHex(l.v > 0 ? 0x30ff6a : l.v < 0 ? (Math.sin(hq.t * 30) > 0 ? 0x3a0505 : 0xff2a2a) : idle);
    });

    // 差したカード: 差した人が離れたら手元へ戻る
    const S = hq.slot;
    if (S) {
        const mine = S.by === localPlayerId,
            e = mine ? null : remotePlayers[S.by],
            q = mine ? p : e && e.mesh && e.remoteGameMode === 'lobby' ? e.mesh.position : null,
            ok =
                q &&
                q.y > 4.6 &&
                q.y < 9 &&
                (q.x > 25.6 || (q.x > 22.4 && q.z < 8.6)) &&
                (mine ? localIsAdmin : isPlayerAdmin(S.by));
        S.t = ok ? 0 : S.t + delta;
        if (S.t > (mine ? 0.3 : 3)) {
            hq.slot = null;
            if (mine) lobbyDrinkToast('操作盤のキーカードを手元に戻しました');
        }
    }
    hq.slotCard.visible = !!hq.slot;
    if (sec.paOpen && !hq.slot && !arkPaOk()) secClosePa();
    if ((room || ctl) && !hqPass()) {
        if (hq.arcOn) arcClose();
        p.set(24.8, SEC.y, 10);
    }

    // B1に、管理者でない人だけが残ったら2階へ送る(エレベーターを動かせないので)
    if (deep && !localIsAdmin && !lft.moving) {
        let ad = false;
        for (const id in remotePlayers) {
            const m = remotePlayers[id] && remotePlayers[id].mesh;
            if (m && m.position.y < 3 && isPlayerAdmin(id) && (m.position.x > 22 || m.position.y < -46)) ad = true;
        }
        hq.alone = ad ? 0 : hq.alone + delta;
        if (hq.alone > 10) {
            hq.alone = 0;
            p.set(20.5, SEC.y, 10);
            state.velocityY = 0;
            lobbyDrinkToast('管理者がいなくなったので、2階へ戻りました');
        }
    } else hq.alone = 0;
    if (p.y < -30.5 && p.x < 81.5 && !arkAt(p)) {
        p.y = HQ.by;
        state.velocityY = 0;
    }

    // 誰もいなくなって20秒たったら、照明は消えている状態に戻す
    if (hq.lt.on) {
        let any = deep;
        for (const id in remotePlayers) {
            const m = remotePlayers[id] && remotePlayers[id].mesh;
            if (m && m.position.y < -6) any = true;
        }
        hq.lone = any ? 0 : hq.lone + delta;
        if (hq.lone > 20) {
            hq.lone = 0;
            hqLightSet(false, true);
        }
    }
    hqGreet(delta);
    hqHintDraw();
}

function hqCullDeep() {
    // B1にいる間は、上のロビーを丸ごと描かない(描き終わったら元に戻る)
    for (const o of lobbyGroup.children) if (o.visible && !o.userData.hqKeep && o.position.y > -6) hgrCullHide(o);
    hgrCullHide(lft.cab.visible && !lftIn(player.position) && player.position.x > 40 ? lft.cab : _hqNone);
}
const _hqNone = { visible: false };
