const color = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    // Only these colours exist, so every page stays on the same palette.
    colors: {
      transparent: "transparent",
      current: "currentColor",
      paper: color("paper"),
      surface: color("surface"),
      ink: color("ink"),
      muted: color("muted"),
      line: color("line"),
      accent: color("accent"),
      tint: color("tint"),
    },
    fontFamily: {
      display: ["'Anek Latin Variable'", "'Anek Devanagari Variable'", "system-ui", "sans-serif"],
      text: ["'Literata Variable'", "'Tiro Devanagari Hindi'", "Georgia", "serif"],
    },
    extend: {
      maxWidth: { page: "78rem", measure: "40rem" },
      screens: { xs: "420px" },
    },
  },
  plugins: [],
};
