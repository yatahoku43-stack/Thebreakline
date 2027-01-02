const ADMIN_BADGE_W = 0.17,
    ADMIN_BADGE_H = 0.17;
let adminBadgeMat = null,
    adminBadgeGeo = null,
    adminBadgeDataUrl = null;

function drawAdminBadge(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.scale(w / 256, h / 256);
    const cx = 128,
        cy = 136;
    const OUT = '#5a3703';
    const goldV = (y0, y1, light) => {
        const g = ctx.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, light ? '#fffbe0' : '#fff0a8');
        g.addColorStop(0.3, '#ffd955');
        g.addColorStop(0.62, '#f0b62a');
        g.addColorStop(1, '#b77708');
        return g;
    };

    const hexPath = (r) => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 3;
            const x = cx + Math.cos(a) * r,
                y = cy + Math.sin(a) * r * 1.04;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
    };
    const diamond = (x, y, rw, rh, fill) => {
        ctx.beginPath();
        ctx.moveTo(x, y - rh);
        ctx.lineTo(x + rw, y);
        ctx.lineTo(x, y + rh);
        ctx.lineTo(x - rw, y);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = '#0b3a78';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x, y - rh + 2);
        ctx.lineTo(x + rw - 2, y);
        ctx.lineTo(x - rw + 2, y);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fill();
    };
    const cyanGem = () => {
        const g = ctx.createLinearGradient(0, -8, 0, 8);
        g.addColorStop(0, '#bff4ff');
        g.addColorStop(1, '#1f8fe8');
        return g;
    };

    for (const sd of [-1, 1]) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(sd, 1);

        ctx.save();
        ctx.translate(66, -20);
        ctx.rotate(-0.38);
        ctx.translate(-66, 20);

        const feathers = [
            [66, -42, 92, -104, 106, -96],
            [72, -36, 106, -92, 118, -80],
            [78, -30, 116, -76, 126, -62],
        ];
        feathers.forEach(([bx, by, tx, ty, ex, ey]) => {
            const g = ctx.createLinearGradient(bx, by, tx, ty);
            g.addColorStop(0, '#9ec4f0');
            g.addColorStop(0.45, '#e8f3ff');
            g.addColorStop(1, '#ffffff');
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.quadraticCurveTo(bx + 4, ty + 22, tx, ty);
            ctx.quadraticCurveTo(ex - 2, ey - 10, ex, ey);
            ctx.quadraticCurveTo(bx + 18, by - 8, bx + 8, by + 6);
            ctx.closePath();
            ctx.fillStyle = g;
            ctx.fill();
            ctx.strokeStyle = '#5c86c4';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        });

        const blades = [
            [
                [66, -46],
                [118, -74],
                [126, -64],
                [70, -30],
            ],
            [
                [68, -28],
                [124, -46],
                [128, -34],
                [70, -12],
            ],
            [
                [68, -10],
                [118, -18],
                [118, -6],
                [68, 6],
            ],
        ];
        blades.forEach((pts, k) => {
            const g = ctx.createLinearGradient(66, 0, 128, 0);
            g.addColorStop(0, '#123a9c');
            g.addColorStop(0.5, '#2f7ff0');
            g.addColorStop(1, '#8fe0ff');
            const path = () => {
                ctx.beginPath();
                pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
                ctx.closePath();
            };
            path();
            ctx.fillStyle = g;
            ctx.fill();

            ctx.save();
            path();
            ctx.clip();
            ctx.strokeStyle = 'rgba(190,235,255,0.35)';
            ctx.lineWidth = 0.9;
            const hs = 5;
            for (let yy = -80; yy < 20; yy += hs * 1.5) {
                for (let xx = 60; xx < 132; xx += hs * 1.732) {
                    const ox = xx + (Math.round((yy + 80) / (hs * 1.5)) % 2 ? hs * 0.866 : 0);
                    ctx.beginPath();
                    for (let q = 0; q < 6; q++) {
                        const a = Math.PI / 6 + (q * Math.PI) / 3;
                        const px = ox + Math.cos(a) * hs * 0.9,
                            py = yy + Math.sin(a) * hs * 0.9;
                        q ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
                    }
                    ctx.closePath();
                    ctx.stroke();
                }
            }

            ctx.strokeStyle = 'rgba(235,250,255,0.9)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(pts[0][0] + 2, pts[0][1] + 1);
            ctx.lineTo(pts[1][0] - 2, pts[1][1] + 1);
            ctx.stroke();
            ctx.restore();
            path();
            ctx.strokeStyle = '#0a2a6e';
            ctx.lineWidth = 1.8;
            ctx.stroke();
        });
        ctx.restore();

        ctx.beginPath();
        ctx.moveTo(56, -50);
        ctx.lineTo(74, -46);
        ctx.lineTo(80, -30);
        ctx.lineTo(78, 6);
        ctx.lineTo(70, 16);
        ctx.lineTo(56, 12);
        ctx.closePath();
        ctx.fillStyle = goldV(-50, 16);
        ctx.fill();
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,250,210,0.8)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(59, -46);
        ctx.lineTo(72, -43);
        ctx.stroke();
        ctx.restore();
    }

    ctx.save();
    ctx.shadowColor = 'rgba(255, 205, 70, 0.75)';
    ctx.shadowBlur = 12;
    hexPath(76);
    ctx.fillStyle = goldV(cy - 80, cy + 80);
    ctx.fill();
    ctx.restore();
    hexPath(76);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    hexPath(72);
    ctx.strokeStyle = 'rgba(255, 250, 215, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    hexPath(64);
    ctx.fillStyle = '#4a2c02';
    ctx.fill();

    hexPath(61);
    ctx.fillStyle = goldV(cy - 64, cy + 64, true);
    ctx.fill();

    hexPath(56);
    const base = ctx.createRadialGradient(cx - 10, cy - 18, 4, cx, cy, 66);
    base.addColorStop(0, '#3a6fe0');
    base.addColorStop(0.55, '#1a3596');
    base.addColorStop(1, '#0c1450');
    ctx.fillStyle = base;
    ctx.fill();
    ctx.save();
    hexPath(56);
    ctx.clip();
    const shades = [
        'rgba(255,255,255,0.16)',
        'rgba(0,0,30,0.18)',
        'rgba(255,255,255,0.06)',
        'rgba(0,0,30,0.28)',
        'rgba(120,160,255,0.10)',
        'rgba(0,0,30,0.10)',
    ];
    for (let i = 0; i < 6; i++) {
        const a0 = -Math.PI / 2 + (i * Math.PI) / 3,
            a1 = a0 + Math.PI / 3;
        ctx.beginPath();
        ctx.moveTo(cx + 4, cy - 6);
        ctx.lineTo(cx + Math.cos(a0) * 60, cy + Math.sin(a0) * 62);
        ctx.lineTo(cx + Math.cos(a1) * 60, cy + Math.sin(a1) * 62);
        ctx.closePath();
        ctx.fillStyle = shades[i];
        ctx.fill();
    }

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    [
        [-34, -26, 1.3],
        [30, -34, 1.0],
        [-40, 14, 1.0],
        [36, 22, 1.2],
        [8, -46, 0.9],
        [-14, 38, 1.0],
        [42, -6, 0.8],
    ].forEach(([x, y, r]) => {
        ctx.beginPath();
        ctx.arc(cx + x, cy + y, r, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.restore();
    hexPath(56);
    ctx.strokeStyle = 'rgba(10, 20, 70, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const chk = () => {
        ctx.beginPath();
        ctx.moveTo(cx - 25, cy + 1);
        ctx.lineTo(cx - 7, cy + 19);
        ctx.lineTo(cx + 28, cy - 20);
    };
    chk();
    ctx.strokeStyle = '#0a1f66';
    ctx.lineWidth = 22;
    ctx.stroke();
    const cg = ctx.createLinearGradient(0, cy - 22, 0, cy + 22);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.6, '#f2f8ff');
    cg.addColorStop(1, '#b9dcff');
    chk();
    ctx.strokeStyle = cg;
    ctx.lineWidth = 13;
    ctx.stroke();
    ctx.restore();

    const sparkle = (x, y, r) => {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r * 0.18, y - r * 0.18);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x + r * 0.18, y + r * 0.18);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r * 0.18, y + r * 0.18);
        ctx.lineTo(x - r, y);
        ctx.lineTo(x - r * 0.18, y - r * 0.18);
        ctx.closePath();
        ctx.fill();
    };
    sparkle(cx + 34, cy - 28, 9);
    sparkle(cx - 32, cy + 24, 6);
    sparkle(cx + 30, cy + 26, 4);

    const ew = 76 * Math.cos(Math.PI / 6);
    for (const sd of [-1, 1]) {
        ctx.save();
        ctx.translate(cx + sd * (ew - 6), cy);
        diamond(0, 0, 6, 10, cyanGem());
        ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, cy - 79);
    const starPath = (R, r) => {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
            const rr = i % 2 ? r : R,
                a = -Math.PI / 2 + (i * Math.PI) / 5;
            ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.closePath();
    };
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
    glow.addColorStop(0, 'rgba(255, 240, 170, 0.8)');
    glow.addColorStop(1, 'rgba(255, 220, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.fill();
    starPath(22, 10);
    ctx.fillStyle = goldV(-22, 20, true);
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,240,0.55)';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(0, 0);
    ctx.lineTo(-20, -6);
    ctx.lineTo(-6, -8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
}

