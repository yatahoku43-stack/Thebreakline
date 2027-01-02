function snxPan(pos) {
    const e = camera.matrixWorld.elements,
        x = pos.x - camera.position.x,
        z = pos.z - camera.position.z,
        d = Math.hypot(x, z);
    return d < 0.5 ? 0 : Math.max(-1, Math.min(1, (x * e[0] + z * e[2]) / d)) * 0.8 * Math.min(1, d / 3);
}

function snxPanner(ctx, v) {
    if (!ctx.createStereoPanner) return null;
    const p = ctx.createStereoPanner();
    p.pan.value = v;
    return p;
}

// 今鳴らしている人(相手の動きを進めている間だけ入る)。gunAudio.destination は、この間は左右に振った出口を返す
function snxAt(pos, fn, key, att) {
    const was = SNX.at;
    SNX.at = pos ? { pos, key, att } : null;
    SNX.dest = null;
    try {
        return fn();
    } finally {
        SNX.at = was;
        SNX.dest = null;
    }
}

function snxAs(entry, fn) {
    return snxAt(entry && entry.mesh ? entry.mesh.position : null, fn, entry && entry.weaponKey);
}

function snxDest(A) {
    if (cfgFinK !== 1) {
        const k = cfgFinK;
        cfgFinK = 1;
        const o = snxDest(A),
            g = A.ctx.createGain();
        cfgFinK = k;
        g.gain.value = k;
        g.connect(o);
        return g;
    } // フィニッシャーの音量(設定)
    if (!A.bus) return A.masterGain || A.ctx.destination;
    if (!SNX.at) return A.bus;
    if (SNX.dest) return SNX.dest;
    const c = A.ctx,
        at = SNX.at,
        d = at.pos.distanceTo(camera.position),
        lp = c.createBiquadFilter(),
        p = snxPanner(c, snxPan(SNX.at.pos));
    lp.type = 'lowpass';
    lp.frequency.value = Math.max(1100, 19000 * Math.exp(-d / 26));
    let e = p || lp;
    if (p) lp.connect(p);
    if (at.att) {
        const g = c.createGain();
        g.gain.value = Math.min(1, 8 / Math.max(8, d)) * Math.max(0, Math.min(1, (60 - d) / 15));
        e.connect(g);
        e = g;
    }
    e.connect(A.bus);
    return (SNX.dest = lp);
}

// o: pos=場所(省略で自分) / vol / rate / wait=遅らせる秒 / ref=この距離までは大きいまま / far=聞こえる限界 / dry=響かせない
function snxPlay(name, o) {
    o = o || {};
    const L = SNX.buf[name];
    if (!L || !L.length) return false;
    const A = gunAudio;
    A.init();
    const c = A.ctx;
    if (!A.bus || c.state !== 'running') return true;
    const pos = o.pos || (SNX.at && SNX.at.pos);
    let v = SNX_DEF[name].v * (o.vol === undefined ? 1 : o.vol) * cfgFinK,
        pan = 0,
        lp = 0,
        send = 0;
    if (pos) {
        const d = pos.distanceTo(camera.position),
            ref = o.ref || 5,
            far = o.far || 42;
        if (d > far) return true;
        v *= Math.min(1, ref / Math.max(ref, d)) * Math.min(1, (far - d) / (far * 0.25));
        pan = snxPan(pos);
        if (d > 6) {
            lp = Math.max(900, 19000 * Math.exp(-d / 28));
            send = Math.min(0.9, d / 45);
        }
    }
    if (v < 0.003 || ((SNX.n || 0) > 56 && (pos || v < 0.3)) || ((SNX.n || 0) > 36 && v < 0.05)) return true; // 同時に鳴らす数の上限
    let i = (Math.random() * L.length) | 0;
    if (L.length > 1 && i === SNX.last[name]) i = (i + 1) % L.length;
    SNX.last[name] = i;
    const s = c.createBufferSource(),
        g = c.createGain();
    s.buffer = L[i];
    s.playbackRate.value = (o.rate || 1) * (0.97 + Math.random() * 0.06);
    g.gain.value = v;
    s.connect(g);
    let t = g;
    if (lp) {
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = lp;
        t.connect(f);
        t = f;
    }
    if (Math.abs(pan) > 0.02) {
        const p = snxPanner(c, pan);
        if (p) {
            t.connect(p);
            t = p;
        }
    }
    t.connect(o.dry ? A.dry : A.bus);
    if (send && !o.dry) {
        const q = c.createGain();
        q.gain.value = send;
        t.connect(q);
        q.connect(SNX.send);
    }
    s.start(c.currentTime + (o.wait || 0));
    SNX.n = (SNX.n || 0) + 1;
    s.onended = () => {
        SNX.n--;
    };
    if (o.h) o.h.g = g;
    window.__snxLog && window.__snxLog.push([name, +v.toFixed(3), +pan.toFixed(2), lp | 0]);
    return true;
}

function snxKey() {
    if (SNX.at && SNX.at.key) return SNX.at.key;
    try {
        return heldWeaponKey() || '';
    } catch (e) {
        return '';
    }
}

function snxOwner(gd) {
    if (!gd || SNX.at) return null;
    const h = player.userData.heldGun;
    if (h && h.userData === gd) return null;
    for (const id in remotePlayers) {
        const e = remotePlayers[id];
        if (e.weaponModel && e.weaponModel.userData === gd) return e;
    }
    return null;
}
const SNX_BLADE = {
        knife: 1,
        katana: 1,
        sickle: 1,
        candycane: 1,
        dagger: 1,
        gunblade: 1,
        glitchblade: 1,
        lt_glitchblade: 1,
    },
    SNX_BIG = {
        trowel: 1,
        chainsaw: 1,
        lance: 1,
        orbital: 1,
        shield: 1,
        banhammer: 1,
        ipbanhammer: 1,
        kickhammer: 1,
        lt_banhammer: 1,
    };
