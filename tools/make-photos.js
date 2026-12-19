// 武器とマップの写真を撮って weaponimg/ と mapimg/ に保存する(起動時に撮らなくて済むようにするため)
// 武器やマップの見た目を変えたら、これを実行し直して画像を作り直す
//
// 使い方(リポジトリの一番上で):
//   python3 -m http.server 8765 &
//   node tools/make-photos.js http://localhost:8765/index.html
// Playwright が必要(npm i playwright)。画像は weaponimg/ mapimg/ に出る
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const url = process.argv[2] || 'http://localhost:8765/index.html';
const root = path.resolve(__dirname, '..');

(async () => {
    const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => console.log('pageerror', e.message));
    await page.goto(url, { waitUntil: 'load' });
    // 起動の読み込みが終わるまで待つ(全マップが作られてから撮る)
    await page.waitForFunction(() => {
        const el = document.getElementById('loading-text');
        return typeof getDuelMapThumbnail === 'function' && el && /読み込み完了/.test(el.textContent);
    }, null, { timeout: 180000 }).catch(() => console.log('読み込み完了を待ち切れなかったけど続ける'));
    await page.waitForTimeout(1500);

    const weapons = await page.evaluate(() => {
        const keys = [];
        for (const cat of LOADOUT_CATEGORIES) for (const w of cat.weapons) if (!WEAPON_PHOTO_SKIP[w]) keys.push(w);
        return keys;
    });
    const wdir = path.join(root, 'weaponimg'), mdir = path.join(root, 'mapimg');
    fs.mkdirSync(wdir, { recursive: true }); fs.mkdirSync(mdir, { recursive: true });

    let ok = 0, ng = [];
    for (const k of weapons) {
        const data = await page.evaluate((key) => { try { return renderWeaponPhoto(key); } catch (e) { return null; } }, k);
        if (data) { fs.writeFileSync(path.join(wdir, encodeURIComponent(k) + '.png'), Buffer.from(data.split(',')[1], 'base64')); ok++; }
        else ng.push(k);
    }
    console.log('武器 ' + ok + '/' + weapons.length + (ng.length ? ' 撮れなかった: ' + ng.join(',') : ''));

    const maps = await page.evaluate(() => DUEL_MAPS.slice());
    let mok = 0;
    for (const m of maps) {
        let data = null;
        for (let t = 0; t < 6 && !data; t++) {
            data = await page.evaluate((map) => { try { duelVote.thumbs = {}; blStaticMap = {}; return getDuelMapThumbnail(map); } catch (e) { return null; } }, m);
            if (!data) await page.waitForTimeout(200);
        }
        if (data) { fs.writeFileSync(path.join(mdir, encodeURIComponent(m) + '.jpg'), Buffer.from(data.split(',')[1], 'base64')); mok++; }
        else console.log('マップが撮れなかった: ' + m);
    }
    console.log('マップ ' + mok + '/' + maps.length);
    await browser.close();
})();
