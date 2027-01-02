// 設定の値。画面は cfgUi*
// 値はここの表が全部。[初期値, 一番小さい, 一番大きい] / [true か false] / ['選ぶ物', [一覧]] / ['#色']
// 音量・感度・画質・ボタン配置は前からの置き場のまま(CFG_OLD)。プロファイル(1〜3)は、両方をまとめて覚える
const CFG_KEY = 'breakline_cfg_v1';
const CFG_T = {
    // ビデオ
    fps: ['0', ['0', '60', '30']],
    liteLight: [false],
    liteTex: [false],
    liteFx: [false],
    sensAds: [100, 10, 200],
    sensScope: [100, 10, 200],
    sensX: [100, 10, 200],
    sensY: [100, 10, 200],
    invX: [false],
    invY: [false],
    fov: [70, 60, 100],
    fovFx: [false],
    fovAds: [100, 0, 100],
    fovScope: [100, 50, 100],
    shake: [true],
    noHud: [false],
    hudPad: ['0', ['0', '12', '24', '40']],
    lobbyTag: ['name', ['name', 'none']],
    noDeco: [false],
    ink: [false],
    noMuzzle: [false],
    vwBg: ['std', ['std', 'black', 'white', 'green', 'blue']],
    hurt: ['on', ['on', 'weak', 'off']],
    hurtCol: ['#ff0000'],
    hitGlow: [false],
    hitGlowA: ['#ff3333'],
    hitGlowB: ['#ffffff'],
    darkFlash: [false],
    // オーディオ
    volFin: [100, 0, 200],
    muteFin: [false],
    volKill: [100, 0, 200],
    muteKill: [false],
    // ゲーム
    dmg: [true],
    dmgCol: ['#ffffff'],
    dmgHead: ['#ff2a2a'],
    sig: [true],
    hideAlly: [false],
    chAnim: [true],
    tracer: [true],
    loView: ['grid', ['grid', 'list']],
    hud: ['std', ['std', 'simple']],
    adsHold: [false],
    crouchHold: [false],
    runToggle: [false],
    autoRun: [true],
    easySlide: [false],
    quickKeep: [false],
    quickWin: [0.25, 0.05, 0.6],
    wheel: [true],
    aa: ['std', ['off', 'weak', 'std', 'strong', 'custom']],
    aaSlow: [60, 0, 100],
    aaTrack: [55, 0, 100],
    aaPull: [45, 0, 100],
    view3: ['last', ['last', 'fp', 'tp']],
    dead: [0, 0, 50],
    input: ['auto', ['auto', 'touch', 'mouse']],
    keys: [{}],
    // クロスヘア
    chOff: [false],
    chScale: [100, 50, 250],
    chRot: [0, 0, 90],
    chStatic: [false],
    chAds: [false],
    chInsp: [true],
    chOver: [false],
    chBar: [true],
    chCol: ['#ffffff'],
    chGap: [12, 0, 40],
    chLen: [7, 1, 30],
    chTh: [2, 1, 10],
    chAlpha: [0, 0, 100],
    chDot: [true],
    chDotCol: ['#ffffff'],
    chDotSize: [2, 1, 12],
    chDotAlpha: [0, 0, 100],
    chEdge: [true],
    hm: [true],
    hmAlpha: [0, 0, 100],
    hmCol: ['#ffffff'],
    hmHAlpha: [0, 0, 100],
    hmHCol: ['#ff3b30'],
    ssBar: [true],
    ssDot: [true],
    ssCol: ['#ff2a1c'],
    // タッチ
    lefty: [false],
    padScope: [false],
    padAlpha: [0, 0, 90],
    padLook: ['fire', ['fire', 'all', 'off']],
    slotAm: [true],
    tapFire: [false],
    btn: [{}],
};

function cfgClean(k, v) {
    // 読んだ値が使えない時は undefined
    const T = CFG_T[k];
    if (!T) return undefined;
    const d = T[0];
    if (typeof d === 'boolean') return typeof v === 'boolean' ? v : undefined;
    if (typeof d === 'number') {
        v = Number(v);
        return isFinite(v) ? Math.max(T[1], Math.min(T[2], v)) : undefined;
    }
    if (Array.isArray(T[1])) return T[1].includes(v) ? v : undefined;
    if (typeof d === 'string') return /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
    if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
    const o = {};
    if (k === 'keys') {
        for (const q in v) if (CFG_BIND.some((b) => b[0] === q) && /^[A-Za-z0-9]{1,20}$/.test(v[q])) o[q] = v[q];
    } else
        for (const q of [
            'joystick',
            'fire',
            'ads',
            'reload',
            'jump',
            'slide',
            'view',
            'slots',
            'quickUtility',
            'quickMelee',
            'inspect',
        ]) {
            const b = v[q];
            if (b && typeof b === 'object')
                o[q] = { off: !!b.off, c: !!b.c, a: Math.max(0, Math.min(90, Number(b.a) || 0)) };
        }
    return o;
}

