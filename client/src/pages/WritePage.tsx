import React, { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import ArticleHeader from "../components/ArticleHeader";
import ConfirmDialog from "../components/ConfirmDialog";
import CoverField from "../components/CoverField";
import Field from "../components/Field";
import GrowingText from "../components/GrowingText";
import { useMarkdownTools } from "../components/MarkdownEditor";
import { Prose, useProse } from "../components/Prose";
import { EmptyState, ErrorState, LoadingNote } from "../components/States";
import { api, ApiError, useApi } from "../lib/api";
import { Form, SaveState, useDraft } from "../lib/draft";
import { articlePath } from "../lib/format";
import { useMeta } from "../lib/meta";
import { Category, OwnFullArticle } from "../types";

function Preview({ form, category }: { form: Form; category: Category | null }) {
  const { html } = useProse(form.body);
  return (
    <div className="page pb-24">
      <ArticleHeader article={{ ...form, title: form.title || "Untitled", category }} />
      <div className="mx-auto mt-10 max-w-measure sm:mt-14">
        {form.body.trim() ? <Prose html={html} /> : <p className="text-muted">Your text will appear here.</p>}
      </div>
    </div>
  );
}

const statusText = (state: SaveState, published: boolean, dirty: boolean) => {
  if (state === "saving") return "Saving…";
  if (state === "failed") return "Not saved. Your changes are kept on this device.";
  if (published) return dirty ? "Published, with changes to publish" : "Published";
  if (state === "saved" && !dirty) return "Draft saved. Only you can see it.";
  return "Private draft";
};

// Where to send the author for each problem the server can report, in page order.
const FIELDS = [
  ["title", "title"],
  ["subtitle", "subtitle"],
  ["body", "body"],
  ["category", "category"],
  ["tags", "tags"],
  ["coverAlt", "cover-alt"],
];

function Editor({ loaded, onCreated }: { loaded: OwnFullArticle | null; onCreated: (id: string) => void }) {
  const navigate = useNavigate();
  const canPublish = useAppSelector((state) => state.user.profile?.canPublish !== false);
  const { data: categories } = useApi<Category[]>("/categories");
  const draft = useDraft(loaded, onCreated);
  const { form, update, article, published, dirty, state, errors, save } = draft;
  const { toolbar, bodyProps } = useMarkdownTools();
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<"delete" | "unpublish" | null>(null);

  useMeta({ title: form.title || "New entry", noindex: true });

  const submit = async () => {
    setBusy(true);
    try {
      const result = await save("published");
      toast.success(published ? "Article updated" : "Published");
      navigate(articlePath(result.slug));
    } catch (failure) {
      const error = failure as ApiError;
      toast.error(error.message);
      const first = FIELDS.find(([key]) => error.fields?.[key]);
      if (first) {
        setPreview(false);
        setTimeout(() => document.getElementById(first[1])?.focus(), 50);
      }
    } finally {
      setBusy(false);
    }
  };
  const unpublish = async () => {
    try {
      await save("draft");
      toast.success("Back in your private drafts");
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  const remove = async () => {
    try {
      await draft.remove();
      toast.success("Deleted");
      navigate("/studio");
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  return (
    <>
      <div className="sticky top-[var(--header)] z-10 border-b border-line bg-paper">
        <div className="page flex flex-wrap items-center gap-x-5 gap-y-1 py-2">
          <p role="status" className="min-w-0 flex-1 text-[0.9375rem] leading-tight text-muted">
            {statusText(state, published, dirty)}
            {state === "failed" && !published && (
              <button type="button" className="link ml-2 py-1" onClick={() => save().catch(() => {})}>
                Try again
              </button>
            )}
          </p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-line" aria-pressed={preview} onClick={() => setPreview(!preview)}>
              {preview ? "Edit" : "Preview"}
            </button>
            {canPublish && (
              <button type="button" className="btn btn-solid" onClick={submit} disabled={busy || (published && !dirty)}>
                {busy ? "Publishing…" : published ? "Update" : "Publish"}
              </button>
            )}
          </div>
          {!preview && <div className="w-full">{toolbar}</div>}
        </div>
      </div>

      {preview && (
        <Preview form={form} category={categories?.find((item) => item.slug === form.category) || null} />
      )}
      {/* Hidden rather than removed, so the undo history and cursor survive a preview. */}
      <div hidden={preview}>
        <h1 className="sr-only">{article ? "Edit your entry" : "New entry"}</h1>
        <div className="page grid gap-x-16 gap-y-14 pb-24 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="mx-auto w-full max-w-[44rem]">
            {draft.restored && (
              <div className="mb-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 bg-tint px-4 py-3">
                <p>We brought back changes from this device that hadn't been saved.</p>
                <button type="button" className="link py-1" onClick={draft.discardRestored}>
                  Discard them
                </button>
              </div>
            )}
            <GrowingText
              id="title"
              label="Title"
              placeholder="Title"
              maxLength={140}
              className="title text-4xl sm:text-6xl"
              value={form.title}
              error={errors.title}
              onChange={(event) => update({ title: event.target.value.replace(/\n/g, " ") })}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                event.preventDefault();
                document.getElementById("subtitle")?.focus();
              }}
            />
            <div className="mt-4">
              <GrowingText
                id="subtitle"
                label="Subtitle"
                placeholder="A line about what this is (optional)"
                maxLength={240}
                className="font-text text-xl leading-relaxed text-muted"
                value={form.subtitle}
                error={errors.subtitle}
                onChange={(event) => update({ subtitle: event.target.value.replace(/\n/g, " ") })}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  document.getElementById("body")?.focus();
                }}
              />
            </div>
            <div className="mt-8">
              <GrowingText
                {...bodyProps}
                id="body"
                label="Text, written in Markdown"
                placeholder="Begin anywhere."
                className="prose min-h-[24rem]"
                value={form.body}
                error={errors.body}
                onChange={(event) => update({ body: event.target.value })}
              />
            </div>
          </div>

          <section aria-label="Details" className="space-y-7 border-t border-line pt-8 lg:border-0 lg:pt-2">
            <Field id="category" label="Category" error={errors.category} hint="Needed only when you publish.">
              <select
                className="field h-[2.9rem]"
                value={form.category}
                onChange={(event) => update({ category: event.target.value })}
              >
                <option value="">Choose one</option>
                {categories?.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="tags" label="Tags" error={errors.tags} hint="Up to five, separated by commas.">
              <input
                className="field"
                autoCapitalize="none"
                value={form.tags}
                onChange={(event) => update({ tags: event.target.value })}
              />
            </Field>
            <CoverField cover={form.cover} errors={errors} onChange={(cover) => update({ cover })} />
            {!canPublish && (
              <p className="text-muted">Publishing is limited to editors here. You can keep as many private drafts as you like.</p>
            )}
            {article && (
              <div className="-mx-2 flex flex-wrap border-t border-line pt-3">
                {published && (
                  <>
                    <Link to={articlePath(article.slug)} className="btn btn-quiet">
                      View
                    </Link>
                    <button type="button" className="btn btn-quiet" onClick={() => setDialog("unpublish")}>
                      Unpublish
                    </button>
                  </>
                )}
                <button type="button" className="btn btn-quiet" onClick={() => setDialog("delete")}>
                  Delete
                </button>
              </div>
            )}
          </section>
        </div>
      </div>

      {dialog === "unpublish" && (
        <ConfirmDialog
          title="Unpublish this article?"
          confirm="Unpublish"
          onConfirm={unpublish}
          onClose={() => setDialog(null)}
        >
          Readers will no longer be able to open it. It stays in your private drafts, and its address is kept in case you
          publish it again.
        </ConfirmDialog>
      )}
      {dialog === "delete" && (
        <ConfirmDialog title="Delete this for good?" confirm="Delete" onConfirm={remove} onClose={() => setDialog(null)}>
          It will be removed{published ? " from the site and from your writing" : " from your writing"}. This can't be undone.
        </ConfirmDialog>
      )}
    </>
  );
}

function ExistingEntry({ id }: { id: string }) {
  const [state, setState] = useState<{ article?: OwnFullArticle; error?: ApiError }>({});
  const load = useCallback(() => {
    setState({});
    // Always a fresh copy: editing an out-of-date one could undo newer changes.
    api<OwnFullArticle>(`/me/articles/${id}`, { auth: true })
      .then((article) => setState({ article }))
      .catch((error) => setState({ error: error instanceof ApiError ? error : new ApiError(0, error.message) }));
  }, [id]);
  useEffect(load, [load]);

  if (state.article) return <Editor loaded={state.article} onCreated={() => {}} />;
  return (
    <div className="page py-14">
      {!state.error && (
        <>
          <LoadingNote label="Opening your entry" />
          <div className="skeleton h-14 max-w-2xl" aria-hidden="true" />
        </>
      )}
      {state.error?.status === 404 && (
        <EmptyState
          heading="h1"
          title="That entry isn't in your writing"
          action={
            <Link to="/studio" className="btn btn-solid">
              Your writing
            </Link>
          }
        >
          It may have been deleted, or it belongs to another account.
        </EmptyState>
      )}
      {state.error && state.error.status !== 404 && <ErrorState error={state.error} onRetry={load} />}
    </div>
  );
}

/**
 * /write starts a new entry and /write/:id opens one. A new entry gets its id at the
 * first save; the address changes then, but the same editor must stay in place.
 */
function WritePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const session = useRef({ id, created: "", key: 0 });
  if (id !== session.current.id) {
    const justCreated = Boolean(id) && id === session.current.created;
    session.current = { id, created: justCreated ? id! : "", key: session.current.key + (justCreated ? 0 : 1) };
  }
  const onCreated = useCallback(
    (created: string) => {
      session.current.created = created;
      navigate(`/write/${created}`, { replace: true });
    },
    [navigate]
  );

  if (id && id !== session.current.created) return <ExistingEntry key={session.current.key} id={id} />;
  return <Editor key={session.current.key} loaded={null} onCreated={onCreated} />;
}

export default WritePage;
