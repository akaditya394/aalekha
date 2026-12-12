// Serves the built client, when it is available next to the server. Crawlers and
// link previews then receive each page's real title and description in the HTML.
const fs = require("fs");
const path = require("path");
const express = require("express");
const Post = require("../models/post");
const Author = require("../models/author");
const config = require("../config");
const { route } = require("../lib/http");
const { PUBLISHED, withAuthors } = require("../lib/articles");
const { escapeXml: esc } = require("../lib/text");
const { siteUrl, absoluteImage, renderBody } = require("../lib/urls");

const router = express.Router();
const shellFile = path.join(config.clientBuild, "index.html");

const PRIVATE_PAGES = /^\/(write|studio|profile|saved|unsubscribe|search|create|post)(\/|$)/;
const notFound = { status: 404, title: "Page not found", noindex: true };

const describeArticle = async (req, slug) => {
  const post = await Post.findOne({ ...PUBLISHED, slug }).lean();
  if (!post) return notFound;
  const [article] = await withAuthors([post]);
  const { author, cover } = article;
  const address = siteUrl(`/article/${article.slug}`);
  const image = cover ? absoluteImage(req, cover.url) : undefined;
  return {
    title: article.title,
    description: article.excerpt,
    type: "article",
    image,
    imageAlt: cover?.alt,
    publishedAt: article.publishedAt,
    body: `<article><h1>${esc(article.title)}</h1><p>${esc(author.name)}</p>${renderBody(req, post.body)}</article>`,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: article.title,
      description: article.excerpt,
      image,
      datePublished: article.publishedAt,
      dateModified: article.editedAt || article.publishedAt,
      author: { "@type": "Person", name: author.name, url: siteUrl(`/author/${author.handle}`) },
      publisher: { "@type": "Organization", name: config.siteName, url: config.siteUrl },
      mainEntityOfPage: address,
    },
  };
};

const describe = async (req) => {
  let pathname;
  try {
    pathname = decodeURIComponent(req.path);
  } catch {
    return notFound;
  }
  if (pathname === "/") return { title: "Aalekha: essays, stories and ideas", description: config.siteDescription };
  if (pathname === "/articles") {
    return { title: "All articles", description: `Every article published on ${config.siteName}.` };
  }
  if (PRIVATE_PAGES.test(pathname)) return { noindex: true };

  const [, section, value, ...extra] = pathname.split("/");
  if (!value || extra.join("")) return notFound;
  if (section === "article") return describeArticle(req, value);
  if (section === "topics") {
    const category = config.categories.find((item) => item.slug === value);
    return category ? { title: category.name, description: category.description } : notFound;
  }
  if (section === "tags") {
    const known = await Post.exists({ ...PUBLISHED, tags: value });
    return { title: `#${value}`, description: `Articles tagged ${value} on ${config.siteName}.`, noindex: !known };
  }
  if (section === "author") {
    const author = await Author.findOne({ handle: value }).lean();
    if (author && (await Post.exists({ ...PUBLISHED, author: author.email }))) {
      return { title: author.name, description: author.bio || `Articles by ${author.name} on ${config.siteName}.` };
    }
  }
  return notFound;
};

const renderShell = (shell, page, pathname) => {
  const title = pathname === "/" ? page.title : [page.title, config.siteName].filter(Boolean).join(" · ");
  const meta = (attribute, name, content) =>
    content ? `<meta ${attribute}="${name}" content="${esc(content)}">` : "";
  const canonical = `${config.siteUrl}${pathname}`;
  const head = [
    `<title>${esc(title)}</title>`,
    // Tells the client that its API is on this same origin.
    '<meta name="api-base" content="">',
    meta("name", "site-url", config.siteUrl),
    meta("name", "description", page.description),
    page.noindex ? meta("name", "robots", "noindex") : `<link rel="canonical" href="${esc(canonical)}">`,
    meta("property", "og:site_name", config.siteName),
    meta("property", "og:type", page.type || "website"),
    meta("property", "og:title", page.title),
    meta("property", "og:description", page.description),
    meta("property", "og:url", canonical),
    meta("property", "og:image", page.image || `${config.siteUrl}/og.png`),
    meta("property", "og:image:alt", page.imageAlt),
    meta("property", "article:published_time", page.publishedAt?.toISOString()),
    meta("name", "twitter:card", "summary_large_image"),
    page.jsonLd
      ? `<script type="application/ld+json" id="json-ld">${JSON.stringify(page.jsonLd).replace(/</g, "\\u003c")}</script>`
      : "",
  ].join("");
  return shell
    .replace(/<title>.*?<\/title>/, "")
    .replace(/<meta[^>]*data-default[^>]*>/g, "")
    .replace("</head>", () => `${head}</head>`)
    .replace("</noscript>", () => `${page.body || ""}</noscript>`);
};

if (fs.existsSync(shellFile)) {
  router.use(
    express.static(config.clientBuild, {
      index: false,
      redirect: false,
      setHeaders: (res, file) => {
        if (file.includes(`${path.sep}static${path.sep}`)) {
          res.set("Cache-Control", "public, max-age=31536000, immutable");
        }
      },
    })
  );
  router.get(
    /^\/(?!api\/|static\/)/,
    route(async (req, res) => {
      const [page, shell] = await Promise.all([describe(req), fs.promises.readFile(shellFile, "utf8")]);
      res.status(page.status || 200).type("html").set("Cache-Control", "no-cache");
      res.send(renderShell(shell, page, req.path));
    })
  );
} else {
  router.get("/", (req, res) => res.send("working!"));
}

module.exports = router;
