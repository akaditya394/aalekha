import { useCallback, useEffect, useRef, useState } from "react";
import { Cover, OwnFullArticle } from "../types";
import { api, ApiError, clearCache } from "./api";
import { backupKey } from "./session";

export type Form = {
  title: string;
  subtitle: string;
  body: string;
  category: string;
  tags: string;
  cover: Cover | null;
};

export const emptyForm: Form = { title: "", subtitle: "", body: "", category: "", tags: "", cover: null };

export const formOf = (article: OwnFullArticle): Form => ({
  title: article.title,
  subtitle: article.subtitle,
  body: article.body,
  category: article.category?.slug || "",
  tags: article.tags.join(", "),
  cover: article.cover,
});

const payloadOf = (form: Form) => ({ ...form, tags: form.tags.split(",") });
const same = (a: Form, b: Form) => JSON.stringify(payloadOf(a)) === JSON.stringify(payloadOf(b));
const hasContent = (form: Form) => Boolean((form.title + form.subtitle + form.body).trim() || form.cover);

/** Unsaved writing is mirrored to this browser on every change, so a crash or lost connection costs nothing. */
export const readBackup = (id?: string): Form | null => {
  try {
    const stored = JSON.parse(localStorage.getItem(backupKey(id)) || "null");
    return stored && typeof stored.body === "string" ? { ...emptyForm, ...stored } : null;
  } catch {
    return null;
  }
};
const writeBackup = (id: string | undefined, form: Form | null) => {
  try {
    if (form) localStorage.setItem(backupKey(id), JSON.stringify(form));
    else localStorage.removeItem(backupKey(id));
  } catch {
    // Storage can be full or blocked; saving to the server still works.
  }
};

export type SaveState = "idle" | "saving" | "saved" | "failed";
const AUTOSAVE_DELAY = 1500;

/**
 * Holds one piece of writing. Drafts save themselves; changes to a published
 * article wait until the author chooses to update it.
 */
export function useDraft(loaded: OwnFullArticle | null, onCreated: (id: string) => void) {
  const [article, setArticle] = useState(loaded);
  const server = useRef(loaded ? formOf(loaded) : emptyForm);
  const [restored, setRestored] = useState(() => {
    const backup = readBackup(loaded?.id);
    return Boolean(backup && !same(backup, server.current));
  });
  const [form, setForm] = useState(() => (restored ? readBackup(loaded?.id)! : server.current));
  const [state, setState] = useState<SaveState>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const latest = useRef({ form, article });
  latest.current = { form, article };
  const id = useRef(loaded?.id);
  const mounted = useRef(true);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const created = useRef(onCreated);
  created.current = onCreated;

  const published = article?.status === "published";
  const dirty = !same(form, server.current);

  const send = useCallback(async (status?: "draft" | "published") => {
    const sent = latest.current.form;
    const isNew = !id.current;
    if (mounted.current) setState("saving");
    try {
      const result = await api<OwnFullArticle>(isNew ? "/me/articles" : `/me/articles/${id.current}`, {
        method: isNew ? "POST" : "PATCH",
        auth: true,
        body: { ...payloadOf(sent), ...(status ? { status } : {}) },
      });
      if (isNew) writeBackup(undefined, null);
      id.current = result.id;
      server.current = sent;
      const changedSince = !same(latest.current.form, sent);
      writeBackup(result.id, changedSince ? latest.current.form : null);
      clearCache();
      if (mounted.current) {
        setArticle(result);
        // An autosave succeeding says nothing about what publishing still needs.
        if (status) setErrors({});
        setRestored(false);
        setState("saved");
        if (isNew) created.current(result.id);
      }
      return result;
    } catch (error) {
      if (mounted.current) {
        setErrors((error as ApiError).fields || {});
        setState("failed");
      }
      throw error;
    }
  }, []);

  // One request at a time, so a slow save can never overwrite a newer one or create a second copy.
  const save = useCallback(
    (status?: "draft" | "published") => {
      const run = queue.current.then(() => send(status));
      queue.current = run.catch(() => {});
      return run;
    },
    [send]
  );

  useEffect(() => {
    if (!dirty) return undefined;
    writeBackup(id.current, form);
    if (published || (!id.current && !hasContent(form))) return undefined;
    const timer = setTimeout(() => save().catch(() => {}), AUTOSAVE_DELAY);
    return () => clearTimeout(timer);
  }, [form, dirty, published, save]);

  // Leaving the page before the timer fires still saves a draft.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const { form: last, article: current } = latest.current;
      if (current?.status !== "published" && hasContent(last) && !same(last, server.current)) save().catch(() => {});
    };
  }, [save]);

  const update = useCallback((change: Partial<Form>) => {
    setForm((current) => ({ ...current, ...change }));
    setErrors((current) => {
      const next = { ...current };
      Object.keys(change).forEach((key) => delete next[key]);
      if (change.cover !== undefined) delete next.coverAlt;
      return next;
    });
  }, []);

  const discardRestored = useCallback(() => {
    writeBackup(id.current, null);
    setForm(server.current);
    setRestored(false);
  }, []);

  /** Waits for anything in flight, then removes the article and its local copy. */
  const remove = useCallback(async () => {
    await queue.current;
    if (id.current) await api(`/me/articles/${id.current}`, { method: "DELETE", auth: true });
    writeBackup(id.current, null);
    server.current = latest.current.form;
    clearCache();
  }, []);

  return { form, update, article, published, dirty, state, errors, save, restored, discardRestored, remove };
}
