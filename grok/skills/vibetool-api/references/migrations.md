# Schema migrations: the JSON format

A migration is one JSON object. Paste it in the console (open the app, tab **Schema / Migrations**) and apply it. You cannot apply it through the API or MCP, so give the JSON to the user.

## Top-level format

```json
{
  "migration": "001_create_users",
  "operations": [ { "action": "...", ... } ]
}
```

- `migration` — unique name, `[A-Za-z0-9_-]`, max 80 chars. Convention: number prefix + snake_case description (`001_create_users`, `002_add_avatar_column`). A name can only be applied once; every new change needs a new name with the next number.
- `operations` — applied in order, inside one transaction. Any error rolls back everything.

## Column object

```json
{ "name": "email", "type": "TEXT", "notnull": true, "unique": true, "default": "", "pk": false }
```

- `name` — letters/digits/underscore, must start with letter or underscore.
- `type` — one of: `INTEGER`, `TEXT`, `REAL`, `BLOB`, `NUMERIC`, `BOOLEAN` (stored 0/1), `DATETIME` (stored as ISO-8601 text), `JSON` (stored as text).
- Optional flags: `pk` (primary key), `autoincrement` (only with `pk` + `INTEGER`), `notnull`, `unique`, `default` (value, or the string `"CURRENT_TIMESTAMP"`).
- Foreign key: `"references": { "table": "users", "column": "id", "on_delete": "CASCADE" }` (`on_delete`: CASCADE | SET NULL | RESTRICT | NO ACTION).

Every table should have: `{ "name": "id", "type": "INTEGER", "pk": true, "autoincrement": true }` — the REST API needs a primary key for get/update/delete by id.

## Actions

### create_table
```json
{ "action": "create_table", "table": "users", "if_not_exists": true,
  "columns": [
    { "name": "id", "type": "INTEGER", "pk": true, "autoincrement": true },
    { "name": "email", "type": "TEXT", "notnull": true, "unique": true },
    { "name": "name", "type": "TEXT", "default": "" },
    { "name": "created_at", "type": "DATETIME", "default": "CURRENT_TIMESTAMP" }
  ] }
```

### drop_table
```json
{ "action": "drop_table", "table": "old_stuff" }
```

### rename_table
```json
{ "action": "rename_table", "table": "users", "to": "members" }
```

### add_column
```json
{ "action": "add_column", "table": "users",
  "column": { "name": "avatar", "type": "TEXT", "default": null } }
```
(SQLite limitation: an added column cannot be `unique` or `pk`, and `notnull` requires a `default`.)

### rename_column
```json
{ "action": "rename_column", "table": "users", "from": "name", "to": "full_name" }
```

### drop_column
```json
{ "action": "drop_column", "table": "users", "column": "avatar" }
```

### create_index
```json
{ "action": "create_index", "table": "posts", "columns": ["user_id", "created_at"],
  "name": "idx_posts_user_created", "unique": false }
```
(`name` optional — auto-generated if omitted.)

### drop_index
```json
{ "action": "drop_index", "name": "idx_posts_user_created" }
```

### seed — insert data
```json
{ "action": "seed", "table": "categories", "mode": "ignore",
  "rows": [
    { "id": 1, "title": "General" },
    { "id": 2, "title": "News" }
  ] }
```
- `mode`: `insert` (default, fails on conflict), `ignore` (skip conflicting rows), `replace` (overwrite by pk/unique).
- Values that are JSON arrays/objects are stored as JSON text automatically.

### truncate — delete all rows
```json
{ "action": "truncate", "table": "cache" }
```

### raw_sql — escape hatch (avoid when a structured action exists)
```json
{ "action": "raw_sql", "sql": "UPDATE users SET name = TRIM(name)" }
```
`ATTACH`, `DETACH`, `PRAGMA` are blocked.

## Complete example

```json
{
  "migration": "001_initial_schema",
  "operations": [
    { "action": "create_table", "table": "users", "columns": [
      { "name": "id", "type": "INTEGER", "pk": true, "autoincrement": true },
      { "name": "email", "type": "TEXT", "notnull": true, "unique": true },
      { "name": "name", "type": "TEXT", "default": "" },
      { "name": "is_active", "type": "BOOLEAN", "default": true },
      { "name": "created_at", "type": "DATETIME", "default": "CURRENT_TIMESTAMP" }
    ] },
    { "action": "create_table", "table": "posts", "columns": [
      { "name": "id", "type": "INTEGER", "pk": true, "autoincrement": true },
      { "name": "user_id", "type": "INTEGER", "notnull": true,
        "references": { "table": "users", "column": "id", "on_delete": "CASCADE" } },
      { "name": "title", "type": "TEXT", "notnull": true },
      { "name": "body", "type": "TEXT", "default": "" },
      { "name": "tags", "type": "JSON", "default": "[]" },
      { "name": "created_at", "type": "DATETIME", "default": "CURRENT_TIMESTAMP" }
    ] },
    { "action": "create_index", "table": "posts", "columns": ["user_id"] },
    { "action": "seed", "table": "users", "mode": "ignore", "rows": [
      { "email": "demo@example.com", "name": "Demo User" }
    ] }
  ]
}
```

## Rules recap

1. Give the user one raw JSON object to paste (in a code block is fine for reading; the console takes the JSON itself).
2. Unique `migration` name each time, numbered sequentially.
3. Every table gets an `id` INTEGER pk autoincrement.
4. Modifying an existing table = new migration with `add_column` / `rename_column` / `drop_column`; never re-`create_table` an existing table.
5. Use `seed` with `"mode": "ignore"` for demo/default data so re-running similar data does not error.
