const config = require("../config");
const { markdown } = require("./text");

const siteUrl = (pathname) => `${config.siteUrl}${encodeURI(pathname)}`;

// Uploaded images live on this server, which may not be where the site is hosted.
const absoluteImage = (req, value) =>
  value.startsWith("/") ? `${req.protocol}://${req.get("host")}${value}` : value;

const renderBody = (req, body) =>
  markdown.render(body).replace(/src="(\/api\/images\/[^"]+)"/g, (_, src) => `src="${absoluteImage(req, src)}"`);

module.exports = { siteUrl, absoluteImage, renderBody };
