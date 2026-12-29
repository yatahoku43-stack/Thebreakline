// ===== Breaklineアカウント =====
//   ユーザーネーム+パスワードだけ。未ログインは「ゲスト」で、今まで通り遊べる。ゲストの記録とは完全に別物
//   Firebase のメール/パスワードのログインを、本人には見えないでたらめなアドレスで使う(アドレスは accNames/<名前>/e)
//   ゲーム中のUID(匿名)はそのままで、別のログイン(アプリ名 'account')として持つ。読み書きはRESTなので同時接続の枠を使わない
//     accNames/<名前> = { u: 持ち主のUID, n: 表示名, e: 隠しアドレス, ts: 登録日 }   名前は1人だけのもの
//     accounts/<名前> = { set: 設定, st: 参考戦績, hist: 履歴 }                       本人と管理者だけ
//     accOf/<匿名UID> = { a: 名前, u: 持ち主のUID }                                   この端末は誰か(登録名を使える・ランクに出られる)
//     accReset/<名前> = { c: 復旧コード, exp }                                       管理者だけ
//     admins/<持ち主のUID> があれば、ログインした端末が管理者になる
const ACC_MIN_PASS = 8,
    ACC_MAIL = '@acc.breakline.invalid',
    ACC_RESET_MS = 24 * 3600 * 1000;
const ACC_GUEST_KEEP_KEY = 'breakline_guest_keep_v1',
    ACC_LIVE_KEY = 'breakline_live_match_v1';
const ACC_HIST_MAX = 30;
const ACC_ST0 = { m: 0, w: 0, l: 0, s: 0, b: 0, k: 0, d: 0, a: 0, t: 0, pt: 0 };
var acc = {
    user: null,
    aid: null,
    name: '',
    info: null,
    st: null,
    hist: {},
    set: {},
    ready: false,
    bootP: null,
    admin: false,
    linked: false,
    saved: {},
    pending: null,
    playT: 0,
    saveT: 0,
    busy: false,
    el: null,
    view: 'card',
    msg: '',
    photo: null,
    nameCache: {},
    guestSt: null,
    rank: null,
};

