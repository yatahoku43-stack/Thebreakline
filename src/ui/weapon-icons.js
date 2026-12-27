const WEAPON_SLOT_ICONS = {
    medkit: '<path d="M14 18 Q14 12 20 12 H44 Q50 12 50 18 V34 Q50 48 32 56 Q14 48 14 34 Z" fill="currentColor" /><path d="M11 30 Q11 50 32 59 Q53 50 53 30" fill="none" stroke="currentColor" stroke-width="2.4" opacity="0.55" /><rect x="27" y="12" width="10" height="42" fill="#e0453f" /><path d="M29 22 H35 V27 H40 V33 H35 V38 H29 V33 H24 V27 H29 Z" fill="#f4f4f4" />',

    grappler:
        '<rect x="10" y="30" width="26" height="12" rx="2" fill="currentColor" transform="rotate(-30 23 36)" /><rect x="12" y="40" width="7" height="14" rx="1.5" fill="currentColor" transform="rotate(-30 23 36)" /><circle cx="42" cy="22" r="5" fill="currentColor" /><path d="M42 22 Q52 20 56 10 M42 22 Q44 12 36 6 M42 22 Q50 30 58 30 M42 22 Q34 18 30 12" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" />',
    orbital:
        '<path d="M10 54 L46 12" stroke="currentColor" stroke-width="6" stroke-linecap="round" /><rect x="24" y="34" width="9" height="9" fill="currentColor" /><path d="M47 12 L52 28 L46 44" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 3" /><rect x="40" y="44" width="14" height="14" fill="currentColor" />',
    erifle: '<path d="M6 34 L20 26 L50 22 L58 26 L56 32 L22 38 Z" fill="currentColor" /><path d="M24 28 L48 25" stroke="#46f3ff" stroke-width="3" stroke-linecap="round" /><path d="M50 18 L60 17 L60 21 L51 22 Z M52 28 L60 28 L60 32 L53 32 Z" fill="currentColor" /><path d="M14 36 L12 48 L20 48 L22 37" fill="currentColor" /><path d="M24 38 Q26 46 34 44 L34 37" fill="none" stroke="currentColor" stroke-width="2.6" /><circle cx="16" cy="30" r="3.4" fill="none" stroke="#46f3ff" stroke-width="1.8" />',
    exogun: '<path d="M10 26 L26 20 L40 24 L40 38 L28 42 L24 54 L14 54 L16 40 L10 36 Z" fill="currentColor" /><path d="M40 26 L54 22 L56 40 L40 36 Z" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" /><circle cx="30" cy="31" r="4.5" fill="none" stroke="currentColor" stroke-width="2" /><path d="M46 14 L50 10 M46 14 L52 14" stroke="currentColor" stroke-width="3" stroke-linecap="round" />',
    cooler: '<rect x="14" y="18" width="26" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="3" /><rect x="19" y="27" width="16" height="9" fill="currentColor" /><path d="M40 20 L50 18 L56 22 L56 34 L50 38 L40 36 Z" fill="currentColor" /><rect x="14" y="38" width="7" height="16" fill="currentColor" /><rect x="32" y="38" width="7" height="14" fill="currentColor" /><path d="M22 23 l4 3 -4 3 M28 23 l4 3 -4 3" fill="none" stroke="currentColor" stroke-width="2" />',
    lance: '<path d="M8 56 L40 24" stroke="currentColor" stroke-width="4" stroke-linecap="round" /><path d="M38 20 L56 8 L46 28 L42 24 Z" fill="currentColor" /><path d="M36 22 L33 18 M42 28 L46 31" stroke="currentColor" stroke-width="3" stroke-linecap="round" /><circle cx="8" cy="56" r="3" fill="currentColor" />',
    trowel: '<path d="M40 6 L54 10 L47 34 L32 40 L24 30 Z" fill="currentColor" /><path d="M26 38 Q22 40 20 44" fill="none" stroke="currentColor" stroke-width="3" /><path d="M20 42 L26 46 L12 60 L6 56 Z" fill="currentColor" opacity="0.85" />',
    jumppad:
        '<path d="M6 46 L32 34 L58 46 L32 58 Z" fill="currentColor" /><path d="M32 6 L46 22 L37 22 L37 36 L27 36 L27 22 L18 22 Z" fill="currentColor" />',
    warpstone:
        '<path d="M18 22 L34 12 L50 20 L52 40 L38 54 L20 50 L12 36 Z" fill="currentColor" /><path d="M18 22 L30 30 L34 12 M30 30 L52 40 M30 30 L20 50" fill="none" stroke="rgba(0,0,0,0.35)" stroke-width="2" />',

    crossbow:
        '<path d="M10 22 Q22 10 32 16 Q42 10 54 22" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" /><circle cx="10" cy="22" r="3.2" fill="currentColor" /><circle cx="54" cy="22" r="3.2" fill="currentColor" /><path d="M10 22 L32 38 L54 22" fill="none" stroke="currentColor" stroke-width="1.4" opacity="0.8" /><rect x="29" y="12" width="6" height="42" rx="1.5" fill="currentColor" /><rect x="24" y="24" width="16" height="6" rx="2" fill="currentColor" opacity="0.8" /><rect x="30" y="54" width="8" height="8" rx="1.5" fill="currentColor" transform="rotate(-15 34 58)" /><path d="M32 4 L28 12 L36 12 Z" fill="currentColor" />',

    shield: '<path d="M18 6 H46 Q50 6 50 10 V40 Q50 52 32 58 Q14 52 14 40 V10 Q14 6 18 6 Z" fill="currentColor" /><rect x="22" y="14" width="20" height="11" rx="2" fill="rgba(0,0,0,0.55)" /><path d="M22 31 H42 M22 37 H42" stroke="rgba(0,0,0,0.35)" stroke-width="3" stroke-linecap="round" />',

    warhorn:
        '<path d="M10 46 C10 30 24 14 48 10 C46 22 42 34 32 42 C24 48 15 50 10 46 Z" fill="currentColor" /><path d="M9 40 L17 48 L12 53 L5 45 Z" fill="currentColor" opacity="0.75" /><path d="M18 38 C24 44 30 46 36 45" fill="none" stroke="rgba(0,0,0,0.35)" stroke-width="2" /><path d="M14 47 Q22 58 34 52" fill="none" stroke="currentColor" stroke-width="2.2" opacity="0.65" /><path d="M50 16 Q56 20 55 27" fill="none" stroke="currentColor" stroke-width="2.4" opacity="0.8" /><path d="M54 9 Q63 16 61 28" fill="none" stroke="currentColor" stroke-width="2.4" opacity="0.5" />',

    flaregun:
        '<path d="M18 22 L52 22 Q56 22 56 26 L56 38 Q56 42 52 42 L18 42 Q14 42 14 38 L14 26 Q14 22 18 22 Z" fill="currentColor" /><circle cx="52" cy="32" r="7" fill="rgba(0,0,0,0.4)" /><path d="M14 34 L26 34 L22 56 L8 56 Z" fill="currentColor" /><path d="M18 42 Q18 50 26 50" fill="none" stroke="currentColor" stroke-width="2.6" /><circle cx="18" cy="32" r="2.6" fill="rgba(0,0,0,0.45)" /><path d="M52 18 Q58 12 54 6 Q53 11 49 10 Q52 14 52 18 Z" fill="#ff8a1f" /><path d="M42 16 Q45 12 43 8 Q42 12 40 12 Q42 14 42 16 Z" fill="#ffe07a" />',

    revolver:
        '<path d="M6 25 L40 25 L40 21 L44 21 L44 25 L46 25 L46 31 L6 31 Z" fill="currentColor" /><path d="M8 31 L40 31 L40 35 L8 35 Z" fill="currentColor" opacity="0.8" /><rect x="6" y="22" width="34" height="2" fill="rgba(0,0,0,0.4)" /><circle cx="52" cy="29" r="10" fill="currentColor" /><path d="M46 24 H58 M46 34 H58" stroke="rgba(0,0,0,0.45)" stroke-width="2.4" /><path d="M58 20 L62 20 L62 26 L58 26 Z" fill="currentColor" /><path d="M48 38 L60 38 L58 56 L48 56 Z" fill="#8a5a2b" /><path d="M42 38 Q42 46 50 46" fill="none" stroke="currentColor" stroke-width="2.4" />',

    chainsaw:
        '<path d="M26 26 L56 26 Q62 26 62 32 Q62 38 56 38 L26 38 Z" fill="currentColor" opacity="0.8" /><path d="M28 23 L31 26 M34 23 L37 26 M40 23 L43 26 M46 23 L49 26 M52 23 L55 26 M28 41 L31 38 M34 41 L37 38 M40 41 L43 38 M46 41 L49 38 M52 41 L55 38" stroke="currentColor" stroke-width="2" /><path d="M6 24 L28 24 L28 44 L6 44 Z" fill="#f07818" /><path d="M10 24 L10 16 L24 16 L24 24" fill="none" stroke="currentColor" stroke-width="3" /><path d="M6 34 L2 34 L2 46 L10 46" fill="none" stroke="currentColor" stroke-width="3" />',

    epistol:
        '<path d="M8 16 L40 16 L44 20 L44 27 L8 27 Z" fill="currentColor" opacity="0.55" /><path d="M16 30 L52 30 L56 34 L56 42 L16 42 Z" fill="currentColor" /><path d="M20 33 H48" stroke="rgba(255,255,255,0.8)" stroke-width="2.4" stroke-linecap="round" /><path d="M20 42 L30 42 L26 56 L16 56 Z" fill="currentColor" /><path d="M30 42 Q30 52 40 50 L40 46" fill="none" stroke="currentColor" stroke-width="2.4" /><circle cx="34" cy="38" r="3.2" fill="none" stroke="#46f3ff" stroke-width="1.8" />',

    briefcase:
        '<rect x="20" y="12" width="24" height="8" rx="3" fill="none" stroke="currentColor" stroke-width="4" /><rect x="6" y="20" width="52" height="34" rx="5" fill="currentColor" /><path d="M6 34 H58" stroke="rgba(0,0,0,0.45)" stroke-width="2" /><rect x="14" y="30" width="7" height="8" rx="1" fill="rgba(0,0,0,0.45)" /><rect x="43" y="30" width="7" height="8" rx="1" fill="rgba(0,0,0,0.45)" />',

    gunblade:
        '<path d="M8 30 L44 30 L56 14 L46 12 L10 18 Z" fill="currentColor" /><path d="M12 34 L42 34 L42 38 L12 38 Z" fill="currentColor" opacity="0.75" /><path d="M40 32 L52 32 L52 42 L40 42 Z" fill="currentColor" opacity="0.9" /><path d="M46 42 L53 42 L56 56 L49 57 Z" fill="currentColor" /><path d="M14 22 L44 20" stroke="rgba(0,0,0,0.35)" stroke-width="2" />',

    dagger: '<path d="M14 6 L22 26 L18 30 L12 26 Z" fill="currentColor" /><path d="M13 30 L20 32 L16 46 L10 44 Z" fill="currentColor" opacity="0.85" /><path d="M42 12 L48 32 L44 36 L38 32 Z" fill="currentColor" opacity="0.7" /><path d="M39 36 L46 38 L42 52 L36 50 Z" fill="currentColor" opacity="0.6" /><path d="M16 12 L19 25 M44 18 L46 31" stroke="rgba(0,0,0,0.5)" stroke-width="1.6" />',
    uzi: '<path d="M18 20 L50 20 L50 32 L18 32 Z" fill="currentColor" /><path d="M22 23 H44 M22 27 H42" stroke="rgba(0,0,0,0.45)" stroke-width="2" stroke-linecap="round" /><path d="M20 16 L25 16 L25 20 L20 20 Z M44 15 L48 15 L48 20 L44 20 Z" fill="currentColor" opacity="0.85" /><path d="M50 23 L60 23 L60 29 L50 29 Z" fill="currentColor" opacity="0.85" /><path d="M29 32 L41 32 L39 46 L27 46 Z" fill="currentColor" /><path d="M29 46 L37 46 L36 60 L28 60 Z" fill="currentColor" opacity="0.75" />',
    wildcat:
        '<path d="M4 26 L16 26 L16 34 L4 34 Z" fill="currentColor" opacity="0.85" /><path d="M16 22 L50 22 L50 36 L16 36 Z" fill="currentColor" /><path d="M20 26 H40 M20 31 H36" stroke="rgba(0,0,0,0.45)" stroke-width="2.4" stroke-linecap="round" /><path d="M22 18 L28 18 L28 22 L22 22 Z" fill="currentColor" opacity="0.8" /><path d="M50 26 L60 26 L60 33 L50 33 Z" fill="currentColor" opacity="0.8" /><path d="M42 36 L44 36 L47 52 L30 52 L33 36 Z" fill="currentColor" /><path d="M31 44 H46 M30 48 H47" stroke="rgba(0,0,0,0.4)" stroke-width="2.6" /><path d="M38 36 L40 36 L41 56 L36 56 Z" fill="currentColor" opacity="0.9" />',
    sniper: '<path d="M4 32 L10 27 L10 37 L4 37 Z" fill="currentColor" /><path d="M9 30 L46 30 L46 26 L60 26 L60 32 L46 32 L46 34 L9 34 Z" fill="currentColor" /><path d="M22 26 L34 26 L34 17 L38 17 L38 26 L38 26" fill="none" stroke="currentColor" stroke-width="2.4" /><path d="M27 34 L23 46 L31 46 L32 34 Z" fill="currentColor" />',
    glock: '<path d="M8 26 L44 26 L44 20 L58 20 L58 30 L44 30 L44 34 L8 34 Z" fill="currentColor" /><path d="M12 34 L22 34 L18 52 L8 52 Z" fill="currentColor" /><circle cx="27" cy="38" r="5" fill="none" stroke="currentColor" stroke-width="2" />',
    launcher:
        '<path d="M26 18 L50 18 L56 22 L56 34 L50 38 L26 38 L22 34 L22 22 Z" fill="currentColor" /><path d="M54 21 L62 21 L62 35 L54 35 Z" fill="currentColor" opacity="0.8" /><path d="M8 24 L22 24 L22 32 L10 34 Z" fill="currentColor" opacity="0.85" /><path d="M24 38 L31 38 L28 52 L21 52 Z M44 38 L51 38 L50 50 L43 50 Z" fill="currentColor" /><circle cx="33" cy="28" r="3" fill="rgba(0,0,0,0.45)" /><circle cx="43" cy="28" r="3" fill="rgba(0,0,0,0.45)" />',
    rpg: '<path d="M4 30 L40 30 L40 36 L4 36 Z" fill="currentColor" /><path d="M2 27 L9 29 L9 37 L2 39 Z" fill="currentColor" /><path d="M40 29 Q46 24 60 30 L60 36 Q46 42 40 37 Z" fill="#4f8a36" /><path d="M14 36 L20 36 L18 48 L12 48 Z" fill="currentColor" opacity="0.85" /><path d="M28 36 L33 36 L32 46 L27 46 Z" fill="currentColor" opacity="0.85" /><path d="M34 24 L36 24 L36 30 L34 30 Z" fill="currentColor" />',
    shotgun:
        '<path d="M10 27 L54 27 L58 25 L58 33 L54 33 L10 33 Z" fill="currentColor" /><path d="M16 29 L26 29 L26 25 L16 25 Z" fill="currentColor" opacity="0.7" /><path d="M4 40 L14 40 L18 33 L10 33 Z" fill="currentColor" /><path d="M6 46 L16 46 L14 40 L8 40 Z" fill="currentColor" />',

    dmr: '<path d="M2 30 L10 27 L22 27 L22 35 L10 37 Z" fill="currentColor" opacity="0.8" /><path d="M22 27 L44 27 L44 35 L22 35 Z" fill="currentColor" /><path d="M25 27 L25 22 L40 22 L40 27 L37 27 L37 24 L28 24 L28 27 Z" fill="currentColor" opacity="0.9" /><path d="M44 29.5 L62 29.5 L62 32.5 L44 32.5 Z" fill="currentColor" opacity="0.85" /><path d="M58 28 L62 28 L62 34 L58 34 Z" fill="currentColor" /><path d="M28 35 L34 35 L33 46 L27 46 Z" fill="currentColor" /><path d="M16 36 L21 36 L20 45 L15 45 Z" fill="currentColor" />',
    burst: '<path d="M4 26 L10 26 L10 36 L4 36 Z" fill="currentColor" opacity="0.8" /><path d="M10 25 L30 25 L30 36 L10 36 Z" fill="currentColor" /><path d="M13 25 L13 19 L27 19 L27 25 L24 25 L24 22 L16 22 L16 25 Z" fill="currentColor" opacity="0.85" /><path d="M30 24 L46 24 L46 35 L30 35 Z" fill="currentColor" /><path d="M42 24 L42 16 L46 16 L46 24 Z M43 18 L43 22 L45 22 L45 18 Z" fill="currentColor" fill-rule="evenodd" /><path d="M46 27 L55 27 L55 32 L46 32 Z" fill="currentColor" opacity="0.85" /><path d="M55 25.5 L60 25.5 L60 33.5 L55 33.5 Z" fill="currentColor" /><path d="M12 36 L18 36 L19 43 L13 43 Z" fill="currentColor" /><path d="M22 36 L29 36 Q31 44 35 50 L28 52 Q24 45 22 36 Z" fill="currentColor" /><circle cx="30.5" cy="20" r="1.8" fill="#8fa6d0" /><circle cx="34.5" cy="20" r="1.8" fill="#8fa6d0" /><circle cx="38.5" cy="20" r="1.8" fill="#8fa6d0" />',
    ar: '<path d="M6 28 L52 28 L52 24 L58 24 L58 32 L52 32 L52 34 L6 34 Z" fill="currentColor" /><path d="M6 26 L14 26 L14 36 L6 36 Z" fill="currentColor" opacity="0.75" /><path d="M12 34 L20 34 L22 50 L14 50 Z" fill="currentColor" /><path d="M30 34 L36 34 L34 46 L28 46 Z" fill="currentColor" />',

    katana: '<path d="M8 44 L20 44 L20 49 L8 49 Z" fill="currentColor" opacity="0.8" /><path d="M20 40 L26 40 L26 53 L20 53 Z" fill="currentColor" /><path d="M26 42 C36 42 48 34 58 18 C58 26 52 38 40 46 C35 49 29 49 26 48 Z" fill="currentColor" /><path d="M30 44 C40 42 50 33 56 22" stroke="rgba(0,0,0,0.35)" stroke-width="1.6" fill="none" />',
    knife: '<path d="M6 30 L22 30 L22 36 L6 36 Z" fill="currentColor" opacity="0.8" /><path d="M22 26 L26 26 L26 40 L22 40 Z" fill="currentColor" /><path d="M26 29 L50 29 L60 34 L50 39 L26 39 Z" fill="currentColor" /><path d="M28 33 L50 33" stroke="rgba(0,0,0,0.35)" stroke-width="1.5" />',

    fist: '<path d="M14 22 Q14 16 20 16 H42 Q50 16 50 24 V40 Q50 50 40 50 H22 Q14 50 14 42 Z" fill="currentColor" /><path d="M18 28 H46 M18 36 H46" stroke="rgba(0,0,0,0.4)" stroke-width="2.6" stroke-linecap="round" /><path d="M20 22 V28 M28 22 V28 M36 22 V28 M44 22 V28" stroke="rgba(0,0,0,0.3)" stroke-width="2.2" stroke-linecap="round" /><path d="M12 30 Q6 32 7 39 Q8 45 15 45" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" /><path d="M22 50 H40 Q44 50 44 54 V58 H18 V54 Q18 50 22 50 Z" fill="currentColor" opacity="0.7" />',

    candycane:
        '<path d="M20 60 L36 24 C40 12 54 14 52 26" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" />',
    sickle: '<path d="M8 52 L30 34 L34 38 L12 56 Z" fill="currentColor" opacity="0.85" /><path d="M30 34 L34 30 L38 32 L34 38 Z" fill="currentColor" /><path d="M36 30 C40 20 50 12 60 10 C56 18 54 26 46 32 C42 35 38 34 36 30 Z" fill="currentColor" /><path d="M42 16 C46 20 47 25 45 29" stroke="rgba(0,0,0,0.35)" stroke-width="1.6" fill="none" />',

    grenade:
        '<ellipse cx="30" cy="37" rx="15" ry="17" fill="currentColor" /><rect x="25" y="16" width="10" height="7" rx="1.5" fill="currentColor" /><path d="M35 18 L50 14 L52 19 L37 23 Z" fill="currentColor" /><circle cx="20" cy="18" r="5" fill="none" stroke="currentColor" stroke-width="2.4" /><path d="M18 32 L42 32 M16 40 L44 40 M20 47 L40 47 M30 22 L30 52" stroke="rgba(0,0,0,0.45)" stroke-width="1.6" fill="none" />',

    molotov:
        '<path d="M24 30 L40 30 L44 36 L44 54 Q44 58 40 58 L24 58 Q20 58 20 54 L20 36 Z" fill="currentColor" /><rect x="28" y="20" width="8" height="11" fill="currentColor" /><path d="M30 20 L31 13 L34 13 L34 20 Z" fill="currentColor" opacity="0.7" /><path d="M32 3 Q40 9 36 14 Q35 11 32 12 Q29 11 28 14 Q24 9 32 3 Z" fill="#ff8a1f" /><path d="M32 8 Q35 11 33 13 Q31 12 32 8 Z" fill="#ffe07a" /><path d="M24 42 L40 42 M24 49 L40 49" stroke="rgba(0,0,0,0.35)" stroke-width="1.5" fill="none" />',

    smoke: '<rect x="16" y="24" width="28" height="34" rx="2" fill="currentColor" /><rect x="16" y="30" width="28" height="5" fill="rgba(0,0,0,0.35)" /><rect x="16" y="47" width="28" height="5" fill="rgba(0,0,0,0.35)" /><path d="M22 24 L22 17 L38 17 L38 24 Z" fill="currentColor" opacity="0.85" /><rect x="26" y="10" width="8" height="8" rx="1" fill="currentColor" /><circle cx="14" cy="16" r="5" fill="none" stroke="currentColor" stroke-width="2.4" /><path d="M30 8 Q34 2 40 4 Q42 8 38 10 Q40 14 36 16 Q34 11 30 8 Z" fill="currentColor" opacity="0.55" /><path d="M46 6 Q52 10 50 16 Q54 20 50 26" fill="none" stroke="currentColor" stroke-width="2.2" opacity="0.5" />',

    flash: '<rect x="18" y="24" width="24" height="34" rx="2" fill="currentColor" /><rect x="18" y="29" width="24" height="4" fill="rgba(0,0,0,0.3)" /><circle cx="23" cy="40" r="1.8" fill="rgba(0,0,0,0.55)" /><circle cx="30" cy="40" r="1.8" fill="rgba(0,0,0,0.55)" /><circle cx="37" cy="40" r="1.8" fill="rgba(0,0,0,0.55)" /><circle cx="23" cy="49" r="1.8" fill="rgba(0,0,0,0.55)" /><circle cx="30" cy="49" r="1.8" fill="rgba(0,0,0,0.55)" /><circle cx="37" cy="49" r="1.8" fill="rgba(0,0,0,0.55)" /><path d="M23 24 L23 17 L37 17 L37 24 Z" fill="currentColor" opacity="0.85" /><circle cx="15" cy="16" r="5" fill="none" stroke="currentColor" stroke-width="2.4" /><path d="M48 6 L46 14 M56 12 L48 17 M58 24 L49 22" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />',

    satchel:
        '<rect x="14" y="20" width="36" height="30" rx="4" fill="currentColor" /><path d="M14 22 L50 46" stroke="rgba(0,0,0,0.4)" stroke-width="4" stroke-linecap="round" /><path d="M14 46 L50 22" stroke="rgba(0,0,0,0.4)" stroke-width="4" stroke-linecap="round" /><rect x="24" y="10" width="6" height="11" rx="2" fill="currentColor" /><rect x="34" y="10" width="6" height="11" rx="2" fill="currentColor" /><path d="M22 18 Q30 8 38 16" fill="none" stroke="currentColor" stroke-width="2.2" opacity="0.8" /><path d="M26 20 Q34 26 42 18" fill="none" stroke="#e0b62c" stroke-width="2.2" opacity="0.85" /><circle cx="32" cy="35" r="4.5" fill="#ff3b3b" />',
};
function weaponIconSvg(weaponKey, cls) {
    const photo = weaponPhotoIcons && weaponPhotoIcons[weaponKey];
    if (photo)
        return '<img class="' + (cls || 'slot-icon') + ' weapon-photo" src="' + photo + '" alt="" draggable="false">';
    const inner = WEAPON_SLOT_ICONS[weaponKey];
    if (!inner) return '';
    return (
        '<svg class="' +
        (cls || 'slot-icon') +
        '" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        inner +
        '</svg>'
    );
}

