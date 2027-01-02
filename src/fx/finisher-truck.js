// トラック: 軽トラが突っ込んできて跳ね飛ばす(ラグドールの物理を土台に、当たった瞬間に発射)
const TRUCK_FIN = { hitAt: 0.8, speed: 21, up: 7.5, brake: 1.7, vanishAt: 2.6, fadeSec: 0.5 };
function buildKeiTruck(mats) {
    const g = new THREE.Group();
    const mk = (col, extra) => {
        const m = new THREE.MeshStandardMaterial(
            Object.assign({ color: col, roughness: 0.55, metalness: 0.15, transparent: true, opacity: 1 }, extra || {})
        );
        mats.push(m);
        return m;
    };
    const white = mk(0xeeeeea),
        grey = mk(0x4a4f58),
        glass = mk(0x8fc4e8, { roughness: 0.2, metalness: 0.4 }),
        black = mk(0x15171b),
        box = mk(0xb98b55);
    const lamp = mk(0xffe9a0, { emissive: 0xffd770, emissiveIntensity: 0.8 }),
        tail = mk(0xd02a2a, { emissive: 0x801010, emissiveIntensity: 0.6 });
    const add = (w, h, d, mat, x, y, z, parent) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z);
        m.raycast = () => {};
        (parent || g).add(m);
        return m;
    };

    // 前が -z。全長3.4m・幅1.5m
    add(1.5, 0.22, 3.4, grey, 0, 0.5, 0);
    add(1.5, 1.05, 1.2, white, 0, 1.15, -1.1); // キャブ
    add(1.4, 0.06, 1.1, white, 0, 1.7, -1.1); // 屋根
    add(1.3, 0.5, 0.03, glass, 0, 1.38, -1.71); // フロントガラス
    add(0.03, 0.45, 0.8, glass, 0.76, 1.4, -1.1);
    add(0.03, 0.45, 0.8, glass, -0.76, 1.4, -1.1);
    add(1.5, 0.18, 0.1, grey, 0, 0.72, -1.72); // バンパー
    add(0.26, 0.14, 0.04, lamp, 0.5, 0.95, -1.72);
    add(0.26, 0.14, 0.04, lamp, -0.5, 0.95, -1.72);
    add(1.5, 0.1, 2.0, white, 0, 0.68, 0.7); // 荷台の床
    add(0.05, 0.34, 2.0, white, 0.725, 0.9, 0.7);
    add(0.05, 0.34, 2.0, white, -0.725, 0.9, 0.7);
    add(1.5, 0.34, 0.05, white, 0, 0.9, 1.7); // あおり
    add(0.22, 0.12, 0.04, tail, 0.55, 0.62, 1.72);
    add(0.22, 0.12, 0.04, tail, -0.55, 0.62, 1.72);
    add(0.7, 0.55, 0.6, box, -0.3, 1.2, 1.2);
    add(0.55, 0.4, 0.5, box, 0.3, 1.12, 0.55); // 積み荷の段ボール
    const wheels = [];
    for (const [x, z] of [
        [0.72, -1.05],
        [-0.72, -1.05],
        [0.72, 1.0],
        [-0.72, 1.0],
    ]) {
        const w = new THREE.Group();
        w.position.set(x, 0.3, z);
        g.add(w);
        const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14), black);
        t.rotation.z = Math.PI / 2;
        t.raycast = () => {};
        w.add(t);
        const h = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 10), grey);
        h.rotation.z = Math.PI / 2;
        h.raycast = () => {};
        w.add(h);
        wheels.push(w);
    }
    g.userData.wheels = wheels;
    return g;
}

