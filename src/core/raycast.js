const raycaster = new THREE.Raycaster();
let collidableMeshes = getCollidableMeshes();

setGameMode('lobby');

animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// ===== ホロプロジェクタ(接頭辞 holo*。本物の管理者だけのユーティリティ) =====
//   画像(アップロード・リンク)・動画(直リンク)・テレビの番組を、3つの形で映す: 0=手に持った機械の上に浮かべる / 1=向いている方へ映す / 2=置く
//   状態は、今いるサーバーの rooms/_global/ghosts/holo/<ID>。画像の中身は holoi/<ID> に1枚だけ(どちらもルールで管理者しか書けない)。0と1は、機械を手に持っている間だけ見える
//   { k:'img'|'vid'|'tv', u:リンク, i:画像の番号, m:形, s:横幅(m), v:再生中, t:再生中なら0秒だった時刻・止めているならその秒, a:音, e:上下の向き, o:[x,y,z,向き,床置きか], r:部屋, g:モード, mp:マップ }
const HOLO = {
    path: 'rooms/_global/ghosts/holo',
    img: 'rooms/_global/ghosts/holoi',
    max: 1024,
    bytes: 170000,
    size: [
        [0.15, 1.2, 0.36],
        [0.6, 14, 3],
        [0.6, 14, 4],
    ],
    mode: ['機械の上に浮かべる', '前方に映す', '配置する'],
    far: 70,
};
var holo = {
    me: {
        k: '',
        u: '',
        i: 0,
        m: 1,
        s: HOLO.size.map((z) => z[2]),
        v: 1,
        t: 0,
        a: 1,
        on: true,
        o: null,
        r: '',
        g: '',
        mp: '',
    },
    img: null,
    list: {},
    views: {},
    db: null,
    pub: null,
    pubAt: 0,
    pubT: 0,
    e: 0,
    open: false,
    el: null,
    bar: null,
    barKey: '',
    msg: '',
    root: null,
    tick: 0,
    tvSeen: false,
    tvPos: null,
    ray: new THREE.Raycaster(),
    n: 0,
};
const _hoA = new THREE.Vector3(),
    _hoB = new THREE.Vector3(),
    _hoC = new THREE.Vector3(),
    _hoS = new THREE.Sphere();
