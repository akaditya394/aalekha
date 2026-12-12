const crypto = require("crypto");
const express = require("express");
const rateLimit = require("express-rate-limit");
const Subscriber = require("../models/subscriber");
const { HttpError, route, text } = require("../lib/http");

const router = express.Router();
router.use(rateLimit({ windowMs: 10 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false }));

router.post(
  "/",
  route(async (req, res) => {
    const email = text(req.body.email, 300).toLowerCase();
    if (email.length > 254 || !/^[a-z0-9][^\s@,"<>]*@[^\s@,"<>]+\.[^\s@,"<>]{2,}$/.test(email)) {
      const message = "Enter a complete email address, like name@example.com.";
      throw new HttpError(422, message, { email: message });
    }
    // The same answer either way, so the form can't be used to look people up.
    await Subscriber.updateOne(
      { email },
      { $setOnInsert: { token: crypto.randomBytes(16).toString("hex") } },
      { upsert: true }
    );
    res.status(201).json({ ok: true });
  })
);

router.post(
  "/unsubscribe",
  route(async (req, res) => {
    const { deletedCount } = await Subscriber.deleteOne({ token: text(req.body.token, 64) || null });
    if (!deletedCount) throw new HttpError(404, "That link has already been used or is incomplete.");
    res.json({ ok: true });
  })
);

module.exports = router;
