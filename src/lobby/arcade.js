const arcBest = (() => {
    try {
        return JSON.parse(localStorage.getItem(ARC_KEY)) || {};
    } catch (e) {
        return {};
    }
})();

function arcText(k, t, x, y, px, col, al) {
    k.font = 'bold ' + px + 'px monospace';
    k.textAlign = al || 'center';
    k.textBaseline = 'middle';
    k.fillStyle = 'rgba(0,0,0,0.6)';
    k.fillText(t, x + 1, y + 1);
    k.fillStyle = col;
    k.fillText(t, x, y);
}

function arcBurst(P, x, y, col, n, v) {
    for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283,
            s = v * (0.3 + Math.random());
        P.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0.3 + Math.random() * 0.4, c: col });
    }
}

function arcParts(P, dt) {
    for (const q of P) {
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.t -= dt;
    }
    for (let i = P.length; i--;) if (P[i].t <= 0) P.splice(i, 1);
}

// 1台目「STAR PATROL」: 縦の撃ち合い。5面ごとに大物が出る。P を取ると弾が増える
function arcStar() {
    const G = { id: 'star', name: 'STAR PATROL', col: '#3ad0ff', score: 0, over: false, lives: 3, wave: 0 };
    let x = 120,
        y = 280,
        cd = 0,
        pw = 1,
        inv = 0,
        sh,
        E,
        B,
        S,
        P,
        I,
        st = [],
        wt = 0,
        msg = 0,
        shk = 0;
    for (let i = 0; i < 46; i++) st.push([Math.random() * ARC_W, Math.random() * ARC_H, 20 + Math.random() * 90]);
    const next = () => {
        G.wave++;
        msg = 1.4;
        wt = 0;
        const w = G.wave;
        if (w % 5 === 0) E.push({ k: 9, x: 120, y: -30, hp: 40 + w * 5, m: 40 + w * 5, t: 0, r: 26, s: 1000 });
        else {
            const n = Math.min(14, 5 + w),
                k = w % 3;
            for (let i = 0; i < n; i++)
                E.push({
                    k: k,
                    x: k === 1 ? (i % 2 ? 40 : 200) : 24 + (i % 7) * 32,
                    y: -20 - (k === 1 ? i * 26 : ((i / 7) | 0) * 30 + (i % 7) * 6),
                    hp: 1 + ((w / 4) | 0) + (k === 2 ? 1 : 0),
                    t: i * 0.35,
                    r: 10,
                    x0: 0,
                    s: [50, 80, 120][k],
                });
            for (const e of E) e.x0 = e.x;
        }
    };
    const hurt = (q) => {
        if (inv > 0) return;
        G.lives--;
        inv = 2.2;
        pw = Math.max(1, pw - 1);
        shk = 0.35;
        arcBurst(P, x, y, '#ffffff', 26, 130);
        q('a5');
        if (G.lives < 0) {
            G.lives = 0;
            G.over = true;
        }
    };
    G.reset = () => {
        G.score = 0;
        G.over = false;
        G.lives = 3;
        G.wave = 0;
        x = 120;
        y = 280;
        pw = 1;
        inv = 1.5;
        E = [];
        B = [];
        S = [];
        P = [];
        I = [];
        next();
    };
    G.reset();
    G.ai = () => {
        let tx = 120 + Math.sin(performance.now() / 700) * 60,
            d = 1e9;
        for (const e of E)
            if (e.y > 0 && e.y < 220 && e.y > 220 - d) {
                d = 220 - e.y;
                tx = e.x;
            }
        for (const s of S) if (Math.abs(s.x - x) < 16 && y - s.y < 70 && y > s.y) tx = x + (s.x > x ? -40 : 40);
        return { x: Math.max(-1, Math.min(1, (tx - x) / 12)), y: 0, fire: true };
    };
    G.step = (dt, inp, q) => {
        for (const s of st) {
            s[1] += s[2] * dt;
            if (s[1] > ARC_H) {
                s[1] = 0;
                s[0] = Math.random() * ARC_W;
            }
        }
        arcParts(P, dt);
        shk = Math.max(0, shk - dt);
        msg = Math.max(0, msg - dt);
        if (G.over) return;
        if (inp.tx !== undefined) {
            x += Math.max(-300 * dt, Math.min(300 * dt, inp.tx - x));
            y += Math.max(-300 * dt, Math.min(300 * dt, inp.ty - y));
        }
        x = Math.max(10, Math.min(230, x + inp.x * 150 * dt));
        y = Math.max(150, Math.min(308, y + inp.y * 130 * dt));
        inv = Math.max(0, inv - dt);
        cd -= dt;
        if (inp.fire && cd <= 0) {
            cd = 0.16;
            q('a1');
            for (let i = 0; i < pw; i++)
                B.push({ x: x + (i - (pw - 1) / 2) * 8, y: y - 10, vx: (i - (pw - 1) / 2) * 22 });
        }
        for (const b of B) {
            b.y -= 330 * dt;
            b.x += b.vx * dt;
        }
        for (const s of S) {
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            if (Math.abs(s.x - x) < 6 && Math.abs(s.y - y) < 7) {
                s.y = 999;
                hurt(q);
            }
        }
        const w = G.wave;
        for (const e of E) {
            e.t += dt;
            if (e.k === 9) {
                e.y = Math.min(62, e.y + 30 * dt);
                e.x = 120 + Math.sin(e.t * 0.8) * 74;
                if ((e.f = (e.f || 1.2) - dt) <= 0) {
                    e.f = 1.0;
                    for (let i = -2; i <= 2; i++) S.push({ x: e.x, y: e.y + 18, vx: i * 34, vy: 100 + w * 3 });
                }
            } else if (e.k === 0) {
                e.y += (24 + w * 1.5) * dt;
                e.x = e.x0 + Math.sin(e.t * 2) * 20;
            } else if (e.k === 1) {
                e.y += 46 * dt;
                e.x = 120 + Math.cos(e.t * 1.5) * (e.x0 < 120 ? -88 : 88);
            } else {
                e.y += (e.t > 2.4 ? 150 : 34) * dt;
                if (e.t > 2.4 && e.y < y) e.x += Math.sign(x - e.x) * 46 * dt;
            }
            if (e.k !== 9 && e.y > 10 && e.y < 200 && Math.random() < dt * (0.1 + w * 0.012)) {
                const dx = x - e.x,
                    dy = y - e.y,
                    l = Math.hypot(dx, dy) || 1,
                    v = 85 + w * 4;
                S.push({ x: e.x, y: e.y, vx: (dx / l) * v, vy: (dy / l) * v });
            }
            for (const b of B)
                if (e.hp > 0 && b.y > -20 && Math.abs(b.x - e.x) < e.r && Math.abs(b.y - e.y) < e.r) {
                    b.y = -99;
                    e.hp--;
                    e.h = 0.07;
                    if (e.hp <= 0) {
                        G.score += e.s;
                        q('a2');
                        arcBurst(
                            P,
                            e.x,
                            e.y,
                            ['#ffb347', '#ff5fd2', '#7fe08a'][e.k] || '#ffffff',
                            e.k === 9 ? 60 : 14,
                            e.k === 9 ? 170 : 90
                        );
                        if (e.k === 9 || Math.random() < 0.09) I.push({ x: e.x, y: e.y });
                    }
                }
            e.h = Math.max(0, (e.h || 0) - dt);
            if (e.hp > 0 && Math.abs(e.x - x) < e.r + 4 && Math.abs(e.y - y) < e.r + 4) {
                if (e.k !== 9) e.hp = 0;
                hurt(q);
            }
            if (e.y > 340) {
                e.y = -20;
                e.t = 0;
            }
        }
        for (const i of I) {
            i.y += 60 * dt;
            if (Math.abs(i.x - x) < 14 && Math.abs(i.y - y) < 14) {
                i.y = 999;
                G.score += 200;
                if (pw < 5) pw++;
                else G.lives = Math.min(5, G.lives + 1);
                q('a3');
            }
        }
        E = E.filter((e) => e.hp > 0);
        B = B.filter((b) => b.y > -10);
        S = S.filter((s) => s.y < 330 && s.y > -30 && s.x > -20 && s.x < 260);
        I = I.filter((i) => i.y < 330);
        if (!E.length && (wt += dt) > 0.7) next();
    };
    const ship = (k, X, Y) => {
        k.fillStyle = '#dfe9ff';
        k.fillRect(X - 2, Y - 10, 4, 18);
        k.fillStyle = '#3a7bff';
        k.fillRect(X - 9, Y, 18, 5);
        k.fillRect(X - 5, Y - 4, 10, 9);
        k.fillStyle = '#ff4a4a';
        k.fillRect(X - 9, Y - 3, 2, 8);
        k.fillRect(X + 7, Y - 3, 2, 8);
        k.fillStyle = '#9ff4ff';
        k.fillRect(X - 1, Y - 5, 2, 4);
        k.fillStyle = Math.random() < 0.5 ? '#ffb347' : '#fff0a0';
        k.fillRect(X - 2, Y + 8, 4, 3 + Math.random() * 4);
    };
    G.draw = (k) => {
        k.save();
        k.fillStyle = '#060818';
        k.fillRect(0, 0, ARC_W, ARC_H);
        if (shk) k.translate((Math.random() - 0.5) * 8 * shk * 3, 0);
        for (const s of st) {
            k.fillStyle = s[2] > 80 ? '#cfe3ff' : '#4c5a8c';
            k.fillRect(s[0], s[1], 1, s[2] > 80 ? 3 : 1);
        }
        k.fillStyle = '#9ff4ff';
        for (const b of B) k.fillRect(b.x - 1, b.y - 5, 2, 8);
        for (const s of S) {
            k.fillStyle = '#ff5a5a';
            k.fillRect(s.x - 2, s.y - 2, 5, 5);
            k.fillStyle = '#fff0a0';
            k.fillRect(s.x - 1, s.y - 1, 3, 3);
        }
        for (const e of E) {
            const X = e.x | 0,
                Y = e.y | 0,
                c = e.h ? '#ffffff' : ['#ffb347', '#ff5fd2', '#7fe08a'][e.k];
            if (e.k === 9) {
                k.fillStyle = e.h ? '#ffffff' : '#a03cff';
                k.fillRect(X - 26, Y - 10, 52, 20);
                k.fillRect(X - 14, Y - 18, 28, 34);
                k.fillStyle = '#2a0c4a';
                k.fillRect(X - 18, Y - 4, 36, 8);
                k.fillStyle = e.t % 0.6 < 0.3 ? '#ff4a4a' : '#ffd84a';
                k.fillRect(X - 5, Y - 3, 10, 6);
                k.fillStyle = '#3a1030';
                k.fillRect(30, 26, 180, 5);
                k.fillStyle = '#ff4a4a';
                k.fillRect(30, 26, (180 * e.hp) / e.m, 5);
                continue;
            }
            k.fillStyle = c;
            k.fillRect(X - 7, Y - 5, 14, 8);
            k.fillRect(X - 10, Y - 2, 3, 8);
            k.fillRect(X + 7, Y - 2, 3, 8);
            k.fillRect(X - 3, Y - 8, 6, 14);
            k.fillStyle = '#10141e';
            k.fillRect(X - 4, Y - 3, 3, 3);
            k.fillRect(X + 1, Y - 3, 3, 3);
        }
        for (const i of I) {
            k.fillStyle = '#ffd84a';
            k.fillRect(i.x - 7, i.y - 7, 14, 14);
            arcText(k, 'P', i.x, i.y + 1, 12, '#c8321f');
        }
        if (!G.over && (inv <= 0 || inv % 0.2 < 0.1)) ship(k, x | 0, y | 0);
        for (const q of P) {
            k.fillStyle = q.c;
            k.fillRect(q.x, q.y, 2, 2);
        }
        k.restore();
        arcText(k, String(G.score).padStart(6, '0'), 6, 11, 13, '#ffffff', 'left');
        arcText(
            k,
            'HI ' + String(Math.max(arcBest.star || 0, G.score)).padStart(6, '0'),
            234,
            11,
            11,
            '#ffd84a',
            'right'
        );
        for (let i = 0; i < G.lives; i++) {
            k.fillStyle = '#3a7bff';
            k.fillRect(6 + i * 13, 308, 9, 4);
            k.fillRect(9 + i * 13, 304, 3, 8);
        }
        if (msg > 0)
            arcText(k, G.wave % 5 ? 'WAVE ' + G.wave : 'WARNING!', 120, 130, 22, G.wave % 5 ? '#9ff4ff' : '#ff5a5a');
    };
    return G;
}

