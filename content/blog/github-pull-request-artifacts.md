---
title: GitHubの新機能「Pull Request Artifacts」を使ってみた
date: 2026-12-16
topic: GitHub
draft: false
image: /blog/github-pull-request-artifacts/cover.webp
description: Pull Request Artifactsを実際に使ってみて、PRのDescriptionとの使い分けや活用方法を考えてみました。
---

## はじめに

2026年12月15日、GitHubの新機能「Pull Request Artifacts」がPublic Previewとして公開されました！

[Pull request artifacts are now in public preview](https://blog.github.com/changelog/2026-12-15-pull-request-artifacts-public-preview/)

個人的に気になったのが、HTMLを使ってPR上でインタラクティブなレポートを閲覧できるという点ですね。

![スライダーを操作してUIの変更前後を比較する様子](/blog/github-pull-request-artifacts/ui-comparison.webp)

今回は、実際にPull Request Artifactsを使いながら、普段の開発やコードレビューにどう活用できるのかを見ていきましょー！！

:::info
2026年12月16日時点ではPublic Previewとして提供されているため、今後仕様が変更される可能性があります。
:::

## これまでのPRでの画像・動画の共有

フロントエンドの開発では、PRのDescriptionにUIの変更前後のスクリーンショットや、動作確認時に撮影した動画を添付することがあります。

この添付は、CLIからもできるようになりました。2026年9月1日に、GitHub CLI v2.99.0で `--attach` フラグが追加されています。

[GitHub CLI: Media in issues, pull requests, and comments](https://blog.github.com/changelog/2026-09-01-github-cli-media-in-issues-pull-requests-and-comments/)

例えば、変更前後の画像を添付してPRを作成する場合は、以下のように書けます。

```bash
gh pr create \
  --title "ボタンのデザインを変更" \
  --body-file description.md \
  --attach ./before.png \
  --attach ./after.png
```

`description.md` 内で添付対象の画像を参照している場合、その参照先はアップロード後のURLに置き換えられます。
`gh pr edit` にも対応しているため、作成済みのPRのDescriptionを更新することもできます。

詳しくは、公式ドキュメントの [Attaching files with GitHub CLI](https://docs.github.com/en/github-cli/github-cli/attaching-files-with-github-cli) を参照してください。

画像や動画を共有するだけであれば、これでも十分だと思います。

## Pull Request Artifactsとは

Pull Request Artifactsは、PRにMarkdownやHTMLで作成したレポートを添付し、専用の `Artifacts` タブで閲覧できる機能です。

例えば、以下のような用途に活用できます。

- UIの変更前後の比較
- パフォーマンスの計測結果
- テストの実行結果
- アーキテクチャやデータフローの変更を示す図解
- コードレビューのサマリー

また、Artifactには以下のような特徴があります。

- 特定のコミットに紐づけられる
- 同じ名前で再公開すると、既存のArtifactを更新できる
- REST APIやGitHub CLIの拡張機能、GitHub MCP Serverから公開できる

詳しい仕様については、公式ドキュメントの [Pull request artifacts](https://docs.github.com/en/pull-requests/reference/pull-request-artifacts) を参照してください。

:::info
GitHub公式の [pr-artifacts-getting-started](https://github.com/github/pr-artifacts-getting-started) では、UIの変更前後の比較やコードの変更内容の図解、複数のPR間の競合分析など、さまざまなArtifactのサンプルが公開されています。

[サンプルPR](https://github.com/github/pr-artifacts-getting-started/pull/1) から実際に閲覧することもできます。
:::

### GitHub ActionsのWorkflow Artifactsとの違い

GitHub ActionsにもArtifactsという機能がありますが、今回紹介するPull Request Artifactsとは別の機能です。

| | Workflow Artifacts | Pull Request Artifacts |
| --- | --- | --- |
| 紐づく対象 | ワークフローの実行 | PR |
| 主な用途 | ビルド成果物やテスト結果などの保存 | レポートやデモの共有 |
| 閲覧方法 | ファイルをダウンロード | PR上で閲覧 |

後ほど、この2つを組み合わせた活用例も紹介します。

## 実際に使ってみる

今回は、自分のポートフォリオサイトである [nkoji.me](https://github.com/nkoji21/nkoji.me) のPRを使って試してみます。

### セットアップ

GitHubの右上にあるプロフィールアイコンから `Feature preview` を開き、`Pull Request Artifacts` を有効にします。

![Pull Request Artifactsの有効化](/blog/github-pull-request-artifacts/feature-preview.webp)

GitHub CLIからArtifactを公開するために、拡張機能の `gh-pr-artifact` をインストールします。

```bash
gh extension install github/gh-pr-artifact
```

### Markdown Artifactを公開する

まずはMarkdownのArtifactを公開してみます。

[PR #61](https://github.com/nkoji21/nkoji.me/pull/61) のDescriptionに掲載していたOGP画像の変更前後の比較を、Markdownファイルにまとめました。画像は `--attach` フラグで添付できます。

```bash
gh pr-artifact publish \
  https://github.com/nkoji21/nkoji.me/pull/61 \
  --name ogp-comparison \
  --body-file report.md \
  --attach ./before.png \
  --attach ./after.png
```

![Markdown ArtifactでOGP画像の変更前後を比較](/blog/github-pull-request-artifacts/markdown-artifact.webp)

PR #61は既にマージ済みだったのですが、マージ済みのPRにも後からArtifactを公開できました！

### HTML Artifactを公開する

続いて、OGP画像の変更前後をスライダーで比較できるHTMLを作成してみました。

今回は、変更前後の画像をBase64で埋め込み、外部ファイルに依存しない単一のHTMLファイルにしています。

HTML Artifactを公開する場合は、HTMLファイルを直接指定します。

```bash
gh pr-artifact publish \
  https://github.com/nkoji21/nkoji.me/pull/61 \
  ogp-interactive.html
```

![HTML ArtifactでOGP画像の変更前後をスライダーで比較](/blog/github-pull-request-artifacts/html-artifact.webp)

#### HTML ArtifactでのJavaScriptの実行

実は、最初に公開したHTMLではスライダーがうまく動作しませんでした。

`<script>` タグ内で `addEventListener()` を使ってスライダーのイベントを登録していたのですが、ローカルでは正常に動作する一方、GitHub上ではスライダーを動かしても画像の表示が変わりませんでした。

そこで、イベント処理を `oninput` 属性に移してみたところ、GitHub上でも正常に動作しました！

今回作成したHTMLでの検証結果は以下のとおりです。

| JavaScriptの実装方法 | ローカル | HTML Artifact |
| --- | --- | --- |
| `<script>` タグ内で `addEventListener()` を使用 | 動作する | 動作しない |
| `oninput` 属性を使用 | 動作する | 動作する |

ちなみに、[GitHub公式のHTMLレポート生成処理](https://github.com/github/pr-artifacts-getting-started/blob/main/recipes/visual-diff-report/render-html.mjs)でも、`oninput` や `onclick` 属性を使ってイベント処理を実装していました。

同様の現象は [GitHub Community](https://github.com/orgs/community/discussions/214960#discussioncomment-20440771) でも報告されていますが、現時点では意図された仕様なのか不具合なのかは分かっていません。

また、azuさんがHTML Artifactの実行環境やファイルサイズの制約についても検証されているので、気になる方はこちらも参考にしてみてください。

https://x.com/azu_re/status/2133025575820546259

## コーディングエージェントと組み合わせてみる

コーディングエージェントに実装からPRの作成までを依頼する際に、変更内容に応じたArtifactも生成・公開してもらえると便利そうですね。

そこで、Agent Skillsを使ってClaude CodeにArtifactの生成・公開方法を教え、ブログ一覧のカードにホバーした際のアニメーションを改善するPRで試してみました。

https://github.com/nkoji21/nkoji.me/pull/83

Claude Codeが作成したHTML Artifactがこちらです！

![変更前後のカードのホバーを、速さを切り替えながら比較できるHTML Artifact](/blog/github-pull-request-artifacts/agent-hover-comparison.webp)

https://github.com/nkoji21/nkoji.me/pull/83/artifacts/1

左右のカードが連動して動くだけでなく、再生速度を切り替えてアニメーションの細かな違いを確認することもできます。
実際のページで計測した画像の拡大率も、グラフや表として掲載されています。

:::info
比較用のカードは、変更前後のCSSの設定をもとに再現したものです。
GIFは、公開されたArtifactと同じHTMLをブラウザ上で動かして撮影しています。
:::

面白いのが、今回のArtifactの具体的な構成や操作方法はこちらから指定していないという点です。

あらかじめレポートの形式を決めておかなくても、変更内容に応じて、レビュアーが何をどのように比較できると良いのかをコーディングエージェント自身に考えてもらえるのは嬉しいですね！

## GitHub Actionsと組み合わせてみる

既にPlaywrightによるE2EテストをGitHub Actionsで実行している場合、そのテスト結果をPull Request Artifactsに公開できると便利そうですね。

GitHub公式の [Visual Diffのサンプル](https://github.com/github/pr-artifacts-getting-started/blob/main/recipes/visual-diff.mjs) では、Playwrightを使って変更前後のスクリーンショットを撮影し、独自のHTMLレポートを生成しています。

今回は、Playwright標準の [HTML Reporter](https://playwright.dev/docs/test-reporters#html-reporter) が生成するテストレポートをそのまま活用できるのか、検証してみました。

https://github.com/nkoji21/nkoji.me/pull/84

実際に試してみたところ、Artifactの公開自体には成功したものの、GitHub上のプレビューは真っ白になってしまいました。

先ほどのスライダーと同じく、`<script>` タグ内のJavaScriptが実行されなかったようですね。

そこで、[JSON Reporter](https://playwright.dev/docs/test-reporters#json-reporter) を併用し、以下のような構成にしてみました。

- HTMLレポートはWorkflow Artifactsに保存する
- JSON形式のテスト結果からMarkdown形式のレポートを生成し、Pull Request Artifactsに公開する

PR上ではMarkdownレポートでテスト結果を確認し、失敗原因を詳しく調査したい場合は、HTMLレポートで各テストのステップなどを確認するという使い分けです。

### Markdown形式のテストレポートを公開する

Artifactを公開するステップを抜粋すると、以下のようになります。

```yaml
- name: Publish Markdown report
  env:
    GH_TOKEN: ${{ github.token }}
    PR_URL: ${{ github.event.pull_request.html_url }}
    HEAD_SHA: ${{ github.event.pull_request.head.sha }}
  run: |
    gh pr-artifact publish "$PR_URL" e2e-test-report/report.md \
      --name e2e-test-report \
      --commit "$HEAD_SHA"
```

今回は `pull-requests: write` 権限を付与した `GITHUB_TOKEN` を使用しているため、別途PATを発行することなくArtifactを公開できました。

なお、テストを実行するジョブとArtifactを公開するジョブを分離し、公開するジョブにのみ `pull-requests: write` 権限を付与しています。
また、forkからのPRでは公開するジョブを実行しないようにしています。

PRのHEADコミットをチェックアウトしてテストを実行し、そのコミットを `--commit` フラグで指定しています。
テストの実行中に新しいコミットがpushされた場合でも、実際にテストしたコミットにレポートを紐づけるためです。

![GitHub Actionsから公開されたMarkdown形式のテストレポート](/blog/github-pull-request-artifacts/playwright-markdown-artifact.webp)

https://github.com/nkoji21/nkoji.me/pull/84/artifacts/2

PR上でテストの実行結果を確認できるようになりました！

さらに詳しい情報が必要な場合は、レポート内のリンクからGitHub Actionsの実行ページに移動し、HTMLレポートをダウンロードできます。

### テスト失敗時の挙動を確認する

テストが失敗したときこそ、レポートを確認したいですよね。

GitHub Actionsでは、デフォルトでは前のステップや依存するジョブが失敗すると、後続の処理がスキップされます。

今回は `!cancelled()` を実行条件に含め、テストが失敗した場合でも、テストレポートが生成されていれば公開するようにしています。

実際にテストを1件失敗させてみました。

![テスト失敗時に公開されたMarkdown Artifact](/blog/github-pull-request-artifacts/playwright-failed-artifact.webp)

![失敗したテストのエラー詳細](/blog/github-pull-request-artifacts/playwright-error-detail.webp)

テストを実行するジョブは失敗、Artifactを公開するジョブは成功となり、テストの失敗を成功として扱うことなくレポートを公開できました。

その後、失敗させたテストを元に戻し、レポートがどのように更新されるのかも確認してみました。

| コミット | テスト結果 | テストジョブ | 公開ジョブ | Artifact |
| --- | --- | --- | --- | --- |
| `f16adda` | 3件成功 | 成功 | 成功 | Version 1 |
| `cbfead6` | 2件成功・1件失敗 | 失敗 | 成功 | Version 2 |
| `fbc5407` | 3件成功 | 成功 | 成功 | Version 3 |

同じ名前で公開しているため、コミットごとに新しいArtifactが追加されることなく、既存のArtifactが更新されていることも確認できました。

:::info
GitHub Actionsのステップやジョブの実行条件については、公式ドキュメントの [Status check functions](https://docs.github.com/en/actions/reference/workflows-and-actions/expressions#status-check-functions) を参照してください。
:::

## 実際に使ってみて感じたこと

### GitHubが解決しようとしている課題

そもそも、GitHubはなぜPull Request Artifactsを提供し始めたのでしょうか？

[公式のリリースノート](https://blog.github.com/changelog/2026-12-15-pull-request-artifacts-public-preview/#why-it-matters)では、コーディングエージェントによるコードの実装やレビューが増えていることを背景に挙げています。

エージェントがどのような変更を加え、何を検証したのか。
その変更がプロダクトにどのような影響を与えるのか。

こうした情報をPR上に集約することで、レビュアーが変更の妥当性を判断しやすくすることを目指しているようです。

また、エージェント自身が既存のArtifactを読み取り、不具合の調査や修正の確認に活用することも想定されています。

2026年6月に公開された [GitHub Copilotアプリ – エージェントネイティブなデスクトップ体験](https://github.blog/jp/2026-06-04-github-copilot-app-the-agent-native-desktop-experience/) でも、エージェントによる開発の加速に伴うレビュー負担の増大について言及されていました。

### PRのDescriptionではダメなのか？

ここまでいろいろと検証してきましたが、正直なところ、PRのDescriptionで良くない？と思う場面も多かったです。

例えば、今回検証したOGP画像の変更前後の比較であれば、Descriptionに画像を2枚並べておくだけでも十分だと思います。

変更の背景や目的を読みながら、そのまま変更前後の画像を確認できる方が、レビュアーにとっても自然ではないでしょうか？

実際に、[GitHub Community](https://github.com/orgs/community/discussions/214960#discussioncomment-20450318)でも、普段OverviewやDescriptionを中心にレビューしているため、Artifactsタブを見落としてしまう可能性があるという意見や、Description内にArtifactを埋め込めるようにしてほしいという要望が寄せられています。

> One ask: our reviewers live in the Overview tab and the PR description, so in practice we'd just miss the Artifacts tab during review. Could you add a way to show an artifact right in the PR description / Overview tab (for example, embedding one by name)?

一方で、複数のチームが開発するモノレポを管理している方からは、[共通のレポートを掲載する場所として期待する声](https://github.com/orgs/community/discussions/214960#discussioncomment-20444737)もありました。

> I maintain the core functionality of a mono-repo my company uses (many teams own different subparts). There are some core information about PRs that would be good to have a place for core reports and such to live, without needing everyone to individually opt in.

確かに、複数のツールやエージェントがそれぞれ異なるレポートを生成・更新するような環境であれば、Descriptionを共同で編集するよりも、それぞれ独立したArtifactとして管理できる方が扱いやすそうです。

また、個人的に便利だと感じたのが、Artifactとコミットを紐づけられる点です。

![最新のコミットから3コミット前のArtifact](/blog/github-pull-request-artifacts/artifact-commit.webp)

実際に [PR #82](https://github.com/nkoji21/nkoji.me/pull/82/artifacts) で古いコミットを指定してArtifactを公開してみたところ、`3 commits behind` と表示されました。

レビューと修正を繰り返す中で、閲覧しているレポートがどの時点のコードに対するものなのかを判断できるのは、Descriptionに画像を添付するだけでは得られないメリットの一つですね。

### コーディングエージェントとGitHub Actionsの使い分け

実際の開発に取り入れるとしたら、以下のような使い分けを考えています。

| 比較項目 | コーディングエージェント | GitHub Actions |
| --- | --- | --- |
| 生成するタイミング | 変更内容に応じて判断 | 設定したイベントに応じて実行 |
| レポートの形式 | PRごとに柔軟に変更 | あらかじめ定義 |
| 主な用途 | UIの比較、設計変更の図解 | E2Eテスト、パフォーマンス計測 |
| コストに影響する要素 | トークン消費量・使用モデル | ランナーの実行時間・種類 |

今回のホバーアニメーションのように、変更内容によって適した比較方法が異なる場合は、コーディングエージェントとの相性が良さそうです。

一方で、毎回同じ条件で検証し、継続的に結果を更新したいものについては、GitHub Actionsに任せたいところです。

ただ、既存のHTMLレポートをそのまま活用できれば手軽に導入できそうだっただけに、今回のPlaywrightの検証結果は少し残念でした。

### Artifactを生成するコストとレビューするコスト

Artifactの生成を自動化する場合は、その生成にかかるコストについても考えておきたいですね。

例えば、既にGitHub ActionsでPlaywrightによるE2Eテストを実行しているのであれば、その実行結果を利用してArtifactを生成できます。

しかし、Artifactを生成するためだけに変更前後のアプリケーションをビルドし、ブラウザを起動してスクリーンショットを撮影するとなると、CIの実行時間が増え、利用環境によっては料金にも影響します。

コーディングエージェントにレポートを生成してもらう場合も、追加でトークンを消費することになります。

そして、もう一つ気になるのが、生成されたArtifactをレビューするコストです。

コーディングエージェントによって、コードだけでなく、レビューに必要な資料も簡単に生成できるようになりました。

しかし、生成された資料が増えるほど、レビューはしやすくなるのでしょうか？

例えば、今回Claude Codeが生成したホバーアニメーションの比較用のカードは、変更前後のCSSをもとに再現したものです。

アニメーションの違いを比較するには便利ですが、実際のページでも同じように動作していることを、このデモだけで保証できるわけではありません。

[GitHubの公式ドキュメント](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/adding-artifacts-to-a-pull-request#using-an-agent-with-github-mcp-server)でも、エージェントが実際に何を確認したのか、どのコミットを検証したのかを確認するように説明されています。

レビューを楽にするために作ったレポートを、またレビューする。なんだか本末転倒な気もします。

**そのArtifactがあることで、レビュアーは何を判断しやすくなるのか。**

Artifactを生成する前に、まずはそこを考えたいなと思います。

## まとめ

GitHubの新機能「Pull Request Artifacts」を実際に使ってみました！

コーディングエージェントに変更内容に応じたインタラクティブなレポートを生成してもらえるのは、個人的にかなり面白かったです。

ただ、普段の開発で頻繁に使うかと聞かれると、正直なところ、今の自分の開発ではあまり使わないかもしれません。

Descriptionへの画像や動画の添付で十分な場面も多いですし、HTMLの実行環境にもまだ制約があります。

とはいえ、Pull Request Artifactsが今後どのように進化していくのか、引き続き注目していきたいと思います！

## 理解度チェック

選択肢を押すと、正解かどうかと、読み直すとよい節が表示されます。
問題は、記事の内容をもとに生成AIに作ってもらいました。

:::quiz
GitHub CLIからPRを作成する際、DescriptionのMarkdown内で参照しているローカル画像を `--attach` で指定すると、どのように処理されるでしょうか？

- [ ] 画像がリポジトリにコミットされ、そのファイルへの参照に置き換えられる
- [x] 画像がGitHubにアップロードされ、Markdown内の参照先がアップロード後のURLに置き換えられる
- [ ] 画像がPull Request Artifactsとして公開され、Descriptionにそのリンクが追加される

`--attach` を使うことで、画像をリポジトリにコミットせずにDescriptionに添付できます。
→ [これまでのPRでの画像・動画の共有](#これまでのprでの画像動画の共有)
:::

:::quiz
Pull Request Artifactsの特徴として正しいものはどれでしょうか？

- [ ] GitHub Actionsのワークフローからのみ公開できる
- [ ] PRのDescriptionに記載したMarkdownから自動的に生成される
- [x] MarkdownやHTMLで作成したレポートを、PR内の専用のタブで閲覧できる

人間やアプリケーション、コーディングエージェントなどが、REST APIやGitHub CLIの拡張機能などを使って公開できます。
→ [Pull Request Artifactsとは](#pull-request-artifactsとは)
:::

:::quiz
GitHub Actionsで生成したビルド成果物を後からダウンロードできるようにし、テスト結果の概要はPR上で直接閲覧できるようにしたい場合、どのように使い分けるのが適切でしょうか？

- [x] ビルド成果物をWorkflow Artifactsに保存し、テスト結果の概要をPull Request Artifactsに公開する
- [ ] ビルド成果物をPull Request Artifactsに保存し、テスト結果の概要をWorkflow Artifactsに公開する
- [ ] 両方をWorkflow Artifactsに保存するだけで、テスト結果がPRのArtifactsタブに表示される

Workflow ArtifactsとPull Request Artifactsは独立した機能であり、ファイルの保存とPR上でのレポートの閲覧という目的に応じて使い分けられます。
→ [GitHub ActionsのWorkflow Artifactsとの違い](#github-actionsのworkflow-artifactsとの違い)
:::

:::quiz
ローカルでは正常に動作するHTMLレポートをPull Request Artifactsに公開しました。
GitHub上でも公開には成功しましたが、プレビューでは一部の操作ができません。
考えられる原因として適切なものはどれでしょうか？

- [ ] HTML ArtifactはMarkdownに変換されてから表示されるため
- [x] ローカルのブラウザとGitHub上のプレビューでは、JavaScriptの実行環境に違いがあるため
- [ ] HTML Artifactを特定のコミットに紐づけていないため

今回の検証では、`<script>` タグ内で登録したイベント処理は動作しませんでしたが、`oninput` 属性を使った場合は動作しました。
→ [HTML ArtifactでのJavaScriptの実行](#html-artifactでのjavascriptの実行)
:::

:::quiz
GitHub ActionsでE2Eテストを実行している間に、新しいコミットがPRにpushされました。
実際にテストしたコードとレポートの対応関係を維持するには、どうすればよいでしょうか？

- [ ] レポートの公開直前に最新のコミットSHAを取得して指定する
- [ ] コミットを指定せず、`gh pr-artifact publish` のデフォルトの挙動に任せる
- [x] テスト対象のコミットSHAを `--commit` で明示的に指定する

デフォルトでは公開時点のPRのHEADコミットに紐づくため、テスト対象のコミットと一致しない可能性があります。
→ [Markdown形式のテストレポートを公開する](#markdown形式のテストレポートを公開する)
:::

:::quiz
PRに新しいコミットがpushされるたびに、同じ名前でテストレポートをPull Request Artifactsに公開すると、どうなるでしょうか？

- [x] 既存のArtifactが更新される
- [ ] コミットごとに同じ名前のArtifactが新しく追加される
- [ ] 異なるコミットに同じ名前のArtifactを公開することはできない

同じ名前で再公開することで、既存のArtifactを継続的に更新できます。
→ [テスト失敗時の挙動を確認する](#テスト失敗時の挙動を確認する)
:::

:::quiz
GitHub ActionsでE2Eテストが失敗した場合も、テストジョブの失敗を維持したままレポートを公開したいとします。
どのような構成が適切でしょうか？

- [ ] テストコマンドが失敗した場合も終了コードを0にする
- [ ] レポートの公開ジョブに `needs` でテストジョブを指定し、実行条件はデフォルトのままにする
- [x] テストの失敗はそのままにし、レポートの生成・公開処理が失敗時にも実行されるように条件を設定する

デフォルトでは依存するジョブが失敗すると後続のジョブがスキップされます。
今回の検証では `!cancelled()` やレポートの生成状況を実行条件に含めています。
→ [テスト失敗時の挙動を確認する](#テスト失敗時の挙動を確認する)
:::

:::quiz
コーディングエージェントが変更前後のCSSをもとに、ホバーアニメーションを再現したHTML Artifactを生成しました。
実際のページで計測した画像の拡大率も掲載されています。
このArtifactから判断できることはどれでしょうか？

- [ ] 実際のページでも、すべての画面幅でアニメーションが正常に動作すること
- [x] 再現したアニメーションの違いと、実際に計測した条件下での画像の拡大率の変化
- [ ] アニメーションの変更が、実際のページのほかの操作に影響を与えていないこと

Artifactに掲載されたデモや計測結果から判断できる範囲は、実際に再現・検証した内容に限られます。
→ [Artifactを生成するコストとレビューするコスト](#artifactを生成するコストとレビューするコスト)
:::

## 参考

- [Pull request artifacts are now in public preview - GitHub Changelog](https://blog.github.com/changelog/2026-12-15-pull-request-artifacts-public-preview/)
- [Pull request artifacts - GitHub Docs](https://docs.github.com/en/pull-requests/reference/pull-request-artifacts)
- [Adding artifacts to a pull request - GitHub Docs](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/adding-artifacts-to-a-pull-request)
- [GitHub CLI: Media in issues, pull requests, and comments - GitHub Changelog](https://blog.github.com/changelog/2026-09-01-github-cli-media-in-issues-pull-requests-and-comments/)
- [Attaching files with GitHub CLI - GitHub Docs](https://docs.github.com/en/github-cli/github-cli/attaching-files-with-github-cli)
- [github/pr-artifacts-getting-started](https://github.com/github/pr-artifacts-getting-started)
- [Pull request artifacts are now in public preview - GitHub Community](https://github.com/orgs/community/discussions/214960)
- [azuさん（@azu_re）のポスト - X](https://x.com/azu_re/status/2133025575820546259)
- [Reporters - Playwright](https://playwright.dev/docs/test-reporters)
- [GitHub Copilotアプリ – エージェントネイティブなデスクトップ体験 - GitHubブログ](https://github.blog/jp/2026-06-04-github-copilot-app-the-agent-native-desktop-experience/)