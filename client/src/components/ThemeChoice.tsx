import React from "react";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { setTheme, Theme } from "../features/reader/readerSlice";
import Segmented from "./Segmented";

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "auto", label: "Device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

function ThemeChoice() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.reader.theme);
  return <Segmented legend="Appearance" options={OPTIONS} value={theme} onChange={(value) => dispatch(setTheme(value))} />;
}

export default ThemeChoice;
