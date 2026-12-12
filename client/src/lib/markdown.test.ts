import { renderMarkdown } from "./markdown";

jest.mock("./images", () => ({
  imageUrl: (url: string) => url,
  imageSize: (url: string) => (url.includes("s=4x3") ? { width: 4, height: 3 } : undefined),
}));

test("never lets scripts or raw HTML through", () => {
  const { html } = renderMarkdown('<img src=x onerror="alert(1)">\n\n[x](javascript:alert(1))\n\n![x](javascript:alert(1))');
  const page = document.createElement("div");
  page.innerHTML = html;
  expect(page.querySelector("img, script, a")).toBeNull();
});

test("gives headings unique ids, in any script, below the page title", () => {
  const { html, headings } = renderMarkdown("# Start\n\n## Start\n\n### खाली पन्ना");
  expect(headings).toEqual([
    { id: "start", text: "Start", level: 2 },
    { id: "start-2", text: "Start", level: 2 },
    { id: "खाली-पन्ना", text: "खाली पन्ना", level: 3 },
  ]);
  expect(html).not.toContain("<h1");
});

test("turns a lone image into a figure with its description, caption and size", () => {
  const { html } = renderMarkdown('![A crow](/api/images/a?s=4x3 "At noon <b>")');
  expect(html).toContain("<figure>");
  expect(html).toContain('alt="A crow"');
  expect(html).toContain('width="4" height="3"');
  expect(html).toContain("<figcaption>At noon &lt;b&gt;</figcaption>");
});

test("keeps the line breaks of entries written before Markdown", () => {
  expect(renderMarkdown("one\ntwo").html).toContain("one<br>");
});