// 変えられるキー: [名前, 見せる名前, もとの code, もとの key]
const CFG_BIND = [
    ['fwd', '前へ', 'KeyW', 'w'],
    ['back', '後ろへ', 'KeyS', 's'],
    ['left', '左へ', 'KeyA', 'a'],
    ['right', '右へ', 'KeyD', 'd'],
    ['jump', 'ジャンプ', 'Space', ' '],
    ['slide', 'スライド・しゃがみ', 'ShiftLeft', 'Shift'],
    ['crouch', 'しゃがみ', 'KeyZ', 'z'],
    ['reload', 'リロード', 'KeyR', 'r'],
    ['fire', '発射(マウスの左と同じ)', 'KeyJ', 'j'],
    ['ads', '構える(マウスの右と同じ)', 'KeyK', 'k'],
    ['util', 'クイックユーティリティ', 'KeyQ', 'q'],
    ['melee', 'クイックメレー', 'KeyF', 'f'],
    ['insp', '武器を眺める', 'KeyT', 't'],
    ['s1', '武器1', 'Digit1', '1'],
    ['s2', '武器2', 'Digit2', '2'],
    ['s3', '武器3', 'Digit3', '3'],
    ['s4', '武器4', 'Digit4', '4'],
    ['view', '視点の切り替え', 'KeyC', 'c'],
    ['lo', 'ロードアウト', 'KeyL', 'l'],
    ['use', '調べる・使う', 'KeyE', 'e'],
    ['sig', 'シグナル(マウスの真ん中と同じ)', 'KeyV', 'v'],
    ['cfg', '設定を開く', 'KeyO', 'o'],
    ['emo', 'エモート(ロビーと試合の後)', 'KeyI', 'i'],
];
var cfgFinK = 1; // フィニッシャーの音を作っている間だけ、設定の音量になる
var cfg = {},
    cfgBox = { p: 0, s: [null, null, null] },
    cfgKeyMap = null,
    cfgWait = null;
function cfgFrom(v) {
    for (const k in CFG_T) {
        const c = v && k in v ? cfgClean(k, v[k]) : undefined;
        cfg[k] = c === undefined ? (typeof CFG_T[k][0] === 'object' ? {} : CFG_T[k][0]) : c;
    }
    cfgKeys();
}

function cfgSparse() {
    const o = {};
    for (const k in CFG_T) {
        const d = CFG_T[k][0];
        if (typeof d === 'object' ? Object.keys(cfg[k]).length : cfg[k] !== d) o[k] = cfg[k];
    }
    return o;
}

function cfgRead() {
    let o = null;
    try {
        o = JSON.parse(localStorage.getItem(CFG_KEY));
    } catch (e) {}
    cfgBox = {
        p: o && [0, 1, 2].includes(o.p) ? o.p : 0,
        s: [0, 1, 2].map((i) => (o && Array.isArray(o.s) && o.s[i] && typeof o.s[i] === 'object' ? o.s[i] : null)),
    };
    cfgFrom(cfgBox.s[cfgBox.p] && cfgBox.s[cfgBox.p].v);
    if (!o)
        try {
            if (localStorage.getItem('aimAssistEnabled') === '0') cfg.aa = 'off';
        } catch (e) {} // 前の設定で切っていた人
}
let cfgSaveT = 0;
function cfgSave(now) {
    clearTimeout(cfgSaveT);
    if (!now) {
        cfgSaveT = setTimeout(() => cfgSave(true), 250);
        return;
    }
    cfgBox.s[cfgBox.p] = Object.assign({}, cfgBox.s[cfgBox.p], { v: cfgSparse() });
    try {
        localStorage.setItem(CFG_KEY, JSON.stringify(cfgBox));
    } catch (e) {}
}
window.addEventListener('pagehide', () => {
    if (cfgSaveT) cfgSave(true);
});

