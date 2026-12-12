import React from "react";
import { Link } from "react-router-dom";
import { articlePath, formatDate, langOf, readingLabel } from "../lib/format";
import { Article } from "../types";
import Cover from "./Cover";
import SaveButton from "./SaveButton";

export function CategoryLink({ article }: { article: Pick<Article, "category"> }) {
  if (!article.category) return null;
  return (
    <Link to={`/topics/${article.category.slug}`} className="w-fit font-semibold text-accent hover:underline">
      {article.category.name}
    </Link>
  );
}

export function Byline({ article, hideAuthor }: { article: Article; hideAuthor?: boolean }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.9375rem] text-muted">
      {!hideAuthor && article.author.handle && (
        <Link to={`/author/${article.author.handle}`} className="font-semibold text-ink hover:text-accent">
          {article.author.name}
        </Link>
      )}
      {article.publishedAt && <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, true)}</time>}
      <span>{readingLabel(article.readingTime)}</span>
    </p>
  );
}

type RowProps = { article: Article; heading?: "h2" | "h3"; hideAuthor?: boolean };

/** One article in a list. */
export function ArticleRow({ article, heading: Heading = "h3", hideAuthor }: RowProps) {
  const path = articlePath(article.slug);
  return (
    <article
      className={`border-b border-line py-7 ${article.cover ? "grid grid-cols-[minmax(0,1fr)_auto] gap-x-5 sm:gap-x-8" : ""}`}
    >
      <div className="min-w-0">
        <CategoryLink article={article} />
        <Heading className="title mt-1.5 text-2xl sm:text-[1.75rem]" lang={langOf(article.title)}>
          <Link to={path} className="title-link">
            {article.title}
          </Link>
        </Heading>
        {article.excerpt && (
          <p
            className="clamp-2 mt-2.5 max-w-measure font-text text-[1.0625rem] leading-relaxed text-muted"
            lang={langOf(article.excerpt)}
          >
            {article.excerpt}
          </p>
        )}
      </div>
      {article.cover && (
        // The title is the real link; a second identical stop would only slow keyboard users down.
        <Link to={path} tabIndex={-1} aria-hidden="true" className="sm:row-span-2">
          <Cover
            cover={article.cover}
            decorative
            sizes="(min-width: 640px) 208px, 96px"
            className="h-24 w-24 sm:h-36 sm:w-52"
          />
        </Link>
      )}
      <div className="col-span-2 -mb-2 mt-2 flex items-center justify-between gap-3 sm:col-span-1">
        <Byline article={article} hideAuthor={hideAuthor} />
        <SaveButton slug={article.slug} title={article.title} />
      </div>
    </article>
  );
}

/** A taller preview for a set of two or three side by side. */
export function ArticleCard({ article }: { article: Article }) {
  const path = articlePath(article.slug);
  return (
    <article className="flex flex-col">
      {article.cover && (
        <Link to={path} tabIndex={-1} aria-hidden="true" className="mb-4 block">
          <Cover cover={article.cover} decorative sizes="(min-width: 768px) 33vw, 100vw" />
        </Link>
      )}
      <CategoryLink article={article} />
      <h3 className="title mt-1.5 text-2xl" lang={langOf(article.title)}>
        <Link to={path} className="title-link">
          {article.title}
        </Link>
      </h3>
      {!article.cover && (
        <p className="clamp-4 mt-2.5 font-text leading-relaxed text-muted" lang={langOf(article.excerpt)}>
          {article.excerpt}
        </p>
      )}
      <div className="mt-3">
        <Byline article={article} />
      </div>
    </article>
  );
}
