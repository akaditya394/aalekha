const mongoose = require("mongoose");

const authorSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    handle: { type: String, required: true, unique: true },
    name: { type: String, default: "" },
    photoURL: { type: String, default: "" },
    bio: { type: String, default: "" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("authors", authorSchema);