function spawnTruckFinisher(x, y, z, yaw, colorHex, byMe, isPreview, dir) {
    const T = TRUCK_FIN;
    let sound = null;
    return spawnRagdollFinisher(x, y, z, yaw, colorHex, byMe, isPreview, dir, {
        delay: T.hitAt,
        speed: T.speed,
        up: T.up,
        build(holder, d) {
            // 後ろの壁までの空きを測って、足りる範囲で助走をとる
            let free = 16;
            raycaster.set(new THREE.Vector3(x, y + 0.9, z), new THREE.Vector3(-d.x, 0, -d.z));
            raycaster.far = 20;
            const hits = raycaster.intersectObjects(collidableMeshes, false);
            raycaster.far = Infinity;
            if (hits.length) free = Math.max(3, Math.min(16, hits[0].distance - 3.6));
            const run = free,
                v0 = run / T.hitAt;
            const mats = [],
                truck = buildKeiTruck(mats);
            truck.rotation.y = Math.atan2(-d.x, -d.z);
            holder.add(truck);
            const base = new THREE.Vector3(x, y, z);
            finSfxTone(60, 150, T.hitAt, 0.5, 0, base, 'sawtooth');
            finSfxTone(420, 420, 0.28, 0.22, 0.05, base, 'square');
            finSfxTone(520, 520, 0.28, 0.2, 0.05, base, 'square');
            finSfxNoise('finTruckScreech', 0.5, 3200, 1500, 0.35, T.hitAt - 0.12, base, 'bandpass');
            let spin = 0,
                lastS = -run;
            return {
                update(age) {
                    // 当たるまでは一定速度、当たったあとはブレーキで減速
                    let s;
                    if (age < T.hitAt) s = -run + v0 * age;
                    else {
                        const tt = age - T.hitAt;
                        s = (v0 / T.brake) * (1 - Math.exp(-T.brake * tt));
                    }
                    const px = x + d.x * (s - 1.7),
                        pz = z + d.z * (s - 1.7);
                    const gy = typeof groundHeightAt === 'function' ? groundHeightAt(px, pz, y) : y;
                    truck.position.set(px, Math.abs(y - gy) < 3 ? gy : y, pz);
                    // ブレーキ中は少し前のめり
                    truck.rotation.x =
                        age > T.hitAt ? Math.min(0.05, (age - T.hitAt) * 0.12) * Math.exp(-(age - T.hitAt) * 2) * 3 : 0;
                    spin += (s - lastS) / 0.3;
                    lastS = s;
                    for (const w of truck.userData.wheels) w.rotation.x = spin;
                    const k = Math.max(0, Math.min(1, (T.vanishAt + T.fadeSec - age) / T.fadeSec));
                    for (const m of mats) m.opacity = k;
                    truck.visible = k > 0.01;
                },
            };
        },
        onLaunch(pos) {
            finSfxTone(130, 38, 0.35, 0.9, 0, pos, 'sine');
            finSfxNoise('finTruckHit', 0.35, 2200, 300, 0.7, 0, pos, 'lowpass');
        },
    });
}

function spawnFinisherCorpse(finisherCode, x, y, z, yaw, colorHex, byMe, isPreview, dir) {
    const k = cfg.muteFin && !byMe && !isPreview ? 0 : cfg.volFin / 100,
        n = corpses.length;
    cfgFinK = k;
    try {
        return spawnFinisherBody(finisherCode, x, y, z, yaw, colorHex, byMe, isPreview, dir);
    } finally {
        cfgFinK = 1;
        for (let i = n; i < corpses.length; i++) corpses[i].sndK = k;
    }
}

function spawnFinisherBody(finisherCode, x, y, z, yaw, colorHex, byMe, isPreview, dir) {
    const id = (FINISHERS[finisherCode | 0] || FINISHERS[0]).id;
    if (id === 'freeze') return spawnFreezeFinisher(x, y, z, yaw, colorHex, byMe, isPreview);
    if (id === 'burn') return spawnBurnFinisher(x, y, z, yaw, colorHex, byMe, isPreview);
    if (id === 'ascend') return spawnAscendFinisher(x, y, z, yaw, colorHex, byMe, isPreview);
    if (id === 'shock') return spawnShockFinisher(x, y, z, yaw, colorHex, byMe, isPreview);
    if (id === 'burst') return spawnBurstFinisher(x, y, z, yaw, colorHex, byMe, isPreview);
    if (id === 'glitch') return spawnGlitchFinisher(x, y, z, yaw, colorHex, byMe, isPreview);
    if (id === 'drone') return spawnDroneFinisher(x, y, z, yaw, colorHex, byMe, isPreview);
    if (id === 'ragdoll') return spawnRagdollFinisher(x, y, z, yaw, colorHex, byMe, isPreview, dir);
    if (id === 'truck') return spawnTruckFinisher(x, y, z, yaw, colorHex, byMe, isPreview, dir);
    if (id === 'fall') {
        const gy = typeof groundHeightAt === 'function' ? groundHeightAt(x, z, y) : y;
        if (y - gy < 0.6) return spawnFallFinisher(x, y, z, yaw, colorHex, byMe, isPreview);
    }
    return null;
}