function getAdminBadgeMaterial() {
    if (!adminBadgeMat) {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        drawAdminBadge(canvas.getContext('2d'), canvas.width, canvas.height);
        const tex = new THREE.CanvasTexture(canvas);
        tex.anisotropy = 4;
        adminBadgeDataUrl = canvas.toDataURL('image/png');

        adminBadgeMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.35 });
        adminBadgeGeo = new THREE.PlaneGeometry(ADMIN_BADGE_W, ADMIN_BADGE_H);
    }
    return adminBadgeMat;
}

const ADMIN_BADGE_3D = { size: 0.17, cx: 128, cy: 136 };
let adminBadge3DParts = null;
function adminBadgeHoneycombTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 64, 64);
    g.strokeStyle = 'rgba(20, 60, 140, 0.45)';
    g.lineWidth = 2;
    const hs = 9;
    for (let row = -1; row < 6; row++)
        for (let col = -1; col < 5; col++) {
            const ox = col * hs * 1.732 + (row % 2 ? hs * 0.866 : 0),
                oy = row * hs * 1.5;
            g.beginPath();
            for (let q = 0; q < 6; q++) {
                const a = Math.PI / 6 + (q * Math.PI) / 3;
                const x = ox + Math.cos(a) * hs,
                    y = oy + Math.sin(a) * hs;
                q ? g.lineTo(x, y) : g.moveTo(x, y);
            }
            g.closePath();
            g.stroke();
        }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
}

