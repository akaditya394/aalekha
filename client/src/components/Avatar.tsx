import React, { useState } from "react";

type Props = { name?: string | null; url?: string | null; className?: string };

function Avatar({ name, url, className = "h-10 w-10" }: Props) {
  const [failed, setFailed] = useState(false);
  if (url && !failed) {
    return (
      <img
        src={url}
        alt=""
        // Google's image host can refuse requests that carry a referrer.
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`shrink-0 rounded-full bg-line object-cover ${className}`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-ink font-bold uppercase leading-none text-paper ${className}`}
    >
      {Array.from(name || "?")[0]}
    </span>
  );
}

export default Avatar;
