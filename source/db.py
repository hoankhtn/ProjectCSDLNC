"""Lop truy cap du lieu (Data Access): ket noi, chay truy van/stored procedure, do hieu nang."""
import re
import time
from contextlib import contextmanager

import pandas as pd
import pyodbc

from config import load_connection_string

_CONN_STR = None


class DbError(Exception):
    """Loi tu SQL Server da duoc lam sach de hien thi cho nguoi dung."""


def _clean_error(exc: Exception) -> str:
    text = str(exc.args[1]) if len(exc.args) > 1 else str(exc)
    text = text.split("[SQL Server]")[-1]
    text = re.sub(r"\(SQL\w+\)\s*$", "", text.strip())
    text = re.sub(r"\(\d+\)\s*$", "", text.strip())
    return text.strip()


@contextmanager
def get_conn():
    global _CONN_STR
    if _CONN_STR is None:
        _CONN_STR = load_connection_string()
    # autocommit=True: cac stored procedure tu quan ly transaction ben trong
    conn = pyodbc.connect(_CONN_STR, autocommit=True, timeout=10)
    try:
        yield conn
    finally:
        conn.close()


def _to_frame(cur) -> pd.DataFrame:
    cols = [c[0] for c in cur.description]
    return pd.DataFrame([tuple(r) for r in cur.fetchall()], columns=cols)


def query(sql: str, params=()) -> pd.DataFrame:
    """Chay SELECT, tra DataFrame. Thoi gian chay (ms) nam trong df.attrs['ms']."""
    try:
        with get_conn() as conn:
            cur = conn.cursor()
            t0 = time.perf_counter()
            cur.execute(sql, params)
            df = _to_frame(cur) if cur.description else pd.DataFrame()
            df.attrs["ms"] = (time.perf_counter() - t0) * 1000
            return df
    except pyodbc.Error as exc:
        raise DbError(_clean_error(exc)) from exc


def call_proc(sql: str, params=()):
    """Chay EXEC stored procedure. Tra (DataFrame hoac None, thoi gian ms)."""
    try:
        with get_conn() as conn:
            cur = conn.cursor()
            t0 = time.perf_counter()
            cur.execute(sql, params)
            df = _to_frame(cur) if cur.description else None
            return df, (time.perf_counter() - t0) * 1000
    except pyodbc.Error as exc:
        raise DbError(_clean_error(exc)) from exc


def measure(sql: str, params=(), repeat: int = 1) -> dict:
    """Do thoi gian va logical reads trung binh cua mot truy van.

    Logical reads lay tu sys.dm_exec_sessions (cua chinh phien dang dung), tru chi phi
    cua cau lenh do. Day la so xap xi, dung de so sanh tuong doi giua hai phuong an;
    so chinh xac cho bao cao van lay tu SET STATISTICS IO trong SSMS/VS Code.
    """
    try:
        with get_conn() as conn:
            cur = conn.cursor()

            def reads() -> int:
                cur.execute("SELECT logical_reads FROM sys.dm_exec_sessions WHERE session_id = @@SPID")
                return cur.fetchone()[0]

            first = reads()
            second = reads()
            overhead = second - first

            cur.execute(sql, params)
            cur.fetchall()  # chay nong 1 lan

            before = reads()
            t0 = time.perf_counter()
            rows = 0
            for _ in range(repeat):
                cur.execute(sql, params)
                rows = len(cur.fetchall())
            elapsed = (time.perf_counter() - t0) * 1000
            after = reads()

            total_reads = max(after - before - overhead, 0)
            return {
                "rows": rows,
                "ms_avg": elapsed / repeat,
                "reads_avg": total_reads / repeat,
            }
    except pyodbc.Error as exc:
        raise DbError(_clean_error(exc)) from exc
