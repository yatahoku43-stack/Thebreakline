const STATION_TRAIN = {
    period: 48,
    firstDelay: 14,
    passSpeed: 26,
    approachSpeed: 18,
    brakeDist: 45,
    dwell: 9,
    accelOut: 2.6,
    outSpeed: 22,
    farX: 175,
    killMinSpeed: 1.0,
};
function isStationActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'station';
}
function stationTrainEpoch() {
    return duel.active && duel.currentRoundStartAt ? duel.currentRoundStartAt : 0;
}
function stationTrainAt(nowMs) {
    const T = STATION_TRAIN,
        epoch = stationTrainEpoch();
    const t = (nowMs - epoch) / 1000 - T.firstDelay;
    if (t < 0) return null;
    const k = Math.floor(t / T.period),
        tc = t - k * T.period;

    let s = (Math.floor(epoch / 1000) % 100000) * 7919 + k * 104729 + 12345;
    const rnd = () => {
        s = (s * 1103515245 + 12345) % 2147483648;
        return s / 2147483648;
    };
    rnd();
    const stop = rnd() < 0.5,
        dir = rnd() < 0.5 ? 1 : -1;
    let u, v;
    if (!stop) {
        u = -T.farX + T.passSpeed * tc;
        v = T.passSpeed;
    } else {
        const Va = T.approachSpeed,
            D = T.brakeDist,
            ab = (Va * Va) / (2 * D);
        const t1 = (T.farX - D) / Va,
            t2 = Va / ab,
            t3 = T.dwell,
            t4 = T.outSpeed / T.accelOut;
        if (tc < t1) {
            u = -T.farX + Va * tc;
            v = Va;
        } else if (tc < t1 + t2) {
            const q = tc - t1;
            u = -D + Va * q - 0.5 * ab * q * q;
            v = Va - ab * q;
        } else if (tc < t1 + t2 + t3) {
            u = 0;
            v = 0;
        } else if (tc < t1 + t2 + t3 + t4) {
            const q = tc - t1 - t2 - t3;
            u = 0.5 * T.accelOut * q * q;
            v = T.accelOut * q;
        } else {
            const q = tc - (t1 + t2 + t3 + t4);
            u = 0.5 * T.accelOut * t4 * t4 + T.outSpeed * q;
            v = T.outSpeed;
        }

        var departing = tc > t1 + t2 + t3 - 2 && tc < t1 + t2 + t3;
    }
    if (u > T.farX + stationTrain.length) return null;
    return { u, x: dir * u, speed: v, dir, stop, k, tc, departing: !!departing };
}

function playTrainHorn(vol) {
    if (vol <= 0.02) return;
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1700;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.22 * vol, now + 0.08);
    g.gain.setValueAtTime(0.22 * vol, now + 1.3);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);
    lp.connect(g);
    g.connect(gunAudio.destination);
    for (const f of [277, 349, 415]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.connect(lp);
        o.start(now);
        o.stop(now + 1.85);
    }
}
function playStationBell(vol) {
    if (vol <= 0.02) return;
    gunAudio.init();
    const ctx = gunAudio.ctx,
        now = ctx.currentTime;
    for (const [f, a] of [
        [1320, 0.09],
        [2640, 0.035],
    ]) {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(a * vol, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
        o.connect(g);
        g.connect(gunAudio.destination);
        o.start(now);
        o.stop(now + 0.34);
    }
}

class TrainRumbleVoice {
    constructor() {
        gunAudio.init();
        const ctx = gunAudio.ctx;
        this.ctx = ctx;
        const len = ctx.sampleRate * 2,
            buf = ctx.createBuffer(1, len, ctx.sampleRate),
            d = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
            last = (last + (Math.random() * 2 - 1) * 0.08) * 0.98;
            d[i] = last * 3;
        }
        this.src = ctx.createBufferSource();
        this.src.buffer = buf;
        this.src.loop = true;
        this.lp = ctx.createBiquadFilter();
        this.lp.type = 'lowpass';
        this.lp.frequency.value = 220;
        this.gain = ctx.createGain();
        this.gain.gain.value = 0.0001;
        this.src.connect(this.lp);
        this.lp.connect(this.gain);
        this.gain.connect(gunAudio.destination);
        this.src.start();
        this.clackT = 0;
    }
    set(vol, speed, delta) {
        const now = this.ctx.currentTime;
        this.gain.gain.setTargetAtTime(Math.max(0.0001, 0.5 * vol), now, 0.15);
        this.lp.frequency.setTargetAtTime(140 + speed * 12, now, 0.2);

        if (vol > 0.05 && speed > 2) {
            this.clackT -= delta;
            if (this.clackT <= 0) {
                this.clackT = 13 / speed;
                const o = this.ctx.createOscillator();
                o.type = 'square';
                o.frequency.value = 95;
                const g = this.ctx.createGain();
                for (const dt of [0, 0.11]) {
                    g.gain.setValueAtTime(0.12 * vol, now + dt);
                    g.gain.exponentialRampToValueAtTime(0.0001, now + dt + 0.06);
                }
                o.connect(g);
                g.connect(gunAudio.destination);
                o.start(now);
                o.stop(now + 0.2);
            }
        }
    }
    stop() {
        const now = this.ctx.currentTime;
        this.gain.gain.setTargetAtTime(0.0001, now, 0.1);
        this.src.stop(now + 0.6);
    }
}
let stationRumble = null,
    stationHornK = -1,
    stationBellT = 0,
    stationLampT = 0;

