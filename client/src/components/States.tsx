import React, { ReactNode, useEffect, useState } from "react";
import { ApiError } from "../lib/api";

/** Announces loading, and explains the wait when the API host is starting up from idle. */
export function LoadingNote({ label = "Loading" }: { label?: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <p role="status" className={slow ? "settle mb-8 text-muted" : "sr-only"}>
      {slow ? "The server is waking up after a quiet spell. This can take up to a minute." : label}
    </p>
  );
}

export function ErrorState({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  return (
    <div role="alert" className="py-16">
      <h2 className="title text-3xl">This didn't load</h2>
      <p className="mt-3 max-w-measure text-lg text-muted">{error.message}</p>
      <button type="button" className="btn btn-solid mt-6" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

type EmptyProps = { title: string; children?: ReactNode; action?: ReactNode; heading?: "h1" | "h2" };

export function EmptyState({ title, children, action, heading: Heading = "h2" }: EmptyProps) {
  return (
    <div className="py-14">
      <Heading className="title text-3xl sm:text-4xl">{title}</Heading>
      {children && <div className="mt-3 max-w-measure text-lg text-muted">{children}</div>}
      {action && <div className="mt-6 flex flex-wrap gap-3">{action}</div>}
    </div>
  );
}

export function RowsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex gap-6 border-b border-line py-7">
          <div className="flex-1 space-y-3">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-7 w-4/5" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-40" />
          </div>
          <div className="skeleton hidden h-36 w-52 sm:block" />
        </div>
      ))}
    </div>
  );
}
