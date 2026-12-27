// ===== ランク戦(1v1) =====
//   ポイントを計算して書くのは GAS だけ(rank/ はルールでゲームから書けない)。ゲームは結果を報告するだけ
//   1. マッチングの1回の書き込みで rankM/<部屋> に「誰と誰の試合か」を残す(待っていた札とルールで照らすので、後から作れない)
//   2. 終わったら2人が別々に rankR/<部屋>/<名前> へ報告する(1人1回だけ・書き直せない)。相手の動きも見張って一緒に送る
//   3. GASが2人の報告を突き合わせて、合っている試合だけ rank/ に反映し、rankOut/<部屋> に結果を出す。おかしい試合は保留にして管理者へ
const RANK_MODE = 'r1v1';
const RANK_BASE = 760,
    RANK_STEP = 60,
    RANK_START = 1000,
    RANK_PLACE = 5,
    RANK_MIN_GAMES = 10,
    RANK_MIN_AGE_MS = 24 * 3600 * 1000;
const RANK_TIERS = [
    ['bronze', 'ブロンズ', '#c0804c'],
    ['silver', 'シルバー', '#c9d2dc'],
    ['gold', 'ゴールド', '#f0c04a'],
    ['platinum', 'プラチナ', '#7fe0d8'],
    ['diamond', 'ダイヤ', '#8fb4ff'],
];
const RANK_ICONS = {
    bronze_1:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1bronze1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d1996b"/><stop offset="1" stop-color="#8b562b"/></linearGradient></defs><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1bronze1)" stroke="#462c16" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#663f20" stroke="#d1996b" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#462c16" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#d49f74" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#462c16" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#d49f74" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#462c16" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#d49f74" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bronze_2:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1bronze2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d1996b"/><stop offset="1" stop-color="#8b562b"/></linearGradient></defs><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1bronze2)" stroke="#462c16" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#663f20" stroke="#d1996b" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,38.0 50.0,51.0 67.0,38.0" fill="none" stroke="#462c16" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,38.0 50.0,51.0 67.0,38.0" fill="none" stroke="#d49f74" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,50.0 50.0,63.0 67.0,50.0" fill="none" stroke="#462c16" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,50.0 50.0,63.0 67.0,50.0" fill="none" stroke="#d49f74" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bronze_3:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1bronze3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d1996b"/><stop offset="1" stop-color="#8b562b"/></linearGradient></defs><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1bronze3)" stroke="#462c16" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#663f20" stroke="#d1996b" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#462c16" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#d49f74" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    diamond_1:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1diamond1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6e7ff"/><stop offset="1" stop-color="#1073ff"/></linearGradient></defs><polygon points="20.0,38.0 6.0,30.0 -6.0,32.0 -2.0,39.0 -10.0,44.0 -2.0,48.0 -7.0,55.0 4.0,54.0 16.0,60.0" fill="#a0c8ff" stroke="#003c90" stroke-width="1.6" stroke-linejoin="round"/><polygon points="80.0,38.0 94.0,30.0 106.0,32.0 102.0,39.0 110.0,44.0 102.0,48.0 107.0,55.0 96.0,54.0 84.0,60.0" fill="#a0c8ff" stroke="#003c90" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1diamond1)" stroke="#003989" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#0053c7" stroke="#d6e7ff" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#003989" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#e8f2ff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#003989" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#e8f2ff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#003989" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#e8f2ff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polygon points="50.0,0.0 57.0,7.0 50.0,16.0 43.0,7.0" fill="#d6e7ff" stroke="#003c90" stroke-width="1.4" stroke-linejoin="round"/><polygon points="50.0,2.5 53.0,7.0 50.0,8.0" fill="#fff" opacity=".55"/></svg>',
    diamond_2:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1diamond2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6e7ff"/><stop offset="1" stop-color="#1073ff"/></linearGradient></defs><polygon points="20.0,38.0 6.0,30.0 -6.0,32.0 -2.0,39.0 -10.0,44.0 -2.0,48.0 -7.0,55.0 4.0,54.0 16.0,60.0" fill="#a0c8ff" stroke="#003c90" stroke-width="1.6" stroke-linejoin="round"/><polygon points="80.0,38.0 94.0,30.0 106.0,32.0 102.0,39.0 110.0,44.0 102.0,48.0 107.0,55.0 96.0,54.0 84.0,60.0" fill="#a0c8ff" stroke="#003c90" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1diamond2)" stroke="#003989" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#0053c7" stroke="#d6e7ff" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,38.0 50.0,51.0 67.0,38.0" fill="none" stroke="#003989" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,38.0 50.0,51.0 67.0,38.0" fill="none" stroke="#e8f2ff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,50.0 50.0,63.0 67.0,50.0" fill="none" stroke="#003989" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,50.0 50.0,63.0 67.0,50.0" fill="none" stroke="#e8f2ff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polygon points="50.0,0.0 57.0,7.0 50.0,16.0 43.0,7.0" fill="#d6e7ff" stroke="#003c90" stroke-width="1.4" stroke-linejoin="round"/><polygon points="50.0,2.5 53.0,7.0 50.0,8.0" fill="#fff" opacity=".55"/></svg>',
    diamond_3:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1diamond3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6e7ff"/><stop offset="1" stop-color="#1073ff"/></linearGradient></defs><polygon points="20.0,38.0 6.0,30.0 -6.0,32.0 -2.0,39.0 -10.0,44.0 -2.0,48.0 -7.0,55.0 4.0,54.0 16.0,60.0" fill="#a0c8ff" stroke="#003c90" stroke-width="1.6" stroke-linejoin="round"/><polygon points="80.0,38.0 94.0,30.0 106.0,32.0 102.0,39.0 110.0,44.0 102.0,48.0 107.0,55.0 96.0,54.0 84.0,60.0" fill="#a0c8ff" stroke="#003c90" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1diamond3)" stroke="#003989" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#0053c7" stroke="#d6e7ff" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#003989" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#e8f2ff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polygon points="50.0,0.0 57.0,7.0 50.0,16.0 43.0,7.0" fill="#d6e7ff" stroke="#003c90" stroke-width="1.4" stroke-linejoin="round"/><polygon points="50.0,2.5 53.0,7.0 50.0,8.0" fill="#fff" opacity=".55"/></svg>',
    gold_1: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1gold1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d37d"/><stop offset="1" stop-color="#c9930d"/></linearGradient></defs><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1gold1)" stroke="#664a07" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#936b0a" stroke="#f6d37d" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#664a07" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#f7d88b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#664a07" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#f7d88b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#664a07" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#f7d88b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 28 l2.4 5 5.4.7 -4 3.7 1 5.4 -4.8 -2.7 -4.8 2.7 1 -5.4 -4 -3.7 5.4 -.7z" fill="#fff6c8" opacity=".0"/></svg>',
    gold_2: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1gold2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d37d"/><stop offset="1" stop-color="#c9930d"/></linearGradient></defs><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1gold2)" stroke="#664a07" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#936b0a" stroke="#f6d37d" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,38.0 50.0,51.0 67.0,38.0" fill="none" stroke="#664a07" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,38.0 50.0,51.0 67.0,38.0" fill="none" stroke="#f7d88b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,50.0 50.0,63.0 67.0,50.0" fill="none" stroke="#664a07" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,50.0 50.0,63.0 67.0,50.0" fill="none" stroke="#f7d88b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 28 l2.4 5 5.4.7 -4 3.7 1 5.4 -4.8 -2.7 -4.8 2.7 1 -5.4 -4 -3.7 5.4 -.7z" fill="#fff6c8" opacity=".0"/></svg>',
    gold_3: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1gold3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d37d"/><stop offset="1" stop-color="#c9930d"/></linearGradient></defs><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1gold3)" stroke="#664a07" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#936b0a" stroke="#f6d37d" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#664a07" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#f7d88b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 28 l2.4 5 5.4.7 -4 3.7 1 5.4 -4.8 -2.7 -4.8 2.7 1 -5.4 -4 -3.7 5.4 -.7z" fill="#fff6c8" opacity=".0"/></svg>',
    master: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1master0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d5b7f8"/><stop offset="1" stop-color="#7415e4"/></linearGradient><radialGradient id="glm"><stop offset="0" stop-color="#e7d6fb" stop-opacity=".7"/><stop offset="1" stop-color="#a05cf0" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="54" r="50" fill="url(#glm)"/><polygon points="20.0,38.0 6.0,30.0 -6.0,32.0 -2.0,39.0 -10.0,44.0 -2.0,48.0 -7.0,55.0 4.0,54.0 16.0,60.0" fill="#bb8af4" stroke="#3e0b7a" stroke-width="1.6" stroke-linejoin="round"/><polygon points="80.0,38.0 94.0,30.0 106.0,32.0 102.0,39.0 110.0,44.0 102.0,48.0 107.0,55.0 96.0,54.0 84.0,60.0" fill="#bb8af4" stroke="#3e0b7a" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1master0)" stroke="#3b0b74" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#550fa7" stroke="#d5b7f8" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#3b0b74" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#dec6fa" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#3b0b74" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#dec6fa" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#3b0b74" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#dec6fa" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(0,-4) scale(1)"><polygon points="30.0,24.0 37.0,10.0 44.0,20.0 50.0,6.0 56.0,20.0 63.0,10.0 70.0,24.0 66.0,34.0 34.0,34.0" fill="#ffd24a" stroke="#7a4d00" stroke-width="1.6" stroke-linejoin="round"/><circle cx="37" cy="10" r="2.2" fill="#ff5a5a"/><circle cx="50" cy="6" r="2.4" fill="#7ee0ff"/><circle cx="63" cy="10" r="2.2" fill="#ff5a5a"/></g></svg>',
    platinum_1:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1platinum1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#96e3e7"/><stop offset="1" stop-color="#2aacb2"/></linearGradient></defs><polygon points="20.0,38.0 6.0,30.0 -6.0,32.0 -2.0,39.0 -10.0,44.0 -2.0,48.0 -7.0,55.0 4.0,54.0 16.0,60.0" fill="#73dade" stroke="#165c5f" stroke-width="1.6" stroke-linejoin="round"/><polygon points="80.0,38.0 94.0,30.0 106.0,32.0 102.0,39.0 110.0,44.0 102.0,48.0 107.0,55.0 96.0,54.0 84.0,60.0" fill="#73dade" stroke="#165c5f" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1platinum1)" stroke="#15575a" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#1e7e83" stroke="#96e3e7" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#15575a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#a2e6e9" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#15575a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#a2e6e9" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#15575a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#a2e6e9" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    platinum_2:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1platinum2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#96e3e7"/><stop offset="1" stop-color="#2aacb2"/></linearGradient></defs><polygon points="20.0,38.0 6.0,30.0 -6.0,32.0 -2.0,39.0 -10.0,44.0 -2.0,48.0 -7.0,55.0 4.0,54.0 16.0,60.0" fill="#73dade" stroke="#165c5f" stroke-width="1.6" stroke-linejoin="round"/><polygon points="80.0,38.0 94.0,30.0 106.0,32.0 102.0,39.0 110.0,44.0 102.0,48.0 107.0,55.0 96.0,54.0 84.0,60.0" fill="#73dade" stroke="#165c5f" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1platinum2)" stroke="#15575a" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#1e7e83" stroke="#96e3e7" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,38.0 50.0,51.0 67.0,38.0" fill="none" stroke="#15575a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,38.0 50.0,51.0 67.0,38.0" fill="none" stroke="#a2e6e9" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,50.0 50.0,63.0 67.0,50.0" fill="none" stroke="#15575a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,50.0 50.0,63.0 67.0,50.0" fill="none" stroke="#a2e6e9" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    platinum_3:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1platinum3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#96e3e7"/><stop offset="1" stop-color="#2aacb2"/></linearGradient></defs><polygon points="20.0,38.0 6.0,30.0 -6.0,32.0 -2.0,39.0 -10.0,44.0 -2.0,48.0 -7.0,55.0 4.0,54.0 16.0,60.0" fill="#73dade" stroke="#165c5f" stroke-width="1.6" stroke-linejoin="round"/><polygon points="80.0,38.0 94.0,30.0 106.0,32.0 102.0,39.0 110.0,44.0 102.0,48.0 107.0,55.0 96.0,54.0 84.0,60.0" fill="#73dade" stroke="#165c5f" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1platinum3)" stroke="#15575a" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#1e7e83" stroke="#96e3e7" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#15575a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#a2e6e9" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    silver_1:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1silver1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaecf0"/><stop offset="1" stop-color="#75859c"/></linearGradient></defs><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1silver1)" stroke="#3a4351" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#546175" stroke="#eaecf0" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#3a4351" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,33.0 50.0,46.0 67.0,33.0" fill="none" stroke="#f4f5f7" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#3a4351" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#f4f5f7" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#3a4351" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,55.0 50.0,68.0 67.0,55.0" fill="none" stroke="#f4f5f7" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    silver_2:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1silver2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaecf0"/><stop offset="1" stop-color="#75859c"/></linearGradient></defs><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1silver2)" stroke="#3a4351" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#546175" stroke="#eaecf0" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,38.0 50.0,51.0 67.0,38.0" fill="none" stroke="#3a4351" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,38.0 50.0,51.0 67.0,38.0" fill="none" stroke="#f4f5f7" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,50.0 50.0,63.0 67.0,50.0" fill="none" stroke="#3a4351" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,50.0 50.0,63.0 67.0,50.0" fill="none" stroke="#f4f5f7" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    silver_3:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -4 132 112"><defs><linearGradient id="g1silver3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaecf0"/><stop offset="1" stop-color="#75859c"/></linearGradient></defs><path d="M50 6 L88 18 V52 C88 74 72 90 50 102 C28 90 12 74 12 52 V18 Z" fill="url(#g1silver3)" stroke="#3a4351" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V51 C80 69 67 82 50 92 C33 82 20 69 20 51 V23 Z" fill="#546175" stroke="#eaecf0" stroke-width="1.4" stroke-linejoin="round"/><path d="M50 14 L80 23 V40 C66 36 58 30 50 24 C42 30 34 36 20 40 V23 Z" fill="#fff" opacity=".13"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#3a4351" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><polyline points="33.0,44.0 50.0,57.0 67.0,44.0" fill="none" stroke="#f4f5f7" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
var rankNow = { on: false, room: null, aid: null, sent: false, t0: 0, ob: null, out: null, poll: null };

function rankInfo(r) {
    // 点数 → ランク
    if (r >= RANK_BASE + RANK_STEP * 15)
        return {
            id: 'master',
            icon: 'master',
            name: 'マスター',
            color: '#ff7ad9',
            lo: RANK_BASE + RANK_STEP * 15,
            hi: null,
        };
    const i = Math.max(0, Math.min(14, Math.floor((r - RANK_BASE) / RANK_STEP))),
        t = RANK_TIERS[Math.floor(i / 3)],
        d = 3 - (i % 3);
    return {
        id: t[0],
        icon: t[0] + '_' + d,
        name: t[1] + ' ' + ['', 'I', 'II', 'III'][d],
        color: t[2],
        lo: RANK_BASE + RANK_STEP * i,
        hi: RANK_BASE + RANK_STEP * (i + 1),
    };
}
function rankSeason(t) {
    const d = new Date((t || Date.now() + nameServerOffset) + 9 * 3600000),
        y = d.getUTCFullYear(),
        k = Math.floor(d.getUTCMonth() / 2);
    return y + '-' + (k + 1);
}
function rankIcon(id, cls) {
    const s = RANK_ICONS[id];
    return s
        ? '<span class="' +
              (cls || 'rank-ic') +
              '">' +
              s
                  .replace(/g1([a-z]+\d?)/g, (m) => m + rankIcon.n)
                  .replace(/^/, () => {
                      rankIcon.n++;
                      return '';
                  }) +
              '</span>'
        : '';
}
rankIcon.n = 0;
function rankCardHtml() {
    const R = acc.rank,
        why = rankWhyNot();
    const beta = '<i class="acc-beta">ベータ</i>';
    if (!R || !R.n || R.sea !== rankSeason())
        return (
            '<div class="rank-ic none">?</div><div><small>ランク(1v1) ' +
            beta +
            '</small><b>まだランク戦をしていません</b><span>' +
            adminEsc(why || 'プレイ → ランク 1v1 から参加できます') +
            '</span></div>'
        );
    if (R.n < RANK_PLACE)
        return (
            '<div class="rank-ic none">?</div><div><small>ランク(1v1) ' +
            beta +
            '</small><b>実力測定中</b><span>あと' +
            (RANK_PLACE - R.n) +
            '試合でランクが決まります(' +
            R.w +
            '勝' +
            R.l +
            '敗)</span></div>'
        );
    const I = rankInfo(R.r),
        pc = I.hi ? Math.max(0, Math.min(100, ((R.r - I.lo) / (I.hi - I.lo)) * 100)) : 100;
    return (
        rankIcon(I.icon) +
        '<div><small>ランク(1v1) ' +
        beta +
        ' シーズン' +
        adminEsc(R.sea) +
        '</small><b style="color:' +
        I.color +
        '">' +
        I.name +
        '</b><span>' +
        Math.round(R.r) +
        'pt ・ ' +
        R.w +
        '勝' +
        R.l +
        '敗 ・ 最高 ' +
        rankInfo(R.pk || R.r).name +
        '</span><div class="rank-bar"><i style="width:' +
        pc +
        '%;background:' +
        I.color +
        '"></i></div></div>'
    );
}
function rankAdminOn() {
    return (
        localMini &&
        [
            'god',
            'oneshot',
            'aimbot',
            'infAmmo',
            'nospread',
            'regen',
            'fly',
            'noclip',
            'speed',
            'jump',
            'airJump',
            'lowgrav',
            'invis',
        ].some((k) => adminState[k])
    );
}
// 参加できない理由(出られるなら null)
function rankWhyNot() {
    if (!acc.aid) return 'ランク戦はアカウントにログインすると参加できます';
    if (!acc.linked) return 'アカウントとこの端末を結べていません。開き直してください';
    const now = Date.now() + nameServerOffset,
        age = now - (acc.info.ts || now);
    if (age < RANK_MIN_AGE_MS)
        return '登録から1日たつと参加できます(あと' + Math.ceil((RANK_MIN_AGE_MS - age) / 3600000) + '時間)';
    if ((acc.st.m | 0) < RANK_MIN_GAMES)
        return '普通の対人戦をあと' + (RANK_MIN_GAMES - acc.st.m) + '試合すると参加できます';
    if (acc.rank && acc.rank.ban > now)
        return '途中抜けが続いたので、あと' + Math.ceil((acc.rank.ban - now) / 60000) + '分は参加できません';
    if (rankAdminOn()) return '管理者の機能をオンにしたままでは参加できません';
    return null;
}
function rankRating() {
    return acc.rank && typeof acc.rank.r === 'number' ? acc.rank.r : RANK_START;
}
function rankQueueExtra() {
    return { rk: acc.aid, r: rankRating() };
}
function rankQueueFail(e) {
    if (qm.mode !== RANK_MODE) return;
    qmCancel();
    accFetchRank();
    lobbyDrinkToast(rankWhyNot() || 'ランク戦に参加できませんでした(サーバーの設定待ちかもしれません)');
}
// 近い点数の相手から組む。待つほど幅を広げて、60秒で誰でも
function rankRangeOf(waitMs) {
    return waitMs >= 60000 ? Infinity : 100 + 100 * Math.floor(Math.max(0, waitMs) / 10000);
}
function rankPairs(list, now) {
    const used = new Set(),
        out = [];
    list.forEach((e) => {
        if (used.has(e.id)) return;
        let best = null,
            bd = Infinity;
        for (const o of list) {
            if (o === e || used.has(o.id) || o.rk === e.rk) continue;
            const d = Math.abs((o.r || RANK_START) - (e.r || RANK_START));
            if (d <= Math.max(rankRangeOf(now - e.t), rankRangeOf(now - o.t)) && d < bd) {
                bd = d;
                best = o;
            }
        }
        if (best) {
            used.add(e.id);
            used.add(best.id);
            out.push([e, best]);
        }
    });
    return out;
}
function rankRoster(list) {
    const p = rankPairs(list, Date.now() + mm.offset).find((x) => x.some((e) => e.id === localPlayerId));
    if (!p) return null;
    const ids = p.map((e) => e.id).sort();
    return { teams: { [ids[0]]: 'A', [ids[1]]: 'B' }, participants: ids, key: ids.join('|'), full: true };
}
function rankMatchRecord(upd, room, entries, sv) {
    upd['rankM/' + room] = {
        a: entries[0].rk,
        b: entries[1].rk,
        pa: entries[0].id,
        pb: entries[1].id,
        s: sv,
        ts: firebase.database.ServerValue.TIMESTAMP,
    };
}
function rankMatchBegin(d) {
    clearTimeout(rankNow.poll);
    rankNow = {
        on: true,
        room: d.r,
        aid: acc.aid,
        sent: false,
        t0: 0,
        ob: { n: 0, dm: 0, rf: 0, sp: 0, mx: 0 },
        dd: 0,
        dt: 0,
        ad: 0,
        out: null,
        poll: null,
        hits: {},
        pos: null,
    };
    document.body.classList.add('rank-match');
}
function rankMatchStarted() {
    if (rankNow.on && !rankNow.t0) rankNow.t0 = Date.now();
}
// ----- 相手の見張り(おかしな値の回数を数えて、報告に添える。その場では何もしない) -----
function rankFree(id) {
    const m = remoteMeta[id];
    return !!(m && m.ad && !m.mi);
} // 本物の管理者は、不正の見張りの対象にしない
function rankSeeHit(amount, from, kind) {
    if (!rankNow.on || !duel.active || from === localPlayerId || !(amount > 0)) return;
    const o = rankNow.ob,
        now = performance.now();
    o.n++;
    rankNow.dt += isAdminOneShotFrom(from) ? pvp.hp : Math.min(amount, pvp.hp);
    if (rankFree(from)) return;
    const cap = maxHitOf(kind) * 1.2 + 2;
    if (amount > cap) o.dm++;
    const iv = BOT_ARMORY[kind] && BOT_ARMORY[kind].interval;
    if (iv) {
        // 1秒間に当たった回数が、その武器で撃てる数を大きく超えていないか(まとめて届くことがあるので余裕を見る)
        const q = rankNow.hits[kind] || (rankNow.hits[kind] = []);
        q.push(now);
        while (q.length && now - q[0] > 1000) q.shift();
        if (q.length > (1 / iv) * 1.6 + 4) {
            o.rf++;
            q.length = 0;
        }
    }
}
function rankSeePos(id, x, z) {
    if (!rankNow.on || !duel.active || duel.teams[id] === duel.myTeam || rankFree(id)) return;
    const now = performance.now(),
        p = rankNow.pos;
    if (duelFreezeMovement || pvp.isDown || (remotePlayers[id] && remotePlayers[id].isDown)) {
        rankNow.pos = null;
        rankNow.free = now;
        return;
    }
    if (now - (rankNow.free || 0) < 2500) {
        rankNow.pos = null;
        return;
    } // ラウンドの始まりの移動は数えない
    if (!p) {
        rankNow.pos = { t: now, x, z };
        return;
    }
    if (now - p.t < 1000) return;
    const v = Math.hypot(x - p.x, z - p.z) / ((now - p.t) / 1000),
        o = rankNow.ob;
    if (now - p.t < 2500) {
        o.mx = Math.max(o.mx, Math.round(v));
        if (v > 45) o.sp++;
    }
    rankNow.pos = { t: now, x, z };
}
function rankTick() {
    if (rankNow.on && duel.active && rankAdminOn()) rankNow.ad = 1;
}
// ----- 報告 -----
function rankReport(won, how) {
    // how: 0=決着 1=自分が抜けた 2=相手が抜けた
    if (!rankNow.on || rankNow.sent) return;
    rankNow.sent = true;
    rankNow.on = false;
    const N = rankNow,
        sc = duel.scores || {},
        my = duel.myTeam,
        ot = my === 'A' ? 'B' : 'A';
    const body = {
        w: won ? 1 : 0,
        x: how | 0,
        ms: sc[my] || 0,
        os: sc[ot] || 0,
        t: N.t0 ? Math.round((Date.now() - N.t0) / 1000) : 0,
        dd: Math.round(N.dd),
        dt: Math.round(N.dt),
        ob: N.ob,
        ad: N.ad,
        ts: { '.sv': 'timestamp' },
    };
    accLsSet('breakline_rank_live_v1', null);
    const path = accPath('rankR/' + N.room, N.aid);
    const send = (n) =>
        accReq('PUT', path, body).then(
            () => rankPing(),
            (e) => {
                if (n < 6 && !(e.status === 401 || e.status === 403)) setTimeout(() => send(n + 1), 4000 * (n + 1));
            }
        );
    send(0);
    rankShowOut(null);
    const t0 = Date.now(),
        look = () => {
            if (acc.aid !== N.aid) return;
            accReq('GET', 'rankOut/' + N.room).then(
                (v) => {
                    if (v) {
                        N.out = v;
                        accFetchRank().then(() => {
                            rankShowOut(v);
                            accSyncUi();
                        });
                        return;
                    }
                    if (Date.now() - t0 < 6 * 60000) N.poll = setTimeout(look, Date.now() - t0 < 90000 ? 4000 : 15000);
                },
                () => {
                    N.poll = setTimeout(look, 10000);
                }
            );
        };
    N.poll = setTimeout(look, 5000);
}
function rankPing() {
    if (typeof RANK_GAS_URL !== 'undefined' && /^https:/.test(RANK_GAS_URL || ''))
        fetch(RANK_GAS_URL + '?op=tick', { mode: 'no-cors' }).catch(() => {});
}
function rankOnLeave() {
    rankReport(false, 1);
}
function rankShowOut(v) {
    const el = document.getElementById('rank-result');
    if (!el) return;
    if (!v) {
        el.className = 'show';
        el.innerHTML = '<b>ランク戦</b><span>結果を照合しています…(1分ほど)</span>';
        return;
    }
    const me = v.a && v.a.id === rankNow.aid ? v.a : v.b;
    let h = '<b>ランク戦</b>';
    if (v.st === 'ok' && me) {
        playSfx('rank_placement');
        const I = rankInfo(me.r),
            place = me.n < RANK_PLACE;
        h =
            (place ? '' : rankIcon(I.icon)) +
            '<div><b>' +
            (place ? '実力測定中(あと' + (RANK_PLACE - me.n) + '試合)' : I.name) +
            '</b><span class="' +
            (me.d >= 0 ? 'up' : 'dn') +
            '">' +
            (me.d >= 0 ? '+' : '') +
            me.d +
            ' pt' +
            (place ? '' : '(' + Math.round(me.r) + ')') +
            '</span></div>';
        if (!duel.active) lobbyDrinkToast('ランク戦: ' + (me.d >= 0 ? '+' : '') + me.d + 'pt ' + (place ? '' : I.name));
    } else
        h +=
            '<span>' +
            (v.st === 'hold' ? '2人の報告が合わないため、管理者の確認待ちです' : 'この試合は無効になりました') +
            '</span>';
    el.className = 'show';
    el.innerHTML = h;
}
function rankHideOut() {
    const el = document.getElementById('rank-result');
    if (el) el.className = '';
    document.body.classList.remove('rank-match');
    rankNow.on = false;
}
// ----- 管理者: 保留の試合 -----
function rankLoadHolds() {
    return accAnonReq('GET', 'rankHold').then((v) => v || {});
}
function rankVerdict(room, v) {
    return accAnonReq('PUT', 'rankVerdict/' + room, v).then(() => rankPing());
}
