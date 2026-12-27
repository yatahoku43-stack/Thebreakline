// 起動用。CSS → 画面のHTML → ライブラリ → config.js → game.js の順に読み込む
// 置き場所(このファイルのURLから js/boot.js を除いた部分)を基準にするので、
// GitHub Pages でも jsDelivr 経由の GAS でも同じものが使える
// 1つ読めなくても止まらない: 少し待って読み直し、別の置き場(中身は同じ)も試す。それでもだめな時は、通信が戻ったら続きから自動で読む
(function () {
    var me = document.currentScript;
    var base = me && me.src ? me.src.replace(/js\/boot\.js(\?.*)?$/, '') : './';
    var CDN = 'https://cdnjs.cloudflare.com/ajax/libs/',
        NPM = ['https://cdn.jsdelivr.net/npm/', 'https://unpkg.com/'];
    function fire(name) {
        return [
            CDN + 'firebase/10.13.0/' + name,
            'https://www.gstatic.com/firebasejs/10.13.0/' + name,
            NPM[0] + 'firebase@10.13.0/' + name,
        ];
    }
    // [読む場所(上から順に試す), 読めたかどうか]
    var LIBS = [
        [
            [
                CDN + 'three.js/r128/three.min.js',
                NPM[0] + 'three@0.128.0/build/three.min.js',
                NPM[1] + 'three@0.128.0/build/three.min.js',
            ],
            function () {
                return !!window.THREE;
            },
        ],
        [
            fire('firebase-app-compat.js'),
            function () {
                return !!window.firebase;
            },
        ],
        [
            fire('firebase-database-compat.js'),
            function () {
                return !!(window.firebase && firebase.database);
            },
        ],
        [
            fire('firebase-auth-compat.js'),
            function () {
                return !!(window.firebase && firebase.auth);
            },
        ],
    ];
    var APP = ['js/config.js', 'js/game.js'];
    // 画像の置き場所(weaponimg/ mapimg/)を game.js から使えるように渡す
    window.BL_BASE = base;

    // ゲームのファイルの置き場。jsDelivr は、同じ中身を配る別の入口もある(同じ版のまま)
    function places(p) {
        var a = [base + p];
        if (/^https:\/\/cdn\.jsdelivr\.net\//.test(base))
            a.push(base.replace('//cdn.', '//fastly.') + p, base.replace('//cdn.', '//gcore.') + p);
        return a;
    }
    function wait(ms) {
        return new Promise(function (r) {
            setTimeout(r, ms);
        });
    }
    var note = null;
    function hideNote() {
        if (note) {
            note.remove();
            note = null;
        }
    }
    // 読めない時の画面。押すか、通信が戻るか、15秒たつと、続きから読み直す
    function askRetry() {
        return new Promise(function (go) {
            hideNote();
            var el = (note = document.createElement('div')),
                done = false,
                t = 0;
            el.style.cssText =
                'position:fixed;inset:0;display:flex;flex-direction:column;gap:18px;align-items:center;justify-content:center;padding:24px;background:#0b0f16;color:#e8e8e8;font:600 15px/1.6 system-ui,sans-serif;text-align:center;z-index:99999;touch-action:manipulation';
            var p = document.createElement('div'),
                b = document.createElement('button');
            p.textContent = '通信が不安定です。つながり次第、自動で続きから読み込みます';
            b.type = 'button';
            b.textContent = 'いますぐ読み込む';
            b.style.cssText =
                'padding:13px 30px;border:0;border-radius:10px;background:#2f6df6;color:#fff;font:700 16px system-ui,sans-serif;cursor:pointer';
            el.appendChild(p);
            el.appendChild(b);
            document.body.appendChild(el);
            function run() {
                if (done) return;
                done = true;
                clearTimeout(t);
                window.removeEventListener('online', run);
                p.textContent = '読み込み中…';
                b.style.display = 'none';
                go();
            }
            b.addEventListener('click', run);
            window.addEventListener('online', run);
            t = setTimeout(run, 15000);
        });
    }
    // one(url) を、場所を替えながら2周試す。全部だめなら画面を出して、また最初から
    function keep(urls, one) {
        var n = 0;
        function step() {
            var u = urls[n % urls.length],
                lap = Math.floor(n / urls.length);
            return one(lap ? u + '?r=' + Date.now() : u).then(
                function (v) {
                    hideNote();
                    return v;
                },
                function (e) {
                    // 2周目は、壊れた控えを使わないようにする
                    console.warn('読み込みに失敗。やり直します', u, e);
                    n++;
                    if (n < Math.max(4, urls.length * 2)) return wait(Math.min(3000, 400 * n)).then(step);
                    n = 0;
                    return askRetry().then(step);
                }
            );
        }
        return step();
    }
    function loadCss(href) {
        return new Promise(function (resolve, reject) {
            var l = document.createElement('link');
            l.rel = 'stylesheet';
            l.href = href;
            l.onload = function () {
                resolve();
            };
            l.onerror = function () {
                l.remove();
                reject(href);
            };
            document.head.appendChild(l);
        });
    }
    function loadScript(src, ok) {
        return new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = src;
            s.async = false;
            s.onload = function () {
                if (!ok || ok()) resolve();
                else reject(src + ' の中身が壊れている');
            };
            s.onerror = function () {
                s.remove();
                reject(src);
            };
            document.body.appendChild(s);
        });
    }
    function loadText(url) {
        return fetch(url).then(function (r) {
            if (!r.ok) throw url;
            return r.text();
        });
    }

    // 画面のHTMLが入ってからでないと game.js が要素を拾えないので、順番は崩さない
    Promise.all([keep(places('css/style.css'), loadCss), keep(places('html/body.html'), loadText)]).then(
        function (got) {
            document.body.insertAdjacentHTML('afterbegin', got[1].split('{{BASE}}').join(base));
            var chain = Promise.resolve();
            LIBS.concat(
                APP.map(function (p) {
                    return [places(p)];
                })
            ).forEach(function (x) {
                chain = chain.then(function () {
                    return keep(x[0], function (u) {
                        return loadScript(u, x[1]);
                    });
                });
            });
            return chain;
        }
    );
})();