// 押されたキーを元のキーに直して流す。ゲーム側はそのままでいい
function cfgCodeOf(id) {
    return cfg.keys[id] || CFG_BIND.find((b) => b[0] === id)[2];
}

function cfgKeys() {
    cfgKeyMap = null;
    if (!Object.keys(cfg.keys).length) return;
    const m = (cfgKeyMap = {});
    for (const b of CFG_BIND) if (cfg.keys[b[0]] && cfg.keys[b[0]] !== b[2]) m[b[2]] = null;
    for (const b of CFG_BIND) {
        const c = cfg.keys[b[0]];
        if (c && c !== b[2]) m[c] = b;
        else if (b[2] in m) m[b[2]] = m[b[2]] || b;
    }
}
for (const t of ['keydown', 'keyup'])
    window.addEventListener(
        t,
        (e) => {
            if (cfgWait) {
                e.preventDefault();
                e.stopImmediatePropagation();
                if (t === 'keydown' && !e.repeat) cfgWait(e.code);
                return;
            }
            const n = e.target && e.target.tagName;
            if (!cfgKeyMap || n === 'INPUT' || n === 'TEXTAREA' || !(e.code in cfgKeyMap)) return;
            const b = cfgKeyMap[e.code];
            Object.defineProperty(e, 'code', { value: b ? b[2] : '' });
            Object.defineProperty(e, 'key', { value: b ? b[3] : 'Unidentified' });
        },
        true
    );
cfgRead();

// スマホ・タブレットのエイムアシスト
// 3つを組み合わせる。減速=敵の上を通る時だけ視点がゆっくりになる / 追従=敵が横へ動いた分の一部だけ、いっしょに動く / 引き寄せ=敵のすぐ外にある時、体の端まで少し寄せる
// 勝手に当たる物にしないための決まり: 指を動かす・歩く・撃つのどれかをしている間だけ / 体の端までで、頭へは寄せない / 壁と煙の向こうは無し / 見えてから0.1秒は効かない / 強さを最大にしても、追従は動きの半分くらいまで
const AAS = {
    slow: 0.5,
    track: 0.55,
    pull: 0.3,
    pullD: 7,
    dist: 45,
    near: 0.5,
    c0: THREE.MathUtils.degToRad(1.2),
    c1: THREE.MathUtils.degToRad(5),
    edge: 0.26,
    wait: 0.1,
    maxRate: 1.6,
    hold: 0.18,
};
const AAS_SET = { weak: [35, 25, 20], std: [60, 55, 45], strong: [80, 75, 65] }; // [減速, 追従, 引き寄せ]
var aas = { id: null, seen: 0, yaw: 0, pitch: 0, slow: 1, lookAt: -9, los: false, losT: 0 };
function aasPow() {
    if (cfg.aa === 'off' || !isMobileDevice()) return null;
    const s = AAS_SET[cfg.aa] || [cfg.aaSlow, cfg.aaTrack, cfg.aaPull];
    return s.map((x) => x / 100);
}
const _aaE = new THREE.Vector3(),
    _aaT = new THREE.Vector3(),
    _aaH = new THREE.Vector3();
