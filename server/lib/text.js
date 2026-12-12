const MarkdownIt = require("markdown-it");

// Raw HTML is disabled and markdown-it rejects javascript: links, so the output is safe.
const markdown = new MarkdownIt({ html: false, linkify: true, breaks: true, typographer: true });

const decode = (html) =>
  html
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

const plainText = (source) =>
  decode(
    markdown
      .render(source || "")
      // Only tags that end a line or block separate words; inline ones don't.
      .replace(/<(\/(p|h\d|li|blockquote|pre|t[dh])|br|hr|img)\b[^>]*>/g, " ")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/\s+/g, " ")
    .trim();

const readingTime = (plain) => {
  const words = plain ? plain.split(" ").length : 0;
  return words ? Math.max(1, Math.round(words / 220)) : 0;
};

const clip = (value, max) => {
  if (value.length <= max) return value;
  const cut = value.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max * 0.6 ? space : max).replace(/[\s,.;:–—-]+$/, "")}…`;
};

// Keeps letters of any script, so a Hindi title gets a readable Hindi address.
const slugify = (value, max = 80) =>
  String(value || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, max)
    .replace(/-+$/, "");

const escapeXml = (value) =>
  String(value ?? "")
    // Characters XML 1.0 does not allow would make the whole feed unreadable.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

module.exports = { markdown, plainText, readingTime, clip, slugify, escapeXml };