const WEAPON_PHOTO = { w: 256, h: 160, ss: 2, tilt: (15 * Math.PI) / 180, margin: 0.06 };

const WEAPON_PHOTO_VIEWS = {
    medkit: { dir: [0.0, 1.0, 0.62], tilt: false },
    briefcase: { dir: [-0.62, 0.55, -1.0], tilt: false },
    shield: { dir: [0.42, 0.16, 1.0], tilt: false },
    trowel: { dir: [0.0, 1.0, -0.25], tilt: false },
    jumppad: { dir: [0.3, 0.62, -0.78], tilt: false },
    sickle: { dir: [0.25, 1.0, -0.2], tilt: false },
    candycane: { dir: [0.25, 1.0, -0.2], tilt: false },
    fist: { dir: [-0.85, 0.45, 0.75], tilt: true },
};
const WEAPON_PHOTO_SKIP = {};

function buildFistPhotoModel() {
    const body = createPlayerModel(
        DEFAULT_PLAYER_MODEL_CONFIG,
        (player.userData && player.userData.bodyColorHex) || 0xf0f0f0
    );
    let skinMat = null,
        limbMat = null;
    const wrist = body.userData.armWrists && body.userData.armWrists[0];
    if (wrist)
        wrist.traverse((o) => {
            if (!o.isMesh) return;
            if (o.geometry && o.geometry.type === 'BoxGeometry') skinMat = skinMat || o.material;
            else limbMat = limbMat || o.material;
        });
    skinMat = skinMat || new THREE.MeshStandardMaterial({ color: 0xf2f2f2 });
    limbMat = limbMat || new THREE.MeshStandardMaterial({ color: 0x222222 });
    const g = new THREE.Group();
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.05, 0.16, 8), limbMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.z = -0.1;
    g.add(arm);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.095, 0.11), skinMat);
    palm.position.z = 0.035;
    g.add(palm);

    for (let i = 0; i < 4; i++) {
        const f = new THREE.Mesh(new THREE.BoxGeometry(0.023, 0.05, 0.05), skinMat);
        f.position.set(-0.036 + i * 0.024, 0.018 - Math.abs(i - 1.5) * 0.004, 0.105);
        g.add(f);
        const tip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.034, 0.03), skinMat);
        tip.position.set(f.position.x, -0.024, 0.088);
        g.add(tip);
    }

    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.026, 0.03), skinMat);
    thumb.position.set(0.012, -0.04, 0.1);
    thumb.rotation.z = -0.15;
    g.add(thumb);
    return g;
}
var weaponPhotoIcons = {};
let weaponPhotoRig = null;
function weaponPhotoSetup() {
    if (weaponPhotoRig) return weaponPhotoRig;
    const W = WEAPON_PHOTO.w * WEAPON_PHOTO.ss,
        H = WEAPON_PHOTO.h * WEAPON_PHOTO.ss;
    const target = new THREE.WebGLRenderTarget(W, H, {
        format: THREE.RGBAFormat,
        type: THREE.UnsignedByteType,
        depthBuffer: true,
    });
    target.texture.encoding = renderer.outputEncoding;
    const sc = new THREE.Scene();
    sc.add(new THREE.AmbientLight(0xffffff, 0.65));
    const d1 = new THREE.DirectionalLight(0xffffff, 0.95);
    d1.position.set(-2, 4, 3);
    sc.add(d1);
    const d2 = new THREE.DirectionalLight(0xffffff, 0.45);
    d2.position.set(2, 1.5, -3);
    sc.add(d2);
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
    const big = document.createElement('canvas');
    big.width = W;
    big.height = H;
    const small = document.createElement('canvas');
    small.width = WEAPON_PHOTO.w;
    small.height = WEAPON_PHOTO.h;
    weaponPhotoRig = {
        W,
        H,
        target,
        sc,
        cam,
        big,
        bigCtx: big.getContext('2d'),
        small,
        smallCtx: small.getContext('2d'),
        pixels: new Uint8Array(W * H * 4),
        img: null,
    };
    return weaponPhotoRig;
}
const _wpBox = new THREE.Box3(),
    _wpV = new THREE.Vector3();
