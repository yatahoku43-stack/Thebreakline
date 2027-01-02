function hgrBuildGlobe(g) {
    // g: フィニッシャーの投影機のグループ
    const G = HGR_GLOBE;
    const am = (c, o) =>
        new THREE.MeshBasicMaterial({
            color: c,
            transparent: true,
            opacity: o,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
        });
    const add = (geo, mat, y) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.y = y;
        m.userData.noMerge = true;
        m.raycast = () => {};
        g.add(m);
        return m;
    };
    add(new THREE.CylinderGeometry(0.75, 0.8, 0.06, 32), new THREE.MeshBasicMaterial({ color: 0xb8705c }), 0.03);
    add(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 32), new THREE.MeshBasicMaterial({ color: 0x7fe9ff }), 0.05);
    G.cone = add(new THREE.CylinderGeometry(0.62, 0.3, 1.0, 28, 1, true), am(0x2fb4e8, 0.4), 0.58);
    const tex = lobbyCreateTextureFromCanvas(
        (c, w, h) => {
            // 経度緯度の世界地図(だいたいの大陸の形)
            c.fillStyle = '#1484bf';
            c.fillRect(0, 0, w, h);
            c.fillStyle = '#a5f4ff';
            const P = (pts) => {
                c.beginPath();
                pts.forEach(([lo, la], i) => {
                    const x = ((lo + 180) / 360) * w,
                        y = ((90 - la) / 180) * h;
                    if (i) c.lineTo(x, y);
                    else c.moveTo(x, y);
                });
                c.closePath();
                c.fill();
            };
            P([
                [-165, 65],
                [-140, 70],
                [-95, 72],
                [-80, 63],
                [-62, 56],
                [-55, 50],
                [-70, 43],
                [-81, 30],
                [-82, 26],
                [-90, 30],
                [-97, 26],
                [-95, 18],
                [-84, 14],
                [-79, 8],
                [-88, 13],
                [-105, 20],
                [-115, 31],
                [-124, 41],
                [-128, 51],
                [-150, 60],
            ]);
            P([
                [-78, 8],
                [-60, 9],
                [-50, 0],
                [-35, -7],
                [-40, -22],
                [-52, -33],
                [-65, -42],
                [-68, -54],
                [-74, -50],
                [-71, -28],
                [-80, -5],
            ]);
            P([
                [-16, 28],
                [-6, 36],
                [11, 37],
                [32, 31],
                [43, 12],
                [51, 11],
                [40, -4],
                [38, -18],
                [26, -34],
                [18, -34],
                [12, -16],
                [9, 3],
                [-8, 5],
                [-17, 14],
            ]);
            P([
                [-9, 37],
                [-9, 44],
                [-1, 48],
                [8, 55],
                [12, 65],
                [26, 71],
                [60, 69],
                [90, 75],
                [130, 72],
                [178, 68],
                [162, 58],
                [142, 54],
                [135, 44],
                [122, 38],
                [121, 28],
                [108, 20],
                [104, 10],
                [99, 8],
                [90, 22],
                [80, 9],
                [72, 20],
                [58, 25],
                [45, 13],
                [36, 30],
                [28, 37],
                [15, 40],
                [3, 42],
            ]);
            P([
                [114, -22],
                [122, -18],
                [131, -12],
                [142, -11],
                [153, -27],
                [147, -38],
                [130, -32],
                [116, -34],
            ]);
            P([
                [-52, 60],
                [-22, 70],
                [-30, 82],
                [-60, 80],
            ]);
            P([
                [130, 32],
                [136, 34],
                [141, 37],
                [142, 44],
                [138, 38],
                [131, 35],
            ]);
            P([
                [96, 4],
                [106, -6],
                [118, -8],
                [118, 5],
                [108, 2],
            ]);
            P([
                [131, -1],
                [148, -9],
                [140, -8],
            ]);
            P([
                [-6, 50],
                [1, 52],
                [-4, 59],
            ]);
            P([
                [44, -25],
                [50, -15],
                [47, -25],
            ]);
            c.strokeStyle = 'rgba(210,250,255,0.4)';
            c.lineWidth = 2;
            for (let i = 0; i < 12; i++) {
                c.beginPath();
                c.moveTo((i * w) / 12, 0);
                c.lineTo((i * w) / 12, h);
                c.stroke();
            }
            for (let i = 1; i < 6; i++) {
                c.beginPath();
                c.moveTo(0, (i * h) / 6);
                c.lineTo(w, (i * h) / 6);
                c.stroke();
            }
        },
        1024,
        512
    );
    tex.wrapS = THREE.RepeatWrapping;
    G.tex = tex;
    const geo = new THREE.BufferGeometry(),
        n = (G.NU + 1) * (G.NV + 1),
        uv = new Float32Array(n * 2),
        idx = [];
    for (let j = 0; j <= G.NV; j++)
        for (let i = 0; i <= G.NU; i++) {
            const k = j * (G.NU + 1) + i;
            uv[k * 2] = i / G.NU;
            uv[k * 2 + 1] = j / G.NV;
            if (i < G.NU && j < G.NV) idx.push(k, k + 1, k + G.NU + 2, k, k + G.NU + 2, k + G.NU + 1);
        }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    G.mesh = add(
        geo,
        new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true,
            opacity: 0.8,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false,
            toneMapped: false,
        }),
        1.6
    );
    G.mesh.frustumCulled = false;
    G.mesh.renderOrder = 7;
    G.flash = add(new THREE.RingGeometry(0.93, 1, 48), am(0x9ff4ff, 0), 1.6);
    G.flash.renderOrder = 8;
    hgrGlobeShape(0, 0.6);
    hgrGlobeHat(g);
}

