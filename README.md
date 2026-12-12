# Aalekha

आलेख, *ālekh*: a piece of writing. An open journal for essays, stories and ideas, with a private notebook behind it.

- `client/` React 18, TypeScript, Redux Toolkit and Tailwind (Create React App)
- `server/` Express and MongoDB (Mongoose); sign-in is verified with Firebase ID tokens

Entries are private drafts until their author publishes them. That includes every entry written before publishing existed.

## Run it locally

```
cd server && npm install && npm run dev:memory   # API on :3001 with a temporary database
cd client && npm install && npm start            # site on :3000
```

To use a real database, copy `server/.env.example` to `server/.env`, set `DATABASE`, and run `npm run dev`.

| Command | What it does |
| --- | --- |
| `server: npm test` | API tests against an in-memory MongoDB |
| `client: npm test` | Markdown rendering tests |
| `client: npm run build` | Production build into `client/build` |

## Configuration

Server settings are listed in `server/.env.example`. The ones that matter most:

- `EDITOR_EMAILS`: who can feature articles, unpublish anyone's article and download newsletter subscribers.
- `PUBLISHING=editors`: lets only those people publish. By default anyone who signs in can.
- `SITE_URL`: the public address used in canonical links, the sitemap and RSS.

The client's public settings are in `client/.env.production`. If either address changes, update
`client/public/_redirects`, `client/public/robots.txt`, `client/public/index.html` and the default in
`client/src/lib/api.ts` too. Categories are edited in `server/config.js`.

## Deploying

Deploy the server before the client: the two changed together, and the old unauthenticated routes are gone.

**Site on Netlify, API on Render.** Works as is. `_redirects` sends `/sitemap.xml` and `/rss.xml` to the API. Page titles and
descriptions are set in the browser, which Google reads, but most chat and social apps don't run JavaScript, so links shared
there show the site's general preview.

**Everything from the server.** If `client/build` sits next to `server/` (or `CLIENT_BUILD` points at it), the server also
serves the site, with each article's own title, description, image and structured data in the HTML. Link previews then work
everywhere. Set `SITE_URL` to that address.
