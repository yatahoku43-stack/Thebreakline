function buildBriefcaseMini(key) {
    let obj = null;
    {
        const reg = WEAPON_REGISTRY[key];
        if (reg && reg.buildModel) obj = reg.buildModel();
    }
    if (!obj) return null;
    const lay = new THREE.Group();
    lay.add(obj);
    const box = new THREE.Box3();
    const measure = () => {
        lay.updateMatrixWorld(true);
        box.makeEmpty();
        lay.traverse((o) => {
            if (o.isMesh && o.geometry) {
                if (o.geometry.userData.wltParts) {
                    wltBox(box, o);
                    return;
                }
                if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
                box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
            }
        });
        return box.getSize(new THREE.Vector3());
    };
    const fitK = (size) =>
        Math.min(
            BC_POCKET.w / Math.max(size.x, 1e-4),
            BC_POCKET.h / Math.max(size.y, 1e-4),
            BC_POCKET.d / Math.max(size.z, 1e-4)
        );

    const H = Math.PI / 2;
    let best = null;
    for (const r of [
        [0, 0, 0],
        [H, 0, 0],
        [0, H, 0],
        [0, 0, H],
        [H, H, 0],
        [H, 0, H],
    ]) {
        lay.rotation.set(r[0], r[1], r[2]);
        const k0 = fitK(measure());
        if (!best || k0 > best.k + 1e-6) best = { k: k0, r };
    }
    lay.rotation.set(best.r[0], best.r[1], best.r[2]);
    const k = best.k;
    const mini = new THREE.Group();
    mini.add(lay);
    lay.scale.setScalar(k);

    mini.updateMatrixWorld(true);
    box.makeEmpty();
    mini.traverse((o) => {
        if (o.isMesh && o.geometry) {
            if (o.geometry.userData.wltParts) wltBox(box, o);
            else box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
        }
    });
    const c = box.getCenter(new THREE.Vector3());
    lay.position.set(-c.x, -box.min.y, -c.z);
    mini.traverse((o) => {
        o.raycast = () => {};
        if (o.isMesh) {
            o.castShadow = false;
            o.receiveShadow = false;
        }
        if (o.isSprite) o.visible = false;
    });
    mini.userData.isBriefcaseMini = true;
    mini.userData.weaponKey = key;
    return mini;
}

function setBriefcaseTrays(model, items, used) {
    const gd = model && model.userData;
    if (!gd || !gd.minis) return;
    for (let i = 0; i < 2; i++) {
        const key = items ? items[i] : null;
        const want = key && !(used && used[i]) ? key : null;
        if (gd.trayItems[i] === want && (!want || gd.minis[i])) continue;
        if (gd.minis[i] && gd.minis[i].parent === gd.kitGroup) gd.kitGroup.remove(gd.minis[i]);
        gd.minis[i] = null;
        gd.trayItems[i] = want;
        if (!want) continue;
        const mini = buildBriefcaseMini(want);
        if (!mini) {
            gd.trayItems[i] = null;
            continue;
        }
        mini.position.set((i === 0 ? 1 : -1) * BC_POCKET.x, BC.baseH - BC_POCKET.sink, BC_POCKET.z);
        gd.kitGroup.add(mini);
        gd.minis[i] = mini;
    }
}
const heldBriefcaseModel = buildBriefcaseModel();
function isBriefcaseHeldNow() {
    return isHolding('briefcase');
}

const BRIEFCASE_OPEN_STEPS = [
    { dur: 0.12, main: 'present', off: 'lid_grab', start: 'bcLatch' },
    { dur: 0.16, off: 'lid_open', lid: 1.35, ease: 'out' },
    { dur: 0.14, off: 'bandage_grab' },
    { dur: 0.06, end: 'bcTake' },
    { dur: 0.22, off: 'bandage_up', start: 'lidSlam' },
    { dur: 0.28, main: 'bc_stow', end: 'hideKit' },
];

