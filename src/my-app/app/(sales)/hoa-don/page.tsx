import { connection } from "next/server";
import { PageHead } from "@/components/PageHead";
import { dmy, hdCode, hm, money, nf } from "@/lib/format";
import { getInvoices, getMe } from "@/lib/server/sales";

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ hv?: string }> }) {
  await connection(); // luôn render theo từng yêu cầu, không đụng DB lúc build
  const { hv } = await searchParams;
  const maHV = hv && /^\d{1,9}$/.test(hv) ? Number(hv) : null;
  const [me, items] = await Promise.all([getMe(), getInvoices(maHV)]);

  return (
    <>
      <PageHead
        eyebrow={maHV ? "Hóa đơn · Lọc theo hội viên" : "Hóa đơn · Mới nhất tại chi nhánh"}
        title="Hóa đơn đã lập"
        chip={me.chiNhanh.label}
      />
      <div className="card">
        {items.length ? (
          <table>
            <thead><tr><th>Mã HĐ</th><th>Ngày</th><th>Giờ</th><th>Hội viên</th><th>Sản phẩm</th><th>Giảm giá</th><th className="r">Tổng tiền</th><th>Thanh toán</th></tr></thead>
            <tbody>
              {items.map((h) => (
                <tr key={h.maHD}>
                  <td className="nowrap">{hdCode(h.maHD)}</td><td>{dmy(h.ngayLap)}</td><td>{hm(h.ngayLap)}</td><td>{h.hoTen}</td>
                  <td>{h.sanPham}</td><td>{nf(h.giam)}%</td><td className="r nowrap">{money(h.tong)}</td>
                  <td><span className={`badge b-${h.pay.kind}`}>{h.pay.text}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty">Chưa có hóa đơn nào.</div>
        )}
      </div>
    </>
  );
}
