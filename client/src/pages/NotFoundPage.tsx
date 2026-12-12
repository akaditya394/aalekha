import React from "react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/States";
import { useMeta } from "../lib/meta";

function NotFoundPage() {
  useMeta({ title: "Page not found", noindex: true });
  return (
    <div className="page py-10">
      <EmptyState
        heading="h1"
        title="There's no page at this address"
        action={
          <>
            <Link to="/" className="btn btn-solid">
              Go to the home page
            </Link>
            <Link to="/search" className="btn btn-line">
              Search
            </Link>
          </>
        }
      >
        The link may be old or mistyped.
      </EmptyState>
    </div>
  );
}

export default NotFoundPage;