// 球(u=0)→平らな地図(u=1): 曲がり具合をゆるめながら半径を広げる。どの途中でも面はつながったまま
function hgrGlobeShape(u, R) {
    const G = HGR_GLOBE,
        a = G.mesh.geometry.attributes.position,
        p = a.array,
        s = Math.max(0.001, 1 - u),
        r = R / s,
        sy = 1 + 0.125 * u;
    for (let j = 0, k = 0; j <= G.NV; j++)
        for (let i = 0; i <= G.NU; i++, k += 3) {
            const th = (i / G.NU - 0.5) * Math.PI * 2 * s,
                ph = (j / G.NV - 0.5) * Math.PI * s;
            p[k] = r * Math.sin(th) * Math.cos(ph);
            p[k + 1] = r * Math.sin(ph) * sy;
            p[k + 2] = r * (Math.cos(th) * Math.cos(ph) - 1) + R * s;
        }
    a.needsUpdate = true;
}

// 毎フレーム: 近さで開き具合 k(0=地球儀 1=パネル)を進め、部品の見え方を決める。finHolo の更新の最後に呼ぶ
function hgrGlobeUpdate(delta, dist) {
    const G = HGR_GLOBE,
        S = (a, b, x) => {
            const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
            return t * t * (3 - 2 * t);
        };
    if (lobbySeat.active)
        G.on = false; // 座って景色を見ているあいだは、パネルを広げない
    else if (dist < 6.5) G.on = true;
    else if (dist > 7.8 && !finUi.open) G.on = false;
    const was = G.k;
    G.k = Math.min(1, Math.max(0, G.k + (G.on ? delta / 1.35 : -delta / 1.0)));
    const k = G.k,
        rise = S(0, 0.45, k),
        un = S(0.3, 0.75, k),
        show = S(0.72, 1, k),
        y = 1.6 + (FIN_PANEL_Y - 1.6) * rise + Math.sin(finHolo.t * 1.3) * (0.05 + 0.09 * rise);
    // 回転は地図の横ずれで表す。ほどける前に、地図の真ん中が正面に来る所で止める
    if (k < 0.02) G.spin = (G.spin + delta * 0.065) % 1;
    else if (G.on) {
        const left = 1 - (G.spin % 1);
        G.spin += k > 0.3 ? left * Math.min(1, delta * 14) : delta * 0.9 * Math.min(1, left * 4);
        if (k > 0.55) G.spin = 0;
    }
    G.tex.offset.x = -G.spin;
    const R = 0.6 + (FIN_PANEL_W / (Math.PI * 2) - 0.6) * S(0.05, 0.7, k);
    G.mesh.visible = show < 1;
    G.mesh.position.y = y;
    G.mesh.rotation.y = finHolo.yaw;
    G.mesh.material.opacity = 0.8 * (1 - show);
    if (G.mesh.visible && (k !== was || !G.shaped)) {
        hgrGlobeShape(un, R);
        G.shaped = true;
    }
    if (hgrXm.hat) {
        const e = 1 - S(0.22, 0.4, k),
            q = R / 0.6;
        hgrXm.hat.visible = e > 0.01;
        hgrXm.hat.scale.setScalar(Math.max(0.01, e * q));
        hgrXm.hat.position.y = y + R * 0.9;
        hgrXm.hat.rotation.y = finHolo.yaw;
    }
    G.cone.material.opacity = 0.4 * (1 - rise);
    G.cone.visible = rise < 1;
    const p = finHolo.panel;
    p.visible = show > 0;
    p.position.y = y;
    p.scale.setScalar(1);
    finHolo.panelMat.opacity *= show;
    for (const b of finHolo.beams) {
        b.visible = rise > 0.01;
        b.scale.set(0.35 + 0.65 * un, Math.max(0.01, rise), 0.35 + 0.65 * un);
        b.position.y = 0.1 + ((FIN_PANEL_Y - 1.5) * rise) / 2;
    }
    finHolo.motes.visible = rise > 0.05;
    finHolo.motes.material.opacity = 0.9 * rise;
    for (const o of G.far) {
        o.visible = show > 0.01;
        o.scale.setScalar(Math.max(0.01, show));
    } // 実演の台も開いた時だけ出る
    const fl = S(0.62, 0.8, k) * (1 - S(0.8, 1, k));
    G.flash.visible = fl > 0.01;
    G.flash.position.y = y;
    G.flash.rotation.y = finHolo.yaw;
    G.flash.scale.set(FIN_PANEL_W * (0.3 + 0.5 * S(0.6, 1, k)), FIN_PANEL_H * (0.3 + 0.6 * S(0.6, 1, k)), 1);
    G.flash.material.opacity = fl * 0.8;
    return show;
}

