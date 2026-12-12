process.env.FIREBASE_AUTH_EMULATOR_HOST = "test";
process.env.EDITOR_EMAILS = "editor@example.com";
process.env.SITE_URL = "https://site.example";
// Keep these tests independent of whether the client has been built.
process.env.CLIENT_BUILD = "./test/none";

const assert = require("node:assert/strict");
const { before, after, beforeEach, test } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { UnsecuredJWT, SignJWT, generateKeyPair } = require("jose");
const app = require("../app");
const config = require("../config");
const Post = require("../models/post");
const Image = require("../models/image");
const { verifyToken } = require("../lib/auth");

mongoose.set("strictQuery", true);
let mongo;
let server;
let base;

const issuer = `https://securetoken.google.com/${config.firebaseProjectId}`;
const tokenFor = (email, claims = {}) =>
  new UnsecuredJWT({ email, email_verified: true, name: email.split("@")[0], ...claims })
    .setIssuer(issuer)
    .setAudience(config.firebaseProjectId)
    .setExpirationTime("1h")
    .encode();

const call = async (method, path, { as, body, claims } = {}) => {
  const response = await fetch(base + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(as ? { Authorization: `Bearer ${tokenFor(as, claims)}` } : {}),
    },
    body: body && JSON.stringify(body),
  });
  const text = await response.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: response.status, data, text, headers: response.headers };
};

const article = (extra = {}) => ({
  title: "A quiet morning",
  body: "The kettle **sang**.",
  category: "journal",
  tags: ["Tea", "#morning"],
  status: "published",
  ...extra,
});
const publish = async (extra, as = "asha@example.com") => {
  const result = await call("POST", "/api/me/articles", { as, body: article(extra) });
  assert.equal(result.status, 201, result.text);
  return result.data;
};

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});
beforeEach(() => Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({}))));