function aasStep(dt) {
    aas.slow = 1;
    const P = aasPow(),
        kind =
            P &&
            !pvp.isDown &&
            !duelFreezeMovement &&
            !duel.spectator &&
            (gameMode === 'arena' || gameMode === 'duelArena')
                ? equippedGunKind()
                : null;
    if (!kind || (kind === 'sniper' && !state.adsActive)) {
        aas.id = null;
        return;
    }
    const eye = _aaE.copy(player.position);
    eye.y += EYE_HEIGHT;
    let best = null;
    const see = (id, body, head) => {
        body.getWorldPosition(_aaT);
        head.getWorldPosition(_aaH);
        const dx = _aaT.x - eye.x,
            dz = _aaT.z - eye.z,
            flat = Math.hypot(dx, dz),
            d = Math.hypot(flat, _aaT.y - eye.y);
        if (d < AAS.near || d > AAS.dist) return;
        const yaw = Math.atan2(dx, dz),
            p0 = Math.atan2(_aaT.y - 0.22 - eye.y, flat),
            p1 = Math.atan2(_aaT.y + (_aaH.y - _aaT.y) * 0.55 - eye.y, flat);
        const dy = shortestAngleDiff(state.yaw, yaw),
            half = Math.atan2(AAS.edge, d),
            ey = Math.sign(dy) * Math.max(0, Math.abs(dy) - half),
            ep = state.pitch < p0 ? p0 - state.pitch : state.pitch > p1 ? p1 - state.pitch : 0;
        const err = Math.hypot(ey, ep),
            cone = Math.max(AAS.c0, Math.min(AAS.c1, Math.atan2(0.7, d)));
        if (err >= cone) return;
        const score = err / cone - (id === aas.id ? 0.3 : 0);
        if (!best || score < best.score)
            best = {
                id,
                score,
                err,
                cone,
                ey,
                ep,
                d,
                yaw,
                pitch: Math.atan2(_aaT.y - eye.y, flat),
                x: _aaT.x,
                y: _aaT.y,
                z: _aaT.z,
            };
    };
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (e.mesh && e.mesh.visible && !e.isDown && e.remoteGameMode === gameMode && !isTeammate(id))
            see(id, e.mesh.userData.torso, e.mesh.userData.head);
    }
    for (const m of dummyHitMeshes) {
        const q = m.userData.dummyRoot;
        if (q && q.userData.bodyHit === m && !(q.userData.respawnTimer > 0)) see(q.uuid, m, q.userData.headHit);
    }
    if (!best) {
        aas.id = null;
        return;
    }
    const same = best.id === aas.id;
    if (!same) {
        aas.id = best.id;
        aas.seen = 0;
        aas.losT = 0;
    }
    aas.losT -= dt;
    if (aas.losT <= 0) {
        // 間に壁や煙が無いか(1秒に約12回)
        aas.losT = 0.08;
        const to = _aaT.set(best.x, best.y, best.z);
        _aaH.copy(to).sub(eye).normalize();
        raycaster.set(eye, _aaH);
        raycaster.far = Math.max(0.1, best.d - 0.3);
        aas.los = !raycaster.intersectObjects(collidableMeshes, false).length && !isBlockedBySmoke(eye, to);
        raycaster.far = Infinity;
        if (!aas.los) aas.seen = 0;
    }
    const lastYaw = aas.yaw,
        lastPitch = aas.pitch;
    aas.yaw = best.yaw;
    aas.pitch = best.pitch;
    if (!aas.los) return;
    aas.seen += dt;
    const w = Math.max(0, Math.min(1, (aas.seen - AAS.wait) / 0.15)),
        k = (1 - best.err / best.cone) * w,
        scoped = state.adsActive && (kind === 'sniper' || kind === 'crossbow' || kind === 'dmr');
    aas.slow = 1 - AAS.slow * P[0] * k;
    const now = performance.now() / 1000,
        busy =
            now - aas.lookAt < AAS.hold || Math.hypot(state.moveForward, state.moveRight) > 0.12 || !!arAutoFireActive;
    if (!busy) return;
    if (same && dt > 0) {
        const m = AAS.maxRate * dt,
            a = shortestAngleDiff(lastYaw, best.yaw),
            b = best.pitch - lastPitch,
            q = AAS.track * P[1] * k * (scoped ? 0.3 : 1);
        if (Math.abs(a) < m) state.yaw += a * q;
        if (Math.abs(b) < m) state.pitch += b * q * 0.6; // ワープや速すぎる動きは追わない
    }
    if (!scoped && best.err > 0) {
        const s = Math.min(1, (AAS.pull * Math.min(1, AAS.pullD / best.d) * P[2] * k * dt) / best.err);
        state.yaw += best.ey * s;
        state.pitch += best.ep * s;
    }
    state.pitch = Math.max(-1.3, Math.min(1.3, state.pitch));
}

// 設定の効き目。値は CFG_T
// 視点の速さ。t: 画面をなぞった時(エイムアシストの減速はこちらだけ)
function lookK(t) {
    const s = state.adsActive ? (isSniperHeldNow() || isHolding('crossbow') ? cfg.sensScope : cfg.sensAds) / 100 : 1,
        k = LOOK_SENSITIVITY * scopeLookMult() * s * (t ? aas.slow : 1);
    return [((k * cfg.sensX) / 100) * (cfg.invX ? -1 : 1), ((k * cfg.sensY) / 100) * (cfg.invY ? -1 : 1)];
}

