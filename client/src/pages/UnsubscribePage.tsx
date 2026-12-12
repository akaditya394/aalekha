import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { EmptyState } from "../components/States";
import { api } from "../lib/api";
import { useMeta } from "../lib/meta";

function UnsubscribePage() {
  const [params] = useSearchParams();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  useMeta({ title: "Unsubscribe", noindex: true });

  // A button rather than an automatic request: mail scanners open every link they see.
  const unsubscribe = async () => {
    setState("busy");
    setError("");
    try {
      await api("/newsletter/unsubscribe", { method: "POST", body: { token: params.get("token") || "" } });
      setState("done");
    } catch (failure) {
      setError((failure as Error).message);
      setState("idle");
    }
  };

  return (
    <div className="page py-10" aria-live="polite">
      {state === "done" ? (
        <EmptyState heading="h1" title="You're unsubscribed">
          Your address has been deleted from the list.
        </EmptyState>
      ) : (
        <EmptyState
          heading="h1"
          title="Stop receiving letters?"
          action={
            <button type="button" className="btn btn-solid" onClick={unsubscribe} disabled={state === "busy"}>
              Unsubscribe
            </button>
          }
        >
          This deletes your address from the list.
          {error && <span className="mt-3 block font-semibold text-accent">{error}</span>}
        </EmptyState>
      )}
    </div>
  );
}

export default UnsubscribePage;
