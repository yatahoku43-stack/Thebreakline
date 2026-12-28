const PLAYER_NAME_STORAGE_KEY = 'breakline_player_name_v1';
const PLAYER_NAME_MAX_LENGTH = 16;
function loadSavedPlayerName() {
    try {
        const s = localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
        if (s) return String(s).trim().slice(0, PLAYER_NAME_MAX_LENGTH);
    } catch (e) {}
    return '';
}
function savePlayerName(name) {
    try {
        localStorage.setItem(PLAYER_NAME_STORAGE_KEY, name);
    } catch (e) {}
}

let localPlayerName = (() => {
    const saved = loadSavedPlayerName();

    if (saved) return saved;
    // 聞かずに自動で決める(設定で変えられる)。次も同じ名前になるように覚えておく
    const auto = 'Player-' + localPlayerId.slice(0, 4);
    savePlayerName(auto);
    return auto;
})();

// 名前は同じものを2人が使えない(ロビーでも試合中でも)。names/<名前> = { u: UID, n: 名前, ts }
//   名前を使っている間だけ置いて、切断したら onDisconnect で消える。大文字小文字・全角半角・空白の違いは同じ名前として扱う
const NAME_CLAIM_PATH = 'names';
const NAME_HEARTBEAT_MS = 40000;
const ONLINE_ACTIVE_MS = 90000,
    ONLINE_BEAT_MS = 25000; // 人数に数えるのは、画面を開いていて90秒以内に心拍があった人だけ(前の版の心拍は40秒ごと)
const NAME_STALE_MS = 180000; // 持ち主の心拍(40秒ごとに ts を更新)が3分止まっていたら、もういない扱い(ルール側も同じ)
let nameServerOffset = 0; // サーバー時刻との差(ts の古さを測るのに使う)
let nameClaimedKey = null;
// online/<UID>/<つながりID> = つながっている間だけある印(切断するとサーバーが消す)。つなぎ直すたびに置き直す
//   名前の持ち主の印が無ければ、その人はもういないので、名前が残っていても取ってよい(ルール側も同じ判定)
const ONLINE_PATH = 'online';
let onlineMarkOn = false,
    onlineMarkRefs = null;
function stopOnlineMark() {
    const o = onlineMarkRefs;
    onlineMarkOn = false;
    onlineMarkRefs = null;
    if (!o) return;
    try {
        o.off.off('value', o.offCb);
        o.con.off('value', o.conCb);
        if (o.mark) o.mark.remove().catch(() => {});
        if (o.act) o.act.remove().catch(() => {});
    } catch (e) {}
}
function startOnlineMark() {
    if (
        onlineMarkOn ||
        !fbAuthUid ||
        fullyOffline ||
        typeof firebase === 'undefined' ||
        typeof firebase.database !== 'function'
    )
        return;
    onlineMarkOn = true;
    try {
        const db = fbDatabase(),
            uid = fbAuthUid;
        const o = (onlineMarkRefs = {
            off: db.ref('.info/serverTimeOffset'),
            con: db.ref('.info/connected'),
            mark: null,
        });
        // 同じ人がタブを2つ開いていても、片方を閉じた時にもう片方の印まで消えないよう、つながりごとに別の印を置く
        o.offCb = (snap) => {
            nameServerOffset = +snap.val() || 0;
            try {
                localStorage.setItem('breakline_srv_offset_v1', String(Math.round(nameServerOffset)));
            } catch (e) {}
        };
        o.conCb = (snap) => {
            o.up = snap.val() === true;
            if (snap.val() !== true || onlineMarkRefs !== o) return;
            // 切れる直前に送りかけだった印は、つなぎ直した後に「切れたら消す」の予約なしで書かれて、ずっと残る。前の印は必ず消してから置く
            if (o.mark) o.mark.remove().catch(() => {});
            if (o.act) o.act.remove().catch(() => {});
            const ref = (o.mark = db.ref(ONLINE_PATH + '/' + uid).push()),
                act = (o.act = db.ref(ONLINE_PATH + '/' + uid + '/' + ACT_KEY + ref.key));
            o.actOk = o.actOn = false;
            act.onDisconnect()
                .remove()
                .then(() => {
                    if (o.act === act && onlineMarkRefs === o) {
                        o.actOk = true;
                        onlineBeat();
                    }
                })
                .catch(() => {});
            ref.onDisconnect()
                .remove()
                .then(() => {
                    if (o.mark === ref && onlineMarkRefs === o) return ref.set(firebase.database.ServerValue.TIMESTAMP);
                })
                .catch(() => {});
        };
        o.off.on('value', o.offCb);
        o.con.on('value', o.conCb);
    } catch (e) {
        onlineMarkOn = false;
    }
}
// 印の心拍。つながっている印はいつも更新し、遊んでいる印は「画面が見えていて5分以内に触った」時だけ置く。裏に回したらすぐ外す(人数から消える)
let lastInputAt = Date.now();
for (const n of ['pointerdown', 'pointermove', 'mousemove', 'touchstart', 'keydown', 'wheel'])
    window.addEventListener(
        n,
        (e) => {
            if (/move$/.test(n) && !e.movementX && !e.movementY) return;
            /* 画面が動くだけでブラウザが出す、動いていないマウス移動は数えない */ const now = Date.now(),
                back = now - lastInputAt > ACT_IDLE_MS;
            lastInputAt = now;
            if (back) onlineBeat();
        },
        { capture: true, passive: true }
    );
