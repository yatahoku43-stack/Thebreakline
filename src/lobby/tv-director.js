// ===== 試合中継のカメラ(接頭辞 tvd*) =====
//   状況を見て「どう映すか」(ショット)を選ぶ。離れている時は斜めの画面分割で全員、近づいたら1画面に合体して回り込む
//   画面1つ = 自分の描き先(rt)とカメラ。最後に斜めの形へ貼り合わせて lobbyTv.rt に入れる(tvdCompose)
//   重さ: 1回の更新で描くのは、スマホ1画面・PC2画面まで。分割はスマホ2・PC4まで
const TVD = { near: 11, far: 15, clip: 0.35, slant: 0.17 };
const tvd = {
    next: false,
    nextAt: 0,
    title: 'BATTLE START',
    quick: false,
    faceAt: 0.65,
    hold: 0,
    tiles: [],
    n: 1,
    cut: [],
    comp: null,
    down: {},
    fx: null,
    seq: 0,
    last: '',
    turn: 0,
    phase: '',
    kill: null,
    dive: 0,
    hurt: {},
    hurtAt: 0,
    open: -1,
    cap: '',
    capAt: 0,
    split: false,
    faces: null,
    box: null,
    boxOf: '',
};
function tvdMax() {
    return isMobileDevice() ? 2 : 4;
}
function tvdReset() {
    tvd.down = {};
    tvd.kill = null;
    tvd.dive = 0;
    tvd.hurt = {};
    tvd.phase = '';
    tvd.n = 1;
    tvd.split = false;
    tvd.cap = '';
    tvd.score = '';
    for (const t of tvd.tiles) {
        t.left = 0;
        t.id = null;
    }
    tvd.cut = [];
}
function tvdPeople() {
    const L = [],
        T = (lobbyTv.round && lobbyTv.round.teams) || {};
    for (const id in lobbyTv.proxies) {
        const d = lobbyTv.players[id],
            e = lobbyTvRp[id],
            m = lobbyTv.proxies[id];
        if (!d || !m) continue;
        L.push({
            id,
            m,
            p: m.position,
            yaw: m.rotation.y,
            down: e ? e.isDown : !!((d.s | 0) & NET_FLAG_DOWN),
            team: T[id] || 'A',
            hp: lobbyTv.hp[id],
        });
    }
    return L.sort((a, b) => (a.team < b.team ? -1 : a.team > b.team ? 1 : a.id < b.id ? -1 : 1));
}
function tvdFoe(P, q) {
    let b = null,
        bd = 1e9;
    for (const o of P) {
        if (o.id === q.id || o.down || (o.team === q.team && o.team !== o.id)) continue;
        const d = o.p.distanceTo(q.p);
        if (d < bd) {
            bd = d;
            b = o;
        }
    }
    return b;
}
function tvdWin() {
    const r = lobbyTv.round || {};
    return r.mode === 'ffa' ? DUEL_FFA_WIN_SCORE : isDuelRespawnMode(r.mode) ? DUEL_RESPAWN_WIN_SCORE : DUEL_WIN_SCORE;
}
function tvdTop() {
    const r = lobbyTv.round || {};
    return r.mode === 'ffa'
        ? Math.max(0, ...Object.values(r.ffa || {}))
        : Math.max(r.scoreA || 0, r.scoreB || 0, r.scoreC || 0);
}
// 壁の手前で止める。map の当たり判定(箱)と線の交わりだけを見る
const _tdA = new THREE.Vector3(),
    _tdB = new THREE.Vector3(),
    _tdC = new THREE.Vector3();
