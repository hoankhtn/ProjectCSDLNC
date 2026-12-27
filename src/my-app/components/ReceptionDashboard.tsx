"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Search,
  UsersRound,
} from "lucide-react";
import { useApi, useDebounced } from "@/lib/client";
import type { ChiNhanh, HoiVien, LichSuKetQua, Me } from "@/lib/types";
import { fmtDate, todayLocal } from "@/lib/util";
import { Alert, Empty } from "./ui";

const moneylessDate = (day: string) => fmtDate(day);
const firstName = (name?: string | null) => name?.trim().split(/\s+/).slice(-1)[0] || "bạn";

export default function ReceptionDashboard() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const debounced = useDebounced(query, 250);
  const today = todayLocal();
  const { data: me } = useApi<Me>("/api/auth/toi");
  const { data: branches } = useApi<ChiNhanh[]>("/api/chi-nhanh");
  const { data: schedule, error: scheduleError, loading } = useApi<LichSuKetQua>(
    `/api/lich-hen?tu=${today}&den=${today}&pageSize=100`,
  );
  const searchUrl = debounced.trim().length >= 2 ? `/api/hoi-vien?q=${encodeURIComponent(debounced.trim())}` : null;
  const { data: members, error: memberError, loading: searching } = useApi<HoiVien[]>(searchUrl);
  const appointments = useMemo(
    () => [...(schedule?.rows ?? [])].sort((a, b) => `${a.ngay}${a.gioBatDau}`.localeCompare(`${b.ngay}${b.gioBatDau}`)),
    [schedule],
  );
  const branch = branches?.[0];

  function openBooking(member?: HoiVien) {
    router.push(member ? `/le-tan/dat-lich?maHV=${member.maHV}` : "/le-tan/dat-lich");
  }

  return (
    <div className="reception-dashboard">
      <section className="portal-welcome reception-welcome">
        <div className="portal-welcome-copy">
          <span className="portal-eyebrow">LỄ TÂN · {branch?.tenCN ?? "FITLIFE HUB"}</span>
          <h1>Chào mừng, {firstName(me?.hoTen)}!</h1>
          <p>Chúc bạn một ngày làm việc hiệu quả. Quản lý lịch tập và hỗ trợ hội viên ngay tại đây.</p>
          <div className="portal-welcome-actions">
            <button className="portal-button portal-button-gold" onClick={() => openBooking()}>
              <CalendarCheck2 size={16} /> Đặt lịch PT <ArrowRight size={15} />
            </button>
            <Link className="portal-button portal-button-light" href="/le-tan/lich-su">Xem lịch chi nhánh</Link>
          </div>
        </div>
        <div className="portal-welcome-art reception-art" aria-hidden="true">
          <div className="portal-art-circle" />
          <CalendarDays size={140} strokeWidth={1} />
          <span className="art-check"><CheckCircle2 size={34} /></span>
          <span className="art-star">✦</span>
        </div>
      </section>

      {scheduleError && <Alert kind="err">{scheduleError}</Alert>}
      <section className="portal-stat-grid" aria-label="Tổng quan lịch hôm nay">
        <article className="portal-stat-card">
          <span className="portal-stat-icon gold"><CalendarDays size={19} /></span>
          <div><span className="portal-stat-label">Tổng lịch hôm nay</span><b>{schedule?.total ?? "—"}</b><small>{moneylessDate(today)}</small></div>
        </article>
        <article className="portal-stat-card">
          <span className="portal-stat-icon blue"><Clock3 size={19} /></span>
          <div><span className="portal-stat-label">Lịch đã đặt</span><b>{schedule?.tong.daDat ?? "—"}</b><small>Đang chờ buổi tập diễn ra</small></div>
        </article>
        <article className="portal-stat-card">
          <span className="portal-stat-icon green"><CheckCircle2 size={19} /></span>
          <div><span className="portal-stat-label">Đã hoàn thành</span><b>{schedule?.tong.daHoanThanh ?? "—"}</b><small>Buổi tập trong ngày</small></div>
        </article>
      </section>

      <div className="reception-panels">
        <section className="portal-panel reception-members">
          <div className="portal-panel-heading">
            <div><span className="portal-panel-icon"><UsersRound size={17} /></span><div><h2>Tra cứu hội viên</h2><p>Tìm theo tên, số điện thoại hoặc mã hội viên</p></div></div>
            <span className="portal-live-dot">Hỗ trợ</span>
          </div>
          <label className="portal-search">
            <Search size={17} />
            <input aria-label="Tìm hội viên" placeholder="Nhập thông tin hội viên..." value={query} onChange={(event) => setQuery(event.target.value)} />
            <kbd>⌕</kbd>
          </label>
          {memberError && <Alert kind="err">{memberError}</Alert>}
          {query.trim().length < 2 ? (
            <div className="portal-search-empty"><UsersRound size={25} /><span>Nhập ít nhất 2 ký tự để tra cứu hội viên.</span></div>
          ) : searching ? (
            <div className="portal-search-empty">Đang tìm hội viên…</div>
          ) : members?.length ? (
            <div className="portal-member-results">
              {members.map((member) => (
                <div className="portal-member-row" key={member.maHV}>
                  <span className="portal-member-avatar">{member.hoTen.trim().split(/\s+/).slice(-1)[0]?.[0]?.toLocaleUpperCase("vi-VN")}</span>
                  <div className="portal-member-name"><b>{member.hoTen}</b><small>{member.sdt ?? "Chưa cập nhật số điện thoại"} · #{member.maHV}</small></div>
                  {member.tenHang && <span className="portal-rank">{member.tenHang}</span>}
                  <button className="portal-icon-button" onClick={() => openBooking(member)} aria-label={`Đặt lịch cho ${member.hoTen}`}><ArrowRight size={17} /></button>
                </div>
              ))}
            </div>
          ) : (
            <div className="portal-search-empty">Không tìm thấy hội viên phù hợp.</div>
          )}
          <button className="portal-text-link" onClick={() => openBooking()}>Đặt lịch cho hội viên khác <ArrowRight size={14} /></button>
        </section>

        <section className="portal-panel reception-schedule">
          <div className="portal-panel-heading">
            <div><span className="portal-panel-icon violet"><CalendarCheck2 size={17} /></span><div><h2>Lịch tập hôm nay</h2><p>{moneylessDate(today)} · {branch?.tenCN ?? "Chi nhánh của bạn"}</p></div></div>
            <Link className="portal-panel-link" href="/le-tan/lich-su">Xem tất cả <ArrowRight size={14} /></Link>
          </div>
          {loading ? <div className="portal-search-empty">Đang tải lịch…</div> : appointments.length === 0 ? (
            <Empty>Hôm nay chưa có lịch tập nào.</Empty>
          ) : (
            <div className="portal-today-list">
              {appointments.slice(0, 5).map((item) => (
                <div className="portal-today-row" key={item.maLH}>
                  <div className="portal-time">{item.gioBatDau}<small>{item.gioKetThuc}</small></div>
                  <span className="portal-timeline-dot" />
                  <div className="portal-today-copy"><b>{item.tenHV}</b><small>{item.tenPT} · #{item.maLH}</small></div>
                  <span className={`portal-status ${item.trangThai === "DaHoanThanh" ? "done" : item.trangThai === "DaHuy" ? "cancelled" : ""}`}>
                    {item.trangThai === "DaHoanThanh" ? "Hoàn thành" : item.trangThai === "DaHuy" ? "Đã hủy" : "Đã đặt"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