function renderWeaponPhoto(key) {
    const rig = weaponPhotoSetup();
    const reg = WEAPON_REGISTRY[key];
    let model = null,
        borrowed = false;
    if (key === 'fist') model = buildFistPhotoModel();
    else if (HELD_WEAPON_MODELS[key] && player.userData.heldGun !== HELD_WEAPON_MODELS[key]) {
        model = HELD_WEAPON_MODELS[key];
        borrowed = true;
    } else if (reg && reg.buildModel) model = reg.buildModel();
    if (!model) return null;

    const saved = {
        parent: model.parent,
        pos: model.position.clone(),
        quat: model.quaternion.clone(),
        scale: model.scale.clone(),
        visible: model.visible,
    };
    const hiddenSprites = [];
    model.traverse((o) => {
        if ((o.isSprite || o.isPoints) && o.visible) {
            o.visible = false;
            hiddenSprites.push(o);
        }
    });
    const view = WEAPON_PHOTO_VIEWS[key];
    const holder = new THREE.Group();
    model.position.set(0, 0, 0);
    model.quaternion.identity();
    model.visible = true;
    holder.add(model);
    if (!view || view.tilt) holder.rotation.x = -WEAPON_PHOTO.tilt;
    rig.sc.add(holder);
    let url = null;
    try {
        holder.updateMatrixWorld(true);

        const dir = view ? _wpV.set(view.dir[0], view.dir[1], view.dir[2]).normalize() : _wpV.set(-1, 0, 0);
        _wpBox.makeEmpty();
        model.traverse((o) => {
            if (o.isMesh && o.visible && o.geometry) _wpBox.expandByObject(o);
        });
        if (_wpBox.isEmpty()) return null;
        const center = _wpBox.getCenter(new THREE.Vector3()),
            size = _wpBox.getSize(new THREE.Vector3()).length();
        const cam = rig.cam;
        cam.position.copy(center).addScaledVector(dir, size * 2 + 1);
        cam.up.set(0, 1, 0);
        if (Math.abs(dir.y) > 0.95) cam.up.set(0, 0, -1);
        cam.lookAt(center);
        cam.updateMatrixWorld(true);

        const inv = cam.matrixWorldInverse;
        let minX = 1e9,
            maxX = -1e9,
            minY = 1e9,
            maxY = -1e9;
        const mn = _wpBox.min,
            mx = _wpBox.max;
        for (let i = 0; i < 8; i++) {
            const p = new THREE.Vector3(i & 1 ? mx.x : mn.x, i & 2 ? mx.y : mn.y, i & 4 ? mx.z : mn.z).applyMatrix4(
                inv
            );
            minX = Math.min(minX, p.x);
            maxX = Math.max(maxX, p.x);
            minY = Math.min(minY, p.y);
            maxY = Math.max(maxY, p.y);
        }
        let hw = (maxX - minX) / 2,
            hh = (maxY - minY) / 2;
        const cx = (minX + maxX) / 2,
            cy = (minY + maxY) / 2;
        const aspect = rig.W / rig.H;
        if (hw / hh > aspect) hh = hw / aspect;
        else hw = hh * aspect;
        hw *= 1 + WEAPON_PHOTO.margin;
        hh *= 1 + WEAPON_PHOTO.margin;
        cam.left = cx - hw;
        cam.right = cx + hw;
        cam.top = cy + hh;
        cam.bottom = cy - hh;
        cam.near = 0.01;
        cam.far = size * 4 + 2;
        cam.updateProjectionMatrix();

        const prevTarget = renderer.getRenderTarget();
        const prevColor = renderer.getClearColor(new THREE.Color()),
            prevAlpha = renderer.getClearAlpha();
        renderer.setRenderTarget(rig.target);
        renderer.setClearColor(0x000000, 0);
        renderer.clear(true, true, true);
        renderer.render(rig.sc, cam);
        renderer.readRenderTargetPixels(rig.target, 0, 0, rig.W, rig.H, rig.pixels);
        renderer.setRenderTarget(prevTarget);
        renderer.setClearColor(prevColor, prevAlpha);

        if (!rig.img) rig.img = rig.bigCtx.createImageData(rig.W, rig.H);
        const src = rig.pixels,
            dst = rig.img.data,
            rowBytes = rig.W * 4;
        for (let y = 0; y < rig.H; y++)
            dst.set(src.subarray((rig.H - 1 - y) * rowBytes, (rig.H - y) * rowBytes), y * rowBytes);
        rig.bigCtx.putImageData(rig.img, 0, 0);
        rig.smallCtx.clearRect(0, 0, rig.small.width, rig.small.height);
        rig.smallCtx.imageSmoothingEnabled = true;
        rig.smallCtx.imageSmoothingQuality = 'high';
        rig.smallCtx.drawImage(rig.big, 0, 0, rig.small.width, rig.small.height);
        url = rig.small.toDataURL('image/png');
    } catch (e) {
        console.warn('[weapon-photo] ' + key + ' を撮れませんでした', e);
    } finally {
        rig.sc.remove(holder);
        holder.remove(model);
        hiddenSprites.forEach((o) => {
            o.visible = true;
        });
        if (borrowed) {
            model.position.copy(saved.pos);
            model.quaternion.copy(saved.quat);
            model.scale.copy(saved.scale);
            model.visible = saved.visible;
            if (saved.parent) saved.parent.add(model);
        }
    }
    return url;
}