const SNX_CASE = {
    medkit: 1,
    medkit_long: 1,
    medkit_short: 1,
    briefcase: 1,
    satchel: 1,
    smoke: 1,
    flashbang: 1,
    molotov: 1,
    grappler: 1,
};
{
    const P = GunAudioEngine.prototype,
        old = {};
    for (const k of ['playGunshot', 'playMechanicalSnap', 'playDryClick', 'playShellBounce', 'playFistWhoosh'])
        old[k] = P[k];
    const GUN = { handgun: 'g_glock', pistol: 'g_glock', glock: 'g_glock' };

    // key を書かない時は、今持っている(鳴らしている)武器の音
    P.playGunshot = function (key, pos) {
        const k = key || snxKey(),
            n = SNX_DEF['g_' + k] ? 'g_' + k : GUN[k] || 'g_ar';
        if (!snxShot(n, pos)) old.playGunshot.call(this);
        else if (!SNX.at && !pos && (k === 'uzi' || k === 'wildcat'))
            snxPlay('sh_hard', { wait: 0.36 + Math.random() * 0.12, rate: 1.12, vol: 0.8 });
    };
    P.playMechanicalSnap = function (back = true, gd) {
        const e = snxOwner(gd);
        if (e) {
            snxAs(e, () => this.playMechanicalSnap(back));
            return;
        }
        const k = snxKey(),
            n = SNX_CASE[k] ? 'latch' : k === 'shotgun' ? (back ? 'pumpB' : 'pumpF') : back ? 'snapB' : 'snapF',
            big = k === 'rpg' || k === 'launcher' || k === 'crossbow' || k === 'sniper';
        if (!snxPlay(n, { rate: big ? 0.78 : 1, ref: 2.5, far: 18 })) old.playMechanicalSnap.call(this, back);
    };
    P.playDryClick = function () {
        if (!snxPlay('dry', { ref: 2.5, far: 16 })) old.playDryClick.call(this);
    };
    P.playFistWhoosh = function () {
        const k = snxKey();
        if (!snxPlay(SNX_BLADE[k] ? 'whBlade' : SNX_BIG[k] ? 'whBig' : 'whFist', { ref: 3, far: 26 }))
            old.playFistWhoosh.call(this);
    };
    P.playShellBounce = function () {
        const s = snxFloor(),
            k = snxKey();
        if (s === 'water') {
            snxPlay('i_water', { vol: 0.25, rate: 1.6, wait: 0.36 });
            return;
        }
        if (
            !snxPlay(
                k === 'shotgun' ? 'sh_hull' : s === 'grass' || s === 'carpet' || s === 'vinyl' ? 'sh_soft' : 'sh_hard',
                { wait: 0.34 + Math.random() * 0.1, ref: 3, far: 14 }
            )
        )
            old.playShellBounce.call(this);
    };
}

function snxFloor() {
    const t = performance.now();
    if (!(t - SNX.flT < 400)) {
        SNX.flT = t;
        SNX.fl = footstepSurfaceAt(SNX.at ? SNX.at.pos : player.position);
    }
    return SNX.fl;
}

function snxHitSurface(point, hit) {
    // 弾が当たった素材
    if (gameMode === 'duelArena' && activeDuelMap === 'splash') return point.y < 0.03 ? 'water' : 'vinyl';
    if (gameMode === 'duelArena' && activeDuelMap === 'rooms') return point.y < 0.05 ? 'grass' : 'concrete';
    let m = hit && hit.object && hit.object.material;
    if (Array.isArray(m)) m = m[(hit.face && hit.face.materialIndex) || 0] || m[0];
    const map = gameMode === 'duelArena' ? activeDuelMap : '',
        def = footstepMapDefault(point.x, point.z);
    if (!m) return def;
    if (!m.vertexColors) {
        const f = footstepSurfaceOfMaterial(m) || 'concrete';
        return f === 'metal' && m.roughness === undefined ? 'concrete' : f;
    }
    const g = hit.object.geometry,
        C = g && g.attributes.color;
    if (!C || !hit.face) return def; // まとめた形: 当たった面の色で見分ける
    _snxC.setRGB(C.getX(hit.face.a), C.getY(hit.face.a), C.getZ(hit.face.a)).getHSL(_snxH);
    const h = _snxH.h * 360,
        sat = _snxH.s,
        l = _snxH.l;
    const ch = sat * (1 - Math.abs(2 * l - 1)),
        yard = map === 'dock' || map === 'construction' || map === 'bridge'; // ch=色の濃さ(白っぽい色では sat が大きく出るので、こちらで見る)
    if (ch > 0.15 && h >= 65 && h <= 165) return map === 'forest' || map === 'ground' ? 'grass' : yard ? 'metal' : def;
    if (ch > 0.15 && h >= 12 && h <= 48 && l < 0.62) return yard ? 'metal' : 'wood';
    if ((ch > 0.38 && map !== 'station') || (ch < 0.08 && l < 0.17)) return 'metal';
    return def === 'grass' && point.y > 0.25 ? 'concrete' : def;
}

function snxImpact(point, isFlesh, hit) {
    // 作り置きがまだなら false
    if (isFlesh) return snxPlay(!SNX.at && SNX_BLADE[snxKey()] ? 'slice' : 'i_flesh', { pos: point, ref: 6, far: 36 });
    const s = snxHitSurface(point, hit),
        ok = snxPlay(SNX_DEF['i_' + s] ? 'i_' + s : 'i_concrete', { pos: point, ref: 5, far: 38 });
    if (ok && (s === 'metal' || s === 'concrete' || s === 'tile') && Math.random() < 0.1)
        snxPlay('rico', { pos: point, ref: 6, far: 40, wait: 0.02 });
    return ok;
}

function snxWhiz(b) {
    // 相手の弾が、頭のそばを通り過ぎた
    if (
        b.whz ||
        b.ownerId === localPlayerId ||
        b.traveled < 5 ||
        pvp.isDown ||
        (gameMode !== 'duelArena' && gameMode !== 'arena')
    )
        return;
    const c = camera.position,
        dx = b.pos.x - b.prev.x,
        dy = b.pos.y - b.prev.y,
        dz = b.pos.z - b.prev.z,
        L = dx * dx + dy * dy + dz * dz;
    if (L < 0.25) return; // 遅い弾は鳴らさない
    const u = ((c.x - b.prev.x) * dx + (c.y - b.prev.y) * dy + (c.z - b.prev.z) * dz) / L;
    if (u < 0 || u > 1) return;
    b.whz = true;
    _snxV.set(b.prev.x + dx * u, b.prev.y + dy * u, b.prev.z + dz * u);
    const d = _snxV.distanceTo(c);
    if (d > 2.6) return;
    const t = performance.now();
    if (t - (SNX.whT || 0) < 45) return;
    SNX.whT = t;
    snxPlay('whiz', { pos: _snxV, vol: 1 - d / 3.4, ref: 3 });
}
const _snxV = new THREE.Vector3(),
    _snxC = new THREE.Color(),
    _snxH = {};
function snxHurt(amount, src) {
    const t = performance.now();
    if (t - (SNX.huT || 0) < 110) return;
    SNX.huT = t;
    snxPlay('hurt', { vol: Math.min(1.2, 0.45 + amount / 60), pos: src || undefined, ref: 200, far: 400 });
}

function snxEquip(item) {
    if (/^(flaregun|dagger|kar98k|fist)$/.test(item) || !item) return;
    snxPlay(
        SNX_BLADE[item]
            ? 'eqBlade'
            : WEAPON_SPREAD[item] || item === 'handgun' || item === 'crossbow' || item === 'launcher' || item === 'rpg'
              ? 'eqGun'
              : 'eqTool',
        {}
    );
}

function snxBounce(p, r) {
    if (!r.collided || !/^(grenade|flash|launcher)$/.test(p.kind)) return;
    const v = p.vel.length(),
        t = performance.now();
    if (v < 1.1 || t - (p.snT || 0) < 80) return;
    p.snT = t;
    const s = snxFloorAt(p.pos);
    snxPlay(s === 'water' ? 'i_water' : s === 'vinyl' ? 'i_vinyl' : 'nade', {
        pos: p.pos,
        vol: Math.min(1, v / 7) * (s === 'grass' || s === 'carpet' ? 0.5 : 1),
        ref: 4,
        far: 30,
    });
}

