const ADMIN_ONLY_WEAPONS = {};
const XG_KEY = 'breakline_gift_candycane_v1'; // ツリーのプレゼントをもらった印
function xgHas() {
    return accLs(XG_KEY) === '1';
}
function weaponVisibleToMe(w) {
    return (
        (!ADMIN_ONLY_WEAPONS[w] || localIsAdmin) && (w !== 'candycane' || xgHas()) && (!isCheatWeapon(w) || chtMine(w))
    );
}
const WEAPON_RARITY = {
    epistol: 'prime',
    launcher: 'prime',
    medkit: 'prime',
    warpstone: 'prime',
    exogun: 'prime',
    erifle: 'prime',
    orbital: 'contraband',
    lance: 'prime',
    trowel: 'prime',
    hmg: 'prime',
    grappler: 'contraband',
    crossbow: 'contraband',
    briefcase: 'contraband',
    candycane: 'xmas',
};

// ===== チート武器(cht*)とチートランブル =====
//   2組ある。同じ形・同じ動きで、色と強さだけが違う:
//     赤(レアリティ 'cheat')      … 管理者だけ。開催していなくても使える。ミニ管理者は赤のバンハンマーだけ
//     ライム(レアリティ 'lime')   … みんな用の弱めた版(名前は赤と同じ。キーは 'lt_' + 赤のキー)。チートランブルの試合中と、開催中の射撃場・ロビーで使える。管理者はいつでも
//   ランク戦で使えるのは本物の管理者だけ。点数はふつうに動く。使ってよいかは chtMine(自分)と chtMayUse(相手から当たりが届いた時)の2か所で決める
//   開催は管理者パネルで切り替える(共通の置き場の CHT_PATH)。武器の本体・動き・当たりは、下の方の「チート武器」にまとめてある
const CHT_NAMES = {
    eyelaser: 'レーザーアイ',
    minigun: 'ミニガン',
    flamer: '火炎放射器',
    redpistol: '即死ピストル',
    aimbot: 'エイムボット',
    banhammer: 'バンハンマー',
    glitchblade: 'グリッチブレード',
    wallhack: 'ウォールハック',
    godmode: 'ゴッドモード',
};
const CHT_WEAPONS = {
    primary: ['eyelaser', 'minigun', 'flamer'],
    secondary: ['redpistol', 'aimbot'],
    melee: ['banhammer', 'glitchblade'],
    utility: ['wallhack', 'godmode'],
};
for (const c in CHT_WEAPONS) CHT_WEAPONS[c] = CHT_WEAPONS[c].concat(CHT_WEAPONS[c].map((k) => 'lt_' + k));
const CHT_FULL = Object.keys(CHT_NAMES),
    CHT_LITE = CHT_FULL.map((k) => 'lt_' + k);
// 赤いバンハンマーの仲間。見た目と動きは同じで、当たった人への処分だけが違う(ライム版 は無い。ミニ管理者は使えない)
const CHT_HAM = ['ipbanhammer', 'kickhammer'],
    CHT_ADM = ['holoproj'],
    CHT_LIST = CHT_FULL.concat(CHT_LITE, CHT_HAM, CHT_ADM); // CHT_ADM: 本物の管理者だけの道具(ホロプロジェクタ)
CHT_WEAPONS.melee.splice(1, 0, ...CHT_HAM);
CHT_WEAPONS.utility.splice(2, 0, ...CHT_ADM);
WEAPON_RARITY.holoproj = 'cheat';
WEAPON_DISPLAY_NAME.holoproj = 'ホロプロジェクタ';
WEAPON_RARITY.ipbanhammer = WEAPON_RARITY.kickhammer = 'cheat';
WEAPON_DISPLAY_NAME.ipbanhammer = 'IP BANハンマー';
WEAPON_DISPLAY_NAME.kickhammer = 'キックハンマー';
for (const k of CHT_FULL) {
    WEAPON_RARITY[k] = 'cheat';
    WEAPON_DISPLAY_NAME[k] = CHT_NAMES[k];
    WEAPON_RARITY['lt_' + k] = 'lime';
    WEAPON_DISPLAY_NAME['lt_' + k] = CHT_NAMES[k];
}
// --- 武器投票の候補。投票の間だけ、射撃場とボット戦で使える(本物の管理者はいつでも)。対人の試合では使えない
const VT_NAMES = { kar98k: 'Kar98k', nailgun: 'ネイルガン', boomerang: 'ブーメラン' };
const VT_WEAPONS = { primary: ['kar98k'], secondary: ['nailgun'], melee: [], utility: ['boomerang'] };
const VT_LIST = Object.keys(VT_NAMES),
    VT_KIT = ['hmg'].concat(VT_LIST.slice(1)); // hmg は投票から正式な武器になった(作りは同じ仕組みのまま)
