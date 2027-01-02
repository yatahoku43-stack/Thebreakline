const BOT_NAV_CS = 0.5,
    BOT_NAV_LV = 3,
    BOT_NAV_BK = 4;
const botNavCache = {};
function botNavBegin(map, opts) {
    const b = (opts && opts.bounds) || currentPlayBounds();
    if (!b) return null;
    const cs = BOT_NAV_CS;
    const minX = b[0] + 0.4,
        maxX = b[1] - 0.4,
        minZ = b[2] + 0.4,
        maxZ = b[3] - 0.4;
    const nx = Math.floor((maxX - minX) / cs) + 1,
        nz = Math.floor((maxZ - minZ) / cs) + 1;
    const cols = opts && opts.cols ? opts.cols.slice() : duelColliders.slice();

    const bk = new Map();
    const R = PLAYER_RADIUS + 0.15;
    for (const c of cols) {
        const x0 = Math.floor((c.minX - R) / BOT_NAV_BK),
            x1 = Math.floor((c.maxX + R) / BOT_NAV_BK);
        const z0 = Math.floor((c.minZ - R) / BOT_NAV_BK),
            z1 = Math.floor((c.maxZ + R) / BOT_NAV_BK);
        if ((x1 - x0 + 1) * (z1 - z0 + 1) > 4000) continue;
        for (let ix = x0; ix <= x1; ix++)
            for (let iz = z0; iz <= z1; iz++) {
                const k = ix * 100003 + iz;
                let a = bk.get(k);
                if (!a) {
                    a = [];
                    bk.set(k, a);
                }
                a.push(c);
            }
    }
    const nav = {
        map,
        cs,
        minX,
        minZ,
        nx,
        nz,
        h: new Float32Array(nx * nz * BOT_NAV_LV).fill(NaN),
        done: 0,
        total: nx * nz,
        cols,
        bk,
        ready: false,
        g: null,
        from: null,
        stamp: null,
        sid: 0,
    };
    botNavCache[map] = nav;
    return nav;
}

function botNavBucket(nav, x, z) {
    return nav.bk.get(Math.floor(x / BOT_NAV_BK) * 100003 + Math.floor(z / BOT_NAV_BK)) || [];
}

function botNavBodyBlocked(list, x, z, y) {
    const r2 = PLAYER_RADIUS * PLAYER_RADIUS;
    for (const c of list) {
        if (c.maxY <= y + STEP_HEIGHT + COLLISION_MARGIN) continue;
        if (y + PLAYER_HEIGHT <= c.minY + COLLISION_MARGIN) continue;
        const cx = Math.max(c.minX, Math.min(x, c.maxX)),
            cz = Math.max(c.minZ, Math.min(z, c.maxZ));
        const dx = x - cx,
            dz = z - cz;
        if (dx * dx + dz * dz < r2) return true;
    }
    return false;
}

function botNavBuildStep(nav, budget) {
    const nx = nav.nx,
        cs = nav.cs;
    const voidY = isConstructionActive() ? CONSTRUCTION.voidY + 0.5 : -1e9;
    const cand = [];
    while (nav.done < nav.total && budget-- > 0) {
        const i = nav.done++;
        const ix = i % nx,
            iz = (i / nx) | 0;
        const x = nav.minX + ix * cs,
            z = nav.minZ + iz * cs;
        const list = botNavBucket(nav, x, z);
        cand.length = 0;
        const base = floorBaseAt(x, z);
        if (base > voidY) cand.push(base);
        for (const c of list) {
            if (x < c.minX - 0.12 || x > c.maxX + 0.12 || z < c.minZ - 0.12 || z > c.maxZ + 0.12) continue;
            if (c.maxY > base + 0.04 && c.maxY < 45 && c.maxY > voidY) cand.push(c.maxY);
        }
        cand.sort((a, b) => a - b);
        let L = 0,
            last = -1e9;
        for (const h of cand) {
            if (botNavBodyBlocked(list, x, z, h)) continue;
            if (L > 0 && h - last < 0.3) {
                nav.h[i * BOT_NAV_LV + L - 1] = h;
                last = h;
                continue;
            }
            nav.h[i * BOT_NAV_LV + L] = h;
            last = h;
            L++;
            if (L >= BOT_NAV_LV) break;
        }
    }
    if (nav.done >= nav.total && !nav.ready) {
        nav.ready = true;
        const N = nav.total * BOT_NAV_LV;
        nav.g = new Float32Array(N);
        nav.from = new Int32Array(N);
        nav.stamp = new Int32Array(N);
        nav.closed = new Int32Array(N);
    }
    return nav.ready;
}

function botNavCell(nav, x, z) {
    const ix = Math.round((x - nav.minX) / nav.cs),
        iz = Math.round((z - nav.minZ) / nav.cs);
    if (ix < 0 || iz < 0 || ix >= nav.nx || iz >= nav.nz) return -1;
    return iz * nav.nx + ix;
}

