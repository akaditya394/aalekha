const path = require("path");

const list = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

module.exports = {
  siteName: "Aalekha",
  siteDescription:
    "Aalekha is an open journal for essays, stories and ideas, with a private notebook behind it.",
  siteUrl: (process.env.SITE_URL || "https://aalekha.netlify.app").replace(/\/+$/, ""),
  firebaseProjectId: process.env.FIREBASE_PROJECT_ID || "aalekha-eba7a",
  editorEmails: list(process.env.EDITOR_EMAILS),
  editorsOnly: process.env.PUBLISHING === "editors",
  authEmulator:
    process.env.NODE_ENV !== "production" && Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST),
  clientBuild: path.resolve(__dirname, process.env.CLIENT_BUILD || "../client/build"),

  // Edit this list to change the sections of the publication.
  categories: [
    { slug: "journal", name: "Journal", description: "Days written down while they were still warm." },
    { slug: "essays", name: "Essays", description: "An argument, or a question, followed to its end." },
    { slug: "wellbeing", name: "Wellbeing", description: "Attention, rest, gratitude and the habits that hold." },
    { slug: "culture", name: "Culture", description: "Film, music, food, language and the places between them." },
    { slug: "books", name: "Books", description: "Reading notes, reviews and marginalia." },
    { slug: "technology", name: "Technology", description: "Building things, and what they do to us." },
    { slug: "travel", name: "Travel", description: "Dispatches from elsewhere, near or far." },
    { slug: "fiction", name: "Fiction", description: "Short stories, poems and other inventions." },
  ],
};
