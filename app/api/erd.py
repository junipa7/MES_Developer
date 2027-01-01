"""Database schema metadata used by the ERD screen."""
from collections import defaultdict

from fastapi import APIRouter
from sqlalchemy import inspect

from app.core.database import Base, engine
from app.models import mes_models as _mes_models  # noqa: F401 - register mapped tables

router = APIRouter(prefix="/api", tags=["database"])


def _model_schema():
    """Return mapped schema as a useful fallback when the database is offline."""
    tables = []
    for table in Base.metadata.sorted_tables:
        schema = table.schema or "dbo"
        columns = [
            {
                "name": column.name,
                "type": str(column.type),
                "nullable": column.nullable,
                "primary_key": column.primary_key,
            }
            for column in table.columns
        ]
        tables.append({"schema": schema, "name": table.name, "columns": columns})
    return tables


def _inspect_database():
    db_inspector = inspect(engine)
    schemas = ["main"] if engine.dialect.name == "sqlite" else [
        schema for schema in db_inspector.get_schema_names()
        if schema not in {"information_schema", "sys", "guest"}
    ]
    tables = []
    for schema in schemas:
        for name in db_inspector.get_table_names(schema=None if schema == "main" else schema):
            columns = db_inspector.get_columns(name, schema=None if schema == "main" else schema)
            primary = set(db_inspector.get_pk_constraint(name, schema=None if schema == "main" else schema).get("constrained_columns") or [])
            tables.append({
                "schema": "dbo" if schema == "main" else schema,
                "name": name,
                "columns": [
                    {
                        "name": column["name"],
                        "type": str(column["type"]),
                        "nullable": bool(column.get("nullable", True)),
                        "primary_key": column["name"] in primary,
                    }
                    for column in columns
                ],
                "foreign_keys": db_inspector.get_foreign_keys(name, schema=None if schema == "main" else schema),
            })
    if not tables:
        raise RuntimeError("No database tables were found")
    return tables


@router.get("/erd")
def get_erd():
    source = "database"
    try:
        tables = _inspect_database()
    except Exception:
        tables = _model_schema()
        source = "models"

    table_by_key = {(table["schema"], table["name"]): table for table in tables}
    primary_keys = {
        key: [column["name"] for column in table["columns"] if column["primary_key"]]
        for key, table in table_by_key.items()
    }
    relations = []
    relation_keys = set()

    for key, table in table_by_key.items():
        for foreign_key in table.get("foreign_keys", []):
            target_schema = foreign_key.get("referred_schema") or key[0]
            target = (target_schema, foreign_key.get("referred_table"))
            if target not in table_by_key:
                continue
            for source_column, target_column in zip(foreign_key.get("constrained_columns") or [], foreign_key.get("referred_columns") or []):
                relation_keys.add((key, source_column, target, target_column))
                relations.append({
                    "from_schema": key[0], "from_table": key[1], "from_column": source_column,
                    "to_schema": target[0], "to_table": target[1], "to_column": target_column,
                    "kind": "declared",
                })

    generic_keys = {"seq", "status", "type", "name", "code"}
    for source_key, source in table_by_key.items():
        source_columns = {column["name"] for column in source["columns"]}
        for target_key, target_pk in primary_keys.items():
            if source_key == target_key or not target_pk or not set(target_pk).issubset(source_columns):
                continue
            if len(target_pk) == 1 and target_pk[0].lower() in generic_keys:
                continue
            for target_column in target_pk:
                relation_key = (source_key, target_column, target_key, target_column)
                if relation_key in relation_keys:
                    continue
                relation_keys.add(relation_key)
                relations.append({
                    "from_schema": source_key[0], "from_table": source_key[1], "from_column": target_column,
                    "to_schema": target_key[0], "to_table": target_key[1], "to_column": target_column,
                    "kind": "inferred",
                })

    for table in tables:
        table.pop("foreign_keys", None)
    return {"source": source, "tables": tables, "relations": relations}
