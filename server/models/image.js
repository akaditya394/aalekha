const mongoose = require("mongoose");

// Images are resized in the browser before upload, so each one is small enough
// to keep beside the articles instead of needing a separate storage service.
const imageSchema = new mongoose.Schema(
  {
    _id: String,
    owner: { type: String, index: true },
    type: String,
    large: Buffer,
    small: Buffer,
  },
  { timestamps: true }
);

module.exports = mongoose.model("images", imageSchema);