function botNavNodeAt(nav, x, y, z, searchR) {
    const R = searchR === undefined ? 4 : searchR;
    const cx = Math.round((x - nav.minX) / nav.cs),
        cz = Math.round((z - nav.minZ) / nav.cs);
    let best = -1,
        bestD = 1e9;
    for (let r = 0; r <= R && best < 0; r++) {
        for (let dz = -r; dz <= r; dz++)
            for (let dx = -r; dx <= r; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
                const ix = cx + dx,
                    iz = cz + dz;
                if (ix < 0 || iz < 0 || ix >= nav.nx || iz >= nav.nz) continue;
                const c = iz * nav.nx + ix;
                for (let l = 0; l < BOT_NAV_LV; l++) {
                    const h = nav.h[c * BOT_NAV_LV + l];
                    if (h !== h) continue;
                    const d = Math.abs(h - y) * 2 + Math.hypot(dx, dz) * nav.cs + (h > y + 0.6 ? 6 : 0);
                    if (d < bestD) {
                        bestD = d;
                        best = c * BOT_NAV_LV + l;
                    }
                }
            }
    }
    return best;
}

function botNavPos(nav, node, out) {
    const c = (node / BOT_NAV_LV) | 0;
    return out.set(nav.minX + (c % nav.nx) * nav.cs, nav.h[node], nav.minZ + ((c / nav.nx) | 0) * nav.cs);
}

function botNavHasLevelNear(nav, c, h, tol) {
    for (let l = 0; l < BOT_NAV_LV; l++) {
        const v = nav.h[c * BOT_NAV_LV + l];
        if (v === v && Math.abs(v - h) <= tol) return true;
    }
    return false;
}
const BOT_NAV_DIRS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
];

const _botHeap = { f: new Float32Array(1 << 17), n: new Int32Array(1 << 17), size: 0 };
function botHeapPush(f, n) {
    const H = _botHeap;
    if (H.size >= H.f.length) return;
    let i = H.size++;
    while (i > 0) {
        const p = (i - 1) >> 1;
        if (H.f[p] <= f) break;
        H.f[i] = H.f[p];
        H.n[i] = H.n[p];
        i = p;
    }
    H.f[i] = f;
    H.n[i] = n;
}

function botHeapPop() {
    const H = _botHeap;
    const top = H.n[0];
    const lf = H.f[--H.size],
        ln = H.n[H.size];
    let i = 0;
    for (;;) {
        let c = i * 2 + 1;
        if (c >= H.size) break;
        if (c + 1 < H.size && H.f[c + 1] < H.f[c]) c++;
        if (H.f[c] >= lf) break;
        H.f[i] = H.f[c];
        H.n[i] = H.n[c];
        i = c;
    }
    H.f[i] = lf;
    H.n[i] = ln;
    return top;
}

function botNavFindPath(nav, startNode, goalNode, maxExpand) {
    if (!nav.ready || startNode < 0 || goalNode < 0) return null;
    const LV = BOT_NAV_LV,
        nx = nav.nx,
        nz = nav.nz,
        cs = nav.cs;
    const sid = ++nav.sid;
    const gc = (goalNode / LV) | 0,
        gx = gc % nx,
        gz = (gc / nx) | 0;
    const hfun = (c) => {
        const dx = Math.abs((c % nx) - gx),
            dz = Math.abs(((c / nx) | 0) - gz);
        return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)) * cs;
    };
    _botHeap.size = 0;
    nav.stamp[startNode] = sid;
    nav.g[startNode] = 0;
    nav.from[startNode] = -1;
    botHeapPush(hfun((startNode / LV) | 0), startNode);
    let expand = 0,
        found = -1;
    while (_botHeap.size > 0 && expand < (maxExpand || 40000)) {
        const cur = botHeapPop();
        if (nav.closed[cur] === sid) continue;
        nav.closed[cur] = sid;
        expand++;
        if (cur === goalNode) {
            found = cur;
            break;
        }
        const c = (cur / LV) | 0,
            cx = c % nx,
            cz = (c / nx) | 0,
            h1 = nav.h[cur],
            g1 = nav.g[cur];
        for (const [dx, dz] of BOT_NAV_DIRS) {
            const ix = cx + dx,
                iz = cz + dz;
            if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
            const c2 = iz * nx + ix;
            const diag = dx !== 0 && dz !== 0;
            if (
                diag &&
                (!botNavHasLevelNear(nav, cz * nx + ix, h1, STEP_HEIGHT) ||
                    !botNavHasLevelNear(nav, iz * nx + cx, h1, STEP_HEIGHT))
            )
                continue;
            for (let l = 0; l < LV; l++) {
                const n2 = c2 * LV + l,
                    h2 = nav.h[n2];
                if (h2 !== h2) continue;
                const dh = h2 - h1;
                if (dh > 1.15 || dh < -3.5) continue;
                if (diag && Math.abs(dh) > STEP_HEIGHT) continue;
                const cost = (diag ? 1.414 : 1) * cs + (dh > STEP_HEIGHT + 0.05 ? 0.9 : 0) + (dh < -1.2 ? 0.5 : 0);
                const g2 = g1 + cost;
                if (nav.stamp[n2] === sid && g2 >= nav.g[n2]) continue;
                if (nav.closed[n2] === sid) continue;
                nav.stamp[n2] = sid;
                nav.g[n2] = g2;
                nav.from[n2] = cur;
                botHeapPush(g2 + hfun(c2), n2);
            }
        }
    }
    if (found < 0) return null;
    const nodes = [];
    for (let n = found; n >= 0; n = nav.from[n]) {
        nodes.push(n);
        if (n === startNode) break;
    }
    nodes.reverse();

    const pts = nodes.map((n) => botNavPos(nav, n, new THREE.Vector3()));
    const out = [pts[0]];
    let i = 0;
    while (i < pts.length - 1) {
        let j = Math.min(pts.length - 1, i + 18);
        while (j > i + 1 && !botNavLineWalkable(nav, pts[i], pts[j])) j--;
        out.push(pts[j]);
        i = j;
    }
    return out;
}

