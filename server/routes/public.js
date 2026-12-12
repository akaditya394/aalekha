const express = require("express");
const mongoose = require("mongoose");
const rateLimit = require("express-rate-limit");
const Post = require("../models/post");
const Author = require("../models/author");
const config = require("../config");
const { HttpError, route, text, escapeRegex } = require("../lib/http");
const { PUBLISHED, withAuthors, relatedTo } = require("../lib/articles");
const { publicAuthor } = require("../lib/authors");

const router = express.Router();
const PAGE_SIZE = 12;
const newest = { publishedAt: -1, _id: -1 };

const categoryCounts = async () => {
  const rows = await Post.aggregate([{ $match: PUBLISHED }, { $group: { _id: "$category", count: { $sum: 1 } } }]);
  const counts = new Map(rows.map((row) => [row._id, row.count]));
  return config.categories.map((item) => ({ ...item, count: counts.get(item.slug) || 0 }));
};

router.get(
  "/categories",
  route(async (req, res) => res.json(await categoryCounts()))
);

router.get(
  "/home",
  route(async (req, res) => {
    const [featured, latest, popular, categories, tags] = await Promise.all([
      Post.findOne({ ...PUBLISHED, featured: true }).select("-body").sort(newest).lean(),
      Post.find(PUBLISHED).select("-body").sort(newest).limit(10).lean(),
      Post.find({ ...PUBLISHED, views: { $gt: 0 } }).select("-body").sort({ views: -1 }).limit(5).lean(),
      categoryCounts(),
      Post.aggregate([
        { $match: PUBLISHED },
        { $unwind: "$tags" },
        { $group: { _id: "$tags", count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 14 },
      ]),
    ]);
    const lead = featured || latest[0];
    const rest = latest.filter((post) => String(post._id) !== String(lead?._id)).slice(0, 9);
    const all = await withAuthors([...(lead ? [lead] : []), ...rest, ...popular]);
    const start = lead ? 1 : 0;
    res.json({
      lead: lead ? all[0] : null,
      latest: all.slice(start, start + rest.length),
      popular: all.slice(start + rest.length),
      categories: categories.filter((item) => item.count),
      tags: tags.map((item) => ({ name: item._id, count: item.count })),
      total: categories.reduce((sum, item) => sum + item.count, 0),
    });
  })
);

router.get(
  "/articles",
  route(async (req, res) => {
    const filter = { ...PUBLISHED };
    const category = text(req.query.category, 40);
    const tag = text(req.query.tag, 60).toLowerCase();
    const q = text(req.query.q, 100);
    const handle = text(req.query.author, 80);
    if (category) filter.category = category;
    if (tag) filter.tags = tag;
    if (handle) filter.author = (await Author.findOne({ handle }).lean())?.email || null;
    if (q) {
      // Every word must appear somewhere in the article.
      filter.$and = q
        .split(/\s+/)
        .slice(0, 8)
        .map((word) => {
          const match = new RegExp(escapeRegex(word), "i");
          return { $or: [{ title: match }, { subtitle: match }, { tags: match }, { body: match }] };
        });
    }
    // Saved articles are kept in the reader's browser and looked up by address.
    const slugs = text(req.query.slugs, 8000).split(",").filter(Boolean).slice(0, 100);
    if (slugs.length) filter.slug = { $in: slugs };

    const limit = slugs.length ? 100 : PAGE_SIZE;
    const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), 10000);
    const sort = req.query.sort === "popular" ? { views: -1, ...newest } : newest;
    const [posts, total] = await Promise.all([
      Post.find(filter)
        .select("-body")
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Post.countDocuments(filter),
    ]);
    res.json({ articles: await withAuthors(posts), total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  })
);

router.get(
  "/articles/:slug",
  route(async (req, res) => {
    const post = await Post.findOne({ ...PUBLISHED, slug: req.params.slug }).lean();
    if (!post) throw new HttpError(404, "We couldn't find that article.");
    const neighbour = (direction) =>
      Post.findOne({ ...PUBLISHED, _id: { $ne: post._id }, publishedAt: { [direction]: post.publishedAt } })
        .sort({ publishedAt: direction === "$lt" ? -1 : 1 })
        .select("slug title")
        .lean();
    const [previous, next, related] = await Promise.all([neighbour("$lt"), neighbour("$gt"), relatedTo(post)]);
    const [article, ...relatedViews] = await withAuthors([post, ...related]);
    const link = (item) => (item ? { slug: item.slug, title: item.title } : null);
    res.json({
      article: { ...article, body: post.body },
      related: relatedViews,
      previous: link(previous),
      next: link(next),
    });
  })
);

router.post(
  "/articles/:slug/view",
  rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }),
  route(async (req, res) => {
    await Post.updateOne({ ...PUBLISHED, slug: req.params.slug }, { $inc: { views: 1 } }, { timestamps: false });
    res.status(204).end();
  })
);

// Old links used the database id: /post/<id>
router.get(
  "/resolve/:id",
  route(async (req, res) => {
    const post = mongoose.isValidObjectId(req.params.id)
      ? await Post.findOne({ ...PUBLISHED, _id: req.params.id }).select("slug").lean()
      : null;
    if (!post) throw new HttpError(404, "We couldn't find that article.");
    res.json({ slug: post.slug });
  })
);

router.get(
  "/authors/:handle",
  route(async (req, res) => {
    const author = await Author.findOne({ handle: req.params.handle }).lean();
    const count = author ? await Post.countDocuments({ ...PUBLISHED, author: author.email }) : 0;
    // Someone who has never published stays private.
    if (!count) throw new HttpError(404, "We couldn't find that author.");
    res.json({ ...publicAuthor(author), count });
  })
);

module.exports = router;