for (const c in VT_WEAPONS) CHT_WEAPONS[c] = CHT_WEAPONS[c].concat(VT_WEAPONS[c]);
for (const k of VT_LIST) {
    WEAPON_RARITY[k] = 'vote';
    WEAPON_DISPLAY_NAME[k] = VT_NAMES[k];
}
var wv = { on: false, res: '', r: '', mine: '', c: null, ref: null, t: 0, last: 0, msg: '', told: '' };
function isVoteWeapon(w) {
    return WEAPON_RARITY[w] === 'vote';
}
function vtRule(ad, mini) {
    return (wv.on || (!!ad && !mini)) && (!duel.active || botMatch.active);
}
var chtEv = { on: false, ref: null, t: 0, last: 0, msg: '', told: false };
var chtLo = { ok: -1, normal: null, pick: {} }; // 普通の武器の組み合わせと、チート武器の選択(別々に覚える)
const CHT_PICK_KEY = 'breakline_cheat_pick_v1';
function isLiteCheat(w) {
    return WEAPON_RARITY[w] === 'lime';
}
function isCheatWeapon(w) {
    const r = WEAPON_RARITY[w];
    return r === 'cheat' || r === 'lime' || r === 'vote';
} // 使える所が決まっている武器(普通の装備とは別に覚える)
function chtBase(w) {
    return isLiteCheat(w) ? w.slice(3) : CHT_HAM.includes(w) ? 'banhammer' : w;
} // 形と動きの名前
function isCheatMode(mode) {
    return mode === 'ch1v1' || mode === 'ch2v2';
}
function chtOpen() {
    return duel.active ? isCheatMode(duel.mode) : !!(chtEv && chtEv.on);
} // みんなが ライム版 を使える所か
function chtRule(w, ad, mini) {
    // ad:管理者か(ミニも含む) mini:ミニ管理者か
    if (!isCheatWeapon(w)) return true; // 同じ仕組みで動く、普通の武器(ヘビーマシンガン)
    if (isVoteWeapon(w)) return vtRule(ad, mini);
    if (duel.active && duel.mode === RANK_MODE) return !!ad && !mini; // ランク戦は本物の管理者だけ(点数もふつうに動く)
    if (isLiteCheat(w)) return chtOpen() || (ad && !mini);
    return !!ad && (!mini || w === 'banhammer');
}
function chtMine(w) {
    return chtRule(w, localIsAdmin, localMini);
}
function chtMayUse(id, w) {
    if (id === localPlayerId) return chtMine(w);
    const m = remoteMeta[id];
    return chtRule(w, !!(m && m.ad), !!(m && m.mi));
} // ad は、サーバーのルールが本物かどうかを確かめている

