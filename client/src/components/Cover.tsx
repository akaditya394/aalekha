import React, { useState } from "react";
import { imageSources } from "../lib/images";
import { Cover as CoverType } from "../types";

type Props = { cover: CoverType; sizes: string; eager?: boolean; className?: string; decorative?: boolean };

/** A cover image in a fixed frame, so text never jumps when it loads. */
function Cover({ cover, sizes, eager, className = "aspect-[3/2]", decorative }: Props) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`overflow-hidden bg-line ${className}`}>
      {failed ? (
        <span className="flex h-full items-center justify-center p-4 text-center text-sm text-muted">
          {decorative ? "" : cover.alt}
        </span>
      ) : (
        <img
          {...imageSources(cover.url)}
          sizes={sizes}
          alt={decorative ? "" : cover.alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}

export default Cover;