let weaponPhotoStarted = false;
var weaponPhotosDone = false,
    weaponPhotoWaiters = [];
function whenWeaponPhotosDone(cb) {
    if (weaponPhotosDone) cb();
    else weaponPhotoWaiters.push(cb);
}
function startWeaponPhotoIcons() {
    if (weaponPhotoStarted) return;
    weaponPhotoStarted = true;
    const keys = [];
    for (const cat of LOADOUT_CATEGORIES) for (const w of cat.weapons) if (!WEAPON_PHOTO_SKIP[w]) keys.push(w);
    let i = 0;
    const step = () => {
        let rendered = false;
        while (i < keys.length && !rendered) {
            const k = keys[i++];
            if (blStaticWeapon[k]) {
                weaponPhotoIcons[k] = blStaticWeapon[k];
                continue;
            }
            const hit = blPhotoCacheGet('w:' + k);
            if (hit) {
                weaponPhotoIcons[k] = hit;
                continue;
            }
            const url = renderWeaponPhoto(k);
            if (url) {
                weaponPhotoIcons[k] = url;
                blPhotoCachePut('w:' + k, url);
            }
            rendered = true;
        }
        if (rendered || i < keys.length) {
            requestAnimationFrame(step);
            return;
        }
        if (weaponPhotoRig) {
            weaponPhotoRig.target.dispose();
            weaponPhotoRig = null;
        }
        renderSlotBarIcons();
        if (typeof loadoutScreenOpen !== 'undefined' && loadoutScreenOpen) renderLoadoutScreen();
        weaponPhotosDone = true;
        const ws = weaponPhotoWaiters;
        weaponPhotoWaiters = [];
        ws.forEach((cb) => {
            try {
                cb();
            } catch (e) {
                console.warn(e);
            }
        });
    };
    // 撮影済みの画像を先に全部読む(読めたものは撮らない)
    blStaticPreload(keys, DUEL_MAPS).then(
        () => requestAnimationFrame(step),
        () => requestAnimationFrame(step)
    );
}