// ===== 武器を眺める(画面右上の虫眼鏡ボタン。PCは T キー) =====
// 眺める動きがある武器の一覧。on=眺めている途中か、stop=やめる。start がある武器は自分で始める。無い武器は、毎フレームの更新が inspTake() を見て始める
const KEY_INSPECT = 't';
const INSP_OF = {
    warhorn: { on: () => warhornInspectAnim.active, stop: () => cancelWarHornInspect() },
    fist: { on: () => fistInspectAnim.active, stop: () => cancelFistInspect() },
    shotgun: {
        on: () => shotgunAction.active && shotgunAction.kind === 'inspect',
        stop: () => abortLocalShotgunAction(),
    },
    revolver: { on: () => revolverInspectAnim.active, stop: () => cancelRevolverInspect() },
};
const insp = { until: 0, ui: '' };
function inspKey() {
    const k = currentHotbarSlot >= 0 ? HOTBAR_ITEMS[currentHotbarSlot] : null;
    return k && INSP_OF[k] && player.userData.heldGun ? k : null;
}
function inspBusy() {
    return (
        lbaNo() ||
        equipAnim.state !== 'idle' ||
        quickAction.active ||
        state.adsActive ||
        state.isRunning ||
        state.sliding ||
        pvp.isDown ||
        duelFreezeMovement ||
        !state.onGround
    );
}
function inspPress() {
    // もう一度押すと、やめる
    const k = inspKey();
    if (!k || isLoadoutScreenOpen()) return;
    const o = INSP_OF[k];
    if (o.on()) {
        insp.until = 0;
        o.stop();
        return;
    }
    if (inspBusy()) return;
    if (o.start) o.start();
    else insp.until = performance.now() + 250;
}
function inspTake() {
    if (performance.now() > insp.until) return false;
    insp.until = 0;
    return true;
}
function updateInspBtn() {
    const k = inspKey(),
        s = !k || pvp.isDown ? '' : INSP_OF[k].on() ? 'on' : inspBusy() ? 'dim' : 'ok';
    if (s === insp.ui) return;
    insp.ui = s;
    const b = document.getElementById('inspect-btn');
    if (!b) return;
    b.style.display = s ? 'flex' : 'none';
    b.classList.toggle('active', s === 'on');
    b.classList.toggle('dim', s === 'dim');
}

