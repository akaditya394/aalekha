const crypto = require("crypto");
const Post = require("../models/post");
const config = require("../config");
const { HttpError, text } = require("./http");
const { plainText, readingTime, clip, slugify } = require("./text");
const { authorsByEmail, publicAuthor } = require("./authors");

const PUBLISHED = { status: "published" };
const LIMITS = { title: 140, subtitle: 240, body: 200000, tags: 5, tag: 30, caption: 240 };

const summary = (post) => ({
  id: String(post._id),
  slug: post.slug || "",
  title: post.title || "",
  subtitle: post.subtitle || "",
  excerpt: post.excerpt || "",
  category: config.categories.find((item) => item.slug === post.category) || null,
  tags: post.tags || [],
  cover: post.cover?.url ? post.cover : null,
  readingTime: post.readingTime || 0,
  featured: Boolean(post.featured),
  publishedAt: post.publishedAt || null,
  editedAt: post.editedAt || null,
});

const withAuthors = async (posts) => {
  const authors = await authorsByEmail(posts.map((post) => post.author));
  return posts.map((post) => ({ ...summary(post), author: publicAuthor(authors.get(post.author)) }));
};

// What the owner sees. Older entries have no stored excerpt or reading time.
const ownView = (post, { body = false } = {}) => {
  const plain = post.excerpt && post.readingTime ? "" : plainText(post.body);
  return {
    ...summary(post),
    excerpt: post.excerpt || clip(plain, 200),
    readingTime: post.readingTime || readingTime(plain),
    status: post.status === "published" ? "published" : "draft",
    views: post.views || 0,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    ...(body ? { body: post.body || "" } : {}),
  };
};

const isImageUrl = (url) =>
  /^\/api\/images\/[a-f0-9]{32}(\?s=\d+x\d+)?$/.test(url) || /^https:\/\/[^\s"'<>]+$/.test(url);

const cleanTag = (tag) =>
  text(tag, 60).replace(/^#+/, "").replace(/[\s/]+/g, " ").toLowerCase().slice(0, LIMITS.tag).trim();

// Copies recognised fields from a request onto a post, rejecting anything over the limits.
const applyInput = (post, input) => {
  const fields = {};
  const take = (key, max) => {
    if (typeof input[key] !== "string") return;
    if (input[key].length > max) fields[key] = `Keep this under ${max.toLocaleString("en")} characters.`;
    else post[key] = key === "body" ? input[key] : input[key].trim();
  };
  take("title", LIMITS.title);
  take("subtitle", LIMITS.subtitle);
  take("body", LIMITS.body);

  if (typeof input.category === "string") {
    if (input.category && !config.categories.some((item) => item.slug === input.category)) {
      fields.category = "Choose a category from the list.";
    } else post.category = input.category;
  }
  if (Array.isArray(input.tags)) {
    const tags = [...new Set(input.tags.map(cleanTag).filter(Boolean))];
    if (tags.length > LIMITS.tags) fields.tags = `Use up to ${LIMITS.tags} tags.`;
    else post.tags = tags;
  }
  if (input.cover === null) post.cover = { url: "", alt: "", caption: "" };
  else if (input.cover && typeof input.cover === "object") {
    const url = text(input.cover.url, 1000);
    if (url && !isImageUrl(url)) fields.cover = "Use an uploaded image or a link that starts with https://";
    else {
      post.cover = {
        url,
        alt: text(input.cover.alt, LIMITS.caption),
        caption: text(input.cover.caption, LIMITS.caption),
      };
    }
  }
  if (Object.keys(fields).length) throw new HttpError(422, "Some details need another look.", fields);

  const plain = plainText(post.body);
  post.readingTime = readingTime(plain);
  post.excerpt = post.subtitle || clip(plain, 200);
};

const assertPublishable = (post) => {
  const fields = {};
  if (!post.title) fields.title = "Give the article a title.";
  if (!post.body.trim()) fields.body = "Write something before publishing.";
  if (!post.category) fields.category = "Choose a category.";
  if (post.cover?.url && !post.cover.alt) {
    fields.coverAlt = "Describe the cover image for readers who can't see it.";
  }
  if (Object.keys(fields).length) throw new HttpError(422, "The article isn't ready to publish yet.", fields);
};

const savePost = async (post) => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const needsSlug = post.status === "published" && !post.slug;
    if (needsSlug) {
      const base = slugify(post.title) || "article";
      const taken = attempt > 0 || (await Post.exists({ slug: base }));
      post.slug = taken ? `${base}-${crypto.randomBytes(3).toString("hex")}` : base;
    }
    try {
      return await post.save();
    } catch (error) {
      if (error.code !== 11000 || !needsSlug) throw error;
      post.slug = undefined;
    }
  }
  throw new Error("Could not create an address for the article");
};

const relatedTo = async (post, limit = 3) => {
  const tags = post.tags || [];
  const candidates = await Post.find({
    ...PUBLISHED,
    _id: { $ne: post._id },
    $or: [{ tags: { $in: tags } }, { category: post.category }],
  })
    .select("-body")
    .sort({ publishedAt: -1 })
    .limit(40)
    .lean();
  const score = (item) =>
    (item.tags || []).filter((tag) => tags.includes(tag)).length * 2 + (item.category === post.category ? 1 : 0);
  const picks = candidates.sort((a, b) => score(b) - score(a)).slice(0, limit);
  if (picks.length < limit) {
    const rest = await Post.find({ ...PUBLISHED, _id: { $nin: [post._id, ...picks.map((item) => item._id)] } })
      .select("-body")
      .sort({ publishedAt: -1 })
      .limit(limit - picks.length)
      .lean();
    picks.push(...rest);
  }
  return picks;
};

module.exports = { PUBLISHED, withAuthors, ownView, applyInput, assertPublishable, savePost, relatedTo };
