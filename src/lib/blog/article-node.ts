export type ArticleNode =
  | string
  | {
      type: string;
      props: Record<string, unknown>;
      html?: string;
      children?: ArticleNode[];
    };