function botNavLineWalkable(nav, a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    const n = Math.max(1, Math.ceil(d / (nav.cs * 0.5)));
    let lastH = a.y;
    for (let k = 1; k <= n; k++) {
        const t = k / n,
            x = a.x + (b.x - a.x) * t,
            z = a.z + (b.z - a.z) * t;
        const c = botNavCell(nav, x, z);
        if (c < 0) return false;
        let ok = false,
            bestH = 0;
        for (let l = 0; l < BOT_NAV_LV; l++) {
            const h = nav.h[c * BOT_NAV_LV + l];
            if (h === h && Math.abs(h - lastH) <= STEP_HEIGHT) {
                ok = true;
                bestH = h;
                break;
            }
        }
        if (!ok) return false;
        lastH = bestH;

        for (const [dx, dz] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
        ]) {
            const c2 = botNavCell(nav, x + dx * nav.cs * 0.8, z + dz * nav.cs * 0.8);
            if (c2 < 0 || !botNavHasLevelNear(nav, c2, lastH, STEP_HEIGHT + 0.1)) return false;
        }
    }
    return Math.abs(lastH - b.y) <= STEP_HEIGHT + 0.05;
}

function botSegBlocked(ax, ay, az, bx, by, bz, cols) {
    const dx = bx - ax,
        dy = by - ay,
        dz = bz - az;
    for (const c of cols) {
        let t0 = 0,
            t1 = 1;
        if (Math.abs(dx) < 1e-9) {
            if (ax < c.minX || ax > c.maxX) continue;
        } else {
            let u0 = (c.minX - ax) / dx,
                u1 = (c.maxX - ax) / dx;
            if (u0 > u1) {
                const s = u0;
                u0 = u1;
                u1 = s;
            }
            if (u0 > t0) t0 = u0;
            if (u1 < t1) t1 = u1;
            if (t0 > t1) continue;
        }
        if (Math.abs(dy) < 1e-9) {
            if (ay < c.minY || ay > c.maxY) continue;
        } else {
            let u0 = (c.minY - ay) / dy,
                u1 = (c.maxY - ay) / dy;
            if (u0 > u1) {
                const s = u0;
                u0 = u1;
                u1 = s;
            }
            if (u0 > t0) t0 = u0;
            if (u1 < t1) t1 = u1;
            if (t0 > t1) continue;
        }
        if (Math.abs(dz) < 1e-9) {
            if (az < c.minZ || az > c.maxZ) continue;
        } else {
            let u0 = (c.minZ - az) / dz,
                u1 = (c.maxZ - az) / dz;
            if (u0 > u1) {
                const s = u0;
                u0 = u1;
                u1 = s;
            }
            if (u0 > t0) t0 = u0;
            if (u1 < t1) t1 = u1;
            if (t0 > t1) continue;
        }
        if (t1 > 0.03 && t0 < 0.97) return true;
    }
    return false;
}

function botLoadMemory() {
    let m = null;
    try {
        m = JSON.parse(localStorage.getItem(BOT_MEMORY_KEY) || 'null');
    } catch (e) {
        m = null;
    }
    if (!m || m.v !== 1 || (m.age | 0) >= BOT_MEMORY_KEEP_MATCHES)
        m = { v: 1, age: 0, strafe: 0, strafeN: 0, retreat: 0, retreatN: 0, maps: {} };
    return m;
}

function botFreshMemory() {
    return { v: 1, age: 0, strafe: 0, strafeN: 0, retreat: 0, retreatN: 0, maps: {} };
}

function botSaveMemory(m) {
    try {
        localStorage.setItem(BOT_MEMORY_KEY, JSON.stringify(m));
    } catch (e) {}
}
