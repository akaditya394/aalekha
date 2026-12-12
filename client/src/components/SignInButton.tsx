import React, { ReactNode, useState } from "react";
import toast from "react-hot-toast";
import { signIn } from "../lib/session";

function SignInButton({ children = "Sign in", className = "btn btn-solid" }: { children?: ReactNode; className?: string }) {
  const [busy, setBusy] = useState(false);
  const onClick = async () => {
    setBusy(true);
    try {
      if (await signIn()) toast.success("You're signed in");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" className={className} onClick={onClick} disabled={busy}>
      {busy ? "Signing in…" : children}
    </button>
  );
}

export default SignInButton;
