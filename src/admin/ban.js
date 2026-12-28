// ===== キックとBAN =====
//   bans/<uid> = 解ける時刻(ルールもこれを見て、書き込みを断る)。banInfo/<uid> = 種類と理由
//   accBan/<アカウント>・banIp/<IPのハッシュ> は共通の置き場だけに置く。IPそのものは、どこにも書かない(ハッシュだけ)
const BAN_FOREVER = 4102444800000,
    BAN_REASON_MAX = 60,
    BAN_CHECK_MS = 60000;
const BAN_LABEL = { kick: 'キック', t: '期限つきBAN', p: '無期限BAN', ip: 'IP BAN' };
const ban = { on: false, until: 0, info: null, ips: null, ipsP: null, busy: false };
function banLeft(ms) {
    const m = Math.max(1, Math.ceil(ms / 60000)),
        d = Math.floor(m / 1440),
        h = Math.floor((m % 1440) / 60);
    return ms < 60000
        ? Math.max(1, Math.ceil(ms / 1000)) + '秒'
        : d
          ? d + '日' + (h ? h + '時間' : '')
          : h
            ? h + '時間' + (m % 60 ? (m % 60) + '分' : '')
            : m + '分';
}
// 切るだけのキック(キックハンマー)か
function kickCut(info) {
    return !!info && info.k === 'kick' && info.ts > 0 && info.t - info.ts < 15000;
}
function banText() {
    if (kickCut(ban.info)) return 'キックされました<br>再読み込みするか Reconnect を押すと、すぐに戻れます';
    const i = ban.info || {},
        left = ban.until - fsvNow(),
        why = '理由: ' + (i.r || '管理者の判断');
    const what =
        left <= 0
            ? '接続が切れました。もう一度つなげます'
            : i.k === 't'
              ? 'BANされています(残り ' + banLeft(left) + ')'
              : i.k === 'p'
                ? '無期限BANされています'
                : i.k === 'ip'
                  ? 'IP BANされています'
                  : 'キックされました(残り ' + banLeft(left) + ')';
    return adminEsc(what) + '<br>' + adminEsc(why);
}
function banShow() {
    let el = document.getElementById('ban-screen');
    if (!el) {
        el = document.createElement('div');
        el.id = 'ban-screen';
        el.innerHTML =
            '<div class="bs-box" role="alertdialog" aria-label="Disconnected"><div class="bs-t">Disconnected</div><div class="bs-m"></div><div class="bs-b"><button type="button" data-ban="leave">Leave</button><button type="button" class="main" data-ban="re">Reconnect</button></div></div>';
        document.body.appendChild(el);
        el.addEventListener('click', (e) => {
            const b = e.target.closest('[data-ban]');
            if (!b) return;
            if (b.dataset.ban === 're') banReconnect();
            else banLeave();
        });
        for (const t of ['mousedown', 'pointerdown', 'touchstart', 'touchmove', 'wheel'])
            el.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
        // 後ろのゲームへキーが届かないようにする
        for (const t of ['keydown', 'keyup', 'keypress'])
            window.addEventListener(
                t,
                (e) => {
                    if (ban.on) e.stopImmediatePropagation();
                },
                true
            );
    }
    el.querySelector('.bs-m').innerHTML = banText() + '<br>(Error Code: 277)';
    el.classList.add('show');
}
function banHit(until, info) {
    if (!(until > fsvNow()) && !kickCut(info)) return;
    // ハンマーに当たった画面を少し見せてから
    const hb = document.getElementById('cht-ban'),
        wait = hb && !ban.on ? 1500 - (performance.now() - (hb._t || 0)) : 0;
    if (wait > 0) {
        setTimeout(() => banHit(until, info), wait + 20);
        return;
    }
    if (hb) hb.remove();
    ban.until = until;
    ban.info = info || {};
    adminFx.kickedUntil = Infinity; // Reconnect が通るまでは、どの道からもつながらない
    if (ban.on) {
        banShow();
        return;
    }
    ban.on = true;
    const inDuel = duel.active;
    banShow();
    document.getElementById('ban-screen').classList.toggle('full', inDuel); // 試合中なら、後ろにロビーを見せない
    const t = (f) => {
        try {
            f();
        } catch (e) {
            console.warn(e);
        }
    };
    t(cancelDuelMatchCountdown);
    t(qmCancel);
    t(accCloseForce);
    if (duel.active) t(exitDuelToLobby);
    t(leaveCurrentRoom);
    t(despawnAllRemotePlayers);
    currentRoomId = null;
    t(stopOnlineMark);
    t(() => {
        if (nameClaimedKey) nameRelease(nameClaimedKey);
        nameClaimedKey = null;
    });
    t(blExitLock);
    for (const k in keys) keys[k] = false;
    state.moveForward = state.moveRight = 0;
}
function adminKickSelf() {
    banHit(fsvNow() + ADMIN_KICK_SEC * 1000, { k: 'kick' });
} // 前の版の管理者から来たキック
function banLeave() {
    try {
        window.close();
    } catch (e) {}
    setTimeout(() => {
        try {
            location.replace('about:blank');
        } catch (e) {}
    }, 60);
}
// 今もBANされているか。{ until, info } か null。読めなかった時は失敗にする(通してしまわない)
function banCheck() {
    const now = fsvNow(),
        L = FB_SERVERS.map((s, i) => (i === fsv.cur || fsv.st[i].uid) && i)
            .filter((i) => i !== false)
            .map((i) =>
                fsvAuth(i)
                    .then(() => fsvRest(i, 'bans/' + fsv.st[i].uid))
                    .then(
                        (u) => (+u > now ? banInfoOf(i).then((info) => ({ until: +u, info })) : null),
                        (e) => {
                            if (i === fsv.cur) throw e;
                            return null;
                        }
                    )
            );
    return withTimeout(Promise.all(L.concat(banIpCheck())), 12000).then(
        (r) => r.filter(Boolean).sort((a, b) => b.until - a.until)[0] || null
    );
}
function banInfoOf(i) {
    return fsvRest(i, 'banInfo/' + fsv.st[i].uid).catch(() => null);
}
function banReconnect() {
    if (ban.busy) return;
    ban.busy = true;
    const el = document.getElementById('ban-screen'),
        b = el.querySelector('[data-ban="re"]');
    b.textContent = 'Reconnecting…';
    b.disabled = true;
    const back = () => {
        ban.busy = false;
        b.textContent = 'Reconnect';
        b.disabled = false;
    };
    Promise.all([
        ban.info && ban.info.acc && ban.until <= fsvNow()
            ? null
            : kickCut(ban.info)
              ? new Promise((r) => setTimeout(r, Math.min(6000, Math.max(0, ban.until - fsvNow() + 400)))).then(
                    banCheck
                )
              : banCheck(),
        new Promise((r) => setTimeout(r, 700)),
    ]).then(
        ([x]) => {
            back();
            if (x) {
                ban.until = x.until;
                ban.info = x.info || {};
                banShow();
                return;
            }
            if (/^https?:|^file:/.test(location.protocol)) {
                b.textContent = 'Reconnecting…';
                b.disabled = true;
                location.reload();
                return;
            }
            ban.on = false;
            adminFx.kickedUntil = 0;
            el.classList.remove('show');
            startOnlineMark();
            nameKeep();
            setGameMode('lobby');
            connectToRoom(MAIN_LOBBY_ID);
        },
        () => {
            back();
            el.querySelector('.bs-m').innerHTML = banText() + '<br>(Error Code: 277)';
        }
    );
}
// 自分のIPを、STUNの返事から知る(ほかの会社のページには聞かない)。取れない回線もある
var ipProbe = function () {
    return new Promise((res) => {
        const out = new Set();
        let pc = null,
            t = 0;
        const end = () => {
            clearTimeout(t);
            try {
                pc.close();
            } catch (e) {}
            res([...out]);
        };
        try {
            pc = new RTCPeerConnection({ iceServers: P2P_ICE_SERVERS });
            pc.createDataChannel('x');
            pc.onicecandidate = (e) => {
                if (!e.candidate) {
                    end();
                    return;
                }
                const p = String(e.candidate.candidate).split(' ');
                if (p[7] === 'srflx') out.add(p[4]);
            };
            pc.createOffer()
                .then((o) => pc.setLocalDescription(o))
                .catch(end);
            t = setTimeout(end, 5000);
        } catch (e) {
            res([]);
        }
    });
};
// IPv6は、端末ごとに後ろ半分が変わるので、前半分(家や回線の分)だけを見る
function ipNorm(ip) {
    ip = String(ip).toLowerCase().split('%')[0];
    if (!ip.includes(':')) return /^\d+\.\d+\.\d+\.\d+$/.test(ip) ? ip : '';
    const [a, b] = ip.split('::'),
        A = a ? a.split(':') : [],
        B = b ? b.split(':') : [];
    const f = b === undefined ? A : A.concat(Array(Math.max(0, 8 - A.length - B.length)).fill('0'), B);
    return f
        .slice(0, 4)
        .map((x) => (parseInt(x, 16) || 0).toString(16))
        .join(':');
}
function banMyIps() {
    if (ban.ips && ban.ips.length) return Promise.resolve(ban.ips);
    if (ban.ipsP) return ban.ipsP;
    if (!(window.crypto && crypto.subtle)) return Promise.resolve([]);
    return (ban.ipsP = Promise.resolve(ipProbe())
        .then((l) =>
            Promise.all(
                [...new Set(l.map(ipNorm).filter(Boolean))]
                    .slice(0, 4)
                    .map((x) =>
                        crypto.subtle
                            .digest('SHA-256', new TextEncoder().encode('breakline-ip|' + x))
                            .then((b) => Array.from(new Uint8Array(b), (n) => n.toString(16).padStart(2, '0')).join(''))
                    )
            )
        )
        .catch(() => [])
        .then((h) => {
            ban.ips = h;
            ban.ipsP = null;
            return h;
        }));
}
function banIpCheck() {
    // 管理者は、同じ回線の人がIP BANされても締め出されない
    if (localIsAdmin) return Promise.resolve(null);
    const now = fsvNow();
    return banMyIps()
        .then((h) =>
            Promise.all(
                h.map((x) =>
                    fsvAuth(0)
                        .then(() => fsvRest(0, 'banIp/' + x))
                        .catch(() => null)
                )
            )
        )
        .then((r) => {
            const v = r.find((x) => x && x.t > now);
            return v ? { until: v.t, info: { k: 'ip', r: v.r } } : null;
        });
}
let banIpSent = '';
function banTick() {
    if (fullyOffline || !fbAuthUid || ban.on || typeof firebase === 'undefined') return;
    const uid = fbAuthUid,
        i = fsv.cur;
    banMyIps().then((h) => {
        // 管理者がIP BANする時に使う印(読めるのは管理者だけ)
        const k = uid + h.join();
        if (!h.length || banIpSent === k || fbAuthUid !== uid) return;
        const o = { ts: firebase.database.ServerValue.TIMESTAMP };
        h.forEach((x) => {
            o[x] = true;
        });
        banIpSent = k;
        fsvDb(i)
            .ref('ips/' + uid)
            .set(o)
            .catch(() => {});
    });
    banIpCheck().then((v) => {
        if (v) banHit(v.until, v.info);
    });
    if (acc.aid)
        accBanGet(acc.aid).then((v) => {
            if (v) banHit(v.until, v.info);
        });
    // 共通の置き場で遊んでいたころのBANは、そこのUIDに付いている
    if (i && hubUid())
        fsvRest(0, 'bans/' + hubUid())
            .then((u) => {
                if (+u > fsvNow()) return banInfoOf(0).then((info) => banHit(+u, info || { k: 'kick' }));
            })
            .catch(() => {});
}
setInterval(() => {
    if (!document.hidden) banTick();
}, BAN_CHECK_MS);
function accBanGet(aid) {
    return accReq('GET', accPath('accBan', aid)).then(
        (v) => (v && v.t > fsvNow() ? { until: v.t, info: { k: v.k, r: v.r, acc: 1 } } : null),
        () => null
    );
}

