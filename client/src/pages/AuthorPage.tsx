import React from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { ArticleRow } from "../components/ArticlePreview";
import Avatar from "../components/Avatar";
import Pagination from "../components/Pagination";
import { EmptyState, ErrorState, LoadingNote, RowsSkeleton } from "../components/States";
import { useApi } from "../lib/api";
import { plural } from "../lib/format";
import { useMeta } from "../lib/meta";
import { ArticleList, Author } from "../types";

function AuthorPage() {
  const { handle = "" } = useParams();
  const [params] = useSearchParams();
  const page = params.get("page") || "1";
  const name = encodeURIComponent(handle);
  const author = useApi<Author & { count: number }>(`/authors/${name}`);
  const list = useApi<ArticleList>(`/articles?author=${name}&page=${encodeURIComponent(page)}`);
  const missing = author.error?.status === 404;
  useMeta({
    title: missing ? "Author not found" : author.data?.name || "Author",
    description: author.data?.bio || undefined,
    noindex: missing,
  });

  if (missing) {
    return (
      <div className="page py-10">
        <EmptyState heading="h1" title="We couldn't find that author">
          They may not have published anything yet.
        </EmptyState>
      </div>
    );
  }
  const error = author.error || list.error;
  return (
    <div className="page max-w-5xl pb-20 pt-10 sm:pt-14">
      {error && (
        <ErrorState
          error={error}
          onRetry={() => {
            author.reload();
            list.reload();
          }}
        />
      )}
      {author.data && (
        <div className="flex flex-col gap-6 pb-12 sm:flex-row sm:items-center">
          <Avatar name={author.data.name} url={author.data.photoURL} className="h-24 w-24 text-4xl" />
          <div>
            <h1 className="title text-4xl sm:text-6xl">{author.data.name}</h1>
            {author.data.bio && <p className="mt-3 max-w-measure text-xl text-muted">{author.data.bio}</p>}
          </div>
        </div>
      )}
      {!error && (
        <section aria-labelledby="author-articles">
          <h2 id="author-articles" className="hang">
            <span>{author.data ? plural(author.data.count, "article") : "Articles"}</span>
          </h2>
          {list.loading && (
            <>
              <LoadingNote label="Loading articles" />
              <RowsSkeleton count={3} />
            </>
          )}
          {list.data?.articles.map((article) => (
            <ArticleRow key={article.id} article={article} hideAuthor />
          ))}
          {list.data && <Pagination page={list.data.page} pages={list.data.pages} />}
        </section>
      )}
    </div>
  );
}

export default AuthorPage;
