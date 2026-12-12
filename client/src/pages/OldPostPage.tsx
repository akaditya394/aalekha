import React from "react";
import { Navigate, useParams } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import { LoadingNote } from "../components/States";
import { useApi } from "../lib/api";
import { articlePath } from "../lib/format";
import { MissingArticle } from "./ArticlePage";

/** Addresses from the first version, /post/<id>: published ones are public, the rest open for their owner. */
function OldPostPage() {
  const { postId = "" } = useParams();
  const status = useAppSelector((state) => state.user.status);
  const id = encodeURIComponent(postId);
  const published = useApi<{ slug: string }>(`/resolve/${id}`);
  const own = useApi<{ id: string }>(published.error && status === "in" ? `/me/articles/${id}` : null, { auth: true });

  if (published.data) return <Navigate to={articlePath(published.data.slug)} replace />;
  if (own.data) return <Navigate to={`/write/${own.data.id}`} replace />;
  if (published.error && (status === "out" || own.error)) return <MissingArticle />;
  return (
    <div className="page py-16">
      <LoadingNote />
    </div>
  );
}

export default OldPostPage;
