const mongoose = require("mongoose");

// `author` is the owner's email. It predates public articles and must never be
// sent to other readers. Entries written before publishing existed have no
// `status`, so "public" is always matched as status === "published".
const postSchema = new mongoose.Schema(
  {
    author: { type: String, index: true },
    body: { type: String, default: "" },
    title: { type: String, default: "" },
    subtitle: { type: String, default: "" },
    slug: { type: String },
    category: { type: String, default: "" },
    tags: { type: [String], default: [] },
    cover: {
      url: { type: String, default: "" },
      alt: { type: String, default: "" },
      caption: { type: String, default: "" },
    },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    featured: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    excerpt: { type: String, default: "" },
    readingTime: { type: Number, default: 0 },
    publishedAt: { type: Date },
    editedAt: { type: Date },
  },
  { timestamps: true }
);

postSchema.index({ slug: 1 }, { unique: true, sparse: true });
postSchema.index({ status: 1, publishedAt: -1 });

module.exports = mongoose.model("posts", postSchema);
