const express = require("express");
const cors = require("cors");
const compression = require("compression");
const { HttpError } = require("./lib/http");

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use((req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Frame-Options": "SAMEORIGIN",
  });
  next();
});
app.use(compression());
app.use(cors({ maxAge: 86400 }));

// Uploads parse their own, larger bodies.
app.use("/api/images", require("./routes/images"));

app.use(express.json({ limit: "1mb" }));
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-cache");
  next();
});
app.use("/api/me", require("./routes/me"));
app.use("/api/editor", require("./routes/editor"));
app.use("/api/newsletter", require("./routes/newsletter"));
app.use("/api", require("./routes/public"));
app.use("/", require("./routes/feeds"));
app.use("/", require("./routes/website"));

app.use((req, res, next) => next(new HttpError(404, "Not found.")));

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status || 500;
  let { message } = error;
  if (!(error instanceof HttpError)) {
    if (status >= 500) console.error(error);
    message = status === 413 ? "That's too large to save." : "The request could not be read.";
    if (status >= 500) message = "Something went wrong on our side. Please try again.";
  }
  return res.status(status).json({ message, fields: error.fields });
});

module.exports = app;
