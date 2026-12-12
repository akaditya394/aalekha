import type { User } from "firebase/auth";
import { store } from "../app/store";
import { loggedIn, loggedOut, setProfile } from "../features/user/userSlice";
import { Profile } from "../types";

// Firebase is large and reading needs none of it, so it loads after the page does.
let loaded: Promise<typeof import("../firebase")> | undefined;
const firebase = () => {
  if (!loaded) {
    loaded = import("../firebase");
    loaded.catch(() => (loaded = undefined));
  }
  return loaded;
};

const BACKUP_PREFIX = "aalekha.backup.";
export const backupKey = (id?: string) => `${BACKUP_PREFIX}${id || "new"}`;

export const getToken = async () => {
  const { auth } = await firebase();
  if (!auth.currentUser) throw new Error("Please sign in to continue.");
  return auth.currentUser.getIdToken();
};

export const refreshProfile = async () => {
  const { api } = await import("./api");
  try {
    store.dispatch(setProfile(await api<Profile>("/me", { auth: true })));
  } catch {
    // Reading still works without it; pages that need the profile show their own error.
  }
};

const onUser = (user: User | null) => {
  if (!user) {
    store.dispatch(loggedOut());
    return;
  }
  store.dispatch(loggedIn({ name: user.displayName, email: user.email || "", photoURL: user.photoURL }));
  refreshProfile();
};

export const startSession = async () => {
  try {
    const [{ auth }, { onAuthStateChanged }] = await Promise.all([firebase(), import("firebase/auth")]);
    return onAuthStateChanged(auth, onUser);
  } catch {
    store.dispatch(loggedOut());
    return () => {};
  }
};

/** Resolves to false when the person closed the window themselves. */
export const signIn = async () => {
  const [{ auth, provider }, { signInWithPopup }] = await Promise.all([firebase(), import("firebase/auth")]);
  try {
    await signInWithPopup(auth, provider);
    return true;
  } catch (error: any) {
    const code = String(error?.code || "");
    if (/popup-closed-by-user|cancelled-popup-request|user-cancelled/.test(code)) return false;
    if (code.includes("popup-blocked")) throw new Error("Your browser blocked the sign-in window. Allow pop-ups for this site and try again.");
    if (code.includes("network")) throw new Error("We couldn't reach Google. Check your connection and try again.");
    throw new Error("Sign-in didn't go through. Please try again.");
  }
};

export const signOut = async () => {
  const [{ auth }, firebaseAuth, { clearCache }] = await Promise.all([firebase(), import("firebase/auth"), import("./api")]);
  await firebaseAuth.signOut(auth);
  // Leave no private writing behind on a shared computer.
  clearCache();
  Object.keys(localStorage)
    .filter((key) => key.startsWith(BACKUP_PREFIX))
    .forEach((key) => localStorage.removeItem(key));
};
