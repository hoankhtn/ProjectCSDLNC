"use client";

import { useMemo, useState } from "react";
import { STATUS_LABEL, money, strip } from "@/lib/format";
import type { InventoryItem } from "@/lib/sales-types";

export function InventoryTable({ items, initialQuery }: { items: InventoryItem[]; initialQuery: string }) {
  const [q, setQ] = useState(initialQuery);
  const [loai, setLoai] = useState("");
  const [low, setLow] = useState(false);

  const loaiList = useMemo(() => [...new Set(items.map((i) => i.loai).filter(Boolean))], [items]);
  const rows = useMemo(() => {
    const key = strip(q);
    return items.filter(
      (i) =>
        (!key || strip(i.code).includes(key) || strip(i.ten).includes(key)) &&
        (!loai || i.loai === loai) &&
        (!low || i.trangThai !== "con")
    );
  }, [items, q, loai, low]);

  return (
    <div className="card">
      <div className="filters">
        <div>
          <label className="field-label" htmlFor="invQ">Tìm theo mã hoặc tên</label>
          <input id="invQ" className="input" placeholder="Ví dụ: SP001 hoặc Whey" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div>
          <label className="field-label" htmlFor="invLoai">Loại sản phẩm</label>
          <select id="invLoai" className="select" value={loai} onChange={(e) => setLoai(e.target.value)}>
            <option value="">Tất cả</option>
            {loaiList.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
        <label className="check">
          <input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} /> Chỉ hiện sắp hết hoặc hết
        </label>
      </div>
      <table>
        <thead>
          <tr>
            <th>Mã SP</th><th>Tên sản phẩm</th><th>Loại</th><th className="r">Giá bán</th>
            <th className="r">Mức tối thiểu</th><th>Tồn kho</th><th>Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((i) => {
              const pct = Math.min(100, (i.ton / (i.mucToiThieu * 2 || 1)) * 100);
              return (
                <tr key={i.maSP}>
                  <td>{i.code}</td>
                  <td className="strong">{i.ten}</td>
                  <td>{i.loai}</td>
                  <td className="r nowrap">{money(i.giaBan)}</td>
                  <td className="r">{i.mucToiThieu}</td>
                  <td>
                    <div className="stockcell">
                      <b>{i.ton}</b>
                      <div className={`bar ${i.trangThai}`}><i style={{ width: `${pct}%` }} /></div>
                    </div>
                  </td>
                  <td><span className={`badge b-${i.trangThai}`}>{STATUS_LABEL[i.trangThai]}</span></td>
                </tr>
              );
            })
          ) : (
            <tr><td colSpan={7} className="empty">Không có sản phẩm phù hợp.</td></tr>
          )}
        </tbody>
      </table>
      <div className="foot">Đang hiển thị {rows.length}/{items.length} mặt hàng.</div>
    </div>
  );
}
