export type Category = { slug: string; name: string; description: string; count?: number };
export type Author = { handle: string; name: string; photoURL: string; bio: string };
export type Profile = Author & { email: string; isEditor: boolean; canPublish: boolean };
export type Cover = { url: string; alt: string; caption: string };

type ArticleBase = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  category: Category | null;
  tags: string[];
  cover: Cover | null;
  readingTime: number;
  featured: boolean;
  publishedAt: string | null;
  editedAt: string | null;
};
export type Article = ArticleBase & { author: Author };
export type FullArticle = Article & { body: string };
export type OwnArticle = ArticleBase & {
  status: "draft" | "published";
  views: number;
  createdAt: string;
  updatedAt: string;
};
export type OwnFullArticle = OwnArticle & { body: string };

type ArticleLink = { slug: string; title: string };
export type ArticleResponse = {
  article: FullArticle;
  related: Article[];
  previous: ArticleLink | null;
  next: ArticleLink | null;
};
export type ArticleList = { articles: Article[]; total: number; page: number; pages: number };
export type HomeResponse = {
  lead: Article | null;
  latest: Article[];
  popular: Article[];
  categories: Category[];
  tags: { name: string; count: number }[];
  total: number;
};
