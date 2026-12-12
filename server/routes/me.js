const express = require("express");
const mongoose = require("mongoose");
const Post = require("../models/post");
const Image = require("../models/image");
const { HttpError, route, text } = require("../lib/http");
const { requireUser } = require("../lib/auth");
const { ensureAuthor, publicAuthor } = require("../lib/authors");
const { ownView, applyInput, assertPublishable, savePost } = require("../lib/articles");

const router = express.Router();
router.use(requireUser);

const profileView = (author, user) => ({
  ...publicAuthor(author),
  email: user.email,
  isEditor: user.isEditor,
  canPublish: user.canPublish,
});

const findOwn = async (req) => {
  const { id } = req.params;
  const post = mongoose.isValidObjectId(id) ? await Post.findOne({ _id: id, author: req.user.email }) : null;
  if (!post) throw new HttpError(404, "We couldn't find that entry in your writing.");
  return post;
};

router.get(
  "/",
  route(async (req, res) => res.json(profileView(await ensureAuthor(req.user), req.user)))
);

router.patch(
  "/",
  route(async (req, res) => {
    const author = await ensureAuthor(req.user);
    const name = text(req.body.name, 1000);
    const bio = text(req.body.bio, 1000);
    const fields = {};
    if (!name) fields.name = "Enter the name readers should see.";
    if (name.length > 60) fields.name = "Keep your name under 60 characters.";
    if (bio.length > 280) fields.bio = "Keep your bio under 280 characters.";
    if (Object.keys(fields).length) throw new HttpError(422, "Some details need another look.", fields);
    author.name = name;
    author.bio = bio;
    await author.save();
    res.json(profileView(author, req.user));
  })
);

router.get(
  "/articles",
  route(async (req, res) => {
    const posts = await Post.find({ author: req.user.email }).sort({ updatedAt: -1 }).lean();
    res.json(posts.map((post) => ownView(post)));
  })
);

router.get(
  "/articles/:id",
  route(async (req, res) => res.json(ownView(await findOwn(req), { body: true })))
);

const save = async (req, post) => {
  const input = req.body || {};
  const wasPublished = post.status === "published";
  const willPublish = input.status ? input.status === "published" : wasPublished;
  if (willPublish && !wasPublished && !req.user.canPublish) {
    throw new HttpError(403, "Publishing is limited to editors here.");
  }
  applyInput(post, input);
  post.status = willPublish ? "published" : "draft";
  if (willPublish) {
    assertPublishable(post);
    if (!post.publishedAt) post.publishedAt = new Date();
    else if (wasPublished && post.isModified(["title", "subtitle", "body"])) post.editedAt = new Date();
  } else {
    post.featured = false;
  }
  await ensureAuthor(req.user);
  return ownView(await savePost(post), { body: true });
};

router.post(
  "/articles",
  route(async (req, res) => {
    res.status(201).json(await save(req, new Post({ author: req.user.email })));
  })
);

router.patch(
  "/articles/:id",
  route(async (req, res) => res.json(await save(req, await findOwn(req))))
);

router.delete(
  "/articles/:id",
  route(async (req, res) => {
    const post = await findOwn(req);
    await post.deleteOne();
    // Remove this person's uploads that no other article still uses.
    const ids = [...`${post.cover?.url} ${post.body}`.matchAll(/\/api\/images\/([a-f0-9]{32})/g)].map((m) => m[1]);
    for (const id of new Set(ids)) {
      const used = await Post.exists({ $or: [{ "cover.url": { $regex: id } }, { body: { $regex: id } }] });
      if (!used) await Image.deleteOne({ _id: id, owner: req.user.email });
    }
    res.status(204).end();
  })
);

module.exports = router;
