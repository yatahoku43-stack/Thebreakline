function memoPages() {
    const R = [
        {
            t: '指示のしかた',
            how: [
                ['手を2回たたく', '拳を持って、眺めるボタン。近くの職員が来ます'],
                [
                    '会話の窓で頼む',
                    isMobileDevice()
                        ? '左の「会話」から、文字かボタンで頼みます'
                        : 'X で開きます。文字でも、ボタンでも頼めます',
                ],
                ['番号をつける', '「42番、椅子を出して」。その人が動きます'],
                ['部署で呼ぶ', '「警備を呼んで」「技術を呼んで」'],
                ['言い方は自由', '次のページからの言葉が入っていれば、伝わります'],
                ['ふつうの会話', '頼む形でなければ、職員は反応しません'],
            ],
        },
    ];
    CRW_CAT.forEach((c, i) => {
        const L = CRW_ORD.filter((o) => o[3] === i && o[6] && crwMay(o[4])).map((o) => [o[5], o[6]]);
        if (i === 5)
            L.push(
                [
                    '行ける所',
                    CRW_ROOM.slice(0, 6)
                        .map((r) => r[1])
                        .join('・'),
                ],
                [
                    '',
                    CRW_ROOM.slice(6)
                        .map((r) => r[1])
                        .join('・'),
                ]
            );
        for (let k = 0; k < L.length; k += 8)
            R.push({ t: c + (L.length > 8 ? ' ' + (k / 8 + 1) : ''), how: L.slice(k, k + 8) });
    });
    R.push({
        t: '職員の番号',
        how: CRW_DN.map((d, i) => [
            d,
            CRW.filter((c) => c.d === i)
                .map((c) => crwNo(c.n))
                .join('  ') +
                '　' +
                ['司令のそば・記録', '試合と電車', '見張りと改札', '機械と試作', '受付と備品', '清掃と食堂'][i],
            CRW_DEP[i],
        ]),
    });
    return R;
}

function memoDraw() {
    const k = memo.c.getContext('2d'),
        W = 1200,
        H = 860,
        P = memo.pages[memo.pg] || memo.pages[0];
    k.fillStyle = '#f3efe2';
    k.fillRect(0, 0, W, H);
    k.fillStyle = 'rgba(70,110,150,.16)';
    for (let y = 188; y < H - 40; y += 78) k.fillRect(40, y + 66, W - 80, 2);
    k.fillStyle = '#b4541c';
    k.fillRect(0, 0, W, 14);
    k.textBaseline = 'middle';
    k.textAlign = 'left';
    k.fillStyle = '#1b2128';
    k.font = '900 58px sans-serif';
    k.fillText(P.t, 48, 96, 760);
    arkLogo(k, 'word', W - 190, 78, 34, '#b4541c');
    k.textAlign = 'right';
    k.font = '700 28px sans-serif';
    k.fillStyle = '#6b6252';
    k.fillText(memo.pg + 1 + ' / ' + memo.pages.length, W - 48, 128);
    k.fillStyle = '#1b2128';
    k.fillRect(48, 150, W - 96, 4);
    k.textAlign = 'left';
    P.how.forEach(([a, b, c], i) => {
        const y = 218 + i * 78;
        if (c) {
            k.fillStyle = c;
            k.fillRect(48, y - 22, 12, 44);
        }
        k.fillStyle = '#16202c';
        k.font = '800 37px sans-serif';
        k.fillText(a, c ? 74 : 48, y, 448);
        k.fillStyle = '#4a4234';
        k.font = '600 31px sans-serif';
        k.fillText(b, 514, y, W - 562);
    });
    memo.tx.needsUpdate = true;
}

function memoMake() {
    const c = (memo.c = document.createElement('canvas'));
    c.width = 1200;
    c.height = 860;
    const t = (memo.tx = new THREE.CanvasTexture(c));
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 8;
    const R = (memo.rig = new THREE.Group()),
        B = (memo.b = new THREE.Group()),
        box = (w, h, d, col, x, y, z) =>
            hqAdd(B, new THREE.BoxGeometry(w, h, d), hqMat({ color: col, fog: false }), x, y, z);
    R.userData.noMerge = R.userData.noCull = R.userData.hqKeep = true;
    box(0.63, 0.47, 0.008, 0x6b4a2c, 0, 0, -0.008);
    box(0.6, 0.43, 0.003, 0xd9d3c2, 0.002, -0.008, -0.003);
    memo.p = hqAdd(B, new THREE.PlaneGeometry(0.6, 0.43), hqMat({ map: t, fog: false }), 0, -0.006, 0.001);
    box(0.15, 0.03, 0.012, 0x9aa2aa, 0, 0.224, 0.004);
    box(0.06, 0.022, 0.014, 0x7c848c, 0, 0.242, 0.005);
    R.add(B);
    memo.arm = [dnArmMesh(), dnArmMesh()];
    for (const a of memo.arm) R.add(a);
    R.scale.setScalar(0.42);
    lobbyGroup.add(R);
}