function updateStationTrain(delta) {
    if (!stationTrain.built) return;
    const shown = duelStationGroup.visible;
    const st = shown ? stationTrainAt(Date.now()) : null;
    const S = STATION;
    for (const car of stationTrain.cars) {
        if (!st) {
            car.mesh.position.x = 3000;
            car.collider.minX = car.collider.maxX = 3000;
            continue;
        }
        const along = st.u + stationTrain.length / 2 - car.offsetFromHead;
        const x = st.dir * along;
        car.mesh.position.set(x, 0.5, S.trackS);
        car.mesh.rotation.y = st.dir > 0 ? 0 : Math.PI;
        car.collider.minX = x - car.L / 2 - 0.3;
        car.collider.maxX = x + car.L / 2 + 0.3;
    }

    const near =
        st &&
        Math.abs(st.u) < 100 + stationTrain.length / 2 &&
        (st.speed > 0.5 || st.departing) &&
        st.u < stationTrain.length / 2 + 40;
    stationLampT += delta;
    const blink = near && Math.floor(stationLampT / 0.45) % 2 === 0;
    stationTrain.lamps.forEach((l, i) =>
        l.material.color.setHex(near && (i % 2 === 0) === blink ? 0xff3322 : 0x3a1010)
    );
    if (!isStationActive()) {
        if (stationRumble) {
            stationRumble.stop();
            stationRumble = null;
        }
        return;
    }

    const px = player.position.x,
        pz = player.position.z;
    const distToTrain = st ? Math.max(0, Math.abs(px - st.x) - stationTrain.length / 2) + Math.abs(pz - S.trackS) : 999;
    const vol = Math.max(0, Math.min(1, 1.1 - distToTrain / 110));
    if (st && st.u > -150 && st.u < -100 && stationHornK !== st.k) {
        stationHornK = st.k;
        playTrainHorn(Math.max(0.35, vol));
    }
    if (near) {
        stationBellT -= delta;
        if (stationBellT <= 0) {
            stationBellT = 0.45;
            playStationBell(Math.max(0, Math.min(1, 1.1 - Math.hypot(px, pz - S.plazaZ0) / 60)));
        }
    }
    if (st && st.speed > 0.3) {
        if (!stationRumble) {
            try {
                stationRumble = new TrainRumbleVoice();
            } catch (e) {
                stationRumble = null;
            }
        }
        if (stationRumble) stationRumble.set(vol * Math.min(1, st.speed / 12 + 0.2), st.speed, delta);
    } else if (stationRumble) {
        stationRumble.set(0, 0, delta);
    }

    if (st && st.speed > STATION_TRAIN.killMinSpeed && duel.active && !pvp.isDown && !duelFreezeMovement) {
        const y = player.position.y,
            r = PLAYER_RADIUS + 0.05;
        for (const car of stationTrain.cars) {
            const c = car.collider;
            if (
                px + r > c.minX &&
                px - r < c.maxX &&
                pz + r > c.minZ &&
                pz - r < c.maxZ &&
                y < c.maxY &&
                y + PLAYER_HEIGHT > c.minY + 0.5
            ) {
                handleLocalDeath(localPlayerId, 'train');
                if (pvp.isDown) playExplosionSound(player.position.clone());
                break;
            }
        }
    }
}

function isConstructionActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'construction';
}

function isSkyArenaActive() {
    return gameMode === 'duelArena' && activeDuelMap === 'classic';
}
function duelGroundAt(x, z) {
    if (isGroundMapActive()) return groundMapStandAt(x, z);
    if (isSkyArenaActive()) return skyArenaStandAt(x, z);
    if (isBridgeActive()) return bridgeStandAt(x, z);
    return isConstructionActive() ? 0 : floorBaseAt(x, z);
}