function cfgFov(aim, scoped) {
    // aim: のぞいた時の画角(のぞいていなければ 0)
    if (aim) return cfg.fov + ((aim - cfg.fov) * (scoped ? cfg.fovScope : cfg.fovAds)) / 100;
    return cfg.fov + (!cfg.fovFx || gameMode === 'lobby' ? 0 : state.sliding ? 7 : state.isRunning ? 3 : 0);
}
var cfgRun = false; // 自動で走らない設定の時、走るキーを押しているか
function cfgWalk(len) {
    // 入力の強さ。自動で走らない時は、走るまで歩きの速さに抑える
    len = Math.min(1, len);
    if (cfg.autoRun) return len;
    return (isMobileDevice() ? len > 0.94 : cfgRun) ? len : len * 0.6;
}

function cfgHoldUp(what) {
    // ボタンを離した時(押している間だけの設定)
    if (what === 'ads' && cfg.adsHold) {
        if (state.adsActive) setAdsActive(false);
        if (isRevolverFanning()) stopRevolverFanning();
    }
    if (what === 'crouch' && cfg.crouchHold) state.crouching = false;
    if (what === 'run' && !cfg.runToggle) cfgRun = false;
}
var cfgSlideAt = -9,
    cfgMelee = { down: false, at: 0 };
function cfgQuickDown(on) {
    if (on) cfgMelee.at = performance.now();
    cfgMelee.down = on;
}

function cfgKeepMelee() {
    // クイックメレーの後、押し続けていれば、そのまま持っておく
    if (
        !cfg.quickKeep ||
        quickAction.kind !== 'melee' ||
        !cfgMelee.down ||
        performance.now() - cfgMelee.at < cfg.quickWin * 1000
    )
        return false;
    equipAnim.onDrawComplete = null;
    onQuickReturnDrawn();
    return true;
}

// 当てた相手の輪郭を一瞬光らせる(輪郭の材質は1人に1つ)
const cfgGlow = new Map();
function cfgHitGlow(mesh) {
    if (!cfg.hitGlow || !mesh) return;
    let m = cfgGlow.get(mesh);
    if (m) {
        m.t = 0;
        return;
    }
    let mat = null;
    mesh.traverse((o) => {
        if (!mat && o.isMesh && o.material && o.material.isMeshBasicMaterial && o.material.side === THREE.BackSide)
            mat = o.material;
    });
    if (mat) cfgGlow.set(mesh, { mat, c: mat.color.getHex(), t: 0 });
}
const _cfgC = new THREE.Color();
// 武器の縁取り。角が割れないように、同じ場所の頂点は向きをそろえる
let cfgInkMat = null;
function cfgInkGeo(g) {
    if (g.userData.ink || !g.attributes.position || !g.attributes.normal) return;
    g.userData.ink = true;
    const P = g.attributes.position,
        N = g.attributes.normal,
        n = P.count,
        M = new Map(),
        key = (i) =>
            Math.round(P.getX(i) * 5e3) + ',' + Math.round(P.getY(i) * 5e3) + ',' + Math.round(P.getZ(i) * 5e3),
        out = new Float32Array(n * 3),
        K = [];
    for (let i = 0; i < n; i++) {
        const k = (K[i] = key(i));
        let v = M.get(k);
        if (!v) M.set(k, (v = [0, 0, 0]));
        v[0] += N.getX(i);
        v[1] += N.getY(i);
        v[2] += N.getZ(i);
    }
    for (let i = 0; i < n; i++) {
        const v = M.get(K[i]),
            l = Math.hypot(v[0], v[1], v[2]) || 1;
        out[i * 3] = v[0] / l;
        out[i * 3 + 1] = v[1] / l;
        out[i * 3 + 2] = v[2] / l;
    }
    g.setAttribute('inkN', new THREE.BufferAttribute(out, 3));
}

