"""Export TESTDB table and stored procedure definitions as editable SQL files."""

from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import text

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from app.core.config import settings  # noqa: E402
from app.core.database import engine  # noqa: E402

OUTPUT_ROOT = Path(__file__).resolve().parent / "testdb_snapshot"


def ident(value: str) -> str:
    return "[" + value.replace("]", "]]" ) + "]"


def qname(schema: str, name: str) -> str:
    return f"{ident(schema)}.{ident(name)}"


def safe_filename(value: str) -> str:
    return re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", value).rstrip(" .") or "unnamed"


def number_text(value: object) -> str:
    return str(value).removesuffix(".0") if value is not None else "0"


def sql_type(row) -> str:
    name = row.type_name
    if row.is_user_defined:
        name = qname(row.type_schema, name)
    if name.lower() in {"varchar", "char", "varbinary", "binary"}:
        size = "max" if row.max_length == -1 else str(row.max_length)
        name += f"({size})"
    elif name.lower() in {"nvarchar", "nchar"}:
        size = "max" if row.max_length == -1 else str(row.max_length // 2)
        name += f"({size})"
    elif name.lower() in {"decimal", "numeric"}:
        name += f"({row.precision_value},{row.scale_value})"
    elif name.lower() in {"datetime2", "datetimeoffset", "time"}:
        name += f"({row.scale_value})"
    elif name.lower() == "float" and row.precision_value not in (None, 53):
        name += f"({row.precision_value})"
    return name


def export_table(conn, schema: str, table: str, object_id: int) -> str:
    columns = conn.execute(text("""
        SELECT c.name, ty.name AS type_name, tys.name AS type_schema, ty.is_user_defined,
               c.max_length, c.precision AS precision_value, c.scale AS scale_value,
               c.is_nullable, c.collation_name, c.is_identity,
               CONVERT(nvarchar(100), ic.seed_value) AS seed_value,
               CONVERT(nvarchar(100), ic.increment_value) AS increment_value,
               c.is_computed, cc.definition AS computed_definition, cc.is_persisted,
               dc.name AS default_constraint_name, dc.definition AS default_definition
        FROM sys.columns AS c
        JOIN sys.types AS ty ON ty.user_type_id = c.user_type_id
        JOIN sys.schemas AS tys ON tys.schema_id = ty.schema_id
        LEFT JOIN sys.identity_columns AS ic
          ON ic.object_id = c.object_id AND ic.column_id = c.column_id
        LEFT JOIN sys.computed_columns AS cc
          ON cc.object_id = c.object_id AND cc.column_id = c.column_id
        LEFT JOIN sys.default_constraints AS dc
          ON dc.object_id = c.default_object_id
        WHERE c.object_id = :object_id
        ORDER BY c.column_id
    """), {"object_id": object_id}).all()

    definitions: list[str] = []
    for col in columns:
        line = f"    {ident(col.name)} {sql_type(col)}"
        if col.is_computed:
            line += f" AS {col.computed_definition}"
            if col.is_persisted:
                line += " PERSISTED"
        else:
            if col.is_identity:
                line += f" IDENTITY({number_text(col.seed_value)}, {number_text(col.increment_value)})"
            if col.collation_name and col.type_name.lower() in {"char", "varchar", "nchar", "nvarchar"}:
                line += f" COLLATE {ident(col.collation_name)}"
            line += " NULL" if col.is_nullable else " NOT NULL"
            if col.default_definition:
                line += f" CONSTRAINT {ident(col.default_constraint_name)} DEFAULT {col.default_definition}"
        definitions.append(line)

    key_constraints = conn.execute(text("""
        SELECT kc.name AS constraint_name, kc.type_desc, i.index_id, i.type_desc AS index_type,
               ic.key_ordinal, c.name AS column_name, ic.is_descending_key
        FROM sys.key_constraints AS kc
        JOIN sys.indexes AS i ON i.object_id = kc.parent_object_id AND i.index_id = kc.unique_index_id
        JOIN sys.index_columns AS ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
        JOIN sys.columns AS c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
        WHERE kc.parent_object_id = :object_id AND ic.key_ordinal > 0
        ORDER BY kc.name, ic.key_ordinal
    """), {"object_id": object_id}).all()
    keys: dict[str, list] = {}
    key_meta: dict[str, object] = {}
    for row in key_constraints:
        keys.setdefault(row.constraint_name, []).append(row)
        key_meta[row.constraint_name] = row
    for constraint_name, key_rows in keys.items():
        meta = key_meta[constraint_name]
        columns_sql = ", ".join(
            f"{ident(row.column_name)} {'DESC' if row.is_descending_key else 'ASC'}"
            for row in key_rows
        )
        kind = "PRIMARY KEY" if meta.type_desc == "PRIMARY_KEY_CONSTRAINT" else "UNIQUE"
        definitions.append(
            f"    CONSTRAINT {ident(constraint_name)} {kind} {meta.index_type} ({columns_sql})"
        )

    lines = [
        "SET ANSI_NULLS ON;", "GO", "SET QUOTED_IDENTIFIER ON;", "GO",
        f"CREATE TABLE {qname(schema, table)} (", ",\n".join(definitions), ");", "GO",
    ]

    checks = conn.execute(text("""
        SELECT name, definition, is_disabled, is_not_trusted
        FROM sys.check_constraints WHERE parent_object_id = :object_id
        ORDER BY name
    """), {"object_id": object_id}).all()
    for check in checks:
        check_mode = "NOCHECK" if check.is_not_trusted else "CHECK"
        lines.extend([
            f"ALTER TABLE {qname(schema, table)} WITH {check_mode} ADD CONSTRAINT {ident(check.name)} CHECK {check.definition};",
            f"ALTER TABLE {qname(schema, table)} {'NOCHECK' if check.is_disabled else 'CHECK'} CONSTRAINT {ident(check.name)};",
            "GO",
        ])

    foreign_keys = conn.execute(text("""
        SELECT fk.object_id, fk.name, fk.delete_referential_action_desc,
               fk.update_referential_action_desc, fk.is_disabled, fk.is_not_trusted,
               fk.is_not_for_replication,
               ps.name AS parent_schema, pt.name AS parent_table,
               rs.name AS referenced_schema, rt.name AS referenced_table,
               fkc.constraint_column_id, pc.name AS parent_column, rc.name AS referenced_column
        FROM sys.foreign_keys AS fk
        JOIN sys.tables AS pt ON pt.object_id = fk.parent_object_id
        JOIN sys.schemas AS ps ON ps.schema_id = pt.schema_id
        JOIN sys.tables AS rt ON rt.object_id = fk.referenced_object_id
        JOIN sys.schemas AS rs ON rs.schema_id = rt.schema_id
        JOIN sys.foreign_key_columns AS fkc ON fkc.constraint_object_id = fk.object_id
        JOIN sys.columns AS pc ON pc.object_id = fkc.parent_object_id AND pc.column_id = fkc.parent_column_id
        JOIN sys.columns AS rc ON rc.object_id = fkc.referenced_object_id AND rc.column_id = fkc.referenced_column_id
        WHERE fk.parent_object_id = :object_id
        ORDER BY fk.name, fkc.constraint_column_id
    """), {"object_id": object_id}).all()
    grouped_fks: dict[int, list] = {}
    for fk in foreign_keys:
        grouped_fks.setdefault(fk.object_id, []).append(fk)
    for fk_rows in grouped_fks.values():
        fk = fk_rows[0]
        parent_columns = ", ".join(ident(row.parent_column) for row in fk_rows)
        referenced_columns = ", ".join(ident(row.referenced_column) for row in fk_rows)
        trust = "NOCHECK" if fk.is_not_trusted else "CHECK"
        not_for_replication = " NOT FOR REPLICATION" if fk.is_not_for_replication else ""
        definition = (
            f"ALTER TABLE {qname(schema, table)} WITH {trust} ADD CONSTRAINT {ident(fk.name)} "
            f"FOREIGN KEY{not_for_replication} ({parent_columns}) "
            f"REFERENCES {qname(fk.referenced_schema, fk.referenced_table)} ({referenced_columns})"
        )
        for action, clause in ((fk.delete_referential_action_desc, "DELETE"), (fk.update_referential_action_desc, "UPDATE")):
            if action != "NO_ACTION":
                definition += f" ON {clause} {action.replace('_', ' ')}"
        lines.extend([
            definition + ";",
            f"ALTER TABLE {qname(schema, table)} {'NOCHECK' if fk.is_disabled else 'CHECK'} CONSTRAINT {ident(fk.name)};",
            "GO",
        ])

    indexes = conn.execute(text("""
        SELECT i.index_id, i.name, i.type, i.is_unique, i.is_disabled,
               i.has_filter, i.filter_definition, i.fill_factor,
               ic.key_ordinal, ic.is_descending_key, ic.is_included_column,
               c.name AS column_name
        FROM sys.indexes AS i
        LEFT JOIN sys.index_columns AS ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
        LEFT JOIN sys.columns AS c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
        WHERE i.object_id = :object_id AND i.index_id > 0
          AND i.is_primary_key = 0 AND i.is_unique_constraint = 0
          AND i.is_hypothetical = 0
        ORDER BY i.index_id, ic.is_included_column, ic.key_ordinal, ic.index_column_id
    """), {"object_id": object_id}).all()
    grouped_indexes: dict[int, list] = {}
    for index in indexes:
        grouped_indexes.setdefault(index.index_id, []).append(index)
    for index_rows in grouped_indexes.values():
        index = index_rows[0]
        if index.type not in (1, 2):
            lines.append(f"-- Index {index.name} (type {index.type}) requires manual scripting.\nGO")
            continue
        keys_sql = ", ".join(
            f"{ident(row.column_name)} {'DESC' if row.is_descending_key else 'ASC'}"
            for row in index_rows if not row.is_included_column and row.key_ordinal > 0
        )
        include_rows = [row for row in index_rows if row.is_included_column]
        include_sql = f" INCLUDE ({', '.join(ident(row.column_name) for row in include_rows)})" if include_rows else ""
        unique_sql = "UNIQUE " if index.is_unique else ""
        cluster_sql = "CLUSTERED" if index.type == 1 else "NONCLUSTERED"
        options = []
        if index.fill_factor:
            options.append(f"FILLFACTOR = {index.fill_factor}")
        options_sql = f" WITH ({', '.join(options)})" if options else ""
        filter_sql = f" WHERE {index.filter_definition}" if index.has_filter and index.filter_definition else ""
        lines.append(
            f"CREATE {unique_sql}{cluster_sql} INDEX {ident(index.name)} ON {qname(schema, table)} "
            f"({keys_sql}){include_sql}{options_sql}{filter_sql};"
        )
        if index.is_disabled:
            lines.append(f"ALTER INDEX {ident(index.name)} ON {qname(schema, table)} DISABLE;")
        lines.append("GO")

    return "\n".join(lines) + "\n"


def main() -> None:
    if settings.DB_TYPE != "mssql":
        raise SystemExit("DB_TYPE must be mssql to export TESTDB.")
    if settings.MSSQL_DATABASE.upper() != "TESTDB":
        raise SystemExit("Refusing to export: MSSQL_DATABASE is not TESTDB.")

    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    table_root = OUTPUT_ROOT / "tables"
    procedure_root = OUTPUT_ROOT / "stored_procedures"
    table_root.mkdir(exist_ok=True)
    procedure_root.mkdir(exist_ok=True)

    manifest = {
        "source_database": "TESTDB",
        "exported_at_utc": datetime.now(timezone.utc).isoformat(),
        "tables": [],
        "stored_procedures": [],
        "objects_without_definition": [],
    }
    with engine.connect() as conn:
        actual_db = conn.execute(text("SELECT DB_NAME()")).scalar_one()
        if actual_db.upper() != "TESTDB":
            raise SystemExit(f"Connected database is {actual_db!r}, not TESTDB.")

        table_rows = conn.execute(text("""
            SELECT s.name AS schema_name, t.name AS object_name, t.object_id
            FROM sys.tables AS t JOIN sys.schemas AS s ON s.schema_id = t.schema_id
            WHERE t.is_ms_shipped = 0 ORDER BY s.name, t.name
        """)).all()
        for row in table_rows:
            folder = table_root / safe_filename(row.schema_name)
            folder.mkdir(parents=True, exist_ok=True)
            path = folder / f"{safe_filename(row.object_name)}.sql"
            path.write_text(export_table(conn, row.schema_name, row.object_name, row.object_id), encoding="utf-8-sig")
            manifest["tables"].append(f"{row.schema_name}.{row.object_name}")

        procedures = conn.execute(text("""
            SELECT s.name AS schema_name, p.name AS object_name, m.definition
            FROM sys.procedures AS p
            JOIN sys.schemas AS s ON s.schema_id = p.schema_id
            LEFT JOIN sys.sql_modules AS m ON m.object_id = p.object_id
            WHERE p.is_ms_shipped = 0 ORDER BY s.name, p.name
        """)).all()
        for row in procedures:
            folder = procedure_root / safe_filename(row.schema_name)
            folder.mkdir(parents=True, exist_ok=True)
            path = folder / f"{safe_filename(row.object_name)}.sql"
            if row.definition is None:
                content = f"-- No definition available for {qname(row.schema_name, row.object_name)} (encrypted or CLR procedure).\n"
                manifest["objects_without_definition"].append(f"{row.schema_name}.{row.object_name}")
            else:
                definition = re.sub(
                    r"\bCREATE\s+(PROC(?:EDURE)?)\b",
                    lambda match: f"CREATE OR ALTER {match.group(1)}",
                    row.definition,
                    count=1,
                    flags=re.IGNORECASE,
                )
                content = "SET ANSI_NULLS ON;\nGO\nSET QUOTED_IDENTIFIER ON;\nGO\n" + definition.rstrip() + "\nGO\n"
            path.write_text(content, encoding="utf-8-sig")
            manifest["stored_procedures"].append(f"{row.schema_name}.{row.object_name}")

    (OUTPUT_ROOT / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(manifest['tables'])} tables and {len(manifest['stored_procedures'])} stored procedures to {OUTPUT_ROOT}")
    if manifest["objects_without_definition"]:
        print(f"Definitions unavailable: {len(manifest['objects_without_definition'])}")


if __name__ == "__main__":
    main()
