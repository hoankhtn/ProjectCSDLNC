import { connection } from "next/server";
import Link from "next/link";
import { Chips } from "@/components/PageHead";
import { QuickLookup } from "@/components/QuickLookup";
import { TopSearch } from "@/components/TopSearch";
import { dayInfo, hdCode, hm, money, nf } from "@/lib/format";
import { getDashboard, getMe } from "@/lib/server/sales";

export default async function DashboardPage() {
  await connection(); // luôn render theo từng yêu cầu, không đụng DB lúc build
  const [me, d] = await Promise.all([getMe(), getDashboard()]);
  const t = dayInfo(d.ngay);
  const firstName = me.hoTen.split(" ").slice(1).join(" ") || me.hoTen;
  const m = d.methods;

  return (
    <>
      <div className="dash-head">
        <div>
          <div className="eyebrow">{t.day}, {t.text}</div>
          <h1>Xin chào, {firstName}</h1>
          <Chips label={me.chiNhanh.label} />
        </div>
        <TopSearch />
      </div>

      <div className="grid-hero">
        <div className="card hero">
          <h2>Đơn đặt trước</h2>
          <p>
            {d.donChoXacNhan > 0
              ? `Có ${d.donChoXacNhan} đơn khách đặt đang chờ bạn xác nhận. `
              : "Hiện không có đơn nào chờ xác nhận. "}
            Thu tiền và in hóa đơn khi khách đến nhận hàng.
          </p>
          <Link className="btn dark" href="/ban-hang/don-dat-truoc">Xử lý đơn đặt trước</Link>
        </div>
        <div className="card tile">
          <h2>Tra cứu hội viên</h2>
          <p>Xem hạng, điểm Loyalty và gói tập còn hạn.</p>
          <Link className="btn outline" href="/ban-hang/hoi-vien">Tra cứu</Link>
        </div>
        <div className="card tile">
          <h2>Kiểm tra tồn kho</h2>
          <p>Số lượng từng sản phẩm tại chi nhánh của bạn.</p>
          <Link className="btn outline" href="/ban-hang/ton-kho">Xem tồn kho</Link>
        </div>
      </div>

      <div className="grid-4">
        <div className="card"><div className="label">Doanh thu hôm nay</div><div className="big">{money(d.doanhThu)}</div><div className="hint">Tính từ 06:00</div></div>
        <div className="card"><div className="label">Hóa đơn đã lập</div><div className="big">{nf(d.soHoaDon)}</div><div className="hint">Tiền mặt {m.tienMat} · VNPay {m.vnpay} · Thẻ {m.the}</div></div>
        <div className="card"><div className="label">Sản phẩm đã bán</div><div className="big">{nf(d.spBan)}</div><div className="hint">{d.topLoai ? `${d.topLoai} bán chạy nhất` : "Chưa có sản phẩm nào được bán"}</div></div>
        <div className="card"><div className="label">Sắp hết hàng</div><div className="big warn">{nf(d.sapHet)}</div><div className="hint">Dưới mức tồn tối thiểu</div></div>
      </div>

      <div className="grid-lower">
        <div className="card">
          <div className="card-head"><h2>Hóa đơn gần đây</h2><Link className="link" href="/ban-hang/hoa-don">Xem tất cả</Link></div>
          {d.hoaDonGanDay.length ? (
            <table>
              <thead><tr><th>Mã HĐ</th><th>Giờ</th><th>Hội viên</th><th>Sản phẩm</th><th>Giảm giá</th><th>Tổng tiền</th><th>Thanh toán</th></tr></thead>
              <tbody>
                {d.hoaDonGanDay.map((h) => (
                  <tr key={h.maHD}>
                    <td className="nowrap">{hdCode(h.maHD)}</td><td>{hm(h.ngayLap)}</td><td>{h.hoTen}</td>
                    <td>{h.sanPham}</td><td>{nf(h.giam)}%</td><td className="nowrap">{money(h.tong)}</td>
                    <td><span className={`badge b-${h.pay.kind}`}>{h.pay.text}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty">Chưa có hóa đơn nào hôm nay.</div>
          )}
        </div>

        <div className="stack">
          <QuickLookup />
          <div className="card">
            <h2>Sắp hết hàng</h2>
            {d.sapHetList.length ? (
              d.sapHetList.map((i) => (
                <div className="low-row" key={i.ten}>
                  <div className="top"><span>{i.ten}</span><b>Còn {i.ton}</b></div>
                  <div className="bar sap_het"><i style={{ width: `${Math.min(100, (i.ton / 20) * 100)}%` }} /></div>
                </div>
              ))
            ) : (
              <div className="hint" style={{ marginTop: 12 }}>Không có sản phẩm nào sắp hết.</div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