const BRIEFCASE_REMOTE_STEPS = BRIEFCASE_OPEN_STEPS.concat([{ dur: 0.4 }]);

MEDKIT_HAND_POSES.bc_stow = Object.assign({}, MEDKIT_HAND_POSES.stow, {
    shoulderYaw: MEDKIT_HAND_POSES.stow.shoulderYaw + BC_STOW_YAW_EXTRA,
});

const BRIEFCASE_DUMP_STEPS = [
    { dur: 0.12, main: 'present', off: 'lid_grab', start: 'bcLatch' },
    { dur: 0.16, off: 'lid_open', lid: 1.35, ease: 'out' },
    { dur: 0.16, start: 'bcDump' },
    { dur: 0.2, off: null, start: 'lidSlam' },
    { dur: 0.25, main: null, grip: 1 },
];

const BRIEFCASE_SWAP_STEPS = [
    { dur: 0.12, main: 'present', off: 'lid_grab', start: 'bcLatch' },
    { dur: 0.16, off: 'lid_open', lid: 1.35, ease: 'out' },
    { dur: 0.14, off: 'bandage_grab' },
    { dur: BRIEFCASE_SWAP_TIME, start: 'bcSwap' },
    { dur: 0.2, off: null, start: 'lidSlam' },
    { dur: 0.25, main: null, grip: 1 },
];

MEDKIT_EVENTS.bcDump = (st, gd, mesh) => {
    playMechanicalPlaceSound();
    if (!gd || !gd.minis) return;
    const fwd = new THREE.Vector3(0, 0, 1);
    if (mesh) fwd.applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
    for (let i = 0; i < 2; i++) {
        const mini = gd.minis[i];
        if (!mini) continue;
        scene.attach(mini);
        const side = new THREE.Vector3(-fwd.z, 0, fwd.x).multiplyScalar(
            (i === 0 ? 1 : -1) * (0.6 + Math.random() * 0.5)
        );
        const vel = fwd
            .clone()
            .multiplyScalar(1.6 + Math.random() * 0.8)
            .add(side)
            .setY(1.8 + Math.random() * 0.6);
        const spin = new THREE.Vector3(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4);
        briefcaseDrops.push({ obj: mini, vel, spin, life: 10, rest: false });
        gd.minis[i] = null;
        gd.trayItems[i] = null;
    }
    if (mesh === player) briefcaseEmptied();
};

MEDKIT_EVENTS.bcSwap = (st, gd, mesh) => {
    gunAudio.playMechanicalSnap(false);
    if (!gd || !gd.minis) return;
    const m0 = gd.minis[0],
        m1 = gd.minis[1];
    gd.minis = [m1, m0];
    gd.trayItems = [gd.trayItems[1], gd.trayItems[0]];
    for (let i = 0; i < 2; i++) {
        const m = gd.minis[i];
        if (!m) continue;
        m.userData.swapFrom = m.position.clone();
        m.userData.swapTo = new THREE.Vector3((i === 0 ? 1 : -1) * BC_POCKET.x, BC.baseH - BC_POCKET.sink, BC_POCKET.z);
        m.userData.swapT = 0;
    }
    gd.swapping = true;
    if (mesh === player) {
        briefcaseState.items = [briefcaseState.items[1], briefcaseState.items[0]];
        updateAmmoUI();
    }
};

function stepBriefcaseSwap(gd, delta) {
    if (!gd || !gd.swapping) return;
    let busy = false;
    for (const m of gd.minis) {
        if (!m || !m.userData.swapTo) continue;
        m.userData.swapT = Math.min(1, m.userData.swapT + delta / BRIEFCASE_SWAP_TIME);
        const u = m.userData.swapT,
            e = u * u * (3 - 2 * u);
        m.position.lerpVectors(m.userData.swapFrom, m.userData.swapTo, e);
        m.position.y += Math.sin(Math.PI * u) * BRIEFCASE_SWAP_LIFT;
        if (u >= 1) {
            m.position.copy(m.userData.swapTo);
            m.userData.swapTo = null;
        } else busy = true;
    }
    if (!busy) gd.swapping = false;
}

