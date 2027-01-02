const DEFAULT_LOADOUT = { primary: 'ar', secondary: 'glock', melee: 'fist', utility: 'grenade' };

const WEAPON_CATEGORY_OF = {};
for (const cat of LOADOUT_CATEGORIES) {
    for (const w of cat.weapons) WEAPON_CATEGORY_OF[w] = cat.id;
}

const LOADOUT_STORAGE_KEY = 'breakline_loadout_v1';

function sanitizeLoadout(raw) {
    const out = {};
    for (const cat of LOADOUT_CATEGORIES) {
        const v = raw && typeof raw === 'object' ? raw[cat.id] : null;
        if (v && cat.weapons.includes(v) && weaponVisibleToMe(v)) out[cat.id] = v;
        else
            out[cat.id] = cat.weapons.includes(DEFAULT_LOADOUT[cat.id])
                ? DEFAULT_LOADOUT[cat.id]
                : cat.weapons[0] || null;
    }
    return out;
}

function loadSavedLoadout() {
    try {
        const s = localStorage.getItem(LOADOUT_STORAGE_KEY);
        if (s) return sanitizeLoadout(JSON.parse(s));
    } catch (e) {}
    return sanitizeLoadout(null);
}

function saveLoadout() {
    try {
        localStorage.setItem(LOADOUT_STORAGE_KEY, JSON.stringify(chtSaveLoadout()));
    } catch (e) {}
}

let currentLoadout = loadSavedLoadout();

const HOTBAR_ITEMS = [null, null, null, null];
function applyLoadoutToHotbar() {
    LOADOUT_CATEGORIES.forEach((cat, i) => {
        HOTBAR_ITEMS[i] = currentLoadout[cat.id] || null;
    });
}
applyLoadoutToHotbar();
let currentHotbarSlot = -1;