// 2台目「BRICK RUSH」: ブロック崩し。落ちてくる札で、板が伸びる・球が増える・ゆっくりになる
function arcBrick() {
    const G = { id: 'brick', name: 'BRICK RUSH', col: '#ffc23a', score: 0, over: false, lives: 3, lv: 0 };
    let x = 120,
        w = 44,
        balls,
        br,
        P,
        I,
        wide = 0,
        slow = 0,
        stick = true,
        msg = 0,
        combo = 0;
    const C = ['#ff5a5a', '#ff9d3c', '#ffd84a', '#7fe08a', '#3ad0ff', '#c79bff'];
    const lay = () => {
        G.lv++;
        msg = 1.3;
        br = [];
        const n = G.lv;
        for (let r = 0; r < Math.min(9, 5 + (n >> 1)); r++)
            for (let c = 0; c < 10; c++) {
                const p = n % 4;
                if (
                    (p === 2 && (r + c) % 2) ||
                    (p === 3 && Math.abs(c - 4.5) > r + 0.6) ||
                    (p === 0 && (c === 2 || c === 7))
                )
                    continue;
                br.push({ x: 5 + c * 23, y: 34 + r * 12, c: C[r % 6], h: r < (n > 2 ? 2 : 1) ? 2 : 1, s: 60 - r * 5 });
            }
        serve();
    };
    const serve = () => {
        stick = true;
        balls = [{ x: x, y: 282, vx: 0, vy: 0 }];
        combo = 0;
    };
    G.reset = () => {
        G.score = 0;
        G.over = false;
        G.lives = 3;
        G.lv = 0;
        x = 120;
        wide = slow = 0;
        P = [];
        I = [];
        lay();
    };
    G.reset();
    G.ai = () => {
        let b = balls[0];
        for (const q of balls) if (q.vy > 0 && q.y > b.y) b = q;
        return {
            x: Math.max(-1, Math.min(1, (b.x + Math.sin(performance.now() / 900) * 12 - x) / 8)),
            y: 0,
            fire: true,
        };
    };
    G.step = (dt, inp, q) => {
        arcParts(P, dt);
        msg = Math.max(0, msg - dt);
        if (G.over) return;
        wide = Math.max(0, wide - dt);
        slow = Math.max(0, slow - dt);
        w += ((wide > 0 ? 70 : 44) - w) * Math.min(1, dt * 8);
        if (inp.tx !== undefined) x += Math.max(-420 * dt, Math.min(420 * dt, inp.tx - x));
        x = Math.max(w / 2 + 3, Math.min(237 - w / 2, x + inp.x * 230 * dt));
        const sp = Math.min(300, 205 + G.lv * 9) * (slow > 0 ? 0.65 : 1);
        if (stick) {
            balls[0].x = x;
            balls[0].y = 282;
            if (inp.fire && msg < 0.7) {
                stick = false;
                const a = (Math.random() - 0.5) * 0.8;
                balls[0].vx = Math.sin(a);
                balls[0].vy = -Math.cos(a);
                q('a4');
            }
        } else
            for (const b of balls) {
                const N = 3;
                for (let s = 0; s < N; s++) {
                    b.x += (b.vx * sp * dt) / N;
                    b.y += (b.vy * sp * dt) / N;
                    if (b.x < 5) {
                        b.x = 5;
                        b.vx = Math.abs(b.vx);
                        q('a4');
                    }
                    if (b.x > 235) {
                        b.x = 235;
                        b.vx = -Math.abs(b.vx);
                        q('a4');
                    }
                    if (b.y < 25) {
                        b.y = 25;
                        b.vy = Math.abs(b.vy);
                        q('a4');
                    }
                    if (b.vy > 0 && b.y > 285 && b.y < 294 && Math.abs(b.x - x) < w / 2 + 4) {
                        const a = ((b.x - x) / (w / 2)) * 1.05;
                        b.vx = Math.sin(a);
                        b.vy = -Math.cos(a);
                        b.y = 285;
                        combo = 0;
                        q('a4');
                    }
                    for (const k of br)
                        if (k.h > 0 && b.x > k.x - 3 && b.x < k.x + 24 && b.y > k.y - 3 && b.y < k.y + 13) {
                            const ox = Math.min(b.x - k.x + 3, k.x + 24 - b.x),
                                oy = Math.min(b.y - k.y + 3, k.y + 13 - b.y);
                            if (ox < oy) b.vx = b.x < k.x + 10 ? -Math.abs(b.vx) : Math.abs(b.vx);
                            else b.vy = b.y < k.y + 5 ? -Math.abs(b.vy) : Math.abs(b.vy);
                            k.h--;
                            if (k.h <= 0) {
                                combo++;
                                G.score += k.s + combo * 5;
                                q('a1');
                                arcBurst(P, k.x + 11, k.y + 5, k.c, 9, 70);
                                if (Math.random() < 0.13) I.push({ x: k.x + 11, y: k.y, k: (Math.random() * 3) | 0 });
                            } else q('a4');
                            break;
                        }
                }
                if (Math.abs(b.vy) < 0.18) {
                    b.vy = b.vy < 0 ? -0.18 : 0.18;
                    const l = Math.hypot(b.vx, b.vy);
                    b.vx /= l;
                    b.vy /= l;
                }
            }
        balls = balls.filter((b) => b.y < 330);
        if (!balls.length) {
            G.lives--;
            q('a5');
            if (G.lives < 0) {
                G.lives = 0;
                G.over = true;
                balls = [{ x: x, y: 400, vx: 0, vy: 0 }];
            } else serve();
        }
        for (const i of I) {
            i.y += 75 * dt;
            if (i.y > 280 && i.y < 298 && Math.abs(i.x - x) < w / 2 + 8) {
                i.y = 999;
                q('a3');
                G.score += 100;
                if (i.k === 0) wide = 12;
                else if (i.k === 1)
                    for (const b of balls.slice(0, 3))
                        for (const s of [-0.5, 0.5]) {
                            const a = Math.atan2(b.vx, -b.vy) + s;
                            if (!stick) balls.push({ x: b.x, y: b.y, vx: Math.sin(a), vy: -Math.cos(a) });
                        }
                else slow = 8;
            }
        }
        I = I.filter((i) => i.y < 330);
        br = br.filter((k) => k.h > 0);
        if (!br.length) {
            G.score += 500;
            q('a3');
            I = [];
            lay();
        }
    };
    G.draw = (k) => {
        k.fillStyle = '#12081c';
        k.fillRect(0, 0, ARC_W, ARC_H);
        k.fillStyle = '#1d1030';
        for (let i = 0; i < 12; i++) for (let j = 0; j < 16; j++) if ((i + j) % 2) k.fillRect(i * 20, j * 20, 20, 20);
        k.fillStyle = '#59627c';
        k.fillRect(0, 20, 240, 3);
        k.fillRect(0, 20, 2, 300);
        k.fillRect(238, 20, 2, 300);
        for (const b of br) {
            k.fillStyle = b.h > 1 ? '#dfe6f7' : b.c;
            k.fillRect(b.x, b.y, 22, 11);
            k.fillStyle = 'rgba(255,255,255,0.45)';
            k.fillRect(b.x, b.y, 22, 2);
            k.fillStyle = 'rgba(0,0,0,0.35)';
            k.fillRect(b.x, b.y + 9, 22, 2);
        }
        for (const i of I) {
            k.fillStyle = ['#3ad0ff', '#ff5fd2', '#7fe08a'][i.k];
            k.fillRect(i.x - 9, i.y - 5, 18, 10);
            arcText(k, ['W', 'M', 'S'][i.k], i.x, i.y + 1, 10, '#ffffff');
        }
        k.fillStyle = '#e0242f';
        k.fillRect(x - w / 2, 288, w, 7);
        k.fillStyle = '#ffffff';
        k.fillRect(x - w / 2 + 6, 288, w - 12, 3);
        for (const b of balls) {
            k.fillStyle = '#ffffff';
            k.fillRect(b.x - 3, b.y - 3, 6, 6);
        }
        for (const q of P) {
            k.fillStyle = q.c;
            k.fillRect(q.x, q.y, 2, 2);
        }
        arcText(k, String(G.score).padStart(6, '0'), 6, 11, 13, '#ffffff', 'left');
        arcText(
            k,
            'HI ' + String(Math.max(arcBest.brick || 0, G.score)).padStart(6, '0'),
            234,
            11,
            11,
            '#ffd84a',
            'right'
        );
        for (let i = 0; i < G.lives; i++) {
            k.fillStyle = '#e0242f';
            k.fillRect(6 + i * 16, 310, 12, 4);
        }
        if (msg > 0) arcText(k, 'STAGE ' + G.lv, 120, 200, 22, '#ffd84a');
        else if (stick) arcText(k, 'PUSH FIRE', 120, 220, 14, '#ffffff');
    };
    return G;
}

