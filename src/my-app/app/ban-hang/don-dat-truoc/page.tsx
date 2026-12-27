import Link from "next/link";
import { connection } from "next/server";
import { PageHead } from "@/components/PageHead";
import { ORDER_LABEL, dmy, donCode, hm, money } from "@/lib/format";
import { ORDER_STATUSES, isOrderStatus, listOrders } from "@/lib/server/orders";
import { getMe } from "@/lib/server/sales";
import type { OrderStatus } from "@/lib/sales-types";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ tt?: string; hv?: string }> }) {
  await connection(); // luôn render theo từng yêu cầu, không đụng DB lúc build
  const { tt, hv } = await searchParams;
  const maHV = hv && /^\d{1,9}$/.test(hv) ? Number(hv) : null;
  // Mặc định hiện các đơn đang chờ xác nhận; ?tt=all để xem tất cả
  const filter: OrderStatus | null = isOrderStatus(tt) ? tt : tt === "all" || maHV ? null : "ChoXacNhan";

  const me = await getMe();
  const [{ items }, { counts: allCounts }] = await Promise.all([
    listOrders({ trangThai: filter, maHV }),
    listOrders({ trangThai: null, maHV: null }),
  ]);
  const total = ORDER_STATUSES.reduce((s, k) => s + allCounts[k], 0);
  const q = (extra: string) => `/don-dat-truoc?${[extra, maHV ? `hv=${maHV}` : ""].filter(Boolean).join("&")}`;

  return (
    <>
      <PageHead
        eyebrow="Khách đặt trước · Xác nhận đơn và thu tiền khi khách nhận hàng"
        title="Đơn đặt trước"
        chip={me.chiNhanh.label}
      />
      <div className="grid-3">
        <div className="card"><div className="label">Chờ xác nhận</div><div className="big warn">{allCounts.ChoXacNhan}</div></div>
        <div className="card"><div className="label">Đã xác nhận · chờ khách nhận hàng</div><div className="big gold">{allCounts.DaXacNhan}</div></div>
        <div className="card"><div className="label">Hoàn tất</div><div className="big">{allCounts.DaHoanTat}</div></div>
      </div>

      <div className="card">
        <div className="tabs">
          {ORDER_STATUSES.map((k) => (
            <Link key={k} href={q(`tt=${k}`)} className={`tab${filter === k ? " active" : ""}`}>
              {ORDER_LABEL[k]} <small>{allCounts[k]}</small>
            </Link>
          ))}
          <Link href={q("tt=all")} className={`tab${filter === null ? " active" : ""}`}>
            Tất cả <small>{total}</small>
          </Link>
        </div>

        {items.length ? (
          <table>
            <thead>
              <tr><th>Mã đơn</th><th>Đặt lúc</th><th>Hội viên</th><th>Sản phẩm</th><th className="r">Tổng tiền</th><th>Trạng thái</th><th></th></tr>
            </thead>
            <tbody>
              {items.map((o) => {
                const open = o.trangThai === "ChoXacNhan" || o.trangThai === "DaXacNhan";
                return (
                  <tr key={o.maDon}>
                    <td className="nowrap strong">{donCode(o.maDon)}</td>
                    <td className="nowrap">{dmy(o.ngayDat)} {hm(o.ngayDat)}</td>
                    <td>{o.hoTen}</td>
                    <td>
                      {o.sanPham}
                      {open && o.thieuHang && <> <span className="badge b-het">Thiếu hàng</span></>}
                    </td>
                    <td className="r nowrap">{money(o.tong)}</td>
                    <td><span className={`badge b-${o.trangThai}`}>{ORDER_LABEL[o.trangThai]}</span></td>
                    <td className="r"><Link className="link" href={`/ban-hang/don-dat-truoc/${o.maDon}`}>{open ? "Xử lý" : "Xem"}</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="empty">Không có đơn nào ở mục này.</div>
        )}
      </div>
    </>
  );
}
