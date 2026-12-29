const WEAPON_DAMAGE = {
    glock: { body: 12, head: 15 },
    sniper: { body: 50, head: 150 },
    shotgun: { body: 12.5, head: 80 / 6 },
    ar: { body: 14, head: 17 },
    burst: { body: 16, head: 22 },
    dmr: { body: 30, head: 40 }, // DMR.damageBody / damageHead と同じ
    knife: { body: KNIFE_CONFIG.damageBody, head: KNIFE_CONFIG.damageHead },
    sickle: { body: SICKLE_CONFIG.damageBody, head: SICKLE_CONFIG.damageHead },
    candycane: { body: SICKLE_CONFIG.damageBody, head: SICKLE_CONFIG.damageHead },
    katana: { body: KATANA_CONFIG.damageBody, head: KATANA_CONFIG.damageHead },
    fist: { body: FIST_CONFIG.damageBody, head: FIST_CONFIG.damageHead },

    flaregun: { body: 20, head: 20 },

    rpg: { body: 100, head: 100 },

    revolver: { body: 29, head: 39 },

    wildcat: { body: 8, head: 12 }, // 0.06秒ごとなので、近距離で毎秒 133.3 / 200

    crossbow: { body: 45, head: 75 },

    uzi: { body: 8, head: 10 },
    epistol: { body: 1.85, head: 1.952 },
    dagger: { body: 20, head: 37.5 },
    gunblade: { body: 35, head: 50 },
    gunbladeShot: { body: 45, head: 55 },
    chainsaw: { body: 60, head: 60 },

    launcher: { body: 80, head: 80 },

    trowel: { body: 45, head: 45 },
    jumppad: { body: 0, head: 0 },
    cooler: { body: 0, head: 0 },
    exogun: { body: 9, head: 15 },
    erifle: { body: 15, head: 20 },
    orbital: { body: 120, head: 120 },
    lance: { body: 15, head: 15 },
    lanceThrow: { body: 25, head: 50 },
};

const GLOCK_FALLOFF = {
    start: 22,
    end: 40,
    minDamage: 3,
};

const AR_FALLOFF = {
    start: 5,
    end: 25,
    minDamage: 3,
};

const REVOLVER_FALLOFF = {
    start: 8,
    end: 25,
    minBody: 7,
    minHead: 9,
};

const WILDCAT_FALLOFF = {
    start: 3.4,
    end: 15,
    minBody: 1.5,
    minHead: 2,
};

const UZI_FALLOFF = {
    start: 3.4,
    end: 25,
    minBody: 2,
    minHead: 2,
};

function computeWeaponDamage(weaponKind, part, distance) {
    const wd = WEAPON_DAMAGE[weaponKind];
    const base = part === 'head' ? wd.head : wd.body;

    const far = CHT[weaponKind] && CHT[weaponKind].far;
    if (far && typeof distance === 'number') {
        const m = part === 'head' ? far.head : far.body,
            t = Math.max(0, Math.min(1, (distance - far.start) / (far.end - far.start)));
        return Math.round((base - (base - m) * t) * 10) / 10;
    }
    if (weaponKind === 'revolver' || weaponKind === 'wildcat' || weaponKind === 'uzi' || weaponKind === 'dmr') {
        if (typeof distance !== 'number') return base;
        const rf =
            weaponKind === 'wildcat'
                ? WILDCAT_FALLOFF
                : weaponKind === 'uzi'
                  ? UZI_FALLOFF
                  : weaponKind === 'dmr'
                    ? DMR_FALLOFF
                    : REVOLVER_FALLOFF;
        const minD = part === 'head' ? rf.minHead : rf.minBody;
        if (distance <= rf.start) return base;
        if (distance >= rf.end) return minD;
        const rt = (distance - rf.start) / (rf.end - rf.start);

        const v = base - (base - minD) * rt;
        return Math.max(minD, Math.round(v * 10) / 10);
    }

    if (weaponKind !== 'glock' && weaponKind !== 'ar' && weaponKind !== 'burst') return base;
    if (typeof distance !== 'number') return base;
    const f = weaponKind === 'ar' ? AR_FALLOFF : weaponKind === 'burst' ? BURST_FALLOFF : GLOCK_FALLOFF;
    if (distance <= f.start) return base;
    if (distance >= f.end) return f.minDamage;
    const t = (distance - f.start) / (f.end - f.start);
    const falloffValue = base - (base - f.minDamage) * t;
    return Math.max(f.minDamage, Math.round(falloffValue));
}

const WEAPON_DISPLAY_NAME = {
    glock: 'ハンドガン',
    crossbow: 'リーコンクロスボウ',
    flaregun: 'フレアガン',
    revolver: 'リボルバー',
    wildcat: 'ワイルドキャット',
    uzi: 'Uzi',
    epistol: 'エネルギーピストル',
    dagger: 'ダガー',
    gunblade: 'ガンブレード',
    gunbladeShot: 'ガンブレード',
    briefcase: 'ブリーフケース',
    chainsaw: 'チェーンソー',
    launcher: 'グレネードランチャー',
    sniper: 'スナイパーライフル',
    shotgun: 'ショットガン',
    ar: 'アサルトライフル',
    burst: 'バーストライフル',
    dmr: 'DMR-34',
    knife: 'ナイフ',
    sickle: '鎌',
    candycane: 'キャンディケイン',
    katana: 'カタナ',
    shield: '暴動シールド',
    fist: '拳',
    grenade: 'グレネード',
    molotov: 'モロトフ',
    smoke: 'スモークグレネード',
    flash: 'フラッシュグレネード',
    satchel: 'サッチェルチャージ',
    warhorn: '戦争の笛',
    medkit: 'メディキット',
    grappler: 'グラップラー',
    cooler: 'クーラーフリーズ',
    jumppad: 'ジャンプパッド',
    trowel: 'トロウル',
    exogun: 'エクソガン',
    erifle: 'エネルギーライフル',
    hmg: 'ヘビーマシンガン',
    orbital: '軌道爆撃砲',
    warpstone: 'ワープストーン',
    lance: 'ランス',
    rpg: 'RPG-7',
    fall: '落下',
    train: '電車',
};