function tvdClip(map, a, b) {
    const L = duelCollidersFor(map) || [],
        d = _tdC.subVectors(b, a),
        n = d.length();
    if (n < 0.01) return;
    let k = 1;
    for (const c of L) {
        let t0 = 0,
            t1 = k;
        for (const [o, v, lo, hi] of [
            [a.x, d.x, c.minX, c.maxX],
            [a.y, d.y, c.minY === undefined ? 0 : c.minY, c.maxY === undefined ? 50 : c.maxY],
            [a.z, d.z, c.minZ, c.maxZ],
        ]) {
            if (Math.abs(v) < 1e-6) {
                if (o < lo || o > hi) {
                    t0 = 2;
                    break;
                }
                continue;
            }
            let p = (lo - o) / v,
                q = (hi - o) / v;
            if (p > q) {
                const s = p;
                p = q;
                q = s;
            }
            if (p > t0) t0 = p;
            if (q < t1) t1 = q;
            if (t0 > t1) break;
        }
        if (t0 <= t1 && t0 > 0 && t0 < k) k = t0;
    }
    if (k < 1) b.copy(a).addScaledVector(d, Math.max(0.12, k - TVD.clip / n));
    if (b.y < 0.25 && map !== 'dock') b.y = Math.max(b.y, 0.25);
}
// 壁や木に押されて近すぎる時は、人の周りを回って、いちばん空いている向きへ替える
function tvdFit(map, t, hd) {
    const x = t.pos.x - hd.x,
        z = t.pos.z - hd.z,
        y = t.pos.y,
        at = (a) => {
            const c = Math.cos(a),
                s = Math.sin(a);
            t.pos.set(hd.x + x * c + z * s, y, hd.z - x * s + z * c);
            tvdClip(map, hd, t.pos);
            return t.pos.distanceTo(hd);
        };
    if (at(t.rot) > 1.3) return;
    let b = t.rot,
        m = 0;
    for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.5, -2.5, 3.14]) {
        const d = at(a);
        if (d > m + 0.3) {
            m = d;
            b = a;
        }
    }
    if (b !== t.rot) {
        t.rot = b;
        t.snap = true;
    }
    at(b);
}
// ---- ショット。o.pos と o.look を決める。t=始まってからの秒 q=映す人 f=相手 ----
const TVD_SHOT = {
    // 始まり: 空から急降下して背中へ
    dive: (o, t, q) => {
        const k = Math.min(1, t / 2.1),
            e = k * k * (3 - 2 * k),
            a = q.yaw + Math.PI + (1 - e) * 2.6,
            r = 3.0 + (1 - e) * 20;
        o.pos.set(q.p.x + Math.sin(a) * r, q.p.y + 1.9 + (1 - e) * 26, q.p.z + Math.cos(a) * r);
        o.look.set(q.p.x, q.p.y + 1.35, q.p.z);
        o.fov = 72 - 20 * e;
        o.roll = (1 - e) * 0.5;
        o.free = e < 0.7;
    },
    // 分割の1枚: 斜め後ろから追う
    chase: (o, t, q) => {
        const a = q.yaw + Math.PI - 0.42 + Math.sin(t * 0.5 + q.p.x * 0.1) * 0.22;
        o.pos.set(q.p.x + Math.sin(a) * 3.3, q.p.y + 2.05, q.p.z + Math.cos(a) * 3.3);
        o.look.set(q.p.x + Math.sin(q.yaw) * 1.6, q.p.y + 1.25, q.p.z + Math.cos(q.yaw) * 1.6);
        o.fov = 54;
    },
    // 正面から顔
    face: (o, t, q) => {
        const a = q.yaw + 0.38,
            r = 2.5 - Math.min(0.7, t * 0.25);
        o.pos.set(q.p.x + Math.sin(a) * r, q.p.y + 1.25, q.p.z + Math.cos(a) * r);
        o.look.set(q.p.x, q.p.y + 1.3, q.p.z);
        o.fov = 48;
        o.roll = 0.05;
    },
    // 全員の周りを回る
    orbit: (o, t, q, f, A) => {
        tvdMid(A, o.look);
        const r = Math.max(4.4, tvdSpread(A, o.look) * 1.35 + 2.6),
            a = o.seed * 6.28 + t * 0.55;
        o.pos.set(o.look.x + Math.sin(a) * r, o.look.y + 1.0 + r * 0.24, o.look.z + Math.cos(a) * r);
        o.fov = 56;
        o.roll = Math.sin(t * 0.8) * 0.05;
    },
    // 肩越しに相手
    ots: (o, t, q, f) => {
        const g = f || q,
            dx = g.p.x - q.p.x,
            dz = g.p.z - q.p.z,
            a = f ? Math.atan2(dx, dz) : q.yaw,
            s = o.seed < 0.5 ? 0.62 : -0.62,
            r = 2.0 - Math.min(0.5, t * 0.16);
        o.pos.set(q.p.x - Math.sin(a) * r + Math.cos(a) * s, q.p.y + 1.72, q.p.z - Math.cos(a) * r - Math.sin(a) * s);
        o.look.set(g.p.x, g.p.y + 1.15, g.p.z);
        if (!f) o.look.set(q.p.x + Math.sin(a) * 8, q.p.y + 1.2, q.p.z + Math.cos(a) * 8);
        o.fov = 46;
        o.roll = s * 0.06;
    },
    // 一人称
    fpv: (o, t, q) => {
        o.pos.set(
            q.p.x + Math.sin(q.yaw) * 0.12,
            q.p.y + (lobbyTvRp[q.id] && lobbyTvRp[q.id].localState.crouching ? 1.05 : 1.5),
            q.p.z + Math.cos(q.yaw) * 0.12
        );
        o.look.set(o.pos.x + Math.sin(q.yaw) * 6, o.pos.y - 0.1, o.pos.z + Math.cos(q.yaw) * 6);
        o.fov = 78;
        o.hide = q.m.userData.firstPersonHiddenParts || [q.m];
        o.free = true;
        o.fast = true;
    },
    // 低い所から見上げる広角
    low: (o, t, q, f) => {
        const a = (f ? Math.atan2(f.p.x - q.p.x, f.p.z - q.p.z) : q.yaw) + 2.5 - t * 0.22;
        o.pos.set(q.p.x + Math.sin(a) * 1.9, q.p.y + 0.32, q.p.z + Math.cos(a) * 1.9);
        o.look.set(q.p.x, q.p.y + 1.25, q.p.z);
        if (f) o.look.lerp(_tdA.set(f.p.x, f.p.y + 1.1, f.p.z), 0.18);
        o.fov = 80;
        o.roll = -0.14;
    },
    // 体力が残り少ない人に寄る
    hurt: (o, t, q) => {
        const a = q.yaw + 0.9 - t * 0.3,
            r = 2.2 - Math.min(0.9, t * 0.4);
        o.pos.set(q.p.x + Math.sin(a) * r, q.p.y + 1.0, q.p.z + Math.cos(a) * r);
        o.look.set(q.p.x, q.p.y + 1.2, q.p.z);
        o.fov = 40;
        o.roll = 0.16 + Math.sin(t * 9) * 0.008;
    },
    // 倒れた所を、ゆっくり回り込む。後半は倒した人へ振り向く
    kill: (o, t, q, f) => {
        const k = tvd.kill,
            c = k ? k.p : q.p,
            a = o.seed * 6.28 + t * 0.34,
            r = 3.6 - Math.min(1.2, t * 0.5);
        o.pos.set(c.x + Math.sin(a) * r, c.y + 0.55 + t * 0.35, c.z + Math.cos(a) * r);
        o.look.set(c.x, c.y + 0.7, c.z);
        if (k && k.by && t > 1.5) {
            const e = Math.min(1, (t - 1.5) / 0.5);
            o.look.lerp(_tdA.set(k.by.p.x, k.by.p.y + 1.3, k.by.p.z), e * e * (3 - 2 * e));
        }
        o.fov = 58 - Math.min(16, t * 7);
        o.roll = 0.12 - t * 0.05;
    },
    // 全員が入る上からの引き
    wide: (o, t, q, f, A) => {
        // いちばん離れている2人の線に、横から向く
        tvdMid(A, o.look);
        const r = tvdSpread(A, o.look),
            D = r * 1.2 + 4.5;
        let a = 0,
            b = 0,
            m = -1;
        for (const u of A)
            for (const v of A) {
                const x = v.p.x - u.p.x,
                    z = v.p.z - u.p.z,
                    d = x * x + z * z;
                if (d > m) {
                    m = d;
                    a = x;
                    b = z;
                }
            }
        const h = Math.atan2(a, b) + (o.seed < 0.5 ? 1 : -1) * (Math.PI / 2 - 0.25 + t * 0.09);
        o.pos.set(o.look.x + Math.sin(h) * D * 0.8, o.look.y + D * 0.55, o.look.z + Math.cos(h) * D * 0.8);
        o.fov = 55;
        o.free = true;
    },
};
function tvdMid(A, out) {
    out.set(0, 0, 0);
    if (!A.length) return out.copy(lobbyTv.camTarget);
    for (const q of A) out.add(q.p);
    out.multiplyScalar(1 / A.length);
    out.y += 1.0;
    return out;
}
function tvdSpread(A, c) {
    let r = 0;
    for (const q of A) r = Math.max(r, Math.hypot(q.p.x - c.x, q.p.z - c.z));
    return r;
}
function tvdTile(i) {
    let t = tvd.tiles[i];
    if (t) return t;
    t = tvd.tiles[i] = {
        rt: new THREE.WebGLRenderTarget(LOBBY_TV_RT_W, LOBBY_TV_RT_H, {
            minFilter: THREE.LinearFilter,
            magFilter: THREE.LinearFilter,
        }),
        cam: new THREE.PerspectiveCamera(50, LOBBY_TV_RT_W / LOBBY_TV_RT_H, 0.1, 250),
        pos: new THREE.Vector3(),
        look: new THREE.Vector3(),
        cp: new THREE.Vector3(),
        cl: new THREE.Vector3(),
        fov: 50,
        roll: 0,
        seed: 0,
        rot: 0,
        id: null,
        kind: 'wide',
        t: 0,
        left: 0,
        snap: true,
        hide: null,
        free: false,
        fast: false,
        drawn: false,
    };
    return t;
}
function tvdSet(i, kind, id, sec) {
    const t = tvdTile(i);
    t.kind = kind;
    t.id = id;
    t.t = 0;
    t.left = sec;
    t.seed = Math.random();
    t.rot = 0;
    t.snap = true;
    t.drawn = false;
}
function tvdPick(P, A) {
    // 1画面の時の、次の映し方
    const f = A.length ? A[tvd.seq++ % A.length] : P[0];
    if (!f) return;
    const near = A.length > 1,
        mp = tvdTop() >= tvdWin() - 1;
    const L = !near
        ? ['chase', 'low', 'fpv', 'face']
        : mp
          ? ['low', 'orbit', 'low', 'ots']
          : ['orbit', 'ots', 'fpv', 'ots', 'low', 'face'];
    let k = L[(Math.random() * L.length) | 0];
    if (k === tvd.last) k = L[(L.indexOf(k) + 1) % L.length];
    tvd.last = k;
    tvdSet(0, k, f.id, k === 'orbit' ? 4.2 : k === 'fpv' ? 2.4 : 2.2 + Math.random() * 1.2);
}
function tvdSay(s) {
    tvd.cap = s;
    tvd.capAt = performance.now();
}
function tvdUpdate(dt) {
    const P = tvdPeople(),
        A = P.filter((q) => !q.down),
        r = lobbyTv.round || {},
        name = (id) => lobbyTv.names[id] || 'Player';
    if (!P.length) return;
    // 出来事: 始まり・倒れた・体力が少ない・最後の1点
    const ph = r.phase + '|' + (r.startAt || 0);
    if (ph !== tvd.phase) {
        tvd.phase = ph;
        if (r.phase === 'countdown' && A.length) {
            tvd.dive = 1;
            if (tvdTop() >= tvdWin() - 1) tvdSay('MATCH POINT');
        }
    }
    for (const q of P) {
        if (q.down && tvd.down[q.id] === false) {
            const by = tvdFoe(P, q);
            tvd.kill = { p: q.p.clone(), by, id: q.id };
            tvd.fx = 'kill';
            tvdSay('KO!  ' + name(q.id));
        }
        tvd.down[q.id] = q.down;
    }
    const max = tvdMax();
    let d = 0;
    for (const a of A) for (const b of A) if (a.team !== b.team) d = Math.max(d, a.p.distanceTo(b.p));
    tvd.split = A.length > 1 && d > (tvd.split ? TVD.near : TVD.far);
    const t0 = tvdTile(0);
    t0.left -= dt;
    let n = tvd.n;
    if (tvd.fx === 'kill') {
        tvd.fx = null;
        tvdSet(0, 'kill', tvd.kill.id, 3.0);
        n = 1;
    } else if (tvd.dive && t0.kind !== 'kill') {
        tvd.dive = 0;
        tvdSet(0, 'dive', A[tvd.seq++ % A.length].id, 2.7);
        n = 1;
    } else {
        const low = A.find((q) => q.hp > 0 && q.hp <= 45 && tvd.hurt[q.id] !== q.hp),
            busy = t0.kind === 'kill' || t0.kind === 'dive';
        if (low && !(busy && t0.left > 0) && tvd.n === 1 && performance.now() - tvd.hurtAt > 7000) {
            tvd.hurt[low.id] = low.hp;
            tvd.hurtAt = performance.now();
            tvdSet(0, 'hurt', low.id, 2.2);
            tvdSay('残り体力 ' + low.hp);
        } else if (t0.left <= 0 || !P.some((q) => q.id === t0.id)) {
            // 離れている間は、分割(全員)と、上からの引きを交互に
            if (tvd.split && tvd.last !== 'split') {
                tvd.last = 'split';
                const L = A.length <= max ? A : tvdRotate(A, max);
                n = L.length;
                L.forEach((q, i) => tvdSet(i, 'chase', q.id, 6.5));
            } else if (tvd.split) {
                tvd.last = 'wide';
                n = 1;
                tvdSet(0, 'wide', A[0].id, 2.8);
            } else {
                n = 1;
                tvdPick(P, A);
            }
        } else if (tvd.n > 1 && !tvd.split) {
            n = 1;
            tvdSet(0, 'orbit', t0.id, 4.2);
            tvd.last = 'orbit';
        } // 近づいた: 合体
    }
    tvd.n = n;
    const map = DUEL_MAPS.indexOf(r.map) >= 0 ? r.map : 'classic';
    // 仕切りの線を動かす(増える時は右から入り、減る時は右へ出ていく)
    for (let i = 1; i < 4; i++) {
        const want = i < n ? i / n : 1 + TVD.slant;
        if (tvd.cut[i] === undefined) tvd.cut[i] = 1 + TVD.slant;
        tvd.cut[i] += (want - tvd.cut[i]) * (1 - Math.exp(-dt * 9));
        if (Math.abs(want - tvd.cut[i]) < 0.002) tvd.cut[i] = want;
    }
    for (let i = 0; i < tvd.tiles.length; i++) {
        const t = tvd.tiles[i];
        if (i && !(tvd.cut[i] < 1 + TVD.slant)) continue;
        t.t += dt;
        const q = P.find((p) => p.id === t.id) || P[0],
            f = tvdFoe(P, q);
        t.fov = 50;
        t.roll = 0;
        t.hide = null;
        t.free = t.fast = false;
        TVD_SHOT[t.kind](t, t.t, q, f, A.length ? A : P);
        const hd = t.kind === 'orbit' || t.kind === 'kill' ? t.look : _tdB.set(q.p.x, q.p.y + 1.45, q.p.z);
        if (!t.free) tvdFit(map, t, hd); // 頭から見て壁の手前に置く(見る先は箱の中のことがある)
        const k = t.snap ? 1 : 1 - Math.exp(-dt * (t.fast ? 24 : 7));
        t.cp.lerp(t.pos, k);
        t.cl.lerp(t.look, k);
        if (!t.free && !t.snap) tvdClip(map, t.kind === 'orbit' || t.kind === 'kill' ? t.cl : hd, t.cp);
        t.snap = false;
        const c = t.cam,
            nr = t.kind === 'dive' || t.kind === 'wide' ? 1 : 0.12;
        if (c.near !== nr) {
            c.near = nr;
            c.updateProjectionMatrix();
        }
        c.position.copy(t.cp);
        c.up.set(0, 1, 0);
        c.lookAt(t.cl);
        if (t.roll) c.rotateZ(t.roll);
        if (Math.abs(c.fov - t.fov) > 0.05) {
            c.fov = t.fov;
            c.updateProjectionMatrix();
        }
    }
    tvdHud(P, name);
}
function tvdRotate(A, n) {
    const s = tvd.seq;
    tvd.seq += n;
    return Array.from({ length: n }, (_, i) => A[(s + i) % A.length]);
} // 人数が多い時は、順番に映す
// 斜めの形へ貼り合わせる。中の絵は、映している人が真ん中に来るように横へずらす
function tvdCompose() {
    let C = tvd.comp;
    if (!C) {
        C = tvd.comp = { sc: new THREE.Scene(), cam: new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1), q: [], bar: [] };
        const quad = (m) => {
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
            g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(8), 2));
            g.setIndex([0, 1, 2, 0, 2, 3]);
            const o = new THREE.Mesh(g, m);
            o.frustumCulled = false;
            C.sc.add(o);
            return o;
        };
        for (let i = 0; i < 4; i++) {
            const o = quad(
                new THREE.MeshBasicMaterial({ toneMapped: false, depthTest: false, depthWrite: false, fog: false })
            );
            o.renderOrder = i;
            C.q.push(o);
            const b = quad(
                new THREE.MeshBasicMaterial({
                    color: 0xffffff,
                    toneMapped: false,
                    depthTest: false,
                    depthWrite: false,
                    fog: false,
                })
            );
            b.renderOrder = 10 + i;
            C.bar.push(b);
        }
    }
    const s = TVD.slant / 2,
        put = (o, x0, x1, u) => {
            const p = o.geometry.attributes.position,
                v = o.geometry.attributes.uv;
            [
                [x0 - s, 0],
                [x1 - s, 0],
                [x1 + s, 1],
                [x0 + s, 1],
            ].forEach(([x, y], i) => {
                p.setXYZ(i, x, y, 0);
                v.setXY(i, x + u, y);
            });
            p.needsUpdate = v.needsUpdate = true;
        };
    let last = 0;
    for (let i = 1; i < 4; i++) if (tvd.cut[i] < 1 + s && tvd.tiles[i] && tvd.tiles[i].drawn) last = i;
    for (let i = 0; i < 4; i++) {
        const on = i <= last;
        C.q[i].visible = on;
        C.bar[i].visible = on && i > 0;
        if (!on) continue;
        const a = i ? tvd.cut[i] : -s,
            b = i < last ? tvd.cut[i + 1] : 1 + s,
            c = (Math.max(0, a) + Math.min(1, b)) / 2;
        const m = C.q[i].material;
        if (m.map !== tvd.tiles[i].rt.texture) {
            m.map = tvd.tiles[i].rt.texture;
            m.needsUpdate = true;
        }
        put(C.q[i], a, b, last ? 0.5 - c : 0);
        if (i) put(C.bar[i], a - 0.005, a + 0.005, 0);
    }
    renderer.setRenderTarget(lobbyTv.rt);
    renderer.render(C.sc, C.cam);
}
// ---- 中継の文字 ----
function tvdHud(P, name) {
    if (tvd.open >= 0) return;
    const r = lobbyTv.round || {},
        cap = performance.now() - tvd.capAt < 2300 ? tvd.cap : '',
        n = tvd.n,
        who =
            n > 1
                ? tvd.tiles.slice(0, n).map((t) => t.id)
                : tvd.tiles[0].kind === 'wide' || tvd.tiles[0].kind === 'orbit'
                  ? []
                  : [tvd.tiles[0].id];
    const T = r.teams || {},
        col = { A: '#3d8bff', B: '#ff4d4d', C: '#a9b1bd' },
        key = JSON.stringify([
            cap,
            who,
            r.scoreA,
            r.scoreB,
            r.scoreC,
            r.ffa,
            r.mode,
            Object.keys(T).map(name),
            P.map((q) => q.down),
        ]);
    if (key === lobbyTv.overlayKey) return;
    lobbyTv.overlayKey = key;
    const x = lobbyTv.overlayCtx,
        W = NWS.wx,
        H = NWS.h,
        F = '"Segoe UI","Hiragino Sans","Noto Sans JP",sans-serif';
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, W, H);
    x.textBaseline = 'middle';
    const fit = (s, px, w, X, Y, al) => {
        x.textAlign = al;
        do {
            x.font = 'bold ' + px + 'px ' + F;
            px -= 2;
        } while (x.measureText(s).width > w && px > 16);
        x.fillText(s, X, Y);
    };
    const para = (X, Y, w, h, c) => {
        x.fillStyle = c;
        x.beginPath();
        x.moveTo(X + 16, Y);
        x.lineTo(X + w + 16, Y);
        x.lineTo(X + w - 16, Y + h);
        x.lineTo(X - 16, Y + h);
        x.fill();
    };
    para(40, 24, 140, 50, '#e0162b');
    x.fillStyle = '#fff';
    fit('LIVE', 38, 130, 110, 50, 'center');
    para(206, 24, 300, 50, '#101626');
    x.fillStyle = '#fff';
    fit(DUEL_MAP_LABEL[r.map] || '', 30, 280, 356, 50, 'center');
    if (r.mode === 'ffa') {
        const f = r.ffa || {},
            L = Object.keys(T)
                .sort((a, b) => (f[b] || 0) - (f[a] || 0) || (a < b ? -1 : 1))
                .slice(0, 6),
            w = (W - 60) / Math.max(1, L.length);
        L.forEach((id, i) => {
            para(38 + i * w, H - 74, w - 14, 52, i ? '#101626' : '#7a5a08');
            x.fillStyle = '#fff';
            fit(name(id), 28, w - 80, 48 + i * w, H - 47, 'left');
            fit(String(f[id] || 0), 34, 46, 10 + (i + 1) * w, H - 47, 'right');
        });
    } else {
        const L = ['A', 'B', 'C'].filter((t) => t !== 'C' || Object.values(T).includes('C')),
            w = (W - 60) / L.length,
            nm = (t) =>
                Object.keys(T)
                    .filter((id) => T[id] === t)
                    .sort()
                    .map(name)
                    .join(' & ') || '―';
        L.forEach((t, i) => {
            const X = 38 + i * w,
                R = L.length === 2 && i === 0;
            para(X, H - 78, w - 14, 56, '#101626');
            para(R ? X + w - 104 : X, H - 78, 90, 56, col[t]);
            x.fillStyle = '#fff';
            fit(String(r['score' + t] || 0), 44, 80, R ? X + w - 59 : X + 45, H - 49, 'center');
            fit(nm(t), 34, w - 140, R ? X + w - 128 : X + 114, H - 49, R ? 'right' : 'left');
        });
    }
    who.forEach((id, i) => {
        const X = n > 1 ? (W * (i + 0.5)) / n - 30 : 150,
            w = Math.min(230, W / n - 60);
        para(X - w / 2, H - 134, w, 40, col[T[id]] || '#22a35a');
        x.fillStyle = '#fff';
        fit(name(id), 26, w - 26, X, H - 113, 'center');
    });
    if (cap) {
        x.save();
        x.translate(W / 2, 176);
        x.rotate(-0.07);
        x.fillStyle = cap === 'MATCH POINT' || cap.startsWith('WINNER') ? '#ffd21f' : '#e0162b';
        x.fillRect(-W, -46, W * 2, 92);
        x.fillStyle = 'rgba(255,255,255,0.9)';
        x.fillRect(-W, -54, W * 2, 5);
        x.fillRect(-W, 49, W * 2, 5);
        x.fillStyle = cap === 'MATCH POINT' || cap.startsWith('WINNER') ? '#15120a' : '#fff';
        fit('' + cap, 72, W * 0.86, 0, 3, 'center');
        x.restore();
    }
    lobbyTv.overlayTex.needsUpdate = true;
}
// ---- 始まりのカットイン(3.4秒)。速報 → 斜めの帯 → 両チームの顔 → BATTLE START → 斜めに割れて中継へ ----
function tvdOpenStart(next) {
    tvd.title = next ? 'NEXT BATTLE' : 'BATTLE START';
    tvd.quick = !!next;
    tvd.open = next ? 0.45 : 0;
    tvdOpenFaces();
}
function tvdNextStart() {
    tvd.next = true;
    tvd.nextAt = Date.now();
    tvd.title = 'NEXT BATTLE';
    tvd.quick = true;
    tvd.open = 0.45;
    tvd.faces = null;
} // 別の試合へ。相手の顔は、つながった時に入れる
function tvdOpenFaces() {
    tvd.faceAt = Math.max(0.65, tvd.open + 0.1);
    const r = lobbyTv.round || {},
        T = r.teams || {},
        ids = Object.keys(T).sort(),
        of = (id) => {
            const e = lobbyTvRp[id],
                v = lobbyTv.meta[id] || {};
            return {
                name: lobbyTv.names[id] || 'Player',
                ph: nwsPhoto({ color: (e && e.mesh.userData.bodyColorHex) || 0xf0f0f0, badge: false, sk: v.sk | 0 }),
            };
        };
    const half = Math.ceil(ids.length / 2),
        L =
            r.mode === 'ffa'
                ? [ids.slice(0, half), ids.slice(half)]
                : [ids.filter((i) => T[i] === 'A'), ids.filter((i) => T[i] !== 'A')];
    tvd.faces = L.map((l) => l.slice(0, 3).map(of));
}
function tvdOpen(dt) {
    tvd.open = tvd.next ? Math.min(1.9, tvd.open + dt) : tvd.open + dt;
    if (tvd.next) tvd.hold = (tvd.hold || 0) + dt;
    const t = tvd.open,
        x = lobbyTv.overlayCtx,
        W = NWS.wx,
        H = NWS.h,
        F = 'Impact,"Arial Black","Hiragino Sans","Noto Sans JP",sans-serif',
        out = (a, d) => {
            const k = Math.max(0, Math.min(1, (t - a) / d));
            return 1 - Math.pow(1 - k, 4);
        };
    if (t > 3.4) {
        tvd.open = -1;
        lobbyTv.overlayKey = '';
        return;
    }
    lobbyTv.overlayKey = 'open';
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, W, H);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const gone = Math.max(0, (t - 2.75) / 0.65),
        g = gone * gone * W * 0.95,
        S = 150; // 最後に左右へ割れる
    const side = (i) => {
        x.beginPath();
        if (i) {
            x.moveTo(W / 2 + S / 2 + g, 0);
            x.lineTo(W * 2.4, 0);
            x.lineTo(W * 2.4, H);
            x.lineTo(W / 2 - S / 2 + g, H);
        } else {
            x.moveTo(-W * 1.4, 0);
            x.lineTo(W / 2 + S / 2 - g, 0);
            x.lineTo(W / 2 - S / 2 - g, H);
            x.lineTo(-W * 1.4, H);
        }
        x.closePath();
    };
    if (t < 0.75 && !tvd.quick) {
        // 速報
        if (nws.pg && nws.painted) x.drawImage(nws.pg, 0, 0);
        else {
            x.fillStyle = '#101626';
            x.fillRect(0, 0, W, H);
        }
        const k = out(0, 0.28);
        x.fillStyle = 'rgba(0,0,0,0.45)';
        x.fillRect(0, 0, W, H);
        x.save();
        x.translate(W / 2, H / 2);
        x.rotate(-0.12);
        x.fillStyle = '#e0162b';
        x.fillRect(-W + (1 - k) * -W * 1.6, -92, W * 2, 184);
        x.fillStyle = '#fff';
        x.font = 'bold 120px ' + F;
        if (((t * 9) | 0) % 2 === 0 || t > 0.4) x.fillText('速報', (1 - k) * -W, 6);
        x.restore();
        lobbyTv.overlayTex.needsUpdate = true;
    }
    if (t >= 0.45) {
        const e = out(0.45, 0.45),
            C = [
                ['#1c5fd6', '#0d2f78'],
                ['#e02a3a', '#7a0f1c'],
            ];
        for (const i of [0, 1]) {
            x.save();
            x.translate((i ? 1 : -1) * (1 - e) * W, 0);
            side(i);
            x.clip();
            const sh = (i ? 1 : -1) * g,
                gr = x.createLinearGradient(0, 0, 0, H);
            gr.addColorStop(0, C[i][0]);
            gr.addColorStop(1, C[i][1]);
            x.fillStyle = gr;
            x.fillRect(-W * 1.4, 0, W * 4, H);
            x.fillStyle = 'rgba(255,255,255,0.09)';
            for (let k = 0; k < 9; k++) {
                const X = ((((k * 190 + (t + (tvd.hold || 0)) * 900 * (i ? -1 : 1)) % 1700) + 1700) % 1700) - 340;
                x.beginPath();
                x.moveTo(X + 90, 0);
                x.lineTo(X + 150, 0);
                x.lineTo(X - 60, H);
                x.lineTo(X - 120, H);
                x.fill();
            } // 流れる筋
            const L = (tvd.faces || [[], []])[i],
                cx = (i ? W * 0.77 : W * 0.23) + sh,
                n = L.length || 1;
            L.forEach((f, k) => {
                const X = cx + (k - (n - 1) / 2) * (n > 2 ? 130 : 180),
                    a = out(tvd.faceAt + k * 0.08, 0.4),
                    s = n > 2 ? 0.85 : 1.08;
                if (f.ph) x.drawImage(f.ph, X - 120 * s, 60 + (1 - a) * 260, 240 * s, 300 * s);
                x.fillStyle = '#fff';
                x.strokeStyle = 'rgba(0,0,0,0.6)';
                x.lineWidth = 7;
                x.lineJoin = 'round';
                x.font = 'bold ' + (n > 2 ? 24 : 34) + 'px ' + F;
                x.strokeText(f.name, X, H - 48 - (k % 2 && n > 1 ? 34 : 0), n > 1 ? 190 : 380);
                x.fillText(f.name, X, H - 48 - (k % 2 && n > 1 ? 34 : 0), n > 1 ? 190 : 380);
            });
            x.restore();
        }
        if (gone < 1) {
            const b = out(1.15, 0.32),
                z = 1 + (1 - b) * 2.4;
            x.save();
            x.globalAlpha = b * (1 - gone);
            x.translate(W / 2, H * 0.56);
            x.rotate(-0.1);
            x.scale(z, z);
            x.fillStyle = '#0b0e18';
            x.fillRect(-W, -66, W * 2, 132);
            x.fillStyle = '#ffd21f';
            x.fillRect(-W, -76, W * 2, 7);
            x.fillRect(-W, 69, W * 2, 7);
            x.font = 'italic bold 118px ' + F;
            x.lineWidth = 14;
            x.lineJoin = 'round';
            x.strokeStyle = '#e0162b';
            x.strokeText(tvd.title, 0, 6, W * 0.9);
            x.fillStyle = '#fff';
            x.fillText(tvd.title, 0, 6, W * 0.9);
            x.restore();
        }
        const fl = 1 - Math.min(1, Math.abs(t - 1.42) / 0.12);
        if (fl > 0) {
            x.fillStyle = 'rgba(255,255,255,' + (fl * 0.75).toFixed(2) + ')';
            x.fillRect(0, 0, W, H);
        }
    }
    lobbyTv.overlayTex.needsUpdate = true;
}