function getAdminBadge3DParts() {
    if (adminBadge3DParts) return adminBadge3DParts;
    const B = ADMIN_BADGE_3D,
        k = B.size / 256;
    const P = (x, y) => new THREE.Vector2((x - B.cx) * k, -(y - B.cy) * k);
    const hexPts = (r) => {
        const out = [];
        for (let i = 0; i < 6; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 3;
            out.push(P(B.cx + Math.cos(a) * r, B.cy + Math.sin(a) * r * 1.04));
        }
        return out;
    };
    const extrude = (shape, depth, bevel) => {
        const geo = new THREE.ExtrudeGeometry(shape, {
            depth,
            bevelEnabled: bevel > 0,
            bevelThickness: bevel,
            bevelSize: bevel,
            bevelSegments: 1,
            curveSegments: 4,
        });
        geo.computeVertexNormals();
        return geo;
    };
    const ringShape = (rOut, rIn) => {
        const sh = new THREE.Shape(hexPts(rOut));
        sh.holes.push(new THREE.Path(hexPts(rIn).reverse()));
        return sh;
    };
    const gold = new THREE.MeshStandardMaterial({
        color: 0xffc83a,
        metalness: 0.35,
        roughness: 0.28,
        emissive: 0x4a2c00,
        flatShading: true,
    });
    const goldLight = new THREE.MeshStandardMaterial({
        color: 0xffe27a,
        metalness: 0.3,
        roughness: 0.25,
        emissive: 0x5a3a00,
        flatShading: true,
    });
    const groove = new THREE.MeshStandardMaterial({ color: 0x3a2200, roughness: 0.6 });
    const gem = new THREE.MeshStandardMaterial({
        color: 0x1c3aa8,
        metalness: 0.15,
        roughness: 0.15,
        emissive: 0x081240,
        flatShading: true,
    });
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, emissive: 0x6a88b0 });
    const navy = new THREE.MeshStandardMaterial({ color: 0x0a1f66, roughness: 0.5 });
    const cyan = new THREE.MeshStandardMaterial({
        color: 0x7fe6ff,
        metalness: 0.1,
        roughness: 0.15,
        emissive: 0x0c5aa0,
        flatShading: true,
    });
    const honey = adminBadgeHoneycombTexture();
    honey.repeat.set(1 / (14 * k), 1 / (14 * k));
    const crystal = new THREE.MeshStandardMaterial({
        color: 0x4aa0ff,
        map: honey,
        metalness: 0.1,
        roughness: 0.2,
        emissive: 0x0b3a9a,
        flatShading: true,
    });
    const feather = new THREE.MeshStandardMaterial({ color: 0xeaf3ff, roughness: 0.5, emissive: 0x2a3a55 });
    const parts = [];
    const D = B.size;

    parts.push([extrude(ringShape(76, 62), D * 0.07, D * 0.015), gold, 0]);
    parts.push([extrude(ringShape(64, 58), D * 0.03, 0), groove, 0]);
    parts.push([extrude(ringShape(61, 55), D * 0.055, D * 0.008), goldLight, 0]);

    parts.push([extrude(new THREE.Shape(hexPts(56)), D * 0.03, 0), gem, 0]);
    {
        const hp = hexPts(56),
            top = D * 0.075,
            base = D * 0.03;
        const pos = [];
        for (let i = 0; i < 6; i++) {
            const a = hp[i],
                b = hp[(i + 1) % 6];

            if (a.x * b.y - a.y * b.x >= 0) pos.push(a.x, a.y, base, b.x, b.y, base, 0, 0, top);
            else pos.push(b.x, b.y, base, a.x, a.y, base, 0, 0, top);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        parts.push([g, gem, 0]);
    }

    {
        const pts = [P(B.cx - 25, B.cy + 1), P(B.cx - 7, B.cy + 19), P(B.cx + 28, B.cy - 20)];
        const bar = (a, b, wpx, depth, mat, z) => {
            const len = a.distanceTo(b),
                wid = wpx * k;
            const g = new THREE.BoxGeometry(len + wid, wid, depth);
            const m = new THREE.Matrix4().makeRotationZ(Math.atan2(b.y - a.y, b.x - a.x));
            m.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
            g.applyMatrix4(m);
            parts.push([g, mat, z]);
        };
        bar(pts[0], pts[1], 22, D * 0.02, navy, D * 0.075);
        bar(pts[1], pts[2], 22, D * 0.02, navy, D * 0.075);
        bar(pts[0], pts[1], 13, D * 0.03, white, D * 0.085);
        bar(pts[1], pts[2], 13, D * 0.03, white, D * 0.085);
    }

    const ew = 76 * Math.cos(Math.PI / 6);
    for (const sd of [-1, 1]) {
        const g = new THREE.OctahedronGeometry(1, 0);
        g.scale(9 * k, 14 * k, 6 * k);
        const c = P(B.cx + sd * (ew - 6), B.cy);
        g.translate(c.x, c.y, 0);
        parts.push([g, cyan, D * 0.075]);
    }

    {
        const sh = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
            const rr = i % 2 ? 10 : 22,
                a = -Math.PI / 2 + (i * Math.PI) / 5;
            const v = P(B.cx + Math.cos(a) * rr, B.cy - 79 + Math.sin(a) * rr);
            if (i === 0) sh.moveTo(v.x, v.y);
            else sh.lineTo(v.x, v.y);
        }
        sh.closePath();
        parts.push([extrude(sh, D * 0.05, D * 0.012), goldLight, D * 0.01]);
    }

    for (const sd of [-1, 1]) {
        const rot = (x, y) => {
            const ox = 66,
                oy = -20,
                c = Math.cos(-0.38),
                s = Math.sin(-0.38);
            const dx = x - ox,
                dy = y - oy;
            const rx = ox + dx * c - dy * s,
                ry = oy + dx * s + dy * c;
            return P(B.cx + sd * rx, B.cy + ry);
        };
        const poly = (pts, rotate) => {
            const vs = pts.map(([x, y]) => (rotate ? rot(x, y) : P(B.cx + sd * x, B.cy + y)));
            if (sd < 0) vs.reverse();
            return new THREE.Shape(vs);
        };
        const feathers = [
            [66, -42, 92, -104, 106, -96],
            [72, -36, 106, -92, 118, -80],
            [78, -30, 116, -76, 126, -62],
        ];
        feathers.forEach(([bx, by, tx, ty, ex, ey]) => {
            const q = (a, c, b, t) => [
                (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0],
                (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1],
            ];
            const pts = [];
            for (let t = 0; t <= 1.001; t += 0.25) pts.push(q([bx, by], [bx + 4, ty + 22], [tx, ty], t));
            for (let t = 0.25; t <= 1.001; t += 0.25) pts.push(q([tx, ty], [ex - 2, ey - 10], [ex, ey], t));
            for (let t = 0.25; t <= 1.001; t += 0.25) pts.push(q([ex, ey], [bx + 18, by - 8], [bx + 8, by + 6], t));
            parts.push([extrude(poly(pts, true), D * 0.012, 0), feather, -D * 0.01]);
        });
        const blades = [
            [
                [66, -46],
                [118, -74],
                [126, -64],
                [70, -30],
            ],
            [
                [68, -28],
                [124, -46],
                [128, -34],
                [70, -12],
            ],
            [
                [68, -10],
                [118, -18],
                [118, -6],
                [68, 6],
            ],
        ];
        blades.forEach((b, i) => parts.push([extrude(poly(b, true), D * 0.025, D * 0.006), crystal, i * D * 0.006]));
        parts.push([
            extrude(
                poly(
                    [
                        [56, -50],
                        [74, -46],
                        [80, -30],
                        [78, 6],
                        [70, 16],
                        [56, 12],
                    ],
                    false
                ),
                D * 0.05,
                D * 0.01
            ),
            gold,
            D * 0.012,
        ]);
    }
    adminBadge3DParts = parts;
    return parts;
}

