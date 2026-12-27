# 開発の決まり

## 流れ

1. `src/` の中を直す
2. `npm run format` で書き方をそろえる
3. `npm run build` で `js/game.js` を作り直す
4. ブラウザで動きを確かめる
5. `src/` と `js/game.js` を一緒にコミットする

`js/game.js` は作られるファイルなので、直接は直しません。CI が、`src/` と合っているかと、書き方を確かめます。

## 書き方

- 整形は Prettier に任せる(幅120文字、字下げ4つ、シングルクォート)
- コメントは日本語。「何をしているか」より「なぜそうしたか」を書く
- 数値の調整は、武器や機能ごとの設定の表(例 `CROSSBOW`、`MEDKIT`)で行い、処理の中に直接書かない
- 名前は、機能ごとの接頭辞でそろえる(例 `lobbyTv…`、`bot…`、`qm…`)

## ファイルを増やす時

`src/` に置いて、`src/order.json` の、使う側より前の位置に書きます。書き忘れると `npm run build` が止まります。

全部のファイルは、つないで1つのスクリプトとして動きます。関数はどこからでも呼べますが、`const` / `let` を読み込み中に使う時は、宣言が先に来ている必要があります。

## 武器を増やす時

1. `src/weapons/models/` に見た目、`src/weapons/` に動きと性能を書く
2. `src/weapons/registry.js` に登録する
3. ダメージと表示名(`src/weapons/damage.js`)、アイコン(`src/ui/weapon-icons.js`)を足す
4. 銃なら、盾で防げる武器の一覧 `SHIELD_BLOCKABLE_WEAPONS` に足す
5. 相手の画面での動き(`src/net/events.js`)を足す
6. `node tools/make-photos.js` で写真を作り直す
