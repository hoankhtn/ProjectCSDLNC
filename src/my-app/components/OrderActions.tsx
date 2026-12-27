"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ORDER_LABEL, dmy, hdCode, money } from "@/lib/format";
import { printReceipt } from "@/lib/print";
import type { CreatedInvoice, OrderDetail } from "@/lib/sales-types";
import { toast } from "./ToastProvider";

const METHODS = ["Tiền mặt", "VNPay", "Thẻ"] as const;

async function post<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { message?: string }).message ?? "Có lỗi xảy ra");
  return data as T;
}

export function OrderActions({ order, pointVnd }: { order: OrderDetail; pointVnd: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [giam, setGiam] = useState(0);
  const [ht, setHt] = useState<(typeof METHODS)[number]>("Tiền mặt");
  const [rejecting, setRejecting] = useState(false);
  const [lyDo, setLyDo] = useState("");

  const t = useMemo(() => {
    const pct = Math.min(100, Math.max(0, Number(giam) || 0));
    const tienGiam = Math.round((order.tamTinh * pct) / 100);
    const tong = order.tamTinh - tienGiam;
    return { pct, tienGiam, tong, diem: Math.floor(tong / pointVnd) };
  }, [order.tamTinh, giam, pointVnd]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Có lỗi xảy ra", true);
    } finally {
      setBusy(false);
    }
  }

  const confirm = () =>
    run(async () => {
      await post(`/api/orders/${order.maDon}/confirm`);
      toast("Đã xác nhận đơn. Khách đến nhận hàng thì thu tiền tại đây.");
      router.refresh();
    });

  const reject = () =>
    run(async () => {
      await post(`/api/orders/${order.maDon}/reject`, { lyDo });
      toast("Đã từ chối đơn.");
      setRejecting(false);
      router.refresh();
    });

  const pay = () =>
    run(async () => {
      const inv = await post<CreatedInvoice>(`/api/orders/${order.maDon}/complete`, {
        hinhThuc: ht,
        giamGiaPhanTram: t.pct,
      });
      toast(`Đã lập ${hdCode(inv.maHD)} · +${inv.diemCong} điểm Loyalty`);
      printReceipt(inv);
      router.refresh();
    });

  const rejectBox = rejecting && (
    <div className="reject-box">
      <label className="field-label" htmlFor="lyDo">Lý do từ chối (khách sẽ thấy lý do này)</label>
      <input id="lyDo" className="input" maxLength={255} placeholder="Ví dụ: Sản phẩm tạm hết hàng" value={lyDo}
        onChange={(e) => setLyDo(e.target.value)} onKeyDown={(e) => e.key === "Enter" && reject()} />
      <div className="row">
        <button className="btn block" disabled={busy || !lyDo.trim()} onClick={reject}>Xác nhận từ chối</button>
        <button className="btn outline" disabled={busy} onClick={() => setRejecting(false)}>Quay lại</button>
      </div>
    </div>
  );

  /* ---- Chờ xác nhận ---- */
  if (order.trangThai === "ChoXacNhan") {
    return (
      <div className="card">
        <h2>Xử lý đơn</h2>
        <div className="sum-row total"><b>Tổng tiền</b><b>{money(order.tamTinh)}</b></div>
        {order.thieuHang ? (
          <div className="note bad">Có sản phẩm không đủ tồn kho nên chưa thể xác nhận. Bạn có thể từ chối đơn kèm lý do.</div>
        ) : (
          <div className="note">Xác nhận nghĩa là cửa hàng đồng ý bán. Khách thanh toán khi đến nhận hàng.</div>
        )}
        <div className="pay-actions">
          <button className="btn block" disabled={busy || order.thieuHang} onClick={confirm}>Xác nhận đơn</button>
          {!rejecting && (
            <button className="btn outline block" disabled={busy} onClick={() => setRejecting(true)}>Từ chối đơn</button>
          )}
        </div>
        {rejectBox}
      </div>
    );
  }

  /* ---- Đã xác nhận: thu tiền khi khách nhận hàng ---- */
  if (order.trangThai === "DaXacNhan") {
    return (
      <div className="card">
        <h2>Thanh toán</h2>
        <div className="sum-row"><span>Tạm tính</span><span>{money(order.tamTinh)}</span></div>
        <div className="sum-row">
          <span>Giảm giá (%)</span>
          <input className="input pct" type="number" min={0} max={100} step={1} value={giam}
            onChange={(e) => setGiam(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} />
        </div>
        <div className="sum-row"><span>Tiền giảm</span><span>−{money(t.tienGiam)}</span></div>
        <div className="sum-row total"><b>Tổng tiền</b><b>{money(t.tong)}</b></div>
        <div className="hint">Điểm sẽ tích: +{t.diem} (1 điểm = {money(pointVnd)})</div>
        {order.thieuHang && <div className="note bad">Tồn kho hiện không đủ cho đơn này, chưa thể thanh toán.</div>}
        <div className="field-label" style={{ marginTop: 16, marginBottom: 0 }}>Hình thức thanh toán</div>
        {METHODS.map((h) => (
          <label key={h} className="pay-opt">
            <input type="radio" name="ht" value={h} checked={ht === h} onChange={() => setHt(h)} />
            {h}
          </label>
        ))}
        <div className="pay-actions">
          <button className="btn block" disabled={busy || order.thieuHang} onClick={pay}>Thanh toán và in hóa đơn</button>
          {!rejecting && (
            <button className="btn outline block" disabled={busy} onClick={() => setRejecting(true)}>Hủy đơn (khách không đến nhận)</button>
          )}
        </div>
        {rejectBox}
      </div>
    );
  }

  /* ---- Hoàn tất / Từ chối: chỉ xem ---- */
  return (
    <div className="card">
      <h2>{ORDER_LABEL[order.trangThai]}</h2>
      {order.trangThai === "DaHoanTat" ? (
        <>
          <div className="note ok">Khách đã nhận hàng và thanh toán.{order.maHD ? ` Hóa đơn ${hdCode(order.maHD)}.` : ""}</div>
          <div style={{ marginTop: 14 }}>
            <Link className="btn outline block" href={`/hoa-don?hv=${order.hoiVien.maHV}`}>Xem hóa đơn của hội viên</Link>
          </div>
        </>
      ) : (
        <div className="note bad">Lý do từ chối: {order.lyDoTuChoi ?? "—"}</div>
      )}
      <div className="hint" style={{ marginTop: 14 }}>Đặt ngày {dmy(order.ngayDat)}</div>
    </div>
  );
}