test("entries from before publishing existed stay private to their owner", async () => {
  const { insertedId } = await Post.collection.insertOne({
    author: "asha@example.com",
    body: "Dear diary, this is secret.",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  for (const path of ["/api/home", "/api/articles", "/api/articles?q=secret", "/rss.xml", "/sitemap.xml"]) {
    const { text } = await call("GET", path);
    assert.ok(!text.includes("secret"), path);
  }
  assert.equal((await call("GET", `/api/resolve/${insertedId}`)).status, 404);

  const own = await call("GET", "/api/me/articles", { as: "asha@example.com" });
  assert.equal(own.data.length, 1);
  assert.equal(own.data[0].status, "draft");
  assert.equal(own.data[0].excerpt, "Dear diary, this is secret.");
  assert.equal(own.data[0].readingTime, 1);

  for (const method of ["GET", "PATCH", "DELETE"]) {
    const body = method === "PATCH" ? { body: "x" } : undefined;
    assert.equal((await call(method, `/api/me/articles/${insertedId}`, { as: "ravi@example.com", body })).status, 404);
    assert.equal((await call(method, `/api/me/articles/${insertedId}`, { body })).status, 401);
  }
  assert.equal(await Post.countDocuments(), 1);
});

test("the old unauthenticated routes are gone", async () => {
  const { id } = await publish();
  assert.equal((await call("GET", "/getPosts/asha@example.com")).status, 404);
  assert.equal((await call("GET", `/deletePost/${id}`)).status, 404);
  assert.equal(await Post.countDocuments(), 1);
});

test("sign-in tokens must be genuine, current and from this project", async () => {
  config.authEmulator = false;
  try {
    const { publicKey, privateKey } = await generateKeyPair("RS256");
    const other = await generateKeyPair("RS256");
    const sign = (key, { aud = config.firebaseProjectId, exp = "1h" } = {}) =>
      new SignJWT({ email: "a@example.com" })
        .setProtectedHeader({ alg: "RS256" })
        .setIssuer(issuer)
        .setAudience(aud)
        .setExpirationTime(exp)
        .sign(key);
    const keys = async () => publicKey;
    assert.equal((await verifyToken(await sign(privateKey), keys)).email, "a@example.com");
    await assert.rejects(verifyToken(await sign(other.privateKey), keys));
    await assert.rejects(verifyToken(await sign(privateKey, { aud: "another-app" }), keys));
    await assert.rejects(verifyToken(await sign(privateKey, { exp: "-1h" }), keys));
    // An unsigned emulator token must not work outside local development.
    assert.equal((await call("GET", "/api/me", { as: "asha@example.com" })).status, 401);
  } finally {
    config.authEmulator = true;
  }
  const unverified = await call("GET", "/api/me", { as: "asha@example.com", claims: { email_verified: false } });
  assert.equal(unverified.status, 403);
});

test("a draft can be written, published, edited, unpublished and deleted", async () => {
  const as = "asha@example.com";
  const draft = (await call("POST", "/api/me/articles", { as, body: { body: "Just a thought" } })).data;
  assert.equal(draft.status, "draft");
  assert.equal(draft.slug, "");

  const early = await call("PATCH", `/api/me/articles/${draft.id}`, { as, body: { status: "published" } });
  assert.equal(early.status, 422);
  assert.deepEqual(Object.keys(early.data.fields).sort(), ["category", "title"]);

  const live = await call("PATCH", `/api/me/articles/${draft.id}`, { as, body: article() });
  assert.equal(live.status, 200);
  assert.equal(live.data.slug, "a-quiet-morning");
  assert.deepEqual(live.data.tags, ["tea", "morning"]);
  assert.equal(live.data.excerpt, "The kettle sang.");

  const shown = await call("GET", "/api/articles/a-quiet-morning");
  assert.equal(shown.data.article.author.name, "asha");
  assert.ok(!shown.text.includes("@example.com"), "emails are never public");

  const edited = await call("PATCH", `/api/me/articles/${draft.id}`, { as, body: { title: "A loud morning" } });
  assert.equal(edited.data.slug, "a-quiet-morning", "links keep working after a retitle");
  assert.ok(edited.data.editedAt);

  await call("PATCH", `/api/me/articles/${draft.id}`, { as, body: { status: "draft" } });
  assert.equal((await call("GET", "/api/articles/a-quiet-morning")).status, 404);
  assert.equal((await call("DELETE", `/api/me/articles/${draft.id}`, { as })).status, 204);
  assert.equal(await Post.countDocuments(), 0);
});

test("articles with the same title get different addresses, in any script", async () => {
  const [a, b] = [await publish(), await publish()];
  assert.notEqual(a.slug, b.slug);
  const hindi = await publish({ title: "सुबह की चाय" });
  assert.equal(hindi.slug, "सुबह-की-चाय");
  assert.equal((await call("GET", `/api/articles/${encodeURIComponent(hindi.slug)}`)).status, 200);
});

test("bad input is rejected with a reason per field", async () => {
  const as = "asha@example.com";
  const bad = await call("POST", "/api/me/articles", {
    as,
    body: article({ title: "x".repeat(200), category: "nope", tags: ["a", "b", "c", "d", "e", "f"], cover: { url: "javascript:alert(1)" } }),
  });
  assert.equal(bad.status, 422);
  assert.deepEqual(Object.keys(bad.data.fields).sort(), ["category", "cover", "tags", "title"]);
  const noAlt = await call("POST", "/api/me/articles", { as, body: article({ cover: { url: "https://x.example/a.jpg" } }) });
  assert.ok(noAlt.data.fields.coverAlt);
  assert.equal((await call("GET", "/api/articles?category[$ne]=x&q[$regex]=.*&page=-4")).status, 200);
});

test("search, filters, sorting and paging", async () => {
  for (let i = 0; i < 13; i += 1) await publish({ title: `Note ${i}`, tags: ["series"] });
  await publish({ title: "On rivers (and c++)", category: "essays", body: "Water finds a way", tags: ["nature"] });
  const get = async (query) => (await call("GET", `/api/articles?${query}`)).data;
  const first = await get("");
  assert.deepEqual([first.total, first.pages, first.articles.length], [14, 2, 12]);
  assert.equal((await get("page=2")).articles.length, 2);
  assert.equal((await get("q=water+rivers")).total, 1);
  assert.equal((await get("q=c%2B%2B")).total, 1);
  assert.equal((await get("q=zebra")).total, 0);
  assert.equal((await get("category=essays")).total, 1);
  assert.equal((await get("tag=series")).total, 13);
  assert.equal((await get("author=asha")).total, 14);
  assert.equal((await get("author=nobody")).total, 0);
  assert.equal((await get("slugs=note-3,note-4,gone")).total, 2);
  await call("POST", "/api/articles/note-5/view");
  assert.equal((await get("sort=popular")).articles[0].slug, "note-5");
});

test("home, related articles and neighbours", async () => {
  await publish({ title: "One", tags: ["sea"] });
  await publish({ title: "Two", tags: ["hill"], category: "travel" });
  await publish({ title: "Three", tags: ["sea"], category: "travel" });
  const home = (await call("GET", "/api/home")).data;
  assert.equal(home.lead.title, "Three");
  assert.deepEqual(home.latest.map((item) => item.title), ["Two", "One"]);
  assert.deepEqual(home.categories.map((item) => item.slug), ["journal", "travel"]);
  const two = (await call("GET", "/api/articles/two")).data;
  assert.equal(two.previous.title, "One");
  assert.equal(two.next.title, "Three");
  const three = (await call("GET", "/api/articles/three")).data;
  assert.equal(three.related[0].title, "One", "a shared tag outranks a shared category");
});

test("only editors can feature, unpublish others and export subscribers", async () => {
  await publish({ title: "Old" });
  await publish({ title: "New" });
  const featured = "/api/editor/articles/old/featured";
  assert.equal((await call("PUT", featured, { as: "asha@example.com", body: { featured: true } })).status, 403);
  assert.equal((await call("PUT", featured, { as: "editor@example.com", body: { featured: true } })).status, 200);
  assert.equal((await call("GET", "/api/home")).data.lead.title, "Old");
  assert.equal((await call("POST", "/api/editor/articles/old/unpublish", { as: "editor@example.com" })).status, 200);
  assert.equal((await call("GET", "/api/articles/old")).status, 404);
  assert.equal(await Post.countDocuments(), 2);
  assert.equal((await call("GET", "/api/editor/subscribers.csv", { as: "asha@example.com" })).status, 403);
});

test("publishing can be limited to editors", async () => {
  config.editorsOnly = true;
  try {
    const as = "asha@example.com";
    assert.equal((await call("POST", "/api/me/articles", { as, body: article() })).status, 403);
    assert.equal((await call("POST", "/api/me/articles", { as, body: article({ status: "draft" }) })).status, 201);
    assert.equal((await call("POST", "/api/me/articles", { as: "editor@example.com", body: article() })).status, 201);
  } finally {
    config.editorsOnly = false;
  }
});

test("newsletter: subscribe, repeat, export, unsubscribe", async () => {
  assert.equal((await call("POST", "/api/newsletter", { body: { email: "nope" } })).status, 422);
  assert.equal((await call("POST", "/api/newsletter", { body: { email: "Reader@Example.com" } })).status, 201);
  assert.equal((await call("POST", "/api/newsletter", { body: { email: "reader@example.com" } })).status, 201);
  const csv = (await call("GET", "/api/editor/subscribers.csv", { as: "editor@example.com" })).text;
  assert.equal(csv.split("\n").length, 2);
  const token = csv.match(/token=(\w+)/)[1];
  assert.equal((await call("POST", "/api/newsletter/unsubscribe", { body: {} })).status, 404);
  assert.equal((await call("POST", "/api/newsletter/unsubscribe", { body: { token } })).status, 200);
  assert.equal((await call("POST", "/api/newsletter/unsubscribe", { body: { token } })).status, 404);
});

test("images are checked, served and removed with their article", async () => {
  const as = "asha@example.com";
  const png = Buffer.concat([Buffer.from([0x89]), Buffer.from("PNG\r\n\x1a\n-------------")]).toString("base64");
  const html = Buffer.from("<script>alert(1)</script>").toString("base64");
  assert.equal((await call("POST", "/api/images", { body: { large: png, small: png } })).status, 401);
  assert.equal((await call("POST", "/api/images", { as, body: { large: html, small: html } })).status, 415);
  const { data } = await call("POST", "/api/images", { as, body: { large: png, small: png, width: 4, height: 3 } });
  assert.match(data.url, /^\/api\/images\/[a-f0-9]{32}\?s=4x3$/);
  const image = await call("GET", data.url);
  assert.equal(image.headers.get("content-type"), "image/png");
  const cover = { url: data.url, alt: "A test" };
  const one = await publish({ title: "One", cover });
  const two = await publish({ title: "Two", body: `![x](${data.url})` });
  await call("DELETE", `/api/me/articles/${one.id}`, { as });
  assert.equal(await Image.countDocuments(), 1, "still used by the other article");
  await call("DELETE", `/api/me/articles/${two.id}`, { as });
  assert.equal(await Image.countDocuments(), 0);
});

test("feeds escape content and point at the public site", async () => {
  await publish({ title: "Salt & <smoke>", body: "<script>alert(1)</script> [x](javascript:alert(1))" });
  const rss = (await call("GET", "/rss.xml")).text;
  assert.ok(rss.includes("<title>Salt &amp; &lt;smoke&gt;</title>"));
  assert.ok(!rss.includes("&lt;script"));
  assert.ok(rss.includes("https://site.example/article/salt-smoke"));
  const map = (await call("GET", "/sitemap.xml")).text;
  for (const path of ["/article/salt-smoke", "/topics/journal", "/author/asha"]) {
    assert.ok(map.includes(`https://site.example${path}<`), path);
  }
  assert.ok((await call("GET", "/robots.txt")).text.includes("Sitemap: https://site.example/sitemap.xml"));
});

test("profiles: edit yours, and only published authors are public", async () => {
  const as = "asha@example.com";
  assert.equal((await call("PATCH", "/api/me", { as, body: { name: "" } })).status, 422);
  const me = await call("PATCH", "/api/me", { as, body: { name: "Asha Rao", bio: "Writes at dawn." } });
  assert.equal(me.data.name, "Asha Rao");
  assert.equal((await call("GET", "/api/authors/asha")).status, 404);
  await publish();
  const profile = await call("GET", "/api/authors/asha");
  assert.equal(profile.data.bio, "Writes at dawn.");
  assert.ok(!profile.text.includes("@example.com"));
});
