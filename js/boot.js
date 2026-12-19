// 起動用。CSS → 画面のHTML → ライブラリ → config.js → game.js の順に読み込む
// 置き場所(このファイルのURLから js/boot.js を除いた部分)を基準にするので、
// GitHub Pages でも jsDelivr 経由の GAS でも同じものが使える
(function () {
    var me = document.currentScript;
    var base = (me && me.src) ? me.src.replace(/js\/boot\.js(\?.*)?$/, '') : './';
    var LIBS = [
        'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
        'https://cdnjs.cloudflare.com/ajax/libs/firebase/10.13.0/firebase-app-compat.js',
        'https://cdnjs.cloudflare.com/ajax/libs/firebase/10.13.0/firebase-database-compat.js',
        'https://cdnjs.cloudflare.com/ajax/libs/firebase/10.13.0/firebase-auth-compat.js'
    ];
    var APP = ['js/config.js', 'js/game.js'];
    // 画像の置き場所(weaponimg/ mapimg/)を game.js から使えるように渡す
    window.BL_BASE = base;

    function fail(what) {
        var el = document.createElement('div');
        el.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;background:#0b0f16;color:#e8e8e8;font:600 15px/1.6 system-ui,sans-serif;text-align:center;z-index:99999';
        el.textContent = '読み込めなかった: ' + what + '(通信を確認して、ページを開き直して)';
        document.body.appendChild(el);
    }
    function loadCss(href) {
        return new Promise(function (resolve) {
            var l = document.createElement('link');
            l.rel = 'stylesheet'; l.href = href;
            // CSSが落ちても動きはするので先へ進む
            l.onload = l.onerror = function () { resolve(); };
            document.head.appendChild(l);
        });
    }
    function loadScript(src) {
        return new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = src; s.async = false;
            s.onload = function () { resolve(); };
            s.onerror = function () { reject(src); };
            document.body.appendChild(s);
        });
    }
    function loadBody() {
        return fetch(base + 'html/body.html').then(function (r) {
            if (!r.ok) throw base + 'html/body.html';
            return r.text();
        }).then(function (t) {
            document.body.insertAdjacentHTML('afterbegin', t.split('{{BASE}}').join(base));
        });
    }

    // 画面のHTMLが入ってからでないと game.js が要素を拾えないので、順番は崩さない
    Promise.all([loadCss(base + 'css/style.css'), loadBody()]).then(function () {
        var chain = Promise.resolve();
        LIBS.concat(APP.map(function (p) { return base + p; })).forEach(function (src) {
            chain = chain.then(function () { return loadScript(src); });
        });
        return chain;
    }).catch(function (what) {
        fail(typeof what === 'string' ? what : 'ゲームのファイル');
    });
})();