const briefcaseDrops = [];
function updateBriefcaseDrops(delta) {
    for (let i = briefcaseDrops.length - 1; i >= 0; i--) {
        const d = briefcaseDrops[i],
            o = d.obj;
        d.life -= delta;
        if (d.life <= 0 || !o.parent) {
            if (o.parent) o.parent.remove(o);
            o.traverse((q) => {
                if (q.geometry) q.geometry.dispose();
            });
            briefcaseDrops.splice(i, 1);
            continue;
        }
        if (d.life < 1) o.scale.multiplyScalar(Math.max(0.9, 1 - delta * 3));
        if (d.rest) continue;
        d.vel.y -= 9.8 * delta;
        o.position.addScaledVector(d.vel, delta);
        o.rotation.x += d.spin.x * delta;
        o.rotation.y += d.spin.y * delta;
        o.rotation.z += d.spin.z * delta;
        const floor = groundHeightAt(o.position.x, o.position.z, o.position.y + 0.3);
        if (o.position.y <= floor + 0.02 && d.vel.y < 0) {
            o.position.y = floor + 0.02;
            if (Math.abs(d.vel.y) > 1.2) {
                d.vel.y *= -0.3;
                d.vel.x *= 0.5;
                d.vel.z *= 0.5;
                d.spin.multiplyScalar(0.4);
            } else d.rest = true;
        }
    }
}

function briefcaseEmptied() {
    briefcaseState.used = [true, true];
    const noMore = briefcaseState.refills >= BRIEFCASE.maxRefills;
    briefcaseState.cooldownLeft = briefcaseState.cooldownTotal = noMore ? 0 : BRIEFCASE.refillCooldown;
    updateAmmoUI();
}
MEDKIT_EVENTS.bcLatch = (st) => {
    st.lidMode = 'hand';
    gunAudio.playMechanicalSnap(true);
};

MEDKIT_EVENTS.bcTake = (st, gd, mesh) => {
    gunAudio.playMechanicalSnap(false);
    const mini = gd && gd.minis ? gd.minis[st.bcSlot] : null;
    if (!mini || !mesh || !mesh.userData.gunAttachPoints) return;
    dropBriefcaseCarry(mesh);
    mesh.userData.gunAttachPoints[HAND_IDX_RIGHT].attach(mini);
    gd.minis[st.bcSlot] = null;
    gd.trayItems[st.bcSlot] = null;
    mesh.userData.bcCarried = mini;
};

const BC_CARRY_POS = new THREE.Vector3(0, -0.07, 0.01);
function stepBriefcaseCarry(mesh, delta) {
    const c = mesh && mesh.userData.bcCarried;
    if (!c) return;

    c.position.lerp(BC_CARRY_POS, smoothK(delta, 16));
}

function dropBriefcaseCarry(mesh) {
    const c = mesh && mesh.userData && mesh.userData.bcCarried;
    if (!c) return;
    if (c.parent) c.parent.remove(c);
    mesh.userData.bcCarried = null;
}

const briefcaseAction = makeMedkitActionState();
const briefcaseState = {
    items: [null, null],
    used: [false, false],
    cooldownLeft: 0,
    cooldownTotal: 0,
    refills: 0,
    saved: null,
    satchel: null,
};

const BRIEFCASE_EXCLUDE = [
    'holoproj',
    'wallhack',
    'godmode',
    'lt_wallhack',
    'lt_godmode',
    'briefcase',
    'warhorn',
    'grappler',
    'cooler',
    'warpstone',
    'jumppad',
];
function briefcasePool() {
    const cat = LOADOUT_CATEGORIES.find((c) => c.id === 'utility');
    return cat ? cat.weapons.filter((k) => BRIEFCASE_EXCLUDE.indexOf(k) < 0) : [];
}