function memoOpen(v) {
    if (v && !crwStaffZone()) return;
    if (!!v === memo.on) return;
    memo.on = !!v;
    if (v) {
        if (!memo.rig) memoMake();
        memo.pages = memoPages();
        memo.pg = Math.min(memo.pg, memo.pages.length - 1);
        memoDraw();
    }
    document.body.classList.toggle('memo-on', memo.on);
    if (crw.ui) crw.ui.bar.style.display = v ? 'flex' : 'none';
    snxPlay('cloth', { vol: 0.5 });
}

function memoFlip(d) {
    if (!memo.on) return;
    const n = memo.pages.length;
    memo.pg = (memo.pg + d + n) % n;
    memo.fl = d;
    memoDraw();
    arkSnd('unlock', player.position, 9, 0.12);
}

function memoTick(dt) {
    const M = memo;
    if (M.on && (!crwStaffZone() || pvp.isDown || crw.open || isLoadoutScreenOpen() || sec.paOpen || adminState.open))
        memoOpen(false);
    M.k += ((M.on ? 1 : 0) - M.k) * Math.min(1, dt * 10);
    if (!M.rig) return;
    M.rig.visible = M.k > 0.02;
    if (!M.rig.visible) return;
    M.fl *= Math.max(0, 1 - dt * 9);
    const e = M.k,
        T = performance.now() / 1000,
        mv = state.moveForward || state.moveBackward ? 1 : 0,
        asp = Math.min(1, camera.aspect / 1.35),
        z = -0.415 / asp,
        y = -0.022 - (1 - e) * 0.55 + Math.sin(T * 1.3) * 0.0015 + Math.sin(T * 8) * 0.004 * mv;
    M.rig.position.copy(camera.position);
    M.rig.quaternion.copy(camera.quaternion);
    M.b.position.set(0, y, z);
    M.b.rotation.set(-0.16 - (1 - e) * 0.7, M.fl * 0.12, M.fl * -0.03);
    const hc = (player.userData && player.userData.bodyColorHex) || 0xf0f0f0,
        fp = !state.thirdPerson;
    M.arm.forEach((a, i) => {
        const s = i ? -1 : 1;
        a.userData.sk.color.setHex(hc);
        dnArmSet(a, s * 0.322, y - 0.11, z + 0.02, s, fp);
    });
}

function stfmAll() {
    const N = {
        walk: '移動中',
        type: '作業中',
        craft: '作業中',
        work: '作業中',
        note: '点検中',
        guard: '警備中',
        mop: '清掃中',
        cook: '調理中',
        eat: '食事中',
        smoke: '休憩中',
        sleep: '仮眠中',
        talk: '打合せ',
        ride: '乗車中',
        wait: '電車待ち',
        bow: '応対中',
        attn: '応対中',
    };
    return CRW.map((c, i) => {
        const a = crw.a[i],
            on = !!(a && a.on);
        return [
            crwNo(c.n),
            !on ? '勤務時間外' : a.q.length ? '応対中' : a.arr ? N[a.ps] || '勤務中' : '移動中',
            on,
            CRW_DEP[c.d],
        ];
    });
}

function stfmAllSet(v, t) {
    if (v) {
        if (!crw.all) {
            crw.all = 1;
            crw.allT = t;
            crw.endT = 0;
            crw.full = 0;
        }
    } else if (crw.all) {
        crw.all = 0;
        crw.endT = t;
    }
}

function crwPhotoTick(T) {
    const P = crw.photo;
    if (!P) return;
    const A = crw.a.filter((a) => P.n.includes(a.c.n)),
        ok = A.filter((a) => a.arr).length >= A.length * 0.9 || T - P.t > 14;
    if (!A.length || T - P.t > 40) {
        crw.photo = null;
        return;
    }
    if (P.k === 0 && ok) {
        P.k = 1;
        P.at = T;
        crwSay(A[0], 'それでは、撮ります。はい――', 2, 1);
    }
    if (P.k >= 1) for (const a of A) if (a.arr && T - P.at > 1.6) a.ov = 'peace';
    if (P.k === 1 && T - P.at > 2.4) {
        P.k = 2;
        A.slice(0, 5).forEach((a) => crwSay(a, 'チーズ!', 1.6));
    }
    if (P.k === 2 && T - P.at > 3.2) {
        P.k = 3;
        arkSnd('unlock', player.position, 9, 0.5);
        const d = document.createElement('div');
        d.style.cssText =
            'position:fixed;inset:0;background:#fff;opacity:.9;transition:opacity .7s;pointer-events:none;z-index:45';
        document.body.appendChild(d);
        setTimeout(() => {
            d.style.opacity = 0;
        }, 60);
        setTimeout(() => d.remove(), 900);
    }
    if (P.k === 3 && T - P.at > 5.2) {
        crw.photo = null;
        A.forEach((a) => {
            a.q = [{ pose: 'bow', dur: 1.3 }];
        });
        crwSay(A[0], 'いい写真になりました!', 2.6, 1);
    }
}

