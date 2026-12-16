# VibeTool API MCP server

An MCP server lets an AI agent work with the app's backend directly: read the schema, read and change rows, handle files and see the plan.

- Endpoint: `https://api.vibetool.org/mcp` (Streamable HTTP, plain JSON answers, no session)
- Login: the app's API key, as `Authorization: Bearer vt_...` or `X-API-Key: vt_...`
- Protocol versions: 2026-07-28 (stateless) and 2024-11-05 through 2025-11-25
- Full guide with copy-ready setup for each client: https://api.vibetool.org/docs/mcp

## Connect

Claude Code:
```bash
claude mcp add --transport http vibetool-api https://api.vibetool.org/mcp \
  --header "Authorization: Bearer $VIBETOOL_API_KEY"
```

Cursor (`~/.cursor/mcp.json` or the project's `.cursor/mcp.json`), VS Code (`.vscode/mcp.json`, use `"servers"` and `"type": "http"`), Gemini CLI, Codex CLI and others: use the URL above and the Authorization header. Keep the key in an environment variable or the client's secret input, not in a committed file. See the guide for each client's exact format.

If a client only supports local (stdio) servers: `npx -y mcp-remote https://api.vibetool.org/mcp --header "Authorization: Bearer ${VIBETOOL_API_KEY}"`.

## Tools

| Tool | What it does | Changes data |
|---|---|---|
| `get_plan_status` | Plan, end date, limits, usage, whether writes are allowed | no |
| `get_schema` | Tables and columns | no |
| `list_rows` | Rows with filters, LIKE patterns, sorting and paging | no |
| `get_row` | One row by primary key | no |
| `insert_row` | Add a row | yes |
| `update_row` | Change columns of a row | yes |
| `delete_row` | Delete a row (confirm with the user first) | yes, permanent |
| `list_files` | Files in storage | no |
| `get_signed_url` | Time-limited public link to a file | no |
| `delete_file` | Delete a file (confirm first) | yes, permanent |
| `send_email` | Send a real email (only when asked) | sends mail |
| `get_openapi_spec` | OpenAPI 3 description of the app | no |

Tools take an optional `user_token` (a `vtu_` token from `/auth/login`) to act as one of the app's end users when ownership mode is on.

## Resources and prompts

- Resources: `vibetool://docs/overview`, `vibetool://docs/migrations`, `vibetool://docs/errors` (no key needed), `vibetool://app/schema` and `vibetool://app/openapi` (live, need the key).
- Prompts: `design_schema` (plan tables and write the migration JSON), `connect_app` (write client code for a framework), `diagnose_error` (explain a failed call).

## What the MCP server cannot do

It has the same power as the REST API and no more. It cannot create or change tables (that is the console's migrations), create apps or keys, or touch billing. A key that is inside a mobile app can be extracted from that app, so nothing in MCP goes beyond what that key could already do over REST.