function cfgInk() {
    const w = player.userData.heldGun;
    if (!w || (!cfg.ink && !w.userData.inkList)) return;
    let L = w.userData.inkList;
    if (!L) {
        L = [];
        cfgInkMat =
            cfgInkMat ||
            new THREE.ShaderMaterial({
                side: THREE.BackSide,
                vertexShader:
                    'attribute vec3 inkN;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*inkN);p.xyz+=n*clamp(-p.z*.0045,.0012,.01);gl_Position=projectionMatrix*p;}',
                fragmentShader: 'void main(){gl_FragColor=vec4(.02,.02,.03,1.);}',
            });
        w.traverse((o) => {
            const m = o.material;
            if (
                o.isMesh &&
                !o.isInstancedMesh &&
                m &&
                !Array.isArray(m) &&
                !m.transparent &&
                m.blending === THREE.NormalBlending &&
                m.side !== THREE.BackSide &&
                m.depthWrite !== false
            )
                L.push(o);
        });
        L = L.map((o) => {
            cfgInkGeo(o.geometry);
            if (!o.geometry.attributes.inkN) return null;
            const q = new THREE.Mesh(o.geometry, cfgInkMat);
            q.raycast = () => {};
            q.userData.ink = true;
            q.renderOrder = o.renderOrder;
            o.add(q);
            return q;
        }).filter(Boolean);
        Object.defineProperty(w.userData, 'inkList', { value: L, enumerable: false, configurable: true });
    }
    for (const q of L) {
        q.visible = cfg.ink;
        if (q.geometry !== q.parent.geometry) {
            cfgInkGeo(q.parent.geometry);
            q.geometry = q.parent.geometry;
        }
    }
}

// 飛んでいる時に押したスライドを、着地した時にする
function cfgSlideWant() {
    if (!cfg.easySlide || state.onGround || !(Math.hypot(state.moveForward, state.moveRight) > 0.3)) return false;
    cfgSlideAt = performance.now();
    return true;
}

function cfgTick(dt) {
    // 毎フレーム
    if (cfgSlideAt > 0 && state.onGround) {
        if (performance.now() - cfgSlideAt > 700 || state.crouching) cfgSlideAt = -9;
        else if (state.isRunning && !state.sliding) {
            cfgSlideAt = -9;
            toggleSlide();
        }
    }
    for (const [m, g] of cfgGlow) {
        g.t += dt;
        if (g.t > 0.22 || !m.parent) {
            g.mat.color.setHex(g.c);
            cfgGlow.delete(m);
        } else g.mat.color.set(cfg.hitGlowB).lerp(_cfgC.set(cfg.hitGlowA), Math.min(1, g.t / 0.14));
    }
    cfgInk();
    sigTick();
    const s = state.adsActive && cfg.padScope;
    if (s !== cfgTick.s) {
        cfgTick.s = s;
        document.body.classList.toggle('pad-solid', s);
    }
}

// シグナル: 見ている場所を、味方に4.5秒見せる
const sigs = new Map();
let sigAt = -9;
function sigSend() {
    if (
        !cfg.sig ||
        pvp.isDown ||
        performance.now() - sigAt < 700 ||
        (gameMode !== 'arena' && !(duel.active && gameMode === 'duelArena' && isDuelTeamMode(duel.mode)))
    )
        return;
    sigAt = performance.now();
    const eye = computeRenderEyeWorld(),
        dir = currentAimForward();
    raycaster.set(eye, dir);
    raycaster.far = 200;
    const h = raycaster.intersectObjects(collidableMeshes, false)[0];
    raycaster.far = Infinity;
    if (!h) return;
    const f = (v) => +v.toFixed(2),
        p = h.point;
    sigShow(localPlayerId, p.x, p.y, p.z);
    if (gameMode === 'duelArena') broadcastEvent('sig', null, { px: f(p.x), py: f(p.y), pz: f(p.z) });
}

function sigHear(d) {
    const e = remotePlayers[d.from];
    if (
        !cfg.sig ||
        !e ||
        !duel.active ||
        gameMode !== 'duelArena' ||
        !isTeammate(d.from) ||
        ![d.px, d.py, d.pz].every((v) => isFinite(v) && Math.abs(v) < 500)
    )
        return;
    sigShow(d.from, +d.px, +d.py, +d.pz);
}

