"""Xuat cac bang cua phan he Nhan su ra CSV trong thu muc data/ (tuy chon).
Chay: python export_csv.py
CSV ma hoa UTF-8 co BOM de Excel doc dung tieng Viet.
"""
import csv
import sys
from pathlib import Path

from db import get_conn

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
TABLES = [
    "CHI_NHANH", "HOA_HONG_PT", "NHAN_VIEN", "LICH_SU_CONG_TAC", "LICH_SU_LUONG",
    "LICH_HEN_PT", "BANG_LUONG_THANG", "CHI_TIET_HOA_HONG",
]


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    DATA_DIR.mkdir(exist_ok=True)
    with get_conn() as conn:
        cur = conn.cursor()
        for table in TABLES:
            cur.execute(f"SELECT * FROM dbo.{table}")
            cols = [c[0] for c in cur.description]
            path = DATA_DIR / f"{table}.csv"
            count = 0
            with open(path, "w", newline="", encoding="utf-8-sig") as f:
                writer = csv.writer(f)
                writer.writerow(cols)
                while True:
                    rows = cur.fetchmany(50_000)
                    if not rows:
                        break
                    writer.writerows(rows)
                    count += len(rows)
            print(f"{table}: {count} dong -> {path.name}")


if __name__ == "__main__":
    main()