function snxWet(pos) {
    return isSplashActive() && pos.y < 0.04;
}

function snxFloorAt(p) {
    return isSplashActive() ? (p.y < 0.05 ? 'water' : 'vinyl') : footstepMapDefault(p.x, p.z);
}

// 毎フレーム: 場所の切り替え・環境音・構え
// ロビーの屋上: 曲もテレビの音も無く、東京の外の音だけ。朝・昼・夕方・夜で変わる(空と同じ時計。虫の声は6〜10月の夜だけ)
var roofOn = false;
function roofHere() {
    try {
        return gameMode === 'lobby' && cigOnRoof(player.position);
    } catch (e) {
        return false;
    }
} // 起動の途中は、まだ無い

function roofKey() {
    const d = new Date((skyClock() + 9 * 3600) * 1000),
        h = d.getUTCHours(),
        m = d.getUTCMonth() + 1;
    return h >= 5 && h < 8
        ? 'roofAm'
        : h >= 8 && h < 16
          ? 'roofDay'
          : h >= 16 && h < 19
            ? 'roofEve'
            : m >= 6 && m <= 10
              ? 'roofBug'
              : 'roofNight';
}
Object.assign(SNX_BED, {
    city: [
        ['lowpass', 170, 0.7, 1.5, 0.2],
        ['bandpass', 430, 0.6, 0.5, 0.35],
    ],
    bug: [
        ['bandpass', 4200, 16, 1.6, 0.35],
        ['bandpass', 5200, 20, 0.9, 0.6],
    ],
});
Object.assign(SNX_DEF, {
    a_crow: {
        dur: 1.25,
        k: 3,
        v: 0.05,
        parts: [0, 0.52].flatMap((t) => [
            { w: 'sawtooth', f0: 690, f1: 540, a: 0.03, d: 0.4, g: 0.42, t },
            { n: 'bandpass', f0: 1500, f1: 1150, q: 2.2, a: 0.03, d: 0.38, g: 0.9, t },
        ]),
    },
    a_train: {
        dur: 6.2,
        k: 2,
        v: 0.06,
        lo: 1,
        parts: [{ n: 'lowpass', f0: 210, f1: 170, a: 2.0, d: 6.0, g: 1.3 }].concat(
            [0.9, 1.08, 1.9, 2.08, 2.9, 3.08, 3.9, 4.08].map((t) => ({
                n: 'bandpass',
                f0: 340,
                q: 2,
                d: 0.14,
                g: 1.5,
                t,
            }))
        ),
    },
    a_horn: {
        dur: 0.6,
        k: 2,
        v: 0.022,
        parts: [415, 523].map((f) => ({ w: 'triangle', f0: f, a: 0.02, d: 0.42, g: 0.5 })),
    },
    a_siren: {
        dur: 5.4,
        k: 1,
        v: 0.016,
        parts: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({
            f0: i % 2 ? 770 : 960,
            a: 0.04,
            d: 0.7,
            g: 0.55 * Math.sin(((i + 0.6) / 8) * Math.PI),
            t: i * 0.65,
        })),
    },
    a_cricket: {
        dur: 1.5,
        k: 3,
        v: 0.03,
        parts: [0, 0.48, 0.96].flatMap((q) =>
            [0, 1, 2, 3, 4, 5, 6].map((i) => ({ f0: 4350, a: 0.008, d: 0.045, g: 0.5, t: q + i * 0.052 }))
        ),
    },
});
SNX_PLACE.ark = [
    'lobby',
    [
        ['air', 0.045],
        ['hum', 0.03],
    ],
    [],
];
Object.assign(SNX_PLACE, {
    roofAm: [
        'out',
        [
            ['city', 0.05],
            ['wind', 0.03],
        ],
        [
            ['a_bird', 1.8, 6],
            ['a_crow', 9, 24],
            ['a_train', 30, 70],
        ],
    ],
    roofDay: [
        'out',
        [
            ['city', 0.085],
            ['wind', 0.04],
        ],
        [
            ['a_bird', 9, 26],
            ['a_horn', 16, 45],
            ['a_train', 25, 60],
        ],
    ],
    roofEve: [
        'out',
        [
            ['city', 0.075],
            ['wind', 0.036],
        ],
        [
            ['a_crow', 5, 15],
            ['a_train', 22, 55],
            ['a_horn', 25, 60],
        ],
    ],
    roofNight: [
        'out',
        [
            ['city', 0.036],
            ['wind', 0.05],
        ],
        [
            ['a_train', 45, 110],
            ['a_siren', 60, 170],
        ],
    ],
    roofBug: [
        'out',
        [
            ['city', 0.034],
            ['wind', 0.024],
            ['bug', 0.02],
        ],
        [
            ['a_cricket', 1.2, 4],
            ['a_train', 45, 110],
            ['a_siren', 70, 180],
        ],
    ],
});

function snxPlaceKey() {
    return gameMode === 'lobby'
        ? ark && arkHere()
            ? 'ark'
            : roofHere()
              ? roofKey()
              : 'lobby'
        : gameMode === 'arena'
          ? 'range'
          : SNX_PLACE[activeDuelMap]
            ? activeDuelMap
            : 'classic';
}

function snxAmbStop() {
    const c = gunAudio.ctx;
    for (const b of SNX.beds) {
        b.g.gain.setTargetAtTime(0, c.currentTime, 0.35);
        for (const s of b.s)
            try {
                s.stop(c.currentTime + 2.2);
            } catch (e) {}
    }
    SNX.beds = [];
}

function snxAmbStart(key) {
    SNX.next = {};
    for (const [n, v] of SNX_PLACE[key][1] || []) {
        const go = () => {
            if (SNX.amb !== key) return;
            const c = gunAudio.ctx,
                B = SNX.buf['bed_' + n][0],
                g = c.createGain(),
                b = { g, v, s: [] };
            g.gain.value = 0;
            g.connect(gunAudio.dry);
            for (const q of [-0.7, 0.7]) {
                const s = c.createBufferSource(),
                    p = snxPanner(c, q);
                s.buffer = B;
                s.loop = true;
                if (p) {
                    s.connect(p);
                    p.connect(g);
                } else s.connect(g);
                s.start(0, q > 0 ? 5.3 : 0);
                b.s.push(s);
            }
            g.gain.setTargetAtTime(SNX.hush ? 0 : v, c.currentTime, 0.9);
            SNX.beds.push(b);
        };
        if (SNX.buf['bed_' + n]) go();
        else snxRenderBed(n).then(go, () => {});
    }
}

