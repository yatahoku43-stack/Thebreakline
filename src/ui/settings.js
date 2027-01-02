const settingsOverlayEl = document.getElementById('settings-overlay');
const settingsUsernameInputEl = document.getElementById('settings-username-input');
const settingsUsernameSaveBtnEl = document.getElementById('settings-username-save-btn');
// 設定の画面
// CFG_UI の表から行を作る。行 = [キー, 名前, 絵, 説明, 足す物]。キーは CFG_T か CFG_X(前からの設定)の名前
// 足す物: in=字下げ / if=出す条件 / f=数字の見せ方 / st=刻み / opt=選ぶ物の名前 / pv=右の見本 / go=押した時 / btn=ボタンの文字
const cfgPct = (v) => Math.round(v) + '%',
    cfgNum = (v) => String(Math.round(v * 100) / 100);
const CFG_X = {
    vMaster: { g: () => VOLUME_SETTINGS.master, s: (v) => setVolumeSetting('master', v), d: 100, r: [0, 100] },
    vSfx: { g: () => VOLUME_SETTINGS.sfx, s: (v) => setVolumeSetting('sfx', v), d: 100, r: [0, 100] },
    vBgm: { g: () => VOLUME_SETTINGS.bgm, s: (v) => setVolumeSetting('bgm', v), d: 100, r: [0, 100] },
    vStep: { g: () => VOLUME_SETTINGS.step, s: (v) => setVolumeSetting('step', v), d: 100, r: [0, 100] },
    vSlide: { g: () => VOLUME_SETTINGS.slide, s: (v) => setVolumeSetting('slide', v), d: 60, r: [0, 100] },
    sens: { g: () => Math.round(LOOK_SENSITIVITY * 100), s: (v) => setLookSensitivity(v / 100), d: 100, r: [20, 300] },
    perf: { g: () => PERF_HUD_ENABLED, s: (v) => setPerfHudEnabled(v), d: false },
    quality: { g: () => renderQuality, s: (v) => setRenderQuality(v), d: 'max', o: ['max', 'high', 'mid', 'low'] },
};
const CFG_IC = {
    // 24×24。塗りは currentColor
    bulb: 'M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2zM9 18.5h6V20H9zM10 21h4v1.5h-4z',
    check: 'M3 3h6v6H3zM15 3h6v6h-6zM9 9h6v6H9zM3 15h6v6H3zM15 15h6v6h-6z',
    burst: 'M12 1l2.3 5.4L19 3l-1 5.8 5-.3-4 4 4 3.5-5.5.5L18 22l-5-3-3 4-1-5-5.5 1.5L6 15l-5-2 5-2.5L3 5l6 2z',
    clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM11 7h2v4.6l3.2 2-1 1.7L11 12.7z',
    wifi: 'M2 9a15 15 0 0 1 20 0l-2 2.2a12 12 0 0 0-16 0zM6 13.2a9 9 0 0 1 12 0l-2 2.2a6 6 0 0 0-8 0zM12 16.5l3 2.5-3 3-3-3z',
    film: 'M2 8h12v11H2zM15 12l7-4v11l-7-4zM5 2.5a2.5 2.5 0 1 0 .1 0zM11 2.5a2.5 2.5 0 1 0 .1 0z',
    cross: 'M11 2h2v7h-2zM11 15h2v7h-2zM2 11h7v2H2zM15 11h7v2h-7zM11 11h2v2h-2z',
    scope: 'M11 1h2v3.1A8 8 0 0 1 19.9 11H23v2h-3.1A8 8 0 0 1 13 19.9V23h-2v-3.1A8 8 0 0 1 4.1 13H1v-2h3.1A8 8 0 0 1 11 4.1zM11 6.1A6 6 0 0 0 6.1 11H9v2H6.1a6 6 0 0 0 4.9 4.9V15h2v2.9a6 6 0 0 0 4.9-4.9H15v-2h2.9A6 6 0 0 0 13 6.1V9h-2z',
    hor: 'M1 12l6-6v4h10V6l6 6-6 6v-4H7v4z',
    ver: 'M12 1l6 6h-4v10h4l-6 6-6-6h4V7H6z',
    zoom: 'M10 2a8 8 0 1 0 4.9 14.3L20.6 22 22 20.6l-5.7-5.7A8 8 0 0 0 10 2zm0 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z',
    shoe: 'M3 4h7l1 6 9 4q2 1 2 4v2H2v-8zM1 7h1.5v1.5H1z',
    eye: 'M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
    pad4: 'M12 1l3.5 4h-7zM12 23l-3.5-4h7zM1 12l4-3.5v7zM23 12l-4 3.5v-7zM8 8h8v8H8z',
    tag: 'M2 4h20v12h-8l-2 4-2-4H2zM5 7v2h14V7zM5 11v2h9v-2z',
    home: 'M12 2L1 12h3v10h6v-6h4v6h6V12h3z',
    gun: 'M2 8h15V6h2v2h3v3h-8l-1 2h-2v5H7l1.5-7H5v4H2z',
    win: 'M2 3h20v18H2zm2.5 5v10.5h15V8z',
    man: 'M12 1a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM7 9h10l2 8h-2.5L15 13v10h-2.3v-6h-1.4v6H9V13l-1.5 4H5z',
    sun: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4 5.4L5.4 4l2.8 2.8-1.4 1.4zM15.8 17.2l1.4-1.4L20 18.6 18.6 20zM18.6 4L20 5.4l-2.8 2.8-1.4-1.4zM6.8 15.8l1.4 1.4L5.4 20 4 18.6z',
    reset: 'M12 4a8 8 0 0 1 7.7 6H22l-4 5-4-5h2.7A5.2 5.2 0 0 0 8 8.6L6 6.7A8 8 0 0 1 12 4zM6 9l4 5H7.3A5.2 5.2 0 0 0 16 15.4l2 1.9A8 8 0 0 1 4.3 14H2z',
    vol: 'M2 8h5l6-5v18l-6-5H2zM15 8a5 5 0 0 1 0 8zM16.5 4a9 9 0 0 1 0 16v-2.3a7 7 0 0 0 0-11.4z',
    mute: 'M2 8h5l6-5v18l-6-5H2zM15.5 8l2-0 1.5 2.5L20.5 8h2l-2.5 4 2.5 4h-2L19 13.5 17.5 16h-2l2.5-4z',
    note: 'M8 3l13-2v15a3.5 3 0 1 1-2.5-3V6.5L10.5 8v11A3.5 3 0 1 1 8 16z',
    star: 'M12 1l3 7.5 8 .5-6.2 5.1L19 22l-7-4.5L5 22l2.2-7.9L1 9l8-.5z',
    skull: 'M12 1a9 9 0 0 0-5 16.5V21h10v-3.5A9 9 0 0 0 12 1zM8.5 9a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM12 14l1.3 2.5h-2.6z',
    gem: 'M12 1l7 8-7 14L5 9z',
    smile: 'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM7 8h3v3H7zm7 0h3v3h-3zM6 13h12a6 6 0 0 1-12 0z',
    bullet: 'M22 12q-3-5-9-5v10q6 0 9-5zM2 8h9v2H2zM5 11h6v2H5zM1 14h10v2H1z',
    list: 'M2 4h4v4H2zM8 4h14v4H8zM2 10h4v4H2zM8 10h14v4H8zM2 16h4v4H2zM8 16h14v4H8z',
    down: 'M13 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM9 9h6l2 5 4 1v2.5l-6-1.5-1-2-2 3 4 2v4h-2.6v-2.7L7 17zM3 9h2.5v6H8l-3.7 5L.5 15H3z',
    run: 'M14 1.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM7 7l7 .5 2.5 4L21 12v2.3l-5.8-.8-1-1.5-1.7 3.5 4 3V23h-2.7v-3.3l-4.5-2.7L7.5 21 2 22v-2.5l4-1 3.5-8L7.5 10 5 13.5 3 12z',
    fist: 'M4 9h3V6h3v3h1V5h3v4h1V6h3v4h1V8h2v8q-1 6-7 6h-4q-6-1-6-7z',
    wheel: 'M12 1q6 0 6 6v10q0 6-6 6t-6-6V7q0-6 6-6zm-1.2 4v5h2.4V5z',
    aim: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 3a6 6 0 1 1 0 12 6 6 0 0 1 0-12zm0 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM1 5l4-3v3H7v2H1zM23 19l-4 3v-3h-2v-2h6z',
    pull: 'M4 2h6v11a2 2 0 0 0 4 0V2h6v11a8 8 0 0 1-16 0zM5.5 3.5v3h3v-3zM15.5 3.5v3h3v-3z',
    cam: 'M8 4h8l2 3h4v13H2V7h4zm4 4.5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2.3a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4z',
    pad: 'M6 6h12q4 0 5 8t-3 6q-2-1-3-4H7q-1 3-3 4-4 2-3-6t5-8zm0 3v1.7H4.3v2H6v1.7h2v-1.7h1.7v-2H8V9zm10 0a1.3 1.3 0 1 0 .1 0zm3 3a1.3 1.3 0 1 0 .1 0z',
    stick: 'M12 1a5 5 0 1 1-1.5 9.8V15h3v-4.2A5 5 0 0 0 12 1zM4 16h16v6H4z',
    no: 'M3 3h18v18H3zm3 2.5v10.3L15.8 5.5zm2.2 13H18.5V8.2z',
    size: 'M2 2h20v20H2zm3 3v14h14V5zm8 1.5h5v5l-1.8-1.8-3.4 3.4-1.5-1.5 3.4-3.4zM6.5 12l4.5 4.5V18H6z',
    rot: 'M12 3a9 9 0 0 1 8.7 6.7L23 9l-2.5 5.5L16 11l2-.5A6.3 6.3 0 0 0 7 8L5 6a9 9 0 0 1 7-3zM3.5 9.5L8 13l-2 .5A6.3 6.3 0 0 0 17 16l2 2A9 9 0 0 1 3.3 14.3L1 15z',
    dash: 'M4 4h5v2.5H6.5V9H4zM15 4h5v5h-2.5V6.5H15zM4 15h2.5v2.5H9V20H4zM17.5 15H20v5h-5v-2.5h2.5z',
    hit: 'M3 3l6 4-2 2zM21 3l-4 6-2-2zM3 21l4-6 2 2zM21 21l-6-4 2-2z',
    dot: 'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
    drop: 'M12 1q8 9 8 14a8 8 0 0 1-16 0q0-5 8-14zm0 5v14a5.5 5.5 0 0 0 0-14z',
    brush: 'M14 2l8 8-5 2-5-5zM11 8l5 5-7 8q-3 2-6-1 4-1 3-5z',
    edit: 'M2 3h12v3H5v13h13v-6h3v9H2zM20 1l3 3-9 9-4 1 1-4z',
    hand: 'M8 3q2-1 2 1v6h1V2q0-1 1.5-1T14 2v8h1V4q2-1 2.5 0V12l1-1q2-1 2.5 1l-4 8q-1 3-5 3-6 0-7-6L3 10q1-2 3 0l2 4z',
    ammo: 'M4 9q0-5 2-7 2 2 2 7v12H4zM10 9q0-5 2-7 2 2 2 7v12h-4zM16 9q0-5 2-7 2 2 2 7v12h-4z',
    tap: 'M9 7a3 3 0 0 1 6 0v6l5 2q1 4-2 8h-7l-6-8q2-2 4 0zM6 7a6 6 0 0 1 12 0h-2a4 4 0 0 0-8 0z',
    gear: 'M10 1h4l.7 3 2 1 3-1 2 3.5-2.2 2.2v2.6l2.2 2.2-2 3.5-3-1-2 1L14 23h-4l-.7-5-2-1-3 1-2-3.5 2.2-2.2V9.7L2.3 7.5l2-3.5 3 1 2-1zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
    key: 'M2 5h20v14H2zm2.5 2.5v2.5H7V7.5zm4 0v2.5H11V7.5zm4 0v2.5H15V7.5zm4 0v2.5h3V7.5zm-12 6.5v2.5h15V14z',
    user: 'M12 1a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM2 23q0-9 10-9t10 9z',
    save: 'M11 2h2.5v9H17l-5 6-5-6h4zM3 15h2.5v4.5h13V15H21v7H3z',
};

