// src/ のファイルを order.json の順につないで js/game.js を作る。
//   npm run build   作り直す
//   npm run check   js/game.js が src/ と合っているかだけを見る(CI用)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { minify } from 'terser';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const HEADER = '// BREAKLINE (MIT License)。src/ から npm run build で作ったファイル。直す時は src/ を直す\n';

const order = JSON.parse(read('src/order.json'));

// order.json への書き忘れを見つける
const files = readdirSync(new URL('src/', root), { recursive: true })
    .map((name) => String(name).replaceAll('\\', '/'))
    .filter((name) => name.endsWith('.js'));
const missing = files.filter((name) => !order.includes(name));
if (missing.length) {
    console.error('src/order.json に無いファイルがあります:\n  ' + missing.join('\n  '));
    process.exit(1);
}

const source = order.map((name) => read('src/' + name)).join('\n');
// 空白とコメントだけを除く。名前や処理は変えない
const { code } = await minify(source, { compress: false, mangle: false, format: { comments: false, max_line_len: 4000 } });
const output = HEADER + code + '\n';

if (process.argv.includes('--check')) {
    if (read('js/game.js') !== output) {
        console.error('js/game.js が src/ と合っていません。npm run build を実行してください');
        process.exit(1);
    }
    console.log('OK');
} else {
    writeFileSync(new URL('js/game.js', root), output);
    console.log(`js/game.js を作りました(${order.length} ファイル、${Math.round(output.length / 1024)} KB)`);
}
