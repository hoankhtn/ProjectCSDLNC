import Link from "next/link";
import { Activity, CalendarCheck2, Dumbbell, ShieldCheck } from "lucide-react";

export default function AuthFrame({ mode, children }: { mode: "login" | "register"; children: React.ReactNode }) {
  return (
    <main className="auth-shell">
      <aside className="auth-visual">
        <div className="auth-corner auth-corner-top" />
        <div className="auth-corner auth-corner-bottom" />
        <div className="auth-visual-inner">
          <Link href="/dang-nhap" className="auth-brand">
            <span className="auth-brand-mark"><Dumbbell size={24} strokeWidth={2.5} /></span>
            <span><b>FitLife</b> <em>Hub</em><small>Khỏe hơn mỗi ngày</small></span>
          </Link>

          <div className="auth-copy">
            <span className="auth-eyebrow"><Activity size={15} /> FITNESS · HEALTH · COMMUNITY</span>
            <h1>Bắt đầu hành trình<br />khỏe mạnh cùng <em>FitLife Hub!</em></h1>
            <p>Chủ động luyện tập, theo dõi gói tập và kết nối cùng đội ngũ chuyên nghiệp tại chi nhánh của bạn.</p>
            <ul className="auth-benefits">
              <li><span><Dumbbell size={16} /></span><div><b>Luyện tập khoa học</b><small>Lịch PT cá nhân phù hợp với bạn</small></div></li>
              <li><span><CalendarCheck2 size={16} /></span><div><b>Đặt lịch dễ dàng</b><small>Chọn huấn luyện viên và khung giờ</small></div></li>
              <li><span><ShieldCheck size={16} /></span><div><b>Quản lý minh bạch</b><small>Theo dõi gói tập mọi lúc</small></div></li>
            </ul>
          </div>

          <div className="auth-art" aria-hidden="true">
            <div className="auth-art-glow" />
            <svg viewBox="0 0 540 390" role="presentation">
              <defs>
                <linearGradient id="athlete" x1="0" x2="1" y1="0" y2="1">
                  <stop offset="0" stopColor="#f5c842" />
                  <stop offset="1" stopColor="#b78008" />
                </linearGradient>
                <linearGradient id="floor" x1="0" x2="1">
                  <stop stopColor="#292a2b" />
                  <stop offset="1" stopColor="#111214" />
                </linearGradient>
              </defs>
              <path d="M0 303 108 244h270l162 61v87H0z" fill="url(#floor)" />
              <path d="M24 90h156M24 112h107M386 72h92M409 92h69" stroke="#777" strokeOpacity=".25" strokeWidth="4" />
              <path d="M54 301V124m18 177V124m-28 0h39M382 301V120m18 181V120m-28 0h39" stroke="#8c8c8c" strokeOpacity=".23" strokeWidth="5" />
              <path d="m97 305 54-41h153l61 41" fill="none" stroke="#5a5a5a" strokeOpacity=".5" strokeWidth="5" />
              <circle cx="292" cy="85" r="30" fill="#151618" />
              <path d="M277 117c-25 9-39 33-42 67l-6 56 41 31 42-28 10-70c4-31-10-51-45-56z" fill="url(#athlete)" />
              <path d="m246 139-50 48-58-12-8 17 75 18 61-47m60-25 34 51 72 14-3 18-89-10-44-42" fill="#d6a51c" />
              <path d="m266 261-47 45-50 26 8 14 78-22 43-39m18-26 36 43 10 48 18-3-2-70-38-56" fill="#111214" />
              <path d="M118 192h-28v11h28m-38-17v23m-10-18v13m-7-10v7m414 16h28v11h-28m38-17v23m10-18v13m7-10v7" fill="none" stroke="#f1c33c" strokeLinecap="round" strokeWidth="7" />
              <path d="M0 354h540" stroke="#e8b923" strokeOpacity=".75" strokeWidth="3" />
              <circle cx="450" cy="153" r="54" fill="#f4c43c" fillOpacity=".07" />
              <circle cx="450" cy="153" r="74" fill="none" stroke="#f4c43c" strokeOpacity=".18" />
            </svg>
          </div>
          <div className="auth-visual-footer"><span /> MỖI NGÀY MỘT PHIÊN BẢN TỐT HƠN</div>
        </div>
      </aside>

      <section className="auth-main">
        <header className="auth-topbar">
          <Link href="/dang-nhap" className="auth-mobile-brand"><Dumbbell size={18} /> FitLife <em>Hub</em></Link>
          <span>{mode === "login" ? "Chào mừng bạn quay trở lại!" : "Bắt đầu hành trình của bạn"}</span>
          <Link className="auth-switch" href={mode === "login" ? "/dang-ky" : "/dang-nhap"}>
            {mode === "login" ? "Đăng ký" : "Đăng nhập"}
          </Link>
        </header>
        <div className="auth-card">{children}</div>
        <footer className="auth-main-footer">© FitLife Hub <span>·</span> Khỏe hơn mỗi ngày</footer>
      </section>
    </main>
  );
}