function refillBriefcase() {
    const pool = briefcasePool().slice();
    const pick = () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0] || null;
    briefcaseState.items = [pick(), pick()];
    briefcaseState.used = [false, false];
    briefcaseState.cooldownLeft = 0;
    briefcaseState.cooldownTotal = 0;
    setBriefcaseTrays(heldBriefcaseModel, briefcaseState.items, briefcaseState.used);
    if (typeof updateAmmoUI === 'function' && typeof isBriefcaseHeldNow === 'function' && isBriefcaseHeldNow())
        updateAmmoUI();
}
refillBriefcase();
function briefcaseNextSlot() {
    if (!briefcaseState.used[0]) return 0;
    if (!briefcaseState.used[1]) return 1;
    return -1;
}

function tryBriefcaseFire(fromQuick) {
    if (!isBriefcaseHeldNow() || briefcaseAction.active || (quickAction.active && !fromQuick)) return false;
    if (equipAnim.state !== 'idle' || pvp.isDown || duelFreezeMovement) return false;
    const slot = briefcaseNextSlot();
    if (briefcaseState.cooldownLeft > 0 || slot < 0 || !briefcaseState.items[slot]) {
        gunAudio.playDryClick();
        return false;
    }
    beginMedkitAction(briefcaseAction, 'briefcase');
    briefcaseAction.steps = BRIEFCASE_OPEN_STEPS;
    briefcaseAction.bcSlot = slot;
    briefcaseAction.bcMode = 'use';
    broadcastFireEvent('briefcase', { o: slot, a: briefcaseState.items.join(',') });
    updateAmmoUI();
    return true;
}

const briefcaseAdsPress = { active: false, t: 0, done: false };
function canBriefcaseAds() {
    return (
        isBriefcaseHeldNow() &&
        !briefcaseAction.active &&
        !quickAction.active &&
        equipAnim.state === 'idle' &&
        !pvp.isDown &&
        !duelFreezeMovement
    );
}

function pressBriefcaseAds() {
    if (!canBriefcaseAds()) return;
    briefcaseAdsPress.active = true;
    briefcaseAdsPress.t = 0;
    briefcaseAdsPress.done = false;
}

function releaseBriefcaseAds() {
    const p = briefcaseAdsPress;
    if (!p.active) return;
    p.active = false;
    if (!p.done) startBriefcaseAdsAction('dump');
}

function startBriefcaseAdsAction(mode) {
    if (!canBriefcaseAds()) return false;
    const bs = briefcaseState;

    const left = bs.used.filter((u) => !u).length;
    if ((mode === 'dump' && left === 0) || (mode === 'swap' && left < 2)) {
        gunAudio.playDryClick();
        return false;
    }
    beginMedkitAction(briefcaseAction, 'briefcase');
    briefcaseAction.steps = mode === 'dump' ? BRIEFCASE_DUMP_STEPS : BRIEFCASE_SWAP_STEPS;
    briefcaseAction.bcMode = mode;
    briefcaseAction.bcSlot = briefcaseNextSlot();
    broadcastFireEvent('briefcase', {
        m: mode === 'dump' ? 1 : 2,
        a: bs.items.join(','),
        u: (bs.used[0] ? 1 : 0) + (bs.used[1] ? 2 : 0),
    });
    updateAmmoUI();
    return true;
}

