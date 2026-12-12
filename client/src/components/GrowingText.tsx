import React, { forwardRef, TextareaHTMLAttributes } from "react";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string; label: string; error?: string };

/** A textarea as tall as its text. CSS does the sizing, so long pages don't jump while typing. */
const GrowingText = forwardRef<HTMLTextAreaElement, Props>(({ label, error, className = "", id, ...props }, ref) => (
  <div>
    <div className={`grow-text ${className}`} data-value={`${props.value || props.placeholder} `}>
      <textarea
        ref={ref}
        id={id}
        rows={1}
        aria-label={label}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
    </div>
    {error && (
      <p id={`${id}-error`} className="mt-2 font-semibold text-accent">
        {error}
      </p>
    )}
  </div>
));

export default GrowingText;