// 端末に入っている設定のうち、アカウントに保存するもの。dev=1 はスマホとPCで別々に持つ
const ACC_KEYS = [
    { k: 'breakline_dine_v1', ap: () => {} }, // 食堂で買った時刻
    { k: 'breakline_gift_candycane_v1', ap: () => {} }, // ロードアウトより先に読む(持っていない武器は外されるため)
    {
        k: 'volumeSettings',
        ap: (v) => {
            const o = JSON.parse(v);
            for (const q in VOLUME_DEFAULT) VOLUME_SETTINGS[q] = clampVolumePercent(o[q], VOLUME_DEFAULT[q]);
            applyVolumeSettings();
            syncVolumeUI();
        },
    },
    {
        k: 'breakline_loadout_v1',
        ap: () => {
            if (duel.active) return;
            currentLoadout = loadSavedLoadout();
            chtLo.normal = Object.assign({}, currentLoadout);
            chtSync(true);
            applyLoadoutToHotbar();
            renderSlotBarIcons();
            if (isLoadoutScreenOpen()) renderLoadoutScreen();
        },
    },
    { k: 'breakline_skin_v1', ap: (v) => setSkinAll(JSON.parse(v)) },
    { k: 'breakline_finisher_v1', ap: (v) => setFinisherChoice(v) },
    { k: 'breakline_killsnd_v1', ap: (v) => setKillSnd(v) },
    { k: 'breakline_scope_zoom_v1', ap: (v) => setScopeZoom(+v) },
    {
        k: 'aimAssistEnabled',
        ap: (v) => {
            setAimAssistEnabled(v === '1');
            const t = document.getElementById('settings-aim-assist-toggle');
            if (t) t.checked = v === '1';
        },
    },
    { k: 'perfHudEnabled', ap: (v) => setPerfHudEnabled(v === '1') },
    { k: 'breakline_chat_collapsed', ap: (v) => setChatCollapsed(v === '1') },
    {
        k: 'breakline_bot_effort_v1',
        ap: (v) => {
            if (BOT_EFFORT[v]) botPodEffort = v;
        },
    },
    {
        k: 'breakline_bot_effort_b_v1',
        ap: (v) => {
            if (BOT_EFFORT[v]) botPodEffortB = v;
        },
    },
    {
        k: 'breakline_bot_spectate_v1',
        ap: (v) => {
            botPodSpectate = v === '1';
        },
    },
    {
        k: 'breakline_bot_server_v1',
        ap: (v) => {
            botPodServer = v === '1';
        },
    },
    {
        k: 'breakline_range_bot_effort_v1',
        ap: (v) => {
            if (BOT_EFFORT[v]) rangeBotRoom.effort = v;
        },
    },
    { k: 'breakline_bot_memory_v1', ap: () => {} },
    { k: 'breakline_guide_seen_v1', ap: () => {} },
    {
        k: 'lookSensitivity',
        dev: 1,
        ap: (v) => {
            setLookSensitivity(v);
            syncSensitivityUI();
        },
    },
    {
        k: 'breakline_quality_v1',
        dev: 1,
        ap: (v) => {
            if (v !== renderQuality) setRenderQuality(v);
        },
    },
    { k: 'breakline_oldpad_v1', dev: 1, ap: (v) => setOldPad(v === '1') },
    {
        k: 'hudLayoutOld',
        dev: 1,
        ap: () => {
            hudLayout = hudLoad();
            applyHudLayout();
        },
    },
    {
        k: 'hudLayout',
        dev: 1,
        ap: () => {
            hudLayout = hudLoad();
            applyHudLayout();
        },
    },
];
function accLs(k) {
    try {
        return localStorage.getItem(k);
    } catch (e) {
        return null;
    }
}
function accLsSet(k, v) {
    try {
        if (v === null || v === undefined) localStorage.removeItem(k);
        else localStorage.setItem(k, v);
    } catch (e) {}
}
function accSetKey(d) {
    return (d.dev ? (blHasTouch() ? 'm_' : 'p_') : '') + d.k;
}
function accCollect() {
    const o = {};
    for (const d of ACC_KEYS) {
        const v = accLs(d.k);
        if (typeof v === 'string' && v.length <= 20000) o[accSetKey(d)] = v;
    }
    return o;
}
function accApplySettings(set) {
    for (const d of ACC_KEYS) {
        const v = set && set[accSetKey(d)];
        if (typeof v !== 'string' || v === accLs(d.k)) continue;
        accLsSet(d.k, v);
        try {
            d.ap(v);
        } catch (e) {
            console.warn('設定を戻せませんでした', d.k, e);
        }
    }
}

