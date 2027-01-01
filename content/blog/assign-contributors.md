---
title: GitHub Actionを公開するまでに考えたこと
date: 2027-01-01
topic: GitHub
draft: false
image: /blog/assign-contributors/cover.webp
description: PRにコミットした人を担当者に追加するGitHub Actionを作りました。依存を減らすために考えたことや、他のOSSを見ながらREADMEと公開の準備を進めた話です。
---

PRにコミットした人を担当者に追加するGitHub Action、[Assign Contributors](https://github.com/marketplace/actions/assign-contributors) を公開しました!! PRを開いたあとに別の人がコミットを追加すると、その人も担当者として追加されます。

## 依存性は極力減らしたい

公開するにあたって一番気にしていたのは、セキュリティです。他の人のリポジトリで動くものなので、自分のActionが踏み台になって、使ってくれている人にまで影響が出るのは避けたいと思っていました。そこで、まず考えたのが「依存をどこまで減らせるか」です。

### JavaScriptの依存を気にして、Goを考えた

最初はJSで書いていました。ただ、JSで公開するとなると、APIを呼ぶためのパッケージを入れたり、開発用には formatter や linter などを入れて...と依存が増えていくイメージがありました。

当時考えていたのは、利用者のジョブで動くコードだけの話ではありません。自分の手元やCIで使うツールに問題が起きて、公開するコードにまで影響が出る経路も気になっていました。

:::info
2025年には、ESLint と Prettier を一緒に使うための `eslint-config-prettier` や `eslint-plugin-prettier` で、悪意のあるコードを含むバージョンが npm に公開されました。Windowsでは、該当するバージョンをインストールするとマルウェアが実行される仕組みでした。[CVE-2025-54313](https://github.com/advisories/GHSA-f29h-pxvx-f335)
:::

そこで一度、Goで書こうかと考えました。GitHub APIを呼ぶためのHTTPクライアントも、JSONを扱う機能も標準ライブラリにあります。整形には `gofmt`、静的チェックには `go vet` が使えるので、動かすときも開発するときも、あとから足すものが少なそうだなと思いました。

### Goで書くとして、どこでビルドする？

Goで書くなら、どこでビルドするか。考えたのは、ビルド済みのバイナリをリポジトリに置く方法と、Actionを使うたびに `go build` する方法です。

![Goで書いたActionの配り方の比較](/blog/assign-contributors/go-action-build-options-0eb5bd3720.webp)

[ubuntu-latest にはGoが入っている](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2604-Readme.md#go)ので、その場でビルドできます。[ubuntu-slim にはGoが入っていない](https://github.com/actions/runner-images/blob/main/images/ubuntu-slim/ubuntu-slim-Readme.md#installed-software)ので、そこで毎回ビルドするなら、先にGoを用意する必要があります。`actions/setup-go` を使う案も考えましたが、これも [npmパッケージを使う JavaScript Action](https://github.com/actions/setup-go/blob/main/package.json) です。Goのコードを標準ライブラリだけで書けても、配り方次第で利用者のジョブに入る依存は増えます。

このActionがやるのは、GitHub APIを数回叩くことです。それくらいなら `ubuntu-slim` で動かしたいし、APIを叩く前に毎回Goを用意してビルドするところまでやるのはな……と思いました。

### そもそも、このJSにnpmパッケージは要る？

そこで、最初の「JSだと依存が増えそう」という話に戻りました。イベントの情報をファイルから読んで、GitHub APIを呼んで、返ってきたJSONを扱う。ファイルは [Node.js標準の `readFile`](https://nodejs.org/docs/latest-v24.x/api/fs.html#fspromisesreadfilepath-options) で読めるし、APIは `fetch` で呼べます。テストも `node:test` で書けます。必要な処理を一つずつ見ていったら、npmパッケージを足さずに済みそうでした。

じゃあ、そもそも `package.json` って要るんだっけ？`.mjs` にすれば、`package.json` に `"type": "module"` を書かなくても [ESモジュール](https://nodejs.org/api/packages.html#packagejson-and-file-extensions) として動きます。[GitHub Actionsが用意するNode.js](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax#runs-for-javascript-actions) で、そのファイルを直接実行できる。利用者のジョブで何が必要かまで考えたら、JSのままで良さそうだなと思いました。

### TypeScriptも考えた

「それならTypeScriptでもいいんじゃない？」とも考えました。たとえば、GitHubアカウントに紐づいていないコミットでは `author` が `null` になります。型に `null` の可能性を書いておけば、そのケースの扱い忘れに気づきやすくなります。

今回は、そういうコミットをスキップすることを `node:test` で確認できたので、この規模ならJavaScriptのままでいけそうだと思いました。

:::info
Node.js 24では、型注釈などを取り除くだけで動くTypeScriptなら、ビルドせずに実行できます。CIで型チェックもするなら、別途 `tsc` などを実行します。[Node.jsのTypeScriptサポート](https://nodejs.org/docs/latest-v24.x/api/typescript.html#type-stripping)
:::

### フォーマットは手元でやる

整形にはBiomeを使っています。CIにフォーマットチェックを足せば、PRごとに書式が揃っているか確認できますが、そのためにCIでBiomeを実行することになり、このリポジトリの開発時の依存が一つ増えます。

手元で使うBiomeも、自分のPCで動かすツールとして信頼することになります。このActionでは整形は手元で済ませられるので、Biomeはローカルで使うことにし、CIで実行する依存は増やさない方針にしました。

## READMEとSECURITY.mdの書き方

### READMEを読まなくても、何をするか分かるようにしたい

他のActionのREADMEを見ていて、一番真似したくなったのが [toshimaru/auto-author-assign](https://github.com/toshimaru/auto-author-assign) のサムネイルです。READMEを読まずとも、その画像1つで「このActionを入れると担当者が付くんだな」とすぐ分かりました。

自分のActionで伝えたかったのは、**PRにコミットした人が担当者になる**ことです。そこで、何人かのコミットと、右側のAssignees欄に並んだ人を線でつなぎました。最初にAssignees欄へ目がいくように、周りを暗くして、そこだけ白くしました。

![Figmaで見比べたサムネイル案。左下のC7を採用](/blog/assign-contributors/5ae32abf70.webp)

### 使い方と必要な権限をすぐ確認できるようにした

画像を見て使ってみようと思ったら、次に知りたいのは「ワークフローに何を書けばこれは使えるようになるんだろ？」だと思います。僕が他のActionを入れるときも、まず使い方を見ます。

[READMEの導入例](https://github.com/nkoji21/assign-contributors#usage)には、どのイベントで動くか、どのランナーを使うか、どの権限が必要かをまとめて書きました。担当者を追加するジョブには `pull-requests: write` が必要で、例では `ubuntu-slim` を使っています。CIでは [ubuntu-slim と ubuntu-latest の両方でテスト](https://github.com/nkoji21/assign-contributors/blob/main/.github/workflows/ci.yml)しています。

### 脆弱性の報告先と、報告してくれる人へのお礼

`actions/labeler` を見ていたときに、GitHub Actions共通の [SECURITY.md](https://github.com/actions/.github/blob/main/SECURITY.md) がいいなと思いました。脆弱性を見つけたときの報告先がすぐ分かって、最後に報告してくれる人へのお礼があるんですよね。

自分のActionでも、脆弱性を見つけた人がそのまま非公開で報告できるよう、フォームへのリンクを載せました。最後には、報告に協力してくれる人へのお礼も入れています。[Assign ContributorsのSECURITY.md](https://github.com/nkoji21/assign-contributors/blob/main/SECURITY.md)

## リリースに向けて気をつけたこと

### 公開する前に、人が確認するところを残す

公開の仕方を考えるときに参考になったのが、azuさんの [Hardening npm Publishing](https://azu.github.io/slide/2026/hardening-npm-publishing/slide.html) です。

> ローカルから公開までの経路を段階ごとに守る必要がある

資料では、リリース用のPRをマージしたあとに、人が承認する段階があります。どこかで問題が起きても、次の段階で公開を止められる。そういう考え方がいいなと思いました。

### リリースタイミングは、使う人に関係する変更があるかどうか

自分のActionでも、マージしたら自動でリリースする案は考えました。今回は、**どの変更を出すかを自分で決めたかった**ので、手動でリリースしています。

リリースするか迷ったときは、「今使っている人がバージョンを上げると、何が変わる？」と考えました。READMEの修正ならマージまで。Actionの動作が変わるなら、新しいバージョンを出すところまでです。

## おわりに

PRに担当者を追加するだけの小さなActionですが、公開するとなると、コードを書く以外に考えることが結構ありました。Goにしようか迷ってJSに戻ってきたり、他のActionのREADMEを見て回ったり。
迷ったときは、だいたい「使う人にとってどうか」を考えると決められた気がします。次に何かを公開するときも、そこから考えようと思います。

PRの担当者を毎回手で設定している人は、よかったら [Assign Contributors](https://github.com/marketplace/actions/assign-contributors) を使ってみてください！
いいなと思ったら、[GitHub](https://github.com/nkoji21/assign-contributors) でスターをもらえるとめちゃくちゃ喜びます⭐
