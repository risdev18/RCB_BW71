"""SQLite persistence for Decision History and Audit Trail."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Optional

from config import DATABASE_PATH
from models import AuditEntry


class AuditDatabase:
    """Lightweight SQLite store for full decision history & audit trail."""

    def __init__(self, db_path: str = DATABASE_PATH) -> None:
        self.db_path = db_path
        Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS audit_log (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    timestamp TEXT NOT NULL,
                    event_type TEXT NOT NULL,
                    plan_id TEXT,
                    actor TEXT NOT NULL,
                    summary TEXT NOT NULL,
                    details_json TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def record(self, entry: AuditEntry) -> AuditEntry:
        with self._connect() as conn:
            cursor = conn.execute(
                """
                INSERT INTO audit_log (timestamp, event_type, plan_id, actor, summary, details_json)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    entry.timestamp,
                    entry.event_type,
                    entry.plan_id,
                    entry.actor,
                    entry.summary,
                    json.dumps(entry.details),
                ),
            )
            conn.commit()
            entry.id = cursor.lastrowid
        return entry

    def list_entries(self, limit: int = 100, plan_id: Optional[str] = None) -> list[AuditEntry]:
        query = "SELECT * FROM audit_log"
        params: list = []
        if plan_id:
            query += " WHERE plan_id = ?"
            params.append(plan_id)
        query += " ORDER BY id DESC LIMIT ?"
        params.append(limit)

        with self._connect() as conn:
            rows = conn.execute(query, params).fetchall()

        return [
            AuditEntry(
                id=row["id"],
                timestamp=row["timestamp"],
                event_type=row["event_type"],
                plan_id=row["plan_id"],
                actor=row["actor"],
                summary=row["summary"],
                details=json.loads(row["details_json"]),
            )
            for row in rows
        ]

    def clear(self) -> None:
        with self._connect() as conn:
            conn.execute("DELETE FROM audit_log")
            conn.commit()