function sigShow(id, x, y, z) {
    const old = sigs.get(id);
    if (old) old.el.remove();
    const el = document.createElement('div');
    el.className = 'sig';
    el.innerHTML = '<svg viewBox="0 0 40 60"><path d="M20 3 L35 20 L20 57 L5 20 Z"/></svg><b></b><i></i>';
    el.querySelector('b').textContent = id === localPlayerId ? '' : (remotePlayers[id] || {}).name || '';
    document.body.appendChild(el);
    sigs.set(id, { el, p: new THREE.Vector3(x, y + 0.15, z), t: performance.now(), gm: gameMode, d: -1 });
    playSfx('ui_click');
}
const _sigV = new THREE.Vector3();
function sigTick() {
    for (const [id, s] of sigs) {
        const a = (performance.now() - s.t) / 1000;
        if (a > 4.5 || s.gm !== gameMode || !cfg.sig) {
            s.el.remove();
            sigs.delete(id);
            continue;
        }
        const v = _sigV.copy(s.p).applyMatrix4(camera.matrixWorldInverse),
            back = v.z > 0,
            d = Math.round(s.p.distanceTo(player.position));
        v.applyMatrix4(camera.projectionMatrix);
        let x = v.x,
            y = v.y;
        if (back) {
            x = -x;
            y = -1;
        }
        x = Math.max(-0.92, Math.min(0.92, x));
        y = Math.max(-0.8, Math.min(0.8, y));
        s.el.style.transform =
            'translate(' +
            (((x + 1) * innerWidth) / 2).toFixed(1) +
            'px,' +
            (((1 - y) * innerHeight) / 2).toFixed(1) +
            'px)';
        s.el.style.opacity = a > 4 ? (4.5 - a) * 2 : 1;
        if (d !== s.d) {
            s.d = d;
            s.el.querySelector('i').textContent = d + 'm';
        }
    }
}

// 陳列の画面の背景。無地の時は、台も外す
function cfgVwBg() {
    const g = vw.rig,
        c = { black: 0x000000, white: 0xffffff, green: 0x00c800, blue: 0x0a3cff }[cfg.vwBg];
    g.back.visible = g.tb.visible = c === undefined;
    g.sc.background.setHex(c === undefined ? 0x0b0a12 : c);
}

function cfgDeco() {
    return !cfg.noDeco;
}

// 絵の細かさ: 斜めから見た時のにじみ止めを切る(スマホで効く)
let cfgAniso = 0;
function cfgTexLite() {
    const C = renderer.capabilities,
        gl = renderer.getContext(),
        ext = renderer.extensions.get('EXT_texture_filter_anisotropic');
    if (!ext) return;
    cfgAniso = cfgAniso || C.getMaxAnisotropy();
    C.getMaxAnisotropy = () => (cfg.liteTex ? 1 : cfgAniso);
    const seen = new Set();
    scene.traverse((o) => {
        for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) {
            const t = m.map;
            if (!t || seen.has(t) || !(t.anisotropy > 1)) continue;
            seen.add(t);
            const w = renderer.properties.get(t).__webglTexture;
            if (!w) continue;
            renderer.state.bindTexture(gl.TEXTURE_2D, w);
            gl.texParameterf(
                gl.TEXTURE_2D,
                ext.TEXTURE_MAX_ANISOTROPY_EXT,
                Math.min(t.anisotropy, C.getMaxAnisotropy())
            );
        }
    });
}

function cfgShade(hex, k) {
    return (
        '#' +
        [1, 3, 5]
            .map((i) =>
                Math.round(parseInt(hex.slice(i, i + 2), 16) * k)
                    .toString(16)
                    .padStart(2, '0')
            )
            .join('')
    );
}