function cfgIc(k) {
    return PAD_ICON[k] && !CFG_IC[k]
        ? '<svg class="cf-i" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#fff"/><g fill="#17181d" color="#17181d">' +
              PAD_ICON[k] +
              '</g></svg>'
        : '<svg class="cf-i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' +
              CFG_IC[k] +
              '"/></svg>';
}
const CFG_TAB_ART = {
    video: '<rect x="4" y="7" width="40" height="27" rx="3" fill="#1b1d24" stroke="#9aa3b5" stroke-width="2"/><path d="M7 10h34v21H7z" fill="#2aa7ff"/><path d="M7 31l10-12 7 8 6-6 11 10z" fill="#4fd36a"/><circle cx="34" cy="15" r="3.5" fill="#ffe25a"/><path d="M19 34h10l2 7H17z" fill="#7d8698"/>',
    audio: '<rect x="11" y="3" width="26" height="42" rx="4" fill="#2a2d36" stroke="#8a93a6" stroke-width="2"/><circle cx="24" cy="31" r="9" fill="#11131a" stroke="#c9d1e0" stroke-width="2"/><circle cx="24" cy="31" r="3.5" fill="#58c8ff"/><circle cx="24" cy="13" r="5" fill="#11131a" stroke="#c9d1e0" stroke-width="2"/>',
    game: '<path d="M13 14h22q7 0 9 14t-6 12q-4-2-6-7H16q-2 5-6 7-8 2-6-12t9-14z" fill="#343844" stroke="#9aa3b5" stroke-width="2"/><path d="M12 22h3v-3h4v3h3v4h-3v3h-4v-3h-3z" fill="#e8ecf5"/><circle cx="32" cy="21" r="2.6" fill="#ffcf3f"/><circle cx="37" cy="26" r="2.6" fill="#ff5a5a"/><circle cx="27" cy="26" r="2.6" fill="#4fb6ff"/>',
    cross: '<circle cx="24" cy="24" r="14" fill="none" stroke="#f02c34" stroke-width="5"/><path d="M21.5 2h5v13h-5zM21.5 33h5v13h-5zM2 21.5h13v5H2zM33 21.5h13v5H33z" fill="#f02c34"/><circle cx="24" cy="24" r="3.5" fill="#f02c34"/>',
    touch: '<rect x="6" y="3" width="25" height="40" rx="4" fill="#1b1d24" stroke="#9aa3b5" stroke-width="2"/><path d="M9 8h19v29H9z" fill="#2f86ff"/><circle cx="15" cy="30" r="4" fill="#fff" opacity=".8"/><path d="M27 20q3-2 4 1l2 8 8 2q3 1 2 5l-2 9H29l-7-9q0-4 4-2l3 2z" fill="#ffd9b8" stroke="#6b4a33" stroke-width="1.5"/>',
    acct: '<path d="M6 46q0-17 18-17t18 17z" fill="#2c6fe0"/><circle cx="24" cy="16" r="12" fill="#f0f2f7" stroke="#23252d" stroke-width="2"/><path d="M12 14q12-7 24 0v5q-12-5-24 0z" fill="#23252d"/>',
};
const CFG_ON = { aaCustom: () => cfg.aa === 'custom' },
    cfgYes = { 0: 'なし' };
