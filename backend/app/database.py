import os
import sqlite3
from pathlib import Path

DEFAULT_DB = Path(__file__).resolve().parent.parent / "data.db"
DB_PATH = Path(os.environ.get("DB_PATH", DEFAULT_DB))


def get_conn():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = get_conn()
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            user_id        TEXT PRIMARY KEY,
            nick_name      TEXT NOT NULL,
            avatar_url     TEXT DEFAULT '',
            streak_days    INTEGER DEFAULT 0,
            total_checkins INTEGER DEFAULT 0,
            total_minutes  INTEGER DEFAULT 0,
            created_at     TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS checkins (
            id            TEXT PRIMARY KEY,
            user_id       TEXT NOT NULL,
            exercise_type TEXT NOT NULL,
            duration      INTEGER NOT NULL,
            intensity     TEXT NOT NULL,
            calories      INTEGER NOT NULL,
            note          TEXT DEFAULT '',
            images        TEXT DEFAULT '[]',
            checkin_date  TEXT NOT NULL,
            created_at    TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        );

        CREATE TABLE IF NOT EXISTS goals (
            user_id   TEXT PRIMARY KEY,
            week_days INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS weights (
            id         TEXT PRIMARY KEY,
            user_id    TEXT NOT NULL,
            weight     REAL NOT NULL,
            date       TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        """
    )
    conn.commit()
    conn.close()
