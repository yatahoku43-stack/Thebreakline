// 絵のメモリが足りない端末だと2Dの canvas が作れないことがある。小さくしてやり直す
// (2) それでも起動の途中で止まった時は、本当の理由を画面に出す(止まったまま入口だけ動くと、ログインが分かりにくいエラーになる)
const blStart = { ok: false, small: 0 };
(() => {
    const P = HTMLCanvasElement.prototype,
        get = P.getContext,
        gl = new WeakSet(),
        keep = document.createElement('canvas');
    keep.width = keep.height = 8;
    const spare = get.call(keep, '2d');
    P.getContext = function (type, ...a) {
        const r = get.call(this, type, ...a);
        if (type !== '2d') {
            if (r) gl.add(this);
            return r;
        }
        if (r || gl.has(this)) return r;
        const w = this.width,
            h = this.height;
        blStart.small++;
        for (const k of [0.5, 0.25, 0.1]) {
            this.width = Math.max(1, Math.floor(w * k));
            this.height = Math.max(1, Math.floor(h * k));
            const c = get.call(this, type, ...a);
            if (c) {
                c.scale(this.width / w, this.height / h);
                return c;
            }
        }
        return spare;
    };
    const show = (m) => {
        if (blStart.ok || document.getElementById('bl-stop')) return;
        const d = document.createElement('div');
        d.id = 'bl-stop';
        d.style.cssText =
            'position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;background:#0b1020;color:#fff;font:700 16px/1.6 sans-serif;text-align:center';
        const t = document.createElement('div');
        t.textContent = 'ゲームを起動できませんでした。アプリやタブをいったん閉じてから、もう一度開いてください。';
        const s = document.createElement('div');
        s.textContent = m;
        s.style.cssText =
            'max-width:90%;font:400 12px/1.5 monospace;color:#9fb0d8;word-break:break-all;user-select:text;-webkit-user-select:text';
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = 'もう一度読み込む';
        b.style.cssText =
            'padding:12px 24px;border:0;border-radius:10px;background:#35d6ff;color:#04121c;font:700 16px sans-serif';
        b.onclick = () => location.reload();
        d.append(t, b, s);
        document.body.appendChild(d);
    };
    window.addEventListener('error', (e) => {
        if (!blStart.ok && e.message && e.error)
            show(
                e.message +
                    ' (' +
                    String(e.filename || '')
                        .split('/')
                        .pop()
                        .slice(-40) +
                    ':' +
                    e.lineno +
                    ':' +
                    e.colno +
                    ')'
            );
    });
})();