function snxPlaceLoad(key) {
    // この場所で使う響きと環境音だけを作り、ほかの場所の分は捨てる
    const [env, beds, amb] = SNX_PLACE[key],
        need = (amb || []).map((a) => a[0]);
    if (env !== 'lobby') need.push('t_' + env);
    for (const n in SNX.buf)
        if (
            (/^[at]_/.test(n) && n !== 'a_buzz' && !need.includes(n)) ||
            (/^bed_/.test(n) && !/^bed_(fire|rocket)$/.test(n) && !(beds || []).some((b) => 'bed_' + b[0] === n))
        )
            delete SNX.buf[n];
    for (const n of need)
        if (!SNX.buf[n])
            snxRender(n)
                .then(() => snxRender(n))
                .then(() => {
                    if (SNX.amb !== key) snxPlaceLoad(SNX.amb);
                })
                .catch(() => {});
}

function updateSnx() {
    SNX.at = SNX.dest = null;
    const A = gunAudio;
    if (!A.bus || A.ctx.state !== 'running') return;
    if (!SNX.on) snxBuildAll();
    const key = snxPlaceKey();
    if (key !== SNX.amb) {
        SNX.amb = key;
        snxPlaceLoad(key);
        snxAmbStop();
        snxAmbStart(key);
        const e = SNX_PLACE[key][0];
        if (e !== SNX.env) {
            SNX.env = e;
            if (SNX_ENV[e]) SNX.conv.buffer = snxIR(A.ctx, SNX_ENV[e]);
            SNX.low = null;
        }
    }
    const low = renderQuality === 'low' || !SNX_ENV[SNX.env];
    if (low !== SNX.low) {
        SNX.low = low;
        SNX.send.disconnect();
        if (!low) SNX.send.connect(SNX.conv); // 画質「低」では、響きの計算ごと止める
        SNX.wet.gain.setTargetAtTime(low ? 0 : SNX_ENV[SNX.env].wet * SNX_WET * 4, A.ctx.currentTime, 0.05);
    }
    const now = performance.now() / 1000;
    for (const [n, a, b] of SNX_PLACE[key][2] || []) {
        if (SNX.next[n] === undefined) SNX.next[n] = now + a + Math.random() * b;
        if (now > SNX.next[n]) {
            SNX.next[n] = now + a + Math.random() * (b - a);
            const r = Math.random() * 6.283,
                d = 9 + Math.random() * 9;
            _snxV.set(camera.position.x + Math.cos(r) * d, camera.position.y + 2, camera.position.z + Math.sin(r) * d);
            snxPlay(n, { pos: _snxV, ref: 18, far: 60 });
        }
    }
    updateSnxLoops();
    const ads = !!state.adsActive;
    if (ads !== SNX.ads) {
        SNX.ads = ads;
        if (gameMode !== 'lobby') snxPlay('adsIn', { rate: ads ? 1 : 0.86 });
    }
}
document.addEventListener('visibilitychange', () => {
    SNX.hush = document.hidden;
    if (gunAudio.ctx)
        for (const b of SNX.beds) b.g.gain.setTargetAtTime(SNX.hush ? 0 : b.v, gunAudio.ctx.currentTime, 0.2);
}); // 画面を隠している間は環境音を止める

