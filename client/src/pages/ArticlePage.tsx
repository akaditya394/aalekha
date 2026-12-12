import React, { useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import ArticleHeader from "../components/ArticleHeader";
import { ArticleCard } from "../components/ArticlePreview";
import Avatar from "../components/Avatar";
import OwnerTools from "../components/OwnerTools";
import { Contents, Prose, useProse } from "../components/Prose";
import ReadingTools, { ShareMenu } from "../components/ReadingTools";
import { EmptyState, ErrorState, LoadingNote } from "../components/States";
import { useApi } from "../lib/api";
import { articlePath, formatDate, langOf, readingLabel, tagPath } from "../lib/format";
import { imageUrl } from "../lib/images";
import { SITE_URL, useMeta } from "../lib/meta";
import { useReading, useViewCount } from "../lib/reading";
import { ArticleResponse, FullArticle } from "../types";

function useArticleMeta(article: FullArticle) {
  const { author } = article;
  const image = article.cover ? new URL(imageUrl(article.cover.url), window.location.href).href : undefined;
  useMeta({
    title: article.title,
    description: article.excerpt,
    image,
    type: "article",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: article.title,
      description: article.excerpt,
      image,
      datePublished: article.publishedAt,
      dateModified: article.editedAt || article.publishedAt,
      author: { "@type": "Person", name: author.name, url: `${SITE_URL}/author/${author.handle}` },
      publisher: { "@type": "Organization", name: "Aalekha", url: SITE_URL },
      mainEntityOfPage: `${SITE_URL}${articlePath(article.slug)}`,
    },
  });
}

function ArticleView({ data, onChange }: { data: ArticleResponse; onChange: () => void }) {
  const { article, related, previous, next } = data;
  const { author } = article;
  const body = useRef<HTMLDivElement>(null);
  const { html, headings } = useProse(article.body);
  const active = useReading(body, headings);
  useViewCount(article.slug);
  useArticleMeta(article);

  // The browser looks for #section before the article has loaded, so go there now.
  useEffect(() => {
    let id = window.location.hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {}
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  return (
    <>
      <article className="page">
        <ArticleHeader article={article}>
          <div className="mt-7 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex items-center gap-3">
              <Avatar name={author.name} url={author.photoURL} className="h-12 w-12" />
              <div className="leading-snug">
                <Link to={`/author/${author.handle}`} className="font-semibold hover:text-accent">
                  {author.name}
                </Link>
                <p className="flex flex-wrap gap-x-4 text-[0.9375rem] text-muted">
                  {article.publishedAt && <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>}
                  <span>{readingLabel(article.readingTime)}</span>
                </p>
              </div>
            </div>
            <ReadingTools slug={article.slug} title={article.title} />
          </div>
          <OwnerTools article={article} onChange={onChange} />
        </ArticleHeader>

        <div className="mt-10 grid sm:mt-14 xl:grid-cols-[1fr_minmax(0,40rem)_1fr] xl:gap-x-12">
          <div className="mx-auto w-full max-w-measure xl:mx-0">
            {headings.length >= 3 && (
              <>
                <nav
                  aria-label="Contents"
                  className="sticky top-28 hidden max-h-[calc(100vh-9rem)] max-w-[15rem] overflow-y-auto xl:block"
                >
                  <h2 className="mb-2 font-semibold">In this article</h2>
                  <Contents headings={headings} active={active} />
                </nav>
                <details className="mb-9 border-y border-line xl:hidden">
                  <summary className="cursor-pointer py-3 font-semibold">In this article</summary>
                  <nav aria-label="Contents" className="pb-4">
                    <Contents headings={headings} />
                  </nav>
                </details>
              </>
            )}
          </div>
          <div className="mx-auto w-full min-w-0 max-w-measure">
            <div ref={body}>
              <Prose html={html} />
            </div>

            <div className="mt-14">
              {article.editedAt && <p className="mb-5 text-muted">Last edited {formatDate(article.editedAt)}</p>}
              <div className="flex items-center justify-between gap-4 border-t border-line pt-2">
                <ul aria-label="Tags" className="flex flex-wrap gap-x-4">
                  {article.tags.map((tag) => (
                    <li key={tag}>
                      <Link to={tagPath(tag)} className="inline-block py-2 font-semibold text-muted hover:text-accent">
                        #{tag}
                      </Link>
                    </li>
                  ))}
                </ul>
                <ShareMenu slug={article.slug} title={article.title} />
              </div>
              <div className="mt-8 flex gap-5">
                <Avatar name={author.name} url={author.photoURL} className="h-16 w-16 text-2xl" />
                <div>
                  <p className="text-xl font-bold">{author.name}</p>
                  {author.bio && <p className="mt-1 text-muted">{author.bio}</p>}
                  <Link to={`/author/${author.handle}`} className="link mt-1 inline-block py-1">
                    More from {author.name}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {(previous || next) && (
          <nav
            aria-label="Previous and next articles"
            className="mt-16 grid gap-x-12 border-t border-line sm:grid-cols-2"
          >
            {previous && (
              <Link to={articlePath(previous.slug)} className="group block py-6">
                <span className="text-muted">Previous</span>
                <span
                  className="title mt-1 block text-2xl transition-colors group-hover:text-accent"
                  lang={langOf(previous.title)}
                >
                  {previous.title}
                </span>
              </Link>
            )}
            {next && (
              <Link to={articlePath(next.slug)} className="group block py-6 sm:col-start-2 sm:text-right">
                <span className="text-muted">Next</span>
                <span
                  className="title mt-1 block text-2xl transition-colors group-hover:text-accent"
                  lang={langOf(next.title)}
                >
                  {next.title}
                </span>
              </Link>
            )}
          </nav>
        )}
      </article>

      <section aria-labelledby="related" hidden={!related.length} className="page pb-20 pt-10">
        <h2 id="related" className="hang">
          <span>Keep reading</span>
        </h2>
        <div className="mt-8 grid gap-x-10 gap-y-12 md:grid-cols-3">
          {related.map((item) => (
            <ArticleCard key={item.id} article={item} />
          ))}
        </div>
      </section>
    </>
  );
}

export function MissingArticle() {
  useMeta({ title: "Article not found", noindex: true });
  return (
    <div className="page py-10">
      <EmptyState
        heading="h1"
        title="We couldn't find that article"
        action={
          <>
            <Link to="/articles" className="btn btn-solid">
              Browse all articles
            </Link>
            <Link to="/search" className="btn btn-line">
              Search
            </Link>
          </>
        }
      >
        It may have been unpublished by its author, or the address might be mistyped.
      </EmptyState>
    </div>
  );
}

function ArticlePage() {
  const { slug = "" } = useParams();
  const { data, error, reload } = useApi<ArticleResponse>(`/articles/${encodeURIComponent(slug)}`);

  if (data) return <ArticleView key={data.article.id} data={data} onChange={reload} />;
  if (error?.status === 404) return <MissingArticle />;
  if (error) {
    return (
      <div className="page">
        <ErrorState error={error} onRetry={reload} />
      </div>
    );
  }
  return (
    <div className="page pt-16">
      <div className="mx-auto max-w-4xl space-y-5">
        <LoadingNote label="Loading article" />
        <div className="skeleton h-5 w-24" aria-hidden="true" />
        <div className="skeleton h-16 w-full" aria-hidden="true" />
        <div className="skeleton h-16 w-2/3" aria-hidden="true" />
        <div className="skeleton h-12 w-60" aria-hidden="true" />
      </div>
    </div>
  );
}

export default ArticlePage;
