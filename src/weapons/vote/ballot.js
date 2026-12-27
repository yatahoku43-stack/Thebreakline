// ============================================================
// 武器投票(接頭辞 wv*)。開催・締め切り・結果発表は、本物の管理者が管理者パネルの「イベント」でする
//   状態: 共通の置き場の rooms/_global/ghosts/wvote = { on, res, r:回の名前, w:{武器:true} }(書けるのは本物の管理者だけ)
//   票:   wv/<回>/v/<UID> = 武器、wv/<回>/c/<武器> = 合計。自分の票と合計を同時に書き、ルールが「1人1票で、増減が合っているか」を確かめる
//   候補を足す時は、VT_NAMES・VT_WEAPONS・WV_INFO に1行ずつ
// ============================================================
const WV_PATH = 'rooms/_global/ghosts/wvote';
const WV_INFO = {
    kar98k: {
        cat: 'プライマリ',
        tag: '一発で決める。',
        desc: '1発ずつ手でボルトを引く、木の銃です。のぞくと、遠くまでまっすぐ飛びます。弾はクリップで5発まとめて込めます。',
        st: [
            ['ダメージ', '胴75 / 頭100'],
            ['連射', '1.15秒に1発'],
            ['弾数', '5発'],
        ],
        s: 1.05,
    },
    hmg: {
        cat: 'プライマリ',
        tag: '撃つほど、当たる。',
        desc: '撃ち始めは散り、撃ち続けるほどまとまります。しゃがめば最初からまとまります。重いので足は遅くなり、離れるほど威力が下がります。',
        st: [
            ['ダメージ', '胴11 / 頭14'],
            ['連射', '1秒に12.5発'],
            ['弾数', '100発(予備100)'],
        ],
        s: 1.0,
    },
    nailgun: {
        cat: 'セカンダリ',
        tag: '外れた弾が、罠になる。',
        desc: '壁や床に刺さった釘は8秒残ります。踏んだ相手に10ダメージを与え、少しの間、足を遅くします。',
        st: [
            ['ダメージ', '胴10 / 頭13'],
            ['連射', '1秒に8発'],
            ['弾数', '24発(予備72)'],
        ],
        s: 1.55,
    },
    boomerang: {
        cat: 'ユーティリティ',
        tag: '背中に、気をつけろ。',
        desc: '投げた後も、見ている方へ曲がります。受け取ればすぐに次を投げられます。続けて投げられるのは3回までです。壁に当たると落ちるので、拾いに行きます。',
        st: [
            ['ダメージ', '行き25 / 帰り35'],
            ['届く距離', '18m'],
            ['回数', '3回(8秒で1回戻る)'],
        ],
        s: 1.35,
    },
};
const WVB = {
    x: 0,
    z: 1.2,
    built: false,
    shown: false,
    g: null,
    tex: null,
    ctx: null,
    items: [],
    cells: null,
    near: false,
    open: false,
    el: null,
    pr: null,
    t: 0,
    key: '',
};
function wvLive() {
    return wv.on || !!wv.res;
}
function wvTotal() {
    let n = 0;
    if (wv.c) for (const k of VT_LIST) n += wv.c[k] || 0;
    return n;
}
function wvPct(k) {
    const n = wvTotal();
    return n ? Math.round(((wv.c[k] || 0) / n) * 100) : 0;
}
function wvTop() {
    let b = null;
    if (wv.c) for (const k of VT_LIST) if ((wv.c[k] || 0) > 0 && (!b || wv.c[k] > wv.c[b])) b = k;
    return b && VT_LIST.filter((k) => wv.c[k] === wv.c[b]).length === 1 ? b : null;
}
function wvShowNum() {
    return !!wv.res || !!wv.mine;
} // 票の割合は、自分が投票した後か、結果発表の時だけ見せる
function wvApply(v) {
    v = v || {};
    const on = v.on === true,
        res = !on && v.res === true,
        r = /^[a-z0-9]{1,16}$/.test(v.r) ? v.r : '',
        ch = on !== wv.on || res !== !!wv.res || r !== wv.r;
    if (!ch) return;
    const was = wv.on;
    if (r !== wv.r) {
        wv.mine = '';
        wv.c = null;
    }
    wv.on = on;
    wv.res = res ? 1 : '';
    wv.r = r;
    if (on !== was) chtSync(true);
    if (wvLive() && r) wvFetch(true);
    else if (WVB.open) wvClose();
    wvRefresh();
    if (adminState.open && !isAdminPanelTyping()) renderAdminPanel();
    if (
        wvLive() &&
        !was &&
        gameMode === 'lobby' &&
        LOBBY_HANGAR &&
        Math.hypot(player.position.x - NLT.spawnX, player.position.z - NLT.spawnZ) < 0.6 &&
        Math.abs(state.yaw - nlYaw(Math.PI)) < 0.02
    )
        state.yaw = Math.PI; // 出てきたばかりなら、掲示板の方を向かせる
    if (on && wv.told !== r && gameMode === 'lobby' && !duel.active) {
        wv.told = r;
        lobbyDrinkToast('武器投票を開催中です。ロビーの中央の掲示板で投票できます');
    }
}
function wvWatch() {
    // 読み方はチートランブルの開催(chtWatch)と同じ
    if (fullyOffline || (fbDb && fbDb.isBotLocalDb)) return;
    if (fsv.cur === 0) {
        if (wv.ref) return;
        try {
            wv.ref = fsvDb(0).ref(WV_PATH);
            wv.ref.on(
                'value',
                (s) => wvApply(s.val()),
                () => {
                    wv.ref = null;
                }
            );
        } catch (e) {
            wv.ref = null;
        }
        return;
    }
    if (wv.ref) {
        try {
            wv.ref.off();
        } catch (e) {}
        wv.ref = null;
    }
    if (Date.now() - wv.last < 20000) return;
    wv.last = Date.now();
    fsvRest(0, WV_PATH)
        .then(wvApply)
        .catch(() => {});
}
function wvFetch(mine) {
    // 合計(と、最初の1回だけ自分の票)を読む
    const r = wv.r;
    if (!r || fullyOffline) return Promise.resolve();
    wv.t = Date.now();
    const a = [
        fsvRest(0, 'wv/' + r + '/c').then((c) => {
            if (wv.r === r) {
                wv.c = {};
                for (const k of VT_LIST) wv.c[k] = Math.max(0, Number(c && c[k]) || 0);
            }
        }),
    ];
    if (mine)
        a.push(
            fsvAuth(0)
                .then(() => fsvRest(0, 'wv/' + r + '/v/' + hubUid()))
                .then((k) => {
                    if (wv.r === r) wv.mine = VT_LIST.includes(k) ? k : '';
                })
        );
    return Promise.all(a).then(wvRefresh, () => {});
}
function wvVote(k) {
    if (!wv.on || !VT_LIST.includes(k) || wv.busy || k === wv.mine) return;
    if (fullyOffline || !fbAuthUid) {
        wv.msg = 'オンラインにつながっていません';
        wvRender();
        return;
    }
    const r = wv.r,
        old = wv.mine;
    wv.busy = true;
    wv.msg = '';
    wvRender();
    fsvAuth(0)
        .then(() => {
            const inc = firebase.database.ServerValue.increment,
                u = { ['v/' + hubUid()]: k, ['c/' + k]: inc(1) };
            if (old) u['c/' + old] = inc(-1);
            return hubDb()
                .ref('wv/' + r)
                .update(u);
        })
        .then(
            () => {
                wv.mine = k;
                if (wv.c) {
                    wv.c[k] = (wv.c[k] || 0) + 1;
                    if (old) wv.c[old] = Math.max(0, (wv.c[old] || 0) - 1);
                }
                playSfx('confirm_dialog');
                return wvFetch(false);
            },
            (e) => {
                wv.msg = /permission/i.test(String(e && (e.code || e.message)))
                    ? '投票できませんでした(締め切られたか、サーバーの設定待ちです)'
                    : '投票できませんでした。少し待ってから、もう一度押してください';
                return wvFetch(true);
            }
        )
        .then(() => {
            wv.busy = false;
            wvRefresh();
        });
}
// ---------- 管理者パネル ----------
function wvPanelHtml(act) {
    const s = wv.on ? '開催中' : wv.res ? '結果を発表中' : wv.r ? '締め切り済み' : 'まだ開催していません',
        n = wvTotal();
    let h =
        '<div class="ap-hint">「武器投票」: 次に入れる武器を、みんなに選んでもらいます(' +
        s +
        ')。開催すると、ロビーの中央に掲示板が出て、候補の武器を射撃場とボット戦で使えます。対人の試合では使えません。管理者は、開催していなくても射撃場とボット戦で使えます。</div>';
    if (wv.pmsg) h += '<div class="ap-empty">' + adminEsc(wv.pmsg) + '</div>';
    if (wv.r)
        h +=
            '<div class="ap-empty">' +
            (wv.c
                ? VT_LIST.map((k) => VT_NAMES[k] + ' ' + (wv.c[k] || 0) + '票').join(' / ') + '(合計 ' + n + '票)'
                : '票は、まだ読んでいません') +
            '</div>' +
            act('wv-read', '', '今の票を読む', 'wide');
    if (wv.on)
        h +=
            act('wv-set', 'close', '投票を締め切る', 'wide red') +
            act('wv-set', 'res', '締め切って、結果を発表する', 'wide gold');
    else {
        if (wv.r)
            h += wv.res
                ? act('wv-set', 'close', '結果の発表を終える', 'wide red')
                : act('wv-set', 'res', '結果を発表する', 'wide gold') +
                  act('wv-set', 'open', '同じ回の投票を再開する', 'wide');
        h += act(
            'wv-set',
            'new',
            wv.r ? '新しい回を開催する(票は0から)' : '武器投票を開催する',
            'wide' + (wv.r ? '' : ' gold')
        );
    }
    return h;
}
function wvPanelAction(a, id) {
    if (!adminReal()) return;
    if (fullyOffline || !fbAuthUid) {
        wv.pmsg = 'オンラインにつながっていません';
        return;
    }
    if (a === 'wv-read') {
        wv.pmsg = '読んでいます…';
        wvFetch(false).then(() => {
            wv.pmsg = '';
            if (adminState.open) renderAdminPanel();
        });
        return;
    }
    if (a !== 'wv-set') return;
    if (id === 'new' && wv.r && wv.armNew !== wv.r) {
        wv.armNew = wv.r;
        wv.pmsg = 'もう一度押すと、新しい回を始めます(前の回の票は残りますが、画面には出なくなります)';
        return;
    }
    wv.armNew = '';
    const v = {
        on: id === 'new' || id === 'open',
        res: id === 'res',
        r: id === 'new' ? 'r' + Date.now().toString(36) : wv.r,
        w: {},
        t: Date.now(),
    };
    if (!v.r) return;
    for (const k of VT_LIST) v.w[k] = true;
    wv.pmsg = '保存しています…';
    fsvAuth(0)
        .then(() => hubDb().ref(WV_PATH).set(v))
        .then(
            () => {
                wv.pmsg = '';
                wvApply(v);
                adminLogPush(
                    '武器投票: ' + { new: '新しい回を開催', open: '再開', close: '締め切り', res: '結果発表' }[id]
                );
            },
            (e) => {
                wv.pmsg = /permission/i.test(String(e && (e.code || e.message)))
                    ? 'サーバーに断られました(管理者のアカウントでログインしてください)'
                    : '保存できませんでした';
                showAdminToast(wv.pmsg, '武器投票');
            }
        )
        .then(() => {
            if (adminState.open) renderAdminPanel();
        });
}
// ---------- 投票の画面 ----------
function wvEnsureUi() {
    const B = WVB;
    if (B.el) return;
    const el = (B.el = document.createElement('div'));
    el.id = 'wv-overlay';
    el.innerHTML =
        '<div id="wv-win"><div class="wv-head"><div><b>新武器投票</b><span class="wv-sub"></span></div><button type="button" class="wv-x">閉じる</button></div><div class="wv-cards"></div><div class="wv-foot"></div></div>';
    for (const n of ['mousedown', 'touchstart', 'touchmove', 'pointerdown', 'wheel'])
        el.addEventListener(n, (e) => e.stopPropagation(), { passive: true });
    el.addEventListener('click', (e) => {
        e.stopPropagation();
        const b = e.target.closest('[data-wv]');
        if (b) wvVote(b.dataset.wv);
        else if (e.target === el || e.target.closest('.wv-x')) wvClose();
    });
    document.body.appendChild(el);
    const pr = (B.pr = document.createElement('div'));
    pr.id = 'wv-prompt';
    const go = (e) => {
        e.preventDefault();
        e.stopPropagation();
        wvOpen();
    };
    pr.addEventListener('click', go);
    pr.addEventListener('touchend', go, { passive: false });
    pr.addEventListener('mousedown', (e) => e.stopPropagation());
    document.body.appendChild(pr);
}
function wvOpen() {
    if (!wvLive() || gameMode !== 'lobby') return;
    wvEnsureUi();
    WVB.open = true;
    wv.msg = '';
    wvRender();
    WVB.el.classList.add('active');
    blExitLock();
    if (Date.now() - wv.t > 8000) wvFetch(!wv.mine);
}
function wvClose() {
    WVB.open = false;
    if (WVB.el) WVB.el.classList.remove('active');
}
function wvRender() {
    const B = WVB;
    if (!B.open || !B.el) return;
    const num = wvShowNum(),
        top = wv.res ? wvTop() : null,
        q = (s) => B.el.querySelector(s);
    q('.wv-sub').textContent = wv.res
        ? '投票は終わりました。ご協力ありがとうございました'
        : 'ゲームに入れてほしい武器を、1つ選んでください';
    q('.wv-cards').innerHTML = VT_LIST.map((k) => {
        const I = WV_INFO[k],
            me = wv.mine === k,
            src = weaponPhotoIcons[k];
        return (
            '<div class="wv-card' +
            (me ? ' me' : '') +
            (top === k ? ' top' : '') +
            '">' +
            (top === k ? '<em>1位</em>' : me ? '<em>あなたの一票</em>' : '') +
            '<div class="wv-ph">' +
            (src ? '<img alt="" src="' + src + '">' : weaponIconSvg(k, 'wv-ic')) +
            '</div><small>' +
            I.cat +
            '</small><h3>' +
            VT_NAMES[k] +
            '</h3><p class="wv-tag">' +
            I.tag +
            '</p><p>' +
            I.desc +
            '</p><dl>' +
            I.st.map((s) => '<dt>' + s[0] + '</dt><dd>' + s[1] + '</dd>').join('') +
            '</dl>' +
            (num ? '<div class="wv-bar"><i style="width:' + wvPct(k) + '%"></i><b>' + wvPct(k) + '%</b></div>' : '') +
            (wv.on
                ? '<button type="button" data-wv="' +
                  k +
                  '"' +
                  (me || wv.busy ? ' disabled' : '') +
                  '>' +
                  (me ? '投票済み' : wv.mine ? 'これに変える' : 'これに投票する') +
                  '</button>'
                : '') +
            '</div>'
        );
    }).join('');
    q('.wv-foot').textContent =
        wv.msg ||
        (wv.on
            ? '候補の武器は、射撃場とボット戦で試せます(ロードアウトで選べます)。票は、締め切りまで何度でも変えられます。'
            : '合計 ' + wvTotal() + '票');
    q('.wv-foot').classList.toggle('err', !!wv.msg);
}
// ---------- ロビー中央の掲示板 ----------
function wvBuild() {
    const B = WVB;
    if (B.built) return;
    B.built = true;
    const g = (B.g = new THREE.Group());
    g.position.set(B.x, 0, B.z);
    g.visible = false;
    const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.2 }, o)),
        dark = M(0x1b2028),
        steel = M(0x3a424e, { roughness: 0.4, metalness: 0.45 }),
        glow = new THREE.MeshBasicMaterial({ color: 0x46e8dc });
    const add = (geo, m, x, y, z, sh) => {
            const o = new THREE.Mesh(geo, m);
            o.position.set(x, y, z);
            o.castShadow = !!sh;
            o.receiveShadow = true;
            g.add(o);
            return o;
        },
        W = 8.6,
        H = 3.3,
        cy = 3.95;
    add(new THREE.BoxGeometry(W + 0.3, H + 0.3, 0.24), dark, 0, cy, 0, true);
    for (const y of [cy + H / 2 + 0.17, cy - H / 2 - 0.17])
        add(new THREE.BoxGeometry(W + 0.3, 0.035, 0.26), glow, 0, y, 0);
    for (const x of [-W / 2 + 0.35, W / 2 - 0.35]) {
        add(new THREE.BoxGeometry(0.26, 5.7, 0.26), steel, x, 2.85, -0.2, true);
        add(new THREE.BoxGeometry(0.9, 0.12, 1.3), steel, x, 0.06, -0.1, true);
    }
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 786;
    B.ctx = c.getContext('2d', { alpha: false });
    const t = (B.tex = new THREE.CanvasTexture(c));
    t.anisotropy = 8;
    t.generateMipmaps = true;
    for (const s of [1, -1]) {
        const p = new THREE.Mesh(
            new THREE.PlaneGeometry(W, H),
            new THREE.MeshBasicMaterial({ map: t, toneMapped: false, fog: false })
        );
        p.position.set(0, cy, s * 0.125);
        if (s < 0) p.rotation.y = Math.PI;
        g.add(p);
    }
    VT_LIST.forEach((k, i) => {
        const x = wvX(i),
            z = 1.55;
        add(new THREE.CylinderGeometry(0.62, 0.72, 0.8, 28), dark, x, 0.4, z, true);
        add(new THREE.CylinderGeometry(0.66, 0.66, 0.05, 28), steel, x, 0.82, z);
        const ring = add(new THREE.TorusGeometry(0.6, 0.018, 8, 40), glow, x, 0.85, z);
        ring.rotation.x = Math.PI / 2;
        const spin = new THREE.Group();
        spin.position.set(x, 1.46, z);
        g.add(spin);
        const w = WEAPON_REGISTRY[k].buildModel(),
            hold = new THREE.Group();
        w.position.set(0, 0, 0);
        hold.add(w);
        hold.updateMatrixWorld(true);
        const b = new THREE.Box3(),
            q = new THREE.Box3();
        w.traverse((o) => {
            if (o.isSprite || o.isPoints) o.visible = false;
            o.castShadow = false;
            let v = true;
            for (let p = o; p; p = p.parent) if (!p.visible) v = false;
            if (o.isMesh && !o.isInstancedMesh && v && o.geometry) {
                if (o.geometry.userData.wltParts) {
                    wltBox(b, o);
                    return;
                }
                o.geometry.computeBoundingBox();
                b.union(q.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
            }
        });
        const s = b.getSize(new THREE.Vector3()),
            m = b.getCenter(new THREE.Vector3()),
            f = 1.42 / Math.max(s.x, s.y, s.z);
        w.position.copy(m).negate();
        hold.scale.setScalar(k === 'boomerang' ? f * 0.62 : k === 'nailgun' ? f * 0.7 : f);
        hold.rotation.z = k === 'kar98k' || k === 'hmg' ? 0.1 : 0;
        spin.add(hold);
        B.items.push(spin);
    });
    lobbyGroup.add(g);
}
function wvX(i) {
    return (i - (VT_LIST.length - 1) / 2) * 2.05;
} // 正面(+Z側)から見て、左から並ぶ順
function wvPaint() {
    // 掲示板の絵。変わった時だけ描き直す
    const B = WVB,
        x = B.ctx;
    if (!x) return;
    const num = wvShowNum() && wv.c,
        key = [wv.on, wv.res, wv.mine, num ? VT_LIST.map((k) => wvPct(k)).join() : ''].join('|');
    if (key === B.key) return;
    B.key = key;
    const W = 2048,
        H = 786,
        F = '"Hiragino Sans","Noto Sans JP",system-ui,sans-serif',
        T = (s, px, w, c, X, Y, a) => {
            x.font = w + ' ' + px + 'px ' + F;
            x.fillStyle = c;
            x.textAlign = a || 'center';
            x.textBaseline = 'alphabetic';
            x.fillText(s, X, Y);
        },
        top = wv.res ? wvTop() : null;
    x.fillStyle = '#0d1219';
    x.fillRect(0, 0, W, H);
    x.fillStyle = '#131b26';
    x.fillRect(0, 0, W, 236);
    x.fillStyle = '#46e8dc';
    x.fillRect(0, 236, W, 6);
    x.fillStyle = 'rgba(70,232,220,.07)';
    for (let i = -4; i < 30; i++) {
        x.beginPath();
        x.moveTo(i * 80, 236);
        x.lineTo(i * 80 + 40, 236);
        x.lineTo(i * 80 + 130, 0);
        x.lineTo(i * 80 + 90, 0);
        x.fill();
    }
    T(wv.res ? '新武器投票 結果発表' : '新武器投票', 118, 900, '#ffffff', W / 2, 132);
    T(
        wv.res ? 'ご協力ありがとうございました' : '次に入る武器を、あなたが選ぶ。射撃場とボット戦で試せます',
        46,
        700,
        '#8fe9e2',
        W / 2,
        206
    );
    const cw = (W / 8.6) * 2.05;
    VT_LIST.forEach((k, i) => {
        const X = W / 2 + (i - (VT_LIST.length - 1) / 2) * cw,
            w = cw - 28,
            L = X - w / 2,
            me = wv.mine === k,
            first = top === k;
        x.fillStyle = first ? '#3a2c0a' : me ? '#0f3336' : '#18212d';
        x.fillRect(L, 268, w, 488);
        x.fillStyle = first ? '#ffcf5a' : me ? '#46e8dc' : '#33445a';
        x.fillRect(L, 268, w, 8);
        T(WV_INFO[k].cat, 36, 700, '#8ea2bb', X, 334);
        let px = 66;
        const nm = VT_NAMES[k];
        x.font = '900 ' + px + 'px ' + F;
        while (x.measureText(nm).width > w - 30 && px > 30) {
            px -= 2;
            x.font = '900 ' + px + 'px ' + F;
        }
        T(nm, px, 900, '#ffffff', X, 420);
        let tp = 40;
        x.font = '700 ' + tp + 'px ' + F;
        while (x.measureText(WV_INFO[k].tag).width > w - 24 && tp > 24) {
            tp -= 2;
            x.font = '700 ' + tp + 'px ' + F;
        }
        T(WV_INFO[k].tag, tp, 700, '#ffc978', X, 490);
        if (num) {
            const p = wvPct(k);
            x.fillStyle = '#0a0f15';
            x.fillRect(L + 28, 540, w - 56, 58);
            x.fillStyle = first ? '#ffcf5a' : '#46e8dc';
            x.fillRect(L + 28, 540, ((w - 56) * p) / 100, 58);
            T(p + '%', 72, 900, '#ffffff', X, 684);
            if (first) T('1位', 40, 900, '#ffcf5a', X, 738);
            else if (me) T('あなたの一票', 34, 800, '#46e8dc', X, 738);
        } else T('?', 150, 900, '#4a6384', X, 680);
    });
    B.tex.needsUpdate = true;
}
function wvCells(on) {
    // 当たり: 床の表の、掲示板の足と台の所を壁にする。片付ける時は元に戻す
    const F = lobbyHF,
        B = WVB;
    if (!F.ready || !F.data) return;
    if (!on) {
        if (B.cells) for (const [d, i, v] of B.cells) d[i] = v;
        B.cells = null;
        return;
    }
    if (B.cells) return;
    B.cells = [];
    const put = (x0, z0, x1, z1, round) => {
        for (let j = Math.floor((z0 - F.z0) / F.res); j <= Math.floor((z1 - F.z0) / F.res); j++)
            for (let i = Math.floor((x0 - F.x0) / F.res); i <= Math.floor((x1 - F.x0) / F.res); i++) {
                const X = F.x0 + (i + 0.5) * F.res,
                    Z = F.z0 + (j + 0.5) * F.res;
                if (round && Math.hypot(X - (x0 + x1) / 2, Z - (z0 + z1) / 2) > round) continue;
                const n = j * F.w + i;
                if (F.data[n] === 254) continue;
                B.cells.push([F.data, n, F.data[n]]);
                F.data[n] = 254;
            }
    };
    VT_LIST.forEach((k, i) => {
        const x = B.x + wvX(i),
            z = B.z + 1.55;
        put(x - 0.7, z - 0.7, x + 0.7, z + 0.7, 0.72);
    });
    for (const x of [-3.95, 3.95]) put(B.x + x - 0.3, B.z - 0.5, B.x + x + 0.3, B.z + 0.3);
    if (
        gameMode === 'lobby' &&
        Math.abs(player.position.x - B.x) < 5 &&
        player.position.z > B.z - 1.2 &&
        player.position.z < B.z + 2.8 &&
        player.position.y < 3
    )
        player.position.z = B.z + 4; // 中に立っていた人は、前へ出す
}
function wvRefresh() {
    wvRender();
    if (WVB.built) wvPaint();
}
function updateWv(delta) {
    const B = WVB,
        lobby = gameMode === 'lobby',
        want = lobby && wvLive() && LOBBY_HANGAR && lobbyHF.ready;
    if (want !== B.shown) {
        if (want) {
            wvBuild();
            wvEnsureUi();
            wvPaint();
        }
        B.shown = want;
        if (B.g) B.g.visible = want;
        wvCells(want);
        if (!want) {
            B.near = false;
            if (B.pr) B.pr.style.display = 'none';
            if (B.open) wvClose();
        }
    }
    if (!want) return;
    const dx = player.position.x - B.x,
        dz = player.position.z - (B.z + 1.8),
        d2 = dx * dx + dz * dz;
    B.near = Math.abs(dx) < 5.6 && Math.abs(dz) < 3.6 && player.position.y < 3;
    const show = B.near && !B.open && !skinShop.open && !finUi.open && !isLoadoutScreenOpen();
    if (show !== B.prOn || wv.mine !== B.prM) {
        B.prOn = show;
        B.prM = wv.mine;
        B.pr.innerHTML =
            '<b>E</b> ' + (wv.on ? (wv.mine ? '投票を見る・変える' : '新武器に投票する') : '投票の結果を見る');
        B.pr.style.display = show ? 'block' : 'none';
    }
    if (B.open && d2 > 14 * 14) wvClose();
    if (d2 < 40 * 40) {
        B.t += delta;
        for (let i = 0; i < B.items.length; i++) {
            B.items[i].rotation.y = B.t * 0.75 + i * 0.9;
            B.items[i].position.y = 1.46 + Math.sin(B.t * 1.5 + i) * 0.03;
        }
    }
    if (Date.now() - wv.t > 120000 && d2 < 144 && wvShowNum()) wvFetch(false);
}
window.addEventListener('keydown', (e) => {
    if (
        e.code === 'KeyE' &&
        WVB.near &&
        !WVB.open &&
        gameMode === 'lobby' &&
        !skinShop.open &&
        !finUi.open &&
        !isLoadoutScreenOpen()
    ) {
        const t = document.activeElement;
        if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
        e.preventDefault();
        wvOpen();
    } else if (e.code === 'Escape' && WVB.open) wvClose();
});