// 効果音の厚み(snx* の続き)
Object.assign(SNX_DEF, {
    // 撃った後に広がっていく響き(左右で別の音。場所ごと)
    t_out: {
        dur: 0.75,
        k: 2,
        st: 1,
        v: 0.15,
        parts: [{ wd: 1, n: 'lowpass', f0: 1200, f1: 150, a: 0.012, d: 0.7, g: 1.0 }],
    }, // 屋外: はね返らず、すっと空へ抜ける
    t_room: {
        dur: 0.6,
        k: 2,
        st: 1,
        v: 0.34,
        parts: [
            { wd: 1, n: 'lowpass', f0: 1900, f1: 420, a: 0.006, d: 0.5, g: 1.0 },
            { wd: 1, n: 'bandpass', f0: 260, q: 2.5, a: 0.008, d: 0.36, g: 1.0 },
        ],
    },
    far: {
        dur: 1.5,
        k: 3,
        st: 1,
        v: 0.62,
        drv: 1.2,
        parts: [
            { n: 'lowpass', f0: 1300, f1: 260, a: 0.004, d: 0.2, g: 1.4 },
            { f0: 92, f1: 40, d: 0.3, g: 1.2 },
            { wd: 1, n: 'lowpass', f0: 620, f1: 170, a: 0.09, d: 1.35, g: 0.7, t: 0.05 },
        ],
    }, // 遠くの銃声
    sub: {
        dur: 0.45,
        v: 0.5,
        parts: [
            { f0: 88, f1: 34, a: 0.004, d: 0.42, g: 1 },
            { f0: 176, f1: 60, d: 0.12, g: 0.3 },
        ],
    }, // 大きな銃の、体に来る低音

    // 前から合成だけだった銃
    g_hmg: snxGun({
        dur: 0.6,
        drv: 2.9,
        cr: [2200, 0.04, 1.6],
        b: [4600, 210, 0.2, 2.2],
        p: [140, 38, 0.19, 2.2],
        tl: [1200, 0.52, 0.28],
        act: [0.05, 0.62],
        v: 0.84,
    }),
    g_mini: snxGun({
        dur: 0.3,
        drv: 2.7,
        cr: [3000, 0.022, 1.4],
        b: [4300, 330, 0.1, 1.7],
        p: [170, 54, 0.09, 1.4],
        tl: [1400, 0.24, 0.15],
        v: 0.74,
    }),
    g_aim: snxGun({
        dur: 0.45,
        drv: 2.4,
        cr: [3300, 0.03, 1.4],
        b: [5000, 360, 0.13, 1.6],
        p: [190, 56, 0.12, 1.4],
        tl: [1500, 0.38, 0.2],
        act: [0.045, 1.1],
        v: 0.8,
        more: [{ w: 'square', f0: 1300, f1: 640, d: 0.06, g: 0.25 }],
    }),
    g_death: snxGun({
        dur: 1.4,
        drv: 3.2,
        cr: [2100, 0.065, 2.0],
        b: [4800, 140, 0.38, 2.6],
        p: [120, 26, 0.45, 3.0],
        tl: [1200, 1.3, 0.5],
        v: 1,
        more: [{ w: 'sawtooth', f0: 880, f1: 52, d: 0.7, g: 0.5, t: 0.02 }],
    }),
    g_nail: {
        dur: 0.34,
        drv: 1.9,
        v: 0.66,
        parts: [
            { n: 'bandpass', f0: 1900, f1: 900, q: 1.0, d: 0.07, g: 1.6 },
            { f0: 210, f1: 72, d: 0.09, g: 1.5 },
            { m: [2350, 3720, 5350], d: 0.14, g: 0.16, t: 0.004 },
            { wd: 1, n: 'highpass', f0: 3400, f1: 2200, a: 0.012, d: 0.24, g: 0.55, t: 0.03 },
        ],
    }, // 打つ + 空気が抜ける

    // リロードの部品(弾倉を抜く・入れる・たたく・服と装備がこすれる)
    r_out: {
        dur: 0.4,
        k: 3,
        v: 0.34,
        parts: [
            { n: 'bandpass', f0: 2900, f1: 1900, q: 3, d: 0.028, g: 1.1 },
            { n: 'bandpass', f0: 1500, f1: 2700, q: 1.2, a: 0.03, d: 0.15, g: 0.8, t: 0.03 },
            { f0: 360, f1: 210, w: 'triangle', d: 0.07, g: 0.6, t: 0.03 },
            { gr: 5, s: 0.18, m: [2700, 4100], d: 0.05, g: 0.1, t: 0.06 },
        ],
    },
    r_in: {
        dur: 0.42,
        k: 3,
        v: 0.4,
        parts: [
            { n: 'bandpass', f0: 1200, f1: 2300, q: 1.3, a: 0.03, d: 0.08, g: 0.7 },
            { n: 'bandpass', f0: 2100, f1: 900, q: 1.7, d: 0.09, g: 1.6, t: 0.055 },
            { f0: 250, f1: 105, w: 'triangle', d: 0.12, g: 1.2, t: 0.055 },
            { m: [1650, 2700, 4300], d: 0.13, g: 0.15, t: 0.058 },
            { gr: 4, s: 0.12, m: [3100, 4700], d: 0.05, g: 0.08, t: 0.08 },
        ],
    },
    r_slap: {
        dur: 0.22,
        k: 3,
        v: 0.4,
        parts: [
            { n: 'lowpass', f0: 1700, f1: 420, d: 0.08, g: 1.5 },
            { f0: 190, f1: 85, w: 'triangle', d: 0.1, g: 1.0 },
            { m: [1900, 3050], d: 0.08, g: 0.12, t: 0.006 },
        ],
    },
    cloth: {
        dur: 0.42,
        k: 4,
        v: 0.13,
        parts: [
            { n: 'bandpass', f0: 1500, f1: 2300, q: 0.7, a: 0.08, d: 0.26, g: 0.9 },
            { n: 'lowpass', f0: 800, f1: 400, a: 0.05, d: 0.3, g: 0.8, t: 0.05 },
            { gr: 5, s: 0.25, n: 'bandpass', f0: 3600, q: 3, d: 0.02, g: 0.25, t: 0.04 },
        ],
    },
    gear: {
        dur: 0.22,
        k: 5,
        v: 0.1,
        parts: [
            { n: 'bandpass', f0: 1900, f1: 1100, q: 0.9, a: 0.02, d: 0.13, g: 0.8 },
            { gr: 3, s: 0.09, m: [2600, 3900, 5400], d: 0.05, g: 0.14, t: 0.02 },
            { f0: 240, f1: 150, w: 'triangle', d: 0.05, g: 0.3, t: 0.03 },
        ],
    }, // 走ると装備が揺れる

    // 足音に重ねる、床の素材(かかと → つま先)
    s_concrete: {
        dur: 0.22,
        k: 5,
        v: 1,
        parts: [
            { n: 'lowpass', f0: 900, f1: 260, d: 0.07, g: 1.3 },
            { n: 'bandpass', f0: 2600, q: 0.8, d: 0.03, g: 0.5, t: 0.045 },
            { gr: 9, s: 0.1, n: 'bandpass', f0: 4200, q: 2, d: 0.01, g: 0.35, t: 0.03 },
        ],
    },
    s_tile: {
        dur: 0.22,
        k: 5,
        v: 1,
        parts: [
            { n: 'bandpass', f0: 1900, f1: 900, q: 1.2, d: 0.05, g: 1.3 },
            { m: [1450, 2350], d: 0.05, g: 0.14 },
            { n: 'bandpass', f0: 3300, q: 1.5, d: 0.025, g: 0.6, t: 0.05 },
        ],
    },
    s_wood: {
        dur: 0.3,
        k: 5,
        v: 1,
        parts: [
            { n: 'bandpass', f0: 420, f1: 220, q: 2.4, d: 0.13, g: 2.0 },
            { f0: 165, f1: 98, w: 'triangle', d: 0.12, g: 0.9 },
            { n: 'bandpass', f0: 1500, q: 1.4, d: 0.03, g: 0.6, t: 0.05 },
            { w: 'sawtooth', f0: 330, f1: 250, a: 0.03, d: 0.12, g: 0.05, t: 0.07 },
        ],
    },
    s_metal: {
        dur: 0.42,
        k: 5,
        v: 1,
        parts: [
            { n: 'bandpass', f0: 1300, f1: 700, q: 1.4, d: 0.07, g: 1.4 },
            { m: [410, 690, 1130, 1870], d: 0.34, g: 0.22 },
            { gr: 3, s: 0.09, m: [2300, 3400], d: 0.06, g: 0.08, t: 0.05 },
        ],
    },
    s_grass: {
        dur: 0.3,
        k: 5,
        v: 1,
        parts: [
            { n: 'lowpass', f0: 500, f1: 160, d: 0.1, g: 1.4 },
            { gr: 18, s: 0.2, n: 'bandpass', f0: 4200, q: 1.0, d: 0.022, g: 0.42 },
        ],
    },
    s_carpet: {
        dur: 0.2,
        k: 5,
        v: 1,
        parts: [
            { n: 'lowpass', f0: 420, f1: 130, d: 0.12, g: 1.7 },
            { n: 'bandpass', f0: 1500, q: 0.7, a: 0.03, d: 0.12, g: 0.25, t: 0.02 },
        ],
    },
    s_water: {
        dur: 0.5,
        k: 5,
        v: 1,
        parts: [
            { n: 'bandpass', f0: 700, f1: 1900, q: 0.8, a: 0.02, d: 0.24, g: 1.3 },
            { gr: 9, s: 0.32, w: 'sine', f0: 620, f1: 1300, d: 0.035, g: 0.35, t: 0.05, jf: 0.5, fade: 1 },
            { f0: 200, f1: 320, a: 0.01, d: 0.08, g: 0.5 },
        ],
    },
    land: {
        dur: 0.34,
        k: 3,
        v: 1,
        parts: [
            { n: 'lowpass', f0: 620, f1: 90, d: 0.18, g: 1.6 },
            { f0: 105, f1: 42, d: 0.2, g: 1.4 },
            { gr: 4, s: 0.14, m: [2400, 3700], d: 0.05, g: 0.08, t: 0.03 },
        ],
    },

    // 前の合成音に重ねる層
    metalHit: {
        dur: 0.8,
        k: 3,
        v: 0.4,
        parts: [
            { n: 'highpass', f0: 2600, d: 0.03, g: 1.2 },
            { m: [540, 1080, 1730, 2590, 3940, 5600], d: 0.65, g: 0.3 },
            { f0: 190, f1: 80, d: 0.12, g: 1.1 },
        ],
    },
    shBreak: {
        dur: 1.1,
        k: 2,
        st: 1,
        v: 0.6,
        parts: [
            { n: 'lowpass', f0: 4200, f1: 260, d: 0.2, g: 1.8 },
            { f0: 130, f1: 40, d: 0.3, g: 1.6 },
            { m: [480, 910, 1490, 2310, 3300], d: 0.7, g: 0.26 },
            { gr: 14, s: 0.7, m: [1900, 3100], d: 0.08, g: 0.16, t: 0.06, fade: 1 },
        ],
    },
    glass: {
        dur: 1.1,
        k: 3,
        st: 1,
        v: 0.42,
        parts: [
            { wd: 1, n: 'highpass', f0: 3600, d: 0.07, g: 1.4 },
            { gr: 30, s: 0.7, w: 'sine', f0: 4600, d: 0.08, g: 0.2, jf: 0.5, fade: 1 },
            { gr: 10, s: 0.5, n: 'bandpass', f0: 6200, q: 4, d: 0.02, g: 0.5, t: 0.05, fade: 1 },
        ],
    },
    fireUp: {
        dur: 1.1,
        k: 2,
        st: 1,
        v: 0.55,
        parts: [
            { wd: 1, n: 'lowpass', f0: 420, f1: 1500, a: 0.12, d: 0.95, g: 1.6 },
            { f0: 62, f1: 44, a: 0.06, d: 0.6, g: 0.9 },
            { gr: 14, s: 0.7, n: 'highpass', f0: 3600, d: 0.012, g: 0.5, t: 0.1 },
        ],
    },
    smoke: {
        dur: 1.6,
        k: 2,
        st: 1,
        v: 0.36,
        parts: [
            { n: 'lowpass', f0: 1400, f1: 160, d: 0.12, g: 1.6 },
            { f0: 150, f1: 55, d: 0.13, g: 1.2 },
            { wd: 1, n: 'bandpass', f0: 3000, f1: 1300, q: 0.6, a: 0.05, d: 1.5, g: 0.7, t: 0.03 },
        ],
    },
    bang: {
        dur: 0.9,
        k: 2,
        st: 1,
        drv: 2.8,
        v: 0.8,
        parts: [
            { n: 'highpass', f0: 2600, d: 0.06, g: 2.0 },
            { n: 'lowpass', f0: 7000, f1: 300, d: 0.22, g: 2.0 },
            { f0: 160, f1: 40, d: 0.25, g: 1.6 },
            { m: [3100, 4700], d: 0.5, g: 0.1 },
            { wd: 1, n: 'lowpass', f0: 1600, f1: 200, a: 0.03, d: 0.8, g: 0.4, t: 0.03 },
        ],
    },
    ice: {
        dur: 1.1,
        k: 3,
        st: 1,
        v: 0.42,
        parts: [
            { n: 'bandpass', f0: 2400, f1: 1200, q: 1.2, d: 0.05, g: 1.5 },
            { m: [2100, 3170, 4720, 6350], d: 0.5, g: 0.16 },
            { gr: 22, s: 0.7, w: 'sine', f0: 3400, f1: 3000, d: 0.07, g: 0.18, jf: 0.45, t: 0.02, fade: 1 },
        ],
    },
    frost: {
        dur: 0.6,
        k: 2,
        st: 1,
        v: 0.4,
        parts: [
            { wd: 1, n: 'highpass', f0: 3800, f1: 2300, a: 0.02, d: 0.5, g: 0.9 },
            { f0: 240, f1: 80, d: 0.12, g: 1.3 },
            { gr: 8, s: 0.35, w: 'sine', f0: 4200, d: 0.05, g: 0.16, jf: 0.4 },
        ],
    },
    energy: {
        dur: 1.2,
        k: 2,
        st: 1,
        v: 0.55,
        parts: [
            { f0: 95, f1: 30, d: 0.6, g: 2.0 },
            { w: 'sawtooth', f0: 420, f1: 60, d: 0.45, g: 0.45 },
            { wd: 1, n: 'bandpass', f0: 1800, f1: 300, q: 0.7, a: 0.01, d: 0.9, g: 1.1 },
            { gr: 16, s: 0.7, n: 'highpass', f0: 5000, d: 0.012, g: 0.4, t: 0.04 },
            { w: 'triangle', f0: 760, f1: 180, a: 0.02, d: 0.9, g: 0.25 },
        ],
    },
    warp: {
        dur: 1.0,
        k: 2,
        st: 1,
        v: 0.34,
        parts: [
            { f0: 180, f1: 1500, a: 0.25, d: 0.5, g: 0.6 },
            { w: 'triangle', f0: 1600, f1: 240, d: 0.5, g: 0.5, t: 0.36 },
            { wd: 1, n: 'bandpass', f0: 600, f1: 4200, q: 1.4, a: 0.35, d: 0.6, g: 1.0 },
            { gr: 12, s: 0.5, w: 'sine', f0: 2600, d: 0.08, g: 0.14, t: 0.35, jf: 0.5 },
        ],
    },
    spear: {
        dur: 0.45,
        k: 3,
        v: 0.4,
        parts: [
            { n: 'bandpass', f0: 700, f1: 3000, q: 1.2, a: 0.05, d: 0.18, g: 1.4 },
            { m: [1700, 2650, 4100], a: 0.03, d: 0.34, g: 0.07, t: 0.04 },
            { f0: 150, f1: 75, a: 0.03, d: 0.14, g: 0.5 },
        ],
    },
    stick: {
        dur: 0.6,
        k: 3,
        v: 0.46,
        parts: [
            { n: 'bandpass', f0: 1100, f1: 500, q: 1.6, d: 0.07, g: 1.8 },
            { f0: 210, f1: 80, d: 0.12, g: 1.3 },
            { w: 'triangle', f0: 148, f1: 140, d: 0.5, g: 0.35, t: 0.02 },
            { m: [890, 1420], d: 0.4, g: 0.1, t: 0.01 },
        ],
    }, // 刺さって震える
    hook: {
        dur: 0.6,
        k: 2,
        v: 0.42,
        parts: [
            { n: 'lowpass', f0: 2400, f1: 260, d: 0.1, g: 1.6 },
            { f0: 190, f1: 60, d: 0.1, g: 1.2 },
            { n: 'bandpass', f0: 2600, f1: 1300, q: 1.8, a: 0.03, d: 0.45, g: 0.6, t: 0.03 },
            { gr: 16, s: 0.4, m: [2900], d: 0.02, g: 0.14, t: 0.04 },
        ],
    },
    place: {
        dur: 0.5,
        k: 3,
        v: 0.4,
        parts: [
            { n: 'lowpass', f0: 1000, f1: 200, d: 0.1, g: 1.7 },
            { f0: 150, f1: 62, d: 0.13, g: 1.2 },
            { m: [1240, 2010, 3150], d: 0.13, g: 0.12, t: 0.01 },
            { n: 'bandpass', f0: 2300, q: 3, d: 0.03, g: 0.8, t: 0.13 },
        ],
    },
    brick: {
        dur: 0.45,
        k: 3,
        v: 0.42,
        parts: [
            { n: 'bandpass', f0: 900, f1: 480, q: 1.4, d: 0.07, g: 1.8 },
            { f0: 230, f1: 110, w: 'triangle', d: 0.08, g: 1.1 },
            { gr: 12, s: 0.28, n: 'bandpass', f0: 2300, q: 2, d: 0.018, g: 0.4, t: 0.02, fade: 1 },
        ],
    },
    zap: {
        dur: 0.45,
        k: 3,
        st: 1,
        v: 0.36,
        parts: [
            { w: 'sawtooth', f0: 1700, f1: 280, d: 0.14, g: 0.5 },
            { f0: 210, f1: 70, d: 0.13, g: 1.1 },
            { gr: 10, s: 0.24, n: 'highpass', f0: 4600, d: 0.012, g: 0.5 },
            { wd: 1, n: 'bandpass', f0: 2600, f1: 1200, q: 0.8, d: 0.2, g: 0.7 },
        ],
    },
    horn: {
        dur: 1.8,
        k: 1,
        st: 1,
        v: 0.26,
        parts: [
            { w: 'sawtooth', f0: 110, f1: 108, a: 0.15, d: 1.7, g: 0.5 },
            { w: 'sawtooth', f0: 165.6, f1: 163, a: 0.2, d: 1.6, g: 0.3 },
            { wd: 1, n: 'bandpass', f0: 480, q: 1.2, a: 0.1, d: 1.5, g: 0.5 },
        ],
    },
    slamS: {
        dur: 1.2,
        k: 2,
        st: 1,
        drv: 2.0,
        v: 0.7,
        parts: [
            { f0: 105, f1: 26, d: 0.6, g: 2.4 },
            { n: 'lowpass', f0: 2400, f1: 140, d: 0.3, g: 2.0 },
            { gr: 18, s: 0.8, n: 'bandpass', f0: 1700, q: 2, d: 0.03, g: 0.5, t: 0.08, fade: 1 },
            { wd: 1, n: 'lowpass', f0: 600, f1: 90, a: 0.04, d: 1.1, g: 0.6 },
        ],
    },
    rev: {
        dur: 0.6,
        k: 3,
        drv: 1.8,
        v: 0.3,
        parts: [
            { w: 'sawtooth', f0: 78, f1: 165, a: 0.04, d: 0.55, g: 0.9 },
            { w: 'square', f0: 157, f1: 331, a: 0.04, d: 0.5, g: 0.3 },
            { n: 'bandpass', f0: 2600, f1: 3800, q: 1.2, a: 0.04, d: 0.5, g: 0.5 },
        ],
    },
    heart: {
        dur: 0.42,
        k: 2,
        v: 0.42,
        parts: [
            { f0: 66, f1: 38, a: 0.01, d: 0.15, g: 1 },
            { f0: 58, f1: 34, a: 0.01, d: 0.17, g: 0.75, t: 0.2 },
            { n: 'lowpass', f0: 140, a: 0.01, d: 0.12, g: 0.5 },
        ],
    },
    a_steam: {
        dur: 1.6,
        k: 2,
        v: 0.035,
        parts: [{ n: 'bandpass', f0: 3200, f1: 2100, q: 0.7, a: 0.15, d: 1.4, g: 1 }],
    },
    a_clank: {
        dur: 0.9,
        k: 3,
        v: 0.035,
        parts: [
            { m: [510, 870, 1430, 2250], d: 0.8, g: 0.6 },
            { n: 'bandpass', f0: 1300, q: 1.4, d: 0.04, g: 1 },
        ],
    },
    a_leaf: {
        dur: 1.3,
        k: 3,
        st: 1,
        v: 0.04,
        parts: [{ wd: 1, n: 'bandpass', f0: 3400, f1: 4600, q: 0.6, a: 0.45, d: 1.2, g: 1 }],
    },
    a_drip: {
        dur: 0.4,
        k: 3,
        v: 0.05,
        parts: [
            { f0: 900, f1: 1750, a: 0.004, d: 0.06, g: 1 },
            { f0: 1200, f1: 2300, d: 0.04, g: 0.4, t: 0.09 },
        ],
    },
});
for (const k in SNX_DEF)
    if (/^g_/.test(k) || k === 'boom' || k === 'debris' || k === 'rpg') {
        SNX_DEF[k].st = 1;
        for (const p of SNX_DEF[k].parts) if (p.n && (p.a || p.gr)) p.wd = 1;
        if (/^g_/.test(k)) SNX_DEF[k].k = 2;
    } // 後ろに伸びる音だけ左右に広げる(破裂は真ん中)