const CFG_UI = [
    {
        id: 'video',
        name: 'ビデオ',
        rows: [
            ['#', 'パフォーマンス'],
            [
                'quality',
                '画質',
                'win',
                '画面と影の細かさです。下げるほど軽くなります。「最高」が標準です。',
                { opt: { max: '最高', high: '高', mid: '標準', low: '低' } },
            ],
            ['liteLight', '照明を軽くする', 'bulb', '太陽の影を描かなくして、動きを軽くします。'],
            [
                'liteTex',
                'テクスチャを軽くする',
                'check',
                '斜めから見た床や壁の細かさを下げます。スマホで効きやすい設定です。',
            ],
            ['liteFx', 'エフェクトを軽くする', 'burst', '弾が当たった時の火花や破片の数を減らします。'],
            [
                'fps',
                'フレームレートの上限',
                'clock',
                '1秒あたりの描画の回数に上限を付けます。端末が熱くなる時や、電池を長持ちさせたい時に使えます。',
                { opt: { 0: '制限なし', 60: '60', 30: '30' } },
            ],
            [
                'perf',
                'ping / FPS を表示',
                'wifi',
                'ロビーにいる間、画面の右上に通信の往復時間と、1秒あたりの描画の回数を表示します。',
            ],
            ['#', 'カメラ'],
            ['sens', '感度', 'film', '視点を動かす速さです。下の5つの基準になります。', { f: cfgPct, st: 5 }],
            [
                'sensAds',
                '構えている時',
                'cross',
                '構えている間の感度です。上の感度に掛かります。',
                { in: 1, f: cfgPct, st: 5 },
            ],
            [
                'sensScope',
                'スコープを使っている時',
                'scope',
                'スナイパーとクロスボウのスコープをのぞいている間の感度です。',
                { in: 1, f: cfgPct, st: 5 },
            ],
            ['sensX', '横', 'hor', '左右だけの感度です。', { in: 1, f: cfgPct, st: 5 }],
            ['sensY', '縦', 'ver', '上下だけの感度です。', { in: 1, f: cfgPct, st: 5 }],
            ['invX', '左右を反転', 'hor', '左右の視点の動きを逆にします。', { in: 1 }],
            ['invY', '上下を反転', 'ver', '上下の視点の動きを逆にします。', { in: 1 }],
            [
                'fov',
                '視野角',
                'zoom',
                '一度に見える広さです。広げるほど周りが見えて、遠くの敵は小さくなります。',
                { f: cfgNum },
            ],
            [
                'fovFx',
                '動きに合わせて広げる',
                'shoe',
                '走っている時と滑っている時に、視野を少しだけ広げて速さを感じやすくします。',
                { in: 1 },
            ],
            [
                'fovAds',
                'スコープなしの武器',
                'cross',
                '構えた時に画面が寄る強さです。0%にすると寄りません。',
                { in: 1, f: cfgPct, st: 5 },
            ],
            [
                'fovScope',
                'スコープ付きの武器',
                'scope',
                'スコープをのぞいた時に画面が寄る強さです。100%が本来の倍率です。',
                { in: 1, f: cfgPct, st: 5 },
            ],
            ['shake', 'カメラの揺れ', 'burst', '爆発などで画面が揺れる動きです。'],
            ['#', 'インターフェース'],
            ['noHud', 'HUDを隠す', 'eye', '体力や武器の枠などの表示を隠します。スマホの操作ボタンは残ります。'],
            [
                'hudPad',
                'HUDの余白',
                'pad4',
                '画面の端の表示を、少し内側へ寄せます。画面の角が丸い端末や、大きな画面で見やすくなります。',
                { opt: { 0: 'なし', 12: '小', 24: '中', 40: '大' } },
            ],
            [
                'lobbyTag',
                'ロビーの名札',
                'tag',
                'ロビーで、ほかのプレイヤーの頭の上に名前を出すかどうかです。',
                { opt: { name: '名前', none: 'なし' } },
            ],
            ['#', 'グラフィックス'],
            [
                'noDeco',
                'ロビーの飾りを隠す',
                'home',
                '季節の飾りと、外を飛ぶ飛行船を出さなくして、ロビーを軽くします。',
            ],
            ['ink', '武器の縁取り', 'gun', '手に持っている武器のまわりに、黒い線を付けます。'],
            ['noMuzzle', '銃口の光を隠す', 'sun', '撃った時に銃口で光る表示を出しません。'],
            [
                'vwBg',
                '武器の背景',
                'win',
                'ロードアウトの画面で、武器の後ろに見える背景です。武器だけを撮りたい時に使えます。',
                { opt: { std: '標準', black: '黒', white: '白', green: '緑', blue: '青' } },
            ],
            ['#', 'アクセシビリティ'],
            [
                'hurt',
                'ダメージを受けた時の光',
                'man',
                '撃たれた時に、画面全体が光る強さです。',
                { opt: { on: '標準', weak: '弱め', off: 'なし' }, pv: 'hurt' },
            ],
            ['hurtCol', '色', 'brush', '撃たれた時に光る色です。', { in: 1, if: () => cfg.hurt !== 'off', pv: 'hurt' }],
            ['hitGlow', '当てた相手を光らせる', 'man', '弾が当たった相手の輪郭が、一瞬だけ光ります。'],
            ['hitGlowA', '光の色', 'brush', '当たった瞬間の次に見える色です。', { in: 1, if: () => cfg.hitGlow }],
            ['hitGlowB', '当たった瞬間の色', 'brush', '当たった瞬間の色です。', { in: 1, if: () => cfg.hitGlow }],
            [
                'darkFlash',
                '閃光弾を暗くする',
                'sun',
                '閃光弾を見た時の画面を、白ではなく黒にします。見えなくなる長さは同じです。',
            ],
            [
                '!',
                'リセット',
                'reset',
                '「ビデオ」の設定を、全部初めの値に戻します。2回続けて押してください。',
                { go: 'reset' },
            ],
        ],
    },
    {
        id: 'audio',
        name: 'オーディオ',
        rows: [
            [
                'vMaster',
                'マスター音量',
                'vol',
                'すべての音の大きさです。下の音量には、これが掛かります。',
                { f: cfgPct },
            ],
            ['vBgm', '音楽の音量', 'note', 'ロビーで流れる曲の大きさです。', { in: 1, f: cfgPct }],
            ['volFin', 'フィニッシャーの音量', 'star', '敵を倒した時に出る演出の音です。', { in: 1, f: cfgPct, st: 5 }],
            [
                'muteFin',
                'ほかの人のフィニッシャーを消音',
                'mute',
                'ほかの人が出したフィニッシャーの音を鳴らしません。',
                { in: 2 },
            ],
            ['volKill', 'キルサウンドの音量', 'skull', '敵を倒した時に鳴る音です。', { in: 1, f: cfgPct, st: 5 }],
            ['muteKill', 'ほかの人のキルサウンドを消音', 'mute', 'ほかの人のキルサウンドを鳴らしません。', { in: 2 }],
            ['vSfx', '効果音の音量', 'sun', '銃声や足音など、効果音全体の大きさです。', { in: 1, f: cfgPct }],
            [
                'vStep',
                '自分の足音',
                'shoe',
                '自分の足音だけの大きさです。敵の足音は変わりません。',
                { in: 2, f: cfgPct },
            ],
            [
                'vSlide',
                '自分のスライディング音',
                'slide',
                '自分が滑る音だけの大きさです。敵の音は変わりません。',
                { in: 2, f: cfgPct },
            ],
            [
                '!',
                'リセット',
                'reset',
                '「オーディオ」の設定を、全部初めの値に戻します。2回続けて押してください。',
                { go: 'reset' },
            ],
        ],
    },
    {
        id: 'game',
        name: 'ゲーム',
        rows: [
            ['#', 'ゲームプレイ'],
            ['dmg', 'ダメージの数字', 'burst', '弾を当てた時に、与えたダメージの数字を出します。', { pv: 'dmg' }],
            ['dmgCol', '色', 'brush', '体に当てた時の数字の色です。', { in: 1, if: () => cfg.dmg, pv: 'dmg' }],
            [
                'dmgHead',
                '頭に当てた時の色',
                'brush',
                '頭に当てた時の数字の色です。',
                { in: 1, if: () => cfg.dmg, pv: 'dmg' },
            ],
            [
                'sig',
                'シグナル',
                'gem',
                'チーム戦で、味方が「ここ」と示した場所を表示します。マウスとキーボードでは、真ん中のボタンかシグナルのキーで、自分が見ている場所を味方に示せます。射撃場では、自分だけに見えます。',
            ],
            ['hideAlly', '味方の名前を隠す', 'smile', 'チーム戦で、味方の頭の上の名前を出しません。'],
            [
                'chAnim',
                '照準のアニメーション',
                'cross',
                '撃った時に、クロスヘアが跳ねて広がる動きです。',
                { pv: 'cross' },
            ],
            ['tracer', '弾の軌跡', 'bullet', '飛んでいる弾の光の線です。矢や投げた武器は、消しても見えます。'],
            ['#', 'インターフェース'],
            [
                'loView',
                '武器の選択画面',
                'list',
                '武器を選ぶ時の並べ方です。',
                { opt: { grid: 'グリッド', list: 'リスト' } },
            ],
            [
                'hud',
                'ゲーム中の表示',
                'win',
                '「シンプル」は、武器の名前や構えた時の四隅の暗さなどの飾りを省きます。',
                { opt: { std: '標準', simple: 'シンプル' } },
            ],
            ['#', '操作方法'],
            [
                'adsHold',
                '押している間だけ構える',
                'scope',
                'オンにすると、ボタンを押している間だけ構えます。オフの時は、押すたびに切り替わります。',
            ],
            [
                'crouchHold',
                '押している間だけしゃがむ',
                'down',
                'オンにすると、ボタンを押している間だけしゃがみます。オフの時は、押すたびに切り替わります。',
            ],
            [
                'autoRun',
                '自動で走る',
                'run',
                'オンの時は、動くだけで走ります。オフにすると歩きが基本になり、PCでは Shift、スマホではスティックを一番端まで倒すと走ります。',
            ],
            [
                'runToggle',
                '走るキーを切り替え式にする',
                'run',
                '走るキーを1回押すと走り続け、もう1回押すと歩きに戻ります。',
                { in: 1, if: () => !cfg.autoRun && !isMobileDevice() },
            ],
            [
                'easySlide',
                'かんたんスライド',
                'slide',
                '空中でスライドのボタンを押しておくと、着地した瞬間に滑ります。',
            ],
            [
                'quickKeep',
                'クイックメレーの持ち続け',
                'melee',
                'クイックメレーのボタンを押し続けると、攻撃の後もそのまま近接武器を持ちます。',
            ],
            [
                'quickWin',
                '押し続ける時間',
                'clock',
                '持ち続けるまでに、ボタンを押しておく秒数です。',
                { in: 1, if: () => cfg.quickKeep, f: cfgNum, st: 0.05 },
            ],
            [
                'wheel',
                'ホイールで武器を切り替える',
                'wheel',
                'マウスのホイールを上下に回して、武器を持ち替えます。',
                { if: () => !isMobileDevice() },
            ],
            ['#', 'エイムアシスト', () => isMobileDevice()],
            [
                'aa',
                'エイムアシスト',
                'aim',
                '画面をなぞる操作を助けます。スマホとタブレットだけで使えます。指を動かしている時や移動中に、照準が敵の体の近くにある時だけ働きます。頭には寄りません。',
                {
                    if: () => isMobileDevice(),
                    opt: { off: 'オフ', weak: '弱め', std: '標準', strong: '強め', custom: 'カスタム' },
                },
            ],
            [
                'aaSlow',
                '減速',
                'aim',
                '照準が敵の上を通る時に、視点の動きがゆっくりになる強さです。',
                { in: 1, if: () => isMobileDevice() && CFG_ON.aaCustom(), f: cfgPct, st: 5 },
            ],
            [
                'aaTrack',
                '追いかける力',
                'run',
                '敵が横に動いた時に、視点がいっしょに動く強さです。',
                { in: 1, if: () => isMobileDevice() && CFG_ON.aaCustom(), f: cfgPct, st: 5 },
            ],
            [
                'aaPull',
                '引き寄せる力',
                'pull',
                '敵のすぐ横に照準がある時に、体の端まで寄る強さです。',
                { in: 1, if: () => isMobileDevice() && CFG_ON.aaCustom(), f: cfgPct, st: 5 },
            ],
            ['#', 'アクセシビリティ'],
            [
                'view3',
                '三人称カメラ',
                'cam',
                'ロビーに入った時の視点です。「そのまま」では、最後に選んだ視点が続きます。試合はいつも一人称です。',
                { opt: { last: 'そのまま', fp: '一人称', tp: '三人称' } },
            ],
            [
                'dead',
                'スティックの遊び',
                'pad',
                '移動スティックを少し倒しただけでは動かない範囲です。勝手に歩いてしまう時に広げてください。',
                { f: cfgPct },
            ],
            [
                'input',
                '操作方法',
                'stick',
                '操作のしかたを固定します。「自動」は、最後に使った方に合わせます。',
                { opt: { auto: '自動', touch: 'タッチ操作', mouse: 'マウスとキーボード' } },
            ],
            ['#', 'キーの割り当て', () => !isMobileDevice()],
            ['@keys'],
            [
                '!',
                'リセット',
                'reset',
                '「ゲーム」の設定を、全部初めの値に戻します。キーの割り当ても戻ります。2回続けて押してください。',
                { go: 'reset' },
            ],
        ],
    },
    {
        id: 'cross',
        name: 'クロスヘア',
        pv: 'cross',
        rows: [
            ['#', 'クロスヘア'],
            ['chOff', 'クロスヘアを消す', 'no', '照準をまったく表示しません。'],
            ['chScale', '大きさ', 'size', '全体の大きさです。', { in: 1, f: cfgPct, st: 5 }],
            ['chRot', '回転', 'rot', '全体を傾ける角度です。45にすると×の形になります。', { in: 1, f: cfgNum }],
            [
                'chStatic',
                '固定',
                'cross',
                '歩いた時や撃った時に、広がらなくします。本当の弾の散らばりは変わりません。',
                { in: 1 },
            ],
            ['chAds', '構えている時に表示', 'scope', '銃を構えている間も表示します。', { in: 1 }],
            ['chInsp', '武器を眺めている時に表示', 'zoom', '武器を眺めている間も表示します。', { in: 1 }],
            [
                'chOver',
                '専用の照準を使わない',
                'dash',
                'ショットガンの四角い照準など、武器ごとの形を使わずに、いつものクロスヘアにそろえます。',
                { in: 1 },
            ],
            ['chBar', '線を表示', 'cross', '上下左右の4本の線です。', { in: 1 }],
            ['chCol', '色', 'brush', '線の色です。', { in: 2, if: () => cfg.chBar }],
            ['chGap', '間隔', 'cross', '真ん中から線までの空きです。', { in: 2, if: () => cfg.chBar, f: cfgNum }],
            ['chLen', '長さ', 'cross', '線の長さです。', { in: 2, if: () => cfg.chBar, f: cfgNum }],
            ['chTh', '太さ', 'cross', '線の太さです。', { in: 2, if: () => cfg.chBar, f: cfgNum }],
            [
                'chAlpha',
                '透明度',
                'drop',
                '数字が大きいほど、線がうすくなります。',
                { in: 2, if: () => cfg.chBar, f: cfgPct, st: 5 },
            ],
            ['chDot', '点を表示', 'dot', '真ん中の点です。', { in: 1 }],
            ['chDotCol', '色', 'brush', '点の色です。', { in: 2, if: () => cfg.chDot }],
            ['chDotSize', '大きさ', 'dot', '点の大きさです。', { in: 2, if: () => cfg.chDot, f: cfgNum }],
            [
                'chDotAlpha',
                '透明度',
                'drop',
                '数字が大きいほど、点がうすくなります。',
                { in: 2, if: () => cfg.chDot, f: cfgPct, st: 5 },
            ],
            [
                'chEdge',
                '影を付ける',
                'dash',
                '線と点のまわりに黒い影を付けて、明るい場所でも見やすくします。',
                { in: 1 },
            ],
            ['#', '当てた印'],
            [
                'hm',
                '当てた印を表示',
                'hit',
                '弾が当たった時に、クロスヘアのまわりに出る4つの印です。',
                { in: 1, pv: 'hit' },
            ],
            [
                'hmAlpha',
                '透明度',
                'drop',
                '体に当てた時の印のうすさです。',
                { in: 2, if: () => cfg.hm, f: cfgPct, st: 5, pv: 'hit' },
            ],
            ['hmCol', '色', 'brush', '体に当てた時の印の色です。', { in: 2, if: () => cfg.hm, pv: 'hit' }],
            [
                'hmHAlpha',
                '頭に当てた時の透明度',
                'drop',
                '頭に当てた時の印のうすさです。',
                { in: 2, if: () => cfg.hm, f: cfgPct, st: 5, pv: 'hith' },
            ],
            [
                'hmHCol',
                '頭に当てた時の色',
                'brush',
                '頭に当てた時の印の色です。',
                { in: 2, if: () => cfg.hm, pv: 'hith' },
            ],
            ['#', 'スコープ'],
            ['ssBar', '線を表示', 'scope', 'スナイパーのスコープの中の線です。', { in: 1, pv: 'scope' }],
            ['ssDot', '点を表示', 'scope', 'スナイパーのスコープの真ん中の点です。', { in: 1, pv: 'scope' }],
            ['ssCol', '色', 'brush', 'スコープの真ん中の点の色です。', { in: 2, if: () => cfg.ssDot, pv: 'scope' }],
            [
                '!',
                'リセット',
                'reset',
                '「クロスヘア」の設定を、全部初めの値に戻します。2回続けて押してください。',
                { go: 'reset' },
            ],
        ],
    },
    {
        id: 'touch',
        name: 'タッチ',
        show: () => isMobileDevice() || blHasTouch(),
        rows: [
            ['>', 'レイアウトエディタ', 'edit', 'ボタンを動かしたり、大きさを変えたりします。', { go: 'hud' }],
            [
                'lefty',
                '左利きモード',
                'fist',
                '移動スティックと操作ボタンの左右を入れ替えます。レイアウトエディタの中では、右利きの並びのまま動かします。',
            ],
            [
                'padScope',
                '構えている時は濃くする',
                'scope',
                '構えている間だけ、ボタンを透けない濃さにします。',
                { pv: 'pad' },
            ],
            [
                'padAlpha',
                'ボタンの透明度',
                'drop',
                '数字が大きいほど、ボタンが透けます。',
                { f: cfgPct, st: 5, pv: 'pad' },
            ],
            [
                'padLook',
                'ボタンを押したまま視点を動かす',
                'hand',
                'ボタンを押した指をそのまま動かして、視点を動かせる範囲です。',
                { opt: { fire: '発射だけ', all: 'すべて', off: 'なし' } },
            ],
            ['slotAm', '武器の残弾を表示', 'ammo', '武器の枠の中に、残りの弾の数を出します。'],
            ['@btns'],
            [
                '!',
                'リセット',
                'reset',
                '「タッチ」の設定を、全部初めの値に戻します。ボタンの場所と大きさは、そのまま残ります。2回続けて押してください。',
                { go: 'reset' },
            ],
        ],
    },
    { id: 'acct', name: 'アカウント', rows: [] },
];
const CFG_BTNS = [
    ['fire', '攻撃', 'fire'],
    ['ads', '構える', 'ads'],
    ['reload', 'リロード', 'reload'],
    ['jump', 'ジャンプ', 'jump'],
    ['slide', 'スライド・しゃがみ', 'slide'],
    ['inspect', '武器を眺める', 'inspect'],
    ['quickMelee', 'クイックメレー', 'melee'],
    ['quickUtility', 'クイックユーティリティ', 'nade'],
    ['view', '視点の切り替え', 'view'],
    ['joystick', '移動スティック', 'stick'],
    ['slots', '武器の枠', 'list'],
];
var cfgUi = { tab: 'video', sel: null, top: {}, rows: {}, arm: 0, map: null, t0: performance.now() };
const cfgEl = (s) => settingsOverlayEl.querySelector(s);
function cfgMeta(k) {
    // 行の中身: 今の値・初めの値・種類
    if (k.startsWith('b:')) {
        // b:<ボタン>:off / c / a / s
        const [, id, f] = k.split(':'),
            b = cfg.btn[id] || {},
            put = (o) => {
                const n = Object.assign({}, cfg.btn);
                n[id] = Object.assign({ off: false, c: false, a: 0 }, b, o);
                if (!n[id].off && !n[id].c) delete n[id];
                cfgSet('btn', n);
            };
        if (f === 'off') return { v: !b.off, d: true, set: (v) => put({ off: !v }) };
        if (f === 'c')
            return {
                v: !!b.c,
                d: false,
                set: (v) => {
                    put({ c: v, a: v ? cfg.padAlpha : 0 });
                    if (!v) cfgBtnSize(id, 1);
                },
            };
        if (f === 'a') return { v: b.a || 0, d: 0, r: [0, 90], set: (v) => put({ a: v }) };
        return {
            v: Math.round(getHudScale(id) * 100),
            d: 100,
            r: [HUD_SCALE_MIN * 100, HUD_SCALE_MAX * 100],
            set: (v) => cfgBtnSize(id, v / 100),
        };
    }
    const X = CFG_X[k];
    if (X) return { v: X.g(), d: X.d, r: X.r, o: X.o, set: X.s };
    const T = CFG_T[k];
    return {
        v: cfg[k],
        d: T[0],
        r: typeof T[0] === 'number' ? [T[1], T[2]] : null,
        o: Array.isArray(T[1]) ? T[1] : null,
        set: (v) => cfgSet(k, v),
    };
}