function buildAdminBadge3D() {
    const g = new THREE.Group();
    for (const [geo, mat, z] of getAdminBadge3DParts()) {
        const m = new THREE.Mesh(geo, mat);
        m.position.z = z;
        m.raycast = () => {};
        m.castShadow = false;
        g.add(m);
    }
    g.userData.isAdminBadge = true;
    return g;
}

function setModelAdminBadge(model, on) {
    const ud = model && model.userData;
    if (!ud || !ud.torso) return;
    if (on === 2 && !ud.modBadge) {
        const b = (ud.modBadge = buildModBadge3D()),
            q = ud.torso.geometry.parameters;
        b.position.set(q.width * 0.24, q.height * 0.14, q.depth / 2 + 0.002);
        ud.torso.add(b);
    }
    if (ud.modBadge) ud.modBadge.visible = on === 2;
    if (on === 2) on = false;
    if (on && !ud.adminBadge) {
        getAdminBadgeMaterial();
        const badge = buildAdminBadge3D();
        const p = ud.torso.geometry.parameters;

        badge.position.set(p.width * 0.24, p.height * 0.14, p.depth / 2 + 0.002);
        ud.torso.add(badge);
        ud.adminBadge = badge;
    }
    if (ud.adminBadge) ud.adminBadge.visible = !!on;
}

