import React, { ReactElement, ReactNode } from "react";

type Props = { id: string; label: string; hint?: ReactNode; error?: string; children: ReactElement };

/** Ties a label, hint and error message to one input. */
function Field({ id, label, hint, error, children }: Props) {
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      {React.cloneElement(children, {
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": described || undefined,
      })}
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-[0.9375rem] text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 font-semibold text-accent">
          {error}
        </p>
      )}
    </div>
  );
}

export default Field;