function cfgBtnSize(id, s) {
    const v = hudLayout[id] || { x: 0, y: 0, s: 1 };
    hudLayout[id] = { x: v.x, y: v.y, s };
    hudLayout = sanitizeHudLayout(hudLayout);
    saveHudLayout();
    applyHudLayout();
}

function cfgRows(t) {
    // 表に、キーの割り当てとボタンごとの欄を足した物
    const out = [];
    for (const r of t.rows) {
        if (r[0] === '@keys') {
            if (!isMobileDevice())
                for (const b of CFG_BIND)
                    out.push([
                        'k:' + b[0],
                        b[1],
                        'key',
                        '押すと、次に押したキーに替わります。Esc でやめます。ほかで使っているキーを選ぶと、入れ替わります。',
                    ]);
        } else if (r[0] === '@btns')
            for (const [id, n, ic] of CFG_BTNS) {
                out.push(['#', n, null, ic]);
                if (id === 'fire')
                    out.push([
                        'tapFire',
                        'ダブルタップで攻撃',
                        'tap',
                        '画面の右側を2回続けて触ると攻撃します。2回目を押し続けている間は、撃ち続けます。',
                        { in: 1 },
                    ]);
                const pv = 'pad:' + ic;
                if (id !== 'joystick' && id !== 'slots')
                    out.push(['b:' + id + ':off', '有効', 'eye', 'このボタンを出すかどうかです。', { in: 1, pv }]);
                out.push([
                    'b:' + id + ':c',
                    'カスタム',
                    'gear',
                    'このボタンだけ、透明度と大きさを決めます。',
                    { in: 1, pv },
                ]);
                if ((cfg.btn[id] || {}).c)
                    out.push(
                        [
                            'b:' + id + ':a',
                            '透明度',
                            'drop',
                            'このボタンだけの透明度です。',
                            { in: 2, f: cfgPct, st: 5, pv },
                        ],
                        [
                            'b:' + id + ':s',
                            '大きさ',
                            'size',
                            'このボタンだけの大きさです。',
                            { in: 2, f: cfgPct, st: 5, pv },
                        ]
                    );
            }
        else out.push(r);
    }
    return out;
}
const cfgKeyName = (c) =>
    ({
        Space: 'スペース',
        ShiftLeft: '左 Shift',
        ShiftRight: '右 Shift',
        ControlLeft: '左 Ctrl',
        ControlRight: '右 Ctrl',
        AltLeft: '左 Alt',
        AltRight: '右 Alt',
        Backquote: '`',
        Minus: '-',
        Equal: '=',
        BracketLeft: '[',
        BracketRight: ']',
        Semicolon: ';',
        Quote: "'",
        Comma: ',',
        Period: '.',
        Slash: '/',
        Backslash: '\\',
        CapsLock: 'Caps Lock',
        ArrowUp: '↑',
        ArrowDown: '↓',
        ArrowLeft: '←',
        ArrowRight: '→',
    })[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'テンキー ');
