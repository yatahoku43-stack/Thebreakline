// --- スキンショップの画面 ---
const skinShop = {
    built: false,
    x: 0,
    z: 0,
    group: null,
    mannequin: null,
    mannequinG: null,
    panelEl: null,
    promptEl: null,
    open: false,
    near: false,
    tab: 'head',
    t: 0,
};
function ensureSkinUi() {
    if (skinShop.panelEl) return;
    const p = document.createElement('div');
    p.id = 'skin-panel';
    p.innerHTML =
        '<div class="sp-head"><span class="sp-title">SKIN SHOP</span><span class="sp-sub">スキン — 全部無料・見た目だけ(性能は変わらない)</span></div>' +
        '<div class="sp-desc">選んだスキンは他のプレイヤーにも見える。頭・胴・靴を1つずつ着られる。</div>' +
        '<div class="sp-tabs">' +
        [
            ['head', '頭'],
            ['torso', '胴'],
            ['shoes', '靴'],
        ]
            .map((t) => '<button class="sp-tab" data-tab="' + t[0] + '">' + t[1] + '</button>')
            .join('') +
        '</div>' +
        '<div class="sp-cards"></div><button class="sp-close">閉じる</button>';
    const tap = (target, fn) => {
        target.addEventListener('click', (e) => {
            e.stopPropagation();
            fn(e);
        });
        target.addEventListener(
            'touchend',
            (e) => {
                e.preventDefault();
                e.stopPropagation();
                fn(e);
            },
            { passive: false }
        );
    };
    p.querySelectorAll('.sp-tab').forEach((b) =>
        tap(b, () => {
            skinShop.tab = b.dataset.tab;
            skinRenderPanel();
        })
    );
    tap(p.querySelector('.sp-close'), () => closeSkinPanel());
    ['mousedown', 'touchstart', 'pointerdown'].forEach((t) =>
        p.addEventListener(t, (e) => e.stopPropagation(), { passive: true })
    );
    document.body.appendChild(p);
    skinShop.panelEl = p;
    const pr = document.createElement('div');
    pr.id = 'skin-prompt';
    pr.innerHTML = '<b>E</b> スキンショップを開く';
    tap(pr, () => openSkinPanel());
    document.body.appendChild(pr);
    skinShop.promptEl = pr;
}
function skinRenderPanel() {
    const p = skinShop.panelEl;
    if (!p) return;
    p.querySelectorAll('.sp-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === skinShop.tab));
    const box = p.querySelector('.sp-cards'),
        top = box.dataset.tab === skinShop.tab ? box.scrollTop : 0;
    box.innerHTML = '';
    box.dataset.tab = skinShop.tab;
    const cur = skinChoice[skinShop.tab];
    SKINS[skinShop.tab].forEach((def, i) => {
        const b = document.createElement('button');
        b.className = 'sp-card' + (i === cur ? ' active' : '');
        b.innerHTML = '<span class="sp-ico">' + def.icon + '</span><b>' + def.name + '</b><i class="sp-tag">着用中</i>';
        const fire = (e) => {
            e.preventDefault();
            e.stopPropagation();
            setSkinChoice(skinShop.tab, i);
        };
        b.addEventListener('click', fire);
        box.appendChild(b);
    });
    box.scrollTop = top;
}
function openSkinPanel() {
    if (gameMode !== 'lobby') return;
    ensureSkinUi();
    skinShop.open = true;
    skinRenderPanel();
    skinShop.panelEl.classList.add('show');
    blExitLock();
}
function closeSkinPanel() {
    if (!skinShop.panelEl) return;
    skinShop.open = false;
    skinShop.panelEl.classList.remove('show');
}
window.addEventListener('keydown', (e) => {
    if (e.repeat || isChatTyping()) return;
    if (
        e.code === 'KeyE' &&
        gameMode === 'lobby' &&
        !skinShop.open &&
        skinShop.near &&
        !finUi.open &&
        !isLoadoutScreenOpen()
    ) {
        e.preventDefault();
        openSkinPanel();
    } else if (e.code === 'Escape' && skinShop.open) closeSkinPanel();
});

// --- 設定: スキンデータ(コード)の発行と読み込み ---
function skinRenderSettings() {
    const el = document.getElementById('settings-skin-code');
    if (el) el.textContent = skinToCode(skinChoice);
}
{
    const msg = (t) => {
        const m = document.getElementById('settings-skin-msg');
        if (m) m.textContent = t || '';
    };
    const copyBtn = document.getElementById('settings-skin-copy-btn');
    const loadBtn = document.getElementById('settings-skin-load-btn');
    const inp = document.getElementById('settings-skin-input');
    if (copyBtn)
        copyBtn.addEventListener('click', () => {
            const code = skinToCode(skinChoice);
            const done = () => msg('コピーした: ' + code);
            if (navigator.clipboard && navigator.clipboard.writeText)
                navigator.clipboard.writeText(code).then(done, () => msg(code));
            else msg(code);
        });
    if (loadBtn)
        loadBtn.addEventListener('click', () => {
            const s = skinFromCode(inp ? inp.value : '');
            if (!s) {
                msg('コードが違う(例: SKIN-01-02-03)');
                return;
            }
            setSkinAll(s);
            msg('読み込んだ');
            if (inp) inp.value = '';
        });
    skinRenderSettings();
}

// --- 屋台(3D) ---
function lobbyBuildSkinShop(cx, cz, cy, mirror) {
    if (skinShop.built) return;
    cy = cy || 0;
    skinShop.built = true;
    skinShop.x = cx;
    skinShop.z = cz;
    const g = new THREE.Group();
    g.position.set(cx, cy, cz);
    lobbyGroup.add(g);
    skinShop.group = g;
    const metal = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.45, metalness: 0.7 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x2a1c2a, roughness: 0.6, metalness: 0.2 });
    const neon = new THREE.MeshBasicMaterial({ color: 0xff5ad0 });
    const W = 4.6;
    const add = (geo, mat, x, y, z, nm) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        if (nm) m.userData.noMerge = true;
        g.add(m);
        return m;
    };
    add(new THREE.BoxGeometry(W, 1.05, 1.1), wood, 0, 0.525, 0);
    add(new THREE.BoxGeometry(W + 0.2, 0.08, 1.3), metal, 0, 1.09, 0);
    add(new THREE.BoxGeometry(W + 0.02, 0.05, 0.05), neon, 0, 0.9, -0.56, true);
    for (const sx of [-1, 1])
        for (const sz of [-1, 1])
            add(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8), metal, sx * (W / 2 + 0.05), 1.7, sz * 0.8);
    add(new THREE.BoxGeometry(W + 0.2, 3.2, 0.12), metal, 0, 1.7, 0.86);
    const strips = 12,
        sw = (W + 0.6) / strips;
    for (let i = 0; i < strips; i++) {
        const m = add(
            new THREE.BoxGeometry(sw, 0.06, 2.2),
            new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffffff : 0xff5ad0, roughness: 0.7 }),
            -W / 2 - 0.3 + sw * (i + 0.5),
            3.5,
            -0.0
        );
        m.rotation.x = 0.16;
    }
    const sign = skCanvasTex(1024, 256, (c, w, h) => {
        c.fillStyle = '#05060a';
        c.fillRect(0, 0, w, h);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.lineJoin = 'round';
        c.font = 'bold 140px Arial, sans-serif';
        c.strokeStyle = 'rgba(255,90,208,0.6)';
        c.lineWidth = 26;
        c.strokeText('SKIN SHOP', w / 2, h / 2);
        c.strokeStyle = '#ff5ad0';
        c.lineWidth = 9;
        c.strokeText('SKIN SHOP', w / 2, h / 2);
        c.fillStyle = '#ffe6f7';
        c.fillText('SKIN SHOP', w / 2, h / 2);
    });
    const sp = add(
        new THREE.PlaneGeometry(4.2, 1.05),
        new THREE.MeshBasicMaterial({ map: sign, toneMapped: false, fog: false }),
        0,
        4.35,
        -0.02,
        true
    );
    sp.rotation.y = Math.PI;
    sp.position.z = -0.9;
    sp.raycast = () => {};
    if (LOBBY_HANGAR) {
        sp.scale.setScalar(0.76);
        sp.position.x = -0.62;
        sp.position.y = 4.18;
    } // 右上の張り出しに刺さらない大きさと位置
    const sp2 = sp.clone();
    sp2.rotation.y = 0;
    sp2.position.z = 0.9;
    g.add(sp2);
    for (let i = 0; i < 5; i++) {
        const col = [0xff5ad0, 0x6fe6ff, 0xffd21a, 0x7dff9a, 0xff8a3a][i];
        add(
            new THREE.BoxGeometry(0.42, 0.42, 0.42),
            new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35 }),
            -1.7 + i * 0.85,
            1.36,
            0.0
        ).rotation.set(0.3 + i * 0.2, i * 0.7, 0.2);
    }
    lobbyColliders.push({
        minX: cx - W / 2 - 0.1,
        maxX: cx + W / 2 + 0.1,
        minY: cy,
        maxY: cy + 1.3,
        minZ: cz - 0.7,
        maxZ: cz + 0.7,
    });
    const dx = mirror ? -4.6 : 4.6; // 回るマネキンの台は屋台の横(mirrorで反対側)
    add(new THREE.CylinderGeometry(1.1, 1.2, 0.14, 32), metal, dx, 0.07, -0.6);
    add(new THREE.TorusGeometry(1.0, 0.035, 8, 48), neon, dx, 0.15, -0.6, true).rotation.x = Math.PI / 2;
    skinShop.mannequinG = new THREE.Group();
    skinShop.mannequinG.position.set(cx + dx, cy + 0.14, cz - 0.6);
    scene.add(skinShop.mannequinG);
    const m = createPlayerModel(DEFAULT_PLAYER_MODEL_CONFIG, 0xdfe4ee);
    m.traverse((o) => {
        o.raycast = () => {};
    });
    skinShop.mannequinG.add(m);
    skinShop.mannequin = m;
    applySkinToModel(m, localSkinPack());
    lobbyColliders.push({
        minX: cx + dx - 1.2,
        maxX: cx + dx + 1.2,
        minY: cy,
        maxY: cy + 0.3,
        minZ: cz - 1.8,
        maxZ: cz + 0.6,
    });
}
function updateSkinShop(delta) {
    const lobby = gameMode === 'lobby';
    if (lobby && !skinShop.built) {
        // 新ロビー: ダイヤ部屋のマネキン(ロープの奥)の手前。屋台の背中をマネキン側に向ける
        if (LOBBY_HANGAR) lobbyBuildSkinShop(11.6, 19.6, 0, true);
        else if (NEW_LOBBY) {
            if (lobbyHF.ready) lobbyBuildSkinShop(nlX(37), nlZ(-8.5), lobbyHFFloor(nlX(37), nlZ(-8.5)), true);
        } else if (finHolo.built) lobbyBuildSkinShop(finHolo.x, SKIN_SHOP_Z);
    }
    if (skinShop.mannequinG) skinShop.mannequinG.visible = lobby;
    if (!lobby || !skinShop.built) {
        skinShop.near = false;
        if (skinShop.promptEl) skinShop.promptEl.style.display = 'none';
        if (skinShop.open) closeSkinPanel();
        return;
    }
    const dx = player.position.x - skinShop.x,
        dz = player.position.z - skinShop.z;
    const d2 = dx * dx + dz * dz;
    skinShop.near = d2 < 5.2 * 5.2;
    ensureSkinUi();
    skinShop.promptEl.style.display =
        skinShop.near && !skinShop.open && !finUi.open && !isLoadoutScreenOpen() ? 'block' : 'none';
    if (skinShop.open && d2 > 12 * 12 && !vw.on) closeSkinPanel();
    if (skinShop.mannequinG && d2 < 45 * 45) {
        skinShop.t += delta;
        skinShop.mannequinG.rotation.y = skinShop.t * 0.7;
    }
}
