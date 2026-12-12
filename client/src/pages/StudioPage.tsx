import React, { useState } from "react";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import ConfirmDialog from "../components/ConfirmDialog";
import { EmptyState, ErrorState, LoadingNote, RowsSkeleton } from "../components/States";
import { api, apiFile, clearCache, useApi } from "../lib/api";
import { articlePath, formatDate, langOf, plural, readingLabel } from "../lib/format";
import { useMeta } from "../lib/meta";
import { backupKey } from "../lib/session";
import { OwnArticle } from "../types";

const nameOf = (article: OwnArticle) => article.title || article.excerpt || "Empty entry";

function EntryRow({ article, onDelete }: { article: OwnArticle; onDelete: () => void }) {
  const published = article.status === "published";
  const name = nameOf(article);
  return (
    <li className="grid gap-x-8 gap-y-2 border-b border-line py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <div className="min-w-0">
        <h3 className={`clamp-2 ${article.title ? "title text-2xl" : "font-text text-lg"}`} lang={langOf(name)}>
          <Link to={`/write/${article.id}`} className="title-link">
            {name}
          </Link>
        </h3>
        <p className="mt-1.5 flex flex-wrap gap-x-4 text-[0.9375rem] text-muted">
          <span>
            {published ? `Published ${formatDate(article.publishedAt!, true)}` : `Edited ${formatDate(article.updatedAt, true)}`}
          </span>
          {article.readingTime > 0 && <span>{readingLabel(article.readingTime)}</span>}
          {published && <span>{plural(article.views, "view")}</span>}
        </p>
      </div>
      <div className="-ml-2 flex gap-2 sm:ml-0">
        {published && (
          <Link to={articlePath(article.slug)} className="btn btn-quiet" aria-label={`View ${name}`}>
            View
          </Link>
        )}
        <Link to={`/write/${article.id}`} className="btn btn-quiet" aria-label={`Edit ${name}`}>
          Edit
        </Link>
        <button type="button" className="btn btn-quiet" aria-label={`Delete ${name}`} onClick={onDelete}>
          Delete
        </button>
      </div>
    </li>
  );
}

function EditorDesk() {
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try {
      const url = URL.createObjectURL(await apiFile("/editor/subscribers.csv"));
      const link = Object.assign(document.createElement("a"), { href: url, download: "aalekha-subscribers.csv" });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section aria-labelledby="desk" className="mt-16">
      <h2 id="desk" className="hang">
        <span>Editor's desk</span>
      </h2>
      <p className="mt-4 max-w-measure text-muted">
        Open any published article to feature or unpublish it. The subscriber list includes a personal unsubscribe link for
        each address; put it in every letter you send.
      </p>
      <button type="button" className="btn btn-line mt-5" onClick={download} disabled={busy}>
        {busy ? "Preparing…" : "Download subscribers"}
      </button>
    </section>
  );
}

function StudioPage() {
  const profile = useAppSelector((state) => state.user.profile);
  const { data, error, loading, reload } = useApi<OwnArticle[]>("/me/articles", { auth: true });
  const [doomed, setDoomed] = useState<OwnArticle | null>(null);
  const [filter, setFilter] = useState("");
  useMeta({ title: "Your writing", noindex: true });

  const matches = (data || []).filter((article) =>
    `${article.title} ${article.excerpt} ${article.tags.join(" ")}`.toLowerCase().includes(filter.trim().toLowerCase())
  );
  const groups = [
    { title: "Private drafts", items: matches.filter((article) => article.status === "draft") },
    { title: "Published", items: matches.filter((article) => article.status === "published") },
  ];

  const remove = async () => {
    if (!doomed) return;
    try {
      await api(`/me/articles/${doomed.id}`, { method: "DELETE", auth: true });
      localStorage.removeItem(backupKey(doomed.id));
      clearCache();
      toast.success("Deleted");
      reload();
    } catch (failure) {
      toast.error((failure as Error).message);
    }
  };

  return (
    <div className="page max-w-5xl pb-20 pt-10 sm:pt-14">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h1 className="title text-5xl sm:text-7xl">Your writing</h1>
        <Link to="/write" className="btn btn-solid">
          New entry
        </Link>
      </div>
      {loading && (
        <div className="mt-8">
          <LoadingNote label="Loading your writing" />
          <RowsSkeleton count={3} />
        </div>
      )}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && data.length === 0 && (
        <EmptyState
          title="A blank page, all yours"
          action={
            <Link to="/write" className="btn btn-solid">
              Start writing
            </Link>
          }
        >
          Entries are private until you publish them. A line about today is enough to begin.
        </EmptyState>
      )}
      {data && data.length > 8 && (
        <div className="mt-8 max-w-sm">
          <label htmlFor="filter" className="mb-1.5 block font-semibold">
            Find an entry
          </label>
          <input id="filter" type="search" className="field" value={filter} onChange={(event) => setFilter(event.target.value)} />
        </div>
      )}
      {data && data.length > 0 && matches.length === 0 && (
        <p role="status" className="mt-8 text-lg text-muted">
          None of your entries match “{filter}”.
        </p>
      )}
      {groups.map(
        ({ title, items }) =>
          items.length > 0 && (
            <section key={title} aria-label={title} className="mt-12">
              <h2 className="hang">
                <span>
                  {title} <span className="font-normal text-muted">{items.length}</span>
                </span>
              </h2>
              <ul className="mt-2">
                {items.map((article) => (
                  <EntryRow key={article.id} article={article} onDelete={() => setDoomed(article)} />
                ))}
              </ul>
            </section>
          )
      )}
      {profile?.isEditor && <EditorDesk />}
      {doomed && (
        <ConfirmDialog title="Delete this for good?" confirm="Delete" onConfirm={remove} onClose={() => setDoomed(null)}>
          “{nameOf(doomed).slice(0, 80)}” will be removed{doomed.status === "published" ? " from the site and from your writing" : ""}.
          This can't be undone.
        </ConfirmDialog>
      )}
    </div>
  );
}

export default StudioPage;