function cfgRowHtml(r) {
    const k = r[0],
        o = r[4] || {},
        kind = k[0];
    if (kind === '#') return '<div class="cf-h">' + (r[3] ? cfgIc(r[3]) : '') + r[1] + '</div>';
    const E = pnEsc,
        head = (ctl, rs) =>
            '<div class="cf-row in' +
            (o.in || 0) +
            (k === cfgUi.sel ? ' sel' : '') +
            (kind === '!' || kind === '>' ? ' act' : '') +
            '" data-k="' +
            k +
            '"><div class="cf-t">' +
            (rs
                ? '<button type="button" class="cf-rs" aria-label="初めの値に戻す">' + cfgIc('reset') + '</button>'
                : '') +
            cfgIc(r[2]) +
            '<div class="cf-n">' +
            r[1] +
            (kind === '!' || kind === '>' ? '<small>' + r[3] + '</small>' : '') +
            '</div>' +
            ctl[0] +
            '</div>' +
            (ctl[1] || '') +
            '<p class="cf-d">' +
            r[3] +
            '</p></div>';
    if (kind === '!')
        return head(['<button type="button" class="cf-b red" data-go="reset">' + cfgIc('reset') + '</button>']);
    if (kind === '>')
        return head([
            '<button type="button" class="cf-b blue" data-go="' +
                o.go +
                '"><svg class="cf-i" viewBox="0 0 24 24"><path fill="currentColor" d="M3 9h9V4l9 8-9 8v-5H3z"/></svg></button>',
        ]);
    if (k.startsWith('k:')) {
        const id = k.slice(2),
            c = cfgCodeOf(id);
        return head(
            [
                '<button type="button" class="cf-key' +
                    (cfgUi.wait === id ? ' wait' : '') +
                    '">' +
                    (cfgUi.wait === id ? 'キーを押す' : E(cfgKeyName(c))) +
                    '</button>',
            ],
            !!cfg.keys[id]
        );
    }
    const m = cfgMeta(k),
        rs = m.v !== m.d && typeof m.v !== 'boolean';
    if (typeof m.d === 'boolean')
        return head([
            '<button type="button" class="cf-sw' +
                (m.v ? ' on' : '') +
                '" role="switch" aria-checked="' +
                m.v +
                '" aria-label="' +
                r[1] +
                '"></button>',
        ]);
    if (m.o)
        return head(
            [
                '<select class="cf-sel" aria-label="' +
                    r[1] +
                    '">' +
                    m.o
                        .map(
                            (v) =>
                                '<option value="' +
                                v +
                                '"' +
                                (v === m.v ? ' selected' : '') +
                                '>' +
                                o.opt[v] +
                                '</option>'
                        )
                        .join('') +
                    '</select>',
            ],
            rs
        );
    if (m.r)
        return head(
            [
                '<div class="cf-num"><div class="cf-st"><button type="button" data-d="1" aria-label="上げる">▲</button><button type="button" data-d="-1" aria-label="下げる">▼</button></div><output>' +
                    o.f(m.v) +
                    '</output></div>',
                '<input type="range" min="' +
                    m.r[0] +
                    '" max="' +
                    m.r[1] +
                    '" step="' +
                    (o.st && o.st < 1 ? o.st : 1) +
                    '" value="' +
                    m.v +
                    '" aria-label="' +
                    r[1] +
                    '">',
            ],
            rs
        );
    const lum =
        parseInt(m.v.slice(1, 3), 16) * 0.3 + parseInt(m.v.slice(3, 5), 16) * 0.6 + parseInt(m.v.slice(5), 16) * 0.1;
    return head(
        [
            '<label class="cf-col" style="background:' +
                m.v +
                ';color:' +
                (lum > 150 ? '#b9bec9' : '#fff') +
                '">' +
                cfgIc('brush') +
                '<input type="color" value="' +
                m.v +
                '" aria-label="' +
                r[1] +
                '"></label>',
        ],
        rs
    );
}