function onlineBeat() {
    const o = onlineMarkRefs;
    if (!o || !o.mark || !o.up) return;
    const now = firebase.database.ServerValue.TIMESTAMP;
    o.mark.set(now).catch(() => {});
    if (!o.actOk) return;
    if (document.visibilityState !== 'hidden' && Date.now() - lastInputAt < ACT_IDLE_MS) {
        o.actOn = true;
        o.act.set(now).catch(() => {});
    } else if (o.actOn) {
        o.actOn = false;
        o.act.remove().catch(() => {});
    }
}
function nameKeyOf(name) {
    let k = String(name || '')
        .normalize('NFKC')
        .trim()
        .replace(/\s+/g, ' ')
        .toLowerCase();
    if (!k) return '';
    return encodeURIComponent(k)
        .replace(/\./g, '%2E')
        .replace(/\*/g, '%2A')
        .replace(/!/g, '%21')
        .replace(/'/g, '%27')
        .replace(/\(/g, '%28')
        .replace(/\)/g, '%29')
        .replace(/~/g, '%7E');
}
// 'ok'(自分のものにできた) / 'taken'(ほかの人が使っている) / 'unknown'(確認できない: オフライン・サーバーの許可が無い。この時は止めない)
function nameClaim(name) {
    const key = nameKeyOf(name);
    if (
        !key ||
        fullyOffline ||
        !fbAuthUid ||
        typeof firebase === 'undefined' ||
        typeof firebase.database !== 'function'
    )
        return Promise.resolve('unknown');
    if (acc.aid !== key && acc.nameSkip !== key)
        return accNameTaken(key).then((t) => {
            if (t) {
                acc.regName = key;
                return 'taken';
            }
            return nameClaimRaw(name, key);
        });
    return nameClaimRaw(name, key);
}
// 自分の名前の登録を見張る。同じ名前で開き直すと、前の接続が切れた時の「切れたら消す」が今の登録まで消してしまい、
//   次の心拍(最大40秒)までチャットがルールに断られていた。消えたらすぐ取り直す
let nameWatch = null;
function nameUnwatch() {
    const w = nameWatch;
    nameWatch = null;
    if (w) {
        try {
            w.ref.off('value', w.cb);
        } catch (e) {}
        clearTimeout(w.t);
    }
}
function nameWatchStart(key, ref) {
    if (nameWatch && nameWatch.key === key && nameWatch.uid === fbAuthUid && nameWatch.srv === fsv.cur) return;
    nameUnwatch();
    const w = (nameWatch = { key, ref, uid: fbAuthUid, srv: fsv.cur, t: 0, at: 0 });
    w.cb = (snap) => {
        const v = snap.val();
        if (nameWatch !== w || (v && v.u === w.uid)) return;
        clearTimeout(w.t);
        w.t = setTimeout(
            () => {
                // 書けない時に連打しないよう、3秒に1回まで
                if (nameWatch !== w || nameClaimedKey !== key || nameKeyOf(shownName()) !== key) return;
                w.at = Date.now();
                nameKeep();
            },
            Math.max(150, 3000 - (Date.now() - w.at))
        );
    };
    ref.on('value', w.cb, () => {});
}
function nameClaimRaw(name, key, again) {
    let ref;
    try {
        ref = fbDatabase().ref(NAME_CLAIM_PATH + '/' + key);
    } catch (e) {
        return Promise.resolve('unknown');
    }
    const uid = fbAuthUid;
    startOnlineMark();
    // ほかの人が使っている(その人がまだつながっている)か。持ち主がもういなければ空いている扱い
    //   ・心拍(ts)が3分止まっていれば、つながりの印が残っていても空き(画面ロックや回線落ちで、サーバーが切断に気づくまで印が残る)
    //   ・印を読めなかった時は「使われている」にしない(ここで止めると、本当は誰もいないのに弾き続ける)。取れるかはルールが決める
    const other = (v) => {
        if (!(v && v.u && v.u !== uid)) return Promise.resolve(false);
        if (acc.aid === key && acc.linked && fsv.cur === 0) return Promise.resolve(false); // 登録した本人は、別の端末で使っていても取り返せる(ルール側も同じ)
        if (typeof v.ts === 'number' && Date.now() + nameServerOffset - v.ts > NAME_STALE_MS)
            return Promise.resolve(false);
        return fbDatabase()
            .ref(ONLINE_PATH + '/' + v.u)
            .once('value')
            .then(
                (o) => o.exists(),
                () => false
            );
    };
    return ref
        .once('value')
        .then(
            (snap) =>
                other(snap.val()).then((taken) => {
                    if (taken) return 'taken';
                    return ref
                        .set({
                            u: uid,
                            n: String(name).slice(0, PLAYER_NAME_MAX_LENGTH),
                            ts: firebase.database.ServerValue.TIMESTAMP,
                        })
                        .then(
                            () => {
                                ref.onDisconnect().remove();
                                nameClaimedKey = key;
                                nameWatchStart(key, ref);
                                return 'ok';
                            },
                            () =>
                                ref
                                    .once('value')
                                    .then((s2) => other(s2.val()))
                                    .then((t2) => {
                                        if (t2) return 'taken';
                                        if (again) return 'unknown';
                                        // 誰も使っていないのに断られた: 登録済みの名前で、本人の印(accOf)が無い。本人なら結び直し、違えば使えない名前として扱う
                                        if (acc.aid === key)
                                            return fsv.cur === 0
                                                ? accLink().then(() => nameClaimRaw(name, key, true))
                                                : 'unknown';
                                        delete acc.nameCache[key];
                                        return accNameTaken(key).then((t) => {
                                            if (t) acc.regName = key;
                                            return t ? 'taken' : 'unknown';
                                        });
                                    })
                                    .catch(() => 'unknown')
                        );
                }),
            () => 'unknown'
        )
        .catch(() => 'unknown');
}
function nameRelease(key) {
    if (nameWatch && nameWatch.key === key) nameUnwatch();
    if (!key || !fbAuthUid || typeof firebase === 'undefined' || typeof firebase.database !== 'function') return;
    try {
        const ref = fbDatabase().ref(NAME_CLAIM_PATH + '/' + key);
        ref.onDisconnect().cancel();
        ref.once('value')
            .then((snap) => {
                const v = snap.val();
                if (v && v.u === fbAuthUid) ref.remove();
            })
            .catch(() => {});
    } catch (e) {}
}
// ログイン直後: いま使っている名前を取る。取られていたら、空いている名前になるまで入れ直してもらう(最初の名前決めも同じ)
function nameClaimInitial() {
    if (fullyOffline) return Promise.resolve();
    if (fsv.quiet) return alsClaim(); // 試合のために別のサーバーへ来ただけなので、かぶっていても入れ直させない
    const fallback = 'Player-' + localPlayerId.slice(0, 4);
    const tryName = (name, n) =>
        (name !== fallback && !acc.aid && ngNameBad(name) ? Promise.resolve('ng') : nameClaim(name)).then((r) => {
            if (acc.aid && nameKeyOf(name) === acc.aid) {
                localPlayerName = acc.name;
                return;
            }
            if (r !== 'taken' && r !== 'ng') {
                if (name !== localPlayerName) {
                    localPlayerName = name;
                    savePlayerName(name);
                }
                return;
            }
            if (gate.on) {
                // 入口では聞かない。今回だけ自動の名前にして、入ってから知らせる(覚えている名前は消さない)
                if (n >= 5) return;
                gate.note =
                    '「' +
                    name +
                    '」は' +
                    (r === 'ng'
                        ? '使えない言葉が入っている'
                        : acc.regName === nameKeyOf(name)
                          ? '登録された名前の'
                          : '今ほかの人が使っている') +
                    'ため、「' +
                    fallback +
                    '」で入りました。名前は設定で変えられます';
                localPlayerName = fallback;
                return tryName(fallback, 99);
            }
            if (n >= 5) return tryName(fallback, 99);
            let input = null;
            try {
                input = window.prompt(
                    '「' +
                        name +
                        '」は、' +
                        (r === 'ng'
                            ? '使えない言葉が入っているので使えないよ。'
                            : acc.regName === nameKeyOf(name)
                              ? '登録された名前なので使えないよ(本人なら、入ってから「アカウント」でログインしてね)'
                              : 'いま別の人が使っているよ') +
                        '。別のプレイヤー名を入力してください',
                    ''
                );
            } catch (e) {}
            const next = String(input || '')
                .trim()
                .slice(0, PLAYER_NAME_MAX_LENGTH);
            return tryName(next || fallback, n + 1);
        });
    // 引っかかった時だけ、管理者が外した言葉を先に読む(最初の一覧だけで決めつけない)
    const pre =
        !ngw.got && ngNameBad(localPlayerName)
            ? withTimeout(fsvRest(0, NG_PATH), 3000)
                  .then(ngApply)
                  .catch(() => {})
            : Promise.resolve();
    return pre.then(() => tryName(localPlayerName, 0)).then(() => (alsOn() ? alsClaim() : undefined));
}
setInterval(onlineBeat, ONLINE_BEAT_MS);
document.addEventListener('visibilitychange', onlineBeat);
setInterval(() => {
    const el = document.getElementById('settings-server-value');
    if (el && el.offsetParent && document.visibilityState !== 'hidden') syncServerSettingUi();
}, 10000); // 設定を開いている間は数え直す
// ---------- 表示名(接頭辞 als*) ----------
//   画面に出す名前の扱い。記録に使う名前とは分けておく
//   チャットのルールは names/<名前> を今使っている本人かを見るので、出す名前の方を取っておく
const ALS_KEY = 'breakline_admin_alias_v1',
    ALS_WAIT_MS = 25000;
var als = { n: '', ok: false, last: null, ui: null, t: 0 }; // ok = 使えるかどうかが決まった
try {
    als.n = String(localStorage.getItem(ALS_KEY) || '')
        .trim()
        .slice(0, 16);
} catch (e) {}
function alsOn() {
    return !!als.n && (adminReal() || !als.ok);
}
function shownName() {
    return alsOn() ? als.n : localPlayerName;
}
// 名前を取る。前に取っていた名前は放す
function alsClaim() {
    const n = shownName(),
        old = nameClaimedKey,
        key = nameKeyOf(n);
    return nameClaim(n).then((r) => {
        if (r === 'ok' && old && old !== key && nameClaimedKey === key) nameRelease(old);
        if (r === 'taken' && alsOn() && n === als.n) {
            // 使えなくなった(覚えている分は消さない)
            als.n = '';
            appendChatLine('', '表示名「' + n + '」は使われているため、元の名前に戻しました', 'system');
            alsSync();
            return nameClaim(localPlayerName);
        }
        return r;
    });
}
// 出す名前が変わっていたら、在室情報と名前の登録を直す
function alsSync() {
    const n = shownName();
    alsUi();
    if (als.last === null) {
        als.last = n;
        if (!als.n) return;
    } else if (als.last === n) return;
    als.last = n;
    publishPresenceMeta();
    alsClaim().catch(() => {});
}
function alsStart() {
    if (!als.t)
        als.t = setTimeout(() => {
            als.ok = true;
            alsSync();
        }, ALS_WAIT_MS);
}
function alsSave(n) {
    als.n = n;
    try {
        if (n) localStorage.setItem(ALS_KEY, n);
        else localStorage.removeItem(ALS_KEY);
    } catch (e) {}
}
function alsSet(v) {
    const n = accCleanName(v);
    if (!adminReal()) return Promise.resolve('no');
    if (!n || nameKeyOf(n) === nameKeyOf(localPlayerName)) {
        const was = !!als.n;
        alsSave('');
        als.last = null;
        publishPresenceMeta();
        if (was && adminBadgeHide) setAdminBadgeHide(false);
        return alsClaim().then(() => {
            als.last = shownName();
            return 'off';
        });
    }
    if (ngNameBad(n)) return Promise.resolve('ng');
    if (n === als.n) return Promise.resolve('ok');
    const old = nameClaimedKey,
        key = nameKeyOf(n);
    return nameClaim(n).then((r) => {
        if (r === 'taken') return r;
        if (r === 'unknown' && !fullyOffline) return r;
        alsSave(n);
        als.last = n;
        if (old && old !== key) nameRelease(old);
        if (!adminBadgeHide) setAdminBadgeHide(true);
        else publishPresenceMeta(); // バッジも合わせる
        return 'ok';
    });
}
// 設定の「ユーザーネーム」の下に出す欄
function alsUi() {
    const row = document.getElementById('settings-username-row');
    if (!row) return;
    let el = als.ui;
    if (!el) {
        if (!adminReal()) return;
        el = als.ui = document.createElement('div');
        el.className = 'settings-row settings-row-slider';
        el.innerHTML =
            '<div class="settings-slider-head"><div><div class="settings-row-label">表示名(管理者)</div><div class="settings-row-desc"></div></div></div><div class="settings-slider-line"><input type="text" id="settings-alias-input" maxlength="16" placeholder="空にすると元の名前" aria-label="表示名" /><button class="settings-action-btn" type="button">変更する</button></div>';
        row.after(el);
        const inp = el.querySelector('input'),
            b = el.querySelector('button');
        let busy = false;
        const go = () => {
            if (busy) return;
            busy = true;
            b.textContent = '確認中…';
            alsSet(inp.value)
                .then(
                    (r) => {
                        b.textContent =
                            {
                                ok: '変更しました',
                                off: '元に戻しました',
                                taken: 'その名前は使われています',
                                ng: '使えない言葉が入っています',
                            }[r] || '変更できませんでした';
                        if (r === 'ok' || r === 'off') alsUi();
                    },
                    () => {
                        b.textContent = '変更できませんでした';
                    }
                )
                .then(() => {
                    busy = false;
                    setTimeout(() => {
                        if (!busy) b.textContent = '変更する';
                    }, 2000);
                });
        };
        b.addEventListener('click', (e) => {
            e.preventDefault();
            go();
        });
        inp.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Enter') {
                e.preventDefault();
                go();
                inp.blur();
            }
        });
    }
    el.style.display = adminReal() ? '' : 'none';
    const inp = el.querySelector('input');
    if (document.activeElement !== inp) inp.value = als.n;
    el.querySelector('.settings-row-desc').textContent = alsOn()
        ? '今は「' +
          als.n +
          '」として見えています。アカウント・ランク・管理の記録は「' +
          localPlayerName +
          '」のままです。'
        : 'ほかの人に見える名前だけを変えます。変えると管理者バッジも隠れます。';
}