function shuffleIconSvg(cls) {
    return (
        '<svg class="' +
        (cls || 'slot-icon') +
        '" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M6 20 H22 L44 44 H58" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />' +
        '<path d="M48 36 L58 44 L48 52" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />' +
        '<path d="M6 44 H22 L44 20 H58" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />' +
        '<path d="M48 12 L58 20 L48 28" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />' +
        '</svg>'
    );
}

const LOADOUT_CHECK_BADGE =
    '<div class="loadout-opt-check"><svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4 12 L10 18 L20 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg></div>';

function renderSlotBarIcons() {
    document.querySelectorAll('#slot-bar .slot').forEach((el) => {
        const idx = parseInt(el.dataset.slot, 10) - 1;
        const item = HOTBAR_ITEMS[idx];
        const host = el.querySelector('.slot-icon-host');
        if (host) host.innerHTML = item ? weaponIconSvg(item, 'slot-icon') : '<span class="slot-dash">－</span>';
        el.classList.toggle('empty', !item);

        let pipsEl = el.querySelector('.slot-pips');
        if (item && THROWABLE_CONFIG[item]) {
            if (!pipsEl) {
                pipsEl = document.createElement('span');
                pipsEl.className = 'slot-pips';
                el.appendChild(pipsEl);
            }
            const max = THROWABLE_CONFIG[item].maxCount;
            const left = throwableAmmo[item];
            let html = '';
            for (let i = 0; i < max; i++) html += '<span class="slot-pip' + (i < left ? '' : ' spent') + '"></span>';
            pipsEl.innerHTML = html;
            el.classList.toggle('no-ammo', left <= 0);
        } else {
            if (pipsEl) pipsEl.remove();
            el.classList.remove('no-ammo');
        }
    });
    updateQuickBarUI();
}