function isPlayerAdmin(id) {
    if (id === localPlayerId) return localIsAdmin;
    return !!((remoteMeta[id] && remoteMeta[id].ad) || (remoteAdminGhosts[id] && remoteAdminGhosts[id].ad));
}

function adminNameOf(id) {
    return (remoteMeta[id] && remoteMeta[id].name) || (remoteAdminGhosts[id] && remoteAdminGhosts[id].nm) || '管理者';
}
setModelAdminBadge(player, localBadgeOn());

function showAdminReveal(on, mod) {
    if (on && gate.on) {
        gate.reveal = () => {
            if (isStaff()) showAdminReveal(on, mod);
        };
        return;
    } // ロビーに出てから見せる
    getAdminBadgeMaterial();
    let el = document.getElementById('admin-reveal');
    if (!el) {
        el = document.createElement('div');
        el.id = 'admin-reveal';
        el.innerHTML = '<img alt=""><div class="ar-title"></div><div class="ar-sub"></div>';
        document.body.appendChild(el);
    }
    el.classList.toggle('mod', !!mod);
    el.querySelector('img').src = mod ? modIconUrl() : adminBadgeDataUrl;
    el.querySelector('.ar-title').textContent = mod ? 'MODERATOR' : on ? 'ADMIN AUTHORIZED' : 'ADMIN REVOKED';
    el.querySelector('.ar-sub').textContent = mod
        ? 'モデレーターとして認証されました'
        : on
          ? '管理者として認証されました'
          : '管理者の権限を返上しました';
    el.classList.toggle('off', !on);
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(el._hideT);
    el._hideT = setTimeout(() => el.classList.remove('show'), 3200);
}
