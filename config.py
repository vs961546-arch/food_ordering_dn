"""Database configuration for the Food Ordering and Delivery System.

Credentials come from ENVIRONMENT VARIABLES ONLY - no password is
stored in this file, and nothing here is ever sent to the frontend.

Required:
    DB_PASSWORD   MySQL password for DB_USER
Optional (defaults below):
    DB_HOST, DB_PORT, DB_USER, DB_NAME
"""

import os
from pathlib import Path


def load_local_env():
    """Load simple KEY=VALUE settings from backend/.env without extra packages."""
    env_file = Path(__file__).with_name(".env")
    if not env_file.exists():
        return

    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue

        key, separator, value = line.partition("=")
        if not separator:
            continue

        key = key.strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("\"", "'"):
            value = value[1:-1]
        os.environ.setdefault(key, value)


load_local_env()

DB_HOST = os.environ.get("DB_HOST", "mysql-120e9e53-food-rush.a.aivencloud.com")
DB_PORT = int(os.environ.get("DB_PORT", "22433"))
DB_USER = os.environ.get("DB_USER", "avnadmin")
DB_PASSWORD = os.environ.get("DB_PASSWORD")
DB_NAME = os.environ.get("DB_NAME", "defaultdb")
import os

DB_SSL_CA = os.getenv("DB_SSL_CA")