function slotAbilityCooldown(item) {
    if (isCheatWeapon(item)) return chtCooldown(item);
    switch (item) {
        case 'knife':
            return [knifeThrust.cooldownLeft, KNIFE_CONFIG.thrustCooldown];
        case 'candycane':
        case 'sickle':
            return [sickleAttack.dashCooldownLeft, SICKLE_CONFIG.dashCooldown];
        case 'katana':
            return [katanaParry.cooldownLeft, KATANA_CONFIG.parryCooldown];
        case 'warhorn':
            return [warhornState.cooldownLeft, WARHORN.cooldown];
        case 'medkit':
            return [medkitState.cooldownLeft, MEDKIT.cooldown];
        case 'cooler':
            return null;
        case 'jumppad':
            return null;
        case 'trowel':
            return [trowelState.wallCd, TROWEL.wall.cooldown];
        case 'orbital':
            return orbState.hasRod ? null : [ORB.regenSec - orbState.regen, ORB.regenSec];
        case 'grappler':
            return [grapple.cooldownLeft, grapple.cooldownTotal];

        case 'briefcase':
            if (!briefcaseState.used.includes(false) && briefcaseState.cooldownLeft <= 0) return [1, 1, false];
            return [
                briefcaseState.cooldownLeft,
                briefcaseState.cooldownTotal || 1,
                briefcaseState.used.includes(false),
            ];

        case 'grenade':
        case 'molotov':
        case 'smoke':
        case 'flash':
        case 'warpstone':
            return throwableAmmo[item] < THROWABLE_CONFIG[item].maxCount
                ? [THROW_REGEN_SEC[item] - throwRegen[item], THROW_REGEN_SEC[item], throwableAmmo[item] > 0]
                : null;
        default:
            return null;
    }
}