for (const k of [
    't_out',
    't_room',
    'far',
    'sub',
    'boom',
    'debris',
    'heart',
    'horn',
    'fireUp',
    'smoke',
    'energy',
    'warp',
    'slamS',
    'boing',
    'whBig',
    'land',
    'cloth',
    'rico',
    'a_bird',
    'a_gull',
    'a_creak',
    'a_lap',
    'a_steam',
    'a_clank',
    'a_drip',
    'a_leaf',
])
    SNX_DEF[k].lo = 1;
Object.assign(SNX_BED, {
    fire: [
        ['lowpass', 340, 0.7, 1.5, 0.5],
        ['bandpass', 1300, 0.6, 0.45, 0.8],
    ],
    rocket: [
        ['lowpass', 700, 0.7, 1.4, 0.2],
        ['bandpass', 1900, 0.7, 0.6, 0.3],
    ],
});
SNX_PLACE.construction[2].push(['a_clank', 7, 20]);
SNX_PLACE.station[2].push(['a_steam', 9, 24], ['a_clank', 12, 30]);
SNX_PLACE.forest[2].push(['a_leaf', 4, 11]);
SNX_PLACE.rooms[2].push(['a_drip', 6, 18]);
SNX_PLACE.dock[2].push(['a_lap', 3, 9]);

