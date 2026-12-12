import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type Theme = "auto" | "light" | "dark";
export type TextSize = "small" | "medium" | "large";
export interface ReaderState {
  theme: Theme;
  textSize: TextSize;
  saved: string[];
}

export const STORAGE_KEY = "aalekha.reader";

export const loadReader = (): ReaderState => {
  let stored: Partial<ReaderState> = {};
  try {
    stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {};
  } catch {}
  return {
    theme: stored.theme === "light" || stored.theme === "dark" ? stored.theme : "auto",
    textSize: stored.textSize === "small" || stored.textSize === "large" ? stored.textSize : "medium",
    saved: Array.isArray(stored.saved) ? stored.saved.filter((item) => typeof item === "string") : [],
  };
};

export const readerSlice = createSlice({
  name: "reader",
  initialState: loadReader,
  reducers: {
    setTheme: (state, action: PayloadAction<Theme>) => {
      state.theme = action.payload;
    },
    setTextSize: (state, action: PayloadAction<TextSize>) => {
      state.textSize = action.payload;
    },
    toggleSaved: (state, action: PayloadAction<string>) => {
      const index = state.saved.indexOf(action.payload);
      if (index >= 0) state.saved.splice(index, 1);
      else state.saved.unshift(action.payload);
    },
    syncReader: (state, action: PayloadAction<ReaderState>) => action.payload,
  },
});

export const { setTheme, setTextSize, toggleSaved, syncReader } = readerSlice.actions;
export default readerSlice.reducer;
