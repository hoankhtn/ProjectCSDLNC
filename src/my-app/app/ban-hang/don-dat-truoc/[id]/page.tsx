import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Chips } from "@/components/PageHead";
import { OrderActions } from "@/components/OrderActions";
import { ORDER_LABEL, dmy, donCode, fmtPhone, hm, money, nf, rankClass } from "@/lib/format";
import { HttpError } from "@/lib/server/errors";
import { getOrder } from "@/lib/server/orders";
import { getMe } from "@/lib/server/sales";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // luôn render theo từng yêu cầu, không đụng DB lúc build
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();

  const me = await getMe();
  let order;
  try {
    order = await getOrder(Number(id));
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) notFound();
    throw e;
  }
  const open = order.trangThai === "ChoXacNhan" || order.trangThai === "DaXacNhan";

  return (
    <>
      <div className="page-head">
        <div className="eyebrow">
          {donCode(order.maDon)} · Khách đặt lúc {hm(order.ngayDat)} {dmy(order.ngayDat)} · <span className={`badge b-${order.trangThai}`}>{ORDER_LABEL[order.trangThai]}</span>
        </div>
        <h1>Chi tiết đơn đặt trước</h1>
        <Chips label={me.chiNhanh.label} />
      </div>

      <div className="grid-invoice">
        <div className="stack">
          <div className="card">
            <h2>1. Hội viên</h2>
            <div className="member-box">
              <div>
                <b>{order.hoiVien.hoTen}</b>
                <small>{fmtPhone(order.hoiVien.sdt)} · Điểm Loyalty hiện có: {nf(order.hoiVien.diem)}</small>
              </div>
              {order.hoiVien.hang && <span className={`badge ${rankClass(order.hoiVien.hang)}`}>Hạng {order.hoiVien.hang}</span>}
            </div>
          </div>

          <div className="card">
            <h2>2. Sản phẩm khách đặt</h2>
            <table style={{ marginTop: 14 }}>
              <thead>
                <tr><th>Sản phẩm</th><th className="r">Đơn giá</th><th className="c">Số lượng</th><th className="c">Tồn kho</th><th className="r">Thành tiền</th></tr>
              </thead>
              <tbody>
                {order.lines.map((l) => (
                  <tr key={l.maSP}>
                    <td>
                      <div className="p-name">{l.ten}</div>
                      <div className="p-sub">{l.code} · {l.loai}</div>
                    </td>
                    <td className="r nowrap">{money(l.giaBan)}</td>
                    <td className="c"><b>{l.soLuong}</b></td>
                    <td className={`c${open && !l.du ? " ton-bad" : ""}`}>{l.ton}{open && !l.du ? " (thiếu)" : ""}</td>
                    <td className="r strong nowrap">{money(l.thanhTien)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link className="link" href="/ban-hang/don-dat-truoc">← Quay lại danh sách đơn</Link>
        </div>

        <OrderActions order={order} pointVnd={me.pointVnd} />
      </div>
    </>
  );
}
