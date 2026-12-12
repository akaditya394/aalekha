import React from "react";
import { Link } from "react-router-dom";
import { ArticleRow, Byline, CategoryLink } from "../components/ArticlePreview";
import Cover from "../components/Cover";
import Newsletter from "../components/Newsletter";
import { ErrorState, LoadingNote, RowsSkeleton } from "../components/States";
import Wordmark from "../components/Wordmark";
import { useApi } from "../lib/api";
import { articlePath, langOf, tagPath } from "../lib/format";
import { HOME_TITLE, useMeta } from "../lib/meta";
import { Article, HomeResponse } from "../types";

function Lead({ article }: { article: Article }) {
  const path = articlePath(article.slug);
  const { cover } = article;
  return (
    <article
      className={`grid items-end gap-x-12 gap-y-7 pb-14 pt-8 sm:pt-12 ${
        cover ? "lg:grid-cols-[6fr_7fr]" : "lg:pb-20 lg:pt-16"
      }`}
    >
      <div className={cover ? "order-2 lg:order-none" : "max-w-5xl"}>
        <CategoryLink article={article} />
        <h2
          lang={langOf(article.title)}
          className={`title mt-2 ${
            cover ? "text-[clamp(2.4rem,5vw,4.25rem)]" : "text-[clamp(2.75rem,8vw,6.5rem)] !leading-[0.98]"
          }`}
        >
          <Link to={path} className="title-link">
            {article.title}
          </Link>
        </h2>
        <p className="mt-5 max-w-measure font-text text-xl leading-relaxed text-muted" lang={langOf(article.excerpt)}>
          {article.excerpt}
        </p>
        <div className="mt-5">
          <Byline article={article} />
        </div>
      </div>
      {cover && (
        <Link to={path} tabIndex={-1} aria-hidden="true" className="-mx-5 sm:mx-0">
          <Cover
            cover={cover}
            decorative
            eager
            sizes="(min-width: 1024px) 54vw, 100vw"
            className="aspect-[3/2] lg:aspect-[5/4]"
          />
        </Link>
      )}
    </article>
  );
}

function FirstPage() {
  return (
    <div className="flex flex-1 items-center overflow-hidden py-16">
      <div className="page">
        <div className="relative w-fit">
          {/* The stroke runs off the page: there is room for what comes next. */}
          <div className="absolute left-0 top-0 h-[17.08%] w-screen bg-ink" aria-hidden="true" />
          <Wordmark className="mt-12 h-auto w-[min(78vw,44rem)]" />
        </div>
        <h2 className="title mt-12 max-w-2xl text-3xl sm:text-5xl">Nothing has been published yet.</h2>
        <p className="mt-4 max-w-measure text-xl text-muted">
          The first article will appear here. Write privately for as long as you like, and publish when it's ready.
        </p>
        <Link to="/write" className="btn btn-solid mt-7">
          Write the first one
        </Link>
      </div>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="page pt-12">
      <LoadingNote label="Loading articles" />
      <div aria-hidden="true" className="space-y-5 pb-14">
        <div className="skeleton h-5 w-28" />
        <div className="skeleton h-16 w-11/12 max-w-4xl sm:h-24" />
        <div className="skeleton h-16 w-3/5 max-w-2xl sm:h-24" />
        <div className="skeleton h-6 w-full max-w-measure" />
      </div>
      <RowsSkeleton count={3} />
    </div>
  );
}

function Popular({ articles }: { articles: Article[] }) {
  return (
    <section aria-labelledby="popular">
      <h2 id="popular" className="hang">
        <span>Most read</span>
      </h2>
      <ol className="mt-3">
        {articles.map((article, index) => (
          <li key={article.id} className="grid grid-cols-[2rem_1fr] border-b border-line py-4">
            <span className="text-xl font-bold leading-tight text-accent" aria-hidden="true">
              {index + 1}
            </span>
            <div>
              <h3 className="text-xl font-bold leading-tight" lang={langOf(article.title)}>
                <Link to={articlePath(article.slug)} className="title-link">
                  {article.title}
                </Link>
              </h3>
              <p className="mt-1 text-[0.9375rem] text-muted">{article.author.name}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Topics({ categories, tags }: Pick<HomeResponse, "categories" | "tags">) {
  return (
    <section aria-labelledby="topics">
      <h2 id="topics" className="hang">
        <span>Topics</span>
      </h2>
      <ul className="mt-3">
        {categories.map((category) => (
          <li key={category.slug} className="border-b border-line">
            <Link
              to={`/topics/${category.slug}`}
              className="flex min-h-[2.75rem] items-center justify-between text-xl font-semibold transition-colors hover:text-accent"
            >
              {category.name}
              <span className="text-base font-normal text-muted">
                {category.count}
                <span className="sr-only"> articles</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {tags.length > 0 && (
        <ul aria-label="Tags" className="mt-5 flex flex-wrap gap-x-4">
          {tags.map((tag) => (
            <li key={tag.name}>
              <Link to={tagPath(tag.name)} className="inline-block py-1.5 text-muted hover:text-accent">
                #{tag.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Home() {
  const { data, error, reload } = useApi<HomeResponse>("/home");
  useMeta({ title: HOME_TITLE });

  return (
    <>
      <h1 className="sr-only">Aalekha, an open journal for essays, stories and ideas</h1>
      {error && (
        <div className="page">
          <ErrorState error={error} onRetry={reload} />
        </div>
      )}
      {!data && !error && <HomeSkeleton />}
      {data && !data.lead && <FirstPage />}
      {data?.lead && (
        <>
          <div className="page">
            <Lead article={data.lead} />
            {data.latest.length > 0 && (
              <div className="grid gap-x-16 gap-y-14 pb-20 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <section aria-labelledby="latest">
                  <h2 id="latest" className="hang">
                    <span>Latest</span>
                  </h2>
                  {data.latest.map((article) => (
                    <ArticleRow key={article.id} article={article} />
                  ))}
                  {data.total > data.latest.length + 1 && (
                    <Link to="/articles" className="btn btn-line mt-8">
                      All {data.total} articles
                    </Link>
                  )}
                </section>
                <aside className="space-y-14">
                  {data.popular.length > 2 && <Popular articles={data.popular} />}
                  <Topics categories={data.categories} tags={data.tags} />
                </aside>
              </div>
            )}
          </div>
          <Newsletter />
        </>
      )}
    </>
  );
}

export default Home;