// ----- 管理者がBANする側 -----
const banUi = { t: null, why: '', min: 60, msg: '', list: null, busy: false };
const BAN_WHY = ['暴言・嫌がらせ', '荒らし行為', 'チート・不正行為', '不適切な名前'],
    BAN_MIN = [
        [10, '10分'],
        [60, '1時間'],
        [1440, '1日'],
        [10080, '7日'],
        [43200, '30日'],
    ];
function banRest(i, method, path, body) {
    return fsvAuth(i).then(() =>
        rlAuth(
            rlUser(i),
            (tk) =>
                withTimeout(
                    fetch(FB_SERVERS[i].cfg.databaseURL + '/' + path + '.json?auth=' + tk, {
                        method,
                        cache: 'no-store',
                        body: body === undefined ? undefined : JSON.stringify(body),
                    }),
                    9000
                ).then((r) => {
                    if (!r.ok) {
                        const e = new Error('http ' + r.status);
                        e.status = r.status;
                        throw e;
                    }
                    return r.json();
                }),
            method === 'GET'
        )
    );
}
// 名前から探す: 今その名前を使っている人(両方のサーバー)と、登録されたアカウント
function banFind(name) {
    const key = nameKeyOf(name);
    if (!key) return Promise.resolve(null);
    return Promise.all([
        Promise.all(
            FB_SERVERS.map((s, i) =>
                banRest(i, 'GET', 'names/' + encodeURIComponent(key)).then(
                    (v) => (v && v.u ? { i, u: v.u, n: v.n } : null),
                    () => null
                )
            )
        ),
        accFetch('GET', accPath('accNames', key)).catch(() => null),
    ]).then(([on, a]) => {
        on = on.filter(Boolean);
        return on.length || a ? { n: (a && a.n) || on[0].n || name, on, acc: a ? key : null, id: null } : null;
    });
}
function banPick(id) {
    const m = remoteMeta[id] || {},
        n = (remotePlayers[id] && remotePlayers[id].name) || m.name || id;
    if (!m.u) {
        banUi.msg = 'この相手はBANできません';
        renderAdminPanel();
        return;
    }
    banUi.t = { n, on: [{ i: fsv.cur, u: m.u }], acc: null, id, ad: m.ad || (localMod && m.mo) };
    banUi.msg = '';
    renderAdminPanel();
    const t = banUi.t;
    // 登録名で遊んでいる本人の時だけ、アカウントも一緒にBANする(名前をまねただけの人で、別の人のアカウントを止めない)
    banFind(m.raw || n).then((f) => {
        if (banUi.t !== t || !f || !f.on.some((o) => o.i === fsv.cur && o.u === m.u)) return;
        t.acc = f.acc;
        if (!isAdminPanelTyping()) renderAdminPanel();
    });
}
function banDo(k) {
    const t = banUi.t;
    if (
        !t ||
        banUi.busy ||
        !isStaff() ||
        (localMini && k !== 't' && k !== 'p') ||
        (localMod && (k !== 't' || banUi.min > MOD_BAN_MAX))
    )
        return;
    if (localMod && !banUi.why.trim()) {
        banUi.msg = '理由を書いてください';
        renderAdminPanel();
        return;
    }
    if (t.on.some((o) => o.u === fsv.st[o.i].uid) || (t.acc && t.acc === acc.aid)) {
        banUi.msg = '自分はBANできません';
        renderAdminPanel();
        return;
    }
    if (t.ad && k !== 'kick') {
        banUi.msg = localMod ? '管理者とモデレーターはBANできません' : '管理者はBANできません';
        renderAdminPanel();
        return;
    }
    if (k === 'kick' && !t.on.length) {
        banUi.msg = 'いまつながっていないので、キックはできません';
        renderAdminPanel();
        return;
    }
    const now = Math.round(fsvNow()),
        until = k === 'kick' ? now + ADMIN_KICK_SEC * 1000 : k === 't' ? now + banUi.min * 60000 : BAN_FOREVER,
        r = banUi.why.trim().slice(0, BAN_REASON_MAX);
    banUi.busy = true;
    banUi.msg = '送っています…';
    renderAdminPanel();
    const rec = (i) => ({
        k,
        r,
        n: String(t.n).slice(0, 16),
        t: until,
        m: fsv.st[i].uid,
        ts: { '.sv': 'timestamp' },
        a: t.acc && k !== 'kick' ? t.acc : null,
    });
    const ipOf =
        k === 'ip'
            ? Promise.all(t.on.map((o) => banRest(o.i, 'GET', 'ips/' + o.u).catch(() => null))).then((l) => [
                  ...new Set([].concat(...l.map((v) => Object.keys(v || {}).filter((x) => x.length === 64)))),
              ])
            : Promise.resolve([]);
    ipOf.then((ips) => {
        const jobs = t.on.map((o) =>
            banRest(o.i, 'PATCH', '', {
                ['bans/' + o.u]: until,
                ['banInfo/' + o.u]: Object.assign(rec(o.i), ips.length ? { ip: ips.join(',') } : {}),
            })
        );
        if (t.acc && k !== 'kick')
            jobs.push(fsvAuth(0).then(() => banRest(0, 'PATCH', '', { ['accBan/' + t.acc]: rec(0) })));
        ips.forEach((x) =>
            jobs.push(
                fsvAuth(0).then(() =>
                    banRest(0, 'PATCH', '', { ['banIp/' + x]: { t: until, r, ts: { '.sv': 'timestamp' } } })
                )
            )
        );
        return Promise.all(jobs).then(() => ips);
    })
        .then(
            (ips) => {
                const m =
                    '「' +
                    t.n +
                    '」を' +
                    (k === 'kick'
                        ? 'キックしました'
                        : BAN_LABEL[k] + 'にしました' + (k === 't' ? '(' + banLeft(banUi.min * 60000) + ')' : '')) +
                    (k === 'ip' && !ips.length
                        ? '。IPが取れない回線なので、この端末' + (t.acc ? 'とアカウント' : '') + 'だけ止めました'
                        : '');
                banUi.msg = m;
                banUi.t = null;
                banUi.why = '';
                showAdminToast(m, 'BAN');
                adminLogPush(m + (r ? '(' + r + ')' : ''));
                modLogPut(t.n, k, r, until);
            },
            (e) => {
                banUi.msg =
                    e && (e.status === 401 || e.status === 403)
                        ? 'この相手はBANできません(サーバーに断られました)'
                        : '送れませんでした。もう一度押してください';
            }
        )
        .then(() => {
            banUi.busy = false;
            banLoad();
        });
}
function banLoad() {
    return Promise.all(
        FB_SERVERS.map((s, i) =>
            banRest(i, 'GET', 'banInfo').then(
                (v) => Object.entries(v || {}).map(([u, x]) => Object.assign({ i, u }, x)),
                () => []
            )
        ).concat(
            banRest(0, 'GET', 'accBan').then(
                (v) => Object.entries(v || {}).map(([a, x]) => Object.assign({ i: 0 }, x, { a, u: '' })),
                () => []
            )
        )
    ).then((l) => {
        const now = fsvNow(),
            all = [].concat(...l).filter((x) => x.t > now),
            by = all.filter((x) => x.u && x.a).map((x) => x.a); // 端末の行があるアカウントは、1行にまとめる
        banUi.list = all.filter((x) => x.u || !by.includes(x.a)).sort((a, b) => (b.ts || 0) - (a.ts || 0));
        modWhoLoad();
        if (adminState.open && !isAdminPanelTyping()) renderAdminPanel();
    });
}
function banLift(n) {
    const x = banUi.list && banUi.list[+n];
    if (!x || banUi.busy) return;
    banUi.busy = true;
    const jobs = [];
    // 同じ人・同じアカウント・同じIPの分を、まとめて解く
    const same = banUi.list.filter((y) => y === x || (x.a && y.a === x.a));
    for (const y of same) {
        if (y.u) jobs.push(banRest(y.i, 'PATCH', '', { ['bans/' + y.u]: null, ['banInfo/' + y.u]: null }));
        if (y.ip && adminReal())
            String(y.ip)
                .split(',')
                .forEach((h) => jobs.push(banRest(0, 'PATCH', '', { ['banIp/' + h]: null })));
    }
    if (x.a) jobs.push(banRest(0, 'PATCH', '', { ['accBan/' + x.a]: null }));
    Promise.all(jobs)
        .then(
            () => {
                banUi.msg = '「' + x.n + '」を解除しました';
                adminLogPush(banUi.msg);
                modLogPut(x.n, 'x');
            },
            (e) => {
                banUi.msg =
                    e && (e.status === 401 || e.status === 403)
                        ? '解除できませんでした(ほかの管理者がしたBANです)'
                        : '解除できませんでした';
            }
        )
        .then(() => {
            banUi.busy = false;
            banLoad();
        });
}
function banPanelHtml(act, sec) {
    if (!banUi.list) {
        banUi.list = [];
        banLoad();
    }
    const E = adminEsc,
        t = banUi.t;
    let h = sec(
        'ban',
        !adminReal() ? 'BAN' : 'キック・BAN',
        banUi.list.length ? 'いま ' + banUi.list.length + '件' : ''
    );
    if (banUi.msg) h += '<div class="ap-empty">' + E(banUi.msg) + '</div>';
    if (t) {
        h +=
            '<div class="ap-row"><span class="ap-name">' +
            E(t.n) +
            ' <small>' +
            (t.on.length ? 'オンライン' : 'いまはいない') +
            (t.acc ? '・登録アカウント' : '・ゲスト') +
            '</small></span>' +
            '<div class="ap-hint">理由(相手の画面に出ます)</div><div class="ap-dm"><input class="admin-input" id="ban-why" data-id="" data-send="ban-why" maxlength="' +
            BAN_REASON_MAX +
            '" placeholder="理由を書く" value="' +
            E(banUi.why) +
            '"></div>' +
            '<div class="ap-acts">' +
            BAN_WHY.map((w, i) => act('ban-say', i, w, banUi.why === w ? 'gold' : '')).join('') +
            '</div>' +
            '<div class="ap-hint">期限つきBANの長さ</div><div class="ap-acts ap-ban5">' +
            BAN_MIN.filter(([m]) => !localMod || m <= MOD_BAN_MAX)
                .map(([m, l]) => act('ban-min', m, l, banUi.min === m ? 'gold' : ''))
                .join('') +
            '</div>' +
            '<div class="ap-acts ap-ban2">' +
            (!adminReal() ? '' : act('ban-kick', '', 'キック', 'red')) +
            act('ban-t', '', '期限つきBAN', 'red') +
            (localMod ? '' : act('ban-p', '', '無期限BAN', 'red')) +
            (!adminReal() ? '' : act('ban-ip', '', 'IP BAN', 'red')) +
            '</div>' +
            act('ban-x', '', 'やめる', 'wide') +
            '</div>';
        if (adminReal()) h += '<div class="ap-hint">IP BANは、同じ家・学校・回線の人も入れなくなります。</div>';
    } else {
        const ids = Object.keys(remotePlayers).filter((id) => remoteMeta[id] && remoteMeta[id].u);
        h +=
            '<div class="ap-dm"><input class="admin-input" data-id="" data-send="ban-find" maxlength="16" placeholder="名前で探す(試合中の人・いない人も)">' +
            act('ban-find', '', '探す', 'blue') +
            '</div>';
        if (ids.length)
            h +=
                '<div class="ap-hint">同じ場所にいる人(押して選ぶ)</div><div class="ap-ng ap-pick">' +
                ids
                    .map(
                        (id) =>
                            '<button data-act="ban-pick" data-id="' +
                            E(id) +
                            '">' +
                            E(remotePlayers[id].name || remoteMeta[id].name || id) +
                            '</button>'
                    )
                    .join('') +
                '</div>';
    }
    if (banUi.list.length)
        h +=
            '<div class="ap-hint">いま止めている人</div>' +
            banUi.list
                .slice(0, 60)
                .map(
                    (x, i) =>
                        '<div class="ap-banner-row"><span class="ap-bcur">' +
                        E(x.n || '') +
                        ' <small>' +
                        E(
                            (BAN_LABEL[x.k] || '') +
                                (x.t < BAN_FOREVER ? ' 残り ' + banLeft(x.t - fsvNow()) : '') +
                                (x.r ? ' / ' + x.r : '') +
                                modWhoOf(x)
                        ) +
                        '</small></span>' +
                        (localMod && x.m !== fsv.st[x.i].uid ? '' : act('ban-lift', i, '解除')) +
                        '</div>'
                )
                .join('');
    return h;
}
function banPanelAction(a, id) {
    const w = document.getElementById('ban-why');
    if (w) banUi.why = w.value;
    if (a === 'ban-pick') {
        banPick(id);
        return;
    }
    if (a === 'ban-find') {
        const i = document.querySelector('#admin-panel .admin-input[data-send="ban-find"]'),
            v = i ? i.value.trim() : '';
        if (!v) return;
        i.blur();
        banUi.msg = '探しています…';
        banFind(v).then((f) => {
            banUi.t = f;
            banUi.msg = f ? '' : '「' + v + '」は、いまいません(登録もされていません)';
            renderAdminPanel();
        });
    } else if (a === 'ban-say') banUi.why = banUi.why === BAN_WHY[id] ? '' : BAN_WHY[id];
    else if (a === 'ban-min') banUi.min = +id;
    else if (a === 'ban-x') {
        banUi.t = null;
        banUi.msg = '';
    } else if (a === 'ban-why') {
        if (w) w.blur();
    } else if (a === 'ban-lift') banLift(id);
    else if (/^ban-(kick|t|p|ip)$/.test(a)) {
        if (w) w.blur();
        banDo(a.slice(4));
        return;
    }
    renderAdminPanel();
}
function isAdminKicked() {
    return ban.on || Date.now() < adminFx.kickedUntil;
}
function isAdminDisarmed() {
    return Date.now() < adminFx.disarmUntil;
}
function adminMoveSpeedMul() {
    return (adminState.speed ? ADMIN_SPEED_MUL : 1) * (Date.now() < adminFx.slowUntil ? ADMIN_SLOW_MUL : 1);
}
function adminInvertMul() {
    return Date.now() < adminFx.invertUntil ? -1 : 1;
}
function adminGravityMul() {
    return adminState.lowgrav ? ADMIN_LOWGRAV_MUL : facGravity();
}
function adminJumpMul() {
    return adminState.jump ? ADMIN_JUMP_MUL : 1;
}

