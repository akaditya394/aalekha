const express = require("express");
const Post = require("../models/post");
const Author = require("../models/author");
const config = require("../config");
const { route } = require("../lib/http");
const { PUBLISHED, withAuthors } = require("../lib/articles");
const { escapeXml: esc } = require("../lib/text");
const { siteUrl, renderBody } = require("../lib/urls");

const router = express.Router();

router.get("/robots.txt", (req, res) => {
  const hidden = ["/write", "/studio", "/profile", "/saved", "/unsubscribe"];
  res
    .type("text/plain")
    .send(
      `User-agent: *\n${hidden.map((item) => `Disallow: ${item}`).join("\n")}\n\nSitemap: ${siteUrl("/sitemap.xml")}\n`
    );
});

router.get(
  "/sitemap.xml",
  route(async (req, res) => {
    const posts = await Post.find(PUBLISHED)
      .sort({ publishedAt: -1 })
      .limit(45000)
      .select("slug category author publishedAt editedAt")
      .lean();
    const categories = config.categories.filter((item) => posts.some((post) => post.category === item.slug));
    const authors = await Author.find({ email: { $in: [...new Set(posts.map((post) => post.author))] } }).lean();
    const entry = (pathname, date) =>
      `<url><loc>${esc(siteUrl(pathname))}</loc>${date ? `<lastmod>${date.toISOString()}</lastmod>` : ""}</url>`;
    const entries = [
      entry("/", posts[0]?.publishedAt),
      entry("/articles", posts[0]?.publishedAt),
      ...categories.map((item) => entry(`/topics/${item.slug}`)),
      ...authors.map((item) => entry(`/author/${item.handle}`)),
      ...posts.map((post) => entry(`/article/${post.slug}`, post.editedAt || post.publishedAt)),
    ];
    res
      .type("application/xml")
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`
      );
  })
);

router.get(
  "/rss.xml",
  route(async (req, res) => {
    const posts = await Post.find(PUBLISHED).sort({ publishedAt: -1 }).limit(20).lean();
    const articles = await withAuthors(posts);
    const items = articles.map(
      (article, index) => `<item>
<title>${esc(article.title)}</title>
<link>${esc(siteUrl(`/article/${article.slug}`))}</link>
<guid isPermaLink="false">${article.id}</guid>
<pubDate>${article.publishedAt.toUTCString()}</pubDate>
<dc:creator>${esc(article.author.name)}</dc:creator>
${article.category ? `<category>${esc(article.category.name)}</category>` : ""}
<description>${esc(esc(article.excerpt))}</description>
<content:encoded>${esc(renderBody(req, posts[index].body))}</content:encoded>
</item>`
    );
    res.type("application/rss+xml").send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>${config.siteName}</title>
<link>${config.siteUrl}</link>
<atom:link href="${siteUrl("/rss.xml")}" rel="self" type="application/rss+xml"/>
<description>${esc(config.siteDescription)}</description>
${items.join("\n")}
</channel>
</rss>
`);
  })
);

module.exports = router;
