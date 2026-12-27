import { connection } from "next/server";
import Link from "next/link";
import { PageHead } from "@/components/PageHead";
import { dmy, fmtPhone, hdCode, money, nf, rankClass } from "@/lib/format";
import { HttpError } from "@/lib/server/errors";
import { getMe, lookupMember } from "@/lib/server/sales";
import type { MemberInfo } from "@/lib/sales-types";

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await connection(); // luôn render theo từng yêu cầu, không đụng DB lúc build
  const { q = "" } = await searchParams;
  const me = await getMe();

  let m: MemberInfo | null = null;
  let error: string | null = null;
  if (q.trim()) {
    try {
      m = await lookupMember(q);
    } catch (e) {
      if (e instanceof HttpError) error = e.message;
      else throw e;
    }
  }

  return (
    <>
      <PageHead eyebrow="Hội viên · Hạng · Điểm Loyalty · Gói tập" title="Tra cứu hội viên" chip={me.chiNhanh.label} />

      {/* Form GET thuần: gửi ?q=... rồi server render kết quả, không cần JS */}
      <form method="get" className="card" style={{ marginBottom: 20 }}>
        <label className="field-label" htmlFor="mQ">Số điện thoại, mã hội viên hoặc họ tên</label>
        <div className="row">
          <div className="grow">
            <input id="mQ" name="q" className="input" defaultValue={q} placeholder="Ví dụ: 0901 234 567" />
          </div>
          <button className="btn" type="submit">Tra cứu</button>
        </div>
      </form>

      {error && <div className="card empty">{error}</div>}

      {m && (
        <>
          <div className="grid-3">
            <div className="card">
              <div className="label">Hội viên</div>
              <div className="member-name">{m.hoTen}</div>
              <div className="hint">{fmtPhone(m.sdt)} · Đăng ký {dmy(m.ngayDangKy)}</div>
            </div>
            <div className="card">
              <div className="label">Hạng hội viên</div>
              <div style={{ marginTop: 8 }}>
                {m.hang ? <span className={`badge ${rankClass(m.hang)}`}>Hạng {m.hang}</span> : <span className="badge b-off">Chưa xếp hạng</span>}
              </div>
              <div className="hint">Dựa trên tổng chi tiêu trong năm</div>
            </div>
            <div className="card">
              <div className="label">Điểm Loyalty</div>
              <div className="big">{nf(m.diem)}</div>
              <div className="hint">Tương ứng {money(m.chiTieuQuyDoi)} chi tiêu (1 điểm = {money(me.pointVnd)})</div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <h2>Gói đang sử dụng</h2>
              {m.goi.length ? (
                <table style={{ marginTop: 12 }}>
                  <thead><tr><th>Gói</th><th>Loại</th><th>Hiệu lực</th><th>Trạng thái</th></tr></thead>
                  <tbody>
                    {m.goi.map((g, idx) => (
                      <tr key={idx}>
                        <td>{g.ten}</td><td>{g.loai}</td><td>{g.hieuLuc}</td>
                        <td><span className={`badge b-${g.badge.kind}`}>{g.badge.text}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty">Hội viên chưa đăng ký gói nào.</div>
              )}
            </div>
            <div className="card">
              <div className="card-head"><h2>Mua hàng gần đây</h2><Link className="link" href={`/ban-hang/hoa-don?hv=${m.maHV}`}>Xem tất cả</Link></div>
              {m.hoaDon.length ? (
                <table>
                  <thead><tr><th>Mã HĐ</th><th>Ngày</th><th className="r">Tổng tiền</th><th>Thanh toán</th></tr></thead>
                  <tbody>
                    {m.hoaDon.map((h) => (
                      <tr key={h.maHD}>
                        <td>{hdCode(h.maHD)}</td><td>{dmy(h.ngayLap)}</td><td className="r nowrap">{money(h.tong)}</td>
                        <td><span className={`badge b-${h.pay.kind}`}>{h.pay.text}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty">Chưa có giao dịch.</div>
              )}
            </div>
          </div>
          <Link className="btn" href={`/ban-hang/don-dat-truoc?hv=${m.maHV}`}>Xem đơn đặt trước của hội viên này</Link>
        </>
      )}
    </>
  );
}
