import MarkdownIt from "markdown-it";
import { imageSize, imageUrl } from "./images";

export type Heading = { id: string; text: string; level: number };

// Raw HTML stays disabled: articles are written by many people and shown to everyone.
const md = new MarkdownIt({ html: false, linkify: true, breaks: true, typographer: true });

const headingId = (text: string, used: Set<string>) => {
  const base = text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "section";
  let id = base;
  for (let count = 2; used.has(id); count += 1) id = `${base}-${count}`;
  used.add(id);
  return id;
};

md.core.ruler.push("article", (state) => {
  const used = new Set<string>();
  const headings: Heading[] = [];
  state.tokens.forEach((token, index) => {
    const inline = state.tokens[index + 1];
    if (token.type === "heading_open") {
      // The article title is the page's only h1.
      const level = Math.min(Math.max(Number(token.tag.slice(1)), 2), 4);
      token.tag = `h${level}`;
      state.tokens[index + 2].tag = token.tag;
      const text = (inline.children || []).map((child) => (child.type === "image" ? "" : child.content)).join("");
      const id = headingId(text, used);
      token.attrSet("id", id);
      if (token.level === 0 && level < 4) headings.push({ id, text, level });
    }
    if (token.type === "paragraph_open" && inline.children?.length === 1 && inline.children[0].type === "image") {
      // An image on its own line becomes a figure, with its title as the caption.
      token.tag = "figure";
      state.tokens[index + 2].tag = "figure";
      inline.children[0].meta = { figure: true };
    }
  });
  state.env.headings = headings;
});

md.renderer.rules.image = (tokens, index, options, env, self) => {
  const token = tokens[index];
  const source = token.attrGet("src") || "";
  const size = imageSize(source);
  const caption = token.meta?.figure ? token.attrGet("title") : null;
  token.attrSet("src", imageUrl(source));
  token.attrSet("alt", self.renderInlineAsText(token.children || [], options, env));
  token.attrSet("loading", "lazy");
  token.attrSet("decoding", "async");
  if (size) {
    token.attrSet("width", String(size.width));
    token.attrSet("height", String(size.height));
  }
  if (caption) token.attrs = (token.attrs || []).filter(([name]) => name !== "title");
  const image = self.renderToken(tokens, index, options);
  return caption ? `${image}<figcaption>${md.utils.escapeHtml(caption)}</figcaption>` : image;
};

md.renderer.rules.link_open = (tokens, index, options, env, self) => {
  const href = tokens[index].attrGet("href") || "";
  if (/^https?:/i.test(href)) tokens[index].attrSet("rel", "noopener noreferrer ugc");
  return self.renderToken(tokens, index, options);
};

export const renderMarkdown = (source: string) => {
  const env: { headings?: Heading[] } = {};
  const html = md.render(source, env);
  return { html, headings: env.headings || [] };
};
