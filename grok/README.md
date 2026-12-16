# VibeTool API for Grok Build

Agent skill and MCP server for VibeTool API: a hosted backend (database, files, user sign-in, email) for mobile apps and websites.

## Installation

In Grok Build open `/plugin`, search for VibeTool API, and install. Then set your own key in the environment that starts Grok Build:

```
export VIBETOOL_API_KEY=<your key, starts with vt_>
```

Get the key from https://api.vibetool.org/console/. Nothing is bundled in this plugin.

## Components and permissions

One HTTP MCP connection and one skill. No scripts, hooks, local executables or dependency installs.

## Network and credentials

- `https://api.vibetool.org/mcp`: hosted MCP server (Streamable HTTP).
- The plugin reads one environment variable, `VIBETOOL_API_KEY`, and sends it only as the `Authorization: Bearer` header to `api.vibetool.org`. It reads nothing else.
- Tools act only on the account that owns the key and are limited by that account's plan.

## Ownership and license

Maintained by VibeTool (https://vibetool.org). MIT licensed. Use of the hosted service is governed by the terms at https://app.vibetool.org/terms and the privacy policy at https://app.vibetool.org/privacy.
