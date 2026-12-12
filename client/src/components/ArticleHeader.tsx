import React, { ReactNode } from "react";
import { langOf } from "../lib/format";
import { Article } from "../types";
import { CategoryLink } from "./ArticlePreview";
import Cover from "./Cover";

type Props = { article: Pick<Article, "title" | "subtitle" | "category" | "cover">; children?: ReactNode };

/** Title, subtitle and cover. Shared by the article page and the editor's preview. */
function ArticleHeader({ article, children }: Props) {
  const { cover } = article;
  return (
    <>
      <div className="mx-auto max-w-4xl pt-10 sm:pt-16">
        <CategoryLink article={article} />
        <h1 className="title mt-3 text-[clamp(2.5rem,6.5vw,4.75rem)] !leading-[1.02]" lang={langOf(article.title)}>
          {article.title}
        </h1>
        {article.subtitle && (
          <p
            className="mt-5 max-w-3xl font-text text-xl leading-relaxed text-muted sm:text-2xl sm:leading-relaxed"
            lang={langOf(article.subtitle)}
          >
            {article.subtitle}
          </p>
        )}
        {children}
      </div>
      {cover && (
        <figure className="mx-auto mt-8 max-w-5xl sm:mt-10">
          <div className="-mx-5 sm:mx-0">
            <Cover
              key={cover.url}
              cover={cover}
              eager
              sizes="(min-width: 1024px) 1024px, 100vw"
              className="aspect-[3/2] sm:aspect-[16/9]"
            />
          </div>
          {cover.caption && <figcaption className="caption">{cover.caption}</figcaption>}
        </figure>
      )}
    </>
  );
}

export default ArticleHeader;
