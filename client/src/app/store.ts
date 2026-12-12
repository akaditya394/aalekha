import { configureStore } from "@reduxjs/toolkit";
import readerReducer, { loadReader, ReaderState, STORAGE_KEY, syncReader } from "../features/reader/readerSlice";
import userReducer from "../features/user/userSlice";

export const store = configureStore({ reducer: { user: userReducer, reader: readerReducer } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Reading preferences and saved articles live in this browser; no account needed.
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)");
const applyPreferences = ({ theme, textSize }: ReaderState) => {
  const root = document.documentElement;
  root.dataset.theme = theme === "auto" ? (prefersDark.matches ? "dark" : "light") : theme;
  root.dataset.textSize = textSize;
  const paper = getComputedStyle(root).getPropertyValue("--paper").trim().split(/\s+/).join(", ");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", `rgb(${paper})`);
};

let current = store.getState().reader;
applyPreferences(current);
store.subscribe(() => {
  const { reader } = store.getState();
  if (reader === current) return;
  current = reader;
  applyPreferences(reader);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reader));
  } catch {}
});
prefersDark.addEventListener?.("change", () => applyPreferences(current));
window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY) store.dispatch(syncReader(loadReader()));
});