function mergeSimpleGeometries(geos) {
    const names = ['position', 'normal', 'uv'].filter((n) => geos.every((g) => g.attributes[n]));
    const out = new THREE.BufferGeometry();
    for (const n of names) {
        const size = geos[0].attributes[n].itemSize;
        const arr = new Float32Array(geos.reduce((t, g) => t + g.attributes[n].count * size, 0));
        let o = 0;
        for (const g of geos) {
            arr.set(g.attributes[n].array, o);
            o += g.attributes[n].array.length;
        }
        out.setAttribute(n, new THREE.BufferAttribute(arr, size));
    }
    out.computeBoundingSphere();
    return out;
}
var _dummyLimbGeo = null;
function buildDummyTarget() {
    const group = new THREE.Group();

    const bodyColor = 0xc9302a;
    const skinMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.5 });
    const limbMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.5 });
    const standMat = new THREE.MeshStandardMaterial({ color: 0x4a4e53, roughness: 0.7, metalness: 0.2 });

    const headRadius = BODY.headR;
    const headY = BODY.headY;
    const headBottomY = headY - headRadius;

    const torsoWidth = BODY.tw;
    const torsoHeight = BODY.th;
    const torsoDepth = BODY.td;
    const torsoY = headBottomY - 0.02 - torsoHeight / 2;
    const hipY = torsoY - torsoHeight / 2;

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 20, 16), skinMat);
    headMesh.position.y = headY;
    headMesh.castShadow = true;
    group.add(headMesh);

    const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(torsoWidth, torsoHeight, torsoDepth), skinMat);
    torsoMesh.position.y = torsoY;
    torsoMesh.castShadow = true;
    group.add(torsoMesh);

    const upperLegLen = hipY * 0.52;
    const lowerLegLen = hipY - upperLegLen;
    [-1, 1].forEach((side) => {
        const upperLeg = new THREE.Mesh(new THREE.CylinderGeometry(BODY.ul[0], BODY.ul[1], upperLegLen, 6), limbMat);
        upperLeg.position.set(side * BODY.legX, hipY - upperLegLen / 2, 0);
        upperLeg.castShadow = true;
        group.add(upperLeg);

        const lowerLeg = new THREE.Mesh(new THREE.CylinderGeometry(BODY.ll[0], BODY.ll[1], lowerLegLen, 6), limbMat);
        lowerLeg.position.set(side * BODY.legX, hipY - upperLegLen - lowerLegLen / 2, 0);
        lowerLeg.castShadow = true;
        group.add(lowerLeg);
    });

    const shoulderY = torsoY + torsoHeight * 0.35;
    const armLength = torsoHeight * 1.35;
    const upperArmLen = armLength * 0.5;
    const lowerArmLen = (armLength - upperArmLen) * 0.86;
    const wristLen = (armLength - upperArmLen) * 0.14;
    [-1, 1].forEach((side) => {
        const shoulderX = side * BODY.shX;
        const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(BODY.ua[0], BODY.ua[1], upperArmLen, 6), limbMat);
        upperArm.position.set(shoulderX, shoulderY - upperArmLen / 2, 0);
        upperArm.castShadow = true;
        group.add(upperArm);
        const joint = new THREE.Mesh(new THREE.SphereGeometry(BODY.joint, 10, 8), limbMat);
        joint.position.set(shoulderX, shoulderY, 0);
        group.add(joint);

        const lowerArm = new THREE.Mesh(new THREE.CylinderGeometry(BODY.la[0], BODY.la[1], lowerArmLen, 6), limbMat);
        lowerArm.position.set(shoulderX, shoulderY - upperArmLen - lowerArmLen / 2, 0);
        lowerArm.castShadow = true;
        group.add(lowerArm);

        const wristY = shoulderY - upperArmLen - lowerArmLen - wristLen / 2;
        const wristMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(BODY.wr[0], BODY.wr[1], Math.max(0.001, wristLen), 6),
            limbMat
        );
        wristMesh.position.set(shoulderX, wristY, 0);
        wristMesh.castShadow = true;
        group.add(wristMesh);

        const hand = new THREE.Mesh(new THREE.BoxGeometry(BODY.hand[0], BODY.hand[1], BODY.hand[2]), skinMat);
        hand.position.set(shoulderX, wristY - wristLen / 2 - 0.045, 0);
        hand.castShadow = true;
        group.add(hand);
    });

    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 20), standMat);
    stand.position.y = 0.04;
    stand.receiveShadow = true;

    {
        const limbs = group.children.filter((c) => c.material === limbMat);
        if (!_dummyLimbGeo) {
            const parts = limbs.map((c) => {
                c.updateMatrix();
                const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
                g.applyMatrix4(c.matrix);
                return g;
            });
            _dummyLimbGeo = mergeSimpleGeometries(parts);
            for (const g of parts) g.dispose();
        }
        for (const c of limbs) {
            group.remove(c);
            c.geometry.dispose();
        }
        const limbMesh = new THREE.Mesh(_dummyLimbGeo, limbMat);
        limbMesh.castShadow = true;
        group.add(limbMesh);
    }
    const figureKids = group.children.slice();
    group.add(stand);

    applyPlasticFinish(group);

    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const headHit = new THREE.Mesh(new THREE.SphereGeometry(headRadius * BODY.out, 12, 10), hitMat);
    headHit.position.y = headY;
    headHit.userData.hitPart = 'head';
    group.add(headHit);

    const bodyHit = new THREE.Mesh(
        new THREE.BoxGeometry(torsoWidth * BODY.outT, torsoHeight * 2.1 * 1.05, torsoDepth * 1.3),
        hitMat
    );
    bodyHit.position.y = torsoY + torsoHeight * 0.3;
    bodyHit.userData.hitPart = 'body';
    group.add(bodyHit);

    group.userData = {
        isDummy: true,
        health: DUMMY_MAX_HEALTH,
        maxHealth: DUMMY_MAX_HEALTH,
        headMesh,
        torsoMesh,
        headHit,
        bodyHit,
        figureKids,
        respawnTimer: 0,
    };
    headHit.userData.dummyRoot = group;
    bodyHit.userData.dummyRoot = group;

    return group;
}

function spawnDummyTarget(x, z, yawRad, opts) {
    const o = opts || {};
    const dummy = buildDummyTarget();
    dummy.position.set(x, o.y || 0, z);
    dummy.rotation.y = yawRad || 0;
    if (o.isDps) {
        dummy.userData.isDpsDummy = true;
        dummy.userData.health = Infinity;
        dummy.userData.maxHealth = Infinity;
        dummy.userData.dpsTotal = 0;
        dummy.userData.dpsHits = [];
    }

    arenaGroup.add(dummy);
    dummyTargets.push(dummy);
    dummyHitMeshes.push(dummy.userData.headHit, dummy.userData.bodyHit);
    if (o.isDps) spawnDpsLabel(dummy);

    if (o.move) {
        dummy.userData.move = Object.assign({ phase: 0 }, o.move, { base: o.move.ax === 'z' ? z : x });
        rangeMovingDummies.push(dummy);
    }
    return dummy;
}
