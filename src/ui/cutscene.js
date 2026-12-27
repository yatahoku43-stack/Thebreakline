// ----- カットシーン -----
const CS_ON = false; // 今は出さない。true にすると、下の条件でまた出る
const CS_SEEN_KEY = 'breakline_cs_seen_v1'; // 最後に見た時の、一番新しい記事のid
const CS_WINDOWS = [['2026-12-22T20:00:00+09:00', '2026-12-22T20:02:00+09:00']]; // この間に開いた人か入った人には、見たことがあっても出す
const CS_SHOTS = [
    // [秒, 始めの位置, 終わりの位置, 始めの見る先, 終わりの見る先]
    [6, [1, 1.7, 21], [1, 3.4, 6], [1, 3.2, 0], [1, 3.6, -14]],
    [5.5, [12.5, 9.5, 18], [-7, 9.5, 14], [0, 2.5, 2], [1, 2.5, -2]],
    [5, [8, 2.2, 7], [17.5, 2, 4.6], [16, 2, 4.6], [24, 1.7, 5]],
    [6, [-6, 4, -6], [4, 11, 16], [3, 2, 4], [1, 2.5, -4]],
];
const cs = { on: false, t0: 0, cam: null, el: null, done: null };
function csDecide(cb) {
    let sent = false;
    const send = (v) => {
        if (!sent) {
            sent = true;
            cb(v);
        }
    };
    if (!CS_ON || !LOBBY_HANGAR || gameMode !== 'lobby') {
        send(null);
        return;
    }
    const now = fsvNow(),
        opened = now - performance.now();
    const timed = CS_WINDOWS.some(([a, b]) => [now, opened].some((t) => t >= Date.parse(a) && t <= Date.parse(b)));
    const judge = () => {
        const a = patchNotes.articles[0];
        let seen = '';
        try {
            seen = localStorage.getItem(CS_SEEN_KEY) || '';
        } catch (e) {}
        send(timed || (a && String(a.id) !== seen) ? (a ? a : {}) : null);
    };
    pnLoad(judge);
    setTimeout(judge, 1200); // 記事が読めない時は待たない
}
function csStart(a, done) {
    cs.done = done;
    cs.cam = new THREE.PerspectiveCamera(55, 1, 0.1, 1000);
    cs.id = a.id;
    const el = (cs.el = document.createElement('div'));
    el.id = 'cs-layer';
    el.innerHTML =
        '<div class="cs-bar"></div><div class="cs-bar cs-low"></div><div class="cs-title"><b>BREAKLINE</b><span></span></div><div class="cs-black"></div><button type="button">スキップ</button>';
    el.querySelector('span').textContent = [a.version, a.title].filter(Boolean).join('  ');
    el.querySelector('button').addEventListener('click', (e) => {
        e.stopPropagation();
        csEnd();
    });
    for (const n of ['mousedown', 'touchstart', 'pointerdown', 'click'])
        el.addEventListener(n, (e) => e.stopPropagation(), { passive: true });
    document.body.appendChild(el);
    document.body.classList.add('cs-on');
    window.addEventListener('keydown', csKey, true);
    cs.t0 = performance.now();
    cs.on = true;
}
function csKey(e) {
    e.stopImmediatePropagation();
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        csEnd();
    }
}
function csEnd() {
    if (!cs.on) return;
    cs.on = false;
    window.removeEventListener('keydown', csKey, true);
    document.body.classList.remove('cs-on');
    cs.el.remove();
    cs.el = null;
    if (cs.id !== undefined) {
        try {
            localStorage.setItem(CS_SEEN_KEY, String(cs.id));
        } catch (e) {}
    }
    const f = cs.done;
    cs.done = null;
    if (f) f();
}
// 今のコマを描くカメラ。カットシーン中でなければ null
function csCamera() {
    if (!cs.on) return null;
    let t = (performance.now() - cs.t0) / 1000,
        i = 0;
    while (i < CS_SHOTS.length && t >= CS_SHOTS[i][0]) t -= CS_SHOTS[i++][0];
    if (i >= CS_SHOTS.length || gameMode !== 'lobby') {
        csEnd();
        return null;
    }
    const [len, p0, p1, l0, l1] = CS_SHOTS[i],
        u = t / len,
        k = u * 0.5 + u * u * (3 - 2 * u) * 0.5,
        m = (a, b, n) => a[n] + (b[n] - a[n]) * k,
        c = cs.cam;
    c.aspect = camera.aspect;
    c.fov = c.aspect < 1 ? 74 : 55;
    c.updateProjectionMatrix();
    c.position.set(m(p0, p1, 0), m(p0, p1, 1), m(p0, p1, 2));
    c.lookAt(m(l0, l1, 0), m(l0, l1, 1), m(l0, l1, 2));
    c.updateMatrixWorld();
    cs.el.querySelector('.cs-black').style.opacity = String(Math.max(0, 1 - t / 0.45, 1 - (len - t) / 0.45));
    return c;
}
