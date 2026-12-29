// ===== モデレーター(接頭辞 mod*) =====
// 募集で入る人の役。管理者・ミニ管理者とは別物で、localIsAdmin には絶対に混ぜない(混ぜると、ほかの管理者機能が全部開いてしまう)。
//   できるのは 理由つきの期限つきBAN(最長1日)・自分がしたBANの解除・コントロールセンターの扉・その奥から屋上へのエレベーター・青の告知・Q&Aの回答・スタッフチャット だけ。ルールも同じ線で断る。
//   印は共通の置き場の mods/<アカウントのUID> = 名前(管理者パネルで付け外し)。遊ぶサーバーの印 mods/<端末のUID> はGASが付ける。ほかの人へは在室情報の mo で知らせる
var localMod = false,
    fbModRef = null;
const MOD_BAN_MAX = 1440,
    MOD_GENRES = ['staff', 'notice', 'ban', 'qa', 'log'],
    MOD_ACTS = ['close', 'jump', 'log-clear', 'banner-send', 'banner-clear', 'bnl-load', 'bnl-more', 'qa-answer'];
function isStaff() {
    return localIsAdmin || localMod;
}
function isPlayerMod(id) {
    return id === localPlayerId ? localMod : !!(remoteMeta[id] && remoteMeta[id].mo && !remoteMeta[id].ad);
}
function modWatch() {
    // 今いるサーバーの印を見る(アカウントがモデレーターの人だけ。ほかの人は通信しない)
    const uid = fbAuthUid;
    if (!acc.mod || !uid || fbModRef || fullyOffline) return;
    const ref = (fbModRef = fbDatabase().ref('mods/' + uid));
    ref.on(
        'value',
        (s) => adminBySet('o', s.exists()),
        () => {
            setTimeout(() => {
                if (fbModRef === ref) {
                    fbModRef = null;
                    modWatch();
                }
            }, 20000);
        }
    );
}
function modUnwatch() {
    if (fbModRef) {
        fbModRef.off();
        fbModRef = null;
    }
    adminBy.o = false;
}
function setLocalMod(on) {
    on = !!on;
    if (localMod === on) return;
    localMod = on;
    setModelAdminBadge(player, localBadgeOn());
    acc.photo = null;
    publishPresenceMeta();
    syncAdminPanelVisibility();
    qaSyncAdmin();
    if (on) {
        showAdminReveal(true, true);
        setTimeout(() => {
            if (localMod && !duel.active) hqCardPop(3, 'モデレーターキーカード');
        }, 3400);
    }
}
// ---- 盾の絵(バッジ・カード・ボタンで共通)。s = 高さの半分 ----
function modShield(k, cx, cy, s) {
    k.beginPath();
    k.moveTo(cx, cy - s);
    k.bezierCurveTo(cx + s * 0.28, cy - s * 0.8, cx + s * 0.55, cy - s * 0.74, cx + s * 0.84, cy - s * 0.72);
    k.bezierCurveTo(cx + s * 0.88, cy + s * 0.1, cx + s * 0.62, cy + s * 0.66, cx, cy + s);
    k.bezierCurveTo(cx - s * 0.62, cy + s * 0.66, cx - s * 0.88, cy + s * 0.1, cx - s * 0.84, cy - s * 0.72);
    k.bezierCurveTo(cx - s * 0.55, cy - s * 0.74, cx - s * 0.28, cy - s * 0.8, cx, cy - s);
    k.closePath();
}
function modShieldDraw(k, cx, cy, s) {
    const lg = (a, b, c) => {
        const g = k.createLinearGradient(cx - s, cy - s, cx + s, cy + s);
        g.addColorStop(0, a);
        g.addColorStop(0.5, b);
        g.addColorStop(1, c);
        return g;
    };
    modShield(k, cx, cy, s);
    k.fillStyle = lg('#f2ffff', '#8fdcea', '#3d8ea6');
    k.fill();
    modShield(k, cx, cy, s * 0.89);
    k.fillStyle = '#06313f';
    k.fill();
    modShield(k, cx, cy, s * 0.81);
    k.fillStyle = lg('#46f0ff', '#10bfdc', '#057a9c');
    k.fill();
    k.save();
    modShield(k, cx, cy, s * 0.81);
    k.clip();
    k.fillStyle = 'rgba(0,45,70,0.24)';
    k.fillRect(cx, cy - s, s, s * 2); // 右半分を暗くして、真ん中に稜線
    k.fillStyle = 'rgba(255,255,255,0.20)';
    k.beginPath();
    k.moveTo(cx - s, cy - s);
    k.lineTo(cx - s * 0.05, cy - s);
    k.lineTo(cx - s * 0.62, cy + s);
    k.lineTo(cx - s, cy + s);
    k.fill();
    k.restore();
    k.lineJoin = k.lineCap = 'round';
    const v = () => {
        k.beginPath();
        k.moveTo(cx - s * 0.36, cy - s * 0.04);
        k.lineTo(cx - s * 0.09, cy + s * 0.25);
        k.lineTo(cx + s * 0.4, cy - s * 0.34);
        k.stroke();
    };
    k.strokeStyle = '#06313f';
    k.lineWidth = s * 0.3;
    v();
    k.strokeStyle = '#ffffff';
    k.lineWidth = s * 0.17;
    v();
}
let modIcon = null;
function modIconUrl() {
    if (!modIcon) {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        modShieldDraw(c.getContext('2d'), 128, 128, 118);
        modIcon = c.toDataURL('image/png');
    }
    return modIcon;
}
// 胸のバッジ(立体の盾)
let modBadgeP = null;
function buildModBadge3D() {
    if (!modBadgeP) {
        const sh = (s) => {
            const q = new THREE.Shape(),
                b = (a, c, d, e, f, g) => q.bezierCurveTo(a * s, c * s, d * s, e * s, f * s, g * s);
            q.moveTo(0, s);
            b(-0.28, 0.8, -0.55, 0.74, -0.84, 0.72);
            b(-0.88, -0.1, -0.62, -0.66, 0, -1);
            b(0.62, -0.66, 0.88, -0.1, 0.84, 0.72);
            b(0.55, 0.74, 0.28, 0.8, 0, 1);
            return q;
        };
        const ex = (s, d, v) =>
            new THREE.ExtrudeGeometry(s, {
                depth: d,
                bevelEnabled: v > 0,
                bevelThickness: v,
                bevelSize: v,
                bevelSegments: 1,
                curveSegments: 5,
            });
        const mt = (c, e, r) =>
                new THREE.MeshStandardMaterial({ color: c, emissive: e, roughness: r, metalness: 0.15 }),
            S = 0.072,
            ps = [
                [ex(sh(S), 0.01, 0.002), mt(0xc9f3fa, 0x1c4a56, 0.28), 0],
                [ex(sh(S * 0.86), 0.003, 0), mt(0x06313f, 0x000000, 0.6), 0.011],
            ];
        // 真ん中が高い、左右2面の盾
        const pt = sh(S * 0.8).getPoints(6),
            pos = [],
            top = 0.0085;
        for (let i = 0; i < pt.length - 1; i++) {
            const a = pt[i],
                c = pt[i + 1];
            pos.push(
                a.x,
                a.y,
                0,
                0,
                a.y,
                top * Math.min(1, Math.abs(a.x) / (S * 0.3)),
                0,
                c.y,
                top * Math.min(1, Math.abs(c.x) / (S * 0.3)),
                a.x,
                a.y,
                0,
                0,
                c.y,
                top * Math.min(1, Math.abs(c.x) / (S * 0.3)),
                c.x,
                c.y,
                0
            );
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        const cy = mt(0x18d2ee, 0x066078, 0.18);
        cy.side = THREE.DoubleSide;
        cy.flatShading = true;
        ps.push([g, cy, 0.0145]);
        const bar = (x0, y0, x1, y1, w, d, m, z) => {
                const L = Math.hypot(x1 - x0, y1 - y0) + w,
                    q = new THREE.BoxGeometry(L * S, w * S, d);
                q.applyMatrix4(
                    new THREE.Matrix4()
                        .makeRotationZ(Math.atan2(y1 - y0, x1 - x0))
                        .setPosition(((x0 + x1) / 2) * S, ((y0 + y1) / 2) * S, 0)
                );
                ps.push([q, m, z]);
            },
            dk = mt(0x06313f, 0, 0.6),
            wh = mt(0xffffff, 0x7fa8b0, 0.35);
        bar(-0.36, 0.04, -0.09, -0.25, 0.27, 0.004, dk, 0.0225);
        bar(-0.09, -0.25, 0.4, 0.34, 0.27, 0.004, dk, 0.0225);
        bar(-0.36, 0.04, -0.09, -0.25, 0.15, 0.005, wh, 0.0245);
        bar(-0.09, -0.25, 0.4, 0.34, 0.15, 0.005, wh, 0.0245);
        modBadgeP = ps;
    }
    const o = new THREE.Group();
    for (const [g, m, z] of modBadgeP) {
        const q = new THREE.Mesh(g, m);
        q.position.z = z;
        q.raycast = () => {};
        o.add(q);
    }
    o.userData.isAdminBadge = true;
    return o;
}
// ---- キーカード(シアンの盾) ----
function modCardCanvas() {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 486;
    const k = c.getContext('2d'),
        W = 768,
        H = 486;
    let g = k.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#04222e');
    g.addColorStop(0.5, '#0a4a5c');
    g.addColorStop(1, '#031a24');
    k.fillStyle = g;
    k.fillRect(0, 0, W, H);
    // 地紋: 小さい盾をうろこのように並べる
    k.save();
    k.globalAlpha = 0.13;
    k.strokeStyle = '#5ff0ff';
    k.lineWidth = 2;
    for (let r = -1; r < 9; r++)
        for (let q = 0; q < 15; q++) {
            modShield(k, 110 + q * 50 + (r % 2 ? 25 : 0), 24 + r * 60, 31);
            k.stroke();
        }
    k.restore();
    // 右の大きい盾と、後ろの光
    const X = 612,
        Y = 246;
    g = k.createRadialGradient(X, Y, 20, X, Y, 250);
    g.addColorStop(0, 'rgba(60,235,255,0.50)');
    g.addColorStop(1, 'rgba(60,235,255,0)');
    k.fillStyle = g;
    k.fillRect(300, 0, W - 300, H);
    k.strokeStyle = 'rgba(120,245,255,0.35)';
    k.lineWidth = 3;
    modShield(k, X, Y, 178);
    k.stroke();
    modShieldDraw(k, X, Y, 152);
    // 左の帯
    g = k.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#7ff6ff');
    g.addColorStop(0.5, '#12c3e0');
    g.addColorStop(1, '#0586a8');
    k.fillStyle = g;
    k.fillRect(0, 0, 84, H);
    k.save();
    k.beginPath();
    k.rect(0, 0, 84, H);
    k.clip();
    k.strokeStyle = 'rgba(255,255,255,0.45)';
    k.lineWidth = 9;
    for (let i = -1; i < 9; i++) {
        k.beginPath();
        k.moveTo(0, i * 62);
        k.lineTo(42, i * 62 + 36);
        k.lineTo(84, i * 62);
        k.stroke();
    }
    k.restore();
    k.fillStyle = '#e9ffff';
    k.fillRect(84, 0, 5, H);
    k.fillStyle = '#02101a';
    k.beginPath();
    k.ellipse(W / 2, 30, 46, 11, 0, 0, 7);
    k.fill();
    // ICチップ(銀)
    const cx = 128,
        cy = 158;
    g = k.createLinearGradient(cx, cy, cx + 104, cy + 80);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#a9cdd6');
    g.addColorStop(1, '#5a8693');
    k.fillStyle = g;
    k.fillRect(cx, cy, 104, 80);
    k.strokeStyle = 'rgba(5,45,60,0.75)';
    k.lineWidth = 4;
    k.strokeRect(cx + 32, cy + 20, 40, 40);
    for (const [a, b, d, e] of [
        [0, 27, 32, 27],
        [0, 54, 32, 54],
        [72, 27, 104, 27],
        [72, 54, 104, 54],
        [52, 0, 52, 20],
        [52, 60, 52, 80],
    ]) {
        k.beginPath();
        k.moveTo(cx + a, cy + b);
        k.lineTo(cx + d, cy + e);
        k.stroke();
    }
    k.textAlign = 'left';
    k.textBaseline = 'middle';
    k.fillStyle = '#eaffff';
    k.font = '900 italic 50px sans-serif';
    k.fillText('BREAKLINE', 126, 102, 330);
    k.font = '900 66px sans-serif';
    k.fillStyle = '#54eeff';
    k.fillText('MODERATOR', 124, 306, 340);
    k.font = '700 27px sans-serif';
    k.fillStyle = '#b9e9f2';
    k.fillText('コントロールセンター 入室用', 126, 366, 330);
    k.fillStyle = '#d6fbff';
    let bx = 126;
    for (let i = 0; bx < 440; i++) {
        const w = 2 + ((i * 7) % 5) * 2;
        k.fillRect(bx, 424, w, 34);
        bx += w + 3 + ((i * 5) % 4) * 2;
    }
    return c;
}
// ---- パネル ----
function modPanelHtml(act, sec, input) {
    const b = adminBanners.blue;
    return (
        '<div class="ap-hint">荒らしや暴言を見つけた時に、理由を付けて止める役です。止められるのは最長1日で、管理者とモデレーターは止められません。</div>' +
        stfPanelHtml(act, sec) +
        sec('notice', '告知', '画面上部の青いバー(全員に見えます)') +
        '<div class="ap-banner-row ab-blue"><span class="ap-bn">青</span>' +
        (b
            ? '<span class="ap-bcur">' + adminEsc(b.m) + '</span>' + act('banner-clear', 'blue', '消す', 'red')
            : '<span class="ap-bcur empty">(出していない)</span>') +
        '</div>' +
        input('blue', 'banner-send', '青のバーに出す文(Enterで表示)', 160) +
        bnlHtml(act) +
        banPanelHtml(act, sec) +
        qaPanelHtml(act, sec, input) +
        sec('log', '記録', '新しい順') +
        (adminLog.length
            ? '<div class="ap-log">' +
              adminLog.map((l) => '<div>' + adminEsc(l) + '</div>').join('') +
              '</div>' +
              act('log-clear', '', '記録を消す', 'wide')
            : '<div class="ap-empty">まだ何もしていません</div>')
    );
}
// 管理者が任命する所(本物の管理者だけ)
const modAdm = { list: null, msg: '', busy: false };
function modLoad() {
    return banRest(0, 'GET', 'mods')
        .then(
            (v) => {
                modAdm.list = Object.entries(v || {})
                    .filter(([, n]) => typeof n === 'string')
                    .map(([u, n]) => ({ u, n }));
            },
            () => {
                modAdm.msg = '一覧を読めませんでした(ルールが前の版かもしれません)';
            }
        )
        .then(() => {
            if (adminState.open && !isAdminPanelTyping()) renderAdminPanel();
        });
}
function modAdmHtml(act, sec) {
    if (!modAdm.list) {
        modAdm.list = [];
        modLoad();
    }
    return (
        sec('mod', 'モデレーター', modAdm.list.length ? modAdm.list.length + '人' : '') +
        (modAdm.msg ? '<div class="ap-empty">' + adminEsc(modAdm.msg) + '</div>' : '') +
        '<div class="ap-hint">できるのは、理由つきの期限つきBAN(最長1日)・青の告知・Q&Aの回答・スタッフチャット・コントロールセンターへの入室だけです。アカウントを登録した人だけ任命できます。</div>' +
        act(
            'mod-page',
            '',
            '募集ページを開く(応募・質問への返事)' + (recACount() ? ' 未読' + recACount() : ''),
            'wide blue'
        ) +
        '<div class="ap-dm"><input class="admin-input" data-id="" data-send="mod-add" maxlength="16" placeholder="ユーザーネーム">' +
        act('mod-add', '', '任命', 'blue') +
        '</div>' +
        modAdm.list
            .map(
                (x) =>
                    '<div class="ap-banner-row"><span class="ap-bcur">' +
                    adminEsc(x.n) +
                    '</span>' +
                    act('mod-del', x.u, '外す', 'red') +
                    '</div>'
            )
            .join('')
    );
}
function modAdmAction(a, id) {
    if (!adminReal() || modAdm.busy) return;
    let job;
    if (a === 'mod-add') {
        const i = document.querySelector('#admin-panel .admin-input[data-send="mod-add"]'),
            v = i ? i.value.trim() : '',
            key = v && nameKeyOf(v);
        if (!key) return;
        i.blur();
        job = accFetch('GET', accPath('accNames', key)).then((x) => {
            if (!x || !x.u) return '「' + v + '」というアカウントはありません';
            if (acc.user && x.u === acc.user.uid) return '自分は任命できません';
            const n = String(x.n || v).slice(0, 16);
            return banRest(0, 'PUT', 'mods/' + x.u, n).then(
                () => '「' + n + '」をモデレーターにしました。相手がゲームを開き直すと使えます'
            );
        });
    } else if (a === 'mod-del') {
        const x = modAdm.list.find((y) => y.u === id);
        if (!x) return;
        job = banRest(0, 'DELETE', 'mods/' + id)
            .then(() => recOut(x.n))
            .then(() => '「' + x.n + '」をモデレーターから外しました');
    } else return;
    modAdm.busy = true;
    modAdm.msg = '送っています…';
    renderAdminPanel();
    job.then(
        (m) => {
            modAdm.msg = m;
            adminLogPush(m);
        },
        (e) => {
            modAdm.msg =
                e && (e.status === 401 || e.status === 403)
                    ? 'サーバーに断られました(ルールが前の版かもしれません)'
                    : '送れませんでした。もう一度押してください';
        }
    ).then(() => {
        modAdm.busy = false;
        return modLoad();
    });
}
