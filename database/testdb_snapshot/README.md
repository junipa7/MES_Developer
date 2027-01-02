# TESTDB Schema Snapshot

This folder contains editable definitions exported from `TESTDB`:

- `tables/<schema>/<table>.sql` — table columns, identity/default definitions, keys, checks, foreign keys, and supported indexes.
- `stored_procedures/<schema>/<procedure>.sql` — procedure source as `CREATE OR ALTER` scripts.
- `manifest.json` — export time and object list.

The export contains definitions only; it does not copy table data or change TESTDB. Procedure definitions that SQL Server does not expose are listed in the manifest and represented by a comment file.

To refresh the snapshot from this workspace, make sure `.env` points to `TESTDB` and run:

```powershell
.\.venv\Scripts\python.exe database\export_testdb_schema.py
```

The exporter refuses to run unless the configured and connected database are both named `TESTDB`. It only performs catalog `SELECT` queries and writes files under this folder.

Review each script before applying it to a database. Table scripts create the table and its dependent constraints/indexes; stored procedure scripts use `CREATE OR ALTER`.
