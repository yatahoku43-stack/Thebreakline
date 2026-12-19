# BREAKLINE(ブレイクライン)

ブラウザで遊べるオンライン対戦ゲーム。インストール不要で、PCでもスマホでもそのまま遊べる。

## 遊ぶ

▶ [ここから遊ぶ](https://script.google.com/macros/s/AKfycbzb22heNQWHnC6SHVIcag2jUtEViRWzz677JoJy5bGPSXmzYZqUqhZtA8gZkD8_8CKA/exec)

操作・モード・武器・ルールは、ゲーム内のロビーにある「ガイドライン」にまとめてある。

## 開発者

kamu / かなた / KYKK / 薫薫薫 / MOLMOL

## ファイル構成

```
index.html        入口
js/boot.js        起動処理(CSS → 画面 → ライブラリ → 設定 → 本体の順に読む)
js/config.js      Firebaseの接続設定
js/game.js        ゲーム本体
css/style.css     見た目
html/body.html    画面のHTML
img/              画像
weaponimg/        武器の写真(起動時に撮らなくて済むよう撮影済みを置いてある)
mapimg/           マップのサムネ(同上)
tools/make-photos.js  weaponimg/ と mapimg/ を作り直すスクリプト(武器やマップの見た目を変えたら実行)
gas/              Google Apps Script用の入口
```

使っているもの: Three.js / Firebase(Realtime Database・匿名ログイン)/ WebRTC

## ライセンス

追加済み
