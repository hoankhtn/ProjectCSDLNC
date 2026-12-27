"use client";

import { useState } from "react";
import { dmy, nf, rankClass } from "@/lib/format";
import type { MemberInfo } from "@/lib/sales-types";
import { toast } from "./ToastProvider";

export function QuickLookup() {
  const [q, setQ] = useState("");
  const [m, setM] = useState<MemberInfo | null>(null);

  async function run() {
    const v = q.trim();
    if (!v) return toast("Vui lòng nhập số điện thoại hoặc mã hội viên.", true);
    const res = await fetch(`/api/members/lookup?q=${encodeURIComponent(v)}`);
    const data = await res.json();
    if (!res.ok) {
      setM(null);
      return toast(data.message ?? "Có lỗi xảy ra", true);
    }
    setM(data);
  }

  return (
    <div className="card">
      <h2>Tra cứu nhanh hội viên</h2>
      <label className="field-label" htmlFor="quickQ" style={{ marginTop: 18 }}>
        Số điện thoại hoặc mã hội viên
      </label>
      <input
        id="quickQ"
        className="input"
        placeholder="Ví dụ: 0901 234 567"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && run()}
      />
      <button className="btn block" style={{ marginTop: 12 }} onClick={run}>
        Tra cứu
      </button>
      {m && (
        <div className="mini-member">
          <div className="top">
            <b>{m.hoTen}</b>
            {m.hang && <span className={`badge ${rankClass(m.hang)}`}>Hạng {m.hang}</span>}
          </div>
          <div className="hint" style={{ marginTop: 8 }}>
            Điểm Loyalty: {nf(m.diem)}
            {m.hanGoiTap ? ` · Gói tập còn hạn đến ${dmy(m.hanGoiTap)}` : " · Chưa có gói tập còn hạn"}
          </div>
        </div>
      )}
    </div>
  );
}
