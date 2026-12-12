const express = require("express");
const Post = require("../models/post");
const Subscriber = require("../models/subscriber");
const config = require("../config");
const { HttpError, route } = require("../lib/http");
const { requireUser, requireEditor } = require("../lib/auth");
const { PUBLISHED } = require("../lib/articles");

const router = express.Router();
router.use(requireUser, requireEditor);

const update = async (slug, change) => {
  const result = await Post.updateOne({ ...PUBLISHED, slug }, change, { timestamps: false });
  if (!result.matchedCount) throw new HttpError(404, "We couldn't find that article.");
};

router.put(
  "/articles/:slug/featured",
  route(async (req, res) => {
    const featured = req.body.featured === true;
    await update(req.params.slug, { featured });
    res.json({ featured });
  })
);

// Returns the article to its author's private drafts; nothing is deleted.
router.post(
  "/articles/:slug/unpublish",
  route(async (req, res) => {
    await update(req.params.slug, { status: "draft", featured: false });
    res.json({ ok: true });
  })
);

router.get(
  "/subscribers.csv",
  route(async (req, res) => {
    const subscribers = await Subscriber.find().sort({ createdAt: 1 }).lean();
    const rows = subscribers.map(
      (item) => `${item.email},${item.createdAt.toISOString()},${config.siteUrl}/unsubscribe?token=${item.token}`
    );
    res.type("text/csv").send(["email,subscribed_at,unsubscribe_url", ...rows].join("\n"));
  })
);

module.exports = router;