function accApp() {
    return firebase.apps.find((a) => a.name === 'account') || firebase.initializeApp(FB_SERVERS[0].cfg, 'account');
}
function accAuth() {
    return accApp().auth();
}
function accFetch(method, path, body, token, query) {
    const q = [query, token ? 'auth=' + token : ''].filter(Boolean).join('&');
    return withTimeout(
        fetch(FB_SERVERS[0].cfg.databaseURL + '/' + path + '.json' + (q ? '?' + q : ''), {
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
    });
}
// 名前のキーには % が入るので、URLではもう一度エンコードする
function accPath(root, aid, sub) {
    return root + '/' + encodeURIComponent(aid) + (sub ? '/' + sub : '');
}
function accReq(method, path, body, query) {
    return acc.user
        ? rlAuth(acc.user, (t) => accFetch(method, path, body, t, query), method === 'GET')
        : Promise.reject(new Error('no login'));
}
function accAnonReq(method, path, body) {
    return fsvAuth(0).then(() => rlAuth(rlUser(0), (t) => accFetch(method, path, body, t), method === 'GET'));
}
function accLoggedIn() {
    return !!acc.aid;
}

// その名前が登録されているか(登録名は本人だけが使える)。確かめられない時は false
function accNameTaken(key) {
    if (!key || acc.aid === key) return Promise.resolve(false);
    const c = acc.nameCache[key];
    if (c && Date.now() - c.at < 600000) return Promise.resolve(c.v);
    return accFetch('GET', accPath('accNames', key, 'n')).then(
        (v) => {
            acc.nameCache[key] = { v: !!v, at: Date.now() };
            return !!v;
        },
        () => false
    );
}

function accErr(e) {
    const c = String((e && (e.code || e.message)) || e || '');
    if (/wrong-password|invalid-credential|invalid-login|INVALID_LOGIN/i.test(c)) return 'パスワードが違います';
    if (/too-many-requests/.test(c)) return '何度も間違えたので、しばらくログインできません。少し待ってください';
    if (/operation-not-allowed|configuration-not-found|admin-restricted/.test(c))
        return 'アカウント機能はまだ準備中です(サーバー側の設定待ち)';
    if (/weak-password/.test(c)) return 'パスワードが短すぎます';
    if (/network|timeout|Failed to fetch/i.test(c)) return '通信できませんでした。電波の良い所でもう一度';
    if (/http 401|http 403|permission/i.test(c)) return 'サーバーに断られました(ルールの設定待ちかもしれません)';
    return '失敗しました(' + c.slice(0, 60) + ')';
}
function accRandMail() {
    const a = new Uint8Array(12);
    crypto.getRandomValues(a);
    return 'u' + Array.from(a, (b) => (b & 31).toString(32) + (b >> 5).toString(32)).join('') + ACC_MAIL;
}
function accMemberNo() {
    // 会員番号: 名前と登録日から決まる8けた
    if (!acc.info) return '--------';
    let h = 2166136261;
    for (const ch of acc.aid + '|' + acc.info.ts) {
        h ^= ch.codePointAt(0);
        h = Math.imul(h, 16777619) >>> 0;
    }
    const n = String(h % 100000000).padStart(8, '0');
    return n.slice(0, 4) + '-' + n.slice(4);
}
function accCleanName(s) {
    return String(s || '')
        .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '')
        .normalize('NFC')
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, PLAYER_NAME_MAX_LENGTH);
}

