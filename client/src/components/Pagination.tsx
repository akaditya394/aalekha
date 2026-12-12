import React from "react";
import { Link, useLocation } from "react-router-dom";

function Pagination({ page, pages }: { page: number; pages: number }) {
  const { pathname, search } = useLocation();
  if (pages < 2) return null;
  const to = (target: number) => {
    const params = new URLSearchParams(search);
    if (target === 1) params.delete("page");
    else params.set("page", String(target));
    const query = params.toString();
    return pathname + (query ? `?${query}` : "");
  };
  return (
    <nav aria-label="Pages" className="grid grid-cols-3 items-center gap-4 py-8">
      <span>
        {page > 1 && (
          <Link to={to(page - 1)} className="btn btn-line">
            Previous
          </Link>
        )}
      </span>
      <span className="text-center text-muted">
        Page {page} of {pages}
      </span>
      <span className="text-right">
        {page < pages && (
          <Link to={to(page + 1)} className="btn btn-line">
            Next
          </Link>
        )}
      </span>
    </nav>
  );
}

export default Pagination;