function briefcaseUseItem(slot) {
    const item = briefcaseState.items[slot];
    const utilSlot = LOADOUT_CATEGORIES.findIndex((c) => c.id === 'utility');
    if (!item || utilSlot < 0 || !HELD_WEAPON_MODELS[item]) return;
    briefcaseState.used[slot] = true;
    const both = briefcaseState.used[0] && briefcaseState.used[1];

    if (both) briefcaseEmptied();
    else briefcaseState.cooldownLeft = briefcaseState.cooldownTotal = BRIEFCASE.firstCooldown;
    setBriefcaseTrays(heldBriefcaseModel, briefcaseState.items, briefcaseState.used);

    briefcaseState.saved = { item, ammo: THROWABLE_CONFIG[item] ? throwableAmmo[item] : null };
    if (THROWABLE_CONFIG[item]) {
        throwableAmmo[item] = Math.max(1, throwableAmmo[item] || 0);
        throwAnim.cooldownLeft = 0;
    }
    if (item === 'grappler') grapple.cooldownLeft = 0;
    if (item === 'medkit') medkitState.cooldownLeft = 0;
    if (item === 'warhorn') warhornState.cooldownLeft = 0;
    HOTBAR_ITEMS[utilSlot] = item;
    resetDamagePopupStacks();

    const returnSlot = quickAction.active && quickAction.kind === 'utility' ? quickAction.returnSlot : utilSlot;
    quickAction.active = true;
    quickAction.kind = 'briefcase';
    quickAction.returnSlot = returnSlot;
    quickAction.stage = 'toAction';
    equipAnim.onDrawComplete = () => {
        const watch = fireBriefcaseItemAction(item);
        if (watch) {
            quickAction.stage = 'waitingAttack';
            quickActionWatchActive = watch;
        } else beginQuickReturn();
    };
    beginHolsterOrDrawTo(utilSlot, true);
    updateSlotBarUI();
    updateAmmoUI();
}

function fireBriefcaseItemAction(kind) {
    if (kind === 'satchel') {
        const id = satchelIdSeq;
        tryThrow(true);
        if (!throwAnim.active) return null;
        briefcaseState.satchel = { id, armedAt: 0, t: 0 };
        return () => throwAnim.active;
    }
    return fireQuickUtilityAction();
}

function restoreBriefcaseHotbar() {
    const sv = briefcaseState.saved;
    if (sv && sv.ammo !== null && sv.ammo !== undefined) throwableAmmo[sv.item] = sv.ammo;
    briefcaseState.saved = null;
    applyLoadoutToHotbar();
}

function detonateBriefcaseSatchel(id) {
    const pi = placedSatchels.findIndex((sc) => sc.satchelId === id && sc.ownerId === localPlayerId);
    if (pi < 0) return false;
    const sc = placedSatchels[pi];
    if (sc.host && sc.mesh.parent) sc.mesh.getWorldPosition(sc.pos);
    const pos = sc.pos.clone();
    if (sc.mesh.parent) sc.mesh.parent.remove(sc.mesh);
    placedSatchels.splice(pi, 1);
    detonateSatchelBatch([pos], true);
    renderSlotBarIcons();
    return true;
}

function updateBriefcase(delta) {
    const bs = briefcaseState;
    if (bs.cooldownLeft > 0) {
        bs.cooldownLeft = Math.max(0, bs.cooldownLeft - delta);
        if (bs.cooldownLeft === 0) {
            if (bs.used[0] && bs.used[1] && bs.refills < BRIEFCASE.maxRefills) {
                bs.refills++;
                refillBriefcase();
            }
            if (isBriefcaseHeldNow()) updateAmmoUI();
        }
    }

    if (bs.saved && !(quickAction.active && quickAction.kind === 'briefcase')) restoreBriefcaseHotbar();
    const st = briefcaseAction;
    if (st.active) {
        if (!isBriefcaseHeldNow() || pvp.isDown || equipAnim.state !== 'idle') finishMedkitAction(st, player);
        else if (!advanceMedkitAction(st, player, delta) && st.bcMode === 'use') briefcaseUseItem(st.bcSlot);
    }

    if (briefcaseAdsPress.active) {
        if (!isBriefcaseHeldNow()) briefcaseAdsPress.active = false;
        else {
            briefcaseAdsPress.t += delta;
            if (!briefcaseAdsPress.done && briefcaseAdsPress.t >= BRIEFCASE_ADS_HOLD) {
                briefcaseAdsPress.done = true;
                startBriefcaseAdsAction('swap');
            }
        }
    }
    stepBriefcaseSwap(heldBriefcaseModel.userData, delta);
    updateBriefcaseDrops(delta);

    if (isBriefcaseHeldNow() && bs.cooldownLeft > 0) {
        const sec = Math.ceil(bs.cooldownLeft);
        if (bs.uiSec !== sec) {
            bs.uiSec = sec;
            updateAmmoUI();
        }
    } else bs.uiSec = -1;

    if (bs.satchel) {
        const sa = bs.satchel;
        sa.t += delta;
        if (!sa.armedAt && placedSatchels.some((sc) => sc.satchelId === sa.id && sc.ownerId === localPlayerId))
            sa.armedAt = sa.t + BRIEFCASE.satchelFuse;
        if (sa.armedAt && sa.t >= sa.armedAt) {
            detonateBriefcaseSatchel(sa.id);
            bs.satchel = null;
        } else if (sa.t > 10) bs.satchel = null;
    }

    const bgd = heldBriefcaseModel.userData;
    for (let i = 0; i < 2; i++) {
        if (bs.items[i] && !bs.used[i] && !bgd.minis[i] && !(st.active && st.bcSlot === i)) {
            setBriefcaseTrays(heldBriefcaseModel, bs.items, bs.used);
            break;
        }
    }
    stepBriefcaseCarry(player, delta);
}

