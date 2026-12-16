# VibeTool API: REST routes

Base URL `https://api.vibetool.org/api/v1`. Send the app key on every request (except public files):

```
X-API-Key: vt_your_key
```
(`Authorization: Bearer vt_your_key` works too.) Bodies and answers are JSON, except file uploads and downloads. Success has `"ok": true`; an error has `"ok": false` and an `error` message.

## Database

| Verb | Path | What it does |
|---|---|---|
| GET | `/db` | The schema: every table with its columns (`name`, `type`, `pk`, `notnull`, `default`). |
| GET | `/db/{table}` | List rows. Answer: `data` (rows), `meta` (`total`, `limit`, `offset`). |
| GET | `/db/{table}/{id}` | One row by primary key. |
| POST | `/db/{table}` | Insert a row from a JSON object. `201` with the new row in `data` and its `id`. |
| PATCH | `/db/{table}/{id}` | Change the columns you send. `PUT` is the same. Answer: the updated row. |
| DELETE | `/db/{table}/{id}` | Delete one row: `{"ok": true, "deleted": 1}`. |

List parameters: `limit` (1 to 100, default 25), `offset`, `order_by` (a column), `order` (`asc` or `desc`), `{column}=value` (exact match, several combine with AND), `{column}__like=%25milk%25` (SQL LIKE; `%` must be URL-encoded as `%25`).

```bash
curl "https://api.vibetool.org/api/v1/db/items?done=0&order_by=id&order=desc&limit=10" \
  -H "X-API-Key: $VIBETOOL_API_KEY"

curl -X POST "https://api.vibetool.org/api/v1/db/items" \
  -H "X-API-Key: $VIBETOOL_API_KEY" -H "Content-Type: application/json" \
  -d '{"title":"Hilsa","qty":1}'
```

## App users (sign-in for your app's own users)

| Verb | Path | Body or header | Answer |
|---|---|---|---|
| POST | `/auth/register` | `{"email","password","name"?}` (password 8+ characters) | `201` with `token` (`vtu_...`) and `user` |
| POST | `/auth/login` | `{"email","password"}` | `token` (valid 30 days) and `user` |
| GET | `/auth/me` | header `X-User-Token` | the signed-in user |
| POST | `/auth/logout` | header `X-User-Token` | ends that token |
| POST | `/auth/reset-password-request` | `{"email"}` | emails a one-time code (always answers ok) |
| POST | `/auth/reset-password` | `{"email","otp","password"}` | sets a new password |
| POST | `/auth/send-verification` | `{"email"?}` or `X-User-Token` | emails a code |
| POST | `/auth/verify-email` | `{"email"?,"otp"}` or `X-User-Token` | marks the address verified |

Send the user's token as `X-User-Token` next to the API key on requests made for that user.

## Storage

| Verb | Path | What it does |
|---|---|---|
| POST | `/storage` | Upload: multipart field `file` (up to 20 MB), optional field `public=1`. `201` with `filename`, `size`, `url`, and `public_url` for public files. |
| GET | `/storage` | List files: `filename`, `size`, `modified`, `public`. |
| GET | `/storage/{filename}` | Download (needs the key). `?w=300` gives an image thumbnail. |
| GET | `/storage/{filename}/signed-url?ttl=3600` | A time-limited public link (`ttl` 60 to 604800 seconds). |
| DELETE | `/storage/{filename}` | Delete a file. |
| GET | `/public/{app-slug}/{filename}` | A public file, or a private one with a valid signed link. No key needed. |

```bash
curl -X POST "https://api.vibetool.org/api/v1/storage" \
  -H "X-API-Key: $VIBETOOL_API_KEY" -F "file=@photo.jpg" -F "public=1"
```

Allowed types: jpg, jpeg, png, gif, webp, svg, pdf, txt, csv, json, mp3, mp4, webm, zip, doc, docx, xls, xlsx.

## Email

`POST /email` with `{"to","subject","body","html"?}`. Set `html` to `true` when `body` is HTML. The mail comes from the platform's address.

## OpenAPI

`GET /openapi.json` is an OpenAPI 3 description of this app, generated from its live schema, with a path for every table. Use it for typed clients.

## Request signing (optional, per app)

When the app requires it, send `X-Timestamp` (Unix seconds, within 5 minutes) and `X-Signature` = hex `HMAC-SHA256(signing_secret, timestamp + "." + raw_body)`. For a request without a body sign `timestamp + "."`.
