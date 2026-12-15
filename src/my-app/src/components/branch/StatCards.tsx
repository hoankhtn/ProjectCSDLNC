import { Building2, CircleCheck, Pause } from "lucide-react";
import type { Branch } from "../../types/branch";

export function StatCards({ branches }: { branches: Branch[] }) {
  const active = branches.filter((branch) => branch.status === "active").length;
  const stats = [
    { label: "Tổng chi nhánh", value: branches.length, icon: Building2, tone: "stat-yellow", note: "Toàn hệ thống" },
    { label: "Đang hoạt động", value: active, icon: CircleCheck, tone: "stat-green", note: "Đang phục vụ hội viên" },
    { label: "Tạm ngừng", value: branches.length - active, icon: Pause, tone: "stat-gray", note: "Chưa hoạt động" },
  ];

  return (
    <section className="stat-grid" aria-label="Thống kê chi nhánh">
      {stats.map(({ label, value, icon: Icon, tone, note }) => (
        <article className="stat-card" key={label}>
          <span className={`stat-icon ${tone}`}><Icon size={20} /></span>
          <div className="stat-copy">
            <div className="stat-label">{label}</div>
            <strong>{value}</strong>
            <span className="stat-note">{note}</span>
          </div>
          <span className="stat-decoration" aria-hidden="true">{String(value).padStart(2, "0")}</span>
        </article>
      ))}
    </section>
  );
}
