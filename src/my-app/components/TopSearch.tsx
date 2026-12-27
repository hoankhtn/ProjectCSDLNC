"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Ô "Tìm sản phẩm hoặc hội viên": mã SP -> tồn kho; còn lại thử hội viên rồi mới sang sản phẩm */
export function TopSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");

  async function go() {
    const v = q.trim();
    if (!v) return;
    const enc = encodeURIComponent(v);
    if (/^SP/i.test(v)) return router.push(`/ton-kho?q=${enc}`);
    const res = await fetch(`/api/members/lookup?q=${enc}`);
    router.push(res.ok ? `/hoi-vien?q=${enc}` : `/ton-kho?q=${enc}`);
  }

  return (
    <div className="search">
      <label className="field-label" htmlFor="topSearch">
        Tìm sản phẩm hoặc hội viên
      </label>
      <input
        id="topSearch"
        className="input"
        placeholder="Mã, tên hoặc số điện thoại"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && go()}
      />
    </div>
  );
}