const SLOT_CD_RING_R = 46;
const SLOT_CD_RING_LEN = 2 * Math.PI * SLOT_CD_RING_R;
const slotCdRingState = {};
function updateSlotCooldownRings() {
    document.querySelectorAll('#slot-bar .slot').forEach((el) => {
        const idx = parseInt(el.dataset.slot, 10) - 1;
        let st = slotCdRingState[idx];
        if (!st || st.el !== el) {
            const ns = 'http://www.w3.org/2000/svg';
            const svg = document.createElementNS(ns, 'svg');
            svg.setAttribute('class', 'slot-cd-ring');
            svg.setAttribute('viewBox', '0 0 100 100');
            const track = document.createElementNS(ns, 'circle');
            const prog = document.createElementNS(ns, 'circle');
            for (const c of [track, prog]) {
                c.setAttribute('cx', '50');
                c.setAttribute('cy', '50');
                c.setAttribute('r', String(SLOT_CD_RING_R));
            }
            track.setAttribute('class', 'cd-track');
            prog.setAttribute('class', 'cd-prog');
            prog.setAttribute('stroke-dasharray', SLOT_CD_RING_LEN.toFixed(2));
            svg.appendChild(track);
            svg.appendChild(prog);
            el.appendChild(svg);
            st = slotCdRingState[idx] = { el, prog, cooling: false, lastK: -1 };
        }
        const cd = slotAbilityCooldown(HOTBAR_ITEMS[idx]);
        const cooling = !!(cd && cd[0] > 0 && cd[1] > 0);
        if (cooling) {
            const k = Math.min(1, Math.max(0, 1 - cd[0] / cd[1]));
            if (Math.abs(k - st.lastK) > 0.001) {
                st.prog.setAttribute('stroke-dashoffset', (SLOT_CD_RING_LEN * (1 - k)).toFixed(2));
                st.lastK = k;
            }
        }
        el.classList.toggle('cd-partial', !!(cooling && cd[2]));
        if (cooling !== st.cooling) {
            el.classList.toggle('cooling', cooling);
            if (!cooling && st.cooling) {
                el.classList.remove('cd-ready');
                void el.offsetWidth;
                el.classList.add('cd-ready');
            }
            st.cooling = cooling;
            st.lastK = -1;
        }
    });
}

