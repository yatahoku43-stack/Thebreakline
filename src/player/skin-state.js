const SKIN_PRESENCE_MAX = { head: SKINS.head.length - 1, torso: SKINS.torso.length - 1, shoes: SKINS.shoes.length - 1 };
function skinClamp(s) {
    s = s || {};
    const c = (v, mx) => {
        v = v | 0;
        return v < 0 || v > mx ? 0 : v;
    };
    return {
        head: c(s.head, SKIN_PRESENCE_MAX.head),
        torso: c(s.torso, SKIN_PRESENCE_MAX.torso),
        shoes: c(s.shoes, SKIN_PRESENCE_MAX.shoes),
    };
}

function skinPack(s) {
    s = skinClamp(s);
    return s.head | ((s.torso & 31) << 5) | (s.shoes << 10) | ((s.torso >> 5) << 15);
} // 胴は32着を超えたので、上の2ビット(15・16)も使う

function skinUnpack(n) {
    n = n | 0;
    return skinClamp({ head: n & 31, torso: ((n >> 5) & 31) | (((n >> 15) & 3) << 5), shoes: (n >> 10) & 31 });
}

function skinToCode(s) {
    s = skinClamp(s);
    const p = (v) => String(v).padStart(2, '0');
    return 'SKIN-' + p(s.head) + '-' + p(s.torso) + '-' + p(s.shoes);
}

function skinFromCode(str) {
    const m = /^\s*SKIN-(\d{1,2})-(\d{1,2})-(\d{1,2})\s*$/i.exec(String(str || ''));
    if (!m) return null;
    const s = { head: +m[1], torso: +m[2], shoes: +m[3] };
    if (s.head > SKIN_PRESENCE_MAX.head || s.torso > SKIN_PRESENCE_MAX.torso || s.shoes > SKIN_PRESENCE_MAX.shoes)
        return null;
    return s;
}
let skinChoice = (() => {
    try {
        const v = JSON.parse(localStorage.getItem(SKIN_STORAGE_KEY) || 'null');
        return skinClamp(v);
    } catch (e) {
        return skinClamp(null);
    }
})();

function localSkinPack() {
    return skinPack(skinChoice);
}

function skinEnsureSlots(model) {
    const u = model.userData;
    if (u.skin) return u.skin;
    const D = u.skinDims;
    const mkSlot = (parent, x, y, z) => {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        parent.add(g);
        return g;
    };
    const sk = {
        pack: -1,
        head: mkSlot(u.upperBody, 0, D.headY, 0),
        torso: mkSlot(u.upperBody, 0, D.torsoY, 0),
        shoes: [mkSlot(u.legKnees[0], 0, -D.lowerLegLen, 0), mkSlot(u.legKnees[1], 0, -D.lowerLegLen, 0)],
        mats: [],
    };
    sk.head.scale.setScalar(BODY.headK);
    for (const g of sk.shoes) g.scale.set(BODY.shoeK, 1, BODY.shoeK); // 頭と靴のスキンは、昔の大きさ(頭の半径0.40)で作ってある
    u.firstPersonHiddenParts.push(sk.head, sk.torso);
    u.skin = sk;
    return sk;
}

function skinClearGroup(g, sk) {
    while (g.children.length) {
        const c = g.children[0];
        g.remove(c);
        c.traverse((o) => {
            if (o.geometry) o.geometry.dispose();
        });
    }
}

function applySkinToModel(model, pack) {
    if (!model || !model.userData || !model.userData.skinDims) return;
    pack = pack | 0;
    const sk = skinEnsureSlots(model);
    if (sk.pack === pack) return;
    sk.pack = pack;
    const s = skinUnpack(pack),
        D = model.userData.skinDims;
    sk.mats.forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
    });
    sk.mats = [];
    const mk = (color, o) => {
        const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0.1 }, o || {}));
        sk.mats.push(m);
        return m;
    };
    const fill = (slotG, def, side) => {
        skinClearGroup(slotG);
        if (!def || !def.build) return;
        const g = def.build(D, mk, side);
        if (g.userData && g.userData.mats) g.userData.mats.forEach((m) => sk.mats.push(m));
        slotG.add(g);
    };
    fill(sk.head, SKINS.head[s.head]);
    fill(sk.torso, SKINS.torso[s.torso]);
    fill(sk.shoes[0], SKINS.shoes[s.shoes], -1);
    fill(sk.shoes[1], SKINS.shoes[s.shoes], 1);
}

function setSkinChoice(slot, idx) {
    if (SKIN_SLOT_IDS.indexOf(slot) < 0) return;
    const next = Object.assign({}, skinChoice);
    next[slot] = idx;
    skinChoice = skinClamp(next);
    skinSaveAndApply();
}

function setSkinAll(s) {
    skinChoice = skinClamp(s);
    skinSaveAndApply();
}

function skinSaveAndApply() {
    try {
        localStorage.setItem(SKIN_STORAGE_KEY, JSON.stringify(skinChoice));
    } catch (e) {}
    applySkinToModel(player, localSkinPack());
    if (skinShop.mannequin) applySkinToModel(skinShop.mannequin, localSkinPack());
    if (typeof publishPresenceMeta === 'function') publishPresenceMeta();
    skinRenderPanel();
    skinRenderSettings();
    if (typeof vw !== 'undefined' && vw.on) vwCareer();
}
applySkinToModel(player, localSkinPack());
