"""Doc cau hinh ket noi tu config.ini (hoac bien moi truong). Khong hard-code Connection String."""
import configparser
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


def _is_true(value: str) -> bool:
    return value.strip().lower() in ("yes", "true", "1")


def load_connection_string() -> str:
    path = BASE_DIR / "config.ini"
    if not path.exists():
        raise FileNotFoundError(
            "Chua co config.ini. Sao chep config.example.ini thanh config.ini va sua lai."
        )
    cfg = configparser.ConfigParser()
    cfg.read(path, encoding="utf-8")
    section = cfg["database"]

    def get(key: str, default: str = "") -> str:
        return os.environ.get(f"FITLIFE_DB_{key.upper()}", section.get(key, default)).strip()

    driver = get("driver", "ODBC Driver 18 for SQL Server")
    parts = [
        f"DRIVER={{{driver}}}",
        f"SERVER={get('server', 'localhost')}",
        f"DATABASE={get('database', 'FitLifeHub')}",
    ]
    if _is_true(get("trusted_connection", "yes")):
        parts.append("Trusted_Connection=yes")
    else:
        parts.append(f"UID={get('user')}")
        parts.append(f"PWD={get('password')}")
    if _is_true(get("trust_server_certificate", "yes")):
        parts.append("TrustServerCertificate=yes")
    return ";".join(parts)
