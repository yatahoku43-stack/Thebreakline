const PLAYER_HEIGHT = DEFAULT_PLAYER_MODEL_CONFIG.bodyHeight;
const EYE_HEIGHT = PLAYER_HEIGHT - 0.15;

const state = {
    yaw: Math.PI,
    pitch: -0.12,
    velocityY: 0,
    onGround: true,
    thirdPerson: false,
    moveForward: 0,
    moveRight: 0,
    sliding: false,
    slideVelX: 0,
    slideVelZ: 0,
    slideCooldown: 0,
    isRunning: false,
    runHoldTime: 0,
    adsActive: false,
    crouching: false,
    airJumpsUsed: 0,
};

const GRAVITY = -20;
const JUMP_SPEED = 7.2;
const MOVE_SPEED = 6.0;

const SNIPER_HELD_MOVE_SPEED_MULT = 0.8;

const KNIFE_HELD_MOVE_SPEED_MULT = 1.1;

const SCOPE_FOV = 8;
const SCOPE_FOV_LERP_SPEED = 14;

const RUN_INPUT_THRESHOLD = 0.65;

// 走り出してから走りの持ち方へ移り始めるまでの秒数
const RUN_POSE_DELAY = 0.03;
// 走りの持ち方への移り変わりにかかる秒数。入る / 走るのをやめて戻る / 撃つ・ADS・スライディングで戻る。
// どれもsmoothstepで動き始めと終わりをなめらかにする。撃つ・ADS・スライディングは素早く、でも一瞬では終わらない長さ
const RUN_POSE_ENTER_SEC = 0.42;
const RUN_POSE_RELEASE_SEC = 0.42;
const RUN_POSE_CUT_SEC = 0.24;

const SLIDE_START_SPEED = 14.0;

const SLIDE_MIN_SPEED = 6.0;
const SLIDE_DECAY = 6.0;
const SLIDE_CANCEL_HOP_SPEED = 5.5;
const SLIDE_COOLDOWN = 0.65;

const SLIDE_SLOPE_ACCEL = 28;
const SLIDE_MAX_SPEED = 24;
const SLIDE_SLOPE_PROBES = [1.2, 2.0, 2.8];

const SLIDE_SLOPE_MIN = 0.12,
    SLIDE_SLOPE_MAX = 1.0;
function slideDownhillSlope(dirX, dirZ, pos) {
    const P0 = pos || player.position;
    const x = P0.x,
        z = P0.z,
        y = P0.y;
    const here = groundHeightAt(x, z, y);
    const d = SLIDE_SLOPE_PROBES.map((m) => here - groundHeightAt(x + dirX * m, z + dirZ * m, y));
    const P = SLIDE_SLOPE_PROBES;
    for (let i = 0; i < d.length; i++) if (d[i] < SLIDE_SLOPE_MIN * P[i]) return 0;
    const slope = (d[2] - d[0]) / (P[2] - P[0]);
    const lin = d[0] + slope * (P[1] - P[0]);
    if (Math.abs(d[1] - lin) > STEP_HEIGHT) return 0;
    if (slope < SLIDE_SLOPE_MIN || slope > SLIDE_SLOPE_MAX) return 0;
    return slope;
}
const SLIDE_STEER_RATE = 2.6;

const STEP_HEIGHT = 0.35;
const COLLISION_MARGIN = 0.02;

// 人が立てる高さの上限(歩きとジャンプで行ける一番高い所の少し上)。これより高い物(見えない外壁・電柱・クレーン・高く積んだコンテナなど)は、
// 人にとってだけ、上へずっと続く柱になる。爆風で飛んでも、上に乗れないし、越えられない。弾と投げ物の当たりは今まで通り
const STAND_MAX = {
    classic: 6,
    forest: 6.5,
    construction: 6,
    dock: 6.6,
    station: 5.3,
    ground: 8,
    bridge: 7,
    rooms: 2,
    splash: 6,
};

function standMaxNow() {
    return gameMode === 'duelArena' && !adminState.fly ? STAND_MAX[activeDuelMap] || Infinity : Infinity;
}

function overlapsCollider(c, x, z) {
    const dx = x - Math.max(c.minX, Math.min(x, c.maxX)),
        dz = z - Math.max(c.minZ, Math.min(z, c.maxZ));
    return dx * dx + dz * dz < PLAYER_RADIUS * PLAYER_RADIUS;
}

function resolveCollision(nextX, nextZ, y) {
    if (NEW_LOBBY && gameMode === 'lobby' && lobbyHF.ready && lobbyHFBlocked(nextX, nextZ, y)) return true;
    const activeColliders =
        gameMode === 'lobby' ? lobbyColliders : gameMode === 'duelArena' ? duelColliders : colliders;
    const top = standMaxNow();
    for (const c of activeColliders) {
        if (c.maxY <= y + STEP_HEIGHT + COLLISION_MARGIN) {
            // もう重なっている時(管理者が飛ぶのをやめた時など)は、閉じ込めないで外へ出られるようにする
            if (
                (c.maxY > top || (c.noStand && top < Infinity)) &&
                overlapsCollider(c, nextX, nextZ) &&
                !overlapsCollider(c, player.position.x, player.position.z)
            )
                return true;
            continue;
        }

        if (y + PLAYER_HEIGHT <= c.minY + COLLISION_MARGIN) continue;
        const closestX = Math.max(c.minX, Math.min(nextX, c.maxX));
        const closestZ = Math.max(c.minZ, Math.min(nextZ, c.maxZ));
        const dx = nextX - closestX,
            dz = nextZ - closestZ;
        const distSq = dx * dx + dz * dz;
        if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
            return true;
        }
    }
    return false;
}

