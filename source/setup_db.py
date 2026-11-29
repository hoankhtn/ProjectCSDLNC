"""Tao CSDL tu dau bang mot lenh: chay sql/01, sql/02, sql/04 va tao bang LSCT_HEAP.

Chay:  python setup_db.py            (hoi xac nhan truoc khi xoa va tao lai)
       python setup_db.py --yes      (khong hoi)
       python setup_db.py --only 01 04   (chi chay mot so buoc)

KHONG chay sql/03 (cac khoi do thu phai chay tung khoi bang tay de chup ket qua).
Luu y: 01 xoa va tao lai cac bang nhan su; 02 xoa toan bo du lieu nhan su va LICH_HEN_PT roi sinh lai.
"""
import argparse
import re
import sys
import time
from pathlib import Path

import pyodbc

from config import load_connection_string

SQL_DIR = Path(__file__).resolve().parent.parent / "sql"
STEPS = {
    "01": "quan_li_nhan_su.sql",
    "02": "quan_li_nhan_su_sinh_du_lieu.sql",
    "04": "quan_li_nhan_su_function.sql",
}
LSCT_HEAP_SQL = (
    "IF OBJECT_ID(N'dbo.LSCT_HEAP', N'U') IS NOT NULL DROP TABLE dbo.LSCT_HEAP; "
    "SELECT * INTO dbo.LSCT_HEAP FROM dbo.LICH_SU_CONG_TAC;"
)


def connect_master() -> pyodbc.Connection:
    """Ket noi vao master vi file 01 tao database FitLifeHub (co the chua ton tai)."""
    cs = re.sub(r"DATABASE=[^;]*", "DATABASE=master", load_connection_string(), flags=re.I)
    conn = pyodbc.connect(cs, autocommit=True, timeout=15)
    conn.timeout = 0  # khong gioi han thoi gian chay cau lenh (02 mat vai phut)
    return conn


def split_batches(text: str) -> list:
    """Tach file .sql thanh cac batch tai dong chi co 'GO' (pyodbc khong hieu GO)."""
    parts = re.split(r"^[ \t]*GO[ \t]*\r?$", text, flags=re.IGNORECASE | re.MULTILINE)
    return [p.strip() for p in parts if p.strip()]


def run_batch(cur: pyodbc.Cursor, batch: str) -> list:
    """Chay mot batch, doc het cac result set (loi muon trong batch se bi nem o nextset)."""
    results = []
    cur.execute(batch)
    while True:
        if cur.description:
            cols = [c[0] for c in cur.description]
            results.append((cols, [tuple(r) for r in cur.fetchall()]))
        if not cur.nextset():
            break
    return results


def print_table(cols: list, rows: list, limit: int = 20) -> None:
    shown = rows[:limit]
    widths = [max(len(str(c)), *(len(str(r[i])) for r in shown)) if shown else len(str(c))
              for i, c in enumerate(cols)]
    print("   " + " | ".join(str(c).ljust(w) for c, w in zip(cols, widths)))
    for r in shown:
        print("   " + " | ".join(str(v).ljust(w) for v, w in zip(r, widths)))
    if len(rows) > limit:
        print(f"   ... ({len(rows) - limit} dong nua)")


def run_file(cur: pyodbc.Cursor, path: Path) -> None:
    text = path.read_text(encoding="utf-8-sig")
    batches = split_batches(text)
    t0 = time.perf_counter()
    print(f"\n>>> {path.name}: {len(batches)} batch")
    for i, batch in enumerate(batches, 1):
        try:
            results = run_batch(cur, batch)
        except pyodbc.Error as exc:
            head = "\n".join(batch.splitlines()[:4])
            print(f"\nLOI o batch {i}/{len(batches)} cua {path.name}:\n{head}\n...\n{exc}")
            sys.exit(1)
        for cols, rows in results:
            if len(rows) <= 40:
                print_table(cols, rows)
    print(f"    xong {path.name} sau {time.perf_counter() - t0:.1f} giay")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser(description="Tao CSDL FitLifeHub (phan he Nhan su)")
    parser.add_argument("--only", nargs="+", choices=list(STEPS), help="chi chay cac buoc nay")
    parser.add_argument("--yes", action="store_true", help="khong hoi xac nhan")
    parser.add_argument("--no-heap", action="store_true", help="khong tao bang LSCT_HEAP")
    args = parser.parse_args()

    selected = [s for s in STEPS if not args.only or s in args.only]
    missing = [STEPS[s] for s in selected if not (SQL_DIR / STEPS[s]).exists()]
    if missing:
        sys.exit(f"Khong thay file trong {SQL_DIR}: {', '.join(missing)}")

    print("Se chay:", ", ".join(STEPS[s] for s in selected))
    if "01" in selected or "02" in selected:
        print("CANH BAO: cac bang nhan su bi xoa va tao lai; 02 con xoa toan bo LICH_HEN_PT roi sinh lai.")
    if not args.yes and input("Tiep tuc? (y/N) ").strip().lower() != "y":
        sys.exit("Da huy.")

    conn = connect_master()
    try:
        cur = conn.cursor()
        for step in selected:
            run_file(cur, SQL_DIR / STEPS[step])
            if step == "01":
                cur.execute("USE FitLifeHub")  # file 01 da USE, nhung dam bao cho cac buoc sau
        if "02" in selected and not args.no_heap:
            cur.execute("USE FitLifeHub")
            cur.execute(LSCT_HEAP_SQL)
            print("\nDa tao bang LSCT_HEAP (ban sao khong index cua LICH_SU_CONG_TAC) cho kich ban 1.")
    finally:
        conn.close()
    print("\nHoan tat. Chay ung dung: streamlit run app.py")


if __name__ == "__main__":
    main()
