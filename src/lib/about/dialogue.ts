export type TopicPanel = "skills" | "activities" | "books" | "socials" | "none";

export type ScriptLine = string | { text: string; card: number };

export type Topic = {
  id: string;
  choice: string;
  panel: TopicPanel;
  lines: ScriptLine[];
  pinned?: boolean;
};

export const DIALOGUE = {
  opening: [
    "こんにちは〜！えぬこじだよ！！",
    "デザインが好きなソフトウェアエンジニアで、普段は Web を中心にいろんなものを作ってるよ。",
    "せっかく来てくれたんだし、ちょっと話していかない？",
  ],
  returning: ["あ、また来てくれたんだ！！"],
  prompt: "何か聞きたいことある？",
  afterTopic: "ほかにも聞きたいことある？",
  welcomeBack: {
    greeting: "おかえり！",
    resume: "おかえり！さっきの続きね。",
  },
  allHeard: {
    thanks: "え、全部聞いてくれたの！？ありがとう！！",
    invite: "ここで話してないことも、直接ならなんでも話せるよ〜！",
  },
  more: {
    choice: "ほかのことも聞いていい？",
    reply: "もちろん！",
  },
  topics: [
    {
      id: "skills",
      choice: "何ができるの？",
      panel: "skills",
      lines: [
        {
          text: "Web プロダクトを作ってるよ〜！フロントエンドからバックエンド、運用までやるよ。",
          card: 0,
        },
        {
          text: "コードを書くのも好きだけど、Figma でデザインするのも好きなんだよね。",
          card: 1,
        },
        {
          text: "そもそも何を作るべきなのか、どういう体験にしたいのか。そういうところから考えることもあるよ。",
          card: 2,
        },
        "ちなみに、このサイトのデザインも Figma で作ってるよ！！",
      ],
    },
    {
      id: "activities",
      choice: "今どこにいるの？",
      panel: "activities",
      lines: [
        {
          text: "Yamada UI という OSS のメンテナーをやってるよ！！",
          card: 0,
        },
        {
          text: "42 Tokyo では、プログラミングやコンピュータの仕組みについて学んでる。",
          card: 1,
        },
        {
          text: "あとは、IT系の専門学校にも通ってるよ。",
          card: 2,
        },
        "どれも今も続けているよ〜！",
      ],
    },
    {
      id: "values",
      choice: "大切にしてることは？",
      panel: "none",
      lines: [
        "使っていて心地よくて、また使いたいと思ってもらえるものを作りたいなぁと思ってる。",
        "このページも、普通に自己紹介を並べるだけじゃ面白くないなぁと思って、こんな形にしてみたよ！！",
        "触ってて気持ちいいなって思ってもらえたら、嬉しいな〜！",
      ],
    },
    {
      id: "design-and-engineering",
      choice: "なぜデザインも？",
      panel: "none",
      lines: [
        "うーーん、自分が思い描いたものを、自分の手で形にしたいからかなぁ。",
        "こんなものがあったらいいな、とか、こうだったら使いやすいのになぁ、とか。",
        "考えたものを実際に形にして、人に使ってもらえるのって楽しいんだよね。",
      ],
    },
    {
      id: "interests",
      choice: "好きなことは？",
      panel: "none",
      lines: [
        "音楽が好きだよ！！ 特に、曲の歌詞をじっくり読むのが好きなんだよね。",
        "どういうことを考えて、どんな気持ちでこの歌詞を書いたんだろう、とか。",
        "人が何を考えているのか、どんな気持ちなのかを知ることが好きなんだと思う。",
        "言葉にメロディがついて、それが誰かの気持ちに届くって、なんかいいよね。",
      ],
    },
    {
      id: "books",
      choice: "どんな本を読むの？",
      panel: "books",
      lines: [
        "技術書をよく読むよ〜！",
        {
          text: "読んだ本はブクログの本棚に並べてるから、よかったら覗いてみてね！！",
          card: 1,
        },
      ],
    },
    {
      id: "contact",
      choice: "話してみたい",
      panel: "socials",
      pinned: true,
      lines: [
        "おーー！嬉しい...!!",
        "技術の話でも、デザインの話でも、全然関係ない話でも！！",
        "気軽に声かけてね〜！",
      ],
    },
  ] satisfies Topic[],
};
