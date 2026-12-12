import React from "react";
import { Link } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { ArticleRow } from "../components/ArticlePreview";
import { EmptyState, ErrorState, LoadingNote, RowsSkeleton } from "../components/States";
import { toggleSaved } from "../features/reader/readerSlice";
import { useApi } from "../lib/api";
import { useMeta } from "../lib/meta";
import { ArticleList } from "../types";

function SavedPage() {
  const dispatch = useAppDispatch();
  const saved = useAppSelector((state) => state.reader.saved);
  // Fetched once per visit, so removing an article doesn't reload the rest.
  const [requested] = React.useState(() => saved.slice(0, 100));
  const { data, error, loading, reload } = useApi<ArticleList>(
    requested.length ? `/articles?slugs=${encodeURIComponent(requested.join(","))}` : null
  );
  useMeta({ title: "Saved articles", noindex: true });

  const found = new Map((data?.articles || []).map((article) => [article.slug, article]));
  const gone = data ? requested.filter((slug) => saved.includes(slug) && !found.has(slug)) : [];

  return (
    <div className="page max-w-5xl pb-20 pt-10 sm:pt-14">
      <h1 className="title text-5xl sm:text-7xl">Saved</h1>
      <p className="mt-4 text-xl text-muted">Kept in this browser, so they're here without an account.</p>
      {saved.length === 0 ? (
        <EmptyState
          title="Nothing saved yet"
          action={
            <Link to="/articles" className="btn btn-solid">
              Find something to read
            </Link>
          }
        >
          Use the bookmark beside any article to keep it for later.
        </EmptyState>
      ) : (
        <div className="mt-8 border-t-[length:var(--stroke)] border-ink">
          {loading && (
            <>
              <LoadingNote label="Loading saved articles" />
              <RowsSkeleton count={Math.min(saved.length, 4)} />
            </>
          )}
          {error && <ErrorState error={error} onRetry={reload} />}
          {saved.map((slug) => {
            const article = found.get(slug);
            return article && <ArticleRow key={slug} article={article} heading="h2" />;
          })}
          {gone.length > 0 && (
            <p className="py-6 text-muted">
              {gone.length === 1 ? "One saved article is" : `${gone.length} saved articles are`} no longer published.{" "}
              <button type="button" className="link" onClick={() => gone.forEach((slug) => dispatch(toggleSaved(slug)))}>
                Remove from this list
              </button>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default SavedPage;