const ROCKET_RIDE = {
    back: 0.75,
    front: 0.45,
    halfW: 0.55,
    topOfs: 0.11,
    catchBelow: 0.45,
    catchAbove: 0.3,
    holdBelow: 0.7,
    holdAbove: 0.55,
};
const rocketRide = { p: null, last: new THREE.Vector3() };
const _rrA = new THREE.Vector3(),
    _rrB = new THREE.Vector3(),
    _rrD = new THREE.Vector3();

function updateRocketRide(delta) {
    if (pvp.isDown || adminState.fly) {
        rocketRide.p = null;
        return null;
    }

    const cur = rocketRide.p;
    if (cur) {
        if (projectiles.indexOf(cur) < 0 || cur.mode !== gameMode) rocketRide.p = null;
        else {
            const dx = cur.pos.x - rocketRide.last.x,
                dz = cur.pos.z - rocketRide.last.z,
                dy = cur.pos.y - rocketRide.last.y;
            tryMove(dx, dz);
            player.position.y += dy;
        }
    }
    const px = player.position.x,
        pz = player.position.z,
        py = player.position.y;
    let best = null,
        bestTop = -Infinity;
    for (const p of projectiles) {
        if (p.kind !== 'rpg' || p.mode !== gameMode) continue;
        const v = p.vel,
            sp = Math.hypot(v.x, v.y, v.z);
        if (sp < 1e-3) continue;
        _rrD.set(v.x / sp, v.y / sp, v.z / sp);
        _rrA.copy(p.pos).addScaledVector(_rrD, -ROCKET_RIDE.back);
        _rrB.copy(p.pos).addScaledVector(_rrD, ROCKET_RIDE.front);

        const ex = _rrB.x - _rrA.x,
            ez = _rrB.z - _rrA.z,
            l2 = ex * ex + ez * ez;
        const t = l2 > 1e-6 ? Math.max(0, Math.min(1, ((px - _rrA.x) * ex + (pz - _rrA.z) * ez) / l2)) : 0.5;
        const cx = _rrA.x + ex * t,
            cz = _rrA.z + ez * t,
            cy = _rrA.y + (_rrB.y - _rrA.y) * t;
        if (Math.hypot(px - cx, pz - cz) > ROCKET_RIDE.halfW) continue;
        const top = cy + ROCKET_RIDE.topOfs;
        const riding = p === rocketRide.p;
        const below = riding ? ROCKET_RIDE.holdBelow : ROCKET_RIDE.catchBelow,
            above = riding ? ROCKET_RIDE.holdAbove : ROCKET_RIDE.catchAbove;
        if (py < top - below || py > top + above) continue;
        if (!riding && state.velocityY > 1.0) continue;
        if (top > bestTop) {
            bestTop = top;
            best = p;
        }
    }
    rocketRide.p = best;
    if (!best) return null;
    rocketRide.last.copy(best.pos);
    return bestTop;
}

function tryMove(dx, dz) {
    const startX = player.position.x,
        startZ = player.position.z;
    const y = player.position.y;

    if (!resolveCollision(startX + dx, startZ, y)) {
        player.position.x = startX + dx;
    }
    if (!resolveCollision(player.position.x, startZ + dz, y)) {
        player.position.z = startZ + dz;
    }
}

function groundHeightAt(x, z, currentY) {
    if (gameMode === 'lobby') {
        if (cigHole.open) {
            const hx = x - cigHole.x,
                hz = z - cigHole.z;
            if (hx * hx + hz * hz < cigHole.r * cigHole.r) return -1000;
        }

        let lt = 0;
        if (NEW_LOBBY) lt = lobbyHF.ready ? lobbyHFGround(x, z, currentY) : NLT.floorY;
        const reach = currentY + STEP_HEIGHT + COLLISION_MARGIN;
        for (const c of lobbyColliders) {
            if (c.maxY <= lt || c.maxY > reach || c.minY > reach) continue;
            if (
                x >= c.minX - PLAYER_RADIUS &&
                x <= c.maxX + PLAYER_RADIUS &&
                z >= c.minZ - PLAYER_RADIUS &&
                z <= c.maxZ + PLAYER_RADIUS
            )
                lt = c.maxY;
        }
        return lt;
    }

    let top = floorBaseAt(x, z);
    const activeColliders = gameMode === 'duelArena' ? duelColliders : colliders;
    const hi = standMaxNow();
    for (const c of activeColliders) {
        if ((c.maxY > hi || (c.noStand && hi < Infinity)) && !overlapsCollider(c, x, z)) continue; // 角に引っかかって乗らないように
        if (
            x >= c.minX - PLAYER_RADIUS &&
            x <= c.maxX + PLAYER_RADIUS &&
            z >= c.minZ - PLAYER_RADIUS &&
            z <= c.maxZ + PLAYER_RADIUS
        ) {
            if (c.maxY <= currentY + STEP_HEIGHT + COLLISION_MARGIN && c.maxY > top) {
                top = c.maxY;
            }
        }
    }
    return top;
}

let loadoutScreenOpen = false;
function isLoadoutScreenOpen() {
    return loadoutScreenOpen;
}
