import React, { useState } from "react";
import toast from "react-hot-toast";
import { Link, useNavigate } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import { api, clearCache } from "../lib/api";
import { FullArticle } from "../types";
import ConfirmDialog from "./ConfirmDialog";

/** Edit for the author; feature and unpublish for editors. Nothing for anyone else. */
function OwnerTools({ article, onChange }: { article: FullArticle; onChange: () => void }) {
  const navigate = useNavigate();
  const profile = useAppSelector((state) => state.user.profile);
  const [confirming, setConfirming] = useState(false);
  const isOwn = profile?.handle === article.author.handle;
  if (!profile || (!isOwn && !profile.isEditor)) return null;

  const path = `/editor/articles/${encodeURIComponent(article.slug)}`;
  const run = async (action: () => Promise<unknown>, message: string, after: () => void) => {
    try {
      await action();
      clearCache();
      toast.success(message);
      after();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };
  const feature = () =>
    run(
      () => api(`${path}/featured`, { method: "PUT", auth: true, body: { featured: !article.featured } }),
      article.featured ? "No longer featured" : "Featured on the home page",
      onChange
    );
  const unpublish = () =>
    run(() => api(`${path}/unpublish`, { method: "POST", auth: true }), "Moved back to private drafts", () => navigate("/"));

  return (
    <div className="no-print -mx-2 mt-5 flex flex-wrap items-center gap-x-3">
      {isOwn && (
        <Link to={`/write/${article.id}`} className="btn btn-quiet">
          Edit
        </Link>
      )}
      {profile.isEditor && (
        <>
          <button type="button" className="btn btn-quiet" onClick={feature}>
            {article.featured ? "Stop featuring" : "Feature on home page"}
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => setConfirming(true)}>
            Unpublish
          </button>
        </>
      )}
      {confirming && (
        <ConfirmDialog
          title="Unpublish this article?"
          confirm="Unpublish"
          onConfirm={unpublish}
          onClose={() => setConfirming(false)}
        >
          Readers will no longer be able to open it. It goes back to {isOwn ? "your" : "its author's"} private drafts, and
          nothing is deleted.
        </ConfirmDialog>
      )}
    </div>
  );
}

export default OwnerTools;