// 武器庫の武器: 有孔ボードに2段で掛ける。名札は1枚の画像にまとめる
const HGR_RACK = {
    E: [
        ['ar', 2.1],
        ['wildcat', 1.8],
        ['sniper', 2.3],
        ['shotgun', 2.1],
        ['rpg', 2.2],
        ['dmr', 2.2],
        ['glock', 1.1],
        ['uzi', 1.2],
        ['revolver', 1.25],
        ['flaregun', 1.15],
        ['crossbow', 1.7],
        ['gunblade', 1.8],
    ],
    N: [
        ['knife', 1.3],
        ['katana', 2.2],
        ['sickle', 1.4],
        ['shield', 0.95],
        ['fist', 1.0],
        ['grenade', 0.6],
        ['molotov', 0.65],
        ['smoke', 0.6],
        ['flash', 0.6],
        ['warhorn', 1.1],
        ['grappler', 0.8],
    ],
};

function lobbyBuildHangarArmoury() {
    const H = HGR,
        put = [];
    const E = HGR_RACK.E.filter((e) => WEAPON_REGISTRY[e[0]]),
        N = HGR_RACK.N.filter((e) => WEAPON_REGISTRY[e[0]]);
    const eLen = H.arZ1 - H.arZ0 - 1.4,
        nA = H.arX0 + 1.2,
        nLen = H.arX1 - 1.4 - nA;
    E.forEach((e, i) => {
        const c = i % 6;
        put.push([e, H.arX1 - 0.12, i < 6 ? 3.1 : 1.65, H.arZ0 + 0.7 + (eLen * (c + 0.5)) / 6, -Math.PI / 2]);
    });
    N.forEach((e, i) => {
        const up = i < 5,
            k = up ? 5 : N.length - 5,
            c = up ? i : i - 5;
        put.push([e, nA + (nLen * (c + 0.5)) / k, up ? 3.0 : 1.6, H.arZ1 - 0.12, Math.PI]);
    });
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 1024;
    const c = cv.getContext('2d');
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const pos = [],
        uv = [],
        idx = [];
    put.forEach(([[key, len], x, y, z, yaw], i) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = yaw;
        lobbyGroup.add(g);
        const hook = new THREE.MeshStandardMaterial({ color: 0x6a7086, roughness: 0.5, metalness: 0.3 });
        for (const s of [-0.25, 0.25]) {
            const h = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.3), hook);
            h.position.set(s * len, -0.1, 0.15);
            g.add(h);
        }
        const d = lobbyCreateDisplayWeapon(key, len);
        if (d) {
            d.rotation.y = key === 'sickle' || key === 'shield' ? 0 : Math.PI / 2;
            if (key === 'sickle') d.rotation.x = -Math.PI / 2;
            if (key === 'katana') d.rotation.z = 0.2;
            d.position.z = key === 'shield' ? 0.36 : 0.24;
            if (key === 'shield') d.position.y += 0.08;
            g.add(d);
        }
        const cx = (i % 4) * 256,
            cy = Math.floor(i / 4) * 128,
            label = WEAPON_DISPLAY_NAME[key] || key;
        c.fillStyle = '#2b4f8f';
        c.fillRect(cx, cy, 256, 64);
        c.fillStyle = '#ffffff';
        let fs = 34;
        do {
            c.font = 'bold ' + fs + 'px sans-serif';
            fs -= 2;
        } while (c.measureText(label).width > 236 && fs > 12);
        c.fillText(label, cx + 128, cy + 33);
        const w = 0.62,
            hh = 0.155,
            yy = y - (y > 2.3 ? 0.62 : 0.6),
            k = pos.length / 3,
            co = Math.cos(yaw),
            si = Math.sin(yaw);
        for (const [a, b] of [
            [-w, -hh],
            [w, -hh],
            [w, hh],
            [-w, hh],
        ]) {
            pos.push(x + a * co + 0.03 * si, yy + b, z - a * si + 0.03 * co);
            uv.push((cx + (a > 0 ? 255 : 1)) / 1024, 1 - (cy + (b > 0 ? 1 : 63)) / 1024);
        }
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
    m.userData.noMerge = true;
    lobbyGroup.add(m);
}
