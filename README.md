# BREAKLINE(ブレイクライン)

ブラウザで遊べる3Dオンライン対戦シューター。インストール不要で、PCでもスマホでもそのまま遊べます。

▶ **[ここから遊ぶ](https://script.google.com/macros/s/AKfycbzb22heNQWHnC6SHVIcag2jUtEViRWzz677JoJy5bGPSXmzYZqUqhZtA8gZkD8_8CKA/exec)**

操作・モード・武器・ルールは、ゲーム内のロビーにある「ガイドライン」にまとめてあります。

## 手元で動かす

```bash
git clone https://github.com/yatahoku43-stack/Thebreakline.git
cd Thebreakline
npm install
npm start
```

`http://localhost:8000` を開きます。`src/` を直した時は `npm run build` で `js/game.js` を作り直してください。

> 改造したものを公開する時は、`js/config.js` をご自分の Firebase プロジェクトの設定に差し替えてください。そのままだと、本家のサーバーにつながります。

## 構成

| 場所 | 中身 |
|---|---|
| `src/` | ゲーム本体のソース。分野ごとに分けてあります |
| `js/game.js` | `src/` から作ったファイル。直接は直しません |
| `js/boot.js` | 起動処理(CSS → 画面 → ライブラリ → 設定 → 本体) |
| `js/config.js` | Firebase の接続設定 |
| `css/` `html/` | 画面の見た目と HTML |
| `sfx/` `img/` `weaponimg/` `mapimg/` | 音と画像 |
| `gas/` | Google Apps Script 用の入口 |
| `tools/` | ビルドと、写真を作り直すスクリプト |

詳しい作りは [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)、直す時の決まりは [CONTRIBUTING.md](CONTRIBUTING.md) にあります。

使っているもの: [Three.js](https://threejs.org/) r128 / Firebase(Realtime Database・匿名ログイン)/ WebRTC

## 開発者

kamu / かなた / KYKK / 薫薫薫 / MOLMOL

## ライセンス

[MIT License](LICENSE.txt)。コードは自由に参考にしたり、使ったり、改造したりできます。使う時は、著作権表示とライセンス文を残してください。
