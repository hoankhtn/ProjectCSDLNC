"use client";
import Link from "next/link";
import { ArrowRight, CalendarDays, Dumbbell, Sparkles, TicketCheck } from "lucide-react";
import { useMemo } from "react";
import { useApi } from "@/lib/client";
import type { GoiCuaToi, LichSuKetQua, Me } from "@/lib/types";
import { fmtDate, todayLocal } from "@/lib/util";
import { Alert, Empty } from "@/components/ui";

const firstName = (name?: string | null) => name?.trim().split(/\s+/).slice(-1)[0] || "bạn";

export default function Page() {
  const { data: me } = useApi<Me>("/api/auth/toi");
  const { data: goi, error } = useApi<GoiCuaToi[]>("/api/toi/goi");
  const { data: lich } = useApi<LichSuKetQua>(`/api/lich-hen?trangThai=DaDat&tu=${todayLocal()}&pageSize=50`);
  const sapToi = useMemo(() => (lich?.rows ?? []).filter((r) => r.coTheHuy).reverse().slice(0, 3), [lich]);
  const con = (goi ?? []).filter((g) => g.trangThai === "ConHieuLuc");
  const het = (goi ?? []).filter((g) => g.trangThai !== "ConHieuLuc");
  const buoiConLai = con.reduce((total, item) => total + item.soBuoiPTConLai, 0);

  return (
    <div className="member-dashboard">
      {error && <Alert kind="err">{error}</Alert>}

      <section className="portal-welcome member-welcome">
        <div className="portal-welcome-copy">
          <span className="portal-eyebrow">FITLIFE HUB · HỘI VIÊN</span>
          <h1>Xin chào, {firstName(me?.hoTen)}!</h1>
          <p>Chúc bạn duy trì nguồn năng lượng tích cực và chinh phục mục tiêu luyện tập của mình.</p>
          <div className="portal-welcome-actions">
            <Link className="portal-button portal-button-gold" href="/hoi-vien/dat-lich"><CalendarDays size={15} /> Đặt lịch PT <ArrowRight size={14} /></Link>
            <Link className="portal-button portal-button-light" href="/hoi-vien/lich-hen">Lịch của tôi</Link>
          </div>
        </div>
        <div className="portal-welcome-art member-welcome-art" aria-hidden="true">
          <div className="portal-art-circle" />
          <Dumbbell size={112} strokeWidth={1.1} />
          <span className="art-check"><Sparkles size={25} /></span>
          <span className="art-star">✦</span>
        </div>
      </section>

      <section className="portal-stat-grid member-stat-grid" aria-label="Tổng quan hội viên">
        <article className="portal-stat-card">
          <span className="portal-stat-icon gold"><TicketCheck size={19} /></span>
          <div><span className="portal-stat-label">Gói đang hoạt động</span><b>{goi ? con.length : "—"}</b><small>{het.length} gói đã hết hạn/hết buổi</small></div>
        </article>
        <article className="portal-stat-card">
          <span className="portal-stat-icon blue"><Dumbbell size={19} /></span>
          <div><span className="portal-stat-label">Buổi PT còn lại</span><b>{goi ? buoiConLai : "—"}</b><small>Tổng số buổi ở các gói còn hiệu lực</small></div>
        </article>
        <article className="portal-stat-card">
          <span className="portal-stat-icon green"><CalendarDays size={19} /></span>
          <div><span className="portal-stat-label">Lịch sắp tới</span><b>{lich ? sapToi.length : "—"}</b><small>Buổi tập chưa diễn ra</small></div>
        </article>
      </section>

      <section>
        <div className="member-section-head">
          <div><h2>Gói tập của tôi</h2><p>Theo dõi thời hạn và số buổi PT còn lại.</p></div>
          <span className="portal-live-dot">{con.length} gói hiệu lực</span>
        </div>
        {goi && con.length === 0 && <div className="portal-panel member-empty"><Empty>Bạn chưa có gói tập còn hiệu lực. Hãy liên hệ quầy lễ tân để được hỗ trợ.</Empty></div>}
        <div className="member-package-grid">
          {con.slice(0, 4).map((g) => {
            const totalDays = Math.max(1, Math.round((new Date(`${g.ngayHetHan}T00:00:00`).getTime() - new Date(`${g.ngayBatDau}T00:00:00`).getTime()) / 86400000));
            const progress = Math.max(5, Math.min(100, (g.conLaiNgay / totalDays) * 100));
            return (
              <article key={g.maHVGoi} className="member-package">
                <div className="member-package-title"><div><b>{g.tenGoi}</b><small>{g.loaiGoi ?? "Gói tập FitLife"}</small></div><span className="member-package-badge">ĐANG HIỆU LỰC</span></div>
                <div className="member-package-stats">
                  <div><b>{g.conLaiNgay}</b><span>ngày còn lại</span></div>
                  <div><b>{g.soBuoiPTConLai}</b><span>buổi PT còn</span></div>
                </div>
                <div className="member-package-progress"><span style={{ width: `${progress}%` }} /></div>
                <div className="member-package-dates">{fmtDate(g.ngayBatDau)} → {fmtDate(g.ngayHetHan)}</div>
                {g.conLaiNgay <= 7 && <div className="member-package-warning">Sắp hết hạn — liên hệ lễ tân để gia hạn.</div>}
              </article>
            );
          })}
        </div>
        {het.length > 0 && <p className="member-expired-note">Đã hết hạn/hết buổi: {het.map((g) => `${g.tenGoi} (${fmtDate(g.ngayHetHan)})`).join(", ")}</p>}
      </section>

      <div className="member-lower-grid">
        <section className="portal-panel">
          <div className="member-section-head">
            <div><h2>Buổi tập sắp tới</h2><p>Lịch PT cá nhân của bạn.</p></div>
            <Link className="portal-panel-link" href="/hoi-vien/lich-hen">Xem tất cả <ArrowRight size={14} /></Link>
          </div>
          {lich && sapToi.length === 0 && <div className="member-upcoming"><Empty>Bạn chưa đặt buổi PT nào sắp tới.</Empty></div>}
          <div className="member-upcoming">
            {sapToi.map((r) => (
              <div key={r.maLH} className="member-appointment">
                <span className="member-datebox"><b>{r.ngay.slice(8, 10)}</b><small>{fmtDate(r.ngay).split("/")[1]}/{fmtDate(r.ngay).split("/")[2]}</small></span>
                <span className="member-appointment-copy"><b>{r.tenPT}</b><small>{r.tenCN} · Mã lịch #{r.maLH}</small></span>
                <span className="member-appointment-time">{r.gioBatDau}</span>
              </div>
            ))}
          </div>
        </section>

        <aside className="member-promo">
          <div>
            <span className="member-promo-label">FITLIFE MEMBER BENEFIT</span>
            <h3>Ưu đãi đặc biệt cho hội viên</h3>
            <p>Khám phá các lớp tập và dịch vụ phù hợp với hành trình của bạn.</p>
          </div>
          <Link href="/hoi-vien/dat-lich">Khám phá ngay <ArrowRight size={13} /></Link>
        </aside>
      </div>
    </div>
  );
}
