import React from "react";
import { Link, NavLink, useParams, useSearchParams } from "react-router-dom";
import { ArticleRow } from "../components/ArticlePreview";
import Pagination from "../components/Pagination";
import SearchBox from "../components/SearchBox";
import { EmptyState, ErrorState, LoadingNote, RowsSkeleton } from "../components/States";
import { useApi } from "../lib/api";
import { plural } from "../lib/format";
import { useMeta } from "../lib/meta";
import { ArticleList, Category } from "../types";

const tabClass = (active: boolean) =>
  `inline-flex min-h-[2.75rem] items-center whitespace-nowrap font-semibold transition-colors hover:text-accent ${
    active ? "text-accent" : "text-muted"
  }`;

/** Every list of articles: all, by topic, by tag, and search results. */
function ArticlesPage({ searching = false }: { searching?: boolean }) {
  const { category, tag } = useParams();
  const [params] = useSearchParams();
  const q = searching ? (params.get("q") || "").trim() : "";
  const popular = params.get("sort") === "popular";
  const { data: categories } = useApi<Category[]>("/categories");
  const current = categories?.find((item) => item.slug === category);

  const request = new URLSearchParams();
  if (category) request.set("category", category);
  if (tag) request.set("tag", tag);
  if (q) request.set("q", q);
  if (popular) request.set("sort", "popular");
  if (params.get("page")) request.set("page", params.get("page")!);
  const { data, error, loading, reload } = useApi<ArticleList>(searching && !q ? null : `/articles?${request}`);

  let title = "All articles";
  if (searching) title = q ? `Search: ${q}` : "Search";
  const unknownTopic = Boolean(category && categories && !current);
  if (category) title = current?.name || (unknownTopic ? "No such topic" : "Topic");
  if (tag) title = `#${tag}`;
  useMeta({
    title,
    description: current?.description || (tag ? `Articles tagged ${tag} on Aalekha.` : undefined),
    noindex: searching || Boolean(data && !data.total),
  });

  const topics = (categories || []).filter((item) => item.count || item.slug === category);

  return (
    <div className="page max-w-5xl pb-20 pt-10 sm:pt-14">
      {searching ? (
        <>
          <h1 className="sr-only">Search</h1>
          <SearchBox />
        </>
      ) : (
        <>
          <h1 className="title text-5xl sm:text-7xl">{title}</h1>
          {current && <p className="mt-4 max-w-measure text-xl text-muted">{current.description}</p>}
          {tag && <p className="mt-4 text-xl text-muted">Articles with this tag</p>}
          {topics.length > 0 && (
            <nav aria-label="Topics" className="-mx-5 mt-8 overflow-x-auto px-5 sm:mx-0 sm:px-0">
              <ul className="flex gap-6 sm:flex-wrap sm:gap-y-0">
                <li>
                  <NavLink to="/articles" className={({ isActive }) => tabClass(isActive)}>
                    All
                  </NavLink>
                </li>
                {topics.map((item) => (
                  <li key={item.slug}>
                    <NavLink to={`/topics/${item.slug}`} className={({ isActive }) => tabClass(isActive)}>
                      {item.name}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </>
      )}

      {(data || loading) && !unknownTopic && (
        <div className={`mt-6 flex min-h-[3.25rem] items-center justify-between gap-4 ${
            searching ? "" : "border-t-[length:var(--stroke)] border-ink"
          }`}>
          <p role="status" className="text-muted">
            {data ? plural(data.total, "article") : "Looking…"}
          </p>
          {!searching && data && data.total > 1 && (
            <nav aria-label="Order" className="flex gap-5">
              <Link to="?" className={tabClass(!popular)} aria-current={popular ? undefined : "true"}>
                Newest
              </Link>
              <Link to="?sort=popular" className={tabClass(popular)} aria-current={popular ? "true" : undefined}>
                Most read
              </Link>
            </nav>
          )}
        </div>
      )}

      {loading && (
        <>
          <LoadingNote label="Loading articles" />
          <RowsSkeleton />
        </>
      )}
      {error && <ErrorState error={error} onRetry={reload} />}
      {searching && !q && <p className="mt-6 text-lg text-muted">Results appear as you type.</p>}
      {data?.articles.map((article) => (
        <ArticleRow key={article.id} article={article} heading="h2" />
      ))}
      {data && data.articles.length === 0 && (
        <EmptyState
          title={q ? `Nothing matches “${q}”` : unknownTopic ? "The address may be mistyped" : data.total ? "That's past the last page" : "Nothing here yet"}
          action={
            <Link to="/articles" className="btn btn-line">
              Browse all articles
            </Link>
          }
        >
          {q && "Try fewer words, or a different spelling."}
          {!q && !unknownTopic && !data.total && "When something is published here, it will show up on this page."}
        </EmptyState>
      )}
      {data && data.articles.length > 0 && <Pagination page={data.page} pages={data.pages} />}
    </div>
  );
}

export default ArticlesPage;