function holoHeld() {
    return chtHeld() === 'holoproj';
}
function holoPlace() {
    return duel.active || gameMode === 'duelArena' ? activeDuelMap : '';
}
function holoTvSeen() {
    return !!holo && holo.tvSeen;
} // 起動の途中は、まだ holo が無い
// ---- 映す物を読む ----
function holoScan() {
    // 走査線。黒地の足し算
    if (holo.scan) return holo.scan;
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 64;
    const x = c.getContext('2d', { alpha: false });
    x.fillStyle = '#000';
    x.fillRect(0, 0, 4, 64);
    for (let y = 0; y < 64; y += 4) {
        x.fillStyle = '#1c2a33';
        x.fillRect(0, y, 4, 2);
    }
    const g = x.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(60,110,130,0)');
    g.addColorStop(0.5, 'rgba(60,110,130,.55)');
    g.addColorStop(0.55, 'rgba(60,110,130,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 4, 64);
    const t = (holo.scan = new THREE.CanvasTexture(c));
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 3);
    return t;
}
function holoView(id, P) {
    // 1人分の入れ物。映す物が替わったら作り直す
    const key = P.k + '|' + (P.u || '') + '|' + (P.i || 0);
    let V = holo.views[id];
    if (V && V.key === key) return V;
    if (V) holoDrop(id);
    if (!holo.root) {
        holo.root = new THREE.Group();
        holo.root.userData.noCull = true;
        scene.add(holo.root);
    }
    V = holo.views[id] = {
        key,
        k: P.k,
        st: 'load',
        asp: 16 / 9,
        g: new THREE.Group(),
        pos: new THREE.Vector3(),
        q: new THREE.Quaternion(),
        w: 1,
        on: false,
        seekAt: 0,
        lvl: 0,
        hitAt: 0,
        hit: 1e9,
    };
    V.g.visible = false;
    holo.root.add(V.g);
    if (P.k === 'tv') {
        if (lobbyTv.built) {
            V.st = 'ok';
            holoFace(V);
        } else V.st = 'err';
    } else if (P.k === 'vid') holoVideo(V, P.u);
    else if (P.i) {
        const d = id === localPlayerId && holo.img;
        if (d) holoImage(V, d);
        else if (holo.db)
            holo.db
                .ref(HOLO.img + '/' + id)
                .once('value')
                .then((s) => {
                    const v = s.val();
                    if (v && v.v === P.i && typeof v.d === 'string' && v.d.startsWith('data:image/')) holoImage(V, v.d);
                    else V.st = 'err';
                })
                .catch(() => {
                    V.st = 'err';
                });
    } else holoImage(V, P.u);
    return V;
}
function holoCanvas(im, max) {
    // 透けない1枚の絵にする(大きすぎる物は縮める)
    const w = im.naturalWidth || im.width,
        h = im.naturalHeight || im.height,
        k = Math.min(1, max / Math.max(w, h)),
        c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(w * k));
    c.height = Math.max(2, Math.round(h * k));
    const x = c.getContext('2d', { alpha: false });
    x.fillStyle = '#000';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(im, 0, 0, c.width, c.height);
    return c;
}
function holoLoadImg(src) {
    return new Promise((ok, ng) => {
        const im = new Image();
        if (!src.startsWith('data:') && !src.startsWith('blob:')) {
            im.crossOrigin = 'anonymous';
            im.referrerPolicy = 'no-referrer';
        }
        im.onload = () => (im.naturalWidth ? ok(im) : ng());
        im.onerror = ng;
        im.src = src;
    });
}
function holoImage(V, src) {
    if (!/^(https:|data:image\/)/.test(src || '')) {
        V.st = 'err';
        return;
    }
    holoLoadImg(src)
        .then((im) => {
            if (V.dead) return;
            const c = holoCanvas(im, isMobileDevice() ? 1024 : 1600);
            V.asp = c.width / c.height;
            V.tex = new THREE.CanvasTexture(c);
            V.tex.generateMipmaps = false;
            V.tex.minFilter = THREE.LinearFilter;
            V.st = 'ok';
            holoFace(V);
        })
        .catch(() => {
            V.st = 'err';
        });
}
function holoVideo(V, u) {
    if (!/^https:/.test(u || '')) {
        V.st = 'err';
        return;
    }
    const e = (V.vid = document.createElement('video'));
    e.crossOrigin = 'anonymous';
    e.playsInline = true;
    e.setAttribute('playsinline', '');
    e.setAttribute('webkit-playsinline', '');
    e.loop = true;
    e.preload = 'auto';
    const to = setTimeout(() => {
        if (V.st === 'load') V.st = 'err';
    }, 15000);
    e.addEventListener('error', () => {
        clearTimeout(to);
        V.st = 'err';
    });
    e.addEventListener('loadeddata', () => {
        clearTimeout(to);
        if (V.dead || V.tex) return;
        if (!e.videoWidth) {
            V.st = 'err';
            return;
        }
        V.asp = e.videoWidth / e.videoHeight;
        V.tex = new THREE.VideoTexture(e);
        V.tex.generateMipmaps = false;
        V.tex.minFilter = THREE.LinearFilter;
        V.st = 'ok';
        holoFace(V);
    });
    e.src = u;
    e.load();
}
function holoFace(V) {
    // 横幅1mで作って、全体を大きさに合わせて伸び縮みさせる。裏から見ても正しく読めるように、表と裏の2枚
    const h = 1 / V.asp,
        mat =
            V.k === 'tv'
                ? null
                : new THREE.MeshBasicMaterial({
                      map: V.tex,
                      transparent: true,
                      opacity: 0.95,
                      toneMapped: false,
                      fog: false,
                  }),
        add = (c, o) =>
            new THREE.MeshBasicMaterial(
                Object.assign(
                    {
                        color: c,
                        transparent: true,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false,
                        toneMapped: false,
                        fog: false,
                    },
                    o
                )
            );
    const line = add(0x57d8ff, { opacity: 0.75, side: THREE.DoubleSide }),
        scan = add(0xffffff, { map: holoScan(), opacity: 0.5 }),
        b = 0.006,
        box = (w, hh, x, y, g) => {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), line);
            m.position.set(x, y, 0);
            g.add(m);
        };
    V.mats = [mat, line, scan].filter(Boolean);
    V.faces = [];
    const nb = lobbyTv.bands.length;
    for (const s of [0, 1]) {
        const g = new THREE.Group();
        g.rotation.y = s * Math.PI;
        V.g.add(g);
        V.faces.push(g);
        if (mat) {
            const m = new THREE.Mesh(new THREE.PlaneGeometry(1, h), mat);
            m.position.z = 0.0015;
            g.add(m);
        } else lobbyTvFace(g, 1, h, 0.0015);
        const q = new THREE.Mesh(new THREE.PlaneGeometry(1, h), scan);
        q.position.z = 0.012;
        q.renderOrder = 3;
        g.add(q);
    }
    V.bands = lobbyTv.bands.slice(nb);
    box(1 + b * 2, b, 0, h / 2 + b / 2, V.g);
    box(1 + b * 2, b, 0, -h / 2 - b / 2, V.g);
    box(b, h, -0.5 - b / 2, 0, V.g);
    box(b, h, 0.5 + b / 2, 0, V.g);
    // 機械(置いた時は床の台)から画面の四隅へ広がる光
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(15), 3));
    bg.setAttribute(
        'color',
        new THREE.BufferAttribute(
            new Float32Array([0.1, 0.26, 0.34, 0.01, 0.03, 0.04, 0.01, 0.03, 0.04, 0.01, 0.03, 0.04, 0.01, 0.03, 0.04]),
            3
        )
    );
    bg.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]);
    V.beam = new THREE.Mesh(bg, add(0xffffff, { vertexColors: true, side: THREE.DoubleSide, opacity: 0.55 }));
    V.beam.frustumCulled = false;
    V.beam.visible = false;
    V.beam.renderOrder = 2;
    holo.root.add(V.beam);
    V.mats.push(V.beam.material);
    V.g.traverse((o) => {
        if (o.isMesh) o.raycast = () => {};
    });
}
function holoStand(V) {
    // 床に置いた時の台
    if (V.stand) return V.stand;
    const g = (V.stand = CHT_BUILD.holoproj('holoproj'));
    g.scale.setScalar(2.2);
    g.visible = false;
    holo.root.add(g);
    return g;
}
function holoDrop(id) {
    const V = holo.views[id];
    if (!V) return;
    delete holo.views[id];
    V.dead = true;
    holo.root.remove(V.g);
    if (V.beam) {
        holo.root.remove(V.beam);
        V.beam.geometry.dispose();
    }
    if (V.stand) holo.root.remove(V.stand);
    V.g.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
    });
    for (const m of V.mats || []) m.dispose();
    if (V.tex) V.tex.dispose();
    if (V.bands) lobbyTv.bands = lobbyTv.bands.filter((b) => !V.bands.includes(b));
    if (V.vid) {
        try {
            V.vid.pause();
            if (V.gain) V.gain.disconnect();
            V.vid.removeAttribute('src');
            V.vid.load();
        } catch (e) {}
    }
}
// ---- 動画の時間と音 ----
function holoVidStep(V, P, show, d) {
    const e = V.vid,
        now = performance.now();
    if (!e || V.st !== 'ok') return;
    const du = e.duration,
        sk = e.seekable,
        end = sk && sk.length ? sk.end(sk.length - 1) : 0,
        fin = Number.isFinite(du) && du > 0 && end > du - 1; // 途中から出せないサーバーの動画は、頭出しをしない(すると最初へ戻ってしまう)
    if (P.v && show) {
        const want = fin ? ((((fsvNow() - P.t) / 1000) % du) + du) % du : 0;
        if (e.paused && now > (V.playAt || 0)) {
            V.playAt = now + 1500;
            if (fin && Math.abs(e.currentTime - want) > 0.3) e.currentTime = want;
            const p = e.play();
            if (p && p.catch)
                p.catch(() => {
                    if (V.dead || e.muted) return;
                    e.muted = true;
                    V.tap = true;
                    const r = e.play();
                    if (r && r.catch) r.catch(() => {});
                });
        } else if (fin && !e.paused && now > V.seekAt) {
            V.seekAt = now + 2500;
            let df = Math.abs(e.currentTime - want);
            df = Math.min(df, du - df);
            if (df > 0.8) {
                V.seekAt = now + 7000;
                e.currentTime = want;
            }
        }
    } else {
        if (!e.paused) e.pause();
        if (!P.v && fin && Math.abs(e.currentTime - P.t) > 0.3 && !e.seeking) e.currentTime = Math.min(P.t, du);
    }
    const lv = P.a && show && P.v ? Math.pow(Math.max(0, Math.min(1, 1 - (d - 3) / 24)), 1.5) : 0;
    V.lvl = e.muted ? 0 : lv;
    if (!V.gain && lv > 0 && gunAudio.ctx && gunAudio.dry) {
        try {
            V.gain = gunAudio.ctx.createGain();
            gunAudio.ctx.createMediaElementSource(e).connect(V.gain);
            V.gain.connect(gunAudio.dry);
        } catch (x) {
            V.gain = null;
        }
    } // スマホは video の音量を変えられないので、音の道を通す
    if (V.gain) V.gain.gain.setTargetAtTime(lv * 0.8, gunAudio.ctx.currentTime, 0.08);
    else if (Math.abs(e.volume - lv) > 0.02) e.volume = lv;
}
window.addEventListener(
    'pointerdown',
    () => {
        for (const id in holo.views) {
            const V = holo.views[id];
            if (V.tap && V.vid) {
                V.tap = false;
                V.vid.muted = false;
                const p = V.vid.play();
                if (p && p.catch)
                    p.catch(() => {
                        V.vid.muted = true;
                        V.tap = true;
                        V.vid.play().catch(() => {});
                    });
            }
        }
    },
    true
);
// ---- 置き場所 ----
function holoWall(V, eye, dir, max) {
    // 壁までの距離(0.1秒ごと)
    const n = performance.now();
    if (n > V.hitAt) {
        V.hitAt = n + 100;
        holo.ray.set(eye, dir);
        holo.ray.far = max + 0.5;
        const h = holo.ray.intersectObjects(collidableMeshes, false)[0];
        V.hit = h ? h.distance : 1e9;
    }
    return V.hit;
}
function holoAim(w, h) {
    // 狙った所に置く。壁なら貼り付け、床なら立てる
    camera.updateMatrixWorld(true);
    const eye = camera.getWorldPosition(new THREE.Vector3()),
        f = currentAimForward();
    holo.ray.set(eye, f);
    holo.ray.far = 40;
    const hit = holo.ray.intersectObjects(collidableMeshes, false)[0],
        n = hit && hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : null;
    let yaw = state.yaw + Math.PI,
        p,
        fl = 0;
    if (n && n.dot(f) > 0) n.negate();
    if (hit && n && Math.abs(n.y) < 0.5) {
        yaw = Math.atan2(n.x, n.z);
        p = hit.point.clone().addScaledVector(n, 0.05);
        p.y = Math.max(p.y, player.position.y + h / 2 + 0.1);
    } else if (hit && n && n.y > 0) {
        p = hit.point.clone();
        p.y += h / 2 + 0.42;
        fl = 1;
    } else {
        p = eye.clone().addScaledVector(f, hit ? Math.max(0.6, hit.distance - 0.3) : 6);
    }
    const r = (v) => Math.round(v * 100) / 100;
    return [r(p.x), r(p.y), r(p.z), r(yaw), fl];
}
function holoBeam(V, from) {
    const b = V.beam;
    if (!b) return;
    b.visible = !!from;
    if (!from) return;
    const a = b.geometry.attributes.position,
        h = 0.5 / V.asp;
    a.setXYZ(0, from.x, from.y, from.z);
    [
        [-0.5, -h],
        [0.5, -h],
        [0.5, h],
        [-0.5, h],
    ].forEach((c, i) => {
        _hoC.set(c[0], c[1], 0).multiplyScalar(V.w).applyQuaternion(V.q).add(V.pos);
        a.setXYZ(i + 1, _hoC.x, _hoC.y, _hoC.z);
    });
    a.needsUpdate = true;
}
function holoShow(id, P, e, dt) {
    // e: 相手(自分なら null)
    const V = holoView(id, P),
        me = !e,
        mesh = me ? player : e.mesh,
        gun = mesh.userData.heldGun,
        held = !!gun && gun.userData.isCheat === 'holoproj',
        m = P.m | 0,
        sz = HOLO.size[m] || HOLO.size[1],
        w0 = Math.max(sz[0], Math.min(sz[1], +P.s || sz[2]));
    let on =
            V.st === 'ok' &&
            P.on !== false &&
            (m === 2
                ? !!P.o && (P.r || '') === (currentRoomId || '') && P.g === gameMode && (P.mp || '') === holoPlace()
                : held && (me ? !pvp.isDown && equipAnim.state === 'idle' : !e.isDown && mesh.visible)),
        ghost = false,
        o = P.o,
        from = null,
        w = w0;
    const h = 1 / V.asp;
    if (m === 2 && me && held && !on && V.st === 'ok' && equipAnim.state === 'idle') {
        on = ghost = true;
        o = holoAim(w0, w0 * h);
    }
    if (on && !V.g.visible) {
        V.grow = 0;
    }
    V.grow = Math.min(1, (V.grow || 0) + dt * 5);
    if (on) {
        const L = gun && gun.userData.lens;
        if (m === 2) {
            V.pos.set(+o[0] || 0, +o[1] || 0, +o[2] || 0);
            V.q.setFromEuler(new THREE.Euler(0, +o[3] || 0, 0));
            if (o[4]) {
                _hoB.copy(V.pos);
                _hoB.y -= (w * h) / 2 + 0.42 - 0.09;
                from = _hoB;
            }
        } else if (m === 0) {
            if (L) {
                L.getWorldPosition(_hoB);
                from = _hoB;
            } else from = _hoB.copy(mesh.position).setY(mesh.position.y + 1.2);
            V.pos.copy(from);
            V.pos.y += 0.05 + (w * h) / 2;
            V.q.setFromEuler(new THREE.Euler(0, (me ? state.yaw : mesh.rotation.y) + Math.PI, 0));
        } else {
            const yaw = me ? state.yaw : mesh.rotation.y,
                pit = me ? state.pitch : e.netPitch || +P.e || 0,
                eye =
                    me && !state.thirdPerson
                        ? camera.getWorldPosition(_hoA)
                        : _hoA.copy(mesh.position).setY(mesh.position.y + EYE_HEIGHT),
                f = _hoC.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)),
                D = 1.5 + w0 * 0.8,
                d = Math.max(0.6, Math.min(D, holoWall(V, eye, f, D) - 0.12));
            w = (w0 * d) / D;
            const P1 = eye.clone().addScaledVector(f, d);
            P1.y = Math.max(P1.y, mesh.position.y + 0.08 + (w * h) / 2);
            const Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pit, yaw + Math.PI, 0, 'YXZ'));
            if (me || !V.on) {
                V.pos.copy(P1);
                V.q.copy(Q);
            } else {
                const k = smoothK(dt, 14);
                V.pos.lerp(P1, k);
                V.q.slerp(Q, k);
            }
            if (L) from = L.getWorldPosition(_hoB);
        }
        const gr = 1 - Math.pow(1 - V.grow, 3);
        V.w = w;
        V.g.position.copy(V.pos);
        V.g.quaternion.copy(V.q);
        V.g.scale.set(w, w * Math.max(0.02, gr), w);
        V.mats.forEach((q, i) => {
            const b = V.k === 'tv' ? [0.75, 0.5, 0.55][i] : [0.95, 0.75, 0.5, 0.55][i];
            q.opacity = b * (ghost ? 0.4 : 1);
        });
    }
    V.on = on;
    V.g.visible = on;
    if (V.beam) holoBeam(V, on ? from : null);
    if (V.stand || (on && m === 2 && o[4])) {
        const s = holoStand(V);
        s.visible = on && m === 2 && !!o[4];
        if (s.visible) s.position.set(V.pos.x, V.pos.y - (w * h) / 2 - 0.42 + 0.03, V.pos.z);
    }
    const d = camera.getWorldPosition(_hoC).distanceTo(V.pos);
    if (on && d > HOLO.far) V.g.visible = false;
    if (V.vid) holoVidStep(V, P, on && !ghost && d < HOLO.far, d);
    if (on && P.k === 'tv' && V.g.visible) {
        _hoS.center.copy(V.pos);
        _hoS.radius = V.w * 0.6;
        if (_tvF.intersectsSphere(_hoS)) holo.tvSeen = true;
        if (P.a && !ghost) {
            const lv = Math.max(0, Math.min(1, 1 - (d - 2.5) / 9));
            if (lv > holo.tvLv) {
                holo.tvLv = lv;
                holo.tvPos = V.pos;
            }
        }
    }
    if (V.vid && V.lvl > holo.vidLv) holo.vidLv = V.lvl;
}
// ---- ほかの人へ知らせる ----
function holoPacket() {
    const M = holo.me,
        p = {
            k: M.k,
            m: M.m,
            s: Math.round(M.s[M.m] * 100) / 100,
            a: M.a ? 1 : 0,
            v: M.v ? 1 : 0,
            t: M.t,
            r: M.r || currentRoomId || '',
            g: M.g || gameMode,
            mp: M.mp || '',
            ts: fsvNow(),
        };
    if (M.u) p.u = M.u;
    if (M.i) p.i = M.i;
    if (M.m === 2 && M.o) p.o = M.o;
    if (M.m === 1) p.e = Math.round(state.pitch * 50) / 50;
    if (!M.on) p.on = false;
    return p;
}
function holoCan() {
    return adminReal() && adminBy.srv === 'a' && !!holo.db && !!localPlayerId;
}
function holoPush() {
    holo.pubT = 0.15;
}
function holoFail() {
    holoMsg('ほかの人へ送れませんでした。少し待ってから、もう一度操作してください');
}
function holoPublish() {
    const M = holo.me,
        V = holo.views[localPlayerId || 'me'];
    if (!holoCan() || !M.k || !V || V.st !== 'ok') return;
    const id = localPlayerId,
        db = holo.db,
        ref = db.ref(HOLO.path + '/' + id);
    if (!holo.pub || holo.pub.id !== id || holo.pub.db !== db) {
        holoUnpub();
        holo.pub = { id, db, img: 0 };
        ref.onDisconnect().remove();
        db.ref(HOLO.img + '/' + id)
            .onDisconnect()
            .remove();
    }
    holo.pubAt = performance.now();
    holo.e = state.pitch;
    const go = () => ref.set(holoPacket());
    (M.i && holo.pub.img !== M.i
        ? db
              .ref(HOLO.img + '/' + id)
              .set({ v: M.i, d: holo.img })
              .then(() => {
                  if (holo.pub) holo.pub.img = M.i;
                  return go();
              })
        : go()
    ).catch(holoFail);
}
function holoUnpub() {
    const p = holo.pub;
    holo.pub = null;
    if (!p) return;
    for (const k of [HOLO.path, HOLO.img]) {
        try {
            const r = p.db.ref(k + '/' + p.id);
            r.onDisconnect().cancel();
            r.remove().catch(() => {});
        } catch (e) {}
    }
}
function holoWatch() {
    const db = onlineEnabled && fbAuthUid && !fsv.moving ? fbDatabase() : null;
    if (db === holo.db) return;
    if (holo.ref) {
        try {
            holo.ref.off();
        } catch (e) {}
    }
    holo.ref = null;
    holo.db = db;
    holo.list = {};
    holo.pub = null;
    if (!db) return;
    holo.ref = db.ref(HOLO.path);
    healOn(
        holo.ref,
        'value',
        (s) => {
            holo.list = s.val() || {};
            if (holo.pub && !holo.list[holo.pub.id] && performance.now() - holo.pubAt > 3000) {
                holo.pub = null;
                holoPush();
            }
        },
        () => holo.db === db
    );
    if (holo.me.k) holoPush();
}
// ---- 操作 ----
function holoMsg(t) {
    holo.msg = t;
    const e = holo.el && holo.el.querySelector('.i');
    if (e) e.textContent = t;
}
function holoSet(o, unknown) {
    // 映す物を替える
    const M = holo.me;
    Object.assign(M, { k: '', u: '', i: 0, v: 1, t: fsvNow(), on: true, o: null }, o);
    holoMsg('読み込み中…');
    const V = holoView(localPlayerId || 'me', M),
        t0 = performance.now();
    const wait = () => {
        if (V.dead) return;
        if (V.st === 'load' && performance.now() - t0 < 16000) {
            setTimeout(wait, 120);
            return;
        }
        if (V.st === 'ok') {
            if (V.vid) M.t = fsvNow();
            holoMsg('映しています。' + (M.m === 2 ? '発射ボタンで、狙った所に置けます' : ''));
            holoPush();
            holoUi();
            return;
        }
        if (unknown) {
            holoSet({ k: 'vid', u: o.u });
            return;
        }
        holoClear(
            o.k === 'vid'
                ? 'この動画は映せません。動画ファイルそのもののリンク(.mp4 など)か、よそのサイトでの再生を許しているかを確かめてください'
                : o.k === 'tv'
                  ? 'テレビの準備ができていません'
                  : 'この画像は映せません。よそのサイトでの表示を許していない時は、保存してからアップロードしてください'
        );
    };
    wait();
    holoUi();
}
function holoClear(msg) {
    const M = holo.me;
    M.k = M.u = '';
    M.i = 0;
    M.o = null;
    holo.img = null;
    holoDrop(localPlayerId || 'me');
    holoUnpub();
    holoMsg(msg || '消しました');
    holoUi();
}
function holoLink(u) {
    const f = secLinkFix(u);
    if (f.e) {
        holoMsg(
            /サイト/.test(f.e)
                ? 'このサイトのページは映せません。画像や動画のファイルそのもののリンクを入れてください'
                : f.e
        );
        return;
    }
    const p = f.u.split(/[?#]/)[0].toLowerCase();
    if (/\.(mp4|webm|mov|m4v|ogv)$/.test(p)) holoSet({ k: 'vid', u: f.u });
    else holoSet({ k: 'img', u: f.u }, !/\.(png|jpe?g|webp|gif|avif|bmp|svg)$/.test(p));
}
function holoFile(f) {
    if (!f) return;
    if (!/^image\//.test(f.type)) {
        holoMsg('アップロードできるのは画像だけです。動画は直リンクを入れてください');
        return;
    }
    if (f.size > 40e6) {
        holoMsg('画像が大きすぎます(40MBまで)');
        return;
    }
    holoMsg('読み込み中…');
    const url = URL.createObjectURL(f);
    holoLoadImg(url)
        .then((im) => {
            let d = '',
                max = HOLO.max,
                q = 0.86;
            for (let n = 0; n < 9; n++) {
                d = holoCanvas(im, max).toDataURL('image/jpeg', q);
                if (d.length <= HOLO.bytes) break;
                if (q > 0.6) q -= 0.13;
                else max = Math.round(max * 0.8);
            }
            holo.img = d;
            holoSet({ k: 'img', i: (Date.now() % 1e9) + ++holo.n });
        })
        .catch(() => holoMsg('この画像は読めません。JPEG か PNG にしてください'))
        .then(() => URL.revokeObjectURL(url));
}
function holoMode(m) {
    const M = holo.me;
    M.m = (m + 3) % 3;
    M.on = true;
    if (M.m !== 2) M.o = null;
    chtSound('blink', null, 0.35);
    holoPush();
    holoUi();
    updateAmmoUI();
}
function holoPlay() {
    const M = holo.me,
        V = holo.views[localPlayerId || 'me'];
    if (M.k !== 'vid' || !V || !V.vid) return;
    if (M.v) {
        M.v = 0;
        M.t = Math.round(V.vid.currentTime * 100) / 100;
    } else {
        M.v = 1;
        M.t = Math.round(fsvNow() - (V.vid.currentTime || 0) * 1000);
    }
    holoPush();
    holoUi();
}
function holoFire(st) {
    const M = holo.me;
    if (!M.k) {
        holoOpen();
        return true;
    }
    st.use = 0;
    chtSound('blink', null, 0.5);
    const V = holo.views[localPlayerId || 'me'];
    if (M.m === 2) {
        if (V && V.st === 'ok') {
            M.o = holoAim(M.s[2], M.s[2] / V.asp);
            M.r = currentRoomId || '';
            M.g = gameMode;
            M.mp = holoPlace();
            M.on = true;
            V.grow = 0;
        }
    } else M.on = !M.on;
    holoPush();
    updateAmmoUI();
    return true;
}
function holoOpen() {
    if (!chtMine('holoproj')) return;
    if (!holo.el) holoBuildUi();
    holo.open = true;
    for (const k in keys) keys[k] = false;
    holo.el.classList.add('on');
    holoUi();
    blExitLock();
}
function holoClose() {
    holo.open = false;
    if (holo.el) {
        holo.el.classList.remove('on');
        const a = document.activeElement;
        if (a && holo.el.contains(a)) a.blur();
    }
}
function holoBuildUi() {
    const st = document.createElement('style');
    st.textContent =
        '#holo-panel{display:none;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(430px,92vw);max-height:88vh;overflow-y:auto;box-sizing:border-box;padding:16px;background:#121a2c;border:1px solid #3a4b74;border-radius:12px;color:#e8eefc;z-index:300;font-family:sans-serif;touch-action:pan-y}#holo-panel *{touch-action:pan-y}#holo-panel input[type=range]{touch-action:none;width:100%;margin:6px 0;accent-color:#57d8ff}#holo-panel.on{display:block}#holo-panel h3{margin:0 0 6px;font-size:18px}#holo-panel label{display:block;font-size:13px;color:#a9b8dc;margin:12px 0 5px}#holo-panel .f{display:flex;gap:8px}#holo-panel .f>*{flex:1;min-width:0}#holo-panel input[type=url]{flex:3;box-sizing:border-box;border-radius:8px;border:1px solid #3a4b74;background:#0b1120;color:#fff;font-size:16px;padding:9px 8px}#holo-panel button,#holo-panel .up{box-sizing:border-box;border:1px solid #3a4b74;background:#1d2942;color:#e8eefc;border-radius:8px;padding:10px 6px;font-size:14px;font-weight:700;text-align:center;cursor:pointer;margin:0}#holo-panel button.on{background:#1f6f8f;border-color:#57d8ff;color:#fff}#holo-panel button.del{background:#5a2230;border-color:#a34a5e}#holo-panel .up input{display:none}#holo-panel .i{font-size:13px;color:#8fe3ff;min-height:18px;margin-top:10px;line-height:1.5}#holo-panel .x{position:absolute;right:10px;top:10px;width:34px;height:34px;padding:0;font-size:18px}' +
        '#holo-bar{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 66px);transform:translateX(-50%);display:none;gap:6px;z-index:40}#holo-bar.on{display:flex}#holo-bar button{border:1px solid rgba(87,216,255,.6);background:rgba(10,20,34,.72);color:#dff6ff;border-radius:8px;padding:7px 12px;font-size:13px;font-weight:700;font-family:sans-serif;white-space:nowrap}';
    document.head.appendChild(st);
    const e = (holo.el = document.createElement('div'));
    e.id = 'holo-panel';
    e.innerHTML =
        '<button class="x" data-a="close">×</button><h3>ホロプロジェクタ</h3><label>画像か動画のリンク(動画は .mp4 などの直リンク)</label><div class="f"><input type="url" inputmode="url" autocomplete="off" maxlength="1000" placeholder="https://…"><button data-a="link">映す</button></div><label>ほかの物を映す</label><div class="f"><label class="up">画像をアップロード<input type="file" accept="image/*"></label><button data-a="tv">テレビ・ニュース</button></div><div class="i"></div><label>映し方</label><div class="f">' +
        HOLO.mode.map((n, i) => '<button data-a="mode" data-x="' + i + '">' + n + '</button>').join('') +
        '</div><label class="sz"></label><input type="range" min="0" max="100" step="1"><div class="f"><button data-a="play"></button><button data-a="head">最初から</button><button data-a="snd"></button></div><div class="f" style="margin-top:8px"><button data-a="del" class="del">投影を消す</button></div>';
    document.body.appendChild(e);
    for (const ev of ['keydown', 'keyup', 'keypress'])
        e.addEventListener(ev, (k) => {
            k.stopPropagation();
            if (ev === 'keydown' && k.key === 'Escape') holoClose();
            if (ev === 'keydown' && k.key === 'Enter' && k.target.type === 'url') holoLink(k.target.value);
        });
    for (const ev of ['mousedown', 'touchstart', 'touchmove', 'touchend', 'pointerdown', 'wheel'])
        e.addEventListener(ev, (k) => k.stopPropagation(), { passive: true });
    const url = e.querySelector('input[type=url]'),
        M = holo.me;
    e.querySelector('input[type=file]').addEventListener('change', (k) => {
        holoFile(k.target.files && k.target.files[0]);
        k.target.value = '';
    });
    e.querySelector('input[type=range]').addEventListener('input', (k) => {
        const z = HOLO.size[M.m],
            o = M.s[M.m];
        M.s[M.m] = z[0] * Math.pow(z[1] / z[0], k.target.value / 100);
        if (M.m === 2 && M.o && M.o[4]) {
            const V = holo.views[localPlayerId || 'me'];
            if (V) M.o[1] = Math.round((M.o[1] + (M.s[2] - o) / V.asp / 2) * 100) / 100;
        }
        holoPush();
        holoUi(1);
    });
    e.addEventListener('click', (k) => {
        const b = k.target.closest && k.target.closest('[data-a]'),
            a = b && b.getAttribute('data-a');
        if (!a) return;
        if (a === 'close') holoClose();
        else if (a === 'link') holoLink(url.value);
        else if (a === 'tv') holoSet({ k: 'tv' });
        else if (a === 'mode') holoMode(+b.getAttribute('data-x'));
        else if (a === 'play') holoPlay();
        else if (a === 'head') {
            if (M.k === 'vid') {
                M.t = M.v ? fsvNow() : 0;
                holoPush();
            }
        } else if (a === 'snd') {
            M.a = M.a ? 0 : 1;
            holoPush();
            holoUi();
        } else if (a === 'del') holoClear();
    });
    const r = (holo.bar = document.createElement('div'));
    r.id = 'holo-bar';
    r.innerHTML = '<button data-a="set">設定</button><button data-a="mode"></button><button data-a="play"></button>';
    document.body.appendChild(r);
    r.addEventListener('pointerdown', (k) => k.stopPropagation());
    r.addEventListener('touchstart', (k) => k.stopPropagation(), { passive: true });
    r.addEventListener('click', (k) => {
        const a = k.target.getAttribute('data-a');
        if (a === 'set') holoOpen();
        else if (a === 'mode') holoMode(M.m + 1);
        else if (a === 'play') holoPlay();
    });
}
function holoUi(sl) {
    const e = holo.el,
        M = holo.me;
    if (!e) return;
    const z = HOLO.size[M.m],
        $ = (q) => e.querySelector(q);
    e.querySelectorAll('[data-a=mode]').forEach((b, i) => b.classList.toggle('on', i === M.m));
    $('.sz').textContent = '大きさ(横幅 ' + M.s[M.m].toFixed(M.m ? 1 : 2) + 'm)';
    if (!sl) $('input[type=range]').value = (Math.log(M.s[M.m] / z[0]) / Math.log(z[1] / z[0])) * 100;
    const v = M.k === 'vid';
    $('[data-a=play]').textContent = M.v ? '⏸ 停止' : '▶ 再生';
    for (const a of ['play', 'head']) $('[data-a=' + a + ']').style.display = v ? '' : 'none';
    $('[data-a=snd]').style.display = v || M.k === 'tv' ? '' : 'none';
    $('[data-a=snd]').textContent = M.a ? '音: オン' : '音: オフ';
    $('[data-a=del]').style.display = M.k ? '' : 'none';
    $('[data-a=tv]').classList.toggle('on', M.k === 'tv');
    holo.barKey = '';
}
window.addEventListener('keydown', (e) => {
    if (!e.repeat && e.key.toLowerCase() === 'p' && holoHeld() && !isChatTyping()) holoPlay();
});
function updateHolo(dt) {
    if (!holo) return;
    holo.tick -= dt;
    if (holo.tick <= 0) {
        holo.tick = 1;
        holoWatch();
        if (holo.me.k && !adminReal() && !chtMine('holoproj')) holoClear();
    }
    holo.tvSeen = false;
    holo.tvLv = holo.vidLv = 0;
    const me = localPlayerId || 'me',
        M = holo.me,
        held = holoHeld();
    if (holo.meId !== me) {
        if (holo.meId) holoDrop(holo.meId);
        holo.meId = me;
    }
    const any = !!M.k || Object.keys(holo.list).length > 0;
    if (any) {
        _tvF.setFromProjectionMatrix(
            _tvM.multiplyMatrices(camera.projectionMatrix, _tvM.copy(camera.matrixWorld).invert())
        );
        if (holo.scan) holo.scan.offset.y -= dt * 0.12;
    }
    if (M.k) holoShow(me, Object.assign({}, M, { s: M.s[M.m] }), null, dt);
    for (const id in holo.list) {
        if (id === me) continue;
        const P = holo.list[id],
            e = remotePlayers[id];
        if (P && P.k && e && e.remoteGameMode === gameMode) holoShow(id, P, e, dt);
        else holoDrop(id);
    }
    for (const id in holo.views) if (id !== me && !holo.list[id]) holoDrop(id);
    if (holo.pubT > 0 && (holo.pubT -= dt) <= 0) holoPublish();
    else if (
        held &&
        M.k &&
        M.m === 1 &&
        M.on &&
        gameMode === 'lobby' &&
        holo.pub &&
        Math.abs(state.pitch - holo.e) > 0.06 &&
        performance.now() - holo.pubAt > 350
    )
        holoPublish(); // ロビーの位置の通信には上下の向きが無いので、ここで送る
    if (holo.open && (!chtMine('holoproj') || pvp.isDown)) holoClose();
    if (held && !holo.bar) holoBuildUi();
    if (holo.bar) {
        const k =
            held && !holo.open && !pvp.isDown ? M.m + '|' + (M.k === 'vid' ? M.v : '') + '|' + isMobileDevice() : 'x';
        if (k !== holo.barKey) {
            holo.barKey = k;
            const b = holo.bar.children,
                pc = !isMobileDevice();
            holo.bar.classList.toggle('on', k !== 'x');
            b[0].textContent = pc ? '設定: 右クリック' : '設定';
            b[1].textContent = HOLO.mode[M.m] + (pc ? ' [R]' : '');
            b[2].textContent = (M.v ? '⏸ 停止' : '▶ 再生') + (pc ? ' [P]' : '');
            b[2].style.display = M.k === 'vid' ? '' : 'none';
        }
    }
}

// ===== テレビのニュースの曲(接頭辞 tvm*。sfx/news.mp3) =====
//   テレビの近くにいて、ニュースが映っている間だけ流れる。その分だけロビーの曲を下げる(lobbyBgmTargets の tvm.duck)。鳴る所はサーバーの時計で決めるので、みんな同じ所を聞く
const TVM = { vol: 0.5, duck: 0.9, keep: 60 };
var tvm = { lv: 0, duck: 0, sent: 0, snd: null, buf: null, wait: null, idle: 0, retry: 0 };
function tvmLevel() {
    // [大きさ 0〜1, 鳴る場所]
    let lv = 0,
        at = null;
    const p = player.position;
    if (gameMode === 'lobby' && !lobbyTv.live && lobbyTv.built) {
        if (p.y > -1 && p.y < 4) {
            const dx = Math.max(0, BREAK.xBack - p.x, p.x - BREAK.wallX),
                dz = Math.max(0, BREAK.zMin - p.z, p.z - BREAK.zMax),
                d = Math.hypot(dx, dz);
            lv = d <= 0 ? 1 - 0.3 * Math.min(1, (p.x - LOBBY_TV.x) / 7) : Math.max(0, 0.42 * (1 - d / 5));
            at = LOBBY_TV;
        }
        if (lobbyTv.mini) {
            const M = LOBBY_TV_MINI,
                y = ELV.y[2] + 1.1,
                d = Math.hypot(p.x - M.x, p.z - M.z, (p.y + 1.2 - y) * 2),
                v = Math.max(0, Math.min(1, 1 - (d - 2) / 7));
            if (v > lv) {
                lv = v;
                at = { x: M.x, y, z: M.z };
            }
        }
    }
    if (!lobbyTv.live && holo.tvLv > lv) {
        lv = holo.tvLv;
        at = holo.tvPos;
    }
    return [lv, at];
}
function tvmLoad() {
    if (tvm.buf || tvm.wait || performance.now() < tvm.retry) return;
    const emb = window.BL_SFX || {},
        base = (window.BL_BASE ? window.BL_BASE : './') + 'sfx/';
    tvm.wait = rlFile(emb.news ? 'data:audio/mpeg;base64,' + emb.news : base + 'news.mp3')
        .then(
            (ab) =>
                new Promise((ok, ng) => {
                    let c = lobbyAudioListener.context;
                    try {
                        const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
                        c = new O(1, 1, 32000);
                    } catch (e) {}
                    const p = c.decodeAudioData(ab, ok, ng);
                    if (p && p.then) p.then(ok, ng);
                })
        ) // 元と同じ細かさで開く(メモリを増やさない)
        .then((b) => {
            tvm.buf = b;
        })
        .catch((e) => {
            tvm.retry = performance.now() + 20000;
            console.warn('ニュースの曲を読めませんでした', e);
        })
        .then(() => {
            tvm.wait = null;
        });
}
function updateTvm(dt) {
    if (!tvm) return;
    let [lv, at] = tvmLevel();
    if (paBgmHush || facBgmOff || document.hidden) lv = 0;
    const ctx = lobbyAudioListener.context;
    if (lv > 0) {
        tvm.idle = 0;
        if (ctx.state === 'running' && getBgmVolumeGain() > 0) tvmLoad();
    }
    if (lv > 0 && tvm.buf && ctx.state === 'running' && !tvm.snd) {
        const s = (tvm.snd = new THREE.PositionalAudio(lobbyAudioListener));
        s.panner.panningModel = 'equalpower';
        s.setRolloffFactor(0);
        s.setBuffer(tvm.buf);
        s.setLoop(true);
        s.gain.gain.value = 0;
        s.offset = (fsvNow() / 1000) % tvm.buf.duration;
        scene.add(s);
        s.play();
        tvm.lv = 0;
    }
    const s = tvm.snd,
        to = s ? lv : 0;
    tvm.lv += Math.max(-dt * 1.6, Math.min(dt * 1.6, to - tvm.lv));
    if (s) {
        if (at) s.position.set(at.x, at.y, at.z);
        s.gain.gain.setTargetAtTime(tvm.lv * TVM.vol * getBgmVolumeGain(), ctx.currentTime, 0.05);
    }
    if (lv <= 0 && tvm.lv <= 0.001) {
        tvm.idle += dt;
        if (s && tvm.idle > 1) {
            try {
                s.stop();
            } catch (e) {}
            scene.remove(s);
            s.disconnect &&
                s.source &&
                (() => {
                    try {
                        s.disconnect();
                    } catch (e) {}
                })();
            tvm.snd = null;
        }
        if (tvm.buf && tvm.idle > TVM.keep) tvm.buf = null;
    }
    tvm.duck = Math.max(tvm.lv, holo.vidLv || 0);
    if (Math.abs(tvm.duck - tvm.sent) > 0.015 || (tvm.duck === 0 && tvm.sent)) {
        tvm.sent = tvm.duck;
        refreshLobbyBgmVolume();
    }
}

// ---------- 効果音: 前からの関数の差し替え(snx*)。作り置きがまだの間は、前の音が鳴る ----------
{
    const pos1 = (a) => {
            for (const v of a) if (v && v.isVector3) return v;
            return null;
        },
        at = (f) =>
            function (...a) {
                const p = pos1(a);
                return p ? snxAt(p, () => f.apply(this, a), SNX.at && SNX.at.key) : f.apply(this, a);
            };
    const gun = (n, f, o) =>
        function (p) {
            const q = p && p.isVector3 ? p : null;
            if (!snxPlay(n, Object.assign({ pos: q, ref: 8, far: 100 }, o))) f.apply(this, arguments);
        };
    playErifleShotSound = gun('erifle', playErifleShotSound);
    playExoShotSound = gun('exo', playExoShotSound);
    playCrossbowShotSound = gun('crossbow', playCrossbowShotSound, { ref: 6, far: 60 });
    playGlShotSound = gun('gl', playGlShotSound);
    {
        const o = playRpgLaunchSound;
        playRpgLaunchSound = function (p) {
            if (!snxShot('rpg', p && p.isVector3 ? p : null)) o.call(this, p);
        };
    }
    playFlareShotSound = gun('flare', playFlareShotSound);
    playGunbladeShotSound = (p) => gunAudio.playGunshot('gunblade', p);
    playMapBoing = () => {
        if (!snxPlay('boing')) playJumpPadSound();
    };
    const ex = playExplosionSound;
    playExplosionSound = function (p) {
        const q = p && p.isVector3 ? p : null;
        snxPlay('boom', { pos: q, ref: 14, far: 140 });
        snxPlay('debris', { pos: q, ref: 10, far: 60 });
        if (SNX.on) {
            snxPlay('t_' + (SNX.env === 'room' ? 'room' : 'out'), {
                pos: q,
                ref: 20,
                far: 130,
                vol: 1.3,
                rate: 0.72,
                wait: 0.04,
            });
            if (q) {
                const d = q.distanceTo(camera.position);
                snxMuffle(d);
                if (d < 30) snxDuck(0.9);
            }
        }
        return snxAt(q, () => ex.call(this, p));
    };
    // 場所の分かる音は、左右に振る(大きさは前の計算のまま)
    playFlashbangSound = at(playFlashbangSound);
    playSickleSwingSound = at(playSickleSwingSound);
    playDaggerThrowSound = at(playDaggerThrowSound);
    playDaggerDrawSound = at(playDaggerDrawSound);
    playGunbladeSwingSound = at(playGunbladeSwingSound);
    playExoBurstSound = at(playExoBurstSound);
    playExoSlingSound = at(playExoSlingSound);
    playOrbWhistleSound = at(playOrbWhistleSound);
    playOrbBlastSound = at(playOrbBlastSound);
    playCoolerShotSound = at(playCoolerShotSound);
    playIceShatterSound = at(playIceShatterSound);
    playIceKillShatterSound = at(playIceKillShatterSound);
    playFlareIgniteSound = at(playFlareIgniteSound);
    playBrickBuildSound = at(playBrickBuildSound);
    playJumpPadPlaceSound = at(playJumpPadPlaceSound);
    playLanceThrustSound = at(playLanceThrustSound);
    playLanceThrowSound = at(playLanceThrowSound);
    playLanceStickSound = at(playLanceStickSound);
    playLancePullSound = at(playLancePullSound);
    playLanceBounceSound = at(playLanceBounceSound);
    playLanceDeflectSound = at(playLanceDeflectSound);
    playGrappleHitSound = at(playGrappleHitSound);
    playWarpArriveSound = at(playWarpArriveSound);
    playWarpNoiseSound = at(playWarpNoiseSound);
    playEpistolZapAt = at(playEpistolZapAt);
    // 前の合成音に、作り置きの層を重ねる(前の音の形は残るので、何の音かは変わらない)
    const lay = (f, n, o) =>
        function (...a) {
            const p = pos1(a);
            snxPlay(n, Object.assign({ pos: p || undefined, ref: 6, far: 45 }, o));
            return f.apply(this, a);
        };
    playShieldBlockSound = lay(playShieldBlockSound, 'metalHit');
    playShieldBreakSound = lay(playShieldBreakSound, 'shBreak');
    playShieldBashSwingSound = lay(playShieldBashSwingSound, 'whBig');
    playLanceDeflectSound = lay(playLanceDeflectSound, 'metalHit');
    playLanceThrustSound = lay(playLanceThrustSound, 'spear', { vol: 0.8 });
    playLanceThrowSound = lay(playLanceThrowSound, 'spear', { rate: 0.82 });
    playLanceStickSound = lay(playLanceStickSound, 'stick');
    playLancePullSound = lay(playLancePullSound, 'spear', { rate: 1.2, vol: 0.6 });
    playLanceBounceSound = lay(playLanceBounceSound, 'metalHit', { vol: 0.7, rate: 1.2 });
    playGlassShatterSound = lay(playGlassShatterSound, 'glass');
    playFireIgniteSound = lay(playFireIgniteSound, 'fireUp');
    playFlareIgniteSound = lay(playFlareIgniteSound, 'fireUp', { rate: 1.25, vol: 0.8 });
    playSmokePopSound = lay(playSmokePopSound, 'smoke');
    playFlashbangSound = lay(playFlashbangSound, 'bang', { ref: 10, far: 70 });
    playCoolerShotSound = lay(playCoolerShotSound, 'frost');
    playIceShatterSound = lay(playIceShatterSound, 'ice');
    playIceKillShatterSound = lay(playIceKillShatterSound, 'ice', { rate: 0.8, vol: 1.3 });
    playOrbBlastSound = lay(playOrbBlastSound, 'energy', { ref: 12, far: 90 });
    playExoBurstSound = lay(playExoBurstSound, 'energy', { rate: 1.35, vol: 0.7 });
    playExoSlingSound = lay(playExoSlingSound, 'zap', { rate: 0.8, vol: 0.8 });
    playEpistolZapAt = lay(playEpistolZapAt, 'zap', { vol: 0.7 });
    {
        const z = GunAudioEngine.prototype.playEnergyZap;
        GunAudioEngine.prototype.playEnergyZap = function (v) {
            snxPlay('zap', { vol: 0.8 });
            return z.call(this, v);
        };
    }
    playWarpArriveSound = lay(playWarpArriveSound, 'warp');
    playGrappleFireSound = lay(playGrappleFireSound, 'hook');
    playGrappleHitSound = lay(playGrappleHitSound, 'stick', { rate: 1.3 });
    playMechanicalPlaceSound = lay(playMechanicalPlaceSound, 'place');
    playJumpPadPlaceSound = lay(playJumpPadPlaceSound, 'place', { rate: 0.85 });
    playBrickBuildSound = lay(playBrickBuildSound, 'brick');
    playFinisherFallSound = lay(playFinisherFallSound, 'land', { vol: 0.7 });
    playJumpPadSound = lay(playJumpPadSound, 'boing', { vol: 0.55, rate: 1.15 });
    playSickleSwingSound = lay(playSickleSwingSound, 'whBlade', { wait: 0.06 });
    playSickleDashSound = lay(playSickleDashSound, 'whBlade', { rate: 0.75, vol: 1.2 });
    playDaggerThrowSound = lay(playDaggerThrowSound, 'whBlade', { rate: 1.3, vol: 0.7 });
    playDaggerDrawSound = lay(playDaggerDrawSound, 'eqBlade', { vol: 0.7 });
    playGunbladeSwingSound = lay(playGunbladeSwingSound, 'whBig', { vol: 0.7 });
    playChainsawPull = lay(playChainsawPull, 'rev', { rate: 0.8 });
    playChainsawSwingRev = lay(playChainsawSwingRev, 'rev');
    playWarHornSound = lay(playWarHornSound, 'horn', { ref: 20, far: 90 });
    playFlareInsertSound = lay(playFlareInsertSound, 'r_in', { rate: 1.1, vol: 0.7 });
    playFlareSnapCloseSound = lay(playFlareSnapCloseSound, 'r_slap');
    playFlareBreakOpenSound = lay(playFlareBreakOpenSound, 'r_out', { rate: 0.9, vol: 0.8 });
    playXbowLockSound = lay(playXbowLockSound, 'snapF');
    // 爆発物が割れた場所から鳴らす(前は、遠くても目の前で鳴っていた)
    const from = (f) =>
        function (p) {
            return snxAt(p, () => f.apply(this, arguments), undefined, 1);
        };
    shatterMolotov = from(shatterMolotov);
    popSmokeGrenade = from(popSmokeGrenade);
    igniteFlareZone = from(igniteFlareZone);
    // リロードなどの部品の音に重ねる層(武器の大きさで高さを変える)
    const RATE = {
            glock: 1.2,
            uzi: 1.12,
            wildcat: 1.15,
            burst: 1.04,
            sniper: 0.86,
            dmr: 0.92,
            hmg: 0.72,
            kar98k: 0.92,
        },
        RL = {
            magOut: 'r_out',
            magIn: 'r_in',
            magTap: 'r_slap',
            slap: 'r_slap',
            drop: 'r_slap',
            pat: 'r_slap',
            boltBack: 'snapB',
            boltFwd: 'snapF',
            pstBack: 'snapB',
            slideBack: 'snapB',
            slideFwd: 'snapF',
            stopBack: 'latch',
            lock: 'snapF',
            clipIn: 'r_in',
            roundIn: 'snapF',
            loadSeat: 'r_in',
            seat: 'r_in',
            shut: 'r_slap',
            close: 'r_slap',
            open: 'r_out',
            cloth: 'cloth',
            belt: 'cloth',
            rub: 'cloth',
            magClick: 'latch',
            hmgOpen: 'snapB',
            hmgShut: 'r_slap',
            hmgBox: 'r_in',
            chgBack: 'snapB',
            nailIn: 'r_in',
            ring: 'metalHit',
        };
    const part = (n, v) => {
        const b = RL[n];
        if (b)
            snxPlay(b, {
                vol: (v === undefined ? 1 : v) * (n === 'ring' ? 0.25 : n === 'pat' ? 0.5 : 0.8),
                rate: RATE[snxKey()] || 1,
                ref: 2.5,
                far: 16,
            });
        if (n === 'eject') snxPlay('sh_hard', { wait: 0.42, rate: 0.9, ref: 3, far: 14 });
    };
    const SHOT = { hmg: 'g_hmg', mini: 'g_mini', aim: 'g_aim', death: 'g_death' },
        CL = {
            nail: 'g_nail',
            slam: 'slamS',
            whoosh: 'whBig',
            slash: 'whBlade',
            blink: 'warp',
            wall: 'energy',
            god: 'warp',
            over: 'smoke',
            boomOut: 'whBig',
            boomDrop: 'i_wood',
        };
    const mesh = (f) =>
            function (n, m, v) {
                return m && m !== player && m.position
                    ? snxAt(m.position, () => f(n, m, v), snxMeshKey(m))
                    : f(n, m, v);
            },
        snxMeshKey = (m) => {
            const e = findRemoteEntryByMesh(m);
            return e && e.weaponKey;
        };
    const ch = chtSound;
    chtSound = mesh((n, m, v) => {
        if (SHOT[n]) {
            if (snxShot(SHOT[n], null, v)) return;
        } else if (n === 'nail') {
            if (snxPlay('g_nail', { vol: v, ref: 7, far: 60 })) return;
        } else if (CL[n]) snxPlay(CL[n], { vol: (v === undefined ? 1 : v) * 0.7, ref: 6, far: 45 });
        part(n, v);
        ch(n, m, v);
    });
    const rv = revSound;
    revSound = mesh((n, m, v) => {
        if (n === 'eject') {
            rv(n, m, v);
            return;
        }
        part(n, v);
        rv(n, m, v);
    });
    K98_SND.shot = null;
    const ks = k98Sound;
    k98Sound = function (n, v) {
        if (n === 'shot') {
            if (!snxShot('g_kar98k')) gunAudio.playGunshot('kar98k');
            return;
        }
        part(n, v);
        ks(n, v);
    };
}