// クロスヘアの見た目。本物と設定の見本の両方に使う
function cfgChStyle(el) {
    const S = el.style,
        p = (k, v) => S.setProperty(k, v);
    el.classList.toggle('no-bar', !cfg.chBar);
    el.classList.toggle('no-dot', !cfg.chDot);
    el.classList.toggle('no-edge', !cfg.chEdge);
    p('--ch-scale', cfg.chScale / 100);
    p('--ch-rot', cfg.chRot + 'deg');
    p('--ch-color', cfg.chCol);
    p('--ch-len', cfg.chLen + 'px');
    p('--ch-th', cfg.chTh + 'px');
    p('--ch-op', 1 - cfg.chAlpha / 100);
    p('--ch-dc', cfg.chDotCol);
    p('--ch-ds', cfg.chDotSize + 'px');
    p('--ch-dop', 1 - cfg.chDotAlpha / 100);
}
const cfgWas = {};
function cfgApply() {
    // 値が変わった時と、始まりに1回
    const B = document.body.classList,
        R = document.documentElement.style,
        T = (c, on) => B.toggle(c, !!on),
        ch = (k) => {
            const v = JSON.stringify(cfg[k]),
                d = cfgWas[k] === undefined ? JSON.stringify(CFG_T[k][0]) : cfgWas[k];
            cfgWas[k] = v;
            return v !== d;
        };
    T('cfg-nohud', cfg.noHud);
    T('cfg-simple', cfg.hud === 'simple');
    T('cfg-noam', !cfg.slotAm);
    T('cfg-lolist', cfg.loView === 'list');
    T('lefty', cfg.lefty);
    T('ss-nobar', !cfg.ssBar);
    T('ss-nodot', !cfg.ssDot);
    R.setProperty('--edge', cfg.hudPad + 'px');
    R.setProperty('--ss-col', cfg.ssCol);
    document.getElementById('flash-blind').style.background = cfg.darkFlash ? '#000' : '';
    cfgChStyle(crosshairEl);
    const dg = ch('dmgCol'),
        dh = ch('dmgHead');
    if (dg || dh) {
        DMG_ST.n.face = cfg.dmgCol;
        DMG_ST.n.side = cfg.dmgCol === '#ffffff' ? '#7d8493' : cfgShade(cfg.dmgCol, 0.5);
        DMG_ST.h.face = cfg.dmgHead;
        DMG_ST.h.side = cfgShade(cfg.dmgHead, 0.54);
        for (const k in dmgGl) delete dmgGl[k];
    }
    if (ch('liteLight')) {
        sun.castShadow = !cfg.liteLight;
        shadowForceUpdate = true;
        if (gameMode === 'lobby') lobbyShadowBakePending = true;
    }
    if (ch('liteTex')) cfgTexLite();
    for (const c of HUD_CONTROLS) {
        const b = cfg.btn[c.id] || {},
            el = c.scaleTarget;
        if (!el) continue;
        el.classList.toggle('cfg-off', !!b.off);
        el.style.setProperty('--bo', 1 - (b.c ? b.a : cfg.padAlpha) / 100);
    }
    const l = ch('lefty'),
        h = ch('hudPad');
    if (l || h) applyHudLayout();
    if (ch('input') && cfg.input !== 'auto') blSetInput(cfg.input);
    if (cfg.autoRun) cfgRun = false;
    const on = cfg.aa !== 'off';
    if (on !== AIM_ASSIST_ENABLED) setAimAssistEnabled(on);
}

function cfgSet(k, v) {
    const c = cfgClean(k, v);
    if (c === undefined) return;
    cfg[k] = c;
    if (k === 'keys') cfgKeys();
    cfgSave();
    cfgApply();
}

// プロファイルと、設定のコード
const CFG_OLD = ['volumeSettings', 'lookSensitivity', 'breakline_quality_v1', 'perfHudEnabled', 'hudLayout']; // 前からの置き場にある物
function cfgOldGet() {
    const o = {};
    for (const k of CFG_OLD) {
        const v = accLs(k);
        if (typeof v === 'string') o[k] = v;
    }
    return o;
}

function cfgOldSet(L) {
    for (const k of CFG_OLD) {
        const d = ACC_KEYS.find((x) => x.k === k),
            v =
                L && typeof L[k] === 'string' && L[k].length < 8000
                    ? L[k]
                    : {
                          volumeSettings: JSON.stringify(VOLUME_DEFAULT),
                          lookSensitivity: '1',
                          perfHudEnabled: '0',
                          hudLayout: '{"v":6}',
                      }[k];
        if (v === undefined || v === accLs(k)) continue;
        accLsSet(k, v);
        try {
            d.ap(v);
        } catch (e) {}
    }
}

function cfgProfile(i) {
    // 空の所を選んだ時は、今の設定の写しから始める
    if (i === cfgBox.p) return;
    cfgBox.s[cfgBox.p] = { v: cfgSparse(), L: cfgOldGet() };
    const n = cfgBox.s[i];
    cfgBox.p = i;
    if (n) {
        cfgFrom(n.v);
        cfgOldSet(n.L);
    }
    cfgSave(true);
    cfgApply();
}

function cfgCode() {
    return (
        'BLS1-' +
        btoa(unescape(encodeURIComponent(JSON.stringify({ v: cfgSparse(), L: cfgOldGet() }))))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '')
    );
}

function cfgCodeLoad(s) {
    s = String(s || '').replace(/\s+/g, '');
    if (!/^BLS1-/.test(s) || s.length > 20000) return false;
    try {
        let b = s.slice(5).replace(/-/g, '+').replace(/_/g, '/');
        while (b.length % 4) b += '=';
        const o = JSON.parse(decodeURIComponent(escape(atob(b))));
        if (!o || typeof o.v !== 'object') return false;
        cfgFrom(o.v);
        cfgOldSet(o.L);
        cfgSave(true);
        cfgApply();
        return true;
    } catch (e) {
        return false;
    }
}