let nameRetakePending = false;
setInterval(() => {
    if (!fbAuthUid || fullyOffline) return;
    onlineBeat();
    nameKeep();
}, NAME_HEARTBEAT_MS);
// 名前を取り直す。結果は nameClaim と同じ
function nameKeep() {
    if (!localPlayerName) return Promise.resolve('unknown');
    if (alsOn()) return alsClaim();
    return nameClaim(localPlayerName).then((r) => {
        // 切れていた間に、ほかの人に名前を取られていた。試合中は終わってから、名前を入れ直してもらう
        const ng = r !== 'taken' && ngNameBad(localPlayerName);
        if ((r !== 'taken' && !ng) || nameRetakePending || fsv.quiet || acc.aid) return r;
        nameRetakePending = true;
        const ask = () => {
            if (typeof duel !== 'undefined' && duel.active) {
                setTimeout(ask, 5000);
                return;
            }
            try {
                appendChatLine(
                    '',
                    '「' +
                        localPlayerName +
                        '」は、' +
                        (ng
                            ? '使えない言葉が入っています。別の名前にしてください'
                            : acc.regName === nameKeyOf(localPlayerName)
                              ? '登録された名前です。本人ならログインするか、別の名前にしてください'
                              : '別の接続で使われています。別の名前にしてください'),
                    'system'
                );
            } catch (e) {}
            nameClaimInitial()
                .catch(() => {})
                .then(() => {
                    nameRetakePending = false;
                    if (typeof publishPresenceMeta === 'function') publishPresenceMeta();
                });
        };
        ask();
        return r;
    });
}

// 'ok' / 'empty' / 'taken'
function changeLocalPlayerName(newName) {
    const trimmed = String(newName || '')
        .trim()
        .slice(0, PLAYER_NAME_MAX_LENGTH);
    if (!trimmed) return Promise.resolve('empty');
    if (acc.aid && nameKeyOf(trimmed) !== acc.aid) return Promise.resolve('locked'); // ログイン中は登録名で固定
    if (!acc.aid && ngNameBad(trimmed)) return Promise.resolve('ng');
    const oldKey = nameKeyOf(localPlayerName),
        newKey = nameKeyOf(trimmed);
    return nameClaim(trimmed).then((r) => {
        if (r === 'taken') return 'taken';
        localPlayerName = trimmed;
        savePlayerName(trimmed);
        if (r === 'ok' && oldKey && oldKey !== newKey) nameRelease(oldKey);
        if (alsOn()) alsClaim().catch(() => {});
        if (typeof publishPresenceMeta === 'function') publishPresenceMeta();
        return 'ok';
    });
}

const REMOTE_PLAYER_COLORS = [0xf0f0f0, 0x6ec6ff, 0xffb74d, 0x81c784, 0xf06292, 0xba68c8, 0x4dd0e1, 0xffd54f];