function isAdminOneShotFrom(fromId) {
    const m = fromId && remoteMeta[fromId];
    return !!(m && m.ad && m.os);
}

const ADMIN_MAG_ONLY = { glock: 1, ar: 1, burst: 1, dmr: 1, wildcat: 1, uzi: 1, sniper: 1, shotgun: 1 };
let adminAmmoSig = '',
    adminAmmoIdle = 0;
function updateAdminInfiniteAmmo(delta) {
    if (!adminState.infAmmo) return;
    if (chainsawState) {
        chainsawState.fuel = CHAINSAW.fuelMax;
        chainsawState.cooldownLeft = 0;
    }
    for (const k in THROWABLE_CONFIG) {
        if (throwableAmmo[k] < THROWABLE_CONFIG[k].maxCount && !THROWABLE_CONFIG[k].isSatchel)
            throwableAmmo[k] = THROWABLE_CONFIG[k].maxCount;
    }
    const key = heldWeaponKey();
    const model = key && HELD_WEAPON_MODELS[key];
    const gd = model && model.userData;
    const g = gd && gd.gun;
    if (!g) return;
    if (ADMIN_MAG_ONLY[key]) {
        const full = key === 'shotgun' ? g.maxAmmo - 1 : g.maxAmmo;
        if (typeof g.magAmmo === 'number' && g.magAmmo < full && !isWeaponReloading()) {
            g.magAmmo = full;
            updateAmmoUI();
        }
        return;
    }
    const sig = key + ':' + JSON.stringify([g.magAmmo, g.reserve, g.chamber, g.chambers]);
    if (sig !== adminAmmoSig) {
        adminAmmoSig = sig;
        adminAmmoIdle = 0;
        return;
    }
    adminAmmoIdle += delta;
    if (adminAmmoIdle < 0.3 || isWeaponReloading() || g.fanning) return;
    const reg = WEAPON_REGISTRY[key];
    let empty = false;
    if (key === 'revolver') empty = g.chambers.some((c) => c !== 'LIVE');
    else if (key === 'flaregun') empty = g.chamber !== 'LIVE';
    else if (key === 'launcher') empty = g.chambers.some((c) => !c);
    else if (key === 'crossbow') empty = g.magAmmo < CROSSBOW.magSize;
    else if (key === 'rpg') empty = g.magAmmo < RPG7_CONFIG.magSize;
    else if (key === 'exogun') empty = g.magAmmo <= 0;
    if (empty && reg && reg.refillAmmo) {
        reg.refillAmmo(gd);
        adminAmmoSig = '';
        updateAmmoUI();
    }
}