// 銃声の重ね方
// 本体 + 場所の尾(連射では前の尾を消して付け直すので、撃ち終わりにだけ長く残る)+ 大きな銃の低音。遠い銃は、丸い「far」へ入れ替わっていく
const SNX_HEAVY = {
    sniper: 1,
    kar98k: 0.95,
    shotgun: 0.9,
    death: 1,
    revolver: 0.7,
    dmr: 0.65,
    gunblade: 0.5,
    hmg: 0.55,
    rpg: 1,
    gl: 0.5,
    ar: 0.4,
    burst: 0.36,
    aim: 0.36,
    glock: 0.28,
    uzi: 0.24,
    wildcat: 0.22,
    mini: 0.24,
};
const SNX_TAIL = {};
function snxShot(n, pos, vol) {
    pos = pos || (SNX.at && SNX.at.pos) || null;
    const k = n.replace(/^g_/, ''),
        w = SNX_HEAVY[k] || 0.3,
        V = vol === undefined ? 1 : vol,
        d = pos ? pos.distanceTo(camera.position) : 0,
        f = Math.max(0, Math.min(1, (d - 22) / 55)),
        wait = Math.min(0.16, d / 500);
    if (f < 0.97 && !snxPlay(n, { pos, ref: 9, far: 130, vol: V * (1 - f * 0.75), wait })) return false;
    if (f > 0.05) snxPlay('far', { pos, ref: 14, far: 150, vol: V * f * (0.6 + w * 0.6), rate: 1.25 - w * 0.4, wait });
    if (d < 90) {
        const who = pos ? 'o' + ((SNX.at && SNX.at.key) || k) : 'me',
            now = gunAudio.ctx.currentTime,
            was = SNX_TAIL[who];
        if (was && now - was.t < 0.9) {
            was.g.gain.cancelScheduledValues(now);
            was.g.gain.setTargetAtTime(0, now + 0.01, 0.05);
        }
        const h = {};
        if (
            snxPlay('t_' + (SNX.env === 'room' ? 'room' : 'out'), {
                pos,
                ref: 16,
                far: 110,
                vol: V * (0.35 + w * 0.75),
                rate: 1.08 - w * 0.16,
                wait: wait + 0.015,
                h,
            }) &&
            h.g
        )
            SNX_TAIL[who] = { g: h.g, t: now };
    }
    if (!pos && w >= 0.4) snxPlay('sub', { vol: V * w });
    if (!pos) snxDuck(0.35 + w * 0.5);
    return true;
}

