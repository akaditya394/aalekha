const crypto = require("crypto");
const Author = require("../models/author");
const { slugify } = require("./text");

const publicAuthor = (author) =>
  author
    ? { handle: author.handle, name: author.name, photoURL: author.photoURL, bio: author.bio }
    : { handle: "", name: "A contributor", photoURL: "", bio: "" };

const suffix = () => crypto.randomBytes(2).toString("hex");

// Returns the signed-in person's author record, creating it on first use.
const ensureAuthor = async (user) => {
  const existing = await Author.findOne({ email: user.email });
  if (existing) return existing;
  const name = user.name || "New writer";
  const base = slugify(name, 30) || "writer";
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await Author.create({
        email: user.email,
        name,
        photoURL: user.picture,
        handle: attempt ? `${base}-${suffix()}` : base,
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
      const raced = await Author.findOne({ email: user.email });
      if (raced) return raced;
    }
  }
  throw new Error("Could not create an author handle");
};

const authorsByEmail = async (emails) => {
  const authors = await Author.find({ email: { $in: [...new Set(emails)] } }).lean();
  return new Map(authors.map((author) => [author.email, author]));
};

module.exports = { ensureAuthor, publicAuthor, authorsByEmail };