function updateSlotBarUI() {
    document.querySelectorAll('#slot-bar .slot').forEach((el) => {
        const idx = parseInt(el.dataset.slot, 10) - 1;
        el.classList.toggle('active', idx === currentHotbarSlot);
    });
    updateQuickBarUI();
}

function updateQuickBarUI() {
    const utilityBtn = document.getElementById('quick-utility-btn');
    if (utilityBtn) {
        const item = currentLoadout.utility;

        const noAmmo =
            item === 'satchel'
                ? !placedSatchels.some((s) => s.ownerId === localPlayerId)
                : item === 'briefcase'
                  ? briefcaseNextSlot() < 0
                  : item && THROWABLE_CONFIG[item] && throwableAmmo[item] <= 0;
        const utilitySlot = LOADOUT_CATEGORIES.findIndex((c) => c.id === 'utility');

        const onCooldown =
            (currentHotbarSlot === utilitySlot && item !== 'satchel' && item !== 'briefcase') ||
            quickAction.cooldownLeft > 0 ||
            (item === 'briefcase' && briefcaseState.cooldownLeft > 0);
        utilityBtn.classList.toggle('empty', !item || noAmmo);
        utilityBtn.classList.toggle('on-cooldown', !!item && !noAmmo && onCooldown);
        utilityBtn.classList.toggle('active', quickAction.active && quickAction.kind === 'utility');
    }
    const meleeBtn = document.getElementById('quick-melee-btn');
    if (meleeBtn) {
        const meleeSlot = LOADOUT_CATEGORIES.findIndex((c) => c.id === 'melee');
        const onCooldown = currentHotbarSlot === meleeSlot || quickAction.cooldownLeft > 0;
        meleeBtn.classList.toggle('empty', !currentLoadout.melee);
        meleeBtn.classList.toggle('on-cooldown', !!currentLoadout.melee && onCooldown);
        meleeBtn.classList.toggle('active', quickAction.active && quickAction.kind === 'melee');
    }
}

renderSlotBarIcons();

document.querySelectorAll('#slot-bar .slot').forEach((el) => {
    let suppressNextClick = false;

    el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (suppressNextClick) {
            suppressNextClick = false;
            return;
        }
        const idx = parseInt(el.dataset.slot, 10) - 1;
        equipHotbarSlot(idx);
    });

    el.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            e.stopPropagation();
            suppressNextClick = true;
            const idx = parseInt(el.dataset.slot, 10) - 1;
            equipHotbarSlot(idx);
        },
        { passive: false }
    );
});

[
    ['quick-utility-btn', tryQuickUtility],
    ['quick-melee-btn', tryQuickMelee],
].forEach(([id, handler]) => {
    const el = document.getElementById(id);
    if (!el) return;
    let suppressNextClick = false;
    el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (suppressNextClick) {
            suppressNextClick = false;
            return;
        }
        handler();
    });
    el.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            e.stopPropagation();
            suppressNextClick = true;
            handler();
        },
        { passive: false }
    );
});

const PLAYER_RADIUS = 0.34;

function currentPlayBounds() {
    if (gameMode === 'arena') {
        if (activeArenaMap === 'range')
            return [-RANGE_OUTER_HALF_X, RANGE_OUTER_HALF_X, RANGE_OUTER_MIN_Z, RANGE_OUTER_MAX_Z];
        return null;
    }
    if (gameMode !== 'duelArena') return null;
    switch (activeDuelMap) {
        case 'forest':
            return [-FOREST_HALF_X, FOREST_HALF_X, -FOREST_HALF_Z, FOREST_HALF_Z];
        case 'construction': {
            const hx = (CONSTRUCTION.cols * CONSTRUCTION.cellX) / 2,
                hz = (CONSTRUCTION.rows * CONSTRUCTION.cellZ) / 2;
            return [-hx, hx, -hz, hz];
        }
        case 'dock':
            return [-DOCK.halfX, DOCK.halfX, -DOCK.halfZ, DOCK.halfZ];
        case 'station':
            return [-STATION.halfX, STATION.halfX, -STATION.halfZ, STATION.halfZ];
        case 'ground':
            return [-GROUNDMAP.halfX, GROUNDMAP.halfX, -GROUNDMAP.halfZ, GROUNDMAP.halfZ];
        case 'bridge':
            return [-BRIDGE.halfX, BRIDGE.halfX, -BRIDGE.halfZ, BRIDGE.halfZ];
        default:
            return [-SKY_ARENA.halfX, SKY_ARENA.halfX, -SKY_ARENA.halfZ, SKY_ARENA.halfZ];
    }
}
function clampPlayerToPlayBounds() {
    if (adminState.noclip && adminState.fly) return;
    const b = currentPlayBounds();
    if (!b) return;
    const r = PLAYER_RADIUS;
    const x = Math.max(b[0] + r, Math.min(b[1] - r, player.position.x));
    const z = Math.max(b[2] + r, Math.min(b[3] - r, player.position.z));
    if (x !== player.position.x || z !== player.position.z) {
        player.position.x = x;
        player.position.z = z;

        state.slideVelX = 0;
        state.slideVelZ = 0;
    }
}
