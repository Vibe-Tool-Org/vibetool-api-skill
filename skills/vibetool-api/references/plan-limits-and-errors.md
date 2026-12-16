# Statuses, plan limits and what to do

| Status | Meaning | What to do |
|---|---|---|
| 400 | A one-time code is wrong or expired. | Ask the user for a new code. |
| 401 | Missing, wrong or revoked API key; a missing or bad request signature; or a missing or expired `X-User-Token`. | Check the key and header. If it is a user token, sign the user in again. |
| 402 | The plan has ended or a limit is used up. Body: `code: "plan_limit_reached"`, `limit` (one of `apps`, `storage_mb`, `calls_month`, `db_mb`, `no_plan`, `suspended`). | Do **not** retry. Reads still work and deletes still work. Tell the user which limit it is and send them to the console's Usage or Billing page, or https://api.vibetool.org/pricing. |
| 403 | A private file was asked for without a key or a valid signed link. | Use the API with the key, or make a signed link. |
| 404 | Unknown route, table, row or file. | Check names against the schema. |
| 405 | The method is not allowed on this route. | Check the verb. |
| 409 | The email is already registered (`/auth/register`). | Offer sign-in instead. |
| 413 | The file is too large, or the storage quota is full. | Smaller file, or free space. |
| 422 | Invalid body or parameter: unknown column, missing field, a file type that is not allowed, a database error. | Read `error`; fix the data. |
| 429 | Too many requests for this key in a minute. | Wait for `Retry-After` (60 seconds), then retry. |
| 500 | Something failed on the server side, for example sending an email. | Try again later; report it if it keeps happening. |

## Plan limits in a few words

- Each plan sets: number of apps, file storage (MB), API calls a month, and the size of the biggest app database.
- At 80% of a limit the account owner gets an email. At 100%, requests that change data in `/db` or `/storage` get 402. Reads, deletes, sign-in and email keep working.
- When a paid plan ends there are 3 days of grace in which writes still work; after that the apps are read-only until the plan is renewed or changed.
- A new account starts with a free trial (14 days at the time of writing) and no payment details needed.
- MCP: `get_plan_status` shows the plan, its end date, the limits, the usage and whether writes are allowed right now.
