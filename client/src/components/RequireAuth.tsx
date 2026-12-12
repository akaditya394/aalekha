import React, { ReactNode } from "react";
import { useAppSelector } from "../app/hooks";
import { useMeta } from "../lib/meta";
import SignInButton from "./SignInButton";
import { EmptyState, LoadingNote } from "./States";

function SignInPrompt() {
  useMeta({ title: "Sign in", noindex: true });
  return (
    <div className="page py-10">
      <EmptyState heading="h1" title="Sign in to write" action={<SignInButton>Continue with Google</SignInButton>}>
        Your notebook is private. Nothing you write is visible to anyone else until you publish it.
      </EmptyState>
    </div>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const status = useAppSelector((state) => state.user.status);
  if (status === "checking") {
    return (
      <div className="page py-16">
        <LoadingNote label="Checking your sign-in" />
        <div className="skeleton h-12 w-2/3" aria-hidden="true" />
      </div>
    );
  }
  return status === "in" ? <>{children}</> : <SignInPrompt />;
}

export default RequireAuth;