function accRegister(name, pw) {
    name = accCleanName(name);
    const aid = nameKeyOf(name);
    if (!aid) return Promise.reject(new Error('say:ユーザーネームを入れてください'));
    if (String(pw).length < ACC_MIN_PASS)
        return Promise.reject(new Error('say:パスワードは' + ACC_MIN_PASS + '文字以上にしてください'));
    const mail = accRandMail();
    let user = null;
    if (ngNameBad(name)) return Promise.reject(new Error('say:使えない言葉が入っているため、その名前は使えません'));
    return accFetch('GET', accPath('accNames', aid))
        .then((v) => {
            if (v) throw new Error('say:その名前はもう登録されています');
            return aid === nameKeyOf(localPlayerName) ? 'ok' : nameClaim(name);
        })
        .then((r) => {
            if (r === 'taken') throw new Error('say:その名前は、いま別の人が使っています');
            return accAuth().createUserWithEmailAndPassword(mail, pw);
        })
        .then((c) => {
            user = c.user;
            acc.user = user;
            return accReq('PUT', accPath('accNames', aid), {
                u: user.uid,
                n: name,
                e: mail,
                ts: { '.sv': 'timestamp' },
            });
        })
        .then(() => {
            acc.nameCache = {};
            user.updateProfile({ displayName: name }).catch(() => {});
            accLsSet('breakline_acc_name_v1', name);
            return accReq('PATCH', accPath('accounts', aid), { set: accCollect(), st: Object.assign({}, ACC_ST0) });
        })
        .then(() => accEnter(user, aid, true))
        .catch((e) => {
            if (user && !acc.aid) {
                acc.user = null;
                user.delete().catch(() => accAuth().signOut());
            }
            throw e;
        });
}
function accLogin(name, pw) {
    const aid = nameKeyOf(accCleanName(name));
    if (!aid || !pw) return Promise.reject(new Error('say:ユーザーネームとパスワードを入れてください'));
    return accFetch('GET', accPath('accNames', aid))
        .then((v) => {
            if (!v || !v.e) throw new Error('say:その名前のアカウントはありません');
            return accAuth().signInWithEmailAndPassword(v.e, pw);
        })
        .then((c) => accEnter(c.user, aid, false))
        .catch((e) => {
            if (!acc.aid) {
                acc.user = null;
                try {
                    accAuth().signOut();
                } catch (x) {}
            }
            throw e;
        });
}
// 復旧: 管理者にもらったコードで、同じ名前に新しいログインを結び直す(戦績と設定は名前に付いているので残る)
function accRecover(name, code, pw) {
    const aid = nameKeyOf(accCleanName(name)),
        c = String(code || '')
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, '');
    if (!aid || c.length !== 8)
        return Promise.reject(new Error('say:ユーザーネームと8文字の復旧コードを入れてください'));
    if (String(pw).length < ACC_MIN_PASS)
        return Promise.reject(new Error('say:新しいパスワードは' + ACC_MIN_PASS + '文字以上にしてください'));
    const mail = accRandMail();
    let user = null;
    return accFetch('GET', accPath('accNames', aid))
        .then((v) => {
            if (!v) throw new Error('say:その名前のアカウントはありません');
            return accAuth()
                .createUserWithEmailAndPassword(mail, pw)
                .then((cr) => {
                    user = cr.user;
                    acc.user = user;
                    return accReq('PUT', accPath('accNames', aid), { u: user.uid, n: v.n, e: mail, ts: v.ts, c }).catch(
                        (e) => {
                            if (e.status === 401 || e.status === 403)
                                throw new Error('say:コードが違うか、期限切れか、もう使われています');
                            throw e;
                        }
                    );
                })
                .then(() => {
                    user.updateProfile({ displayName: v.n }).catch(() => {});
                    return accEnter(user, aid, false);
                });
        })
        .catch((e) => {
            if (user && !acc.aid && e.keep) {
                acc.user = null;
                accAuth().signOut();
            } else if (user && !acc.aid) {
                acc.user = null;
                user.delete().catch(() => accAuth().signOut());
            }
            throw e;
        });
}
function accChangePass(oldPw, newPw) {
    if (!acc.user) return Promise.reject(new Error('say:ログインしてください'));
    if (String(newPw).length < ACC_MIN_PASS)
        return Promise.reject(new Error('say:新しいパスワードは' + ACC_MIN_PASS + '文字以上にしてください'));
    return accAuth()
        .signInWithEmailAndPassword(acc.info.e, oldPw)
        .then((c) => {
            acc.user = c.user;
            return c.user.updatePassword(newPw);
        });
}