function hqArcBuild(par) {
    [
        [18.65, arcStar],
        [20.45, arcBrick],
    ].forEach(([z, mk], i) => {
        const cv = document.createElement('canvas');
        cv.width = ARC_W;
        cv.height = ARC_H;
        const tex = new THREE.CanvasTexture(cv);
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        const g = mk(),
            a = { i: i, z: z, g: g, cv: cv, k: cv.getContext('2d'), tex: tex, acc: 0, demo: true };
        const s = new THREE.Group();
        s.position.set(23.42 + 0.445, HQ.Y + 1.385, z);
        s.rotation.set(0, Math.PI / 2, 0);
        par.add(s);
        const m = hqAdd(s, new THREE.PlaneGeometry(0.55, 0.733), hqMat({ map: tex }), 0, 0, 0);
        m.rotation.x = -0.09;
        const bz = hqAdd(s, new THREE.PlaneGeometry(0.8, 0.82), hqMat({ color: 0x07090f }), 0, 0, -0.03);
        bz.rotation.x = -0.09;
        const t = hqTex(512, 160, (k, W, H) => {
            const q = k.createLinearGradient(0, 0, W, H);
            if (i) {
                q.addColorStop(0, '#5a0f12');
                q.addColorStop(1, '#ff8a1e');
            } else {
                q.addColorStop(0, '#0b1560');
                q.addColorStop(1, '#1e9bff');
            }
            k.fillStyle = q;
            k.fillRect(0, 0, W, H);
            for (let j = 0; j < 26; j++) {
                k.fillStyle = i ? ['#ff5a5a', '#ffd84a', '#7fe08a'][j % 3] : '#ffffff';
                if (i) k.fillRect((j * 73) % W, (j * 41) % H, 34, 14);
                else k.fillRect((j * 97) % W, (j * 53) % H, 3, 3);
            }
            k.fillStyle = 'rgba(0,0,0,0.35)';
            k.fillRect(0, 34, W, 92);
            k.font = 'italic 900 70px sans-serif';
            k.textAlign = 'center';
            k.textBaseline = 'middle';
            k.lineWidth = 12;
            k.strokeStyle = '#10141e';
            k.strokeText(g.name, W / 2, H / 2, W * 0.92);
            k.fillStyle = i ? '#fff0a0' : '#ffffff';
            k.fillText(g.name, W / 2, H / 2, W * 0.92);
        });
        const mq = hqAdd(par, new THREE.PlaneGeometry(0.8, 0.26), hqMat({ map: t }), 23.42 + 0.672, HQ.Y + 1.93, z);
        mq.rotation.order = 'YXZ';
        mq.rotation.set(0.6, Math.PI / 2, 0);
        hq.arc.push(a);
    });
}