function cfgUiDraw(keep) {
    const t = CFG_UI.find((x) => x.id === cfgUi.tab),
        L = cfgEl('#cf-list'),
        top = L.scrollTop;
    cfgEl('#cf-tabs').innerHTML = CFG_UI.filter((x) => !x.show || x.show())
        .map(
            (x) =>
                '<button type="button" data-tab="' +
                x.id +
                '"' +
                (x === t ? ' class="on"' : '') +
                '><svg viewBox="0 0 48 48" aria-hidden="true">' +
                CFG_TAB_ART[x.id] +
                '</svg><span>' +
                x.name +
                '</span></button>'
        )
        .join('');
    settingsOverlayEl
        .querySelectorAll('#cf-side [data-p]')
        .forEach((b) => b.classList.toggle('on', +b.dataset.p === cfgBox.p));
    cfgEl('#cf-acct').style.display = t.id === 'acct' ? '' : 'none';
    const H = cfgEl('#cf-rows');
    cfgUi.rows = {};
    let html = '',
        head = '';
    for (const r of cfgRows(t)) {
        if (r[0] === '#') {
            head = r[2] && !r[2]() ? '' : cfgRowHtml(r);
            if (head) {
                html += head;
            }
            continue;
        }
        if (r[4] && r[4].if && !r[4].if()) continue;
        cfgUi.rows[r[0]] = r;
        html += cfgRowHtml(r);
    }
    H.innerHTML = html;
    if (keep) L.scrollTop = top;
    if (!cfgUi.rows[cfgUi.sel]) cfgUi.sel = null;
    cfgUiSide();
}

function cfgUiSide() {
    // 右の説明と見本
    const t = CFG_UI.find((x) => x.id === cfgUi.tab),
        k = cfgUi.sel || Object.keys(cfgUi.rows)[0],
        r = cfgUi.rows[k],
        S = cfgEl('#cf-desc'),
        pv = r && ((r[4] && r[4].pv) || t.pv),
        P = cfgEl('#cf-pv');
    settingsOverlayEl
        .querySelectorAll('.cf-row')
        .forEach((e) => e.classList.toggle('sel', e.dataset.k === k && !!cfgUi.sel));
    S.innerHTML = r
        ? '<h3>' + cfgIc(r[2]) + r[1] + '</h3><p>' + r[3] + '</p>'
        : t.id === 'acct'
          ? '<h3>' + cfgIc('user') + 'アカウント</h3><p>名前やサーバーなど、あなたのアカウントと通信の設定です。</p>'
          : '';
    if (!pv) {
        P.className = '';
        P.innerHTML = '';
        return;
    }
    const L = Object.keys(blStaticMap),
        bg = () => {
            if (!L.length) return '';
            if (!cfgUi.map || cfgUi.mapTab !== k) {
                cfgUi.mapTab = k;
                cfgUi.map = L[(L.indexOf(cfgUi.map) + 1) % L.length];
            }
            return '<img alt="" src="' + blStaticMap[cfgUi.map] + '">';
        };
    P.className = 'on';
    let h = bg();
    const wedge = (c, a) =>
            '<svg class="cf-hit" viewBox="0 0 24 24" style="opacity:' +
            (1 - a / 100) +
            ';color:' +
            c +
            '"><path fill="currentColor" d="' +
            CFG_IC.hit +
            '"/></svg>',
        ch =
            '<div class="crosshair">' +
            ['ch-dot', 'ch-line ch-top', 'ch-line ch-bottom', 'ch-line ch-left', 'ch-line ch-right']
                .map((c) => '<div class="' + c + '"></div>')
                .join('') +
            '</div>';
    if (pv === 'cross') h += cfg.chOff ? '' : ch;
    else if (pv === 'hit' || pv === 'hith')
        h +=
            (cfg.chOff ? '' : ch) +
            (!cfg.hm ? '' : pv === 'hit' ? wedge(cfg.hmCol, cfg.hmAlpha) : wedge(cfg.hmHCol, cfg.hmHAlpha));
    else if (pv === 'hurt')
        h +=
            '<i class="cf-hurt" style="background:' +
            cfg.hurtCol +
            ';opacity:' +
            { on: 0.35, weak: 0.14, off: 0 }[cfg.hurt] +
            '"></i>';
    else if (pv === 'scope')
        h +=
            '<div class="cf-sc">' +
            (cfg.ssBar ? '<b></b><b></b>' : '') +
            (cfg.ssDot ? '<u style="background:' + cfg.ssCol + '"></u>' : '') +
            '</div>';
    else if (pv === 'dmg') h += cfg.dmg ? '<span class="cf-dm"></span>' : '';
    else if (pv.startsWith('pad')) {
        const ic = pv.slice(4) || 'fire',
            b = k.startsWith('b:') ? cfg.btn[k.split(':')[1]] || {} : {},
            al = b.off ? 0 : 1 - (b.c ? b.a : cfg.padAlpha) / 100;
        h +=
            '<svg class="cf-pad" viewBox="0 0 100 100" style="opacity:' +
            al +
            '"><circle cx="50" cy="50" r="50" fill="#26292f" opacity=".66"/><g fill="#fff" color="#fff" opacity=".8">' +
            (PAD_ICON[ic] ||
                '<path fill="currentColor" transform="translate(20 20) scale(2.5)" d="' + CFG_IC[ic] + '"/>') +
            '</g></svg>';
    }
    P.innerHTML = h;
    const c = P.querySelector('.crosshair');
    if (c) {
        cfgChStyle(c);
        c.style.setProperty('--ch-gap', cfg.chGap + 'px');
    }
    const d = P.querySelector('.cf-dm');
    if (d)
        for (const [txt, hd] of [
            ['24', false],
            ['48', true],
        ]) {
            const cv = document.createElement('canvas'),
                p = { total: +txt, head: hd, cv };
            dmgPaint(p);
            d.appendChild(cv);
        }
}