// ログインした後にやること(新規・ログイン・復旧・ページを開き直した時の全部)。fresh=登録したばかり
function accEnter(user, aid, fresh, boot) {
    acc.user = user;
    // 名前の持ち主と中身は同時に読む(持ち主でなければ中身はルールで断られる)
    const say = (m) => {
        const e = new Error('say:' + m);
        e.keep = true;
        return e;
    };
    return Promise.all([
        accReq('GET', accPath('accNames', aid)),
        accReq('GET', accPath('accounts', aid)).then(
            (d) => ({ d }),
            (e) => ({ e })
        ),
        fresh ? null : accReq('GET', accPath('accMove', aid)).catch(() => null),
        fresh ? null : accBanGet(aid),
    ])
        .then(([info, D, mv, bn]) => {
            if (info && info.u === user.uid && mv && mv.n)
                throw say('この名前は無期限BANされています。新しい名前「' + mv.n + '」でログインしてください');
            if (info && info.u === user.uid && bn) {
                banHit(bn.until, bn.info);
                throw say('このアカウントはBANされています');
            }
            if (!info || info.u !== user.uid)
                throw new Error(
                    'say:このログインは無効になっています(復旧されたため)。新しいパスワードでログインしてください'
                );
            if (D.e) throw D.e;
            {
                const d = D.d || {};
                if (!boot) accKeepGuest();
                acc.aid = aid;
                acc.name = info.n;
                acc.info = info;
                acc.st = Object.assign({}, ACC_ST0, d.st);
                acc.hist = d.hist || {};
                acc.set = d.set || {};
                if (!fresh) accApplySettings(acc.set);
                acc.saved = accCollect();
                acc.ready = true;
                acc.photo = null;
                dmReset();
                accFetchRank().then(() => {
                    if (accOpenNow) accRender();
                });
                return accLink();
            }
        })
        .then(() => {
            if (boot) {
                localPlayerName = acc.name;
                savePlayerName(acc.name);
            } else
                return changeLocalPlayerName(acc.name).then((r) => {
                    if (r !== 'ok') {
                        localPlayerName = acc.name;
                        savePlayerName(acc.name);
                        publishPresenceMeta();
                    }
                });
        })
        .then(() => {
            accFlushLive();
            accSyncUi();
            acc.oldOk = !boot;
            return accMigReady();
        });
}
// 登録名に禁止ワードが入っているアカウント: その名前は無期限BANで、もう使えない。
//   データ(設定・戦績・履歴・ランク・管理者の印)を引き継いで、新しい名前とパスワードに決め直してもらう
function accMigNeed() {
    return !!acc.aid && ngNameBad(acc.name);
}
function accMigReady() {
    // 管理者が外した言葉を先に読む(最初の一覧だけで決めつけない)
    if (!accMigNeed()) return;
    return (
        ngw.got
            ? Promise.resolve()
            : withTimeout(
                  fsvAuth(0).then(() => fsvRest(0, NG_PATH)),
                  4000
              )
                  .then(ngApply)
                  .catch(() => {})
    ).then(() => {
        accMigTick();
    });
}
function accMigTick() {
    if (!accMigNeed() || ban.on || acc.formBusy || (accOpenNow && acc.view === 'mig')) return;
    if (adminState.open) setAdminPanelOpen(false);
    if (accOpenNow) {
        acc.view = 'mig';
        accRender();
    } else accOpen('mig');
}
setInterval(accMigTick, 3000); // 遊んでいる間に禁止になった時や、試合が終わった時も出す
function accMigrate(name, pw, old) {
    name = accCleanName(name);
    const aid = nameKeyOf(name),
        from = acc.aid,
        oldInfo = acc.info;
    if (!aid) return Promise.reject(new Error('say:新しいユーザーネームを入れてください'));
    if (ngNameBad(name)) return Promise.reject(new Error('say:使えない言葉が入っているため、その名前は使えません'));
    if (String(pw).length < ACC_MIN_PASS)
        return Promise.reject(new Error('say:パスワードは' + ACC_MIN_PASS + '文字以上にしてください'));
    if (!acc.oldOk && !old) return Promise.reject(new Error('say:今のパスワードを入れてください'));
    if (old === pw) return Promise.reject(new Error('say:今と違うパスワードにしてください'));
    const mine = (v) => v && v.u === acc.user.uid && v.f === from; // 途中で切れた時の続き
    return (
        accFetch('GET', accPath('accNames', aid))
            .then((v) => {
                if (v && !mine(v)) throw new Error('say:その名前はもう登録されています');
                return Promise.resolve(v || nameClaim(name))
                    .then((r) => {
                        if (r === 'taken') throw new Error('say:その名前は、いま別の人が使っています');
                    })
                    .then(() =>
                        acc.oldOk
                            ? null
                            : accAuth()
                                  .signInWithEmailAndPassword(oldInfo.e, old)
                                  .then((c) => {
                                      acc.user = c.user;
                                      acc.oldOk = true;
                                  })
                    )
                    .then(() => acc.user.updatePassword(pw))
                    .then(() =>
                        v
                            ? null
                            : accReq('PUT', accPath('accNames', aid), {
                                  u: acc.user.uid,
                                  n: name,
                                  e: oldInfo.e,
                                  ts: oldInfo.ts,
                                  f: from,
                              })
                    );
            })
            .then(() => accSaveNow().catch(() => {}))
            .then(() => accReq('GET', accPath('accounts', from)))
            .then((d) => accReq('PUT', accPath('accounts', aid), d || { st: Object.assign({}, ACC_ST0) }))
            // rankMv は、GASがランクの点数を新しい名前へ移すための頼み(1分以内)
            .then(() =>
                accReq('PATCH', '', {
                    ['accMove/' + from]: { to: aid, n: name, ts: { '.sv': 'timestamp' } },
                    ['rankMv/' + from]: aid,
                })
            )
            .then(() => {
                acc.nameCache = {};
                acc.user.updateProfile({ displayName: name }).catch(() => {});
                accLsSet('breakline_acc_name_v1', name);
                acc.aid = null;
                return accEnter(acc.user, aid, false, true).catch((e) => {
                    acc.aid = from;
                    throw e;
                });
            })
            .then(() => {
                acc.oldOk = true;
                nameRelease(from);
                publishPresenceMeta();
                return nameClaim(name);
            })
            .then(() => {
                rankPing();
                accSyncUi();
            })
    );
}
// 遊ぶサーバー(共通の置き場は別)の管理者は、GASがこの印を見て付ける。s=どのサーバーか
function accSrvAdm(off) {
    return FSV_PLAY.filter((i) => i && fsv.st[i].uid).map((i) =>
        accReq(
            'PUT',
            'srvAdm/' + fsv.st[i].uid,
            Object.assign({ u: acc.user.uid, s: i, ts: { '.sv': 'timestamp' } }, off ? { off: true } : {})
        )
    );
}
// アカウントが管理者かを共通の置き場で確かめて、この端末にも印を付ける。遊ぶサーバーの印はGASが後から付けるので、待たずにここで決める
function accAdmCheck() {
    const u = acc.user && acc.user.uid;
    if (!u) return Promise.resolve();
    const same = () => acc.user && acc.user.uid === u;
    const link = acc.linkP || Promise.resolve(); // 端末の印は、結び終わってからでないとルールに断られる
    return Promise.all([
        accReq('GET', 'admins/' + u),
        accReq('GET', 'miniadmins/' + u),
        accReq('GET', 'mods/' + u).catch(() => null),
    ]).then((v) => {
        const a = v[0] === true,
            m = !a && v[1] === true,
            o = !a && !m && !!v[2]; // 3つとも同時に聞く
        if (!same()) return;
        if (a || m || o)
            link.then(() => Promise.all(FSV_PLAY.map((i) => fsvAuth(i).catch(() => {})))).then(() => {
                if (same()) accSrvAdm().forEach((j) => j.catch(() => {}));
            }); // 遊ぶサーバーの印の頼み。待たない(モデレーターは、共通の置き場ではアカウントの印だけで通る)
        return (
            a || m
                ? link.then(() => accReq('PUT', (a ? 'admins/' : 'miniadmins/') + hubUid(), true)).catch(() => {})
                : Promise.resolve()
        ).then(() => {
            if (!same()) return;
            acc.admin = a;
            acc.mini = m;
            acc.mod = o;
            acc.admOk = true;
            if (o) modWatch();
            else modUnwatch();
            adminSync();
        });
    });
}
// 遊ぶサーバーの印がまだ無い時は、付くまで頼み直す(管理者でなくなっていれば、ここで外れる)。確かめるのに失敗した時もやり直す
let accAdmT = 0;
setInterval(() => {
    if (
        !acc.linked ||
        !acc.user ||
        fsv.moving ||
        !fbAuthUid ||
        (acc.admOk && !((acc.admin || acc.mini || acc.mod) && !adminBy.srv))
    ) {
        accAdmT = 0;
        return;
    }
    if (++accAdmT % 4 === 1) accAdmCheck().catch(() => {});
}, 10000);
// この端末の匿名UIDを、アカウントに結ぶ。管理者のアカウントなら端末も管理者にする
function accLink() {
    const link = fsvAuth(0)
        .then((g) => {
            const put = () => accReq('PUT', 'accOf/' + g, { a: acc.aid, u: acc.user.uid });
            return put()
                .catch(() => accAnonReq('DELETE', 'accOf/' + g).then(put))
                .then(() => {
                    acc.linked = true;
                });
        })
        .catch((e) => {
            console.warn('アカウントとこの端末を結べませんでした', e);
        });
    acc.linkP = link;
    const adm = accAdmCheck().catch(() => {}); // 結び終わるのを待たずに、管理者かどうかを聞き始める(失敗したら、下の10秒ごとの確かめ直しが拾う)
    return link.then(() => (gate.on ? Promise.race([adm, rlWait(1500)]) : adm)); // 入口では、返事が遅い時に入るのを待たせない
}
function accKeepGuest() {
    const o = { name: localPlayerName, k: {} };
    for (const d of ACC_KEYS) o.k[d.k] = accLs(d.k);
    accLsSet(ACC_GUEST_KEEP_KEY, JSON.stringify(o));
    acc.guest = o;
}
function accLogout() {
    if (duel.active) return Promise.reject(new Error('say:試合中はログアウトできません'));
    qmCancel();
    const g = hubUid();
    return accSaveNow()
        .catch(() => {})
        .then(() =>
            acc.admin || acc.mini || acc.mod ? Promise.all(accSrvAdm(true).map((j) => j.catch(() => {}))) : null
        )
        .then(() =>
            acc.admin
                ? accReq('DELETE', 'admins/' + g).catch(() => {})
                : acc.mini
                  ? accReq('DELETE', 'miniadmins/' + g).catch(() => {})
                  : null
        )
        .then(() => accReq('DELETE', 'accOf/' + g).catch(() => {}))
        .then(() => accAuth().signOut())
        .catch(() => {})
        .then(() => {
            acc.user = acc.aid = acc.info = acc.st = acc.rank = acc.photo = null;
            acc.name = '';
            acc.hist = {};
            acc.set = {};
            acc.ready = acc.admin = acc.mini = acc.mod = acc.linked = acc.admOk = false;
            adminBy.a = adminBy.m = false;
            modUnwatch();
            adminSync();
            dmReset();
            recReset(); // 印が消えるのを待たずに外す

            // ゲストの設定と名前に戻す
            let o = acc.guest;
            try {
                o = o || JSON.parse(accLs(ACC_GUEST_KEEP_KEY) || 'null');
            } catch (e) {}
            if (o && o.k)
                for (const d of ACC_KEYS) {
                    const v = o.k[d.k];
                    if (v === accLs(d.k)) continue;
                    accLsSet(d.k, v);
                    if (typeof v === 'string') {
                        try {
                            d.ap(v);
                        } catch (e) {}
                    }
                }
            const nm = o && o.name && nameKeyOf(o.name) ? o.name : 'Player-' + localPlayerId.slice(0, 4);
            return accNameTaken(nameKeyOf(nm)).then((t) =>
                changeLocalPlayerName(t ? 'Player-' + localPlayerId.slice(0, 4) : nm)
            );
        })
        .then(() => accSyncUi());
}
// ページを開いた時、前のログインが残っていれば入り直す(つながる前に1回だけ。長くても6秒で諦めてゲストで入る)
function accBoot() {
    if (acc.bootP) return acc.bootP;
    if (fullyOffline) return Promise.resolve();
    acc.bootP = withTimeout(
        new Promise((res) => {
            const un = accAuth().onAuthStateChanged(
                (u) => {
                    un();
                    res(u);
                },
                () => res(null)
            );
        }).then((u) => {
            const nm = u && (u.displayName || accLs('breakline_acc_name_v1'));
            if (!nm || acc.aid) return;
            return accEnter(u, nameKeyOf(nm), false, true);
        }),
        9000
    ).catch((e) => {
        console.warn('アカウントに入り直せませんでした', e);
        if (/^say:/.test(e && e.message)) {
            acc.user = null;
            try {
                accAuth().signOut();
            } catch (x) {}
            appendChatLine('', e.message.slice(4), 'system');
        }
    });
    return acc.bootP;
}