function arcTick(delta) {
    const p = player.position;
    for (const a of hq.arc) {
        if (hq.arcOn === a) continue;
        const d = Math.hypot(p.x - 24.4, p.z - a.z);
        if (d > 9) continue;
        a.acc += delta;
        if (a.acc < (d < 4 ? 0.05 : 0.12)) continue;
        const dt = Math.min(0.05, a.acc);
        a.acc = 0;
        if (a.g.over) {
            a.wait = (a.wait || 0) + dt;
            if (a.wait > 2) {
                a.wait = 0;
                a.g.reset();
            }
        }
        a.g.step(dt, a.g.ai(), () => {});
        a.g.draw(a.k);
        const b = performance.now() % 1600 < 1000;
        a.k.fillStyle = 'rgba(0,0,0,0.55)';
        a.k.fillRect(0, 236, ARC_W, 30);
        if (b) arcText(a.k, 'FREE PLAY', 120, 252, 17, a.g.col);
        a.tex.needsUpdate = true;
    }
}
const arcIn = { l: 0, r: 0, u: 0, d: 0, f: 0, tx: undefined, ty: undefined };
function arcOpen(a) {
    if (hq.arcOn || gameMode !== 'lobby') return;
    if (!hq.arcUi) arcUi();
    hq.arcOn = a;
    a.g.reset();
    a.saved = false;
    for (const k in keys) keys[k] = false;
    for (const k of ['l', 'r', 'u', 'd', 'f']) arcIn[k] = 0;
    arcIn.tx = arcIn.ty = undefined;
    state.moveForward = 0;
    state.moveRight = 0;
    blExitLock();
    const U = hq.arcUi;
    U.el.classList.add('on');
    U.title.textContent = a.g.name;
    U.last = performance.now();
    arcFit();
    hqSnd('a3');
    cancelAnimationFrame(U.raf);
    U.raf = requestAnimationFrame(arcFrame);
}

