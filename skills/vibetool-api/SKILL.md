---
name: vibetool-api
description: Build and operate the backend of a mobile app or website on VibeTool API (api.vibetool.org), a hosted backend with a per-app SQLite database, file storage, end-user sign-in and email behind one API key. Use when the user mentions VibeTool API, api.vibetool.org, a vt_ API key or X-API-Key, or wants a simple hosted backend for an Expo, Flutter, Kotlin, React or Next.js app; when connecting an app to its tables, uploading files, handling plan limits (HTTP 402) or rate limits, writing the schema migration JSON, or connecting an AI agent through the VibeTool MCP server.
license: MIT
compatibility: Needs network access to https://api.vibetool.org and an app API key (starts with vt_) from the user's VibeTool API console. The MCP server needs an agent that supports remote HTTP MCP servers with custom headers. The smoke-test script needs Node.js 18 or newer.
metadata:
  author: VibeTool
  version: "1.0.0"
  homepage: https://api.vibetool.org/docs/mcp
---

# VibeTool API

VibeTool API is a hosted backend for mobile apps and websites. Every **app** a customer creates gets its own SQLite database, a storage folder, end-user sign-in and email sending, all reached with **one API key** (it starts with `vt_`). The customer pays for a plan (a free trial comes first); the plan sets how many apps, how much storage, how many API calls a month and how big the database may be.

- Base URL: `https://api.vibetool.org/api/v1`
- Key: header `X-API-Key: <key>` or `Authorization: Bearer <key>` on every request
- Console (create apps, keys, tables): https://api.vibetool.org/console/
- Reference: https://api.vibetool.org/docs/ · MCP guide: https://api.vibetool.org/docs/mcp

## Step 0: get access without exposing the key

1. Ask the user for the key only through the way they already use for secrets: an environment variable `VIBETOOL_API_KEY`, a `.env` file that is git-ignored, or the MCP client's own header setting. Do not ask them to paste it into the chat, and never print it, log it or write it into a committed file.
2. If the key is missing, tell them where to get one: Console, open the app, tab **API Keys**.
3. Prefer the **MCP tools** when this agent has the `vibetool-api` MCP server connected (see `references/mcp.md`). Otherwise call the REST API with `curl`, `fetch` or the project's own HTTP client.

## Workflow

1. **Check the plan and the schema.** MCP: `get_plan_status`, `get_schema`. REST: `GET /db`. Never guess table or column names.
2. **Missing tables? Write a migration, do not try to create them through the API.** Tables are created in the console (app, tab **Schema / Migrations**) by pasting one JSON object. Read `references/migrations.md`, write the migration, give it to the user to paste, then check with `get_schema` that the tables exist.
3. **Write the client code** that matches the real schema. Use `references/mobile-recipes.md` for Expo / React Native, Flutter, Kotlin and web or Next.js.
4. **Test one read and one write** (the MCP tools, `scripts/smoke-test.mjs` or `curl`) before saying the work is done. Delete test rows you created.
5. **Handle the errors** in `references/plan-limits-and-errors.md` in the app itself, not only in the happy path.

## Rules that are easy to get wrong

- **Tables only come from migrations in the console.** There is no create-table route. The REST routes work on tables that already exist.
- **Every table needs an integer primary key** (`id INTEGER PRIMARY KEY AUTOINCREMENT`), or get, update and delete by id do not work.
- **Booleans are 0 and 1.** Arrays and objects sent as column values are stored as JSON text; read them back with `JSON.parse` (or the language's equivalent).
- **Lists:** `limit` is 1 to 100 (default 25), `offset` pages, `order_by` and `order=asc|desc` sort, `{column}=value` filters exactly, `{column}__like=%text%` matches a pattern. The answer has `data` (rows) and `meta` (`total`, `limit`, `offset`). Unknown columns are a 422.
- **Updates are partial:** send only the columns that change (`PATCH`; `PUT` is the same).
- **Ownership mode:** a table with a `user_id` column belongs to the app's end users when the app has "Enforce ownership" on. The app signs the user in with `POST /auth/login`, keeps the returned `vtu_` token (valid 30 days) in secure storage and sends it as `X-User-Token` next to the API key. The server forces `user_id` on inserts and filters reads, updates and deletes. Do not send `user_id` yourself.
- **Files are private by default.** Upload with multipart field `file` (up to 20 MB; jpg, jpeg, png, gif, webp, svg, pdf, txt, csv, json, mp3, mp4, webm, zip, doc, docx, xls, xlsx). Add form field `public=1` for a file that works in a bare `<img src>`, or ask `GET /storage/{file}/signed-url?ttl=3600` for a time-limited link. Store the returned `filename` in a TEXT column to link a file to a row. `?w=300` returns an image thumbnail.
- **Email** is `POST /email` with `to`, `subject`, `body` and `html: true` when the body is HTML. It sends real mail: only on the user's instruction or for a feature they asked for.
- **Request signing** is optional per app (`X-Timestamp` and `X-Signature` = hex HMAC-SHA256 of `timestamp + "." + raw body` with the signing secret). If the app requires it, the MCP server cannot be used with that app; use REST with signing.
- **Plan limits:** when the plan has ended or a limit is used up, writes to `/db` and `/storage` return **402** with `code: "plan_limit_reached"` and `limit`. Reads keep working, and deletes still work so space can be freed. Do not retry a 402; tell the user.
- **Rate limit:** a key can carry a per-minute limit. A 429 comes with `Retry-After: 60`.
- **A key inside a mobile app can be extracted from the app.** Treat it as a public client key: use ownership mode for per-user data, set a rate limit on the key, never put another customer's or an admin's secrets in the same app, and revoke and replace the key in the console if it leaks. In Next.js and other server-side code keep the key in an environment variable and call the API from the server only.

## Before you finish

- The code reads the key from configuration, and no key is in the diff.
- Every call checks `ok` and shows or logs `error`.
- 401, 402, 422 and 429 each have a sensible message in the app.
- Test data you created is deleted.
- The user knows which step they still have to do themselves (usually: paste the migration in the console).

## Reference files

- `references/rest-api.md`: every route, headers and sample calls
- `references/migrations.md`: the JSON format for creating and changing tables
- `references/mobile-recipes.md`: API client code for Expo, Flutter, Kotlin and web
- `references/mcp.md`: connecting this agent to the MCP server, the tools and what they do
- `references/plan-limits-and-errors.md`: statuses, the 402 plan limit and what to do about each
- `scripts/smoke-test.mjs`: checks the key, lists tables, and can write and delete one test row