function crwTick(dt) {
    const p = player.position,
        zone = crwChatZone(),
        stz = crwStaffZone(),
        deep = p.y < -46;
    memoTick(dt);
    if (zone && !crw.ui) crwUiMake();
    if (crw.ui) {
        const v = zone && !pvp.isDown && !isLoadoutScreenOpen() && !sec.paOpen && !adminState.open;
        crw.ui.b.style.display = v ? 'block' : 'none';
        crw.ui.m.style.display = v && stz ? 'block' : 'none';
        if (crw.open && crw.ui.stz !== stz) {
            crw.ui.stz = stz;
            crwUiBtns();
        }
        if (crw.open && (!v || (blIsLocked() && performance.now() - crw.opT > 500))) crwOpen(false);
        const m = isMobileDevice() ? '' : ' X';
        if (crw.ui.k !== m) {
            crw.ui.k = m;
            crw.ui.b.lastChild.textContent = '会話' + m;
            crw.ui.m.lastChild.textContent = 'メモ' + (m ? ' M' : '');
        }
    }
    if (!deep || !trn.g.A || !ark.g[11]) {
        if (crw.g) {
            crw.g.visible = false;
            if (!deep) {
                crw.out = (crw.out || 0) + dt;
                if (crw.out > 30) {
                    for (const a of crw.a) {
                        a.q.length = 0;
                        a.on = false;
                        a.seen = false;
                        a.k = '';
                    }
                    while (crw.ch.length) crwChairOff(crw.ch[0]);
                    crw.all = 0;
                    crw.allT = crw.endT = 0;
                    crw.inH = false;
                    crw.greet = crw.photo = crw.line = null;
                    crw.hush = 0;
                }
            }
        }
        return;
    }
    crw.out = 0;
    if (!crw.g) crwBuild();
    crw.g.visible = true;
    const T = crwT(),
        H = trnZone(p) === 'H' && p.z > 128.5 && Math.abs(p.x - AK.x) < 34.2;
    if (H && !crw.inH && isStaff()) {
        const full = !(crw.gT > T - 600);
        if (full) crw.gT = T;
        if (full || (localIsAdmin && !(crw.gN > T - 12))) {
            crw.gN = T;
            crwGreet(localPlayerId, T, !localIsAdmin ? 'mod' : full ? 'rei' : 'nod', 1);
            broadcastEvent('hq', null, { hq: 'gr,' + Math.floor(T) + ',' + (full ? 1 : 0) });
        }
        if (!crw.mm) crw.mm = T + 10;
    }
    crw.inH = H;
    crwGreetTick(T, dt);
    if (crw.mm > 1 && T > crw.mm && H && !memo.on) {
        crw.mm = 1;
        const a = crwPick(crwWho('me') || p)[0];
        if (a) crwSend('memo', [a.c.n]);
    }
    if (lobbySeat.active && lobbySeat.seat && lobbySeat.seat.tea && isStaff()) {
        crw.sit = (crw.sit || 0) + dt;
        if (crw.sit > 4 && !(crw.tea > T - 600) && dnFree() >= 0) {
            crw.tea = T;
            const a = crwPick(crwWho('me') || p).filter((q) => localIsAdmin || !q.q.length)[0];
            if (a) crwSend('drink', [a.c.n], crwItem('緑茶') + 't');
        }
    } else crw.sit = 0;
    const V = [];
    {
        const add = (id, q) => {
            if (q.y < -46 && (isPlayerAdmin(id) || isPlayerMod(id)))
                V.push({ x: q.x, y: q.y, z: q.z, ad: isPlayerAdmin(id) });
        };
        add(localPlayerId, p);
        for (const id in remotePlayers) {
            const e = remotePlayers[id];
            if (e && e.mesh && e.remoteGameMode === 'lobby') add(id, e.mesh.position);
        }
    }
    for (const a of crw.a) {
        crwStep(a, T, dt);
        crwSayTick(a, dt);
        a.ov = null;
        a.face = undefined;
        a.hy = 0;
        if (!a.on) {
            a.seen = false;
            continue;
        }
        if (a.fear > T) {
            a.ov = 'duck';
            a.leg && !a.arr && (a.leg.t0 += dt);
        } else if (a.joke) {
            a.joke = 0;
            if (a.hit) crwSay(a, ['ご冗談を……', '心臓に、悪いです……', '……お見事です'][a.c.i % 3]);
            a.hit = false;
        } else if (crw.greet && !(a.ov = crwGreetPose(a, T))) a.face = undefined;
        if (a.q.length && a.q[0].aisle && a.arr && !a.ov) {
            const q = V.find((v) => Math.abs(v.z - a.wz) < 1.7 && Math.abs(v.x - a.wx) < 4);
            if (q) a.ov = 'bow';
        }
        if (
            !a.ov &&
            a.arr &&
            !a.q.length &&
            a.vis &&
            a.d < 12 &&
            V.length &&
            a.ps !== 'sleep' &&
            a.w.tr === undefined
        ) {
            const q = V.find((v) => Math.hypot(v.x - a.wx, v.z - a.wz) < 3.4 && Math.abs(v.y - a.wy) < 1.5);
            if (q) {
                const y = Math.atan2(q.x - a.wx, q.z - a.wz);
                if (/^(talk|smoke|stand|guard|wait|note|mop)$/.test(a.ps)) {
                    a.ov = a.att > T ? 'nod' : q.ad ? 'attn' : null;
                    if (a.ov) a.face = y;
                } else
                    a.hy =
                        Math.max(
                            -0.9,
                            Math.min(0.9, ((((y - a.yaw + Math.PI) % 6.2832) + 6.2832) % 6.2832) - Math.PI)
                        ) * 0.8;
                if (!(a.hi > T - 90)) {
                    a.hi = T;
                    a.att = T + 1.1;
                    crwSay(
                        a,
                        a.c.n === 21
                            ? '……お疲れ様です'
                            : q.ad
                              ? crwHello()
                              : [
                                    'いつもありがとうございます',
                                    'モデレーターさん、お疲れ様です',
                                    '見回り、ご苦労さまです',
                                    '今日も、よろしくお願いします',
                                    'おかげで、平和です',
                                ][a.c.i % 5]
                    );
                }
            }
        }
        const C = a.w.chat,
            hush = crw.hush > T;
        if (hush) {
        } else if (C && a.arr && a.vis && !a.ov && a.d < 20) {
            const [i, K, K0, me] = C,
                o = crw.a.find((q) => q.c.n === CRW_PAIR[i][me ? 0 : 1]),
                u = T - K0 - 4,
                st = o && o.arr && o.w && o.w.chat;
            if (st) {
                if (!a.cs || a.cs.K !== K) {
                    const L = CRW_CONV.map((q, j) => [q, j]).filter(([q]) => q.p === undefined || q.p === i);
                    a.cs = { K: K, L: L, s: -1 };
                }
                const n = Math.floor(u / 4.6),
                    b = Math.floor(n / 7),
                    L = a.cs.L[Math.floor(crwH(i, K, 20 + b) * a.cs.L.length)][0].L,
                    j = n % 7;
                if (n !== a.cs.s) {
                    a.cs.s = n;
                    if (j < L.length && L[j][0] === me && u - n * 4.6 < 1) {
                        const t = L[j][1];
                        crwSay(a, typeof t === 'function' ? t() : t);
                    }
                }
            }
        } else if (
            !C &&
            a.arr &&
            a.vis &&
            !a.ov &&
            !a.q.length &&
            a.d < 13 &&
            a.d > 3 &&
            !/^(sleep|ride|eat|wait)$/.test(a.ps)
        ) {
            const s = Math.floor((T + a.c.i * 5) / 24);
            if (s !== a.ms) {
                const f = a.ms === undefined;
                a.ms = s;
                if (!f && crwH(a.c.n, s, 31) < 0.34)
                    crwSay(a, a.c.say[Math.floor(crwH(a.c.n, s, 32) * a.c.say.length)]);
            }
        }
    }
    const L = crw.line;
    if (L && !L.done) {
        const A = crw.a.filter((a) => L.n.includes(a.c.n)),
            r = A.filter((a) => a.arr && a.q.length && a.q[0].hold).length;
        if (r >= A.length * 0.95 || T - L.t > 75) {
            L.done = 1;
            const a = A.find((q) => q.c.n === 1) || A[0];
            if (a) crwSay(a, '総員' + r + (L.say || '名、整列しました!'), 3.5, 1);
        }
    }
    crwPhotoTick(T);
    if (crw.all && !crw.full && T > crw.allT + 130) {
        const n = crw.a.filter((a) => a.on && a.w && !/^i/.test(a.w.k) && crwZ(a) !== 'A').length;
        if (n === 25) {
            crw.full = 1;
            const a = crw.a[0];
            crwSay(a, '25名、全員そろいました', 4, 1);
            if (stz) lobbyDrinkToast('01番: 25名、全員そろいました');
        }
    }
    crwDraw(T, dt);
}