function arcClose() {
    const a = hq.arcOn;
    if (!a) return;
    arcSave(a);
    hq.arcOn = null;
    hq.arcUi.el.classList.remove('on');
    cancelAnimationFrame(hq.arcUi.raf);
    a.g.reset();
    for (const k in keys) keys[k] = false;
    hq.eCd = 0.4;
}

function arcSave(a) {
    const g = a.g;
    if (g.score > (arcBest[g.id] || 0)) {
        arcBest[g.id] = g.score;
        a.rec = true;
        try {
            localStorage.setItem(ARC_KEY, JSON.stringify(arcBest));
        } catch (e) {}
    }
}

function arcFit() {
    const c = hq.arcUi.cv,
        H = window.innerHeight,
        W = window.innerWidth,
        land = W > H,
        s = Math.min((H - (land ? 112 : 250)) / ARC_H, (W - (land ? 330 : 24)) / ARC_W);
    c.style.width = Math.round(ARC_W * s) + 'px';
    c.style.height = Math.round(ARC_H * s) + 'px';
}

function arcFrame(now) {
    const a = hq.arcOn,
        U = hq.arcUi;
    if (!a) return;
    U.raf = requestAnimationFrame(arcFrame);
    if (gameMode !== 'lobby' || pvp.isDown) {
        arcClose();
        return;
    }
    let dt = Math.min(0.1, (now - U.last) / 1000);
    U.last = now;
    const g = a.g,
        inp = { x: arcIn.r - arcIn.l, y: arcIn.d - arcIn.u, fire: !!arcIn.f, tx: arcIn.tx, ty: arcIn.ty },
        was = g.over;
    while (dt > 0) {
        const s = Math.min(dt, 1 / 60);
        g.step(s, inp, (k) => hqSnd(k));
        dt -= s;
    }
    if (g.over && !was) {
        a.rec = false;
        arcSave(a);
        U.overT = now;
    }
    g.draw(a.k);
    if (g.over) {
        const k = a.k;
        k.fillStyle = 'rgba(0,0,0,0.6)';
        k.fillRect(0, 105, ARC_W, 110);
        arcText(k, 'GAME OVER', 120, 130, 26, '#ff5a5a');
        arcText(k, 'SCORE ' + g.score, 120, 158, 15, '#ffffff');
        if (a.rec) arcText(k, '最高点!', 120, 178, 14, '#ffd84a');
        if (now % 1000 < 650) arcText(k, 'もう一度: 発射ボタン', 120, 200, 12, '#9ff4ff');
        if (arcIn.f && now - U.overT > 700) {
            g.reset();
            arcIn.f = 0;
        }
    }
    a.tex.needsUpdate = true;
    U.k.imageSmoothingEnabled = false;
    U.k.drawImage(a.cv, 0, 0, U.cv.width, U.cv.height);
}