function snxDuck(k) {
    const t = gunAudio.ctx.currentTime;
    if (t - (SNX.dkT || 0) < 0.05) return;
    SNX.dkT = t;
    for (const b of SNX.beds) {
        b.g.gain.cancelScheduledValues(t);
        b.g.gain.setTargetAtTime(SNX.hush ? 0 : b.v * (1 - Math.min(0.9, k)), t, 0.01);
        b.g.gain.setTargetAtTime(SNX.hush ? 0 : b.v, t + 0.12, 0.35);
    }
} // 自分が撃つ間は、環境音が引っこむ

function snxMuffle(d) {
    // すぐ近くの爆発: 少しの間、耳がこもる
    if (d > 6 || pvp.isDown || !SNX.muf) return;
    const t = gunAudio.ctx.currentTime,
        k = 1 - d / 8,
        f = SNX.muf.frequency;
    f.cancelScheduledValues(t);
    f.setValueAtTime(20000, t);
    f.setValueAtTime(20000, t + 0.1);
    f.exponentialRampToValueAtTime(1500 / (0.4 + k), t + 0.22);
    f.exponentialRampToValueAtTime(20000, t + 0.55 + 0.6 * k);
}

// 足音
function snxStep(surface, v, out, heavy, kind) {
    // v は前の計算のまま(距離・設定・しゃがみ)。同じ出口につなぐので、聞こえる距離は変わらない
    const go = (n, vol) => {
        const L = SNX.buf[n];
        if (!L) return;
        const c = gunAudio.ctx,
            s = c.createBufferSource(),
            g = c.createGain();
        let i = (Math.random() * L.length) | 0;
        if (i === SNX.last[n]) i = (i + 1) % L.length;
        SNX.last[n] = i;
        s.buffer = L[i];
        s.playbackRate.value = (heavy ? 0.86 : 1) * (0.93 + Math.random() * 0.14);
        g.gain.value = vol;
        s.connect(g);
        g.connect(out);
        s.start();
    };
    go(SNX_DEF['s_' + surface] ? 's_' + surface : 's_concrete', v * 0.65);
    if (heavy) go('land', v * 0.9);
    if (heavy || v > 0.02) go('gear', v * 0.3);
}

// 鳴り続ける音(火・ロケット)
const snxLoops = new Map();
function snxLoop(key, bed, pos, vol, rate) {
    let o = snxLoops.get(key);
    if (!o) {
        if (snxLoops.size > 7) return;
        o = { on: 0 };
        snxLoops.set(key, o);
        const L = SNX.buf['bed_' + bed];
        if (!L) {
            if (!SNX['w_' + bed]) {
                SNX['w_' + bed] = 1;
                snxRenderBed(bed).catch(() => {});
            }
            snxLoops.delete(key);
            return;
        }
        const c = gunAudio.ctx;
        o.s = c.createBufferSource();
        o.s.buffer = L[0];
        o.s.loop = true;
        o.g = c.createGain();
        o.g.gain.value = 0;
        o.f = c.createBiquadFilter();
        o.f.type = 'lowpass';
        o.p = snxPanner(c, 0);
        o.s.connect(o.f);
        o.f.connect(o.g);
        if (o.p) {
            o.g.connect(o.p);
            o.p.connect(gunAudio.bus);
        } else o.g.connect(gunAudio.bus);
        o.s.start(0, Math.random() * 8);
    }
    const t = gunAudio.ctx.currentTime,
        d = pos.distanceTo(camera.position),
        far = 34;
    o.on = SNX.fr;
    o.g.gain.setTargetAtTime(vol * Math.min(1, 4 / Math.max(4, d)) * Math.max(0, Math.min(1, (far - d) / 12)), t, 0.06);
    o.f.frequency.setTargetAtTime(Math.max(700, 16000 * Math.exp(-d / 20)), t, 0.1);
    if (o.p) o.p.pan.setTargetAtTime(snxPan(pos), t, 0.05);
    if (rate) o.s.playbackRate.setTargetAtTime(rate, t, 0.05);
}

function updateSnxLoops() {
    SNX.fr = (SNX.fr || 0) + 1;
    const now = performance.now() / 1000;
    for (const z of fireZones)
        if (z.mode === gameMode) {
            snxLoop(z, 'fire', z.pos, 0.42 * Math.min(1, z.life / 0.8));
            if (Math.random() < 0.16) snxPlay('a_buzz', { pos: z.pos, vol: 0.9, rate: 1.7, ref: 4, far: 22 });
        }
    for (const z of flareZones)
        if (z.mode === gameMode) snxLoop(z, 'fire', z.pos, 0.36 * Math.min(1, z.life / 0.8), 1.35);
    for (const p of projectiles)
        if ((p.kind === 'rpg' || p.kind === 'flare') && p.mode === gameMode)
            snxLoop(p, 'rocket', p.pos, p.kind === 'rpg' ? 0.7 : 0.22, p.kind === 'rpg' ? 1 : 1.5);
    for (const [k, o] of snxLoops)
        if (o.on !== SNX.fr) {
            const t = gunAudio.ctx.currentTime;
            o.g.gain.setTargetAtTime(0, t, 0.07);
            o.s.stop(t + 0.5);
            snxLoops.delete(k);
        }
    if ((gameMode === 'duelArena' || gameMode === 'arena') && !pvp.isDown && pvp.hp > 0 && pvp.hp <= pvp.maxHp * 0.28) {
        if (now > (SNX.hbT || 0)) {
            const q = pvp.hp / (pvp.maxHp * 0.28);
            SNX.hbT = now + 0.62 + 0.38 * q;
            snxPlay('heart', { vol: 1 - q * 0.45, dry: 1 });
        }
    } // 体力が少ない時の鼓動
}
