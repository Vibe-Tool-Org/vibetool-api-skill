# Smoke test: is the key working?

Replace `YOUR_API_KEY` with the app's key. Do not save the key in a file you commit.

```bash
# 1. The key works and shows the tables (an app with no tables yet answers {"ok":true,"data":[]})
curl -s https://api.vibetool.org/api/v1/db -H "X-API-Key: YOUR_API_KEY"

# 2. Write one test row, then delete it (use a table from step 1)
curl -s -X POST https://api.vibetool.org/api/v1/db/items \
  -H "X-API-Key: YOUR_API_KEY" -H "Content-Type: application/json" -d '{"title":"smoke test"}'
curl -s -X DELETE https://api.vibetool.org/api/v1/db/items/ID_FROM_STEP_2 -H "X-API-Key: YOUR_API_KEY"
```

What the answers mean:

- `401` the key is missing, wrong or revoked.
- `402` with `plan_limit_reached`: the plan has ended or a limit is used up. The read in step 1 still works; the write does not.
- `404` the table does not exist yet: apply a migration in the console (see `migrations.md`).
- With the MCP server connected, `get_plan_status` and `get_schema` do the same checks.