function arcUi() {
    const e = document.createElement('div');
    e.id = 'arc-ui';
    e.innerHTML =
        '<div class="arc-top"><b></b><button type="button" class="arc-x">× やめる</button></div><div class="arc-mid"><div class="arc-pad"><button type="button" data-k="l">◀</button><button type="button" data-k="r">▶</button></div><canvas width="480" height="640"></canvas><div class="arc-pad"><button type="button" data-k="f" class="f">発射</button></div></div><div class="arc-help">← → ↑ ↓(A D W S)で動く / スペースで発射 / Esc でやめる。スマホは画面をなぞっても動かせます</div>';
    document.body.appendChild(e);
    const cv = e.querySelector('canvas'),
        U = (hq.arcUi = {
            el: e,
            cv: cv,
            k: cv.getContext('2d'),
            title: e.querySelector('b'),
            raf: 0,
            last: 0,
            overT: 0,
        });
    e.querySelector('.arc-x').addEventListener('click', arcClose);
    for (const b of e.querySelectorAll('[data-k]')) {
        const k = b.getAttribute('data-k'),
            on = (v) => (x) => {
                x.preventDefault();
                arcIn[k] = v;
                b.classList.toggle('on', !!v);
            };
        b.addEventListener('pointerdown', (x) => {
            try {
                b.setPointerCapture(x.pointerId);
            } catch (q) {}
            on(1)(x);
        });
        b.addEventListener('pointerup', on(0));
        b.addEventListener('pointercancel', on(0));
    }
    let st = null;
    const at = (x) => {
        const r = cv.getBoundingClientRect();
        return [((x.clientX - r.left) / r.width) * ARC_W, ((x.clientY - r.top) / r.height) * ARC_H];
    };
    cv.addEventListener('pointerdown', (x) => {
        x.preventDefault();
        try {
            cv.setPointerCapture(x.pointerId);
        } catch (q) {}
        st = at(x);
        arcIn.tx = st[0];
        arcIn.ty = st[1] - (x.pointerType === 'touch' ? 30 : 0);
        arcIn.f = 1;
    });
    cv.addEventListener('pointermove', (x) => {
        if (!st) return;
        const q = at(x);
        arcIn.tx = q[0];
        arcIn.ty = q[1] - (x.pointerType === 'touch' ? 30 : 0);
    });
    for (const n of ['pointerup', 'pointercancel'])
        cv.addEventListener(n, () => {
            st = null;
            arcIn.tx = arcIn.ty = undefined;
            arcIn.f = 0;
        });
    for (const n of ['mousedown', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'pointerdown', 'wheel'])
        e.addEventListener(n, (x) => x.stopPropagation(), { passive: true });
    const M = {
        ArrowLeft: 'l',
        KeyA: 'l',
        ArrowRight: 'r',
        KeyD: 'r',
        ArrowUp: 'u',
        KeyW: 'u',
        ArrowDown: 'd',
        KeyS: 'd',
        Space: 'f',
        KeyJ: 'f',
        Enter: 'f',
        KeyZ: 'f',
    };
    for (const [n, v] of [
        ['keydown', 1],
        ['keyup', 0],
    ])
        window.addEventListener(
            n,
            (x) => {
                if (!hq.arcOn) return;
                x.stopImmediatePropagation();
                x.preventDefault();
                if (v && x.code === 'Escape') {
                    arcClose();
                    return;
                }
                if (M[x.code] && !(v && x.repeat)) arcIn[M[x.code]] = v;
            },
            true
        );
    window.addEventListener('resize', () => {
        if (hq.arcOn) arcFit();
    });
    U.title.textContent = '';
}
