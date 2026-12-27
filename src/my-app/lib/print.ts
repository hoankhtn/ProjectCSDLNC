import { dmy, hdCode, hm, money } from "@/lib/format";
import type { CreatedInvoice } from "@/lib/sales-types";

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

/** In hóa đơn bằng iframe ẩn (không bị trình duyệt chặn popup). Chỉ gọi ở client. */
export function printReceipt(inv: CreatedInvoice) {
  const rows = inv.lines
    .map(
      (l) =>
        `<tr><td>${esc(l.ten)}<br><small>${l.soLuong} × ${money(l.donGia)}</small></td><td style="text-align:right">${money(l.thanhTien)}</td></tr>`
    )
    .join("");
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${hdCode(inv.maHD)}</title>
  <style>body{font:13px/1.5 Arial,sans-serif;width:300px;margin:0 auto;padding:12px;color:#000}h2,p{text-align:center;margin:2px 0}
  table{width:100%;border-collapse:collapse;margin:10px 0}td{padding:4px 0;border-bottom:1px dashed #999;vertical-align:top}
  .t{display:flex;justify-content:space-between;margin:3px 0}.b{font-weight:700;font-size:15px}small{color:#555}</style></head><body>
  <h2>FitLife Hub</h2><p>${esc(inv.chiNhanh)}</p><p><b>${hdCode(inv.maHD)}</b> · ${dmy(inv.ngayLap)} ${hm(inv.ngayLap)}</p>
  <p>Nhân viên: ${esc(inv.nhanVien)}</p><p>Hội viên: ${esc(inv.hoiVien.hoTen)}</p>
  <table>${rows}</table>
  <div class="t"><span>Tạm tính</span><span>${money(inv.tamTinh)}</span></div>
  <div class="t"><span>Giảm giá (${inv.giamGiaPhanTram}%)</span><span>−${money(inv.tienGiam)}</span></div>
  <div class="t b"><span>Tổng tiền</span><span>${money(inv.tong)}</span></div>
  <div class="t"><span>Thanh toán</span><span>${esc(inv.hinhThuc)}</span></div>
  <p style="margin-top:10px">Điểm tích lũy: +${inv.diemCong} (hiện có ${inv.diemMoi})</p><p>Cảm ơn quý khách!</p></body></html>`;

  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(f);
  const w = f.contentWindow;
  if (!w) return f.remove();
  w.document.open();
  w.document.write(html);
  w.document.close();
  setTimeout(() => {
    w.focus();
    w.print();
    setTimeout(() => f.remove(), 2000);
  }, 250);
}
