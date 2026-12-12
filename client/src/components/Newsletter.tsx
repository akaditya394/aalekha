import React, { FormEvent, useRef, useState } from "react";
import { api, ApiError } from "../lib/api";

function Newsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setState("busy");
    setError("");
    try {
      await api("/newsletter", { method: "POST", body: { email } });
      setState("done");
    } catch (failure) {
      setError((failure as ApiError).message);
      setState("idle");
      input.current?.focus();
    }
  };

  return (
    <section aria-labelledby="newsletter-title" className="bg-tint">
      <div className="page grid items-end gap-x-16 gap-y-7 py-14 md:grid-cols-2">
        <div>
          <h2 id="newsletter-title" className="title text-3xl sm:text-4xl">
            Letters, now and then
          </h2>
          <p className="mt-3 max-w-md text-lg">
            Leave an address and we'll write when there is something worth your time. You can unsubscribe whenever you
            like.
          </p>
        </div>
        {state === "done" ? (
          <p role="status" className="settle text-xl font-semibold text-accent">
            You're on the list. Thank you for reading.
          </p>
        ) : (
          <form onSubmit={submit} noValidate>
            <label htmlFor="newsletter-email" className="mb-1.5 block font-semibold">
              Email address
            </label>
            <div className="flex flex-col gap-3 xs:flex-row">
              <input
                ref={input}
                id="newsletter-email"
                type="email"
                autoComplete="email"
                className="field min-w-0 flex-1"
                value={email}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "newsletter-error" : undefined}
                onChange={(event) => setEmail(event.target.value)}
              />
              <button type="submit" className="btn btn-solid" disabled={state === "busy"}>
                {state === "busy" ? "Subscribing…" : "Subscribe"}
              </button>
            </div>
            {error && (
              <p id="newsletter-error" role="alert" className="mt-2 font-semibold text-accent">
                {error}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  );
}

export default Newsletter;