function resetBriefcaseLocal() {
    if (briefcaseAction.active) finishMedkitAction(briefcaseAction, player);
    briefcaseState.satchel = null;
    briefcaseState.refills = 0;
    refillBriefcase();
}

const BRIEFCASE_HOLD_YAW = 0.124;
const BRIEFCASE_AIM_POSE_CONFIG = Object.assign({}, MEDKIT_AIM_POSE_CONFIG, {
    shoulderYaw: MEDKIT_AIM_POSE_CONFIG.shoulderYaw + BRIEFCASE_HOLD_YAW,
    offShoulderYaw: MEDKIT_AIM_POSE_CONFIG.offShoulderYaw - BRIEFCASE_HOLD_YAW,
});
WEAPON_REGISTRY.briefcase = {
    key: 'briefcase',
    isRifle: false,
    buildModel: buildBriefcaseModel,
    scale: 1,
    refillAmmo: () => resetBriefcaseLocal(),
    armStretch: MEDKIT_ARM_STRETCH,
    drawPoseConfig: MEDKIT_DRAW_POSE_CONFIG,
    aimPoseConfig: BRIEFCASE_AIM_POSE_CONFIG,
};

function startRemoteBriefcase(entry, gunData, data) {
    if (!gunData || !gunData.isBriefcase) return;
    const st = entry.briefcaseAction || (entry.briefcaseAction = makeMedkitActionState());
    if (st.active) finishMedkitAction(st, entry.mesh);
    const items = String(data.a || '').split(',');
    beginMedkitAction(st, 'briefcase');
    if (data.m) {
        const u = data.u | 0;
        setBriefcaseTrays(entry.weaponModel, items, [!!(u & 1), !!(u & 2)]);
        st.steps = data.m === 1 ? BRIEFCASE_DUMP_STEPS : BRIEFCASE_SWAP_STEPS;
        st.bcMode = data.m === 1 ? 'dump' : 'swap';
        return;
    }
    const slot = data.o === 1 ? 1 : 0;
    setBriefcaseTrays(entry.weaponModel, items, [slot === 1, false]);
    st.steps = BRIEFCASE_REMOTE_STEPS;
    st.bcSlot = slot;
    st.bcMode = 'use';
}

function updateRemoteBriefcaseActions(delta) {
    for (const id in remotePlayers) {
        const entry = remotePlayers[id];
        if (!entry || !entry.briefcaseAction || !entry.briefcaseAction.active) continue;
        const model = entry.weaponModel;
        if (!model || !model.userData || !model.userData.isBriefcase || entry.weaponKey !== 'briefcase') {
            finishMedkitAction(entry.briefcaseAction, entry.mesh);
            continue;
        }
        advanceMedkitAction(entry.briefcaseAction, entry.mesh, delta);
        stepBriefcaseCarry(entry.mesh, delta);
        stepBriefcaseSwap(model.userData, delta);
    }
}