function cfgUiSync() {
    if (settingsOverlayEl.classList.contains('active')) cfgUiDraw(true);
}

function cfgUiFresh(row, k) {
    // 動かしている途中は、その行だけ直す(つまみを作り直すと、指が外れる)
    const r = cfgUi.rows[k],
        m = cfgMeta(k),
        o = row.querySelector('output'),
        g = row.querySelector('input[type=range]'),
        c = row.querySelector('.cf-col');
    if (o) o.textContent = r[4].f(m.v);
    if (g) {
        g.value = m.v;
        cfgFill(g);
    }
    if (c) c.style.background = m.v;
    cfgUi.sel = k;
    cfgUiSide();
}

function cfgFill() {}
function cfgUiAct(e) {
    const q = (s) => e.target.closest(s),
        tab = q('[data-tab]'),
        p = q('[data-p]');
    if (q('#settings-close-btn')) {
        closeSettingsOverlay();
        return;
    }
    if (tab) {
        cfgUi.top[cfgUi.tab] = cfgEl('#cf-list').scrollTop;
        cfgUi.tab = tab.dataset.tab;
        cfgUi.sel = null;
        cfgUi.arm = 0;
        cfgUiDraw();
        cfgEl('#cf-list').scrollTop = cfgUi.top[cfgUi.tab] || 0;
        return;
    }
    if (p) {
        cfgProfile(+p.dataset.p);
        cfgUiDraw(true);
        cfgSay('設定 ' + (cfgBox.p + 1) + ' に切り替えました');
        return;
    }
    if (q('#cf-save')) {
        cfgCodeUi(true);
        return;
    }
    if (q('#cf-code')) {
        const b = q('[data-c]');
        if (b || e.target.id === 'cf-code') cfgCodeDo(b ? b.dataset.c : 'x');
        return;
    }
    const row = q('.cf-row');
    if (!row) return;
    const k = row.dataset.k,
        r = cfgUi.rows[k];
    if (!r) return;
    cfgUi.sel = k;
    const go = q('[data-go]');
    if (go && go.dataset.go === 'hud') {
        openHudEditor();
        return;
    }
    if (go && go.dataset.go === 'reset') {
        if (performance.now() - cfgUi.arm > 2500) {
            cfgUi.arm = performance.now();
            cfgUiSide();
            cfgSay('もう一度押すと、初めの値に戻ります');
            return;
        }
        cfgUi.arm = 0;
        cfgTabReset();
        cfgUiDraw(true);
        cfgSay('初めの値に戻しました');
        return;
    }
    if (k.startsWith('k:')) {
        const id = k.slice(2);
        if (q('.cf-rs')) cfgKeySet(id, null);
        else if (q('.cf-key')) {
            cfgUi.wait = id;
            cfgWait = (c) => {
                cfgWait = null;
                cfgUi.wait = null;
                if (c && c !== 'Escape') cfgKeySet(id, c);
                cfgUiDraw(true);
            };
        }
        cfgUiDraw(true);
        return;
    }
    const m = k[0] === '!' || k[0] === '>' ? null : cfgMeta(k);
    if (!m) {
        cfgUiSide();
        return;
    }
    if (q('.cf-rs')) {
        m.set(m.d);
        cfgUiDraw(true);
        return;
    }
    if (q('.cf-sw')) {
        m.set(!m.v);
        cfgUiDraw(true);
        return;
    }
    const d = q('[data-d]');
    if (d) {
        const st = (r[4].st || 1) * +d.dataset.d;
        m.set(Math.max(m.r[0], Math.min(m.r[1], Math.round((m.v + st) * 100) / 100)));
        cfgUiDraw(true);
        return;
    }
    cfgUiSide();
}

function cfgKeySet(id, c) {
    const n = Object.assign({}, cfg.keys),
        def = (q) => CFG_BIND.find((b) => b[0] === q)[2],
        put = (q, v) => {
            if (!v || v === def(q)) delete n[q];
            else n[q] = v;
        };
    const old = cfgCodeOf(id),
        want = c || def(id),
        hit = CFG_BIND.find((b) => b[0] !== id && cfgCodeOf(b[0]) === want);
    put(id, want);
    if (hit) put(hit[0], old);
    cfgSet('keys', n);
}

function cfgTabReset() {
    const t = CFG_UI.find((x) => x.id === cfgUi.tab);
    for (const r of t.rows) {
        const k = r[0];
        if (CFG_X[k]) CFG_X[k].s(CFG_X[k].d);
        else if (CFG_T[k]) cfg[k] = CFG_T[k][0];
        else if (k === '@keys') cfg.keys = {};
        else if (k === '@btns') {
            cfg.btn = {};
            cfg.tapFire = false;
        }
    }
    cfgKeys();
    cfgSave();
    cfgApply();
}
let cfgSayT = 0;
function cfgSay(t) {
    const e = cfgEl('#cf-say');
    e.textContent = t;
    e.classList.add('on');
    clearTimeout(cfgSayT);
    cfgSayT = setTimeout(() => e.classList.remove('on'), 2200);
}

function cfgCodeUi(on) {
    const e = cfgEl('#cf-code');
    e.style.display = on ? 'flex' : 'none';
    if (on) {
        const t = e.querySelector('textarea');
        t.value = cfgCode();
        e.querySelector('p').textContent =
            '今の設定(' +
            (cfgBox.p + 1) +
            ')のコードです。コピーして残したり、ほかの端末やほかの人のコードを貼り付けて読み込んだりできます。';
    }
}

function cfgCodeDo(a) {
    const t = cfgEl('#cf-code textarea');
    if (a === 'x') {
        cfgCodeUi(false);
        return;
    }
    if (a === 'clr') {
        t.value = '';
        t.focus();
        return;
    }
    if (a === 'copy') {
        t.value = cfgCode();
        const old = () => {
            t.select();
            try {
                document.execCommand('copy');
                cfgSay('コピーしました');
            } catch (e) {
                cfgSay('コードを長押しして、コピーしてください');
            }
        };
        if (navigator.clipboard && navigator.clipboard.writeText)
            navigator.clipboard.writeText(t.value).then(() => cfgSay('コピーしました'), old);
        else old();
        return;
    }
    if (cfgCodeLoad(t.value)) {
        cfgCodeUi(false);
        cfgUiDraw(true);
        cfgSay('設定を読み込みました');
    } else cfgSay('コードが正しくありません');
}
settingsOverlayEl.addEventListener('click', cfgUiAct);
settingsOverlayEl.addEventListener('input', (e) => {
    const row = e.target.closest('.cf-row'),
        ty = e.target.type;
    if (!row || (ty !== 'range' && ty !== 'color')) return;
    const k = row.dataset.k;
    cfgMeta(k).set(ty === 'range' ? +e.target.value : e.target.value);
    cfgUiFresh(row, k);
});
settingsOverlayEl.addEventListener('change', (e) => {
    const row = e.target.closest('.cf-row');
    if (!row) return;
    if (e.target.tagName === 'SELECT') {
        cfgUi.sel = row.dataset.k;
        cfgMeta(row.dataset.k).set(e.target.value);
    }
    cfgUiDraw(true);
});
settingsOverlayEl.addEventListener('pointerover', (e) => {
    const row = e.pointerType === 'mouse' && e.target.closest('.cf-row');
    if (row && row.dataset.k !== cfgUi.sel && !e.buttons) {
        cfgUi.sel = row.dataset.k;
        cfgUiSide();
    }
});
setInterval(() => {
    if (!settingsOverlayEl.classList.contains('active')) return;
    const m = Math.floor((performance.now() - cfgUi.t0) / 60000);
    cfgEl('#cf-ver').textContent =
        'BREAK LINE ' + cfgVer + '・ 遊んでいる時間 ' + (m >= 60 ? Math.floor(m / 60) + '時間 ' : '') + (m % 60) + '分';
}, 1000);
let cfgVer = '';
// 画面を開いている間は、キーをゲームへ渡さない
window.addEventListener(
    'keydown',
    (e) => {
        const open = settingsOverlayEl.classList.contains('active'),
            inp = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range';
        if (open) {
            if (e.key === 'Escape' || (!inp && e.code === 'KeyO')) {
                e.preventDefault();
                if (cfgEl('#cf-code').style.display === 'flex') cfgCodeUi(false);
                else closeSettingsOverlay();
            }
            e.stopImmediatePropagation();
            return;
        }
        if (
            e.code === 'KeyO' &&
            !e.repeat &&
            !inp &&
            !e.ctrlKey &&
            !e.metaKey &&
            !isMobileDevice() &&
            !isChatTyping() &&
            !isLoadoutScreenOpen() &&
            startOverlay.style.display === 'none' &&
            !accOpenNow &&
            !ban.on
        ) {
            e.preventDefault();
            openSettingsOverlay();
        }
    },
    true
);

