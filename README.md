# VibeTool API: agent skill and MCP server

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-vibe-tool-org-vibetool-api-skill-d663421d/badge.svg)](https://www.tensorblock.co/mcp/servers/github-vibe-tool-org-vibetool-api-skill-d663421d)

[![M8ven Score](https://m8ven.ai/badge/mcp/vibe-tool-org/vibetool-api-skill)](https://m8ven.ai/mcp/vibe-tool-org/vibetool-api-skill?s=readme)

[VibeTool API](https://api.vibetool.org) is a hosted backend for mobile apps and websites: a database, file storage, end-user sign-in and email for each app, behind one API key, with a free trial and plans paid in Taka or US dollars.

This repository holds what an AI agent needs to build on it:

- **`skills/vibetool-api`**: an [Agent Skill](https://agentskills.io) (`SKILL.md` plus references and a smoke-test guide). It teaches an agent how the API works, how to keep the key safe, how to write the schema migration, client code for Expo, Flutter, Kotlin and the web, and how to handle plan limits.
- **`.mcp.json` / `server.json`**: the connection details for the **MCP server** at `https://api.vibetool.org/mcp`, which lets the agent read the schema, read and change rows, handle files and check the plan, using the app's API key.

You need an account and an app with an API key: https://api.vibetool.org/console/ (open the app, then **API Keys**).

## Install the skill

Any agent that supports Agent Skills:

```bash
npx skills add https://api.vibetool.org --skill vibetool-api
```

or from this repository:

```bash
npx skills add Vibe-Tool-Org/vibetool-api-skill --skill vibetool-api
```

Or copy `skills/vibetool-api/` into your agent's skills folder (for Claude Code: `~/.claude/skills/vibetool-api/` or `.claude/skills/vibetool-api/` in a project).

As a Claude Code plugin (skill and MCP server together):

```
/plugin marketplace add Vibe-Tool-Org/vibetool-api-skill
/plugin install vibetool-api@vibetool
```
Claude Code asks for your app's API key when you enable the plugin and keeps it as a secret setting.

## Connect the MCP server

Claude Code:

```bash
claude mcp add --transport http vibetool-api https://api.vibetool.org/mcp \
  --header "Authorization: Bearer YOUR_API_KEY"
```

Cursor, VS Code, Gemini CLI, Codex CLI and apps that only start local programs: https://api.vibetool.org/docs/mcp

## What the agent can do

`get_plan_status`, `get_schema`, `list_rows`, `get_row`, `insert_row`, `update_row`, `delete_row`, `list_files`, `get_signed_url`, `delete_file`, `send_email`, `get_openapi_spec`, plus documentation resources and three prompts (`design_schema`, `connect_app`, `diagnose_error`).

It has the same power as the REST API and no more: it cannot create tables (those come from a JSON migration pasted in the console), apps, keys or billing. Use a separate key per agent, give it a rate limit, and revoke it when done.

## Where the files are served from

The same skill is published by the site itself for installers that read the Agent Skills discovery file:
`https://api.vibetool.org/.well-known/agent-skills/index.json`

## License

MIT. See `LICENSE`.

## Antigravity and Grok Build

This repository is also an Antigravity plugin (`plugin.json` and `mcp_config.json` at the root) and a Grok Build plugin (the `grok/` folder, which reads your key from an environment variable).

Clone it into `~/.gemini/config/plugins/` (or `.agents/plugins/` inside a workspace), or install it from a local folder with `agy plugin install ./folder`.

Antigravity asks for your own key when you enable the plugin and stores it locally.
