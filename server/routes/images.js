const crypto = require("crypto");
const express = require("express");
const rateLimit = require("express-rate-limit");
const Image = require("../models/image");
const { HttpError, route } = require("../lib/http");
const { requireUser } = require("../lib/auth");

const router = express.Router();
const MAX_BYTES = 3 * 1024 * 1024;

// Trust the bytes, not the declared type.
const imageType = (data) => {
  if (data.length < 12) return null;
  if (data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  if (data.toString("latin1", 1, 4) === "PNG") return "image/png";
  return null;
};

router.post(
  "/",
  rateLimit({ windowMs: 10 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false }),
  requireUser,
  express.json({ limit: "9mb" }),
  route(async (req, res) => {
    const { large, small, width, height } = req.body || {};
    if (typeof large !== "string" || typeof small !== "string") throw new HttpError(400, "No image was received.");
    const files = [Buffer.from(large, "base64"), Buffer.from(small, "base64")];
    const type = imageType(files[0]);
    if (!type || imageType(files[1]) !== type) throw new HttpError(415, "Use a JPEG, PNG or WebP image.");
    if (files.some((file) => file.length > MAX_BYTES)) throw new HttpError(413, "That image is too large.");
    const id = crypto.randomBytes(16).toString("hex");
    await Image.create({ _id: id, owner: req.user.email, type, large: files[0], small: files[1] });
    // The size travels in the address so pages can reserve space before it loads.
    const size = width > 0 && height > 0 ? `?s=${Math.round(width)}x${Math.round(height)}` : "";
    res.status(201).json({ url: `/api/images/${id}${size}` });
  })
);

const serve = (variant) =>
  route(async (req, res) => {
    const image = await Image.findById(req.params.id).select(`type ${variant}`).lean();
    if (!image) throw new HttpError(404, "Image not found.");
    res.set({ "Content-Type": image.type, "Cache-Control": "public, max-age=31536000, immutable" });
    res.send(image[variant].buffer);
  });

router.get("/:id", serve("large"));
router.get("/:id/small", serve("small"));

module.exports = router;