function openSettingsOverlay() {
    for (const k in keys) keys[k] = false;
    stopAutoFireHold();
    stopSickleFireHold();
    if (!cfgVer)
        pnLoad(() => {
            const a = patchNotes.articles[0];
            cfgVer = a && a.version ? a.version + ' ' : '';
        });
    if (settingsUsernameInputEl) settingsUsernameInputEl.value = localPlayerName;
    alsUi();
    syncOfflineSettingUI();
    syncServerSettingUi();
    settingsOverlayEl.classList.add('active');
    cfgCodeUi(false);
    cfgUiDraw(true);

    blExitLock();
}

function closeSettingsOverlay() {
    if (!settingsOverlayEl.classList.contains('active')) return;
    settingsOverlayEl.classList.remove('active');
    cfgWait = cfgUi.wait = null;
    cfgSave(true);
    if (!isMobileDevice() && startOverlay.style.display === 'none') {
        blRequestLock();
    }
}
{
    const b = document.getElementById('acc-btn');
    if (b) {
        b.addEventListener('click', (e) => {
            e.preventDefault();
            accOpen();
        });
        b.addEventListener(
            'touchstart',
            (e) => {
                e.preventDefault();
                accOpen();
            },
            { passive: false }
        );
    }
}
if (settingsBtnEl) {
    settingsBtnEl.addEventListener('click', (e) => {
        e.preventDefault();
        openSettingsOverlay();
    });
    settingsBtnEl.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            openSettingsOverlay();
        },
        { passive: false }
    );
}
{
    const b = document.getElementById('settings-server-btn');
    if (b)
        b.addEventListener('click', (e) => {
            e.preventDefault();
            if (b.disabled) return;
            b.disabled = true;
            fsvMoveLobby(FSV_PLAY.find((i) => i !== fsv.cur)).then(
                () => {
                    b.disabled = false;
                    syncServerSettingUi();
                },
                () => {
                    b.disabled = false;
                }
            );
        });
}

// Q&A 専用画面
{
    const qaBtn = document.getElementById('qa-btn'),
        recB = document.getElementById('rec-btn');
    const qaOpenInSettings = document.getElementById('settings-qa-open-btn');
    const qaCloseBtn = document.getElementById('qa-close-btn');
    const bind = (el, fn) => {
        if (!el) return;
        el.addEventListener('click', (e) => {
            e.preventDefault();
            fn();
        });
        el.addEventListener(
            'touchstart',
            (e) => {
                e.preventDefault();
                fn();
            },
            { passive: false }
        );
    };
    bind(recB, () => recOpen());
    setTimeout(() => {
        recB.querySelector('img').src = modIconUrl();
    }, 0);
    bind(qaBtn, openQaOverlay);
    bind(qaOpenInSettings, openQaOverlay);
    bind(qaCloseBtn, closeQaOverlay);
    document
        .querySelectorAll('#qa-tabs .qa-tab')
        .forEach((b) => bind(b, () => qaSetTab(b.getAttribute('data-qa-tab'))));
    const qaOv = document.getElementById('qa-overlay');
    if (qaOv) {
        qaOv.addEventListener('click', (e) => {
            if (e.target === qaOv) closeQaOverlay();
        });
        qaOv.addEventListener('keydown', (e) => {
            e.stopPropagation();
            if (e.key === 'Escape') closeQaOverlay();
        });
    }
}

const FULLY_OFFLINE_STORAGE_KEY = 'breakline_fully_offline_v1';
let fullyOffline = (() => {
    try {
        return localStorage.getItem(FULLY_OFFLINE_STORAGE_KEY) === '1';
    } catch (e) {
        return false;
    }
})();

function setFullyOffline(off) {
    if (duel.active) return;
    fullyOffline = !!off;
    if (!fullyOffline && srv.on) srvStop();
    try {
        localStorage.setItem(FULLY_OFFLINE_STORAGE_KEY, fullyOffline ? '1' : '0');
    } catch (e) {}
    if (fullyOffline) {
        cancelDuelMatchCountdown();
        leaveCurrentRoom();
        unsubscribeAdminBanners(true);
        despawnAllRemotePlayers();
        currentRoomId = null;
        rangeReconnectRoomId = null;
    } else if (!currentRoomId) {
        if (gameMode === 'arena' && activeArenaMap === 'range') rangeReconnectRoomId = MAIN_LOBBY_ID;
        else connectToRoom(MAIN_LOBBY_ID);
    }
    syncOfflineSettingUI();
}

function syncOfflineSettingUI() {
    const btn = document.getElementById('settings-offline-btn');
    const st = document.getElementById('settings-offline-status');
    if (st) {
        st.textContent = fullyOffline ? '完全オフライン' : 'オンライン';
        st.classList.toggle('offline', fullyOffline);
    }
    if (btn) {
        btn.textContent = fullyOffline ? 'オンラインにする' : '完全オフラインにする';
        btn.disabled = !!duel.active;
        btn.title = duel.active ? 'デュエル中は切り替えられません' : '';
    }
}
{
    const btn = document.getElementById('settings-offline-btn');
    if (btn) {
        const onPress = (e) => {
            e.preventDefault();
            setFullyOffline(!fullyOffline);
        };
        btn.addEventListener('click', onPress);
        btn.addEventListener('touchstart', onPress, { passive: false });
    }
    syncOfflineSettingUI();
}
if (settingsUsernameSaveBtnEl && settingsUsernameInputEl) {
    let nameBusy = false;
    const applyUsername = () => {
        if (nameBusy) return;
        nameBusy = true;
        const original = '変更する';
        settingsUsernameSaveBtnEl.textContent = '確認中…';
        changeLocalPlayerName(settingsUsernameInputEl.value)
            .then((r) => {
                settingsUsernameInputEl.value = localPlayerName;
                settingsUsernameSaveBtnEl.textContent =
                    r === 'ok'
                        ? '変更しました'
                        : r === 'taken'
                          ? 'その名前は使われてる'
                          : r === 'ng'
                            ? '使えない言葉が入っています'
                            : original;
                setTimeout(
                    () => {
                        settingsUsernameSaveBtnEl.textContent = original;
                    },
                    r === 'taken' || r === 'ng' ? 2200 : 1200
                );
            })
            .catch(() => {
                settingsUsernameSaveBtnEl.textContent = original;
            })
            .then(() => {
                nameBusy = false;
            });
    };
    settingsUsernameSaveBtnEl.addEventListener('click', (e) => {
        e.preventDefault();
        applyUsername();
    });
    settingsUsernameSaveBtnEl.addEventListener(
        'touchstart',
        (e) => {
            e.preventDefault();
            applyUsername();
        },
        { passive: false }
    );
    settingsUsernameInputEl.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') {
            e.preventDefault();
            applyUsername();
            settingsUsernameInputEl.blur();
        }
    });
}
